import {verifyArchive} from './backup-archive.js';
import {schemaStatus,migrationStatus} from './migrations.js';
import {versionInfo} from './release.js';
// Technical monitoring stores only fixed diagnostic codes and aggregate measurements.
const schema = new WeakMap();
const labels={production:'Productieomgeving',staging:'Testomgeving',database:'D1-database',integrity:'Database-integriteit',r2:'R2-back-upopslag',backups:'Automatische back-ups',push:'Pushmeldingen',mail:'E-mailservice',deployments:'GitHub-deployments'};
const states={ok:'In orde',warning:'Aandacht nodig',error:'Fout',unknown:'Niet gemeten',simulation:'Simulatie'};
export async function systemSchema(db){
 if(!schema.has(db))schema.set(db,db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS pb_system_checks(component TEXT PRIMARY KEY,status TEXT NOT NULL,detail TEXT NOT NULL,checked_at INTEGER NOT NULL,duration_ms INTEGER)'),
 db.prepare('CREATE TABLE IF NOT EXISTS pb_system_errors(id TEXT PRIMARY KEY,first_seen INTEGER NOT NULL,last_seen INTEGER NOT NULL,source TEXT NOT NULL,code TEXT NOT NULL,occurrences INTEGER NOT NULL DEFAULT 1,resolved_at INTEGER)'),
 db.prepare('CREATE TABLE IF NOT EXISTS pb_system_samples(id TEXT PRIMARY KEY,component TEXT NOT NULL,checked_at INTEGER NOT NULL,ok INTEGER NOT NULL,duration_ms INTEGER NOT NULL)'),
 db.prepare('CREATE INDEX IF NOT EXISTS pb_system_samples_time ON pb_system_samples(checked_at)'),
 db.prepare('CREATE INDEX IF NOT EXISTS pb_system_errors_time ON pb_system_errors(last_seen)'),
 db.prepare('CREATE TABLE IF NOT EXISTS pb_system_leases(name TEXT PRIMARY KEY,until_ms INTEGER NOT NULL)')
 ]).catch(e=>{schema.delete(db);throw e;}));
 return schema.get(db);
}
export function technicalErrorCode(error,fallback='UNEXPECTED'){
 // Inspect locally; only a fixed category leaves this function. Never log the message.
 const message=String(error?.message||'');
 if(/too many (?:SQL queries|subrequests)/i.test(message))return 'QUERY_LIMIT';
 if(/cannot perform I\/O on behalf of a different request|I\/O.*different request/i.test(message))return 'IO_CONTEXT';
 if(/D1_(?:ERROR|EXEC_ERROR)/.test(message)){
  if(/daily (?:row |read |write )?limit|quota exceeded|exceeded.*(?:rows read|rows written|daily limit)/i.test(message))return 'D1_QUOTA';
  if(/overloaded|SQLITE_BUSY|database is locked|reset|temporarily unavailable/i.test(message))return 'D1_UNAVAILABLE';
  if(/no such (?:table|column)|has no column named/i.test(message))return 'D1_SCHEMA';
  if(/constraint failed|SQLITE_CONSTRAINT/i.test(message))return 'D1_CONSTRAINT';
  return 'D1_FAILED';
 }
 if(error?.name==='TimeoutError'||error?.name==='AbortError')return 'TIMEOUT';
 // Kortstondige platformfouten zonder D1-voorvoegsel (verbinding, runtime-reset).
 if(/network connection lost|internal error|connection reset|durable object reset|exceeded timeout|object to be reset|will never generate a response/i.test(message))return 'PLATFORM_TRANSIENT';
 // Programmeerfouten: alleen het fouttype telt, nooit de tekst.
 if(['TypeError','ReferenceError','RangeError','SyntaxError'].includes(error?.name))return 'CODE_ERROR';
 return fallback;
}
// Alleen voor het Workers-logboek (niet in D1): fouttype en codeplaatsen (functie, bestand:regel:kolom).
// Nooit de fouttekst: die kan gegevens bevatten. Alles buiten [A-Za-z0-9_$.<>:/-] wordt weggelaten.
export function errorLocation(error){
 if(!error||typeof error!=='object')return {};
 const kind=/^[A-Za-z]{1,40}$/.test(String(error.name||''))?error.name:'Onbekend';
 const at=String(error.stack||'').split('\n').filter(l=>/^\s*at /.test(l)).slice(0,6).map(l=>l.trim().slice(3).replace(/^async /,'').replace(/https?:\/\/[^\s)]*/g,'').replace(/[^A-Za-z0-9_$.<>:/() -]/g,'').slice(0,120)).filter(Boolean);
 // Alleen de technische foutsoort van de database (bijv. D1_ERROR, SQLITE_BUSY), nooit de melding zelf.
 const db=String(error.message||'').match(/\b(D1_[A-Z_]{2,40}|SQLITE_[A-Z_]{2,40})\b/g);
 return db?{kind,at,db:[...new Set(db)].slice(0,3)}:{kind,at};
}
export async function recordSystemError(env,source='request',code='UNEXPECTED',reference=crypto.randomUUID(),error){
 // Never persist exception text, URLs, credentials, request bodies or employee data.
 const safeSource=['request','cron','monitor','backup','mail','duty','rights','dashboard_tasks','dashboard_status','dashboard_documents'].includes(source)?source:'request';
 const diagnostic=technicalErrorCode(error,code);
 const safeCode=['UNEXPECTED','CHECK_FAILED','JOB_FAILED','R2_FAILED','DOCUMENT_COPY_FAILED','RETENTION_FAILED','WARNING_FAILED','HEALTH_TIMEOUT','HEALTH_FETCH_FAILED','QUERY_LIMIT','IO_CONTEXT','D1_QUOTA','D1_UNAVAILABLE','D1_SCHEMA','D1_CONSTRAINT','D1_FAILED','TIMEOUT','MIGRATION_FAILED','PLATFORM_TRANSIENT','CODE_ERROR'].includes(diagnostic)?diagnostic:'UNEXPECTED';
 const id=/^[a-f0-9-]{8,36}$/.test(reference)?reference:crypto.randomUUID();
 console.error(JSON.stringify({event:'technical_error',source:safeSource,code:safeCode,reference:id,...errorLocation(error)}));
 try{await systemSchema(env.DB);const now=Date.now();await env.DB.prepare('INSERT INTO pb_system_errors(id,first_seen,last_seen,source,code) VALUES(?,?,?,?,?)').bind(id,now,now,safeSource,safeCode).run();}catch{console.error('technical_error_storage_unavailable');}
 return id;
}
export async function publicHealth(env){
 const start=Date.now();try{await env.DB.prepare('SELECT 1 AS ok').first();return Response.json({ok:true,environment:env.PB_TEST_MODE?'staging':'production',version:env.APP_VERSION||'unversioned',checkedAt:Date.now(),databaseMs:Date.now()-start},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}});}
}
export async function inspectIntegrity(db){
 const quick=(await db.prepare('PRAGMA quick_check').all()).results;
 const foreign=(await db.prepare('PRAGMA foreign_key_check').all()).results;
 const invalid=await db.prepare('SELECT COUNT(*) AS n FROM planner_data WHERE NOT json_valid(value)').first();
 const orphan=await db.prepare('SELECT COUNT(*) AS n FROM pb_backup_values v LEFT JOIN pb_backups b ON b.id=v.id WHERE b.id IS NULL').first();
 const overtime=await db.prepare("SELECT COUNT(*) AS n FROM pb_external_overtime WHERE net_minutes<=0 OR net_minutes>1440 OR break_minutes<0 OR other_team NOT IN ('A','B','C','D','E')").first();
 const good=quick.length===1&&Object.values(quick[0])[0]==='ok'&&!foreign.length&&!invalid.n&&!orphan.n&&!overtime.n;
 return {status:good?'ok':'error',detail:`SQLite: ${quick.length===1&&Object.values(quick[0])[0]==='ok'?'ok':'afwijking'}; foreign keys: ${foreign.length}; ongeldige JSON: ${invalid.n}; losse back-upregels: ${orphan.n}; ongeldige overuren: ${overtime.n}`};
}
// Public HTTP measurements are distinct from internal health checks.
export async function probeEnvironment(env,component,fetcher=(...args)=>globalThis.fetch(...args)){
 if(env.PB_TEST_MODE)return {status:'unknown',detail:'Externe beschikbaarheidsmeting is uitgeschakeld in geïsoleerde staging.'};
 const host=component==='production'?'ploeg-b-planning.planningb.workers.dev':'ploeg-b-planning-test.planningb.workers.dev';
 const url='https://'+host+'/api/health';
 const validate=async(response,internal=false)=>{
  if(!response.ok)return {status:'error',detail:`Healthcheck HTTP ${response.status}.`};
  let data;try{data=await response.json();}catch{return {status:'error',detail:'Healthcheck gaf geen geldige JSON-respons.'};}
  const ok=data?.ok===true&&data?.environment===component;
  return {status:ok?'ok':'error',detail:ok?(internal?'Worker en D1 intern bereikbaar.':'Worker en D1 bereikbaar via publieke HTTP-aanvraag vanaf de monitor.'):'Onverwachte healthcheckrespons of verkeerde omgeving.'};
 };
 let response;
 try{response=await fetcher(url,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Accept:'application/json'}});}
 catch(e){
  const code=e?.name==='TimeoutError'||e?.name==='AbortError'?'HEALTH_TIMEOUT':'HEALTH_FETCH_FAILED';
  // A routing exception is not evidence that the remote application is down.
  // Never count a local or service-binding response as a public uptime sample.
  let internal;
  try{
   if(component==='production')internal=await validate(await publicHealth(env),true);
   else if(env.STAGING_HEALTH)internal=await validate(await env.STAGING_HEALTH.fetch(new Request(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)})),true);
  }catch{internal={status:'error',detail:'Interne verbinding mislukt.'};}
  if(internal?.status==='ok')return {status:'warning',detail:'Worker en D1 intern in orde'+(component==='staging'?' via servicekoppeling':' via lokale healthcheck')+'. Publieke beschikbaarheid kon niet worden gemeten vanuit deze monitor.',publicMeasured:false};
  const reference=await recordSystemError(env,'monitor',code);
  return {status:'error',detail:`${labels[component]}: ${code==='HEALTH_TIMEOUT'?'healthcheck heeft de tijdslimiet bereikt':'HTTP-aanvraag mislukt (netwerk, routing of redirect)'}. ${internal?.detail||'Interne controle niet beschikbaar.'} Referentie: ${reference}.`,publicMeasured:false};
 }
 return validate(response);
}
// Integrity scans whole tables and R2 verification reads a full archive. Every five minutes this dominated D1 reads,
// so these run at most every six hours (hourly while not ok), or immediately with force (button Controles uitvoeren).
export const CHECK_INTERVALS={integrity:6*3600000,r2:6*3600000};
const RETRY_INTERVAL=3600000;
export function checkStaleAfter(component){return (CHECK_INTERVALS[component]||0)+15*60000;}
export async function runSystemChecks(env,{inspectBackup,fetcher=(...args)=>globalThis.fetch(...args),force=false}={}){
 await systemSchema(env.DB);const now=Date.now();
 const leaseUntil=now+300000;
 const claim=await env.DB.prepare("INSERT INTO pb_system_leases(name,until_ms) VALUES('checks',?) ON CONFLICT(name) DO UPDATE SET until_ms=excluded.until_ms WHERE pb_system_leases.until_ms<=?").bind(leaseUntil,now).run();
 if(!claim.meta?.changes)return {busy:true};
 try{
 const save=async(component,fn)=>{const start=Date.now();let result;try{result=await fn();}catch(error){const reference=await recordSystemError(env,'monitor','CHECK_FAILED',undefined,error);result={status:'error',detail:'Controle mislukt. Referentie: '+reference+'.'};}
 const elapsed=Date.now()-start;
 await env.DB.prepare('INSERT INTO pb_system_checks(component,status,detail,checked_at,duration_ms) VALUES(?,?,?,?,?) ON CONFLICT(component) DO UPDATE SET status=excluded.status,detail=excluded.detail,checked_at=excluded.checked_at,duration_ms=excluded.duration_ms').bind(component,result.status,result.detail,Date.now(),elapsed).run();
 if(['production','staging'].includes(component)&&result.status!=='unknown'&&result.publicMeasured!==false)await env.DB.prepare('INSERT INTO pb_system_samples(id,component,checked_at,ok,duration_ms) VALUES(?,?,?,?,?)').bind('v2-'+crypto.randomUUID(),component,Date.now(),result.status==='ok'?1:0,elapsed).run();
 };
 await save('database',async()=>{await env.DB.prepare('SELECT 1').first();return {status:'ok',detail:'Leesquery uitgevoerd via de D1-binding van deze omgeving.'};});
 const previous=new Map((await env.DB.prepare("SELECT component,status,checked_at FROM pb_system_checks WHERE component IN ('integrity','r2')").all()).results.map(r=>[r.component,r]));
 const due=component=>{const last=previous.get(component);return force||!last||now-Number(last.checked_at)>=(last.status==='ok'?CHECK_INTERVALS[component]:RETRY_INTERVAL);};
 if(due('integrity'))await save('integrity',()=>inspectIntegrity(env.DB));
 await save('backups',async()=>{const row=await env.DB.prepare("SELECT ts,external FROM pb_backups WHERE origin='Automatisch' ORDER BY ts DESC LIMIT 1").first();return !row?{status:'error',detail:'Geen automatisch herstelpunt gevonden.'}:{status:now-Number(row.ts)>26*3600000?'error':row.external?'ok':'warning',detail:`Laatste automatische back-up: ${new Date(Number(row.ts)).toISOString()}; extern bevestigd: ${row.external?'ja':'nee'}.`};});
 if(due('r2'))await save('r2',async()=>{
 if(!env.BACKUPS)return {status:env.PB_TEST_MODE?'unknown':'error',detail:'Geen R2-binding voor deze omgeving.'};
 if(!inspectBackup)return {status:'unknown',detail:'Inhoudelijke verificatie niet beschikbaar.'};
 const latest=await env.DB.prepare('SELECT id,ts,external FROM pb_backups WHERE external=1 ORDER BY ts DESC LIMIT 1').first();
 if(!latest){
  if(!env.PB_TEST_MODE)return {status:'warning',detail:'R2 gekoppeld, maar nog geen extern bevestigd herstelpunt.'};
  const key='technical-check/'+crypto.randomUUID()+'.txt';
  try{await env.BACKUPS.put(key,'Ploeg B isolated R2 test');const object=await env.BACKUPS.get(key);if(!object||await object.text()!=='Ploeg B isolated R2 test')throw Error('R2_READBACK');}
  finally{await env.BACKUPS.delete(key);}
  return {status:'ok',detail:'Afzonderlijke testbucket: schrijven, teruglezen en opruimen geslaagd. Geen productieback-up gebruikt.'};
 }
 const local=await inspectBackup(env.DB,latest.id);if(local?.status!=='verified')return {status:'error',detail:'Lokale back-upmanifestcontrole mislukt of verouderd formaat.'};
 const key='ploeg-b/'+new Date(Number(latest.ts)).toISOString().slice(0,10)+'/'+latest.id+'.json';
 const object=await env.BACKUPS.get(key);if(!object)return {status:'error',detail:'Extern herstelpunt ontbreekt in R2.'};
 if(object.size>16*1024*1024)return {status:'warning',detail:'Herstelpunt groter dan veilige controlelimiet van 16 MiB.'};
 const checked=await verifyArchive(env.BACKUPS,key,local.manifest.digest);
 return {status:checked.status==='verified'?'ok':'warning',detail:checked.status==='verified'?'R2 teruggelezen; SHA-256 van database, documentmetadata en alle bestanden bevestigd.':checked.status==='legacy-database-only'?'Oud herstelpunt. De opgeslagen gegevens kloppen met de controlesom. Een documentindex ontbreekt.':'Oud herstelpunt. Bestanden gecontroleerd, volledige databasedekking niet bevestigd.'};
 });
 await save('push',async()=>{if(env.PB_TEST_MODE)return {status:'simulation',detail:'Testuitvoer wordt lokaal vastgelegd; geen echte aflevering.'};if(!env.VAPID_PRIVATE_KEY||!env.VAPID_PUBLIC_KEY)return {status:'warning',detail:'Pushsleutels ontbreken.'};const row=await env.DB.prepare('SELECT MAX(provider_accepted_at) AS accepted,MAX(received_at) AS received,MAX(shown_at) AS shown FROM pb_push_deliveries').first();return {status:row.shown&&now-row.shown<86400000?'ok':'unknown',detail:`Laatste bevestigde weergave: ${row.shown?new Date(row.shown).toISOString():'geen'}. Providers accepteren is geen afleverbevestiging.`};});
 await save('mail',async()=>{if(env.PB_TEST_MODE)return {status:'simulation',detail:'E-mail wordt gesimuleerd en niet verstuurd.'};if(!env.GOOGLE_MAIL_URL||!env.GOOGLE_MAIL_SECRET)return {status:'warning',detail:'E-mailkoppeling ontbreekt.'};const row=await env.DB.prepare('SELECT status,updated FROM pb_report_jobs ORDER BY updated DESC LIMIT 1').first();return {status:row?.status==='Verzonden'&&now-row.updated<86400000?'ok':row?.status==='Mislukt'?'error':'unknown',detail:row?`Laatste rapportagetaak: ${row.status}; ${new Date(row.updated).toISOString()}. Geen controle van de inbox.`:'Geconfigureerd; nog geen rapportagetaak waargenomen.'};});
 for(const component of ['production','staging'])await save(component,()=>probeEnvironment(env,component,fetcher));
 await save('deployments',async()=>{
 if(!env.GITHUB_STATUS_TOKEN||env.PB_TEST_MODE)return {status:'unknown',detail:'Geen live GitHub-koppeling voor deze privérepository. Bekijk Actions voor de actuele uitslag.'};
 const response=await fetcher('https://api.github.com/repos/emiellotharverhagen-cpu/b-planning/actions/runs?branch=main&per_page=1',{headers:{Authorization:'Bearer '+env.GITHUB_STATUS_TOKEN,Accept:'application/vnd.github+json','User-Agent':'PloegB-SystemStatus'},signal:AbortSignal.timeout(8000)});
 if(!response.ok)return {status:'unknown',detail:`GitHub-status niet beschikbaar (HTTP ${response.status}).`};const run=(await response.json()).workflow_runs?.[0];return run?{status:run.conclusion==='success'?'ok':run.conclusion==='failure'?'error':'warning',detail:`Laatste workflow: ${run.status}; resultaat: ${run.conclusion||'nog niet bekend'}; commit: ${String(run.head_sha).slice(0,12)}. Dit is geen bewijs van een Cloudflare-deployment.`}:{status:'unknown',detail:'Geen workflow gevonden.'};
 });
 // Retain monitoring samples only; planning and production records are never pruned here.
 await env.DB.prepare('DELETE FROM pb_system_samples WHERE checked_at<?').bind(now-30*86400000).run();
 return {busy:false};
 }finally{await env.DB.prepare("DELETE FROM pb_system_leases WHERE name='checks' AND until_ms=?").bind(leaseUntil).run();}
}
export function currentSystemIssues(checks,now){
 const fresh=checks.filter(c=>Object.hasOwn(labels,c.component)&&Number.isFinite(Number(c.checked_at))&&Number(c.checked_at)>0&&Number(c.checked_at)<=now&&now-Number(c.checked_at)<=checkStaleAfter(c.component));
 const failed=fresh.filter(c=>c.status==='error').length;
 const uncertain=Object.keys(labels).filter(k=>!fresh.some(c=>c.component===k&&['ok','error','simulation'].includes(c.status))).length;
 return {failed:fresh.length?failed:null,uncertain};
}
export async function systemStatus(env,{summaryOnly=false}={}){
 await systemSchema(env.DB);
 const checks=(await env.DB.prepare('SELECT * FROM pb_system_checks ORDER BY component').all()).results;
 const errors=summaryOnly?[]:(await env.DB.prepare('SELECT * FROM pb_system_errors ORDER BY last_seen DESC LIMIT 50').all()).results;
 const availability=summaryOnly?[]:(await env.DB.prepare('SELECT component,COUNT(*) AS samples,SUM(ok) AS successes,AVG(duration_ms) AS mean_ms,MIN(checked_at) AS since,MAX(checked_at) AS last FROM pb_system_samples WHERE checked_at>? AND id LIKE \'v2-%\' GROUP BY component').bind(Date.now()-86400000).all()).results;
 const generatedAt=Date.now();
 const counts=await env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN resolved_at IS NULL AND source<>'monitor' AND last_seen>=? THEN 1 ELSE 0 END) AS recent FROM pb_system_errors").bind(generatedAt-86400000).first();
 let schemaInfo=null;if(!summaryOnly){try{const [sc,mg]=await Promise.all([schemaStatus(env.DB),migrationStatus(env.DB)]);schemaInfo={...sc,applied:mg.applied,pending:mg.pending,migrationErrors:mg.errors};}catch(e){schemaInfo={error:String(e?.message||e).slice(0,160)};}}
 // Bedrijfsgegevens voor het technisch overzicht (P7.11 M): laatste back-ups en synchronisatie. Eén lichte query per bron.
 let operations=null;if(!summaryOnly){const one=async(sql)=>{try{return await env.DB.prepare(sql).first();}catch{return null;}};
  const [auto,manual,change,sync]=await Promise.all([one("SELECT MAX(ts) AS ts FROM pb_backups WHERE origin='Automatisch'"),one("SELECT MAX(ts) AS ts,(SELECT origin FROM pb_backups WHERE origin<>'Automatisch' ORDER BY ts DESC LIMIT 1) AS origin FROM pb_backups WHERE origin<>'Automatisch'"),one('SELECT MAX(ts) AS ts FROM pb_change_log'),one('SELECT MAX(seq) AS seq FROM pb_sync_log')]);
  operations={lastAutoBackup:auto?.ts??null,lastManualBackup:manual?.ts??null,lastManualOrigin:manual?.origin||null,lastChange:change?.ts??null,syncSeq:sync?.seq??null};}
 return {environment:env.PB_TEST_MODE?'staging':'production',version:env.APP_VERSION||'unversioned',release:versionInfo(env),generatedAt,checks,errors,availability,schema:schemaInfo,operations,issueSummary:{...currentSystemIssues(checks,generatedAt),historicalEvents:Number(counts?.total||0),recentUnreviewed:Number(counts?.recent||0)}};
}
export function renderSystemStatus(data,{canReview=false}={}){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=t=>t?new Date(Number(t)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'}):'Nog niet gecontroleerd';
 const stale=c=>data.generatedAt-c.checked_at>checkStaleAfter(c.component);
 const checks=Object.keys(labels).map(component=>data.checks.find(c=>c.component===component)||{component,status:'unknown',detail:'Nog niet gemeten.'});
 const issues=checks.filter(c=>['error','warning','unknown'].includes(c.status)||!c.checked_at||stale(c));
 const tally={current:0,stale:0,failed:0,unknown:0};for(const c of checks){if(!c.checked_at||c.status==='unknown')tally.unknown++;else if(stale(c))tally.stale++;else if(c.status==='error')tally.failed++;else tally.current++;}
 const op=data.operations,ago=t=>{if(!t)return 'nog niet';const h=(data.generatedAt-Number(t))/3600000;return date(t)+(h<48?' ('+(h<1?'minder dan een uur':Math.round(h)+' uur')+' geleden)':'');};
 const overview=`<section class="pb-status-summary" aria-label="Samenvatting van de controles"><div class="ok"><strong>${tally.current}</strong><span>Actueel en geslaagd</span></div><div class="stale"><strong>${tally.stale}</strong><span>Verouderd</span></div><div class="failed"><strong>${tally.failed}</strong><span>Mislukt</span></div><div class="unknown"><strong>${tally.unknown}</strong><span>Niet gemeten</span></div></section>`+(op?`<dl class="pb-status-facts"><div><dt>Laatste automatische back-up</dt><dd>${esc(ago(op.lastAutoBackup))}</dd></div><div><dt>Laatste handmatige back-up</dt><dd>${esc(ago(op.lastManualBackup))}${op.lastManualOrigin&&op.lastManualOrigin!=='Handmatig'?' · '+esc(op.lastManualOrigin):''}</dd></div><div><dt>Laatste gegevenswijziging</dt><dd>${esc(ago(op.lastChange))}</dd></div><div><dt>Synchronisatie</dt><dd>${op.syncSeq!=null?'Wijzigingslog actief · volgnummer '+esc(op.syncSeq):'Nog geen wijzigingen gelogd'}</dd></div><div><dt>Beveiligingsupdates</dt><dd>Via Dependabot-pull-requests (nooit automatisch samengevoegd); zie Beheerdersdashboard → Onderhoud</dd></div></dl>`:'');
 return `<style>.pb-status-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px;margin:16px 0}.pb-status-summary div{border:1px solid #dce7e2;border-radius:12px;padding:12px 14px;display:grid;gap:2px;border-left-width:5px}.pb-status-summary strong{font-size:24px}.pb-status-summary span{font-size:13px;color:#566966}.pb-status-summary .ok{border-left-color:#2f8a57}.pb-status-summary .stale{border-left-color:#d9a441}.pb-status-summary .failed{border-left-color:#c0392b}.pb-status-summary .unknown{border-left-color:#a8b5b1}.pb-status-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px 18px;margin:0 0 16px}.pb-status-facts dt{font-size:12px;color:#566966}.pb-status-facts dd{margin:2px 0 0;font-weight:600;overflow-wrap:anywhere}.pb-status-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}.pb-status-card{padding:20px;border:1px solid #dce7e2;border-radius:14px;background:white}.pb-status-card p{overflow-wrap:anywhere}.pb-status-pill{display:inline-block;padding:5px 10px;border-radius:20px;background:#edf1f0;font-weight:700;font-size:13px}.pb-status-pill.ok{background:#e2f2e7;color:#235d39}.pb-status-pill.error{background:#fbe4e4;color:#9b2525}.pb-status-pill.warning{background:#fff1d2;color:#805000}.pb-status-pill.simulation{background:#e9e5fa;color:#584189}.pb-status-card small{color:#607773;display:block;margin-top:12px}.pb-status-list{padding:18px;border:1px solid #dce7e2;border-radius:14px;margin-top:20px}.pb-status-list li{margin:8px 0}</style>
 <p class="muted">Versie <strong>${esc(data.release?.app||data.version)}</strong>${data.release?.worker?' · Cloudflare Worker-versie <code>'+esc(data.release.worker.id.slice(0,8))+'</code>'+(data.release.worker.timestamp?' van '+esc(date(Date.parse(data.release.worker.timestamp))):''):' · Worker-versie onbekend (alleen beschikbaar na publicatie)'}. Release notes: docs/RELEASENOTES.md.</p>
 <p>Werkelijke controles van <strong>${esc(data.environment)}</strong>. Laatste verversing van dit overzicht: ${esc(date(data.generatedAt))}. Een controle is verouderd als hij 15 minuten na zijn eigen interval niet is vernieuwd. Database-integriteit en R2-back-upopslag worden elke zes uur gecontroleerd (bij een afwijking elk uur), of direct met Controles uitvoeren. Een onbekende status is geen geslaagde test.</p>
 <form method="POST" action="/system-status/check"><button type="submit" class="btn">Controles uitvoeren</button> <a class="btn secondary" href="/system-status">Verversen</a></form>
 ${overview}
 <div class="pb-status-grid" style="margin-top:20px">${checks.map(c=>`<article class="pb-status-card"><h2>${esc(labels[c.component])}</h2><span class="pb-status-pill ${esc(c.status)}">${esc(c.checked_at&&stale(c)?'Verouderde meting':states[c.status])}</span><p>${esc(c.detail)}</p><small>${esc(date(c.checked_at))}${c.duration_ms!=null?' · '+esc(c.duration_ms)+' ms':''}</small></article>`).join('')}</div>
 <section class="pb-status-list"><h2>Beschikbaarheid · afgelopen 24 uur</h2><p>Percentage geslaagde publieke HTTP-steekproeven sinds de correctie van de meetmethode (maximaal 24 uur), geen continue uptimegarantie. Oude metingen blijven bewaard volgens de bestaande bewaartermijn, maar tellen niet mee omdat de monitor zelf foutieve uitval kon registreren. Interne controles tellen niet mee.</p>${data.availability.length?data.availability.map(a=>`<p>${esc(labels[a.component])}: <strong>${(100*a.successes/a.samples).toFixed(2)}%</strong> van ${a.samples} metingen; gemiddeld ${Math.round(a.mean_ms)} ms. Eerste: ${esc(date(a.since))}; laatste: ${esc(date(a.last))}.</p>`).join(''):'<p>Nog onvoldoende meetgegevens.</p>'}</section>
 <section class="pb-status-list"><h2>Openstaande technische problemen</h2>${issues.length?'<ul>'+issues.map(c=>'<li>'+esc(labels[c.component])+': '+esc(c.checked_at&&stale(c)?'Controle verouderd':c.detail)+'</li>').join('')+'</ul>':'<p>Geen afwijkingen in de beschikbare controles.</p>'}</section>
 ${renderSchema(data.schema,{canMigrate:canReview,environment:data.environment})}
 <section class="pb-status-list"><h2>Centraal technisch foutenlogboek</h2><p>Laatste 50 gebeurtenissen${data.issueSummary?' · '+esc(data.issueSummary.historicalEvents)+' totaal':''}. Historische gebeurtenissen zijn geen bewijs van een actuele storing. Alleen vaste foutcodes en referenties; geen persoonsgegevens of toegangscodes.</p>${data.errors.length?'<ul>'+data.errors.map(e=>'<li>'+esc(date(e.last_seen))+' · '+esc(e.source)+' · '+esc(e.code)+' · referentie '+esc(e.id)+' · <strong>'+esc(e.resolved_at?'Beoordeeld':e.source==='monitor'?'Monitorhistorie · niet beoordeeld':data.generatedAt-Number(e.last_seen)<86400000?'Recente melding · niet beoordeeld':'Historisch · niet beoordeeld')+'</strong>'+(canReview&&!e.resolved_at?'<form method="POST" action="/system-status/review" style="display:inline-block;margin-left:8px"><input type="hidden" name="id" value="'+esc(e.id)+'"><button class="btn secondary small" type="submit">Markeren als beoordeeld</button></form>':'')+'</li>').join('')+'</ul>':'<p>Nog geen technische fouten geregistreerd.</p>'}</section>
 <p><a href="https://github.com/emiellotharverhagen-cpu/b-planning/actions" target="_blank" rel="noopener">GitHub Actions openen</a> · <a href="/backups">Herstelpunten bekijken</a></p>`;
}


// Databaseschema en migraties (P7.23 C). Toont alleen namen van tabellen/kolommen, nooit inhoud.
export function renderSchema(x,{canMigrate=false,environment='production'}={}){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 if(!x)return '';
 if(x.error)return `<section class="pb-status-list" id="schema"><h2>Databaseschema en migraties</h2><p><span class="pb-status-pill unknown">Niet gemeten</span> Schemacontrole mislukt: ${esc(x.error)}</p></section>`;
 const ok=!x.missingColumns.length&&!x.migrationErrors.length;
 const list=(title,items)=>items.length?`<details><summary>${esc(title)} (${items.length})</summary><p>${items.map(esc).join(', ')}</p></details>`:'';
 const applied=x.applied.map(a=>`<li><code>${esc(a.id)}</code> ${esc(a.name)} · ${esc(new Date(Number(a.applied_at)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam'}))} · ${esc(a.actor)}</li>`).join('');
 const pending=x.pending.map(m=>`<li><code>${esc(m.id)}</code> ${esc(m.name)}${m.backupFirst?' · eerst herstelpunt':''}${m.reversible?'':' · niet omkeerbaar'}</li>`).join('');
 const button=canMigrate&&x.pending.length&&!x.migrationErrors.length?`<form method="POST" action="/system-status/migrate" onsubmit="return confirm('${x.pending.length} openstaande migratie(s) uitvoeren op ${environment==='staging'?'staging':'PRODUCTIE'}? Iedere migratie is atomair; waar nodig wordt eerst een herstelpunt gemaakt.')"><button class="btn" type="submit">Openstaande migraties uitvoeren</button></form>`:'';
 return `<section class="pb-status-list" id="schema"><h2>Databaseschema en migraties</h2>
 <p><span class="pb-status-pill ${ok?'ok':'error'}">${ok?'Schema in orde':'Afwijking'}</span> ${esc(x.present)} van ${esc(x.expected)} verwachte tabellen aanwezig. Tabellen die bij het eerste gebruik van een functie ontstaan, gelden niet als fout. Beschrijving per tabel: docs/DATABASE.md.</p>
 ${x.missingColumns.length?`<p><strong>Ontbrekende kolommen:</strong> ${x.missingColumns.map(esc).join(', ')}. Deze horen automatisch te worden toegevoegd; open de betreffende functie of voer de controles opnieuw uit en meld het als het blijft.</p>`:''}
 ${x.migrationErrors.length?`<p><strong>Migraties geblokkeerd:</strong> ${x.migrationErrors.map(esc).join(' ')}</p>`:''}
 ${list('Nog niet aangemaakte tabellen',x.notCreated)}${list('Ontbrekende indexen',x.missingIndexes)}${list('Onbekende tabellen (niet in de broncode)',x.unknownTables)}
 <h3>Uitgevoerde migraties</h3>${applied?'<ul>'+applied+'</ul>':'<p>Nog geen genummerde migraties uitgevoerd.</p>'}
 <h3>Openstaande migraties</h3>${pending?'<ul>'+pending+'</ul>':'<p>Geen.</p>'}${button}
 <p class="muted">Op staging worden openstaande migraties automatisch uitgevoerd bij de nachtelijke taak. Op productie alleen na een bewuste actie van de hoofdbeheerder.</p></section>`;
}
