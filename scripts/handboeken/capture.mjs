// Maakt de echte schermafdrukken voor de handboeken (P7.1).
// Start de stagingapp lokaal in Miniflare met een lege database, vult die met duidelijk fictieve gegevens
// ("… Fictief") en logt in als hoofdbeheerder, supervisor, 2e man en operator. Geen netwerk naar buiten,
// geen productiegegevens, geen echte pincodes: alles wordt per run willekeurig aangemaakt en weggegooid.
// Gebruik: PB_CHROMIUM=/pad/naar/chrome node scripts/handboeken/capture.mjs [shot-id …]
import {build} from '../../tests/helpers/esbuild.mjs';
import {createMiniflare} from '../../tests/helpers/miniflare.mjs';
import {randomBytes,randomInt,randomUUID,createHmac,pbkdf2Sync} from 'node:crypto';
import {writeFileSync,mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dir=mkdtempSync(join(tmpdir(),'pb-handboek-')),bundle=join(dir,'worker.mjs');
await build({entryPoints:['staging-worker.js'],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',keepNames:true,logLevel:'silent'});
const pin=String(randomInt(100000,999999)),secret=randomBytes(48).toString('hex'),id='e7c1ea96-dd27-496d-998b-49c35bb603b4';
const mf=createMiniflare({host:'127.0.0.1',rootPath:dir,modulesRoot:dir,modules:true,scriptPath:bundle,compatibilityDate:'2026-08-06',d1Databases:{DB:'local-only'},r2Buckets:['STAGING_DOCUMENTS','STAGING_BACKUPS'],bindings:{STAGING_MODE:'isolated',TEST_DATABASE_ID:id,LOGIN_PIN:pin,SESSION_SECRET:secret,APP_VERSION:JSON.parse((await import('node:fs')).readFileSync('package.json','utf8')).version+'-staging'},serviceBindings:{HANDBOOKS:async req=>{const f=new URL(req.url).pathname.slice(1);const path=join(process.cwd(),'handboeken','dist',f);if(!f||f.includes('..')||!existsSync(path))return new Response('',{status:404});return new Response(readFileSync(path));}},outboundService:()=>{throw Error('External network forbidden');}});
const origin=(await mf.ready).origin;
const {initDb,pbShiftLocks,scheduledServer}=await import('../../worker.js');
const db=await mf.getD1Database('DB');
await initDb(db);await pbShiftLocks(db);

// Fictieve ploeg. Namen eindigen op "Fictief" zodat niemand ze voor echte medewerkers aanziet.
const names=['Anna','Bram','Chris','Daan','Eva','Fleur','Gijs','Hanna','Ivo','Jet','Kees','Lotte'];
const roles=['Proces A','Proces B','Inpak'];
const people=names.map((n,i)=>({id:'hb-'+i,name:n+' Fictief',role:i===0?'Leiding':roles[i%3],active:true,startDate:'2025-01-01',endDate:'',planningRole:i===0?'supervisor':i===1?'second':'operator'}));
const tasks=['Proces A','Proces B','Inpak','Leiding','Schoonmaak','Pauze','Anders','Overwerk','Ziek','Verlof','Overig afwezig','Opleiding/Training'];
const qualifications=people.flatMap((p,i)=>[{name:p.name,task:p.role,level:i===11?'In opleiding':'Zelfstandig',date:'2026-01-05',note:''},...(i%2?[{name:p.name,task:roles[(i+1)%3],level:'Zelfstandig',date:'2026-03-02',note:''}]:[])]);
const today=new Date().toISOString().slice(0,10),add=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10);
const applied=(a,b)=>{const out=[];for(let d=a;d<=b;d=add(d,1)){const k=scheduledServer(d);if(k>=0&&k<3)out.push(d+'_'+k);}return out;};
const vacations=[['hb-4','Eva Fictief',5,9],['hb-2','Chris Fictief',22,27],['hb-7','Hanna Fictief',12,15]].map(([personId,name,a,b])=>({personId,name,start:add(today,a),end:add(today,b),hours:8,applied:applied(add(today,a),add(today,b))}));
const month=today.slice(0,7);
const data={people,tasks,taskDefaults:[{task:'Pauze',hours:.5}],qualifications,
 minimum:[{task:'Proces A',morning:2,afternoon:2,night:1},{task:'Proces B',morning:1,afternoon:1,night:1},{task:'Inpak',morning:1,afternoon:1,night:0}],
 settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},demand:{[month]:[{task:'Proces A',quantity:120,rate:4},{task:'Proces B',quantity:60,rate:4}]},checklists:{},vacations};
for(let i=-20;i<=0;i++){
 const date=add(today,i),shift=scheduledServer(date);if(shift<0||shift>2)continue;
 const rows=[];for(const [j,p] of people.entries()){if(j%4===(i+40)%4&&j>1)continue;const absent=j===6&&i===-2;
  rows.push({name:p.name,attendance:absent?0:8,absenceType:absent?'ziek':'geen',absenceHours:absent?8:'',task:p.role,hours:absent?'':7.5});
  if(!absent)rows.push({name:p.name,attendance:'',absenceType:'geen',absenceHours:'',task:'Pauze',hours:.5});}
 data['session/'+date+'_'+shift]={date,shift,note:i===-1?'Fictieve overdracht: lijn B onderhoud afgerond.':'',rows};
 data.checklists[date+'_'+shift]=[{title:'Veilige overdracht controleren',done:i<0},{title:'Schoonmaak mengtank',done:i<-1}];
}
await db.batch(Object.entries(data).map(([k,v])=>db.prepare('INSERT INTO planner_data(key,value,version) VALUES(?,?,1)').bind(k,JSON.stringify(v))));

// Persoonlijke accounts met willekeurige pincodes en een gekoppeld apparaat (zoals na activatie).
const sig=v=>createHmac('sha256',secret).update(v).digest('base64url');
const accounts={};
for(const [i,role] of [[0,'supervisor'],[1,'second'],[2,'operator']]){
 const uid=randomUUID(),device=randomUUID(),credential=device+'.'+randomBytes(32).toString('base64url'),p=String(randomInt(100000,999999)),salt=randomBytes(16).toString('base64url');
 await db.prepare('INSERT INTO user_accounts(id,name,username,person_id,role,active,pin_salt,pin_hash,pin_lookup) VALUES(?,?,?,?,?,1,?,?,?)').bind(uid,people[i].name,uid,people[i].id,role,salt,pbkdf2Sync(p,Buffer.from(salt,'base64url'),100000,32,'sha256').toString('base64url'),sig('account-pin-v6:'+p)).run();
 await db.prepare('INSERT INTO pb_devices(id,user_id,token_hash,created_at) VALUES(?,?,?,?)').bind(device,uid,sig('pb-device-v45:'+credential),Date.now()).run();
 accounts[role]={pin:p,device:credential,name:people[i].name};
}
let lastWork,nextWork;for(let i=-1;!lastWork;i--){const d=add(today,i),k=scheduledServer(d);if(k>=0&&k<3)lastWork=d;}for(let i=1;!nextWork;i++){const d=add(today,i),k=scheduledServer(d);if(k>=0&&k<3)nextWork=d;}
writeFileSync(join(dir,'local.json'),JSON.stringify({origin,pin,accounts,today,lastWork,nextWork}),{mode:0o600});
// Asynchroon starten: de lokale HANDBOOKS-binding draait in deze Node-eventloop en moet blijven reageren.
const {spawn}=await import('node:child_process');
// --runner=<pad> start een ander Playwright-script in dezelfde omgeving (bijv. scripts/qa/ui-audit.py).
const runnerArg=process.argv.find(a=>a.startsWith('--runner=')),runner=runnerArg?runnerArg.slice(9):'scripts/handboeken/capture.py';
const status=await new Promise(r=>spawn('python3',['-u',runner,dir,...process.argv.slice(2).filter(a=>a!==runnerArg)],{stdio:'inherit'}).on('exit',r));
await mf.dispose();rmSync(dir,{recursive:true,force:true});
process.exit(status??1);
