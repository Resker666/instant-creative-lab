"""Exercise the bundled game through browser controls. Python Playwright and Chromium."""
from pathlib import Path
from time import monotonic
from shutil import which
from playwright.sync_api import sync_playwright
from build import HERE, page
import argparse
import json
import subprocess

URL='https://watch.test/island'
def test(screens=None):
    start=monotonic()
    html=(HERE/'watch.html').read_text(encoding='utf-8')
    assert html==page(), 'Rebuild the bundled game first'
    assert json.loads((HERE/'checks.json').read_text())==json.loads(
        subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'))
        def new_tab(w,h,touch=False):
            pg=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce',has_touch=touch)
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
            pg.route('**/*',lambda route:route.fulfill(body=html,content_type='text/html; charset=utf-8')
                     if route.request.url==URL else (errors.append(route.request.url),route.abort()))
            pg.goto(URL)
            pg.wait_for_function('document.body.dataset.ready==="yes"')
            pg.context.set_offline(True)
            return pg
        pg=new_tab(1024,680)
        ev=pg.evaluate
        def snap(name):
            if screens:
                pg.screenshot(path=str(screens/(name+'.png')))
        def press(name):
            pg.get_by_role('button',name=name,exact=True).first.click()
        def click_pin(name):
            pg.locator('#markers button[title="前往'+name+'"]').click()
        def wait(condition):
            pg.wait_for_function(condition,timeout=30000)
        def consult(name,condition):
            pg.keyboard.press('m')
            pg.locator('#chart').wait_for()
            pg.locator('.mapPin').filter(has_text=name).click()
            wait(condition)
        snap('start')
        pg.click('#sound')
        assert ev("!muted && audioCtx.state==='running'")
        pg.click('#sound')
        assert ev('muted')
        pg.mouse.click(495,510)
        wait('s.travel>0 && !s.path.length')
        pg.mouse.move(250,350);pg.mouse.down();pg.mouse.move(356,357);pg.mouse.up()
        assert ev('view.yaw!==0')
        pg.keyboard.press('r')
        assert ev('view.yaw===0')
        pg.keyboard.down('ArrowUp')
        wait('s.pos[1]>-8.5')
        pg.keyboard.up('ArrowUp')
        assert ev('s.pos[1]>-8.5')
        click_pin('守塔人')
        wait('panel==="keeper"')
        snap('keeper')
        press('船上还有谁？')
        press('回到岔路口')
        print('Movement, audio, orbit, keeper and dialogue passed',flush=True)
        for key,name in [('post','红邮筒'),('bell','西岬风钟'),('flag','旧旗箱')]:
            consult(name,'panel==="'+key+'"')
            press('继续探索')
            print(key,ev('s.pos'),flush=True)
        assert ev('s.found.length===3')
        pg.reload()
        wait('gameReady && s.found.length===3 && s.talked')
        consult('灯塔入口','s.inside && !panel')
        snap('room')
        click_pin('配光台')
        wait('panel==="light"')
        for _ in range(3):pg.locator('.pad').first.click()
        assert ev("s.signal==='...' && permitted(s).length===1")
        press('重输')
        for i in [0,0,1]:pg.locator('.pad').nth(i).click()
        assert ev("s.signal==='..-' && permitted(s).length===3")
        press('重放灯号')
        snap('console')
        press('升起旧船旗')
        wait('panel==="end"')
        snap('reunion')
        assert ev("s.seen.includes('reunion')")
        press('再值一夜')
        print('Navigation, local restore, code retry and reunion passed',flush=True)
        for signal,choice in [(True,'引船进港'),(False,'点常明灯，等天亮')]:
            pg.keyboard.press('e')
            wait('s.inside && !panel')
            click_pin('配光台')
            wait('panel==="light"')
            if signal:
                for i in [0,0,1]:pg.locator('.pad').nth(i).click()
            press(choice)
            wait('panel==="end"')
            press('再值一夜')
        assert ev("s.seen.length===3 && gl.getError()===gl.NO_ERROR && !gl.isContextLost()")
        pg.click('#help');press('清除记录');press('确认清除')
        assert ev("s.seen.length===0 && !s.talked")
        print('All endings and explicit progress reset passed',flush=True)
        pg.close()
        pg=new_tab(390,844,True)
        snap('phone')
        assert pg.evaluate("document.documentElement.scrollWidth===innerWidth")
        pad=pg.locator('#stick').bounding_box()
        x,y=pad['x']+pad['width']/2,pad['y']+pad['height']/2
        pg.mouse.move(x,y);pg.mouse.down();pg.mouse.move(x,y-37)
        wait('s.pos[1]>-8.5')
        pg.mouse.up()
        pg.locator('#journal').tap()
        pg.locator('.mapPin').filter(has_text='灯塔入口').tap()
        wait('s.inside && !panel')
        pg.locator('#markers button[title="前往返回海岛"]').tap()
        wait('!s.inside && !panel')
        assert not errors,errors
        print('Narrow layout, joystick, touch map and exit passed',browser.version,'time',round(monotonic()-start,1),flush=True)
        browser.close()

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('--screens',type=Path)
    test(arg.parse_args().screens)
