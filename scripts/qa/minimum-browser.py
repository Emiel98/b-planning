"""Minimale bezetting: maximum in de normentabel, gewenst als bovengrens. Run: node tests/qa-browser.mjs --minimum (lokale fictieve data)."""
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
shots = os.environ.get('PB_SHOTS')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    for width in (1440, 390):
        context = browser.new_context(viewport={'width': width, 'height': 900}, has_touch=width < 600, is_mobile=width < 600, service_workers='block')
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
        page.wait_for_function('()=>typeof state!=="undefined"&&state&&state.minimum')
        page.evaluate("()=>pbMinimumDialog('Proces A')")
        dialog = page.locator('dialog.pb-min-dialog')
        expect(dialog).to_be_visible()
        grid = dialog.locator('.pb-min-dialog-grid.has-max')
        expect(grid).to_have_count(1)
        expect(grid.locator('> span')).to_have_text(['Dienst', 'Minimaal', 'Gewenst', 'Maximaal'])
        expect(grid.locator('input[name=maxStaff]')).to_have_count(1)
        expect(dialog.get_by_text('Bezettingsgrenzen')).to_have_count(0)
        # Het maximum staat naast alle drie diensten.
        box = grid.locator('.pb-min-max').bounding_box()
        first = grid.locator('input[data-norm="morning"]').bounding_box()
        last = grid.locator('input[data-norm="night"]').bounding_box()
        assert box['y'] <= first['y'] + 1 and box['y'] + box['height'] >= last['y'] + last['height'] - 1, (box, first, last)
        assert box['x'] + box['width'] <= page.viewport_size['width'], box
        grid.locator('input[name=maxStaff]').fill('2')
        dialog.locator('input[name=limitDesired]').check()
        if shots:
            dialog.screenshot(path=f'{shots}/minimum-{width}.png')
        dialog.locator('[data-apply]').click()
        expect(dialog).to_have_count(0)
        row = page.evaluate("()=>state.minimum.find(r=>r.task==='Proces A')")
        assert row.get('maxStaff') == 2 and row.get('limitDesired') is True, row
        # Opnieuw openen toont de opgeslagen waarden.
        page.evaluate("()=>pbMinimumDialog('Proces A')")
        expect(page.locator('dialog.pb-min-dialog input[name=maxStaff]')).to_have_value('2')
        expect(page.locator('dialog.pb-min-dialog input[name=limitDesired]')).to_be_checked()
        page.locator('dialog.pb-min-dialog input[name=maxStaff]').fill('')
        page.locator('dialog.pb-min-dialog input[name=limitDesired]').uncheck()
        page.locator('dialog.pb-min-dialog [data-apply]').click()
        expect(page.locator('dialog.pb-min-dialog')).to_have_count(0)
        row = page.evaluate("()=>state.minimum.find(r=>r.task==='Proces A')")
        assert 'maxStaff' not in row and 'limitDesired' not in row, row
        context.close()
    browser.close()

assert not errors, errors
print('Minimale bezetting: maximum in normentabel OK (1440 en 390)')
