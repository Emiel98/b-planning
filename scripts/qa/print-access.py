"""Local synthetic UI. Run node tests/qa-browser.mjs --print-access."""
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
        page.add_init_script("""window.printCalls=0;window.print=()=>{window.printCalls++;window.dispatchEvent(new Event('afterprint'))}""")
        page.goto(origin+'/?view=rooster')
        def roster(code):
            page.locator('[data-report="rooster"]').click()
            with page.expect_response(lambda r:r.url.endswith('/api/report-history') and r.request.method=='POST') as reply:
                page.locator('[data-r-print]').click()
            assert reply.value.status==code,reply.value.status
        page.route('**/api/report-history',lambda r:r.fulfill(status=403,json={'error':'Geen toegang'}))
        roster(403)
        expect(page.get_by_text('Afdrukken gestopt.',exact=False)).to_be_visible()
        assert page.evaluate('window.printCalls')==0
        page.unroute('**/api/report-history')
        roster(200)
        page.wait_for_function('window.printCalls===1')
        page.goto(origin+'/?view=kwalificaties')
        def matrix(code):
            page.locator('[data-pq-print]').click()
            with page.expect_response(lambda r:r.url.endswith('/api/report-print-authorize')) as reply:
                page.locator('[data-orientation="portrait"]').click()
            assert reply.value.status==code,reply.value.status
        page.route('**/api/report-print-authorize',lambda r:r.fulfill(status=403,json={'error':'Geen toegang'}))
        matrix(403)
        expect(page.get_by_text('Geen afdruktoestemming ontvangen.',exact=False)).to_be_visible()
        assert page.evaluate('window.printCalls')==0
        page.unroute('**/api/report-print-authorize')
        matrix(200)
        page.wait_for_function('window.printCalls===1')
        print(width,'roster and qualifications blocked on simulated denial, printed once after real local authorization')
        page.goto(origin+'/?view=rapportage')
        page.locator('#report-type').select_option('alles')
        expect(page.locator('#report-print .report-month')).to_have_count(12)
        page.locator('[data-action="report-pdf"]').click()
        wizard = page.locator('#pb-report-wizard')
        wizard.locator('[data-w="next"]').click()
        wizard.locator('[data-w="nothing"]').click()
        expect(wizard.locator('[data-w="next"]')).to_be_disabled()
        wizard.locator('[data-part="taskdetail"]').check()
        wizard.locator('[data-w="next"]').click()
        expect(wizard).to_contain_text('Werkzaamheden per operator')
        expect(wizard.locator('[data-w="print"]')).to_be_enabled()
        print(width,'combined preview includes all months, independent task details selectable')
        page.context.close()
    assert not errors,errors
    browser.close()
