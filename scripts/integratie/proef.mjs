// Lokale productie-integratieproef (P7.10). Voegt origin/staging samen met origin/main in een TIJDELIJKE
// lokale werkmap. Er wordt niets gepusht, niets gepubliceerd en main wordt niet gewijzigd.
// Daarna draaien alle controles op het samengevoegde resultaat.
//
// Gebruik (vanuit de repository, Node 24):
//   node scripts/integratie/proef.mjs [--browser] [--werkmap=/tmp/pb-integratie] [--bron=origin/staging]
//   --bron=HEAD toetst een nog niet samengevoegde stagingbranch vóór de PR.
//
// Werkwijze bij conflicten (zie docs/PRODUCTIEVOORBEREIDING.md):
//  - wrangler.jsonc: ALTIJD de main-versie (productie), aangevuld via productieconfig.mjs. Dit geldt ook als
//    git geen conflict meldt, want een stille samenvoeging kan stagingwaarden overnemen.
//  - Overige bestanden: de staging-versie. Main kreeg in het verleden overgezette versies van stagingfuncties.
//    Per conflict worden de regels van main getoond die niet letterlijk in staging staan, ter beoordeling.
import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const repo=new URL('../../',import.meta.url).pathname.replace(/\/$/,'');
const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const dir=arg('werkmap')||'/tmp/pb-integratie',browser=process.argv.includes('--browser'),bron=arg('bron')||'origin/staging';
const git=(args,cwd=repo,opts={})=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],...opts}).trim();
const step=(t)=>console.log('\n== '+t);
const report={gemeten:new Date().toISOString(),werkmap:dir,stappen:[]};
const record=(naam,ok,detail='')=>{report.stappen.push({naam,ok,detail});console.log((ok?'OK   ':'FOUT ')+naam+(detail?' – '+detail:''));};

step('Ophalen');
git(['fetch','-q','origin','main','staging']);
const mainSha=git(['rev-parse','origin/main']),stagingSha=git(['rev-parse',bron]);report.bron=bron;
report.main=mainSha;report.staging=stagingSha;
console.log('main '+mainSha.slice(0,7)+' · '+bron+' '+stagingSha.slice(0,7));

step('Tijdelijke werkmap (alleen lokaal)');
if(existsSync(dir)){try{git(['worktree','remove','--force',dir]);}catch{rmSync(dir,{recursive:true,force:true});git(['worktree','prune']);}}
const branch='lokaal/integratieproef-'+Date.now();
git(['worktree','add','-q','-b',branch,dir,'origin/main']);
// Vangnet: deze lokale branch kan niet worden gepusht.
git(['config','branch.'+branch+'.pushRemote','geen-push']);

step('Samenvoegen '+bron+' in main (lokaal)');
spawnSync('git',['merge','--no-ff','--no-commit',stagingSha],{cwd:dir,encoding:'utf8'});
const conflicts=git(['diff','--name-only','--diff-filter=U'],dir).split('\n').filter(Boolean);
report.conflicten=conflicts;
console.log('Conflicten: '+(conflicts.join(', ')||'geen'));
const stagingText=f=>{try{return git(['show',stagingSha+':'+f]);}catch{return '';}};
report.beoordeling=[];
for(const f of conflicts){
 if(f==='wrangler.jsonc')continue;
 const text=readFileSync(join(dir,f),'utf8'),st=stagingText(f);
 const hunks=[...text.matchAll(/<<<<<<< [^\n]*\n([\s\S]*?)=======\n[\s\S]*?>>>>>>> [^\n]*\n/g)];
 // Witruimte telt niet mee: een regel die in staging alleen anders is ingesprongen, is gelijk.
 const norm=x=>x.replace(/\s+/g,''),stn=norm(st);
 const missing=hunks.flatMap(h=>h[1].split('\n').filter(l=>l.trim()&&!stn.includes(norm(l))));
 report.beoordeling.push({bestand:f,blokken:hunks.length,mainRegelsNietInStaging:missing.map(l=>l.trim().slice(0,160))});
 git(['checkout','--theirs','--',f],dir);git(['add',f],dir);
}
// wrangler.jsonc: altijd de productieversie van main, daarna aanvullen.
git(['checkout','origin/main','--','wrangler.jsonc'],dir);
writeFileSync(join(dir,'.staging-wrangler.jsonc'),stagingText('wrangler.jsonc'));
const cfg=spawnSync(process.execPath,['scripts/integratie/productieconfig.mjs','wrangler.jsonc','.staging-wrangler.jsonc','--write'],{cwd:dir,encoding:'utf8'});
rmSync(join(dir,'.staging-wrangler.jsonc'));
record('Productieconfiguratie (main + nieuwe bindings, gescheiden van staging)',cfg.status===0,(cfg.stdout+cfg.stderr).trim());
git(['add','wrangler.jsonc'],dir);
const left=git(['diff','--name-only','--diff-filter=U'],dir);
record('Alle conflicten opgelost',!left,left);
git(['-c','user.name=integratieproef','-c','user.email=proef@invalid','commit','-q','-m','LOKALE integratieproef (niet pushen)'],dir);
report.resultaat=git(['rev-parse','HEAD'],dir);

