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


const key='red-seal-30-v1';
const label=i=>(i+1)+' 号'+names[i];
const ids=a=>a.map(i=>i+1).join('、')||'无';
const fakeIds=m=>ids(ordinary.filter(i=>claim(m,i)));
const fmt=x=>String(Math.round(x*100)/100);
const percent=(a,b)=>fmt(100*a/b)+'%';
const plus=x=>(x>0?'+':'')+fmt(x);
const bind=(id,fn)=>$(id).onclick=fn;
const stateName=(m,i)=>drug(i)?'真药':claim(m,i)?'冒报':'缴费';
const tie=p=>p.hold?'平手照旧':'平手如实';
const values=p=>p.mixed?'分货估价':'每分钟 1 贝';
const when=late=>late?`晚 ${late} 分`:'准时';
const starting=[0,1,3,63];
let p=policy(),start=3,chosen=1,current,frameTime=0,mission=0,rosters=missions.map(()=>[2,2,2,2]);
try{
 const g=JSON.parse(localStorage.getItem(key));
 if(g&&goodPolicy(g.p)&&valid(g.start,0,63)&&valid(g.chosen,0,7)&&valid(g.mission,0,2)&&
   Array.isArray(g.rosters)&&g.rosters.length===3&&g.rosters.every((a,i)=>schedule(i,a))){
   ({p,start,chosen,mission,rosters}=g);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({p,start,chosen,mission,rosters}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function apply(q=p,m=start){
 p=q;start=m;hide();refresh();
}
function dial(id,title,max,unit){
 return `<div class="dial"><label for="${id}">${title} <b id="${id}Val"></b> ${unit}</label>
 <button id="${id}Down" aria-label="减少${title}">−</button>
 <input type="range" id="${id}" value="0" min="0" max="${max}" step="1">
 <button id="${id}Up" aria-label="增加${title}">＋</button></div>`;
}
function setDial(id,n){
 $(id).value=n;$(id+'Val').textContent=n;
 $(id+'Down').disabled=!n;$(id+'Up').disabled=n===+$(id).max;
}
function activate(id,change){
 const el=$(id);
 el.oninput=()=>change(+el.value);
 bind(id+'Down',()=>change(+el.value-1));bind(id+'Up',()=>change(+el.value+1));
}
function selected(id,active){
 $(id).setAttribute('aria-pressed',active);$(id).classList.toggle('chosen',active);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function draw(t=0){
 const a=$('art'),wide=innerWidth>700,w=wide?800:432;
 if(a.width!==w){a.width=w;a.height=wide?244:335}
 for(const i of fleet){
   const b=$('boat'+i);
   b.style.left=((i%(wide?8:4)+.5)*(wide?12.5:25))+'%';
   b.style.top=(wide?91.2:i<4?62.4:94.6)+'%';
 }
 pier(a,current.m,chosen,t);
}
function frame(ms){
 if(reduced.matches)return;
 if(ms-frameTime>=60&&!document.hidden&&!$('modal').open){frameTime=ms;pier($('art'),current.m,chosen,ms/1000)}
 requestAnimationFrame(frame);
}
function motion(){if(reduced.matches)draw();else requestAnimationFrame(frame)}
window.addEventListener('resize',()=>draw());
reduced.onchange=motion;
function mount(){
 useCanvas($('seal'));rect(2,2,48,48,ink);rect(4,4,44,44,honey);rect(6,6,40,40,scarlet);
 rect(10,10,32,32,ivory);rect(12,12,28,28,scarlet);
 rect(16,17,20,3,ivory);rect(17,20,3,15,ivory);rect(25,14,3,24,ivory);
 rect(18,24,17,3,ivory);rect(33,24,3,11,ivory);rect(19,32,17,3,ivory);
 $('pins').innerHTML=fleet.map(i=>button('boat'+i,'','pin')).join('');
 for(const i of fleet)bind('boat'+i,()=>{chosen=i;refresh()});
 $('dials').innerHTML=dial('slots','最多查',8,'艘')+dial('fine','加罚',48,'贝');
 for(const id of ['slots','fine'])activate(id,n=>{p={...p,[id]:n};refresh()});
 $('presets').innerHTML=starting.map(m=>button('seed'+m,(volume(m)-2)+' 艘')).join('');
 for(const m of starting)bind('seed'+m,()=>apply(p,m));
}
function reason(i,r){
 if(drug(i))return `两艘急药必须申报。航行 18 分，核单 ${r.n} 分，开箱 ${r.draw} 分。合计 <b>${r.minutes} 分</b>，时限 22 分。`;
 const c=choice(p,r.m,i),time=c.extra*value(p,i);
 const amount=fmt(c.sample*(toll+p.fine)/c.n);
 const gain=c.top===0?'两种一样划算':c.top>0?'冒报净赚 '+fmt(c.top/c.n)+' 贝':'冒报净亏 '+fmt(-c.top/c.n)+' 贝';
 return `冒报省 14 贝，多等折合 ${time} 贝，平均补缴和罚款 ${amount} 贝。<b class="${c.wants?'neg':'pos'}">${gain}。</b>`;
}
function refresh(){
 current=resolve(p,start);
 const r=current,m=r.m;
 $('metrics').innerHTML=`<span>最终冒报<b class="${r.fakes?'bad':'good'}">${r.fakes} / 6</b></span>
 <span>每单抽中率<b>${percent(r.draw,r.n)}</b></span><span>预计查获<b>${fmt(r.hits)} 艘</b></span>
 <span>药船抵港<b class="${r.late?'bad':'good'}">${when(r.late)}</b></span>`;
 for(const i of fleet){
   const b=$('boat'+i);
   b.innerHTML=`${i+1} ${names[i]}<small class="${drug(i)?'real':claim(m,i)?'fake':'paid'}">${stateName(m,i)}</small>`;
   b.title=goods[i%4]+' · '+stateName(m,i);b.setAttribute('aria-pressed',chosen===i);
   b.setAttribute('aria-label',label(i)+b.title);
 }
 setDial('slots',p.slots);setDial('fine',p.fine);
 $('tag').textContent=tie(p)+' · '+values(p);
 $('initial').textContent=(volume(start)-2)+' 艘';
 for(const k of starting)selected('seed'+k,k===start);
 $('who').textContent=label(chosen)+' · '+goods[chosen%4]+' · '+stateName(m,chosen);
 $('reason').innerHTML=reason(chosen,r);
 $('carry').disabled=m===start;
 $('log').textContent=`申报回放 · ${r.trace.length-1} 步`;
 draw(frameTime/1000);save();
}

function settings(){
 show('推演设置',`<h3>两种选择的收益相同</h3>
 <div class="actions">${button('truth','改回如实')+button('hold','维持原报')}</div>
 <p>试试查 2 艘、罚 38 贝、6 艘冒报开局。第一位船长恰好打平，两种处理会给出不同结果。</p>
 <h3>多等一分钟，值多少贝？</h3>
 <div class="actions">${button('uniform','每分钟 1 贝')+button('mixed','按货物估价')}</div>
 <p>分货估价时，木材每分钟 1 贝、邮件 2 贝、鲜鱼 4 贝。真药必须申报，不能改口。</p>
 <div class="actions">${primary('confirm','应用设置')}</div>`);
 let q={...p};
 function mark(){
   for(const [a,b,x] of [['truth','hold','hold'],['uniform','mixed','mixed']]){
     selected(a,!q[x]);selected(b,q[x]);bind(a,()=>{q[x]=false;mark()});bind(b,()=>{q[x]=true;mark()});
   }
 }
 mark();bind('confirm',()=>apply(q));
}
function editor(){
 let m=start;
 show('自选初报名单',`<p>点选起初打算冒充药船的普通船。1 号和 5 号本就运药，一定会申报。</p>
 <div id="grid" class="actions">${ordinary.map(i=>button('flip'+i,label(i))).join('')}</div>
 <p id="summary" class="inset"></p><div class="actions">${button('empty','全部清空')+primary('submit','开始推演')}</div>`);
 function mark(){
   for(const i of ordinary)selected('flip'+i,claim(m,i));
   $('summary').textContent=`开局冒报 ${volume(m)-2} 艘，共有 ${volume(m)} 份急药单。`;
 }
 mark();
 for(const i of ordinary)bind('flip'+i,()=>{m^=bit(i);mark()});
 bind('empty',()=>{m=0;mark()});bind('submit',()=>apply(p,m));
}
function inspect(){
 const i=chosen,r=current;
 if(drug(i)){
   show(label(i)+' · 真药',`<p>急药必须挂红旗，验明也免单。与所有货船一起出发。</p>
   <p class="inset">${reason(i,r)}</p><p>若六艘普通船都如实申报，两艘药船将在第 ${duration(p,2)} 分钟抵港。</p>${button('cargoBook','查看全船账本')}`);
   bind('cargoBook',ledger);return;
 }
 const c=choice(p,r.m,i),t=duration(p,c.n),expected=c.sample*(toll+p.fine)/c.n,v=value(p,i);
 show(label(i)+' · '+goods[i%4],`<p>其余七艘保持最终申报不变。${names[i]}每等一分钟，折合 ${v} 贝。</p>`+
 table('申报 药单 用时 平均缴款 总成本',[
   ['如实',c.n-1,(t-c.extra)+' 分',14,(t-c.extra)*v+14],
   ['冒报',c.n,t+' 分',fmt(expected),fmt(t*v+expected)]
 ],+c.isFalse)+`<div class="inset">${reason(i,r)}</div>
 <p>若冒报，抽中率要把自己也算进去。${c.n} 份药单抽 ${c.sample} 份，抽中需补缴 14 贝并加罚 ${p.fine} 贝。</p>
 <p>冒报的期望净收益为 14 − ${c.extra} × ${v} − ${c.sample}/${c.n} × ${toll+p.fine} ≈ <b>${plus(c.top/c.n)} 贝</b>。</p>
 <p class="hint">绿色为当前选择。表中总成本按全程计，显示值最多保留两位小数。${tie(p)}。</p>${button('cargoBook','查看全船账本')}`);
 bind('cargoBook',ledger);
}
function ledger(){
 const r=current;
 show('收支账本 · 每航平均',`<div class="inset">${r.n} 份急药单，抽 ${r.draw} 份。港口平均收 ${fmt(r.revenue)} 贝，其中包括补缴和罚款。</div>`+
 table('船号 货物 初报 最终 平均缴款 冒报净利',fleet.map(i=>{
   const c=drug(i)?null:choice(p,r.m,i);
   return [link('inspect'+i,(i+1)+' '+names[i]),goods[i%4],stateName(start,i),stateName(r.m,i),
     drug(i)?0:!c.isFalse?toll:fmt(r.draw*(toll+p.fine)/r.n),c?plus(c.top/c.n):'—'];
 }),chosen)+`<p class="hint">净利按其余船不改口时，自身冒报相对如实能省的贝数计算，已扣等候成本。点船名验算。</p>
 <div class="actions">${button('seeOdds','看抽签分布')+primary('tryDraw','抽签验货')}</div>`);
 for(const i of fleet)bind('inspect'+i,()=>{chosen=i;refresh();inspect()});
 bind('seeOdds',odds);bind('tryDraw',lottery);
}
function odds(){
 const r=current,rows=distribution(p,r.m);
 show('抽签分布 · 不放回',`<p>${r.n} 份药单抽 ${r.draw} 份，一共 ${rows[0].total} 种等可能的组合。普通缴费船不参加抽签。</p>`+
 table('查获冒报 组合数 概率 港口实收',rows.map(x=>[x.hits+' 艘',x.ways,percent(x.ways,x.total),x.paid+' 贝']))+
 `<p class="inset">长期平均每航查获 ${fmt(r.hits)} 艘，港口实收平均 ${fmt(r.revenue)} 贝。每次抽签只能查获整数艘。</p>
 <p>每艘冒报被查到的概率都是 ${r.draw}/${r.n}。各船抽中与否相互关联，抽完一份后不会把它放回。</p>${primary('again','抽签验货')}`);
 bind('again',lottery);
}
function lottery(){
 const r=current,draws=tickets(p,r.m),draw=draws[Math.floor(Math.random()*draws.length)];
 const {checked,caught,normal,back,fines,paid}=draw;
 show('开箱验货 · 查获 '+caught.length+' 艘',`<div class="inset">${r.draw?'抽到 '+ids(checked)+' 号船。':'今夜没有安排查验。'}${caught.length?ids(caught)+' 号冒报被查获。':'本次没有查到冒报。'}</div>`+
 table('船名 实货 申报 查验 实缴',fleet.map(i=>{
   const hit=caught.includes(i);
   return [label(i),goods[i%4],claim(r.m,i)?'急药':goods[i%4],hit?'<b class="neg">查获</b>':checked.includes(i)?'真药':
     claim(r.m,i)?'未抽中':'—',hit?toll+p.fine:claim(r.m,i)?0:toll];
 }))+
 `<p>普通缴费 ${normal} 贝，补缴 ${back} 贝，罚款 ${fines} 贝。<b>实收 ${paid} 贝</b>，平均每航 ${fmt(r.revenue)} 贝。</p>
 <p class="hint">重新抽签使用相同的最终名单，结果不会反馈到船长的决策中。</p>
 <div class="actions">${button('odds','全部可能')+primary('again','再抽一次')}</div>`);
 bind('odds',odds);bind('again',lottery);
}
function logBook(j){
 const {trace}=current,k=trace.length-1,{m,next}=trace[j],n=volume(m);
 const detail=next?`下一步，${label(next.i)}${next.isFalse?'撤回冒报':'改报急药'}。${next.top?'能省 '+fmt(Math.abs(next.top)/next.n)+' 贝。':'收益持平，按约定改为如实。'}`:
   '名单稳定。按当前平手规则，没有船长要改口。';
 show('申报回放 · 第 '+j+' / '+k+' 步',`<p>冒报船号　<b>${fakeIds(m)}</b>　·　${n} 份药单，抽 ${count(p,n)} 份</p><div class="inset">${detail}</div>
 <div class="spread">${button('prev','上一步')}<b>${n-2} 艘冒报</b>${button('next','下一步')}</div>`+
 table('船名 当前 若冒报抽中率 净利 想改成',ordinary.map(i=>{
   const c=choice(p,m,i);
   return [label(i),stateName(m,i),c.sample+'/'+c.n,plus(c.top/c.n),c.isFalse===c.wants?'—':c.wants?'冒报':'如实'];
 }),next?ordinary.indexOf(next.i):-1)+`<p class="hint">净利是冒报相对如实的预期收益，单位为贝。每步选改口获益最多的一艘，同分选小船号。表中绿色为下一艘。</p>${button('branch','用这一步作开局')}`);
 $('prev').disabled=j===0;$('next').disabled=j===k;
 bind('prev',()=>logBook(j-1));bind('next',()=>logBook(j+1));bind('branch',()=>apply(p,m));
}
function limits(){
 const rows=bounds(p);
 show('查多少才够？',`<p>每行固定查验名额，求目标所需的最低加罚金额。点击数值就能试。当前为${tie(p)}、${values(p)}。</p>`+
 table('名额 维持如实 扭转全冒报 如实严格更优',rows.map(r=>[r.slots+' 艘',...['first','clear','strict'].map(k=>
   r[k]===null?'—':link(k+r.slots,r[k]+' 贝'))]),p.slots)+
 `<p class="hint">横线表示 0 至 48 贝内无解。点击第一列金额从全员如实开始，其余两列从六艘冒报开始。</p>
 <p><b>维持如实</b>　没人冒报时，第一艘没有改口的动力。</p>
 <p><b>扭转全冒报</b>　起初六艘都冒报，经过逐船调整，最后无人冒报。</p>
 <p><b>如实严格更优</b>　无论其他船怎么申报，每艘普通船冒报都严格吃亏。等候代价和抽中率均随药单增多而不增，所以只需检验最拥挤时。</p>
 ${button('toLab','比较不同开局')}`);
 for(const r of rows)for(const k of ['first','clear','strict']){
   if(r[k]!==null)bind(k+r.slots,()=>apply({...p,slots:r.slots,fine:r[k]},k==='first'?0:all));
 }
 bind('toLab',lab);
}
function lab(){
 const r=stability(p);
 const groups=seq(7).map(k=>{
   const rows=seq(64).filter(m=>volume(m)===k+2).map(m=>resolve(p,m));
   const outcomes=[...new Set(rows.map(x=>x.fakes))].sort((a,b)=>a-b);
   return [link('group'+k,k+' 艘'),rows.length,rows.filter(x=>!x.m).length,outcomes.join('、')];
 });
 show('同一条查验令，不同开局',`<p>查 ${p.slots} 艘、加罚 ${p.fine} 贝。${tie(p)}，${values(p)}。六艘船各有两种初报，共 64 种。</p>
 <div class="inset">${r.honest} 种开局最终无人冒报。全员如实时起步，最终冒报 ${r.clean} 艘。六艘冒报时起步，最终冒报 ${r.crowd} 艘。</div>
 <div id="ranks">${r.fixed.map((v,j)=>`<span style="width:${v.basin/64*100}%;background:${!v.m?'#157965':j%2?'#bd452b':'#e69237'}"></span>`).join('')}</div>`+
 table('开局冒报 开局数 最终全诚实 最终冒报数',groups,volume(start)-2)+
 `<p class="hint">点开局数量查看具体名单。绿条表示最后都如实的开局占比。这里只计数，没有假定每种开局出现的概率。</p>
 <h3>最后可能留下的名单</h3>`+
 table('冒报船号 来自几种开局 全员严格偏好',r.fixed.map(v=>[fakeIds(v.m),v.basin,v.strict?'是':'有平手']),r.fixed.findIndex(v=>v.m===current.m))+
 `<div class="actions">${button('threshold','最低罚款')+button('seeReplay','回放当前开局')}</div>`);
 for(const k of seq(7))bind('group'+k,()=>group(k));
 bind('threshold',limits);bind('seeReplay',()=>logBook(0));
}
function group(k){
 const rows=seq(64).filter(m=>volume(m)===k+2).map(m=>resolve(p,m));
 show(k+' 艘冒报开局',`<p>点初报船号，回港试这一组。</p>`+
 table('开局冒报船号 最终冒报船号 改口次数',rows.map(r=>[link('choose'+r.start,fakeIds(r.start)),fakeIds(r.m),r.trace.length-1]),rows.findIndex(r=>r.start===start))+
 button('back','回到对照'));
 for(const r of rows)bind('choose'+r.start,()=>apply(p,r.start));
 bind('back',lab);
}

function shifts(){
 const id=mission,task=missions[id],slots=rosters[id];
 show('四潮值班 · '+(id+1)+' / 3',`<div class="actions">${missions.map((x,i)=>button('task'+i,x.name)).join('')}</div>
 <p>第一潮六艘都冒报。此后沿用上一潮的最终名单。每个预订名额消耗 1 个班次，未用完也计。四潮的药船都要在 22 分钟内抵港。</p>
 <p class="hint">本关${task.hold?'平手照旧':'平手如实'}，每分钟 1 贝。加罚金额已定，拖动滑块分配名额。</p>
 ${task.fines.map((f,i)=>dial('tide'+i,`第${i+1}潮 · 罚${f}贝`,8,'席')).join('')}
 <div id="score" class="inset"></div><div id="plan"></div>
 <p class="hint">点潮次可在主画面查看该潮的申报过程。值班表独立保存。</p>
 <div class="actions">${button('restart','重排本关')+primary('advance',id===2?'回到港口':'下一关')}</div>`);
 missions.forEach((_,i)=>{
   selected('task'+i,id===i);bind('task'+i,()=>{mission=i;shifts()});
 });
 function recount(){
   const r=schedule(id,slots);
   slots.forEach((n,i)=>setDial('tide'+i,n));
   $('score').innerHTML=`<b class="${r.win?'pos':'neg'}">${r.win?'值班成功':r.cost>task.budget?'超出预算':'待调整'}</b>　班次 ${r.cost} / ${task.budget}　准时 ${r.on} / 4 潮`;
   $('plan').innerHTML=table('潮次 开局冒报 最终冒报 开箱 抵港',r.days.map((d,i)=>[link('day'+i,'第 '+(i+1)+' 潮'),volume(d.start)-2,d.fakes,d.draw,
     `<b class="${d.late?'neg':'pos'}">${d.minutes} 分</b>`]));
   r.days.forEach((d,i)=>bind('day'+i,()=>apply(policy(slots[i],task.fines[i],task.hold),d.start)));
   $('advance').disabled=!r.win;save();
 }
 for(const i of seq(4))activate('tide'+i,n=>{slots[i]=n;recount()});
 bind('restart',()=>{slots.fill(2);recount()});
 bind('advance',()=>{if(id===2)hide();else{mission++;shifts()}});
 recount();
}
function guide(){
 show('玩法 · 谁在冒充药船？',`<h3>先改开局，看看谁改口</h3>
 <p>红旗表示申报急药，船上画的是实货。1 号和 5 号必须申报。另六艘普通船可以如实缴 14 贝，也可冒充药船申请免费。你能看见实货，但查验员只按药单抽签。</p>
 <p class="inset">保留查 2 艘、罚 12 贝，分别点「1 艘」和「2 艘」开局，再点「申报回放」。同一条查验令，两种开局的结局相同吗？</p>
 <h3>船长先算账，港口后抽签</h3>
 <p>八艘结伴出航。航行 18 分钟，每份药单核对 1 分钟，每次开箱再加 1 分钟。八艘都等查完才走，急药到港时限 22 分钟。</p>
 <p>从所有药单中等概率、不放回抽查，最多查到药单总数。查实冒报要补缴 14 贝并另付罚款。真药始终免单。开箱必能辨明实物。</p>
 <p>每位船长权衡省下的费用、多等的时间和预期补罚。每步选改口预期获益最大的一艘，同分先选小船号。没有人想改口时才抽签。默认打平就如实，可在「推演设置」更改。</p>
 <p>改查验令时会从选定的初报重新推演。要保留已经取得的效果，先点「沿用最终名单」。点「值班」试试四潮共用一笔人手预算。</p>
 <div class="actions">${button('demo1','1 艘冒报开局')+button('demo2','2 艘冒报开局')}</div>`);
 bind('demo1',()=>apply(policy(),1));bind('demo2',()=>apply(policy(),3));
}
function download(blob,file){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function exportData(){
 const data={version:1,names,goods:fleet.map(i=>goods[i%4]),ordinary,toll,deadline,sailing,
   note:'船号从 0 开始。m 的低六位按 ordinary 顺序标记冒报。top/n 是冒报期望净收益，phi 按 1680 倍计。',
   p,current,distribution:distribution(p,current.m),tickets:tickets(p,current.m),stability:stability(p),bounds:bounds(p),
   missions,rosters,schedules:rosters.map((a,i)=>schedule(i,a))};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'customs.json');
}
function poster(){
 const card=surface(1080,1070),a=surface(800,244),deep='#251f3c';
 pier(a,current.m,-1,0);useCanvas(card);
 const write=(x,y,str,size,c=deep,align='left')=>{
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(str,x,y);
 };
 rect(0,0,1080,1070,deep);rect(24,24,1032,1022,honey);rect(28,28,1024,1014,'#ffefca');
 write(61,107,'红印验货所',56);write(1010,98,`查 ${p.slots} 艘　加罚 ${p.fine} 贝`,32,scarlet,'right');
 ctx.imageSmoothingEnabled=false;ctx.drawImage(a,40,140,1000,305);
 write(64,506,'同一查验令，不同开局',35);
 write(1008,502,tie(p)+' · '+values(p),26,'#8e432d','right');
 const cols=[77,352,533,737,933];
 function row(y,data,color){
   data.forEach((v,i)=>write(cols[i],y,v,28,color,i?'center':'left'));
 }
 rect(54,540,972,60,deep);row(581,['开局冒报','最终冒报','抽中率','平均查获','药船抵港'],milk);
 [start,...starting].forEach((m,i)=>{
   const r=resolve(p,m);
   if(i%2===0)rect(54,601+60*i,972,59,i?'#f6dca6':'#b1e2cb');
   row(641+i*60,[(i?'':'当前 · ')+(volume(m)-2)+' 艘',r.fakes+' 艘',percent(r.draw,r.n),fmt(r.hits)+' 艘',when(r.late)],i?deep:'#04534d');
 });
 write(69,953,`64 种初报名单中，有 ${stability(p).honest} 种最终无人冒报。药船时限为 22 分钟。`,25);
 write(69,1007,'INSTANT CREATIVE LAB     /     30     ·     双湾港',21,'#76443b');
 card.toBlob(blob=>download(blob,'customs.png'));
}
mount();
for(const [id,fn] of Object.entries({close:hide,options:settings,edit:editor,inspect,lottery,book:ledger,
   log:()=>logBook(0),limits,lab,shift:shifts,help:guide,carry:()=>apply(p,current.m),
   reset:()=>{chosen=1;apply(policy(),3)},json:exportData,poster}))bind(id,fn);
refresh();motion();document.body.dataset.ready='yes';
