// One slot, three manifests per tide. Only the selected label enters the log.
const horizon=18, list=n=>Array.from({length:n},(_,i)=>i);
const fleet=list(3),days=list(horizon),names=['松塔','银鳍','暮鸥'];
const routes=['月牙湾','旧栈桥','双灯礁','静水港'];
const opening=[[2,4],[0,2],[0,0]]; // prior catches, prior inspections
const risk=(route,t)=>[[60,10,90],[60,90,10],t<9?[60,10,90]:[60,90,10],[70,10,10]][route];
const rule=(random=0,first=false)=>({random,first});
const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const validRule=r=>r&&valid(r.random,0,100)&&r.random%5===0&&typeof r.first==='boolean';
const validBook=b=>Array.isArray(b)&&b.length===horizon&&b.every(row=>Array.isArray(row)&&
 row.length===5&&row.every((x,i)=>valid(x,0,i===4?2:99)));
const randomBook=()=>days.map(()=>list(5).map(j=>Math.floor(Math.random()*(j===4?3:100))));
const starting=()=>opening.map(row=>row.slice());
const ratio=([s,n])=>n?s/n:null;
function leader(counts){
 let best=0;
 for(const i of [1,2]){
   const [s,n]=counts[i],[x,y]=counts[best];
   if(s*y>x*n)best=i;
 }
 return best;
}
// The policy sees only historical counts and two assignment slips.
function choose(counts,r,coin,pick){
 const top=leader(counts);
 if(r.first&&counts[2][1]===0)return {top,i:2,why:'空白优先'};
 if(coin<r.random)return {top,i:pick,why:'随机抽查'};
 return {top,i:top,why:'按查获率'};
}
function addLabel(counts,i,label){
 const next=counts.map(x=>x.slice());
 next[i][0]+=+label;next[i][1]++;
 return next;
}
function play(route,book,orders){
 if(!valid(route,0,3)||!validBook(book)||!Array.isArray(orders)||orders.length>horizon)
   throw Error('无效的航线或签册');
 let counts=starting(),found=0;
 const log=orders.map((order,t)=>{
   if(!validRule(order)||!valid(order.manual,-1,2))throw Error('无效的巡查令');
   const suggestion=choose(counts,order,book[t][3],book[t][4]);
   const i=order.manual===-1?suggestion.i:order.manual;
   const before=counts,label=book[t][i]<risk(route,t)[i];
   counts=addLabel(before,i,label);
   found+=+label;
   return {tide:t+1,before,suggestion,i,label,found,after:counts};
 });
 const visits=fleet.map(i=>counts[i][1]-opening[i][1]);
 return {log,counts,found,visits,coverage:visits.filter(n=>n>0).length};
}
const autoOrders=r=>days.map(()=>({...r,manual:-1}));
function reveal(route,book,log){
 const truth=days.map(t=>risk(route,t).map((x,i)=>+(book[t][i]<x)));
 const violations=fleet.map(i=>truth.reduce((a,row)=>a+row[i],0));
 const caught=fleet.map(i=>log.filter(x=>x.i===i&&x.label).length);
 const missed=violations.map((v,i)=>v-caught[i]);
 return {truth,violations,caught,missed,total:violations.reduce((a,b)=>a+b,0)};
}

