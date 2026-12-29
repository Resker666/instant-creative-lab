const $=id=>document.getElementById(id),dlg=$('panel');
const lines={
 chart:'M3 3v18h18M7 16l4-6 4 3 6-9',
 reset:'M3 3v7h7M3 10a9 9 0 1 1 2 8',
 book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
 pin:'M12 22Q4 13 4 9a8 8 0 1 1 16 0q0 4-8 13M12 6a3 3 0 1 0 .01 0',
 tide:'M2 6q3-4 7 0t7 0q3-3 6 0M2 12q3-4 7 0t7 0q3-3 6 0M2 18q3-4 7 0t7 0q3-3 6 0',
 step:'M4 4l11 8-11 8z M19 4v16',
 play:'M5 4l14 8-14 8z',pause:'M5 4h4v16H5zM15 4h4v16h-4z',
 pen:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4'
};
function icon(k){
 return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${lines[k]}" fill="${['pause','play'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
document.querySelectorAll('[data-i]').forEach(a=>a.innerHTML=icon(a.dataset.i));
const KEY='academy-v1';
const short=['撒网','拾贝','采收'];
const emptyState=()=>({seed:8,mode:3,day:8,selected:0,speed:1,orders:blank()});
let state=emptyState(),log,standard,records,r,saved=true,playing=false,afterClose=false,time=1.25,span=0,last=0,frame=0;
function reload(){
 let input;
 try{input=JSON.parse(localStorage.getItem(KEY))}catch{}
 if(input&&Number.isInteger(input.day)&&input.day>=1&&input.day<=COUNT&&PEOPLE.includes(input.selected)&&
   [1,4,12].includes(input.speed)&&input.orders?.length===COUNT&&run(input.seed,input.mode,input.orders)){
   const {seed,mode,day,selected,speed,orders}=input;
   state={seed,mode,day,selected,speed,orders};
 }
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(state));saved=true}catch{saved=false}
}
function compute(){
 standard=styles.map((_,m)=>run(state.seed,m));
 log=run(state.seed,state.mode,state.orders);
}
function avatar(i){
 const b=surface(86,86),a=face(i);
 useCanvas(b);rect(0,0,86,86,['#e8a249','#bd8264','#619e9b','#a47991'][i]);
 ctx.drawImage(a,-12,-6);b.className='face';b.ariaHidden='true';return b;
}
const head=i=>`<span data-face="${i}"></span>`;
function portraits(){
 document.querySelectorAll('[data-face]').forEach(a=>a.replaceWith(avatar(+a.dataset.face)));
}
function quote(v){
 const h=v.hint,k=skills[v.action],out=`今天<em>${k}</em>，收了 <em>${v.harvest} 份</em>。`;
 if(v.order>=0)return `听了你的建议，我把人手派去<em>${k}</em>，收了 <em>${v.harvest} 份</em>。`+
   (v.action!==v.model?'自己选的话，我会去'+short[v.model]+'。':'这和我原来的打算一样。');
 if(!v.mode)return '我们一直按潮水安排人手。'+out;
 if(h&&v.model!==v.solo){
   return `我原想${short[v.solo]}。${nameOf(h.i)}上回${tides[v.tide]}${short[h.action]}，收了 ${h.harvest} 份。`+
    (v.action===h.action?`我也试了<em>${k}</em>，收了 <em>${v.harvest} 份</em>。`:out);
 }
 if(!v.ratings[v.action].count)return `遇上${tides[v.tide]}，我还没试过${short[v.action]}。`+out;
 if(h&&v.action!==h.action)return `${nameOf(h.i)}的${short[h.action]}记录我看过了。我还是想按自己的经验来。`+out;
 return `${tides[v.tide]}时，我已经试了 ${v.ratings[v.action].count} 次${short[v.action]}。`+out;
}
function playback(){
 $('play').innerHTML=icon(playing?'pause':'play')+(playing?'暂停':state.day===COUNT?'重播':'播放');
 $('step').disabled=state.day===COUNT;
 for(const n of [1,4,12])$('x'+n).setAttribute('aria-pressed',String(n===state.speed));
}
function render(){
 const {day,selected:i,mode}=state;
 if(day===COUNT)playing=false;
 records=log[day-1].records;r=records[i];save();playback();
 $('clock').innerHTML=`<b>第 <strong>${day}</strong> 天</b><span>${icon('tide')} ${tides[r.tide]}</span>`;
 $('location').innerHTML=icon('pin')+placeOf(i)+'<small>'+(day>=SHIFT?'改道后':'改道前')+'</small>';
 $('students').innerHTML=records.map(p=>`<button class="student" id="person${p.i}" aria-pressed="${i===p.i}">
   ${head(p.i)}<span><b>${nameOf(p.i)}</b><small>${short[p.action]} · ${p.harvest} 份</small></span></button>`).join('');
 for(const j of PEOPLE)$('person'+j).onclick=()=>{state.selected=j;render()};
 $('entry').innerHTML=`<div class="chapter">${head(i)}<div><h3>${nameOf(i)}</h3><small>${placeOf(i)}　·　${styles[mode]}</small></div></div>
 <p>${quote(r)}</p>${r.hint?`<button class="link" id="ref">读${nameOf(r.hint.i)}第 ${r.hint.day} 天的手记 ›</button>`:''}`;
 if(r.hint)$('ref').onclick=()=>receipt(r.hint.day,r.hint.i);
 $('rankTitle').textContent=mode===0?'旧法分工':tides[r.tide]+'时的分工评分';
 $('ratings').innerHTML=r.ratings.map((v,k)=>{
   const score=mode===0?+(k===r.model):v.score;
   return `<div class="bars ${k===r.action?'chosen':''}"><span>${skills[k]}</span><span class="bar"><i style="width:${Math.min(100,score*(mode?7:100))}%"></i></span><b>${mode?fmt(score):k===r.model?'惯例':'—'}</b></div>`;
 }).join('');
 $('balance').innerHTML='<div class="balance">'+[['当日收成',r.harvest],['余粮',r.stock],['今日缺粮',r.loss],['累计缺粮',r.lost]].map(([s,n],k)=>
   `<span><b class="${k>1&&n?'red':''}">${n}</b>${s}</span>`).join('')+'</div>';
 $('teach').innerHTML=icon('pen')+(r.order>=0?'修改这次指导':'指导今天的分工');
 $('day').value=day;$('day').style.setProperty('--pc',(day-1)/59*100+'%');
 portraits();renderPort($('harbor'),i,r,time);
}
function jump(day,i=state.selected){
 state.day=day;state.selected=i;playing=false;span=0;render();
}
function toggle(){
 if(state.day===COUNT)jump(1);
 playing=!playing;playback();
}
$('day').oninput=()=>jump(+$('day').value);
$('day').onpointerdown=()=>{playing=false;playback()};
$('step').onclick=()=>jump(Math.min(COUNT,state.day+1));
$('play').onclick=toggle;
for(const n of [1,4,12])$('x'+n).onclick=()=>{state.speed=n;playback();save()};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function tick(ms){
 const dt=last?Math.min(.25,(ms-last)/1000):0;last=ms;
 if(!document.hidden&&!dlg.open){
   time+=dt;
   if(playing){
     span+=dt*state.speed;
     if(span>=3){span-=3;state.day++;render()}
   }
   if(!reduced.matches&&ms-frame>55){renderPort($('harbor'),state.selected,r,time);frame=ms}
 }
 requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){afterClose=false;playing=false;playback()}
});
function openSheet(title,html){
 if(!dlg.open){afterClose=playing;playing=false;playback()}
 $('title').textContent=title;$('sheet').innerHTML=html;portraits();
 if(!dlg.open)dlg.showModal();
 $('close').focus({preventScroll:true});dlg.scrollTop=0;
 for(const a of dlg.querySelectorAll('[data-jump]'))a.onclick=()=>{
   afterClose=false;closeSheet();jump(+a.dataset.jump,+a.dataset.id);
 };
}
function closeSheet(){
 dlg.close();playing=afterClose&&state.day<COUNT;playback();
}
$('close').onclick=closeSheet;
dlg.oncancel=e=>{e.preventDefault();closeSheet()};
dlg.onclick=e=>{
 const b=dlg.getBoundingClientRect();
 if(e.target===dlg&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))closeSheet();
};
const linkTo=(day,i,label='回看当天')=>`<button class="link" data-jump="${day}" data-id="${i}">${label} ›</button>`;
const amounts=a=>a.length?a.map(g=>nameOf(g.i)+' '+g.qty+' 份').join('、'):'无';
function receipt(day,i){
 const v=log[day-1].records[i],h=v.hint;
 openSheet(nameOf(i)+' · 第 '+day+' 天',`<div class="chapter">${head(i)}<div><h3>${placeOf(i)} · ${tides[v.tide]}</h3><small>${styles[v.mode]}　${v.order>=0?'收到了指导':'自己决定'}</small></div></div>
 <p class="paper">${quote(v)}</p>
 <h3>收成怎样记进经验</h3>
 <p>${v.mode?`${skills[v.action]}的收成估计从 ${fmt(v.ratings[v.action].mean)} 变为 <b>${fmt(v.after)}</b>。只更新这个潮位下亲手试过的做法。`:'沿用旧法，今天的收成不会改变习惯。'}</p>
 <h3>今天的粮食去了哪里</h3>
 <p>原有 ${v.start} 份，收获 ${v.harvest} 份。领用 ${v.fed} 份，缺 ${v.loss} 份，留下 ${v.stock} 份，变质 ${v.spoiled} 份。</p>
 <p>收到　${amounts(v.got)}<br>送给　${amounts(v.gave)}</p>
 ${h?`<p class="note">当天还参考了${nameOf(h.i)}第 ${h.day} 天的手记。</p>`:''}
 <div class="menu">${linkTo(day,i,'切到这一天')}<button class="sheetBtn" id="older">翻阅往事</button></div>`);
 $('older').onclick=()=>past(i,day);
}
function past(i,day){
 const story=log.slice(0,day).map(d=>d.records[i]).reverse();
 const m=story[0];
 const events=story.map(v=>`<button class="journey" data-read="${v.day}"><b>第 ${v.day} 天</b><span>${tides[v.tide]} · ${short[v.action]}，收 ${v.harvest} 份
  <small>${v.order!==-1?'听从指导':v.model!==v.solo&&v.hint?'读过'+nameOf(v.hint.i)+'的手记后改了主意':'自主决定'}${v.got.length?'　收到'+amounts(v.got):''}</small></span>›</button>`).join('');
 openSheet(nameOf(i)+' · 往事簿',`<div class="note">截至第 ${day} 天，累计收到的援粮</div>
 <div class="menu">${PEOPLE.filter(j=>j!==i).map(j=>`<span class="pair">${head(j)}${nameOf(j)} ${m.received[j]} 份</span>`).join('')}</div>
 <h3>不同潮位下的收成估计</h3>
 <table><thead><tr><th>估计 / 次数</th>${short.map(k=>'<th>'+k+'</th>').join('')}</tr></thead>
 <tbody>${m.book.map((row,t)=>`<tr><th>${tides[t]}</th>${row.map(q=>`<td>${q.count?fmt(q.mean)+' / '+q.count:'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p class="note">横线表示没有更新过估计。点下方的日期查看当天收支和分工。</p>${events}`);
 for(const a of dlg.querySelectorAll('[data-read]'))a.onclick=()=>receipt(+a.dataset.read,i);
}
$('memory').onclick=()=>past(state.selected,state.day);
function explain(){
 const h=r.hint;
 const influence=h?`${nameOf(h.i)}在第 ${h.day} 天${short[h.action]}收了 ${h.harvest} 份。${r.mode===3?'在此之前，对方累计送来 '+h.help+' 份粮，手记优先分为 '+fmt(h.priority)+'。':''}`:'本次没有参考别人的手记。';
 const verdict=r.mode===0?'旧法只按潮位分工。':r.model===r.solo?'对照个人评分，原本的首选没有改变。':
   '若只看自己就会选'+short[r.solo]+'，加上手记后会选'+short[r.model]+'。';
 openSheet('为什么选了'+short[r.action]+'？',`<p class="paper">${verdict}${r.order>=0?'今天由你指定了'+short[r.order]+'。':''}</p>
  <p>${influence}</p>${r.mode?`<table><thead><tr><th>分工前</th>${short.map(k=>'<th>'+k+'</th>').join('')}</tr></thead>
   <tbody>${[['收成估计','mean'],['探索加分','explore'],['特长加分','prior'],['手记影响','peer'],['总分','score']].map(([label,k])=>
   `<tr><th>${label}</th>${r.ratings.map(m=>'<td>'+fmt(m[k])+'</td>').join('')}</tr>`).join('')}</tbody></table>
   <p class="note">在相同潮位下，经验少或很久没试的做法有探索加分。${nameOf(r.i)}${crew[r.i].trait}。手记只改变本次评分，亲手试过才会更新收成估计。总分使用未四舍五入的值。</p>`:''}
  <p>今天实际收获 <b>${r.harvest} 份</b>。${r.mode?'这项估计由 '+fmt(r.ratings[r.action].mean)+' 更新为 '+fmt(r.after)+'。':''}</p>
  <button class="sheetBtn" id="receipt">查看今天的收支</button>`);
 $('receipt').onclick=()=>receipt(r.day,r.i);
}
function teach(){
 const {i,day}=r;
 openSheet('指导'+nameOf(i)+' · 第 '+day+' 天',`<p>${tides[r.tide]}时，${nameOf(i)}自己会选 <b>${skills[r.model]}</b>。这次你想让大家试什么？</p>
 <p class="note">只改这座岛今天的分工，保留其余指导。会从今天重新推演到第 60 天，天气和各地的收成条件保持不变。</p>
 ${[...ACTIONS,-1].map(k=>`<button class="sheetBtn choice" id="do${k<0?'Auto':k}" aria-pressed="${r.order===k}">${k===-1?'让'+nameOf(i)+'自己选':skills[k]}<span>${r.order===k?'当前':k===r.model?'自主首选':'›'}</span></button>`).join('')}`);
 for(const k of [...ACTIONS,-1])$('do'+(k<0?'Auto':k)).onclick=()=>{
   const prev=log,was=r,old=summary(log);
   state.orders[day-1][i]=k;compute();afterClose=false;jump(day,i);
   const delta=summary(log).lost-old.lost;
   const changed=log.find(d=>d.day>day&&d.records.some((p,j)=>p.action!==prev[d.day-1].records[j].action));
   const message=changed?'第 '+changed.day+' 天首次出现后续分工差异。':'之后其他日期的分工相同。';
   openSheet('分工已重算',`<p>${nameOf(i)}第 ${day} 天，${short[was.action]}收 ${was.harvest} 份 → ${short[r.action]}收 ${r.harvest} 份。</p>
   <p class="paper">相比改动前，四岛 60 天的缺粮总数${delta?(delta>0?'增加 ':'减少 ')+Math.abs(delta)+' 份':'没有变化'}。${message}</p>
   <p class="note">今天的实际收成会影响余粮和援助。学习模式还会把它记进下一次决定。</p>
   <div class="menu"><button class="sheetBtn" id="revise">再试一次</button>${changed?linkTo(changed.day,changed.records.find(v=>v.action!==prev[changed.day-1].records[v.i].action).i,'查看第 '+changed.day+' 天'):''}</div>`);
   $('revise').onclick=teach;
 };
}
function compare(){
 const rows=[['本局',log],...styles.map((s,i)=>[s,standard[i]])];
 const scores=rows.map(([s,h])=>[s,summary(h)]);
 const g=standard[state.mode],delta=scores[0][1].lost-summary(g).lost;
 const blocks=rows.map(([s,h],i)=>{
   const points=Array.from({length:6},(_,k)=>summary(h,k*10+1,k*10+10).harvest/40);
   return `<tr><th>${s}</th>${points.map(n=>`<td style="background:rgba(27,147,117,${Math.max(0,(n-3)*.084)})">${n.toFixed(1)}</td>`).join('')}</tr>`;
 }).join('');
 const edits=log.flatMap(d=>d.records.filter(p=>p.order>=0));
 openSheet('六十天学习对照',`<p class="paper">日历 ${state.seed} · ${styles[state.mode]}。你指导了 ${edits.length} 次。比同模式无人指导时，四岛总缺粮${delta?(delta>0?'多 ':'少 ')+Math.abs(delta)+' 份':'相同'}。</p>
 <h3>每 10 天，平均每岛每天收几份粮</h3>
 <table class="period"><thead><tr><th>截至第</th>${[10,20,30,40,50,60].map(d=>'<th>'+d+'</th>').join('')}</tr></thead>
 <tbody>${blocks}</tbody></table>
 <p class="note">第 31 天洋流改道。格子越深，平均收成越多。完整推演包含尚未播放的日期。</p>
 <h3>四岛合计</h3>
 <table><thead><tr><th>方式</th><th>收成</th><th>缺粮</th><th>援粮</th><th>读手记</th><th>改主意</th></tr></thead>
 <tbody>${scores.map(([s,z])=>`<tr><th>${s}</th><td>${z.harvest}</td><td>${z.lost}</td><td>${z.gifts}</td><td>${z.cited}</td><td>${z.switched}</td></tr>`).join('')}</tbody></table>
 <p class="note">末四行均无人指导，初始条件相同。“改主意”只计当天参考同伴后改变了自主首选并实际执行的次数。收成、缺粮和援粮都按份计。</p>
 ${edits.length?'<h3>我的指导</h3>'+edits.map(v=>linkTo(v.day,v.i,'第 '+v.day+' 天 · '+nameOf(v.i)+' · '+short[v.action])).join(''):''}
 <div class="menu"><button class="sheetBtn" id="export">导出全部记录</button>${linkTo(31,state.selected,'回到洋流改道')}</div>
 <p class="note">${saved?'会在当前浏览器保存进度。':'浏览器未允许本地存档，刷新将丢失进度。'}</p>`);
 $('export').onclick=()=>{
   const file={version:1,state,tides,skills,styles,crew,timeline:log,comparison:standard.map((h,j)=>({style:styles[j],total:summary(h),days:h.map(d=>d.records.map(p=>({action:p.action,harvest:p.harvest,loss:p.loss})))}))};
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));
   a.download='潮汐学堂-'+state.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 };
}
function newGame(){
 let preset=state.mode;
 openSheet('新开局',`<div class="menu"><label for="seed">潮汐日历</label><input id="seed" type="number" min="1" max="9999" value="${state.seed}" required><button class="sheetBtn" id="random">换一个</button></div>
  <p>选一种学习方式，让四位岛民从第 1 天重新开始。</p>
  ${styles.map((s,j)=>`<button id="mode${j}" class="sheetBtn way" aria-pressed="${j===preset}"><b>${s}</b><small>${explanations[j]}</small></button>`).join('')}
  <p class="note">确认后覆盖本局进度和所有指导。日历编号 1 至 9999，相同编号复现相同的收成条件。</p>
  <button id="begin" class="teal">确认重开</button>`);
 $('random').onclick=()=>$('seed').value=1+Math.floor(Math.random()*9999);
 for(const n of PEOPLE)$('mode'+n).onclick=()=>{
   preset=n;for(const j of PEOPLE)$('mode'+j).setAttribute('aria-pressed',String(j===n));
 };
 $('begin').onclick=()=>{
   if(!$('seed').reportValidity())return;
   state={...emptyState(),seed:+$('seed').value,mode:preset};
   afterClose=false;closeSheet();compute();jump(1,0);
 };
}
function help(){
 openSheet('潮汐学堂 · 玩法',`<p><b>四岛每天各需 6 份粮，试试让六十天里的缺粮更少。</b> 首次打开停在日历 8 的第 8 天。点播放看岛民自己学习，拖动日期随时回看。第 31 天洋流改变，原来高产的做法可能失效。</p>
 <h3>他们怎么学？</h3><p>每座岛看当天潮位，只能试一种做法。实际收成会修正对这种做法的估计。除了经验，岛民也会考虑特长、探索机会和同伴的手记。点「怎么算的」查评分。</p>
 <h3>帮助与信任</h3><p>四岛做完决定才知道今天的收成。富余的岛留够今天所需和一份备用，最多送两份给缺粮的邻居。开饭后最多存三份。记得援手的岛民在挑选手记时会给帮助过自己的伙伴加分。</p>
 <h3>亲自试一次</h3><p>点人物切换岛屿。选「指导今天的分工」改一次选择，或选「让他自己选」撤销。接下来会按新经历重算。学习对照会显示同一天气下四种无人指导的结果。</p>
 <p class="note">数字 1 至 4 切换人物，左右键翻天，Esc 关闭弹窗。${saved?'进度自动保存在本浏览器。':'浏览器不允许存档，刷新将丢失进度。'}关闭标签页或切到后台后，时间不会继续走。</p>`);
}
$('compare').onclick=compare;$('teach').onclick=teach;$('why').onclick=explain;
$('new').onclick=newGame;$('help').onclick=help;
document.addEventListener('keydown',e=>{
 if(dlg.open||e.target.matches('input')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(['1','2','3','4'].includes(e.key)){state.selected=+e.key-1;render()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();jump(Math.max(1,Math.min(COUNT,state.day+(e.key==='ArrowRight'?1:-1))));
 }
});
reload();compute();render();requestAnimationFrame(tick);document.body.dataset.ready='yes';
