const $=id=>document.getElementById(id),stage=$('film'),panel=$('panel');
const records=examples.slice();
let movie,frame=0,shotIndex=-1,running=false,captions=true,audible=true;
let origin=0,loopId=0,track=null,ac,buffer,sourceNode,toastTimer;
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
function samples(){return track??=soundtrack(movie)}
function stopSound(){
 if(sourceNode){sourceNode.stop();sourceNode.disconnect();sourceNode=null}
}
function startSound(){
 stopSound();
 if(!audible||!running)return;
 try{
   ac??=new AudioContext({sampleRate:RATE});
   ac.resume().catch(()=>notice('未能播放环境声，请检查音频权限。'));
   if(!buffer){
     const pcm=samples();
     buffer=ac.createBuffer(1,pcm.length,RATE);buffer.copyToChannel(pcm,0);
   }
   sourceNode=ac.createBufferSource();sourceNode.buffer=buffer;
   sourceNode.connect(ac.destination);sourceNode.start(0,frame/FPS);
 }catch{notice('此浏览器无法播放环境声。')}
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
 const list=$('shots'),row=list.children[s.index];
 list.querySelector('[aria-current=true]')?.removeAttribute('aria-current');
 row.setAttribute('aria-current','true');
 const y=row.offsetTop-list.firstElementChild.offsetTop;
 if(y<list.scrollTop||y+row.offsetHeight>list.scrollTop+list.clientHeight)
   list.scrollTop=Math.max(0,y-list.clientHeight*.27);
 $('position').textContent=digits2(s.index+1)+' / '+digits2(movie.shots.length);
 for(const b of $('strip').children)b.setAttribute('aria-current',String(+b.dataset.n===s.n));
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
function drawList(){
 const list=$('shots');
 list.replaceChildren();
 for(const s of movie.shots){
   const row=document.createElement('button');row.className='shot';
   row.innerHTML=`<time>${clock(s.start)}</time>${s.n?'第 '+digits2(s.n)+' 夜　':''}${kindTitles[s.kind]}<span>${s.caption||'阿橘的十二夜'}</span>`;
   row.title=s.caption||'片头';row.onclick=()=>seek(s.start);list.appendChild(row);
 }
}
function drawStrip(){
 const strip=$('strip'),record=movie.record,out=surface(WIDTH,HEIGHT);
 strip.replaceChildren();
 const complete=movie.short?makeFilm(record,false,movie.pin):movie;
 for(const r of record.nights){
   const n=r.n,s=movie.shots.find(a=>a.n===n);
   const result=complete.shots.find(a=>a.n===n&&isResult(complete,a));
   const preview=complete.shots.find(a=>a.n===n&&a.kind==='tape')??result;
   render(out,complete,preview.end-8,false,true);
   const thumb=surface(256,144),g=thumb.getContext('2d');
   g.drawImage(out,0,0,256,144);
   const b=document.createElement('button');b.dataset.n=n;
   b.className='frame'+(s?'':' skipped')+(n===movie.pin?' pinned':'');
   b.title=`第 ${n} 夜 · ${bay(r.go)} · ${r.hit?'找到':'扑空'} · ${r.score} 分`+(s?'':' · 加入精剪');
   b.setAttribute('aria-label',b.title);
   b.innerHTML=`<b>${digits2(n)}<em class="${r.hit?'':'lost'}">${shortBay(r.go)} ${r.hit?'✓':'×'}</em></b>`;
   b.prepend(thumb);strip.append(b);
   b.onclick=()=>{
     if(!s){assemble(movie.record,true,n,n);notice('第 '+n+' 夜已成为主镜头，精剪已更新。')}
     else seek(s.start);
   };
 }
}
function assemble(record,short=false,pin=0,night=0){
 pause();track=buffer=null;$('notice').hidden=true;movie=makeFilm(record,short,pin);shotIndex=-1;
 const included=new Set(movie.shots.map(s=>s.n).filter(Boolean)).size,last=record.nights.at(-1);
 $('count').textContent=`${included} 夜 · ${movie.shots.length} 镜`;
 $('stat').textContent=`找到 ${last.found} 艘 · 复听 ${last.spent} 次 · ${last.score} 分`;
 $('subtitle').textContent=short&&included<last.n?'点亮暗格，将这一夜换入精剪':'选择一夜，跳转到对应镜头';
 $('focus').replaceChildren(new Option('自动 · 第 '+makeFilm(record,short).focus+' 夜','0'));
 for(const r of record.nights){
   const mark=r.call!==null?'复听 · ':!r.hit?'扑空 · ':'';
   $('focus').add(new Option('第 '+digits2(r.n)+' 夜 · '+mark+bay(r.go),r.n));
 }
 $('focus').value=pin;$('progress').max=movie.frames-1;
 $('all').setAttribute('aria-pressed',!short);$('short').setAttribute('aria-pressed',short);
 drawList();drawStrip();
 showFrame(night?movie.shots.find(s=>s.n===night)?.start??0:0);
}
function setRecord(data,label){
 const record=fromGame(data);
 const option=new Option(label+' · '+record.nights.length+' 夜',3);
 records[3]=record;
 if($('source').options.length>3)$('source').remove(3);
 $('source').add(option);$('source').value=3;
 assemble(record);
 notice(record.pending?'已剪入结算的夜晚。正在复听的一夜及其电费暂不计入。':'已成片 · '+movie.shots.length+' 个镜头，点击画面播放。');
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
$('sound').onclick=()=>{$('sound').setAttribute('aria-pressed',audible=!audible);startSound()};
$('full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 try{await $('player').requestFullscreen()}catch{$('player').classList.toggle('expanded')}
};
$('source').onchange=e=>assemble(records[+e.target.value],movie.short);
$('focus').onchange=e=>assemble(movie.record,movie.short,+e.target.value,+e.target.value);
$('short').onclick=()=>assemble(movie.record,true,movie.pin);
$('all').onclick=()=>assemble(movie.record,false,movie.pin);
$('import').onclick=()=>{pause();$('file').value='';$('file').click()};
$('file').onchange=e=>loadFile(e.target.files[0]);
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();if(!panel.open)loadFile(e.dataTransfer.files[0])});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape')$('player').classList.remove('expanded');
 if(e.target.matches('select,input'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(e.code==='Space'&&(!e.target.closest('button')||e.target===$('toggle'))){
   e.preventDefault();if(!e.repeat)toggle();
 }
 if(e.key==='Enter'&&e.target===stage)toggle();
});
// The interactive desk shows only public reports until the chosen bay is locked.
let voyage=null;
function desk(){
 if(!voyage)voyage={book:randomBook(),orders:[],pending:false};
 const {book,orders,pending}=voyage,m=plan(1000),g=play(m,book,orders,pending);
 const r=g.next,k=orders.length,last=g.log.at(-1);
 const status=last?`第 ${k} 夜去了${bay(last.chosen)}，船在${bay(last.y)}。${last.chosen===last.y?'找到！':'扑空。'}`:'每夜选一湾。找到一艘得 100 分，目标 1000 分。';
 const actions=r?`<div class="reading">第 <b>${k+1}</b> 夜　西湾 <b>${r.a.k}</b> 灯　东湾 <i>${10-r.a.k}</i> 灯<br>
 阿橘报<b>${bay(r.a.ear)}</b>　${pending?'复听报 <i>'+bay(r.call)+'</i>':'尚未复听'}<br>
 船在西湾的概率约为 ${(100*r.p).toFixed(1)}%</div>
 <div class="row"><button id="west">搜西湾</button><button id="listen" ${pending||g.own.uses===3?'disabled':''}>复听 −5</button><button id="east">搜东湾</button></div>
 <p>灯塔可能同时看错。阿橘首报有 65% 准确率，复听有 30% 机会重播旧声，新消息有 85% 准确率。</p>`:'<div class="reading">十二夜结束 · '+(g.own.score>=1000?'目标达成':'未达目标')+'</div>';
 openPanel('亲自搜救',`<p>${status}</p><p>${g.own.score} 分 / 1000　·　找到 ${g.own.found} 艘　·　剩 ${3-g.own.uses} 张券</p>
 ${actions}<div class="row">${r?'<button id="auto">自动跑完余下航程</button>':'<button id="fresh">再来一局</button>'}
 <button id="cut" class="primary" ${k?'':'disabled'}>${r?'剪已完成的夜晚':'生成我的短片'}</button></div>`);
 if(r){
   $('listen').onclick=()=>{voyage.pending=true;desk()};
   for(const i of sides)$(i?'east':'west').onclick=()=>{
     orders.push([+pending,i]);voyage.pending=false;desk();
   };
   $('auto').onclick=()=>{voyage.orders=auto(m,book,3,12,orders,pending);voyage.pending=false;desk()};
 }else $('fresh').onclick=()=>{voyage=null;desk()};
 $('cut').onclick=()=>{
   panel.close();setRecord({version:1,limit:1000,q,orders,pending,game:g},'我的搜救');
 };
}
$('game').onclick=desk;
let exporting=null;
$('close').onclick=()=>panel.close();
panel.oncancel=e=>{if(exporting){e.preventDefault();exporting.abort()}};
$('export').onclick=async()=>{
 openPanel('导出短片','<p>检查浏览器的编码能力…</p>');
 const mode=await codecs();
 if(!panel.open||$('panelTitle').textContent!=='导出短片')return;
 const name='阿橘的十二夜-'+(movie.short?'精剪':'全片');
 const voice=audible&&mode.opus?'含环境声':audible?'当前环境仅支持无声视频，可用新版 Chrome 打开本地文件重试':'环境声已关闭';
 openPanel('导出短片',`<p>960 × 540　·　12 帧 / 秒　·　${clock(movie.frames)}<br>${captions?'保留画面字幕':'不烧录对白字幕'}　·　${voice}</p>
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
assemble(records[0]);document.body.dataset.ready='yes';
