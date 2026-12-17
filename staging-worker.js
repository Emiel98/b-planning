import app,{initDb,tokenSession,csrfOK,getBootstrap,pbEmploymentToday,pbShiftLocks,scheduledServer} from './worker.js';
import {runSystemChecks} from './system-status.js';
import {pbBackupInspect,registerIsolatedSeed} from './worker.js';
import {buildTestState} from './staging-fixtures.js';
import {injectTheme,THEME_HEAD_SCRIPT} from './theme.js';
import {DARK_THEME_CSS} from './theme-dark.generated.js';
// Alleen het vaste themascript mag draaien (CSP-hash); verder geen scripts op testcentrumpagina's.
const THEME_SCRIPT_HASH='sha256-r17AdxSR0usUs1K4OUp8MwLbARIMa6dd2sDtpJ1OqRA=';
import {runSelfChecks,recordRun,recordResult,testOverview,renderOverview,reportPdf,buildFictitious,testCentreSchema,runFaultScenarios,failingDb,describeGeneration,GENERATOR_PARTS} from './test-centre.js';
const TEST_HOST='ploeg-b-planning-test.planningb.workers.dev';
const TEST_ID='e7c1ea96-dd27-496d-998b-49c35bb603b4';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function testEnvironmentAllowed(request,env){const host=new URL(request.url).hostname;return env.STAGING_MODE==='isolated'&&env.TEST_DATABASE_ID===TEST_ID&&!!env.DB&&[TEST_HOST,'localhost','127.0.0.1'].includes(host);}
async function testTables(db){await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS pb_test_events(id TEXT PRIMARY KEY,created INTEGER NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL)'),db.prepare('CREATE TABLE IF NOT EXISTS pb_test_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL)')]);}
export function isolatedEnv(env){
 registerIsolatedSeed(env.DB,buildTestState());
 const record=async(kind,payload)=>{await testTables(env.DB);await env.DB.prepare('INSERT INTO pb_test_events(id,created,kind,payload) VALUES(?,?,?,?)').bind(crypto.randomUUID(),Date.now(),kind,JSON.stringify(payload)).run();return {ok:true,simulated:true};};
 // Explicit allowlist: no production mail, push, backup, service or API bindings survive.
 // Alleen-lezen statustokens (P7.22) worden uitsluitend gelezen door external-status.js (GET en één GraphQL-query).
 return {DB:env.DB,LOGIN_PIN:env.LOGIN_PIN,SESSION_SECRET:env.SESSION_SECRET,PB_TEST_MODE:true,BROWSER:env.BROWSER,BACKUPS:env.STAGING_BACKUPS,DOCUMENTS:env.STAGING_DOCUMENTS,APP_VERSION:env.APP_VERSION,CF_VERSION_METADATA:env.CF_VERSION_METADATA,HANDBOOKS:env.HANDBOOKS,
 GITHUB_STATUS_TOKEN:env.GITHUB_STATUS_TOKEN,CF_STATUS_TOKEN:env.CF_STATUS_TOKEN,CF_ACCOUNT_ID:env.CF_ACCOUNT_ID,
 GOOGLE_MAIL_URL:'https://simulation.invalid/blocked',GOOGLE_MAIL_SECRET:'simulation-only-not-a-real-secret-00000000',TEST_OUTBOX:{record}};
}
async function supplementPlanning(db){
 const state=buildTestState();await pbShiftLocks(db);
 const values=[...['people','tasks','taskDefaults','qualifications','minimum','settings','demand','checklists','vacations'].map(k=>[k,state[k]]),...Object.entries(state.sessions).map(([k,v])=>['session/'+k,v])];
 // Never reset existing work, locks or mail preferences. The insert trigger also protects locked shifts.
 const add='INSERT INTO planner_data(key,value,version) SELECT ?,?,1 WHERE NOT EXISTS(SELECT 1 FROM planner_data WHERE key=?) AND NOT EXISTS(SELECT 1 FROM pb_shift_locks WHERE key=?)';
 await db.batch([...values.map(([k,v])=>db.prepare(add).bind(k,JSON.stringify(v),k,k)),db.prepare('INSERT OR IGNORE INTO pb_report_mail(id,value) VALUES(1,?)').bind(JSON.stringify({email:'supervisor@example.invalid',verified:true,day:false,cycle:false,month:false,delay:5,since:Date.now(),orientation:'portrait',alertMail:false,alertPush:false})),db.prepare("INSERT INTO pb_test_meta(key,value) VALUES('fixtures','v1') ON CONFLICT(key) DO UPDATE SET value=excluded.value")]);
}
// Schrijft plannersleutels met versieophoging, zodat de synchronisatie de wijziging oppakt.
async function saveKeys(db,values){await db.batch(Object.entries(values).map(([k,v])=>db.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=planner_data.version+1').bind(k,JSON.stringify(v))));}
function testPage(body,status=200){return new Response(injectTheme('<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Supervisor-testcentrum · Ploeg B</title><style>body{margin:0;background:#f4f7f6;color:#183b3e;font:16px system-ui}main{max-width:1000px;margin:70px auto 30px;padding:20px}section{background:white;padding:22px;border:1px solid #dce6e0;border-radius:16px;margin:16px 0}button,a.btn{display:inline-block;min-height:44px;background:#16756b;color:white;border:0;border-radius:9px;padding:12px;font:inherit;text-decoration:none;cursor:pointer}label{display:block;margin:12px 0}input,select,textarea{box-sizing:border-box;width:100%;padding:12px;border:1px solid #cbdcd3;border-radius:9px;font:inherit}form{margin:10px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#16756b}.warn{background:#fff3df;padding:14px;border-radius:10px}</style></head><body class="pb-management"><main><a class="back-link" href="/">Terug naar planning</a><h1>Testcentrum</h1><p class="warn">Alle gegevens zijn fictief. E-mail en push worden uitsluitend in het simulatieboek opgeslagen. Er is geen echte aflevering.</p>'+body+'</main></body></html>',DARK_THEME_CSS),{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src '"+THEME_SCRIPT_HASH+"'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'self'",'X-Content-Type-Options':'nosniff'}});}
async function centre(request,env,ctx){
 await initDb(env.DB);
 // Use the app's real authorisation and inactivity check; token validity alone is insufficient.
 const checked=await app.fetch(new Request(new URL('/api/access-status',request.url),{headers:{Cookie:request.headers.get('Cookie')||''}}),env,ctx);
 if(checked.status===401){const headers=new Headers({Location:new URL('/login',request.url).href,'Cache-Control':'no-store'});for(const cookie of checked.headers.getSetCookie())headers.append('Set-Cookie',cookie);return new Response(null,{status:303,headers});}
 if(!checked.ok)return checked;
 const identity=await tokenSession(request,env);
 if(!identity)return Response.redirect(new URL('/login',request.url).href,303);
 const owner=identity.userId===null,rights=new Set((await checked.json()).permissions);
 const can=key=>owner||rights.has('testcentrum.'+key);
 const forbidden=()=>new Response('Geen toegang tot deze testfunctie.',{status:403,headers:{'Cache-Control':'no-store'}});
 if(!owner&&(identity.staffRole!=='supervisor'||!can('bekijken')))return forbidden();
 const scenarioAllowed=can('scenario')&&(owner||rights.has('dienst.bewerken'));
 const simulationAllowed=can('simuleren'),logAllowed=can('logboek');
 const canRecord=owner||can('bekijken'),canRun=owner||can('simuleren'),canGenerate=owner;
 const actor=owner?'Hoofdbeheerder':String(identity.name||'Supervisor');
 // Interne aanroep van de echte app-routes met de sessie van deze gebruiker (zelfde rechten en bedrijfsregels).
 const call=(path,init={},{failDb=false}={})=>app.fetch(new Request(new URL(path,request.url),{...init,headers:{Cookie:request.headers.get('Cookie')||'',Origin:new URL(request.url).origin,...(init.headers||{})}}),failDb?{...env,DB:failingDb()}:env,ctx);
 const generate=async(parts,count,seed)=>{
  const {state}=await getBootstrap(env.DB);const gen=buildFictitious(state,{count,seed,today:pbEmploymentToday()});const done=[];
  if(parts.includes('medewerkers')){if(state.people.length+gen.people.length>200)throw new Error('Maximaal 200 medewerkers.');await saveKeys(env.DB,{people:[...state.people,...gen.people],qualifications:[...state.qualifications,...gen.qualifications]});done.push(gen.people.length+' medewerkers');}
  if(parts.includes('accounts')){const ids=gen.people.map(p=>p.id);for(const p of gen.people)await env.DB.prepare('INSERT OR IGNORE INTO user_accounts(id,name,username,person_id,role,active) VALUES(?,?,?,?,?,1)').bind('gen-acc-'+p.id.slice(4),p.name,p.id,p.id,p.planningRole==='supervisor'?'supervisor':'operator').run();done.push(ids.length+' accounts');}
  if(parts.includes('vakanties')){let ok=0;for(const v of gen.vacations){const boot=await (await call('/api/bootstrap')).json();const r=await call('/api/vacations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({personId:v.personId,start:v.start,end:v.end,hours:v.hours,versions:boot.versions})});if(r.ok)ok++;}done.push(ok+' vakanties');}
  if(parts.includes('overwerk')){let ok=0;for(const o of gen.overtime){const r=await call('/api/external-overtime',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({personId:o.personId,date:o.date,start:o.start,end:o.end,team:o.team,pauseMinutes:o.pauseMinutes,notes:o.notes})});if(r.ok)ok++;}done.push(ok+' extern-overwerkregistraties');}
  if(parts.includes('proces')||parts.includes('storing')){let proc=await call('/api/process');if(proc.ok){let d=await proc.json();if(parts.includes('proces')&&!d.config.steps.length){const r=await call('/api/process',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'template',version:d.version})});if(r.ok){d=await r.json();done.push('startproces');}}
   const inst=d.config.installations.find(i=>i.name==='Centrifuge 4'&&!i.outage);if(parts.includes('storing')&&inst){const r=await call('/api/process',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'outage',id:inst.id,out:true,reason:'Fictieve storing (testcentrum)',until:null,version:d.version})});if(r.ok)done.push('storing op '+inst.name);}}}
  await env.DB.prepare('INSERT INTO pb_test_sets(id,seed,count,options,ts) VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET seed=excluded.seed,count=excluded.count,options=excluded.options,ts=excluded.ts').bind(seed,count,JSON.stringify(parts),Date.now()).run();
  await env.TEST_OUTBOX.record('generator',{message:'Fictieve testset (startwaarde '+seed+'): '+done.join(', ')+'.'});
 };
 const ungenerate=async()=>{
  const {state}=await getBootstrap(env.DB);const genPeople=state.people.filter(p=>p.id.startsWith('gen-'));const gone=new Set(genPeople.map(p=>p.name));const used=new Set();
  for(const v of Object.values(state.sessions||{}))for(const r of v?.rows||[])if(gone.has(r.name)&&(Number(r.hours)>0||Number(r.attendance)>0))used.add(r.name);
  const ids=new Set(genPeople.filter(p=>!used.has(p.name)).map(p=>p.id));let vac=0;
  for(const v of (state.vacations||[]).filter(v=>ids.has(v.personId))){const boot=await (await call('/api/bootstrap')).json();const r=await call('/api/vacations/'+encodeURIComponent(v.id),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({versions:boot.versions})});if(r.ok)vac++;}
  const after=(await getBootstrap(env.DB)).state;const names=new Set(after.people.filter(p=>ids.has(p.id)).map(p=>p.name));
  await saveKeys(env.DB,{people:after.people.filter(p=>!ids.has(p.id)),qualifications:after.qualifications.filter(q=>!names.has(q.name))});
  for(const id of ids)await env.DB.prepare("DELETE FROM user_accounts WHERE person_id=? AND id LIKE 'gen-acc-%'").bind(id).run();
  let ot=0;for(const id of ids){try{ot+=(await env.DB.prepare("DELETE FROM pb_external_overtime WHERE person_id=? AND person_id LIKE 'gen-%' AND notes='Fictief (generator)'").bind(id).run()).meta?.changes||0;}catch{}}
  await env.TEST_OUTBOX.record('generator',{message:ids.size+' gegenereerde medewerkers met kwalificaties, accounts, '+vac+' vakantie(s) en '+ot+' extern-overwerkregistratie(s) verwijderd'+(used.size?'; '+used.size+' behouden omdat ze in een dienst voorkomen':'')+'.'});
 };
 await env.DB.prepare('INSERT INTO pb_admin_activity(nonce,last_seen) VALUES(?,?) ON CONFLICT(nonce) DO UPDATE SET last_seen=excluded.last_seen').bind(identity.nonce,Date.now()).run();
 await testTables(env.DB);await testCentreSchema(env.DB);const url=new URL(request.url);
 if(request.method==='GET'&&url.pathname==='/test-centre/report.pdf'){const o=await testOverview(env.DB);const bytes=await reportPdf(o,{environment:'staging',version:env.APP_VERSION});return new Response(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="ploeg-b-testrapport-'+new Date().toISOString().slice(0,10)+'.pdf"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
 const evidence=/^\/test-centre\/evidence\/(\d{1,12})$/.exec(url.pathname);
 if(request.method==='GET'&&evidence){const row=await env.DB.prepare('SELECT evidence FROM pb_test_results WHERE id=?').bind(Number(evidence[1])).first();if(!row?.evidence||!env.DOCUMENTS)return new Response('Niet gevonden',{status:404});const obj=await env.DOCUMENTS.get(row.evidence);if(!obj)return new Response('Niet gevonden',{status:404});return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});}
 if(url.pathname!=='/test-centre')return new Response('Niet gevonden',{status:404});
 if(request.method==='GET'&&url.searchParams.has('attachment')){if(!logAllowed)return forbidden();const id=url.searchParams.get('attachment');if(!/^[a-z0-9-]{36}$/.test(id))return new Response('Ongeldige bijlage',{status:400});const row=await env.DB.prepare('SELECT payload FROM pb_test_events WHERE id=?').bind(id).first();const file=row?JSON.parse(row.payload).attachment:null;if(!file?.content)return new Response('Bijlage niet gevonden',{status:404});const raw=atob(file.content),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));return new Response(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Ploeg-B-testvoorbeeld.pdf"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}

 if(request.method==='GET'&&url.searchParams.has('viewport')){const sizes={android:[390,844],iphone:[393,852],tablet:[820,1180]},kind=url.searchParams.get('viewport'),size=sizes[kind];if(!size)return testPage('<p>Onbekend schermformaat.</p>',400);return testPage('<h1>Responsieve browserweergave</h1><p>'+esc(kind)+' · '+size.join(' × ')+' CSS-pixels. Browseremulatie zonder fysiek toestel; dit wijzigt geen account of gegevens.</p><p><a href="/test-centre">Terug naar testcentrum</a></p><iframe title="Ploeg B mobiele testweergave" src="/" style="display:block;width:'+size[0]+'px;height:'+size[1]+'px;border:2px solid #183b3e;max-width:none;background:white"></iframe>');}

 if(request.method==='POST'){
  if(!csrfOK(request,url))return new Response('Ongeldige herkomst',{status:403});
  const f=await request.formData().catch(()=>new FormData()),action=String(f.get('action')||'');
  if(['fixtures','daily','generate','ungenerate','generate-preview','complete-preview','restore-set'].includes(action)&&!owner)return forbidden();
  if((action==='selfcheck'||action==='faults')&&!canRun)return forbidden();
  if(action==='result'&&!canRecord)return forbidden();
  if(action==='scenario'&&!scenarioAllowed)return forbidden();
  if(['mail','push','automation'].includes(action)&&!simulationAllowed)return forbidden();
  if(action==='fixtures'&&f.get('confirm')==='fictief')await supplementPlanning(env.DB);
  else if(action==='scenario'){
   const date=String(f.get('date')||''),shift=Number(f.get('shift')),scenario=String(f.get('scenario')||'');
   if(scheduledServer(date)<0||scheduledServer(date)!==shift||![0,1,2].includes(shift)||!['volledig','onvoldoende','ontbrekend','uren','ziek','verlof','gedeeltelijk','opleiding','andereploeg','nokd','telaat','overwerk','kwalificatie','leidingafwezig'].includes(scenario))return testPage('<p>Ongeldig scenario of datum.</p>',400);
   if(!owner&&date<pbEmploymentToday()&&!rights.has('dienst.historisch_wijzigen'))return forbidden();
   const {state}=await getBootstrap(env.DB);const rows=state.people.filter(p=>p.active&&p.id?.startsWith('test-')).map(p=>({name:p.name,attendance:8,task:p.role||'Proces A',hours:8,absenceType:'geen',absenceHours:''}));
   if(rows.length<2)return testPage('<p>Laad eerst de fictieve basisgegevens.</p>',400);
   if(scenario==='ontbrekend')rows.pop();else if(scenario==='uren')rows[0].hours=6;
   else if(scenario==='onvoldoende')rows.splice(2);
   else if(scenario==='gedeeltelijk')Object.assign(rows[0],{attendance:5,hours:5,absenceType:'verlof',absenceHours:3});
   else if(scenario==='kwalificatie')rows[0].task='Schoonmaak';
   else if(scenario==='leidingafwezig')Object.assign(rows[0],{task:'',attendance:0,hours:'',absenceType:'ziek',absenceHours:8,note:'Fictief: leidinggevende afwezig'});
   else if(scenario==='overwerk')rows.push({name:rows[0].name,attendance:'',task:'Overwerk',hours:2});
   else if(!['volledig'].includes(scenario)){Object.assign(rows[0],{attendance:scenario==='telaat'?7:scenario==='andereploeg'?5:0,hours:scenario==='telaat'?7:scenario==='andereploeg'?5:'',task:['telaat','andereploeg'].includes(scenario)?rows[0].task:'',absenceType:scenario,absenceHours:scenario==='telaat'?1:scenario==='andereploeg'?3:8});}
   const key='session/'+date+'_'+shift,value={date,shift,rows,note:'Fictief praktijkscenario: '+scenario};
   try{await env.DB.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=version+1').bind(key,JSON.stringify(value)).run();}catch(e){if(String(e.message).includes('PB_SHIFT_LOCKED'))return testPage('<p>Deze dienst is afgesloten. Heropen hem via Dienst afsluiten voordat je een scenario laadt.</p>',423);throw e;}
  }else if(action==='selfcheck'){const results=await runSelfChecks(env);await recordRun(env.DB,results,actor);}
  else if(action==='faults'){const results=await runFaultScenarios(env,call);const id='fault-'+crypto.randomUUID();const passed=results.filter(r=>r.status==='Geslaagd').length;await env.DB.prepare('INSERT INTO pb_test_runs(id,ts,actor,passed,failed,results) VALUES(?,?,?,?,?,?)').bind(id,Date.now(),actor,passed,results.length-passed,JSON.stringify(results)).run();}
  else if(action==='result'){let key=null;const file=f.get('evidence');
   if(file&&typeof file==='object'&&file.size>0){if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return testPage('<p>Screenshot: alleen PNG, JPEG of WebP tot 2 MB.</p>',400);if(!env.DOCUMENTS)return testPage('<p>Opslag voor bewijs is niet beschikbaar.</p>',503);key='testcentrum/'+crypto.randomUUID();await env.DOCUMENTS.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}});}
   try{await recordResult(env.DB,{testId:String(f.get('test')||''),status:String(f.get('status')||''),note:String(f.get('note')||''),actual:String(f.get('actual')||''),evidence:key,actor});}catch(e){return testPage('<p>'+esc(e.message)+'</p>',400);}}
  else if(action==='generate-preview'||action==='complete-preview'){const parts=action==='complete-preview'?Object.keys(GENERATOR_PARTS):f.getAll('part').map(String).filter(p=>Object.hasOwn(GENERATOR_PARTS,p));if(!parts.length)return testPage('<p>Kies minstens één onderdeel.</p>',400);
   const count=Math.min(60,Math.max(1,Math.floor(Number(f.get('count'))||10))),seed=Math.min(999999,Math.max(1,Math.floor(Number(f.get('seed'))||1)));const {state}=await getBootstrap(env.DB);let gen;try{gen=buildFictitious(state,{count,seed,today:pbEmploymentToday()});}catch(e){return testPage('<p>'+esc(e.message)+'</p>',400);}
   const overview=await testOverview(env.DB);const generated=state.people.filter(p=>p.id?.startsWith('gen-')).length;
   const preview='<div class="warn" data-tc-preview><h3>Voorbeeld: dit wordt toegevoegd</h3><ul>'+describeGeneration(gen,parts).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><form method="post" action="/test-centre">'+parts.map(p=>'<input type="hidden" name="part" value="'+esc(p)+'">').join('')+'<input type="hidden" name="action" value="generate"><input type="hidden" name="count" value="'+count+'"><input type="hidden" name="seed" value="'+seed+'"><label><input type="checkbox" name="confirm" value="fictief" required style="width:auto"> Ik voeg deze fictieve testgegevens toe</label><button>Toevoegen</button></form></div>';
   return testPage(renderOverview(overview,{canRecord,canRun,canGenerate,generated,preview}));}
  else if(action==='generate'&&f.get('confirm')==='fictief'){const parts=f.getAll('part').map(String).filter(p=>Object.hasOwn(GENERATOR_PARTS,p));const count=Math.min(60,Math.max(1,Math.floor(Number(f.get('count'))||10))),seed=Math.min(999999,Math.max(1,Math.floor(Number(f.get('seed'))||1)));try{await generate(parts.length?parts:['medewerkers'],count,seed);}catch(e){return testPage('<p>'+esc(e.message)+'</p>',400);}}
  else if(action==='restore-set'&&f.get('confirm')==='herstel'){const set=await env.DB.prepare('SELECT seed,count,options FROM pb_test_sets WHERE id=1').first();if(!set)return testPage('<p>Er is nog geen testset gemaakt.</p>',400);await ungenerate();try{await generate(JSON.parse(set.options),set.count,set.seed);}catch(e){return testPage('<p>'+esc(e.message)+'</p>',400);}}
  else if(action==='ungenerate'&&f.get('confirm')==='verwijder'){await ungenerate();}
  else if(action==='mail'||action==='push'){await env.TEST_OUTBOX.record(action,{to:String(f.get('recipient')||'operator@example.invalid').slice(0,254),title:String(f.get('title')||'Fictieve testmelding').slice(0,100),message:String(f.get('message')||'Gesimuleerde inhoud').slice(0,1000),delivery:'SIMULATIE - NIET VERZONDEN'});}
  else if(action==='automation'||action==='daily'){const jobs=[];await app.scheduled({cron:action==='daily'?'0 2 * * *':'*/5 * * * *'},env,{waitUntil:p=>jobs.push(Promise.resolve(p))});await Promise.all(jobs);await env.TEST_OUTBOX.record('automation',{message:action==='daily'?'Dagelijkse account- en herstelpuntcontrole uitgevoerd in testdatabase.':'Rapportagecontrole uitgevoerd; alle berichten gesimuleerd.'});}
  else return testPage('<p>Actie niet herkend of bevestiging ontbreekt.</p>',400);
  return new Response(null,{status:303,headers:{Location:'/test-centre?done='+encodeURIComponent(action),'Cache-Control':'no-store'}});
 }
 if(request.method!=='GET')return new Response('Methode niet toegestaan',{status:405});
 const events=logAllowed?(await env.DB.prepare('SELECT id,created,kind,payload FROM pb_test_events ORDER BY created DESC LIMIT 40').all()).results:[];
 let today=pbEmploymentToday();for(let n=0;n<10&&scheduledServer(today)>=3;n++)today=new Date(Date.parse(today+'T12:00Z')-86400000).toISOString().slice(0,10);const currentShift=scheduledServer(today);
 const overview=await testOverview(env.DB);const {state:cur}=await getBootstrap(env.DB);const generated=(cur.people||[]).filter(p=>p.id?.startsWith('gen-')).length;
 return testPage((url.searchParams.has('done')?'<p role="status" class="warn">Testactie uitgevoerd: '+esc(url.searchParams.get('done'))+'.</p>':'')+renderOverview(overview,{canRecord,canRun,canGenerate,generated})+'<section><h2>Schermformaten</h2><p><a href="/test-centre?viewport=android">Androidformaat</a> · <a href="/test-centre?viewport=iphone">iPhoneformaat</a> · <a href="/test-centre?viewport=tablet">Tabletformaat</a></p></section>' +
  (owner?'<section><h2>Fictieve basisgegevens</h2><p>Vul ontbrekende onderdelen en oefendiensten aan. Bestaande gegevens, mailinstellingen en afsluitingen blijven behouden.</p><form method="post"><input type="hidden" name="action" value="fixtures"><label><input style="width:auto" type="checkbox" name="confirm" value="fictief" required> Ik wil ontbrekende fictieve gegevens aanvullen</label><button>Basisgegevens aanvullen</button></form><a href="/accounts" style="display:inline-block;min-height:24px;padding:2px 0">Operator-testaccounts beheren</a></section>':'')+
  (scenarioAllowed?'<section><h2>Praktijkscenario laden</h2><p>Een scenario vervangt de registratie van de gekozen open oefendienst.</p><form method="post"><input type="hidden" name="action" value="scenario"><label>Datum<input type="date" name="date" value="'+today+'" required></label><label>Dienst<select name="shift"><option value="0" '+(currentShift===0?'selected':'')+'>Ochtend</option><option value="1" '+(currentShift===1?'selected':'')+'>Middag</option><option value="2" '+(currentShift===2?'selected':'')+'>Nacht</option></select></label><label>Scenario<select name="scenario">'+['volledig','onvoldoende','ontbrekend','uren','ziek','verlof','gedeeltelijk','opleiding','andereploeg','nokd','telaat','overwerk','kwalificatie','leidingafwezig'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><button>Scenario laden</button></form></section>':'')+
  (simulationAllowed?'<section><h2>Berichten simuleren</h2><form method="post"><label>Type<select name="action"><option value="mail">E-mail simuleren</option><option value="push">Push simuleren</option></select></label><label>Fictieve ontvanger<input name="recipient" value="operator@example.invalid"></label><label>Titel<input name="title" value="Fictieve testmelding"></label><label>Bericht<textarea name="message">Dit bericht wordt niet echt verstuurd.</textarea></label><button>Simulatie vastleggen</button></form><form method="post"><input type="hidden" name="action" value="automation"><button>Automatische rapportagecontrole simuleren</button></form></section>':'')+
  (owner?'<section><h2>Dagcontrole</h2><form method="post"><input type="hidden" name="action" value="daily"><button>Dagelijkse beheercontrole simuleren</button></form></section>':'')+
  (logAllowed?'<section><h2>Simulatieboek</h2>'+events.map(e=>'<article><strong>'+esc(e.kind)+' · '+esc(new Date(e.created).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'}))+'</strong><pre>'+esc(displayPayload(e.payload))+'</pre>'+attachmentLink(e)+'</article>').join('')+'</section>':''));

}
function displayPayload(raw){const p=JSON.parse(raw);if(p.attachment?.content)p.attachment={filename:p.attachment.filename,encoding:'PDF-bijlage beschikbaar via downloaden',base64Length:p.attachment.content.length};return JSON.stringify(p,null,2);}
function attachmentLink(e){try{return JSON.parse(e.payload).attachment?.content?'<a class="btn" href="/test-centre?attachment='+esc(e.id)+'">PDF-testbijlage downloaden</a>':'';}catch{return '';}}
async function mark(response){
 const headers=new Headers(response.headers);headers.set('X-PloegB-Environment','isolated-test');headers.set('X-Robots-Tag','noindex, nofollow');
 if(!(headers.get('content-type')||'').includes('text/html'))return new Response(response.body,{status:response.status,headers});
 headers.set('X-Frame-Options','SAMEORIGIN');const csp=headers.get('Content-Security-Policy');if(csp)headers.set('Content-Security-Policy',csp.replace("frame-ancestors 'none'","frame-ancestors 'self'"));
 const text=await response.text();const banner='<style>html{scroll-padding-top:50px}body{padding-top:48px!important}.topbar{top:48px!important}.person-month-overlay{top:48px!important}.person-month-dialog{max-height:calc(100dvh - 64px)!important}.sidebar{top:48px!important;max-height:calc(100dvh - 48px)!important}#pb-test-banner{position:fixed;inset:0 0 auto;z-index:2147483647;height:48px;display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;background:#a95108;color:white;font:bold 12px/1.4 system-ui;padding:7px 10px;text-align:center}#pb-test-banner a{color:white;text-decoration:underline;flex-shrink:0}@media(max-width:600px){#pb-test-banner{font-size:9px;padding:4px 8px;text-align:left}#pb-test-banner a{max-width:100px}}</style><div id="pb-test-banner" role="status">TESTOMGEVING · FICTIEVE GEGEVENS · GEEN ECHTE E-MAIL OF PUSH<a hidden data-test-centre href="/test-centre">Supervisor-testcentrum</a></div>';
 return new Response((/<body[^>]*>/i.test(text)?text.replace(/<body([^>]*)>/i,'<body$1>'+banner):text.replace(/<main/i,banner+'<main')),{status:response.status,headers});
}
export default {
 async fetch(request,env,ctx){
  if(!testEnvironmentAllowed(request,env))return new Response('Testomgeving niet correct geïsoleerd',{status:503});
  if(!env.LOGIN_PIN||!env.SESSION_SECRET)return new Response('Afzonderlijke testsecrets vereist',{status:503});
  const safe=isolatedEnv(env);const path=new URL(request.url).pathname;
  // Staging never delegates link handling to the release applications.
  if(path==='/.well-known/assetlinks.json')return mark(Response.json([],{headers:{'Cache-Control':'no-store'}}));
  try{return await mark(path==='/test-centre'||path.startsWith('/test-centre/')?await centre(request,safe,ctx):await app.fetch(request,safe,ctx));}
  catch(e){console.error('Testomgeving fout',e.name,e.message);return mark(testPage('<p>Testcentrumfout. Controleer het testlogboek.</p>',500));}
 },
 async scheduled(event,env,ctx){if(!env.DB||env.STAGING_MODE!=='isolated'||env.TEST_DATABASE_ID!==TEST_ID)return;if(event.cron==='*/5 * * * *'){ctx.waitUntil((async()=>{await initDb(env.DB);await runSystemChecks(isolatedEnv(env),{inspectBackup:pbBackupInspect});})());return;}return app.scheduled(event,isolatedEnv(env),ctx);}
};
