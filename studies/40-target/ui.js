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

const key='north-cape-target-40-v1',short=v=>names[v][0];
const note=s=>`<p class="note">${s}</p>`,inset=s=>`<div class="inset">${s}</div>`;
const signed=x=>(x>=.005?'+':'')+fmt(x);
const tabs=(z,labels)=>'<div class="tabs">'+labels.map((s,i)=>btn('tab'+i,s,i===z?'main':'')).join('')+'</div>';
const countText=a=>a.k===0||a.k===10?'十塔全报'+(a.k?'西':'东')+'，初听报'+short(a.ear):`${a.k} 塔报西，${10-a.k} 塔报东，初听报${short(a.ear)}`;
const rulesHelp=['不复听，直接搜更可能的一湾。','让平均找回的船数最多。','让扣完电费的平均总分最高。','让总分达到分数线的概率最大。'];
let limit=1000,book=example,mode=3,orders=auto(plan(1000),example,0,11),pending=false,task=-1,done=[false,false,false];
let m,game,row,last=0;
try{
 const o=JSON.parse(localStorage.getItem(key));
 if(o&&valid(o.limit,0,1200)&&valid(o.mode,0,3)&&valid(o.task,-1,2)&&Array.isArray(o.done)&&
   o.done.length===3&&o.done.every(x=>typeof x==='boolean')){
   play(plan(o.limit),o.book,o.orders,o.pending);
   ({limit,book,mode,orders,pending,task,done}=o);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({limit,book,mode,orders,pending,task,done}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function start(b=book,c=limit,n=0,i=mode,j=-1){
 hide();book=b;limit=c;mode=i;task=j;pending=false;
 orders=n?auto(plan(limit),b,0,n):[];update();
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
 if(!pending&&row.opts[mode].take)listen();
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
 paint(c,row,t,game.own.score,limit);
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
   out+=`<b>${stats.found}</b><b class="${game.next?'':stats.score>=limit?'pos':'neg'}">${stats.score}</b>`;
 }
 $('timeline').innerHTML=out;
 rules.forEach((_,i)=>{
   bind('rule'+i,()=>{mode=i;update()});$('rule'+i).setAttribute('aria-pressed',mode===i);
 });
 ar(n).forEach(j=>bind('night'+j,()=>ledger(j)));
}

const presets=[985,990,995,996,1000,1090];
function setLine(v){
 if(!valid(v,0,1200))return;
 limit=v;update();
}
const label=opt=>opt.take?'复听':'直搜';
const chance=p=>p>0&&p<.00005?'&lt;0.01%':p<1-1e-13&&p>.99995?'&gt;99.99%':pct(p);
function compare(opts){
 return table('听前目标 直接搜 花券复听 建议',[3,2].map(i=>{
   const a=opts[i],value=x=>i===3?chance(x.pass):fmt(x.score)+' 分';
   return [rules[i],value(a.skip),a.buy?value(a.buy):'无券',label(a)];
 }));
}
function goalPanel(){
 $('level').textContent=limit+' 分';$('limit').value=limit;
 $('down').disabled=limit===0;$('up').disabled=limit===1200;
 $('lines').innerHTML=presets.map(v=>btn('level'+v,v,limit===v?'main':'')).join('');
 presets.forEach(v=>bind('level'+v,()=>setLine(v)));
 $('values').innerHTML=compare(row.opts);
 const s=game.own.score,room=s+100*(12-orders.length);
 $('decision').textContent=!game.next?`${s>=limit?'已达标':'差 '+(limit-s)+' 分'} · 表中为末夜听前估计`:
  s>=limit?'当前已达标，复听还会扣分。':room<limit?`即使全对也只有 ${room} 分。`:
  pending?'已扣电费。表中为听前估计。':
  row.b&&room-5<limit?`复听后最多 ${room-5} 分，差 ${limit-room+5} 分。`:
  row.opts[3].take!==row.opts[2].take?'两个目标给出了不同建议。':'调线只重算规则，保留你的选择。';
}
function update(){
 m=plan(limit);game=play(m,book,orders,pending);row=game.next??game.log.at(-1);
 const n=orders.length,prev=game.log.at(-1),a=row.a;
 $('clock').textContent=game.next?'第 '+(n+1)+' / 12 夜':'十二夜结束';
 $('round').textContent=titleOf(book)+' · '+(3-game.own.uses)+' 券';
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
 const advice=!pending&&row.opts[mode].take?'复听':'搜'+names[row.side];
 $('next').textContent=game.next?rules[mode]+' · '+advice+' ›':'查看战报';
 $('news').innerHTML=!game.next?`目标 ${limit} 分，${game.own.score>=limit?'已达标':'还差 '+(limit-game.own.score)+' 分'}。<b>点夜数回看两种选择。</b>`:
   pending?`<b>阿橘第二次报${names[row.call]}。</b>${row.side===a.side?'建议不变':'搜救建议已改变'}，请选择海湾。`:
   (n===11?`最后一夜，${limit>game.own.score?"还差 "+(limit-game.own.score)+" 分":"目前已达标"}。`:prev?`第 ${n} 夜在${names[prev.y]}，你${prev.chosen===prev.y?'找到了':'扑空了'}。`:'每夜搜一湾，找到得 100 分。')+`<b>${countText(a)}。</b>`;
 $('undo').disabled=(task===0||task===1?n<=11:!n)&&!pending;$('fast').textContent=game.next?'跟到终局':'理论对照';
 $('goal').hidden=task<0;
 if(task>=0){
   const ok=solved(task,m,book,game);
   if(ok)done[task]=true;
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${goals[task][0]}</b>　${goals[task][1]} ${link('again','重新接手')}　${link('leave','退出挑战')}`;
   bind('leave',()=>{task=-1;update()});bind('again',()=>take(task));
 }
 goalPanel();timeline();scene(last/1000);save();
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

const verdict=(score,L=limit)=>score>=L?'<b class="pos">达标</b>':'<span class="neg">差 '+(L-score)+'</span>';
function decisionNote(r,L,opts){
 const pre=points(r.h,r.b),max=pre+100*r.t,goal=opts[3],avg=opts[2];
 if(!r.b)return '复听券已用完，只能直接搜。';
 if(max<L)return `即使接下来全搜对也只有 ${max} 分。达标机会相同，冲达标改选期望总分更高的一项。`;
 if(max-5<L)return `如果复听，即使接下来全对，终局也只有 ${max-5} 分。直接搜仍能拿到 ${max} 分。`;
 const delta=100*(goal.buy.pass-goal.skip.pass);
 if(Math.abs(delta)<1e-10)return '两种做法的达标机会相同，冲达标会比较期望总分。';
 return `复听令达标率${delta>0?'提高':'降低'} ${fmt(Math.abs(delta),3)} 个百分点。如果只追求均分，复听让期望总分变化 ${signed(avg.buy.score-avg.skip.score)} 分。`;
}
function ledger(j=Math.min(11,orders.length)){
 const r=game.log[j]??game.next,a=r.a,closed=r.y!==undefined,s=points(r.h,r.b);
 const actual=closed?r.actual:r.call;
 const outcome=closed?inset(`船在${names[r.y]}，你${r.bought?'复听后':'直接'}搜了${names[r.chosen]}，当夜结算后 ${r.own.score} 分。${r.bought?'复听':'如果有券并复听，会'}报${names[r.actual]}，来自${r.copied?'旧声回放':'新声'}。`):
  r.bought?inset(`已付 5 分。复听报${names[r.call]}，建议搜${names[r.side]}。`):'';
 show(`第 ${j+1} 夜 · 两种选择`,
  `<div class="spread">${j?link('prev','‹ 上一夜'):'<span></span>'}<b>听前 ${s} 分 · ${r.b} 券</b>${j<Math.min(11,orders.length)?link('later','下一夜 ›'):'<span></span>'}</div>`+
  `<p>${countText(a)}。船在西湾的概率为 ${pct(a.p)}，直接搜${names[a.side]}更有把握。</p>`+
  '<h3>按目标 '+limit+' 分比较</h3>'+compare(r.opts)+
  inset(decisionNote(r,limit,r.opts))+
  note('每行先指定今晚的选择，之后继续沿用这一行的目标。上行显示最终达标的概率，下行显示预计总分。')+
  (r.t===1?table('出航方式 找到时得分 扑空时得分',[['直接搜',s+100,s],...(r.b?[['复听后搜',s+95,s-5]]:[])]):'')+
  '<h3>如果先听一次</h3>'+branches(a,actual)+
  note(`直接搜的成功率为 ${pct(a.now/100)}，先听后搜为 ${pct(a.listen/100)}。仅算今夜，扣电费后预计相差 ${signed(a.net)} 分。`)+outcome+
  actions(btn('test','换条件试算'),btn('paths','看终局分布'),btn('sheetClose','返回','main')));
 if(j)bind('prev',()=>ledger(j-1));
 if($('later'))bind('later',()=>ledger(j+1));
 bind('test',()=>sandbox(r));bind('paths',()=>paths(r));bind('sheetClose',hide);
}
function paths(r,i=3){
 const first=finish(m,i,r.t,r.h,r.b,r.k,false),second=r.b?finish(m,i,r.t,r.h,r.b,r.k,true):[];
 const scores=[...new Set([...first,...second].map(v=>v.score))].sort((a,b)=>b-a);
 const mass=(xs,s)=>xs.find(v=>v.score===s)?.p??0,pass=xs=>sum(xs.filter(v=>v.score>=limit).map(v=>v.p));
 show(`第 ${13-r.t} 夜 · 终局分布`,
  tabs(i-2,rules.slice(2))+note('从你的听前状态开始，分别指定今晚直接搜或复听，明晚起始终使用上面选中的规则。每种报告下都搜更可能的一湾。')+
  inset(`目标 ${limit} 分。今晚直接搜，最终达标率 ${chance(pass(first))}。${r.b?'复听后再搜，最终达标率 '+chance(pass(second))+'。':'没有可用券。'}`)+
  table('总分 直接搜 复听后搜 结果',scores.map(s=>[s,chance(mass(first,s)),r.b?chance(mass(second,s)):'—',verdict(s)]))+
  actions(btn('back','返回两种选择'),btn('sheetClose','回到搜救')));
 sides.forEach(k=>bind('tab'+k,()=>paths(r,k+2)));
 bind('back',()=>ledger(12-r.t));bind('sheetClose',hide);
}
function historyLog(){
 const log=game.log;
 show('逐夜复盘 · '+titleOf(book),note('点夜数看听前的两条分支，和船位揭晓后这次复听实际能多得几分。括号内为没用券时的潜在报告。')+
 (log.length?table('夜 西塔 初听 复听 我搜 船位 总分',log.map((r,j)=>[link('read'+j,j+1),r.a.k,short(r.a.ear),r.bought?short(r.actual):'('+short(r.actual)+')',short(r.chosen),short(r.y),r.own.score])):'尚未出航。先看看今晚的报告。')+
 actions(btn('proof','看分支'),btn('summary','战报'),btn('pair','同局对照')));
 log.forEach((_,j)=>bind('read'+j,()=>ledger(j)));
 bind('proof',ledger);bind('summary',report);bind('pair',match);
}
function report(){
 const stats=[game.own,...game.runs],labels=['我的选择',...rules];
 const log=game.log.filter(r=>r.bought);
 show(titleOf(book)+' · 搜救战报',inset(`目标 ${limit} 分，已过 ${orders.length} 夜。找到 ${game.own.found} 艘，付电费 ${q.cost*game.own.uses} 分，共 ${game.own.score} 分。${pending?'已计入今夜电费。':''}`)+
 table('规则 找到 用券 总分 '+(game.next?'进度':'终局'),stats.map((s,i)=>[labels[i],s.found,s.uses,s.score,verdict(s.score)]),0)+
 '<h3>花掉的券，有几张改变了方向？</h3>'+
 (log.length?table('夜 听前建议 听后建议 船位 得分差',log.map(r=>[13-r.t,short(r.a.side),short(r.side),short(r.y),signed(100*(+(r.side===r.y)-+(r.a.side===r.y))-q.cost)])):'已出航的夜晚都没有复听。')+
 note('得分差比较听前和听后都按建议出航的结果，已扣除电费。表中各规则独立用券，面对同一组船位、报告和复听机会。')+
 actions(btn('review','逐夜复盘'),btn('pair','同局对照'),btn('compare','理论均值','main')));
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
     data[k]=v;$('num'+k).textContent=v;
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

function sandbox(r=row){
 let ear=r.a.ear;
 show('试算台 · 同样的报告，换个目标',
  note('试算只读听前记录。改变剩余夜数时，已找回的船数和剩余券数会限制在可行范围内。')+
  slider('goalTry','达标线',limit,0,1200)+slider('left','剩余夜数',r.t,1,12)+
  slider('caught','已找到',r.h,0,12-r.t)+slider('tickets','剩余券',r.b,Math.max(0,r.t-9),3)+
  slider('west','报西塔数',r.a.k,0,10)+
  '<div id="ears"></div><div id="tryout"></div>'+
  actions(btn('back','返回原记录'),btn('sheetClose','回到搜救')));
 function sync(){
   const n=12-Number($('left').value);
   $('caught').max=n;$('tickets').min=Math.max(0,3-n);
 }
 $('left').addEventListener('input',sync);
 controls(['goalTry','left','caught','tickets','west'],x=>{
   const L=x.goalTry,model=plan(L),k=x.west*2+ear,t=x.left;
   const h=Math.min(12-t,x.caught),b=Math.max(x.tickets,t-9);
   const opts=rules.map((_,i)=>advice(model,i,t,h,b,k));
   $('ears').innerHTML=tabs(ear,['初听报西','初听报东']);
   sides.forEach(i=>bind('tab'+i,()=>{ear=i;$('west').oninput()}));
   $('tryout').innerHTML=inset(`当前 ${points(h,b)} 分，含今晚还剩 ${t} 夜。${decisionNote({h,b,t},L,opts)}`)+
    compare(opts)+branches(signalsList[k],null);
 });
 for(const name of ['Up','Down'])bind('left'+name,()=>{
   $('left')['step'+name]();sync();$('left').oninput();
 });
 bind('back',()=>ledger(12-r.t));bind('sheetClose',hide);
}
const rangeText=L=>{
 const j=terminals.indexOf(cutoff(L)),end=terminals[j],start=j?terminals[j-1]+1:0;
 return start===end?String(start):start+'–'+end;
};
const quick=L=>'<div class="pickers">'+[900,...presets,1100,1200].map(v=>btn('point'+v,v,v===L?'main':'')).join('')+'</div>';
const hooks=fn=>[900,...presets,1100,1200].forEach(v=>bind('point'+v,()=>fn(v)));
function lab(L=limit){
 const model=plan(L),u=model.summary,d=100*(u[3].pass-u[2].pass);
 show('实验室 · 同一分数线，四种目标',
  note('从第一夜开始，十二夜、三张券，每次复听扣 5 分。下方是所有随机局的加权结果。切换分数线仅作试算。')+quick(L)+
  table('规则 平均找到 平均用券 平均分 达标率',u.map((s,i)=>[rules[i],fmt(s.found,3),fmt((s.found*100-s.score)/5,3),fmt(s.score),chance(s.pass)]),3)+
  inset(`目标 ${L} 分。与拼均分相比，冲达标把达标率提高 <b>${fmt(Math.max(0,d))} 个百分点</b>，平均总分少 ${fmt(Math.max(0,u[2].score-u[3].score))} 分。`)+
  '<div class="chart">'+[2,3].map(i=>bar(rules[i]+' · 达标率',100*u[i].pass,chance(u[i].pass),i===3)).join('')+'</div>'+
  actions(btn('trend','达标率曲线'),btn('pair','同局对照'),btn('adopt','带回 '+L+' 分','main'))+
  '<h3>找到几艘才够？</h3>'+
  table('用券 电费 最少需找到 该船数得分',ar(4).map(x=>{
    const h=Math.ceil((L+5*x)/100);
    return [x,5*x,h>12?'无法达标':h+' 艘',h>12?'—':100*h-5*x];
  }))+note('重算时允许策略根据已找回的船数和剩余券数调整决定。冲达标在两种选择的达标率相同时比较均分。'));
 hooks(lab);bind('trend',()=>curve(L));bind('pair',()=>match(L));bind('adopt',()=>{hide();setLine(L)});
}
function match(L=limit){
 const d=joint(plan(L));
 show('同局对照 · 谁能过线？',
  note('两条规则面对同一组船位、报告和潜在复听结果。双方各有三张券，独立决定何时复听。')+quick(L)+
  inset(`目标 ${L} 分。冲达标单独过线的机会是 <b>${chance(d.onlyGoal)}</b>，拼均分单独过线的机会是 <b>${chance(d.onlyMean)}</b>。`)+
  '<div class="chart">'+[d.both,d.onlyGoal,d.onlyMean,d.neither].map((p,i)=>bar(['都达标','只有冲达标','只有拼均分','都没达标'][i],100*p,chance(p),i<2)).join('')+'</div>'+
  note('只有一方达标时，才会影响双方达标率之差。即便某条规则达标率更高，另一条仍可能在个别对局中独自过线。')+
  actions(btn('mean','策略均值'),btn('trend','达标率曲线'),btn('sheetClose','返回','main')));
 hooks(match);bind('mean',()=>lab(L));bind('trend',()=>curve(L));bind('sheetClose',hide);
}
function curve(L=limit,all=false){
 const data=terminals.map(line=>plan(line).summary);
 const diff=v=>(v[3].pass-v[2].pass)*100;
 const top=data.reduce((a,b)=>diff(a)>diff(b)?a:b);
 const peak=terminals[data.indexOf(top)],n=terminals.indexOf(cutoff(L));
 const lo=all?0:Math.max(0,Math.min(1140,Math.round(L/10)*10-30)),hi=all?1200:lo+60;
 const included=ar(data.length).filter(j=>terminals[j]>=lo&&(!j||terminals[j-1]<hi)).reverse();
 show('达标率曲线 · 一分之差',
  inset(`在全部整数分数线里，两条规则的达标率相差最大的是 <b>${rangeText(peak)} 分</b>，相差 ${fmt(diff(top),3)} 个百分点。`)+
  '<canvas id="plot" width="840" height="340" role="img" aria-label="拼均分和冲达标的达标概率，见下表"></canvas>'+
  note(`得分只能是 100 × 找到的船数 − 5 × 用券数。终局分数落不到的间隔里，移动门槛不会改变达标条件。当前试算 ${L} 分，所属区间 ${rangeText(L)} 分。`)+
  actions(btn('zoom',all?'放大附近':'全部区间','main'),btn('mean','策略均值'),btn('pair','同局对照'),btn('sheetClose','返回'))+
  '<h3>分数线与过线机会</h3>'+note('点图切换门槛，点表中区间可按上界查看策略均值。')+
  table('门槛区间 拼均分 冲达标 差值¹',included.map(j=>[link('step'+j,rangeText(terminals[j])),chance(data[j][2].pass),chance(data[j][3].pass),fmt(Math.max(0,diff(data[j])),3)]),included.indexOf(n))+
  note('¹ 差值单位为百分点，显示数值经过四舍五入。'));
 useCanvas($('plot'));rect(0,0,840,340,ink);
 ctx.font='bold 23px system-ui';ctx.fillStyle=honey;ctx.fillText('● 拼均分',98,39);
 ctx.fillStyle=aqua;ctx.fillText('■ 冲达标',310,39);ctx.fillStyle=ivory;ctx.fillText('门槛 '+L+' 分',581,39);
 const x=k=>Math.round(86+(k-lo)*720/(hi-lo)),y=p=>Math.round(286-212*p);
 for(const p of [0,.25,.5,.75,1]){
   rect(86,y(p),721,1,'#60647e');ctx.textAlign='right';ctx.fillStyle=cream;ctx.fillText(pct(p),75,y(p)+7);
 }
 ctx.textAlign='center';rect(x(L),62,2,230,'#ff9b91');
 for(const a of ar(7).map(i=>lo+i*(hi-lo)/6))ctx.fillText(a,x(a),322);
 for(const [i,color] of [[3,aqua],[2,honey]]){
   let b=y(plan(lo).summary[i].pass);
   for(let a=lo+1;a<=hi;a++){
     const d=y(plan(a).summary[i].pass),mid=Math.round((x(a-1)+x(a))/2);
     rect(x(a-1),b,mid-x(a-1)+2,3,color);
     rect(mid,Math.min(b,d),3,Math.abs(d-b)+3,color);
     rect(mid,d,x(a)-mid+2,3,color);b=d;
   }
   const v=y(data[n][i].pass);
   if(i===3)rect(x(L)-6,v-6,13,13,color);else oval(x(L),v,5,5,color);
 }
 included.forEach(j=>bind('step'+j,()=>lab(terminals[j])));
 bind('zoom',()=>curve(L,!all));
 $('plot').onclick=e=>{
   const u=840*e.offsetX/$('plot').clientWidth;
   if(u>=86&&u<=806)curve(lo+Math.round((u-86)*(hi-lo)/720),all);
 };
 bind('mean',()=>lab(L));bind('pair',()=>match(L));bind('sheetClose',hide);
}

function cases(){
 show('三局对照 · 差五分的三种结局',
  inset('前两局从第十二夜接手，前十一夜直接搜，拿到 900 分，手里还有三张券。可以调整门槛，随时撤回。')+
  '<h3>千分局 · 值钱却不能买</h3><p>十塔报西，阿橘报东。把达标线从 995 分提高到 996 分，观察两条建议。</p>'+
  actions(btn('one','目标 1000 分','main'),btn('oneLow','目标 995 分'))+
  '<h3>逆流局 · 亏分也愿意买</h3><p>只把一座塔的意见换成东湾，初听依旧报东。目标 995 分时，为什么两条规则又选得不一样？</p>'+
  actions(btn('two','逆流局 · 末夜接手'))+
  '<h3>两券局 · 同样找到十一艘</h3><p>目标 1090 分。回到第一夜，看看第三张券什么时候花出去，又影响了谁的结局。</p>'+
  actions(btn('three','两券局 · 从头玩'))+
  note('千分局和逆流局用相同的历史，特意安排末夜。两券局从随机种子中选出。实验室另算随机局的理论分布。'));
 bind('one',()=>start(example,1000,11,3));bind('oneLow',()=>start(example,995,11,3));
 bind('two',()=>start(reverse,995,11,3));bind('three',()=>start(marathon,1090,0,3));
}
function take(i){
 if(i===0)start(example,1000,11,3,i);
 if(i===1)start(reverse,995,11,3,i);
 if(i===2)start(marathon,1090,0,3,i);
}
function exam(){
 show('值班挑战 · '+done.filter(Boolean).length+' / 3',
 goals.map(([s,g],i)=>`<div class="challenge"><div class="spread"><h3>${i+1}　${s}</h3>${btn('take'+i,done[i]?'✓ 再试':'接手','main')}</div><p>${g}</p></div>`).join('')+
 note('接手会载入指定夜晚。可以撤回或重新接手，已完成的挑战会保留。'));
 goals.forEach((_,i)=>bind('take'+i,()=>take(i)));
}
function help(){
 show('千分夜 · 玩法',
  inset('你在最后一夜接班。已有 900 分，十座塔都报西，阿橘听见东湾有船声。先把达标线切到 995，再按一次加号。点「从头玩」可以接手全部十二夜。')+
  '<p>每夜搜一湾，找到得 100 分，扑空得零分。左边搜西湾，右边搜东湾。中间只买一次复听，扣 5 分和一张券，听完还要选湾。每局共三张券，不用也能出航。以最后一夜结算后的总分判定达标。</p>'+
  '<p>左边的青色数字是你的得分，右边金色数字是达标线。表格显示复听前的两种估计。冲达标比较最终过线概率，拼均分比较预计总分。改变门槛会重算四条规则，保留你搜过的海湾和用过的券。</p>'+
  table('跟随规则 目标',rules.map((s,i)=>[s,rulesHelp[i]]),mode)+
  '<p>点搜救簿里的规则，再点左下角走一步，或跟到终局。各条规则在自己的记录上独立计分，跟随按钮根据你实际剩下的券和得分决定下一步。达标率或船数相同时再比较均分，仍相同则省券。</p>'+
  '<p>每夜船位独立，东西各半。十塔会在雾里追随同一道反光。初听有 65% 的机会报对。复听有 30% 的机会照搬初听，否则独立听一次，准确率为 85%。点塔或阿橘可以查看报告。</p>'+
  note('「撤回」一次退一步。出航后再次撤回才退当晚的券。「从头玩」沿用原始记录，「盲测一局」重新抽取。游戏尽量保存在本机，存储不可用时只在当前页面保留。')+
  actions(btn('examples','三局对照'),btn('sheetClose','去搜救','main')));
 bind('examples',cases);bind('sheetClose',hide);
}
function exportJSON(){
 const data={version:1,round:titleOf(book),q,limit,mode,rules,names,orders,pending,game,
  averages:m.summary.map(({pass,score,found})=>({pass,score,found})),paired:joint(m),
  note:'0 西，1 东。limit 是达标线。orders 依次为是否复听、所搜海湾。log 内有已结算的船位 y、复听签 actual 与回声标记 copied。next 只有已知信息。a.p 是听前西湾概率，branches 是两个可能分支，call 为本人取得的复听报告。opts 为按四种规则续玩时的听前比较，skip 直搜，buy 复听，pass 终局达标率，score 期望总分。paired 为冲达标和拼均分的同局理论结果。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'target.json');
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function poster(){
 const card=surface(1080,1060),bay=surface(700,170),n=orders.length;
 paint(bay,row,0,game.own.score,limit);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1060,ink);rect(16,16,1048,1028,honey);rect(20,20,1040,1020,'#fff1d1');
 text(55,90,'阿橘的千分夜',54);text(1020,85,titleOf(book)+' · 已过 '+n+' 夜',32,'#8b3928','right');
 ctx.drawImage(bay,43,117,994,241);
 rect(43,358,994,62,ink);text(540,399,'达标线 '+limit+' 分　·　'+(game.next?'搜救中':game.own.score>=limit?'已达标':'还差 '+(limit-game.own.score)+' 分'),28,cream,'center');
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
 text(55,1010,'北岬海峡　·　第四十轮',25,'#854031');
 text(1020,1010,'听潮员 阿橘',24,'#854031','right');
 card.toBlob(b=>download(b,'target.png'));
}
useCanvas($('logo'));star(24,24,23,honey);star(24,24,13,brass);
for(const [id,fn] of Object.entries({
 close:hide,help,cases,exam,lab,sandbox,curve,log:historyLog,duel:match,ledger,json:exportJSON,poster,
 boat0:()=>search(0),boat1:()=>search(1),listen:()=>game.next?listen():report(),
 next,fast,undo,restart:()=>start(),down:()=>setLine(limit-1),up:()=>setLine(limit+1),
 fresh:()=>start(randomBook()),reset:()=>start(example,1000,11,3)
}))bind(id,fn);
$('limit').oninput=()=>setLine(+$('limit').value);
update();motion();document.body.dataset.ready='yes';
