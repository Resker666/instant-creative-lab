const $=id=>document.getElementById(id);
const canvas=$('canvas');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
const LAST=RATE*LENGTH-1;
const cards=[],assets={};
let model,world,glow,reflection,water;
let frame=508,cover=true,playing=false,fixed=false,allowed=true;
let startTime=0,raf=0,prior=0,capWidth=1220;
let audioCtx,audioData,sourceNode;

async function prepare(){
 if(!gl||!window.DecompressionStream)throw Error('WebGL 2 or DecompressionStream unavailable');
 const compressed=Uint8Array.from(atob('__ISLAND__'),c=>c.charCodeAt(0));
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'));
 loadIsland(new DataView(await new Response(stream).arrayBuffer()));
 model=program(vertexSource,fragmentSource);
 world=program(quadSource,skySource);
 glow=program(quadSource,overlaySource);
 for(const [name,mesh] of Object.entries(meshes))assets[name]=storeMesh(mesh);
 reflection=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,reflection);
 water=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,water);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,512,256,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,512,256);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,water,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Reflection pass unavailable');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,0);
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 if(info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))capWidth=480;
}

function paintScene(scene){
 const {objects,uniforms}=scene,w=canvas.width,h=canvas.height;
 function use({p,u}){
   gl.useProgram(p);gl.uniform2f(u.size,w,h);
   for(const [key,v] of Object.entries(uniforms))if(u[key]){
     if(Array.isArray(v))gl.uniform3fv(u[key],v);else gl.uniform1f(u[key],v);
   }
 }
 function drawObject([name,transform]){
   gl.uniformMatrix4fv(model.u.bone,false,transform);
   gl.uniform1i(model.u.material,name==='island'?2:+(name==='jetty'));
   const mesh=assets[name];gl.bindVertexArray(mesh.vao);
   gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);
 }
 const wipe=gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT;
 gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,reflection);
 gl.viewport(0,0,512,256);gl.clear(wipe);gl.enable(gl.DEPTH_TEST);
 use(model);gl.uniform1i(model.u.reflected,1);drawObject(objects[0]);gl.bindVertexArray(null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(wipe);
 gl.disable(gl.DEPTH_TEST);use(world);gl.bindTexture(gl.TEXTURE_2D,water);
 gl.uniform1i(world.u.water,0);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.useProgram(model.p);gl.uniform1i(model.u.reflected,0);
 for(const item of objects)drawObject(item);
 gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 use(glow);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
}

