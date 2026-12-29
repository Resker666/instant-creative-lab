// Right handed, metres, X along the pier and Z up. The right side of the walker is -Y.
const PI=Math.PI,TAU=PI*2,{sin,cos,sqrt,abs,min,max,atan2}=Math;
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0];
const add=([x,y,z],[i,j,k])=>[x+i,y+j,z+k],sub=([x,y,z],[i,j,k])=>[x-i,y-j,z-k];
const mul=([x,y,z],k)=>[x*k,y*k,z*k],dot=([x,y,z],[i,j,k])=>x*i+y*j+z*k;
const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i],norm=v=>sqrt(dot(v,v)),unit=v=>mul(v,1/(norm(v)||1));
const lerp=(a,b,t)=>a+(b-a)*t,clip=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,f)=>add(a,mul(sub(b,a),f));
function smooth(a,b,t){let u=clip((t-a)/(b-a));return u*u*(3-2*u)}
function F(p=O,x=X,y=Y,z=Z){return {p,x,y,z}}
const vec=(b,[x,y,z])=>add(add(mul(b.x,x),mul(b.y,y)),mul(b.z,z));
const pt=(b,v)=>add(b.p,vec(b,v));
function compose(a,b){return F(pt(a,b.p),vec(a,b.x),vec(a,b.y),vec(a,b.z))}
function pose(p=O,yaw=0,tilt=0,roll=0){
 const x=[cos(yaw),sin(yaw),0],y=[-sin(yaw),cos(yaw),0];
 const u=add(mul(x,cos(tilt)),mul(Z,sin(tilt))),w=cross(u,y);
 return F(p,u,add(mul(y,cos(roll)),mul(w,sin(roll))),sub(mul(w,cos(roll)),mul(y,sin(roll))));
}
function segment(p,q,up=Y){
 const z=unit(sub(q,p)),x=unit(cross(up,z));
 return F(p,x,cross(z,x),z);
}
function matrix({x,y,z,p}){return [x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,...p,1]}

const START=.625, STEP=.56, N=8, DIST=.54, END=START+STEP*N, FPS=24, DURATION=8, TOTAL=DURATION*FPS;
const THIGH=.446, SHIN=.429, BASE=-(N-1)*DIST;
const steps=[[-.075+BASE,.075+BASE]];
for(let i=0;i<N;i++){
 const next=steps[i].slice();
 next[i%2]= i===N-1?.136:BASE+(i+1)*DIST;
 steps.push(next);
}
const mid=steps.map(p=>(p[0]+p[1])/2);
function hipX(s){
 if(s>=N)return mid[N];
 const k=Math.floor(s),u=s-k;
 const a=mid[k],b=mid[k+1],v0=k===0?0:(b-mid[k-1])*.5,v1=k===N-1?0:(mid[k+2]-a)*.5;
 return lerp(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*v0-u*v1);
}
function knee(hip,ankle){
 const v=sub(ankle,hip),d=norm(v),n=unit(v);
 const proj=(THIGH**2-SHIN**2+d*d)/(2*d);
 const bend=unit(sub(X,mul(n,n[0])));
 return add(add(hip,mul(n,proj)),mul(bend,sqrt(max(0,THIGH**2-proj*proj))));
}

