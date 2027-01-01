"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'journal.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    population=json.loads((HERE/'population.json').read_text(encoding='utf-8'))
    assert population==json.loads(subprocess.check_output(['node','census.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://journal.test/play'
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
        assert ev('mode===3 && row.k===10 && row.ear===1 && row.rows[3].side===0')
        widths()
        click('area10')
        assert '阿橘' in pg.inner_text('#title')
        click('follow','undo','lamp3','follow')
        assert ev('game.own===0 && choices[0]===0 && row.k===10 && row.rows[3].side===1')
        assert '96.87%' in pg.inner_text('#belief')
        capture('poster')
        reload()
        click('night0')
        assert '3062.7' in sheet() and '96.87%' in sheet()
        capture('ledger')
        click('later','use2')
        assert ev('mode===2 && choices.length===1')
        click('rule3','case')
        capture('cases')
        click('trial0')
        assert ev('prior===0 && row.rows[3].side===0')
        click('up')
        assert ev('prior===.01 && row.rows[3].side===1')
        click('up','up','models','tab0')
        assert '无影响' in sheet()
        click('tab1','proof','prev','review','read0','close','ear','useSlow','fast')
        assert ev('strength===10 && game.own===9 && !game.next')
        click('rapid','next')
        assert ev('strength===1 && game.scores[3]===10 && game.own===9')
        click('compare')
        assert '92.3826%' in sheet()
        capture('lab')
        click('means')
        assert '9.449' in sheet() and '9.543' in sheet()
        capture('results')
        click('tab0','cross')
        assert '0.0799%' in sheet()
        click('test12','adopt')
        assert ev('prior===100 && game.state.w===1 && game.own===9')
        adjust('prior',3)
        click('case','echo','next')
        assert ev('game.own===1 && choices[1]===1')
        click('case','odd','next')
        assert ev('game.own===0 && choices[1]===1')
        click('case','near','next','scan')
        assert '22.54%' in sheet() and '55.77%' in sheet()
        capture('curve')
        click('close')
        file=download('poster')
        data=file.read_bytes()
        assert data[:4]==bytes.fromhex('89504e47') and int.from_bytes(data[16:20],'big')==1080
        if screens:
            (screens/'card.png').write_bytes(data)
        click('fresh','next','next')
        data=json.loads(download('json').read_text())
        assert len(data['choices'])==len(data['game']['log'])==2 and data['environment'] is None
        assert not {'book','secret','shown'} & data.keys()
        assert not {'j','y','after','prob'} & data['game']['next'].keys()
        saved=ev('[book,secret,game]')
        reload()
        assert saved==ev('[book,secret,game]')
        click('restart','fast')
        assert ev('game.log.length===12 && game.scores[mode]===game.own')
        assert json.loads(download('json').read_text())['environment']==ev('decks[secret]')
        click('reset','exam','take0','up')
        assert ev('prior===.01 && !done[0]')
        click('up')
        assert ev('done[0] && !done[1]')
        click('exam','take1',*(['next']*7))
        assert ev('!done[1]')
        click('next')
        assert ev('done[1] && !done[2]')
        click('again','leave','exam','take2','boat0','fast')
        assert ev('game.own===10 && done.every(Boolean)')
        click('leave')
        reload()
        assert ev('task===-1 && done.every(Boolean)')
        ev("localStorage.setItem(key,JSON.stringify({prior:77,book,secret,strength,mode,choices,task,done}))")
        reload()
        assert ev('prior===1 && mode===3 && !choices.length')
        ev("localStorage.setItem(key,'not JSON')")
        reload()
        assert ev('same(book,example)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('last===0')
        pg.tap('#next')
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['case','exam','lab','help','models','scan','area10','ledger','log','ear']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        for name in ['lab','means','tab0','cross','close','undo','next','fast','next','curve','read11','close']:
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
            pg.goto((HERE/'journal.html').as_uri())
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
    print('PASS: offline HTML, 13 priors, exact census, Bayesian updates, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
