"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'strait.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-strait.test/play'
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
              'html,header,.board,#fleet,article,aside,footer,dialog[open],.layout,table,#policy,.controls,#sheet'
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

        assert ev("game.seed===266 && k===2 && state.d===-2 && state.flags===2")
        assert '84.5%' in pg.inner_text('#evidence')
        assert pg.is_disabled('#poster')
        pg.wait_for_function('lastFrame>0')
        capture('poster')
        widths()
        click('#why')
        assert all(v in sheet() for v in ['84.5%','70.0%','36.2%'])
        widths()
        capture('why')
        click('#history')
        assert not pg.is_visible('#json')
        assert '实际报告' not in sheet()
        click('#row1')
        assert '实际报告' not in sheet()
        click('#close')
        click('#boat7')
        assert '等候' in sheet()
        click('#close')
        click('#go')
        pg.wait_for_function('startTime===null')
        assert ev('state.d===-2 && k===3')
        click('#boat2')
        assert '无法推断' in sheet() and '实际报告' not in sheet()
        click('#close')
        for _ in range(4):
            click('#go')
        assert ev('state.d===-2 && k===7 && !done')
        reload()
        assert '84.5%' in pg.inner_text('#evidence') and '7 艘船' in pg.inner_text('#evidence')
        capture('cascade')
        click('#auto')
        click('#run0')
        assert ev('score')==checks['examples'][0]['results'][0]
        assert pg.is_disabled('#auto')
        capture('reveal')
        widths()
        click('#reports')
        assert '安全航道在东' in sheet() and pg.locator('#sheet tbody tr').count()==9
        capture('ledger')
        widths()
        click('#row2')
        assert '实际报告指东' in sheet()
        click('#history')
        click('#compare2')
        widths()
        capture('compare')
        click('#edit')
        assert '36 种方向排列' in sheet()
        click('#move')
        assert '8 艘走对' in sheet()
        widths()
        capture('order')
        click('#low')
        assert '新航向 · 0 艘走对' in sheet()
        click('#high')
        assert '新航向 · 9 艘走对' in sheet()
        click('#original')
        click('#r0')
        click('#r8')
        assert '新航向 · 8 艘走对' in sheet()
        click('#flip')
        click('#r1')
        assert '新航向 · 9 艘走对' in sheet()
        click('#close')
        assert ev('score.correct===0 && voyage.reports[0]===-1')
        click('#lab')
        assert all(x in sheet() for x in ['0.81%','9.00%','7.12','6.96','13.5%','41.0%'])
        pg.set_viewport_size(dict(width=1312,height=1100))
        capture('lab')
        pg.set_viewport_size(dict(width=1312,height=844))
        widths()
        for result in checks['rates']:
            click('#p'+str(result['rate']))
            assert f"{result['outcomes'][0]['correct']:.2f}" in sheet()
        click('#close')
        click('#reset')
        click('#confirm')
        click('#solo')
        pg.wait_for_function('startTime===null')
        assert ev('state.flags===1 && state.d===-1 && k===3')
        assert pg.is_disabled('#solo')
        capture('solo')
        click('#go')
        assert ev('state.d===0')
        reload()
        assert ev('state.d===0 && k===4 && game.plan[2]===1')
        click('#auto')
        click('#run1')
        assert ev('score')==checks['examples'][0]['results'][1]
        assert ev('state.flags===0')
        reload()
        assert ev('done && score.correct===7')
        with pg.expect_download() as download:
            click('#poster')
        blob=download.value.path().read_bytes()
        assert blob.startswith(bytes.fromhex('89504e470d0a1a0a')) and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#compare')
        with pg.expect_download() as download:
            click('#saveJson')
        report=json.loads(download.value.path().read_text())
        assert report['score']==ev('score') and report['log']==ev('state.log')
        assert report['comparisons']==checks['examples'][0]['results']
        click('#close')
        click('#again')
        pg.fill('#seed','10000')
        click('#start')
        assert '请输入' in sheet()
        click('#other')
        click('#start')
        click('#auto')
        click('#run1')
        assert ev('score')==checks['examples'][1]['results'][1]
        click('#settings')
        click('#demo')
        pg.select_option('#rate','90')
        click('#start')
        assert ev('game.seed===266 && game.rate===90 && k===2')
        assert ev("pct(eastChance(4,90))==='＞99.9%' && pct(eastChance(-4,90))==='＜0.1%'")
        for invalid in ["'broken'","JSON.stringify({...game,plan:[0,1]})",
                        "JSON.stringify({...game,rate:100})","JSON.stringify({...game,seed:0})",
                        "JSON.stringify({...game,plan:[0,0,1,1,1]})"]:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('game.rate===70 && game.seed===266 && k===2 && state.flags===2')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastFrame===0')
        capture('mobile')
        for selector in ['#help','#ledger','#lab','#settings','#auto','#why']:
            tap(selector)
            fits()
            tap('#close')
        tap('#solo')
        assert pg.evaluate('state.d===-1 && startTime===null')
        tap('#auto')
        tap('#run0')
        assert pg.evaluate('score.correct===7 && state.flags===1')
        tap('#remix')
        tap('#r0')
        tap('#r8')
        fits()
        tap('#compare2')
        fits()
        tap('#close')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#auto')
        pg.click('#run0')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('score.correct===0')
        browser.close()
    assert not errors,errors
    print('PASS: build, audit, offline, desktop, touch, information, flags, order, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
