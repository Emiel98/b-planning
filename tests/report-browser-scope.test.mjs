import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createReportRenderer, reportPrintCss, prepareReportTables} from '../report-renderer.js';

const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const helper=source.slice(source.indexOf('function pbReportBrowserScript('),source.indexOf('\nconst PAGE=',source.indexOf('function pbReportBrowserScript(')));
const serialize=vm.runInNewContext(helper+';pbReportBrowserScript');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');

test('Rapportfuncties werken in een afzonderlijke browsercontext met bundlernaamhelper',()=>{
 const bundled=createReportRenderer.toString().replace('const {state,','__name(printTable,"printTable");\n const {state,');
 const fn=vm.runInNewContext('('+bundled+')',{__name:f=>f});
 const script=serialize([fn,reportPrintCss,prepareReportTables]);
 const context=vm.createContext({ctx:{esc:escape}});
 const table=vm.runInContext(script+';createReportRenderer(ctx).printTable(["Medewerker"],[["<voorbeeld>"]])',context);
 assert.match(table,/&lt;voorbeeld>/);
 assert.match(vm.runInContext('reportPrintCss("portrait")',context),/A4 portrait/);
});

test('E-mail-PDF gebruikt dezelfde zelfstandige scriptopbouw en echte regeleinden',()=>{
 const mail=source.slice(source.indexOf('async function pbMailPdf('),source.indexOf('async function pbReportAlert('));
 assert.ok(mail.includes('pbReportBrowserScript([prepareReportTables,renderer.printTable,htmlEsc])'));
 assert.ok(!mail.includes("+'\\\\n'+"));
 function printTable(){return __name(()=>esc('<voorbeeld>'),'escaped')();}
 function htmlEsc(s){return String(s).replaceAll('<','&lt;');}
 const script=serialize([prepareReportTables,printTable,htmlEsc])+'\nconst esc=htmlEsc;printTable();';
 assert.equal(vm.runInNewContext(script),'&lt;voorbeeld>');
});

test('E-mail-PDF-stijlen verwijderen de volledige externe fontimport',()=>{
 const template=JSON.parse(source.match(/const PAGE_TEMPLATE = (".*?");\n/)[1]);
 const expr=source.match(/^const PB_REPORT_BASE_CSS=(.*);$/m)[1];
 const css=new Function('PAGE_TEMPLATE','return '+expr)(template);
 assert.ok(css.includes(':root{--ink:'));assert.ok(!css.includes('fonts.googleapis.com'));assert.ok(css.trim().startsWith(':root'));
});
