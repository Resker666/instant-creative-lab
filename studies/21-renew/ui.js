const $=id=>document.getElementById(id);
const key='tide-renew-v1',blank=c=>({c,plan:[],aid:0});
const label=c=>c.seed?c.seed+' 号名册':'自定名册';
const signed=x=>x>0?'+'+x:String(x);
const names=mask=>members(mask).map(i=>keepers[i]).join('、')||'无';
const button=(id,s,cls='')=>`<button id="${id}" class="${cls}">${s}</button>`;
const link=(id,s)=>button(id,s,'link');
const primary=(id,s)=>button(id,s,'primary');
const tag=s=>`<span class="tag">${s}</span>`;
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
function restore(){
 try{
   const {c,plan,aid}=JSON.parse(localStorage.getItem(key));
   const h=replay(c,plan);
   if(c.seed){
     const base=roster(c.seed,c.budget);
     if(String(c.risk)!==String(base.risk)||String(c.cap)!==String(base.cap))throw Error();
   }
   if(!maskOK(aid)||h.some(d=>!d.n)&&h.length!==seasons)throw Error();
   if(h.length<seasons)replay(c,[...plan,aid]);
   else if(aid)throw Error();
   return {c,plan,aid};
 }catch{return blank(roster())}
}
let game=restore(),log,d,done,lastTick=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const portraits=ids.map(i=>crewFace(i,true).toDataURL());
useCanvas($('seal'));placeAt(25,26,()=>{ctx.scale(.43,.43);lantern(0,true,0)});
function frame(t){paint($('art'),d.active,t)}
function tick(ms){
 if(!reduced.matches&&ms-lastTick>85){frame(ms/1000);lastTick=ms}
 requestAnimationFrame(tick);
}
function card(i){
 const present=has(d.active,i),added=has(d.aid,i),gap=d.gaps[i],old=has(d.previous,i);
 const status=present?(old?'续保':'回归'):(old?'退保':'未保');
 const intent=done?(added?'用券投保':status):added?`撤回 ${gap} 枚`:gap?`补 ${gap} 枚${gap>d.left?' · 不足':''}`:`${status}<span class="long"> · 亮灯</span> ✓`;
 const cls=added?'use':present?'yes':done||gap>d.left?'no':'request';
 return `<div class="isle ${present?'':'off'}">
   <button class="person" id="person${i}"><img src="${portraits[i]}" alt=""><span><b>${keepers[i]}<span class="island"> · ${islands[i]}</span></b><small>最多 ${game.c.cap[i]} 枚</small></span><i>›</i></button>
   <button id="give${i}" class="offer ${cls}" ${!done&&gap?'aria-pressed="'+added+'"':''} ${!done&&!added&&gap>d.left?'disabled':''}>${intent}</button>
 </div>`;
}
function trend(days){
 return '<div id="trend">'+range(seasons).map(i=>{
   const x=days[i],active=x?.t===d.t;
   const title=x?(x.previous?x.flat+' 枚':'停办'):'—';
   return `<button id="at${i}" class="${active?'current':''}" ${x?'':'disabled'}><small>第${i+1}季</small>
    <b>${x?.previous?x.flat:title}</b><small class="${x?.n?'lit':''}">${x?x.n+' 家':'待定'}</small></button>`;
 }).join('')+'</div>';
}
function tip(){
 if(d.aid){
   const base=issue(game.c,d.previous,d.left+d.spent);
   if(d.t===seasons)return `${names(d.aid)}收到 ${d.spent} 枚券，本季多保 ${count(d.aid)} 家。签单后结算。`;
   return `${names(d.aid)}收到 ${d.spent} 枚券。${base.next?'不补时下季收 '+base.next+' 枚。':'不补就会停办。'}现在下季收 <b>${d.next} 枚</b>。`;
 }
 if(!d.active)return '无人愿付这个价。现在签单，互保社就会停办。'+(d.gaps.some(g=>g<=d.left)?'可以给一家补足差额。':'手里的券不够。');
 const can=members(d.eligible).filter(i=>d.gaps[i]<=d.left);
 if(can.length){
   const i=can[0];
   return `${keepers[i]}差 ${d.gaps[i]} 枚。点「补 ${d.gaps[i]} 枚」看看${d.t<seasons?'下季报价怎么变':'能多保几家'}，再决定要不要签。`;
 }
 if(!d.eligible)return '四家都愿意投保，不必用券。每亮一盏灯，这一季就多保一家。';
 return `${names(d.eligible)}不愿付这个价，手里的券也不够补足差额。`;
}
function render(){
 const {c,plan,aid}=game;
 log=replay(c,plan);done=log.length===seasons;
 const a=totals(log);
 d=done?log[(a.closed||seasons)-1]:replay(c,[...plan,aid]).at(-1);
 try{
   localStorage.setItem(key,JSON.stringify(game));$('save').textContent='已自动保存';
 }catch{$('save').textContent='仅本页保留'}
 $('settings').textContent=label(c)+' · 更换';
 $('undo').disabled=!plan.length&&!aid;
 $('undo').textContent=aid?'撤回试算':'撤回一季';
 $('poster').disabled=!plan.length;
 $('clock').innerHTML=`<strong>第 ${d.t} / 6 季${done?' · 已结算':''}</strong>${button('price',`本季保费　<b>${d.flat}</b> 枚　›`)}`;
 $('price').onclick=()=>detail(d);
 $('isles').innerHTML=ids.map(card).join('');
 ids.forEach(i=>{
   $('person'+i).onclick=()=>person(d,i);
   $('give'+i).onclick=()=>{
     if(done||!d.gaps[i])return person(d,i);
     game.aid^=1<<i;render();
     $('give'+i).focus({preventScroll:true});
   };
 });
 const days=done?log:log.concat(d);
 const due=d.next?d.next+' 枚':'停办';
 $('panel').innerHTML=`<div class="spread"><h2>${done?'六季账簿':'每家保费 · 投保家数'}</h2>${link('explain','怎么算的？')}</div>
   ${trend(days)}<p class="hint">${done?'点任意一季查看当时的报价与去留。':`绿色为本季试算，亮灯代表投保。${d.t<seasons?`下季${d.next?'每家收 '+due:'停办'}。`:'本季结束后结算。'}`}</p>`;
 days.forEach((x,i)=>$('at'+i).onclick=()=>detail(x));
 $('explain').onclick=()=>detail(d);
 if(done){
   const title=a.closed?`第 ${a.closed} 季停办`:a.final===4?'四灯齐明':`季末还有 ${a.final} 盏灯`;
   $('desk').innerHTML=`<div class="spread"><h2>${title}</h2>${tag('累计 '+a.cover+' / 24 家次')}</div>
   <p>消耗 ${a.spent} 枚券，六季预计结余 <b>${signed(a.margin)}</b> 枚。${a.closed?'灯笼停在无人投保的那一季。':'每家每保一季算一家次。'}</p>
   <div class="actions">${primary('results','同岛对照')}${button('best','看最优用券')}</div>`;
   $('results').onclick=compare;$('best').onclick=()=>strategy(false);
 }else{
   $('desk').innerHTML=`<div class="spread"><h2>本季 ${d.n} 家投保</h2>${tag('保费券剩 '+d.left+' 枚')}</div>
    <p>${tip()}</p>
    <div class="actions">${primary('sign',d.n?'签下本季  ›':'确认停办')}${d.t<seasons?button('fast','余季不用券'):''}</div>`;
   $('sign').onclick=()=>sign(false);
   if($('fast'))$('fast').onclick=()=>sign(true);
 }
 frame(reduced.matches?1:lastTick/1000);document.body.dataset.ready='yes';
}
function sign(fast){
 game.plan.push(game.aid);game.aid=0;
 if(fast||!d.n)game.plan.push(...none(seasons-game.plan.length));
 render();
}
function reset(c){game=blank(c);hide();render()}
function undo(){
 if(game.aid)game.aid=0;
 else{
   game.plan.length=totals(log).closed||log.length;
   game.plan.pop();
 }
 render();
}
function quoteText(c,mask){
 if(!mask)return '上季无人投保，互保社已停办。';
 return `（${members(mask).map(i=>c.risk[i]).join(' ＋ ')}）÷ ${count(mask)}，向上取整后加 ${admin} ＝ <b>${price(c,mask)} 枚</b>`;
}
function detail(x){
 const c=game.c;
 if(!x.previous){
   show(`第 ${x.t} 季 · 已停办`,`<p>互保社已停止报价。${link('last','查看最后一次报价')}</p>`);
   $('last').onclick=()=>detail(d);return;
 }
 show(`第 ${x.t} 季 · ${x.t>log.length?'签单前试算':'续保记录'}`,`<h3>为什么每家收 ${x.flat} 枚？</h3>
 <p>${x.t===1?'起初四家都在会内':'上季投保者为'+names(x.previous)}。取他们的平均预期赔款，再加每家 2 枚开销。</p>
 <p class="inset">${quoteText(c,x.previous)}</p>
 ${table('掌柜 预期赔款 上限 补券 自付 去留',ids.map(i=>[link('ask'+i,keepers[i]),c.risk[i],c.cap[i],has(x.aid,i)?x.gaps[i]:0,has(x.active,i)?x.flat-(has(x.aid,i)?x.gaps[i]:0):'—',has(x.active,i)?(has(x.previous,i)?'续保':'回归'):(has(x.previous,i)?'退保':'未保')]))}
 <p>保费收入 ${x.revenue} 枚，其中掌柜付 ${x.own}，券抵 ${x.spent}。减预计赔款 ${x.expected} 和开销 ${admin*x.n}，预计结余 <b>${signed(x.margin)}</b> 枚。</p>
 <h3>${x.t===seasons?'若再续一季':'下季报价'}</h3><p>${x.n?quoteText(c,x.active):'无人投保，互保社停办。'}</p>
 <div class="actions">${button('ledger','查账簿')}${x.t<=log.length?button('rewind','回到这季重选'):''}</div>`);
 ids.forEach(i=>$('ask'+i).onclick=()=>person(x,i));
 $('ledger').onclick=journal;
 if($('rewind'))$('rewind').onclick=()=>{
   game.plan=game.plan.slice(0,x.t-1);game.aid=0;hide();render();
 };
}
function person(x,i){
 const {risk,cap}=game.c,paid=has(x.aid,i)?x.gaps[i]:0;
 const says=paid?`有 ${paid} 枚券，我自己出 ${cap[i]} 枚就够了。`:
   x.gaps[i]?`我最多出 ${cap[i]} 枚，还差 ${x.gaps[i]} 枚。这一季就算了。`:
   `我最多愿出 ${cap[i]} 枚，${x.flat} 枚我付得起。`;
 const withMe=price(game.c,x.active|(1<<i)),withoutMe=price(game.c,x.active&~(1<<i));
 show(`${keepers[i]} · ${islands[i]}钱庄`,`<div class="row"><img src="${portraits[i]}" alt="" class="char"><h3>第 ${x.t} 季 · 报价 ${x.flat} 枚</h3></div>
 <p class="inset">「${says}」</p>
 <p>我的出险率是 ${risk[i]*5}%，出一次险要赔 20 枚，平均每季预计赔 ${risk[i]} 枚。我的航线和投保上限六季不变。</p>
 <h3>只改变我的去留</h3>
 <p>其余三家的决定保持不变。我投保时，下一次报价 ${withMe} 枚。我不投保时，${withoutMe?'下一次报价 '+withoutMe+' 枚':'互保社会停办'}。</p>
 <p class="hint">这里只看成员变化如何影响报价，不扣券，也不改动本局。</p>
 <div class="actions">${button('back','核对本季报价')}</div>`);
 $('back').onclick=()=>detail(x);
}
function journal(){
 const a=totals(log);
 show(`${label(game.c)} · 已签账簿`,`<p>每家投保一季记一家次。已保 ${a.cover} 家次，花了 ${a.spent} 枚券，预计结余 ${signed(a.margin)} 枚。</p>
 ${log.length?table('季 报价 投保 券 自付 预计赔款 结余',log.map((x,i)=>[link('season'+i,x.t),x.flat||'—',x.n,x.spent,x.own,x.expected,signed(x.margin)])):'<p>还没有签单。点「签下本季」后这里会保留记录。</p>'}
 <p class="hint">点季数查各家的账。预计结余等于自付加用券，再减预期赔款和开销，允许出现负数。</p>
 <div class="actions">${button('cross','同岛对照')}${log.length?button('export','导出 JSON'):''}</div>`);
 log.forEach((x,i)=>$('season'+i).onclick=()=>detail(x));
 $('cross').onclick=compare;
 if(log.length)$('export').onclick=()=>{
   const data={version:1,config:game.c,keepers,plan:game.plan,history:log,totals:a,
     controls:scenarios().map(([name,path])=>({name,history:path,totals:totals(path)}))};
   download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
 };
}
function scenarios(){
 const c=game.c;
 const forecast=done?log:replay(c,[...game.plan,game.aid,...none(seasons-log.length-1)]);
 const cases=[forecast,...controls(c),replay(c,greedy(c)),replay(c,solve(c).plan),replay(c,solve(c,[],true).plan)];
 return cases.map((path,i)=>[[done?'你的账簿':'当前试算','不发券','锁定首价','按险定价','四家必保','差额小优先','家次最多','风险最少'][i],path]);
}
function compare(){
 const cases=scenarios(),rows=cases.map(([name,path],i)=>{
   const a=totals(path);
   return [link('case'+i,name),a.cover,a.final,a.spent,a.uncovered,signed(a.margin)];
 });
 show('同一名册 · 六季对照',`<p>${done?'第一行为你的实际选择。':'第一行沿用本季试算，之后不用券。'}点方案名可逐季对比。</p>
 ${table('方案 家次 末季 用券 未保风险 结余',rows,0)}
 <p class="hint">未保风险是未投保者六季的预期损失合计，结余按预计赔款计算。每家每投保一季计一家次。</p>
 <h3>锁定首价，能留住多少人？</h3>
 <p>每季重报可保 ${rows[1][1]} 家次，预计结余 ${rows[1][5]} 枚。锁定首价可保 ${rows[2][1]} 家次，结余 ${rows[2][5]} 枚。</p>
 <p>按险定价收各家预期赔款加 2 枚。四家必保时，超出上限也要买。前四种对照均不发券。</p>
 <p class="hint">差额小优先每季先补最少的缺口，同额按四岛顺序。最后两行分别追求最多投保家次和最少未保风险。</p>
 <div class="actions">${primary('openBest','看最优用券')}</div>`);
 cases.forEach(([name,path],i)=>$('case'+i).onclick=()=>{
   show(`${name} · 逐季看去留`,`<p>左侧是本季每家的报价，按险定价依次列出四家各自的价格。</p>`+
     table('季 报价 投保者 券 结余',path.map(x=>[x.t,x.flat===null?x.fees.join('/'):x.flat||'—',names(x.active),x.spent,signed(x.margin)]))+
     `<div class="actions">${button('return','返回对照')}</div>`);
   $('return').onclick=compare;
 });
 $('openBest').onclick=()=>strategy(false);
}
function strategy(keep,protect=false){
 const c=game.c,prefix=keep?game.plan:[],winner=solve(c,prefix,protect),path=replay(c,winner.plan);
 show(keep?'保留已签 · 余季最优':'从第一季安排保费券',`<p>${keep?'不改已签保单，只规划剩余季节。':'假设从头再来。'}${protect?'先降低未保风险，再按家次比较。':'优先增加投保家次。'}同分时先保末季家数，再省券。</p>
 <p class="inset">用 ${winner.spent} 枚券，共保 <b>${winner.cover} / 24 家次</b>，未保风险 ${winner.uncovered} 枚。</p>
 ${table('季 报价 发给谁 券数 投保 下期',path.map(x=>[x.t,x.flat||'—',names(x.aid),x.spent,x.n,x.t===6?'—':x.next||'停办']),prefix.length)}
 <p class="hint">按每季可能补足差额的所有组合，逐一比较后续结果。</p><p>${link('target',protect?'换目标 · 让投保家次最多':'换目标 · 让未保风险最少')}</p>
 <div class="actions">${!done&&(keep||!log.length)?primary('copy','填入本季'):''}${!done&&log.length?button('scope',keep?'看全局最优':'只看余季最优'):''}${button('back','同岛对照')}</div>`);
 $('target').onclick=()=>strategy(keep,!protect);
 if($('copy'))$('copy').onclick=()=>{game.aid=winner.plan[log.length];hide();render()};
 if($('scope'))$('scope').onclick=()=>strategy(!keep,protect);
 $('back').onclick=compare;
}
function rules(){
 show('怎样留住四盏灯',`<h3>六季，最多保 24 家次</h3>
 <p>亮灯表示有保险。四家钱庄各自决定是否投保，一家保一季算一家次。你有 ${game.c.budget} 枚保费券，每枚抵 1 枚白贝。点「补」可试给一家补足差额，再点一次可撤回。签单才扣券。</p>
 <h3>同一个价，谁先离开？</h3>
 <p>每家都了解自己的航线。先用四家的平均预期赔款向上取整，再加每家 2 枚开销。以后只用上季投保成员的数据算下一次统一报价。点顶部保费查算式，点灯笼或头像看掌柜的打算。</p>
 <p>报价不超过上限就投保，否则要补足差额。退出后可以回来。只要一季无人投保，互保社就停办，后面几季都记为零家。</p>
 <h3>先试一局不发券</h3>
 <p>「余季不用券」保留本季试算，从下季起不再发券。点一季可以查账并回到当时重选。试试同样的券给不同的掌柜，看下季报价怎么变。</p>
 <p class="hint">此处没有随机风暴。结余使用每家出险率乘以 20 枚计算预期赔款，允许账面亏损。比较的是成员选择，不模拟破产或实际赔付。</p>`);
}
function settings(){
 const c=game.c;
 show('换一份名册',`<div class="lineup">${button('first','1 号 · 逐家退保')}${button('later','24 号 · 等一季')}${button('goal','2108 号 · 换目标')}</div>
 <div class="row"><label>编号 <input id="seed" type="number" value="${c.seed||1}" min="1" max="9999" required></label>${button('load','读取名册','mini')}
 <label>券数 <input id="budget" type="number" value="${c.budget}" min="0" max="12" required></label></div>
 <h3 id="sample"></h3>
 ${table('掌柜 预期赔款 最多愿付',ids.map(i=>[keepers[i],...['risk','cap'].map((k,j)=>`<input aria-label="${keepers[i]}${j?'愿付上限':'预期赔款'}" type="number" id="${k+i}" min="1" max="${j?16:12}" required>`)]))}
 <p class="hint">先读取编号，再调整数值。预期赔款 1 至 12 枚，上限 1 至 16 枚。每次出险损失 20 枚。自定数值会覆盖这份名册的默认设定。</p>
 <div class="actions">${primary('start','替换进度并开始')}${button('cancel','取消')}</div>`);
 let selected;
 function load(base){
   selected=base.seed;$('start').disabled=false;
   $('sample').textContent=label(base);
   $('seed').value=selected||1;
   for(const k of ['risk','cap'])ids.forEach(i=>{
     $(k+i).value=base[k][i];
     $(k+i).oninput=()=>{selected=0;$('sample').textContent='自定名册'};
   });
 }
 load(c);
 $('first').onclick=()=>load(roster());
 $('later').onclick=()=>load(roster(24));
 $('goal').onclick=()=>load(roster(2108));
 $('load').onclick=()=>{if($('seed').reportValidity())load(roster(+$('seed').value))};
 $('seed').oninput=()=>{$('sample').textContent='请点「读取名册」';$('start').disabled=true};
 $('start').onclick=()=>{
   for(const field of $('sheet').querySelectorAll('input'))if(!field.reportValidity())return;
   const fields=k=>ids.map(i=>+$(k+i).value);
   reset({seed:selected,budget:+$('budget').value,risk:fields('risk'),cap:fields('cap')});
 };
 $('cancel').onclick=hide;
}
function download(blob,ext){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=`四岛续保夜-${label(game.c)}-${log.length}季.${ext}`;
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function poster(){
 const a=totals(log),last=log[(a.closed||log.length)-1];
 const c=surface(1080,940),scene=surface(W,H);
 paint(scene,last.active,1.1);useCanvas(c);
 const text=(s,x,y,size,col=ink,align='left')=>{
   ctx.font=`bold ${size}px "Noto Sans CJK SC",sans-serif`;ctx.textAlign=align;
   ctx.fillStyle=col;ctx.fillText(s,x,y);
 };
 rect(0,0,1080,940,ink);rect(13,13,1054,914,sun);rect(17,17,1046,906,ink);
 text('四岛续保夜',54,82,46,ivory);text(`${label(game.c)}   /   ${log.length} 季账簿`,1020,80,28,sun,'right');
 ctx.drawImage(scene,19,106,1042,249);
 rect(19,355,1042,566,'#fff0c8');
 text(`投保 ${a.cover} 家次`,55,420,40,rust);
 text(`用券 ${a.spent} 枚     预计结余 ${signed(a.margin)} 枚`,1015,418,29,ink,'right');
 const x=k=>270+k*128;
 text('每家保费',62,494,24);
 for(let k=0;k<log.length;k++){
   const h=log[k];
   text(`第${h.t}季`,x(k),480,21,ink,'center');text(h.flat?h.flat+' 枚':'停办',x(k),517,26,rust,'center');
 }
 for(let i=0;i<4;i++){
   const y=565+i*76;
   rect(53,y-31,966,1,'#daae72');
   text(keepers[i],73,y+13,27);
   for(const [j,h] of log.entries()){
     if(!has(h.active,i)){text('—',x(j),y+12,23,'#a88a71','center');continue}
     const aid=has(h.aid,i);
     oval(x(j),y+5,24,24,silks[i][0]);oval(x(j),y+5,21,21,aid?sun:silks[i][1]);
     if(aid)text('+'+h.gaps[i],x(j),y+14,23,ink,'center');
     else placeAt(x(j),y+5,()=>{ctx.scale(.78,.78);badge(i,ivory,silks[i][1])});
   }
 }
 text('彩印代表投保，金底数字是当季补券数，横线代表未投保。',540,890,24,ink,'center');
 c.toBlob(blob=>download(blob,'png'));
}
$('art').onclick=e=>{
 const box=$('art').getBoundingClientRect();
 const i=Math.floor((e.clientX-box.left)*4/box.width);
 if(ids.includes(i))person(d,i);
};
$('close').onclick=hide;
$('help').onclick=rules;$('compare').onclick=compare;$('journal').onclick=journal;
$('settings').onclick=settings;$('poster').onclick=poster;
$('undo').onclick=undo;$('solve').onclick=()=>strategy(!done&&!!log.length);
$('reset').onclick=()=>{
 show('重新开局',`<p>保留这份名册和初始券数，清空已签记录和本季选择。</p>
 <div class="actions">${primary('again','重新开始')}${button('cancel','取消')}</div>`);
 $('again').onclick=()=>reset(game.c);$('cancel').onclick=hide;
};
render();
requestAnimationFrame(tick);
