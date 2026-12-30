const $=id=>document.getElementById(id);
const key='tide-mutual-v1';
const blank=seed=>({seed,plan:[],p:2,revealed:false});
function restore(){
 try{
   const {seed,plan,p,revealed}=JSON.parse(localStorage.getItem(key));
   if(validSeed(seed)&&validPlan(plan)&&ids.includes(p)&&typeof revealed==='boolean'&&
      (revealed?p===plan.at(-1):plan.length<seasons))return {seed,plan,p,revealed};
 }catch{}
 return blank(5);
}
let state=restore(),log,d,lastTick=0;
const icons=ids.map(i=>{
 const a=surface(52,52);
 useCanvas(a);shield(26,25,i,1);
 return a.toDataURL();
});
useCanvas($('seal'));shield(26,25,2,1);
const people=ids.map(i=>crewFace(i,true).toDataURL());
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function frame(t){
 paint($('art'),state.revealed?d.loans:d.offers,state.revealed?d.end:d.reserve,t);
}
function tick(ms){
 if(!reduced.matches&&ms-lastTick>80){frame(ms/1000);lastTick=ms}
 requestAnimationFrame(tick);
}
const rate=t=>Math.round(100*t.paid/t.due)+'%';
const signed=n=>n>0?'+'+n:String(n);
function table(labels,rows,highlight=-1){
 return '<table><thead><tr>'+labels.split(' ').map(n=>`<th>${n}</th>`).join('')+'</tr></thead><tbody>'+
 rows.map((r,i)=>`<tr class="${i===highlight?'mark':''}">${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
}
function stats(items){
 return '<div class="numbers">'+items.map(([name,n,bad])=>`<div><small>${name}</small><b class="${bad?'alert':''}">${n}</b></div>`).join('')+'</div>';
}
const action=(id,label,cls='')=>`<button id="${id}" class="${cls}">${label}</button>`;
const primary=(id,label)=>action(id,label,'primary');
const link=(id,label)=>action(id,label,'link');
const lossText=n=>n?`<span class="loss">${n}</span>`:0;
function openSheet(title,body){
 $('title').textContent=title;
 $('sheet').innerHTML=body;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function closeSheet(){$('modal').close()}
function render(){
 const {seed,plan,p,revealed}=state,n=plan.length;
 const done=n===seasons;
 log=run(seed,plan);
 d=revealed?log.at(-1):opening(seed,log,p);
 const a=totals(log);
 $('settings').textContent=`日历 ${seed} · 重开`;
 try{
   localStorage.setItem(key,JSON.stringify(state));
   $('save').textContent='已自动保存';
 }catch{$('save').textContent='仅本页保留进度'}
 $('clock').innerHTML=`<b>第 ${String(d.t).padStart(2,'0')} / 10 季</b>`+span(seasons).map(k=>`<i class="${k<n?'past':k===n?'now':''}"></i>`).join('');
 $('fund').textContent=`互保金 · ${a.end} 枚`;
 $('crew').innerHTML=d.offers.map(({i,options,far})=>{
   const l=d.loans?.[i],term=options[far];
   const line=l?(l.hit?`赔 ${l.paid} · 损 ${l.loss}`:'平安归港'):`出险 ${term.risk*10}%`;
   return `<button id="bank${i}"><img src="${people[i]}" alt=""><span><b>${keepers[i]}<span class="isle"> · ${islands[i]}</span></b><small class="${l?.hit?'hit':''}">${routes[far]} · ${line}</small></span><span class="arrow">›</span></button>`;
 }).join('');
 if(!revealed){
   const prices=['不收费 · 不赔付','每家 1 枚 · 赔一半','每家 1 枚 · 赔全额','近 1 远 3 · 赔全额'];
   const far=sum(d.offers.map(o=>o.far)),fees=sum(d.offers.map(o=>o.options[o.far].fee));
   $('desk').innerHTML=`<div class="spread"><h2>选择本季保单</h2><span class="hint">四家共用 · 点头像看选船理由</span></div>
    <div class="choices">${ids.map(i=>`<button id="plan${i}" aria-pressed="${p===i}"><img src="${icons[i]}" alt=""><span><b>${policies[i]}</b><small class="desc">${prices[i]}</small></span></button>`).join('')}</div><p class="hint goal">保费由掌柜付，赔款给储户。十季能保住多少存款？</p>`;
   $('report').innerHTML=`<div class="spread"><h2>出航前 · ${far} 家选远海</h2>${link('why','谁换了航线？')}</div>
    ${stats([['期初白贝',d.reserve],['本季保费','+'+fees],['可用互保金',d.reserve+fees]])}
    <p>${p?`掌柜预计本季兑现率为 <b>${rate(d.trust)}</b>。基金用完，余下的缺口由储户承担。`:'没有保险。遇险时，近湾储户损失 2 枚，远海储户损失 8 枚。'}</p>
    <div class="actions">${primary('sign','签单出航  ›')}${n<9?action('fast','按此跑完十季'):''}</div>`;
   ids.forEach(i=>$('plan'+i).onclick=()=>{
     state.p=i;render();$('plan'+i).focus({preventScroll:true});
   });
   $('why').onclick=preview;
   $('sign').onclick=()=>sign(false);
 }else{
   $('desk').innerHTML=`<div class="spread"><h2>第 ${n} 季 · ${policies[p]}</h2>${link('split',`海况 ${d.sea} / 10 · 查分账`)}</div>${breakdown(d)}`;
   const head=done?'十季结算':d.short?'互保金不足':d.gross?'风浪过后':'四船平安归港';
   $('report').innerHTML=`<div class="spread"><h2>${head}</h2><span class="tag">${done?'共 '+a.far+' 次远海':'下季预计兑现 '+rate(d.nextTrust)}</span></div>
    ${done?stats([['累计保费',a.fees],['实际赔付',a.paid],['储户损失',a.loss,a.loss]]):
       stats([['应赔白贝',d.due],['实际赔付',d.paid],['储户损失',d.loss,d.loss]])}
    <p>${done?`钱庄合计盈亏 <b>${signed(a.profit)}</b> 枚。${a.misses?`有 ${a.misses} 季未能足额赔付，首次在第 ${a.first} 季。`:'没有未兑现的理赔。'}`:
    `互保金 ${d.reserve} ＋ 保费 ${d.fees} − 实赔 ${d.paid} ＝ 结余 <b>${d.end}</b> 枚。${d.short?`少赔 ${d.short} 枚，以后不补。`:`储户累计损失 ${a.loss} 枚。`}`}</p>
    <div class="actions">${done?primary('finished','看同海况对照')+action('change','改签一季'):primary('next','下一季  ›')+(n<9?action('fast','按此跑完十季'):'')}</div>`;
   ids.forEach(i=>$('look'+i).onclick=()=>bank(d,i));
   $('split').onclick=()=>settlement(d);
   if(done){$('finished').onclick=compare;$('change').onclick=()=>fork(n-1)}
   else $('next').onclick=()=>{state.revealed=false;render()};
 }
 if($('fast'))$('fast').onclick=()=>sign(true);
 ids.forEach(i=>$('bank'+i).onclick=()=>bank(d,i));
 for(const id of ['undo','fork','receipt'])$(id).disabled=!n;
 frame(reduced.matches?1:lastTick/1000);
 document.body.dataset.ready='yes';
}
function sign(fast){
 do{state.plan.push(state.p)}while(fast&&state.plan.length<seasons);
 state.revealed=true;render();
}
function preview(){
 const options=ids.map(p=>opening(state.seed,log,p));
 openSheet('只换本季保单',`<p>四家先看保费和预计能兑现的保障，再决定把贷款交给哪条船。海况仍未揭晓。</p>`+
 table('保单 '+keepers.join(' ')+' 保费',options.map((a,i)=>[policies[i],...a.offers.map(o=>routes[o.far]),sum(a.offers.map(o=>o.options[o.far].fee))]),state.p)+
 `<p>点钱庄掌柜，查看已选「${policies[state.p]}」下两种航线的得分。</p>${bankButtons()}`);
 bindBanks(d);
}
const bankButtons=()=>'<div class="lineup">'+ids.map(i=>action('ask'+i,keepers[i])).join('')+'</div>';
function bindBanks(day){ids.forEach(i=>$('ask'+i).onclick=()=>bank(day,i))}
function bank(day,i){
 const o=day.offers[i],l=day.loans?.[i],q=day.trust.due;
 const score=x=>(x/(10*q)).toFixed(2);
 openSheet(`${keepers[i]} · ${islands[i]}钱庄`,`<h3>第 ${day.t} 季 · ${policies[day.plan]} · 选${routes[o.far]}</h3>
 <p>${o.options[0].score===o.options[1].score?'两边同分，我选近湾。':'我选得分高的航线。'} 这季我按 ${rate(day.trust)} 的兑现率估算保险能赔多少。</p>
 ${table('航线 出险 利息 保费 缺口 应保',o.options.map((x,j)=>[routes[j],x.risk*10+'%',x.gain,x.fee,x.hole,x.cover]),o.far)}
 ${table('航线 预期盈亏 客源代价 得分',o.options.map((x,j)=>[routes[j],(x.margin/10).toFixed(2),score(x.attrition),score(x.score)]),o.far)}
 <p class="hint">平安赚利息，遇险亏本金 2 枚，保费照付。我还在意来季的生意，储户预期每损失 1 枚，我就扣 1 分。得分按精确值比较。</p>
 ${l?`<p class="inset">海况 ${day.sea}，${l.hit?'遇险':'平安'}。本季盈亏 ${signed(l.profit)} 枚。储户缺口 ${l.gross} 枚，应赔 ${l.claim} 枚，实赔 ${l.paid} 枚，储户损失 ${l.loss} 枚。</p>`:''}
 ${bankButtons()}<div class="actions">${action('back',l?'查本季分账':'对照四种保单')}</div>`);
 bindBanks(day);
 $('back').onclick=l?()=>settlement(day):preview;
}
function breakdown(day){
 return table('钱庄 航线 缺口 应赔 实赔 储户损失',day.loans.map(l=>[link('look'+l.i,keepers[l.i]),routes[l.far],l.gross,l.claim,l.paid,lossText(l.loss)]));
}
function settlement(day){
 openSheet(`第 ${day.t} 季 · ${policies[day.plan]}`,`<p>海况 <b>${day.sea}</b>，四岛共用。海况不高于出险门槛就遇险。</p>
 ${table('掌柜 门槛 保费 遇险 盈亏',day.loans.map(l=>[keepers[l.i],l.risk,l.fee,l.hit?'是':'否',signed(l.profit)]))}
 <p>期初 ${day.reserve} ＋ 保费 ${day.fees} − 实赔 ${day.paid} ＝ 结余 ${day.end} 枚。</p>
 ${breakdown(day).replaceAll('id="look','id="ask')}
 <p class="inset">应赔 ${day.due}，实赔 ${day.paid}。储户承担未承保的 ${day.gross-day.due} 枚和少赔的 ${day.short} 枚，合计 ${day.loss} 枚。</p>
 <p>${day.short?`可用 ${day.available} 枚，按各家应赔额占比分配，先取整数，再按余数从大到小补一枚。同余数从${islands[(day.t-1)%4]}起，依表循环。`:''}预计兑现率从 ${rate(day.trust)} 变为 ${rate(day.nextTrust)}。${day.due?'':'本季没有应赔，沿用原值。'}</p>
 <div class="actions">${action('ledger','回账簿')}${action('edit','改签这一季')}</div>`);
 bindBanks(day);
 $('ledger').onclick=journal;$('edit').onclick=()=>fork(day.t-1);
}
const names=[...policies,'锁不保航线','锁分档航线'];
function changeText(before,after,unit='枚'){
 return before===after?`仍为 <b>${after}</b> ${unit}`:`从 ${before} ${unit}${before<after?'增至':'降至'} <b>${after}</b> ${unit}`;
}
function compare(){
 const n=log.length;
 if(!n)return preview();
 const values=controls(state.seed,n).map(totals),[none,,full,tier,base,cheap]=values;
 const rows=[totals(log),...values].map((a,i)=>[i?names[i-1]:'你的保单',a.far,a.fees,a.gross,a.paid,lossText(a.loss),a.end]);
 openSheet(`同海况对照 · 前 ${n} 季`,`<p>同一批船、同一组海况。前四种固定保单让钱庄各自重新选船，最后两行沿用指定航线，统一按全额互保结算。</p>
 ${table('方案 远海 保费 缺口 实赔 损失 结余',rows,0)}
 <h3>保险赔了多少，换船又改变多少？</h3>
 <p>沿用不投保时的航线，按全额互保收费赔付，储户损失${changeText(none.loss,base.loss)}。让钱庄自行选船，远海${changeText(none.far,full.far,'次')}，损失${changeText(base.loss,full.loss)}。</p>
 <h3>分档收费靠多收钱，还是靠换船？</h3>
 <p>从全额互保出发，换成分档时的航线，仍每家收 1 枚，损失${changeText(full.loss,cheap.loss)}。沿用这批船，远海改收 3 枚，损失${changeText(cheap.loss,tier.loss)}。</p>
 <p class="hint">远海按笔计，其余按白贝计。损失指储户缺口减实赔。锁航线只用来拆解差异，掌柜不能再改主意。</p>
 <div class="actions">${primary('try','试改一季')}${action('ledger','查账簿')}</div>`);
 $('try').onclick=()=>fork(n-1);
 $('ledger').onclick=journal;
}
function fork(k,p=state.plan[k]===3?2:3){
 const original=state.plan[k],candidate=state.plan.slice();
 candidate[k]=p;
 const revised=run(state.seed,candidate),a=totals(log),b=totals(revised);
 const opts=(labels,index)=>labels.map((s,i)=>`<option value="${i}" ${index===i?'selected':''}>${s}</option>`).join('');
 openSheet('改签一季 · 先试算',`<div class="row"><select aria-label="改签季节" id="season">${opts(log.map(x=>`第 ${x.t} 季 · ${policies[x.plan]}`),k)}</select>改为<select aria-label="替代保单" id="newPolicy">${opts(policies,p)}</select></div>
 <p>只改这一季，保留其余已签保单和全部海况。重算后续选船和理赔，目前仍保留原账。</p>
 ${stats([['远海变化',signed(b.far-a.far)],['保费变化',signed(b.fees-a.fees)],['储户损失变化',signed(b.loss-a.loss),b.loss>a.loss]])}
 <p class="hint">共 ${log.length} 季。每格左边是原账，右边是试算。</p>
 ${table('季 远海 保费 实赔 损失 结余',revised.map((x,j)=>[j+1,...['far','fees','paid','loss','end'].map(s=>log[j][s]+' → '+x[s])]),k)}
 <div class="actions">${primary('apply','采用改签')}${action('cancel','保留原账')}</div>`);
 $('season').onchange=()=>fork(+$('season').value);
 $('newPolicy').onchange=()=>fork(k,+$('newPolicy').value);
 $('apply').disabled=p===original;
 $('apply').onclick=()=>{
   state.plan=candidate;
   if(state.revealed)state.p=candidate.at(-1);
   closeSheet();render();
 };
 $('cancel').onclick=closeSheet;
}
function journal(){
 const a=totals(log);
 openSheet(`日历 ${state.seed} · 互保账簿`,`<p>初始 ${initial} ＋ 累计保费 ${a.fees} − 累计赔付 ${a.paid} ＝ 余额 <b>${a.end}</b> 枚。</p>
 ${log.length?table('季 保单 海况 保费 应赔 实赔 损失 余额',log.map((x,i)=>[x.t,link('day'+i,policies[x.plan]),x.sea,x.fees,x.due,x.paid,lossText(x.loss),x.end])):'<p>还没有签单。选好保单，点「签单出航」揭晓海况。</p>'}
 <p class="hint">每季新收 48 枚存款。${log.length?'点保单查四岛明细。':''}没有应赔时，钱庄继续采用上次的兑现率。</p>
 ${stats([['钱庄盈亏',signed(a.profit)],['少赔总额',a.short],['储户损失',a.loss,a.loss]])}
 ${log.length?`<div class="actions">${primary('test','同海况对照')}${action('export','导出 JSON')}</div>`:''}`);
 log.forEach((x,i)=>$('day'+i).onclick=()=>settlement(x));
 if(log.length){
   $('test').onclick=compare;
   $('export').onclick=()=>download(new Blob([JSON.stringify({version:1,seed:state.seed,policies,plan:state.plan,log,total:a,
     controls:controls(state.seed,log.length).map((r,i)=>({name:names[i],routes:decisions(r),total:totals(r)}))},null,2)],{type:'application/json'}),'json');
 }
}
function rules(){
 openSheet('怎样经营互保社',`<h3>十季里，能保住多少存款？</h3>
 <p>你替四岛选统一保单。每季四家钱庄各收 12 枚白贝存款，另有本金 2 枚，挑一条船贷出 12 枚。点头像查看掌柜如何选船。切换保单可以预演，签单后才揭晓海况。</p>
 <h3>远海利息高，出险代价也大</h3>
 <p>平安归来，近湾赚 2 枚，远海赚 5 至 8 枚。遇险只能收回 8 或 2 枚，掌柜再赔上 2 枚本金，储户仍缺 2 或 8 枚。四岛共用一个 1 到 10 的海况数，越小越险。门槛为 3，出险率就是 30%。</p>
 <h3>钱给储户，掌柜为什么改变主意？</h3>
 <p>掌柜从预期盈亏扣掉储户预计损失，怕客人以后离开。保费由掌柜另付。基金起始 12 枚，先收保费，再赔储户。钱不够就按应赔额比例分，少赔部分不再补发。全额指承保范围。</p>
 <p>掌柜起初相信基金会足额赔付，以后用最近一次有应赔时的实赔比例估算。每季钱庄重新开账，只有互保金和这个比例延续。</p>
 <h3>如何做对照</h3><p>「按此跑完十季」会沿用当前保单。签过一季就能在「对照」里锁定航线，或在「改签对比」里试改一季。账簿可以查历季分账并导出。切换日历会换一组利息、风险和海况。</p>`);
}
function settings(){
 openSheet('开启新日历',`<p>同一编号会复现相同海况和航线条件。开始后替换当前进度。</p>
 <div class="lineup">${action('first','5 号 · 四岛同险')}${action('second','89 号 · 另一种结局')}</div>
 <label>日历编号　<input type="number" id="seed" min="1" max="9999" value="${state.seed}" required></label>
 <div class="actions">${primary('reset','从第一季开始')}${action('cancel','取消')}</div>`);
 $('first').onclick=()=>$('seed').value=5;
 $('second').onclick=()=>$('seed').value=89;
 $('cancel').onclick=closeSheet;
 $('reset').onclick=()=>{
   if(!$('seed').reportValidity())return;
   state=blank(+$('seed').value);closeSheet();render();
 };
}
function download(blob,ext){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=`群岛互保社-${state.seed}-${log.length}季.${ext}`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function receipt(){
 const a=totals(log),day=log.at(-1);
 const c=surface(1080,938),scene=surface(W,H);
 paint(scene,day.loans,day.end,1.2);
 useCanvas(c);
 const text=(s,x,y,size,col=navy,align='left')=>{
   ctx.fillStyle=col;ctx.font=`bold ${size}px "Noto Sans CJK SC", sans-serif`;
   ctx.textAlign=align;ctx.fillText(s,x,y);
 };
 rect(0,0,1080,938,'#143449');rect(14,14,1052,910,brass);rect(18,18,1044,902,'#143449');
 text('群岛互保社',54,84,46,cream);text(`日历 ${state.seed}   /   已结 ${log.length} 季`,1022,82,28,cream,'right');
 ctx.drawImage(scene,20,113,1040,263);
 rect(20,376,1040,542,'#fff1cc');
 const green='#08655f',red='#b73925';
 text(`储户损失  ${a.loss} 枚`,56,449,42,red);
 text(`实赔 ${a.paid}　保费 ${a.fees}　结余 ${a.end}`,1018,446,31,green,'right');
 text('每季缺口   /   白贝',56,525,25);
 rect(710,501,28,27,green);text('已赔付',748,525,24);rect(870,501,28,27,red);text('储户承担',908,525,24);
 rect(60,784,960,3,navy);
 const labels=['不保','半额','全额','分档'];
 for(const [i,x] of log.entries()){
   const mid=108+96*i;
   rect(mid-28,784-6*x.paid,56,x.paid*6,green);
   rect(mid-28,784-6*x.gross,56,x.loss*6,red);
   text(x.gross,mid,774-6*x.gross,24,navy,'center');
   text('第'+x.t+'季',mid,821,22,navy,'center');text(labels[x.plan],mid,856,22,deep,'center');
 }
 text(`共 ${a.far} 次远海   ·   钱庄盈亏 ${signed(a.profit)} 枚   ·   ${a.misses} 季未足额赔付`,540,896,24,green,'center');
 c.toBlob(blob=>download(blob,'png'));
}
$('close').onclick=closeSheet;
$('journal').onclick=$('fund').onclick=journal;
$('help').onclick=rules;
$('compare').onclick=compare;
$('fork').onclick=()=>fork(log.length-1);
$('settings').onclick=settings;
$('receipt').onclick=receipt;
$('undo').onclick=()=>{state.p=state.plan.pop();state.revealed=false;render()};
render();
requestAnimationFrame(tick);
