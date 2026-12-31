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

const key='instant-lab:forecast:v1';
const fresh=(seed=31,rate=75)=>({seed,rate,log:[],revealed:false,mode:1,target:6});
function restore(){
 try{
   const {seed,rate,log,revealed,mode,target}=JSON.parse(localStorage.getItem(key));
   const deck=schedule(seed,rate);
   if(!Array.isArray(log)||typeof revealed!=='boolean'||log.length<Number(revealed)||
     log.length>=tides+Number(revealed)||!valid(mode,0,2)||!valid(target,0,fleet))throw Error();
   if(log.some((a,i)=>a.target!==targetFor(deck[i].spec,a.mode,a.target)))throw Error();
   return {seed,rate,log:log.map(a=>({mode:a.mode,target:a.target})),revealed,mode,target};
 }catch{return fresh()}
}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify(game));
   $('save').textContent='已自动保存';
 }catch{$('save').textContent='仅本页有效'}
}
const side=i=>['西闸','东闸'][i];
const route=e=>`西 ${fleet-e} 艘 · 东 ${e} 艘`;
const minute=n=>Number(n.toFixed(2)).toString();
const pct=x=>x>0&&x<.001?'<0.1%':x<1&&x>.999?'>99.9%':(x*100).toFixed(1)+'%';
const signed=n=>(n>0?'+':n<0?'−':'')+minute(Math.abs(n));
const delta=n=>`<b class="${n>0?'pos':n<0?'neg':''}">${signed(n)}</b>`;
const quicker=a=>a.fast===null?'两闸一样快':`${side(a.fast)}快 ${Math.abs(a.times[1]-a.times[0])} 分钟`;
const perShip=n=>n===0?'用时不变':(n>0?'节省':'多花')+' '+Math.abs(n)+' 分钟';
const tally=n=>n===0?'用时不变':(n>0?'节省 ':'多用 ')+Math.abs(n)+' 船分钟';
const decision=(spec,target)=>target===spec.east?'无人改道':`请 ${Math.abs(target-spec.east)} 艘转往${side(Number(target>spec.east))}`;
const selected=()=>targetFor(spec,game.mode,game.target);
const changed=(a,b)=>ships.filter(i=>a[i]!==b[i]);
let game=restore(),deck,log,k,spec,closed,done,frame,loopFrame;
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
function draw(now){
 const c=$('art'),w=innerWidth<=620?450:720;
 if(c.width!==w)c.width=w;
 const t=quiet.matches?1.2:now/1000;
 paint(c,frame.plan,spec.plan,t,quiet.matches?1:Math.min(1,(now-frame.start)/1150),frame.lit);
 if(loopFrame&&$('modal').open&&$('loopMap')){
   const l=loopFrame,p=quiet.matches?1:Math.min(1,(now-l.start)/900);
   paint($('loopMap'),l.plan,l.prev,t,p,l.lit);
 }
}
let lastFrame=0;
function animate(now){
 if(quiet.matches)return;
 if(now-lastFrame>40){draw(now);lastFrame=now}
 requestAnimationFrame(animate);
}
function scene(original,move=false){
 const view=original?passage(spec,spec.east):closed.after;
 const plan=original?spec.plan:closed.actual;
 frame={plan,lit:changed(plan,spec.plan),start:move?performance.now():-2000};
 const lane=i=>`<span><b><em></em>${side(i)}</b>　${view.n[i]} 艘 · ${view.times[i]} 分</span>`;
 $('lanes').innerHTML=lane(0)+`<small>${original?'原计划':'实际'}</small>`+lane(1);
 if($('replay'))$('replay').textContent=original?'重放改道':'看原计划';
 $('art').setAttribute('aria-label',`${original?'原计划':'实际'}，${route(view.east)}。${frame.lit.length} 艘改道，金光标记。`);
 draw(performance.now());
}
function render(move=false){
 hide();
 deck=schedule(game.seed,game.rate);
 log=game.log.map((a,i)=>settle(deck[i],a.mode,a.target));
 k=log.length-Number(game.revealed);
 spec=deck[k].spec;closed=game.revealed?log[k]:null;done=log.length===tides;
 const total=totals(log);
 $('clock').innerHTML=`<span>第 <b>${k+1} / ${tides}</b> 潮</span><span>${total.gain<0?'累计多用':'累计节省'} <b>${Math.abs(total.gain)}</b> 船分钟</span>`;
 $('settings').textContent=`航表 ${game.seed} · 采纳 ${game.rate}%　⚙`;
 $('auto').disabled=done;
 $('poster').disabled=!log.length;
 const a=passage(spec,spec.east);
 $('reports').innerHTML=`<div class="spread"><h2>按原计划，${quicker(a)}</h2>${link('test','试排船数')}</div>`+
   table('航道 首船 每增一艘 原计划'+(closed?' 实际':''),[0,1].map(i=>[
     side(i),spec.base[i]+' 分','+'+spec.gap[i]+' 分',`${a.n[i]} 艘 · ${a.times[i]} 分`,
     ...(closed?[`${closed.after.n[i]} 艘 · ${closed.after.times[i]} 分`]:[])
   ]))+(closed?
    `<div class="spread"><span class="hint">${a.total} → ${closed.after.total} 船分钟${closed.after.n.includes(0)?' · 空闸按首船':''}</span>${link('replay','看原计划')}</div>`:
    `<p class="hint">同闸的船等齐后一起走。原计划合计 <b>${a.total}</b> 船分钟，试着让全队少花时间。</p>`);
 $('test').onclick=()=>experiment();
 if(closed){
   $('replay').onclick=()=>scene(frame.plan!==spec.plan,true);
   aftermath();
 }else desk();
 scene(!closed,move);
 save();
}
function desk(){
 $('desk').innerHTML=`<div class="spread"><h2>这次怎么报？</h2>${link('advise','算一算风险')}</div>
 <div id="routes" role="group" aria-label="发布方式">${modes.map((s,i)=>`<button id="m${i}" aria-pressed="${game.mode===i}">${s}</button>`).join('')}</div>
 ${game.mode===2?`<div><label for="target" id="want"></label><input type="range" min="0" max="12" value="${game.target}" id="target"></div>`:''}
 <div class="explain" id="notice"></div>
 <div class="actions">${primary('send',['按原计划出航','发布预报并出航','发送建议并出航'][game.mode])}</div>`;
 function notice(){
   const target=selected(),n=Math.abs(target-spec.east);
   if($('want'))$('want').textContent='若全采纳　'+route(target);
   $('notice').innerHTML=game.mode===0?'全队照原计划走，本潮节省 0 船分钟。':
     n?`<b>${game.mode===1?'全港广播':'按船号通知'}，${decision(spec,target)}。</b>船长同时决定，每位独立采纳的概率是 ${spec.rate}%。`:
       (game.mode===1?'两闸一样快，广播不建议改道。':'分配与原计划相同，本潮不发建议。');
 }
 modes.forEach((_,i)=>$('m'+i).onclick=()=>{game.mode=i;desk();$('m'+i).focus();save()});
 if($('target'))$('target').oninput=e=>{game.target=+e.target.value;notice();save()};
 $('send').onclick=()=>commit(game.mode,selected());
 $('advise').onclick=advice;
 notice();
}
function commit(mode,target){
 game.log.push({mode,target});
 game.revealed=true;render(true);
}
function aftermath(){
 const r=closed,saved=totals(log).gain;
 const to=Number(r.after.east>spec.east);
 const impact=r.moved?`原在${side(to)}的 ${r.before.n[to]} 艘各多花 ${r.after.times[to]-r.before.times[to]} 分钟。`:'';
 const effect=r.moved?`${r.moved} 艘改道，每艘${perShip(r.personal)}。`:
   r.invited.length?'没有船采纳改道建议。':'没有船改道。';
 $('desk').innerHTML=`<div class="spread"><h2>${done?'六潮':'本潮'}${(done?saved:r.gain)<0?'多用':'节省'} <strong class="${(done?saved:r.gain)<0?'neg':'pos'}">${Math.abs(done?saved:r.gain)}</strong> 船分钟</h2><span class="tag">${modes[r.mode]}</span></div>
 <p><b>${r.reverse?'快慢反转，':''}${quicker(r.after)}。</b>${effect}${done?'本潮'+tally(r.gain)+'。':impact}</p>
 <div class="spread">${link('crew','逐船明细')}${link('loop','连续重报')}${link('compare','同潮对照')}</div>
 <div class="actions">${primary('next',done?'查看六潮结算':'下一潮　→')}${button('records',done?'换张航表':'累计对照')}</div>`;
 $('crew').onclick=()=>details(k);
 $('loop').onclick=()=>loop(k);
 $('compare').onclick=()=>compare(k);
 $('next').onclick=()=>{
   if(done)return ledger();
   game.revealed=false;game.target=6;render();
 };
 $('records').onclick=done?settings:ledger;
}


