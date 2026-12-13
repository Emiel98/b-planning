"""Local synthetic UI. Run node tests/qa-browser.mjs --planning."""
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
        page.goto(origin+'/?view=personeelsprognose')
        if width==390:
            page.locator('#pb-fc-generate').click()
            page.wait_for_selector('#pb-forecast-horizon',state='attached')
            page.locator('#pb-forecast-horizon').select_option('30',force=True)
            with page.expect_response(lambda r:r.url.endswith('/api/personnel-forecast') and r.request.method=='POST') as reply:
                page.locator('#pb-fc-generate').click()
            assert reply.value.status==200
        expect(page.locator('.pb-fc-day')).to_have_count(30)
        expect(page.locator('.pb-fc-day.pb-fc-none')).to_have_count(12)
        expect(page.locator('.pb-fc-day .pb-plan-bar-card')).to_have_count(0)
        day=page.locator('details.pb-fc-day').first
        expect(day.locator('.pb-fc-status')).to_have_text('Bezetting controleren')
        day.locator('summary').click()
        expect(day.locator('.pb-fc-detail')).to_contain_text('Proces A · 1,5 u te dekken')
        cards=day.locator('.pb-plan-bar-card')
        expect(cards).to_have_count(3)
        expect(cards.filter(has_text='Deeltijd')).to_contain_text('4 u / 4 u')
        trainee=cards.filter(has_text='Leerling')
        expect(trainee).to_contain_text('Begeleider: Begeleider')
        expect(trainee).to_contain_text('8 u / 8 u')
        expect(trainee.locator('.pb-plan-bar-main')).to_have_count(1)
        expect(trainee.locator('.pb-plan-bar-clean')).to_have_count(1)
        expect(trainee.locator('.pb-plan-bar-break')).to_have_count(1)
        expect(cards.filter(has_text='Afwezig')).to_have_count(0)
        day.locator('summary').click()
        day.locator('summary').click()
        expect(cards).to_have_count(3)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert day.evaluate('e=>e.scrollWidth<=e.clientWidth')
        print(width,'30 days, 12 free days, replacement, training, partial capacity and reopening passed')
        page.context.close()
    assert not errors,errors
    browser.close()
