const $=id=>document.getElementById(id),bind=(id,fn)=>$(id).onclick=()=>fn();
const btn=(id,label,style='')=>`<button id="${id}" class="${style}">${label}</button>`;
const link=(id,label)=>btn(id,label,'link');
const actions=(...buttons)=>`<div class="actions">${buttons.join('')}</div>`;
const fmt=(x,n=2)=>String(Number(x.toFixed(n))),pct=x=>fmt(x*100)+'%';
const table=(head,rows,mark=-1)=>'<table><thead><tr>'+head.split(' ').map(x=>`<th>${x}</th>`).join('')+'</tr></thead><tbody>'+
 rows.map((row,i)=>`<tr class="${i===mark?'mark':''}">${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
function show(title,body){
 $('title').textContent=title;$('sheet').innerHTML=body;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function hide(){$('modal').close()}

const key='north-cape-replay-39-v1',short=v=>names[v][0];
const note=s=>`<p class="note">${s}</p>`,inset=s=>`<div class="inset">${s}</div>`;
const signed=x=>(x>=.005?'+':'')+fmt(x);
const tabs=(z,labels)=>'<div class="tabs">'+labels.map((s,i)=>btn('tab'+i,s,i===z?'main':'')).join('')+'</div>';
const desc=q=>`${q.tickets} 张券 · 电费 ${q.cost} 分 · 新声准确率 ${q.quality}% · 回声 ${q.echo}%`;
const countText=a=>a.k===0||a.k===10?'十塔全报'+(a.k?'西':'东')+'，初听报'+short(a.ear):`${a.k} 塔报西，${10-a.k} 塔报东，初听报${short(a.ear)}`;
const rulesHelp=['不复听，用灯塔和初听选湾。','只要还有券，每夜都复听。','有券且今晚的增益高于电费就听。','有券且增益高于电费与留券价值之和才听。'];
let q={...defaults},book=example,mode=3,orders=[],pending=false,task=-1,done=[false,false,false];
let m,game,row,last=0;
try{
 const o=JSON.parse(localStorage.getItem(key));
 if(o&&allowed(o.q)&&valid(o.mode,0,3)&&valid(o.task,-1,2)&&Array.isArray(o.done)&&
   o.done.length===3&&o.done.every(x=>typeof x==='boolean')){
   play(plan(o.q),o.book,o.orders,o.pending);
   ({q,book,mode,orders,pending,task,done}=o);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({q,book,mode,orders,pending,task,done}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function start(b=book,c=q,n=0,i=mode,j=-1){
 hide();book=b;q={...c};mode=i;task=j;pending=false;
 orders=n?auto(plan(q),b,i,n):[];update();
}
function listen(){
 if(!game.next||pending||!row.b)return;
 hide();pending=true;update();
}
function search(v){
 if(!game.next)return;
 hide();orders.push([+pending,v]);pending=false;update();
}
function undo(){
 if(pending)pending=false;
 else if(orders.length)pending=!!orders.pop()[0];
 update();
}
function next(){
 if(!game.next){report();return}
 if(!pending&&use(mode,row.a,row.shadow))listen();
 else search(row.side);
}
function fast(){
 if(!game.next){lab();return}
 orders=auto(m,book,mode,12,orders,pending);pending=false;update();
}
const small=matchMedia('(max-width:600px)'),still=matchMedia('(prefers-reduced-motion:reduce)');
function scene(t){
 const w=small.matches?408:700,c=$('sea');
 if(c.width!==w){c.width=w;c.height=w===408?156:170}
 paint(c,row,t);
}
function tick(t){
 if(still.matches)return;
 if(t-last>95&&!document.hidden&&!$('modal').open){last=t;scene(t/1000)}
 requestAnimationFrame(tick);
}
function motion(){if(still.matches)scene(0);else requestAnimationFrame(tick)}
small.onchange=()=>scene(0);still.onchange=motion;
function timeline(){
 const n=orders.length;
 let out='<b>点选规则</b>'+days.map(j=>j<n?btn('night'+j,j+1,'day'):`<small class="${j===n?'now':''}">${j+1}</small>`).join('')+'<small>获</small><small>分</small>';
 for(const i of [-1,0,1,2,3]){
   out+=i===-1?'<b>我的选择</b>':btn('rule'+i,rules[i]);
   for(const j of days){
     const r=game.log[j];
     if(!r){out+='<i></i>';continue}
     const go=i<0?r.chosen:r.rows[i].go,spent=i<0?r.bought:r.rows[i].listen,hit=go===r.y;
     const s=`第 ${j+1} 夜${spent?'复听后':'直接'}搜${names[go]}，${hit?'找到':'扑空'}`;
     out+=`<i title="${s}" aria-label="${s}" class="${hit?'hit':'miss'} ${spent?'spent':''}">${hit?'✓':'×'}</i>`;
   }
   const stats=i<0?game.own:game.runs[i];
   out+=`<b>${stats.found}</b><b>${stats.score}</b>`;
 }
 $('timeline').innerHTML=out;
 rules.forEach((_,i)=>{
   bind('rule'+i,()=>{mode=i;update()});$('rule'+i).setAttribute('aria-pressed',mode===i);
 });
 ar(n).forEach(j=>bind('night'+j,()=>ledger(j)));
}
function wallet(){
 $('adviceTitle').textContent=!game.next?'末夜的估算':pending?'复听前的估算':'今夜要复听吗？';
 const remain=q.tickets-game.own.uses;
 useCanvas($('wallet'));
 const total=q.tickets;
 for(let j=0;j<total;j++){
   ctx.globalAlpha=j<remain?1:.22;
   const dx=Math.min(53,291/total);
   coupon(2+dx*(j+.5),26,Math.min(1,dx/47));
 }
 ctx.globalAlpha=1;
 $('balance').textContent=`剩 ${remain} / ${total} 张券`;
 const a=row.a;
 const data=[['复听增益',signed(a.gain)+' 分'],['扣除电费后',signed(a.net)+' 分'],['留给以后',row.b?fmt(row.shadow)+' 分':'无券']];
 $('values').innerHTML=data.map(([s,v])=>`<div class="spread"><span>${s}</span><b>${v}</b></div>`).join('');
 const advice=use(3,a,row.shadow)?'复听':'直接搜'+short(a.side)+'湾';
 $('decision').textContent=!game.next?'末夜已结算。点夜数看复盘。':pending?`复听报${short(row.call)}，建议搜${names[row.side]}。`:
  '统筹建议'+advice+(row.b?'。':'，券已用完。');
}
function update(){
 m=plan(q);game=play(m,book,orders,pending);row=game.next??game.log.at(-1);
 const n=orders.length,prev=game.log.at(-1),a=row.a;
 $('clock').textContent=game.next?'第 '+(n+1)+' / 12 夜':'十二夜结束';
 $('round').textContent=titleOf(book);
 $('score').textContent=`${game.own.found} 艘 · ${game.own.score} 分`;
 for(const id of ['lamps','areas'])$(id).style.gridTemplateColumns='repeat(10,minmax(0,1fr)) var(--station)';
 const signals=[...row.v,a.ear];
 $('areas').innerHTML=signals.map((_,i)=>btn('area'+i,'')).join('');
 $('lamps').innerHTML=signals.map((x,i)=>btn('lamp'+i,
   i<10?letters[i]+'<span>'+short(x)+'</span>':`初听报${short(x)}<span class="second">复听${row.bought?'报'+short(row.call):'未用'}</span>`,'s'+x)).join('');
 signals.forEach((x,i)=>{
   $('area'+i).setAttribute('aria-label',i===10?'听潮员阿橘':letters[i]+' 塔报'+names[x]);
   for(const id of ['area','lamp'])bind(id+i,()=>record(i));
 });
 for(const i of sides){
   $('boat'+i).disabled=!game.next;
   $('boat'+i).innerHTML=`<b>${game.next?'搜':''}${names[i]}</b><small>${game.next?pct(i?1-row.p:row.p):'出现 '+game.log.filter(r=>r.y===i).length+' 次'}</small>`;
 }
 $('listen').disabled=!!game.next&&(pending||!row.b);
 $('listen').innerHTML=!game.next?'查看战报':pending?`<b>已复听</b><small>报${names[row.call]}</small>`:
   !row.b?'复听券已用完':`<b>复听一次</b><small>1 券 · ${q.cost} 分</small>`;
 const advice=!pending&&use(mode,a,row.shadow)?'复听':'搜'+names[row.side];
 $('next').textContent=game.next?rules[mode]+' · '+advice+' ›':'查看战报';
 $('news').innerHTML=!game.next?`已用 ${game.own.uses} 张券，电费 ${game.own.uses*q.cost} 分。<b>点夜数回看两种选择。</b>`:
   pending?`<b>阿橘第二次报${names[row.call]}。</b>${row.side===a.side?'建议不变':'搜救建议已改变'}，请选择海湾。`:
   (prev?`第 ${n} 夜在${names[prev.y]}，你${prev.chosen===prev.y?'找到了':'扑空了'}。`:'每夜搜一湾，找到得 100 分。')+`<b>${countText(a)}。</b>`;
 $('undo').disabled=(task===2?n<=7:!n)&&!pending;$('fast').textContent=game.next?'跟到终局':'理论对照';
 $('goal').hidden=task<0;
 if(task>=0){
   const ok=solved(task,q,book,game);
   if(ok)done[task]=true;
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${goals[task][0]}</b>　${goals[task][1]} ${task===0?link('adjust','调整券数'):''} ${link('again','重新接手')}　${link('leave','退出挑战')}`;
   if(task===0)bind('adjust',settings);
   bind('leave',()=>{task=-1;update()});bind('again',()=>take(task));
 }
 wallet();timeline();scene(last/1000);save();
}