function advice(){
 const f=forecast(spec,selected()),b=best(spec);
 show('发布之前 · 风险试算',`<p>${modes[game.mode]}，${decision(spec,f.target)}。每艘独立采纳的概率为 ${spec.rate}%。</p>
 <div class="numbers"><div>平均节省${delta(f.gain)}</div><div>全队变慢<b>${pct(f.risk)}</b></div><div>快慢反转<b>${pct(f.reverse)}</b></div></div>
 <p class="hint">平均节省以船分钟计。快慢反转指较快的一侧换了，平手不算。</p>`+
 table('改道 概率 西闸 东闸 全队节省',f.rows.filter(r=>r.w).map(r=>[
   r.k+' 艘',pct(r.w/weight),...r.times.map(t=>t+' 分'),delta(r.gain)]))+
 `<div class="inset"><b>按期望分流</b>　${decision(spec,b.target)}，平均节省 ${delta(b.gain)} 船分钟。若人人采纳，${route(b.target)}。</div>
 <p class="hint">逐一比较 13 种目标，只用概率和原计划。结果相同时优先少发建议，再选东闸船数少的方案。实际采纳人数要等出航才知道。</p>
 <div class="actions">${primary('adopt','填入分流方案')}${button('vary','改变采纳率')}</div>`);
 $('adopt').onclick=()=>{game.mode=2;game.target=b.target;hide();desk();save()};
 $('vary').onclick=sensitivity;
}
function sensitivity(){
 show('多少人听预报才合适？',`<p>固定第 ${k+1} 潮的海况与原计划，只改变每位船长采纳建议的概率。表内两种策略都按概率求平均。</p>`+
 table('采纳率 公开节省 变慢概率 反转概率 分流节省',rates.map(rate=>{
   const s={...spec,rate},f=forecast(s,broadcast(s)),b=best(s);
   return [rate+'%',delta(f.gain),pct(f.risk),pct(f.reverse),delta(b.gain)];
 }),rates.indexOf(spec.rate))+
 `<p class="hint">高亮为当前设置。两个概率均指公开预报，节省列单位为船分钟。每一行都重新计算期望最高的分流目标。</p>
 <div class="actions">${button('backTest','试排船数')}${closed?'':button('backAdvice','当前建议')}</div>`);
 $('backTest').onclick=()=>experiment();
 if(!closed)$('backAdvice').onclick=advice;
}
function chart(east){
 const scenarios=counts.map(e=>passage(spec,e));
 const max=Math.ceil(Math.max(...scenarios.flatMap(s=>s.times))/10)*10;
 const x=e=>44+e*46,y=t=>196-176*t/max;
 const label=(u,v,s)=>`<text x="${u}" y="${v}" fill="${ink}" text-anchor="middle" font-size="18">${s}</text>`;
 let svg='';
 for(let i=0;i<=max;i+=10)svg+=`<path d="M44 ${y(i)}H596" stroke="#d7b889"/>`+label(21,y(i)+6,i);
 for(const e of counts)svg+=label(x(e),219,e);
 svg+=`<path d="M${x(spec.east)} 12V196" stroke="#af7d4a" stroke-width="3" stroke-dasharray="5 6"/>
 <path d="M${x(east)} 12V196" stroke="#452642" stroke-width="3"/>`;
 ['#047267','#c54621'].forEach((color,i)=>{
   const points=scenarios.map(s=>x(s.east)+','+y(s.times[i])).join(' ');
   svg+=`<polyline points="${points}" stroke="${color}" stroke-width="4" fill="none"/>`;
   for(const s of scenarios)svg+=`<circle cx="${x(s.east)}" cy="${y(s.times[i])}" r="${s.east===east?8:4}" fill="${color}" stroke="#fff2ca" stroke-width="1.5"/>`;
 });
 $('chart').innerHTML=svg;
}
function experiment(){
 const opt=optimum(spec);
 show('试排船数 · 第 '+(k+1)+' 潮',`<p>假设能直接安排船数，拖动滑块，看两闸用时怎样变化。试排不影响本局。</p>
 <div id="numbers" class="numbers" aria-live="polite"></div>
 <p class="hint">纵轴为分钟，横轴为东闸船数。竖虚线标原计划，竖实线标试排。</p>
 <svg viewBox="0 0 620 232" id="chart" role="img" aria-label="青色为西闸用时，橙色为东闸用时"></svg>
 <label for="trial" id="sim"></label><input id="trial" type="range" min="0" max="12">
 <div class="lineup">${button('original','原计划')}${button('limit','全队最快')}${button('everyone','全听广播')}${closed?button('observed','本潮实际'):''}</div>
 <div class="inset" id="reading"></div>
 <div class="actions">${button('vary','改变采纳率')}${closed?primary('cycle','连续重报'):primary('risk','算发布风险')}</div>`);
 function update(east){
   $('trial').value=east;
   const r=change(spec,east),a=r.after;
   $('sim').textContent='试排　'+route(east);
   $('numbers').innerHTML=`<div>西闸<b>${a.times[0]} 分</b></div><div>东闸<b>${a.times[1]} 分</b></div><div>节省船分钟<b>${delta(r.gain)}</b></div>`;
   $('reading').innerHTML=`<b>${quicker(a)}${r.reverse?'，快慢反转':''}。</b>全队共 ${a.total} 船分钟，${tally(r.gain)}。`+
     (r.moved?`${r.moved} 艘改道，每艘${perShip(r.personal)}。`:'')+(a.n.includes(0)?'空闸显示首船用时。':'');
   chart(east);
 }
 $('trial').oninput=e=>update(+e.target.value);
 $('original').onclick=()=>update(spec.east);
 $('limit').onclick=()=>update(opt.target);
 $('everyone').onclick=()=>update(broadcast(spec));
 $('vary').onclick=sensitivity;
 if(closed){
   $('observed').onclick=()=>update(closed.after.east);
   $('cycle').onclick=()=>loop(k);
 }else $('risk').onclick=advice;
 update(closed?closed.after.east:spec.east);
}
function loop(index){
 const d=deck[index],{steps,start,period}=repeat(d);
 let tick=0,j=0;
 show('连续重报 · 第 '+(index+1)+' 潮',`<p>回到原计划，船还没有出发。每报一次，愿意听广播的船都改选当下较快的闸，平手停留。听众始终是同一批。</p>
 <canvas width="720" height="${H}" id="loopMap" aria-label="广播前后船位，金色标出本次改道的船"></canvas>
 <div id="transmission" class="inset" aria-live="polite"></div>
 <div class="actions">${primary('broadcast','再报一次')}${button('rewind','回到原计划')}</div>
 <div id="trace"></div><p class="hint">表中仅保留首次出现的船位。空闸按首船计时。这是独立推演，不计入成绩。</p>`);
 function update(prev){
   const s=steps[j],lit=changed(prev,s.plan),cycle=tick>=steps.length;
   loopFrame={plan:s.plan,prev,start:performance.now(),lit};
   draw(performance.now());
   $('trace').innerHTML=table('重报后 西闸 东闸 船分钟',steps.slice(0,tick+1).map((a,i)=>[
     i?'第 '+i+' 次':'原计划',...[0,1].map(x=>`${a.n[x]} 艘 / ${a.times[x]} 分`),a.total]),j);
   const result=cycle?(period===1?'船位稳定。':`回到第 ${j} 次的船位，之后每 ${period} 次重复。`):'';
   $('transmission').innerHTML=`<b>${tick?'第 '+tick+' 次 · '+lit.length+' 艘改道':'原计划'}　${quicker(s)}。</b>${result}`;
   $('broadcast').disabled=cycle&&period===1;
 }
 $('broadcast').onclick=()=>{
   const prev=steps[j].plan;
   j=j+1===steps.length?start:j+1;tick++;
   update(prev);
 };
 $('rewind').onclick=()=>{j=tick=0;update(steps[0].plan)};
 update(steps[0].plan);
}


