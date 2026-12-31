// Cross-check route costs with an edge-list model, independent of describe().
// Enumerate all population splits and all permitted one-ship deviations.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'routes.js'),'utf8');
const {defaults,simulate,enumerate,capacities,sweep,trials,describe,validSpec,offer}=
 new Function(src+'\nreturn {defaults,simulate,enumerate,capacities,sweep,trials,describe,validSpec,offer}')();
const paths=[[0,1],[2,3],[0,4,3]];
function independent(s,v){
 const load=[0,0,0,0,0];
 for(let i=0;i<3;i++)for(const edge of paths[i])load[edge]+=v[i];
 const fees=[s.a*load[0],s.c,s.c,s.a*load[3],s.h];
 const times=paths.map(p=>p.reduce((t,j)=>t+fees[j],0));
 const total=fees.reduce((t,f,j)=>t+f*load[j],0);
 return {times,total};
}
function reference(s){
 const rows=new Map(),stable=[];
 let min=Infinity;
 for(let u=0;u<=s.n;u++)for(let v=0;v<=s.n-u;v++){
   const counts=[u,v,s.n-u-v];
   const {times,total}=independent(s,counts);
   const r=describe(s,counts);
   assert.deepEqual(r.times,times);assert.equal(r.total,total);
   min=Math.min(min,total);
   rows.set(counts.join(),{times,total,counts,wins:[]});
 }
 for(const row of rows.values()){
   const {counts,times,total}=row;
   for(let i=0;i<3;i++)if(counts[i])for(let j=0;j<3;j++)if(j!==i){
     const test=[...counts];test[i]--;test[j]++;
     const next=rows.get(test.join());
     const saving=times[i]-next.times[j];
     const p=offer(s,row,s.n,i,j);
     assert.equal(saving,p.saving);assert.equal(p.change,next.total-total);
     if(saving>0)row.wins.push({from:i,to:j,saving});
   }
   if(!row.wins.length)stable.push(counts.join());
 }
 const all=enumerate(s,s.n);
 assert.deepEqual(all.stable.map(x=>x.counts.join()).sort(),stable.sort());
 assert.equal(all.optimum.total,min);assert.equal(all.states,rows.size);
 return {min,rows,stable};
}
function verifyTrace(s,cap,ref){
 const steps=simulate(s,cap);
 let plan=Array.from({length:s.n},(_,i)=>i<s.n/2?0:1);
 assert.equal(steps[0].last,null);
 for(let k=0;k<steps.length;k++){
   const st=steps[k];
   const counts=[0,0,0];
   for(let i=0;i<s.n;i++){assert.equal(st.plan[i],plan[i]);counts[plan[i]]++}
   assert.ok(counts[2]<=cap);
   const row=ref.rows.get(counts.join());
   assert.equal(row.total,st.total);
   let winner=null;
   for(let ship=0;ship<s.n;ship++)for(const w of row.wins){
     if(plan[ship]!==w.from||w.to===2&&counts[2]===cap)continue;
     if(!winner||w.saving>winner.saving)winner={...w,ship};
   }
   if(!winner){assert.equal(k+1,steps.length);break}
   const next=steps[k+1],m=next.last;
   assert.equal(m.ship,winner.ship);assert.equal(m.from,winner.from);
   assert.equal(m.to,winner.to);assert.equal(m.saving,winner.saving);
   assert.equal(st.phi-next.phi,m.saving);assert.equal(m.change,next.total-st.total);
   plan[m.ship]=m.to;
 }
 return steps;
}
const grid={cases:0,states:0,capTests:0,faster:0,same:0,slower:0,everyShipSlower:0,
  multipleStableCounts:0,multipleStableCosts:0,strictInteriorBest:0,capAtOptimum:0};
for(let n=2;n<=20;n+=2)for(let a=1;a<=4;a++)for(let c=8;c<=32;c++)for(let h=0;h<=8;h++){
 const s={n,a,c,h},ref=reference(s),caps=capacities(s);
 grid.cases++;grid.states+=ref.rows.size;
 const stableCosts=new Set(ref.stable.map(key=>ref.rows.get(key).total));
 if(ref.stable.length>1)grid.multipleStableCounts++;
 if(stableCosts.size>1)grid.multipleStableCosts++;
 let best=Infinity;
 for(let cap=0;cap<=n;cap++){
   const trace=verifyTrace(s,cap,ref),end=trace.at(-1);
   assert.equal(end.total,caps.rows[cap].total);
   grid.capTests++;
   best=Math.min(end.total,best);
   if(cap===n){
     const base=trace[0].total;
     grid[end.total>base?'slower':end.total===base?'same':'faster']++;
     if(end.plan.every(x=>end.times[x]*n>base))grid.everyShipSlower++;
   }
 }
 assert.equal(caps.min,best);
 assert.deepEqual(caps.best,caps.rows.filter(x=>x.total===best).map(x=>x.cap));
 if(!caps.best.includes(0)&&!caps.best.includes(n))grid.strictInteriorBest++;
 if(best===ref.min)grid.capAtOptimum++;
}
assert.equal(grid.cases,9000);
for(const bad of [{n:3},{n:22},{a:0},{c:33},{h:-1}])assert.ok(!validSpec({...defaults,...bad}));
assert.throws(()=>simulate(defaults,9));
const routeLog=simulate(defaults,8).map(r=>({counts:r.counts,total:r.total,phi:r.phi,move:r.last}));
assert.deepEqual(routeLog.map(r=>r.total),[208,209,210,215,220,229,238,251,264]);
const tests=trials.map(spec=>({spec,...capacities(spec)}));
assert.deepEqual(tests.map(t=>t.best),[[4],[0],[2],[4,5,6],[4]]);
const tie=enumerate({...defaults,c:17},8).stable;
assert.deepEqual(tie.map(v=>v.total),[236,250,250,264]);
console.log(JSON.stringify({grid,defaults,routeLog,demand:sweep(defaults),tests,tie},null,2));
