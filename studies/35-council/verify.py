"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'council.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://council.test/play'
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
              'html,header,.deck,.ribbon,#ships,.bulletin,#goal:not([hidden]),article,aside,footer,dialog[open],#sliders,#seats,.lower,table,#timeline,.commands,.switch,.strip,.dial,#buttons,#areas,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.className,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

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

        pg=tab(1312,875)
        assert ev('route===3 && !choices.length && row.right===0 && q.share===10')
        widths()
        click('area1','tab3')
        assert '连漏' in sheet()
        click('follow','undo','ledger','first','boat1')
        assert ev('choices.join("")==="01" && run.own===1 && run.score===2')
        click('rule2','restart','shareUp','keepUp','keepDown')
        assert ev('!choices.length && q.share===10 && q.keep===0')
        click('help','story')
        capture('cases')
        click('odds')
        capture('pair')
        assert '39.02%' in sheet() and '14.92%' in sheet() and '平均差' in sheet()
        click('story','jump')
        assert ev('choices.length===13 && row.w[0]===.025 && row.side===1')
        click('next')
        capture('poster')
        assert ev('choices.length===14 && row.w[0]===.925 && row.side===0')
        widths()
        reload()
        assert ev('choices.length===14 && row.w[0]===.925')
        click('seat0')
        assert '92.5%' in sheet()
        click('close','d13')
        assert '2.5%' in sheet() and '92.5%' in sheet()
        capture('ledger')
        click('prev','later','trace')
        capture('chart')
        click('entry13','history','scores')
        assert '前 14 潮' in pg.inner_text('#title')
        click('close','rule2','ledger')
        assert '票权全部扣完' in sheet()
        click('close')
        assert ev('row.w[0]===0 && row.side===1')
        click('rule3')
        data=json.loads(download('json').read_text())
        assert len(data['shownSlips'])==len(data['choices'])==14 and 'book' not in data
        assert len(data['run']['log'])==14 and abs(data['expected'][3]['beat']-.13403927)<1e-7
        click('fast','next')
        assert '合议比本局最强个人多查获 2 次' in sheet()
        click('close')
        img=download('poster').read_bytes()
        assert img.startswith(b'\x89PNG') and len(img)>12000
        if screens:
            (screens/'card.png').write_bytes(img)
        click('rule2')
        assert ev('run.own===12 && run.score===10')
        click('case','alt','fast')
        assert ev('run.own===10 && run.score===10')
        click('rule2')
        assert ev('run.score===11 && run.own===10')
        click('rule3','fast')
        capture('lab')
        assert '10.196' in sheet() and '13.4%' in sheet()
        click('gaps')
        capture('dist')
        click('toLab','tab0','adopt1')
        assert ev('route===3 && q.keep===50 && !q.share')
        click('scan','take4','scan','byShare','take2')
        assert ev('q.keep===40 && q.share===20 && run.own===10')
        click('route','go0','fresh')
        assert ev('route===0 && !choices.length && !sameBook(book,alternate)')
        click('reset','exam','task0')
        adjust('share',70)
        assert ev('!done[0]')
        click('shareDown','exam','task1')
        adjust('keep',30)
        assert ev('done[0] && !done[1]')
        click('keepUp','exam','task2','boat0','fast')
        assert ev('run.own===13 && run.score===12 && done.every(Boolean)')
        reload()
        assert ev('done.every(Boolean) && quest===2 && run.own===13')
        click('leave')
        ev("""localStorage.setItem(key,JSON.stringify({route,book,q:{keep:22,share:10},choices,quest,done}))""")
        reload()
        assert ev('!choices.length && !done.some(Boolean) && q.keep===0')
        ev("localStorage.setItem(key,'{')")
        reload()
        assert ev('!choices.length')
        pg.close()

        pg=tab(390,844,True)
        assert ev('lastFrame===0')
        for name in ['case','jump','next']:
            pg.tap('#'+name)
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['log','exam','route','help','scan','lab','seat0','chart','d13','case']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#area1')
        pg.tap('#follow')
        assert ev('choices[14]===1 && row.side===0')
        pg.tap('#fast')
        pg.tap('#next')
        fits()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('run.score===12')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'council.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('rule2','fast')
        assert ev('run.score===10')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, 484 settings, paired cases, weights, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
