const $=id=>document.getElementById(id),panel=$('dialog'),KEY='tide-legacy-1';
const glyphs={
 book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
 wood:'M3 4h18v16H3zM6 8h12M6 12h8M6 16h6',
 leaf:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4',
 fog:'M4 6h14M2 10h12m3 0h5M6 14h16M3 18h13',
 flag:'M5 21V3l14 4-14 5',
 arrow:'M3 12h17M14 5l7 7-7 7',
 moon:'M17 4a9 9 0 1 0 3 14A10 10 0 0 1 17 4z',
 tick:'M3 13l6 6L21 5'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[k]}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>`;
const button=(id,label,cls='paperBtn')=>`<button id="${id}" class="${cls}">${label}</button>`;
const fresh=(seed=52,turn=true)=>({seed,turn,i:0,choices:[],slots:[-1,-1],reading:false});
function restore(s){
 if(!s||!validSeed(s.seed)||typeof s.turn!=='boolean'||!FOUR.includes(s.i)||
    !Array.isArray(s.choices)||s.choices.length>4||!s.choices.every(validPlan)||
    s.i>s.choices.length||typeof s.reading!=='boolean'||(s.reading&&!validPlan(s.choices[s.i]))||
    !Array.isArray(s.slots)||s.slots.length!==2||!s.slots.every(k=>[-1,0,1,2].includes(k))||
    (s.slots[0]>=0&&s.slots[0]===s.slots[1]))return null;
 const {seed,turn,i,choices,slots,reading}=s;
 return {seed,turn,i,choices,slots,reading};
}
let state=fresh(),world,saved=false,clock=1.3,frame=0;
try{state=restore(JSON.parse(localStorage.getItem(KEY)))||state}catch{}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(state));saved=true}catch{saved=false}
}
const planIndex=()=>plans.findIndex(p=>p[0]===state.slots[0]&&p[1]===state.slots[1]);
const roleClass=k=>['wood','leaf','blank'][k]||'';
const real=(i=state.i)=>world[i].options[state.choices[i]];
const amounts=note=>note.notes.filter(n=>n.k===note.favorite).map(n=>n.qty);
const fixed=n=>n.toFixed(1);
function switchIsland(i,reading=true){
 if(!FOUR.includes(i)||i>state.choices.length)return;
 state.i=i;const k=state.choices[i];
 state.reading=reading&&validPlan(k);
 state.slots=validPlan(k)?plans[k].slice(0,2):[-1,-1];
 render();window.scrollTo(0,0);
}
function stamp(t,slot){
 const v=state.slots;
 if(v[slot]===t)v[slot]=-1;
 else{if(v[1-slot]===t)v[1-slot]=-1;v[slot]=t}
 drawBoard();save();
}
function describeSignal(note){
 return `<span class="inline signal ${['','steady','drift'][note.signal]}">${icon(note.signal?'flag':'fog')}${clues[note.signal]}</span>`;
}
function selectCard(n){
 const k=state.slots.indexOf(n.t),a=amounts(n);
 return `<article class="${roleClass(k)}">
  <div class="who"><canvas data-job="${n.favorite}" width="72" height="52"></canvas>
   <div><div class="row"><h3 class="cardTitle">${tides[n.t]}</h3>${describeSignal(n)}</div>
   <p>师傅首选<strong>${jobs[n.favorite]}</strong></p></div>
  </div>
  <div class="details"><span>试过 ${a.length} 次 · 均收 ${fixed(sum(a)/a.length)} 份</span>${button('note'+n.t,'翻原页 ›','flat')}</div>
  <div class="actions">${['刻木牌','抄活页'].map((label,j)=>`<button id="assign${n.t}-${j}" aria-pressed="${k===j}">${icon(k===j?'tick':roleClass(j))}${label}</button>`).join('')}</div>
 </article>`;
}
function reviewCard(n){
 const v=real().results[n.t],k=v.kind;
 const verdict=k===0?'按木牌照办了 12 次':v.firstOther?'第 '+v.firstOther+' 天首次没用旧法':'十二次都选了师傅的做法';
 return `<article class="${roleClass(k)}">
   <div class="who"><canvas data-job="${v.final}" width="72" height="52"></canvas>
    <div><div class="row"><h3 class="cardTitle">${tides[n.t]} · ${roles[k]}</h3></div>
    <p>${n.favorite===v.final?'仍首选':'从'+short[n.favorite]+'到'}<strong>${short[v.final]}</strong></p></div></div>
   <div class="details"><span>${verdict}</span>${button('note'+n.t,'翻原页 ›','flat')}</div>
   <div class="score"><span>${v.changed?'水路改变':'水路未变'} · 缺 <strong>${v.lost}</strong> 份</span>${button('trace'+n.t,'看 12 次记录 ›','flat')}</div>
 </article>`;
}
function drawBoard(){
 const {i,reading}=state,n=ports[i],w=world[i],id=planIndex(),finish=i===3;
 let line=n.line,hint,tools;
 if(!state.turn&&i>=2)line=i===2?'今年潮路平稳。哪些经验可以放心刻成木牌？':'南星接手时海况如旧。留一页让他亲自去试吧。';
 if(reading){
   const run=real(),first=run.results.find(v=>v.kind===1);
   line='师傅，'+tides[first.t]+'那页我'+(first.favorite!==first.final?'改过了。现在我更想去'+short[first.final]+'。':'也试过了。我和你一样，最信'+short[first.final]+'。');
   hint=`接班 36 天　共收 <b>${run.harvest}</b> 份　缺粮 <b>${run.lost}</b> 份`;
   tools=button('rewrite','重新交班','outline')+button('forward',(finish?'查看四岛结局':'下一座岛')+icon('arrow'),'gold');
 }else{
   hint=id<0?'选一页<b>刻木牌</b>照办，另一页<b>抄活页</b>可修改。剩下一页从头学。':
    `木牌 · <b>${tides[plans[id][0]]}</b>　活页 · <b>${tides[plans[id][1]]}</b>　留白 · <b>${tides[plans[id][2]]}</b>`;
   tools=`<button id="send" class="gold" ${id<0?'disabled':''}>交给${n.pupil} ${icon('arrow')}</button>`;
 }
 $('board').innerHTML=`<div class="message"><span class="badge">${icon(reading?'book':'moon')}${reading?n.pupil+'的回信':'第 '+n.last+' 天 · '+n.master}</span>
  <p>${line}</p></div>
  <div class="cards">${w.notes.map(reading?reviewCard:selectCard).join('')}</div>
  <footer><div id="hint" aria-live="polite">${hint}</div><div class="menu">${tools}</div></footer>`;
 for(const canvas of document.querySelectorAll('[data-job]'))engraving(canvas,+canvas.dataset.job);
 for(const t of ABC){
   $('note'+t).onclick=()=>original(i,t);
   if(reading)$('trace'+t).onclick=()=>trace(i,t);
   else for(const k of [0,1])$('assign'+t+'-'+k).onclick=()=>{stamp(t,k);$('assign'+t+'-'+k).focus({preventScroll:true})};
 }
 if(reading){
   $('rewrite').onclick=()=>switchIsland(i,false);
   $('forward').onclick=()=>finish?ending():switchIsland(i+1);
 }else $('send').onclick=()=>{
   if(id<0)return;
   state.choices[i]=id;state.reading=true;render();window.scrollTo(0,0);
 };
}
function render(){
 const {i,reading,choices}=state,n=ports[i];
 $('stages').innerHTML=ports.map((p,k)=>`<button id="port${k}" class="${k===i?'active':k<choices.length?'sent':''}" ${k>choices.length?'disabled':''}><i></i>${p.island}</button>`).join('<span></span>');
 for(const k of FOUR)$('port'+k).onclick=()=>{if(k!==i)switchIsland(k)};
 $('left').innerHTML='<small>师傅</small>'+n.master;
 $('right').innerHTML='<small>接班人</small>'+n.pupil;
 drawStudy($('scene'),i,clock,reading);drawBoard();save();
}
const still=matchMedia('(prefers-reduced-motion: reduce)');
function animate(now){
 if(!document.hidden&&!panel.open&&!still.matches&&now-frame>60){
   frame=now;clock=1.3+now/1000;drawStudy($('scene'),state.i,clock,state.reading);
 }
 requestAnimationFrame(animate);
}

function show(title,html){
 $('title').textContent=title;
 $('sheet').innerHTML=html;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;$('close').focus({preventScroll:true});
}
$('close').onclick=()=>panel.close();
panel.onclick=e=>{
 if(e.target!==panel)return;
 const r=panel.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
};
const calendar=()=>`日历 ${state.seed} · ${state.turn?'第 43 天洋流改道':'水路不变'}`;
const table=(head,rows)=>`<table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
const dayLabel=d=>state.turn&&d>=SHIFT?`<b class="drift">${d}*</b>`:d;
function original(i,t){
 const n=world[i].notes[t],p=ports[i];
 show(p.master+'的原页 · '+tides[t],`
  <div class="row"><b>${p.island} · 共 ${n.notes.length} 次</b>${describeSignal(n)}</div>
  ${table(['做法','次数','实收均值','估计'],n.values.map((v,k)=>{
    const qty=n.notes.filter(x=>x.k===k).map(x=>x.qty);
    return [jobs[k]+(k===n.favorite?' ✓':''),v.count,qty.length?fixed(sum(qty)/qty.length):'—',fixed(v.mean)];
  }))}
  <p class="note">✓ 是试过的做法中估计最高的一项。每项先按收获 5.5 份记一笔，再同实际收成一起取平均。浮标提示改道的影响，偶尔会报错。</p>
  <h3>逐日笔记</h3>
  ${table(['第几天','做法','收成'],n.notes.map(x=>[dayLabel(x.day),jobs[x.k],x.qty+' 份']))}
  ${state.turn&&p.last>=SHIFT?'<p class="note">* 洋流改道后才记下的收成。</p>':''}
  ${state.reading?button('toTrace','读'+p.pupil+'的记录 '+icon('arrow')):''}`);
 if(state.reading)$('toTrace').onclick=()=>trace(i,t);
}
function trace(i,t){
 const run=real(i),v=run.results[t],p=ports[i];
 const days=run.events.filter(x=>x.t===t);
 const rows=days.map(x=>[button('day'+x.day,dayLabel(x.day),'flat day'),
  (x.day===v.firstOther?'◇ ':'')+short[x.k],x.qty,x.stock,x.lost||'–',
  v.kind===0?'固定':fixed(x.prior)+' → '+fixed(x.after)]);
 show(p.pupil+'的记录 · '+tides[t],`
  <div class="row"><b>${roles[v.kind]} · ${methods[v.kind]}</b>${describeSignal(world[i].notes[t])}</div>
  <p>${v.changed?'这条水路在第 43 天变了。':'这条水路一直没变。'}师傅首选${short[v.favorite]}，期末首选${short[v.final]}。这 12 天共收 <b>${v.harvest}</b> 份，缺 <b>${v.lost}</b> 份。</p>
  ${table(['点日期','做法','收','存','缺','本次估计'],rows)}
  <p class="note">${state.turn?'* 第 43 天起的记录。':''}${v.firstOther?'◇ 首次没用旧法。':''}存粮由三种潮位共用。点击日期，可查当时的打分和换一种传法的结果。</p>
  ${button('toNote','翻看'+p.master+'的原页')}`);
 $('toNote').onclick=()=>original(i,t);
 for(const e of days)$('day'+e.day).onclick=()=>explain(i,t,e.day);
}
function explain(i,t,day){
 const a=world[i],run=real(i),n=a.notes[t],page=inherit(n,run.policy[t]);
 const e=run.events.find(v=>v.day===day);
 if(e.kind!==0){
   for(const v of run.events){
     if(v.day===day)break;
     if(v.t===t)learn(page,v.k,v.qty);
   }
 }
 const locked=e.kind===0,fmt=x=>x.toFixed(2);
 const rows=page.map((v,k)=>{
   const bonus=explore(v);
   return [short[k]+(k===e.k?' ✓':''),fmt(v.mean),locked?'—':v.weight,
           locked?'—':fmt(bonus),locked?'—':fmt(v.mean+bonus)];
 });
 const contrasts=a.controls.map((c,k)=>{
   const test=c.events.find(v=>v.day===day);
   return [roles[k]+(k===e.kind?' ✓':''),short[test.k],test.qty,c.results[t].harvest];
 });
 const leader=bestIndex(page.map(v=>v.mean));
 let reason=locked?'木牌刻着师傅的首选，不再重新打分。':
   '探索分为 2.8 除以权重的平方根。总分取估计加探索分，按未舍入的数值选择最高项。';
 if(!locked&&leader!==e.k)reason+=short[leader]+'的估计虽高，'+short[e.k]+'因为试得少，总分占优。';
 show('第 '+day+' 天 · '+tides[t]+'决策',`
 <p>${ports[i].pupil}拿着${roles[e.kind]}，选了<b>${jobs[e.k]}</b>，当天收获 <b>${e.qty} 份</b>。</p>
 <h3>出发前知道什么</h3>
 ${table(['做法','估计','权重','探索分','总分'],rows)}
 <p class="note">${reason}</p>
 <h3>如果交班时换一种传法</h3>
 ${table(['本页','当天做法','当天收成','12 次共收'],contrasts)}
 <p class="note">每种传法都从接班第一天重新学起。这里仅比较${tides[t]}的收成，不计另外两页和粮仓。✓ 为本次实际选择。</p>
 ${button('backTrace','‹ 回到 12 次记录')}`);
 $('backTrace').onclick=()=>{trace(i,t);$('day'+day).focus()};
}
$('help').onclick=()=>show('怎样交班',`
 <p>四位师傅分别在第 30、36、42、48 天退休。每人留下涨潮、退潮、平潮三页记录。给每位接班人分配一块木牌、一张活页，剩下一页自动留白。</p>
 ${table(['留给后人','接班后怎么做'],roles.map((role,k)=>[role,methods[k]]))}
 <p>点同一按钮可以撤销。翻原页能看到师傅试过什么。木牌会锁定首选，活页会带走三项估计，每项最多带 3 笔的权重。留白只带走每项 5.5 份的初始猜测。</p>
 <h3>浮标能信吗？</h3>
 <p>${state.turn?'第 43 天部分水路会改变。浮标偏移意味着这页旧经验可能过时。每五个信号约有一个被雾挡住，看得清的约有八成可靠。':'这次水路保持不变，浮标都很平稳。'}每天的天气仍会影响收成。</p>
 <h3>缺粮越少越好</h3>
 <p>每位新人独立过 36 天。每天要吃 6 份，余粮最多存 3 份。遇到活页或留白，新人偏爱估计高、试得少的做法，吃完才修正估计。四岛不共用粮仓。</p>
 <p>读完回信可以重新交班。四岛完成后，打开传承簿能对照所有传法、保存纪念画，也能换日历重玩。</p>`);
