import {test} from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {plantDefaults,calculateDay,normalizePlant} from '../production-plan.js';
const profile={id:'a',route:'both',name:'Fictief',large:2000,small:1000,rate:500,feedRate:800,batchTime:2,batchWork:1,centrifugeWork:.5,prep:0,wash:0,tankIn:1250,tankOut:3000,tankTime:1,tankWork:.5,directIn:500,directWork:1};
const fixture=()=>({...plantDefaults(),products:[{...profile}]});
const line={id:'a',tank:6000,direct:0};
const calc=(l=line,c=fixture())=>calculateDay(c,[l],8);
test('Groot, één kleine actief, vier centrifuges en drie tanks. Volledige keten in kg',()=>{
 const r=calc(),o=r.orders[0];
 assert.deepEqual(r.machineHours.map(x=>x.available),[8,8,32,24]);
 assert.deepEqual([o.a,o.b,o.input,o.output,o.tanks,o.centrifuge],[2,0,4000,2500,2,5]);
 assert.deepEqual(r.needs,{Autoclaven:2,Centrifuges:2.5,Mengtanks:1,Jackering:0});
 assert.equal(o.tankEquivalent,12);
});
test('Jackering slaat de mengtanks over en heeft een eigen verhouding',()=>{
 const r=calc({id:'a',direct:2000});assert.equal(r.orders[0].tanks,0);assert.equal(r.needs.Mengtanks,0);
 assert.equal(r.orders[0].net,1000);assert.equal(r.needs.Jackering,2);
});
test('Twee routes, volle tank naar boven afgerond en voorraad precies eenmaal gebruikt',()=>{
 const o=calc({id:'a',tank:3001,direct:1000,ready:500,feed:1000}).orders[0];
 assert.deepEqual([o.tanks,o.extraFinal,o.output,o.input,o.a,o.b],[2,2999,2500,4000,1,1]);
 assert.equal(calc({...line,ready:3000}).orders[0].extraReady,500);
 assert.equal(calc({...line,ready:3000}).needs.Autoclaven,0);
});
test('Machine-uitval en gezamenlijke overbelasting blijven zichtbaar',()=>{
 const c=fixture();c.machines.fill(false);const r=calc(line,c);
 assert.equal(r.orders[0].a+r.orders[0].b,0);assert.equal(r.warnings.length,3);
 c.machines.fill(true);c.products.push({...profile,id:'b',name:'B'});
 const both=calculateDay(c,[{id:'a',tank:30000},{id:'b',tank:30000}],8);
 assert.ok(both.warnings.some(w=>w.includes('Centrifuges')));
});
test('Geen fictieve standaardopbrengst, dubbele regels of verkeerde route',()=>{
 for(const bad of [0,-5,Infinity,NaN,'5'])assert.throws(()=>normalizePlant({...fixture(),products:[{...profile,rate:bad}]}));
 assert.throws(()=>calculateDay(fixture(),[line,line],8));
 assert.throws(()=>calc({...line,tank:-1}));assert.throws(()=>calc(line,{...fixture(),products:[{...profile,route:'direct'}]}));
});
const date='2026-12-01',url='/api/production-plan?date='+date;
test('Alleen staging, afgeschermde API, versiecontrole, preview, dagplanning en opgeslagen prognose',async()=>{
 const a=await app();try{
 const cookie=a.cookies.owner,get=()=>a.request(url,{cookie}),post=(json,other={})=>a.request(url,{cookie,method:'POST',json,...other});
 assert.equal((await get()).status,404);a.env.PB_TEST_MODE=true;
 assert.equal((await a.request(url)).status,401);
 assert.equal((await a.request(url,{cookie:a.cookies.operator})).status,403);
 const catalog=fixture(),save={action:'catalog',version:'0',catalog};
 assert.equal((await post(save,{cookie:a.cookies.operator})).status,403);
 assert.equal((await post(save,{headers:{Origin:'https://example.invalid'}})).status,403);
 assert.equal((await post(save)).status,200);
 assert.equal((await post(save)).status,409);
 const preview={action:'preview',version:'1',lines:[line]};
 const result=(await(await post(preview)).json()).result;
 assert.equal(result.needs.Centrifuges,2.5);
 assert.equal((await(await get()).json()).day,null);
 const apply={...preview,action:'apply',confirm:true,preview:result};
 assert.equal((await post({...apply,lines:[{id:'a',direct:10}]})).status,409);
 assert.equal((await post(apply)).status,200);
 assert.equal((await(await get()).json()).day.orders[0].tanks,2);
 const tasks=['Autoclaven','Centrifuges','Mengtanks','Jackering','Pauze','Schoonmaak'];
 const qualifications=a.state.people.flatMap(p=>tasks.map(task=>({name:p.name,task,level:'Zelfstandig'})));
 for(const [k,v] of Object.entries({tasks,qualifications}))await a.DB.prepare('UPDATE planner_data SET value=? WHERE key=?').bind(JSON.stringify(v),k).run();
 const boot=await(await a.request('/api/bootstrap',{cookie})).json();
 assert.deepEqual(boot.state.productionDays[date].needs,result.needs);
 assert.ok(!JSON.stringify(boot).includes('Fictief'));
 const endpoint='/api/personnel-forecast';
 assert.equal((await a.request(endpoint,{cookie,method:'POST',json:{period:'range',horizon:7,start:date}})).status,200);
 const data=(await(await a.request(endpoint,{cookie})).json()).snapshot.data;
 const day=data.plans[0].hourPlan;
 assert.equal(day.balance.required,5.5);assert.equal(day.balance.missing,0);
 assert.equal(day.rows.flatMap(x=>x.tasks).filter(t=>t.task==='Centrifuges').reduce((n,t)=>n+t.hours,0),2.5);
 assert.ok(day.rows.every(r=>!r.windows&&!r.tasks.some(t=>t.task==='Jackering')));
 assert.equal(data.plans[1].production,undefined);
 assert.equal((await post({version:'2',action:'reset'})).status,200);
 assert.equal((await(await get()).json()).day,null);
 }finally{a.close();}
});
test('Machinebeheer bewaart oude profielen, rekent op type en weigert dubbele namen',()=>{
 const c=fixture(),old=structuredClone(c);delete old.equipment;
 assert.deepEqual(calc(line,old),calc(line,c));
 c.equipment.splice(3,1);c.machines.splice(3,1);
 c.equipment.push({type:0,name:'AC extra'});c.machines.push(true);
 assert.deepEqual(calc(line,c).machineHours.map(x=>x.available),[16,8,24,24]);
 c.equipment[0].name=' AC EXTRA ';assert.throws(()=>normalizePlant(c));
 c.equipment[0]={name:'A',type:5};assert.throws(()=>normalizePlant(c));
});
test('Machinebeheer alleen voor eigenaar, versiecontrole en behoud opgeslagen orders',async()=>{
 const a=await app();try{
 a.env.PB_TEST_MODE=true;
 const req=(json,cookie=a.cookies.owner)=>a.request(url,{cookie,method:'POST',json});
 const c=fixture();assert.equal((await req({action:'catalog',version:'0',catalog:c})).status,200);
 const preview=calc();assert.equal((await req({action:'apply',version:'1',lines:[line],preview,confirm:true})).status,200);
 c.equipment[0].name='Groot X';c.machines.pop();c.equipment.pop();
 const save={action:'machines',version:'2',...c};
 assert.equal((await req(save,a.cookies.supervisor)).status,403);
 assert.equal((await req({action:'catalog',version:'2',catalog:c})).status,403);
 const r=await req(save);assert.equal(r.status,200);
 const data=await r.json();assert.deepEqual(data.day,preview);assert.equal(data.catalog.products[0].name,'Fictief');
 assert.equal(data.catalog.equipment[0].name,'Groot X');assert.equal(data.catalog.equipment.length,9);
 assert.equal((await req(save)).status,409);
 }finally{a.close();}
});
import {bagEstimate} from '../production-plan.js';
const bb={kg:650,bags:7,hours:2.5,count:4,perTank:7,volume:2.5};
test('BB-meting gebruikt de gemeten groep en het actuele aantal apart',()=>{
 const r=bagEstimate(bb,4);
 assert.deepEqual([r.rate,r.groupRate,r.tankIn,r.hoursPerTank,r.tanks],[455,1820,4550,2.5,0]);
 const o=bagEstimate({...bb,target:6,period:'order'},2);
 assert.deepEqual([o.tanks,o.volume,o.requiredBB,o.requiredKg,o.hours],[3,7.5,21,13650,15]);
 assert.equal(bagEstimate(bb,0).hoursPerTank,null);
 for(const x of [{hours:0},{count:1.5},{kg:-2},{target:12},{period:'<bad>'}])assert.throws(()=>bagEstimate({...bb,...x},4));
});
test('Een BB-profiel vereist geen autoclaafcijfers en blijft na product- of machinewijziging bestaan',async()=>{
 const a=await app();try{
 a.env.PB_TEST_MODE=true;
 const req=(json,cookie=a.cookies.owner)=>a.request(url,{cookie,method:'POST',json});
 const b={id:'a',name:'Test',version:'0',action:'bags',profile:bb};
 assert.equal((await req(b,a.cookies.operator)).status,403);
 assert.equal((await req(b)).status,200);assert.equal((await req(b)).status,409);
 assert.equal((await req({action:'catalog',version:'1',catalog:fixture()})).status,200);
 const r=await req({action:'machines',version:'2',...fixture()});
 assert.equal(r.status,200);const data=await r.json();assert.equal(data.catalog.bags[0].kg,650);assert.equal(data.day,null);
 }finally{a.close();}
});
test('Type aanpassen verplaatst capaciteit en een eigen type telt niet als standaardmachine',()=>{
 const c=fixture();
 c.equipment[3].type=3;
 c.equipment[4]={name:'J1',type:4,label:' Jackering '};
 assert.deepEqual(calc(line,c).machineHours.map(x=>x.available),[8,8,16,32]);
 assert.equal(normalizePlant(c).equipment[4].label,'Jackering');
 for(const label of ['','  ','Centrifuge','a'.repeat(61)]){c.equipment[4].label=label;assert.throws(()=>normalizePlant(c));}
});
test('Vloeibaar eindproduct in m³, poeder en tussenvoorraad in kg, geen stilzwijgende omzetting',()=>{
 const c=fixture(),v={id:'a',tank:2.5,tankUnit:'m3'};
 Object.assign(c.products[0],{tankUnit:'m3',tankOut:2.5,tankIn:4550,rate:455});
 const o=calc(v,c).orders[0];
 assert.deepEqual([o.tankUnit,o.tanks,o.net,o.centrifuge],['m3',1,4550,10]);
 assert.equal(calc({...v,tank:4.5,ready:4550},c).orders[0].output,4550);
 assert.equal(calc({...v,tank:4.5},c).orders[0].extraFinal,.5);
 assert.throws(()=>calc(line,c));assert.throws(()=>calc(v));
 assert.equal(calc().orders[0].tankUnit,'kg');
});
test('Autoclaafmeting gebruikt de verwerkte fracties en de meetgroep, ook bij minder actieve machines',()=>{
 const c=fixture(),p=c.products[0];
 Object.assign(p,{feedUnit:'m3',large:12,small:6,feedRate:999,measure:{largeUsed:1,smallUsed:.5,measuredHours:2.5,measuredCount:4}});
 c.machines[3]=false;
 assert.equal(normalizePlant(c).products[0].feedRate,1.5);
 const o=calc(line,c).orders[0];
 assert.deepEqual([o.input,o.feedUnit],[7.5,'m3']);
 assert.throws(()=>calc({...line,feed:1},c));
 assert.equal(calc({...line,feedUnit:'m3',feed:7.5},c).needs.Autoclaven,0);
 p.large=15;assert.equal(normalizePlant(c).products[0].feedRate,1.8);
 for(const x of [{largeUsed:-1},{largeUsed:0,smallUsed:0},{measuredCount:1.2},{measuredHours:0}]){
  assert.throws(()=>normalizePlant({...c,products:[{...p,measure:{...p.measure,...x}}]}));
 }
});

