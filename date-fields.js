// Shared Dutch segmented date control. The original ISO input remains the form/API value.
export function installDutchDateFields() {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const validIso = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
    const d = new Date(value + 'T12:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0,10) === value;
  };
  const localToday = () => {
    const d = new Date();
    return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const shift = (value, delta) => {
    const d = new Date((validIso(value)?value:localToday())+'T12:00:00Z');
    d.setUTCDate(d.getUTCDate()+delta);
    const iso=d.toISOString().slice(0,10);
    return validIso(iso)?iso:null;
  };
  const calendarIcon = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>';
  const dedicatedBound=new WeakSet();
  function openCalendar(source,picker,publish,fallback){
      if(source.disabled||source.readOnly)return;
      const dialog=document.createElement('dialog');
      dialog.className='pb-dutch-calendar';
      dialog.setAttribute('aria-label','Datum kiezen');
      let month=(validIso(source.value)?source.value:localToday()).slice(0,7);
      const allowed=iso=>validIso(iso)&&(!validIso(source.min)||iso>=source.min)&&(!validIso(source.max)||iso<=source.max);
      function addButton(parent,title,caption,handler,disabled=false){
        const b=document.createElement('button');b.type='button';b.className='pb-cal-button';b.title=title;b.setAttribute('aria-label',title);b.textContent=caption;b.disabled=disabled;b.addEventListener('click',handler);parent.append(b);return b;
      }
      function choose(iso){if(allowed(iso)&&publish(iso))dialog.close();}
      function move(delta){
        const d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);
        const iso=d.toISOString().slice(0,10);if(validIso(iso)){month=iso.slice(0,7);render();}
      }
      function render(){
        dialog.replaceChildren();
        const head=document.createElement('div');head.className='pb-cal-head';
        const title=document.createElement('strong');title.textContent=new Intl.DateTimeFormat('nl-NL',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'));title.setAttribute('aria-live','polite');
        addButton(head,'Vorige maand','‹',()=>move(-1),month==='0001-01');head.append(title);addButton(head,'Volgende maand','›',()=>move(1),month==='9999-12');dialog.append(head);
        const grid=document.createElement('div');grid.className='pb-cal-grid';
        for(const day of ['ma','di','wo','do','vr','za','zo']){const el=document.createElement('span');el.textContent=day;grid.append(el);}
        const first=new Date(month+'-01T12:00:00Z');const offset=(first.getUTCDay()+6)%7;
        for(let i=0;i<offset;i++)grid.append(document.createElement('span'));
        const end=new Date(first);end.setUTCMonth(end.getUTCMonth()+1,0);
        for(let day=1;day<=end.getUTCDate();day++){
          const iso=month+'-'+String(day).padStart(2,'0');
          const caption=new Intl.DateTimeFormat('nl-NL',{dateStyle:'full',timeZone:'UTC'}).format(new Date(iso+'T12:00:00Z'));
          const b=addButton(grid,caption,String(day),()=>choose(iso),!allowed(iso));
          if(iso===source.value)b.setAttribute('aria-pressed','true');if(iso===localToday())b.setAttribute('aria-current','date');
        }
        dialog.append(grid);
        const foot=document.createElement('div');foot.className='pb-cal-foot';
        addButton(foot,'Vandaag','Vandaag',()=>choose(localToday()),!allowed(localToday()));
        if(!source.required&&source.id!=='pb-personnel-date')addButton(foot,'Datum wissen','Wissen',()=>{if(publish(''))dialog.close();});
        addButton(foot,'Kalender sluiten','Sluiten',()=>dialog.close());dialog.append(foot);
      }
      dialog.addEventListener('close',()=>{dialog.remove();if(picker.isConnected)picker.focus();},{once:true});
      dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
      document.body.append(dialog);render();
      if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.remove();try{source.showPicker();}catch{fallback();}}
  }
  function enhance(source) {
    if(source.id==='pb-personnel-date'&&source.dataset.pbDutchDate){
      const picker=document.getElementById?.('pb-personnel-calendar');
      if(!picker||dedicatedBound.has(source))return;
      dedicatedBound.add(source);
      picker.onclick=()=>openCalendar(source,picker,iso=>{
        if(!validIso(iso))return false;
        if(source.value!==iso){source.value=iso;source.dispatchEvent(new Event('change',{bubbles:true}));}
        return true;
      },()=>document.getElementById('pb-personnel-day')?.focus());
      return;
    }
    if (source.dataset.pbDutchDate) return;
    source.dataset.pbDutchDate = 'true';
    const wrapper = document.createElement('span');
    wrapper.className = 'pb-date-field';
    const field = document.createElement('span');
    field.className = 'pb-date-segments';
    const label = source.getAttribute('aria-label') || Array.from(source.labels || []).map(x=>x.textContent.trim()).join(' ') || 'Datum';
    field.setAttribute('role','group');field.setAttribute('aria-label',label);
    const widths=[2,2,4], names=['Dag','Maand','Jaar'], placeholders=['dd','mm','jjjj'];
    const parts=names.map((name,i)=>{
      const el=document.createElement('input');el.type='text';el.inputMode='numeric';el.maxLength=widths[i];el.placeholder=placeholders[i];el.autocomplete='off';
      el.setAttribute('aria-label',label+' - '+name);el.className='pb-date-part';
      if(i){const sep=document.createElement('span');sep.textContent='-';sep.setAttribute('aria-hidden','true');field.append(sep);}
      field.append(el);return el;
    });
    function button(cls, title, html) {
      const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',title);b.title=title;b.innerHTML=html;return b;
    }
    const picker=button('pb-date-calendar','Kalender openen',calendarIcon);
    const prev=button('pb-date-nav','Vorige dag','‹'),next=button('pb-date-nav','Volgende dag','›'),today=button('pb-date-today','Vandaag','Vandaag');
    // Dienstinvoer already has working navigation buttons. Avoid duplicates.
    const ownNav=source.id!=='datepick';
    if(ownNav)wrapper.append(prev);wrapper.append(field);if(ownNav)wrapper.append(next,today);
    source.before(wrapper);field.append(source,picker);
    source.classList.add('pb-date-source');source.tabIndex=-1;source.setAttribute('aria-hidden','true');
    let editing=false;
    const setInvalid=message=>{source.setCustomValidity(message);for(const el of parts){el.setCustomValidity('');if(message)el.setAttribute('aria-invalid','true');else el.removeAttribute('aria-invalid');}};
    function sync(){
      if(!editing){const values=validIso(source.value)?source.value.split('-').reverse():['','',''];parts.forEach((el,i)=>{el.value=values[i];});}
      wrapper.hidden=source.hidden;
      const blocked=source.disabled||source.readOnly;parts.forEach(el=>{el.disabled=source.disabled;el.readOnly=source.readOnly;});
      for(const b of [picker,prev,next,today])b.disabled=blocked;
    }
    Object.defineProperty(source,'value',{
      configurable:true,get(){return descriptor.get.call(this);},
      set(value){descriptor.set.call(this,value);editing=false;setInvalid('');sync();}
    });
    function publish(iso){
      if(source.disabled||source.readOnly)return false;
      if(iso!==''&&(!validIso(iso)||(source.min&&validIso(source.min)&&iso<source.min)||(source.max&&validIso(source.max)&&iso>source.max))){
        setInvalid('Vul een geldige datum binnen het toegestane bereik in.');return false;
      }
      if(!iso&&source.required){setInvalid('Vul een datum in.');return false;}
      const changed=source.value!==iso;source.value=iso;
      if(changed&&source.validity.valid){source.dispatchEvent(new Event('input',{bubbles:true}));source.dispatchEvent(new Event('change',{bubbles:true}));}
      return true;
    }
    function commit(){
      const values=parts.map(el=>el.value);
      if(values.every(v=>!v))return publish('');
      if(!values.every((v,i)=>v.length===widths[i])){setInvalid('Vul dag, maand en jaar volledig in.');return false;}
      return publish(values.slice().reverse().join('-'));
    }
    parts.forEach((el,i)=>{
      el.addEventListener('focus',()=>el.select());el.addEventListener('click',()=>el.select());
      el.addEventListener('input',event=>{event.stopPropagation();editing=true;el.value=el.value.replace(/\D/g,'').slice(0,widths[i]);setInvalid('Vul de datum volledig in.');if(parts.every((x,j)=>x.value.length===widths[j])||parts.every(x=>!x.value))commit();});
      el.addEventListener('change',event=>{event.stopPropagation();});
      el.addEventListener('blur',()=>{if(!editing)return;if(i<2&&/^\d$/.test(el.value))el.value=el.value.padStart(2,'0');if(parts.every((x,j)=>x.value.length===widths[j])||parts.every(x=>!x.value))commit();});
      el.addEventListener('keydown',event=>{
        if(event.key==='Enter'){event.preventDefault();if(!commit())source.reportValidity();}
        if(event.key==='ArrowRight'&&i<2){event.preventDefault();parts[i+1].focus();}
        if(event.key==='ArrowLeft'&&i>0){event.preventDefault();parts[i-1].focus();}
        if(event.key==='Escape'){event.preventDefault();editing=false;setInvalid('');sync();}
      });
    });
    source.addEventListener('input',()=>{editing=false;setInvalid('');sync();});
    source.addEventListener('change',()=>{editing=false;setInvalid('');sync();});
    source.addEventListener('focus',()=>{if(!source.disabled&&!source.readOnly)parts[0].focus();});
    source.addEventListener('invalid',event=>{event.preventDefault();const message=source.validationMessage;parts[0].setCustomValidity(message);parts[0].reportValidity();parts[0].setCustomValidity('');});
    picker.addEventListener('click',()=>openCalendar(source,picker,publish,()=>parts[0].focus()));
    prev.addEventListener('click',()=>{const iso=shift(source.value,-1);if(iso)publish(iso);});
    next.addEventListener('click',()=>{const iso=shift(source.value,1);if(iso)publish(iso);});
    today.addEventListener('click',()=>publish(localToday()));
    source.form?.addEventListener('reset',()=>setTimeout(()=>{editing=false;setInvalid('');sync();},0));
    const observer=new MutationObserver(sync);observer.observe(source,{attributes:true,attributeFilter:['disabled','readonly','required','min','max','value','hidden']});
    sync();
  }
  function scan(root) {
    if(root.nodeType!==1&&root.nodeType!==9)return;
    if(root.matches?.('input[type="date"]'))enhance(root);
    root.querySelectorAll('input[type="date"]').forEach(enhance);
  }
  scan(document);
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});
}

