"""Planning genereren → Opnieuw indelen na een wijziging in de bezetting. Run: node tests/qa-browser.mjs --redo (lokale fictieve data)."""
import json
import os
import pathlib
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

config = json.loads((pathlib.Path(sys.argv[1]) / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
errors = []
shots = os.environ.get('PB_SHOTS')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for width in (1440, 390):
        context = browser.new_context(viewport={'width': width, 'height': 900}, has_touch=width < 600, is_mobile=width < 600, service_workers='block')
        context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        page.goto(origin + '/login')
        if width < 600:
            for digit in config['pin']:
                page.locator('[data-key="' + digit + '"]').click()
        else:
            page.fill('#pin', config['pin'])
        page.click('button.submit')
        page.wait_for_url(origin + '/')
        page.wait_for_function('()=>typeof state!=="undefined"&&state&&state.sessions')
        date = page.evaluate("Object.values(state.sessions).map(s=>s.date).filter(d=>d>today()).sort()[0]")
        page.evaluate('d=>openDate(d)', date)
        page.locator('#employee-list').wait_for()
        # Eerder ingevulde werkzaamheden; daarna wordt iemand ziek.
        page.evaluate("""()=>{for(const e of editorRows){if(e.name==='Begeleider'||e.name==='Leerling')e.tasks=[{task:'Pauze',hours:0.5},{task:'Schoonmaak',hours:1},{task:'Proces A',hours:6.5}];}setDirty();renderRows();}""")
        before = page.evaluate("()=>JSON.stringify(editorRows.find(e=>e.name==='Afwezig'))")
        page.evaluate('pbPersonnelDialog()')
        dialog = page.locator('dialog[open]').last
        expect(dialog.locator('[data-gen-mode=keep]')).to_have_attribute('aria-pressed', 'true')
        expect(dialog).to_contain_text('Bestaande registratie behouden')
        dialog.locator('[data-gen-mode=redo]').click()
        dialog = page.locator('dialog[open]').last
        expect(dialog.locator('[data-gen-mode=redo]')).to_have_attribute('aria-pressed', 'true')
        expect(dialog.locator('.pb-gen-redo')).to_contain_text('Begeleider')
        apply = dialog.locator('#pb-personnel-apply')
        expect(apply).to_have_text('Opnieuw indelen')
        expect(apply).to_be_disabled()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if shots:
            page.screenshot(path=f'{shots}/opnieuw-indelen-{width}.png')
        dialog.locator('#pb-personnel-redo').check()
        expect(apply).to_be_enabled()
        apply.click()
        expect(page.locator('dialog[open]')).to_have_count(0)
        after = page.evaluate("()=>editorRows.find(e=>e.name==='Begeleider').tasks")
        assert any(t['task'] == 'Proces A' for t in after), after
        assert sum(float(t['hours']) for t in after) <= 8, after
        assert page.evaluate("()=>JSON.stringify(editorRows.find(e=>e.name==='Afwezig'))") == before, 'afwezige medewerker blijft gelijk'
        assert page.evaluate('dirty'), 'alleen het concept is aangepast'
        print(width, 'opnieuw indelen: keuze, bevestiging en overnemen geslaagd', after)
        context.close()
    browser.close()

assert not errors, errors
