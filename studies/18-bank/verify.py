"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'bank.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    assert '#art{width:100%}' in html and 'node:assert' not in html
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-bank.test/play'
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
              'html,header,.board,#clients,article,aside,footer,dialog[open],.pick,table,.dates,#sheet'
            )].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.tagName,n.id,n.clientWidth,n.scrollWidth])""")
            assert not violators,(pg.viewport_size,violators)

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,590,620,621,768,800,801,920,981,1120,1250,1550]:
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
        assert ev('today.day===6&&today.start.ask===32&&today.start.ready===19')
        assert ev('today.deferred===13&&today.equity===9&&today.queue[0].i===3')
        pg.wait_for_function('lastTick>0')
        capture('poster')
        widths()
        for selector in ['#help','#accounts','#bills','#plans','#new','#who0','#who1','#who2','#who3']:
            click(selector)
            fits()
            click('#close')
        click('#queue')
        assert '南星' in sheet() and '集中提款' in sheet()
        click('#auditDay')
        assert '净值为正' in sheet()
        capture('ledger')
        widths()
        click('#close')
        click('#paths')
        widths()
        capture('forecast')
        click('#pick2')
        assert ev('today.deferred===1&&today.equity===5')
        click('#opt1')
        assert ev('today.deferred===0&&today.cash===7&&today.liability===22')
        reload()
        assert ev('today.aid===1&&game.pending.aid===1')
        click('#reset')
        click('#next')
        assert ev('today.day===7&&today.deferred===4&&today.closed===7')
        click('#undo')
        click('#fast')
        assert ev('done&&report(log).profit===9&&report(log).closed===7')
        widths()
        capture('ending')
        with pg.expect_download() as download:
            click('#card')
        blob=download.value.path().read_bytes()
        assert blob[:8]==bytes.fromhex('89504e470d0a1a0a') and len(blob)>50000
        if screens:
            (screens/'card.png').write_bytes(blob)
        click('#shift')
        assert '锁定前三天借据' in sheet()
        click('#fixed')
        widths()
        capture('timing')
        click('#try6')
        assert '准时兑付' in sheet()
        click('#back')
        click('#try6')
        click('#apply')
        assert ev('game.rumor===6&&report(log).wait===0&&report(log).profit===9')
        reload()
        assert ev('done&&report(log).lent===48')
        click('#new')
        click('#demo')
        click('#opt1')
        click('#fast')
        assert ev('report(log).profit===10&&report(log).wait===0')
        click('#journal')
        widths()
        with pg.expect_download() as download:
            click('#book')
        book=json.loads(download.value.path().read_text())
        assert book['cal']['seed']==302 and book['result']['borrowed']==6
        assert book['log'][11]['start']['repay']==22
        click('#day6')
        click('#rewind')
        assert ev('today.aid===1&&today.day===6')
        click('#opt2')
        click('#fast')
        assert ev('report(log).profit===3&&report(log).wait===1')
        click('#retry')
        assert ev('today.day===6&&today.aid===2')
        click('#compare')
        click('#try0')
        assert '跳过手动指令' in sheet()
        click('#close')
        assert ev('today.aid===2')
        click('#new')
        click('#sale')
        click('#fast')
        assert ev('report(log).unpaid===3&&log.at(-1).equity===-3')
        assert '期末仍有欠款' in pg.inner_text('#desk')
        click('#new')
        click('#windfall')
        assert ev('today.day===6&&today.start.credit===5')
        click('#paths')
        click('#pick0')
        click('#fast')
        assert ev('report(log).wait===0&&report(log).profit===13')
        click('#new')
        pg.fill('#seed','0')
        click('#begin')
        assert '整数' in pg.inner_text('#warning')
        pg.fill('#seed','302')
        pg.select_option('#rumor','0')
        pg.select_option('#plan','1')
        click('#begin')
        assert ev('cal.rumor===0&&game.p===1&&today.day===1')
        click('#opt2')
        assert ev('today.issued.value===16')
        for n in range(1,13):
            assert ev('today.day')==n
            click('#next')
        assert ev('done&&log.length===12')
        for invalid in ["'{bad'",'JSON.stringify({...game,pending:{aid:4,lend:1}})',
                        'JSON.stringify({...game,seed:"<img>"})']:
            ev('localStorage.setItem(key,'+invalid+')')
            reload()
            assert ev('today.day===6&&cal.seed===302&&game.p===2')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('lastTick===0')
        capture('mobile')
        for selector in ['#help','#paths','#who1','#accounts','#compare','#plans','#why','#journal','#queue','#new']:
            tap(selector)
            fits()
            tap('#close')
        tap('#opt1')
        tap('#fast')
        assert pg.evaluate('report(log).profit===10')
        tap('#shift')
        tap('#fixed')
        tap('#try5')
        fits()
        tap('#apply')
        assert pg.evaluate('report(log).closed===7')
        tap('#new')
        tap('#sale')
        tap('#fast')
        assert pg.evaluate('report(log).unpaid===3')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#fast')
        assert '无法存档' in pg.inner_text('#status')
        browser.close()
    assert not errors,errors
    print('PASS: rebuild, audit, desktop, touch, offline, queue, reports, replay, timing, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
