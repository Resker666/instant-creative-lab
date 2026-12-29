const $=id=>document.getElementById(id);
const svg=id=>'<svg aria-hidden="true"'+(id.startsWith('good')?' class="good"':'')+'><use href="#'+id+'"/></svg>';
const title=i=>ports[i].name,good=i=>ports[i].good;
const fraction=t=>t.percent===null?'待领用':t.percent.toFixed(1)+'%';
const STORAGE='tide-trade.world.1';
let live=world(),idle=world(),saved=true,paused=false,rate=1,openView=null,preview=null;
let currentPanel='',acc=0,last=0,lastDraw=0,lastSave=0,noticeTimer,dirty=true;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ocean=$('ocean'),canvas=$('sea'),pins=[],hits=[],ships=[];
let width=0,height=0,ratio=1;
function load(){
 try{
   const data=JSON.parse(localStorage.getItem(STORAGE));
   if(data&&valid(data.live)&&valid(data.idle)&&data.idle.seed===data.live.seed&&
     data.idle.tick===data.live.tick&&!data.idle.auto&&!data.idle.fleet[0].job){
       live=data.live;idle=data.idle;paused=!!data.paused;
   }
 }catch{saved=false}
}
function save(){
 try{localStorage.setItem(STORAGE,JSON.stringify({live,idle,paused}));saved=true}
 catch{saved=false}
}
function hint(text){
 $('notices').textContent=text;$('notices').hidden=false;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notices').hidden=true,2700);
}
function set(id,html){
 const el=$(id);
 if(el._html!==html){el.innerHTML=html;el._html=html}
}
function boatText(w,k){
 const s=w.fleet[k],j=s.job;
 if(!j)return title(s.at)+(s.rest?' · 正在卸货':' · 等待接单');
 const to=title(j.to);
 if(!j.loaded)return '前往'+title(j.good)+'装货';
 if(j.wait)return title(j.good)+' · 正在装货';
 return good(j.good)+' × '+j.n+'　送往'+to;
}
function project(){
 const sx0=width/WIDTH,sy0=height/HEIGHT;
 let sx=clamp(sx0,sy0*.72,sy0*1.19),sy=clamp(sy0,sx0*.8,sx0*1.14);
 sx=Math.min(sx,sx0);sy=Math.min(sy,sy0);
 // Keep the map centred, permitting a little extra sea at the edges.
 let x=WIDTH/2,y=HEIGHT/2;
 if(openView){
   const p=openView.kind==='port'?ports[openView.i]:null;
   [x,y]=p?[p.x,p.y-25]:position(live,openView.i,acc);
   const k=Math.min(width/525,height/420);
   sx=sy=Math.max(sx,k);
 }
 return {dx:width/2-x*sx,dy:height/2-y*sy,sx,sy,ratio};
}
function fit(){
 width=ocean.clientWidth;height=ocean.clientHeight;
 ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2300000/(width*height)));
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);dirty=true;
}
function pin(text,kind,i,cls){
 const btn=document.createElement('button');
 btn.className=cls;btn.setAttribute('aria-label',text);btn.title=text;
 btn.onclick=()=>inspect(kind,i);
 $('locations').append(btn);return btn;
}
function initMarkers(){
 ports.forEach((p,i)=>{
   const b=pin('查看'+p.name,'port',i,'pin');
   b.innerHTML=svg('good'+i)+p.name;pins.push(b);
   const h=pin('放大'+p.name,'port',i,'hit');h.tabIndex=-1;hits.push(h);
 });
 fleet.forEach((f,k)=>ships.push(pin('跟随'+f.name,'boat',k,'hit')));
}
function paint(){
 const camera=project(),{sx,sy,dx,dy}=camera;
 function place(el,x,y,w=0,h=0){
   el.style.left=(dx+x*sx)+'px';el.style.top=(dy+y*sy)+'px';
   if(w){el.style.width=w*sx+'px';el.style.height=h*sy+'px'}
 }
 const time=(live.tick-START+acc)/3;
 paintMap(canvas,live,reduce?live.tick/3:time,acc,preview,camera);
 ports.forEach((p,i)=>{
   const alert=p.needs.some(g=>!live.stock[i][g]);
   const b=pins[i];b.classList.toggle('hungry',alert);
   b.hidden=!!openView;hits[i].hidden=!!openView;
   place(hits[i],p.x,p.y-27,325,199);
   place(b,p.x+(i===0?-10:i===1?-40:37),p.y+126);
 });
 ships.forEach((el,k)=>{
   const [x,y]=position(live,k,acc);
   el.title=fleet[k].name+' · '+boatText(live,k);place(el,x,y-24,96,95);
 });
 dirty=false;
}
function inspect(kind,i){
 preview=null;openView=kind?{kind,i}:null;
 $('desk').hidden=!!openView;$('detail').hidden=!openView;
 $('overview').hidden=!openView;
 document.querySelector('aside').scrollTop=0;
 dirty=true;update();
}
function detail(){
 const {kind,i}=openView,port=kind==='port',p=ports[i];
 const move='<div class="actions"><button id="prev" aria-label="上一处">‹</button><button id="next" aria-label="下一处">›</button></div>';
 let html='<button class="back" id="back">'+svg('arrow')+'返回调度</button><div class="between"><h2>'+
   (port?p.name:fleet[i].name)+'</h2>'+move+'</div>';
 if(port){
   const a=live.stock[i],person=live.people[i],short=p.needs.some(g=>a[g]===0);
   html+='<p>本岛出产'+p.good+'，每天领用'+p.needs.map(g=>good(g)).join('和')+'。'+
     (person.short?'上次供应不足，下一班减产一箱。':short?'库存告急，等待补给。':'岛上生产正常。')+'</p>'+
     '<h3>港口仓库</h3>';
   for(const g of [i,...p.needs]){
     const incomingN=incoming(live,i,g);
     html+='<div class="item">'+svg('good'+g)+'<b>'+good(g)+' × '+a[g]+'</b><small>'+
       (i===g?'可发货 '+free(live,g)+' 箱':incomingN?'在途 '+incomingN+' 箱':'从'+title(g)+'运入')+'</small></div>';
   }
   html+='<h3>岛民作息</h3>'+p.people.map((name,j)=>'<div class="item"><b>'+name+'</b><small>'+routine(i,j,live.tick)+'</small></div>').join('');
   const list=offers(live,0).filter(q=>q.to===i);
   if(list.length)html+='<button class="call" id="localOrder">给'+p.name+'送'+good(list[0].good)+'</button>';
   html+='<p>累计生产 '+person.made+' 箱，已领用 '+person.used+' 箱，短缺 '+person.miss+' 箱。</p>';
   set('detail',html);
   if(list.length)$('localOrder').onclick=()=>dispatch(list[0]);
 }else{
   const s=live.fleet[i],j=s.job;
   html+='<p>'+boatText(live,i)+'</p><h3>货舱与航线</h3>';
   if(j){
     html+='<div class="item">'+svg('good'+j.good)+'<b>'+good(j.good)+' × '+j.n+'</b><small>'+
       (j.loaded?'已装船':'已预留')+'</small></div><p>'+title(j.good)+' → '+title(j.to)+'</p>';
   }else html+='<p>停在'+title(s.at)+'。'+(!i&&!live.auto?'可以返回调度页手动派船。':'等待下一份合适的委托。')+'</p>';
   html+='<div class="item">货舱容量<small>'+capacity(live,i)+' 箱</small></div>'+
     '<div class="item">完成委托<small>'+s.count+' 单</small></div>'+
     '<div class="item">运送物资<small>'+s.units+' 箱</small></div>'+
     '<h3>船长日志</h3><div id="boatEvents"></div>';
   set('detail',html);
   const list=live.log.filter(e=>e.who===i).slice(0,4);
   const elem=$('boatEvents');
   elem.replaceChildren();
   for(const e of list){
     const row=document.createElement('p');row.textContent=clock(e.tick)+'　'+e.text;elem.append(row);
   }
 }
 $('back').onclick=()=>inspect();
 const n=port?4:3;
 $('prev').onclick=()=>inspect(kind,(i+n-1)%n);
 $('next').onclick=()=>inspect(kind,(i+1)%n);
}
function dispatch(q){
 if(!book(live,0,q)){hint('这份委托已经变动，请重新选单。');update();return}
 preview=null;
 if(openView)inspect();
 if(paused)hint('委托已预留，继续时间后出发。');
 else hint('红帆号接单，运'+q.n+'箱'+good(q.good)+'到'+title(q.to));
 save();update();dirty=true;
}
function offerRows(){
 const ship=live.fleet[0],busy=ship.job||ship.rest;
 const list=offers(live,0,true);
 const el=$('orders');
 $('count').textContent=list.length?(busy?'航行中 · 仅预览':list.length+' 单可接'):'暂无新单';
 const key=JSON.stringify([!!busy,list]);
 if(el.dataset.orders===key)return;
 el.dataset.orders=key;preview=null;el.replaceChildren();
 for(const q of list){
   const b=document.createElement('button');
   b.className='order';b.dataset.good=q.good;b.disabled=!!busy;
   b.innerHTML=svg('good'+q.good)+'<b>'+good(q.good)+' × '+q.n+
     (q.left===0?'<em>急需</em>':'')+'</b><span class="coin">'+svg('coin')+q.reward+
     '</span><span class="desc">'+title(q.good)+svg('arrow')+title(q.to)+
     '</span><span class="send">'+(busy?'待接':'派船')+'</span>';
   b.setAttribute('aria-label','派船运'+good(q.good)+'到'+title(q.to));
   b.onclick=()=>dispatch(q);
   b.onpointerenter=b.onfocus=()=>{if(!busy){preview=q;dirty=true}};
   b.onpointerleave=b.onblur=()=>{preview=null;dirty=true};
   el.append(b);
 }
 if(!list.length){
   const e=document.createElement('p');
   e.textContent='眼下没有可接的委托。等岛民领用物资后再看看。';el.append(e);
 }
}
function update(){
 const w=live,weather=forecast(w),s=w.fleet[0],j=s.job;
 set('weather',svg(weather.speed===.69?'rain':weather.speed===.83?'moon':'sun')+weather.name);
 $('day').textContent='第 '+dayNo(w.tick)+' 天';$('hour').textContent=clock(w.tick);
 $('freeze').setAttribute('aria-label',paused?'继续':'暂停');$('hold').hidden=!paused;
 set('freeze',svg(paused?'play':'pause'));
 for(const el of document.querySelectorAll('[data-rate]'))el.setAttribute('aria-pressed',!paused&&+el.dataset.rate===rate);
 if(openView)detail();
 else{
   set('wallet',svg('coin')+w.money+' 海币');
   $('auto').setAttribute('aria-checked',w.auto);
   $('strategy').hidden=!w.auto;
   $('urgent').setAttribute('aria-pressed',!w.nearest);
   $('shortest').setAttribute('aria-pressed',w.nearest);
   const progress=j?(j.loaded ? .5 : 0)+.5*j.progress:clamp(s.count/3);
   const tip=j?title(j.good)+' → '+title(j.to)+'　报酬 '+j.reward+' 海币':
     s.count<3?'完成 '+s.count+' / 3 单后，货舱扩到 3 箱':'已扩舱至 3 箱　共完成 '+s.count+' 单';
   set('mission',boatText(w,0)+'<div class="gauge"><i style="width:'+progress*100+'%"></i></div><small>'+tip+'</small>');
   offerRows();
 }
 const a=totals(live),b=totals(idle),diff=a.hit-b.hit;
 set('stats','<div class="between"><b>群岛供给率</b><strong>'+fraction(a)+'</strong></div>'+
   '<div class="gauge"><i style="width:'+(a.percent||0)+'%"></i></div><div class="between"><small>'+
   (!a.demand?'首次领用在 08:00':diff===0?'与停航对照持平':'比停航时'+(diff>0?'多':'少')+'供应 '+Math.abs(diff)+' 箱')+
   '</small><small>查看对照 →</small></div>');
 const event=w.log[0];
 if(event&&$('feed').dataset.row!==event.tick+event.text){
   $('feed').dataset.row=event.tick+event.text;
   $('feed').innerHTML=svg('anchor')+'<b>'+clock(event.tick)+'</b>';
   $('feed').append(document.createTextNode(event.text));
 }
}
function advancePair(){
 const count=live.fleet[0].count;
 step(live);step(idle);
 if(live.fleet[0].count>count){
   const text=live.fleet[0].count===3?'已完成 3 单，红帆号货舱扩至 3 箱！':live.log.find(e=>e.who===0)?.text;
   hint(text);save();
 }
}
function modal(kind,title,body){
 currentPanel=kind;
 $('inside').innerHTML='<h2>'+title+'</h2>'+body;
 if(!$('sheet').open)$('sheet').showModal();
 $('sheet').scrollTop=0;save();
}
function closeModal(){
 $('sheet').close();currentPanel='';last=performance.now();dirty=true;update();
}
function how(){
 modal('help','从一艘船开始',
  '<p>岛民每天在 8 时、13 时和 19 时领用物资。两艘商船会主动补货。红帆号由你调度，先送完 3 单，把货舱扩到 3 箱。</p>'+
  '<h3>怎么派船</h3><p>点委托就会预留货物。红帆号会先去产地装货，再送往缺货港，报酬在送达时入账。点「自动接单」可以交给船长。可选「缺货优先」综合考虑库存、箱数和航程，或「近程优先」选择最短航程。关闭后会先送完当前一单。</p>'+
  '<h3>观察群岛</h3><p>点岛屿看库存和作息，点船跟随。红色岛名表示有物资耗尽。阵雨和夜航会减速。领用不足时，下一班减产一箱。</p>'+
  '<h3>和谁比</h3><p>账本另算一份相同的群岛，红帆号一直停泊。两边用的是同一份天气和需求日历。海币记录收入，扩舱按完成单数解锁。</p>'+
  '<small>空格暂停，数字 1、3、8 倍速。打开帮助或账本、切到后台时暂停。'+
  (saved?'进度保存在当前浏览器。':'当前浏览器禁止保存，刷新会丢失进度。')+'</small>'+
  '<div class="actions"><button id="got" class="call">回到群岛</button><button class="minor" id="read">查看账本</button></div>');
 $('got').onclick=closeModal;$('read').onclick=ledger;
}
function ledger(){
 const a=totals(live),b=totals(idle);
 function column(label,n){
   return '<div><small>'+label+'</small><b>'+fraction(n)+'</b><small>领用 '+n.hit+' 箱 · 缺 '+n.miss+' 箱</small></div>';
 }
 function points(w){
   return w.trend.map((pt,i)=>[45+i*359/Math.max(1,w.trend.length-1),80-72*pt.hit/pt.demand].join(',')).join(' ');
 }
 const chart=live.trend.length<2?'':'<svg viewBox="0 0 410 88" class="graph" aria-label="累计供给率折线"><path d="M45 8H404M45 44H404M45 80H404" stroke="#c8ceba" stroke-dasharray="4 4"/><g font-size="11" fill="#597270"><text x="4" y="12">100%</text><text x="11" y="48">50%</text><text x="17" y="84">0%</text></g>'+
   '<polyline points="'+points(idle)+'" fill="none" stroke="#9a7c4e" stroke-width="3"/><polyline points="'+points(live)+'" fill="none" stroke="#0a8177" stroke-width="3"/></svg>'+
   '<small>最近 '+live.trend.length+' 次领用后的累计供给率 · 青色为本局，棕色为停航。</small>';
 modal('book','航运账本','<p>第 '+dayNo(live.tick)+' 天　'+clock(live.tick)+'　已赚 '+live.money+' 海币</p>'+
  '<div class="metric">'+column('本局供给率',a)+column('红帆停航对照',b)+'</div>'+
  '<small>相同天气和需求，两艘商船各自决策。供给率按已领用箱数除以需求箱数计算。</small>'+chart+
  '<h3>船队完成委托</h3><p>'+live.fleet.map((s,k)=>fleet[k].name+' '+s.count+' 单').join('　')+'</p>'+
  '<h3>港口纪事</h3><ul id="log"></ul><small>'+
  (saved?'进度自动保存。导出的记录用于复盘。':'存档不可用，刷新会丢失进度。')+'</small>'+
  '<div class="actions"><button class="call" id="return">继续</button><button class="minor" id="download">导出记录</button><button class="danger" id="reset">重开</button></div>');
 for(const e of live.log){
   const li=document.createElement('li'),date=document.createElement('time');
   date.textContent=dayNo(e.tick)+' 日 '+clock(e.tick);if(e.who===0)li.className='mine';
   li.append(date,document.createTextNode(e.text));$('log').append(li);
 }
 $('return').onclick=closeModal;
 $('download').onclick=()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({live,idle},null,2)],{type:'application/json'}));
   a.download='潮汐商会-第'+dayNo(live.tick)+'天.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),2500);
 };
 $('reset').onclick=()=>{
   modal('reset','重新开局？','<p>这会覆盖本局的两份账本。可以用相同的天气和需求重试，或者改用一份新日历。</p>'+
     '<div class="actions"><button class="minor" id="cancel">取消</button><button class="call" id="again">原日历</button><button class="call" id="another">新日历</button></div>');
   $('cancel').onclick=ledger;
   $('again').onclick=()=>reset(live.seed);$('another').onclick=()=>reset(live.seed+1);
 };
}
function reset(seed){
 live=world(seed);idle=world(seed);rate=1;paused=false;acc=0;
 clearTimeout(noticeTimer);$('notices').hidden=true;
 closeModal();inspect();save();
}
function toggle(){
 paused=!paused;update();dirty=true;save();
}
function setRate(n){rate=n;paused=false;update();dirty=true}
function bind(){
 $('freeze').onclick=toggle;
 for(const el of document.querySelectorAll('[data-rate]'))el.onclick=()=>setRate(+el.dataset.rate);
 $('bookBtn').onclick=$('stats').onclick=$('feed').onclick=ledger;
 $('overview').onclick=()=>inspect();$('helpBtn').onclick=how;
 $('cross').onclick=closeModal;
 $('sheet').oncancel=e=>{e.preventDefault();closeModal()};
 $('sheet').onclick=e=>{if(e.target===$('sheet')){
   const r=$('sheet').getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
 }};
 for(const mode of ['urgent','shortest'])$(mode).onclick=()=>{
   live.nearest=mode==='shortest';save();update();dirty=true;
   hint('从下一单起，'+(live.nearest?'选总航程最短的委托。':'综合考虑库存、箱数和航程。'));
 };
 $('auto').onclick=()=>{
   live.auto=!live.auto;save();dirty=true;update();
   hint(live.auto?'红帆号将自动接单。':live.fleet[0].job?'送完这一单后停船等候。':'已改为手动派船。');
 };
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.metaKey||e.altKey||e.ctrlKey||currentPanel)return;
   if(e.code==='Space'){e.preventDefault();toggle()}
   if(['1','3','8'].includes(e.key))setRate(Number(e.key));
   if(e.key==='Escape'&&openView)inspect();
   if(e.key==='?')how();
 });
 document.addEventListener('visibilitychange',()=>{last=performance.now();save()});
 window.addEventListener('pagehide',save);
 new ResizeObserver(fit).observe(ocean);
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.5);last=now;
 if(!document.hidden&&!currentPanel){
   if(!paused){
     acc+=dt*3*rate;
     if(acc>=1){
       while(acc>=1){advancePair();acc--}
       update();
     }
     if(now-lastSave>4000){save();lastSave=now}
   }
   if(dirty||!paused&&now-lastDraw>=(reduce?160:32)){
     paint();lastDraw=now;
   }
 }
 requestAnimationFrame(frame);
}
load();initMarkers();bind();fit();update();paint();
last=performance.now();document.body.dataset.ready='yes';requestAnimationFrame(frame);
