// Lokale prestatiemeting (P7.7): per API-route de responstijd, het aantal D1-query's en de responsgrootte,
// plus de omvang van de browserbundel. Gemeten met de lokale D1-shim (node:sqlite) en fictieve gegevens;
// absolute tijden zijn dus niet gelijk aan Cloudflare, de aantallen query's en bytes wel vergelijkbaar.
// Gebruik: node scripts/qa/perf.mjs
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {app} from '../../tests/helpers/app.mjs';
const a=await app();a.env.PB_TEST_MODE=true;a.env.PB_PROCESS_ENABLED='1';
let queries=0;const prepare=a.DB.prepare.bind(a.DB);a.DB.prepare=sql=>{queries++;return prepare(sql);};
const routes=[['/api/bootstrap','supervisor'],['/api/bootstrap','operator'],['/api/supervisor-dashboard?date=2026-11-10','supervisor'],['/api/personnel-forecast','supervisor'],['/api/process?date=2026-11-10','supervisor'],['/api/documents','supervisor'],['/api/duty-tasks?date=2026-11-10','supervisor'],['/api/notifications/unread','operator'],['/api/system-status','owner'],['/api/admin-dashboard','owner'],['/','supervisor']];
const rows=[];
for(const [path,role] of routes){
 await a.request(path,{cookie:a.cookies[role]}); // opwarmen (eenmalige schema-initialisatie telt niet mee)
 const t=[],q=[];let bytes=0,status=0;
 for(let i=0;i<5;i++){queries=0;const s=performance.now();const r=await a.request(path,{cookie:a.cookies[role]});const body=new Uint8Array(await r.arrayBuffer());t.push(performance.now()-s);q.push(queries);bytes=body.length;status=r.status;}
 t.sort((x,y)=>x-y);rows.push({path,role,status,ms:Math.round(t[2]*10)/10,queries:Math.max(...q),kb:Math.round(bytes/102.4)/10});
}
// Herhaalde poll zonder wijzigingen (deltasynchronisatie): moet de volledige momentopname overslaan.
const boot=await(await a.request('/api/bootstrap',{cookie:a.cookies.supervisor})).json();
await a.close();
const src=readFileSync(new URL('../../worker.js',import.meta.url),'utf8'),line=src.split('\n').find(l=>l.startsWith('const PAGE_TEMPLATE')),page=JSON.parse(line.slice(line.indexOf('"'),line.lastIndexOf('"')+1));
const out={gemeten:new Date().toISOString(),bron:'lokaal (node:sqlite-shim, fictieve gegevens)',routes:rows,pagina:{kb:Math.round(page.length/1024),gzipKb:Math.round(gzipSync(page).length/1024)},bootstrapKeys:Object.keys(boot.state||{}).length};
console.log(JSON.stringify(out,null,1));
