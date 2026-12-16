import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateProcess,normalizeConfig,configIssues,configConflicts,routeStatus,routeGraph,wizard,stepExample,ploegBTemplate} from '../process-plan.js';
// Fictieve waarden, geen Ploeg B-productiegegevens.
const base=()=>({
 units:[{id:'kg',name:'kg',kind:'massa'},{id:'l',name:'L',kind:'volume'},{id:'m3',name:'m³',kind:'volume'}],
 conversions:[{id:'c1',from:'m3',to:'l',factor:1000}],
 steps:[
  {id:'a',name:'Bron A',task:'A',mode:'batch',inUnit:'kg',outUnit:'l',batchIn:100,batchOut:200,batchHours:2,laborPerBatch:1},
  {id:'b',name:'Bron B',task:'B',mode:'continu',inUnit:'kg',outUnit:'l',ratePerHour:100,inPerOut:0.5,laborPerHour:1,laborBasis:'stap'},
  {id:'m',name:'Menger',task:'M',mode:'batch',inUnit:'l',outUnit:'m3',batchIn:1000,batchOut:1,batchHours:1,laborPerBatch:0.5},
  {id:'x',name:'Gedeeld',task:'X',mode:'batch',inUnit:'kg',outUnit:'l',batchIn:10,batchOut:100,batchHours:3,laborPerBatch:1}
 ],
 installations:[{id:'ia',name:'Ketel A',stepId:'a'},{id:'ib1',name:'Lijn B1',stepId:'b'},{id:'ib2',name:'Lijn B2',stepId:'b'},{id:'im',name:'Menger 1',stepId:'m'},{id:'ix',name:'Gedeelde ketel',stepId:'x'}],
 routes:[
  {id:'merge',name:'Samenkomend',steps:[{stepId:'a',after:[]},{stepId:'b',after:[]},{stepId:'m',after:['a','b'],shares:{a:40,b:60}}]},
  {id:'shared',name:'Gedeeld',steps:[{stepId:'x'}]}
 ],
 products:[{id:'p',name:'Fictief mengsel',routes:['merge']},{id:'q',name:'Fictief gedeeld',routes:['shared']}]
});
const day='2026-11-10',tasks=['A','B','M','X'];

