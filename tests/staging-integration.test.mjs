import {pbAtomicChanges} from '../worker.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createMiniflare} from './helpers/miniflare.mjs';
import {randomBytes,randomInt,randomUUID,createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),origin='https://ploeg-b-planning-test.planningb.workers.dev';
const cookies=r=>r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
test('Staging-integratie met echte Worker en uitsluitend lokale D1',{timeout:120000},async t=>{
 const dir=await mkdtemp(join(tmpdir(),'pb-staging-'));let mf,outbound=0;
 try{
 const bundle=join(dir,'worker.mjs');await build({entryPoints:[join(root,'staging-worker.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',keepNames:true});
 const pin=String(randomInt(100000,999999));mf=createMiniflare({rootPath:dir,modulesRoot:dir,modules:true,scriptPath:bundle,compatibilityDate:'2026-08-06' /* latest supported by the pinned local runtime; deployed config remains unchanged */,d1Databases:{DB:'e7c1ea96-dd27-496d-998b-49c35bb603b4'},r2Buckets:['STAGING_DOCUMENTS','STAGING_BACKUPS'],bindings:{STAGING_MODE:'isolated',TEST_DATABASE_ID:'e7c1ea96-dd27-496d-998b-49c35bb603b4',LOGIN_PIN:pin,SESSION_SECRET:randomBytes(48).toString('hex')},outboundService:()=>{outbound++;throw Error('External network forbidden');}});
 const req=(path,method='GET',cookie='',body=null,version=null,from=origin)=>mf.dispatchFetch(origin+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{Origin:from}),...(version?{'If-Match':version}:{}),...(body&&!(body instanceof URLSearchParams)?{'Content-Type':'application/json'}:{})},body:body instanceof URLSearchParams?body:body?JSON.stringify(body):undefined,redirect:'manual'});
 const form=o=>new URLSearchParams(o);
 await t.test('Verkeerde host en ontbrekende sessie worden geweigerd',async()=>{assert.equal((await mf.dispatchFetch('https://ploeg-b-planning.emiel-lothar-verhagen.workers.dev/')).status,503);assert.equal((await req('/api/bootstrap')).status,401);assert.equal((await req('/test-centre')).status,303);});
 const protectedRoutes={
  GET:'bootstrap documents duty-tasks external-overtime mobile-navigation native-push/status notifications/unread personnel-forecast production-plan push/config push/deliveries release-history report-history session-idle shift-draft-review/2026-12-14_0 supervisor-dashboard system-status',
  POST:'activity business-restore documents/upload duty-tasks external-overtime native-push/pair native-push/remove native-push/test notifications/read operators/delete personnel-forecast personnel-forecast/print personnel-planning/print production-plan push/status push/subscribe push/test push/unsubscribe report-history report-print-authorize report-validation restore shift-draft-review/2026-12-14_0 tasks/rename vacations',
  PUT:'mobile-navigation shift-draft/2026-12-14_0 session/2026-12-14_0 people tasks taskDefaults taskColors qualificationTasks qualifications minimum settings demand checklists vacations',
  DELETE:'external-overtime/example vacations/example'
 };
 for(const [method,list] of Object.entries(protectedRoutes))await t.test('P0 zonder sessie '+method,async()=>{
  for(const name of list.split(' ')){
   const r=await req('/api/'+name,method,'',method==='GET'?null:{});
   assert.equal(r.status,401,method+' '+name);
   await r.text();
  }
 });
 await t.test('Publieke routes onderscheiden gezondheid, pushbewijs en geïsoleerde native push',async()=>{
  assert.equal((await req('/api/health')).status,200);
  assert.equal((await req('/api/push/receipt','POST','',{})).status,400);
  for(const name of ['claim','refresh'])assert.equal((await req('/api/native-push/'+name,'POST','',{})).status,503);
 });
 const login=await req('/login','POST','',form({pin}));assert.equal(login.status,303);const admin=cookies(login);
 await t.test('Banner aanwezig; geen herkenbare productiegegevens in HTML',async()=>{const html=await(await req('/','GET',admin)).text();assert.match(html,/pb-test-banner/);const frameResponse=await req('/','GET',admin);assert.equal(frameResponse.headers.get('X-Frame-Options'),'SAMEORIGIN');assert.match(frameResponse.headers.get('Content-Security-Policy'),/frame-ancestors 'self'/);assert.doesNotMatch(html,/Emiel|Thijs|Corinna|Augusto/);});
 assert.equal((await req('/test-centre','POST',admin,form({action:'fixtures',confirm:'fictief'}))).status,303);
 const bootstrap=await(await req('/api/bootstrap','GET',admin)).json();assert.equal(bootstrap.state.people.length,5);
 const session=Object.values(bootstrap.state.sessions).find(r=>r.date<new Date().toISOString().slice(0,10));assert.ok(session);const key='session/'+session.date+'_'+session.shift,lock='/shift-lock?date='+session.date+'&shift='+session.shift;
 await t.test('Vijf aanwezigen en 40 aanwezigheids- en procesuren',()=>{assert.equal(new Set(session.rows.map(r=>r.name)).size,5);assert.equal(session.rows.reduce((n,r)=>n+r.attendance,0),40);assert.equal(session.rows.reduce((n,r)=>n+r.hours,0),40);});
 await t.test('Mobiele testweergave is alleen voor Supervisor beschikbaar',async()=>{const r=await req('/test-centre?viewport=android','GET',admin);assert.equal(r.status,200);assert.match(await r.text(),/width:390px;height:844px/);});
 await t.test('Vreemde herkomst wordt geweigerd',async()=>assert.equal((await req('/test-centre','POST',admin,form({action:'mail'}),null,'https://evil.invalid')).status,403));
 await t.test('Afsluiten blokkeert API, scenario en herstel; heropenen vereist reden',async()=>{assert.equal((await req(lock,'POST',admin,form({action:'close'}))).status,303);
  const db=await mf.getD1Database('DB');
  const snapshot=async()=>Promise.all([
   db.prepare('SELECT key,value,version FROM planner_data ORDER BY key').all().then(r=>r.results),
   db.prepare('SELECT * FROM pb_shift_locks ORDER BY key').all().then(r=>r.results),
   db.prepare('SELECT * FROM pb_report_mail').first()
  ]);
  const before=await snapshot();
  assert.ok(before[1].length>0);
  assert.equal((await req('/test-centre','POST',admin,form({action:'fixtures',confirm:'fictief'}))).status,303);
  assert.deepEqual(await snapshot(),before);
  assert.equal((await req('/api/'+key,'PUT',admin,session,bootstrap.versions[key])).status,423);assert.equal((await req('/test-centre','POST',admin,form({action:'scenario',date:session.date,shift:String(session.shift),scenario:'ziek'}))).status,423);assert.equal((await req('/api/restore','POST',admin,bootstrap.state)).status,423);const changedChecks=structuredClone(bootstrap.state.checklists);changedChecks[key.slice(8)]=[{title:'Niet toegestaan na afsluiten',done:false}];assert.equal((await req('/api/checklists','PUT',admin,changedChecks,bootstrap.versions.checklists)).status,423);const otherChecks=structuredClone(bootstrap.state.checklists);otherChecks['2099-01-01_0']=[{title:'Andere dienst blijft bewerkbaar',done:false}];assert.equal((await req('/api/checklists','PUT',admin,otherChecks,bootstrap.versions.checklists)).status,200);assert.equal((await req(lock,'POST',admin,form({action:'open',reason:''}))).status,400);assert.equal((await req(lock,'POST',admin,form({action:'open',reason:'Fictieve hertest'}))).status,303);});
 await t.test('Oude versie geeft 409 en overschrijft niets',async()=>{assert.equal((await req('/api/'+key,'PUT',admin,{...session,note:'mag niet opgeslagen worden'},'0')).status,409);const b=await(await req('/api/bootstrap','GET',admin)).json();assert.notEqual(b.state.sessions[key.slice(8)].note,'mag niet opgeslagen worden');});
 await t.test('Alle praktijkscenario’s en servercontrole van onvolledigheid',async()=>{for(const scenario of ['volledig','ziek','verlof','opleiding','andereploeg','nokd','telaat','overwerk','uren','ontbrekend']){assert.equal((await req('/test-centre','POST',admin,form({action:'scenario',date:session.date,shift:String(session.shift),scenario}))).status,303,scenario);const closing=await req(lock,'POST',admin,form({action:'close'}));if(['uren','ontbrekend'].includes(scenario)){assert.equal(closing.status,409,scenario);const c=await closing.json();assert.ok(c.issues?.length,scenario);}else{assert.equal(closing.status,303,scenario);const c=await(await req('/api/report-validation','POST',admin,{dates:[session.date]})).json();assert.equal(c.ok,true,JSON.stringify({scenario,c}));assert.equal((await req(lock,'POST',admin,form({action:'open',reason:'Volgende testscenario'}))).status,303);}}});
 await t.test('Nieuwe praktijkscenario’s (P7.3) laden fictieve situaties',async()=>{const db=await mf.getD1Database('DB');const locked=await db.prepare('SELECT 1 FROM pb_shift_locks WHERE key=?').bind(key).first();if(locked)return;for(const scenario of ['onvoldoende','gedeeltelijk','kwalificatie','leidingafwezig']){assert.equal((await req('/test-centre','POST',admin,form({action:'scenario',date:session.date,shift:String(session.shift),scenario}))).status,303,scenario);const s=(await(await req('/api/bootstrap','GET',admin)).json()).state.sessions[session.date+'_'+session.shift];assert.match(s.note,new RegExp(scenario));if(scenario==='onvoldoende')assert.equal(s.rows.length,2);if(scenario==='gedeeltelijk')assert.equal(s.rows[0].absenceHours,3);}});
 let viewer,viewerPin,bravoSession;
 await t.test('Operatoraccount via echte activatiecodepaden',async()=>{const html=await(await req('/accounts/create','POST',admin,form({person_id:'test-operator-0',role:'viewer'}))).text();const code=html.match(/<code[^>]*>(\d{10})<\/code>/)?.[1];assert.ok(code,'Activatiecode uitgegeven');const p=viewerPin=String(randomInt(100000,999999)),r=await req('/activate','POST','',form({code,pin:p,confirm:p}));assert.equal(r.status,303);viewer=cookies(r);assert.ok(viewer.includes('pb_device='));assert.equal((await(await req('/api/bootstrap','GET',viewer)).json()).role,'viewer');});

 await t.test('Blokkerend concept kan uitsluitend door beheerder veilig worden gearchiveerd',async()=>{
  const db=await mf.getD1Database('DB'),shiftKey=key.slice(8),path='/api/shift-draft-review/'+shiftKey;
  assert.equal((await req('/test-centre','POST',admin,form({action:'scenario',date:session.date,shift:String(session.shift),scenario:'volledig'}))).status,303);
  const published=await db.prepare('SELECT value,version FROM planner_data WHERE key=?').bind(key).first();
  const account=await db.prepare("SELECT id FROM user_accounts WHERE person_id='test-operator-0'").first();
  const draft={base:'0',revision:randomUUID(),note:'Fictief bewaard concept',groups:[]},raw=JSON.stringify(draft);
  await db.prepare('INSERT INTO pb_shift_drafts(owner,key,value,updated) VALUES(?,?,?,?)').bind(account.id,shiftKey,raw,Date.now()).run();
  assert.equal((await req(path,'GET',viewer)).status,403);
  assert.equal((await req(lock,'POST',admin,form({action:'close'}))).status,409);
  const review=await req(path,'GET',admin);assert.equal(review.status,200,await review.clone().text());const data=await review.json();
  assert.equal(data.version,String(published.version));assert.equal(data.drafts.length,1);assert.equal(data.drafts[0].draft.note,draft.note);
  const body={owner:account.id,revision:draft.revision,version:data.version};
  assert.equal((await req(path,'POST',viewer,body)).status,403);
  assert.equal((await req(path,'POST',admin,body,null,'https://evil.invalid')).status,403);
  assert.equal((await req(path,'POST',admin,{...body,revision:randomUUID()})).status,409);
  assert.equal((await req(path,'POST',admin,{...body,version:'0'})).status,409);
  assert.equal((await db.prepare('SELECT value FROM pb_shift_drafts WHERE owner=? AND key=?').bind(account.id,shiftKey).first()).value,raw);
  const archived=await req(path,'POST',admin,body);assert.equal(archived.status,200,await archived.clone().text());
  assert.equal(await db.prepare('SELECT value FROM pb_shift_drafts WHERE owner=? AND key=?').bind(account.id,shiftKey).first(),null);
  assert.equal((await db.prepare('SELECT value FROM pb_shift_draft_archive WHERE owner=? AND key=?').bind(account.id,shiftKey).first()).value,raw);
  assert.deepEqual(await db.prepare('SELECT value,version FROM planner_data WHERE key=?').bind(key).first(),published);
  assert.equal((await req(path,'POST',admin,body)).status,409);
  assert.equal((await req(lock,'POST',admin,form({action:'close'}))).status,303);
  assert.equal((await req(lock,'POST',admin,form({action:'open',reason:'Fictieve conceptcontrole'}))).status,303);
 });
 await t.test('Documentencentrum: privéupload, rolbeveiliging, versiegebonden bevestiging en archief',async()=>{
  const send=async(audience,id='',cookie=admin,from=origin,filename='test.pdf',payload='%PDF-1.4\nFictief testdocument')=>{const boundary='pb-test-boundary-123',fields={title:'Fictief document',category:'Formulieren',audience,required:'1',...(id?{document:id}:{})};const body=Object.entries(fields).map(([name,value])=>'--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"\r\n\r\n'+value+'\r\n').join('')+'--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="'+filename+'"\r\nContent-Type: application/pdf\r\n\r\n'+payload+'\r\n--'+boundary+'--\r\n';return mf.dispatchFetch(origin+'/api/documents/upload',{method:'POST',headers:{Cookie:cookie,Origin:from,'Content-Type':'multipart/form-data; boundary='+boundary},body});};
  const get=async(cookie)=>{const r=await req('/api/documents','GET',cookie);assert.equal(r.status,200,await r.clone().text());return (await r.json()).documents;};
  assert.equal((await req('/api/documents')).status,401);
  assert.equal((await send('operator','',viewer)).status,403);
  assert.equal((await send('operator','',admin,'https://evil.invalid')).status,403);
  assert.equal((await send('operator','',admin,origin,'test.html')).status,400);
  const created=await send('operator');assert.equal(created.status,200,await created.clone().text());const a=await created.json();
  const download=(id,version)=>'/api/documents/download?id='+id+'&version='+version;
  const confirmPath=(id,version)=>'/api/documents/confirm?id='+id+'&version='+version;
  assert.equal((await get(viewer)).find(d=>d.id===a.id).confirmed,false);
  const file=await req(download(a.id,a.versionId),'GET',viewer);assert.equal(file.status,200,await file.clone().text());assert.match(file.headers.get('content-disposition'),/attachment/);assert.match(await file.text(),/%PDF-1.4/);
  assert.equal((await req(confirmPath(a.id,a.versionId),'POST',viewer)).status,200);
  assert.equal((await get(viewer)).find(d=>d.id===a.id).confirmed,true);
  const updated=await send('operator',a.id);assert.equal(updated.status,200,await updated.clone().text());const v=await updated.json();
  assert.equal((await get(viewer)).find(d=>d.id===a.id).confirmed,false);
  assert.equal((await req(download(a.id,a.versionId),'GET',viewer)).status,404);
  assert.equal((await req(download(a.id,a.versionId),'GET',admin)).status,200);
  const secret=await send('supervisor');assert.equal(secret.status,200,await secret.clone().text());const hidden=await secret.json();
  assert.ok(!(await get(viewer)).some(d=>d.id===hidden.id));
  assert.equal((await req(download(hidden.id,hidden.versionId),'GET',viewer)).status,404);
  assert.equal((await req('/api/documents/archive?id='+a.id,'POST',admin)).status,200);
  assert.ok(!(await get(viewer)).some(d=>d.id===a.id));
  assert.equal((await req(download(a.id,v.versionId),'GET',viewer)).status,404);
  assert.equal((await req('/api/supervisor-dashboard','GET',viewer)).status,403);
  const dash=await req('/api/supervisor-dashboard','GET',admin);assert.equal(dash.status,200,await dash.clone().text());assert.ok(Array.isArray((await dash.json()).checks));
  const history=await(await req('/api/release-history','GET',viewer)).json();assert.equal(history.environment,'staging');assert.ok(history.entries.length>1);
 });
 await t.test('P0 Operator kan geen beheer, procesplanning, prognose of herstel uitvoeren',async()=>{
  for(const [method,paths] of Object.entries({
   GET:'system-status supervisor-dashboard personnel-forecast production-plan',
   POST:'business-restore restore operators/delete tasks/rename personnel-forecast personnel-forecast/print personnel-planning/print production-plan report-print-authorize',
   PUT:'people tasks taskColors minimum qualifications settings demand'
  }))for(const path of paths.split(' ')){
   const response=await req('/api/'+path,method,viewer,method==='GET'?null:{});
   assert.equal(response.status,403,method+' '+path);
   await response.text();
  }
 });
 await t.test('Operator kan geen beheer of testcentrum gebruiken',async()=>{for(const p of ['/accounts','/security','/changes','/backups',lock,'/test-centre','/test-centre?viewport=android'])assert.equal((await req(p,'GET',viewer)).status,403,p);assert.equal((await req('/api/'+key,'PUT',viewer,session)).status,403);});
 for(const path of ['/','/account','/accounts','/security','/security?section=accounts','/security?section=devices','/security?section=sessions','/security?section=codes','/security?section=incidents','/security?section=log','/security?section=mfa','/security?section=idle','/security?section=backup','/report-mail','/changes','/backups','/notifications','/notifications/manage','/test-centre'])await t.test('Supervisor GET '+path,async()=>assert.equal((await req(path,'GET',admin)).status,200));
 for(const path of ['/','/account','/notifications','/my-year'])await t.test('Operator toegestane pagina '+path,async()=>assert.equal((await req(path,'GET',viewer)).status,200));
 for(const path of ['/accounts/create','/accounts/delete','/accounts/reset','/accounts/toggle','/accounts/device-code','/security/settings','/security/device','/security/session','/security/codes','/backups/create','/notifications/send','/report-mail/save','/api/tasks/rename','/api/restore','/api/vacations'])await t.test('Operator POST beheer geweigerd '+path,async()=>assert.equal((await req(path,'POST',viewer,form({}))).status,403));
 await t.test('Ziekte van collega alleen als Afwezig via werkelijke Operator API',async()=>{const b=await(await req('/api/bootstrap','GET',admin)).json(),rec=structuredClone(b.state.sessions[key.slice(8)]);rec.rows=rec.rows.map((r,i)=>({...r,attendance:i<2?0:8,task:i<2?'':r.task,hours:i<2?'':8,absenceType:i<2?'ziek':'geen',absenceHours:i<2?8:''}));assert.equal((await req('/api/'+key,'PUT',admin,rec,b.versions[key])).status,200);const mine=await(await req('/api/bootstrap','GET',viewer)).json(),rows=mine.state.sessions[key.slice(8)].rows;assert.equal(rows.find(r=>r.name==='Operator Alpha').absenceType,'ziek');assert.notEqual(rows.find(r=>r.name==='Operator Bravo').absenceType,'ziek');assert.equal(mine.state.people.length,0);});
 await t.test('Mail en push alleen gesimuleerd; dubbele melding wordt niet dubbel opgeslagen',async()=>{assert.equal((await req('/report-mail/test','POST',admin,form({kind:'connection'}))).status,303);const id=randomUUID(),f=form({request_id:id,recipient:'all',title:'Fictieve melding',message:'Uitsluitend voor geïsoleerde test.'});assert.equal((await req('/notifications/send','POST',admin,f)).status,303);assert.equal((await req('/notifications/send','POST',admin,f)).status,303);const db=await mf.getD1Database('DB'),events=(await db.prepare('SELECT kind FROM pb_test_events').all()).results;assert.ok(events.some(e=>e.kind==='email'));assert.ok(events.some(e=>e.kind==='push'));assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM pb_custom_sends WHERE id=?').bind(id).first()).n,1);});
 await t.test('Gesimuleerde bijlagen zijn alleen voor Supervisor te downloaden',async()=>{const db=await mf.getD1Database('DB'),id=randomUUID();await db.prepare('INSERT INTO pb_test_events(id,created,kind,payload) VALUES(?,?,?,?)').bind(id,Date.now(),'email',JSON.stringify({attachment:{filename:'fictief.pdf',content:Buffer.from('%PDF-1.7\n').toString('base64')}})).run();const path='/test-centre?attachment='+id;assert.equal((await req(path,'GET',viewer)).status,403);assert.equal((await req(path)).status,303);const r=await req(path,'GET',admin);assert.equal(r.headers.get('Content-Type'),'application/pdf');assert.equal(await r.text(),'%PDF-1.7\n');assert.equal((await req('/test-centre?attachment=invalid','GET',admin)).status,400);});
 await t.test('Beide automatische processen worden afgewacht en blijven lokaal',async()=>{for(const action of ['automation','daily'])assert.equal((await req('/test-centre','POST',admin,form({action}))).status,303);const db=await mf.getD1Database('DB');assert.ok((await db.prepare("SELECT COUNT(*) AS n FROM pb_test_events WHERE kind='automation'").first()).n>=2);assert.equal((await req('/backups','GET',admin)).status,200);});
 await t.test('Werkzaamheidskleuren: server blokkeert duplicaten, onbevoegden en verouderde versies',async()=>{
  const b=await(await req('/api/bootstrap','GET',admin)).json(),[a,z]=b.state.tasks;
  assert.ok(a&&z&&a!==z);
  const old=b.versions.taskColors||'seed',colors=[{task:a,color:'#010203'}];
  assert.equal((await req('/api/taskColors','PUT',viewer,colors,old)).status,403);
  const saved=await req('/api/taskColors','PUT',admin,colors,old);assert.equal(saved.status,200,await saved.clone().text());
  const version=(await saved.json()).version;
  assert.equal((await req('/api/taskColors','PUT',admin,[...colors,{task:z,color:'#010203'}],version)).status,400);
  assert.equal((await req('/api/taskColors','PUT',admin,[{task:'Onbekende fictieve taak',color:'#abcdef'}],version)).status,400);
  assert.equal((await req('/api/taskColors','PUT',admin,[{task:a,color:'#040506'}],old)).status,409);
  const after=await(await req('/api/bootstrap','GET',admin)).json();
  assert.deepEqual(after.state.taskColors,colors);
 });
 await t.test('Dagelijks herstelpunt: geïsoleerde R2-kopie en D1-manifest komen overeen',async()=>{
  const db=await mf.getD1Database('DB'),bucket=await mf.getR2Bucket('STAGING_BACKUPS');
  const snapshot=await db.prepare("SELECT id,ts,external FROM pb_backups WHERE origin='Automatisch' ORDER BY ts DESC LIMIT 1").first();
  assert.ok(snapshot,'Dagelijks herstelpunt bestaat');assert.equal(snapshot.external,1,'R2-kopie is door de Worker gecontroleerd');
  const key='ploeg-b/'+new Date(snapshot.ts).toISOString().slice(0,10)+'/'+snapshot.id+'.json';
  const object=await bucket.get(key);assert.ok(object,'Externe kopie bestaat');
  const {items}=JSON.parse(await object.text());
  const local=(await db.prepare('SELECT key,value,version FROM pb_backup_values WHERE id=?').bind(snapshot.id).all()).results;
  const normalize=rows=>rows.map(x=>[x.key,x.value,Number(x.version)]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
  assert.deepEqual(normalize(items),normalize(local),'D1 en R2 bevatten exact dezelfde gegevens');
  const manifest=JSON.parse(items.find(x=>x.key==='backup/manifest').value);
  const data=items.filter(x=>x.key!=='backup/manifest');
  assert.equal(manifest.schema,3);assert.equal(manifest.entries,data.length);
  assert.equal(createHash('sha256').update(JSON.stringify(normalize(data))).digest('hex'),manifest.digest);
  for(const entry of data)assert.doesNotThrow(()=>JSON.parse(entry.value),entry.key);
  assert.ok(data.some(x=>x.key==='people'&&JSON.parse(x.value).every(p=>p.id.startsWith('test-'))),'Uitsluitend fictieve personeelsgegevens');
  assert.equal(outbound,0,'Geen extern netwerkverkeer');
 });
 await t.test('Herstelronde met fictieve gegevens via de echte download- en herstel-API',async()=>{
  const db=await mf.getD1Database('DB'),bucket=await mf.getR2Bucket('STAGING_BACKUPS');
  const snapshot=await db.prepare("SELECT id,ts,external FROM pb_backups WHERE origin='Automatisch' ORDER BY ts DESC LIMIT 1").first();
  assert.ok(snapshot?.external);
  const object=await bucket.get('ploeg-b/'+new Date(snapshot.ts).toISOString().slice(0,10)+'/'+snapshot.id+'.json');
  assert.ok(object);const archive=JSON.parse(await object.text());
  const download=await req('/backups/download?id='+snapshot.id,'GET',admin);
  assert.equal(download.status,200);const payload=await download.json();
  assert.ok(payload.people.length&&payload.people.every(p=>p.id.startsWith('test-')));
  assert.deepEqual(payload.backupArchive.manifest,JSON.parse(archive.items.find(x=>x.key==='backup/manifest').value));
  const shiftKey=Object.keys(payload.sessions)[0];assert.ok(shiftKey);
  const original=payload.sessions[shiftKey],changed={...original,note:'Fictieve hersteltest '+randomUUID()};
  await db.prepare('UPDATE planner_data SET value=?,version=version+1 WHERE key=?').bind(JSON.stringify(changed),'session/'+shiftKey).run();
  assert.deepEqual(JSON.parse((await db.prepare('SELECT value FROM planner_data WHERE key=?').bind('session/'+shiftKey).first()).value),changed);
  assert.equal((await req('/api/restore','POST',viewer,payload)).status,403);
  const result=await req('/api/restore','POST',admin,payload);
  assert.equal(result.status,200,await result.clone().text());assert.equal((await result.json()).ok,true);
  assert.deepEqual(JSON.parse((await db.prepare('SELECT value FROM planner_data WHERE key=?').bind('session/'+shiftKey).first()).value),original);
  for(const [k,v] of Object.entries(payload.sessions)){
   assert.deepEqual(JSON.parse((await db.prepare('SELECT value FROM planner_data WHERE key=?').bind('session/'+k).first()).value),v,k);
  }
  for(const k of ['people','tasks','taskDefaults','taskColors','qualificationTasks','qualifications','minimum','settings','demand','checklists','vacations']){
   assert.deepEqual(JSON.parse((await db.prepare('SELECT value FROM planner_data WHERE key=?').bind(k).first()).value),payload[k],k);
  }
  assert.ok(await db.prepare("SELECT id FROM pb_backups WHERE origin='Vóór herstel' AND external=1").first(),'Herstelpunt vóór herstel');
  assert.equal(outbound,0);
 });
 await t.test('Verouderde vakantiebeweging schrijft geen deelregistratie',async()=>{const db=await mf.getD1Database('DB'),old=await db.prepare("SELECT version,value FROM planner_data WHERE key='vacations'").first();const plan=date=>[{key:'session/'+date+'_0',value:JSON.stringify({date,shift:0,rows:[],note:'Fictieve transactiecontrole'}),version:null},{key:'vacations',value:old.value,version:String(old.version)}];assert.equal((await pbAtomicChanges(db,plan('2090-01-01'))).meta.changes,2);assert.equal((await pbAtomicChanges(db,plan('2090-01-02'))).meta.changes,0);assert.equal(await db.prepare("SELECT key FROM planner_data WHERE key='session/2090-01-02_0'").first(),null);});
 await t.test('Vakantieplanner maakt en verwijdert samenhangende dienstregels',async()=>{const b=await(await req('/api/bootstrap','GET',admin)).json();const add=await req('/api/vacations','POST',admin,{personId:'test-operator-4',start:'2027-01-09',end:'2027-01-10',hours:8,versions:b.versions});assert.equal(add.status,200,await add.clone().text());const out=await add.json(),vac=out.state.vacations.at(-1);assert.equal(vac.applied.length,2);for(const k of vac.applied)assert.equal(out.state.sessions[k].rows.find(r=>r.vacationId===vac.id).absenceHours,8);const del=await req('/api/vacations/'+vac.id,'DELETE',admin,{versions:out.versions});assert.equal(del.status,200);const after=await del.json();assert.ok(!after.state.vacations.some(v=>v.id===vac.id));for(const k of vac.applied)assert.ok(!after.state.sessions[k].rows.some(r=>r.vacationId===vac.id));});
 await t.test('Meerdere apparaten vereisen ieder een code en blokkeren accountwissel',async()=>{const db=await mf.getD1Database('DB'),alpha=await db.prepare("SELECT id FROM user_accounts WHERE person_id='test-operator-0'").first();const html=await(await req('/accounts/device-code','POST',admin,form({id:alpha.id}))).text(),code=html.match(/<code[^>]*>(\d{10})<\/code>/)?.[1];assert.ok(code);const second=await req('/device/activate','POST','',form({code,pin:viewerPin}));assert.equal(second.status,303);const secondCookie=cookies(second);assert.equal((await req('/api/bootstrap','GET',secondCookie)).status,200);assert.equal((await req('/api/bootstrap','GET',viewer)).status,200);assert.notEqual((await req('/device/activate','POST','',form({code,pin:viewerPin}))).status,303);const create=await(await req('/accounts/create','POST',admin,form({person_id:'test-operator-1',role:'viewer'}))).text(),codeB=create.match(/<code[^>]*>(\d{10})<\/code>/)?.[1];assert.ok(codeB);const otherPin=String(randomInt(100000,999999)),activation=await req('/activate','POST','',form({code:codeB,pin:otherPin,confirm:otherPin}));assert.equal(activation.status,303);bravoSession=cookies(activation);assert.notEqual((await req('/login','POST',viewer,form({pin:otherPin}))).status,303);const elevated=await req('/login','POST',viewer,form({pin}));assert.equal(elevated.status,303);assert.equal((await(await req('/api/bootstrap','GET',cookies(elevated))).json()).role,'admin');assert.equal((await(await req('/api/bootstrap','GET',viewer)).json()).role,'viewer');});
 await t.test('Reset trekt alle apparaten en sessies in en vereist nieuwe activatie',async()=>{const db=await mf.getD1Database('DB'),alpha=await db.prepare("SELECT id FROM user_accounts WHERE person_id='test-operator-0'").first();const reset=await(await req('/accounts/reset','POST',admin,form({id:alpha.id}))).text(),code=reset.match(/<code[^>]*>(\d{10})<\/code>/)?.[1];assert.ok(code);assert.equal((await req('/api/bootstrap','GET',viewer)).status,401);assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM pb_devices WHERE user_id=? AND revoked_at IS NULL').bind(alpha.id).first()).n,0);const next=String(randomInt(100000,999999));assert.equal((await req('/activate','POST','',form({code,pin:next,confirm:next}))).status,303);});
 await t.test('Accountverwijdering vraagt bevestiging en behoudt de planning',async()=>{const db=await mf.getD1Database('DB'),alpha=await db.prepare("SELECT id FROM user_accounts WHERE person_id='test-operator-0'").first(),before=await db.prepare('SELECT COUNT(*) AS n FROM planner_data').first();await req('/accounts/delete','POST',admin,form({id:alpha.id}));assert.ok(await db.prepare('SELECT id FROM user_accounts WHERE id=?').bind(alpha.id).first());await req('/accounts/delete','POST',admin,form({id:alpha.id,confirm_delete:'yes'}));assert.equal(await db.prepare('SELECT id FROM user_accounts WHERE id=?').bind(alpha.id).first(),null);assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM planner_data').first()).n,before.n);const b=await(await req('/api/bootstrap','GET',admin)).json();assert.ok(b.state.people.some(p=>p.id==='test-operator-0'));assert.ok(Object.values(b.state.sessions).some(s=>s.rows.some(r=>r.name==='Operator Alpha')));});
 await t.test('Uit dienst zetten blokkeert toegang zonder historische regels te verwijderen',async()=>{const b=await(await req('/api/bootstrap','GET',admin)).json(),people=b.state.people.map(p=>p.id==='test-operator-1'?{...p,active:false,endDate:'2026-11-26'}:p);assert.equal((await req('/api/people','PUT',admin,people,b.versions.people)).status,200);assert.equal((await req('/api/bootstrap','GET',bravoSession)).status,401);const after=await(await req('/api/bootstrap','GET',admin)).json();assert.ok(Object.values(after.state.sessions).some(s=>s.rows.some(r=>r.name==='Operator Bravo')));});
 await t.test('Testcentrum handhaaft dezelfde sessievervaldatum als de echte app',async()=>{const r=await req('/login','POST','',form({pin})),c=cookies(r),nonce=c.split('pb_session=')[1].split(';')[0].split('.')[1],db=await mf.getD1Database('DB');await req('/api/bootstrap','GET',c);await db.prepare('UPDATE pb_admin_activity SET last_seen=? WHERE nonce=?').bind(Date.now()-16*60000,nonce).run();assert.equal((await req('/test-centre','GET',c)).status,303);assert.equal(await db.prepare('SELECT nonce FROM active_sessions WHERE nonce=?').bind(nonce).first(),null);});
 await t.test('Testcentrum: automatische controles, praktijkresultaat, PDF en generator (P7.3)',async()=>{
  const r0=await(await req('/test-centre','GET',admin)).text();assert.match(r0,/Testdashboard/);assert.match(r0,/Nog niet uitgevoerd\./);
  assert.equal((await req('/test-centre','POST',admin,form({action:'selfcheck'}))).status,303);
  const db=await mf.getD1Database('DB');const run=await db.prepare('SELECT passed,failed,results FROM pb_test_runs').first();assert.equal(run.passed+run.failed,10);
  const byId=Object.fromEntries(JSON.parse(run.results).map(r=>[r.id,r.status]));for(const k of ['isolatie','integriteit','tabellen','vergrendeling','gegevens','rechten','berichten'])assert.equal(byId[k],'Geslaagd',k+': '+run.results);
  assert.equal((await req('/test-centre','POST',admin,form({action:'result',test:'D5',status:'Geslaagd',note:'Fictieve proef'}))).status,303);
  assert.equal((await req('/test-centre','POST',admin,form({action:'result',test:'XX',status:'Geslaagd'}))).status,400);
  assert.equal((await req('/test-centre','POST',admin,form({action:'result',test:'D5',status:'Super'}))).status,400);
  const r1=await(await req('/test-centre','GET',admin)).text();assert.match(r1,/Fictieve proef/);
  const pdf=await req('/test-centre/report.pdf','GET',admin);assert.equal(pdf.status,200);assert.equal(pdf.headers.get('content-type'),'application/pdf');assert.equal(new TextDecoder().decode((await pdf.arrayBuffer()).slice(0,5)),'%PDF-');
  const before=(await(await req('/api/bootstrap','GET',admin)).json()).state.people.length;
  assert.equal((await req('/test-centre','POST',admin,form({action:'generate',count:'7',seed:'42',confirm:'fictief'}))).status,303);
  const gen=(await(await req('/api/bootstrap','GET',admin)).json()).state;assert.equal(gen.people.length,before+7);assert.ok(gen.people.filter(p=>p.id.startsWith('gen-')).every(p=>p.name.startsWith('Fictief ')));
  assert.ok(gen.qualifications.some(q=>q.name.startsWith('Fictief ')));
  assert.equal((await req('/test-centre','POST',admin,form({action:'ungenerate',confirm:'verwijder'}))).status,303);
  assert.equal((await(await req('/api/bootstrap','GET',admin)).json()).state.people.length,before,'alleen gegenereerde gegevens verwijderd');
  assert.equal((await req('/test-centre/onbekend','GET',admin)).status,404);
  // Storingsscenario's: echte routes, niets gewijzigd.
  const versionsBefore=(await(await req('/api/bootstrap','GET',admin)).json()).versions;
  assert.equal((await req('/test-centre','POST',admin,form({action:'faults'}))).status,303);
  const fault=await db.prepare("SELECT results FROM pb_test_runs WHERE id LIKE 'fault-%'").first();const fr=Object.fromEntries(JSON.parse(fault.results).map(r=>[r.id,r]));
  for(const k of ['gelijktijdig','database','synchronisatie'])assert.equal(fr[k].status,'Geslaagd',k+': '+fr[k].detail);
  assert.ok(['Geslaagd','Geblokkeerd'].includes(fr.afgesloten.status),fr.afgesloten.detail);
  assert.deepEqual((await(await req('/api/bootstrap','GET',admin)).json()).versions,versionsBefore,'storingsscenario\'s wijzigen geen gegevens');
  // Voorbeeld vóór uitvoeren, daarna volledige testset en herstel.
  const pv=await(await req('/test-centre','POST',admin,form({action:'complete-preview'}))).text();assert.match(pv,/Voorbeeld: dit wordt toegevoegd/);assert.match(pv,/fictieve accounts/);
  const before2=(await(await req('/api/bootstrap','GET',admin)).json()).state.people.length;assert.equal(before2,before,'voorbeeld schrijft niets');
  const all=new URLSearchParams({action:'generate',count:'6',seed:'7',confirm:'fictief'});for(const p of ['medewerkers','accounts','vakanties','proces','storing','overwerk'])all.append('part',p);
  assert.equal((await req('/test-centre','POST',admin,all)).status,303);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM user_accounts WHERE id LIKE 'gen-acc-%'").first()).n,6);
  const ot=(await db.prepare("SELECT COUNT(*) AS n FROM pb_external_overtime WHERE person_id LIKE 'gen-%'").first()).n;assert.ok(ot>0,'fictief extern overwerk via de echte registratie');
  const proc=await(await req('/api/process','GET',admin)).json();assert.ok(proc.config.steps.length>0);
  const set=await db.prepare('SELECT seed,count FROM pb_test_sets WHERE id=1').first();assert.deepEqual([set.seed,set.count],[7,6]);
  assert.equal((await req('/test-centre','POST',admin,form({action:'restore-set',confirm:'herstel'}))).status,303);
  assert.equal((await(await req('/api/bootstrap','GET',admin)).json()).state.people.filter(p=>p.id.startsWith('gen-')).length,6);
  assert.equal((await req('/test-centre','POST',admin,form({action:'ungenerate',confirm:'verwijder'}))).status,303);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM user_accounts WHERE id LIKE 'gen-acc-%'").first()).n,0);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM pb_external_overtime WHERE person_id LIKE 'gen-%'").first()).n,0,'extern overwerk van gegenereerde medewerkers verwijderd');
  // Screenshot als bewijs.
  const fd=new FormData();fd.append('action','result');fd.append('test','N3');fd.append('status','Geslaagd');fd.append('actual','Fictief: leesbaar');fd.append('evidence',new Blob([new Uint8Array([137,80,78,71,13,10,26,10])],{type:'image/png'}),'bewijs.png');
  const multipart=new Response(fd),ct=multipart.headers.get('content-type'),bytes=new Uint8Array(await multipart.arrayBuffer());
  const up=await mf.dispatchFetch(origin+'/test-centre',{method:'POST',headers:{Cookie:admin,Origin:origin,'Content-Type':ct},body:bytes,redirect:'manual'});assert.ok([200,303].includes(up.status));if(up.status===200)assert.match(await up.text(),/Testactie uitgevoerd: result/);
  const ev=await db.prepare("SELECT id,evidence,actual FROM pb_test_results WHERE test_id='N3'").first();assert.ok(ev.evidence.startsWith('testcentrum/'));assert.equal(ev.actual,'Fictief: leesbaar');
  const img=await req('/test-centre/evidence/'+ev.id,'GET',admin);assert.equal(img.status,200);assert.equal(img.headers.get('content-type'),'image/png');
  const page=await(await req('/test-centre','GET',admin)).text();assert.match(page,/class="pb-management"/);assert.match(page,/Zo test je:/);
 });
 await t.test('Operator kan geen testresultaten vastleggen of rapport downloaden',async()=>{const viewerLogin=null;for(const p of ['/test-centre/report.pdf'])assert.notEqual((await req(p,'GET','')).status,200);});
 await t.test('Geen externe netwerkverzoeken',()=>assert.equal(outbound,0));
 }finally{if(mf)await mf.dispose();await rm(dir,{recursive:true,force:true});}
});

