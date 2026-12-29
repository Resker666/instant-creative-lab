// XY in metres. North is +Y. Bearings increase clockwise from north.
const ports=[
 {id:'home',name:'候潮岛',p:[-17,-72],r:12,dock:[-3.5,-85.5],short:'候',color:'#e36a4c',title:'守塔人的嘱托',text:'给三座岛捎去家书。要是看见红色的求救焰火，先把人救回来。'},
 {id:'mill',name:'风车屿',p:[24,1],r:13,dock:[18,-18],short:'风',color:'#f2b859',title:'面包师的回信',text:'信里是外婆寄来的面包方子。明早第一炉出炉时，风车会替她向你招手。'},
 {id:'pines',name:'松针岛',p:[-93,62],r:14,dock:[-77,48],short:'松',color:'#58b692',title:'观星台的新星图',text:'等了一季，画着新彗星轨迹的信终于到了。观测员把望远镜转向东边，请你也抬头看看。'},
 {id:'sails',name:'白帆港',p:[99,62],r:15,dock:[83,47],short:'帆',color:'#6cb4cd',title:'船厂里的喜讯',text:'新船有了名字。造船师拆开信，把女儿写的「燕子」两个字描上了船舷。'}
];
const portFor=id=>ports.find(l=>l.id===id);
const reefs=[[-37,-34,5.1],[34,-58,5.3],[-61,18,6.4],[-11,65,7.2],[58,22,6.8],
 [-95,-36,7.3],[92,-24,6],[74,-91,5.7],[-66,-99,4.5],[29,96,6],[2,-9,3.4]];
