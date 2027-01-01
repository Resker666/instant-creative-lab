"""Exercise the assembled film studio, actual round 40 downloads and media."""
import argparse
import json
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright, Error
from build import HERE, page


def media(path, frames, with_sound):
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format", "-count_frames",
        "-of", "json", path]))
    v, *other = info["streams"]
    assert (v["codec_name"], v["width"], v["height"], int(v["nb_read_frames"])) == ("vp8", 960, 540, frames)
    assert abs(float(info["format"]["duration"]) - frames / 12) < .002
    assert [a["codec_name"] for a in other] == (["opus"] if with_sound else [])
    if with_sound:
        assert int(other[0]["sample_rate"]) == 48000
        assert abs(int(other[0]["nb_read_frames"]) * .02 - frames / 12) < .025
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", path, "-f", "null", "-"], check=True)
    sample = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", str(frames/12 - 2),
                                      "-i", path, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"])
    assert len(sample) == 960 * 540 and max(sample) - min(sample) > 90


def verify(screens):
    html = (HERE / "fork.html").read_text(encoding="utf-8")
    assert page() == html, "Run build.py first"
    assert json.loads((HERE / "checks.json").read_text()) == json.loads(
        subprocess.check_output(["node", "audit.cjs"], cwd=HERE))
    if screens:
        screens.mkdir(exist_ok=True, parents=True)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))

        def tab(content, w=1312, h=914, touch=False):
            p = browser.new_page(viewport={"width": w, "height": h}, has_touch=touch, reduced_motion="reduce")
            p.on("pageerror", lambda e: errors.append(e.stack))
            p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            p.set_default_timeout(45000)
            url = "https://fork.test/play"
            p.route("**/*", lambda route: route.fulfill(body=content, content_type="text/html; charset=utf-8")
                    if route.request.url == url else (errors.append(route.request.url), route.abort()))
            p.goto(url)
            p.context.set_offline(True)
            return p

        def click(*ids):
            for i in ids:
                pg.click("#" + i)

        def shot(name):
            if screens:
                pg.mouse.move(0, 0)
                pg.screenshot(path=screens/(name+".png"), full_page=True)

        def download(name):
            with pg.expect_download(timeout=300000) as item:
                click(name)
            return item.value.path()

        def inspect():
            assert pg.evaluate("""()=>[...document.querySelectorAll(
              'html,header,.studio,#screen,.bar,#branch,.chapter,#actions,.decision,nav,aside,dialog[open]'
              )].every(a=>a.scrollWidth<=a.clientWidth+2)"""), pg.viewport_size

        def widths():
            old = pg.viewport_size
            for width in (320,360,390,450,590,660,661,810,904,905,961,1024,1120,1121,1312,1600):
                pg.set_viewport_size({"width": width, "height": 910})
                inspect()
            pg.set_viewport_size(old)

        def travel_end():
            pg.evaluate("seek(movie.frames-1)")
            assert pg.evaluate("!running && atEnd()")

        def upload(data):
            pg.set_input_files("#file", {"name":"story.json","mimeType":"application/json","buffer":data})

        pg = tab(html)
        ev = pg.evaluate
        assert ev("document.body.dataset.ready==='yes' && movie.frames===123 && !saved.length")
        widths()
        shot("poster")
        click("guide", "close", "start")
        pg.wait_for_function("running && frame>4 && speaker!==null")
        click("toggle")
        assert ev("!running && !speaker && ac.state==='running'")
        click("next")
        assert ev("shotIndex===1")
        pg.keyboard.press("ArrowLeft")
        assert ev("frame===0")
        click("sound", "cc")
        assert ev("!audible && !captions")
        click("sound", "cc", "full")
        pg.wait_for_function("document.fullscreenElement || $('screen').classList.contains('expanded')")
        click("full")
        pg.wait_for_function("!document.fullscreenElement && !$('screen').classList.contains('expanded')")
        ev("seek(movie.frames-4)")
        click("toggle")
        pg.wait_for_function("gate() && !running")
        assert not pg.locator("#listen").count()
        shot("piers")
        widths()
        click("west", "skip")
        assert ev("gate() && movie.a.path[0]===0")
        shot("choice")
        click("listen", "skip")
        assert ev("gate() && movie.a.tape===2")
        assert not pg.locator("#listen").count()
        click("east", "skip")
        assert not pg.locator("#listen").count()
        assert pg.is_disabled('.chapter[data-index="3"]')
        click("west", "skip")
        pg.click('.chapter[data-index="3"]')
        assert ev("gate() && movie.a.tape===2 && !document.querySelector('#listen')")
        pg.click('.chapter[data-index="2"]')
        assert ev("gate() && movie.a.tape===0 && $('listen')!==null")
        click("west", "skip", "listen", "skip", "east", "skip")
        assert ev("tag(movie.a)===tag(demoA) && saved.length===2 && outcome(movie.a)===3")
        shot("ending")
        print("PASS natural pause, 16 widths, fullscreen, both tape refund rules and ending")
        click("compare")
        assert ev("movie.b && tag(movie.b)===tag(demoB) && saved.length===3")
        ev("pause();seek(348)")
        shot("compare")
        assert ev("!samePage(movie.shots[shotIndex])")
        widths()
        ev("seek(movie.shots.find(s=>s.page.kind==='tape').start+15)")
        assert ev("samePage(movie.shots[shotIndex])")
        ev("seek(605)")
        shot("parallel")
        click("archive")
        assert ev("!$('both').disabled")
        shot("shelf")
        data=download("store").read_bytes()
        assert len(json.loads(data)["routes"])==3
        pg.select_option("#pickA","1")
        assert pg.is_disabled("#both")
        pg.select_option("#pickB","2")
        click("both")
        assert ev("tag(movie.a)===tag(demoA) && tag(movie.b)===tag(demoB)")
        click("export")
        assert download("srt").read_text(encoding="utf-8") == (HERE/"pair.srt").read_text(encoding="utf-8")
        assert download("still").read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"
        click("save")
        pg.wait_for_function("exporting!==null")
        click("save")
        pg.wait_for_function("!exporting")
        assert "取消" in pg.inner_text("#report")
        click("close","watchA","export")
        assert download("srt").read_text(encoding="utf-8") == (HERE/"single.srt").read_text(encoding="utf-8")
        click("close")
        pg.reload()
        pg.wait_for_function("document.body.dataset.ready==='yes'")
        assert ev("saved.length===3 && local")
        click("demo")
        assert ev("running && movie.b && example")
        click("export")
        assert ev("(async()=>{const c=await codecs();return c.vp8 && c.opus})()")
        print("PASS comparison, storage, JSON, both subtitles, PNG and cancellation")
        media(download("save"),682,True)
        pg.close()
        print("PASS full parallel VP8 + Opus export, decode and seek")
        pg=tab(html,390,844,True)
        assert pg.evaluate("saved.length===0")
        pg.tap("#archive")
        upload(data)
        pg.wait_for_function("saved.length===3")
        upload(json.dumps({"format":"cape-fork-1","routes":[{"path":[0,0,0],"tape":1}]}).encode())
        pg.wait_for_function("$('status').textContent.includes('无效')")
        assert pg.evaluate("saved.length===3")
        upload(data)
        pg.wait_for_function("$('status').textContent.includes('新增 0')")
        pg.tap("#close")
        pg.tap("#start")
        pg.tap("#start")
        pg.wait_for_function("gate()")
        pg.tap("#east")
        pg.tap("#skip")
        inspect()
        shot("mobile")
        pg.tap("#listen")
        pg.tap("#skip")
        pg.tap("#west")
        pg.tap("#skip")
        pg.tap("#west")
        pg.tap("#skip")
        assert pg.evaluate("outcome(movie.a)===1 && saved.length===4")
        pg.tap("#reset")
        pg.tap("#demo")
        pg.tap("#again")
        assert pg.evaluate("gate() && !movie.a.path.length && !movie.b")
        pg.close()
        print("PASS independent collection import, duplicate and corrupt input, touch controls")
        pg = browser.new_page()
        pg.on("pageerror", lambda e: errors.append(e.stack))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/"fork.html").as_uri())
        except Error as error:
            if "ERR_BLOCKED_BY_ADMINISTRATOR" not in str(error):
                raise
            print("SKIP file URL blocked by browser policy. Loading identical offline HTML.")
            pg.close()
            pg = browser.new_page()
            pg.context.set_offline(True)
            pg.on("pageerror", lambda e: errors.append(e.stack))
            pg.set_content(html)
            assert pg.evaluate("!local")
        click("next", "prev")
        assert pg.evaluate("frame===0 && movie.frames===123")
        browser.close()
        assert not errors, errors
        print("PASS standalone document with network disabled")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    verify(parser.parse_args().screens)