function logBook(){
 const complete=state.choices.length===4;
 show('传承簿',`<p>${calendar()}</p>
  ${table(['岛屿','交班','缺粮','回信'],ports.map((p,i)=>[
   p.island,p.master+' → '+p.pupil,real(i)?real(i).lost+' 份':'—',
   real(i)?button('visit'+i,'查看 ›','flat'):'待交班']))}
  <p class="note">${saved?'已在本浏览器自动保存。':'浏览器未允许存档，关闭后进度会丢失。'}回到别的岛前请先交班，未交出的改动不会保留。</p>
  <div class="menu">${complete?button('result','查看四岛结局','gold'):''}${button('reset','重玩或换日历')}</div>`);
 state.choices.forEach((_,i)=>$('visit'+i).onclick=()=>{panel.close();switchIsland(i)});
 if(complete)$('result').onclick=ending;
 $('reset').onclick=()=>{
   show('换一本日历',`<form id="restart">
     <label>日历编号（1 至 9999）<input type="number" id="seed" required min="1" max="9999" value="${state.seed}"></label>
     <label><input id="turn" type="checkbox" ${state.turn?'checked':''}> 第 43 天洋流改道</label>
     <p>相同编号会重现相同的潮汐与天气。重新开始会覆盖这次交班的进度。</p>
     <div class="menu">${button('confirm','确认重新开始','gold')}<button type="button" class="paperBtn" id="cancel">取消</button></div>
    </form>`);
   $('cancel').onclick=logBook;
   $('restart').onsubmit=e=>{
     e.preventDefault();const seed=$('seed').valueAsNumber;
     if(!validSeed(seed))return;
     state=fresh(seed,$('turn').checked);world=experiment(state.seed,state.turn);
     panel.close();render();window.scrollTo(0,0);
   };
 };
}
$('log').innerHTML=icon('book')+'传承簿';
$('log').onclick=logBook;


