import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.match(/const PAGE_TEMPLATE = (".*?");\n/)[1]);
const block=html.split('/* PB_PERSONNEL_START */')[1].split('/* PB_PERSONNEL_END */')[0];
function fixture(overrides={},personnelCode=block){
 const people=[{name:'A',id:'a',active:true,role:'X'},{name:'B',id:'b',active:true,role:'Y'}];
 const state={people,tasks:['X','Y'],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'A',task:'Y',level:'Zelfstandig'},{name:'B',task:'X',level:'Zelfstandig'}],minimum:[{task:'X',morning:1},{task:'Y',morning:1}],vacations:[],sessions:{},settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},...overrides};
 const c=vm.createContext({state,USER_ROLE:'admin',pbMay:()=>true,scheduled:()=>0,groupEmployees:r=>r,dataFor:()=>({rows:[]}),pqTasks:()=>['X','Y'],processTasks:()=>state.tasks,pbMinimumNorm:v=>v??'',pbEmployedOn:(p,d)=>p.active!==false&&(!p.startDate||d>=p.startDate)&&(!p.endDate||d<p.endDate),has:v=>v!==''&&v!=null,num:v=>Number(v)||0,addDays:(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10)});
 const paletteSource=source.slice(source.indexOf('function pbTaskPalette('),source.indexOf('const PAGE=PAGE_TEMPLATE.replace('));
 vm.runInContext(paletteSource+'\n'+personnelCode,c);return c;
}
test('matching preserves scarce qualifications without assigning two simultaneous posts',()=>{
 const c=fixture(),p=c.pbPersonnelPlan('2026-12-01');
 assert.equal(p.status,'Krap');assert.equal(p.shortages.length,0);
 assert.equal(p.assignments.find(a=>a.task==='Y').name,'A');assert.equal(p.assignments.find(a=>a.task==='X').name,'B');
 assert.equal(new Set(p.assignments.map(a=>a.name)).size,2);assert.equal(p.unknown.length,2);
});
test('full vacation, inactive staff and partial availability are excluded',()=>{
 const c=fixture({vacations:[{personId:'a',applied:['2026-12-01'],hours:8}]});
 let p=c.pbPersonnelPlan('2026-12-01');assert.equal(p.status,'Tekort');assert.equal(p.unavailable[0],'A');assert.equal(p.shortages.find(s=>s.task==='Y').count,1);
 p=c.pbPersonnelPlan('2026-12-02',[{name:'A',attendance:4,absenceType:'verlof',absenceHours:4,tasks:[]}]);
 assert.equal(p.partial[0],'A');assert.equal(p.status,'Tekort');
 c.state.people[0].endDate='2026-12-02';p=c.pbPersonnelPlan('2026-12-02');assert.equal(p.people.length,1);
});
test('training is not an independent qualification and existing work is not overwritten',()=>{
 const c=fixture();c.state.qualifications.find(q=>q.name==='A'&&q.task==='Y').level='In opleiding';
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'B',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:8}]}]);
 assert.equal(p.credited[0].name,'B');assert.equal(p.shortages.find(s=>s.task==='Y').count,1);assert.ok(!p.assignments.some(a=>a.name==='B'));
});
test('no configured norm is not reported as sufficient',()=>{
 const c=fixture({minimum:[]});assert.equal(c.pbPersonnelPlan('2026-12-01').status,'Geen norm');
});
test('permission guards, scoped personal overview and explicit draft confirmation are present',()=>{
 const c=fixture();assert.equal(c.pbPersonnelRights(),true);c.USER_ROLE='viewer';assert.equal(c.pbPersonnelRights(),false);
 assert.match(source,/personalOverview:permit\('dienst\.bekijken'\)&&ownName/);
 assert.match(source,/filter\(r=>r\.name===ownName\)\.map/);
 assert.match(source,/external\.filter\(x=>x\.person_id===account\?\.person_id\)/);
 assert.ok(block.includes("state.shiftLocks?.[p.date+'_'+p.k]"));
 c.USER_ROLE='admin';c.view='dienst';c.busy=false;c.editorContext={date:'2026-12-01',shift:0,active:true};c.state.shiftLocks={'2026-12-01_0':1};
 assert.doesNotThrow(()=>c.pbPersonnelDialog());
 assert.match(block,/attendance:'',absenceType:'geen'/);
 assert.match(block,/e\.tasks=\[\.\.\.a\.tasks\.map\(t=>\(\{task:t\.task,hours:t\.hours\}\)\)/);
});

test('forecast keeps the six-shift cycle and pages calendar ranges by seven days',()=>{
 const c=fixture();const controls=new Map(),app={innerHTML:'',querySelectorAll:()=>[],querySelector:()=>({insertAdjacentHTML(){}})};
 Object.assign(c,{app,today:()=> '2026-12-01',names:['Ochtend','Middag','Nacht','Vrij'],fmt:d=>d,esc:v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),pagehead:t=>'<h1>'+t+'</h1>',footer:()=>'',document:{getElementById:id=>{if(!controls.has(id))controls.set(id,{});return controls.get(id);}}});
 Object.assign(c,{pbShiftCountdown:()=>({active:true,date:'2026-12-01',shift:0}),pbCycleStart:()=> '2026-11-30',pDate:d=>d});
 vm.runInContext(html.slice(html.indexOf('function pbSupervisorCycleKey(next){'),html.indexOf('async function renderSupervisorCentre(){')),c);
 vm.runInContext("pbForecastSnapshot={generatedAt:0,generatedBy:'Test',data:{...pbSupervisorCycle('2026-12-01',null),period:'cycle',horizon:6}};pbRenderStoredForecast();",c);
 assert.match(app.innerHTML,/Huidige cyclus · 2026-11-30 t\/m 2026-12-09/);
 assert.equal((app.innerHTML.match(/class="pb-cycle-column(?: pb-cycle-current)?"/g)||[]).length,6);
 assert.equal((app.innerHTML.match(/<details class="pb-fc-day/g)||[]).length,6);
 assert.match(app.innerHTML,/aria-current="true"[^>]*aria-label="2026-12-01/);
 assert.match(app.innerHTML,/aria-label="2026-11-30/);
 assert.match(app.innerHTML,/id="pb-forecast-start"[^>]*disabled/);
 vm.runInContext("pbForecastSnapshot={generatedAt:0,generatedBy:'Test',data:{start:'2026-12-01',end:'2026-12-30',period:'range',horizon:30,plans:pbForecastCalendarPlans('2026-12-01',30)}};pbRenderStoredForecast();",c);
 assert.match(app.innerHTML,/class="pb-fc-kpis"/);
 assert.match(app.innerHTML,/Verwachte bezetting/);
 assert.equal((app.innerHTML.match(/class="pb-cycle-column(?: pb-cycle-current)?"/g)||[]).length,7);
 assert.equal((app.innerHTML.match(/<details class="pb-fc-day/g)||[]).length,30);
 assert.doesNotMatch(app.innerHTML,/<table|tablewrap/);
 assert.match(app.innerHTML,/0 bevestigd/);
 assert.match(app.innerHTML,/2 \/ 2 beschikbaar\/norm/);
 controls.get('pb-fc-next').onclick();assert.match(app.innerHTML,/Dag 8–14 van 30/);
 assert.match(html,/\.pb-fc-kpis\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
});

test('seven calendar days include four rest days without counting them as staffing shortages',()=>{
 const c=fixture(),controls=new Map(),app={innerHTML:'',querySelectorAll:()=>[],querySelector:()=>({insertAdjacentHTML(){}})};
 Object.assign(c,{app,today:()=> '2026-12-04',names:['Ochtend','Middag','Nacht','Vrij'],fmt:d=>d,esc:String,pagehead:()=>'',footer:()=>'',document:{getElementById:id=>{if(!controls.has(id))controls.set(id,{});return controls.get(id);}},pbShiftCountdown:()=>null,pbCycleStart:()=> '2026-12-01',pDate:d=>d,scheduled:d=>['2026-12-04','2026-12-05','2026-12-10'].includes(d)?0:3});
 vm.runInContext(html.slice(html.indexOf('function pbSupervisorCycleKey(next){'),html.indexOf('async function renderSupervisorCentre(){')),c);
 vm.runInContext("pbForecastPeriod='range';pbPersonnelHorizon=7;",c);
 vm.runInContext("pbForecastSnapshot={generatedAt:0,generatedBy:'Test',data:{start:'2026-12-04',end:'2026-12-10',period:'range',horizon:7,plans:pbForecastCalendarPlans('2026-12-04',7)}};pbRenderStoredForecast();",c);
 const plans=c.pbForecastCalendarPlans('2026-12-04',7);
 assert.equal(plans.length,7);
 assert.equal(plans.filter(p=>p.free).length,4);
 assert.equal(plans.filter(p=>p.status==='Krap').length,3);
 assert.equal(plans.filter(p=>p.status==='Geen norm'||p.status==='Tekort').length,0);
 assert.equal((app.innerHTML.match(/class="pb-cycle-column(?: pb-cycle-free)?"/g)||[]).length,7);
 assert.equal((app.innerHTML.match(/class="pb-cycle-column pb-cycle-free"/g)||[]).length,4);
 assert.match(app.innerHTML,/Dag 1–7 van 7/);
 assert.match(app.innerHTML,/7 van 7 kalenderdagen/);
 assert.match(app.innerHTML,/id="pb-fc-next"[^>]*disabled/);
 assert.match(app.innerHTML,/2026-12-10/);
 assert.doesNotMatch(app.innerHTML,/undefined|NaN/);
 vm.runInContext("pbForecastSnapshot={generatedAt:0,generatedBy:'Test',data:{start:'2026-12-04',end:'2026-12-17',period:'range',horizon:14,plans:pbForecastCalendarPlans('2026-12-04',14)}};pbRenderStoredForecast();",c);
 controls.get('pb-fc-next').onclick();
 assert.match(app.innerHTML,/Dag 8–14 van 14/);
 assert.equal(c.pbForecastCalendarPlans('2026-12-29',7)[6].date,'2027-01-04');
 assert.equal(c.pbForecastCalendarPlans('2028-02-27',4)[2].date,'2028-02-29');
 vm.runInContext("pbForecastFilter='Krap';",c);
 c.pbRenderStoredForecast();
 assert.match(app.innerHTML,/3 van 14 kalenderdagen/);
});

test('one main task plus configured pause and cleaning, including prefilled zero hours',()=>{
 const c=fixture({tasks:['X','Y','Schoonmaak','Pauze'],taskDefaults:[{task:'Schoonmaak',hours:.25},{task:'Pauze',hours:.5}],minimum:[{task:'X',morning:1},{task:'Y',morning:1}]});
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'B',attendance:'',absenceType:'geen',tasks:[{task:'X',hours:''}]}]);
 assert.equal(p.existing.length,0);
 const plan=c.pbPersonnelHourPlans(p);assert.equal(plan.rows.length,2);
 for(const row of plan.rows){assert.equal(row.tasks.length,3);assert.equal(row.tasks.filter(t=>!['Pauze','Schoonmaak'].includes(t.task)).reduce((n,t)=>n+t.hours,0),7.25);assert.equal(row.tasks.find(t=>t.task==='Pauze').hours,.5);assert.equal(row.tasks.find(t=>t.task==='Schoonmaak').hours,.25);}
 assert.match(block,/if\(e&&!replace&&e\.tasks\.some\(t=>num\(t\.hours\)>0\)\)continue/,'ingevulde uren blijven staan, behalve bij uitdrukkelijk opnieuw indelen');
});
test('default shared hours and qualification checks',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});c.pqTasks=()=>['X','Y'];
 const plan=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 for(const row of plan.rows){assert.equal(row.tasks.find(t=>t.task==='Pauze').hours,.5);assert.equal(row.tasks.find(t=>t.task==='Schoonmaak').hours,1);assert.equal(row.tasks.reduce((n,t)=>n+t.hours,0),8);}
 assert.ok(!plan.warnings.some(w=>w.includes('Pauze: niet iedereen voldoet')));
});
test('preserves actual recorded hours and excludes fully absent staff',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],vacations:[{personId:'a',applied:['2026-12-01'],hours:8}]});
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'B',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:8}]}]);
 assert.equal(c.pbPersonnelHourPlans(p).rows.length,0);
});

