"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'toll.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://pearl-toll.test/play'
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
              'html,header,.board,#metrics,article,aside,footer,dialog[open],.layout,table,#reports,#rates,#sheet'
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

        pg=tab(1312,872)

        def click(name):
            pg.click('#'+name)

        def ev(expr):
            return pg.evaluate(expr)

        def sheet():
            return pg.inner_text('#sheet')

        def adjust(name,n):
            pg.eval_on_selector('#'+name,"(el, v) => {el.value=v; el.dispatchEvent(new Event('input'))}",n)

        assert ev('game.tick===9 && ledger.gross===18 && end.total===220 && free.total===264')
        capture('poster')
        widths()
        click('edge0')
        assert '6 × 2' in sheet()
        click('try')
        assert '单独改道' in pg.inner_text('#title')
        click('close')
        click('gate')
        assert '238 贝' in sheet()
        click('run')
        assert pg.is_disabled('#prev')
        click('next')
        assert ev('replay.step===1')
        pg.wait_for_timeout(650)
        capture('replay')
        click('prev')
        click('switch')
        assert ev('game.origin===1 && replay.step===0')
        click('switch')
        click('close')
        click('curve')
        click('pickIncome')
        assert '4.5 贝' in sheet() and '18 贝' in sheet()
        capture('income')
        click('pickWorst')
        assert '7.5 贝' in sheet()
        click('pickTime')
        assert '208 船分钟' in sheet()
        capture('time')
        widths()
        click('apply')
        assert ev('game.tick===14 && end.total===208 && ledger.port===0')
        pg.wait_for_timeout(620)
        capture('fastest')
        click('inspect')
        assert '7 贝' in sheet()
        capture('tie')
        click('compare')
        assert '4 种稳定结果' in sheet() and '210' in sheet()
        capture('stability')
        click('origin1')
        assert ev('end.total===210 && game.origin===1')
        reload()
        assert ev('game.origin===1 && game.tick===14')
        click('lab')
        click('stable')
        click('safe')
        assert ev('game.tick===15 && end.total===208 && game.origin===1')
        click('lab')
        click('testA')
        click('p1')
        assert ev('end.total===210 && ledger.returned===14 && ledger.port===0')
        click('ruleGuide')
        assert '6.125' in sheet()
        capture('refunds')
        widths()
        click('bill')
        assert '1.75' in sheet() and '26.25' in sheet()
        click('ship0')
        pg.select_option('#ship','1')
        assert '6.125' in sheet()
        click('close')
        click('fastest')
        assert ev('game.tick===16 && end.total===208')
        click('p2')
        click('minus')
        click('minus')
        assert ev('game.tick===14 && end.total===208')
        click('lab')
        click('testB')
        click('wallet')
        assert '23.4' in sheet() and '22.8' in sheet() and '138 贝' in sheet()
        capture('ledger')
        click('close')
        pg.wait_for_timeout(650)
        capture('six')
        with pg.expect_download() as d:
            click('json')
        report=json.loads(d.value.path().read_text())
        assert report['spec']['n']==6 and report['ledger']['returned']==16
        assert report['price']==8 and report['quotes']['robust']['tick']==15
        assert report['trace'][-1]['counts']==[2,2,2]
        with pg.expect_download() as d:
            click('poster')
        image=d.value.path().read_bytes()
        assert image.startswith(bytes.fromhex('89504e470d0a1a0a')) and len(image)>50000
        if screens:
            (screens/'card.png').write_bytes(image)
        click('lab')
        click('testC')
        click('lab')
        click('stable')
        assert '4.5 贝' in sheet() and '118' in sheet()
        capture('half')
        click('safe')
        click('plus')
        assert ev('game.tick===10 && end.total===120 && quotes.rows[10].worst>cat.opt.total')
        click('settings')
        click('small')
        click('start')
        click('fastest')
        assert ev('game.tick===0 && end.total===68')
        assert pg.is_disabled('#minus')
        pg.focus('#fee')
        pg.keyboard.press('ArrowRight')
        assert ev('game.tick===1')
        for n in [2,16]:
            click('settings')
            adjust('setn',n)
            adjust('seta',1)
            adjust('seth',0)
            adjust('setc',24)
            pg.select_option('#origin','1')
            click('start')
            click('p1')
            pg.focus('#fee')
            pg.keyboard.press('End')
            assert pg.is_disabled('#plus')
            assert ev('game.tick===maxTick(s) && end.counts[2]===0')
            click('richest')
            fits()
            click('inspect')
            fits()
            click('close')
        for ex in checks['examples']:
            pg.evaluate('''e=>configure({...defaults,n:e.n},e.price*2,e.policy,0)''',ex)
            assert ev('end.counts')==ex['counts']
            assert ev('end.total')==ex['minutes']
            assert ev('ledger.port')==ex['port'] and ev('ledger.gross')==ex['gross']
            assert ev('ledger.fleet')==ex['fleet']
        click('exam')
        for j,price in enumerate(checks['solutions']):
            if j==1:
                reload()
                click('exam')
            assert '第 '+str(j+1)+' / 5' in pg.inner_text('#title')
            adjust('guess',price)
            click('submit')
            assert '选中了最低达标价' in sheet()
            if j<4:
                click('resume')
        assert '5 潮选中' in sheet()
        capture('exam')
        click('review2')
        assert ev('game.policy===1 && game.tick===16 && game.answers.length===5')
        click('exam')
        click('retry')
        click('submit')
        assert '最低达标价是 7 贝' in sheet()
        click('leave')
        for bad in ["'bad'","JSON.stringify({...game,tick:999})","JSON.stringify({...game,answers:[-1]})",
                    "JSON.stringify({...game,origin:2})","JSON.stringify({...game,spec:{...s,n:3}})",
                    "JSON.stringify({...game,policy:5})","JSON.stringify({...game,spec:{...s,a:4}})"]:
            ev('localStorage.setItem(key,'+bad+')')
            reload()
            assert ev('s.n===8 && game.policy===0 && game.tick===9 && !game.answers.length')
        pg.close()
        pg=tab(390,844,True)
        assert ev('lastFrame===0 && $("art").width===440')
        capture('mobile')
        for name in ['help','history','lab','settings','exam','curve','inspect','wallet','ruleGuide']:
            pg.tap('#'+name)
            fits()
            pg.tap('#close')
        pg.tap('#fastest')
        pg.tap('#p1')
        assert ev('game.tick===14 && ledger.returned===14')
        pg.tap('#p2')
        pg.tap('#richest')
        assert ev('game.tick===9 && ledger.port===0')
        pg.tap('#settings')
        pg.tap('#six')
        pg.tap('#start')
        pg.tap('#fastest')
        fits()
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        click('fastest')
        assert '仅本页' in pg.inner_text('#save') and ev('game.tick===14 && end.total===208')
        browser.close()
    assert not errors,errors
    print('PASS: offline build, independent audit, toll, rebates, starts, replay, trials, storage, desktop, touch, PNG and JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
