import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../worker.js',import.meta.url),'utf8');const h=JSON.parse(s.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
test('Persoonlijke instellingen alleen bereikbaar met toegangsrecht',()=>{
 const start=h.indexOf("const go=e.target.closest('[data-go]')"),end=h.indexOf('const vd=',start);const handler='(async()=>{'+h.slice(start,end)+'})()';
 for(const allowed of [true,false])for(const target of ['instellingen','rooster','viewer','medewerkers']){
  const ctx=vm.createContext({e:{target:{closest:()=>({dataset:{go:target}})}},USER_ROLE:'viewer',view:'viewer',pbCanOpen:key=>key!=='instellingen'||allowed,pbCloseSidebar(){},render(){},window:{scrollTo(){}},navigate(){throw Error('Viewer mag niet in beheerdersnavigatie terechtkomen');}});
  vm.runInContext(handler,ctx);assert.equal(ctx.view,target==='medewerkers'?'viewer':target==='instellingen'&&!allowed?'notifications':target);
 }
});
test('Profielmenu heeft geen dubbele instellingenknop, maar behoudt persoonlijke acties',()=>{
 assert(!h.includes('id="accountSettings"'));
 assert(!h.includes("closest('#accountSettings')"));
 assert(h.includes('class="account-lock account-notifications" href="/notifications"'));
 assert(h.includes("link.href='/account'"));
 assert(h.includes('id="accountLock"'));
 assert(h.includes('class="account-logout" href="/logout"'));
});

test('Persoonlijke instellingen zijn rechtgebonden; operators behouden Meldingen',()=>{
 const a=h.indexOf('function pbViewerNavigation('),b=h.indexOf('function pbViewerSettings(',a);const nav=vm.runInNewContext(h.slice(a,b)+';pbViewerNavigation;', {icon:()=>'',pbMay:()=>true});
 assert(nav('viewer').includes('Instellingen'));
 const restricted=vm.runInNewContext(h.slice(a,b)+';pbViewerNavigation;', {icon:()=>'',pbMay:()=>false});
 assert(!restricted('viewer').includes('Instellingen'));
 assert(h.includes("pbAdminNavigation(view==='shift-history'?'controle':view)"));
 // Definitieve menustructuur (P7 §3): Meldingen blijft in Beheer & beveiliging; volgorde wordt bewaakt door quality.test.mjs.
 assert(/\['beheer','Beheer & beveiliging','shield',\[[^\]]*'notifications'/.test(h));
 assert(!h.includes('Algemene instellingen'));
 assert(!s.includes("instellingen:'Algemene instellingen'"));
 assert(h.includes("if(key==='instellingen')return 'instellingen'"));
 assert(nav('notifications').includes('data-go="notifications" class="active"'));
});