function record(i){
 const cat=i===10,who=cat?'听潮员阿橘':letters[i]+' 塔',call=r=>cat?r.a.ear:r.v[i];
 const hits=game.log.filter(r=>call(r)===r.y).length;
 show(who+' · '+(cat?'初听':'')+'报'+names[call(row)],
  inset(`已揭晓 ${orders.length} 夜，${who} 报对 ${hits} 夜。`)+
  (cat?`阿橘初听有 65% 的概率报对。复听时，${q.echo}% 的机会听见原声回放，方向与初听相同。若听到独立的新声，报对率为 ${q.quality}%。`:
   '晴夜各塔有 80% 的机会看对。40% 的夜晚起雾，十座塔同时看见一道与船位无关的反光，各自以 95% 的概率跟随它。单塔平均报对率为 68%。')+
  (orders.length?table('夜 报告 船位 结果',game.log.map((r,j)=>[j+1,names[call(r)],names[r.y],call(r)===r.y?'✓':'×'])):'')+
  actions(btn('proof','看复听分支'),...(game.next?[btn('follow','搜'+names[call(row)],'main')]:[])));
 bind('proof',ledger);
 if(game.next)bind('follow',()=>search(call(row)));
}
const bar=(s,x,tag,cold=false)=>`<div class="spread"><span>${s}</span><b>${tag}</b></div><div class="barline"><div class="${cold?'cold':''}" style="width:${x}%"></div></div>`;
function branches(a,actual){
 return table('复听报 出现概率 回声概率 船在西湾 建议',a.branches.map((s,i)=>[names[i],pct(s.chance),
   s.chance?pct(s.replayChance):'—',s.chance?pct(s.p):'—',s.chance?names[s.side]:'—']),actual);
}
function ledger(j=Math.min(11,orders.length)){
 const r=game.log[j]??game.next,a=r.a,closed=r.y!==undefined;
 const actual=closed?r.actual:r.call;
 const decision=!r.b?'没有剩余券，只能直接搜。':`今晚净增 ${signed(a.net)} 分，留券值 ${fmt(r.shadow)} 分。统筹会${use(3,a,r.shadow)?'用一张券':'直接搜'+names[a.side]}。`;
 const diff=closed?(+(a.branches[r.actual].side===r.y)-+(a.side===r.y))*100-q.cost:null;
 const outcome=closed?inset(`船在${names[r.y]}。你${r.bought?'复听后':'直接'}搜了${names[r.chosen]}。${r.bought?'本次':'若'}复听${r.bought?'':'会'}报${names[r.actual]}（${r.copied?'旧声回放':'新声'}）。若有券且按各自建议出航，复听相对直接搜实际相差 <b>${signed(diff)} 分</b>。`):
  r.bought?inset(`已付 ${q.cost} 分。复听报${names[r.call]}，建议搜${names[r.side]}。这次报告来自回声的概率是 ${pct(a.branches[r.call].replayChance)}。`):'';
 show(`第 ${j+1} 夜 · 复听的两种结果`,
  `<div class="spread">${j?link('prev','‹ 上一夜'):'<span></span>'} <b>听前剩 ${r.b} 张券</b> ${j<Math.min(11,orders.length)?link('later','下一夜 ›'):'<span></span>'}</div>`+
  `<p>${countText(a)}。复听前船在西湾的概率为 ${pct(a.p)}，直接搜${names[a.side]}更有把握。</p>`+
  branches(a,actual)+
  '<div class="chart">'+bar('直接搜 · 预计得分',a.now,fmt(a.now)+' 分')+bar('复听后再搜 · 未扣电费',a.listen,fmt(a.listen)+' 分',true)+'</div>'+
  `<p>按两种结果出现的概率加权，复听增益为 <b>${fmt(a.gain)} 分</b>。电费 ${q.cost} 分。${decision}</p>`+
  outcome+note('回声概率是收到该方向的复听报告后，推断它来自旧声回放的概率。即使复听能改变把握程度，只要两个分支都不改变搜寻方向，增益就是零。')+
  actions(btn('test','换报告试算'),btn('curveHere','留券价值'),btn('sheetClose','回到搜救','main')));
 if(j)bind('prev',()=>ledger(j-1));
 if($('later'))bind('later',()=>ledger(j+1));
 bind('test',()=>sandbox(r));bind('curveHere',()=>curve(r));bind('sheetClose',hide);
}
function historyLog(){
 const log=game.log;
 show('逐夜复盘 · '+titleOf(book),note('点夜数看听前的两条分支，和船位揭晓后这次复听实际能多得几分。括号内为没用券时错过的报告。')+
 (log.length?table('夜 西塔 初听 复听 我搜 船位 总分',log.map((r,j)=>[link('read'+j,j+1),r.a.k,short(r.a.ear),r.bought?short(r.actual):'('+short(r.actual)+')',short(r.chosen),short(r.y),r.own.score])):'尚未出航。先看看今晚的报告。')+
 actions(btn('proof','看分支'),btn('summary','战报'),btn('pair','同局胜负')));
 log.forEach((_,j)=>bind('read'+j,()=>ledger(j)));
 bind('proof',ledger);bind('summary',report);bind('pair',match);
}
function report(){
 const stats=[game.own,...game.runs],labels=['我的选择',...rules];
 const log=game.log.filter(r=>r.bought);
 show(titleOf(book)+' · 搜救战报',inset(`已过 ${orders.length} 夜。找到 ${game.own.found} 艘，付电费 ${q.cost*game.own.uses} 分，共 ${game.own.score} 分。${pending?'已计入今夜电费。':''}`)+
 table('规则 找到 用券 总分',stats.map((s,i)=>[labels[i],s.found,s.uses,s.score]),0)+
 '<h3>花掉的券，有几张改变了方向？</h3>'+
 (log.length?table('夜 听前建议 听后建议 船位 得分差',log.map(r=>[13-r.t,short(r.a.side),short(r.side),short(r.y),signed(100*(+(r.side===r.y)-+(r.a.side===r.y))-q.cost)])):'已出航的夜晚都没有复听。')+
 note('得分差比较听前和听后都按建议出航的结果，已扣除电费。表中各规则独立用券，面对同一组船位、报告和复听机会。')+
 actions(btn('review','逐夜复盘'),btn('pair','同局胜负'),btn('compare','理论均值','main')));
 bind('review',historyLog);bind('pair',match);bind('compare',lab);
}
function slider(k,label,v,lo,hi,step=1){
 return `<div class="dial"><label for="${k}">${label} <b id="num${k}">${v}</b></label>${btn(k+'Down','−')}<input type="range" id="${k}" value="${v}" min="${lo}" max="${hi}" step="${step}">${btn(k+'Up','＋')}</div>`;
}
function controls(keys,render){
 const update=()=>{
   const data={};
   for(const k of keys){
     const s=$(k),v=+s.value;
     data[k]=v;$('num'+k).textContent=v+(['quality','echo'].includes(k)?'%':'');
     $(k+'Down').disabled=v<=+s.min;$(k+'Up').disabled=v>=+s.max;
   }
   render(data);
 };
 for(const k of keys){
   const s=$(k);s.oninput=update;
   for(const d of ['Up','Down']){
     $(k+d).setAttribute('aria-label',(d==='Up'?'增加':'减少')+s.labels[0].firstChild.textContent.trim());
     bind(k+d,()=>{s['step'+d]();update()});
   }
 }
 update();
}
function settings(){
 const labels={tickets:'开局券数',cost:'电费（分）',quality:'新声准确率',echo:'回声率'};
 const test=task===0,keys=test?['tickets']:Object.keys(labels);
 let draft;
 show(test?'挑战 · 调整开局券数':'调整搜救条件',
  note('先试算当前报告放在第一夜值几分。应用后沿用同一组船位和原始记录，从第一夜重新开始。'+(task>0?'调整会退出挑战。':''))+
  keys.map(k=>slider(k,labels[k],q[k],...limits[k])).join('')+
  '<div id="estimate"></div>'+
  (test?'':note('回声会照搬初听方向。只有收到新声时，才按新声准确率判断船位。复听一次花一张券和一笔电费，不用的券到期作废。'))+
  actions(btn('cancel','不改'),btn('original','默认参数'),btn('apply','应用并重开','main')));
 controls(keys,x=>{
   draft={...q,...x};const finder=plan(draft),a=finder.table[row.a.k*2+row.a.ear],b=draft.tickets,d=price(finder,12,b);
   $('estimate').innerHTML=inset(`${countText(a)}。第一夜复听净增 ${signed(a.net)} 分，${b?'留券值 '+fmt(d)+' 分':'无可用券'}。统筹建议<b>${use(3,a,d)?'复听':'直接搜'}</b>。`)+
     table('十二夜均值 找到 用券 得分',rules.map((s,i)=>{const a=average(finder,i)[b];return [s,fmt(a.found,3),fmt(a.uses),fmt(a.score)]}),3);
 });
 bind('cancel',hide);bind('original',()=>{keys.forEach(k=>$(k).value=defaults[k]);$(keys[0]).oninput()});
 bind('apply',()=>start(book,draft,0,mode,test?0:-1));
}
function sandbox(r=row){
 let ear=r.a.ear;
 show('试算台 · 改一份报告',
  note('只改试算条件，保留本局进度。试算仍采用当前电费和新声准确率。')+
  slider('west','报西塔数',r.a.k,0,10)+slider('echo','回声率',q.echo,...limits.echo)+
  slider('left','含今夜还剩',r.t,1,12)+slider('count','手中券数',r.b,0,12)+
  '<div id="ears"></div><div id="tryout"></div>'+
  actions(btn('back','返回原记录'),btn('sheetClose','回到搜救')));
 controls(['west','echo','left','count'],x=>{
   const m2=plan({...q,echo:x.echo}),a=m2.table[x.west*2+ear],d=price(m2,x.left,x.count);
   $('ears').innerHTML=tabs(ear,['初听报西','初听报东']);
   sides.forEach(i=>bind('tab'+i,()=>{ear=i;$('west').oninput()}));
   $('tryout').innerHTML=inset(`船在西湾的概率为 ${pct(a.p)}。复听净增 ${signed(a.net)} 分，${x.count?'留券值 '+fmt(d)+' 分':'没有复听券'}。统筹建议<b>${use(3,a,d)?'复听':'直接搜'+names[a.side]}</b>。`)+
   branches(a,null)+note(`新声准确率 ${q.quality}%，电费 ${q.cost} 分。复听前后按较优方向出航，成功率由 ${pct(a.now/100)} 变为 ${pct(a.listen/100)}。`);
 });
 bind('back',()=>ledger(12-r.t));bind('sheetClose',hide);
}

