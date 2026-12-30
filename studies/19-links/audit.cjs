// Reconcile the submitted promises and clear a second time, revising just one bank at a time.
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(__dirname+'/clearing.js','utf8');
const {ids,caseFile,options,solve,solo,zero,byLoss,search}=Function(source+
 '\nreturn {ids,caseFile,options,solve,solo,zero,byLoss,search}')();
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const count=(a,f)=>a.filter(f).length;
const mean=(a,f=x=>x)=>Number((sum(a.map(f))/a.length).toFixed(4));
const stats={cases:0,rounds:0,totalsChecked:0,extraShellTests:0,maxRounds:0};
const eq=(a,b)=>{if(a!==b)throw Error(a+' differs from '+b)};
function ledger(c,p){
 const incoming=[0,0,0,0];
 for(let i=0;i<4;i++){
   // On the two-way route the second, fifth, eighth and eleventh units go in reverse.
   const reverse=c.net?[2,5,8,11].filter(v=>v<=p[i]).length:0;
   incoming[(i+3)%4]+=reverse;
   incoming[(i+1)%4]+=p[i]-reverse;
 }
 eq(sum(p),sum(incoming));
 return incoming;
}
function verify(c,r){
 stats.cases++;stats.rounds+=r.steps;
 stats.maxRounds=Math.max(stats.maxRounds,r.steps);
 const first=zero();
 let p=[12,12,12,12];
 for(const [k,d] of r.log.entries()){
   const cash=ledger(c,p);
   for(const i of ids){
     eq(d.prev[i],p[i]);
     const b=d.banks[i],a=c.assets[i]+r.aid[i]+cash[i];
     eq(b.incoming,cash[i]);eq(b.resources,a);
     eq(b.failed,a<24);
     if(a<24&&!first[i])first[i]=k+1;
     eq(b.cost,a>=24?0:Math.min(c.fee,a));
     eq(b.equity,Math.max(0,a-24));
     eq(b.bank+b.home+b.equity+b.cost,a);
     eq(b.home,b.bank+(a-b.cost-b.equity)%2);
     assert.ok(b.bank<=p[i]&&b.bank>=0&&b.home<=12);
   }
   const next=d.banks.map(x=>x.bank);
   eq(d.stable,next.every((v,i)=>v===p[i]));eq(d.stable,k===r.steps-1);
   p=next;
 }
 eq(first.join(),r.failedAt.join());eq(first.filter(Boolean).length,r.failures);
 eq(sum(c.assets)+r.spent,48-r.loss+r.costs+r.equity);
 stats.totalsChecked++;
 // Start at the full face value again, with a reverse sequential update schedule.
 const promise=[12,12,12,12];
 for(let j=0;j<=48;j++){
   let moved=false;
   for(const i of [3,2,1,0]){
     const resources=ledger(c,promise)[i]+c.assets[i]+r.aid[i];
     const available=resources<24?Math.max(0,resources-c.fee):24;
     const newValue=(available-available%2)/2;
     if(newValue!==promise[i]){
       assert.ok(newValue<promise[i]);promise[i]=newValue;moved=true;
     }
   }
   if(!moved){eq(p.join(),promise.join());return}
 }
 throw Error('sequential check failed to converge');
}
assert.equal(new Set(options.map(v=>v.join())).size,210);
assert.ok(options.every(v=>sum(v)<=6&&v.every(n=>n>=0)));
function run(c){
 const rows=options.map(aid=>{
   const r=solve(c,aid);verify(c,r);
   return {aid,loss:r.loss,failures:r.failures,spent:r.spent,home:r.banks.map(b=>b.home)};
 });
 const index=new Map(rows.map(x=>[x.aid.join(),x]));
 for(const r of rows)if(r.spent<6)for(const i of ids){
   const v=r.aid.slice();v[i]++;
   const larger=index.get(v.join());
   assert.ok(larger.failures<=r.failures&&larger.home.every((n,j)=>n>=r.home[j]));
   stats.extraShellTests++;
 }
 const best=rows.slice().sort(byLoss)[0],none=index.get('0,0,0,0');
 const one=ids.map(i=>index.get(solo(i).join())).sort(byLoss)[0];
 const source=index.get(solo(c.origin).join());
 return {none,source,one,best,frontier:Array.from({length:7},(_,k)=>Math.min(...rows.filter(x=>x.spent===k).map(x=>x.loss)))};
}
function summary(records){
 const byPolicy={};
 for(const policy of ['none','source','one','best']){
   const a=records.map(x=>x[policy]);
   byPolicy[policy]={meanLoss:mean(a,x=>x.loss),meanFailed:mean(a,x=>x.failures),
     allFailed:count(a,x=>x.failures===4),noLoss:count(a,x=>!x.loss)};
 }
 return {byPolicy,splitStrictlyBetter:count(records,x=>x.best.loss<x.one.loss),
  sourceStrictlyWorse:count(records,x=>x.source.loss>x.one.loss),
  minimumMeanLossByBudget:Array.from({length:7},(_,k)=>mean(records,x=>x.frontier[k]))};
}
function paired(a,b,policy='none'){
 const diffs=a.map((x,i)=>x[policy].loss-b[i][policy].loss);
 return {lower:count(diffs,v=>v<0),same:count(diffs,v=>!v),higher:count(diffs,v=>v>0),meanDifference:mean(diffs)};
}
const groups={ring:[],split:[],freeRing:[],freeSplit:[]};
for(let seed=1701;seed<=1828;seed++){
 const ref=caseFile(seed);
 for(const [net,fee,id] of [[0,6,'ring'],[1,6,'split'],[0,0,'freeRing'],[1,0,'freeSplit']]){
   const c=caseFile(seed,net,fee);
   assert.deepEqual(c,{...ref,net,fee});
   groups[id].push(run(c));
 }
}
const summaries=Object.fromEntries(Object.entries(groups).map(([id,data])=>[id,summary(data)]));
const {ring,split,freeRing,freeSplit}=groups;
const comparisons={splitVsRing:paired(split,ring),splitVsRingOptimized:paired(split,ring,'best'),
  freeVsFeeRing:paired(freeRing,ring),freeVsFeeSplit:paired(freeSplit,split),splitVsRingFree:paired(freeSplit,freeRing)};
const examples=[];
for(const seed of [8,3,52])for(const net of [0,1]){
 const c=caseFile(seed,net),a=solve(c),{rows,protect}=search(c);
 examples.push({c,loss:a.loss,failedAt:a.failedAt,home:a.banks.map(b=>b.home),steps:a.steps,
   allToOneLoss:ids.map(i=>solve(c,solo(i)).loss),best:protect.loss,
   optimal:rows.filter(x=>byLoss(x,protect)===0).map(x=>x.aid)});
}
assert.deepEqual(examples[0].allToOneLoss,[6,11,16,19]);
assert.deepEqual(examples[0].failedAt,[2,3,4,1]);
assert.deepEqual(examples[0].optimal,[[3,0,0,3],[4,0,0,2]]);
assert.deepEqual(examples.map(x=>x.loss),[25,25,23,6,11,17]);
assert.throws(()=>caseFile(0));assert.throws(()=>caseFile(1,3));
assert.throws(()=>solve(caseFile(1),[3,0,0,4]));
assert.throws(()=>solve(caseFile(1),[3,0,-1,4]));
console.log(JSON.stringify({seeds:[1701,1828],calendars:128,allocations:options.length,
  summaries,comparisons,examples,verified:stats},null,2));
