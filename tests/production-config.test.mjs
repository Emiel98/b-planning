import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productionConfig,verifyProductionConfig} from '../scripts/integratie/productieconfig.mjs';
// P7.10: de samenvoeging naar main houdt de productieconfiguratie gescheiden van staging.
// tests/fixtures/wrangler.main.jsonc is een kopie van wrangler.jsonc op main (alleen bindingnamen en ID's,
// geen geheimen). Vernieuw met: git show origin/main:wrangler.jsonc > tests/fixtures/wrangler.main.jsonc
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8').replace(/^\s*\/\/.*$/gm,''));
const main=read('./fixtures/wrangler.main.jsonc'),current=read('../wrangler.jsonc'),version=read('../package.json').version;
const staging=current.name==='ploeg-b-planning-test'?current:null;

test('Productieconfiguratie na samenvoeging: main-instellingen plus alleen de nieuwe bindings',{skip:!staging&&'alleen op staging'},()=>{
 const cfg=productionConfig(main,staging,version);
 assert.deepEqual(verifyProductionConfig(cfg,staging,version),[]);
 assert.equal(cfg.main,'worker.js');
 assert.deepEqual(cfg.d1_databases,main.d1_databases,'productie-D1 ongewijzigd');
 assert.deepEqual(cfg.r2_buckets,main.r2_buckets,'productie-R2 ongewijzigd');
 assert.deepEqual(cfg.services,main.services);
 for(const k of Object.keys(main))if(!['vars'].includes(k))assert.deepEqual(cfg[k],main[k],'productie-instelling '+k+' ongewijzigd');
 assert.equal(main.vars.APP_VERSION===version,false,'fixture is de huidige main (oudere versie)');
});

test('De staging-configuratie wordt nooit als productieconfiguratie geaccepteerd',{skip:!staging&&'alleen op staging'},()=>{
 const problems=verifyProductionConfig(staging,staging,version);
 for(const m of ['ingang moet worker.js','productie mag nooit naar de test-D1','geen test-buckets','stagingvariabele STAGING_MODE'])assert.ok(problems.some(p=>p.startsWith(m)),'verwacht probleem: '+m);
});

test('Voorbeeldconfiguratie dekt ook alle productie-instellingen',()=>{
 const example=read('../wrangler.example.jsonc');
 for(const k of Object.keys(main))assert.ok(k in example,'ontbreekt in wrangler.example.jsonc: '+k);
 for(const k of Object.keys(main.vars||{}))assert.ok(k in example.vars,'variabele ontbreekt in voorbeeld: '+k);
});
