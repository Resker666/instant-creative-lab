// Reconcile the queue, cashbook and outstanding notes independently of closeDay.
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(__dirname+'/bank.js','utf8');
const {calendar,simulate,report,plans,fixedPortfolio,timing}=Function(source+
 '\nreturn {calendar,simulate,report,plans,fixedPortfolio,timing}')();
const sum=xs=>xs.reduce((s,x)=>s+x,0),count=(rows,f)=>rows.filter(f).length;
const mean=(rows,f=x=>x)=>Number((sum(rows.map(f))/rows.length).toFixed(4));
const verified={paths:0,days:0,requests:0,loans:0};
function verify(c,log){
 verified.paths++;
 const wallet=c.deposits.slice(),notes=new Map(),queue=[];
 let cash=sum(wallet)+6,capital=6,credit=0,drawn=false,panic=0,closed=0,wait=0,prior=0;
 let cost=0,interest=0,unpaid=0;
 assert.equal(log.length,12);
 for(const [j,d] of log.entries()){
   verified.days++;const n=j+1,s=d.start;
   assert.equal(n,d.day);assert.equal(s.opening,cash);
   assert.deepEqual(s.deposits,wallet);assert.equal(s.stopped,closed);
   const mature=[];
   for(const [id,b] of notes)if(b.due===n){
     cash+=b.value+b.interest;capital+=b.interest;interest+=b.interest;
     mature.push(b);notes.delete(id);
   }
   assert.deepEqual(s.mature,mature);
   if(n===12){
     const repayment=Math.min(cash,credit);
     cash-=repayment;credit-=repayment;assert.equal(s.repay,repayment);
   }
   assert.equal(cash,s.ready);
   let runs=0;
   for(let k=0;k<4;k++){
     const i=(s.first+k)%4,a=s.calls[i];
     const back=sum(queue.filter(q=>q.i===i).map(q=>q.amount));
     const free=wallet[i]-back;
     assert.equal(back,s.backlog[i]);assert.ok(free>=0);
     const steps=Math.abs(c.origin-i),distance=Math.min(steps,4-steps);
     const pressure=(c.rumor&&c.rumor+distance===n?[5,3,2][distance]:0)+panic+(prior?3:0);
     assert.equal(a.score,pressure);
     const run=!!free&&!closed&&n<12&&pressure>=c.threshold[i];
     if(run)runs++;
     assert.equal(a.run,run);
     if(!k)assert.ok(a.normal>=1&&a.normal<=3);
     else assert.equal(a.normal,0);
     const amount=run||closed||n===12?free:Math.min(free,a.normal);
     assert.equal(a.need,amount);
     if(amount){queue.push({i,day:n,amount});verified.requests++}
   }
   panic=runs;assert.equal(d.panic,panic);
   assert.deepEqual(queue,s.queue);
   assert.equal(s.ask,sum(queue.map(q=>q.amount)));
   assert.equal(s.gap,Math.max(0,s.ask-cash));
   if(d.aid){
     assert.ok(cash<s.ask&&n<12&&!closed&&!d.lend);
     if(d.aid===1){
       assert.ok(!drawn);drawn=true;cash+=20;credit=22;capital-=2;
     }else{
       const chosen=[...notes.values()].sort((a,b)=>b.value-a.value||b.due-a.due)[0];
       assert.deepEqual(chosen,d.sold);assert.ok(notes.delete(chosen.day));
       cash+=chosen.value*.75;cost+=chosen.value*.25;capital-=chosen.value*.25;
     }
   }
   const paid=[];
   while(queue.length&&cash){
     const q=queue[0],amount=Math.min(cash,q.amount);
     paid.push({...q,amount});wallet[q.i]-=amount;cash-=amount;
     q.amount-=amount;if(!q.amount)queue.shift();
   }
   assert.deepEqual(paid,d.paid);assert.deepEqual(wallet,d.after);assert.deepEqual(queue,d.queue);
   if(d.issued){
     assert.ok(!closed&&!queue.length&&n<=7&&!d.aid);
     const b=d.issued,short=d.lend===1;
     assert.equal(b.value,short?8:16);assert.equal(b.due,n+(short?2:5));
     assert.equal(b.interest,short?1:3);
     assert.ok(cash>=b.value);cash-=b.value;notes.set(n,b);verified.loans++;
   }
   assert.deepEqual([...notes.values()],d.loans);
   unpaid=sum(queue.map(q=>q.amount));wait+=unpaid;
   if(!closed&&prior&&unpaid)closed=n;
   prior=unpaid;
   assert.equal(unpaid,d.deferred);assert.equal(closed,d.closed);
   assert.equal(cash,d.cash);assert.equal(d.liability,credit);
   assert.equal(capital,d.equity);
   assert.equal(capital,cash+sum([...notes.values()].map(l=>l.value))-sum(wallet)-credit);
 }
 assert.equal(notes.size,0);assert.equal(sum(wallet),unpaid);
 const r=report(log);assert.equal(r.profit,interest-cost-(drawn?2:0));assert.equal(wait,r.wait);
 assert.equal(r.unpaid,unpaid);
 return r;
}
function summarize(rows){
 return {n:rows.length,anyDeferral:count(rows,r=>r.first),positiveEquityAtFirst:count(rows,r=>r.atFirst>0),
  suspended:count(rows,r=>r.closed),profitableSuspensions:count(rows,r=>r.closed&&r.profit>0),
  depositLoss:count(rows,r=>r.unpaid),meanWait:mean(rows,r=>r.wait),meanProfit:mean(rows,r=>r.profit),
  meanLent:mean(rows,r=>r.lent),borrowed:count(rows,r=>r.borrowed),sold:count(rows,r=>r.sales)};
}
const paired=(a,b,f)=>{
 const v=a.map((x,i)=>f(x)-f(b[i]));
 return {higher:count(v,x=>x>0),same:count(v,x=>x===0),lower:count(v,x=>x<0),meanDifference:mean(v)};
};
const buckets=timing.map(()=>plans.map(()=>[])),frozen=timing.map(()=>[]);
const all=plans.map(()=>[]);
for(let seed=1501;seed<=1628;seed++){
 const control=calendar(seed,0),quiet=simulate(control);
 const terms=simulate(control,2,fixedPortfolio()).map(d=>d.issued);
 for(const [k,t] of timing.entries()){
   const c=calendar(seed,t);assert.deepEqual({...c,rumor:0},control);
   for(const p of plans.keys()){
     const log=simulate(c,p),r=verify(c,log);
     if(t&&p===2)assert.deepEqual(log.slice(0,t-1),quiet.slice(0,t-1));
     if(p===0)assert.equal(r.lent,0);
     if(p===1)assert.ok(log.every(d=>d.lend<=1));
     if(p===3)assert.ok(log.every(d=>!d.lend||d.cash>=20));
     assert.ok(!r.skipped);
     buckets[k][p].push(r);if(t)all[p].push(r);
   }
   const fixed=simulate(c,2,fixedPortfolio());
   assert.deepEqual(fixed.map(d=>d.issued),terms);
   frozen[k].push(verify(c,fixed));
 }
}
const byTiming=timing.map((day,i)=>({day,long:summarize(buckets[i][2]),fixed:summarize(frozen[i])}));
const byPolicy=plans.map((name,p)=>({name,...summarize(all[p])}));
const vsLong=plans.map((name,p)=>({name,wait:paired(all[p],all[2],r=>r.wait),
  profit:paired(all[p],all[2],r=>r.profit),closed:paired(all[p],all[2],r=>Number(!!r.closed))}));