// Precompute a directed acyclic graph, shared by all routes and policies.
// A state packs three (passes, catches) pairs since the opening in base 19.
// The sum of its six digits is the index of the next tide.
let graph;
function prepare(){
 const next=[],best=[],seen=[],bound=[0,1],index=new Map([[0,0]]),codes=[0];
 const powers=list(6).map(i=>19**i);
 for(let t=0;t<=horizon;t++){
   for(let k=bound[t];k<bound[t+1];k++){
     const code=codes[k];
     let mask=0;
     const counts=fleet.map(i=>{
       const ok=Math.floor(code/powers[i*2])%19,hit=Math.floor(code/powers[i*2+1])%19;
       if(ok+hit)mask|=1<<i;
       return [hit+opening[i][0],ok+hit+opening[i][1]];
     });
     seen.push(mask);
     if(t===horizon)continue;
     best.push(leader(counts));
     for(const inc of powers){
       const key=code+inc;
       if(!index.has(key)){index.set(key,codes.length);codes.push(key)}
       next.push(index.get(key));
     }
   }
   if(t<horizon)bound.push(codes.length);
 }
 return {bound,best:Uint8Array.from(best),seen:Uint8Array.from(seen),next:Uint32Array.from(next)};
}
const cache=new Map();
function expected(route,r){
 if(!valid(route,0,3)||!validRule(r))throw Error('无效的参数');
 const id=[route,r.random,+r.first].join('/');
 if(cache.has(id))return cache.get(id);
 if(!graph)graph=prepare();
 const {bound,best,seen,next}=graph,mass=new Float64Array(seen.length);
 const e=r.random/100,curve=[],visits=[0,0,0],hits=[0,0,0],unseen=[0,0,0];
 let found=0,total=0,covered=0;
 mass[0]=1;
 for(const t of days){
   const prob=risk(route,t).map(x=>x/100),focus=[0,0,0];
   total+=prob[0]+prob[1]+prob[2];
   for(let k=bound[t];k<bound[t+1];k++){
     if(!mass[k])continue;
     const blank=r.first&&!(seen[k]&4);
     for(let i=0;i<3;i++){
       const choice=blank?+(i===2):e/3+(i===best[k]?1-e:0);
       const amount=mass[k]*choice;
       if(!amount)continue;
       const hit=amount*prob[i],j=6*k+2*i;
       mass[next[j]]+=amount-hit;mass[next[j+1]]+=hit;
       focus[i]+=amount;
     }
   }
   let gain=0;
   for(const i of fleet){
     visits[i]+=focus[i];hits[i]+=focus[i]*prob[i];gain+=focus[i]*prob[i];
   }
   found+=gain;
   curve.push({tide:t+1,focus,gain,found});
 }
 for(let k=bound[horizon];k<bound[horizon+1];k++){
   if(seen[k]===7)covered+=mass[k];
   for(const i of fleet)if(!(seen[k]&(1<<i)))unseen[i]+=mass[k];
 }
 const stats={found,total,missed:total-found,covered,unseen,visits,hits,curve};
 cache.set(id,stats);
 return stats;
}
function sweep(route,first){
 return list(21).map(j=>{
   const r=rule(5*j,first);
   return {r,stats:expected(route,r)};
 });
}

const example=[
 [17,76,60,49,1],[12,18,89,20,1],[39,31,17,31,2],[37,12,20,4,2],[18,40,7,83,0],[81,73,35,67,2],
 [19,83,82,42,1],[38,91,9,34,2],[66,35,22,6,1],[45,17,76,10,1],[98,41,83,53,0],[74,10,54,45,2],
 [10,0,72,39,1],[28,88,51,5,0],[79,61,60,3,2],[63,57,95,91,0],[58,58,77,79,1],[71,66,58,44,1]
];
const tasks=[
 {name:'留一盏灯',route:0,text:'月牙湾，不开空白优先。让十八潮平均查获至少 12.16 次。',avg:true},
 {name:'三船都查',route:0,text:'月牙湾，平均查获至少 12.8 次，本局三艘都查过的概率至少 90%。',avg:true},
 {name:'换潮追踪',route:2,text:'双灯礁示例局，查完十八潮，三艘都查过并查获至少 16 次。第十潮起留心变化。',avg:false}
];
function meets(task,route,r,run,sample){
 if(!valid(task,0,2)||route!==tasks[task].route)return false;
 if(task===2)return sample&&run.log.length===horizon&&run.coverage===3&&run.found>=16;
 const s=expected(route,r);
 return task===0?!r.first&&s.found>=12.16:s.found>=12.8&&s.covered>=.9;
}
