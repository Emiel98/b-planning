import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const start=source.indexOf('const PAGE_TEMPLATE = ')+'const PAGE_TEMPLATE = '.length;
const html=JSON.parse(source.slice(start,source.indexOf(';\n',start)));
const screen=source.slice(source.indexOf('function screen('),source.indexOf('function postForm('));
const style=markup=>markup.match(/<style id="pb-form-design">([\s\S]*?)<\/style>/)?.[1];
test('Hoofdapp en beheerpagina’s gebruiken dezelfde gedeelde formulierstijl',()=>{
 const a=style(html),b=style(screen);assert.ok(a&&b);assert.equal(a.split('/* PB workspace refinements */')[0].trim(),b.split('/* PB standalone controls:')[0].trim());
});
test('Selecties en checkboxen behouden native gedrag en eigen afmetingen',()=>{
 const css=style(html);assert.match(css,/input\[type=checkbox\],input\[type=radio\]/);assert.match(css,/width:20px;height:20px;min-height:0/);assert.doesNotMatch(css,/appearance:none/);
 assert.match(style(screen),/main input\[type=checkbox\],main input\[type=radio\]/);
});
test('Formulieren hebben mobiele lettergrootte, zichtbare focus en printisolatie',()=>{
 for(const css of [style(html),style(screen)]){assert.match(css,/@media screen\{/);assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/font-size:16px/);assert.match(css,/:focus-visible/);assert.match(css,/prefers-reduced-motion/);}
});
test('Diensttaken en rechtenmatrix houden hun mobiele en toegankelijke opmaak',()=>{
 const css=style(html);assert.match(css,/\.pb-duty-check span\{min-width:0;overflow-wrap:anywhere\}/);assert.match(css,/\.pb-duty-actions \.btn\{min-height:44px\}/);assert.match(css,/\.pb-right-table input\[type=checkbox\]/);assert.match(style(screen),/\.pb-right-wrap\{overflow:auto;max-width:100%/);
});
