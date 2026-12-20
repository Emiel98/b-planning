#!/usr/bin/env node
// Opent gegevens in het productieformaat met de staging-code (aanleiding: staging-referentie e1c335d0).
// 1. Maakt een tijdelijke werkmap van origin/main (alleen lokaal, niets wordt gepusht).
// 2. Laat de eigen testsuite van main databases vullen met fictieve gegevens, zoals de productiecode ze opslaat.
// 3. Opent iedere database met de code van deze werkmap via compat-crawl.mjs en laadt alle GET-routes.
// Gebruik: node scripts/integratie/compat-oude-data.mjs [--houd]   (--houd laat de werkmap en databases staan)
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const repo=fileURLToPath(new URL('../..',import.meta.url)).replace(/\/$/,''),keep=process.argv.includes('--houd');
const dir='/tmp/pb-compat-main',dbs='/tmp/pb-compat-db',report='/tmp/pb-compat-rapport.json';
const run=(cmd,args,cwd,ok=false)=>{try{return execFileSync(cmd,args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:1<<28});}catch(e){if(ok)return e.stdout||'';throw e;}};
run('git',['fetch','-q','origin','main'],repo);
if(existsSync(dir)){run('git',['worktree','remove','--force',dir],repo,true);rmSync(dir,{recursive:true,force:true});run('git',['worktree','prune'],repo);}
run('git',['worktree','add','-q','--detach',dir,'origin/main'],repo);
const main=run('git',['rev-parse','--short','HEAD'],dir).trim();
rmSync(dbs,{recursive:true,force:true});mkdirSync(dbs,{recursive:true});
const helper=dir+'/tests/helpers/app.mjs',src=readFileSync(helper,'utf8');
const patched=src.replace("this.sqlite=new DatabaseSync(':memory:');","this.sqlite=new DatabaseSync("+JSON.stringify(dbs+'/')+"+(process.argv[1]||'x').split('/').pop().replace(/\\W/g,'_')+'-'+randomUUID().slice(0,8)+'.db');");
if(patched===src)throw new Error('Testhulp van main heeft een onbekende vorm; pas compat-oude-data.mjs aan.');
writeFileSync(helper,patched);
run('npm',['ci','--silent'],dir);run('npm',['ci','--prefix','tests','--ignore-scripts','--silent'],dir);
const tests=readdirSync(dir+'/tests').filter(f=>f.endsWith('.test.mjs')).map(f=>'tests/'+f);
const out=run(process.execPath,['--test',...tests],dir,true),summary=Object.fromEntries([...out.matchAll(/^ℹ (tests|pass|fail) (\d+)/gm)].map(m=>[m[1],Number(m[2])]));
console.log('main '+main+': testsuite '+JSON.stringify(summary)+', databases '+readdirSync(dbs).filter(f=>f.endsWith('.db')).length);
console.log(run(process.execPath,[repo+'/scripts/integratie/compat-crawl.mjs',repo,dbs,report],repo).trim());
const r=JSON.parse(readFileSync(report,'utf8'));r.main=main;r.mainTests=summary;writeFileSync(report,JSON.stringify(r,null,1));
for(const f of r.failures)console.log('FOUT',f.file,f.variant||'',f.route,f.status||f.error);
if(!keep){run('git',['worktree','remove','--force',dir],repo,true);rmSync(dbs,{recursive:true,force:true});}
console.log('Rapport: '+report);
