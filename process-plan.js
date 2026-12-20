// Configurable process management (P3, version 2). Quantities and ratios come only from the main administrator's
// configuration; nothing is assumed. Missing values produce a clear issue and block applying the calculation.
// Storage: planner_data key 'pb_process_v2' = {config, days}. Days feed the personnel planning as hours per task.

export const PROCESS_KEY='pb_process_v2';
export const MODES={batch:'Batchgewijs (installatie)',continu:'Continu (installatie)',personeel:'Handwerk (personeel)'};
export const UNIT_KINDS={massa:'Massa',volume:'Volume',aantal:'Aantal',overig:'Overig'};
export const TIMINGS={na:'Na de vorige stap(pen)',parallel:'Gelijktijdig, start na de eerste batch van de vorige stap(pen)'};
export const LABOR_BASIS={machine:'Per installatie-uur (iedere draaiende installatie vraagt personeel)',stap:'Per uur dat de stap loopt (één bezetting voor alle installaties samen)'};
export const PROCESS_RIGHTS=[
 ['productie.proces_bekijken','Procesbeheer bekijken',['supervisor','second']],
 ['productie.stappen_beheren','Processtappen toevoegen, wijzigen en ordenen',[]],
 ['productie.stappen_verwijderen','Processtappen verwijderen',[]],
 ['productie.installaties_beheren','Installaties toevoegen, wijzigen en koppelen',[]],
 ['productie.installaties_verwijderen','Installaties verwijderen',[]],
 ['productie.storingen','Storing en beschikbaarheid van installaties melden',['supervisor','second']],
 ['productie.routes_beheren','Productieroutes toevoegen en wijzigen',[]],
 ['productie.routes_verwijderen','Productieroutes verwijderen',[]],
 ['productie.producten_beheren','Producten toevoegen en wijzigen',[]],
 ['productie.producten_verwijderen','Producten verwijderen',[]],
 ['productie.eenheden_beheren','Eenheden en omzettingen toevoegen en wijzigen',[]],
 ['productie.eenheden_verwijderen','Eenheden en omzettingen verwijderen',[]],
 ['productie.orders_berekenen','Productieorders berekenen',['supervisor','second']],
 ['productie.orders_toepassen','Productieorders toepassen op de personeelsplanning',['supervisor']]
];
const ENTITY={step:'steps',installation:'installations',route:'routes',product:'products',unit:'units',conversion:'conversions'};
const MANAGE={step:'productie.stappen_beheren',installation:'productie.installaties_beheren',route:'productie.routes_beheren',product:'productie.producten_beheren',unit:'productie.eenheden_beheren',conversion:'productie.eenheden_beheren'};
const REMOVE={step:'productie.stappen_verwijderen',installation:'productie.installaties_verwijderen',route:'productie.routes_verwijderen',product:'productie.producten_verwijderen',unit:'productie.eenheden_verwijderen',conversion:'productie.eenheden_verwijderen'};
const NUMERIC=['batchIn','batchOut','batchHours','ratePerHour','inPerOut','lossPercent','laborPerBatch','laborPerHour','setupHours','cleanupHours','crew'];
const round=n=>Math.round(n*1000)/1000;
class ProcessError extends Error{}
// Kringloopcontrole en topologische volgorde van een route (stappen met 'after').
function findCycle(steps){const by=new Map(steps.map(s=>[s.stepId,s])),state=new Map(),path=[];let found=null;
 const visit=id=>{if(found)return;state.set(id,1);path.push(id);for(const a of by.get(id)?.after||[]){if(state.get(a)===1){found=[...path.slice(path.indexOf(a)),a];return;}if(!state.get(a))visit(a);}path.pop();state.set(id,2);};
 for(const s of steps)if(!state.get(s.stepId))visit(s.stepId);return found;}
function topo(steps){const out=[],done=new Set(),rest=[...steps];while(rest.length){const i=rest.findIndex(s=>s.after.every(a=>done.has(a)));if(i<0)return steps;const [s]=rest.splice(i,1);out.push(s);done.add(s.stepId);}return out;}
export const FIELD_HELP={
 name:{label:'Naam',help:'Herkenbare naam zoals de ploeg hem gebruikt.',required:'altijd'},
 task:{label:'Werkzaamheid in de personeelsplanning',help:'Hier komen de berekende personeelsuren terecht. Moet bestaan in Werkzaamheden beheren.',required:'altijd'},
 mode:{label:'Werkwijze',help:'Batch: vaste hoeveelheid per keer op een installatie. Continu: installatie draait met een vaste snelheid. Handwerk: alleen personeel.',required:'altijd'},
 inUnit:{label:'Invoereenheid',help:'Waarin de stap zijn invoer ontvangt (bijv. kg, bigbag, m³).',required:'altijd'},
 outUnit:{label:'Uitvoereenheid',help:'Waarin de stap zijn uitvoer levert. De volgende stap rekent hiermee verder.',required:'altijd'},
 batchIn:{label:'Invoer per batch',help:'Hoeveelheid invoer (invoereenheid) per batch. Kan per installatie afwijken.',required:'batch',example:'7 (bigbags per mengtankbatch)'},
 batchOut:{label:'Uitvoer per batch',help:'Hoeveelheid uitvoer (uitvoereenheid) per batch, vóór verlies.',required:'batch',example:'2,5 (m³ per mengtankbatch)'},
 batchHours:{label:'Batchduur (uur)',help:'Tijd van één batch op één installatie, inclusief vullen en legen.',required:'batch'},
 laborPerBatch:{label:'Personeelsuren per batch',help:'Benodigde handen per batch, opgeteld als uren. Batches op meerdere installaties tellen ieder mee.',required:'batch'},
 ratePerHour:{label:'Uitvoer per uur',help:'Continu: uitvoer per installatie-uur. Handwerk: uitvoer per personeelsuur.',required:'continu personeel',example:'0,7 BB per centrifuge-uur (7 BB in 2,5 uur met 4 centrifuges)'},
 inPerOut:{label:'Invoer per eenheid uitvoer',help:'Hoeveel invoer (invoereenheid) nodig is voor één eenheid uitvoer.',required:'continu personeel'},
 laborPerHour:{label:'Personeelsuren per uur',help:'Continu: personeelsuren per uur. Zie "Telling personeelsuren" om dubbel tellen bij gelijktijdige installaties te voorkomen.',required:'continu'},
 laborBasis:{label:'Telling personeelsuren',help:'Per installatie-uur: 4 centrifuges die 5 uur draaien = 20 uur × factor. Per stapuur: één bezetting voor alle installaties samen = 5 uur × factor.',required:'optioneel'},
 lossPercent:{label:'Productieverlies (%)',help:'Deel van de uitvoer dat verloren gaat. Rendement = 100% − verlies. Leeg = geen verlies bekend (telt als 0%).',required:'optioneel'},
 setupHours:{label:'Voorbereiding per order (uur)',help:'Eenmalige voorbereiding per order; telt als personeelsuren en vertraagt de start.',required:'optioneel'},
 cleanupHours:{label:'Reiniging per order (uur)',help:'Eenmalige reiniging na de laatste batch; telt als personeelsuren en verlengt de doorlooptijd.',required:'optioneel'},
 crew:{label:'Aantal personen tegelijk (handwerk)',help:'Alleen voor de doorlooptijd van handwerk: uren ÷ personen. Leeg = doorlooptijd onbekend.',required:'optioneel'},
 note:{label:'Toelichting of bron',help:'Waar komt dit getal vandaan? Handig bij controle.',required:'optioneel'},
};
function check(ok,message){if(!ok)throw new ProcessError(message);}
const text=(v,label,max=80,required=true)=>{const s=typeof v==='string'?v.trim().replace(/\s+/g,' '):'';check(!required||s,label+' is verplicht.');check(s.length<=max,label+' is te lang (maximaal '+max+' tekens).');return s;};
const idOf=v=>{check(typeof v==='string'&&/^[A-Za-z0-9_-]{1,48}$/.test(v),'Ongeldige code.');return v;};
// Empty means "not known yet": stored as null, never replaced by an assumed value.
const num=(v,label,{max=1e9,allowZero=true}={})=>{if(v===null||v===undefined||v==='')return null;const n=typeof v==='number'?v:Number(String(v).replace(',','.'));check(Number.isFinite(n)&&n>=0&&n<=max&&(allowZero||n>0),label+': vul een geldig getal in.');return n;};
const date=v=>{if(v===null||v===undefined||v==='')return null;check(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v,'Ongeldige datum.');return v;};
export const emptyConfig=()=>({units:[],conversions:[],steps:[],installations:[],routes:[],products:[]});

