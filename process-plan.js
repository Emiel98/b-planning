// Configurable process management (P3, version 2). Quantities and ratios come only from the main administrator's
// configuration; nothing is assumed. Missing values produce a clear issue and block applying the calculation.
// Storage: planner_data key 'pb_process_v2' = {config, days}. Days feed the personnel planning as hours per task.

export const PROCESS_KEY='pb_process_v2';
export const MODES={batch:'Batchgewijs (installatie)',continu:'Continu (installatie)',personeel:'Handwerk (personeel)'};
export const UNIT_KINDS={massa:'Massa',volume:'Volume',aantal:'Aantal',overig:'Overig'};
export const TIMINGS={na:'Na de vorige stap',parallel:'Gelijktijdig, start na eerste batch'};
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
const NUMERIC=['batchIn','batchOut','batchHours','ratePerHour','inPerOut','lossPercent','laborPerBatch','laborPerHour','setupHours','cleanupHours'];
const round=n=>Math.round(n*1000)/1000;
class ProcessError extends Error{}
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
  const step={id,name,task:text(raw.task,'Werkzaamheid voor de personeelsplanning',120,false),mode:raw.mode||null,inUnit:unit(raw.inUnit,'Invoereenheid'),outUnit:unit(raw.outUnit,'Uitvoereenheid'),note:text(raw.note,'Toelichting',300,false)};
  for(const k of NUMERIC)step[k]=num(raw[k],k,{max:k==='lossPercent'?99:1e9});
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
  const steps=raw.steps.map((s,i)=>{check(config.steps.some(x=>x.id===s?.stepId),'Route: kies bestaande processtappen.');check(!seen.has(s.stepId),'Een stap komt maar één keer voor in een route.');seen.add(s.stepId);check(!s.timing||Object.hasOwn(TIMINGS,s.timing),'Ongeldige volgorde.');return {stepId:s.stepId,optional:s.optional===true,timing:i===0?'na':s.timing||'na'};});
  check(!steps[steps.length-1].optional||steps.some(s=>!s.optional),'Een route heeft minstens één verplichte stap.');
  return {id,name,steps};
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
 for(const r of config.routes){
  const steps=r.steps.map(x=>config.steps.find(s=>s.id===x.stepId));
  for(let i=1;i<steps.length;i++){const a=steps[i-1],b=steps[i];if(a?.outUnit&&b?.inUnit&&factorBetween(config,a.outUnit,b.inUnit)===null)out.push(r.name+': omzetting van '+unitName(config,a.outUnit)+' naar '+unitName(config,b.inUnit)+' ontbreekt.');}
 }
 return out;
}

