const guide=$('guide'),ctx=guide.getContext('2d');
let frame=57,playing=false,poster=true,request=0,zero=0,previewWidth=1200,previousDraw=0;
function project(p){
 const {eye,axis,up,front,z}=camera, v=sub(p,eye), k=z*canvas.height/(2*dot(v,front));
 return [canvas.width/2+dot(v,axis)*k,canvas.height/2-dot(v,up)*k];
}

function drawGuide(){
 ctx.clearRect(0,0,guide.width,guide.height);
 if(!showRig)return;
 const scale=guide.height/720;
 ctx.lineCap='round';ctx.lineJoin='round';
 function line(points,color,thick){
   ctx.beginPath();
   points.forEach((p,i)=>i?ctx.lineTo(...project(p)):ctx.moveTo(...project(p)));
   ctx.strokeStyle='#0b2038cc';ctx.lineWidth=(thick+3)*scale;ctx.stroke();
   ctx.strokeStyle=color;ctx.lineWidth=thick*scale;ctx.stroke();
 }
 function dotAt(p,r,c){
   ctx.beginPath();ctx.arc(...project(p),r*scale,0,TAU);
   ctx.fillStyle=c;ctx.fill();ctx.lineWidth=1.8*scale;ctx.strokeStyle='#0b2038';ctx.stroke();
 }
 for(const limb of lastRig.lines)line(limb,'#7efff6',3);
 for(const limb of lastRig.lines)for(const joint of limb)dotAt(joint,4.6,'#fff9db');
 for(const chain of lastRig.chains){
   line(chain,'#ffda7a',1.5);
   for(const p of chain)dotAt(p,2.5,'#ffda7a');
 }
 const offsets=[];
 for(const leg of lastRig.legs)if(leg.stance){
   const target=[leg.target,leg.ankle[1],0];
   const base=[leg.ankle[0],leg.ankle[1],0];
   if(!locked)line([base,target],'#ff7168',4);
   line([base,leg.ankle],'#7efff6',2);
   dotAt(base,4,'#7efff6');dotAt(target,6,'#ffce61');
   offsets.push((leg.side==='R'?'右脚':'左脚')+'  '+(100*abs(base[0]-target[0])).toFixed(2)+' cm');
 }
 ctx.save();
 const size=max(15,canvas.width*.024);
 ctx.font='600 '+size+'px system-ui,sans-serif';
 const info='偏移   '+offsets.join('   ');
 ctx.fillStyle='#0b2038de';ctx.fillRect(.65*size,.65*size,ctx.measureText(info).width+1.45*size,1.95*size);
 ctx.fillStyle='#ffda7a';ctx.fillText(info,1.35*size,1.97*size);ctx.restore();
}

