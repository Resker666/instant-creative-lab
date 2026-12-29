"""Check the compiled page, rule audit and interaction paths in offline Chromium."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE, page


def verify(screens=None):
    html = (HERE/'echo.html').read_text(encoding='utf-8')
    assert html == page(), 'Rebuild echo.html first'
    report = json.loads((HERE/'checks.json').read_text(encoding='utf-8'))
    assert report == json.loads(subprocess.check_output(['node','audit.cjs'],cwd=HERE))
    errors = []
    url = 'https://echo.test/play'
    if screens:
        screens.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'))

        def tab(width,height,touch=False):
            pg = browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,
                                  reduced_motion='reduce' if touch else 'no-preference')
            pg.set_default_timeout(6000)
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            # Only the document can be served, including on refresh. No live host.
            pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')
                     if r.request.url==url else (errors.append(r.request.url),r.abort()))
            pg.goto(url)
            pg.wait_for_function("document.body.dataset.ready==='yes'")
            pg.context.set_offline(True)
            return pg

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        def fits():
            assert pg.evaluate("""document.documentElement.scrollWidth<=innerWidth &&
                (!dlg.open || dlg.scrollWidth<=dlg.clientWidth+1)""")

        pg=tab(1360,820)
        click,ev=pg.click,pg.evaluate
        assert ev("saved && stage==='ask' && s.picks.length===0")
        fits()
        capture('poster')
        click('#help')
        assert '两边' in pg.inner_text('#sheet')
        pg.keyboard.press('Escape')
        click('#book')
        assert '空的' in pg.inner_text('#sheet')
        click('#close')
        example=report['example']
        assert example['choices']==[2,1,2,1,1,2] and example['broadcastNights']==[1,3]
        click('#pick1')
        assert ev("stage==='mail' && deliveries.length===2 && !data.stories[0][2].heard")
        capture('letters')
        click('#npc2')
        assert '途中' in pg.inner_text('#sheet') and '呼救' not in pg.inner_text('#sheet')
        click('#close')
        click('#npc1')
        assert '救起渔人' not in pg.inner_text('#sheet')
        assert '红帆号却没出港' in pg.inner_text('#sheet')
        pg.reload()
        assert ev("stage==='mail' && s.picks[0]===1 && saved")
        click('#next')
        pg.reload()
        assert ev("stage==='ask' && current===1 && !review")
        click('#pick0')
        click('#npc2')
        routes=pg.inner_text('#sheet')
        assert '阿沫 → 麦穗 → 林泉' in routes and '阿沫 → 云锦 → 林泉' in routes
        assert '两路同源，只计一次' in routes
        click('[data-story="0"]')
        assert ev('!s.air.length && data.stories[0][2].value===-1')
        assert '广播后会说' in pg.inner_text('#sheet')
        fits()
        capture('relay')
        click('#send')
        assert ev('s.air.length===1 && data.stories[0][2].value===2 && onAir')
        assert '最初的评价 -1' in pg.inner_text('#sheet')
        assert not pg.locator('#send').count()
        click('#back')
        click('#restart')
        click('#cancel')
        pg.reload()
        assert ev('s.air[0].tick===2 && data.stories[0][2].via.length===2')
        print('OK: clipping, two paths, preview, correction, saves and cancel',flush=True)
        for choice in example['choices'][2:]:
            click('#next')
            click('#pick'+str(choice-1))
            fits()
        assert ev('!data.stories[5][3].heard')
        click('#next')
        assert ev("stage==='vote' && data.stories[5][3].via.length===2")
        click('#prepare')
        click('[data-story="2"]')
        click('#send')
        click('#close')
        pg.reload()
        assert ev('s.air.length===2 && s.air[1].tick===7 && data.crew.length===4')
        click('#book')
        click('[data-story="3"]')
        assert not pg.locator('#send').count()
        click('#close')
        click('#vote')
        assert ev("s.finished && stage==='end' && data.crew.length===4")
        assert '四岛同航' in pg.inner_text('#desk')
        capture('ending')
        click('#compare')
        assert pg.inner_text('#trialName').startswith('四岛同航')
        assert pg.is_disabled('#try1')
        capture('comparison')
        click('#try0');click('#try2')
        assert pg.inner_text('#trialName').startswith('两个人的航线')
        click('#try5')
        assert ev('s.air[0].id===0 && s.air[1].id===2')
        with pg.expect_download() as download:
            click('#export')
        log=json.loads(download.value.path().read_text(encoding='utf-8'))
        assert log['state']==ev('s')
        assert log['nights'][0]['listeners'][2]['paths']==['阿沫 → 麦穗 → 林泉','阿沫 → 云锦 → 林泉']
        assert len(log['comparison'])==4
        assert log['comparison'][0]['scores']==example['withBroadcast']['scores']
        assert log['comparison'][1]['scores']==example['noBroadcast']['scores']
        assert log['comparison'][2]['scores']==example['witnessOnly']['scores']
        assert log['comparison'][3]['scores']==example['allRoutesFull']['scores']
        pg.reload()
        assert ev("saved && s.finished && data.crew.length===4")
        click('#again');click('#reset')
        assert ev("!s.finished && !s.picks.length && !s.air.length && stage==='ask'")
        ev("""localStorage.setItem(KEY, JSON.stringify({state:{picks:[],air:[{id:0,tick:7}],
               dawn:true,finished:true},review:true}))""")
        pg.reload()
        assert ev("stage==='ask' && s.air.length===0 && !review")
        pg.close()
        print('OK: dawn, budget, vote, alternative broadcasts, export and reset',flush=True)

        pg=tab(390,844,True)
        tap=pg.tap
        capture('mobile')
        tap('#pick1');tap('#listen')
        fits()
        capture('phoneBook')
        tap('#send');tap('#close')
        assert pg.evaluate('data.stories[0][2].complete && !data.stories[0][2].heard')
        tap('#next');tap('#pick1');tap('#npc2')
        assert '先收到广播' in pg.inner_text('#sheet')
        assert pg.evaluate('data.stories[0][2].value===2')
        tap('#close')
        for k in [0,0,1,1]:
            tap('#next');tap('#pick'+str(k))
        tap('#listen')
        assert '那几户人多等的一夜' in pg.inner_text('#sheet')
        assert pg.evaluate('preview(s,5).scores[0]===data.scores[0]-2')
        tap('#close');tap('#next');tap('#vote');tap('#compare')
        fits()
        tap('#try1')
        assert pg.is_disabled('#try4')
        tap('#close')
        for width in [320,375,580,690,768,881,1024,1440]:
            pg.set_viewport_size({'width':width,'height':730})
            fits()
            tap('#compare')
            fits()
            tap('#close')
        pg.close()
        # Verify a storage-denied session can progress without persistence.
        pg=browser.new_page()
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.context.set_offline(True)
        pg.set_content(html)
        assert pg.evaluate('!saved && stage==="ask"')
        pg.click('#pick0')
        assert pg.evaluate('stage==="mail"')
        browser.close()
    assert not errors,errors
    print('OK: touch, early broadcast, negative response, widths and memory-only mode')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path)
    verify(parser.parse_args().screens)
