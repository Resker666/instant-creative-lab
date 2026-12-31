const $=id=>document.getElementById(id);
const button=(id,s,cls='')=>`<button id="${id}" class="${cls}">${s}</button>`;
const link=(id,s)=>button(id,s,'link');
const primary=(id,s)=>button(id,s,'primary');
function table(head,rows,mark=-1){
 return '<table><thead><tr>'+head.split(' ').map(s=>`<th>${s}</th>`).join('')+'</tr></thead><tbody>'+
   rows.map((r,i)=>`<tr class="${i===mark?'mark':''}">${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
}
function show(title,html){
 pauseRun();
 $('title').textContent=title;$('sheet').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function hide(){$('modal').close()}

// Only save the scenario, the playback cursor and the five trial answers.
const key='instant-lab:shortcut:v1';
const fresh=()=>({spec:{...defaults},cap:0,step:0,answers:[]});
function restored(){
 try{
   const {spec,cap,step,answers}=JSON.parse(localStorage.getItem(key));
   if(!validSpec(spec)||!valid(cap,0,spec.n)||!valid(step,0,simulate(spec,cap).length-1)||
     !Array.isArray(answers)||answers.length>trials.length||
     !answers.every((v,i)=>valid(v,0,trials[i].n)))return fresh();
   const {n,a,c,h}=spec;
   return {spec:{n,a,c,h},cap,step,answers};
 }catch{return fresh()}
}
let game=restored(),s,trace,current,base,ended,timer=0,animation,lastFrame=0;
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=n=>Number(n.toFixed(2)).toString();
const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const delta=n=>`<b class="${n>0?'neg':n<0?'pos':''}">${signed(n)}</b>`;
const bill=n=>n===0?'用时不变':(n>0?'多用 ':'节省 ')+Math.abs(n)+' 船分钟';
const shipName=i=>(i+1)+' 号';
const nameOf=cap=>cap===0?'关闸':cap===s.n?'全开':'限 '+cap+' 艘';
function save(){
 try{
   localStorage.setItem(key,JSON.stringify(game));$('save').textContent='已自动保存';
 }catch{$('save').textContent='仅本页有效'}
}
function pauseRun(){
 clearInterval(timer);timer=0;
 if($('play'))$('play').textContent='自动推演';
}
function draw(now){
 const c=$('art'),wide=innerWidth>620;
 if(c.width!==(wide?720:440)){
   c.width=wide?720:440;c.height=wide?242:302;
 }
 const f=quiet.matches?1:Math.min(1,(now-animation.start)/550);
 paint(c,s,current,game.cap,quiet.matches?1.4:now/1000,current.last?.ship??-1,animation.prev,f);
}
function animate(now){
 if(quiet.matches)return;
 if(now-lastFrame>44){lastFrame=now;draw(now)}
 requestAnimationFrame(animate);
}
function start(cap,step=0,spec=game.spec){
 pauseRun();hide();
 game.spec={...spec};s=game.spec;game.cap=cap;
 trace=simulate(s,cap);base=trace[0];
 seek(step===-1?trace.length-1:Math.min(step,trace.length-1),false);
}
function seek(step,motion=true){
 animation={start:performance.now(),prev:motion?current:null};
 current=trace[step];game.step=step;ended=step===trace.length-1;
 if(ended)pauseRun();
 render();save();
}
function begin(){
 start(s.n);
 if(!ended)seek(1);
}
function play(){
 if(timer){pauseRun();return}
 if(!game.cap||ended)start(game.cap||s.n);
 if(ended)return;
 timer=setInterval(()=>{if(!ended)seek(game.step+1)},1250);
 seek(game.step+1);
}
function render(){
 const {n,h,a,c}=s,{counts,times,total,last}=current,{cap,step}=game;
 const diff=total-base.total;
 $('clock').innerHTML=`<span>西港 → 东港　<b>${n} 艘</b></span><span>捷径　<b>${nameOf(cap)}</b></span>`;
 const names=['西峡','北海','南海','东峡'];
 $('segments').innerHTML=names.map((name,i)=>{
   const hot=i===0&&current.x>n/2||i===3&&current.y>n/2;
   const time=[current.west,c,c,current.east][i];
   return `<button class="pill ${hot?'hot':''}" id="edge${i}" style="left:${i%2?71:29}%;top:${i<2?11:88}%">${name} <b>${time} 分</b></button>`;
 }).join('')+`<button id="gate" class="pill ${cap?'open':''}" style="left:67%;top:50%" title="切换闸门，重置本潮船位">${cap?'关闸':'开闸'} ↓ ${h} 分</button>`;
 names.forEach((_,i)=>$('edge'+i).onclick=()=>segments(i));
 $('gate').onclick=()=>cap?start(0):begin();
 $('metrics').innerHTML=`<span>关闸基准<b>${base.total} 船分钟</b></span><span>当前总计<b>${total} 船分钟</b></span>
 <span>平均每艘<b>${fmt(total/n)} 分</b></span><span>较关闸<b class="${diff>0?'bad':diff<0?'good':''}">${signed(diff)} 船分钟</b></span>`;
 $('reports').innerHTML=`<div class="spread"><h2>船队航线</h2>${link('inspect','单船验算')}</div>`+
   table('航线 船数 分段用时 每艘',ids.map(i=>[
     `<i style="background:${fabric[i]}"></i>${routes[i]}`,counts[i]+' 艘',
     [`${current.west} + ${c}`,`${c} + ${current.east}`,`${current.west} + ${h} + ${current.east}`][i],
     counts[i]?times[i]+' 分':i===2&&!cap?'关闸':'—'
   ]),last?.to??-1)+`<div class="spread"><span class="hint">两峡各按每艘 ${a} 分钟计时</span>${link('formula','怎么算？')}</div>`;
 $('formula').onclick=()=>segments(4);
 $('inspect').onclick=()=>inspect(last?.ship??0);
 let title,text,actions,more;
 if(!cap){
   title='要开通捷径吗？';
   text=`新水道从北湾直通南湾，只需 <b>${h} 分钟</b>。现在每艘用 ${base.times[0]} 分钟。开闸后，船长们会各自挑更快的路。`;
   more=`<div class="spread">${link('demand','换一批船')}${link('caps','试试限流')}</div>`;
   actions=primary('begin','开闸，看第一艘')+button('finish','直接看结果');
 }else{
   const allHurt=times.every((v,i)=>!counts[i]||v>base.times[0]);
   title=ended?(allHurt?'每艘都慢了，却没人想改道':step?'船队已稳定':'没有船想改道'):last?`${shipName(last.ship)}改走${routes[last.to]}，省 ${last.saving} 分钟`:'已开闸，等待第一次改道';
   text=ended?
     `${counts[2]} 艘穿湾，全队${bill(diff)}。${counts[2]===cap&&cap<n?'捷径名额已满。':''}按当前规则，谁都无法单独改道省时间。`:
     last?`从 ${last.was} 分钟变成 ${last.now} 分钟。这一步让全队${bill(last.change)}。${link('explain','看谁受影响')}`:
     '每次只让最能省时间的一艘改道。省得一样多，船号小的先选。';
   more=`<div id="trace">${button('prev','‹')}<span>第 ${step} / ${trace.length-1} 步</span><input type="range" id="cursor" aria-label="回放步骤" value="${step}" min="0" max="${trace.length-1}">${link('log','看航志')}</div>`;
   actions=ended?primary('why','稳定原因')+button('caps','试试限流')+button('shut','关闸复原'):
     primary('next','下一艘')+button('play',timer?'暂停':'自动推演')+button('finish','到终点')+button('caps','限流');
 }
 $('desk').innerHTML=`<div class="spread"><h2>${title}</h2></div><p>${text}</p>${more}<div class="actions">${actions}</div>`;
 $('caps').onclick=()=>capacity();
 if(!cap){
   $('demand').onclick=demand;
   $('begin').onclick=begin;
 }else{
   $('log').onclick=journal;
   $('prev').disabled=!step;$('prev').setAttribute('aria-label','上一步');
   $('prev').onclick=()=>{pauseRun();seek(step-1)};
   $('cursor').disabled=trace.length===1;
   $('cursor').onpointerdown=pauseRun;
   $('cursor').onchange=e=>{pauseRun();seek(+e.target.value,false);$('cursor').focus()};
   if(ended){
     $('shut').onclick=()=>start(0);
     $('why').onclick=equilibria;
   }else{
     if(last)$('explain').onclick=()=>effects(step);
     $('next').onclick=()=>{pauseRun();seek(step+1)};
     $('play').onclick=play;
   }
 }
 if($('finish'))$('finish').onclick=()=>start(cap||n,-1);
 $('art').setAttribute('aria-label',`西港至东港，${counts[0]} 艘走北湾，${counts[1]} 艘走南湾，${counts[2]} 艘穿湾。`);
 draw(performance.now());
}
function segments(mark){
 const {x,y,west,east}=current;
 show('五段水道 · 从左往右走',
   table('航段 经过船数 用时规则 分钟',[
    ['西峡',x,x+' × '+s.a,west],['北海',current.counts[0],'固定',s.c],
    ['南海',current.counts[1],'固定',s.c],['东峡',y,y+' × '+s.a,east],
    ['捷径 ↓',current.counts[2],game.cap?'固定':'关闸',s.h]
   ],mark)+`<p><b>北湾</b>　西峡 → 北海<br><b>南湾</b>　南海 → 东峡<br><b>穿湾</b>　西峡 → 捷径 ↓ → 东峡</p>
   <p>穿湾会同时占用两条窄峡。每增加一艘，经过同一条峡的每艘船都要多花 ${s.a} 分钟。图上的时间按当前流量算，试着换路时还要算上自己。</p>
   <div class="actions">${primary('calc','单船验算')}${button('edit','航图设置')}</div>`);
 $('calc').onclick=()=>inspect(0);
 $('edit').onclick=settings;
}
function inspect(ship){
 const from=current.plan[ship],before=current.times[from];
 const avail=ids.map(i=>offer(s,current,game.cap,from,i));
 const best=Math.max(0,...avail.filter(Boolean).map(o=>o.saving));
 show('单船验算 · 其他船不动',`<label>选择船号<select id="ship">${current.plan.map((r,i)=>`<option value="${i}" ${i===ship?'selected':''}>${shipName(i)} · ${routes[r]}</option>`).join('')}</select></label>
 <p>${shipName(ship)}当前用 ${before} 分钟。先把它从原航线移走，再加入新航线，重算两峡的负担。</p>`+
 table('航线 西峡船数 东峡船数 自己用时 全队变化',ids.map(i=>{
   const p=avail[i],r=p?.next??current;
   if(i!==from&&!p)return [routes[i],'—','—',game.cap?'满额':'关闸','—'];
   return [routes[i],r.x,r.y,r.times[i]+' 分',p?delta(p.change):'当前'];
 }),from)+`<div class="inset">${best?`单独换路最多省 ${best} 分钟。`:'这艘船没有更快的可选路线。'}全队变化按船分钟计，正值表示多花时间。</div>
 <div class="actions">${button('routes','查看分段')}${button('stab','稳定条件')}</div>`);
 $('ship').onchange=e=>inspect(+e.target.value);
 $('routes').onclick=()=>segments(from===2?4:from*2);
 $('stab').onclick=equilibria;
}
function effects(step){
 const a=trace[step-1],b=trace[step],m=b.last;
 show('第 '+step+' 步 · 谁受了影响？',`<p>${shipName(m.ship)}从${routes[m.from]}转到${routes[m.to]}，当下为自己省下 ${m.saving} 分钟。其他船合计变化 ${delta(m.change+m.saving)} 船分钟。</p>`+
 table('船号 原用时 新用时 变化',b.plan.map((v,i)=>{
   const old=a.times[a.plan[i]],now=b.times[v];
   return [shipName(i),routes[a.plan[i]]+' '+old,routes[v]+' '+now,delta(now-old)];
 }),m.ship)+`<p>全队由 ${a.total} 变成 ${b.total} 船分钟，${bill(m.change)}。</p>
 <div class="actions">${button('backLog','返回航志')}${primary('arrive','回到这一步')}</div>`);
 $('backLog').onclick=journal;
 $('arrive').onclick=()=>{hide();seek(step,false)};
}
function journal(){
 show('航志 · '+nameOf(game.cap),`<p>${s.n} 艘船从关闸时的均分出发。点任一步查看每艘船当时的得失。正值表示多花时间。</p>`+
 table('步骤 改道船 自己变化 全队变化 总用时',trace.map((r,i)=>{
  const m=r.last;
  return i?[link('go'+i,'第 '+i+' 步'),shipName(m.ship),delta(-m.saving),delta(m.change),r.total]:
    ['初始','—','—','—',r.total];
 }),game.step)+`<p class="hint">高亮为当前进度。自己变化按分钟计，后两列按船分钟计。航志含推演至稳定的全部步骤。</p>
 <div class="actions">${button('stab','稳定条件')}${button('again',game.cap?'从头推演':'开闸推演')}${button('capTable','限额对照')}</div>`);
 trace.forEach((_,i)=>{if(i)$('go'+i).onclick=()=>effects(i)});
 $('stab').onclick=equilibria;
 $('again').onclick=()=>{hide();start(game.cap||s.n);play()};
 $('capTable').onclick=()=>capacity();
}

function equilibria(){
 const cap=game.cap,end=lastOf(trace);
 const {stable,states,optimum}=enumerate(s,cap);
 const which=stable.findIndex(r=>r.counts.join()===end.counts.join());
 show('为什么没人再改道？',`<p>从关闸的均分开始，在「${nameOf(cap)}」规则下经过 ${trace.length-1} 次改道，船队稳定。试让每条有船的航线单独挪出一艘，看它会用多久。</p>`+
 table('原航线 留下 改北湾 改南湾 改穿湾',ids.filter(i=>end.counts[i]).map(i=>[
   routes[i],end.times[i]+' 分',...ids.map(j=>{
     if(i===j)return '—';
     const p=offer(s,end,cap,i,j);
     return p?p.now+' 分':cap?'满额':'关闸';
   })]))+
 `<p class="hint">按换路后的流量计算。所有可行的换法都无法缩短这艘船的用时，这就是单船无法获益的稳定状态。平手时留在原路。</p>
 <h3>穷举 ${states} 种分配，找到 ${stable.length} 种稳定船数</h3>`+
 table('北湾 南湾 穿湾 总船分钟',stable.map(r=>[...r.counts,r.total]),which)+
 `<p class="hint">绿色为本次推演的终点。表中按船数区分，其他稳定分配未必能从同一起点到达。</p>
 <div class="inset">如果能按当前限额统一调度，全队最少用 <b>${optimum.total}</b> 船分钟。相差 <b>${end.total-optimum.total}</b> 船分钟。</div>
 <div class="actions">${primary('adjust','试试限流')}${button('again','航志')}${button('tie','换平手示例')}</div>`);
 $('adjust').onclick=()=>capacity();
 $('again').onclick=journal;
 $('tie').onclick=()=>{start(8,-1,{...defaults,c:17});equilibria()};
}
const svgFrame='<svg id="graph" viewBox="0 0 630 220" role="img" aria-label="全队相对关闸时的总用时变化，负值为节省"></svg>';
function graph(rows,index){
 const max=Math.max(1,...rows.map(r=>Math.abs(r.y)));
 const step=566/rows.length,bar=step*.65;
 const label=(x,y,t,c=seaInk,size=17)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="600" fill="${c}" text-anchor="middle">${t}</text>`;
 let html='';
 for(const k of [-1,0,1]){
   const y=96-k*66;
   html+=`<path d="M56 ${y}H622" stroke="${k?'#d8b978':'#947052'}" stroke-width="${k?1:2}"/>`+label(28,y+5,signed(k*max));
 }
 rows.forEach((r,i)=>{
   const x=56+step*(i+.5),h=66*Math.abs(r.y)/max;
   if(i===index)html+=`<rect x="${x-step/2}" width="${step}" y="6" height="210" fill="#f2ad423d" stroke="#d28b45" rx="4"/>`;
   html+=`<rect x="${x-bar/2}" y="${96-(r.y>0?h:0)}" width="${bar}" height="${Math.max(2,h)}" rx="2" fill="${r.y>0?'#b74728':r.y<0?'#047765':'#8c735a'}"/>`;
   html+=label(x,207,r.x);
   if(rows.length<=11||i===index)html+=label(x,96+(r.y<0?h+17:-h-6),signed(r.y),r.y>0?'#9b381d':'#0b6555',16);
 });
 $('graph').innerHTML=html;
}
function capacity(initial=game.cap){
 const {rows,best,min}=capacities(s);
 show('限流实验 · 开几个名额？',`<p>船数与水道不变，分别从关闸时的均分出发。横轴是捷径限额，纵轴是稳定后全队比关闸多用的船分钟。</p>
 ${svgFrame}<p class="hint">红色为多用，绿色为节省。0 表示关闸，${s.n} 表示全开。</p>
 <label for="allocation" id="capText"></label><input id="allocation" type="range" min="0" max="${s.n}">
 <div id="summary" class="inset" aria-live="polite"></div>
 <div class="lineup">${button('zero','关闸')}${button('min','最省时间')}${button('openAll','全开')}</div>
 <p class="hint">总用时最低为 ${min} 船分钟。${best.length===rows.length?'所有限额用时相同。':'最优限额为 '+best.join('、')+' 艘。'}限额只规定最多允许几艘穿湾。</p>
 <div class="actions">${primary('apply','按此限额看结果')}${button('varN','改船数')}${button('try','手动排船')}</div>`);
 function update(n){
   const row=rows[n];
   $('allocation').value=n;
   $('capText').textContent='捷径限额　'+n+' 艘　·　实际穿湾 '+row.used+' 艘';
   $('summary').innerHTML=`北湾 ${row.counts[0]} 艘，南湾 ${row.counts[1]} 艘，穿湾 ${row.used} 艘。合计 <b>${row.total}</b> 船分钟，比关闸${bill(row.total-base.total)}。`;
   graph(rows.map(r=>({x:r.cap,y:r.total-base.total})),n);
 }
 $('allocation').oninput=e=>update(+e.target.value);
 $('zero').onclick=()=>update(0);$('openAll').onclick=()=>update(s.n);$('min').onclick=()=>update(best[0]);
 $('apply').onclick=()=>start(+$('allocation').value,-1);
 $('varN').onclick=demand;
 $('try').onclick=()=>arrange(rows[+$('allocation').value].counts);
 update(initial);
}
function demand(){
 const rows=sweep(s);
 show('需求实验 · 只改船数',`<p>两条窄峡每艘 ${s.a} 分，外海各 ${s.c} 分，捷径 ${s.h} 分。横轴是船数，纵轴是全开稳定后比关闸多用的船分钟。红色为多用，绿色为节省。</p>
 ${svgFrame}
 <label for="population" id="demandText"></label><input id="population" type="range" min="2" max="20" step="2">
 <div class="inset" id="report"></div>
 <div class="actions">${primary('apply','换这批船，全开')}${button('edit','航图设置')}</div>`);
 function update(n){
   const i=n/2-1,r=rows[i];
   $('population').value=n;
   $('demandText').textContent='船队规模　'+n+' 艘';
   $('report').innerHTML=`关闸用 ${r.closed} 船分钟，全开用 ${r.open} 船分钟。<b>${bill(r.diff)}。</b>`;
   graph(rows.map(r=>({x:r.n,y:r.diff})),i);
 }
 $('population').oninput=e=>update(+e.target.value);
 $('apply').onclick=()=>{const n=+$('population').value;start(n,-1,{...s,n})};
 $('edit').onclick=settings;update(s.n);
}
function arrange(initial){
 const opt=enumerate(s,s.n).optimum;
 show('手动排船 · 全开时的统一调度',`<p>在全开的航图上直接分配船数。先选穿湾船数，再把剩余的船分到北湾和南湾。尝试让全队用时最低，同时留意谁会想离开。</p>
 <label><span id="zText"></span><input type="range" min="0" max="${s.n}" id="z"></label>
 <label><span id="uText"></span><input type="range" min="0" id="u"></label>
 <div id="distribution"></div><div id="voluntary" class="inset" aria-live="polite"></div>
 <div class="lineup">${button('opt','全队最快')}${button('balanced','均分起点')}${button('settled','全开终点')}</div>
 <div class="actions">${button('back','对照限额')}</div>`);
 function update(counts){
   const [u,v,z]=counts,r=describe(s,counts);
   $('z').value=z;$('u').max=s.n-z;$('u').value=u;$('u').disabled=z===s.n;
   $('zText').textContent='穿湾　'+z+' 艘';$('uText').textContent='北 '+u+' 艘 · 南 '+v+' 艘';
   $('distribution').innerHTML=table('航线 船数 每艘用时 船分钟',ids.map(j=>[
     routes[j],counts[j],counts[j]?r.times[j]+' 分':'—',counts[j]*r.times[j]
   ]));
   const winner=moves(s,r,s.n).sort((a,b)=>b.saving-a.saving)[0];
   $('voluntary').innerHTML=`合计 <b>${r.total}</b> 船分钟，${r.total===opt.total?'已达全队最低用时':'比全队最低用时多 '+(r.total-opt.total)+' 船分钟'}。`+
     (winner?`若由船长自主选路，一艘${routes[winner.from]}船转到${routes[winner.to]}能省 ${winner.saving} 分钟。`:'没有船能单独改道获益。');
 }
 $('z').oninput=$('u').oninput=()=>{
   const z=+$('z').value,u=Math.min(s.n-z,+$('u').value);
   update([u,s.n-u-z,z]);
 };
 $('opt').onclick=()=>update(opt.counts);
 $('balanced').onclick=()=>update(base.counts);
 $('settled').onclick=()=>update(lastOf(simulate(s,s.n)).counts);
 $('back').onclick=()=>capacity(+$('z').value);
 update(initial);
}
function settings(){
 const inputs=[['n','船数',2,20,2],['a','窄峡每艘',1,4,1],['c','外海单段',8,32,1],['h','捷径',0,8,1]];
 show('航图设置',`<p>同一批船从西向东。调整船数和用时，再从关闸状态重新开始。</p>
 <div class="lineup">${button('default','默认 · 八艘')}${button('small','四艘')}${button('middle','六艘')}${button('busy','十六艘')}${button('tie','平手示例')}</div>`+
 inputs.map(([id,label,min,max,step])=>`<label><span id="label${id}"></span><input type="range" id="set${id}" min="${min}" max="${max}" step="${step}"></label>`).join('')+
 `<div id="estimate" class="inset"></div><div class="actions">${primary('start','应用并关闸')}${button('cancel','取消')}</div>`);
 function read(){
   const spec={};
   for(const [id,label] of inputs){
     spec[id]=+$('set'+id).value;
     $('label'+id).textContent=label+'　'+spec[id]+(id==='n'?' 艘':' 分');
   }
   $('estimate').textContent='关闸后两湾各 '+spec.n/2+' 艘，每艘 '+baseline(spec).times[0]+' 分钟。考核记录保留。';
   return spec;
 }
 function set(spec){
   for(const [id] of inputs){$('set'+id).value=spec[id];$('set'+id).oninput=read}
   read();
 }
 $('default').onclick=()=>set(defaults);$('small').onclick=()=>set(trials[0]);
 $('middle').onclick=()=>set(trials[2]);$('busy').onclick=()=>set({...defaults,n:16});
 $('tie').onclick=()=>set({...defaults,c:17});
 $('start').onclick=()=>start(0,0,read());$('cancel').onclick=hide;set(s);
}

function exam(review=false){
 const answered=game.answers.length;
 const rows=game.answers.map((v,i)=>{
   const c=capacities(trials[i]),actual=c.rows[v].total;
   return {v,total:actual,best:c.best,loss:actual-c.min};
 });
 const won=rows.filter(r=>!r.loss).length;
 if(review||answered===trials.length){
   const last=lastOf(rows);
   show(answered===5?'闸长考核 · 结算':'闸长考核 · 第 '+answered+' 潮',
     `<p class="result">已完成 ${answered} 潮，${won} 潮达到最低总用时。</p>`+
     table('潮次 限额 最优限额 总用时 多用',rows.map((r,i)=>[link('review'+i,'第 '+(i+1)+' 潮'),r.v,r.best.join(' / '),r.total,r.loss]),answered-1)+
     `<p class="hint">用时按船分钟计。点潮次会在主航图中重放你的安排，考核成绩保留。</p>
     <div class="inset">本潮${last.loss?'多花 '+last.loss+' 船分钟。':'达到最低用时。'}共有 ${trials[answered-1].n} 艘船，实际穿湾 ${lastOf(simulate(trials[answered-1],last.v)).counts[2]} 艘。</div>
     <div class="actions">${answered===5?primary('retry','再考一次'):primary('resume','下一潮')}${button('leave','返回航图')}</div>`);
   rows.forEach((r,i)=>$('review'+i).onclick=()=>start(r.v,-1,trials[i]));
   $('leave').onclick=hide;
   if(answered===5)$('retry').onclick=()=>{game.answers=[];save();exam()};
   else $('resume').onclick=()=>exam();
   return;
 }
 const test=trials[answered],a=baseline(test);
 show('闸长考核 · 第 '+(answered+1)+' / 5 潮',`<p>你有一次设定捷径限额的机会。船长将从均分状态依次改道，直到无人能单独获益。目标是让全队总用时最低。</p>
 <div class="inset"><b>本潮 ${test.n} 艘船</b>　每条窄峡按每艘 ${test.a} 分钟计时。两段外海各 ${test.c} 分钟，捷径 ${test.h} 分钟。</div>
 <p>关闸时，每艘用 ${a.times[0]} 分钟，合计 ${a.total} 船分钟。限额 0 为关闸，${test.n} 为全开。</p>
 <label id="guessLabel" for="guess"></label><input type="range" value="${test.n/2}" min="0" max="${test.n}" id="guess">
 <div class="actions">${primary('submit','确认限额')}${button('leave','稍后再考')}</div>`);
 $('guess').oninput=()=>$('guessLabel').textContent='允许最多 '+$('guess').value+' 艘走捷径';
 $('guess').oninput();
 $('submit').onclick=()=>{game.answers.push(+$('guess').value);save();exam(true)};
 $('leave').onclick=hide;
}
function download(blob,ext){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=`双湾捷径-${s.n}艘-限${game.cap}-第${game.step}步.${ext}`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function exportLog(){
 const data={spec:s,routes,cap:game.cap,step:game.step,unit:'船分钟',trace,
   comparison:capacities(s),equilibria:enumerate(s,game.cap),demand:sweep(s),
   trials:game.answers.map((cap,i)=>({spec:trials[i],cap,total:cost(trials[i],cap),best:capacities(trials[i]).best}))};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
}
function poster(){
 const c=surface(1080,1100),map=surface(720,242);
 paint(map,s,current,game.cap,1.4,current.last?.ship??-1);
 useCanvas(c);rect(0,0,1080,1100,seaInk);ctx.drawImage(map,0,106,1080,363);
 function textAt(str,x,y,pt,col=ivory,align='center'){
   ctx.font=`bold ${pt}px "Noto Sans CJK SC",sans-serif`;ctx.textAlign=align;
   ctx.fillStyle=col;ctx.fillText(str,x,y);
 }
 textAt('双湾捷径',42,74,52,honey,'left');
 textAt(`${s.n} 艘船   /   ${nameOf(game.cap)}   /   第 ${game.step} 步`,1036,70,31,ivory,'right');
 textAt(`窄峡每艘 ${s.a} 分钟     ·     外海各 ${s.c} 分钟     ·     捷径 ${s.h} 分钟`,540,522,28);
 rect(32,560,1016,434,honey);rect(36,564,1008,426,ivory);
 textAt(`当前 ${current.total} 船分钟，较关闸${bill(current.total-base.total)}`,540,629,36,seaInk);
 const cBest=capacities(s).best[0],end=lastOf(trace);
 const cases=[base,end,lastOf(simulate(s,s.n)),lastOf(simulate(s,cBest))];
 const rows=[['稳定结果','北湾','南湾','穿湾','总船分钟'],...cases.map((r,i)=>[
   ['关闸','当前规则','全开','最优限额 '+cBest][i],...r.counts,r.total
 ])];
 rows.forEach((r,j)=>{
   const y=699+51*j;
   if(j===2)rect(66,y-38,948,50,'#bddec0');
   r.forEach((v,i)=>textAt(v,[215,415,562,708,901][i],y,28,j===2?'#075445':seaInk));
 });
 textAt('上图按当前步骤绘制，表格按各规则从均分推演到稳定后统计。',540,960,23,'#774033');
 textAt('INSTANT CREATIVE LAB     /     27     ·     布雷斯悖论',540,1059,29,honey);
 c.toBlob(blob=>download(blob,'png'));
}
$('help').onclick=()=>show('西港闸长手册',`<h3>从左侧西港驶往东港</h3>
 <p>蓝帆走北湾，橙帆走南湾。金帆在北湾中途转向南湾，连走两峡。海图显示规划中的航线，闪光标出刚刚改道的一艘船。点航段查看用时。</p>
 <h3>开闸后，谁先改道？</h3>
 <p>船长知道其他船的当前路线，按自己换路后的用时作决定。每步只让能省最多时间的一艘改道，同分时船号小的先走，同船同分按北湾、南湾、穿湾排序。平手留在原路。没有人能单独获益时停止。</p>
 <p>一艘船多走一分钟，合计就多一个船分钟。当前总计按所有船的最新安排计算。不同步骤发生在出航前，用时不累加。</p>
 <h3>轮到你管闸</h3>
 <p>试试开闸、关闸或限制名额。每次改变规则都从两湾均分重新推演。点「航志」回放，点「实验」调整船数、试排航线。最后到「考核」为五潮船队选择限额。</p>
 <p class="hint">这是简化的拥堵模型。允许本地存储时自动保存当前进度和考核答案，禁用存储时仅本页有效。</p>`);
$('lab').onclick=()=>{
 show('双湾实验室',`<h3>同一张图，单独改变一个条件</h3>
 <p>改变船数，看看什么时候值得开闸。也可以固定船数，比较从关闸到全开的所有名额。</p>
 <div class="actions">${primary('vary','只改船数')}${button('limits','只改限额')}${button('manual','手动排船')}</div>
 <h3>还有别的稳定结果吗？</h3>
 <p>列出当前规则下所有稳定的船数分配。试试平手示例，观察从均分出发会走到哪一种结果。</p>
 <div class="actions">${button('stab','稳定条件')}${button('edit','航图设置')}</div>`);
 $('vary').onclick=demand;$('limits').onclick=()=>capacity();$('manual').onclick=()=>arrange(current.counts);
 $('stab').onclick=equilibria;$('edit').onclick=settings;
};
$('exam').onclick=()=>exam();
$('settings').onclick=settings;
$('history').onclick=journal;
$('poster').onclick=()=>{pauseRun();poster()};
$('json').onclick=()=>{pauseRun();exportLog()};
$('close').onclick=hide;
addEventListener('resize',()=>draw(performance.now()));
quiet.addEventListener('change',()=>{draw(performance.now());if(!quiet.matches)requestAnimationFrame(animate)});
useCanvas($('seal'));
for(const [r,col] of [[26,seaInk],[24,honey],[21,'#a75b32'],[19,'#144967']])oval(28,28,r,r,col);
placeAt(28,39,()=>{ctx.scale(1.32,1.32);sail(0,0,honey,false,1)});
start(game.cap,game.step);
if(!quiet.matches)requestAnimationFrame(animate);
document.body.dataset.ready='yes';
