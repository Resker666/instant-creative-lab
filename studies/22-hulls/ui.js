const $=id=>document.getElementById(id);
const key='tide-hulls-v1',blank=c=>({c,plan:[],mode:0,checked:0,bids:null,revealed:false,i:0});
const signed=x=>x>0?'+'+x:String(x);
const money=x=>`<b class="${x<0?'neg':'pos'}">${signed(x)}</b>`;
const button=(id,s,cls='')=>`<button id="${id}" class="${cls}">${s}</button>`;
const link=(id,s)=>button(id,s,'link');
const primary=(id,s)=>button(id,s,'primary');
const tag=s=>`<span class="tag">${s}</span>`;
const showList=xs=>xs.map(q=>grades[q]).join('、');
const valueList=xs=>xs.map(q=>prices[q]).join('、');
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
function restore(){
 try{
   const {c,plan,mode,checked,bids,revealed,i}=JSON.parse(localStorage.getItem(key));
   if(!c||![c.seed,c.cap,c.fee].every(Number.isInteger)||!ids.includes(i)||!valid(checked,0,15)||
     !valid(mode,0,2)||typeof revealed!=='boolean')throw Error();
   const h=replay(c,plan);
   if(revealed){
     const last=h.at(-1);
     if(!last||last.mode!==mode||last.checked!==checked||bids!==null)throw Error();
   }else if(h.length===days||bids!==null&&(!Array.isArray(bids)||bids.length!==4||!bids.every(n=>valid(n,0,16))))throw Error();
   return {c,plan,mode,checked,bids,revealed,i};
 }catch{return blank(config())}
}
let game=restore(),log,quote,day,done,known,lastTick=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const portraits=ids.map(i=>crewFace(i,true).toDataURL());
useCanvas($('seal'));oval(28,28,27,27,ink);oval(28,28,25,25,gold);oval(28,28,22,22,'#ab3131');
placeAt(28,28,()=>{ctx.scale(.78,.78);emblem(0,milk,'#ab3131')});
function frame(t){paint($('art'),game.i,known[game.i],t)}
function tick(ms){
 if(!reduced.matches&&ms-lastTick>90){frame(ms/1000);lastTick=ms}
 requestAnimationFrame(tick);
}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify(game));$('save').textContent='已自动保存';
 }catch{$('save').textContent='仅本页保留'}
}
const method=d=>d.checked===15&&d.mode===0?'逐船验':policies[d.mode];
const checks=mask=>ids.filter(i=>has(mask,i)).length;
function liveQuote(){
 return offer(game.c,fleet(game.c.seed),log,game.mode,game.checked);
}
function tips(i){
 const m=quote.material[i],v=quote.market;
 if(m.q!==null)return `已验出<b>${grades[m.q]}</b>，船值 ${prices[m.q]} 枚。${game.mode===2?'保修另赔 '+repair(game.c,m.q)+' 枚。':''}验船费已付。`;
 if(game.mode===1)return `${keepers[i]}最近三笔成交依次是<b>${showList(m.history)}</b>。流拍不更新记录。`;
 if(game.mode===2)return `船主最多赔 ${game.c.cap} 枚，成交另付托管费 1 枚。建议价已计入预估赔款。`;
 return `${v.day?'第 '+v.day+' 天成交船值':'开市参考船值'} <b>${valueList(v.values)}</b>。均值向下取整减 1。`;
}
function modeText(){
 return ['未验船按最近成交船的平均船值估价。流拍船会影响明天的报价吗？',
   '按每位船主最近三笔成交的船况分别报价。好口碑能维持多久？',
   '交船时，买家按船值差额索赔。船主也会把赔款算进底价。'][game.mode];
}
function render(){
 const {i,c,plan,revealed,mode,checked}=game;
 log=replay(c,plan);done=log.length===days;
 day=revealed?log.at(-1):null;
 quote=revealed?null:liveQuote();
 if(!revealed&&!game.bids)game.bids=quote.bids.slice();
 known=ids.map(j=>day?(done||day.trades[j].sold||has(checked,j)?day.trades[j].q:null):quote.material[j].q);
 const t=day?.day??quote.day,a=totals(log),q=known[i];
 const pnl=a.buyer-(revealed?0:checks(checked)*c.fee);
 $('clock').innerHTML=`<span>第 ${t} / 6 天</span><span>已收 <b>${a.sold}</b> 艘</span><span>净收益 <b>${signed(pnl)}</b> 枚</span>`;
 $('settings').textContent=`船册 ${c.seed} · 更换`;
 $('poster').disabled=!log.length;
 $('auto').disabled=done;
 $('label').innerHTML=`<b>${boats[i]}</b><span>　${day?(day.trades[i].sold?'已成交':'已流拍'):q===null?'待验':'已验'}</span>`;
 $('inspect').innerHTML=q!==null?button('detail',`${grades[q]} · 值 ${prices[q]} 枚`,'revealed '+(q===0?'bad':'')):
    day?button('detail','收市后揭晓'):button('check',`验这艘 · ${c.fee} 枚`);
 if($('check'))$('check').onclick=inspect;
 if($('detail'))$('detail').onclick=day?()=>receipt(day,i):()=>why(i);
 $('crew').innerHTML=ids.map(j=>{
   const x=day?.trades[j],desc=x?(x.sold?`${grades[x.q]} · ${signed(x.buyer)} 枚`:`流拍 · ${known[j]===null?'未知':grades[x.q]}`):
     `${known[j]===null?'出价':grades[known[j]]} ${game.bids[j]} 枚`;
   return `<button id="ship${j}" aria-pressed="${j===i}"><img src="${portraits[j]}" alt=""><span><b>${keepers[j]}<em> · ${boats[j]}</em></b><small id="desc${j}">${desc}</small></span></button>`;
 }).join('');
 ids.forEach(j=>$('ship'+j).onclick=()=>{game.i=j;render();$('ship'+j).focus({preventScroll:true})});
 if(!day){
   $('lot').innerHTML=`<div class="spread"><h2>${boats[i]} · 你的出价</h2>${link('why',`建议 ${quote.bids[i]} 枚 · 查依据`)}</div>
    <div class="controls">${button('less','−')}<input type="range" id="bid" aria-label="出价，单位为白贝" min="0" max="16" value="${game.bids[i]}">${button('more','＋')}<output for="bid" id="value"></output>枚</div>
    <p class="hint">${tips(i)}</p>
    <div class="spread"><span class="mini">点头像逐艘改价，0 枚表示放弃。</span>${link('suggest','恢复建议价')}</div>`;
   $('bid').oninput=()=>adjust(+$('bid').value);
   $('less').onclick=()=>adjust(game.bids[i]-1);
   $('more').onclick=()=>adjust(game.bids[i]+1);
   $('suggest').onclick=()=>adjust(quote.bids[i]);
   $('why').onclick=()=>why(i);
   $('desk').innerHTML=`<div class="spread"><h2>今日收船规则</h2>${link('rates','船况与保修')}</div>
    <div id="modes">${[0,1,2].map(j=>`<button id="mode${j}" aria-pressed="${j===mode}">${policies[j]}</button>`).join('')}</div>
    <p class="hint">${modeText()}</p>
    <div class="actions">${primary('sign','四艘一起报价  ›')}${button('all','验全部')}</div>`;
   $('rates').onclick=rules;
   $('sign').onclick=()=>sign();
   $('all').disabled=checked===15;$('all').onclick=()=>checkAll();
   for(let j=0;j<3;j++)$('mode'+j).onclick=()=>{
     if(mode===j)return;
     const apply=()=>{game.mode=j;game.bids=null;hide();render()};
     if(game.bids.every((p,k)=>p===quote.bids[k]))return apply();
     show('改用'+policies[j],`<p>切换会按新规则重新填写四艘的报价。已付的验船费和验船结果都会保留。</p><div class="actions">${primary('switch','重填四艘')}${button('cancel','保留原价')}</div>`);
     $('switch').onclick=apply;$('cancel').onclick=hide;
   };
   adjust(game.bids[i]);
 }else{
   const x=day.trades[i],h=totals([day]);
   $('lot').innerHTML=`<div class="spread"><h2>${boats[i]} · ${x.sold?'成交':'流拍'}</h2>${link('proof','查这笔账')}</div>
   ${table('出价 船值 保修赔款 费用 买家盈亏',[[x.price,q===null?'未知':prices[q],x.back,x.escrow+x.fee,money(x.buyer)]])}
   <p class="hint">${x.sold?`船主收到 ${x.price} 枚，扣掉赔款 ${x.back} 枚，比自留多得 ${x.seller} 枚。`:q===null?'船主拒绝了报价。收市后才能看到未验流拍船的真实船况。':'船主要价至少 '+(x.keep+x.promised)+' 枚。流拍不退验船费。'}</p>`;
   $('proof').onclick=()=>receipt(day,i);
   $('desk').innerHTML=`<div class="spread"><h2>${done?'六日收市':`今天收了 ${h.sold} 艘`}</h2>${tag(method(day))}</div>
   <p>${done?`共买到 <b>${a.good}</b> 艘好船，错过 <b>${a.missed}</b> 艘。买家净收益 ${money(a.buyer)} 枚，船主合计多得 ${a.seller} 枚。`:`今天净收益 ${money(h.buyer)} 枚。${h.sold?'只有成交的 '+h.sold+' 艘会更新行情。':'无人接受，沿用上一次行情。'}明天随市建议价 <b>${offer(c,fleet(c.seed),log).bids[0]} 枚</b>。`}</p>
   <div class="actions">${done?primary('results','同船对照')+button('truth','查全部船况'):primary('next','明天开市  ›')+button('book','看今日账')}</div>`;
   if(done){$('results').onclick=compare;$('truth').onclick=()=>truth()}
   else{
     $('book').onclick=()=>daily(log,t-1);
     $('next').onclick=()=>{game.revealed=false;game.checked=0;game.bids=null;game.i=0;render()};
   }
 }
 save();frame(reduced.matches?1:lastTick/1000);
 document.body.dataset.ready='yes';
}
function adjust(value){
 const {i,bids}=game;
 bids[i]=Math.max(0,Math.min(16,value));
 $('bid').value=bids[i];$('value').textContent=bids[i];
 $('less').disabled=!bids[i];$('more').disabled=bids[i]===16;
 $('desc'+i).textContent=`${known[i]===null?'出价':grades[known[i]]} ${bids[i]} 枚`;
 $('sign').textContent=`四艘报价 · ${sum(bids)} 枚`;
 save();
}
function inspect(){
 game.checked|=1<<game.i;
 game.bids[game.i]=liveQuote().bids[game.i];
 render();
}
function checkAll(){
 const due=(4-checks(game.checked))*game.c.fee;
 show('验完今天的船',`<p>还需付 ${due} 枚。验船后按船值重填全部报价。流拍也不退验船费。</p>
 <div class="actions">${primary('confirm','支付并验船')}${button('cancel','取消')}</div>`);
 $('confirm').onclick=()=>{game.checked=15;game.bids=null;hide();render()};
 $('cancel').onclick=hide;
}
function sign(){
 game.plan.push({mode:game.mode,checked:game.checked,bids:game.bids.slice()});
 game.revealed=true;game.bids=null;render();
}
function why(i){
 const {mode,c}=game,m=quote.material[i],known=m.q!==null;
 const from=known?'本船已验，直接取船值':mode===1?'取这位船主最近三笔成交':quote.market.day?`取第 ${quote.market.day} 天成交的船`:'开市先用一漏、两旧、一好估价';
 show(`${boats[i]} · 为什么报 ${m.bid} 枚`,`<p>${from}。船况依次为${showList(m.sample)}。</p>
 ${table('样本 船值 预计赔款 估值',m.sample.map(q=>[grades[q],prices[q],worth(c,q,mode)-prices[q],worth(c,q,mode)]))}
 <p class="inset">总估值 ${m.total} ÷ ${m.sample.length}，向下取整后减 1 枚，得到 <b>${m.bid} 枚</b>。</p>
 <p>${keepers[i]}在开价前的最近三笔成交为${showList(m.history)}。流拍的船没有进入记录。</p>
 <p class="hint">建议价给买家预留 1 枚，尚未扣验船和托管费用。改价只影响这艘船。</p>
 <div class="actions">${button('apply','用这艘的建议价')}${button('cancel','返回')}</div>`);
 $('apply').onclick=()=>{adjust(m.bid);hide()};$('cancel').onclick=hide;
}
function visible(x){return done||x.sold||!!x.fee}
function receipt(d,i,path=log){
 const x=d.trades[i],seen=visible(x);
 show(`第 ${d.day} 天 · ${boats[i]}`,`<p>${method(d)}，建议 ${d.suggested[i]} 枚，实际报价 ${x.price} 枚。<b>${x.sold?'已成交':'流拍'}</b></p>
 ${seen?`<p>${grades[x.q]}，值 ${prices[x.q]} 枚。船主自留值 ${x.keep} 枚${x.promised?'，若卖出还要赔 '+x.promised+' 枚':''}。报价至少 ${x.keep+x.promised} 枚才肯卖。</p>`:'<p>还没收市，流拍船的船况和自留值暂不公开。</p>'}
 <p class="inset">${x.sold?`船值 ${prices[x.q]} ＋ 到手赔款 ${x.back} − 成交价 ${x.price} − 托管费 ${x.escrow} − 验船费 ${x.fee}`:`流拍只扣验船费 ${x.fee} 枚`}。买家净收益 ${money(x.buyer)} 枚。</p>
 <p>${x.sold?`船主多得 ${x.price} − ${x.back} − ${x.keep} ＝ ${x.seller} 枚。双方合计净收益 ${signed(x.buyer+x.seller)} 枚。`:'船主留下自己的船，收益记为 0。'}</p>
 <div class="actions">${button('return','看当天四艘')}</div>`);
 $('return').onclick=()=>daily(path,d.day-1);
}
function daily(path,k){
 const d=path[k],a=totals([d]);
 show(`第 ${d.day} 天 · ${method(d)}`,`<p>点船主查收支。${done?'收市后流拍船也公开。':'未验过的流拍船收市后揭晓。'}</p>
 ${table('船主 建议 报价 船况 结果 盈亏',d.trades.map(x=>[link('ask'+x.i,keepers[x.i]),d.suggested[x.i],x.price,visible(x)?grades[x.q]:'未知',x.sold?'成交':'流拍',money(x.buyer)]))}
 <p>共成交 ${a.sold} 艘，其中好船 ${a.good} 艘。买家净收益 ${money(a.buyer)} 枚，船主多得 ${a.seller} 枚。费用合计 ${a.fees} 枚。</p>
 <div class="lineup">${path.map((h,j)=>`<button id="tab${j}" aria-pressed="${j===k}">第 ${j+1} 天</button>`).join('')}</div>
 <div class="actions">${button('back',path===log?'返回账簿':'返回对照')}</div>`);
 path.forEach((x,j)=>$('tab'+j).onclick=()=>daily(path,j));
 ids.forEach(i=>$('ask'+i).onclick=()=>receipt(d,i,path));
 $('back').onclick=path===log?ledger:compare;
}
function ledger(){
 const a=totals(log);
 show(`船册 ${game.c.seed} · 已结账簿`,`<p>已收 ${a.sold} 艘船，买家净收益 ${money(a.buyer)} 枚。${!day&&game.checked?'今天已经验船，费用已扣在顶部，交割后入账。':''}</p>
 ${log.length?table('天 规则 成交 好船 费用 盈亏',log.map((x,k)=>{
   const v=totals([x]);return [link('day'+k,'第'+x.day+'天'),method(x),v.sold,v.good,v.fees,money(v.buyer)];
 })):'<p>第一天尚未报价。点头像分别改价，再一起提交。</p>'}
 <p class="hint">点日期看买卖两边的账。六天收市后开放全部船况和 JSON 导出。</p>
 <div class="actions">${done?primary('unseal','查全部船况')+button('export','导出 JSON'):button('history','查成交记录')}</div>`);
 log.forEach((x,k)=>$('day'+k).onclick=()=>daily(log,k));
 if(!done){$('history').onclick=historySheet;return}
 $('unseal').onclick=()=>truth();
 $('export').onclick=()=>{
   const data={version:1,config:game.c,keepers,grades,prices,floors,policies,plan:game.plan,
     fleet:fleet(game.c.seed),log,totals:a,controls:policies.map((name,m)=>{
       const path=auto(game.c,m);return {name,log:path,totals:totals(path)};
     })};
   download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
 };
}
function historySheet(){
 const c=game.c,f=fleet(c.seed),poolData=pool(log);
 const row=ids.map(i=>records(f,log,i));
 show('开价前能知道什么',`<p>${poolData.day?'最近成交在第 '+poolData.day+' 天':'开市参考样本'}，船值 ${valueList(poolData.values)} 枚。只比较有记录的船，不向流拍船打听底价。</p>
 ${table('船主 较早 上一笔 最近 信誉价',row.map((r,i)=>[keepers[i],...r.map(q=>grades[q]),Math.floor(sum(r.map(q=>prices[q]))/3)-1]))}
 <p>信誉价取每人最近三笔成交船值的平均数，向下取整减 1。第一天之前每人已有三笔成交。</p>
 <p class="inset">第六天结束后可以用完全相同的 24 艘船重算六种收购办法，包含流拍船的真实船况。</p>
 <div class="actions">${button('back','返回账簿')}${button('skip','自动收船')}</div>`);
 $('back').onclick=ledger;$('skip').onclick=()=>fast();
}
function truth(k=0){
 const d=log[k],a=totals(log);
 const base=auto(game.c,0),full=auto(game.c,5);
 const trace=h=>h.map(x=>x.bids[0]).join(' → ');
 show('收市揭底 · 24 艘船',`<p>完好船共 ${a.available} 艘，你买到 ${a.good} 艘，错过 ${a.missed} 艘。带 ✓ 的已成交。</p>
 ${table('日期 '+keepers.join(' '),log.map((x,j)=>[link('row'+j,'第'+x.day+'天'),...x.trades.map(v=>grades[v.q]+(v.sold?' ✓':''))]),k)}
 <p class="inset">第 ${k+1} 天成交 ${totals([d]).sold} 艘。${namesMissed(d)}</p>
 <h3>若流拍船也能影响次日报价</h3>
 <p>自动随市，只看成交　<b>${trace(base)}</b><br>自动随市，看到全部　<b>${trace(full)}</b></p>
 <p class="hint">两条线都从第一天重算。第二条只多看前一天流拍的船，没有预知当天船况。</p>
 <div class="actions">${primary('reprice','只改一天报价')}${button('that','看当天收支')}${button('allRules','同船对照')}</div>`);
 log.forEach((x,j)=>$('row'+j).onclick=()=>truth(j));
 $('reprice').onclick=()=>experiment(k);$('that').onclick=()=>daily(log,k);$('allRules').onclick=compare;
}
function namesMissed(d){
 const missed=d.trades.filter(x=>!x.sold&&x.q===2).map(x=>boats[x.i]);
 return missed.length?'流拍的完好船有'+missed.join('、')+'。':'当天没有完好船流拍。';
}
function compare(){
 if(!done)return historySheet();
 const c=game.c,paths=[log,...policies.map((_,i)=>auto(c,i))];
 const rows=paths.map((path,j)=>{
   const a=totals(path);
   return [link('case'+j,j?policies[j-1]:'你的选择'),a.sold,a.good,money(a.buyer),a.seller,a.fees,money(a.surplus)];
 });
 show('同一批船 · 六日对照',`<p>船册 ${c.seed} 中有 ${totals(log).available} 艘完好船。点方案名，逐日查看成交细节。</p>
 ${table('方案 成交 好船 买家 船主 费用 合计',rows,0)}
 <p class="hint">成交和好船按艘计，其余按白贝计。合计为双方净收益之和，费用已扣除。买家与船主之间的付款和赔款相互抵消。</p>
 <p>随市看最近一次成交的平均船值。锁定首价每天出 9 枚。全样本估价还知道昨天流拍船的船值，只用于收市后的对照。</p>
 <p>逐船验每艘付 ${c.fee} 枚，签保修最多赔 ${c.cap} 枚，成交付 1 枚托管费。各方案独立更新成交记录。</p>
 <div class="actions">${primary('change','改保修和验船费')}${button('study','只改一天报价')+button('reveal','看流拍船')}</div>`);
 paths.forEach((p,j)=>$('case'+j).onclick=()=>daily(p,0));
 $('study').onclick=()=>experiment();$('change').onclick=variants;$('reveal').onclick=()=>truth();
}
function variants(){
 const c=game.c;
 function row(mode,n){
   const path=auto(config(c.seed,mode===3?n:c.fee,mode===2?n:c.cap),mode);
   const a=totals(path);
   return [(mode===2?'最多赔 ':'验一艘 ')+n,a.sold,a.good,money(a.buyer),a.seller,a.back,a.surplus];
 }
 show('同船试算 · 只换一个条件',`<h3>保修上限改变，船主还卖吗？</h3>
 ${table('保修 成交 好船 买家 船主 赔款 合计',[4,8,12].map(n=>row(2,n)),[4,8,12].indexOf(c.cap))}
 <h3>花多少钱验船才划算？</h3>
 ${table('验船 成交 好船 买家 船主 赔款 合计',[1,2,3].map(n=>row(3,n)),c.fee-1)}
 <p class="hint">绿色为本局费用。每行都从头自动出价，保修改变双方估价，验船费只改变买家成本。试算不会替换账簿。</p>
 <div class="actions">${button('back','返回对照')}</div>`);
 $('back').onclick=compare;
}
function fast(m=game.mode){
 const c=game.c,n=days-log.length,paid=day?0:checks(game.checked);
 show('自动收船 · 剩 '+n+' 天',`<div class="lineup">${ids.map(i=>`<button id="auto${i}" aria-pressed="${m===i}">${policies[i]}</button>`).join('')}</div>
 <p>${m===3?`每艘都验，按船值减 1 枚报价。还要支付 ${(n*4-paid)*c.fee} 枚验船费。`:m===2?`按保修后的预计价值出价，赔款上限 ${c.cap} 枚。每笔成交付 1 枚托管费。`:m===1?'每家按最近三笔成交的平均船值出价。':'所有未验船只用最近成交行情估价。'}</p>
 <p class="inset">保留已成交的账和已付的验船费。从第 ${log.length+1} 天起，重填所有未交报价，按建议直接收完。</p>
 <div class="actions">${primary('run','确认收完')}${button('cancel','取消')}</div>`);
 ids.forEach(i=>$('auto'+i).onclick=()=>fast(i));
 $('run').onclick=()=>{
   const f=fleet(c.seed),path=log.slice();
   while(path.length<days){
     const checked=m===3?15:path.length===log.length&&!day?game.checked:0;
     const mode=m===3?0:m,o=offer(c,f,path,mode,checked);
     game.plan.push({mode,checked,bids:o.bids});
     path.push(settle(c,f,o));
   }
   const last=game.plan.at(-1);
   Object.assign(game,{i:0,mode:last.mode,checked:last.checked,bids:null,revealed:true});
   hide();render();
 };
 $('cancel').onclick=hide;
}
function rules(){
 show('怎样在雾港收船',`<h3>六天收船，尽量多赚白贝</h3>
 <p>每天四位船主各带来一艘旧船。点头像选船，用滑杆或加减号开价，0 表示不要。提交后，达到船主底价的全部成交，不能挑着反悔。所有盈亏都按白贝计，没有本金上限。</p>
 ${table('船况 对你值 船主自留 保修赔款 保修底价',grades.map((g,q)=>[g,prices[q],floors[q],repair(game.c,q),floors[q]+repair(game.c,q)]))}
 <p>平时船主能拿到自留值就卖。成交后揭底，未验的流拍船收市再公开。船主每天换船，涂装只标记船主。</p>
 <h3>三种报价办法</h3>
 <p>随市看最近一个有成交日的全部成交船。信誉看各自最近三笔成交。保修按随市样本估算船值加赔款，船主赔付与 16 枚的差额，最多赔 ${game.c.cap} 枚。保修成交还要由买家出 1 枚托管费。</p>
 <p>建议报价取样本估值的平均数向下取整再减 1 枚。点「验这艘」立刻支付 ${game.c.fee} 枚，打开船舱并重填这艘的建议价。验过的船按实际船况报价，验船费不退。</p>
 <p class="inset">可以先用「自动收船」跑一局随市出价。收市后点「查全部船况」，看看哪些船从未进入报价样本。</p>`);
}
function reset(c){game=blank(c);hide();render()}
function settings(){
 const c=game.c;
 show('换一批船',`<div class="lineup">${button('demo','13 号 · 好船流拍')}${button('other','38 号 · 信誉失灵')}</div>
 <label>船册编号　<input type="number" id="seed" value="${c.seed}" min="1" max="9999" required></label>
 <label>验船费用　<select id="fee">${[1,2,3].map(n=>`<option value="${n}">每艘 ${n} 枚</option>`).join('')}</select></label>
 <label>保修上限　<select id="cap">${[4,8,12].map(n=>`<option value="${n}">最多 ${n} 枚</option>`).join('')}</select></label>
 <p>编号相同，四位船主的历史和六天内带来的船完全相同。开始后替换现有进度。</p>
 <div class="actions">${primary('start','从第一天开始')}${button('cancel','取消')}</div>`);
 $('fee').value=c.fee;$('cap').value=c.cap;
 $('demo').onclick=()=>$('seed').value=13;$('other').onclick=()=>$('seed').value=38;
 $('start').onclick=()=>{
   if($('seed').reportValidity())reset(config(+$('seed').value,+$('fee').value,+$('cap').value));
 };
 $('cancel').onclick=hide;
}
function download(blob,ext){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=`雾港旧船行-${game.c.seed}-${log.length}天.${ext}`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function poster(){
 const a=totals(log),c=surface(1080,1000),scene=surface(W,H);
 const i=game.i,last=log.at(-1).trades[i];
 paint(scene,i,visible(last)?last.q:null,1.6);
 useCanvas(c);
 const write=(s,x,y,size,col=ink,align='left')=>{
   ctx.font=`bold ${size}px "Noto Sans CJK SC",sans-serif`;
   ctx.textAlign=align;ctx.fillStyle=col;ctx.fillText(s,x,y);
 };
 rect(0,0,1080,1000,ink);rect(13,13,1054,974,gold);rect(17,17,1046,966,'#14344a');
 write('雾港旧船行',54,82,46,milk);write(`船册 ${game.c.seed}   /   已收市 ${log.length} 天`,1020,80,28,gold,'right');
 ctx.drawImage(scene,19,106,1042,281);rect(19,387,1042,594,'#fff0ca');
 write(`买家净收益  ${signed(a.buyer)} 枚`,55,453,38,'#9d3024');
 write(`成交 ${a.sold} 艘　好船 ${a.good} 艘　费用 ${a.fees} 枚`,1016,450,26,ink,'right');
 const x=k=>258+k*136;
 write('船况记录',55,532,24);
 for(let k=0;k<log.length;k++){
   const h=log[k];
   write('第'+h.day+'天',x(k),510,21,ink,'center');
   write(signed(totals([h]).buyer)+' 枚',x(k),545,24,'#11635f','center');
 }
 for(let j=0;j<4;j++){
   const y=597+80*j;
   rect(50,y-32,980,1,'#e1b67b');
   oval(81,y+3,25,25,trim[j][0]);oval(81,y+3,22,22,trim[j][1]);
   placeAt(81,y+3,()=>{ctx.scale(.71,.71);emblem(j,milk,trim[j][1])});
   write(keepers[j],123,y+13,26);
   for(const [k,h] of log.entries()){
     const r=h.trades[j];
     if(r.sold)rect(x(k)-49,y-21,98,50,'#13726a');
     write(visible(r)?grades[r.q]:'未知',x(k),y+14,25,r.sold?milk:'#976146','center');
   }
 }
 write('绿色表示成交，浅色表示流拍。每日金额为扣费后的买家净收益。',540,942,24,ink,'center');
 c.toBlob(blob=>download(blob,'png'));
}
$('close').onclick=hide;$('help').onclick=rules;
$('ledger').onclick=ledger;$('compare').onclick=compare;$('settings').onclick=settings;
$('auto').onclick=()=>fast();$('poster').onclick=poster;
$('reset').onclick=()=>{
 show('重新开市',`<p>保留船册和费用，清空这局的验船和成交记录。</p><div class="actions">${primary('again','从头再来')}${button('cancel','取消')}</div>`);
 $('again').onclick=()=>reset(game.c);$('cancel').onclick=hide;
};
function experiment(k=2,p=13){
 if(!done)return;
 const c=game.c,base=auto(c,0);
 show('只改一天的统一报价',`<p>以六天自动随市为基准，指定一天改价。其余天按成交记录重算，不改动你的账。</p>
 <div class="lineup">${base.map((d,j)=>`<button id="time${j}" aria-pressed="${j===k}">第 ${j+1} 天</button>`).join('')}</div>
 <div class="controls">${button('down','−')}<input id="trial" type="range" min="0" max="16" value="${p}" aria-label="试算统一报价">${button('up','＋')}<output id="out" for="trial"></output>枚</div>
 <div id="fork"></div>
 <div class="actions">${button('original','还原建议价')}${button('back','查全部船况')}</div>`);
 function update(v){
   const path=reprice(c,k,v),a=totals(path),b=totals(base),x=path[k];
   $('trial').value=v;$('out').textContent=v;
   $('down').disabled=!v;$('up').disabled=v===16;
   const accepted=x.trades.filter(r=>r.sold).map(r=>keepers[r.i]+'（'+grades[r.q]+'）');
   $('fork').innerHTML=`<p class="inset">第 ${k+1} 天，${accepted.length?accepted.join('、')+' 接受报价。':'无人接受报价。'}${k<5?'明天每艘出 '+path[k+1].bids[0]+' 枚。':''}</p>
   <p class="hint">每格左边是原来，右边是试算。盈亏指买家净收益。</p>
   ${table('天 报价 成交 好船 盈亏',path.map((y,j)=>{
     const u=totals([base[j]]),w=totals([y]);
     return [j+1,base[j].bids[0]+' → '+y.bids[0],...['sold','good','buyer'].map(z=>u[z]+' → '+w[z])];
   }),k)}
   <p>六天合计，好船 ${b.good} → <b>${a.good}</b> 艘，买家盈亏 ${signed(b.buyer)} → ${money(a.buyer)} 枚，双方合计 ${signed(b.surplus)} → ${money(a.surplus)} 枚。</p>`;
 }
 base.forEach((x,j)=>$('time'+j).onclick=()=>experiment(j,+$('trial').value));
 $('trial').oninput=()=>update(+$('trial').value);
 $('down').onclick=()=>update(+$('trial').value-1);$('up').onclick=()=>update(+$('trial').value+1);
 $('original').onclick=()=>update(base[k].bids[0]);$('back').onclick=()=>truth(k);
 update(p);
}
render();requestAnimationFrame(tick);
