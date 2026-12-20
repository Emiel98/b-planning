import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {app} from './helpers/app.mjs';

// Gedeeld dienstconcept: twee bewerkers werken in hetzelfde concept, zonder elkaars invoer te overschrijven.
const group=(name,task,hours)=>({name,attendance:8,absenceType:'geen',absenceHours:'',originShift:'',tasks:[{task,hours}]});
const json=async r=>{const text=await r.text();try{return JSON.parse(text);}catch{return {raw:text};}};

async function findShift(a,cookie){
 const base=new Date(Date.now()+86400000);
 for(let day=0;day<21;day++){
  const date=new Date(base.getTime()+day*86400000).toISOString().slice(0,10);
  for(const shift of [0,1,2]){
   const key=date+'_'+shift,r=await a.request('/api/shift-draft/'+key,{cookie});
   if(r.status===200)return key;
   await r.text();
  }
 }
 throw Error('Geen geplande dienst gevonden');
}

test('Twee bewerkers delen één live dienstconcept met versiecontrole',async()=>{
 const a=await app();try{
  const {owner,supervisor,operator}=a.cookies;
  const key=await findShift(a,owner),path='/api/shift-draft/'+key;
  const put=(cookie,draft,ifMatch)=>a.request(path,{method:'PUT',cookie,json:draft,headers:{'If-Match':ifMatch}});
  const draftA={groups:[group('Test Supervisor','Mengtanks',8)],note:'',base:'seed',revision:randomUUID()};
  const first=await put(owner,draftA,'seed');assert.equal(first.status,200,JSON.stringify(await json(first.clone())));
  const firstBody=await first.json();assert.equal(firstBody.editor.mine,true);assert.equal(firstBody.editor.id,undefined);

  const seen=await json(await a.request(path,{cookie:supervisor}));
  assert.equal(seen.draft.revision,draftA.revision,'supervisor ziet het concept van de beheerder');
  assert.deepEqual(seen.draft.groups,draftA.groups);
  assert.equal(seen.editor.mine,false);assert.equal(seen.draft.editor.id,undefined,'geen account-id naar de browser');

  const blind=await put(supervisor,{...draftA,revision:randomUUID(),groups:[]},'seed');
  assert.equal(blind.status,409,'een nieuw concept naast het gedeelde concept wordt geweigerd');

  const draftB={groups:[...draftA.groups,group('Test Tweede','Mengtanks',8)],note:'Samen ingevuld',base:'seed',revision:randomUUID()};
  assert.equal((await put(supervisor,draftB,draftA.revision)).status,200);
  assert.equal((await put(owner,{...draftA,revision:randomUUID()},draftA.revision)).status,409,'verouderde revisie overschrijft niets');

  const unchanged=await json(await a.request(path+'?rev='+draftB.revision+'&v=seed',{cookie:owner}));
  assert.equal(unchanged.unchanged,true);
  const changed=await json(await a.request(path+'?rev='+draftA.revision+'&v=seed',{cookie:owner}));
  assert.equal(changed.draft.revision,draftB.revision);assert.equal(changed.draft.groups.length,2);assert.equal(changed.editor.mine,false);

  const boot=await json(await a.request('/api/bootstrap',{cookie:owner}));
  assert.equal(boot.state.shiftDrafts[key].revision,draftB.revision,'bootstrap laadt het gedeelde concept');
  assert.equal((await a.request(path,{cookie:operator})).status,403);
  assert.equal((await a.DB.prepare('SELECT COUNT(*) AS n FROM pb_shift_drafts WHERE key=?').bind(key).first()).n,1,'precies één concept per dienst');

  const [date,shift]=key.split('_');
  const rows=[{name:'Test Supervisor',attendance:8,task:'Mengtanks',hours:8},{name:'Test Tweede',attendance:8,task:'Mengtanks',hours:8}];
  const publish=await a.request('/api/session/'+key,{method:'PUT',cookie:owner,json:{date,shift:Number(shift),rows,note:'Samen ingevuld'},headers:{'If-Match':boot.versions['session/'+key]||'seed','X-PB-Draft-Revision':draftB.revision}});
  assert.equal(publish.status,200,JSON.stringify(await json(publish.clone())));await publish.text();
  const after=await json(await a.request(path,{cookie:supervisor}));
  assert.equal(after.draft,null,'publiceren ruimt het gedeelde concept op');
  assert.notEqual(after.version,'seed');assert.equal(after.published.rows.length,2);assert.equal(after.published.note,'Samen ingevuld');
 }finally{await a.close();}
});

test('Bestaande persoonlijke concepten worden eenmalig en veilig omgezet',async()=>{
 const a=await app();try{
  const {owner,supervisor}=a.cookies;
  const key=await (async()=>{
   for(let day=1;day<30;day++){const date=new Date(Date.now()+day*86400000).toISOString().slice(0,10);for(const shift of [0,1,2]){const k=date+'_'+shift;const res=await a.request('/api/shift-draft-review/'+k,{cookie:owner});await res.text();if(res.status===200)return k;}}
   throw Error('Geen geplande dienst');})();
  const sup=await a.DB.prepare("SELECT id FROM user_accounts WHERE role='supervisor'").first();
  const older={groups:[group('Test Operator','Mengtanks',4)],note:'oud',base:'seed',revision:randomUUID()};
  const newer={groups:[group('Test Supervisor','Mengtanks',8)],note:'nieuw',base:'seed',revision:randomUUID()};
  const stale={groups:[],note:'verouderd',base:'99',revision:randomUUID()};
  const [d,s]=key.split('_'),staleKey=d+'_'+((Number(s)+1)%3);
  await a.DB.prepare('INSERT INTO pb_shift_drafts(owner,key,value,updated) VALUES(?,?,?,?)').bind('owner',key,JSON.stringify(older),1000).run();
  await a.DB.prepare('INSERT INTO pb_shift_drafts(owner,key,value,updated) VALUES(?,?,?,?)').bind(sup.id,key,JSON.stringify(newer),2000).run();
  await a.DB.prepare('INSERT INTO pb_shift_drafts(owner,key,value,updated) VALUES(?,?,?,?)').bind(sup.id,staleKey,JSON.stringify(stale),3000).run();
  const shared=await json(await a.request('/api/shift-draft/'+key,{cookie:owner}));
  assert.equal(shared.draft.revision,newer.revision,'nieuwste actuele concept wordt gedeeld');
  const rows=(await a.DB.prepare('SELECT owner,key FROM pb_shift_drafts ORDER BY updated').all()).results;
  assert.deepEqual(rows.map(r=>[r.owner,r.key]),[['owner',key],['gedeeld',key],[sup.id,staleKey]],'oudere en verouderde concepten blijven bewaard voor controle');
  const review=await json(await a.request('/api/shift-draft-review/'+key,{cookie:owner}));
  assert.deepEqual(review.drafts.map(x=>x.ownerLabel).sort(),['Beheerder','Gedeeld concept']);
  assert.equal((await a.request('/api/shift-draft-review/'+key,{cookie:supervisor})).status,403);
 }finally{await a.close();}
});
