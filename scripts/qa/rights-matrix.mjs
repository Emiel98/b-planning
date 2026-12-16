// Empirische rechtenaudit (P7.5): controleert iedere bevoegdheid afzonderlijk via de echte server.
// Per bevoegdheid: (1) een supervisor/2e man die de bevoegdheid standaard heeft, krijgt een persoonlijke
// intrekking → welke routes weigeren nu (in dezelfde actieve sessie)? (2) een operator zonder de bevoegdheid
// krijgt een persoonlijke toekenning → welke routes worden nu toegankelijk? Alleen fictieve testgegevens (lokale D1-shim).
// Gebruik: node scripts/qa/rights-matrix.mjs [--doc]  (--doc schrijft docs/RECHTENAUDIT.md)
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {app} from '../../tests/helpers/app.mjs';
const root=new URL('../../',import.meta.url);
const read=f=>readFileSync(new URL(f,root),'utf8');
const server=read('worker.js').split('\n').filter(l=>!l.startsWith('const PAGE_TEMPLATE')).join('\n')+readdirSync(root).filter(f=>f.endsWith('.js')&&f!=='worker.js').map(read).join('\n');
const skip=/\/api\/(health|push\/receipt|native-push\/(claim|refresh)|events|business-restore|restore)$/;
export const routes=[...new Set([...server.matchAll(/['"](\/api\/[a-z0-9\-\/_]+)['"]/g)].map(m=>m[1]))].filter(p=>!p.endsWith('/')&&!skip.test(p)).sort();
const DATE='2026-11-10';
// Waar de server een bevoegdheid controleert (buiten de catalogusdefinitie). Ook samengestelde sleutels
// zoals can('own_view') bij 'diensttaken.'+key worden herkend.
const files=readdirSync(root).filter(f=>f.endsWith('.js')&&!/generated/.test(f)).map(f=>[f,f==='worker.js'?server.split('\n').filter(l=>!l.startsWith('const PAGE_TEMPLATE')).join('\n'):read(f)]);
const stripDefs=t=>t.replace(/\[\s*['"]([a-z_]+\.[a-z_]+)['"]\s*,\s*['"][^'"]*['"]\s*,\s*\[[^\]]*\]\s*\]/g,'');
export function serverChecks(key){const [prefix,suffix]=key.split('.');return files.filter(([,t])=>{const x=stripDefs(t);return x.includes("'"+key+"'")||x.includes('"'+key+'"')||(x.includes("'"+prefix+".'+")||x.includes('`'+prefix+'.${'))&&x.includes("'"+suffix+"'")||key.includes('_')&&x.includes("'"+key.slice(0,key.lastIndexOf('_')+1)+"'")&&x.includes("'"+key.slice(key.lastIndexOf('_')+1)+"'");}).map(([f])=>f);}
export async function rightsMatrix(){
 const a=await app();a.env.PB_TEST_MODE=true;a.env.PB_PROCESS_ENABLED='1';
 try{
  const boot=async role=>(await(await a.request('/api/bootstrap',{cookie:a.cookies[role]})).json()).user.permissions;
  const all=await boot('owner'),held={supervisor:new Set(await boot('supervisor')),second:new Set(await boot('second')),operator:new Set(await boot('operator'))};
  const ids={};for(const [r,person] of [['supervisor','person-0'],['second','person-1'],['operator','person-2']])ids[r]=(await a.DB.prepare('SELECT id FROM user_accounts WHERE person_id=?').bind(person).first()).id;
  const status=async role=>{const out={};for(const p of routes){const r=await a.request(p+'?date='+DATE,{cookie:a.cookies[role]});out[p]=r.status;}return out;};
  const setEx=(role,key,enabled)=>a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions(user_id,permission,enabled,expires) VALUES(?,?,?,NULL)').bind(ids[role],key,enabled).run();
  const clear=role=>a.DB.prepare('DELETE FROM pb_right_exceptions WHERE user_id=?').bind(ids[role]).run();
  const base={supervisor:await status('supervisor'),second:await status('second'),operator:await status('operator')};
  const rows=[];
  for(const key of all){
   const holder=held.supervisor.has(key)?'supervisor':held.second.has(key)?'second':null;
   let revoked=[],granted=[],sessionOk=true;
   if(holder){await setEx(holder,key,0);const now=new Set(await boot(holder));sessionOk=!now.has(key);const s=await status(holder);revoked=routes.filter(p=>base[holder][p]!==403&&s[p]===403);await clear(holder);}
   if(!held.operator.has(key)){await setEx('operator',key,1);const now=new Set(await boot('operator'));if(!now.has(key))sessionOk=false;const s=await status('operator');granted=routes.filter(p=>base.operator[p]===403&&s[p]!==403);await clear('operator');}
   rows.push({key,server:serverChecks(key),roles:['supervisor','second','operator'].filter(r=>held[r].has(key)),holder,revoked,granted,sessionOk});
  }
  return {routes,rows,base};
 }finally{await a.close();}
}
export function renderDoc({routes,rows}){
 const label=Object.fromEntries([...read('docs/ROLLEN-EN-RECHTEN.md').matchAll(/\|\s*`([a-z_]+\.[a-z_]+)`\s*\|([^|]*)\|/g)].map(m=>[m[1],m[2].trim()]));
 const lines=['# Rechtenaudit (empirisch)','','> Automatisch gegenereerd door `node scripts/qa/rights-matrix.mjs --doc` (P7.5). Iedere bevoegdheid is afzonderlijk via de echte server getest met fictieve accounts: intrekken bij een rol die haar standaard heeft (supervisor of 2e man) en toekennen aan een operator, telkens in de lopende sessie. `tests/rights-matrix.test.mjs` bewaakt de uitkomst.','',
  'Geteste API-routes (GET): '+routes.length+'. Routes waarop een bevoegdheid geen GET-effect heeft, worden bij schrijfacties (POST/PUT) of in een module gecontroleerd; zie de kolom *Server*. ','',
  '| Bevoegdheid | Omschrijving | Standaard | Server controleert in | Intrekking/toekenning direct in sessie | Ingetrokken → geweigerd | Toegekend → toegankelijk |','|---|---|---|---|---|---|---|'];
 for(const r of rows)lines.push('| `'+r.key+'` | '+(label[r.key]||'')+' | '+(r.roles.map(x=>({supervisor:'Supervisor',second:'2e man',operator:'Operator'})[x]).join(', ')||'alleen hoofdbeheerder')+' | '+(r.server.map(f=>'`'+f+'`').join(', ')||'**niet gevonden**')+' | '+(r.sessionOk?'ja':'**nee**')+' | '+(r.revoked.map(p=>'`'+p+'`').join(', ')||'—')+' | '+(r.granted.map(p=>'`'+p+'`').join(', ')||'—')+' |');
 const gated=rows.filter(r=>r.revoked.length||r.granted.length).length;
 lines.push('','Samenvatting: '+rows.length+' bevoegdheden, waarvan '+gated+' met direct meetbaar effect op een GET-route; '+rows.filter(r=>!r.sessionOk).length+' zonder directe verwerking in de sessie.');
 return lines.join('\n')+'\n';
}
if(import.meta.url===`file://${process.argv[1]}`){
 const doc=renderDoc(await rightsMatrix());
 if(process.argv.includes('--doc'))writeFileSync(new URL('docs/RECHTENAUDIT.md',root),doc);
 console.log(doc.trim().split('\n').at(-1));
}
