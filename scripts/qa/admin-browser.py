"""Beheerdersdashboard en instellingenbeheer in de browser. Run: node tests/qa-browser.mjs --admin. Fictieve gegevens."""
import json, os, pathlib, sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

config = json.loads((pathlib.Path(sys.argv[1]) / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
out = pathlib.Path(os.environ.get('PB_QA_OUT', '/tmp/pb-qa-admin')); out.mkdir(parents=True, exist_ok=True)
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

def no_overflow(page, label):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), label + ': horizontale overloop'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for width in (390, 1440):
        page = login(browser, width)
        page.evaluate("navigate('admin-dashboard')")
        expect(page.locator('#pb-management-content')).to_contain_text('Centraal waarschuwingenoverzicht')
        expect(page.locator('#pb-management-content')).to_contain_text('Accounts en beveiliging')
        no_overflow(page, 'dashboard')
        page.screenshot(path=str(out / f'beheerdersdashboard-{width}.png'), full_page=True)
        # Indeling: Snelle beheeracties naar boven, opslaan, en daarna de standaard terug.
        page.locator('summary', has_text='Indeling aanpassen').click()
        page.fill('input[name="pos:actions"]', '1')
        page.locator('button', has_text='Indeling opslaan').click()
        crit = page.locator('#dash-alerts .pb-dash-pill.err').count() > 0
        expect(page.locator('#pb-management-content .pb-dash-sec[id]').nth(0 if not crit else 1)).to_have_attribute('id', 'dash-actions')
        ids = page.eval_on_selector_all('#pb-management-content .pb-dash-sec[id]', 'els => els.map(e => e.id)')
        # Kritieke waarschuwingen blijven altijd bovenaan; daarna de persoonlijke volgorde.
        assert ids[:2] == (['dash-alerts', 'dash-actions'] if crit else ['dash-actions', 'dash-status']), ids
        page.locator('summary', has_text='Indeling aanpassen').click()
        page.locator('button', has_text='Standaardindeling herstellen').click()
        expect(page.locator('#pb-management-content .pb-dash-sec[id]').last).to_have_attribute('id', 'dash-actions')
        ids = page.eval_on_selector_all('#pb-management-content .pb-dash-sec[id]', 'els => els.map(e => e.id)')
        assert ids[:2] == (['dash-alerts', 'dash-status'] if crit else ['dash-status', 'dash-alerts']), ids
        # Onderhoud (P7.23 K): status, migraties en herstelproef registreren in het ingebedde dashboard.
        maint = page.locator('#dash-maintenance')
        expect(maint).to_contain_text('Openstaande databasemigraties')
        expect(maint).to_contain_text('Open technische onderhoudspunten')
        form = maint.locator('form#dash-restore-test')
        form.locator('input[name=date]').fill('2026-12-12')
        form.locator('input[name=reference]').fill('docs/evidence/fictieve-qa-proef.json')
        form.locator('input[name=confirm]').check()
        form.locator('button', has_text='Registreren').click()
        expect(page.locator('#dash-maintenance')).to_contain_text('fictieve-qa-proef.json')
        page.wait_for_timeout(800)
        page.locator('#dash-maintenance').screenshot(path=str(out / f'dashboard-onderhoud-{width}.png'))
        no_overflow(page, 'dashboard onderhoud')
        # Systeemstatus: schema en migraties, migreren door de hoofdbeheerder.
        page.evaluate("navigate('system-status')")
        content = page.locator('#pb-management-content')
        expect(content).to_contain_text('Databaseschema en migraties')
        if content.locator('button', has_text='Openstaande migraties uitvoeren').count():
            content.locator('button', has_text='Openstaande migraties uitvoeren').click()
        expect(page.locator('#pb-management-content')).to_contain_text('Schema in orde')
        expect(page.locator('#pb-management-content')).to_contain_text('Openstaande migraties')
        no_overflow(page, 'systeemstatus')
        page.wait_for_timeout(800)
        page.locator('#pb-management-content #schema').screenshot(path=str(out / f'systeemstatus-schema-{width}.png'))
        # Definitieve menustructuur Beheer & beveiliging (P7 §3), alleen zichtbaar in het zijmenu (desktop).
        if width >= 1024:
            items = page.eval_on_selector_all('#pb-nav-beheer > button', 'els => els.map(e => e.innerText.trim())')
            assert items[:10] == ['Beheerdersdashboard','Applicatie-instellingen','Medewerkersaccounts','Rollen & rechten','Gekoppelde apparaten','Beveiliging','Back-up & herstel','Systeemstatus','Wijzigingslogboek','Testcentrum'], items
            assert 'Actieve sessies' not in items and 'Diensttijden' not in items and 'Gegevens & back-up' not in items, items
        # Instellingenbeheer: zoeken en categorie binnen het ingebedde scherm.
        page.evaluate("navigate('app-settings')")
        expect(page.locator('#pb-management-content')).to_contain_text('Alle instellingen van Ploeg B')
        no_overflow(page, 'instellingen')
        page.screenshot(path=str(out / f'instellingen-{width}.png'), full_page=False)
        page.fill('#pb-management-content input[name="q"]', 'nachtdienst')
        page.locator('#pb-management-content button', has_text='Zoeken').click()
        expect(page.locator('#pb-management-content h2').first).to_contain_text('Zoekresultaten')
        expect(page.locator('#set-dienst\\.night')).to_be_visible()
        # Rechtstreeks wijzigen: nachtdienst via het centrale instellingenbeheer en weer terug.
        night = page.locator('#set-dienst\\.night form.pb-set-edit')
        night.locator('input[name=value]').fill('21:30')
        night.locator('input[name=reason]').fill('Fictieve proef')
        night.locator('input[name=confirm]').check()
        night.locator('button', has_text='Opslaan').click()
        expect(page.locator('#pb-management-content [role=status]')).to_contain_text('Instelling opgeslagen')
        expect(page.locator('#set-dienst\\.night .pb-set-val')).to_have_text('21:30')
        back = page.locator('#set-dienst\\.night form:has(input[name=target][value=default])')
        back.locator('input[name=confirm]').check()
        back.locator('button').click()
        expect(page.locator('#set-dienst\\.night .pb-set-val')).to_have_text('22:00')
        page.locator('#pb-management-content a.pb-set-cat', has_text='Beveiliging').first.click()
        expect(page.locator('#set-beveiliging\\.vergrendeling')).to_be_visible()
        no_overflow(page, 'instellingen categorie')
        page.screenshot(path=str(out / f'instellingen-zoeken-{width}.png'), full_page=False)
        # Testcentrum (alleen staging): via het menu, controles uitvoeren, resultaat vastleggen.
        page.evaluate("navigate('testcentrum')")
        content = page.locator('#pb-management-content')
        expect(content.locator('h2', has_text='Testdashboard')).to_be_visible()
        content.locator('button', has_text='Controles nu uitvoeren').click()
        expect(content.locator('p', has_text='Laatste run').first).to_be_visible()
        content.locator('button', has_text="Storingsscenario's uitvoeren").click()
        expect(content.locator('td', has_text='Verbroken databaseverbinding')).to_be_visible()
        content.locator('button', has_text='Volledige fictieve testomgeving voorbereiden').click()
        expect(content.locator('[data-tc-preview]')).to_contain_text('Voorbeeld: dit wordt toegevoegd')
        no_overflow(page, 'testcentrum')
        page.screenshot(path=str(out / f'testcentrum-{width}.png'), full_page=False)
        page.context.close()
    browser.close()
assert not errors, errors
print('admin QA ok ->', out)
