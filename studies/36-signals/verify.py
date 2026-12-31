"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'signals.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://signals.test/play'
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
                    const x = box.x + box.width * (i+.5) / targets.length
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

        pg=tab(1312,873)
        assert ev('game.next && q.m===3 && q.c===7 && row.rows[0].units.join()==="8,2"')
        widths()
        capture('poster')
        click('area3')
        assert '转报 A' in sheet()
        click('follow','undo','lamp1','follow')
        assert ev('game.own===1 && choices[0]===1')
        click('deck3','rule3')
        assert ev('game.own===1 && game.scores[3]===0 && q.c===0 && q.m===10')
        click('restart','case')
        assert '99.38%' in sheet()
        capture('cases')
        click('independent')
        assert ev('row.rows[3].side===0 && row.v.join("")==="0110000000"')
        capture('ten')
        click('case','copied')
        assert ev('row.rows[3].side===1 && row.v.join("")==="0110000000"')
        click('ledger','use0','deck0')
        assert ev('row.rows[0].side===1 && q.c===0')
        click('cUp')
        assert ev('row.rows[0].tie && row.rows[0].side===0')
        click('cUp')
        assert ev('row.rows[0].units.join()==="3,2"')
        click('help','trap')
        capture('trap')
        click('jump')
        assert ev('row.merged && mode===2 && choices.length===6 && row.rows[2].tie')
        capture('seventh')
        click('ledger')
        assert '被误合并' in sheet()
        capture('source')
        click('prev','later','close','kUp')
        assert ev('!row.merged && row.rows[2].side===1 && q.k===5')
        click('next')
        reload()
        assert ev('q.k===5 && choices.length===7 && game.log[6].chosen===1')
        data=json.loads(download('json').read_text())
        assert 'book' not in data and len(data['shown'])==7 and len(data['game']['log'])==7
        assert 'y' not in data['game']['next']
        click('log','entry6','history','scores','close')
        click('reset','lab')
        assert '78.4%' in sheet() and '70.03%' in sheet() and '14.7%' in sheet() and '6.3%' in sheet()
        capture('lab')
        click('curve')
        capture('scan')
        click('opt3')
        assert '94.98%' in sheet() and '7.41%' in sheet()
        click('take4')
        assert ev('q.m===10 && q.c===0 && mode===2 && q.k===4')
        click('p','p80','mDown','cUp')
        assert ev('q.p===80 && q.m===9 && q.c===1')
        adjust('c',0)
        adjust('m',3)
        adjust('c',7)
        adjust('m',5)
        assert ev('q.m===5 && q.c===5')
        click('reset','rule3','fast','next')
        assert ev('game.own===10 && game.scores.join()==="7,7,9,10"')
        capture('report')
        click('close')
        img=download('poster').read_bytes()
        assert img.startswith(b'\x89PNG') and len(img)>12000
        if screens:
            (screens/'card.png').write_bytes(img)
        click('deck3','rule1')
        assert ev('game.own===10')
        click('fresh')
        assert ev('!isSample(book) && !choices.length')
        click('exam','task0','cUp')
        assert ev('!done[0]')
        click('cUp','exam','task1')
        assert ev('done[0] && !done[1]')
        click('kUp','exam','task2')
        assert ev('done[1] && !done[2] && mode===3')
        click(*(['next']*7),'boat0','fast')
        assert ev('game.own===11 && done.every(Boolean)')
        click('leave')
        reload()
        assert ev('task===-1 && done.every(Boolean)')
        ev("""localStorage.setItem(key,JSON.stringify({q:cfg(3,9),book,mode,choices,task,done}))""")
        reload()
        assert ev('q.c===7 && mode===0 && !choices.length')
        ev("localStorage.setItem(key,'not JSON')")
        reload()
        assert ev('isSample(book)')
        pg.close()

        pg=tab(390,844,True)
        assert ev('last===0')
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['case','exam','lab','help','p','scan','area9','ledger','log']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#case')
        pg.tap('#trap')
        pg.tap('#jump')
        pg.tap('#kUp')
        pg.tap('#next')
        assert ev('choices[6]===1')
        pg.tap('#fast')
        pg.tap('#next')
        fits()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('game.own===7')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'signals.html').as_uri())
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
        assert ev('game.own===10')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, 1008 settings, relays, histories, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
