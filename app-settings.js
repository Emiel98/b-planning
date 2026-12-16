// Centraal instellingenbeheer (P7.16).
// Eén register van alle instellingen in Ploeg B Planning. Iedere instelling houdt één bron:
// het register leest die bron en verwijst voor contextgebonden onderdelen naar het bestaande
// scherm. Rechtstreeks wijzigen/herstellen/importeren gebeurt alleen voor instellingen
// waarvan de bron hier volledig en veilig beheerd kan worden (diensttijden, leidinggevende
// capaciteit, vergrendelingstijd). Geheimen, codes en tokens komen nooit in dit register.

export const SETTINGS_RIGHTS=[
 ['instellingen.centraal_bekijken','Centraal instellingenbeheer bekijken',[]],
 ['instellingen.centraal_wijzigen','Instellingen rechtstreeks wijzigen in het centrale instellingenbeheer',[]],
 ['instellingen.centraal_herstellen','Instellingen terugzetten naar de standaardwaarde',[]],
 ['instellingen.eerdere_herstellen','Instellingen terugzetten naar een eerdere waarde',[]],
 ['instellingen.geschiedenis','Wijzigingsgeschiedenis van instellingen bekijken',[]],
 ['instellingen.exporteren','Niet-vertrouwelijke instellingen exporteren',[]],
 ['instellingen.importeren','Instellingen importeren na voorbeeld en bevestiging',[]],
];

export const CATEGORIES=[
 ['algemeen','Algemene applicatie-instellingen','home'],
 ['diensttijden','Planning en diensttijden','clock'],
 ['ploegencyclus','Ploegencyclus','calendar'],
 ['registratie','Dienstregistratie','task'],
 ['intelligent','Intelligente personeelsplanning','people'],
 ['prognose','Personeelsprognose','chart'],
 ['leiding','Leidinggevende functies en vervanging','people'],
 ['bezetting','Bezettingsbeleid','people'],
 ['voorkeuren','Medewerkersvoorkeuren','people'],
 ['werkzaamheden','Werkzaamheden','task'],
 ['proces','Procesbeheer en productieplanning','task'],
 ['afwezigheid','Vakantie en afwezigheid','calendar'],
 ['checklists','Dienstchecklists','check'],
 ['meldingen','Meldingen','bell'],
 ['email','E-mailrapportages','mail'],
 ['push','Pushmeldingen','bell'],
 ['rapportage','Rapportages en afdrukinstellingen','chart'],
 ['vormgeving','Vormgeving','menu'],
 ['mobiel','Mobiele applicatie','menu'],
 ['apparaten','Apparaatbeheer','shield'],
 ['beveiliging','Beveiliging','shield'],
 ['backup','Back-up en herstel','shield'],
 ['controles','Systeemcontroles','chart'],
 ['sync','Synchronisatie','clock'],
 ['onderhoud','Onderhoud','task'],
 ['technisch','Geavanceerde technische instellingen','shield'],
];

export const SCOPES={algemeen:'Algemene applicatie-instelling',persoonlijk:'Persoonlijke gebruikersinstelling',apparaat:'Apparaatgebonden instelling',omgeving:'Omgevingsgebonden instelling',technisch:'Technische instelling (in code vastgelegd)',beveiliging:'Beveiligingsinstelling',context:'Contextgebonden (per record)'};

const TIME=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const shiftTime=(field,name,def,example)=>({id:'dienst.'+field,cat:'diensttijden',name,scope:'algemeen',kind:'settings',field,default:def,format:'Tijd (UU:MM)',edit:'instellingen.bewerken',
 desc:'Begintijd van de '+name.toLowerCase()+'. Bepaalt dienstvensters, urenberekening en de planning.',example,impact:'Verandert de tijdvensters van alle toekomstige diensten; afgesloten diensten blijven ongewijzigd.',warn:true,
 keywords:['dienst','tijd','begintijd','rooster',field],location:{view:'diensttijden',label:'Diensttijden'},
 check:v=>TIME.test(String(v))?null:'Gebruik het formaat UU:MM, bijvoorbeeld 06:00.'});
const lead=(field,name,def,desc,check)=>({id:'leiding.'+field,cat:'leiding',name,scope:'algemeen',kind:'leadership',field,default:def,edit:'planning.leidinggevende_instellingen',desc,
 keywords:['leiding','supervisor','vervanging','leidinggevende',field],location:{view:'intelligente-planning',label:'Intelligente planning → Leidinggevende capaciteit'},check,
 impact:'Wordt toegepast in de intelligente planning en de personeelsprognose.',dependsOn:['Werkzaamheid "Leiding" moet bestaan.']});
const hoursCheck=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=24?null:'Kies een aantal uren van 0 tot 24.';
const link=(id,cat,name,desc,location,extra={})=>({id,cat,name,desc,location,scope:'context',kind:'link',...extra});

