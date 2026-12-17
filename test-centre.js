// Testcentrum (P7.3). Wordt uitsluitend geïmporteerd door staging-worker.js: de productie-Worker
// (worker.js) kent deze module niet, dus geen enkele route is op productie bereikbaar, ook niet via
// directe API-aanvragen. Alle resultaten zijn werkelijk uitgevoerd of door een tester vastgelegd;
// er worden nooit resultaten verzonnen. Gegevens zijn fictief en herkenbaar (id 'gen-', naam 'Fictief').

import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';

export const STATUSES=['Niet uitgevoerd','Geslaagd','Mislukt','Geblokkeerd'];

// Praktijktesten: gelijk aan docs/PRAKTIJKTESTEN.md (een test bewaakt dat de nummers overeenkomen).
export const ACCEPTANCE=[
 ['T1','Testsite en Cloudflare','Testsite, inloggen en afscherming','Open de testsite in een privévenster en log in. Open daarna /api/health en, uitgelogd, /api/bootstrap.','Testbalk zichtbaar, inloggen werkt, health geeft 200, bootstrap zonder sessie geeft 401'],
 ['T2','Testsite en Cloudflare','D1-verbruik na optimalisatie','Beheer & beveiliging → Beheerdersdashboard → Database en opslag (grafiek), of Cloudflare → D1 → ploeg-b-planning-test → Metrics. Vergelijk de gelezen rijen per dag vóór en na 16 december.','Duidelijk minder gelezen rijen per dag'],
 ['T3','Testsite en Cloudflare','Systeemcontroles blijven actueel','Laat de testsite een paar uur staan. Open Beheer & beveiliging → Systeemstatus.','Integriteit en R2 zijn maximaal 6 uur oud, geen mislukte controles'],
 ['D1','Toestellen','Activeren en vergrendelen','Activeer een fictief account op een Android-telefoon en op een iPhone. Wacht tot het scherm vergrendelt en log in met de eigen pincode, daarna met een verkeerde.','Alleen de eigen pincode werkt'],
 ['D2','Toestellen','Biometrie en passkey','Accountmenu → Account → Biometrie instellen, op beide toestellen. Vergrendel en ontgrendel.','Ontgrendelen met biometrie werkt'],
 ['D3','Toestellen','Pushmelding','Staging: Meldingen toont Pushregistratie Niet beschikbaar (bewust geen pushsleutels); Testcentrum → Push simuleren. Productie (na publicatie): Meldingen → Pushmeldingen inschakelen → Testmelding sturen, met de app open, op de achtergrond en afgesloten.','Staging: alleen in het simulatieboek; productie: melding komt aan, zonder medische gegevens'],
 ['D4','Toestellen','Android-app met push (na productiepublicatie)','Open de Ploeg B-app (opent productie), Meldingen → Pushmeldingen inschakelen → Testmelding sturen; herhaal op de achtergrond en afgesloten.','Melding van de Ploeg B-app (Web Push via notificatiedelegatie, zonder eigen Firebase-project)'],
 ['D5','Toestellen','Twee toestellen tegelijk','Open Mijn dienst op twee toestellen. Wijzig een uur op het ene toestel.','Het andere toont de wijziging binnen 15 s (1 min in rust)'],
 ['D6','Toestellen','Bediening op een telefoon','Draai het scherm, open een datumveld en vul een dienst in.','Geen ongewenst toetsenbord, geen horizontaal scrollen'],
 ['E1','E-mail en rapporten','Automatische rapportage (productie)','Sluit op productie een dienst af met automatische rapportages aan.','Mail met leesbare PDF'],
 ['E2','E-mail en rapporten','Afdrukken','Druk af: rooster, kwalificatiematrix, medewerkeroverzicht en personeelsprognose.','Geen afgesneden namen of totalen'],
 ['P1','Planning met echte gegevens','Leidinggevende vervanging','Intelligente planning: maak de supervisor drie diensten afwezig (heel en gedeeltelijk).','Alleen volledige afwezigheid activeert de 2e man; accountrechten veranderen niet'],
 ['P2','Planning met echte gegevens','Gedeeltelijke beschikbaarheid','Mijn dienst: te laat, ziek, verlof en tijdvak afwezig invoeren.','Exacte resturen en een melding bij ontbrekende uren'],
 ['P3','Planning met echte gegevens','"Liever niet"','Kwalificaties: zet twee operators op "liever niet" en plan meerdere diensten.','Afwisselend ingezet, alleen als het moet'],
 ['P4','Planning met echte gegevens','Personeelsprognose','Personeelsprognose: maak een nieuwe prognose, heropen een eerdere en druk af.','Tekorten met reden; de historie klopt'],
 ['R1','Procesbeheer','Startproces aanvullen','Werkzaamheden → Procesbeheer → Configuratiehulp. Laad het startproces en vul de ontbrekende waarden in.','Configuratiehulp 6/6 gereed, geen meldingen "ontbreekt"'],
 ['R2','Procesbeheer','Order narekenen','Procesbeheer → Dagorder: reken een bekende order door en vergelijk met de praktijk (ook "Hoe is dit berekend?").','Batches, machine-uren, personeelsuren en schema kloppen'],
 ['R3','Procesbeheer','Storing','Procesbeheer → Installaties → Storing melden, daarna Weer beschikbaar.','Capaciteit daalt en herstelt, alternatieve installaties nemen het werk over'],
 ['H1','Herstel','Herstel in een aparte database','Volg docs/BEDRIJFSHERSTEL.md met een R2-archief en een aparte testdatabase.','Diensten, vergrendelingen, documenten en toegang kloppen'],
 ['N1','Nieuw in P7','Beheerdersdashboard','Beheer & beveiliging → Beheerdersdashboard: zet een waarschuwing op In behandeling en Opgelost, pas de indeling aan en herstel de standaard.','Status en indeling blijven bewaard'],
 ['N2','Nieuw in P7','Applicatie-instellingen','Beheer & beveiliging → Applicatie-instellingen: zoek "nachtdienst", wijzig de waarde met een reden en zet hem terug naar de standaard.','Geschiedenis toont oud, nieuw, wie en reden; het rooster gebruikt de nieuwe tijd'],
 ['N3','Nieuw in P7','Weergave licht en donker','Accountmenu → Weergave op dit apparaat: Licht, Donker en Systeem, op telefoon en computer.','Alle schermen zijn in beide stijlen leesbaar'],
 ['N4','Nieuw in P7','Handboeken publiceren en lezen','Documentencentrum → Handboeken beheren: per handboek Ik heb deze versie gecontroleerd aanvinken en Publiceren. Daarna als supervisor: Documentencentrum → Handboeken → Online lezen en PDF.','Alle 7 gepubliceerd; de supervisor ziet 5 handboeken, niet Hoofdbeheerder en Technisch beheer'],
 ['N5','Nieuw in P7','Accountpagina en persoonlijke uitzondering','Rollen & rechten → Persoonlijke en tijdelijke uitzonderingen: trek bij het testaccount van de supervisor Supervisor-dashboard bekijken in. Open Medewerkersaccounts → Details en rechten. Verwijder daarna de uitzondering.','De accountpagina toont Persoonlijke uitzondering: ingetrokken; de supervisor verliest het dashboard zonder opnieuw in te loggen en krijgt het terug na verwijderen'],
 ['N6','Nieuw in P7','Supervisor-dashboard tijdens een dienst','Registreer als supervisor in een lopende dienst één collega als Ziek en één als Te laat. Open het Supervisor-dashboard.','Bezetting van deze dienst toont aanwezig, afwezig (Ziek) en gedeeltelijk (Te laat) met de juiste uren; Procesbezetting vergelijkt met de minimale bezetting'],
 ['N7','Nieuw in P7','Systeemstatus en herstelproef','Systeemstatus → Controles uitvoeren. Daarna Beheerdersdashboard → Onderhoud → Herstelproef registreren.','Samenvatting telt actueel/verouderd/mislukt/niet gemeten; de herstelproef staat in Onderhoud en de waarschuwing verdwijnt'],
 ['N8','Nieuw in P7','Bediening met toetsenbord','Op een computer: druk herhaaldelijk op Tab in Mijn dienst, het menu en een beheerscherm.','Een duidelijke focusrand laat steeds zien waar je bent; alles is zonder muis te bedienen'],
].map(([id,group,title,how,expected])=>({id,group,title,how,expected}));

