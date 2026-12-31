// Reference calculation keeps receipts as integer fractions. No use of
// the effective-price or potential formulas to select a route.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'pricing.js'),'utf8');
const {defaults,maxTick,simulate,catalog,equilibria,book,survey,missions}=
 new Function(src+'\nreturn {defaults,maxTick,simulate,catalog,equilibria,book,survey,missions}')();
const equal=assert.equal,close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
const arcs=[[0,1],[2,3],[0,4,3]];
function network(s){
 const rows=new Map();let opt=Infinity;
 for(let u=0;u<=s.n;u++)for(let v=0;v<=s.n-u;v++){
   const counts=[u,v,s.n-u-v],load=[0,0,0,0,0];
   for(let i=0;i<3;i++)for(const e of arcs[i])load[e]+=counts[i];
   const costs=[s.a*load[0],s.c,s.c,s.a*load[3],s.h];
   const times=arcs.map(route=>route.reduce((sum,e)=>sum+costs[e],0));
   const total=load.reduce((sum,k,e)=>sum+k*costs[e],0);
   opt=Math.min(opt,total);
   rows.set(counts.join(),{counts,times,total,options:[]});
 }
 for(const r of rows.values())for(let i=0;i<3;i++)if(r.counts[i])for(let j=0;j<3;j++)if(i!==j){
   const counts=r.counts.slice();counts[i]--;counts[j]++;
   r.options.push({i,j,to:rows.get(counts.join())});
 }
 return {rows,opt};
}
function reference(s,m,p,t,cat){
 const d=p===2?s.n-1:s.n;
 function net(r,i){
   const paid=i===2?t:0,all=r.counts[2]*t;
   const rebate=p===0?0:p===1?all:all-paid;
   return (2*r.times[i]+paid)*d-rebate;
 }
 const stable=[];
 for(const r of m.rows.values()){
   r.wins=[];
   for(const {i,j,to} of r.options){
     const saving=net(r,i)-net(to,j);
     if(saving>0)r.wins.push({i,j,saving});
   }
   if(!r.wins.length)stable.push(r.counts.join());
 }
 const found=equilibria(s,t,p,cat);
 assert.ok(stable.length);
 assert.deepEqual(stable.sort(),found.map(r=>r.counts.join()).sort());
 const worst=Math.max(...stable.map(k=>m.rows.get(k).total));
 const out=[];
 for(const origin of [0,1]){
   const trace=simulate(s,t,p,origin);
   const plan=Array.from({length:s.n},(_,i)=>origin?2:Number(i>=s.n/2));
   for(let j=0;j<trace.length;j++){
     const state=trace[j],counts=[0,0,0];
     for(let i=0;i<s.n;i++){counts[plan[i]]++;equal(state.plan[i],plan[i])}
     const r=m.rows.get(counts.join());
     equal(state.total,r.total);equal(state.counts.join(),counts.join());
     let winner=null;
     for(let ship=0;ship<s.n;ship++)for(const w of r.wins){
       if(plan[ship]===w.i&&(!winner||w.saving>winner.saving))winner={...w,ship};
     }
     if(!winner){
       equal(j,trace.length-1);
       const b=book(s,state,t,p);
       equal(b.gross,counts[2]*t/2);equal(b.port,p===0?b.gross:0);
       let back=0,sum=0;
       b.ledger.forEach((line,i)=>{
         equal(line.minutes,r.times[plan[i]]);
         equal(line.paid,plan[i]===2?t/2:0);
         close(line.net,net(r,plan[i])/(2*d));
         sum+=line.net;back+=line.refund;
       });
       close(back,b.returned);close(sum,b.fleet);close(sum-b.port,r.total);
       out.push({total:r.total,used:counts[2],gross:b.gross,worst});
     }else{
       const change=trace[j+1].last;
       equal(change.ship,winner.ship);equal(change.from,winner.i);equal(change.to,winner.j);
       close(change.saved,winner.saving/(2*d));equal(change.change,trace[j+1].total-state.total);
       plan[winner.ship]=winner.j;
     }
   }
 }
 return out;
}
const grid={scenarios:0,splits:0,priceRules:0,trajectories:0,improvable:0,
  robustHalf:0,robustWhole:0,fastestNotRobust:0,richestSlower:0,
  equalRefundNeedsHigherFee:0,peerRefundMatchesRetention:0,initialChoiceMatters:0};
for(let n=2;n<=16;n+=2)for(let a=1;a<=3;a++)for(let c=10;c<=24;c++)for(let h=0;h<=4;h++){
 const s={n,a,c,h},m=network(s),cat=catalog(s),quotes=[];
 grid.scenarios++;grid.splits+=m.rows.size;
 equal(cat.opt.total,m.opt);equal(cat.size,m.rows.size);
 let depends=false;
 for(let p=0;p<3;p++){
   const scans=[survey(s,p,0,cat),survey(s,p,1,cat)];
   for(let t=0;t<=maxTick(s);t++){
     grid.priceRules++;grid.trajectories+=2;
     const both=reference(s,m,p,t,cat);
     if(p===0&&both[0].total!==both[1].total)depends=true;
     for(let j=0;j<2;j++){
       const actual=scans[j].rows[t],expected=both[j];
       for(const k in expected)equal(actual[k],expected[k]);
     }
   }
   for(const q of scans){
     equal(q.fastest.tick,q.rows.findIndex(r=>r.total===m.opt));
     equal(q.robust.tick,q.rows.findIndex(r=>r.worst===m.opt));
     equal(q.richest.gross,Math.max(...q.rows.map(x=>x.gross)));
   }
   quotes.push(scans);
 }
 const [keep,equalShare,others]=quotes.map(q=>q[0]);
 assert.deepEqual(quotes[0],quotes[2]);grid.peerRefundMatchesRetention++;
 if(keep.rows[0].total>m.opt)grid.improvable++;
 if(keep.robust)grid.robustHalf++;
 if(keep.rows.some(r=>r.tick%2===0&&r.worst===m.opt))grid.robustWhole++;
 if(keep.fastest.worst!==m.opt)grid.fastestNotRobust++;
 if(keep.richest.total>m.opt)grid.richestSlower++;
 if(equalShare.fastest.tick>keep.fastest.tick)grid.equalRefundNeedsHigherFee++;
 if(depends)grid.initialChoiceMatters++;
}
equal(grid.scenarios,1800);
for(const a of [[{...defaults,n:1},1],[defaults,-1],[defaults,25],[defaults,0,3],[defaults,1,1,2]])
 assert.throws(()=>simulate(...a));
const examples=[];
for(const n of [8,6])for(const tick of (n===8?[0,9,14,15,16]:[0,14,16]))for(const policy of [0,1,2]){
 const s={...defaults,n},trace=simulate(s,tick,policy),end=trace.at(-1);
 const {gross,port,returned,fleet}=book(s,end,tick,policy);
 examples.push({n,price:tick/2,policy,counts:end.counts,minutes:end.total,gross,port,returned,fleet,
   fromShortcut:simulate(s,tick,policy,1).at(-1).total,
   stableTotals:equilibria(s,tick,policy).map(r=>r.total)});
}
const solutions=missions.map(m=>survey(m.s,m.policy,m.origin)[m.goal].tick/2);
const half=survey(missions[4].s,0,0);
equal(half.robust.tick,9);assert.ok(half.rows.filter(r=>!(r.tick%2)).every(r=>r.worst>118));
assert.deepEqual(solutions,[7,4.5,8,7.5,4.5]);
console.log(JSON.stringify({grid,examples,solutions},null,2));
