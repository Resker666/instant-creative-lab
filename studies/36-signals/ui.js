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

const key='signals-lab-36-v1';
const short=v=>names[v][0];
const series=xs=>[...xs].map(x=>short(+x)).join('');
const explain=['每盏灯一票，转报也计票。','每灯一票，回看期内每报对一夜再加一票。','比较各灯今晚和回看期的报告，完全相同的整段记录合计一票。','每座原灯一票。转报灯不增加独立证据。'];
const switches=(k,labels)=>'<div class="switch">'+labels.map((v,i)=>btn('opt'+i,v,i===k?'main':'')).join('')+'</div>';
const wire=fn=>modes.forEach(i=>bind('opt'+i,()=>fn(i)));
const preset=(i,s)=>({...s,m:decks[i][0],c:decks[i][1]});
const match=s=>decks.findIndex(([m,c])=>m===s.m&&c===s.c);
const label=s=>s.m+' 座原灯 · '+s.c+' 盏转报';
const arrangement=s=>tags[match(s)]??label(s);
const round=()=>isSample(book)?'示例局':'随机局';
const following=(a,i)=>a.rows[i].side;
let q=cfg(),book=example,mode=0,choices=[],task=-1,done=[false,false,false];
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
 const w=small.matches?380:700,c=$('sea');
 if(c.width!==w){c.width=w;c.height=w===380?144:154}
 paint(c,q,row.v,t);
}
function tick(t){
 if(still.matches)return;
 if(t-last>95&&!document.hidden&&!$('modal').open){last=t;scene(t/1000)}
 requestAnimationFrame(tick);
}
function motion(){if(still.matches)scene(0);else requestAnimationFrame(tick)}
small.onchange=()=>scene(0);still.onchange=motion;
const limits={m:[3,10],c:[0,7],k:[0,6]};
function change(key,x){
 const s={...q,[key]:x};
 if(key==='m')s.c=Math.min(q.c,10-x);
 choose(s);
}
function init(){
 useCanvas($('logo'));oval(24,24,22,22,ink);oval(24,24,20,20,honey);oval(24,24,18,18,'#31536b');
 placeAt(24,40,()=>{ctx.scale(.44,.44);fullTower(0,0,0,0)});
 $('buttons').innerHTML=tags.map((n,i)=>btn('deck'+i,n)).join('');
 modes.forEach(i=>bind('deck'+i,()=>choose(preset(i,q))));
 const labels={m:'独立原灯',c:'转报 A',k:'回看夜数'};
 $('sliders').innerHTML=Object.keys(labels).map(id=>`<div class="dial">
  <label for="${id}">${labels[id]} <b id="${id}Val"></b></label><button id="${id}Down" aria-label="减少${labels[id]}">−</button>
  <input id="${id}" min="${limits[id][0]}" max="${limits[id][1]}" type="range" step="1">
  <button id="${id}Up" aria-label="增加${labels[id]}">＋</button></div>`).join('');
 for(const id of Object.keys(labels)){
   $(id).oninput=()=>change(id,+$(id).value);
   bind(id+'Up',()=>change(id,q[id]+1));bind(id+'Down',()=>change(id,q[id]-1));
 }
 bind('next',()=>game.next?search(following(row,mode)):report());
 for(const j of [0,1])bind('boat'+j,()=>search(j));
 bind('reset',()=>start(cfg(),example,0,0,-1));bind('restart',()=>start());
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
 $('round').textContent=round()+' · '+(q.m+q.c)+' 灯';$('score').textContent='找到 '+game.own+' 艘';
 for(const id of ['lamps','areas'])$(id).style.gridTemplateColumns=`repeat(${row.v.length},minmax(0,1fr))`;
 $('areas').innerHTML=row.v.map((_,i)=>btn('area'+i,'')).join('');
 $('lamps').innerHTML=row.v.map((x,i)=>btn('lamp'+i,
   `${letters[i]}<span>${short(x)}</span><small>${i<q.m?'原灯':'转 A'}</small>`,'s'+x)).join('');
 row.v.forEach((_,i)=>{
   $('area'+i).setAttribute('aria-label','听取 '+letters[i]+' 灯报告');
   for(const id of ['area','lamp'])bind(id+i,()=>record(i));
 });
 modes.forEach(i=>$('deck'+i).setAttribute('aria-pressed',i===match(q)));
 for(const id of Object.keys(limits)){
   const max=id==='c'?10-q.m:limits[id][1];
   $(id).max=max;$(id).value=q[id];$(id).disabled=!max;
   $(id+'Val').textContent=q[id];
   $(id+'Down').disabled=q[id]===limits[id][0];$(id+'Up').disabled=q[id]===max;
 }
 for(const i of [0,1]){
   $('boat'+i).disabled=!game.next;
   $('boat'+i).innerHTML=`<b>${game.next?'搜':''}${names[i]}</b><small>${game.next?pick.units[i]+' 票':'出现 '+game.log.filter(x=>x.y===i).length+' 次'}</small>`;
 }
 $('next').innerHTML=game.next?`${rules[mode]}<br class="narrow"> 跟搜${names[pick.side]} ›`:'查看战报';
 $('news').innerHTML=(prev?`第 ${n} 夜在${names[prev.y]}，你${prev.y===prev.chosen?'找到了':'扑空了'}。`:'每夜一艘船。点灯看记录，选海湾出航。')+
  (game.next?`<b>${pick.tie?'平票搜西湾':row.rows[0].side===row.rows[3].side?'共 '+q.m+' 个来源':'按灯搜'+short(row.rows[0].side)+'，按源搜'+short(row.rows[3].side)}</b>`:'<b>切换灯阵可重算四套规则。</b>');
 $('p').textContent='原灯准确率 '+q.p+'% ▾';
 $('decision').textContent=explain[mode]+' 调参重算，保留你的选择。';
 $('undo').disabled=!n;$('fast').textContent=game.next?'跟到终局':'理论对照';
 $('goal').hidden=task<0;
 if(task>=0){
   const ok=solved(task,q,book,mode,game);if(ok)done[task]=true;
   const hint=task===2?'已改 '+game.log.filter(x=>x.rows[3].side!==x.chosen).length+' 夜。':'';
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${goals[task][0]}</b>　${goals[task][1]} ${hint} ${link('leave','退出挑战')}`;
   bind('leave',()=>{task=-1;update()});
 }
 timeline();scene(last/1000);save();
}

const diagram=a=>'<div class="diagram">'+a.v.map((v,i)=>`<span class="s${v}">${letters[i]}<br>${short(v)}<small>${a.ids[i]===i?'原':'转A'}</small></span>`).join('')+'</div>';
const details=(a,i)=>a.recent.map((x,j)=>a.recent[i]===x?letters[j]:'').join('');
const asText=r=>r.units[0]+' ∶ '+r.units[1];
function record(i){
 const siblings=details(row,i),where=i<q.m?'独立观测':'转报 A，和 A 共用一份观测';
 show(letters[i]+' 灯 · '+(game.next?'今晚':'末夜')+'报'+names[row.v[i]],
  `<p>这盏灯${where}。回看 ${row.used} 夜，它此前报对了 ${row.hits[i]} 次。本次观测不计入过去的战绩。</p>
  <p class="inset">从旧到新，含本次　<b>${series(row.recent[i])}</b><br>整段记录相同的灯　<b>${siblings}</b></p>`+
  table('计票方法 本灯记票 西∶东 建议',row.rows.map((r,j)=>[rules[j],r.weights[i],asText(r),names[r.side]]),mode)+
  '<p class="note">合并同报时，同组的一票记在编号最靠前的灯上。若原灯恰好报得一样，也会被合并。</p>'+
  actions(btn('count','核对所有灯'),game.next?btn('follow','听这盏灯，搜'+names[row.v[i]],'main'):''));
 bind('count',()=>ledger());if(game.next)bind('follow',()=>search(row.v[i]));
}
function ledger(j=Math.min(11,choices.length)){
 const a=game.log[j]??row,r=a.rows[3],chance=posterior(q.p,...r.units);
 const wrong=a.merged?'有独立原灯被误合并。':'这一次分组恰好与来源一致。';
 show('第 '+(j+1)+' 夜 · 核对来源',
  `<p>${label(q)}。${j<choices.length?'船在'+names[a.y]+'，你搜了'+names[a.chosen]+'。':'尚未出航。'}以下均按当前设置重算。</p>`+
  table('灯 来源 记录含当夜 战绩票 合并组',a.v.map((v,i)=>[
    letters[i],letters[a.ids[i]],series(a.recent[i]),a.rows[1].weights[i],letters[a.recent.indexOf(a.recent[i])]
  ]))+
  `<p class="note">记录从旧到新。战绩票为 1 加上此前 ${a.used} 夜报对的次数。合并组用组内首灯命名。${wrong}</p>`+
  table('按规则切换 西湾 东湾 建议',a.rows.map((r,i)=>[link('use'+i,rules[i]),...r.units,names[r.side]+(r.tie?' *':'')]),mode)+
  `<p class="inset">按独立来源算，西湾 ${r.units[0]} 票，东湾 ${r.units[1]} 票。用原灯准确率 ${q.p}% 和两湾等可能的设定推算，船在西湾的概率为 ${chanceText(chance)}。* 平票搜西湾。</p>`+
  actions(j?btn('prev','‹ 前一夜'):'',btn('history','逐夜复盘'),btn('why','如何计算'),j<Math.min(11,choices.length)?btn('later','后一夜 ›'):''));
 modes.forEach(i=>bind('use'+i,()=>choose(q,i)));
 if(j)bind('prev',()=>ledger(j-1));
 if(j<Math.min(11,choices.length))bind('later',()=>ledger(j+1));
 bind('history',historyLog);bind('why',cases);
}
function historyLog(){
 show('逐夜复盘 · '+round(),
  `<p>${label(q)}，原灯准确率 ${q.p}%，回看上限 ${q.k} 夜。点夜次核票。星号表示有独立原灯被误合并。</p>`+
  (choices.length?table('夜 实际 我 逐灯 战绩 合并 按源',game.log.map((a,j)=>[link('entry'+j,j+1),short(a.y),short(a.chosen),
    ...a.rows.map((r,i)=>short(r.side)+(i===2&&a.merged?' *':''))])):'<p>还没有出航记录。</p>')+
  actions(btn('lastNight','核对灯阵'),btn('scores','查看战报','main')));
 game.log.forEach((a,i)=>bind('entry'+i,()=>ledger(i)));bind('lastNight',()=>ledger());bind('scores',report);
}
function report(){
 const n=choices.length;
 show('搜救战报 · 已过 '+n+' 夜',
  `<p class="inset">${round()}，你找到了 ${game.own} 艘。当前灯阵中，按灯和按源的建议有 ${game.log.filter(x=>x.rows[0].side!==x.rows[3].side).length} 夜不同。</p>`+
  table('同局灯阵 逐灯 战绩 合并 按源',[...decks.map((_,i)=>preset(i,q)),...(match(q)<0?[q]:[])].map(s=>[arrangement(s),...play(s,book,choices).scores]),match(q)<0?4:match(q))+
  '<p>每行使用相同的船位和原始观测签，列出各规则在已过夜次找到的船数。灯阵改变时，启用的原灯也可能改变。</p>'+
  actions(btn('history','逐夜复盘'),btn('numbers','理论对照','main'),btn('print','存海报')));
 bind('history',historyLog);bind('numbers',lab);bind('print',poster);
}
function chanceText(x){return x>0&&x<.00005?'&lt;0.01%':x>.99995&&x<1?'&gt;99.99%':pct(x)}
function cases(){
 const same=[cfg(),cfg(10,0)].map(s=>play(s,example,[]).next);
 show('同灯异源 · 八比二，该往哪儿搜？',
  '<p>两种接线，西湾八盏，东湾两盏。高塔独立观测，矮灯只复述 A 的消息。先看底下一排的来源。</p>'+
  '<h3>七盏转报 · 只有三处观测</h3>'+diagram(same[0])+
  '<h3>十灯独立 · 每盏灯各自观测</h3>'+diagram(same[1])+
  table('灯阵 按源西∶东 西湾概率 建议',same.map((a,i)=>{
    const r=a.rows[3];return [i?'十灯独立':'七盏转报',asText(r),pct(posterior(70,...r.units)),names[r.side]];
  }))+
  '<p class="inset">假设两湾原本等可能，原灯独立且各有 70% 准确率。每多一份独立的西湾报告，西对东的赔率乘 7/3。东湾报告则乘 3/7。转报不改变赔率。</p>'+
  '<p class="note">示例首夜特意安排了相同灯色。上表是随机模型对这组报告的推断。载入会回到示例首夜，退出挑战，采用一源一票。</p>'+
  actions(btn('copied','载入七盏转报','main'),btn('independent','载入十灯独立'),btn('trap','看第七夜误合并')));
 bind('copied',()=>start(cfg(),example,3,0,-1));bind('independent',()=>start(cfg(10,0),example,3,0,-1));
 bind('trap',trap);
}
function trap(){
 const ss=[4,5].map(k=>play(cfg(3,7,70,k),example,seq(6).fill(0)).next);
 show('第七夜 · 两座真灯被合并',
  '<p>B 和 C 各有自己的观测员。第七夜两人都报东湾。把他们的近期记录排在一起，看看从哪一夜开始有分歧。</p>'+
  table('回看 B灯含今晚 C灯含今晚 合并西∶东 搜哪边',ss.map(a=>[a.used+' 夜',series(a.recent[1]),series(a.recent[2]),asText(a.rows[2]),names[a.rows[2].side]]))+
  '<p class="inset">只回看四夜时，B、C 连今晚在内五次都相同。合并后两湾打平，按约定搜西湾。再往前一夜，第二夜一盏报西、一盏报东。于是保留两票。</p>'+
  '<p>载入后先到第七夜，试着把「回看夜数」加一，再核对来源。前六夜按合并同报跟搜。</p>'+
  actions(btn('jump','载入第七夜','main'),btn('compare','合并实验')));
 bind('jump',()=>start(cfg(),example,2,6,-1));bind('compare',()=>scan(cfg()));
}
function lab(s=q){
 const a=study(s),v=a.full;
 const lost=(v.flip+v.accuracy[3]-v.accuracy[0])/2;
 show('灯阵实验室 · 原灯准确率 '+s.p+'%',switches(match(s),tags)+
  `<p>${label(s)}，最多回看 ${s.k} 夜。每夜船位等可能且相互独立。下表给出理论准确率和从零记录开始的十二夜平均救回数。</p>`+
  table('搜救规则 第一夜 历史满后 十二夜平均',rules.map((r,i)=>[r,pct(a.curve[0].accuracy[i]),pct(v.accuracy[i]),fmt(a.totals[i],3)]),mode)+
  `<p class="inset">原灯不变，加入 ${s.c} 盏转报后，逐灯计票有 ${pct(v.flip)} 的概率改变原先的方向。其中从对改错占全部夜次的 ${pct(Math.max(0,lost))}，从错改对占 ${pct(Math.max(0,v.flip-lost))}。</p>
  <h3>再给 A 增加灯数呢？</h3>`+
  table('转报数 总灯数 逐灯 战绩 按源',seq(11-s.m).map(c=>{
    const b=theory({...s,c}).accuracy;
    return [c,s.m+c,pct(b[0]),pct(b[1]),pct(b[3])];
  }),s.c)+
  '<p class="note">表中的战绩使用完整回看期。上方切换只做试算，采用灯阵后才改变游戏设置。</p>'+
  actions(btn('adopt','采用灯阵','main'),btn('curve','合并实验'),btn('odds','调准确率')));
 wire(i=>lab(preset(i,s)));bind('adopt',()=>choose(s));bind('curve',()=>scan(s));bind('odds',()=>quality(s));
}
function scan(s=q){
 const data=seq(7).map(j=>theory(s,j)),a=data[s.k];
 show('合并同报 · 多看一夜有用吗？',switches(match(s),tags)+
  `<p>${label(s)}，原灯准确率 ${s.p}%。今晚和此前若干夜报告完全一致的灯算一组。误合并指至少两座独立原灯被算成一组。</p>
  <canvas id="plot" width="990" height="310" role="img" aria-label="历史满后的误合并概率和搜救准确率，数值见下表"></canvas>`+
  table('回看 平均组数 误合并 合并准确率 按源准确率',data.map((a,i)=>[
   link('take'+i,i+' 夜'),fmt(a.groupsMean),pct(a.collision),pct(a.accuracy[2]),pct(a.accuracy[3])
  ]),s.k)+
  `<p class="inset">回看 ${s.k} 夜时，误合并发生在 ${pct(a.collision)} 的夜晚，但合并后的搜救方向与一源一票不同的夜晚只占 ${pct(a.misdirect)}。</p>`+
  '<p class="note">假设接线固定且已有足够记录。点夜数采用表中灯阵、回看期和合并同报规则。</p>'+
  actions(btn('numbers','灯阵实验室','main'),btn('trap','第七夜误合并')));
 useCanvas($('plot'));rect(0,0,990,310,ink);
 ctx.font='bold 24px system-ui';ctx.textAlign='right';
 const X=i=>102+i*135,Y=p=>253-p*183;
 for(const y of [0,.25,.5,.75,1]){
   ctx.fillStyle=cream;ctx.fillText(pct(y),86,Y(y)+7);rect(102,Y(y),810,2,'#59516c');
 }
 ctx.textAlign='center';ctx.fillStyle=cream;
 data.forEach((x,j)=>ctx.fillText(j+' 夜',X(j),291));
 for(const [i,n,c] of [[0,'误合并概率','#ff9867'],[1,'合并准确率',aqua]]){
   ctx.fillStyle=c;ctx.fillText(n,278+410*i,40);
   const ys=data.map(x=>Y(i?x.accuracy[2]:x.collision));
   ys.forEach((y,j)=>{if(j)line(X(j-1),ys[j-1],X(j),y,c,4);oval(X(j),y,6,6,c)});
 }
 wire(i=>scan(preset(i,s)));data.forEach((_,i)=>bind('take'+i,()=>choose({...s,k:i},2)));
 bind('numbers',()=>lab(s));bind('trap',trap);
}
function quality(s=q){
 show('原灯准确率 · '+label(s),'<p>原灯准确率越高，独立观测越可靠，也越容易碰巧报得一样。这里比较已积累 '+s.k+' 夜记录后的表现。</p>'+
  table('准确率 逐灯 战绩 合并 按源 误合并',modes.map(i=>{
    const p=60+i*10,a=theory({...s,p});return [link('p'+p,p+'%'),...a.accuracy.map(pct),pct(a.collision)];
  }),(s.p-60)/10)+
  '<p class="note">点百分比采用此灯阵与准确率。原始观测签和船位不变，低于准确率百分数的签表示报对。所有夜次重新计票，你搜过的海湾和搜救成绩不变。</p>'+
  actions(btn('numbers','灯阵实验室')));
 modes.forEach(i=>{const p=60+i*10;bind('p'+p,()=>choose({...s,p}))});bind('numbers',()=>lab(s));
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function exam(){
 show('守灯人挑战 · '+done.filter(Boolean).length+' / 3',
  '<p>接手会载入指定示例和参数。前两项调到目标即达成，第三项需要完成十二夜。恢复示例保留通关记录。</p>'+
  goals.map(([a,b],i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${a}</h3>${btn('task'+i,'接手')}</div><p>${b}</p></div>`).join(''));
 bind('task0',()=>start(cfg(3,0),example,0,0,0));
 bind('task1',()=>start(cfg(),example,2,6,1));
 bind('task2',()=>start(cfg(),example,3,0,2));
}
function help(){
 show('玩法 · 每夜只能搜一处',
  '<p class="inset">试试「三座原灯」和「七盏转报」。第一夜 A 报西湾，B、C 报东湾。给 A 加两盏转报灯，看看哪条规则先转向。</p>'+
  '<p>十二夜里每夜有一条小船待援。橙灯报西，碧灯报东。点灯查看依据，点海湾出航，或点金色按钮听从建议。点搜救簿左侧的规则换一种计票法。平票固定搜西湾，标记为 *。出航后一定知道船在哪边。</p>'+
  '<h3>四种计票法</h3>'+rules.map((r,i)=>`<p><b>${r}</b>　${explain[i]}</p>`).join('')+
  '<p>回看只数以往夜次，记录不够时用已有的全部记录。总灯数上限十盏，增加原灯会在必要时减少转报灯。接线在同一轮推演中始终固定。</p>'+
  '<h3>随机局和示例局</h3><p>随机局两湾等可能，逐夜独立。给定船位，各原灯独立观测，每座按相同概率报对。示例是特意编排的十二夜。换一局重抽全部签，重来保留签册。调整设置始终使用同一批签，从头重算四种规则，保留你的选择。</p>'+
  actions(btn('twin','同灯异源','main'),btn('trap','第七夜误合并'),btn('tasks','接手挑战')));
 bind('twin',cases);bind('trap',trap);bind('tasks',exam);
}
function exportJSON(){
 const data={version:1,q,mode,rules,names,choices,game,shown:book.slice(0,choices.length),sample:isSample(book),stats:study(q),
  note:'m 为独立原灯数，c 为转报数，p 为原灯准确率百分数，k 为回看上限。0 西，1 东。shown 只列已揭晓签，第一位是船位，之后依次是十座潜在原灯的观测签。game.next 只含当前可见消息与计票结果。stats.curve 为每夜随机模型的理论值。collision 为至少有两处独立来源被合并的概率。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'signals.json');
}
function poster(){
 const card=surface(1080,1060),bay=surface(700,154),n=choices.length;
 paint(bay,q,row.v,0);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1060,ink);rect(15,15,1050,1030,honey);rect(19,19,1042,1022,'#fff1d1');
 text(54,91,'十灯寻舟',56);text(1024,85,round()+' · '+label(q),33,'#8b3928','right');
 ctx.drawImage(bay,43,118,994,219);
 row.v.forEach((v,i)=>{
   const d=994/row.v.length,x=43+i*d;
   rect(x,337,d,62,v?'#144559':'#483649');
   text(x+d/2,378,letters[i]+' '+short(v),27,beam[v],'center');
 });
 text(56,462,'已过 '+n+' 夜，找到 '+game.own+' 艘',33);
 text(1020,460,'原灯 '+q.p+'%　回看 '+q.k+' 夜',29,'#8b3928','right');
 const cells=(y,cols,c)=>cols.forEach((s,i)=>text([75,438,682,932][i],y,s,28,c,i?'center':'left'));
 rect(45,497,990,59,ink);
 cells(537,['规则',(game.next?'当夜':'末夜')+' 西 ∶ 东','建议','已找到'],ivory);
 row.rows.forEach((r,i)=>{
   const y=615+i*61;
   if(i===mode)rect(45,y-42,990,56,'#b5e4ca');
   cells(y,[rules[i],asText(r),names[r.side],game.scores[i]],ink);rect(46,y+13,987,2,'#d7ac72');
 });
 text(56,875,'我的搜救记录',32);text(1020,873,'青色找到，红色扑空',25,'#893527','right');
 nights.forEach(j=>{
   const a=game.log[j],x=56+j*81;
   rect(x,903,73,56,!a?'#ebd5aa':a.chosen===a.y?'#096964':'#ab4335');
   text(x+36,941,j+1,26,a?cream:ink,'center');
 });
 text(55,1010,'听风群岛　·　第三十六轮',25,'#854031');
 text(1020,1010,'转报灯只复述 A 灯的消息',24,'#854031','right');
 card.toBlob(b=>download(b,'signals.png'));
}
init();
for(const [id,fn] of Object.entries({close:hide,help,case:cases,exam,lab,p:quality,scan,log:historyLog,ledger,json:exportJSON,poster}))bind(id,fn);
update();motion();document.body.dataset.ready='yes';
