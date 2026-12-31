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


function dial(id,title,max,unit){
 return `<div class="dial"><label for="${id}">${title} <b id="${id}Val"></b> ${unit}</label>
 <button id="${id}Down" aria-label="减少${title}">−</button>
 <input type="range" id="${id}" value="0" min="0" max="${max}" step="1">
 <button id="${id}Up" aria-label="增加${title}">＋</button></div>`;
}
function setDial(id,n){
 $(id).value=n;$(id+'Val').textContent=n;
 $(id+'Down').disabled=!n;$(id+'Up').disabled=n===+$(id).max;
}
function activate(id,change){
 const el=$(id);
 el.oninput=()=>change(+el.value);
 bind(id+'Down',()=>change(+el.value-1));bind(id+'Up',()=>change(+el.value+1));
}
function selected(id,active){
 $(id).setAttribute('aria-pressed',active);$(id).classList.toggle('chosen',active);
}

const key='bay-appeal-v1',bind=(id,fn)=>$(id).onclick=fn;
const fmt=x=>String(Math.round(x*10000)/10000);
const avg=x=>fmt(x/unit),per100=x=>fmt(x/100);
const label=i=>(i+1)+' 号'+names[i],stamp=d=>d.files?(d.drug?'申请免单':'冒报急药'):'直接缴费';
const ranges=a=>a.map(([l,h])=>l===h?String(l):l+'–'+h).join('、')||'无解';
const summary=p=>`加罚 ${p.fine} 贝 · ${modes[p.mode].name}`+(p.mode?' · 赔 '+p.comp+' 贝':'');
const fraction=(x,total)=>total?fmt(100*x/total)+'%':'无处罚';
let p=policy(),chosen=0,current,quest=-1,done=[false,false,false],lastFrame=0;
let ticket=[9,82],example=true;
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(data&&validPolicy(data.p)&&valid(data.chosen,0,7)&&valid(data.quest,-1,2)&&
    Array.isArray(data.done)&&data.done.length===3&&data.done.every(x=>typeof x==='boolean')&&
    Array.isArray(data.ticket)&&data.ticket.length===2&&data.ticket.every(n=>valid(n,0,99))&&typeof data.example==='boolean'){
   ({p,chosen,quest,done,ticket,example}=data);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({p,chosen,quest,done,ticket,example}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function frame(t){
 if(reduced.matches)return;
 if(t-lastFrame>=65&&!document.hidden&&!$('modal').open){lastFrame=t;scene($('art'),current.ledger[chosen],t/1000)}
 requestAnimationFrame(frame);
}
function motion(){
 if(reduced.matches)scene($('art'),current.ledger[chosen],0);else requestAnimationFrame(frame);
}
reduced.onchange=motion;
function apply(q,i=chosen){p=q;chosen=i;hide();refresh()}
function mount(){
 useCanvas($('seal'));rect(1,1,46,46,plum);rect(3,3,42,42,gold);rect(5,5,38,38,leaf);
 rect(8,8,32,32,navy);rect(23,12,3,22,ivory);rect(12,16,25,2,honey);rect(17,32,15,2,honey);
 for(const x of [14,34]){
   line(x,17,x-4,26,gold);line(x,17,x+4,26,gold);rect(x-5,25,11,2,honey);rect(x-3,27,7,2,gold);
 }
 gem(24,15,ivory);
 $('modes').innerHTML=modes.map((m,j)=>button('mode'+j,m.name)).join('');
 modes.forEach((_,j)=>bind('mode'+j,()=>apply(change(p,j))));
 $('dials').innerHTML=dial('fine','加罚',48,'贝')+dial('comp','改判赔偿',16,'贝');
 for(const id of ['fine','comp'])activate(id,n=>{p={...p,[id]:n};refresh()});
 $('manifest').innerHTML=ships.map(i=>button('boat'+i,'')).join('');
 for(const i of ships)bind('boat'+i,()=>{
   chosen=i;refresh();
   if(innerWidth<=890)$('record').scrollIntoView({block:'start'});
 });
}
function refresh(){
 current=run(p);
 const {stats:s,ledger}=current,d=ledger[chosen],m=modes[p.mode];
 $('who').textContent=label(chosen)+' · '+goods[chosen%4];
 $('stamp').textContent=stamp(d);$('stamp').className=d.drug!==d.files?'red':'';
 $('balance').innerHTML=`<div class="${d.files?'chosen':''}">申请成本<b>${avg(d.cost)} 贝</b></div>
   <div class="${d.files?'':'chosen'}">直接缴费<b>14 贝</b></div>`;
 const action=d.appeal?'被判冒报后会申诉':p.mode?'被判冒报也不申诉':'不受理申诉';
 const lead=d.drug?'初检误判率 '+p.alarm+'%':'冒报被识破的概率 '+(100-p.miss)+'%';
 const margin=d.cost===14*unit?'两者打平，选缴费':(d.files?'申请':'缴费')+'平均省 '+avg(Math.abs(d.cost-14*unit))+' 贝';
 $('reason').textContent=`${lead}，${action}。${margin}。`;
 $('metrics').innerHTML=`<span>真药申请<b class="${s.real===2?'good':'bad'}">${s.real} / 2</b></span>
 <span>普通船冒报<b class="${s.fake?'bad':'good'}">${s.fake} / 6</b></span>
 <span>百航误罚<b>${per100(s.wrong)} 艘次</b></span><span>百航药船迟到<b>${per100(s.late)} 艘次</b></span>`;
 modes.forEach((_,j)=>selected('mode'+j,p.mode===j));
 setDial('fine',p.fine);setDial('comp',p.comp);
 for(const id of ['comp','compDown','compUp'])if(!p.mode)$(id).disabled=true;
 $('comp').disabled=!p.mode;
 $('detail').textContent=p.mode?`复检 ${m.time} 分 · 准确率 ${m.accuracy}% · 申诉费 2 贝`:`初检误判 ${p.alarm}% · 漏判 ${p.miss}%`;
 for(const i of ships){
   const x=ledger[i],el=$('boat'+i);
   el.innerHTML=`${i+1} ${names[i]}<small class="${x.files===x.drug?'pos':'neg'}">${stamp(x)}</small>`;
   el.title=goods[i%4]+' · 每分钟 '+x.v+' 贝';selected('boat'+i,i===chosen);
 }
 $('result').textContent=`每百航真药获免 ${per100(s.waived)} / 200 艘次`;
 $('goal').hidden=quest<0;
 if(quest>=0){
   const c=challenges[quest],ok=achieved(quest,p,s);
   if(ok)done[quest]=true;
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${c.title}</b>　${c.desc} ${link('leave','退出挑战')}`;
   bind('leave',()=>{quest=-1;refresh()});
 }
 scene($('art'),d,lastFrame/1000);save();
}

function options(){
 show('初检设置',`<h3>两种错误的分母不同</h3>
 <p>真药误判率是已申请的真药被当成冒报的概率。普通船漏判率是冒报者通过初检的概率。所有申请都查，不申请就直接缴费。</p>
 ${dial('alarm','真药误判',10,'%')+dial('miss','普通船漏判',10,'%')}
 <p class="hint">每格 5 个百分点。复检另取一次独立判断。应用后退出挑战。</p>
 <div class="actions">${button('perfect','初检全对')+button('usual','恢复初检')+primary('update','应用')}</div>`);
 const q={...p};
 function update(){
   for(const id of ['alarm','miss']){
     setDial(id,q[id]/5);$(id+'Val').textContent=q[id];
     $(id).setAttribute('aria-valuetext',q[id]+'%');
   }
 }
 for(const id of ['alarm','miss'])activate(id,n=>{q[id]=5*n;update()});
 bind('perfect',()=>{q.alarm=q.miss=0;update()});
 bind('usual',()=>{q.alarm=20;q.miss=25;update()});
 bind('update',()=>{quest=-1;apply(q)});update();
}
function inspectShip(){
 const d=current.ledger[chosen],m=modes[p.mode];
 const explanation=p.mode?`若初检判为冒报，改判可少缴 ${d.charge} 贝并获赔 ${p.comp} 贝。改判概率为 ${d.reverse}%，预计挽回 ${fmt((d.charge+p.comp)*d.reverse/100)} 贝。申诉要付 2 贝并多等 ${m.time} 分钟，合计 ${d.effort} 贝。<b>${d.appeal?'会申诉':'不申诉'}。</b>`:
   `不受理申诉。若初检判为冒报，须补缴 14 贝并加罚 ${p.fine} 贝。`;
 show(label(chosen)+' · '+goods[chosen%4],`<p>每分钟值 ${d.v} 贝。${d.drug?'药船时限为 '+due[chosen]+' 分钟。':''}直接缴 14 贝，18 分钟抵港。申请要多等 1 分钟。</p>
 <p class="inset">${explanation}</p>
 <h3>如果申请免单</h3>`+
 table('路径 概率 用时 净缴 等候折贝 总成本',d.hypothetical.map(b=>[paths[b.path],per100(b.w)+'%',b.minutes+' 分',b.net,b.cost-b.net,b.cost]))+
 `<p>申请的期望成本为 ${d.hypothetical.map(b=>`${per100(b.w)}% × ${b.cost}`).join(' ＋ ')} ＝ <b>${avg(d.cost)} 贝</b>。与 14 贝相比，船长选择<b>${stamp(d)}</b>。</p>
 <p class="hint">净缴含申诉费并扣除赔偿，负数表示净收入。等候只计算比直接缴费多出的时间。期望成本相同就直接缴费，申诉收益打平就不申诉。</p>
 <div class="actions">${button('toLedger','全港账本')+primary('toTrial','同案重审')}</div>`);
 bind('toLedger',ledger);bind('toTrial',trial);
}
function trial(){
 const i=chosen,rows=modes.map((m,j)=>{
   const q=change(p,j);return {d:decision(q,i),b:inspect(q,i,ticket)};
 });
 const {d,b}=rows[p.mode],no=n=>String(n).padStart(2,'0');
 let detail='船长付 14 贝直接通行，两支签都不用。';
 if(d.files){
   detail=`初检签 ${no(ticket[0])} ${ticket[0]<d.flag?'小于':'不小于'} ${d.flag}，${ticket[0]<d.flag?'判为冒报':'直接放行'}。`;
   if(b.appeal)detail+=`复检签 ${no(ticket[1])} ${ticket[1]<d.reverse?'小于':'不小于'} ${d.reverse}，${paths[b.path]}。`;
   if(b.path==='accept')detail+=p.mode?'船长不申诉。':'本庭不受理申诉。';
 }
 show('同案重审 · '+label(i),`<div class="spread"><b>${goods[i%4]} · 加罚 ${p.fine} 贝 · 改判赔 ${p.comp} 贝</b>${link('switchCase','换示例')}</div>
 <p>${example?'固定示例':'本次随机抽取'}　初检签 <b>${no(ticket[0])}</b>　复检签 <b>${no(ticket[1])}</b></p>`+
 table('规则 选择 结果 抵港 净缴',rows.map(({d,b},j)=>[
   link('try'+j,modes[j].name),d.files?'申请':'缴费',paths[b.path],
   `<b class="${b.late?'neg':''}">${b.minutes} 分</b>`,b.net+' 贝'
 ]),p.mode)+
 `<p class="inset">${detail}${b.late?'药船晚到 '+b.late+' 分钟。':''}</p>
 <p>本案通行费 ${b.fee} 贝，罚款 ${b.fine} 贝，申诉费 ${b.appeal} 贝，赔偿 ${b.comp} 贝。合计净缴 <b>${b.net} 贝</b>。</p>
 <p class="hint">点规则可切换。每种规则都让船长先按期望成本作决定，再共用两支签。签号 00 至 99，小于相应概率的百分数才触发初判冒报或复检改判。固定示例只演示特定情况。</p>
 <div class="actions">${button('exampleCase','青禾示例')+primary('roll','重抽两签')}</div>`);
 for(const j of seq(3))bind('try'+j,()=>{p=change(p,j);refresh();trial()});
 bind('roll',()=>{example=false;ticket=seq(2).map(()=>Math.floor(Math.random()*100));save();trial()});
 bind('switchCase',()=>{example=true;ticket=ticket[1]===82?[9,48]:[9,82];save();trial()});
 bind('exampleCase',()=>{p=policy(6,2);chosen=0;ticket=[9,82];quest=-1;example=true;refresh();trial()});
}
function ledger(){
 const {stats:s,ledger:rows}=current;
 show('全港账本 · 每航平均',`<p>${summary(p)}。点船名，查看申请的每一条可能路径。</p>`+
 table('船名 货物 选择 申请成本 平均净缴 处罚率',rows.map(d=>[
   link('entry'+d.i,(d.i+1)+' '+names[d.i]),goods[d.i%4],stamp(d),avg(d.cost),
   avg(d.actual.reduce((sum,b)=>sum+b.net*b.w,0)),per100(d.actual.reduce((sum,b)=>sum+(b.penalty?b.w:0),0))+'%'
 ]),chosen)+`<div class="inset">港口实收　通行费 ${avg(s.fees)} ＋ 罚款 ${avg(s.fines)} ＋ 申诉费 ${avg(s.filing)} − 赔偿 ${avg(s.payout)} ＝ <b>${avg(s.revenue)} 贝</b>。</div>
 <p>平均复检 ${avg(s.reviews)} 艘，赔给冒报者 ${avg(s.leakPay)} 贝。复检仍可能判错，所有获准改判的船都领赔偿。</p>
 <p class="hint">申请成本按假设申请时计算。平均净缴和处罚率按船长实际选择计算，含申诉后的最终结果。实收未扣除港口的人力成本。</p>${button('toOutcomes','查看判决')}`);
 for(const i of ships)bind('entry'+i,()=>{chosen=i;refresh();inspectShip()});
 bind('toOutcomes',outcomes);
}
function outcomes(){
 const s=current.stats,n=s.wrong+s.hit;
 show('判决去向 · 每百航平均',`<p>一航有两艘真药和六艘普通船。每百航共有 200 艘次真药、600 艘次普通船。下表显示最终结果。</p>`+
 table('实际货物 直接缴费 免单 最终受罚',[
   ['真药',100*(2-s.real),per100(s.waived),per100(s.wrong)],
   ['普通货物',100*(6-s.fake),per100(s.leak),per100(s.hit)]
 ])+`<div class="inset">${n?`每百航处罚 ${per100(n)} 艘次，其中 ${per100(s.wrong)} 艘次是真药，占 <b>${fraction(s.wrong,n)}</b>。`:'没有最终处罚，误罚占比无定义。'}${!s.real?'两艘药船都没申请，误罚数自然为零。':''}</div>
 <p>初检误判率 ${p.alarm}% 是申请的真药中被初判冒报的比例。误罚占比则要看最终受罚的船里有多少真药，跟有多少普通船冒报也有关系。</p>
 <p>百航复检 ${per100(s.reviews)} 艘次。晚到的药船有 ${per100(s.late)} 艘次，改判后晚到也计入。</p>
 <p class="hint">数字来自精确概率乘以 100，允许出现小数。此处没有随机模拟。</p>
 <div class="actions">${button('toLedger','全港账本')+button('toLab','三种制度对照')}</div>`);
 bind('toLedger',ledger);bind('toLab',lab);
}
function lab(){
 const rows=modes.map((_,j)=>run(change(p,j)).stats);
 show('同一罚款，三种制度',`<p>加罚 ${p.fine} 贝，改判赔 ${p.comp} 贝，初检误判 ${p.alarm}%，漏判 ${p.miss}%。点击制度可直接采用。</p>`+
 table('制度 真药申请 冒报 误罚 药船迟到',rows.map((s,j)=>[link('adopt'+j,modes[j].name),s.real+'/2',s.fake+'/6',per100(s.wrong),per100(s.late)]),p.mode)+
 `<p class="hint">前两项是每航的船数，后两项为每百航平均艘次。</p>
 <h3>免单最后给了谁？</h3>`+
 table('制度 真药获免 冒报获免 复检查验 赔偿支出',rows.map((s,j)=>[modes[j].name,per100(s.waived),per100(s.leak),per100(s.reviews),per100(s.payout)+' 贝']),p.mode)+
 `<p class="hint">此表各项均为每百航平均。获免指免付通行费，已付的申诉费不退。</p>
 <h3>切换实验</h3><div class="actions">${button('strong','加罚 40 贝')+button('abandon','加罚 46 贝')+button('rebound','改判赔 3 贝')}</div>
 <p class="hint">切换实验会恢复默认初检，退出挑战。前两组不赔偿，第三组加罚 6 贝。</p>
 ${link('toLimits','查看 49 档罚款区间')}`);
 for(const j of seq(3))bind('adopt'+j,()=>apply(change(p,j)));
 for(const [id,f,c] of [['strong',40,0],['abandon',46,0],['rebound',6,3]])
   bind(id,()=>{p=policy(f,p.mode,c);quest=-1;refresh();lab()});
 bind('toLimits',limits);
}
function limits(){
 const rows=scan(p);
 show('罚款区间 · 加罚 0 至 48 贝',`<p>目标是两艘真药都愿意申请，同时六艘普通船都如实缴费。保持初检设置与改判赔偿不变，逐档推演。</p>`+
 table('制度 真药都申请 无人冒报 两者兼顾',rows.map((r,j)=>[modes[j].name,ranges(r.truth),ranges(r.deterrence),
   r.both.length?link('min'+j,ranges(r.both)):'无解']),p.mode)+
 `<p class="hint">点最后一列可采用该制度中符合目标的最低加罚额。申请不等于最终成功免单。</p>
 <h3>每种制度的 49 档结果</h3>`+
 rows.map(r=>`<div class="spread"><b>${modes[r.mode].name}</b><span>${r.rows[p.fine].real} 艘真药申请 · ${r.rows[p.fine].fake} 艘冒报</span></div>
 <div class="track">${r.rows.map(x=>`<div style="flex:1;background:${x.real<2?'#a7442d':x.fake?'#e5a544':'#198174'};${x.fine===p.fine?'box-shadow:inset 0 0 0 2px #162c45':''}"></div>`).join('')}</div>`).join('')+
 `<p>从左至右，0 到 48 贝。金色仍有冒报，绿色两者兼顾，红色有真药退出。黑框为当前 ${p.fine} 贝。</p>${button('toLab','三种制度对照')}`);
 rows.forEach((r,j)=>{if(r.both.length)bind('min'+j,()=>apply({...p,mode:j,fine:r.both[0][0]}))});
 bind('toLab',lab);
}

function exam(){
 show('申诉庭委托 · '+done.filter(Boolean).length+' / 3',`<p>选择一关，回到庭上调整规则。初检按默认误判 20%、漏判 25% 计算。达标自动记下，调整初检退出挑战。</p>`+
 challenges.map((c,i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${c.title}</h3>${button('start'+i,'接手')}</div><p>${c.desc}</p></div>`).join(''));
 challenges.forEach((c,i)=>bind('start'+i,()=>{quest=i;apply({...c.start},i===2?1:0)}));
}
function guide(){
 show('玩法 · 申诉庭开庭',`<h3>第一步，看药船会不会申请</h3>
 <p>八艘船各自航行 18 分钟。两艘运急药的船可申请免除 14 贝通行费。普通船也能冒报。每份申请都查，多等 1 分钟。直接缴费无需查验和等待。</p>
 <p class="inset">先选「不受理」，把加罚调到 46 贝。看误罚数，再看还有几艘真药愿意申请。切到专家复检，谁会回来？</p>
 <h3>第二步，同案重审</h3>
 <p>初检若认定冒报，须缴 14 贝再加罚。受理申诉时，船长可交 2 贝申请一次复检。快速复检耗时 1 分钟，准确率 75%。专家复检耗时 3 分钟，准确率 90%。复检独立判断，改判后通行费和罚款全免、另付赔偿，申诉费不退。</p>
 <p>点「同案重审」查看一对签号下的结果。每次比较都先让船长根据规则选择，再看签号。同样的签号可能在不同制度下产生不同结果。</p>
 <h3>第三步，查账与挑战</h3>
 <p>点下方船名切换船长。每位船长把等待时间折成贝，选择期望成本最低的做法。天平左边是申请，右边是缴费，打平就缴费。只有急药设时限，青禾 21 分、晚星 22 分，恰好抵港也算准时。</p>
 <p>「百航」各项都是长期平均，每一航有八艘船。点「查看判决」区分误罚与无人申请，再试三道挑战。</p>
 <div class="actions">${button('tryStrong','试加罚 46 贝')+button('seeExam','打开挑战')}</div>`);
 bind('tryStrong',()=>{quest=-1;apply(policy(46),0)});bind('seeExam',exam);
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file;
 a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportData(){
 const data={version:1,names,goods:ships.map(i=>goods[i%4]),values,due,modes,paths,toll,trip,appealFee,unit,
   note:'船号 i 从 0 开始。cost 在船级决策、stats 中除 real 和 fake 外的指标、分支权重 w 均按 10000 倍记录。分支内金额与 cost 为实际贝数。benefit 以百分之一贝计，表示若初判冒报后申请复检的预期净收益。未开放申诉时不使用该值。',
   current,comparison:modes.map((_,j)=>run(change(p,j)).stats),scan:scan(p),chosen,ticket,example,
   hearings:modes.map((_,j)=>inspect(change(p,j),chosen,ticket))};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'appeal.json');
}
function poster(){
 const card=surface(1080,1120),a=surface(500,218);
 scene(a,current.ledger[chosen],0);useCanvas(card);
 function write(x,y,text,size,c=navy,align='left'){
   ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(text,x,y);
 }
 rect(0,0,1080,1120,navy);rect(24,24,1032,1072,gold);rect(28,28,1024,1064,'#fff0cc');
 write(62,104,'蓝印申诉庭',56);write(1014,99,`加罚 ${p.fine} 贝　改判赔 ${p.comp} 贝`,30,cedar,'right');
 ctx.imageSmoothingEnabled=false;ctx.drawImage(a,40,142,1000,436);
 write(65,641,'同一罚款，三种制度',35);
 write(1014,636,`初检误判 ${p.alarm}% · 漏判 ${p.miss}%`,25,cedar,'right');
 const cols=[76,348,527,706,914];
 function row(y,values,color){
   values.forEach((v,i)=>write(cols[i],y,v,28,color,i?'center':'left'));
 }
 rect(54,676,972,60,navy);row(717,['规则','真药申请','普通船冒报','百航误罚','百航药船迟到'],ivory);
 modes.forEach((m,j)=>{
   const s=run(change(p,j)).stats;
   rect(54,737+64*j,972,62,j===p.mode?'#b5e4c8':'#f8deac');
   row(780+64*j,[m.name,s.real+'/2',s.fake+'/6',per100(s.wrong),per100(s.late)],j===p.mode?'#05564d':navy);
 });
 write(67,985,'申请和冒报按每航船数计。误罚和迟到按每百航平均艘次计。',25);
 write(67,1046,'INSTANT CREATIVE LAB     /     31     ·     双湾港',22,cedar);
 card.toBlob(blob=>download(blob,'appeal.png'));
}
mount();
for(const [id,fn] of Object.entries({close:hide,options,inspect:inspectShip,trial,ledger,outcomes,lab,limits,exam,help:guide,
   reset:()=>{quest=-1;ticket=[9,82];example=true;apply(policy(),0)},json:exportData,poster}))bind(id,fn);
refresh();motion();document.body.dataset.ready='yes';