test('optional cleaning qualification is enforced and breaks remain available',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});c.pqTasks=()=>['X','Y','Schoonmaak'];
 const plan=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 for(const row of plan.rows){assert.equal(row.tasks.find(t=>t.task==='Pauze').hours,.5);assert.ok(!row.tasks.some(t=>t.task==='Schoonmaak'));}
 assert.ok(plan.warnings.some(w=>w.includes('niet gekwalificeerd voor Schoonmaak')));
});

test('visual hour bars show actual proposed hours and task labels without time slots',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:.25}]});c.esc=String;
 const p=c.pbPersonnelPlan('2026-12-01'),plan=c.pbPersonnelHourPlans(p),out=c.pbPersonnelHoursTable(p,plan);
 assert.equal((out.match(/class="pb-plan-bar-card"/g)||[]).length,2);
 assert.match(out,/7,25 u/);assert.match(out,/0,5 u/);assert.match(out,/0,25 u/);assert.match(out,/pb-plan-bar-main/);assert.doesNotMatch(out,/Voorgestelde tijdvakken/);
});

test('planning and forecast print controls use the selected period and all calendar days',()=>{
 assert.match(block,/id="pb-personnel-print"/);assert.match(block,/id="pb-forecast-print"/);
 assert.match(block,/pbPersonnelForecastPrintBody\(plans,live\)/);
 const c=fixture();c.esc=String;c.pDate=String;c.names=['Ochtend','Middag','Nacht','Vrij'];c.scheduled=d=>d==='2026-12-01'?0:3;
 const plans=c.pbForecastCalendarPlans('2026-12-01',7),out=c.pbPersonnelForecastPrintBody(plans);
 assert.match(out,/2026-12-07/);assert.match(out,/<strong>6<\/strong><span>Vrij<\/span>/);assert.equal((out.match(/<tr>/g)||[]).length,8);
});

