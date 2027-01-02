"""Exercise crew decisions, comparisons, archives, playback and the offline encoder."""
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
    html = (HERE / "skippers.html").read_text(encoding="utf-8")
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
            url = "https://skippers.test/play"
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
                pg.wait_for_selector("#notice", state="hidden")
                pg.mouse.move(0, 0)
                pg.screenshot(path=screens/(name+".png"), full_page=True)

        def download(name):
            with pg.expect_download(timeout=300000) as item:
                click(name)
            return item.value.path()

        def inspect():
            assert pg.evaluate("""()=>[...document.querySelectorAll(
              'html,header,.studio,#screen,.bar,#rail,.flags,#actions,.matrix,nav,aside,#people,dialog[open]'
              )].every(a=>a.scrollWidth<=a.clientWidth+2)"""), pg.viewport_size

        def widths():
            old = pg.viewport_size
            for width in (320,360,390,450,590,660,661,810,938,939,961,1024,1140,1141,1312,1600):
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
        assert ev("document.body.dataset.ready==='yes' && movie.frames===936 && movie.plan.radio")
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
        click("once")
        pg.wait_for_function("manual && running")
        ev("seek(firstFrame(1)-4)")
        pg.wait_for_function("!running && frame===firstFrame(1)-1")
        click("resume")
        pg.wait_for_function("running && turn()===1")
        click("toggle", "mode", "turn2")
        assert ev("!running && !manual && current().row.kind==='help'")
        widths()
        shot("help")
        click("captain0")
        assert "3 + 5 = 8" in pg.inner_text("#body")
        shot("explained")
        click("other")
        assert "阿墨" in pg.inner_text("#panelTitle")
        click("close")
        ev("seek(movie.shots[4].start+33)")
        shot("convoy")
        assert ev("current().row.cargo.filter(d=>d===E).length===1")
        before = ev("movie.rows[0]")
        click("west")
        assert ev("movie.plan.flags==='-W------' && current().row.result.join()==='0,2'")
        assert ev("movie.rows[0]") == before
        widths()
        click("none")
        assert ev("current().row.result.join()==='1,1'")
        click("turn6", "captain0")
        assert "8 + 5 = 13" in pg.inner_text("#body")
        click("close", "compare")
        assert "多完成 3" in pg.inner_text("#body")
        widths()
        shot("compare")
        click("cell1-1")
        assert ev("!movie.plan.radio && turn()===1 && total(movie.served)===7")
        click("radio")
        assert ev("movie.plan.radio && turn()===1 && total(movie.served)===10")
        print("PASS playback, audio, fullscreen, 16 widths, one-tide pause, independent choices and radio comparison")
        pg.select_option("#scenario", "2")
        click("compare")
        assert "少完成 1" in pg.inner_text("#body")
        shot("cost")
        click("close")
        pg.select_option("#scenario", "1")
        click("turn3", "east")
        assert ev("total(movie.served)===11 && total(movie.lost)===0")
        travel_end()
        shot("perfect")
        click("restart")
        data = download("store").read_bytes()
        assert json.loads(data)["plan"]["flags"] == "--E-----"
        click("clear", "regret", "apply")
        assert ev("movie.plan.past[0][0]===-1 && movie.plan.flags==='--------' && frame===0")
        pg.select_option("#scenario", "0")
        click("archive", "amnesia", "apply")
        assert ev("movie.plan.past.flat().every(x=>x===0)")
        click("archive")
        upload(b'{')
        pg.wait_for_function("$('status').textContent.includes('有效')")
        upload(json.dumps({"format":"cape-keepsake-1","events":["E","L"]}).encode())
        pg.wait_for_function("$('status').textContent.includes('无法领航')")
        upload(json.dumps({"format":"cape-keepsake-1","events":["W","E","W"]}).encode())
        pg.wait_for_function("$('status').textContent.includes('已核对')")
        assert ev("movie.plan.past.flat().every(x=>x===0)")
        shot("import")
        click("apply", "turn2")
        assert ev("current().row.kind==='decline' && movie.plan.past[1][1]===-1")
        print("PASS alternate tide charts, perfect run, JSON backup, malformed input and round 44 memory import")
        pg.reload()
        assert ev("JSON.stringify(movie.plan)===JSON.stringify(defaults())")
        click("export")
        assert ev("(async()=>{const c=await codecs();return c.vp8 && c.opus})()")
        assert download("srt").read_text(encoding="utf-8") == (HERE/"sample.srt").read_text(encoding="utf-8")
        assert download("still").read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"
        click("save")
        pg.wait_for_function("exporting!==null")
        click("save")
        pg.wait_for_function("!exporting")
        assert "取消" in pg.inner_text("#report")
        print("PASS default restore, PNG, subtitles and cancelled export")
        video = download("save")
        media(video,936,True)
        if screens:
            copyfile(video, screens/"sample.webm")
        pg.close()
        print("PASS full VP8 + Opus export, decode and seek")
        pg = tab(html,390,844,True)
        pg.tap("#turn2")
        inspect()
        shot("mobile")
        pg.tap("#captain0")
        inspect()
        pg.tap("#close")
        pg.tap("#archive")
        upload(data)
        pg.wait_for_function("$('status').textContent.includes('已核对')")
        pg.tap("#apply")
        assert pg.evaluate("movie.plan.chart===1 && movie.plan.flags==='--E-----' && !total(movie.lost)")
        pg.tap("#compare")
        inspect()
        pg.tap("#cell1-4")
        assert pg.evaluate("!movie.plan.radio && turn()===4")
        pg.close()
        print("PASS independent plan restore and touch controls")
        pg = browser.new_page()
        pg.on("pageerror", lambda e: errors.append(e.stack))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/"skippers.html").as_uri())
        except Error as error:
            if "ERR_BLOCKED_BY_ADMINISTRATOR" not in str(error):
                raise
            print("SKIP file URL blocked by browser policy. Loading identical offline HTML.")
            pg.close()
            pg = browser.new_page()
            pg.context.set_offline(True)
            pg.on("pageerror", lambda e: errors.append(e.stack))
            pg.set_content(html)
            assert pg.evaluate("movie.plan.flags===defaults().flags")
        click("next", "prev")
        assert pg.evaluate("frame===0 && movie.frames===936")
        browser.close()
        assert not errors, errors
        print("PASS standalone document with network disabled")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    verify(parser.parse_args().screens)
