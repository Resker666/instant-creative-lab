const $=id=>document.getElementById(id),panel=$('panel'),key='coast.links.v1';
const btn=(id,label,cls='',off=false)=>`<button id="${id}" class="${cls}" ${off?'disabled':''}>${label}</button>`;
const on=(id,fn)=>{if($(id))$(id).onclick=()=>fn()};
const table=(cols,rows,mark=-1)=>`<table><thead><tr>${cols.map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
 <tbody>${rows.map((r,i)=>`<tr class="${i===mark?'mark':''}">${r.map(x=>'<td>'+x+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
const summary=entries=>`<div class="summary">${entries.map(([k,v])=>`<div><small>${k}</small>${v}</div>`).join('')}</div>`;
const pad=n=>String(n).padStart(2,'0');
const fresh=(seed=8,net=0,fee=6)=>({seed,net,fee,aid:zero(),step:2});
const label=v=>v.map((n,i)=>n?islands[i]+n:'').filter(Boolean).join('、')||'不救助';
const paid=(e,d)=>flow(c.net,e.from,e.to,d.banks[e.from].bank);
let game=fresh(),historyStack=[],notice='',timer=0,c,result,frame,sprite;
function restore(){
 try{
   const raw=localStorage.getItem(key);
   if(!raw)return;
   const {seed,net,fee,aid,step}=JSON.parse(raw);
   const test=caseFile(seed,net,fee);
   if(!validAid(aid)||!Number.isInteger(step)||step<1||step>solve(test,aid).steps)throw Error();
   game={seed,net,fee,aid,step};
 }catch{notice='存档无法读取，已恢复示例'}
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(game))}
 catch{notice='无法存档，本页仍可游玩'}
}
function stop(){clearInterval(timer);timer=0;$('play').textContent='逐轮看'}
function modal(title,html){
 stop();$('title').textContent=title;$('sheet').innerHTML=html;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
function remember(){historyStack.push({...game,aid:game.aid.slice()});if(historyStack.length>50)historyStack.shift()}
function change(aid){
 if(!validAid(aid))return;
 if(game.aid.join()!==aid.join())remember();
 game.aid=aid.slice();go(99);
}
function go(step){
 stop();panel.close();game.step=step;refresh();
}
function autoplay(){
 if(timer){stop();return}
 if(game.step===result.steps)game.step=1;
 timer=setInterval(()=>{
   game.step++;
   if(game.step>=result.steps)stop();
   refresh();
 },1650);
 refresh();
}
function explain(){
 const n=game.step,d=frame,fell=ids.filter(i=>result.failedAt[i]===n);
 let title,story,i= fell[0]??c.origin;
 if(d.stable){
   title='结算完成';
   const base=solve(c);
   story=result.spent?`比不救助多还给储户 ${base.loss-result.loss} 枚。拨款 ${result.spent} 枚，省下清算费 ${base.costs-result.costs} 枚，钱庄多留 ${result.equity-base.equity} 枚。`:
     `四岛储户共取回 ${48-result.loss} 枚，损失 ${result.loss} 枚。${result.failures} 家倒闭，清算费共 ${result.costs} 枚。试试把救助金派给不同的钱庄。`;
 }else if(fell.length){
   const b=d.banks[i];
   const lost=ids.map(j=>({j,n:flow(c.net,j,i,12)-flow(c.net,j,i,d.prev[j])})).filter(x=>x.n);
   const cause=i===c.origin?'风暴冲毁货栈，白贝损失 '+c.shock+' 枚':lost.map(x=>islands[x.j]+'少还 '+x.n+' 枚').join('，');
   title=`第 ${n} 轮 · ${islands[i]}倒闭`;
   story=`${cause}。${islands[i]}只有 ${b.resources} 枚，要付 24 枚。扣除 ${b.cost} 枚清算费后，储户分到 ${b.home} 枚，同行分到 ${b.bank} 枚。${fell.length>1?islands[fell[1]]+'也在本轮倒闭。':''}`;
 }else{
   i=ids.find(j=>d.banks[j].bank<d.prev[j]);
   title='第 '+n+' 轮 · 欠款回流';
   story=`${islands[i]}又收到减付消息，给同行的还款从 ${d.prev[i]} 枚改为 ${d.banks[i].bank} 枚。每一轮都在修订预估，稳定后才实际付款。`;
 }
 $('notice').innerHTML=`<strong>${title}</strong><span>${story}</span>${btn('reason',d.stable?'核对结算':'查这笔账','link')}`;
 on('reason',()=>d.stable?journal():inspect(i));
}
function refresh(){
 const focus=document.activeElement?.id;
 c=caseFile(game.seed,game.net,game.fee);
 result=solve(c,game.aid);
 game.step=Math.min(result.steps,Math.max(1,game.step));
 const d=frame=result.log[game.step-1];
 const remaining=budget-result.spent;
 save();
 $('settings').textContent='海图 '+pad(game.seed);
 $('mode').textContent=networks[c.net]+' ⇄';
 $('pins').innerHTML=sites.map(([x,y],i)=>{
   const b=d.banks[i],title=b.failed?'倒闭':'足额';
   return `<button id="site${i}" class="${b.failed?'bad':''}" style="left:${x/W*100}%;top:${(y+29)/H*100}%" aria-label="${islands[i]}，${title}，查看账目">${islands[i]}<b>${title}</b></button>`;
 }).join('')+routes(c.net).map(e=>{
   const {x,y,vx,vy}=lane(e,c.net),n=paid(e,d),arrow=vx===1?'→':vx===-1?'←':vy===1?'↓':'↑';
   return `<button id="debt${e.from}${e.to}" class="edge ${n<e.due?'bad':''}" style="left:${x/W*100}%;top:${y/H*100}%" aria-label="${islands[e.from]}还给${islands[e.to]} ${n} 枚，应还 ${e.due} 枚">${arrow} ${n}/${e.due}</button>`;
 }).join('');
 routes(c.net).forEach(e=>on('debt'+e.from+e.to,()=>track(e)));
 paint($('art'),c,d,1.2);
 $('phase').textContent=`第 ${game.step} / ${result.steps} 轮${d.stable?' · 已结算':' · 试算'}`;
 $('ticks').innerHTML=result.log.map(l=>btn('t'+l.step,l.step,game.step===l.step?'chosen':result.failedAt.includes(l.step)?'fall':'')).join('');
 result.log.forEach(l=>on('t'+l.step,()=>go(l.step)));
 $('prev').disabled=game.step===1;$('next').disabled=d.stable;
 $('play').textContent=timer?'暂停':d.stable?'重放':'逐轮看';
 $('play').disabled=result.steps===1;
 $('end').textContent=d.stable?'查结算':'看结算';
 $('reset').disabled=!result.spent;$('undo').disabled=!historyStack.length;
 $('pot').innerHTML=`<div class="row">${Array.from({length:budget},(_,j)=>`<img alt="" class="${j>=remaining?'used':''}" src="${sprite}">`).join('')}</div><b>剩余 ${remaining} / 6</b>`;
 $('fund').innerHTML=ids.map(i=>{
   const hint=i===c.origin?'风暴 −'+c.shock+' 枚':'本金 '+c.capital[i]+' 枚';
   return `<div>${btn('who'+i,islands[i]+'<small class="'+(i===c.origin?'alert':'')+'">'+hint+'</small>','link who')}
    <button id="minus${i}" aria-label="收回${islands[i]}一枚" ${!game.aid[i]?'disabled':''}>−</button><strong>${game.aid[i]}</strong>
    <button id="plus${i}" aria-label="给${islands[i]}一枚" ${!remaining?'disabled':''}>＋</button>
    <button class="all" id="all${i}" aria-label="全部给${islands[i]}">全给</button></div>`;
 }).join('');
 ids.forEach(i=>{
   on('who'+i,()=>inspect(i));on('site'+i,()=>inspect(i));on('all'+i,()=>change(solo(i)));
   for(const dx of [-1,1])on((dx===1?'plus':'minus')+i,()=>change(game.aid.map((v,j)=>v+(i===j?dx:0))));
 });
 const home=sum(d.banks.map(b=>b.home)),failed=d.banks.filter(b=>b.failed).length;
 $('result').innerHTML=`<div class="spread"><small>${d.stable?'储户拿回':'储户预计拿回'}</small><b>${home} / 48 枚</b></div>
 <div class="meter"><i style="width:${home/48*100}%"></i></div>
 <div class="spread"><small>${failed} 家倒闭</small><small>储户损失 ${48-home} 枚</small></div>`;
 $('state').textContent=notice||`箭头表示还款方向　·　能付 / 应付　·　每家清算费 ${c.fee} 枚`;
 explain();
 if(focus&&$(focus))$(focus).focus({preventScroll:true});
}

function edgeLine(e){
 const d=frame,n=paid(e,d);
 return [btn('edge'+e.from+e.to,islands[e.from]+' → '+islands[e.to],'link'),e.due,
   flow(c.net,e.from,e.to,d.prev[e.from]),n,e.due-n];
}
function wireEdges(edges){
 edges.forEach(e=>on('edge'+e.from+e.to,()=>track(e)));
}
function inspect(i){
 const d=frame,b=d.banks[i],n=d.step;
 const edges=routes(c.net).filter(e=>e.from===i||e.to===i);
 const first=result.failedAt[i];
 const loss=i===c.origin?c.shock:0;
 const reason=first===1?'风暴损失超过本金和救助金之和。':first?'第 '+first+' 轮可收回的同业款降到 '+result.log[first-1].banks[i].incoming+' 枚，第一次付不清。':'结算时仍能付清全部欠款。';
 modal(islands[i]+' · 第 '+n+' 轮账目',`
 ${summary([['本金',c.capital[i]],['风暴损失',loss],['救助金',game.aid[i]],['上轮承诺汇入',b.incoming]])}
 <p>${names[i]}等本岛储户存了 12 枚。钱庄还向同行借入 12 枚，同时借给同行 12 枚。本地资产经风暴后剩 12 ＋ ${c.capital[i]} − ${loss} ＝ ${c.assets[i]} 枚。</p>
 <div class="inset">本地 ${c.assets[i]} ＋ 救助 ${game.aid[i]} ＋ 同行汇入 ${b.incoming} ＝ ${b.resources} 枚。${b.failed?'不足 24 枚，本轮判定倒闭。':'足够支付全部 24 枚。'}</div>
 ${summary([['清算费',b.cost],['还储户',b.home],['还同行',b.bank],['剩余净值',b.equity]])}
 <h3>关联借据</h3>
 ${table(['还款方向','应付','上轮','本轮','少付'],edges.map(edgeLine))}
 <p class="hint">本轮按上轮的汇入承诺算账。点还款方向看每一轮的变化。${reason}</p>
 <div class="actions">${first?btn('fall','看首次倒闭','primary'):''}${btn('seeAll','总账')}${btn('give','六枚全给这家')}</div>`);
 wireEdges(edges);on('fall',()=>go(first));on('seeAll',journal);on('give',()=>change(solo(i)));
}
function track(e){
 const {from:i,to:j}=e;
 const rows=result.log.map((d,k)=>{
   const n=paid(e,d),next=result.log[k+1]||d;
   return [btn('jump'+k,pad(d.step),'link'),n,e.due-n,next.banks[j].incoming,next.banks[j].failed?'倒闭':'足额'];
 });
 const missed=result.log.find(d=>paid(e,d)<e.due);
 const note=missed?'第 '+missed.step+' 轮，'+islands[i]+'首次少还 '+(e.due-paid(e,missed))+' 枚。'+islands[j]+'下一轮才把这笔变化记进账里。':'这张借据每一轮都能付清。';
 modal(islands[i]+' → '+islands[j]+' · 应还 '+e.due+' 枚',`
 <div class="inset">${note}</div>
 ${table(['轮次','本笔能付','少付','下轮共收','下轮收款方'],rows,game.step-1)}
 <p class="hint">「下轮共收」合计收款方所有同业借据。最后一行已经稳定。点轮次回到海图。</p>
 <div class="actions">${btn('source','查'+islands[i],'primary')}${btn('dest','查'+islands[j])}${btn('ledger','总账')}</div>`);
 result.log.forEach((d,k)=>on('jump'+k,()=>go(d.step)));
 on('source',()=>inspect(i));on('dest',()=>inspect(j));on('ledger',journal);
}
function journal(){
 const d=frame;
 const rows=ids.map(i=>{
   const b=d.banks[i];
   return [btn('isle'+i,islands[i],'link'),c.assets[i],game.aid[i],b.incoming,b.cost,b.home,b.bank,b.equity];
 });
 const edges=routes(c.net);
 const paidOut=sum(d.banks.map(b=>b.home+b.cost+b.equity));
 const baseline=solve(c);
 const delta=d.stable&&result.spent?`<h3>拨款后，谁多拿回了钱？</h3>
 ${table(['储户所在岛','不救助','当前','多拿回'],ids.map(i=>{
   const x=baseline.banks[i].home,y=d.banks[i].home;
   return [islands[i],x,y,y-x];
 }))}
 <p>拨款 ${result.spent} ＋ 省下的清算费 ${baseline.costs-result.costs} − 钱庄多留的净值 ${result.equity-baseline.equity} ＝ 储户多拿回 ${baseline.loss-result.loss} 枚。</p>`:'';
 modal('四岛总账 · 第 '+d.step+' 轮'+(d.stable?'结算':'试算'),`
 <h3>每家欠储户和同行各 12 枚</h3>
 ${table(['钱庄','本地','救助','汇入','费用','储户','同行','留存'],rows)}
 <div class="inset">${d.stable?`抵消岛间往来后，本地资产 ${sum(c.assets)} ＋ 救助 ${result.spent} ＝ 储户 ${48-result.loss} ＋ 清算费 ${result.costs} ＋ 留存 ${result.equity} ＝ ${paidOut} 枚。`:
 '本轮用上轮承诺的汇入额重算，尚未实际付款。点下方「看最终账」核对四岛收支。'}</div>
 ${delta}<h3>每张借据的还款方向</h3>
 ${table(['欠款方 → 收款方','应付','上轮','本轮','少付'],edges.map(edgeLine))}
 <p class="hint">点岛名查单家账目，点箭头追踪一笔欠款。「少付」是本轮与原定还款的差额，各轮的差额不能相加。</p>
 <div class="actions">${!d.stable?btn('final','看最终账','primary'):''}${btn('download','下载 JSON')}${btn('image','保存结算图')}</div>`);
 ids.forEach(i=>on('isle'+i,()=>inspect(i)));wireEdges(edges);
 on('final',()=>{go(result.steps);journal()});on('download',exportBook);on('image',postcard);
}
function compare(){
 const {rows,protect}=search(c);
 const ties=rows.filter(r=>byLoss(r,protect)===0);
 const candidates=[solve(c),...ids.map(i=>solve(c,solo(i))),...ties];
 const labels=['不救助',...islands.map(x=>'全给'+x),...ties.map((x,i)=>'最优 '+(i+1))];
 const bestByBudget=Array.from({length:budget+1},(_,limit)=>rows.filter(x=>x.spent<=limit).sort(byLoss)[0]);
 const items=candidates.map((r,i)=>[btn('use'+i,labels[i],'link'),r.spent,r.failures,48-r.loss,r.loss]);
 const gap=result.loss-protect.loss;
 modal('救助对照 · 全部 '+rows.length+' 种分配',`
 ${summary([['本案储户损失',result.loss+' 枚'],['最低损失',protect.loss+' 枚'],['还能挽回',gap+' 枚']])}
 <p>${gap?'试试把救助金分给不同的钱庄。':'已达到这张海图的最低存款损失。'}点表中方案，回到海图查看最终结算。可以撤销。</p>
 ${table(['方案','拨款','倒闭','拿回','损失'],items,candidates.findIndex(r=>r.aid.join()===game.aid.join()))}
 <div class="inset">${ties.map((r,i)=>'最优 '+(i+1)+'　'+label(r.aid)).join('<br>')}</div>
 <p class="hint">先让四岛储户损失最少，再比倒闭家数，最后选用钱最少的方案。完全并列时全部列出。单位为枚，允许保留部分救助金。</p>
 <details><summary>如果只剩一到五枚呢？</summary>
 ${table(['可用','分给各岛','损失','倒闭'],bestByBudget.map((r,i)=>[i,btn('budget'+i,label(r.aid),'link'),r.loss,r.failures]))}
 <p class="hint">每个上限只展示一种最优分配。</p></details>`);
 candidates.forEach((r,i)=>on('use'+i,()=>change(r.aid)));
 bestByBudget.forEach((r,i)=>on('budget'+i,()=>change(r.aid)));
}
function swap(net,fee){
 if(c.net!==net||c.fee!==fee)remember();
 game.net=net;game.fee=fee;go(99);
}
function comparison(){
 const tests=[[0,6],[1,6],[0,0],[1,0]];
 const rows=tests.map(([net,fee],j)=>{
   const setup=caseFile(c.seed,net,fee),unassisted=solve(setup),r=solve(setup,game.aid);
   return [btn('mode'+j,networks[net],'link'),fee,unassisted.loss,r.loss,r.failures,search(setup).protect.loss];
 });
 modal('同一场风暴 · 只改借据和清算费',`
 <p>${islands[c.origin]}受灾，损失 ${c.shock} 枚。当前拨款为${label(game.aid)}。每家欠同行和应收同行的总额都保持 12 枚。</p>
 ${table(['航线','费用','不救损失','本案损失','倒闭','最低损失'],rows,tests.findIndex(v=>v[0]===c.net&&v[1]===c.fee))}
 <p class="hint">「费用」为每家倒闭时的清算费上限。「倒闭」按当前拨款统计。最低损失在该行的 210 种分配中选取。点航线采用这一行的规则。</p>
 <h3>两种还款方向</h3>
 <p>单向环线按候潮岛、风车屿、松针岛、白帆港的顺序走一圈，每家还顺时针下一家 12 枚。双向分流把其中 4 枚改还逆时针的邻岛。两边的借据分别结算，不提前抵消。</p>
 <div class="inset">试试 3 号和 52 号海图。保持不救助和每家 6 枚清算费，观察多一条航线会帮到谁。</div>`);
 tests.forEach(([net,fee],j)=>on('mode'+j,()=>swap(net,fee)));
}
function settings(){
 modal('换海图',`<p>海图号决定四岛本金、受灾岛和风暴损失。换图会收回六枚救助金，可用「撤销」返回。</p>
 <label>海图号　<input type="number" id="seed" min="1" max="9999" value="${game.seed}"></label>
 <label>还款方向　<select id="net">${networks.map((v,i)=>`<option value="${i}" ${c.net===i?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>清算费用　<select id="fee"><option value="6">每家最多六枚</option><option value="0" ${c.fee===0?'selected':''}>免清算费</option></select></label>
 <p class="alert" id="warning"></p><div class="actions">${btn('new','进入海图','primary')}${btn('sample','回到 8 号示例')}</div>
 <h3>同样分流，结果不同</h3>
 <div class="lineup">${btn('three','3 号 · 松针岛风暴')}${btn('other','52 号 · 松针岛风暴')}</div>`);
 const open=v=>{remember();game=v;go(v.step)};
 on('new',()=>{
   const seed=$('seed').valueAsNumber;
   if(!validSeed(seed)){$('warning').textContent='请填 1 至 9999 的整数。';return}
   open(fresh(seed,Number($('net').value),Number($('fee').value)));
 });
 on('sample',()=>open(fresh()));on('three',()=>open(fresh(3)));on('other',()=>open(fresh(52)));
}
function help(){
 modal('一笔欠款，怎样传过四座岛？',`
 <h3>先看白帆港欠谁的钱</h3>
 <p>8 号海图第二轮，白帆港遭风暴，少还给候潮岛 7 枚。点箭头看这笔还款。点「逐轮看」或「重放」，红旗表示倒闭，数字表示能付 / 原定应付。</p>
 <h3>你有六枚救助金</h3>
 <p>先点「看结算」。再试着把六枚都给受灾岛，或只救下一家。每次改派都从风暴后、清算前重新计算。救助是无偿拨款。目标是让四岛储户总损失最少。</p>
 <h3>每轮先收后算</h3>
 <p>最初假设所有借据都能足额支付。每家把本地资产、救助金和上一轮同行承诺的汇款相加。不到 24 枚就倒闭，先扣清算费，不够就扣到零。剩下的在同业和储户之间平分，单出来的一枚归储户。</p>
 <p>双向分流时，给同行的金额先取最接近三分之一的整数还逆时针邻岛，其余还顺时针邻岛。每一轮都是重新估计。没有一家再改承诺时才实际结算，费用只付一次。</p>
 <p class="hint">点击「航线对照」可切换到零费用。四家钱庄和规则均为虚构。浏览器允许时自动保存本机进度。</p>`);
}

function download(url,file){
 const a=document.createElement('a');a.href=url;a.download=file;document.body.appendChild(a);a.click();a.remove();
}
function exportBook(){
 const transfers=result.log.map(d=>routes(c.net).map(e=>({...e,amount:paid(e,d)})));
 const data={version:1,islands,chart:c,network:networks[c.net],...result,transfers};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 download(url,'links-'+c.seed+'.json');setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function postcard(){
 const pic=surface(1350,1482),m=surface(W,H),p=pic.getContext('2d');
 const d=result.log.at(-1),baseline=solve(c);
 paint(m,c,d,1.2);
 p.imageSmoothingEnabled=false;
 p.fillStyle='#fff1c9';p.fillRect(0,0,pic.width,pic.height);p.drawImage(m,0,0,1350,890);
 function text(value,x,y,size,color='#39253a',align='left'){
   p.fillStyle=color;p.font='bold '+size+'px sans-serif';p.textAlign=align;p.fillText(value,x,y);
 }
 function tag(value,x,y,w,h,red){
   p.fillStyle='#ffe5a0';p.fillRect(x-w/2-2,y-h/2-2,w+4,h+4);
   p.fillStyle=red?'#922736':'#15374a';p.fillRect(x-w/2,y-h/2,w,h);
   text(value,x,y+h*.19,h*.56,cream,'center');
 }
 for(const i of ids){
   const [x,y]=sites[i],b=d.banks[i];tag(islands[i]+' · '+(b.failed?'倒闭':'足额'),x*2.5,(y+30)*2.5,224,49,b.failed);
 }
 for(const e of routes(c.net)){
   const {x,y,vx,vy}=lane(e,c.net),n=paid(e,d);
   tag((vx===1?'→':vx===-1?'←':vy===1?'↓':'↑')+' '+n+' / '+e.due,x*2.5,y*2.5,145,42,n<e.due);
 }
 text('四岛清算所　/　海图 '+pad(c.seed),54,961,46);
 text(networks[c.net]+'　·　每家清算费 '+c.fee+' 枚',1296,959,30,'#78503d','right');
 text('储户拿回 '+(48-result.loss)+' / 48 枚　　倒闭 '+result.failures+' 家　　比不救助多拿回 '+(baseline.loss-result.loss)+' 枚',54,1036,37,'#05645f');
 const cols=[158,405,603,830,1045,1218];
 const rows=[['钱庄','拨款','首次倒闭','付储户','还同行','留存'],...ids.map(i=>{
   const b=d.banks[i];return [islands[i],game.aid[i],result.failedAt[i]?'第 '+result.failedAt[i]+' 轮':'—',b.home,b.bank,b.equity];
 })];
 rows.forEach((row,j)=>{
   const y=1107+65*j;
   if(j%2===0){p.fillStyle=j?'#ffe0a8':'#17475a';p.fillRect(52,y-40,1246,60)}
   row.forEach((val,k)=>text(val,cols[k],y,30,j?'#382733':cream,'center'));
 });
 text('还款方向沿箭头，数字为能付 / 应付。金额单位为白贝。',57,1445,26,'#875139');
 download(pic.toDataURL(),'links-'+c.seed+'.png');
}
on('settings',settings);on('mode',()=>swap(1-c.net,c.fee));on('journal',journal);
on('help',help);on('rules',help);on('study',comparison);on('search',compare);
on('close',()=>panel.close());on('book',exportBook);on('card',postcard);
panel.addEventListener('close',()=>{if(!panel.open)$('sheet').replaceChildren()});
on('prev',()=>go(game.step-1));on('next',()=>go(game.step+1));
on('end',()=>frame.stable?journal():go(result.steps));on('play',autoplay);
on('reset',()=>change(zero()));
on('undo',()=>{if(historyStack.length){game=historyStack.pop();go(game.step)}});
useCanvas($('seal'));shell(26,26);sprite=$('seal').toDataURL();
restore();refresh();
let lastTick=0;
function animate(t){
 if(!panel.open&&t-lastTick>66){paint($('art'),c,frame,t/1000);lastTick=t}
 requestAnimationFrame(animate);
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(animate);
document.body.dataset.ready='yes';
