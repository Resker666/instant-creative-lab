const $=id=>document.getElementById(id),panel=$('modal'),KEY='sea-workshop-15';
const paths={
 arrow:'M3 12H21M14 5l7 7-7 7',undo:'M8 5L2 11l6 6M3 11h11a7 7 0 0 1 7 7',
 book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
 hammer:'M3 21l-1-2L13 8l3 3L5 22zM7 6l4-4 5 1 6 6-4 4-5-5-2 1z',
 ship:'M12 2v14H2l4 5h12l4-5H12M9 5v8H3zM15 5l6 8h-6z',
 fast:'M3 5l9 7-9 7zM12 5l9 7-9 7z',
 star:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
 tick:'M3 12l6 6L21 5'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const btn=(id,txt,cls='',disabled=false)=>`<button id="${id}" class="${cls}" ${disabled?'disabled':''}>${txt}</button>`;
const stamp=(id,dim=false)=>`<canvas class="stamp ${dim?'dim':''}" width="44" height="44" data-stamp="${id}"></canvas>`;
const nameOf=k=>tools[k].name,pairName=p=>pairs[p].map(u=>materials[u]).join(' ＋ ');
const listNames=a=>a.map(nameOf).join('、')||'无';
const unique=arr=>[...new Set(arr)];
const sourceText=x=>x.type==='trial'?'试制':x.type==='combine'?'合造':'从'+harbors[x.from]+'学来';
const routeName=r=>r?nameOf(r.k)+' · '+harbors[r.from]+' → '+harbors[r.to]:'本季停航';
const gone=(log)=>discoveries(log).filter(k=>!know(log.at(-1)).includes(k));
const newGame=(seed=8)=>({seed,i:0,moves:[{}],picks:[],route:undefined});
let state=newGame(),log,s,saved=false,lastFrame=-100;
function loadState(data){
 if(!data||!isSeed(data.seed)||!ports.includes(data.i)||!Array.isArray(data.moves)||data.moves.length>LIMIT||
   !Array.isArray(data.picks)||data.picks.length>2||!data.picks.every(x=>Number.isInteger(x)&&x>=0&&x<5)||
   unique(data.picks).length!==data.picks.length)return null;
 try{
   const moves=[],clean={...newGame(data.seed),i:data.i,moves,picks:data.picks};
   let prev=initial(data.seed);
   function validRoute(r){
     if(r===undefined||r===null)return r;
     const route=routes(prev).find(v=>sameRoute(v,r));
     if(!route)throw Error('invalid route');
     return route;
   }
   for(const plan of data.moves){
     const {guide:g,pin:b}=plan;
     if(g&&(!ports.includes(g.i)||!Number.isInteger(g.p)))return null;
     const entry={route:validRoute(plan.route)};
     if(g)entry.guide={i:g.i,p:g.p};
     if(b)entry.pin={i:b.i,k:b.k};
     prev=advance(prev,entry);moves.push(entry);
   }
   clean.route=validRoute(data.route);
   return clean;
 }catch{return null}
}
try{state=loadState(JSON.parse(localStorage.getItem(KEY)))||state}catch{}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(state));saved=true}catch{saved=false}
}
const selection=()=>state.picks.length===2?pairId(...state.picks):null;
const route=()=>state.route===undefined?advise(s):state.route;
const assigned=()=>selection()!==null&&choices(s,state.i).fresh.includes(selection());
const done=()=>s.day===LIMIT;
function resetDraft(){state.picks=[];state.route=undefined}
function speak(){
 const i=state.i,who=people[i];
 const photo=crewFace(i,true,false,!!s.events?.some(x=>x.i===i));
 const canvas=$('face');useCanvas(canvas);ctx.drawImage(photo,0,0);
 $('speaker').textContent=who+'  ·  '+harbors[i];
 const readyHere=choices(s,i).open;
 const w=s.work?.[i],delivery=s.events?.find(x=>x.type==='mail'&&x.i===i);
 let line;
 if(done())line='交班啦！我们把'+listNames(s.stock[i].map(x=>x.k))+'传给了下一代。';
 else if(readyHere.length)line='凑齐了'+formula(local(s,i).k)+'。让我自己试，就能合造'+nameOf(local(s,i).k)+'！';
 else if(delivery)line=harbors[delivery.from]+'送来了'+nameOf(delivery.k)+'图纸，我们也会做了！';
 else if(state.seed===8&&s.day===1&&i===0&&w.p===4)line='麻绳和帆布没扎稳。换成青竹和麻绳，能编个鱼笼吗？';
 else if(!w)line='选两样材料试一试，或者让我们各自开工。';
 else if(isRelay(s.day))line='交班后，还有 '+s.stock[i].length+' 门手艺。新一代也能重新试出旧配方。';
 else if(w.k>=0)line=(w.p===null?'合造':'试制')+'成功！'+nameOf(w.k)+'能为本岛每季带来 '+value(s.seed,i,w.k)+' 点产值。';
 else line=(w.p===null?'这季没开工。':pairName(w.p)+' 没能做成工具。')+'再换个办法试试。';
 $('words').textContent=line;
}
function materialInfo(){
 const i=state.i,p=selection(),auto=local(s,i),a=state.picks;
 if(!a.length)return auto.p===null&&auto.k>=0?'自选将合造 <b>'+nameOf(auto.k)+'</b>':'点选<b>两种材料</b>，或让工匠自选。';
 if(p===null)return '已选 <b>'+materials[a[0]]+'</b>，再选一种材料。';
 if(!assigned())return s.tried[i].includes(p)?'本代试过了，请换一组。':'本岛已学会这组配方。';
 return '试制 <b>'+pairName(p)+'</b>';
}
function bench(){
 const i=state.i;
 return `<section class="pane">
 <div class="title"><h2>${icon('hammer')}试制台</h2>${btn('mine','本岛手艺 '+s.stock[i].length+' ›','link')}</div>
 <div class="materials">${materials.map((mat,j)=>`<button class="tile" id="mat${j}" aria-pressed="${state.picks.includes(j)}">${stamp(j)}${mat}</button>`).join('')}</div>
 <div class="spread info"><span aria-live="polite">${materialInfo()}</span>${btn('clear','重选','link',!state.picks.length)}</div>
 <div class="mail">${icon('ship')}<strong>图纸船</strong> <span>${s.day?routeName(route()):'下季可送图'}</span>${btn('route','改派 ›','link',!routes(s).length)}</div>
 <div class="row action">${btn('go',(state.picks.length?'试制':'工匠自选')+'并过一季'+icon('arrow'),'gold',!!state.picks.length&&!assigned())}
 ${btn('skip',icon('fast')+'到交班','minor',!!state.picks.length&&!assigned())}</div>
 </section>`;
}
function catalog(){
 const seen=discoveries(log),live=know(s);
 function card(k){
   const discovered=seen.includes(k),here=holds(s.stock[state.i],k),lost=discovered&&!live.includes(k);
   const status=lost?'失传':here?'本岛会做':live.includes(k)?s.stock.filter(l=>holds(l,k)).length+' 岛会做':'待合造';
   const cls='tile craft '+(here?'home ':lost?'lost ':'')+(k>=6?'wide':'');
   return btn('item'+k,stamp(k+5,!discovered)+'<span>'+nameOf(k)+(k>=6?'<small>'+status+'</small>':'')+'</span>'+
       (here?'<i aria-label="本岛会做">✓</i>':lost?'<i aria-label="失传">失</i>':''),cls);
 }
 return `<section class="pane atlas">
 <div class="title"><h2>${icon('book')}工艺图鉴</h2><b>流传 ${live.length} / 9</b></div>
 <div class="tools">${ids.slice(0,6).map(card).join('')}</div>
 <div class="divider"><span>两项基础工艺可合造</span></div>
 <div class="tools big">${advanced.map(card).join('')}</div>
 <div class="spread info"><span>点图标查配方和来历</span>${btn('relations','四岛手艺表 ›','link')}</div>
 </section>`;
}
function finalCard(){
 const z=summary(log),missing=gone(log);
 return `<section class="pane finale">
 <div class="title"><h2>${icon('star')}${z.live===9?'九艺齐传':'十二季结算'}</h2>${btn('change','改交班 ›','link')}</div>
 <div class="totals"><div>发明过<b>${z.found} 项</b></div><div>还会做<b>${z.live} 项</b></div><div>产值<b>${z.credit}</b></div></div>
 <p>${missing.length?'失传的手艺有'+listNames(missing)+'。试试给其中一位学徒换门手艺。':z.live===9?'九门手艺都传给了下一代，点开图鉴查每门手艺的来历。':'已发明的手艺都传了下来。还有 '+(9-z.found)+' 门从未发现。'}</p>
 <div class="row action">${btn('compare','对照四种航线','gold')}${btn('print','保存图鉴','minor')}</div>
 </section>`;
}
function render(){
 log=run(state.seed,state.moves,3,state.moves.length);s=log.at(-1);
 $('nav').innerHTML=harbors.map((name,i)=>btn('isle'+i,'<i></i>'+name,i===state.i?'active':'')).join('');
 $('strip').innerHTML=`<b>第 ${Math.min(LIMIT,s.day+1)} 季 <small>/ 12</small></b>
 <div class="track">${Array.from({length:LIMIT},(_,j)=>`<i class="${j<s.day?'past':j===s.day?'now':''} ${isRelay(j+1)?'relay':''}"></i>`).join('')}</div>
 <span class="until">${done()?'交班完成':'第 '+(s.day>=6?12:6)+' 季末交班'}</span>
 <span class="score">累计产值 <b>${s.credit}</b></span>
 ${btn('undo',icon('undo')+'退一季','ghost',!s.day)}`;
 $('desk').innerHTML=(done()?finalCard():bench())+catalog();
 const made=s.events?.filter(x=>x.type!=='mail').map(x=>nameOf(x.k));
 const report=s.day?`第 ${s.day} 季 · ${made.length?'造出'+made.join('、'):'没有造出新工具'}${s.duplicate?'，送图重复':s.route?'，图纸已送达':''}`:'四岛同时开工，每季可指定一座岛试制。';
 document.querySelector('footer').innerHTML=`<span>${report}</span>
  <div class="row">${isRelay(s.day)?btn('handover','交班安排 ›','ghost'):''}${btn('last','查看详情 ›','ghost',!s.day)}</div>`;
 for(const i of ports)$('isle'+i).onclick=()=>{if(state.i!==i){state.i=i;state.picks=[];render()}};
 for(const k of ids)$('item'+k).onclick=()=>detail(k);
 $('relations').onclick=matrix;
 $('undo').onclick=()=>{state.moves.pop();resetDraft();render()};
 $('last').onclick=()=>reportDay(s.day);
 if(isRelay(s.day))$('handover').onclick=relay;
 if(!done()){
   materials.forEach((_,j)=>$('mat'+j).onclick=()=>{
     const a=state.picks;
     if(a.includes(j))a.splice(a.indexOf(j),1);
     else{if(a.length===2)a.pop();a.push(j)}
     render();$('mat'+j).focus({preventScroll:true});
   });
   $('clear').onclick=()=>{state.picks=[];render()};
   $('mine').onclick=mine;$('route').onclick=shipping;
   $('go').onclick=()=>play(false);$('skip').onclick=()=>play(true);
 }else{
   $('change').onclick=relay;$('compare').onclick=compare;$('print').onclick=printSheet;
 }
 speak();drawHarbor($('scene'),state.i,1.5);paintIcons($('desk'));save();
}
function play(skip){
 if(state.picks.length&&!assigned())return;
 const move={route:state.route};
 if(assigned())move.guide={i:state.i,p:selection()};
 state.moves.push(move);resetDraft();
 while(skip&&!isRelay(state.moves.length))state.moves.push({});
 render();
 if(isRelay(s.day))relay();
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function animate(t){
 if(!reduced.matches&&!panel.open&&!document.hidden&&t-lastFrame>=60){
   lastFrame=t;drawHarbor($('scene'),state.i,1.5+t/1000);
 }
 requestAnimationFrame(animate);
}
useCanvas($('logo'));wheel(20,22,19,.2,10);
$('log').innerHTML=icon('book')+'航海日志';

function show(title,body){
 $('heading').textContent=title;$('paper').innerHTML=body;paintIcons($('paper'));
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;$('close').focus({preventScroll:true});
}
$('close').onclick=()=>panel.close();
panel.onclick=e=>{
 if(e.target!==panel)return;
 const box=panel.getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close();
};
const table=(head,rows)=>`<table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
const itemLink=k=>`<button class="link" data-item="${k}">${nameOf(k)} ›</button>`;
function linkItems(){
 for(const b of $('paper').querySelectorAll('[data-item]'))b.onclick=()=>detail(+b.dataset.item);
}
function mine(){
 const i=state.i,list=s.stock[i],failed=s.tried[i].filter(p=>outcome(p)===-1);
 show(harbors[i]+' · '+people[i]+'的工坊',`
  <p>本代试过 ${s.tried[i].length} 种材料组合，掌握 <b>${list.length}</b> 门手艺。交班时常规保留前三项。</p>
  ${list.length?table(['手艺','学会时间','来源','每季产值'],list.map(x=>[itemLink(x.k),'第 '+x.day+' 季',sourceText(x),value(s.seed,i,x.k)])):''}
  <h3>本代失败笔记</h3>
  <p>${failed.map(pairName).join('、')||'还没记下失败的组合。'}</p>
  <p class="note">交班时学徒只接手留下的工具，失败笔记也会清空。</p>
  ${btn('all','查看四岛手艺表','minor')}`);
 linkItems();$('all').onclick=matrix;
}
function matrix(){
 show('四岛手艺表',`<p>数字是这门手艺在该岛每季能带来的产值。<b>深绿</b>表示当地已掌握，可点手艺名查来历。</p>
 ${table(['工艺',...harbors],ids.map(k=>[itemLink(k),...ports.map(i=>`<span class="v ${holds(s.stock[i],k)?'has':''}">${value(s.seed,i,k)}</span>`)]))}
 <p class="note">每岛保留三门。先按当地每季产值从高往低排，同分先留学得早的，再按图鉴顺序。交班时你可为四岛中的一位学徒改一次选择。</p>`);
 linkItems();
}
function detail(k){
 const t=tools[k],events=log.flatMap(x=>x.events||[]).filter(x=>x.k===k);
 const owners=ports.filter(i=>holds(s.stock[i],k));
 const timeline=log.flatMap(l=>[
  ...(l.events||[]).filter(e=>e.k===k).map(e=>['第 '+l.day+' 季',harbors[e.i],sourceText(e),btn('origin'+e.id,'追溯 ›','link')]),
  ...(l.lost||[]).filter(e=>e.k===k).map(e=>['第 '+l.day+' 季',harbors[e.i],'交班未留','—'])
 ]);
 let help=events.length?t.use:k<6?'试制提示 · '+[
   '用一根细绳束住柔韧的竹篾。','用直挺的杆子撑起一块能兜风的布。','能弯成圆轮的金属，要配上能绕轮的长索。','把能吸水的绳子放到盛水的容器里。','一大片能接雨的东西，还缺一个装雨水的容器。','一件能装卤水的容器，配一片导热的金属。'
 ][k]:'同岛凑齐两门手艺后，让工匠自选即可合造。船到季末才靠岸。';
 const p=k<6?pairId(...t.pair):null;
 const can=!done()&&k<6&&events.length&&choices(s,state.i).fresh.includes(p);
 show(t.name+' · '+(events.length?owners.length?'流传中':'已失传':'未发明'),`
 <div class="intro">${stamp(k+5,!events.length)}<div><b>${events.length||k>=6?formula(k):'配方待发现'}</b><p>${help}</p></div></div>
 <p>现在会做的岛屿　<b>${owners.map(i=>harbors[i]).join('、')||'暂无'}</b></p>
 ${timeline.length?table(['季次','地点','经过','来源'],timeline):''}
 <div class="buttons">${can?btn('try','在'+harbors[state.i]+'试制','gold'):''}${btn('all','四岛手艺表','minor')}</div>`);
 for(const e of events)$('origin'+e.id).onclick=()=>lineage(e);
 $('all').onclick=matrix;
 if(can)$('try').onclick=()=>{state.picks=[...t.pair];panel.close();render()};
}
function lineage(x){
 const book=new Map(log.flatMap(v=>v.events||[]).map(v=>[v.id,v]));
 function branch(e){
   return `<div class="branch"><div class="inline">${stamp(e.k+5)}<div><b>${nameOf(e.k)} · ${harbors[e.i]}</b>
      <p>第 ${e.day} 季 · ${people[e.i]}${e.type==='mail'?'收到'+harbors[e.from]+'的图纸':e.type==='trial'?'试制了 '+formula(e.k):'合造了两门手艺'}</p></div></div>
      ${e.roots.map(id=>branch(book.get(id))).join('')}</div>`;
 }
 show('图纸的来路',`<p>从这一次学会手艺往回找。每一层都发生在上一层之前。</p>${branch(x)}
 ${btn('back','‹ 回到'+nameOf(x.k),'minor')}`);
 $('back').onclick=()=>detail(x.k);
}
function shipping(){
 const all=routes(s),r=route();
 const kinds=unique(all.map(x=>x.k)).sort((a,b)=>a-b);
 show('改派图纸船',`<p>当前安排　<b>${routeName(r)}</b></p>
 <p class="note">每季送一张图纸。收件人本季仍会自己开工，若正好做出同一件工具，这趟船就会重复。合造工具也能直接教给别人。</p>
 <label>图纸<select id="recipe">${kinds.map(k=>`<option value="${k}" ${k===r?.k?'selected':''}>${nameOf(k)}</option>`).join('')}</select></label>
 <label>寄出<select id="from"></select></label><label>送达<select id="to"></select></label>
 <p id="hint" class="note"></p><div class="buttons">${btn('sail','照此送图','gold')}${btn('auto','恢复推荐','minor')}${btn('stop','本季停航','minor')}</div>`);
 const chosen=()=>({k:+$('recipe').value,from:+$('from').value,to:+$('to').value});
 function hint(){
   const {k,to}=chosen(),list=s.stock[to],unlocks=advanced.find(j=>tools[j].needs.includes(k)&&ready([...list,{k}],j));
   $('hint').textContent='这门手艺在'+harbors[to]+'每季产值为 '+value(s.seed,to,k)+'。'+(unlocks!==undefined?'送达后可凑齐'+nameOf(unlocks)+'的两门工艺。':'');
 }
 function options(){
   const allowed=all.filter(x=>x.k===+$('recipe').value);
   for(const key of ['from','to'])$(key).innerHTML=unique(allowed.map(x=>x[key])).map(i=>
     `<option value="${i}" ${i===r?.[key]?'selected':''}>${harbors[i]}</option>`).join('');
   hint();
 }
 $('recipe').onchange=options;$('to').onchange=hint;options();
 function set(v){state.route=v;panel.close();render()}
 $('sail').onclick=()=>set(chosen());$('stop').onclick=()=>set(null);$('auto').onclick=()=>set(undefined);
}
function reportDay(d){
 const l=log[d];
 show('第 '+d+' 季 · 工坊记录',`
  ${table(['工坊','开工内容','结果'],l.work.map((w,i)=>[harbors[i]+(w.directed?' *':''),w.p===null?w.k===-1?'休息':formula(w.k):pairName(w.p),
      w.k===-1?w.p===null?'—':'失败':itemLink(w.k)]))}
  <p>图纸船　<b>${routeName(l.route)}</b>${l.duplicate?'。当地本季刚好也做了这件工具，图纸重复。':''}</p>
  <p>当季产值 <b>${l.gain}</b>，累计 <b>${l.credit}</b>。季末还有 <b>${know(l).length}</b> 门手艺。</p>
  ${isRelay(d)?'<p>交班后失传　'+listNames(gone(log.slice(0,d+1)))+'</p>':''}
  <p class="note">* 是指定的试制，其余由岛民自选。点工具名可读到当前季为止的传习史。</p>
  <div class="buttons">${btn('prev','上一季','minor',d<=1)}${btn('next','下一季','minor',d>=s.day)}${btn('backLog','航海日志','minor')}</div>`);
 linkItems();$('prev').onclick=()=>reportDay(d-1);$('next').onclick=()=>reportDay(d+1);$('backLog').onclick=journal;
}
function relay(){
 const base=advance(log[s.day-1],{...state.moves.at(-1),pin:null});
 const lost=gone(log),suggest=rescue(base),i=s.pin?.i;
 const choices=base.lost.map(x=>`<option value="${x.i}-${x.k}" ${i===x.i&&s.pin.k===x.k?'selected':''}>${harbors[x.i]} · 留下${nameOf(x.k)}，替换${nameOf(base.stock[x.i][2].k)}</option>`).join('');
 show('第 '+s.day+' 季末 · 师徒交班',`
 <p>每岛只传三门手艺。你可以为一位学徒换掉第三项，<b>本季产值已经结算</b>。</p>
 ${table(['岛屿','第一项','第二项','第三项'],ports.map(j=>[harbors[j],...[0,1,2].map(n=>{
   const x=s.stock[j][n];return !x?'—':`<span class="${j===i&&n===2?'highlight':''}">${nameOf(x.k)} · ${value(s.seed,j,x.k)}</span>`;
 })]))}
 <p>仍在流传 <b>${know(s).length} / 9</b>　已失传 <b>${listNames(lost)}</b></p>
 <p class="note">数字为本地产值，越高越先传。同分先留学得早的，再按图鉴顺序。改选后立即重算，可反复修改。</p>
 <label>指定传习<select id="pin"><option value="">按原排名交班</option>${choices}</select></label>
 <div class="buttons">${btn('continue',done()?'看结局':'开启第七季','gold')}
 ${suggest?btn('rescue','保住'+nameOf(suggest.k),'minor'):''}${btn('lastDay','本季详情','minor')}</div>`);
 function change(pin){
   state.moves.at(-1).pin=pin;resetDraft();render();relay();
 }
 $('pin').onchange=()=>{
   const v=$('pin').value,[i,k]=v.split('-').map(Number);
   change(v?{i,k}:null);
 };
 if(suggest)$('rescue').onclick=()=>change(suggest);
 $('continue').onclick=()=>{panel.close();window.scrollTo(0,0)};
 $('lastDay').onclick=()=>reportDay(s.day);
}

function compare(){
 const ai=modes.map((_,m)=>summary(run(state.seed,[],m,s.day))),stats=summary(log);
 const row=(name,v)=>[name,v.found,v.live,v.complex,v.credit,v.duplicates];
 show('图纸船对照 · 第 '+s.day+' 季',`<p>日历 ${state.seed}，所有路线都从第一季开始。</p>
 ${table(['航线','发明','流传','合造†','产值','重复'],[row('你的工坊',stats),...modes.map((m,i)=>row(m,ai[i]))])}
 <p class="note">† 流传的三种合造工艺中还剩几种。「重复」指送达时收件人本季恰好造出了同一件。下方四组均由工匠自选，交班时都按原排名。</p>
 <h3>船长怎么选</h3>
 <p>随机送图从有效航线中抽一条。促成合造优先凑齐一对工具。优先留传偏爱能进入对方前三、又没有岛屿准备留下的手艺，也会考虑合造机会。它是默认推荐，无法预知本季的试制结果。</p>
 <div class="buttons">${btn('export','下载记录 JSON','gold')}${btn('journal','航海日志','minor')}</div>`);
 $('journal').onclick=journal;$('export').onclick=exportLog;
}
function journal(){
 show('航海日志 · 日历 '+state.seed,`
 <div class="buttons">${btn('score','航线对照','gold',!s.day)}${btn('new','新开局','minor')}${btn('export','导出 JSON','minor')}</div>
 <p class="note">${saved?'本浏览器已自动存档。':'未能使用本地存储，关闭后进度将丢失。'}点季次查看每座岛当时的试制结果。</p>
 ${s.day?table(['季次','图纸船','流传','产值'],log.slice(1).map(x=>[
   btn('day'+x.day,'第 '+x.day+' 季 ›','link'),routeName(x.route)+(x.duplicate?' *':''),know(x).length,x.gain])):'还没开工。'}
 <p class="note">* 表示图纸重复。产值按季结算，先计本季学会的全部工艺，再交班。</p>`);
 for(let d=1;d<=s.day;d++)$('day'+d).onclick=()=>reportDay(d);
 $('score').onclick=compare;$('export').onclick=exportLog;
 $('new').onclick=()=>{
   show('新开局',`<form id="start"><label>日历编号（1 至 9999）<input id="seed" type="number" required min="1" max="9999" value="${state.seed}"></label>
   <p>从第一季开始，覆盖本局记录。同一编号下各岛的产值和试制偏好相同。</p>
   <div class="buttons">${btn('confirm','确认重开','gold')}<button id="cancel" type="button" class="minor">取消</button></div></form>`);
   $('cancel').onclick=journal;
   $('start').onsubmit=e=>{
     e.preventDefault();const seed=$('seed').valueAsNumber;
     if(!isSeed(seed))return;
     state={...newGame(seed),moves:[]};panel.close();render();window.scrollTo(0,0);
   };
 };
}
function download(blob,ext){
 if(!blob)return;
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download='海风工坊-'+state.seed+'-第'+s.day+'季.'+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
}
function exportLog(){
 const data={version:1,seed:state.seed,moves:state.moves,harbors,people,materials,pairs,tools,log,
   stats:summary(log),auto:modes.map((name,i)=>({name,...summary(run(state.seed,[],i,s.day))}))};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json');
}
function printSheet(){
 const card=surface(1360,1140),hero=surface(W,H),pen=card.getContext('2d');
 drawHarbor(hero,state.i,1.5);pen.imageSmoothingEnabled=false;
 pen.drawImage(hero,0,0,1360,H*2);pen.fillStyle='#142d40';pen.fillRect(0,H*2,1360,1140-H*2);
 const text=(str,x,y,size,col='#fff4d0')=>{
   pen.fillStyle=col;pen.font='bold '+size+'px system-ui,sans-serif';pen.fillText(str,x,y);
 };
 text('海风工坊',57,387,46,'#ffda7c');text('日历 '+state.seed+'   /   四岛发明图鉴',300,382,28);
 text('流传 '+know(s).length+' / 9   ·   总产值 '+s.credit,946,384,31,'#9fe0ce');
 ids.forEach(k=>{
   const x=55+(k%3)*423,y=426+Math.floor(k/3)*207;
   const first=log.find(l=>l.events?.some(e=>e.k===k)),owners=ports.filter(i=>holds(s.stock[i],k));
   pen.fillStyle='#ffeac1';pen.fillRect(x,y,403,185);
   pen.fillStyle=k<6?'#e79446':'#42b9a1';pen.fillRect(x,y,403,7);
   pen.globalAlpha=first?1:.32;pen.drawImage(drawItem(5+k),x+14,y+19,100,100);pen.globalAlpha=1;
   text(nameOf(k),x+135,y+60,32,'#49302b');
   text(first||k>=6?formula(k):'配方未发现',x+135,y+99,23,'#8a4a30');
   text(!first?'未发明':owners.length?'第 '+first.day+' 季发明   ·   '+owners.length+' 岛仍会做':'第 '+first.day+' 季发明   ·   已失传',x+28,y+153,24,owners.length?'#146760':'#a13c24');
 });
 text('十二季工坊记   /   '+harbors[state.i]+'留念',57,1102,27);
 text('INSTANT  CREATIVE  LAB     /     15',929,1102,21,'#ffda7c');
 card.toBlob(blob=>download(blob,'png'));
}
$('log').onclick=journal;
$('help').onclick=()=>show('怎样经营海风工坊',`
 <p>目标是让四座岛到第 12 季末仍会做全部九件工具。累计产值也会单独记录。初次打开时四岛已各自试过一季，可退回第一季。</p>
 <h3>一季能做什么</h3>
 <p>切到一座岛，挑两种材料指定试制。其余岛民会自选。想旁观就不点材料，直接过一季。每座岛每季开工一次。快进到交班会先执行本季安排，之后全部自选。</p>
 <h3>怎样发明和送图</h3>
 <p>五种材料有十种配对，六种能造工具。同一座岛上凑齐合造所需的两门手艺后，自选会优先合造。图纸船每季最多送一份，出发时选图，季末送到。收到后就能独立制作，下一季还能教给别人。点图鉴查配方线索和传习史。</p>
 <h3>交班别让手艺失传</h3>
 <p>第 6 和第 12 季末，每岛只留下本地产值最高的三项。你可为四岛中的一位学徒改选第三项。没人留下的工艺会失传，但可以重新试制。图鉴保留历史。航海日志能看对照、导出数据或换日历。</p>`);
render();requestAnimationFrame(animate);document.body.dataset.ready='yes';
