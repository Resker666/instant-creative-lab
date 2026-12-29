// Reconstruct the local evidence a learner could have seen before each decision.
'use strict';
const assert=require('node:assert/strict');
const {run,blank,summary,harvestAt}=new Function(require('node:fs').readFileSync(__dirname+'/learn.js','utf8')+
 ';return {run,blank,summary,harvestAt}')();
const sum=a=>a.reduce((v,n)=>v+n,0);
const first=501,last=628,N=last-first+1;
const keys=['harvest','lost','gifts','cited','switched'];
const modes=['tradition','personal','exchange','rememberHelp'];
const v=()=>({harvest:0,lost:0,gifts:0,cited:0,switched:0,tenDayHarvest:Array(6).fill(0)});
const combined=Object.fromEntries(modes.map(m=>[m,v()]));
const pair=()=>({less:0,equal:0,more:0});
const lostVs={personalVsTradition:pair(),exchangeVsPersonal:pair(),rememberVsExchange:pair()};
function compare(a,b,p){p[a===b?'equal':a<b?'less':'more']++}
let memoryRedirects=0,identicalRuns=0;
function check(h,seed,m){
 const lastNote=[[],[],[]];
 const help=Array.from({length:4},()=>[0,0,0,0]);
 const memories=Array.from({length:4},()=>Array.from({length:3},()=>Array.from({length:3},()=>({mean:5.5,count:0,last:0}))));
 let supply=4,consumed=0,waste=0;
 const accumulated=[0,0,0,0];
 for(const [d,x] of h.entries()){
   assert.equal(x.day,d+1);
   const t=x.tide;
   for(const [i,r] of x.records.entries()){
     assert.equal(r.start,d?h[d-1].records[i].stock:1);
     assert.equal(r.tide,t);assert.equal(r.mode,m);
     assert.equal(r.harvest,harvestAt(seed,d+1,i,r.action));
     assert.equal(r.action,r.order<0?r.model:r.order);
     if(!m)assert.equal(r.model,t);
     const notes=lastNote[t].filter(n=>n.i!==i);
     if(m<2||!notes.length)assert.equal(r.hint,null);
     else{
       const best=notes.reduce((p,q)=>q.harvest>p.harvest?q:p);
       const priority=n=>n.harvest+(m===3?.85*Math.min(help[i][n.i],4):0);
       const expected=notes.reduce((p,q)=>priority(q)>priority(p)?q:p);
       assert.deepEqual(r.hint,{...expected,priority:priority(expected),help:help[i][expected.i]});
       assert.ok(r.hint.day<r.day);
       if(m===3&&best.i!==r.hint.i)memoryRedirects++;
     }
     const memo=memories[i][t];
     for(const [k,entry] of memo.entries()){
       const q=r.ratings[k];
       assert.equal(q.mean,entry.mean);assert.equal(q.count,entry.count);assert.equal(q.last,entry.last);
       if(!r.hint||r.hint.action!==k)assert.equal(q.peer,0);
       assert.equal(q.score,q.mean+q.explore+q.prior+q.peer);
     }
     if(m){
       assert.equal(r.ratings[r.model].score,Math.max(...r.ratings.map(q=>q.score)));
       const e=memo[r.action];
       e.mean+=(e.count?.38:.68)*(r.harvest-e.mean);e.count++;e.last=x.day;
     }
     assert.equal(r.after,memo[r.action].mean);
     assert.deepEqual(r.book,memories[i]);
     const sent=sum(r.gave.map(p=>p.qty)),received=sum(r.got.map(p=>p.qty));
     assert.ok(sent<=2&&r.stock>=0&&r.stock<=3);
     for(const g of r.got){
       assert.notEqual(i,g.i);
       assert.ok(x.records[g.i].gave.some(gv=>gv.i===i&&gv.qty===g.qty));
       help[i][g.i]+=g.qty;
     }
     assert.deepEqual(r.received,help[i]);
     assert.equal(r.start+r.harvest+received,r.stock+r.spoiled+sent+r.fed);
     assert.equal(r.fed+r.loss,6);accumulated[i]+=r.loss;assert.equal(r.lost,accumulated[i]);
     supply+=r.harvest;consumed+=r.fed;waste+=r.spoiled;
   }
   assert.equal(supply,consumed+waste+sum(x.records.map(r=>r.stock)));
   lastNote[t]=x.records.map(({day,i,action,harvest})=>({day,i,action,harvest}));
 }
}
for(let seed=first;seed<=last;seed++){
 const losses=[];
 let cues;
 for(const [m,name] of modes.entries()){
   const history=run(seed,m);
   check(history,seed,m);
   const totals=summary(history);
   losses.push(totals.lost);
   if(!cues)cues=history.map(d=>d.tide);
   assert.deepEqual(cues,history.map(d=>d.tide));
   assert.deepEqual(history.map(d=>d.records.map(r=>r.action)),run(seed,m).map(d=>d.records.map(r=>r.action)));
   identicalRuns++;
   for(const k of keys)combined[name][k]+=totals[k];
   for(let j=0;j<6;j++)combined[name].tenDayHarvest[j]+=summary(history,10*j+1,10*j+10).harvest;
 }
 compare(losses[1],losses[0],lostVs.personalVsTradition);
 compare(losses[2],losses[1],lostVs.exchangeVsPersonal);
 compare(losses[3],losses[2],lostVs.rememberVsExchange);
}
const orders=blank(),base=run(8,3);
orders[7][0]=2;
const changed=run(8,3,orders);
check(changed,8,3);
assert.deepEqual(base.slice(0,7),changed.slice(0,7));
for(const i of [1,2,3])assert.equal(base[7].records[i].action,changed[7].records[i].action);
const next=changed.find(d=>d.day>8&&d.records.some((r,i)=>r.action!==base[d.day-1].records[i].action));
assert.equal(next.day,10);
assert.equal(summary(changed).lost-summary(base).lost,-13);
assert.deepEqual(run(8,3,blank()),base);
for(const args of [[0],[10000],[1,4],[1,1,[[3,0,0,0]]],[1,1,[null]]])assert.equal(run(...args),null);
const means=Object.fromEntries(modes.map(n=>[n,combined[n].tenDayHarvest.map(q=>+(q/(N*40)).toFixed(3))]));
console.log(JSON.stringify({first,last,calendars:N,decisionCount:N*4*60*4,identicalRuns,
 foodNeededPerMode:N*60*4*6,combined,meanDailyHarvestByIslandInTenDayBlocks:means,lostVs,
 memoryRedirects,example:{seed:8,day:8,person:0,original:summary(base),directed:summary(changed),nextDifference:next.day}},null,2));