export function normalizeItem(entity,raw,config){
 check(raw&&typeof raw==='object'&&!Array.isArray(raw),'Ongeldige invoer.');
 const id=idOf(raw.id),name=entity==='conversion'?'':text(raw.name,'Naam');
 const unique=list=>check(!list.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()),'Deze naam bestaat al.');
 const unit=(v,label)=>{if(v===null||v===undefined||v==='')return null;check(config.units.some(u=>u.id===v),label+': kies een bestaande eenheid.');return v;};
 if(entity==='unit'){unique(config.units);check(Object.hasOwn(UNIT_KINDS,raw.kind),'Kies het soort eenheid.');return {id,name,kind:raw.kind};}
 if(entity==='conversion'){
  const from=unit(raw.from,'Van'),to=unit(raw.to,'Naar');check(from&&to&&from!==to,'Kies twee verschillende eenheden.');
  check(!config.conversions.some(c=>c.id!==id&&(c.from===from&&c.to===to||c.from===to&&c.to===from)),'Deze omzetting bestaat al.');
  const factor=num(raw.factor,'Factor',{allowZero:false});check(factor!==null,'Factor is verplicht.');
  return {id,from,to,factor,note:text(raw.note,'Toelichting',200,false)};
 }
 if(entity==='step'){
  unique(config.steps);
  check(raw.mode===null||raw.mode===undefined||raw.mode===''||Object.hasOwn(MODES,raw.mode),'Kies een werkwijze.');
  check(raw.laborBasis===undefined||raw.laborBasis===null||raw.laborBasis===''||Object.hasOwn(LABOR_BASIS,raw.laborBasis),'Kies hoe personeelsuren worden geteld.');
  const step={id,name,task:text(raw.task,'Werkzaamheid voor de personeelsplanning',120,false),mode:raw.mode||null,inUnit:unit(raw.inUnit,'Invoereenheid'),outUnit:unit(raw.outUnit,'Uitvoereenheid'),laborBasis:raw.laborBasis||'machine',note:text(raw.note,'Toelichting',300,false)};
  for(const k of NUMERIC)step[k]=num(raw[k],FIELD_HELP[k]?.label||k,{max:k==='lossPercent'?99:k==='crew'?100:1e9});
  return step;
 }
 if(entity==='installation'){
  unique(config.installations);
  const stepId=raw.stepId?raw.stepId:null;check(!stepId||config.steps.some(s=>s.id===stepId),'Kies een bestaande processtap.');
  const out=raw.outage?{reason:text(raw.outage.reason,'Reden van de storing',120),until:date(raw.outage.until)}:null;
  return {id,name,stepId,active:raw.active!==false,outage:out,batchIn:num(raw.batchIn,'Invoer per batch'),batchOut:num(raw.batchOut,'Uitvoer per batch'),batchHours:num(raw.batchHours,'Batchduur',{max:24}),note:text(raw.note,'Toelichting',200,false)};
 }
 if(entity==='route'){
  unique(config.routes);
  check(Array.isArray(raw.steps)&&raw.steps.length>0&&raw.steps.length<=30,'Een route heeft één tot dertig stappen.');
  const seen=new Set();
  // Compatibel: een route zonder 'after' is een rechte keten in lijstvolgorde.
  const graph=raw.steps.some(s=>Array.isArray(s?.after));
  const steps=raw.steps.map((s,i)=>{check(config.steps.some(x=>x.id===s?.stepId),'Route: kies bestaande processtappen.');check(!seen.has(s.stepId),'Een stap komt maar één keer voor in een route.');seen.add(s.stepId);check(!s.timing||Object.hasOwn(TIMINGS,s.timing),'Ongeldige volgorde.');
   const after=graph?[...new Set(Array.isArray(s.after)?s.after:[])]:(i?[raw.steps[i-1].stepId]:[]);
   return {stepId:s.stepId,optional:s.optional===true,timing:after.length?s.timing||'na':'na',after,shares:after.length>1&&s.shares&&typeof s.shares==='object'?Object.fromEntries(after.map(a=>[a,num(s.shares[a],'Aandeel',{max:100})])):null};});
  const ids=new Set(steps.map(s=>s.stepId)),name_=id=>config.steps.find(x=>x.id===id)?.name||id;
  for(const s of steps)for(const a of s.after){check(ids.has(a),name_(s.stepId)+': de voorgaande stap hoort niet bij deze route.');check(a!==s.stepId,name_(s.stepId)+' kan niet op zichzelf volgen.');}
  const cycle=findCycle(steps);check(!cycle,'Kringloop in de route: '+(cycle||[]).map(name_).join(' → ')+'. Een stap kan niet (indirect) op zichzelf wachten.');
  const ends=steps.filter(s=>!steps.some(x=>x.after.includes(s.stepId)));
  check(ends.length===1,ends.length?'Een route heeft precies één eindstap; nu: '+ends.map(e=>name_(e.stepId)).join(', ')+'. Laat de takken samenkomen.':'Geen eindstap.');
  check(steps.some(s=>!s.optional),'Een route heeft minstens één verplichte stap.');
  for(const s of steps)if(s.shares){const total=Object.values(s.shares).reduce((a,b)=>a+(b||0),0);check(Object.values(s.shares).every(v=>v!=null)?Math.abs(total-100)<0.01:true,name_(s.stepId)+': de aandelen van de invoerstromen moeten samen 100% zijn (nu '+round(total)+'%).');}
  return {id,name,steps:topo(steps)};
 }
 if(entity==='product'){
  unique(config.products);
  check(Array.isArray(raw.routes)&&raw.routes.length>0&&raw.routes.every(r=>config.routes.some(x=>x.id===r)),'Kies minstens één bestaande route.');
  return {id,name,routes:[...new Set(raw.routes)],note:text(raw.note,'Toelichting',200,false)};
 }
 throw new ProcessError('Onbekend onderdeel.');
}
export function normalizeConfig(input){
 const c=emptyConfig(),src=input||{};
 for(const [entity,list] of [['unit','units'],['conversion','conversions'],['step','steps'],['installation','installations'],['route','routes'],['product','products']]){
  check(Array.isArray(src[list]??[])&&(src[list]??[]).length<=300,'Te veel onderdelen.');
  for(const raw of src[list]??[]){const item=normalizeItem(entity,raw,c);check(!c[list].some(x=>x.id===item.id),'Dubbele code.');c[list].push(item);}
 }
 return c;
}
// Usage that blocks deletion, so nothing silently disappears from routes, products or steps.
export function usage(config,entity,id){
 if(entity==='step')return [...config.routes.filter(r=>r.steps.some(s=>s.stepId===id)).map(r=>'route '+r.name),...config.installations.filter(i=>i.stepId===id).map(i=>'installatie '+i.name)];
 if(entity==='route')return config.products.filter(p=>p.routes.includes(id)).map(p=>'product '+p.name);
 if(entity==='unit')return [...config.steps.filter(s=>s.inUnit===id||s.outUnit===id).map(s=>'stap '+s.name),...config.conversions.filter(c=>c.from===id||c.to===id).map(()=>'omzetting')];
 return [];
}
// Conversion between units: direct, inverse or one intermediate unit. Returns null when unknown.
export function factorBetween(config,from,to){
 if(from===to)return 1;
 const edges=new Map();
 for(const c of config.conversions){edges.set(c.from+'>'+c.to,c.factor);edges.set(c.to+'>'+c.from,1/c.factor);}
 if(edges.has(from+'>'+to))return edges.get(from+'>'+to);
 for(const u of config.units){if(edges.has(from+'>'+u.id)&&edges.has(u.id+'>'+to))return edges.get(from+'>'+u.id)*edges.get(u.id+'>'+to);}
 return null;
}
export function available(config,inst,day){
 if(!inst.active)return false;
 if(inst.outage&&(!inst.outage.until||!day||day<=inst.outage.until))return false;
 return true;
}
const unitName=(config,id)=>config.units.find(u=>u.id===id)?.name||'?';
// The values a step needs before it can be calculated, with readable labels.
export function missingFor(step,installs){
 const miss=[];
 if(!step.mode)miss.push('werkwijze');
 if(!step.task)miss.push('werkzaamheid voor de personeelsplanning');
 if(!step.inUnit)miss.push('invoereenheid');
 if(!step.outUnit)miss.push('uitvoereenheid');
 if(step.mode==='batch'){
  const usable=installs.length?installs:[{}];
  if(usable.some(i=>(i.batchIn??step.batchIn)==null))miss.push('invoer per batch');
  if(usable.some(i=>(i.batchOut??step.batchOut)==null))miss.push('uitvoer per batch');
  if(usable.some(i=>(i.batchHours??step.batchHours)==null))miss.push('batchduur');
  if(step.laborPerBatch==null)miss.push('personeelsuren per batch');
 }
 if(step.mode==='continu'||step.mode==='personeel'){
  if(step.ratePerHour==null)miss.push(step.mode==='continu'?'uitvoer per installatie-uur':'uitvoer per personeelsuur');
  if(step.inPerOut==null)miss.push('invoer per eenheid uitvoer');
  if(step.mode==='continu'&&step.laborPerHour==null)miss.push('personeelsuren per machine-uur');
 }
 return [...new Set(miss)];
}
// A readable overview of every incomplete step, shown in the management screen.
export function configIssues(config,tasks=[]){
 const out=[];
 for(const s of config.steps){
  const miss=missingFor(s,config.installations.filter(i=>i.stepId===s.id));
  if(miss.length)out.push(s.name+': '+miss.join(', ')+' ontbreekt.');
  if(s.task&&tasks.length&&!tasks.includes(s.task))out.push(s.name+': werkzaamheid "'+s.task+'" bestaat niet in Werkzaamheden beheren.');
  if((s.mode==='batch'||s.mode==='continu')&&!config.installations.some(i=>i.stepId===s.id))out.push(s.name+': koppel minstens één installatie.');
 }
 for(const r of config.routes)for(const x of r.steps){const b=config.steps.find(s=>s.id===x.stepId);for(const a of x.after){const p=config.steps.find(s=>s.id===a);if(p?.outUnit&&b?.inUnit&&factorBetween(config,p.outUnit,b.inUnit)===null)out.push(r.name+': omzetting van '+unitName(config,p.outUnit)+' naar '+unitName(config,b.inUnit)+' ontbreekt.');}
  if(x.after.length>1&&(!x.shares||Object.values(x.shares).some(v=>v==null)))out.push(r.name+' · '+(b?.name||'?')+': verdeling over de invoerstromen ontbreekt.');}
 return out;
}

