"""Twee browsers bewerken tegelijk dezelfde dienst. Run: node tests/qa-browser.mjs --shared-draft (lokale fictieve data)."""
import json
import os
import pathlib
import sys
import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

config = json.loads((pathlib.Path(sys.argv[1]) / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
errors = []


def login(browser):
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, service_workers='block')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    page.goto(origin + '/login')
    page.fill('#pin', config['pin'])
    page.click('button.submit')
    page.wait_for_url(origin + '/')
    expect(page.locator('#app h1').first).to_be_visible()
    return page


def until(check, label, timeout=8.0):
    end = time.time() + timeout
    while time.time() < end:
        if check():
            return
        time.sleep(0.2)
    raise AssertionError('Niet gesynchroniseerd: ' + label)


def attendance(page, index):
    return page.evaluate('i=>editorRows[i]?.attendance', index)


def edit(page, index, value):
    page.evaluate('([i,v])=>{editorRows[i].attendance=v;setDirty();renderRows();}', [index, value])


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    a, b = login(browser), login(browser)
    date = a.evaluate("Object.values(state.sessions).map(s=>s.date).filter(d=>d>today()).sort()[0]")
    assert date, 'geen toekomstige oefendienst'
    for page in (a, b):
        page.evaluate('d=>openDate(d)', date)
        expect(page.locator('#employee-list .employee-card').first).to_be_attached()

    # 1. Wijziging in A verschijnt zonder verversen in B.
    edit(a, 1, 7)
    until(lambda: attendance(b, 1) == 7, 'A → B')
    expect(b.locator('#savemsg')).to_contain_text('Live gedeeld concept')

    # 2. Gelijktijdige wijzigingen aan verschillende operators worden samengevoegd, niet overschreven.
    edit(a, 2, 5)
    edit(b, 3, 3)
    until(lambda: attendance(a, 2) == 5 and attendance(a, 3) == 3 and attendance(b, 2) == 5 and attendance(b, 3) == 3, 'samenvoegen')
    key = a.evaluate('editorContext.date+"_"+editorContext.shift')
    server = a.evaluate('k=>api("/api/shift-draft/"+k)', key)
    assert [g['attendance'] for g in server['draft']['groups']][1:4] == [7, 5, 3], server['draft']['groups']
    assert a.evaluate('Object.keys(state.shiftDrafts).length') >= 1

    # 3. Terwijl B in een invoerveld typt, wordt dat veld niet weggeschoten.
    field = b.locator('#shiftnote')
    field.click()
    field.type('Overdracht B')
    edit(a, 1, 6)
    time.sleep(3)
    assert field.input_value() == 'Overdracht B', 'invoer van B blijft staan'
    b.locator('h1').first.click()
    until(lambda: attendance(b, 1) == 6 and attendance(a, 1) == 6 and a.locator('#shiftnote').input_value() == 'Overdracht B', 'na verlaten veld')

    # 4. Publiceren door A ruimt het gedeelde concept op; B toont de gepubliceerde dienst.
    with a.expect_response(lambda r: '/api/session/' in r.url and r.request.method == 'PUT') as reply:
        a.locator('[data-action=save-shift]').click()
    assert reply.value.status == 200, reply.value.text()
    until(lambda: b.evaluate('k=>!state.shiftDrafts?.[k]&&state.sessions?.[k]?.note==="Overdracht B"', key), 'publicatie zichtbaar in B', 25)
    after = b.evaluate('k=>api("/api/shift-draft/"+k)', key)
    assert after['draft'] is None
    browser.close()

assert not errors, errors
print('Gedeeld dienstconcept: 4 browserproeven geslaagd')
