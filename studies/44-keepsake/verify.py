"""Exercise choices, journals, storage, replay and the offline video encoder."""
import argparse
import json
from pathlib import Path
from shutil import which, copyfile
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
    html = (HERE / "keepsake.html").read_text(encoding="utf-8")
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
            url = "https://keepsake.test/play"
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
              'html,header,.studio,#screen,.bar,#branch,.chapter,#actions,.decision,nav,aside,#people,dialog[open]'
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
        assert ev("document.body.dataset.ready==='yes' && movie.frames===171 && local && !events.length")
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
        pg.keyboard.press("1")
        click("skip")
        assert ev("gate() && !$('lead') && events.join('')==='W'")
        click("east", "skip", "west", "skip")
        assert ev("events.join('')==='WEW' && outcome(movie.a)===0 && !lit(state)")
        click("again", "skip")
        assert "我在东湾等到天亮" in ev("movie.shots.at(-1).caption")
        click("west", "skip")
        assert ev("gate() && $('lead') && state.beats[2].known && events.join('')==='WEWNW'")
        widths()
        shot("memory")
        pg.reload()
        assert ev("gate() && $('lead') && local && events.join('')==='WEWNW'")
        click("lead", "skip")
        assert ev("gate() && $('lead') && !movie.a.tape && state.guides[2]")
        shot("signal")
        click("lead", "skip")
        assert ev("lit(state) && movie.frames===898 && outcome(movie.a)===3")
        assert ev("events.join('')===sampleEvents.join('')")
        shot("gift")
        click("guest1")
        assert "把船引到了东湾" in pg.inner_text("#body")
        shot("diary")
        click("other")
        assert "我领航，收到了信" in pg.inner_text("#body")
        click("close", "compare", "diff", "diff")
        assert ev("movie.b && !example && !running && frame===343")
        shot("compare")
        widths()
        click("diff", "leave")
        assert ev("!movie.b && atEnd() && events.join('')===sampleEvents.join('')")
        click("archive")
        data = download("store").read_bytes()
        assert json.loads(data)["events"] == ["W","E","W","N","W","L","L"]
        click("close", "act3", "skip")
        assert ev("gate() && state.beats[3].loop && state.beats[3].hit && !lit(state)")
        assert ev("state.people[1].rewinds===1 && state.people[0].rewinds===0")
        shot("rewind")
        click("listen", "skip")
        assert ev("gate() && movie.a.tape===3 && !$('listen')")
        pg.reload()
        assert ev("gate() && movie.a.tape===3 && $('lead') && !$('listen')")
        click("lead", "skip", "act3", "skip")
        assert ev("gate() && !movie.a.tape && $('listen')")
        click("act2", "skip", "listen", "skip", "lead", "skip", "lead", "skip", "act3", "skip")
        assert ev("gate() && movie.a.tape===2 && !$('listen')")
        click("act2", "skip")
        assert ev("gate() && !movie.a.tape && $('listen')")
        click("act1", "skip", "east", "skip")
        assert ev("gate() && !canLead(state) && !$('lead')")
        original = ev("[book(),frame,localStorage.getItem(storageKey)]")
        click("prev", "prev", "next", "next")
        travel_end()
        click("guide", "watchDemo", "diff", "diff", "leave")
        assert ev("[book(),frame,localStorage.getItem(storageKey)]") == original
        print("PASS audio, fullscreen, 16 widths, rewind, tape, roles, protected demo, replay and reload")
        click("archive")
        upload(b'{')
        pg.wait_for_function("$('status').textContent.includes('有效')")
        upload(json.dumps({"format":"cape-keepsake-1","events":["E","L"]}).encode())
        pg.wait_for_function("$('status').textContent.includes('无法领航')")
        upload(data)
        pg.wait_for_selector("#apply")
        click("close")
        assert ev("[book(),frame,localStorage.getItem(storageKey)]") == original
        click("archive", "fresh", "apply")
        assert ev("!events.length && !state.people[0].notes.length")
        pg.reload()
        assert ev("!events.length && local && frame===0")
        click("demo")
        assert ev("running && movie.b && example && !events.length")
        click("export")
        assert ev("(async()=>{const c=await codecs();return c.vp8 && c.opus})()")
        assert download("srt").read_text(encoding="utf-8") == (HERE/"sample.srt").read_text(encoding="utf-8")
        assert download("still").read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"
        click("save")
        pg.wait_for_function("exporting!==null")
        click("save")
        pg.wait_for_function("!exporting")
        assert "取消" in pg.inner_text("#report")
        print("PASS malformed and cancelled imports, empty reset, PNG, subtitles and cancelled export")
        video = download("save")
        media(video,898,True)
        if screens:
            copyfile(video, screens/"sample.webm")
        click("close", "leave")
        assert ev("!events.length && !movie.b && !frame")
        pg.close()
        print("PASS full VP8 + Opus export, decode and seek")
        pg = tab(html,390,844,True)
        pg.tap("#archive")
        upload(data)
        pg.tap("#apply")
        assert pg.evaluate("atEnd() && lit(state) && events.join('')===sampleEvents.join('')")
        pg.tap("#act2")
        pg.tap("#skip")
        inspect()
        assert pg.locator("#lead").bounding_box()["height"] < 52
        shot("mobile")
        pg.tap("#lead")
        pg.tap("#skip")
        pg.tap("#lead")
        pg.tap("#skip")
        assert pg.evaluate("atEnd() && lit(state) && state.people[1].rewinds===1")
        pg.tap("#compare")
        pg.tap("#diff")
        assert pg.locator("#transcript").is_visible()
        pg.tap("#cc")
        assert not pg.locator("#transcript").is_visible()
        pg.tap("#cc")
        pg.tap("#leave")
        pg.evaluate("localStorage.setItem(storageKey,JSON.stringify({format,events:['E']}))")
        pg.tap("#again")
        assert pg.evaluate("!local && localStorage.getItem(storageKey)===JSON.stringify({format,events:['E']})")
        pg.close()
        print("PASS restore to another browser, touch controls and competing local writes")
        pg = browser.new_page()
        pg.on("pageerror", lambda e: errors.append(e.stack))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/"keepsake.html").as_uri())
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
        assert pg.evaluate("frame===0 && movie.frames===171")
        browser.close()
        assert not errors, errors
        print("PASS standalone document with network disabled")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    verify(parser.parse_args().screens)