export const REGISTRY=[
 shiftTime('morning','Ochtenddienst','06:00','06:00 → ochtenddienst van 06:00 tot de middagdienst.'),
 shiftTime('afternoon','Middagdienst','14:00','14:00 → middagdienst van 14:00 tot de nachtdienst.'),
 shiftTime('night','Nachtdienst','22:00','22:00 → nachtdienst van 22:00 tot de ochtenddienst.'),
 lead('targetHours','Gewenste leidinggevende uren per dienst',2,'Aantal uren dat de intelligente planning per dienst aan Leiding wil toewijzen.',hoursCheck),
 lead('minimumHours','Minimale leidinggevende uren per dienst',2,'Ondergrens; onder dit aantal meldt de planning een tekort aan leiding.',hoursCheck),
 lead('autoReplace','Automatische vervanging van de supervisor',true,'Bij afwezigheid van de supervisor stelt de planning een vervanger voor. Dit breidt nooit accountrechten uit.',v=>typeof v==='boolean'?null:'Kies aan of uit.'),
 {id:'beveiliging.vergrendeling',cat:'beveiliging',name:'Automatische sessievergrendeling',scope:'beveiliging',kind:'idle',default:5,format:'Minuten (1, 2, 3, 5, 10, 15, 20 of 30)',edit:'owner',warn:true,
  desc:'Na zoveel minuten zonder activiteit wordt de app vergrendeld en is de pincode opnieuw nodig.',example:'5 → na 5 minuten stilstand vergrendelt het scherm.',impact:'Kortere tijd is veiliger maar vraagt vaker om de pincode.',
  keywords:['vergrendeling','idle','time-out','timeout','pincode','sessie'],location:{path:'/security?section=idle',label:'Beveiligingscentrum → Vergrendeling'}},
 {id:'ploegencyclus.cyclus',cat:'ploegencyclus',name:'Ploegencyclus 2-2-2-4',scope:'technisch',kind:'fixed',value:'2 ochtend · 2 middag · 2 nacht · 4 vrij, start 10 november 2026 (ochtend)',
  desc:'De rotatie van ploeg B. Ligt vast in de code omdat alle historische diensten erop gebaseerd zijn.',impact:'Wijzigen vereist een code- en datamigratie; niet via instellingen.',keywords:['cyclus','rotatie','rooster','2-2-2-4'],location:{view:'rooster',label:'Planning → Rooster'}},
 link('registratie.dienst','registratie','Dienstinvoer en afsluiten','Rechten voor bewerken, definitief afsluiten en heropenen van diensten.',{path:'/roles',label:'Rollen & rechten'},{keywords:['dienst','afsluiten','heropenen','registratie']}),
 link('intelligent.procesuren','intelligent','Procesuren per werkzaamheid','Planmodus en procesuren per werkzaamheid voor de intelligente planning.',{view:'werkzaamheden',label:'Werkzaamheden → werkzaamheid bewerken'},{keywords:['procesuren','planmodus','intelligent']}),
 link('intelligent.functiebeperkingen','intelligent','Functiebeperkingen en combineerbaarheid','Maximaal aantal supervisors/tweede man/operators per werkzaamheid en welke werkzaamheden tegelijk mogen.',{view:'werkzaamheden',label:'Werkzaamheden → werkzaamheid bewerken'},{keywords:['functiebeperking','combineerbaar','parallel']}),
 link('prognose.historie','prognose','Prognosehistorie','De laatste 20 prognoses worden bewaard en zijn vergelijkbaar.',{view:'personeelsprognose',label:'Personeelsprognose'},{keywords:['prognose','historie','forecast']}),
 link('bezetting.minimum','bezetting','Minimale en gewenste bezetting','Per werkzaamheid: minimum, gewenste bezetting en bezettingsbeleid.',{view:'minimum',label:'Personeelsplanning → Minimale bezetting'},{keywords:['bezetting','minimum','gewenst','tekort']}),
 link('voorkeuren.kwalificaties','voorkeuren','Voorkeuren en "liever niet"','Voorkeursrangorde en tijdvensters per zelfstandige kwalificatie.',{view:'kwalificaties',label:'Kwalificaties'},{keywords:['voorkeur','liever niet','kwalificatie']}),
 link('werkzaamheden.lijst','werkzaamheden','Werkzaamheden, standaarduren en kleuren','Naam, volgorde, standaarduren en kleur van iedere werkzaamheid.',{view:'werkzaamheden',label:'Werkzaamheden'},{keywords:['werkzaamheid','kleur','standaarduren','taken']}),
 {id:'proces.inschakeling',cat:'proces',name:'Procesbeheer ingeschakeld',scope:'omgeving',kind:'env',
  desc:'Procesbeheer staat aan op staging, of op productie wanneer PB_PROCESS_ENABLED=1 is gezet.',impact:'Uit: Procesbeheer is niet zichtbaar; de oude productieplanning blijft werken.',keywords:['proces','productie','inschakelen'],location:{view:'procesbeheer',label:'Werkzaamheden → Procesbeheer'}},
 link('proces.configuratie','proces','Processtappen, installaties, routes, eenheden','De volledige procesconfiguratie (omzettingen, capaciteit, storingen).',{view:'procesbeheer',label:'Procesbeheer'},{keywords:['proces','installatie','route','eenheid','omzetting','bigbag','autoclaaf','centrifuge','mengtank'],kind:'process'}),
 link('proces.correctiegrens','proces','Grens handmatige productiecorrectie','Maximale handmatige correctie op de productieberekening. Alleen de hoofdbeheerder stelt deze in.',{view:'rekenmodule',label:'Werkzaamheden → Rekenmodule'},{keywords:['correctie','productie','grens']}),
 link('afwezigheid.vakantie','afwezigheid','Vakanties en afwezigheid','Vakanties per medewerker; afwezigheid zonder uren geeft een waarschuwing.',{view:'vakantie',label:'Planning → Vakantie'},{keywords:['vakantie','afwezig','verlof']}),
 link('checklists.dienst','checklists','Dienstchecklists','Taken per dienst, herinneringen en regels.',{view:'checklists',label:'Planning → Checklists'},{keywords:['checklist','taken','herinnering']}),
 link('meldingen.persoonlijk','meldingen','Meldingen op dit apparaat','Pushmeldingen aan/uit per apparaat. Persoonlijk: geldt niet voor andere medewerkers.',{view:'notifications',label:'Meldingen'},{keywords:['melding','notificatie','push'],scope:'apparaat'}),
 link('email.rapportages','email','Automatische e-mailrapportages','Ontvangers, frequentie en inhoud van automatische rapportages.',{path:'/report-mail',label:'Automatische rapportages'},{keywords:['mail','e-mail','rapport','ontvanger'],kind:'reportmail'}),
 link('push.native','push','Android-pushmeldingen','Koppeling van de Android-app. Native push zonder Firebase is nog niet geactiveerd.',{view:'notifications',label:'Meldingen'},{keywords:['android','push','apk'],scope:'apparaat'}),
 link('rapportage.afdrukken','rapportage','Afdrukrechten rapportages','Wie rapportages mag afdrukken of als PDF opslaan.',{path:'/roles',label:'Rollen & rechten'},{keywords:['afdrukken','pdf','print']}),
 {id:'vormgeving.menuvolgorde',cat:'vormgeving',name:'Menuvolgorde en groepsnamen',scope:'algemeen',kind:'menu',default:'Standaardindeling',
  desc:'Volgorde en namen van menugroepen voor beheerders.',keywords:['menu','volgorde','navigatie','groep'],location:{path:'/menu-order',label:'Menuvolgorde'}},
 link('vormgeving.thema','vormgeving','Licht, donker of systeem','Weergave per apparaat. Kies via het accountmenu rechtsboven: Licht, Donker of Systeem (volgt de instelling van het apparaat). Geldt alleen voor dit apparaat, niet voor andere medewerkers.',{view:'dienst',label:'Accountmenu (rechtsboven) → Weergave'},{keywords:['thema','donker','dark mode','licht','weergave','kleur'],scope:'apparaat'}),
 link('mobiel.navigatie','mobiel','Mobiele snelkoppelingen','Persoonlijke onderbalk op de telefoon. Iedere gebruiker stelt dit zelf in via Instellingen.',{view:'instellingen',label:'Instellingen (persoonlijk)'},{keywords:['mobiel','onderbalk','snelkoppeling','telefoon'],scope:'persoonlijk'}),
 link('apparaten.koppeling','apparaten','Gekoppelde apparaten','Overzicht en intrekken van gekoppelde apparaten. Codes worden nooit getoond.',{path:'/security?section=devices',label:'Gekoppelde apparaten'},{keywords:['apparaat','koppelen','intrekken']}),
 link('beveiliging.mfa','beveiliging','Tweestapsverificatie','Tweestapsverificatie voor de hoofdbeheerder.',{path:'/security?section=mfa',label:'Beveiligingscentrum → 2FA'},{keywords:['2fa','mfa','tweestaps','totp'],scope:'beveiliging'}),
 link('beveiliging.rechten','beveiliging','Rollen, rechten en tijdelijke functies','Standaardrechten per rol en persoonlijke uitzonderingen.',{path:'/roles',label:'Rollen & rechten'},{keywords:['rechten','rol','bevoegdheid','tijdelijk'],scope:'beveiliging'}),
 {id:'backup.schema',cat:'backup',name:'Automatische herstelpunten',scope:'omgeving',kind:'fixed',value:'Dagelijks 02:00 UTC (Cron Trigger) + R2-archief',
  desc:'Automatisch herstelpunt van de database en documenten. Ingesteld in de Worker-configuratie, niet via de app.',keywords:['back-up','backup','herstelpunt','cron'],location:{path:'/backups',label:'Herstelpunten'}},
 {id:'controles.interval',cat:'controles',name:'Interval integriteit- en R2-controle',scope:'technisch',kind:'fixed',value:'Elke 6 uur (bij afwijking elk uur)',
  desc:'Frequentie van de zware systeemcontroles. Vastgelegd in system-status.js (CHECK_INTERVALS).',keywords:['controle','integriteit','r2','interval'],location:{path:'/system-status',label:'Systeemstatus'}},
 {id:'sync.delta',cat:'sync',name:'Synchronisatie',scope:'technisch',kind:'fixed',value:'Delta-synchronisatie; schermen in rust verversen eens per minuut',
  desc:'Apparaten halen alleen gewijzigde gegevens op. Vastgelegd in de code.',keywords:['sync','synchronisatie','delta','verversen']},
 {id:'onderhoud.herstelproef',cat:'onderhoud',name:'Herinnering geïsoleerde herstelproef',scope:'algemeen',kind:'settings',field:'restoreTestDays',default:90,numeric:true,min:30,max:365,format:'Dagen (30 tot 365)',edit:'instellingen.bewerken',
  check:v=>Number.isInteger(v)&&v>=30&&v<=365?null:'Kies een heel aantal dagen van 30 tot 365.',
  desc:'Na hoeveel dagen zonder geslaagde herstelproef het beheerdersdashboard een onderhoudswaarschuwing toont. De herstelproef zelf blijft een handmatige, geïsoleerde handeling (zie BEDRIJFSHERSTEL.md).',keywords:['herstelproef','onderhoud','interval','back-up'],location:{path:'/admin-dashboard#dash-maintenance',label:'Beheerdersdashboard · Onderhoud'}},
 {id:'onderhoud.afhankelijkheden',cat:'onderhoud',name:'Afhankelijkhedencontrole',scope:'technisch',kind:'fixed',value:'Dependabot, wekelijks (npm) en maandelijks (Actions, Gradle), PR\'s naar staging',
  desc:'Automatische update-voorstellen; nooit automatisch samengevoegd.',keywords:['dependabot','update','onderhoud','afhankelijkheid'],location:{href:'https://github.com/emiellotharverhagen-cpu/b-planning/pulls',label:'GitHub pull requests'}},
 {id:'technisch.omgeving',cat:'technisch',name:'Omgeving en versie',scope:'omgeving',kind:'env-version',
  desc:'Actieve omgeving en applicatieversie van deze Worker. Alleen-lezen: staging kan geen productie-instellingen wijzigen.',keywords:['omgeving','staging','productie','versie']},
 {id:'algemeen.organisatie',cat:'algemeen',name:'Organisatie',scope:'technisch',kind:'fixed',value:'Ploeg B',desc:'Naam van de ploeg in schermen en rapporten.',keywords:['naam','ploeg','organisatie']},
];