const barriers=[...ports.map(p=>[...p.p,p.r]),...reefs];
const BOUND=138,STEP_TIME=1/60,DAY=172,WEATHER=124;
const distance=([a,b],[x,y])=>Math.hypot(a-x,b-y);
const bearing=(p,q)=>Math.atan2(q[0]-p[0],q[1]-p[1]);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function skyAt(t){
 const hour=(17.18+24*t/DAY)%24;
 const local=t%WEATHER;
 const band=(a,b,c,d)=>smooth(a,b,local)*smooth(d,c,local);
 const rain=band(16,30,50,62),fog=band(44,61,74,85),wind=band(9,23,42,58);
 const day=Math.cos((hour-12)*TAU/24),sun=smooth(-.29,.32,day);
 const dusk=1-smooth(0,.56,Math.abs(day));
 const rough=.08+wind*.67+.25*rain;
 return {hour,day,sun,dusk,rain,fog,rough,
   weather:rain>.4?'阵雨':fog>.45?'海雾':wind>.29?'起风':sun<.32?'星夜':'晴朗',
   speed:9.3*(1-.31*rough),current:[(.18+.66*rough)*Math.cos(t*.037+.9),(.13+.37*rough)*Math.sin(t*.081)]};
}
function castaway(t){return [-23+3.8*Math.sin(.103*t),24+2.6*Math.cos(.128*t)]}
function goal(id,t){
 if(id==='sos')return castaway(t);
 return portFor(id)?.dock;
}
function safe([x,y],padding=2.9){
 return Number.isFinite(x)&&Number.isFinite(y)&&Math.max(Math.abs(x),Math.abs(y))<=BOUND&&
   barriers.every(([a,b,r])=>(a-x)**2+(b-y)**2>=(r+padding)**2);
}
// Rebuild the graph for each steering experiment. The game uses the defaults.
function navigatorFor({margin=4.33,radius=6.2,corner=3.84,correct=true}={}){
  function openSegment([x,y],[a,b],padding=margin){
   const u=a-x,v=b-y,len=u*u+v*v;
   return barriers.every(([cx,cy,r])=>{
     const t=clip(((cx-x)*u+(cy-y)*v)/(len||1));
     return (x+t*u-cx)**2+(y+t*v-cy)**2>=(r+padding)**2;
   });
  }
  // Visibility graph around circular hazards. A route is guidance, never a position update.
  const waypoints=[];
  for(const [x,y,r] of barriers)for(let j=0;j<12;j++){
   const a=TAU*j/12,p=[x+(r+radius)*cos(a),y+(r+radius)*sin(a)];
   if(safe(p,margin+.01))waypoints.push(p);
  }
  const edges=waypoints.map(()=>[]);
  for(let i=0;i<waypoints.length;i++)for(let j=0;j<i;j++){
   const p=waypoints[i],q=waypoints[j];
   if(openSegment(p,q)){
     const d=distance(p,q);edges[i].push([j,d]);edges[j].push([i,d]);
   }
  }
  function plot(from,to){
   if(!safe(to,margin))return [];
   if(openSegment(from,to))return [to];
   const n=waypoints.length,prev=Array(n).fill(-1),used=new Set();
   const cost=waypoints.map(p=>openSegment(from,p)?distance(from,p):Infinity);
   if(!safe(from,margin)){
     for(let j=0;j<n;j++)if(openSegment(from,waypoints[j],2.52))cost[j]=distance(from,waypoints[j]);
   }
   let best=Infinity,last=-1;
   for(let i=0;i<n;i++){
     let u=-1,score=best;
     for(let j=0;j<n;j++)if(!used.has(j)&&cost[j]<score){u=j;score=cost[j]}
     if(u<0)break;
     used.add(u);
     const d=distance(waypoints[u],to);
     if(score+d<best&&openSegment(waypoints[u],to)){best=score+d;last=u}
     for(const [j,length] of edges[u])if(score+length<cost[j]){cost[j]=score+length;prev[j]=u}
   }
   if(last===-1)return [];
   const path=[to];
   for(let j=last;j!==-1;j=prev[j])path.unshift(waypoints[j]);
   return path;
  }
  return {plot,openSegment,corner,correct};
}
const navigation=navigatorFor();
function fresh(){
 return {p:[0,-88],yaw:.74,speed:0,turn:0,anchor:true,time:0,started:false,
   delivered:[],rescued:false,finished:false,metres:0,bumps:0,attempts:0,assists:0,
   underway:0,log:[],route:[],target:'',point:null,immune:0};
}
function distress(s){return !s.rescued&&!s.finished&&s.delivered.length>0}
function done(s){return s.rescued&&s.delivered.length===3}
function nextId(s){
 if(s.finished)return '';
 if(distress(s))return 'sos';
 if(done(s))return 'home';
 return ports.slice(1).filter(l=>!s.delivered.includes(l.id)).sort((a,b)=>distance(s.p,a.dock)-distance(s.p,b.dock))[0].id;
}
function nearby(s){
 if(distress(s)&&distance(s.p,castaway(s.time))<=7.4)return 'sos';
 return ports.find(p=>distance(s.p,p.dock)<=6.5)?.id||'';
}
function recordLog(s,event){s.log.push({time:+s.time.toFixed(2),event})}
function cancelPilot(s){s.route=[];s.target='';s.point=null}
function anchor(s){cancelPilot(s);s.speed=s.turn=0;s.anchor=true}
function pilot(s,id,point,nav=navigation){
 const dest=point||goal(id,s.time);
 if(!dest||id==='sos'&&!distress(s))return false;
 const path=nav.plot(s.p,dest);
 if(!path.length)return false;
 s.started=true;s.anchor=false;s.target=id;s.point=point||null;s.route=path;
 return true;
}
function classify(s,id){
 if(id==='sos')return distress(s)?'救援':'已获救';
 if(id==='home')return done(s)?'返港':s.finished?'母港':'出发港';
 return s.delivered.includes(id)?'已送达':'待投递';
}
function steer(s,dt,input,weather,nav){
 let rudder=input.rudder||0,drive=input.drive||0;
 if(rudder||drive){
   cancelPilot(s);s.started=true;s.anchor=false;
 }
 if(s.anchor)return '';
 if(s.route.length){
   const path=s.route;
   if(s.target==='sos')path[path.length-1]=castaway(s.time);
   while(path.length>1&&distance(s.p,path[0])<2.3&&nav.openSegment(s.p,path[1],nav.corner))path.shift();
   const wp=path[0],d=distance(s.p,wp);
   const heading=bearing(s.p,wp);
   // Compensate the component of the current perpendicular to the desired course.
   const side=weather.current[0]*cos(heading)-weather.current[1]*sin(heading);
   const correction=nav.correct?Math.asin(clip(side/max(1.45,abs(s.speed)),-.76,.76)):0;
   const delta=wrap(heading-correction-s.yaw);
   if(path.length===1&&d<(s.point?1.5:s.target==='sos'?4.85:3.55)){
      const id=s.target;anchor(s);return 'arrive:'+id;
   }
   rudder=clip(delta*2.42,-1,1);
   const targetV=clip((d-(path.length>1?.1:1.15))*.98,1.9,weather.speed)*smooth(1.23,.21,Math.abs(delta));
   drive=clip((targetV-s.speed)*.44+.15,-1,1);
   if(abs(delta)>.68&&s.speed<.45)drive=0;
 }
 s.turn=lerp(s.turn,rudder*(1.66-.52*abs(s.speed)/10),1-Math.exp(-dt*6.9));
 s.yaw=wrap(s.yaw+s.turn*dt);
 const drag=drive===0?.75:.208;
 const force=(drive<0&&s.speed>0?9.8:drive>0&&s.speed<0?7.4:5.3)*drive;
 s.speed=clip(s.speed+(force-s.speed*drag)*dt,-3.5,weather.speed);
 const current=weather.current,ratio=clip(abs(s.speed)*.7);
 const q=[s.p[0]+(sin(s.yaw)*s.speed+current[0]*ratio)*dt,
          s.p[1]+(cos(s.yaw)*s.speed+current[1]*ratio)*dt];
 let event='';
 if(!safe(q,2.59)){
   const target=s.target,point=s.point;
   if(s.immune<=0){
     event=Math.max(abs(q[0]),abs(q[1]))>BOUND?'edge':'bump';
     if(event==='bump')s.bumps++;
     s.immune=2.4;
   }
   anchor(s);
   // A second contact during the cooldown leaves the boat stopped for manual recovery.
   if(target&&event)pilot(s,target,point,nav);
   return event;
 }
 const step=distance(s.p,q);
 s.metres+=step;
 if(s.target)s.underway+=step;
 s.p=q;
 return '';
}
function advance(s,dt,input={},nav=navigation){
 // Hold station alongside a drifting boat while the player reads the rescue prompt.
 if(!input.rudder&&!input.drive&&(!s.started||s.anchor&&nearby(s)==='sos'))return '';
 s.started=true;s.time+=dt;s.immune=Math.max(0,s.immune-dt);
 return steer(s,dt,input,skyAt(s.time),nav);
}
function dock(s,id){
 if(id!==nearby(s)||abs(s.speed)>1.6||!portFor(id))return '';
 anchor(s);
 if(id==='home'){
   if(done(s)&&!s.finished){s.finished=true;recordLog(s,'全员平安返港');return 'finish'}
   return 'home';
 }
 if(s.delivered.includes(id))return 'return';
 s.delivered.push(id);recordLog(s,'送达'+portFor(id).name);
 if(s.delivered.length===1)recordLog(s,'收到求救信号');
 return 'mail';
}
const rescueNeedle=t=>.5+.463*sin(t*2.72-1.57);
function throwRing(s,position,assist=false){
 if(!distress(s)||nearby(s)!=='sos'||abs(s.speed)>1.6)return 'far';
 anchor(s);s.attempts++;
 if(!assist&&abs(position-.5)>.162)return 'miss';
 s.rescued=true;if(assist)s.assists++;
 recordLog(s,assist?'辅助投圈救起船员':'投圈救起船员');return 'saved';
}
function snapshot(s){
 const {p,yaw,time,delivered,rescued,finished,started,metres,bumps,attempts,assists,underway,log}=s;
 return {p,yaw,time,delivered,rescued,finished,started,metres,bumps,attempts,assists,underway,log};
}
function restore(data){
 const s=fresh();
 if(!data||!Array.isArray(data.p)||!safe(data.p,2.59))return s;
 for(const k of ['yaw','time','metres','underway','bumps','attempts','assists']){
    if(!Number.isFinite(data[k])||k!=='yaw'&&data[k]<0)return fresh();
    s[k]=data[k];
 }
 s.p=data.p.slice(0,2);
 s.delivered=[...new Set((Array.isArray(data.delivered)?data.delivered:[]).filter(id=>id!=='home'&&portFor(id)))];
 s.started=!!data.started;s.rescued=!!data.rescued&&s.delivered.length>0;s.finished=!!data.finished&&done(s);
 if(Array.isArray(data.log))s.log=data.log.filter(row=>Number.isFinite(row?.time)&&typeof row?.event==='string').slice(-15);
 return s;
}
