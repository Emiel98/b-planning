import {build} from 'esbuild';
import {createMiniflare} from './helpers/miniflare.mjs';
import {randomBytes,randomInt} from 'node:crypto';
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'pb-browser-')),bundle=join(dir,'worker.mjs');
await build({entryPoints:['staging-worker.js'],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',keepNames:true});
const pin=String(randomInt(100000,999999)),id='e7c1ea96-dd27-496d-998b-49c35bb603b4';
const mf=createMiniflare({host:'127.0.0.1',rootPath:dir,modulesRoot:dir,modules:true,scriptPath:bundle,compatibilityDate:'2026-08-06',d1Databases:{DB:'local-only'},r2Buckets:['STAGING_DOCUMENTS','STAGING_BACKUPS'],bindings:{STAGING_MODE:'isolated',TEST_DATABASE_ID:id,LOGIN_PIN:pin,SESSION_SECRET:randomBytes(48).toString('hex')},outboundService:()=>{throw Error('External network forbidden');}});
const origin=(await mf.ready).origin;
if(process.argv.includes('--planning')||process.argv.includes('--shared-draft')||process.argv.includes('--roster-free')||process.argv.includes('--redo')||process.argv.includes('--vacation')||process.argv.includes('--minimum')){
 const {initDb,pbShiftLocks,scheduledServer}=await import('../worker.js');
 const db=await mf.getD1Database('DB');
 await initDb(db);await pbShiftLocks(db);
 const people=['Afwezig','Leerling','Begeleider','Deeltijd'].map((name,i)=>({name,id:'qa-'+i,active:true,role:'Proces A'}));
 const data={people,tasks:['Proces A','Pauze','Schoonmaak'],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}],minimum:[{task:'Proces A',morning:1,afternoon:1,night:1,planMode:'full'}],qualifications:people.map(p=>({name:p.name,task:'Proces A',level:p.name==='Leerling'?'In opleiding':'Zelfstandig'})),settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},demand:{},checklists:{},vacations:[]};
 for(let i=-12;i<=35;i++){
  const date=new Date(Date.now()+i*86400000).toISOString().slice(0,10),shift=scheduledServer(date);
  if(shift<0||shift>2)continue;
  const start=[6,14,22][shift],clock=h=>String(h%24).padStart(2,'0')+':00';
  data['session/'+date+'_'+shift]={date,shift,note:'',rows:people.map(({name},j)=>({name,attendance:[0,8,8,4][j],absenceType:j?'geen':'ziek',absenceHours:j?'':8,task:'',hours:'',...(j===3?{availabilityStart:clock(start),availabilityEnd:clock(start+4)}:{})}))};
 }
 await db.batch(Object.entries(data).map(([k,v])=>db.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1)').bind(k,JSON.stringify(v))));
}
writeFileSync(join(dir,'local.json'),JSON.stringify({origin,pin}),{mode:0o600});
console.log(dir);
process.on('SIGTERM',async()=>{await mf.dispose();rmSync(dir,{recursive:true,force:true});process.exit(0)});
const {spawn}=await import('node:child_process');
const child=spawn('python3',['-u',process.argv.includes('--print-access')?'scripts/qa/print-access.py':process.argv.includes('--production')?'scripts/qa/production-browser.py':process.argv.includes('--planning')?'scripts/qa/planning-browser.py':process.argv.includes('--shared-draft')?'scripts/qa/shared-draft-browser.py':process.argv.includes('--roster-free')?'scripts/qa/roster-free-browser.py':process.argv.includes('--redo')?'scripts/qa/redo-browser.py':process.argv.includes('--vacation')?'scripts/qa/vacation-browser.py':process.argv.includes('--minimum')?'scripts/qa/minimum-browser.py':process.argv.includes('--forecast-pdf')?'scripts/qa/forecast-pdf.py':process.argv.includes('--reports-pdf')?'scripts/qa/reports-pdf.py':process.argv.includes('--recovery')?'scripts/qa/recovery-browser.py':process.argv.includes('--delta')?'scripts/qa/delta-browser.py':process.argv.includes('--process')?'scripts/qa/process-browser.py':process.argv.includes('--admin')?'scripts/qa/admin-browser.py':process.argv.includes('--theme')?'scripts/qa/theme-browser.py':'scripts/qa/browser-check.py',dir],{stdio:'inherit'});
child.on('exit',async code=>{await mf.dispose();rmSync(dir,{recursive:true,force:true});process.exit(code??1)});