export async function settingsSchema(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS pb_setting_history(id INTEGER PRIMARY KEY AUTOINCREMENT,ts INTEGER NOT NULL,setting TEXT NOT NULL,old_value TEXT,new_value TEXT,actor TEXT NOT NULL,reason TEXT,source TEXT NOT NULL)').run();
 await db.prepare('CREATE INDEX IF NOT EXISTS pb_setting_history_setting ON pb_setting_history(setting,ts)').run();
}

const fieldOf=(entry,settings)=>entry.kind==='settings'?settings?.[entry.field]:entry.kind==='leadership'?settings?.leadership?.[entry.field]:undefined;

export function settingsDiff(before,after){
 const out=[];
 for(const e of REGISTRY)if(e.kind==='settings'||e.kind==='leadership'){const a=fieldOf(e,before),b=fieldOf(e,after);if(JSON.stringify(a)!==JSON.stringify(b))out.push([e.id,a,b]);}
 return out;
}

export async function recordSettingsChange(db,before,after,actor,{reason='',source='scherm'}={}){
 const diff=settingsDiff(before,after);if(!diff.length)return 0;
 await settingsSchema(db);const now=Date.now();
 await db.batch(diff.map(([id,a,b])=>db.prepare('INSERT INTO pb_setting_history(ts,setting,old_value,new_value,actor,reason,source) VALUES(?,?,?,?,?,?,?)').bind(now,id,a===undefined?null:JSON.stringify(a),b===undefined?null:JSON.stringify(b),String(actor||'Onbekend').slice(0,100),String(reason||'').slice(0,200)||null,source)));
 return diff.length;
}

