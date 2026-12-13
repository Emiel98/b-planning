// Serialized with the application's existing browser helpers. All writes are version checked.
export async function pbPlantDialog(date){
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
 const machines=['Autoclaaf groot','Autoclaaf klein 1','Autoclaaf klein 2','Centrifuge 1','Centrifuge 2','Centrifuge 3','Centrifuge 4','Mengtank A','Mengtank C','Mengtank E'];
 const routes={tank:'Via mengtanks',direct:'Direct naar jackering',both:'Beide routes mogelijk'};
 const field=(k,label,v)=>'<label style="min-width:0">'+esc(label)+'<input type="number" step="any" min="0" inputmode="decimal" style="width:100%;min-width:0" name="'+k+'" value="'+esc(String(v??''))+'"></label>';
 const options=(products,id)=>products.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 let lines=(data.day?.orders||[]).map(({id,tank,direct,feed,ready})=>({id,tank,direct,feed,ready}));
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
   draw('day');message('Instellingen opgeslagen. Bestaande dagberekeningen blijven staan tot je ze opnieuw toepast.');
  }catch(e){message(e.message);}finally{pending=false;}
 };
 const summary=r=>'<section data-result style="background:#edf6f3;padding:12px;border-radius:12px"><h3>'+(preview?'Voorstel':'Opgeslagen')+' · personeelsuren</h3>'+
 Object.entries(r.needs).map(([k,v])=>'<p style="display:flex;justify-content:space-between"><span>'+esc(k)+'</span><b>'+fmt(v)+' u</b></p>').join('')+
 r.warnings.map(x=>'<p class="warn">'+esc(x)+'</p>').join('')+
 r.orders.map(o=>'<div style="border-top:1px solid #b2cdc6;padding-top:10px"><strong>'+esc(o.name)+'</strong><p>Per centrifuge per uur · '+fmt(o.rate)+' kg netto.'+(o.tanksPerHour?' Dat is '+fmt(o.tanksPerHour)+' tankvullingen per uur. Alle beschikbare centrifuges samen leveren theoretisch '+fmt(o.groupTanks)+' vullingen per uur als ze dit product draaien.':'')+'</p><p>Autoclaven · '+o.a+' grote en '+o.b+' kleine batches. Resterend voor centrifuges '+fmt(o.extraFeed)+' kg.</p><p>Centrifuges · '+fmt(o.input)+' kg invoer voor '+fmt(o.output)+' kg netto. Samen '+fmt(o.centrifuge)+' machine-uren.</p><p>'+o.tanks+' mengtankvullingen · '+fmt(o.extraFinal)+' kg extra eindproduct. Direct naar jackering '+fmt(o.direct)+' kg eindproduct. Resterende tussenvoorraad '+fmt(o.extraReady)+' kg.</p></div>').join('')+
 '<h3>Machine-uren nodig / beschikbaar</h3>'+r.machineHours.map(x=>'<p>'+esc(x.label)+' · '+fmt(x.needed)+' / '+fmt(x.available)+' u</p>').join('')+
 '<p class="help">Raming voor deze dienst. Machines van hetzelfde type delen de beschikbare uren. Volgorde, ombouw, toezicht en de werkelijke voorraad controleer je zelf. Voorraad wordt niet automatisch doorgeschoven.</p></section>';
 const readLines=()=>all('[data-line]').map(el=>{const obj={id:el.querySelector('select').value};for(const input of el.querySelectorAll('input'))obj[input.name]=input.value===''?0:input.valueAsNumber;return obj;});
 function draw(tab,profile={}){
  const c=data.catalog,products=c.products;
  const header='<header style="display:flex;gap:8px;align-items:center;justify-content:space-between"><h2 id="factory-title">Productieplanning</h2>'+button('close','Sluiten')+'</header><p>Testomgeving · '+esc(pDate(date))+' · kg</p><div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px">'+button('day','Orders',tab==='day')+(data.canEdit?button('catalog','Producten',tab==='catalog')+button('machines','Machines',tab==='machines'):'')+'</div>';
  let content='';
  if(tab==='machines'){
   content='<p>Vink alleen beschikbare machines aan. De instellingen gelden voor nieuwe berekeningen.</p><div style="'+grid+'">'+machines.map((m,i)=>'<label style="display:flex;gap:8px;align-items:center;padding:9px;border:1px solid #c5dad6;border-radius:9px"><input type="checkbox" style="width:20px;flex:none" data-machine '+(c.machines[i]?'checked':'')+'>'+m+'</label>').join('')+'</div>'+button('save-machines','Machines opslaan',true);
  }else if(tab==='catalog'){
   const fields=(title,rows)=>'<h3>'+title+'</h3><div style="'+grid+'">'+rows.map(([k,label])=>field(k,label,profile[k]??(['prep','wash'].includes(k)?0:''))).join('')+'</div>';
   content='<label>Product bewerken<select data-select><option value="">Nieuw product</option>'+options(products,profile.id)+'</select></label><div style="'+grid+'"><label>Productnaam of code<input name="name" maxlength="80" value="'+esc(profile.name||'')+'"></label><label>Route<select name="route">'+Object.entries(routes).map(([k,l])=>'<option value="'+k+'" '+(profile.route===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'+
   fields('1 · Autoclaven',[['large','Kg per grote batch'],['small','Kg per kleine batch'],['batchTime','Machine-uren per batch'],['batchWork','Personeelsuren per batch']])+
   '<p class="help">Kg product voor de centrifuge. Vul 0 in voor een ongeschikt formaat.</p>'+
   fields('2 · Centrifuges',[['feedRate','Invoer kg per machine-uur'],['rate','Netto kg per machine-uur'],['centrifugeWork','Personeelsuren per machine-uur']])+
   '<div data-tank>'+fields('3 · Mengtanks',[['tankIn','Kg uit centrifuge per tank'],['tankOut','Kg eindproduct per tank'],['tankTime','Machine-uren per tank'],['tankWork','Personeelsuren per tank']])+'</div>'+
   '<div data-direct>'+fields('3 · Direct naar jackering',[['directIn','Kg uit centrifuge per 1.000 kg eindproduct'],['directWork','Personeelsuren per 1.000 kg eindproduct']])+'</div>'+
   fields('Extra personeelsuren per product per dienst',[['prep','Voorbereiding'],['wash','Extra schoonmaak']])+
   '<p class="help">Standaard schoonmaak en pauze blijven apart. Gebruik uitsluitend bekende productgegevens.</p>'+button('save-product','Product opslaan',true)+(profile.id?button('copy','Dupliceren'):'');
  }else{
   content=data.free?'<p>Vrije dag. Kies een dienstdatum voor orders.</p>':data.closed?'<p>Deze dienst is gesloten.</p>':'';
   if(data.canPlan&&products.length){
    content+='<p>Vul per product de totale ordergrootte in kg eindproduct in. Gebruik één regel per product. Vul tussenvoorraad alleen in als die beschikbaar is.</p>';
    content+=lines.map((l,i)=>{
     const p=products.find(x=>x.id===l.id);
     return '<section data-line style="padding:12px;border:1px solid #bed4ce;border-radius:12px;margin:8px 0"><label>Product<select style="width:100%"><option value="">Kies product</option>'+options(products,l.id)+'</select></label>'+(p?'<div style="'+grid+'">'+(p.route==='direct'?'':field('tank','Via mengtanks (kg)',l.tank||''))+(p.route==='tank'?'':field('direct','Direct naar jackering (kg)',l.direct||''))+'</div><details '+(l.ready||l.feed?'open':'')+'><summary>Beschikbare tussenvoorraad</summary><div style="'+grid+'">'+field('feed','Vóór centrifuge (kg)',l.feed||'')+field('ready','Na centrifuge (kg)',l.ready||'')+'</div></details>':'')+button('drop'+i,'Regel verwijderen')+'</section>';
    }).join('')+button('add','Product toevoegen')+(lines.length?button('preview','Berekenen',true):'');
   }else if(!products.length)content+='<p>Maak eerst een productprofiel via Producten of vraag de beheerder om dit te doen.</p>';
   if(preview||data.day)content+=summary(preview||data.day);
   if(preview?.canApply)content+='<p>Toepassen vervangt voor deze datum de vraag van de vier productieprocessen. Je dienstregistratie blijft ongewijzigd.</p>'+button('apply','Toepassen op urenplanning',true);
   if(data.day&&data.canPlan)content+=button('reset','Standaardnormen herstellen');
  }
  d.innerHTML=header+content+'<p role="status" aria-live="polite" style="color:#773b13"></p>';
  const bind=(id,fn)=>{const b=$('[data-f="'+id+'"]');if(b)b.onclick=()=>{if(!pending)fn();};};
  bind('close',()=>d.close());
  for(const name of ['day','catalog','machines'])bind(name,()=>{if(tab==='day'&&data.canPlan&&products.length)lines=readLines();preview=null;draw(name);d.scrollTop=0;});
  bind('save-machines',()=>send({action:'catalog',catalog:{...c,machines:all('[data-machine]').map(x=>x.checked)}}));
  if(tab==='catalog'){
   const route=$('[name=route]');
   route.onchange=()=>{$('[data-tank]').hidden=route.value==='direct';$('[data-direct]').hidden=route.value==='tank';};route.onchange();
   $('[data-select]').onchange=e=>draw('catalog',products.find(x=>x.id===e.target.value));
   bind('copy',()=>draw('catalog',{...profile,id:undefined,name:profile.name+' kopie'}));
   bind('save-product',()=>{
    const r={name:$('[name=name]').value.trim(),id:profile.id||crypto.randomUUID(),route:route.value};
    for(const input of all('input[type=number]')){
     if(input.closest('[hidden]'))continue;
     if(!input.value||!input.checkValidity()){message('Controleer '+input.parentElement.textContent+'.');return;}
     r[input.name]=input.valueAsNumber;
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
   bind('apply',()=>{if(preview)send({action:'apply',preview,lines:readLines(),confirm:true});});
   bind('reset',()=>{if(confirm('Orders voor deze dienst verwijderen en de standaardnormen gebruiken?'))send({action:'reset'});});
  }
 }
 draw('day');d.showModal();
}
