"""Schermafdrukken voor de handboeken (P7.1). Wordt gestart door capture.mjs; leest handboeken/shots.json.
Alleen lokaal (127.0.0.1), fictieve gegevens, testbanner verborgen omdat die op iedere afbeelding identiek is
(het colofon van ieder handboek vermeldt dat de afbeeldingen uit de testomgeving met fictieve gegevens komen).
Gebruik: capture.mjs [shot-id ...]  of  capture.mjs --explore (alle menuschermen per rol naar /tmp/pb-hb-explore)."""
import json, os, pathlib, sys, datetime
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = pathlib.Path(sys.argv[1])
config = json.loads((base / 'local.json').read_text())
origin = config['origin']
assert urlsplit(origin).hostname == '127.0.0.1'
root = pathlib.Path(__file__).resolve().parents[2]
spec = json.loads((root / 'handboeken' / 'shots.json').read_text())
args = sys.argv[2:]
explore = '--explore' in args
only = [a for a in args if not a.startswith('--')]
out = pathlib.Path('/tmp/pb-hb-explore') if explore else root / 'handboeken' / 'dist' / 'img'
out.mkdir(parents=True, exist_ok=True)
errors = []
HIDE = 'html #pb-test-banner{display:none!important} html body{padding-top:0!important} html body .topbar,html body .person-month-overlay{top:0!important} html body .sidebar{top:0!important;max-height:100dvh!important} html body .toast{display:none!important} html{scroll-padding-top:0!important}'

HILITE_JS = """(items) => {
  document.querySelectorAll('.pb-hb-mark').forEach(e => e.remove());
  for (const [i, it] of items.entries()) {
    let el = null;
    if (it.text) { const pool = [...document.querySelectorAll(it.sel || 'button, a, summary, label, h2, h3, th, [role=tab], .tag')].filter(e => e.offsetParent !== null);
      el = pool.find(e => e.innerText.trim() === it.text) || pool.find(e => e.innerText.trim().startsWith(it.text)) || pool.find(e => e.innerText.includes(it.text)); }
    else el = [...document.querySelectorAll(it.sel)].find(e => e.offsetParent !== null) || document.querySelector(it.sel);
    if (!el) throw new Error('Markering niet gevonden: ' + (it.text || it.sel));
    el.scrollIntoView({block: 'nearest'});
    const r = el.getBoundingClientRect(), box = document.createElement('div'), dot = document.createElement('div');
    box.className = dot.className = 'pb-hb-mark';
    const sx = window.scrollX, sy = window.scrollY;
    Object.assign(box.style, {position: 'absolute', left: (r.left + sx - 4) + 'px', top: (r.top + sy - 4) + 'px', width: (r.width + 8) + 'px', height: (r.height + 8) + 'px', border: '3px solid #e8590c', borderRadius: '10px', zIndex: 99998, pointerEvents: 'none', boxShadow: '0 0 0 3px #fff8'});
    Object.assign(dot.style, {position: 'absolute', left: Math.max(2, r.left + sx - 16) + 'px', top: Math.max(2, r.top + sy - 16) + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#e8590c', color: '#fff', font: '700 14px/26px sans-serif', textAlign: 'center', zIndex: 99999, pointerEvents: 'none', boxShadow: '0 1px 4px #0005'});
    dot.textContent = String(it.n || i + 1);
    document.body.append(box, dot);
  }
}"""

def login(browser, role, width):
    mobile = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 844 if mobile else 800}, device_scale_factor=2 if mobile else 1, has_touch=mobile, is_mobile=mobile, service_workers='block', locale='nl-NL', timezone_id='Europe/Amsterdam', color_scheme='light')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    context.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%s;document.head.append(s);try{localStorage.setItem('pb_theme','light')}catch{}})" % json.dumps(HIDE))
    if role == 'anon':
        page = context.new_page(); page.set_default_timeout(15000); page.goto(origin + '/login'); return page
    if role != 'owner':
        context.add_cookies([{'name': 'pb_device', 'value': config['accounts'][role]['device'], 'url': origin}])
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(role + ': ' + str(e)))
    page.on('dialog', lambda d: d.accept())
    page.set_default_timeout(15000)
    page.goto(origin + '/login')
    pin = config['pin'] if role == 'owner' else config['accounts'][role]['pin']
    if mobile and page.locator('[data-key="1"]').count():
        for digit in pin:
            page.locator('[data-key="' + digit + '"]').click()
    else:
        page.fill('#pin', pin)
        page.click('button.submit')
    try:
        page.wait_for_url(origin + '/', timeout=4000)
    except Exception:
        if page.locator('button.submit').count() and page.locator('button.submit').first.is_visible():
            page.locator('button.submit').first.click()
        try:
            page.wait_for_url(origin + '/', timeout=8000)
        except Exception:
            page.screenshot(path='/tmp/pb-hb-loginfout.png'); raise
    expect(page.locator('#app h1').first).to_be_visible()
    return page

def fmt(v):
    if isinstance(v, str):
        for k in ('lastWork', 'nextWork', 'today'):
            v = v.replace('{' + k + '}', config[k])
    elif isinstance(v, list):
        v = [fmt(x) for x in v]
    return v