export async function readSettings(env){
 const db=env.DB;await settingsSchema(db);
 // Losse alleen-lezen queries; een ontbrekende tabel (nieuwe database) geldt als "nog niet ingesteld".
 const one=async(sql)=>{try{return (await db.prepare(sql).all()).results||[];}catch{return [];}};
 const [settingsRow,idle,menu,process,mail,lastSettings,history]=await Promise.all([
  one("SELECT value,version FROM planner_data WHERE key='settings'"),
  one('SELECT idle_minutes FROM pb_security_settings WHERE id=1'),
  one("SELECT version FROM pb_ui_preferences WHERE key='menu-order'"),
  one("SELECT version FROM planner_data WHERE key='pb_process_v2'"),
  one('SELECT COUNT(*) AS n FROM pb_report_mail'),
  one("SELECT ts,actor FROM pb_change_log WHERE verb='Bijgewerkt' AND target='settings' ORDER BY id DESC LIMIT 1"),
  one('SELECT id,ts,setting,old_value,new_value,actor,reason,source FROM pb_setting_history ORDER BY id DESC LIMIT 300'),
 ]);
 let settings={};try{settings=JSON.parse(settingsRow[0]?.value||'{}')||{};}catch{}
 return {settings,settingsVersion:settingsRow[0]?.version??null,idle:idle[0]?.idle_minutes??null,menuCustom:Boolean(menu[0]),processConfigured:Boolean(process[0]),mailConfigured:Number(mail[0]?.n||0)>0,
  lastSettings:lastSettings[0]||null,history,environment:env.PB_TEST_MODE?'staging':'production',version:env.APP_VERSION||'onbekend',processOn:Boolean(env.PB_TEST_MODE)||env.PB_PROCESS_ENABLED==='1',generatedAt:Date.now()};
}

