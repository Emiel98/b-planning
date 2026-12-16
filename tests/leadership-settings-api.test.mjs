import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';

test('leadership settings are validated, independently delegated and protected against removal',async()=>{
 const a=await app();
 try{
  const {request,cookies,DB}=a;
  const read=async()=>{const r=await request('/api/bootstrap',{cookie:cookies.owner});assert.equal(r.status,200);return r.json();};
  const write=async(role,mutate,expected)=>{
   const b=await read(),settings=structuredClone(b.state.settings);mutate(settings);
   const r=await request('/api/settings',{cookie:cookies[role],method:'PUT',json:settings,headers:{'If-Match':String(b.versions.settings)}});
   assert.equal(r.status,expected,await r.text());
   if(expected!==200)assert.deepEqual((await read()).state.settings,b.state.settings);
  };
  const key='planning.leidinggevende_instellingen',policy={targetHours:2,minimumHours:1.5,autoReplace:true};
  const uid=(await DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first()).id;
  const grant=async(mode)=>assert.equal((await request('/roles/exception',{cookie:cookies.owner,method:'POST',form:{user_id:uid,permission:key,mode,expires:''}})).status,200);
  assert.ok((await read()).user.permissions.includes(key));
  await write('owner',s=>{s.leadership=policy;},200);
  await write('supervisor',s=>{s.leadership.minimumHours=1;},403);
  await write('supervisor',s=>{delete s.leadership;},403);
  await write('supervisor',s=>{s.morning='05:30';},200);
  assert.deepEqual((await read()).state.settings.leadership,policy);
  await write('owner',s=>{s.leadership.minimumHours=3;},400);
  await write('owner',s=>{s.leadership.autoReplace='true';},400);
  await write('owner',s=>{s.leadership.extra=true;},400);
  await grant('allow');
  await write('supervisor',s=>{s.leadership.minimumHours=1;},200);
  await grant('deny');
  await write('supervisor',s=>{s.leadership.targetHours=3;},403);
  await write('operator',s=>{s.leadership.targetHours=3;},403);
 }finally{await a.close();}
});
