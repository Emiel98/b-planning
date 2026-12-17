// Productieconfiguratie voor de samenvoeging staging → main (P7.10).
// wrangler.jsonc verschilt bewust per branch. Bij de samenvoeging blijft de main-versie (productie) leidend;
// alleen de nieuwe bindings die de code nodig heeft (assets HANDBOOKS, version_metadata) en de versie komen erbij.
// Neem NOOIT de staging-versie over: die wijst naar staging-worker.js, de test-D1 en de test-buckets.
// Gebruik: node scripts/integratie/productieconfig.mjs <wrangler.jsonc van main> <wrangler.jsonc van staging> [--write]
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../../',import.meta.url);
const json=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\s*\/\/.*$/gm,''));
const STAGING_ONLY_VARS=['STAGING_MODE','TEST_DATABASE_ID'];

// Nieuwe productieconfiguratie: main-config + bindings uit de staging-config die de code vereist.
export function productionConfig(main,staging,version){
 const out=structuredClone(main);
 out.vars={...(out.vars||{}),APP_VERSION:version};
 for(const key of ['assets','version_metadata'])if(staging[key])out[key]=structuredClone(staging[key]);
 return out;
}

// Controleert een productieconfiguratie; geeft een lijst met problemen (leeg = in orde).
export function verifyProductionConfig(cfg,staging,version){
 const p=[];const ok=(c,m)=>{if(!c)p.push(m);};
 ok(cfg.name==='ploeg-b-planning','naam moet ploeg-b-planning zijn');
 ok(cfg.main==='worker.js','ingang moet worker.js zijn (niet staging-worker.js)');
 ok(cfg.keep_vars===true,'keep_vars moet true blijven (variabelen in het dashboard behouden)');
 const db=cfg.d1_databases||[];ok(db.length===1&&db[0].binding==='DB'&&db[0].database_name==='ploeg-b-planning','precies één D1 DB = ploeg-b-planning');
 ok(!db.some(d=>staging.d1_databases.some(s=>s.database_id===d.database_id)),'productie mag nooit naar de test-D1 wijzen');
 const r2=Object.fromEntries((cfg.r2_buckets||[]).map(b=>[b.binding,b.bucket_name]));
 ok(r2.BACKUPS==='ploeg-b-backups'&&r2.DOCUMENTS==='ploeg-b-documents'&&Object.keys(r2).length===2,'R2: alleen BACKUPS en DOCUMENTS van productie');
 ok(!Object.values(r2).some(n=>/-test$/.test(n)),'geen test-buckets in productie');
 for(const v of STAGING_ONLY_VARS)ok(!Object.hasOwn(cfg.vars||{},v),'stagingvariabele '+v+' hoort niet in productie');
 ok(cfg.vars?.APP_VERSION===version,'APP_VERSION moet '+version+' zijn');
 ok(cfg.services?.some(s=>s.binding==='STAGING_HEALTH'&&s.service==='ploeg-b-planning-test'),'service STAGING_HEALTH behouden');
 ok(cfg.compatibility_flags?.includes('global_fetch_strictly_public'),'compatibility_flags global_fetch_strictly_public behouden');
 ok(JSON.stringify(cfg.assets)===JSON.stringify(staging.assets),'assets (handboeken) gelijk aan staging');
 ok(JSON.stringify(cfg.version_metadata)===JSON.stringify(staging.version_metadata),'version_metadata gelijk aan staging');
 ok(JSON.stringify(cfg.triggers)===JSON.stringify(staging.triggers),'cron gelijk aan staging');
 ok(cfg.compatibility_date===staging.compatibility_date,'compatibility_date gelijk aan staging');
 ok(cfg.workers_dev===true&&cfg.preview_urls===false,'workers_dev true, preview_urls false');
 return p;
}

if(import.meta.url===`file://${process.argv[1]}`){
 const [file,stagingFile]=process.argv.slice(2).filter(a=>!a.startsWith('--'));
 if(!file||!stagingFile){console.error('Gebruik: productieconfig.mjs <wrangler.jsonc van main> <wrangler.jsonc van staging> [--write]');process.exit(2);}
 const staging=json(stagingFile),version=json(new URL('package.json',root)).version;
 const cfg=productionConfig(json(file),staging,version),problems=verifyProductionConfig(cfg,staging,version);
 if(problems.length){console.error('PROBLEMEN:\n- '+problems.join('\n- '));process.exit(1);}
 if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(cfg,null,2)+'\n');
 console.log('Productieconfiguratie in orde (versie '+version+')'+(process.argv.includes('--write')?'; geschreven naar '+file:''));
}
