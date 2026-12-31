"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'hulls.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-hulls.test/play'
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

        assert ev("game.c.seed===13&&known.every(x=>x===null)&&game.bids.join()==='9,9,9,9'")
        pg.wait_for_function('lastTick>0')
        capture('poster')
        widths()
        click('#help')
        widths()
        click('#close')
        click('#ship2')
        click('#why')
        assert '4' in sheet() and '10' in sheet()
        click('#cancel')
        click('#less')
        click('#mode1')
        assert '重填' in sheet()
        click('#switch')
        assert ev("game.bids.join()==='5,9,15,13'")
        click('#mode0')
        click('#sign')
        assert ev('known[2]===null&&day.trades[2].sold===false')
        click('#proof')
        assert '暂不公开' in sheet() and '完好' not in sheet()
        click('#return')
        assert '未知' in sheet()
        click('#close')
        click('#compare')
        assert not pg.is_visible('#case0') and not pg.is_visible('#export')
        click('#close')
        click('#ledger')
        assert not pg.is_visible('#export')
        click('#close')
        click('#next')
        assert ev('quote.bids[0]===7')
        click('#sign')
        click('#next')
        assert ev('quote.bids[0]===3')
        click('#sign')
        assert ev('known.every(x=>x===null)&&!totals([day]).sold')
        click('#auto')
        click('#run')
        assert ev('done&&known[1]===1')
        assert ev('totals(log)')==checks['examples'][0]['results'][0]
        reload()
        click('#truth')
        assert not errors,errors
        click('#row2')
        assert '紫燕号' in sheet() and '9 → 7 → 3' in sheet()
        capture('truth')
        widths()
        click('#reprice')
        assert ev("document.querySelector('#trial').value==='13'")
        assert '只改一天' in pg.inner_text('#title')
        assert '0 → 4 艘' in sheet() and '13 枚' in sheet(),sheet()
        capture('trial')
        widths()
        click('#down')
        assert '明天每艘出 9 枚' in sheet()
        click('#up')
        click('#original')
        assert pg.input_value('#trial')=='3'
        click('#time0')
        pg.locator('#trial').press('End')
        assert pg.input_value('#trial')=='16' and pg.is_disabled('#up')
        click('#back')
        click('#allRules')
        capture('compare')
        widths()
        click('#case1')
        click('#tab2')
        click('#ask2')
        assert '完好' in sheet()
        click('#return')
        click('#back')
        click('#change')
        assert '最多赔 8' in sheet()
        widths()
        click('#close')
        with pg.expect_download() as download:
            click('#poster')
        blob=download.value.path().read_bytes()
        assert blob[:8]==bytes.fromhex('89504e470d0a1a0a') and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#ledger')
        with pg.expect_download() as download:
            click('#export')
        report=json.loads(download.value.path().read_text())
        assert report['log']==ev('log')
        assert [v['totals'] for v in report['controls']]==checks['examples'][0]['results']
        click('#close')
        click('#reset')
        click('#again')
        click('#check')
        assert ev("known[0]===0&&game.bids[0]===3&&game.checked===1")
        assert '-1 枚' in pg.inner_text('#clock')
        capture('inspect')
        pg.locator('#bid').press('Home')
        assert pg.is_disabled('#less')
        reload()
        assert ev('game.bids[0]===0&&known[0]===0&&known[2]===null')
        click('#sign')
        assert ev('!day.trades[0].sold&&day.trades[0].buyer===-1')
        click('#next')
        click('#all')
        click('#confirm')
        assert ev('known.every(x=>x!==null)&&game.checked===15')
        click('#mode2')
        assert ev("game.bids.join()==='11,11,15,15'")
        click('#sign')
        assert ev('day.trades[0].back===8&&day.trades[0].escrow===1')
        widths()
        click('#settings')
        pg.fill('#seed','0')
        click('#start')
        assert pg.is_visible('#seed')
        click('#other')
        click('#start')
        click('#auto')
        click('#auto1')
        click('#run')
        assert ev('totals(log)')==checks['examples'][1]['results'][1]
        click('#settings')
        click('#demo')
        pg.select_option('#fee','3')
        pg.select_option('#cap','12')
        click('#start')
        click('#check')
        click('#auto')
        click('#auto3')
        click('#run')
        assert ev('totals(log)')==checks['examples'][0]['inspections'][2]
        click('#reset')
        click('#again')
        click('#auto')
        click('#auto2')
        click('#run')
        assert ev('totals(log)')==checks['examples'][0]['warranties'][2]
        for bad in ["'{bad'","JSON.stringify({...game,plan:[-1]})",
                    "JSON.stringify({...game,i:9})","JSON.stringify({...game,c:{...game.c,cap:3}})",
                    "JSON.stringify({...game,bids:[1,2,3,4]})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('game.c.seed===13&&!done&&log.length===0&&game.checked===0')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastTick===0')
        capture('mobile')
        for selector in ['#help','#compare','#ledger','#settings','#auto','#rates']:
            tap(selector)
            fits()
            tap('#close')
        tap('#ship2')
        tap('#check')
        assert pg.evaluate('known[2]===2&&game.bids[2]===15')
        tap('#less')
        tap('#more')
        tap('#sign')
        assert pg.evaluate('day.trades[2].sold&&day.trades[2].buyer===0')
        tap('#next')
        tap('#mode2')
        tap('#auto')
        tap('#run')
        fits()
        tap('#results')
        tap('#study')
        fits()
        tap('#close')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#auto')
        pg.click('#run')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('totals(log).sold===11')
        browser.close()
    assert not errors,errors
    print('PASS: build, model, desktop, touch, offline, hidden bids, repricing, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
