"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'wreck.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-wreck.test/play'
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'))

        def tab(w,h,touch=False):
            pg=browser.new_page(viewport=dict(width=w,height=h),has_touch=touch,
                                reduced_motion='reduce' if touch else 'no-preference')
            pg.set_default_timeout(12000)
            pg.on('pageerror',lambda err:errors.append(err.stack))
            pg.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            pg.route('**/*',lambda route:route.fulfill(body=html,content_type='text/html; charset=utf-8')
                     if route.request.url==url else (errors.append(route.request.url),route.abort()))
            pg.goto(url)
            pg.wait_for_function("document.body.dataset.ready==='yes'")
            pg.context.set_offline(True)
            return pg

        def fits():
            violators=pg.evaluate("""[...document.querySelectorAll(
              'html,header,.board,#crew,article,aside,footer,dialog[open],.layout,table,#modes,.controls,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.className,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,590,660,661,768,870,871,920,981,1120,1250,1550]:
                pg.set_viewport_size(dict(width=w,height=800))
                fits()
            pg.set_viewport_size(old)

        def capture(name):
            if screens:
                pg.mouse.move(0,0)
                pg.screenshot(path=screens/(name+'.png'),full_page=True)

        def reload():
            pg.reload()
            pg.wait_for_function("document.body.dataset.ready==='yes'")

        pg=tab(1312,844)
        ev=pg.evaluate
        click=pg.click
        def sheet():
            return pg.inner_text('#sheet')

        assert ev('game.bid===28 && info.signal===28 && !closed && !path.length')
        assert '密封中' in pg.inner_text('#person2')
        assert ev('info.exits.every(x=>x===null)')
        pg.wait_for_function('lastFrame>0')
        capture('poster')
        widths()
        click('#lab')
        assert '3.87' in sheet() and '91.6%' in sheet()
        capture('lab')
        for e in [0,2,4,6,8]:
            click('#error'+str(e))
            assert str((2*e+1)**4) in sheet()
        widths()
        click('#close')
        assert ev('game.c.spread===6')
        click('#forecast')
        assert all(x in sheet() for x in ['24167','6083','5643','24.02','92.8%','27.00','25.2%'])
        widths()
        capture('odds')
        click('#applyBid')
        assert ev('game.bid===21')
        pg.locator('#bid').press('End')
        assert pg.is_disabled('#plus')
        pg.locator('#bid').press('Home')
        assert pg.is_disabled('#minus')
        click('#estimate')
        assert '—' in sheet()
        click('#close')
        click('#reset')
        click('#restart')
        click('#sign')
        assert ev('closed.mine===-6 && closed.price===28')
        widths()
        capture('reveal')
        click('#test')
        pg.locator('#trial').press('Home')
        assert '南星' in sheet() and ev('closed.mine===-6')
        click('#close')
        reload()
        assert ev('closed.mine===-6')
        click('#next')
        click('#auto')
        click('#run0')
        assert ev('totals(path)')==checks['demo']['totals'][0]
        click('#review')
        for i in range(3):
            click('#strat'+str(i))
            fits()
        widths()
        capture('compare')
        click('#records')
        widths()
        click('#log0')
        fits()
        click('#try0')
        fits()
        click('#close')
        with pg.expect_download() as download:
            click('#poster')
        blob=download.value.path().read_bytes()
        assert blob.startswith(bytes.fromhex('89504e470d0a1a0a')) and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#ledger')
        with pg.expect_download() as download:
            click('#json')
        report=json.loads(download.value.path().read_text())
        assert report['path']==ev('path')
        assert report['fixedBids']==checks['demo']['totals']
        click('#close')
        click('#again')
        pg.fill('#seed','0')
        click('#start')
        assert '请输入' in sheet()
        pg.fill('#seed','94')
        click('#start')
        click('#mode2')
        click('#step')
        assert ev('game.clock===1')
        assert pg.is_disabled('#mode1') and pg.is_disabled('#auto')
        click('#follow')
        assert ev('game.clock===17 && sample.total===144 && sample.worth===22*144')
        reload()
        assert '16 止步' in pg.inner_text('#person2')
        assert '22 枚' in pg.inner_text('#rangeNote') and '仍在场' in pg.inner_text('#person3')
        capture('clock')
        widths()
        click('#person2')
        assert '22' in pg.inner_text('.band.last') and '144' in sheet()
        capture('intersection')
        click('#applyBid')
        assert ev('game.bid===21')
        click('#follow')
        assert ev('game.clock===18 && sample.total===11')
        click('#plus')
        click('#follow')
        assert ev('closed.price===22 && closed.mine===0 && closed.winner===0')
        click('#reset')
        click('#restart')
        click('#mode2')
        click('#follow')
        pg.locator('#bid').press('Home')
        assert pg.is_disabled('#follow') and pg.is_disabled('#step')
        click('#stop')
        assert ev('closed.winner===3 && closed.price===18 && game.bid===17')
        click('#next')
        click('#mode1')
        click('#auto')
        click('#run2')
        assert ev('path.length===8 && path[0].mode===2 && path[0].bids[0]===17 && '
                  'JSON.stringify(path.slice(1))===JSON.stringify(automatic(game.c,1,2).slice(1))')
        click('#settings')
        pg.fill('#seed','13')
        click('#start')
        click('#mode2')
        click('#follow')
        assert ev('game.clock===25 && info.exits[3]===24')
        click('#follow')
        assert ev('game.clock===27')
        click('#stop')
        assert ev('closed.mine===-5 && closed.price===27')
        click('#settings')
        pg.select_option('#spread','0')
        click('#start')
        click('#mode1')
        click('#auto')
        click('#run0')
        assert ev('totals(path).profit===0 && totals(path).wins===2')
        for bad in ["'{bad'","JSON.stringify({...game,plan:[-1]})",
                    "JSON.stringify({...game,bid:41})","JSON.stringify({...game,c:{...game.c,spread:3}})",
                    "JSON.stringify({...game,mode:2,clock:24})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('game.c.seed===94&&!closed&&path.length===0&&game.clock===0')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastFrame===0')
        capture('mobile')
        for selector in ['#help','#lab','#compare','#ledger','#settings','#auto','#clue']:
            tap(selector)
            fits()
            tap('#close')
        tap('#mode2')
        tap('#follow')
        tap('#forecast')
        fits()
        assert '144' in sheet()
        tap('#close')
        tap('#sign')
        assert pg.evaluate('closed.price===22 && closed.bids[0]===28')
        tap('#next')
        tap('#mode1')
        tap('#auto')
        tap('#run1')
        fits()
        tap('#review')
        tap('#strat1')
        fits()
        tap('#close')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#auto')
        pg.click('#run0')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('totals(path)')==checks['demo']['totals'][0]
        browser.close()
    assert not errors,errors
    print('PASS: build, inference, clock, ties, desktop, touch, offline, repricing, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
