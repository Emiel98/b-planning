// Centraal beheerdersdashboard (P7.22).
// Hergebruikt bestaande gegevens (systeemcontroles, foutenlogboek, accounts, herstelpunten,
// beveiligingsincidenten). Eén gebundelde D1-batch per opvraag, geen externe API-aanvragen en
// geen tokens. GitHub en Cloudflare worden als directe links getoond, omdat er geen veilige
// alleen-lezen token aan de serverzijde is ingesteld. Onbekend wordt nooit als "in orde" getoond.

export const DASHBOARD_RIGHTS=[['beheer.dashboard','Beheerdersdashboard bekijken',[]]];
export const SECTIONS=[
 ['status','Applicatiestatus'],['alerts','Centraal waarschuwingenoverzicht'],['accounts','Accounts en beveiliging'],
 ['storage','Database en opslag'],['operations','Operationele controle'],['external','GitHub en Cloudflare'],
 ['maintenance','Onderhoud'],['tests','Testcentrum'],['actions','Snelle beheeracties'],
];
const DEFAULT_LAYOUT={order:SECTIONS.map(s=>s[0]),hidden:[],collapsed:[]};
const REPO='https://github.com/emiellotharverhagen-cpu/b-planning';

export async function dashboardSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS pb_admin_alert_state(id TEXT PRIMARY KEY,status TEXT NOT NULL,updated INTEGER NOT NULL,actor TEXT NOT NULL)').run();
}

export function normalizeLayout(raw){
 const ids=SECTIONS.map(s=>s[0]);let v={};try{v=typeof raw==='string'?JSON.parse(raw):raw||{};}catch{}
 const order=[...new Set((Array.isArray(v.order)?v.order:[]).filter(x=>ids.includes(x)))];for(const id of ids)if(!order.includes(id))order.push(id);
 const pick=a=>[...new Set((Array.isArray(a)?a:[]).filter(x=>ids.includes(x)))];
 // Kritieke waarschuwingen en de status kunnen nooit verborgen worden.
 return {order,hidden:pick(v.hidden).filter(x=>!['alerts','status'].includes(x)),collapsed:pick(v.collapsed).filter(x=>x!=='alerts')};
}
export const layoutKey=identity=>'admin-dashboard:'+(identity?.userId||'owner');

// Een tabel die nog niet bestaat betekent: er is nog nooit zo'n registratie geweest (telling 0).
// Iedere andere fout geeft null, wat als "Onbekend" wordt getoond.
const ZERO={n:0,total:0,active:0,blocked:0,pending:0,open:0,expired:0,soon:0,ips:0,attempts:0};
const safe=async(db,sql,binds=[])=>{try{const st=db.prepare(sql);return (await (binds.length?st.bind(...binds):st).all()).results||[];}catch(e){if(/no such table/i.test(String(e?.message))&&/COUNT\(\*\)/.test(sql))return [ZERO];if(/no such table/i.test(String(e?.message)))return [];console.warn('admin-dashboard query',String(e?.message).slice(0,120));return null;}};

