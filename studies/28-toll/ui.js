const $=id=>document.getElementById(id);
const button=(id,s,cls='')=>`<button id="${id}" class="${cls}">${s}</button>`;
const link=(id,s)=>button(id,s,'link');
const primary=(id,s)=>button(id,s,'primary');
function table(head,rows,mark=-1){
 return '<table><thead><tr>'+head.split(' ').map(s=>`<th>${s}</th>`).join('')+'</tr></thead><tbody>'+
   rows.map((r,i)=>`<tr class="${i===mark?'mark':''}">${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
}
function show(title,html){
 $('title').textContent=title;$('sheet').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function hide(){$('modal').close()}

const key='instant-lab:toll:v1';
const fresh=()=>({spec:{...defaults},tick:9,policy:0,origin:0,answers:[]});
function restored(){
 try{
   const {spec,tick,policy,origin,answers}=JSON.parse(localStorage.getItem(key));
   check(spec,tick,policy,origin);
   if(!Array.isArray(answers)||answers.length>missions.length||
     !answers.every((v,i)=>valid(v,0,maxTick(missions[i].s))))return fresh();
   const {n,a,c,h}=spec;
   return {spec:{n,a,c,h},tick,policy,origin,answers};
 }catch{return fresh()}
}
let game=restored(),s,trace,end,cat,quotes,free,ledger,animation,replay,lastFrame=0;
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=n=>Number(n.toFixed(3)).toString();
const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const delta=n=>`<b class="${n>0?'neg':n<0?'pos':''}">${signed(n)}</b>`;
const fees=['收费归港口。每位穿湾船长承担全额通行费。','每笔钱均分给全队，缴费船也有一份。','每笔钱均分给其他船，缴费船拿不到自己这一笔。'];
const purpose={fastest:'全队最快',robust:'所有稳定结果都最快',richest:'总收费最高'};
const tiles=values=>'<div class="tiles">'+values.map(([label,v])=>`<div>${label}<b>${v}</b></div>`).join('')+'</div>';
function save(){
 try{localStorage.setItem(key,JSON.stringify(game));$('save').textContent='已自动保存'}
 catch{$('save').textContent='仅本页有效'}
}
function draw(now){
 const c=$('art'),wide=innerWidth>620;
 if(c.width!==(wide?720:440)){c.width=wide?720:440;c.height=wide?242:302}
 const t=quiet.matches?1.2:now/1000;
 const progress=start=>quiet.matches?1:Math.min(1,Math.max(0,(now-start)/540));
 priceMap(c,s,end,game.tick,game.policy,t,animation.prev,progress(animation.start));
 if(replay&&$('modal').open&&$('minimap')){
   const {step,prev,start}=replay;
   priceMap($('minimap'),s,trace[step],game.tick,game.policy,t,prev,progress(start),trace[step].last?.ship??-1);
 }
}
function animate(now){
 if(quiet.matches)return;
 if(now-lastFrame>45){lastFrame=now;draw(now)}
 requestAnimationFrame(animate);
}
function configure(spec,tick,policy=game.policy,origin=game.origin){
 check(spec,tick,policy,origin);hide();replay=null;
 game={spec:{...spec},tick,policy,origin,answers:game.answers};
 s=game.spec;end=null;cat=catalog(s);
 quotes=survey(s,policy,origin,cat);
 free=lastOf(simulate(s,0,policy,origin));
 $('fee').max=maxTick(s)/2;
 refresh(tick);
}
function refresh(tick){
 const {policy,origin}=game;
 game.tick=tick;
 trace=simulate(s,tick,policy,origin);
 animation={start:performance.now(),prev:end};
 end=lastOf(trace);ledger=book(s,end,tick,policy);
 const {n,c,h,a}=s,{counts,times,total}=end,price=tick/2;
 const saved=free.total-total;
 $('clock').innerHTML=`<span>西港 → 东港　<b>${n} 艘</b></span><span>起点　<b>${origins[origin]}</b></span>`;
 const names=['西峡','北海','南海','东峡'];
 $('segments').innerHTML=names.map((name,i)=>{
   const hot=i===0&&end.x>n/2||i===3&&end.y>n/2;
   return `<button class="pill ${hot?'hot':''}" id="edge${i}" style="left:${i%2?71:29}%;top:${i<2?11:88}%">${name} <b>${[end.west,c,c,end.east][i]} 分</b></button>`;
 }).join('')+`<button id="gate" class="pill" style="left:67%;top:50%" title="查看收费与返还">${price===0?'免费':price+' 贝'} ↓ ${h} 分</button>`;
 names.forEach((_,i)=>$('edge'+i).onclick=()=>segments(i));
 $('gate').onclick=accounts;
 $('metrics').innerHTML=`<span>全队用时<b>${total} 船分钟</b></span><span>比免费节省<b class="${saved>=0?'good':'bad'}">${saved} 船分钟</b></span>
 <span>总收费<b>${ledger.gross} 贝</b></span><span>港口留存<b>${ledger.port} 贝</b></span>`;
 $('reports').innerHTML=`<div class="spread"><h2>稳定后的船队</h2>${link('wallet','逐船查账')}</div>`+
 table('航线 船数 用时 缴费 返还 净成本',ids.map(i=>{
   const v=counts[i],a=v?account(s,end,tick,policy,i):null;
   return [`<i style="background:${fabric[i]}"></i>${routes[i]}`,v+' 艘',...(a?[times[i]+' 分',a.paid,fmt(a.refund),fmt(a.net)]:['—','—','—','—'])];
 }),counts[2]?2:-1)+`<div class="spread"><span class="hint">每艘计价，1 分钟折 1 贝</span>${link('inspect','为何不改道？')}</div>`;
 $('wallet').onclick=accounts;$('inspect').onclick=()=>inspect(0);
 $('fee').value=price;$('price').textContent=price+' 贝';
 $('minus').disabled=tick===0;$('plus').disabled=tick===maxTick(s);
 policies.forEach((_,j)=>$('p'+j).setAttribute('aria-pressed',String(policy===j)));
 const gap=total-cat.opt.total;
 $('finding').innerHTML=fees[policy]+`<b>${gap?'距全队最快还差 '+gap+' 船分钟。':'全队已达最短用时。'}</b>`;
 $('art').setAttribute('aria-label',`北湾 ${counts[0]} 艘，南湾 ${counts[1]} 艘，穿湾 ${counts[2]} 艘，每艘穿湾收费 ${price} 贝。`);
 draw(performance.now());save();
}
function segments(mark){
 show('航图 · 西港到东港',table('航段 经过船数 公式 分钟',[
   ['西峡',end.x,end.x+' × '+s.a,end.west],['北海',end.counts[0],'固定',s.c],
   ['南海',end.counts[1],'固定',s.c],['东峡',end.y,end.y+' × '+s.a,end.east],
   ['捷径 ↓',end.counts[2],'固定',s.h]
 ],mark)+`<p>北湾走西峡和北海。南湾走南海和东峡。穿湾从西峡经捷径进入东峡，只有这条路线收费。</p>
 <p>每多一艘船，同一条窄峡上的每艘船就多用 ${s.a} 分钟。两段外海和捷径的用时固定。每次试换航线，都要重新求自己改道后的两峡船数。</p>
 <div class="actions">${button('try','单船试算')}${button('edit','改航图')}</div>`);
 $('try').onclick=()=>inspect(0);$('edit').onclick=settings;
}
function accounts(){
 const {gross,returned,port,fleet}=ledger;
 show('收费账本 · '+policies[game.policy],
   tiles([['总收费',gross+' 贝'],['返还全队',returned+' 贝'],['港口留存',port+' 贝']])+
   `<p>${fees[game.policy]}点船号，检查它单独改道后的账单。</p>`+
   table('船号 航线 分钟 缴费 返还 净成本',ledger.ledger.map((b,i)=>[
     link('ship'+i,(i+1)+' 号'),routes[end.plan[i]],b.minutes,b.paid,fmt(b.refund),fmt(b.net)]))+
   `<div class="inset">全队净成本合计 <b>${fleet} 贝</b>，扣除港口留存 ${port} 贝后，剩余 ${end.total} 贝正好对应全队 ${end.total} 船分钟。</div>
   <p class="hint">每艘净成本按用时折贝，加缴费、减返还。最多显示三位小数，判定改道时使用精确分数。各船之间的转账不消耗航行时间。</p>
   <div class="actions">${primary('refund','对照返还方式')}${button('run','改道回放')}</div>`);
 end.plan.forEach((_,i)=>$('ship'+i).onclick=()=>inspect(i));
 $('refund').onclick=refunds;$('run').onclick=()=>historyAt(0);
}
function inspect(i){
 const {tick,policy}=game,from=end.plan[i];
 show('单独改道 · 其他船不动',
   `<label>选择船号<select id="ship">${end.plan.map((v,k)=>`<option value="${k}" ${i===k?'selected':''}>${k+1} 号 · ${routes[v]}</option>`).join('')}</select></label>
   <p>若这艘船换路，两峡船数和收费总额都会重新计算。高亮行是当前选择。</p>`+
   table('走法 西峡船数 东峡船数 分钟 缴费 返还 净成本',ids.map(to=>{
     const next=swap(s,end,from,to),v=account(s,next,tick,policy,to);
     return [routes[to],next.x,next.y,v.minutes,v.paid,fmt(v.refund),fmt(v.net)];
   }),from)+`<div class="inset">${fees[policy]}单看本船，从旧航线改走捷径，扣掉自己新增的返还，实际多付 <b>${fmt(effective(s,tick,policy)/(2*s.n))} 贝</b>。</div>
   <p class="hint">在稳定状态，没有船能单独换路降低净成本。遇到平手就留在原路。</p>
   <div class="actions">${button('accounts','逐船查账')}${button('compare','稳定结果')}</div>`);
 $('ship').onchange=e=>inspect(+e.target.value);
 $('accounts').onclick=accounts;$('compare').onclick=stability;
}
function historyAt(step){
 const r=trace[step],m=r.last;
 show('改道回放 · '+origins[game.origin],`<canvas id="minimap" width="720" height="242" aria-label="闪光标出刚改道的船"></canvas>
 <div class="inset">${m?`${m.ship+1} 号从${routes[m.from]}改走${routes[m.to]}，自己净成本下降 <b>${fmt(m.saved)} 贝</b>。全队航行时间变化 ${delta(m.change)} 船分钟。`:'每次只让净成本降幅最大的一艘换路。只有严格改善才会移动。'}${step===trace.length-1?' 已稳定。':''}</div>
 <p>第 ${step} / ${trace.length-1} 步　北湾 ${r.counts[0]} 艘 · 南湾 ${r.counts[1]} 艘 · 穿湾 ${r.counts[2]} 艘</p>
 <p>全队共 ${r.total} 船分钟，若此时出发将收费 ${r.counts[2]*game.tick/2} 贝。</p>
 <div class="actions">${button('prev','上一步')}${primary('next','下一步')}${button('switch','换起点')}</div>
 <p class="hint">每一步都在出发前试排，通行费只按最终方案收取一次。</p>`);
 replay={step,prev:trace[replay?.step]??r,start:performance.now()};draw(performance.now());
 $('prev').disabled=!step;$('next').disabled=step===trace.length-1;
 $('prev').onclick=()=>historyAt(step-1);$('next').onclick=()=>historyAt(step+1);
 $('switch').onclick=()=>{configure(s,game.tick,game.policy,1-game.origin);historyAt(0)};
}

function refunds(){
 const {tick,origin}=game;
 const groups=policies.map((_,j)=>survey(s,j,origin,cat));
 show('同一口价，钱怎么分？',
   `<p>${s.n} 艘从「${origins[origin]}」出发，穿湾每艘收 ${tick/2} 贝。换路前船长知道返还规则，也会计算这次换路带来的返还变化。</p>`+
   table('分法 实际多付 穿湾 船分钟 总收费 最快起价',groups.map((group,j)=>{
     const row=group.rows[tick];
     return [link('opt'+j,policies[j]),fmt(effective(s,tick,j)/(2*s.n)),row.used+' 艘',row.total,row.gross,group.fastest.tick/2];
   }),game.policy)+
   `<div class="inset">从旧航线改走捷径时，<b>全队均分</b>会让缴费船多拿回本次费用的 1/${s.n}。<b>返给他船</b>只把这笔钱分给其余 ${s.n-1} 艘，缴费船自己的返款不随这次改道改变。</div>
   <p class="hint">金额按贝计。最快起价指从当前起点达到全队最短用时的最低挂牌价。总收费按返还前计算。点分法可在主图采用。</p>
   <div class="actions">${button('more','试算全价表')}${button('bill','逐船查账')}</div>`);
 policies.forEach((_,j)=>$('opt'+j).onclick=()=>configure(s,tick,j));
 $('more').onclick=()=>curve();$('bill').onclick=accounts;
}
function stability(){
 const {tick,policy,origin}=game,eq=equilibria(s,tick,policy,cat);
 const both=origins.map((_,j)=>lastOf(simulate(s,tick,policy,j)));
 show('换个起点，还会一样吗？',
   `<p>${policies[policy]}，每艘穿湾收 ${tick/2} 贝。同样的收费，两种出发计划都推演到没人愿意单独改道。</p>`+
   table('起点 北湾 南湾 穿湾 船分钟',both.map((r,j)=>[link('origin'+j,origins[j]),...r.counts,r.total]),origin)+
   `<h3>${cat.size} 种船数分配中有 ${eq.length} 种稳定结果</h3>`+
   table('北湾 南湾 穿湾 船分钟 距最快',eq.map(r=>[...r.counts,r.total,r.total-cat.opt.total]),eq.findIndex(r=>r.counts.join()===end.counts.join()))+
   `<div class="inset">统一调度能做到 <b>${cat.opt.total} 船分钟</b>。当前起点的最低达标价为 <b>${quotes.fastest.tick/2} 贝</b>。若要求所有稳定结果都达标，最低为 <b>${quotes.robust.tick/2} 贝</b>。</div>
   <p class="hint">点起点名称可以切换。下表穷举所有分配，逐一检查每艘船有没有更便宜的走法。净成本相同就留在原路。</p>
   <div class="actions">${primary('safe','采用全达标价')}${button('watch','改道回放')}</div>`);
 origins.forEach((_,j)=>$('origin'+j).onclick=()=>configure(s,tick,policy,j));
 $('safe').onclick=()=>configure(s,quotes.robust.tick);$('watch').onclick=()=>historyAt(0);
}
function chart(tick,field){
 const rows=quotes.rows,points=rows.map(r=>r[field]);
 const high=Math.max(...points),low=Math.min(...points);
 const x=i=>65+533*i/(rows.length-1),y=v=>high===low?100:175-142*(v-low)/(high-low);
 const label=(x,y,t)=>`<text x="${x}" y="${y}" font-size="16" text-anchor="middle" fill="#39243c" font-weight="600">${t}</text>`;
 let out='';
 for(const v of new Set([high,low])){
   out+=`<path d="M60 ${y(v)}H608" stroke="#d9af6d"/>`+label(30,y(v)+6,v);
 }
 const stroke=field==='gross'?'#b54c21':'#036d64';
 const pts=points.map((v,i)=>x(i)+','+y(v)).join(' ');
 out+=`<polygon points="65,182 ${pts} 598,182" fill="${stroke}19"/>
 <polyline points="${pts}" stroke-width="3" stroke="${stroke}" fill="none"/>
 <path d="M${x(tick)} 22V182" stroke="#8b4433" stroke-width="2" stroke-dasharray="5 4"/>`;
 points.forEach((v,i)=>{
   out+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i===tick?7:3}" fill="${i===tick?'#f3a62c':stroke}" stroke="${stroke}"/>`;
 });
 const dx=2*Math.ceil((rows.length-1)/20);
 for(let i=0;i<rows.length-1-dx*.6;i+=dx)out+=label(x(i),207,i/2);
 out+=label(x(rows.length-1),207,(rows.length-1)/2);
 $('graph').innerHTML=out;
}
function curve(initial=game.tick){
 const {rows,fastest,robust,richest}=quotes;
 let field='total';
 show('收费实验 · 每半贝试一次',`<p>${origins[game.origin]} · ${policies[game.policy]}。所有报价都从同一起点单独推演。横轴为每艘穿湾收费，点按钮切换纵轴。</p>
 <div class="lineup">${button('time','全队用时')}${button('income','总收费')}${button('worst','最慢稳定结果')}</div>
 <svg id="graph" viewBox="0 0 630 220" role="img" aria-label="每个点代表一档价格，滑动可读出对应船数、用时和收费"></svg>
 <label id="choice" for="priceTry"></label><input id="priceTry" type="range" min="0" max="${maxTick(s)/2}" step="0.5">
 <div id="picked" aria-live="polite"></div>
 <div class="lineup">${button('pickTime','最快 '+fastest.tick/2+' 贝')}${button('pickIncome','收费最多 '+richest.tick/2+' 贝')}${button('pickWorst','全达标 '+robust.tick/2+' 贝')}</div>
 <p class="hint">并列取最低价。「全达标」要求所有稳定分配都达到统一调度的最低总用时。最慢稳定结果按全部稳定分配中最高的总船分钟计。</p>
 <div class="actions">${primary('apply','采用试算价')}${button('leave','保留原价')}</div>`);
 function update(tick,axis=field){
   field=axis;
   const row=rows[tick];
   $('priceTry').value=tick/2;
   const name=field==='gross'?'总收费':field==='total'?'全队用时':'最慢稳定结果';
   $('choice').textContent=`试算 ${tick/2} 贝　·　${name} ${row[field]} ${field==='gross'?'贝':'船分钟'}`;
   $('picked').innerHTML=tiles([['穿湾船数',row.used+' 艘'],['船分钟',row.total],['总收费',row.gross+' 贝']]);
   ['time','income','worst'].forEach((k,j)=>$(k).classList.toggle('select',field===['total','gross','worst'][j]));
   chart(tick,field);
 }
 const read=()=>2*+$('priceTry').value;
 $('priceTry').oninput=()=>update(read());
 $('time').onclick=()=>update(read(),'total');$('pickTime').onclick=()=>update(fastest.tick,'total');
 $('income').onclick=()=>update(read(),'gross');$('pickIncome').onclick=()=>update(richest.tick,'gross');
 $('worst').onclick=()=>update(read(),'worst');$('pickWorst').onclick=()=>update(robust.tick,'worst');
 $('apply').onclick=()=>configure(s,read());$('leave').onclick=hide;update(initial);
}
function settings(){
 const fields=[['n','船数',2,16,2],['a','窄峡每艘',1,3,1],['c','外海单段',10,24,1],['h','捷径时间',0,4,1]];
 show('航图设置',`<div class="lineup">${button('reset','默认八艘')}${button('six','六艘')}${button('small','四艘')}${button('half','半贝示例')}</div>`+
 fields.map(([id,title,l,h,step])=>`<label><span>${title}</span><input id="set${id}" type="range" min="${l}" max="${h}" step="${step}"><em id="v${id}"></em></label>`).join('')+
 `<label>每次试价的起点<select id="origin">${origins.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
 <div class="inset" id="estimate"></div>
 <p class="hint">保留分账规则和报价。若原价超出新航图范围，自动降到滑块上限。挑战记录单独保存。</p>
 <div class="actions">${primary('start','应用设置')}${button('cancel','取消')}</div>`);
 function read(){
   const spec={};
   for(const [k] of fields){
     spec[k]=+$('set'+k).value;$('v'+k).textContent=spec[k]+(k==='n'?' 艘':' 分');
   }
   const t=lastOf(simulate(spec,0,0,+$('origin').value)).total;
   $('estimate').textContent=`免费通行时全队用 ${t} 船分钟，统一调度最低 ${catalog(spec).opt.total} 船分钟。`;
   return spec;
 }
 function fill(spec,origin=0){
   for(const [k] of fields){$('set'+k).value=spec[k];$('set'+k).oninput=read}
   $('origin').value=origin;read();
 }
 $('origin').onchange=read;
 $('reset').onclick=()=>fill(defaults);$('six').onclick=()=>fill({...defaults,n:6});
 $('small').onclick=()=>fill({...defaults,n:4});$('half').onclick=()=>fill(missions[4].s);
 $('start').onclick=()=>{const spec=read();configure(spec,Math.min(game.tick,maxTick(spec)),game.policy,+$('origin').value)};
 $('cancel').onclick=hide;fill(s,game.origin);
}
function lab(){
 show('白贝实验室',`<h3>收得最多和走得最快</h3>
 <p>试遍所有半贝报价，对照总收费、全队航行时间和最慢的稳定结果。</p>
 <div class="actions">${primary('scan','试算全价表')}${button('rule','对照返还方式')}${button('stable','换个起点')}</div>
 <h3>复现三个例子</h3><p>载入后会替换当前航图与收费设置，保留挑战记录。</p>
 <div class="lineup">${button('testA','八艘 · 收 7 贝')}${button('testB','六艘 · 返给他船')}${button('testC','半贝能改变什么？')}</div>`);
 $('scan').onclick=()=>curve();$('rule').onclick=refunds;$('stable').onclick=stability;
 $('testA').onclick=()=>configure(defaults,14,0,0);
 $('testB').onclick=()=>configure({...defaults,n:6},16,2,0);
 $('testC').onclick=()=>configure(missions[4].s,8,0,0);
}