function fit(){
 const native=20*Math.round(clip(canvas.clientWidth*(window.devicePixelRatio||1),720,1920)/20);
 const w=playing?min(native,capWidth):native;
 if(w===canvas.width)return false;
 canvas.width=w;canvas.height=w*9/20;
 return true;
}
function show(){
 const t=frame/RATE,scene=stage(t,fixed),i=scene.shot;
 fit();paintScene(scene);
 $('seek').value=frame;$('clock').textContent=t.toFixed(2)+' s';
 $('number').textContent='0'+(i+1)+' / 08';$('shot').textContent=shots[i][1];
 $('lens').textContent=fixed?'连续跟拍':shots[i][2];
 $('progress').style.width=100*frame/LAST+'%';
 $('counter').textContent=String(frame+1).padStart(3,'0')+' / 720 帧';
 for(const [id,card] of cards.entries())card.setAttribute('aria-current',String(id===i));
 $('seek').setAttribute('aria-valuetext',t.toFixed(2)+' 秒，第 '+(frame+1)+' 帧');
}
function stopSound(){
 if(sourceNode){sourceNode.stop();sourceNode.disconnect();sourceNode=null}
}
function audioUI(){
 $('sound').setAttribute('aria-pressed',String(allowed));
 $('waves').setAttribute('d',allowed?'M15 8Q19 12 15 16M18 5Q25 12 18 19':'M15 8L23 16M15 16L23 8');
}
function startSound(){
 stopSound();
 if(!playing||!allowed)return;
 try{
   if(!audioCtx){
     audioCtx=new AudioContext();
     const tracks=soundField();audioData=audioCtx.createBuffer(2,SR*LENGTH,SR);
     tracks.forEach((samples,k)=>audioData.copyToChannel(samples,k));
   }
   audioCtx.resume();
   sourceNode=audioCtx.createBufferSource();
   sourceNode.buffer=audioData;sourceNode.connect(audioCtx.destination);
   sourceNode.start(0,frame/RATE);
 }catch(e){allowed=false;audioUI();console.warn(e)}
}
function playUI(){
 $('playText').textContent=playing?'暂停':cover?'播放全片':frame===LAST?'重播':frame===0?'播放':'继续';
 $('playIcon').setAttribute('d',playing?'M4 3H8V17H4ZM12 3H16V17H12Z':'M4 2L18 10L4 18Z');
}
function go(to){
 playing=cover=false;cancelAnimationFrame(raf);stopSound();
 frame=clip(to,0,LAST);show();playUI();
}
function tick(now){
 if(!playing)return;
 const current=max(0,Math.floor((now-startTime)*RATE/1000));
 if(current>LAST){go(LAST);return}
 if(current!==frame){
   if(now-prior>149&&capWidth>480)capWidth=capWidth>800?800:480;
   prior=now;frame=current;show();
 }
 raf=requestAnimationFrame(tick);
}
function toggle(){
 if(playing){go(frame);return}
 if(cover||frame===LAST)frame=0;
 cover=false;playing=true;
 playUI();show();startSound();
 prior=performance.now();startTime=prior-1000*frame/RATE;raf=requestAnimationFrame(tick);
}
function setCamera(isFixed){
 fixed=isFixed;$('edited').setAttribute('aria-pressed',String(!fixed));$('follow').setAttribute('aria-pressed',String(fixed));
 show();
}
function save(){
 if(playing)go(frame);
 const name='reply-'+(fixed?'follow-':'cut-')+String(frame+1).padStart(3,'0')+'.png';
 canvas.toBlob(data=>{
   const link=document.createElement('a');link.href=URL.createObjectURL(data);link.download=name;
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
 });
}
function bind(){
 for(const [i,[time,label]] of shots.entries()){
   const button=document.createElement('button');
   const pic=document.createElement('span');pic.className='image';pic.style.backgroundPosition=(100*i/7)+'% center';
   const caption=document.createElement('span');caption.className='caption';caption.textContent=label;
   const stamp=document.createElement('time');stamp.textContent=time.toFixed(2)+'s';caption.append(stamp);
   button.append(pic,caption);button.onclick=()=>go(Math.round(time*RATE));
   button.title='前往第 '+(i+1)+' 段';cards.push(button);$('chapters').append(button);
   if(i>0){
     const tick=document.createElement('span');tick.className='tick';tick.style.left=time*RATE/LAST*100+'%';$('track').append(tick);
   }
 }
 $('seek').max=LAST;$('seek').oninput=e=>go(+e.target.value);
 $('prev').onclick=()=>go(frame-1);$('next').onclick=()=>go(frame+1);
 $('edited').onclick=()=>setCamera(false);$('follow').onclick=()=>setCamera(true);
 $('play').onclick=canvas.onclick=toggle;$('save').onclick=save;
 $('sound').onclick=()=>{allowed=!allowed;audioUI();startSound()};
 document.addEventListener('keydown',e=>{
   if(e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Space'&&!e.target.matches('button'))toggle();
   else if(e.key==='ArrowRight'||e.key==='ArrowLeft')go(frame+(e.key==='ArrowRight'?1:-1));
   else return;
   e.preventDefault();
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)go(frame)});
 new ResizeObserver(()=>{if(fit())show()}).observe(canvas);
}
prepare().then(()=>{
 bind();show();$('notice').hidden=true;document.body.dataset.ready='yes';
}).catch(reason=>{
 console.error(reason);
 $('notice').textContent='请使用支持 WebGL 2 的新版浏览器，或直接播放实验包中的 reply.mp4。';
 document.querySelectorAll('button,input').forEach(b=>b.disabled=true);
});
