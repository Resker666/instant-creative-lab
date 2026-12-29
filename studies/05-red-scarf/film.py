"""Render directly from the same scene as the viewer, independent of playback speed."""
import base64
import json
from shutil import which
import subprocess
from playwright.sync_api import sync_playwright
from build import HERE, page_html

W, H = 960, 720
CAPTURE = """([frame,w,h,format])=>{
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
    render(frame/FPS);
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Frame failed');
    return canvas.toDataURL(format,.97).split(',')[1];
}"""


def render():
    path = HERE / 'walk.mp4'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page()
        page.set_content(page_html(film=True))
        page.locator('body[data-ready=yes]').wait_for()
        fps, total = page.evaluate('[FPS,TOTAL]')
        poster = page.evaluate(CAPTURE, [57, 1920, 1440, 'image/png'])
        (HERE / 'poster.png').write_bytes(base64.b64decode(poster))
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', str(fps),
               '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-threads', '2',
               '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(path)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as ff:
            for frame in range(total):
                encoded = page.evaluate(CAPTURE, [frame, W, H, 'image/jpeg'])
                ff.stdin.write(base64.b64decode(encoded))
                if frame % 24 == 0:
                    print(frame, '/', total, flush=True)
        assert ff.returncode == 0
        browser.close()
    video, = json.loads(subprocess.check_output(
        ['ffprobe', '-loglevel', 'error', '-of', 'json', '-show_streams', str(path)]))['streams']
    assert (video['width'], video['height']) == (W, H)
    assert int(video['nb_frames']) == total and float(video['duration']) == total/fps
    print('Verified', path.name, video['nb_frames'], video['duration'])


if __name__ == '__main__':
    render()
