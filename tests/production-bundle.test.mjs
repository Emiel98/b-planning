import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
test('Production entry bundles without staging fixture dependencies',async()=>{
 const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(!source.includes('staging-fixtures.js'));assert.ok(!source.includes('TEST_SEED'));
 // The staging entry may coexist in the repository; it must not enter the production bundle.
 const result=await build({entryPoints:[new URL('../worker.js',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',metafile:true});
 assert.ok(result.outputFiles.length);assert.ok(!Object.keys(result.metafile.inputs).some(x=>/fixtures|staging-worker|test-centre/.test(x)),'Testcentrum mag nooit in de productiebundel');
});


test('Branch-specific deployment configuration cannot point staging at production resources',()=>{
 const config=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
 const staging=config.name==='ploeg-b-planning-test';
 const production=config.name==='ploeg-b-planning';
 assert.ok(staging||production,'Unknown worker identity');
 if(process.env.GITHUB_EVENT_NAME==='push'){
  if(process.env.GITHUB_REF==='refs/heads/main')assert.ok(production,'Main must deploy the production entry');
  if(process.env.GITHUB_REF==='refs/heads/staging')assert.ok(staging,'Staging must deploy the isolated test entry');
 }
 assert.equal(config.main,staging?'staging-worker.js':'worker.js');
 assert.equal(config.keep_vars,!staging);
 assert.deepEqual(config.d1_databases,[{binding:'DB',database_name:staging?'ploeg-b-planning-test':'ploeg-b-planning',database_id:staging?'e7c1ea96-dd27-496d-998b-49c35bb603b4':'e1eca765-a74e-4e3e-927e-587880cae2a7'}]);
 const expected=staging?{STAGING_BACKUPS:'ploeg-b-backups-test',STAGING_DOCUMENTS:'ploeg-b-documents-test'}:{BACKUPS:'ploeg-b-backups',DOCUMENTS:'ploeg-b-documents'};
 assert.equal(config.r2_buckets.length,Object.keys(expected).length);
 assert.deepEqual(Object.fromEntries(config.r2_buckets.map(b=>[b.binding,b.bucket_name])),expected);
 assert.equal(config.preview_urls,false);assert.equal(config.workers_dev,true);
 assert.deepEqual(config.triggers.crons,['0 2 * * *','*/5 * * * *']);
 if(staging){
  assert.equal(config.vars.STAGING_MODE,'isolated');
  assert.equal(config.vars.TEST_DATABASE_ID,config.d1_databases[0].database_id);
  assert.ok(!config.services?.length,'Staging must not reach production service bindings');
 }else{
  assert.ok(!Object.hasOwn(config.vars||{},'STAGING_MODE'));
  assert.ok(!Object.hasOwn(config.vars||{},'TEST_DATABASE_ID'));
  assert.ok(config.services?.some(b=>b.binding==='STAGING_HEALTH'&&b.service==='ploeg-b-planning-test'),'Production must retain the staging health service binding');
  assert.ok(config.compatibility_flags?.includes('global_fetch_strictly_public'),'Production fetch policy must be retained');
 }
});
