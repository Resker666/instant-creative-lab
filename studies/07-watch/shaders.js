const commons=`
uniform vec3 eye,axis,up,forward,lantern,hero;
uniform vec2 size;
uniform float zoom,clock,beam,night;
uniform int inside;
const vec3 sunDir=vec3(-.6,-.42,.68);
vec4 clipPoint(vec3 pos){
 vec3 p=pos-eye;
 float d=dot(p,forward);
 return vec4(dot(p,axis)*zoom*size.y/size.x,dot(p,up)*zoom,d*1.0015-.126,d);
}
vec3 shadowCoord(vec3 pos){
 vec3 u=normalize(cross(vec3(0,0,1),sunDir));
 vec3 v=cross(sunDir,u);
 return vec3(dot(u,pos),dot(v,pos),-dot(sunDir,pos))*.057;
}
float hash2(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),u.x),u.y);
}
`;
const meshVS=`
layout(location=0)in vec3 position;
layout(location=1)in vec3 normal;
layout(location=2)in vec4 pigment;
uniform mat4 model;
uniform int pass;
out vec3 P,N;
out vec4 base;
void main(){
 P=(model*vec4(position,1.)).xyz;N=mat3(model)*normal;
 base=pigment;
 gl_Position=pass==1?vec4(shadowCoord(P),1.):clipPoint(P);
}`;
const meshFS=`
in vec3 P,N;
in vec4 base;
uniform sampler2D atlas;
uniform int pass,kind;
out vec4 color;
float shade(vec3 n){
 vec3 q=shadowCoord(P+n*.031)*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.498))))return 1.;
 float a=0.;
 for(int i=0;i<2;i++)for(int j=0;j<2;j++)
   a+=step(q.z-.00037,texture(atlas,q.xy+(vec2(i,j)-.5)/1024.).r);
 return a*.25;
}
float contact(vec2 pos,vec2 r){
 vec2 q=(P.xy-pos)/r;
 return exp(-dot(q,q));
}
void main(){
 if(pass==1){color=vec4(1.);return;}
 if(P.z<-.65 && inside==0)discard;
 if((kind==2||kind==5||kind==1)&&P.z>.14){
   vec3 v=P-eye;
   float d=dot(v,forward);
   if(d<dot(hero-eye,forward)-.42){
     vec4 q=clipPoint(hero),p=clipPoint(P);
     vec2 offset=(p.xy/p.w-q.xy/q.w)*vec2(size.x/size.y,1.);
     if(length(offset*vec2(1.,.78))<.46 || d<1.5)discard;
   }
 }
 vec3 n=normalize(N);
 vec3 look=normalize(eye-P);
 float diff=max(0.,dot(sunDir,n));
 float shadow=kind==4?1.:shade(n);
 vec3 fill=vec3(.554,.588,.71)+.077*n.z;
 vec3 rgb=base.rgb*(fill+diff*shadow*vec3(.778,.539,.326));
 float rim=1.-max(0.,dot(look,n));
 rgb+=vec3(.99,.46,.14)*max(0.,dot(n,vec3(.46,.84,.38)))*(.35+rim*rim*rim*.36);
 if(kind==1 && P.z<.09){
   float dapple=noise2(P.xy*.73)+.46*noise2(P.xy*4.5);
   rgb*=.881+.137*dapple;
 }
 if(P.z<.16&&kind!=0){
   float blob=contact(hero.xy,vec2(.535,.39));
   if(inside==0)blob+=contact(vec2(1.13,-1.44),vec2(.49,.39))+.43*contact(vec2(-4.6,4.42),vec2(2.5));
   vec2 trail=P.xy-hero.xy;
   vec2 shadowPos=vec2(dot(trail,vec2(.82,.573)),dot(trail,vec2(-.573,.82)));
   shadowPos.x-=.842;
   float footShade=1.-smoothstep(.72,1.13,length(shadowPos/vec2(1.13,.289)));
   rgb*=1.-min(.68,.574*blob+.276*footShade);
 }
 if(kind==3)rgb*=.973+.027*sin(P.y*298.+3.*sin(P.x*8.));
 rgb*=mix(vec3(1.),vec3(.45,.52,.77),night);
 if(inside==1)rgb*=vec3(.815,.769,.78);
 vec3 l=lantern-P;
 rgb+=vec3(1.,.51,.139)*(.093*max(0.,dot(normalize(l),n))+.013)/(.081+dot(l,l));
 if(inside==1){
   l=vec3(0,2.56,2.18)-P;
   rgb+=vec3(1.,.512,.207)*(max(0.,dot(normalize(l),n))+.22)*(1.35+beam)/(1.+dot(l,l));
 }
 if(base.a>.39){
   float on=kind==5&&base.a>.8?beam:1.;
   rgb=mix(rgb,vec3(1.,.83,.395)*(.88+.25*base.a),.45+.55*on);
 }
 float fog=smoothstep(13.,68.,length(P-eye));
 rgb=mix(rgb,mix(vec3(.895,.68,.595),vec3(.261,.367,.592),night),fog*.84);
 color=vec4(rgb,1.);
}`;
const quadVS=`
out vec2 uv;
void main(){
 vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=q;gl_Position=vec4(q*2.-1.,0.,1.);
}`;
const skyFS=`
in vec2 uv;
out vec4 color;
void main(){
 vec2 u=(uv-.5)*vec2(size.x/size.y,1.)*2.;
 vec3 ray=normalize(zoom*forward+u.x*axis+u.y*up);
 float h=ray.z;
 vec3 sun=night<.01?normalize(vec3(-.85,-1.,.074)):normalize(vec3(.134,1.,.177));
 float d=length(ray-sun);
 vec3 sky;
 float y=eye.z+(inside==1?10.:.65);
 if(h< -y/105.){
   vec3 p=eye-y*ray/h;
   float dist=length(p-eye);
   vec2 q=vec2(p.x*.55,p.y*2.1);
   float wave=noise2(q+vec2(clock*.14,clock*.51))+.51*noise2(q*2.13-clock*.32);
   float r=sin(11.*p.y+.76*p.x+wave*4.+clock*2.06)*.5+.5;
   float edge=(length((p.xy-vec2(0,2))/vec2(13.3,9.95))-1.)*10.;
   if(inside==1)edge=26.;
   sky=mix(vec3(.11,.695,.652),vec3(.07,.36,.493),smoothstep(0.,9.,edge));
   sky=mix(sky,vec3(.58,.56,.672),smoothstep(9.,96.,dist));
   float coast=edge+.162*sin(3.*p.x+clock*.7)+.181*wave+.231*sin(clock*1.83);
   float foam=1.-smoothstep(.0,.19,abs(coast-.39));
   float strand=(1.-smoothstep(.03,.09,abs(coast-.94)))*step(.62,wave);
   sky=mix(sky,vec3(.806,.934,.815),max(foam*.88,strand*.72));
   float spark=exp(-14.*abs(ray.x-sun.x+.13*(wave-.78)))*max(0.,ray.y);
   sky+=vec3(.984,.594,.222)*spark*(.28+pow(r,4.)*1.33);
   sky+=(wave-.65)*.124+smoothstep(.943,1.,r)*.164;
   sky*=mix(vec3(1.),vec3(.38,.49,.712),night);
 }else{
   float a=ray.x+.26*ray.y;
   vec3 horizon=mix(vec3(1.,.745,.452),vec3(.886,.427,.357),night);
   vec3 mid=mix(vec3(.944,.517,.424),vec3(.31,.31,.57),night);
   vec3 top=mix(vec3(.209,.367,.603),vec3(.052,.082,.218),night);
   sky=mix(horizon,mid,smoothstep(-.02,.155,h));
   sky=mix(sky,top,smoothstep(.124,.412,h));
   vec2 p=vec2(a+.012*clock,h*4.83);
   float cloud=.56*noise2(p*4.2)+.29*noise2(p*8.75)+.16*noise2(p*17.);
   float band=smoothstep(.54,.74,cloud)*smoothstep(.036,.13,h);
   sky=mix(sky,mix(vec3(1.,.782,.564),vec3(.623,.406,.462),night),band*.71);
   sky+=vec3(.8,.398,.143)*exp(-d*8.)*.58;
   sky=mix(sky,vec3(1.,.925,.701),1.-smoothstep(.065,.067,d));
   for(int i=0;i<3;i++){
     float j=float(i);
     float peak=.083*noise2(vec2(a*6.,j+.65))+.027*noise2(vec2(a*22.,j+.3))+.012*noise2(vec2(a*82.,j))-.031*j;
     vec3 hill=mix(vec3(.603,.38,.437),vec3(.239,.283,.443),j*.49);
     sky=mix(sky,hill*(1.-.26*night),1.-smoothstep(peak-.001,peak+.001,h));
   }
 }
 color=vec4(sky,1.);
}`;
const effectsFS=`
in vec2 uv;
out vec4 color;
vec2 gap(vec3 p){
 vec4 q=clipPoint(p);
 return (uv-.5-.5*q.xy/q.w)*vec2(size.x/size.y,1.)*2.;
}
void main(){
 vec3 beamPos=inside==1?vec3(.0,2.56,2.1):vec3(-4.6,4.42,9.13);
 vec2 p=gap(beamPos);
 float b=dot(beamPos-eye,forward);
 float sweep=cos(clock*1.45);
 vec3 glow=vec3(.32,.152,.039)*exp(-length(gap(lantern))*22.);
 if(b>.05){
   float cone=smoothstep(.0,.138,p.x*sweep)*(1.-smoothstep(.17,1.,abs(p.y-.024*p.x)/(.052+.128*abs(p.x))));
   glow+=beam*vec3(.964,.567,.215)*(.49*exp(-length(p)*8.3)+.28*cone*exp(-abs(p.x)*1.33));
 }
 color=vec4(glow,.183*dot(uv-.5,uv-.5));
}`;
