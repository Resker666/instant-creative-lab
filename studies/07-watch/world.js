// All walkable coordinates are in metres, Z up. The gallery is a separate room.
const landmarks={
 keeper:{name:'守塔人',area:'南岸岔路',x:1.13,y:-1.44,z:2.33,range:2.12,at:[.15,-2.41]},
 door:{name:'灯塔入口',area:'白塔下',x:-4.08,y:2.76,z:2.22,range:1.96,at:[-4,1.95]},
 post:{name:'红邮筒',area:'守塔小屋',x:5.07,y:.91,z:1.93,range:1.87,at:[4.75,-.12]},
 bell:{name:'西岬风钟',area:'西边海岬',x:-9.38,y:-.77,z:2.48,range:1.93,at:[-8.36,-1.4]},
 flag:{name:'旧旗箱',area:'北岸松林',x:.48,y:9.02,z:1.39,range:1.97,at:[.46,8]},
 light:{name:'配光台',area:'灯室',x:0,y:1.7,z:1.66,range:1.93,at:[0,.54],inside:true},
 exit:{name:'返回海岛',area:'旋梯',x:0,y:-3.77,z:.35,range:1.35,at:[0,-3.15],inside:true}
};
const finds=['post','bell','flag'];
const outdoor=Object.keys(landmarks).filter(id=>!landmarks[id].inside);
const trees=[[-10,3.04,3.65],[-10.96,1.18,2.5],[-8.14,4.52,3.6],[-7.74,7.54,5.4],
 [-5.53,9.18,3.84],[-3.8,9.58,4.52],[-2.83,8.76,2.46],[2.6,9.21,2.64],[3.16,10.24,4.44],
 [5.57,9,3.82],[7.43,7.98,3.68],[9.13,5.68,4.8],[10.28,3.17,3.9],[10.34,1.39,2.55],
 [7.8,-1.78,2.63],[-6.99,-3.18,2.08],[8.55,-3,1.95],[-8.85,6.4,2.6]];
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const locationOf=id=>[landmarks[id].x,landmarks[id].y];
const obstacles=[[-4.6,4.42,1.98],[1.13,-1.44,.66],[5.07,.91,.56],[-9.38,-.77,.87],[.48,9.02,.84],
  ...[[ -1.74,-3.54],[2.51,.79],[-6.95,-1.04],[1.54,6.4],[-3.07,2.47],[3.34,1.11],[-8.08,.42],[2.28,7.6]].map(([x,y])=>[x,y,.344]),
  ...trees.map(([x,y])=>[x,y,.49])];
