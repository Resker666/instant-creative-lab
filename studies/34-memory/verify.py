"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'memory.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#sea{width:100%' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://memory.test/play'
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
              'html,header,.deck,.ribbon,#ships,.bulletin,#goal:not([hidden]),article,aside,footer,dialog[open],#config,.lower,table,#timeline,.commands,.switch,.strip,.dial,#buttons,#areas,#sheet'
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

        pg=tab(1312,860)
        assert ev('route===0 && current===3 && !run.past.length && pred.left===.75')
        capture('start')
        widths()
        click('area1','boat0')
        assert ev('run.hits===1 && orders[0].manual===1 && orders[1].manual===0')
        click('undo','next','log','view1')
        assert '松塔违规' in pg.inner_text('#title')
        click('then')
        assert '票' in sheet()
        click('close','mode2')
        pg.focus('#amount')
        pg.keyboard.press('ArrowRight')
        assert ev('tuning[2]===80 && current===2')
        adjust('amount',20)
        assert pg.is_disabled('#more')
        assert ev('lines[0].hits===lines[2].hits')
        click('mode0')
        assert pg.is_hidden('#dial')
        click('help','pair')
        capture('pair')
        widths()
        click('jump0')
        assert ev('route===0 && orders.length===11 && run.hits===6 && pred.side===1 && pred.left===0')
        capture('poster')
        widths()
        click('tower')
        assert '暮鸥 3 票' in sheet()
        capture('weights')
        widths()
        click('tab2')
        capture('decay')
        click('earlier','later','use')
        assert ev('current===2 && orders.length===11')
        click('day10')
        assert '响钟重学在本潮结束时触发' in sheet()
        capture('turn')
        click('earlier','later','then')
        assert '连漏 3 潮' in pg.inner_text('#title')
        click('close','mode3')
        raw=json.loads(download('json').read_text())
        assert raw['shownSlips']==checks['example'][:11] and 'book' not in raw
        assert raw['run']==ev('run') and raw['lines']==ev('lines')
        click('fast')
        assert ev('run.hits===10 && !pred && lines.map(x=>x.hits).join()==="7,12,11,10"')
        assert pg.is_disabled('#boat0') and pg.is_disabled('#area1')
        capture('shift')
        click('next','toLab')
        assert '8.88%' in sheet() and '10.78' in sheet()
        capture('lab')
        widths()
        click('toCurve')
        assert '第 12 潮' in sheet()
        capture('curve')
        widths()
        click('tab2','toLab','compare')
        capture('alarm')
        assert '41.07%' in sheet()
        click('tab1','take2')
        assert ev('current===1 && tuning[1]===3 && run.hits===10')
        click('fast','pair','jump2')
        assert ev('route===2 && pred.side===1 && run.hits===6')
        click('fast')
        assert ev('run.hits===8 && lines[3].rings===2 && lines[0].hits===11')
        capture('stable')
        reload()
        assert ev('route===2 && run.hits===8 && !pred')
        click('route','port1','fast')
        assert ev('route===1 && run.hits===10')
        click('route','port3','fast')
        assert ev('route===3 && run.hits===8')
        click('fresh','next')
        drawn=ev('book')
        reload()
        assert ev('book')==drawn and ev('orders.length===1')
        click('reset','fast')
        raw=json.loads(download('json').read_text())
        assert raw['shownSlips']==checks['example'] and raw['run']==ev('run')
        assert len(raw['expected'])==4 and len(raw['expected'][0][0]['dist'])==17
        picture=download('poster').read_bytes()
        assert picture[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(picture[16:20],'big')==1080 and int.from_bytes(picture[20:24],'big')==1130
        if screens:
            (screens/'card.png').write_bytes(picture)
        click('exam','task0')
        assert ev('!done[0]')
        adjust('amount',2)
        assert ev('done[0] && tuning[1]===3')
        click('exam','task1')
        assert ev('!done[1]')
        adjust('amount',13)
        assert ev('done[1] && tuning[2]===65')
        click('exam','task2')
        assert ev('!done[2]')
        click('more','more')
        assert ev('done[2] && tuning[3]===3')
        reload()
        assert ev('quest===2 && done.every(Boolean)')
        click('leave','exam')
        assert '3 / 3' in pg.inner_text('#title')
        click('close')
        for invalid in ["'bad'"]+['JSON.stringify({...JSON.parse(localStorage.getItem(key)),'+fragment+'})'
                                   for fragment in ['quest:3','route:4','current:5','tuning:[0,0,75,3]',
                                      'orders:[{}]','orders:[{m:1,k:5,manual:2}]','tuning:[0,3,88,4]',
                                      'book:[]','book:book.map(()=>100)','done:[1]']]:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('quest===-1 && !orders.length && route===0 && current===3 && !done.some(Boolean)')
        pg.close()
        pg=tab(390,870,True)
        assert ev('lastFrame===0')
        pg.tap('#help')
        pg.tap('#pair')
        pg.tap('#jump0')
        capture('mobile')
        pg.set_viewport_size(dict(width=320,height=740))
        for name in ['log','exam','route','help','tune','lab','recall','curve','day10']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#area1')
        assert ev('orders[11].manual===1 && run.hits===7')
        pg.tap('#restart')
        pg.tap('#mode1')
        pg.tap('#less')
        assert ev('tuning[1]===4 && !orders.length')
        pg.tap('#fast')
        fits()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fast')
        assert '仅本页' in pg.inner_text('#save') and ev('run.hits===10')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'memory.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('mode1','fast')
        assert ev('run.hits===12')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, 160 settings, paired ports, alerts, playback, storage, 3 challenges, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
