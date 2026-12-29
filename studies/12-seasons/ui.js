const $=id=>document.getElementById(id);
const marks={
 book:'M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15',
 reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
 seal:'M6 3h14v14c0 4-4 4-4 0H3c0 4 4 4 4 0V5Q7 3 5 3T3 6h4 M6 20h12 M10 8h7m-7 4h5',
 step:'M5 4l11 8-11 8z M19 4v16',skip:'M2 5l9 7-9 7z M12 5l9 7-9 7z',
 pause:'M6 4h4v16H6z M15 4h4v16h-4z',play:'M6 3l14 9-14 9z',
 trade:'M3 8h18l-5-5 M21 16H3l5 5',
 bid:'M4 6h16l1 5H3z M5 11v9h14v-9 M10 20v-6h4v6',
 build:'M2 11L12 3l10 8 M5 10v11h14V10 M10 21v-7h4v7',
 move:'M4 21V4h10v5M10 14h12l-5-5m5 5-5 5M4 21h10',
 gift:'M12 21C4 15 1 12 2 7c1-5 7-5 10-1 4-5 9-3 10 1 1 5-3 9-10 14z',
 short:'M12 2l11 19H1z M12 9v5m0 3v.3',
 peace:'M4 21C7 14 9 11 16 7M6 17C0 6 11 6 21 2c0 11-4 20-15 15z',
 person:'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9M4 22v-1a8 7 0 1 1 16 0v1z',
 sky0:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5 M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10',
 sky1:'M5 15a5 5 0 0 1 1-10 7 7 0 0 1 12 3 4 4 0 0 1-1 7z M8 18l-1 3m6-3-1 3m6-3-1 3',
 sky2:'M6 15a5 5 0 0 1 0-10 7 7 0 0 1 12 3 4 4 0 0 1-1 7 M13 11l-4 6h5l-3 5',
 sky3:'M3 17h18M5 13a7 7 0 0 1 14 0M7 21h10M12 2v1M3 5l1 1M21 5l-1 1'
};
const badges={
 people:'<path fill="#116e71" d="M1 22a7 7 0 1 1 14 0Z"/><circle fill="#eaa859" cx="8" cy="10" r="5.5"/><path d="M2 9Q3 1 9 4L15 7 9 6 6 9" fill="#615037"/><path fill="#db6841" d="M11 22a6 6 0 1 1 12 0Z"/><circle cx="17" cy="12" r="4.5" fill="#f8c474"/><path fill="#835333" d="M12 12Q13 4 21 8L23 12 17 10 16 11Z"/>',
 grain:'<path d="M3 22L17 9" stroke="#987024" stroke-width="1.6"/><g fill="#eaa727" stroke="#bc7721" stroke-width=".6"><path d="M7 18Q2 15 5 9Q10 11 7 18M10 14Q6 9 9 5Q14 8 10 14M14 10Q10 5 14 2Q18 5 14 10M16 8Q16 2 22 2Q22 8 16 8"/><path d="M7 18Q13 16 15 20Q9 23 7 18M11 15Q16 11 19 16Q13 19 11 15M15 11Q21 7 23 12Q18 14 15 11"/></g>',
 wood:'<g fill="#9a5437" stroke="#78432e" stroke-width=".6"><path d="M4 12L15 6l4 7-12 7zM10 14l10-6 3 7-10 7zM6 7L16 2l5 6-11 6z"/><g fill="#ffbe6a"><circle cx="6" cy="16" r="4.1"/><circle cx="13" cy="18" r="4.1"/><circle cx="9" cy="10" r="4.1"/></g></g>'
};
function icon(name){
 const filled=['play','pause','person'].includes(name);
 return `<svg viewBox="0 0 24 24" aria-hidden="true">${badges[name]||
   `<path d="${marks[name]}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="${filled?'currentColor':'none'}"/>`}</svg>`;
}
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon);
const dot=i=>`<i class="dot" style="--port:${fleet[i].color};${i===3?'background:#7069a7':''}"></i>`;
const dlg=$('panel'),KEY='fourSeasons.v1';
const defaultPlan=m=>Array(DAYS).fill(m);
let seed=190,plan=defaultPlan(0),cursor=3,speed=1,running=true,branch=null,saved=false;
let timeline,control,old,w,elapsed=0,t=.9,last=0,frame=0,returnToPlay=false;
function save(){
 try{
   localStorage.setItem(KEY,JSON.stringify({seed,cursor,plan,branch,speed}));
   saved=true;
 }catch{saved=false}
}
const validPlan=v=>Array.isArray(v)&&v.length===DAYS&&v.every(k=>[0,1,2].includes(k));
function restoreGame(){
 try{
   const s=JSON.parse(localStorage.getItem(KEY));
   if(!s||!Number.isInteger(s.seed)||s.seed<1||s.seed>9999||!validPlan(s.plan)||
      !Number.isInteger(s.cursor)||s.cursor<0||s.cursor>DAYS||![1,3,8].includes(s.speed))return;
   seed=s.seed;cursor=s.cursor;speed=s.speed;plan=s.plan;running=false;
   if(s.branch&&validPlan(s.branch.plan)&&Number.isInteger(s.branch.day)&&s.branch.day>=0&&s.branch.day<DAYS)
     branch=s.branch;
 }catch{}
}
function simulate(){
 timeline=replay(seed,plan);
 control=policies.map((_,i)=>replay(seed,defaultPlan(i)));
 old=branch?replay(seed,branch.plan):null;
}
function recent(i=null){
 const rows=[];
 for(let k=cursor;k>0;k--){
   const events=timeline[k].events.slice().reverse();
   for(const event of events)if(i===null||event.i===i||event.j===i)rows.push({...event,day:k});
   if(i===null&&plan[k-1]!==plan[k-2]&&k>1)rows.push({day:k,type:'seal',text:'开始实行「'+policies[plan[k-1]]+'」'});
 }
 return rows;
}
function storyRow(e){
 return `<div class="feed ${e.type}"><span>${icon(e.type)}</span><div><small>${dateOf(e.day)}</small>${e.text}</div></div>`;
}
function clockUI(){
 if(cursor===DAYS)running=false;
 $('play').innerHTML=`<span data-icon>${icon(running?'pause':'play')}</span>${running?'暂停':cursor===DAYS?'回放':'继续'}`;
 $('step').disabled=cursor===DAYS;
 $('finish').innerHTML=cursor===DAYS?'查看年鉴':'推演到年末 <span data-icon>'+icon('skip')+'</span>';
 for(const n of [1,3,8])$('x'+n).setAttribute('aria-pressed',String(n===speed));
}
function render(){
 w=timeline[cursor];save();clockUI();
 $('calendar').innerHTML=`<b>${dateOf(cursor)}</b><span>${icon('sky'+w.weather)}${weatherNames[w.weather]}</span>`;
 $('serial').textContent='No. '+String(seed).padStart(4,'0');
 $('labels').innerHTML=w.ports.map(p=>{
   const i=p.id,[x,y]=centres[i];
   return `<button class="tag ${p.missing?'warn':''}" data-port="${i}" style="left:${x/MW*100}%;top:${(y+151)/MH*100}%">
     ${dot(i)}${place(i)}<small>${icon('person')}${population(p)}</small></button>`;
 }).join('');
 $('overview').innerHTML=[['people',24,'住户'],['grain',total(w,'grain'),'存粮'],['wood',total(w,'wood'),'木料']]
  .map(([sym,n,caption])=>`<div class="datum">${icon(sym)}<b>${n}</b><small>${caption}</small></div>`).join('');
 $('ledger').innerHTML='<div class="entry"><span>岛屿</span><span>粮食</span><span>木料</span><span>海币</span></div>'+
  w.ports.map(p=>`<button class="entry" data-port="${p.id}"><span>${dot(p.id)}${place(p.id)}</span><span class="${p.grain===0?'rust':''}">${p.grain}</span><span>${p.wood}</span><span>${p.cash}</span><span>›</span></button>`).join('');
 for(const b of document.querySelectorAll('[data-port]'))b.onclick=()=>island(+b.dataset.port);
 const rows=recent().filter(e=>e.type!=='peace');
 $('news').innerHTML=rows.slice(0,4).map(storyRow).join('')||'<p>各岛正在准备粮食和木料。</p>';
 $('news').scrollTop=0;
 $('policy').textContent=policies[plan[Math.min(cursor,DAYS-1)]]+(cursor>0&&cursor<DAYS&&plan[cursor]!==plan[cursor-1]?' · 明起':'');
 $('day').value=cursor;
 $('day').setAttribute('aria-valuetext',dateOf(cursor));
 $('position').textContent=cursor?'第 '+cursor+' / 48 天':'开春前';
 paint($('sea'),w,t,running?.28:.51);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function tick(now){
 const dt=last?Math.min(.25,(now-last)/1000):0;last=now;
 if(!document.hidden&&!dlg.open&&running){
   elapsed+=dt*speed;t+=dt;
   if(elapsed>=4){elapsed-=4;cursor++;render()}
   if(!reduced.matches&&now-frame>45){
     frame=now;paint($('sea'),w,t,.28+.69*elapsed/4);
   }
 }
 requestAnimationFrame(tick);
}
function jump(day){
 running=false;elapsed=0;cursor=day;render();
}
function pauseOrPlay(){
 if(cursor===DAYS){cursor=0;elapsed=0;running=true;render()}
 else{running=!running;clockUI()}
}
$('play').onclick=pauseOrPlay;
$('step').onclick=()=>jump(Math.min(DAYS,cursor+1));
$('day').oninput=()=>jump(Number($('day').value));
$('day').onpointerdown=()=>{running=false;clockUI()};
$('finish').onclick=()=>{if(cursor<DAYS)jump(DAYS);yearbook()};
for(const n of [1,3,8])$('x'+n).onclick=()=>{
 speed=n;running=cursor<DAYS;save();clockUI();
};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){running=false;returnToPlay=false;clockUI()}
});
function show(title,body){
 if(!dlg.open){returnToPlay=running;running=false;clockUI()}
 $('title').textContent=title;
 $('sheet').innerHTML=body;
 if(!dlg.open)dlg.showModal();
 $('close').focus({preventScroll:true});dlg.scrollTop=0;
}
function closePanel(){
 if(!dlg.open)return;
 dlg.close();running=returnToPlay&&cursor<DAYS;clockUI();
}
$('close').onclick=closePanel;
dlg.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
dlg.addEventListener('click',e=>{
 const r=dlg.getBoundingClientRect();
 if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closePanel();
});
function registerDays(){
 for(const b of dlg.querySelectorAll('[data-day]'))b.onclick=()=>{
   returnToPlay=false;closePanel();jump(+b.dataset.day);
 };
}
const dayLink=d=>`<button class="plain" data-day="${d}">回到${dateOf(d)} ›</button>`;
function journal(){
 const rows=recent();
 show('群岛纪事',`<div class="tools" id="filters"></div><div id="records"></div>`);
 const filters=[['全部',null],['迁居','move'],['缺粮','short'],['建设','build'],['互助','gift'],['竞价','bid'],['交易','trade']];
 $('filters').innerHTML=filters.map(([label],j)=>`<button id="filter${j}">${label}</button>`).join('');
 function list(j){
   const type=filters[j][1];
   filters.forEach((_,k)=>$('filter'+k).setAttribute('aria-pressed',String(k===j)));
   $('records').innerHTML=rows.filter(e=>!type||e.type===type)
     .map(e=>`<div class="line">${storyRow(e)}${dayLink(e.day)}</div>`).join('')||'<p>截至当天还没有这一类记录。</p>';
   registerDays();
 }
 filters.forEach((_,k)=>$('filter'+k).onclick=()=>list(k));list(0);
}
function locate(state,id){
 const port=state.ports.find(p=>p.families.some(f=>f.id===id));
 return {port,member:port.families.find(f=>f.id===id)};
}
function household(id){
 let previous=Math.floor(id/6),missed=0,moved=0;
 const notes=[],days=[];
 for(let day=1;day<=cursor;day++){
   const {port,member}=locate(timeline[day],id);
   const empty=member.hungry>0;
   days.push(`<button data-day="${day}" class="${empty?'empty':''}" title="${dateOf(day)} · ${place(previous)} · ${empty?'缺粮':'领到口粮'}">${day}</button>`);
   if(empty)missed++;
   if(previous!==port.id){
     notes.push(`<div class="line"><span>${dateOf(day)}从${place(previous)}搬到${place(port.id)}。近三天至少两次缺粮，新岛有空房和余粮。</span>${dayLink(day)}</div>`);
     moved++;
   }
   previous=port.id;
 }
 show(home(id)+' · 迁居簿',`<p>起初住在${place(Math.floor(id/6))}，如今住在${place(previous)}。共缺粮 ${missed} 天，搬家 ${moved} 次。</p>
   <div class="small">每格是开春以来的一天。橙色表示当天没领到粮，点日期可以回看当天。</div>
   <div id="meals">${days.join('')}</div>${notes.join('')}
   <button id="back">回到${place(previous)}</button>`);
 $('back').onclick=()=>island(previous);registerDays();
}
function island(i){
 const p=w.ports[i],n=population(p),prev=timeline[Math.max(0,cursor-1)].ports[i];
 const rows=recent(i);
 const made=cursor?`<p class="card">${p.reason}。今天有 ${p.work} 户备粮，${p.jobs-p.work} 户伐木，产出 ${p.foodMade} 份粮、${p.woodMade} 根木料。开饭时 ${population(prev)} 户里有 ${p.missing} 户没领到粮。</p>`:'<p>明天开始劳作。</p>';
 const items=p.families.slice().sort((a,b)=>a.id-b.id).map(f=>
   `<button data-family="${f.id}" class="${f.hungry?'empty':''}">${home(f.id)}${Math.floor(f.id/6)!==i?' · 迁入':''}</button>`).join('');
 show(place(i)+' · '+islands[i].role,`<p>${dateOf(cursor)}　存粮 <b>${p.grain}</b> 份　木料 <b>${p.wood}</b> 根　海币 <b>${p.cash}</b> 枚</p>
  ${made}<h3>村落建设</h3>
  <p>梯田 ${p.fields} / 2　锯木坊 ${p.yard} / 2　民居 ${p.houses} / 2</p>
  <div class="small">每级梯田提高粮食产量，锯木坊提高伐木效率，民居多容纳两户。住房现有 ${n} / ${room(p)} 户。</div>
  <h3>在岛住户</h3><div class="families">${items}</div>
  <p class="small">点姓氏查看每家的迁居记录。橙色表示今天没领到粮。</p>
  <h3>最近的事</h3>${rows.slice(0,8).map(e=>`<div class="line">${storyRow(e)}${dayLink(e.day)}</div>`).join('')||'暂无消息'}`);
 for(const b of dlg.querySelectorAll('[data-family]'))b.onclick=()=>household(+b.dataset.family);
 registerDays();
}
function pact(){
 if(cursor===DAYS){
   show('这一年已经结束',`<p>沿时间轴回到年内任意一天，再更改公约。想从第一天起试新公约，可以先回到开春前。</p>${dayLink(0)}`);
   registerDays();return;
 }
 const next=plan[cursor];
 show('议定群岛公约',`<p>从 <b>${dateOf(cursor+1)}</b> 起生效，直至年末。此前的日子保持不变。</p>
   ${policies.map((name,k)=>`<button class="contract" id="mode${k}" aria-pressed="${k===next}">
    <b>${name}${next===k?' · 当前':''}</b><span>${rules[k]}</span></button>`).join('')}
   <p class="small">重新议定会替换明天起的所有安排。年鉴保留最近一次改动前的完整路线。关闭窗口可取消。</p>`);
 policies.forEach((_,k)=>$('mode'+k).onclick=()=>{
   if(plan.slice(cursor).some(x=>x!==k)){
     branch={day:cursor,plan:plan.slice()};
     plan=plan.slice(0,cursor).concat(Array(DAYS-cursor).fill(k));
     simulate();elapsed=0;render();
   }
   closePanel();
 });
}
function series(){
 const rows=[['这次航行',timeline,'#00786c']];
 if(old)rows.push(['改动前',old,'#a44379']);
 control.forEach((a,i)=>rows.push([policies[i],a,['#2f70ac','#cf8422','#a15b40'][i]]));
 return rows;
}
function graph(rows){
 const max=Math.max(10,...rows.map(([,h])=>total(h.at(-1),'lost')));
 const x=d=>34+d*10.8,y=p=>141-total(p,'lost')/max*122;
 return `<svg class="trend" viewBox="0 0 565 174" role="img" aria-label="累计缺粮户次随日期的变化">
   ${[0,1,2,3].map(j=>`<rect x="${x(j*12)}" y="12" width="129.6" height="129" fill="${['#e2ebcf','#fff0bf','#fce1be','#d7ebef'][j]}"/>
   <text x="${x(j*12+6)}" y="163">${SEASONS[j]}</text>`).join('')}
   <text x="1" y="24">${max}</text><text x="12" y="142">0</text>
   ${rows.slice().reverse().map(([,h,col])=>`<polyline points="${h.map(p=>x(p.day)+','+y(p)).join(' ')}" fill="none"
    stroke="${col}" stroke-width="${h===timeline?4:2}" stroke-linejoin="round" stroke-dasharray="${h===timeline?'none':'6 3'}"/>`).join('')}
    <path stroke="#194447" d="M${x(cursor)} 10v134" stroke-dasharray="3 4"/>
   </svg>`;
}
function yearbook(){
 const rows=series();
 const diff=old?total(timeline.at(-1),'lost')-total(old.at(-1),'lost'):0;
 const compared=old?`从${dateOf(branch.day+1)}改约后，全年缺粮${diff?(diff>0?'多':'少')+'了 '+Math.abs(diff)+' 户次':'户次没有变化'}。`:
   '更改群岛公约后，这里会保留改动前的路线。';
 const summaries=rows.map(([name,h,col])=>{
   const s=totals(h.at(-1));
   return `<tr><td><i class="dot" style="--port:${col}"></i> ${name}</td>
     <td>${s.lost}</td><td>${s.moves}</td><td>${s.builds}</td><td>${s.trades}</td><td>${s.gifts}</td></tr>`;
 }).join('');
 const end=timeline.at(-1),tot=totals(end);
 show('四季年鉴 · '+seed,`<p class="card">${cursor===DAYS?'年末结算':'全年预演'}　24 户共需 1,152 份粮，领到 <b>${tot.fed}</b> 份。${compared}</p>
  <div class="heading"><h3>累计缺粮户次</h3><button class="plain" id="daily">逐日对照 ›</button></div>${graph(rows)}
  <p class="small">竖线是所选日期。相同路线的曲线会重合，粗实线是本局。</p>
  <table><thead><tr><th>全年路线</th><th>缺粮</th><th>迁居</th><th>建设</th><th>交易</th><th>赠粮</th></tr></thead>
  <tbody>${summaries}</tbody></table>
  <p class="small">每户每天少一份粮记一次缺粮。迁居、建设、交易按次数计，赠粮按份计。末三行从开春起一直使用各自的公约。所有路线共享初始条件和天气。</p>
  <h3>本局四岛在年末</h3>
  <p>${end.ports.map(p=>place(p.id)+' '+population(p)+' 户').join('　')}</p>
  <div class="tools"><button id="download" class="primary">导出全年记录</button>${dayLink(0)}</div>
  <p class="small">${saved?'自动保存本局和最近一次改动前的路线。':'浏览器不允许存档，关闭后进度会消失。'}导出含未来推演，供复盘使用。</p>`);
 $('download').onclick=downloadLog;registerDays();
 $('daily').onclick=()=>dailyComparison();
}
function dailyComparison(which=old?1:plan.every(k=>k===0)?2:1,day=null){
 const alternatives=series(),[label,h]=alternatives[which];
 const observed=s=>s.ports.map(p=>[p.grain,p.wood,p.cash,p.missing,p.fields,p.yard,p.houses,
   p.families.map(f=>[f.id,f.hungry])]);
 const first=timeline.findIndex((s,j)=>JSON.stringify(observed(s))!==JSON.stringify(observed(h[j])));
 const d=day??(first>0?first:Math.max(1,cursor));
 const a=timeline[d],b=h[d];
 const caption=first<0?'全年四岛的库存、建设、领粮和住户都一致。':
   '第一次差异出现在第 '+first+' 天（'+dateOf(first)+'）。';
 function delta(p,q){
   return p===q?String(p):`<b class="pair">${p} / ${q}</b>`;
 }
 function activity(s,name){
   return `<h3>${name} · ${policies[s.policy]}</h3>${s.events.map(e=>`<p class="small">${e.text}</p>`).join('')}`;
 }
 show('逐日对照 · '+dateOf(d),`<div class="tools">${alternatives.slice(1).map(([name],i)=>
   `<button id="route${i+1}" aria-pressed="${i+1===which}">${name}</button>`).join('')}</div>
   <p class="card">${caption}</p>
   <div class="tools"><button id="earlier" ${d===1?'disabled':''}>前一天</button>
   <button id="later" ${d===DAYS?'disabled':''}>后一天</button>
   <button id="first" ${first<1?'disabled':''}>首个差异</button></div>
   <p>第 ${d} 天　<b>本局 / ${label}</b>　·　相同值只显示一次</p>
   <table class="daily"><thead><tr><th>岛屿</th><th>缺粮户</th><th>存粮</th><th>木料</th><th>海币</th><th>建设</th><th>住户</th></tr></thead>
   <tbody>${a.ports.map((p,i)=>{
     const q=b.ports[i];
     return `<tr><td>${place(i)}</td>${['missing','grain','wood','cash'].map(k=>`<td>${delta(p[k],q[k])}</td>`).join('')}
      <td>${delta(buildings(p),buildings(q))}</td><td>${delta(population(p),population(q))}</td></tr>`;
   }).join('')}</tbody></table>
   <div class="small">缺粮按开饭时的所在地计算，住户按夜间迁居后的所在地计算。差异检查也包含建设类型和每户的去向、领粮情况。</div>
   <div class="tools"><button id="backYear">返回年鉴</button>${dayLink(d)}</div>
   ${activity(a,'本局')}${activity(b,label)}`);
 alternatives.slice(1).forEach((_,i)=>$('route'+(i+1)).onclick=()=>dailyComparison(i+1));
 $('earlier').onclick=()=>dailyComparison(which,d-1);
 $('later').onclick=()=>dailyComparison(which,d+1);
 $('first').onclick=()=>dailyComparison(which,first);
 $('backYear').onclick=yearbook;registerDays();
}
function downloadLog(){
 const log={version:1,seed,cursor,plan,branch,policies,
   year:timeline,priorYear:old,controls:control.map((h,i)=>({policy:policies[i],days:h.map(totals)}))};
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));
 a.download='群岛春秋-'+seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function setup(){
 show('开始新的一年',`<p>按相同编号重跑可以复现天气。也可以换一个 1 至 9999 的整数。</p>
   <div class="tools"><label for="seed">日历编号</label><input id="seed" type="number" min="1" max="9999" required value="${seed}">
   <button id="random">换一个</button></div>
   <h3>从开春起的公约</h3><div class="tools" id="startPolicy">${policies.map((n,i)=>`<button aria-pressed="${i===0}" id="start${i}">${n}</button>`).join('')}</div>
   <p class="small">重开会覆盖本局和改动前的记录。如需留存，请先从年鉴导出。</p>
   <button id="begin" class="primary">清除旧进度并开局</button>`);
 let start=0;
 $('random').onclick=()=>$('seed').value=1+Math.floor(Math.random()*9999);
 policies.forEach((_,i)=>$('start'+i).onclick=()=>{
   start=i;policies.forEach((_,j)=>$('start'+j).setAttribute('aria-pressed',String(j===i)));
 });
 $('begin').onclick=()=>{
   if(!$('seed').reportValidity())return;
   seed=Number($('seed').value);plan=defaultPlan(start);branch=null;cursor=0;speed=1;
   returnToPlay=false;closePanel();simulate();jump(0);
 };
}
function help(){
 show('四岛自治手册',`<p><b>让 24 户人家过完四季，尽量少挨饿。</b> 每季 12 天。初次进入时，集市已经运行了 3 天。按空格暂停，点岛名看村落，再点姓氏看谁搬了家。</p>
 <h3>早上 · 分工</h3>
 <p>每户每天需要一份粮。库存不足时优先备粮，宽裕时多伐木。天气和季节影响产量。前一天每有两户挨饿，次日少一户劳力，至少两户开工。</p>
 <h3>中午 · 集市</h3>
 <p>岛屿先买粮再买木料，库存越紧，买粮时出价越高。同价轮流优先。金色虚线和货船回放当天的运输，红帆号只负责观察。实行余粮互助后，开饭前还会额外赠粮。</p>
 <h3>傍晚 · 开饭、建设和迁居</h3>
 <p>昨天没吃上的家庭优先领粮。木料攒够后，岛民会修梯田、锯木坊和住房。近三天有两天缺粮的家庭，如果别处有空房和余粮，就可能搬走。每座岛至少保留三户。</p>
 <h3>改写这一年</h3>
 <p>拖动时间轴回看或快进，不会丢掉原有安排。改公约从次日生效。点「年鉴对照」比较不同公约下的全年结果。切换到后台或刷新后自动暂停。</p>
 <p class="small">${saved?'进度保存在这个浏览器。':'当前浏览器不允许存档，关闭后进度会丢失。'}所有决定用本地规则推演。</p>`);
}
$('help').onclick=help;$('setup').onclick=setup;
$('allNews').onclick=journal;$('pact').onclick=pact;$('yearbook').onclick=yearbook;
document.addEventListener('keydown',e=>{
 if(dlg.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input'))return;
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();pauseOrPlay()}
 if(['1','3','8'].includes(e.key))$('x'+e.key).click();
});
restoreGame();simulate();render();document.body.dataset.ready='yes';requestAnimationFrame(tick);
