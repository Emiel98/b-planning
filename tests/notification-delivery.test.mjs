import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const extract=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const diff=vm.runInNewContext(extract('function pbNormalizeStaffName(', 'async function pbMessagesFor(')+';pbHourRecipients;');
const row=(name,attendance,extra={})=>({name,attendance,task:'Leiding',hours:attendance,...extra});const changed=(a,b)=>Array.from(diff(a,b));
test('Alleen gewijzigde aanwezigheids- en statusuren leveren ontvangers op',()=>{
 const before=[row('Emiel',8),row('Thijs',8),row('Jan',0,{task:'',hours:'',absenceType:'verlof',absenceHours:8})];
 assert.deepEqual(changed(before,[before[0],row('Thijs',6),before[2]]),['Thijs']);
 assert.deepEqual(changed(before,[before[0],before[1],{...before[2],absenceHours:4}]),['Jan']);
 assert.deepEqual(changed(before,[...before].reverse()),[]);
 assert.deepEqual(changed(before,before.map(r=>({...r,task:'Anders',hours:3}))),[]);
 assert.deepEqual(changed(before,before),[]);assert.deepEqual(changed(before,before.slice(1)),['Emiel']);
 assert.deepEqual(changed([], [{name:'Nieuw',attendance:'',task:'',hours:''}]),[]);
 assert.deepEqual(changed([row('Emiel',8)],[row('  EMIEL ',8)]),[]);
 assert.deepEqual(changed([row('Emiel',8)],[row('Emiel',8,{hours:4}),row('Emiel','',{hours:4})]),[]);
 assert.deepEqual(changed([{name:'Jan',attendance:0,task:'Ziek',hours:8}],[{name:'Jan',attendance:0,task:'',hours:'',absenceType:'ziek',absenceHours:8}]),[]);
});
test('Pushdiagnose onderscheidt acceptatie, verlopen, fout en ontbrekende configuratie',async()=>{
 const writes=[],db={prepare:()=>({bind:(json,id)=>({run:async()=>writes.push({json:JSON.parse(json),id})})})};
 const ctx=vm.createContext({console,JSON,pbPushToUser:async(db,env,id)=>id==='ok'?{registered:1,sent:1,failed:0,expired:0}:id==='expired'?{registered:1,sent:0,failed:0,expired:1}:{registered:1,sent:0,failed:1,expired:0}});
 const send=vm.runInContext(extract('async function pbDispatchManualPush(', 'async function pbManualNotificationPage(')+';pbDispatchManualPush;',ctx);
 const keys={VAPID_PUBLIC_KEY:'test',VAPID_PRIVATE_KEY:'test'};
 const r=await send(db,keys,[{id:'ok'},{id:'expired'},{id:'failed'}],'request','Titel','Tekst');
 assert.equal(r.sent,1);assert.equal(r.expired,1);assert.equal(r.failed,1);assert.equal(writes.length,1);
 assert.equal((await send(db,{},[{id:'ok'}],'r2','Titel','Tekst')).status,'not_configured');
 assert.equal((await send(db,keys,[],'r3','Titel','Tekst')).registered,0);
});
test('Elke push krijgt een eigen label, zodat een volgende melding niet stil wordt vervangen',async()=>{
 const start=source.indexOf('const PWA_SW = ')+'const PWA_SW = '.length,end=source.indexOf(';\n',start),sw=JSON.parse(source.slice(start,end));
 const events={},shown=[];vm.runInNewContext(sw,{self:{addEventListener:(name,fn)=>events[name]=fn,registration:{showNotification:async(title,options)=>shown.push({title,options})}},crypto:{randomUUID:()=>String(Math.random())}});
 for(const id of ['one','two'])await new Promise((resolve,reject)=>events.push({data:{json:()=>({id,title:'Custom',body:'Test'})},waitUntil:p=>p.then(resolve,reject)}));
 assert.notEqual(shown[0].options.tag,shown[1].options.tag);assert.equal(shown[1].options.renotify,true);
});

test('Een onverwachte fout bij één ontvanger blokkeert geen andere ontvangers',async()=>{const called=[],db={prepare:()=>({bind:()=>({run:async()=>{}})})};const send=vm.runInNewContext(extract('async function pbDispatchManualPush(', 'async function pbManualNotificationPage(')+';pbDispatchManualPush;',{console:{error(){}},pbPushToUser:async(db,env,id)=>{called.push(id);if(id==='bad')throw Error('test');return {registered:1,sent:1};}});const result=await send(db,{VAPID_PUBLIC_KEY:'test',VAPID_PRIVATE_KEY:'test'},[{id:'bad'},{id:'good'}],'r','Titel','Tekst');assert.deepEqual(called,['bad','good']);assert.equal(result.failed,1);assert.equal(result.sent,1);});
test('Ontvangstbewijs wordt na tijdelijke netwerkfout opnieuw geprobeerd',async()=>{const start=source.indexOf('const PWA_SW = ')+'const PWA_SW = '.length,sw=JSON.parse(source.slice(start,source.indexOf(';\\n',start)));const events={},calls=[],attempts={};vm.runInNewContext(sw,{self:{addEventListener:(name,fn)=>events[name]=fn,registration:{showNotification:async()=>{}}},fetch:async(url,opts)=>{const stage=JSON.parse(opts.body).stage;calls.push(stage);attempts[stage]=(attempts[stage]||0)+1;return {ok:attempts[stage]>1,status:attempts[stage]>1?200:503};},crypto:{randomUUID:()=> 'test'}});await new Promise((resolve,reject)=>events.push({data:{json:()=>({id:'one',receipt:'token'})},waitUntil:p=>p.then(resolve,reject)}));assert.equal(calls.filter(x=>x==='received').length,2);assert.equal(calls.filter(x=>x==='shown').length,2);});
