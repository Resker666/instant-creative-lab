const $=id=>document.getElementById(id),bind=(id,fn)=>$(id).onclick=fn;
const btn=(id,label,style='')=>`<button id="${id}" class="${style}">${label}</button>`;
const link=(id,label)=>btn(id,label,'link');
const actions=(...buttons)=>`<div class="actions">${buttons.join('')}</div>`;
const fmt=(x,n=2)=>String(Number(x.toFixed(n))),pct=x=>fmt(x*100)+'%';
const rate=c=>ratio(c)===null?'未查':pct(ratio(c));
const titleRule=r=>r.first?(r.random?'先查空白＋'+r.random+'%':'先查空白'):r.random?(r.random===100?'全随机':'随机 '+r.random+'%'):'只看历史';
const table=(head,rows,mark=-1)=>'<table><thead><tr>'+head.split(' ').map(x=>`<th>${x}</th>`).join('')+'</tr></thead><tbody>'+
 rows.map((row,i)=>`<tr class="${i===mark?'mark':''}">${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
function show(title,body){
 $('title').textContent=title;$('sheet').innerHTML=body;
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
}
function hide(){$('modal').close()}
const key='foglight-patrol-v1',sampleBook=b=>JSON.stringify(b)===JSON.stringify(example);
let route=0,r=rule(),book=example,orders=[],quest=-1,done=[false,false,false];
let run,nextPick,report,lastFrame=0;
try{
 const v=JSON.parse(localStorage.getItem(key));
 if(v&&valid(v.route,0,3)&&validRule(v.r)&&validBook(v.book)&&valid(v.quest,-1,2)&&
    Array.isArray(v.done)&&v.done.length===3&&v.done.every(x=>typeof x==='boolean')&&
    (v.quest<0||tasks[v.quest].route===v.route&&sampleBook(v.book))){
   play(v.route,v.book,v.orders);
   ({route,r,book,orders,quest,done}=v);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({route,r,book,orders,quest,done}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function changeRule(q){r=q;refresh()}
function reset(z=route,b=book,q=r,goal=quest){
 hide();route=z;book=b;r=q;quest=goal;orders=[];refresh();
}
function inspect(manual=-1){
 if(orders.length>=horizon)return;
 orders.push({...r,manual});refresh();
}
function finish(){
 if(report){results();return}
 while(orders.length<horizon)orders.push({...r,manual:-1});
 refresh();
}
function applyRule(q){
 hide();r=q;refresh();
}
const match=matchMedia('(max-width:600px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
function paint(t){
 const sea=$('sea'),w=match.matches?360:640;
 if(sea.width!==w){sea.width=w;sea.height=match.matches?148:154}
 harbor(sea,nextPick?.i??-1,t);
}
function frame(t){
 if(reduce.matches)return;
 if(t-lastFrame>72&&!document.hidden&&!$('modal').open){lastFrame=t;paint(t/1000)}
 requestAnimationFrame(frame);
}
function motion(){if(reduce.matches)paint(0);else requestAnimationFrame(frame)}
match.onchange=()=>paint(lastFrame/1000);
reduce.onchange=motion;
function makeLogo(){
 useCanvas($('logo'));oval(22,22,21,21,ink);oval(22,22,19,19,gold);oval(22,22,17,17,'#13595c');
 oval(22,22,12,12,'#64b5a3');oval(22,22,11,11,'#13595c');rect(6,22,33,1,'#72c9ae');rect(22,6,1,33,'#72c9ae');
 poly([[22,22],[23,6],[35,12]],'#51b4a4');line(22,22,34,12,ivory,2);dot(11,24,gold,4);dot(25,12,ivory,3);dot(26,29,gold,3);
}
function mount(){
 makeLogo();
 $('ships').innerHTML=fleet.map(i=>btn('boat'+i,'')).join('');
 $('areas').innerHTML=fleet.map(i=>btn('area'+i,'')).join('');
 for(const i of fleet){
   for(const key of ['area','boat'])bind(key+i,()=>inspect(i));
   $('boat'+i).style.setProperty('--color',['#e59542','#3fdccc','#ba91f6'][i]);
 }
 $('chance').oninput=()=>changeRule(rule(+$('chance').value,r.first));
 bind('less',()=>changeRule(rule(r.random-5,r.first)));
 bind('more',()=>changeRule(rule(r.random+5,r.first)));
 bind('first',()=>changeRule(rule(r.random,!r.first)));
 bind('next',()=>report?results():inspect());
 bind('fast',()=>report?lab():finish());
 bind('restart',()=>reset());
 bind('fresh',()=>reset(route,randomBook(),r,-1));
 bind('undo',()=>{orders.pop();refresh()});
}
function refresh(){
 run=play(route,book,orders);
 const t=orders.length,prev=run.log.at(-1);
 report=t===horizon?reveal(route,book,run.log):null;
 nextPick=report?null:choose(run.counts,r,book[t][3],book[t][4]);
 $('route').textContent=routes[route]+' ▾';
 $('clock').textContent=report?'十八潮结束':`第 ${t+1} / 18 潮`;
 $('score').textContent=`查获 ${run.found} 次`;
 for(const i of fleet){
   const [s,n]=run.counts[i],name=names[i],active=nextPick?.i===i;
   const sub=n?`${n} 查 · ${s} 获 <span>${rate([s,n])}</span>`:'暂无记录　？';
   $('boat'+i).innerHTML=`<b>${name}</b><small>${sub}</small>`;
   $('boat'+i).classList.toggle('hot',active);
   for(const id of ['boat','area']){
     $(id+i).disabled=!!report;
     $(id+i).setAttribute('aria-label',(active?'建议查':'查')+name+'，'+sub.replace(/<[^>]+>/g,''));
   }
 }
 $('news').innerHTML=report?`全港违规 <b>${report.total}</b> 次，漏过 <b>${report.total-run.found}</b> 次。雾已散，浅橙色为漏查。`:
  prev?`第 ${t} 潮 · ${orders[t-1].manual===-1?prev.suggestion.why:'亲自选船'}　<b>${names[prev.i]}${prev.label?'违规':'通过'}</b>`:
  '每潮只能查一艘。<b>点船亲查</b>，或跟着灯光查。查获率含旧档。';
 $('detail').textContent=report?'全港账本':'巡查簿';
 $('first').setAttribute('aria-pressed',r.first);
 $('first').textContent='空白优先 · '+(r.first?'开':'关');
 $('chance').value=r.random;$('chanceVal').textContent=r.random+'%';
 $('less').disabled=r.random===0;$('more').disabled=r.random===100;
 $('undo').disabled=!t;
 $('decision').textContent=report?'调整巡查令后，点「同局重来」再试一次。':
   nextPick.why==='空白优先'?'暮鸥还没有记录，本潮先查它。':
   nextPick.why==='随机抽查'?`随机签 ${book[t][3]} 小于 ${r.random}，抽到${names[nextPick.i]}。`:
   `${names[nextPick.i]}的历史查获率最高，建议查它。`;
 $('next').textContent=report?'看揭晓':`查${names[nextPick.i]} ›`;
 $('fast').textContent=report?'看对照':'自动查完';
 $('coverage').textContent=`本局查过 ${run.coverage}/3 艘`;
 $('legend').textContent=report?'● 查获　✓ 通过　! 漏查　· 无违规':'● 查获　✓ 通过　? 未查';
 let grid='<span></span>'+days.map(j=>`<small class="${j===t?'mark':''}">${j+1}</small>`).join('');
 for(const i of fleet){
   grid+=`<b>${names[i]}</b>`;
   for(const j of days){
     const rec=run.log[j];
     const [cls,s,label]=rec?.i===i?(rec.label?['hit','●','查获']:['pass','✓','通过']):
       report?(report.truth[j][i]?['lost','!','漏查']:['','·','无违规']):rec?['dim','?','未查']:['','','待查'];
     grid+=`<i class="${cls}" title="第 ${j+1} 潮 · ${names[i]}${label}">${s}</i>`;
   }
 }
 $('timeline').innerHTML=grid;
 $('goal').hidden=quest<0;
 if(quest>=0){
   const task=tasks[quest],ok=meets(quest,route,r,run,sampleBook(book));
   if(ok)done[quest]=true;
   const e=task.avg?expected(route,r):null;
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'达标':'挑战'} · ${task.name}</b>　${task.text} ${e?'当前平均 '+fmt(e.found,3)+' 次，三船覆盖 '+pct(e.covered)+'。':''} ${link('leave','退出挑战')}`;
   bind('leave',()=>{quest=-1;refresh()});
 }
 paint(lastFrame/1000);save();
}

