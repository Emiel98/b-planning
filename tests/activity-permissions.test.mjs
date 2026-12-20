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
 const context={db,session:{userId:'a',staffRole:'operator'},pbTemporaryActive:async()=>null,pbInitRoleRights:async()=>{},pbMigrateSplitRights:async()=>{},pbInitExceptions:async()=>{},pbLogExpiredRights:async()=>{},pbNormalizeStaffRole:x=>x,PB_RIGHTS:rows.map(x=>[x.permission])};
 const result=await vm.runInNewContext(code+'\npbCurrentRights(db,session)',context);
 assert.deepEqual([...result].sort(),['operators.gewenst','operators.prioriteit']);
});


function rightsFixture(){
 const start=source.indexOf('const PB_RIGHTS='),end=source.indexOf('function pbNormalizeStaffRole',start);
 assert.ok(start>=0&&end>start);
 return vm.runInNewContext(source.slice(start,end)+';({defaults:PB_DEFAULT_RIGHTS,split:PB_SPLIT_RIGHTS,rights:PB_RIGHTS})',{DOCUMENT_RIGHTS:[]});
}
test('default rights inherit from initialized parents, including newly split planning rights',()=>{
 const {defaults,split,rights}=rightsFixture();
 assert.equal(new Set(rights.map(x=>x[0])).size,rights.length);
 for(const [key,,parent] of split){
  assert.ok(rights.some(r=>r[0]===parent),parent);
  for(const [role,list] of Object.entries(defaults))assert.equal(list.includes(key),list.includes(parent),role+': '+key);
 }
 for(const key of ['operators.gewenst','operators.prioriteit','werkzaamheden.voorkeuren','werkzaamheden.kwalificatieplicht','planning.genereren','planning.prognose_genereren'])assert.ok(defaults.supervisor.includes(key),key);
 assert.ok(!defaults.operator.includes('operators.gewenst'));
});
test('split migration inserts parents before children and never overwrites explicit existing role decisions',async()=>{
 const {split}=rightsFixture();
 const dbRows=new Map();
 for(const role of ['supervisor','second','operator']){
  for(const parent of ['operators.beheren','werkzaamheden.beheren','planning.intelligent','planning.prognose','dienst.bewerken','vakantie.bewerken','rapportages.genereren','backups.beheren'])dbRows.set(role+':'+parent,role==='supervisor'?1:0);
 }
 dbRows.set('supervisor:operators.gewenst',0);
 dbRows.set('operator:werkzaamheden.kwalificaties',1);
 const db={prepare(sql){assert.match(sql,/INSERT OR IGNORE INTO pb_role_rights/);return {bind(key,parent){return {async run(){for(const role of ['supervisor','second','operator']){const k=role+':'+key,p=role+':'+parent;if(dbRows.has(p)&&!dbRows.has(k))dbRows.set(k,dbRows.get(p));}}}}}}};
 const code=source.split('\n').find(x=>x.startsWith('async function pbCreateSplitRights('));
 await vm.runInNewContext(code+';pbCreateSplitRights(db)',{db,PB_SPLIT_RIGHTS:split});
 assert.equal(dbRows.get('supervisor:operators.minimum'),1);
 assert.equal(dbRows.get('supervisor:operators.gewenst'),0);
 assert.equal(dbRows.get('supervisor:operators.prioriteit'),1);
 assert.equal(dbRows.get('supervisor:werkzaamheden.voorkeuren'),1);
 assert.equal(dbRows.get('operator:werkzaamheden.kwalificaties'),1);
 assert.equal(dbRows.get('operator:werkzaamheden.voorkeuren'),1);
 assert.equal(dbRows.get('second:operators.gewenst'),0);
 const snapshot=JSON.stringify([...dbRows]);await vm.runInNewContext(code+';pbCreateSplitRights(db)',{db,PB_SPLIT_RIGHTS:split});assert.equal(JSON.stringify([...dbRows]),snapshot);
});


