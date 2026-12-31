const $=id=>document.getElementById(id);
const signed=x=>x>0?'+'+x:String(x);
const money=x=>`<b class="${x<0?'neg':'pos'}">${signed(x)}</b>`;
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
const key='tide-wreck-v1';
const portraits=ids.map(i=>crewFace(i,true).toDataURL());
const priorities=first=>ids.map(i=>names[(first+i)%4]).join(' › ');
const decimal=x=>x.toFixed(2),percent=x=>(100*x).toFixed(1)+'%';
const span=(l,h)=>l===h?String(l):l+'–'+h;
const rules=[
 '最高报价者得船，按自己的报价付款。',
 '最高报价者得船，只付第二高的报价。并列最高时付并列价。',
 '每次加 1 枚，超过对手上限时他会退场。你可以随时调整上限。'
];
const strategies=['照估价出','估价减三','按期望出'];
function blank(c){
 return {c,plan:[],mode:0,bid:fleet(c)[0].signals[0],clock:0,revealed:false};
}
function restore(){
 try{
   const {c,plan,mode,bid,clock,revealed}=JSON.parse(localStorage.getItem(key));
   const verified=config(c.seed,c.spread),h=replay(verified,plan);
   if(!valid(mode,0,2)||!valid(clock,0,ceiling)||!valid(bid,clock,ceiling)||typeof revealed!=='boolean')throw Error();
   if(revealed){
     if(clock||!h.length||h.at(-1).mode!==mode||h.at(-1).bids[0]!==bid)throw Error();
   }else if(h.length===rounds||clock&&(mode!==2||clock>Math.max(...fleet(verified)[h.length].signals.slice(1))))throw Error();
   return {c:verified,plan:plan.map(({mode,bid})=>({mode,bid})),mode,bid,clock,revealed};
 }catch{return blank(config())}
}
let game=restore(),lot,path,closed,info,sample;
function save(){
 try{localStorage.setItem(key,JSON.stringify(game));$('save').textContent='本机已保存'}
 catch{$('save').textContent='仅本页有效'}
}
function render(){
 const {c,plan,mode,clock,revealed}=game;
 path=replay(c,plan);
 closed=revealed?path.at(-1):null;
 lot=fleet(c)[path.length-Number(revealed)];
 info=evidence(lot,clock);
 sample=worlds(c.spread,info);
 const {k}=lot,score=totals(path);
 $('clock').innerHTML=`<span>第 <b>${k+1} / 8</b> 场</span><span>得船 <b>${score.wins}</b></span><span>盈亏 <b>${signed(score.mine)} 枚</b></span>`;
 $('settings').textContent=`海图 ${c.seed} · 误差 ±${c.spread} ⚙`;
 $('poster').disabled=!path.length;
 $('auto').disabled=path.length===rounds||clock>0;
 $('label').innerHTML=`<b>0${k+1}</b>　${titles[k]}`;
 $('inspect').innerHTML=closed?button('receipt','净值 '+closed.value+' 枚','revealed'):button('clue','估价 ±'+c.spread);
 $('crew').innerHTML=ids.map(i=>{
   const winner=closed&&closed.winner===i,exit=info.exits[i];
   const state=closed?'出价 '+closed.bids[i]:!i?'估价 '+info.signal:exit!==null?exit+' 止步':mode===2?'仍在场':'密封中';
   return `<button data-lit="${closed?!!winner:!i}" id="person${i}"><img src="${portraits[i]}" alt=""><span><b>${names[i]}${i?'':'·你'}</b><small>${state}${winner?' · 得船':''}</small></span></button>`;
 }).join('');
 paint($('art'),k,closed?closed.value:null,1.2);
 if(closed)result();
 else bidding();
 save();
}
function bidding(){
 const {c,mode,bid,clock}=game,open=mode===2;
 const exits=rivals.filter(i=>info.exits[i]!==null).sort((a,b)=>info.exits[a]-info.exits[b]);
 const message=exits.length?exits.map(i=>names[i]+'在 '+info.exits[i]+' 枚止步').join('，')+'。':'对手都按自己的估价出价。';
 const interval=span(sample.groups[0].v,sample.groups.at(-1).v);
 $('lot').innerHTML=`<div class="spread"><h2>${open?'当前价 · '+clock+' 枚':'打捞权竞拍'}</h2>${link('estimate','看估价范围 ↗')}</div>
 <div id="modes">${methods.map((m,i)=>`<button id="mode${i}" aria-pressed="${i===mode}" ${clock&&i!==mode?'disabled':''}>${m}</button>`).join('')}</div>
 <p>${rules[mode]}</p>
 <p class="note mini" id="rangeNote">${message}净值可能为 <b>${interval} 枚</b>。</p>
 <p class="hint">同价优先　${priorities(lot.first)}</p>`;
 $('desk').innerHTML=`<div class="spread"><h2>${open?'跟价上限':'我的报价'} <small>· 枚</small></h2><span class="tag">我的估价 ${info.signal} ± ${c.spread}</span></div>
 <div class="controls">${button('minus','−')}<input type="range" id="bid" aria-label="出价上限" min="${clock}" max="40" value="${bid}">${button('plus','＋')}<output id="amount" for="bid"></output></div>
 <div class="spread mini"><span id="odds"></span>${link('forecast','赢了还值多少？')}</div>
 <div class="actions">${open?primary('follow','跟到有人退')+button('step','跟 1 枚')+button('stop',clock?'止步 '+clock:'放弃')+button('sign','直接落槌'):primary('sign','密封出价')+button('stop','放弃本场')}</div>
 <p class="hint">${open?'到上限会暂停。止步就以当前价结算，直接落槌则用上限结算。':'落槌后开箱。得船的盈亏等于净值减去成交价，没拍到就不花钱。'}</p>`;
 quote(bid);
}
function quote(n){
 game.bid=Math.max(game.clock,Math.min(ceiling,n));
 const {bid,clock,mode}=game;
 $('bid').value=bid;$('amount').textContent=bid;
 $('minus').disabled=bid===clock;$('plus').disabled=bid===ceiling;
 if(mode===2)$('follow').disabled=$('step').disabled=bid===clock;
 const a=stats(sample,mode,bid);
 $('odds').innerHTML=`按此价投标，胜率 <b>${percent(a.won/sample.total)}</b>`;
 save();
}
function sign(bid){
 game.plan.push({mode:game.mode,bid});
 Object.assign(game,{bid,clock:0,revealed:true});
 render();
}
function follow(single){
 const step=advance(lot,game.clock,game.bid,single);
 if(step.won)sign(game.bid);
 else{game.clock=step.info.clock;render()}
}
function byPrice(d,bid){
 return table('规则 得船 成交 买家盈亏 我的盈亏',methods.map((m,i)=>{
   const r=settle(d,i,bid);
   return [m,names[r.winner],r.price,money(r.profit),money(r.mine)];
 }),d.mode);
}
function result(){
 const d=closed,end=path.length===rounds,s=totals(path);
 $('lot').innerHTML=`<div class="spread"><h2>同一组报价，换个规则</h2>${link('test','试改报价 ↗')}</div>${byPrice(d,d.bids[0])}
 <p class="hint">最高 ${d.top} 枚，次高 ${d.second} 枚。公开竞价比次高多 1 枚，最多付到最高价。</p>`;
 $('desk').innerHTML=`<div class="spread"><h2>${d.winner?names[d.winner]+'得船':'你拍到了！'}　${money(d.profit)} 枚</h2><span class="tag">${methods[d.mode]}</span></div>
 <p>净值 <b>${d.value}</b> 枚，成交 <b>${d.price}</b> 枚。${d.profit<0?'买家多付了 '+(-d.profit)+' 枚。':d.profit?'买家赚了 '+d.profit+' 枚。':'买家刚好回本。'}${d.winner?'你本场收支为零。':''}</p>
 <p class="note mini">${end?`八场结束。你拍到 ${s.wins} 艘，亏了 ${s.losses} 场，合计 ${signed(s.mine)} 枚。`:`你的估价是 ${info.signal} 枚，${info.signal===d.value?'正好猜中。':(info.signal>d.value?'高估':'低估')+'了 '+Math.abs(info.signal-d.value)+' 枚。'}四人中最高估价为 ${Math.max(...d.signals)} 枚。`}</p>
 <div class="actions">${end?primary('review','全局对照')+button('again','再玩一局'):primary('next','下一艘 · '+titles[d.k+1])+button('review','累计对照')}${button('detail','看底牌')}</div>`;
}
function ranges(){
 const e=game.c.spread;
 function band(name,l,h,last=false){
   l=Math.max(l,low);h=Math.min(h,high);
   return `<div class="band ${last?'last':''}"><span>${name}</span><div><i style="left:${100*(l-low)/21}%;width:${100*(h-l+1)/21}%"></i></div><b>${span(l,h)}</b></div>`;
 }
 const bs=ids.map(i=>{
   const s=i?info.exits[i]:info.signal;
   return s===null?band(names[i]+' ≥ '+info.clock,info.clock-e,high):band(names[i]+' '+s,s-e,s+e);
 });
 return `<div id="ranges">${bs.join('')}${band('合在一起',sample.groups[0].v,sample.groups.at(-1).v,true)}</div>`;
}
function forecast(){
 const {mode,bid,clock,c}=game,a=stats(sample,mode,bid),optimal=best(sample,mode,clock);
 const avg=x=>a.won?decimal(x/a.won):'—';
 const row=(label,v)=>`<div><small>${label}</small><b>${v}</b></div>`;
 show('赢了还值多少？',`<h3>${titles[lot.k]} · 可能的净值</h3>${ranges()}
 <p class="hint">净值在 12 至 32 枚之间。估价最多偏差 ${c.spread} 枚。${mode===2?'仍在场的对手估价至少等于当前价，退场者的估价已知。':'密封时，看不到其他人的估价。'}</p>
 <h3>${methods[mode]} · 固定出 ${bid} 枚</h3>
 <div class="metrics">${row('当前平均净值',decimal(sample.worth/sample.total))}${row('赢时平均净值',avg(a.value))}${row('赢时平均付款',avg(a.cost))}${row('拍到的概率',percent(a.won/sample.total))}${row('赢后亏钱概率',a.won?percent(a.loss/a.won):'—')}${row('每场期望盈亏',decimal(a.gain/sample.total))}</div>
 <p>符合线索的 <b>${sample.total}</b> 种等可能情况中，你赢了 <b>${a.won}</b> 种，其中 <b>${a.loss}</b> 种亏钱。${a.won&&a.won<sample.total&&a.value/a.won<sample.worth/sample.total?'对手估得低时你更容易赢。这些船往往也更便宜。':''}</p>
 <p class="inset">若现在一次定价，出 <b>${optimal.bid}</b> 枚的期望盈亏最高，约为 <b>${decimal(optimal.gain/sample.total)}</b> 枚。</p>
 <p class="hint">按当前线索逐一比较 ${clock} 到 40 枚，未赢按零收益，期望相同取较低价。${mode===2?'未计入继续观察退场再调价的机会。':''}结果来自估价模型，单场可能亏钱。</p>
 <div class="actions">${primary('applyBid','改为 '+optimal.bid+' 枚')+button('keep','保留原价')}</div>`);
}
function trial(d){
 show('只改我的出价',`<h3>${titles[d.k]} · 净值 ${d.value} 枚</h3>
 <p>${rivals.map(i=>names[i]+'出 '+d.bids[i]).join('，')}。你原来出 ${d.bids[0]} 枚。</p>
 <div class="controls"><input aria-label="试改报价" id="trial" type="range" min="0" max="40" value="${d.bids[0]}"><output id="tryBid"></output></div>
 <div id="trialResult"></div><p class="hint">同价优先　${priorities(d.first)}。可从零重新试价，账簿保持原样。</p>`);
 const update=()=>{
   const b=Number($('trial').value);
   $('tryBid').textContent=b;$('trialResult').innerHTML=byPrice(d,b);
 };
 $('trial').oninput=update;update();
}
function detail(d){
 show(`第 ${d.k+1} 场 · ${titles[d.k]}`,`<p>${methods[d.mode]}，净值 <b>${d.value}</b> 枚。${names[d.winner]}花了 ${d.price} 枚，盈亏 ${money(d.profit)} 枚。</p>
 ${table('商人 估价 估价偏差 出价 个人盈亏',ids.map(i=>[names[i],d.signals[i],signed(d.signals[i]-d.value),d.bids[i],money(i===d.winner?d.profit:0)]),d.winner)}
 <p class="hint">同价优先　${priorities(d.first)}</p>${byPrice(d,d.bids[0])}
 <div class="actions">${primary('try'+d.k,'试改报价')+button('records','回到账簿')}</div>`);
}
function ledger(){
 show('潜水日志',path.length?`<p>海图 ${game.c.seed}　·　点击场次查看底牌和三种成交价。</p>
 ${table('场次 我的报价 得船 成交 净值 我的盈亏',path.map(d=>[link('log'+d.k,(d.k+1)+' '+titles[d.k]),d.bids[0],names[d.winner],d.price,d.value,money(d.mine)]))}
 <div class="actions">${primary('review','累计对照')+button('json','导出记录')+button('poster2','存海报')}</div>`:'<p>第一场落槌后，这里会记下净值、四人报价和成交价。</p>');
}
function controls(){
 return methods.map((m,i)=>totals(replay(game.c,game.plan.map(p=>({mode:i,bid:p.bid})))));
}
function compare(){
 if(!path.length)return show('累计对照','<p>先拍完一场，就能比较同一批船换个规则会怎样。</p>');
 const row=(label,s)=>[label,s.wins,s.losses,money(s.mine),s.income,s.underwater];
 const header='规则 得船 我亏 我盈亏 卖方收入 买家亏';
 show('累计对照 · 前 '+path.length+' 场',`<h3>固定你和对手的最终报价</h3>
 ${table(header,[row('实际',totals(path)),...controls().map((s,i)=>row(methods[i],s))],0)}
 <p>保持报价不变，每场的赢家相同，付款可能不同。公开竞价按你的最终上限重算，不回到中途重新决定。</p>
 <h3>每场从头换一种出价方式</h3>
 <div class="lineup">${strategies.map((s,i)=>button('strat'+i,s)).join('')}</div><div id="strategies"></div>
 <p class="hint">“我亏”和“买家亏”分别数你和全部买家亏钱的场次。“我盈亏”是你的总盈亏，卖方收入是总成交额。按期望出只用开拍时的线索，每种规则分别选价。</p>
 <div class="actions">${primary('records','查看账簿')+button('json','导出记录')}</div>`);
 function choose(j){
   strategies.forEach((s,i)=>$('strat'+i).setAttribute('aria-pressed',i===j));
   $('strategies').innerHTML=table(header,methods.map((m,i)=>row(m,totals(automatic(game.c,i,j,path.length)))));
 }
 strategies.forEach((s,i)=>$('strat'+i).onclick=()=>choose(i));choose(0);
}
function settings(reset=false){
 const {seed,spread}=game.c;
 show(reset?'同图重来':'航行设置',reset?`<p>回到海图 ${seed} 的第一艘船，保留相同的净值和线索。当前账簿会清空。</p>
 <div class="actions">${primary('restart','确定重来')+button('keep','取消')}</div>`:`<label>海图编号　<input type="number" id="seed" min="1" max="9999" value="${seed}">　${link('dice','换一张')}</label>
 <label>估价误差　<select id="spread">${[0,2,4,6,8].map(e=>`<option value="${e}" ${e===spread?'selected':''}>±${e} 枚</option>`).join('')}</select></label>
 <p>同一张海图的八艘船净值固定。调小误差，看看谁还会为沉船多付钱。</p>
 <p class="hint" id="warn">海图范围 1 至 9999。开始后清空当前账簿。</p>
 <div class="actions">${primary('start','开始新航程')+button('keep','取消')}</div>`);
}
function auto(){
 show('自动竞拍',`<p>用<b>${methods[game.mode]}</b>拍完剩下的 ${rounds-path.length} 艘船，保留已结束的记录。每场只根据开拍时的线索出价一次。</p>
 <p class="hint">按期望出会比较 0 至 40 枚的平均收益，同收益取低价。选中就会立即拍完。</p>
 <div class="actions">${strategies.map((s,i)=>button('run'+i,s)).join('')}</div>`);
}
function help(){
 show('拍下八艘沉船',`<h3>你是潜水商人潮生</h3>
 <p>目标是让八场总盈亏尽可能高。四人争同一艘船的打捞权，开箱净值已经扣除打捞成本。得船赚净值减成交价，其余人收支为零。没有资金限制。</p>
 <p>净值从 12 到 32 等可能抽取。每个人各自加上一个独立、均匀的整数误差（当前 ±${game.c.spread} 枚）得到估价。三位对手把估价当作出价上限。</p>
 ${methods.map((m,i)=>`<h3>${m}</h3><p>${rules[i]}</p>`).join('')}
 <p>公开竞价时，跟到有人退会在首次退场或到达上限时停下。最后一位对手退场就自动成交。止步仍参与当前价的并列裁决。各场按预告顺序打破平局。出 0 就是放弃。</p>
 <h3>赢家诅咒</h3><p>估得最乐观的人更容易得船。试着点击“赢了还值多少？”，比较拍前和获胜条件下的平均净值，然后再出价。对照页可用相同报价逐场换规则。</p>`);
}
function download(name,blob){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='深蓝拍卖行-'+game.c.seed+'-'+name;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function poster(){
 const a=surface(1080,990),bg=surface(W,H),d=path.at(-1),s=totals(path);
 paint(bg,d.k,d.value,1.2);
 useCanvas(a);rect(0,0,1080,990,'#102b42');
 function print(str,x,y,size,col=shine,align='left'){
   ctx.textAlign=align;ctx.font=`bold ${size}px "Noto Sans CJK SC",sans-serif`;ctx.fillStyle=col;ctx.fillText(str,x,y);
 }
 print('深蓝拍卖行',44,61,43,honey);
 print(`海图 ${game.c.seed}    /    误差 ±${game.c.spread}    /    ${path.length} 场结算`,1036,57,24,shine,'right');
 ctx.drawImage(bg,0,87,1080,288);
 rect(32,399,1016,557,'#fff0c2');
 print(`潮生   ·   得船 ${s.wins} 艘，亏损 ${s.losses} 场`,62,460,30,ink);
 print(`盈亏 ${signed(s.mine)} 枚`,1014,462,37,s.mine<0?'#a1332a':'#096855','right');
 function row(y,data,color){
   data.forEach((v,i)=>print(v,[119,270,410,514,620,723,830,960][i],y,22,color,'center'));
 }
 rect(52,486,976,47,'#12565a');
 row(518,['拍品','规则','估价','出价','得船','成交','净值','我盈亏'],shine);
 path.forEach((r,i)=>{
   if(i%2)rect(52,534+i*43,976,43,'#f8da9d');
   row(564+i*43,[titles[i],methods[r.mode],r.signals[0],r.bids[0],names[r.winner],r.price,r.value,signed(r.mine)],ink);
 });
 const vals=controls().map((t,i)=>methods[i]+' '+signed(t.mine));
 print('同报价换规则    /    '+vals.join('      '),540,925,24,'#80402b','center');
 a.toBlob(b=>download('打捞日志.png',b));
}
function restart(c){game=blank(c);hide();render()}
function next(){
 game.bid=fleet(game.c)[game.plan.length].signals[0];
 game.revealed=false;render();
}
const commands={
 close:hide,keep:hide,help,lab,ledger,records:ledger,compare,review:compare,auto,
 settings:()=>settings(),reset:()=>settings(true),restart:()=>restart(game.c),
 again:()=>settings(),clue:forecast,estimate:forecast,forecast,
 test:()=>trial(closed),receipt:()=>detail(closed),detail:()=>detail(closed),
 applyBid:()=>{quote(best(sample,game.mode,game.clock).bid);hide()},
 minus:()=>quote(game.bid-1),plus:()=>quote(game.bid+1),
 sign:()=>sign(game.bid),stop:()=>sign(game.clock),follow:()=>follow(false),step:()=>follow(true),
 next,poster,poster2:poster,
 json:()=>download('记录.json',new Blob([JSON.stringify({
   config:game.c,players:names,rules:methods,plan:game.plan,path,fixedBids:controls()
 },null,2)],{type:'application/json'})),
 dice:()=>{$('seed').value=1+Math.floor(Math.random()*9999)},
 start:()=>{
   const seed=$('seed').valueAsNumber;
   if(valid(seed,1,9999))restart(config(seed,Number($('spread').value)));
   else $('warn').textContent='请输入 1 至 9999 的整数。';
 }
};
methods.forEach((m,i)=>{
 commands['mode'+i]=()=>{if(!game.clock){game.mode=i;render()}};
 commands['run'+i]=()=>{
   const path=automatic(game.c,game.mode,i).slice(game.plan.length);
   path.forEach(r=>game.plan.push({mode:r.mode,bid:r.bids[0]}));
   game.bid=game.plan.at(-1).bid;game.revealed=true;hide();render();
 };
});
ids.forEach(i=>commands['person'+i]=()=>closed?detail(closed):forecast());
range(rounds).forEach(i=>{
 commands['log'+i]=()=>detail(path[i]);
 commands['try'+i]=()=>trial(path[i]);
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(b&&!b.disabled&&Object.hasOwn(commands,b.id))commands[b.id]();
});
document.addEventListener('input',e=>{if(e.target.id==='bid')quote(Number(e.target.value))});
useCanvas($('seal'));
for(const [r,c] of [[26,ink],[23,honey],[20,sun],[17,'#a54c26'],[14,honey]])oval(28,28,r,r,c);
poly([[28,13],[39,28],[28,43],[17,28]],ink);
poly([[28,17],[35,28],[28,39],[21,28]],'#28bfb4');gem(11,13,shine);
render();
const still=matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame=0;
function frame(t){
 if(t-lastFrame>=65&&!document.hidden&&!$('modal').open&&!still.matches){
   paint($('art'),lot.k,closed?closed.value:null,t*.001);lastFrame=t;
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.body.dataset.ready='yes';

function lab(){
 const errors=[0,2,4,6,8];
 show('赢家的估价偏高吗？',`<p>假设四人都按估价出价。调一调误差，看看谁更容易成为赢家。</p>
 <div class="lineup" id="levels">${errors.map(e=>button('error'+e,'±'+e)).join('')}</div>
 <div id="experiment" aria-live="polite"></div>
 <p class="hint">表格计算所有误差组合。公开竞价按固定上限付款规则结算。这里调节误差不会改变当前海图和账簿。</p>`);
 function draw(e){
   errors.forEach(v=>$('error'+v).setAttribute('aria-pressed',v===e));
   const rows=distribution(e),{counts,total,profit}=rows[0],scale=Math.max(...counts);
   const bars=counts.map((count,i)=>`<div title="偏差 ${signed(i-e)} 枚，赢家占 ${percent(count/total)}">
     <div><i style="height:${100*total/counts.length/scale}%"></i><i style="height:${100*count/scale}%"></i></div>
     <small>${signed(i-e)}</small></div>`).join('');
   $('experiment').innerHTML=`<h3>估价比净值多几枚？</h3>
   <div class="chart">${bars}</div>
   <div class="legend">任何一位商人　<span>每场的赢家</span></div>
   <p class="inset">在 <b>${total}</b> 种等可能组合里，单个商人的平均偏差是 0 枚。${e?`赢家平均高估 <b>${decimal(-profit/total)}</b> 枚。`:'所有人都知道准确净值，谁赢都刚好回本。'}</p>
   ${table('规则 赢家亏钱次数 亏钱概率 平均盈亏',rows.map((r,i)=>[methods[i],r.loss,percent(r.loss/total),decimal(r.profit/total)]))}`;
 }
 errors.forEach(e=>$('error'+e).onclick=()=>draw(e));draw(game.c.spread);
}
