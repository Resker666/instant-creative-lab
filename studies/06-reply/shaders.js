// Shared between the standalone WebGL 2 viewer and the desktop OpenGL render.
const commons=`
uniform vec3 eye,axis,up,forward,lamp,beacon,footA,footB;
uniform float zoom,lampPower,towerPower,time,rain,clearSky;
uniform vec2 size;
vec4 project(vec3 p){
 vec3 v=p-eye;
 float d=dot(v,forward);
 return vec4(dot(v,axis)*zoom*size.y/size.x,dot(v,up)*zoom,d*1.0006-.096,d);
}
vec3 fogCol(){return mix(mix(vec3(.99,.621,.449),vec3(.488,.601,.735),rain),vec3(.99,.58,.435),clearSky);}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-u*2.);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
`;
const vertexSource=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 pigment;
uniform mat4 bone;
uniform int reflected;
out vec3 P,N;
out vec4 col;
void main(){
 P=(bone*vec4(position,1.)).xyz;
 N=mat3(bone)*normal;
 col=pigment;
 gl_Position=project(reflected==1?vec3(P.xy,-1.76-P.z):P);
}`;
const fragmentSource=`
in vec3 P,N;
in vec4 col;
out vec4 color;
uniform int material,reflected;
void main(){
 if(P.z<-.879)discard;
 vec3 n=normalize(N),view=normalize(eye-P);
 vec3 light=normalize(vec3(.73,-.91,.86));
 float key=max(0.,dot(n,light));
 float rim=pow(1.-clamp(dot(n,view),0.,1.),3.);
 float back=max(0.,dot(n,vec3(-.22,.83,.51)));
 vec3 amb=mix(vec3(.57,.55,.64),vec3(.394,.489,.648),rain)+n.z*.085;
 amb-=clearSky*vec3(.08,.081,.04);
 vec3 lit=mix(vec3(.65,.45,.272),vec3(.413,.37,.321),rain);
 vec3 rgb=col.rgb*(amb+key*lit+back*vec3(.55,.39,.22)*(1.-.56*rain));
 rgb+=vec3(.991,.637,.365)*rim*(.068+back*.61)*(1.-.65*rain);
 vec3 d=lamp-P;
 float dl=dot(d,d);
 float warmth=lampPower*(.124*max(0.,dot(n,normalize(d)))+.018)/(.109+dl);
 rgb+=vec3(1.,.473,.15)*warmth;
 vec3 l=beacon-P;
 rgb+=towerPower*vec3(.86,.394,.13)*max(0.,dot(n,normalize(l)))*2.8/(1.+dot(l,l));
 if(material==1){
   float a=length((P.xy-footA.xy)*vec2(3.7,8.));
   float b=length((P.xy-footB.xy)*vec2(3.7,8.));
   float contact=max(exp(-a*a*1.32-6.*max(.0,footA.z-.106)),exp(-b*b*1.32-6.*max(.0,footB.z-.106)));
   rgb*=.974-.59*contact+.026*sin(P.x*236.+sin(P.y*14.)*2.);
   rgb+=rain*(.023+.34*warmth)*vec3(.9,.75,.6);
 }else if(material==2){
   if(col.a>.7)rgb=mix(vec3(.13,.188,.22),vec3(1.22,1.09,.69),towerPower)*(.64+.36*col.a);
   else if(col.a>.2)rgb=mix(rgb,vec3(1.,.733,.368),.86);
 }else if(col.a>.89)rgb=mix(vec3(.216,.148,.094),vec3(1.37,1.224,.737),lampPower);
 else if(col.a>.3)rgb=vec3(1.);
 float distanceToEye=length(eye-P);
 float fog=1.-exp(-max(distanceToEye-2.,0.)*(.003+.0135*rain));
 if(material==2 && col.a>.7)fog*=1.-towerPower*.87;
 rgb=mix(rgb,fogCol()*.819,fog);
 if(reflected==1)rgb*=vec3(.672,.72,.8);
 color=vec4(rgb,1.);
}`;
const quadSource=`
out vec2 st;
void main(){
 vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 st=q;gl_Position=vec4(q*2.-1.,0.,1.);
}`;
const skySource=`
in vec2 st;
out vec4 color;
uniform sampler2D water;
float ridge(float a,float j){
 return .009*noise(vec2(a*98.,j))+.024*noise(vec2(a*29.,j))+.067*noise(vec2(a*8.5,j))+.019*noise(vec2(a*4.,j));
}
void main(){
 vec2 uv=(st-.5)*vec2(size.x/size.y,1.)*2.;
 vec3 ray=normalize(zoom*forward+uv.x*axis+uv.y*up);
 float a=atan(ray.x,ray.y),h=ray.z;
 float seaEdge=-(eye.z+.88)/96.;
 vec3 dusk=fogCol(),sky;
 vec3 sun=normalize(vec3(-.166,1.,.126-.051*clearSky));
 if(h<seaEdge){
   vec3 w=eye-ray*(eye.z+.88)/h;
   float dep=length(w-eye);
   vec2 q=vec2(w.x*.71+w.y*.17,w.y*3.4+time*.48);
   float n=noise(q)+.61*noise(q*1.57-time*.21);
   float wave=.5+.5*sin(13.*w.y+w.x*1.357+4.76*n+time*2.19+.71*sin(6.9*w.x-3.*w.y+time));
   vec4 island=texture(water,clamp(st+vec2(n-.86,wave-.5)*(.008+.013*smoothstep(3.,53.,dep)),.001,.999));
   sky=mix(vec3(.036,.148,.24),vec3(.27,.396,.573),smoothstep(2.,29.,dep));
   sky=mix(sky,dusk*.775,smoothstep(22.,96.,dep));
   float shimmer=pow(wave,5.)*exp(-14.*abs(ray.x-sun.x+.08*(n-.8)))*max(0.,ray.y);
   sky+=(n-.77)*.073+.051*pow(wave,7.)+vec3(1.,.642,.299)*shimmer*(1.-.94*rain);
   sky=mix(sky,island.rgb,island.a*.71);
 }else{
   float d=length(ray-sun);
   vec3 top=mix(vec3(.24,.235,.452),vec3(.126,.234,.378),rain);
   top=mix(top,vec3(.065,.107,.268),clearSky);
   sky=mix(dusk,top,pow(smoothstep(.0,.327,h),.59));
   float shine=(1.-rain)*(1.-smoothstep(.0,.33,clearSky));
   sky+=vec3(.9,.44,.174)*exp(-d*11.)*(1.-rain)*.59;
   sky=mix(sky,vec3(1.,.898,.631),shine*(1.-smoothstep(.062,.064,d)));
   vec2 p=vec2(a+time*.018,h*3.4);
   float cloud=.54*noise(p*5.1)+.27*noise(p*10.9)+.15*noise(p*23.)+.068*noise(p*58.);
   float mist=smoothstep(.387,.78,cloud+.109*rain)*smoothstep(.02,.17,h);
   sky=mix(sky,mix(vec3(.99,.581,.429),vec3(.18,.245,.382),rain),mist*.72);
   vec2 star=vec2(a,h)*84.;
   float seed=hash(floor(star));
   if(seed>.914)sky+=vec3(.93,.8,.63)*clearSky*smoothstep(.075,.276,h)*(1.-smoothstep(.012,.112,length(fract(star)-.5)))*(.7+.23*sin(time*2.+seed*76.));
   for(int i=0;i<3;i++){
     float j=float(i),peak=ridge(a,j*17.)+.013-.033*j;
     vec3 hill=mix(vec3(.56,.335,.431),vec3(.153,.21,.341),j*.49);
     hill=mix(hill,vec3(.282,.427,.604)+.076*(1.-j),rain*.78);
     sky=mix(sky,hill,1.-smoothstep(peak-.001,peak+.001,h));
   }
 }
 color=vec4(sky,1.);
}`;
const overlaySource=`
in vec2 st;
out vec4 color;
vec2 delta(vec3 p){
 vec4 q=project(p);
 return (st-.5-.5*q.xy/q.w)*vec2(size.x/size.y,1.)*2.;
}
float streak(vec2 uv,float s,float speed){
 vec2 q=vec2((uv.x-.286*uv.y)*s,uv.y*s*.196+time*speed);
 vec2 cell=floor(q);
 float rnd=hash(cell);
 vec2 f=fract(q)-vec2(.14+.72*fract(rnd*35.),.5);
 return step(.818,rnd)*(1.-smoothstep(.0,.112,abs(f.x)))*(1.-smoothstep(.0,.43,abs(f.y)))*rnd;
}
void main(){
 vec2 uv=(st-.5)*vec2(size.x/size.y,1.)*2.;
 vec3 glow=vec3(0.);
 float shade=.084*dot(st-.5,st-.5)+.084*smoothstep(.46,1.41,length(uv*.68));
 if(dot(lamp-eye,forward)>.0){
   vec2 l=delta(lamp);float k=length(l);
   float s=clamp(zoom/length(lamp-eye),.38,2.);
   glow+=lampPower*vec3(1.,.521,.153)*(.33*exp(-k*5.2/s)+.42*exp(-k*16./s)+.13*exp(-abs(l.y)*110.-abs(l.x)*3.));
 }
 if(dot(beacon-eye,forward)>3.){
   vec2 p=delta(beacon);float d=length(p);
   float sweep=.081*sin(1.88*time);
   float beam=smoothstep(.0,.117,-p.x)*(1.-smoothstep(.28,1.,abs(p.y-sweep*p.x)/(.04+abs(p.x)*.13)));
   glow+=vec3(1.,.622,.247)*towerPower*(.73*exp(-d*8.2)+.151*exp(-abs(p.y)*147.-abs(p.x)*2.)+.46*beam*exp(-abs(p.x)*1.45));
 }
 if(rain>.001){
   float drops=.135*streak(uv,57.,7.26)+.076*streak(uv,88.,8.31)+.137*streak(uv,28.,5.26);
   glow+=rain*drops*vec3(.72,.833,.964);
 }
 color=vec4(glow,shade);
}`;
