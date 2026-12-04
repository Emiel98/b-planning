// Keep ISO values and existing event handlers; present Dutch dates independently of browser locale.
export function installDutchDateFields() {
  const format = value => /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : '';
  const parse = value => {
    const match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value.trim());
    if (!match) return null;
    const [, day, month, year] = match;
    const iso = year + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0');
    const date = new Date(iso + 'T12:00:00Z');
    return Number(year) > 0 && !isNaN(date) && date.toISOString().slice(0, 10) === iso ? iso : null;
  };
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function enhance(source) {
    if (source.dataset.pbDutchDate) return;
    source.dataset.pbDutchDate = 'true';
    const wrapper = document.createElement('span');
    wrapper.className = 'pb-date-field';
    const text = document.createElement('input');
    text.type = 'text';
    text.className = source.className;
    text.placeholder = 'dd/mm/jjjj';
    text.autocomplete = 'off';
    text.setAttribute('aria-label', source.getAttribute('aria-label') || Array.from(source.labels || []).map(label => label.textContent.trim()).join(' ') || 'Datum');
    text.setAttribute('aria-description', 'Dag, maand, jaar. Bijvoorbeeld 04/12/2026.');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pb-date-calendar';
    button.setAttribute('aria-label', 'Kalender openen');
    button.title = 'Kalender openen';
    button.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>';
    source.before(wrapper);
    wrapper.append(source, text, button);
    source.classList.add('pb-date-source');
    source.tabIndex = -1;
    source.setAttribute('aria-hidden', 'true');
    let editing = false;
    function sync() {
      if (!editing) text.value = format(source.value);
      text.disabled = source.disabled;
      text.readOnly = source.readOnly;
      text.required = source.required;
      button.disabled = source.disabled || source.readOnly;
    }
    Object.defineProperty(source, 'value', {
      configurable: true,
      get() { return descriptor.get.call(this); },
      set(value) { descriptor.set.call(this, value); editing = false; text.setCustomValidity(''); sync(); }
    });
    function commit() {
      const iso = text.value.trim() ? parse(text.value) : '';
      if (iso === null) {
        text.setCustomValidity('Vul een geldige datum in als dd/mm/jjjj.');
        source.setCustomValidity(text.validationMessage);
        return;
      }
      const changed = iso !== source.value;
      source.setCustomValidity('');
      source.value = iso;
      text.setCustomValidity(source.validity.valid ? '' : source.validationMessage);
      if (changed && source.validity.valid) {
        source.dispatchEvent(new Event('input', { bubbles: true }));
        source.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    text.addEventListener('input', event => { event.stopPropagation(); editing = true; text.setCustomValidity(''); source.setCustomValidity('Vul de datum volledig in.'); });
    text.addEventListener('change', event => { event.stopPropagation(); commit(); });
    text.addEventListener('blur', commit);
    text.addEventListener('keydown', event => { if (event.key === 'Enter') { commit(); if (!text.checkValidity()) { event.preventDefault(); text.reportValidity(); } } });
    source.addEventListener('input', () => { editing = false; source.setCustomValidity(''); text.setCustomValidity(''); sync(); });
    source.addEventListener('change', sync);
    source.addEventListener('focus', () => text.focus());
    source.addEventListener('invalid', event => { event.preventDefault(); text.setCustomValidity(source.validationMessage); text.reportValidity(); });
    button.addEventListener('click', () => {
      source.setCustomValidity('');
      try { if (source.showPicker) source.showPicker(); else text.focus(); } catch { text.focus(); }
    });
    source.form?.addEventListener('reset', () => setTimeout(() => { editing = false; source.setCustomValidity(''); text.setCustomValidity(''); sync(); }, 0));
    new MutationObserver(sync).observe(source, { attributes: true, attributeFilter: ['disabled', 'readonly', 'required', 'min', 'max', 'value'] });
    sync();
  }
  function scan(root) {
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.matches?.('input[type="date"]')) enhance(root);
    root.querySelectorAll('input[type="date"]').forEach(enhance);
  }
  scan(document);
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true });
}

export const DUTCH_DATE_FIELDS = '<style>.pb-date-field{display:inline-flex;position:relative;align-items:center;width:100%;min-width:0}.controls>.pb-date-field{width:auto}.pb-date-field>input:not(.pb-date-source){width:100%;min-width:0;padding-right:44px;box-sizing:border-box}.pb-date-field>.pb-date-source{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;border:0!important;opacity:0;pointer-events:none}.pb-date-field>.pb-date-calendar{position:absolute;right:4px;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;width:36px;height:36px;min-height:0;padding:0;border:0;border-radius:8px;background:transparent;color:inherit;box-shadow:none}.pb-date-calendar:disabled{opacity:.45}.pb-date-calendar:focus-visible{outline:2px solid #22756c}</style><script>(' + installDutchDateFields.toString() + ')();</script>';
