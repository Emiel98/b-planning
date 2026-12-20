// Serialized with the application's existing browser helpers. All writes are version checked.
export async function pbPlantDialog(date,manage=false){
 const url='/api/production-plan?date='+encodeURIComponent(date);
 let data;
 try{data=await api(url);}catch(e){showToast(e.message,true);return;}
 const d=document.createElement('dialog');
 d.className='pq-dialog';d.setAttribute('aria-labelledby','factory-title');
 d.style.cssText='max-width:min(780px,96vw);width:96vw;padding:15px;max-height:92dvh;overflow:auto;box-sizing:border-box;color:#163f3d';
 document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});
 const grid='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;margin:12px 0';
 const button=(id,label,primary=false)=>'<button type="button" class="btn '+(primary?'':'secondary')+'" data-f="'+id+'" style="white-space:normal">'+label+'</button>';
 const $=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)];
 const fmt=n=>Number(n).toLocaleString('nl-NL',{maximumFractionDigits:3});
 const types=['Autoclaaf groot','Autoclaaf klein','Centrifuge','Mengtank','Eigen type'];
 if(manage&&(!data.owner||!data.canEdit)){d.remove();showToast('Geen beheerrechten.',true);return;}
 const routes={tank:'Via mengtanks',direct:'Direct naar jackering',both:'Beide routes mogelijk'};
 const field=(k,label,v)=>'<label style="min-width:0">'+esc(label)+'<input type="number" step="any" min="0" inputmode="decimal" style="width:100%;min-width:0" name="'+k+'" value="'+esc(String(v??''))+'"></label>';
 const options=(products,id)=>products.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const liquid=u=>u==='m3'?'m³':u==='L'?'liter':'kg';
 let lines=(data.day?.orders||[]).map(({id,tank,tankUnit='kg',feedUnit='kg',direct,feed,ready})=>({id,tank,tankUnit,feedUnit,direct,feed,ready}));
 let preview=null,pending=false;
 const message=t=>{const box=$('[role=status]');if(box){box.textContent=t;box.scrollIntoView({block:'nearest'});}};
 const send=async body=>{
  if(pending)return;
  pending=true;
  try{
   const r=await api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:data.version,...body})});
   if(!d.isConnected)return;
   if(body.action==='preview'){preview=r.result;draw('day');$('[data-result]').scrollIntoView({block:'start'});return;}
   data=r;preview=null;
   if(body.action==='reset')lines=[];
   const next={...state.productionDays};
   if(data.day)next[date]={needs:data.day.needs,warnings:data.day.warnings};else delete next[date];
   state.productionDays=next;committed.productionDays=structuredClone(next);
   if(view==='intelligente-planning')renderPersonnelPlanning();
   if(['apply','reset'].includes(body.action)){d.close();showToast('Productieplanning opgeslagen. Genereer de prognose opnieuw.');return;}
   if(body.action==='bags'){draw('bags',data.catalog.bags.find(x=>x.id===body.id));message('BB-profiel opgeslagen.');return;}
   draw('day');message('Instellingen opgeslagen. Bestaande dagberekeningen blijven staan tot je ze opnieuw toepast.');
  }catch(e){message(e.message);}finally{pending=false;}
 };
 const constraints=r=>{
  const limits=r.machineHours.filter(x=>x.needed>0&&x.utilization!==undefined).sort((a,b)=>(b.utilization??Infinity)-(a.utilization??Infinity));
  if(!limits.length)return '';
  const peak=limits[0];
  return '<h3>Capaciteitscontrole</h3><p>Hoogste belasting · '+esc(peak.label)+' · '+(peak.utilization===null?'geen actieve machine':fmt(peak.utilization)+'%')+'</p>'+
   limits.map(x=>'<details style="padding:8px 0"><summary>'+esc(x.label)+' · '+(x.utilization===null?'niet beschikbaar':fmt(x.utilization)+'%')+'</summary>'+
    x.installations.map(u=>'<p style="overflow-wrap:anywhere">'+esc(u.name)+' · '+fmt(u.hours)+' u ingepast</p>').join('')+
    (x.pending?'<p>'+x.pending+' bewerking(en) buiten de dienst</p>':'')+'</details>').join('')+
   '<p class="help">Raming in ordervolgorde. Batches en tankvullingen moeten in hun geheel passen. Centrifuge-uren zijn gelijk verdeeld. De ondergrens per product veronderstelt vrije machines en de opgegeven beginvoorraad. Controleer de werkelijke volgorde, aflossing en ombouw.</p>';
 };
 const summary=r=>'<section data-result style="background:#edf6f3;padding:12px;border-radius:12px"><h3>'+(preview?'Voorstel':'Opgeslagen')+' · personeelsuren</h3>'+
 Object.entries(r.needs).map(([k,v])=>'<p style="display:flex;justify-content:space-between"><span>'+esc(k)+'</span><b>'+fmt(v)+' u'+(r.computedNeeds&&r.computedNeeds[k]!==v?' (berekend '+fmt(r.computedNeeds[k])+' u)':'')+'</b></p>').join('')+
 (r.correction?'<p class="warn">Handmatig gecorrigeerd door '+esc(r.correction.actor)+': '+esc(r.correction.reason)+'</p>':'')+
 r.warnings.map(x=>'<p class="warn">'+esc(x)+'</p>').join('')+
 constraints(r)+r.orders.map(o=>'<div style="border-top:1px solid #b2cdc6;padding-top:10px"><strong>'+esc(o.name)+'</strong>'+(o.minDuration===undefined?'':'<p>'+(o.minDuration===null?'Route geblokkeerd':'Doorlooptijd minimaal '+fmt(o.minDuration)+' u')+'</p>')+'<p>Per centrifuge per uur · '+fmt(o.rate)+' kg poeder.'+(o.tanksPerHour?' Dat is '+fmt(o.tanksPerHour)+' tankvullingen per uur. Alle beschikbare centrifuges samen leveren theoretisch '+fmt(o.groupTanks)+' vullingen per uur als ze dit product draaien.':'')+'</p><p>Autoclaven · '+o.a+' grote en '+o.b+' kleine batches. Resterend vloeibaar product '+fmt(o.extraFeed)+' '+liquid(o.feedUnit)+'.</p><p>Centrifuges · '+fmt(o.input)+' '+liquid(o.feedUnit)+' vloeibaar product voor '+fmt(o.output)+' kg poeder. Samen '+fmt(o.centrifuge)+' machine-uren.</p><p>'+o.tanks+' mengtankvullingen · '+fmt(o.extraFinal)+(o.tankUnit==='m3'?' m³':' kg')+' extra eindproduct. Direct naar jackering '+fmt(o.direct)+' kg eindproduct. Resterend poeder '+fmt(o.extraReady)+' kg.</p></div>').join('')+
 '<h3>Machine-uren nodig / beschikbaar</h3>'+r.machineHours.map(x=>'<p>'+esc(x.label)+' · '+fmt(x.needed)+' / '+fmt(x.available)+' u</p>').join('')+
 '<p class="help">Raming voor deze dienst. Machines van hetzelfde type delen de beschikbare uren. Volgorde, ombouw, toezicht en de werkelijke voorraad controleer je zelf. Voorraad wordt niet automatisch doorgeschoven.</p></section>';
 const readLines=()=>all('[data-line]').map(el=>{const obj={id:el.querySelector('select').value,feedUnit:el.dataset.feed,tankUnit:el.dataset.unit};for(const input of el.querySelectorAll('input'))obj[input.name]=input.value===''?0:input.valueAsNumber;return obj;});
 function draw(tab,profile={}){
  const c=data.catalog,products=c.products;
  const header=manage?'<div style="display:flex;justify-content:space-between;align-items:center"><h2 id="factory-title">Machines beheren</h2>'+button('close','Sluiten')+'</div><p>Beheerdersinstellingen · staging</p>':'<header style="display:flex;gap:8px;align-items:center;justify-content:space-between"><h2 id="factory-title">Productieplanning</h2>'+button('close','Sluiten')+'</header><p>Testomgeving · '+esc(pDate(date))+' · kg en m³</p><div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px">'+button('day','Orders',tab==='day')+(data.canEdit?button('catalog','Producten',tab==='catalog')+button('bags','BB’s & KPI',tab==='bags')+button('machines','Machines',tab==='machines'):'')+'</div>';
  let content='';
  if(manage){
   content='<div data-toolbar style="position:sticky;top:-15px;z-index:5;background:white;padding:10px 0;display:flex;flex-wrap:wrap;gap:6px">'+button('new','+ Machine toevoegen')+button('save','Wijzigingen opslaan',true)+'</div>'+
    '<p>Wijzig de naam of het type. De vier standaardtypen tellen mee voor de capaciteit. Eigen typen zijn alleen voor registratie.</p><div data-list></div>'+
    '<section style="margin-top:16px;padding:12px;border:1px solid #bed4ce;border-radius:12px"><h3>Handmatige correctie van personeelsuren</h3><p class="help">Maximale afwijking van de berekende uren per processtap. 0 schakelt correctie uit. Wie mag corrigeren, regel je met het recht planning.productie_correctie. Een reden is altijd verplicht.</p><label>Maximaal (%)<input type="number" min="0" max="50" step="1" inputmode="numeric" data-correction-limit value="'+esc(String(c.correctionLimit||0))+'"></label>'+button('save-limit','Grens opslaan')+'</section>';
  }else if(tab==='machines'){
   content='<p>Vink alleen beschikbare machines aan. De instellingen gelden voor nieuwe berekeningen.</p><div style="'+grid+'">'+c.equipment.map((m,i)=>'<label style="display:flex;gap:8px;align-items:center;padding:9px;border:1px solid #c5dad6;border-radius:9px"><input type="checkbox" style="width:20px;flex:none" data-machine '+(c.machines[i]?'checked':'')+'>'+esc(m.name)+' · '+esc(m.label||types[m.type])+'</label>').join('')+'</div>'+button('save-machines','Machines opslaan',true);
  }else if(tab==='bags'){
   const fields=rows=>'<div style="'+grid+'">'+rows.map(([k,label])=>field(k,label,profile[k]||'')).join('')+'</div>';
   content='<label>BB-profiel<select data-bag-id><option value="">Nieuw profiel</option>'+options(c.bags||[],profile.id)+'</select></label>'+
    '<label>Productnaam of code<input name="name" maxlength="80" value="'+esc(profile.name||'')+'"></label>'+
    '<h3>1 · Gemeten poederopbrengst</h3><p>Vul het totaal van alle centrifuges tijdens dezelfde meting in.</p>'+
    fields([['bags','Aantal BB’s samen'],['kg','Kg poeder per BB'],['hours','Duur van de meting (uur)'],['count','Centrifuges bij de meting']])+
    '<h3>2 · Per volle mengtank</h3>'+fields([['perTank','BB’s per tank'],['volume','M³ eindproduct per tank']])+
    '<h3>3 · KPI eindproduct (optioneel)</h3>'+fields([['target','Doel in m³']])+
    '<label>Doel per<select name="period"><option value="">Kies periode</option>'+['dienst','dag','week','maand','order'].map(v=>'<option '+(profile.period===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
    '<p>'+button('estimate','Berekenen')+button('save-bag','BB-profiel opslaan',true)+'</p><div data-bag-result></div>';
  }else if(tab==='catalog'){

   const fields=(title,rows)=>(title?'<h3>'+title+'</h3>':'')+'<div style="'+grid+'">'+rows.map(([k,label])=>field(k,label,profile[k]??(['prep','wash'].includes(k)?0:''))).join('')+'</div>';
   content='<label>Product bewerken<select data-select><option value="">Nieuw product</option>'+options(products,profile.id)+'</select></label><div style="'+grid+'"><label>Productnaam of code<input name="name" maxlength="80" value="'+esc(profile.name||'')+'"></label><label>Route<select name="route">'+Object.entries(routes).map(([k,l])=>'<option value="'+k+'" '+(profile.route===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'+
   '<h3>1 · Autoclaven</h3><label>Eenheid vloeibaar product<select name="feedUnit"><option value="kg">Kilogram (kg)</option><option value="m3">Kubieke meter (m³)</option><option value="L">Liter</option></select></label>'+
   fields('',[['large','Kg vloeibaar product per grote batch'],['small','Kg vloeibaar product per kleine batch'],['batchTime','Machine-uren per batch'],['batchWork','Personeelsuren per batch']])+
   '<p class="help">De autoclaaf levert vloeibaar product aan de centrifuge. Vul 0 in voor een ongeschikt formaat.</p>'+
   '<h3>2 · Centrifuges</h3><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" name="estimateFeed" style="width:20px;flex:none">Invoer berekenen uit autoclaafbatches</label>'+
   '<div data-measure hidden><p>Hoeveel is tijdens dezelfde meting verwerkt? Een halve batch is 0,5. Laat een ongebruikt formaat op 0. Tel achtergebleven vloeistof niet mee.</p><div style="'+grid+'">'+
   field('largeUsed','Grote batches verwerkt',profile.measure?.largeUsed??0)+field('smallUsed','Kleine batches verwerkt',profile.measure?.smallUsed??0)+
   field('measuredHours','Duur van de meting (uur)',profile.measure?.measuredHours)+field('measuredCount','Centrifuges bij de meting',profile.measure?.measuredCount)+
   '</div><p data-estimate aria-live="polite"></p></div>'+
   fields('',[['feedRate','Vloeibare invoer (kg per machine-uur)'],['rate','Droog poeder (kg per machine-uur)'],['centrifugeWork','Personeelsuren per machine-uur']])+
   '<div data-tank><h3>3 · Mengtanks</h3><label>Eenheid eindproduct per tank<select name="tankUnit"><option value="kg">Gewicht (kg)</option><option value="m3">Vloeibaar eindproduct (m³)</option></select></label><p class="help">De order gebruikt dezelfde eenheid. De poederinvoer blijft in kg.</p>'+fields('',[['tankIn','Kg poeder per tank'],['tankOut','Kg eindproduct per tank'],['tankTime','Machine-uren per tank'],['tankWork','Personeelsuren per tank']])+'</div>'+
   '<div data-direct>'+fields('3 · Direct naar jackering',[['directIn','Kg poeder per 1.000 kg eindproduct'],['directWork','Personeelsuren per 1.000 kg eindproduct']])+'</div>'+
   fields('Extra personeelsuren per product per dienst',[['prep','Voorbereiding'],['wash','Extra schoonmaak']])+
   '<p class="help">Standaard schoonmaak en pauze blijven apart. Gebruik uitsluitend bekende productgegevens.</p>'+button('save-product','Product opslaan',true)+(profile.id?button('copy','Dupliceren'):'');
  }else{
   content=data.free?'<p>Vrije dag. Kies een dienstdatum voor orders.</p>':data.closed?'<p>Deze dienst is gesloten.</p>':'';
   if(data.canPlan&&products.length){
    content+='<p>Vul per product de totale ordergrootte in de aangegeven eenheid in. Gebruik één regel per product. Vul tussenvoorraad alleen in als die beschikbaar is.</p>';
    content+=lines.map((l,i)=>{
     const p=products.find(x=>x.id===l.id);
     const unit=p?.tankUnit||'kg',changed=l.tank&&unit!==(l.tankUnit||'kg');
     const fu=p?.feedUnit||'kg',resetFeed=l.feed&&fu!==(l.feedUnit||'kg');
     return (resetFeed?'<p class="warn">Eenheid gewijzigd. Controleer de vloeibare voorraad.</p>':'')+(changed?'<p class="warn">Eenheid gewijzigd. Vul de order voor de mengtanks opnieuw in.</p>':'')+'<section data-line data-feed="'+fu+'" data-unit="'+unit+'" style="padding:12px;border:1px solid #bed4ce;border-radius:12px;margin:8px 0"><label>Product<select style="width:100%"><option value="">Kies product</option>'+options(products,l.id)+'</select></label>'+(p?'<div style="'+grid+'">'+(p.route==='direct'?'':field('tank',unit==='m3'?'Vloeibaar eindproduct (m³)':'Via mengtanks (kg)',changed?'':l.tank||''))+(p.route==='tank'?'':field('direct','Direct naar jackering (kg)',l.direct||''))+'</div><details '+(l.ready||l.feed?'open':'')+'><summary>Beschikbare tussenvoorraad</summary><div style="'+grid+'">'+field('feed','Vloeibaar product vóór centrifuge ('+liquid(fu)+')',resetFeed?'':l.feed||'')+field('ready','Droog poeder na centrifuge (kg)',l.ready||'')+'</div></details>':'')+button('drop'+i,'Regel verwijderen')+'</section>';
    }).join('')+button('add','Product toevoegen')+(lines.length?button('preview','Berekenen',true):'');
   }else if(!products.length)content+='<p>Maak eerst een productprofiel via Producten of vraag de beheerder om dit te doen.</p>';
   if(preview||data.day)content+=summary(preview||data.day);
   if(preview?.canApply&&data.canCorrect){const limit=Number(c.correctionLimit)||0;content+='<details data-correction style="margin:10px 0"><summary>Handmatig corrigeren (maximaal '+limit+'%)</summary><p class="help">Alleen binnen de grens die de hoofdbeheerder heeft ingesteld. De berekende waarde blijft bewaard.</p><div style="'+grid+'">'+Object.entries(preview.needs).map(([k,v])=>'<label style="min-width:0">'+esc(k)+' (berekend '+fmt(v)+' u)<input type="number" step="0.25" inputmode="decimal" style="width:100%;min-width:0" data-corr="'+esc(k)+'" min="'+Math.round(v*(100-limit))/100+'" max="'+Math.round(v*(100+limit))/100+'" value="'+v+'"></label>').join('')+'</div><label>Reden<input data-corr-reason maxlength="200" style="width:100%"></label></details>';}
   if(preview?.canApply)content+='<p>Toepassen vervangt voor deze datum de vraag van de vier productieprocessen. Je dienstregistratie blijft ongewijzigd.</p>'+button('apply','Toepassen op urenplanning',true);
   if(data.day&&data.canPlan)content+=button('reset','Standaardnormen herstellen');
  }
  d.innerHTML=header+content+'<p role="status" aria-live="polite" style="color:#773b13"></p>';
  const bind=(id,fn)=>{const b=$('[data-f="'+id+'"]');if(b)b.onclick=()=>{if(!pending)fn();};};
  bind('close',()=>d.close());
  if(manage){
   bind('save-limit',()=>{const v=$('[data-correction-limit]').valueAsNumber;if(!Number.isInteger(v)||v<0||v>50){message('Kies een percentage van 0 tot 50.');return;}send({action:'correction-policy',limit:v});});
   const list=$('[data-list]');
   function add(item,checked,copy=false){
    const row=document.createElement('section');
    row.style.cssText='padding:12px;border:1px solid #bed4ce;border-radius:12px;margin:10px 0';
    row.innerHTML='<div style="'+grid+'"><label style="min-width:0">Machinenaam<input data-name maxlength="60" style="width:100%;min-width:0" placeholder="Naam"></label><label>Type<select style="width:100%"><option value="">Kies type</option>'+types.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')+'</select></label><label data-custom>Eigen type<input maxlength="60" placeholder="Bijv. Jackering" style="min-width:0;width:100%"></label></div><div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:20px">Beschikbaar</label>'+button('copy-machine','Dupliceren')+button('remove','Verwijderen')+'</div>';
    const name=row.querySelector('[data-name]'),type=row.querySelector('select');
    name.value=item?.name||'';type.value=String(item?.type??'');
    const custom=row.querySelector('[data-custom]');
    custom.querySelector('input').value=item?.label||'';
    type.onchange=()=>{custom.hidden=type.value!=='4';custom.style.display=custom.hidden?'none':'';};
    type.onchange();
    row.querySelector('[data-f=copy-machine]').onclick=()=>{
     if(!pending)add({name:(name.value.slice(0,53)+' kopie').trim(),type:type.value,label:custom.querySelector('input').value},row.querySelector('[type=checkbox]').checked,true);
    };
    row.querySelector('[type=checkbox]').checked=checked;
    row.querySelector('[data-f=remove]').onclick=()=>{if(!pending&&(!item||copy||confirm('Machine “'+item.name+'” verwijderen na opslaan? Bestaande dagberekeningen blijven bewaard.')))row.remove();};
    list.append(row);
    if(!item||copy)row.scrollIntoView({block:'center'});
   }
   c.equipment.forEach((item,i)=>add(item,c.machines[i]));
   bind('new',()=>add(null,true));
   bind('save',()=>{
    const rows=[...list.children];
    const equipment=[];
    for(const row of rows){
     const name=row.querySelector('[data-name]').value.trim(),v=row.querySelector('select').value,label=row.querySelector('[data-custom] input').value.trim();
     if(!name||!v||v==='4'&&!label){
      message('Vul de machinenaam en het type in.');row.scrollIntoView({block:'center'});return;
     }
     equipment.push({name,type:Number(v),...(v==='4'?{label}:{})});
    }
    send({action:'machines',equipment,machines:rows.map(r=>r.querySelector('[type=checkbox]').checked)});
   });
   return;
  }
  for(const name of ['day','catalog','machines','bags'])bind(name,()=>{if(tab==='day'&&data.canPlan&&products.length)lines=readLines();preview=null;draw(name);d.scrollTop=0;});
  bind('save-machines',()=>send({action:'catalog',catalog:{...c,machines:all('[data-machine]').map(x=>x.checked)}}));
  if(tab==='bags'){
   const output=$('[data-bag-result]');
   const raw=()=>Object.fromEntries([...all('input[type=number]').map(e=>[e.name,e.value===''?0:e.valueAsNumber]),['period',$('[name=period]').value]]);
   const input=()=>({id:profile.id||crypto.randomUUID(),name:$('[name=name]').value.trim(),profile:raw()});
   $('[data-bag-id]').onchange=e=>draw('bags',(c.bags||[]).find(x=>x.id===e.target.value));
   let revision=0;
   all('input,[name=period]').forEach(e=>e.oninput=()=>{revision++;output.replaceChildren();message('');});
   const calculate=async()=>{
    const rev=revision;
    try{
     const {result:r}=await api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'estimate',version:data.version,profile:raw()})});
     if(rev!==revision||!output.isConnected)return;
     output.innerHTML='<section style="background:#edf6f3;padding:12px;border-radius:12px"><h3>Poeder per tank · '+fmt(r.tankIn)+' kg</h3><p>'+fmt(r.rate)+' kg per centrifuge per uur. '+r.active+' beschikbaar · samen '+fmt(r.groupRate)+' kg per uur.</p>'+
      (r.active?'<p>Poeder voor één tank in '+fmt(r.hoursPerTank)+' uur.</p>':'<p>Geen centrifuge beschikbaar.</p>')+
      (r.tanks?'<h3>Doel per '+r.profile.period+' · '+fmt(r.profile.target)+' m³</h3><p>'+fmt(r.tanks)+' volle tankvullingen leveren '+fmt(r.volume)+' m³. Nodig · '+fmt(r.requiredBB)+' BB’s met samen '+fmt(r.requiredKg)+' kg poeder.'+(r.active?' Geschatte draaitijd samen met '+r.active+' centrifuges · '+fmt(r.hours)+' uur.':'')+'</p>':'')+
      '<p>Raming zonder voorraad of stilstand. Alleen de centrifuges zijn meegerekend. Controleer aanvoer en mengcapaciteit afzonderlijk.</p>'+
      button('take','Overnemen in productformulier')+'<p>Neemt kg poeder per uur en per tank over. Nieuwe producten krijgen ook m³ per tank. Bestaande kg-profielen behouden hun gewicht. Controleer de overige gegevens en sla het product apart op. Een KPI maakt geen dagorder aan.</p></section>';
     bind('take',()=>{
      const name=$('[name=name]').value.trim();
      const p=products.find(x=>x.name.toLowerCase()===name.toLowerCase());
      if(p?.route==='direct'){message('Kies een product met mengtankroute.');return;}
      const volume=!p||p.tankUnit==='m3';
      draw('catalog',{...p,name,...(!p||p.measure?{measure:{measuredHours:r.profile.hours,measuredCount:r.profile.count}}:{}),rate:r.rate,tankIn:r.tankIn,...(volume?{tankUnit:'m3',tankOut:r.profile.volume}:{})});d.scrollTop=0;
     });
    }catch(e){if(output.isConnected)message(e.message);}
   };
   bind('estimate',calculate);
   bind('save-bag',()=>send({action:'bags',...input()}));
   if(profile.id)calculate();
  }
  if(tab==='catalog'){
   const flowUnit=$('[name=feedUnit]'),liquidLabel=()=>liquid(flowUnit.value);
   flowUnit.value=profile.feedUnit||'kg';
   const auto=$('[name=estimateFeed]'),feed=$('[name=feedRate]'),est=$('[data-measure]'),explain=$('[data-estimate]');
   let manual=profile.measure?'':feed.value;
   auto.checked=!!profile.measure;
   const updateFeed=()=>{
    est.hidden=!auto.checked;feed.readOnly=auto.checked;
    if(!auto.checked){feed.value=manual;return;}
    const [big,small,a,b,h,n]=['large','small','largeUsed','smallUsed','measuredHours','measuredCount'].map(k=>Number($('[name='+k+']').value));
    const total=a*big+b*small,mh=h*n;
    feed.value='';
    if(!Number.isInteger(n)||n<1||n>100||h<=0||a<0||b<0||!(total>0)||(a&&!(big>0))||(b&&!(small>0))){
     explain.textContent='Vul de opbrengst en het verwerkte deel van minstens één batch in, plus de meetduur en het aantal centrifuges.';return;
    }
    feed.value=String(Number((total/mh).toPrecision(12)));
    explain.textContent='Schatting · '+fmt(total)+' '+liquidLabel()+' gedeeld door '+fmt(mh)+' machine-uren = '+fmt(total/mh)+' '+liquidLabel()+' per centrifuge per uur.';
   };
   auto.onchange=()=>{if(auto.checked)manual=feed.value;updateFeed();};
   for(const k of ['large','small','largeUsed','smallUsed','measuredHours','measuredCount'])$('[name='+k+']').oninput=()=>{if(auto.checked)updateFeed();};
   updateFeed();
   const updateLabels=()=>{
    for(const [key,text] of [['large','Vloeibaar product per grote batch'],['small','Vloeibaar product per kleine batch'],['feedRate','Vloeibare invoer per machine-uur']]){
     $('[name='+key+']').parentElement.firstChild.textContent=text+' ('+liquidLabel()+')';
    }
   };
   updateLabels();flowUnit.onchange=()=>{
    for(const key of ['large','small'])$('[name='+key+']').value='';
    manual='';updateLabels();updateFeed();
   };
   const unit=$('[name=tankUnit]'),out=$('[name=tankOut]');
   unit.value=profile.tankUnit||'kg';
   const labelUnit=()=>{out.parentElement.firstChild.textContent=unit.value==='m3'?'M³ vloeibaar eindproduct per tank':'Kg eindproduct per tank';};
   labelUnit();unit.onchange=()=>{out.value='';labelUnit();};
   const route=$('[name=route]');
   route.onchange=()=>{$('[data-tank]').hidden=route.value==='direct';$('[data-direct]').hidden=route.value==='tank';};route.onchange();
   $('[data-select]').onchange=e=>draw('catalog',products.find(x=>x.id===e.target.value));
   bind('copy',()=>draw('catalog',{...profile,id:undefined,name:profile.name+' kopie'}));
   bind('save-product',()=>{
    const r={name:$('[name=name]').value.trim(),id:profile.id||crypto.randomUUID(),route:route.value,tankUnit:unit.value,feedUnit:flowUnit.value};
    if(auto.checked){updateFeed();r.measure={};if(!feed.value){message('Controleer de verwerkte batches en de centrifugemeting.');return;}}
    for(const input of all('input[type=number]')){
     if(input.closest('[hidden]'))continue;
     if(!input.value||!input.checkValidity()){message('Controleer '+input.parentElement.textContent+'.');return;}
     if(input.closest('[data-measure]'))r.measure[input.name]=input.valueAsNumber;
     else r[input.name]=input.valueAsNumber;
    }
    send({action:'catalog',catalog:{...c,products:[...products.filter(x=>x.id!==r.id),r]}});
   });
  }
  if(tab==='day'){
   all('[data-line]').forEach((el,i)=>{
    el.querySelector('select').onchange=e=>{lines=readLines();lines[i]={id:e.target.value};preview=null;draw('day');};
    el.oninput=()=>{preview=null;$('[data-f="apply"]')?.remove();$('[data-result]')?.remove();};
    bind('drop'+i,()=>{lines=readLines();lines.splice(i,1);preview=null;draw('day');});
   });
   bind('add',()=>{lines=readLines();lines.push({id:products.length===1?products[0].id:''});preview=null;draw('day');});
   bind('preview',()=>{lines=readLines();send({action:'preview',lines});});
   bind('apply',()=>{if(!preview)return;const inputs=all('[data-corr]'),corrections=Object.fromEntries(inputs.map(e=>[e.dataset.corr,e.value===''?NaN:e.valueAsNumber]));const changed=inputs.some(e=>e.valueAsNumber!==preview.needs[e.dataset.corr]);if(changed&&Object.values(corrections).some(v=>!Number.isFinite(v))){message('Vul bij iedere processtap een aantal uren in.');return;}send({action:'apply',preview,lines:readLines(),confirm:true,...(changed?{corrections,reason:$('[data-corr-reason]')?.value||''}:{})});});
   bind('reset',()=>{if(confirm('Orders voor deze dienst verwijderen en de standaardnormen gebruiken?'))send({action:'reset'});});
  }
 }
 draw('day');d.showModal();
}
