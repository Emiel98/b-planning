import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const guide=name=>new URL('../docs/'+name+'.md',import.meta.url);
const documents=['GEBRUIK','PLANNING','BEHEER','ACCEPTATIE'];
test('acceptance guides refer to existing sources and only to the staging site',()=>{
 for(const name of documents){
  const file=guide(name);
  for(const [,href] of readFileSync(file,'utf8').matchAll(/\]\(([^)]+)\)/g)){
   const url=new URL(href,file);
   if(url.protocol==='file:')assert.ok(existsSync(url),href);
   else assert.equal(url.origin,'https://ploeg-b-planning-test.planningb.workers.dev');
  }
 }
});
test('planning guide permission keys are registered in the Worker catalogue',()=>{
 const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 const catalogue=source.slice(source.indexOf('const PB_RIGHTS='),source.indexOf('function pbNormalizeStaffRole'));
 const keys=readFileSync(guide('PLANNING'),'utf8').match(/\b[a-z_]+\.[a-z_]+\b/g);
 assert.ok(keys.length>20);
 for(const key of keys)assert.ok(catalogue.includes("'"+key+"'")||catalogue.includes('"'+key+'"'),key);
});
