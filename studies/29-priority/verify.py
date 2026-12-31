"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'priority.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://double-priority.test/play'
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
              'html,header,.board,#metrics,article,aside,footer,dialog[open],.layout,table,#reports,#manifest,#sheet'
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
        assert ev("current.stats.total===208 && current.stats.blocked===2")
        assert '差 12 贝' in pg.inner_text('#reason')
        pg.wait_for_function('frameTime>0')
        capture('poster')
        widths()
        click('inspect')
        assert '104 贝' in sheet() and '差 12 贝' in sheet()
        click('close','pass1')
        assert ev('current.stats.ledger[4].late===7 && current.stats.loan===12')
        click('ship4','pass1')
        assert ev('current.stats.med===2&&current.stats.loan===23&&current.stats.on===5')
        capture('both')
        click('ship3')
        assert pg.is_disabled('#pass1') and pg.is_disabled('#pass2')
        click('ship4','pass0','pass1','ledger')
        assert '实收 28 贝' in sheet()
        capture('ledger')
        widths()
        click('toLog')
        assert pg.is_disabled('#prev')
        click('next','next')
        assert pg.is_disabled('#next') and '自己省 7 贝' in sheet()
        capture('map')
        click('prev','explain','howFixed')
        capture('fixed')
        widths()
        click('alt4')
        assert ev('current.stats.waived===28 && current.stats.paid===0')
        click('none','fixed','alt2')
        assert ev('current.stats.med===1')
        click('ledger','select0','loans')
        assert ev('chosen===0 && current.stats.med===2')
        click('lab')
        assert '5 / 6' in sheet()
        capture('lab')
        widths()
        click('limit2')
        assert '210 / 214' in sheet() and '3、7 号船随即晚到' in sheet()
        capture('compare')
        click('backLab','ties','backLab','limit2','useRule')
        assert ev('current.stats.loan===15 && p.fee===10')
        reload()
        assert ev('p.fee===10 && current.stats.paid===20')
        click('lab','goal0')
        assert ev('current.stats.total===208 && p.fee===14')
        click('loans')
        raw=json.loads(download('json').read_text())
        assert raw['current']==ev('current') and raw['limits']['rule']==checks['cases'][0]['rules']
        assert raw['limits']['free']==checks['cases'][0]['dispatch']
        picture=download('poster').read_bytes()
        assert picture[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(picture[16:20],'big')==1080 and int.from_bytes(picture[20:24],'big')==1100
        if screens:
            (screens/'card.png').write_bytes(picture)
        click('less','less','more')
        assert ev('p.fee===13')
        adjust('fee',16)
        assert pg.is_disabled('#more')
        adjust('fee',0)
        assert pg.is_disabled('#less') and ev('current.stats.loan===0')
        pg.focus('#fee')
        pg.keyboard.press('ArrowRight')
        assert ev('p.fee===1')
        click('settings','start1','loans')
        assert ev('current.stats.med===0 && current.stats.blocked===0')
        click('waivers')
        assert ev('current.stats.med===2')
        click('settings','start2','lab','limit2')
        assert '也达不到' in sheet()
        click('backLab','goal1')
        assert ev('current.stats.med===1 && current.stats.total===211')
        click('settings','start3','lab','goal3')
        assert ev('current.stats.worst===3 && p.pass.join("")==="00100010"')
        click('edit')
        for field,n in [('cash',0),('value',4),('due',16),('h',5)]:
            adjust(field,n)
        click('update')
        assert ev('s.h===5 && s.boats[0].cash===0 && p.fee===10 && !bench')
        reload()
        assert ev('s.boats[0].due===16 && s.boats[0].value===4 && s.h===5')
        click('lab','close','edit','restore')
        assert ev('same(s,manifest(3)) && p.fee===14')
        click('exam','start0','loans')
        assert ev('!done[0]')
        adjust('fee',10)
        assert ev('done[0]')
        click('exam','start1','waivers','exam','start2','pass1','exam','start3','lab','goal3')
        assert ev('done.every(Boolean) && trial')
        reload()
        assert ev('trial && done.every(Boolean)')
        click('exitTrial','exam')
        capture('exam')
        assert '4 / 4' in pg.inner_text('#title')
        click('close')
        for bad in ["'bad'",'JSON.stringify({s,p,chosen:8,done,trial})',
                    'JSON.stringify({s,p:{...p,fee:20},chosen,done,trial})',
                    'JSON.stringify({s,p:{...p,pass:ships},chosen,done,trial})',
                    'JSON.stringify({s,p:{...p,pass:ships.map(()=>1)},chosen,done,trial})',
                    'JSON.stringify({s:{...s,boats:[]},p,chosen,done,trial})',
                    'JSON.stringify({s:{...s,h:-1},p,chosen,done,trial})']:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('same(s,manifest())&&same(p,policy())&&!trial&&!done.some(Boolean)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('frameTime===0 && $("art").width===432')
        capture('mobile')
        for i in range(8):
            pg.tap('#ship'+str(i))
            assert ev('chosen')==i
        for name in ['help','settings','lab','edit','fixed','exam','inspect','history','ledger']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#ship0')
        pg.tap('#pass1')
        pg.tap('#ship4')
        pg.tap('#pass1')
        assert ev('current.stats.med===2 && current.stats.loan===23')
        pg.set_viewport_size(dict(width=320,height=740))
        pg.tap('#lab')
        pg.tap('#limit2')
        fits()
        pg.tap('#useRule')
        assert ev('p.fee===10')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('loans')
        assert '仅本页' in pg.inner_text('#save') and ev('current.stats.med===2')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'priority.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('none','pass1','ship4','pass1')
        assert ev('current.stats.med===2 && current.stats.loan===23')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, independent audit, permits, limits, replay, 4 challenges, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
