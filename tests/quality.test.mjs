// Automatische kwaliteitsbewaking (P7.23 M) met meetbare, realistische grenzen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import vm from 'node:vm';
import {build} from 'esbuild';
import {scanRoutes} from '../scripts/api-doc.mjs';

const root=new URL('../',import.meta.url);
const source=readFileSync(new URL('worker.js',root),'utf8');
const page=JSON.parse(source.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice(22).replace(/;$/,''));
const pick=start=>{const i=page.indexOf(start);assert.ok(i>=0,start);return page.slice(i,page.indexOf('\n',i));};
const serverLine=start=>source.split('\n').find(x=>x.startsWith(start));

function clientMenu(){
 const gs=page.indexOf('const pbNavGroups=['),ge=page.indexOf('];',gs)+2;
 const code=[pick('const PB_MANAGEMENT_PATHS='),pick('const nav='),pick('const PB_NAV_PARENT='),page.slice(gs,ge)].join('\n')+'\n({nav,pbNavGroups,PB_MANAGEMENT_PATHS,PB_NAV_PARENT});';
 return JSON.parse(JSON.stringify(vm.runInNewContext(code,{icon:()=>''})));
}
function serverMenu(){return JSON.parse(JSON.stringify(vm.runInNewContext(serverLine('const PB_MENU_GROUPS=')+'\n'+serverLine('const PB_MENU_LABELS=')+'\n({PB_MENU_GROUPS,PB_MENU_LABELS});')));}

test('menu: geen ongeldige verwijzingen, browser en server gelijk, ieder onderdeel precies één keer',()=>{
 const c=clientMenu(),s=serverMenu(),navKeys=new Set(c.nav.map(n=>n[0]));
 const clientGroups=c.pbNavGroups.map(g=>[g[0],g[3]]),serverGroups=s.PB_MENU_GROUPS.map(g=>[g[0],g[2]]);
 assert.deepEqual(clientGroups,serverGroups,'pbNavGroups (browser) en PB_MENU_GROUPS (server) lopen uiteen');
 const all=clientGroups.flatMap(g=>g[1]);
 assert.equal(new Set(all).size,all.length,'dubbel menuonderdeel');
 for(const k of all){assert.ok(navKeys.has(k),'menuonderdeel zonder scherm: '+k);assert.ok(s.PB_MENU_LABELS[k],'geen label voor menuvolgorde: '+k);}
 for(const k of navKeys)if(!['supervisor-dashboard','dienst'].includes(k))assert.ok(all.includes(k),'scherm niet in het menu: '+k);
 const routes=new Set([...scanRoutes('worker.js'),...scanRoutes('staging-worker.js')].map(r=>r.path));
 for(const [k,path] of Object.entries(c.PB_MANAGEMENT_PATHS))assert.ok(routes.has(path.split('?')[0]),'beheerpad zonder route: '+k+' → '+path);
 for(const [k,parent] of Object.entries(c.PB_NAV_PARENT)){assert.ok(navKeys.has(k)&&navKeys.has(parent),'PB_NAV_PARENT verwijst naar onbekend scherm: '+k);assert.notEqual(k,parent);}
});

test('definitieve menustructuur Beheer & beveiliging (P7 §3)',()=>{
 const c=clientMenu(),beheer=c.pbNavGroups.find(g=>g[0]==='beheer')[3],label=new Map(c.nav.map(n=>[n[0],n[1]]));
 const visible=beheer.filter(k=>!c.PB_NAV_PARENT[k]);
 assert.deepEqual(visible.slice(0,11).map(k=>label.get(k)),['Beheerdersdashboard','Applicatie-instellingen','Medewerkersaccounts','Rollen & rechten','Gekoppelde apparaten','Beveiliging','Back-up & herstel','Systeemstatus','Wijzigingslogboek','Testcentrum','Meldingen']);
});

test('geen onnodig grote bestanden in de repository',()=>{
 const files=execFileSync('git',['ls-files'],{cwd:root,encoding:'utf8'}).split('\n').filter(Boolean);
 // worker.js bevat de volledige browserapp; grens met ruim 20% marge boven de huidige omvang (1,26 MB).
 // Handboek-PDF's bevatten schermafdrukken (maximaal 6 MB per handboek); schermafdrukken zelf maximaal 500 kB.
 const limits={'worker.js':1600000},big=[];
 for(const f of files){let size;try{size=statSync(new URL(f,root)).size;}catch{continue;}const limit=limits[f]??(/^handboeken\/dist\/[a-z-]+\.pdf$/.test(f)?6000000:/^handboeken\/dist\/img\//.test(f)?500000:1000000);if(size>limit)big.push(f+' ('+size+' bytes > '+limit+')');}
 assert.deepEqual(big,[],'Splits het bestand op of leg een bewuste uitzondering vast.');
});

test('Worker-bundels blijven ruim onder de Cloudflare-limiet (3 MB gecomprimeerd)',async()=>{
 for(const entry of ['worker.js','staging-worker.js']){
  const out=await build({entryPoints:[new URL(entry,root).pathname],bundle:true,format:'esm',platform:'browser',target:'es2022',write:false,minify:false,logLevel:'silent',conditions:['worker','browser']});
  const gz=gzipSync(out.outputFiles[0].contents).length;
  assert.ok(gz<2500000,entry+': '+gz+' bytes gzip');
 }
});

test('voorbeeldconfiguratie dekt dezelfde instellingen als de echte configuratie',()=>{
 const real=JSON.parse(readFileSync(new URL('wrangler.jsonc',root),'utf8'));
 const example=JSON.parse(readFileSync(new URL('wrangler.example.jsonc',root),'utf8').replace(/^\s*\/\/.*$/gm,''));
 for(const k of Object.keys(real))assert.ok(k in example,'ontbreekt in wrangler.example.jsonc: '+k);
 for(const k of Object.keys(real.vars||{}))assert.ok(k in example.vars,'variabele ontbreekt in voorbeeld: '+k);
 assert.ok(!/[0-9a-f]{32}/.test(JSON.stringify(example)),'voorbeeld bevat een echt account-id');
});
