"""Offline end-to-end checks for the exact bundled page. Requires Python Playwright and Chromium."""
import json
import subprocess
from shutil import which
from playwright.sync_api import sync_playwright
from build import HERE, page_html


def verify():
    html = (HERE / 'crossing.html').read_text(encoding='utf-8')
    assert html == page_html(), 'Rebuild crossing.html'
    data = subprocess.check_output(['node', 'measure.cjs'], cwd=HERE)
    assert json.loads(data) == json.loads((HERE / 'checks.json').read_text())
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=which('chromium'))
        page = b.new_page(viewport={'width': 1220, 'height': 820}, offline=True)
        problems = []
        page.on('pageerror', lambda error: problems.append(str(error)))
        page.on('request', lambda req: problems.append(req.url[:120]) if req.url.startswith('http') else None)
        page.on('console', lambda msg: problems.append(msg.text[:120]) if msg.type == 'error' else None)
        page.set_content(html)
        page.locator('body[data-ready=yes]').wait_for()
        run = page.evaluate
        assert run("frame===57 && !playing && locked && !studio && !showRig")
        original = run('canvas.width')
        page.click('#play')
        page.wait_for_function('playing && frame>1')
        assert run('canvas.width') <= original
        page.click('#play')
        assert run('!playing && frame<191') and run('canvas.width') == original
        f = run('frame')
        page.click('#prev')
        assert run('frame') == f-1
        page.click('#next')
        assert run('frame') == f
        page.keyboard.press('ArrowRight')
        assert run('frame') == f+1
        page.fill('#seek', '190')
        page.click('#play')
        page.wait_for_function("frame===191 && !playing && $('playText').textContent==='重播'")
        page.click('#play')
        page.wait_for_function('playing && frame<180')
        page.click('#inspect')
        assert run("!playing && !studio && showRig && !locked && frame===116")
        assert 8.65 < run('100*Math.abs(lastRig.legs[0].ankle[0]-lastRig.legs[0].target)') < 8.67
        page.check('#lock')
        assert run('locked && lastRig.legs[0].ankle[0]===lastRig.legs[0].target')
        page.click('#figure')
        assert run("studio && $('figure').getAttribute('aria-pressed')==='true'")
        before = run('lastRig.chains[0].at(-1)')
        page.fill('#wind', '0')
        assert run('wind') == 0 and run('lastRig.chains[0].at(-1)') != before
        page.fill('#wind', '150')
        assert run("wind===1.5 && $('windValue').textContent==='150%'")
        box = page.locator('#canvas').bounding_box()
        x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+120, y+60, steps=2)
        page.mouse.up()
        assert run('azimuth!==.72 && elevation>.09')
        page.click('#reset')
        assert run('azimuth===.72 && elevation===.09')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename == 'red-scarf-117.png'
        assert event.value.path().read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
        page.click('#coastView')
        assert run('!studio && gl.getError()===gl.NO_ERROR && !gl.isContextLost()')
        for width in (1024, 768, 390, 320):
            page.set_viewport_size({'width': width, 'height': 820})
            page.wait_for_function('document.documentElement.scrollWidth<=innerWidth', timeout=5000)
            assert run('canvas.clientWidth<=innerWidth && canvas.clientHeight>150')
        page.click('#inspect')
        assert run("frame===116 && !locked && showRig && canvas.getBoundingClientRect().top>=-1")
        assert not problems, problems
        print('Passed offline, playback, scrubbing, foot overlay, lock, wind, camera, PNG and layout checks.', b.version)
        b.close()


if __name__ == '__main__':
    verify()
