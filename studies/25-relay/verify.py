"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'relay.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-relay.test/play'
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
            pin_fit()
            violators=pg.evaluate("""[...document.querySelectorAll(
              'html,header,.board,#pins,article,aside,footer,dialog[open],.layout,table,#routes,.controls,#sheet'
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

        pg=tab(1312,844)
        ev=pg.evaluate
        click=pg.click
        def sheet():
            return pg.inner_text('#sheet')

        def pin_fit():
            pg.wait_for_function("document.querySelector('#art').width===(innerWidth<=620?360:720)")
            bad=pg.evaluate("""() => {
              const box=document.querySelector('#modal[open] #marks')||document.querySelector('#pins');
              const rect=box.getBoundingClientRect();
              const pts=[...box.querySelectorAll('.pin')].map(x=>x.getBoundingClientRect());
              return pts.length!==9 || pts.some((a,i)=>a.left<rect.left-2||a.right>rect.right+2||
                a.bottom>rect.bottom+2||pts.some((b,j)=>i!==j&&a.left<b.right&&a.right>b.left&&
                a.top<b.bottom&&a.bottom>b.top));
            }""")
            assert not bad,pg.viewport_size

        assert ev('game.seed===2789 && !closed && k===0 && view.rows.length===128')
        assert '74.4%' in pg.inner_text('#reports')
        assert pg.is_disabled('#poster')
        pg.wait_for_function('lastFrame>0')
        capture('poster')
        widths()
        click('#p3')
        assert '没有收费' in sheet() and ev('game.checks.length===0')
        click('#sources')
        assert '尚未确定' in sheet()
        click('#close')
        click('#why')
        assert '98.6%' in sheet() and '74.4%' in sheet()
        widths()
        capture('why')
        click('#advice2')
        assert '5.37' in sheet() and '4.87' in sheet() and '0.50' in sheet()
        assert '查 1 号岛' in sheet()
        capture('advice')
        click('#suggest')
        assert ev('view.rows.length===1 && active===439 && game.checks.length===1')
        assert '70.0%' in pg.inner_text('#reports')
        assert '-1' in pg.inner_text('#clock')
        reload()
        assert ev('active===439 && !closed && view.e/view.mass===.7')
        capture('trace')
        widths()
        click('#p1')
        assert '已花 1 枚' in sheet() and ev('game.checks.length===1')
        click('#close')
        click('#east')
        assert ev('closed.correct && closed.score===9 && log.length===1')
        capture('reveal')
        widths()
        click('#details')
        assert '25.6%' in sheet() and '70.0%' in sheet()
        click('#edit0')
        click('#independent')
        assert '98.6%' in sheet()
        click('#repeat')
        assert '70.0%' in sheet()
        widths()
        capture('remix')
        click('#m0')
        click('#m0')
        click('#m3')
        assert pg.is_disabled('#unite') and '同方向' in sheet()
        click('#clear')
        for i in [0,1,2]:
            click('#m'+str(i))
        click('#unite')
        assert '西 5' in sheet()
        click('#actual')
        assert '西 1' in sheet() and ev('closed.score===9 && log.length===1')
        click('#close')
        click('#ledger')
        with pg.expect_download() as download:
            click('#json')
        partial=json.loads(download.value.path().read_text())
        assert len(partial['rows'])==1 and partial['rows'][0]['east']==72
        click('#close')
        click('#next')
        assert ev('k===1 && view.target===0 && game.checks.length===0')
        click('#p0')
        assert ev('view.target===3')
        click('#p3')
        assert ev('game.checks.length===2 && view.e/view.mass===.3')
        capture('second')
        click('#auto')
        click('#run2')
        assert ev('done && closed && controls().length===4')
        assert ev('totals(log)')==checks['examples'][0]['result'][2]
        reload()
        assert ev('done && k===5')
        assert pg.is_disabled('#auto')
        click('#review')
        assert ev('controls()')==checks['examples'][0]['result']
        widths()
        capture('compare')
        click('#records')
        with pg.expect_download() as download:
            click('#json')
        report=json.loads(download.value.path().read_text())
        assert len(report['rows'])==6 and report['controls']==checks['examples'][0]['result']
        assert report['rows'][0]['sourceIslands']==[[1,2,3,5,6,8,9],[4],[7]]
        click('#close')
        with pg.expect_download() as download:
            click('#poster')
        blob=download.value.path().read_bytes()
        assert blob.startswith(bytes.fromhex('89504e470d0a1a0a')) and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#lab')
        assert '79.7%' in sheet() and '78.4%' in sheet() and '5.64' in sheet()
        pg.set_viewport_size(dict(width=1312,height=1130))
        capture('lab')
        pg.set_viewport_size(dict(width=1312,height=844))
        widths()
        click('#byVotes')
        for result in checks['rates']:
            click('#rate'+str(result['rate']))
            assert f"{100*result['voteTable'][5]['probabilityEast']:.1f}%" in sheet()
        assert '37.4%' in sheet() and ev('game.rate===70')
        capture('votes')
        click('#close')
        click('#again')
        pg.fill('#seed','0')
        click('#start')
        assert '请输入' in sheet()
        click('#other')
        click('#start')
        assert ev('game.seed===4 && view.east===72 && view.rows.length===128')
        click('#p0')
        assert ev('view.rows.length===37 && view.target===null')
        assert '91.6%' in pg.inner_text('#reports')
        capture('independent')
        click('#west')
        assert ev('closed.correct && closed.score===9')
        click('#reset')
        click('#confirm')
        click('#auto')
        click('#run0')
        assert ev('totals(log)')==checks['examples'][1]['result'][0]
        click('#settings')
        click('#rare')
        click('#start')
        assert ev('game.rate===90 && game.seed===57 && view.choice===-1')
        assert '62.6%' in pg.inner_text('#reports')
        click('#p0')
        assert '94.2%' in pg.inner_text('#reports')
        click('#west')
        assert ev('closed.score===9')
        for bad in ["'bad'","JSON.stringify({...game,checks:[0,1,2]})",
                    "JSON.stringify({...game,seed:0})","JSON.stringify({...game,rate:95})",
                    "JSON.stringify({...game,checks:[3]})","JSON.stringify({...game,log:[{choice:0,checks:[]}]})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('game.seed===2789 && !closed && k===0 && !game.checks.length')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastFrame===0 && $("art").width===360')
        capture('mobile')
        for selector in ['#help','#ledger','#lab','#settings','#auto','#why','#advice','#sourceList']:
            tap(selector)
            fits()
            tap('#close')
        tap('#p0')
        assert pg.evaluate('active===439')
        tap('#east')
        tap('#remix')
        tap('#independent')
        tap('#repeat')
        fits()
        tap('#close')
        tap('#next')
        tap('#auto')
        tap('#run1')
        assert pg.evaluate('done && closed && log[0].score===9')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#auto')
        pg.click('#run2')
        assert '仅本页' in pg.inner_text('#save')
        assert pg.evaluate('totals(log)')==checks['examples'][0]['result'][2]
        browser.close()
    assert not errors,errors
    print('PASS: build, audit, offline, desktop, touch, inference, fees, replay, storage, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
