"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'links.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-links.test/play'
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
            violators=pg.evaluate("""[...document.querySelectorAll(
              'html,header,.board,#transport,article,aside,footer,dialog[open],.layout,table,#fund,#sheet'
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
        assert ev("c.seed===8&&game.step===2&&result.steps===8")
        pg.wait_for_function("lastTick>0")
        capture('poster')
        widths()
        click('#debt30')
        assert '首次少还 7 枚' in sheet()
        capture('route')
        widths()
        click('#dest')
        assert '第 2 轮' in sheet() and '候潮岛' in pg.inner_text('#title')
        click('#fall')
        click('#site3')
        assert '风暴损失超过' in sheet()
        click('#close')
        click('#next')
        assert ev('game.step===3')
        click('#prev')
        click('#t1')
        click('#play')
        pg.wait_for_function('game.step===2')
        click('#play')
        assert ev('timer===0')
        click('#end')
        assert ev('frame.stable&&result.loss===25&&result.failures===4')
        click('#journal')
        assert '清算费 24' in sheet()
        widths()
        click('#close')
        click('#all3')
        assert ev('result.loss===19&&result.failures===4')
        click('#all0')
        assert ev('result.loss===6&&result.failures===1')
        click('#undo')
        assert ev('result.loss===19')
        for _ in range(3):
            click('#minus3')
            click('#plus0')
        assert ev('result.loss===5&&result.failures===1&&result.spent===6')
        assert ev("document.getElementById('plus2').disabled")
        reload()
        assert ev("game.aid.join()==='3,0,0,3'&&frame.stable")
        capture('rescue')
        click('#reason')
        assert '储户多拿回 20 枚' in sheet()
        fits()
        click('#close')
        click('#search')
        assert '210' in pg.inner_text('#title') and '最优 2' in sheet()
        widths()
        capture('plans')
        click('#use6')
        assert ev("game.aid.join()==='4,0,0,2'")
        click('#undo')
        with pg.expect_download() as download:
            click('#card')
        blob=download.value.path().read_bytes()
        assert blob[:8]==bytes.fromhex('89504e470d0a1a0a') and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        with pg.expect_download() as download:
            click('#book')
        data=json.loads(download.value.path().read_text())
        assert data['loss']==5 and data['transfers'][-1][3]['amount']==7
        click('#mode')
        assert ev('c.net===1&&game.aid[0]===3')
        widths()
        click('#debt03')
        assert '应还 4 枚' in pg.inner_text('#title')
        click('#close')
        click('#reset')
        click('#study')
        click('#mode2')
        assert ev('result.loss===4&&c.fee===0&&c.net===0')
        click('#settings')
        pg.fill('#seed','12345')
        click('#new')
        assert '9999' in pg.inner_text('#warning')
        click('#three')
        assert ev('result.loss===23&&c.net===0')
        click('#mode')
        assert ev('result.loss===6&&result.failures===1')
        capture('split')
        click('#settings')
        click('#other')
        assert ev('result.loss===11&&result.failures===2')
        click('#mode')
        assert ev('result.loss===17&&result.failures===3')
        click('#settings')
        pg.fill('#seed','9999')
        pg.select_option('#fee','0')
        click('#new')
        assert ev('c.seed===9999&&c.fee===0')
        for invalid in ["'{bad'",'JSON.stringify({...game,aid:[-1,0,0,2]})',
                        'JSON.stringify({...game,step:53})','JSON.stringify({...game,seed:"<img>"})']:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('game.step===2&&c.seed===8&&result.spent===0')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastTick===0')
        capture('mobile')
        for selector in ['#help','#site2','#debt30','#study','#journal','#search','#settings']:
            tap(selector)
            fits()
            tap('#close')
        tap('#mode')
        tap('#search')
        tap('#use5')
        assert pg.evaluate('result.loss===4&&result.spent===5')
        tap('#undo')
        tap('#settings')
        tap('#sample')
        tap('#all0')
        assert pg.evaluate('result.loss===6')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#end')
        assert '无法存档' in pg.inner_text('#state')
        browser.close()
    assert not errors,errors
    print('PASS: build, audit, desktop, touch, offline, replay, accounting, search, routes, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
