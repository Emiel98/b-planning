import {DOCUMENT_RIGHTS} from '../document-centre.js';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
test('Activatie-PDF escapt haakjes en backslashes zonder JavaScript te beschadigen',()=>{
 const start=source.indexOf('function pbActivationPdf('),end=source.indexOf('async function accountsPage(',start);
 const make=vm.runInNewContext(source.slice(start,end)+';pbActivationPdf;',{DOCUMENT_RIGHTS,QRCode:{create:()=>({modules:{size:1,get:()=>false}})},btoa:s=>Buffer.from(s,'latin1').toString('base64'),htmlEsc:s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;')});
 const link=make('Test (A) \\ naam','0000000000','https://example.invalid',false);
 const raw=Buffer.from(link.match(/base64,([^" ]+)/)[1],'base64').toString('latin1');
 assert(raw.startsWith('%PDF-1.4'));assert(raw.includes('/Count 1'));assert(raw.includes('Test \\(A\\) \\\\ naam'));assert(raw.endsWith('%%EOF\n'));
});