function guide(){
 show('玩法 · 一潮只查一船',`<p class="inset">刚上任可以先点「自动查完」。看清雾里藏了什么，再点「同局重来」，把随机抽查调到 30%，试一次相同的十八潮。</p>
 <p>每潮三艘船各带一份新货单。点船亲查，或按灯光建议检查一艘。查验完全准确。只有选中的结果会写进巡查簿。问号表示这潮没查过，终局才公开全部 54 份货单。</p>
 <h3>谁会被灯照到？</h3>
 <p>松塔旧档 4 查 2 获，银鳍 2 查 0 获，暮鸥从未检查。通常选累计查获率最高的船。无记录的船暂按零排序，遇到相同分数依船位从左到右选。旧档参与排序，本局计分只算新查获。</p>
 <p>开启「空白优先」，只要暮鸥还没记录，就先查它。否则按设定概率抽签，等可能地选三艘中的一艘，可能抽到本来就会查的船。剩余机会按历史排序。</p>
 <h3>如何对照</h3>
 <p>改巡查令只影响后续。撤回可以改选上一潮，两次检查沿用相同货单。「同局重来」保留策略和签册。「换一局」重新抽取所有货单及选船签，退出挑战。点航线名可恢复示例。</p>
 <p>「实验室」提供制度的平均成绩和风险设定。「策略对照」在终局还会列出本局各策略的成绩。挑战前两关用期望值，最后一关靠实际出航。</p>`+
 actions(btn('try','示例 · 只看历史'),btn('test','示例 · 随机 30%','main')));
 bind('try',()=>reset(0,example,rule(),-1));bind('test',()=>reset(0,example,rule(30),-1));
}
function chooseRoute(){
 show('选择航线 · '+(sampleBook(book)?'示例局':'随机局'),
 '<p>不同港口的旧档相同，雾里的货单可能不同。切换航线会保留签册和巡查令，从第 1 潮重新开始并退出挑战。</p>'+
 actions(...routes.map((x,j)=>btn('port'+j,x,j===route?'main':'')))+
 '<p class="note">示例局使用一册预先选好的签号，便于比较。同一个签号到不同港口，遇上不同的违规概率，结果也会不同。</p>'+
 actions(btn('sample','恢复月牙湾示例'),btn('surprise','本港换一局')));
 routes.forEach((_,j)=>bind('port'+j,()=>reset(j,book,r,-1)));
 bind('sample',()=>reset(0,example,rule(),-1));bind('surprise',()=>reset(route,randomBook(),r,-1));
}
function detail(){
 const history=run.log.map((x,j)=>[link('turn'+j,'第 '+x.tide+' 潮'),
   orders[j].manual<0?x.suggestion.why:'亲自选船',names[x.i],x.label?'查获':'通过',x.found]);
 show('巡查簿 · '+routes[route]+(sampleBook(book)?' · 示例局':' · 随机局'),
 '<p>查获率用累计查获次数除以受查次数。「本局」不含旧档。没查过的船还没有可计算的比率。</p>'+
 table('船 旧档查获/查 本局查获/查 累计查获率',run.counts.map(([s,n],i)=>[names[i],opening[i][1]?opening[i].join('/'):'空白',run.visits[i]?(s-opening[i][0])+'/'+run.visits[i]:'未查',rate([s,n])]))+
 (history.length?'<h3>点潮次还原选船依据</h3>'+table('潮次 依据 查谁 结果 累计',history):'<p class="inset">本局还没查验。先选一艘船吧。</p>')+
 (report?actions(btn('toTruth','查看全港账本','main')):''));
 run.log.forEach((_,j)=>bind('turn'+j,()=>turn(j)));
 if(report)bind('toTruth',results);
}
const two=x=>String(x).padStart(2,'0');
function turn(j){
 const x=run.log[j],q=orders[j],b=book[j],a=x.suggestion;
 show('第 '+x.tide+' 潮 · 当时可见的记录',
  table('开查前 查获/受查 查获率',x.before.map((c,i)=>[names[i],c[1]?c.join('/'):'空白',rate(c)]),a.i)+
  `<p>随机抽查 ${q.random}%，空白优先${q.first?'开启':'关闭'}。历史排序第一是${names[a.top]}。${a.why==='空白优先'?'空白优先，这一潮不用签。':('抽签号 '+two(b[3])+(a.why==='随机抽查'?' 小于门槛，船签抽中'+names[b[4]]+'。':' 不低于门槛，采用历史排序。'))}</p>
  <p class="inset">建议查${names[a.i]}。${q.manual>=0?'亲自选了':'跟随建议查了'}${names[x.i]}，结果${x.label?'违规':'通过'}。它的累计查获率变为 ${rate(x.after[x.i])}。</p>`+
  actions(btn('earlier','前一潮'),btn('back','回巡查簿'),btn('later','后一潮')));
 $('earlier').disabled=!j;$('later').disabled=j===run.log.length-1;
 bind('earlier',()=>turn(j-1));bind('later',()=>turn(j+1));bind('back',detail);
}
function results(){
 const {total,violations,caught,missed}=report;
 show('雾散了 · 全港账本',
 `<p class="inset">十八潮中查到 <b>${run.found} / ${total}</b> 次违规。${total?'抓住了 '+pct(run.found/total)+' 的违规。':'全港没有违规，查获占比无定义。'}</p>`+
 table('船 本局受查 查获 漏查 实际违规',fleet.map(i=>[names[i],run.visits[i],caught[i],missed[i],violations[i]]).concat([['全港',18,run.found,total-run.found,total]]),3)+
 `<p>抽中的 18 份货单里有 <b>${pct(run.found/18)}</b> 违规。全港 54 份货单中有 <b>${pct(total/54)}</b> 违规。检查对象会随历史改变，样本里的比例可能偏高，也可能偏低。</p>
 <p class="note">主画面橙色叹号代表漏查，灰点代表未查且无违规。巡查簿只记当时看到的结果。</p>`+
 actions(btn('log','查当时的记录'),btn('world','看风险设定'),btn('versus','同局对照','main')));
 bind('log',detail);bind('world',world);bind('versus',lab);
}
function world(){
 show('雾后的货单 · 风险设定',
 '<p>下表是每艘船每潮独立违规的概率，依次列出松塔、银鳍、暮鸥。对照两条航线时，两边沿用同一册签。</p>'+
 table('港口 第1至9潮 第10至18潮',routes.map((name,z)=>[link('go'+z,name),...[0,9].map(t=>risk(z,t).map(x=>x+'%').join(' · '))]),route)+
 '<p class="inset">月牙湾与旧栈桥只交换了银鳍和暮鸥的风险。只看历史时，松塔累计至少有两次查获，始终排在前面。两地巡查簿可以完全一样，真正频繁违规的船却不同。</p>'+
 '<p>每潮三张货签、一个抽签号取 00 至 99，另抽一个三选一船签。货签严格小于对应风险就违规。巡查建议只能读到记录和选船签，查验后才收到选中船的结果。</p>'+
 '<p class="note">点港名用当前策略从头查完该港，退出挑战。以下对照会展示两港实绩，查完本局即可使用。</p>'+
 actions(btn('twins','比两本巡查簿','main'),btn('back','回实验室')));
 routes.forEach((_,z)=>bind('go'+z,()=>{reset(z,book,r,-1);finish()}));
 $('twins').disabled=!report;bind('twins',twins);bind('back',lab);
}
function twins(){
 const rows=[];
 for(const q of [rule(),rule(30),rule(0,true)]){
   for(const z of [0,1]){
     const x=play(z,book,autoOrders(q)),view=reveal(z,book,x.log);
     rows.push([titleRule(q),routes[z],x.visits.join(' / '),x.found,view.missed.join(' / ')]);
   }
 }
 show('同一册签 · 两个港口',table('巡查令 港口 受查次数 查获 漏查次数',rows)+
 '<p>次数按松塔、银鳍、暮鸥排列。两港共用同一册签，松塔的违规概率也相同，只看历史时每潮查到的结果完全一致。</p>'+
 '<p class="inset">试着只读前两行的受查次数和查获。单凭松塔的记录，能判断两艘没查过的船里哪艘风险更高吗？</p>'+
 actions(btn('back','看风险设定'),btn('again','回实验室')));
 bind('back',world);bind('again',lab);
}
function exam(){
 show('巡查委托 · '+done.filter(Boolean).length+' / 3',
 '<p>接手会恢复指定航线的示例签册，巡查令从只看历史开始。前两关按当前规则从头执行的平均值判定，调节即可。第三关需要完成一局。</p>'+
 tasks.map((x,i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${x.name}</h3>${btn('task'+i,'接手')}</div><p>${x.text}</p></div>`).join(''));
 tasks.forEach((x,i)=>bind('task'+i,()=>reset(x.route,example,rule(),i)));
}

function compare(){
 return [r,rule(),rule(30),rule(0,true),rule(100)].map(q=>{
   const avg=expected(route,q);
   if(!report)return {q,avg};
   const x=play(route,book,autoOrders(q));
   return {q,avg,found:x.found,visits:x.visits};
 });
}
function lab(){
 const rows=compare();
 show('策略实验室 · '+routes[route],
  `<p>每行都从第 1 潮起按同一规则自动查完。${report?'「同局」用你这册签。你实际查到 '+run.found+' 次，可能包含亲查或中途改令。':'查完十八潮后会显示同局成绩。'}「覆盖」是本局三艘都查过的概率。</p>`+
  table('巡查令 同局 前3潮均值 18潮均值 覆盖',rows.map(({q,avg,found},i)=>[
    i?link('use'+i,titleRule(q)):'当前设置',found??'—',fmt(avg.curve[2].found,3),fmt(avg.found),pct(avg.covered)
  ]),0)+
  `<p class="note">当前为${titleRule(r)}。点行名采用新设置，只影响后续检查。平均值按所有货单和选船结果的概率计算，不使用本局未来的货单。</p>
  <h3>每艘船分到几次检查？</h3>`+
  table('当前设置 平均受查 平均查获 一次都没查',fleet.map(i=>{
    const x=rows[0].avg;
    return [names[i],fmt(x.visits[i]),fmt(x.hits[i]),pct(x.unseen[i])];
  }))+
  '<p class="note">旧档不计入本局次数。不同船都可能没被查到，最后一列无需加总到 100%。</p>'+
  actions(btn('scan','21 档随机比例','main'),btn('curve','逐潮比较'),btn('risk','看风险设定'))+
  actions(btn('rerun','按当前设置从头查完本局')));
 rows.forEach(({q},i)=>{if(i)bind('use'+i,()=>applyRule(q))});
 bind('scan',()=>scan(r.first));bind('curve',curve);bind('risk',world);
 bind('rerun',()=>{reset();finish()});
}
function scan(first){
 const rows=sweep(route,first);
 const best=rows.reduce((a,b)=>a.stats.found>=b.stats.found?a:b);
 show('随机抽查比例 · '+routes[route],
  `<p>空白优先${first?'开启':'关闭'}时，按 5 个百分点一档比较，十八潮平均查获最多的一档为 <b>${best.r.random}%</b>，平均 <b>${fmt(best.stats.found,4)}</b> 次。点比例采用该行。</p>`+
  actions(btn('flip',first?'改看关闭空白优先':'改看开启空白优先'),btn('back','回实验室'))+
  table('随机 前3潮均值 18潮均值 三船覆盖',rows.map(({r:q,stats:x},j)=>[link('take'+j,q.random+'%'),fmt(x.curve[2].found,3),fmt(x.found,4),pct(x.covered)]),best.r.random/5)+
  '<p class="note">随机抽查时三船各占三分之一，包括原本排名第一的船。开启空白优先时，第一潮必查暮鸥。</p>');
 bind('flip',()=>scan(!first));bind('back',lab);
 rows.forEach(({r:q},j)=>bind('take'+j,()=>applyRule(q)));
}
function curve(){
 const q=r.random||r.first?r:rule(30);
 const a=expected(route,rule()),b=expected(route,q),gaps=days.map(j=>b.curve[j].found-a.curve[j].found);
 const signed=x=>(x>1e-8?'+':'')+fmt(x,4);
 const first=gaps.findIndex(x=>x>1e-8);
 show('逐潮平均 · '+routes[route],
  `<p>${titleRule(q)}与只看历史相比，${first<0?'十八潮内累计查获始终没有领先。':'第 '+(first+1)+' 潮首次领先。'}最后累计相差 <b>${signed(gaps[17])}</b> 次。</p>
  <canvas id="plot" width="960" height="245" aria-label="累计查获差值。横轴为潮次，下表为相同数据"></canvas>
  <p class="note">绿柱表示累计多查获，橙柱表示少查获。数值为截至该潮的平均累计查获和差值。</p>`+
  table('潮 只看历史 所选策略 累计差',days.map(j=>[j+1,fmt(a.curve[j].found,4),fmt(b.curve[j].found,4),signed(gaps[j])]),first)+
  actions(btn('back','回实验室')));
 const chart=$('plot');useCanvas(chart);
 rect(0,0,960,245,'#182f49');
 const hi=Math.max(...gaps,0),lo=Math.min(...gaps,0),scale=172/(hi-lo||1),zero=22+scale*hi;
 rect(26,zero,910,2,'#ffe8b3');
 ctx.font='bold 21px system-ui';ctx.textAlign='center';
 days.forEach(j=>{
   const h=gaps[j]*scale,x=55+j*50;
   if(Math.abs(h)>1e-8)rect(x-15,h>0?zero-Math.max(2,h):zero,30,Math.max(2,Math.abs(h)),h>0?glow:'#ff956d');
   ctx.fillStyle=ivory;ctx.fillText(j+1,x,228);
 });
 bind('back',lab);
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportJSON(){
 const data={version:1,route,port:routes[route],names,opening,r,orders,run,
  sample:sampleBook(book),report,comparison:compare(),
  note:'船号 0 至 2。opening 和 counts 为查获数、受查数。manual 为 -1 表示按建议查。random 为百分数，平均统计中的概率为 0 至 1。终局才含完整签册 book，各行依次为三船货签、随机抽查签、船签。'};
 if(report)Object.assign(data,{book,risk:days.map(t=>risk(route,t))});
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'foglight.json');
}
function poster(){
 const bay=surface(640,154);harbor(bay,nextPick?.i??-1,0);
 const card=surface(1080,1100);useCanvas(card);
 function text(x,y,s,size,c=ink,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(s,x,y);
 }
 rect(0,0,1080,1100,ink);rect(18,18,1044,1064,gold);rect(22,22,1036,1056,'#fff2cc');
 text(55,91,'雾灯巡查队',54);text(1021,86,routes[route]+'　·　'+(sampleBook(book)?'示例局':'随机局'),33,'#884332','right');
 ctx.drawImage(bay,44,120,992,239);
 text(56,416,`已查 ${orders.length} 潮　查获 ${run.found} 次`,33);
 text(1012,414,`查过 ${run.coverage} / 3 艘`,28,'#096465','right');
 for(const i of fleet){
   const y=447+i*53;
   text(57,y+31,names[i],27);
   for(const j of days){
     const x=159+j*48,a=run.log[j],seen=a?.i===i;
     const [symbol,color]=seen?(a.label?['●','#a33633']:['✓','#0b7466']):report?(report.truth[j][i]?['!','#e5874f']:['·','#bda380']):a?['?','#9c866b']:['','#d5bf90'];
     rect(x,y,42,44,color);text(x+21,y+32,symbol,28,ivory,'center');
   }
 }
 text(58,645,report?`● 查获　✓ 通过　! 漏查　· 无违规　　 全港 ${report.total} 次违规`:'● 查获　✓ 通过　? 未查　　结束后揭开未查货单',25);
 rect(48,682,984,56,ink);
 const row=(y,numbers,c)=>numbers.forEach((s,i)=>text([67,525,746,924][i],y,s,25,c,i?'center':'left'));
 row(719,['固定巡查令','本局查获','平均查获','三船覆盖'],ivory);
 compare().slice(1).forEach(({q,avg,found},i)=>{
   rect(48,740+i*57,984,55,i%2?'#bce6d2':'#ffdda5');
   row(777+i*57,[titleRule(q),found??'—',fmt(avg.found),pct(avg.covered)],ink);
 });
 text(56,1010,'固定策略从第一潮算起。三船覆盖指十八潮里三艘都查过的概率。',24);
 text(56,1052,'INSTANT CREATIVE LAB      /      33     ·     双湾港',22,'#803947');
 card.toBlob(blob=>download(blob,'foglight.png'));
}
mount();
for(const [name,fn] of Object.entries({close:hide,help:guide,route:chooseRoute,detail:()=>report?results():detail(),
  exam,compare:lab,lab,export:exportJSON,poster}))bind(name,fn);
refresh();motion();document.body.dataset.ready='yes';
