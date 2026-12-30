"""Exercise the static site from a real subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import threading
root=Path(__file__).resolve().parents[1]
out=root/'browser-checks';out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch()
        page=browser.new_page(viewport={'width':1350,'height':950})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/assets/tool-metrics.js',lambda r:r.fulfill(body='',content_type='text/javascript'))
        page.set_default_timeout(7500)
        page.goto(f'http://127.0.0.1:{server.server_port}/dist/#season=2026&other=2025&week=25&edition=2026-12-24T07:21:43Z')
        page.wait_for_selector('#app')
        page.screenshot(path=str(out/'desktop.png'))
        assert page.locator('#stats strong').all_inner_texts()[:2]==['62','96']
        page.click('#prev')
        assert page.locator('#week').input_value()=='24'
        page.select_option('#province','British Columbia')
        for width in (1050,760,610,390,320):
            page.set_viewport_size({'width':width,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth'),width
        page.set_viewport_size({'width':390,'height':900})
        page.screenshot(path=str(out/'mobile.png'))
        page.select_option('#range','archive')
        page.fill('#search','Abbotsford')
        page.locator('summary').first.click()
        assert 'quarantine' in page.locator('details').first.inner_text()
        with page.expect_download() as dl:page.click('#csv')
        assert 'Abbotsford' in dl.value.path().read_text()
        # Compare against the selected edition, including incomplete weeks.
        page.select_option('#province','Canada')
        page.fill('#search','')
        page.select_option('#order','To be determined')
        assert page.locator('#csv').is_disabled()
        assert page.locator('#ledger details').count()==0
        archive=json.loads((root/'dist/data/archive.json').read_text())
        latest=archive['editions'][-1]['captured']
        pending=sum(versions[-1]['status']=='To be determined' for versions in archive['records'].values())
        page.select_option('#edition',latest)
        noun='record' if pending==1 else 'records'
        assert page.locator('#count').inner_text()==f'{pending} {noun} · Canada · All dates'
        assert page.locator('#csv').is_disabled()==(pending==0)
        if pending:
            assert 'To be determined' in page.locator('#ledger summary').first.inner_text()
        assert not errors,errors
        browser.close()
finally:
    server.shutdown()
