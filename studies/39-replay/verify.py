"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'replay.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://replay.test/play'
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
        assert ev('mode===3 && row.a.k===0 && row.a.ear===1 && row.side===1')
        widths()
        capture('poster')
        click('ledger')
        assert '7.65' in sheet() and '4.61' in sheet() and '39.07%' in sheet()
        capture('ledger')
        click('test')
        adjust('echo',100)
        assert '净增 -5 分' in sheet() and '74.07%' in sheet()
        adjust('echo',30)
        adjust('west',10)
        assert '16.21' in sheet()
        capture('sandbox')
        click('back','curveHere')
        capture('curve')
        click('more','params','ticketsUp')
        assert '建议复听' in sheet()
        click('apply')
        assert ev('q.tickets===4 && !orders.length')
        click('reset','area10')
        assert '阿橘' in pg.inner_text('#title')
        click('follow','undo','lamp3','follow')
        assert ev('game.own.score===100 && row.a.k===10 && row.side===1')
        click('next')
        assert ev('pending && row.call===0 && row.side===0 && game.own.score===95')
        assert pg.is_disabled('#listen')
        capture('paid')
        click('ledger')
        assert '回声的概率是 0%' in sheet()
        click('close')
        reload()
        assert ev('pending && row.call===0 && row.side===0 && game.own.score===95')
        click('boat0','undo')
        assert ev('pending && game.own.uses===1 && orders.length===1')
        click('undo')
        assert ev('!pending && game.own.uses===0 && orders.length===1')
        click('listen','next','fast')
        assert ev('game.own.found===12 && game.own.score===1185 && !game.next')
        click('next')
        capture('report')
        click('review','read0','later','close','duel')
        assert '40.27%' in sheet() and '57.43%' in sheet()
        assert '109.87' in sheet() and '27.78' in sheet()
        capture('duel')
        click('tab2','dist','tab1','mean')
        assert '993.1' in sheet() and '964.71' in sheet()
        capture('lab')
        click('close')
        file=download('poster')
        data=file.read_bytes()
        assert data[:4]==bytes.fromhex('89504e47') and int.from_bytes(data[16:20],'big')==1080
        if screens:
            (screens/'card.png').write_bytes(data)
        click('cases','jump')
        assert ev('row.b===1 && row.shadow===0 && row.a.k===0')
        capture('last')
        click('listen','next','cases','against','fast')
        assert ev('game.own.found===9 && game.runs[0].found===11')
        click('settings')
        adjust('tickets',0)
        click('apply')
        assert pg.is_disabled('#listen')
        click('fast','reset','fresh','next')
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
        click('restart','fast')
        assert ev('game.log.length===12 && game.own.score===game.runs[3].score')
        click('reset','exam','take0','adjust','ticketsUp','apply')
        assert ev('done[0] && q.tickets===4')
        click('exam','take1','fast')
        assert ev('done[1] && !done[2]')
        click('exam','take2')
        assert pg.is_disabled('#undo')
        click('rule0','fast')
        assert ev('game.own.found===11 && done.every(Boolean)')
        click('leave')
        reload()
        assert ev('task===-1 && done.every(Boolean)')
        ev("localStorage.setItem(key,JSON.stringify({q,mode,book,orders:[[2,1]],task,done,pending}))")
        reload()
        assert ev('mode===3 && !orders.length')
        ev("localStorage.setItem(key,'not JSON')")
        reload()
        assert ev('same(book,example)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('last===0')
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['cases','exam','lab','help','settings','curve','duel','area10','ledger','log']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        for name in ['ledger','test','countUp','tab0','back','close','next','listen','boat0','fast','next','review','read11','close']:
            pg.tap('#'+name)
            fits()
        widths()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('game.own.found===12')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'replay.html').as_uri())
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
        assert ev('game.own.found===12')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, purchase decisions, paired outcomes, budgets, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
