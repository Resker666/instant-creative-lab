"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'records.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '.sea{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://paired-ledgers.test/play'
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
              'html,header,.board,#twin,#controls,#goal:not([hidden]),article,aside,footer,dialog[open],.layout,table,#stats,#dials,.dial,#strip,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.className,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,590,620,621,660,701,768,850,851,890,891,920,1020,1021,1060,1061,1120,1250,1550]:
                pg.set_viewport_size(dict(width=w,height=800))
                fits()
            pg.set_viewport_size(old)

        def capture(name):
            if screens:
                old=pg.viewport_size
                # Show the entire scrollable sheet in the illustrated report.
                if pg.locator('dialog[open]').count():
                    height=pg.locator('dialog').evaluate('el=>el.scrollHeight')
                    pg.set_viewport_size(dict(width=old['width'],height=max(old['height'],int((height+12)/.91))))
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

        pg=tab(1312,840)
        assert ev('tick===2 && actual.marked.totals.checks===11 && actual.clean.totals.checks===4')
        assert ev('actual.marked.log[2].penalty && actual.clean.log[2].i===1')
        capture('poster')
        widths()
        click('rolls')
        assert '72' in sheet() and '07 / 20' in sheet()
        capture('rolls')
        widths()
        click('minus','plus','edit')
        widths()
        adjust('slip1',20)
        click('change','close')
        assert ev('manual && book[2][1]===20 && !actual.marked.log[2].penalty')
        adjust('fix',4)
        assert ev('actual.marked.totals.checks===6')
        reload()
        assert ev('manual && book[2][1]===20 && p.fix===4 && tick===2')
        click('reset','prev','next','t11','play')
        pg.wait_for_function('tick>=1 && tick<11')
        click('play')
        assert ev('timer===null')
        click('log','log2','close','random')
        assert ev('!manual && tick===0 && validBook(book)')
        drawn=ev('book')
        reload()
        assert ev('book')==drawn
        click('log','sample')
        assert ev('tick===2 && nameBook()==="示例签册"')
        click('review')
        assert ev('mean.gap>4.74 && mean.marked.errors<.22')
        click('mode1','mode2')
        assert ev('mean.gap<.5 && p.mode===2 && p.review')
        adjust('focus',0)
        assert ev('p.focus===50 && mean.gap===0 && !mean.more')
        assert pg.is_disabled('#focusDown')
        pg.focus('#focus')
        pg.keyboard.press('ArrowRight')
        assert ev('p.focus===55')
        click('reset')
        adjust('fix',3)
        assert ev('actual.marked.totals.checks===5 && mean.gap<2')
        click('fixUp')
        assert ev('p.fix===4 && actual.marked.totals.checks===11 && mean.gap>2')
        click('reset','dist')
        capture('distribution')
        widths()
        click('curve','back','toAll')
        assert '全港误罚' in sheet()
        click('close','lab')
        capture('lab')
        widths()
        click('toDeadlines')
        capture('deadlines')
        widths()
        click('when4')
        assert ev('tick===3 && p.fix===4')
        click('lab','experiment2','all')
        assert '查获冒报' in sheet() and '6.19' in sheet()
        capture('fleet')
        widths()
        click('toLab','experiment0')
        assert ev('p.review && !p.other && !p.fix')
        click('lab','case3')
        assert ev('p.mode===1')
        click('options','falseBoat','alarmUp','apply')
        assert ev('p.alarm===25 && p.other')
        click('options','defaults','apply','reset')
        raw=json.loads(download('json').read_text())
        assert raw['actual']==ev('actual') and raw['mean']==ev('mean')
        assert raw['book']==checks['example'] and raw['p']==checks['scenarios'][0]['policy']
        assert len(raw['comparison'])==7 and raw['comparison'][-1]['avg']['gap']==0
        picture=download('poster').read_bytes()
        assert picture[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(picture[16:20],'big')==1080 and int.from_bytes(picture[20:24],'big')==1050
        if screens:
            (screens/'card.png').write_bytes(picture)
        click('exam','start0')
        adjust('fix',4)
        assert ev('!done[0]')
        adjust('fix',3)
        assert ev('done[0] && quest===0')
        click('exam','start1','mode2','review')
        assert ev('done[1] && quest===1')
        click('exam','start2')
        assert ev('!done[2]')
        click('mode2')
        assert ev('done.every(Boolean)')
        reload()
        assert ev('quest===2 && done.every(Boolean) && p.other && p.mode===2')
        click('leave','exam')
        assert '3 / 3' in pg.inner_text('#title')
        click('close')
        for invalid in ["'bad'"]+['JSON.stringify({...JSON.parse(localStorage.getItem(key)),'+fragment+'})'
                                   for fragment in ['quest:3','tick:12','manual:5','p:{...p,focus:52}',
                                        'p:{...p,mode:3}','p:{...p,alarm:-5}','p:{...p,review:1}',
                                        'book:[]','book:book.map(x=>[100,...x.slice(1)])','done:[1]']]:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('quest===-1 && tick===2 && !p.mode && !p.other && !manual && !done.some(Boolean)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('lastFrame===0')
        capture('mobile')
        for i in range(12):
            pg.tap('#t'+str(i))
            assert ev('tick')==i
        for name in ['help','options','rolls','log','lab','dist','all','exam']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#reset')
        pg.tap('#mode1')
        pg.tap('#fixUp')
        assert ev('p.mode===1 && p.fix===1 && mean.gap===0')
        pg.set_viewport_size(dict(width=320,height=740))
        pg.tap('#rolls')
        pg.tap('#edit')
        pg.tap('#slip1Up')
        pg.tap('#change')
        fits()
        assert ev('book[2][1]===8')
        pg.tap('#close')
        pg.tap('#lab')
        pg.tap('#experiment1')
        assert ev('p.fix===3 && !manual && actual.marked.totals.checks===5')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('mode2')
        assert '仅本页' in pg.inner_text('#save') and ev('p.mode===2 && mean.gap<.55')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'records.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('lab','experiment2','mode2')
        assert ev('p.other && mean.marked.found>5.5')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, audit, playback, paired slips, deadlines, 3 challenges, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
