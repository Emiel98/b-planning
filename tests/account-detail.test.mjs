import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {explainRights} from '../account-detail.js';

const rights=[['a.x','A'],['b.y','B'],['c.z','C']];

test('explainRights volgt rol → tijdelijke bevoegdheden → persoonlijke uitzonderingen',()=>{
 const base={rights,role:'operator',roleRights:new Set(['a.x']),temporary:null,temporaryRoleRights:new Set(),exceptions:[]};
 assert.deepEqual(explainRights(base).map(r=>[r.key,r.allowed,r.source]),[['a.x',true,'role'],['b.y',false,'none'],['c.z',false,'none']]);
 const sel=explainRights({...base,temporary:{role:'supervisor',mode:'selected',permissions:'["b.y","c.z"]'},temporaryRoleRights:new Set(['b.y'])});
 assert.deepEqual(sel.map(r=>r.allowed),[true,true,false],'alleen geselecteerde rechten die de tijdelijke rol zelf heeft');
 assert.equal(sel[1].source,'temporary');
 const full=explainRights({...base,temporary:{role:'supervisor',mode:'full'},temporaryRoleRights:new Set(['c.z'])});
 assert.deepEqual(full.map(r=>r.allowed),[false,false,true],'volledige vervanging vervangt de rolrechten');
 const now=Date.now();
 const ex=explainRights({...base,exceptions:[{permission:'a.x',enabled:0,expires:null},{permission:'b.y',enabled:1,expires:now+86400000},{permission:'c.z',enabled:1,expires:now-1}],now});
 assert.deepEqual(ex.map(r=>[r.allowed,r.source]),[[false,'revoked'],[true,'exception'],[false,'none']],'verlopen uitzondering telt niet');
 assert.match(ex[1].reason,/tot \d{4}-\d{2}-\d{2}/);
});

test('Accountpagina: alleen hoofdbeheerder, uitleg komt overeen met de werkelijke rechten, geen geheimen',async()=>{
 const a=await app();
 try{
  const sup=await a.DB.prepare("SELECT id FROM user_accounts WHERE role='supervisor'").first();
  const path='/accounts/'+sup.id;
  assert.equal((await a.request(path,{cookie:a.cookies.supervisor})).status,403);
  assert.equal((await a.request(path)).status!==200,true);
  assert.equal((await a.request('/accounts/bestaat-niet',{cookie:a.cookies.owner})).status,404);
  assert.equal((await a.request('/accounts/%E0%A4%A',{cookie:a.cookies.owner})).status,404,'kapotte codering geeft geen 500');
  // Persoonlijke uitzondering: een recht intrekken dat de rol standaard heeft.
  const boot=await(await a.request('/api/bootstrap',{cookie:a.cookies.supervisor})).json();
  const effective=new Set(boot.user.permissions);
  const revoked=[...effective][0];
  await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions(user_id,permission,enabled,expires) VALUES(?,?,0,NULL)').bind(sup.id,revoked).run();
  const after=new Set((await(await a.request('/api/bootstrap',{cookie:a.cookies.supervisor})).json()).user.permissions);
  assert.ok(!after.has(revoked));
  const res=await a.request(path,{cookie:a.cookies.owner});
  assert.equal(res.status,200);
  const html=await res.text();
  assert.match(html,/Effectieve bevoegdheden en waarom/);
  assert.match(html,/Persoonlijke uitzondering: ingetrokken/);
  const total=Number(html.match(/Effectieve bevoegdheden<\/small><strong>(\d+) van/)[1]);
  assert.equal(total,after.size,'aantal op de pagina = werkelijke rechten van de sessie');
  const row=await a.DB.prepare('SELECT pin_hash,pin_salt,pin_lookup FROM user_accounts WHERE id=?').bind(sup.id).first();
  for(const secret of Object.values(row))assert.ok(!html.includes(secret),'geen pincodegegevens in de pagina');
  const filtered=await(await a.request(path+'?toon=uitzondering',{cookie:a.cookies.owner})).text();
  assert.equal((filtered.match(/<li><span>/g)||[]).length,1,'filter toont alleen de uitzondering');
  const list=await(await a.request('/accounts',{cookie:a.cookies.owner})).text();
  assert.ok(list.includes('href="/accounts/'+sup.id+'"'),'link vanuit het accountoverzicht');
 }finally{await a.close()}
});
