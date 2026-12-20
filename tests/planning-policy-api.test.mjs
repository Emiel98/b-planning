import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

test('Owner delegates planning policy fields separately; existing sessions cannot bypass limits through the API',async()=>{
 const a=await app();
 try{
  const {DB,cookies,request}=a;
  await DB.prepare("UPDATE planner_data SET value=? WHERE key='tasks'").bind(JSON.stringify(['Mengtanks','Autoclaven','Overwerk'])).run();
  const base={task:'Mengtanks',morning:1,morningDesired:2,planMode:'fixed',planHours:4,supervisorLimit:1,secondLimit:2};
  await DB.prepare("UPDATE planner_data SET value=? WHERE key='minimum'").bind(JSON.stringify([base])).run();
  const read=async role=>{
   const r=await request('/api/bootstrap',{cookie:cookies[role]});assert.equal(r.status,200);return r.json();
  };
  const write=async(role,patch,remove=[])=>{
   const b=await read('owner'),row={...b.state.minimum[0],...patch};
   for(const k of remove)delete row[k];
   return request('/api/minimum',{method:'PUT',cookie:cookies[role],json:[row],headers:{'If-Match':String(b.versions.minimum)}});
  };
  const check=async(role,patch,status,remove=[])=>{
   const before=await DB.prepare("SELECT value,version FROM planner_data WHERE key='minimum'").first();
   const r=await write(role,patch,remove);
   assert.equal(r.status,status,role+' '+JSON.stringify(patch)+' '+await r.text());
   if(status!==200)assert.deepEqual(await DB.prepare("SELECT value,version FROM planner_data WHERE key='minimum'").first(),before);
  };
  const uid=(await DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first()).id;
  const grant=async(permission,mode,cookie=cookies.owner)=>{
   const r=await request('/roles/exception',{method:'POST',cookie,form:{user_id:uid,permission,mode,expires:''}});
   assert.equal(r.status,cookie===cookies.owner?200:403,await r.text());
  };
  for(const key of ['planning.functiebeperkingen','planning.combineerbaarheid']){
   assert.ok((await read('owner')).user.permissions.includes(key));
   for(const role of ['supervisor','second','operator'])assert.ok(!(await read(role)).user.permissions.includes(key));
  }
  assert.ok((await read('supervisor')).user.permissions.includes('planning.intelligente_procesuren'));
  await check('supervisor',{planHours:3},200);
  await check('owner',{planMode:'range',planUpper:2},400);
  await check('owner',{planMode:'range',planUpper:4.123},400);
  await check('owner',{planMode:'range',planUpper:4},200);
  await check('operator',{planUpper:5},403);
  await check('owner',{planMode:'min'},400);
  await check('owner',{planMode:'min'},200,['planUpper']);
  await check('owner',{planMode:'fixed'},200);
  const w={start:'2026-12-01',end:'2026-12-03',shift:'morning',off:false,min:1,desired:2,reason:'Fictieve storing'};
  await check('supervisor',{maxStaff:2},403);
  await check('supervisor',{staffWindow:w},403);
  await check('owner',{maxStaff:1},400);
  await check('owner',{staffWindow:{...w,end:'2026-11-31'}},400);
  await check('owner',{staffWindow:{...w,reason:' '}},400);
  await grant('planning.bezettingsbeleid','allow');
  await check('supervisor',{maxStaff:2,limitDesired:true,staffWindow:w},200);
  await check('supervisor',{},403,['staffWindow']);
  await grant('planning.bezettingsbeleid','deny');
  await grant('planning.bezetting_intrekken','allow');
  await check('supervisor',{maxStaff:4},403);
  await check('supervisor',{},200,['staffWindow']);
  await check('owner',{},200,['maxStaff','limitDesired']);
  await check('supervisor',{operatorLimit:'shortage'},403);
  await check('supervisor',{parallelTasks:['Autoclaven']},403);
  await check('owner',{parallelTasks:['Autoclaven','Autoclaven']},400);
  await check('owner',{operatorLimit:'unknown'},400);
  await check('owner',{parallelTasks:['Autoclaven'],operatorLimit:'shortage'},200);
  await check('supervisor',{planHours:2},200);
  await check('owner',{},200,['operatorLimit','parallelTasks']);
  await check('supervisor',{supervisorLimit:0},403);
  await check('supervisor',{secondLimit:4},403);
  await check('supervisor',{parallelTask:'Autoclaven'},403);
  await check('supervisor',{},403,['supervisorLimit']);
  await grant('planning.functiebeperkingen','allow',cookies.supervisor);
  await grant('planning.functiebeperkingen','allow');
  await check('supervisor',{supervisorLimit:0,secondLimit:4},200);
  await check('supervisor',{supervisorLimit:1,parallelTask:'Autoclaven'},403);
  await grant('planning.combineerbaarheid','allow');
  await check('supervisor',{parallelTask:'Autoclaven'},200);
  await grant('planning.functiebeperkingen','deny');
  await check('supervisor',{supervisorLimit:1},403);
  await check('supervisor',{},200,['parallelTask']);
  await grant('planning.combineerbaarheid','remove');
  await check('supervisor',{parallelTask:'Autoclaven'},403);
  await check('owner',{supervisorLimit:1,parallelTask:'Autoclaven'},200);
  await check('owner',{parallelTask:'Mengtanks'},400);
  await check('second',{supervisorLimit:4},403);
  await check('operator',{supervisorLimit:4},403);
 }finally{await a.close();}
});

