"""Isolated synthetic recovery using node tests/qa-browser.mjs --recovery."""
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

def login(browser, width):
    context = browser.new_context(viewport={'width': width, 'height': 900},
                                  has_touch=width < 600, is_mobile=width < 600, service_workers='block')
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
    expect(page.locator('#app h1').first).to_be_visible()
    return page
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for width in [390,1440]:
        page=login(browser,width)
        page.goto(origin+'/?view=backups')
        page.get_by_role('button',name='Nu herstelpunt maken').click(timeout=15000)
        page.get_by_role('link',name='Controleren',exact=True).first.click(timeout=20000)
        dialog=page.get_by_role('dialog')
        expect(dialog.get_by_text('✓ Integriteit bevestigd',exact=True)).to_be_visible(timeout=15000)
        with page.expect_response(lambda r:r.url.endswith('/api/business-restore')) as preview:
            page.get_by_role('button',name='Herstel voorbereiden').click()
        assert preview.value.status==200,dialog.inner_text()
        payload=preview.value.json()
        run=dialog.get_by_role('button',name='Gegevens en documenten terugzetten')
        expect(run).to_be_disabled()
        assert dialog.evaluate('(e)=>e.scrollWidth<=e.clientWidth')
        assert not dialog.evaluate('(e)=>e.querySelector("input")===document.activeElement')
        dialog.get_by_label('Typ HERSTEL',exact=False).fill(payload['confirmation'])
        dialog.get_by_label('Beheerderspincode').fill(config['pin'])
        with page.expect_response(lambda r:r.url.endswith('/api/business-restore'),timeout=30000) as response:
            run.click()
        assert response.value.status==200,dialog.inner_text()
        expect(dialog.get_by_text('Herstel voltooid.',exact=False)).to_be_visible()
        print(width,'recovery confirmed',payload['tables'],payload['records'])
        page.get_by_role('button',name='Planning opnieuw laden').click()
        expect(page.get_by_role('heading',name='Back-up & herstel',exact=True)).to_be_visible(timeout=15000)
        expect(page.get_by_text('Vóór bedrijfsherstel',exact=True).first).to_be_visible()
        page.context.close()
    assert not errors,errors
    browser.close()