export const DUTCH_DATE_FIELDS = '<style>.pb-date-field{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;min-width:0;width:100%;box-sizing:border-box}.pb-date-field[hidden]{display:none!important}.controls>.pb-date-field{width:auto;flex:0 1 auto}.pb-date-segments{position:relative;display:grid;grid-template-columns:30px 8px 30px 8px 48px 32px;align-items:center;justify-content:center;gap:2px;box-sizing:border-box;min-width:0;max-width:100%;height:42px;padding:3px 4px;border:1px solid #d5dedb;border-radius:8px;background:var(--pb-field-bg,#fff);color:var(--ink,#183b3e)}.pb-date-segments>.pb-date-part{box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:100%!important;height:32px!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:4px!important;box-shadow:none!important;background:transparent!important;text-align:center;font-size:14px!important;font-variant-numeric:tabular-nums}.pb-date-segments>.pb-date-part:focus{outline:2px solid #327a68;outline-offset:-2px}.pb-date-segments>.pb-date-part[aria-invalid=true]{outline:1px solid #a52a35;outline-offset:-1px}.pb-date-segments>span{text-align:center}.pb-date-segments>.pb-date-source{position:absolute!important;right:5px!important;bottom:2px!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;opacity:0!important;pointer-events:none!important}.pb-date-field .pb-date-calendar,.pb-date-field>.pb-date-nav,.pb-date-field>.pb-date-today{display:inline-flex!important;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;padding:0;margin:0!important;box-shadow:none;color:var(--ink,#183b3e);cursor:pointer;flex:none}.pb-date-field .pb-date-calendar{width:32px;height:32px;min-height:0;border:0;border-radius:6px;background:transparent}.pb-date-field>.pb-date-nav,.pb-date-field>.pb-date-today{height:42px;min-height:42px;border:1px solid #d5dedb;border-radius:8px;background:var(--pb-field-bg,#fff)}.pb-date-field>.pb-date-nav{width:34px;font-size:22px}.pb-date-field>.pb-date-today{padding:0 12px;font-size:13px;font-weight:600}.pb-date-field button:disabled{opacity:.45;cursor:not-allowed}.pb-date-field button:focus-visible{outline:2px solid #22756c}@media(max-width:760px){.pb-date-field{gap:5px}.pb-date-segments>.pb-date-part{font-size:16px!important}.pb-date-field>.pb-date-nav{width:34px}}.pb-date-field .pb-date-calendar{background:transparent!important;color:var(--ink,#183b3e)!important;border:0!important;padding:0!important;width:32px!important;height:32px!important;min-height:0!important}.pb-date-calendar svg{display:block!important;flex:none;stroke:currentColor!important}.pb-date-segments{grid-template-columns:26px 7px 26px 7px 42px 32px;gap:1px;flex-shrink:0}.pb-temp-panel,.pb-temp-form,.pb-temp-dates,.pb-temp-dates label{min-width:0;max-width:100%;box-sizing:border-box}.pb-temp-panel p{white-space:normal!important;overflow-wrap:anywhere;line-height:1.5}.pb-temp-dates{grid-template-columns:repeat(2,minmax(0,1fr))!important}.pb-temp-dates .pb-date-field{margin-top:5px;width:100%}.pb-temp-dates .pb-date-field>.pb-date-nav,.pb-temp-dates .pb-date-field>.pb-date-today{display:none!important}.pb-temp-dates .pb-date-segments{width:100%;justify-content:start;padding:3px 6px}.pb-temp-form select{min-width:0;max-width:100%;box-sizing:border-box}.pb-dutch-calendar{box-sizing:border-box!important;width:min(340px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;max-height:calc(100dvh - 24px)!important;margin:auto!important;padding:16px!important;border:1px solid #d5dedb!important;border-radius:12px!important;background:var(--pb-field-bg,#fff)!important;color:var(--ink,#183b3e)!important;overflow:auto!important;box-shadow:0 12px 40px #0003!important}.pb-dutch-calendar::backdrop{background:#102e3380}.pb-cal-head,.pb-cal-foot{display:flex;align-items:center;justify-content:space-between;gap:6px}.pb-cal-head strong{text-transform:capitalize;text-align:center}.pb-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin:12px 0}.pb-cal-grid>span{text-align:center;font-size:12px;color:#617873;min-height:24px}.pb-dutch-calendar .pb-cal-button{display:inline-flex!important;align-items:center;justify-content:center;min-width:0!important;width:auto!important;margin:0!important;padding:4px 8px!important;height:34px!important;min-height:34px!important;border:1px solid #d5dedb!important;border-radius:6px!important;background:var(--pb-field-bg,#fff)!important;color:var(--ink,#183b3e)!important;box-shadow:none!important;font-size:13px!important;font-weight:600;cursor:pointer}.pb-cal-grid .pb-cal-button{padding:0!important}.pb-dutch-calendar .pb-cal-button[aria-current=date]{border-color:#16756b!important}.pb-dutch-calendar .pb-cal-button[aria-pressed=true]{background:#16756b!important;color:#fff!important}.pb-dutch-calendar .pb-cal-button:disabled{opacity:.35;cursor:not-allowed}.pb-dutch-calendar .pb-cal-button:focus-visible{outline:2px solid #16756b;outline-offset:1px}@media(max-width:600px){.pb-temp-dates{grid-template-columns:minmax(0,1fr)!important}.pb-dutch-calendar{padding:12px!important}}</style><script>(()=>{const __name=fn=>fn;(' + installDutchDateFields.toString() + ')();})();</script>';