export async function testCentreSchema(db){
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS pb_test_results(id INTEGER PRIMARY KEY AUTOINCREMENT,test_id TEXT NOT NULL,status TEXT NOT NULL,note TEXT,actor TEXT NOT NULL,ts INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS pb_test_results_test ON pb_test_results(test_id,ts)'),
  db.prepare('CREATE TABLE IF NOT EXISTS pb_test_sets(id INTEGER PRIMARY KEY CHECK(id=1),seed INTEGER NOT NULL,count INTEGER NOT NULL,options TEXT NOT NULL,ts INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS pb_test_runs(id TEXT PRIMARY KEY,ts INTEGER NOT NULL,actor TEXT NOT NULL,passed INTEGER NOT NULL,failed INTEGER NOT NULL,results TEXT NOT NULL)'),
 ]);
 const have=new Set(((await db.prepare('PRAGMA table_info(pb_test_results)').all()).results||[]).map(c=>c.name));
 for(const col of ['actual','evidence'])if(!have.has(col)){try{await db.prepare('ALTER TABLE pb_test_results ADD COLUMN '+col+' TEXT').run();}catch(e){if(!/duplicate column/i.test(String(e?.message)))throw e;}}
}

// --- Automatische controles: worden echt uitgevoerd tegen de testdatabase ---
const SENSITIVE_OWNER_ONLY=['beheer.dashboard','instellingen.centraal_bekijken','instellingen.centraal_herstellen','instellingen.geschiedenis','instellingen.importeren','instellingen.exporteren','operators.verwijderen','productie.stappen_verwijderen','testcentrum.scenario'];
export async function runSelfChecks(env,{now=Date.now()}={}){
 const db=env.DB,out=[];
 const check=async(id,name,fn)=>{const started=Date.now();try{const r=await fn();out.push({id,name,status:r.ok?'Geslaagd':'Mislukt',detail:r.detail,ms:Date.now()-started});}catch(e){out.push({id,name,status:'Mislukt',detail:'Fout: '+String(e?.message||e).slice(0,160),ms:Date.now()-started});}};
 const one=async sql=>(await db.prepare(sql).first());
 const all=async sql=>(await db.prepare(sql).all()).results||[];
 await check('isolatie','Omgeving geïsoleerd van productie',async()=>{const mail=String(env.GOOGLE_MAIL_URL||'');const ok=env.PB_TEST_MODE===true&&(!mail||mail.includes('.invalid'))&&typeof env.TEST_OUTBOX?.record==='function'&&!env.VAPID_PRIVATE_KEY&&!env.STAGING_HEALTH;return {ok,detail:ok?'Testmodus aan, mail en push gesimuleerd, geen productiebindingen.':'Controleer bindingen: testmodus '+String(env.PB_TEST_MODE)+', mail '+(mail?'ingesteld':'leeg')};});
 await check('integriteit','Database-integriteit (PRAGMA quick_check)',async()=>{const r=await one('PRAGMA quick_check');const v=r&&Object.values(r)[0];return {ok:v==='ok',detail:'Resultaat: '+v};});
 await check('tabellen','Verplichte tabellen aanwezig',async()=>{const need=['planner_data','user_accounts','pb_role_rights','pb_change_log','pb_shift_locks','pb_backups','pb_system_checks'];const have=new Set((await all("SELECT name FROM sqlite_master WHERE type='table'")).map(r=>r.name));const missing=need.filter(n=>!have.has(n));return {ok:!missing.length,detail:missing.length?'Ontbreekt: '+missing.join(', '):need.length+' tabellen aanwezig.'};});
 await check('vergrendeling','Afgesloten diensten beschermd (database-trigger)',async()=>{const t=await all("SELECT name FROM sqlite_master WHERE type='trigger' AND sql LIKE '%PB_SHIFT_LOCKED%'");return {ok:t.length>0,detail:t.length+' beschermende trigger(s).'};});
 await check('gegevens','Alle plannergegevens zijn geldige JSON',async()=>{const rows=await all('SELECT key,value FROM planner_data');const bad=rows.filter(r=>{try{JSON.parse(r.value);return false;}catch{return true;}}).map(r=>r.key);return {ok:!bad.length,detail:bad.length?'Ongeldig: '+bad.slice(0,5).join(', '):rows.length+' sleutels gecontroleerd.'};});
 await check('rechten','Gevoelige rechten niet standaard bij supervisors',async()=>{const rows=await all("SELECT permission FROM pb_role_rights WHERE role IN ('supervisor','second','operator') AND enabled=1");const leak=rows.map(r=>r.permission).filter(p=>SENSITIVE_OWNER_ONLY.includes(p));return {ok:!leak.length,detail:leak.length?'Toegekend: '+leak.join(', '):SENSITIVE_OWNER_ONLY.length+' gevoelige rechten alleen bij de hoofdbeheerder.'};});
 await check('synchronisatie','Synchronisatielog consistent',async()=>{const seq=await one('SELECT COALESCE(MAX(seq),0) AS s FROM pb_sync_log').catch(()=>null),floor=await one('SELECT COALESCE(MAX(seq),0) AS f FROM pb_sync_floor').catch(()=>null);if(!seq)return {ok:true,detail:'Nog geen deltasynchronisatie in deze database.'};return {ok:Number(seq.s)>=Number(floor?.f||0),detail:'Laatste volgnummer '+seq.s+', ondergrens '+(floor?.f??0)+'.'};});
 await check('herstelpunt','Recent automatisch herstelpunt (≤ 36 uur)',async()=>{const r=await one("SELECT MAX(ts) AS t FROM pb_backups WHERE origin='Automatisch'").catch(()=>null);const t=Number(r?.t||0);return {ok:t>0&&now-t<=36*3600000,detail:t?'Laatste: '+new Date(t).toISOString():'Nog geen automatisch herstelpunt.'};});
 await check('systeemcontroles','Systeemcontroles actueel',async()=>{const rows=await all('SELECT component,status,checked_at FROM pb_system_checks').catch(()=>[]);const fresh=rows.filter(r=>now-Number(r.checked_at)<=2*3600000);const failed=fresh.filter(r=>r.status==='error');return {ok:fresh.length>0&&!failed.length,detail:fresh.length?fresh.length+' actuele controles'+(failed.length?', mislukt: '+failed.map(r=>r.component).join(', '):', geen fouten.'):'Geen actuele controles.'};});
 await check('berichten','Berichten worden gesimuleerd, niet verzonden',async()=>{const r=await env.TEST_OUTBOX.record('selftest',{message:'Automatische controle: simulatie werkt',delivery:'SIMULATIE - NIET VERZONDEN'});return {ok:r?.simulated===true,detail:'Vastgelegd in het simulatieboek.'};});
 return out;
}