test('planning cards and print header follow the Ploeg B design',()=>{assert.match(html,/pb-plan-bar-avatar/);assert.match(html,/pb-plan-bar-total/);assert.match(html,/background:#133b3f;color:#fff;border-radius:10px/);});

test('forecast PDF includes KPI cards and all chart pages, with active shift marked',()=>{
 const c=fixture();c.esc=String;c.pDate=String;c.names=['Ochtend','Middag','Nacht','Vrij'];c.scheduled=d=>0;
 const plans=c.pbForecastCalendarPlans('2026-12-01',14),out=c.pbPersonnelForecastPrintBody(plans,{active:true,date:'2026-12-01',shift:0});
 assert.equal((out.match(/class="pb-print-chart"/g)||[]).length,2);assert.equal((out.match(/class="pb-print-kpi /g)||[]).length,6);assert.match(out,/Aandacht nodig/);assert.match(out,/>Nu</);assert.match(out,/stroke-dasharray="5 3"/);assert.match(out,/2026-12-14/);assert.equal((out.match(/<tr>/g)||[]).length,15);
});

test('actual and proposed planning use identical activity colors and preserve registered hours',()=>{
 const c=fixture();c.esc=String;
 const actual=[{name:'A',tasks:[{task:'Autoclaven',hours:2},{task:'Autoclaven',hours:1},{task:'Opleiding/Training',hours:2},{task:'Leiding',hours:2.5},{task:'Pauze',hours:.5}]}];
 const plan={rows:[{name:'A',tasks:[{task:'X',hours:8}]},{name:'B',tasks:[{task:'Autoclaven',hours:6.5},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]}],warnings:[]};
 const out=c.pbPersonnelHoursTable({duration:8,existing:actual,assignments:[]},plan);
 assert.equal((out.match(/class="pb-plan-bar-card"/g)||[]).length,2);
 assert.match(out,/Actuele registratie/);assert.match(out,/Voorgestelde planning/);
 assert.match(out,/Leiding 2,5 u, Autoclaven 3 u, Opleiding\/Training 2 u, Pauze 0,5 u/);
 assert.match(out,/flex:3 1 0%;background:#16756b/);
 assert.match(out,/flex:6.5 1 0%;background:#16756b/);
 assert.match(out,/flex:2 1 0%;background:#9361bc/);
 assert.match(out,/flex:2.5 1 0%;background:#334e79/);
 assert.match(out,/flex:0.5 1 0%;background:#e5c394/);
 assert.match(out,/Legenda werkzaamheden/);
 assert.doesNotMatch(out,/<table>/);assert.equal(actual[0].tasks.length,5);
 assert.equal(c.pbPersonnelActivityColor('  AUTOCLAVEN '),'#16756b');
 const named=['Autoclaven','Centrifuges','Mengtanks','Jackering','Noll 1','Noll 2','Ausloos 1','Ausloos 2','Blenden','Lindor','Schoonmaak','Trial',"SOP's lezen",'Afval/TA-proces verwerken','Oplossen (ver)storing','Logistieke werkzaamheden','Pauze','Overwerk','Parels','Leiding','Anders','Opleiding/Training'];
 assert.equal(new Set(named.map(t=>c.pbPersonnelActivityColor(t))).size,named.length);
 assert.equal(c.pbPersonnelActivityColor('Nieuwe taak'),c.pbPersonnelActivityColor('nieuwe taak'));
});
test('activity cards show missing and excess hours without inventing activities',()=>{
 const c=fixture();c.esc=String;
 const p={duration:8,existing:[{name:'A',tasks:[{task:'Autoclaven',hours:3}]},{name:'B',tasks:[{task:'Leiding',hours:9}]}],assignments:[{name:'C',task:'X',reviewOnly:true,reason:'Begeleiding'}]};
 const out=c.pbPersonnelHoursTable(p,{rows:[],warnings:[]});
 assert.match(out,/Nog niet geregistreerd: 5 u/);assert.match(out,/flex:5 1 0%;background:#a6afae/);
 assert.match(out,/Boven dienstduur: 1 u/);assert.match(out,/Handmatige controle/);assert.match(out,/Begeleiding/);
});


test('confirmed partial hours retain attendance constraints without scheduling tasks',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:4,absenceType:'geen',availabilityStart:'08:00',availabilityEnd:'12:00',tasks:[]},{name:'B',attendance:8,absenceType:'geen',tasks:[]}]);
 const plan=c.pbPersonnelHourPlans(p),row=plan.rows.find(r=>r.name==='A');
 assert.equal(row.partialReady,true);assert.equal(row.reviewOnly,true);
 assert.equal(row.tasks.reduce((n,t)=>n+t.hours,0),4);
 assert.equal(row.windows,undefined);

 assert.equal(row.tasks.find(t=>t.task==='Y').hours,2.5);
 assert.equal(plan.coverage.find(g=>g.task==='Y').missingHours,8);assert.equal(plan.coverage.find(g=>g.task==='Y').projectedHours,5.5);

});
test('inconsistent optional attendance information or missing mandatory work blocks adoption',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});
 for(const window of [{availabilityStart:'05:00',availabilityEnd:'09:00'},{availabilityStart:'08:00',availabilityEnd:'09:00'},{availabilityStart:'08:99',availabilityEnd:'12:00'}]){
  const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:4,absenceType:'geen',tasks:[],...window}]);
  const plan=c.pbPersonnelHourPlans(p),row=plan.rows.find(r=>r.name==='A');
  assert.equal(row.reviewOnly,true);assert.notEqual(row.partialReady,true);
 }
 c.pqTasks=()=>['X','Y','Schoonmaak'];
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:4,absenceType:'geen',availabilityStart:'08:00',availabilityEnd:'12:00',tasks:[]}]);
 assert.notEqual(c.pbPersonnelHourPlans(p).rows.find(r=>r.name==='A').partialReady,true);
});
test('partial night attendance crosses midnight without spilling outside the night shift',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',night:1},{task:'Y',night:1}]});c.scheduled=()=>2;
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:4,absenceType:'geen',availabilityStart:'23:00',availabilityEnd:'03:00',tasks:[]},{name:'B',attendance:8,absenceType:'geen',tasks:[]}]);
 const row=c.pbPersonnelHourPlans(p).rows.find(r=>r.name==='A');
 assert.equal(row.partialReady,true);assert.equal(row.windows,undefined);
 assert.equal(row.tasks.reduce((n,t)=>n+t.hours,0),4);
});
test('trainee hours are capped at independent mentor hours and never counted as independent staffing',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1}],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'B',task:'X',level:'In opleiding'}]});
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:8,absenceType:'geen',tasks:[]},{name:'B',attendance:8,absenceType:'geen',tasks:[]}]);
 const plan=c.pbPersonnelHourPlans(p),mentor=plan.rows.find(r=>r.name==='A'),trainee=plan.rows.find(r=>r.name==='B');
 assert.equal(trainee.mentor,'A');assert.equal(trainee.reviewOnly,true);
 assert.equal(trainee.windows,undefined);assert.ok(trainee.tasks.find(t=>t.task==='X').hours<=mentor.tasks.find(t=>t.task==='X').hours);


 assert.ok(trainee.tasks.some(t=>t.task==='Pauze'));assert.ok(trainee.tasks.some(t=>t.task==='Schoonmaak'));
 assert.equal(plan.coverage[0].missingHours,1.5);
});
test('review-only adoption requires explicit confirmation and rejects stale proposals',()=>{
 assert.ok(block.includes("d.querySelector('#pb-personnel-supervised')?.checked?supervised:[]"));
 assert.ok(block.includes("d.querySelector('#pb-personnel-partial')?.checked?partialReady:[]"));
 assert.ok(block.includes("JSON.stringify({p:current,hourPlan:pbPersonnelHourPlans(current)})!==signature"));
 assert.ok(block.includes("a.reviewOnly&&!selected.includes(a)"));
 assert.ok(block.includes("e.availabilityStart===a.availabilityStart&&e.availabilityEnd===a.availabilityEnd"));
});

test('intelligent process rules are independent from daily defaults',()=>{
 const c=fixture({taskDefaults:[{task:'X',hours:2}],minimum:[{task:'X',morning:1,planMode:'fixed',planHours:4}]});
 const d=new Map([['X',2]]);
 assert.equal(c.pbPersonnelProcessRule('X',d).hours,400);
 for(const mode of ['flex','max']){c.state.minimum[0].planMode=mode;assert.equal(c.pbPersonnelProcessRule('X',d).mode,mode);assert.equal(c.pbPersonnelProcessRule('X',d).hours,400);}
 c.state.minimum[0].planMode='full';assert.equal(c.pbPersonnelProcessRule('X',d).hours,Infinity);
 delete c.state.minimum[0].planMode;delete c.state.minimum[0].planHours;assert.equal(c.pbPersonnelProcessRule('X',d).hours,Infinity);
 d.set('X',6);assert.equal(c.pbPersonnelProcessRule('X',d).hours,Infinity);
 c.state.minimum[0].planMode='fixed';c.state.minimum[0].planHours=4;assert.equal(c.pbPersonnelProcessRule('X',d).hours,400);
});
test('repeated process windows produce one color segment',()=>{
 const c=fixture();c.esc=String;
 const row={name:'A',tasks:[{task:'Mengtanks',hours:2},{task:'Pauze',hours:.5},{task:'Mengtanks',hours:4.5},{task:'Schoonmaak',hours:1}],windows:[{task:'Mengtanks',start:0,end:200},{task:'Pauze',start:200,end:250},{task:'Mengtanks',start:250,end:700,mentor:'B'},{task:'Schoonmaak',start:700,end:800}]};
 const out=c.pbPersonnelHoursBars({duration:8,existing:[]},{rows:[row]});
 assert.equal((out.match(/title="Mengtanks · /g)||[]).length,1);
 assert.match(out,/title="Mengtanks · 6,5 u" style="flex:6.5 1 0%/);
 assert.match(out,/Mengtanks · Begeleider: B/);
 assert.equal(row.windows.length,4);
});

test('unused process hours are filled with qualified work and cleaning without breaking strict limits',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}],minimum:[{task:'X',morning:1,planMode:'max',planHours:2},{task:'Y',morning:1,planMode:'fixed',planHours:2}]});
 const p=c.pbPersonnelPlan('2026-12-01'),plan=c.pbPersonnelHourPlans(p),row=plan.rows.find(r=>r.name==='B');
 assert.equal(row.tasks.find(t=>t.task==='X').hours,2);
 assert.equal(row.tasks.find(t=>t.task==='Schoonmaak').hours,5.5);
 assert.equal(row.tasks.reduce((n,t)=>n+t.hours,0),8);
 assert.ok(!row.tasks.some(t=>t.task==='Y'));
 assert.equal(row.unassigned,0);
 c.state.minimum[0].planMode='flex';
 const flex=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01')).rows.find(r=>r.name==='B');
 assert.equal(flex.tasks.find(t=>t.task==='X').hours,6.5);
 assert.equal(flex.tasks.reduce((n,t)=>n+t.hours,0),8);
});

