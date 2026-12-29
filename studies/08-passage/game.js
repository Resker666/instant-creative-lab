const KEY='island-post.v1',pad=n=>String(n).padStart(2,'0');
function showTime(t){
 const m=Math.floor(skyAt(t).hour*60);
 return pad(Math.floor(m/60))+':'+pad(m%60);
}
let canSave=true,s=fresh();
try{s=restore(JSON.parse(localStorage.getItem(KEY)))}catch{canSave=false}
function save(){
 if(!canSave)return;
 try{localStorage.setItem(KEY,JSON.stringify(snapshot(s)))}catch{canSave=false}
}
let dirty=true,panel='',hintTimer,drag=null,needle=0,visualTime=0;
const pressed=new Set(),icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const destName=id=>id==='point'?'海图标点':id==='sos'?'遇险船':portFor(id)?.name;
function notify(text){
 $('toast').textContent=text;$('toast').hidden=false;
 clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('toast').hidden=true,2900);
}
function resetKeys(){
 pressed.clear();drag=null;
 document.querySelectorAll('[data-key]').forEach(el=>el.classList.remove('active'));
}
function chaseYaw(){
 if(s.anchor&&nearby(s)==='sos')return wrap(bearing(s.p,castaway(s.time))+1.29);
 return s.yaw;
}
function homeView(){
 view.lock=false;view.yaw=s.started?chaseYaw():-.073;view.pitch=.172;dirty=true;
}
function hidePanel(){
 panel='';$('veil').hidden=true;$('hud').inert=false;$('content').replaceChildren();
 dirty=true;resetKeys();syncSound();
}
function dialog(kind,label,title,body,focus){
 resetKeys();panel=kind;
 $('hud').inert=true;$('veil').hidden=false;$('box').classList.toggle('wide',kind==='chart');
 $('content').innerHTML='<div class="label">'+label+'</div><h2 id="heading">'+title+'</h2>'+body;
 $('box').scrollTop=0;
 $(focus||'close').focus({preventScroll:true});
 syncSound();save();
}
function go(id,p){
 if(!pilot(s,id,p)){
   const msg='水太浅，请在远离岛岸和礁石的海面选点。';
   if(panel==='chart')$('mapInfo').textContent=msg;else notify(msg);
   return;
 }
 hidePanel();view.lock=false;view.pitch=.172;
 save();hud();
}
function drop(){
 anchor(s);save();dirty=true;hud();
}
function available(){
 const id=nearby(s);
 return id==='sos'||id==='home'&&done(s)&&!s.finished||id&&id!=='home'&&!s.delivered.includes(id)?id:'';
}
function primary(){
 if(panel)return;
 const id=available();
 if(!s.anchor){drop();return}
 if(id){interact();return}
 const next=nextId(s);
 if(next)go(next);else journal();
}
function interact(){
 const id=nearby(s);
 if(!id){notify('驶入码头 6.5 米内，或靠近遇险船。');return}
 if(abs(s.speed)>1.6){drop();notify('已停船，再按 E 开始交接。');return}
 drop();
 if(id==='sos'){rescueGame();return}
 const event=dock(s,id),port=portFor(id);
 if(event==='finish'){journal(true);return}
 const info=event==='home'&&s.finished?'三封信和一位船员都已送达。海上还有风，随时可以再出发。':port.text;
 const urgent=event==='mail'&&s.delivered.length===1;
 dialog('letter',port.name+'　/　'+showTime(s.time),port.title,
    '<p>'+info+'</p>'+(urgent?'<p class="note">SOS　北面海域传来求救信号。一艘小艇失去了动力，正在随海流漂移。</p>':'')+
    '<div class="row"><button class="primary" id="continue">继续航行</button><button class="secondary" id="plan">查看海图</button></div>','continue');
 $('continue').onclick=hidePanel;$('plan').onclick=chart;
}
function rescueGame(){
 dialog('rescue','SOS　/　海上救援','把救生圈抛向小艇',
  '<p>指针进入绿色区时点击投圈，或按空格。没接住可以重试，也可以使用辅助投圈。</p>'+
  '<div id="lane"><div id="cursor"></div></div><div id="accuracy" aria-live="polite">船员已经看见你了。</div>'+
  '<div class="row"><button id="toss" class="primary">投圈</button><button id="assist" class="secondary">辅助投圈</button></div>','toss');
 const start=performance.now();
 function sweep(now){
   if(panel!=='rescue'||$('cursor')!==cursor)return;
   needle=rescueNeedle((now-start)*.001);
   cursor.style.left=(100*needle)+'%';
   requestAnimationFrame(sweep);
 }
 const cursor=$('cursor');sweep(start);
 function toss(assisted){
   const outcome=throwRing(s,needle,assisted);
   if(outcome==='miss'){
     $('accuracy').textContent='偏'+(needle<.5?'左':'右')+'了，收回绳子再试。已投 '+s.attempts+' 次。';save();return;
   }
   if(outcome!=='saved'){hidePanel();return}
   dialog('safe','搜救完成　/　'+showTime(s.time),'多了一名乘客',
     '<p>你拉紧绳索，把浑身湿透的船员扶上了后甲板。他从口袋里摸出一张防水信封。</p><p>「等到了候潮岛，帮我报个平安吧。」</p>'+
     '<div class="row"><button id="continue" class="primary">继续航行</button></div>','continue');
   $('continue').onclick=hidePanel;dirty=true;
 }
 $('toss').onclick=()=>toss(false);$('assist').onclick=()=>toss(true);
}
function journal(finished=false){
 dialog('log',finished?'航程完成　/　候潮岛':'群岛夜邮　/　航海日志',finished?'三封家书，一船平安':s.finished?'已平安返港':'今夜的航程',
   '<p>航行 '+Math.round(s.metres)+' 米　用时 '+Math.floor(s.time/60)+' 分 '+Math.floor(s.time%60)+' 秒<br>投递 '+s.delivered.length+' / 3　触礁 '+s.bumps+' 次　投圈 '+s.attempts+' 次</p>'+
   '<ul id="log"></ul><small>'+(!canSave?'浏览器未允许存档，请在关闭前导出日志。':'进度保存在当前浏览器。下次打开会在原地停船。')+'</small>'+
   '<div class="row"><button id="continue" class="primary">'+(s.finished?'自由航行':'继续航行')+'</button><button id="export" class="secondary">导出日志</button><button id="reset" class="secondary">重开</button></div>','continue');
 for(const {time,event} of [{time:0,event:'候潮岛装船'},...s.log]){
   const li=document.createElement('li'),clock=document.createElement('time');
   clock.textContent=showTime(time);li.append(clock,event);$('log').appendChild(li);
 }
 $('continue').onclick=hidePanel;$('reset').onclick=restart;
 $('export').onclick=()=>{
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(s),null,2)],{type:'application/json'}));
   link.download='群岛夜邮-航海日志.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
 };
}
function restart(){
 dialog('reset','航海日志','重新从候潮岛出发？','<p>当前航程和日志会被新航程覆盖。</p><div class="row"><button class="secondary" id="back">取消</button><button id="new" class="primary">重新出发</button></div>','back');
 $('back').onclick=()=>journal();
 $('new').onclick=()=>{s=fresh();visualTime=0;homeView();save();hidePanel();hud()};
}
function help(){
 dialog('help','航程已暂停','今晚要送三封信',
   '<p>从候潮岛出发，向另外三座岛投递家书，救起遇险船员，再回到灯塔下。可按任意顺序投递。</p>'+
   '<h3>领航与靠港</h3><p>点击黄色按钮前往推荐目标，也可以在海图上选点。停妥后点击「投递」或按 E 交接。点左上角查看日志。</p>'+
   '<h3>手动驾驶</h3><p>按 W S 前进或倒车，A D 转舵，方向键也可以。手动操作会接管领航。空格停船，M 打开海图。拖动画面环顾，双击或按 R 回正。</p>'+
   '<small>昼夜随航行变化，风雨会降低船速。红灯标记浅礁。打开面板时海上时间暂停。</small>'+
   '<div class="row"><button class="primary" id="continue">继续航行</button><button class="secondary" id="book">航海日志</button></div>','continue');
 $('continue').onclick=hidePanel;$('book').onclick=()=>journal();
}
function drawMap(el,mini){
 const c=el.getContext('2d'),size=el.width;
 const scale=mini?1.035:1.596,xy=([x,y])=>[250+x*scale,250-y*scale];
 c.setTransform(size/500,0,0,size/500,0,0);c.clearRect(0,0,500,500);c.save();
 const circle=(x,y,r,fill,stroke,line=1)=>{
    c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
 };
 const label=(text,x,y,px,color='#fff2ce')=>{
    c.fillStyle=color;c.font='bold '+px+'px system-ui,sans-serif';c.textAlign='center';c.fillText(text,x,y);
 };
 if(mini){
   circle(250,250,241,'#0b3048ed','#fff2d6',5);
   circle(250,250,222,null,'#a4c7d97a',3);
   for(let j=1;j<40;j++){
     const a=j*TAU/40;circle(250+sin(a)*204,250-cos(a)*204,j%10?2.4:5,'#d9eadb');
   }
   label('N',250,70,45,'#ffcd70');
 }else{c.fillStyle='#0e354b';c.fillRect(0,0,500,500);label('N',250,23,16)}
 c.beginPath();
 for(let i=-125;i<=125;i+=25){
   const a=250+i*scale,b=mini?Math.sqrt(188**2-(i*scale)**2):221;
   c.moveTo(a,250-b);c.lineTo(a,250+b);c.moveTo(250-b,a);c.lineTo(250+b,a);
 }
 c.strokeStyle='#d1e8eb25';c.lineWidth=1.1;c.stroke();
 if(!mini)c.strokeRect(29,29,442,442);
 for(const [x,y,r] of reefs){
   const [a,b]=xy([x,y]);circle(a,b,r*scale,'#849498b0','#a8a6a6');
   circle(a,b,mini?4:2.7,'#ff9d80');
 }
 const target=s.target||nextId(s);
 const path=s.route.length?s.route:target?navigation.plot(s.p,goal(target,s.time)):[];
 if(path.length){
   c.beginPath();c.moveTo(...xy(s.p));path.forEach(p=>c.lineTo(...xy(p)));
   c.strokeStyle='#ffdf8b';c.lineWidth=mini?5:2;c.setLineDash([8,6]);c.stroke();c.setLineDash([]);
 }
 if(s.point)circle(...xy(s.point),mini?11:6,'#ffcd70');
 for(const item of ports){
   const [x,y]=xy(item.p),r=item.r*scale;
   circle(x,y,r+4,'#17465b',item.id===target?'#ffcc6a':'#709da1',mini?4:1.5);
   circle(x,y,r,item.color);
   if(!mini){
     label(item.name,x,y-r-12,17);
     circle(...xy(item.dock),5,'#fff4d1','#0b2b40',2);
   }
   if(s.delivered.includes(item.id))label('✓',x,y+7,mini?29:22,'#0a3445');
 }
 if(distress(s)){
   const [x,y]=xy(castaway(s.time));circle(x,y,mini?14:10,'#fa674c','#ffe6bd',2);
   label('!',x,y+(mini?10:6),mini?29:17);
   if(!mini)label('SOS',x,y-19,17,'#ff9477');
 }
 c.translate(...xy(s.p));c.rotate(s.yaw);
 if(mini)c.scale(1.63,1.63);
 c.beginPath();c.moveTo(0,-16);c.lineTo(10,12);c.lineTo(0,8);c.lineTo(-10,12);c.closePath();
 c.lineWidth=2;c.strokeStyle='#062943';c.fillStyle='#fff3ce';c.fill();c.stroke();
 c.restore();
}
function chart(){
 dialog('chart','航程已暂停　/　北向上','群岛海图',
  '<div id="atlas"><canvas id="chart" width="1000" height="1000" aria-label="点击岛屿或海面设置航点"></canvas><div><div id="routes"></div>'+
  '<small id="mapInfo">点岛屿或港名开始领航。点开阔海面可自定航点。黄色虚线是当前航线或推荐路线。</small><small>白色箭头是邮船，红点是礁石。手动转舵或停船可以退出领航。</small></div></div>');
 drawMap($('chart'),false);
 const ids=ports.map(p=>p.id);if(distress(s))ids.unshift('sos');
 for(const id of ids){
   const button=document.createElement('button');
   button.innerHTML=destName(id)+'<span>'+classify(s,id)+'</span>';
   button.className=id;button.onclick=()=>go(id);$('routes').append(button);
 }
 $('chart').onclick=e=>{
   const rect=e.currentTarget.getBoundingClientRect();
   const p=[(e.clientX-rect.left)/rect.width-.5,.5-(e.clientY-rect.top)/rect.height].map(x=>x*500/1.596);
   const id=ids.find(id=>distance(goal(id,s.time),p)<10||
      (id!=='sos'&&distance(portFor(id).p,p)<portFor(id).r+5));
   if(id)go(id);else go('point',p);
 };
}
// The DOM overlays share the same camera and use logical pixels.
function overlay(){
 const w=innerWidth,h=innerHeight,fx=$('spray'),ctx=fx.getContext('2d');
 if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}
 ctx.clearRect(0,0,w,h);
 const {rain,sun}=skyAt(s.time);
 function glow(p,color,r){
   const [x,y,d]=project(p);
   if(d<3||x<-r||x>w+r||y<-r||y>h+r)return;
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color+'ec');g.addColorStop(.21,color+'60');g.addColorStop(1,color+'00');
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 glow([-14,-72,11.02],'#ffce65',(1.3-sun)*46);
 if(distress(s)){
   const [x,y]=castaway(s.time);
   glow([x+.79,y+.25,2.51],'#ff482a',34+12*sin(visualTime*5));
 }
 if(rain>.03&&!motionReduced){
   ctx.beginPath();
   for(let n=0;n<w*h*.00031*rain;n++){
     const y=(n*457+visualTime*779)%(h+40)-20,x=(n*337+y*.21)%w;
     ctx.moveTo(x,y);ctx.lineTo(x+4,y+20);
   }
   ctx.strokeStyle='#d6f7ff50';ctx.stroke();
 }
}
function change(el,markup){
 if(el.dataset.label!==markup){el.innerHTML=markup;el.dataset.label=markup}
}
function hud(){
 const weather=skyAt(s.time),num=s.delivered.length;
 $('time').textContent=showTime(s.time);$('weather').textContent=weather.weather;
 $('phase').setAttribute('href',weather.sun>.44?'#sun':'#moon');
 $('velocity').textContent=(s.speed*1.944).toFixed(1);
 const heading=Math.round(s.yaw*180/PI+360)%360;
 $('bearing').querySelector('span').textContent=String(heading).padStart(3,'0')+'° · '+(s.target?'领航':s.anchor?'停泊':'手动');
 $('bearing').querySelector('svg').style.transform='rotate('+heading+'deg)';
 $('letters').textContent='家书 '+num+' / 3';
 $('rescue').className=distress(s)?'emergency':'';
 $('rescue').textContent=s.finished?'已返港':done(s)?'请返港':s.rescued?'已救起':distress(s)?'SOS 求救':s.started?'航行中':'待出航';
 const id=available(),next=nextId(s),target=s.target||next;
 const label=!s.anchor?icon('stop')+'停船'+(s.target?' · '+destName(s.target):''):
    id==='sos'?icon('ring')+'抛出救生圈':id==='home'?icon('stop')+'平安返港':
    id?icon('mail')+'投递 · '+destName(id):next?icon('comp')+'领航至 '+destName(next):icon('mail')+'航海日志';
 change($('action'),label);
 drawMap($('radar'),true);
 const pin=$('pin');pin.hidden=true;
 if(!camera||!target||!s.target&&id)return;
 const dest=s.point||goal(target,s.time),dist=distance(s.p,dest);
 const port=portFor(target);
 const [x,y,d]=project([...(port?.p||dest),port?13.6:4.27]);
 if(d<5||dist<10||x<69||x>innerWidth-69||y<65||y>innerHeight*.67)return;
 if(y<150&&(x<239||x>innerWidth-235))return;
 pin.style.left=x+'px';pin.style.top=(y-16)+'px';pin.hidden=false;
 change(pin,icon(target==='sos'?'ring':'comp')+destName(target)+' <span>'+Math.round(dist)+' m</span>');
 pin.onclick=()=>go(target,s.point);
}
let audioCtx,motor,oceanNoise,muted=true;
function syncSound(){
 if(!audioCtx)return;
 const active=!(panel||muted||document.hidden),v=clip(abs(s.speed)/9);
 motor.frequency.setTargetAtTime(42+v*51,audioCtx.currentTime,.19);
 motor.gainNode.gain.setTargetAtTime(active?v*.039:0,audioCtx.currentTime,.12);
 oceanNoise.gain.setTargetAtTime(active?.063+.063*skyAt(s.time).rough:0,audioCtx.currentTime,.25);
}
async function sound(){
 try{
   if(!audioCtx){
     const ac=audioCtx=new AudioContext();
     const noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),data=noise.getChannelData(0);
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
     const src=ac.createBufferSource(),filter=ac.createBiquadFilter();
     src.buffer=noise;src.loop=true;filter.frequency.value=770;
     oceanNoise=ac.createGain();oceanNoise.gain.value=0;
     src.connect(filter).connect(oceanNoise).connect(ac.destination);src.start();
     motor=ac.createOscillator();motor.type='triangle';motor.gainNode=ac.createGain();motor.gainNode.gain.value=0;
     motor.connect(motor.gainNode).connect(ac.destination);motor.start();
   }
   await audioCtx.resume();muted=!muted;
   $('sound').innerHTML=icon(muted?'off':'on');$('sound').setAttribute('aria-pressed',!muted);
   syncSound();
 }catch{notify('此浏览器无法播放环境声。')}
}
function tickSimulation(dt){
 if(panel)return;
 const key=k=>Number(pressed.has(k));
 const event=advance(s,dt,{drive:key('w')-key('s'),rudder:key('d')-key('a')});
 if(s.started&&!view.lock)view.yaw=wrap(view.yaw+wrap(chaseYaw()-view.yaw)*(1-Math.exp(-dt*4.2)));
 if(!event)return;
 dirty=true;save();
 if(event==='edge')notify('已到航区边缘，请掉头返航。');
 if(event==='bump')notify('碰到浅滩，已减速。可以倒车或重新领航。');
 if(event.startsWith('arrive:')){
   const id=event.slice(7);
   notify(id==='sos'?'已靠近遇险船，准备抛救生圈。':'已抵达'+destName(id));
 }
}
function controls(){
 $('help').onclick=help;$('sound').onclick=sound;$('post').onclick=()=>journal();
 $('mapOpen').onclick=$('compass').onclick=chart;
 $('action').onclick=primary;$('close').onclick=hidePanel;
 $('veil').onclick=e=>{if(e.target===$('veil'))hidePanel()};
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:view.yaw,b:view.pitch};
 };
 canvas.onpointermove=e=>{
   if(!drag)return;
   view.lock=true;view.yaw=wrap(drag.a-(e.clientX-drag.x)*.006);
   view.pitch=clip(drag.b-(e.clientY-drag.y)*.002,.084,.586);dirty=true;
 };
 canvas.onlostpointercapture=()=>drag=null;canvas.ondblclick=homeView;
 for(const b of document.querySelectorAll('[data-key]')){
   const k=b.dataset.key;
   b.onpointerdown=e=>{
     e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('active');pressed.add(k);view.lock=false;
   };
   b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{pressed.delete(k);b.classList.remove('active')};
 }
 const aliases={ArrowUp:'w',ArrowDown:'s',ArrowRight:'d',ArrowLeft:'a'};
 const keyOf=e=>aliases[e.key]||e.key.toLowerCase();
 addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return;
   const k=keyOf(e);
   if(e.repeat)return;
   if(k==='escape'){if(panel)hidePanel();else help();return}
   if(panel){
     if(k==='m'&&panel==='chart')hidePanel();
     if(k===' '&&panel==='rescue'&&document.activeElement!==$('assist')){
       e.preventDefault();$('toss').click();
     }
     return;
   }
   if(['w','a','s','d'].includes(k)){pressed.add(k);view.lock=false;e.preventDefault()}
   if(k===' '){e.preventDefault();drop()}
   if(k==='m')chart();
   if(k==='r')homeView();
   if(k==='e')interact();
   if(k==='?')help();
 });
 addEventListener('keyup',e=>pressed.delete(keyOf(e)));
 addEventListener('resize',()=>{dirty=true});
 addEventListener('blur',()=>{resetKeys();save()});
 addEventListener('pagehide',save);
 document.onvisibilitychange=()=>{resetKeys();save();lastTime=performance.now();syncSound();dirty=true};
}
let lastTime=0,accum=0,lastSave=0,lastPaint=0,wasMoving=false;
function frame(now){
 const dt=clip((now-lastTime)/1000,0,.55);lastTime=now;
 if(!document.hidden&&!panel){
   accum+=dt;
   while(accum>=STEP_TIME){tickSimulation(STEP_TIME);accum-=STEP_TIME}
   const moving=!s.anchor||abs(wrap(chaseYaw()-view.yaw))>.008&&s.started&&!view.lock;
   const idle=soft||motionReduced;
   if(!idle||moving||s.started)visualTime+=dt;
   if(s.started&&now-lastSave>2500){save();lastSave=now}
   if(dirty||moving||wasMoving||!idle&&now-lastPaint>=30||s.started&&now-lastPaint>1350){
     drawScene(s,visualTime,soft&&moving);
     overlay();hud();syncSound();lastPaint=now;dirty=false;wasMoving=moving;
   }
 }
 requestAnimationFrame(frame);
}
async function start(){
 await setup();controls();homeView();
 drawScene(s,0);overlay();hud();
 $('loader').hidden=true;document.body.dataset.ready='yes';
 dirty=false;lastTime=lastPaint=performance.now();requestAnimationFrame(frame);
}
start().catch(error=>{$('loader').textContent='无法起航。'+error.message;console.error(error)});
