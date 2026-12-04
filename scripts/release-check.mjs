import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
assert.equal(Number(process.versions.node.split('.')[0]),24,'Deployments require Node.js 24');
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
const staging=config.name==='ploeg-b-planning-test';
assert.ok(staging||config.name==='ploeg-b-planning','Unexpected Worker');
assert.equal(config.main,staging?'staging-worker.js':'worker.js');
assert.equal(config.d1_databases?.find(b=>b.binding==='DB')?.database_id,staging?'e7c1ea96-dd27-496d-998b-49c35bb603b4':'e1eca765-a74e-4e3e-927e-587880cae2a7','Database isolation failed');
const names=staging?{STAGING_BACKUPS:'ploeg-b-backups-test',STAGING_DOCUMENTS:'ploeg-b-documents-test'}:{BACKUPS:'ploeg-b-backups',DOCUMENTS:'ploeg-b-documents'};
assert.deepEqual(Object.fromEntries((config.r2_buckets||[]).map(b=>[b.binding,b.bucket_name])),names,'R2 isolation failed');
assert.equal(config.r2_buckets.length,Object.keys(names).length,'Duplicate R2 binding');
assert.equal(config.d1_databases.length,1,'Unexpected database binding');
assert.deepEqual(config.triggers?.crons,staging?['*/5 * * * *']:['0 2 * * *','*/5 * * * *'],'Unexpected scheduled jobs');
assert.equal(config.keep_vars,!staging,'Secret inheritance mismatch');
assert.equal(config.workers_dev,true,'Primary Worker URL must remain enabled');
assert.equal(config.preview_urls,false,'Uncontrolled version URLs must be disabled');
assert.equal(config.observability?.enabled,true,'Worker logging required');
assert.equal(config.observability?.redact_query_string,true,'Query strings must be redacted');
assert.equal(config.observability?.logs?.invocation_logs,false,'Request invocation logs disabled for privacy');
assert.equal(config.observability?.logs?.enabled,true,'Operational logs required');
assert.equal(config.observability?.traces?.enabled,false,'Trace collection disabled for privacy');
if(!staging)assert.ok(!readFileSync('worker.js','utf8').includes("from './staging-fixtures.js'"),'Staging fixtures in production');
for(const [command,args] of [['npm',['ci','--prefix','tests','--ignore-scripts','--no-audit','--no-fund']],['npm',['run','check']],['python3',['-m','unittest','discover','-s','tests','-p','test_d1*.py']],['npm',['audit','--omit=dev','--audit-level=low']]]){
 const result=spawnSync(command,args,{stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);
}
console.log('Release gate passed: Node 24, isolation, application tests, database migrations, dependency audit.');
