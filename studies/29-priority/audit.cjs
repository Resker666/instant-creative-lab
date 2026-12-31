// Independently route every ship along a five-edge graph and check every move.
const fs=require('node:fs'),assert=require('node:assert/strict');
const api=new Function(fs.readFileSync(__dirname+'/fleet.js','utf8')+
 '\nreturn {manifest,run,policy,policies,dispatch,outline,flow,goals,tides};')();
const {manifest,run,policy,policies,dispatch,outline,flow,goals,tides}=api;
const paths=[[0,1],[2,3],[0,4,3]],ids=[0,1,2,3,4,5,6,7];
function graph(s,plan){
 const loads=[0,0,0,0,0];
 for(const r of plan)for(const e of paths[r])loads[e]++;
 const weights=[2*loads[0],18,18,2*loads[3],s.h];
 const times=paths.map(path=>path.reduce((v,e)=>v+weights[e],0));
 const arrivals=plan.map(r=>times[r]);
 const total=arrivals.reduce((a,b)=>a+b,0);
 const late=arrivals.map((m,i)=>Math.max(0,m-s.boats[i].due));
 return {loads,weights,times,arrivals,late,score:{total,on:late.filter(m=>!m).length,
   med:+(!late[0])+(+!late[4]),worst:Math.max(...late),delay:late.reduce((a,b)=>a+b,0)}};
}
const due=(p,i,r)=>r!==2||p.pass[i]===2?0:p.fee;
let moves=0,states=0,options=0;
function verify(s,p){
 const {trace,stats,end}=run(s,p);
 let plan=[0,0,0,0,1,1,1,1],prev=null,step=0;
 const seen=new Set();
 for(;;){
   const state=trace[step],a=graph(s,plan);
   assert(state&&!seen.has(plan.join('')));seen.add(plan.join(''));
   states++;
   assert.deepEqual(state.plan,plan);assert.deepEqual(state.move,prev);
   assert.deepEqual(state.times,a.times);assert.equal(state.total,a.score.total);
   const {loads,weights}=a;
   let phi=0;
   for(let j=0;j<5;j++)for(let k=1;k<=loads[j];k++)phi+=12*(j===0||j===3?2*k:weights[j]);
   const expected={...a.score,loan:0,paid:0,waived:0,blocked:0,ledger:[]};
   let next=null;
   for(const i of ids){
     const b=s.boats[i],r=plan[i],minutes=a.arrivals[i],price=due(p,i,r);
     const advance=Math.max(0,price-b.cash),waive=r===2?p.fee-price:0,cost=minutes*b.value+price;
     assert(!advance||p.pass[i]===1);phi+=price*12/b.value;
     let short=false;
     for(const to of [0,1,2]){
       if(to===r)continue;
       options++;
       const other=plan.slice();other[i]=to;
       const alt=graph(s,other),fee=due(p,i,to),gain=cost-alt.arrivals[i]*b.value-fee;
       if(gain<=0)continue;
       if(fee>b.cash&&!p.pass[i]){short=true;continue}
       if(!next||gain>next.gain)next={ship:i,from:r,to,gain,change:alt.score.total-a.score.total};
     }
     expected.ledger.push({route:r,minutes,late:a.late[i],price,advance,waive,short,cost});
     expected.loan+=advance;expected.waived+=waive;expected.paid+=price;expected.blocked+=+short;
   }
   assert.equal(state.phi,phi);if(step)assert(trace[step-1].phi>phi);
   if(!next){
     assert.equal(step+1,trace.length);assert.deepEqual(state,end);assert.deepEqual(stats,expected);
     const {ledger,...score}=expected;
     return {p,...score};
   }
   prev=next;plan[next.ship]=next.to;step++;moves++;
 }
}
function checkSpace(s){
 const actual=policies(s),index=new Map(actual.map(r=>[r.p.fee+'-'+r.p.pass.join(''),r]));
 assert.equal(actual.length,2193);assert.equal(index.size,2193);
 for(let n=0;n<6561;n++){
   const pass=n.toString(3).padStart(8,'0').split('').map(Number);
   if(pass.filter(Boolean).length>2)continue;
   for(let fee=0;fee<=16;fee++){
     const k=fee+'-'+pass.join('');
     assert.deepEqual(verify(s,{fee,pass}),index.get(k));index.delete(k);
   }
 }
 assert.equal(index.size,0);
 const plans=dispatch(s);
 assert.equal(new Set(plans.map(b=>b.plan.join(''))).size,6561);
 for(const {plan,...score} of plans){
   assert.equal(plan.length,8);assert(plan.every(r=>[0,1,2].includes(r)));
   assert.deepEqual(graph(s,plan).score,score);
 }
 for(const rows of [actual,plans]){
   const {best,levels}=outline(rows);
   for(const [i,key] of ['total','med','on','worst'].entries()){
     assert.equal(best[i][key],levels[0][key]);
     for(const k of [0,1,2]){
       const eligible=rows.filter(r=>r.med>=k).map(r=>r[key]);
       if(!eligible.length)assert.equal(levels[k],null);
       else assert.equal(levels[k][key],(i===0||i===3?Math.min:Math.max)(...eligible));
     }
   }
 }
 return {rules:outline(actual),dispatch:outline(plans)};
}
const cases=tides.map((title,id)=>{
 const s=manifest(id),result=checkSpace(s);
 const examples=['00000000','10000000','10001000','20002000'].map(str=>{
   const p={fee:14,pass:str.split('').map(Number)};
   const {stats:{ledger,...data},end}=run(s,p);
   return {p,...data,routes:end.plan,late:ledger.map(x=>x.late)};
 });
 return {title,s,...result,examples};
});
const [early,cheap,slow,fish]=cases;
assert.deepEqual(early.examples.map(r=>[r.total,r.med,r.on,r.worst,r.loan,r.waived,r.paid,r.blocked]),
 [[208,0,6,5,0,0,0,2],[209,1,6,7,12,0,14,1],[210,2,5,2,23,0,28,0],[210,2,5,2,0,28,0,0]]);
assert.deepEqual(early.examples[2].late,[0,0,2,1,0,0,2,0]);
assert.deepEqual(early.rules.levels.map(r=>r.on),[6,6,5]);
assert.deepEqual(early.dispatch.levels.map(r=>r.on),[7,7,6]);
assert.equal(early.rules.best[1].loan,15);assert.equal(early.rules.best[1].p.fee,10);
assert.deepEqual(cheap.examples.map(r=>r.med),[0,0,0,2]);
assert.equal(cheap.examples[0].blocked,0);
assert.equal(slow.dispatch.levels[2],null);assert.equal(slow.rules.levels[2],null);
assert.equal(fish.rules.best[3].worst,3);assert.equal(fish.rules.best[3].p.pass.join(''),'00100010');
assert.throws(()=>run(manifest(),policy(14,[1,1,1,0,0,0,0,0])));
assert.throws(()=>run(manifest(),policy(-1)));
assert.throws(()=>run({...manifest(),h:6},policy()));
const base=manifest(),edited=manifest();edited.boats[0].due=36;
assert.deepEqual(run(base,policy()).trace,run(edited,policy()).trace);
const counts={policies:2193*4,assignments:6561*4,states,moves,options};
for(let h=0;h<=5;h++)for(const fee of [0,1,15,16]){
 const s=manifest();s.h=h;
 for(const i of ids)s.boats[i]={cash:i%2?16:0,value:1+i%4,due:i%2?16:36};
 verify(s,policy(fee,[1,0,0,0,2,0,0,0]));
}
console.log(JSON.stringify({goals,counts,customChecks:24,cases},null,2));
