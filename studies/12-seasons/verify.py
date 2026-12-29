"""Test the standalone artifact in offline Chromium, including touch and replay."""
from pathlib import Path
from shutil import which
import argparse
import json
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE, page


def verify(screens):
    html=(HERE/'seasons.html').read_text(encoding='utf-8')
    assert html==page(), 'Rebuild with build.py'
    audit=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert audit==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://seasons.test/play'
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))

        def tab(width,height,touch=False):
            pg=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,
                                reduced_motion='reduce' if touch else 'no-preference')
            pg.set_default_timeout(9000)
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')
                     if r.request.url==url else (errors.append(r.request.url),r.abort()))
            pg.goto(url)
            pg.wait_for_function("document.body.dataset.ready==='yes'")
            pg.context.set_offline(True)
            return pg

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        def fits():
            assert pg.evaluate("""document.documentElement.scrollWidth<=innerWidth &&
                (!dlg.open || dlg.scrollWidth<=dlg.clientWidth+1)"""),pg.viewport_size

        def scrub(day):
            pg.locator('#day').fill(str(day))
            assert pg.evaluate('cursor')==day

        pg=tab(1360,820)
        click,ev=pg.click,pg.evaluate
        assert ev("saved && running && seed===190 && cursor===3")
        fits()
        capture('poster')
        pg.keyboard.press('Space')
        assert not ev('running')
        click('#step')
        assert ev("cursor===4 && !running")
        click('#x8')
        pg.wait_for_function("cursor>=6")
        click('#help')
        snap=ev("cursor")
        pg.wait_for_timeout(600)
        assert ev('cursor')==snap
        pg.keyboard.press('Escape')
        assert ev('running')
        click('#play')
        assert not ev('running')
        scrub(28)
        capture('autumn')
        click('#finish')
        assert ev("cursor===48 && !running && totals(w).lost===20 && w.moves===3")
        assert pg.locator('tbody tr').count()==4
        click('#close')
        capture('winter')
        click('#labels [data-port="0"]')
        assert '周家' in pg.inner_text('#sheet')
        click('[data-family="14"]')
        assert '从松针岛搬到候潮岛' in pg.inner_text('#sheet')
        assert pg.locator('#meals button.empty').all_text_contents()==['40','41']
        capture('family')
        click('#meals [data-day="40"]')
        assert ev('cursor===40 && !running')
        click('#allNews')
        click('#filter1')
        assert '还没有' in pg.inner_text('#records')
        click('#close')
        click('#step')
        click('#allNews')
        click('#filter1')
        assert '周家从松针岛迁往候潮岛' in pg.inner_text('#records')
        click('#close')
        print('OK: autoplay, pause, time travel, household history and migration',flush=True)

        scrub(36)
        click('#pact');click('#mode1')
        assert ev("cursor===36 && plan[35]===0 && plan[36]===1 && branch.day===36")
        assert ev("JSON.stringify(old.slice(0,37))===JSON.stringify(timeline.slice(0,37))")
        pg.reload()
        assert ev("!running && cursor===36 && old[48].moves===3")
        click('#finish')
        assert ev("w.moves===0 && totals(w).lost===0 && w.gifts===25")
        assert pg.locator('tbody tr').count()==5
        assert '少了 20 户次' in pg.inner_text('#sheet')
        capture('comparison')
        click('#daily')
        assert '第一次差异' in pg.inner_text('#sheet')
        click('#route3')
        assert '全年四岛' in pg.inner_text('#sheet')
        assert pg.is_disabled('#first')
        click('#backYear')
        with pg.expect_download() as download:
            click('#download')
        log=json.loads(download.value.path().read_text(encoding='utf-8'))
        assert len(log['year'])==49
        assert log['year'][-1]['used'][0]==1152
        assert log['priorYear'][-1]['used'][0]==1132
        assert log['controls'][0]['days'][-1]==audit['illustrativeCalendar190']['market']
        click('#close')
        click('#pact')
        click('[data-day="0"]')
        assert ev("cursor===0 && !running")
        click('#setup')
        pg.fill('#seed','0');click('#begin')
        assert ev('dlg.open && seed===190')
        pg.fill('#seed','1201');click('#start2');click('#begin')
        assert ev('!branch && cursor===0 && !running && seed===1201 && plan.every(x=>x===2)')
        click('#finish')
        assert ev('w.sales===0 && w.gifts===0 && totals(control[0][48]).lost===35 && totals(control[1][48]).lost===36')
        click('#daily')
        click('#route1')
        click('#later')
        click('#first')
        click('#backYear')
        click('#close')
        click('#play')
        assert ev('cursor===0 && running')
        ev("localStorage.setItem(KEY,JSON.stringify({seed:1,plan:[7],cursor:200,speed:1}))")
        pg.reload()
        assert ev("seed===190 && cursor===3 && plan.length===48")
        pg.close()
        print('OK: policy branch, reload, controls, export, reset and bad save',flush=True)

        pg=tab(390,844,True)
        tap=pg.tap
        fits()
        capture('mobile')
        tap('#play')
        tap('#labels [data-port="2"]')
        assert '林场' in pg.inner_text('#title')
        tap('[data-family="14"]');tap('#back');tap('#close')
        scrub(36)
        tap('#pact');tap('#mode1')
        tap('#finish')
        fits()
        assert pg.evaluate("cursor===48 && w.moves===0 && total(w,'lost')===0")
        capture('phoneBook')
        tap('#daily')
        fits()
        tap('#later')
        fits()
        tap('#backYear')
        for width in [320,360,390,625,626,742,768,921,1024,1280,1600]:
            pg.set_viewport_size(dict(width=width,height=780))
            fits()
            tap('#close')
            fits()
            tap('#yearbook')
        pg.close()
        # No origin means no localStorage. Still playable without a saved game.
        pg=browser.new_page()
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.context.set_offline(True)
        pg.set_content(html)
        assert pg.evaluate('!saved && cursor===3')
        pg.click('#step')
        assert pg.evaluate('cursor===4')
        browser.close()
    assert not errors,errors
    print('OK: phone touch, viewport sweep and storage denied')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