// --- Analyse voor de configuratiehulp en de visuele route-editor ---
// Tegenstrijdige of overbodige gegevens: niet blokkerend, wel zichtbaar.
export function configConflicts(config,shiftHours=8){
 const out=[],name=id=>config.steps.find(s=>s.id===id)?.name||'?';
 // Omzettingen die via een tussenstap een ander resultaat geven dan rechtstreeks.
 for(const c of config.conversions)for(const mid of config.units){if(mid.id===c.from||mid.id===c.to)continue;
  const a=config.conversions.find(x=>x.from===c.from&&x.to===mid.id||x.to===c.from&&x.from===mid.id),b=config.conversions.find(x=>x.from===mid.id&&x.to===c.to||x.to===mid.id&&x.from===c.to);
  if(!a||!b)continue;const f1=a.from===c.from?a.factor:1/a.factor,f2=b.from===mid.id?b.factor:1/b.factor;
  if(Math.abs(f1*f2-c.factor)/c.factor>0.01)out.push('Omzettingen spreken elkaar tegen: 1 '+unitName(config,c.from)+' = '+round(c.factor)+' '+unitName(config,c.to)+', maar via '+mid.name+' = '+round(f1*f2)+'.');}
 for(const i of config.installations){const s=config.steps.find(x=>x.id===i.stepId);
  if(!s){if(i.stepId===null)out.push(i.name+': niet gekoppeld aan een processtap.');continue;}
  if(s.mode&&s.mode!=='batch'&&(i.batchIn!=null||i.batchOut!=null||i.batchHours!=null))out.push(i.name+': afwijkende batchwaarden worden genegeerd, want '+s.name+' is niet batchgewijs.');
  if(s.mode==='personeel')out.push(i.name+': gekoppeld aan handwerkstap '+s.name+'; installaties tellen daar niet mee.');
  if((i.batchHours??s.batchHours)>shiftHours)out.push(i.name+': één batch ('+round(i.batchHours??s.batchHours)+' u) duurt langer dan een dienst ('+round(shiftHours)+' u).');}
 for(const s of config.steps){
  if(s.mode==='batch'&&(s.ratePerHour!=null||s.laborPerHour!=null))out.push(s.name+': snelheid/personeel per uur zijn ingevuld maar worden bij batchgewijs niet gebruikt.');
  if(s.mode==='continu'&&(s.batchIn!=null||s.batchOut!=null||s.laborPerBatch!=null))out.push(s.name+': batchgegevens zijn ingevuld maar worden bij continu niet gebruikt.');
  if(s.inUnit&&s.inUnit===s.outUnit&&s.inPerOut!=null&&s.inPerOut<1)out.push(s.name+': minder invoer dan uitvoer in dezelfde eenheid (invoer per eenheid uitvoer '+round(s.inPerOut)+').');
  if(s.lossPercent!=null&&s.lossPercent>=50)out.push(s.name+': verlies van '+round(s.lossPercent)+'% is opvallend hoog. Controleer de waarde.');
  if(s.mode&&!config.routes.some(r=>r.steps.some(x=>x.stepId===s.id)))out.push(s.name+': komt in geen enkele route voor.');}
 for(const r of config.routes)for(const s of r.steps)if(s.after.length>1){const sh=s.shares;if(!sh||Object.values(sh).some(v=>v==null))out.push(r.name+' · '+name(s.stepId)+': verdeling over de invoerstromen ontbreekt.');}
 for(const p of config.products)if(!p.routes.length)out.push(p.name+': geen route.');
 return [...new Set(out)];
}
// Status per route: volledig te berekenen of niet, met de reden.
export function routeStatus(config){
 return config.routes.map(r=>{const reasons=[];
  for(const x of r.steps){const s=config.steps.find(y=>y.id===x.stepId);if(!s)continue;const miss=missingFor(s,config.installations.filter(i=>i.stepId===s.id&&i.active));if(miss.length)reasons.push(s.name+': '+miss.join(', '));
   if((s.mode==='batch'||s.mode==='continu')&&!config.installations.some(i=>i.stepId===s.id&&i.active))reasons.push(s.name+': geen installatie');
   for(const a of x.after){const p=config.steps.find(y=>y.id===a);if(p?.outUnit&&s.inUnit&&factorBetween(config,s.inUnit,p.outUnit)===null)reasons.push('omzetting '+unitName(config,p.outUnit)+' → '+unitName(config,s.inUnit));}
   if(x.after.length>1&&(!x.shares||Object.values(x.shares).some(v=>v==null)))reasons.push(s.name+': verdeling invoerstromen');}
  return {id:r.id,name:r.name,complete:!reasons.length,reasons:[...new Set(reasons)],products:config.products.filter(p=>p.routes.includes(r.id)).map(p=>p.name)};});
}
// Plaatsing van de route als graaf: kolom = diepte (langste pad vanaf een begin), rij binnen de kolom.
export function routeGraph(config,route){
 const depth=new Map();for(const s of route.steps)depth.set(s.stepId,s.after.length?Math.max(...s.after.map(a=>depth.get(a)??0))+1:0);
 const cols=new Map();const nodes=route.steps.map(s=>{const d=depth.get(s.stepId);const row=(cols.get(d)||0);cols.set(d,row+1);const st=config.steps.find(x=>x.id===s.stepId);
  return {id:s.stepId,name:st?.name||'?',mode:st?.mode||null,col:d,row,optional:s.optional,timing:s.timing,installations:config.installations.filter(i=>i.stepId===s.stepId).map(i=>({name:i.name,available:available(config,i,null)})),complete:st?!missingFor(st,config.installations.filter(i=>i.stepId===st.id)).length:false};});
 const edges=route.steps.flatMap(s=>s.after.map(a=>({from:a,to:s.stepId,share:s.after.length>1?(s.shares?.[a]??null):100,parallel:s.timing==='parallel'})));
 return {nodes,edges,columns:Math.max(1,...nodes.map(n=>n.col+1)),rows:Math.max(1,...cols.values())};
}
// Voorbeeldberekening per stap met de eigen ingestelde waarden (alleen als die bekend zijn).
export function stepExample(config,step){
 const inst=config.installations.filter(i=>i.stepId===step.id&&i.active),u=id=>unitName(config,id),keep=1-(step.lossPercent||0)/100;
 if(step.mode==='batch'){const i=inst[0]||{},bin=i.batchIn??step.batchIn,bout=i.batchOut??step.batchOut,bh=i.batchHours??step.batchHours;if(bin==null||bout==null||bh==null)return null;
  return 'Voorbeeld: 3 batches op '+(i.name||'één installatie')+' = '+round(3*bin)+' '+u(step.inUnit)+' in → '+round(3*bout*keep)+' '+u(step.outUnit)+' uit in '+round(3*bh)+' uur'+(step.laborPerBatch!=null?', '+round(3*step.laborPerBatch)+' personeelsuur':'')+'.';}
 if(step.mode==='continu'&&step.ratePerHour){const n=Math.max(1,inst.length);const q=round(step.ratePerHour*n*keep*2);return 'Voorbeeld: '+n+' installatie(s) × 2 uur × '+round(step.ratePerHour)+' = '+q+' '+u(step.outUnit)+(step.inPerOut!=null?', invoer '+round(q/keep*step.inPerOut)+' '+u(step.inUnit):'')+(step.laborPerHour!=null?', personeel '+round((step.laborBasis==='stap'?2:2*n)*step.laborPerHour)+' u':'')+'.';}
 if(step.mode==='personeel'&&step.ratePerHour)return 'Voorbeeld: 10 '+u(step.outUnit)+' ÷ '+round(step.ratePerHour)+' per personeelsuur = '+round(10/(step.ratePerHour*keep))+' personeelsuur.';
 return null;
}
// Stappen van de configuratiehulp met hun status.
export function wizard(config,tasks=[]){
 const issues=configIssues(config,tasks),status=routeStatus(config);
 const step=(id,title,explain,done,todo)=>({id,title,explain,done,todo});
 return [
  step('eenheden','1. Eenheden en omzettingen','Leg vast in welke eenheden de ploeg rekent (kg, bigbag, m³ …) en hoe ze in elkaar omrekenen. Alleen opgegeven verhoudingen; niets wordt aangenomen.',config.units.length>0&&!issues.some(x=>x.includes('omzetting')),config.units.length?issues.filter(x=>x.includes('omzetting')):['Voeg minstens één eenheid toe.']),
  step('stappen','2. Processtappen','Per stap: werkwijze, eenheden, snelheid of batchgegevens en personeelsuren. Verplichte velden hangen af van de werkwijze.',config.steps.length>0&&!config.steps.some(s=>missingFor(s,config.installations.filter(i=>i.stepId===s.id)).length),config.steps.length?config.steps.map(s=>[s,missingFor(s,config.installations.filter(i=>i.stepId===s.id))]).filter(([,m])=>m.length).map(([s,m])=>s.name+': '+m.join(', ')):['Voeg processtappen toe.']),
  step('installaties','3. Installaties','Koppel iedere installatie aan een stap. Een storing of "uit gebruik" haalt de installatie uit de berekening; alternatieve installaties van dezelfde stap nemen het werk over.',config.steps.filter(s=>s.mode==='batch'||s.mode==='continu').every(s=>config.installations.some(i=>i.stepId===s.id)),config.steps.filter(s=>(s.mode==='batch'||s.mode==='continu')&&!config.installations.some(i=>i.stepId===s.id)).map(s=>s.name+': geen installatie')),
  step('routes','4. Productieroutes','Leg vast welke stappen na elkaar, gelijktijdig, optioneel, vertakt of samenkomend zijn. De editor controleert op kringlopen.',config.routes.length>0&&status.every(r=>r.complete),config.routes.length?status.filter(r=>!r.complete).map(r=>r.name+': '+r.reasons.join('; ')):['Voeg een route toe.']),
  step('producten','5. Producten','Een product verwijst naar één of meer routes. Orders worden per product en route ingevoerd.',config.products.length>0,config.products.length?[]:['Voeg een product toe.']),
  step('controle','6. Controle','Volledige routes kunnen in de Dagorder worden doorgerekend en op de personeelsplanning worden toegepast.',status.some(r=>r.complete)&&config.products.some(p=>p.routes.some(id=>status.find(r=>r.id===id)?.complete)),status.some(r=>r.complete)?[]:['Nog geen enkele route is volledig.']),
 ];
}