export async function recordRun(db,results,actor){
 await testCentreSchema(db);const id=crypto.randomUUID(),passed=results.filter(r=>r.status==='Geslaagd').length;
 await db.prepare('INSERT INTO pb_test_runs(id,ts,actor,passed,failed,results) VALUES(?,?,?,?,?,?)').bind(id,Date.now(),String(actor||'Onbekend').slice(0,100),passed,results.length-passed,JSON.stringify(results)).run();
 return id;
}

export async function recordResult(db,{testId,status,note,actual='',evidence=null,actor}){
 if(!ACCEPTANCE.some(t=>t.id===testId))throw new Error('Onbekende test.');
 if(!STATUSES.includes(status))throw new Error('Ongeldige status.');
 await testCentreSchema(db);
 await db.prepare('INSERT INTO pb_test_results(test_id,status,note,actor,ts,actual,evidence) VALUES(?,?,?,?,?,?,?)').bind(testId,status,String(note||'').slice(0,500)||null,String(actor||'Onbekend').slice(0,100),Date.now(),String(actual||'').slice(0,500)||null,evidence).run();
}

export async function testOverview(db){
 await testCentreSchema(db);
 const rows=(await db.prepare('SELECT id,test_id,status,note,actor,ts,actual,evidence FROM pb_test_results ORDER BY ts DESC,id DESC LIMIT 500').all()).results||[];
 const latest=new Map();for(const r of rows)if(!latest.has(r.test_id))latest.set(r.test_id,r);
 const tests=ACCEPTANCE.map(t=>({...t,last:latest.get(t.id)||null,status:latest.get(t.id)?.status||'Niet uitgevoerd',history:rows.filter(r=>r.test_id===t.id).slice(0,10)}));
 const counts=Object.fromEntries(STATUSES.map(s=>[s,tests.filter(t=>t.status===s).length]));
 const runs=(await db.prepare('SELECT id,ts,actor,passed,failed,results FROM pb_test_runs ORDER BY ts DESC LIMIT 20').all()).results||[];
 const lastDate=Math.max(0,...rows.map(r=>r.ts),...runs.map(r=>r.ts));
 const set=await db.prepare('SELECT seed,count,options,ts FROM pb_test_sets WHERE id=1').first();
 return {tests,counts,runs,lastDate:lastDate||null,progress:Math.round((tests.length-counts['Niet uitgevoerd'])/tests.length*100),passRate:Math.round(counts.Geslaagd/tests.length*100),lastSet:set?{...set,options:JSON.parse(set.options)}:null};
}