function curve(r=row,b=r.b){
 show('留券价值 · 一张券值几分？',
  `<p>${countText(r.a)}。把今晚的报告放到不同夜晚，假设每次手里都有同样多的券。</p>`+
  slider('count','手中券数',b,0,12)+'<div id="curveData"></div>'+
  note('留券价值等于从明晚起，多留一张券预计能多得的分数。它已经考虑将来用券的电费。净增刚好相等时保留券。')+
  actions(btn('test','换报告试算'),btn('more','增发一张券'),btn('sheetClose','回到搜救')));
 controls(['count'],x=>{
   const a=r.a,d=price(m,r.t,x.count);
   $('curveData').innerHTML=inset(`第 ${13-r.t} 夜，复听净增 ${signed(a.net)} 分。${x.count?'留给之后 '+(r.t-1)+' 夜值 '+fmt(d)+' 分。':'没有券。'}统筹建议<b>${use(3,a,d)?'复听':'直接搜'}</b>。`)+
   table('夜 含今夜还剩 复听净增 留券价值 统筹',days.map(i=>{
     const v=price(m,12-i,x.count),buy=use(3,a,v);
     return [i+1,12-i,signed(a.net),v===null?'—':fmt(v),`<span class="chip ${buy?'yes':'no'}">${buy?'复听':'直搜'}</span>`];
   }),12-r.t);
 });
 bind('test',()=>sandbox(r));bind('more',supply);bind('sheetClose',hide);
}
function supply(){
 const results=average(m,3);
 show('实验室 · 增发一张券',
  note(`电费 ${q.cost} 分，新声准确率 ${q.quality}%，回声率 ${q.echo}%。按统筹全程规则，从第一夜开始。`)+
  inset('新增价值是与少一张券相比，十二夜预计多得的总分。券有使用成本，多给一张也可能用不上。')+
  table('开局券数 平均用券 平均得分 新增价值',results.map((r,i)=>[i,fmt(r.uses,3),fmt(r.score,3),i?signed(r.score-results[i-1].score):'—']),q.tickets)+
  note('数值四舍五入，小于 0.005 分的增量可能显示为 0。')+
  actions(btn('mean','策略均值'),btn('params','调参数'),btn('curveHere','留券价值')));
 bind('mean',lab);bind('params',settings);bind('curveHere',curve);
}
function lab(){
 const stats=rules.map((_,i)=>average(m,i)[q.tickets]);
 const r=stats[3],base=stats[0],all=average(m,1)[12];
 show('实验室 · 十二夜平均成绩',note(desc(q))+
  table('规则 找到 用券 电费 得分',stats.map((s,i)=>[rules[i],fmt(s.found,3),fmt(s.uses,3),fmt(q.cost*s.uses,2),fmt(s.score,2)]),3)+
  inset(`统筹全程比直接搜平均多找回 <b>${fmt(r.found-base.found,3)}</b> 艘，扣除电费后多得 <b>${fmt(r.score-base.score)} 分</b>。`)+
  actions(btn('pair','同局胜负','main'),btn('inc','增发一张券'),btn('params','调参数'))+
  '<h3>如果每夜都能复听呢？</h3>'+
  `<p>另给足十二张券并每夜使用，平均找到 ${fmt(all.found,3)} 艘，得 ${fmt(all.score)} 分。这个对照改变了券数。</p>`+
  '<h3>什么报告最值得用券？</h3>'+
  note('固定初听报东，假设是第一夜。东西互换时结论对称。增益还没扣电费。')+
  table('报西塔数 船在西湾 增益 净增 统筹',counts.map(k=>{
    const a=m.table[2*k+1];
    return [k,pct(a.p),fmt(a.gain),signed(a.net),use(3,a,price(m,12,q.tickets))?'复听':'直接搜'];
  }),row.a.ear?row.a.k:10-row.a.k)+
  note('按每种报告、复听结果和船位的概率加权，逐夜计算决策。两局示例的记录不参与平均。')+
  actions(btn('test','换报告试算'),btn('sheetClose','回到搜救')));
 bind('pair',match);bind('inc',supply);bind('params',settings);bind('test',sandbox);bind('sheetClose',hide);
}
function match(i=0,full=false){
 const d=duel(m,3,i),list=d.dist.slice().sort((a,b)=>b[1]-a[1]);
 const conditional=(sign,p)=>p?fmt(sum(d.dist.map(([gap,v])=>Math.sign(gap)===sign?Math.abs(gap)*v:0))/p)+' 分':'—';
 const smallLoss=sum(d.dist.filter(([gap])=>gap<0&&gap>=-q.cost*q.tickets).map(([,p])=>p));
 const explain=i===0&&q.cost*q.tickets<100&&q.cost?
  `有 ${pct(smallLoss)} 的对局双方找回同样多的船，统筹输在电费上。`:'';
 show('同局胜负 · 统筹全程对比谁？',
  tabs(i,rules.slice(0,3))+note(desc(q))+
  `<div class="spread"><b class="pos">胜 ${pct(d.win)}</b><b>平 ${pct(d.tie)}</b><b class="neg">负 ${pct(d.loss)}</b></div>
  <div class="band"><div style="width:${d.win*100}%"></div><div style="width:${d.tie*100}%;background:#cca95a"></div><div style="width:${d.loss*100}%"></div></div>`+
  inset(`统筹全程比${rules[i]}平均多得 <b>${fmt(d.mean)} 分</b>。每局领先的概率为 <b>${pct(d.win)}</b>。${explain}`)+
  table('获胜时平均领先 落败时平均落后',[[conditional(1,d.win),conditional(-1,d.loss)]])+
  note('两种规则面对同一组船位和报告，独立决定何时用券。按全部可能的分差加权。正数表示统筹领先。')+
  '<h3>最常出现的分差</h3><div class="chart">'+list.slice(0,5).map(([x,p])=>bar((x>0?'+':'')+x+' 分',p*100/list[0][1],pct(p),x>=0)).join('')+'</div>'+
  note('条形长度按最常见分差的概率缩放。')+
  actions(btn('mean','策略均值'),btn('dist',full?'收起明细':'全部分差'),btn('sheetClose','回到搜救'))+
  (full?table('统筹得分差 出现概率',d.dist.map(([x,p])=>[signed(x),p<.000001?'&lt;0.0001%':fmt(p*100,4)+'%'])):''));
 for(let j=0;j<3;j++)bind('tab'+j,()=>match(j,full));
 bind('mean',lab);bind('dist',()=>match(i,!full));bind('sheetClose',hide);
}
function cases(){
 show('两局对照 · 一张券的时机',
  inset('第一夜和最后一夜，十塔都报东，阿橘也报东。手里的券要不要花？')+
  '<h3>首尾局</h3><p>先在第一夜点「看分支」，再跳到末夜。保留同一份报告和电费，看看同一张券留给未来的价值。</p>'+
  actions(btn('startCase','第一夜','main'),btn('jump','最后一夜'))+
  '<h3>逆风局</h3><p>听完新声，也有可能改错方向。接手第八夜，试试跟随不同规则，看看统筹会为哪几次复听付出代价。</p>'+
  actions(btn('against','逆风局从头玩'),btn('jump2','第八夜接手'))+
  note('载入会恢复默认设置。中途接手时，已过的夜晚按统筹全程出航。首尾局刻意安排了三个夜晚，逆风局从随机种子中挑出。请到实验室查看随机局表现。'));
 bind('startCase',()=>start(example,defaults,0,3));bind('jump',()=>start(example,defaults,11,3));
 bind('against',()=>start(reverse,defaults,0,3));bind('jump2',()=>start(reverse,defaults,7,3));
}
function take(i){
 if(i===0)start(example,defaults,0,3,0);
 if(i===1)start(example,defaults,0,3,1);
 if(i===2)start(reverse,defaults,7,3,2);
}
function exam(){
 show('值班挑战 · '+done.filter(Boolean).length+' / 3',
 goals.map(([s,g],i)=>`<div class="challenge"><div class="spread"><h3>${i+1}　${s}</h3>${btn('take'+i,done[i]?'✓ 再试':'接手','main')}</div><p>${g}</p></div>`).join('')+
 note('接手会载入指定夜晚，重来会回到挑战起点。可以撤回和重试。'));
 goals.forEach((_,i)=>bind('take'+i,()=>take(i)));
}
function help(){
 show('复听亭 · 玩法',
  inset('每夜一艘船，初始船位东西各半。找到得 100 分，扑空得 0 分。十二夜比总分。复听另花一张券和一笔电费。')+
  `<p>点左边搜西湾，右边搜东湾。中间只买一次复听，听完还要选湾。初听报对率 65%，复听有 ${q.echo}% 机会照搬初听，否则新声报对率 ${q.quality}%。听潮报告以文字显示。点塔或阿橘看依据。</p>`+
  '<p>十塔会在雾里一起追随同一道反光。橙灯报西，青灯报东。点击「看分支」可在付费前查看每种复听结果会如何改变建议。</p>'+
  table('跟随规则 何时用券',rules.map((s,i)=>[s,rulesHelp[i]]),mode)+
  '<p>点搜救簿里的规则，再点左下角的跟随按钮走一步，或跟到终局。每条规则独立记账。换规则保留已花的券，平票搜西。点已过夜数回看当时的建议与船位。</p>'+
  '<p>「撤回」一次只退一步。已买券再出航，需撤回两次才退券。重来保留原始签，盲测重抽。条件调整需重新开局。进度尽量保存在本机，存储不可用时仅在本页保留。</p>'+
  actions(btn('examples','两局对照'),btn('sheetClose','去搜救','main')));
 bind('examples',cases);bind('sheetClose',hide);
}

