import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');const h=JSON.parse(s.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
test('Veegbeweging negeert verticale scroll, korte tik en lang gebaar',()=>{const f=vm.runInNewContext(h.slice(h.indexOf('function pbSwipeDirection'),h.indexOf('function pbSwipeMonth'))+';pbSwipeDirection');assert.equal(f(-100,10,200),1);assert.equal(f(100,10,200),-1);assert.equal(f(80,100,200),0);assert.equal(f(20,0,200),0);assert.equal(f(100,0,1000),0);});
test('Synchronisatie beschermt invoer, achtergrond, offline en actieve bewerking',()=>{const c=vm.createContext({state:{},dirty:false,busy:false,pbLocking:false,pbTouch:null,pbTaskDrag:null,pbPickerDialog:{open:false},document:{hidden:false,querySelector:()=>null,activeElement:null},navigator:{onLine:true},view:'dienst'});vm.runInContext(h.slice(h.indexOf('function pbSyncSafe'),h.indexOf('function pbSyncStatus')),c);assert.equal(c.pbSyncSafe(),true);for(const k of ['dirty','busy','pbLocking','pbTouch','pbTaskDrag']){c[k]=true;assert.equal(c.pbSyncSafe(),false);c[k]=false;}c.document.hidden=true;assert.equal(c.pbSyncSafe(),false);c.document.hidden=false;c.navigator.onLine=false;assert.equal(c.pbSyncSafe(),false);c.navigator.onLine=true;c.view='vakantie';assert.equal(c.pbSyncSafe(),true);c.document.querySelector=q=>q==='dialog[open]'?{}:null;assert.equal(c.pbSyncSafe(),false);c.document.querySelector=()=>null;c.view='instellingen';assert.equal(c.pbSyncSafe(),false);});



test('Navigating from Accounts to Operators loads current linked role before rendering',async()=>{
 const initial={people:[{id:'p1',name:'Thijs',planningRole:'second'}]};
 const current={people:[{id:'p1',name:'Thijs',planningRole:'operator'}]};
 let requests=0,rendered=null,notified=false;
 const c=vm.createContext({state:structuredClone(initial),committed:structuredClone(initial),versions:{people:'1'},USER_ROLE:'admin',PB_OWNER:true,PB_STAFF_ROLE:'owner',PB_PERMISSIONS:new Set(),view:'accounts',dirty:false,busy:false,structuredClone,api:async path=>{assert.equal(path,'/api/bootstrap');requests++;return {role:'admin',user:{isOwner:true,staffRole:'owner',permissions:[]},state:structuredClone(current),versions:{people:'2'}};},pbFlushPending:async()=>true,pbCanOpen:()=>true,saved:()=>{},pbCloseSidebar:()=>{},render:()=>{rendered=c.state.people[0].planningRole;},window:{location:{reload:()=>{throw Error('Unexpected reload');}},scrollTo:()=>{}},showToast:()=>{notified=true;}});
 vm.runInContext(h.slice(h.indexOf('async function pbRefreshAccountPlanningState(){'),h.indexOf('async function openDate(d)')),c);
 await c.navigate('medewerkers');
 assert.equal(requests,1);assert.equal(rendered,'operator');assert.equal(c.committed.people[0].planningRole,'operator');assert.equal(c.versions.people,'2');assert.equal(c.busy,false);assert.equal(notified,false);
 c.view='accounts';c.api=async()=>{throw Error('Offline');};await c.navigate('medewerkers');assert.equal(c.view,'accounts');assert.equal(notified,true);assert.equal(c.busy,false);
});


test('Operator cards contain summary data and actions but no inline input fields or delete controls',()=>{
 const ctx=vm.createContext({today:()=> '2026-12-15',pbPersonStatus:()=> 'Actief',pbEmployedOn:()=>true,pbMay:()=>true,esc:String,initials:()=> 'T',icon:()=> '',processTasks:()=>['Autoclaven'],options:()=>''});
 vm.runInContext(h.slice(h.indexOf('const pbPersonRoleLabels='),h.indexOf('async function pbOpenPersonEditor(')),ctx);
 const p={id:'p1',name:'Thijs',role:'Autoclaven',planningRole:'second',active:true,startDate:'2026-11-01',planningRoleOverrides:{'2026-12-15':'supervisor'}};
 const card=ctx.pbPersonCard(p);
 for(const label of ['Thijs','2e man','Autoclaven','01-11-2026','Vandaag: Supervisor','Maandoverzicht','Bewerken'])assert.ok(card.includes(label),label);
 assert.doesNotMatch(card,/<(?:input|select|details)\b|data-person-delete/);
 const editor=ctx.pbPersonEditMarkup(p,true,false);
 for(const label of ['Algemeen','Tijdelijke functie per dienst','Dienstverband','Definitief verwijderen','Annuleren','Opslaan'])assert.ok(editor.includes(label),label);
 assert.match(editor,/data-person-delete="p1"/);assert.match(editor,/name="personTask"/);
 ctx.pbMay=()=>false;assert.doesNotMatch(ctx.pbPersonCard(p),/data-person-edit/);
 assert.doesNotMatch(ctx.pbPersonEditMarkup(p,false,false),/type="submit"|data-person-delete|data-person-override-add/);
});
