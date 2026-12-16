"""Hulpmiddel bij de UI-audit: toont per element de keten van voorouders met berekende kleur/achtergrond en
inline-stijl. Gebruik: capture.mjs --runner=scripts/qa/ui-debug.py <rol> <thema> <breedte> <scherm>=<selector> ..."""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright, expect
base = pathlib.Path(sys.argv[1]); config = json.loads((base / 'local.json').read_text()); origin = config['origin']
role, theme, width = sys.argv[2], sys.argv[3], int(sys.argv[4]); targets = [a.split('=', 1) for a in sys.argv[5:]]
JS = """(sel) => { const el = document.querySelector(sel); if (!el) return 'niet gevonden';
 const out = []; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e);
  out.push([e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : ''), s.color, s.backgroundColor, (e.getAttribute('style') || '').slice(0, 80)].join(' | '));
  if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') { for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } const visit = list => { for (const r of list) { if (r.cssRules && !r.selectorText) { if (!r.media || matchMedia(r.media.mediaText).matches) visit(r.cssRules); continue; } try { if (r.selectorText && e.matches(r.selectorText) && /background/.test(r.style.cssText)) out.push('   RULE ' + r.selectorText.slice(0, 90) + ' { ' + r.style.cssText.match(/background[^;]*;/g).join(' ') + ' } in ' + (sh.ownerNode && sh.ownerNode.id || sh.ownerNode && sh.ownerNode.tagName)); } catch {} } }; visit(rules); } break; } } return out; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    ctx = b.new_context(viewport={'width': width, 'height': 900}, color_scheme=theme, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin + '/') else r.abort())
    ctx.add_init_script("try{localStorage.setItem('pb_theme',%s)}catch{}" % json.dumps(theme))
    if role != 'owner': ctx.add_cookies([{'name': 'pb_device', 'value': config['accounts'][role]['device'], 'url': origin}])
    page = ctx.new_page(); page.goto(origin + '/login')
    page.fill('#pin', config['pin'] if role == 'owner' else config['accounts'][role]['pin']); page.click('button.submit'); page.wait_for_url(origin + '/')
    for view, sel in targets:
        page.evaluate('v => navigate(v)', view); page.wait_for_timeout(1200)
        print('==', view, sel); print('\n'.join(page.evaluate(JS, sel)) if True else '')
    b.close()
