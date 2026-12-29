"""Optional tests. Requires Playwright for Python and local Chromium."""
from pathlib import Path
from shutil import which
import json
from playwright.sync_api import sync_playwright
from measure import HERE, STEPS, original_frames, scene, coords, portable

# Compare raw pixel bytes for the water band. Only the 12 ellipse centers vary.
RASTER = """async ({sets,w})=>{
  const cvs=document.createElement('canvas');
  cvs.width=w; cvs.height=w*16/9;
  const c=cvs.getContext('2d',{willReadFrequently:true});
  const base=[], results=[];
  for(const [k,frames] of sets.entries()){
    const seen=new Set(), changed=[], strong=[], peak=[];
    for(let n=0;n<frames.length;n++){
      const img=new Image();
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(frames[n]);
      await img.decode();
      c.clearRect(0,0,w,cvs.height);
      c.drawImage(img,0,0,w,cvs.height);
      const data=c.getImageData(w/4,420*w/360,4*w/9,156*w/360).data;
      let key='';
      for(let j=0;j<data.length;j+=8192)key+=String.fromCharCode(...data.subarray(j,j+8192));
      seen.add(key);
      if(k===0)base.push(data);
      let pixels=0,over=0,high=0;
      for(let p=0;p<data.length;p+=4){
        const delta=Math.max(...[0,1,2].map(i=>Math.abs(base[n][p+i]-data[p+i])));
        if(delta>0)pixels++;
        if(delta>8)over++;
        high=Math.max(high,delta);
      }
      changed.push(pixels);strong.push(over);peak.push(high);
    }
    const avg=arr=>+(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2);
    results.push({width:w,distinct:seen.size,avg_changed_pixels:avg(changed),
                  avg_pixels_delta_gt_8:avg(strong),max_channel_delta:Math.max(...peak)});
  }
  return results;
}"""
# Count requested frame indices at the actual draw call, not display-panel refreshes.
def timed(page,template,step):
    html=portable(template,step)
    assert html==(HERE/('phase.html' if step else 'sync.html')).read_text(encoding='utf-8')
    html=html.replace('function tick(t){','''const seen=new Set(), times=[];
    function tick(t){
      if(origin!==undefined && t-origin>=15000){
        const missed=Array.from({length:450},(_,i)=>i).filter(i=>!seen.has(i));
        window.stats={shown:seen.size,missing:missed,elapsed_ms:+(t-origin).toFixed(2)};
        return;
      }''').replace('    draw(frame%90);','    draw(frame%90); seen.add(frame);')
    page.set_content(html)
    page.set_default_timeout(26000)
    return page.evaluate('''()=>new Promise((resolve,reject)=>{
      const start=performance.now();
      function poll(){
        if(window.stats)resolve(window.stats);
        else if(performance.now()-start>24000)reject(Error('Timing test did not finish'));
        else setTimeout(poll,50);
      }
      poll();
    })''')


def main():
    frames=original_frames()
    sets=[[scene(frames[0],i,d) for i in range(90)] for d in STEPS]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=which('chromium'),headless=True)
        context=b.new_context(viewport={'width':360,'height':640},device_scale_factor=1)
        results={'chromium':b.version,'steps':STEPS,'canvas':[],'runs':[]}
        page=context.new_page()
        for w in (360,180,90):
            result=page.evaluate(RASTER,{'sets':sets,'w':w})
            print(result,flush=True)
            results['canvas'].extend(result)
        page.close()
        for d in STEPS:
            page=context.new_page()
            page.set_content(portable(frames[0],d))
            js=page.evaluate("""()=>Array.from({length:90},(_,n)=>{
                draw(n);return rows.map(r=>r.getAttribute('cx'))
            })""")
            assert js==[coords(n,d) for n in range(90)]
            page.close()
        for d in (0,.2,.2,0):
            page=context.new_page()
            sample=timed(page,frames[0],d)
            assert sample['shown']+len(sample['missing'])==450
            results['runs'].append(dict(step=d,**sample))
            print(results['runs'][-1],flush=True)
            page.close()
        b.close()
        (HERE/'browser.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')


if __name__=='__main__':
    main()
