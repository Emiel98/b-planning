import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const page=JSON.parse(source.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice(22).replace(/;$/,''));
const start=page.indexOf('const pbSyncIdleAfter='),code=page.slice(start,page.indexOf('\n',page.indexOf('function pbSyncIdleSkip(',start)));
test('an idle open screen checks once a minute, an active one every poll, the menu always',()=>{
 const t0=1e12,c=vm.createContext({Date:{now:()=>t0},pbLastInteraction:0});
 vm.runInContext(code.replace('const pbSyncIdleAfter','var pbSyncIdleAfter').replace('let pbSyncLastRun','var pbSyncLastRun'),c);
 const skip=(now,menu=false)=>vm.runInContext('pbSyncIdleSkip('+menu+','+now+')',c);
 assert.equal(skip(t0+60000),false,'recently loaded');
 c.pbSyncLastRun=t0+400000;
 assert.equal(skip(t0+410000),true,'idle and checked 10 s ago');
 assert.equal(skip(t0+461000),false,'idle but last check over a minute ago');
 assert.equal(skip(t0+410000,true),false,'open menu still checks rights');
 c.pbLastInteraction=t0+405000;
 assert.equal(skip(t0+410000),false,'interaction restores the normal interval');
});
test('the idle check runs before a request and records the time of each request',()=>{
 const i=page.indexOf('async function pbSyncNow(');const body=page.slice(i,page.indexOf('\n}',i));
 assert.ok(body.indexOf('pbSyncIdleSkip(menuCheck)')<body.indexOf("api('/api/bootstrap'"));
 assert.match(body,/pbSyncLastRun=Date\.now\(\);pbSyncRunning=true;/);
});
