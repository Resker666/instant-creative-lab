"""Exercise both blind rounds, seek across frame 89, and validate the download."""
import json
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from measure import HERE, coords

def capture(page,name):
    if os.getenv('SCREEN_DIR'):
        page.screenshot(path=Path(os.environ['SCREEN_DIR'])/(name+'.png'),full_page=True)

def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),headless=True)
        page=browser.new_page(viewport={'width':1300,'height':850},accept_downloads=True)
        errors,requests=[],[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('request',lambda request:requests.append(request.url))
        page.set_content((HERE/'compare.html').read_text(encoding='utf-8'))
        assert not page.locator('[data-vote="A"]').is_enabled()
        capture(page,'wide')
        page.set_viewport_size({'width':390,'height':800})
        capture(page,'mobile')
        page.click('#play')
        page.wait_for_timeout(430)
        page.click('#play')
        snapshot=page.locator('#time').inner_text()
        page.wait_for_timeout(270)
        assert snapshot==page.locator('#time').inner_text()
        page.click('#play')
        page.locator('[data-vote="same"]:enabled').wait_for(timeout=10000)
        page.click('[data-vote="same"]')
        assert not page.locator('#result').is_visible()
        page.click('#next')
        page.click('#play')
        page.locator('[data-vote="B"]:enabled').wait_for(timeout=10000)
        page.click('[data-vote="B"]')
        assert page.locator('#result').is_visible()
        capture(page,'mobile-result')
        page.set_viewport_size({'width':1260,'height':1000})
        capture(page,'wide-result')
        with page.expect_download() as saved:
            page.click('#download')
        answers=json.loads(Path(saved.value.path()).read_text())['answers']
        assert sorted(sorted([a['A'],a['B']]) for a in answers)==[[0,.0003],[0,.2]]
        assert answers[0]['chosen'] is None and answers[1]['chosen']==answers[1]['B']
        assert all(len(a['plays'])==1 for a in answers)
        print('UI tests used simulated choices, discarded after validation.')
        for step in [.0003,0,.4,.2]:
            page.click(f'[data-step="{step}"]')
            assert page.eval_on_selector_all('#right ellipse','els=>els.map(e=>e.getAttribute("cx"))')==coords(0,step)
        page.click('#prev')
        assert page.locator('#scrub').input_value()=='89'
        assert page.eval_on_selector_all('#right ellipse','els=>els.map(e=>e.getAttribute("cx"))')==coords(89,.2)
        page.click('#nextFrame')
        assert page.locator('#scrub').input_value()=='0'
        page.click('#play')
        page.wait_for_timeout(280)
        assert page.locator('#scrub').input_value()!='0'
        for w in (320,360,390,768,1280):
            page.set_viewport_size({'width':w,'height':760})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.click('#reset')
        assert not page.locator('#result').is_visible()
        assert not page.locator('[data-vote="B"]').is_enabled()
        assert not errors,errors
        assert not requests,requests
        print('PASS',browser.version)
        browser.close()

if __name__=='__main__':
    main()
