import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
const html = JSON.parse(source.split('\n').find(line=>line.startsWith('const PAGE_TEMPLATE = ')).slice('const PAGE_TEMPLATE = '.length,-1));
const embedded = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('const nav='));

test('Worker en ingesloten webapp bevatten geldige JavaScript-syntaxis', () => {
 assert.ok(embedded, 'Webapp-script aanwezig');
 new vm.Script(source.replace(/^import .*;\n/gm, '').replace('export default {', 'const worker = {').replace(/^export \{.*\};$/gm,''), { filename: 'worker.js' });
 new vm.Script(embedded, { filename: 'webapp.js' });
});
test('Omgevingsspecifieke D1, R2 en cronconfiguratie blijven gescheiden', () => {
 const staging=config.name==='ploeg-b-planning-test';
 assert.ok(staging||config.name==='ploeg-b-planning');
 if(process.env.GITHUB_EVENT_NAME==='push'){
  if(process.env.GITHUB_REF==='refs/heads/main')assert.equal(staging,false);
  if(process.env.GITHUB_REF==='refs/heads/staging')assert.equal(staging,true);
  if(process.env.GITHUB_REF?.startsWith('refs/heads/integration/production-candidate-'))assert.equal(staging,false);
 }
 assert.equal(config.d1_databases.length,1);
 assert.equal(config.d1_databases[0].binding,'DB');
 assert.equal(config.d1_databases[0].database_id,staging?'e7c1ea96-dd27-496d-998b-49c35bb603b4':'e1eca765-a74e-4e3e-927e-587880cae2a7');
 assert.equal(config.main,staging?'staging-worker.js':'worker.js');
 assert.equal(config.vars?.STAGING_MODE,staging?'isolated':undefined);
 assert.deepEqual(config.r2_buckets,staging?[{binding:'STAGING_BACKUPS',bucket_name:'ploeg-b-backups-test'},{binding:'STAGING_DOCUMENTS',bucket_name:'ploeg-b-documents-test'}]:[{binding:'BACKUPS',bucket_name:'ploeg-b-backups'},{binding:'DOCUMENTS',bucket_name:'ploeg-b-documents'}]);
 assert.deepEqual(config.triggers.crons,['0 2 * * *','*/5 * * * *']);
});
test('Toegangscontrole voor beheerfuncties en persoonlijke gegevens aanwezig', () => {
 for (const route of ['/changes', '/backups', '/my-year', '/notifications']) assert.ok(source.includes("path==='"+route+"'"));
 assert.ok(source.includes("role!=='admin'"));
 assert.ok(source.includes('identity.userId'));
 assert.ok(source.includes('person_id'));
});
test('Nieuwe databasetabellen, roosterjaren en vakantie-intrekking aanwezig', () => {
 for (const table of ['pb_change_log', 'pb_messages', 'pb_backups', 'pb_backup_values']) assert.ok(source.includes('CREATE TABLE IF NOT EXISTS '+table));
 assert.ok(source.includes("['GET','POST','PUT','DELETE']"));
 assert.ok(embedded.includes('Array.from({length:9}'));
});

test('Web Push gebruikt persoonlijke accountrechten en een bestaande serviceworker', () => {
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_push_subscriptions'));
 assert.ok(source.includes("path==='/api/push/subscribe'"));
 assert.ok(source.includes("path==='/api/push/unsubscribe'"));
 assert.ok(source.includes("if(!identity.userId||!csrfOK(request,url))"));
 assert.ok(source.includes("user_id=?"));
 assert.ok(source.includes("self.addEventListener('push'"));
 const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url),'utf8'));
 assert.equal(packageJson.dependencies['@mmmike/web-push'], '1.5.0');
});

