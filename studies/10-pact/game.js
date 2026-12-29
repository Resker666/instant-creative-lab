const $=id=>document.getElementById(id);
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const KEY='coast.pact.v1',reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let s=fresh(),mem=remember(s),focusId=0,detailMode=false,emotion='calm',current='',selected=[];
let saved=true,timer,sceneTime=0,lastDraw=-1000;
function store(){
 try{localStorage.setItem(KEY,JSON.stringify({game:s,focusId}));saved=true}catch{saved=false}
}
function load(){
 try{
   const data=JSON.parse(localStorage.getItem(KEY));
   const state=restore(data?.game);
   if(state){s=state;focusId=ids.includes(data.focusId)?data.focusId:0}
 }catch{saved=false}
}
function tell(text){
 $('message').textContent=text;$('message').hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>$('message').hidden=true,2650);
}
function thumbnail(i){
 const sprite=surface(110,136),a=surface(86,86);
 portrait(sprite,i);
 useCanvas(a);ctx.fillStyle=['#ed9950','#cf7549','#478094','#94718b'][i];ctx.fillRect(0,0,86,86);
 ctx.drawImage(sprite,-12,-5);a.setAttribute('aria-hidden','true');return a;
}
function add(parent,markup,fn,cls='',id=''){
 const b=document.createElement('button');
 if(id)b.id=id;b.className=cls;b.innerHTML=markup;b.onclick=fn;
 $(parent).append(b);return b;
}
function answer(id,text,fn,style='option'){
 add('answers',text+(style==='plain'?'':icon('go')),fn,style,id);
}
function show(i){
 focusId=i;detailMode=false;render();
}
function ending(){return over(s)&&!s.receipt}
function capacity(){return helperFor(mem)===null?1:2}
function goods(i){return cast[i].items[item(mem[i])]}
function lastMail(i){return mem[i].events.filter(e=>e.day===s.days.length)}
function badges(i){
 const m=mem[i];
 if(ending())return m.stage?icon('light'):'';
 if(s.receipt)return lastMail(i).length?icon('envelope'):'';
 if(s.today[i]===1)return '✓';
 if(s.today[i]===2)return '–';
 if(m.debt)return '!';
 if(m.friend&&!m.helped)return icon('heart');
 if(m.stage===2)return '';
 return icon('envelope');
}
function drawFaces(){
 $('visitors').replaceChildren();
 for(const i of ids){
   const b=add('visitors',person(i),()=>show(i),'person','npc'+i);b.prepend(thumbnail(i));
   b.setAttribute('aria-pressed',i===focusId);b.setAttribute('aria-label',person(i));
   const badge=badges(i);
   if(badge){const node=document.createElement('span');node.className='badge';node.innerHTML=badge;b.append(node)}
 }
}
function choose(choice){
 if(!decide(s,focusId,choice))return;
 detailMode=false;render();
}
function another(){
 const open=ids.map(j=>(j+focusId+1)%4);
 const i=open.find(i=>!s.today[i]&&mem[i].stage<2&&!mem[i].debt);
 if(i===undefined||i===focusId)plan();else show(i);
}
function talk(){
 const i=focusId,m=mem[i],p=cast[i],mood=meeting(i,m);
 let speech=mood.speech,hint='';
 const count=s.today.filter(k=>k===1).length;
 const open=()=>{selected=pending(s,mem).includes(i)?[i]:[];plan(true)};
 emotion='calm';
 if(detailMode){
   speech=p.why;hint='听故事不消耗时间。';
   answer('again','回到刚才的话',()=>{detailMode=false;render()},'primary');
   answer('recall','翻看这段记忆',()=>openBook(i));
 }else if(s.today[i]===1){
   speech='那就说好了。今晚我在'+p.place+'的码头等你，记得把'+goods(i)+'带来。';
   hint=count>capacity()?'答应了 '+count+' 件，今晚只能送 '+capacity()+' 件。离港前请选好航线。':'已答应 '+count+' 件，今晚能送 '+capacity()+' 件。离港后才算送达。';
   answer('plan','安排今晚的航线',open,'primary');answer('another','再听听其他人',another);
   emotion='happy';
 }else if(s.today[i]===2){
   speech='好，今晚我就不去等船了。谢谢你先告诉我。';
   hint='婉拒不会留下欠单。';answer('another','问问下一位',another,'primary');
   answer('plan','查看今晚航线',()=>plan());
 }else if(m.debt){
   emotion='sad';hint='补送会占用一个船位。补上之后，对方仍会记得那次迟到。';
   answer('repair','补送'+goods(i),open,'primary');
   answer('recall','看那晚发生了什么',()=>openBook(i));
   answer('another','先问问别人',another,'plain');
 }else if(m.stage===2){
   emotion='happy';hint=mood.state==='offer'?'今晚可多送一件。每位朋友只帮一次。':'点头像可以找另一位岛民。';
   answer('another','再听听其他人',another,'primary');answer('recall','翻开记忆簿',()=>openBook(i));
 }else{
   hint=count>=capacity()?'今晚的船位已经有约，再答应可能失约。':'今晚可送 '+capacity()+' 件。点头像也可以先听别人的请求。';
   answer('promise','答应送'+goods(i),()=>choose(1),'primary');
   answer('why','问问这件事的来由',()=>{detailMode=true;render()});
   answer('decline','坦白说，今晚去不了',()=>choose(2),'plain');
 }
 $('speech').textContent=speech;$('hint').textContent=hint;
}
function receipt(){
 const i=focusId,p=cast[i],events=lastMail(i),e=events[0],day=s.days.length;
 let speech='今晚没有新的回信。',title='港口夜话';
 emotion='calm';
 if(e){
   if(e.type==='assist'){
     title='朋友的回信';speech='我跑了一趟'+place(e.to)+'，亲手把东西交给'+person(e.to)+'了。你也早点休息吧。';emotion='happy';
   }else if(e.type==='decline'){
     title='下回再约';speech='你说了今晚来不了，我就早早收了摊。下回出海记得来看看我。';
   }else if(e.type==='miss'){
     title='等不到的船';speech='潮都退了，我还在找那面红帆。你明明答应送来'+p.items[e.item]+'的。';emotion='sad';
   }else{
     title=e.type==='kept'?'如约送达':'补送到了';
     const via=e.helper===null?'':person(e.helper)+'替你把东西送到了。';
     speech=via+(e.type==='late'?'第 '+e.promised+' 晚的约定，今天总算补上了。':'')+p.result[e.item];
     if(mem[i].friend&&!over(s))speech+=' 下次我也能替你跑一趟。';
     emotion='happy';
   }
 }else if(!s.days.at(-1).route.length)speech='今晚没有卸货的声音。远处的浪一层一层漫过石阶。';
 $('tag').textContent=e?p.name:'码头';
 $('relation').innerHTML=icon('envelope')+'第 '+day+' 晚　·　'+title;
 $('speech').textContent=speech;
 const senders=ids.filter(k=>lastMail(k).length);
 $('hint').textContent=senders.length?'今晚收到 '+senders.length+' 封回信，点头像可分别查看。':'没有收到新的回信。';
 answer('next',over(s)?'去看灯会':'迎接第 '+(day+1)+' 晚',()=>{
   next(s);
   if(over(s)){show(i);return}
   const due=ids.find(k=>mem[k].debt);
   show(due??(mem[i].stage===2?ids.find(k=>mem[k].stage<2)??i:i));
 },'primary');
 if(senders.length>1)answer('moreMail','再读一封回信',()=>show(senders[(senders.indexOf(i)+1)%senders.length]));
 else answer('recall','查看记忆簿',()=>openBook(i));
}
function finale(){
 const [title,words]=closing(mem),i=focusId;
 $('tag').textContent=title;
 $('relation').innerHTML=icon('light')+'灯会之夜　·　'+person(i)+'的留字';
 $('speech').textContent=words+'「'+cast[i].sign+'」';
 $('hint').textContent='点亮 '+mem.filter(m=>m.stage).length+' 座岛，结交 '+mem.filter(m=>m.friend).length+' 位朋友。点头像切换明信片。';
 emotion=mem[i].debt?'sad':mem[i].stage?'happy':'calm';
 answer('card','收藏'+person(i)+'的明信片',()=>card(i),'primary');
 answer('recall','回看七晚记忆',()=>openBook(i));
 answer('replay','重新开始',confirmNew,'plain');
}
function render(){
 mem=remember(s);store();
 const p=cast[focusId],m=mem[focusId];
 $('day').textContent=ending()?'灯会之夜':'第 '+night(s)+' / 7 晚';
 $('flames').innerHTML=mem.map(x=>'<svg class="'+(x.stage?'':'off')+'"><use href="#light"/></svg>').join('');
 $('flames').setAttribute('aria-label','已点亮 '+mem.filter(x=>x.stage).length+' 座岛');
 $('sail').hidden=s.receipt||over(s);
 $('sail').innerHTML=icon('boat')+'出航'+(pending(s,mem).length?' '+pending(s,mem).length:'');
 $('answers').replaceChildren();
 $('tag').style.backgroundColor=p.color;$('tag').textContent=p.name;
 $('relation').innerHTML=p.place+'　·　'+p.role+'　'+icon('heart')+status(m);
 if(ending())finale();else if(s.receipt)receipt();else talk();
 drawFaces();paint();
}
function paint(){
 const n=mem.filter(m=>m.stage).length;
 scenery($('harbor'),sceneTime,s.receipt||ending(),n);
 portrait($('portrait'),focusId,sceneTime,emotion);
 $('portrait').style.translate='0 '+Math.round(atTime(sceneTime,2.33)*2)+'px';
}
function animate(now){
 if(!document.hidden&&!current&&now-lastDraw>94){
   sceneTime+=Math.min(120,now-lastDraw)/1000;lastDraw=now;paint();
 }
 requestAnimationFrame(animate);
}
function modal(kind,title,body){
 current=kind;
 $('content').innerHTML='<h2 id="title">'+title+'</h2>'+body;
 if(!$('sheet').open)$('sheet').showModal();
 $('sheet').scrollTop=0;
}
function closeSheet(){
 $('sheet').close();current='';
}
function plan(preselect=false){
 if(over(s)||s.receipt)return;
 const candidates=pending(s,mem),friend=helperFor(mem);
 if(!preselect)selected=candidates.length===1?candidates.slice():[];
 modal('plan','第 '+night(s)+' 晚 · 安排航线',
   '<p>红帆号能去一座岛。'+(friend===null?'':person(friend)+'这晚愿意代送第二件。')+(candidates.length>1?'点货物选中，再点一次取消。':'')+'</p>'+
   '<div id="slots"></div><p id="warning" role="status"></p><small id="routeHint"></small>'+
   '<div class="row"><button id="cancel" class="option">回码头</button><button id="depart" class="primary"></button></div>');
 if(!candidates.length)$('slots').textContent='还没有要送的东西。可以回去接下请求，也可以让这一晚过去。';
 function refreshPlan(){
   const missed=candidates.filter(i=>!selected.includes(i)&&s.today[i]===1);
   $('warning').textContent=missed.length?'你将对'+missed.map(person).join('、')+'失约。'+(night(s)<7?'日后可以补送。':'这是最后一晚。'):'';
   $('routeHint').textContent=selected.length?'红帆号 → '+place(selected[0])+
     (selected.length===2?'　'+person(friend)+' → '+place(selected[1]):''):'没有选中货物。空船离港也会过去一晚。';
   $('depart').textContent=selected.length?'确认送出 '+selected.length+' 件':'空船离港';
   for(const i of candidates){
     const j=selected.indexOf(i),b=$('slot'+i);
     b.setAttribute('aria-pressed',j!==-1);
     b.querySelector('em').textContent=j<0?'选这件':j===0?'亲送':'代送';
   }
 }
 for(const i of candidates){
   const b=add('slots','<span><b>'+person(i)+' · '+goods(i)+'</b><small>'+place(i)+'　'+(mem[i].debt?'补送旧约':'今晚已答应')+'</small></span><em></em>',()=>{
     if(selected.includes(i))selected=selected.filter(k=>k!==i);
     else{
       if(selected.length===capacity())selected.pop();
       selected.push(i);
     }
     refreshPlan();
   },'slot','slot'+i);
   b.prepend(thumbnail(i));
 }
 refreshPlan();
 $('cancel').onclick=closeSheet;
 $('depart').onclick=()=>{
   if(!depart(s,selected))return;
   mem=remember(s);
   closeSheet();
   show(selected[0]??ids.find(i=>lastMail(i)[0]?.type==='miss')??ids.find(i=>lastMail(i).length)??focusId);
 };
}
function openBook(i){
 const m=mem[i],original=meeting(i,m),control=progressOnly(i,m);
 modal('book','记忆簿',
  '<div id="tabs"></div><div class="between"><b>'+person(i)+' · '+status(m)+'</b><small>'+place(i)+'</small></div>'+
  '<ul id="history"></ul><div class="quote"><b>记得往事时</b><p>'+original.speech+'</p></div>'+
  '<div id="comparison" class="quote" hidden><b>只保留交付进度时</b><p>'+control.speech+'</p><small>同样交付了 '+m.stage+' 件。这个对照只演示台词，不改变存档。</small></div>'+
  '<div class="row"><button id="compare" class="option">只看交付进度</button><button id="export" class="primary">导出记录</button></div>'+
  '<div class="row"><button id="new" class="plain">重新开始</button></div>');
 for(const k of ids){
   const b=add('tabs',person(k),()=>openBook(k),'','tab'+k);b.prepend(thumbnail(k));b.setAttribute('aria-pressed',k===i);
 }
 if(!m.events.length)$('history').innerHTML='<li>还没有过往记录。今晚离港后，岛民会记下你的选择。</li>';
 for(const e of m.events){
   const li=document.createElement('li');
   li.innerHTML='<time>第 '+e.day+' 晚</time><span>'+memoryLine(i,e)+'</span>';$('history').append(li);
 }
 $('compare').onclick=()=>{
   $('comparison').hidden=!$('comparison').hidden;
   $('compare').textContent=$('comparison').hidden?'只看交付进度':'收起对照';
   if(!$('comparison').hidden)$('comparison').scrollIntoView({block:'nearest'});
 };
 $('export').onclick=()=>download('灯下之约-记忆簿.json',new Blob([JSON.stringify({
   game:s,people:mem.map((m,k)=>({name:person(k),events:m.events.map(e=>({day:e.day,text:memoryLine(k,e)})),status:status(m)}))
 },null,2)],{type:'application/json'}));
 $('new').onclick=confirmNew;
}
function download(name,blob){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function confirmNew(){
 modal('confirm','回到第一晚？','<p>本轮的约定和回信都会被覆盖。想保留它们，可以先在记忆簿里导出记录。</p>'+
  '<div class="row"><button id="no" class="option">先不重开</button><button id="yes" class="primary">重新开始</button></div>');
 $('no').onclick=closeSheet;
 $('yes').onclick=()=>{closeSheet();s=fresh();show(0)};
}
function help(){
 modal('help','七晚之后，群岛点灯',
  '<p>你是红帆号的船长。点头像听请求，每晚可以答应多人，但自己只能送一件。请按「出航」选择货物并确认，时间才会前进。</p>'+
  '<h3>如何点灯和交朋友</h3><p>第一次送到物资，岛上亮起一盏灯。第二件是私人的托付，准时送达后，这位朋友会主动代送一件货。每位朋友只帮一次，每晚最多去两岛。</p>'+
  '<h3>如果没赶上</h3><p>可以直接婉拒，也可以先不回答。答应后没有送到，岛民会暂停新请求，等你补送。补送能交货，旧约的日期仍留在记忆簿里。</p>'+
  '<small>快捷键 1–4 切换岛民，M 打开记忆簿，S 安排出航，Esc 返回。'+
  (saved?'进度自动保存在本机浏览器。':'此浏览器无法保存进度，刷新会丢失本局。')+'</small>'+
  '<div class="row"><button id="understood" class="primary">回到码头</button></div>');
 $('understood').onclick=closeSheet;
}
function card(i){
 modal('card',person(i)+'的明信片','<canvas width="1200" height="900" id="cardView"></canvas>'+
   '<div class="row"><button id="otherCard" class="option">下一张</button><button id="png" class="primary">保存 PNG</button></div>');
 const a=$('cardView'),background=surface(500,240),sprite=surface(110,136),p=cast[i];
 scenery(background,2,true,mem.filter(m=>m.stage).length);
 portrait(sprite,i,1,mem[i].debt?'sad':mem[i].stage?'happy':'calm');
 useCanvas(a);rect(0,0,1200,900,'#372336');rect(12,12,1176,876,'#fff0cb');
 ctx.drawImage(background,28,28,1144,550);ctx.drawImage(sprite,424,136,358,442);
 function text(msg,x,y,size,col){
   ctx.fillStyle=col;ctx.font='700 '+size+'px "Noto Serif CJK SC",serif';ctx.fillText(msg,x,y,size===28?744:1060);
 }
 text('灯下之约　/　'+closing(mem)[0],62,646,36,'#943c2d');
 text('「'+p.sign+'」',57,738,49,dark);
 const last=mem[i].events.at(-1);
 text(last?'第 '+last.day+' 晚 · '+memoryLine(i,last):'点灯夜 · 海风里的一声问候',62,831,28,'#784841');
 text('—— '+p.name+'，'+p.place,844,834,32,dark);
 $('png').onclick=()=>a.toBlob(blob=>download('灯下之约-'+p.name+'.png',blob),'image/png');
 $('otherCard').onclick=()=>card((i+1)%4);
}
$('book').onclick=()=>openBook(focusId);$('sail').onclick=()=>plan();$('help').onclick=help;
$('close').onclick=closeSheet;
$('sheet').oncancel=e=>{e.preventDefault();closeSheet()};
$('sheet').onclick=e=>{
 if(e.target!==$('sheet'))return;
 const r=$('sheet').getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();
};
addEventListener('keydown',e=>{
 if(current||e.repeat||e.metaKey||e.altKey||e.ctrlKey)return;
 if(/^[1-4]$/.test(e.key))show(+e.key-1);
 if(e.key.toLowerCase()==='m')openBook(focusId);
 if(e.key.toLowerCase()==='s')plan();
 if(e.key==='?')help();
});
load();render();document.body.dataset.ready='yes';
if(!saved)tell('存档不可用，请在本页完成游戏。');
if(!reduce)requestAnimationFrame(animate);