test('Resturen van verschillende machines vormen geen extra volle batch',()=>{
 const c=fixture();
 c.products[0].tankTime=5;
 const r=calc({id:'a',tank:12000,ready:5000},c);
 const tanks=r.machineHours[3];
 assert.equal(tanks.needed,20);
 assert.equal(tanks.available,24);
 assert.equal(tanks.pending,1);
 assert.deepEqual(tanks.installations.map(x=>x.hours),[5,5,5]);
 assert.equal(r.orders[0].minDuration,10);
 assert.ok(r.warnings.some(x=>x.includes('Mengtanks')));
 assert.equal(r.needs.Mengtanks,2);
});

test('Resttijd blijft per autoclaaf behouden over producten in dezelfde dienst',()=>{
 const c=fixture();c.machines[2]=true;
 const p={...profile,large:0,small:1000,batchTime:5};
 c.products=[p,{...p,id:'b',name:'Fictief tweede',batchTime:4}];
 const r=calculateDay(c,[{id:'a',direct:2500},{id:'b',direct:1250}],8);
 assert.deepEqual(r.machineHours[1].installations.map(x=>x.hours),[5,5]);
 assert.equal(r.machineHours[1].pending,1);
 assert.equal(r.machineHours[1].utilization,87.5);
 assert.equal(r.orders[1].pending,1);
});

