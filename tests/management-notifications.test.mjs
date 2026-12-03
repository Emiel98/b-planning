import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const start=source.indexOf('const PAGE_TEMPLATE = ')+'const PAGE_TEMPLATE = '.length;
const html=JSON.parse(source.slice(start,source.indexOf(';\n',start)));
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
test('Nieuwe beheeronderdelen behouden de opgeslagen menuvolgorde',()=>{
 const code=slice(source,'const PB_MENU_GROUPS=','async function pbMenuOrder(');
 const normalize=vm.runInNewContext(code+';pbNormalizeMenuOrder;');
 const actual=normalize({groups:['beheer','planning'],items:{beheer:['roles','instellingen','security','changes']}});
 assert.equal(actual.groups[0],'beheer');assert.deepEqual(Array.from(actual.items.beheer.slice(0,3)),['roles','security','changes']);
 assert.ok(!actual.items.beheer.includes('instellingen'));
 for(const key of ['notifications','report-mail','backups','menu-order','diensttijden','gegevens'])assert.ok(actual.items.beheer.includes(key));
 assert.equal(new Set(actual.items.beheer).size,actual.items.beheer.length);
});
test('Meldingen openen in de hoofdapp en de verzendknop opent een native dialoog',()=>{
 const init=vm.runInNewContext(slice(html,'function pbInitialView()','function render(){')+';pbInitialView;', {location:{pathname:'/notifications/manage',search:''},URLSearchParams,PB_MANAGEMENT_PATHS:{}});
 assert.equal(init(),'notifications');assert.match(html,/function pbOpenCompose\(/);assert.match(html,/document\.createElement\('dialog'\)/);assert.match(html,/dialog\.showModal\(\)/);
 assert.match(html,/notifications:pbRenderNotifications/);assert.match(html,/function pbInitPushControls\(root\)/);
 assert.match(source,/data-pb-manual-content/);assert.match(source,/data-pb-notifications-content/);
});
test('Melding verzenden behoudt verzendrecht, CSRF, aanvraag-ID en bevestiging',()=>{
 const route=slice(source,"if(path==='/notifications/send'","if(path==='/notifications'&&request.method==='GET')");
 assert.match(route,/permit\('meldingen.versturen'\)/);assert.match(route,/csrfOK\(request,url\)/);assert.match(route,/ON CONFLICT\(id\) DO NOTHING/);
 const modal=slice(html,'async function pbOpenCompose(','function pbNotificationSettingsCard()');
 assert.match(modal,/if\(!pbMay\('meldingen.versturen'\)/);assert.match(modal,/sending=true;submit.disabled=true;close.disabled=true/);assert.match(modal,/reply.url.searchParams.get\('sent'\)===id/);
});
test('Instellingen, diensttijden en gegevens zijn aparte beheeronderdelen met bestaande rechten',()=>{
 assert.match(html,/diensttijden:'instellingen.bekijken',gegevens:'instellingen.bekijken'/);
 assert.match(html,/\['instellingen','diensttijden','gegevens'\].includes\(view\)&&!pbMay\('instellingen.bewerken'\)/);
 assert.match(html,/diensttijden:renderSettingsTimes,gegevens:renderSettingsData/);
});
