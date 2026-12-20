import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './helpers/app.mjs';
import {REGISTRY,CATEGORIES,searchSettings,previewImport,exportSettings,settingsDiff,validateChange} from '../app-settings.js';
import {normalizeLayout,layoutFromForm,SECTIONS} from '../admin-dashboard.js';

const withApp=fn=>async()=>{const a=await app();try{await fn(a);}finally{await a.close();}};
const putSettings=async(a,value)=>{const b=await(await a.request('/api/bootstrap',{cookie:a.cookies.owner})).json();return a.request('/api/settings',{cookie:a.cookies.owner,method:'PUT',json:value,headers:{'If-Match':b.versions.settings}});};
const grant=async(a,permission)=>{await a.request('/api/bootstrap',{cookie:a.cookies.supervisor});const id=(await a.DB.prepare("SELECT id FROM user_accounts WHERE person_id='person-0'").first()).id;await a.DB.prepare('INSERT OR REPLACE INTO pb_right_exceptions VALUES(?,?,1,NULL)').bind(id,permission).run();};

test('register: unieke ids, iedere categorie bestaat en geen geheimen in het register',()=>{
 const ids=REGISTRY.map(e=>e.id);assert.equal(new Set(ids).size,ids.length);
 const cats=new Set(CATEGORIES.map(c=>c[0]));for(const e of REGISTRY)assert.ok(cats.has(e.cat),e.id);
 assert.equal(CATEGORIES.length,26,'alle categorieën uit de opdracht');
 assert.doesNotMatch(JSON.stringify(REGISTRY),/pin_hash|token_hash|activation_hash|LOGIN_PIN|secret/i);
});
test('zoeken op naam, omschrijving, categorie en trefwoorden (zonder accenten)',()=>{
 assert.ok(searchSettings('nachtdienst').some(e=>e.id==='dienst.night'));
 assert.ok(searchSettings('idle').some(e=>e.id==='beveiliging.vergrendeling'));
 assert.ok(searchSettings('bigbag').some(e=>e.id==='proces.configuratie'));
 assert.ok(searchSettings('e-mailrapportages').some(e=>e.cat==='email'),'op categorienaam');
 assert.equal(searchSettings('','leiding').every(e=>e.cat==='leiding'),true);
 assert.equal(searchSettings('bestaatnietxyz').length,0);
});
test('validatie: tijden, dubbele diensttijden, leiding minimum boven gewenst, vergrendeling',()=>{
 const data={settings:{morning:'06:00',afternoon:'14:00',night:'22:00',leadership:{targetHours:2,minimumHours:2,autoReplace:true}}};
 const e=id=>REGISTRY.find(x=>x.id===id);
 assert.match(validateChange(e('dienst.morning'),'6u',data),/UU:MM/);
 assert.match(validateChange(e('dienst.morning'),'14:00',data),/zelfde tijdstip/);
 assert.equal(validateChange(e('dienst.morning'),'05:30',data),null);
 assert.match(validateChange(e('leiding.minimumHours'),3,data),/niet hoger/);
 assert.match(validateChange(e('beveiliging.vergrendeling'),7,data),/Kies/);
});
test('export bevat alleen registerwaarden; import valideert, toont verschillen en weigert onbekende sleutels',()=>{
 const data={settings:{morning:'06:00',afternoon:'14:00',night:'22:00'},idle:5,environment:'staging',version:'x',generatedAt:0};
 const out=exportSettings(data);assert.deepEqual(Object.keys(out.values).sort(),['beveiliging.vergrendeling','dienst.afternoon','dienst.morning','dienst.night']);
 const ok=previewImport(JSON.stringify({...out,values:{...out.values,'dienst.morning':'05:45'}}),data);
 assert.deepEqual(ok.errors,[]);assert.equal(ok.rows.filter(r=>r.changed).length,1);
 const bad=previewImport(JSON.stringify({...out,values:{'account.pin':'1234','dienst.night':'06:00'}}),data);
 assert.equal(bad.errors.length,2);
 assert.match(previewImport('{',data).errors[0],/geen geldige JSON/);
 assert.match(previewImport(JSON.stringify({format:'x'}),data).errors[0],/geen exportbestand/);
 assert.deepEqual(settingsDiff({morning:'06:00'},{morning:'05:00'}).map(d=>d[0]),['dienst.morning']);
});
test('dashboardindeling: alerts en status nooit verborgen, standaard herstelbaar',()=>{
 const l=normalizeLayout({order:['actions','zzz'],hidden:['alerts','status','tests'],collapsed:['alerts','storage']});
 assert.equal(l.order[0],'actions');assert.equal(l.order.length,SECTIONS.length);
 assert.deepEqual(l.hidden,['tests']);assert.deepEqual(l.collapsed,['storage']);
 const f=new URLSearchParams({'pos:tests':'1','cur:tests':'8','pos:status':'1','cur:status':'1'});assert.equal(layoutFromForm(f).order[0],'tests');
 assert.deepEqual(normalizeLayout('kapot').order,SECTIONS.map(s=>s[0]));
});

