"""Produce one full orbit from the local scene. Requires Playwright, Chromium, FFmpeg."""
from pathlib import Path
from shutil import which
import base64, subprocess, json
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
FPS,DURATION=24,16
W,H=720,900
CAPTURE="""([frame,total,w,h])=>{
  const a=(frame%total)*Math.PI*2/total;
  if(canvas.width!==w ||canvas.height!==h){canvas.width=w;canvas.height=h;}
  angle=.351+a;pitch=.21+.267*(1.-Math.cos(a));
  scale=1-.055*Math.sin(a)**2;
  time=16*(frame%total)/total;refresh=true;draw();
  if(gl.getError()!==gl.NO_ERROR)throw Error('Frame failed');
  return canvas.toDataURL('image/jpeg',.97).split(',')[1];
}"""

def render():
    path=HERE/'orbit.mp4'
    total=FPS*DURATION
    cmd=['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(FPS),'-vcodec','mjpeg','-i','pipe:0',
         '-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(path)]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=which('chromium'),headless=True)
        page=b.new_page(viewport={'width':1100,'height':1000},reduced_motion='reduce')
        page.set_content((HERE/'beacon.html').read_text())
        page.locator('body[data-ready=yes]').wait_for()
        page.wait_for_timeout(300)
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as ff:
            for f in range(total+1):
                data=base64.b64decode(page.evaluate(CAPTURE,[f,total,W,H]))
                if f==0:first=data
                if f==total:
                    assert first==data
                    break
                ff.stdin.write(data)
                if f%48==0:print(f,'/',total,flush=True)
        assert ff.returncode==0
        b.close()
    result=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-of','json','-show_streams',str(path)]))
    video,=result['streams']
    assert video['width']==W and video['height']==H and float(video['duration'])==DURATION
    assert int(video['nb_frames'])==total
    print('Verified orbit',video['nb_frames'],video['duration'],flush=True)

if __name__=='__main__':render()
