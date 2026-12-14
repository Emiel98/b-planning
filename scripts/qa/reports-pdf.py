"""Local, synthetic rendering test only. Run via node tests/qa-browser.mjs --reports-pdf with Playwright, Chromium and PyMuPDF."""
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

    import fitz
    page=login(browser,1440)
    def inject(route):
        if route.request.resource_type!='document': return route.fallback()
        response=route.fetch()
        html=response.text()
        hook="""window.qaRender=(type,o,parts)=>{
          const custom=parts?{parts,dates:[today()],title:'Rapport op maat'}:null;
          const host=document.createElement('section');host.id='report-print';host.className='card pad';
          host.innerHTML=printDocument(type,custom);
          const roster=type==='rooster';
          prepareReportTables(host,o,roster,printTable);
          return '<!doctype html><meta charset="utf-8"><style>'+reportPrintCss(o,roster)+'</style><body class="printing-report"><main>'+host.outerHTML+'</main></body>';
        };"""
        marker='function pbRenderer(){'
        assert marker in html
        route.fulfill(response=response,body=html.replace(marker,hook+marker,1))
    page.route(origin+'/?view=rapportage',inject)
    page.goto(origin+'/?view=rapportage')
    page.wait_for_selector('#report-type')
    for t in ['dag','cyclus','directie','statistieken','uren','vakanties','rooster','extern-overwerk','summary','tasks','absence','checks','daily','taskdetail','staff','issues','notes','calendar','alles','anon']:
        for o in ['portrait','landscape']:
            parts=(['calendar','staff','absence','tasks','notes','checks','externalOvertime','daily','issues'] if t=='anon' else [t,'names','reasons'] if t in ['summary','tasks','absence','checks','daily','taskdetail','staff','issues','notes','calendar'] else None)
            html=page.evaluate('args=>window.qaRender(...args)',[t,o,parts])
            pdf=page.context.new_page()
            pdf.set_content(html)
            doc=fitz.open(stream=pdf.pdf(prefer_css_page_size=True,print_background=True),filetype='pdf')
            if os.environ.get('PB_QA_OUTPUT'): doc.save(pathlib.Path(os.environ['PB_QA_OUTPUT']) / (t+'-'+o+'.pdf'))
            content=' '.join(p.get_text() for p in doc)
            assert all((p.rect.width>p.rect.height)==(o=='landscape') for p in doc)
            assert len(content)>80 and 'undefined' not in content and 'NaN' not in content
            if t=='anon':assert not any(x in content for x in ['Alpha','Bravo','Charlie','Delta','Echo'])
            if t=='taskdetail':assert 'Dagelijkse detailregistratie' in content and 'Statusuren' not in content
            if t in ['alles','rooster']:
                for month in ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december']:
                    assert month in content.lower(),(t,o,month)
            print(t,o,len(doc),len(content))
            for n,p in enumerate(doc,1):
                mm=72/25.4
                body=[w for w in p.get_text('words') if w[1]<p.rect.height-12*mm]
                assert body,(t,o,n,'empty')
                assert 'Pagina %s van %s'%(n,len(doc)) in p.get_text(),(t,o,n,'footer')
                assert 'PLOEG B PLANNING' in p.get_text()
                x=min(min(w[0],p.rect.width-w[2]) for w in body)/mm
                assert x>=11, (t,o,n,x)
                assert abs(min(p.rect.width,p.rect.height)/mm-210)<1 and abs(max(p.rect.width,p.rect.height)/mm-297)<1
            pdf.close()
    print('errors',errors)
    assert not errors
    browser.close()
