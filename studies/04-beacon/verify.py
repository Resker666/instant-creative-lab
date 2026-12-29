"""Exercise the viewer offline and render the four controlled comparison views."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import base64,json
import coast as c

HERE=Path(__file__).resolve().parent
STAGES="""()=>{
 const w=360,h=450;
 const sheet=document.createElement('canvas');sheet.width=w*4+100;sheet.height=h+164;
 const ctx=sheet.getContext('2d');
 ctx.fillStyle='#f8f6ef';ctx.fillRect(0,0,sheet.width,sheet.height);
 ctx.fillStyle='#142843';ctx.font='bold 34px "Noto Serif CJK SC",serif';ctx.fillText('归航灯塔   /   同一机位下的四种形态',24,57);
 ctx.font='bold 19px monospace';ctx.fillStyle='#a6412a';ctx.fillText('INSTANT CREATIVE LAB   /   04',sheet.width-358,54);
 const labels=['01   原始方塔','02   结构白模','03   材质配色','04   黄昏亮灯'];
 reset();time=0;
 canvas.width=w;canvas.height=h;
 for(let i=0;i<4;i++){
   view(i);draw();
   ctx.drawImage(canvas,20+i*(w+20),88);
   ctx.fillStyle='#142843';ctx.font='bold 22px "Noto Sans CJK SC",sans-serif';
   ctx.fillText(labels[i],22+i*(w+20),h+133);
 }
 if(gl.getError()!==gl.NO_ERROR)throw Error('comparison render failed');
 return sheet.toDataURL('image/png').split(',')[1];
}"""
MASKS="""()=>{
 const original=[model,background,flare];
 const black='out vec4 color;void main(){color=vec4(0.,0.,0.,1.);}';
 background=program(quad,black);flare=background;
 model=program(modelV,modelF.replace('color=vec4(rgb,1.);','color=vec4(1.);'));
 const stats=[];
 for(const w of [360,90]){
   const h=w===360?450:112;
   canvas.width=w;canvas.height=h;
   const pixels=new Uint8Array(w*h*4);
   let reference;
   for(let k=0;k<4;k++){
     view(k);draw();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     let count=0,border=0,mask=new Uint8Array(w*h),different=0;
     for(let i=0;i<w*h;i++){
       let x=i%w,y=Math.floor(i/w);
       if(pixels[4*i]>=128){count++;mask[i]=1;if(x===0||x===w-1||y===0||y===h-1)border++;}
     }
     if(k===1)reference=mask;
     if(k>=1)for(let i=0;i<mask.length;i++)different+=reference[i]!==mask[i];
     stats.push({w,h,stage:k,covered:count,pct:+(100*count/w/h).toFixed(3),border,changed_from_detailed:k>0?different:null});
   }
 }
 [model,background,flare]=original;view(4);resize();draw();
 if(gl.getError()!==gl.NO_ERROR)throw Error('mask render failed');
 return stats;
}"""

def geometry():
    parts=c.build()
    expected=json.loads((HERE/'mesh.json').read_text())
    assert c.check(parts)==expected['scene'] and c.check(c.baseline())==expected['original']
    assert c.check(parts[:200])==expected['tower']
    assert parts==c.build()
    source=(HERE/'beacon.obj').read_text().splitlines()
    assert sum(row.startswith('v ') for row in source)==expected['tower']['vertices']
    assert sum(row.startswith('f ') for row in source)==expected['tower']['faces']
    for part in parts:
        for tri in c.triangles(part):
            a,b,d=[tuple(round(x*2000) for x in p) for p in tri]
            assert any(c.cross(c.sub(b,a),c.sub(d,a)))
    print('verified geometry and quantization',expected['scene'],flush=True)

def main():
    geometry()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),headless=True)
        page=browser.new_page(viewport=dict(width=1140,height=910),reduced_motion='reduce',accept_downloads=True)
        errors=[];net=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda req:net.append(req.url))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.set_content((HERE/'beacon.html').read_text(encoding='utf-8'))
        page.locator('body[data-ready=yes]').wait_for()
        page.wait_for_timeout(400)
        panel=base64.b64decode(page.evaluate(STAGES))
        (HERE/'stages.png').write_bytes(panel)
        stats=page.evaluate(MASKS)
        assert all(r['covered']>0 and r['border']==0 for r in stats)
        assert all(r['changed_from_detailed']==0 for r in stats if r['stage']>0)
        print('fixed camera masks',stats,flush=True)
        page.click('[data-view="0"]')
        assert page.locator('#verts').inner_text()=='12'
        pos=page.locator('canvas').bounding_box()
        x,y=pos['x']+120,pos['y']+315
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+65,y+40,steps=3);page.mouse.up()
        page.mouse.wheel(0,-170);page.wait_for_timeout(600)
        state=page.evaluate('[angle,pitch,scale]')
        assert state[0]!=.351 and state[1]!=.21 and state[2]>1
        for i in (1,2,3):
            page.click(f'[data-view="{i}"]')
            assert page.evaluate('[angle,pitch,scale]')==state
        page.click('#home')
        assert page.evaluate('[angle,pitch,scale]')==[.351,.21,1]
        page.click('#spin');page.wait_for_timeout(500);page.click('#spin')
        assert page.evaluate('angle>.351')
        page.click('#maximize');page.keyboard.press('Escape')
        assert not page.locator('figure.big').count()
        page.click('[data-view="4"]')
        with page.expect_download() as saved:page.click('#save')
        assert Path(saved.value.path()).read_bytes().startswith(b'\x89PNG')
        for w in (320,390,768,1280):
            page.set_viewport_size({'width':w,'height':800})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not net and not errors,(net,errors)
        assert page.evaluate('gl.getError()')==0
        results={'chromium':browser.version,'external_requests':net,'errors':errors,'masks':stats}
        (HERE/'checks.json').write_text(json.dumps(results,indent=2)+'\n')
        print('PASS',browser.version)
        browser.close()

if __name__=='__main__':main()