test('Een apparaat blijft aan exact een persoonlijk account gekoppeld',()=>{
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_devices'));
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_session_devices'));
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_device_codes'));
 assert.ok(source.includes('account.id!==device.user_id'), 'PIN van ander account wordt geweigerd');
 assert.ok(source.includes('if(!device||device.user_id!==row.user_id||device.id!==paired.device_id)return null'), 'sessie gebonden aan apparaat');
 assert.ok(source.includes("path==='/device/unlink'"), 'volledig afmelden vanaf PIN-scherm');
 assert.ok(source.includes("path==='/device/activate'"), 'nieuw apparaat vereist eigen code');
 assert.ok(source.includes("path==='/accounts/device-code'"), 'beheerder kan extra apparaatcode maken');
 assert.ok(source.includes("if(path==='/logout')"), 'bestaande vergrendeling blijft bestaan');
 assert.ok(source.includes("DELETE FROM pb_push_subscriptions WHERE device_id=?"), 'push op afgemeld apparaat wordt ingetrokken');
});

test('Oorspronkelijke beheerders-PIN mag op gekoppelde apparaten zonder her-koppeling',()=>{
 assert.ok(source.includes('if(!legacyAdmin){'), 'beheerder is uitgezonderd van de apparaatcheck');
 assert.ok(source.includes("await issueSession(env.DB,env,account?account.role:'admin',account?account.id:null,url.origin,account?device.id:null)"));
 assert.ok(source.includes("if(!account||account.id!==device.user_id)return fail"));
});

test('Elke extra apparaatcode kan onafhankelijk en slechts eenmaal worden gebruikt',()=>{
 assert.ok(source.includes('DELETE FROM pb_device_codes WHERE expires_at<=?'));
 assert.ok(source.includes('INSERT INTO pb_device_codes(lookup,user_id,salt,hash,expires_at)'));
 assert.ok(source.includes('DELETE FROM pb_device_codes WHERE lookup=? AND expires_at>?'));
 const section=source.slice(source.indexOf('async function pbDeviceActivationCode'),source.indexOf('async function pbIssuePairedSession'));
 assert.ok(!section.includes('DELETE FROM pb_device_codes WHERE user_id=?'), 'een nieuwe code wist eerdere geldige codes niet');
});


