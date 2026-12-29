"""Play both randomized branches from the local package in Chromium. No outside requests."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import json
from shutil import which
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
FILES={x:(HERE/x).read_bytes() for x in ('screening.html','follow.mp4','reply.mp4')}


class LocalFiles(BaseHTTPRequestHandler):
    def do_GET(self):
        name=self.path.lstrip('/')
        if name not in FILES:
            self.send_error(404)
            return
        data=FILES[name]
        start, end=0,len(data)-1
        requested=self.headers.get('Range')
        if requested:
            lo,hi=requested.removeprefix('bytes=').split('-')
            start=int(lo)
            if hi:
                end=min(end,int(hi))
        self.send_response(206 if requested else 200)
        self.send_header('Content-Type','video/mp4' if name.endswith('mp4') else 'text/html; charset=utf-8')
        self.send_header('Accept-Ranges','bytes')
        if requested:
            self.send_header('Content-Range',f'bytes {start}-{end}/{len(data)}')
        self.send_header('Content-Length',str(end-start+1))
        self.end_headers()
        try:
            self.wfile.write(memoryview(data)[start:end+1])
        except (BrokenPipeError,ConnectionResetError):
            pass

    def log_message(self,*args):
        pass


def test(port):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=which('chromium'))
        for i in [0,1]:
            page=b.new_page(viewport={'width':390,'height':844})
            page.on('pageerror',lambda e:print('Page error',e,flush=True))
            page.add_init_script('crypto.getRandomValues=a=>{a[0]='+str(i)+';return a}')
            page.goto(f'http://127.0.0.1:{port}/screening.html')
            assert page.evaluate('first')==i and page.is_hidden('#question')
            page.wait_for_function("video.readyState>=2 || video.error")
            assert page.evaluate('!video.error && video.duration===30 && video.videoWidth===1280')
            page.click('#play')
            page.wait_for_function('video.currentTime>.3')
            page.click('#play')
            assert page.evaluate('video.paused && pauses===1')
            page.evaluate('video.playbackRate=5')
            page.click('#play')
            page.wait_for_selector('#story')
            assert page.is_disabled('#lock') and page.is_hidden('#result')
            value='自动测试 '+str(i)
            page.fill('#story',value)
            page.click('#lock')
            with page.expect_download() as item:
                page.click('#save')
            answer=json.loads(item.value.path().read_text())
            assert answer==dict(firstVersion=['分镜剪辑','连续跟拍'][i],pauses=1,answer=value)
            page.click('#second')
            page.wait_for_function('video.currentTime>.2 && !video.paused')
            assert page.evaluate("video.src.endsWith(clips[1-first]) && document.documentElement.scrollWidth<=innerWidth")
            print('Passed first version', i,flush=True)
            page.close()
        print('Both orders, local video decoding, recall, JSON export and second viewing passed.')
        b.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),LocalFiles) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            test(server.server_port)
        finally:
            server.shutdown()
