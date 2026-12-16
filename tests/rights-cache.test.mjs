import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
// Role rights are cached per Worker instance behind a trigger-maintained revision.
// A change must still apply to the very next request of an already active session.
test('role rights are read once and a change applies to the next request of an active session',async()=>{
 const a=await app();
 try{
  const seen=[],prep=a.DB.prepare.bind(a.DB);a.DB.prepare=sql=>{seen.push(sql);return prep(sql);};
  const cookie=a.cookies.operator,status=async()=>(await a.request('/api/personnel-forecast',{cookie})).status;
  assert.equal(await status(),403);
  seen.length=0;assert.equal(await status(),403);
  assert.ok(!seen.some(sql=>sql.startsWith('SELECT permission FROM pb_role_rights')),'second request uses the cached role rights');
  const needed=['planning.prognose','dienst.bekijken','operators.bekijken','vakantie.alle_bekijken','kwalificaties.bekijken','operators.minimum_bekijken','werkzaamheden.bekijken'];
  for(const p of needed)await a.DB.prepare("INSERT INTO pb_role_rights(role,permission,enabled) VALUES('operator',?,1) ON CONFLICT(role,permission) DO UPDATE SET enabled=1").bind(p).run();
  assert.equal(await status(),200,'granted immediately');
  await a.DB.prepare("UPDATE pb_role_rights SET enabled=0 WHERE role='operator' AND permission='planning.prognose'").run();
  assert.equal(await status(),403,'revoked immediately');
  await a.DB.prepare("DELETE FROM pb_role_rights WHERE role='operator' AND permission='dienst.bekijken'").run();
  await a.DB.prepare("UPDATE pb_role_rights SET enabled=1 WHERE role='operator' AND permission='planning.prognose'").run();
  assert.equal(await status(),403,'a deleted right is not served from the cache');
 }finally{await a.close();}
});
test('an unchanged update does not invalidate the cache, a real change does',async()=>{
 const a=await app();
 try{
  await a.request('/api/bootstrap',{cookie:a.cookies.operator});
  const stamp=async()=>(await a.DB.prepare('SELECT stamp FROM pb_rights_revision WHERE id=1').first()).stamp;
  const before=await stamp();
  await a.DB.prepare("UPDATE pb_role_rights SET enabled=enabled WHERE role='operator'").run();
  assert.equal(await stamp(),before);
  await a.DB.prepare("UPDATE pb_role_rights SET enabled=1-enabled WHERE role='operator' AND permission='rooster.bekijken'").run();
  assert.notEqual(await stamp(),before);
 }finally{await a.close();}
});
