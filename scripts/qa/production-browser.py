"""Local synthetic UI. Run node tests/qa-browser.mjs --production."""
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
    page.on('pageerror', lambda e: print(str(e)) or errors.append(str(e)))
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
        page.goto(origin+'/?view=intelligente-planning')
        d=page.locator('dialog[open]').filter(has=page.locator('#factory-title'))
        def click(key):
            d.locator('[data-f="'+key+'"]').click()
        if width==390:
            page.goto(origin+'/?view=instellingen')
            page.locator('#app [data-machine-admin]').click()
        else:
            page.click('[data-nav-group=beheer]')
            page.locator('[data-machine-admin]:visible').first.click()
        expect(d.locator('[data-name]')).to_have_count(10)
        d.locator('[data-name]').first.fill('AC XL '+str(width))
        choices=d.locator('[data-list] select')
        choices.first.select_option('3')
        click('new')
        choices.last.select_option('4')
        d.locator('[data-custom] input').last.fill('Jackering')
        d.locator('[data-name]').last.fill('Centrifuge extra')
        click('save')
        expect(d.locator('[role=status]')).to_contain_text('Instellingen opgeslagen')
        expect(d.locator('[data-name]')).to_have_count(11)
        expect(choices.first).to_have_value('3')
        expect(d.locator('[data-custom] input').last).to_have_value('Jackering')
        choices.first.select_option('0')
        d.locator('[data-f=copy-machine]').last.click()
        expect(d.locator('[data-name]')).to_have_count(12)
        expect(choices.last).to_have_value('4')
        d.locator('[data-f=remove]').last.click()
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.once('dialog',lambda msg:msg.accept())
        d.locator('[data-f=remove]').last.click()
        with page.expect_response(lambda r:'production-plan' in r.url and r.request.method=='POST'):
            click('save')
        expect(d.locator('[data-name]')).to_have_count(10)
        expect(d.locator('[role=status]')).to_contain_text('Instellingen opgeslagen')
        if width==1440:
            d.locator('[data-correction-limit]').fill('20')
            with page.expect_response(lambda r:'production-plan' in r.url and r.request.method=='POST'):
                click('save-limit')
            expect(d.locator('[data-correction-limit]')).to_have_value('20')
        click('close')
        page.goto(origin+'/?view=intelligente-planning')
        # Select a real shift in the synthetic schedule regardless of today's cycle.
        def select_date(day):
            page.locator('#pb-personnel-date').evaluate("(el,day)=>{el.value=day;el.dispatchEvent(new Event('change'))}",day)
        select_date('2026-11-10')
        page.click('#pb-factory')
        click('machines')
        expect(d).to_contain_text('AC XL '+str(width))
        assert d.locator('[data-machine]').count()==10
        assert d.locator('[data-machine]:checked').count()==9
        click('bags')
        if width==390:
            d.locator('[name=name]').fill('BB-test')
            for k,v in dict(kg=650,bags=7,hours=2.5,count=4,perTank=7,volume=2.5,target=6).items():
                d.locator('[name='+k+']').fill(str(v))
            d.locator('[name=period]').select_option('order')
            click('save-bag')
            expect(d.locator('[role=status]')).to_contain_text('BB-profiel opgeslagen')
        else:
            d.locator('[data-bag-id]').select_option(label='BB-test')
        expect(d.locator('[data-bag-result]')).to_contain_text('455 kg per centrifuge')
        expect(d.locator('[data-bag-result]')).to_contain_text('21 BB')
        click('take')
        expect(d.locator('[name=estimateFeed]')).to_be_checked()
        expect(d.locator('[name=measuredHours]')).to_have_value('2.5')
        expect(d.locator('[name=measuredCount]')).to_have_value('4')
        d.locator('[name=feedUnit]').select_option('m3')
        d.locator('[name=large]').fill('12')
        d.locator('[name=small]').fill('6')
        d.locator('[name=largeUsed]').fill('1')
        d.locator('[name=smallUsed]').fill('0.5')
        expect(d.locator('[name=feedRate]')).to_have_value('1.5')
        d.locator('[name=feedUnit]').select_option('kg')
        expect(d.locator('[name=feedRate]')).to_have_value('')
        expect(d.locator('[name=tankIn]')).to_have_value('4550')
        expect(d.locator('[name=rate]')).to_have_value('455')
        expect(d.locator('[name=tankUnit]')).to_have_value('m3')
        expect(d.locator('[name=tankOut]')).to_have_value('2.5')
        d.locator('[name=tankUnit]').select_option('kg')
        expect(d.locator('[name=tankOut]')).to_have_value('')
        if width==390:
            click('catalog')
            expect(d).to_contain_text('Droog poeder')
            d.locator('[name=name]').fill('Fictief')
            d.locator('[name=route]').select_option('both')
            d.locator('[name=tankUnit]').select_option('m3')
            for k,v in dict(large=2000,small=1000,rate=500,feedRate=800,batchTime=2,batchWork=1,centrifugeWork=.5,prep=0,wash=0,tankIn=1250,tankOut=2.5,tankTime=1,tankWork=.5,directIn=500,directWork=1).items():
                d.locator('[name='+k+']').fill(str(v))
            d.locator('[name=estimateFeed]').check()
            for k,v in dict(largeUsed=4,measuredCount=4,measuredHours=2.5).items():
                d.locator('[name='+k+']').fill(str(v))
            expect(d.locator('[name=feedRate]')).to_have_value('800')
            click('save-product')
            expect(d.locator('[role=status]')).to_contain_text('Instellingen opgeslagen')
        else:
            click('day')
        click('catalog')
        d.locator('[data-select]').select_option(label='Fictief')
        expect(d.locator('[name=largeUsed]')).to_have_value('4')
        expect(d.locator('[name=feedRate]')).to_have_value('800')
        click('day')
        click('add')
        expect(d).to_contain_text('Vloeibaar eindproduct (m³)')
        d.locator('[name=tank]').fill('4.5')
        click('preview')
        expect(d.locator('[data-result]')).to_contain_text('2 mengtankvullingen')
        expect(d.locator('[data-result]')).to_contain_text('Capaciteitscontrole')
        expect(d.locator('[data-result]')).to_contain_text('Doorlooptijd minimaal')
        d.locator('[data-result] details summary').first.click()
        expect(d.locator('[data-result] details[open]')).to_contain_text('u ingepast')
        expect(d.locator('[data-result]')).to_contain_text('0,5 m³ extra')
        expect(d.locator('[data-result]')).to_contain_text('1,6 vullingen')
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        if width==1440:
            d.locator('[data-correction] summary').click()
            field=d.locator('[data-corr="Centrifuges"]')
            field.fill(str(round(float(field.get_attribute('value'))+0.25,2)))
            click('apply')
            expect(d.locator('[role=status]')).to_contain_text('reden')
            d.locator('[data-corr-reason]').fill('Fictieve ombouw')
        else:
            expect(d.locator('[data-correction]')).to_have_count(0)
        click('apply')
        expect(d).to_have_count(0)
        if width==1440:
            page.click('#pb-factory')
            expect(d.locator('[data-result]')).to_contain_text('Handmatig gecorrigeerd')
            expect(d.locator('[data-result]')).to_contain_text('berekend')
            click('close')
            print(width,'manual correction within the limit with reason passed')
        page.reload()
        select_date('2026-11-16')
        page.click('#pb-factory')
        expect(d).to_contain_text('Vrije dag')
        expect(d.locator('[data-f=add]')).to_have_count(0)
        click('close')
        select_date('2026-11-10')
        page.click('#pb-factory')
        expect(d.locator('[data-result]')).to_contain_text('Opgeslagen')
        page.once('dialog',lambda msg:msg.accept())
        click('reset')
        expect(d).to_have_count(0)
        page.context.close()
        print('OK',width)
    assert not errors,errors
    browser.close()
