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

test('configured leadership reserves hours and acting role is limited to the absent supervisor shift',()=>{
 const s=structuredClone(fixture),day='2026-11-10';
 s.people[0].planningRole='supervisor';s.people[2].planningRole='second';
 s.settings.leadership={targetHours:2,minimumHours:1.5,autoReplace:true};
 s.tasks.push('Leiding');s.qualificationTasks=['Centrifuges'];
 s.taskDefaults=[{task:'Pauze',hours:0.5},{task:'Schoonmaak',hours:1}];
 Object.assign(s.minimum[0],{supervisorLimit:3,secondLimit:0});
 s.sessions[day+'_0']={date:day,shift:0,rows:[{name:'A',attendance:0,absenceType:'ziek',absenceHours:8}]};
 const result=compare(s,'range',day,7),first=result.plans[0],next=result.plans[1];
 assert.equal(first.leadership.name,'C');assert.equal(first.leadership.replacement,true);
 assert.equal(next.leadership.name,'A');assert.equal(next.leadership.replacement,false);
 for(const p of [first,next]){
  const r=p.hourPlan.rows.find(r=>r.name===p.leadership.name);
  assert.equal(r.tasks.find(t=>t.task==='Leiding').hours,2);
  assert.ok((r.tasks.find(t=>t.task==='Centrifuges')?.hours||0)<=3);
  assert.ok(r.tasks.reduce((n,t)=>n+t.hours,0)<=8);
  assert.equal(p.hourPlan.balance.leadership,2);
  assert.deepEqual(p.hourPlan.errors,[]);
 }
 assert.equal(s.people[2].planningRole,'second');
 s.sessions[day+'_0'].rows[0]={name:'A',attendance:4,absenceType:'verlof',absenceHours:4};
 const partial=compare(s,'range',day,7).plans[0];
 assert.equal(partial.leadership.replacement,false);
 assert.ok(partial.hourPlan.errors.some(e=>e.includes('handmatig')));
});
test('leadership cannot be silently removed by repair, missing task or role limit',()=>{
 const s=structuredClone(fixture);
 s.people[0].planningRole='supervisor';
 s.settings.leadership={targetHours:2,minimumHours:1.5,autoReplace:false};
 s.tasks.push('Leiding');s.qualificationTasks=['Centrifuges'];
 s.minimum[0].morning=5;
 let p=compare(s,'range','2026-11-10',7).plans[0];
 assert.equal(p.hourPlan.rows.find(r=>r.name==='A').tasks.find(t=>t.task==='Leiding').hours,2);
 s.minimum.push({task:'Leiding',supervisorLimit:1});
 p=compare(s,'range','2026-11-10',7).plans[0];
 assert.ok(p.hourPlan.errors.some(e=>e.includes('minimumduur')));
 s.tasks=s.tasks.filter(t=>t!=='Leiding');
 p=compare(s,'range','2026-11-10',7).plans[0];
 assert.ok(p.hourPlan.errors.some(e=>e.includes('werkzaamheid Leiding')));
});

test('Order shortage uses reserve once with identical browser and server limits',()=>{
 const s=structuredClone(fixture);
 s.minimum[0].operatorLimit='shortage';
 s.productionDays={'2026-11-10':{needs:{Centrifuges:2.25},warnings:[]}};
 const h=compare(s,'range','2026-11-10',7).plans[0].hourPlan;
 assert.equal(h.coverage[0].creditedHours,2.25);
 assert.equal(h.balance.missing,0);
 assert.equal(h.errors.length,0);
});

test('Dated staffing in the forecast expires without changing the saved baseline',()=>{
 const s=structuredClone(fixture);
 Object.assign(s.minimum[0],{maxStaff:2,staffWindow:{start:'2026-11-10',end:'2026-11-10',shift:'morning',min:0,desired:0,off:true,reason:'Fictief'}});
 const [first,second]=compare(s,'range','2026-11-10',7).plans;
 assert.equal(first.hourPlan.coverage.length,0);
 assert.equal(second.hourPlan.coverage.length,1);
});