// Calculate one day. lines: [{productId,routeId,quantity,unit,skip:[stepId],stock:{stepId:quantity in that step's output unit}}]
export function calculateProcess(config,lines,duration,day,tasks=[]){
 check(Number.isFinite(duration)&&duration>0&&duration<=24,'Controleer de dienstduur.');
 check(Array.isArray(lines)&&lines.length>0&&lines.length<=50,'Voeg één tot vijftig orderregels toe.');
 const issues=[],warnings=[],labor=new Map(),load=new Map(),orders=[];
 const stepById=new Map(config.steps.map(s=>[s.id,s]));
 const installs=s=>config.installations.filter(i=>i.stepId===s.id);
 for(const [index,line] of lines.entries()){
  const label='Regel '+(index+1);
  const product=config.products.find(p=>p.id===line?.productId);check(product,label+': kies een product.');
  const route=config.routes.find(r=>r.id===line.routeId&&product.routes.includes(r.id));check(route,label+': kies een route van dit product.');
  const quantity=num(line.quantity,label+': hoeveelheid',{allowZero:false});check(quantity!==null,label+': vul de hoeveelheid in.');
  const skip=new Set(Array.isArray(line.skip)?line.skip:[]);
  for(const id of skip)check(route.steps.some(s=>s.stepId===id&&s.optional),label+': alleen optionele stappen kunnen worden overgeslagen.');
  const chain=route.steps.filter(s=>!skip.has(s.stepId)).map(s=>({...s,step:stepById.get(s.stepId)}));
  const last=chain[chain.length-1].step;
  const result={product:product.name,route:route.name,quantity,unit:line.unit,steps:[],blocked:false};
  let need=null;
  if(!last.outUnit){issues.push(product.name+': uitvoereenheid van '+last.name+' ontbreekt.');result.blocked=true;}
  else{const f=line.unit?factorBetween(config,line.unit,last.outUnit):1;if(f===null){issues.push(product.name+': omzetting van '+unitName(config,line.unit)+' naar '+unitName(config,last.outUnit)+' ontbreekt.');result.blocked=true;}else need=quantity*f;}
  for(let i=chain.length-1;i>=0&&!result.blocked;i--){
   const {step,timing}=chain[i],list=installs(step),usable=list.filter(x=>available(config,x,day)),miss=missingFor(step,usable);
   if(miss.length){issues.push(product.name+' · '+step.name+': '+miss.join(', ')+' ontbreekt.');result.blocked=true;break;}
   const stock=num(line.stock?.[step.id],step.name+': voorraad')||0;
   const out=Math.max(0,need-stock),keep=1-(step.lossPercent||0)/100;
   const row={stepId:step.id,name:step.name,task:step.task,timing,requiredOut:round(need),stock:round(Math.min(stock,need)),produce:round(out),outUnit:step.outUnit,inUnit:step.inUnit,loss:step.lossPercent||0};
   let input=0,hours=0,machine=[];
   if(out>0&&step.mode==='batch'){
    if(!usable.length){issues.push(product.name+' · '+step.name+': geen beschikbare installatie.');result.blocked=true;break;}
    // Largest output first, whole batches only. Batches beyond the shift are counted and reported.
    const units=usable.map(x=>({name:x.name,bin:x.batchIn??step.batchIn,bout:(x.batchOut??step.batchOut)*keep,bh:x.batchHours??step.batchHours,used:(load.get(x.id)||0),id:x.id,batches:0})).sort((a,b)=>b.bout-a.bout);
    check(units.every(u=>u.bout>0&&u.bh>0&&u.bin>=0),step.name+': uitvoer per batch en batchduur moeten groter dan nul zijn.');
    let rest=out,over=0;
    // Each batch goes to the installation that is free first (larger batch on a tie), so installations run side by side.
    const pick=fits=>units.filter(u=>!fits||u.used+u.bh<=duration+1e-9).sort((a,b)=>a.used-b.used||b.bout-a.bout)[0];
    while(rest>1e-9){let u=pick(true);if(!u){u=pick(false);over++;}u.batches++;u.used+=u.bh;rest-=u.bout;input+=u.bin;}
    for(const u of units){if(u.batches){load.set(u.id,u.used);machine.push({name:u.name,batches:u.batches,hours:round(u.batches*u.bh)});}}
    row.batches=units.reduce((n,u)=>n+u.batches,0);row.overflow=over;
    hours=row.batches*step.laborPerBatch;
    row.duration=round(Math.max(0,...units.map(u=>u.batches*u.bh)));if(row.batches>5000)check(false,step.name+': meer dan 5000 batches. Controleer de hoeveelheden.');row.first=Math.min(...units.filter(u=>u.batches).map(u=>u.bh));
    if(over)warnings.push(step.name+': '+over+' batch(es) passen niet binnen de dienst op de beschikbare installaties.');
   }else if(out>0&&step.mode==='continu'){
    if(!usable.length){issues.push(product.name+' · '+step.name+': geen beschikbare installatie.');result.blocked=true;break;}
    check(step.ratePerHour>0,step.name+': uitvoer per installatie-uur moet groter dan nul zijn.');
    const machineHours=out/(step.ratePerHour*keep);input=out/keep*step.inPerOut;
    const per=machineHours/usable.length;for(const x of usable){load.set(x.id,(load.get(x.id)||0)+per);machine.push({name:x.name,hours:round(per)});}
    row.machineHours=round(machineHours);hours=machineHours*step.laborPerHour;row.duration=round(per);row.first=0;
   }else if(out>0&&step.mode==='personeel'){
    check(step.ratePerHour>0,step.name+': uitvoer per personeelsuur moet groter dan nul zijn.');
    hours=out/(step.ratePerHour*keep);input=out/keep*step.inPerOut;row.duration=0;row.first=0;
   }
   if(out>0)hours+=(step.setupHours||0)+(step.cleanupHours||0);
   row.input=round(input);row.laborHours=round(hours);row.installations=machine;
   if(hours>0)labor.set(step.task,(labor.get(step.task)||0)+hours);
   result.steps.unshift(row);
   if(i>0){const prev=chain[i-1].step;if(!prev.outUnit||!step.inUnit){need=null;}else{const f=factorBetween(config,step.inUnit,prev.outUnit);if(f===null){issues.push(product.name+': omzetting van '+unitName(config,step.inUnit)+' naar '+unitName(config,prev.outUnit)+' ontbreekt.');result.blocked=true;break;}need=input*f;}}
   if(need===null&&i>0){issues.push(product.name+' · '+chain[i-1].step.name+': uitvoereenheid ontbreekt.');result.blocked=true;}
  }
  // Optimistic lead time: a dependent step starts when the previous ends; a parallel step after its first batch.
  if(!result.blocked){let start=0,end=0,prevFirst=0;for(const [n,s] of result.steps.entries()){const begin=n&&s.timing==='parallel'?start+prevFirst:end;start=begin;end=Math.max(begin+(s.duration||0),end);prevFirst=s.first||0;}result.leadTime=round(end);if(end>duration+1e-9)warnings.push(product.name+': minimale doorlooptijd '+round(end)+' uur bij een dienst van '+round(duration)+' uur.');}
  orders.push(result);
 }
 // Capacity per step on available installations; the busiest one is reported as the bottleneck.
 const capacity=config.steps.filter(s=>s.mode==='batch'||s.mode==='continu').map(s=>{const usable=installs(s).filter(x=>available(config,x,day));const needed=usable.reduce((n,x)=>n+(load.get(x.id)||0),0),avail=usable.length*duration;return {step:s.name,needed:round(needed),available:round(avail),utilization:avail?round(needed/avail*100):needed?null:0,down:installs(s).filter(x=>!available(config,x,day)).map(x=>x.name+(x.outage?' ('+x.outage.reason+')':' (uit)'))};}).filter(c=>c.needed>0||c.down.length);
 for(const c of capacity)if(c.needed>c.available+1e-9)warnings.push(c.step+': '+round(c.needed-c.available)+' machine-uren tekort.');
 const bottleneck=capacity.filter(c=>c.needed>0).sort((a,b)=>(b.utilization??Infinity)-(a.utilization??Infinity))[0]?.step||null;
 for(const task of labor.keys())if(tasks.length&&!tasks.includes(task))issues.push('Werkzaamheid "'+task+'" bestaat niet in Werkzaamheden beheren.');
 const needs=Object.fromEntries([...labor].map(([t,h])=>[t,Math.ceil(h*100-1e-7)/100]));
 return {canApply:!issues.length&&orders.every(o=>!o.blocked),needs,orders,capacity,bottleneck,issues:[...new Set(issues)],warnings:[...new Set(warnings)]};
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

export async function readProcess(db){
 const row=await db.prepare('SELECT value,version FROM planner_data WHERE key=?').bind(PROCESS_KEY).first();
 if(!row)return {config:emptyConfig(),days:{},version:'0'};
 const v=JSON.parse(row.value);return {config:{...emptyConfig(),...v.config},days:v.days||{},version:String(row.version)};
}
export async function processDemand(db){
 const {days}=await readProcess(db);
 return Object.fromEntries(Object.entries(days).map(([d,x])=>[d,{needs:x.needs,warnings:x.warnings,source:'proces'}]));
}
export function processEnabled(env){return env.PB_TEST_MODE===true||env.PB_PROCESS_ENABLED==='1';}

export async function processRequest(request,env,permit,url,{parseBody,respond,csrfOK,scheduledServer,pbShiftLocks,actor=''}){
 if(!processEnabled(env))return respond({error:'Niet beschikbaar.'},404);
 if(!permit('productie.proces_bekijken'))return respond({error:'Geen toegang tot procesbeheer.'},403);
 const db=env.DB,data=await readProcess(db);
 const tasksRow=await db.prepare("SELECT value FROM planner_data WHERE key='tasks'").first(),tasks=tasksRow?JSON.parse(tasksRow.value):[];
 const can={steps:permit(MANAGE.step),stepsDelete:permit(REMOVE.step),installations:permit(MANAGE.installation),installationsDelete:permit(REMOVE.installation),outage:permit('productie.storingen'),routes:permit(MANAGE.route),routesDelete:permit(REMOVE.route),products:permit(MANAGE.product),productsDelete:permit(REMOVE.product),units:permit(MANAGE.unit),unitsDelete:permit(REMOVE.unit),calculate:permit('productie.orders_berekenen'),apply:permit('productie.orders_toepassen')};
 const day=url.searchParams.get('date')||'';
 const info=()=>({version:data.version,config:data.config,issues:configIssues(data.config,tasks),day:day&&data.days[day]||null,days:Object.keys(data.days).sort(),can,tasks,modes:MODES,unitKinds:UNIT_KINDS,timings:TIMINGS});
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
  }else if(['preview','apply','reset'].includes(action)){
   const k=scheduledServer(day);if(k<0||k>2)return respond({error:'Kies een werkdag.'},400);
   if(action==='preview'&&!permit('productie.orders_berekenen'))return deny();
   if(action!=='preview'&&!permit('productie.orders_toepassen'))return deny();
   await pbShiftLocks(db);
   if(action!=='preview'&&await db.prepare('SELECT 1 FROM pb_shift_locks WHERE key=?').bind('session/'+day+'_'+k).first())return respond({error:'Deze dienst is afgesloten.'},409);
   if(action==='reset'){delete data.days[day];}
   else{
    const row=await db.prepare("SELECT value FROM planner_data WHERE key='settings'").first(),cfg=JSON.parse(row?.value||'{}');
    const t=['morning','afternoon','night'].map(x=>{const [h,m]=String(cfg[x]).split(':').map(Number);return h*60+m;});
    const result=calculateProcess(config,body.lines,((t[(k+1)%3]-t[k]+1440)%1440)/60,day,tasks);
    if(action==='preview')return respond({result});
    if(!result.canApply)return respond({error:'De berekening is onvolledig. Vul eerst de ontbrekende gegevens in.',result},409);
    if(JSON.stringify(result)!==JSON.stringify(body.preview))return respond({error:'De gegevens zijn intussen gewijzigd. Bereken opnieuw.'},409);
    data.days[day]={...result,lines:body.lines,appliedBy:String(actor||'Onbekend').slice(0,100),appliedAt:Date.now()};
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
