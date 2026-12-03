import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8'),a=s.indexOf('function pbViewerSessions('),b=s.indexOf('async function getBootstrap(',a);const project=vm.runInNewContext(s.slice(a,b)+';pbViewerSessions;',{pbStaffOn:p=>p?.active!==false});
const session=rows=>({night:{date:'2026-11-24',shift:2,note:'Privé',rows}});
test('Volledige ziekte wordt niet als aanwezig geteld; eigen ziekuren zijn zichtbaar',()=>{
 const before=session([{name:'Thijs',attendance:8,task:'Leiding',hours:8,absenceType:'ziek',absenceHours:8},{name:'Emiel',attendance:8,task:'Leiding',hours:8}]);
 const out=project(before,'Thijs').night.rows;assert.equal(out[0].attendance,0);assert.equal(out[0].absenceType,'ziek');assert.equal(out[0].absenceHours,8);assert.equal(out[1].attendance,8);assert.equal(before.night.rows[0].attendance,8,'geen stille wijziging van de database');
 assert.equal(project(before,'Emiel').night.rows[0].absenceType,'overig','collega ontvangt geen ziekteoorzaak');
 assert(!JSON.stringify(project(before,'Emiel')).includes('ziek'));assert.equal(project(before,'Thijs').night.note,'');
});
test('Gedeeltelijk ziek en oude Ziek-procesregistraties blijven juist',()=>{
 const partial=project(session([{name:'Thijs',attendance:5,task:'',hours:'',absenceType:'ziek',absenceHours:3}]),'Thijs').night.rows[0];assert.equal(partial.attendance,5);assert.equal(partial.absenceHours,3);
 const old=project(session([{name:'Thijs',attendance:8,task:'Ziek',hours:8}]),'Thijs').night.rows[0];assert.equal(old.attendance,0);assert.equal(old.absenceType,'ziek');assert.equal(old.absenceHours,8);
 const missing=project(session([{name:'Thijs',attendance:0,task:'',hours:'',absenceType:'ziek',absenceHours:''}]),'Thijs').night.rows[0];assert.equal(missing.absenceType,'ziek');assert.equal(missing.absenceHours,'');
});
