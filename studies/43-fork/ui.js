const $=id=>document.getElementById(id),stage=$('film'),panel=$('panel');
function notice(msg){
 $('notice').textContent=msg;$('notice').hidden=false;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('notice').hidden=true,5000);
}
function openPanel(title,content){
 pause();$('panelTitle').textContent=title;$('body').innerHTML=content;
 if(!panel.open)panel.showModal();
}
function download(blob,file){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const storageKey='cape.fork.v1',saved=[];
let movie,frame=0,shotIndex=-1,running=false,audible=true,captions=true,example=false;
let origin,loopId,toastTimer,ac,speaker,buffer,track,local=true;
const gate=()=>!complete(movie.a)&&frame===movie.frames-1;
const atEnd=()=>frame===movie.frames-1;
const routeFile=()=>JSON.stringify({format:'cape-fork-1',routes:saved},null,2);
try{
 const data=localStorage.getItem(storageKey);
 if(data)saved.push(...collection(JSON.parse(data)));
}catch{local=false}
function remember(...routes){
 for(const r of routes){
   if(complete(r)&&!saved.some(d=>tag(d)===tag(r)))saved.push(cleanRoute(r,true));
 }
 if(saved.length&&local)try{localStorage.setItem(storageKey,routeFile())}catch{local=false}
}
function samples(){return track??=soundtrack(movie)}
function stopSound(){
 if(speaker){speaker.stop();speaker.disconnect();speaker=null}
}
function syncSound(){
 stopSound();
 if(!audible||!running)return;
 try{
   ac??=new AudioContext({sampleRate:RATE});
   ac.resume().catch(()=>notice('请允许浏览器播放环境声。'));
   if(!buffer){
     const pcm=samples();buffer=ac.createBuffer(1,pcm.length,RATE);
     buffer.copyToChannel(pcm,0);
   }
   speaker=ac.createBufferSource();speaker.buffer=buffer;
   speaker.connect(ac.destination);speaker.start(0,frame/FPS);
 }catch{notice('此浏览器无法播放环境声。')}
}
function updateBar(){
 if($('start'))$('start').textContent=running?'直达选择':'▶　开始放映';
 $('toggle').classList.toggle('playing',running);
 $('toggle').setAttribute('aria-label',running?'暂停':atEnd()?'重播':'播放');
}
function show(f){
 const end=atEnd();
 frame=Math.max(0,Math.min(Math.floor(f),movie.frames-1));
 const s=render(stage,movie,frame,captions);
 $('progress').value=frame;
 $('progress').style.setProperty('--pct',100*frame/(movie.frames-1)+'%');
 $('time').textContent=clock(frame)+' / '+clock(movie.frames);
 $('progress').setAttribute('aria-valuetext',clock(frame));
 if(shotIndex!==s.index||end!==atEnd()){
   shotIndex=s.index;commands();updateBar();
   for(const b of document.querySelectorAll('.chapter'))b.setAttribute('aria-current',+b.dataset.index===s.n);
 }
}
function pause(){
 running=false;cancelAnimationFrame(loopId);stopSound();updateBar();
}
function loop(){
 if(!running)return;
 const f=Math.floor((performance.now()-origin)*FPS/1000);
 if(f>=movie.frames-1){pause();show(movie.frames-1);return}
 if(f!==frame)show(f);
 loopId=requestAnimationFrame(loop);
}
function sync(){
 syncSound();origin=performance.now()-frame*1000/FPS;
}
function start(){
 if(running)return;
 if(atEnd())show(gate()?movie.shots.at(-1).start:0);
 running=true;sync();updateBar();loopId=requestAnimationFrame(loop);
}
function toggle(){running?pause():start()}
function seek(f){
 if(f>=movie.frames-1)pause();
 show(f);
 if(running)sync();
}
function step(d){
 const target=movie.shots[shotIndex+d];
 seek(target?.start??(d>0?movie.frames-1:0));
}
function install(r,b=null,from=0,play=false,isSample=false){
 if(movie)pause();
 buffer=track=null;example=isSample;movie=filmFor(r,b);shotIndex=-1;
 $('progress').max=movie.frames-1;$('notice').hidden=true;
 const f=from==='end'?movie.frames-1:from;
 drawRoute();show(f);
 if(play)start();
}
function choose(go){
 if(!gate())return;
 const r=go==='tape'?listen(movie.a):decide(movie.a,go);
 if(complete(r))remember(r);
 install(r,null,movie.frames,true);
}
function backTo(n){
 const base=rewind(movie.a,n);
 install(base,null,'end');
 if($('actions').getBoundingClientRect().top<0)$('screen').scrollIntoView();
}
const gateQuestions=['','潮水将退，谁先上船？','邮船在哪座海湾？','去哪边迎接末班渡轮？'];
const hints=['','另一位将乘末班渡轮赶来。','西湾有风车，东湾有石拱。','西湾有风车，东湾有石拱。'];
const button=(id,title,style='')=>`<button id="${id}" class="${style}">${title}</button>`;
function commands(){
 const {a,b}=movie,n=a.path.length+1,s=movie.shots[shotIndex];
 const el=$('actions'),end=atEnd();
 $('screen').classList.toggle('choiceMode',gate()||end);
 if(gate()){
   const can=n>1&&!a.tape;
   const extra=n===1?'':a.tape===n?'已复听，请选湾。':a.tape?'磁带已用。':'仅可复听一次。';
   el.innerHTML=`<div><h2>${gateQuestions[n]}</h2><p>${hints[n]}${extra}</p></div>
     <div class="decision ${can?'':'two'}">${button('west',n===1?'西湾 · 接小满':'驶向西湾')}
     ${can?button('listen','复听一次'):''}${button('east',n===1?'东湾 · 接阿墨':'驶向东湾')}</div>`;
   $('west').onclick=()=>choose(0);$('east').onclick=()=>choose(1);
   if(can)$('listen').onclick=()=>choose('tape');
   return;
 }
 if(b){
   el.innerHTML=`<div class="pairText"><h2>${example?'平行样片':'平行放映'} · 第 ${splitAt(a,b)} 幕分岔</h2>
   <p><b>甲</b>　${itinerary(a)}<br><b>乙</b>　${itinerary(b)}</p></div>
   <div class="tools">${button('watchA','只看甲')}${button('watchB','只看乙')}${button('again','亲自选择','primary')}</div>`;
   $('watchA').onclick=()=>install(a,null,end?0:frame,running,example);
   $('watchB').onclick=()=>install(b,null,end?0:frame,running,example);
   $('again').onclick=()=>install(blank(),null,'end');
   return;
 }
 if(end){
   el.innerHTML=`<div><h2>${endNames[outcome(a)]}</h2><p>只改一幕的航向，其他选择保持不变。</p></div>
    <div class="tools"><select id="change" aria-label="改写幕次"><option value="1">第一幕</option><option value="2" selected>第二幕</option><option value="3">第三幕</option></select>
    ${button('compare','改选并对照','primary')}${button('again','重新选择')}</div>`;
   $('compare').onclick=()=>{
     const n=+$('change').value,alt=opposite(a,n);
     remember(a,alt);
     const jump=movie.shots.find(s=>s.page.kind===['','piers','fog','signal'][n]).start;
     install(a,alt,jump,true);
   };
   $('again').onclick=()=>install(blank(),null,'end');
   return;
 }
 if(s.page.kind==='title'&&a.path.length===0){
   el.innerHTML=`<div><h2>这一夜，由你掌舵</h2><p>影片会在岔路停下，等你选定航向。</p></div>
     <div class="tools">${button('demo','看平行样片')}${button('start',running?'直达选择':'▶　开始放映','primary')}</div>`;
   $('demo').onclick=()=>install(demoA,demoB,0,true,true);
   $('start').onclick=()=>running?seek(movie.frames-1):start();
   return;
 }
 const heading=complete(a)?(example?'样片':'航线回放'):chapters[n];
 el.innerHTML=`<div><h2>${heading}</h2><p>${complete(a)?itinerary(a):'下一次选择在 '+clock(movie.frames)+'，放映将在这里停下。'}</p></div>
  <div class="tools">${button('skip',complete(a)?'去片尾改写':'直达选择','primary')}</div>`;
 $('skip').onclick=()=>seek(movie.frames-1);
}
const thumbs=[];
function thumbnail(n){
 if(thumbs[n])return thumbs[n];
 const canvas=surface(160,156);
 useCanvas(ocean);
 if(n===1){
   seaScene(0,1,.2,257);shoreSign(0,212,170,1.24,1);lights(2,9);letterBoat(289,203,1.21,1);
 }else if(n===2){
   seaScene(2,1,.6,196);hull(246,195,1.45,true,1,.6,true);fogBank(1,.5);
 }else if(n===3){
   seaScene(1,1,.2,276);shoreSign(1,222,153,.84,1);hull(270,190,.91,false,1);
 }else tapeDeck(2,.5,0);
 useCanvas(canvas);ctx.drawImage(ocean,119,12,242,236,0,0,160,156);thumbs[n]=canvas;return canvas;
}
function drawRoute(){
 const {a,b}=movie;
 $('lineTitle').textContent=b?'航线对照':'今晚的航线';
 const strip=$('branch');strip.replaceChildren();
 for(const n of [1,2,3]){
   const done=a.path.length>=n,enabled=done||a.path.length===n-1&&a.tape===n;
   const btn=document.createElement('button');
   btn.className='chapter';btn.dataset.index=n;
   btn.disabled=b?false:!enabled;
   const label=r=>(r.tape===n?'听·':'')+(n===1?crew[r.path[0]]:bay[r.path[n-1]]);
   const text=b?'甲 '+label(a)+' / 乙 '+label(b):done?label(a)+' · 倒带':enabled?'重新选择':a.path.length===n-1?'等待选择':'尚未抵达';
   btn.innerHTML=`<div><small>ACT　${digits(n)}</small><strong>${chapters[n]}</strong><span>${text}</span></div>`;
   btn.prepend(thumbnail(n));
   btn.onclick=()=>b?seek(movie.shots.find(s=>s.n===n).start):backTo(n);
   strip.append(btn);
 }
 const tape=$('resource');
 tape.innerHTML=b?'<p><b>甲在左，乙在右</b>相同镜头合并，分岔时并排播放。</p>':
  `<p><b>复听磁带　${a.tape?'0':'1'} / 1</b>${a.tape?'已在第 '+a.tape+' 幕使用，倒带可重选。':'第二、三幕共用，可滤去回声。'}</p>`;
 tape.prepend(thumbnail(0));
 updateShelf();
}
function updateShelf(){
 const ids=new Set(saved.map(outcome));
 $('saved').textContent=saved.length;
 $('count').textContent=ids.size+' / 4';
 $('stars').innerHTML=endNames.map((name,i)=>`<div class="${ids.has(i)?'lit':''}">
   <svg viewBox="0 0 34 38" aria-hidden="true"><path d="M11 5h12m-9-3h6m-9 27h12m-6 0v6M11 8C2 13 4 22 11 26h12c7-5 9-13 0-18ZM13 9q-6 8 0 16m8-16q6 8 0 16"/></svg>${ids.has(i)?name:'结局 '+digits(i+1)}</div>`).join('');
 $('hint').textContent=local?'点击已选幕次倒带改写，完整航线自动收入本机故事集。':'当前环境不支持本机存档，请从故事集下载 JSON 留存。';
}
function shelf(){
 const last=saved.length-1;
 const options=saved.map((r,i)=>`<option value="${i}">${digits(i+1)}　${itinerary(r)} · ${endNames[outcome(r)]}</option>`).join('');
 const filled=last>=0;
 openPanel('故事集',`<p>已收录 ${saved.length} / 24 条航线。${local?'保存在本机浏览器中。':'仅本页有效，关闭前请下载。'}</p>
  ${filled?`<label class="selection">甲<select id="pickA">${options}</select></label>
   <label class="selection">乙<select id="pickB">${options}</select></label>
   <div class="row">${button('screenA','播放甲')}${button('both','平行放映','primary')}</div>`:'<p>完成三次选湾后，航线会自动出现在这里。样片不计入进度。</p>'}
   <div class="row">${button('load','导入故事集')}${filled?button('store','下载 JSON'):''}</div>
   <p id="status" role="status">导入时合并航线，重复内容只保留一份。</p>`);
 if(filled){
   $('pickA').value=last;$('pickB').value=Math.max(0,last-1);
   const state=()=>{$('both').disabled=$('pickA').value===$('pickB').value};
   $('pickA').onchange=$('pickB').onchange=state;state();
   $('screenA').onclick=()=>{panel.close();install(saved[+$('pickA').value],null,0,true)};
   $('both').onclick=()=>{panel.close();install(saved[+$('pickA').value],saved[+$('pickB').value],0,true)};
   $('store').onclick=()=>download(new Blob([routeFile()],{type:'application/json'}),'如果那夜-故事集.json');
 }
 $('load').onclick=()=>{$('file').value='';$('file').click()};
}
$('archive').onclick=shelf;
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
   if(file.size>65536)throw Error('文件过大，请用本剧场保存的故事集。');
   const routes=collection(JSON.parse(await file.text()));
   const size=saved.length;remember(...routes);updateShelf();shelf();
   $('status').textContent='新增 '+(saved.length-size)+' 条航线。';
 }catch(e){if($('status'))$('status').textContent=e instanceof SyntaxError?'文件不是有效的 JSON。':e.message}
};
$('guide').onclick=()=>openPanel('如果那夜',`<p><strong>三次选择</strong>　先接一位同伴，再寻找邮船和末班渡轮。西湾有风车，东湾有石拱。注意同伴说了什么。</p>
 <p><strong>一卷磁带</strong>　可以在第二幕或第三幕滤掉回声。复听后仍要选择航向。</p>
 <p><strong>倒带改写</strong>　点已经选过的幕次回到决定之前。早先的选择保留，从该幕起重新选，原来走完的航线仍在故事集。</p>
 <p><strong>看两种可能</strong>　片尾能只改一幕，故事集能任选两条完整航线比较。仅播放样片不会收集结局，改写样片会把两条航线都收入故事集。</p>
 <p>故事固定在同一个夜晚，船位不会因为倒带改变。影片转场时长不包含等候选择的时间。</p>`);
