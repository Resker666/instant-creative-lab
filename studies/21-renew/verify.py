"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'renew.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-renew.test/play'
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
              'html,header,.board,#isles,article,aside,footer,dialog[open],.layout,table,#trend,.buttons,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.id,n.clientWidth,n.scrollWidth])""")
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

        assert ev("d.flat===8&&d.active===11&&d.next===9&&d.left===4")
        pg.wait_for_function("lastTick>0")
        capture('poster')
        widths()
        pg.click('#art',position={'x':735,'y':124})
        assert '北辰' in pg.inner_text('#title')
        click('#close')
        click('#person2')
        assert '5%' in sheet() and '9 枚' in sheet()
        click('#back')
        assert '8 枚' in sheet() and '9 枚' in sheet()
        widths()
        click('#close')
        click('#give2')
        assert ev('d.n===4&&d.next===8&&game.aid===4&&d.left===3')
        assert not errors,errors
        reload()
        assert ev('d.n===4&&game.aid===4')
        click('#undo')
        assert ev('d.n===3&&game.aid===0&&d.left===4')
        for quote in [9,11,12]:
            click('#sign')
            assert ev('d.flat')==quote
        assert ev('d.n===0&&log.length===3&&!done')
        widths()
        click('#give0')
        assert ev('d.active===1&&d.next===6&&d.left===0')
        assert pg.is_disabled('#give1')
        capture('rescue')
        click('#price')
        assert '券抵 4' in sheet() and '6 枚' in sheet(),sheet()
        click('#close')
        click('#sign')
        assert ev('d.flat===6&&d.active===15')
        click('#fast')
        assert ev('totals(log)')==checks['late']
        with pg.expect_download() as download:
            click('#poster')
        blob=download.value.path().read_bytes()
        assert blob[:8]==bytes.fromhex('89504e470d0a1a0a') and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#journal')
        widths()
        with pg.expect_download() as download:
            click('#export')
        report=json.loads(download.value.path().read_text())
        assert report['totals']==checks['late'] and report['history']==ev('log')
        assert [r['totals'] for r in report['controls'][1:]]==checks['examples'][0]['results']
        click('#season3')
        click('#rewind')
        assert ev('!done&&d.t===4&&log.length===3')
        click('#sign')
        assert ev('done&&totals(log).closed===4&&totals(log).cover===6')
        click('#at5')
        click('#last')
        assert '无人投保' in sheet()
        click('#close')
        click('#undo')
        assert ev('!done&&d.t===4&&d.left===4')
        click('#solve')
        assert '14 / 24' in sheet()
        click('#scope')
        assert '21 / 24' in sheet()
        click('#scope')
        click('#copy')
        assert ev('game.aid===1&&d.t===4')
        click('#reset')
        click('#again')
        for k in range(4):
            click('#give2')
            click('#sign')
        assert ev('d.left===0&&d.t===5')
        click('#fast')
        assert ev('totals(log)')==checks['examples'][0]['results'][5]
        click('#results')
        assert '锁定首价' in sheet()
        widths()
        capture('compare')
        click('#case3')
        assert '6/9/3/12' in sheet()
        click('#return')
        click('#openBest')
        assert '21 / 24' in sheet()
        widths()
        click('#target')
        assert '未保风险 6 枚' in sheet()
        click('#close')
        click('#settings')
        widths()
        pg.fill('#budget','13')
        click('#start')
        assert pg.is_visible('#budget')
        pg.fill('#budget','4')
        click('#later')
        click('#start')
        assert ev('game.c.seed===24&&d.flat===9')
        click('#solve')
        assert '17 / 24' in sheet()
        capture('strategy')
        click('#copy')
        assert ev('!game.aid')
        click('#sign')
        click('#solve')
        click('#copy')
        assert ev("game.aid===2&&d.spent===1")
        click('#settings')
        pg.fill('#seed','9999')
        assert pg.is_disabled('#start')
        click('#load')
        click('#start')
        assert ev('game.c.seed===9999')
        click('#settings')
        click('#goal')
        click('#start')
        click('#solve')
        assert '14 / 24' in sheet() and '28 枚' in sheet()
        click('#target')
        assert '13 / 24' in sheet() and '26 枚' in sheet()
        click('#close')
        click('#settings')
        click('#first')
        pg.fill('#cap2','8')
        pg.fill('#budget','0')
        click('#start')
        click('#fast')
        reload()
        assert ev('done&&game.c.seed===0&&game.c.budget===0&&totals(log).cover===24')
        for bad in ["'{bad'","JSON.stringify({...game,plan:[-1]})",
                    "JSON.stringify({...game,aid:7})","JSON.stringify({...game,c:{...game.c,risk:[4]}})",
                    "JSON.stringify({...game,c:{...game.c,seed:1}})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('game.c.seed===1&&!done&&log.length===0&&d.n===3')
        pg.close()

        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastTick===0')
        capture('mobile')
        for selector in ['#help','#person2','#compare','#journal','#settings','#solve']:
            tap(selector)
            fits()
            tap('#close')
        tap('#give2')
        tap('#fast')
        assert pg.evaluate('log[0].n===4&&log[1].n===3&&totals(log).cover===10')
        tap('#at0')
        tap('#rewind')
        tap('#fast')
        assert pg.evaluate('totals(log)')==checks['examples'][0]['results'][0]
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#fast')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('totals(log).cover===6')
        browser.close()
    assert not errors,errors
    print('PASS: build, audit, desktop, touch, offline, renewal, replay, both objectives, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