test('registered multi-activity hours are recognized without asserting continuous coverage',()=>{
 const people=['Alpha','Bravo','Charlie','Delta','Echo'].map((name,i)=>({name,id:String(i),active:true,role:'X'}));
 const c=fixture({people,tasks:['X','Y','Leiding','Pauze','Schoonmaak'],qualifications:people.map((p,i)=>({name:p.name,task:[1,3].includes(i)?'Y':'X',level:'Zelfstandig'})),minimum:['X','Y','Leiding'].map(task=>({task,morning:1}))});
 const groups=people.map((p,i)=>({name:p.name,attendance:8,absenceType:'geen',tasks:[{task:[1,3].includes(i)?'Y':'X',hours:i===1?4:7},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:.5},...(i===1?[{task:'testje',hours:3}]:[])]}));
 const p=c.pbPersonnelPlan('2026-12-01',groups),plan=c.pbPersonnelHourPlans(p);
 assert.deepEqual(Array.from(p.shortages,x=>x.task),['Leiding']);
 assert.equal(p.registered.find(x=>x.task==='X').hours,21);
 assert.equal(p.registered.find(x=>x.task==='Y').hours,11);
 assert.equal(p.registered.find(x=>x.task==='X').count,3);
 assert.equal(p.existing.length,5);assert.equal(plan.rows.length,0);
 assert.ok(plan.warnings.some(w=>w.includes('X: 3 gekwalificeerde medewerker(s), 21 geregistreerde uren')));
 assert.ok(!plan.warnings.some(w=>w.startsWith('X: 8 uur')));
});

test('easy personnel date entry accepts Dutch dates and rejects impossible dates',()=>{
 const c=fixture();assert.equal(c.pbPersonnelDateParse('06-12-2026'),'2026-12-06');assert.equal(c.pbPersonnelDateParse('06/12/2026'),'2026-12-06');assert.equal(c.pbPersonnelDateParse('2026-12-06'),'2026-12-06');assert.equal(c.pbPersonnelDateParse('31-02-2026'),null);
});
test('optimization previews existing work without modifying original registrations',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});
 const groups=['A','B'].map(name=>({name,attendance:8,absenceType:'geen',tasks:[{task:'X',hours:7},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:.5}]}));
 const before=JSON.stringify(groups),result=c.pbPersonnelOptimization('2026-12-01',groups);
 assert.equal(JSON.stringify(groups),before);assert.ok(result.changes.some(r=>r.name==='A'&&r.after.some(t=>t.task==='Y')));assert.ok(!result.changes.some(r=>r.name==='B'&&r.after.some(t=>t.task==='Y')));
});

test('personnel date control uses three selectable segments and one calendar',()=>{assert.ok(block.includes('id="pb-personnel-day"'));assert.ok(block.includes('id="pb-personnel-month"'));assert.ok(block.includes('id="pb-personnel-year"'));assert.ok(!block.includes('pb-personnel-text-date'));assert.ok(block.includes("el.addEventListener('input'"));assert.ok(block.includes('commitParts()'));});

test('optimization application preserves attendance and rejects stale registrations',()=>{
 const c=fixture(),groups=[{name:'A',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:8}]},{name:'B',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:8}]}],changes=[{name:'A',before:[{task:'X',hours:8}],after:[{task:'Y',hours:7},{task:'Pauze',hours:1}]}];
 const next=c.pbPersonnelOptimizationApply(groups,changes);assert.equal(next[0].attendance,8);assert.equal(next[0].tasks[0].task,'Y');assert.equal(groups[0].tasks[0].task,'X');assert.equal(next[1],groups[1]);
 assert.equal(c.pbPersonnelOptimizationApply([{...groups[0],tasks:[{task:'X',hours:7}]}],changes),null);
 assert.equal(c.pbPersonnelOptimizationApply(groups,[{...changes[0],after:[{task:'Y',hours:9}]}]),null);
});

 test('custom activity colors are consistent, unique, and order-independent',()=>{
 const c=fixture({tasks:['Autoclaven','Centrifuges','Nieuwe taak'],taskColors:[{task:'Autoclaven',color:'#123456'}]});
 assert.equal(c.pbPersonnelActivityColor('AUTOCLAVEN'),'#123456');
 assert.equal(c.pbPersonnelActivityColor('Centrifuges'),'#347cb5');
 const before=c.state.tasks.map(t=>[t,c.pbPersonnelActivityColor(t)]);c.state.tasks.reverse();
 for(const [t,color] of before)assert.equal(c.pbPersonnelActivityColor(t),color);
 assert.equal(new Set(before.map(x=>x[1])).size,before.length);
 });

test('90-day forecast uses deterministic hours without allocating time slots',()=>{
 assert.doesNotMatch(block,/shortagePrefix|breakLoad/);


 const people=Array.from({length:6},(_,i)=>({name:'P'+i,id:String(i),active:true,role:i%2?'X':'Y'}));
 const overrides={people,tasks:['X','Y','Pauze','Schoonmaak'],qualifications:people.flatMap(p=>['X','Y'].map(task=>({name:p.name,task,level:'Zelfstandig'}))),minimum:[{task:'X',morning:2,planMode:'flex',planHours:3},{task:'Y',morning:2,planMode:'flex',planHours:2}],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:.5}]};
 const a=fixture(structuredClone(overrides)),b=fixture(structuredClone(overrides));
 assert.equal(JSON.stringify(a.pbPersonnelHourPlans(a.pbPersonnelPlan('2026-12-01'))),JSON.stringify(b.pbPersonnelHourPlans(b.pbPersonnelPlan('2026-12-01'))));
 const server=source.slice(source.indexOf('function pbServerForecast'),source.indexOf('async function getBootstrap',source.indexOf('function pbServerForecast')));
 assert.doesNotMatch(server,/breakLoad|shortagePrefix|\.windows/);
 const run=vm.runInNewContext(server+';pbServerForecast;',{}),state={...structuredClone(overrides),sessions:{},vacations:[],settings:{morning:'06:00',afternoon:'14:00',night:'22:00'}};
 for(const n of state.minimum){n.afternoon=n.morning;n.night=n.morning;}
 const forecast=run(state,'range','2026-12-01',90);assert.equal(forecast.plans.length,90);assert.ok(forecast.plans.some(p=>p.hourPlan?.rows.length===6));
});


