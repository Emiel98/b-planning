"""Vakantie: vergrendeld in Mijn dienst, aanpassen en splitsen in Vakantie. Run: node tests/qa-browser.mjs --vacation (lokale fictieve data)."""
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
        page.on('dialog', lambda d: d.accept())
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
        # Vakantie in de toekomst, na de vooraf gevulde diensten, voor 'Leerling'.
        info = page.evaluate("""async()=>{let s=addDays(today(),40);while(scheduled(s)>2||scheduled(addDays(s,-1))<=2)s=addDays(s,1);const e=addDays(s,5);
          const p=state.people.find(x=>x.name==='Leerling');await api('/api/vacations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({personId:p.id,start:s,end:e,hours:8,versions})});return {s,e};}""")
        page.reload()
        page.wait_for_function('()=>typeof state!=="undefined"&&state&&state.vacations&&state.vacations.length')
        page.evaluate('d=>openDate(d)', info['s'])
        card = page.locator('#employee-list .employee-card.is-vacation')
        expect(card).to_have_count(1)
        expect(card.locator('.pb-vac-lock')).to_contain_text('Verlof via Vakantieplanner')
        expect(card.locator('[data-remove-employee]')).to_have_count(0)
        assert card.locator('[data-employee-field=absenceType]').is_disabled()
        page.evaluate("navigate('vakantie')")
        page.locator('[data-vac-edit]').first.click()
        dialog = page.locator('dialog.pb-vac-dialog[open]')
        boxes = dialog.locator('[data-vac-shifts] input')
        expect(boxes).to_have_count(6)
        boxes.nth(2).uncheck()
        expect(dialog.locator('[data-vac-summary]')).to_contain_text('gesplitst in 2 periodes')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if shots:
            page.screenshot(path=f'{shots}/vakantie-splitsen-{width}.png')
        with page.expect_response(lambda r: r.url.endswith('/edit')) as reply:
            dialog.locator('[data-vac-save]').click()
        assert reply.value.status == 200, reply.value.text()
        expect(page.locator('dialog.pb-vac-dialog[open]')).to_have_count(0)
        assert page.evaluate("state.vacations.filter(v=>v.name==='Leerling').length") == 2
        # Opruimen zodat de volgende breedte opnieuw begint.
        for vid in page.evaluate("state.vacations.filter(v=>v.name==='Leerling').map(v=>v.id)"):
            page.evaluate("id=>api('/api/vacations/'+encodeURIComponent(id),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({versions})}).then(r=>{state.vacations=r.state.vacations;state.sessions=r.state.sessions;versions=r.versions;})", vid)
        print(width, 'vakantie vergrendeld in dienst, aanpassen en splitsen geslaagd')
        context.close()
    browser.close()

assert not errors, errors
