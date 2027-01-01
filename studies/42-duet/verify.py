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
    html = (HERE / "duet.html").read_text(encoding="utf-8")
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
            url = "https://duet.test/play"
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
              'html,header,.player,.bar,.rack,.switch,.strip,#chapters,nav,dialog[open]'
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
        assert ev("movie.frames===942 && document.body.dataset.ready==='yes'")
        shot("poster")
        for width in (320, 360, 390, 420, 599, 650, 651, 768, 820, 821, 880, 1024, 1050, 1051, 1312, 1550):
            pg.set_viewport_size({"width": width, "height": 914})
            inspect()
        pg.set_viewport_size({"width": 1312, "height": 960})
        click("toggle")
        pg.wait_for_function("running && frame>=6 && voices.length===2")
        ev("window.firstSource=voices[0].node;window.startedAt=origin")
        click("wait")
        assert ev("running && movie.mode==='wait' && voices[0].node===firstSource && origin===startedAt")
        click("toggle")
        f = ev("frame")
        for k, mode in enumerate(("crew", "pair", "wait"), 1):
            pg.keyboard.press(str(k))
            assert ev("movie.mode") == mode and ev("frame") == f
            click("export")
            assert download("srt").read_text(encoding="utf-8") == (HERE/(mode+".srt")).read_text(encoding="utf-8")
            click("close")
        click("pair", "cc", "sound")
        assert ev("!captions && !audible")
        click("cc", "sound", "full")
        pg.wait_for_function("document.fullscreenElement || $('player').classList.contains('expanded')")
        click("full")
        pg.wait_for_function("!document.fullscreenElement && !$('player').classList.contains('expanded')")
        pg.click('[data-slot="1"]')
        assert ev("frame===84")
        ev("seek(100)")
        shot("first")
        click("next")
        assert ev("frame===120")
        pg.keyboard.press("ArrowLeft")
        assert ev("frame===84")
        pg.click('[data-slot="7"]')
        click("next")
        ev("seek(frame+19)")
        shot("tape")
        pg.click('[data-slot="-1"]')
        assert ev("frame===660")
        click("next")
        ev("seek(frame+47)")
        shot("miss")
        pg.select_option("#pin", "7")
        assert ev("frame===movie.reveal && movie.pin===7 && movie.shots[shotIndex].picked.hit")
        click("next")
        ev("seek(frame+47)")
        shot("meeting")
        click("next")
        ev("seek(frame+25)")
        shot("letter")
        click("next")
        ev("seek(frame+16)")
        shot("ledger")
        select_cut(1)
        assert ev("movie.record.nights.at(-1).score===995")
        select_cut(2)
        assert ev("movie.record.nights.at(-1).score===1000")
        print("PASS three modes, live audio switch, 16 widths, endings, full screen and captions")

        def upload(data):
            pg.set_input_files("#file", {"name": "target.json", "mimeType": "application/json", "buffer": data})

        upload(pending)
        pg.wait_for_function("movie.record.pending")
        assert ev("movie.record.nights.length===11 && movie.record.nights.at(-1).score===900")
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
        click("export")
        still = download("still").read_bytes()
        assert still[:8] == b"\x89PNG\r\n\x1a\n" and int.from_bytes(still[16:20], "big") == 960
        click("save")
        pg.wait_for_function("exporting!==null")
        click("save")
        pg.wait_for_function("!exporting")
        assert "取消" in pg.inner_text("#report")
        click("close")
        print("PASS round 40 transfer, pending order, malformed inputs, PNG and export cancellation")

        # Canvas pixels from independent projections. Change destinations and
        # purchases on one side, then move vessels without changing reports.
        assert ev("""()=>{
          const m=plan(1090),orders=auto(m,marathon,3);
          const build=(book,xs,mode)=>edit(fromGame({version:1,limit:1090,q,orders:xs,pending:false,
            game:play(m,book,xs)}),1,mode);
          const flip=marathon.map(row=>{const d=row.slice();d[0]^=1;d[13]=row[13]<85?99:0;return d});
          const a=surface(WIDTH,HEIGHT);
          const paint=(f,n)=>{render(a,f,n);return a.toDataURL()};
          for(const mode of ['crew','wait']){
            const original=build(marathon,orders,mode);
            const alt=mode==='wait'?build(marathon,orders.map(([,d])=>[0,1-d]),mode):build(flip,orders,mode);
            for(const s of original.shots.filter(s=>s.start<original.reveal)){
              const n=Math.floor((s.start+s.end)/2);
              if(paint(original,n)!==paint(alt,n))return false;
            }
            if(paint(original,original.reveal+98)===paint(alt,alt.reveal+98))return false;
          }
          return true;
        }""")
        print("PASS rendered frames identical in opposite-side controls until the reveal")
        click("game", "listen", "west", "listen", "cut")
        assert ev("movie.record.pending && movie.record.nights.length===1")
        click("export")
        saved = download("log").read_bytes()
        click("close", "game", "east", "listen", "west")
        assert pg.is_disabled("#listen")
        click("auto", "cut")
        assert ev("movie.record.nights.length===12 && movie.record.nights.at(-1).spent===3")
        upload(saved)
        pg.wait_for_function("movie.record.pending && movie.record.nights.length===1")
        click("pair", "export")
        assert ev("(async()=>{const c=await codecs();return c.vp8 && c.opus})()")
        media(download("save"), ev("movie.frames"), True)
        assert not errors, errors
        pg.close()
        print("PASS in-page rescue, re-import, VP8 + Opus video, decode and seek")
        pg = tab(html, 390, 844, True)
        inspect()
        shot("mobile")
        pg.tap("#wait")
        pg.tap('[data-slot="3"]')
        assert pg.evaluate("movie.mode==='wait' && movie.shots[shotIndex].n===3")
        pg.tap("#crew")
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
            pg.goto((HERE/"duet.html").as_uri())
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
        assert pg.evaluate("frame===0 && movie.frames===942")
        browser.close()
        assert not errors, errors
        print("PASS standalone document with network disabled")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    verify(parser.parse_args().screens)