function result(i,tick){
 const m=missions[i],q=survey(m.s,m.policy,m.origin);
 const best=q[m.goal],r=q.rows[tick];
 return {tick,best:best.tick,total:r.total,gross:r.gross,worst:r.worst,ok:tick===best.tick};
}
function challenge(review=false){
 const i=game.answers.length;
 if(review||i===missions.length){
   const rows=game.answers.map((t,j)=>result(j,t));
   show('定价挑战 · 已完成 '+i+' / 5 潮',`<h3>${rows.filter(r=>r.ok).length} 潮选中最低达标价</h3>`+
     table('潮次 报价 答案 船分钟 总收费',rows.map((r,j)=>[link('review'+j,'第 '+(j+1)+' 潮'),r.tick/2,r.best/2,r.total,r.gross]),i-1)+
     `<p>本潮目标为「${purpose[missions[i-1].goal]}」。${lastOf(rows).ok?'选中了最低达标价。':'最低达标价是 '+lastOf(rows).best/2+' 贝。'}点潮次可以在主图复盘。</p>
     <div class="actions">${i===5?primary('retry','重新挑战'):primary('resume','下一潮')}${button('leave','回到主图')}</div>`);
   rows.forEach((r,j)=>$('review'+j).onclick=()=>{
     const m=missions[j];configure(m.s,r.tick,m.policy,m.origin);
   });
   if(i===5)$('retry').onclick=()=>{game.answers=[];save();challenge()};
   else $('resume').onclick=()=>challenge();
   $('leave').onclick=hide;return;
 }
 const m=missions[i],a=m.s;
 show('定价挑战 · 第 '+(i+1)+' / 5 潮',`<h3>${purpose[m.goal]}</h3>
 <p>按半贝调价，选择满足目标的<b>最低报价</b>。${m.goal==='robust'?'即使船长遇到平手停在其他稳定分配，也要达到全队最短用时。':'从指定起点推演，按最终结果评判。'}</p>
 <div class="inset">本潮 ${a.n} 艘，${origins[m.origin]}。窄峡按每艘 ${a.a} 分钟计，外海每段 ${a.c} 分钟，捷径 ${a.h} 分钟。<br>${fees[m.policy]}</div>
 <label id="guessText" for="guess"></label><input type="range" id="guess" min="0" max="${maxTick(a)/2}" step="0.5" value="0">
 <div class="actions">${primary('submit','交卷')}${button('leave','稍后再来')}</div>`);
 $('guess').oninput=()=>$('guessText').textContent='每艘收 '+$('guess').value+' 贝';
 $('guess').oninput();
 $('submit').onclick=()=>{game.answers.push(2*+$('guess').value);save();challenge(true)};
 $('leave').onclick=hide;
}
function download(blob,ext){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=`白贝收费站-${s.n}艘-${game.tick/2}贝-${policies[game.policy]}.${ext}`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function exportLog(){
 const data={spec:s,policy:policies[game.policy],origin:origins[game.origin],price:game.tick/2,
   routes,trace,ledger,free,optimal:cat.opt,stable:equilibria(s,game.tick,game.policy,cat),
   quotes,answers:game.answers.map((t,j)=>result(j,t))};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
}
function poster(){
 const card=surface(1080,1110),map=surface(720,242);
 priceMap(map,s,end,game.tick,game.policy,1.2);
 useCanvas(card);rect(0,0,1080,1110,'#211c38');ctx.drawImage(map,0,107,1080,363);
 function write(str,x,y,size,col=ivory,align='center'){
   ctx.font=`bold ${size}px "Noto Sans CJK SC",sans-serif`;
   ctx.fillStyle=col;ctx.textAlign=align;ctx.fillText(str,x,y);
 }
 write('白贝收费站',42,73,51,honey,'left');
 write(`${s.n} 艘  /  ${origins[game.origin]}  /  ${policies[game.policy]}  /  ${game.tick/2} 贝`,1035,69,29,ivory,'right');
 write(`窄峡每艘 ${s.a} 分钟     ·     外海各 ${s.c} 分钟     ·     捷径 ${s.h} 分钟`,540,524,28);
 rect(30,558,1020,442,honey);rect(34,562,1012,434,ivory);
 write(`全队 ${end.total} 船分钟     ·     港口留存 ${ledger.port} 贝`,540,623,36,seaInk);
 const rows=[['策略','每艘收费','穿湾','总船分钟','总收费'],
 ...[quotes.rows[0],quotes.rows[game.tick],quotes.fastest,quotes.robust,quotes.richest].map((r,i)=>
   [['免费','当前','时间最短','全部达标','收费最多'][i],r.tick/2,r.used,r.total,r.gross])];
 rows.forEach((row,i)=>{
   const y=681+46*i;
   if(i===2)rect(60,y-33,960,44,'#bde2c2');
   row.forEach((v,j)=>write(v,[187,387,549,730,927][j],y,27,i===2?'#07535b':seaInk));
 });
 write('全部达标指所有稳定结果均为全队最快。收费按返还前的白贝数计。',540,966,23,'#72442c');
 write('INSTANT CREATIVE LAB    /    28    ·    拥堵收费',540,1066,29,honey);
 card.toBlob(blob=>download(blob,'png'));
}
$('desk').innerHTML=`<div class="spread"><h2>穿湾每艘 <b id="price"></b></h2>${link('ruleGuide','返还对照')}</div>
 <div id="dial">${button('minus','−')}<input id="fee" aria-label="捷径收费，单位为贝" type="range" min="0" step="0.5">${button('plus','＋')}</div>
 <div id="rates" role="group" aria-label="返还方式">${policies.map((label,j)=>button('p'+j,label)).join('')}</div>
 <p class="hint" id="finding"></p>
 <div class="actions">${primary('curve','试算全价表')}${button('fastest','全队最快')}${button('richest','收费最多')}</div>`;
$('fee').oninput=e=>refresh(+e.target.value*2);
$('minus').onclick=()=>refresh(game.tick-1);$('plus').onclick=()=>refresh(game.tick+1);
$('minus').setAttribute('aria-label','少收半贝');$('plus').setAttribute('aria-label','多收半贝');
policies.forEach((_,j)=>$('p'+j).onclick=()=>configure(s,game.tick,j));
$('curve').onclick=()=>curve();$('ruleGuide').onclick=refunds;
$('fastest').onclick=()=>refresh(quotes.fastest.tick);$('richest').onclick=()=>refresh(quotes.richest.tick);
$('help').onclick=()=>show('收费站值班手册',`<h3>给捷径定一个价</h3>
 <p>把滑块往右拖，每档增加半贝。蓝帆走北湾，橙帆走南湾，金帆走穿湾捷径。三条路始终开放，只有穿湾收费。点航段看用时算法。</p>
 <p>每位船长都认为 1 分钟值 1 贝。个人净成本等于时间折贝加收费减返还。每一步让能省最多净成本的船先换路，同分选船号小的，再按北湾、南湾、穿湾排序。平手不动。</p>
 <h3>省时间和收通行费</h3>
 <p>每次调价都从指定起点重新推演。看总船分钟判断全队快慢，看总收费判断收到多少贝，看港口留存判断返还后还剩多少。海图上飞动的白贝仅示意转账。</p>
 <p>试试「实验」里的两种起点和三种分法。「全队最快」与「收费最多」均取当前起点下最低的并列报价。</p>
 <p class="hint">这个模型不计收费耗时。浏览器允许时自动在本机保存设置与挑战记录。禁用存储时仅本页有效。</p>`);
$('lab').onclick=lab;$('exam').onclick=()=>challenge();
$('history').onclick=()=>historyAt(0);$('settings').onclick=settings;
$('json').onclick=exportLog;$('poster').onclick=poster;$('close').onclick=hide;
addEventListener('resize',()=>draw(performance.now()));
quiet.addEventListener('change',()=>{draw(performance.now());if(!quiet.matches)requestAnimationFrame(animate)});
useCanvas($('seal'));placeAt(28,29,()=>{ctx.scale(3.4,3.4);pearl(0,0)});
configure(game.spec,game.tick);
if(!quiet.matches)requestAnimationFrame(animate);
document.body.dataset.ready='yes';
