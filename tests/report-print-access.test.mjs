import {app} from './helpers/app.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const fixture=fn=>async()=>{
 const a=await app();
 try{
  const actor=(await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first()).id;
  const set=async(permission,enabled=0,expires=null)=>a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(actor,permission,enabled,expires).run();
  const post=(path,json,role='supervisor',headers={})=>a.request(path,{cookie:a.cookies[role],method:'POST',json,headers});
  const history='/api/report-history',body={action:'start',title:'Test',period:'2026',orientation:'landscape',parts:0};
  const start=(type,options={})=>post(history,{...body,type,...options});
  const count=async()=> (await a.DB.prepare("SELECT count(*) n FROM pb_report_jobs WHERE id LIKE 'manual-pdf:%'").first()).n;
  await a.request('/api/bootstrap',{cookie:a.cookies.supervisor});
  await fn({a,set,post,history,body,start,count});
 }finally{await a.close()}
};
test('Printing checks general and report-specific rights at the time of printing',fixture(async({start,set,count})=>{
 const checks=[['rooster','rapportages.rooster_afdrukken'],['vakanties','rapportages.vakantie_afdrukken'],['extern-overwerk','rapportages.overwerk_afdrukken'],['dag','rapportages.afdrukken'],['cyclus','rapportages.afdrukken'],['directie','rapportages.afdrukken'],['statistieken','rapportages.afdrukken'],['uren','rapportages.afdrukken'],['alles','rapportages.afdrukken']];
 for(const [type,permission] of checks){
  assert.equal((await start(type)).status,200,type);
  const old=await count();
  await set(permission);
  assert.equal((await start(type)).status,403,permission);
  assert.equal(await count(),old);
  await set(permission,0,Date.now()-1);
  assert.equal((await start(type)).status,200);
 }
 await set('rapportages.bekijken');
 assert.equal((await start('dag')).status,403);
 await set('rapportages.bekijken',1);
 await set('rapportages.genereren');
 assert.equal((await start('rooster')).status,403);
}));
test('Denial of a source right or an unknown type does not start a report',fixture(async({start,set,count})=>{
 for(const [type,key] of [['rooster','rooster.bekijken'],['vakanties','vakantie.alle_bekijken'],['extern-overwerk','extern_overwerk.beheren'],['uren','uren.bekijken'],['dag','dienst.bekijken']]){
  await set(key);assert.equal((await start(type)).status,403);await set(key,1);
 }
 assert.equal((await start('other')).status,403);
 assert.equal((await start('custom',{parts:1,sections:['unknown']})).status,403);
 await set('rapportages.overwerk_afdrukken');
 assert.equal((await start('custom',{parts:1,sections:['externalOvertime']})).status,403);
 assert.equal(await count(),0);
 assert.equal((await start('custom',{parts:1,sections:['staff']})).status,200);
}));
test('Closing an entry requires its originating session and is idempotent',fixture(async({a,post,history,start})=>{
 const {id,proof}=await(await start('rooster')).json(),close={action:'closed',id,proof};
 assert.equal((await post(history,close,'second')).status,403);
 assert.equal((await post(history,{...close,proof:'bad'})).status,403);
 assert.equal((await post(history,close)).status,200);
 const read=async()=>await a.DB.prepare('SELECT detail,updated,status FROM pb_report_jobs WHERE id=?').bind(id).first();
 const before=await read();assert.match(before.status,/opslag onbekend/);
 await post(history,close);assert.deepEqual(await read(),before);
}));
test('Standalone prints recheck profile scope, qualifications, session and origin',fixture(async({set,post})=>{
 const path='/api/report-print-authorize',profile={type:'profiel'},own={type:'eigen_profiel'},q={type:'kwalificaties'};
 for(const body of [q,profile]){
  assert.equal((await post(path,body)).status,200);
  assert.equal((await post(path,body,'operator')).status,403);
  assert.equal((await post(path,body,'supervisor',{Origin:'https://other.invalid'})).status,403);
 }
 assert.equal((await post(path,own,'operator')).status,200);
 await set('rapportages.profiel_afdrukken');assert.equal((await post(path,profile)).status,403);
 await set('kwalificaties.bekijken');assert.equal((await post(path,q)).status,403);
}));

test('Afdruk van werkzaamheden per operator vereist ureninzage, ook als enige keuze',fixture(async({start,set})=>{
 const options={parts:1,sections:['taskdetail']};
 assert.equal((await start('custom',options)).status,200);
 await set('uren.bekijken');
 assert.equal((await start('custom',options)).status,403);
 assert.equal((await start('cyclus')).status,403);
 assert.equal((await start('custom',{parts:1,sections:['checks']})).status,200);
}));
