"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'customs.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://customs-office.test/play'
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
              'html,header,.board,#metrics,article,aside,footer,dialog[open],.layout,table,#reports,#pins,#sheet'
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
        assert ev('current.m===63 && current.start===3 && current.revenue===39')
        pg.wait_for_function('frameTime>0')
        capture('poster')
        widths()
        click('log')
        assert '改报急药' in sheet() and pg.is_disabled('#prev')
        capture('replay')
        click('next','prev','next','next','next','next')
        assert pg.is_disabled('#next') and '名单稳定' in sheet()
        click('branch')
        assert ev('start===63')
        click('seed1')
        assert ev('start===1 && current.m===0 && current.minutes===22')
        capture('honest')
        click('inspect')
        assert '− 2/3' in sheet() and '净亏 4.33 贝' in sheet()
        click('cargoBook','inspect0')
        assert '必须申报' in sheet()
        click('close','carry')
        assert ev('start===0')
        click('seed63','boat4','inspect','cargoBook','seeOdds')
        assert '1.5 艘' in sheet()
        capture('odds')
        click('again','again')
        assert '实收' in sheet() and '14' not in pg.inner_text('#title')
        click('odds','close','limits')
        capture('limits')
        widths()
        click('clear2')
        assert ev('p.fine===38 && start===63 && current.m===0')
        click('options','hold','confirm')
        assert ev('p.hold && current.m===63')
        click('fineUp')
        assert ev('p.fine===39 && current.m===0')
        click('fineDown','options','truth','mixed','confirm','limits','clear2')
        assert ev('p.mixed && p.fine===26 && current.m===0')
        click('reset','seed1','lab')
        assert '7 种开局' in sheet()
        capture('lab')
        widths()
        click('group2','choose3')
        assert ev('start===3 && current.fakes===6')
        click('edit','empty','flip2','flip6','submit')
        assert ev('start===18')
        click('options','mixed','confirm')
        assert ev('p.mixed')
        reload()
        assert ev('start===18 && p.mixed')
        click('slotsUp','slotsDown')
        adjust('fine',48)
        assert pg.is_disabled('#fineUp')
        adjust('slots',0)
        assert pg.is_disabled('#slotsDown') and ev('current.draw===0 && current.m===63')
        click('lottery')
        assert '没有安排查验' in sheet()
        click('close')
        adjust('slots',8)
        assert pg.is_disabled('#slotsUp') and ev('current.m===0 && current.draw===2')
        pg.focus('#slots')
        pg.keyboard.press('ArrowLeft')
        assert ev('p.slots===7')
        click('reset','book')
        assert '39 贝' in sheet()
        capture('book')
        widths()
        click('close','shift')
        assert pg.is_disabled('#advance')
        for j,task in enumerate(checks['shifts']):
            assert ev('mission')==j
            for t,k in enumerate(task['solution']):
                adjust('tide'+str(t),k)
            assert '值班成功' in sheet() and ev('schedule(mission,rosters[mission]).win')
            if j==0:
                capture('shift')
                widths()
            click('advance')
        reload()
        assert ev('mission===2 && rosters.every((x,i)=>schedule(i,x).win)')
        click('shift','day0')
        assert ev('p.fine===38 && start===63 && current.m===0')
        click('shift','restart')
        assert pg.is_disabled('#advance')
        click('close','reset')
        raw=json.loads(download('json').read_text())
        assert raw['bounds']==checks['sets'][0]['bounds'] and raw['current']==checks['examples'][2]
        assert raw['distribution']==checks['dist'] and len(raw['tickets'])==28
        picture=download('poster').read_bytes()
        assert picture[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(picture[16:20],'big')==1080 and int.from_bytes(picture[20:24],'big')==1070
        if screens:
            (screens/'card.png').write_bytes(picture)
        for bad in ["'bad'",'JSON.stringify({p,start:64,chosen,mission,rosters})',
                    'JSON.stringify({p:{...p,fine:49},start,chosen,mission,rosters})',
                    'JSON.stringify({p:{...p,slots:-1},start,chosen,mission,rosters})',
                    'JSON.stringify({p,start,chosen:9,mission,rosters})',
                    'JSON.stringify({p,start,chosen,mission:4,rosters})',
                    'JSON.stringify({p,start,chosen,mission,rosters:[[],[],[]]})']:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('start===3 && chosen===1 && p.fine===12 && p.slots===2 && mission===0')
        pg.close()
        pg=tab(390,844,True)
        assert ev('frameTime===0 && $("art").width===432')
        capture('mobile')
        for i in range(8):
            pg.tap('#boat'+str(i))
            assert ev('chosen')==i
        for name in ['help','options','edit','limits','log','lottery','book','inspect','lab','shift']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#seed1')
        assert ev('current.m===0')
        pg.tap('#seed3')
        assert ev('current.m===63')
        pg.set_viewport_size(dict(width=320,height=740))
        pg.tap('#shift')
        pg.tap('#tide0Up')
        pg.tap('#tide0Up')
        fits()
        assert '值班成功' in sheet()
        pg.tap('#close')
        pg.tap('#limits')
        pg.tap('#strict2')
        assert ev('p.fine===39 && current.m===0')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('seed1')
        assert '仅本页' in pg.inner_text('#save') and ev('current.m===0')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'customs.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('seed63','limits','clear2')
        assert ev('p.fine===38 && current.m===0')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, independent audit, claims, lottery, thresholds, 3 rosters, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