test('beheerdersdashboard: alleen hoofdbeheerder standaard, toont onbekend eerlijk, geen geheimen',withApp(async a=>{
 assert.equal((await a.request('/admin-dashboard')).status,302);
 for(const role of ['supervisor','second','operator'])assert.equal((await a.request('/admin-dashboard',{cookie:a.cookies[role]})).status,403,role);
 const res=await a.request('/admin-dashboard',{cookie:a.cookies.owner});assert.equal(res.status,200);
 const html=await res.text();
 for(const part of ['Applicatiestatus','Centraal waarschuwingenoverzicht','Accounts en beveiliging','Database en opslag','GitHub en Cloudflare','Snelle beheeracties'])assert.ok(html.includes(part),part);
 for(const part of ['Applicatie bereikbaar: ja','Laatste systeemcontrole','Niet-afgesloten diensten','Open checklisttaken','Laatste geslaagde herstelproef','Actieve medewerkers','Handmatig herstelpunt maken','Systeemcontrole uitvoeren','Testcentrum'])assert.ok(html.includes(part),part);
 assert.doesNotMatch(html,/pin_hash|activation_hash|token_hash/);
 assert.ok(html.includes('Testcentrum is nog niet beschikbaar')||html.includes('alleen op staging'));
 const api=await(await a.request('/api/admin-dashboard',{cookie:a.cookies.owner})).json();
 assert.equal(typeof api.accounts.active,'number');assert.equal(typeof api.activePeople,'number');assert.equal(typeof api.unclosedShifts,'number');assert.ok(Array.isArray(api.alerts));
 assert.equal(JSON.stringify(api).includes('pin_hash'),false);
 await grant(a,'beheer.dashboard');
 assert.equal((await a.request('/admin-dashboard',{cookie:a.cookies.supervisor})).status,200,'fijnmazig recht geeft toegang');
 assert.equal((await a.request('/admin-dashboard/alert',{cookie:a.cookies.supervisor,method:'POST',form:{id:'backup:old',status:'Opgelost'}})).status,403,'status wijzigen alleen hoofdbeheerder');
}));
test('beheerdersdashboard: persoonlijke indeling opslaan en herstellen, waarschuwingsstatus en CSRF',withApp(async a=>{
 const save=await a.request('/admin-dashboard/layout',{cookie:a.cookies.owner,method:'POST',form:{'pos:actions':'1','show:status':'1','fold:storage':'1'}});
 assert.equal(save.status,303);
 const stored=JSON.parse((await a.DB.prepare("SELECT value FROM pb_ui_preferences WHERE key='admin-dashboard:owner'").first()).value);
 assert.equal(stored.order[0],'actions');assert.ok(stored.hidden.includes('tests'));assert.ok(stored.collapsed.includes('storage'));
 await a.request('/admin-dashboard/layout',{cookie:a.cookies.owner,method:'POST',form:{reset:'1'}});
 assert.equal(await a.DB.prepare("SELECT value FROM pb_ui_preferences WHERE key='admin-dashboard:owner'").first(),null);
 assert.equal((await a.request('/admin-dashboard/layout',{cookie:a.cookies.owner,method:'POST',form:{reset:'1'},headers:{Origin:'https://evil.example'}})).status,403);
 assert.equal((await a.request('/admin-dashboard/alert',{cookie:a.cookies.owner,method:'POST',form:{id:'x; DROP',status:'Opgelost'}})).status,400);
 assert.equal((await a.request('/admin-dashboard/alert',{cookie:a.cookies.owner,method:'POST',form:{id:'backup:old',status:'In behandeling'}})).status,303);
 assert.equal((await a.DB.prepare("SELECT status FROM pb_admin_alert_state WHERE id='backup:old'").first()).status,'In behandeling');
}));

