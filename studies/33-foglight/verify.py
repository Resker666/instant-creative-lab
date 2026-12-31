"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'foglight.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://foglight.test/play'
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
              'html,header,.deck,.ribbon,#ships,.bulletin,#goal:not([hidden]),article,aside,footer,dialog[open],.lower,table,#timeline,.commands,.dial,#areas,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.className,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,599,600,601,670,799,800,801,820,860,920,1000,1001,1060,1120,1250,1550]:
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

        pg=tab(1312,840)
        assert ev('route===0 && nextPick.i===0 && !report && orders.length===0')
        assert '暂无记录' in pg.inner_text('#boat2') and '0%' in pg.inner_text('#boat1')
        capture('start')
        widths()
        click('area1','boat2')
        assert ev('run.coverage===2 && run.found===1 && nextPick.i===2')
        click('detail','turn0','later')
        assert '亲自选了暮鸥' in sheet()
        click('earlier','back','close','undo')
        assert ev('run.log.length===1 && nextPick.i===0')
        raw=json.loads(download('export').read_text())
        assert 'book' not in raw and raw['report'] is None
        assert all('found' not in x for x in raw['comparison'])
        click('restart','fast')
        assert ev('run.found===11 && run.visits[0]===18 && report.total===29')
        assert pg.is_disabled('#area0')
        capture('greedy')
        click('detail')
        assert '61.11%' in sheet() and '53.7%' in sheet()
        capture('results')
        widths()
        click('versus')
        assert '12.17' in sheet() and '15.44' in sheet()
        capture('lab')
        widths()
        click('curve')
        assert '第 4 潮首次领先' in sheet()
        capture('curve')
        click('back','risk','twins')
        capture('twins')
        widths()
        click('again','scan')
        assert '30%' in sheet()
        click('flip')
        assert '15.4399' in sheet()
        click('flip','take6')
        assert ev('r.random===30 && !r.first && run.found===11')
        click('restart','next','next','next','next')
        assert ev('run.found===3 && nextPick.i===2')
        capture('poster')
        click('detail','turn3')
        assert '04' in sheet() and '暮鸥' in sheet()
        capture('turn')
        click('close')
        reload()
        assert ev('run.log.length===4 && r.random===30 && run.coverage===3')
        click('fast')
        assert ev('run.found===14 && report.total===29 && report.missed[2]===6')
        capture('finish')
        raw=json.loads(download('export').read_text())
        assert raw['book']==checks['example'] and raw['report']==ev('report')
        assert raw['run']==ev('run') and raw['comparison'][3]['found']==17
        picture=download('poster').read_bytes()
        assert picture[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(picture[16:20],'big')==1080 and int.from_bytes(picture[20:24],'big')==1100
        if screens:
            (screens/'card.png').write_bytes(picture)
        click('route','port1','fast')
        assert ev('route===1 && run.found===13 && report.total===30')
        click('undo','detail','turn1')
        assert '违规' in sheet()
        click('close','help','try','first','fast')
        assert ev('r.first && run.found===17 && run.visits[2]===18')
        click('compare','risk','go2')
        assert ev('route===2 && run.found===9 && run.visits[2]===18')
        capture('change')
        click('fresh')
        drawn=ev('book')
        assert ev('!report && validBook(book) && orders.length===0')
        reload()
        assert ev('book')==drawn
        click('route','sample')
        assert ev('sampleBook(book) && !r.first && !r.random && !route')
        pg.focus('#chance')
        pg.keyboard.press('ArrowRight')
        assert ev('r.random===5')
        click('less')
        assert pg.is_disabled('#less')
        click('exam','task0')
        adjust('chance',25)
        assert ev('!done[0]')
        click('more')
        assert ev('done[0] && r.random===30')
        click('exam','task1','first')
        adjust('chance',50)
        assert ev('done[1] && quest===1')
        click('exam','task2')
        assert ev('!done[2] && route===2')
        for i in checks['manual']:
            click('boat'+str(i))
        assert ev('run.found===18 && done.every(Boolean)')
        reload()
        assert ev('route===2 && quest===2 && done.every(Boolean) && report.total===29')
        click('leave','exam')
        assert '3 / 3' in pg.inner_text('#title')
        capture('exam')
        click('close')
        for invalid in ["'bad'"]+['JSON.stringify({...JSON.parse(localStorage.getItem(key)),'+fragment+'})'
                                   for fragment in ['quest:3','route:10','r:{...r,random:51}',
                                        'r:{...r,first:3}','orders:[{}]','orders:[{...r,manual:4}]',
                                        'book:[]','book:book.map(x=>[100,...x.slice(1)])','done:[1]']]:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('quest===-1 && !orders.length && !route && !r.first && !done.some(Boolean)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('lastFrame===0')
        pg.tap('#help')
        pg.tap('#test')
        for i in range(4):
            pg.tap('#next')
        capture('mobile')
        pg.tap('#fast')
        assert ev('report.total===29 && run.found===14')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['detail','exam','route','help','lab']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#restart')
        pg.tap('#area1')
        pg.tap('#boat2')
        pg.tap('#undo')
        assert ev('run.visits[1]===1 && orders.length===1')
        pg.tap('#compare')
        pg.tap('#scan')
        fits()
        pg.tap('#take20')
        assert ev('r.random===100')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('run.found===11')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'foglight.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('help','test','fast')
        assert ev('run.found===14 && report.total===29')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, 168 settings, hidden labels, replays, 3 challenges, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
