import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
test('Every literal server permission has a registered catalogue entry',()=>{
 const catalogue=source.slice(source.indexOf('const PB_RIGHTS='),source.indexOf('function pbNormalizeStaffRole'));
 const documents=readFileSync(new URL('../document-centre.js',import.meta.url),'utf8');
 const registered=new Set([...catalogue.matchAll(/\[\s*['"]([a-z_]+\.[a-z_]+)['"]/g),...documents.matchAll(/\[\s*['"]([a-z_]+\.[a-z_]+)['"]/g)].map(m=>m[1]));
 const used=new Set([...source.matchAll(/\bpermit\(['"]([a-z_]+\.[a-z_]+)['"]\)/g)].map(m=>m[1]));
 assert.ok(used.size>20,'Server permission scan must not be empty');
 assert.deepEqual([...used].filter(k=>!registered.has(k)).sort(),[]);
});
test('Planning and work management rights remain registered',()=>{
 const catalogue=source.slice(source.indexOf('const PB_RIGHTS='),source.indexOf('function pbNormalizeStaffRole'));
 for(const key of ['planning.intelligent','planning.prognose','planning.procesuren','planning.toepassen','werkzaamheden.beheren','werkzaamheden.bekijken','werkzaamheden.kwalificaties','werkzaamheden.hernoemen','operators.minimum','operators.minimum_bekijken'])assert.ok(catalogue.includes('"'+key+'"')||catalogue.includes("'"+key+"'"),key);
});
