"""Exercise the complete standalone viewer offline in Chromium with Python Playwright."""
from shutil import which
from playwright.sync_api import sync_playwright
from build import HERE, page_html


def verify():
    html=(HERE/'reply.html').read_text(encoding='utf-8')
    assert html==page_html(), 'Rebuild reply.html'
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=which('chromium'))
        page=b.new_page(viewport={'width':1180,'height':880},offline=True)
        issues=[]
        page.on('pageerror',lambda e:issues.append(str(e)))
        page.on('console',lambda e:issues.append(e.text[:200]) if e.type=='error' else None)
        page.on('request',lambda req:issues.append(req.url[:120]) if req.url.startswith('http') else None)
        page.set_content(html)
        page.locator('body[data-ready=yes]').wait_for()
        run=page.evaluate
        assert run('cover && !playing && !fixed && frame===508 && cards.length===8')
        page.click('#play')
        page.wait_for_function('playing && frame>0 && audioCtx.state==="running"')
        assert run('sourceNode.buffer.duration===LENGTH && sourceNode.buffer.numberOfChannels===2')
        page.click('#sound')
        assert run('!allowed && !sourceNode')
        page.click('#sound')
        assert run('allowed && !!sourceNode')
        page.click('#play')
        assert run('!playing && !sourceNode && frame>0 && frame<719')
        print('play, pause, mute, resume passed',flush=True)
        for i,frame in enumerate([0,108,192,300,372,438,540,612]):
            page.locator('#chapters button').nth(i).click()
            assert run('frame')==frame and run('!playing && !cover')
            assert page.locator('#chapters button').nth(i).get_attribute('aria-current')=='true'
        page.fill('#seek','403')
        page.click('#next')
        assert run('frame')==404
        page.click('#prev')
        page.keyboard.press('ArrowRight')
        assert run('frame')==404
        # Camera switch must change the image without advancing the clock.
        run('window.beforeCut=canvas.toDataURL()')
        page.click('#follow')
        assert run("fixed && frame===404 && canvas.toDataURL()!==window.beforeCut")
        page.click('#edited')
        assert run('!fixed && frame===404 && canvas.toDataURL()===window.beforeCut')
        with page.expect_download() as result:
            page.click('#save')
        assert result.value.suggested_filename=='reply-cut-405.png'
        assert result.value.path().read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
        print('chapters, timeline, keyboard, both cameras and PNG passed',flush=True)
        page.fill('#seek','718')
        page.click('#play')
        page.wait_for_function("frame===719 && !playing && $('playText').textContent==='重播'")
        page.click('#canvas')
        page.wait_for_function('playing && frame<350')
        page.click('#chapters button')
        for width in (1024,760,620,390,320):
            page.set_viewport_size({'width':width,'height':780})
            page.wait_for_function('document.documentElement.scrollWidth<=innerWidth',timeout=5000)
            assert run('canvas.clientWidth<=innerWidth && canvas.clientHeight>112')
        page.locator('#chapters button').nth(3).click()
        assert run('frame===300 && gl.getError()===gl.NO_ERROR && !gl.isContextLost()')
        assert not issues,issues
        print('replay, layout and offline checks passed',b.version)
        b.close()


if __name__=='__main__':
    verify()
