const $=id=>document.getElementById(id),stage=$('film'),panel=$('panel');
const records=examples.slice();
let movie,frame=0,shotIndex=-1,running=false,captions=true,audible=true;
let origin=0,loopId=0,ac,toastTimer,tracks=null,buffers=null,voices=[];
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
// Start both tracks at the same sample. A camera change only moves the faders.
function samples(){
 tracks??=stems(movie);
 return soundtrack(movie,tracks);
}
function mixAudio(){
 for(const v of voices){
   const gain=!audible?0:movie.mode==='pair'?.5:+(v.side===movie.mode);
   v.fader.gain.setTargetAtTime(gain,ac.currentTime,.009);
 }
}
function stopSound(){
 for(const {node,fader} of voices){node.stop();node.disconnect();fader.disconnect()}
 voices=[];
}
function startSound(){
 stopSound();
 if(!running||!audible)return;
 try{
   ac??=new AudioContext({sampleRate:RATE});
   ac.resume().catch(()=>notice('浏览器未能开启环境声。'));
   if(!buffers){
     tracks??=stems(movie);buffers={};
     for(const side of ['crew','wait']){
       const pcm=tracks[side],b=ac.createBuffer(1,pcm.length,RATE);
       b.copyToChannel(pcm,0);buffers[side]=b;
     }
   }
   const when=ac.currentTime+.012;
   for(const side of ['crew','wait']){
     const node=ac.createBufferSource(),fader=ac.createGain();
     node.buffer=buffers[side];fader.gain.value=0;
     node.connect(fader).connect(ac.destination);node.start(when,frame/FPS);
     voices.push({node,fader,side});
   }
   mixAudio();
 }catch{stopSound();notice('此浏览器无法播放环境声。')}
}
function showFrame(f){
 frame=Math.max(0,Math.min(movie.frames-1,Math.floor(f)));
 const s=render(stage,movie,frame,captions);
 $('progress').value=frame;
 $('progress').style.setProperty('--pct',100*frame/(movie.frames-1)+'%');
 $('time').textContent=clock(frame)+' / '+clock(movie.frames);
 $('progress').setAttribute('aria-valuetext',clock(frame,true));
 if(s.index===shotIndex)return;
 shotIndex=s.index;
 const slot=frame>=movie.reveal?-1:s.n;
 const names={key:'黎明拆信',meet:'回看第 '+movie.pin+' 夜',letter:'回信',ledger:'对照航线',end:'尾声'};
 $('position').textContent=names[s.kind]??(s.n?'第 '+digits2(s.n)+' 夜':'序章');
 for(const btn of $('chapters').children)btn.setAttribute('aria-current',String(+btn.dataset.slot===slot));
}
function changeView(mode){
 if(movie.mode===mode)return;
 movie=edit(movie.record,movie.pin,mode);
 reflectMode();mixAudio();showFrame(frame);
}
function reflectMode(){
 for(const id of Object.keys(versions))$(id).setAttribute('aria-pressed',id===movie.mode);
 stage.setAttribute('aria-label','隔海的灯 · '+versions[movie.mode]+'，点击播放或暂停');
}
for(const id of Object.keys(versions))$(id).onclick=()=>changeView(id);
function assemble(record,pin=1,mode=movie?.mode??'pair',jump=false){
 pause();tracks=buffers=null;$('notice').hidden=true;
 movie=edit(record,pin,mode);shotIndex=-1;
 $('progress').max=movie.frames-1;
 reflectMode();
 const strip=$('chapters');strip.replaceChildren();$('pin').replaceChildren();
 const add=(slot,label,target,title)=>{
   const b=document.createElement('button');b.textContent=label;b.dataset.slot=slot;b.title=title;
   if(slot===pin)b.className='pinned';
   b.onclick=()=>seek(target);strip.append(b);
 };
 add(0,'序章',0,'回到片头');
 for(const {n} of record.nights){
   const night='第 '+digits2(n)+' 夜';
   $('pin').add(new Option(night,n));
   add(n,digits2(n),movie.shots.find(a=>a.n===n).start,night);
 }
 add(-1,'拆信',movie.reveal,'跳到片尾，看两边有没有相遇');
 $('pin').value=pin;
 showFrame(jump?movie.reveal:0);
}
$('pin').onchange=e=>assemble(movie.record,+e.target.value,movie.mode,true);
$('source').onchange=e=>assemble(records[+e.target.value]);
let imported=null;
function setRecord(data,label){
 const record=fromGame(data);
 records[3]=record;
 imported={version:1,limit:data.limit,q,orders:data.orders,pending:data.pending,game:{own:data.game.own,log:data.game.log}};
 if($('source').options.length>3)$('source').remove(3);
 $('source').add(new Option(label+' · '+record.nights.length+' 夜',3));$('source').value=3;
 assemble(record);
 notice(record.pending?'尚未出航的一夜和预付电费留在片外。':'双片已就绪，播放时也能切换视角。');
}
function pause(){
 running=false;cancelAnimationFrame(loopId);stopSound();
 $('toggle').classList.remove('playing');$('toggle').setAttribute('aria-label','播放');
}
function loop(){
 if(!running)return;
 const f=Math.floor((performance.now()-origin)*FPS/1000);
 if(f>=movie.frames){showFrame(movie.frames-1);pause();return}
 if(frame!==f)showFrame(f);
 loopId=requestAnimationFrame(loop);
}
function restart(){
 startSound();origin=performance.now()-frame*1000/FPS;
}
function toggle(){
 if(running){pause();return}
 if(frame===movie.frames-1)showFrame(0);
 running=true;$('toggle').classList.add('playing');$('toggle').setAttribute('aria-label','暂停');
 restart();loopId=requestAnimationFrame(loop);
}
function seek(f){
 showFrame(f);
 if(running)restart();
}
function step(d){
 const index=Math.max(0,Math.min(movie.shots.length-1,shotIndex+d));
 seek(movie.shots[index].start);
}
async function loadFile(file){
 if(!file)return;
 try{
   if(file.size>2*1024*1024)throw Error('战报超过 2 MB，请选择原始 target.json。');
   const data=JSON.parse(await file.text());
   setRecord(data,'导入战报');
 }catch(e){notice(e instanceof SyntaxError?'战报不是有效的 JSON。':e.message)}
}
$('toggle').onclick=stage.onclick=toggle;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('progress').oninput=e=>seek(+e.target.value);
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',captions=!captions);showFrame(frame)};
$('sound').onclick=()=>{$('sound').setAttribute('aria-pressed',audible=!audible);if(voices.length)mixAudio();else startSound()};
$('full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 try{await $('player').requestFullscreen()}catch{$('player').classList.toggle('expanded')}
};
$('import').onclick=()=>{pause();$('file').value='';$('file').click()};
$('file').onchange=e=>loadFile(e.target.files[0]);
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();if(!panel.open)loadFile(e.dataTransfer.files[0])});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape')$('player').classList.remove('expanded');
 if(e.target.matches('select,input'))return;
 if(['1','2','3'].includes(e.key)){changeView(['crew','pair','wait'][+e.key-1]);return}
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
 openPanel('导出短片','<p>检查浏览器的编码能力…</p>');
 const mode=await codecs();
 if(!panel.open||$('panelTitle').textContent!=='导出短片')return;
 const name='隔海的灯-'+versions[movie.mode]+'-第'+movie.pin+'夜';
 const voice=audible&&mode.opus?'含环境声':audible?'当前环境仅支持无声视频，可用新版 Chrome 打开本地文件重试':'环境声已关闭';
 openPanel('导出短片',`<p><b>${versions[movie.mode]} · 片尾回看第 ${movie.pin} 夜</b></p><p>960 × 540　·　12 帧 / 秒　·　${clock(movie.frames)}<br>${captions?'保留画面字幕':'不烧录对白字幕'}　·　${voice}</p>
 <button class="primary wide" id="save" ${mode.picture?'':'disabled'}>${mode.picture?'保存 WebM 视频':'浏览器不支持视频导出'}</button>
 <p>本机逐帧生成。导出期间请保持页面打开。</p>
 <div class="row"><button id="srt">下载字幕 SRT</button><button id="still">保存当前帧 PNG</button></div>
 ${mode.vp8?'<label><input id="compat" type="checkbox"> 兼容导出（较慢，文件较大）</label>':''}
 ${$('source').value==='3'&&imported?'<button id="log" class="wide">保存本局战报 JSON</button>':''}
 <div id="report" role="status"></div>`);
 if($('log'))$('log').onclick=()=>download(new Blob([JSON.stringify(imported)],{type:'application/json'}),'target.json');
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
