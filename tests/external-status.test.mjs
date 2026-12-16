import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {externalStatus,EXTERNAL_TTL} from '../external-status.js';
import {renderDashboard,normalizeLayout} from '../admin-dashboard.js';

const d1=()=>{const db=new DatabaseSync(':memory:');const wrap=(sql,args=[])=>({bind:(...a)=>wrap(sql,a),run:async()=>{db.prepare(sql).run(...args);return {meta:{}};},all:async()=>({results:db.prepare(sql).all(...args)}),first:async()=>db.prepare(sql).get(...args)??null});return {prepare:sql=>wrap(sql)};};
const fakeFetch=calls=>async(url,init={})=>{calls.push({url:String(url),method:init.method||'GET',auth:init.headers?.Authorization});const u=new URL(url);const json=b=>new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}});
 if(u.hostname==='api.github.com'){
  if(u.pathname.endsWith('/branches/staging'))return json({commit:{sha:'abcdef1234',commit:{committer:{date:'2026-12-16T12:00:00Z'},message:'Fictief'}}});
  if(u.pathname.endsWith('/branches/main'))return json({commit:{sha:'0e5997612',commit:{committer:{date:'2026-12-10T12:00:00Z'},message:'Main'}}});
  if(u.pathname.includes('/compare/'))return json({ahead_by:42,behind_by:0});
  if(u.pathname.endsWith('/actions/runs'))return json({workflow_runs:[{name:'System tests',conclusion:'failure',head_branch:'staging',updated_at:new Date().toISOString(),html_url:'https://github.com/x'},{name:'System tests',conclusion:'success',head_branch:'staging',updated_at:'2026-12-16T11:00:00Z',html_url:'https://github.com/y'}]});
  if(u.pathname.endsWith('/pulls'))return json([{number:1,title:'Bump x',draft:false,user:{login:'dependabot[bot]'},html_url:'https://github.com/p/1'}]);
  if(u.pathname.endsWith('/dependabot/alerts'))return new Response('{}',{status:403});
  if(u.pathname.endsWith('/check-runs'))return json({check_runs:[{name:'Workers Builds: ploeg-b-planning-test',status:'completed',conclusion:'success',completed_at:'2026-12-16T12:06:00Z',html_url:'https://github.com/b'},{name:'check',conclusion:'success'}]});
 }
 if(u.hostname==='api.cloudflare.com'){
  if(u.pathname.endsWith('/graphql'))return json({data:{viewer:{accounts:[{daily:[{sum:{rowsRead:31000,rowsWritten:90},dimensions:{date:'2026-12-15',databaseId:'e7c1ea96-dd27-496d-998b-49c35bb603b4'}},{sum:{rowsRead:430,rowsWritten:9},dimensions:{date:'2026-12-16',databaseId:'e7c1ea96-dd27-496d-998b-49c35bb603b4'}}],r2:[{max:{payloadSize:2097152,objectCount:12},dimensions:{bucketName:'ploeg-b-backups-test'}}],d1:[{sum:{rowsRead:430,rowsWritten:9},dimensions:{databaseId:'e7c1ea96-dd27-496d-998b-49c35bb603b4'}}],workers:[{sum:{requests:300,errors:1},dimensions:{scriptName:'ploeg-b-planning-test'}}]}]}}});
  if(u.pathname.includes('/deployments'))return json({result:{deployments:[{created_on:'2026-12-16T12:06:54Z',versions:[{version_id:'0ad9c937-999c'}],author_email:'eigenaar@example.invalid'}]}});
  if(u.pathname.includes('/d1/database/'))return json({result:{file_size:12922880,num_tables:60}});
 }
 return new Response('nee',{status:404});};

test('zonder secrets: niet gekoppeld, geen enkele externe aanvraag',async()=>{
 const calls=[];const r=await externalStatus({DB:d1()},{fetcher:fakeFetch(calls)});
 assert.deepEqual(r,{github:{configured:false},cloudflare:{configured:false}});assert.equal(calls.length,0);
});
test('alleen-lezen aanvragen naar de juiste hosts, token niet in het resultaat, cache 10 minuten',async()=>{
 const env={DB:d1(),GITHUB_STATUS_TOKEN:'ghp_FICTIEF_geheim',CF_STATUS_TOKEN:'cf_FICTIEF_geheim',CF_ACCOUNT_ID:'acc'};
 const calls=[];const r=await externalStatus(env,{fetcher:fakeFetch(calls),now:1_000_000});
 assert.ok(calls.every(c=>c.method==='GET'||c.url==='https://api.cloudflare.com/client/v4/graphql'),'alleen GET en de GraphQL-leesquery');
 assert.ok(calls.every(c=>['api.github.com','api.cloudflare.com'].includes(new URL(c.url).hostname)));
 assert.ok(calls.filter(c=>c.url.includes('github')).every(c=>c.auth==='Bearer ghp_FICTIEF_geheim'));
 assert.ok(calls.filter(c=>c.url.includes('cloudflare')).every(c=>c.auth==='Bearer cf_FICTIEF_geheim'),'tokens gaan niet naar de andere dienst');
 const text=JSON.stringify(r);assert.doesNotMatch(text,/FICTIEF_geheim|eigenaar@example/);
 assert.equal(r.github.staging.sha,'abcdef1');assert.equal(r.github.diff.stagingAhead,42);assert.equal(r.github.failedRuns.length,1);
 assert.equal(r.github.dependabotAlerts,null,'403 = geen leesrecht, geen verzonnen aantal');assert.equal(r.github.openPulls[0].dependabot,true);
 assert.equal(r.cloudflare.staging.usage.rowsRead,430);assert.equal(r.cloudflare.staging.daily.length,2);assert.equal(r.cloudflare.staging.r2.objects,12);assert.equal(r.cloudflare.production.r2.bytes,0);
 assert.equal(r.github.stagingChecks.build.conclusion,'success');assert.equal(r.cloudflare.production.usage.requests,0);assert.equal(r.cloudflare.staging.database.sizeBytes,12922880);
 const n=calls.length;const again=await externalStatus(env,{fetcher:fakeFetch(calls),now:1_000_000+EXTERNAL_TTL-1});
 assert.equal(calls.length,n,'binnen 10 minuten uit cache');assert.equal(again.github.cached,true);
 await externalStatus(env,{fetcher:fakeFetch(calls),now:1_000_000+EXTERNAL_TTL+1});assert.ok(calls.length>n,'daarna opnieuw opgehaald');
});
test('dashboard toont gekoppelde status en onbekend bij ontbrekend leesrecht',async()=>{
 const env={DB:d1(),GITHUB_STATUS_TOKEN:'t',CF_STATUS_TOKEN:'t',CF_ACCOUNT_ID:'acc'};
 const external=await externalStatus(env,{fetcher:fakeFetch([])});
 const html=renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external},{can:()=>true});
 assert.ok(html.includes('abcdef1'));assert.ok(html.includes('Geen leesrecht'));assert.ok(html.includes('Nu vernieuwen'));assert.doesNotMatch(html,/Bearer|ghp_/);
});