const pushClient=()=>{const a=embedded.indexOf('function pbInitPushControls(root)'),b=embedded.indexOf('let pbNotificationAutoOpened',a);assert.ok(a>=0&&b>a);return embedded.slice(a,b);};
test('Meldingenpagina laadt geldig script en vraagt geen toestemming bij openen', () => {
 const js=pushClient();
 new vm.Script(js,{filename:'meldingen.js'});
 assert.ok(js.includes('Notification.requestPermission()'),'toestemming uitsluitend na gebruikersactie');
 assert.ok(js.includes("on.addEventListener('click'"),'toestemming pas na klik');
 assert.ok(js.includes("'/api/push/status'"),'pushstatus server-side geverifieerd');
 assert.ok(!js.slice(0,js.indexOf("on.addEventListener('click'")).includes('Notification.requestPermission()'),'geen toestemmingspopup bij automatisch ophalen');
});
test('Meldingenstatus onderscheidt browsertoestemming en serverregistratie',async () => {
 const js=pushClient();
 async function testState(permission,subscribed,serverRegistered){
  const map=new Map();
  const el=id=>{
   if(!map.has(id))map.set(id,{textContent:'',dataset:{},hidden:false,disabled:false,addEventListener(){}});
   return map.get(id);
  };
  const context={
   document:{getElementById:el},
   window:{PushManager:class{},Notification:class{},addEventListener(){}},
   navigator:{serviceWorker:{getRegistration:async()=>subscribed?{pushManager:{getSubscription:async()=>({endpoint:'https://fcm.googleapis.com/test'})}}:null}},
   Notification:{permission},
   fetch:async url=>({ok:true,json:async()=>String(url).includes('/api/push/config')?{enabled:true,publicKey:'test'}:{registered:serverRegistered}}),
   Uint8Array,atob,setTimeout,clearTimeout,AbortSignal,
  };
  context.root={dataset:{pbLinked:'1',pbAccount:'Medewerker'},querySelector:selector=>el(selector.replace(/^\[id="|"\]$|^#/g,''))};
  await vm.runInNewContext(js.replace('status().catch(reportError);\n}','return status().catch(reportError);\n}')+'\npbInitPushControls(root);',context,{timeout:1000});
  return {overall:el('pb-push-overall').textContent,permission:el('pb-push-permission').textContent,registration:el('pb-push-registration').textContent,onHidden:el('pb-push-on').hidden,offHidden:el('pb-push-off').hidden};
 }
 const ok=await testState('granted',true,true);
 assert.equal(ok.overall,'Actief');assert.equal(ok.permission,'Toegestaan');assert.equal(ok.registration,'Actief');assert.equal(ok.onHidden,true);assert.equal(ok.offHidden,false);
 const notRegistered=await testState('granted',true,false);
 assert.equal(notRegistered.overall,'Niet actief');assert.equal(notRegistered.registration,'Nog niet bevestigd');assert.equal(notRegistered.onHidden,false);
 const unasked=await testState('default',false,false);
 assert.equal(unasked.permission,'Nog niet gevraagd');assert.equal(unasked.overall,'Niet actief');
 const denied=await testState('denied',false,false);
 assert.equal(denied.permission,'Geblokkeerd');assert.equal(denied.onHidden,true);
});
test('Jaaroverzicht registreert ziekteuren',()=> {
 assert.ok(source.includes("if(r.absenceType==='ziek')totals.ziek+="));
 assert.ok(source.includes("['Ziek',data.ziek+' uur']"));
});


test('Medewerkersportaal houdt drie aanwezige medewerkers zichtbaar, ook bij meerdere procesregels',()=>{
 const a=source.indexOf('function pbViewerSessions(sessions,');
 const b=source.indexOf('async function getBootstrap(db)',a);
 assert.ok(a>=0&&b>a,'veilige alleen-lezen transformatie bestaat');
 const transform=vm.runInNewContext(source.slice(a,b)+'\npbViewerSessions;',{pbStaffOn:p=>p?.active!==false});
 const sessions={'2026-11-25_2':{date:'2026-11-25',shift:2,rows:[
   {name:'Emiel',attendance:0,task:'Proces A',hours:2},
   {name:'Emiel',attendance:8,task:'Proces B',hours:6},
   {name:'Jan',attendance:'8',task:'',hours:''},
   {name:'Piet',attendance:8,task:'',hours:''},
   {name:'Tessa',attendance:'',task:'Verlof',hours:8},
 ]}};
 const transformed=transform(sessions)['2026-11-25_2'].rows;
 assert.equal(transformed.length,4,'geen van de vier namen valt weg');
 assert.equal(transformed.filter(r=>Number(r.attendance)>0).length,3,'drie aanwezigen');
 assert.equal(transformed.find(r=>r.name==='Emiel').attendance,8,'later gevonden uren overschrijven eerdere nul');
 assert.equal(transformed.find(r=>r.name==='Jan').attendance,8,'numerieke tekst wordt correct geteld');
 assert.equal(transformed.find(r=>r.name==='Tessa').absenceType,'verlof');
 assert.ok(source.includes('const sessions=pbViewerSessions(o.sessions,ownName,o.settings)'));
 assert.ok(embedded.includes("Ingepland · uren ontbreken"),'ook nog niet ingevulde medewerkers zijn zichtbaar');
});

test('Pushmeldingen matchen medewerkersnamen onafhankelijk van hoofdletters en spaties',()=>{
 const start=source.indexOf('function pbNormalizeStaffName(value)');
 const end=source.indexOf('async function pbMessagesFor(',start);
 assert.ok(start>=0&&end>start);
 const fn=vm.runInNewContext(source.slice(start,end)+'\npbNormalizeStaffName;');
 assert.equal(fn('  THIJS   '),fn('thijs'));
 assert.equal(fn('Thijs  Van  Dijk'),fn('thijs van dijk'));
 assert.ok(source.includes('names.map(pbNormalizeStaffName)'));
 assert.ok(source.includes('wanted.has(pbNormalizeStaffName(p.name))'));
});
test('Pushdiagnose stuurt uitsluitend naar huidig gekoppeld apparaat',()=>{
 assert.ok(source.includes("path==='/api/push/test'"));
 assert.ok(source.includes("if(!identity.userId||!identity.deviceId||!csrfOK(request,url))"));
 assert.ok(source.includes("WHERE endpoint=? AND user_id=? AND device_id=?"));
 assert.ok(source.includes("pbPushToUser(env.DB,env,identity.userId,"));
 assert.ok(source.includes("identity.deviceId,'Ploeg B · Testmelding',endpoint);"));
 assert.ok(source.includes("testEndpoint?' AND s.endpoint=?'"));
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_push_test_throttle'));
 assert.ok(source.includes('AND d.user_id=?'));
});
test('Meldingenpagina heeft een werkende persoonlijke testknop',()=>{
 const route=source.indexOf("if(path==='/notifications'&&request.method==='GET')");
 const start=source.indexOf('const controls=identity.userId?',route)+'const controls=identity.userId?'.length;
 const end=source.indexOf(":'<p class=\"notice\">",start);
 const html=JSON.parse(source.slice(start,end));
 const script=pushClient();
 assert.ok(html.includes('id="pb-push-test"'));
 assert.ok(script.includes("test.addEventListener('click'"));
 assert.ok(script.includes("api('/api/push/test'"));
 new vm.Script(script);
});

test('Een verlopen of ontbrekende pushregistratie wordt bij inschakelen vervangen',()=>{
 const js=pushClient();
 new vm.Script(js,{filename:'push-herstel.js'});
 assert.ok(js.includes("mustRenew=!server.registered||!sameKey"));
 assert.ok(js.includes('bounded(sub.unsubscribe()'));
 assert.ok(js.includes("bounded(navigator.serviceWorker.ready"));
 assert.ok(js.includes('reg.pushManager.subscribe'));
 assert.ok(js.includes("api('/api/push/subscribe'"));
 assert.ok(source.includes("DELETE FROM pb_push_test_throttle WHERE device_id=?"));
});


test('Pushactivering herstelt verlopen abonnementen en geeft knoppen vrij bij vastgelopen serviceworker',async()=>{
 const js=pushClient();
 for(const stuck of [false,true]){
  const nodes=new Map(),calls=[];
  const el=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',dataset:{},hidden:false,disabled:false,handlers:{},addEventListener(type,fn){this.handlers[type]=fn;}});return nodes.get(id);};
  const old={endpoint:'https://example.test/old',unsubscribe:async()=>{calls.push('unsubscribe');return true;}};
  const fresh={endpoint:'https://example.test/new',toJSON:()=>({endpoint:'https://example.test/new'})};
  let current=old,registered=false;
  const reg={active:stuck?null:{},pushManager:{getSubscription:async()=>current,subscribe:async()=>{calls.push('subscribe');current=fresh;return fresh;}}};
  const context={window:{PushManager:class{},Notification:class{}},navigator:{serviceWorker:{getRegistration:async()=>reg,ready:stuck?new Promise(()=>{}):Promise.resolve(reg)}},Notification:{permission:'granted'},Uint8Array,atob,AbortSignal,setTimeout:(fn,ms)=>setTimeout(fn,Math.min(ms,20)),clearTimeout,
   fetch:async(url,options)=>({ok:true,json:async()=>{if(url==='/api/push/config')return {enabled:true,publicKey:'dGVzdA'};if(url==='/api/push/status')return {registered};if(url==='/api/push/subscribe'){calls.push('register');registered=true;return {ok:true};}return {items:[]};}})};
  context.root={dataset:{pbLinked:'1',pbAccount:'Medewerker'},querySelector:selector=>el(selector.replace(/^\[id="|"\]$|^#/g,'')),setAttribute(){}};
  await vm.runInNewContext(js.replace('status().catch(reportError);\n}','return status().catch(reportError);\n}')+'\npbInitPushControls(root);',context,{timeout:1000});
  await el('pb-push-on').handlers.click();
  assert.equal(el('pb-push-on').disabled,false);
  assert.equal(el('pb-push-refresh').disabled,false);
  if(stuck){assert.match(el('pb-push-status').textContent,/duurt te lang/);assert.equal(el('pb-push-overall').textContent,'Controle nodig');assert.deepEqual(calls,[]);}
  else{assert.deepEqual(calls,['unsubscribe','subscribe','register']);assert.equal(el('pb-push-overall').textContent,'Actief');}
 }
});

test('Beheerders kunnen een handmatige melding aan één of alle actieve accounts richten',()=>{
 const a=source.indexOf('function pbManualRecipients(accounts,people,target)');
 const b=source.indexOf('async function pbManualNotificationPage(',a);
 assert.ok(a>=0&&b>a);
 const select=vm.runInNewContext(source.slice(a,b)+'\npbManualRecipients;',{pbStaffOn:p=>p?.active!==false});
 const people=[{id:'p1',active:true},{id:'p2',active:true},{id:'p3',active:false}];
 const accounts=[{id:'u1',person_id:'p1',active:1},{id:'u2',person_id:'p2',active:1},{id:'u3',person_id:'p3',active:1},{id:'u4',person_id:'p1',active:0}];
 assert.deepEqual(Array.from(select(accounts,people,'all')).map(x=>x.id),['u1','u2']);
 assert.deepEqual(Array.from(select(accounts,people,'u1')).map(x=>x.id),['u1']);
 assert.deepEqual(Array.from(select(accounts,people,'u3')).map(x=>x.id),[]);
 assert.deepEqual(Array.from(select(accounts,people,'invalid')).map(x=>x.id),[]);
});
test('Handmatige meldingen zijn admin-only, gecontroleerd en worden niet dubbel verstuurd',()=>{
 assert.ok(source.includes("path==='/notifications/manage'&&request.method==='GET'"));
 assert.ok(source.includes("path==='/notifications/send'&&request.method==='POST'"));
 const start=source.indexOf("if(path==='/notifications/send'&&request.method==='POST')");
 const end=source.indexOf("if(path==='/notifications'&&request.method==='GET')",start);
 const route=source.slice(start,end);
 assert.ok(route.includes("if(!permit('meldingen.versturen'))"),'alleen rollen met meldingsrechten');
 assert.ok(route.includes('!csrfOK(request,url)'),'CSRF controle');
 assert.ok(route.includes("if(recipients.length>100)"),'maximale omvang');
 assert.ok(route.includes('ON CONFLICT(id) DO NOTHING'),'dubbele verzendactie idempotent');
 assert.ok(route.includes('INSERT OR IGNORE INTO pb_messages(user_id,ts,title,message,custom_send_id)'),'in-app opslag');
 assert.ok(route.includes('ctx.waitUntil(dispatch)'),'pushverzending na opslaan');
 assert.ok(route.includes('pbDispatchManualPush(env.DB,env,recipients,requestId,title,body)'),'gerichte verzending met aangepaste titel');
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_custom_sends'));
 assert.ok(source.includes('ALTER TABLE pb_messages ADD COLUMN title TEXT'));
});
test('Handmatige berichten worden veilig als titel en tekst getoond',()=>{
 assert.ok(source.includes("x.title?'<strong>'+pbEscape(x.title)"));
 assert.ok(source.includes('pbEscape(x.message)'));
 assert.ok(source.includes('htmlEsc(a.name)'));
 assert.ok(source.includes('htmlEsc(x.title)'));
 const start=source.indexOf('async function pbManualNotificationPage(');
 const end=source.indexOf('async function pbSnapshot(',start);
 assert.ok(start>=0&&end>start);
 assert.ok(source.slice(start,end).includes("confirm("));
 assert.ok(source.slice(start,end).includes('maxlength="500"'));
});


test('Windows-achtergrondmeldingen zijn uitgelegd zonder nieuwe browserbeperkingen',()=>{
 const p=source.indexOf("if(path==='/notifications'&&request.method==='GET')");
 const start=source.indexOf('const controls=identity.userId?',p)+'const controls=identity.userId?'.length;
 const end=source.indexOf(":'<p class=\"notice\">",start);
 const html=JSON.parse(source.slice(start,end));
 assert.ok(html.includes('Pushmeldingen op je Windows-pc'));
 assert.ok(html.includes('edge://settings/system'));
 assert.ok(html.includes('Testmelding sturen'));
 assert.ok(html.includes('eigen apparaatcode'));
 assert.ok(source.includes("self.addEventListener('push'"));
 assert.ok(source.includes('self.registration.showNotification'));
});


test('Gekoppelde apparaten tonen technische gegevens en hebben een bewerkbare naam',()=>{
 assert.ok(source.includes('CREATE TABLE IF NOT EXISTS pb_device_metadata'));
 assert.ok(source.includes('function pbParseDeviceInfo'));
 assert.ok(source.includes('async function pbTouchDeviceMetadata'));
 assert.ok(source.includes('m.custom_name,m.device_name,m.device_type,m.os,m.browser,m.last_seen_at'));
 assert.ok(source.includes('name="device_name"'));
 assert.ok(source.includes("String(f.get('action')||'')==='rename'"));
 assert.ok(source.includes('Apparaatnaam gewijzigd naar'));
 assert.ok(source.includes('Apparaat nog niet geïdentificeerd'));
 assert.ok(source.includes('Dit is het huidige apparaat'));
});

test('Apparaatherkenning herkent gangbare telefoons, tablets en browsers',()=>{
 const start=source.indexOf('function pbParseDeviceInfo(');
 const end=source.indexOf('\nasync function pbTouchDeviceMetadata',start);
 assert.ok(start>=0&&end>start);
 const parse=vm.runInNewContext(source.slice(start,end)+'\npbParseDeviceInfo;');
 const samsung=parse('Mozilla/5.0 (Linux; Android 14; SM-S921B Build/UP1A) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36');
 assert.equal(samsung.device_name,'Samsung SM-S921B');
 assert.equal(samsung.device_type,'Smartphone');
 assert.equal(samsung.os,'Android');
 assert.equal(samsung.browser,'Samsung Internet');
 const iphone=parse('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
 assert.equal(iphone.device_name,'iPhone');
 assert.equal(iphone.device_type,'Smartphone');
 assert.equal(iphone.os,'iOS');
});


test('Verlopen push toont direct de herstelknop, met behoud van bestaande Android-koppelingen',async()=>{
 for(const priorNative of [false,true]){
  const nodes=new Map();
  const el=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',dataset:{},hidden:true,disabled:false,handlers:{},addEventListener(type,fn){this.handlers[type]=fn;}});return nodes.get(id);};
  let active=true;
  const sub={endpoint:'https://example.test/one',options:{applicationServerKey:new Uint8Array([1,2,3]).buffer}};
  const reg={pushManager:{getSubscription:async()=>sub}};
  const context={
   window:{PushManager:class{},Notification:class{}},navigator:{serviceWorker:{getRegistration:async()=>reg}},
   Notification:{permission:'granted'},Uint8Array,atob,AbortSignal,setTimeout,clearTimeout,
   fetch:async url=>{
    if(url==='/api/push/test'){active=false;return {ok:false,status:410,json:async()=>({error:'Verlopen'})};}
    return {ok:true,json:async()=>({
     '/api/native-push/status':{enabled:false,registered:priorNative},
     '/api/push/config':{enabled:true,publicKey:'AQID'},
     '/api/push/status':{registered:active},
     '/api/push/deliveries':{items:[]}
    }[url])};
   }
  };
  context.root={dataset:{pbLinked:'1',pbAccount:'Test',pbNative:'1'},querySelector:selector=>el(selector.replace(/^\[id="|"\]$|^#/g,'')),setAttribute(){}};
  await vm.runInNewContext(pushClient().replace('status().catch(reportError);\n}','return status().catch(reportError);\n}')+'\npbInitPushControls(root);',context,{timeout:1000});
  assert.equal(el('pb-native-panel').hidden,!priorNative);
  assert.equal(el('pb-native-remove').hidden,!priorNative);
  assert.equal(el('pb-native-pair').hidden,true);
  assert.equal(el('pb-push-test').hidden,false);
  await el('pb-push-test').handlers.click();
  assert.equal(el('pb-push-overall').textContent,'Niet actief');
  assert.equal(el('pb-push-on').hidden,false);
  assert.equal(el('pb-push-test').hidden,true);
  active=true;
  sub.options.applicationServerKey=new Uint8Array([2,3,4]).buffer;
  await el('pb-push-refresh').handlers.click();
  assert.equal(el('pb-push-test').hidden,true);
  assert.equal(el('pb-push-on').hidden,false);
  assert.match(el('pb-push-status').textContent,/vernieuwd/);
 }
});
