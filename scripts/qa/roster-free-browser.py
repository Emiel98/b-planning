"""Roostervrij melden in de dienstinvoer. Run: node tests/qa-browser.mjs --roster-free (lokale fictieve data)."""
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
        date = page.evaluate("(()=>{for(let i=40;i<60;i++){const d=addDays(today(),i);if(scheduled(d)<3&&!state.sessions[d+'_'+scheduled(d)])return d;}})()")
        assert date, 'geen lege toekomstige dienst'
        page.evaluate('d=>openDate(d)', date)
        bar = page.locator('#pb-rosterfree .pb-rf')
        expect(bar).to_be_visible()
        expect(bar).to_contain_text('Iedereen is ingeroosterd')
        bar.locator('[data-rf-person]').select_option(label='Begeleider')
        with page.expect_response(lambda r: r.url.endswith('/api/roster-free')) as reply:
            bar.locator('[data-rf-add]').click()
        assert reply.value.status == 200, reply.value.text()
        expect(page.locator('#pb-rosterfree .pb-rf-chip')).to_have_text('Begeleider×')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if shots:
            page.locator('#pb-rosterfree').scroll_into_view_if_needed()
            page.screenshot(path=f'{shots}/roostervrij-{width}.png')
        page.evaluate('pbPersonnelDialog()')
        dialog = page.locator('dialog[open]').last
        expect(dialog.locator('.pb-gen-people')).to_contain_text('Roostervrij')
        expect(dialog.locator('.pb-gen-people')).to_contain_text('Begeleider')
        dialog.locator('#pb-personnel-cancel').click()
        with page.expect_response(lambda r: r.url.endswith('/api/roster-free')) as reply:
            page.locator('[data-rf-remove]').click()
        assert reply.value.status == 200
        expect(page.locator('#pb-rosterfree .pb-rf-chip')).to_have_count(0)
        print(width, 'roostervrij melden, zien in planning en weer inroosteren geslaagd')
        context.close()
    browser.close()

assert not errors, errors