$('reset').onclick=()=>install(blank());
$('toggle').onclick=stage.onclick=toggle;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('progress').oninput=e=>seek(+e.target.value);
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',captions=!captions);show(frame)};
$('sound').onclick=()=>{$('sound').setAttribute('aria-pressed',audible=!audible);if(running)sync()};
$('full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 try{await $('screen').requestFullscreen()}catch{$('screen').classList.toggle('expanded')}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape')$('screen').classList.remove('expanded');
 if(e.target.matches('select,input'))return;
 if(['1','2'].includes(e.key)&&gate()&&!e.repeat)choose(+e.key-1);
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(e.code==='Space'&&(!e.target.closest('button')||e.target===$('toggle'))){
   e.preventDefault();if(!e.repeat)toggle();
 }
 if(e.key==='Enter'&&e.target===stage)toggle();
});
let exporting=null;
$('close').onclick=()=>panel.close();
panel.oncancel=e=>{if(exporting){e.preventDefault();exporting.abort()}};
$('export').onclick=async()=>{
 if(!complete(movie.a)){
   openPanel('保存画面','<p>走完三幕即可导出完整短片。也可以先保存当前画面。</p><button class="primary wide" id="still">保存当前帧 PNG</button>');
   $('still').onclick=()=>stage.toBlob(b=>download(b,'如果那夜-'+frame+'.png'));
   return;
 }
 openPanel('导出短片','<p>检查浏览器的编码能力…</p>');
 const mode=await codecs();
 if(!panel.open||$('panelTitle').textContent!=='导出短片')return;
 const name='如果那夜-'+tag(movie.a)+(movie.b?'-对照-'+tag(movie.b):'');
 const voice=audible&&mode.opus?'含环境声':audible?'当前环境仅支持无声视频，可用新版 Chrome 打开本地文件重试':'环境声已关闭';
 openPanel('导出短片',`<p><b>${movie.b?'平行放映':complete(movie.a)?'完整航线':'已放映的段落'} · ${movie.frames} 帧</b></p><p>960 × 540　·　12 帧 / 秒　·　${clock(movie.frames)}<br>${captions?'保留画面字幕':'不烧录对白字幕'}　·　${voice}</p>
 <button class="primary wide" id="save" ${mode.picture?'':'disabled'}>${mode.picture?'保存 WebM 视频':'浏览器不支持视频导出'}</button>
 <p>本机逐帧生成。导出期间请保持页面打开。</p>
 <div class="row"><button id="srt">下载字幕 SRT</button><button id="still">保存当前帧 PNG</button></div>
 ${mode.vp8?'<label><input id="compat" type="checkbox"> 兼容导出（较慢，文件较大）</label>':''}
 <div id="report" role="status"></div>`);
 $('srt').onclick=()=>download(new Blob([srt(movie)],{type:'text/plain;charset=utf-8'}),name+'.srt');
 $('still').onclick=()=>stage.toBlob(b=>download(b,name+'-'+frame+'.png'));
 $('save').onclick=async()=>{
   if(exporting){exporting.abort();return}
   const button=$('save'),label=button.textContent;
   exporting=new AbortController();button.textContent='取消导出';$('close').disabled=true;
   $('report').innerHTML='<progress max="1" value="0"></progress><p id="readout">准备画面…</p>';
   const params={...mode,vp8:mode.vp8&&!$('compat')?.checked};
   try{
     const file=await exportMovie(movie,captions,audible&&mode.opus?samples():null,params,p=>{
       $('report').firstChild.value=p;$('readout').textContent='正在导出 '+Math.round(p*100)+'%';
     },exporting.signal);
     download(file,name+'.webm');
     $('report').textContent='已生成 '+(file.size/1048576).toFixed(1)+' MB，已请求浏览器保存。';
   }catch(e){
     $('report').textContent=exporting.signal.aborted?'已取消，当前剪辑不变。':'导出失败。请尝试兼容导出，或关闭环境声重试。'+e.message;
   }finally{button.textContent=label;$('close').disabled=false;exporting=null}
 };
};
install(blank());document.body.dataset.ready="yes";
