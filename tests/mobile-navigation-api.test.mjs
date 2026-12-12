import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {readMobileShortcuts} from '../mobile-navigation.js';
const withApp=fn=>async()=>{const a=await app();try{await fn(a);}finally{await a.close();}};
const endpoint='/api/mobile-navigation';
test('mobile navigation API enforces count, uniqueness, roles, CSRF and account isolation',withApp(async a=>{
 assert.equal((await a.request(endpoint)).status,401);
 for(const role of ['owner','supervisor','second','operator']){
  const r=await a.request(endpoint,{cookie:a.cookies[role]});assert.equal(r.status,200,role);
  assert.equal((await r.json()).shortcuts,null);
 }
 const put=shortcuts=>a.request(endpoint,{cookie:a.cookies.operator,method:'PUT',json:{shortcuts}});
 for(const keys of [['rooster','rooster'],['security'],['rooster','viewer','notifications','year','documentencentrum'],{},'rooster'])assert.equal((await put(keys)).status,400);
 assert.equal((await a.request(endpoint,{cookie:a.cookies.operator,method:'PUT',json:{shortcuts:['rooster']},headers:{Origin:'https://foreign.invalid'}})).status,403);
 assert.equal((await put(['notifications','rooster'])).status,200);
 assert.deepEqual((await(await a.request(endpoint,{cookie:a.cookies.operator})).json()).shortcuts,['notifications','rooster']);
 assert.equal((await(await a.request(endpoint,{cookie:a.cookies.other})).json()).shortcuts,null);
 assert.equal((await put(null)).status,200);assert.equal((await(await a.request(endpoint,{cookie:a.cookies.operator})).json()).shortcuts,null);
}));
test('personal rights revocation removes saved shortcuts and regrant does not resurrect them',withApp(async a=>{
 const cookie=a.cookies.operator,user=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first();
 await a.request(endpoint,{cookie,method:'PUT',json:{shortcuts:['rooster','notifications']}});
 await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(user.id,'rooster.bekijken',0,null).run();
 const r=await a.request(endpoint,{cookie});assert.equal(r.status,200);assert.deepEqual((await r.json()).shortcuts,['notifications']);
 assert.equal((await a.DB.prepare('SELECT shortcuts FROM pb_mobile_navigation WHERE owner=?').bind(user.id).first()).shortcuts,'["notifications"]');
 await a.DB.prepare('DELETE FROM pb_right_exceptions WHERE user_id=?').bind(user.id).run();
 assert.deepEqual((await(await a.request(endpoint,{cookie})).json()).shortcuts,['notifications']);
}));
test('view and edit rights act independently, including expired temporary exceptions',withApp(async a=>{
 const cookie=a.cookies.operator,user=await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-2'").first();
 await a.request(endpoint,{cookie});
 await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(user.id,'mobiele_navigatie.bewerken',0,null).run();
 assert.equal((await a.request(endpoint,{cookie})).status,200);
 assert.equal((await a.request(endpoint,{cookie,method:'PUT',json:{shortcuts:['rooster']}})).status,403);
 await a.DB.prepare('UPDATE pb_right_exceptions SET expires=? WHERE user_id=?').bind(Date.now()-100,user.id).run();
 assert.equal((await a.request(endpoint,{cookie,method:'PUT',json:{shortcuts:['rooster']}})).status,200);
 await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,?,?)').bind(user.id,'mobiele_navigatie.bekijken',0,null).run();
 assert.equal((await a.request(endpoint,{cookie})).status,403);
 assert.equal((await a.request(endpoint,{cookie,method:'PUT',json:{shortcuts:[]}})).status,403);
}));
test('cleanup handles malformed preferences and preserves a concurrent update',async()=>{
 let raw='["revoked","rooster"]',writes=0;
 const db={prepare(sql){return {bind(...args){return {first:async()=>({shortcuts:raw}),run:async()=>{writes++;raw='["notifications"]';return {meta:{changes:0}};}};}};}};
 assert.deepEqual(await readMobileShortcuts(db,'account',['rooster','notifications']),['notifications']);assert.equal(writes,1);
});
