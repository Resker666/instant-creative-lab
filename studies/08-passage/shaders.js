// Colour values in the palette are already display-referred.
const commons=`
uniform vec3 eye, gaze, rightDir, upDir, lightDir;
uniform vec2 aspectZoom;
uniform vec4 climate; // daylight, golden hour, rain, mist
uniform float clockTime;
#define day climate.x
#define gold climate.y
#define rain climate.z
#define fog climate.w
vec3 overcast(vec3 c) {
 vec3 grey=mix(vec3(.24,.31,.44),vec3(.71,.81,.84),day);
 return mix(mix(c,grey*.72,rain*.76),grey,.79*fog);
}
vec3 horizon() {
 vec3 c=mix(vec3(.235,.365,.53),vec3(.78,.934,.957),day);
 return overcast(mix(c,vec3(1.,.643,.413)*(.74+.32*day),gold));
}
vec3 haze(vec3 c,float d) {
 float f=max(0.,d-13.)*(.004+.008*rain+.025*fog);
 return mix(c,horizon(),1.-exp(-f*1.08));
}
`;
const shapeV=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 pigment;
uniform mat4 model;
uniform float flip;
out vec4 paint;
out vec3 side;
out vec3 world;
void main(){
 world=(model*vec4(position,1.)).xyz;
 side=mat3(model)*normal;
 paint=pigment;
 vec3 v=world*vec3(1.,1.,flip)-eye;
 float z=dot(v,gaze);
 gl_Position=vec4(vec2(dot(v,rightDir)/aspectZoom.x,dot(v,upDir))*aspectZoom.y,z*1.00031-.16,z);
}`;
const shapeF=`
in vec4 paint;
in vec3 side,world;
out vec4 color;
uniform float flip;
uniform vec3 lamp;
uniform float cut;
void main(){
 if(world.z<-.014)discard;
 vec3 v=world-eye;
 float dist=length(v);
 if(cut>0.&&dist<cut)discard;
 vec3 n=normalize(side);
 if(dot(n,v)>0.)n=-n;
 float ambient=clamp(n.z*.54+.5,0.,1.);
 vec3 sky=mix(vec3(.33,.46,.72),vec3(.95,1.,1.04),day);
 float sun=max(dot(n,normalize(lightDir+vec3(0.,0.,.5))),0.);
 vec3 fill=mix(vec3(.78,.82,.97),vec3(1.,.96,.93),day);
 vec3 c=paint.rgb*(mix(.54,.94,ambient)*sky+fill*(.09+.16*max(0.,-dot(n,normalize(v)))));
 c+=paint.rgb*vec3(1.,.8,.55)*(.18+.39*day)*sun*(1.-rain*.72);
 c+=vec3(.98,.47,.15)*pow(1.-abs(dot(n,normalize(v))),4.)*.21*gold;
 c*=mix(vec3(.54,.78,.84),vec3(1.),smoothstep(0.,.72,world.z));
 vec3 light=lamp-world;
 c+=vec3(1.,.46,.13)*max(dot(normalize(light),n),.12)*4.5/(.87+dot(light,light))*(.9-.53*day);
 c=mix(c,paint.rgb*vec3(1.32,1.09,.92),paint.a);
 color=vec4(haze(c,dist),1.);
}`;
const seaV=`
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const seaF=`
in vec2 uv;
out vec4 color;
uniform sampler2D mirror;
uniform vec2 vessel, course;
uniform float motion, rough;
uniform vec3 coast[4];
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 sky(vec3 v){
 float t=clockTime;
 float h=max(0.,v.z);
 float d=distance(v,lightDir);
 vec3 high=mix(vec3(.035,.084,.219),mix(vec3(.12,.55,.805),vec3(.276,.418,.722),gold),day);
 vec3 c=mix(horizon(),overcast(high),1.-exp(-h*4.2));
 vec2 st=(v.xy/(.78+h))*328.;
 float stars=step(.987,hash(floor(st)))*(1.-smoothstep(.035,.23,length(fract(st)-.5)));
 c+=stars*smoothstep(.04,.23,h)*(1.-day)*(1.-rain)*(1.-fog);
 vec2 p=v.xy/(h+.058)*vec2(.88,1.76)+vec2(t*.016,0.);
 float n=noise(p)+noise(p*2.8)*.39+noise(p*8.)*.137;
 float cover=smoothstep(.795,.882,n+rain*.23)*smoothstep(.011,.106,h);
 vec3 cloud=mix(vec3(.22,.27,.42),mix(vec3(1.,.95,.89),vec3(1.,.733,.542),gold),day);
 c=mix(c,overcast(cloud*mix(1.09,.896,smoothstep(.9,1.228,n))),cover*.788);
 vec3 tint=mix(vec3(.57,.80,1.),vec3(1.,.59,.215),gold);
 float glow=(1.-.83*rain)*(1.-.89*fog);
 c+=tint*(.51*exp(-d*5.6)+.31*exp(-d*17.))*glow;
 c=mix(c,mix(vec3(.91,.967,1.),vec3(1.,1.,.826),day),(1.-smoothstep(.042,.044,d))*glow);
 // Distant headlands sit beyond the navigable shelf.
 float a=atan(v.y,v.x)*3.2;
 float rim=.067*noise(vec2(a,2.))+.019*noise(vec2(a*6.,4.));
 c=mix(c,horizon()*vec3(.725,.8,.93),(1.-smoothstep(rim-.002,rim,h))*.66);
 rim=.041*noise(vec2(a*1.6,5.))+.011*noise(vec2(a*8.,6.));
 return mix(c,horizon()*vec3(.49,.65,.83),(1.-smoothstep(rim-.002,rim,h))*.66);
}
vec3 water(vec3 ray){
 float t=clockTime;
 float d=eye.z/max(.001,-ray.z);
 if(d>830.)return horizon();
 vec2 p=eye.xy+ray.xy*d;
 vec2 f=p*vec2(1.38,2.17);
 vec2 w=vec2(noise(f*.52+vec2(t*.35,t*.28)),noise(f*1.46+vec2(-t*.77,t*.265)))-.5;
 float r=sin(p.x*1.4+p.y*2.1+t*1.81+w.x*2.4);
 float a=(.8+rough*.93);
 vec3 n=normalize(vec3((w*.235+vec2(r*.029,r*.065))*a,1.));
 vec3 refl=reflect(ray,n);
 float facing=clamp(-ray.z,0.,1.);
 vec3 blue=mix(vec3(.035,.097,.207),vec3(.038,.35,.515),day);
 vec3 green=mix(vec3(.044,.215,.33),vec3(.033,.724,.737),day);
 vec3 c=mix(blue,green,clamp(facing*.791+n.x+n.y,0.,1.));
 c=mix(c,overcast(c),rain*.58);
 float shore=100.;
 for(int i=0;i<4;i++)shore=min(shore,distance(p,coast[i].xy)-coast[i].z);
 c+=vec3(.011,.235,.163)*(1.-smoothstep(0.,4.,shore+w.x))*(.45+.55*day);
 float fres=pow(1.-facing,3.);
 c=mix(c,horizon(),fres*.54);
 vec4 ref=texture(mirror,clamp(uv+n.xy*vec2(.061,.118),vec2(.002),vec2(.998)));
 c=mix(c,ref.rgb*.73,(.39+fres*.386)*ref.a);
 float cone=max(dot(lightDir,refl),0.);
 float glint=pow(cone,48.)*.29+pow(cone,390.)*.81+1.33*pow(cone,950.);
 c+=mix(vec3(.73,.86,1.),vec3(1.,.59,.228),gold)*glint*(1.-ref.a*.83)*(1.-rain*.84)*(1.-fog*.88);
 vec2 rel=p-vessel;
 float x=dot(rel,course),y=abs(dot(rel,vec2(-course.y,course.x)));
 float hull=length(vec2(x*.499,y));
 c*=1.-.62*(1.-smoothstep(1.39,2.36,hull+w.x*.549));
 float trail=clamp((2.7-x)*.042,0.,1.);
 float cut=abs(y-(1.18+trail*8.9+w.x*.63));
 float bow=(1.-smoothstep(1.,2.92,x))*(1.-smoothstep(.2,1.,trail));
 float wake=bow*(1.-smoothstep(.038,.127+trail*3.9,cut));
 wake+=(1.-smoothstep(-4.,-2.,x))*(1.-smoothstep(.18,1.,trail))*(1.-smoothstep(.0,2.1+trail*3.9,y))*.82;
 float breaking=1.-smoothstep(.026,.27,abs(hull-1.411+w.x*.31));
 float foam=clamp(motion*wake+.232*breaking+.64*(1.-smoothstep(0.,.91,abs(shore+.54*w.x))),0.,1.);
 c=mix(c,mix(vec3(.36,.65,.76),vec3(.914,1.,.97),day),foam*smoothstep(-.37,.29,w.x+w.y+.15));
 c+=vec3(1.,.65,.32)*.23/(1.+dot(rel,rel)*.063)*(1.-day);
 return haze(c,d);
}
void main(){
 vec2 frame=(uv*2.-1.)*vec2(aspectZoom.x,1.)/aspectZoom.y;
 vec3 ray=normalize(gaze+rightDir*frame.x+upDir*frame.y);
 vec3 c=ray.z>=0.?sky(ray):water(ray);
 color=vec4(c,1.);
}`;
