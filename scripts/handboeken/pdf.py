"""Zet een handboek-HTML om naar PDF met Chromium: A4, paginanummers, bladwijzers (outline) en klikbare links."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright

src, dst, title = sys.argv[1], sys.argv[2], sys.argv[3]
footer = ('<div style="width:100%;font:8px DM Sans,sans-serif;color:#5d726c;padding:0 16mm;display:flex;justify-content:space-between">'
          '<span>Ploeg B Planning · ' + title.replace('<', '') + '</span><span>Pagina <span class="pageNumber"></span> van <span class="totalPages"></span></span></div>')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('PB_CHROMIUM'))
    page = browser.new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file://') else r.abort())
    page.goto(pathlib.Path(src).resolve().as_uri())
    page.wait_for_load_state('load')
    page.pdf(path=dst, format='A4', print_background=True, display_header_footer=True, header_template='<span></span>', footer_template=footer,
             margin={'top': '18mm', 'bottom': '20mm', 'left': '16mm', 'right': '16mm'}, outline=True, tagged=True, prefer_css_page_size=True)
    browser.close()
