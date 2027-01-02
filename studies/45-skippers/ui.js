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
let movie,frame=0,shotIndex=-1,running=false,audible=true,captions=true,manual=false;
let origin,loopId,toastTimer,ac,speaker,buffer,track;
const atEnd=()=>frame===movie.frames-1;
const current=()=>movie.shots[shotIndex];
const turn=()=>current().row?.t??(shotIndex?COUNT-1:0);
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
 if($('start'))$('start').textContent=running?'暂停':'▶　旁观整夜';
 if($('resume'))$('resume').textContent=running?'暂停':atEnd()?'再看一夜':'继续航行';
 $('toggle').classList.toggle('playing',running);
 $('toggle').setAttribute('aria-label',running?'暂停':atEnd()?'重播':'播放');
}
function show(f){
 const end=atEnd(),stop=shotIndex>=0&&frame===current().end-1;
 frame=Math.max(0,Math.min(Math.floor(f),movie.frames-1));
 const s=render(stage,movie,frame,captions);
 $('progress').value=frame;
 $('progress').style.setProperty('--pct',100*frame/(movie.frames-1)+'%');
 $('time').textContent=clock(frame)+' / '+clock(movie.frames);
 $('progress').setAttribute('aria-valuetext',clock(frame));
 if(shotIndex!==s.index||end!==atEnd()||stop!==(frame===s.end-1)){
   shotIndex=s.index;commands();updateBar();
   stage.setAttribute('aria-label',(s.caption||'两位船长')+'。点击播放或暂停');
 }
}
function pause(){
 running=false;cancelAnimationFrame(loopId);stopSound();updateBar();
}
function loop(){
 if(!running)return;
 const f=Math.floor((performance.now()-origin)*FPS/1000);
 if(manual){
   const stop=movie.shots.find(s=>s.row&&s.page.kind!=='radio'&&s.end-1>frame&&s.end-1<=f);
   if(stop){pause();show(stop.end-1);return}
 }
 if(f>=movie.frames-1){pause();show(movie.frames-1);return}
 if(f!==frame)show(f);
 loopId=requestAnimationFrame(loop);
}
function sync(){
 syncSound();origin=performance.now()-frame*1000/FPS;
}
function start(){
 if(running)return;
 if(atEnd())show(0);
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
const firstFrame=(t,f=movie)=>f.shots[1+2*t].start;
const button=(id,title,style='')=>`<button id="${id}" class="${style}">${title}</button>`;
const promptLabel=['建议收信','建议接人','旁观'];
const flagKeys=['west','east','none'];
function install(plan,from=0,play=false){
 if(movie)pause();
 movie=assemble(plan);track=buffer=null;shotIndex=-1;
 $('progress').max=movie.frames-1;
 $('scenario').value=movie.plan.chart;
 show(from);if(play)start();
}
function jump(t){pause();seek(firstFrame(t)+5)}
function advise(d){
 const t=turn(),plan=movie.plan;
 const flags=plan.flags.slice(0,t)+symbol(d)+plan.flags.slice(t+1);
 const old=movie.rows[t];
 install({...plan,flags},firstFrame(t)+5,running);
 const r=movie.rows[t];
 const names=r.result.flatMap((v,i)=>v!==old.result[i]?[captains[i]]:[]);
 notice('第 '+(t+1)+' 潮 · '+promptLabel[d]+'。'+(names.length?names.join('、')+'改了主意。':'两位船长的最终决定没变。'));
}
const portraits=[0,1].map(i=>{
 const c=surface(120,120);useCanvas(c);
 stripe(0,120,i?['#172b57','#388996','#ffa567']:['#623360','#df7765','#ffcf89']);
 for(let j=0;j<7;j++)glimmer((57*j+8)%120,13+j*13,.48,j);
 guest(i,i?59:62,i?63:77,i?1.19:.99,1);
 return c;
});
function drawWatch(r,opening,settled){
 const plan=movie.plan;
 $('radio').setAttribute('aria-pressed',plan.radio);
 $('radio').innerHTML='<span></span>'+(plan.radio?'船间通话':'船间静默');
 $('people').replaceChildren();
 for(const i of [0,1]){
   const a=r.ideas[i],d=r.result[i],power=settled?r.power[i]:r.before[i].power;
   const btn=document.createElement('button');
   btn.id='captain'+i;
   const detail=opening?(i?'听不得东湾有人等船。':'西湾还有孩子们的来信。'):explain(r,i);
   const status=opening?memoryText(plan.past[i]):(a.first===d?'':places[a.first]+' → ')+rankName(d);
   btn.innerHTML=`<div class="bio"><div class="heading"><strong>${captains[i]}</strong>
     <span class="fuel" aria-label="体力 ${power} 格" title="体力 ${power} / 3">${[1,2,3].map(n=>`<i class="${n<=power?'on':''}"></i>`).join('')}</span></div>
     <span>${hulls[i]}　·　${status}</span></div>
     <p>${detail}</p><em>${opening?'看偏好':'看依据'} ›</em>`;
   btn.prepend(portraits[i]);btn.onclick=()=>inspectChoice(i);
   $('people').append(btn);
 }
 $('tide').textContent='第 '+digits(r.t+1)+' 潮 · 岸上广播';
 $('weather').textContent=windText(r);
 $('calls').textContent=callText(r);
 flagKeys.forEach((id,d)=>{
   $(id).setAttribute('aria-pressed',r.flag===d);
   $(id).onclick=()=>advise(d);
 });
 const last=movie.rows[r.t-(settled?0:1)],n=last?total(last.served):0;
 const counts=last?.served||[0,0];
 $('totals').innerHTML=`<div class="heading"><h3>已完成</h3><span>${n} / ${total(movie.calls)}</span></div>
   <div class="meter"><i style="width:${100*n/total(movie.calls)}%"></i></div>
   <p>信袋 ${counts[0]} / ${movie.calls[0]}　 ·　 旅客 ${counts[1]} / ${movie.calls[1]}　 ·　 错过 ${last?total(last.lost):0}</p>`;
}
function commands(){
 const s=current(),opening=!shotIndex,end=s.page.kind==='ending';
 const r=movie.rows[turn()],settled=end||!opening&&s.page.kind!=='radio';
 drawWatch(r,opening,settled);
 const action=$('actions');
 if(opening){
   action.innerHTML=`<div><h2>八次潮汐，两艘小船</h2><p>你留在岸上，看他们如何分工。</p></div>
     <div class="tools">${button('once','逐潮看')}${button('start','▶　旁观整夜','primary')}</div>`;
   $('start').onclick=()=>{manual=false;toggle()};
   $('once').onclick=()=>{manual=true;jump(0);start()};
 }else{
   const text=end?finalLine(movie):s.caption;
   action.innerHTML=`<div><h2>${end?'破晓 · 航行小结':'第 '+digits(r.t+1)+' 潮 · '+phase(r)}</h2><p>${text}</p></div>
    <div class="tools">${end?button('restart','换个潮表'):button('mode',manual?'逐潮暂停':'连续播放')}${button('resume','继续航行','primary')}</div>`;
   if(end)$('restart').onclick=()=>shelf();
   else{
     $('mode').setAttribute('aria-pressed',manual);
     $('mode').onclick=()=>{
       manual=!manual;commands();updateBar();
       notice(manual?'每次返航后暂停。':'连续播放到天亮。');
     };
   }
   $('resume').onclick=()=>{if(atEnd())manual=false;toggle()};
 }
 $('rail').innerHTML=movie.rows.map(b=>`<button id="turn${b.t+1}" aria-current="${s.row===b}" title="第 ${b.t+1} 潮 · ${windText(b)} · ${promptLabel[b.flag]}">
    <small>${digits(b.t+1)}</small><span>${b.flag!==H?'荐'+places[b.flag]:b.wind===H?'风平':b.wind===W?'西逆风':'东逆风'}</span></button>`).join('');
 movie.rows.forEach(b=>$('turn'+(b.t+1)).onclick=()=>jump(b.t));
}
function reasoning(r){
 const [a,b]=r.ideas,who=captains[r.speaker];
 if(r.reply){
   const {base,bonus,threshold,accepts}=r.reply;
   return who+(base===null?'没有体力，无法护航。':'护航得分 '+base+' + '+bonus+' = '+(base+bonus)+'，原意向 '+threshold+' 分。')+
     (accepts?'愿意改道。':'没有成行，发出邀请的人留港。');
 }
 if(r.kind==='yield')return '两船争同一份任务。换去其他安全选项，小满少 '+a.margin+' 分，阿墨少 '+b.margin+' 分。'+
  (a.margin===b.margin?'同分轮换，':'')+who+'让航。';
 if(r.kind==='silent')return '船间不交换意向。岸上广播仍然可用。';
 return r.escort?'两人都已选了逆风湾，一起护航。':'两人各按最初意向行动。';
}
function inspectChoice(i){
 const r=movie.rows[turn()],a=r.ideas[i],me=r.before[i];
 const options=a.options.map(v=>{
   const detail=v.blocked||v.parts.map(([k,n])=>k+' '+(n>0?'+':'')+n).join('　');
   return `<div class="option"><div class="heading"><b>${rankName(v.d)}${v.d===a.first?' · 首选':''}</b><b>${v.score??'—'}</b></div><p>${detail}</p></div>`;
 }).join('');
 openPanel(captains[i]+' · 第 '+digits(r.t+1)+' 潮',`<p>${hulls[i]}　·　出发前体力 ${me.power} / 3　·　${memoryText(me.past)}</p>
 <div class="reading">${explain(r,i)}<br><b>${rankName(a.first)}</b>　→　<i>${rankName(r.result[i])}</i></div>
 ${options}<p>${reasoning(r)}</p>
 <p>${windText(r)}　·　${promptLabel[r.flag]}　·　返航后体力 ${r.power[i]} / 3</p>
 <div class="row">${button('other','看'+captains[1-i]+'的决定')}${button('see','看这一潮','primary')}</div>`);
 $('other').onclick=()=>inspectChoice(1-i);
 $('see').onclick=()=>{panel.close();jump(r.t);start()};
 panel.scrollTop=0;
}
function compare(){
 const films=[true,false].map(radio=>simulate({...movie.plan,radio}));
 const scores=films.map(f=>total(f.served)),delta=scores[0]-scores[1];
 const verdict=delta?'通话时'+(delta>0?'多':'少')+'完成 '+Math.abs(delta)+' 份请求。':'两种方式完成的总数相同。';
 const rows=films[0].rows.map((r,t)=>{
   const change=r.result.join()!==films[1].rows[t].result.join();
   const cells=films.map((f,j)=>{
     const row=f.rows[t],v=row.result.map(d=>['西','东','港'][d]).join(' / ');
     return `<button data-mode="${j}" data-t="${t}" id="cell${j}-${t}">${v} <small>+${total(row.done)}</small></button>`;
   }).join('');
   return `<div class="matrix ${change?'changed':''}"><small>${digits(t+1)}</small>${cells}</div>`;
 }).join('');
 openPanel('同一夜，两种结果',`<p>${charts[movie.plan.chart].name}　·　${verdict}<br>潮表、广播和记忆相同，只切换船间通信。</p>
 <div class="matrix"><small>潮</small><b>通话　${scores[0]} / ${total(movie.calls)}</b><b>静默　${scores[1]} / ${total(movie.calls)}</b></div>
 ${rows}<p>每格依次是小满、阿墨的去向和本潮完成数。金色行表示去向不同。点格子切到对应版本。关闭窗口保留原方案。</p>`);
 for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{
   panel.close();install(films[+b.dataset.mode].plan,firstFrame(+b.dataset.t)+5);
 };
}
$('compare').onclick=compare;
$('radio').onclick=()=>{
 const radio=!movie.plan.radio;
 install({...movie.plan,radio},frame,running);
 notice((radio?'恢复通话':'船间静默')+'，已按相同潮表重算整夜。');
};
function savePlan(){
 const packet={format:'cape-skippers-1',plan:movie.plan};
 download(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}),'两位船长-航行方案.json');
}
function shelf(draft=movie.plan,status=''){
 const opts=charts.map((c,i)=>`<option value="${i}" ${i===draft.chart?'selected':''}>${c.name}</option>`).join('');
 const past=draft.past;
 openPanel('航行方案',`<div class="row"><label for="chart">潮表</label><select id="chart">${opts}</select></div>
 <div class="row"><label for="comms">船间电台</label><select id="comms"><option value="1">通话</option><option value="0">静默</option></select></div>
 <p>小满　${memoryText(past[0])}<br>阿墨　${memoryText(past[1])}</p>
 <div class="row">${button('amnesia','初次出海')}${button('regret','带着遗憾')}</div>
 <div class="reading">已建议 ${draft.flags.replaceAll('-','').length} 潮　·　<b>${draft.flags.split('').map(c=>({'-':'·',W:'西',E:'东'})[c]).join(' ')}</b></div>
 <div class="row">${button('clear','撤回全部建议')}${button('apply','应用并回片头','primary')}</div>
 <p>下载当前已应用的方案，或导入第 44 轮记忆簿、第 45 轮方案。更改只在点「应用」后生效，刷新将恢复默认。</p>
 <div class="row">${button('load','导入 JSON')}${button('store','下载当前方案')}</div><p id="status" role="status"></p>`);
 $('status').textContent=status;
 $('comms').value=+draft.radio;
 const read=()=>({...draft,chart:+$('chart').value,radio:!!+$('comms').value});
 $('apply').onclick=()=>{panel.close();install(read())};
 $('clear').onclick=()=>shelf({...read(),flags:'--------'});
 $('amnesia').onclick=()=>shelf({...read(),past:clearPast()});
 $('regret').onclick=()=>shelf({...read(),past:remembered()});
 $('store').onclick=savePlan;
 $('load').onclick=()=>{$('file').value='';$('file').click()};
 $('file').onchange=async e=>{
   const f=e.target.files[0],el=$('status');if(!f||!el)return;
   try{
     if(f.size>2097152)throw Error('请选择 2 MB 以内的 JSON。');
     const next=archivePlan(JSON.parse(await f.text()),read());
     if(panel.open&&el.isConnected)shelf(next,'已核对记录，点「应用」查看这段航行。');
   }catch(e){el.textContent=e instanceof SyntaxError?'文件不是有效的 JSON。':e.message}
 };
}
$('archive').onclick=()=>shelf();
$('scenario').replaceChildren(...charts.map((c,i)=>new Option(c.name,i)));
$('scenario').onchange=()=>{install({...movie.plan,chart:+$('scenario').value});notice('已换潮表。保留记忆、通信设置和各潮建议。')};
$('guide').onclick=()=>openPanel('两位船长',`<p><strong>八潮一夜</strong>　西湾收信，东湾接人。每份请求最多等两潮，天亮就截止。两人每潮各选一个去处。出海耗一格体力，留港补两格，上限三格。</p>
 <p><strong>决定</strong>　小满牵挂来信，阿墨更关心旅客。他们还会考虑紧急程度、体力、先前的记忆和岸上的建议。点头像看各项得分。</p>
 <p><strong>电台</strong>　风平时一船接一份。逆风需要两船护航才能接一份。通话可以请求帮助，也可以协商让航。静默时，两船可能重复跑一趟或独自折返。</p>
 <p><strong>试试看</strong>　从第二潮开始，点「建议收信」，再点「旁观」撤回。建议给该湾加四分，最终由船长决定。切换船间通信会从第一潮重算。</p>
 <p><strong>记忆</strong>　航行方案可选择不同潮表，或导入上一轮记忆簿。每次应用后可导出当前版本的影片和方案。</p>`);
