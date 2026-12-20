// Persoonlijke beheerpagina per account (P7.11 H): rol, status, effectieve bevoegdheden mét reden,
// persoonlijke uitzonderingen, tijdelijke functies, sessies en gekoppelde apparaten op één plek.
// Alleen voor de hoofdbeheerder (de route controleert dat). Toont nooit pincodes, codes, tokens of sessiesleutels.
// De uitleg volgt exact dezelfde volgorde als pbCurrentRights in worker.js: rol (of volledige vervanging)
// → geselecteerde tijdelijke bevoegdheden → persoonlijke uitzonderingen. tests/account-detail.test.mjs bewaakt dat.

const MODE_LABEL={planning:'Alleen planningsfunctie',selected:'Geselecteerde bevoegdheden',full:'Volledige functievervanging'};

// Bepaalt per bevoegdheid of die geldt en waarom. Pure functie: alle gegevens worden meegegeven.
export function explainRights({rights,role,roleRights,temporary,temporaryRoleRights,exceptions,now=Date.now(),roleLabel=r=>r}){
 const baseRole=temporary?.mode==='full'?temporary.role:role;
 const base=temporary?.mode==='full'?temporaryRoleRights:roleRights;
 let chosen=[];if(temporary?.mode==='selected'){try{chosen=JSON.parse(temporary.permissions||'[]');}catch{chosen=[];}if(!Array.isArray(chosen))chosen=[];}
 const active=(exceptions||[]).filter(e=>e.expires==null||Number(e.expires)>now);
 return rights.map(([key,label])=>{
  let allowed=base.has(key),source=allowed?'role':'none';
  let reason=allowed?(temporary?.mode==='full'?'Via tijdelijke functie '+roleLabel(baseRole)+' (volledige vervanging)':'Standaard voor de rol '+roleLabel(baseRole)):'Niet in de rol '+roleLabel(baseRole);
  if(temporary?.mode==='selected'&&chosen.includes(key)&&temporaryRoleRights.has(key)&&!allowed){allowed=true;source='temporary';reason='Via tijdelijke functie '+roleLabel(temporary.role)+' (geselecteerde bevoegdheid)';}
  const ex=active.find(e=>e.permission===key);
  if(ex){const until=ex.expires?' tot '+new Date(Number(ex.expires)).toISOString().slice(0,10):'';
   if(Number(ex.enabled)===1){allowed=true;source='exception';reason='Persoonlijke uitzondering: toegekend'+until;}
   else if(Number(ex.enabled)===0){allowed=false;source='revoked';reason='Persoonlijke uitzondering: ingetrokken'+until;}}
  return {key,label,allowed,source,reason};
 });
}

