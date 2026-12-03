import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const h=JSON.parse(s.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
const code=h.slice(h.indexOf('function pbMobileItems('),h.indexOf('function render(){',h.indexOf('function pbMobileItems(')));
test('Mobiele navigatie toont uitsluitend toegestane routes per rol',()=>{
 const c=vm.createContext({icon:()=>'',pbCanOpen:()=>true});vm.runInContext(code,c);
 const admin=vm.runInContext("pbMobileNavigation('admin','controle')",c);
 const viewer=vm.runInContext("pbMobileNavigation('viewer','rooster')",c);
 assert.match(admin,/data-go="controle" class="active" aria-current="page"/);
 assert.match(viewer,/data-go="rooster" class="active" aria-current="page"/);
 assert.doesNotMatch(viewer,/data-go="controle"|data-go="dienst"/);
 assert.match(viewer,/data-mobile-action="year"/);
 for(const html of [admin,viewer]){assert.match(html,/data-mobile-action="notifications"/);assert.match(html,/data-mobile-action="menu"/);}
});
test('Mobiele externe routes beschermen invoer en blokkeren onjuiste rollen',async()=>{
 let toggled=0;const c=vm.createContext({icon:()=>'',USER_ROLE:'admin',dirty:true,pbFlushPending:async()=>!c.dirty,confirm:()=>false,window:{location:{href:''}},pbToggleSidebar:()=>toggled++});
 vm.runInContext(code,c);await vm.runInContext("pbMobileAction('notifications')",c);await vm.runInContext("pbMobileAction('menu')",c);
 assert.equal(c.window.location.href,'');assert.equal(toggled,1);
 c.dirty=false;await vm.runInContext("pbMobileAction('year')",c);assert.equal(c.window.location.href,'');
 await vm.runInContext("pbMobileAction('notifications')",c);assert.equal(c.window.location.href,'/notifications');
 c.USER_ROLE='viewer';await vm.runInContext("pbMobileAction('year')",c);assert.equal(c.window.location.href,'/my-year');
});
