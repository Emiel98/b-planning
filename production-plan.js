// Staging only. Quantities in kg. Machine time and labour are separate.
export const plantDefaults=()=>({equipment:['Autoclaaf groot','Autoclaaf klein 1','Autoclaaf klein 2','Centrifuge 1','Centrifuge 2','Centrifuge 3','Centrifuge 4','Mengtank A','Mengtank C','Mengtank E'].map((name,i)=>({name,type:i===0?0:i<3?1:i<7?2:3})),machines:[true,true,false,true,true,true,true,true,true,true],products:[]});
const stages=['Autoclaven','Centrifuges','Mengtanks','Jackering'];
const round=n=>Math.round(n*100)/100;
function check(ok,message){if(!ok)throw new Error(message);}
function amount(n,label,zero=false,max=10000000){
 check(typeof n==='number'&&Number.isFinite(n)&&n<=(max)&&n>=(zero?0:0.001),label+' controleren.');
 return n;
}
export function bagEstimate(raw,active){
 const p={};
 for(const k of ['kg','bags','hours','count','perTank','volume']){
  p[k]=amount(raw?.[k],'Controleer de BB-gegevens',false,100000);
 }
 check(Number.isInteger(p.count)&&p.count<=100,'Vul het aantal centrifuges tijdens de meting in.');
 check(Number.isInteger(p.bags)&&Number.isInteger(p.perTank),'Gebruik hele aantallen BB’s.');
 p.target=amount(raw.target??0,'KPI-doel',true);
 p.period=raw.period||'';
 check(['','dienst','dag','week','maand','order'].includes(p.period)&&(!p.target||p.period),'Kies de periode voor het KPI-doel.');
 const rate=p.kg*p.bags/(p.hours*p.count),tankIn=p.kg*p.perTank;
 const tanks=Math.ceil(Number((p.target/p.volume).toPrecision(14)));
 check(rate>=0.001&&rate<=1e7&&tankIn<=1e7&&Number.isSafeInteger(tanks*tankIn),'Controleer de meetwaarden.');
 return {profile:p,rate,tankIn,active,groupRate:active*rate,hoursPerTank:active?tankIn/(rate*active):null,tanks,requiredBB:tanks*p.perTank,requiredKg:tanks*tankIn,volume:tanks*p.volume,hours:active?tanks*tankIn/(rate*active):null};
}
function feedEstimate(r){
 const x=r.measure;
 const largeUsed=amount(x?.largeUsed,'Grote batches',true,10000);
 const smallUsed=amount(x?.smallUsed,'Kleine batches',true,10000);
 const measuredHours=amount(x?.measuredHours,'Meetduur',false,100000);
 const measuredCount=amount(x?.measuredCount,'Aantal centrifuges',false,100);
 check(Number.isInteger(measuredCount),'Vul een heel aantal centrifuges in.');
 check((largeUsed||smallUsed)&&(!largeUsed||r.large>0)&&(!smallUsed||r.small>0),'Controleer de verwerkte batches en opbrengst per formaat.');
 return {largeUsed,smallUsed,measuredHours,measuredCount};
}
export function normalizePlant(input){
 check(Array.isArray(input?.machines)&&input.machines.length<=100&&input.machines.every(x=>typeof x==='boolean'),'Controleer de machinestatus.');
 check(Array.isArray(input.products)&&input.products.length<=500,'Maximaal 500 productprofielen.');
 const ids=new Set(),names=new Set();
 const raw=input.equipment===undefined?plantDefaults().equipment:input.equipment;
 check(Array.isArray(raw)&&raw.length===input.machines.length,'Controleer de machinelijst.');
 const unique=new Set();
 const equipment=raw.map(x=>{
  const name=typeof x?.name==='string'?x.name.trim().replace(/\s+/g,' '):'';
  const key=name.toLowerCase();
  check(name&&name.length<=60&&!unique.has(key),'Geef iedere machine een unieke naam van maximaal 60 tekens.');
  if(x.type===4){
   const label=typeof x.label==='string'?x.label.trim().replace(/\s+/g,' '):'';
   check(label&&label.length<=60&&!['autoclaaf groot','autoclaaf klein','centrifuge','mengtank'].includes(label.toLowerCase()),'Geef een eigen type een unieke naam of kies het bestaande type.');
   unique.add(key);return {name,type:4,label};
  }
  check([0,1,2,3].includes(x.type),'Kies een geldig machinetype.');
  unique.add(key);return {name,type:x.type};
 });
 const products=input.products.map(r=>{
  const name=typeof r?.name==='string'?r.name.trim():'';
  check(name&&name.length<=80&&!names.has(name.toLowerCase()),'Geef elk product een unieke naam.');
  check(/^[A-Za-z0-9-]{1,48}$/.test(r.id)&&typeof r.id==='string'&&!ids.has(r.id),'Ongeldige productcode.');
  ids.add(r.id);names.add(name.toLowerCase());
  check(['tank','direct','both'].includes(r.route),'Kies een route.');
  check(['kg','m3'].includes(r.tankUnit??'kg'),'Kies kg of m³ voor het eindproduct.');
  const p={name,id:r.id,route:r.route,tankUnit:r.route==='direct'?'kg':r.tankUnit??'kg'};
  p.feedUnit=r.feedUnit??'kg';
  check(['kg','m3','L'].includes(p.feedUnit),'Kies kg, liter of m³ voor het vloeibare product.');
  if(r.measure!=null)p.measure=feedEstimate(r);
  for(const key of ['large','small','rate','feedRate','batchTime','batchWork','centrifugeWork','prep','wash','tankIn','tankOut','tankTime','tankWork','directIn','directWork']){
   const inactive=key.startsWith('tank')&&p.route==='direct'||key.startsWith('direct')&&p.route==='tank';
   if(key==='feedRate'&&p.measure){
    const m=p.measure;
    p.feedRate=amount((m.largeUsed*p.large+m.smallUsed*p.small)/(m.measuredHours*m.measuredCount),'Berekende invoer');
    continue;
   }
   p[key]=inactive?0:amount(r[key],name+' · '+key,['prep','wash','large','small'].includes(key),['batchTime','batchWork','centrifugeWork','prep','wash','tankTime','tankWork','directWork'].includes(key)?1000:10000000);
  }
  check(p.large||p.small,'Vul de opbrengst van ten minste één type autoclaaf in.');
  return p;
 });
 return {equipment,machines:[...input.machines],products};
}
export function calculateDay(catalog,lines,duration){
 const {equipment,machines:m,products}=normalizePlant(catalog);
 check(Number.isFinite(duration)&&duration>0&&duration<=24,'Controleer de dienstduur.');
 check(Array.isArray(lines)&&lines.length>0&&lines.length<=100,'Voeg één tot honderd producten toe.');
 const capacity=[0,0,0,0];equipment.forEach(({type},i)=>{if(m[i]&&type<4)capacity[type]++;});
 // Keep residual time per installation. A whole batch cannot use fragments on two machines.
 const units=capacity.map((_,type)=>equipment.filter((e,i)=>m[i]&&e.type===type).map(e=>({name:e.name,used:0})));
 const slots=(unit,time)=>Math.max(0,Math.floor((duration-unit.used+1e-9)/time));
 const room=(type,time)=>units[type].reduce((sum,u)=>sum+slots(u,time),0);
 const overflow=[0,0,0,0];
 function reserve(type,time,count){
  // Best fit in input order. Bounded by the machine count, even for very large orders.
  for(const u of [...units[type]].sort((a,b)=>b.used-a.used)){
   if(!count)break;
   const n=Math.min(slots(u,time),count);
   u.used+=n*time;count-=n;
  }
  overflow[type]+=count;
  return count;
 }
 const seen=new Set(),labor=[0,0,0,0],load=[0,0,0,0],warnings=[],orders=[];
 let canApply=true;
 for(const item of lines){
  const p=products.find(p=>p.id===item?.id);
  check(p&&!seen.has(p.id),'Gebruik één regel per product en tel orders van hetzelfde product op.');
  seen.add(p.id);
  const [tank,direct,ready,feed]=['tank','direct','ready','feed'].map(k=>amount(item[k]??0,'Hoeveelheid',true));
  check((tank||direct)&&!(tank&&p.route==='direct')&&!(direct&&p.route==='tank'),'Controleer de ordergrootte en productroute.');
  check(!feed||(item.feedUnit??'kg')===p.feedUnit,'Controleer de eenheid van de vloeibare voorraad.');
  check(!tank||(item.tankUnit??'kg')===p.tankUnit,'Eenheid gewijzigd. Vul de tankorder opnieuw in.');
  const tanks=tank?Math.ceil(Number((tank/p.tankOut).toPrecision(14))):0;
  const net=tanks*p.tankIn+direct*p.directIn/1000;
  const output=Math.max(0,net-ready),centrifuge=output/p.rate;
  const input=centrifuge*p.feedRate,deficit=Math.max(0,input-feed);
  const large=capacity[0]?p.large:0,small=capacity[1]?p.small:0;
  let best=null;
  // Enumerate only combinations that can fit in one shift. Report excess demand explicitly.
  const availableLarge=large?room(0,p.batchTime):0;
  const availableSmall=small?room(1,p.batchTime):0;
  const consider=(a,b)=>{
   const surplus=a*large+b*small-deficit;
   if(surplus<-.000001)return;
   const over=Math.max(0,a-availableLarge)+Math.max(0,b-availableSmall);
   if(!best||over<best.over||over===best.over&&(surplus<best.surplus||surplus===best.surplus&&a+b<best.a+best.b))best={a,b,surplus,over};
  };
  if(!deficit)consider(0,0);
  else if(large||small){
   const count=large?Math.ceil(Number((deficit/large).toPrecision(14))):0;
   for(let a=0;a<=Math.min(count,availableLarge,500);a++)consider(a,small?Math.ceil(Number((Math.max(0,deficit-a*large)/small).toPrecision(14))):0);
   if(large)consider(count,0);
   if(large&&small)consider(Math.ceil(Math.max(0,deficit-availableSmall*small)/large),availableSmall);
  }
  if(!best)canApply=false;
  if(!best)warnings.push(p.name+' · geen geschikte autoclaaf beschikbaar. De personeelsvraag is onvolledig.');
  const {a=0,b=0,surplus=0}=best||{};
  const pending=reserve(0,p.batchTime,a)+reserve(1,p.batchTime,b)+reserve(3,p.tankTime,tanks);
  // Optimistic lower bound. Continuous centrifuges may run in parallel. Ready stock
  // bypasses the first two steps, liquid stock bypasses the autoclave.
  const firstLiquid=deficit>0&&!feed?p.batchTime:0;
  const grind=output&&capacity[2]?centrifuge/capacity[2]:0;
  const firstTankPowder=tanks?Math.max(0,p.tankIn-ready):0;
  const firstTankDelay=firstTankPowder&&capacity[2]?firstLiquid+firstTankPowder/(capacity[2]*p.rate):0;
  const tankSpan=tanks&&capacity[3]?Math.ceil(tanks/capacity[3])*p.tankTime:0;
  const blocked=!best||output>0&&!capacity[2]||tanks>0&&!capacity[3];
  if(blocked)canApply=false;
  const lower=blocked?null:Math.max(firstLiquid+grind,firstTankDelay+tankSpan,
   a?Math.ceil(a/capacity[0])*p.batchTime:0,b?Math.ceil(b/capacity[1])*p.batchTime:0);
  if(!blocked&&lower>duration+1e-8)warnings.push(p.name+' · minimaal '+round(lower)+' uur doorlooptijd bij '+round(duration)+' uur dienst.');
  const hours=[(a+b)*p.batchWork,centrifuge*p.centrifugeWork,tanks*p.tankWork,direct*p.directWork/1000];
  const first=hours.findIndex(h=>h>0),last=hours.findLastIndex(h=>h>0);
  if(first>=0){hours[first]+=p.prep;hours[last]+=p.wash;}
  hours.forEach((v,i)=>{check(v<=100000,'Onrealistische uren. Controleer kg en opbrengst.');labor[i]+=v;});
  load[0]+=a*p.batchTime;load[1]+=b*p.batchTime;load[2]+=centrifuge;load[3]+=tanks*p.tankTime;
  const possible=p.tankIn?Math.floor((ready+Math.max(0,capacity[2]*duration-(load[2]-centrifuge))*p.rate-direct*p.directIn/1000)/p.tankIn):0;
  orders.push({id:p.id,name:p.name,minDuration:lower===null?null:round(lower),pending,feedUnit:p.feedUnit,tankUnit:p.tankUnit,tank,direct,ready,feed,tanks,extraFinal:Math.round((tanks*p.tankOut-tank)*1000)/1000,net:round(net),output:round(output),input:Math.round(input*1000)/1000,centrifuge:round(centrifuge),a,b,extraFeed:Math.round((Math.max(0,feed-input)+surplus)*1000)/1000,extraReady:round(Math.max(0,ready-net)),rate:p.rate,tanksPerHour:p.tankIn?round(p.rate/p.tankIn):0,groupTanks:p.tankIn?round(capacity[2]*p.rate/p.tankIn):0,tankEquivalent:Math.max(0,possible),hours:hours.map(round)});
 }
 const machineHours=load.map((h,i)=>{
  const available=capacity[i]*duration;
  const label=['Grote autoclaaf','Kleine autoclaven','Centrifuges','Mengtanks'][i];
  if(h>available+1e-8)warnings.push(label+' · '+round(h-available)+' machine-uren tekort.');
  if(available&&overflow[i])warnings.push(label+' · '+overflow[i]+' volledige bewerking(en) passen niet op één installatie binnen de resterende tijd in deze ordervolgorde.');
  const utilization=available?round(100*h/available):h?null:0;
  return {label,needed:round(h),available:round(available),utilization,pending:overflow[i],
   installations:units[i].map(u=>({name:u.name,hours:round(i===2?Math.min(duration,h/capacity[i]):u.used)}))};
 });
 const needs=Object.fromEntries(stages.map((t,i)=>[t,Math.max(0,Math.ceil(labor[i]*100-1e-7))/100]));
 return {canApply,orders,needs,machineHours,warnings};
}

