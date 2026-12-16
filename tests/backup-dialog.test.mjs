import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createMiniflare} from './helpers/miniflare.mjs';
import worker,{initDb,pbSnapshot} from '../worker.js';

// Execute the actual embedded renderer with a minimal text-only document.
const page=JSON.parse(readFileSync('worker.js','utf8').split('const PAGE_TEMPLATE = ')[1].split(';\n')[0]);
const start=page.indexOf("const status=document.createElement('div');status.className='bc-result'");
const end=page.indexOf('body.append(dl);',start);
assert.ok(start>0&&end>start);
function render(data){
 const el=()=>({dataset:{},children:[],append(...children){this.children.push(...children)}});
 const body=el();
 vm.runInNewContext(page.slice(start,end+'body.append(dl);'.length),{data,document:{createElement:el},body});
 const [card,details]=body.children;
 return {state:card.dataset.status,label:card.children[0].textContent,details:details.children.map(e=>e.textContent).join(' ')};
}
test('Only a confirmed D1 and R2 pair shows a green verification',()=>{
 for(const externalStatus of ['invalid','missing','legacy-database-only','legacy-partial','unchecked',undefined]){
  const result=render({status:'verified',external:true,externalStatus});
  assert.notEqual(result.state,'verified');assert.doesNotMatch(result.label,/Integriteit bevestigd/);
 }
 assert.equal(render({status:'invalid',externalStatus:'verified',external:true}).state,'invalid');
 assert.notEqual(render({status:'verified',externalStatus:'verified',external:false}).state,'verified');
});
test('Authenticated verification displays document coverage and detects a lost file',{timeout:60000},async()=>{
 const mf=createMiniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2026-08-06',d1Databases:['DB'],r2Buckets:['DOCUMENTS','BACKUPS']});
 try{
  const DB=await mf.getD1Database('DB'),BACKUPS=await mf.getR2Bucket('BACKUPS'),DOCUMENTS=await mf.getR2Bucket('DOCUMENTS');
  const env={DB,BACKUPS,DOCUMENTS,PB_TEST_MODE:true,LOGIN_PIN:'987654',SESSION_SECRET:'isolated-dialog-test-no-production-credentials',TEST_OUTBOX:{record:async()=>({ok:true})}};
  const origin='https://planning.test';
  const fetch=(path,options={})=>worker.fetch(new Request(origin+path,options),env,{waitUntil(){}});
  await initDb(DB);
  await DB.prepare("INSERT INTO planner_data VALUES('tasks','[]',1)").run();
  const login=await fetch('/login',{method:'POST',headers:{Origin:origin},body:new URLSearchParams({pin:env.LOGIN_PIN})});
  const cookie=login.headers.get('set-cookie').split(';')[0];
  await DOCUMENTS.put('test.pdf','fictief');
  const id=await pbSnapshot(DB,env,'Handmatig'),path='/backups/verify?id='+id;
  const check=async()=>{const r=await fetch(path,{headers:{Cookie:cookie,Accept:'application/json'}});assert.equal(r.status,200);return r.json()};
  const ok=await check();assert.equal(ok.externalStatus,'verified');
  assert.equal(ok.documentCount,1);assert.ok(ok.tableCount>5);
  assert.equal(render(ok).state,'verified');assert.match(render(ok).details,/Documenten 1/);
  const object=(await BACKUPS.list()).objects.find(x=>x.key.endsWith('/documents/test.pdf'));
  await BACKUPS.delete(object.key);
  const failed=await check();assert.equal(failed.status,'verified');assert.equal(failed.externalStatus,'invalid');
  assert.equal(render(failed).state,'invalid');assert.match(render(failed).label,/mislukt/i);
  assert.equal(failed.documentCount,null);
 }finally{await mf.dispose()}
});
