"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'legacy.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-legacy.test/play'
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'))

        def tab(w,h,touch=False):
            pg=browser.new_page(viewport=dict(width=w,height=h),has_touch=touch,
                                reduced_motion='reduce' if touch else 'no-preference')
            pg.set_default_timeout(8000)
            pg.on('pageerror',lambda err:errors.append(str(err)))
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
              [...document.querySelectorAll('article,.who,.actions,header,footer')].every(
                n=>n.scrollWidth<=n.clientWidth+1)"""),pg.viewport_size

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        def reload():
            pg.reload()
            pg.wait_for_function("document.body.dataset.ready==='yes'")

        def widths():
            old=pg.viewport_size
            for w in [320,360,390,590,591,768,845,846,1024,1280,1600]:
                pg.set_viewport_size(dict(width=w,height=820))
                fits()
            pg.set_viewport_size(old)

        pg=tab(1360,835)
        ev,click=pg.evaluate,pg.click
        assert ev('saved && state.seed===52 && state.turn && state.i===0')
        assert pg.is_disabled('#port1') and pg.is_disabled('#send')
        capture('poster')
        widths()
        click('#help')
        assert '浮标' in pg.inner_text('#sheet')
        pg.keyboard.press('Escape')
        click('#note0')
        assert '阿沫' in pg.inner_text('#title')
        assert pg.locator('tbody tr').count()==13 and not pg.locator('#toTrace').count()
        click('#close')
        click('#assign0-0')
        click('#assign0-1')
        assert ev('state.slots.join()==="-1,0"')
        click('#assign0-1')
        assert ev('state.slots.join()==="-1,-1"')
        click('#assign0-0')
        reload()
        assert pg.get_attribute('#assign0-0','aria-pressed')=='true' and pg.is_disabled('#send')
        click('#assign2-1')
        click('#send')
        assert ev('state.reading && real().lost===29')
        click('#rewrite')
        click('#assign1-0')
        click('#send')
        assert ev('real().lost===3 && state.choices[0]===3')
        reload()
        assert ev('state.reading && real().lost===3')
        capture('reply')
        widths()
        click('#trace2')
        assert '57' in pg.inner_text('#sheet') and pg.locator('tbody tr').count()==12
        assert '撒网' in pg.locator('tbody tr').filter(has_text='57*').inner_text()
        capture('trace')
        widths()
        click('#day57')
        assert '6.73' in pg.inner_text('#sheet') and '6.65' in pg.inner_text('#sheet')
        assert '87' in pg.inner_text('#sheet') and '试得少' in pg.inner_text('#sheet')
        capture('decision')
        widths()
        click('#backTrace')
        click('#toNote')
        click('#toTrace')
        click('#close')
        click('#trace1')
        pg.locator('.day').first.click()
        assert '木牌刻着' in pg.inner_text('#sheet')
        click('#close')
        click('#forward')
        for i,(wood,paper) in enumerate([(2,0),(0,1),(1,0)],1):
            assert ev('state.i')==i
            if i==3:
                click('#note1')
                assert pg.inner_text('#sheet').count('*')==3
                click('#close')
            click(f'#assign{wood}-0')
            click(f'#assign{paper}-1')
            click('#send')
            click('#forward')
        assert '13 份' in pg.inner_text('#sheet') and '1 / 1296' in pg.inner_text('#sheet')
        capture('comparison')
        widths()
        with pg.expect_download() as data:
            click('#data')
        result=json.loads(data.value.path().read_text(encoding='utf-8'))
        assert result['choices']==[3,4,0,2]
        assert result['stats']==checks['example52']['shifted']
        assert result['oppositeRegime']==checks['example52']['stableSameChoices']
        assert sum(len(i['report']['events']) for i in result['islands'])==144
        with pg.expect_download() as img:
            click('#image')
        png=img.value.path().read_bytes()
        assert png[:8]==bytes.fromhex('89504e470d0a1a0a')
        assert int.from_bytes(png[16:20],'big')==1360 and int.from_bytes(png[20:24],'big')==1060
        if screens:
            (screens/'card.png').write_bytes(png)
        click('#again0')
        assert ev('state.i===0 && !state.reading && planIndex()===3')
        click('#assign0-0')
        click('#send')
        click('#log')
        click('#result')
        assert '39 份' in pg.inner_text('#sheet')
        click('#book')
        click('#reset')
        click('#cancel')
        click('#visit2')
        assert ev('state.i===2 && state.reading')
        click('#log')
        click('#reset')
        pg.fill('#seed','0')
        click('#confirm')
        assert ev('state.choices.length===4 && panel.open')
        pg.fill('#seed','9999')
        pg.uncheck('#turn')
        click('#confirm')
        reload()
        assert ev('!state.turn && state.seed===9999 && !state.choices.length && !state.reading')
        ev("localStorage.setItem(KEY,'{')")
        reload()
        assert ev('state.seed===52 && state.turn')
        ev('localStorage.setItem(KEY,JSON.stringify({...state,choices:[6]}))')
        reload()
        assert ev('state.choices.length===0')
        pg.close()
        pg=tab(390,844,True)
        tap=pg.tap
        assert pg.evaluate('still.matches')
        fits()
        tap('#note1')
        fits()
        tap('#close')
        for wood,paper in [(1,2),(2,0),(0,1),(1,0)]:
            tap(f'#assign{wood}-0')
            tap(f'#assign{paper}-1')
            tap('#send')
            fits()
            tap('#trace0')
            fits()
            pg.locator('.day').last.tap()
            fits()
            tap('#close')
            tap('#forward')
        fits()
        capture('mobile')
        assert '13 份' in pg.inner_text('#sheet')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.set_content(html)
        assert pg.evaluate('!saved && state.seed===52')
        pg.click('#log')
        assert '未允许存档' in pg.inner_text('#sheet')
        browser.close()
    assert not errors,errors
    print('OK: reproducible HTML & audit, desktop & touch, rank, rewrite, storage, JSON & PNG, no external requests')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
