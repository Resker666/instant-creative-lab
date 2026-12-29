"""Offline tests for harbor.html. Only synthetic inputs, no human scores."""
from collections import Counter
from pathlib import Path
from shutil import which
from itertools import product
import ast
import json
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
html=(HERE/'harbor.html').read_text(encoding='utf-8')
# Read the supplied play() in isolation to avoid running the file-generating demo.
ref=ast.parse((HERE.parents[1]/'baseline/demo.py').read_text(encoding='utf-8'))
scope={}
func=next(node for node in ref.body if isinstance(node,ast.FunctionDef) and node.name=='play')
exec(compile(ast.Module(body=[func],type_ignores=[]),'baseline/demo.py','exec'),scope)

CLOCK="""<script>
let clockMs=1000, callbacks=[];
Object.defineProperty(performance,'now',{value:()=>clockMs});
window.requestAnimationFrame=fn=>callbacks.push(fn);
function advance(ms){
  clockMs+=ms;const batch=callbacks;callbacks=[];
  if(batch.length!==1)throw Error('Expected one animation loop, got '+batch.length);
  batch[0](clockMs);
}
</script>"""
SUITE="""moves=>moves.map(seq4=>{
  setup('classic');start();
  for(let i=0;i<4;i++){
    advance(850);advance(350);
    if(seq4[i]!==0)move(seq4[i],'sim');
    advance(1000);
    if(state==='done')break;
    advance(530);
  }
  if(state!=='done')throw Error('Unfinished run');
  return [run.rounds.filter(r=>r.safe).length,run.result==='complete'];
})"""
CALIBRATE="""latency=>{
  setup('study');start();
  for(let i=0;i<12;i++){
    advance(850);
    const danger=round.start===round.hazard;
    advance(latency);
    if(danger)move(lane===0?1:-1,'sim');
    if(state==='warn')advance(round.ms-latency);
    if(i!==11)advance(530);
  }
  const groups=[650,1350].map(ms=>run.rounds.filter(r=>r.ms===ms).map(r=>r.start*10+r.hazard).sort());
  if(groups[0].join()!==groups[1].join())throw Error('Mismatched conditions');
  return run.summary;
}"""

def test_simulated(browser):
    page=browser.new_page()
    page.set_content(html.replace('<script>',CLOCK+'<script>',1))
    page.evaluate("""()=>{start();for(let i=0;i<10;i++) {advance(400);start()}
      advance(849);if(state!=='sail')throw Error('early warning');
      advance(1);if(state!=='warn')throw Error('no warning');
      move(-1,'sim');move(1,'sim');if(lane!==0)throw Error('second move accepted');
      advance(1350);advance(530);advance(850);
      move(-1,'sim');if(lane!==0||round.move!==0||round.edge!==1)throw Error('boundary');
      move(1,'sim');if(lane!==1)throw Error('move after boundary');
      advance(1350);advance(530);advance(850);advance(1350);advance(530);advance(850);
      move(1,'sim');advance(1350);if(run.result!=='complete')throw Error('navigation');
    }""")
    moves=list(product((-1,0,1),repeat=4))
    outputs=page.evaluate(SUITE,moves)
    expected=[list(scope['play'](each)) for each in moves]
    assert expected==outputs
    counts=Counter(n for n,win in outputs)
    assert [counts[i] for i in range(5)]==[27,18,18,6,12]
    cases={}
    for ms in (500,649,650,800,1349,1350):
        results=page.evaluate(CALIBRATE,ms)
        for row in results:
            assert row['risk']==row['clear']==row['stayed']==3
            assert row['dodged']==(3 if ms<row['ms'] else 0)
        cases[ms]=results
    page.close()
    return {'classic':{'baseline_cases_matched':len(outputs),'eliminated_rounds_1_to_4':[counts[i] for i in range(4)],'wins':counts[4]},
            'scripted_delay_ms':cases}


def test_live(browser):
    errors=[];requests=[]
    page=browser.new_page(has_touch=True,viewport={'width':390,'height':830})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:requests.append(req.url))
    page.set_content(html)
    assert page.evaluate('[...document.querySelectorAll("[id]")].length===new Set([...document.querySelectorAll("[id]")].map(n=>n.id)).size')
    for width in (320,360,390,768,960,1366):
        page.set_viewport_size({'width':width,'height':800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':390,'height':830})
    def wait(selector,timeout=4000):
        page.locator(selector).wait_for(timeout=timeout)
    page.tap('#go')
    wait('#warning[visibility=visible]')
    assert page.locator('#zone').get_attribute('d')
    wait('#curtain')
    assert page.locator('#headline').inner_text()=='触礁了'
    page.tap('#go')
    wait('#warning[visibility=visible]')
    page.keyboard.down('ArrowLeft')
    wait('#left:enabled')
    page.keyboard.down('ArrowLeft')
    assert page.evaluate('round.edge===0&&lane===0')
    page.keyboard.up('ArrowLeft')
    page.tap('#left')
    assert page.evaluate('round.edge===1&&lane===0')
    page.tap('#right')
    assert page.evaluate('lane===1 && round.input==="touch"')
    wait('#left:enabled')
    page.evaluate("""()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
    }""")
    wait('#curtain')
    assert page.locator('#headline').inner_text()=='航行暂停'
    page.wait_for_timeout(1450)
    assert page.evaluate("state==='warn' && idx===2 && paused")
    page.keyboard.press('Space')
    page.locator('#warning').wait_for(state='hidden',timeout=3500)
    wait('#right:enabled')
    page.keyboard.press('d')
    wait('#curtain')
    assert page.locator('#headline').inner_text()=='平安抵港'
    assert page.evaluate('run.rounds.map(r=>r.move)')==[-1,1,0,1]
    page.tap('#study')
    page.tap('#go')
    # A synthetic agent responds on the first rAF after 250 ms, only if at risk.
    page.evaluate("""()=>{function respond(){
      if(state==='done')return;
      if(state==='warn'&&round.move===0&&lane===round.hazard&&performance.now()-stageAt>=250){
        document.dispatchEvent(new KeyboardEvent('keydown',{code:lane===0?'ArrowRight':'ArrowLeft'}))
      }
      requestAnimationFrame(respond);
    }respond()}""")
    wait('#summary table',timeout=39000)
    with page.expect_download() as d:page.tap('#save')
    logs=json.loads(Path(d.value.path()).read_text())['logs']
    assert len(logs)==3
    last=logs[-1]
    assert len(last['rounds'])==12 and all(r['safe'] for r in last['rounds'])
    assert all(s['dodged']==3 and s['stayed']==3 for s in last['summary'])
    assert not requests and not errors,(requests,errors)
    page.close()
    return {'input':'automated browser only, not participant data',
            'keyboard_and_touch':'pass','inactivity':'first collision','background':'simulated visibilitychange paused',
            'study_rounds':len(last['rounds']),'actual_ms':{ms:sorted(r['actualMs'] for r in last['rounds'] if r['ms']==ms) for ms in (650,1350)}}


def main():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=which('chromium'),headless=True)
        results={'chromium':b.version,**test_simulated(b)}
        print('Simulated cases passed',results['classic'],flush=True)
        results['live']=test_live(b)
        b.close()
        print(results['live'])
        (HERE/'checks.json').write_text(json.dumps(results,indent=2)+'\n')

if __name__=='__main__':
    main()
