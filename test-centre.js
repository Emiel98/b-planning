// Testcentrum (P7.3). Wordt uitsluitend geïmporteerd door staging-worker.js: de productie-Worker
// (worker.js) kent deze module niet, dus geen enkele route is op productie bereikbaar, ook niet via
// directe API-aanvragen. Alle resultaten zijn werkelijk uitgevoerd of door een tester vastgelegd;
// er worden nooit resultaten verzonnen. Gegevens zijn fictief en herkenbaar (id 'gen-', naam 'Fictief').

import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';

export const STATUSES=['Niet uitgevoerd','Geslaagd','Mislukt','Geblokkeerd'];

// Praktijktesten: gelijk aan docs/PRAKTIJKTESTEN.md (een test bewaakt dat de nummers overeenkomen).
export const ACCEPTANCE=[
 ['T1','Testsite en Cloudflare','Open de testsite, log in, controleer /api/health en weigering van /api/bootstrap zonder sessie','Testbalk zichtbaar, inloggen werkt, health 200, bootstrap zonder sessie 401'],
 ['T2','Testsite en Cloudflare','Cloudflare D1-metrics van ploeg-b-planning-test vóór en na 16 december vergelijken','Duidelijk minder gelezen rijen per dag'],
 ['T3','Testsite en Cloudflare','Systeemstatus na een paar uur','Integriteit en R2 maximaal 6 uur oud'],
 ['D1','Toestellen','Android en iPhone: activeren, vergrendelen, inloggen met eigen pincode','Alleen eigen pincode werkt'],
 ['D2','Toestellen','Biometrie/passkey op beide toestellen','Ontgrendelen met biometrie werkt'],
 ['D3','Toestellen','Pushmelding in browser en geïnstalleerde app, open en gesloten','Melding komt aan, zonder medische gegevens'],
 ['D4','Toestellen','Android-APK met pushconfiguratie','Geblokkeerd op keuze eigenaar (geen Firebase)'],
 ['D5','Toestellen','Twee toestellen tegelijk: wijzig een dienst op het ene','Het andere toont de wijziging binnen 15 s (1 min in rust)'],
 ['D6','Toestellen','Schermrotatie, toetsenbord en datumkeuze op een telefoon','Geen ongewenst toetsenbord, geen horizontaal scrollen'],
 ['E1','E-mail en rapporten','Automatische dag-, cyclus- en maandrapportage na een afgesloten dienst (productie)','Mail met leesbare PDF'],
 ['E2','E-mail en rapporten','Afdruk van rooster, kwalificatiematrix, medewerkeroverzicht en prognose','Geen afgesneden namen of totalen'],
 ['P1','Planning met echte gegevens','Leidinggevende vervanging over drie diensten','Alleen volledige afwezigheid activeert de 2e man; rechten veranderen niet'],
 ['P2','Planning met echte gegevens','Gedeeltelijke beschikbaarheid (te laat, ziek, verlof, tijdvak)','Exacte resturen, melding bij ontbrekende uren'],
 ['P3','Planning met echte gegevens','"Liever niet" bij twee operators over meerdere diensten','Afwisselend ingezet, alleen als het moet'],
 ['P4','Planning met echte gegevens','Nieuwe prognose met werkelijke kwalificaties; eerdere heropenen en afdrukken','Tekorten met reden; historie klopt'],
 ['R1','Procesbeheer','Startproces laden en ontbrekende waarden invullen','Geen meldingen "ontbreekt" meer'],
 ['R2','Procesbeheer','Bekende order doorrekenen en met de praktijk vergelijken','Batches, machine-uren en personeelsuren kloppen'],
 ['R3','Procesbeheer','Storing op een installatie melden en opheffen','Capaciteit daalt en herstelt'],
 ['H1','Herstel','Herstel van een R2-archief in een aparte testdatabase','Diensten, vergrendelingen, documenten en toegang kloppen'],
 ['N1','Nieuw in P7','Beheerdersdashboard: waarschuwing op In behandeling/Opgelost zetten, indeling aanpassen en herstellen','Status en indeling blijven bewaard'],
 ['N2','Nieuw in P7','Applicatie-instellingen: zoeken, nachtdienst wijzigen via Diensttijden, terugzetten naar standaard','Geschiedenis toont oud/nieuw/wie/reden'],
 ['N3','Nieuw in P7','Weergave Licht/Donker/Systeem op telefoon en computer','Alle schermen leesbaar in beide stijlen'],
].map(([id,group,title,expected])=>({id,group,title,expected}));