const roomBlocks=[[0,2.51,1.58],[-2.89,1,.86],[3.04,1.03,.75]];
function walkable([x,y],inside){
 if(inside){
   if(x*x+y*y>15.95)return false;
   if(y>1.19 && Math.abs(x)<1.6)return false;
 }else{
   const pier=Math.abs(x)<1.13 && y>=-11.37 && y< -5.6;
   if(!pier && (x/12.33)**2+((y-2)/9.14)**2>1)return false;
   if(Math.abs(x)>1.66&&Math.abs(x)<6.46&&Math.abs(y+6.67-x*x*.054)<.3)return false;
   if(x>2.82&&x<7.61&&y>1.58&&y<5.25)return false;
 }
 for(const [i,j,r] of inside?roomBlocks:obstacles)if((x-i)**2+(y-j)**2<r*r)return false;
 return true;
}
function clearLine(a,b,inside){
 const n=Math.ceil(dist(a,b)/.065);
 for(let i=1;i<=n;i++)if(!walkable([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],inside))return false;
 return true;
}
// Breadth-first search on an eight-neighbour grid, then simplify only along open segments.
function route(from,to,inside){
 if(!walkable(to,inside))return null;
 if(clearLine(from,to,inside))return [to];
 const step=.32;
 const grid=from.map(x=>Math.round(x/step));
 const queue=[],visited=new Set();
 function link(i,j,previous){
   const key=i*256+j;
   if(visited.has(key))return;
   const p=[i*step,j*step];
   if(!walkable(p,inside)||!clearLine(previous?.p||from,p,inside))return;
   visited.add(key);queue.push({i,j,p,previous});
 }
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)link(grid[0]+i,grid[1]+j,null);
 for(let k=0;k<queue.length;k++){
   const curr=queue[k],{p,i,j}=curr;
   if(dist(p,to)<.59&&clearLine(p,to,inside)){
     const path=[to];
     for(let c=curr;c;c=c.previous)path.unshift(c.p);
     const result=[];
     let a=from;
     while(path.length){
       let n=path.length-1;
       while(n>0&&!clearLine(a,path[n],inside))n--;
       a=path[n];result.push(a);path.splice(0,n+1);
     }
     return result;
   }
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])link(i+dx,j+dy,curr);
 }
 return null;
}
const endings={
 home:{name:'邮船归港',text:'两声短哨，一声长哨。小船答得一丝不差。守塔人从第一袋信里摸出一封给你的，邮戳正是今晚。'},
 dawn:{name:'等一场天明',text:'你让灯彻夜亮着。船长在外海抛锚，等天边泛白才穿过暗礁。上岸时，她递给你一杯还冒着热气的姜茶。'},
 reunion:{name:'满岛灯火',text:'旧船旗一升起，灯塔下的人都认出了那只金色的燕子。离家七年的船长跳上码头，守塔人接过女儿手里的缆绳。'}
};
function newState(){
 return {pos:[0,-8.62],inside:false,heading:1.96,talked:false,found:[],seen:[],visits:0,
  outcome:'',signal:'',path:[],target:'',travel:0,moving:false};
}
function restore(data){
 const s=newState();
 if(!data||!Array.isArray(data.pos)||data.pos.length!==2||!data.pos.every(Number.isFinite))return s;
 s.inside=data.inside===true;
 if(!walkable(data.pos,s.inside))return newState();
 s.pos=data.pos.slice();s.talked=data.talked===true;
 s.found=finds.filter(id=>data.found?.includes?.(id));s.seen=Object.keys(endings).filter(id=>data.seen?.includes?.(id));
 s.visits=Number.isSafeInteger(data.visits)?data.visits:0;
 s.heading=Number.isFinite(data.heading)?data.heading:1.96;
 return s;
}
function saved(s){const {pos,inside,heading,talked,found,seen,visits}=s;return {pos,inside,heading,talked,found,seen,visits}}
function nearby(s){
 let choice='',best=Infinity;
 for(const id of (s.inside?['light','exit']:outdoor)){
   const d=dist(s.pos,locationOf(id));
   if(d<landmarks[id].range&&d<best){choice=id;best=d}
 }
 return choice;
}
function stopWalk(s){s.path=[];s.target='';s.moving=false}
function goThere(s,id,point){
 const goal=point||landmarks[id]?.at;
 if(!goal||(id&&Boolean(landmarks[id].inside)!==s.inside))return false;
 const way=route(s.pos,goal,s.inside);
 if(!way)return false;
 s.path=way;s.target=id;
 return true;
}
function turnToward(s,a,step){
 const delta=Math.atan2(Math.sin(a-s.heading),Math.cos(a-s.heading));
 s.heading+=Math.sign(delta)*Math.min(step,Math.abs(delta));
}
function walk(s,seconds,dx,dy,running){
 const manual=Math.hypot(dx,dy);
 if(manual>0)stopWalk(s);
 const before=s.travel;
 let remaining=seconds*(running?4.8:2.96)*(manual?Math.min(1,manual):1);
 while(remaining>1e-7&&(manual||s.path.length)){
   const [x,y]=s.pos;
   const [u,v]=manual?[dx,dy]:[s.path[0][0]-x,s.path[0][1]-y];
   const d=Math.hypot(u,v);
   if(!manual&&d<.003){s.pos=s.path.shift();continue}
   const l=Math.min(.055,remaining,manual?Infinity:d);
   const a=x+l*u/d,b=y+l*v/d;
   let dest=[a,b];
   if(!walkable(dest,s.inside)){
     if(!manual){stopWalk(s);break}
     if(walkable([a,y],s.inside)&&Math.abs(a-x)>.00001)dest=[a,y];
     else if(walkable([x,b],s.inside))dest=[x,b];
     else break;
   }
   turnToward(s,Math.atan2(v,u),l*4.2);
   s.travel+=dist(dest,s.pos);s.pos=dest;remaining-=l;
 }
 s.moving=s.travel>before+1e-6;
 if(!s.path.length&&s.target){
   const id=s.target;s.target='';
   const [x,y]=locationOf(id);s.heading=Math.atan2(y-s.pos[1],x-s.pos[0]);
   return nearby(s)===id?id:'';
 }
 return '';
}
function encounter(s,id){
 if(nearby(s)!==id)return false;
 stopWalk(s);
 if(id==='keeper')s.talked=true;
 if(finds.includes(id)&&!s.found.includes(id))s.found.push(id);
 if(id==='door'||id==='exit'){
   s.inside=id==='door';s.pos=s.inside?[0,-2.09]:[-4.05,1.81];s.heading=s.inside?Math.PI/2:-Math.PI/2;
   if(s.inside)s.visits++;
 }
 if(id==='light')s.signal='';
 return true;
}
function permitted(s){
 if(!s.inside||nearby(s)!=='light')return [];
 const options=['dawn'];
 if(s.signal==='..-'){
   options.push('home');
   if(s.found.length===3)options.push('reunion');
 }
 return options;
}
function finish(s,id){
 if(!permitted(s).includes(id))return false;
 stopWalk(s);s.outcome=id;s.inside=false;s.pos=[0,-8.53];s.heading=-1.96;
 if(!s.seen.includes(id))s.seen.push(id);
 s.signal='';return true;
}
function nextWatch(s){
 stopWalk(s);s.outcome='';s.inside=false;s.pos=[-3.84,1.76];s.heading=-1.2;s.signal='';
}
