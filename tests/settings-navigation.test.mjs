import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');const h=JSON.parse(s.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
test('Medewerker kan Instellingen via de echte menuklik openen',()=>{
 const start=h.indexOf("const go=e.target.closest('[data-go]')"),end=h.indexOf('const vd=',start);const handler='(async()=>{'+h.slice(start,end)+'})()';
 for(const target of ['instellingen','rooster','viewer','medewerkers']){
  const ctx=vm.createContext({e:{target:{closest:()=>({dataset:{go:target}})}},USER_ROLE:'viewer',view:'viewer',pbCloseSidebar(){},render(){},window:{scrollTo(){}},navigate(){throw Error('Viewer mag niet in beheerdersnavigatie terechtkomen');}});
  vm.runInContext(handler,ctx);assert.equal(ctx.view,target==='medewerkers'?'viewer':target);
 }
});
test('Profielmenu toont Instellingen en directe Meldingen voor beide rollen',()=>{
 assert(h.includes('class="account-lock account-notifications" href="/notifications"'));
 const begin=h.indexOf('function pbApplyIdentity('),end=h.indexOf('// Persoonlijk accountbeheer',begin),fn=h.slice(begin,end);
 for(const role of ['viewer','admin']){const elements={};const ctx=vm.createContext({document:{getElementById:id=>elements[id]??=(id==='accountSettings'?{hidden:true}:{}),querySelector:()=>({})}});vm.runInContext(fn+';pbApplyIdentity({name:"Thijs",role:"'+role+'"})',ctx);assert.equal(elements.accountSettings.hidden,false);}
 const beginClick=h.indexOf("if(!event.target.closest('#accountSettings'))return;");const endClick=h.indexOf('\n});',beginClick);let route;const ctx=vm.createContext({event:{target:{closest:()=>true}},document:{getElementById:()=>({setAttribute(){}})},navigate:v=>route=v});vm.runInContext('(()=>{'+h.slice(beginClick,endClick)+'})()',ctx);assert.equal(route,'instellingen');
});

test('Instellingen staat bij Beheer & beveiliging en blijft via profiel bereikbaar',()=>{
 const a=h.indexOf('function pbViewerNavigation('),b=h.indexOf('function pbViewerSettings(',a);const nav=vm.runInNewContext(h.slice(a,b)+';pbViewerNavigation;', {icon:()=>'',pbMay:()=>true});
 assert(!nav('viewer').includes('Instellingen'));
 assert(h.includes("pbAdminNavigation(view==='shift-history'?'controle':view)"));
 assert(h.includes("['beheer','Beheer & beveiliging','shield',['instellingen','notifications',...Object.keys(PB_MANAGEMENT_PATHS)"));
 assert(h.includes('id="accountSettings"'));
});
