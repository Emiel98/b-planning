import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {app} from './helpers/app.mjs';

const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.split('\n').find(l=>l.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
function frontend(){
 const ctx=vm.createContext({state:{tasks:['Mengtanks','Opleiding/Training','Ziek','Verlof','Overig afwezig','Overwerk']}});
 vm.runInContext("const num=v=>typeof v==='number'&&Number.isFinite(v)?v:0;const has=v=>typeof v==='number'&&Number.isFinite(v);"+html.slice(html.indexOf('const isAbsence='),html.indexOf('function updateGroupTotals()')),ctx);
 return code=>JSON.parse(JSON.stringify(vm.runInContext(code,ctx)));
}
test('Shift picker includes machine training in catalog order, excluding absence tasks',()=>{
 assert.deepEqual(frontend()('processTasks()'),['Mengtanks','Opleiding/Training','Overwerk']);
});
test('Six hours machine work plus two hours instruction fill eight attendance hours',()=>{
 const run=frontend();
 assert.deepEqual(run("employeeTotals({attendance:8,absenceType:'geen',tasks:[{task:'Mengtanks',hours:6},{task:'Opleiding/Training',hours:2}]})"),{regular:8,overtime:0,absence:0,remaining:0});
 assert.deepEqual(run("employeeTotals(groupEmployees(flatEmployees([{name:'Operator',attendance:8,absenceType:'geen',tasks:[{task:'Mengtanks',hours:6},{task:'Opleiding/Training',hours:2}]}]))[0])"),{regular:8,overtime:0,absence:0,remaining:0});
});
test('Separate training status still counts as status hours rather than task hours',()=>{
 assert.deepEqual(frontend()("employeeTotals(groupEmployees([{name:'Operator',attendance:0,task:'',hours:'',absenceType:'opleiding',absenceHours:8}])[0])"),{regular:0,overtime:0,absence:8,remaining:0});
});
for(const status of [false,true])test(status?'Worker saves and closes separate training status':'Worker saves and closes machine instruction within normal attendance',async()=>{
 const a=await app();
 try{
  await a.DB.prepare("UPDATE planner_data SET value=? WHERE key='tasks'").bind(JSON.stringify(['Mengtanks','Opleiding/Training','Overwerk'])).run();
  const rows=a.state.people.flatMap((p,i)=>i===0?(status?[{name:p.name,attendance:0,task:'',hours:'',absenceType:'opleiding',absenceHours:8}]:[{name:p.name,attendance:8,task:'Mengtanks',hours:6,absenceType:'geen',absenceHours:''},{name:p.name,attendance:'',task:'Opleiding/Training',hours:2}]):[{name:p.name,attendance:8,task:'Mengtanks',hours:8,absenceType:'geen',absenceHours:''}]);
  const session={date:'2026-11-30',shift:0,rows,note:''};
  let r=await a.request('/api/session/2026-11-30_0',{method:'PUT',cookie:a.cookies.owner,json:session,headers:{'If-Match':'seed'}});
  assert.equal(r.status,200,await r.text());
  const stored=await a.DB.prepare("SELECT value FROM planner_data WHERE key='session/2026-11-30_0'").first();
  assert.deepEqual(JSON.parse(stored.value).rows,rows);
  r=await a.request('/shift-lock?date=2026-11-30&shift=0',{method:'POST',cookie:a.cookies.owner,form:{action:'close'},headers:{Accept:'application/json'}});
  assert.equal(r.status,200,await r.text());
 }finally{await a.close();}
});