test('Range and lower bound agree over a seven-day forecast',()=>{
 const s=structuredClone(fixture);
 Object.assign(s.minimum[0],{planMode:'range',planHours:2.5,planUpper:4.25});
 const p=compare(s,'range','2026-11-10',7).plans[0];
 assert.equal(p.hourPlan.coverage[0].requiredHours,2.5);
 for(const r of p.hourPlan.rows)for(const t of r.tasks)if(t.task==='Centrifuges')assert.ok(t.hours>=2.5&&t.hours<=4.25);
 s.minimum[0].planMode='min';delete s.minimum[0].planUpper;
 compare(s,'range','2026-11-10',7);
});

test('Preference dates and ranks agree in daily matching and saved forecast calculations',()=>{
 const s=structuredClone(fixture);
 Object.assign(s.qualifications[2],{preferenceRank:1,preferenceWindow:{start:'2026-11-10',end:'2026-11-10',rank:0}});
 const [a,b]=compare(s,'range','2026-11-10',7).plans;
 assert.equal(a.assignments[0].name,'A');assert.equal(b.assignments[0].name,'C');
});

test('a shortage names its cause: absence, missing qualification or full use elsewhere',()=>{
 const day='2026-11-10',plan=s=>compare(s,'range',day,7).plans[0];
 const absent=structuredClone(fixture);
 absent.sessions[day+'_0']={date:day,shift:0,rows:['A','C'].map(name=>({name,attendance:0,absenceType:'ziek',absenceHours:8}))};
 assert.match(plan(absent).shortages[0].cause,/2 gekwalificeerd afwezig/);
 const none=structuredClone(fixture);
 for(const q of none.qualifications)q.level='In opleiding';
 assert.equal(plan(none).shortages[0].cause,'niemand is zelfstandig gekwalificeerd');
 const small=structuredClone(fixture);
 small.minimum[0].morning=3;
 const cause=plan(small).shortages[0].cause;
 assert.doesNotMatch(cause,/al ingezet/);
 assert.match(cause,/onvoldoende gekwalificeerde medewerkers aanwezig/);
});

test('a shortage cause survives the stored forecast and the printed text',()=>{
 const day='2026-11-10',s=structuredClone(fixture);
 for(const q of s.qualifications)q.level='In opleiding';
 const plans=compare(s,'range',day,7).plans;
 assert.ok(plans.filter(p=>p.shortages?.length).every(p=>p.shortages.every(x=>typeof x.cause==='string'&&x.cause.length>3)));
 assert.match(source,/x\.cause\?' \('\+x\.cause\+'\)':''/);
});

test('a permanent "liever niet" keeps a colleague first and rotates unwanted work by recent history',()=>{
 const day='2026-11-10',s=structuredClone(fixture);
 delete s.people[0].role;s.minimum[0].morningDesired='';
 s.people=s.people.filter(p=>p.name!=='B');s.qualifications=s.qualifications.filter(q=>q.name!=='B');
 s.tasks.splice(1,0,'Mengtanks');s.qualifications.push({name:'A',task:'Mengtanks',level:'Zelfstandig'},{name:'C',task:'Mengtanks',level:'Zelfstandig'});
 s.minimum.push({task:'Mengtanks',morning:1,afternoon:1,night:1,priority:2});
 s.qualifications[0].preferenceRank=0;
 const who=state=>{const p=compare(state,'range',day,7).plans[0];return p.hourPlan.rows.filter(r=>r.tasks.some(t=>t.task==='Centrifuges'&&t.hours>0)).map(r=>r.name);};
 assert.deepEqual(who(s),['C']);
 s.qualifications[2].preferenceRank=0;
 s.sessions['2026-11-08_0']={date:'2026-11-08',shift:0,rows:[{name:'A',attendance:8,task:'Centrifuges',hours:8},{name:'C',attendance:8,task:'Pauze',hours:8}]};
 assert.deepEqual(who(s),['C'],'A did the unwanted task most recently');
 s.sessions['2026-11-08_0'].rows=[{name:'C',attendance:8,task:'Centrifuges',hours:8},{name:'A',attendance:8,task:'Pauze',hours:8}];
 assert.deepEqual(who(s),['A'],'C did the unwanted task most recently');
 const plan=compare(s,'range',day,7).plans[0];
 assert.match(JSON.stringify(plan),/liever niet · ingezet omdat de bezetting dit vereist/);
});
