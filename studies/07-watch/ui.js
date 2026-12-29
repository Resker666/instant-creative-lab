// Browser presentation and input. The world and its branching rules stay DOM-free.
const KEY='coastal-lab.watch.v1',s=loadState(),keys=new Set(),pins={};
let storageOK=true,panel='',timers=[],noteTimer,elapsed=0,endingTime=0,stick=[0,0],lastSave=0;
let dirty=true,running=false,gameReady=false;
const mark=()=>{dirty=true};
const captions={keeper:'和守塔人交谈',bell:'听风钟',post:'查看邮筒',flag:'打开旗箱',door:'进入灯塔',light:'操作配光台',exit:'离开灯塔'};
const clues={
 post:['邮差的便条','前两次，像敲门那样轻轻点两下。','第一、二闪 · 短、短','M3 5H25V22H3ZM3 6L14 15L25 6'],
 bell:['钟下的铜牌','最后一声要留得长。让回声越过暗礁，再收住它。','第三闪 · 长','M4 20Q8 16 8 10C8 2 20 2 20 10Q20 16 24 20ZM12 23Q14 27 16 23M14 2V4'],
 flag:['燕子船旗','褪色的红布上绣着一只金燕子。标签上写着，给七年后回家的船长。','找到旧旗 · 可以升旗迎船','M6 26V3M6 4Q11 1 15 4T24 4V17Q19 20 15 17T6 17']
};
function loadState(){
 try{return restore(JSON.parse(localStorage.getItem(KEY)))}catch{return newState()}
}
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(saved(s)));storageOK=true}catch{storageOK=false}
}
function note(text,delay=2600){
 clearTimeout(noteTimer);$('note').textContent=text;$('note').hidden=false;
 noteTimer=setTimeout(()=>$('note').hidden=true,delay);
}
function briefing(){
 if(s.inside)return '前往配光台，点亮塔灯';
 if(!s.talked && !s.found.length && !s.visits)return '去岔路口找守塔人';
 if(s.found.length===3)return '带着旧船旗，回到灯塔';
 if(s.found.includes('post')&&s.found.includes('bell'))return '灯号已知，去灯塔回信';
 if(s.found.includes('post'))return '西岬风钟藏着最后一闪';
 if(s.found.includes('bell'))return '去红邮筒找开头的灯号';
 return '寻找灯号，或进塔守灯';
}
function region(){
 if(s.inside)return '塔顶灯室';
 if(s.pos[1]<-6.2)return '南栈桥';
 if(s.pos[1]>6.63)return '北岸松林';
 if(s.pos[0]<-7.27)return '西边海岬';
 if(s.pos[0]>3.22)return '守塔小屋';
 if(s.pos[0]<-2&&s.pos[1]>0)return '白塔下';
 return '南岸岔路';
}
function visited(id){return s.found.includes(id)||id==='keeper'&&s.talked||id==='door'&&s.visits}
function recommended(){
 if(s.inside)return 'light';
 if(!s.talked&&!s.found.length&&!s.visits)return 'keeper';
 if(!s.found.includes('post'))return 'post';
 if(!s.found.includes('bell'))return 'bell';
 return 'door';
}
function mountPins(){
 for(const [id,l] of Object.entries(landmarks)){
   const pin=document.createElement('button');
   pin.className='pin';pin.setAttribute('aria-label','前往'+l.name);pin.title='前往'+l.name;
   pin.innerHTML='<span>'+l.name+'</span><i></i>';
   pin.onclick=()=>navigate(id);pins[id]=pin;$('markers').append(pin);
 }
}
function updateHUD(){
 const hidden=!!panel||!!s.outcome;
 $('hud').hidden=$('markers').hidden=hidden;
 if(hidden||!camera)return;
 const closest=nearby(s),priority=s.target||closest||recommended();
 $('area').textContent=region();$('goal').textContent=s.target?'正在前往'+landmarks[s.target].name:briefing();
 $('found').textContent=s.found.length+'/3';
 $('action').hidden=!closest&&!s.path.length;
 $('actionText').textContent=s.path.length?'停止行走':captions[closest]||'互动';
 for(const [id,pin] of Object.entries(pins)){
   const l=landmarks[id];
   const xy=projectPoint(camera,[l.x,l.y,l.z]);
   pin.hidden=Boolean(l.inside)!==s.inside||!xy||xy[0]<13||xy[1]<47||xy[0]>camera.w-13||xy[1]>camera.h+6;
   if(!pin.hidden&&id!==priority&&landmarks[priority]){
     const aim=landmarks[priority],above=projectPoint(camera,[aim.x,aim.y,aim.z]);
     if(above&&Math.abs(above[0]-xy[0])<66&&Math.abs(above[1]-xy[1])<58)pin.hidden=true;
   }
   if(pin.hidden)continue;
   pin.style.left=xy[0]+'px';pin.style.top=xy[1]+'px';
   pin.classList.toggle('active',id===priority);
   pin.classList.toggle('visited',Boolean(visited(id)));
 }
 map($('mini'),true);
}
function map(el,mini){
 const g=el.getContext('2d'),n=el.width;
 const xy=p=>[.5+p[0]/30,.5-p[1]/30];
 g.setTransform(n/30,0,0,n/30,n*.5,n*.5);
 g.fillStyle='#285c6c';g.fillRect(-15,-15,30,30);
 function oval(x,y,a,b,c){
   g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);g.fill();
 }
 function line(points,w,col){
   g.beginPath();for(const [x,y] of points)g.lineTo(x,-y);
   g.lineWidth=w;g.strokeStyle=col;g.stroke();
 }
 for(let i=-15;i<=15;i+=3){
   line([[i,15],[i,-15]],.035,'#8dbfc241');line([[-15,i],[15,i]],.035,'#8dbfc241');
 }
 oval(0,-2,13.9,10.55,'#74b3aa');oval(0,-2,13.3,9.97,'#d9bf8a');oval(0,-2,12.7,9.51,'#94ae72');
 for(const path of paths)line(path,.53,'#ebd599');
 g.fillStyle='#c9915a';g.fillRect(-1.43,6.4,2.86,5.52);
 g.fillStyle='#b55437';g.fillRect(3.06,-4.98,4.25,3.18);
 for(const [x,y] of trees)oval(x,-y,.43,.5,'#38735a');
 oval(-4.6,-4.42,1.64,1.64,'#fff4d5');oval(-4.6,-4.42,1,1,'#ad472f');
 const p=s.inside?[-4.6,4.42]:s.pos;
 if(!s.inside&&s.path.length)line([s.pos,...s.path],.23,'#774c25');
 for(const id of outdoor){
   const {x,y}=landmarks[id];
   oval(x,-y,.58,.58,'#253942');oval(x,-y,.4,.4,visited(id)?'#f8eee0':'#ffae2b');
 }
 g.save();g.translate(p[0],-p[1]);g.rotate(view.yaw);
 g.fillStyle='#fff9d667';g.beginPath();g.moveTo(0,0);g.lineTo(-3,-4);g.lineTo(3,-4);g.fill();g.restore();
 oval(p[0],-p[1],.93,.93,'#143143');oval(p[0],-p[1],.7,.7,'#fffde8');oval(p[0],-p[1],.45,.45,'#e84632');
 g.textAlign='center';g.font='bold 2px system-ui';g.fillStyle='#fffada';g.fillText('N',0,-12.18);
 if(!mini)for(const id of outdoor){
   const l=landmarks[id],button=document.createElement('button');
   const [x,y]=xy([l.x,l.y]);button.className='mapPin';button.textContent=(visited(id)?'✓ ':'')+l.name;
   button.style.left=100*x+'%';button.style.top=100*y+'%';
   button.onclick=()=>navigate(id);el.parentNode.append(button);
 }
}
const uiButtons=new Map();
function button(label,fn,cls=''){
 const id='b'+uiButtons.size;uiButtons.set(id,fn);
 return '<button data-do="'+id+'" class="'+cls+'">'+label+'</button>';
}
function choice(label,fn){return button(label,fn,'primary')}
function lineUp(...items){return '<div class="choices">'+items.join('')+'</div>'}
function resetInput(){
 keys.clear();stick=[0,0];$('knob').style.transform='';stopWalk(s);
}
function stopTimers(){for(const timer of timers)clearTimeout(timer);timers=[]}
function later(fn,ms){timers.push(setTimeout(fn,ms))}
function dialog(type,tag,title,body,extra=''){
 resetInput();stopTimers();panel=type;
 $('panel').className='panel '+extra;
 $('modal').classList.toggle('cinema',type==='keeper'||type==='end');
 if(type==='keeper'){const [x,y]=locationOf('keeper');s.heading=atan2(y-s.pos[1],x-s.pos[0]);stepMix=0;mark()}
 $('close').hidden=type==='end';
 $('content').innerHTML='<div class="eyebrow">'+tag+'</div><h2 id="dialogTitle">'+title+'</h2>'+body;
 for(const item of $('content').querySelectorAll('[data-do]'))item.onclick=uiButtons.get(item.dataset.do);
 uiButtons.clear();
 $('note').hidden=true;$('modal').hidden=false;$('panel').scrollTop=0;
 $('hud').hidden=$('markers').hidden=true;
 const focus=$('content').querySelector('.primary')||$('close');
 focus.focus({preventScroll:true});persist();
}
function dismiss(){
 if(panel==='end'){resumeWatch();return}
 stopTimers();panel='';$('modal').hidden=true;beamLevel=.69;
 $('content').replaceChildren();updateHUD();mark();
}
function clueCard(id){
 const [name,,text,icon]=clues[id];
 return '<div class="clue"><svg viewBox="0 0 28 28" stroke="currentColor" stroke-width="2.1" fill="none" stroke-linejoin="round"><path d="'+icon+'"/></svg><div><b>'+name+'</b><small>'+text+'</small></div></div>';
}
function logbook(){
 const keys=finds.map(id=>button((s.found.includes(id)?'✓ ':'◇ ')+landmarks[id].name+'<small>'+(s.found.includes(id)?clues[id][2]:landmarks[id].area+' · 尚未调查')+'</small>',()=>navigate(id),'entry')).join('');
 const badges=Object.entries(endings).map(([id,e])=>s.seen.includes(id)?'✦ '+e.name:'◇ 未解锁').join('　');
 dialog('log','航海日志　/　'+s.found.length+' 枚线索','候潮岛航图',
  '<div class="journal"><div><div class="paperMap"><canvas id="chart" width="600" height="600"></canvas></div><p class="small">红点是你。点地点名可自动寻路。'+(s.inside?'离开灯塔后再去岛上的地点。':'地图上方始终朝北。')+'</p></div>'+
  '<div><b>'+briefing()+'</b><p class="small">线索可以按任意顺序收集，知道灯号就能直接进塔。</p>'+keys+
  lineUp(choice(s.inside?'走向配光台':'前往灯塔',()=>navigate(s.inside?'light':'door')),button(s.inside?'离开灯室':'找守塔人',()=>navigate(s.inside?'exit':'keeper')))+'</div></div>'+
  '<hr><div id="endings">结局 '+s.seen.length+'/3　'+badges+'</div>','wide');
 map($('chart'),false);
}
function directions(){
 dialog('help','海岸实验 07　/　操作手册','守灯之夜',
 '<p>邮船还没靠岸。和守塔人聊聊，寻找失落的灯号，或者直接进塔做决定。三个结局都能在同一份存档中体验。</p>'+
 '<p><b>移动</b>　点地面或金色菱形自动行走。也可用方向键、WASD 或摇杆。按住 Shift 快跑。</p>'+
 '<p><b>视角</b>　拖动屏幕转向，滚轮调整远近。按 R 或右下角准星复位。</p>'+
 '<p><b>互动</b>　靠近后点金色按钮或按 E。按 M 查岛图和线索，Esc 返回。</p>'+
 '<p class="small">'+(storageOK?'进度自动保存在当前浏览器。清除站点数据或换浏览器可能丢失记录。':'浏览器无法写入本地存储，本次进度仅在当前页面保留。')+'</p>'+
 lineUp(choice('继续探索',dismiss),button('返回码头',()=>{s.pos=[0,-8.62];s.inside=false;s.heading=1.96;resetView();persist();dismiss()}),button('清除记录',confirmReset)));
}
function confirmReset(){
 dialog('reset','存档管理','从头开始？','<p>将清除当前浏览器中候潮岛的线索和结局记录。</p>'+
 lineUp(choice('保留记录',directions),button('确认清除',()=>{Object.assign(s,newState());resetView();persist();dismiss()},'accent')));
}
function meetKeeper(detail=false){
 dialog('keeper','南岸岔路　/　守塔人',detail?'那只金燕子':'你也看见灯了？',
  '<div class="quote">'+(detail?'“船长是我女儿。她说跑完这一趟就回来，可那已经是七年前了。”':
    '“上回隔着雾，我收到了你的灯号。今晚轮到我们，给一艘找不到岸的邮船回信。”')+'</div>'+
  '<p>'+(detail?'“去北岸松林的旧旗箱找找。要是能把那面旗也升起来，她就知道，全岛的人都在等她。”':
    '“红邮筒里有一张便条，西岬的钟记得最后一声。也可以让灯整夜亮着，等雾自己散去。”')+'</p>'+
  lineUp(choice('去找线索',logbook),button(detail?'回到岔路口':'船上还有谁？',detail?dismiss:()=>meetKeeper(true))),'convo');
}
function discovery(id,fresh){
 const l=landmarks[id],item=clues[id];
 dialog(id,l.area+'　/　'+(fresh?'已记入日志':'重读线索'),item[0],
    '<div class="quote">“'+item[1]+'”</div>'+clueCard(id)+
    lineUp(choice('继续探索',dismiss),button('打开航图',logbook)));
}
function consolePanel(){
 let submitted=false;
 const pulses=Array.from({length:3},(_,i)=>'<i>'+(s.signal[i]==='.'?'●':s.signal[i]==='-'?'━':'')+'</i>').join('');
 const codeReady=s.signal.length===3,correct=s.signal==='..-';
 const hint=codeReady?(correct?'海面传来三声船笛。邮船认出了灯号。':'海面没有回应。可以重新输入，也可以点常明灯。'):
 '按顺序点三次，选择每次闪光的长短。';
 const available=permitted(s);
 let actions=[];
 if(available.includes('reunion'))actions.push(button('升起旧船旗',()=>endStory('reunion'),'accent'));
 if(available.includes('home'))actions.push(choice('引船进港',()=>endStory('home')));
 actions.push(button('点常明灯，等天亮',()=>endStory('dawn')));
 const input=char=>{if(!submitted&&s.signal.length<3){submitted=true;s.signal+=char;consolePanel();flash(char)}};
 const reset=()=>{s.signal='';consolePanel()};
 const manual=finds.filter(id=>s.found.includes(id)).map(id=>clues[id][2]);
 dialog('light','灯室　/　配光台','给海上的回信',
   '<div class="pulses">'+pulses+'</div><div class="keys">'+button('<b>●</b> 短闪',()=>input('.'),'pad')+button('<b>━</b> 长闪',()=>input('-'),'pad')+button('重输',reset,'pad')+'</div>'+
   '<p role="status">'+hint+'</p><p class="small">'+(manual.join('　/　')||'尚未找到线索。可以先回岛上调查邮筒和风钟。')+'</p>'+
   '<hr><b>今晚的决定</b>'+lineUp(...actions)+lineUp(button('回到灯室',dismiss),button('重放灯号',playCode)));
 if(!s.signal)$('content').querySelector('.choices:last-child button:last-child').disabled=true;
 if(codeReady)for(const el of $('content').querySelectorAll('.pad:not(:last-child)'))el.disabled=true;
}
function flash(char,idx=s.signal.length-1){
 const cell=document.querySelectorAll('.pulses i')[idx];if(!cell)return;
 cell.classList.add('bright');beamLevel=1;clickNoise();mark();
 later(()=>{cell.classList.remove('bright');beamLevel=.45;mark()},char==='.'?220:680);
}
function playCode(){
 stopTimers();
 if(!s.signal)return;
 document.querySelectorAll('.pulses i').forEach(el=>el.classList.remove('bright'));
 let time=0;
 for(let i=0;i<s.signal.length;i++){const c=s.signal[i];later(()=>flash(c,i),time);time+=c==='.'?470:930}
}
function endStory(id){
 if(!finish(s,id))return;
 dismiss();resetView();endingTime=0;persist();clickNoise();
}
function endCard(){
 const e=endings[s.outcome];
 dialog('end','守灯之夜　/　已发现 '+s.seen.length+' 个结局',e.name,'<p>'+e.text+'</p>'+
  '<small>线索和结局都会保留。下一班夜岗，你可以做出不同选择。</small>'+
  lineUp(choice('再值一夜',resumeWatch),button('查看日志',()=>{resumeWatch();logbook()})),'end');
}
function resumeWatch(){
 nextWatch(s);panel='';resetView();dismiss();persist();
}
function interact(id){
 const fresh=!s.found.includes(id);
 if(!encounter(s,id))return;
 clickNoise();persist();mark();
 if(id==='door'||id==='exit'){
   resetView();return;
 }
 if(id==='bell')toll();
 if(id==='keeper')meetKeeper();
 else if(id==='light')consolePanel();
 else discovery(id,fresh);
}
function navigate(id){
 if(!gameReady||s.outcome)return;
 if(panel)dismiss();
 if(Boolean(landmarks[id].inside)!==s.inside){
   note('请先走出灯塔，再前往岛上的地点。');return;
 }
 if(nearby(s)===id){interact(id);return}
 if(!goThere(s,id))note('这里暂时无法抵达。');
 mark();
}
function action(){
 if(s.path.length){stopWalk(s);mark();return}
 const id=nearby(s);if(id)interact(id);else note('靠近金色菱形即可互动');
}
// Optional procedural ambience and physical impact sounds only.
let audioCtx,gain,muted=true;
function toggleAudio(){
 try{
   if(!audioCtx){
     audioCtx=new AudioContext();gain=audioCtx.createGain();gain.gain.value=0;gain.connect(audioCtx.destination);
     const hz=audioCtx.sampleRate,n=hz*10,data=audioCtx.createBuffer(2,n,hz);
     for(let channel=0;channel<2;channel++){
       const samples=data.getChannelData(channel);let low=0,wind=0;
       for(let i=0;i<n;i++){
         low+=.088*(Math.random()*2-1-low);wind+=.016*(low-wind);
         const u=TAU*i/n,wave=.64+.21*sin(3*u+.15*channel)+.12*cos(5*u+.91);
         samples[i]=(.215*low+.59*wind)*wave;
       }
     }
     const surf=audioCtx.createBufferSource();surf.buffer=data;surf.loop=true;surf.connect(gain);surf.start();
   }
   audioCtx.resume();muted=!muted;
   gain.gain.setTargetAtTime(muted?0:.7,audioCtx.currentTime,.08);
   $('sound').setAttribute('aria-pressed',String(!muted));
   $('soundIcon').setAttribute('d',muted?'M15 9L22 16M15 16L22 9':'M16 9Q19 12 16 15M19 6Q25 12 19 18');
 }catch{note('当前浏览器无法开启环境音')}
}
function clickNoise(step=false){
 if(muted||!gain)return;
 const hz=audioCtx.sampleRate,a=audioCtx.createBuffer(1,Math.floor(hz*.18),hz),samples=a.getChannelData(0);
 let u=0;
 for(let i=0;i<samples.length;i++){
   const t=i/hz;u+=.2*(Math.random()*2-1-u);
   samples[i]=(.17*u+(step?.077:.125)*sin(t*TAU*(step?94:692)))*Math.exp(-(step?29:54)*t);
 }
 const source=audioCtx.createBufferSource();source.buffer=a;source.connect(gain);source.start();
}
function toll(){
 if(muted||!gain)return;
 for(const [frequency,power] of [[381,.091],[824,.037],[1297,.02]]){
   const amp=audioCtx.createGain(),osc=audioCtx.createOscillator();
   osc.frequency.value=frequency;osc.connect(amp);amp.connect(gain);
   amp.gain.value=power;amp.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+2.5);
   osc.start();osc.stop(audioCtx.currentTime+2.51);
 }
}
function bind(){
 mountPins();$('mission').onclick=$('journal').onclick=$('radar').onclick=logbook;
 $('help').onclick=directions;$('action').onclick=action;$('sound').onclick=toggleAudio;
 $('close').onclick=dismiss;$('resetCam').onclick=()=>{resetView();mark()};
 $('modal').onclick=e=>{if(e.target===$('modal')&&panel!=='end')dismiss()};
 document.addEventListener('keydown',e=>{
   if(!gameReady||s.outcome&&!panel||e.metaKey||e.ctrlKey||e.altKey)return;
   if(panel){
     if(e.key==='Escape'||panel==='log'&&e.code==='KeyM'){if(!e.repeat)dismiss();e.preventDefault()}
     if(e.key==='Tab'){
       const items=Array.from($('panel').querySelectorAll('button:not([disabled]):not([hidden])'));
       const i=items.indexOf(document.activeElement),j=(i+(e.shiftKey?-1:1)+items.length)%items.length;
       items[j]?.focus();e.preventDefault();
     }
     return;
   }
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
     keys.add(e.code);e.preventDefault();return;
   }
   if(e.repeat)return;
   if(e.code==='KeyM')logbook();
   else if(e.code==='KeyE')action();
   else if(e.code==='KeyR'){resetView();mark()}
   else if(e.key==='Escape'){stopWalk(s);mark()}
   else if(e.key==='?')directions();
 });
 document.addEventListener('keyup',e=>keys.delete(e.code));
 const pad=$('stick');
 let thumb=null,drag=null;
 function joystick(e){
   if(e.pointerId!==thumb)return;
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
   const f=Math.max(r.width*.32,Math.hypot(x,y));
   stick=[x/f,-y/f];
   $('knob').style.transform='translate('+stick[0]*33+'px,'+(-stick[1]*33)+'px)';
 }
 pad.onpointerdown=e=>{thumb=e.pointerId;pad.setPointerCapture(thumb);joystick(e)};
 pad.onpointermove=joystick;
 pad.onlostpointercapture=e=>{
   if(e.pointerId===thumb){thumb=null;stick=[0,0];$('knob').style.transform=''}
 };
 canvas.onpointerdown=e=>{
   if(panel||s.outcome||drag)return;
   canvas.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:view.yaw,tilt:view.tilt,moved:false};
 };
 canvas.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.hypot(dx,dy)>6)drag.moved=true;
   if(drag.moved){
     view.yaw=drag.yaw+dx*TAU/canvas.clientWidth;
     view.tilt=clip(drag.tilt+dy/canvas.clientHeight*1.16,-.14,.43);mark();
   }
 };
 canvas.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   if(!drag.moved&&camera&&!panel&&!s.outcome){
     const target=groundPoint(camera,e.clientX,e.clientY);
     if(!target||!goThere(s,'',target))note('点地面移动，也可以点菱形前往地点。',1550);
     mark();
   }
   drag=null;
 };
 canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 canvas.onwheel=e=>{
   e.preventDefault();view.range=clip(view.range*Math.exp(e.deltaY*.00094),.65,1.44);mark();
 };
 addEventListener('resize',mark);
 addEventListener('blur',()=>{keys.clear();stick=[0,0];$('knob').style.transform='';persist()});
 addEventListener('pagehide',persist);
 document.addEventListener('visibilitychange',()=>{
   lastTick=performance.now();
   if(document.hidden){persist();audioCtx?.suspend()}else if(!muted)audioCtx?.resume();
 });
}
let lastTick=performance.now(),lastDraw=-1000,activeLast=false,stepSound=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function advance(dt){
 if(panel)return;
 elapsed+=dt;
 if(s.outcome){
   endingTime+=dt;
   if(endingTime>5.1)endCard();
   return;
 }
 const key=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+stick[0],y=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')+stick[1];
 const a=view.yaw;
 const id=walk(s,dt,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),key('ShiftLeft','ShiftRight'));
 stepMix=lerp(stepMix,s.moving?1:0,clip(dt*10));
 if(s.travel>=stepSound+.54){stepSound=s.travel;clickNoise(true)}
 if(id)interact(id);
 if(elapsed-lastSave>1.85){persist();lastSave=elapsed}
}
function tick(now){
 const dt=clip((now-lastTick)/1000,0,.5);lastTick=now;
 if(!document.hidden){
   advance(dt);
   const active=!panel&&(s.moving||stepMix>.035||s.path.length||s.outcome);
   const refresh=!panel&&!reduced&&!slow&&now-lastDraw>=33;
   if(dirty||active||activeLast||refresh){
     fit(Boolean(active));drawScene(s,elapsed,endingTime);updateHUD();
     lastDraw=now;dirty=false;
   }
   activeLast=Boolean(active);
 }
 requestAnimationFrame(tick);
}
startGL().then(()=>{
 bind();fit();drawScene(s,elapsed);gameReady=true;updateHUD();persist();
 $('loading').hidden=true;document.body.dataset.ready='yes';
 dirty=false;lastTick=lastDraw=performance.now();requestAnimationFrame(tick);
}).catch(e=>{
 console.error(e);$('loading').textContent='无法开启三维画面。请在启用 WebGL 2 的新版浏览器中打开本文件。';
});