function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportJSON(){
 const data={version:1,round:titleOf(book),q,mode,rules,names,orders,pending,game,
  averages:rules.map((_,i)=>average(m,i)[q.tickets]),duels:ar(3).map(i=>duel(m,3,i)),
  note:'0 西，1 东。orders 每夜依次为是否复听、所搜海湾。game.log 包含已揭晓的船位 y、复听签 actual 与回声标记 copied。next 只列已知信息。a.p 是听前西湾概率，branches 是两个可能分支，call 为本人取得的复听报告，shadow 为一张券的未来价值。duels 对比统筹与前三种规则，dist 为分差及概率。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'replay.json');
}
function poster(){
 const card=surface(1080,1060),bay=surface(700,170),n=orders.length;
 paint(bay,row,0);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1060,ink);rect(16,16,1048,1028,honey);rect(20,20,1040,1020,'#fff1d1');
 text(55,90,'阿橘的复听亭',54);text(1020,85,titleOf(book)+' · 已过 '+n+' 夜',32,'#8b3928','right');
 ctx.drawImage(bay,43,117,994,241);
 rect(43,358,994,62,ink);text(540,399,desc(q),28,cream,'center');
 text(55,480,'找到 '+game.own.found+' 艘，复听 '+game.own.uses+' 次',33);
 text(1020,481,game.own.score+' 分',40,'#8b3928','right');
 const cells=(y,cols,c)=>cols.forEach((s,i)=>text([72,422,685,922][i],y,s,28,c,i?'center':'left'));
 rect(45,511,990,59,ink);cells(551,['规则','找到','用券','总分'],ivory);
 game.runs.forEach((r,i)=>{
   const y=625+i*61;
   if(i===mode)rect(45,y-42,990,56,'#b5e4ca');
   cells(y,[rules[i],r.found,r.uses,r.score],ink);rect(46,y+13,987,2,'#d7ac72');
 });
 text(55,884,'我的搜救记录',32);text(1020,880,'青色找到，红色扑空，黄线复听',25,'#893527','right');
 days.forEach(j=>{
   const a=game.log[j],x=56+j*81;
   rect(x,904,73,56,!a?'#ebd5aa':a.chosen===a.y?'#096964':'#ab4335');
   if(a?.bought||pending&&j===n)rect(x,953,73,7,honey);
   text(x+36,942,j+1,26,a?cream:ink,'center');
 });
 text(55,1010,'北岬海峡　·　第三十九轮',25,'#854031');
 text(1020,1010,'听潮员 阿橘',24,'#854031','right');
 card.toBlob(b=>download(b,'replay.png'));
}
useCanvas($('logo'));coupon(24,24,1);
for(const [id,fn] of Object.entries({
 close:hide,help,cases,exam,lab,settings,curve,log:historyLog,duel:match,ledger,json:exportJSON,poster,
 boat0:()=>search(0),boat1:()=>search(1),listen:()=>game.next?listen():report(),
 next,fast,undo,restart:()=>task<0?start():take(task),
 fresh:()=>start(randomBook()),reset:()=>start(example,defaults,0,3)
}))bind(id,fn);
update();motion();document.body.dataset.ready='yes';