export async function collectDashboard(env,{systemStatus,checkStaleAfter,identity,processIssues,external=null}={}){
 const db=env.DB,now=Date.now(),day=86400000,today=new Date(now).toISOString().slice(0,10),week=new Date(now+7*day).toISOString().slice(0,10);
 await dashboardSchema(db);
 const status=await systemStatus(env);
 const q=(sql,b)=>safe(db,sql,b);
 const [accounts,devices,sessions,devCodes,temp,exceptions,rightsRecent,incidents,authFail,backups,reports,alertState,layout,sizeProbe,changes,process]=await Promise.all([
  q('SELECT COUNT(*) AS total,TOTAL(CASE WHEN active=1 THEN 1 ELSE 0 END) AS active,TOTAL(CASE WHEN active=0 THEN 1 ELSE 0 END) AS blocked,TOTAL(CASE WHEN active=1 AND activation_hash IS NOT NULL THEN 1 ELSE 0 END) AS pending FROM user_accounts'),
  q('SELECT COUNT(*) AS n FROM pb_devices WHERE revoked_at IS NULL'),
  q('SELECT COUNT(*) AS n FROM active_sessions WHERE expires>?',[now]),
  q('SELECT COUNT(*) AS open,TOTAL(CASE WHEN expires_at<=? THEN 1 ELSE 0 END) AS expired FROM pb_device_codes',[now]),
  q('SELECT COUNT(*) AS active,TOTAL(CASE WHEN end_date<=? THEN 1 ELSE 0 END) AS soon FROM pb_temporary_functions WHERE revoked IS NULL AND end_date>=?',[week,today]),
  q('SELECT COUNT(*) AS n,TOTAL(CASE WHEN expires IS NOT NULL AND expires<=? THEN 1 ELSE 0 END) AS soon FROM pb_right_exceptions WHERE expires IS NULL OR expires>?',[now+7*day,now]),
  q('SELECT ts,action,permission,target_name FROM pb_right_history ORDER BY id DESC LIMIT 5'),
  q('SELECT id,kind,first_seen,last_seen,count FROM pb_security_incidents WHERE resolved_at IS NULL ORDER BY last_seen DESC LIMIT 20'),
  q('SELECT COUNT(*) AS ips,COALESCE(SUM(count),0) AS attempts FROM auth_attempts WHERE since>?',[now-day]),
  q("SELECT COUNT(*) AS n,MAX(CASE WHEN origin='Automatisch' THEN ts END) AS auto,MAX(CASE WHEN origin='Handmatig' THEN ts END) AS manual,MAX(ts) AS last FROM pb_backups"),
  q("SELECT kind,period,status,detail,updated FROM pb_report_jobs WHERE status NOT IN ('sent','ok','done','skipped') ORDER BY updated DESC LIMIT 10"),
  q('SELECT id,status,updated,actor FROM pb_admin_alert_state'),
  q('SELECT value FROM pb_ui_preferences WHERE key=?',[layoutKey(identity)]),
  db.prepare('SELECT 1').run().then(r=>r.meta?.size_after??null).catch(()=>null),
  q("SELECT ts,actor,verb,target FROM pb_change_log ORDER BY id DESC LIMIT 5"),
  processIssues?processIssues().catch(()=>null):null,
 ]);
 const n=v=>v==null?null:Number(v);
 const states=new Map((alertState||[]).map(a=>[a.id,a]));
 // Centraal waarschuwingenoverzicht: bestaande bronnen, ontdubbeld op vaste sleutel.
 const alerts=[];
 const push=a=>{const st=states.get(a.id);alerts.push({...a,state:a.resolved?'Opgelost':st?.status||'Nieuw',stateBy:st?.actor||null});};
 const labels={database:'Database',integrity:'Database-integriteit',r2:'R2-back-upopslag',backup:'Back-up',mail:'E-mail',push:'Pushmeldingen',public:'Publieke website',cron:'Achtergrondtaken'};
 for(const c of status.checks||[]){
  const stale=!c.checked_at||now-c.checked_at>checkStaleAfter(c.component);
  if(c.status==='error'||c.status==='warning')push({id:'check:'+c.component,severity:c.status==='error'?'Kritiek':'Waarschuwing',subject:(labels[c.component]||c.component)+': '+(c.status==='error'?'controle mislukt':'afwijking'),part:labels[c.component]||c.component,cause:c.detail||null,first:c.checked_at,last:c.checked_at,count:1,impact:'Mogelijk verminderde werking van '+(labels[c.component]||c.component)+'.',action:'Open Systeemstatus en voer de controles opnieuw uit.',href:'/system-status'});
  else if(stale)push({id:'stale:'+c.component,severity:'Informatie',subject:(labels[c.component]||c.component)+': controle verouderd',part:labels[c.component]||c.component,cause:'Laatste meting '+new Date(c.checked_at).toISOString(),first:c.checked_at,last:c.checked_at,count:1,impact:'De status is niet actueel bekend.',action:'Voer de systeemcontroles uit.',href:'/system-status'});
 }
 for(const e of status.errors||[])if(!e.resolved_at&&e.source!=='monitor'&&now-e.last_seen<=7*day)push({id:'err:'+e.id,severity:'Waarschuwing',subject:'Technische fout '+e.code,part:e.source,cause:'Foutcode '+e.code+' (referentie '+e.id+')',first:e.first_seen,last:e.last_seen,count:e.occurrences||1,impact:'Een handeling is mogelijk mislukt.',action:'Beoordeel de melding in Systeemstatus.',href:'/system-status'});
 for(const i of incidents||[])push({id:'sec:'+i.id,severity:'Kritiek',subject:'Beveiligingsincident: '+i.kind,part:'Beveiliging',cause:null,first:i.first_seen,last:i.last_seen,count:i.count,impact:'Mogelijke ongeautoriseerde toegang of misbruik.',action:'Open Beveiligingscentrum → Incidenten.',href:'/security?section=incidents'});
 for(const r of reports||[])push({id:'rep:'+r.kind+':'+r.period,severity:'Waarschuwing',subject:'Rapportage niet verzonden ('+r.kind+', '+r.period+')',part:'E-mailrapportages',cause:r.status,first:r.updated,last:r.updated,count:1,impact:'Ontvangers missen een rapportage.',action:'Open Automatische rapportages.',href:'/report-mail'});
 if(backups&&backups[0]&&(!backups[0].last||now-backups[0].last>36*3600000))push({id:'backup:old',severity:'Kritiek',subject:'Geen recent herstelpunt',part:'Back-up en herstel',cause:backups[0].last?'Laatste herstelpunt '+new Date(backups[0].last).toISOString():'Er is nog geen herstelpunt',first:backups[0].last,last:now,count:1,impact:'Bij gegevensverlies is herstel niet actueel.',action:'Maak een handmatig herstelpunt en controleer de nachtelijke taak.',href:'/backups'});
 for(const msg of process||[])push({id:'proc:'+msg,severity:'Informatie',subject:'Procesbeheer: '+msg,part:'Procesbeheer',cause:null,first:null,last:null,count:1,impact:'Berekeningen voor deze stap zijn onvolledig.',action:'Vul de ontbrekende gegevens aan in Procesbeheer.',href:'/?view=procesbeheer'});
 const gh=external?.github;
 if(gh?.configured&&gh.failedRuns?.length)push({id:'gh:runs',severity:'Waarschuwing',subject:gh.failedRuns.length+' mislukte GitHub-workflow(s) in 7 dagen',part:'GitHub Actions',cause:gh.failedRuns.map(r=>r.name+' ('+r.branch+')').join(', '),first:Date.parse(gh.failedRuns.at(-1).date),last:Date.parse(gh.failedRuns[0].date),count:gh.failedRuns.length,impact:'Een wijziging is mogelijk niet getest of niet gepubliceerd.',action:'Open GitHub Actions.',href:gh.failedRuns[0].url});
 if(gh?.dependabotAlerts?.critical||gh?.dependabotAlerts?.high)push({id:'gh:alerts',severity:gh.dependabotAlerts.critical?'Kritiek':'Waarschuwing',subject:'Beveiligingsmeldingen afhankelijkheden: '+gh.dependabotAlerts.critical+' kritiek, '+gh.dependabotAlerts.high+' hoog',part:'Afhankelijkheden',cause:null,first:null,last:null,count:gh.dependabotAlerts.open,impact:'Een bekende kwetsbaarheid in een gebruikte bibliotheek.',action:'Open de Dependabot-meldingen.',href:''+REPO+'/security/dependabot'});
 const order={Kritiek:0,Waarschuwing:1,Informatie:2};alerts.sort((a,b)=>order[a.severity]-order[b.severity]||(b.last||0)-(a.last||0));
 const a0=accounts?.[0]||{},b0=backups?.[0]||{};
 return {now,environment:status.environment,version:status.version,status,issueSummary:status.issueSummary,
  accounts:accounts?{total:n(a0.total),active:n(a0.active),blocked:n(a0.blocked),pendingActivation:n(a0.pending)}:null,
  devices:devices?n(devices[0]?.n):null,sessions:sessions?n(sessions[0]?.n):null,deviceCodes:devCodes?{open:n(devCodes[0]?.open)-n(devCodes[0]?.expired||0),expired:n(devCodes[0]?.expired||0)}:null,
  temporary:temp?{active:n(temp[0]?.active),soon:n(temp[0]?.soon||0)}:null,exceptions:exceptions?{active:n(exceptions[0]?.n),soon:n(exceptions[0]?.soon||0)}:null,
  rightsRecent:rightsRecent||[],authFail:authFail?{ips:n(authFail[0]?.ips),attempts:n(authFail[0]?.attempts)}:null,
  backups:backups?{count:n(b0.n),auto:b0.auto??null,manual:b0.manual??null,last:b0.last??null}:null,dbSize:sizeProbe,changes:changes||[],
  alerts,layout:normalizeLayout(layout?.[0]?.value),processIssueCount:process?process.length:null,external};
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>t?new Date(Number(t)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'}):'Onbekend';
const num=v=>v==null?'<span class="pb-dash-unknown">Onbekend</span>':esc(Number(v).toLocaleString('nl-NL'));
const tile=(label,value,href,hint='')=>`<a class="pb-dash-tile" href="${esc(href)}"><span>${esc(label)}</span><strong>${value}</strong>${hint?`<small>${esc(hint)}</small>`:''}</a>`;
const mb=b=>b==null?'<span class="pb-dash-unknown">Onbekend</span>':(b/1048576).toLocaleString('nl-NL',{maximumFractionDigits:1})+' MB';

export const DASHBOARD_CSS=`<style>.pb-dash-sec{border:1px solid #dce7e2;border-radius:14px;margin:0 0 14px;background:#fff}.pb-dash-sec>summary{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 18px;cursor:pointer;font:700 17px Manrope,'DM Sans',sans-serif;list-style:none}.pb-dash-sec>summary::-webkit-details-marker{display:none}.pb-dash-sec>summary:after{content:'▾';color:#6b7e7c}.pb-dash-sec:not([open])>summary:after{content:'▸'}.pb-dash-body{padding:0 18px 18px}.pb-dash-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr));gap:10px}.pb-dash-tile{display:grid;gap:4px;padding:14px;border:1px solid #e1e9e5;border-radius:11px;text-decoration:none;color:inherit;background:#fbfdfc}.pb-dash-tile:hover,.pb-dash-tile:focus-visible{border-color:#16756b}.pb-dash-tile span{font-size:13px;color:#6b7e7c}.pb-dash-tile strong{font:700 22px Manrope,'DM Sans',sans-serif}.pb-dash-tile small{font-size:12px;color:#6b7e7c}.pb-dash-unknown{color:#805000;font-size:15px}.pb-dash-alert{border-left:4px solid #8aa;padding:10px 12px;margin:0 0 8px;background:#f8faf9;border-radius:8px}.pb-dash-alert[data-sev=Kritiek]{border-color:#b23b3b;background:#fdf1f0}.pb-dash-alert[data-sev=Waarschuwing]{border-color:#c98a12;background:#fffaee}.pb-dash-alert[data-sev=Informatie]{border-color:#4b7fa8}.pb-dash-alert h3{font-size:15px;margin:0 0 4px}.pb-dash-alert dl{display:grid;grid-template-columns:150px 1fr;gap:2px 10px;font-size:13px;margin:6px 0}.pb-dash-alert dt{color:#6b7e7c}.pb-dash-alert dd{margin:0;overflow-wrap:anywhere}.pb-dash-alert form{display:inline-flex;gap:6px;flex-wrap:wrap}.pb-dash-links{display:flex;flex-wrap:wrap;gap:8px}.pb-dash-links a{padding:9px 12px;border:1px solid #dce7e2;border-radius:9px;text-decoration:none;font-size:14px;color:#183b3e;background:#fff}.pb-dash-links a:hover{border-color:#16756b}.pb-dash-fresh{font-size:13px;color:#6b7e7c}.pb-dash-pill{display:inline-block;padding:3px 9px;border-radius:20px;font-size:12px;font-weight:700;background:#edf1f0}.pb-dash-pill.ok{background:#e2f2e7;color:#235d39}.pb-dash-pill.err{background:#fbe4e4;color:#9b2525}.pb-dash-pill.unk{background:#fff1d2;color:#805000}@media(max-width:600px){.pb-dash-alert dl{grid-template-columns:1fr}}</style>`;

export function renderDashboard(d,{can=()=>false,message=''}={}){
 const sum=d.issueSummary||{};
 const overall=sum.failed==null?['unk','Onbekend – nog geen actuele controles']:sum.failed>0?['err',sum.failed+' controle(s) mislukt']:sum.uncertain>0?['unk',sum.uncertain+' controle(s) niet actueel']:['ok','Alle actuele controles geslaagd'];
 const crit=d.alerts.filter(a=>a.severity==='Kritiek'&&a.state!=='Opgelost').length;
 const sections={
  status:()=>`<p><span class="pb-dash-pill ${overall[0]}">${esc(overall[1])}</span></p><div class="pb-dash-tiles">${tile('Omgeving',esc(d.environment),'/system-status',d.environment==='staging'?'Testomgeving, gescheiden van productie':'Productie')}${tile('Versie',esc(d.version),'/?view=versiegeschiedenis')}${tile('Openstaande problemen',num((sum.failed||0)+(sum.uncertain||0)),'/system-status','mislukte + niet-actuele controles')}${tile('Niet-beoordeelde fouten (24 u)',num(sum.recentUnreviewed),'/system-status')}</div><p class="pb-dash-fresh">Laatste controlestatus: per controle in Systeemstatus. Dit overzicht is opgehaald op ${esc(when(d.now))}; het toont de laatst bekende controles, geen live meting. Laatste deployment: zie Cloudflare (geen alleen-lezen koppeling ingesteld).</p>`,
  alerts:()=>d.alerts.length?d.alerts.slice(0,40).map(a=>`<article class="pb-dash-alert" data-sev="${esc(a.severity)}"><h3>${esc(a.severity)} · ${esc(a.subject)} <span class="pb-dash-pill">${esc(a.state)}</span></h3><dl><dt>Onderdeel</dt><dd>${esc(a.part)}</dd>${a.cause?`<dt>Oorzaak</dt><dd>${esc(a.cause)}</dd>`:''}<dt>Eerste / laatste</dt><dd>${esc(when(a.first))} / ${esc(when(a.last))}</dd><dt>Herhalingen</dt><dd>${esc(a.count)}</dd><dt>Mogelijke gevolgen</dt><dd>${esc(a.impact)}</dd><dt>Aanbevolen actie</dt><dd><a href="${esc(a.href)}">${esc(a.action)}</a></dd></dl>${can('owner')&&!a.id.startsWith('proc:')?`<form method="POST" action="/admin-dashboard/alert"><input type="hidden" name="id" value="${esc(a.id)}">${['Nieuw','In behandeling','Opgelost'].filter(s=>s!==a.state).map(s=>`<button class="btn secondary small" name="status" value="${esc(s)}">${esc(s)}</button>`).join('')}</form>`:''}</article>`).join(''):'<p>Geen openstaande waarschuwingen in de gekoppelde bronnen. Controles die nog niet zijn uitgevoerd staan bij Applicatiestatus als onbekend.</p>',
  accounts:()=>`<div class="pb-dash-tiles">${tile('Actieve accounts',num(d.accounts?.active),'/accounts')}${tile('Geblokkeerde accounts',num(d.accounts?.blocked),'/accounts')}${tile('Openstaande activaties',num(d.accounts?.pendingActivation),'/accounts','alleen aantallen')}${tile('Gekoppelde apparaten',num(d.devices),'/security?section=devices')}${tile('Actieve sessies',num(d.sessions),'/security?section=sessions')}${tile('Open apparaatcodes',num(d.deviceCodes?.open),'/security?section=codes','codes zelf worden nooit getoond')}${tile('Tijdelijke functies',num(d.temporary?.active),'/accounts',d.temporary?.soon?d.temporary.soon+' verlopen binnen 7 dagen':'')}${tile('Persoonlijke uitzonderingen',num(d.exceptions?.active),'/roles',d.exceptions?.soon?d.exceptions.soon+' verlopen binnen 7 dagen':'')}${tile('Mislukte inlogpogingen (24 u)',num(d.authFail?.attempts),'/security?section=log',d.authFail?d.authFail.ips+' bronnen':'')}</div>${d.rightsRecent.length?`<h3 style="margin-top:14px">Recente wijzigingen in rechten</h3><ul>${d.rightsRecent.map(r=>`<li>${esc(when(r.ts))} · ${esc(r.action)} ${esc(r.permission||'')}${r.target_name?' · '+esc(r.target_name):''}</li>`).join('')}</ul>`:''}`,
  storage:()=>`<div class="pb-dash-tiles">${tile('D1-databaseomvang',mb(d.dbSize),'/system-status','gemeten bij deze opvraag')}${tile('Herstelpunten',num(d.backups?.count),'/backups')}${tile('Laatste automatische back-up',esc(when(d.backups?.auto)),'/backups')}${tile('Laatste handmatige back-up',esc(when(d.backups?.manual)),'/backups')}</div><p class="pb-dash-fresh">D1- en R2-verbruik (gelezen/geschreven rijen, opslag) zijn alleen in Cloudflare zichtbaar; percentages worden niet getoond omdat de limieten van het abonnement niet aan de app bekend zijn. Laatste herstelproef: zie docs/BEDRIJFSHERSTEL.md.</p>`,
  operations:()=>`<div class="pb-dash-tiles">${tile('Onvolledige procesconfiguratie',num(d.processIssueCount),'/?view=procesbeheer')}${tile('Niet-verzonden rapportages',num(d.alerts.filter(a=>a.id.startsWith('rep:')).length),'/report-mail')}</div>${d.changes.length?`<h3 style="margin-top:14px">Laatste wijzigingen</h3><ul>${d.changes.map(c=>`<li>${esc(when(c.ts))} · ${esc(c.actor)} · ${esc(c.verb)} ${esc(c.target)}</li>`).join('')}</ul><p><a href="/changes">Volledig wijzigingslogboek</a></p>`:''}<p class="pb-dash-fresh">Openstaande en niet-afgesloten diensten staan in Planning → Controle.</p>`,
  external:()=>externalSection(d.external,can),
  maintenance:()=>`<p>Automatische controles: systeemcontroles (elke 5 min, zware controles elke 6 uur), nachtelijk herstelpunt 02:00 UTC, Dependabot (wekelijks/maandelijks, PR's naar staging), CI bij iedere PR. Het onderhoudsplan staat in docs/ONDERHOUD.md.</p><div class="pb-dash-links"><a href="/system-status">Systeemstatus</a><a href="/app-settings?cat=onderhoud">Onderhoudsinstellingen</a><a href="${REPO}/pulls?q=is%3Apr+is%3Aopen+label%3Aafhankelijkheden" target="_blank" rel="noopener">Openstaande updates</a></div>`,
  tests:()=>d.environment==='staging'?`<p>Het Testcentrum is nog niet beschikbaar. Er worden geen testresultaten getoond die niet werkelijk zijn uitgevoerd. De openstaande praktijktesten staan in docs/PRAKTIJKTESTEN.md.</p>`:'<p>Het Testcentrum bestaat alleen op staging.</p>',
  actions:()=>`<div class="pb-dash-links"><a href="/app-settings">Applicatie-instellingen</a><a href="/accounts">Medewerkersaccounts</a><a href="/roles">Rollen &amp; rechten</a><a href="/security?section=devices">Gekoppelde apparaten</a><a href="/system-status">Systeemstatus</a><a href="/backups">Herstelpunten</a><a href="/changes">Wijzigingslogboek</a><a href="/report-mail">Automatische rapportages</a><a href="/?view=documentencentrum">Documentencentrum</a><a href="/?view=versiegeschiedenis">Versiegeschiedenis</a></div><p class="pb-dash-fresh">Handmatig herstelpunt maken en systeemcontroles uitvoeren gebeurt op de schermen Herstelpunten en Systeemstatus, met hun eigen bevestiging.</p>`,
 };
 const sec=id=>{const title=SECTIONS.find(s=>s[0]===id)[1];return `<details class="pb-dash-sec" id="dash-${id}" ${d.layout.collapsed.includes(id)&&!(id==='alerts'&&crit)?'':'open'}><summary>${esc(title)}${id==='alerts'?` <span class="pb-dash-pill ${crit?'err':d.alerts.length?'unk':'ok'}">${crit?crit+' kritiek':d.alerts.length+' open'}</span>`:''}</summary><div class="pb-dash-body">${sections[id]()}</div></details>`;};
 const visible=d.layout.order.filter(id=>!d.layout.hidden.includes(id));
 // Kritieke waarschuwingen staan altijd bovenaan, ongeacht de persoonlijke indeling.
 const ordered=crit?['alerts',...visible.filter(x=>x!=='alerts')]:visible;
 const layoutForm=`<details class="pb-dash-sec"><summary>Indeling aanpassen</summary><div class="pb-dash-body"><form method="POST" action="/admin-dashboard/layout"><p class="pb-dash-fresh">Volgorde (1 = bovenaan), tonen en ingeklapt. Applicatiestatus en waarschuwingen kunnen niet verborgen worden; kritieke waarschuwingen komen altijd bovenaan.</p><table class="pb-set-hist"><thead><tr><th>Onderdeel</th><th>Volgorde</th><th>Tonen</th><th>Ingeklapt</th></tr></thead><tbody>${d.layout.order.map((id,i)=>`<tr><td>${esc(SECTIONS.find(s=>s[0]===id)[1])}</td><td><input type="hidden" name="cur:${id}" value="${i+1}"><input type="number" name="pos:${id}" value="${i+1}" min="1" max="${SECTIONS.length}" style="width:70px" aria-label="Volgorde ${esc(SECTIONS.find(s=>s[0]===id)[1])}"></td><td><input type="checkbox" aria-label="Tonen" name="show:${id}" value="1" ${d.layout.hidden.includes(id)?'':'checked'} ${['alerts','status'].includes(id)?'disabled checked':''}></td><td><input type="checkbox" name="fold:${id}" value="1" ${d.layout.collapsed.includes(id)?'checked':''} ${id==='alerts'?'disabled':''}></td></tr>`).join('')}</tbody></table><div class="pb-dash-links" style="margin-top:10px"><button class="btn" type="submit">Indeling opslaan</button><button class="btn secondary" type="submit" name="reset" value="1">Standaardindeling herstellen</button></div></form></div></details>`;
 return DASHBOARD_CSS+`<p>Centraal overzicht van de operationele, administratieve en technische toestand. Gegevens opgehaald op <strong>${esc(when(d.now))}</strong> in één gebundelde opvraag. Onbekende waarden worden als onbekend getoond, nooit als in orde.</p>${message?`<p class="pb-dash-alert" data-sev="Informatie" role="status">${esc(message)}</p>`:''}`+ordered.map(sec).join('')+layoutForm;
}

const ago=t=>t?esc(when(t)):'Onbekend';
const n0=v=>v==null?'<span class="pb-dash-unknown">Onbekend</span>':esc(Number(v).toLocaleString('nl-NL'));
function externalSection(x,can){
 const gh=x?.github,cf=x?.cloudflare;
 const links=`<div class="pb-dash-links"><a href="${REPO}/commits/staging" target="_blank" rel="noopener">Stagingcommits</a><a href="${REPO}/compare/main...staging" target="_blank" rel="noopener">Verschil staging ↔ main</a><a href="${REPO}/actions" target="_blank" rel="noopener">GitHub Actions</a><a href="${REPO}/pulls" target="_blank" rel="noopener">Pull requests</a><a href="https://dash.cloudflare.com/?to=/:account/workers-and-pages" target="_blank" rel="noopener">Cloudflare Workers</a><a href="https://dash.cloudflare.com/?to=/:account/workers/d1" target="_blank" rel="noopener">Cloudflare D1</a></div>`;
 const fresh=s=>s?.fetched?`<p class="pb-dash-fresh">Opgehaald ${ago(s.fetched)}${s.cached?' (uit cache, maximaal 10 minuten oud)':''}${s.error?' · '+esc(s.error):''}</p>`:'';
 const ghHtml=!gh?.configured?'<p><span class="pb-dash-pill unk">GitHub niet gekoppeld</span> Stel op staging het Worker-secret <code>GITHUB_STATUS_TOKEN</code> in met een fine-grained token, alleen-lezen, alleen voor deze repository (zie docs/BEHEERDERSDASHBOARD-EN-INSTELLINGEN.md).</p>':`<div class="pb-dash-tiles">${tile('Staging-commit',gh.staging?.sha?esc(gh.staging.sha):'<span class="pb-dash-unknown">Onbekend</span>',REPO+'/commits/staging',gh.staging?.date?when(Date.parse(gh.staging.date)):'')}${tile('Main-commit',gh.main?.sha?esc(gh.main.sha):'<span class="pb-dash-unknown">Onbekend</span>',REPO+'/commits/main',gh.main?.date?when(Date.parse(gh.main.date)):'')}${tile('Staging vóór op main',n0(gh.diff?.stagingAhead),REPO+'/compare/main...staging','commits nog niet in productie')}${tile('Open pull requests',n0(gh.openPulls?.length),REPO+'/pulls',gh.openPulls?gh.openPulls.filter(p=>p.dependabot).length+' van Dependabot':'')}${tile('Mislukte workflows (7 d)',n0(gh.failedRuns?.length),REPO+'/actions')}${tile('Dependabot-meldingen',gh.dependabotAlerts?n0(gh.dependabotAlerts.open):'<span class="pb-dash-unknown">Geen leesrecht</span>',REPO+'/security/dependabot')}</div>${gh.lastSuccessfulRun?`<p class="pb-dash-fresh">Laatste geslaagde run: ${esc(gh.lastSuccessfulRun.name)} op ${esc(gh.lastSuccessfulRun.branch)}, ${esc(when(Date.parse(gh.lastSuccessfulRun.date)))}.</p>`:''}${fresh(gh)}`;
 const env=(label,e)=>`${tile(label+': laatste deployment',e?.deployment?.date?esc(when(Date.parse(e.deployment.date))):'<span class="pb-dash-unknown">Onbekend</span>','https://dash.cloudflare.com/?to=/:account/workers-and-pages',e?.deployment?.version?'versie '+e.deployment.version.slice(0,8):'')}${tile(label+': D1-omvang',e?.database?.sizeBytes!=null?mb(e.database.sizeBytes):'<span class="pb-dash-unknown">Onbekend</span>','https://dash.cloudflare.com/?to=/:account/workers/d1')}${tile(label+': D1 gelezen rijen (24 u)',n0(e?.usage?.rowsRead),'https://dash.cloudflare.com/?to=/:account/workers/d1')}${tile(label+': Worker-aanvragen (24 u)',n0(e?.usage?.requests),'https://dash.cloudflare.com/?to=/:account/workers-and-pages',e?.usage?n0(e.usage.errors)+' fouten':'')}`;
 const cfHtml=!cf?.configured?'<p><span class="pb-dash-pill unk">Cloudflare niet gekoppeld</span> Stel op staging het Worker-secret <code>CF_STATUS_TOKEN</code> in (alleen-lezen: Workers Scripts Read, D1 Read, Account Analytics Read).</p>':`<div class="pb-dash-tiles">${env('Staging',cf.staging)}${env('Productie',cf.production)}</div><p class="pb-dash-fresh">Verbruik: ${cf.period?esc(when(Date.parse(cf.period.from)))+' tot '+esc(when(Date.parse(cf.period.to))):'onbekende periode'}, alleen Ploeg B-resources (niet accountbreed). Percentages worden niet getoond omdat de abonnementslimieten niet via de API bekend zijn.${cf.usageError?' Verbruik niet beschikbaar: '+esc(cf.usageError):''}</p>${fresh(cf)}`;
 return `<h3>GitHub</h3>${ghHtml}<h3 style="margin-top:14px">Cloudflare</h3>${cfHtml}${(gh?.configured||cf?.configured)&&can('owner')?'<form method="POST" action="/admin-dashboard/refresh-external" style="margin-top:10px"><button class="btn secondary small" type="submit">Nu vernieuwen</button></form>':''}<p class="pb-dash-fresh">Alleen-lezen: het dashboard kan niets wijzigen in GitHub of Cloudflare. Tokens staan alleen als Worker-secret aan de serverzijde.</p>${links}`;
}

export function layoutFromForm(form){
 // Bij gelijke positie gaat het verplaatste onderdeel voor (pos wijkt af van de huidige plek 'cur').
 const order=SECTIONS.map((s,i)=>{const p=Number(form.get('pos:'+s[0]))||i+1,cur=Number(form.get('cur:'+s[0]))||i+1;return [s[0],p,p===cur?1:0,cur];}).sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[3]-b[3]).map(x=>x[0]);
 return normalizeLayout({order,hidden:SECTIONS.map(s=>s[0]).filter(id=>!form.get('show:'+id)),collapsed:SECTIONS.map(s=>s[0]).filter(id=>form.get('fold:'+id))});
}
export const ALERT_STATES=['Nieuw','In behandeling','Opgelost'];
export {DEFAULT_LAYOUT};
