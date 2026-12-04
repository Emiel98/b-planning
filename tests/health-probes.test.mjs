import test from 'node:test';
import assert from 'node:assert/strict';
import {probeEnvironment} from '../system-status.js';
const reject=async()=>{throw new TypeError('simulated network error')};
test('Public healthcheck success is measured externally',async()=>{
 const r=await probeEnvironment({},'staging',async()=>Response.json({ok:true,environment:'staging'}));
 assert.equal(r.status,'ok');assert.notEqual(r.publicMeasured,false);
});
test('Production internal fallback is not recorded as public uptime',async()=>{
 const r=await probeEnvironment({DB:{prepare:()=>({first:async()=>({ok:1})})}},'production',reject);
 assert.equal(r.status,'warning');assert.equal(r.publicMeasured,false);assert.match(r.detail,/intern in orde/);
});
test('Staging binding checks correct environment and never claims public uptime',async()=>{
 let called=0;const r=await probeEnvironment({STAGING_HEALTH:{fetch:async req=>{called++;assert.equal(new URL(req.url).pathname,'/api/health');return Response.json({ok:true,environment:'staging'});}}},'staging',reject);
 assert.equal(called,1);assert.equal(r.status,'warning');assert.equal(r.publicMeasured,false);
});
test('A real HTTP failure stays red and never falls back to local success',async()=>{
 const r=await probeEnvironment({},'production',async()=>new Response(null,{status:503}));
 assert.equal(r.status,'error');assert.match(r.detail,/503/);
});
test('Staging cannot probe production',async()=>{
 const r=await probeEnvironment({PB_TEST_MODE:true},'production',()=>{throw Error('must not fetch')});
 assert.equal(r.status,'unknown');
});
