import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.match(/const PAGE_TEMPLATE = ("(?:[^"\\]|\\.)*");/)[1]);
test('Operatorbeheer verwijst naar dezelfde route als de menuknop',()=>{assert.match(html,/\['medewerkers','Operators beheren'/);assert.match(html,/medewerkers:renderPeople/);});
test('Synchronisatie en automatisch opslaan gebruiken het echte picker-element',()=>{assert.doesNotMatch(html,/pbPickerDialog/);assert.ok(html.includes("document.querySelector('#pbTaskPicker[open]')"));assert.ok(html.includes("document.querySelector('dialog[open]')"));assert.match(html,/dialog.id='pbTaskPicker'/);});
