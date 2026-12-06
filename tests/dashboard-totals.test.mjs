import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {appHtml} from './app-html.mjs';import {buildTestState} from '../staging-fixtures.js';import {pbReportCore} from '../worker.js';
const html=appHtml(readFileSync(new URL('../worker.js',import.meta.url),'utf8'));
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
function dashboard(rows){const state=buildTestState(new Date('2026-11-26T12:00Z'));const ctx={state,...pbReportCore,pbEmployedOn:(p,d)=>p.active&&(!p.startDate||d>=p.startDate),isAbsence:t=>['Ziek','Verlof','Overig afwezig'].includes(t),isOvertime:t=>t==='Overwerk'};return vm.runInNewContext(slice('function groupEmployees(rows){','function employeeTotals(')+slice('function employeeTotals(e){','function flatEmployees(')+slice('function pbControlCheck(','function controlRows(')+slice('function calcRows(','function shiftProgress(')+';calcRows('+JSON.stringify(rows)+',"2026-11-01",0)',ctx);}
const baseline=()=>buildTestState(new Date('2026-11-26T12:00Z')).sessions['2026-11-01_0'].rows;
test('Dashboard telt ontbrekende Operators en procesurenafwijkingen',()=>{assert.equal(dashboard([]).missing,5);let r=baseline();r[0].hours=6;assert.equal(dashboard(r).missing,1);});
test('Vijf aanwezigen tellen eenmaal bij meerdere werkzaamheden; overwerk blijft apart',()=>{let r=baseline();r[0].hours=3;r.push({...r[0],attendance:'',hours:5});r.push({name:r[0].name,attendance:'',task:'Overwerk',hours:2});const n=dashboard(r);assert.equal(n.people,5);assert.equal(n.attendance,40);assert.equal(n.process,40);assert.equal(n.missing,0);});
test('Volledige afwezigheid telt niet aanwezig, andere ploeg telt niet bij Ploeg B',()=>{let r=baseline();Object.assign(r[0],{attendance:0,task:'',hours:'',absenceType:'ziek',absenceHours:8});let n=dashboard(r);assert.equal(n.people,4);assert.equal(n.attendance,32);assert.equal(n.missing,0);r=baseline();Object.assign(r[0],{attendance:5,hours:5,absenceType:'andereploeg',absenceHours:3});n=dashboard(r);assert.equal(n.attendance,37);assert.equal(n.process,37);assert.equal(n.missing,0);});
test('Gesloten dienst schakelt invoer uit; afsluitlink beschermt lopende wijzigingen',()=>{assert.ok(html.includes("state.shiftLocks?.[editorContext.date+'_'+editorContext.shift]"));assert.ok(html.includes('el.disabled=true'));const close=html.slice(html.indexOf("const closeButton=e.target.closest('[data-control-close]')"));assert.ok(close.indexOf("if(dirty){")>=0);assert.ok(close.indexOf("if(dirty){")<close.indexOf("if(state.shiftDrafts?.[closeButton.dataset.controlClose])"));assert.match(close,/if\(dirty\)\{showToast\([^;]+;return;\}/);assert.match(close,/if\(state\.shiftDrafts\?\.\[closeButton\.dataset\.controlClose\]\)\{if\(PB_OWNER\)try\{await pbManageShiftDrafts/);assert.match(close,/else showToast\('Publiceer eerst het dienstconcept met Dienst opslaan\.',true\);return;\}/);});

test('Live statistieklabels volgen de gewijzigde waarden voor schermlezers',()=>{const nodes=Array.from({length:4},()=>({textContent:'oud',closest(){return this},setAttribute(k,v){this[k]=v}}));const code=html.slice(html.indexOf('if(editorContext){const live=calcRows'),html.indexOf('\n}',html.indexOf('if(editorContext){const live=calcRows')));vm.runInNewContext(code,{editorContext:{date:'2026-11-25',shift:2},editorRows:[],flatEmployees:x=>x,calcRows:()=>({people:4,attendance:29,process:29,missing:1}),hours:String,document:{querySelectorAll:()=>nodes}});assert.equal(nodes[1]['aria-label'],'Aanwezigheidsuren: 29 u');assert.equal(nodes[3]['aria-label'],'Registraties onvolledig: 1');assert.equal(nodes[3].textContent,1);});

test('Supervisor-dashboard groups forecast and action centre, without detailed system status',()=>{
 const centre=slice('async function renderSupervisorCentre(){','function render(){');
 assert.ok(centre.includes("host.classList.add('pb-supervisor-compact')"));
 assert.ok(centre.includes('pb-supervisor-panels'));
 assert.ok(centre.indexOf('pb-supervisor-panels')<centre.indexOf('<h2>Personeelsprognose</h2>'));
 assert.ok(centre.indexOf('<h2>Actiecentrum</h2>')<centre.indexOf('pb-centre-settings'));
 assert.ok(centre.includes('Dashboard aanpassen'));
 assert.doesNotMatch(centre,/<h2>Systeemstatus<\/h2>|data\.checks/);
 assert.ok(html.includes('"system-status":"/system-status"'));
 assert.ok(html.includes('.pb-supervisor-panels:not(.pb-supervisor-single){grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}'));
 assert.ok(html.includes('.pb-supervisor-compact .pb-centre-kpis{grid-template-columns:repeat(6,minmax(0,1fr))}'));
});

test('Supervisor forecast uses the six scheduled days of one cycle, including past days and midnight shift identity',()=>{
 const ctx=vm.createContext({today:()=> '2026-12-05',names:['Ochtend','Middag','Nacht','Vrij'],esc:String,pbForecastColor:()=> '#23915b',pbPersonnelHourPlans:()=>({rows:[],warnings:[]})});
 vm.runInContext(slice('function scheduled(d){','function shiftDate()')+slice('function addDays(d,n){','\n')+slice('function pbCycleStart(date){','\n')+
 'function pbPersonnelPlan(date){return {date,k:scheduled(date),people:Array(5).fill({}),required:2,status:"Voldoende"};}'+slice('function pbSupervisorCycleKey(next){','async function renderSupervisorCentre(){'),ctx);
 const cycle=vm.runInContext("pbSupervisorCycle('2026-12-04',{active:true,date:'2026-12-04',shift:2})",ctx);
 assert.equal(cycle.start,'2026-11-30');assert.equal(cycle.end,'2026-12-09');
 assert.equal(Array.from(cycle.plans,p=>p.date).join(','),'2026-11-30,2026-12-01,2026-12-02,2026-12-03,2026-12-04,2026-12-05');
 assert.equal(Array.from(cycle.plans,p=>p.k).join(','),'0,0,1,1,2,2');
 const graph=vm.runInContext("pbSupervisorCycleGraph(pbSupervisorCycle('2026-12-04',{active:true,date:'2026-12-04',shift:2}))",ctx);
 assert.equal((graph.match(/aria-current="true"/g)||[]).length,1);
 assert.match(graph,/aria-current="true"[^>]*aria-label="2026-12-04/);
 assert.equal(vm.runInContext("pbSupervisorCycleKey({active:true,date:'2026-12-04',shift:2})",ctx),'2026-12-04_2');
 const free=vm.runInContext("pbSupervisorCycle('2026-12-08',null)",ctx);
 assert.equal(free.start,cycle.start);
 assert.doesNotMatch(vm.runInContext("pbSupervisorCycleGraph(pbSupervisorCycle('2026-12-08',null))",ctx),/aria-current="true"/);
 assert.equal(vm.runInContext("pbSupervisorCycle('2026-12-10',null).start",ctx),'2026-12-10');
 assert.ok(html.includes('grid-template-columns:repeat(var(--pb-cycle-count),minmax(0,1fr))'));
});