// Huidige waarde + status per instelling. Onbekend is nooit "standaard".
export function describe(entry,data){
 if(entry.kind==='settings'||entry.kind==='leadership'){
  const raw=fieldOf(entry,data.settings),set=raw!==undefined;
  const leadershipOff=entry.kind==='leadership'&&!data.settings?.leadership;
  return {value:leadershipOff?'Niet geactiveerd':set?raw:entry.default,set,differs:set&&JSON.stringify(raw)!==JSON.stringify(entry.default),editable:true,note:leadershipOff?'Leidinggevende capaciteit is nog niet opgeslagen en dus niet actief.':set?'':'Nog niet opgeslagen; de standaardwaarde wordt gebruikt.'};
 }
 if(entry.kind==='idle'){const set=data.idle!=null;return {value:set?data.idle:entry.default,set,differs:set&&data.idle!==entry.default,editable:true,note:set?'':'Nog niet opgeslagen; de standaardwaarde wordt gebruikt.'};}
 if(entry.kind==='menu')return {value:data.menuCustom?'Aangepaste indeling':'Standaardindeling',set:data.menuCustom,differs:data.menuCustom};
 if(entry.kind==='env')return {value:data.processOn?'Aan':'Uit',set:true,note:'Omgeving: '+data.environment};
 if(entry.kind==='env-version')return {value:data.environment+' · '+data.version,set:true};
 if(entry.kind==='process')return {value:data.processConfigured?'Geconfigureerd':'Nog niet opgeslagen (sjabloon)',set:data.processConfigured};
 if(entry.kind==='reportmail')return {value:data.mailConfigured?'Ingesteld':'Nog niet ingesteld',set:data.mailConfigured};
 if(entry.kind==='fixed')return {value:entry.value,set:true};
 return {value:null,set:null};
}

const fmtValue=v=>v===true?'Aan':v===false?'Uit':v==null?'—':typeof v==='number'?String(v).replace('.',','):String(v);
const parseStored=s=>{if(s==null)return undefined;try{return JSON.parse(s);}catch{return undefined;}};

