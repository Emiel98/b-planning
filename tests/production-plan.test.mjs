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