const fiveToSix=paired(frozen[3],frozen[2],r=>Number(!!r.closed));
const examples={};
for(const [seed,t,p,fixed,key] of [[302,5,2,0,'ordinary'],[302,5,4,0,'bridge'],[302,5,5,0,'sell'],
 [302,5,2,1,'fixed5'],[302,6,2,1,'fixed6'],[230,4,5,0,'depositorLoss']]){
 const c=calendar(seed,t);
 examples[key]=verify(c,simulate(c,p,fixed?fixedPortfolio():[]));
}
const afterCredit=calendar(1564,7);
examples.reinvest=verify(afterCredit,simulate(afterCredit,4));
examples.pause=verify(afterCredit,simulate(afterCredit,4,[null,null,null,null,null,{lend:0,aid:0}]));
assert.equal(examples.reinvest.wait,5);assert.equal(examples.pause.wait,0);
assert.equal(examples.ordinary.closed,7);assert.equal(examples.bridge.first,0);
assert.equal(examples.sell.peak,1);assert.equal(examples.depositorLoss.unpaid,3);
assert.equal(examples.fixed5.profit,examples.fixed6.profit);assert.equal(examples.fixed6.wait,0);
assert.throws(()=>calendar(0,5));assert.throws(()=>calendar(3,2));
assert.throws(()=>simulate(calendar(12,4),2,[{aid:3,lend:0}]));
console.log(JSON.stringify({seeds:[1501,1628],calendars:128,policyRumorDays:timing.slice(1),
 byPolicy,vsLong,byTiming,fixedClosedDay6Vs5:fiveToSix,examples,verified},null,2));