test('Trainees can use the entire supervised process window without losing the shared tasks',()=>{
 for(const mode of ['full','fixed','flex','max']){
  const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],taskDefaults:[{task:'Pauze',hours:0.5},{task:'Schoonmaak',hours:1}],
   minimum:[{task:'X',morning:1,planMode:mode,planHours:mode==='max'?4:6.5}],
   qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'B',task:'X',level:'In opleiding'}]});
  const p=c.pbPersonnelPlan('2026-12-01'),plan=c.pbPersonnelHourPlans(p),mentor=plan.rows.find(r=>r.name==='A'),r=plan.rows.find(r=>r.name==='B');
  assert.equal(r?.mentor,'A',mode);assert.ok(r.reviewOnly);
  assert.equal(r.tasks.find(t=>t.task==='X').hours,mode==='max'?4:6.5);
  assert.equal(r.unassigned,0,mode);assert.equal(r.tasks.reduce((n,t)=>n+t.hours,0),8);
  assert.equal(r.tasks.find(t=>t.task==='Pauze').hours,.5);
  assert.equal(r.windows,undefined);assert.ok(r.tasks.find(t=>t.task==='X').hours<=mentor.tasks.find(t=>t.task==='X').hours);



  assert.ok(!plan.warnings.some(w=>w.includes('B: opleiding vereist handmatige controle')));
 }
});
test('An unrelated shortage does not suppress valid supervision or turn a trainee into a replacement',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'B',task:'X',level:'In opleiding'}]});
 const p=c.pbPersonnelPlan('2026-12-01');
 assert.equal(p.shortages[0].task,'Y');
 assert.equal(c.pbPersonnelHourPlans(p).rows.find(r=>r.name==='B')?.mentor,'A');
 const absent=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:0,absenceType:'ziek',absenceHours:8,tasks:[]}]);
 assert.ok(absent.shortages.some(n=>n.task==='X'));
 assert.ok(!c.pbPersonnelHourPlans(absent).rows.some(r=>r.mentor||r.tasks.some(t=>t.task==='X')));
});
test('A dated vacation shift remains excluded even when the daily record is absent',()=>{
 const c=fixture({vacations:[{personId:'a',applied:['2026-12-01_0'],hours:8}]});
 assert.deepEqual(Array.from(c.pbPersonnelPlan('2026-12-01').unavailable),['A']);
 assert.ok(!c.pbPersonnelPlan('2026-12-02').unavailable.length);
});
test('Partial capacity is counted exactly once on the shift card and never shown as extra unplanned hours',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});c.esc=String;
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:4,absenceType:'geen',availabilityStart:'08:00',availabilityEnd:'12:00',tasks:[]},{name:'B',attendance:8,absenceType:'geen',tasks:[]}]);
 const plan=c.pbPersonnelHourPlans(p),out=c.pbPersonnelHoursTable(p,plan);
 assert.ok(out.includes('4 u / 4 u'));
 assert.ok(out.includes('12 / 12 u'));
 assert.ok(!out.includes('Niet ingepland')&&!out.includes('Nog te verdelen'));
});

test('Overblijvende uren gaan ook naar een gekwalificeerd proces met alleen gewenste bezetting',()=>{
 const c=fixture({people:[{name:'A',active:true,role:'X'}],tasks:['X','Y','Pauze','Schoonmaak'],
  minimum:[{task:'X',morning:1,planMode:'max',planHours:5},{task:'Y',morningDesired:1,planMode:'flex',planHours:4}],
  taskDefaults:[{task:'X',hours:2},{task:'Y',hours:6},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const plan=()=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01')).rows[0];
 const row=plan();
 assert.equal(row.tasks.find(t=>t.task==='Y')?.hours,1.5);
 assert.equal(row.tasks.find(t=>t.task==='X').hours,5);
 assert.equal(row.unassigned,0);
 c.state.taskDefaults.find(t=>t.task==='X').hours=7;
 assert.equal(plan().tasks.find(t=>t.task==='X').hours,5);
 assert.equal(plan().tasks.find(t=>t.task==='Y').hours,1.5);
 c.state.qualifications.find(q=>q.task==='Y').level='In opleiding';
 assert.ok(!plan().tasks.some(t=>t.task==='Y'));
});

test('Een onoplosbaar tekort blokkeert geen andere gewenste inzet',()=>{
 const c=fixture({people:[{name:'B',active:true}],tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'Y',morning:1},{task:'X',morningDesired:1}]});
 const p=c.pbPersonnelPlan('2026-12-01');
 assert.equal(p.status,'Tekort');
 assert.equal(p.assignments[0].task,'X');
 assert.equal(p.assignments[0].reason,'Gewenste bezetting');
});

test('Twee zelfstandige medewerkers leveren voldoende uren zonder tijdschema',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,morningDesired:2,planMode:'full'}],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const day=c.pbForecastCalendarPlans('2026-12-01',1)[0],plan=day.hourPlan;
 assert.equal(day.status,'Voldoende');
 assert.equal(plan.coverage[0].creditedHours,13);
 assert.equal(plan.coverage[0].missingHours,0);
 for(const row of plan.rows){
  assert.equal(row.tasks.find(t=>t.task==='X').hours,6.5);
  assert.equal(row.tasks.find(t=>t.task==='Schoonmaak').hours,1);
  assert.equal(row.windows,undefined);




 }
});

test('Een leerling is geen reserve voor pauze en schoonmaak in de prognose en afdruk',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,planMode:'full'}],
  qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'B',task:'X',level:'In opleiding'}],
  taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 c.esc=String;c.pDate=String;c.names=['Ochtend','Middag','Nacht','Vrij'];
 const day=c.pbForecastCalendarPlans('2026-12-01',1)[0];
 assert.equal(day.status,'Tekort');
 assert.equal(day.hourPlan.coverage[0].missingHours,1.5);
 assert.equal(day.hourPlan.coverage[0].projectedHours,1.5);
 const pdf=c.pbPersonnelForecastPrintBody([day]);
 assert.match(pdf,/<strong>1<\/strong><span>Tekort<\/span>/);
 assert.match(pdf,/X.{0,30}1,5/);
});

test('Deeltijd met bestaande uren blijft zichtbaar en telt nooit als volledige kracht',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});c.esc=String;
 const groups=[{name:'A',attendance:4,absenceType:'verlof',absenceHours:4,tasks:[{task:'Y',hours:3},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:.5}]}];
 const before=JSON.stringify(groups),p=c.pbPersonnelPlan('2026-12-01',groups),plan=c.pbPersonnelHourPlans(p);
 assert.equal(p.existing.find(x=>x.name==='A')?.tasks[0].hours,3);
 assert.equal(p.registered.find(n=>n.task==='Y').hours,3);
 assert.equal(p.people.length,1);
 assert.equal(p.credited.length,0);
 assert.ok(!plan.rows.some(x=>x.name==='A'));
 const out=c.pbPersonnelHoursTable(p,plan);
 assert.ok(out.includes('4 u / 4 u')&&out.includes('12 / 12 u'));
 assert.equal(JSON.stringify(groups),before);
});

