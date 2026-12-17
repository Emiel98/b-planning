// P7.22: de alleen-lezen GitHub- en Cloudflare-koppeling werkt via de echte staging-entry (isolatedEnv),
// met uitsluitend lokale D1 en een nagebootste externe API. Er gaat geen verkeer naar het echte internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createMiniflare} from './helpers/miniflare.mjs';
import {randomBytes,randomInt} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url)),origin='https://ploeg-b-planning-test.planningb.workers.dev';
const DB_ID='e7c1ea96-dd27-496d-998b-49c35bb603b4';
const cookies=r=>r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
const GH='github_pat_FICTIEF_alleen_test',CF='cf_FICTIEF_alleen_test';

function fakeApi(calls){
 return async request=>{
  const u=new URL(request.url);calls.push({host:u.hostname,method:request.method,auth:request.headers.get('Authorization'),path:u.pathname});
  const json=b=>new Response(JSON.stringify(b),{headers:{'Content-Type':'application/json'}});
  if(u.hostname==='api.github.com'){
   if(u.pathname.endsWith('/branches/staging'))return json({commit:{sha:'feedc0de99',commit:{committer:{date:'2026-12-17T12:00:00Z'},message:'Fictief'}}});
   if(u.pathname.endsWith('/branches/main'))return json({commit:{sha:'0e59976878',commit:{committer:{date:'2026-12-10T12:00:00Z'},message:'Main'}}});
   if(u.pathname.includes('/compare/'))return json({ahead_by:12,behind_by:0});
   if(u.pathname.endsWith('/actions/runs'))return json({total_count:0,workflow_runs:[]});
   if(u.pathname.endsWith('/pulls'))return json([]);
   if(u.pathname.endsWith('/dependabot/alerts'))return json([]);
   if(u.pathname.endsWith('/check-runs'))return json({total_count:1,check_runs:[{name:'Workers Builds: ploeg-b-planning-test',status:'completed',conclusion:'success',completed_at:'2026-12-17T12:05:00Z',html_url:'https://github.com/b'}]});
  }
  if(u.hostname==='api.cloudflare.com'){
   if(u.pathname.endsWith('/graphql'))return json({data:{viewer:{accounts:[{daily:[],r2:[],d1:[],workers:[]}]}}});
   if(u.pathname.includes('/deployments'))return json({result:{deployments:[{created_on:'2026-12-17T12:06:00Z',versions:[{version_id:'1234abcd-fictief'}]}]}});
   if(u.pathname.includes('/d1/database/'))return json({result:{file_size:1048576,num_tables:60}});
  }
  return new Response('niet nagebootst',{status:404});
 };
}

async function start(dir,bindings,calls){
 const bundle=join(dir,'worker.mjs');
 await build({entryPoints:[join(root,'staging-worker.js')],outfile:bundle,bundle:true,format:'esm',platform:'browser',target:'es2022',keepNames:true});
 const pin=String(randomInt(100000,999999));
 const mf=createMiniflare({rootPath:dir,modulesRoot:dir,modules:true,scriptPath:bundle,compatibilityDate:'2026-08-06',d1Databases:{DB:DB_ID},r2Buckets:['STAGING_DOCUMENTS','STAGING_BACKUPS'],
  bindings:{STAGING_MODE:'isolated',TEST_DATABASE_ID:DB_ID,LOGIN_PIN:pin,SESSION_SECRET:randomBytes(48).toString('hex'),...bindings},outboundService:fakeApi(calls)});
 const login=await mf.dispatchFetch(origin+'/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({pin}),redirect:'manual'});
 assert.equal(login.status,303);
 return {mf,owner:cookies(login)};
}

test('P7.22: staging-entry geeft statustokens door; dashboard toont live gegevens zonder geheimen',{timeout:120000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pb-ext-'));const calls2=[];let mf2;
 try{
  const s=await start(dir,{GITHUB_STATUS_TOKEN:GH,CF_STATUS_TOKEN:CF,CF_ACCOUNT_ID:'acc-fictief'},calls2);mf2=s.mf;
  const res=await mf2.dispatchFetch(origin+'/admin-dashboard',{headers:{Cookie:s.owner},redirect:'manual'});
  assert.equal(res.status,200);const html=await res.text();
  assert.match(html,/feedc0d/,'fictieve staging-SHA uit de nagebootste GitHub-API');
  assert.match(html,/Gekoppeld – alle gegevens gelezen/);
  assert.doesNotMatch(html,/GitHub niet gekoppeld|Cloudflare niet gekoppeld/);
  assert.doesNotMatch(html,/FICTIEF_alleen_test/,'token nooit in de HTML');
  assert.ok(calls2.length>0,'externe status werkelijk opgehaald');
  assert.ok(calls2.every(c=>['api.github.com','api.cloudflare.com'].includes(c.host)),'alleen de twee status-API\'s');
  assert.ok(calls2.every(c=>c.method==='GET'||(c.method==='POST'&&c.path==='/client/v4/graphql')),'alleen lezen');
  assert.ok(calls2.filter(c=>c.host==='api.github.com').every(c=>c.auth==='Bearer '+GH));
  assert.ok(calls2.filter(c=>c.host==='api.cloudflare.com').every(c=>c.auth==='Bearer '+CF),'tokens gaan niet naar de andere dienst');
  const api=await mf2.dispatchFetch(origin+'/api/admin-dashboard',{headers:{Cookie:s.owner}});
  assert.equal(api.status,200);const body=await api.text();assert.doesNotMatch(body,/FICTIEF_alleen_test/);assert.match(body,/"configured":true/);
  const anon=await mf2.dispatchFetch(origin+'/api/admin-dashboard');assert.equal(anon.status,401);
 }finally{if(mf2)await mf2.dispose();await rm(dir,{recursive:true,force:true});}
});

test('P7.22: zonder statustokens blijft staging "niet gekoppeld" en is er geen extern verkeer',{timeout:120000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pb-ext0-'));let mf;const calls=[];
 try{
  const s=await start(dir,{},calls);mf=s.mf;
  const html=await (await mf.dispatchFetch(origin+'/admin-dashboard',{headers:{Cookie:s.owner}})).text();
  assert.match(html,/GitHub niet gekoppeld/);assert.match(html,/Cloudflare niet gekoppeld/);
  assert.equal(calls.length,0);
 }finally{if(mf)await mf.dispose();await rm(dir,{recursive:true,force:true});}
});
