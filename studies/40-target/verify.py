"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'target.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://target.test/play'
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
              'html,header,.deck,.ribbon,#ships,.bulletin,#goal:not([hidden]),article,aside,footer,dialog[open],#sliders,#lamps,.lower,table,#timeline,.commands,.switch,.strip,.dial,#buttons,#areas,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.className,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)
            assert pg.evaluate("""() => {
                const box = document.getElementById('sea').getBoundingClientRect()
                const targets = [...document.querySelectorAll('#areas button')]
                return targets.every((btn,i)=>{
                    const rect = btn.getBoundingClientRect()
                    const span = box.width * leftSpan(document.querySelector("#sea").width) / document.querySelector("#sea").width
                    const x = box.x + (i===targets.length-1 ? (span+box.width)/2 : span*(i+.5)/(targets.length-1))
                    return Math.abs(rect.x + rect.width/2 - x) < 1 && rect.height >= box.height-1
                })
            }""")

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,599,600,601,670,799,820,821,822,860,920,1000,1001,1060,1120,1250,1550]:
                pg.set_viewport_size(dict(width=w,height=800))
                fits()
            pg.set_viewport_size(old)

        def capture(name):
            if screens:
                old=pg.viewport_size
                # Show the entire scrollable sheet in the illustrated report.
                if pg.locator('dialog[open]').count():
                    height=pg.locator('dialog').evaluate('el=>el.scrollHeight')
                    pg.set_viewport_size(dict(width=old['width'],height=max(old['height'],int((height+20)/.90))))
                    assert pg.locator('dialog').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
                pg.mouse.move(0,0)
                pg.screenshot(path=screens/(name+'.png'),full_page=True)
                pg.set_viewport_size(old)

        def reload():
            pg.reload()
            pg.wait_for_function("document.body.dataset.ready==='yes'")

        def ev(expr):
            return pg.evaluate(expr)

        def sheet():
            return pg.inner_text('#sheet')

        def click(*ids):
            for name in ids:
                pg.click('#'+name)
                fits()

        def adjust(name,n):
            pg.eval_on_selector('#'+name,"(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))}",n)

        def download(name):
            with pg.expect_download() as info:
                click(name)
            return info.value.path()

        pg=tab(1312,900)
        assert ev('limit===1000 && mode===3 && orders.length===11 && game.own.score===900')
        assert ev('row.opts[2].take && !row.opts[3].take')
        widths()
        capture('poster')
        click('ledger')
        assert '54.7%' in sheet() and '970.91' in sheet() and '995' in sheet()
        capture('ledger')
        click('paths','tab0','tab1','back','test')
        adjust('goalTry',995)
        assert '75.91%' in sheet()
        click('westDown')
        assert '69.79%' in sheet()
        capture('sandbox')
        click('leftUp','leftUp','ticketsDown','tab0','tab1','leftDown','back','close')
        assert ev('limit===1000 && orders.length===11')
        click('level995')
        assert ev('row.opts[3].take && game.own.score===900')
        capture('lower')
        click('up')
        assert ev('limit===996 && !row.opts[3].take')
        click('next')
        assert ev('game.own.score===1000 && game.runs[2].score===995 && !game.next')
        click('undo','listen')
        assert ev('pending && game.own.score===895 && row.call===1')
        reload()
        assert ev('pending && game.own.score===895 && row.call===1')
        assert pg.is_disabled('#listen')
        click('boat1','level1000')
        assert ev('game.own.score===995 && game.runs[3].score===1000')
        click('undo','undo','cases','two')
        assert ev('row.a.k===9 && !row.opts[2].take && row.opts[3].take')
        capture('reverse')
        click('next','next','next')
        assert '995' in sheet()
        click('review','read11','prev','later','close','lab')
        assert '44.48%' in sheet() and '62.72%' in sheet()
        capture('lab')
        click('trend')
        assert '18.247' in sheet()
        capture('curve')
        click('zoom','zoom','pair')
        assert '19.43%' in sheet() and '1.18%' in sheet()
        capture('paired')
        click('point1000','mean','point985','adopt')
        assert ev('limit===985 && game.own.score===995')
        click('cases','three','fast','next')
        assert ev('game.own.score===1090 && game.runs[2].score===1085')
        capture('report')
        click('close')
        file=download('poster')
        data=file.read_bytes()
        assert data[:4]==bytes.fromhex('89504e47') and int.from_bytes(data[16:20],'big')==1080
        if screens:
            (screens/'card.png').write_bytes(data)
        click('reset','restart','fresh','next')
        if ev('pending'):
            click('next')
        data=json.loads(download('json').read_text())
        assert len(data['orders'])==len(data['game']['log'])==1
        assert not {'book','secret','shown'} & data.keys()
        assert not {'actual','y','copied','rows'} & data['game']['next'].keys()
        assert data['game']['next']['call'] is None
        saved=ev('[book,game]')
        reload()
        assert saved==ev('[book,game]')
        click('restart','listen','boat0','listen','boat1','listen','boat0')
        assert pg.is_disabled('#listen')
        adjust('limit',0)
        assert pg.is_disabled('#down')
        adjust('limit',1200)
        assert pg.is_disabled('#up')
        click('rule2','restart','fast')
        assert ev('game.own.score===game.runs[2].score')
        click('reset','area10','follow','undo','lamp0','follow','undo','exam','take0','level995')
        assert ev('done[0]')
        click('exam','take1','listen','boat1')
        assert ev('done[1] && !done[2]')
        click('exam','take2','fast')
        assert ev('game.own.score===1090 && done.every(Boolean)')
        click('leave')
        reload()
        assert ev('task===-1 && done.every(Boolean)')
        ev("localStorage.setItem(key,JSON.stringify({limit,mode,book,orders:[[2,1]],task,done,pending}))")
        reload()
        assert ev('mode===3 && orders.length===11 && limit===1000')
        ev("localStorage.setItem(key,'not JSON')")
        reload()
        assert ev('same(book,example)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('last===0')
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['cases','exam','lab','help','sandbox','curve','duel','area10','ledger','log']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        for name in ['level995','next','boat1','next','review','read11','paths','tab0','back','test','tab1','close','restart','fast']:
            pg.tap('#'+name)
            fits()
        widths()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('game.own.score===1000')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'target.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('rule3','fast')
        assert ev('game.own.score===1000')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, target probabilities, paired outcomes, budgets, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