// Calculate one day. lines: [{productId,routeId,quantity,unit,skip:[stepId],stock:{stepId:quantity in that step's output unit}}]
// Rekent per order terug vanaf de eindstap door de routegraaf (vertakken en samenkomen), daarna:
// - theoretische minimale doorlooptijd per order (alsof de order de installaties alleen gebruikt);
// - uitvoerbaar schema voor alle orders samen, zonder dat een installatie twee dingen tegelijk doet.
export function calculateProcess(config,lines,duration,day,tasks=[]){
 check(Number.isFinite(duration)&&duration>0&&duration<=24,'Controleer de dienstduur.');
 check(Array.isArray(lines)&&lines.length>0&&lines.length<=50,'Voeg één tot vijftig orderregels toe.');
 const issues=[],warnings=[],labor=new Map(),load=new Map(),orders=[],plans=[];
 const stepById=new Map(config.steps.map(s=>[s.id,s]));
 const installs=s=>config.installations.filter(i=>i.stepId===s.id);
 const u=id=>unitName(config,id);
 for(const [index,line] of lines.entries()){
  const label='Regel '+(index+1);
  const product=config.products.find(p=>p.id===line?.productId);check(product,label+': kies een product.');
  const route=config.routes.find(r=>r.id===line.routeId&&product.routes.includes(r.id));check(route,label+': kies een route van dit product.');
  const quantity=num(line.quantity,label+': hoeveelheid',{allowZero:false});check(quantity!==null,label+': vul de hoeveelheid in.');
  const skip=new Set(Array.isArray(line.skip)?line.skip:[]);
  for(const id of skip)check(route.steps.some(s=>s.stepId===id&&s.optional),label+': alleen optionele stappen kunnen worden overgeslagen.');
  // Graaf na overslaan: opvolgers van een overgeslagen stap nemen diens voorgangers over (met dezelfde verdeling).
  const nodes=new Map(route.steps.map(s=>[s.stepId,{...s,after:[...(s.after||[])],shares:s.shares?{...s.shares}:null}]));
  for(const id of skip){const x=nodes.get(id);nodes.delete(id);for(const n of nodes.values()){if(!n.after.includes(id))continue;const share=n.shares?.[id]??(n.after.length===1?100:null);n.after=n.after.filter(a=>a!==id);
   const before=n.after.length;n.shares=n.shares||(before===1?{[n.after[0]]:100}:{});
   for(const p of x.after){if(!n.after.includes(p))n.after.push(p);const ps=x.shares?.[p]??(x.after.length===1?100:null);n.shares[p]=share==null||ps==null?null:(n.shares[p]||0)+share*ps/100;}
   if(n.shares)for(const k of Object.keys(n.shares))if(!n.after.includes(k))delete n.shares[k];if(n.after.length<2)n.shares=null;}}
  const chain=topo([...nodes.values()]).map(s=>({...s,step:stepById.get(s.stepId)}));
  const succ=id=>chain.filter(n=>n.after.includes(id));
  const ends=chain.filter(n=>!succ(n.stepId).length);check(ends.length===1,label+': na het overslaan heeft de route geen eenduidige eindstap.');
  const last=ends[0].step;
  const result={product:product.name,route:route.name,quantity,unit:line.unit,steps:[],blocked:false,rawMaterials:[]};
  const need=new Map(),rows=new Map(),meta=new Map();
  if(!last.outUnit){issues.push(product.name+': uitvoereenheid van '+last.name+' ontbreekt.');result.blocked=true;}
  else{const f=line.unit?factorBetween(config,line.unit,last.outUnit):1;if(f===null){issues.push(product.name+': omzetting van '+u(line.unit)+' naar '+u(last.outUnit)+' ontbreekt.');result.blocked=true;}else need.set(last.id,quantity*f);}
  for(let i=chain.length-1;i>=0&&!result.blocked;i--){
   const node=chain[i],{step,timing}=node,list=installs(step),usable=list.filter(x=>available(config,x,day)),miss=missingFor(step,usable);
   if(miss.length){issues.push(product.name+' · '+step.name+': '+miss.join(', ')+' ontbreekt.');result.blocked=true;break;}
   const required=need.get(step.id)||0;
   const stock=num(line.stock?.[step.id],step.name+': voorraad')||0;
   const out=Math.max(0,required-stock),keep=1-(step.lossPercent||0)/100;
   const calc=['Benodigd: '+fmtN(required)+' '+u(step.outUnit)+(stock?' − tussenvoorraad '+fmtN(Math.min(stock,required))+' = '+fmtN(out):'')+' '+u(step.outUnit)+' te produceren.'];
   if(step.lossPercent)calc.push('Verlies '+fmtN(step.lossPercent)+'% → rendement '+fmtN(100-step.lossPercent)+'%: bruto '+fmtN(out/keep)+' '+u(step.outUnit)+' nodig.');
   const row={stepId:step.id,name:step.name,task:step.task,timing,after:node.after,requiredOut:round(required),stock:round(Math.min(stock,required)),produce:round(out),outUnit:step.outUnit,inUnit:step.inUnit,loss:step.lossPercent||0,yieldPercent:round(100-(step.lossPercent||0))};
   let input=0,hours=0,machine=[];const m={setup:0,cleanup:0,units:[],handDuration:0};
   if(out>0&&step.mode==='batch'){
    if(!usable.length){issues.push(product.name+' · '+step.name+': geen beschikbare installatie.');result.blocked=true;break;}
    // Whole batches; each batch goes to the installation that is free first (larger batch on a tie), so installations run side by side.
    const units=usable.map(x=>({name:x.name,bin:x.batchIn??step.batchIn,bout:(x.batchOut??step.batchOut)*keep,bh:x.batchHours??step.batchHours,used:(load.get(x.id)||0),id:x.id,batches:0})).sort((a,b)=>b.bout-a.bout);
    check(units.every(v=>v.bout>0&&v.bh>0&&v.bin>=0),step.name+': uitvoer per batch en batchduur moeten groter dan nul zijn.');
    let rest=out,over=0;
    const pick=fits=>units.filter(v=>!fits||v.used+v.bh<=duration+1e-9).sort((a,b)=>a.used-b.used||b.bout-a.bout)[0];
    while(rest>1e-9){let v=pick(true);if(!v){v=pick(false);over++;}v.batches++;v.used+=v.bh;rest-=v.bout;input+=v.bin;if(units.reduce((n,x)=>n+x.batches,0)>5000)check(false,step.name+': meer dan 5000 batches. Controleer de hoeveelheden.');}
    for(const v of units){if(v.batches){load.set(v.id,v.used);machine.push({name:v.name,batches:v.batches,hours:round(v.batches*v.bh)});m.units.push({id:v.id,name:v.name,batches:v.batches,bh:v.bh});}}
    row.batches=units.reduce((n,v)=>n+v.batches,0);row.overflow=over;
    hours=row.batches*step.laborPerBatch;
    row.duration=round(Math.max(0,...units.map(v=>v.batches*v.bh)));row.first=Math.min(...units.filter(v=>v.batches).map(v=>v.bh));
    calc.push(fmtN(out)+' '+u(step.outUnit)+' in hele batches: '+m.units.map(v=>v.name+' '+v.batches+'× ('+fmtN(units.find(x=>x.id===v.id).bout)+' per batch, '+fmtN(v.bh)+' u)').join(', ')+' = '+row.batches+' batch(es), invoer '+fmtN(input)+' '+u(step.inUnit)+'.');
    calc.push('Personeel: '+row.batches+' batch(es) × '+fmtN(step.laborPerBatch)+' u = '+fmtN(hours)+' u.');
    if(over)warnings.push(step.name+': '+over+' batch(es) passen niet binnen de dienst op de beschikbare installaties.');
   }else if(out>0&&step.mode==='continu'){
    if(!usable.length){issues.push(product.name+' · '+step.name+': geen beschikbare installatie.');result.blocked=true;break;}
    check(step.ratePerHour>0,step.name+': uitvoer per installatie-uur moet groter dan nul zijn.');
    const machineHours=out/(step.ratePerHour*keep);input=out/keep*step.inPerOut;
    const per=machineHours/usable.length;for(const x of usable){load.set(x.id,(load.get(x.id)||0)+per);machine.push({name:x.name,hours:round(per)});m.units.push({id:x.id,name:x.name,hours:per});}
    row.machineHours=round(machineHours);row.duration=round(per);row.first=0;
    hours=step.laborBasis==='stap'?per*step.laborPerHour:machineHours*step.laborPerHour;
    calc.push(fmtN(out/keep)+' '+u(step.outUnit)+' ÷ '+fmtN(step.ratePerHour)+' per installatie-uur = '+fmtN(machineHours)+' machine-uur; verdeeld over '+usable.length+' installatie(s) = '+fmtN(per)+' u elk.');
    calc.push('Invoer: '+fmtN(out/keep)+' × '+fmtN(step.inPerOut)+' = '+fmtN(input)+' '+u(step.inUnit)+'.');
    calc.push('Personeel: '+(step.laborBasis==='stap'?fmtN(per)+' u stapduur (één bezetting voor alle installaties)':fmtN(machineHours)+' machine-uur')+' × '+fmtN(step.laborPerHour)+' = '+fmtN(hours)+' u.');
   }else if(out>0&&step.mode==='personeel'){
    check(step.ratePerHour>0,step.name+': uitvoer per personeelsuur moet groter dan nul zijn.');
    hours=out/(step.ratePerHour*keep);input=out/keep*step.inPerOut;row.duration=step.crew?round(hours/step.crew):0;row.first=0;m.handDuration=step.crew?hours/step.crew:null;
    calc.push(fmtN(out/keep)+' '+u(step.outUnit)+' ÷ '+fmtN(step.ratePerHour)+' per personeelsuur = '+fmtN(hours)+' u; invoer '+fmtN(input)+' '+u(step.inUnit)+'.'+(step.crew?' Doorlooptijd met '+fmtN(step.crew)+' personen: '+fmtN(hours/step.crew)+' u.':' Doorlooptijd onbekend (aantal personen tegelijk niet ingesteld).'));
    if(!step.crew)warnings.push(product.name+' · '+step.name+': doorlooptijd van handwerk onbekend; vul "aantal personen tegelijk" in.');
   }else if(out<=0)calc.push('Niets te produceren: de tussenvoorraad dekt de behoefte.');
   if(out>0&&(step.setupHours||step.cleanupHours)){hours+=(step.setupHours||0)+(step.cleanupHours||0);m.setup=step.setupHours||0;m.cleanup=step.cleanupHours||0;calc.push('Voorbereiding '+fmtN(m.setup)+' u + reiniging '+fmtN(m.cleanup)+' u opgeteld.');}
   row.input=round(input);row.laborHours=round(hours);row.installations=machine;row.calc=calc;
   if(hours>0)labor.set(step.task,(labor.get(step.task)||0)+hours);
   rows.set(step.id,row);meta.set(step.id,m);
   // Invoer verdelen over de voorgaande stappen (samenkomende stromen) in hun uitvoereenheid.
   if(!node.after.length){if(input>0)result.rawMaterials.push({step:step.name,quantity:round(input),unit:step.inUnit});continue;}
   for(const pid of node.after){
    const prev=stepById.get(pid),share=node.after.length===1?100:node.shares?.[pid];
    if(share==null){issues.push(product.name+' · '+step.name+': verdeling over de invoerstromen ontbreekt.');result.blocked=true;break;}
    if(!prev.outUnit){issues.push(product.name+' · '+prev.name+': uitvoereenheid ontbreekt.');result.blocked=true;break;}
    if(!step.inUnit){issues.push(product.name+' · '+step.name+': invoereenheid ontbreekt.');result.blocked=true;break;}
    const f=factorBetween(config,step.inUnit,prev.outUnit);if(f===null){issues.push(product.name+': omzetting van '+u(step.inUnit)+' naar '+u(prev.outUnit)+' ontbreekt.');result.blocked=true;break;}
    need.set(pid,(need.get(pid)||0)+input*share/100*f);
    if(node.after.length>1)calc.push('Invoerstroom uit '+prev.name+': '+fmtN(share)+'% = '+fmtN(input*share/100*f)+' '+u(prev.outUnit)+'.');
   }
  }
  result.steps=chain.map(n=>rows.get(n.stepId)).filter(Boolean);
  if(!result.blocked){plans.push({result,chain,rows,meta});result.leadTime=round(schedule([{chain,rows,meta}],new Map())[0].end);}
  orders.push(result);
 }
 // Uitvoerbaar schema: orders in volgorde van invoer, gedeelde installaties nooit tegelijk.
 const timeline=[];
 if(plans.length){const ends=schedule(plans,new Map(),timeline);ends.forEach((e,i)=>{plans[i].result.scheduledEnd=round(e.end);if(e.unknown)plans[i].result.scheduleNote='Doorlooptijd van handwerk onbekend (aantal personen ontbreekt).';});
  const makespan=Math.max(...ends.map(e=>e.end));
  for(const p of plans)if(p.result.leadTime>duration+1e-9)warnings.push(p.result.product+': minimale doorlooptijd '+round(p.result.leadTime)+' uur bij een dienst van '+round(duration)+' uur.');
  if(makespan>duration+1e-9&&plans.length>1)warnings.push('Uitvoerbaar schema voor alle orders samen: '+round(makespan)+' uur bij een dienst van '+round(duration)+' uur.');}
 const capacity=config.steps.filter(s=>s.mode==='batch'||s.mode==='continu').map(s=>{const usable=installs(s).filter(x=>available(config,x,day));const needed=usable.reduce((n,x)=>n+(load.get(x.id)||0),0),avail=usable.length*duration;return {step:s.name,needed:round(needed),available:round(avail),utilization:avail?round(needed/avail*100):needed?null:0,down:installs(s).filter(x=>!available(config,x,day)).map(x=>x.name+(x.outage?' ('+x.outage.reason+')':' (uit)'))};}).filter(c=>c.needed>0||c.down.length);
 for(const c of capacity)if(c.needed>c.available+1e-9)warnings.push(c.step+': '+round(c.needed-c.available)+' machine-uren tekort.');
 const bottleneck=capacity.filter(c=>c.needed>0).sort((a,b)=>(b.utilization??Infinity)-(a.utilization??Infinity))[0]?.step||null;
 for(const task of labor.keys())if(tasks.length&&!tasks.includes(task))issues.push('Werkzaamheid "'+task+'" bestaat niet in Werkzaamheden beheren.');
 const needs=Object.fromEntries([...labor].map(([t,h])=>[t,Math.ceil(h*100-1e-7)/100]));
 const raw=new Map();for(const o of orders)for(const r of o.rawMaterials||[]){const k=r.step+'|'+r.unit;raw.set(k,{step:r.step,unit:r.unit,quantity:round((raw.get(k)?.quantity||0)+r.quantity)});}
 return {canApply:!issues.length&&orders.every(o=>!o.blocked),needs,orders,capacity,bottleneck,schedule:timeline,makespan:timeline.length?round(Math.max(...timeline.map(x=>x.end))):null,rawMaterials:[...raw.values()],issues:[...new Set(issues)],warnings:[...new Set(warnings)],
  disclaimer:'Hulpmiddel voor productie- en personeelsplanning. Geen gevalideerde procesveiligheidsinstructie en geen machinebesturing.'};
}
const fmtN=v=>Number(round(v)).toLocaleString('nl-NL',{maximumFractionDigits:3});
// Plaatst stappen op tijdlijnen per installatie. Een stap start als al zijn voorgangers klaar zijn
// (of, bij 'gelijktijdig', zodra hun eerste batch klaar is). Een installatie doet nooit twee dingen tegelijk.
function schedule(plans,free,timeline=null){
 return plans.map((p,orderIndex)=>{
  const end=new Map(),firstEnd=new Map();let unknown=false;
  for(const n of p.chain){const row=p.rows.get(n.stepId);if(!row)continue;const m=p.meta.get(n.stepId);
   const earliest=Math.max(0,...n.after.filter(a=>end.has(a)).map(a=>n.timing==='parallel'?firstEnd.get(a):end.get(a)));
   const begin=earliest+(m.setup||0);let stepEnd=begin,first=Infinity;
   for(const v of m.units){const hrs=v.batches?v.batches*v.bh:v.hours;const start=Math.max(free.get(v.id)||0,begin),stop=start+hrs;free.set(v.id,stop);stepEnd=Math.max(stepEnd,stop);first=Math.min(first,start+(v.bh||hrs));
    if(timeline)timeline.push({installation:v.name,order:orderIndex+1,product:p.result.product,step:row.name,start:round(start),end:round(stop)});}
   if(!m.units.length){if(m.handDuration==null&&row.produce>0)unknown=true;stepEnd=begin+(m.handDuration||0);first=stepEnd;}
   stepEnd+=m.cleanup||0;end.set(n.stepId,stepEnd);firstEnd.set(n.stepId,first===Infinity?stepEnd:first);
   row.start=round(earliest);row.end=round(stepEnd);}
  return {end:Math.max(0,...end.values()),unknown};
 });
}

