// One minute is worth one shell to every captain. Quotes are half-shell ticks.
// Routes 0, 1 and 2 use the west, east or both straits, respectively.
const routes=['北湾','南湾','穿湾'],ids=[0,1,2];
const policies=['港口留存','全队均分','返给他船'],origins=['两湾均分','全走捷径'];
const range=n=>Array.from({length:n},(_,i)=>i);
const valid=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
const lastOf=xs=>xs[xs.length-1];
const defaults={n:8,a:2,c:18,h:1};
const specOK=s=>!!s&&valid(s.n,2,16)&&s.n%2===0&&valid(s.a,1,3)&&valid(s.c,10,24)&&valid(s.h,0,4);
// At the upper end no first ship can benefit, even with the largest self-rebate.
function maxTick(s){
 return 2*Math.max(12,Math.ceil((s.c-s.h-s.a*(s.n/2+1)+1)*s.n/(s.n-1)));
}
function check(s,tick,policy,origin){
 if(!specOK(s)||!valid(tick,0,maxTick(s))||!valid(policy,0,2)||!valid(origin,0,1))throw Error('航图或收费参数有误');
}
function flow(s,counts){
 const [u,v,z]=counts,x=u+z,y=v+z,west=s.a*x,east=s.a*y;
 const times=[west+s.c,s.c+east,west+s.h+east];
 const total=u*times[0]+v*times[1]+z*times[2];
 const phi=s.a*(x*(x+1)+y*(y+1))/2+s.c*(u+v)+s.h*z;
 return {counts,x,y,west,east,times,total,phi};
}
// Costs for decisions use 2n units per shell. Only a share of one's own
// charge changes when the other ships keep their routes.
const effective=(s,tick,policy)=>tick*(s.n-Number(policy===1));
function account(s,r,tick,policy,route){
 const paid=route===2?tick/2:0,gross=tick*r.counts[2]/2;
 const refund=policy===0?0:policy===1?gross/s.n:(gross-paid)/(s.n-1);
 return {minutes:r.times[route],paid,refund,net:r.times[route]+paid-refund};
}
function book(s,r,tick,policy){
 const gross=r.counts[2]*tick/2,port=policy===0?gross:0;
 const ledger=r.plan.map(i=>account(s,r,tick,policy,i));
 return {gross,port,returned:gross-port,fleet:r.total+port,ledger};
}
function swap(s,r,from,to){
 const counts=r.counts.slice();counts[from]--;counts[to]++;
 return flow(s,counts);
}
function simulate(s,tick,policy=0,origin=0){
 check(s,tick,policy,origin);
 let plan=range(s.n).map(i=>origin?2:+(i>=s.n/2));
 let r=flow(s,origin?[0,0,s.n]:[s.n/2,s.n/2,0]),last=null;
 const trace=[],p=effective(s,tick,policy),d=2*s.n;
 for(;;){
   const potential=r.phi*d+r.counts[2]*p;
   trace.push({...r,plan,last,potential});
   let best=null;
   for(const from of ids){
     if(!r.counts[from])continue;
     const ship=plan.indexOf(from);
     for(const to of ids){
       if(from===to)continue;
       const next=swap(s,r,from,to);
       const gain=d*(r.times[from]-next.times[to])+p*(Number(from===2)-Number(to===2));
       if(gain<=0||best&&(gain<best.gain||gain===best.gain&&ship>=best.ship))continue;
       best={ship,from,to,gain,next};
     }
   }
   if(!best)break;
   const {ship,from,to,gain,next}=best;
   if(potential-next.phi*d-next.counts[2]*p!==gain)throw Error('改道差额不符');
   last={ship,from,to,saved:gain/d,change:next.total-r.total};
   plan=plan.slice();plan[ship]=to;r=next;
 }
 return trace;
}
// For a given split, each possible one-ship move yields an upper or lower
// bound on the effective fee, or a condition independent of the fee.
function catalog(s){
 if(!specOK(s))throw Error('航图无效');
 let opt=null,size=0;
 const bands=[];
 for(let z=0;z<=s.n;z++)for(let u=0;u<=s.n-z;u++){
   const r=flow(s,[u,s.n-u-z,z]);
   size++;
   if(!opt||r.total<opt.total)opt=r;
   let lo=0,hi=Infinity;
   for(const i of ids)if(r.counts[i])for(const j of ids)if(i!==j){
     const saving=r.times[i]-swap(s,r,i,j).times[j];
     if(j===2)lo=Math.max(lo,saving);
     else if(i===2)hi=Math.min(hi,-saving);
     else if(saving>0)hi=-1;
   }
   if(lo<=hi)bands.push({lo:lo*2*s.n,hi:hi*2*s.n,r});
 }
 return {opt,bands,size};
}
function equilibria(s,tick,policy,cat=catalog(s)){
 const p=effective(s,tick,policy);
 return cat.bands.filter(b=>b.lo<=p&&b.hi>=p).map(b=>b.r);
}
function survey(s,policy,origin,cat=catalog(s)){
 const rows=range(maxTick(s)+1).map(tick=>{
   const end=lastOf(simulate(s,tick,policy,origin));
   const eq=equilibria(s,tick,policy,cat);
   const worst=Math.max(...eq.map(r=>r.total));
   return {tick,total:end.total,used:end.counts[2],gross:tick*end.counts[2]/2,worst,stable:eq.length};
 });
 const fastest=rows.find(r=>r.total===cat.opt.total);
 const robust=rows.find(r=>r.worst===cat.opt.total)??null;
 const richest=rows.reduce((a,b)=>a.gross>=b.gross?a:b);
 return {rows,fastest,robust,richest};
}
const missions=[
 {s:defaults,policy:0,origin:0,goal:'fastest'},
 {s:defaults,policy:0,origin:0,goal:'richest'},
 {s:defaults,policy:1,origin:0,goal:'fastest'},
 {s:{...defaults,n:6},policy:2,origin:1,goal:'robust'},
 {s:{n:8,a:1,c:11,h:1},policy:0,origin:0,goal:'robust'}
];