test('Beginvoorraad verkort de keten. Zonder actieve installatie blijft een geblokkeerde route een voorstel',()=>{
 const c=fixture();c.products[0].tankTime=6;
 const r=calc(line,c);
 assert.equal(r.orders[0].minDuration,8.63);
 assert.ok(r.warnings.some(x=>x.includes('doorlooptijd')));
 assert.equal(calc({...line,ready:2500},c).orders[0].minDuration,6);
 for(let i=3;i<=6;i++)c.machines[i]=false;
 const blocked=calc(line,c);
 assert.equal(blocked.machineHours[2].utilization,null);
 assert.equal(blocked.orders[0].minDuration,null);
 assert.equal(blocked.canApply,false);
 assert.equal(calc({...line,ready:2500},c).canApply,true);
});

test('Handmatige correctie: alleen met grens van de hoofdbeheerder, apart recht, binnen de marge en met reden',async()=>{
 const a=await app();try{
 a.env.PB_TEST_MODE=true;
 const post=(json,cookie=a.cookies.owner)=>a.request(url,{cookie,method:'POST',json});
 const version=async()=>(await(await a.request(url,{cookie:a.cookies.owner})).json()).version;
 assert.equal((await post({action:'catalog',version:'0',catalog:fixture()})).status,200);
 const preview=async()=>(await(await post({action:'preview',version:await version(),lines:[line]})).json()).result;
 const apply=async(extra,cookie)=>{const result=await preview();return post({action:'apply',version:await version(),lines:[line],confirm:true,preview:result,...extra},cookie);};
 assert.equal((await apply({corrections:{Centrifuges:2.6},reason:'Ombouw'})).status,400,'zonder ingestelde grens');
 assert.equal((await post({action:'correction-policy',version:await version(),limit:20},a.cookies.supervisor)).status,403);
 assert.equal((await post({action:'correction-policy',version:await version(),limit:51})).status,400);
 assert.equal((await post({action:'correction-policy',version:await version(),limit:20})).status,200);
 const info=await(await a.request(url,{cookie:a.cookies.owner})).json();
 assert.equal(info.catalog.correctionLimit,20);assert.equal(info.canCorrect,true);
 assert.equal((await apply({corrections:{Centrifuges:3.1},reason:'Ombouw'})).status,400,'boven 20%');
 assert.equal((await apply({corrections:{Centrifuges:2.9}})).status,400,'reden verplicht');
 assert.equal((await apply({corrections:{Onbekend:1},reason:'Ombouw'})).status,400);
 const ok=await apply({corrections:{Centrifuges:3,Autoclaven:2},reason:'Extra ombouw centrifuge'});
 assert.equal(ok.status,200,await ok.clone().text());
 const day=(await ok.json()).day;
 assert.equal(day.needs.Centrifuges,3);assert.equal(day.computedNeeds.Centrifuges,2.5);
 assert.equal(day.correction.reason,'Extra ombouw centrifuge');assert.equal(day.correction.limit,20);
 const boot=await(await a.request('/api/bootstrap',{cookie:a.cookies.owner})).json();
 assert.equal(boot.state.productionDays[date].needs.Centrifuges,3,'de gecorrigeerde vraag gaat naar de personeelsplanning');
 const tasks=['Autoclaven','Centrifuges','Mengtanks','Jackering','Pauze','Schoonmaak'];
 const qualifications=a.state.people.flatMap(p=>tasks.map(task=>({name:p.name,task,level:'Zelfstandig'})));
 for(const [k,v] of Object.entries({tasks,qualifications}))await a.DB.prepare('UPDATE planner_data SET value=? WHERE key=?').bind(JSON.stringify(v),k).run();
 const sup=await(await a.request(url,{cookie:a.cookies.supervisor})).json();
 assert.equal(sup.canCorrect,false,'supervisor heeft het recht standaard niet');
 assert.equal((await apply({corrections:{Centrifuges:2.8},reason:'Test'},a.cookies.supervisor)).status,403);
 assert.equal((await apply({},a.cookies.supervisor)).status,200,'zonder correctie blijft toepassen werken');
 const machines=info.catalog.machines.map(()=>true);
 assert.equal((await post({action:'machines',version:await version(),equipment:info.catalog.equipment,machines})).status,200);
 assert.equal((await(await a.request(url,{cookie:a.cookies.owner})).json()).catalog.correctionLimit,20,'machinebeheer behoudt de grens');
 assert.equal((await post({action:'correction-policy',version:await version(),limit:0})).status,200);
 assert.equal((await(await a.request(url,{cookie:a.cookies.owner})).json()).catalog.correctionLimit,undefined);
 }finally{a.close();}
});
