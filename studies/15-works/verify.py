"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'works.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-works.test/play'
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'))

        def tab(w,h,touch=False):
            pg=browser.new_page(viewport=dict(width=w,height=h),has_touch=touch,
                                reduced_motion='reduce' if touch else 'no-preference')
            pg.set_default_timeout(8000)
            pg.on('pageerror',lambda err:errors.append(err.stack))
            pg.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            pg.route('**/*',lambda route:route.fulfill(body=html,content_type='text/html; charset=utf-8')
                     if route.request.url==url else (errors.append(route.request.url),route.abort()))
            pg.goto(url)
            pg.wait_for_function("document.body.dataset.ready==='yes'")
            pg.context.set_offline(True)
            return pg

        def fits():
            assert pg.evaluate("""document.documentElement.scrollWidth<=innerWidth &&
                (!panel.open || panel.scrollWidth<=panel.clientWidth+1) &&
                [...document.querySelectorAll('.pane,.materials,.tools,header,#strip,footer')].every(
                 n=>n.scrollWidth<=n.clientWidth+1)"""),pg.viewport_size

        def widths():
            old=pg.viewport_size
            for w in (320,360,390,480,610,611,768,890,891,960,1100,1280,1560):
                pg.set_viewport_size(dict(width=w,height=810))
                fits()
            pg.set_viewport_size(old)

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'),full_page=True)

        def reload():
            pg.reload()
            pg.wait_for_function("document.body.dataset.ready==='yes'")

        pg=tab(1360,870)
        ev,click=pg.evaluate,pg.click
        assert ev("saved && s.day===1 && s.seed===8 && s.credit===6 && know(s).length===3")
        capture('poster')
        widths()
        click('#help')
        assert '六种' in pg.inner_text('#paper')
        pg.keyboard.press('Escape')
        click('#mine')
        assert '帆布' in pg.inner_text('#paper')
        click('#all')
        assert pg.locator('tbody tr').count()==9
        click('#close')
        click('#item5')
        assert '配方待发现' in pg.inner_text('#paper')
        click('#close')
        click('#mat1')
        click('#mat2')
        assert pg.is_disabled('#go') and pg.is_disabled('#skip')
        click('#clear')
        click('#mat0')
        reload()
        assert pg.get_attribute('#mat0','aria-pressed')=='true'
        click('#mat1')
        click('#go')
        assert ev('s.day===2 && s.credit===23 && s.work[0].k===0 && s.work[0].directed')
        click('#undo')
        click('#route')
        widths()
        pg.select_option('#recipe','0')
        pg.select_option('#to','0')
        click('#sail')
        reload()
        assert ev("state.route.to===0 && route().from===2")
        click('#go')
        assert ev("s.events.some(x=>x.i===0 && x.type==='mail' && x.k===0)")
        click('#undo')
        click('#route')
        click('#stop')
        click('#go')
        assert ev('!s.route && !holds(s.stock[3],0)')
        click('#undo')
        click('#go')
        click('#isle3')
        assert '起笼机' in pg.inner_text('#words')
        click('#go')
        assert ev('s.day===3 && s.duplicate && holds(s.stock[3],6)')
        click('#item6')
        click('#origin3-3-6')
        assert pg.locator('.branch').count()==4,errors
        assert '松针岛' in pg.inner_text('#paper')
        capture('lineage')
        widths()
        click('#back')
        click('#close')
        click('#isle0')
        click('#skip')
        assert ev('s.day===6 && !know(s).includes(3)')
        widths()
        click('#rescue')
        assert ev('s.pin.i===1 && s.pin.k===3 && know(s).includes(3)')
        pg.select_option('#pin','')
        assert ev('!s.pin')
        click('#continue')
        click('#go')
        assert ev('s.day===7 && know(s).includes(3)')
        click('#skip')
        click('#continue')
        assert ev('summary(log)')==checks['example8']['retain']
        click('#compare')
        assert pg.locator('tbody tr').count()==5
        widths()
        click('#close')
        click('#change')
        click('#rescue')
        click('#continue')
        assert ev('summary(log).live===9')
        click('#undo')
        assert ev('s.day===11 && !s.pin')
        click('#log')
        click('#day3')
        assert '重复' in pg.inner_text('#paper')
        click('#prev')
        click('#next')
        click('#backLog')
        click('#new')
        pg.fill('#seed','0')
        click('#confirm')
        assert ev('s.day===11 && panel.open')
        click('#cancel')
        click('#new')
        click('#confirm')
        assert ev('s.day===0 && !routes(s).length')
        assert pg.is_disabled('#undo') and pg.is_disabled('#route')
        for d in (6,12):
            click('#skip')
            assert ev('s.day')==d
            click('#rescue')
            click('#continue')
            reload()
            assert ev('s.day')==d and ev('!!s.pin')
        widths()
        assert ev('summary(log)')==checks['example8']['retainAndRescue']
        with pg.expect_download() as img:
            click('#print')
        png=img.value.path().read_bytes()
        assert png[:8]==bytes.fromhex('89504e470d0a1a0a')
        assert int.from_bytes(png[16:20],'big')==1360 and int.from_bytes(png[20:24],'big')==1140
        if screens:
            (screens/'atlas.png').write_bytes(png)
        click('#compare')
        with pg.expect_download() as dl:
            click('#export')
        data=json.loads(dl.value.path().read_text(encoding='utf-8'))
        assert data['stats']==checks['example8']['retainAndRescue']
        assert data['auto'][-1]==dict(checks['example8']['retain'],name='优先留传')
        assert len(data['log'])==13 and len(data['moves'])==12
        ev("localStorage.setItem(KEY,'{')")
        reload()
        assert ev('s.day===1')
        ev('localStorage.setItem(KEY,JSON.stringify({...state,moves:[{route:{from:0,to:1,k:3}}]}))')
        reload()
        assert ev('s.day===1 && s.credit===6')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        fits()
        capture('phone')
        assert pg.evaluate('reduced.matches')
        tap('#item0')
        tap('#try')
        tap('#go')
        assert pg.evaluate('s.work[0].directed && s.work[0].k===0')
        tap('#undo')
        tap('#skip')
        fits()
        tap('#rescue')
        tap('#continue')
        tap('#skip')
        tap('#rescue')
        tap('#continue')
        fits()
        assert pg.evaluate('summary(log).live===9')
        tap('#log')
        tap('#new')
        pg.fill('#seed','9999')
        tap('#confirm')
        assert pg.evaluate('s.seed===9999 && !s.day')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.set_content(html)
        assert pg.evaluate('!saved && s.day===1')
        pg.click('#log')
        assert '未能使用' in pg.inner_text('#paper')
        browser.close()
    assert not errors,errors
    print('PASS: model, desktop, touch, routing, lineage, rewind, handovers, offline, persistence, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