const fmtTime=ts=>ts?new Date(Number(ts)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';

export const ACCOUNT_DETAIL_CSS='.pb-acc-head{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin:0 0 14px}.pb-acc-head h2{margin:0;font-size:22px}.pb-acc-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:10px;margin:0 0 18px}.pb-acc-facts div{border:1px solid #dce7e2;border-radius:12px;padding:10px 12px}.pb-acc-facts small{display:block;color:#566966;font-size:12px}.pb-acc-facts strong{font-size:15px}.pb-acc-section{margin:18px 0}.pb-acc-section h3{font-size:16px;margin:0 0 8px}.pb-acc-rights details{border:1px solid #dce7e2;border-radius:12px;margin:8px 0;padding:0 12px}.pb-acc-rights summary{padding:10px 0;font-weight:650;cursor:pointer;min-height:24px}.pb-acc-rights ul{list-style:none;margin:0;padding:0 0 8px}.pb-acc-rights li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;padding:8px 0;border-top:1px solid #edf2ef}.pb-acc-rights li small{grid-column:1/-1;color:#566966}.pb-acc-state{font-weight:650;white-space:nowrap}.pb-acc-state.on{color:#235d39}.pb-acc-state.off{color:#6b7a77}.pb-acc-state.ex{color:#8a5a14}.pb-acc-filter{display:flex!important;flex-wrap:wrap;gap:10px;align-items:end!important;margin:6px 0 10px!important}.pb-acc-filter label{display:grid!important;gap:4px;font-size:13px;margin:0!important;flex:1 1 200px;max-width:320px}.pb-acc-filter input,.pb-acc-filter select{min-height:40px;width:100%;margin:0!important}.pb-acc-filter button{min-height:40px}.pb-acc-badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:650;background:#e9f4ee;color:#235d39}.pb-acc-badge.off{background:#f3efe9;color:#6b4f2a}.pb-acc-badge.pending{background:#fff6df;color:#7a5208}.pb-acc-list{list-style:none;margin:0;padding:0}.pb-acc-list li{padding:7px 0;border-top:1px solid #edf2ef}';

// Bouwt de HTML voor één account. deps levert de bestaande hulpmiddelen uit worker.js.
export async function accountDetail(db,userId,query,deps){
 const {rights,groups,roleRights,temporaryActive,initTemporary,normalizeRole,roleLabel,esc}=deps;
 const u=await db.prepare('SELECT id,name,role,active,person_id,last_login_at,CASE WHEN pin_hash IS NOT NULL AND pin_salt IS NOT NULL AND pin_lookup IS NOT NULL THEN 1 ELSE 0 END AS pin_ready,CASE WHEN activation_hash IS NOT NULL THEN 1 ELSE 0 END AS has_activation FROM user_accounts WHERE id=?').bind(userId).first();
 if(!u)return null;
 const role=normalizeRole(u.role),now=Date.now();
 await initTemporary(db);
 const temporary=await temporaryActive(db,u.id,now);
 const exceptions=(await db.prepare('SELECT permission,enabled,expires FROM pb_right_exceptions WHERE user_id=? ORDER BY permission').bind(u.id).all()).results;
 const explained=explainRights({rights,role,roleRights:await roleRights(db,role),temporary,temporaryRoleRights:temporary?await roleRights(db,temporary.role):new Set(),exceptions,now,roleLabel});
 const q=String(query.get('q')||'').trim().toLowerCase().slice(0,60),show=['alle','toegestaan','niet','uitzondering'].includes(query.get('toon'))?query.get('toon'):'alle';
 const match=r=>(!q||r.label.toLowerCase().includes(q)||r.key.includes(q))&&(show==='alle'||show==='toegestaan'&&r.allowed||show==='niet'&&!r.allowed||show==='uitzondering'&&['exception','revoked','temporary'].includes(r.source));
 const state=r=>r.source==='exception'||r.source==='revoked'||r.source==='temporary'?'ex':r.allowed?'on':'off';
 const sections=[...groups,['Overige bevoegdheden',null]].map(([title,prefixes])=>{
  const items=explained.filter(r=>prefixes?prefixes.some(p=>r.key.startsWith(p)):!groups.some(([,ps])=>ps.some(p=>r.key.startsWith(p)))).filter(match);
  if(!items.length)return '';
  const on=items.filter(r=>r.allowed).length;
  return '<details'+(q||show!=='alle'?' open':'')+'><summary>'+esc(title)+' · '+on+' van '+items.length+' toegestaan</summary><ul>'+items.map(r=>'<li><span>'+esc(r.label)+'</span><span class="pb-acc-state '+state(r)+'">'+(r.allowed?'Toegestaan':'Niet toegestaan')+'</span><small>'+esc(r.reason)+'</small></li>').join('')+'</ul></details>';
 }).join('');
 const total=explained.filter(r=>r.allowed).length,special=explained.filter(r=>['exception','revoked','temporary'].includes(r.source));
 const sessions=(await db.prepare('SELECT COUNT(*) AS n FROM session_users su JOIN active_sessions a ON a.nonce=su.nonce WHERE su.user_id=? AND a.expires>?').bind(u.id,now).first())?.n||0;
 let devices=[];try{devices=(await db.prepare('SELECT d.created_at,m.custom_name,m.device_name,m.device_type,m.os,m.browser,m.last_seen_at FROM pb_devices d LEFT JOIN pb_device_metadata m ON m.device_id=d.id WHERE d.user_id=? AND d.revoked_at IS NULL ORDER BY COALESCE(m.last_seen_at,d.created_at) DESC').bind(u.id).all()).results;}catch{devices=[];}
 const temps=(await db.prepare('SELECT role,mode,start_date,end_date,revoked FROM pb_temporary_functions WHERE user_id=? AND revoked IS NULL AND end_date>=? ORDER BY start_date').bind(u.id,new Date(now).toISOString().slice(0,10)).all()).results;
 const status=Number(u.pin_ready)===1?'Geactiveerd':Number(u.has_activation)===1?'Wacht op eerste activatie':'Pincode ontbreekt';
 const fact=(l,v)=>'<div><small>'+esc(l)+'</small><strong>'+esc(v)+'</strong></div>';
 const opts=[['alle','Alle bevoegdheden'],['toegestaan','Alleen toegestaan'],['niet','Alleen niet toegestaan'],['uitzondering','Alleen uitzonderingen en tijdelijke']];
 return '<style>'+ACCOUNT_DETAIL_CSS+'</style><p><a href="/accounts">← Alle accounts</a></p>'
  +'<div class="pb-acc-head"><h2>'+esc(u.name)+'</h2><span class="pb-acc-badge '+(Number(u.active)===1?'on':'off')+'">'+(Number(u.active)===1?'Actief':'Geblokkeerd')+'</span><span class="pb-acc-badge '+(Number(u.pin_ready)===1?'on':'pending')+'">'+esc(status)+'</span></div>'
  +'<div class="pb-acc-facts">'+fact('Rol',roleLabel(role))+fact('Tijdelijke functie nu',temporary?roleLabel(temporary.role)+' · '+(MODE_LABEL[temporary.mode]||temporary.mode):'Geen')+fact('Effectieve bevoegdheden',total+' van '+explained.length)+fact('Persoonlijke uitzonderingen',String(special.filter(r=>r.source!=='temporary').length))+fact('Actieve sessies',String(sessions))+fact('Gekoppelde apparaten',String(devices.length))+fact('Laatste aanmelding',fmtTime(u.last_login_at))+fact('Gekoppelde medewerker',u.person_id?'Ja':'Nee')+'</div>'
  +'<section class="pb-acc-section pb-acc-rights"><h3>Effectieve bevoegdheden en waarom</h3><p class="help">Volgorde: rechten van de rol (of een tijdelijke volledige functievervanging), aangevuld met geselecteerde tijdelijke bevoegdheden, daarna persoonlijke uitzonderingen. Wijzigen doe je in <a href="/roles">Rollen &amp; rechten</a> (rol of uitzondering) of bij <a href="/accounts">Medewerkersaccounts</a> (rol, tijdelijke functie).</p>'
  +'<form class="pb-acc-filter" method="get" action="/accounts/'+encodeURIComponent(u.id)+'"><label>Zoeken<input name="q" value="'+esc(q)+'" aria-label="Zoek een bevoegdheid"></label><label>Tonen<select name="toon" aria-label="Welke bevoegdheden tonen">'+opts.map(([v,l])=>'<option value="'+v+'"'+(v===show?' selected':'')+'>'+l+'</option>').join('')+'</select></label><button type="submit" class="btn secondary">Filteren</button></form>'
  +(sections||'<p class="help">Geen bevoegdheden gevonden voor dit filter.</p>')+'</section>'
  +'<section class="pb-acc-section"><h3>Tijdelijke functies (lopend en gepland)</h3>'+(temps.length?'<ul class="pb-acc-list">'+temps.map(t=>'<li>'+esc(roleLabel(t.role))+' · '+esc(MODE_LABEL[t.mode]||t.mode)+' · '+esc(t.start_date)+' t/m '+esc(t.end_date)+'</li>').join('')+'</ul>':'<p class="help">Geen.</p>')+'</section>'
  +'<section class="pb-acc-section"><h3>Gekoppelde apparaten</h3>'+(devices.length?'<ul class="pb-acc-list">'+devices.map(d=>'<li>'+esc(d.custom_name||d.device_name||[d.device_type,d.os,d.browser].filter(Boolean).join(' · ')||'Onbekend apparaat')+' · laatst gezien '+esc(fmtTime(d.last_seen_at||d.created_at))+'</li>').join('')+'</ul>':'<p class="help">Geen gekoppelde apparaten.</p>')+'<p class="help">Apparaten ontkoppelen en sessies beëindigen doe je in <a href="/security?section=devices">Gekoppelde apparaten</a> en <a href="/security?section=sessions">Sessies</a>.</p></section>';
}
