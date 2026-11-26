import {appHtml} from './app-html.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');const p=appHtml(s);
test('Werkzaamheden behouden uren en volgorde bij verplaatsen',()=>{const f=vm.runInNewContext(p.slice(p.indexOf('function pbReorderTask'),p.indexOf('function pbMoveTask'))+';pbReorderTask');const rows=[{task:'Jackering',hours:5},{task:'Pauze',hours:.5},{task:'Ausloos',hours:1}];assert.equal(f(rows,2,0),true);assert.deepEqual(rows.map(r=>[r.task,r.hours]),[['Ausloos',1],['Jackering',5],['Pauze',.5]]);assert.equal(f(rows,0,3),false);});
