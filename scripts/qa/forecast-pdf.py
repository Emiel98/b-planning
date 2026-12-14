"""Run via node tests/qa-browser.mjs --forecast-pdf with Python Playwright, Chromium and PyMuPDF."""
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

    import fitz,time
    page=login(browser,1440)
    page.goto(origin+'/?view=personeelsprognose')
    page.locator('#pb-fc-generate').click()
    page.wait_for_selector('#pb-forecast-horizon',state='attached')
    page.locator('#pb-forecast-horizon').select_option('30',force=True)
    t=time.monotonic()
    with page.expect_response(lambda r:r.url.endswith('/api/personnel-forecast') and r.request.method=='POST') as reply:
        page.locator('#pb-fc-generate').click()
    print('forecast generation',reply.value.status, round((time.monotonic()-t)*1000),'ms')
    assert reply.value.status==200
    expect(page.locator('.pb-fc-day')).to_have_count(30)
    page.evaluate('''()=>{const append=document.body.appendChild.bind(document.body);document.body.appendChild=el=>{const out=append(el);if(el.tagName==='IFRAME')el.contentWindow.print=()=>window.printed=el.contentDocument.documentElement.outerHTML;return out}}''')
    for mode in ['portrait','landscape']:
        page.click('#pb-forecast-print')
        with page.expect_response(lambda r:r.url.endswith('/api/personnel-forecast/print')) as reply:
            page.locator('[data-orientation="'+mode+'"]').click()
        print('print',reply.value.status)
        assert reply.value.status==200
        page.wait_for_timeout(500)
        print('print errors',errors)
        html=page.evaluate('()=>{const html=window.printed;window.printed=null;return html}')
        assert html and 'Personeelsprognose' in html
        pdf=page.context.new_page()
        pdf.set_content(html)
        raw=pdf.pdf(prefer_css_page_size=True,print_background=True)
        doc=fitz.open(stream=raw,filetype='pdf')
        if os.environ.get('PB_QA_OUTPUT'): doc.save(pathlib.Path(os.environ['PB_QA_OUTPUT']) / ('forecast-'+mode+'.pdf'))
        assert all((p.rect.width>p.rect.height)==(mode=='landscape') for p in doc)
        assert all(p.get_text().strip() for p in doc)
        print(mode,len(doc),len(raw),[len(p.get_text()) for p in doc])
        pdf.close()
    print('browser errors',errors)
    assert not errors
    browser.close()
