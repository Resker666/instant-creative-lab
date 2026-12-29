const $=id=>document.getElementById(id);
const canvas=$('canvas');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
const commons=`
uniform vec3 eye,axis,up,forward,lamp,footA,footB;
uniform vec2 size;
uniform float zoom,time;
uniform int studio;
const vec3 light=vec3(.57,-.65,.505);
vec4 perspective(vec3 v){
 vec3 rel=v-eye;
 float d=dot(rel,forward);
 return vec4(dot(rel,axis)*zoom*size.y/size.x,dot(rel,up)*zoom,d*1.0015-.16,d);
}
vec3 lightCoords(vec3 wp){
 vec3 u=normalize(cross(light,vec3(0.,0.,1.)));
 vec3 v=normalize(cross(u,light));
 vec3 rel=wp-vec3((footA.x+footB.x)*.5,0.,.87);
 return vec3(dot(rel,u),dot(rel,v),-dot(rel,normalize(light)))*.415;
}
`;
const vertexSource=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 pigment;
uniform mat4 bone;
uniform int pass;
out vec4 key;
out vec3 N,P;
void main(){
  vec4 pos=bone*vec4(position,1.);
  P=pos.xyz;N=mat3(bone)*normal;key=pigment;
  if(pass==1)gl_Position=vec4(lightCoords(P),1.);
  else if(pass==2)gl_Position=perspective(vec3(P.xy,-1.76-P.z));
  else gl_Position=perspective(P);
}`;
const fragmentSource=`
uniform sampler2D depth;
uniform int pass,kind;
in vec3 P,N;
in vec4 key;
out vec4 color;
float shadow(vec3 n){
 vec3 uv=lightCoords(P+n*.004)*.5+.5;
 if(any(greaterThan(abs(uv-.5),vec3(.498))))return 1.;
 float v=0.;
 for(int i=-1;i<=1;++i)for(int j=-1;j<=1;++j)
   v+=step(uv.z-.001,texture(depth,uv.xy+vec2(i,j)/1024.).r);
 return v/9.;
}
void main(){
 if(pass==1){color=vec4(1.);return;}
 if(kind==2 && P.z<-.88)discard;
 vec3 n=normalize(N),view=normalize(eye-P);
 float nd=max(0.,dot(n,light)),rim=pow(1.-max(0.,dot(n,view)),3.);
 float lit=kind==2?nd:shadow(n)*nd;
 vec3 rich=vec3(.57,.584,.694)+.11*n.z+lit*vec3(.52,.419,.26);
 float glint=max(0.,dot(n,normalize(vec3(.41,.83,.67))));
 rich+=glint*vec3(.6,.365,.155);
 vec3 rgb=key.rgb*rich;
 if(key.a>.3)rgb=mix(rgb,vec3(1.,.891,.546),.9);
 if(kind==2){
   rgb=mix(rgb,vec3(.651,.417,.487),.14);
   if(pass==2)rgb*=vec3(.69,.74,.89);
 }else{
   vec3 d=lamp-P;
   float halo=.09*max(0.,dot(n,normalize(d)))/(.06+dot(d,d));
   rgb+=vec3(.9,.41,.095)*halo;
   if(kind==1){
     float a=length((P.xy-footA.xy)*vec2(3.7,8.));
     float b=length((P.xy-footB.xy)*vec2(3.7,8.));
     float contact=max(exp(-a*a*1.32-6.*max(.0,footA.z-.106)),exp(-b*b*1.32-6.*max(.0,footB.z-.106)));
     rgb*=1.-.61*contact;
     rgb*=1.-.10*abs(P.y);
     rgb*=.975+.025*sin(P.x*275.+3.*sin(P.y*10.+P.x*7.)+1.8*sin(P.y*4.));
   }else{
     rgb+=rim*(.14+.4*glint)*vec3(1.,.58,.293);
   }
 }
 color=vec4(rgb,1.);
}`;
const quadSource=`
out vec2 st;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 st=p;gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const skySource=`
in vec2 st;
out vec4 color;
uniform sampler2D mirrorTex;
float hash(float x){return fract(sin(x*81.371)*9412.6);}
float noise(float x){return mix(hash(floor(x)),hash(floor(x)+1.),smoothstep(.0,1.,fract(x)));}
float mountain(float a,float i){
 return .011*noise(a*78.+i)+.026*noise(a*18.-i)+.051*noise(a*6.4+1.63*i)+.004*noise(a*210.+i*.5);
}
float bird(vec2 p,float f){
 float x=abs(p.x),y=p.y;
 return (1.-smoothstep(.75,1.,x))*(1.-smoothstep(.03,.13,abs(y-.26*sin(2.53*x)*sin(f))));
}
void main(){
 vec2 uv=(st-.5)*vec2(size.x/size.y,1.)*2.;
 if(studio==1){
   float grid=step(.988,fract(st.x*16.))+step(.988,fract(st.y*12.));
   color=vec4(mix(vec3(.303,.419,.517),vec3(.069,.115,.211),st.y)+.032*grid,1.);return;
 }
 vec3 ray=normalize(zoom*forward+uv.x*axis+uv.y*up);
 float a=ray.x+.3*ray.y,h=ray.z;
 vec3 sunlight=normalize(vec3(-.146,1.,.134));
 float d=length(ray-sunlight);
 vec3 sky=mix(vec3(1.,.746,.476),vec3(.913,.436,.376),smoothstep(.0,.129,h));
 sky=mix(sky,vec3(.247,.246,.432),smoothstep(.086,.333,h));
 sky+=vec3(.19,.138,.062)*exp(-8.*d);
 sky=mix(sky,vec3(1.,.908,.686),1.-smoothstep(.081,.082,d));
 float cloud=.55*noise(a*6.+h*174.+.04*time)+.45*noise(a*2.-h*190.);
 sky=mix(sky,vec3(1.,.812,.6),smoothstep(.68,.96,cloud)*.28);
 for(int i=0;i<5;++i){
   vec2 p=vec2(a+.031-.04*float(i)-time*.018,h-.18-.014*sin(float(i)*1.7)-.022*float(i));
   float b=bird(p/(.014+.003*float(i)),time*3.5+float(i)*2.7);
   sky=mix(sky,vec3(.172,.161,.245),b*.9);
 }
 for(int i=0;i<3;i++){
   float j=float(i);
   float top=mountain(a,j*5.)+.008-.031*j;
   vec3 m=mix(vec3(.678,.37,.431),vec3(.27,.261,.421),j*.5);
   sky=mix(sky,m,1.-smoothstep(top-.0014,top,h));
 }
 float seaEdge=-(eye.z+.88)/95.;
 if(h<seaEdge){
   vec3 w=eye-ray*(eye.z+.88)/h;
   float dep=length(w-eye);
   float n=noise(w.y*3.+.5*w.x+sin(time*1.6)*.36)+.45*noise(w.y*5.-w.x*1.1+cos(time*.82));
   float wave=sin(11.*w.y+1.4*w.x+3.5*n+time*1.65+.425*sin(9.*w.x-3.*w.y+time))*.5+.5;
   vec2 offset=vec2(n-.72,wave-.5)*(.007+.018*smoothstep(5.,32.,dep));
   vec4 mirror=texture(mirrorTex,clamp(st+offset,.001,.999));
   vec3 water=mix(vec3(.096,.237,.354),vec3(.42,.408,.536),smoothstep(2.,31.,dep));
   water=mix(water,vec3(.726,.48,.49),smoothstep(29.,85.,dep)*.65);
   float delta=abs(ray.x-sunlight.x+.068*(n-.7));
   float sparkle=pow(wave,6.)*exp(-14.*delta)*max(0.,ray.y);
   water+=sparkle*vec3(.91,.499,.153)+(n-.72)*vec3(.053,.067,.085)+.047*pow(wave,8.);
   sky=mix(water,mirror.rgb,mirror.a*.63);
 }
 color=vec4(sky,1.);
}`;
const glowSource=`
in vec2 st;
out vec4 color;
vec2 delta(vec3 p){
 vec4 q=perspective(p);
 return (st-.5-.5*q.xy/q.w)*vec2(size.x/size.y,1.)*q.w/zoom*2.;
}
void main(){
 float r=length(delta(lamp));
 vec3 glow=(.29*exp(-r*10.1)+.42*exp(-r*23.1))*vec3(1.,.6,.155);
 if(studio==0){
   vec2 p=delta(vec3(1.989,24.32,6.29));
   float q=length(p);
   float beam=smoothstep(0.,.76,-p.x)*(1.-smoothstep(.55,1.,abs(p.y-.037*p.x)/(.146+max(0.,-p.x)*.118)));
   glow+=vec3(1.,.66,.26)*(.63*exp(-q*1.8)+beam*max(.0,1.+p.x*.077)*(.11+.101*cos(time*2.14)));
 }
 color=vec4(glow,1.);
}`;
function program(v,f){
 const p=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const sh=gl.createShader(type);
   gl.shaderSource(sh,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+commons+source);
   gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(p,sh);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   let name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name);
 }
 return {p,u};
}
function storeMesh(mesh){
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 for(const [i,k,sz] of [[0,'p',3],[1,'n',3],[2,'c',4]]){
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh[k]),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sz,gl.FLOAT,false,0,0);
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(mesh.idx),gl.STATIC_DRAW);
 gl.bindVertexArray(null);
 return {vao,count:mesh.idx.length};
}
async function island(){
 const compressed=Uint8Array.from(atob('__ISLAND__'),c=>c.charCodeAt(0));
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'));
 const raw=new DataView(await new Response(stream).arrayBuffer());
 const data={p:[],n:[],c:[],idx:[]};
 for(let b=0;b<raw.byteLength;b+=22){
   const v=[0,6,12].map(start=>[0,2,4].map(j=>raw.getInt16(b+start+j,true)/2000));
   const n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));
   const color=[18,19,20,21].map(j=>raw.getUint8(b+j)/255);
   for(const p of v){data.p.push(...add([3,24,-.88],mul(p,.75)));data.n.push(...n);data.c.push(...color);data.idx.push(data.idx.length)}
 }
 return storeMesh(data);
}
function buffer(n,isDepth){
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,isDepth?gl.NEAREST:gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 if(isDepth){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,n,n,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 }else{
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   let rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 }
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('FBO');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);
 return {n,fb,tex};
}
const stored={};
let model,world,glow,shadow,reflection,coast,lastRig,camera;
let locked=true,wind=1,studio=false,showRig=false,azimuth=.22,elevation=.064,magnify=1;
async function initGL(){
 if(!gl||!window.DecompressionStream)throw Error('Requires WebGL2 and DecompressionStream');
 model=program(vertexSource,fragmentSource);world=program(quadSource,skySource);glow=program(quadSource,glowSource);
 shadow=buffer(1024,true);reflection=buffer(512,false);coast=await island();
 for(let [name,m] of Object.entries(meshes))stored[name]=storeMesh(m);
 gl.clearColor(0,0,0,0);
}
function render(t){
 const r=sample(t,locked,wind);lastRig=r;
 const h=canvas.height,w=canvas.width;
 const a=azimuth,b=elevation,z=2.59*magnify*min(1,w/h/.94);
 const front=[-sin(a)*cos(b),cos(a)*cos(b),-sin(b)],axis=[cos(a),sin(a),0],up=cross(axis,front);
 const center=[r.x+(studio?-.24:.54),0,1.005],eye=sub(center,mul(front,studio?3.29:4.24));
 const lantern=pt(r.bones.lantern,[0,0,-.212]);
 camera={eye,axis,up,front,z};
 function use(m){
   gl.useProgram(m.p);
   const u=m.u;
   for(const [k,v] of Object.entries({eye,axis,up,forward:front,footA:r.legs[0].ankle,footB:r.legs[1].ankle,lamp:lantern}))if(u[k])gl.uniform3fv(u[k],v);
   if(u.size)gl.uniform2f(u.size,w,h);
   if(u.zoom)gl.uniform1f(u.zoom,z);
   if(u.time)gl.uniform1f(u.time,t);
   if(u.studio)gl.uniform1i(u.studio,+studio);
 }
 function solid(asset,bone,kind){
   gl.uniformMatrix4fv(model.u.bone,false,matrix(bone));
   gl.uniform1i(model.u.kind,kind);
   gl.bindVertexArray(asset.vao);gl.drawElements(gl.TRIANGLES,asset.count,gl.UNSIGNED_INT,0);
 }
 function terrain(pass,dest){
   gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fb??null);
   gl.viewport(0,0,dest?.n??w,dest?.n??h);
   gl.enable(gl.DEPTH_TEST);if(pass)gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
   use(model);gl.uniform1i(model.u.pass,pass);
   gl.bindTexture(gl.TEXTURE_2D,pass===1?null:shadow.tex);gl.uniform1i(model.u.depth,0);
   if(!studio&&pass!==1)solid(coast,F(),2);
   if(pass!==2){
     if(!studio)solid(stored.jetty,F(),1);
     for(const [key,bone] of Object.entries(r.bones))solid(stored[key],bone,0);
   }
   gl.bindVertexArray(null);
 }
 terrain(1,shadow);if(!studio)terrain(2,reflection);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);use(world);gl.bindTexture(gl.TEXTURE_2D,reflection.tex);
 gl.uniform1i(world.u.mirrorTex,0);gl.drawArrays(gl.TRIANGLES,0,3);
 terrain(0,null);
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use(glow);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
}
