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
    html = (HERE / "cinema.html").read_text(encoding="utf-8")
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
            p.set_default_timeout(20000)
            url = "https://cinema.test/play"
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

        def select_cut(sel):
            pg.select_option("#source", str(sel))
            assert pg.evaluate("movie.record===records[+$('source').value]")

        def inspect():
            assert pg.evaluate("""()=>[...document.querySelectorAll(
              'html,header,.player,.bar,.roll,aside,.shot,.frame,.cut,nav,dialog[open]'
              )].every(a=>a.scrollWidth<=a.clientWidth+2)"""), pg.viewport_size

        # Use files saved through the predecessor's own download buttons.
        pg = tab((HERE.parent/"40-target"/"target.html").read_text())
        click("listen")
        pending = download("json").read_bytes()
        click("cases", "three", "fast")
        sample = download("json").read_bytes()
        assert len(json.loads(sample)["orders"]) == 12
        pg.close()
        pg = tab(html)
        ev = pg.evaluate
        assert ev("movie.frames===853 && document.body.dataset.ready==='yes'")
        shot("poster")
        for width in (320, 360, 390, 420, 599, 650, 651, 768, 820, 821, 880, 1024, 1050, 1051, 1312, 1550):
            pg.set_viewport_size({"width": width, "height": 914})
            inspect()
            if width > 820:
                assert ev("$('player').clientHeight-$('film').clientHeight<100 && $('shots').clientHeight>=110"), (width,ev("$('shots').clientHeight"))
        pg.set_viewport_size({"width": 1312, "height": 914})
        click("toggle")
        pg.wait_for_function("frame>=4 && running")
        click("toggle")
        assert ev("!running && !sourceNode && ac.state==='running'")
        click("next")
        assert ev("shotIndex===1")
        pg.keyboard.press("ArrowLeft")
        assert ev("frame===0")
        click("full")
        pg.wait_for_function("document.fullscreenElement || $('player').classList.contains('expanded')")
        click("full")
        pg.wait_for_function("!document.fullscreenElement && !$('player').classList.contains('expanded')")
        click("cc", "sound")
        assert ev("!captions && !audible")
        click("cc", "sound", "short")
        assert ev("movie.frames===583 && document.querySelectorAll('.skipped').length===6")
        pg.click(".frame[data-n='8']")
        assert ev("movie.pin===8 && movie.shots[shotIndex].n===8")
        pg.select_option("#focus", "7")
        assert ev("movie.focus===7")
        click("next")
        ev("seek(frame+16)")
        assert ev("movie.shots[shotIndex].kind==='tape'")
        shot("replay")
        click("all")
        select_cut(1)
        assert ev("movie.end.mood==='cost'")
        pg.click(".shot:last-child")
        ev("seek(movie.frames-1)")
        shot("ending")
        click("toggle")
        assert ev("running && frame<movie.shots[0].end")
        click("toggle")
        select_cut(2)
        assert ev("movie.end.mood==='above'")
        print("PASS playback, focus, three cuts and 16 viewport widths")

        def upload(data):
            pg.set_input_files("#file", {"name": "target.json", "mimeType": "application/json", "buffer": data})

        upload(pending)
        pg.wait_for_function("movie.record.pending")
        assert ev("movie.end.mood==='open' && movie.record.nights.length===11 && movie.record.nights.at(-1).score===900")
        upload(sample)
        pg.wait_for_function("same(movie.record,examples[0])")
        assert ev("$('source').value==='3'")
        corrupt = json.loads(sample)
        corrupt["game"]["log"][0]["y"] ^= 1
        upload(json.dumps(corrupt).encode())
        pg.wait_for_function("$('notice').textContent.includes('不一致')")
        assert ev("same(movie.record,examples[0])")
        upload(b"{oops")
        pg.wait_for_function("$('notice').textContent.includes('JSON')")
        ev("$('notice').hidden=true;seek(174)")
        assert ev("movie.shots[shotIndex].kind==='miss'")
        shot("chart")
        click("export")
        sub = download("srt").read_text(encoding="utf-8")
        assert sub == ev("srt(movie)") and sub.count(" --> ") == 24
        assert sub == (HERE/"sample.srt").read_text(encoding="utf-8")
        still = download("still").read_bytes()
        assert still[:8] == b"\x89PNG\r\n\x1a\n"
        assert int.from_bytes(still[16:20], "big") == 960
        if screens:
            (screens/"sample.srt").write_text(sub, encoding="utf-8")
        click("save")
        pg.wait_for_function("exporting!==null")
        click("save")
        pg.wait_for_function("!exporting")
        assert "取消" in pg.inner_text("#report")
        click("close")
        print("PASS round 40 transfer, partial, rejected edits, SRT, PNG and cancellation")

        click("game", "listen", "west", "listen", "cut")
        assert ev("movie.record.pending && movie.record.nights.length===1 && movie.record.nights[0].go===0")
        click("game", "east", "listen", "west")
        assert pg.is_disabled("#listen")
        click("auto", "cut")
        assert ev("movie.record.nights.length===12 && movie.record.nights.at(-1).spent===3")
        click("game", "fresh")
        for j in range(12):
            click("west" if j % 2 else "east")
        click("cut")
        assert ev("movie.record.nights.every((r,j)=>r.go===1-j%2 && r.spent===0)")
        select_cut(0)
        assert ev("(async()=>{const c=await codecs();return c.vp8&&c.opus})()")
        click("export")
        print("Rendering 853 frames with sound")
        media(download("save"), 853, True)
        assert not errors, errors
        pg.close()
        print("PASS interactive rescue, VP8 + Opus export, full decode and seek")

        pg = tab(html, 390, 844, True)
        pg.tap("#next")
        pg.evaluate("seek(57)")
        inspect()
        shot("mobile")
        pg.tap("#short")
        pg.tap(".frame.skipped")
        assert pg.evaluate("movie.pin>0")
        pg.tap("#game")
        pg.tap("#east")
        pg.tap("#cut")
        pg.tap("#sound")
        pg.tap("#export")
        pg.check("#compat")
        media(download("save"), pg.evaluate("movie.frames"), False)
        pg.close()
        print("PASS touch and silent WebP compatibility export")
        pg = browser.new_page()
        pg.on("pageerror", lambda e: errors.append(e.stack))
        pg.context.set_offline(True)
        try:
            pg.goto((HERE/"cinema.html").as_uri())
        except Error as error:
            if "ERR_BLOCKED_BY_ADMINISTRATOR" not in str(error):
                raise
            print("SKIP file URL blocked by browser policy. Loading identical offline HTML.")
            pg.close()
            pg = browser.new_page()
            pg.context.set_offline(True)
            pg.on("pageerror", lambda e: errors.append(e.stack))
            pg.set_content(html)
        click("next", "prev")
        assert pg.evaluate("frame===0 && movie.frames===853")
        browser.close()
        assert not errors, errors
        print("PASS standalone document with network disabled")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    verify(parser.parse_args().screens)
