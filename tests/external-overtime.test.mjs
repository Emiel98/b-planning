import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
test('Extern overwerk berekent pauze en nachtdienst los van Ploeg B',()=>{
 const match=source.match(/function pbExternalOvertimeMinutes\(start,end,pause\)\{[\s\S]*?\n\}/);
 assert.ok(match,'berekeningsfunctie aanwezig');
 const fn=vm.runInNewContext(match[0]+'; pbExternalOvertimeMinutes');
 assert.equal(fn('22:00','06:00',30),450);
 assert.equal(fn('06:00','14:30',30),480);
 assert.throws(()=>fn('06:00','14:00',480),/Pauze/);
 assert.throws(()=>fn('08:00','08:00',0),/dienstduur/);
});
test('Extern overwerk gebruikt aparte D1-tabel en beveiligde CRUD-route',()=>{
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_external_overtime'));
 assert.ok(source.includes("path==='/api/external-overtime'||path.startsWith('/api/external-overtime/')"));
 assert.ok(source.includes("permit('extern_overwerk.beheren')"));
 assert.ok(source.includes('net_minutes'));
 assert.ok(source.includes("key:'externalOvertime'"));
 assert.ok(source.includes("val.externalOvertime===undefined?null:val.externalOvertime"));
});
