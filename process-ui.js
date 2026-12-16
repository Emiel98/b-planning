// Procesbeheer (P3). Serialized into the browser bundle; uses the page's own helpers (app, api, esc, fmt, pagehead,
// footer, today, showToast). Every action is checked again by the server; buttons only follow the returned rights.
export async function pbRenderProcess(){
 const S=pbRenderProcess.s||(pbRenderProcess.s={tab:'overzicht',date:today(),lines:[],preview:null});
 if(window.pbProcessOpen){Object.assign(S,window.pbProcessOpen,{preview:null});window.pbProcessOpen=null;}
 const host=document.createElement('div');host.className='pb-process';
 app.innerHTML=pagehead('Procesbeheer','Processtappen, installaties, routes en productieorders. Alle productiegegevens stel je hier zelf in.');app.appendChild(host);app.insertAdjacentHTML('beforeend',footer());
 let data=null,busy=false;
 const fmt=v=>Number(v).toLocaleString('nl-NL',{maximumFractionDigits:3});
 const n=v=>v===null||v===undefined||v===''?'—':fmt(v);
 const unit=id=>data.config.units.find(u=>u.id===id)?.name||'—';
 const stepName=id=>data.config.steps.find(s=>s.id===id)?.name||'—';
 const btn=(attrs,label,primary=false)=>'<button type="button" class="btn '+(primary?'':'secondary')+' small" '+attrs+'>'+label+'</button>';
 const say=(text,bad=false)=>{const box=host.querySelector('[data-p-status]');if(box){box.textContent=text;box.style.color=bad?'#a32020':'#1d5c3a';}};
 async function load(){data=await api('/api/process?date='+encodeURIComponent(S.date));}
 async function send(body,done){
  if(busy)return;busy=true;
  try{const r=await api('/api/process?date='+encodeURIComponent(S.date),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:data.version,...body})});
   if(body.action==='preview'){S.preview=r.result;draw();host.querySelector('[data-p-result]')?.scrollIntoView({block:'start'});return;}
   data=r;S.preview=null;draw();if(done)done();say('Opgeslagen.');}
  catch(e){say(e.message,true);if(e.status===409&&!String(e.message).includes('in gebruik'))try{await load();}catch{}}
  finally{busy=false;}
 }
 const FIELDS={
  step:[['name','Naam','text'],['task','Werkzaamheid in de personeelsplanning','task'],['mode','Werkwijze','mode'],['inUnit','Invoereenheid','unit'],['outUnit','Uitvoereenheid','unit'],
   ['batchIn','Invoer per batch','num','batch'],['batchOut','Uitvoer per batch','num','batch'],['batchHours','Batchduur (uur)','num','batch'],['laborPerBatch','Personeelsuren per batch','num','batch'],
   ['ratePerHour','Uitvoer per installatie-uur','num','continu'],['ratePerHour','Uitvoer per personeelsuur','num','personeel'],['inPerOut','Invoer per eenheid uitvoer','num','continu personeel'],['laborPerHour','Personeelsuren per machine-uur','num','continu'],
   ['lossPercent','Productieverlies (%)','num'],['setupHours','Voorbereiding per order (uur)','num'],['cleanupHours','Reiniging per order (uur)','num'],['note','Toelichting of bron','text']],
  installation:[['name','Naam','text'],['stepId','Processtap','step'],['active','In gebruik','bool'],['batchIn','Afwijkende invoer per batch','num'],['batchOut','Afwijkende uitvoer per batch','num'],['batchHours','Afwijkende batchduur (uur)','num'],['note','Toelichting','text']],
  unit:[['name','Naam','text'],['kind','Soort','kind']],
  conversion:[['from','1 eenheid van','unit'],['to','is gelijk aan (factor ×)','unit'],['factor','Factor','num'],['note','Bron of toelichting','text']],
  product:[['name','Naam','text'],['routes','Routes','routes'],['note','Toelichting','text']]
 };
 const LIST={step:'steps',installation:'installations',unit:'units',conversion:'conversions',product:'products',route:'routes'};
 const CAN={step:['steps','stepsDelete'],installation:['installations','installationsDelete'],unit:['units','unitsDelete'],conversion:['units','unitsDelete'],product:['products','productsDelete'],route:['routes','routesDelete']};
 const options=(list,value,empty='Kies…')=>'<option value="">'+esc(empty)+'</option>'+list.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>').join('');
 function input([key,label,type,modes],item){
  const v=item?.[key],wrap=h=>'<label style="min-width:0" data-p-field="'+key+'"'+(modes?' data-modes="'+modes+'"':'')+'>'+esc(label)+h+'</label>';
  if(type==='text')return wrap('<input name="'+key+'" maxlength="300" value="'+esc(v||'')+'" style="width:100%">');
  if(type==='num')return wrap('<input name="'+key+'" type="number" step="any" min="0" inputmode="decimal" placeholder="Onbekend" value="'+(v??'')+'" style="width:100%">');
  if(type==='bool')return '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="'+key+'" '+(v!==false?'checked':'')+' style="width:20px">'+esc(label)+'</label>';
  // Keep a configured task even when it is missing from Werkzaamheden beheren, so editing never drops it silently.
  if(type==='task')return wrap('<select name="task" style="width:100%">'+options([...data.tasks.map(t=>[t,t]),...(v&&!data.tasks.includes(v)?[[v,v+' (ontbreekt in Werkzaamheden beheren)']]:[])],v,'Kies werkzaamheid…')+'</select>');
  if(type==='mode')return wrap('<select name="mode" style="width:100%">'+options(Object.entries(data.modes),v,'Nog niet bekend')+'</select>');
  if(type==='unit')return wrap('<select name="'+key+'" style="width:100%">'+options(data.config.units.map(u=>[u.id,u.name]),v,'Nog niet bekend')+'</select>');
  if(type==='kind')return wrap('<select name="kind" style="width:100%">'+options(Object.entries(data.unitKinds),v)+'</select>');
  if(type==='step')return wrap('<select name="stepId" style="width:100%">'+options(data.config.steps.map(s=>[s.id,s.name]),v,'Niet gekoppeld')+'</select>');
  if(type==='routes')return '<fieldset style="border:1px solid #c5dad6;border-radius:9px;padding:8px"><legend>'+esc(label)+'</legend>'+data.config.routes.map(r=>'<label style="display:flex;gap:8px"><input type="checkbox" name="routes" value="'+esc(r.id)+'" '+((v||[]).includes(r.id)?'checked':'')+' style="width:20px">'+esc(r.name)+'</label>').join('')+'</fieldset>';
 }
 function routeRows(steps){return steps.map((s,i)=>'<div data-route-row style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,2fr) auto auto auto;gap:6px;align-items:end;margin:6px 0"><label style="min-width:0">Stap '+(i+1)+'<select data-r-step style="width:100%">'+options(data.config.steps.map(x=>[x.id,x.name]),s.stepId)+'</select></label><label style="min-width:0">Volgorde<select data-r-timing style="width:100%" '+(i?'':'disabled')+'>'+Object.entries(data.timings).map(([k,l])=>'<option value="'+k+'" '+((s.timing||'na')===k?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-r-optional '+(s.optional?'checked':'')+' style="width:18px">Optioneel</label>'+btn('data-r-up="'+i+'" aria-label="Omhoog"','↑')+btn('data-r-del="'+i+'" aria-label="Verwijderen"','×')+'</div>').join('');}
 function edit(entity,item){
  const d=document.createElement('dialog');d.className='pq-dialog';d.setAttribute('aria-labelledby','p-edit-title');
  const title={step:'Processtap',installation:'Installatie',unit:'Eenheid',conversion:'Omzetting',product:'Product',route:'Productieroute'}[entity];
  let routeSteps=structuredClone(item?.steps||[{stepId:'',optional:false,timing:'na'}]);
  const body=()=>entity==='route'?'<label>Naam<input name="name" maxlength="80" value="'+esc(item?.name||'')+'" style="width:100%"></label><p class="help">Volgorde van boven naar beneden. Een optionele stap kun je per order overslaan. Gelijktijdig betekent: start zodra de vorige stap de eerste batch heeft afgerond.</p><div data-route-steps>'+routeRows(routeSteps)+'</div>'+btn('data-r-add','+ Stap toevoegen'):FIELDS[entity].map(f=>input(f,item)).join('');
  d.innerHTML='<form style="display:grid;gap:10px;max-width:640px"><h2 id="p-edit-title">'+(item?'':'Nieuwe ')+title.toLowerCase().replace(/^./,c=>item?c.toUpperCase():c)+'</h2><p class="help">Laat een getal leeg als je het nog niet weet. Het onderdeel wordt dan als onvolledig gemeld en niet doorgerekend.</p><div data-p-form style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px">'+body()+'</div><p role="alert" style="color:#a32020"></p><div class="controls"><button type="button" class="btn quiet" data-p-cancel>Annuleren</button><button type="submit" class="btn">Opslaan</button></div></form>';
  const form=d.querySelector('form'),err=d.querySelector('[role=alert]');
  const syncModes=()=>{const mode=form.elements.mode?.value||'';form.querySelectorAll('[data-modes]').forEach(el=>{const show=!mode||el.dataset.modes.split(' ').includes(mode);el.hidden=!show;el.style.display=show?'':'none';el.querySelectorAll('input').forEach(i=>i.disabled=!show);});
   const dup=[...form.querySelectorAll('[data-p-field="ratePerHour"]')].filter(el=>!el.hidden);dup.slice(1).forEach(el=>{el.hidden=true;el.style.display='none';el.querySelector('input').disabled=true;});};
  if(form.elements.mode){form.elements.mode.onchange=syncModes;syncModes();}
  const readRoute=()=>[...form.querySelectorAll('[data-route-row]')].map(r=>({stepId:r.querySelector('[data-r-step]').value,timing:r.querySelector('[data-r-timing]').value,optional:r.querySelector('[data-r-optional]').checked}));
  const redrawRoute=()=>{form.querySelector('[data-route-steps]').innerHTML=routeRows(routeSteps);};
  form.onclick=e=>{const t=e.target.closest('button');if(!t)return;
   if(t.matches('[data-p-cancel]'))d.close();
   if(t.matches('[data-r-add]')){routeSteps=readRoute();routeSteps.push({stepId:'',optional:false,timing:'na'});redrawRoute();}
   if(t.dataset.rDel!==undefined){routeSteps=readRoute();routeSteps.splice(Number(t.dataset.rDel),1);redrawRoute();}
   if(t.dataset.rUp!==undefined){const i=Number(t.dataset.rUp);routeSteps=readRoute();if(i>0)[routeSteps[i-1],routeSteps[i]]=[routeSteps[i],routeSteps[i-1]];redrawRoute();}};
  form.onsubmit=ev=>{ev.preventDefault();const f=form.elements,out={id:item?.id};
   if(entity==='route'){out.name=f.name.value;out.steps=readRoute();}
   else for(const [key,,type] of FIELDS[entity]){const el=form.querySelector('[name="'+key+'"]:not(:disabled)');if(type==='routes'){out.routes=[...form.querySelectorAll('[name=routes]:checked')].map(x=>x.value);continue;}if(!el){out[key]=null;continue;}
    out[key]=type==='bool'?el.checked:type==='num'?(el.value===''?null:el.valueAsNumber):el.value||(type==='text'?'':null);}
   if(entity==='installation'&&item?.outage)out.outage=item.outage;
   err.textContent='';send({action:'save',entity,item:out},()=>d.close()).then(()=>{const m=host.querySelector('[data-p-status]')?.textContent;if(d.open&&m&&m!=='Opgeslagen.')err.textContent=m;});};
  d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
 }
 function outage(inst){
  const d=document.createElement('dialog');d.className='pq-dialog';
  d.innerHTML='<form style="display:grid;gap:10px"><h2>Storing · '+esc(inst.name)+'</h2><label>Reden<input name="reason" maxlength="120" required></label><label>Verwacht beschikbaar na (optioneel)<input type="date" name="until"></label><div class="controls"><button type="button" class="btn quiet" data-p-cancel>Annuleren</button><button type="submit" class="btn">Storing melden</button></div></form>';
  const form=d.querySelector('form');form.querySelector('[data-p-cancel]').onclick=()=>d.close();
  form.onsubmit=ev=>{ev.preventDefault();send({action:'outage',id:inst.id,out:true,reason:form.elements.reason.value,until:form.elements.until.value||null},()=>d.close());};
  d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
 }
 const list=(entity,rows,cols,extra=()=>'')=>{const [manage,remove]=CAN[entity];
  return (data.can[manage]?btn('data-p-new="'+entity+'"','+ Toevoegen',true):'')+'<div class="tablewrap"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c[0])+'</th>').join('')+'<th></th></tr></thead><tbody>'+(rows.length?rows.map((r,i)=>'<tr>'+cols.map(c=>'<td data-label="'+esc(c[0])+'">'+c[1](r)+'</td>').join('')+'<td style="white-space:nowrap">'+(data.can[manage]?btn('data-p-edit="'+entity+'" data-id="'+esc(r.id)+'"','Bewerken'):'')+(entity==='step'&&data.can.steps?btn('data-p-up="'+i+'" aria-label="Omhoog"','↑'):'')+(data.can[remove]?btn('data-p-del="'+entity+'" data-id="'+esc(r.id)+'"','Verwijderen'):'')+extra(r)+'</td></tr>').join(''):'<tr><td colspan="'+(cols.length+1)+'">Nog niets ingesteld.</td></tr>')+'</tbody></table></div>';};
 function overview(){
  const c=data.config,empty=!['units','steps','installations','routes'].some(k=>c[k].length);
  const issues=data.issues.length?'<section class="card pad" data-p-issues style="border-left:4px solid #c27a00"><h2>Ontbrekende gegevens</h2><p class="help">Deze stappen kunnen pas worden doorgerekend als je de gegevens invult. Er worden geen waarden aangenomen.</p><ul>'+data.issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>':'<section class="card pad"><p>Alle processtappen zijn volledig ingesteld.</p></section>';
  const template=empty&&data.can.steps&&data.can.installations&&data.can.routes&&data.can.units?'<section class="card pad"><h2>Beginnen</h2><p>Laad de procesketen van Ploeg B met alleen de opgegeven gegevens: 3 autoclaven (1 kleine buiten werking), 4 centrifuges, mengtanks A, C en E, jackering, 650 kg per bigbag, 0,7 BB per centrifuge-uur (7 BB in 2,5 uur met 4 centrifuges) en 7 BB → circa 2,5 m³ per mengtank. Alle andere waarden blijven leeg tot jij ze invult.</p>'+btn('data-p-template','Startproces Ploeg B laden',true)+'</section>':'';
  const routes=c.routes.map(r=>'<li><strong>'+esc(r.name)+'</strong>: '+r.steps.map((s,i)=>(i?(s.timing==='parallel'?' ⇉ ':' → '):'')+esc(stepName(s.stepId))+(s.optional?' (optioneel)':'')).join('')+'</li>').join('');
  return template+issues+'<section class="card pad"><h2>Productieroutes</h2>'+(routes?'<ul data-p-routes>'+routes+'</ul>':'<p>Nog geen routes.</p>')+'<p class="help">→ na de vorige stap · ⇉ gelijktijdig na de eerste batch</p></section>';
 }
 function stepsTab(){return list('step',data.config.steps,[['Stap',s=>'<strong>'+esc(s.name)+'</strong><small style="display:block">'+esc(s.note||'')+'</small>'],['Werkwijze',s=>esc(data.modes[s.mode]||'Nog niet bekend')],['Werkzaamheid',s=>esc(s.task||'—')],['In → uit',s=>esc(unit(s.inUnit))+' → '+esc(unit(s.outUnit))],['Gegevens',s=>s.mode==='batch'?n(s.batchIn)+' → '+n(s.batchOut)+' per batch · '+n(s.batchHours)+' u · '+n(s.laborPerBatch)+' pers.u':s.mode?n(s.ratePerHour)+' per uur · invoer '+n(s.inPerOut)+' per eenheid'+(s.mode==='continu'?' · '+n(s.laborPerHour)+' pers.u/u':''):'—'],['Verlies',s=>s.lossPercent==null?'—':fmt(s.lossPercent)+'%']]);}
 function installationsTab(){return list('installation',data.config.installations,[['Installatie',i=>'<strong>'+esc(i.name)+'</strong>'],['Stap',i=>esc(stepName(i.stepId))],['Status',i=>!i.active?'Uit':i.outage?'<span class="tag warn">Storing: '+esc(i.outage.reason)+(i.outage.until?' t/m '+esc(i.outage.until):'')+'</span>':'Beschikbaar'],['Afwijkende batch',i=>i.batchIn==null&&i.batchOut==null&&i.batchHours==null?'—':n(i.batchIn)+' → '+n(i.batchOut)+' · '+n(i.batchHours)+' u']],i=>data.can.outage?(i.outage?btn('data-p-restore="'+esc(i.id)+'"','Weer beschikbaar'):btn('data-p-outage="'+esc(i.id)+'"','Storing melden')):'');}
 function unitsTab(){return '<h2>Eenheden</h2>'+list('unit',data.config.units,[['Eenheid',u=>esc(u.name)],['Soort',u=>esc(data.unitKinds[u.kind])]])+'<h2 style="margin-top:20px">Omzettingen</h2><p class="help">1 eenheid links is gelijk aan factor × de eenheid rechts. De omgekeerde richting wordt automatisch berekend.</p>'+list('conversion',data.config.conversions,[['Omzetting',c=>'1 '+esc(unit(c.from))+' = '+fmt(c.factor)+' '+esc(unit(c.to))],['Bron',c=>esc(c.note||'—')]]);}
 function routesTab(){return list('route',data.config.routes,[['Route',r=>'<strong>'+esc(r.name)+'</strong>'],['Stappen',r=>r.steps.map(s=>esc(stepName(s.stepId))+(s.optional?' (opt.)':'')+(s.timing==='parallel'?' ⇉':'')).join(' → ')]]);}
 function productsTab(){return list('product',data.config.products,[['Product',p=>'<strong>'+esc(p.name)+'</strong>'],['Routes',p=>p.routes.map(id=>esc(data.config.routes.find(r=>r.id===id)?.name||'?')).join(', ')]]);}
 function lineHtml(l,i){const product=data.config.products.find(p=>p.id===l.productId),routes=data.config.routes.filter(r=>product?.routes.includes(r.id)),route=routes.find(r=>r.id===l.routeId);
  return '<section data-p-line style="border:1px solid #bed4ce;border-radius:12px;padding:10px;margin:8px 0"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px"><label>Product<select data-l="productId" style="width:100%">'+options(data.config.products.map(p=>[p.id,p.name]),l.productId)+'</select></label><label>Route<select data-l="routeId" style="width:100%">'+options(routes.map(r=>[r.id,r.name]),l.routeId)+'</select></label><label>Hoeveelheid<input data-l="quantity" type="number" step="any" min="0" inputmode="decimal" value="'+(l.quantity??'')+'" style="width:100%"></label><label>Eenheid<select data-l="unit" style="width:100%">'+options(data.config.units.map(u=>[u.id,u.name]),l.unit)+'</select></label></div>'+
   (route?'<details><summary>Optionele stappen en beschikbare voorraad</summary>'+route.steps.map(s=>'<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:6px 0"><strong style="min-width:110px">'+esc(stepName(s.stepId))+'</strong>'+(s.optional?'<label style="display:flex;gap:6px"><input type="checkbox" data-skip="'+esc(s.stepId)+'" '+((l.skip||[]).includes(s.stepId)?'checked':'')+' style="width:18px">Overslaan</label>':'')+'<label>Voorraad ('+esc(unit(data.config.steps.find(x=>x.id===s.stepId)?.outUnit))+')<input type="number" step="any" min="0" data-stock="'+esc(s.stepId)+'" value="'+(l.stock?.[s.stepId]??'')+'" style="width:110px"></label></div>').join('')+'</details>':'')+btn('data-l-del="'+i+'"','Regel verwijderen')+'</section>';}
 const readLines=()=>[...host.querySelectorAll('[data-p-line]')].map(el=>{const get=k=>el.querySelector('[data-l="'+k+'"]').value;const q=el.querySelector('[data-l="quantity"]');return {productId:get('productId'),routeId:get('routeId'),quantity:q.value===''?null:q.valueAsNumber,unit:get('unit')||null,skip:[...el.querySelectorAll('[data-skip]:checked')].map(x=>x.dataset.skip),stock:Object.fromEntries([...el.querySelectorAll('[data-stock]')].filter(x=>x.value!=='').map(x=>[x.dataset.stock,x.valueAsNumber]))};});
 function resultHtml(r,saved){
  return '<section class="card pad" data-p-result><h2>'+(saved?'Toegepast'+(r.appliedBy?' door '+esc(r.appliedBy):''):'Berekening')+'</h2>'+
   (r.issues.length?'<div data-p-missing style="border-left:4px solid #a32020;padding-left:10px"><strong>Kan niet worden toegepast</strong><ul>'+r.issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'')+
   (r.warnings.length?'<ul>'+r.warnings.map(x=>'<li class="warn">'+esc(x)+'</li>').join('')+'</ul>':'')+
   '<h3>Personeelsuren per werkzaamheid</h3>'+(Object.keys(r.needs).length?Object.entries(r.needs).map(([t,h])=>'<p style="display:flex;justify-content:space-between;max-width:420px"><span>'+esc(t)+'</span><b>'+fmt(h)+' u</b></p>').join(''):'<p>Geen.</p>')+
   r.orders.map(o=>'<h3>'+esc(o.product)+' · '+esc(o.route)+'</h3>'+(o.leadTime!=null?'<p>Minimale doorlooptijd '+fmt(o.leadTime)+' u (optimistische ondergrens)</p>':'')+'<div class="tablewrap"><table><thead><tr><th>Stap</th><th>Te maken</th><th>Invoer</th><th>Machine</th><th>Personeel</th></tr></thead><tbody>'+o.steps.map(s=>'<tr><td data-label="Stap">'+esc(s.name)+'</td><td data-label="Te maken">'+fmt(s.produce)+' '+esc(unit(s.outUnit))+(s.stock?' (voorraad '+fmt(s.stock)+')':'')+'</td><td data-label="Invoer">'+fmt(s.input)+' '+esc(unit(s.inUnit))+'</td><td data-label="Machine">'+(s.batches?s.batches+' batch(es)':s.machineHours?fmt(s.machineHours)+' machine-u':'—')+(s.installations?.length?'<small style="display:block">'+s.installations.map(x=>esc(x.name)+' '+fmt(x.hours)+' u').join(', ')+'</small>':'')+'</td><td data-label="Personeel">'+fmt(s.laborHours)+' u</td></tr>').join('')+'</tbody></table></div>').join('')+
   (r.capacity.length?'<h3>Capaciteit'+(r.bottleneck?' · knelpunt: '+esc(r.bottleneck):'')+'</h3>'+r.capacity.map(c=>'<p>'+esc(c.step)+': '+fmt(c.needed)+' / '+fmt(c.available)+' machine-uur'+(c.utilization!=null?' ('+fmt(c.utilization)+'%)':'')+(c.down.length?' · niet beschikbaar: '+esc(c.down.join(', ')):'')+'</p>').join(''):'')+
   (!saved&&r.canApply&&data.can.apply?btn('data-p-apply','Toepassen op personeelsplanning',true):'')+(saved&&data.can.apply?btn('data-p-reset','Orders voor deze dag verwijderen'):'')+'</section>';}
 function dayTab(){
  if(!data.can.calculate)return '<p>Je hebt geen recht om productieorders te berekenen.</p>';
  if(!data.config.products.length)return '<p>Voeg eerst een product met een route toe.</p>';
  if(!S.lines.length)S.lines=data.day?.lines?structuredClone(data.day.lines):[{}];
  return '<section class="card pad"><label>Dag<input type="date" data-p-date value="'+esc(S.date)+'"></label><div data-p-lines>'+S.lines.map(lineHtml).join('')+'</div>'+btn('data-p-addline','+ Orderregel')+' '+btn('data-p-preview','Berekenen',true)+'</section>'+(S.preview?resultHtml(S.preview,false):data.day?resultHtml(data.day,true):'');
 }
 function draw(){
  const tabs=[['overzicht','Overzicht'],['stappen','Processtappen'],['installaties','Installaties'],['routes','Routes'],['producten','Producten'],['eenheden','Eenheden'],['dagorder','Dagorder']];
  host.innerHTML='<nav class="pb-process-tabs" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px" aria-label="Procesbeheer">'+tabs.map(([k,l])=>'<button type="button" class="btn '+(S.tab===k?'':'secondary')+' small" data-p-tab="'+k+'" aria-pressed="'+(S.tab===k)+'">'+l+(k==='overzicht'&&data.issues.length?' ('+data.issues.length+')':'')+'</button>').join('')+'</nav><p data-p-status role="status" aria-live="polite"></p><div data-p-body>'+
   ({overzicht:overview,stappen:stepsTab,installaties:installationsTab,routes:routesTab,producten:productsTab,eenheden:unitsTab,dagorder:dayTab}[S.tab]||overview)()+'</div>';
 }
 host.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||busy)return;const ds=t.dataset;
  if(ds.pTab){if(S.tab==='dagorder'&&host.querySelector('[data-p-line]'))S.lines=readLines();S.tab=ds.pTab;draw();return;}
  if(ds.pNew){edit(ds.pNew,null);return;}
  if(ds.pEdit){edit(ds.pEdit,data.config[LIST[ds.pEdit]].find(x=>x.id===ds.id));return;}
  if(ds.pDel){if(confirm('Verwijderen? Dit kan alleen als het onderdeel nergens meer wordt gebruikt.'))send({action:'delete',entity:ds.pDel,id:ds.id});return;}
  if(ds.pUp!==undefined){const i=Number(ds.pUp);if(i<1)return;const ids=data.config.steps.map(s=>s.id);[ids[i-1],ids[i]]=[ids[i],ids[i-1]];send({action:'order',ids});return;}
  if(ds.pOutage){outage(data.config.installations.find(x=>x.id===ds.pOutage));return;}
  if(ds.pRestore){send({action:'outage',id:ds.pRestore,out:false});return;}
  if(ds.pTemplate!==undefined){send({action:'template'});return;}
  if(ds.pAddline!==undefined){S.lines=readLines();S.lines.push({});S.preview=null;draw();return;}
  if(ds.lDel!==undefined){S.lines=readLines();S.lines.splice(Number(ds.lDel),1);S.preview=null;draw();return;}
  if(ds.pPreview!==undefined){S.lines=readLines();send({action:'preview',lines:S.lines});return;}
  if(ds.pApply!==undefined&&S.preview){send({action:'apply',lines:S.lines,preview:S.preview},()=>showToast('Productieorders toegepast. Genereer de planning of prognose opnieuw.'));return;}
  if(ds.pReset!==undefined){if(confirm('Orders voor deze dag verwijderen? De standaardnormen gelden dan weer.')){S.lines=[];send({action:'reset'});}}
 });
 host.addEventListener('change',async e=>{
  if(e.target.matches('[data-p-date]')){S.date=e.target.value||today();S.lines=[];S.preview=null;try{await load();draw();}catch(x){say(x.message,true);}return;}
  if(e.target.matches('[data-l="productId"],[data-l="routeId"]')){S.lines=readLines();S.preview=null;draw();}
  else if(e.target.closest('[data-p-line]')){S.preview=null;host.querySelector('[data-p-result]')?.remove();}
 });
 try{await load();draw();}catch(e){host.textContent=e.message;}
}