test('Preference and qualification deletion grants are independent in an active supervisor session',async()=>{
 const a=await app();
 try{
  const {request,cookies,DB}=a;
  const q={name:'Test Supervisor',task:'Mengtanks',level:'Zelfstandig'};
  const write=async(role,rows,status)=>{
   const version=await DB.prepare("SELECT version FROM planner_data WHERE key='qualifications'").first('version');
   const r=await request('/api/qualifications',{cookie:cookies[role],method:'PUT',json:rows,headers:{'If-Match':String(version)}});
   assert.equal(r.status,status,await r.text());
  };
  const id=await DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first('id');
  const grant=async permission=>assert.equal((await request('/roles/exception',{method:'POST',cookie:cookies.owner,form:{user_id:id,permission,mode:'allow',expires:''}})).status,200);
  await write('owner',[q],200);
  await write('owner',[{...q,preferenceRank:6}],400);
  await write('owner',[{...q,preferenceRank:1,level:'In opleiding'}],400);
  const ranked={...q,preferenceRank:1,preferenceWindow:{start:'2026-12-01',end:'2026-12-02',rank:0}};
  await write('supervisor',[ranked],403);
  await grant('planning.voorkeurbeleid');
  await write('supervisor',[ranked],200);
  await write('supervisor',[q],403);
  await grant('planning.voorkeur_intrekken');
  await write('supervisor',[q],200);
  await write('supervisor',[],403);
  await grant('werkzaamheden.kwalificaties_verwijderen');
  await write('supervisor',[],200);
 }finally{await a.close()}
});

test('"liever niet" (rank 0) is accepted as a permanent preference and needs the preference right',async()=>{
 const a=await app();
 try{
  const {request,cookies,DB}=a,q={name:'Test Supervisor',task:'Mengtanks',level:'Zelfstandig'};
  const write=async(role,rows,status)=>{const version=await DB.prepare("SELECT version FROM planner_data WHERE key='qualifications'").first('version');const r=await request('/api/qualifications',{cookie:cookies[role],method:'PUT',json:rows,headers:{'If-Match':String(version)}});assert.equal(r.status,status,await r.text());};
  await write('owner',[q],200);
  await write('owner',[{...q,preferenceRank:0,level:'In opleiding'}],400);
  await write('supervisor',[{...q,preferenceRank:0}],403);
  await write('owner',[{...q,preferenceRank:0}],200);
  assert.equal(JSON.parse((await DB.prepare("SELECT value FROM planner_data WHERE key='qualifications'").first()).value)[0].preferenceRank,0);
  await write('owner',[{...q,preferenceRank:-1}],400);
 }finally{await a.close()}
});