export async function testCentreSchema(db){
 await db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS pb_test_results(id INTEGER PRIMARY KEY AUTOINCREMENT,test_id TEXT NOT NULL,status TEXT NOT NULL,note TEXT,actor TEXT NOT NULL,ts INTEGER NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS pb_test_results_test ON pb_test_results(test_id,ts)'),
  db.prepare('CREATE TABLE IF NOT EXISTS pb_test_runs(id TEXT PRIMARY KEY,ts INTEGER NOT NULL,actor TEXT NOT NULL,passed INTEGER NOT NULL,failed INTEGER NOT NULL,results TEXT NOT NULL)'),
 ]);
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

export async function recordResult(db,{testId,status,note,actor}){
 if(!ACCEPTANCE.some(t=>t.id===testId))throw new Error('Onbekende test.');
 if(!STATUSES.includes(status))throw new Error('Ongeldige status.');
 await testCentreSchema(db);
 await db.prepare('INSERT INTO pb_test_results(test_id,status,note,actor,ts) VALUES(?,?,?,?,?)').bind(testId,status,String(note||'').slice(0,500)||null,String(actor||'Onbekend').slice(0,100),Date.now()).run();
}

export async function testOverview(db){
 await testCentreSchema(db);
 const rows=(await db.prepare('SELECT id,test_id,status,note,actor,ts FROM pb_test_results ORDER BY ts DESC,id DESC LIMIT 500').all()).results||[];
 const latest=new Map();for(const r of rows)if(!latest.has(r.test_id))latest.set(r.test_id,r);
 const tests=ACCEPTANCE.map(t=>({...t,last:latest.get(t.id)||null,status:latest.get(t.id)?.status||'Niet uitgevoerd',history:rows.filter(r=>r.test_id===t.id).slice(0,10)}));
 const counts=Object.fromEntries(STATUSES.map(s=>[s,tests.filter(t=>t.status===s).length]));
 const runs=(await db.prepare('SELECT id,ts,actor,passed,failed,results FROM pb_test_runs ORDER BY ts DESC LIMIT 20').all()).results||[];
 const lastDate=Math.max(0,...rows.map(r=>r.ts),...runs.map(r=>r.ts));
 return {tests,counts,runs,lastDate:lastDate||null};
}

