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


const key='double-bay-council-35-v1';
const guideNames=['保留全部旧档','只看最近五潮','旧票逐潮乘 75%','连漏同船三潮后重学'];
const ruleName=q=>rules[presets.findIndex(x=>sameCfg(x,q))]??'自定规则';
const desc=q=>`错票保留 ${q.keep}%，重新均分 ${q.share}%`;
const part=x=>x>0&&x<.00005?'&lt;0.01%':x<1-1e-12&&x>.99995?'&gt;99.99%':pct(x);
const sign=x=>x>0?'+'+fmt(x):fmt(x);
const tabs=(i,names)=>'<div class="switch">'+names.map((n,j)=>btn('tab'+j,n,i===j?'main':'')).join('')+'</div>';
const wire=fn=>modes.forEach(i=>bind('tab'+i,()=>fn(i)));
let route=3,book=example,q=cfg(),choices=[],quest=-1,done=[false,false,false];
let run,row,lastFrame=0;
const caption=()=>ports[route]+' · '+(sameBook(book,example)?'示例局':sameBook(book,alternate)?'改签局':'随机局');
try{
 const a=JSON.parse(localStorage.getItem(key));
 if(a&&valid(a.route,0,3)&&validBook(a.book)&&validCfg(a.q)&&Array.isArray(a.choices)&&a.choices.length<=16&&
  a.choices.every(i=>valid(i,0,1))&&valid(a.quest,-1,2)&&Array.isArray(a.done)&&a.done.length===3&&a.done.every(x=>typeof x==='boolean')){
   ({route,book,q,choices,quest,done}=a);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({route,book,q,choices,quest,done}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function start(z=route,b=book,policy=q,n=0,task=quest){
 hide();route=z;book=b;q={...policy};quest=task;
 choices=play(z,b,ordersFor(policy,n)).log.map(x=>x.side);
 update();
}
function choose(policy){hide();q={...policy};update()}
function inspectSide(i){
 if(!run.next)return;
 hide();choices.push(i);update();
}
function fast(){
 if(!run.next){lab();return}
 const auto=play(route,book,ordersFor(q));
 choices.push(...auto.log.slice(choices.length).map(x=>x.side));update();
}
const small=matchMedia('(max-width:600px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
function paint(t){
 const c=$('sea'),width=small.matches?390:680;
 if(c.width!==width){c.width=width;c.height=width===390?132:155}
 drawHall(c,t,row,run.log.at(-1));
}
function frame(t){
 if(reduced.matches)return;
 if(t-lastFrame>90&&!document.hidden&&!$('modal').open){lastFrame=t;paint(t/1000)}
 requestAnimationFrame(frame);
}
function motion(){if(reduced.matches)paint(0);else requestAnimationFrame(frame)}
small.onchange=()=>paint(lastFrame/1000);reduced.onchange=motion;
function init(){
 useCanvas($('logo'));
 oval(24,24,21,21,ink);oval(24,24,19,19,gold);oval(24,24,17,17,pine);
 for(const i of modes)gem(24+10*Math.cos(i*TAU/4),24+10*Math.sin(i*TAU/4),accent[i]);
 gem(24,24,linen);
 $('seats').innerHTML=modes.map(i=>btn('seat'+i,'')).join('');
 $('areas').innerHTML=modes.map(i=>btn('area'+i,'')).join('');
 $('buttons').innerHTML=rules.map((s,i)=>btn('rule'+i,s)).join('');
 for(const i of modes){
   bind('rule'+i,()=>choose(presets[i]));
   for(const id of ['area','seat'])bind(id+i,()=>expert(i));
   $('area'+i).setAttribute('aria-label',islanders[i]+'的判断依据');
   $('seat'+i).style.setProperty('--seat',accent[i]);
 }
 const inputs=[['keep','错票保留'],['share','重新均分']];
 $('sliders').innerHTML=inputs.map(([id,n])=>`<div class="dial"><label for="${id}">${n} <b id="${id}Val"></b></label>
  <button id="${id}Down" aria-label="减少${n}">−</button><input id="${id}" type="range" min="0" max="100" step="10">
  <button id="${id}Up" aria-label="增加${n}">＋</button></div>`).join('');
 for(const [id] of inputs){
   const set=v=>choose({...q,[id]:v});
   $(id).oninput=()=>set(+$(id).value);
   bind(id+'Down',()=>set(q[id]-10));bind(id+'Up',()=>set(q[id]+10));
 }
 for(const i of [0,1])bind('boat'+i,()=>inspectSide(i));
 bind('next',()=>run.next?inspectSide(row.side):summary());
 bind('restart',()=>start());bind('fresh',()=>start(route,draw(),q,0,-1));
 bind('reset',()=>start(3,example,cfg(),0,-1));
 bind('undo',()=>{choices.pop();update()});bind('fast',fast);
}
function timeline(){
 const n=choices.length;
 let out='<b class="name">潮次</b>'+days.map(j=>j<n?btn('d'+j,j+1):`<small class="${j===n?'current':''}">${j+1}</small>`).join('')+'<small>获</small>';
 const tags=['我','合议',...islanders];
 const scores=[run.own,run.score,...run.hits];
 tags.forEach((name,k)=>{
   out+=`<b class="name ${k===1?'live':''}">${name}</b>`;
   for(const j of days){
     const v=run.log[j];
     if(!v){out+='<i></i>';continue}
     const x=k===0?v.chosen:k===1?v.side:v.v[k-2],ok=x===v.y;
     const label=`第 ${j+1} 潮，${name}选${ships[x]}，${ok?'查获':'漏查'}`;
     out+=`<i class="${ok?'hit':'miss'}" title="${label}" aria-label="${label}">${ok?'✓':'×'}</i>`;
   }
   out+=`<b>${scores[k]}</b>`;
 });
 $('timeline').innerHTML=out;
 seq(n).forEach(j=>bind('d'+j,()=>ledger(j)));
}
function update(){
 run=play(route,book,choices.map(manual=>({...q,manual})));
 row=run.next??run.log.at(-1);
 const n=choices.length,last=run.log.at(-1);
 $('route').textContent=ports[route]+' ▾';
 $('clock').textContent=run.next?`第 ${n+1} / 16 潮`:'十六潮结束';
 $('score').textContent=`我查获 ${run.own} 次`;
 for(const i of modes){
   const v=row.v[i];
   $('seat'+i).innerHTML=`<strong>${islanders[i]}</strong><em>${chairs[i]}</em>
    <div class="line"><span class="for${v}">${run.next?'投':'末潮投'}${ships[v]}</span><b>${part(row.w[i])}</b></div><i style="width:${row.w[i]*100}%"></i>`;
   $('rule'+i).setAttribute('aria-pressed',sameCfg(q,presets[i]));
 }
 for(const i of [0,1]){
   $('boat'+i).innerHTML=`<b>${run.next?'查':''}${ships[i]}</b><small>${run.next?'得票 '+part(i?row.right:1-row.right):'违规 '+run.past.filter(x=>x===i).length+' 次'}</small>`;
   $('boat'+i).disabled=!run.next;
 }
 $('next').textContent=run.next?'跟查'+ships[row.side]+' ›':'查看战报';
 $('news').innerHTML=!last?'一潮查一船。<b>点头像听意见</b>，也可跟随合议或亲自选船。':
   `第 ${n} 潮 · ${ships[last.y]}违规，你${last.y===last.chosen?'查获':'漏查'}。<b>${run.next?(row.tied?'平票，按上一潮结果选'+ships[row.side]:row.v.filter(v=>v===row.side).length+' 人支持合议查'+ships[row.side]):'合议查获 '+run.score+' 次，个人最高 '+Math.max(...run.hits)+' 次'}</b>`;
 for(const id of ['keep','share']){
   $(id).value=q[id];$(id+'Val').textContent=q[id]+'%';
   $(id+'Down').disabled=q[id]===0;$(id+'Up').disabled=q[id]===100;
 }
 $('decision').textContent=q.share?`每潮结算后，每人至少有 ${fmt(q.share/4)}% 票权。改规则会重算合议。`:
  q.keep?'不均分。改规则会重算合议，保留你的选择。':'票权归零后本局不再恢复。改规则会重算合议。';
 $('undo').disabled=!n;$('fast').textContent=run.next?'跟到终局':'策略对照';
 $('goal').hidden=quest<0;
 if(quest>=0){
   const x=tasks[quest],ok=meets(quest,route,book,q,run);
   if(ok)done[quest]=true;
   const hint=quest===0?'合议终局查获 '+play(3,example,ordersFor(q)).score+' 次。':
     quest===1?'骤变湾 '+fmt(expected(0,q).avg,4)+'，常风港 '+fmt(expected(2,q).avg,4)+'。':
     '与当前合议不同的选择有 '+run.log.filter(x=>x.side!==x.chosen).length+' 次。';
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${x.title}</b>　${x.text}　${hint} ${link('leave','退出挑战')}`;
   bind('leave',()=>{quest=-1;update()});
 }
 timeline();paint(lastFrame/1000);save();
}

function expert(i){
 const f=row.forecasts[i],when=run.next?'第 '+(choices.length+1)+' 潮':'末潮';
 const behind=run.next?run.past:run.past.slice(0,-1);
 const record=prior.concat(behind).slice(f.start).map(v=>ships[v][0]).join(' ');
 show(when+' · '+islanders[i]+'的意见',tabs(i,islanders)+
  `<div class="portrait"><canvas width="110" height="136" id="face"></canvas>
  <p><b>我投${ships[f.side]}。</b>我${guideNames[i]}。这一票占合议的 <b>${part(row.w[i])}</b>。<br>到目前为止，我查获了 ${run.hits[i]} 次。</p></div>
  <h3>投票时的记忆</h3><p>${record}</p><p class="note">从旧到新，松代表松塔，暮代表暮鸥。开局有八潮旧档。${i===3?'重学只留触发警报的三次连漏和之后的记录。此时连漏 '+f.streak+' 次。':''}</p>`+
  table('违规船 记忆票数 票数占比',[[ships[0],fmt(f.l,4),pct(f.left)],[ships[1],fmt(f.r,4),pct(1-f.left)]],f.side)+
  '<p>记忆中的票数决定我选哪艘船。我的合议票权由往潮的判断和全厅规则决定。</p>'+
  actions(btn('trace','查票权曲线'),run.next?btn('follow','听我的，查'+ships[f.side],'main'):''));
 portrait($('face'),i);wire(expert);bind('trace',chart);
 if(run.next)bind('follow',()=>inspectSide(f.side));
}
function ledger(j=choices.length-1){
 const a=run.log[j];
 if(!a){
   show('票权账本 · 开局','<p>每人起手 25%。案情揭晓后，这里会列出每位专家的投票、扣减和分配结果。</p>'+actions(btn('first','跟查'+ships[row.side],'main')));
   bind('first',()=>inspectSide(row.side));return;
 }
 const biggest=a.next.findIndex(x=>x>.5);
 show('第 '+a.day+' 潮 · 票权账本',
  `<p>${caption()}，签号 ${String(book[j]).padStart(2,'0')}，低于 ${risks[route][j]} 判松塔违规。实为 <b>${ships[a.y]}</b> 违规。你查${ships[a.chosen]}，合议查${ships[a.side]}。</p>
  <p class="inset">松塔 ${part(1-a.right)}　暮鸥 ${part(a.right)}　${a.tied?'平票，跟上潮违规船':'得票过半的是'+ships[a.side]}</p>`+
  table('专家 投船 原票权 扣减后 下潮票权',modes.map(i=>[islanders[i],ships[a.v[i]]+(a.y===a.v[i]?' ✓':' ×'),part(a.w[i]),part(a.raw[i]),part(a.next[i])]),biggest)+
  `<p>① 投对的原样保留，错票只保留 ${q.keep}%。${a.total?'剩余合计 '+part(a.total)+'，各自除以这个合计，折回 100%。':'票权全部扣完，沿用本潮开票前的比例。'}</p>
   <p>② 留下上一步的 ${100-q.share}%，再把 ${q.share}% 的票权平分，每人加 ${fmt(q.share/4)} 个百分点。${a.day===16?'末潮也记账，结算后不再巡查。':''}</p>`+
  actions(j?btn('prev','‹ 上一潮'):'',btn('history','逐潮复盘'),btn('trace','票权曲线','main'),j+1<choices.length?btn('later','下一潮 ›'):''));
 if(j)bind('prev',()=>ledger(j-1));if(j+1<choices.length)bind('later',()=>ledger(j+1));
 bind('history',historyLog);bind('trace',chart);
}
function historyLog(){
 show('逐潮复盘 · '+caption(),
  `<p>${desc(q)}。按这套规则从头推演合议。你下过的巡查令会原样保留。点潮次查看结算。</p>`+
  (choices.length?table('潮 违规 我 合议 松塔得票 我/合议累计',run.log.map((a,j)=>[
   link('entry'+j,j+1),ships[a.y],ships[a.chosen],ships[a.side],part(1-a.right),a.own+' / '+a.score
  ])):'<p>尚未开查。</p>')+actions(btn('trace','票权曲线'),btn('scores','查获对照','main')));
 run.log.forEach((_,j)=>bind('entry'+j,()=>ledger(j)));bind('trace',chart);bind('scores',summary);
}
function chart(){
 const n=choices.length,ws=[equal(),...run.log.map(a=>a.next)];
 show('票权曲线 · '+ports[route],
  `<p>${desc(q)}。横轴是已结算的潮数。曲线从平权开始，每结算一次，更新下一潮的票权。</p>
  <canvas id="plot" width="1020" height="380" role="img" aria-label="四位专家结算后的票权变化，下表是曲线的各点"></canvas>
  <p class="note">同票权的曲线会重合，圆点并排显示。点潮次检查当潮扣减。</p>`+
  table('结算后 '+islanders.join(' '),ws.map((w,j)=>[j?link('entry'+(j-1),j):'开局',...w.map(part)]),n)+
  actions(btn('history','逐潮复盘')));
 useCanvas($('plot'));rect(0,0,1020,380,ink);
 ctx.font='bold 23px system-ui';ctx.textAlign='right';
 const X=j=>95+55*j,Y=y=>308-230*y;
 for(const y of [0,.25,.5,.75,1]){
   ctx.fillStyle=linen;ctx.fillText(pct(y),80,Y(y)+8);
   for(let x=95;x<975;x+=20)rect(x,Y(y),y===.5?10:20,2,y===.5?'#ccb39f':'#57546a');
 }
 ctx.textAlign='center';
 for(let j=0;j<=16;j++){ctx.fillStyle=j<=n?linen:'#948497';ctx.fillText(j,X(j),355)}
 for(const i of modes){
   ctx.fillStyle=accent[i];ctx.fillText(islanders[i]+' '+pct(ws[n][i]),144+i*245,43);
   ws.forEach((w,j)=>{
     if(j)line(X(j-1),Y(ws[j-1][i]),X(j),Y(w[i]),accent[i],4);
   });
 }
 ws.forEach((w,j)=>modes.forEach(i=>{
   const same=modes.filter(k=>Math.abs(w[i]-w[k])<1e-12);
   const offset=8*(same.indexOf(i)-(same.length-1)/2);
   oval(X(j)+offset,Y(w[i]),4,5,accent[i]);
 }));
 run.log.forEach((_,j)=>bind('entry'+j,()=>ledger(j)));bind('history',historyLog);
}
function summary(){
 const n=choices.length,high=Math.max(...run.hits),diff=run.score-high;
 const policies=presets.some(p=>sameCfg(p,q))?presets:[...presets,q];
 show(n===16?'十六潮战报':'前 '+n+' 潮战报',
  `<p class="inset">${caption()}　你查获 ${run.own} 次，合议 ${run.score} 次。${diff===0?'合议与最强个人打平。':'合议比本局最强个人'+(diff>0?'多':'少')+'查获 '+Math.abs(diff)+' 次。'}</p>`+
  table('个人 '+islanders.join(' '),[['查获',...run.hits]])+
  table('同局重算 错票保留 重新均分 查获 对最强个人',policies.map(p=>{
    const s=play(route,book,ordersFor(p,n)).score;
    return [ruleName(p),p.keep+'%',p.share+'%',s,sign(s-high)];
  }),policies.findIndex(p=>sameCfg(p,q)))+
  '<p>最强个人按已揭晓的结果选出。实验室可检验这局的优势在别的货单上有多常见。</p>'+
  actions(btn('history','逐潮复盘'),btn('toLab','去实验室','main'),btn('print','存海报')));
 bind('history',historyLog);bind('toLab',lab);bind('print',poster);
}


function cases(){
 const pair=[example,alternate].map(b=>presets.slice(2).map(p=>play(3,b,ordersFor(p))));
 show('最后一席 · 改一张签会怎样？',
  '<p>回潮礁第 14 潮，只有阿沫坚持查松塔。她的票权只剩 <b>2.5%</b>。另外三人都投暮鸥，合议也跟着他们走。</p>'+
  '<p class="inset">松塔违规。保底返场让阿沫下一潮掌握 <b>92.5%</b> 的票权。错票出局让她一直停在 <b>0%</b>。接下来两潮，谁更值得信任？</p>'+
  table('巡查簿 第15潮 第16潮 错票出局 保底返场',pair.map(([a,b],i)=>[i?'改签局':'示例局',ships[b.past[14]],ships[b.past[15]],a.score+' 次',b.score+' 次']))+
  '<p>两册前十四潮完全相同。只把第 15 潮的签号从 45 改成 95，返场的收益就从多两次变成少一次。你可以在同一局切换两套规则，逐潮对照。</p>'+
  '<p class="note">下方会载入回潮礁固定案例，退出当前挑战，按保底返场跟查到第 13 潮。试试跟查一潮，再打开票权账本。</p>'+
  actions(btn('jump','重看示例局','main'),btn('alt','重看改签局'),btn('odds','四港同局对照')));
 bind('jump',()=>start(3,example,cfg(),13,-1));bind('alt',()=>start(3,alternate,cfg(),13,-1));
 bind('odds',comparePair);
}
function comparePair(){
 show('保底返场与错票出局',
  '<p>每个港口都把相同的十六潮货单交给两种规则。按发生概率加权全部违规顺序，计算保底返场比错票出局查获更多、一样或更少的概率。</p>'+
  table('港口 更多 一样 更少 平均差',paired().map((a,i)=>[
    ports[i],part(a.more),part(a.equal),part(a.less),sign(a.gain)+' 次'
  ]),3)+
  '<p class="inset">回潮礁上，返场平均多查获 0.40 次。缓流岛上，返场吃亏的局比占优的局多，但占优时能多查获好几次，平均下来依然略有收益。</p>'+
  '<p>这里比较两套合议规则。要看合议能否胜过每一位专家，请进入实验室。</p>'+
  actions(btn('story','回到案例'),btn('toLab','回潮礁实验室','main')));
 bind('story',cases);bind('toLab',()=>lab(3));
}
const waters=['松塔前八潮违规概率为 80%，此后降至 20%',
 '松塔前五潮违规概率为 80%，随后逐潮为 75%、65%、55%、45%、35%、25%，末五潮为 20%',
 '松塔每潮违规概率均为 80%','松塔违规概率通常为 80%，仅第 9 至 12 潮降至 20%'];
function port(){
 show('换港口 · 重开十六潮','<p>换港保留全部签号和票权规则，清空本局进度并退出挑战。同一张签在不同港口可能开出不同结果。</p>'+
  modes.map(i=>`<div class="challenge"><div class="spread"><h3>${ports[i]}</h3>${btn('go'+i,'开局',i===route?'main':'')}</div>${waters[i]}。</div>`).join(''));
 for(const i of modes)bind('go'+i,()=>start(i,book,q,0,-1));
}
function lab(z=route){
 const policies=presets.some(p=>sameCfg(p,q))?presets:[...presets,q];
 const x=expected(z,q),best=Math.max(...x.experts);
 show('投票实验室 · '+ports[z],tabs(z,ports)+
  `<p>${waters[z]}。按发生概率加权全部 65,536 种违规顺序。<b>胜出</b>指合议在同一局严格超过四位专家，平手和落后也与本局最高分比。</p>`+
  table('票权规则 平均查获 胜出 平手 落后',policies.map((p,i)=>{
    const a=expected(z,p);
    return [link('adopt'+i,ruleName(p)),fmt(a.avg,3),part(a.beat),part(a.same),part(a.lose)];
  }),policies.findIndex(p=>sameCfg(p,q)))+
  `<p class="note">点规则名会在原港口采用这套规则。上方切换港口只影响实验室。</p>
   <h3>长期跟一位专家，谁查获最多？</h3>`+
  table('固定跟查 '+islanders.join(' '),[['平均查获',...x.experts.map(v=>fmt(v,3))]])+
  `<p class="inset">开局就选${islanders[x.experts.indexOf(best)]}，平均 ${fmt(best,3)} 次。每局结束后再挑本局冠军，平均 ${fmt(x.oracle,3)} 次。当前合议平均 ${fmt(x.avg,3)} 次。</p>
   <p>十六潮中，平均有 ${fmt(x.curve.reduce((s,c)=>s+c.split,0))} 潮出现分歧。意见一致时，怎么分配票权都选同一艘。</p>`+
  actions(btn('gaps','看分差','main'),btn('compare','调参对照'),btn('story','最后一席')));
 wire(lab);policies.forEach((p,i)=>bind('adopt'+i,()=>choose(p)));
 bind('gaps',()=>distribution(z,q));bind('compare',()=>scan('keep',z));bind('story',cases);
}
function distribution(z,p){
 const x=expected(z,p);
 const max=Math.max(...x.dist.map(t=>t.p));
 show('本局分差的分布 · '+ports[z],
  `<p>${ruleName(p)}，${desc(p)}。分差等于合议查获数减去同一局最强个人的查获数。最长的条对应最常见的分差。</p>`+
  x.dist.map(({gap,p})=>`<div class="dist"><span>${sign(gap)} 次</span><i><b class="${gap<0?'bad':gap?'':'tie'}" style="width:${100*p/max}%"></b></i><span>${part(p)}</span></div>`).join('')+
  `<p class="inset">胜出 ${part(x.beat)}　平手 ${part(x.same)}　落后 ${part(x.lose)}</p>`+
  '<p>在错票出局规则下，仍有票权的专家只会在全体有票者都判断错误时漏查。合议在这些潮也一定漏查。因此至少有一位留到最后的专家能追平或超过合议。</p>'+
  actions(btn('toLab','回实验室'),btn('apply','采用这套规则','main')));
 bind('toLab',()=>lab(z));bind('apply',()=>choose(p));
}
function scan(id='keep',z=route){
 const keep=id==='keep',ps=seq(11).map(j=>({...q,[id]:j*10}));
 show('调参对照 · 十六潮平均查获',
  actions(btn('byKeep','比较错票保留',keep?'main':''),btn('byShare','比较重新均分',keep?'':'main'))+
  `<p>固定${keep?'重新均分 '+q.share:'错票保留 '+q.keep}%，逐档比较四港。浅绿是当前设置，点百分比在当前局采用。</p>`+
  table('参数 骤变湾 缓流岛 常风港 回潮礁',ps.map((p,j)=>[link('take'+j,p[id]+'%'),...modes.map(i=>fmt(expected(i,p).avg,4))]),q[id]/10)+
  actions(btn('toLab','回实验室'),btn('toExam','查看挑战')));
 bind('byKeep',()=>scan('keep',z));bind('byShare',()=>scan('share',z));
 ps.forEach((p,j)=>bind('take'+j,()=>choose(p)));
 bind('toLab',()=>lab(z));bind('toExam',exam);
}
function exam(){
 show('议事厅挑战 · '+done.filter(Boolean).length+' / 3',
  '<p>接手后载入指定开局。每档相差十个百分点。前两题调到正确的比例即达成，第三题从第 14 潮接手。</p>'+
  tasks.map((x,i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${x.title}</h3>${btn('task'+i,'接手')}</div><p>${x.text}</p></div>`).join(''));
 bind('task0',()=>start(3,example,presets[2],0,0));
 bind('task1',()=>start(0,example,presets[0],0,1));
 bind('task2',()=>start(3,example,cfg(),13,2));
}
function help(){
 show('玩法 · 这一票听谁的？',
  '<p class="inset">想先看一场翻盘，点「最后一席」载入示例局，再点金色按钮跟查一潮。去票权账本找出持少数意见的人。</p>'+
  '<p>每潮松塔、暮鸥恰有一艘违规。四人先投票，合议查得票权多的一艘。点船亲查，点头像听意见，或按金色按钮跟查。查错也能知道谁违规，全体专家都会更新记忆。</p>'+
  '<h3>一票能有多重？</h3><p>每人从 25% 起步。开签后，投对的票权全留，投错的按「错票保留」打折。把剩下的折算到总计 100%，扣光就沿用原比例。再按「重新均分」抽出一部分，平均分给四人。均分 10% 时，每人至少拿到 2.5%。</p>'+
  '<p>每位专家只看旧档和已开签的结果。个人与合议遇到平票都跟最近一次违规船。港口决定每潮风险，每潮独立抽取 00 至 99，签号小于松塔风险百分数则松塔违规。</p>'+
  '<h3>怎样做对照？</h3><p>改规则从第一潮重算合议，保留你下过的巡查令。点潮次查账。同局重来保留规则和货单。换一局重抽十六张签。实验室按各港概率比较全体货单。若显示「仅本页」，关闭页面前可导出已揭晓的结果。</p>'+
  actions(btn('story','最后一席','main'),btn('choose','选择港口'),btn('toExam','接手挑战')));
 bind('story',cases);bind('choose',port);bind('toExam',exam);
}

function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function exportJSON(){
 const data={version:1,ports,ships,prior,risks,islanders,guideNames,route,q,choices,
  shownSlips:book.slice(0,choices.length),run,
  compare:presets.map((p,i)=>({rule:rules[i],...p,score:play(route,book,ordersFor(p,choices.length)).score})),
  expected:modes.map(z=>expected(z,q)),paired:paired(),
  note:'松塔为 0，暮鸥为 1。risks 为松塔违规概率百分数。shownSlips 只含已揭晓签号。w 为投票前权重，raw 为扣减后权重，next 为下一潮权重或建议。compare 是已结算潮次的对照。expected 按港口给出当前规则的十六潮分布，oracle 是逐局最强个人的平均成绩，dist.gap 是合议减去最强个人的查获数。paired 按港口对照保底返场和错票出局，gain 是平均多查获次数。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'council.json');
}
function poster(){
 const bay=surface(680,155),n=choices.length;
 drawHall(bay,0,row,run.log.at(-1));
 const card=surface(1080,1100);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1100,ink);rect(18,18,1044,1064,gold);rect(22,22,1036,1056,'#fff1d1');
 text(55,91,'双湾议事厅',55);text(1021,86,caption(),34,oak,'right');
 ctx.drawImage(bay,44,119,992,226);
 text(55,406,'已过 '+n+' 潮　我查获 '+run.own+' 次',34);
 text(1024,405,ruleName(q)+' · 合议 '+run.score+' 次',32,oak,'right');
 text(55,459,desc(q),28,pine);
 const xs=[68,310,540,760,936];
 function cells(y,cols,c){cols.forEach((v,i)=>text(xs[i],y,v,28,c,i?'center':'left'))}
 rect(47,490,986,59,ink);
 cells(530,['专家','记忆',run.next?'本潮投船':'末潮投船','投票时权重','查获'],linen);
 modes.forEach(i=>{
   const y=602+i*62;
   cells(y,[islanders[i],chairs[i],ships[row.v[i]],pct(row.w[i]),run.hits[i]],ink);
   rect(51,y+13,975,2,'#dcab76');
 });
 text(58,866,'巡查记录',34);
 text(1018,865,'青色为查获，红色为漏查',25,oak,'right');
 for(let i=0;i<2;i++){
   const y=892+i*58;text(60,y+33,i?'合议':'我',27);
   days.forEach(j=>{
     const a=run.log[j],x=153+j*55;
     rect(x,y,48,46,!a?'#eedbb3':(i?a.side:a.chosen)===a.y?pine:oak);
     text(x+24,y+32,j+1,23,a?linen:oak,'center');
   });
 }
 text(58,1047,'双湾巡查簿　·　第三十五轮',25,oak);
 text(1022,1047,'本局个人最高 '+Math.max(...run.hits)+' 次',25,pine,'right');
 card.toBlob(b=>download(b,'council.png'));
}
init();
for(const [id,fn] of Object.entries({close:hide,help,route:port,case:cases,exam,lab,scan,chart,log:historyLog,ledger,json:exportJSON,poster}))bind(id,fn);
update();motion();document.body.dataset.ready='yes';