export function searchSettings(q,cat){
 const words=String(q||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').split(/\s+/).filter(Boolean).slice(0,8);
 const catName=id=>CATEGORIES.find(c=>c[0]===id)?.[1]||'';
 return REGISTRY.filter(e=>(!cat||e.cat===cat)&&words.every(w=>[e.name,e.desc,catName(e.cat),...(e.keywords||[]),e.location?.label||''].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').includes(w)));
}

// Validatie van een volledige wijziging; geeft Nederlandstalige fouten terug.
export function validateChange(entry,value,data){
 const problem=entry.check?.(value);if(problem)return problem;
 if(entry.kind==='settings'){const next={...data.settings,[entry.field]:value};const times=['morning','afternoon','night'].map(k=>next[k]??REGISTRY.find(e=>e.field===k).default);if(new Set(times).size!==3)return 'Twee diensten kunnen niet op hetzelfde tijdstip beginnen.';}
 if(entry.kind==='leadership'){const base=data.settings?.leadership||{targetHours:2,minimumHours:2,autoReplace:true};const next={...base,[entry.field]:value};if(next.minimumHours>next.targetHours)return 'De minimale uren mogen niet hoger zijn dan de gewenste uren.';}
 if(entry.kind==='idle'&&![1,2,3,5,10,15,20,30].includes(value))return 'Kies 1, 2, 3, 5, 10, 15, 20 of 30 minuten.';
 return null;
}

export function nextSettings(entry,value,data){
 if(entry.kind==='settings'){const s={morning:'06:00',afternoon:'14:00',night:'22:00',...data.settings};s[entry.field]=value;return s;}
 if(entry.kind==='leadership'){const s={morning:'06:00',afternoon:'14:00',night:'22:00',...data.settings};s.leadership={targetHours:2,minimumHours:2,autoReplace:true,...(data.settings?.leadership||{}),[entry.field]:value};return s;}
 return null;
}

// Export bevat uitsluitend instellingswaarden uit dit register: geen pincodes, codes, tokens, sessies of e-mailadressen.
export function exportSettings(data){
 const values={};
 for(const e of REGISTRY){if(!['settings','leadership','idle'].includes(e.kind))continue;const d=describe(e,data);if(d.set)values[e.id]=fmtRaw(e,data);}
 return {format:'ploeg-b-instellingen',formatVersion:1,environment:data.environment,appVersion:data.version,exportedAt:new Date(data.generatedAt).toISOString(),values};
}
const fmtRaw=(e,data)=>e.kind==='idle'?data.idle:fieldOf(e,data.settings);

export function previewImport(text,data){
 let doc;try{doc=JSON.parse(String(text||''));}catch{return {errors:['Het bestand is geen geldige JSON.'],rows:[]};}
 if(doc?.format!=='ploeg-b-instellingen')return {errors:['Dit is geen exportbestand van Ploeg B-instellingen.'],rows:[]};
 if(doc.formatVersion!==1)return {errors:['Onbekende formaatversie '+String(doc.formatVersion)+'; deze versie ondersteunt formaatversie 1.'],rows:[]};
 if(!doc.values||typeof doc.values!=='object'||Array.isArray(doc.values))return {errors:['Het bestand bevat geen waarden.'],rows:[]};
 const errors=[],rows=[];let working={...data,settings:structuredClone(data.settings||{})};
 for(const [id,value] of Object.entries(doc.values)){
  const e=REGISTRY.find(x=>x.id===id&&['settings','leadership','idle'].includes(x.kind));
  if(!e){errors.push('Onbekende of niet-importeerbare instelling: '+id);continue;}
  const problem=validateChange(e,value,working);if(problem){errors.push(e.name+': '+problem);continue;}
  const current=describe(e,working).value;
  rows.push({id,name:e.name,current,next:value,changed:JSON.stringify(current)!==JSON.stringify(value)});
  if(e.kind==='idle')working.idle=value;else working.settings=nextSettings(e,value,working);
 }
 if(doc.environment&&doc.environment!==data.environment)errors.push('Let op: het bestand komt uit '+doc.environment+', deze omgeving is '+data.environment+'. Controleer of dat de bedoeling is.');
 return {errors,rows,working};
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>t?new Date(Number(t)).toLocaleString('nl-NL',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'}):'Onbekend';
const href=loc=>loc?.href||loc?.path||(loc?.view?'/?view='+encodeURIComponent(loc.view):null);

export const SETTINGS_CSS=`<style>.pb-set-head{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:18px}.pb-set-head label{flex:1;min-width:220px}.pb-set-head input{width:100%}.pb-set-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:8px;margin:0 0 20px}.pb-set-cat{display:block;padding:14px 16px;border:1px solid #dce7e2;border-radius:12px;background:#fff;text-decoration:none;color:inherit}.pb-set-cat:hover,.pb-set-cat:focus-visible{border-color:#16756b;background:#f4faf6}.pb-set-cat.active{border-color:#16756b;box-shadow:inset 3px 0 0 #16756b}.pb-set-cat strong{display:block;font-size:14px}.pb-set-cat small{color:#566966}.pb-set-item{border:1px solid #dce7e2;border-radius:12px;margin:0 0 10px;background:#fff}.pb-set-item>summary{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:14px 16px;cursor:pointer;list-style:none}.pb-set-item>summary::-webkit-details-marker{display:none}.pb-set-item>summary strong{font-size:15px}.pb-set-val{font-variant-numeric:tabular-nums;font-weight:700}.pb-set-body{padding:0 16px 16px;border-top:1px solid #edf1ec}.pb-set-body dl{display:grid;grid-template-columns:minmax(120px,190px) 1fr;gap:6px 14px;margin:12px 0}.pb-set-body dt{color:#566966;font-size:13px}.pb-set-body dd{margin:0;overflow-wrap:anywhere}.pb-pill{display:inline-block;padding:3px 9px;border-radius:20px;font-size:12px;font-weight:700;background:#edf1f0;color:#4c625d}.pb-pill.diff{background:#fff1d2;color:#805000}.pb-pill.warn{background:#fbe4e4;color:#9b2525}.pb-pill.ok{background:#e2f2e7;color:#235d39}.pb-set-edit{display:flex;flex-wrap:wrap;gap:10px;align-items:end;padding:12px;margin:0 0 10px;border:1px solid #dce7e2;border-radius:10px;background:#f7faf8}.pb-set-edit label{display:grid;gap:4px;font-size:13px;min-width:160px}.pb-set-edit label.checkbox{display:flex;min-width:0;max-width:520px}.pb-set-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:end}.pb-set-actions form{display:flex;flex-wrap:wrap;gap:8px;align-items:end}.pb-set-hist{font-size:13px;width:100%;border-collapse:collapse}.pb-set-hist td,.pb-set-hist th{padding:6px 8px;border-bottom:1px solid #edf1ec;text-align:left}.pb-set-notice{padding:12px 14px;border-radius:10px;background:#f4f7f6;margin:12px 0}.pb-set-notice.err{background:#fbe4e4;color:#8a2323}.pb-set-notice.ok{background:#e2f2e7;color:#235d39}@media(max-width:600px){.pb-set-cats{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;padding-bottom:6px;scroll-snap-type:x proximity}.pb-set-cat{flex:0 0 auto;padding:8px 12px;border-radius:20px;scroll-snap-align:start}.pb-set-cat small{display:none}.pb-set-cat strong{font-size:13px;white-space:nowrap}.pb-set-body dl{grid-template-columns:1fr}.pb-set-body dt{margin-top:6px}}</style>`;

export function renderSettings(data,{q='',cat='',open='',message='',error='',can=()=>false,preview=null}={}){
 const list=searchSettings(q,cat);
 const counts=Object.fromEntries(CATEGORIES.map(c=>[c[0],REGISTRY.filter(e=>e.cat===c[0]).length]));
 const diffCount=REGISTRY.filter(e=>describe(e,data).differs).length;
 const histFor=id=>data.history.filter(h=>h.setting===id);
 const item=e=>{
  const d=describe(e,data),hist=histFor(e.id),last=hist[0],loc=href(e.location);
  const own=e.kind==='idle'?can('owner'):can(e.edit);
  const mayEdit=d.editable&&own&&can('instellingen.centraal_wijzigen'),mayDefault=d.editable&&own&&can('instellingen.centraal_herstellen'),mayEarlier=d.editable&&own&&can('instellingen.eerdere_herstellen');
  const editable=mayDefault||mayEarlier;
  const restoreForm=(target,label,confirmText)=>`<form method="POST" action="/app-settings/restore"><input type="hidden" name="setting" value="${esc(e.id)}"><input type="hidden" name="target" value="${esc(target)}"><input name="reason" maxlength="200" placeholder="Reden (optioneel)" aria-label="Reden"><label class="checkbox"><input type="checkbox" name="confirm" value="1" required> ${esc(confirmText)}</label><button class="btn secondary small" type="submit">${esc(label)}</button></form>`;
  const cur=d.value;
  const field=e.kind==='idle'?`<select name="value" aria-label="Nieuwe waarde">${[1,2,3,5,10,15,20,30].map(m=>`<option value="${m}" ${m===cur?'selected':''}>${m} minuten</option>`).join('')}</select>`:e.field==='autoReplace'?`<select name="value" aria-label="Nieuwe waarde"><option value="true" ${cur===true?'selected':''}>Aan</option><option value="false" ${cur===false?'selected':''}>Uit</option></select>`:e.numeric?`<input type="number" name="value" min="${e.min}" max="${e.max}" step="1" value="${esc(typeof cur==='number'?cur:e.default)}" required aria-label="Nieuwe waarde" inputmode="numeric">`:e.kind==='settings'?`<input type="time" name="value" value="${esc(typeof cur==='string'?cur:e.default)}" required aria-label="Nieuwe waarde">`:`<input type="number" name="value" min="0" max="24" step="0.25" value="${esc(typeof cur==='number'?cur:e.default)}" required aria-label="Nieuwe waarde" inputmode="decimal">`;
  const editForm=mayEdit?`<form class="pb-set-edit" method="POST" action="/app-settings/save"><input type="hidden" name="setting" value="${esc(e.id)}"><label>Nieuwe waarde${field}</label><label>Reden${e.warn?' (verplicht)':' (optioneel)'}<input name="reason" maxlength="200" ${e.warn?'required':''}></label>${e.warn?`<label class="checkbox"><input type="checkbox" name="confirm" value="1" required> Ik begrijp de gevolgen: ${esc(e.impact||'')}</label>`:'<input type="hidden" name="confirm" value="1">'}<button class="btn small" type="submit">Opslaan</button></form>`:'';
  const previous=[...new Map(hist.filter(h=>h.old_value!=null).map(h=>[h.old_value,h])).values()].slice(0,5);
  return `<details class="pb-set-item" id="set-${esc(e.id)}" ${open===e.id||q?'open':''}><summary><span><strong>${esc(e.name)}</strong><br><small class="muted">${esc(CATEGORIES.find(c=>c[0]===e.cat)?.[1])} · ${esc(SCOPES[e.scope]||'')}</small></span><span>${d.value==null?'<span class="pb-pill">Op het onderdeel zelf</span>':`<span class="pb-set-val">${esc(fmtValue(d.value))}</span>`} ${d.differs?'<span class="pb-pill diff">Afwijkend van standaard</span>':''} ${e.warn?'<span class="pb-pill warn">Grote gevolgen</span>':''}</span></summary><div class="pb-set-body">
  <p>${esc(e.desc)}</p>${d.note?`<p class="pb-set-notice">${esc(d.note)}</p>`:''}
  <dl>${e.default!==undefined?`<dt>Standaardwaarde</dt><dd>${esc(fmtValue(e.default))}</dd>`:''}${e.format?`<dt>Geldige waarden</dt><dd>${esc(e.format)}</dd>`:''}${e.example?`<dt>Voorbeeld</dt><dd>${esc(e.example)}</dd>`:''}${e.impact?`<dt>Gevolgen van wijzigen</dt><dd>${esc(e.impact)}</dd>`:''}${e.dependsOn?`<dt>Afhankelijkheden</dt><dd>${e.dependsOn.map(esc).join('<br>')}</dd>`:''}
  <dt>Bevoegdheid</dt><dd>${esc(e.kind==='idle'||e.edit==='owner'?'Alleen hoofdbeheerder':e.edit||'Zie het onderdeel zelf')}</dd>
  ${['settings','leadership','idle'].includes(e.kind)?`<dt>Laatste wijziging</dt><dd>${last?esc(when(last.ts))+' · '+esc(last.actor):e.kind==='idle'?'Onbekend (zie beveiligingslogboek)':data.lastSettings?'Onbekend per instelling; de groep diensttijden/leiding is het laatst opgeslagen op '+esc(when(data.lastSettings.ts))+' door '+esc(data.lastSettings.actor):'Onbekend'}</dd>`:''}
  <dt>Locatie</dt><dd>${loc?`<a href="${esc(loc)}"${e.location.href?' target="_blank" rel="noopener"':''}>${esc(e.location.label)}</a>`:'Alleen hier'}</dd></dl>
  ${editForm}
  ${editable?`<div class="pb-set-actions">${d.differs&&mayDefault?restoreForm('default','Terugzetten naar standaard ('+fmtValue(e.default)+')','Ik begrijp de gevolgen'):''}${(mayEarlier?previous:[]).map(h=>restoreForm('history:'+h.id,'Terugzetten naar '+fmtValue(parseStored(h.old_value)),'Bevestig')).join('')}</div>`:''}
  ${hist.length&&can('instellingen.geschiedenis')?`<h3>Wijzigingsgeschiedenis</h3><div class="tablewrap" tabindex="0" role="region" aria-label="Tabel"><table class="pb-set-hist"><thead><tr><th>Datum</th><th>Oud</th><th>Nieuw</th><th>Door</th><th>Reden</th></tr></thead><tbody>${hist.slice(0,20).map(h=>`<tr><td>${esc(when(h.ts))}</td><td>${esc(fmtValue(parseStored(h.old_value)))}</td><td>${esc(fmtValue(parseStored(h.new_value)))}</td><td>${esc(h.actor)}</td><td>${esc(h.reason||'—')}</td></tr>`).join('')}</tbody></table></div>`:['settings','leadership'].includes(e.kind)?'<p class="muted">Wijzigingsgeschiedenis per instelling wordt bijgehouden vanaf de invoering van dit instellingenbeheer; eerdere waarden zijn onbekend.</p>':''}
  </div></details>`;
 };
 const catCards=CATEGORIES.map(([id,name])=>`<a class="pb-set-cat${cat===id?' active':''}" href="/app-settings?cat=${id}"><strong>${esc(name)}</strong><small>${counts[id]} instelling${counts[id]===1?'':'en'}</small></a>`).join('');
 return SETTINGS_CSS+`<p>Alle instellingen van Ploeg B op één plek. <strong>${REGISTRY.length}</strong> instellingen in ${CATEGORIES.length} categorieën · <strong>${diffCount}</strong> afwijkend van de standaard · omgeving <strong>${esc(data.environment)}</strong>. Contextgebonden instellingen (per werkzaamheid, medewerker of apparaat) blijven op hun eigen scherm; hier staat de directe verwijzing. Geheimen, pincodes en codes staan nooit in dit overzicht of in exports.</p>
 ${message?`<p class="pb-set-notice ok" role="status">${esc(message)}</p>`:''}${error?`<p class="pb-set-notice err" role="alert">${esc(error)}</p>`:''}
 ${preview||''}
 <form class="pb-set-head" method="GET" action="/app-settings" role="search"><label>Zoek een instelling<input type="search" name="q" value="${esc(q)}" placeholder="Bijvoorbeeld: vergrendeling, nachtdienst, bigbag" autocomplete="off"></label>${cat?`<input type="hidden" name="cat" value="${esc(cat)}">`:''}<button class="btn" type="submit">Zoeken</button>${q||cat?'<a class="btn secondary" href="/app-settings">Alles tonen</a>':''}</form>
 <nav class="pb-set-cats" aria-label="Instellingencategorieën">${catCards}</nav>
 <section aria-live="polite"><h2>${q?'Zoekresultaten ('+list.length+')':cat?esc(CATEGORIES.find(c=>c[0]===cat)?.[1]||''):'Alle instellingen'}</h2>${list.length?list.map(item).join(''):'<p>Geen instellingen gevonden. Probeer een ander woord of kies een categorie.</p>'}</section>
 ${can('instellingen.exporteren')||can('instellingen.importeren')?`<section><h2>Import en export</h2><p class="muted">Export bevat alleen de waarden van diensttijden, leidinggevende capaciteit en vergrendelingstijd. Geen accounts, pincodes, codes, tokens of e-mailadressen.</p><div class="pb-set-actions">${can('instellingen.exporteren')?'<a class="btn secondary" href="/app-settings/export" download="ploeg-b-instellingen.json">Instellingen exporteren</a>':''}</div>${can('instellingen.importeren')?`<form method="POST" action="/app-settings/import" style="margin-top:12px"><label>Exportbestand plakken (JSON)<textarea name="json" rows="5" required maxlength="20000" style="width:100%"></textarea></label><button class="btn secondary" type="submit">Voorbeeld van import tonen</button></form>`:''}</section>`:''}`;
}

export function renderImportPreview(result,text){
 const rows=result.rows.filter(r=>r.changed);
 const blocking=result.errors.filter(e=>!e.startsWith('Let op'));
 return `<section class="pb-set-notice"><h2>Voorbeeld van import</h2>${result.errors.length?'<ul>'+result.errors.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ul>':''}${rows.length?`<table class="pb-set-hist"><thead><tr><th>Instelling</th><th>Huidig</th><th>Nieuw</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(fmtValue(r.current))}</td><td><strong>${esc(fmtValue(r.next))}</strong></td></tr>`).join('')}</tbody></table>`:'<p>Er verandert niets.</p>'}${!blocking.length&&rows.length?`<form method="POST" action="/app-settings/import/apply"><input type="hidden" name="json" value="${esc(text)}"><label>Reden<input name="reason" maxlength="200" required></label><label class="checkbox"><input type="checkbox" name="confirm" value="1" required> Ik heb het voorbeeld gecontroleerd. Vóór het toepassen wordt automatisch een herstelpunt van de huidige waarden vastgelegd in de wijzigingsgeschiedenis.</label><button class="btn" type="submit">Import toepassen</button></form>`:blocking.length?'<p>Herstel de fouten en probeer opnieuw. Er is niets gewijzigd.</p>':''}</section>`;
}
