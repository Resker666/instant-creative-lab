"""Check the actual offline game in Chromium with desktop and touch input."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE,page


def verify(screens):
    html=(HERE/'academy.html').read_text(encoding='utf-8')
    assert page()==html,'Run build.py first'
    checks=json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert checks==json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    url='https://tide-academy.test/play'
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
             (!dlg.open || dlg.scrollWidth<=dlg.clientWidth+1)"""),pg.viewport_size

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        pg=tab(1360,820)
        click,ev=pg.click,pg.evaluate
        assert ev('saved && !playing && state.day===8 && r.model===0 && r.solo===2')
        assert '林泉' in pg.inner_text('#entry')
        capture('poster')
        click('#why')
        assert '累计送来 2 份' in pg.inner_text('#sheet')
        assert pg.locator('tbody tr').count()==5
        capture('why')
        click('#receipt')
        assert '实际' not in pg.inner_text('#title')
        assert '收获 8 份' in pg.inner_text('#sheet')
        pg.keyboard.press('Escape')
        click('#ref')
        assert '林泉 · 第 4 天' in pg.inner_text('#title')
        assert '收获 9 份' in pg.inner_text('#sheet')
        click('[data-jump="4"]')
        assert ev('state.selected===2 && state.day===4')
        pg.keyboard.press('1')
        pg.locator('#day').fill('8')
        click('#memory')
        assert pg.locator('[data-read]').count()==8
        click('[data-read="7"]')
        click('#older')
        assert pg.locator('[data-read]').count()==7
        click('#close')
        click('#teach');click('#do2')
        assert '减少 13 份' in pg.inner_text('#sheet')
        assert ev("r.action===2 && r.harvest===3 && summary(log).lost===68")
        click('[data-jump="10"]')
        assert ev('state.day===10 && r.action===0 && r.harvest===8 && standard[3][9].records[0].harvest===0')
        pg.reload()
        assert ev('state.day===10 && state.orders[7][0]===2 && !playing')
        click('#compare')
        capture('comparison')
        with pg.expect_download() as download:
            click('#export')
        report=json.loads(download.value.path().read_text(encoding='utf-8'))
        assert report['state']==ev('state')
        assert report['comparison'][3]['total']==checks['example']['original']
        assert report['timeline'][7]['records'][0]['harvest']==3
        assert len(report['timeline'])==60 and len(report['comparison'])==4
        click('[data-jump="8"]')
        click('#teach');click('#doAuto');click('#close')
        assert ev("JSON.stringify(log)===JSON.stringify(standard[3])")
        print('OK: personal diary, source, commissioning, propagation, save, export and undo',flush=True)

        pg.keyboard.press('2')
        pg.locator('#day').fill('31')
        capture('shift')
        click('#x12');click('#play')
        pg.wait_for_function("state.day>=33")
        click('#help')
        frozen=ev('state.day')
        pg.wait_for_timeout(400)
        assert ev('state.day')==frozen
        click('#close')
        assert ev('playing')
        pg.locator('#day').fill('59')
        click('#step')
        assert ev('state.day===60 && !playing')
        click('#play')
        pg.wait_for_function('state.day>=2 && state.day<15')
        click('#play')
        click('#new');click('#mode0')
        pg.fill('#seed','0');click('#begin')
        assert ev('dlg.open && state.seed===8')
        pg.fill('#seed','501');click('#begin')
        assert ev('state.seed===501 && state.day===1 && r.action===r.tide && state.mode===0')
        ev("localStorage.setItem(KEY,JSON.stringify({...state,orders:Array(60).fill([7,1,0,1])}))")
        pg.reload()
        assert ev("state.day===8 && state.seed===8 && state.mode===3")
        pg.close()
        print('OK: autoplay, day limit, restart, mode, invalid state',flush=True)
        pg=tab(390,844,True)
        tap=pg.tap
        capture('mobile')
        tap('#person3')
        tap('#teach')
        tap('#do1')
        tap('#close')
        assert pg.evaluate('state.selected===3 && state.orders[7][3]===1')
        tap('#compare')
        capture('phonebook')
        for w in [320,375,390,625,680,681,768,901,1024,1280,1600]:
            pg.set_viewport_size(dict(width=w,height=800))
            fits()
            tap('#close')
            fits()
            tap('#compare')
        pg.close()
        pg=browser.new_page()
        pg.on('pageerror',lambda err:errors.append(str(err)))
        pg.context.set_offline(True)
        pg.set_content(html)
        assert pg.evaluate('!saved && state.day===8')
        pg.click('#step')
        assert pg.evaluate('state.day===9')
        browser.close()
    assert not errors,errors
    print('OK: touch, viewport widths and storage denied')


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--screens',type=Path)
    verify(cli.parse_args().screens)
