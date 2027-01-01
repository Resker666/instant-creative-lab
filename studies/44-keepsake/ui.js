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
const storageKey='cape.keepsake.v1';
let events=[],state,homeFrame=0,prior=null;
let movie,frame=0,shotIndex=-1,running=false,audible=true,captions=true,example=false;
let origin,loopId,toastTimer,ac,speaker,buffer,track,local=true;
const gate=()=>!complete(movie.a)&&frame===movie.frames-1;
const atEnd=()=>frame===movie.frames-1;
const book=()=>JSON.stringify({format,events});
try{
 prior=localStorage.getItem(storageKey);
 if(prior!==null)events=parseBook(JSON.parse(prior));
}catch{local=false}
function save(){
 if(local)try{
   if(localStorage.getItem(storageKey)!==prior)throw Error('另一页已更新。');
   localStorage.setItem(storageKey,book());prior=book();
 }catch{local=false;notice('本机写入受限或另一页已更新。请在记忆簿下载本页存档。')}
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
   stage.setAttribute('aria-label',(s.caption||'你又回来了')+'。点击播放或暂停');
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
function install({demo=false,pair=false,from=0,play=false}={}){
 if(movie)pause();
 example=demo;state=voyage(demo?sampleEvents:events);
 buffer=track=null;movie=cut(state,pair);shotIndex=-1;
 $('progress').max=movie.frames-1;
 const target=from==='end'?movie.frames-1:from==='beat'?movie.shots.at(-1).start:from;
 drawRoute();show(target);
 if(play)start();
}
function change(e){
 if(movie.b)return;
 events.push(e);save();
 const back=e==='N'||e.startsWith('R');
 install({from:back?'beat':movie.frames,play:true});
 if(back&&$('actions').getBoundingClientRect().top<0)$('screen').scrollIntoView();
}
function choose(e){if(gate())change(e)}
function preview(demo){
 homeFrame=frame;
 install({demo,pair:true,play:true});
}
const gateQuestions=['','潮水将退，谁先上船？','邮船在哪座海湾？','去哪边迎接末班渡轮？'];
const button=(id,title,style='')=>`<button id="${id}" class="${style}">${title}</button>`;
function commands(){
 const {a,b}=movie,n=a.path.length+1,s=movie.shots[shotIndex];
 const el=$('actions'),end=atEnd();
 $('transcript').textContent=b&&!samePage(s)&&captions?s.caption:'';
 $('screen').classList.toggle('choiceMode',gate()||end);
 if(b){
   el.innerHTML=`<div><h2>${example?'对照样片':'我的对照'} · 同一条航线</h2>
   <p><b>左边初见</b>，<i>右边记得</i>。${itinerary(a)}</p></div>
   <div class="tools">${button('diff','下一处不同')}${button('leave','回到我的船','primary')}</div>`;
   $('leave').onclick=()=>install({from:homeFrame});
   const diffs=movie.shots.filter(d=>!samePage(d));
   $('diff').disabled=!diffs.length;
   $('diff').onclick=()=>{pause();seek((diffs.find(d=>d.index>s.index)??diffs[0]).end-1)};
   return;
 }
 if(gate()){
   const tape=n>1&&!a.tape,lead=canLead(state);
   const hint=n===1?'另一位将乘末班渡轮赶来。':a.tape===n?'复听完毕，请选湾。':
      '西湾有风车，东湾有石拱。'+(tape?'磁带只够用一次。':'磁带已用完。');
   el.innerHTML=`<div><h2>${gateQuestions[n]}</h2><p>${hint}</p></div>
     ${lead?button('lead','请'+crew[state.beats[n].who]+(n===2?'照旧海图领航':'打灯引路'),'primary'):''}
     <div class="decision ${tape?'':'two'}">${button('west',n===1?'西湾 · 接小满':'驶向西湾')}
     ${tape?button('listen','复听一次'):''}${button('east',n===1?'东湾 · 接阿墨':'驶向东湾')}</div>`;
   $('west').onclick=()=>choose('W');$('east').onclick=()=>choose('E');
   if(tape)$('listen').onclick=()=>choose('T');
   if(lead)$('lead').onclick=()=>choose('L');
   return;
 }
 if(end){
   const changed=cut(state,true).shots.some(d=>!samePage(d));
   el.innerHTML=`<div><h2>${endNames[outcome(a)]}${lit(state)?' · 船票灯':''}</h2>
    <p>${changed?'用相同的航向，看看初次相遇会怎样。':'再过一夜，听听同伴还记得什么。'}</p></div>
    <div class="tools">${button('compare',changed?'与初见对照':'看对照样片')}${button('again','带着记忆重开','primary')}</div>`;
   $('compare').onclick=()=>preview(!changed);
   $('again').onclick=()=>change('N');
   return;
 }
 if(!a.path.length&&s.page.kind==='title'){
   el.innerHTML=`<div><h2>再见面时，他们还记得你吗？</h2><p>掌舵一夜，重开后再听听他们的回答。</p></div>
     <div class="tools">${button('demo','看对照样片')}${button('start',running?'直达选择':'▶　开始放映','primary')}</div>`;
   $('demo').onclick=()=>preview(true);
   $('start').onclick=()=>running?seek(movie.frames-1):start();
   return;
 }
 const heading=s.page.kind==='gift'?'尾声 · 船票灯':chapters[s.n];
 el.innerHTML=`<div><h2>${heading}</h2><p>${complete(a)?itinerary(a):'下一次选择在 '+clock(movie.frames)+'，放映将在这里停下。'}</p></div>
  <div class="tools">${button('skip',complete(a)?'直达片尾':'直达选择','primary')}</div>`;
 $('skip').onclick=()=>seek(movie.frames-1);
}
function portrait(i){
 const c=surface(120,120);
 useCanvas(c);
 stripe(0,120,i?['#1c395a','#459a9b','#ffa567']:['#603659','#d57960','#ffcf89']);
 for(let j=0;j<7;j++)glimmer((57*j+8)%120,13+j*13,.48,j);
 guest(i,i?59:62,i?63:77,i?1.19:.99,1);
 return c;
}
function drawRoute(){
 const {a,b}=movie;
 $('lineTitle').textContent=example?'样片里的记忆':'他们记得';
 $('reset').disabled=!!b||!a.path.length;
 $('saved').textContent=events.length;
 $('night').textContent='第 '+digits(state.night)+' 夜';
 $('tape').textContent=b?'同航向对照':'复听磁带　'+(a.tape?'0':'1')+' / 1';
 $('people').replaceChildren();
 state.people.forEach((actor,i)=>{
   const btn=document.createElement('button');
   const last=actor.notes.at(-1)?.text??(i?'我在东湾，守着一台电台。':'我在西湾，等一艘亮灯的船。');
   btn.id='guest'+i;
   btn.innerHTML=`<div><strong>${crew[i]}</strong><small><i>${job[i]} · </i>${actor.notes.length?actor.notes.length+' 条记忆':'初见'}</small>
     <p>${last}</p></div><span>›</span>`;
   btn.prepend(portrait(i));btn.onclick=()=>diary(i);$('people').append(btn);
 });
 $('branch').replaceChildren();
 for(const n of [1,2,3]){
   const done=a.path.length>=n;
   const btn=document.createElement('button');
   btn.id='act'+n;btn.className='chapter';btn.dataset.index=n;
   btn.disabled=!done;
   const label=(state.guides[n]?'领航 · ':'')+(n===1?crew[a.path[0]]:bay[a.path[n-1]]);
   const text=done?(b?'跳转':'倒带'):a.path.length===n-1?'待选':'未到';
   btn.innerHTML=`<small>${digits(n)}</small><strong>${chapters[n]}</strong><span>${done?label:''}</span><em>${text}</em>`;
   btn.onclick=()=>b?seek(movie.shots.find(s=>s.n===n).start):change('R'+n);
   $('branch').append(btn);
 }
 const helped=state.guides.filter(Boolean).length;
 $('gift').innerHTML=`<div class="heading"><h3>${lit(state)?'船票灯已点亮':'一盏船票灯'}</h3><small>${helped} / 2</small></div>
 <p>${lit(state)?'两人都为你带了路。片尾见。':'再走熟悉的航线，请两位同伴各带一次路，看看片尾会多出什么。'}</p>`;
 $('hint').textContent=local?'选择自动保存。点同伴读记忆，点已选幕次倒带。':'本页暂存，关闭前请从记忆簿下载 JSON。';
}
function diary(i,offset=0){
 const a=state.people[i],end=a.notes.length-offset;
 const lines=a.notes.slice(Math.max(0,end-10),end).reverse().map(item=>
   `<li><small>第 ${item.night} 夜 · ${names[item.n]}　/　操作 ${item.index}</small>${item.text}</li>`).join('');
 openPanel((example?'样片 · ':'')+crew[i]+'的记忆',`<p>先上船 ${a.boarded} 次　·　搭渡轮 ${a.waited} 次　·　察觉倒带 ${a.rewinds} 次</p>
   <div class="reading">${a.mail?'认得去西湾的航路':'还没有找过邮船'}　·　${a.ferry?'会从东湾打灯引路':'还没在海上等过接应'}</div>
   ${lines?`<ol>${lines}</ol>`:'<p>第一次见面。做出选择后，这里会写下我经历的事。</p>'}
   <div class="row">${offset?button('newer','更新十条'):''}${end>10?button('older','更早十条'):''}${button('other','读'+crew[1-i]+'的记忆')}</div>`);
 if($('older'))$('older').onclick=()=>diary(i,offset+10);
 if($('newer'))$('newer').onclick=()=>diary(i,offset-10);
 $('other').onclick=()=>diary(1-i);
 panel.scrollTop=0;
}
function backup(){
 download(new Blob([book()],{type:'application/json'}),'你又回来了-记忆簿.json');
}
function replaceBook(next){
 const incoming=voyage(next);
 openPanel(next.length?'换一本记忆簿？':'从初见开始？',`<p>${next.length?
   '将打开第 '+incoming.night+' 夜，共 '+next.length+' 步操作。':'小满和阿墨会忘记以前的经历。'}
   确定后会覆盖本页当前进度。想留住它，可以先下载备份。</p>
   <div class="row">${button('backup','先备份当前进度')}${button('apply','确认替换','primary')}</div>`);
 $('backup').onclick=backup;
 $('apply').onclick=()=>{
   panel.close();events=next;save();install({from:events.length?'end':0});
 };
}
function shelf(){
 const st=voyage(events);
 openPanel('我的记忆簿',`<p>第 ${st.night} 夜　·　${events.length} 步操作　·　${local?'本机自动保存':'仅本页有效，请及时下载'}</p>
 <div class="reading"><b>${itinerary(st.route)||'等待第一次靠岸'}</b><br>小满 ${st.people[0].notes.length} 条　·　阿墨 ${st.people[1].notes.length} 条</div>
 <p>重开一夜会保留角色记忆。进度条、样片和对照不会写入记录。下载的 JSON 包含选湾、复听、领航、重开和倒带的顺序。</p>
 <div class="row">${button('load','导入 JSON')}${button('store','下载 JSON','primary')}</div>
 <div class="row">${button('fresh','清空记忆，回到初见')}</div>
 <p id="status" role="status">导入前会核对操作顺序，并请你确认替换。仅接受本作的记忆簿。</p>`);
 $('store').onclick=backup;
 $('load').onclick=()=>{$('file').value='';$('file').click()};
 $('fresh').onclick=()=>replaceBook([]);
}
$('archive').onclick=shelf;
$('file').onchange=async e=>{
 const file=e.target.files[0],status=$('status');if(!file||!status)return;
 try{
   if(file.size>2097152)throw Error('请使用 2 MB 以内的记忆簿。');
   const next=parseBook(JSON.parse(await file.text()));
   if(panel.open&&status.isConnected)replaceBook(next);
 }catch(e){status.textContent=e instanceof SyntaxError?'文件不是有效的 JSON。':e.message}
};
$('guide').onclick=()=>{
 openPanel('你又回来了',`<p><strong>第一夜</strong>　先接一个同伴，再去找孩子们的信，最后接应另一人的渡轮。西湾有风车，东湾有石拱。后两幕可以选一幕复听磁带。</p>
 <p><strong>再过一夜</strong>　重新接同一个人。他记得上回找信的经历，另一人记得渡轮停在哪里。让他们各带一次路，片尾会有一份礼物。</p>
 <p><strong>改变过去</strong>　点已选幕次倒带，退还从那一幕起用过的磁带。亲历者会察觉时间倒转。拖进度条只回放画面。</p>
 <p><strong>回到船上</strong>　记忆簿按选择保存。再次打开时停在最近的选择点或片尾。点角色头像翻看各自的回忆。</p>
 ${movie.b?'':button('watchDemo','看两次相遇的对照样片','primary wide')}`);
 if($('watchDemo'))$('watchDemo').onclick=()=>{panel.close();preview(true)};
};
$('reset').onclick=()=>change('N');
$('toggle').onclick=stage.onclick=toggle;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('progress').oninput=e=>seek(+e.target.value);
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',captions=!captions);show(frame);commands()};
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
 if(['1','2'].includes(e.key)&&gate()&&!e.repeat)choose(e.key==='1'?'W':'E');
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
   $('still').onclick=()=>stage.toBlob(b=>download(b,'你又回来了-'+frame+'.png'));
   return;
 }
 openPanel('导出短片','<p>检查浏览器的编码能力…</p>');
 const mode=await codecs();
 if(!panel.open||$('panelTitle').textContent!=='导出短片')return;
 const name='你又回来了-'+tag(movie.a)+(movie.b?'-对照':'');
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
install({from:events.length?'end':0});document.body.dataset.ready='yes';
