"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'shortcut.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://double-bay.test/play'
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
              'html,header,.board,#metrics,article,aside,footer,dialog[open],.layout,table,#reports,#trace,#sheet'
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

        pg=tab(1312,854)

        def click(name):
            pg.click('#'+name)

        def ev(expr):
            return pg.evaluate(expr)

        def sheet():
            return pg.inner_text('#sheet')

        def adjust(name,n):
            pg.eval_on_selector('#'+name,"(el, v) => {el.value=v; el.dispatchEvent(new Event('input'))}",n)

        assert ev('s.n===8 && game.step===0 && game.cap===0 && current.total===208')
        capture('poster')
        widths()
        click('edge0')
        assert '4 × 2' in sheet()
        click('calc')
        assert '关闸' in sheet()
        click('close')
        click('begin')
        assert ev('current.last')==checks['routeLog'][1]['move']
        assert ev('current.total===209 && current.times[2]===19')
        pg.wait_for_timeout(650)
        capture('first')
        widths()
        click('explain')
        assert '+8' in sheet()
        capture('effects')
        click('arrive')
        click('next')
        assert ev('current.total===210 && current.last.ship===4')
        click('prev')
        reload()
        assert ev('game.step===1 && game.cap===8')
        click('play')
        pg.wait_for_function('game.step>=3')
        click('play')
        assert ev('timer===0 && game.step<8')
        click('finish')
        assert ev('ended && current.total===264 && current.times[2]===33')
        assert '每艘都慢了' in pg.inner_text('#desk')
        capture('reveal')
        click('inspect')
        assert '34 分' in sheet() and '33 分' in sheet()
        pg.select_option('#ship','2')
        assert '3 号当前用 33 分钟' in sheet()
        capture('ship')
        click('stab')
        assert '45 种分配' in sheet() and '找到 1 种' in sheet() and '56' in sheet()
        capture('stable')
        widths()
        click('again')
        assert '−7' in sheet() and '+13' in sheet()
        capture('history')
        click('go1')
        click('arrive')
        assert ev('game.step===1')
        pg.focus('#cursor')
        pg.keyboard.press('End')
        assert ev('game.step===8')
        with pg.expect_download() as d:
            click('json')
        report=json.loads(d.value.path().read_text())
        assert report['demand']==checks['demand']
        assert report['step']==report['cap']==8
        for row,expected in zip(report['trace'],checks['routeLog'],strict=True):
            assert row['last']==expected['move'] and row['total']==expected['total']
        with pg.expect_download() as d:
            click('poster')
        image=d.value.path().read_bytes()
        assert image.startswith(bytes.fromhex('89504e470d0a1a0a')) and len(image)>45000
        if screens:
            (screens/'card.png').write_bytes(image)
        click('why')
        click('tie')
        assert '找到 4 种' in sheet()
        assert ev('s.c===17 && current.total===236')
        capture('tie')
        click('close')
        click('settings')
        click('default')
        click('start')
        click('demand')
        assert '多用 56' in sheet()
        capture('demand')
        adjust('population',4)
        assert '节省 20' in sheet()
        click('apply')
        assert ev('s.n===4 && current.total===68')
        capture('light')
        click('gate')
        assert ev('game.cap===0 && current.total===88')
        click('settings')
        click('middle')
        click('start')
        click('caps')
        click('min')
        assert '138' in sheet() and '节省 6' in sheet()
        capture('caps')
        widths()
        click('try')
        assert '能省 7 分钟' in sheet()
        capture('manual')
        click('settled')
        assert '没有船能单独改道获益' in sheet()
        click('balanced')
        adjust('z',1)
        adjust('u',3)
        assert '141' in sheet()
        click('opt')
        click('back')
        click('apply')
        assert ev('game.cap===2 && current.total===138')
        click('inspect')
        pg.select_option('#ship','1')
        assert '满额' in sheet()
        click('close')
        click('shut')
        click('settings')
        click('busy')
        click('start')
        click('begin')
        assert ev('game.step===0 && ended && game.cap===16')
        assert '没有船想改道' in pg.inner_text('#desk')
        click('inspect')
        assert '35 分' in sheet()
        capture('busy')
        click('close')
        click('lab')
        click('edit')
        adjust('setn',20)
        adjust('seta',4)
        adjust('seth',0)
        adjust('setc',32)
        click('start')
        assert ev('s.n===20 && s.a===4 && s.h===0 && s.c===32')
        click('finish')
        widths()
        click('caps')
        assert '所有限额用时相同' in sheet()
        fits()
        click('close')
        click('exam')
        for i,trial in enumerate(checks['tests']):
            if i==1:
                reload()
                click('exam')
            assert '第 '+str(i+1)+' / 5 潮' in pg.inner_text('#title')
            adjust('guess',trial['best'][-1])
            click('submit')
            assert '达到最低用时' in sheet()
            if i<4:
                click('resume')
        assert '5 潮达到最低总用时' in sheet()
        capture('exam')
        click('review2')
        assert ev('game.answers.length===5 && s.n===6 && game.cap===2')
        reload()
        click('exam')
        click('retry')
        adjust('guess',0)
        click('submit')
        assert '多花 20 船分钟' in sheet()
        click('leave')
        for bad in ["'bad'","JSON.stringify({...game,cap:99})","JSON.stringify({...game,answers:[6]})",
                    "JSON.stringify({...game,step:33})","JSON.stringify({...game,spec:{...s,n:3}})",
                    "JSON.stringify({...game,spec:{...s,h:11}})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('s.n===8 && game.cap===0 && game.step===0 && !game.answers.length')
        pg.close()

        pg=tab(390,844,True)
        assert ev('lastFrame===0 && $("art").width===440')
        capture('mobile')
        for selector in ['#help','#history','#lab','#settings','#exam','#caps','#inspect','#formula']:
            pg.tap(selector)
            fits()
            pg.tap('#close')
        pg.tap('#gate')
        pg.tap('#next')
        assert ev('game.step===2 && current.total===210')
        pg.tap('#finish')
        assert ev('current.total===264')
        fits()
        capture('mobile-open')
        pg.tap('#why')
        pg.tap('#adjust')
        pg.tap('#varN')
        fits()
        pg.tap('#close')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('finish')
        assert '仅本页' in pg.inner_text('#save') and ev('ended && current.total===264')
        browser.close()
    assert not errors,errors
    print('PASS: offline build, 9000 scenarios, unilateral moves, equilibrium, replay, cap, trials, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
