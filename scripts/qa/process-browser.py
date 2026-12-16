"""Local synthetic UI. Run node tests/qa-browser.mjs --process. Fictitious values only."""
import json
import os
import pathlib
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

config = json.loads((pathlib.Path(sys.argv[1]) / 'local.json').read_text())
origin = config['origin']
qa_out = pathlib.Path(os.environ.get('PB_QA_OUT', '/tmp/pb-qa-process')); qa_out.mkdir(parents=True, exist_ok=True)
assert urlsplit(origin).hostname == '127.0.0.1'
errors = []

def login(browser, width):
    context = browser.new_context(viewport={'width': width, 'height': 900}, has_touch=width < 600, is_mobile=width < 600, service_workers='block')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.set_default_timeout(15000)
    page.goto(origin + '/login')
    if width < 600:
        for digit in config['pin']:
            page.locator('[data-key="' + digit + '"]').click()
    else:
        page.fill('#pin', config['pin'])
    page.click('button.submit')
    page.wait_for_url(origin + '/')
    expect(page.locator('#app h1').first).to_be_visible()
    return page

def open_process(page, **state):
    page.evaluate("s => { window.pbProcessOpen = s; return navigate('procesbeheer'); }", state)
    expect(page.locator('#app h1').first).to_have_text('Procesbeheer')
    page.wait_for_selector('.pb-process [data-p-tab]')

def tab(page, key):
    page.locator('[data-p-tab="' + key + '"]').click()
    expect(page.locator('[data-p-tab="' + key + '"]')).to_have_attribute('aria-pressed', 'true')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), key

