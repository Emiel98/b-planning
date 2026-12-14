"""Run via node tests/qa-browser.mjs from the repository root, with Playwright and Chromium installed."""
import json
import os
import pathlib
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

config = json.loads((pathlib.Path(sys.argv[1]) / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
views = """dienst rooster vakantie controle checklists intelligente-planning personeelsprognose
medewerkers kwalificaties minimum personeelsoverzicht week uren processen dashboard rapportage
extern-overwerk documentencentrum werkzaamheden rekenmodule system-status security accounts roles
sec-devices sec-sessions sec-codes sec-incidents sec-log changes sec-mfa sec-idle sec-backup
notifications report-mail backups menu-order diensttijden gegevens versiegeschiedenis instellingen""".split()
results = []
errors = []

def login(browser, width):
    context = browser.new_context(viewport={'width': width, 'height': 900},
                                  has_touch=width < 600, is_mobile=width < 600, service_workers='block')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(e.stack))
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
    for width in [1440, 390]:
        page = login(browser, width)
        for view in views:
            resp = page.goto(origin + '/?view=' + view)
            assert resp.status == 200
            expect(page.locator('#app h1').first).to_be_visible()
            page.wait_for_function("key => typeof view !== 'undefined' && view === key", arg=view)
            if view == 'roles':
                expect(page.locator('#pbRoleRightsForm')).to_be_visible()
                assert page.locator('.pb-right-wrap').first.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
                expect(page.locator('.pb-right-table input').first).to_be_visible()
            if width == 390:
                expect(page.locator('.pb-bottom-nav button').last).to_have_text('Menu')
                expect(page.locator('.pb-bottom-nav')).to_be_visible()
            else:
                expect(page.locator('.pb-bottom-nav')).to_be_hidden()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width, view)
            assert not errors, (width, view, errors)
            results.append([width, view])
        print(width, len(views), 'screens passed', flush=True)
        if width == 390:
            editor = page.locator('#pbMobileEditor')
            expect(editor.locator('.pb-mob-count')).to_have_text('4 / 4')
            editor.get_by_label('Dienst omlaag').click()
            expect(editor.locator('.pb-mob-preview .pb-mob-slot').first).to_have_text('Rooster')
            editor.get_by_text('Opslaan', exact=True).click()
            expect(page.locator('.pb-bottom-nav button').first).to_have_text('Rooster')
            other = login(browser, 390)
            expect(other.locator('.pb-bottom-nav button').first).to_have_text('Rooster')
            editor.get_by_text('Standaard herstellen').click()
            expect(page.locator('.pb-bottom-nav button').first).to_have_text('Dienst')
            other.reload()
            expect(other.locator('.pb-bottom-nav button').first).to_have_text('Dienst')
            other.context.close()
        page.context.close()
    assert not errors, errors
    print(json.dumps({'screens': len(results), 'browser': browser.version, 'errors': errors, 'sync': 'passed'}))
    browser.close()
