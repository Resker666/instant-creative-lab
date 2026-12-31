// Finite, unweighted congestion game. Each vessel contributes one unit of load.
// Routes 0 and 1 use one narrow strait apiece. Route 2 uses both, in order.
const routes=['北湾','南湾','穿湾'],ids=[0,1,2];
const range=n=>Array.from({length:n},(_,i)=>i);
const valid=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
function validSpec(s){
 return !!s&&valid(s.n,2,20)&&s.n%2===0&&valid(s.a,1,4)&&valid(s.c,8,32)&&valid(s.h,0,8);
}
const defaults={n:8,a:2,c:18,h:1};
const trials=[
 {n:4,a:2,c:18,h:1},{n:8,a:2,c:18,h:1},{n:6,a:2,c:18,h:1},
 {n:12,a:1,c:21,h:4},{n:10,a:2,c:31,h:3}
];
function describe(s,counts){
 const [u,v,z]=counts,x=u+z,y=v+z;
 const west=s.a*x,east=s.a*y;
 const times=[west+s.c,s.c+east,west+s.h+east];
 const total=u*times[0]+v*times[1]+z*times[2];
 // Rosenthal's potential. A single ship's change in cost equals the change in phi.
 const phi=s.a*(x*(x+1)+y*(y+1))/2+s.c*(u+v)+s.h*z;
 return {counts,x,y,west,east,times,total,phi};
}
function baseline(s){return describe(s,[s.n/2,s.n/2,0])}
function realloc(counts,from,to){
 const next=counts.slice();next[from]--;next[to]++;
 return next;
}
// Hypothetical move, with the new loads including the deciding vessel.
function offer(s,state,cap,from,to){
 if(!state.counts[from]||from===to||to===2&&state.counts[2]>=cap)return null;
 const next=describe(s,realloc(state.counts,from,to));
 const was=state.times[from],now=next.times[to];
 return {from,to,was,now,saving:was-now,change:next.total-state.total,next};
}
function moves(s,state,cap){
 const list=[];
 for(const from of ids)for(const to of ids){
   const p=offer(s,state,cap,from,to);
   if(p&&p.saving>0)list.push(p);
 }
 return list;
}
function simulate(s,cap){
 if(!validSpec(s)||!valid(cap,0,s.n))throw Error('航图或限额无效');
 let plan=range(s.n).map(i=>+(i>=s.n/2)),state=baseline(s),last=null;
 const steps=[];
 for(;;){
   let best=null;
   for(const p of moves(s,state,cap)){
     const ship=plan.indexOf(p.from);
     if(!best||p.saving>best.saving||p.saving===best.saving&&ship<best.ship)best={...p,ship};
   }
   steps.push({...state,plan,last});
   if(!best)break;
   const {next,...info}=best;
   if(state.phi-next.phi!==best.saving)throw Error('单船差额与势函数不符');
   last=info;state=next;plan=plan.slice();plan[best.ship]=best.to;
 }
 return steps;
}
const lastOf=xs=>xs[xs.length-1];
function cost(s,cap){return lastOf(simulate(s,cap)).total}
function capacities(s){
 const rows=range(s.n+1).map(cap=>{
   const final=lastOf(simulate(s,cap));
   return {cap,total:final.total,used:final.counts[2],counts:final.counts};
 });
 const min=Math.min(...rows.map(r=>r.total));
 return {rows,min,best:rows.filter(r=>r.total===min).map(r=>r.cap)};
}
function enumerate(s,cap){
 if(!validSpec(s)||!valid(cap,0,s.n))throw Error('航图或限额无效');
 let optimum=null,states=0;
 const stable=[];
 for(let z=0;z<=cap;z++)for(let u=0;u<=s.n-z;u++){
   const state=describe(s,[u,s.n-z-u,z]);
   if(!optimum||state.total<optimum.total)optimum=state;
   if(!moves(s,state,cap).length)stable.push(state);
   states++;
 }
 return {optimum,stable,states};
}
function sweep(s){
 return range(10).map(i=>{
   const a={...s,n:2*(i+1)},closed=baseline(a).total,open=cost(a,a.n);
   return {n:a.n,closed,open,diff:open-closed};
 });
}