// --- Fictieve gegevensgenerator ---
// Voegt alleen herkenbaar fictieve medewerkers (id 'gen-…', naam 'Fictief …') met kwalificaties toe.
// Vakanties plant de tester via de Snelle vakantieplanner, zodat verlof op dezelfde manier op diensten komt als in de praktijk. Bestaande gegevens worden nooit overschreven; "Verwijderen" haalt uitsluitend 'gen-'
// gegevens weg die niet in een afgesloten dienst voorkomen.
function rng(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
export const GENERATOR_PARTS={
 medewerkers:'Fictieve medewerkers met kwalificaties, planningsrol (operator, 2e man, supervisor) en voorkeuren ("liever niet")',
 accounts:'Fictieve accounts voor deze medewerkers (zonder pincode; niet bruikbaar om in te loggen)',
 vakanties:'Vakanties voor een deel van de fictieve medewerkers (via de echte vakantieplanner)',
 proces:'Startproces in Procesbeheer laden als het nog leeg is',
 storing:'Fictieve machinestoring op één installatie',
 overwerk:'Extern overwerk bij een andere ploeg voor een deel van de fictieve medewerkers (via de echte overwerkregistratie)',
};
export function buildFictitious(state,{count=10,seed=1,today='2026-12-16'}={}){
 const r=rng(seed),tasks=(state.tasks||[]).filter(t=>!/^(pauze|anders|overwerk|ziek|verlof|overig afwezig|opleiding\/training|leiding)$/i.test(t));
 if(!tasks.length)throw new Error('Er zijn geen werkzaamheden om fictieve kwalificaties aan te koppelen.');
 const existing=new Set((state.people||[]).map(p=>p.id));const people=[],qualifications=[],vacations=[];
 for(let i=1;people.length<count&&i<500;i++){const id='gen-'+String(i).padStart(3,'0');if(existing.has(id))continue;
  const role=tasks[Math.floor(r()*tasks.length)];const roll=r();
  const p={id,name:'Fictief '+String(i).padStart(3,'0'),role,active:true,startDate:'2026-01-01',endDate:'',planningRole:roll<0.08?'supervisor':roll<0.2?'second':'operator'};people.push(p);
  const own=[role,...tasks.filter(t=>t!==role&&r()<0.35)];
  for(const t of own){const q={name:p.name,task:t,level:r()<0.8?'Zelfstandig':'In opleiding',date:today,note:'Fictief (generator)'};if(t!==role&&q.level==='Zelfstandig'&&r()<0.25)q.preferenceRank=0;qualifications.push(q);}
  if(r()<0.25){const start=new Date(Date.parse(today+'T12:00Z')+Math.floor(3+r()*40)*86400000).toISOString().slice(0,10);const end=new Date(Date.parse(start+'T12:00Z')+Math.floor(1+r()*6)*86400000).toISOString().slice(0,10);vacations.push({personId:id,name:p.name,start,end,hours:8});}
 }
 // Extern overwerk met een eigen reeks, zodat bestaande startwaarden dezelfde medewerkers en vakanties blijven geven.
 const r2=rng((seed>>>0)+7919),overtime=[];
 for(const p of people)if(r2()<0.3){const date=new Date(Date.parse(today+'T12:00Z')-Math.floor(1+r2()*10)*86400000).toISOString().slice(0,10);const late=r2()<0.5;
  overtime.push({personId:p.id,name:p.name,date,team:['A','C','D','E'][Math.floor(r2()*4)],start:late?'14:00':'06:00',end:late?'22:00':'14:00',pauseMinutes:30,notes:'Fictief (generator)'});}
 return {people,qualifications,vacations,overtime};
}
// Wat een generatie zou toevoegen, zonder iets te schrijven.
export function describeGeneration(gen,parts){
 const out=[];
 if(parts.includes('medewerkers')){out.push(gen.people.length+' medewerkers: '+gen.people.map(p=>p.name).slice(0,6).join(', ')+(gen.people.length>6?' …':''));out.push(gen.qualifications.length+' kwalificaties, waarvan '+gen.qualifications.filter(q=>q.preferenceRank===0).length+' "liever niet"');out.push('Planningsrollen: '+['operator','second','supervisor'].map(k=>gen.people.filter(p=>p.planningRole===k).length+' '+({operator:'operator',second:'2e man',supervisor:'supervisor'})[k]).join(', '));}
 if(parts.includes('accounts'))out.push(gen.people.length+' fictieve accounts (gebruikersnaam gen-…, zonder pincode)');
 if(parts.includes('vakanties'))out.push(gen.vacations.length+' vakantieperiodes: '+gen.vacations.map(v=>v.name+' '+v.start+' t/m '+v.end).join('; '));
 if(parts.includes('proces'))out.push('Startproces Ploeg B in Procesbeheer (alleen als Procesbeheer nog leeg is)');
 if(parts.includes('overwerk'))out.push(gen.overtime.length+' extern-overwerkregistraties: '+gen.overtime.map(o=>o.name+' '+o.date+' ploeg '+o.team).join('; '));
 if(parts.includes('storing'))out.push('Storing "Fictieve storing (testcentrum)" op Centrifuge 4 (als die bestaat)');
 out.push('Bestaande gegevens en afgesloten diensten worden niet gewijzigd.');
 return out;
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>t?new Date(Number(t)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'}):'—';
const pill=s=>`<span class="tc-pill tc-${({'Geslaagd':'ok','Mislukt':'err','Geblokkeerd':'blk'})[s]||'none'}">${esc(s)}</span>`;

export const TEST_CENTRE_CSS='.tc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr));gap:10px}.tc-tile{border:1px solid #dce6e0;border-radius:12px;padding:12px;background:#fbfdfc}.tc-tile strong{display:block;font-size:26px}.tc-tile span{color:#566966;font-size:13px}.tc-pill{display:inline-block;padding:3px 9px;border-radius:20px;font-size:12px;font-weight:700;background:#edf1f0;color:#4c625d}.tc-ok{background:#e2f2e7;color:#235d39}.tc-err{background:#fbe4e4;color:#9b2525}.tc-blk{background:#fff1d2;color:#7a4f12}.tc-table{width:100%;border-collapse:collapse;font-size:14px}.tc-table td,.tc-table th{padding:8px;border-bottom:1px solid #e6ede9;text-align:left;vertical-align:top}.tc-table form{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.tc-table select,.tc-table input{min-height:36px;padding:6px 8px;border:1px solid #cfdcd5;border-radius:8px;font:inherit}.tc-hist{font-size:12px;color:#566966}.tc-progress{height:10px;border-radius:6px;background:#e4ece8;overflow:hidden;margin:10px 0 4px}.tc-progress span{display:block;height:100%;background:#16756b}.tc-group{border:1px solid #dce6e0;border-radius:12px;padding:10px 12px;margin:10px 0}.tc-group>summary{font-size:15px}details.tc-record>summary{display:inline-flex;align-items:center;min-height:36px;padding:4px 12px;border:1px solid #c9d8d2;border-radius:10px;background:#fff;font-weight:650}.tc-record[open]>summary{margin-bottom:8px}.tc-record form{display:grid;gap:8px}.tc summary{cursor:pointer;font-weight:700}@media(max-width:700px){.tc-table thead{display:none}.tc-table tr,.tc-table td{display:block}.tc-table tr{border-bottom:1px solid #dce6e0;padding:8px 0}.tc-table td{border:0;padding:4px 0}}';

export function renderOverview(o,{canRecord=false,canRun=false,canGenerate=false,generated=0,preview=null}={}){
 const last=o.runs.find(r=>!r.id.startsWith('fault-')),fault=o.runs.find(r=>r.id.startsWith('fault-'));const lastResults=last?JSON.parse(last.results):[],faultResults=fault?JSON.parse(fault.results):[];
 const groups=[...new Set(o.tests.map(t=>t.group))];
 const table=(rows,res)=>`<table class="tc-table"><thead><tr><th>Controle</th><th>Resultaat</th><th>Toelichting</th></tr></thead><tbody>${res.map(r=>`<tr><td>${esc(r.name)}</td><td>${pill(r.status)}</td><td>${esc(r.detail)} <span class="tc-hist">(${r.ms} ms)</span></td></tr>`).join('')}</tbody></table>`;
 return `<style>${TEST_CENTRE_CSS}</style><section><h2>Testdashboard</h2><p>Alleen werkelijk uitgevoerde controles en door testers vastgelegde praktijkresultaten. Laatste testactiviteit: <strong>${esc(when(o.lastDate))}</strong>.</p>
 <div class="tc-progress" role="img" aria-label="Voortgang ${o.progress}%"><span style="width:${o.progress}%"></span></div><p class="tc-hist">${o.progress}% van de praktijktesten uitgevoerd · ${o.passRate}% geslaagd</p>
 <div class="tc-grid">${['Geslaagd','Mislukt','Geblokkeerd','Niet uitgevoerd'].map(s=>`<div class="tc-tile"><strong>${o.counts[s]}</strong><span>Praktijktesten ${esc(s.toLowerCase())}</span></div>`).join('')}<div class="tc-tile"><strong>${last?last.passed+'/'+(last.passed+last.failed):'—'}</strong><span>Automatische controles</span></div><div class="tc-tile"><strong>${fault?fault.passed+'/'+(fault.passed+fault.failed):'—'}</strong><span>Storingsscenario's</span></div></div>
 <p><a class="btn" href="/test-centre/report.pdf" download>Testrapport als PDF</a></p></section>
 <section><h2>Automatische controles</h2><p>Tien controles op de testdatabase: isolatie, integriteit, tabellen, vergrendeling, gegevens, rechten, synchronisatie, herstelpunt, systeemcontroles en berichtsimulatie.</p>${canRun?'<form method="post" action="/test-centre"><input type="hidden" name="action" value="selfcheck"><button>Controles nu uitvoeren</button></form>':''}
 ${last?`<p>Laatste run ${esc(when(last.ts))} door ${esc(last.actor)}: ${last.passed} geslaagd, ${last.failed} mislukt.</p>${table(0,lastResults)}`:'<p>Nog niet uitgevoerd.</p>'}
 ${o.runs.length>1?`<details class="tc"><summary>Eerdere runs (${o.runs.length-1})</summary><ul>${o.runs.slice(1).map(r=>`<li>${esc(when(r.ts))} · ${r.id.startsWith('fault-')?'storingsscenario\'s':'controles'} · ${esc(r.actor)} · ${r.passed} geslaagd, ${r.failed} niet geslaagd</li>`).join('')}</ul></details>`:''}</section>
 <section><h2>Storingsscenario's (geïsoleerd)</h2><p>Gelijktijdige wijziging, afgesloten dienst, verbroken databaseverbinding en mislukte synchronisatie. Iedere proef gebruikt de echte routes, maar wijzigt niets: de "verbroken database" bestaat alleen binnen die ene aanvraag. Andere gebruikers merken er niets van.</p>${canRun?'<form method="post" action="/test-centre"><input type="hidden" name="action" value="faults"><button>Storingsscenario\'s uitvoeren</button></form>':''}${fault?`<p>Laatste run ${esc(when(fault.ts))} door ${esc(fault.actor)}.</p>${table(0,faultResults)}`:'<p>Nog niet uitgevoerd.</p>'}</section>
 <section><h2>Praktijktesten en acceptatie</h2><p>Voer de proef uit zoals beschreven en leg het werkelijke resultaat vast, eventueel met een screenshot als bewijs. Iedere vastlegging blijft bewaard.</p>${groups.map(g=>{const list=o.tests.filter(t=>t.group===g),done=list.filter(t=>t.status!=='Niet uitgevoerd').length;return `<details class="tc tc-group" ${list.some(t=>t.status!=='Geslaagd')?'open':''}><summary>${esc(g)} <span class="tc-hist">${done}/${list.length} uitgevoerd</span></summary><table class="tc-table"><thead><tr><th>Nr</th><th>Proef</th><th>Status</th><th>Vastleggen</th></tr></thead><tbody>${list.map(t=>`<tr><td><strong>${esc(t.id)}</strong></td><td><strong>${esc(t.title)}</strong><br><span class="tc-hist">Zo test je: ${esc(t.how)}</span><br><span class="tc-hist">Verwacht: ${esc(t.expected)}</span>${t.last?.actual?`<br><span class="tc-hist">Werkelijk: ${esc(t.last.actual)}</span>`:''}${t.history.length?`<details class="tc"><summary class="tc-hist">Geschiedenis (${t.history.length})</summary><ul class="tc-hist">${t.history.map(h=>`<li>${esc(when(h.ts))} · ${esc(h.status)} · ${esc(h.actor)}${h.actual?' · werkelijk: '+esc(h.actual):''}${h.note?' · '+esc(h.note):''}${h.evidence?` · <a href="/test-centre/evidence/${esc(h.id)}" target="_blank" rel="noopener">screenshot</a>`:''}</li>`).join('')}</ul></details>`:''}</td><td>${pill(t.status)}${t.last?`<br><span class="tc-hist">${esc(when(t.last.ts))} · ${esc(t.last.actor)}</span>`:''}</td><td>${canRecord?`<details class="tc tc-record"><summary>Resultaat vastleggen</summary><form method="post" action="/test-centre" enctype="multipart/form-data"><input type="hidden" name="action" value="result"><input type="hidden" name="test" value="${esc(t.id)}"><select name="status" aria-label="Resultaat ${esc(t.id)}">${STATUSES.slice(1).map(s=>`<option>${esc(s)}</option>`).join('')}</select><input name="actual" maxlength="500" placeholder="Werkelijk resultaat" aria-label="Werkelijk resultaat ${esc(t.id)}"><input name="note" maxlength="500" placeholder="Opmerking" aria-label="Opmerking ${esc(t.id)}"><label class="tc-hist">Screenshot (optioneel, max 2 MB)<input type="file" name="evidence" accept="image/png,image/jpeg,image/webp"></label><button>Vastleggen</button></form></details>`:''}</td></tr>`).join('')}</tbody></table></details>`;}).join('')}</section>
 ${canGenerate?`<section><h2>Fictieve gegevensgenerator</h2><p>Alle fictieve gegevens zijn herkenbaar: id <code>gen-…</code> en naam "Fictief 001". Kies wat u wilt toevoegen. U ziet eerst precies wat er verandert. Nu aanwezig: <strong>${generated}</strong> gegenereerde medewerkers.${o.lastSet?` Laatste testset: ${o.lastSet.count} medewerkers, startwaarde ${o.lastSet.seed} (${esc(when(o.lastSet.ts))}).`:''}</p>${preview||''}<form method="post" action="/test-centre"><input type="hidden" name="action" value="generate-preview"><fieldset><legend>Onderdelen</legend>${Object.entries(GENERATOR_PARTS).map(([k,l])=>`<label style="display:flex;gap:8px"><input type="checkbox" name="part" value="${k}" ${k==='medewerkers'?'checked':''} style="width:auto"> ${esc(l)}</label>`).join('')}</fieldset><label>Aantal medewerkers<input type="number" name="count" min="1" max="60" value="10"></label><label>Startwaarde (zelfde waarde = zelfde gegevens)<input type="number" name="seed" min="1" max="999999" value="${o.lastSet?.seed||1}"></label><button>Voorbeeld tonen</button></form>
 <form method="post" action="/test-centre" style="margin-top:10px"><input type="hidden" name="action" value="complete-preview"><button>Volledige fictieve testomgeving voorbereiden (alle onderdelen)</button></form>
 ${o.lastSet?`<form method="post" action="/test-centre" style="margin-top:10px"><input type="hidden" name="action" value="restore-set"><label><input type="checkbox" name="confirm" value="herstel" required style="width:auto"> Herstel de laatste testset: verwijder de gegenereerde gegevens en maak ze opnieuw met startwaarde ${o.lastSet.seed}</label><button>Testset herstellen</button></form>`:''}
 <form method="post" action="/test-centre" style="margin-top:10px"><input type="hidden" name="action" value="ungenerate"><label><input type="checkbox" name="confirm" value="verwijder" required style="width:auto"> Verwijder alleen gegenereerde (gen-) gegevens: medewerkers, kwalificaties, accounts, hun vakanties en hun extern overwerk. Medewerkers die in een dienst voorkomen blijven staan.</label><button>Gegenereerde gegevens verwijderen</button></form></section>`:''}`;
}

export async function reportPdf(o,{environment='staging',version=''}={}){
 const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 let page=pdf.addPage([595,842]);let y=800;const ink=rgb(0.09,0.23,0.24);
 const line=(text,{size=10,f=font,gap=4,indent=0}={})=>{const words=String(text).replace(/[^\x20-\x7E -ÿ€–—’‘“”•…]/g,'?').split(' ');let cur='';const out=[];for(const w of words){const t=cur?cur+' '+w:w;if(f.widthOfTextAtSize(t,size)>515-indent){out.push(cur);cur=w;}else cur=t;}out.push(cur);for(const l of out){if(y<50){page=pdf.addPage([595,842]);y=800;}page.drawText(l,{x:40+indent,y,size,font:f,color:ink});y-=size+gap;}};
 line('Ploeg B Planning - Testrapport',{size:18,f:bold,gap:8});
 line(`Omgeving: ${environment} - versie ${version||'onbekend'} - gemaakt ${new Date().toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})}`,{size:9,gap:10});
 line('Samenvatting praktijktesten',{size:13,f:bold,gap:6});
 for(const s of STATUSES)line(`${s}: ${o.counts[s]}`,{indent:10});
 y-=6;const last=o.runs.find(r=>!r.id.startsWith('fault-')),fault=o.runs.find(r=>r.id.startsWith('fault-'));line(`Voortgang: ${o.progress}% uitgevoerd, ${o.passRate}% geslaagd`,{size:9,gap:8});line('Automatische controles',{size:13,f:bold,gap:6});
 if(last){line(`Laatste run ${new Date(last.ts).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})} door ${last.actor}: ${last.passed} geslaagd, ${last.failed} mislukt.`);for(const r of JSON.parse(last.results))line(`${r.status === 'Geslaagd'?'[OK]':'[X]'} ${r.name} - ${r.detail}`,{indent:10,size:9});}else line('Nog niet uitgevoerd.');
 y-=6;line("Storingsscenario's (geisoleerd)",{size:13,f:bold,gap:6});
 if(fault){for(const r of JSON.parse(fault.results))line(`${r.status==='Geslaagd'?'[OK]':r.status==='Geblokkeerd'?'[-]':'[X]'} ${r.name} - ${r.detail}`,{indent:10,size:9});}else line('Nog niet uitgevoerd.');
 y-=6;line('Praktijktesten',{size:13,f:bold,gap:6});
 for(const t of o.tests){line(`${t.id} - ${t.status}: ${t.title} (${t.group})`,{f:bold,size:9,gap:2});line('Zo test je: '+t.how,{size:8,indent:10,gap:2});line(`Verwacht: ${t.expected}`,{size:8,indent:10,gap:2});if(t.last)line(`Werkelijk: ${t.last.actual||'-'} - vastgelegd ${new Date(t.last.ts).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})} door ${t.last.actor}${t.last.note?' - '+t.last.note:''}${t.last.evidence?' - screenshot als bewijs bewaard':''}`,{size:8,indent:10,gap:5});else y-=3;}
 y-=6;line('Dit rapport bevat alleen werkelijk uitgevoerde controles en vastgelegde resultaten uit de testomgeving.',{size:8});
 return await pdf.save();
}

// --- Geïsoleerde storingsscenario's ---
// Iedere proef gebruikt de echte app-routes, maar wijzigt geen gegevens: verouderde versies worden geweigerd,
// en de "verbroken database" is een nep-binding die alleen in deze ene aanvraag bestaat.
export const FAULT_SCENARIOS=[
 ['gelijktijdig','Gelijktijdige wijziging (verouderde versie)'],
 ['afgesloten','Wijziging op een afgesloten dienst'],
 ['database','Verbroken databaseverbinding'],
 ['synchronisatie','Mislukte deltasynchronisatie valt terug op volledig laden'],
];
export function failingDb(){const fail=()=>{throw new Error('D1_ERROR: gesimuleerde verbroken verbinding (testcentrum)');};const st={bind:()=>st,first:async()=>fail(),all:async()=>fail(),run:async()=>fail(),raw:async()=>fail()};return {prepare:()=>st,batch:async()=>fail(),exec:async()=>fail()};}
export async function runFaultScenarios(env,call){
 const out=[],check=async(id,name,fn)=>{const started=Date.now();try{const r=await fn();out.push({id,name,status:r.status||(r.ok?'Geslaagd':'Mislukt'),detail:r.detail,ms:Date.now()-started});}catch(e){out.push({id,name,status:'Mislukt',detail:'Fout: '+String(e?.message||e).slice(0,160),ms:Date.now()-started});}};
 await check('gelijktijdig','Gelijktijdige wijziging (verouderde versie)',async()=>{const boot=await (await call('/api/bootstrap')).json();const key=Object.keys(boot.versions||{}).find(k=>k==='checklists')||'minimum';const value=boot.state[key];const r=await call('/api/'+key,{method:'PUT',headers:{'Content-Type':'application/json','If-Match':'verouderd-'+Date.now()},body:JSON.stringify(value)});return {ok:r.status===409,detail:'Opslaan met een verouderde versie gaf HTTP '+r.status+(r.status===409?' (geweigerd; niets overschreven).':'.')};});
 await check('afgesloten','Wijziging op een afgesloten dienst',async()=>{const lock=await env.DB.prepare("SELECT key FROM pb_shift_locks WHERE key LIKE 'session/%' ORDER BY key DESC LIMIT 1").first().catch(()=>null);if(!lock)return {status:'Geblokkeerd',detail:'Geen afgesloten dienst in de testdatabase. Sluit eerst een fictieve dienst af.'};const boot=await (await call('/api/bootstrap')).json();const v=boot.versions?.[lock.key],value=boot.state.sessions?.[lock.key.slice(8)];if(!value)return {status:'Geblokkeerd',detail:'Afgesloten dienst niet zichtbaar voor deze gebruiker.'};const r=await call('/api/'+lock.key,{method:'PUT',headers:{'Content-Type':'application/json','If-Match':String(v)},body:JSON.stringify({...value,note:'Testcentrum: wijzigingspoging'})});return {ok:r.status===423||r.status===409,detail:'Wijzigen van '+lock.key.slice(8)+' gaf HTTP '+r.status+'.'};});
 await check('database','Verbroken databaseverbinding',async()=>{const r=await call('/api/bootstrap',{},{failDb:true});const text=await r.text();const leak=/at .*\.js:\d+|D1_ERROR|stack/i.test(text);return {ok:r.status>=500&&r.status<600&&!leak||r.status===503,detail:'Antwoord HTTP '+r.status+(leak?', bevat technische details (fout)':', zonder technische details')+'. De echte database is niet aangeraakt.'};});
 await check('synchronisatie','Mislukte deltasynchronisatie valt terug op volledig laden',async()=>{const r=await call('/api/bootstrap',{headers:{'X-PB-Seq':'-5','X-PB-Base':'onjuist'}});const body=r.ok?await r.json():null;return {ok:r.ok&&Array.isArray(body?.state?.people)&&!body.delta,detail:'HTTP '+r.status+(body?.state?', volledige gegevens geladen.':'.')};});
 return out;
}