// --- Fictieve gegevensgenerator ---
// Voegt alleen herkenbaar fictieve medewerkers (id 'gen-…', naam 'Fictief …') met kwalificaties toe.
// Vakanties plant de tester via de Snelle vakantieplanner, zodat verlof op dezelfde manier op diensten komt als in de praktijk. Bestaande gegevens worden nooit overschreven; "Verwijderen" haalt uitsluitend 'gen-'
// gegevens weg die niet in een afgesloten dienst voorkomen.
function rng(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
export function buildFictitious(state,{count=10,seed=1,today='2026-12-16'}={}){
 const r=rng(seed),tasks=(state.tasks||[]).filter(t=>!/^(pauze|anders|overwerk|ziek|verlof|overig afwezig|opleiding\/training|leiding)$/i.test(t));
 if(!tasks.length)throw new Error('Er zijn geen werkzaamheden om fictieve kwalificaties aan te koppelen.');
 const existing=new Set((state.people||[]).map(p=>p.id));const people=[],qualifications=[];
 let n=0;for(let i=1;people.length<count&&i<500;i++){const id='gen-'+String(i).padStart(3,'0');if(existing.has(id))continue;n++;
  const role=tasks[Math.floor(r()*tasks.length)];const p={id,name:'Fictief '+String(i).padStart(3,'0'),role,active:true,startDate:'2026-01-01',endDate:'',planningRole:r()<0.1?'second':'operator'};people.push(p);
  const own=[role,...tasks.filter(t=>t!==role&&r()<0.35)];for(const t of own)qualifications.push({name:p.name,task:t,level:r()<0.8?'Zelfstandig':'In opleiding',date:today,note:'Fictief (generator)'});
 }
 return {people,qualifications};
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>t?new Date(Number(t)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'}):'—';
const pill=s=>`<span class="tc-pill tc-${({'Geslaagd':'ok','Mislukt':'err','Geblokkeerd':'blk'})[s]||'none'}">${esc(s)}</span>`;

export const TEST_CENTRE_CSS='.tc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr));gap:10px}.tc-tile{border:1px solid #dce6e0;border-radius:12px;padding:12px;background:#fbfdfc}.tc-tile strong{display:block;font-size:26px}.tc-tile span{color:#566966;font-size:13px}.tc-pill{display:inline-block;padding:3px 9px;border-radius:20px;font-size:12px;font-weight:700;background:#edf1f0;color:#4c625d}.tc-ok{background:#e2f2e7;color:#235d39}.tc-err{background:#fbe4e4;color:#9b2525}.tc-blk{background:#fff1d2;color:#7a4f12}.tc-table{width:100%;border-collapse:collapse;font-size:14px}.tc-table td,.tc-table th{padding:8px;border-bottom:1px solid #e6ede9;text-align:left;vertical-align:top}.tc-table form{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.tc-table select,.tc-table input{min-height:36px;padding:6px 8px;border:1px solid #cfdcd5;border-radius:8px;font:inherit}.tc-hist{font-size:12px;color:#566966}details.tc summary{cursor:pointer;font-weight:700}@media(max-width:700px){.tc-table thead{display:none}.tc-table tr,.tc-table td{display:block}.tc-table tr{border-bottom:1px solid #dce6e0;padding:8px 0}.tc-table td{border:0;padding:4px 0}}';

export function renderOverview(o,{canRecord=false,canRun=false,canGenerate=false,generated=0}={}){
 const last=o.runs[0];const lastResults=last?JSON.parse(last.results):[];
 return `<style>${TEST_CENTRE_CSS}</style><section><h2>Testdashboard</h2><p>Alleen werkelijk uitgevoerde controles en door testers vastgelegde praktijkresultaten. Laatste testactiviteit: <strong>${esc(when(o.lastDate))}</strong>.</p>
 <div class="tc-grid">${['Geslaagd','Mislukt','Geblokkeerd','Niet uitgevoerd'].map(s=>`<div class="tc-tile"><strong>${o.counts[s]}</strong><span>Praktijktesten ${esc(s.toLowerCase())}</span></div>`).join('')}<div class="tc-tile"><strong>${last?last.passed+'/'+(last.passed+last.failed):'—'}</strong><span>Automatische controles (laatste run)</span></div></div>
 <p><a class="btn" href="/test-centre/report.pdf">Testrapport als PDF</a></p></section>
 <section><h2>Automatische controles</h2><p>Voert ${lastResults.length||10} controles uit op de testdatabase: isolatie, integriteit, tabellen, vergrendeling, gegevens, rechten, synchronisatie, herstelpunt, systeemcontroles en berichtensimulatie.</p>${canRun?'<form method="post" action="/test-centre"><input type="hidden" name="action" value="selfcheck"><button>Controles nu uitvoeren</button></form>':''}
 ${last?`<p>Laatste run ${esc(when(last.ts))} door ${esc(last.actor)}: ${last.passed} geslaagd, ${last.failed} mislukt.</p><table class="tc-table"><thead><tr><th>Controle</th><th>Resultaat</th><th>Toelichting</th></tr></thead><tbody>${lastResults.map(r=>`<tr><td>${esc(r.name)}</td><td>${pill(r.status)}</td><td>${esc(r.detail)} <span class="tc-hist">(${r.ms} ms)</span></td></tr>`).join('')}</tbody></table>`:'<p>Nog niet uitgevoerd.</p>'}
 ${o.runs.length>1?`<details class="tc"><summary>Eerdere runs (${o.runs.length-1})</summary><ul>${o.runs.slice(1).map(r=>`<li>${esc(when(r.ts))} · ${esc(r.actor)} · ${r.passed} geslaagd, ${r.failed} mislukt</li>`).join('')}</ul></details>`:''}</section>
 <section><h2>Praktijktesten en acceptatie</h2><p>Leg na het uitvoeren op een echt toestel of met echte gegevens het resultaat vast. Iedere vastlegging blijft bewaard als geschiedenis.</p><table class="tc-table"><thead><tr><th>Nr</th><th>Proef</th><th>Status</th><th>Vastleggen</th></tr></thead><tbody>${o.tests.map(t=>`<tr><td><strong>${esc(t.id)}</strong><br><span class="tc-hist">${esc(t.group)}</span></td><td>${esc(t.title)}<br><span class="tc-hist">Verwacht: ${esc(t.expected)}</span>${t.history.length?`<details class="tc"><summary class="tc-hist">Geschiedenis (${t.history.length})</summary><ul class="tc-hist">${t.history.map(h=>`<li>${esc(when(h.ts))} · ${esc(h.status)} · ${esc(h.actor)}${h.note?' · '+esc(h.note):''}</li>`).join('')}</ul></details>`:''}</td><td>${pill(t.status)}${t.last?`<br><span class="tc-hist">${esc(when(t.last.ts))} · ${esc(t.last.actor)}</span>`:''}</td><td>${canRecord?`<form method="post" action="/test-centre"><input type="hidden" name="action" value="result"><input type="hidden" name="test" value="${esc(t.id)}"><select name="status" aria-label="Resultaat ${esc(t.id)}">${STATUSES.slice(1).map(s=>`<option>${esc(s)}</option>`).join('')}</select><input name="note" maxlength="500" placeholder="Toelichting" aria-label="Toelichting ${esc(t.id)}"><button>Vastleggen</button></form>`:''}</td></tr>`).join('')}</tbody></table></section>
 ${canGenerate?`<section><h2>Fictieve gegevensgenerator</h2><p>Voegt herkenbaar fictieve medewerkers toe ("Fictief 001", id <code>gen-…</code>) met kwalificaties en een planningsrol. Vakanties plant u daarna via de Snelle vakantieplanner. Bestaande gegevens blijven ongewijzigd. Nu aanwezig: <strong>${generated}</strong> gegenereerde medewerkers.</p><form method="post" action="/test-centre"><input type="hidden" name="action" value="generate"><label>Aantal medewerkers<input type="number" name="count" min="1" max="60" value="10"></label><label>Startwaarde (zelfde waarde = zelfde gegevens)<input type="number" name="seed" min="1" max="999999" value="1"></label><label><input type="checkbox" name="confirm" value="fictief" required style="width:auto"> Ik voeg fictieve testgegevens toe</label><button>Genereren</button></form><form method="post" action="/test-centre" style="margin-top:10px"><input type="hidden" name="action" value="ungenerate"><label><input type="checkbox" name="confirm" value="verwijder" required style="width:auto"> Verwijder alleen gegenereerde (gen-) gegevens</label><button>Gegenereerde gegevens verwijderen</button></form></section>`:''}`;
}

export async function reportPdf(o,{environment='staging',version=''}={}){
 const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 let page=pdf.addPage([595,842]);let y=800;const ink=rgb(0.09,0.23,0.24);
 const line=(text,{size=10,f=font,gap=4,indent=0}={})=>{const words=String(text).replace(/[^\x20-\x7E -ÿ€–—’‘“”•…]/g,'?').split(' ');let cur='';const out=[];for(const w of words){const t=cur?cur+' '+w:w;if(f.widthOfTextAtSize(t,size)>515-indent){out.push(cur);cur=w;}else cur=t;}out.push(cur);for(const l of out){if(y<50){page=pdf.addPage([595,842]);y=800;}page.drawText(l,{x:40+indent,y,size,font:f,color:ink});y-=size+gap;}};
 line('Ploeg B Planning - Testrapport',{size:18,f:bold,gap:8});
 line(`Omgeving: ${environment} - versie ${version||'onbekend'} - gemaakt ${new Date().toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})}`,{size:9,gap:10});
 line('Samenvatting praktijktesten',{size:13,f:bold,gap:6});
 for(const s of STATUSES)line(`${s}: ${o.counts[s]}`,{indent:10});
 y-=6;const last=o.runs[0];line('Automatische controles',{size:13,f:bold,gap:6});
 if(last){line(`Laatste run ${new Date(last.ts).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})} door ${last.actor}: ${last.passed} geslaagd, ${last.failed} mislukt.`);for(const r of JSON.parse(last.results))line(`${r.status === 'Geslaagd'?'[OK]':'[X]'} ${r.name} - ${r.detail}`,{indent:10,size:9});}else line('Nog niet uitgevoerd.');
 y-=6;line('Praktijktesten',{size:13,f:bold,gap:6});
 for(const t of o.tests){line(`${t.id} - ${t.status}: ${t.title}`,{f:bold,size:9,gap:2});line(`Verwacht: ${t.expected}`+(t.last?` - vastgelegd ${new Date(t.last.ts).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'})} door ${t.last.actor}${t.last.note?' - '+t.last.note:''}`:''),{size:8,indent:10,gap:5});}
 y-=6;line('Dit rapport bevat alleen werkelijk uitgevoerde controles en vastgelegde resultaten uit de testomgeving.',{size:8});
 return await pdf.save();
}