// Template with only the values the ploeg supplied (16 December 2026). Everything else stays empty on purpose.
export function ploegBTemplate(){
 const units=[{id:'u-kg',name:'kg',kind:'massa'},{id:'u-bb',name:'Bigbag (BB)',kind:'aantal'},{id:'u-m3',name:'m³',kind:'volume'}];
 const conversions=[{id:'c-bb-kg',from:'u-bb',to:'u-kg',factor:650,note:'Opgegeven: bigbag van 650 kg.'}];
 const blank=Object.fromEntries(NUMERIC.map(k=>[k,null]));
 const steps=[
  {...blank,id:'s-autoclaven',name:'Autoclaven',task:'Autoclaven',mode:'batch',inUnit:null,outUnit:null,note:'Invoer, uitvoer, batchduur en personeelsuren nog instellen.'},
  {...blank,id:'s-centrifuges',name:'Centrifuges',task:'Centrifuges',mode:'continu',inUnit:null,outUnit:'u-bb',ratePerHour:0.7,note:'Opgegeven: 4 centrifuges maken 7 BB in 2,5 uur = 0,7 BB per centrifuge-uur. Vloeibare invoer en personeelsuren nog instellen.'},
  {...blank,id:'s-mengtanks',name:'Mengtanks',task:'Mengtanks',mode:'batch',inUnit:'u-bb',outUnit:'u-m3',batchIn:7,batchOut:2.5,note:'Opgegeven: 7 BB per tankje, ongeveer 2,5 m³ per tankje. Batchduur en personeelsuren nog instellen.'},
  // Jackering receives liquid product after the mixing tanks or product straight from the centrifuges; those inputs differ, so two steps share the task.
  {...blank,id:'s-jackering',name:'Jackering (na mengtanks)',task:'Jackering',mode:null,inUnit:null,outUnit:null,note:'Werkwijze en gegevens nog instellen.'},
  {...blank,id:'s-jackering-direct',name:'Jackering (direct)',task:'Jackering',mode:null,inUnit:null,outUnit:null,note:'Rechtstreeks vanaf de centrifuges. Werkwijze en gegevens nog instellen.'}
 ];
 const inst=(id,name,stepId,active=true,outage=null)=>({id,name,stepId,active,outage,batchIn:null,batchOut:null,batchHours:null,note:''});
 const installations=[inst('i-ac-groot','Autoclaaf groot','s-autoclaven'),inst('i-ac-klein-1','Autoclaaf klein 1','s-autoclaven'),inst('i-ac-klein-2','Autoclaaf klein 2','s-autoclaven',true,{reason:'Buiten werking',until:null}),
  ...[1,2,3,4].map(n=>inst('i-centrifuge-'+n,'Centrifuge '+n,'s-centrifuges')),...['A','C','E'].map(x=>inst('i-mengtank-'+x.toLowerCase(),'Mengtank '+x,'s-mengtanks'))];
 const routes=[
  {id:'r-mengtanks',name:'Via mengtanks',steps:[{stepId:'s-autoclaven',optional:false,timing:'na'},{stepId:'s-centrifuges',optional:false,timing:'na'},{stepId:'s-mengtanks',optional:false,timing:'na'},{stepId:'s-jackering',optional:true,timing:'na'}]},
  {id:'r-direct',name:'Direct naar jackering',steps:[{stepId:'s-autoclaven',optional:false,timing:'na'},{stepId:'s-centrifuges',optional:false,timing:'na'},{stepId:'s-jackering-direct',optional:false,timing:'na'}]}
 ];
 return {units,conversions,steps,installations,routes,products:[]};
}