test('samenkomende invoerstromen verdelen de invoer volgens de aandelen en tellen grondstoffen op',()=>{
 const cfg=normalizeConfig(base());
 const r=calculateProcess(cfg,[{productId:'p',routeId:'merge',quantity:2,unit:'m3'}],8,day,tasks);
 assert.equal(r.canApply,true,r.issues.join());
 const by=Object.fromEntries(r.orders[0].steps.map(s=>[s.stepId,s]));
 assert.equal(by.m.batches,2);assert.equal(by.m.input,2000);
 assert.equal(by.a.requiredOut,800,'40% van 2000 L');assert.equal(by.b.requiredOut,1200,'60% van 2000 L');
 assert.equal(by.a.batches,4);assert.equal(by.b.machineHours,12);assert.equal(by.b.duration,6);
 assert.equal(by.b.laborHours,6,'per stapuur: niet dubbel tellen voor twee gelijktijdige lijnen');
 assert.deepEqual(r.rawMaterials.map(x=>[x.step,x.quantity]).sort(),[['Bron A',400],['Bron B',600]]);
 assert.ok(by.m.calc.some(l=>l.includes('Invoerstroom uit Bron A: 40%')));
 assert.equal(r.orders[0].leadTime,10,'menger start als beide takken klaar zijn (A 8 u, B 6 u) + 2 batches');
});
test('kringlopen, meerdere eindstappen, onjuiste aandelen en vreemde voorgangers worden geweigerd',()=>{
 const b=base();
 assert.throws(()=>normalizeConfig({...b,routes:[{id:'r',name:'Kring',steps:[{stepId:'a',after:['m']},{stepId:'m',after:['a']}]}],products:[]}),/Kringloop/);
 assert.throws(()=>normalizeConfig({...b,routes:[{id:'r',name:'Twee einden',steps:[{stepId:'a',after:[]},{stepId:'b',after:[]}]}],products:[]}),/precies één eindstap/);
 assert.throws(()=>normalizeConfig({...b,routes:[{id:'r',name:'Aandeel',steps:[{stepId:'a',after:[]},{stepId:'b',after:[]},{stepId:'m',after:['a','b'],shares:{a:40,b:50}}]}],products:[]}),/100%/);
 assert.throws(()=>normalizeConfig({...b,routes:[{id:'r',name:'Vreemd',steps:[{stepId:'m',after:['x']}]}],products:[]}),/hoort niet bij deze route/);
 const noShares=normalizeConfig({...b,routes:[{id:'r',name:'Zonder verdeling',steps:[{stepId:'a',after:[]},{stepId:'b',after:[]},{stepId:'m',after:['a','b']}]}],products:[{id:'p',name:'P',routes:['r']}]});
 assert.ok(configIssues(noShares,tasks).some(x=>x.includes('verdeling over de invoerstromen ontbreekt')));
 const r=calculateProcess(noShares,[{productId:'p',routeId:'r',quantity:1,unit:'m3'}],8,day,tasks);assert.equal(r.canApply,false);
});
test('bestaande rechte routes blijven werken en krijgen een lineaire graaf',()=>{
 const t=normalizeConfig(ploegBTemplate());const r=t.routes.find(x=>x.id==='r-mengtanks');
 assert.deepEqual(r.steps.map(s=>s.after),[[],['s-autoclaven'],['s-centrifuges'],['s-mengtanks']]);
 const g=routeGraph(t,r);assert.equal(g.columns,4);assert.equal(g.edges.length,3);
 assert.ok(g.nodes.find(n=>n.id==='s-autoclaven').installations.some(i=>i.name==='Autoclaaf klein 2'&&!i.available));
});
test('gedeelde installatie wordt nooit dubbel ingepland: theoretisch versus uitvoerbaar schema',()=>{
 const cfg=normalizeConfig(base());
 const lines=[{productId:'q',routeId:'shared',quantity:200,unit:'l'},{productId:'q',routeId:'shared',quantity:200,unit:'l'}];
 const r=calculateProcess(cfg,lines,8,day,tasks);
 assert.equal(r.orders[0].leadTime,6);assert.equal(r.orders[1].leadTime,6,'theoretisch: alsof de order de ketel alleen heeft');
 assert.equal(r.orders[0].scheduledEnd,6);assert.equal(r.orders[1].scheduledEnd,12,'uitvoerbaar: tweede order wacht op de ketel');
 const slots=r.schedule.filter(s=>s.installation==='Gedeelde ketel').sort((a,b)=>a.start-b.start);
 for(let i=1;i<slots.length;i++)assert.ok(slots[i].start>=slots[i-1].end,'geen overlap');
 assert.ok(r.warnings.some(w=>w.includes('Uitvoerbaar schema voor alle orders samen: 12 uur')));
 assert.equal(r.makespan,12);
});
test('optionele stap in een vertakte route overslaan geeft voorgangers door met dezelfde verdeling',()=>{
 const b=base();b.steps.push({id:'f',name:'Filter',task:'M',mode:'personeel',inUnit:'l',outUnit:'l',ratePerHour:1000,inPerOut:1,crew:1});
 b.routes=[{id:'r',name:'Met filter',steps:[{stepId:'a',after:[]},{stepId:'b',after:[]},{stepId:'f',after:['a','b'],shares:{a:40,b:60},optional:true},{stepId:'m',after:['f']}]}];b.products=[{id:'p',name:'P',routes:['r']}];
 const cfg=normalizeConfig(b);
 const r=calculateProcess(cfg,[{productId:'p',routeId:'r',quantity:1,unit:'m3',skip:['f']}],8,day,tasks);
 assert.equal(r.canApply,true,r.issues.join());const by=Object.fromEntries(r.orders[0].steps.map(s=>[s.stepId,s]));
 assert.equal(by.f,undefined);assert.equal(by.a.requiredOut,400);assert.equal(by.b.requiredOut,600);
});
test('configuratiehulp, routestatus, tegenstrijdigheden en voorbeeldberekening',()=>{
 const t=normalizeConfig(ploegBTemplate());
 const w=wizard(t,['Autoclaven','Centrifuges','Mengtanks','Jackering']);
 assert.equal(w.length,6);assert.equal(w[0].done,true);assert.equal(w[1].done,false);assert.ok(w[1].todo.some(x=>x.startsWith('Autoclaven')));
 assert.ok(routeStatus(t).every(r=>!r.complete));
 const cfg=normalizeConfig({...base(),conversions:[{id:'c1',from:'m3',to:'l',factor:1000},{id:'c2',from:'l',to:'kg',factor:1},{id:'c3',from:'m3',to:'kg',factor:900}]});
 assert.ok(configConflicts(cfg).some(x=>x.includes('spreken elkaar tegen')));
 const c2=normalizeConfig(base());c2.installations[0].batchHours=12;assert.ok(configConflicts(c2,8).some(x=>x.includes('duurt langer dan een dienst')));
 assert.match(stepExample(normalizeConfig(base()),normalizeConfig(base()).steps[0]),/3 batches/);
 assert.match(stepExample(t,t.steps.find(s=>s.name==='Centrifuges')),/4 installatie\(s\) × 2 uur × 0,7|4 installatie\(s\) × 2 uur × 0.7/);
});