test('Een bevoegde reserve kan flexibele uren verschuiven naar een tekort',()=>{
 const cfg={tasks:['X','Y','Pauze','Schoonmaak'],people:[{name:'B',active:true,role:'X'},{name:'A',active:true,role:'Y'}],
  minimum:[{task:'X',morning:1,planMode:'flex',planHours:8},{task:'Y',morningDesired:1}],
  taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]};
 const c=fixture(cfg);
 const day=()=>c.pbForecastCalendarPlans('2026-12-01',1)[0];
 const gap=()=>day().hourPlan.coverage[0].missingHours;
 assert.equal(gap(),0);
 assert.equal(day().hourPlan.rows.find(r=>r.name==='A').tasks.find(t=>t.task==='Y').hours,5);
 c.state.minimum[1].planMode='full';
 assert.equal(gap(),1.5);
 c.state.minimum[1].planMode='fixed';c.state.minimum[1].planHours=6.5;
 assert.equal(gap(),1.5);
 delete c.state.minimum[1].planMode;
 c.state.qualifications=c.state.qualifications.filter(q=>q.name!=='A'||q.task!=='X');
 assert.equal(gap(),1.5);
});
test('Vier vastgezette uren blijven staan bij herberekening en zijn geen tijdschema',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1},{task:'Y',morningDesired:1}]});
 const pins=[{name:'A',task:'X',hours:4}];
 for(const strategy of ['optimal','fair','training']){
  const p=c.pbPersonnelPlan('2026-12-01',[],{strategy,pins}),plan=c.pbPersonnelHourPlans(p),row=plan.rows.find(r=>r.name==='A');
  assert.equal(row.tasks.find(t=>t.task==='X').hours,4);
  assert.equal(row.tasks.find(t=>t.task==='Y').hours,2.5);
  assert.ok(row.why.some(x=>x.includes('vastgezet')));
  assert.equal(plan.errors.length,0);
  assert.equal(row.windows,undefined);
 }
});
test('Conflicterende vaste uren blokkeren overnemen ook na uitval of intrekking',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'Y',morning:1,planMode:'max',planHours:4}]});
 const check=(name,hours)=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01',[],{pins:[{name,task:'Y',hours}]})).errors.length;
 assert.equal(check('A',4),0);assert.ok(check('A',5));assert.ok(check('B',3));assert.ok(check('A',9));
 c.state.people[0].active=false;assert.ok(check('A',4));
});
test('Eerlijke verdeling weegt de verhouding tot gewerkte uren en negeert oudere diensten',()=>{
 const c=fixture({minimum:[{task:'X',morning:1}],sessions:{one:{date:'2026-11-27',rows:[{name:'A',tasks:[{task:'X',hours:3},{task:'Y',hours:1}]},{name:'B',tasks:[{task:'X',hours:4},{task:'Y',hours:4}]}]},old:{date:'2026-09-10',rows:[{name:'B',tasks:[{task:'X',hours:99}]}]}}});
 const plan=strategy=>c.pbPersonnelPlan('2026-12-01',[],{strategy}).assignments[0];
 assert.equal(plan('optimal').name,'A');assert.equal(plan('fair').name,'B');assert.equal(plan('fair').share,50);
});
test('Opleidingsgericht kiest begeleiding boven extra gewenste inzet, nooit boven minima',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1},{task:'Y',morningDesired:1}],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'B',task:'Y',level:'Zelfstandig'},{name:'B',task:'X',level:'In opleiding'}]});
 const b=strategy=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01',[],{strategy})).rows.find(r=>r.name==='B');
 assert.ok(!b('optimal').mentor);assert.equal(b('training').mentor,'A');c.state.minimum[1].morning=1;assert.ok(!b('training').mentor);
});
test('Zes mensen geven 39 procesuren voor 36 uur vraag, maar geen reserve bij ontbrekende kwalificatie',()=>{
 const people=Array.from({length:6},(_,i)=>({name:'P'+i,active:true}));
 const c=fixture({people,tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:6,planMode:'flex',planHours:6}],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}],qualifications:people.map(p=>({name:p.name,task:'X',level:'Zelfstandig'}))});
 const day=()=>c.pbForecastCalendarPlans('2026-12-01',1)[0].hourPlan;
 assert.deepEqual({...day().balance},{available:48,breaks:3,cleaning:6,process:39,required:36,reserve:3,missing:0});
 c.state.qualifications.pop();assert.equal(day().status,'Tekort');assert.ok(day().balance.missing>0);
});
test('Deeltijd zonder kloktijden is mogelijk na bevestigde aanwezigheid',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak']});
 const p=c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:4,absenceType:'geen',tasks:[]}]);
 const plan=c.pbPersonnelHourPlans(p);
 assert.ok(plan.rows.find(r=>r.name==='A').partialReady);
 assert.equal(plan.balance.available,12);assert.ok(plan.rows.every(r=>!r.windows));
});
test('Uitval benut bevestigde vrije capaciteit zonder te schrijven of onzekere inzet toe te zeggen',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1}]});
 const groups=[{name:'B',attendance:0,absenceType:'ziek',absenceHours:8,tasks:[]},{name:'A',attendance:8,absenceType:'geen',tasks:[{task:'',hours:''}]}];
 const before=JSON.stringify(groups);
 const result=c.pbPersonnelOptimization('2026-12-01',groups);
 assert.equal(JSON.stringify(groups),before);
 assert.equal(result.changes.length,1);assert.equal(result.changes[0].name,'A');
 const updated=c.pbPersonnelOptimizationApply(groups,result.changes);
 assert.equal(updated[0],groups[0]);assert.equal(updated[1].tasks.find(t=>t.task==='X').hours,6.5);
 groups[1].attendance='';assert.equal(c.pbPersonnelOptimization('2026-12-01',groups).changes.length,0);
});

test('planning roles exclude tasks without removing qualifications and allow date-specific operator duties',()=>{
 const c=fixture({people:[{name:'A',active:true,role:'X',planningRole:'supervisor',planningRoleOverrides:{'2026-12-02':'operator'}},{name:'B',active:true,role:'Y',planningRole:'second'}],
 tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,supervisorLimit:0,secondLimit:2},{task:'Y',morning:1}],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 assert.equal(c.pbPersonnelRoleCap({name:'A'},'X','2026-12-01'),0);
 assert.equal(c.pbPersonnelRoleCap({name:'A'},'X','2026-12-02'),Infinity);
 assert.equal(c.pbPersonnelRoleCap({name:'B'},'X','2026-12-01'),200);
 const p=c.pbPersonnelPlan('2026-12-01',null,{pins:[{name:'A',task:'X',hours:3.5}]}),plan=c.pbPersonnelHourPlans(p);
 assert.ok(!plan.rows.find(r=>r.name==='A').tasks.some(t=>t.task==='X'));
 assert.ok(plan.errors.length);
 assert.ok((plan.rows.find(r=>r.name==='B').tasks.find(t=>t.task==='X')?.hours||0)<=2);
 assert.ok(c.state.qualifications.some(q=>q.name==='A'&&q.task==='X'&&q.level==='Zelfstandig'));
 const next=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-02',null,{pins:[{name:'A',task:'X',hours:3.5}]}));
 assert.equal(next.rows.find(r=>r.name==='A').tasks.find(t=>t.task==='X')?.hours,3.5);
});
test('role limits hold for production order allocation and mandatory break stays available',()=>{
 const c=fixture({people:[{name:'A',active:true,role:'X',planningRole:'supervisor'}],tasks:['X','Y','Pauze','Schoonmaak'],
 minimum:[{task:'X',morning:1,supervisorLimit:1},{task:'Y',morning:1,supervisorLimit:0},{task:'Schoonmaak',supervisorLimit:0},{task:'Pauze',supervisorLimit:0}],
 productionDays:{'2026-12-01':{needs:{X:6,Y:4},warnings:[]}},taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const plan=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01')),row=plan.rows.find(r=>r.name==='A');
 assert.equal(row.tasks.find(t=>t.task==='X')?.hours,1);
 assert.ok(!row.tasks.some(t=>t.task==='Y'||t.task==='Schoonmaak'));
 assert.equal(row.tasks.find(t=>t.task==='Pauze')?.hours,.5);
 assert.ok(plan.coverage.find(g=>g.task==='X').missingHours>0);
});

test('parallel responsibility is separate from attendance and process coverage, requires eligibility and respects role caps',()=>{
 const c=fixture({people:[{name:'A',active:true,role:'X',planningRole:'supervisor'}],tasks:['X','Y','Pauze','Schoonmaak'],
 minimum:[{task:'X',morning:1,planMode:'fixed',planHours:4,parallelTask:'Y'},{task:'Y',morning:1,supervisorLimit:2}],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const plan=()=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:4},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:3.5}]}]));
 let result=plan();
 assert.equal(result.parallelResponsibilities[0].task,'Y');
 assert.equal(result.parallelResponsibilities[0].hours,2);
 assert.equal(result.coverage.find(g=>g.task==='Y').creditedHours,0);
 assert.equal(result.balance.available,8);
 c.state.minimum[1].supervisorLimit=0;assert.equal(plan().parallelResponsibilities,undefined);
 c.state.minimum[1].supervisorLimit=2;c.state.qualifications.find(q=>q.name==='A'&&q.task==='Y').level='In opleiding';assert.equal(plan().parallelResponsibilities,undefined);
});
test('redistribution comparison counts only confirmed work actually adopted, not unconfirmed proposals',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,planMode:'flex',planHours:4},{task:'Y',morning:1,planMode:'flex',planHours:4}],taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const groups=[{name:'A',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:2.5},{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:5}]},{name:'B',attendance:'',absenceType:'geen',tasks:[]}];
 const before=JSON.stringify(groups),r=c.pbPersonnelOptimization('2026-12-01',groups);
 assert.equal(JSON.stringify(groups),before);
 assert.ok(r.changes.every(x=>x.name==='A'));
 const actual=r.changes[0]?.after||groups[0].tasks;
 for(const g of r.comparison)assert.equal(g.after,Math.max(0,g.requiredHours-actual.filter(t=>t.task===g.task).reduce((n,t)=>n+t.hours,0)));
});

