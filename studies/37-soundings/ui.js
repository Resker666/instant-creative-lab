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

const key='soundings-lab-37-v1';
const short=v=>names[v][0],fogName=s=>s.shared?'共雾':'散雾';
const label=s=>s.n+' 塔 · '+fogName(s)+' '+s.f+'%';
const chance=x=>x==null?'—':x>.99995&&x<1?'&gt;99.99%':x<.00005&&x>0?'&lt;0.01%':pct(x);
const diff=x=>(x>1e-10?'+':'')+fmt(100*x,3);
const round=()=>isSample(book)?'示例局':'随机局';
const following=(a,i)=>a.rows[i].side;
let q=cfg(),book=example,mode=3,choices=[],task=-1,done=[false,false,false];
let game,row,last=0;
try{
 const o=JSON.parse(localStorage.getItem(key));
 if(o&&legal(o.q)&&proper(o.book)&&valid(o.mode,0,3)&&valid(o.task,-1,2)&&
   Array.isArray(o.choices)&&o.choices.length<=12&&o.choices.every(i=>valid(i,0,1))&&
   Array.isArray(o.done)&&o.done.length===3&&o.done.every(i=>typeof i==='boolean')){
   ({q,book,mode,choices,task,done}=o);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({q,book,mode,choices,task,done}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function start(s=q,b=book,i=mode,n=0,j=task){
 hide();q={...s};book=b;mode=i;task=j;choices=auto(q,b,i).slice(0,n);update();
}
function choose(s=q,i=mode){hide();q={...s};mode=i;update()}
function search(v){if(game.next){hide();choices.push(v);update()}}
function fast(){
 if(!game.next){lab();return}
 choices.push(...auto(q,book,mode).slice(choices.length));update();
}
const small=matchMedia('(max-width:600px)'),still=matchMedia('(prefers-reduced-motion:reduce)');
function scene(t){
 const w=small.matches?408:700,c=$('sea');
 if(c.width!==w){c.width=w;c.height=w===408?156:168}
 paint(c,q,row,t);
}
function tick(t){
 if(still.matches)return;
 if(t-last>95&&!document.hidden&&!$('modal').open){last=t;scene(t/1000)}
 requestAnimationFrame(tick);
}
function motion(){if(still.matches)scene(0);else requestAnimationFrame(tick)}
small.onchange=()=>scene(0);still.onchange=motion;
const limits={n:[1,12,1],f:[0,60,5],h:[50,90,5]};
function change(key,x){choose({...q,[key]:x})}
function init(){
 useCanvas($('logo'));dial(24,24,0,0);
 bind('shared',()=>choose({...q,shared:true}));
 bind('local',()=>choose({...q,shared:false}));
 bind('glint',()=>glint());
 const labels={n:'灯塔数量',f:'起雾概率',h:'听潮准确率'};
 $('sliders').innerHTML=Object.keys(labels).map(id=>`<div class="dial">
  <label for="${id}">${labels[id]} <b id="${id}Val"></b></label><button id="${id}Down" aria-label="减少${labels[id]}">−</button>
  <input id="${id}" min="${limits[id][0]}" max="${limits[id][1]}" type="range" step="${limits[id][2]}">
  <button id="${id}Up" aria-label="增加${labels[id]}">＋</button></div>`).join('');
 for(const id of Object.keys(labels)){
   $(id).oninput=()=>change(id,+$(id).value);
   bind(id+'Up',()=>change(id,q[id]+limits[id][2]));bind(id+'Down',()=>change(id,q[id]-limits[id][2]));
 }
 bind('next',()=>game.next?search(following(row,mode)):report());
 for(const j of [0,1])bind('boat'+j,()=>search(j));
 bind('reset',()=>start(cfg(),example,3,0,-1));bind('restart',()=>start());
 bind('undo',()=>{choices.pop();update()});bind('fresh',()=>start(q,randomBook(),mode,0,-1));
 bind('fast',fast);
}
function timeline(){
 const n=choices.length;
 let out='<b>搜救规则</b>'+nights.map(j=>j<n?btn('night'+j,j+1,'day'):`<small class="${j===n?'now':''}">${j+1}</small>`).join('')+'<small>'+(game.next?'建议':'末夜')+'</small><small>获</small>';
 for(const i of [-1,...modes]){
   out+=i===-1?'<b>我的选择</b>':btn('rule'+i,rules[i]);
   for(const j of nights){
     const a=game.log[j];
     if(!a){out+='<i></i>';continue}
     const v=i===-1?a.chosen:following(a,i),ok=v===a.y;
     const help=`第 ${j+1} 夜搜${names[v]}，${ok?'找到':'扑空'}`;
     out+=`<i title="${help}" aria-label="${help}" class="${ok?'hit':'miss'}">${ok?'✓':'×'}</i>`;
   }
   const v=i===-1?game.next?null:row.chosen:following(row,i);
   out+=v===null?'<b>·</b>':`<b class="side${v}">${short(v)}${i>=0&&row.rows[i].tie?'*':''}</b>`;
   out+=`<b>${i===-1?game.own:game.scores[i]}</b>`;
 }
 $('timeline').innerHTML=out;
 for(const i of modes){
   bind('rule'+i,()=>choose(q,i));$('rule'+i).setAttribute('aria-pressed',mode===i);
 }
 seq(n).forEach(j=>bind('night'+j,()=>ledger(j)));
}
function update(){
 game=play(q,book,choices);row=game.next??game.log.at(-1);
 const n=choices.length,prev=game.log.at(-1),pick=row.rows[mode];
 $('clock').textContent=game.next?'第 '+(n+1)+' / 12 夜':'十二夜结束';
 $('round').textContent=round()+' · '+fogName(q);
 $('score').textContent='找到 '+game.own+' 艘';
 const cols=`repeat(${q.n},minmax(0,1fr)) var(--station)`;
 for(const id of ['lamps','areas'])$(id).style.gridTemplateColumns=cols;
 const signals=[...row.v,row.ear];
 $('areas').innerHTML=signals.map((_,i)=>btn('area'+i,'')).join('');
 $('lamps').innerHTML=signals.map((x,i)=>btn('lamp'+i,
   `${i<q.n?letters[i]:'听潮站'}<span>${i<q.n?short(x):'报'+names[x]}</span>`,'s'+x)).join('');
 signals.forEach((_,i)=>{
   $('area'+i).setAttribute('aria-label',i===q.n?'听潮站的报告':'查看 '+letters[i]+' 塔的报告');
   for(const id of ['area','lamp'])bind(id+i,()=>record(i));
 });
 $('shared').setAttribute('aria-pressed',q.shared);$('local').setAttribute('aria-pressed',!q.shared);
 $('glint').textContent='随光率 '+q.g+'% ▾';
 for(const id of Object.keys(limits)){
   $(id).value=q[id];$(id+'Val').textContent=q[id]+(id==='n'?'':'%');
   $(id+'Down').disabled=q[id]===limits[id][0];$(id+'Up').disabled=q[id]===limits[id][1];
 }
 for(const i of [0,1]){
   $('boat'+i).disabled=!game.next;
   const value=mode===0?(i?q.n-row.k:row.k)+' 塔':chance(i?1-pick.p:pick.p);
   $('boat'+i).innerHTML=`<b>${game.next?'搜':''}${names[i]}</b><small>${game.next?value:'出现 '+game.log.filter(x=>x.y===i).length+' 次'}</small>`;
 }
 $('next').innerHTML=game.next?`${rules[mode]}<br class="narrow"> 跟搜${names[pick.side]} ›`:'查看战报';
 $('news').innerHTML=(prev?`第 ${n} 夜在${names[prev.y]}，你${prev.y===prev.chosen?'找到了':'扑空了'}。`:'每夜只搜一湾。点塔或听潮员看依据。')+
  (game.next?`<b>${row.k} 塔报西，${q.n-row.k} 塔报东，听潮站报${short(row.ear)}。${pick.tie?'平票搜西。':''}</b>`:'<b>切换条件可复盘。</b>');
 $('p').textContent='单塔准确率 '+pct(single(q))+' ⓘ';
 $('decision').textContent=guides[mode]+' 调参保留你的选择。';
 $('undo').disabled=!n;$('fast').textContent=game.next?'跟到终局':'理论对照';
 $('goal').hidden=task<0;
 if(task>=0){
   const ok=solved(task,q,book,mode,game);if(ok)done[task]=true;
   const hint=task===2?'已改 '+game.log.filter(x=>x.rows[3].side!==x.chosen).length+' 夜。':
     task===1?'当前优势 '+diff(lift(q,q.n))+' 个百分点。':'全报西且听潮站报东时，西湾概率 '+chance(predict(q,q.n,1).rows[3].p)+'。';
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${goals[task][0]}</b>　${goals[task][1]} ${hint} ${link('again','重新接手')}　${link('leave','退出挑战')}`;
   bind('leave',()=>{task=-1;update()});bind('again',()=>take(task));
 }
 timeline();scene(last/1000);save();
}

function bars(a){
 const rows=[['仅看灯塔',a.before],['加听潮 · 假定独立',a.rows[2].p],['加听潮 · 联合推断',a.rows[3].p]];
 return '<div class="bars">'+rows.map(([name,p])=>
  `<div class="spread"><b>西 ${chance(p)}</b><span>${name}</span><b>东 ${chance(1-p)}</b></div><div class="track"><i style="width:${p*100}%"></i></div>`).join('')+'</div>';
}
const countText=(s,a)=>`${a.k} 塔报西、${s.n-a.k} 塔报东，听潮站报${names[a.ear]}`;
const sky=a=>q.shared?(a.weather[0]===null?'晴夜':'共雾，反光在'+names[a.weather[0]]):a.weather.filter(x=>x!==null).length+' 塔遇雾';
function record(i){
 const ear=i===q.n,v=ear?row.ear:row.v[i];
 const why=ear?`我靠船声辨位，准确率 ${q.h}%。反光不会影响我的判断。听潮站只提供方向，画面中的声波代表这份报告。`:
  `晴夜我有 80% 的机会看对。起雾后，我有 ${q.g}% 的机会跟随反光，反光和真船在哪儿互不相关。综合两种天气，单塔准确率是 ${pct(single(q))}。`;
 show((ear?'听潮员 · 阿橘':letters[i]+' 号灯塔')+'报'+names[v],
  `<p class="inset">${why}</p><p>${game.next?'今晚':'末夜'}，${countText(q,row)}。</p>`+bars(row)+
  '<p class="note">第一行按所选雾况计算。假定独立把每座灯塔当成一次独立观测。联合推断会在共雾时考虑同一道反光。</p>'+
  actions(btn('math','拆解概率'),game.next?btn('follow','听它的，搜'+names[v],'main'):''));
 bind('math',()=>ledger());if(game.next)bind('follow',()=>search(v));
}
function ledger(j=Math.min(11,choices.length)){
 const a=game.log[j]??row,s=q;
 show('第 '+(j+1)+' 夜 · 拆解概率',
  `<p>${countText(s,a)}。${j<choices.length?'当夜'+sky(a)+'，船在'+names[a.y]+'，你搜了'+names[a.chosen]+'。':'还没出航，尚不知道实际天气。'}</p>`+
  bars(a)+
  (q.shared?`<p class="inset">共雾原本有 ${q.f}% 的可能。看到这批报告后，共雾概率变为 <b>${chance(a.fog)}</b>。${q.f?'起雾时，多座塔可能被同一道反光误导。':'起雾概率为零，灯塔各自观测。'}</p>`:
    '<p class="inset">散雾中每座塔各自遇雾，各自看到反光。给定船位，灯塔报告相互独立，两种概率算法会得出相同的建议。</p>')+
  table('规则 西湾概率 东湾概率 建议',a.rows.map((r,i)=>[link('use'+i,rules[i]),chance(r.p),chance(i?1-r.p:null),names[r.side]]),mode)+
  '<p class="note">灯塔多数只比票数。点规则名回到本局采用。切换设置会按同一批签从头重算。</p>'+
  actions(j?btn('prev','‹ 前一夜'):'',btn('math','手算过程'),btn('edit','改一票试试','main'),j<Math.min(11,choices.length)?btn('later','后一夜 ›'):btn('review','复盘')));
 modes.forEach(i=>bind('use'+i,()=>choose(q,i)));
 if(j)bind('prev',()=>ledger(j-1));
 if(j<Math.min(11,choices.length))bind('later',()=>ledger(j+1));else bind('review',historyLog);
 bind('math',()=>math(q,a,()=>ledger(j)));bind('edit',()=>sandbox(q,a.v,a.ear));
}
function math(s,a,back){
 const e=evidence(s,a.k),pr=single(s);
 const tiny=v=>v===0?'0':v<.0001?v.toExponential(3):fmt(v,7);
 const lines=[0,1].map(i=>{
   const sound=s.h/100,ac=i===a.ear?sound:1-sound;
   return [names[i],...(s.shared?[tiny(e.clear[i]),tiny(e.fog)]:[]),tiny(e.joint[i]),pct(ac),tiny(e.joint[i]*ac)];
 });
 show('手算 · 这组报告有多可能？',
  `<p>${label(s)}，${countText(s,a)}。令 L(x) = x 的 ${a.k} 次方乘 (1 − x) 的 ${s.n-a.k} 次方，表示单塔报西概率为 x 时，这一串灯色按原顺序出现的概率。</p>`+
  (s.shared?`<p>若船在西湾，晴夜一项为 ${100-s.f}% × L(0.8)。若船在东湾，改用 L(0.2)。</p>
   <p>共雾一项对两湾相同。反光方向等可能，取 L(${fmt(s.g/100)}) 和 L(${fmt(1-s.g/100)}) 的平均，再乘 ${s.f}%。两项相加得到灯阵概率。</p>`:
   `<p>散雾时单塔准确率 ${pct(pr)}。若船在西湾，灯阵概率为 L(${fmt(pr,4)})，在东湾则为 L(${fmt(1-pr,4)})。</p>`)+
  table(s.shared?'船位 晴夜项 共雾项 灯阵 听潮 合计':'船位 灯阵 听潮 合计',lines)+
  `<p class="inset">灯阵概率乘听潮报告的概率，得到合计。两湾先验各一半，西湾合计除以两边合计之和，得到西湾概率 ${chance(a.rows[3].p)}。</p>`+
  '<p class="note">表内为近似值，计算使用未舍入数值。零次方取 1。</p>'+actions(btn('back','返回','main')));
 bind('back',back);
}
function sandbox(s,v,ear){
 const a=predict(s,v.filter(x=>!x).length,ear);
 show('改一票试试 · '+fogName(s),
  '<p>点任意一塔或听潮站，把它的报告翻到另一边。这里是试算，不改本局或成绩。</p>'+
  '<div class="lineup">'+[...v,ear].map((x,i)=>btn('flip'+i,`${i===s.n?'听潮':letters[i]}<br>${short(x)}`,x?'east':'')).join('')+'</div>'+
  `<p>${countText(s,a)}。联合推断建议搜<b>${names[a.rows[3].side]}</b>。</p>`+bars(a)+
  `<p class="inset">${s.shared?'共雾概率从 '+s.f+'% 更新到 '+chance(a.fog)+'。':'各座灯塔独立遇雾。'} 单塔准确率 ${pct(single(s))}，听潮准确率 ${s.h}%。</p>`+
  actions(btn('toggle','换成'+(s.shared?'散雾':'共雾')),btn('math','手算过程'),btn('resetTest','十西一东','main')));
 seq(s.n).forEach(i=>bind('flip'+i,()=>sandbox(s,v.map((x,j)=>i===j?1-x:x),ear)));
 bind('flip'+s.n,()=>sandbox(s,v,1-ear));bind('toggle',()=>sandbox({...s,shared:!s.shared},v,ear));
 bind('math',()=>math(s,a,()=>sandbox(s,v,ear)));bind('resetTest',()=>sandbox(cfg(),seq(10).fill(0),1));
}
function cases(){
 const s=cfg(),xs=[9,10].map(k=>predict(s,k,1));
 show('十票之谜 · 最后一票改变了什么？',
  '<p>听潮站报东湾。灯塔原本有九座报西、一座报东。现在把最后一座也改成西湾。你会更有把握往西搜吗？</p>'+
  table('西∶东 共雾概率 仅塔推西 加听潮推西 建议',xs.map(a=>[
    a.k+' ∶ '+(10-a.k),pct(a.fog),pct(a.before),pct(a.rows[3].p),names[a.rows[3].side]
  ]),1)+
  '<p class="inset">十座塔一起指西，更符合它们都看到了同一道反光的情形。于是联合推断给了另一种观测方式更多分量，搜救艇转向东湾。</p>'+
  '<p>若每座塔独立遇雾，仍是同样的十票和听潮报告，西湾概率就会达到 <b>'+pct(predict({...s,shared:false},10,1).rows[3].p)+'</b>。这里用的都是默认参数。</p>'+
  '<p class="note">示例的第一夜和第十二夜报告完全一样。试试同一种判断能否两次都找对。载入会重置设置、退出挑战，之前几夜按联合推断跟搜。</p>'+
  actions(btn('edit','改一票试试','main'),btn('first','载入第一夜'),btn('lastNight','载入第十二夜')));
 bind('edit',()=>sandbox(s,seq(10).fill(0),1));bind('first',()=>start(s,example,3,0,-1));bind('lastNight',()=>start(s,example,3,11,-1));
}
function historyLog(){
 show('逐夜复盘 · '+round(),
  `<p>${label(q)}，随光率 ${q.g}%，听潮站 ${q.h}%。点夜次拆解当时的概率。所有建议按当前参数重算。</p>`+
  (choices.length?table('夜 西∶东 听潮 联合推西 实际 我',game.log.map((a,j)=>[link('entry'+j,j+1),a.k+' ∶ '+(q.n-a.k),short(a.ear),chance(a.rows[3].p),short(a.y),short(a.chosen)])):'<p>还没有出航记录。</p>')+
  actions(btn('count','拆解概率'),btn('results','查看战报','main')));
 game.log.forEach((a,i)=>bind('entry'+i,()=>ledger(i)));bind('count',()=>ledger());bind('results',report);
}
function report(){
 const n=choices.length;
 show('搜救战报 · 已过 '+n+' 夜',
  `<p class="inset">${round()}，你找到了 ${game.own} 艘。「假定独立」和「联合推断」有 ${game.log.filter(a=>a.rows[2].side!==a.rows[3].side).length} 夜建议不同。</p>`+
  table('搜救规则 本局找到 共雾重算 散雾重算',rules.map((r,i)=>[r,game.scores[i],
    ...[true,false].map(shared=>play({...q,shared},book,choices).scores[i])]),mode)+
  '<p>两种雾况使用同一批船位、天气签和观测签。散雾时每塔各用一对天气和反光签，共雾时共用 A 塔的那一对签。切换后，灯塔实际报告也可能改变。</p>'+
  actions(btn('review','逐夜复盘'),btn('numbers','理论对照','main'),btn('print','存海报')));
 bind('review',historyLog);bind('numbers',lab);bind('print',poster);
}

function glint(){
 show('随光率 · 起雾时灯塔跟着什么走？',
  `<p>晴夜单塔有 80% 的机会看对。起雾时看到一道反光，方向与船位无关，东、西等可能。观测员以「随光率」报告反光所在的海湾，其余时候报另一侧。雾中单塔准确率始终是 50%。</p>
  <p class="inset">单塔准确率 = ${100-q.f}% × 80% + ${q.f}% × 50% = ${pct(single(q))}。</p>
  <p>共雾时，全部灯塔同时遇雾，看见同一个反光方向。散雾时，各塔分别遇雾，各自看到反光。听潮站始终独立于天气。点随光率调节设置。</p>`+
  table('随光率 共雾下错误相关系数 十西一东推西',glints.map(g=>{
    const s={...q,n:10,g,shared:true};
    return [link('set'+g,g+'%'),fmt(stats(s).rho,3),chance(predict(s,10,1).rows[3].p)];
  }),glints.indexOf(q.g))+
  '<p class="note">相关系数衡量两座塔判断错误是否容易一起发生。表末列固定十塔都报西、听潮报东，按当前起雾概率和听潮准确率推算。</p>'+
  actions(btn('numbers','灯阵实验室')));
 glints.forEach(g=>bind('set'+g,()=>choose({...q,g})));bind('numbers',lab);
}
const settings=s=>`${s.n} 座塔，起雾概率 ${s.f}%，随光率 ${s.g}%，听潮准确率 ${s.h}%。`;
const tabs=s=>'<div class="pair">'+btn('both','共雾',s.shared?'main':'')+btn('each','散雾',s.shared?'':'main')+'</div>';
function wire(s,fn){
 bind('both',()=>fn({...s,shared:true}));bind('each',()=>fn({...s,shared:false}));
}
function lab(s=q){
 const a=stats(s),worlds=[true,false].map(shared=>stats({...s,shared}));
 show('灯阵实验室 · '+fogName(s),tabs(s)+
  `<p>${settings(s)} 每座灯塔的准确率都是 ${pct(single(s))}。下面按所有报告组合的发生概率计算，切换页签只做对照。</p>`+
  table('搜救规则 共雾准确率 散雾准确率 本页每12夜',rules.map((r,i)=>[r,...worlds.map(x=>pct(x.accuracy[i])),fmt(a.accuracy[i]*12,3)+' 艘']),mode)+
  `<p class="inset">${fogName(s)}下，所有塔一起报错的概率为 ${chance(a.allWrong)}。灯塔全票一致时，错误率为 ${chance(a.allWrong/a.unanimous)}。假定独立和联合推断有 ${chance(a.differ)} 的夜晚会选不同的海湾。</p>
  <h3>有九成五把握，还会扑空吗？</h3>`+
  table('概率算法 高把握夜占比 其中扑空 Brier分数',[0,1].map(i=>[rules[i+2],chance(a.strong[i]),
    a.strong[i]?chance(a.wrong[i]/a.strong[i]):'—',fmt(a.loss[i],4)]))+
  '<p class="note">高把握指给所选海湾至少 95% 概率。若没有这样的夜晚，扑空率空缺。Brier 分数为西湾概率与实际结果（西 1、东 0）之差的平方的平均值，越小越准。</p>'+
  actions(btn('adopt','采用雾况'),btn('more','增设一站','main'),btn('edit','模拟改票')));
 wire(s,lab);bind('adopt',()=>choose(s));bind('more',()=>scan(s));bind('edit',()=>sandbox(s,row.v,row.ear));
}
function scan(s=q){
 const lines=seq(23).map(i=>[at(s,i+2).accuracy[0],at(s,i+1).accuracy[3]]);
 const first=lines.findIndex(([x,y])=>y-x>=.01-1e-12);
 show('增设一站 · 多一座塔，还是多一双耳朵？',tabs(s)+
  `<p>已有若干座灯塔。一个新席位可再建一塔，或增加一座准确率 ${s.h}% 的听潮站。比较相同席位数，灯塔多数与联合推断谁更准。</p>
  <canvas id="plot" width="990" height="326" role="img" aria-label="再建一塔和增设听潮站的准确率，下表列出比较结果"></canvas>
  <p class="inset">${first<0?'在表中范围内，增加听潮站的优势没有达到 1 个百分点。':'已有 '+(first+1)+' 座塔时，听潮站的优势首次达到至少 1 个百分点。'}${s.shared?'只看灯塔，无限增建的准确率上限为 '+pct(1-s.f/200)+'。':'散雾下，持续增建独立灯塔，准确率趋近 100%。'}</p>`+
  table('已有塔数 再建一塔 加听潮站 优势(百分点)',lines.map(([x,y],i)=>[
   i<12?link('take'+(i+1),i+1):i+1,pct(x),pct(y),diff(y-x)
  ]),s.n-1)+
  '<p class="note">横轴为已有塔数。点 1 至 12 座可在本局采用该塔数、页签雾况和联合推断。小数按未舍入的概率相减。</p>'+
  actions(btn('numbers','回实验室')));
 useCanvas($('plot'));rect(0,0,990,326,ink);
 ctx.font='bold 24px system-ui';ctx.textAlign='right';
 const X=i=>108+38*i,Y=p=>262-(p-.5)*382;
 for(const y of [.5,.6,.7,.8,.9,1]){
   ctx.fillStyle=cream;ctx.fillText(pct(y),90,Y(y)+8);rect(108,Y(y),836,1,'#72677c');
 }
 ctx.textAlign='center';ctx.fillStyle=cream;
 lines.forEach((_,j)=>{if(!(j%2))ctx.fillText(j+1,X(j),302)});
 for(const [i,n,c] of [[0,'再建一塔',honey],[1,'加听潮站',aqua]]){
   ctx.fillStyle=c;ctx.fillText(n,300+410*i,42);
   lines.forEach((pair,j)=>{
     if(j)line(X(j-1),Y(lines[j-1][i]),X(j),Y(pair[i]),c,3);
     oval(X(j),Y(pair[i]),i?4:6,i?4:6,c);
   });
 }
 wire(s,scan);nights.forEach(i=>bind('take'+(i+1),()=>choose({...s,n:i+1},3)));bind('numbers',()=>lab(s));
}
function take(i){
 const s=[cfg(10,5),cfg(1),cfg()][i];start(s,example,3,0,i);
}
function exam(){
 show('听潮员挑战 · '+done.filter(Boolean).length+' / 3',
  '<p>接手将载入指定示例，选择联合推断。前两项调到目标即可，第三项请完成十二夜。</p>'+
  goals.map(([a,b],i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${a}</h3>${btn('task'+i,'接手')}</div><p>${b}</p></div>`).join(''));
 goals.forEach((_,i)=>bind('task'+i,()=>take(i)));
}
function help(){
 show('玩法 · 今夜听谁的？',
  '<p class="inset">先点「十票之谜 → 改一票试试」。把一座塔翻到东湾，观察联合推断的建议。再切换到散雾，报告不变，结论会怎样？</p>'+
  '<p>每夜有一条船待援，只能搜一湾。橙灯报西，碧灯报东。点灯塔或戴耳机的阿橘听意见，点海湾出航。点搜救簿左侧切换规则，再点金色按钮跟搜。平票标 *，搜西湾。</p>'+
  rules.map((r,i)=>`<p><b>${r}</b>　${guides[i]}</p>`).join('')+
  '<h3>谁知道今晚是否起雾？</h3><p>出航前只知道起雾概率。晴夜各塔独立观测，准确率 80%。起雾后，塔受与船位无关的反光影响。共雾时各塔共享天气与反光。散雾时各自遇雾、各看各的反光。听潮站靠声音辨位，独立于天气。画面和声波只作示意。</p>'+
  '<p>出航后点夜次查当夜船位、天气和概率。示例是特意挑选的故事。换一局会重抽十二夜，逐夜独立、两湾等可能。同局重来保留签号。调参会按同一批签重算各条建议，保留你下过的搜救令。</p>'+
  actions(btn('story','十票之谜','main'),btn('how','随光率'),btn('tasks','挑战')));
 bind('story',cases);bind('how',glint);bind('tasks',exam);
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportJSON(){
 const data={version:1,q,mode,rules,names,choices,game,shown:book.slice(0,choices.length),sample:isSample(book),
  stats:stats(q),expansion:seq(23).map(i=>({existing:i+1,extraTower:at(q,i+2).accuracy[0],newStation:at(q,i+1).accuracy[3]})),
  note:'0 西，1 东。n 是塔数，f 是起雾概率，h 是听潮准确率，g 是随光率，后三者单位为百分数。shared 表示共雾。shown 仅列已出航的签，依次为船位、听潮签和每塔的天气、反光、观测签。game.next 只列当前可见报告及推算。rows.p 是西湾概率，fog 是共雾后验。loss、strong、wrong 依次为两个概率算法的 Brier 分数、高把握占比、高把握且扑空的概率。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'soundings.json');
}
function poster(){
 const card=surface(1080,1056),bay=surface(700,168),n=choices.length;
 paint(bay,q,row,0);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1056,ink);rect(16,16,1048,1024,honey);rect(20,20,1040,1016,'#fff1d1');
 text(55,90,'雾角听潮站',54);text(1020,85,round()+' · '+label(q),33,'#8b3928','right');
 ctx.drawImage(bay,43,117,994,239);
 rect(43,356,994,62,ink);
 text(540,397,(game.next?'当夜':'末夜')+' · '+countText(q,row),29,cream,'center');
 text(55,483,'已过 '+n+' 夜，找到 '+game.own+' 艘',33);
 text(1020,481,'随光率 '+q.g+'%　听潮 '+q.h+'%',28,'#8b3928','right');
 const cells=(y,cols,c)=>cols.forEach((s,i)=>text([72,422,685,922][i],y,s,28,c,i?'center':'left'));
 rect(45,511,990,59,ink);cells(551,['规则','西湾概率','建议','已找到'],ivory);
 row.rows.forEach((r,i)=>{
   const y=625+i*61;
   if(i===mode)rect(45,y-42,990,56,'#b5e4ca');
   cells(y,[rules[i],i?chance(r.p).replace('&lt;','<').replace('&gt;','>'):'只数票',names[r.side],game.scores[i]],ink);rect(46,y+13,987,2,'#d7ac72');
 });
 text(55,884,'我的搜救记录',32);text(1020,880,'青色找到，红色扑空',25,'#893527','right');
 nights.forEach(j=>{
   const a=game.log[j],x=56+j*81;
   rect(x,904,73,56,!a?'#ebd5aa':a.chosen===a.y?'#096964':'#ab4335');
   text(x+36,942,j+1,26,a?cream:ink,'center');
 });
 text(55,1010,'北岬海峡　·　第三十七轮',25,'#854031');
 text(1020,1010,'听潮员 阿橘',24,'#854031','right');
 card.toBlob(b=>download(b,'soundings.png'));
}
init();
for(const [id,fn] of Object.entries({close:hide,help,case:cases,exam,lab,p:glint,scan,log:historyLog,ledger,json:exportJSON,poster}))bind(id,fn);
update();motion();document.body.dataset.ready='yes';