FILL = """async () => {
  const get = () => api('/api/process?date=2026-11-10');
  const save = async (entity, item) => { const d = await get(); await api('/api/process?date=2026-11-10', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({action:'save', entity, item, version: d.version})}); };
  let d = await get();
  await save('unit', {id:'u-l', name:'Fictief vloeibaar (L)', kind:'volume'});
  d = await get(); const step = id => d.config.steps.find(s => s.id === id);
  await save('step', {...step('s-autoclaven'), inUnit:'u-kg', outUnit:'u-l', laborPerBatch:0.5});
  await save('step', {...step('s-centrifuges'), inUnit:'u-l', inPerOut:100, laborPerHour:0.25});
  await save('step', {...step('s-jackering'), mode:'personeel', inUnit:'u-m3', outUnit:'u-m3', ratePerHour:5, inPerOut:1});
  await save('step', {...step('s-jackering-direct'), mode:'personeel', inUnit:'u-bb', outUnit:'u-bb', ratePerHour:5, inPerOut:1});
  d = await get();
  for (const i of d.config.installations.filter(i => i.stepId === 's-autoclaven')) await save('installation', {...i, batchIn: i.name.includes('groot') ? 1000 : 500, batchOut: i.name.includes('groot') ? 800 : 400, batchHours: 2});
  const next = [...new Set([...state.tasks, 'Autoclaven', 'Centrifuges', 'Mengtanks', 'Jackering'])];
  await put('tasks', next); state.tasks = next; committed.tasks = structuredClone(next);
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    page = login(browser, 1440)
    assert page.locator('[data-go="procesbeheer"]').count() >= 1, 'menu item present'
    open_process(page, tab='overzicht')
    page.locator('[data-p-template]').click()
    expect(page.locator('[data-p-issues]')).to_contain_text('Autoclaven')
    expect(page.locator('[data-p-issues]')).to_contain_text('Jackering (na mengtanks): werkwijze')
    expect(page.locator('[data-p-routes]')).to_contain_text('Via mengtanks')
    tab(page, 'stappen')
    expect(page.locator('.pb-process table')).to_contain_text('0,7')
    page.locator('[data-p-edit="step"][data-id="s-mengtanks"]').click()
    dialog = page.locator('dialog[open]').last
    expect(dialog.locator('[name=batchIn]')).to_have_value('7')
    dialog.locator('[name=batchHours]').fill('1')
    dialog.locator('[name=laborPerBatch]').fill('0.5')
    dialog.locator('button[type=submit]').click()
    expect(page.locator('dialog[open]')).to_have_count(0)
    tab(page, 'overzicht')
    expect(page.locator('[data-p-issues]')).not_to_contain_text('Mengtanks: batchduur')
    expect(page.locator('[data-p-issues]')).not_to_contain_text('Mengtanks: werkzaamheid voor de personeelsplanning ontbreekt')
    tab(page, 'installaties')
    page.locator('[data-p-outage="i-centrifuge-1"]').click()
    out = page.locator('dialog[open]').last
    out.locator('[name=reason]').fill('Fictieve storing')
    out.locator('button[type=submit]').click()
    expect(page.locator('.pb-process table')).to_contain_text('Storing: Fictieve storing')
    page.locator('[data-p-restore="i-centrifuge-1"]').click()
    expect(page.locator('.pb-process table')).not_to_contain_text('Storing: Fictieve storing')
    page.evaluate(FILL)
    open_process(page, tab='producten')
    page.locator('[data-p-new="product"]').click()
    dialog = page.locator('dialog[open]').last
    dialog.locator('[name=name]').fill('Fictief product')
    dialog.locator('[name=routes]').first.check()
    dialog.locator('button[type=submit]').click()
    expect(page.locator('.pb-process table')).to_contain_text('Fictief product')
    tab(page, 'eenheden')
    page.locator('[data-p-new="unit"]').click()
    d = page.locator('dialog[open]').last
    d.locator('[name=name]').fill('Fictief vat')
    d.locator('[name=kind]').select_option('aantal')
    d.locator('button[type=submit]').click()
    expect(page.locator('dialog[open]')).to_have_count(0)
    page.locator('[data-p-new="conversion"]').click()
    d = page.locator('dialog[open]').last
    d.locator('[name=from]').select_option(label='Fictief vat')
    d.locator('[name=to]').select_option(label='kg')
    d.locator('[name=factor]').fill('200')
    d.locator('button[type=submit]').click()
    expect(page.locator('.pb-process')).to_contain_text('1 Fictief vat = 200 kg')
    tab(page, 'routes')
    page.locator('[data-p-new="route"]').click()
    d = page.locator('dialog[open]').last
    d.locator('[name=name]').fill('Fictieve route')
    d.locator('[data-r-step]').first.select_option(label='Mengtanks')
    d.locator('[data-r-add]').click()
    d.locator('[data-r-step]').last.select_option(label='Jackering (na mengtanks)')
    d.locator('[data-r-optional]').last.check()
    d.locator('[data-r-timing]').last.select_option('parallel')
    d.locator('button[type=submit]').click()
    expect(page.locator('.pb-process table')).to_contain_text('Fictieve route')
    expect(page.locator('.pb-process table')).to_contain_text('Jackering (na mengtanks) (opt.) ⇉')
    page.locator('[data-p-del="step"][data-id="s-mengtanks"]').count() == 0 or None
    # Visuele route-editor: samenkomende stromen met aandelen, live voorbeeld en kringloopcontrole.
    page.locator('[data-p-new="route"]').click()
    d = page.locator('dialog[open]').last
    d.locator('[name=name]').fill('Fictief samenkomend')
    d.locator('[data-r-step]').first.select_option(label='Autoclaven')
    d.locator('[data-r-add]').click()
    d.locator('[data-r-step]').nth(1).select_option(label='Centrifuges')
    d.locator('[data-route-row]').nth(1).locator('[data-r-after]').uncheck()
    d.locator('[data-r-add]').click()
    d.locator('[data-r-step]').nth(2).select_option(label='Mengtanks')
    d.locator('[data-route-row]').nth(2).locator('[data-r-after="s-autoclaven"]').check()
    d.locator('[data-route-row]').nth(2).locator('[data-r-share="s-autoclaven"]').fill('40')
    d.locator('[data-route-row]').nth(2).locator('[data-r-share="s-centrifuges"]').fill('60')
    expect(d.locator('[data-route-preview] svg')).to_be_visible()
    expect(d.locator('[data-route-preview]')).to_contain_text('40%')
    page.screenshot(path=str(qa_out / 'route-editor-1440.png'))
    d.locator('[data-route-row]').first.locator('[data-r-after="s-mengtanks"]').check()
    expect(d.locator('[data-route-preview] [role=alert]')).to_contain_text('Kringloop')
    d.locator('[data-route-row]').first.locator('[data-r-after="s-mengtanks"]').uncheck()
    expect(d.locator('[data-route-preview] svg')).to_be_visible()
    d.locator('button[type=submit]').click()
    expect(page.locator('dialog[open]')).to_have_count(0)
    expect(page.locator('.pb-process table')).to_contain_text('Fictief samenkomend')
    tab(page, 'hulp')
    expect(page.locator('[data-p-wizard]')).to_contain_text('4. Productieroutes')
    expect(page.locator('.pb-process')).to_contain_text('Telling personeelsuren')
    page.screenshot(path=str(qa_out / 'configuratiehulp-1440.png'), full_page=True)
    # De fictieve samenkomende route mist (terecht) een omzetting L → BB; daarna weer verwijderen.
    tab(page, 'overzicht')
    expect(page.locator('[data-p-route-status]')).to_contain_text('omzetting Fictief vloeibaar (L) → Bigbag (BB)')
    tab(page, 'routes')
    page.locator('tr', has_text='Fictief samenkomend').locator('[data-p-del]').click()
    expect(page.locator('.pb-process table')).not_to_contain_text('Fictief samenkomend')
    tab(page, 'overzicht')
    expect(page.locator('.pb-process')).to_contain_text('Alle processtappen zijn volledig ingesteld')
    open_process(page, tab='dagorder', date='2026-11-10', lines=[])
    line = page.locator('[data-p-line]').first
    line.locator('[data-l=productId]').select_option(label='Fictief product')
    line = page.locator('[data-p-line]').first
    line.locator('[data-l=routeId]').select_option(label='Via mengtanks')
    line = page.locator('[data-p-line]').first
    line.locator('[data-l=quantity]').fill('5')
    line.locator('[data-l=unit]').select_option(label='m³')
    page.locator('[data-p-preview]').click()
    result = page.locator('[data-p-result]')
    expect(result).to_contain_text('Personeelsuren per werkzaamheid')
    expect(result).to_contain_text('Mengtanks')
    expect(result).to_contain_text('knelpunt')
    expect(result).to_contain_text('Theoretische minimale doorlooptijd')
    expect(result).to_contain_text('Uitvoerbaar schema')
    result.locator('summary', has_text='Hoe is dit berekend?').first.click()
    expect(result).to_contain_text('per installatie-uur')
    page.screenshot(path=str(qa_out / 'dagorder-berekening-1440.png'), full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    page.locator('[data-p-apply]').click()
    expect(page.locator('[data-p-result]')).to_contain_text('Toegepast door')
    page.goto(origin + '/?view=intelligente-planning')
    page.locator('#pb-personnel-date').evaluate("el => { el.value = '2026-11-10'; el.dispatchEvent(new Event('change')); }")
    expect(page.locator('#pb-process')).to_be_visible()
    assert page.evaluate("Boolean(state.productionDays && state.productionDays['2026-11-10'] && state.productionDays['2026-11-10'].needs.Mengtanks)")
    print(1440, 'template, step edit, outage, product, calculation, apply and planning link passed')
    page.context.close()
    page = login(browser, 390)
    open_process(page, tab='overzicht')
    for key in ['stappen', 'installaties', 'routes', 'producten', 'eenheden', 'dagorder', 'overzicht']:
        tab(page, key)
    open_process(page, tab='dagorder', date='2026-11-10', lines=[])
    expect(page.locator('[data-p-result]')).to_contain_text('Toegepast door')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    print(390, 'all process tabs without horizontal overflow, applied day visible')
    page.context.close()
    assert not errors, errors
    browser.close()
