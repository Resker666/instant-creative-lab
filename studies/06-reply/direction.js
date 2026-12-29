// Direction is deterministic at any timestamp. X follows the pier, Z is up.
const RATE=24, LENGTH=30;
const shots=[
 [0,'栈桥','远景跟拍'],[4.5,'风起','旅人近景'],[8,'发信','提灯侧面'],
 [12.5,'看见','守塔人近景'],[15.5,'合闸','手部特写'],[18.25,'回信','越肩镜头'],
 [22.5,'会意','表情特写'],[25.5,'雨停','远景拉出']
];
const intervals=[[0,.46],[.94,1.4],[1.88,3.26]];
const SEND=8.58, REPLY=18.83;
const bell=(a,b,t,w=.065)=>smooth(a,a+w,t)*smooth(b,b-w,t);
function signal(local){return intervals.reduce((s,[a,b])=>s+bell(a,b,local),0)}
function scaleFrame(b,x=1,y=x,z=x){return F(b.p,mul(b.x,x),mul(b.y,y),mul(b.z,z))}
const islandFrame=scaleFrame(pose([10,53,-.88]),1.7);
const beacon=pt(islandFrame,[-1.34,.42,9.56]);
const balcony=pt(islandFrame,[-1.34,.42,8.572]);
const keeperBase=pose(add(balcony,[.6,-1.413,0]),-1.43);
const pivot=[.438,.307,1.136];
function stage(t,fixed=false){
 const shot=shots.reduce((k,s,i)=>t>=s[0]?i:k,0);
 const u=(t-shots[shot][0])/((shots[shot+1]?.[0]??LENGTH)-shots[shot][0]);
 const rain=smooth(.5,6.5,t)*smooth(25.75,18,t);
 const clear=smooth(18,29,t);
 const ask=signal(t-SEND),reply=signal(t-REPLY);
 const lampPower=.93-.87*smooth(6.52,7.92,t)+.94*ask+.83*smooth(22.12,23.1,t);
 const towerPower=.024+.976*reply+.92*smooth(22.22,23.41,t);
 const objects=[];
 const put=(key,b)=>objects.push([key,matrix(b)]);
 put('island',islandFrame);put('jetty',F());
 // The traveller keeps her eyes on the gallery after walking.
 const r=sample(t,true,.52+.72*rain+.13*sin(t*1.77)),b=r.bones;
 const facing=smooth(4.57,6.38,t),smile=smooth(22.68,23.64,t);
 const tilt=.21*facing-.075*bell(6.75,7.77,t,.45)+.045*sin(5.1*t)*bell(23,24.25,t,.5);
 const look=pose(r.neck,lerp(-.45,1.305,facing)+.044*sin(t*2.03),tilt+.018*sin(2.14*t),-.075*smile+.027*sin(t*2.05));
 b.head=look;
 const blink=(times)=>1-.935*Math.max(...times.map(at=>smooth(.104,.016,abs(t-at))));
 b.eyes=scaleFrame(compose(look,pose([0,0,.205])),1,1,blink([1.33,4.22,5.12,7.62,13.33,18.82,22.77,24.16,27.92])-.045*smile);
 const worry=bell(4.45,22.8,t,.68);
 for(const s of [-1,1]){
   const frame=compose(look,pose([0,s*.072,.239+.006*worry],0,0,-s*.21*worry+s*.07*smile));
   put('brow',scaleFrame(frame,1,s,1));
 }
 if(t>5.42 && t<7.21)put('roundMouth',compose(look,pose([0,0,.13])));
 else put('lip',scaleFrame(compose(look,pose([0,0,.131-.007*smile])),1,.72+.46*smile,.47-.95*worry+smile));
 if(t>4.85){
   const turn=smooth(4.85,6.36,t);
   const body=pose(r.pelvis,lerp(-.115,.67,turn),.016*sin(t*2.6-.3),0);
   b.body=body;
   r.anchor=pt(body,[-.146,-.102,.516]);scarf(r,t,.67+.54*rain);
   const lift=smooth(5.83,7.8,t)*(1-.88*smooth(24.7,27.7,t));
   const wave=bell(23.3,26.1,t,.81);
   for(const s of [-1,1]){
     const side=s===-1?'R':'L',at=(x,y,z)=>pt(body,[x,s*y,z]);
     const a=-.14+(s<0?lift*1.51:wave*1.24);
     const c=a+(s<0?.395+.62*lift:.465+wave*1.31);
     const elbow=at(.281*sin(a),.202+(s<0?.068:.041+.056*wave),.436-.281*cos(a));
     const swing=s>0?.38*wave*sin((t-23.8)*8):0;
     const hand=add(elbow,vec(body,[.254*sin(c)*cos(swing),s*.028+.254*sin(swing),-.254*cos(c)*cos(swing)]));
     b[side+'Upper']=segment(elbow,at(0,.202,.436));b[side+'Lower']=segment(hand,elbow);
     b[side+'Hand']=pose(hand,.67*turn,c*.56);
     if(s<0)b.lantern=pose(add(hand,[.016,-.006,-.054]),.67*turn,.065*sin(t*4.45));
   }
 }
 const lamp=pt(b.lantern,[0,0,-.205]);
 for(const [key,bone] of Object.entries(b))put(key,bone);

 // Articulated keeper. The hand is constrained to the lever from grasp to release.
 const K=(name,bone)=>put(name,compose(keeperBase,bone));
 const nod=bell(13.68,14.68,t,.42);
 const reach=bell(14.1,19.66,t,1.15);
 const pull=smooth(16.08,17.58,t);
 const lever=pose(pivot,0,.28+2.12*pull);
 const grip=pt(lever,[0,0,.207]);
 const kh=pose([.016,0,1.48+.006*sin(2.54*t)],-.23+.27*reach+.054*sin(t*3),
   -.198-.218*nod-.18*reach+.09*reply+.024*sin(2.64*t),-.049*sin(t*2));
 K('keeper',pose([0,0,.943]));K('keeperHead',kh);
 K('keeperEyes',scaleFrame(compose(kh,pose([0,0,.224])),1,1,blink([12.89,14.05,17.51,20.1])));
 K('console',pose(add(pivot,[.074,0,0])));K('handle',lever);
 let handGap=0;
 for(const s of [-1,1]){
   const hip=[0,s*.105,.943],ankle=[s*.046,s*.121,.106];
   const joint=knee(hip,ankle);
   K('RThigh',segment(joint,hip));K('RShin',segment(ankle,joint));K('RBoot',pose(ankle,s*.055));
   const shoulder=[0,s*.222,1.376],rest=[.183,s*.316,.913+.016*sin(t*3.2)];
   const hand=s>0?mix(rest,grip,reach):rest;
   if(s>0)handGap=norm(sub(hand,grip));
   const axis=unit(sub(hand,shoulder)),dir=[-.88,s*.58,-1.08];
   const bend=unit(sub(dir,mul(axis,dot(dir,axis))));
   const elbow=add(mix(hand,shoulder,.5),mul(bend,sqrt(max(0,.288**2-dot(sub(hand,shoulder),sub(hand,shoulder))*.25))));
   K('sleeve',segment(elbow,shoulder));K('cuff',segment(hand,elbow));K('glove',pose(hand));
 }
 const x=r.x;
 // Cameras remain on the same side of the line between the two actors.
 const travelCamera=(dx,dy,z,cx,cy,cz,lens)=>[[x+dx,dy,z],[x+cx,cy,cz],lens];
 const galleryCamera=(p,q,lens)=>[pt(keeperBase,p),pt(keeperBase,q),lens];
 const cameras=[
  ()=>travelCamera(2.94,-6.85+1.05*u,1.17+.13*u,1.84,0,1.14,2.36),
  ()=>travelCamera(1.86-.37*u,-.92+1.98*u,1.63,.032,.04,1.59,2.93+.37*u),
  ()=>travelCamera(1.133-.14*u,-2.81+.14*u,1.35,.49,.19,1.46,2.985),
  ()=>galleryCamera([1.65-.25*u,1.21-.25*u,1.63],[0,-.07,1.56],3.38),
  ()=>galleryCamera([.199,1.54-.2*u,1.24],[.347,.254,1.139],3.21),
  ()=>travelCamera(.84,-2.24-.27*u,1.54,.70,0,1.695,2.91-.22*u),
  ()=>travelCamera(1.24+.09*u,.98-.34*u,1.74,.055,.046,1.643,3.61),
  ()=>travelCamera(2.96+2.38*u,-6.43-5.1*u,1.28+1.17*u,1.91+1.42*u,.1,1.13+.42*u,2.32)
 ];
 const [eye,aim,zoom]=fixed?travelCamera(1.33,-6.65,1.17,1.13,0,1.12,2.36):cameras[shot]();
 const forward=unit(sub(aim,eye)),axis=unit(cross(forward,Z)),up=cross(axis,forward);
 const uniforms={eye,forward,axis,up,zoom,lamp,beacon,lampPower,towerPower,time:t,rain,clearSky:clear,
   footA:r.legs[0].ankle,footB:r.legs[1].ankle};
 return {objects,uniforms,shot,handGap};
}
