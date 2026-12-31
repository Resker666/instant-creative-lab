"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'soundings.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://soundings.test/play'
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

        pg=tab(1312,878)
        assert ev('mode===3 && row.k===10 && row.ear===1 && row.rows[3].side===1')
        widths()
        capture('poster')
        click('area10')
        assert '阿橘' in pg.inner_text('#title')
        click('follow','undo','lamp3','follow')
        assert ev('game.own===0 && choices[0]===0 && row.k===9 && row.ear===1')
        click('undo','ledger')
        assert '99.9%' in sheet() and '45.3%' in sheet() and '84.15%' in sheet()
        capture('ledger')
        click('math')
        capture('math')
        click('back','edit','flip9')
        assert '65.69%' in sheet()
        capture('sandbox')
        click('toggle')
        assert '99.56%' in sheet()
        click('flip10','math','back','resetTest','close')
        assert ev('!choices.length && q.shared && row.k===10')
        click('case')
        capture('cases')
        click('lastNight')
        assert ev('choices.length===11 && row.k===10 && row.ear===1')
        click('next','next')
        assert ev('game.own===10 && game.scores.join()==="8,8,8,10"')
        capture('report')
        click('review','entry11','prev','later','close')
        img=download('poster').read_bytes()
        assert img.startswith(b'\x89PNG') and len(img)>12000
        if screens:
            (screens/'card.png').write_bytes(img)
        click('local','rule2')
        assert ev('game.own===10 && game.scores[2]===game.scores[3]')
        click('reset','next')
        capture('second')
        click('next')
        reload()
        assert ev('game.own===2 && choices.join()==="1,0"')
        data=json.loads(download('json').read_text())
        assert 'book' not in data and len(data['shown'])==len(data['game']['log'])==2
        assert 'y' not in data['game']['next'] and 'weather' not in data['game']['next']
        assert len(data['expansion'])==23
        click('lab')
        assert '80.4%' in sheet() and '78.83%' in sheet()
        capture('lab')
        assert '22.5%' in sheet() and '3.07%' in sheet()
        click('each','more','both')
        assert '已有 10 座塔时' in sheet()
        capture('scan')
        click('take12')
        assert ev('q.n===12 && q.shared && game.own===2')
        widths()
        click('p')
        capture('glint')
        click('set90','fDown','nDown','hUp')
        assert ev('q.f===35 && q.h===70 && q.g===90 && q.n===11')
        adjust('n',1)
        adjust('h',50)
        adjust('f',0)
        click('local','ledger','math','back','close','lab','adopt','rule1')
        assert ev('row.rows[1].tie && !q.shared && q.h===50 && q.n===1')
        click('reset','glint','set80')
        assert ev('row.rows[3].side===0 && row.rows[3].p>.68')
        click('fresh')
        assert ev('!isSample(book) && !choices.length')
        click('exam','task0')
        adjust('f',25)
        assert ev('!done[0]')
        click('fUp','exam','task1')
        adjust('n',9)
        assert ev('done[0] && !done[1]')
        click('nUp','exam','task2')
        assert ev('done[1] && !done[2]')
        click(*(['next']*10),'boat1','fast')
        assert ev('game.own===11 && done.every(Boolean)')
        click('leave')
        reload()
        assert ev('task===-1 && done.every(Boolean)')
        ev("""localStorage.setItem(key,JSON.stringify({q:cfg(13),book,mode,choices,task,done}))""")
        reload()
        assert ev('q.n===10 && mode===3 && !choices.length')
        ev("localStorage.setItem(key,'not JSON')")
        reload()
        assert ev('isSample(book)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('last===0')
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['case','exam','lab','help','p','scan','area10','ledger','log']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        for name in ['nUp','nUp','ledger','edit','flip11','math','back','close','next','fast','next']:
            pg.tap('#'+name)
            fits()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('game.own===10')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'soundings.html').as_uri())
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
    print('PASS: offline HTML, 11232 settings, shared fog, posteriors, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
