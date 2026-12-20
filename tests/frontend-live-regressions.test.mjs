import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addIosSupport} from '../ios-pwa.js';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.match(/const PAGE_TEMPLATE = ("(?:[^"\\]|\\.)*");/)[1]);
test('Operatorbeheer verwijst naar dezelfde route als de menuknop',()=>{assert.match(html,/\['medewerkers','Operators beheren'/);assert.match(html,/medewerkers:renderPeople/);});
test('Synchronisatie en automatisch opslaan gebruiken het echte picker-element',()=>{assert.doesNotMatch(html,/pbPickerDialog/);assert.ok(html.includes("document.querySelector('#pbTaskPicker[open]')"));assert.ok(html.includes("document.querySelector('dialog[open]')"));assert.match(html,/dialog.id='pbTaskPicker'/);});

test('page injects activity scripts only before the real closing body, not into print markup inside JavaScript',async()=>{
 const pageLine=source.split('\n').find(l=>l.startsWith('function page(html,status=200)'));
 const inject=new Function('PB_ACTIVITY_SCRIPT','DUTCH_DATE_FIELDS','security','addIosSupport','injectTheme','DARK_THEME_CSS',pageLine+';return page;')('<script>void 0;</script>','<script>void 1;</script>',{},addIosSupport,h=>h,'');
 const rendered=await inject(html).text();
 assert.ok(rendered.endsWith('</html>')||rendered.trimEnd().endsWith('</html>'));
 assert.equal((rendered.match(/id="pb-ios-client"/g)||[]).length,1);
 assert.ok(rendered.includes('<script>void 0;</script><script>void 1;</script></body>'));
 for(const match of rendered.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi))assert.doesNotThrow(()=>new Function(match[1]));
});
