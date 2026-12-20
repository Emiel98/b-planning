"""UI-kwaliteitsaudit (P7.11 R/O/P). Wordt gestart via:
  PB_CHROMIUM=… node scripts/handboeken/capture.mjs --runner=scripts/qa/ui-audit.py <label> [--quick]
Controleert ieder menuscherm per rol (hoofdbeheerder, supervisor, 2e man, operator) op 7 breedtes in licht en donker:
- horizontaal scrollen van de pagina (en welk element uitsteekt);
- aanraakgebieden kleiner dan 24×24 px (WCAG 2.2 AA, 2.5.8) op mobiele breedtes;
- WCAG 2.2 A/AA-regels met axe-core (contrast, labels, namen, landmarks, ARIA) op 390 en 1440 px;
- JavaScript-fouten.
Optioneel: --views=a,b --roles=owner,supervisor --widths=390,1440 voor een gerichte controle.
Schrijft /tmp/ui-audit/<label>/report.json en schermafdrukken van alle schermen (390 en 1440, licht en donker)."""
import json, os, pathlib, sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = pathlib.Path(sys.argv[1])
config = json.loads((base / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
args = sys.argv[2:]
label = next((a for a in args if not a.startswith('--')), 'audit')
quick = '--quick' in args
opt = lambda n: next((a.split('=', 1)[1].split(',') for a in args if a.startswith('--' + n + '=')), None)
ONLY_VIEWS, ONLY_ROLES, ONLY_WIDTHS = opt('views'), opt('roles'), opt('widths')
root = pathlib.Path(__file__).resolve().parents[2]
out = pathlib.Path('/tmp/ui-audit') / label
(out / 'shots').mkdir(parents=True, exist_ok=True)
AXE = (root / 'tests' / 'node_modules' / 'axe-core' / 'axe.min.js').read_text()
WIDTHS = [390, 1440] if quick else [360, 390, 430, 768, 1024, 1440, 1920]
if ONLY_WIDTHS: WIDTHS = [int(w) for w in ONLY_WIDTHS]
AXE_WIDTHS = {390, 1440}
SHOT_WIDTHS = {390, 1440}
HIDE = 'html #pb-test-banner{display:none!important} html body{padding-top:0!important} html body .topbar,html body .person-month-overlay{top:0!important} html body .sidebar{top:0!important;max-height:100dvh!important} html body .toast{display:none!important}'

CHECK_JS = r"""(mobile) => {
  const W = window.innerWidth, out = {overflow: 0, offenders: [], targets: []};
  out.overflow = Math.max(0, document.documentElement.scrollWidth - W);
  const scroller = el => { for (let e = el.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll|hidden)/.test(s.overflowX) && e !== document.body && e !== document.documentElement) return true; } return false; };
  const desc = e => (e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? '[' + e.type + (e.name ? ' ' + e.name : '') + ']' : '') + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : '') + (e.innerText ? ' "' + e.innerText.trim().slice(0, 30) + '"' : ''));
  if (out.overflow > 0) {
    for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1 && !scroller(e) && e.offsetParent !== null) { out.offenders.push(desc(e)); if (out.offenders.length > 4) break; } }
  }
  if (mobile) {
    for (const e of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab]')) {
      if (e.offsetParent === null || e.closest('[hidden],[aria-hidden=true]') || e.tabIndex < 0) continue;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (e.tagName === 'A' && e.closest('p, li, td') && getComputedStyle(e).display === 'inline') continue; // tekstlink: uitzondering WCAG
      if (['checkbox', 'radio'].includes(e.type) && e.closest('label')) continue; // label vergroot het aanraakgebied
      if (r.width < 24 || r.height < 24) out.targets.push(desc(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
    }
  }
  return out;
}"""

AXE_RUN = """async () => { const r = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}, resultTypes: ['violations']});
  return r.violations.map(v => ({id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => n.target.join(' ')), colors: v.id === 'color-contrast' ? v.nodes.map(n => { const d = (n.any[0] || {}).data || {}; return [n.target.join(' '), d.fgColor, d.bgColor, d.contrastRatio, d.expectedContrastRatio]; }) : undefined})); }"""

def login(browser, role, width, theme):
    mobile = width < 600
    ctx = browser.new_context(viewport={'width': width, 'height': 844 if mobile else 900}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile, service_workers='block', locale='nl-NL', timezone_id='Europe/Amsterdam', color_scheme=theme)
    ctx.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    ctx.add_init_script("try{localStorage.setItem('pb_theme',%s)}catch{};document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%s;document.head.append(s)})" % (json.dumps(theme), json.dumps(HIDE)))
    if role != 'owner':
        ctx.add_cookies([{'name': 'pb_device', 'value': config['accounts'][role]['device'], 'url': origin}])
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.dismiss())
    page.set_default_timeout(15000)
    page.goto(origin + '/login')
    pin = config['pin'] if role == 'owner' else config['accounts'][role]['pin']
    if mobile and page.locator('[data-key="1"]').count():
        for d in pin: page.locator('[data-key="' + d + '"]').click()
    else:
        page.fill('#pin', pin); page.click('button.submit')
    try:
        page.wait_for_url(origin + '/', timeout=5000)
    except Exception:
        if page.locator('button.submit').count() and page.locator('button.submit').first.is_visible():
            page.locator('button.submit').first.click()
        page.wait_for_url(origin + '/')
    expect(page.locator('#app h1').first).to_be_visible()
    return page, errors

report = {'label': label, 'widths': WIDTHS, 'results': []}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for role in ONLY_ROLES or ['owner', 'supervisor', 'second', 'operator']:
        keys = None
        for theme in ['light', 'dark']:
            for width in WIDTHS:
                if theme == 'dark' and width not in SHOT_WIDTHS:
                    continue
                page, errors = login(browser, role, width, theme)
                if keys is None:
                    keys = page.evaluate("(()=>{const k=[];document.querySelectorAll('[data-go]').forEach(b=>k.push(b.dataset.go));return [...new Set(k)].filter(x=>x&&x!=='login');})()")
                for k in [k for k in keys if not ONLY_VIEWS or k in ONLY_VIEWS]:
                    errors.clear()
                    try:
                        page.evaluate('v => navigate(v)', k)
                        page.wait_for_timeout(700)
                        if page.locator('#pb-management-content').count():
                            page.wait_for_timeout(500)
                        res = page.evaluate(CHECK_JS, width < 600)
                        if width in AXE_WIDTHS:
                            if not page.evaluate('typeof axe !== "undefined"'):
                                page.add_script_tag(content=AXE)
                            res['axe'] = page.evaluate(AXE_RUN)
                        if width in SHOT_WIDTHS:
                            page.screenshot(path=str(out / 'shots' / f'{role}-{k}-{width}-{theme}.jpg'), type='jpeg', quality=55, full_page=True)
                        res.update({'role': role, 'view': k, 'width': width, 'theme': theme, 'errors': list(errors)})
                        report['results'].append(res)
                    except Exception as e:
                        report['results'].append({'role': role, 'view': k, 'width': width, 'theme': theme, 'failure': str(e)[:300]})
                page.context.close()
                print(role, theme, width, 'klaar', flush=True)
    browser.close()
(out / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=0))
print('rapport', out / 'report.json')
