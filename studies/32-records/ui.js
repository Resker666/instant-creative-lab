const $=id=>document.getElementById(id);
const button=(id,s,cls='')=>`<button id="${id}" class="${cls}">${s}</button>`;
const link=(id,s)=>button(id,s,'link');
const primary=(id,s)=>button(id,s,'primary');
function table(head,rows,mark=-1){
 return '<table><thead><tr>'+head.split(' ').map(s=>`<th>${s}</th>`).join('')+'</tr></thead><tbody>'+
   rows.map((r,i)=>`<tr class="${i===mark?'mark':''}">${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')+'</tbody></table>';
}
function show(title,html){
 pause();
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


const key='tide-records-32-v1',bind=(id,fn)=>$(id).onclick=fn;
const fmt=(v,n=2)=>String(Number(v.toFixed(n))),pct=v=>fmt(v*100)+'%';
const signed=x=>x>1e-8?'+'+fmt(x):fmt(x);
const two=v=>String(v).padStart(2,'0');
const badge=(k,q=p)=>k<0?'旧签':!k?'无签':q.mode===1?'红签余'+k+'潮':'红签';
const fixName=q=>q.fix?'第 '+q.fix+' 潮':'未安排';
const nameBook=()=>book.every((r,j)=>r.every((x,i)=>x===example[j][i]))?'示例签册':manual?'自选签册':'随机签册';
const result=r=>r.reversed?'撤罚':r.penalty?(fraud(p,r.i)?'查获':'误罚'):(fraud(p,r.i)?'漏判':'通过');
const logText=r=>captain(p,r.i)+' · '+result(r);
const labels=['有旧案','无旧案'],sides=['marked','clean'];
let manual=false,p=policy(),book=example,tick=2,quest=-1,done=[false,false,false];
let actual,mean,timer=null,lastFrame=0;
try{
 const g=JSON.parse(localStorage.getItem(key));
 if(g&&typeof g.manual==='boolean'&&validPolicy(g.p)&&validBook(g.book)&&valid(g.tick,0,11)&&valid(g.quest,-1,2)&&
    Array.isArray(g.done)&&g.done.length===3&&g.done.every(b=>typeof b==='boolean')){
   ({p,book,tick,quest,done,manual}=g);
 }
}catch{}
function save(){
 try{
   localStorage.setItem(key,JSON.stringify({p,book,tick,quest,done,manual}));
   $('save').textContent='已存本机';
 }catch{$('save').textContent='仅本页'}
}
function pause(){
 clearInterval(timer);timer=null;$('play').textContent='播放';
}
function seek(j){
 tick=j;
 for(const [k,key] of sides.entries()){
   const r=actual[key].log[j];
   $('prob'+k).textContent='青禾受查概率 '+r.prob+'%';
   const style=r.penalty&&!fraud(p,r.i)?'bad':r.reversed||fraud(p,r.i)?'special':'';
   $('conclusion'+k).innerHTML=`<span class="${style}">${logText(r)}</span>`;
 }
 $('prev').disabled=!tick;$('next').disabled=tick===11;
 $('clock').innerHTML=`第 ${tick+1} / 12 潮　<small>${nameBook()}</small>`;
 for(const i of days)selected('t'+i,j===i);
 paint(lastFrame/1000);save();
}
function play(){
 if(timer){pause();return}
 if(tick===11)seek(0);
 $('play').textContent='暂停';
 timer=setInterval(()=>{seek(tick+1);if(tick===11)pause()},1150);
}
function paint(t){
 renderBay($('left'),p,actual.marked.log[tick],t);
 renderBay($('right'),p,actual.clean.log[tick],t);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function frame(t){
 if(reduced.matches)return;
 if(t-lastFrame>=70&&!document.hidden&&!$('modal').open){lastFrame=t;paint(t/1000)}
 requestAnimationFrame(frame);
}
function motion(){if(reduced.matches)paint(0);else requestAnimationFrame(frame)}
reduced.onchange=motion;
function apply(q,j=tick){
 p=q;tick=j;hide();refresh();
}
function mount(){
 useCanvas($('seal'));rect(3,3,41,41,midnight);rect(5,5,37,37,honey);
 rect(7,7,33,33,wood);rect(9,8,30,30,ivory);rect(10,10,27,26,'#53758a');
 rect(11,10,4,26,'#274965');rect(18,14,15,3,honey);rect(18,19,12,2,ivory);
 riskSeal(30,26);
 $('modes').innerHTML=modes.map((m,j)=>button('mode'+j,m)).join('');
 modes.forEach((_,j)=>bind('mode'+j,()=>apply({...p,mode:j})));
 $('dials').innerHTML=dial('focus','红签优先率',10,'')+dial('fix','旧案更正',12,'');
 activate('focus',n=>{p={...p,focus:50+n*5};refresh()});
 activate('fix',n=>{p={...p,fix:n};refresh()});
 $('strip').innerHTML=days.map(j=>button('t'+j,'')).join('');
 for(const j of days)bind('t'+j,()=>{pause();seek(j)});
 bind('prev',()=>{pause();seek(tick-1)});bind('next',()=>{pause();seek(tick+1)});
 bind('play',play);bind('review',()=>apply({...p,review:!p.review}));
 bind('other',()=>{quest=-1;apply({...p,other:!p.other})});
}
function refresh(){
 pause();actual=replay(p,book);mean=expected(p);
 for(const j of days){
   const rows=sides.map(x=>actual[x].log[j]),el=$('t'+j);
   const tags=rows.map(r=>`<i class="${r.i===0?(r.penalty?'err':'hit'):''}"></i>`).join('');
   el.innerHTML=`${j+1}<span class="marks">${tags}</span>`;
   el.title=`第${j+1}潮，有旧案${logText(rows[0])}，无旧案${logText(rows[1])}`;
   el.setAttribute('aria-label',el.title);
 }
 modes.forEach((_,j)=>selected('mode'+j,p.mode===j));
 setDial('focus',(p.focus-50)/5);setDial('fix',p.fix);
 $('focusVal').textContent=p.focus+'%';$('fixVal').textContent=fixName(p);
 $('focus').setAttribute('aria-valuetext',p.focus+'%');$('fix').setAttribute('aria-valuetext',fixName(p));
 $('review').textContent='复核新罚 · '+(p.review?'开':'关');selected('review',p.review);
 $('other').textContent=p.other?'对船 · 松塔冒报':'对船 · 晚星如实';selected('other',p.other);
 const a=actual.marked.totals,b=actual.clean.totals;
 $('stats').innerHTML=table('指标 有旧案 无旧案 相差',[
   ['本册受查',a.checks,b.checks,signed(a.checks-b.checks)],
   ['平均受查',fmt(mean.marked.checks),fmt(mean.clean.checks),signed(mean.gap)],
   ['平均新误罚',fmt(mean.marked.errors),fmt(mean.clean.errors),signed(mean.marked.errors-mean.clean.errors)]
 ],1);
 $('remark').innerHTML=p.other?`松塔平均查获 <b>${fmt(mean.marked.found)} / ${fmt(mean.clean.found)}</b> 次`:
    `青禾被多查的概率 <b>${pct(mean.more)}</b>`;
 $('goal').hidden=quest<0;
 if(quest>=0){
   const c=tasks[quest],ok=meets(quest,p,mean);
   if(ok)done[quest]=true;
   $('goal').innerHTML=`<b class="${ok?'pos':'neg'}">${ok?'已达成':'挑战'} · ${c.title}</b>　${c.text} ${link('leave','退出挑战')}`;
   bind('leave',()=>{quest=-1;refresh()});
 }
 seek(tick);
}

function slips(){
 const rows=sides.map(k=>actual[k].log[tick]),draw=book[tick];
 const fields=['青禾开查前',captain(p,1)+'开查前','青禾受查概率','查验船只','初检签','复核签','本潮判决','青禾查后',captain(p,1)+'查后'];
 const cols=rows.map(r=>[badge(r.before[0]),badge(r.before[1]),r.prob+'%',captain(p,r.i),
   `${two(draw[r.i+1])} / ${initialRate(p,r.i)}`,r.appeal?`${two(draw[3+r.i])} / ${overturn(p,r.i)}`:'—',
   result(r),badge(r.after[0]),badge(r.after[1])]);
 show('第 '+(tick+1)+' 潮 · 查签',`<p class="inset">共用抽船签 <b>${two(draw[0])}</b>。签号小于青禾受查概率的百分数就查青禾，否则查${captain(p,1)}。</p>`+
 table('项目 有旧案 无旧案',fields.map((f,j)=>[f,cols[0][j],cols[1][j]]),6)+
 `<p class="note">初检与复核列出「签号 / 门槛」。签号小于门槛，初检判罚，复核则撤罚。两船各有独立签号。横线表示未复核。</p>
 ${p.fix===tick+1?'<p>本潮抽签前已更正起初的误罚。后续独立产生的处罚仍保留。</p>':''}
 <div class="actions">${button('minus','上一潮')+primary('edit','改这潮的签')+button('plus','下一潮')}</div>`);
 $('minus').disabled=tick===0;$('plus').disabled=tick===11;
 bind('minus',()=>{seek(tick-1);slips()});bind('plus',()=>{seek(tick+1);slips()});bind('edit',edit);
}
function edit(){
 const copy=book[tick].slice(),other=captain(p,1);
 const titles=['抽船签','青禾初检',other+'初检','青禾复核',other+'复核'];
 show('修改第 '+(tick+1)+' 潮的签',`<p>签号范围 00 至 99。只改这一潮，两本档案共用。之后的抽查可能因此改变，概率平均值保持不变。</p>`+
 titles.map((s,i)=>dial('slip'+i,s,99,'')).join('')+
 `<div class="actions">${button('back','返回查签')+primary('change','应用并重算')}</div>`);
 copy.forEach((x,i)=>{
   const id='slip'+i;
   setDial(id,x);
   activate(id,n=>{copy[i]=n;setDial(id,n)});
 });
 bind('back',slips);bind('change',()=>{manual=true;book=book.map((a,j)=>tick===j?copy:a);refresh();slips()});
}
function logBook(){
 const {marked:a,clean:b}=actual;
 show('十二潮航志 · '+nameBook(),`<p>点潮次看抽船、初检和复核的签号。「差」为截至该潮，青禾在有旧案一侧多受查的次数。</p>`+
 table('潮 抽船签 有旧案 无旧案 差',days.map(j=>[
   link('log'+j,'第 '+(j+1)+' 潮'),two(book[j][0]),logText(a.log[j]),logText(b.log[j]),
   signed(a.log[j].totals.checks-b.log[j].totals.checks)
 ]),tick)+
 `<p class="note">当前签册是一次经历。重新抽签保留规则，恢复示例只换回原来的签册。每册内的两本档案共用所有签号。</p>
 <div class="actions">${button('sample','恢复示例')+primary('redraw','重新抽签')}</div>`);
 for(const j of days)bind('log'+j,()=>{seek(j);slips()});
 bind('sample',()=>{manual=false;book=example;apply(p,2)});bind('redraw',randomize);
}
function randomize(){manual=false;book=drawBook();apply(p,0)}
function allStats(){
 const {marked:a,clean:b}=mean;
 const list=[['青禾受查','checks'],['青禾新误罚','errors'],['全港误罚','wrong'],['全港复核','reviews']];
 if(p.other)list.push(['查获冒报','found'],['未查获冒报','missed']);
 show('全港统计 · 十二潮合计',`<p>${p.other?'青禾每潮如实，松塔每潮冒报。':'青禾和晚星每潮都如实。'}每潮查一艘。第 0 潮的旧误罚不计入新处罚。</p>
 <h3>所有可能签册的概率平均值</h3>`+
 table('项目 有旧案 无旧案 相差',list.map(([label,k])=>[label,fmt(a[k]),fmt(b[k]),signed(a[k]-b[k])]))+
 `<h3>这一册实际发生的次数</h3>`+
 table('项目 有旧案 无旧案 相差',list.map(([label,k])=>{
   const x=actual.marked.totals[k],y=actual.clean.totals[k];
   return [label,x,y,signed(x-y)];
 }))+
 `<p class="inset">${p.other?'青禾每多查一次，松塔就少查一次。有旧案时查获 '+fmt(a.found)+' 次，未查获 '+fmt(a.missed)+' 次。未查获包括没查到这艘船、漏判或复核错放。':'两位船长都诚实且误判率相同。十二个名额不变，全港平均新增误罚不随分配变化。改变的是谁承担这些处罚。'}</p>
 <div class="actions">${button('toLog','看航志')+button('toLab','对照制度')}</div>`);
 bind('toLog',logBook);bind('toLab',lab);
}
function distribution(){
 const max=Math.max(...mean.dist.map(x=>x.w));
 show('一次旧误罚，青禾多查几次？',`<p class="inset">有旧案减去无旧案，平均相差 <b>${signed(mean.gap)} 次</b>。青禾在十二潮里被多查的概率是 <b>${pct(mean.more)}</b>。</p>`+
 mean.dist.map(({gap,w})=>`<div class="hist"><span>${signed(gap)} 次</span><div><b style="width:${w*100/max}%;background:${gap>0?'#a93c2d':'#126f6c'}"></b></div><em>${w<.00005?'&lt;0.01%':pct(w)}</em></div>`).join('')+
 `<p class="note">横条按各结果的概率成比例绘制。当前签册相差 ${signed(actual.marked.totals.checks-actual.clean.totals.checks)} 次。平均值对全部签号按概率求和，不依赖这一册。</p>
 <div class="actions">${button('curve','逐潮概率')+button('toAll','全港统计')}</div>`);
 bind('curve',curve);bind('toAll',allStats);
}
function curve(){
 show('青禾受查概率 · 逐潮平均',`<p>平均时包含此前可能出现的所有历史。主画面则只看当前这册签已经形成的红签状态。</p>`+
 table('潮 有旧案 无旧案 累计多查',mean.curve.map(r=>[r.day,pct(r.aRate),pct(r.bRate),signed(r.gap)]),tick)+
 `<p class="note">${p.fix?'第 '+p.fix+' 潮开查前更正旧案。后续由新误罚造成的差异仍可能保留。':'旧案未安排更正。'}概率和次数分别四舍五入。</p>${button('back','看次数分布')}`);
 bind('back',distribution);
}
function settings(){
 const q={...p};
 show('查验设置',`<p>青禾每潮都如实申报。选择另一艘船是否冒报，再调整诚实船被抽中后初检误判的概率。</p>
 <div class="actions">${button('trueBoat','晚星 · 始终如实')+button('falseBoat','松塔 · 始终冒报')}</div>
 ${dial('alarm','初检误判率',8,'')}
 <p>松塔冒报，初检识破率固定为 75%。开启复核后，本潮每个初判处罚都自动复核。真误罚有 90% 撤销，真实冒报有 10% 被错放。</p>
 <p class="note">这些参数对两本档案同时生效。应用后退出挑战，保留当前签册。</p>
 <div class="actions">${button('defaults','默认查验')+primary('apply','应用设置')}</div>`);
 function mark(){
   selected('trueBoat',!q.other);selected('falseBoat',q.other);setDial('alarm',q.alarm/5);
   $('alarmVal').textContent=q.alarm+'%';$('alarm').setAttribute('aria-valuetext',q.alarm+'%');
 }
 mark();activate('alarm',n=>{q.alarm=n*5;mark()});
 bind('trueBoat',()=>{q.other=false;mark()});bind('falseBoat',()=>{q.other=true;mark()});
 bind('defaults',()=>{q.other=false;q.alarm=20;mark()});
 bind('apply',()=>{quest=-1;apply(q)});
}

function comparisons(q){
 const options=[
   ['当前规则',q],['等概率抽查',{...q,focus:50}],['长期留签',{...q,mode:0}],['三潮到期',{...q,mode:1}],
   ['查清摘签',{...q,mode:2}],['复核新罚',{...q,review:true}],['立即更正',{...q,fix:1}]
 ];
 return options.map(([name,rule])=>({name,rule,avg:expected(rule)}));
}
function lab(){
 const rows=comparisons(p);
 show('对照 · 一次只换一条规则',`<p>${modes[p.mode]}，红签优先率 ${p.focus}%，旧案${fixName(p)}，${p.review?'复核新罚':'不复核新罚'}。点行名采用规则。每行只改变名称所指的设置。</p>`+
 table('规则 有案查 无案查 多查 新误罚',rows.map(({name,avg:r},j)=>[
   j?link('case'+j,name):name,fmt(r.marked.checks),fmt(r.clean.checks),signed(r.gap),fmt(r.marked.errors)
 ]),0)+`<p class="note">表中都是青禾在十二潮里的平均次数。新误罚按有旧案一侧统计。</p>
 <h3>三个固定实验</h3><div class="actions">${button('experiment0','只复核新罚')+button('experiment1','迟一潮更正')+button('experiment2','松塔冒报')}</div>
 <p>① 都如实时，长期留签，复核能减少新误罚。晚星更难挂上红签，青禾那条旧红签的相对影响反而持续更久。</p>
 <p>② 固定示例里，试着把更正从第 3 潮推迟到第 4 潮。第三潮的误罚能否随之撤销？</p>
 <p>③ 换成总在冒报的松塔，比较有旧案和无旧案时平均漏掉多少次冒报。</p>
 <p class="note">固定实验会重置签册和规则、退出挑战。</p>
 <div class="actions">${button('toCurve','逐潮概率')+button('toDeadlines','更正时机')}</div>`);
 rows.forEach(({rule},j)=>{if(j)bind('case'+j,()=>apply(rule))});
 [policy(90,0,true),policy(90,0,false,3),policy(90,0,false,0,true)].forEach((q,j)=>bind('experiment'+j,()=>{
   quest=-1;manual=false;book=example;apply(q,2);
 }));
 bind('toCurve',curve);bind('toDeadlines',deadlines);
}
function deadlines(){
 const rows=seq(13).map(fix=>{
   const q={...p,fix},e=expected(q),r=replay(q,book);
   return [link('when'+fix,fixName(q)),signed(r.marked.totals.checks-r.clean.totals.checks),signed(e.gap),pct(e.more)];
 });
 show('更正旧案的时机',`<p>在指定潮次抽签前更正最初的旧误罚。每栏都比较青禾有旧案与无旧案时的抽查次数。后来的处罚要另行处理。</p>`+
 table('开查前 本册多查 平均多查 多查概率',rows,p.fix)+
 `<p class="note">点潮次采用该时机。如果原签已失效，或者已被新罚续上，纠正旧案不再改变当前红签。</p>${button('back','制度对照')}`);
 rows.forEach((_,i)=>bind('when'+i,()=>apply({...p,fix:i},Math.max(0,i-1))));bind('back',lab);
}
function exam(){
 show('档案馆委托 · '+done.filter(Boolean).length+' / 3',`<p>目标按十二潮概率平均值判定，换一册签不影响成绩。接手后恢复本关起始规则，诚实船初检误判率 20%。达标自动保存。</p>`+
 tasks.map((c,i)=>`<div class="challenge"><div class="spread"><h3>${done[i]?'✓ ':''}${c.title}</h3>${button('start'+i,'接手')}</div><p>${c.text}</p></div>`).join(''));
 tasks.forEach((c,i)=>bind('start'+i,()=>{quest=i;apply({...c.start},2)}));
}
function guide(){
 show('玩法 · 同一片海，两本档案',`<h3>先点第 3 潮，再看「查签」</h3>
 <p>青禾始终诚实。左侧有一条第 0 潮的旧误罚，右侧没有。开局除此之外完全相同。两边左船都是青禾，右船默认是诚实的晚星，也可换成总在冒报的松塔。</p>
 <p>每潮两船必查一艘，灯塔照向被查船。红色叹号是开查前的红签。只有一艘挂签时，按「红签优先率」查它。两艘同色就各占一半。</p>
 <p class="inset">默认签册中，把「旧案更正」调到第 3 潮，再改成第 4 潮。两次都只撤掉第 0 潮旧案，后果却不同。</p>
 <h3>下一潮怎么抽？</h3>
 <p>最终受罚才挂红签。长期留签会一直保留。三潮到期只影响之后三潮，新罚重新计时。查清摘签会在该船下次受查且最终无罚时清除红签。摘签只改变今后抽查，不抹去既往经历。</p>
 <p>「复核新罚」自动复核每一次新处罚，不处理旧案。误罚时有 90% 撤销，真冒报时有 10% 被错放。初检误判率可在「查验设置」调整。</p>
 <h3>如何读表</h3>
 <p>数字下或右侧的两条色标，上条为有旧案，下条为无旧案。灰色查另一艘，绿色查青禾未罚，橙色查青禾且误罚。点「航志」看文字明细。</p>
 <p>每册预先给十二潮各抽五个签号，两本档案共用。示例签册专为展示分歧编排，换一册签可随机重试。平均值把签号视为独立均匀抽取，按所有路径的概率计算。</p>
 <div class="actions">${button('toSlips','看本潮签号')+button('toExam','接手委托')}</div>`);
 bind('toSlips',slips);bind('toExam',exam);
}
function download(blob,file){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file;
 a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportData(){
 const data={version:1,p,modes,tide:tick+1,source:nameBook(),book,actual,mean,comparison:comparisons(p),
   note:'marked 为有旧案，clean 为无旧案。book 每行依次是抽船、青禾初检、对船初检、青禾复核、对船复核。船号 i 从 0 开始。负号代表初始旧签，绝对值在三潮规则中为余下有效潮数。prob 为百分数，w、more 和逐潮平均受查率为 0 至 1。'};
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'records.json');
}
function poster(){
 const a=surface(400,160),card=surface(1080,1050),ctxCard=card.getContext('2d');
 useCanvas(card);
 function write(x,y,text,size,color=midnight,align='left'){
   ctxCard.textAlign=align;ctxCard.fillStyle=color;ctxCard.font='bold '+size+'px system-ui';ctxCard.fillText(text,x,y);
 }
 rect(0,0,1080,1050,midnight);rect(20,20,1040,1010,honey);rect(24,24,1032,1002,'#fff0ca');
 write(60,96,'潮痕档案馆',53);write(1014,92,`第 ${tick+1} 潮　·　${nameBook()}`,31,wood,'right');
 rect(46,131,988,310,midnight);rect(47,132,490,53,wood);rect(543,132,490,53,'#125456');
 for(const [j,k] of sides.entries()){
   const r=actual[k].log[tick],x=47+496*j;
   write(x+18,168,labels[j],27,ivory);write(x+472,168,'青禾受查概率 '+r.prob+'%',25,ivory,'right');
   renderBay(a,p,r,0);
   ctxCard.imageSmoothingEnabled=false;ctxCard.drawImage(a,x,186,490,196);
   write(x+245,420,logText(r),27,ivory,'center');
 }
 write(61,498,'青禾的十二潮',36);write(1014,495,`${modes[p.mode]}　·　红签优先率 ${p.focus}%`,27,wood,'right');
 write(61,547,`对船${captain(p,1)}${p.other?'冒报':'如实'}　初检误判 ${p.alarm}%　${p.review?'复核新罚':'不复核新罚'}　旧案更正　${fixName(p)}`,25);
 const cols=[78,496,706,930];
 function row(y,values,c){
   ctx=ctxCard;
   values.forEach((v,i)=>write(cols[i],y,v,29,c,i?'center':'left'));
 }
 ctx=ctxCard;rect(54,576,972,60,midnight);
 row(616,['抽查与误罚','有旧案','无旧案','差值'],ivory);
 const one=actual.marked.totals,two=actual.clean.totals;
 const rows=[['本册受查',one.checks,two.checks],['平均受查',mean.marked.checks,mean.clean.checks],['平均新增误罚',mean.marked.errors,mean.clean.errors]];
 rows.forEach(([title,x,y],i)=>{
   rect(54,638+i*65,972,63,i===1?'#afe7ce':'#f6daa9');
   row(680+i*65,[title,fmt(x),fmt(y),signed(x-y)],midnight);
 });
 write(62,893,`两本档案共用签号。青禾因旧案被多查的概率为 ${pct(mean.more)}。`,27);
 write(62,945,'平均值按所有可能的签册计算，旧误罚不计入新增误罚。',25);
 write(62,992,'INSTANT CREATIVE LAB     /     32     ·     双湾港',22,wood);
 card.toBlob(blob=>download(blob,'records.png'));
}
function reset(){
 quest=-1;manual=false;book=example;apply(policy(),2);
}
mount();
for(const [id,fn] of Object.entries({close:hide,rolls:slips,log:logBook,all:allStats,dist:distribution,
  exam,lab,options:settings,help:guide,reset,random:randomize,json:exportData,poster}))bind(id,fn);
refresh();motion();document.body.dataset.ready='yes';
