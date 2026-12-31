"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'forecast.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-forecast.test/play'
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
              'html,header,.board,#lanes,article,aside,footer,dialog[open],.layout,table,#routes,.controls,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.className,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,590,620,621,660,701,768,850,851,920,1020,1021,1120,1250,1550]:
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


        examples=checks['examples']
        assert ev('game.seed===31 && !closed && spec.east===4')
        assert '东闸快 8 分钟' in pg.inner_text('#reports')
        assert 'accepts' not in ev('localStorage.getItem(key)')
        assert pg.is_disabled('#poster')
        capture('poster')
        widths()
        click('#advise')
        assert '88.6%' in sheet() and '99.6%' in sheet() and '+13.5' in sheet()
        capture('risk')
        widths()
        click('#vary')
        assert '−54' in sheet()
        fits()
        capture('rates')
        click('#backTest')
        click('#limit')
        assert '288' in sheet() and '+16' in sheet()
        pg.focus('#trial')
        pg.keyboard.press('ArrowRight')
        assert '快慢反转' in sheet() and '+12' in sheet()
        capture('chart')
        click('#everyone')
        assert '空闸' in sheet()
        click('#risk')
        click('#adopt')
        assert ev('game.mode===2 && selected()===6 && log.length===0')
        pg.focus('#target')
        pg.keyboard.press('ArrowLeft')
        reload()
        assert ev('game.mode===2 && selected()===5')
        click('#m0')
        click('#send')
        assert ev('closed.gain===0 && !closed.moved')
        click('#reset')
        click('#cancel')
        assert ev('log.length')==1
        click('#reset')
        click('#confirm')
        click('#send')
        assert ev('closed')==examples[0]['publicFirst']
        assert '原在东闸的 4 艘各多花 12 分钟' in pg.inner_text('#desk')
        pg.wait_for_timeout(1250)
        capture('reveal')
        widths()
        click('#replay')
        assert '原计划' in pg.inner_text('#lanes')
        click('#replay')
        assert ev('frame.lit.length')==6
        reload()
        assert ev('closed')==examples[0]['publicFirst']
        click('#crew')
        assert '10 艘' in sheet() and '−48' in sheet()
        capture('crew')
        click('#compareOne')
        assert '+16' in sheet()
        capture('compare')
        click('#loopOne')
        for e in [10,1,10]:
            click('#broadcast')
            assert ev('sum(loopFrame.plan)')==e
        assert '每 2 次重复' in sheet()
        pg.wait_for_timeout(950)
        capture('loop')
        widths()
        click('#rewind')
        assert ev('sum(loopFrame.plan)')==4
        click('#close')
        click('#next')
        assert ev('!closed && k===1')
        click('#ledger')
        with pg.expect_download() as download:
            click('#json')
        report=json.loads(download.value.path().read_text())
        assert len(report['rows'])==1 and report['rows'][0]['expected']==-54
        assert 'accepts' not in str(report)
        click('#log0')
        click('#one')
        click('#all')
        click('#again')
        click('#auto')
        click('#run1')
        assert ev('totals(log)')==examples[0]['controls'][1]
        assert ev('controls()')==examples[0]['controls']
        assert pg.is_disabled('#auto')
        capture('ledger')
        widths()
        with pg.expect_download() as download:
            click('#json')
        report=json.loads(download.value.path().read_text())
        assert len(report['rows'])==6 and report['controls']==examples[0]['controls']
        assert report['total']==examples[0]['controls'][1]
        with pg.expect_download() as download:
            click('#picture')
        blob=download.value.path().read_bytes()
        assert blob.startswith(bytes.fromhex('89504e470d0a1a0a')) and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#close')
        reload()
        assert ev('done && closed && k===5')
        click('#next')
        click('#again')
        pg.fill('#seed','0')
        click('#start')
        assert '请输入' in sheet()
        click('#other')
        click('#start')
        click('#send')
        assert ev('closed')==examples[1]['publicFirst']
        pg.wait_for_timeout(1250)
        capture('benefit')
        click('#loop')
        click('#broadcast')
        click('#broadcast')
        assert '船位稳定' in sheet() and pg.is_disabled('#broadcast')
        click('#close')
        click('#settings')
        click('#first')
        click('#start')
        click('#advise')
        click('#adopt')
        capture('guided')
        click('#send')
        assert ev('closed')==examples[0]['guidedFirst']
        click('#auto')
        click('#run2')
        assert ev('totals(log)')==examples[0]['controls'][2]
        click('#close')
        for q in (0,100):
            click('#settings')
            pg.select_option('#rate',str(q))
            click('#start')
            click('#send')
            assert ev('closed.moved')==(8 if q else 0)
            click('#lab')
            fits()
            click('#close')
            click('#auto')
            click('#run0')
            assert ev('log.slice(1).every(r=>r.gain===0)')
            click('#close')
        for bad in ["'bad'","JSON.stringify({...game,seed:0})","JSON.stringify({...game,rate:95})",
                    "JSON.stringify({...game,revealed:true,log:[]})","JSON.stringify({...game,revealed:false,log:Array(6).fill({mode:2,target:5})})",
                    "JSON.stringify({...game,log:[{mode:1,target:3}]})",
                    "JSON.stringify({...game,target:13})","JSON.stringify({...game,mode:3})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('game.seed===31 && !closed && k===0 && game.mode===1 && game.rate===75')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastFrame===0 && $("art").width===450')
        capture('mobile')
        for selector in ['#help','#ledger','#lab','#settings','#auto','#advise']:
            tap(selector)
            fits()
            tap('#close')
        tap('#m2')
        fits()
        tap('#send')
        assert pg.evaluate('closed.gain===16')
        for selector in ['#crew','#compare','#loop']:
            tap(selector)
            fits()
            tap('#close')
        tap('#next')
        tap('#auto')
        tap('#run1')
        assert pg.evaluate('done && closed && log[0].gain===16')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#auto')
        pg.click('#run2')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('totals(log)')==examples[0]['controls'][2]
        browser.close()
    assert not errors,errors
    print('PASS: build, audit, offline, desktop, touch, forecasts, replay, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
