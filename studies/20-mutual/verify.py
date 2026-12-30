"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'mutual.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-mutual.test/play'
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
              'html,header,.board,#crew,article,aside,footer,dialog[open],.layout,table,#fund,.choices,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,590,660,661,768,870,871,920,981,1120,1250,1550]:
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
        ev=pg.evaluate
        click=pg.click
        def sheet():
            return pg.inner_text('#sheet')

        assert ev('state.seed===5&&state.p===2&&!state.revealed&&d.offers.every(o=>o.far===1)')
        pg.wait_for_function('lastTick>0')
        capture('poster')
        widths()
        click('#plan0')
        assert ev('d.offers.every(o=>!o.far)&&!("sea" in d)')
        click('#bank0')
        assert '1.40' in sheet() and '0.50' in sheet()
        widths()
        click('#back')
        assert '仍未揭晓' in sheet()
        click('#ask1')
        click('#close')
        click('#plan2')
        click('#why')
        click('#ask0')
        assert '1.90' in sheet()
        click('#close')
        for t in [1,2,3]:
            if t>1:
                click('#next')
            assert ev("d.t") == t and ev('!state.revealed')
            click('#sign')
            assert ev('state.revealed')
        assert ev('d.sea===2&&d.end===0&&d.paid===24&&d.loss===8&&d.loans.every(l=>l.paid===6)')
        capture('storm')
        widths()
        click('#look3')
        assert '实赔 6 枚' in sheet()
        click('#back')
        assert '少赔的 8 枚' in sheet()
        widths()
        click('#ask2')
        click('#close')
        click('#split')
        click('#ledger')
        click('#day2')
        click('#edit')
        click('#cancel')
        click('#next')
        assert ev('d.trust.paid/d.trust.due===0.75')
        click('#compare')
        assert '前 3 季' in pg.inner_text('#title')
        click('#close')
        click('#plan1')
        reload()
        assert ev('state.p===1&&log.length===3&&!state.revealed')
        click('#plan2')
        click('#fast')
        assert ev('totals(log)')==checks['examples'][0]['scenarios'][2]
        with pg.expect_download() as download:
            click('#receipt')
        blob=download.value.path().read_bytes()
        assert blob[:8]==bytes.fromhex('89504e470d0a1a0a') and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#fund')
        widths()
        with pg.expect_download() as download:
            click('#export')
        data=json.loads(download.value.path().read_text())
        assert data['total']==ev('totals(log)') and data['log']==ev('log')
        assert [item['total'] for item in data['controls']]==checks['examples'][0]['scenarios']
        click('#test')
        capture('compare')
        widths()
        click('#try')
        pg.select_option('#season','2')
        assert ev("state.plan[2]===2")
        assert '-12' in sheet() and '+1' in sheet()
        widths()
        capture('fork')
        pg.select_option('#newPolicy','2')
        assert pg.is_disabled('#apply')
        pg.select_option('#newPolicy','3')
        click('#apply')
        assert ev('totals(log)')==checks['examples'][0]['edits'][2]
        reload()
        assert ev('state.revealed&&totals(log).loss===24')
        click('#undo')
        assert ev('!state.revealed&&d.t===10&&log.length===9')
        click('#fork')
        pg.select_option('#season','2')
        click('#apply')
        assert ev('state.plan.every(p=>p===2)&&!state.revealed')
        click('#sign')
        click('#finished')
        click('#close')
        click('#settings')
        pg.fill('#seed','0')
        click('#reset')
        assert pg.is_visible('#seed')
        click('#second')
        click('#reset')
        click('#fast')
        assert ev('totals(log)')==checks['examples'][1]['scenarios'][2]
        for invalid in ["'{bad'",'JSON.stringify({...state,plan:[-1]})',
                        'JSON.stringify({...state,revealed:false})','JSON.stringify({...state,seed:"<img>"})']:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('state.seed===5&&!state.revealed&&log.length===0')
        pg.close()

        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastTick===0')
        capture('mobile')
        for selector in ['#help','#bank2','#compare','#journal','#settings']:
            tap(selector)
            fits()
            tap('#close')
        tap('#plan3')
        tap('#sign')
        tap('#fast')
        assert pg.evaluate('totals(log)')==checks['examples'][0]['scenarios'][3]
        tap('#change')
        fits()
        tap('#cancel')
        tap('#undo')
        tap('#plan1')
        tap('#sign')
        assert pg.evaluate('state.plan.at(-1)===1')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#fast')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('totals(log).loss===36')
        browser.close()
    assert not errors,errors
    print('PASS: build, audit, desktop, touch, offline, weather, edits, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
