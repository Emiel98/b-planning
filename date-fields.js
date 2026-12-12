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
  function enhance(source) {
    if (source.dataset.pbDutchDate) return; // Existing dedicated intelligent planning control.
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
    picker.addEventListener('click',()=>{try{if(source.showPicker)source.showPicker();else parts[0].focus();}catch{parts[0].focus();}});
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

export const DUTCH_DATE_FIELDS = '<style>.pb-date-field{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;min-width:0;width:100%;box-sizing:border-box}.pb-date-field[hidden]{display:none!important}.controls>.pb-date-field{width:auto;flex:0 1 auto}.pb-date-segments{position:relative;display:grid;grid-template-columns:30px 8px 30px 8px 48px 32px;align-items:center;justify-content:center;gap:2px;box-sizing:border-box;min-width:0;max-width:100%;height:42px;padding:3px 4px;border:1px solid #d5dedb;border-radius:8px;background:var(--pb-field-bg,#fff);color:var(--ink,#183b3e)}.pb-date-segments>.pb-date-part{box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:100%!important;height:32px!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:4px!important;box-shadow:none!important;background:transparent!important;text-align:center;font-size:14px!important;font-variant-numeric:tabular-nums}.pb-date-segments>.pb-date-part:focus{outline:2px solid #327a68;outline-offset:-2px}.pb-date-segments>.pb-date-part[aria-invalid=true]{outline:1px solid #a52a35;outline-offset:-1px}.pb-date-segments>span{text-align:center}.pb-date-segments>.pb-date-source{position:absolute!important;right:5px!important;bottom:2px!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;opacity:0!important;pointer-events:none!important}.pb-date-field .pb-date-calendar,.pb-date-field>.pb-date-nav,.pb-date-field>.pb-date-today{display:inline-flex!important;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;padding:0;margin:0!important;box-shadow:none;color:var(--ink,#183b3e);cursor:pointer;flex:none}.pb-date-field .pb-date-calendar{width:32px;height:32px;min-height:0;border:0;border-radius:6px;background:transparent}.pb-date-field>.pb-date-nav,.pb-date-field>.pb-date-today{height:42px;min-height:42px;border:1px solid #d5dedb;border-radius:8px;background:var(--pb-field-bg,#fff)}.pb-date-field>.pb-date-nav{width:34px;font-size:22px}.pb-date-field>.pb-date-today{padding:0 12px;font-size:13px;font-weight:600}.pb-date-field button:disabled{opacity:.45;cursor:not-allowed}.pb-date-field button:focus-visible{outline:2px solid #22756c}@media(max-width:760px){.pb-date-field{gap:5px}.pb-date-segments>.pb-date-part{font-size:16px!important}.pb-date-field>.pb-date-nav{width:34px}}</style><script>(()=>{const __name=fn=>fn;(' + installDutchDateFields.toString() + ')();})();</script>';

