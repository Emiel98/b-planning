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
assert.deepEqual(config.triggers?.crons,['0 2 * * *','*/5 * * * *'],'Unexpected scheduled jobs');
assert.equal(config.keep_vars,!staging,'Secret inheritance mismatch');
assert.equal(config.workers_dev,true,'Primary Worker URL must remain enabled');
assert.equal(config.preview_urls,false,'Uncontrolled version URLs must be disabled');
assert.equal(config.observability?.enabled,true,'Worker logging required');
assert.equal(config.observability?.redact_query_string,true,'Query strings must be redacted');
assert.equal(config.observability?.logs?.invocation_logs,false,'Request invocation logs disabled for privacy');
assert.equal(config.observability?.logs?.enabled,true,'Operational logs required');
assert.equal(config.observability?.traces?.enabled,false,'Trace collection disabled for privacy');
if(!staging)assert.ok(!readFileSync('worker.js','utf8').includes("from './staging-fixtures.js'"),'Staging fixtures in production');
// Geheimen horen nooit in de repository (alleen naam-/patroonherkenning; waarden worden nooit getoond).
{const files=spawnSync('git',['ls-files'],{encoding:'utf8'}).stdout.split('\n').filter(f=>f&&!/\.(png|jpe?g|webp|pdf|ico|jar|keystore)$/i.test(f));
 const patterns=[/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----\s*[A-Za-z0-9+/]{40}/,/ghp_[A-Za-z0-9]{30,}/,/github_pat_[A-Za-z0-9_]{30,}/,/AKIA[0-9A-Z]{16}/,/xox[bp]-[0-9]{6,}/];
 const hits=files.filter(f=>{try{const t=readFileSync(f,'utf8');return patterns.some(p=>p.test(t));}catch{return false;}});
 assert.deepEqual(hits,[],'Mogelijk geheim in repository: '+hits.join(', '));}
// Versie: package.json, release.js en APP_VERSION horen bij elkaar (zie docs/VERSIEBEHEER.md).
{const pkg=JSON.parse(readFileSync('package.json','utf8'));const {CURRENT}=await import('../release.js');
 assert.equal(CURRENT.version,pkg.version,'release.js loopt niet gelijk met package.json');
 if(staging||config.vars?.APP_VERSION!==undefined)assert.equal(config.vars?.APP_VERSION,staging?pkg.version+'-staging':pkg.version,'APP_VERSION past niet bij package.json');}
// Migratieregistratie: unieke, oplopende nummers en herstelpunt-eis bij niet-omkeerbare migraties.
{const {validateRegistry}=await import('../migrations.js');assert.deepEqual(validateRegistry(),[],'Ongeldige migratieregistratie');}
for(const [command,args] of [['npm',['ci','--prefix','tests','--ignore-scripts','--no-audit','--no-fund']],['npm',['run','check']],['python3',['-m','unittest','discover','-s','tests','-p','test_d1*.py']],['npm',['audit','--omit=dev','--audit-level=low']]]){
 const result=spawnSync(command,args,{stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);
}
const sha=spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).stdout.trim()||process.env.WORKERS_CI_COMMIT_SHA||'onbekend';
// Bewijs per release: deze regel staat in het Workers Builds-log van de betreffende deployment.
console.log('RELEASE-BEWIJS '+JSON.stringify({worker:config.name,commit:sha,tijd:new Date().toISOString(),node:process.versions.node,controles:['node24','isolatie','geheimenscan','migratieregistratie','npm run check','d1-migratietests','npm audit']}));
console.log('Release gate passed: Node 24, isolation, secret scan, migration registry, application tests, database migrations, dependency audit.');