test('qualified chain repair moves work across two employees without increasing another deficit',()=>{
 const c=fixture({tasks:['X','Y','Z','Pauze','Schoonmaak'],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'A',task:'Y',level:'Zelfstandig'},{name:'B',task:'Y',level:'Zelfstandig'}],
 minimum:[{task:'X',morning:1,planMode:'flex',planHours:4,priority:1},{task:'Y',morning:1,planMode:'flex',planHours:6.5,priority:2}],
 taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const p=c.pbPersonnelPlan('2026-12-01');p.assignments=[{name:'A',task:'Y'},{name:'B',task:'Z'}];
 const plan=c.pbPersonnelHourPlans(p),a=plan.rows.find(r=>r.name==='A'),b=plan.rows.find(r=>r.name==='B');
 assert.equal(plan.coverage.find(g=>g.task==='X').missingHours,0);
 assert.equal(plan.coverage.find(g=>g.task==='Y').missingHours,0);
 assert.equal(a.tasks.find(t=>t.task==='X').hours,4);
 assert.ok(!b.tasks.some(t=>t.task==='X'));
 for(const r of [a,b]){assert.equal(r.tasks.reduce((n,t)=>n+t.hours,0),8);assert.equal(r.tasks.find(t=>t.task==='Pauze').hours,.5);assert.ok(r.tasks.find(t=>t.task==='Schoonmaak').hours>=1);}
 c.state.people[0].planningRole='supervisor';c.state.minimum[0].supervisorLimit=0;
 const restricted=c.pbPersonnelHourPlans(p);
 assert.equal(restricted.coverage.find(g=>g.task==='X').missingHours,4);
 assert.ok(!restricted.rows.some(r=>r.tasks.some(t=>t.task==='X')));
});
test('chain repair uses otherwise unassigned time without changing fixed process hours',()=>{
 const c=fixture({people:[{id:'a',name:'A',active:true,role:'X'}],tasks:['X','Y','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,planMode:'fixed',planHours:4},{task:'Y',morning:1,planMode:'max',planHours:2}],
 taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const p=c.pbPersonnelPlan('2026-12-01'),plan=c.pbPersonnelHourPlans(p),r=plan.rows.find(r=>r.name==='A');
 assert.equal(r.tasks.find(t=>t.task==='X').hours,4);
 assert.ok((r.tasks.find(t=>t.task==='Y')?.hours||0)<=2);
 assert.equal(r.tasks.find(t=>t.task==='Pauze').hours,.5);
 assert.equal(r.tasks.reduce((n,t)=>n+t.hours,0),8);
});

test('role limits hold in the standard planner and mandatory break stays available',()=>{
 const c=fixture({people:[{name:'A',active:true,role:'X',planningRole:'supervisor'}],tasks:['X','Y','Pauze','Schoonmaak'],
 minimum:[{task:'X',morning:1,supervisorLimit:1},{task:'Y',morning:1,supervisorLimit:0},{task:'Schoonmaak',supervisorLimit:0},{task:'Pauze',supervisorLimit:0}],
 taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const plan=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01')),row=plan.rows.find(r=>r.name==='A');
 assert.equal(row.tasks.find(t=>t.task==='X')?.hours,1);
 assert.ok(!row.tasks.some(t=>t.task==='Y'||t.task==='Schoonmaak'));
 assert.equal(row.tasks.find(t=>t.task==='Pauze')?.hours,.5);
 assert.ok(plan.coverage.find(g=>g.task==='X').missingHours>0);
});


test('Supervisor combineert Autoclaaf met Leiding zonder dubbele uren of inzet bij Centrifuges',()=>{
 const tasks=['Autoclaaf','Leiding','Centrifuges','Pauze','Schoonmaak'];
 const c=fixture({tasks,people:[{name:'A',active:true,role:'Autoclaaf',planningRole:'supervisor'}],
 qualifications:tasks.map(task=>({name:'A',task,level:'Zelfstandig'})),
 minimum:[{task:'Autoclaaf',morning:1,planMode:'fixed',planHours:4,parallelTask:'Leiding'},
 {task:'Leiding',morning:0,supervisorLimit:4},{task:'Centrifuges',morning:1,supervisorLimit:0}],
 taskDefaults:[{task:'Pauze',hours:.5},{task:'Schoonmaak',hours:1}]});
 const plan=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 const row=plan.rows.find(r=>r.name==='A');
 assert.equal(row.tasks.some(t=>t.task==='Centrifuges'),false);
 assert.ok(plan.coverage.find(g=>g.task==='Centrifuges').missingHours>0);
 assert.equal(plan.balance.available,8);
 assert.equal(plan.parallelResponsibilities.find(r=>r.task==='Leiding').hours,4);
 assert.ok(row.tasks.reduce((n,t)=>n+t.hours,0)<=8);
});


test('optimal desired staffing prioritizes explicit preference and fixed work over process rank, but minimum wins',()=>{
 const c=fixture({people:[{name:'A',id:'a',active:true,role:'X'}],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'A',task:'Y',level:'Zelfstandig'}],minimum:[{task:'X',morningDesired:1,priority:5},{task:'Y',morningDesired:1,priority:2}]});
 const task=()=>c.pbPersonnelPlan('2026-12-01').assignments[0].task;
 assert.equal(task(),'X');
 c.state.qualifications[1].preferred=true;assert.equal(task(),'Y');
 c.state.qualifications[1].preferred=false;c.state.minimum[1].morning=1;assert.equal(task(),'Y');
 c.state.minimum[1].morning=0;c.state.qualifications[0].level='Niet inzetbaar';assert.equal(task(),'Y');
});
test('optimal desired staffing preserves coverage when only one employee can fill a post',()=>{
 const c=fixture({people:[{name:'A',id:'a',active:true,role:'X'},{name:'B',id:'b',active:true,role:'X'}],qualifications:[{name:'A',task:'X',level:'Zelfstandig',preferred:true},{name:'A',task:'Y',level:'Zelfstandig'},{name:'B',task:'X',level:'Zelfstandig'}],minimum:[{task:'X',morningDesired:1,priority:5},{task:'Y',morningDesired:1,priority:2}]});
 const p=c.pbPersonnelPlan('2026-12-01');
 assert.equal(p.assignments.find(a=>a.name==='B').task,'X');
 assert.equal(p.assignments.find(a=>a.name==='A').task,'Y');
});

test('Reserve fills only residual minimum hours, never desired staffing or unqualified work',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,morningDesired:2,operatorLimit:'shortage',planMode:'flex',planHours:3}]});
 const plan=()=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 let h=plan();
 assert.equal(h.coverage[0].creditedHours,3);
 assert.notEqual(h.status,"Tekort");
 assert.equal(h.errors.length,0);
 assert.match(h.rows.flatMap(r=>r.why).join(),/alleen bij tekort/);
 c.state.people[1].planningRole='second';
 h=plan();
 assert.equal(h.rows.find(r=>r.name==='A').tasks.some(x=>x.task==='X'),false);
 c.state.people[1].active=false;
 c.state.qualifications[0].level='In opleiding';
 assert.equal(plan().coverage[0].creditedHours,0);
 c.state.qualifications[0].level='Zelfstandig';
 c.state.minimum[0].operatorLimit=1;
 assert.equal(plan().coverage[0].creditedHours,1);
 c.state.minimum[0].operatorLimit=0;
 assert.equal(plan().coverage[0].creditedHours,0);
});

test('Matrix keeps operational leadership with the shift lead and never adds process credit',()=>{
 const c=fixture({tasks:['X','Y','Leiding','Pauze','Schoonmaak'],minimum:[{task:'X',morning:2,parallelTasks:['Y','Leiding']},{task:'Y',morning:0}]});
 c.state.people[0].planningRole='supervisor';
 c.state.settings.leadership={targetHours:2,minimumHours:1,autoReplace:true};
 const h=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 assert.equal(h.balance.leadership,2);
 assert.equal(h.parallelResponsibilities.length,2);
 assert.ok(h.parallelResponsibilities.every(r=>r.name==='A'));
 assert.equal(h.coverage.length,1);
 assert.equal(h.balance.available,16);
 for(const r of h.rows)assert.equal(r.tasks.reduce((n,x)=>n+x.hours,0),8);
});

