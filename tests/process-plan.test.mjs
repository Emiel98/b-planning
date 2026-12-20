import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateProcess,normalizeConfig,configIssues,ploegBTemplate,factorBetween,usage,emptyConfig} from '../process-plan.js';
// Clearly fictitious test values. They are not Ploeg B production data.
const fixture=()=>normalizeConfig({
 units:[{id:'kg',name:'kg',kind:'massa'},{id:'bb',name:'BB',kind:'aantal'},{id:'m3',name:'m³',kind:'volume'},{id:'l',name:'Fictief vloeibaar (L)',kind:'volume'}],
 conversions:[{id:'c1',from:'bb',to:'kg',factor:650}],
 steps:[
  {id:'a',name:'Autoclaven',task:'Autoclaven',mode:'batch',inUnit:'kg',outUnit:'l',laborPerBatch:0.5},
  {id:'b',name:'Centrifuges',task:'Centrifuges',mode:'continu',inUnit:'l',outUnit:'bb',ratePerHour:0.7,inPerOut:100,laborPerHour:0.25},
  {id:'c',name:'Mengtanks',task:'Mengtanks',mode:'batch',inUnit:'bb',outUnit:'m3',batchIn:7,batchOut:2.5,batchHours:1,laborPerBatch:0.5},
  {id:'d',name:'Jackering',task:'Jackering',mode:'personeel',inUnit:'m3',outUnit:'m3',ratePerHour:5,inPerOut:1}
 ],
 installations:[
  {id:'ag',name:'Autoclaaf groot',stepId:'a',batchIn:1000,batchOut:800,batchHours:2},{id:'ak',name:'Autoclaaf klein',stepId:'a',batchIn:500,batchOut:400,batchHours:2},
  ...[1,2,3,4].map(n=>({id:'c'+n,name:'Centrifuge '+n,stepId:'b'})),...['A','C','E'].map(x=>({id:'m'+x,name:'Mengtank '+x,stepId:'c'}))
 ],
 routes:[{id:'r1',name:'Via mengtanks',steps:[{stepId:'a'},{stepId:'b'},{stepId:'c'},{stepId:'d',optional:true}]},{id:'r2',name:'Direct',steps:[{stepId:'a'},{stepId:'b'},{stepId:'d'}]}],
 products:[{id:'p',name:'Fictief product',routes:['r1','r2']}]
});
const tasks=['Autoclaven','Centrifuges','Mengtanks','Jackering'];
const order=(extra={})=>[{productId:'p',routeId:'r1',quantity:5,unit:'m3',...extra}];
const day='2026-11-10';
test('calculates backwards through the chain with batches, rates, conversions and labour per task',()=>{
 const r=calculateProcess(fixture(),order(),8,day,tasks);
 assert.equal(r.canApply,true,JSON.stringify(r.issues));
 const [a,b,c,d]=r.orders[0].steps;
 assert.deepEqual([d.produce,d.input,d.laborHours],[5,5,1]);
 assert.deepEqual([c.batches,c.input,c.laborHours,c.duration],[2,14,1,1],'two batches on two tanks side by side');
 assert.deepEqual([b.machineHours,b.input,b.laborHours,b.duration],[20,1400,5,5]);
 assert.deepEqual([a.batches,a.input,a.laborHours],[3,2500,1.5]);
 assert.deepEqual(a.installations,[{name:'Autoclaaf groot',batches:2,hours:4},{name:'Autoclaaf klein',batches:1,hours:2}]);
 assert.deepEqual(r.needs,{Jackering:1,Mengtanks:1,Centrifuges:5,Autoclaven:1.5});
 assert.equal(r.orders[0].leadTime,10);assert.ok(r.warnings.some(w=>w.includes('doorlooptijd 10 uur')));
 assert.equal(r.bottleneck,'Centrifuges');
 assert.equal(r.capacity.find(x=>x.step==='Centrifuges').utilization,62.5);
});
test('parallel steps overlap, optional steps can be skipped, stock and loss change the demand',()=>{
 const cfg=fixture();cfg.routes[0].steps[1].timing='parallel';
 const r=calculateProcess(cfg,order(),8,day,tasks);assert.equal(r.orders[0].leadTime,8);assert.ok(!r.warnings.some(w=>w.includes('minimale doorlooptijd')));
 const skipped=calculateProcess(fixture(),order({skip:['d']}),8,day,tasks);
 assert.equal(skipped.needs.Jackering,undefined);assert.equal(skipped.orders[0].steps.length,3);
 assert.throws(()=>calculateProcess(fixture(),order({skip:['c']}),8,day,tasks),/optionele/);
 const stock=calculateProcess(fixture(),order({stock:{c:2.5}}),8,day,tasks);assert.equal(stock.orders[0].steps[2].batches,1);
 const lossy=fixture();lossy.steps[2].lossPercent=20;assert.equal(calculateProcess(lossy,order(),8,day,tasks).orders[0].steps[2].batches,3);
});
test('missing values, conversions, installations and tasks block applying with a clear message',()=>{
 const cfg=fixture();cfg.steps[1].laborPerHour=null;
 let r=calculateProcess(cfg,order(),8,day,tasks);assert.equal(r.canApply,false);assert.ok(r.issues.some(x=>x.includes('Centrifuges: personeelsuren per machine-uur ontbreekt')));
 r=calculateProcess(fixture(),[{productId:'p',routeId:'r2',quantity:5,unit:'m3'}],8,day,tasks);
 assert.equal(r.canApply,false);assert.ok(r.issues.some(x=>x.includes('omzetting van m³ naar BB ontbreekt')||x.includes('omzetting van BB naar m³ ontbreekt')),r.issues.join());
 const down=fixture();for(const i of down.installations.filter(i=>i.stepId==='c'))i.outage={reason:'Fictieve storing',until:'2026-11-09'};
 assert.equal(calculateProcess(down,order(),8,day,tasks).canApply,true,'outage ended the day before');
 for(const i of down.installations.filter(i=>i.stepId==='c'))i.outage={reason:'Fictieve storing',until:null};
 r=calculateProcess(down,order(),8,day,tasks);assert.equal(r.canApply,false);assert.ok(r.issues.some(x=>x.includes('geen beschikbare installatie')));
 assert.ok(calculateProcess(fixture(),order(),8,day,['Autoclaven']).issues.some(x=>x.includes('bestaat niet in Werkzaamheden beheren')));
 assert.ok(configIssues(cfg,tasks).some(x=>x.includes('Centrifuges')));
 const over=calculateProcess(fixture(),order({quantity:500}),8,day,tasks);assert.ok(over.warnings.some(w=>w.includes('passen niet binnen de dienst')));
});
test('conversions work both ways and through one intermediate unit',()=>{
 const cfg=fixture();cfg.conversions.push({id:'c2',from:'kg',to:'l',factor:2});
 assert.equal(factorBetween(cfg,'bb','kg'),650);assert.equal(factorBetween(cfg,'kg','bb'),1/650);assert.equal(factorBetween(cfg,'bb','l'),1300);assert.equal(factorBetween(cfg,'m3','kg'),null);
});
test('the start template holds only the values the ploeg supplied and flags everything unknown',()=>{
 const t=normalizeConfig(ploegBTemplate());
 assert.equal(t.conversions[0].factor,650);
 const c=t.steps.find(s=>s.name==='Centrifuges'),m=t.steps.find(s=>s.name==='Mengtanks'),a=t.steps.find(s=>s.name==='Autoclaven');
 assert.equal(c.ratePerHour,0.7);assert.deepEqual([m.batchIn,m.batchOut],[7,2.5]);
 for(const k of ['batchIn','batchOut','batchHours','laborPerBatch','lossPercent'])assert.equal(a[k],null,k);
 assert.equal(c.inPerOut,null);assert.equal(c.laborPerHour,null);assert.equal(m.batchHours,null);
 assert.equal(t.installations.filter(i=>i.stepId===a.id).length,3);assert.equal(t.installations.find(i=>i.name==='Autoclaaf klein 2').outage.reason,'Buiten werking');
 assert.equal(t.installations.filter(i=>i.stepId===c.id).length,4);assert.deepEqual(t.installations.filter(i=>i.stepId===m.id).map(i=>i.name),['Mengtank A','Mengtank C','Mengtank E']);
 const issues=configIssues(t,['Autoclaven','Centrifuges','Mengtanks','Jackering']).join('\n');
 for(const x of ['Autoclaven: invoereenheid','Centrifuges: invoereenheid','Mengtanks: batchduur','Jackering \\(na mengtanks\\): werkwijze','Jackering \\(direct\\): werkwijze'])assert.match(issues,new RegExp(x));
 assert.deepEqual([...new Set(t.steps.filter(s=>s.name.startsWith('Jackering')).map(s=>s.task))],['Jackering']);
 assert.equal(t.products.length,0);
});
test('validation keeps references intact',()=>{
 const cfg=fixture();
 assert.deepEqual(usage(cfg,'step','c'),['route Via mengtanks','installatie Mengtank A','installatie Mengtank C','installatie Mengtank E']);
 assert.deepEqual(usage(cfg,'route','r2'),['product Fictief product']);
 assert.ok(usage(cfg,'unit','bb').length>0);
 assert.throws(()=>normalizeConfig({...emptyConfig(),steps:[{id:'x',name:'X',mode:'raar'}]}),/werkwijze/);
 assert.throws(()=>normalizeConfig({...fixture(),steps:[...fixture().steps,{id:'z',name:'Autoclaven'}]}),/bestaat al/);
 assert.throws(()=>normalizeConfig({...emptyConfig(),units:[{id:'a',name:'A',kind:'massa'}],steps:[{id:'s',name:'S',lossPercent:150}]}),/geldig getal/);
});
test('every process right is registered in the server rights catalogue with the same defaults',async()=>{
 const {PROCESS_RIGHTS}=await import('../process-plan.js');
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 for(const [key,label,roles] of PROCESS_RIGHTS)assert.ok(source.includes(" ['"+key+"','"+label+"',"+JSON.stringify(roles).replace(/"/g,"'")+"]"),key);
});
