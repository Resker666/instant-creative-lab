"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'glyph.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-glyph.test/play'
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
            assert pg.evaluate("""document.documentElement.scrollWidth<=innerWidth &&
               (!panel.open || panel.scrollWidth<=panel.clientWidth+1) &&
               [...document.querySelectorAll('header,.panes,article,aside,nav,.result,#letter .sealrow,footer')].every(
                  n=>n.scrollWidth<=n.clientWidth+2)"""),(pg.viewport_size,pg.evaluate("""
                  [...document.querySelectorAll('header,.panes,article,aside,nav,.result,#letter .sealrow,footer,#panel')].map(
                   n=>[n.tagName,n.clientWidth,n.scrollWidth])"""))

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,480,620,621,768,940,941,1050,1131,1280,1550]:
                pg.set_viewport_size(dict(width=w,height=800))
                fits()
            pg.set_viewport_size(old)

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'),full_page=True)

        def reload():
            pg.reload()
            pg.wait_for_function("document.body.dataset.ready==='yes'")

        pg=tab(1360,832)
        click,ev=pg.click,pg.evaluate
        assert ev("saved && world.seed===9 && night.day===1 && letter.made===1 && letter.recipe===0")
        capture('poster')
        widths()
        click('#help')
        assert '四封信' in pg.inner_text('#sheet')
        pg.keyboard.press('Escape')
        click('#why1')
        assert '环角' in pg.inner_text('#heading')
        assert '帆布' in pg.inner_text('#sheet')
        capture('why')
        widths()
        click('#origin')
        assert pg.locator('tbody tr').count()==8
        click('#lookup')
        assert '四岛字簿'==pg.inner_text('#heading')
        widths()
        click('#writes')
        assert pg.locator('.sample').count()==20
        click('#readings')
        click('#entry6')
        click('#close')
        click('#tag1')
        assert ev('letter.made===0 && night.right===3 && state.pick===1')
        click('#route1')
        click('#tag0')
        assert ev('state.pick===2 && night.letters[0].made===1')
        click('#tag0')
        assert ev('state.pick===-1')
        click('#route0')
        click('#tag1')
        reload()
        assert ev("state.pick===1 && letter.made===0")
        click('#send')
        assert ev("log.length===1 && state.pick===-1 && log[0].hits===7")
        click('#journal')
        click('#drop0')
        assert '少做对 1 件' in pg.inner_text('#sheet')
        click('#return')
        click('#night0')
        assert ev('reading() && state.view===0 && night.day===1')
        click('#overview')
        click('#undo')
        assert ev("state.pick===1 && log.length===0")
        click('#send')
        click('#auto')
        assert ev('finished() && log.length===12')
        assert ev('state.moves')==checks['example9']['moves']
        assert ev('stats(log)')==checks['example9']['stats']
        assert pg.locator('tbody tr').count()==15
        assert '34 / 48' in pg.inner_text('#sheet')
        widths()
        with pg.expect_download() as pic:
            click('#cover')
        png=pic.value.path().read_bytes()
        assert png[:8]==bytes.fromhex('89504e470d0a1a0a')
        assert int.from_bytes(png[16:20],'big')==1360 and int.from_bytes(png[20:24],'big')==1190
        if screens:
            (screens/'page.png').write_bytes(png)
        with pg.expect_download() as doc:
            click('#download')
        data=json.loads(doc.value.path().read_text(encoding='utf-8'))
        assert len(data['log'])==12 and len(data['modes'])==7
        assert data['counterfactuals'][0]['other']==checks['example9']['withoutFirst']
        assert data['counterfactuals'][0]['diff']==6
        assert len(data['counterfactuals'][0]['changed'])==21
        assert data['counterfactuals'][-1]['diff']==-1
        click('#drop7')
        assert '多做对 1 件' in pg.inner_text('#sheet')
        assert pg.locator('tbody tr').count()==3
        capture('effect')
        click('#end')
        click('#drop0')
        assert pg.locator('tbody tr').count()==21
        assert '少做对 6 件' in pg.inner_text('#sheet')
        widths()
        click('#past1')
        assert ev('state.view===2 && letter.from===0 && letter.made===2')
        click('#glyph0')
        assert '第 1 夜' in pg.inner_text('#sheet')
        click('#close')
        click('#next')
        click('#previous')
        click('#overview')
        click('#last')
        assert ev('night.day===9 && night.pick===-1')
        assert not pg.locator('#tag0').count()
        click('#dict')
        click('#writes')
        capture('writing')
        widths()
        click('#earlier')
        click('#later')
        click('#close')
        click('#undo')
        assert ev('state.moves.length===7 && !reading() && night.day===8')
        click('#tag1')
        click('#send')
        assert ev('stats(log).right===35')
        click('#close')
        click('#journal')
        click('#new')
        pg.fill('#seed','0')
        click('#confirm')
        assert ev('panel.open && world.seed===9')
        click('#cancel')
        click('#new')
        pg.fill('#seed','9999')
        click('#confirm')
        reload()
        assert ev('!reading() && world.seed===9999 && night.day===1')
        ev("localStorage.setItem(KEY,'{')")
        reload()
        assert ev('world.seed===9')
        ev("localStorage.setItem(KEY,JSON.stringify({...state,moves:[8]}))")
        reload()
        assert ev('!log.length && night.day===1')
        pg.close()

        pg=tab(390,844,True)
        tap=pg.tap
        fits()
        assert pg.evaluate('still.matches')
        capture('mobile')
        tap('#tag1')
        tap('#send')
        tap('#auto')
        fits()
        tap('#drop0')
        fits()
        tap('#return')
        tap('#night0')
        tap('#dict')
        fits()
        tap('#writes')
        fits()
        tap('#close')
        tap('#overview')
        assert '34 / 48' in pg.inner_text('#sheet')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        pg.click('#journal')
        assert '无法存档' in pg.inner_text('#sheet')
        browser.close()
    assert not errors,errors
    print('PASS: rebuild, audit, desktop, touch, restore, four islands, replay, independent nights, PNG & JSON')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
