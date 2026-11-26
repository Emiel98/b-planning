import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';
import {randomBytes,randomInt,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),origin='https://ploeg-b-planning-test.emiel-lothar-verhagen.workers.dev';
const cookies=r=>r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
test('Staging-integratie met echte Worker en uitsluitend lokale D1',{timeout:120000},async t=>{
 const dir=await mkdtemp(join(tmpdir(),'pb-staging-'));let mf,outbound=0;
 try{
 const bundle=join(dir,'worker.mjs');await build({entryPoints:[join(root,'staging-worker.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',keepNames:true});
 const pin=String(randomInt(100000,999999));mf=new Miniflare({rootPath:dir,modulesRoot:dir,modules:true,scriptPath:bundle,compatibilityDate:'2026-08-06' /* latest supported by the pinned local runtime; deployed config remains unchanged */,d1Databases:{DB:'e7c1ea96-dd27-496d-998b-49c35bb603b4'},bindings:{STAGING_MODE:'isolated',TEST_DATABASE_ID:'e7c1ea96-dd27-496d-998b-49c35bb603b4',LOGIN_PIN:pin,SESSION_SECRET:randomBytes(48).toString('hex')},outboundService:()=>{outbound++;throw Error('External network forbidden');}});
 const req=(path,method='GET',cookie='',body=null,version=null,from=origin)=>mf.dispatchFetch(origin+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{Origin:from}),...(version?{'If-Match':version}:{}),...(body&&!(body instanceof URLSearchParams)?{'Content-Type':'application/json'}:{})},body:body instanceof URLSearchParams?body:body?JSON.stringify(body):undefined,redirect:'manual'});
 const form=o=>new URLSearchParams(o);
 await t.test('Verkeerde host en ontbrekende sessie worden geweigerd',async()=>{assert.equal((await mf.dispatchFetch('https://ploeg-b-planning.emiel-lothar-verhagen.workers.dev/')).status,503);assert.equal((await req('/api/bootstrap')).status,401);assert.equal((await req('/test-centre')).status,303);});
 const login=await req('/login','POST','',form({pin}));assert.equal(login.status,303);const admin=cookies(login);
 await t.test('Banner aanwezig; geen herkenbare productiegegevens in HTML',async()=>{const html=await(await req('/','GET',admin)).text();assert.match(html,/pb-test-banner/);assert.doesNotMatch(html,/Emiel|Thijs|Corinna|Augusto/);});
 assert.equal((await req('/test-centre','POST',admin,form({action:'fixtures',confirm:'fictief'}))).status,303);
 const bootstrap=await(await req('/api/bootstrap','GET',admin)).json();assert.equal(bootstrap.state.people.length,5);
 const session=Object.values(bootstrap.state.sessions).find(r=>r.date<new Date().toISOString().slice(0,10));assert.ok(session);const key='session/'+session.date+'_'+session.shift,lock='/shift-lock?date='+session.date+'&shift='+session.shift;
 await t.test('Vijf aanwezigen en 40 aanwezigheids- en procesuren',()=>{assert.equal(new Set(session.rows.map(r=>r.name)).size,5);assert.equal(session.rows.reduce((n,r)=>n+r.attendance,0),40);assert.equal(session.rows.reduce((n,r)=>n+r.hours,0),40);});
 await t.test('Mobiele testweergave is alleen voor Supervisor beschikbaar',async()=>{const r=await req('/test-centre?viewport=android','GET',admin);assert.equal(r.status,200);assert.match(await r.text(),/width:390px;height:844px/);});
 await t.test('Vreemde herkomst wordt geweigerd',async()=>assert.equal((await req('/test-centre','POST',admin,form({action:'mail'}),null,'https://evil.invalid')).status,403));
 await t.test('Afsluiten blokkeert API, scenario en herstel; heropenen vereist reden',async()=>{assert.equal((await req(lock,'POST',admin,form({action:'close'}))).status,303);assert.equal((await req('/api/'+key,'PUT',admin,session,bootstrap.versions[key])).status,423);assert.equal((await req('/test-centre','POST',admin,form({action:'scenario',date:session.date,shift:String(session.shift),scenario:'ziek'}))).status,423);assert.equal((await req('/api/restore','POST',admin,bootstrap.state)).status,423);assert.equal((await req(lock,'POST',admin,form({action:'open',reason:''}))).status,400);assert.equal((await req(lock,'POST',admin,form({action:'open',reason:'Fictieve hertest'}))).status,303);});
 await t.test('Oude versie geeft 409 en overschrijft niets',async()=>{assert.equal((await req('/api/'+key,'PUT',admin,{...session,note:'mag niet opgeslagen worden'},bootstrap.versions[key])).status,409);const b=await(await req('/api/bootstrap','GET',admin)).json();assert.notEqual(b.state.sessions[key.slice(8)].note,'mag niet opgeslagen worden');});
 await t.test('Alle praktijkscenario’s en servercontrole van onvolledigheid',async()=>{for(const scenario of ['volledig','ziek','verlof','opleiding','andereploeg','nokd','telaat','overwerk','uren','ontbrekend']){assert.equal((await req('/test-centre','POST',admin,form({action:'scenario',date:session.date,shift:String(session.shift),scenario}))).status,303,scenario);const c=await(await req('/api/report-validation','POST',admin,{dates:[session.date]})).json();assert.equal(c.ok,!['uren','ontbrekend'].includes(scenario),JSON.stringify({scenario,c}));}});
 let viewer;
 await t.test('Operatoraccount via echte activatiecodepaden',async()=>{const html=await(await req('/accounts/create','POST',admin,form({person_id:'test-operator-0',role:'viewer'}))).text();const code=html.match(/<code[^>]*>(\d{10})<\/code>/)?.[1];assert.ok(code,'Activatiecode uitgegeven');const p=String(randomInt(100000,999999)),r=await req('/activate','POST','',form({code,pin:p,confirm:p}));assert.equal(r.status,303);viewer=cookies(r);assert.ok(viewer.includes('pb_device='));assert.equal((await(await req('/api/bootstrap','GET',viewer)).json()).role,'viewer');});
 await t.test('Operator kan geen beheer of testcentrum gebruiken',async()=>{for(const p of ['/accounts','/security','/changes','/backups',lock,'/test-centre','/test-centre?viewport=android'])assert.equal((await req(p,'GET',viewer)).status,403,p);assert.equal((await req('/api/'+key,'PUT',viewer,session)).status,403);});
 await t.test('Mail en push alleen gesimuleerd; dubbele melding wordt niet dubbel opgeslagen',async()=>{assert.equal((await req('/report-mail/test','POST',admin,form({kind:'connection'}))).status,303);const id=randomUUID(),f=form({request_id:id,recipient:'all',title:'Fictieve melding',message:'Uitsluitend voor geïsoleerde test.'});assert.equal((await req('/notifications/send','POST',admin,f)).status,303);assert.equal((await req('/notifications/send','POST',admin,f)).status,303);const db=await mf.getD1Database('DB'),events=(await db.prepare('SELECT kind FROM pb_test_events').all()).results;assert.ok(events.some(e=>e.kind==='email'));assert.ok(events.some(e=>e.kind==='push'));assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM pb_custom_sends WHERE id=?').bind(id).first()).n,1);});
 await t.test('Geen externe netwerkverzoeken',()=>assert.equal(outbound,0));
 }finally{if(mf)await mf.dispose();await rm(dir,{recursive:true,force:true});}
});
