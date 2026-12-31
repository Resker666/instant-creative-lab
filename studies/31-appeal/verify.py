"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE,page


def verify(screens):
    html=(HERE/'appeal.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://appeals-hall.test/play'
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
            for w in [320,360,390,480,590,620,621,660,701,768,850,851,890,891,920,1020,1021,1060,1061,1120,1250,1550]:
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
        assert ev('current.stats.wrong===4000 && current.stats.real===2')
        pg.wait_for_function('lastFrame>0')
        capture('poster')
        widths()
        click('inspect')
        assert '8 贝' in sheet() and '不受理申诉' in sheet()
        click('toTrial','try2')
        assert '药船晚到 1 分钟' in sheet()
        capture('trial')
        widths()
        click('try1')
        assert '维持处罚' in sheet() and ev('p.mode===1')
        click('switchCase')
        assert ev('ticket[1]===48')
        click('roll')
        assert ev('!example && ticket.every(x=>valid(x,0,99))')
        saved=ev('ticket')
        reload()
        assert ev('ticket')==saved and ev('!example && p.mode===1')
        click('trial','exampleCase','close','reset')
        assert pg.is_disabled('#comp') and pg.is_disabled('#compUp')
        click('limits')
        assert '4–35' in sheet() and '6–48' in sheet()
        capture('limits')
        widths()
        click('min1')
        assert ev('p.fine===6 && p.mode===1')
        click('compUp','compUp')
        assert ev('p.comp===2 && current.stats.fake===0')
        click('compUp','boat1')
        assert ev('current.stats.fake===2 && current.stats.leakPay===11250')
        click('inspect')
        assert '13.9375' in sheet()
        capture('wood')
        click('toLedger')
        assert '1.125 贝' in sheet()
        widths()
        click('entry0','toLedger','toOutcomes')
        assert '112.5' in sheet()
        capture('outcomes')
        click('toLab','strong')
        capture('lab')
        widths()
        assert ev('p.fine===40 && p.comp===0')
        click('adopt0')
        assert ev('current.stats.real===1 && current.stats.waived===8000')
        click('mode1')
        assert ev('current.stats.wrong===1000 && current.stats.late===0')
        click('mode2')
        assert ev('current.stats.wrong===400 && current.stats.late===2000')
        click('ledger')
        capture('ledger')
        click('close')
        raw=json.loads(download('json').read_text())
        assert raw['current']==ev('current') and raw['current']['stats']==checks['examples'][6]['stats']
        assert raw['comparison'][0]==checks['examples'][3]['stats']
        picture=download('poster').read_bytes()
        assert picture[:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(picture[16:20],'big')==1080 and int.from_bytes(picture[20:24],'big')==1120
        if screens:
            (screens/'card.png').write_bytes(picture)
        click('help','tryStrong')
        assert ev('current.stats.real===0 && current.stats.wrong===0')
        capture('withdraw')
        click('outcomes')
        assert '占比无定义' in sheet()
        click('close','options','perfect','update')
        assert ev('!p.alarm && !p.miss && current.stats.real===2 && !current.stats.wrong')
        click('options','usual','alarmUp','missDown','update')
        assert ev('p.alarm===25 && p.miss===20')
        click('mode2')
        adjust('fine',48)
        assert pg.is_disabled('#fineUp')
        adjust('comp',16)
        assert pg.is_disabled('#compUp')
        pg.focus('#fine')
        pg.keyboard.press('ArrowLeft')
        assert ev('p.fine===47')
        click('exam','start0')
        adjust('fine',4)
        assert ev('done[0] && quest===0')
        click('exam','start1','mode1')
        assert ev('done[1] && quest===1')
        click('exam','start2')
        assert ev('!done[2]')
        adjust('comp',2)
        assert ev('done.every(Boolean)')
        reload()
        assert ev('quest===2 && done.every(Boolean) && p.comp===2')
        click('leave','exam')
        capture('exam')
        assert '3 / 3' in pg.inner_text('#title')
        click('close')
        for bad in ["'bad'",'JSON.stringify({p,quest:4,chosen,done,ticket,example})',
                    'JSON.stringify({p:{...p,fine:-1},quest,chosen,done,ticket,example})',
                    'JSON.stringify({p:{...p,miss:8},quest,chosen,done,ticket,example})',
                    'JSON.stringify({p,quest,chosen:8,done,ticket,example})',
                    'JSON.stringify({p,quest,chosen,done,ticket:[20,100],example})',
                    'JSON.stringify({p,quest,chosen,done:[1],ticket,example})']:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('quest===-1 && chosen===0 && p.fine===6 && !p.mode && example && !done.some(Boolean)')
        pg.close()
        pg=tab(390,844,True)
        assert ev('lastFrame===0')
        capture('mobile')
        for i in range(8):
            pg.tap('#boat'+str(i))
            assert ev('chosen')==i
        for name in ['help','options','trial','limits','lab','inspect','outcomes','ledger','exam']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#reset')
        pg.tap('#mode1')
        pg.tap('#compUp')
        assert ev('p.mode===1 && p.comp===1')
        pg.set_viewport_size(dict(width=320,height=740))
        pg.tap('#trial')
        pg.tap('#try2')
        fits()
        pg.tap('#close')
        pg.tap('#lab')
        pg.tap('#strong')
        pg.tap('#adopt2')
        assert ev('p.fine===40 && current.stats.wrong===400')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('mode2')
        assert '仅本页' in pg.inner_text('#save') and ev('current.stats.wrong===400')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/'appeal.html').as_uri())
        except Error as error:
            if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(error):
                raise
            print('SKIP: local file navigation blocked by browser policy. Testing offline HTML content.')
            pg.close()
            pg=browser.new_page()
            pg.on('pageerror',lambda err:errors.append(str(err)))
            pg.context.set_offline(True)
            pg.set_content(html)
        click('lab','strong','adopt1')
        assert ev('p.fine===40 && current.stats.wrong===1000')
        browser.close()
    assert not errors,errors
    print('PASS: offline HTML, independent audit, appeals, tickets, 49 fines, 3 challenges, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
