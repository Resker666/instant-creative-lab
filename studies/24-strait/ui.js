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
const key='tide-strait-v1',indices=list(size);
const side=x=>x<0?'西':'东',full=x=>side(x)+'航道',cls=x=>x<0?'blue':'amber';
const label=x=>`<b class="${cls(x)}">${side(x)}</b>`;
const pct=x=>x>0&&x<.0005?'＜0.1%':x<1&&x>.9995?'＞99.9%':(x*100).toFixed(1)+'%';
const avg=x=>x.toFixed(2);
const fresh=(seed=266,rate=70)=>({seed,rate,plan:[0,0]});
function restore(){
 try{
   const {seed,rate,plan}=JSON.parse(localStorage.getItem(key));
   const {reports}=chart(seed,rate);
   play(reports,plan);
   if(plan.length<2)throw Error();
   return {seed,rate,plan};
 }catch{return fresh()}
}
let game=restore(),voyage,state,k,done,actions,score,startTime=null;
const still=matchMedia('(prefers-reduced-motion: reduce)');
function save(){
 try{localStorage.setItem(key,JSON.stringify(game));$('save').textContent='本机已保存'}
 catch{$('save').textContent='仅本页有效'}
}
function render(animate=false){
 const {seed,rate,plan}=game;
 voyage=chart(seed,rate);
 state=play(voyage.reports,plan);
 k=plan.length;done=k===size;
 actions=state.log.map(r=>r.action);
 score=done?summary(voyage.truth,voyage.reports,state.log):null;
 $('clock').innerHTML=`<span>已出航 <b>${k} / 9</b></span><span>独航旗 <b>${state.flags} 面</b></span>`;
 $('settings').textContent=`海图 ${seed} · 准确率 ${rate}% ⚙`;
 $('auto').disabled=done;$('poster').disabled=!done;
 for(const s of [-1,1]){
   $(s<0?'west':'east').innerHTML=`${side(s)}<span>航道</span> · ${count(actions,x=>x===s)} 艘${done?(voyage.truth===s?' ✓':' ×'):''}`;
 }
 $('fleet').innerHTML=indices.map(i=>{
   const row=state.log[i],act=actions[i];
   const status=row?(done?(act===voyage.truth?'走对':'走错'):row.solo?'独航':row.fixed?'跟随':'线索'):i===k?'待令':'等候';
   const style=row?(act<0?'left':'right')+(done?(act===voyage.truth?' good':' bad'):''):i===k?'current':'';
   return `<button id="boat${i}" class="${style}" aria-label="第 ${i+1} 艘 ${vessels[i]} ${row?full(act):''} ${status}"><span class="digit">0${i+1}</span><b>${vessels[i]}</b><small>${row?side(act)+' ':''}${status}</small></button>`;
 }).join('');
 startTime=animate&&!still.matches?performance.now():null;
 paint($('art'),actions,k,1.2,startTime===null?1:0);
 if(done)outcome();else command();
 save();
}
function bars(d,rate){
 const p=eastChance(d,rate);
 return `<div class="spread odds"><b class="blue">西 ${pct(1-p)}</b><b class="amber">东 ${pct(p)}</b></div>
 <div class="meter"><div style="width:${100*(1-p)}%"></div></div>`;
}
function command(){
 const {log,d,flags}=state;
 const stuck=locked(d),west=count(log,r=>r.learned===-1),east=count(log,r=>r.learned===1);
 const latest=log.at(-1);
 const where=full(Math.sign(d));
 $('evidence').innerHTML=`<div class="spread"><h2>哪条航道安全？</h2>${link('why','查看推算 ↗')}</div>
 ${bars(d,game.rate)}
 <p>从 ${k} 艘船的选择中，能推断出 <b>${west+east}</b> 份报告。西 ${west} 份，东 ${east} 份。</p>
 <p class="hint note">${vessels[k-1]}驶向${full(latest.action)}。${latest.fixed?'它会跟着前船走，没有透露新线索。':latest.solo?'它独自判断，透露了一份新报告。':'它的选择透露了一份指向'+side(latest.learned)+'的报告。'}</p>`;
 const option=s=>`<div>报告指${label(s)}　→　走${label(decide(d,s,false))}</div>`;
 $('desk').innerHTML=`<div class="spread"><h2>第 ${k+1} 艘 · ${vessels[k]}</h2><span class="tag">${stuck?'方向锁定':'自主判断'}</span></div>
 <p>${stuck?'照常出航，无论收到哪份报告都会走'+where+'。':'两边线索相差不足两份，船长会按自己的报告走。'}</p>
 <div class="possibilities">${option(-1)+option(1)}</div>
 <div class="actions">${primary('go','照常出航')+button('solo','举独航旗 · '+flags)}</div>
 <p class="hint">${flags?'独航旗让这艘船只看自己的报告。方向锁定时可用。':'旗已用完。点「自动出航」可以直接看结局。'}</p>`;
 $('solo').disabled=!stuck||!flags;
}
function step(flag){
 if(done||flag&&(!locked(state.d)||!state.flags))return;
 game.plan.push(flag);render(true);
}
function finish(useFlags){
 const {reports}=voyage;
 while(game.plan.length<size){
   const s=play(reports,game.plan);
   game.plan.push(Number(useFlags&&locked(s.d)&&s.flags>0));
 }
 hide();render();
}
function route(xs,old){
 return `<div class="route">${xs.map((s,i)=>`<b class="${s===1?'e':''} ${old&&s!==old[i]?'changed':''}">${side(s)}</b>`).join('')}</div>`;
}
function outcome(){
 const {truth,reports}=voyage;
 const all=comparisons(truth,reports);
 $('evidence').innerHTML=`<div class="spread"><h2>安全航道在${side(truth)} · ${score.correct} 艘走对</h2>${link('reports','逐船复盘 ↗')}</div>
 <div class="summaryRows"><div><span>私人报告</span>${route(reports)}</div><div><span>实际航向</span>${route(actions,reports)}</div></div>
 <p class="hint">${score.conflict?`红框内的 ${score.conflict} 艘船没有按自己的报告走。`:'九艘船的航向都与各自的报告相同。'}九份报告中有 ${all[3].correct} 份指对了方向。</p>`;
 $('desk').innerHTML=`<div class="spread"><h2>如果重来一次</h2><span class="tag">用旗 ${limit-state.flags} 面</span></div>
 <p>同一批报告，全程照常出航会有 <b>${all[0].correct}</b> 艘走对。遇到锁定就举旗，直到用完两面，会有 <b>${all[1].correct}</b> 艘走对。</p>
 <div class="actions">${primary('remix','改动报告')+button('compare','五种对照')+button('again','换海图')}</div>
 <p class="hint">试着交换第一艘和最后一艘的报告。后面有几艘会改道？</p>`;
}
function why(){
 const {d,log}=state,p=game.rate;
 const e=eastChance(d,p);
 const lead=Math.max(e,1-e);
 const opposite=lead*(1-p/100)+(1-lead)*p/100;
 const next=locked(d)&&state.flags?`<p>此船照常走，选对的概率为 <b>${pct(lead)}</b>。若独航，选对的概率为 <b>${p}%</b>。${k===size-1?'这是最后一艘，已经没有后船能利用新线索。':Math.abs(d)===2?'有 '+pct(opposite)+' 的机会让下一艘解除锁定。':'两边相差超过两份，独航一次还不能解除锁定。'}</p>`:'';
 const west=count(log,r=>r.learned===-1),east=count(log,r=>r.learned===1);
 show('前船的选择值几份报告？',`<h3>西 ${west} 份，东 ${east} 份</h3>
 ${bars(d,p)}
 <p>出发前两边各有一半可能安全。每份报告独立，准确率 ${p}%。一份指东的报告让东与西的可能性之比乘以 ${p} / ${100-p}。一份指西的报告正好抵消它。</p>
 <p class="inset">${d===0?'两边的证据抵消了。':`${side(d)}边多 ${Math.abs(d)} 份报告，安全的概率约为 ${pct(Math.max(e,1-e))}。`}
 ${locked(d)?'即使下一份报告指向另一边，也还扳不回来。因此普通船的选择不会带来新线索。':'再来一份报告就足以让船长按它的方向走。平手时他听自己的。'}</p>
 <h3>下一艘船的两种可能</h3>
 ${table('私人报告 西安全 东安全 照常走 独航走',[-1,1].map(s=>{
   const q=eastChance(d+s,p);
   return [label(s),pct(1-q),pct(q),label(decide(d,s,false)),label(s)];
 }))}
 ${next}
 <p class="hint">中间两列结合了前船线索和假设收到的报告。独航时船长看不到前船。你发旗前看不到这份报告。</p>
 <div class="actions">${button('history','回看航迹')+primary('closeWhy','继续指挥')}</div>`);
}
function ledger(){
 const rows=state.log.map((r,i)=>{
   const kind=r.solo?'独航':r.fixed?'跟随':'自判';
   const result=done?[label(voyage.reports[i]),r.action===voyage.truth?'对':'错']:[];
   return [link('row'+i,(i+1)+' '+vessels[i]),kind,label(r.action),r.learned?label(r.learned):'—',pct(eastChance(r.after,game.rate)),...result];
 });
 show(done?'九艘船的报告':'已出航的船',`<p>${done?'安全航道在'+side(voyage.truth)+'。最后两列显示原始报告和航向是否正确。':'所有船都出航后才会公布私人报告和安全航道。'}</p>
 ${table('船名 方式 航向 推知 东安全'+(done?' 报告 结果':''),rows)}
 <p class="hint">“推知”是从航向推出来的报告。横线表示无法推知。“东安全”只使用截至这艘船的公开线索。点击船名查看详情。</p>
 <div class="actions">${done?primary('compare2','五种对照')+button('json','导出记录')+button('card','存海报'):primary('explain','查看推算')}</div>`);
}
function boat(i){
 const r=state.log[i];
 if(!r)return i===k?why():show('第 '+(i+1)+' 艘 · '+vessels[i],'<p>还在等候。轮到这艘船时，才能根据前船的选择推演它的方向。</p>');
 const {rate}=game;
 const reason=r.solo?'独航旗让它看不到前船，航向直接透露自己的报告。':r.fixed?'朝两边的报告都会让它走同一条航道。观察它的航向无法推断这份报告。':'若证据相抵，船长听自己的。航向透露了它的报告。';
 show(`第 ${i+1} 艘 · ${vessels[i]}`,`<h3>${r.solo?'独航':r.fixed?'跟随':'自判'} · 进入${full(r.action)}</h3>
 <p>${reason}</p>${table('假定报告 船长选择',[-1,1].map(s=>[label(s),label(decide(r.before,s,r.solo))]))}
 <p>东航道安全的概率从 ${pct(eastChance(r.before,rate))} 变到 ${pct(eastChance(r.after,rate))}。</p>
 ${done?`<p class="inset">实际报告指${side(voyage.reports[i])}，安全航道在${side(voyage.truth)}。这艘船走${r.action===voyage.truth?'对':'错'}了。</p>`:''}
 <div class="actions">${button('history','全部航迹')}</div>`);
}
function compare(){
 const all=comparisons(voyage.truth,voyage.reports);
 const row=(name,r)=>[name,r.correct,r.known,r.conflict,r.actions.map(side).join('')];
 show('同一批报告，五种走法',`<h3>海图 ${game.seed} · ${full(voyage.truth)}安全</h3>
 ${table('方式 走对 推知 逆报告 九船航向',[row('本局',score),...all.map((r,i)=>row(policies[i],r))],0)}
 <p class="hint">“推知”统计能从行动或通报获知的报告数。“逆报告”统计航向和自己报告相反的船数。</p>
 <p><b>顺次出航</b>只看前船的航向和自己的报告。<b>遇锁独航</b>在方向锁定时立刻让下一艘独航，最多两次。</p>
 <p><b>逐船通报</b>让每艘船选择之后公开原始报告，后船合并所有已知报告。<b>全员独航</b>只用自己的报告。<b>先投票</b>等九份报告全部公开，全队一起走多数选的方向。</p>
 <div class="actions">${primary('edit','改动报告')+button('study','看全部可能')+button('saveJson','导出记录')}</div>`);
}
function remix(){
 const {truth,reports}=voyage;
 let trial=reports.slice(),chosen=null,mode=0;
 show('如果前两艘换个方向',`<div class="lineup">${button('swap','交换两份')+button('flip','反转一份')+link('original','恢复原样')}</div>
 <p id="guide"></p><div class="route" id="reportsEdit"></div><div id="changed"></div>
 <p class="hint">固定安全航道和其余报告。两组都按顺次出航重算，全程不用旗。红框标出改道的船，试验不会改动本局。</p>
 <div class="actions">${primary('move','交换第 1 和第 9 艘')+button('compare2','五种对照')}</div>`);
 const base=control(truth,reports,0);
 function update(){
   $('swap').setAttribute('aria-pressed',mode===0);$('flip').setAttribute('aria-pressed',mode===1);
   $('guide').textContent=mode?'点选一艘船，反转它的报告。':chosen===null?'依次点两艘船，交换报告。报告总数与方向分布都不变。':'已选第 '+(chosen+1)+' 艘，再选一艘。';
   $('reportsEdit').innerHTML=trial.map((s,i)=>button('r'+i,`<small>${i+1}</small>${side(s)}`,'report '+(s===1?'e ':'')+(chosen===i?'pick':''))).join('');
   indices.forEach(i=>$('r'+i).onclick=()=>{
     if(mode)trial[i]*=-1;
     else if(chosen===null)chosen=i;
     else{[trial[i],trial[chosen]]=[trial[chosen],trial[i]];chosen=null}
     update();
   });
   const orders=reorders(truth,trial);
   const after=control(truth,trial,0),delta=count(after.actions,(a,i)=>a!==base.actions[i]);
   $('changed').innerHTML=`<h3>原航向 · ${base.correct} 艘走对</h3>${route(base.actions)}
   <h3>新航向 · ${after.correct} 艘走对</h3>${route(after.actions,base.actions)}
   <p class="inset">安全航道在${side(truth)}。有 <b>${delta}</b> 艘改道，能推知的报告从 ${base.known} 份变为 ${after.known} 份。</p>
   <h3>把上面的报告重新排队</h3>
   <p>共 ${orders.total} 种方向排列。${orders.hist[0]} 种全队走错，${orders.hist[size]} 种全队走对。</p>
   <div class="lineup">${button('low','最少 '+orders.low.correct+' 艘走对')+button('high','最多 '+orders.high.correct+' 艘走对')}</div>`;
   for(const id of ['low','high'])$(id).onclick=()=>{chosen=null;trial=orders[id].reports.slice();update()};
 }
 $('swap').onclick=()=>{mode=0;chosen=null;update()};
 $('flip').onclick=()=>{mode=1;chosen=null;update()};
 $('original').onclick=()=>{chosen=null;trial=reports.slice();update()};
 $('move').onclick=()=>{chosen=null;[trial[0],trial[8]]=[trial[8],trial[0]];update()};
 update();
}
function lab(){
 show('九艘船的全部可能',`<h3>私人报告有多可靠？</h3>
 <div class="lineup">${rates.map(p=>button('p'+p,p+'%')).join('')}</div>
 <div id="statistics" aria-live="polite"></div>
 <p class="hint">按真实方向和报告序列共 1,024 种情况加权。两边等可能安全，各船报告独立。选项只影响本表。</p>
 ${done?`<div class="actions">${button('compare2','回到本局对照')}</div>`:''}`);
 function choose(p){
   rates.forEach(q=>$('p'+q).setAttribute('aria-pressed',p===q));
   const {total:n,rows,better,worse}=census(p);
   const risk=r=>r.allWrong/n;
   const riskText=x=>x<.000001?'低于 0.0001%':(x*100).toFixed(x<.001?4:2)+'%';
   $('statistics').innerHTML=`<h3>平均有几艘走对？</h3>
   <div class="chart">${rows.map((r,i)=>`<div class="spread"><b>${policies[i]}</b><b>${avg(r.correct/n)} / 9</b></div><div class="meter"><div style="width:${100*r.correct/n/size}%"></div></div>`).join('')}</div>
   ${table('方式 全队走错 多数走对 全队走对',rows.map((r,i)=>[policies[i],riskText(risk(r)),pct(r.majority/n),pct(r.allRight/n)]))}
   <p class="inset">遇锁独航把全队走错的概率从 <b>${riskText(risk(rows[0]))}</b> 降到 <b>${riskText(risk(rows[1]))}</b>，平均走对的船也从 ${avg(rows[0].correct/n)} 艘降到 ${avg(rows[1].correct/n)} 艘。</p>
   <p>和顺次出航相比，遇锁独航在 ${pct(better/n)} 的情况下让更多船走对，在 ${pct(worse/n)} 的情况下让更少船走对。其余情况持平。</p>
   <p class="hint">顺次出航不用旗。遇锁独航最多派两艘独航。逐船通报在每艘出发后公开报告。全员独航各看各的报告。先投票让全队走多数报告指向的一边。</p>`;
 }
 rates.forEach(p=>$('p'+p).onclick=()=>choose(p));choose(game.rate);
}
function help(){
 show('守灯人手册',`<h3>让尽可能多的船走对</h3>
 <p>九艘船要穿过海峡，西边亮青灯，东边亮金灯。只有一边安全，两边机会相同。前两艘已经出发。作为守灯人，你有两面独航旗，决定要不要让下一艘船单独判断。</p>
 <p>每位船长都收到一份独立报告，准确率 ${game.rate}%。只有船长看得见自己的报告。你和后船知道前船往哪走，等第九艘出航才知道哪边安全。</p>
 <h3>为什么会锁定方向？</h3>
 <p>照常出航时，船长把前船透露的线索和自己的报告合起来，多的一边胜出。平手听自己的。若某边已经领先两份，一份相反的报告也扳不回来。后来的人跟着走，他们的选择就不再透露新信息。这叫信息瀑布。</p>
 <p>举旗让下一艘船只按自己的报告走。它的航向给全队增加一份线索，有时能打破锁定，有时会加深锁定。方向未锁定时，每艘都自然按自己的报告走，无需用旗。</p>
 <h3>点击船名看当时的选择</h3><p>“线索”表示能推知报告，“跟随”表示不能，“独航”表示本次用旗。结局可以交换报告顺序、比较五种做法或导出记录。</p>`);
}
function restart(seed,rate){game=fresh(seed,rate);hide();render()}
function settings(){
 show('选择海图',`<label>海图编号　<input type="number" min="1" max="9999" id="seed" value="${game.seed}">　${link('dice','随机一张')}</label>
 <label>报告准确率　<select id="rate">${rates.map(p=>`<option value="${p}" ${p===game.rate?'selected':''}>${p}%</option>`).join('')}</select></label>
 <div class="lineup">${button('demo','示例 · 266')+button('other','示例 · 33')}</div>
 <p id="warn" class="hint">编号从 1 到 9999。两张示例使用 70% 准确率。开始新航程会替换当前进度。</p>
 <div class="actions">${primary('start','开始新航程')+button('cancel','取消')}</div>`);
 function fill(seed){$('seed').value=seed;$('rate').value='70'}
 $('demo').onclick=()=>fill(266);$('other').onclick=()=>fill(33);
 $('dice').onclick=()=>{$('seed').value=Math.floor(Math.random()*9999)+1};
 $('start').onclick=()=>{
   const seed=$('seed').valueAsNumber;
   if(!valid(seed,1,9999))$('warn').textContent='请输入 1 至 9999 的整数。';
   else restart(seed,Number($('rate').value));
 };
}
function download(file,blob){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='双灯海峡-'+game.seed+'-'+file;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function report(){
 if(!done)return;
 download('航迹.json',new Blob([JSON.stringify({voyage,plan:game.plan,log:state.log,score,
   policies,comparisons:comparisons(voyage.truth,voyage.reports)},null,2)],{type:'application/json'}));
}
function poster(){
 if(!done)return;
 const a=surface(1080,1030),bg=surface(W,H);
 paint(bg,actions,size,1.2);useCanvas(a);rect(0,0,1080,1030,'#14213e');
 function print(str,x,y,sz,col=shine,align='left'){
   ctx.textAlign=align;ctx.font=`bold ${sz}px "Noto Sans CJK SC",sans-serif`;ctx.fillStyle=col;ctx.fillText(str,x,y);
 }
 print('双灯海峡',44,60,44,gold);
 print(`海图 ${game.seed}    /    报告准确率 ${game.rate}%    /    独航旗用了 ${limit-state.flags} 面`,1036,57,24,shine,'right');
 ctx.drawImage(bg,0,84,1080,303);
 rect(35,410,1010,589,'#fff0c2');
 print(full(voyage.truth)+'安全',65,469,32,ink);
 print(`${score.correct} 艘走对　·　推知 ${score.known} 份报告`,1016,469,30,'#075856','right');
 function row(y,data,color){
   data.forEach((v,i)=>print(v,[135,280,414,553,690,824,960][i],y,21,color,'center'));
 }
 rect(54,490,972,44,'#164c55');
 row(520,['出航顺序','方式','私人报告','航向','推知','东安全','结果'],shine);
 state.log.forEach((r,i)=>{
   if(i%2)rect(54,535+i*41,972,41,'#ffdc9d');
   const ok=r.action===voyage.truth;
   row(564+i*41,[i+1+'  '+vessels[i],r.solo?'独航':r.fixed?'跟随':'自判',side(voyage.reports[i]),side(r.action),
     r.learned?side(r.learned):'—',pct(eastChance(r.after,game.rate)),ok?'对':'错'],ok?'#075856':'#a13c27');
 });
 const all=comparisons(voyage.truth,voyage.reports);
 print('同图走对的船数',540,941,22,ink,'center');
 print(all.map((r,i)=>policies[i]+' '+r.correct).join('    /    '),540,976,23,'#753948','center');
 a.toBlob(b=>download('九船航迹.png',b));
}
const commands={
 close:hide,closeWhy:hide,cancel:hide,help,settings,again:settings,go:()=>step(0),solo:()=>step(1),
 ledger,history:ledger,reports:ledger,why,explain:why,lab,study:lab,compare,compare2:compare,
 remix,edit:remix,json:report,saveJson:report,poster,card:poster,
 reset:()=>show('重新出航',`<p>海图、报告与出航顺序保持不变，回到第三艘船待令时。当前进度会清空。</p>
 <div class="actions">${primary('confirm','同图重来')+button('cancel','取消')}</div>`),
 confirm:()=>restart(game.seed,game.rate),
 auto:()=>show('让余下的船出发',`<p>保留之前的选择。还剩 ${size-k} 艘船和 ${state.flags} 面旗。遇锁独航会在方向锁定时立即举旗，直到旗用完。</p>
 <div class="actions">${primary('run0','不再用旗')+button('run1','遇锁独航')}</div>`),
 run0:()=>finish(false),run1:()=>finish(true)
};
indices.forEach(i=>{commands['boat'+i]=commands['row'+i]=()=>boat(i)});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(b&&!b.disabled&&Object.hasOwn(commands,b.id))commands[b.id]();
});
useCanvas($('seal'));
for(const [r,c] of [[26,ink],[23,gold],[20,ink],[17,'#295577']])oval(28,28,r,r,c);
for(let i=0;i<4;i++)placeAt(28,28,()=>{
 ctx.rotate(Math.PI/2*i);
 poly([[0,-23],[6,0],[0,3],[-6,0]],i===0?'#ec5636':shine);
 poly([[0,-23],[6,0],[0,3]],i===0?'#b82e2b':'#e58f48');
});
oval(28,28,6,6,ink);oval(28,28,4,4,westLight);
render();
let lastFrame=0;
function frame(t){
 if(t-lastFrame>=(startTime===null?72:24)&&!document.hidden&&!$('modal').open&&!still.matches){
   const p=startTime===null?1:Math.min(1,Math.max(0,(t-startTime)/620));
   paint($('art'),actions,k,t/1000,p);
   if(p===1)startTime=null;
   lastFrame=t;
 }
 requestAnimationFrame(frame);
}
still.addEventListener('change',()=>{if(still.matches){startTime=null;paint($('art'),actions,k,1.2)}});
requestAnimationFrame(frame);
document.body.dataset.ready='yes';