test('Staffing cap counts distinct workers, including pins, existing work and reserves',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,maxStaff:1}]});
 const plan=(groups=null,pins=[])=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01',groups,{pins}));
 const assigned=h=>h.rows.filter(r=>r.tasks.some(t=>t.task==='X'));
 assert.equal(assigned(plan()).length,1);
 assert.equal(assigned(plan(null,[{name:'B',task:'X',hours:2}]))[0].name,'B');
 assert.equal(assigned(plan([{name:'B',attendance:8,absenceType:'geen',tasks:[{task:'X',hours:2}]}])).length,0);
 c.state.minimum=[{task:'X',morning:1,morningDesired:1,limitDesired:true,operatorLimit:'shortage'}];
 assert.equal(assigned(plan()).length,1);
 c.state.minimum[0].limitDesired=false;
 assert.equal(assigned(plan()).length,2);
});
test('Window is inclusive, shift specific and preserves source norms and unmet production demand',()=>{
 const w={start:'2026-12-01',end:'2026-12-02',shift:'morning',off:true,min:0,desired:0,reason:'Fictieve storing'};
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,staffWindow:w}]});
 const h=d=>c.pbPersonnelHourPlans(c.pbPersonnelPlan(d));
 assert.equal(h(w.start).coverage.length,0);
 assert.ok(h(w.end).warnings.some(t=>t.includes(w.reason)));
 assert.equal(h('2026-12-03').coverage.length,1);
 w.shift='night';assert.equal(h(w.start).coverage.length,1);
 w.shift='all';w.off=false;w.min=w.desired=2;
 assert.equal(h(w.start).coverage[0].requiredHours,16);
 w.off=true;w.min=w.desired=0;
 c.state.productionDays={[w.start]:{needs:{X:3},warnings:[]}};
 assert.equal(h(w.start).coverage[0].missingHours,3);
 assert.equal(c.state.minimum[0].morning,1);
});

test('Configured half-hour cleaning still leaves seven hours and is counted once',()=>{
 const c=fixture({tasks:['X','Y','Pauze','Schoonmaak'],taskDefaults:[{task:'Schoonmaak',hours:.5}]});
 const h=c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 for(const r of h.rows){
  assert.equal(r.tasks.filter(x=>x.task==='Schoonmaak').length,1);
  assert.equal(r.tasks.find(x=>x.task==='Schoonmaak').hours,.5);
  assert.equal(r.tasks.find(x=>['X','Y'].includes(x.task)).hours,7);
 }
});
test('Range protects per-worker minimum and maximum across pins, orders, shortages and role caps',()=>{
 const rule={task:'X',morning:1,planMode:'range',planHours:2,planUpper:4};
 const c=fixture({people:[{name:'A',active:true,role:'X'}],tasks:['X','Pauze','Schoonmaak'],minimum:[rule]});
 const h=(pins=[])=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01',[],{pins}));
 const x=()=>h().coverage[0].creditedHours;
 assert.equal(h().coverage[0].requiredHours,2);
 assert.equal(x(),4);
 for(const hours of [1.99,4.01])assert.ok(h([{name:'A',task:'X',hours}]).errors.length);
 for(const hours of [2,3,4])assert.equal(h([{name:'A',task:'X',hours}]).errors.length,0);
 rule.operatorLimit=1.5;assert.equal(x(),0);
 rule.operatorLimit='shortage';assert.equal(x(),2);
 c.state.productionDays={'2026-12-01':{needs:{X:1},warnings:[]}};
 assert.equal(x(),0);assert.equal(h().balance.missing,1);
 c.state.productionDays['2026-12-01'].needs.X=5;
 assert.equal(x(),4);assert.equal(h().balance.missing,1);
 delete c.state.productionDays;delete rule.operatorLimit;delete rule.planUpper;
 rule.planMode='min';assert.equal(x(),6.5);
 rule.planHours=7;assert.equal(x(),0);
});

test('Explicit exclusions and trainees never supply independent hours even after the task loses its qualification requirement',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1}],qualifications:[{name:'A',task:'X',level:'In opleiding'},{name:'B',task:'X',level:'Nog niet inzetbaar'}]});
 c.pqTasks=()=>[];
 const day=()=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-01'));
 assert.equal(day().coverage[0].creditedHours,0);
 c.state.qualifications[1].level='Zelfstandig';
 const h=day();
 assert.equal(h.rows.find(r=>r.name==='A').mentor,'B');
 assert.equal(h.coverage[0].creditedHours,6.5);
});
test('Rank and temporary avoidance affect matching only during the inclusive window',()=>{
 const c=fixture({tasks:['X','Pauze','Schoonmaak'],minimum:[{task:'X',morning:1,maxStaff:1}]});
 c.state.qualifications[0].preferenceRank=2;
 c.state.qualifications[2].preferenceRank=1;
 c.state.qualifications[2].preferenceWindow={start:'2026-12-02',end:'2026-12-03',rank:0};
 const chosen=d=>c.pbPersonnelHourPlans(c.pbPersonnelPlan('2026-12-0'+d)).rows.find(r=>r.tasks.some(t=>t.task==='X')).name;
 assert.deepEqual([1,2,3,4].map(chosen),['B','A','A','B']);
 c.state.qualifications[2].level='In opleiding';
 assert.equal(chosen(4),'A');
});

test('Duty role labels and order distinguish responsibility from booked leadership hours',()=>{
 const c=fixture();c.esc=String;
 const p={date:'2026-12-01',duration:8,existing:[],people:[{name:'B',planningRole:'second'},{name:'C',planningRole:'operator'},{name:'A',planningRole:'supervisor'}],leadership:{name:'A',replacement:false}};
 const plan={rows:[{name:'C',tasks:[{task:'X',hours:8}]},{name:'B',tasks:[{task:'X',hours:8}]},{name:'A',tasks:[{task:'X',hours:6},{task:'Leiding',hours:2}]}]};
 let out=c.pbPersonnelHoursBars(p,plan);
 assert.ok(out.indexOf('<strong>A</strong>')<out.indexOf('<strong>B</strong>'));
 assert.ok(out.indexOf('<strong>B</strong>')<out.indexOf('<strong>C</strong>'));
 assert.match(out,/Supervisor · Verantwoordelijk voor de dienst/);
 assert.match(out,/2e man/);
 assert.ok(out.indexOf('<small>Leiding</small>')<out.indexOf('<small>X</small>'));
 assert.match(out,/8 u \/ 8 u/);
 p.leadership={name:'B',replacement:true};p.people=p.people.filter(x=>x.name!=='A');plan.rows=plan.rows.filter(x=>x.name!=='A');
 out=c.pbPersonnelHoursBars(p,plan);
 assert.ok(out.indexOf('<strong>B</strong>')<out.indexOf('<strong>C</strong>'));
 assert.match(out,/Waarnemend supervisor · Verantwoordelijk voor de dienst/);
 assert.equal(p.people[0].planningRole,'second');
 assert.equal(plan.rows[1].tasks[0].hours,8);
});

test('Roostervrij telt niet als verwacht of afwezig; wie toch uren heeft telt gewoon mee',()=>{
 const free=fixture({people:[{name:'A',id:'a',active:true,role:'X',rosterFree:['2026-12-01']},{name:'B',id:'b',active:true,role:'Y'}]});
 const p=free.pbPersonnelPlan('2026-12-01');
 assert.deepEqual([...p.rosterFree],['A']);
 assert.ok(!p.people.some(x=>x.name==='A')&&!p.unknown.includes('A')&&!p.unavailable.includes('A')&&!p.partial.includes('A'));
 assert.ok(!p.assignments.some(a=>a.name==='A'));
 const other=free.pbPersonnelPlan('2026-12-02');
 assert.equal(other.rosterFree.length,0);assert.ok(other.unknown.includes('A'),'andere datums blijven normaal');
 const came=free.pbPersonnelPlan('2026-12-01',[{name:'A',attendance:8,absenceType:'geen',tasks:[]}]);
 assert.equal(came.rosterFree.length,0);assert.ok(came.people.some(x=>x.name==='A'));
});