const storageKey='pb_factory_v1';
// Catalogue fields outside the machine and product lists survive machine and profile changes.
const keep=c=>({bags:c.bags||[],...(c.correctionLimit?{correctionLimit:c.correctionLimit}:{})});
export async function readPlant(db){
 const row=await db.prepare("SELECT value,version FROM planner_data WHERE key=?").bind(storageKey).first();
 return row?{...JSON.parse(row.value),version:String(row.version)}:{catalog:plantDefaults(),days:{},version:'0'};
}
export async function orderDemand(db){
 const {days}=await readPlant(db);
 return Object.fromEntries(Object.entries(days).map(([date,d])=>[date,{needs:d.needs,warnings:d.warnings}]));
}
export function plantReader(permit){
 return ['planning.intelligent','werkzaamheden.bekijken','operators.minimum_bekijken','dienst.bekijken','operators.bekijken','kwalificaties.bekijken','vakantie.alle_bekijken'].every(permit);
}
// Manual correction of the calculated staff hours: only within the percentage set by the main administrator
// (default 0, so off) and with a separate right and a reason. The calculated value is kept next to the correction.
export const CORRECTION_MAX=50;
export function applyCorrection(result,corrections,reason,limit,actor,now){
 check(Number.isInteger(limit)&&limit>0,'Handmatige correctie is niet ingeschakeld.');
 check(corrections&&typeof corrections==='object'&&!Array.isArray(corrections),'Ongeldige correctie.');
 const needs={...result.needs};let changed=false;
 for(const [stage,value] of Object.entries(corrections)){
  check(Object.hasOwn(needs,stage),'Onbekende processtap.');
  check(typeof value==='number'&&Number.isFinite(value)&&value>=0,'Ongeldige uren voor '+stage+'.');
  const base=result.needs[stage],low=Math.round(base*(100-limit))/100,high=Math.round(base*(100+limit))/100,v=Math.round(value*100)/100;
  check(v>=low-1e-9&&v<=high+1e-9,stage+': toegestaan is '+low+' tot '+high+' uur.');
  if(v!==base){needs[stage]=v;changed=true;}
 }
 if(!changed)return result;
 const why=typeof reason==='string'?reason.trim():'';
 check(why.length>=3&&why.length<=200,'Geef een reden van 3 tot 200 tekens voor de correctie.');
 return {...result,needs,computedNeeds:result.needs,correction:{reason:why,actor:String(actor||'Onbekend').slice(0,100),at:now,limit}};
}
export async function plantRequest(request,env,role,permit,url,{parseBody,respond,csrfOK,scheduledServer,pbShiftLocks,owner=false,actor=''}){
 if(env.PB_TEST_MODE!==true)return respond({error:'Niet beschikbaar.'},404);
 if(role!=='admin'||!plantReader(permit))return respond({error:'Geen toegang.'},403);
 const db=env.DB;
 const date=url.searchParams.get('date'),k=scheduledServer(date);
 if(k<0||k>3||date<'2000-01-01'||date>'2100-12-31')return respond({error:'Ongeldige datum.'},400);
 await pbShiftLocks(db);
 const key='session/'+date+'_'+k;
 const data=await readPlant(db),canEdit=permit('planning.procesuren')&&permit('planning.genereren');
 const canPlan=permit('planning.genereren')&&permit('dienst.bewerken');
 data.catalog.equipment??=plantDefaults().equipment;
 const closed=!!(await db.prepare('SELECT 1 FROM pb_shift_locks WHERE key=?').bind(key).first());
 const info=()=>({owner,version:data.version,catalog:data.catalog,day:data.days[date]||null,canEdit,canPlan:canPlan&&k<3&&!closed,canCorrect:canPlan&&permit('planning.productie_correctie')&&Number(data.catalog.correctionLimit)>0,closed,free:k===3});
 if(request.method==='GET')return respond(info());
 if(request.method!=='POST')return respond({error:'Methode niet toegestaan.'},405);
 if(!csrfOK(request,url))return respond({error:'Ongeldige herkomst.'},403);
 const body=await parseBody(request);
 const action=body?.action;
 if(!['bags','estimate','machines','catalog','preview','apply','reset','correction-policy'].includes(action))return respond({error:'Onbekende handeling.'},400);
 const config=['bags','estimate','catalog','correction-policy'].includes(action)||action==='machines';
 if(action==='machines'&&!owner)return respond({error:'Alleen de beheerder kan machines beheren.'},403);
 if(action==='correction-policy'&&!owner)return respond({error:'Alleen de hoofdbeheerder stelt de correctiegrens in.'},403);
 if(config?!canEdit:!canPlan)return respond({error:'Geen wijzigingsrecht.'},403);
 if(String(body.version)!==data.version)return respond({error:'Gegevens gewijzigd. Sluit en open de productieplanning opnieuw.'},409);
 if(!config&&(closed||k===3))return respond({error:'Deze dienst is gesloten of vrij.'},409);
 if(action==='estimate'||action==='bags'){
  const c=data.catalog;
  const active=c.equipment.filter((x,i)=>x.type===2&&c.machines[i]).length;
  let result;
  try{result=bagEstimate(body.profile,active);}catch(e){return respond({error:e.message},400);}
  if(action==='estimate')return respond({result});
  const name=typeof body.name==='string'?body.name.trim():'',id=body.id;
  const list=c.bags||[];
  if(!name||name.length>80||typeof id!=='string'||!/^[a-zA-Z0-9-]{1,48}$/.test(id)||list.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()))return respond({error:'Geef het BB-profiel een unieke productnaam.'},400);
  const bags=[...list.filter(x=>x.id!==id),{id,name,...result.profile}];
  if(bags.length>500)return respond({error:'Maximaal 500 BB-profielen.'},400);
  data.catalog={...c,bags};
 }else if(action==='catalog'){

  try{
   const next=normalizePlant(body.catalog);
   if(JSON.stringify(next.equipment)!==JSON.stringify(data.catalog.equipment))return respond({error:'Gebruik machinebeheer.'},403);
   data.catalog={...next,...keep(data.catalog)};
  }catch(e){return respond({error:e.message},400);}
 }else if(action==='machines'){
  try{data.catalog={...normalizePlant({...data.catalog,equipment:body.equipment,machines:body.machines}),...keep(data.catalog)};}
  catch(e){return respond({error:e.message},400);}
 }else if(action==='correction-policy'){
  if(!Number.isInteger(body.limit)||body.limit<0||body.limit>CORRECTION_MAX)return respond({error:'Kies een percentage van 0 tot '+CORRECTION_MAX+'.'},400);
  data.catalog={...data.catalog};if(body.limit)data.catalog.correctionLimit=body.limit;else delete data.catalog.correctionLimit;
 }else if(action==='reset')delete data.days[date];
 else{
  const row=await db.prepare("SELECT value FROM planner_data WHERE key='settings'").first();
  const cfg=JSON.parse(row?.value||'{}');
  const times=['morning','afternoon','night'].map(x=>{const [h,m]=String(cfg[x]).split(':').map(Number);return h*60+m;});
  let result;
  try{result=calculateDay(data.catalog,body.lines,((times[(k+1)%3]-times[k]+1440)%1440)/60);}catch(e){return respond({error:e.message},400);}
  if(action==='preview')return respond({result});
  if(!result.canApply||body.confirm!==true||JSON.stringify(result)!==JSON.stringify(body.preview))return respond({error:'Bekijk en bevestig eerst de actuele berekening.'},409);
  let saved=result;
  if(body.corrections!==undefined){
   if(!permit('planning.productie_correctie'))return respond({error:'Geen recht om de berekening handmatig te corrigeren.'},403);
   try{saved=applyCorrection(result,body.corrections,body.reason,Number(data.catalog.correctionLimit)||0,actor,Date.now());}catch(e){return respond({error:e.message},400);}
  }
  data.days[date]=saved;
 }
 const value=JSON.stringify({catalog:data.catalog,days:data.days});
 if(new TextEncoder().encode(value).length>850000)return respond({error:'Opslaglimiet bereikt. Bestaande gegevens blijven bewaard.'},413);
 const write=await db.prepare("INSERT INTO planner_data(key,value,version) SELECT ?,?,1 WHERE (?=0 OR EXISTS(SELECT 1 FROM planner_data WHERE key=?)) AND (?=1 OR NOT EXISTS(SELECT 1 FROM pb_shift_locks WHERE key=?)) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=planner_data.version+1 WHERE planner_data.version=? RETURNING key").bind(storageKey,value,Number(data.version),storageKey,config?1:0,key,Number(data.version)).all();
 if(write.results.length!==1)return respond({error:'De dienst of versie is gewijzigd. Open de pagina opnieuw.'},409);
 data.version=String(Number(data.version)+1);
 return respond(info());
}
