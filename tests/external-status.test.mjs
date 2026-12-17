import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {externalStatus,externalFailure,EXTERNAL_TTL,EXTERNAL_FAIL_TTL} from '../external-status.js';
import {renderDashboard,normalizeLayout,maintenanceInfo} from '../admin-dashboard.js';

const d1=()=>{const db=new DatabaseSync(':memory:');const wrap=(sql,args=[])=>({bind:(...a)=>wrap(sql,a),run:async()=>{db.prepare(sql).run(...args);return {meta:{}};},all:async()=>({results:db.prepare(sql).all(...args)}),first:async()=>db.prepare(sql).get(...args)??null});return {prepare:sql=>wrap(sql)};};
const fakeFetch=(calls,over={})=>async(url,init={})=>{calls.push({url:String(url),method:init.method||'GET',auth:init.headers?.Authorization});const u=new URL(url);const json=(b,headers={})=>new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json',...headers}});
 for(const [k,fn] of Object.entries(over))if((u.pathname+u.search).includes(k))return fn(u,json,init);
 if(u.hostname==='api.github.com'){
  if(u.pathname.endsWith('/branches/staging'))return json({commit:{sha:'abcdef1234',commit:{committer:{date:'2026-12-16T12:00:00Z'},message:'Fictief'}}});
  if(u.pathname.endsWith('/branches/main'))return json({commit:{sha:'0e5997612',commit:{committer:{date:'2026-12-10T12:00:00Z'},message:'Main'}}});
  if(u.pathname.includes('/compare/'))return json({ahead_by:42,behind_by:0});
  if(u.pathname.endsWith('/actions/runs')&&u.searchParams.get('status')==='failure')return json({total_count:1,workflow_runs:[{name:'System tests',conclusion:'failure',head_branch:'staging',updated_at:new Date().toISOString(),html_url:'https://github.com/x'}]});
  if(u.pathname.endsWith('/actions/runs'))return json({total_count:1,workflow_runs:[{name:'System tests',conclusion:'success',head_branch:'staging',updated_at:'2026-12-16T11:00:00Z',html_url:'https://github.com/y'}]});
  if(u.pathname.endsWith('/pulls'))return json([{number:1,title:'Bump x',draft:false,user:{login:'dependabot[bot]'},html_url:'https://github.com/p/1'}]);
  if(u.pathname.endsWith('/dependabot/alerts'))return new Response('{}',{status:403});
  if(u.pathname.endsWith('/check-runs'))return json({total_count:2,check_runs:[{name:'Workers Builds: ploeg-b-planning-test',status:'completed',conclusion:'success',completed_at:'2026-12-16T12:06:00Z',html_url:'https://github.com/b'},{name:'check',conclusion:'success'}]});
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

const dash=external=>renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external},{can:()=>true});
const tokens={GITHUB_STATUS_TOKEN:'ghp_FICTIEF_geheim',CF_STATUS_TOKEN:'cf_FICTIEF_geheim',CF_ACCOUNT_ID:'acc'};
const captureConsole=async fn=>{const out=[];const orig={warn:console.warn,error:console.error,log:console.log};for(const k of Object.keys(orig))console[k]=(...a)=>out.push(a.map(String).join(' '));try{return {result:await fn(),logs:out.join('\n')};}finally{Object.assign(console,orig);}};
const status=code=>()=>new Response('{"message":"Bad credentials ghp_FICTIEF_geheim"}',{status:code});