step('Afhankelijkheden installeren (eigen kopie in de werkmap)');
// Geen symbolische koppelingen naar de eigen repository: release-check voert `npm ci` uit en zou die anders leegmaken.
for(const args of [['ci','--no-audit','--no-fund'],['ci','--prefix','tests','--ignore-scripts','--no-audit','--no-fund']]){const r=spawnSync('npm',args,{cwd:dir,encoding:'utf8'});record('npm '+args.slice(0,args.includes('--prefix')?3:1).join(' '),r.status===0,(r.stderr||'').trim().split('\n').at(-1)||'');}

const run=(naam,cmd,args,extra={})=>{const r=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',maxBuffer:64*1024*1024,env:{...process.env,...extra}});const out=(r.stdout||'')+(r.stderr||'');return {ok:r.status===0,out};};
step('Controles op het samengevoegde resultaat');
const syntax=run('syntax',process.execPath,['--check','worker.js']);record('node --check worker.js',syntax.ok);
const tests=run('tests','npm',['test']);
const pass=Number(/ℹ pass (\d+)/.exec(tests.out)?.[1]||0),fail=Number(/ℹ fail (\d+)/.exec(tests.out)?.[1]||0),skip=Number(/ℹ skipped (\d+)/.exec(tests.out)?.[1]||0);
record('Node-tests (100% vereist: niets mislukt of overgeslagen)',tests.ok&&fail===0&&skip===0&&pass>0,pass+' geslaagd, '+fail+' mislukt, '+skip+' overgeslagen');
if(fail)report.mislukt=[...tests.out.matchAll(/^not ok \d+ - (.*)$/gm)].map(m=>m[1]);
const d1=run('d1','python3',['-m','unittest','discover','-s','tests','-p','test_d1*.py']);record('D1-migratietest',d1.ok,d1.out.trim().split('\n').at(-1));
const rel=run('release',process.execPath,['scripts/release-check.mjs']);record('release-check',rel.ok,(rel.out.match(/RELEASE-BEWIJS[^\n]*/)||[rel.out.trim().split('\n').at(-1)])[0]);
const hb=run('handboeken',process.execPath,['scripts/handboeken/build.mjs','--check']);record('Handboeken compleet',hb.ok,hb.out.trim().split('\n').at(-1));
if(browser){const b=run('browser',process.execPath,['tests/qa-browser.mjs'],{NODE_PATH:join(dir,'tests/node_modules')});record('Browsersuite (alle menuschermen 390/1440)',b.ok&&/"errors": \[\]/.test(b.out),(b.out.match(/\{"screens".*\}/)||[''])[0]);}
report.geslaagd=report.stappen.every(s=>s.ok);
writeFileSync('/tmp/pb-integratie-rapport.json',JSON.stringify(report,null,1));
console.log('\nRapport: /tmp/pb-integratie-rapport.json · resultaat: '+(report.geslaagd?'ALLES GESLAAGD':'NIET GESLAAGD'));
console.log('Werkmap blijft staan voor inspectie. Opruimen: git worktree remove --force '+dir+' && git branch -D '+branch+' && git config --unset branch.'+branch+'.pushRemote');
process.exit(report.geslaagd?0:1);
