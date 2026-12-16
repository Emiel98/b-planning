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
        expect(day.locator('.pb-fc-status')).to_have_text('Aandacht nodig')
        day.locator(':scope > summary').click()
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
        day.locator(':scope > summary').click()
        day.locator(':scope > summary').click()
        expect(cards).to_have_count(3)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert day.evaluate('e=>e.scrollWidth<=e.clientWidth')
        expect(day).to_contain_text("Uren per dienst")
        expect(day).to_contain_text("Procesuren")
        expect(day).to_contain_text("Saldo")
        expect(day).to_contain_text("Waarom deze keuze")
        if width==1440:
            page.locator('#pb-forecast-horizon').select_option('7',force=True)
            with page.expect_response(lambda r:r.url.endswith('/api/personnel-forecast') and r.request.method=='POST') as reply:
                page.locator('#pb-fc-generate').click()
            assert reply.value.status==200
            expect(page.locator('.pb-fc-day')).to_have_count(7)
            page.locator('#pb-fc-history > summary').click()
            older=page.locator('[data-pb-fc-open]')
            expect(older).to_have_count(3)
            older.nth(1).click()
            expect(page.locator('.pb-fc-day')).to_have_count(30)
            expect(page.get_by_text('Eerdere prognose, alleen inzien.')).to_be_visible()
            expect(page.locator('#pb-fc-generate')).to_have_count(0)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('#pb-fc-current').click()
            expect(page.locator('.pb-fc-day')).to_have_count(7)
            expect(page.get_by_text('Eerdere prognose, alleen inzien.')).to_have_count(0)
            print(width,'forecast history: reopen older version read-only and return to current passed')
            page.goto(origin+'/?view=kwalificaties')
            page.locator('[data-pq-mode="people"]').click()
            page.locator('[data-pq-filter="person"]').select_option('Begeleider')
            page.locator('[data-pq-fold="open"]').click()
            page.locator('[data-pref-rank]').first.click()
            dialog=page.locator('dialog[open]').last
            dialog.locator('select[name="rank"]').select_option('0')
            dialog.locator('button[type="submit"]').click()
            expect(page.locator('dialog[open]')).to_have_count(0)
            expect(page.locator('[data-pref-rank]').first).to_contain_text('liever niet')
            page.locator('[data-pref-rank]').first.click()
            expect(page.locator('dialog[open] select[name="rank"]')).to_have_value('0')
            page.locator('dialog[open] button.quiet').click()
            print(width,'permanent preference "liever niet" saved and reopened passed')
        page.goto(origin+'/?view=intelligente-planning')
        expect(page.locator('#pb-personnel-today')).to_be_visible()
        for _ in range(5):
            if page.locator('[data-choice]').count():
                break
            page.locator('#pb-personnel-next').click()
        panel=page.locator('[data-choice]')
        expect(panel.locator('[data-variant]')).to_have_count(3)
        for option in ['fair','training','optimal']:
            panel.locator('[data-variant="'+option+'"]').click()
            expect(panel.locator('[aria-pressed=true]')).to_have_attribute('data-variant',option)
        panel.locator('summary').click()
        panel.locator('[data-who]').select_option('Begeleider')
        panel.locator('[data-amount]').fill('4')
        panel.locator('[data-recalc]').click()
        expect(page.get_by_text('vaste keuze niet uitvoerbaar',exact=False).first).to_be_visible()
        panel.locator('[data-release]').click()
        panel.locator('summary').click()
        panel.locator('[data-who]').select_option('Begeleider')
        panel.locator('[data-amount]').fill('6.5')
        panel.locator('[data-recalc]').click()
        expect(panel).to_contain_text('6,5 u')
        page.locator('.pb-plan-bar-card details summary').first.click()
        expect(page.locator('.pb-plan-bar-card details[open]').first).to_contain_text('vastgezet')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('#pb-personnel-open').click()
        dialog=page.locator('dialog[open]').last
        expect(dialog).to_contain_text('Planning genereren')
        expect(dialog).not_to_contain_text('tijdvakken')
        expect(dialog.locator('#pb-personnel-supervised')).to_be_visible()
        expect(dialog.locator('#pb-personnel-partial')).to_be_visible()
        dialog.locator('#pb-personnel-cancel').click()
        page.locator('#pb-replacement').click()
        expect(page.locator('#pb-opt-title')).to_have_text('Herverdelingsvoorstel')
        expect(page.locator('dialog[open]')).to_contain_text('Nog niet ingepland')
        expect(page.locator('dialog[open] [data-apply]')).to_be_disabled()
        page.locator('dialog[open] [data-close]').click()
        page.get_by_role('button',name='Planning genereren',exact=True).click()
        dialog.locator('#pb-personnel-supervised').check()
        dialog.locator('#pb-personnel-partial').check()
        dialog.locator('#pb-personnel-apply').click()
        expect(page.locator('#shiftnote')).to_have_value(__import__('re').compile('Begeleidingsafspraak.*Begeleider'))
        assert not __import__('re').search(r'\d\d:\d\d',page.locator('#shiftnote').input_value())
        print(width,'30 days, 12 free days, replacement, training, partial capacity and reopening passed')
        page.context.close()
    assert not errors,errors
    browser.close()
