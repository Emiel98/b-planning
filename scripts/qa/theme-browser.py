"""Licht/donker-thema en contrast (WCAG) op de belangrijkste schermen. Run: node tests/qa-browser.mjs --theme.
Fictieve gegevens. Schrijft screenshots en contrast-rapport naar PB_QA_OUT (standaard /tmp/pb-qa-theme)."""
import json, os, pathlib, sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

config = json.loads((pathlib.Path(sys.argv[1]) / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
out = pathlib.Path(os.environ.get('PB_QA_OUT', '/tmp/pb-qa-theme')); out.mkdir(parents=True, exist_ok=True)
VIEWS = [v for v in os.environ.get('PB_QA_VIEWS', 'dienst,rooster,controle,uren,medewerkers,werkzaamheden,intelligente-planning,personeelsprognose,procesbeheer,documentencentrum,admin-dashboard,app-settings,system-status,roles,accounts').split(',') if v]
CONTRAST = r"""() => {
 const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r,g,b] = m.slice(0,3).map(x => { x = +x/255; return x <= .03928 ? x/12.92 : ((x+.055)/1.055)**2.4; }); return .2126*r+.7152*g+.0722*b; };
 const alpha = c => { const m = c.match(/[\d.]+/g); return m && m.length > 3 ? +m[3] : 1; };
 const bgOf = el => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && alpha(b) > .5) return b; } return 'rgb(255,255,255)'; };
 const bad = [];
 for (const el of document.querySelectorAll('body *')) {
  if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
  const st = getComputedStyle(el); if (st.visibility === 'hidden' || +st.opacity < .3) continue;
  const a = lum(st.color), b = lum(bgOf(el)); if (a == null || b == null) continue;
  const ratio = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  const large = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.6 && +st.fontWeight >= 700);
  if (ratio < (large ? 3 : 4.5)) bad.push({text: el.textContent.trim().slice(0,40), ratio: +ratio.toFixed(2), cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0,40), tag: el.tagName});
 }
 return bad;
}"""

def login(browser, width, theme):
    context = browser.new_context(viewport={'width': width, 'height': 900}, has_touch=width < 600, is_mobile=width < 600, service_workers='block')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    context.add_init_script("try{localStorage.setItem('pb_theme','%s')}catch(e){}" % theme)
    page = context.new_page(); page.set_default_timeout(15000)
    page.goto(origin + '/login')
    if width < 600:
        for digit in config['pin']: page.locator('[data-key="' + digit + '"]').click()
    else:
        page.fill('#pin', config['pin'])
    page.click('button.submit'); page.wait_for_url(origin + '/')
    expect(page.locator('#app h1').first).to_be_visible()
    return page

report = {}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for theme in ('dark', 'light'):
        for width in (390, 1440):
            page = login(browser, width, theme)
            assert page.evaluate('document.documentElement.dataset.theme') == theme
            for view in VIEWS:
                ok = page.evaluate("v => { try { if (typeof pbCanOpen === 'function' && !pbCanOpen(v)) return false; navigate(v); return true; } catch (e) { return false; } }", view)
                if not ok: continue
                page.wait_for_timeout(700)
                if page.locator('#pb-management-content').count():
                    try: expect(page.locator('#pb-management-content')).not_to_have_text('Laden…', timeout=8000)
                    except Exception: pass
                bad = page.evaluate(CONTRAST)
                report[f'{theme}-{width}-{view}'] = {'count': len(bad), 'worst': sorted(bad, key=lambda b: b['ratio'])[:8]}
                if theme == 'dark' or view in ('dienst', 'admin-dashboard'):
                    page.screenshot(path=str(out / f'{theme}-{width}-{view}.png'), full_page=False)
            page.context.close()
    browser.close()
(out / 'contrast.json').write_text(json.dumps(report, indent=1, ensure_ascii=False))
totals = {k: v['count'] for k, v in report.items()}
print('contrast-afwijkingen per scherm:', json.dumps(totals))
