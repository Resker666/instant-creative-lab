"""Check the release in Chromium with all network requests intercepted."""
import argparse
import json
import subprocess
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from build import HERE, page


def verify(screens):
    html = (HERE/'trade.html').read_text(encoding='utf-8')
    assert html == page(), 'Rebuild the release first'
    assert json.loads((HERE/'checks.json').read_text()) == json.loads(
        subprocess.check_output(['node', 'audit.cjs'], cwd=HERE))
    errors = []
    url = 'https://trade.test/simulation'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'))

        def tab(w, h, touch=False):
            pg = browser.new_page(viewport=dict(width=w, height=h), has_touch=touch)
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            pg.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8')
                     if r.request.url == url else (errors.append(r.request.url), r.abort()))
            pg.goto(url)
            pg.wait_for_function("document.body.dataset.ready==='yes'")
            pg.context.set_offline(True)
            return pg

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        pg = tab(1360, 850)
        click, ev, wait = pg.click, pg.evaluate, pg.wait_for_function
        capture('poster')
        click('#freeze')
        tick = ev('live.tick')
        pg.wait_for_timeout(500)
        assert ev('paused && live.tick===idle.tick && !live.fleet[0].job')
        assert tick == ev('live.tick')
        click('.pin:has-text("候潮岛")')
        assert '晒鱼' in pg.inner_text('#detail') or '领用物资' in pg.inner_text('#detail')
        click('#next')
        assert ev("openView.kind==='port' && openView.i===1")
        click('#overview')
        click('[aria-label="跟随红帆号"]')
        assert ev("openView.kind==='boat' && openView.i===0")
        click('#back')
        pg.keyboard.press('8')
        wait('live.fleet[1].count && live.fleet[2].count')
        pg.keyboard.press('Space')
        assert ev('paused && JSON.stringify(live)===JSON.stringify(idle)')
        order = ev('offers(live,0)[0]')
        click('#orders .order')
        assert ev('live.fleet[0].job.good') == order['good']
        assert ev('live.fleet[0].job.to') == order['to']
        assert ev('!idle.fleet[0].job && valid(live)')
        click('[data-rate="3"]')
        wait('live.fleet[0].job?.loaded')
        click('#freeze')
        state = ev('JSON.stringify([live,idle])')
        pg.reload()
        wait("document.body.dataset.ready==='yes'")
        assert ev('paused && JSON.stringify([live,idle])') == state
        print('Passed idle simulation, dispatch, cargo reservation and reload', flush=True)
        click('[data-rate="8"]')
        wait('live.fleet[0].count===1')
        assert ev('live.money') == order['reward']
        click('#auto')
        click('#shortest')
        assert ev('live.auto && live.nearest && !idle.auto')
        wait('live.fleet[0].count>=3 && hours(live.tick)>20 && hours(live.tick)<23.85', timeout=60000)
        click('#freeze')
        assert ev('valid(live) && valid(idle) && capacity(live,0)===3')
        pg.locator('#notices').wait_for(state='hidden')
        capture('night')
        click('#urgent')
        assert ev('!live.nearest')
        click('#bookBtn')
        assert ev("currentPanel==='book' && live.tick===idle.tick")
        capture('ledger')
        with pg.expect_download() as item:
            click('#download')
        assert json.loads(item.value.path().read_text()) == ev('({live,idle})')
        click('#reset')
        click('#cancel')
        click('#reset')
        click('#again')
        assert ev('!live.auto && !live.money && !paused && live.seed===9')
        click('#helpBtn')
        tick = ev('live.tick')
        pg.wait_for_timeout(500)
        assert tick == ev('live.tick')
        pg.keyboard.press('Escape')
        assert ev("!currentPanel && !document.querySelector('dialog').open")
        click('.pin:has-text("松针岛")')
        capture('port')
        pg.close()
        print('Passed automatic policies, hold upgrade, ledger, export and reset', flush=True)

        pg = tab(390, 844, True)
        capture('mobile')
        pg.tap('#freeze')
        pg.tap('.pin:has-text("风车屿")')
        assert pg.evaluate('openView.i===1')
        pg.tap('#overview')
        pg.tap('.order')
        pg.tap('[data-rate="8"]')
        pg.wait_for_function('live.money>0')
        pg.tap('#stats')
        assert pg.evaluate("currentPanel==='book' && document.body.scrollWidth<=innerWidth")
        pg.tap('#reset')
        pg.tap('#another')
        assert pg.evaluate('live.seed===10 && idle.seed===10')
        browser.close()
    assert not errors, errors
    print('OK: build, simulations, offline desktop and touch UI')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--screens', type=Path, help='existing folder for optional captures')
    verify(parser.parse_args().screens)
