import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../worker.js',import.meta.url),'utf8');const h=JSON.parse(src.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
const segment=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b,h.indexOf(a)));
test('Nachtdienst blijft op de startdatum staan tot 06:00 Nederlandse tijd',()=>{
 let current;class Clock extends Date{constructor(...a){super(...(a.length?a:[current]));}}
 const ctx=vm.createContext({Date:Clock,Intl,state:{settings:{morning:'06:00',afternoon:'14:00',night:'22:00'}}});
 vm.runInContext(segment('function localNow(', 'function fmt('),ctx);
 for(const [now,date,active] of [['2026-11-24T22:59:00Z','2026-11-24',true],['2026-11-24T23:01:00Z','2026-11-24',true],['2026-11-25T04:59:00Z','2026-11-24',true],['2026-11-25T05:00:00Z','2026-11-25',false]]){current=now;const result=vm.runInContext('shiftDate()',ctx);assert.equal(result.date,date);assert.equal(result.active,active);}
});
test('Medewerkersscherm volgt lopende nachtdienst, handmatige datum blijft bewerkbaar',()=>{
 const nodes={'#nav':{},'#breadcrumb':{}},app={innerHTML:''};const ctx=vm.createContext({document:{querySelector:k=>nodes[k]},app,override:false,selectedDate:'2026-11-25',lastLive:'',year:2026,USER_ROLE:'viewer',icon:()=>'',pbViewerNavigation:()=>'',pbSwipeHint:()=>'',pbDutyPanel:(d)=>'<section data-duty-date="'+d+'"></section>',pbDutyLoad:()=>{},shiftDate:()=>({date:'2026-11-24',shift:2,active:true}),scheduled:()=>2,dataFor:()=>({rows:[]}),groupEmployees:()=>[],num:v=>v||0,has:v=>typeof v==='number',hours:String,esc:String,fmt:String,shiftTime:()=> '22:00 - 06:00',names:['Ochtend','Middag','Nacht','Vrij'],classes:['o','m','n','v'],letters:['O','M','N','V'],pagehead:()=>'',footer:()=>'',addDays:(d,i)=>d});
 vm.runInContext(segment('function renderViewer(){','function renderViewerCalendar(){'),ctx);vm.runInContext('renderViewer()',ctx);assert(app.innerHTML.includes('2026-11-24'));assert.equal(ctx.selectedDate,'2026-11-24');assert(app.innerHTML.includes('data-duty-date="2026-11-24"'));assert(app.innerHTML.includes('data-action="viewer-live"'));
 ctx.override=true;ctx.selectedDate='2026-11-26';vm.runInContext('renderViewer()',ctx);assert(app.innerHTML.includes('2026-11-26'));
});
test('Instellingen voor medewerkers toont uitsluitend persoonlijke meldingen',()=>{
 const app={innerHTML:''},nodes={'#nav':{},'#breadcrumb':{}};const ctx=vm.createContext({app,document:{querySelector:k=>nodes[k]},USER_ROLE:'viewer',pbMay:()=>false,icon:()=>'',pagehead:()=>'',footer:()=>''});vm.runInContext(segment('function pbNotificationSettingsCard(', 'function renderSettings('),ctx);vm.runInContext('pbViewerSettings()',ctx);
 assert(app.innerHTML.includes('/notifications'));assert(!app.innerHTML.includes('/accounts'));assert(!app.innerHTML.includes('/backups'));assert(!app.innerHTML.includes('/notifications/manage'));assert(!nodes['#nav'].innerHTML.includes('Instellingen'));assert(!nodes['#nav'].innerHTML.includes('/notifications'));
});

