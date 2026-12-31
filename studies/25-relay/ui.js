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
const key='tide-relay-v1',small=matchMedia('(max-width:620px)'),still=matchMedia('(prefers-reduced-motion: reduce)');
const side=x=>x<0?'西':'东',signed=x=>x>0?'+'+x:String(x);
const pct=x=>x>0&&x<.0005?'＜0.1%':x<1&&x>.9995?'＞99.9%':(100*x).toFixed(1)+'%';
const avg=x=>x.toFixed(2),pad=i=>String(i+1).padStart(2,'0');
const mark=x=>`<b class="${x<0?'westInk':'eastInk'}">${side(x)}</b>`;
const gain=x=>`<b class="${x>=0?'pos':'neg'}">${signed(x)}</b>`;
const ids=g=>members(g).map(i=>i+1).join('、');
const groupName=(gs,g)=>sizes[g]===1?'独报':'同源'+'甲乙丙'[clusters(gs).indexOf(g)];
const votesText=(west,east)=>`西 ${west}　东 ${east}`;
const layoutText=groups=>blocksKey(groups).replaceAll('+',' + ');
const fresh=(seed=2789,rate=70)=>({seed,rate,log:[],checks:[],revealed:false});
function restore(){
 try{
   const {seed,rate,log,checks,revealed}=JSON.parse(localStorage.getItem(key));
   const deck=schedule(seed,rate);
   if(!Array.isArray(log)||log.length>days||!Array.isArray(checks)||typeof revealed!=='boolean'||
     (revealed?checks.length||!log.length:log.length===days))throw Error();
   const clean=log.map(({choice,checks},i)=>{
     board(deck[i],rate,checks);record(deck[i],checks,choice);return {choice,checks};
   });
   if(!revealed)board(deck[log.length],rate,checks);
   return {seed,rate,log:clean,checks,revealed};
 }catch{return fresh()}
}
let game=restore(),deck,k,day,log,done,closed,view,visible,active=0;
function save(){
 try{localStorage.setItem(key,JSON.stringify(game));$('save').textContent='本机已保存'}
 catch{$('save').textContent='仅本页有效'}
}
function meter(p){
 return `<div class="spread odds"><b class="westInk">西 ${pct(1-p)}</b><b class="eastInk">东 ${pct(p)}</b></div>
 <div class="meter"><i style="width:${100*(1-p)}%"></i></div>`;
}
function mapPins(canvas,holder,east,groups,onTap,mock=false,selection=0){
 const {w,h,positions}=coast(small.matches);
 canvas.width=w;canvas.height=h;
 paint(canvas,groups,1.2);
 holder.innerHTML=positions.map(([x,y],i)=>{
   const g=packet(groups,i),v=points(east,i),c=g?clusters(groups).indexOf(g):-1;
   const id=(mock?'m':'p')+i;
   const highlight=mock?selection&bit(i)?'selected':'':active&bit(i)?'active':'';
   const label=mock?(g&&c>=0?groupName(groups,g).at(-1):'单'):g?(c<0?'独报':groupName(groups,g)):(game.checks.length>=maxChecks?'未查':'查');
   return `<button id="${id}" class="pin ${v===1?'east':'west'} ${!g?'pending':''} ${highlight}" aria-label="${i+1} 号岛报${side(v)}，${label}" style="left:${100*x/w}%;top:${100*(y+16)/h}%"><small>${pad(i)}</small>${side(v)}<em class="cluster${c}">${label}</em></button>`;
 }).join('');
 islands.forEach(i=>$((mock?'m':'p')+i).onclick=()=>onTap(i));
}
function drawMap(){
 mapPins($('art'),$('pins'),day.east,visible,trace);
}
function render(){
 const {seed,rate,revealed,checks}=game;
 deck=schedule(seed,rate);log=game.log.map((r,i)=>record(deck[i],r.checks,r.choice));
 k=log.length-Number(revealed);day=deck[k];
 closed=revealed?log[k]:null;done=log.length===days;
 view=board(day,rate,closed?closed.checks:checks);
 visible=closed?day.groups:view.certain;
 active=!closed&&checks.length?view.known.at(-1):0;
 const score=totals(log);
 $('clock').innerHTML=`<span>第 <b>${k+1} / 6</b> 航次</span><span>白贝 <b>${signed(score.score-checks.length*fee)}</b></span><span>走对 <b>${score.wins}</b></span>`;
 $('settings').textContent=`航图 ${seed} · 准确率 ${rate}% ⚙`;
 $('poster').disabled=!log.length;$('auto').disabled=done;
 drawMap();
 if(closed)result();else choose();
 save();
}
function choose(){
 const n=sizes[day.east],left=maxChecks-game.checks.length;
 const complete=view.rows.length===1;
 $('status').innerHTML=complete?'来源已全部确定。<b>连线表示同源</b>，独报各算一票。':
 left?`点岛牌查同源，每次 1 枚　<b>还可查 ${left} 次</b>`:'查证次数已用完。根据已知线索选择航道。';
 const clue=active?(sizes[active]>1?ids(active)+' 号岛共用一份原报。':ids(active)+' 号岛是独立来源。'):'同一份原报可以被多座岛转发。';
 $('reports').innerHTML=`<div class="spread"><h2>九岛来报</h2><span class="tag">${votesText(9-n,n)}</span></div>
 <div class="spread"><b>航道安全概率</b>${link('why','查看推算 ↗')}</div>
 <div>${meter(view.e/view.mass)}</div>
 <p class="note">${clue}${complete?`共有 ${view.certain.length} 份原报。`:`仍有 ${view.rows.length} 种可能的来源分组。`}</p>`;
 $('desk').innerHTML=`<div class="spread"><h2>给船队发报</h2>${link('advice','值得查吗？')}</div>
 <p>只有一条航道安全。${complete?`合并同源后，<b>${votesText(view.certain.length-sourceCount(day.east,view.certain),sourceCount(day.east,view.certain))}</b>。`:`每份原报的准确率是 <b>${game.rate}%</b>。`}</p>
 <div class="actions" id="routes">${button('west','← 向西出航','westBtn')+button('east','向东出航 →','eastBtn')}</div>
 <p class="hint">走对赚 10 枚，走错亏 10 枚。本航次查证已花 ${game.checks.length} 枚。</p>`;
}
function trace(i){
 const g=packet(visible,i);
 if(g){
   const tested=view.known.includes(g);
   const desc=tested?'已花 1 枚查证。':view.certain.includes(g)?'由分组规则和已知线索直接推出，没有收费。':'出航后公开。';
   return show(`${i+1} 号岛 · ${groupName(visible,g)}`,`<h3>这份原报指向${side(points(day.east,i))}</h3>
   <p>${sizes[g]===1?'这份报告只在本岛出现。':`${ids(g)} 号岛共用同一份原报，按来源只算一票。`}${desc}</p>
   <p class="hint">每份原报会出现在 1、3、5、7 或 9 座岛上。若某个方向只有两份电报，它们必定各自独立。</p>
   <div class="actions">${button('sources','查看来源清单')}</div>`);
 }
 if(game.checks.length>=maxChecks)return show('查证次数已用完','<p>出航后可以查看全部来源。点「值得查吗？」查看当前建议。</p>');
 game.checks.push(i);render();
}
function chooseRoute(choice){
 if(closed)return;
 game.log.push({choice,checks:game.checks});game.checks=[];game.revealed=true;render();
}
function outcome(r){
 return `<p>你选了${mark(r.choice)}，安全航道在${mark(r.truth)}。${r.correct?'走对赚 10 枚':'走错亏 10 枚'}，查证花了 ${r.checks.length} 枚。</p>`;
}
function result(){
 const d=closed,count=sourceCount(d.east,d.groups),n=sizes[d.east];
 $('status').innerHTML=`${n===9||!n?'九岛同向':'九岛电报'}来自 <b>${d.groups.length} 份原报</b>。连线表示共用原报。`;
 $('reports').innerHTML=`<div class="spread"><h2>${d.correct?'平安抵港':'驶入暗礁区'}　${gain(d.score)} 枚</h2>${link('details','逐次复盘 ↗')}</div>
 ${outcome(d)}
 <p class="note">按电报　${votesText(9-n,n)}　→　${mark(d.raw)}<br>按来源　${votesText(d.groups.length-count,count)}　→　${mark(d.bySource)}</p>`;
 const total=totals(log);
 $('desk').innerHTML=`<div class="spread"><h2>${done?'六次出航结束':d.raw!==d.bySource?'合并后，方向反转':'合并后，方向不变'}</h2><span class="tag">独立来源 ${d.groups.length}</span></div>
 <p>${done?`你走对 ${total.wins} 次，查证花了 ${total.checks} 枚，合计 ${gain(total.score)} 枚。`:`${d.groups.length===9?'这一次九份报告各自独立。':`同源分组为 <b>${layoutText(d.groups)}</b>。`}${d.bySource===d.truth?'按来源投票选对了。':'按来源投票也可能出错。'}`}</p>
 <div class="actions">${done?primary('review','全程对照')+button('again','换航图'):primary('next','下一航次')+button('review','累计对照')}${button('remix','重排来源')}</div>
 <p class="hint">在「重排来源」里保持九份电报不变，试试合并或拆开来源。</p>`;
}
function groupsList(east,groups){
 return groups.map(g=>`<span class="group">${mark(east&g?1:-1)}　${groupName(groups,g)}　·　${ids(g)} 号岛</span>`).join('');
}
function sources(){
 const unverified=ALL^merge(visible);
 show('电报来源清单',`<p>一组连线代表同一份原报。独报各有自己的来源。连线只表示同源，不表示转发顺序。</p>
 ${groupsList(day.east,visible)}
 ${unverified?`<p>尚未确定　${ids(unverified)} 号岛</p>`:''}
 <p class="inset">${view.known.length?'已付费查证 '+view.known.map(g=>ids(g)+' 号岛').join(' 和 ')+'。':'本次没有付费查证。'}
 ${closed?'出航后公开全部分组。':'能从线索推断的来源会自动标出。'}</p>
 <p class="hint">原报总是分给奇数座岛，因此同方向只有一两份电报时，都可以判定为独报。</p>
 <div class="actions">${closed?button('remix2','重排来源'):primary('why2','查看推算')}</div>`);
}
function naive(mask,rate){
 return 1/(1+((100-rate)/rate)**(2*sizes[mask]-9));
}
function why(){
 const odds=new Map();
 for(const {groups,e,w} of view.rows){
   const n=groups.length;
   if(!odds.has(n))odds.set(n,{e:0,w:0,count:0});
   const r=odds.get(n);r.e+=e;r.w+=w;r.count++;
 }
 const east=day.east,p=naive(east,game.rate);
 show('同一句话，算几票？',`<h3>假定九份电报完全独立</h3>${meter(p)}
 <h3>考虑转发和已知来源</h3>${meter(view.e/view.mass)}
 <p>可能的分组还剩 <b>${view.rows.length}</b> 种。按独立来源数合并如下。</p>
 ${table('原报数 分组数 可能性 东安全 西安全',[...odds.entries()].map(([n,r])=>[n,r.count,pct((r.e+r.w)/view.mass),pct(r.e/(r.e+r.w)),pct(r.w/(r.e+r.w))]))}
 <p class="hint">每行先假设恰有这么多原报。再按第三列的可能性加权，得到上方第二条概率。分组数多的情况未必更常见。</p>
 <details><summary>怎样算出可能性？</summary><p>东西先验相等。八种转发规模等可能，同一规模内随机分配给九岛。排除让同一份原报说出不同方向、或与查证结果矛盾的分组。</p>
 <p>假设安全方向在东，每份指东的原报给这个分组的起始权重乘 ${game.rate}%，指西乘 ${100-game.rate}%。假设西安全时反过来。同一份原报只乘一次。分别求和，按总权重换算概率。</p></details>
 <div class="actions">${primary('advice2','值得查吗？')+button('cancel','回到海图')}</div>`);
}
function advice(){
 const a=view,rows=[['直接走'+side(a.choice),'—',pct(Math.max(a.w,a.e)/a.mass),'0.00',avg(a.stop/a.mass)]];
 for(const r of a.options)rows.push(['查'+side(r.side)+'报',pct(r.linked/a.mass),pct(r.wins/a.mass),avg(r.spent/a.mass),avg(r.value/a.mass)]);
 const target=a.target;
 show('这次查证值一枚吗？',`<h3>还可查 ${maxChecks-game.checks.length} 次</h3>
 ${table('先做什么 查到同源 走对概率 查证费 期望净赚',rows,target===null?0:1+a.options.findIndex(r=>r.i===target))}
 <p class="inset">${target===null?`建议直接向${side(a.choice)}出航。${a.options.length?'再查的预期好处抵不过查证费。':'已经没有可用的新查证。'}`:`建议先查一份<b>${side(points(day.east,target))}报</b>。和现在直接出航相比，预计多赚 <b>${avg((a.value-a.stop)/a.mass)} 枚</b>。`}</p>
 <p>同一方向上，尚未确定来源的岛机会相同。“查到同源”指这一次查出至少两座岛共用一份原报。</p>
 <p class="hint">每一行都假设此后根据查到的结果选择期望净收益最高的行动。后两列以白贝为单位，计入下一次及可能的后续查证，不重复扣除已花的钱。四舍五入前比较，持平优先出航。</p>
 <div class="actions">${target===null?'':primary('suggest','花 1 枚查 '+(target+1)+' 号岛')}${button('why2','查看推算')+button('cancel','我自己选')}</div>`);
 if(target!==null)$('suggest').onclick=()=>{hide();trace(target)};
}
function traceHistory(r){
 const steps=[];
 for(let j=0;j<=r.checks.length;j++){
   const a=evidence(r.east,game.rate,r.known.slice(0,j));
   steps.push([j?'查 '+(r.checks[j-1]+1)+' 号岛':'刚收报',a.rows.length,pct(a.w/a.mass),pct(a.e/a.mass),a.target===null?'走'+side(a.choice):'查 '+(a.target+1)+' 号']);
 }
 return table('阶段 可能分组 西安全 东安全 建议',steps);
}
function detail(i){
 const r=log[i];
 show('第 '+(i+1)+' 航次 · '+signed(r.score)+' 枚',`${outcome(r)}<h3>你在出航前知道什么</h3>${traceHistory(r)}
 <h3>揭晓全部来源</h3>${groupsList(r.east,r.groups)}
 <div class="actions">${primary('edit'+i,'重排来源')+button('records','全部航志')}</div>`);
}
function ledger(){
 if(!log.length)return show('航志','<p>第一次出航后，这里可以回看每次查证的线索和实际结果。</p>');
 show('航志 · 已出航 '+log.length+' 次',`<p>点航次可以回看当时的线索。只列已经完成的航次。</p>
 ${table('航次 西报 东报 原报 你选 安全 收支',log.map((r,i)=>[link('log'+i,'第 '+(i+1)+' 次'),9-sizes[r.east],sizes[r.east],r.groups.length,mark(r.choice),mark(r.truth),gain(r.score)]))}
 <div class="actions">${primary('compare','累计对照')+button('json','导出记录')+button('card','存海报')}</div>`);
}
function controls(){
 return rules.map((_,i)=>totals(log.map(d=>automatic(d,game.rate,i))));
}
function compare(){
 const row=(title,r)=>[title,r.wins+' / '+log.length,r.checks,gain(r.score)];
 show('相同的 '+log.length+' 次出航',`<h3>保留全部电报，换一种做法</h3>
 ${table('规则 走对 查证费 总收支',[row('你的记录',totals(log)),...controls().map((r,i)=>row(rules[i],r))],0)}
 <p><b>按电报投票</b>让每座岛算一票。<b>考虑同源</b>用模型估计转发情况，直接选较可能安全的方向。</p>
 <p><b>按需查证</b>从头比较直接走和付费查证的期望净收益。<b>每源一票</b>假定所有来源免费公开，合并转发再投票，用来衡量完整来源信息的价值。</p>
 <p class="hint">对照从每航次刚收报时开始，不沿用你付费买到的结果。每源一票有额外信息，仍有可能走错。</p>
 <div class="actions">${primary('records','查看航志')+button('study','查看长期表现')+button('json','导出记录')}</div>`);
}
function lab(){
 show('重复转发能增加把握吗？',`<h3>原报准确率</h3>
 <div class="lineup">${rates.map(p=>button('rate'+p,p+'%')).join('')}</div>
 <div class="lineup">${button('byType','按转发规模')+button('byVotes','按票数推算')}</div>
 <div id="stats"></div>
 <p class="hint">全局统计假定八种转发规模等可能，九岛的分配在各规模内等可能。设置只影响本表。每源一票假定出航前免费公开全部来源。</p>`);
 let mode=0,current=game.rate;
 function draw(p){
   current=p;
   $('byType').setAttribute('aria-pressed',mode===0);$('byVotes').setAttribute('aria-pressed',mode===1);
   rates.forEach(q=>$('rate'+q).setAttribute('aria-pressed',p===q));
   if(mode===1){
     const counts=[5,6,7,8,9].map(n=>{
       const mask=(1<<n)-1,a=sides(candidates(mask,p));
       return [n+' 东 '+(9-n)+' 西',pct(naive(mask,p)),pct(a.e/a.mass),mark(a.choice)];
     });
     $('stats').innerHTML=`<h3>多数报东，有多大把握？</h3>
     <p>下表比较两种算法估出的东航道安全概率，假定尚未查证。</p>
     ${table('电报 假定独立 考虑转发 选哪边',counts,0)}
     <p class="inset">${p===90?'五东四西时，五份东报可能都出自同一份原报。合并各种可能后，西边的概率反而更高。':'把准确率调到 90%，看看第一行会选哪边。'}</p>
     <p>五份东报可以来自一份被转发的原报。四份西报至少有两个来源，因为一份原报只会分给奇数座岛。来源越可靠，多个独立来源同时报错的可能性越小。</p>
     <p class="hint">这个推断依赖游戏中的奇数组与八种规模等可能的假设。调换东和西时，结论也相应调换。</p>`;
     return;
   }
   const {total,results,profiles}=census(p);
   const one=profiles.find(r=>r.key==='7+1+1');
   $('stats').innerHTML=`<h3>按电报与按来源，哪种更常走对？</h3>
   <div class="compact">${table('每份原报传到几座岛 按电报 每源一票',profiles.map(r=>[r.key.replaceAll('+',' + '),pct(r.raw/r.mass),pct(r.source/r.mass)]),profiles.indexOf(one))}</div>
   <p class="inset">七座岛转发同一份时，它就能决定多数。按电报走对的概率是 ${pct(one.raw/one.mass)}，合并来源后为 ${pct(one.source/one.mass)}。</p>
   <h3>八种规模合在一起，每次出航的平均结果</h3>
   ${table('方式 走对概率 查证费 净赚',results.map((r,i)=>[rules[i],pct(r.wins/total),avg(r.spent/total),avg(r.value/total)]),2)}
   <p class="hint">查证费与净赚以白贝为单位。按需查证最多付两枚。合并同源会改变结论，也可能只改变把握大小。</p>`;
 }
 $('byType').onclick=()=>{mode=0;draw(current)};
 $('byVotes').onclick=()=>{mode=1;draw(current)};
 rates.forEach(p=>$('rate'+p).onclick=()=>draw(p));draw(game.rate);
}
function remix(i){
 const r=log[i],east=r.east;
 let groups=r.groups.slice(),selected=0;
 show('同样的九份电报，换个来源',`<div class="lineup">${button('independent','全部拆开')+button('repeat','合并多数报')+link('actual','恢复本次')}</div>
 <div id="mock"><canvas id="paper"></canvas><div id="marks"></div></div>
 <div id="mockStat"></div>
 <p class="hint">点同方向的 3、5、7 或 9 份独报合并，点同源岛可拆开这一组。「合并多数报」取多数方向中最大的奇数份。操作不改变航志。</p>
 <p id="pickMsg"></p>
 <div class="actions">${primary('unite','合并选中')+button('clear','取消选择')+button('origLog'+i,'回看航次')}</div>`);
 const singles=()=>islands.map(bit);
 function draw(){
   mapPins($('paper'),$('marks'),east,groups,j=>{
     const g=packet(groups,j);
     if(sizes[g]>1){groups=groups.filter(x=>x!==g).concat(members(g).map(bit));selected=0}
     else selected^=bit(j);
     draw();
   },true,selected);
   const n=sourceCount(east,groups),d=2*n-groups.length;
   const p=1/(1+((100-game.rate)/game.rate)**d);
   $('mockStat').innerHTML=`<div class="spread"><h3>原报　${votesText(groups.length-n,n)}</h3><b>按来源走${mark(d)}</b></div>
   ${meter(p)}<p class="note">始终有 ${9-sizes[east]} 份报西、${sizes[east]} 份报东。按电报走${side(r.raw)}，安全航道在${side(r.truth)}。</p>`;
   const m=sizes[selected],same=!(selected&east)||!(selected&~east);
   $('pickMsg').textContent=!m?'可以先点「全部拆开」，再点「合并多数报」。':!same?'只能合并同方向的电报。':'已选 '+ids(selected)+' 号岛，共 '+m+' 座。';
   $('unite').disabled=!same||m<3||m%2===0;
 }
 $('independent').onclick=()=>{groups=singles();selected=0;draw()};
 $('repeat').onclick=()=>{
   const g=r.raw===1?east:ALL^east,major=members(g).slice(0,sizes[g]%2?sizes[g]:sizes[g]-1);
   const block=merge(major.map(bit));
   groups=[block,...members(ALL^block).map(bit)];selected=0;draw();
 };
 $('actual').onclick=()=>{groups=r.groups.slice();selected=0;draw()};
 $('unite').onclick=()=>{groups=groups.filter(g=>!(g&selected)).concat(selected);selected=0;draw()};
 $('clear').onclick=()=>{selected=0;draw()};
 redrawMock=draw;draw();
}
function help(){
 show('电报局值班手册',`<h3>连续指挥六次出航</h3>
 <p>每次只有一条航道安全。两边的机会相等。每座岛都发来一份电报，但几个岛可能转发同一份原报。你要选择向东或向西，尽量多赚白贝。</p>
 <p>每份原报独立判断，准确率 ${game.rate}%。同源岛只会原样转发。每份原报会出现在奇数座岛上，八种分配规模等可能，具体分配随机。点击「实验」查看所有规模。</p>
 <h3>点海图上的岛牌查来源</h3>
 <p>每航次最多查两次，每次 1 枚。一次就能查出同源的所有岛。独报只在一座岛出现。可以推断的来源自动显示，点已知岛牌不收费。连线表示同源，同一句话算一票。</p>
 <p>「查看推算」会比较两种概率。「值得查吗？」会根据当前电报估计查证划不划算。走对赚 10 枚，走错亏 10 枚，查证费另扣。出航后公开所有来源和真相。</p>
 <h3>两张看起来一样的航图</h3>
 <p>试试准确率 70% 的 2789 号和 4 号航图。两张图的第一批电报完全相同。查一查 1 号岛，对比结果。结局的「重排来源」可以保留所有方向，手动合并与拆分来源。</p>`);
}
function restart(seed,rate){game=fresh(seed,rate);hide();render()}
function settings(){
 show('换航图',`<label>航图编号　<input type="number" min="1" max="9999" id="seed" value="${game.seed}">　${link('dice','随机一张')}</label>
 <label>原报准确率　<select id="rate">${rates.map(p=>`<option value="${p}" ${p===game.rate?'selected':''}>${p}%</option>`).join('')}</select></label>
 <div class="lineup">${button('demo','示例 · 2789')+button('other','示例 · 4')+button('rare','示例 · 57')}</div>
 <p class="hint" id="warn">编号从 1 到 9999。2789 和 4 号用 70% 准确率。57 号用 90%。开始后替换当前进度。</p>
 <div class="actions">${primary('start','开始新航程')+button('cancel','取消')}</div>`);
 function fill(n){$('seed').value=n;$('rate').value='70'}
 $('demo').onclick=()=>fill(2789);$('other').onclick=()=>fill(4);
 $('rare').onclick=()=>{fill(57);$('rate').value='90'};
 $('dice').onclick=()=>{$('seed').value=1+Math.floor(Math.random()*9999)};
 $('start').onclick=()=>{
   const seed=$('seed').valueAsNumber;
   if(!valid(seed,1,9999))$('warn').textContent='请输入 1 至 9999 的整数。';
   else restart(seed,Number($('rate').value));
 };
}
function auto(){
 show('自动完成余下航次',`<p>还剩 ${days-log.length} 次。保留已完成的记录和本航次已花的查证费。选定规则后立即出航。</p>
 <p>按电报投票只看九座岛的多数。考虑同源会结合已经查到的来源直接判断。按需查证会比较收益后决定是否继续查。</p>
 <div class="actions">${rules.slice(0,3).map((s,i)=>button('run'+i,s)).join('')}</div>`);
}
function run(rule){
 while(game.log.length<days){
   const {choice,checks}=automatic(deck[game.log.length],game.rate,rule,game.checks);
   game.log.push({choice,checks});game.checks=[];
 }
 game.revealed=true;hide();render();
}
function download(name,blob){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='回声电报局-'+game.seed+'-'+name;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function report(){
 if(!log.length)return;
 const rows=log.map(r=>({...r,sourceIslands:r.groups.map(g=>members(g).map(i=>i+1))}));
 download('航志.json',new Blob([JSON.stringify({seed:game.seed,rate:game.rate,rows,rules,controls:controls()},null,2)],{type:'application/json'}));
}
function poster(){
 if(!log.length)return;
 const a=surface(1080,1000),bg=surface(720,218);
 const r=log.at(-1),s=totals(log);
 paint(bg,r.groups,1.2);useCanvas(a);rect(0,0,1080,1000,'#102b43');
 function print(str,x,y,sz,col=shine,align='left'){
   ctx.textAlign=align;ctx.font=`bold ${sz}px "Noto Sans CJK SC",sans-serif`;ctx.fillStyle=col;ctx.fillText(str,x,y);
 }
 print('回声电报局',44,60,41,gold);
 print(`航图 ${game.seed}    /    原报准确率 ${game.rate}%    /    第 ${log.length} 航次连线`,1036,56,23,shine,'right');
 ctx.drawImage(bg,0,83,1080,327);
 coast(false).positions.forEach(([x,y],i)=>{
   const signal=points(r.east,i);
   rect(x*1.5-43,y*1.5+110,86,31,ink);
   print(pad(i)+'  '+side(signal),x*1.5,y*1.5+133,20,signal>0?gold:cyan,'center');
 });
 rect(34,431,1012,539,'#ffedc1');
 print(`走对 ${s.wins} / ${log.length} 次　·　查证花了 ${s.checks} 枚`,63,494,30,ink);
 print('合计 '+signed(s.score)+' 枚',1010,494,34,s.score<0?'#9e3c29':'#07635b','right');
 function row(y,data,color){
   data.forEach((v,i)=>print(v,[109,235,393,546,672,790,930][i],y,22,color,'center'));
 }
 rect(54,515,972,44,'#155459');row(545,['航次','电报 西/东','原报 西/东','查证费','选择','安全','收支'],shine);
 log.forEach((d,i)=>{
   if(i%2)rect(54,561+i*44,972,44,'#ffdb98');
   const n=sourceCount(d.east,d.groups);
   row(592+i*44,[i+1,(9-sizes[d.east])+' / '+sizes[d.east],(d.groups.length-n)+' / '+n,d.checks.length,side(d.choice),side(d.truth),signed(d.score)],d.correct?'#085957':'#9b3c28');
 });
 print('相同航次的总收支',540,878,23,ink,'center');
 print(controls().map((r,i)=>rules[i]+' '+signed(r.score)).join('    /    '),540,925,23,'#77351f','center');
 a.toBlob(b=>download('六航记录.png',b));
}
let redrawMock=null;
const commands={
 close:hide,cancel:hide,help,ledger,records:ledger,lab,study:lab,settings,again:settings,
 sourceList:sources,sources,why,why2:why,advice,advice2:advice,
 west:()=>chooseRoute(-1),east:()=>chooseRoute(1),details:()=>detail(k),next:()=>{game.revealed=false;render()},
 review:compare,compare,remix:()=>remix(k),remix2:()=>remix(k),poster,card:poster,json:report,auto,
 reset:()=>show('同图重来',`<p>回到第 1 航次，电报和来源不变，替换当前航志和收益。</p>
 <div class="actions">${primary('confirm','确定重来')+button('cancel','取消')}</div>`),
 confirm:()=>restart(game.seed,game.rate)
};
for(let i=0;i<3;i++)commands['run'+i]=()=>run(i);
for(let i=0;i<days;i++){
 commands['log'+i]=commands['origLog'+i]=()=>detail(i);
 commands['edit'+i]=()=>remix(i);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(b&&!b.disabled&&Object.hasOwn(commands,b.id))commands[b.id]();
});
small.addEventListener('change',()=>{drawMap();if($('mock')&&redrawMock)redrawMock()});
useCanvas($('seal'));
oval(28,28,26,26,ink);oval(28,28,24,24,gold);oval(28,28,21,21,'#12616a');
antenna(28,46,31,'#ee5b38');dot(26,13,snow,5);
for(const s of [-1,1])for(const r of [9,14])for(let j=-6;j<=6;j++)dot(28+s*(r-Math.round(j*j/12)),16+j,gold,2);
render();
let lastFrame=0;
function frame(t){
 if(t-lastFrame>=74&&!document.hidden&&!$('modal').open&&!still.matches){
   paint($('art'),visible,t/1000);lastFrame=t;
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.body.dataset.ready='yes';
