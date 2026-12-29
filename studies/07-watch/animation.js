// All animated pieces are attached to joint frames. Distance travelled drives the gait.
const sizeFrame=(b,x=1,y=x,z=x)=>F(b.p,mul(b.x,x),mul(b.y,y),mul(b.z,z));
const fixedLand=[['land',F()],['pier',F()],['tower',sizeFrame(pose([-4.6,4.42,.008]),1.32)],
 ['house',sizeFrame(pose([5.215,3.42,.01]),1.53)],['marks',F()]];
const fixedRoom=[['room',F()]];
let stepMix=0;
function actorFrame(s,t){
 const objects=[];
 const u=2+(s.travel/DIST)%2;
 const walkPose=rig(START+u*STEP);
 const r=rig(0),idle=.007*sin(t*2.57);
 for(const [key,f] of Object.entries(r.bones)){
   const other=walkPose.bones[key];
   const p=mix(sub(f.p,[r.x,0,0]),sub(other.p,[walkPose.x,0,0]),stepMix);
   const x=unit(mix(f.x,other.x,stepMix)),z=unit(mix(f.z,other.z,stepMix));
   const y=unit(cross(z,x));
   if(key==='body'||key==='head'||key==='lantern'||key.endsWith('Hand'))p[2]+=idle;
   r.bones[key]=F(p,x,y,cross(x,y));
 }
 const h=r.bones.head;
 r.bones.head=pose(h.p,-.13+.154*sin(.97*t),.032+.028*cos(1.37*t),idle*2);
 const blink=1-.94*smooth(.095,.014,abs((t+1.77)%3.74-1.87));
 r.bones.eyes=sizeFrame(compose(r.bones.head,pose([0,0,.205])),1,1,blink);
 r.walk=stepMix;r.anchor=pt(r.bones.body,[-.146,-.102,.516]);
 scarf(r,t,.47+.26*sin(t*1.125));
 const root=pose([...s.pos,s.inside?.083:s.pos[1]<-6.35?.017:.014],s.heading);
 const face=compose(root,r.bones.head);
 for(const [name,b] of Object.entries(r.bones))objects.push([name,compose(root,b)]);
 for(const k of [-1,1])objects.push(['brow',sizeFrame(compose(face,pose([0,k*.072,.239])),1,k,1)]);
 objects.push(['lip',compose(face,pose([0,0,.13]))]);
 const light=pt(compose(root,r.bones.lantern),[0,0,-.2]);
 return {objects,light};
}
function keeperFrame(s,t,list,progress=0){
 const [startX,startY]=locationOf('keeper');
 const x=lerp(startX,-.72,progress),y=lerp(startY,-7.52,progress);
 const near=dist(s.pos,[x,y])<3.45;
 const a=s.outcome?lerp(-1.66,-2.61,smooth(.79,1,progress)):near?atan2(s.pos[1]-y,s.pos[0]-x):-1.97;
 const root=pose([x,y,.015],a);
 const put=(key,f)=>list.push([key,compose(root,f)]);
 const head=pose([.016,0,1.48+.007*sin(t*2.15)],.126*sin(t*1.46),-.051+.056*sin(2.036*t));
 put('keeper',pose([0,0,.943]));put('keeperHead',head);
 put('keeperEyes',sizeFrame(compose(head,pose([0,0,.224])),1,1,1-.96*smooth(.08,.012,abs(t%3.8-1.4))));
 for(const k of [-1,1]){
   const gait=smooth(0,.093,progress)*smooth(1,.896,progress);
   const phase=progress*5.54*TAU;
   const hip=[0,k*.105,.943-.043*gait];
   const ankle=[k*(.046*(1-gait)+.252*cos(phase)*gait),k*.121,.106+.125*gait*max(0,-k*sin(phase))];
   const joint=knee(hip,ankle);
   put('RThigh',segment(joint,hip));put('RShin',segment(ankle,joint));put('RBoot',pose(ankle,k*.054));
   const wave=k>0&&(s.outcome?progress>.95:!s.talked)?bellPulse(t%5):0;
   const a=-.15+1.375*wave,b=a+.56+.86*wave+.036*sin(t*2);
   const shoulder=[0,k*.223,1.375],elbow=add(shoulder,[.28*sin(a),k*.079,-.28*cos(a)]);
   const hand=add(elbow,[.248*sin(b),k*.028+wave*.066*sin(t*8),-.248*cos(b)]);
   put('sleeve',segment(elbow,shoulder));put('cuff',segment(hand,elbow));put('glove',pose(hand));
 }
}
function bellPulse(t){return smooth(.27,.95,t)*smooth(3.92,3.33,t)}
function animate(s,t,epilogue){
 const {objects,light}=actorFrame(s,t);
 const world=s.inside?fixedRoom:fixedLand;
 if(!s.inside){
   if(!s.outcome||s.outcome==='reunion')keeperFrame(s,t,objects,s.outcome?smooth(.14,3.77,epilogue):0);
   const progress=s.outcome?smooth(0,4.6,epilogue):0;
   const x=lerp(-20,-3.84,progress),y=lerp(-18,-10.28,progress);
   objects.push(['ship',sizeFrame(pose([x,y,-.65+.063*sin(t*2)],-.28*progress+.19,.028*cos(t*1.832),.032*sin(t*2.1)),1.52)]);
   if(s.outcome==='reunion'){
     objects.push(['garland',F()]);
     for(const k of [-1,1])for(let i=1;i<10;i+=2){
       const y=-11.53+.48*i;
       objects.push(['festival',pose([1.38*k,y,1.724-.502*sin(PI*i/10)])]);
     }
   }
   if(s.outcome==='reunion')objects.push(['pennant',pose([x-.35,y-.56,2.05],.34+.13*sin(5*t),.05*sin(t*7))]);
 }
 for(let i=0;i<9;i++){
   const a=t*.122+i*.184;
   objects.push(['gull',sizeFrame(pose([-16+17*sin(a)+i*.67,21+3*cos(a*3+i),6.56+1.6*cos(i*2.32)+sin(a*3)],
       .33*i,.13*sin(t*4.4+i),cos(a)),.91,.93,.9+1.62*sin(t*4.6+i))]);
 }
 return {world,objects,light};
}
const view={yaw:0,tilt:0,range:1};
function resetView(){view.yaw=0;view.tilt=0;view.range=1}
function cameraFor(s,w,h,epilogue){
 const compact=w/h<1.1;
 const outdoorMix=smooth(-8.7,-1.2,s.pos[1]);
 const a=s.outcome?PI-.76+.11*smooth(0,4,epilogue):view.yaw;
 const b=s.outcome?.406:s.inside?.531+view.tilt:lerp(.169,.467,outdoorMix)+view.tilt;
 const z=(s.inside?2.27:1.96)*min(1,w/h*1.38);
 const away=(s.outcome?9.12:s.inside?7.16:lerp(9.53,7.12,outdoorMix))*(s.outcome?1:view.range);
 const height=away*Math.tan(b)+(s.inside?1.37:lerp(3.29,1.77,outdoorMix))*view.range;
 const forward=[-sin(a)*cos(b),cos(a)*cos(b),-sin(b)];
 const axis=[cos(a),sin(a),0],up=cross(axis,forward);
 const eye=s.outcome?[s.pos[0]+sin(a)*away-1.87,s.pos[1]-cos(a)*away,3.23]:
      [s.pos[0]+sin(a)*away,s.pos[1]-cos(a)*away,height];
 return {eye,forward,axis,up,z,w,h};
}
function projectPoint(c,p){
 const v=sub(p,c.eye),d=dot(c.forward,v);
 if(d<.15)return null;
 const scale=c.z*c.h/(2*d);
 return [c.w*.5+dot(c.axis,v)*scale,c.h*.5-dot(c.up,v)*scale];
}
function groundPoint(c,x,y){
 const dir=add(c.forward,add(mul(c.axis,(2*x-c.w)/c.h/c.z),mul(c.up,(1-2*y/c.h)/c.z)));
 if(dir[2]>-.01)return null;
 return sub(c.eye,mul(dir,c.eye[2]/dir[2])).slice(0,2);
}

// A two-shot stays on the same side of the player's approach, regardless of route.
function conversationCamera(s,w,h){
 const companion=locationOf('keeper');
 const dir=unit([companion[0]-s.pos[0],companion[1]-s.pos[1],0]),right=cross(dir,Z);
 const centre=mix([...s.pos,.95],[...companion,.95],.59);
 const r=clip(w/h,.48,1.78);
 const offset=3.56*max(1,.88/r);
 const eye=add(centre,add(mul(right,offset),add(mul(dir,-.29*offset),[0,0,.78])));
 const forward=unit(sub(add(centre,[0,0,-.08-.64*max(0,1-r)]),eye));
 const axis=unit(cross(forward,Z));
 return {eye,forward,axis,up:cross(axis,forward),z:2.52,w,h};
}
