"""Run against the self-contained release using Chromium, with all requests intercepted."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from build import HERE, page
import argparse
import json
import subprocess


def test(screens=None):
    html = (HERE/'passage.html').read_text(encoding='utf-8')
    assert page() == html, 'Rebuild first'
    assert json.loads((HERE/'checks.json').read_text()) == json.loads(
        subprocess.check_output(['node', 'audit.cjs'], cwd=HERE))
    url = 'https://passage.test/play'
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'))

        def tab(width, height, touch=False):
            pg = browser.new_page(viewport=dict(width=width, height=height),
                                  has_touch=touch, reduced_motion='reduce')
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: errors.append(m.text[:180]) if m.type == 'error' else None)
            pg.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8')
                     if r.request.url == url else (errors.append(r.request.url), r.abort()))
            pg.goto(url)
            pg.wait_for_function('document.body.dataset.ready==="yes"')
            pg.context.set_offline(True)
            return pg

        pg = tab(1250, 752)
        ev, wait, click = pg.evaluate, pg.wait_for_function, pg.click

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        def arrive(target):
            # Skip intermediate renders, using the game's unmodified fixed-step simulation.
            ev("""() => {
                for(let j=0;j<60*75 && s.target;j++)tickSimulation(STEP_TIME);
                for(let j=0;j<110;j++)tickSimulation(STEP_TIME);
                hud()
            }""")
            assert ev('[s.anchor, nearby(s)]') == [True, target], ev('s')
            print('Arrived', target, flush=True)

        capture('poster')
        assert ev('gl.getError()===gl.NO_ERROR')
        click('#sound')
        assert ev("!muted && audioCtx.state==='running'")
        click('#sound')
        assert ev('muted')
        pg.mouse.move(585, 495)
        pg.mouse.down()
        pg.mouse.move(660, 475)
        pg.mouse.up()
        assert ev('view.lock')
        pg.keyboard.press('r')
        assert ev('!view.lock')
        pg.keyboard.press('m')
        capture('chart')
        click('#chart', position={'x': 3, 'y': 3})
        assert '水太浅' in pg.inner_text('#mapInfo')
        click('#chart', position={'x': 100, 'y': 220})
        wait('s.target==="point" && s.metres>0')
        pg.keyboard.down('d')
        wait("!s.target && s.turn>0")
        pg.keyboard.up('d')
        pg.keyboard.press('Space')
        assert ev('s.anchor && s.speed===0')
        click('#post')
        click('#reset')
        click('#new')
        assert ev('!s.started && s.metres===0')
        click('#action')
        wait('s.target==="mill" && s.speed>0')
        arrive('mill')
        pg.keyboard.press('e')
        assert ev('distress(s) && panel==="letter"')
        click('#plan')
        click('#routes .sos')
        arrive('sos')
        hold = ev('s.time')
        assert ev("() => {for(let j=0;j<3000;j++)tickSimulation(STEP_TIME);return s.time}") == hold
        capture('rescue')
        click('#action')
        assert ev('panel==="rescue"')
        click('#assist')
        assert ev("s.rescued && s.assists===1 && panel==='safe'")
        click('#continue')
        pg.reload()
        wait('document.body.dataset.ready==="yes"')
        assert ev('s.anchor && s.rescued && s.delivered.length===1')
        for dest in ('pines', 'sails'):
            click('#mapOpen')
            click('#routes .'+dest)
            arrive(dest)
            click('#action')
            click('#continue')
        click('#action')
        arrive('home')
        click('#action')
        assert ev("s.finished && panel==='log' && s.bumps===0")
        capture('complete')
        with pg.expect_download() as item:
            click('#export')
        log = json.loads(item.value.path().read_text())
        assert log['finished'] and log['log'][-1]['event']=='全员平安返港'
        click('#continue')
        assert ev('!panel && s.finished && gl.getError()===gl.NO_ERROR')
        pg.close()
        pg = tab(390, 844, True)
        capture('touch')
        assert pg.evaluate('document.body.scrollWidth<=innerWidth')
        pg.tap('#mapOpen')
        pg.tap('#routes .sails')
        pg.wait_for_function("s.target==='sails' && s.speed>0")
        pg.tap('#action')
        assert pg.evaluate('s.anchor')
        pg.tap('#help')
        assert pg.evaluate('panel==="help"')
        browser.close()
    assert not errors, errors
    print('OK: build, audit, offline controls, save, rescue, return, export and touch UI')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--screens', type=Path, help='existing directory for optional captures')
    test(parser.parse_args().screens)
