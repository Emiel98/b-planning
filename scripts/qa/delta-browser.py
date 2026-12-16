"""Local synthetic UI. Run node tests/qa-browser.mjs --delta. Two sessions: a change in one reaches the other as a delta."""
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
    context = browser.new_context(viewport={'width': width, 'height': 900}, service_workers='block')
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(40000)
    page.goto(origin + '/login')
    page.fill('#pin', config['pin'])
    page.click('button.submit')
    page.wait_for_url(origin + '/')
    expect(page.locator('#app h1').first).to_be_visible()
    return page

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for width in [1440, 390]:
        watcher = login(browser, width)
        target = 'werkzaamheden' if width == 1440 else 'rooster'
        watcher.goto(origin + '/?view=' + target)
        watcher.wait_for_function("key => typeof view !== 'undefined' && view === key && typeof pbSyncSeq === 'number'", arg=target)
        editor = login(browser, width)
        name = 'Fictieve deltaproef ' + str(width)
        editor.evaluate("async name => { const next=[...state.tasks,name]; await put('tasks', next); state.tasks=next; committed.tasks=structuredClone(next); }", name)
        with watcher.expect_response(lambda r: r.url.endswith('/api/bootstrap') and r.status == 200 and '"delta":true' in r.text(), timeout=40000) as reply:
            pass
        body = reply.value.json()
        assert body['delta'] is True and len(body['patches']) >= 1, body
        watcher.wait_for_function("name => state.tasks.includes(name) && committed.tasks.includes(name)", arg=name)
        if width == 1440:
            expect(watcher.locator('#app')).to_contain_text(name)
        version = editor.evaluate("versions.tasks")
        watcher.wait_for_function("v => versions.tasks === v", arg=version)
        assert not errors, errors
        print(width, 'delta sync reached the other session', len(reply.value.text()), 'bytes')
        watcher.context.close(); editor.context.close()
    browser.close()