// Handmatige correctie van de berekende personeelsuren (P7.4; zelfde regels als de oude productieplanning):
// alleen binnen het percentage dat de hoofdbeheerder instelt (standaard 0 = uit), met een apart recht en een reden.
// De berekende waarde blijft naast de correctie bewaard.
export const PROCESS_CORRECTION_MAX=50;
export function applyProcessCorrection(result,corrections,reason,limit,actor,now){
 check(Number.isInteger(limit)&&limit>0,'Handmatige correctie is niet ingeschakeld.');
 check(corrections&&typeof corrections==='object'&&!Array.isArray(corrections),'Ongeldige correctie.');
 const needs={...result.needs};let changed=false;
 for(const [task,value] of Object.entries(corrections)){
  check(Object.hasOwn(needs,task),'Onbekende werkzaamheid: '+String(task).slice(0,60)+'.');
  check(typeof value==='number'&&Number.isFinite(value)&&value>=0,'Ongeldige uren voor '+task+'.');
  const base=result.needs[task],low=Math.round(base*(100-limit))/100,high=Math.round(base*(100+limit))/100,v=Math.round(value*100)/100;
  check(v>=low-1e-9&&v<=high+1e-9,task+': toegestaan is '+low+' tot '+high+' uur.');
  if(v!==base){needs[task]=v;changed=true;}
 }
 if(!changed)return result;
 const why=typeof reason==='string'?reason.trim():'';
 check(why.length>=3&&why.length<=200,'Geef een reden van 3 tot 200 tekens voor de correctie.');
 return {...result,needs,computedNeeds:result.needs,correction:{reason:why,actor:String(actor||'Onbekend').slice(0,100),at:now,limit}};
}
// Opgeslagen gegevens van oudere versies in het geheugen naar het huidige formaat brengen.
// - P3 (16-12-2026): routes zonder 'after' (rechte keten in lijstvolgorde), stappen zonder 'laborBasis' en 'crew'.
// - Gemengde routes: een stap zonder 'after' in een route met 'after' is een beginstap (zoals normalizeConfig).
// Niets wordt weggeschreven of weggelaten: onbekende velden en instellingen (zoals correctionLimit) blijven staan.
// Pas bij de volgende wijziging door een beheerder wordt het huidige formaat opgeslagen.
export function upgradeConfig(stored){
 const src=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
 const list=k=>Array.isArray(src[k])?src[k].filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
 const steps=list('steps').map(st=>{const out={...st};for(const k of NUMERIC)if(out[k]===undefined)out[k]=null;
  if(!Object.hasOwn(LABOR_BASIS,out.laborBasis))out.laborBasis='machine';if(out.mode===undefined||out.mode==='')out.mode=null;return out;});
 const installations=list('installations').map(i=>({...i,stepId:i.stepId||null,active:i.active!==false,outage:i.outage&&typeof i.outage==='object'?i.outage:null}));
 const routes=list('routes').map(route=>{
  const raw=Array.isArray(route.steps)?route.steps.filter(x=>x&&typeof x==='object'):[];
  const graph=raw.some(x=>Array.isArray(x.after));
  return {...route,steps:raw.map((x,i)=>{
   const after=graph?(Array.isArray(x.after)?[...new Set(x.after)]:[]):(i?[raw[i-1].stepId]:[]);
   const shares=after.length>1&&x.shares&&typeof x.shares==='object'?x.shares:null;
   return {...x,optional:x.optional===true,after,shares,timing:after.length&&Object.hasOwn(TIMINGS,x.timing)?x.timing:'na'};
  })};
 });
 const products=list('products').map(p=>({...p,routes:Array.isArray(p.routes)?p.routes:[]}));
 return {...src,units:list('units'),conversions:list('conversions'),steps,installations,routes,products};
}
// Gegevens van andere onderdelen (werkzaamheden, dienstinstellingen) alleen lezen; onleesbaar = niet beschikbaar.
const readJSON=(row,fallback,ok)=>{try{const v=JSON.parse(row?.value);return ok(v)?v:fallback;}catch{return fallback;}};
export async function readProcess(db){
 const row=await db.prepare('SELECT value,version FROM planner_data WHERE key=?').bind(PROCESS_KEY).first();
 if(!row)return {config:emptyConfig(),days:{},version:'0'};
 const v=JSON.parse(row.value)||{};
 const days=v.days&&typeof v.days==='object'&&!Array.isArray(v.days)?v.days:{};
 return {config:upgradeConfig(v.config??(Array.isArray(v.steps)?v:{})),days,version:String(row.version)};
}
export async function processDemand(db){
 const {days}=await readProcess(db);
 return Object.fromEntries(Object.entries(days).filter(([,x])=>x&&typeof x==='object'&&x.needs&&typeof x.needs==='object').map(([d,x])=>[d,{needs:x.needs,warnings:Array.isArray(x.warnings)?x.warnings:[],source:'proces'}]));
}
export function processEnabled(env){return env.PB_TEST_MODE===true||env.PB_PROCESS_ENABLED==='1';}