test('ongeldig token (401 overal): state failed, duidelijke melding, niets als geslaagd, geen token in log of HTML',async()=>{
 const {result:r,logs}=await captureConsole(()=>externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/repos/':status(401),'/accounts/':status(401),'/graphql':status(401)})}));
 assert.equal(r.github.configured,true);assert.equal(r.github.state,'failed');assert.equal(r.cloudflare.state,'failed');
 assert.ok(r.github.problems.every(p=>p.label==='Token ongeldig of verlopen'||/Niet gelezen/.test(p.label)));
 assert.equal(r.github.failedRunsCount,null);assert.equal(r.github.openPulls,null);assert.equal(r.cloudflare.staging.usage.rowsRead,null);assert.equal(r.cloudflare.staging.r2,null);
 const html=dash(r);
 assert.match(html,/Koppeling mislukt: Token ongeldig of verlopen/);assert.doesNotMatch(html,/niet gekoppeld/i);assert.doesNotMatch(html,/alle gegevens gelezen/);
 const m=maintenanceInfo({now:Date.now(),status:{schema:{pending:[],applied:[1],missingColumns:[],migrationErrors:[]}},settingsRow:[],drill:[],restoreRun:[],external:r});
 assert.equal(m.buildFailed,null,'onbekende build is geen "Geen"');assert.equal(m.security,null);
 for(const text of [JSON.stringify(r),html,logs])assert.doesNotMatch(text,/FICTIEF_geheim|Bad credentials/);
 assert.match(logs,/external-status github failed/);
});
test('gedeeltelijk 403 noemt de onderdelen; tijdslimiet = niet bereikbaar',async()=>{
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/actions/runs':status(403),'/pulls':()=>{throw new Error('netwerk');}})});
 assert.equal(r.github.state,'partial');
 const parts=Object.fromEntries(r.github.problems.map(p=>[p.part,p.label]));
 assert.equal(parts['runs:failure'],'Geen leesrecht');assert.equal(parts['runs:success'],'Geen leesrecht');assert.equal(parts.pulls,'Niet bereikbaar of tijdslimiet');assert.equal(parts.dependabot,'Geen leesrecht');
 const html=dash(r);assert.match(html,/Gedeeltelijk gelezen/);assert.match(html,/runs:failure: Geen leesrecht/);assert.match(html,/Niet bereikbaar of tijdslimiet/);
});
test('mislukte ronde 1 minuut in cache, geslaagde 10 minuten',async()=>{
 const env={DB:d1(),...tokens};const calls=[];
 await externalStatus(env,{fetcher:fakeFetch(calls,{'/repos/':status(401),'/accounts/':status(401),'/graphql':status(401)}),now:5_000_000});
 let n=calls.length;await externalStatus(env,{fetcher:fakeFetch(calls),now:5_000_000+EXTERNAL_FAIL_TTL-1});assert.equal(calls.length,n,'binnen 1 minuut uit cache');
 const fixed=await externalStatus(env,{fetcher:fakeFetch(calls),now:5_000_000+EXTERNAL_FAIL_TTL+1});assert.ok(calls.length>n,'na 1 minuut opnieuw');
 assert.equal(fixed.github.state,'partial','alleen Dependabot zonder leesrecht');assert.equal(fixed.cloudflare.state,'ok');
 n=calls.length;await externalStatus(env,{fetcher:fakeFetch(calls),now:5_000_000+EXTERNAL_FAIL_TTL+EXTERNAL_TTL-10});assert.equal(calls.length,n,'geslaagd: 10 minuten');
});
test('GraphQL-deelresultaat: onleesbaar dataset blijft onbekend, gelezen lege lijst is 0, foutbericht niet letterlijk',async()=>{
 const gql=()=>new Response(JSON.stringify({data:{viewer:{accounts:[{daily:[],r2:[],d1:null,workers:[{sum:{requests:7,errors:0},dimensions:{scriptName:'ploeg-b-planning-test'}}]}]}},errors:[{message:'quota exceeded for account acc GEHEIME-TEKST',path:['viewer','accounts',0,'d1']}]}),{status:200});
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/graphql':gql})});
 const cf=r.cloudflare;assert.equal(cf.state,'partial');
 assert.equal(cf.staging.usage.rowsRead,null);assert.equal(cf.staging.usage.requests,7);assert.equal(cf.production.usage.requests,0,'gelezen, geen verkeer');
 assert.deepEqual(cf.staging.daily,[]);assert.equal(cf.staging.r2.bytes,0);
 assert.deepEqual(cf.problems.map(p=>p.part),['analytics:d1']);assert.equal(cf.usageError,'Deels niet gelezen: d1');
 const html=dash(r);assert.doesNotMatch(html+JSON.stringify(r),/GEHEIME-TEKST|quota exceeded/);
 assert.match(html,/Staging: D1 gelezen rijen \(24 u\)<\/span><strong><span class="pb-dash-unknown">Onbekend/);
});
test('GraphQL-fout zonder datasetpad maakt alle verbruik onbekend',async()=>{
 const gql=()=>new Response(JSON.stringify({data:{viewer:{accounts:[{daily:[],r2:[],d1:[],workers:[]}]}},errors:[{message:'not authorized'}]}),{status:200});
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/graphql':gql})});
 assert.equal(r.cloudflare.staging.usage.rowsRead,null);assert.equal(r.cloudflare.staging.usage.requests,null);assert.equal(r.cloudflare.problems.length,4);
});
test('Dependabot: kritieke melding op pagina 2 telt mee; meer dan 5 pagina\'s is onvolledig; volgende pagina alleen op api.github.com',async()=>{
 const page=(u,json)=>{const p=Number(u.searchParams.get('page')||1);const alerts=Array.from({length:100},(_, i)=>({security_advisory:{severity:p===2&&i===0?'critical':'low'}}));return json(alerts,p<2?{Link:'<https://api.github.com/repos/emiellotharverhagen-cpu/b-planning/dependabot/alerts?state=open&per_page=100&page='+(p+1)+'>; rel="next"'}:{});};
 let r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/dependabot/alerts':page})});
 assert.deepEqual(r.github.dependabotAlerts,{open:200,critical:1,high:0,complete:true});
 const endless=(u,json)=>{const p=Number(u.searchParams.get('page')||1);return json([{security_advisory:{severity:'low'}}],{Link:'<https://api.github.com/repos/x/dependabot/alerts?page='+(p+1)+'>; rel="next"'});};
 const calls=[];r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch(calls,{'/dependabot/alerts':endless})});
 assert.equal(calls.filter(c=>c.url.includes('/dependabot/')).length,5);assert.equal(r.github.dependabotAlerts.complete,false);assert.equal(r.github.state,'partial');
 const m=maintenanceInfo({now:Date.now(),status:{schema:{pending:[],applied:[1],missingColumns:[],migrationErrors:[]}},settingsRow:[],drill:[],restoreRun:[],external:r});
 assert.equal(m.securityComplete,false);
 const elsewhere=(u,json)=>json([],{Link:'<https://evil.example/steal>; rel="next"'});
 const c2=[];await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch(c2,{'/dependabot/alerts':elsewhere})});
 assert.ok(c2.every(c=>['api.github.com','api.cloudflare.com'].includes(new URL(c.url).hostname)),'token gaat nooit naar een andere host');
});
test('mislukte workflows uit total_count; 100 open PR\'s is ≥ 100; onvolledige check-runs maken de build onbekend',async()=>{
 const over={'status=failure':(u,json)=>json({total_count:37,workflow_runs:Array.from({length:5},()=>({name:'CI',head_branch:'x',updated_at:new Date().toISOString(),html_url:'https://github.com/r'}))}),
  '/pulls':(u,json)=>json(Array.from({length:100},(_, i)=>({number:i,title:'PR',user:{login:'dependabot[bot]'}}))),
  '/check-runs':(u,json)=>json({total_count:150,check_runs:[{name:'lint',conclusion:'success'}]})};
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],over)});
 assert.equal(r.github.failedRunsCount,37);assert.equal(r.github.failedRuns.length,5);assert.equal(r.github.pullsComplete,false);
 const html=dash(r);assert.match(html,/Mislukte workflows \(7 d\)<\/span><strong>37/);assert.match(html,/Open pull requests<\/span><strong>≥ 100/);
 const m=maintenanceInfo({now:Date.now(),status:{schema:{pending:[],applied:[1],missingColumns:[],migrationErrors:[]}},settingsRow:[],drill:[],restoreRun:[],external:r});
 assert.equal(m.buildFailed,null);assert.equal(m.updatesComplete,false);
});
test('cache- en databasefouten: geen exceptie, koppeling blijft gekoppeld; corrupte cacherij wordt opnieuw opgehaald',async()=>{
 const broken={prepare:()=>{throw new Error('D1_ERROR geheim pad');}};
 const {result:r,logs}=await captureConsole(()=>externalStatus({DB:broken,...tokens},{fetcher:fakeFetch([])}));
 assert.equal(r.github.configured,true);assert.equal(r.github.staging.sha,'abcdef1');assert.equal(r.github.cacheError,'Cache niet opgeslagen');
 assert.doesNotMatch(logs,/geheim pad/);assert.doesNotMatch(dash(r),/niet gekoppeld/i);assert.match(dash(r),/Cache niet opgeslagen/);
 const db=d1();await db.prepare('CREATE TABLE IF NOT EXISTS pb_external_status(source TEXT PRIMARY KEY,fetched INTEGER NOT NULL,data TEXT,error TEXT)').run();
 await db.prepare("INSERT INTO pb_external_status VALUES('github',?,'{',NULL)").bind(Date.now()).run();
 const calls=[];const again=await externalStatus({DB:db,...tokens},{fetcher:fakeFetch(calls)});
 assert.equal(again.github.cached,false);assert.ok(calls.some(c=>c.url.includes('api.github.com')));
 const fail=externalFailure({...tokens});assert.deepEqual(fail.github,{configured:true,state:'failed',problems:[],error:'Status kon niet worden bepaald'});
 assert.deepEqual(externalFailure({}).github,{configured:false});
 const html=dash(fail);assert.match(html,/Koppeling mislukt: Status kon niet worden bepaald/);assert.doesNotMatch(html,/niet gekoppeld/i);
});
test('volledig geslaagd: groene status, en geen schrijfmethode naar GitHub of Cloudflare',async()=>{
 const calls=[];const over={'/dependabot/alerts':(u,json)=>json([])};
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch(calls,over)});
 assert.equal(r.github.state,'ok');assert.equal(r.cloudflare.state,'ok');assert.match(dash(r),/Gekoppeld – alle gegevens gelezen/);
 assert.ok(calls.every(c=>c.method==='GET'||(c.method==='POST'&&c.url==='https://api.cloudflare.com/client/v4/graphql')));
});
// Recente herstelproef, zodat alleen de GitHub-onzekerheid het overzicht bepaalt.
const mi=external=>maintenanceInfo({now:Date.now(),status:{schema:{pending:[],applied:[1],missingColumns:[],migrationErrors:[]}},settingsRow:[],drill:[{target:new Date().toISOString().slice(0,10)+' · fictief',ts:Date.now()}],restoreRun:[],external});
const pill=html=>(html.match(/id="dash-maintenance"[\s\S]*?pb-dash-pill (\w+)">([^<]*)/)||[]).slice(1).join(' ');
const ghWith=(staging,main)=>({github:{configured:true,openPulls:[],pullsComplete:true,dependabotAlerts:{open:0,critical:0,high:0,complete:true},stagingChecks:staging,mainChecks:main}});
const done=c=>({build:{status:'completed',conclusion:c},complete:true});
test('inspectie R01: ontbrekende of lopende build is onbekend, niet "Geen"; build per omgeving op naam',async()=>{
 assert.deepEqual(mi(ghWith(done('success'),done('success'))).buildFailed,[]);
 assert.deepEqual(mi(ghWith(done('failure'),{build:null,complete:true})).buildFailed,['staging'],'gevonden fout blijft zichtbaar');
 assert.equal(mi(ghWith({build:null,complete:true},done('success'))).buildFailed,null,'geen Workers Build gevonden');
 assert.equal(mi(ghWith({build:{status:'in_progress',conclusion:null},complete:true},done('success'))).buildFailed,null,'build loopt nog');
 assert.equal(mi(ghWith(done('cancelled'),done('success'))).buildFailed,null,'geannuleerd is geen uitslag');
 const html=renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:ghWith({build:null,complete:true},done('success')),maintenance:mi(ghWith({build:null,complete:true},done('success'))),lastCheck:Date.now()},{can:()=>true});
 assert.equal(pill(html),'unk Onbekend – buildstatus niet gelezen of nog niet afgerond');
 assert.equal(pill(renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:null,maintenance:mi(ghWith(done('success'),done('success'))),lastCheck:Date.now()},{can:()=>true})),'ok Geen openstaande onderhoudsproblemen gevonden','alles gelezen en in orde: groen');
 const runs=name=>(u,json)=>json({total_count:2,check_runs:[{name:'Workers Builds: ploeg-b-planning-test',status:'completed',conclusion:'success'},{name:'Workers Builds: ploeg-b-planning',status:'completed',conclusion:'failure'}]});
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/check-runs':runs()})});
 assert.equal(r.github.stagingChecks.build.name,'Workers Builds: ploeg-b-planning-test');
 assert.equal(r.github.mainChecks.build.name,'Workers Builds: ploeg-b-planning','main gebruikt de productiebuild, niet de eerste treffer');
});
test('inspectie R02: telling mislukte workflows gebruikt exact 7 x 24 uur',async()=>{
 const calls=[];const t0=Date.now();await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch(calls)});
 const u=new URL(calls.find(c=>c.url.includes('status=failure')).url);
 const created=u.searchParams.get('created');assert.match(created,/^>=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
 const since=Date.parse(created.slice(2));assert.ok(Math.abs(since-(t0-7*86400000))<5000,'grens is nu min 7 dagen');
});
test('inspectie R03: zonder GitHub-koppeling is het onderhoudsoverzicht onbekend, niet groen',()=>{
 const m=mi(null);assert.equal(m.githubLinked,false);
 const html=renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:null,maintenance:m,lastCheck:Date.now()},{can:()=>true});
 assert.equal(pill(html),'unk Onbekend – GitHub niet gekoppeld (build en beveiligingsmeldingen niet gecontroleerd)');
});
test('inspectie R04: kritieke melding op pagina 1 blijft zichtbaar als pagina 2 mislukt',async()=>{
 const pages=(u,json)=>{const p=Number(u.searchParams.get('page')||1);if(p===2)return new Response('{}',{status:403});return json([{security_advisory:{severity:'critical'}},{security_advisory:{severity:'high'}}],{Link:'<https://api.github.com/repos/emiellotharverhagen-cpu/b-planning/dependabot/alerts?page=2>; rel="next"'});};
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/dependabot/alerts':pages})});
 assert.deepEqual(r.github.dependabotAlerts,{open:2,critical:1,high:1,complete:false});
 assert.equal(r.github.state,'partial');assert.ok(r.github.problems.some(p=>p.part==='dependabot:pagina 2'&&p.label==='Geen leesrecht'));
 const m=mi(r);assert.equal(m.security.critical,1);assert.equal(m.securityComplete,false);
 const html=renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:r,maintenance:m,lastCheck:Date.now()},{can:()=>true});
 assert.match(pill(html),/^err Aandacht nodig: .*beveiligingsmeldingen/);assert.match(html,/≥ 2/);
});
test('inspectie R05: onvolledige check-runs met geslaagde build blijven onbekend; een gelezen mislukking telt wel',()=>{
 const partial=c=>({build:{status:'completed',conclusion:c},complete:false});
 assert.equal(mi(ghWith(partial('success'),partial('success'))).buildFailed,null);
 assert.deepEqual(mi(ghWith(partial('failure'),partial('success'))).buildFailed,['staging']);
});
test('inspectie R06: onvolledige of ongelezen PR-lijst maakt het onderhoudsoverzicht onbekend',()=>{
 const render=m=>pill(renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:null,maintenance:m,lastCheck:Date.now()},{can:()=>true}));
 const full=ghWith(done('success'),done('success'));
 assert.equal(render(mi(full)),'ok Geen openstaande onderhoudsproblemen gevonden');
 full.github.pullsComplete=false;assert.match(render(mi(full)),/^unk Onbekend – updates \(pull requests\) niet \(volledig\) gelezen/);
 full.github.openPulls=null;assert.match(render(mi(full)),/^unk Onbekend – updates/);
});
test('inspectie R07: alleen "mislukt" als niets gelezen is; paginafout na gelezen meldingen is gedeeltelijk',async()=>{
 const page2fails=(u,json)=>Number(u.searchParams.get('page')||1)===2?new Response('{}',{status:500}):json([{security_advisory:{severity:'critical'}}],{Link:'<https://api.github.com/repos/emiellotharverhagen-cpu/b-planning/dependabot/alerts?page=2>; rel="next"'});
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/branches/':status(401),'/compare/':status(401),'/actions/runs':status(401),'/pulls':status(401),'/dependabot/alerts':page2fails})});
 assert.equal(r.github.state,'partial','Dependabot pagina 1 is gelezen');assert.equal(r.github.dependabotAlerts.critical,1);
 assert.match(dash(r),/Gedeeltelijk gelezen/);assert.doesNotMatch(dash(r),/Koppeling mislukt/);
});
test('inspectie R08: Applicatiestatus en Onderhoud beoordelen dezelfde onvolledige build gelijk',async()=>{
 const over={'/check-runs':(u,json)=>json({total_count:150,check_runs:[{name:'Workers Builds: ploeg-b-planning-test',status:'completed',conclusion:'success'},{name:'Workers Builds: ploeg-b-planning',status:'completed',conclusion:'success'}]})};
 const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],over)});
 const m=mi(r);assert.equal(m.buildFailed,null);
 const html=renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:r,maintenance:m,lastCheck:Date.now()},{can:()=>true});
 assert.match(html,/Laatste build<\/span><strong><span class="pb-dash-unknown">Onbekend<\/span><\/strong><small>niet alle controles gelezen/);assert.doesNotMatch(html,/Laatste build<\/span><strong>Geslaagd/);
 const ok=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/check-runs':(u,json)=>json({total_count:2,check_runs:[{name:'Workers Builds: ploeg-b-planning-test',status:'completed',conclusion:'success'},{name:'Workers Builds: ploeg-b-planning',status:'completed',conclusion:'success'}]})})});
 assert.match(renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:ok,maintenance:mi(ok),lastCheck:Date.now()},{can:()=>true}),/Laatste build<\/span><strong>Geslaagd/);
});
test('inspectie R09: overgeslagen of neutrale build is geen "Geslaagd"',()=>{
 for(const c of ['skipped','neutral']){
  const ext=ghWith(done(c),done(c));const m=mi(ext);assert.equal(m.buildFailed,null,c);
  const html=renderDashboard({now:Date.now(),environment:'staging',version:'x',issueSummary:{},alerts:[],layout:normalizeLayout({}),rightsRecent:[],changes:[],external:ext,maintenance:m,lastCheck:Date.now()},{can:()=>true});
  assert.doesNotMatch(html,/Laatste build<\/span><strong>Geslaagd/,c);assert.doesNotMatch(pill(html),/^ok/,c);
 }
});
test('inspectie R10: GraphQL-rij zonder verplichte velden maakt het dataset onbekend, niet 0',async()=>{
 for(const [k,row] of [['d1',{dimensions:{databaseId:'e7c1ea96-dd27-496d-998b-49c35bb603b4'},sum:{}}],['workers',{dimensions:{scriptName:'ploeg-b-planning-test'},sum:{requests:3}}],['r2',{dimensions:{bucketName:'ploeg-b-backups-test'},max:{objectCount:1}}]]){
  const data={daily:[],r2:[],d1:[],workers:[]};data[k]=[row];
  const r=await externalStatus({DB:d1(),...tokens},{fetcher:fakeFetch([],{'/graphql':()=>new Response(JSON.stringify({data:{viewer:{accounts:[data]}}}),{status:200})})});
  const cf=r.cloudflare;assert.equal(cf.state,'partial',k);assert.deepEqual(cf.problems.map(p=>p.part+' '+p.label),['analytics:'+k+' Onvolledig antwoord'],k);
  if(k==='d1')assert.equal(cf.staging.usage.rowsRead,null);if(k==='workers')assert.equal(cf.staging.usage.requests,null);if(k==='r2')assert.equal(cf.staging.r2,null);
 }
});
