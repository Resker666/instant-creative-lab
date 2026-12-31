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

const key='clockhouse-34-v1',two=x=>String(x).padStart(2,'0');
const short=(m,k)=>['全记','近'+k+'潮','留'+k+'%','漏'+k+'响'][m];
const named=(m,k)=>['全部保留','只看近 '+k+' 潮','每潮保留 '+k+'%','连漏 '+k+' 潮响钟'][m];
const sample=b=>b.every((x,j)=>x===example[j]);
const chapters=['第 9 潮起风险对调','第 6 至 11 潮渐变','风险始终不变','第 9 至 12 潮短暂对调'];
let route=0,current=3,tuning=defaults.slice(),book=example,orders=[],quest=-1,done=[false,false,false];
let run,lines,pred,lastFrame=0;
try{
 const v=JSON.parse(localStorage.getItem(key));
 if(v&&valid(v.current,0,3)&&Array.isArray(v.tuning)&&v.tuning.length===4&&
  v.tuning.every((k,i)=>validRule(i,k))&&valid(v.quest,-1,2)&&
  Array.isArray(v.done)&&v.done.length===3&&v.done.every(x=>typeof x==='boolean')){
   inspect(v.route,v.book,v.orders);
   ({route,current,tuning,book,orders,quest,done}=v);
 }
}catch{}
function save(){
 try{
  localStorage.setItem(key,JSON.stringify({route,current,tuning,book,orders,quest,done}));
  $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function start(z=route,b=book,m=current,params=tuning,task=quest,n=0){
 hide();route=z;book=b;current=m;tuning=params.slice();quest=task;
 orders=seq(n).map(()=>({m,k:tuning[m],manual:-1}));refresh();
}
function setRule(m,k=tuning[m]){
 hide();current=m;tuning[m]=k;refresh();
}
function go(manual=-1,all=false){
 if(!pred)return;
 do{orders.push({m:current,k:tuning[current],manual})}while(all&&orders.length<16);
 refresh();
}
const match=matchMedia('(max-width:600px)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
function paint(t){
 const canvas=$('sea'),w=match.matches?360:640;
 if(canvas.width!==w)canvas.width=w;
 const ring=current===3&&lines[3].log.at(-1)?.ring;
 paintPort(canvas,t,orders.length,pred?.side??-1,ring);
}
function frame(t){
 if(reduce.matches)return;
 if(t-lastFrame>=75&&!document.hidden&&!$('modal').open){lastFrame=t;paint(t/1000)}
 requestAnimationFrame(frame);
}
function motion(){if(reduce.matches)paint(0);else requestAnimationFrame(frame)}
match.onchange=()=>paint(lastFrame/1000);reduce.onchange=motion;
function mount(){
 useCanvas($('logo'));dialFace(29,29,2,0,false);
 $('buttons').innerHTML=modes.map(i=>btn('mode'+i,titles[i])).join('');
 modes.forEach(i=>bind('mode'+i,()=>setRule(i)));
 for(const i of [0,1])for(const id of ['area','boat'])bind(id+i,()=>go(i));
 const change=n=>setRule(current,values[current][n]);
 $('amount').oninput=()=>change(+$('amount').value);
 bind('less',()=>change(+$('amount').value-1));bind('more',()=>change(+$('amount').value+1));
 bind('reset',()=>start(0,example,3,defaults,-1));bind('fresh',()=>start(route,draw(),current,tuning,-1));
 bind('restart',()=>start());bind('undo',()=>{orders.pop();refresh()});
 bind('next',()=>pred?go():summary());bind('fast',()=>pred?go(-1,true):lab());
}
function board(){
 const n=orders.length;
 let grid='<b class="name">潮次</b>'+days.map(j=>j<n?btn('day'+j,j+1):
   `<small class="${j===n?'current':''}">${j+1}</small>`).join('')+'<small>获</small>';
 for(const i of [-1,...modes]){
   const x=i<0?run:lines[i];
   const label=i<0?'我查的':short(i,tuning[i]);
   grid+=`<b class="name ${i===current?'live':''}">${label}</b>`;
   for(const j of days){
     const v=x.log[j];
     if(!v){grid+='<i></i>';continue}
     const [c,s]=v.ring?['ring','◆']:v.y===v.side?['hit','✓']:['miss','×'];
     const desc=`第 ${j+1} 潮查${ships[v.side]}，${v.y===v.side?'查获':'漏查'}${v.ring?'，响钟':''}`;
     grid+=`<i class="${c}" title="${desc}" aria-label="${desc}">${s}</i>`;
   }
   grid+=`<b>${x.hits}</b>`;
 }
 $('timeline').innerHTML=grid;
 seq(n).forEach(j=>bind('day'+j,()=>turn(j)));
}
function refresh(){
 run=inspect(route,book,orders);
 lines=modes.map(i=>replay(i,tuning[i],run.past));pred=lines[current].next;
 const n=orders.length,k=tuning[current],j=values[current].indexOf(k);
 $('route').textContent=ports[route]+' ▾';
 $('clock').textContent=pred?`第 ${n+1} / 16 潮`:'十六潮结束';
 $('score').textContent='查获 '+run.hits+' 次';
 $('next').textContent=pred?'跟查'+ships[pred.side]+' ›':'查看战报';
 for(const i of [0,1]){
   const count=run.past.filter(x=>x===i).length;
   const sub=pred?'记忆占比 '+pct(i?1-pred.left:pred.left):'违规 '+count+' 次';
   $('boat'+i).innerHTML=`<b>${ships[i]}</b><small>${sub}</small>`;
   $('boat'+i).disabled=$('area'+i).disabled=!pred;
 }
 $('fast').textContent=pred?'跟到终局':'制度对照';
 $('undo').disabled=!n;
 const prev=run.log.at(-1);
 $('news').innerHTML=!prev?'每潮恰有一船违规。<b>点船亲查</b>，或跟随金箭头。':
  `第 ${n} 潮 · ${ships[prev.y]}违规，<b>${prev.side===prev.y?'查获':'漏查'}</b>。${lines[3].log.at(-1).ring?'重学规则响钟，保留最近 '+tuning[3]+' 潮。':''}`;
 modes.forEach(i=>$('mode'+i).setAttribute('aria-pressed',i===current));
 $('dial').hidden=!current;$('fixed').hidden=!!current;
 $('amount').max=values[current].length-1;$('amount').value=j;
 $('amount').setAttribute('aria-valuetext',named(current,k));
 $('less').disabled=j===0;$('more').disabled=j===values[current].length-1;
 $('value').innerHTML=['',`窗口 <b>${k} 潮</b>`,`每潮保留 <b>${k}%</b>`,`连漏 <b>${k} 潮</b> 响钟`][current];
 $('decision').textContent=[
 '从八潮旧档算起，每一潮的分量都相同。',
 '只用最近 '+k+' 条记录。更早的记录退出计票。',
 '最新结果记一票，其余每潮乘 '+fmt(k/100)+'。',
 '连续漏掉同一艘船 '+k+' 次，就只保留这 '+k+' 潮。'
 ][current];
 board();
 $('goal').hidden=quest<0;
 if(quest>=0){
   const x=tasks[quest],ok=meets(quest,current,k);
   if(ok)done[quest]=true;
   const a=expected(0,current,k),b=expected(2,current,k);
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${x.title}</b>　${x.text}　${current!==x.m?'请选「'+titles[x.m]+'」。':'骤变湾 '+fmt(a.total,3)+' 次。'+(quest===2?'常风港响钟概率 '+pct(b.any)+'。':quest===1?'常风港 '+fmt(b.total,3)+' 次。':'')} ${link('leave','退出挑战')}`;
   bind('leave',()=>{quest=-1;refresh()});
 }
 paint(lastFrame/1000);save();
}

const tabs=(selected,labels=titles)=>'<div class="switch">'+labels.map((x,i)=>btn('tab'+i,x,i===selected?'main':'')).join('')+'</div>';
const wireTabs=fn=>modes.forEach(i=>bind('tab'+i,()=>fn(i)));
const float=x=>x===0?'0':x<.00005?'&lt;0.00005':fmt(x,5);
const chance=x=>x>0&&x<.00005?'&lt;0.01%':pct(x);
const caption=()=>ports[route]+' · '+(sample(book)?'示例局':'随机局');
function recall(t=Math.min(15,orders.length),m=current,k=tuning[m]){
 const past=run.past.slice(0,t),s=replay(m,k,past).next,rows=evidence(m,k,past);
 const tie=Math.abs(s.l-s.r)<1e-12;
 const tag=j=>j<8?'旧'+(j+1):'第 '+(j-7)+' 潮';
 const bars=rows.map(({weight,y},j)=>`<span title="${tag(j)} · ${ships[y]}"><i style="background:${y?'#c594ff':'#ffbb60'};height:${weight*79}%"></i>${j<8?'旧':j-7}</span>`).join('');
 show('第 '+(t+1)+' 潮开查前 · '+named(m,k),
  tabs(m)+`<p class="inset">松塔 ${float(s.l)} 票，暮鸥 ${float(s.r)} 票。${tie?'平票，跟随最近一次违规记录。':''}建议查 <b>${ships[s.side]}</b>。</p>
  <div class="strip">${bars}</div>
  <p class="note">从左到右由旧到新。金色代表松塔，紫色代表暮鸥。每根柱子最多一票，空位表示记录不再计票。${m===3?'当前连续漏掉同船 '+s.streak+' 次。':''}</p>`+
  actions(btn('earlier','前一潮'),btn('later','后一潮'),btn('use','采用这条规则','main'))+
  table('记录 违规船 票数 记忆占比',rows.map((x,j)=>[tag(j),ships[x.y],float(x.weight),chance(x.share)]).reverse())+
  '<p class="note">记忆占比按有效票数归一化，描述旧证据的分量。它不能直接告诉你当前船只的真实风险。上面的切换按钮只预览，采用后下一次决策才生效。</p>');
 wireTabs(i=>recall(t,i));$('earlier').disabled=t===0;$('later').disabled=t>=Math.min(orders.length,15);
 bind('earlier',()=>recall(t-1,m,k));bind('later',()=>recall(t+1,m,k));bind('use',()=>setRule(m,k));
}
function turn(j){
 const a=run.log[j],o=orders[j],x=lines[3].log[j];
 const check=v=>ships[v.side]+(a.y===v.side?' ✓':' ×');
 show('第 '+(j+1)+' 潮 · '+ships[a.y]+'违规',
  `<p>签号 ${two(book[j])}，松塔门槛 ${risks[route][j]}。小于门槛时松塔违规，其余情况是暮鸥。规则在选船前看不到签号和门槛。</p>
  <p class="inset">当时设置为${named(o.m,o.k)}，建议查${ships[a.pred.side]}。${o.manual<0?'跟随建议':'亲自选船'}，查${check(a)}。${link('then','看当时的票数')}</p>`+
  table('当前参数 松塔占比 暮鸥占比 查谁',lines.map(v=>{
    const row=v.log[j];
    return [link('read'+v.m,named(v.m,v.k)),pct(row.left),pct(1-row.left),check(row)];
  }),current)+
  `<p>${x.ring?'响钟重学在本潮结束时触发，下一潮起只从这 '+tuning[3]+' 条漏查记录重新计票。':'本潮结束时，响钟重学没有触发。'}</p>`+
  actions(btn('earlier','前一潮'),btn('back','全局记录'),btn('later','后一潮')));
 bind('then',()=>recall(j,o.m,o.k));modes.forEach(i=>bind('read'+i,()=>recall(j,i)));
 $('earlier').disabled=!j;$('later').disabled=j+1>=orders.length;
 bind('earlier',()=>turn(j-1));bind('later',()=>turn(j+1));bind('back',logbook);
}
function logbook(){
 show('逐潮记录 · '+caption(),
  '<p>点潮次查看决策前的票数和各规则的建议。每潮恰好一艘船违规，所以两艘的结果都能推知。</p>'+
  (orders.length?table('潮 规则 建议 实查 违规 累计',run.log.map((a,j)=>[
    link('view'+j,a.tide),short(orders[j].m,orders[j].k),ships[a.pred.side],ships[a.side],ships[a.y],a.hits
  ])):'<p class="inset">本局还没开查。可以先看看八潮旧档。</p>')+
  actions(btn('old','看八潮旧档'),btn('back','战报','main')));
 seq(orders.length).forEach(j=>bind('view'+j,()=>turn(j)));bind('old',()=>recall(0));bind('back',summary);
}
function summary(){
 const n=orders.length,marked=lines[3].log.flatMap((x,j)=>x.ring?[j+1]:[]);
 const row=v=>[v.log.slice(0,8).filter(x=>x.side===x.y).length,v.log.slice(8).filter(x=>x.side===x.y).length,v.hits];
 show('战报 · '+caption(),`<p class="inset">已过 ${n} 潮，你查获 ${run.hits} 次，漏查 ${n-run.hits} 次。四条规则都看到完全相同的违规记录。</p>`+
  table('巡查方式 前8潮 后8潮 合计',[['我的选择',...row(run)],...lines.map(v=>[named(v.m,v.k),...row(v)])],current+1)+
  `<p>当前响钟门槛为 ${tuning[3]} 潮。${marked.length?'在第 '+marked.join('、')+' 潮结束时响钟。':'目前还没响过。'}</p>
  <p class="note">表内只统计已过的潮次。「我的选择」保留实际决策。其余四行用当前参数从头重算。改动滑块不会改写你的成绩。</p>`+
  actions(btn('fullLog','逐潮记录'),btn('toLab','平均成绩'),btn('pair','真换潮与假警报','main')));
 bind('fullLog',logbook);bind('toLab',lab);bind('pair',pair);
}
function choosePort(){
 show('换港口 · '+caption(),
 '<p>表中列出松塔每潮违规的概率，剩下的概率归暮鸥。点港口从第一潮重来。切换时保留签号和记忆规则，退出挑战。</p>'+
 table('港口 第1至8潮 第9至16潮',[
  [link('port0',ports[0]),'80%','20%'],
  [link('port1',ports[1]),'80% 降到 55%','45% 降到 20%'],
  [link('port2',ports[2]),'80%','80%'],
  [link('port3',ports[3]),'80%','先 20%，再 80%']
 ],route)+
 '<p class="note">缓流岛前五潮为 80%，第 6 至 11 潮依次为 75%、65%、55%、45%、35%、25%，之后保持 20%。回潮礁只有第 9 至 12 潮为 20%。</p>'+
 '<p>每份货单用一个 00 至 99 的签号。低于当天门槛则松塔违规。示例签号专门挑选过，点「换一局」重新随机抽取。</p>'+
 actions(btn('pair','看同一声钟的两种后果','main')));
 modes.forEach(i=>bind('port'+i,()=>start(i,book,current,tuning,-1)));bind('pair',pair);
}
function pair(){
 const rows=[0,2].map(z=>{
  const past=labels(z,example,16),a=replay(3,3,past),b=replay(0,0,past);
  return [ports[z],a.log.flatMap((x,j)=>x.ring?[j+1]:[]).join('、'),a.hits,b.hits];
 });
 show('同一声钟，两种后果',
  `<p>固定示例局，两港在前十一潮都留下同样的违规记录。两地的钟楼连续漏掉三次暮鸥，都在第 11 潮结束时清除更早的记忆。</p>
  <p class="inset">第 9、10、11 潮签号为 <b>84、93、85</b>。即使松塔的风险一直是 80%，这三次违规也都在暮鸥。</p>`+
  table('示例局 响钟潮次 重学查获 全记查获',rows)+
  '<p>骤变湾从第 9 潮起松塔风险降至 20%。常风港始终为 80%。听到钟声时，只读两本巡查簿，分不出这两种情形。</p>'+
  `<p>留在常风港，采用连漏三次的门槛，十六潮内至少一次响钟的概率是 <b>${pct(expected(2,3,3).any)}</b>。</p>`+
  '<p class="note">下方会载入指定示例，采用默认参数跟查到第 11 潮，退出挑战。试着决定下一潮该查谁。</p>'+
  actions(btn('jump0','去骤变湾','main'),btn('jump2','去常风港'),btn('alert','查误报概率')));
 for(const z of [0,2])bind('jump'+z,()=>start(z,example,3,defaults,-1,11));
 bind('alert',()=>scan(3));
}

const stats=z=>modes.map(i=>expected(z,i,tuning[i]));
function lab(z=route){
 const rows=stats(z);
 show('记忆实验室 · '+ports[z],tabs(z,ports)+
  `<p>${chapters[z]}。四种设置都从第一潮开始巡查。下面是所有可能货单按概率加权的平均查获次数。</p>`+
  table('策略 前8潮 后8潮 总查获 换船',rows.map((s,i)=>[link('adopt'+i,named(i,tuning[i])),fmt(s.early),fmt(s.late),fmt(s.total),fmt(s.flips)]),current)+
  '<p class="note">换船指相邻两潮建议不同的次数。点策略名在当前游戏采用，不改变港口。上方港口切换只用于比较。</p>'+
  '<h3>这套记忆放到别处呢？</h3>'+
  table('平均查获 骤变 缓变 稳定 回潮',modes.map(i=>[short(i,tuning[i]),...modes.map(q=>fmt(expected(q,i,tuning[i]).total))]),current)+
  `<p class="inset">在常风港，连漏 ${tuning[3]} 次才响钟，十六潮内至少响过一次的概率为 ${chance(expected(2,3,tuning[3]).any)}。</p>`+
  actions(btn('compare','调参对照'),btn('toCurve','换向曲线','main'),btn('pair','同一声钟')));
 wireTabs(lab);modes.forEach(i=>bind('adopt'+i,()=>setRule(i)));
 bind('compare',()=>scan(current||1));bind('toCurve',()=>curve(z));bind('pair',pair);
}
function scan(m=current||1){
 const rows=values[m].map(k=>modes.map(z=>expected(z,m,k)));
 const best=rows.reduce((a,b)=>b[0].total>a[0].total+1e-10?b:a);
 show('调参对照 · '+titles[m],tabs(m)+
  '<p>四个港口分别列出十六潮平均查获。点参数采用这一档。浅绿标出当前设置。</p>'+
  table('参数 骤变 缓变 稳定 回潮'+(m===3?' 误报':''),rows.map((xs,j)=>[
    link('take'+j,short(m,values[m][j])),...xs.map(x=>fmt(x.total,3)),...(m===3?[chance(xs[2].any)]:[])
  ]),values[m].indexOf(tuning[m]))+
  `<p class="inset">${m?'只看骤变湾，在表中各档里，'+named(m,values[m][rows.indexOf(best)])+'平均查获最多，为 '+fmt(best[0].total,3)+' 次。':'全记没有可调参数。保留率调成 100% 时，逐潮衰减和全记做出完全相同的判断。'}</p>`+
  ['','按最近一潮打破平局，因此只记两潮和只记一潮做出的判断相同。',
   '保留率不超过 50% 时，只要记录长度有限，最近一票就比所有旧票之和更重。每一档都跟着上一潮的违规船走。',
   '误报指风险从不改变的常风港，十六潮内至少响过一次的概率。末潮响钟也计入。'] [m]+
  actions(btn('back','回实验室'),btn('check','查看挑战')));
 wireTabs(scan);values[m].forEach((k,j)=>bind('take'+j,()=>setRule(m,k)));
 bind('back',()=>lab());bind('check',exam);
}
const seriesColors=['#ffce67','#66efc6','#ff96a7','#b8bcff'];
function curve(z=route){
 const rows=stats(z),cross=rows[current].cross;
 show('逐潮换向 · '+ports[z],tabs(z,ports)+
  `<p>各条曲线表示开查前推荐暮鸥的概率。虚线是一半。${z===2?'这里没有风险转移。':z===3?'仅第 9 至 12 潮暮鸥风险较高。':'从第 9 潮起暮鸥风险较高。'}</p>
  <canvas id="plot" width="1020" height="386" aria-label="逐潮推荐暮鸥的概率，下方有同一组数据"></canvas>
  <p class="note">${named(current,tuning[current])}。${z===2?'松塔始终更常违规，改查暮鸥可能损失查获机会。':cross?'在暮鸥风险较高的时段，第 '+cross+' 潮首次有超过一半的概率推荐它。':'在暮鸥风险较高的时段，推荐它的概率没有超过一半。'}单局仍可能更早或更晚换船。</p>`+
  table('潮 '+modes.map(i=>short(i,tuning[i])).join(' '),days.map(j=>[j+1,...rows.map(s=>chance(s.curve[j].right))]),cross?cross-1:-1)+
  actions(btn('toLab','回实验室')));
 useCanvas($('plot'));rect(0,0,1020,386,'#30293f');
 ctx.font='bold 22px system-ui';ctx.textAlign='right';
 const X=j=>86+60*j,Y=y=>318-240*y;
 if(z!==2)rect(X(8)-30,Y(1),z===3?240:456,240,'#86628c60');
 for(const y of [0,.25,.5,.75,1]){
   ctx.fillStyle=cream;ctx.fillText(pct(y),74,Y(y)+8);
   for(let x=86;x<986;x+=18)rect(x,Y(y),y===.5?10:18,2,y===.5?'#fff8d9':'#7d6177');
 }
 ctx.textAlign='center';ctx.fillStyle=ivory;
 days.forEach(j=>ctx.fillText(j+1,X(j),357));
 rows.forEach((s,i)=>{
   ctx.fillStyle=seriesColors[i];ctx.fillText(named(i,tuning[i]),135+i*250,43);
   s.curve.forEach(({right:y},j)=>{
     if(j)line(X(j-1),Y(s.curve[j-1].right),X(j),Y(y),seriesColors[i],4);
     oval(X(j),Y(y),6,6,seriesColors[i]);
   });
 });
 wireTabs(curve);bind('toLab',()=>lab(z));
}
function exam(){
 show('钟楼委托 · '+done.filter(Boolean).length+' / 3',
  '<p>接手会重置到示例签册与起始参数。按当前规则的十六潮期望值判定，调整到达标即可。换签不影响成绩。</p>'+
  tasks.map((x,i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${x.title}</h3>${btn('task'+i,'接手')}</div><p>${x.text}</p></div>`).join(''));
 tasks.forEach((x,j)=>bind('task'+j,()=>{
   const params=defaults.slice();params[x.m]=values[x.m][0];
   start(x.z,example,x.m,params,j);
 }));
}
function help(){
 show('玩法 · 钟声响过以后',
  `<p class="inset">先试「同一声钟」。在两座港口听完第 11 潮的警报，再决定第 12 潮该查谁。</p>
  <p>每潮两船恰有一艘违规。点船亲查，或按金色按钮跟随建议。查验完全准确，即使查错也知道另一艘违规。长针每查一潮走一格，十六潮一圈。</p>
  <h3>钟楼怎样投票？</h3>
  <p>开局有八潮旧档。每条记录给当潮违规的船投票。票数高者获推荐，平票跟随最近一次违规。船名旁是记忆中的票数占比。要查依据，点钟楼或「拆看记忆」。</p>
  <p>全记留下所有记录。窗口只留最近几潮。衰减每潮给旧票乘同一个比例，再加一张新票。重学规则若连续漏掉同一艘船达到门槛，就在本潮结束时响钟，清除更早记录。警报以菱形标记，该潮也算漏查。</p>
  <h3>怎样公平比较？</h3>
  <p>四条规则一直独立运行，响钟只看重学规则自己的漏查。改参数会按新设置从头重算四行，第一行保留你做过的选择。点潮次能同时查看当时的设置和当前对照。</p>
  <p>同局重来保留货单和参数。换港口沿用签号，真实风险可能变化。「换一局」会重抽十六个签号。实验室的均值按 65,536 种违规序列的发生概率计算。</p>`+
  actions(btn('pair','同一声钟','main'),btn('choose','切换港口'),btn('toExam','接手委托')));
 bind('pair',pair);bind('choose',choosePort);bind('toExam',exam);
}

function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportJSON(){
 const data={version:1,ports,ships,titles,route,prior,risks,current,tuning,orders,
  shownSlips:book.slice(0,orders.length),sample:sample(book),run,lines,
  expected:modes.map(z=>stats(z)),
  note:'松塔为 0，暮鸥为 1。risks 为松塔违规概率的百分数。shownSlips 只列已开查签号。manual 为 -1 时跟随建议。expected 外层按港口、内层按规则，curve.right 为推荐暮鸥的概率，any 为至少响钟一次的概率。dist 下标为查获次数。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'memory.json');
}
function poster(){
 const bay=surface(640,168),n=orders.length;
 paintPort(bay,0,n,pred?.side??-1,current===3&&lines[3].log.at(-1)?.ring);
 const card=surface(1080,1130);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1130,ink);rect(18,18,1044,1094,honey);rect(22,22,1036,1086,'#fff1d1');
 text(55,91,'换潮钟楼',55);text(1021,86,caption(),34,wine,'right');
 ctx.drawImage(bay,44,119,992,260);
 text(58,432,`已过 ${n} 潮　查获 ${run.hits} 次`,33);
 text(1017,430,named(current,tuning[current]),30,wine,'right');
 const xs=[70,390,577,760,919];
 function row(y,cols,c){cols.forEach((v,i)=>text(xs[i],y,v,26,c,i?'center':'left'))}
 rect(47,466,986,59,ink);
 row(504,['固定策略','本局查获','前八潮均值','后八潮均值','全局均值'],ivory);
 stats(route).forEach((s,i)=>{
   rect(47,527+i*65,986,62,current===i?'#b6e2cd':'#ffdda6');
   row(567+i*65,[named(i,tuning[i]),lines[i].hits,fmt(s.early),fmt(s.late),fmt(s.total)],ink);
 });
 text(57,846,'本局已知的违规记录',30);
 for(const j of days){
   const y=run.past[j],x=57+j*61;
   rect(x,872,52,57,y===0?'#ab4b2f':y===1?'#5c426e':'#ddc49c');
   text(x+26,911,y===0?'松':y===1?'暮':'·',27,ivory,'center');
   text(x+26,959,j+1,20,ink,'center');
 }
 text(58,1010,'本局只计已过潮次。各项均值按所有可能的十六潮货单加权计算。',24);
 text(58,1074,'INSTANT CREATIVE LAB      /      34     ·     双湾港',23,wine);
 card.toBlob(blob=>download(blob,'memory.png'));
}
mount();
for(const [id,fn] of Object.entries({close:hide,log:logbook,help,route:choosePort,exam,lab:()=>lab(),
  curve:()=>curve(),recall:()=>recall(),tower:()=>recall(),tune:()=>scan(),json:exportJSON,poster}))bind(id,fn);
refresh();motion();document.body.dataset.ready='yes';
