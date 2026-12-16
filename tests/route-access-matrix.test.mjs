import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {app} from './helpers/app.mjs';
// Every literal API route in the server code is found automatically, so a new route without a session check fails here.
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const server=read('worker.js').split('\n').filter(l=>!l.startsWith('const PAGE_TEMPLATE')).join('\n')+read('document-centre.js')+read('production-plan.js');
const routes=[...new Set([...server.matchAll(/['"](\/api\/[a-z0-9\-\/_]+)['"]/g)].map(m=>m[1]))].sort().map(p=>p.endsWith('/')?p+'x':p);
// Deliberate exceptions without a session, each with its own check.
const anonymous={
 'GET /api/health':[200],                 // public health probe without identity
 'POST /api/push/receipt':[400],          // service worker receipt, requires a delivery token
 'POST /api/native-push/claim':[503,400], // native app pairing token, disabled without FCM configuration
 'POST /api/native-push/refresh':[503,400]
};
const managerOnly=['/api/business-restore','/api/system-status','/api/supervisor-dashboard','/api/report-history','/api/report-print-authorize','/api/report-validation','/api/personnel-forecast','/api/personnel-forecast/print','/api/personnel-planning/print','/api/external-overtime','/api/external-overtime/x','/api/shift-draft-review/x','/api/restore','/api/tasks/rename','/api/operators/delete','/api/documents/upload','/api/documents/delete','/api/documents/archive','/api/production-plan'];

test('route discovery finds the API surface',()=>{
 assert.ok(routes.length>=45,routes.length+' routes');
 for(const r of managerOnly)assert.ok(routes.includes(r),r+' is no longer a literal route; update this test');
});

test('every API route refuses requests without a session, except documented public endpoints',async()=>{
 const a=await app();
 try{
  const failures=[];
  for(const path of routes)for(const method of ['GET','POST']){
   const r=await a.request(path,{method,json:method==='POST'?{}:undefined});
   const allowed=anonymous[method+' '+path]||[401];
   if(!allowed.includes(r.status))failures.push(method+' '+path+' → '+r.status);
  }
  assert.deepEqual(failures,[]);
 }finally{await a.close();}
});

test('an operator cannot use management routes directly, with GET or POST',async()=>{
 const a=await app();
 try{
  const failures=[];
  for(const path of managerOnly)for(const method of ['GET','POST']){
   const r=await a.request(path,{method,cookie:a.cookies.operator,json:method==='POST'?{}:undefined});
   if(![403,404,405].includes(r.status))failures.push(method+' '+path+' → '+r.status);
  }
  assert.deepEqual(failures,[]);
 }finally{await a.close();}
});

test('a POST from another origin is refused even with a valid supervisor session',async()=>{
 const a=await app();
 try{
  for(const path of ['/api/personnel-forecast','/api/external-overtime','/api/vacations','/api/tasks/rename']){
   const r=await a.request(path,{method:'POST',cookie:a.cookies.supervisor,headers:{Origin:'https://evil.example'},json:{period:'cycle',start:'2026-12-01'}});
   assert.ok([403,404].includes(r.status),path+' → '+r.status);
  }
 }finally{await a.close();}
});

test('history pages read the newest entries through an index instead of scanning the whole log',async()=>{
 const a=await app();
 try{
  await a.request('/api/bootstrap',{cookie:a.cookies.owner});
  for(const sql of ['SELECT ts,actor,verb,target FROM pb_change_log ORDER BY ts DESC,id DESC LIMIT 501','SELECT id,key,ts,actor,action,reason FROM pb_shift_history ORDER BY ts DESC,id DESC LIMIT 501']){
   const plan=a.DB.sqlite.prepare('EXPLAIN QUERY PLAN '+sql).all().map(r=>r.detail).join(' | ');
   assert.match(plan,/USING (COVERING )?INDEX/,sql+' → '+plan);
   assert.doesNotMatch(plan,/TEMP B-TREE/,sql+' → '+plan);
  }
 }finally{await a.close();}
});
