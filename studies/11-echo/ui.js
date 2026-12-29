const $=id=>document.getElementById(id);
const dlg=$('panel'),KEY='echo11-v1',NUM='一二三四五六';
const nightName=j=>'第'+NUM[j]+'夜',when=t=>t>END?'清晨':nightName(t-1);
let s=startGame(),review=false,saved=false;
try{
 const entry=JSON.parse(localStorage.getItem(KEY));
 const data=restore(entry?.state);
 if(data){
   s=data;review=!s.dawn&&(s.picks.length===END||s.picks.length>0&&entry.review===true);
 }
}catch{}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({state:s,review}));saved=true}
 catch{saved=false}
}
function face(i){
 const a=surface(110,136),out=surface(86,86);
 portrait(a,i,1);useCanvas(out);
 rect(0,0,86,86,['#df9446','#bd7654','#478094','#94718b'][i]);
 ctx.drawImage(a,-12,-5);out.className='face';out.ariaHidden='true';return out;
}
function fillFaces(){
 document.querySelectorAll('[data-face]').forEach(el=>el.replaceWith(face(+el.dataset.face)));
}
const avatar=i=>`<span data-face="${i}"></span>`;
const color=v=>v>0?'good':v<0?'bad':'';
const points=v=>`<span class="number ${color(v)}">${sign(v)}</span>`;
const wave='<span class="wave" aria-hidden="true">'+
 [4,10,7,16,11,6,12,7,3].map(v=>`<i style="height:${v}px"></i>`).join('')+'</span>';