function details(i){
 const s=deck[i].spec,r=log[i];
 show('逐船明细 · 第 '+(i+1)+' 潮',
   `<p>${modes[r.mode]}，${r.invited.length} 艘受邀，${r.moved} 艘改道。共 ${count(r.saved,x=>x<0)} 艘船多花了时间。每行按分钟计。</p>`+
   table('船号 建议 原计划 实际 节省',ships.map(j=>[
     String(j+1).padStart(2,'0'),r.invited.includes(j)?(s.plan[j]===r.actual[j]?'未采纳':'采纳'):'—',
     side(s.plan[j])+' '+r.before.times[s.plan[j]],side(r.actual[j])+' '+r.after.times[r.actual[j]],delta(r.saved[j])
   ]))+`<b>合计节省 ${delta(sum(r.saved))} 船分钟</b>
   <div class="actions">${button('compareOne','同潮对照')}${button('loopOne','连续重报')}${button('all','航志')}</div>`);
 $('compareOne').onclick=()=>compare(i);
 $('loopOne').onclick=()=>loop(i);
 $('all').onclick=ledger;
}
const benchmark='前三种规则沿用同一批船、海况和采纳意愿。统一调度可以强制改道，给出全队节省时间的上限。';
function controls(){
 return rules.map((_,j)=>totals(log.map((_,i)=>automatic(deck[i],j))));
}
function compare(i){
 const results=[log[i],...rules.map((_,j)=>automatic(deck[i],j))];
 show('同潮对照 · 第 '+(i+1)+' 潮',
   `<p>按原计划，${quicker(log[i].before)}。这一潮如果换个做法，会怎样？</p>`+
   table('策略 邀请 改道 西闸 东闸 节省',results.map((r,j)=>[
    j?rules[j-1]:'你的选择',r.compulsory?'强制':r.invited.length,r.moved,...r.after.times.map(x=>x+' 分'),delta(r.gain)
   ]),0)+`<p class="hint">${benchmark} 节省列单位为船分钟。空闸显示首船用时。</p>
   <div class="actions">${button('one','逐船明细')}${button('loopOne','连续重报')}${button('all','累计对照')}</div>`);
 $('one').onclick=()=>details(i);
 $('loopOne').onclick=()=>loop(i);
 $('all').onclick=ledger;
}
function ledger(){
 if(!log.length)return show('航志','<p>还没出航。每潮结束后，这里会记下每艘船的用时，还能换一种发布方式重算。</p>');
 const a=totals(log),comp=controls();
 show(done?'六潮结算 · 航志':'航志 · 累计对照',
   `<p>航表 ${game.seed}，采纳率 ${game.rate}%。你让 ${a.moved} 艘次改道，全队${tally(a.gain)}。点潮次回看。</p>`+
   table('潮次 策略 改道 反转 节省',log.map((r,i)=>[
     link('log'+i,'第 '+(i+1)+' 潮'),modes[r.mode],r.moved,r.reverse?'是':'—',delta(r.gain)
   ]))+`<h3>相同的 ${log.length} 潮，换一种安排</h3>`+
   table('策略 总用时 节省 反转 变慢 受损', [a,...comp].map((r,j)=>[
     j?rules[j-1]:'你的选择',r.cost,delta(r.gain),r.reverse,r.worse,r.hurt
   ]),0)+`<p class="hint">总用时与节省按船分钟计。反转与全队变慢按潮计，受损按比原计划更慢的船次计。${benchmark}</p>
   <div class="actions">${primary('again',done?'换张航表':'继续值班')}${button('json','导出 JSON')}${button('picture','存海报')}</div>`);
 log.forEach((_,i)=>$('log'+i).onclick=()=>compare(i));
 $('again').onclick=done?settings:hide;
 $('picture').onclick=poster;
 $('json').onclick=()=>{
   const data={seed:game.seed,rate:game.rate,unit:'船分钟',lanes:[side(0),side(1)],modes,
     rows:log.map((r,i)=>({tide:i+1,spec:deck[i].spec,mode:r.mode,target:r.target,
       invited:r.invited.map(x=>x+1),actual:r.actual,saved:r.saved,gain:r.gain,before:r.before,after:r.after,
       expected:forecast(deck[i].spec,r.target).gain})),total:a,rules,controls:comp};
   download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
 };
}
function download(blob,ext){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download=`逐潮预报台-${game.seed}-${game.rate}-${log.length}潮.${ext}`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function poster(){
 const end=log.length-1,r=log[end],orig=deck[end].spec.plan;
 const map=surface(720,H),card=surface(1080,1100);
 paint(map,r.actual,orig,1.3,1,changed(orig,r.actual));
 useCanvas(card);rect(0,0,1080,1100,ink);ctx.drawImage(map,0,102,1080,339);
 function write(text,x,y,size,c=cream,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;
   ctx.font=`bold ${size}px "Noto Sans CJK SC",sans-serif`;
   ctx.fillText(text,x,y);
 }
 write('逐潮预报台',42,71,52,gold);
 write(`航表 ${game.seed}   /   采纳率 ${game.rate}%   /   已过 ${log.length} 潮`,1036,65,29,cream,'right');
 write(`第 ${end+1} 潮    ${route(r.after.east)}    ${quicker(r.after)}`,540,488,28,cream,'center');
 rect(24,522,1032,478,cream);rect(29,527,1022,468,'#b66841');rect(32,530,1016,462,cream);
 write('全队累计'+tally(totals(log).gain),540,598,42,ink,'center');
 const rows=[['策略','总用时','节省','反转潮数','受损船次'],
   ...[totals(log),...controls()].map((a,j)=>[j?rules[j-1]:'你的选择',a.cost,signed(a.gain),a.reverse,a.hurt])];
 rows.forEach((row,j)=>{
   const y=660+j*49;
   if(j===1)rect(61,y-36,958,47,'#c4e5c1');
   row.forEach((v,i)=>write(v,[192,400,580,753,938][i],y,29,j===1?'#06544f':ink,'center'));
 });
 write('同一批船与海况  ·  统一调度可强制改道  ·  用时与节省按船分钟计',540,964,23,'#71412d','center');
 write('INSTANT CREATIVE LAB     /     26      ·      预报与拥堵',540,1065,28,gold,'center');
 card.toBlob(b=>download(b,'png'));
}
function settings(){
 show('选择航表',`<div class="lineup">${button('first','示例 · 31')}${button('other','示例 · 259')}${button('random','随机航表')}</div>
 <label>航表编号　<input type="number" id="seed" value="${game.seed}" min="1" max="9999"></label>
 <label>采纳概率　<select id="rate">${rates.map(n=>`<option value="${n}" ${n===game.rate?'selected':''}>${n}%</option>`).join('')}</select></label>
 <p>航表固定六潮的海况、原计划和每位船长的随机数。两张示例都把采纳率设为 75%。</p>
 <p id="warning" class="alert">开始后会替换本局记录。</p><div class="actions">${primary('start','开始新航程')}</div>`);
 const preset=n=>{$('seed').value=n;$('rate').value=75};
 $('first').onclick=()=>preset(31);
 $('other').onclick=()=>preset(259);
 $('random').onclick=()=>{$('seed').value=1+Math.floor(Math.random()*9999)};
 $('start').onclick=()=>{
   const seed=+$('seed').value;
   if(!valid(seed,1,9999))return $('warning').textContent='请输入 1 至 9999 的整数。';
   game=fresh(seed,+$('rate').value);render();
 };
}
$('reset').onclick=()=>{
 show('同图重来',`<p>清除本局选择，保留航表 ${game.seed} 和 ${game.rate}% 采纳率。船长会作出与上次相同的回应。</p>
 <div class="actions">${primary('confirm','从第一潮开始')}${button('cancel','取消')}</div>`);
 $('confirm').onclick=()=>{game=fresh(game.seed,game.rate);render()};
 $('cancel').onclick=hide;
};
$('auto').onclick=()=>{
 show('自动出航',`<p>保留已完成的 ${log.length} 潮，剩余 ${tides-log.length} 潮都按以下选定的规则出航。按期望分流只使用公开信息。</p>
 <div class="actions">${rules.slice(0,3).map((s,i)=>button('run'+i,s)).join('')}</div>`);
 for(let j=0;j<3;j++)$('run'+j).onclick=()=>{
   while(game.log.length<tides){
     const {mode,target}=automatic(deck[game.log.length],j);
     game.log.push({mode,target});
   }
   game.revealed=true;render();ledger();
 };
};
$('help').onclick=()=>show('值班手册',`<h3>六潮内，让全队少花时间</h3>
 <p>每潮 12 艘船，过同一座闸的船必须等齐才走。每艘用时等于首船时间加上后续每艘的间隔。比如首船 14 分钟，每多一艘加 2 分钟，4 艘就都要 20 分钟，合计 80 船分钟。空闸只显示首船时间，合计为零。</p>
 <h3>只发一次，船长同时决定</h3>
 <p><b>暂不发布</b>　照原计划出航。全队比原计划少用 1 船分钟得 1 分，多用则扣分。</p>
 <p><b>公开预报</b>　广播原计划下较快的一侧，建议慢闸所有船改道。平手不动。</p>
 <p><b>定向分流</b>　设定全部采纳时东闸的船数。按船号从小到大，只通知填补差额所需的船。每位受邀船长独立决定是否采纳。</p>
 <h3>试试另外一种结果</h3>
 <p>出航前可试排船数或算风险。出航后金光标出改道船，点航志可回看已完成的潮次。「连续重报」让船长在开航前多次改选，不计分。</p>
 <p class="hint">这是简化模拟。进度仅保存在当前浏览器，禁用本地存储时刷新会重开。可在航志中导出结果。</p>`);
$('lab').onclick=()=>experiment();
$('settings').onclick=settings;
$('poster').onclick=poster;
$('ledger').onclick=ledger;
$('close').onclick=hide;
$('modal').addEventListener('close',()=>{loopFrame=null});
addEventListener('resize',()=>draw(performance.now()));
quiet.addEventListener('change',()=>{draw(performance.now());if(!quiet.matches)requestAnimationFrame(animate)});
useCanvas($('seal'));
for(const [r,c] of [[26,ink],[23,gold],[20,'#c35c28'],[17,cream]])oval(28,28,r,r,c);
for(let i=0;i<12;i++)dot(27+14*Math.sin(i*TAU/12),27+14*Math.cos(i*TAU/12),ink,2);
line(27,27,20,20,ink,3);line(27,27,36,18,ink,3);oval(28,28,3,3,'#ae3321');
render();
if(!quiet.matches)requestAnimationFrame(animate);
document.body.dataset.ready='yes';
