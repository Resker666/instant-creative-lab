"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'market.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-market.test/play'
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'))

        def tab(w,h,touch=False):
            pg=browser.new_page(viewport=dict(width=w,height=h),has_touch=touch,
                                reduced_motion='reduce' if touch else 'no-preference')
            pg.set_default_timeout(8000)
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
              'html,header,.board,#tabs,article,aside,footer,dialog[open],.pay,table,.dates,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,590,591,768,820,821,920,981,1120,1250,1550]:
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

        pg=tab(1312,844)
        click=pg.click
        ev=pg.evaluate
        def sheet():
            return pg.inner_text('#sheet')

        assert ev('day.day===4&&order.auto===0&&day.next[0]===3')
        assert ev('document.querySelector("#pay2").disabled')
        pg.wait_for_function('lastTick>0')
        capture('poster')
        widths()
        for i in range(4):
            click('#buyer'+str(i))
            assert ev('order.buyer')==i
        click('#buyer0')
        for selector in ['#help','#prices','#why','#today','#ledger','#new']:
            click(selector)
            fits()
            click('#close')
        click('#pay1')
        assert ev('day.next[0]===2&&order.debt===1')
        reload()
        assert ev('state.pending.unit===1&&day.loans.length===1')
        click('#cancel')
        assert ev('order.k===0 && !day.loans.length')
        click('#go')
        click('#undo')
        click('#auto')
        assert ev('stats(log).success===61&&stats(log).flow[0]===28')
        widths()
        click('#ledger')
        click('#d4')
        click('#id0-0-1')
        assert '转手 6 次' in sheet()
        widths()
        capture('journey')
        with pg.expect_download() as download:
            click('#print')
        blob=download.value.path().read_bytes()
        assert blob[:8]==bytes.fromhex('89504e470d0a1a0a') and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#next')
        click('#prev')
        assert '转手 6 次' in sheet()
        pg.select_option('#serial','0-4-1')
        assert '第 10 天的贝潮' in sheet()
        click('#close')
        click('#result')
        assert '自动担保' in sheet() and '只换实物' in sheet()
        widths()
        pg.set_viewport_size(dict(width=1312,height=1100))
        capture('compare')
        click('#close')
        click('#fork')
        assert '第 6 天还清' in sheet() and '改后一个也没有' in sheet()
        widths()
        pg.set_viewport_size(dict(width=1312,height=920))
        capture('fork')
        click('#leave')
        assert ev('stats(log).success')==61
        click('#fork')
        click('#apply')
        assert ev('stats(log).flow')==[1,20,18]
        reload()
        assert ev('stats(log).success')==53
        click('#loans')
        assert '第 6 天还清' in sheet()
        click('#close')
        click('#ledger')
        with pg.expect_download() as download:
            click('#export')
        book=json.loads(download.value.path().read_text())
        assert book['totals']['flow']==[1,20,18] and book['log'][3]['move']['unit']==1
        click('#d4')
        click('#change0-0')
        click('#apply')
        assert ev('stats(log).flow')==[28,3,16]
        click('#new')
        click('#cashOnly')
        assert ev('state.seed===1352&&day.day===4')
        click('#auto')
        assert ev('stats(log).flow[0]===30')
        click('#fork')
        click('#apply')
        assert ev('stats(log).flow[0]===0&&stats(log).loans===0')
        click('#new')
        click('#sample')
        click('#credit')
        click('#accept')
        assert ev('stats(log).bad===1&&stats(log).success===60')
        click('#loans')
        assert '第 12 天坏账' in sheet()
        click('#close')
        click('#new')
        pg.fill('#seed','0')
        click('#restart')
        assert '整数' in pg.inner_text('#warning')
        pg.fill('#seed','1301')
        pg.select_option('#tide','2')
        click('#restart')
        assert ev('day.day===1&&state.seed===1301')
        click('#ledger')
        assert '已收市 0 天' in pg.inner_text('#title')
        click('#close')
        for n in range(1,19):
            assert ev('day.day')==n
            if n==10:
                assert ev('day.issued===48&&day.cash[0][0]>=48')
            click('#go')
        assert ev('done&&log.length===18')
        click('#new')
        pg.fill('#seed','13')
        pg.select_option('#tide','1')
        click('#restart')
        click('#credit')
        click('#accept')
        for selector in ['#paid1-2-1','#id1-2-1']:
            click('#ledger')
            click('#d10')
            click(selector)
            assert '转手 8 次' in sheet() and '还第 9 天的欠款' in sheet()
            click('#close')
        for invalid in ["'{broken'",'JSON.stringify({...state,moves:[{buyer:0,unit:0}]})',
                        'JSON.stringify({...state,seed:"<p>bad</p>"})']:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('day.day===4&&state.seed===25')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastTick===0')
        capture('mobile')
        for selector in ['#prices','#why','#help','#ledger','#today','#compare','#trace','#new']:
            tap(selector)
            fits()
            tap('#close')
        tap('#pay1')
        tap('#auto')
        assert pg.evaluate('stats(log).success===53')
        tap('#fork')
        fits()
        tap('#apply')
        assert pg.evaluate('stats(log).flow[0]===28')
        tap('#new')
        pg.select_option('#tide','0')
        tap('#restart')
        tap('#auto')
        assert pg.evaluate('stats(log).success===51&&stats(log).issued===0')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#auto')
        assert '无法存档' in pg.inner_text('#status')
        browser.close()
    assert not errors,errors
    print('PASS: rebuild, audit, desktop, touch, offline, storage, debt, forks, tides, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
