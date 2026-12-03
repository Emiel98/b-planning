import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');const h=JSON.parse(source.split('\n').find(x=>x.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
test('Persoonlijke vakantie-PDF gebruikt alleen gekozen medewerker-ID en juiste maanduren',()=>{
 const state={vacations:[{personId:'a',name:'Alpha',start:'2027-01-30',end:'2027-02-02',applied:['2027-01-30_0','2027-02-02_1'],hours:8},{personId:'b',name:'Bravo',start:'2027-02-01',end:'2027-02-02',applied:['2027-02-02_1'],hours:4}]};
 const a=h.indexOf('function vacationPDFRows(){'),b=h.indexOf('const pDate=',a);const ctx=vm.createContext({state,vacationReportPerson:'a',vacationReportPeriod:'2027-02',num:Number});vm.runInContext(h.slice(a,b),ctx);
 const rows=vm.runInContext('vacationPDFRows()',ctx);assert.equal(rows.length,1);assert.equal(rows[0].name,'Alpha');assert.equal(rows[0].reportHours,8);ctx.vacationReportPerson='alle';assert.equal(vm.runInContext('vacationPDFRows()',ctx).length,2);ctx.vacationReportPerson='missing';assert.equal(vm.runInContext('vacationPDFRows()',ctx).length,0);
});
test('Vakantieplanner en rapportages bieden medewerkerfilter en persoonlijk overzicht',()=>{assert.match(h,/Medewerker voor PDF/);assert.match(h,/Persoonlijk vakantieoverzicht/);assert.match(h,/id="vacation-report-person"/);assert.match(h,/type==='vakanties'\)\{pbChoosePrintOrientation/);});
