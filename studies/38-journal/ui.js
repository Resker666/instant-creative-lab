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

const key='north-cape-journal-38-v1',short=v=>names[v][0];
const chance=x=>x===null?'—':x>.99995&&x<1?'&gt;99.99%':x>0&&x<.00005?'&lt;0.01%':pct(x);
const prob=x=>x>0&&x<.00001?x.toExponential(3):fmt(x,7);
const round=()=>titleOf(book);
const following=(a,i)=>a.rows[i].side;
const decks=['散雾','共雾'];
const explanations=['十座塔各算一票。','不读旧记录，用开局估计推断。','学习准确率，始终假定各塔独立遇雾。','先估计两类雾况的可能性，再合并预测。'];
let prior=1,strength=1,book=example,secret=1,mode=3,choices=[],task=-1,done=[false,false,false];
const tabs=(z,labels)=>'<div class="tabs">'+labels.map((a,i)=>btn('tab'+i,a,i===z?'main':'')).join('')+'</div>';
let game,row,last=0;
try{
 const o=JSON.parse(localStorage.getItem(key));
 if(o&&priors.includes(o.prior)&&[1,10].includes(o.strength)&&valid(o.secret,0,1)&&proper(o.book)&&valid(o.mode,0,3)&&valid(o.task,-1,2)&&
   Array.isArray(o.choices)&&o.choices.length<=12&&o.choices.every(i=>valid(i,0,1))&&
   Array.isArray(o.done)&&o.done.length===3&&o.done.every(i=>typeof i==='boolean')){
   ({prior,strength,book,secret,mode,choices,task,done}=o);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({prior,strength,book,secret,mode,choices,task,done}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function start(b=book,z=secret,p=prior,u=strength,i=mode,n=0,j=task){
 hide();book=b;secret=z;prior=p;strength=u;mode=i;task=j;
 choices=n?auto(p,b,i,u).slice(0,n):[];update();
}
function choose(p=prior,u=strength,i=mode){hide();prior=p;strength=u;mode=i;update()}
function search(v){if(game.next){hide();choices.push(v);update()}}
function fast(){
 if(!game.next){lab();return}
 choices.push(...auto(prior,book,mode,strength).slice(choices.length));update();
}
const small=matchMedia('(max-width:600px)'),still=matchMedia('(prefers-reduced-motion:reduce)');
function scene(t){
 const w=small.matches?408:700,c=$('sea');
 if(c.width!==w){c.width=w;c.height=w===408?156:164}
 paint(c,row,t,choices.length);
}
function tick(t){
 if(still.matches)return;
 if(t-last>95&&!document.hidden&&!$('modal').open){last=t;scene(t/1000)}
 requestAnimationFrame(tick);
}
function motion(){if(still.matches)scene(0);else requestAnimationFrame(tick)}
small.onchange=()=>scene(0);still.onchange=motion;
function init(){
 useCanvas($('logo'));openBook(24,27,.53,0,5);
 $('prior').max=priors.length-1;
 $('prior').oninput=()=>choose(priors[+$('prior').value]);
 bind('down',()=>choose(priors[priors.indexOf(prior)-1]));
 bind('up',()=>choose(priors[priors.indexOf(prior)+1]));
 bind('rapid',()=>choose(prior,1));bind('steady',()=>choose(prior,10));
 bind('reset',()=>start(example,1,1,1,3,0,-1));bind('restart',()=>start());
 bind('fresh',()=>{const z=+(Math.random()<.5);start(randomBook(z),z,prior,strength,mode,0,-1)});
 bind('undo',()=>{choices.pop();update()});bind('fast',fast);
 bind('next',()=>game.next?search(following(row,mode)):report());
 for(const j of [0,1])bind('boat'+j,()=>search(j));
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
   bind('rule'+i,()=>choose(prior,strength,i));$('rule'+i).setAttribute('aria-pressed',mode===i);
 }
 seq(n).forEach(j=>bind('night'+j,()=>ledger(j)));
}
function update(){
 game=play(prior,book,choices,strength);row=game.next??game.log.at(-1);
 const n=choices.length,prev=game.log.at(-1),pick=row.rows[mode];
 $('clock').textContent=game.next?'第 '+(n+1)+' / 12 夜':'十二夜结束';
 $('round').textContent=round()+(game.next?'':' · '+decks[secret]);
 $('score').textContent='找到 '+game.own+' 艘';
 const cols=`repeat(10,minmax(0,1fr)) var(--station)`;
 for(const id of ['lamps','areas'])$(id).style.gridTemplateColumns=cols;
 const signals=[...row.v,row.ear];
 $('areas').innerHTML=signals.map((_,i)=>btn('area'+i,'')).join('');
 $('lamps').innerHTML=signals.map((x,i)=>btn('lamp'+i,
   `${i<10?letters[i]:'听潮站'}<span>${i<10?short(x):'报'+names[x]}</span>`,'s'+x)).join('');
 signals.forEach((_,i)=>{
   $('area'+i).setAttribute('aria-label',i===10?'听潮站的报告':'查看 '+letters[i]+' 塔的报告');
   for(const id of ['area','lamp'])bind(id+i,()=>record(i));
 });
 const j=priors.indexOf(prior);
 $('prior').value=j;$('prior').setAttribute('aria-valuetext',prior+'%');
 $('initial').textContent=prior+'%';$('down').disabled=j===0;$('up').disabled=j===priors.length-1;
 $('rapid').setAttribute('aria-pressed',strength===1);$('steady').setAttribute('aria-pressed',strength===10);
 $('ear').textContent='听潮估计 '+pct(game.state.h)+' ⓘ';
 $('belief').innerHTML=['听报前','收到报告',game.next?'待揭晓':'已揭晓'].map((s,i)=>
   `<div><small>${s}</small><b>${i===2&&game.next?'？':chance([row.before,row.mid,game.state.w][i])}</b></div>`).join('');
 $('track').firstChild.style.width=(game.next?row.mid:game.state.w)*100+'%';
 for(const i of [0,1]){
   $('boat'+i).disabled=!game.next;
   const value=mode===0?(i?10-row.k:row.k)+' 塔':chance(i?1-pick.p:pick.p);
   $('boat'+i).innerHTML=`<b>${game.next?'搜':''}${names[i]}</b><small>${game.next?value:'出现 '+game.log.filter(x=>x.y===i).length+' 次'}</small>`;
 }
 $('next').innerHTML=game.next?`${rules[mode]}<br class="narrow"> 跟搜${names[pick.side]} ›`:'查看战报';
 $('news').innerHTML=(prev?`第 ${n} 夜在${names[prev.y]}，你${prev.y===prev.chosen?'找到了':'扑空了'}。`:'每夜只搜一湾。点塔或听潮员看依据。')+
  (game.next?`<b>${row.k} 塔报西，${10-row.k} 塔报东，听潮站报${short(row.ear)}。${pick.tie?'平票搜西。':''}</b>`:'<b>切换条件可复盘。</b>');
 $('decision').textContent=explanations[mode]+' 调参保留你的选择。';
 $('undo').disabled=!n;$('fast').textContent=game.next?'跟到终局':'理论对照';
 $('goal').hidden=task<0;
 if(task>=0){
   const ok=solved(task,book,prior,strength,game);
   if(ok)done[task]=true;
   const hint=task===0?'结算后 '+chance(play(prior,book,[0],strength).state.w)+'。':
     task===1?'结算后 '+chance(game.state.w)+'。':'已改 '+game.log.filter(a=>a.chosen!==a.rows[3].side).length+' 夜。';
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${goals[task][0]}</b>　${goals[task][1]} ${hint} ${link('again','重新接手')}　${link('leave','退出挑战')}`;
   bind('leave',()=>{task=-1;update()});bind('again',()=>take(task));
 }
 timeline();scene(last/1000);save();
}

const countText=a=>`${a.k} 塔报西，${10-a.k} 塔报东，听潮站报${short(a.ear)}`;
const note=s=>`<p class="note">${s}</p>`;
const inset=s=>`<div class="inset">${s}</div>`;
const bar=(s,x)=>`<div class="spread"><span>${s}</span><b>${chance(x)}</b></div><div class="track"><i style="width:${100*x}%"></i></div>`;
function record(i){
 const cat=i===10,who=cat?'听潮员阿橘':letters[i]+' 塔',signal=a=>cat?a.ear:a.v[i];
 const hits=game.log.filter(a=>signal(a)===a.y).length;
 show(who+' · 报'+names[signal(row)],
  inset(`已揭晓 ${choices.length} 夜，${who} 报对 ${hits} 夜。听报前，逐夜学习估计${cat?'听潮站':'任意一座塔'}报对的概率为 ${chance(cat?row.h:row.rate)}。`)+
  (cat?'阿橘听船声，独立于灯塔。听潮估计会随船位揭晓而变化。':'每座塔的条件相同。共雾时，它们可能一起追着同一道反光走。模型用全部灯塔的记录估计单塔表现。')+
  (choices.length?table('夜 报告 船位 结果',game.log.map((a,j)=>[j+1,names[signal(a)],names[a.y],signal(a)===a.y?'✓':'×'])):'')+
  actions(btn('more',cat?'听潮估计':'模型笔记'),btn('proof','查看证据'),...(game.next?[btn('follow','跟搜'+names[signal(row)],'main')]:[])));
 bind('more',cat?ear:models);bind('proof',ledger);
 if(game.next)bind('follow',()=>search(signal(row)));
}
function ledger(j=Math.min(11,choices.length)){
 const a=game.log[j]??game.next,closed=a.y!==undefined;
 const info=closed?`船在${names[a.y]}，你搜了${names[a.chosen]}。十塔中有 ${a.j} 座报对。`:'船位尚未揭晓。两湾原本各占一半，先把两种可能都算进去。';
 const details=closed?`<h3>这次结果有多罕见？</h3>恰好 ${a.j} 塔报对的预测概率，在散雾下为 ${prob(a.prob[0])}，在共雾下为 ${prob(a.prob[1])}。这次结果把听报前共雾与散雾的概率之比乘以 <b>${fmt(a.prob[1]/a.prob[0],5)}</b>。`+
  note('船位已知时，听潮报对或报错的概率在两类模型中相同，会在比值里约掉。结算从听报前重算，同一份报告只计一次。'):
  note(`若船在西湾，就有 ${a.k} 塔报对，若在东湾就有 ${10-a.k} 塔报对。逐夜学习分别乘上听潮报出${names[a.ear]}的概率，再按两类模型的权重合并。`);
 show(`第 ${j+1} 夜 · 证据簿`,
  `<div class="spread">${j?link('prev','‹ 上一夜'):'<span></span>'} <b>${round()}</b> ${j<Math.min(11,choices.length)?link('later','下一夜 ›'):'<span></span>'}</div>`+
  inset(countText(a)+'。'+info)+
  '<div class="bars">'+bar('听报前 · 共雾可信度',a.before)+bar('收到报告',a.mid)+(closed?bar('船位揭晓后',a.after):'')+'</div>'+
  table('规则 西湾概率 建议 '+(closed?'结果':'跟随'),a.rows.map((r,i)=>[rules[i],chance(r.p),names[r.side]+(r.tie?'*':''),closed?r.side===a.y?'✓':'×':link('use'+i,'选用')]),mode)+
  details+note(`听潮估计 ${chance(a.h)}${closed?' → '+chance(a.nextH):''}。星号表示平票搜西。`)+
  actions(btn('review','逐夜复盘'),btn('curve','信任曲线'),btn('sheetClose','回去搜救','main')));
 if(j)bind('prev',()=>ledger(j-1));
 if($('later'))bind('later',()=>ledger(j+1));
 if(!closed)for(const i of modes)bind('use'+i,()=>choose(prior,strength,i));
 bind('review',historyLog);bind('curve',chart);bind('sheetClose',hide);
}
function historyLog(){
 const log=game.log;
 show('逐夜复盘 · '+round(),note('点夜数看当时的判断。改过起始信任或听潮更新速度后，四条规则会按新设定重算。')+
 (log.length?table('夜 报西 听潮 船位 我搜 共雾可信度',log.map((a,j)=>[link('read'+j,j+1),a.k,short(a.ear),short(a.y),short(a.chosen)+(a.chosen===a.y?'✓':'×'),chance(a.after)])):'还没出航。先看看今晚的报告。')+
 actions(btn('proof','查看证据'),btn('curve','信任曲线'),btn('summary','战报')));
 log.forEach((_,j)=>bind('read'+j,()=>ledger(j)));
 bind('proof',ledger);bind('curve',chart);bind('summary',report);
}
function report(){
 const n=choices.length,other=play(prior,book,choices,strength===1?10:1),w=game.state.w;
 const diff=game.log.filter((a,j)=>a.rows[3].side!==other.log[j].rows[3].side);
 const label=game.next?'还剩 '+(12-n)+' 夜。':`本局设定为${decks[secret]}。`;
 const total=[game.own,...game.scores,other.scores[3]];
 const labels=['你的选择',...rules.slice(0,3),'逐夜学习 · '+(strength===1?'快':'慢'),'逐夜学习 · '+(strength===1?'慢':'快')];
 show(round()+' · 搜救战报',inset(`${label}已搜 ${n} 夜，找到 ${game.own} 艘。起始信任 ${prior}%，结算后共雾可信度 ${chance(w)}。`)+
 table('规则 找到 扑空',labels.map((s,i)=>[s,total[i],n-total[i]]),mode+1)+
 `<h3>快慢两种记录法</h3>同样的听潮记录，有 ${diff.length} 夜给出了不同建议。`+
 note('两种更新速度不影响船位揭晓后的共雾可信度。单局胜负有偶然性，实验室可以查看同一环境的长期平均表现。')+
 actions(btn('review','逐夜复盘'),btn('curve','信任曲线'),btn('compare','理论对照','main')));
 bind('review',historyLog);bind('curve',chart);bind('compare',()=>lab(game.next?1:secret));
}
function ear(){
 const {hits,n}=game.state;
 show('阿橘的耳朵 · 听潮估计',
 inset(`已揭晓 ${n} 夜，听对 ${hits} 次。预估下次报对的概率为 ${chance(game.state.h)}。`)+
 table('记录法 初始对/错 更新后估计',[1,10].map((u,i)=>[i?'慢更新':'快更新',2*u+' / '+u,`${2*u+hits} / ${3*u+n} ≈ ${chance((2*u+hits)/(3*u+n))}`]),+(strength===10))+
 '<p>两本账开头都给阿橘三分之二的把握。快更新相当于先记两对一错，慢更新先记二十对十错。每揭晓一次船位，添一笔真实记录。</p>'+
 note('这两种贝塔先验的均值相同。慢更新更看重开局经验，短连胜和短连败的影响都小。若初始估计偏离实际很多，它也会纠正得更慢。')+
 actions(btn('useQuick','改用快更新'),btn('useSlow','改用慢更新')));
 bind('useQuick',()=>choose(prior,1));bind('useSlow',()=>choose(prior,10));
}
function models(z=1){
 const s=game.state,r=s.r[z],ms=families[z],weights=r.weights;
 const ranked=ms.map((m,i)=>({...m,w:weights[i]})).sort((a,b)=>b.w-a.w);
 const mean=k=>sum(ms.map((m,i)=>m[k]*weights[i]));
 show('模型笔记 · 已揭晓 '+s.n+' 夜',
 inset(`共雾可信度 ${chance(s.w)} 衡量整局的十塔是否共用一片天气。假如确实共雾，模型估计每夜起雾的概率为 ${chance(s.f)}。`)+
 `<p>散雾时各塔独立遇雾。共雾时它们同晴同雾，雾里还会看见同一道反光。两种环境下，反光方向都与船位无关。</p>`+
 tabs(z,['散雾 · 9 组','共雾 · 27 组'])+
 `<p>假定是${decks[z]}，单塔报对率估计为 ${chance(r.rate)}。${z?'晴天看准率估计为 '+chance(mean('p'))+'，雾里随光率估计为 '+chance(mean('g'))+'。':'观察只能识别单塔综合准确率，多种晴天看准率与起雾率组合可能给出相同结果。'}</p>`+
 table('晴天看准 起雾 雾里随光 组内权重',ranked.map(m=>[pct(m.p),pct(m.f),z?pct(m.g):'无影响',chance(m.w)]))+
 note(`开局时各组在本类内部等权。每夜按已知船位计算报对塔数的概率，乘上旧权重，再归一化。合并两类后，预计单塔报对率为 ${chance(s.rate)}。`)+actions(btn('proof','查看证据')));
 for(const i of [0,1])bind('tab'+i,()=>models(i));
 bind('proof',ledger);
}

function chart(){
 const n=choices.length;
 const series=[{w:prior/100,h:2/3},...game.log.map(a=>({w:a.after,h:a.nextH}))];
 const past=series.findIndex((a,j)=>j>0&&a.w>.5);
 const back=series.findIndex((a,j)=>past>0&&j>past&&a.w<.5);
 show('信任曲线 · '+round(),
  inset((past<0?'还没有一夜结算后共雾可信度超过一半。':'第 '+past+' 夜结算后首次超过一半。')+
   (back>0?'第 '+back+' 夜又跌到一半以下。':'')+'两条线都只画到已揭晓的夜晚。')+
  '<canvas id="plot" width="840" height="353" role="img" aria-label="共雾可信度和听潮估计随夜数变化，详细数据见下表。"></canvas>'+
  table('夜 听报前 收到报告 揭晓后 听潮估计',game.log.map((a,j)=>[link('read'+j,j+1),chance(a.before),chance(a.mid),chance(a.after),chance(a.nextH)]))+
  note('起点是开局估计。青线估计整局属于共雾的概率，黄线估计听潮站下次报对的概率。点夜数看证据。')+
  actions(btn('review','逐夜复盘'),btn('bookMenu','两本笔记')));
 useCanvas($('plot'));rect(0,0,840,353,ink);
 ctx.font='bold 23px system-ui';ctx.fillStyle=aqua;ctx.fillText('● 共雾可信度',90,39);
 ctx.fillStyle=honey;ctx.fillText('■ 听潮估计',490,39);
 const x=j=>88+60*j,y=v=>Math.round(290-218*v);
 for(const a of [0,.25,.5,.75,1]){
   rect(88,y(a),720,a===.5?3:1,a===.5?'#a08a96':'#65627d');
   ctx.fillStyle=cream;ctx.textAlign='right';ctx.fillText(pct(a),76,y(a)+8);
 }
 ctx.textAlign='center';
 for(let j=0;j<=12;j++){
   ctx.fillStyle=j>n?'#9691ae':cream;ctx.fillText(j||'初',x(j),329);
 }
 for(const [k,c] of [['h',honey],['w',aqua]])series.forEach((a,j)=>{
   if(j)line(x(j-1)-2,y(series[j-1][k])-2,x(j)-2,y(a[k])-2,c,5);
   if(k==='w')oval(x(j),y(a[k]),8,8,c);
   else rect(x(j)-7,y(a[k])-7,15,15,c);
 });
 game.log.forEach((_,j)=>bind('read'+j,()=>ledger(j)));
 bind('review',historyLog);bind('bookMenu',cases);
}
function cases(){
 const rows=[0,.01,.1,1].map(p=>{
   const a=play(p,example,[0]),v=a.next.rows[3];
   return [link('trial'+priors.indexOf(p),p+'%'),chance(a.state.w),chance(v.p),names[v.side]];
 });
 show('两本笔记 · 再听见同一句话',
  inset('“十塔都报西，我听见船声在东。”<br>阿橘把这句话连写了两夜。第一夜，船在东湾。第二夜，你会换一边搜吗？')+
  '<h3>两本笔记的前两夜，报告完全相同</h3><p>按 1% 起始信任、快更新，从第二夜接手。你选好海湾后，再看第二夜的船位有何不同。</p>'+
  actions(btn('echo','接手回声局','main'),btn('odd','接手巧合局','main'))+
  '<h3>起初肯留多少可能？</h3>'+table('起始信任 首夜结算 次夜船在西 次夜建议',rows,3)+
  note('点数字可带入回声局第二夜。起始设为 0%，再多证据也无法让被排除的模型回来。起始设为 100% 则会锁在另一端。')+
  inset('这两局特意安排了开头，用来放大一次改判的后果。在盲测的散雾条件下，十塔全错大约每 8.9 万夜才遇到一次。')+
  actions(btn('near','跳到巧合局第八夜'),btn('compare','看随机局统计')));
 bind('echo',()=>start(example,1,1,1,3,1,-1));bind('odd',()=>start(rare,0,1,1,3,1,-1));
 bind('near',()=>start(rare,0,1,1,3,7,-1));
 priors.slice(0,4).forEach((p,i)=>bind('trial'+i,()=>start(example,1,p,1,3,1,-1)));
 bind('compare',lab);
}
const percent=x=>fmt(Math.min(1,Math.max(0,x))*100,4)+'%';
const labTabs=z=>tabs(z,['真实散雾','真实共雾']);
function lab(z=1,index=priors.indexOf(prior)){
 const stats=census.population[z],r=stats.priors[index],ever=sum(r.first);
 const med=nights.find(t=>sum(r.first.slice(0,t+1))>=.5-1e-11);
 const caption=med===undefined?'十二夜内累计比例未到一半。':'到第 '+(med+1)+' 夜，累计比例已过半。';
 show('实验室 · 多久才相信共雾？',
  labTabs(z)+note('随机局，固定真实环境。每夜船位揭晓后，共雾可信度超过 50% 就记为过线。点起始信任档位比较。')+
  '<div class="rates">'+priors.map((p,i)=>btn('test'+i,p+'%',i===index?'main':'')).join('')+'</div>'+
  inset(`起始信任 ${r.prior}%。十二夜内有 <b>${percent(ever)}</b> 的局曾超过一半，末夜仍超过一半的有 <b>${percent(r.over.at(-1))}</b>。${caption}`)+
  actions(btn('means','平均能找到几艘？','main'),btn('adopt','带回 '+r.prior+'%'))+
  '<h3>首次超过一半时，灯塔多数已扑空几次？</h3>'+
  table('零次 一次 至少两次 从未过线',[[r.noMiss,r.oneMiss,ever-r.noMiss-r.oneMiss,1-ever].map(percent)])+
  note('分母是全部随机局。计入过线当夜，平票搜西。起始信任已过半时，仍从第一夜结算起算。')+
  table('夜 首次超过 累计曾超过 当夜超过',nights.map(t=>[t+1,percent(r.first[t]),percent(sum(r.first.slice(0,t+1))),percent(r.over[t])]),med??-1)+
  note('枚举 '+census.states.toLocaleString('en-US')+' 组报对塔数的频数记录，按路径数区分首次与再度超过。两类环境的真实参数相同，晴天看准 80%，起雾 40%，雾里随光 95%，听潮报对 65%。'));
 for(const i of [0,1])bind('tab'+i,()=>lab(i,index));
 priors.forEach((_,i)=>bind('test'+i,()=>lab(z,i)));
 bind('means',()=>results(z,index));bind('adopt',()=>choose(r.prior));
}
function results(z,index){
 const r=census.population[z],changed=sum(r.change),saved=sum(r.gain);
 const labels=[...rules.slice(0,3),'逐夜学习 · 快','已知真实参数','逐夜学习 · 慢'];
 show('实验室 · 十二夜平均找到几艘？',
  labTabs(z)+note('本页统一使用 1% 起始信任。只学散雾使用快更新。已知真实参数的规则知道环境与准确率，仍需根据报告猜船位。')+
  table('规则 平均找到 平均扑空',labels.map((s,i)=>[s,r.totals[i].toFixed(3),(12-r.totals[i]).toFixed(3)]),5)+
  inset(`相对开局判断，逐夜学习（快）每局平均改判 ${fmt(changed,3)} 次。其中 ${fmt(saved,3)} 次改对，${fmt(changed-saved,3)} 次改错。`)+
  `<p>只把听潮估计改成慢更新，平均找到 ${fmt(r.totals[5],3)} 艘。开局估计的 66.67% 与实际的 65% 很接近，保留这份经验在这里有利。</p>`+
  actions(btn('cross','看雾况辨识','main'),btn('about','听潮怎么算'))+
  '<h3>每一夜找到船的概率</h3>'+
  table('夜 开局判断 只学散雾 逐夜快 逐夜慢',nights.map(t=>[t+1,...[1,2,3,5].map(i=>pct(r.scores[i][t]))]))+
  note('每种规则都能看到同样的历史船位。按所有可能的灯塔记录和听潮命中次数加权，数字经四舍五入。'));
 for(const i of [0,1])bind('tab'+i,()=>results(i,index));
 bind('cross',()=>lab(z,index));bind('about',ear);
}
function take(i){
 if(i===0)start(example,1,0,1,3,0,0);
 if(i===1)start(rare,0,1,1,3,0,1);
 if(i===2)start(example,1,1,10,3,5,2);
}
function exam(){
 show('北岬值班考核 · '+done.filter(Boolean).length+' / 3',
 goals.map(([s,g],i)=>`<div class="challenge"><div class="spread"><h3>${i+1}　${s}</h3>${btn('take'+i,done[i]?'✓ 再试':'接手','main')}</div><p>${g}</p></div>`).join('')+
 note('接手会载入指定笔记。已达成的挑战会保留，允许撤回和重来。'));
 goals.forEach((_,i)=>bind('take'+i,()=>take(i)));
}
function help(){
 show('北岬灯塔 · 玩法',
  inset('每夜一艘船，西湾和东湾的机会各半。十二夜内只能每夜搜一湾。先试着连点两次中间的跟搜按钮，看看第二夜的建议有什么变化。')+
  '<p>橙灯报西，青灯报东。阿橘听船声报方向，听潮报告以文字显示。点任意一座塔或阿橘就能查看记录。点两侧自己选湾，中间跟随当前规则。无论搜没搜到，夜末都会揭晓船位。</p>'+
  table('点击规则 判断依据',rules.map((s,i)=>[s,explanations[i]]),mode)+
  '<p>下方调节整局属于共雾的起始信任，切换听潮估计的快慢，四种规则会重算，你以前搜过的湾保持不变。点搜救簿上的夜数回看证据，星号表示平票搜西。</p>'+
  '<p>两本笔记都有特意安排的开头。盲测一局会等概率抽取散雾或共雾，整局不变，终局揭晓。重来沿用同一局，恢复示例会回到初始回声局。</p>'+
  note('进度尽量保存在本机。存储不可用时只在本页保留。导出的数据包含已揭晓记录和当前报告，海报记录目前成绩。')+
  actions(btn('bookMenu','两本笔记'),btn('learn','模型笔记'),btn('sheetClose','去搜救','main')));
 bind('bookMenu',cases);bind('learn',models);bind('sheetClose',hide);
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportJSON(){
 const data={version:1,round:round(),prior,strength,mode,rules,names,choices,game,
   environment:game.next?null:decks[secret],
   note:'0 西，1 东。prior 按百分数，其他概率按小数。strength 为听潮更新强度，1 快，10 慢。v 为十塔报告，ear 为听潮，y 为揭晓的船位，rows.p 为西湾概率，before、mid、after 依次为听报前、收到报告、船位揭晓后的共雾可信度。state.r 顺序为散雾、共雾。game.next 只列当前可见报告及推算。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'journal.json');
}
function poster(){
 const card=surface(1080,1056),bay=surface(700,164),n=choices.length;
 paint(bay,row,0,n);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1056,ink);rect(16,16,1048,1024,honey);rect(20,20,1040,1016,'#fff1d1');
 text(55,90,'阿橘观雾记',54);text(1020,85,round()+' · '+(strength===1?'快更新':'慢更新'),33,'#8b3928','right');
 ctx.drawImage(bay,43,117,994,239);
 rect(43,356,994,62,ink);
 text(540,397,(game.next?'第 '+(n+1)+' 夜':'末夜')+' · '+countText(row),29,cream,'center');
 text(55,483,'已过 '+n+' 夜，找到 '+game.own+' 艘',33);
 text(1020,481,'共雾可信度 '+prior+'% → '+chance(game.state.w).replace('&lt;','<').replace('&gt;','>'),28,'#8b3928','right');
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
 text(55,1010,'北岬海峡　·　第三十八轮',25,'#854031');
 text(1020,1010,'听潮员 阿橘',24,'#854031','right');
 card.toBlob(b=>download(b,'journal.png'));
}
init();
for(const [id,fn] of Object.entries({close:hide,help,case:cases,exam,lab,models,ear,scan:chart,log:historyLog,ledger,json:exportJSON,poster}))bind(id,fn);
update();motion();document.body.dataset.ready='yes';
