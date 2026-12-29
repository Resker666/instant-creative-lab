"""Offline end-to-end tests of the actual generated game, including play and export."""
from pathlib import Path
from shutil import which
import argparse
import json
import struct
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE, page


def verify(screens):
    html = (HERE/'pact.html').read_text(encoding='utf-8')
    assert html == page(), 'Run build.py first'
    assert json.loads((HERE/'checks.json').read_text()) == json.loads(
        subprocess.check_output(['node','audit.cjs'], cwd=HERE))
    errors = []
    url = 'https://pact.test/story'

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'))

        def tab(w,h,touch=False):
            pg = browser.new_page(viewport={'width':w,'height':h},has_touch=touch,
                                  reduced_motion='reduce' if touch else 'no-preference')
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
            pg.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8')
                     if r.request.url==url else (errors.append(r.request.url),r.abort()))
            pg.goto(url)
            pg.wait_for_function("document.body.dataset.ready==='yes'")
            pg.context.set_offline(True)
            return pg

        def capture(name):
            if screens:
                pg.screenshot(path=screens/(name+'.png'))

        pg=tab(1360,820)
        click,ev=pg.click,pg.evaluate
        capture('poster')
        assert ev("saved && !s.days.length")
        click('#help');pg.keyboard.press('Escape')
        click('#why')
        assert '铜灯' in pg.inner_text('#speech')
        click('#again')
        click('#promise')
        pg.keyboard.press('2')
        click('#promise')
        click('#plan')
        assert '阿沫' in pg.inner_text('#warning')
        assert ev('selected.length===1 && selected[0]===1')
        capture('choice')
        click('#depart')
        click('#npc0')
        assert '等不到' in pg.inner_text('#relation')
        pg.reload()
        assert ev('saved && s.receipt && mem[0].debt.day===1')
        click('#next')
        assert '第 1 晚' in pg.inner_text('#speech')
        click('#repair')
        click('#depart')
        click('#next')
        assert '备用风灯' in pg.inner_text('#speech')
        pg.keyboard.press('m')
        click('#compare')
        assert '爹的铜灯' in pg.inner_text('#comparison')
        assert '第 1 晚' in pg.inner_text('#history')
        assert '补送了第 1 晚欠下的灯油' in pg.inner_text('#history')
        assert 'undefined' not in pg.inner_text('body')
        capture('memory')
        with pg.expect_download() as download:
            click('#export')
        exported=json.loads(download.value.path().read_text())
        assert exported['game']==ev('s')
        assert exported['people'][0]['events'][1]['text']=='补送了第 1 晚欠下的灯油'
        click('#new')
        click('#no')
        assert ev('s.days.length===2')
        click('#book');click('#new');click('#yes')
        assert ev('saved && s.days.length===0')
        print('Passed two promises, missed shipment, repair, recall, saved replay, control and JSON',flush=True)
        for ids in [[0],[0],[1,2],[1],[2],[3],[3]]:
            for i in ids:
                click('#npc'+str(i));click('#promise')
            click('#sail')
            if len(ids)==2:
                for i in ids:
                    click('#slot'+str(i))
                assert '阿沫' in pg.inner_text('#routeHint')
            click('#depart')
            if len(ids)==2:
                assert ev('mem[0].helped.to===2 && mem[2].first.helper===0')
                click('#npc0')
                capture('helper')
            click('#next')
        assert ev('ending() && mem.every(m=>m.friend)')
        capture('festival')
        click('#card')
        for i in range(4):
            with pg.expect_download() as shot:
                click('#png')
            file=shot.value.path().read_bytes()
            assert file[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',file[16:24])==(1200,900)
            if screens:
                (screens/(pg.inner_text('#title')+'.png')).write_bytes(file)
            click('#otherCard')
        click('#close')
        pg.reload()
        assert ev('ending() && saved')
        pg.close()
        print('Passed festival, friend escort, four PNG postcards and final reload',flush=True)
        pg=tab(390,844,True)
        capture('mobile')
        for query in ['#decline','#npc2','#promise','#sail','#depart','#next','#npc0']:
            pg.tap(query)
        assert '没去码头等' in pg.inner_text('#speech')
        assert not pg.evaluate('mem[0].debt')
        pg.tap('#npc2')
        assert '手绘星图' in pg.inner_text('#speech')
        assert pg.evaluate('document.body.scrollWidth<=innerWidth')
        pg.tap('#book');pg.tap('#tab0');pg.tap('#compare')
        assert pg.locator('#comparison').is_visible()
        capture('phoneBook')
        browser.close()
    assert not errors,errors
    print('OK: build, audit, offline play, touch, refusal and comparison')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--screens',type=Path,help='existing directory for optional captures')
    verify(parser.parse_args().screens)
