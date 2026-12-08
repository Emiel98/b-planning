import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const h=JSON.parse(s.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
const code=h.slice(h.indexOf('const pbMobileCatalog='),h.indexOf('function render(){',h.indexOf('function pbMobileItems(')));
test('Mobiele navigatie toont uitsluitend toegestane routes per rol',()=>{
 const c=vm.createContext({icon:()=>'',nav:[],pbMay:()=>true,pbCanOpen:()=>true});vm.runInContext(code,c);
 const admin=vm.runInContext("pbMobileNavigation('admin','controle')",c);
 const viewer=vm.runInContext("pbMobileNavigation('viewer','rooster')",c);
 assert.match(admin,/data-go="controle" class="active" aria-current="page"/);
 assert.match(viewer,/data-go="rooster" class="active" aria-current="page"/);
 assert.doesNotMatch(viewer,/data-go="controle"|data-go="dienst"/);
 assert.match(viewer,/data-mobile-action="year"/);
 for(const html of [admin,viewer]){assert.match(html,/data-mobile-action="notifications"/);assert.match(html,/data-mobile-action="menu"/);}
});
test('Mobiele externe routes beschermen invoer en blokkeren onjuiste rollen',async()=>{
 let toggled=0;const c=vm.createContext({icon:()=>'',nav:[],pbMay:()=>true,USER_ROLE:'admin',dirty:true,pbFlushPending:async()=>!c.dirty,confirm:()=>false,window:{location:{href:''}},pbToggleSidebar:()=>toggled++});
 vm.runInContext(code,c);await vm.runInContext("pbMobileAction('notifications')",c);await vm.runInContext("pbMobileAction('menu')",c);
 assert.equal(c.window.location.href,'');assert.equal(toggled,1);
 c.dirty=false;await vm.runInContext("pbMobileAction('year')",c);assert.equal(c.window.location.href,'');
 await vm.runInContext("pbMobileAction('notifications')",c);assert.equal(c.window.location.href,'/notifications');
 c.USER_ROLE='viewer';await vm.runInContext("pbMobileAction('year')",c);assert.equal(c.window.location.href,'/my-year');
});

test('Persoonlijke snelkoppelingen behouden volgorde, filteren ingetrokken rechten en houden Menu rechts',()=>{
 const c=vm.createContext({icon:()=>'',nav:[],pbMay:()=>true,pbCanOpen:k=>k!=='controle'});vm.runInContext(code,c);
 vm.runInContext("pbMobilePrefs={shortcuts:['rooster','controle','dienst'],available:['rooster','controle','dienst']}",c);
 assert.equal(vm.runInContext("pbMobileItems('admin').map(x=>x[0]).join(',')",c),'rooster,dienst,menu');
 vm.runInContext("pbMobilePrefs={shortcuts:[],available:[]}",c);
 assert.equal(vm.runInContext("pbMobileItems('admin').map(x=>x[0]).join(',')",c),'menu');
 vm.runInContext("pbMobilePrefs={shortcuts:['rooster'],available:[]}",c);
 assert.equal(vm.runInContext("pbMobileItems('admin').map(x=>x[0]).join(',')",c),'menu');
});

test('Mobiele instellingen verdwijnen op desktop en editor bewaart concept bij dezelfde voorkeuren',()=>{
 assert.match(h,/@media\(min-width:761px\)\{#nav \[data-go="instellingen"\],\.pb-mobile-settings,\.pb-mobile-only\{display:none!important\}\}/);
 class Node {constructor(){this.children=[];this.dataset={};this.style={};}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(k,v){this[k]=v;}}
 const el=new Node();const c=vm.createContext({icon:()=>'',nav:[],pbMay:()=>true,pbCanOpen:()=>true,USER_ROLE:'admin',document:{getElementById:()=>el,createElement:()=>new Node()}});vm.runInContext(code,c);
 vm.runInContext("pbMobilePrefs={shortcuts:['rooster','dienst'],available:['rooster','dienst','controle']};pbMobileEditor()",c);
 const preview=el.children.find(n=>n.className==='pb-mob-preview');assert.equal(preview.children.length,5);assert.equal(preview.children[4].children[0].textContent,'Menu');
 const selected=el.children.find(n=>n.className==='pb-mob-section');selected.children[1].children[3].onclick();
 const changed=el.children.find(n=>n.className==='pb-mob-preview');assert.equal(changed.children[0].children[0].textContent,'Dienst');
 vm.runInContext('pbMobileEditor()',c);assert.equal(el.children.find(n=>n.className==='pb-mob-preview'),changed);
});

test('Geopend mobiel menu controleert actuele rechten zonder invoer te overschrijven',async()=>{
 const source=h.slice(h.indexOf('function pbSyncSafe('),h.indexOf('function pbSwipeDirection('));
 let reloads=0,requests=0,renders=0;
 const c=vm.createContext({state:{},dirty:false,busy:false,pbLocking:false,pbTouch:null,pbTaskDrag:null,view:'kwalificaties',pbSyncRunning:false,pbLastInteraction:Date.now(),pbEditEpoch:0,USER_ROLE:'admin',PB_OWNER:false,PB_STAFF_ROLE:'supervisor',PB_PERMISSIONS:new Set(['dienst.bekijken']),navigator:{onLine:true},document:{hidden:false,querySelector:q=>q==='#sidebar.open'?{}:null,getElementById:()=>null},window:{location:{reload:()=>reloads++}},api:async()=>{requests++;return {role:'admin',user:{staffRole:'supervisor',isOwner:false,permissions:c.granted},state:{}};},render:()=>renders++,granted:['dienst.bekijken']});
 vm.runInContext(source,c);
 assert.equal(vm.runInContext('pbSyncSafe()',c),false);
 assert.equal(vm.runInContext('pbSyncSafe(true)',c),true);
 await vm.runInContext('pbSyncNow(true)',c);
 assert.equal(requests,1);assert.equal(reloads,0);assert.equal(renders,0);
 c.dirty=true;c.granted.push('planning.intelligent','planning.prognose');
 await vm.runInContext('pbSyncNow(true)',c);
 assert.equal(requests,1);assert.equal(reloads,0);
 c.dirty=false;
 await vm.runInContext('pbSyncNow()',c);
 assert.equal(requests,2);assert.equal(reloads,1);assert.equal(renders,0);
});