const planText=id=>plans[id].map((t,k)=>roles[k]+' · '+tides[t]).join('　');
function download(blob,ext){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='灯塔传书-'+state.seed+(state.turn?'-改道':'-平稳')+'.'+ext;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function postcard(stats){
 const card=surface(1360,1060),hero=surface(WIDTH,HEIGHT),c=card.getContext('2d');
 c.imageSmoothingEnabled=false;drawStudy(hero,0,1.3,true);
 c.fillStyle='#211c32';c.fillRect(0,0,1360,1060);
 c.drawImage(hero,0,0,1360,388);
 const write=(s,x,y,size,ink='#fff1cf',weight=600)=>{
   c.fillStyle=ink;c.font=weight+' '+size+'px system-ui, sans-serif';c.fillText(s,x,y);
 };
 write('灯塔传书',62,461,48,'#ffda85',850);
 write(calendar(),310,457,26);
 write('缺粮 '+stats.lost+' 份   ·   第 '+stats.rank+' / '+stats.all+' 名',850,457,30,'#9ae2cc');
 ports.forEach((p,i)=>{
   const y=497+119*i;
   c.fillStyle='#f8e6bd';c.fillRect(62,y,1236,108);
   c.fillStyle='#9c573d';c.fillRect(62,y,8,108);
   c.drawImage(crewFace(i,true,false,true),88,y+6,80,99);
   write(p.island,197,y+47,30,'#422839',800);
   write(p.master+' → '+p.pupil,198,y+83,22,'#754831');
   plans[state.choices[i]].forEach((t,k)=>{
     write(roles[k]+' · '+tides[t],404+k*224,y+47,26,['#903923','#176464','#5d4965'][k]);
     const v=real(i).results[t];
     write(short[v.favorite]+' → '+short[v.final],404+k*224,y+83,21,'#71452e');
   });
   write('缺 '+real(i).lost+' 份',1112,y+69,30,'#8d3d29',800);
 });
 write('四岛交班记    /    每岛 36 天    ·    合计需求 864 份',64,1021,24);
 write('INSTANT  CREATIVE  LAB    /    14',945,1021,20,'#e0ac80');
 card.toBlob(blob=>{if(blob)download(blob,'png')});
}
function ending(){
 const stats=compareAll(world,state.choices);
 if(!stats)return;
 const alt=experiment(state.seed,!state.turn),other=compareAll(alt,state.choices);
 show('四岛回信 · '+(stats.rank===1?'本局最优':'交班结算'),`
 <div class="row"><b>${calendar()}</b><span>四岛共需 864 份</span></div>
 <div class="stats">
  <div>合计缺粮<strong>${stats.lost} 份</strong></div>
  <div>传法排名<strong>${stats.rank} / ${stats.all}</strong></div>
  <div>最少缺粮<strong>${stats.best} 份</strong></div>
 </div>
 <p class="note">含你在内，共 ${stats.tied} 种传法同分。全部传法平均缺 ${fixed(stats.mean)} 份，最多缺 ${stats.worst} 份。</p>
 ${table(['回到岛上','你的缺粮','最少','本岛最佳传法之一'],ports.map((p,i)=>{
   const v=world[i];
   return [button('again'+i,p.island+' ›','flat'),real(i).lost,v.options[v.best].lost,
   '木'+tides[plans[v.best][0]]+' · 活'+tides[plans[v.best][1]]];
 }))}
 <p class="note">木代表木牌，活代表活页，剩下一页留白。点击岛名可以重试。</p>
 <h3>如果四岛都只用一种办法</h3>
 <div class="stats alt">${roles.map((role,k)=>`<div>全用${role}<strong>缺 ${stats.controls[k]} 份</strong></div>`).join('')}</div>
 <p class="note">以上三种假设不限材料，不参加排名。保留你选的潮位分配，换成<b>${state.turn?'水路不变':'第 43 天改道'}</b>，合计缺 <b>${other.lost}</b> 份。师傅的经历也会随海况重算。</p>
 <div class="menu">${button('image','保存纪念画','gold')}${button('data','导出记录 JSON')}${button('book','传承簿')}</div>`);
 for(const i of FOUR)$('again'+i).onclick=()=>{panel.close();switchIsland(i,false)};
 $('book').onclick=logBook;
 $('image').onclick=()=>postcard(stats);
 $('data').onclick=()=>{
   const data={version:1,calendar:calendar(),seed:state.seed,turn:state.turn,
     choices:state.choices,tides,jobs,roles,plans,clues,stats,oppositeRegime:other,
     islands:world.map((v,i)=>({master:ports[i].master,pupil:ports[i].pupil,island:ports[i].island,
       notes:v.notes,selection:planText(state.choices[i]),report:real(i),lossByPlan:v.options.map(x=>x.lost)}))};
   download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
 };
}
world=experiment(state.seed,state.turn);
render();requestAnimationFrame(animate);
document.body.dataset.ready='yes';
