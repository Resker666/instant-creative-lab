const $=id=>document.getElementById(id),canvas=$('game');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
const stored={};
let solid,sky,fx,camera,depth,depthTarget,lastRoom=null,slow=false;
let beamLevel=.69;
async function startGL(){
 if(!gl||!window.DecompressionStream)throw Error('WebGL 2 / DecompressionStream');
 await readModels();
 solid=program(meshVS,meshFS);sky=program(quadVS,skyFS);fx=program(quadVS,effectsFS);
 for(const [key,mesh] of Object.entries(meshes))stored[key]=storeMesh(mesh);
 depthTarget=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,depthTarget);
 depth=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,depth);
 for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST);
 for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1024,1024,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth texture');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 slow=Boolean(info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
}
function fit(active=false){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const cap=active&&slow?420:active?1260:1760;
 const ratio=Math.min(devicePixelRatio||1.0,cap/Math.max(w,h));
 const x=Math.max(1,Math.round(w*ratio)),y=Math.max(1,Math.round(h*ratio));
 if(x!==canvas.width||y!==canvas.height){canvas.width=x;canvas.height=y}
}
function drawScene(s,t,epilogue=0){
 const {world,objects,light}=animate(s,t,epilogue);
 const w=canvas.width,h=canvas.height;
 camera=panel==='keeper'?conversationCamera(s,canvas.clientWidth,canvas.clientHeight):
    cameraFor(s,canvas.clientWidth,canvas.clientHeight,epilogue);
 let intensity=beamLevel;
 if(s.outcome&&s.outcome!=='dawn'){
   const tt=epilogue%3.94;
   intensity=tt<.43||tt>.85&&tt<1.28||tt>1.75&&tt<3.08?1:.11;
 }
 function use(shader){
   const {u,p}=shader;
   gl.useProgram(p);
   for(const [name,v] of Object.entries({eye:camera.eye,axis:camera.axis,up:camera.up,forward:camera.forward,hero:[...s.pos,1],lantern:light})){
     if(u[name])gl.uniform3fv(u[name],v);
   }
   if(u.size)gl.uniform2f(u.size,w,h);
   if(u.zoom)gl.uniform1f(u.zoom,camera.z);
   if(u.inside)gl.uniform1i(u.inside,+s.inside);
   if(u.clock)gl.uniform1f(u.clock,t);
   if(u.beam)gl.uniform1f(u.beam,intensity);
   if(u.night)gl.uniform1f(u.night,s.outcome==='dawn'?0:s.outcome?.88:.19);
 }
 function batch(items,dynamic=false){
   for(const [name,f] of items){
     const asset=stored[name];
     const kind=dynamic?0:name==='tower'?5:name==='pier'?3:name==='land'?1:2;
     gl.uniform1i(solid.u.kind,kind);
     gl.uniformMatrix4fv(solid.u.model,false,matrix(f));
     gl.bindVertexArray(asset.vao);gl.drawElements(gl.TRIANGLES,asset.count,gl.UNSIGNED_INT,0);
   }
   gl.bindVertexArray(null);
 }
 if(lastRoom!==s.inside){
   use(solid);
   gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,depthTarget);
   gl.viewport(0,0,1024,1024);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(solid.u.pass,1);batch(world);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);lastRoom=s.inside;
 }
 gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);use(sky);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);use(solid);
 gl.bindTexture(gl.TEXTURE_2D,depth);gl.uniform1i(solid.u.pass,0);gl.uniform1i(solid.u.atlas,0);
 batch(world);batch(objects,true);
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 use(fx);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
}
