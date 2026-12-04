import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.match(/const PAGE_TEMPLATE = (".*?");\n/)[1]);
const block=html.split('/* PB_PERSONNEL_START */')[1].split('/* PB_PERSONNEL_END */')[0];
function fixture(overrides={}){
 const people=[{name:'A',id:'a',active:true,role:'X'},{name:'B',id:'b',active:true,role:'Y'}];
 const state={people,tasks:['X','Y'],qualifications:[{name:'A',task:'X',level:'Zelfstandig'},{name:'A',task:'Y',level:'Zelfstandig'},{name:'B',task:'X',level:'Zelfstandig'}],minimum:[{task:'X',morning:1},{task:'Y',morning:1}],vacations:[],sessions:{},settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},...overrides};
 const c=vm.createContext({state,USER_ROLE:'admin',pbMay:()=>true,scheduled:()=>0,groupEmployees:r=>r,dataFor:()=>({rows:[]}),pqTasks:()=>['X','Y'],processTasks:()=>state.tasks,pbMinimumNorm:v=>v??'',pbEmployedOn:(p,d)=>p.active!==false&&(!p.startDate||d>=p.startDate)&&(!p.endDate||d<p.endDate),has:v=>v!==''&&v!=null,num:v=>Number(v)||0,addDays:(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10)});
 vm.runInContext(block,c);return c;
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
 assert.match(block,/e\.tasks=\[\{task:a\.task,hours:''\}\]/);
});

test('forecast renders a responsive dashboard with six chart bars and expandable days',()=>{
 const c=fixture();const controls=new Map(),app={innerHTML:'',querySelectorAll:()=>[]};
 Object.assign(c,{app,today:()=> '2026-12-01',names:['Ochtend','Middag','Nacht','Vrij'],fmt:d=>d,esc:v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),pagehead:t=>'<h1>'+t+'</h1>',footer:()=>'',document:{getElementById:id=>{if(!controls.has(id))controls.set(id,{});return controls.get(id);}}});
 Object.assign(c,{pbShiftCountdown:()=>({active:true,date:'2026-12-01',shift:0}),pbCycleStart:()=> '2026-11-30',pDate:d=>d});
 vm.runInContext(html.slice(html.indexOf('function pbSupervisorCycleKey(next){'),html.indexOf('async function renderSupervisorCentre(){')),c);
 c.renderPersonnelForecast();
 assert.match(app.innerHTML,/Huidige cyclus · 2026-11-30 t\/m 2026-12-09/);
 assert.equal((app.innerHTML.match(/class="pb-cycle-column(?: pb-cycle-current)?"/g)||[]).length,6);
 assert.equal((app.innerHTML.match(/<details class="pb-fc-day/g)||[]).length,6);
 assert.match(app.innerHTML,/aria-current="true"[^>]*aria-label="2026-12-01/);
 assert.match(app.innerHTML,/aria-label="2026-11-30/);
 assert.match(app.innerHTML,/id="pb-forecast-start"[^>]*disabled/);
 controls.get('pb-forecast-horizon').onchange({target:{value:'30'}});
 assert.match(app.innerHTML,/class="pb-fc-kpis"/);
 assert.match(app.innerHTML,/Verwachte bezetting/);
 assert.equal((app.innerHTML.match(/class="pb-cycle-column(?: pb-cycle-current)?"/g)||[]).length,6);
 assert.equal((app.innerHTML.match(/<details class="pb-fc-day/g)||[]).length,30);
 assert.doesNotMatch(app.innerHTML,/<table|tablewrap/);
 assert.match(app.innerHTML,/0 bevestigd/);
 assert.match(app.innerHTML,/2 \/ 2 beschikbaar\/norm/);
 controls.get('pb-fc-next').onclick();assert.match(app.innerHTML,/Dienst 7–12 van 30/);
 assert.match(html,/\.pb-fc-kpis\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
});