function draw(){
 const t=frame/FPS;
 render(t);drawGuide();
 const {s,legs}=lastRig;
 $('phase').textContent=t<START?'准备出发':t<END?'第 '+min(N,Math.floor(s)+1)+' 步':t<END+1.09?'停步举灯':'望向灯塔';
 for(const leg of legs){
   const tag=$(leg.side);
   tag.dataset.down=leg.stance?'yes':'no';
   tag.textContent=(leg.side==='R'?'右脚':'左脚')+(leg.stance?'着地':'抬起');
 }
 $('clock').textContent=t.toFixed(2);
 $('seek').value=frame;
 $('seek').setAttribute('aria-valuetext','第 '+(frame+1)+' 帧，共 '+TOTAL+' 帧');
}
function fit(){
 const full=4*Math.round(clip(canvas.clientWidth*(window.devicePixelRatio||1),640,1600)/4);
 const w=playing?min(full,previewWidth):full;
 if(canvas.width!==w){
   canvas.width=guide.width=w;canvas.height=guide.height=w*3/4;
   return true;
 }
 return false;
}
function playbackUI(){
 $('playText').textContent=playing?'暂停':poster?'播放全片':frame===TOTAL-1?'重播':frame===0?'播放':'继续';
 $('playIcon').setAttribute('d',playing?'M4 3H8V17H4ZM12 3H16V17H12Z':'M4 2L18 10L4 18Z');
}
function pause(){
 playing=false;cancelAnimationFrame(request);playbackUI();if(fit())draw();
}
function seek(to){
 poster=false;frame=clip(to,0,TOTAL-1);playing=false;cancelAnimationFrame(request);fit();draw();playbackUI();
}
function tick(now){
 if(!playing)return;
 const f=clip(Math.floor((now-zero)*FPS/1000),0,TOTAL);
 if(f===TOTAL){seek(TOTAL-1);return}
 if(f!==frame){
   // On slow drivers reduce playback cost. Paused inspection stays at full resolution.
   if(now-previousDraw>125 && previewWidth>400){
     previewWidth=previewWidth>720?720:400;fit();
   }
   previousDraw=now;frame=f;draw();
 }
 request=requestAnimationFrame(tick);
}
function play(){
 if(playing){pause();return}
 if(poster||frame===TOTAL-1)frame=0;
 poster=false;playing=true;fit();
 draw();playbackUI();
 previousDraw=performance.now();zero=previousDraw-1000*frame/FPS;
 request=requestAnimationFrame(tick);
}
function hints(){
 $('note').textContent=showRig?(locked?'金点标出落脚位置。取消锁定后，红线会标出靴底偏离金点的距离。':'红线连接实际脚位和目标落脚点。观察支撑脚在木板上前后滑动的距离。'):
   studio?'左右拖动转一圈，看背包和提灯。上下拖动可以俯视角色。':'拖动画面转动视角。试着打开骨骼，逐帧观察靴底与木板的接触。';
}
function resetCamera(){
 azimuth=studio?.72:.22;elevation=studio?.09:.064;magnify=1;draw();
}
function setView(value){
 studio=value;
 $('coastView').setAttribute('aria-pressed',String(!studio));$('figure').setAttribute('aria-pressed',String(studio));
 resetCamera();hints();
}
function snapshot(){
 const img=document.createElement('canvas');img.width=canvas.width;img.height=canvas.height;
 const out=img.getContext('2d');out.drawImage(canvas,0,0);out.drawImage(guide,0,0);
 const n=String(frame+1).padStart(3,'0');
 img.toBlob(blob=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);
   a.download='red-scarf-'+n+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 });
}
function bind(){
 $('inspect').onclick=()=>{
   showRig=$('skeleton').checked=true;
   locked=$('lock').checked=false;
   frame=116;poster=false;pause();setView(false);
   if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'start'});
 };
 $('play').onclick=play;$('prev').onclick=()=>seek(frame-1);$('next').onclick=()=>seek(frame+1);
 $('seek').max=TOTAL-1;
 $('seek').oninput=e=>seek(+e.target.value);
 $('skeleton').onchange=e=>{showRig=e.target.checked;hints();drawGuide()};
 $('lock').onchange=e=>{locked=e.target.checked;draw()};
 $('wind').oninput=e=>{wind=e.target.value/100;$('windValue').textContent=e.target.value+'%';draw()};
 $('coastView').onclick=()=>setView(false);$('figure').onclick=()=>setView(true);
 $('reset').onclick=resetCamera;$('save').onclick=snapshot;
 let drag;
 canvas.onpointerdown=e=>{
   if(!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,azimuth,elevation];
 };
 canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary)return;
   azimuth=drag[2]-(e.clientX-drag[0])*TAU/canvas.clientWidth;
   elevation=clip(drag[3]+(e.clientY-drag[1])*2/canvas.clientHeight,studio?-.48:.015,.91);
   draw();
 };
 canvas.onlostpointercapture=()=>{drag=null};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 document.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input'))return;
   if(e.code==='Space'&&!e.target.matches('button'))play();
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')seek(frame+(e.key==='ArrowRight'?1:-1));
   else return;
   e.preventDefault();
 });
 new ResizeObserver(()=>{if(fit())draw()}).observe(canvas);
}
initGL().then(()=>{
 fit();draw();bind();
 // Choose a conservative initial cap for software rasterizers.
 const debug=gl.getExtension('WEBGL_debug_renderer_info');
 if(debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))previewWidth=400;
 $('message').hidden=true;document.body.dataset.ready='yes';
}).catch(e=>{
 console.error(e);
 $('message').textContent='未能启动三维画面。请使用开启 WebGL 2 的新版浏览器，或播放实验包里的 walk.mp4。';
 document.querySelectorAll('input,button').forEach(el=>el.disabled=true);
});