function rig(t,lock=true){
 const s=clip((t-START)/STEP,0,N),k=min(N-1,Math.floor(s)),u=s-k;
 const walk=smooth(0,.93,s)*(1-smooth(N-1.08,N,s));
 const side=cos(s*PI)*walk,look=smooth(END-.28,END+1.26,t)*(1-smooth(7.1,8.6,t));
 const breathe=sin(t*2.6-.3),x=hipX(s);
 const pelvis=[x,.028*sin(PI*s)*walk,.955+walk*(-.044-.022*cos(TAU*s))+.004*breathe];
 const body=pose(pelvis,-.115-.115*side+.46*look,-.047*walk+.016*breathe,.02*side);
 const neck=pt(body,[.018,0,.531]);
 const head=pose(neck,-.44-.068*sin(PI*s)*walk+1.53*look,.016+.104*look-.023*walk*cos(TAU*s),.018*breathe);
 const bones={body,head},lines=[],legs=[];
 const lampArm=0;
 lines.push([pelvis,neck],[neck,pt(head,[.02,0,.278])]);
 for(let j=0;j<2;j++){
   const sign=j?1:-1, label=j?'L':'R',swing=k%2===j;
   const tau=swing?smooth(.045,.95,u):0;
   const lift=swing?sin(PI*tau):0;
   const step=steps[k+1][j]-steps[k][j];
   const h=.143*lift*min(1,.66+step*.33);
   const footTilt=-.26*sin(TAU*tau)*lift;
   const hip=add(pelvis,[sign*side*.022,sign*.096,sign*.009*walk*sin(PI*s)]);
   // Control: the same leg is driven by an uncompensated cyclical offset from the pelvis.
   const planted=lerp(steps[k][j],steps[k+1][j],tau);
   const loose=x+sign*.274*side+sign*(1-walk)*.071;
   const ankle=[lock?planted:loose,sign*.104,.106+h];
   const joint=knee(hip,ankle);
   legs.push({side:label,hip,knee:joint,ankle,stance:!swing||tau===0||tau===1,target:planted});
   bones[label+'Thigh']=segment(joint,hip);
   bones[label+'Shin']=segment(ankle,joint);
   bones[label+'Boot']=pose(ankle,sign*.045,footTilt);
   lines.push([pelvis,hip],[hip,joint],[joint,ankle],[ankle,pt(bones[label+'Boot'],[.17,0,-.08])]);
   const shoulder=pt(body,[0,sign*.202,.436]);
   const sway=-sign*side*(j===lampArm?.255:.46);
   const raise=j===lampArm?smooth(END+.04,END+1.09,t)*(1-.19*smooth(7,8,t)):0;
   const upper=-.14+sway+.085*look+.73*raise;
   const elbow=add(shoulder,[.281*sin(upper),sign*(j===lampArm?.068:.041),-.281*cos(upper)]);
   const lower=upper+(j===lampArm?.395:.465)+.062*walk*sin(s*PI)+.09*look+.65*raise;
   const hand=add(elbow,[.254*sin(lower),sign*(j===lampArm?.039:.011),-.254*cos(lower)]);
   bones[label+'Upper']=segment(elbow,shoulder);
   bones[label+'Lower']=segment(hand,elbow);
   bones[label+'Hand']=pose(hand,0,lower*.55);
   lines.push([neck,shoulder],[shoulder,elbow],[elbow,hand]);
   if(j===lampArm)bones.lantern=pose(add(hand,[.014,-.022,-.054]),0,.162*walk*cos(PI*s-.84)+.042*sin(t*3.8));
 }
 const blink=[1.33,4.22,6.67].reduce((v,at)=>max(v,smooth(.096,.017,abs(t-at))),0);
 const eyes=pose([0,0,.205]);eyes.z=[0,0,1-.92*blink];bones.eyes=compose(head,eyes);
 return {bones,lines,legs,x,neck,walk,look,s,pelvis,anchor:pt(body,[-.146,-.102,.516])};
}
// Inextensible fluttering ribbon. Each link has a lagged direction, integrated from the knot.
const RIBBONS=[{links:16,len:.067,lag:.17},{links:12,len:.059,lag:1.28}];
function scarf(r,t,wind=1){
 const chains=[];
 RIBBONS.forEach(({links,len,lag},idx)=>{
   let p=add(r.anchor,[0,-idx*.069,idx*-.057]),chain=[p];
   const energy=clip(.23+.64*wind+.26*r.walk,.07,1.2);
   let angle=idx?-.31:.08;
   for(let j=0;j<links;j++){
     const f=(j+.5)/links,phi=t*5.22-lag-f*TAU*1.18+.28*sin(t*2.9);
     const stream=-(1-energy)*1.31-.08-idx*.27+.10*sin(2.6*t+lag);
     const goal=stream+(.17+.28*f)*sin(phi)*energy+.113*sin(phi*1.73+.45)*energy;
     angle=lerp(angle,goal,.67);
     if(j<3)angle=max(-.18,angle);
     const dz=sin(angle),lat=.09*sin(phi*.64+lag)+.038*sin(t*4+f*5)-(j<3?.26:0);
     const v=unit([-cos(angle),lat,dz]),q=add(p,mul(v,len));
     const up=unit(cross(Y,v)),bin=unit(cross(v,up));
     const twist=.24*sin(phi*.82);
     const y=add(mul(up,cos(twist)),mul(bin,sin(twist)));
     r.bones['tail'+idx+'_'+j]=F(p,v,y,cross(v,y));
     p=q;chain.push(p);
   }
   chains.push(chain);
 });
 r.chains=chains;return r;
}
function sample(time,lock=true,wind=1){return scarf(rig(time,lock),time,wind)}