export async function processRequest(request,env,permit,url,{parseBody,respond,csrfOK,scheduledServer,pbShiftLocks,actor='',owner=false}){
 if(!processEnabled(env))return respond({error:'Niet beschikbaar.'},404);
 if(!permit('productie.proces_bekijken'))return respond({error:'Geen toegang tot procesbeheer.'},403);
 const db=env.DB,data=await readProcess(db);
 const tasksRow=await db.prepare("SELECT value FROM planner_data WHERE key='tasks'").first(),tasks=readJSON(tasksRow,[],Array.isArray).filter(t=>typeof t==='string');
 const can={steps:permit(MANAGE.step),stepsDelete:permit(REMOVE.step),installations:permit(MANAGE.installation),installationsDelete:permit(REMOVE.installation),outage:permit('productie.storingen'),routes:permit(MANAGE.route),routesDelete:permit(REMOVE.route),products:permit(MANAGE.product),productsDelete:permit(REMOVE.product),units:permit(MANAGE.unit),unitsDelete:permit(REMOVE.unit),calculate:permit('productie.orders_berekenen'),apply:permit('productie.orders_toepassen'),correct:permit('planning.productie_correctie')&&(Number(data.config.correctionLimit)||0)>0,correctionPolicy:owner};
 const day=url.searchParams.get('date')||'';
 const shiftHours=await (async()=>{const row=await db.prepare("SELECT value FROM planner_data WHERE key='settings'").first();const cfg=readJSON(row,{},v=>v&&typeof v==='object');const t=['morning','afternoon','night'].map(x=>{const [h,m]=String(cfg[x]||['06:00','14:00','22:00'][['morning','afternoon','night'].indexOf(x)]).split(':').map(Number);return h*60+m;});return ((t[1]-t[0]+1440)%1440)/60||8;})();
 const info=()=>({version:data.version,config:data.config,issues:configIssues(data.config,tasks),conflicts:configConflicts(data.config,shiftHours),routeStatus:routeStatus(data.config),graphs:Object.fromEntries(data.config.routes.map(r=>[r.id,routeGraph(data.config,r)])),examples:Object.fromEntries(data.config.steps.map(s=>[s.id,stepExample(data.config,s)])),wizard:wizard(data.config,tasks),fieldHelp:FIELD_HELP,laborBasis:LABOR_BASIS,day:day&&data.days[day]||null,days:Object.keys(data.days).sort(),can,tasks,modes:MODES,unitKinds:UNIT_KINDS,timings:TIMINGS});
 if(request.method==='GET')return respond(info());
 if(request.method!=='POST')return respond({error:'Methode niet toegestaan.'},405);
 if(!csrfOK(request,url))return respond({error:'Ongeldige herkomst.'},403);
 const body=await parseBody(request),action=body?.action;
 const config=structuredClone(data.config);
 const deny=()=>respond({error:'Geen recht voor deze handeling.'},403);
 try{
  if(action==='save'){
   const list=ENTITY[body.entity];if(!list)return respond({error:'Onbekend onderdeel.'},400);
   if(!permit(MANAGE[body.entity]))return deny();
   const item=normalizeItem(body.entity,{...body.item,id:body.item?.id||crypto.randomUUID().slice(0,18)},config);
   const i=config[list].findIndex(x=>x.id===item.id);
   if(body.entity==='installation'&&i>=0&&JSON.stringify(config[list][i].outage)!==JSON.stringify(item.outage)&&!permit('productie.storingen'))return deny();
   if(body.entity==='installation'&&i<0&&item.outage&&!permit('productie.storingen'))return deny();
   if(i>=0)config[list][i]=item;else config[list].push(item);
  }else if(action==='routePreview'){
   if(!permit(MANAGE.route))return deny();
   const route=normalizeItem('route',{...body.item,id:body.item?.id||'preview',name:body.item?.name||'Voorbeeld'},{...config,routes:config.routes.filter(r=>r.id!==body.item?.id)});
   return respond({graph:routeGraph(config,route),route});
  }else if(action==='delete'){
   const list=ENTITY[body.entity];if(!list)return respond({error:'Onbekend onderdeel.'},400);
   if(!permit(REMOVE[body.entity]))return deny();
   if(!config[list].some(x=>x.id===body.id))return respond({error:'Niet gevonden.'},404);
   const used=usage(config,body.entity,body.id);if(used.length)return respond({error:'Nog in gebruik door '+used.slice(0,5).join(', ')+'. Pas dat eerst aan.'},409);
   config[list]=config[list].filter(x=>x.id!==body.id);
  }else if(action==='order'){
   if(!permit(MANAGE.step))return deny();
   check(Array.isArray(body.ids)&&body.ids.length===config.steps.length&&new Set(body.ids).size===body.ids.length&&body.ids.every(id=>config.steps.some(s=>s.id===id)),'Ongeldige volgorde.');
   config.steps=body.ids.map(id=>config.steps.find(s=>s.id===id));
  }else if(action==='outage'){
   if(!permit('productie.storingen'))return deny();
   const inst=config.installations.find(x=>x.id===body.id);if(!inst)return respond({error:'Niet gevonden.'},404);
   inst.outage=body.out?{reason:text(body.reason,'Reden van de storing',120),until:date(body.until)}:null;
  }else if(action==='template'){
   if(![MANAGE.step,MANAGE.installation,MANAGE.route,MANAGE.unit].every(permit))return deny();
   if(['units','conversions','steps','installations','routes','products'].some(k=>config[k].length))return respond({error:'Het procesbeheer bevat al gegevens. Het startproces kan alleen in een leeg procesbeheer worden geladen.'},409);
   Object.assign(config,normalizeConfig(ploegBTemplate()));
  }else if(action==='correction-policy'){
   if(!owner)return respond({error:'Alleen de hoofdbeheerder stelt de correctiegrens in.'},403);
   const limit=Number(body.limit);check(Number.isInteger(limit)&&limit>=0&&limit<=PROCESS_CORRECTION_MAX,'Grens moet een geheel percentage van 0 tot '+PROCESS_CORRECTION_MAX+' zijn.');
   if(limit)config.correctionLimit=limit;else delete config.correctionLimit;
  }else if(['preview','apply','reset'].includes(action)){
   const k=scheduledServer(day);if(k<0||k>2)return respond({error:'Kies een werkdag.'},400);
   if(action==='preview'&&!permit('productie.orders_berekenen'))return deny();
   if(action!=='preview'&&!permit('productie.orders_toepassen'))return deny();
   await pbShiftLocks(db);
   if(action!=='preview'&&await db.prepare('SELECT 1 FROM pb_shift_locks WHERE key=?').bind('session/'+day+'_'+k).first())return respond({error:'Deze dienst is afgesloten.'},409);
   if(action==='reset'){delete data.days[day];}
   else{
    const row=await db.prepare("SELECT value FROM planner_data WHERE key='settings'").first(),cfg=readJSON(row,{},v=>v&&typeof v==='object');
    const t=['morning','afternoon','night'].map((x,i)=>{const [h,m]=String(cfg[x]||['06:00','14:00','22:00'][i]).split(':').map(Number);return h*60+m;});
    const result=calculateProcess(config,body.lines,((t[(k+1)%3]-t[k]+1440)%1440)/60,day,tasks);
    if(action==='preview')return respond({result});
    if(!result.canApply)return respond({error:'De berekening is onvolledig. Vul eerst de ontbrekende gegevens in.',result},409);
    if(JSON.stringify(result)!==JSON.stringify(body.preview))return respond({error:'De gegevens zijn intussen gewijzigd. Bereken opnieuw.'},409);
    let saved=result;
    if(body.corrections!==undefined&&body.corrections!==null){
     if(!permit('planning.productie_correctie'))return deny();
     saved=applyProcessCorrection(result,body.corrections,body.reason,Number(data.config.correctionLimit)||0,actor,Date.now());
    }
    data.days[day]={...saved,lines:body.lines,appliedBy:String(actor||'Onbekend').slice(0,100),appliedAt:Date.now()};
   }
  }else return respond({error:'Onbekende handeling.'},400);
 }catch(e){if(e instanceof ProcessError)return respond({error:e.message},400);throw e;}
 if(String(body.version)!==data.version)return respond({error:'Het procesbeheer is intussen gewijzigd. Open het opnieuw.'},409);
 const value=JSON.stringify({config:['preview','apply','reset'].includes(action)?data.config:config,days:data.days});
 if(new TextEncoder().encode(value).length>900000)return respond({error:'Opslaglimiet bereikt.'},413);
 const write=await db.prepare('INSERT INTO planner_data(key,value,version) SELECT ?,?,1 WHERE ?=0 ON CONFLICT(key) DO NOTHING RETURNING key').bind(PROCESS_KEY,value,Number(data.version)).all();
 if(!write.results.length){const up=await db.prepare('UPDATE planner_data SET value=?,version=version+1 WHERE key=? AND version=? RETURNING key').bind(value,PROCESS_KEY,Number(data.version)).all();if(!up.results.length)return respond({error:'Het procesbeheer is intussen gewijzigd. Open het opnieuw.'},409);}
 if(!['preview','apply','reset'].includes(action))data.config=config;
 data.version=String(Number(data.version)+1);
 return respond(info());
}