test('instellingenbeheer: toegang, zoeken, afwijking en standaardwaarde zonder opgeslagen waarde',withApp(async a=>{
 for(const role of ['supervisor','second','operator'])assert.equal((await a.request('/app-settings',{cookie:a.cookies[role]})).status,403,role);
 const html=await(await a.request('/app-settings?q=nachtdienst',{cookie:a.cookies.owner})).text();
 assert.ok(html.includes('Nachtdienst'));assert.ok(html.includes('Zoekresultaten'));
 const all=await(await a.request('/app-settings',{cookie:a.cookies.owner})).text();
 assert.ok(all.includes('Automatische sessievergrendeling'));assert.doesNotMatch(all,/pin_hash|LOGIN_PIN/);
}));
test('instellingenbeheer: herstel naar standaard via dezelfde bron, met geschiedenis, bevestiging en versiecontrole',withApp(async a=>{
 const before=JSON.parse((await a.DB.prepare("SELECT value FROM planner_data WHERE key='settings'").first()).value);
 // Wijziging via het bestaande scherm (PUT /api/settings) wordt per instelling vastgelegd.
 const put=await putSettings(a,{...before,morning:'05:30'});
 assert.equal(put.status,200,await put.clone().text());
 const h=await a.DB.prepare("SELECT * FROM pb_setting_history WHERE setting='dienst.morning'").first();
 assert.equal(JSON.parse(h.new_value),'05:30');
 assert.equal((await a.request('/app-settings/restore',{cookie:a.cookies.owner,method:'POST',form:{setting:'dienst.morning',target:'default'}})).status,200,'zonder bevestiging: foutmelding, niets gewijzigd');
 assert.equal(JSON.parse((await a.DB.prepare("SELECT value FROM planner_data WHERE key='settings'").first()).value).morning,'05:30');
 const r=await a.request('/app-settings/restore',{cookie:a.cookies.owner,method:'POST',form:{setting:'dienst.morning',target:'default',confirm:'1',reason:'Fictieve test'}});
 assert.equal(r.status,303,(await r.clone().text()).match(/pb-set-notice err[^<]*<|role="alert">[^<]*/)?.[0]);
 const after=JSON.parse((await a.DB.prepare("SELECT value FROM planner_data WHERE key='settings'").first()).value);
 assert.equal(after.morning,'06:00');assert.equal(after.afternoon,before.afternoon);
 const last=await a.DB.prepare("SELECT * FROM pb_setting_history WHERE setting='dienst.morning' ORDER BY id DESC").first();
 assert.equal(last.reason,'Fictieve test');assert.equal(last.source,'standaard hersteld');
 // Terug naar de eerdere waarde 05:30.
 const prev=await a.DB.prepare("SELECT id FROM pb_setting_history WHERE setting='dienst.morning' AND old_value=?").bind(JSON.stringify('05:30')).first();
 assert.equal((await a.request('/app-settings/restore',{cookie:a.cookies.owner,method:'POST',form:{setting:'dienst.morning',target:'history:'+prev.id,confirm:'1'}})).status,303);
 assert.equal(JSON.parse((await a.DB.prepare("SELECT value FROM planner_data WHERE key='settings'").first()).value).morning,'05:30');
 // Een herstel dat tot dubbele diensttijden leidt wordt geweigerd.
 assert.equal((await putSettings(a,{...after,morning:'05:30',afternoon:'06:00'})).status,200);
 const refused=await(await a.request('/app-settings/restore',{cookie:a.cookies.owner,method:'POST',form:{setting:'dienst.morning',target:'default',confirm:'1'}})).text();
 assert.ok(refused.includes('zelfde tijdstip'));
}));
test('instellingenbeheer: export zonder geheimen en import met voorbeeld, reden en bevestiging',withApp(async a=>{
 const exp=await a.request('/app-settings/export',{cookie:a.cookies.owner});assert.equal(exp.status,200);
 const doc=await exp.json();assert.equal(doc.format,'ploeg-b-instellingen');assert.doesNotMatch(JSON.stringify(doc),/pin|token|@/i);
 doc.values['beveiliging.vergrendeling']=10;
 const preview=await(await a.request('/app-settings/import',{cookie:a.cookies.owner,method:'POST',form:{json:JSON.stringify(doc)}})).text();
 assert.ok(preview.includes('Voorbeeld van import'));
 assert.equal((await a.DB.prepare('SELECT idle_minutes FROM pb_security_settings WHERE id=1').first())?.idle_minutes??5,5,'voorbeeld wijzigt niets');
 assert.ok((await(await a.request('/app-settings/import/apply',{cookie:a.cookies.owner,method:'POST',form:{json:JSON.stringify(doc),confirm:'1'}})).text()).includes('reden'));
 assert.equal((await a.request('/app-settings/import/apply',{cookie:a.cookies.owner,method:'POST',form:{json:JSON.stringify(doc),confirm:'1',reason:'Fictieve import'}})).status,303);
 assert.equal((await a.DB.prepare('SELECT idle_minutes FROM pb_security_settings WHERE id=1').first()).idle_minutes,10);
 await grant(a,'instellingen.centraal_bekijken');
 assert.equal((await a.request('/app-settings',{cookie:a.cookies.supervisor})).status,200);
 assert.equal((await a.request('/app-settings/export',{cookie:a.cookies.supervisor})).status,403,'exporteren is een apart recht');
 assert.equal((await a.request('/app-settings/import/apply',{cookie:a.cookies.supervisor,method:'POST',form:{json:'{}',confirm:'1',reason:'x'}})).status,403);
}));
test('instellingenbeheer: rechtstreeks wijzigen met validatie, reden bij grote gevolgen en geschiedenis',withApp(async a=>{
 const html=await(await a.request('/app-settings?q=ochtenddienst',{cookie:a.cookies.owner})).text();
 assert.match(html,/action="\/app-settings\/save"/);
 const save=f=>a.request('/app-settings/save',{cookie:a.cookies.owner,method:'POST',form:f});
 let r=await(await save({setting:'dienst.morning',value:'05:45',confirm:'1'})).text();assert.match(r,/reden/i,'reden verplicht bij grote gevolgen');
 r=await(await save({setting:'dienst.morning',value:'25:00',confirm:'1',reason:'Fictief'})).text();assert.match(r,/UU:MM/);
 r=await(await save({setting:'dienst.morning',value:'14:00',confirm:'1',reason:'Fictief'})).text();assert.match(r,/zelfde tijdstip/);
 assert.equal((await save({setting:'dienst.morning',value:'05:45',confirm:'1',reason:'Fictieve wijziging'})).status,303);
 assert.equal(JSON.parse((await a.DB.prepare("SELECT value FROM planner_data WHERE key='settings'").first()).value).morning,'05:45');
 const h=await a.DB.prepare("SELECT * FROM pb_setting_history WHERE setting='dienst.morning' ORDER BY id DESC").first();
 assert.equal(h.reason,'Fictieve wijziging');assert.equal(h.source,'instellingenbeheer');assert.equal(JSON.parse(h.new_value),'05:45');
 // Dezelfde bron: de bootstrap van de app ziet direct de nieuwe waarde.
 assert.equal((await(await a.request('/api/bootstrap',{cookie:a.cookies.owner})).json()).state.settings.morning,'05:45');
 assert.equal((await save({setting:'leiding.targetHours',value:'3',confirm:'1'})).status,303);
 r=await(await save({setting:'leiding.minimumHours',value:'4',confirm:'1'})).text();assert.match(r,/niet hoger/);
 assert.equal((await save({setting:'beveiliging.vergrendeling',value:'10',confirm:'1',reason:'Fictief'})).status,303);
 assert.equal((await a.DB.prepare('SELECT idle_minutes FROM pb_security_settings WHERE id=1').first()).idle_minutes,10);
 r=await(await save({setting:'ploegencyclus.cyclus',value:'x',confirm:'1'})).text();assert.match(r,/niet rechtstreeks te wijzigen/);
 await grant(a,'instellingen.centraal_bekijken');await grant(a,'instellingen.centraal_wijzigen');
 assert.equal((await a.request('/app-settings/save',{cookie:a.cookies.supervisor,method:'POST',form:{setting:'beveiliging.vergrendeling',value:'1',confirm:'1',reason:'x'}})).status,200,'toont fout');
 assert.equal((await a.DB.prepare('SELECT idle_minutes FROM pb_security_settings WHERE id=1').first()).idle_minutes,10,'vergrendeling blijft alleen voor de hoofdbeheerder');
 assert.equal((await a.request('/app-settings/save',{cookie:a.cookies.operator,method:'POST',form:{setting:'dienst.night',value:'21:00',confirm:'1',reason:'x'}})).status,403);
}));
