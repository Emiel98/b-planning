import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Opnieuw indelen: alleen werkzaamheden van volledig aanwezige medewerkers worden vrijgegeven voor een nieuw voorstel.
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const page=JSON.parse(source.match(/const PAGE_TEMPLATE = ("(?:\\.|[^"\\])*")/)[1]);
const pick=name=>{const i=page.indexOf('function '+name+'(');return page.slice(i,page.indexOf('\nfunction ',i));};
const ctx=vm.createContext({has:v=>v!==undefined&&v!==null&&v!=='',num:v=>Number(v)||0,structuredClone});
vm.runInContext(['pbRedoNames','pbNameList','pbRedoRows'].map(pick).join('\n'),ctx);

const rows=[
 {name:'Anna',attendance:8,absenceType:'geen',tasks:[{task:'Centrifuges',hours:6.5},{task:'Pauze',hours:.5},{task:'Overwerk',hours:1}]},
 {name:'Bram',attendance:'',absenceType:'geen',tasks:[{task:'Mengtanks',hours:6.5}]},
 {name:'Cor',attendance:0,absenceType:'ziek',absenceHours:8,tasks:[{task:'Mengtanks',hours:6.5}]},
 {name:'Dirk',attendance:4,absenceType:'ziek',absenceHours:4,tasks:[{task:'Autoclaven',hours:4}]},
 {name:'Eva',attendance:8,absenceType:'geen',originShift:'1',tasks:[{task:'Autoclaven',hours:8}]},
 {name:'Fien',attendance:4,absenceType:'geen',availabilityStart:'06:00',availabilityEnd:'10:00',tasks:[{task:'Autoclaven',hours:4}]},
 {name:'Gijs',attendance:'',absenceType:'geen',tasks:[{task:'',hours:''}]}
];

test('Opnieuw indelen geeft alleen werkzaamheden van volledig aanwezigen vrij',()=>{
 assert.deepEqual([...ctx.pbRedoNames(rows)],['Anna','Bram']);
 const redo=ctx.pbRedoRows(rows);
 assert.deepEqual(redo[0].tasks.map(t=>t.task),['Overwerk'],'overwerk blijft staan');
 assert.equal(redo[1].tasks.length,0);
 for(const i of [2,3,4,5])assert.deepEqual(redo[i],rows[i],'afwezig, gedeeltelijk, andere dienst blijven gelijk');
 assert.equal(rows[0].tasks.length,3,'origineel wordt niet aangepast');
 assert.equal(ctx.pbNameList(['Anna','Bram','Cor']),'Anna, Bram en Cor');
});
