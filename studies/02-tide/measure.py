"""Reproduce the geometry and payload checks using only Python 3's standard library."""
from contextlib import redirect_stdout
from io import BytesIO, StringIO
from math import dist, sin, sqrt, tau
from pathlib import Path
from statistics import mean, pstdev
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import json
import os
import re
import runpy

HERE = Path(__file__).resolve().parent
N, FPS = 90, 30
STEPS = (0, 0.0003, 0.2)


def original_frames():
    prev = Path.cwd()
    with TemporaryDirectory(dir=prev) as tmp:
        try:
            os.chdir(tmp)
            with redirect_stdout(StringIO()):
                runpy.run_path(str(HERE.parents[1] / 'baseline' / 'demo.py'))
            frames = [p.read_text(encoding='utf-8') for p in sorted(Path('lab-output').glob('frame-*.svg'))]
            assert len(frames)==N
            return frames
        finally:
            os.chdir(prev)


def coords(f, step):
    return [f'{156+i*sin(tau*(f%N)/N+i*step):.2f}' for i in range(12)]


def scene(template, f, step):
    xs=iter(coords(f,step))
    return re.sub(r'<ellipse cx="[^"]+"',lambda _: '<ellipse cx="'+next(xs)+'"',template)


def portable(template, step):
    return ("""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>三秒潮汐</title>
<style>body{background:#10192d;margin:0;display:grid;place-items:center;min-height:100vh}
svg{display:block;width:min(100vw,56.25vh);height:auto}body{cursor:pointer}</style>
""" + scene(template,0,step) + """
<script>
const step="""+str(step)+""", rows=[...document.querySelectorAll('ellipse')];
let handle, origin, last=-1, paused=false;
function draw(n){
  rows.forEach((r,i)=>r.setAttribute('cx',(156+i*Math.sin(2*Math.PI*n/90+i*step)).toFixed(2)));
}
function tick(t){
  if(paused) return;
  origin ??= t;
  const frame=Math.floor((t-origin)*.03);
  if(frame!==last){
    draw(frame%90);
    last=frame;
  }
  handle=requestAnimationFrame(tick);
}
function toggle(){
  paused=!paused;
  if(paused) cancelAnimationFrame(handle);
  else {origin=performance.now()-Math.max(0,last)*1000/30;handle=requestAnimationFrame(tick)}
}
document.onclick=toggle;
document.onkeydown=e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();toggle()}};
handle=requestAnimationFrame(tick);
</script></html>
""")


def packed(items):
    data=BytesIO()
    with ZipFile(data,mode='w') as z:
        for name,txt in items:
            z.writestr(ZipInfo(name),txt.encode(),compress_type=ZIP_DEFLATED,compresslevel=9)
    return len(data.getvalue())


def measure(frames,step):
    exported=[scene(frames[0],f,step) for f in range(N)]
    assert scene(frames[0],90,step)==exported[0]
    if step==0:
        assert frames==exported
    xs=[[float(x) for x in coords(f,step)[1:]] for f in range(N)]
    speeds=[dist(x,y)/sqrt(11) for x,y in zip(xs,xs[1:]+xs[:1])]
    baseline=[[float(x) for x in coords(f,0)[1:]] for f in range(N)]
    html=portable(frames[0],step)
    stats=dict(step=step,distinct=len(set(exported)),
               still=[i for i,s in enumerate(speeds) if s==0],
               small_steps_below_0_1=sum(x<.1 for x in speeds),
               max_change_vs_original=max(abs(a-b) for x,y in zip(xs,baseline) for a,b in zip(x,y)),
               min=min(speeds),max=max(speeds),cv=pstdev(speeds)/mean(speeds),
               rms=sqrt(mean(v*v for v in speeds)),
               seam=[round(speeds[i],6) for i in (88,89,0)],
               svg_bytes=sum(len(s.encode()) for s in exported),
               svg_zip=packed((f'frame-{i:03}.svg',s) for i,s in enumerate(exported)),
               html_bytes=len(html.encode()),html_zip=packed([('tide.html',html)]))
    return {key:round(v,6) if isinstance(v,float) else v for key,v in stats.items()}


if __name__=='__main__':
    if not __debug__:
        raise SystemExit('Run with assertions enabled')
    frames=original_frames()
    results=[measure(frames,d) for d in STEPS]
    assert [m['distinct'] for m in results]==[45,90,90]
    for name,d in [('sync',0),('phase',.2)]:
        (HERE/f'{name}.html').write_text(portable(frames[0],d),encoding='utf-8')
    output=json.dumps(results,indent=2)
    (HERE/'geometry.json').write_text(output+'\n',encoding='utf-8')
    print(output)