def run_steps(page, steps):
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close())")
    for st in steps or []:
        st = {k: fmt(v) for k, v in st.items()}
        if 'view' in st:
            page.evaluate('v => navigate(v)', st['view']); page.wait_for_timeout(400)
        if 'goto' in st:
            try:
                page.goto(origin + st['goto'], wait_until='domcontentloaded')
            except Exception:
                print('DEBUG', st['goto'], page.url, page.content()[:600]); raise
        if 'click' in st:
            page.locator(st['click']).first.click()
        if 'fill' in st:
            page.locator(st['fill'][0]).first.fill(st['fill'][1])
        if 'select' in st:
            v = st['select'][1]
            if isinstance(v, dict):
                page.locator(st['select'][0]).first.select_option(index=v['index'])
            else:
                page.locator(st['select'][0]).first.select_option(v)
        if 'selectLabel' in st:
            sl = st['selectLabel']
            page.locator(sl[0]).nth(sl[2] if len(sl) > 2 else 0).select_option(label=sl[1])
        if 'check' in st:
            page.locator(st['check']).first.check()
        if 'date' in st:
            page.locator(st['date'][0]).first.evaluate("(el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }", st['date'][1])
        if 'eval' in st:
            page.evaluate(st['eval'])
        if 'wait' in st:
            expect(page.locator('body')).to_contain_text(st['wait'])
        if 'waitfor' in st:
            page.locator(st['waitfor']).first.wait_for()
        if 'pause' in st:
            page.wait_for_timeout(st['pause'])
    page.wait_for_timeout(600)

def shoot(page, shot, width, path):
    page.evaluate("window.scrollTo(0,0)")
    if shot.get('scroll'):
        page.locator(shot['scroll']).first.scroll_into_view_if_needed()
    marks = shot.get('mobileHighlight' if width < 600 else 'highlight', shot.get('highlight', []))
    if marks:
        page.evaluate(HILITE_JS, marks)
    target = shot.get('mobileClip' if width < 600 else 'clip') or shot.get('clip')
    opts = {'path': str(path), 'type': 'jpeg', 'quality': 78}
    if target:
        page.locator(target).first.screenshot(**opts)
    else:
        page.screenshot(full_page=bool(shot.get('full')), **opts)
    page.evaluate("document.querySelectorAll('.pb-hb-mark').forEach(e=>e.remove())")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    if explore:
        for role in ['owner', 'supervisor', 'second', 'operator']:
            page = login(browser, role, 1280)
            keys = page.evaluate("(()=>{const out=[];document.querySelectorAll('#nav [data-go]').forEach(b=>out.push(b.dataset.go));return [...new Set(out)];})()")
            for k in keys:
                try:
                    page.evaluate('v => navigate(v)', k); page.wait_for_timeout(900)
                    page.screenshot(path=str(out / f'{role}-{k}.jpg'), type='jpeg', quality=60)
                    info = page.evaluate("(()=>{const m=document.querySelector('#app');const t=(m?m.innerText:'').replace(/\\n{2,}/g,'\\n').slice(0,2500);const b=[...new Set([...document.querySelectorAll('#app button,#app a.btn,#app summary')].map(e=>e.innerText.trim()).filter(Boolean))].slice(0,60);const f=[...document.querySelectorAll('#app label')].map(e=>e.innerText.trim().split('\\n')[0]).filter(Boolean).slice(0,60);return {t,b,f};})()")
                    (out / f'{role}-{k}.txt').write_text(info['t'] + '\n\nKNOPPEN: ' + ' | '.join(info['b']) + '\n\nVELDEN: ' + ' | '.join(info['f']))
                except Exception as e:
                    errors.append(f'{role}/{k}: {e}')
            print(role, keys)
            page.context.close()
    else:
        shots = [s for s in spec['shots'] if not only or s['id'] in only]
        made = []
        sessions = {}
        for shot in shots:
            for width in shot.get('widths', [1280, 390]):
                key = (shot['role'], width)
                if key not in sessions:
                    sessions[key] = login(browser, shot['role'], width)
                page = sessions[key]
                try:
                    if shot.get('setup') and not shot.get('_done'):
                        run_steps(page, shot['setup']); shot['_done'] = True
                    run_steps(page, shot.get('mobileSteps' if width < 600 else 'steps', shot.get('steps')))
                    name = f"{shot['id']}-{'mobiel' if width < 600 else 'desktop'}.jpg"
                    shoot(page, shot, width, out / name)
                    made.append(name)
                except Exception as e:
                    errors.append(f"{shot['id']} ({width}): {e}")
                    # Herstel de sessie voor de volgende opname.
                    page.context.close(); sessions.pop(key, None)
        for page in sessions.values():
            page.context.close()
        meta_path = root / 'handboeken' / 'capture.json'
        meta = json.loads(meta_path.read_text()) if meta_path.exists() else {'files': {}}
        version = json.loads((root / 'package.json').read_text())['version']
        stamp = datetime.date.today().isoformat()
        for name in made:
            meta['files'][name] = {'appVersion': version, 'date': stamp}
        meta['files'] = dict(sorted(meta['files'].items()))
        meta_path.write_text(json.dumps(meta, indent=1, ensure_ascii=False) + '\n')
        print(f'{len(made)} schermafdrukken gemaakt')
    browser.close()
if errors:
    print('\n'.join(errors)); sys.exit(1)
