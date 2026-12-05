import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const fn=source.split('\n').find(x=>x.startsWith('function pbChangedPlanningRights('));
const changed=vm.runInNewContext(fn+'\npbChangedPlanningRights');
test('staffing permissions are independent',()=>{
 const base=[{task:'X',morning:1,morningDesired:2,priority:3}];
 for(const [field,value,right] of [['morning',2,'operators.minimum'],['morningDesired',3,'operators.gewenst'],['priority',1,'operators.prioriteit']]){
 assert.deepEqual(Array.from(changed('minimum',base,[{...base[0],[field]:value}])),[right]);
 }
});
test('preference changes do not require qualification changes and vice versa',()=>{
 const base=[{name:'A',task:'X',level:'Zelfstandig',preferred:false}];
 assert.deepEqual(Array.from(changed('qualifications',base,[{...base[0],preferred:true}])),['werkzaamheden.voorkeuren']);
 assert.deepEqual(Array.from(changed('qualifications',base,[{...base[0],level:'In opleiding'}])),['werkzaamheden.kwalificaties']);
});
test('existing database migration uses a new id and preserves existing role overrides',()=>{
 assert.match(source,/split-rights-v20261205-activity/);
 assert.match(source,/INSERT OR IGNORE INTO pb_role_rights/);
});
test('effective permissions respect personal allow, deny and expired exceptions',async()=>{
 const code=source.slice(source.indexOf('async function pbCurrentRights('),source.indexOf('function pbChangedPlanningRights('));
 const now=Date.now(),rows=[{permission:'operators.minimum',enabled:0,expires:null},{permission:'operators.gewenst',enabled:1,expires:null},{permission:'operators.prioriteit',enabled:1,expires:now+60000},{permission:'werkzaamheden.voorkeuren',enabled:1,expires:now-60000}];
 const db={prepare(sql){return {bind(...args){return {async all(){return {results:sql.includes('pb_right_exceptions')?rows.filter(x=>x.expires===null||x.expires>args[1]):[{permission:'operators.minimum'}]}}}}}}};
 const context={db,session:{userId:'a',staffRole:'operator'},pbInitRoleRights:async()=>{},pbMigrateSplitRights:async()=>{},pbInitExceptions:async()=>{},pbLogExpiredRights:async()=>{},pbNormalizeStaffRole:x=>x,PB_RIGHTS:rows.map(x=>[x.permission])};
 const result=await vm.runInNewContext(code+'\npbCurrentRights(db,session)',context);
 assert.deepEqual([...result].sort(),['operators.gewenst','operators.prioriteit']);
});
