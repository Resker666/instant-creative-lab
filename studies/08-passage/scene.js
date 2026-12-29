const $=id=>document.getElementById(id);
const canvas=$('ocean'),gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
const view={yaw:-.073,pitch:.172,lock:false},motionReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let soft=false,shapes,water,mirrorTex,mirrorBuffer,camera;
const buffers={};
async function setup(){
 if(!gl)throw Error('请使用开启硬件加速、支持 WebGL 2 的浏览器。');
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 soft=!!(ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
 shapes=program(shapeV,shapeF);water=program(seaV,seaF);
 await loadModels();
 for(const [key,obj] of Object.entries(meshes))buffers[key]=storeMesh(obj);
 mirrorTex=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,mirrorTex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,256,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const e of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,e,gl.CLAMP_TO_EDGE);
 mirrorBuffer=gl.createFramebuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorBuffer);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirrorTex,0);
 const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,512,256);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('海面倒影初始化失败');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function project(p){
 const {eye,gaze,right,up,zoom}=camera,v=sub(p,eye),d=dot(v,gaze);
 const k=innerHeight*zoom*.5/d;
 return [innerWidth/2+dot(v,right)*k,innerHeight/2-dot(v,up)*k,d];
}
function drawScene(s,t,low=false){
 const w=innerWidth,h=innerHeight,aspect=w/h;
 const k=min(devicePixelRatio,Math.sqrt((low?220000:2040000)/(w*h)));
 if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
   canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
 }
 const weather=skyAt(s.time),{sun,day,dusk,rain,fog,rough}=weather;
 const motion=clip(abs(s.speed)/8),dir=[sin(s.yaw),cos(s.yaw)];
 const a=view.yaw,b=view.pitch+.028*motion;
 const zoom=min(1.86,1.015+aspect*.614),back=11.77+motion*2.5;
 const eye=[s.p[0]-sin(a)*back,s.p[1]-cos(a)*back,5.19+1.45*motion+(b-.172)*11];
 const gaze=[sin(a)*cos(b),cos(a)*cos(b),-sin(b)],right=[cos(a),-sin(a),0],up=cross(right,gaze);
 camera={eye,gaze,right,up,zoom};
 const alt=.031+.439*abs(day),azi=-.394*sin(TAU*weather.hour/24);
 const lightDir=[sin(azi)*cos(alt),cos(azi)*cos(alt),sin(alt)];
 const bob=.077*sin(t*2.25)*(.59+rough),pitch=.019*cos(t*1.51)*(.62+rough)+motion*.048;
 const boat=pose([...s.p,bob],PI/2-s.yaw,pitch,s.turn*motion*.086+.046*sin(t*1.99)*(.73+rough));
 const lamp=pt(boat,[-.276,-.41,2.99]);
 function use(prog){
   const {u}=prog;gl.useProgram(prog.p);
   gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.gaze,gaze);gl.uniform3fv(u.upDir,up);gl.uniform3fv(u.rightDir,right);
   gl.uniform2f(u.aspectZoom,aspect,zoom);gl.uniform3fv(u.lightDir,lightDir);gl.uniform4f(u.climate,sun,dusk,rain,fog);
   return u;
 }
 function draw(id,b=F()){
   const {vao,count}=buffers[id];
   gl.uniformMatrix4fv(shapes.u.model,false,matrix(b));gl.bindVertexArray(vao);
   gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
 }
 function geometry(reflect){
   const u=use(shapes);gl.enable(gl.DEPTH_TEST);
   gl.uniform1f(u.flip,reflect?-1:1);gl.uniform3fv(u.lamp,lamp);
   // Cut away only scenery between the chase camera and the mailboat.
   gl.uniform1f(u.cut,back-2.51);
   draw('shoals');
   for(const port of ports)draw(port.id);
   draw('blades',pose([24,-.98,8.36],0,t*.84+.62));
   draw('tower',scaled(pose([-14,-72,1.98]),1.304));
   for(const [x,y,r,size] of [[-20,-75,.34,1.84],[29,0,.18,1.55],[-88,60,-.74,1.69],[94,63,-.38,1.48],[100,62,.48,1.68],[104,66,-.19,1.76]]){
     draw('cottage',scaled(pose([x,y,1.98],r),size));
   }
   gl.uniform1f(u.cut,0);
   if(distress(s))draw('skiff',pose([...castaway(s.time),.13*sin(t*2.1)],.31,.07*cos(t*1.8),.09*sin(t*2.4)));
   if(!reflect){
     for(let i=0;i<7;i++){
       const q=t*.116+i*.294;
       draw('bird',pose([-3+cos(q)*17+i*1.5,-44+sin(q)*9,8+i*.648+sin(q*3)],q+PI/2,0,.19*sin(t*3.8+i)));
     }
   }
   draw('boat',boat);
   draw('pennant',compose(boat,pose([.95,.05,3.89],-.207+.16*sin(t*5.72),.078*sin(t*4))));
   draw('scarf',compose(boat,pose([-1.63,-.506,1.8],.1+.17*sin(t*6.7),.16*cos(t*4.39))));
   if(s.rescued)draw('passenger',boat);
   gl.bindVertexArray(null);
 }
 gl.bindTexture(gl.TEXTURE_2D,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorBuffer);
 gl.viewport(0,0,512,256);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 geometry(true);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.viewport(0,0,canvas.width,canvas.height);
 gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
 const u=use(water);
 gl.bindTexture(gl.TEXTURE_2D,mirrorTex);gl.uniform1i(u.mirror,0);
 gl.uniform2fv(u.vessel,s.p);gl.uniform2fv(u.course,dir);
 gl.uniform1f(u.clockTime,t);gl.uniform1f(u.motion,motion);gl.uniform1f(u.rough,rough);
 gl.uniform3fv(u['coast[0]'],ports.flatMap(port=>[...port.p,port.r*.97]));
 gl.drawArrays(gl.TRIANGLES,0,3);
 geometry(false);
}