$('toggle').onclick=stage.onclick=toggle;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('progress').oninput=e=>seek(+e.target.value);
$('cc').onclick=()=>{$('cc').setAttribute('aria-pressed',captions=!captions);show(frame)};
$('sound').onclick=()=>{$('sound').setAttribute('aria-pressed',audible=!audible);if(running)sync()};
$('full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 try{await $('player').requestFullscreen()}catch{$('player').classList.toggle('expanded')}
};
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
let exporting=null;
$('close').onclick=()=>panel.close();
panel.oncancel=e=>{if(exporting){e.preventDefault();exporting.abort()}};
$('export').onclick=async()=>{
 openPanel('导出短片','<p>检查浏览器的编码能力…</p>');
 const mode=await codecs();
 if(!panel.open||$('panelTitle').textContent!=='导出短片')return;
 const name='两位船长-'+charts[movie.plan.chart].name+(movie.plan.radio?'-通话':'-静默');
 const voice=audible&&mode.opus?'含环境声':audible?'当前环境仅支持无声视频，可用新版 Chrome 打开本地文件重试':'环境声已关闭';
 openPanel('导出短片',`<p><b>${name} · ${movie.frames} 帧</b></p><p>960 × 540　·　12 帧 / 秒　·　${clock(movie.frames)}<br>${captions?'保留画面字幕':'不烧录对白字幕'}　·　${voice}</p>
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
install(defaults());document.body.dataset.ready='yes';
