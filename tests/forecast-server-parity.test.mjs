import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const page=JSON.parse(source.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice(22).replace(/;$/,''));
const names=['pbPersonnelDuration','groupEmployees','dataFor','pqTasks','pbEmployedOn','processTasks','pbPersonnelShared','pbMinimumNorm','pbPersonnelMatch','scheduled','addDays','pbCycleStart','num','has','isAbsence','pbPersonnelRoleCap','pbPersonnelPlan','pbPersonnelBreak','pbPersonnelShared','pbPersonnelProcessRule','pbPersonnelHourPlans','pbForecastCalendarPlans','pbSupervisorCycle'];
const browser=names.map(n=>{const m=new RegExp('(?:function '+n+'\\(|(?:const|let) '+n+'\\s*=)').exec(page);assert.ok(m,n);return page.slice(m.index).split(/\n(?=(?:async )?function |const |let |\/\* )/)[0].trim()}).join('\n');
const server=source.slice(source.indexOf('function pbServerForecast('),source.indexOf('async function getBootstrap(db){'));
assert.ok(server.startsWith('function pbServerForecast('));
const fixture={settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},tasks:['Centrifuges','Pauze','Schoonmaak'],people:[{id:'a',name:'A',active:true,role:'Centrifuges'},{id:'b',name:'B',active:true},{id:'c',name:'C',active:true}],sessions:{},vacations:[],qualifications:[{name:'A',task:'Centrifuges',level:'Zelfstandig',preferred:true},{name:'B',task:'Centrifuges',level:'In opleiding'},{name:'C',task:'Centrifuges',level:'Zelfstandig'}],minimum:[{task:'Centrifuges',morning:1,afternoon:1,night:1,morningDesired:2,priority:1}]};
function compare(state,period,start,horizon){
 const ctx=vm.createContext({state:structuredClone(state),period,start,horizon});
 const actual=vm.runInContext(server+'\nJSON.stringify(pbServerForecast(state,period,start,horizon))',ctx);
 const expected=vm.runInNewContext(browser+"\nJSON.stringify(period==='cycle'?pbSupervisorCycle(start,null).plans:pbForecastCalendarPlans(start,horizon))",{state:structuredClone(state),period,start,horizon});
 const result=JSON.parse(actual);assert.deepEqual(result.plans,JSON.parse(expected));return result;
}
test('server and browser agree for all supported calendar horizons and free days',()=>{for(const n of [7,14,30,60,90]){const r=compare(fixture,'range','2026-11-10',n);assert.equal(r.plans.length,n);assert.ok(r.plans.some(p=>p.status==='Vrij'));}});
test('cycle has six shifts and ten calendar days',()=>{const r=compare(fixture,'cycle','2026-11-12',6);assert.equal(r.start,'2026-11-10');assert.equal(r.end,'2026-11-19');assert.equal(r.plans.length,6);});
test('leave, partial availability and qualification shortages agree',()=>{const s=structuredClone(fixture);s.vacations=[{personId:'a',start:'2026-11-10',end:'2026-11-10',hours:8},{personId:'c',start:'2026-11-10',end:'2026-11-10',hours:4}];const r=compare(s,'range','2026-11-10',7);assert.equal(r.plans[0].status,'Tekort');assert.deepEqual(r.plans[0].unavailable,['A']);assert.deepEqual(r.plans[0].partial,['C']);});

test('server and browser agree with independent intelligent process hours',()=>{for(const mode of ['flex','fixed','max','full']){const state=structuredClone(fixture);state.taskDefaults=[{task:'Centrifuges',hours:2}];Object.assign(state.minimum[0],{planMode:mode,...(mode==='full'?{}:{planHours:4})});compare(state,'range','2026-11-10',7);}});

test('An absent mentor is replaced by a qualified colleague only, retaining the break and supervision limits',()=>{
 const s=structuredClone(fixture),day='2026-11-10';
 s.minimum[0].planMode='full';s.taskDefaults=[{task:'Pauze',hours:0.5},{task:'Schoonmaak',hours:1}];
 s.sessions[day+'_0']={date:day,shift:0,rows:[{name:'A',attendance:0,absenceType:'ziek',absenceHours:8}]};
 const plan=compare(s,'range',day,30).plans[0],r=plan.hourPlan.rows.find(r=>r.name==='B');
 assert.equal(r.mentor,'C');assert.equal(r.reviewOnly,true);
 assert.equal(r.tasks.find(t=>t.task==='Centrifuges').hours,6.5);
 assert.equal(r.tasks.reduce((n,t)=>n+t.hours,0),8);
 assert.ok(!plan.hourPlan.rows.some(r=>r.name==='A'));
 s.sessions[day+'_0'].rows.push({name:'C',attendance:0,absenceType:'ziek',absenceHours:8});
 const missing=compare(s,'range',day,7).plans[0];
 assert.equal(missing.shortages[0].count,1);
 assert.ok(!missing.hourPlan.rows.some(r=>r.tasks.some(t=>t.task==='Centrifuges')));
});

test('server and browser agree with duty roles, exclusions, caps and date overrides',()=>{
 const s=structuredClone(fixture);
 s.people[0].planningRole='supervisor';
 s.people[0].planningRoleOverrides={'2026-11-11':'operator'};
 s.people[2].planningRole='second';
 Object.assign(s.minimum[0],{supervisorLimit:0,secondLimit:2});
 const r=compare(s,'range','2026-11-10',7);
 for(const p of r.plans.filter(p=>p.hourPlan)){
  const a=p.hourPlan.rows.find(r=>r.name==='A'),c=p.hourPlan.rows.find(r=>r.name==='C');
  if(p.date!=='2026-11-11')assert.ok(!a?.tasks.some(t=>t.task==='Centrifuges'));
  assert.ok((c?.tasks.find(t=>t.task==='Centrifuges')?.hours||0)<=2);
 }
});

test('server and browser agree about parallel responsibilities without double counting',()=>{
 const s=structuredClone(fixture);
 s.tasks.push('Leiding');s.qualificationTasks=['Centrifuges'];
 s.people[0].planningRole='supervisor';s.minimum[0].parallelTask='Leiding';s.minimum[0].planMode='flex';s.minimum[0].planHours=4;
 s.minimum.push({task:'Leiding',supervisorLimit:2});
 const r=compare(s,'range','2026-11-10',7);
 assert.ok(r.plans.some(p=>p.hourPlan?.parallelResponsibilities?.length));
 for(const p of r.plans.filter(p=>p.hourPlan))for(const x of p.hourPlan.parallelResponsibilities||[])if(x.name==='A')assert.ok(x.hours<=2);
});
