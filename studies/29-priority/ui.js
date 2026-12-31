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
 if($('backLab'))bind('backLab',lab);
 $('modal').scrollTop=0;
}
function hide(){$('modal').close()}

const key='dual-bay-priority-v1';
const pairPass=(k,i=0,j=4)=>ships.map(a=>a===i||a===j?k:0);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const signed=n=>n>0?'+'+n:String(n);
const timing=l=>l?'晚 '+l+' 分':'准时';
const label=i=>`${i+1} 号 · ${names[i]}`;
const labels=p=>ships.filter(i=>p.pass[i]).map(i=>(i+1)+' 号'+permits[p.pass[i]]).join('、')||'全员无证';
const objectives=[
 ['急药到港','两艘药船都准时，免单金额为零，垫款不超过 15 贝。',r=>r.med===2&&!r.waived&&r.loan<=15],
 ['药价微薄','维持 14 贝收费，让两艘药船都准时。',(r,p)=>p.fee===14&&r.med===2],
 ['逆流救援','至少一艘药船准时，全队总用时不超过 212 船分钟。',r=>r.med>=1&&r.total<=212],
 ['鲜鱼抢市','不用免单证，最长延误不超过 3 分钟。',(r,p)=>!p.pass.includes(2)&&r.worst<=3]
];
let s=manifest(),p=policy(),chosen=0,done=tides.map(()=>false),trial=false;
let current,bench=null,frameTime=0;
try{
 const g=JSON.parse(localStorage.getItem(key));
 if(g&&validSpec(g.s)&&validPolicy(g.p)&&valid(g.chosen,0,7)&&typeof g.trial==='boolean'&&
   (!g.trial||same(g.s,manifest(g.s.id)))&&Array.isArray(g.done)&&g.done.length===tides.length&&g.done.every(v=>typeof v==='boolean')){
   ({s,p,chosen,done,trial}=g);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({s,p,chosen,done,trial}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function compareAll(){
 if(!bench)bench={rule:outline(policies(s)),free:outline(dispatch(s))};
 return bench;
}
function bind(id,fn){$(id).onclick=fn}
function newSpec(spec,challenge=false){
 s=spec;chosen=0;trial=challenge;bench=null;apply(policy());
}
function apply(next){
 p=next;hide();refresh();
}
function setFee(price){
 p=policy(Math.min(16,Math.max(0,price)),p.pass);
 refresh();
}
function reason(i,r){
 const l=r.ledger[i],o=option(s,p,current.end,i,2);
 if(l.short)return `<b class="neg">差 ${o.gap} 贝。</b>若能垫付，穿湾省 ${l.minutes-o.minutes} 分钟，扣掉通行费仍划算 ${o.gain} 贝。`;
 if(l.route===2)return `穿湾应付 ${l.price} 贝。`+(l.advance?`港口先垫 ${l.advance} 贝，抵港后归还。`:l.waive?`免去 ${l.waive} 贝，无需归还。`:'船长可以自行支付。');
 return `单独改走穿湾，${o.gain<0?'总成本反而多 '+(-o.gain)+' 贝':'成本相同，船长留在原路'}。`+(o.can?'':'即使能借到钱也不会改道。');
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function draw(t=0){
 const a=$('art'),wide=innerWidth>620,w=wide?800:432;
 if(a.width!==w){a.width=w;a.height=wide?270:319}
 port(a,chosen,p.pass,t);
}
function animate(ms){
 if(reduced.matches)return;
 if(ms-frameTime>=50&&!document.hidden&&!$('modal').open){draw(ms/1000);frameTime=ms}
 requestAnimationFrame(animate);
}
function motion(){
 if(reduced.matches)draw();else requestAnimationFrame(animate);
}
reduced.onchange=motion;
window.addEventListener('resize',()=>draw());
function mount(){
 useCanvas($('seal'));oval(28,28,26,26,night);oval(28,28,24,24,honey);
 oval(28,28,20,20,'#bc5936');oval(28,28,17,17,'#ffebae');placeAt(28,28,()=>{ctx.scale(3,3);gem(0,0,scarlet)});
 $('pins').innerHTML=ships.map(i=>`<button id="ship${i}" class="pin" style="left:${(i%4+.5)*25}%;top:${i<4?57:90}%"></button>`).join('');
 for(const i of ships)bind('ship'+i,()=>{chosen=i;refresh()});
 $('reports').innerHTML=`<div class="spread"><h2 id="shipName"></h2>${link('inspect','单船验算')}</div>
 <div class="tiles" id="details"></div><p id="reason"></p>
 <div class="actions">${permits.map((v,i)=>button('pass'+i,v)).join('')}</div>`;
 permits.forEach((_,k)=>bind('pass'+k,()=>{
   const pass=p.pass.slice();pass[chosen]=k;
   if(countPass(pass)<=2)apply(policy(p.fee,pass));
 }));
 $('desk').innerHTML=`<div class="spread"><h2>穿湾费　<span id="price"></span></h2>${link('ledger','逐船账本')}</div>
 <div id="dial">${button('less','−')}<input id="fee" type="range" min="0" max="16" aria-label="穿湾费">${button('more','＋')}</div>
 <div class="spread"><span id="slots"></span>${link('fixed','同价对照')}</div>
 <div class="actions">${button('none','全员无证')}${button('loans','药船垫付')}${button('waivers','药船免单')}</div>
 <div id="target" hidden></div>`;
 bind('less',()=>setFee(p.fee-1));bind('more',()=>setFee(p.fee+1));
 $('fee').oninput=e=>setFee(+e.target.value);
 ['none','loans','waivers'].forEach((id,k)=>bind(id,()=>apply(policy(p.fee,pairPass(k)))));
}
function refresh(){
 current=run(s,p);
 const {stats:r}=current,n=countPass(p.pass),i=chosen,l=r.ledger[i],b=s.boats[i];
 $('clock').innerHTML=`<span>${tides[s.id]}${same(s,manifest(s.id))?'':' · 自定'}</span><span>通行证 <b>${n} / 2</b></span>`;
 $('metrics').innerHTML=`<span>总用时<b>${r.total} 船分钟</b></span><span>全队准时<b>${r.on} / 8</b></span>
   <span>药船准时<b class="${r.med===2?'good':'bad'}">${r.med} / 2</b></span><span>最长延误<b>${r.worst} 分</b></span>`;
 for(const a of ships){
   const {late}=r.ledger[a],el=$('ship'+a);
   el.innerHTML=`${a+1} ${names[a]}<small class="${late?'late':''}">${timing(late)}</small>`;
   el.title=`${cargo[a%4]} · ${permits[p.pass[a]]} · ${routes[r.ledger[a].route]}`;
   el.setAttribute('aria-pressed',a===i);el.setAttribute('aria-label',el.title+' '+label(a)+' '+timing(late));
 }
 $('shipName').innerHTML=`${label(i)} <span class="tag">${cargo[i%4]}</span>`;
 $('details').innerHTML=`<div>随身现金<b>${b.cash} 贝</b></div><div>每分钟价值<b>${b.value} 贝</b></div><div>${routes[l.route]}用时 / 时限<b>${l.minutes} / ${b.due} 分</b></div>`;
 const full=n===2&&!p.pass[i];
 $('reason').innerHTML=reason(i,r)+(full?' <small>两证已发，先收回一张。</small>':'');
 permits.forEach((_,k)=>{
   const el=$('pass'+k);
   el.disabled=!!(full&&k);el.classList.toggle('chosen',p.pass[i]===k);el.setAttribute('aria-pressed',p.pass[i]===k);
 });
 $('fee').value=p.fee;$('price').textContent=p.fee+' 贝';
 $('less').disabled=!p.fee;$('more').disabled=p.fee===16;
 $('slots').innerHTML=`<b>${labels(p)}</b> <small class="hint">垫 ${r.loan} · 免 ${r.waived} 贝</small>`;
 $('target').hidden=!trial;
 if(trial){
   const [title,goal,check]=objectives[s.id],ok=check(r,p);
   if(ok)done[s.id]=true;
   $('target').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${title}</b>　${goal} ${link('exitTrial','退出挑战')}`;
   bind('exitTrial',()=>{trial=false;refresh()});
 }
 draw(frameTime/1000);save();
}

function inspectShip(){
 const i=chosen,b=s.boats[i],l=current.stats.ledger[i];
 show(label(i)+' · '+cargo[i%4],`<p>其他七艘维持最终航线。让${names[i]}独自换路，再算一次两道海峡的拥堵。</p>`+
 table('航线 分钟 应付 总成本 可行性',routes.map((v,j)=>{
   const o=option(s,p,current.end,i,j);
   return [v,o.minutes,o.price,privateCost(s,p,i,j,o.minutes),!o.can?'差 '+o.gap+' 贝':o.gap?'垫 '+o.gap+' 贝':j===l.route?'已选':'可走'];
 }),l.route)+`<p class="inset">${reason(i,current.stats)}</p>
 <p>船长用 ${b.value} 贝折算一分钟。当前成本为 ${l.minutes} × ${b.value} ＋ ${l.price} ＝ ${l.cost} 贝。现金 ${b.cash} 贝只用于付通行费。垫付要还，仍按原价算。</p>
 <p class="hint">时限 ${b.due} 分钟由港口考核。船长只在能严格降低成本时改道。表中缺钱的备选路线也列出了假设可走时的成本。</p>`);
}
function ledger(){
 const r=current.stats,base=run(s,policy(p.fee)).stats;
 show('逐船账本 · '+p.fee+' 贝',`<div class="inset">${labels(p)}。实收 ${r.paid} 贝，含到港归还的 ${r.loan} 贝。按标价免去 ${r.waived} 贝。${r.blocked} 艘想穿湾却付不起。</div>`+
 table('货船 路线 用时/限 变化 迟到 应付 垫/免',r.ledger.map((l,i)=>{
   const diff=l.minutes-base.ledger[i].minutes;
   return [link('select'+i,(i+1)+' '+cargo[i%4]),routes[l.route],l.minutes+'/'+s.boats[i].due,
     `<b class="${diff>0?'neg':diff<0?'pos':''}">${signed(diff)}</b>`,l.late||'—',l.price,l.advance+'/'+l.waive];
 }),chosen)+`<p class="hint">变化为相对同价、全员无证时的用时增减，单位为分钟。点货船可回港选中。免去的标价与港口实际少收的钱可能不同。</p>
 <div class="actions">${button('toFixed','同价对照')}${button('toLog','看改道过程')}</div>`);
 for(const i of ships)bind('select'+i,()=>{chosen=i;hide();refresh()});
 bind('toFixed',fixed);bind('toLog',()=>logBook(0));
}
function fixedRows(){
 return [p,policy(p.fee),policy(p.fee,pairPass(1,0,0)),policy(p.fee,pairPass(1)),policy(p.fee,pairPass(2))].map(v=>run(s,v));
}
const fixedTitles=['当前方案','全员无证','仅 1 号垫付','药船垫付','药船免单'];
function fixed(){
 const rows=fixedRows();
 show('同价对照 · 每艘 '+p.fee+' 贝',`<p>固定穿湾费与出发位置，只换两张证。点方案直接采用。</p>`+
 table('方案 总用时 准时 药船 最迟 垫/免',rows.map(({stats:r},i)=>[
   i?link('alt'+i,fixedTitles[i]):fixedTitles[i],r.total,r.on,r.med,r.worst,r.loan+'/'+r.waived]),0)+
 `<h3>谁晚到，晚了几分钟？</h3>`+
 table('船名 当前 无证 只垫1 垫两药 免两药',ships.map(i=>[(i+1)+' '+names[i],...rows.map(({stats:r})=>{
   const l=r.ledger[i].late;
   return l?`<b class="neg">${l}</b>`:'—';
 })]),chosen)+`<p class="hint">横线代表准时。总用时按船分钟合计，最迟为单船最长延误。垫付与免单均按实际穿湾结算。</p>`);
 for(let j=1;j<rows.length;j++)bind('alt'+j,()=>apply(rows[j].p));
}
function paintChart(state){
 const w=720,h=242,nodes=chartPoints(w,h);
 if(!charts.has(w))charts.set(w,seaChart(w,h));
 useCanvas($('map'));ctx.drawImage(charts.get(w),0,0);
 for(const j of range(5))waterway(nodes,j,j===4,false,.7);
 function tag(x,y,str,c=milk){
   ctx.font='bold 23px system-ui';ctx.textAlign='center';
   const width=Math.ceil(ctx.measureText(str).width)+20;
   rect(x-width/2,y-18,width,35,'#0d203CE8');ctx.fillStyle=c;ctx.fillText(str,x,y+8);
 }
 tag(62,124,'西港');tag(658,124,'东港');
 tag(208,57,`西峡 ${2*state.x} 分`,aqua);tag(512,57,'18 分');
 tag(208,184,'18 分');tag(512,184,`东峡 ${2*state.y} 分`,aqua);
 tag(360,119,`↓ ${s.h} 分`,honey);
}
function logBook(k){
 const state=current.trace[k],m=state.move,n=current.trace.length-1;
 const detail=m?`${label(m.ship)} 从${routes[m.from]}改走${routes[m.to]}，自己省 ${m.gain} 贝，全队用时变化 ${signed(m.change)} 船分钟。`:'出发前，前四艘走北湾，后四艘走南湾。';
 show('航志 · 第 '+k+' / '+n+' 步',`<canvas width="720" height="242" id="map" aria-label="北湾和南湾之间有单向捷径"></canvas>
 <p class="inset">${detail}${k===n?' 已稳定，无船能独自改道获益。':''}</p>
 <div class="spread">${button('prev','上一步')}<b>${state.total} 船分钟</b>${button('next','下一步')}</div>`+
 table('路线 船号 当前用时',routes.map((v,j)=>[v,ships.filter(i=>state.plan[i]===j).map(i=>i+1).join('、')||'空',state.times[j]+' 分']))+
 `<p>西峡 ${state.x} 艘，东峡 ${state.y} 艘，各按每艘 2 分钟计。穿湾要经西峡、捷径和东峡。仅在穿湾收取 ${p.fee} 贝。</p>
 <p class="hint">每一步是出航前的一次改计划。表中是当前流量下的用时，新船加入后需重算。${link('explain','查看规则')}</p>`);
 paintChart(state);$('prev').disabled=!k;$('next').disabled=k===n;
 bind('prev',()=>logBook(k-1));bind('next',()=>logBook(k+1));bind('explain',guide);
}
function lab(){
 const {rule,free}=compareAll();
 show('换一个目标，通行证给谁？',`<p>在这张航单上，比较 17 档收费 × 129 种发证方式。点目标采用对应方案。</p>`+
 table('目标 费与证 总用时 准时 药船 最迟',rule.best.map((r,i)=>[
   link('goal'+i,goals[i]),`${r.p.fee} 贝<br><small class="tiny">${labels(r.p).replace('、','<br>')}</small>`,r.total,r.on,r.med,r.worst
 ]))+
 `<p class="hint">每个目标只列一种最优方案。总用时按船分钟合计，准时和药船均为准时船数，最迟为最长延误分钟数。${link('ties','同分规则')}</p>
 <h3>要求药船准时，会失去什么？</h3>
 <p>左数为调价发证的极限，右数为直接指定航线的极限。各列独立取最优，可能来自不同方案。</p>`+
 table('药船准时 最少用时 最多准时 最长延误下限',range(3).map(k=>{
   const a=rule.levels[k],b=free.levels[k];
   return [link('limit'+k,k?'至少 '+k+' 艘':'不限'),...['total','on','worst'].map(v=>[a,b].map(z=>z?z[v]:'—').join(' / '))];
 }))+`<p class="hint">横线代表无解。点第一列，查看最多能让哪些船准时。直接指定仅比较 6,561 种分配，不要求船长愿意遵守。</p>`);
 goals.forEach((g,j)=>bind('goal'+j,()=>apply(rule.best[j].p)));
 for(let k=0;k<=2;k++)bind('limit'+k,()=>witness(k));
 bind('ties',()=>show('同分规则',`<p>从左到右依次比较，准时船数越多越好，用时和延误越少越好。</p>
 <p>全队最快　总用时 → 药船准时 → 全队准时 → 最长延误 → 累计延误。</p>
 <p>药船优先　药船准时 → 总用时 → 全队准时 → 最长延误 → 累计延误。</p>
 <p>准时最多　全队准时 → 药船准时 → 总用时 → 最长延误 → 累计延误。</p>
 <p>压低最长延误　最长延误 → 累计延误 → 药船准时 → 全队准时 → 总用时。</p>
 <p>仍相同则依次选发证少、免单少、垫款少、费率低的方案，最后取枚举中先遇到的。</p>${button('backLab','回到对照')}`));
}

function witnesses(k){
 const ok=r=>r.med>=k;
 const a=policies(s).filter(ok),b=dispatch(s).filter(ok);
 const best=a.length?pickBest(a,2):null;
 const rule=best?run(s,best.p):null;
 const free=b.length?pickBest(b,2):null;
 return {rule,free};
}
function incentive(pricing,state){
 const denied=ships.filter(i=>!allowed(s,pricing,i,state.plan[i]));
 if(denied.length)return `<p>若按左列规则收费，右列的 ${denied.map(i=>i+1).join('、')} 号船付不起穿湾费。</p>`;
 const m=nextMove(s,pricing,state);
 if(!m)return '<p>按左列规则收费时，右列也没有船愿意单独改道。起始分配会影响最终结果。</p>';
 const late=ships.filter(i=>state.times[state.plan[i]]<=s.boats[i].due&&m.next.times[m.next.plan[i]]>s.boats[i].due);
 return `<p>若按左列规则收费，允许右列船长改道，${label(m.ship)} 会先改走${routes[m.to]}，自己省 ${m.gain} 贝。${late.length?'原本准时的 '+late.map(i=>i+1).join('、')+' 号船随即晚到。':''}</p>`;
}
function witness(k){
 const {rule,free}=witnesses(k);
 const head=rule?`调价发证可达 ${rule.stats.on} 艘准时，收费 ${rule.p.fee} 贝，${labels(rule.p)}。`:'没有符合要求的收费发证方案。';
 const line=free?`直接指定航线可达 ${free.on} 艘准时。`:'即使直接指定航线，也达不到这个要求。';
 const plan=free&&flow(s,free.plan);
 const arrival=(st,i)=>{
   if(!st)return '—';
   const j=st.plan[i],m=st.times[j];
   return `<b class="${m<=s.boats[i].due?'pos':'neg'}">${routes[j]} ${m} 分</b>`;
 };
 show('药船准时至少 '+k+' 艘',`<p class="inset">${head}${line}</p>`+
 (free?table('船名 时限 调价发证 直接指定',ships.map(i=>[names[i],s.boats[i].due,arrival(rule?.end,i),arrival(plan,i)]))+
 `<p>总用时分别为 ${rule?rule.stats.total:'—'} / ${free.total} 船分钟。绿色表示准时，红色表示晚到。同分方案可能换人。</p>${rule?incentive(rule.p,plan):''}`:'')+
 `<div class="actions">${button('backLab','回到对照')}${rule?button('useRule','采用收费方案'):''}</div>`);
 if(rule)bind('useRule',()=>apply(rule.p));
}

function settings(challenges){
 const hints=['药船赶早市，船长身上只有两三枚贝。','药船每分钟只值 1 贝，交付时限不变。','捷径逆流，航程从 1 分钟延长到 3 分钟。','鲜鱼的交货时限提前，鱼船手头也紧了。'];
 show(challenges?'港务挑战 · '+done.filter(Boolean).length+' / 4':'换一张航单',
 `<p>选择后恢复该航单的初始数据，收费 14 贝，收回两证。${challenges?'达标会自动点亮。':'自定货单会被替换。'}</p>`+
 tides.map((t,i)=>`<div class="inset"><div class="spread"><b>${challenges?(done[i]?'✓ ':'')+objectives[i][0]:t}</b>${button('start'+i,challenges?'挑战':'启用')}</div>
 <p>${challenges?objectives[i][1]:hints[i]}</p></div>`).join(''));
 tides.forEach((_,i)=>bind('start'+i,()=>newSpec(manifest(i),challenges)));
}
function editor(){
 const b=s.boats[chosen],rows=[['cash','现金',0,16,b.cash,'贝'],['value','每分钟价值',1,4,b.value,'贝'],['due','时限',16,36,b.due,'分'],['h','捷径用时',0,5,s.h,'分']];
 show(label(chosen)+' · 改货单',`<p>前三项只改这艘船，捷径用时影响全队。应用后保留收费和通行证，退出挑战。</p>`+
 rows.map(([id,title,min,max,v,unit])=>`<label><span>${title}</span><input type="range" id="${id}" min="${min}" max="${max}" value="${v}"><em><b id="${id}Out">${v}</b> ${unit}</em></label>`).join('')+
 `<p class="hint">试试只把时限提前。查看准时船数和改道记录，哪些会变？</p>
 <div class="actions">${primary('update','应用修改')}${button('restore','恢复整张航单')}</div>`);
 for(const [id] of rows)$(id).oninput=e=>$(id+'Out').textContent=e.target.value;
 bind('restore',()=>newSpec(manifest(s.id)));
 bind('update',()=>{
   s.boats[chosen]={cash:+$('cash').value,value:+$('value').value,due:+$('due').value};
   s.h=+$('h').value;bench=null;trial=false;apply(p);
 });
}
function guide(){
 show('玩法 · 谁先过湾？',`<h3>先点一艘船，给它发证</h3>
 <p>每艘船上方的货物分别是急药、木材、鲜鱼或邮件。点 1 号，选「垫付」，看 5 号会晚多久。再替 5 号垫付，看看哪几艘开始晚到。</p>
 <p>最多同时发两张证。垫付补齐现金缺口，到港要还。免单免去整笔通行费。选「无证」收回单张证。右侧或下方的三个快捷方案会直接替换全部证件。船长不穿湾就不结算。</p>
 <h3>船长看成本，港口看时限</h3>
 <p>船长比较用时乘每分钟价值，再加应付通行费。现金不够且无证就不能穿湾。港口另外统计是否按时交货，恰好赶上也算准时。总用时为八艘船各自航行分钟数的和。</p>
 <p>每次改规则都从北湾四艘、南湾四艘重新出发。每次只让省钱最多的一艘改计划，同分选小船号，再依北湾、南湾、穿湾排序。无人能独自省钱时停下。点「航志」逐步查看两道海峡的拥堵。</p>
 <p>点「对照」比较目标，或用「改货单」试新条件。进度只保存在本机，浏览器禁用保存时仅本页可用。导出的数据可用于复核。</p>
 <div class="actions">${button('howLog','看航线')}${button('howFixed','对比两种证')}</div>`);
 bind('howLog',()=>logBook(0));bind('howFixed',fixed);
}
function download(blob,file){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function exportData(){
 const data={version:1,manifest:s,names,cargo:ships.map(i=>cargo[i%4]),routes,permits,
   units:{time:'分钟',money:'贝',total:'船分钟',phi:'1/12 分钟',ship:'数组下标从 0 开始'},
   current,fixed:fixedRows().map(({p,stats},i)=>({title:fixedTitles[i],p,stats})),limits:compareAll()};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'priority.json');
}
function poster(){
 const card=surface(1080,1100),art=surface(800,270),deep='#102d43',gold='#ffda7e';
 port(art,-1,p.pass,0);useCanvas(card);
 function write(x,y,str,size,color=deep,align='left'){
   ctx.textAlign=align;ctx.fillStyle=color;ctx.font='bold '+size+'px system-ui';ctx.fillText(str,x,y);
 }
 rect(0,0,1080,1100,deep);rect(24,24,1032,1052,gold);rect(28,28,1024,1044,'#fff0c9');
 write(64,105,'双湾通行证',56);write(1010,98,tides[s.id]+(same(s,manifest(s.id))?'':' · 自定')+'　穿湾费 '+p.fee+' 贝',30,deep,'right');
 ctx.imageSmoothingEnabled=false;ctx.drawImage(art,40,142,1000,338);
 write(68,540,'同价对照',35);write(1009,539,'当前方案　'+labels(p),27,'#9b3526','right');
 const columns=[82,385,548,690,830,963];
 function row(y,fields,c){
   fields.forEach((v,j)=>write(columns[j],y,v,28,c,j?'center':'left'));
 }
 rect(54,570,972,63,deep);
 row(612,['方案','总用时','准时','药船准时','最长延误','垫 / 免'],milk);
 fixedRows().forEach(({stats:r},i)=>{
   if(i%2===0)rect(54,634+64*i,972,62,i?'#f6dcaa':'#a6e3cb');
   row(677+i*64,[fixedTitles[i],r.total,r.on+'/8',r.med+'/2',r.worst+' 分',r.loan+'/'+r.waived],i?deep:'#095047');
 });
 write(69,1006,'总用时按船分钟合计。垫款到港归还，免单按实际穿湾的标价计算。',25);
 write(69,1047,'INSTANT CREATIVE LAB     /     29     ·     双湾实验',21,'#795247');
 card.toBlob(blob=>download(blob,'priority.png'));
}
mount();
for(const [id,fn] of Object.entries({close:hide,inspect:inspectShip,ledger,fixed,lab,help:guide,
   history:()=>logBook(0),exam:()=>settings(true),settings:()=>settings(false),edit:editor,json:exportData,poster}))bind(id,fn);
refresh();motion();document.body.dataset.ready='yes';