const button=(id,label,kind='')=>`<button id="${id}" class="${kind}">${label}</button>`;
let data,current,focusId,stage,phase,deliveries=[],onAir=false;
function render(){
 save();
 data=inspect(s);
 stage=s.finished?'end':s.dawn?'vote':review?'mail':'ask';
 current=s.picks.length-Number(stage!=='ask');
 const night=nights[current],option=story(s,current);
 focusId=night.witness;
 let tag=who(focusId)+' · '+port(focusId)+'的'+people[focusId].role;
 let title=night.title,words=night.ask,buttons,hint;
 if(stage==='ask'){
   buttons=night.options.map((opt,k)=>button('pick'+k,opt.label,k?'':'primary')).join('');
   hint='信任达 +2 愿同行 · 六夜后需 3 人';
 }else if(stage==='mail'){
   tag=when(tickOf(s))+' · '+who(focusId)+'的回信';
   title=option.headline.replace(/。$/,'');
   words=option.detail;
   buttons=button('next',current===END-1?'等最后一班信':'进入'+nightName(current+1),'primary')+
     button('listen','听回声 · 查看广播');
   const next=neighbours(focusId).find(i=>people[focusId].ferry!==i);
   hint='信船送往'+who(people[focusId].ferry)+'，短波传给'+who(next);
 }else if(stage==='vote'){
   focusId=data.crew[0]??0;
   tag='清晨 · 最后一班信已送达';
   title='雾起前的表决';
   words='四岛都收到了六晚的消息。信任达到 +2 的人愿意领航。'+
     (s.air.length<LIMIT?'还能广播 '+(LIMIT-s.air.length)+' 次原文，表决后就不能改了。':'电池已用完。你可以再看看他们的回信。');
   buttons=button('prepare','翻看风声簿','primary')+button('vote','请四岛表决');
   hint='现在有 '+data.crew.length+' 人愿意同行';
 }else{
   focusId=data.crew[0]??0;
   tag='航行结局 · '+data.crew.length+' 人同行';
   [title,words]=result(data.crew.length);
   buttons=button('compare','查看表决与对照','primary')+button('again','重新启航');
   hint='点击头像，收听最后的答复';
 }
 $('clock').innerHTML=(stage==='end'?'归航':s.dawn?'清晨':nightName(current))+
  '<span class="lamps" aria-hidden="true">'+nights.map((_,j)=>
  `<i class="${!s.dawn&&j===current?'now':s.dawn||j<current?'on':''}"></i>`).join('')+'</span>';
 $('team').innerHTML=`同行 <b>${data.crew.length}</b> 人`;
 $('power').innerHTML=`<i style="--left:${100*(LIMIT-s.air.length)/LIMIT}%"></i>电池 <b>${LIMIT-s.air.length}</b>`;
 $('names').innerHTML=all.map(i=>{
   const sc=data.scores[i];
   return `<button id="npc${i}" class="plate ${!s.dawn&&focusId===i?'active':''}"
     aria-label="${port(i)}，${who(i)}，信任 ${sign(sc)}，${rank(sc)}，查看来信">
    ${avatar(i)}<span>${who(i)}<strong>${sign(sc)}</strong>
    <small class="${vote(sc)?'good':''}">${s.finished?(vote(sc)?'已上船':'留守'):rank(sc)}</small></span></button>`;
 }).join('');
 $('desk').innerHTML=`<div class="radio"><canvas id="speaker" width="110" height="136"></canvas></div>
  <div class="speechBox"><div class="intro"><div class="tag">${wave} ${tag}</div><h2>${title}</h2></div>
  <p id="speech">${words}</p></div>
  <div class="buttons">${buttons}<div class="hint">${hint}</div></div>`;
 fillFaces();
 for(const i of all)$('npc'+i).onclick=()=>person(i);
 if(stage==='ask'){
   for(const k of [0,1])$('pick'+k).onclick=()=>{if(choose(s,k)){review=true;render()}};
 }else if(stage==='mail'){
   $('listen').onclick=()=>openStory(current);
   $('next').onclick=()=>{if(s.picks.length===END)advance(s);review=false;render()};
 }else if(stage==='vote'){
   $('prepare').onclick=journal;
   $('vote').onclick=()=>{if(advance(s))render()};
 }else{
   $('compare').onclick=compare;
   $('again').onclick=resetPrompt;
 }
 deliveries=[];
 if(review||stage==='vote'){
   for(const reports of data.stories)for(const r of reports)for(const path of r.via){
     if(path.length>1&&path.length+r.id-1===tickOf(s))deliveries.push(path.slice(-2));
   }
 }
 onAir=!s.finished&&s.air.some(a=>a.tick===tickOf(s));
 phase=s.dawn?0:Math.floor(current/2);
 paint(1.05);
}
function paint(t){
 drawSea($('sea'),t,phase,deliveries,onAir);
 const emotion=stage==='end'?(data.crew.length>=3?'happy':'sad'):'calm';
 portrait($('speaker'),focusId,t,emotion);
}
let lastFrame=0;
const still=matchMedia('(prefers-reduced-motion: reduce)');
function loop(ms){
 if(!dlg.open&&!document.hidden&&!still.matches&&ms-lastFrame>58){
   paint(1.05+ms/1000);lastFrame=ms;
 }
 requestAnimationFrame(loop);
}
function show(title,body){
 $('panelTitle').textContent=title;
 $('sheet').innerHTML=body;fillFaces();
 if(!dlg.open)dlg.showModal();
 $('close').focus({preventScroll:true});dlg.scrollTop=0;
}
function bindStories(){
 for(const el of $('sheet').querySelectorAll('[data-story]')){
   el.onclick=()=>openStory(+el.dataset.story);
 }
}
function attribution(r){
 const paths=r.seen?'亲眼所见':r.via.map(chain).join('<br>')||'岛间来信还在路上';
 return paths+(r.via.length===2?'<br>两路同源，只计一次':'')+
   (r.air!==null?'<br>'+when(r.air)+' · 收到船长的原文广播':'');
}
function earlier(r){
 if(!r.corrected||!r.heard)return '';
 const tick=r.id+r.via[0].length-1;
 if(tick>r.air)return '<span class="note">先收到广播，此后转述未改变判断。</span>';
 const before={...r,complete:false},delta=story(s,r.id).brief[r.i];
 return '<span class="note">最初的评价 '+sign(delta)+'「'+reaction(s,before)+'」</span>';
}
function person(i){
 const npc=people[i],sc=data.scores[i];
 const line=s.finished?(vote(sc)?npc.yes:npc.no):'我想'+npc.value+'。';
 const news=data.stories.slice().reverse().map(row=>{
   const r=row[i],opt=story(s,r.id);
   if(r.arrived===null)return `<p class="note">${nightName(r.id)} · 消息还在途中</p>`;
   return `<button class="row" data-story="${r.id}"><span>
     <span class="tag">${nightName(r.id)} · ${r.method} · ${sign(r.value)}</span>
     ${opt.headline}${r.complete?opt.detail:''}
     <small>${attribution(r)}</small>${earlier(r)}
     <q>${reaction(s,r)}</q></span></button>`;
 }).join('');
 show(who(i)+' · '+port(i),`<div class="person">${avatar(i)}
   <div><b>${npc.role} · ${rank(sc)}</b><q>${line}</q></div>${points(sc)}</div>
   <p class="note">信任达到 +2 就愿意同行。点击来信可核对船长日志。</p>
   ${news||'<p>还没有来信。今晚的决定会传到邻岛。</p>'}`);
 bindStories();
}
function openStory(id,justSent=false){
 const opt=story(s,id),after=preview(s,id),rows=data.stories[id];
 const air=s.air.find(a=>a.id===id);
 let notice=justSent?'广播已发出，四岛都收到了完整日志。':air?when(air.tick)+'已广播，四岛都收到了完整日志。':
  s.finished?'表决已结束。':after?'向下看四人的答复。右侧是这件事的信任分，箭头后是广播后的分数。':'电池已用完。';
 const cards=rows.map(r=>{
   const future=after?.stories[id][r.i],v=r.value,changed=future&&future.value!==v;
   const quoted=`<q>${reaction(s,r)}</q>`;
   return `<div class="person">${avatar(r.i)}<div><b>${who(r.i)}</b> · ${r.method}
     <span class="note">${attribution(r)}</span>${earlier(r)}${quoted}
     ${future&&!r.complete?`<span class="note">广播后会说「${reaction(s,future)}」</span>`:''}
     </div><div class="number">${points(v)}${changed?' → '+points(future.value):''}</div></div>`;
 }).join('');
 const diff=after?`<p class="note">当前愿意同行的人数　${data.crew.length} → ${after.crew.length} 人。原文会替换摘录，后到的转述不会覆盖原文。</p>`:'';
 show(nightName(id)+' · '+nights[id].title,`<b>短波只传了这一句</b><p>${opt.headline}</p>
   <div class="caption">${opt.detail}</div><div class="note" role="status">${notice}</div>
   ${cards}${diff}<div class="sendBar">${button('back','风声簿')}
   ${after?button('send','广播全文 · 用 1 格电池','primary'):''}</div>`);
 $('back').onclick=journal;
 if(after)$('send').onclick=()=>{
   if(broadcast(s,id)){render();openStory(id,true)}
 };
}
function journal(){
 const entries=data.stories.map((row,id)=>{
   const after=preview(s,id);
   const status=row[0].air!==null?'已广播':after?
    '广播后，当前同行 '+data.crew.length+' → '+after.crew.length+' 人':'查看来源';
   return `<button class="row" data-story="${id}"><span><b>${nightName(id)}　${nights[id].title}</b><br>
     ${story(s,id).headline}<small>${row.filter(r=>r.complete).length} 人知道全貌　·　${status}</small></span></button>`;
 }).join('');
 show('风声簿 · 剩 '+(LIMIT-s.air.length)+' 格电池',`<p>${s.finished?'表决已结束，可以查阅全部转述。':'点一篇日志，查看转述路线和广播预览。电池可以留到清晨再用。'}</p>
  ${entries||'<div class="caption">日志还是空的。作出第一次决定后，来这里听岛民怎么说。</div>'}
  <p class="note">${saved?'航程自动保存在当前浏览器。':'浏览器未允许本地存档，关闭页面后航程会丢失。'}</p>
  ${entries?button('export','导出航海记录'):''} ${button('restart','重新启航')}`);
 if(entries)$('export').onclick=exportLog;
 $('restart').onclick=resetPrompt;
 bindStories();
}
function scenarios(){
 return [
  ['这次航行',data],['不广播',inspect({...s,air:[]})],
  ['不传话',inspect(s,'alone')],['全传原文',inspect(s,'whole')]
 ];
}
function tryBroadcasts(ids){
 const replay={...s,finished:false,air:[]};
 for(const id of ids)broadcast(replay,id);
 const other=inspect(replay);
 const names=other.crew.map(who).join('、')||'无人';
 $('trialName').textContent=result(other.crew.length)[0]+' · '+names+'同行';
 $('trialScores').textContent=all.map(i=>who(i)+' '+sign(other.scores[i])).join('　');
 for(const [id] of nights.entries()){
   const control=$('try'+id),selected=ids.includes(id);
   control.setAttribute('aria-pressed',String(selected));
   control.disabled=!selected&&ids.length===LIMIT;
   control.onclick=()=>tryBroadcasts(selected?ids.filter(j=>j!==id):ids.concat(id));
 }
}
function compare(){
 const votes=all.map(i=>`<div class="person">${avatar(i)}
  <div><b>${who(i)} · ${vote(data.scores[i])?'同行':'留守'}</b>
    <q>${vote(data.scores[i])?people[i].yes:people[i].no}</q></div>${points(data.scores[i])}</div>`).join('');
 const table=scenarios().map(([label,view])=>`<tr><td>${label}</td>
  ${view.scores.map(v=>`<td class="${vote(v)?'good':''}">${sign(v)}</td>`).join('')}
  <td><b>${view.crew.length}</b></td></tr>`).join('');
 show('表决 · '+result(data.crew.length)[0],`<p>保留六晚的决定，只改变消息传递方式。绿色表示信任达到 +2。</p>
 <table><thead><tr><th>传话方式</th>${all.map(i=>'<th>'+who(i)+'</th>').join('')}<th>同行</th></tr></thead>
 <tbody>${table}</tbody></table><p class="note">后三行都关闭船长广播。第一种照常传话，第二种只有亲历者知道，第三种每条航线都带上全文。</p>
 <div class="remix"><b>如果改播另两篇呢？</b>
   <p class="note">点亮或取消最多两晚的广播，只看模拟结果。原结局会保留。</p>
   <div id="trials">${nights.map((n,id)=>button('try'+id,nightName(id))).join('')}</div>
   <div id="trialName" class="good" aria-live="polite"></div><span class="note" id="trialScores"></span>
 </div><div class="tag">本次表决的答复</div>
 ${votes}${button('export','导出航海记录','secondary')}`);
 tryBroadcasts(s.air.map(a=>a.id));
 $('export').onclick=exportLog;
}
function exportLog(){
 const log={version:1,state:s,stage,people:all.map(who),
   nights:data.stories.map((row,id)=>({
     night:id+1,title:nights[id].title,decision:story(s,id).label,
     headline:story(s,id).headline,detail:story(s,id).detail,
     listeners:row.map(r=>({...r,name:who(r.i),paths:r.via.map(chain),reply:reaction(s,r)}))
   })),scores:data.scores,crew:data.crew.map(who)};
 if(s.finished)log.comparison=scenarios().map(([mode,d])=>({mode,scores:d.scores,crew:d.crew.map(who)}));
 const href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=href;a.download='群岛回声-航海记录.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(href),10000);
}
function resetPrompt(){
 show('重新启航','<p>会清除本局的决定、广播和表决记录。需要留念的话，先去风声簿导出记录。</p>'+
   button('cancel','保留当前航程')+button('reset','清除并重开'));
 $('cancel').onclick=()=>dlg.close();
 $('reset').onclick=()=>{s=startGame();review=false;dlg.close();render()};
}
function help(){
 show('红帆号 · 值夜手册',`<p><b>六晚后，争取至少 3 人同行。</b> 每晚替船队做一次决定。岛民看重的事各不相同，累计信任达到 +2 就愿意领航。点海图上的头像看每封来信。</p>
  <p><b>岛民之间怎样传话？</b> 当晚，亲历者告诉两个邻岛。横向的信船带上全文，纵向的短波只能发第一句。下一晚，对岸会从两边听到同一件事，只记一次。摘录过的消息上了信船也补不回来。</p>
  <p><b>你有 2 格电池。</b> 点「风声簿」查每个人的消息来源，预览广播。花 1 格电池，四岛就会立刻收到这篇完整日志，重新判断。也许有人知道经过后更不赞成。</p>
  <p><b>不用抢时间。</b> 第六夜过后，等最后一班信到达。表决前都能广播。结局可以查看同样六次决定在另外三种传话规则下的结果。</p>
  <div class="note">本地规则演算，无需联网。${saved?'浏览器已允许自动存档。':'当前浏览器无法存档，刷新会丢失进度。'}</div>
  ${button('got','回到红帆号','primary')}`);
 $('got').onclick=()=>dlg.close();
}
$('help').onclick=help;$('book').onclick=journal;
$('close').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{
 if(e.target!==dlg)return;
 const r=dlg.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
});
window.addEventListener('resize',()=>{if(still.matches)paint(1.05)});
render();requestAnimationFrame(loop);
document.body.dataset.ready='yes';