const validatePlanning=vm.runInNewContext(source.slice(source.indexOf('function validate(key,val)'),source.indexOf('async function pbRenameTask'))+';validate');
test('API validation rejects duplicate staffing and qualification identities, including conflicting values',()=>{
 const norm={task:'X',morning:1,morningDesired:2,priority:3};
 const qual={name:'A',task:'X',level:'Zelfstandig',preferred:false};
 assert.equal(validatePlanning('minimum',[norm,{...norm,task:'Y'}]),true);
 assert.equal(validatePlanning('qualifications',[qual,{...qual,name:'B'},{...qual,task:'Y'}]),true);
 for(const rows of [[norm,norm],[{...norm,morning:99},norm],[norm,{...norm,priority:1}]])assert.equal(validatePlanning('minimum',rows),false);
 for(const rows of [[qual,qual],[{...qual,level:'Niet inzetbaar'},qual],[qual,{...qual,preferred:true}]])assert.equal(validatePlanning('qualifications',rows),false);
 for(const task of ['', ' ', null, 123, 'x'.repeat(121)])assert.equal(validatePlanning('minimum',[{...norm,task}]),false);
 for(const name of ['', ' ', null, 123, 'x'.repeat(101)])assert.equal(validatePlanning('qualifications',[{...qual,name}]),false);
 assert.equal(validatePlanning('qualifications',[{...qual,task:''}]),false);
});
test('cleaning up legacy duplicate records requires every affected planning right',()=>{
 const norm={task:'X',morning:1,morningDesired:2,priority:3};
 const qual={name:'A',task:'X',level:'Zelfstandig',preferred:false};
 const minRights=['operators.gewenst','operators.minimum','operators.prioriteit','planning.combineerbaarheid','planning.functiebeperkingen','planning.intelligente_procesuren'];
 const qualRights=['werkzaamheden.kwalificaties','werkzaamheden.voorkeuren'];
 for(const [key,a,b,expected] of [
  ['minimum',[{...norm,morning:99},norm],[norm],minRights],
  ['minimum',[norm],[{...norm,morning:99},norm],minRights],
  ['qualifications',[{...qual,level:'Niet inzetbaar'},qual],[qual],qualRights],
  ['qualifications',[qual],[{...qual,preferred:true},qual],qualRights]
 ])assert.deepEqual(Array.from(changed(key,a,b)).sort(),expected);
});
test('removing actual qualifications or staffing norms cannot be disguised as an unrelated field change',()=>{
 const norm={task:'X',morning:1,morningDesired:2,priority:3};
 const qual={name:'A',task:'X',level:'Zelfstandig',preferred:true};
 assert.deepEqual(Array.from(changed('minimum',[norm],[])).sort(),['operators.gewenst','operators.minimum','operators.prioriteit']);
 assert.deepEqual(Array.from(changed('qualifications',[qual],[])).sort(),['werkzaamheden.kwalificaties','werkzaamheden.voorkeuren']);
 assert.deepEqual(Array.from(changed('qualifications',[qual],[{...qual,preferred:false}])),['werkzaamheden.voorkeuren']);
 assert.deepEqual(Array.from(changed('minimum',[norm],[{...norm,priority:2}])),['operators.prioriteit']);
});

test('intelligent process hours have independent rights and validated values',()=>{const base={task:'X',morning:1};const configured={...base,planMode:'fixed',planHours:4};assert.deepEqual(Array.from(changed('minimum',[base],[configured])),['planning.intelligente_procesuren']);assert.equal(validatePlanning('minimum',[configured]),true);assert.equal(validatePlanning('minimum',[{...configured,planHours:25}]),false);assert.equal(validatePlanning('minimum',[{...configured,planMode:'full'}]),false);assert.equal(validatePlanning('minimum',[{...base,planMode:'full'}]),true);});

test('role limits and combinations require independent explicit rights',()=>{
 const base={task:'X',morning:1,planMode:'fixed',planHours:4,supervisorLimit:1,secondLimit:2,parallelTask:'Y'};
 for(const [field,value,right] of [
  ['planHours',3,'planning.intelligente_procesuren'],
  ['supervisorLimit',0,'planning.functiebeperkingen'],
  ['secondLimit',4,'planning.functiebeperkingen'],
  ['parallelTask','Z','planning.combineerbaarheid']
 ]){
  assert.deepEqual(Array.from(changed('minimum',[base],[{...base,[field]:value}])),[right]);
  const next={...base};delete next[field];
  assert.deepEqual(Array.from(changed('minimum',[base],[next])),[right]);
 }
 assert.deepEqual(Array.from(changed('minimum',[base],[{...base,planHours:2,supervisorLimit:0,parallelTask:'Z'}])).sort(),['planning.combineerbaarheid','planning.functiebeperkingen','planning.intelligente_procesuren']);
});
test('new planning policy rights are registered but never inherited from a broad supervisor grant',()=>{
 const {defaults,split,rights}=rightsFixture();
 for(const key of ['planning.functiebeperkingen','planning.combineerbaarheid']){
  assert.ok(rights.some(r=>r[0]===key));
  assert.ok(!split.some(r=>r[0]===key));
  for(const list of Object.values(defaults))assert.ok(!list.includes(key));
 }
});
