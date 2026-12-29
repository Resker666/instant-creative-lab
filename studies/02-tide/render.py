"""Optional comparison reel export. Needs Playwright, Chromium, FFmpeg and CJK fonts."""
import base64
import json
import subprocess
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from measure import HERE, scene, original_frames

DRAW=r"""async sources=>{
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f8f6ef';
 ctx.fillRect(0,0,1080,1350);
 function text(s,x,y,font,color,align='left'){
   ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y);
 }
 const sans='"Noto Sans CJK SC",sans-serif';
 text('三秒潮汐',36,78,'700 53px "Noto Serif CJK SC",serif','#142745');
 text('INSTANT CREATIVE LAB    /    02',1044,73,'bold 23px monospace','#98432f','right');
 for(let k=0;k<2;k++){
   const x=36+k*516;
   const img=new Image();
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sources[k]);
   await img.decode();
   ctx.save();
   ctx.beginPath();ctx.roundRect(x,117,492,875,8);ctx.clip();
   ctx.drawImage(img,x,117,492,875);
   ctx.restore();
   text(k?'相邻错开 0.2 弧度':'同步',x+25,172,'500 29px '+sans,'#fff9eb');
   ctx.save();
   ctx.beginPath();ctx.roundRect(x,1045,492,282,8);ctx.clip();
   ctx.drawImage(img,66,471,180,103.171,x,1045,492,282);
   ctx.restore();
 }
 text('近岸水纹放大 2 倍',36,1030,'500 25px '+sans,'#142745');
 text('3 s    /    30 fps',1044,1029,'bold 22px monospace','#576274','right');
 return canvas.toDataURL('image/png').split(',')[1];
}"""


def main():
    svg=original_frames()[0]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),headless=True)
        page=browser.new_page()
        frames=[base64.b64decode(page.evaluate(DRAW,[scene(svg,f,step) for step in (0,.2)]))
                for f in range(90)]
        browser.close()
    assert len(set(frames))==90
    command=['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-i','pipe:0',
             '-an','-c:v','libx264','-crf','15','-preset','fast','-threads','2','-pix_fmt','yuv420p',
             '-movflags','+faststart',str(HERE/'comparison.mp4')]
    subprocess.run(command,input=b''.join(frames)*3,check=True)
    probe=subprocess.check_output(['ffprobe','-v','error','-of','json','-show_streams',str(HERE/'comparison.mp4')])
    stream,=json.loads(probe)['streams']
    assert stream['nb_frames']=='270' and float(stream['duration'])==9 and stream['avg_frame_rate']=='30/1'
    print('PASS 3 loops, 270 frames at 30 fps, silent')


if __name__=='__main__':
    main()
