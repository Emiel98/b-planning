import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
// P7.8: geen functies die nergens worden gebruikt (in server, browsertemplate, scripts of tests).
// Een functie die bewust alleen bestaat voor terugval of historische gegevens hoort in ALLOWED, met reden.
const ALLOWED={};
const root=new URL('../',import.meta.url),read=f=>readFileSync(new URL(f,root),'utf8');
test('Iedere functie in de applicatiemodules wordt ergens gebruikt',()=>{
 const files=readdirSync(root).filter(f=>f.endsWith('.js')&&!/generated/.test(f));
 const texts=Object.fromEntries(files.map(f=>[f,read(f)]));
 const line=texts['worker.js'].split('\n').find(l=>l.startsWith('const PAGE_TEMPLATE')),page=JSON.parse(line.slice(line.indexOf('"'),line.lastIndexOf('"')+1));
 const scripts=['scripts','scripts/handboeken','scripts/qa','tests'].flatMap(d=>readdirSync(new URL(d+'/',root)).filter(f=>/\.(mjs|py)$/.test(f)).map(f=>read(d+'/'+f)));
 const all=[...Object.values(texts),page,...scripts].join('\n');
 const unused=[];
 const scan=(label,code)=>{for(const m of code.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g)){const n=m[1];if(ALLOWED[n])continue;if((all.match(new RegExp('\\b'+n.replace(/\$/g,'\\$')+'\\b','g'))||[]).length<=1)unused.push(label+': '+n);}};
 for(const [f,t] of Object.entries(texts))scan(f,f==='worker.js'?t.split('\n').filter(l=>!l.startsWith('const PAGE_TEMPLATE')).join('\n'):t);
 scan('browsertemplate',page);
 assert.deepEqual(unused,[]);
});
