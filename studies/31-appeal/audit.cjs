// Enumerate strategies and their cash/time ledgers independently, then check
// deterministic two-roll outcomes against the model for selected regimes.
const assert=require('node:assert/strict'),fs=require('node:fs');
const api=new Function(fs.readFileSync(__dirname+'/court.js','utf8')+
 '\nreturn {run,policy,scan,inspect,achieved}')();
const {run,policy,scan,inspect,achieved}=api;
const indices=[0,1,2,3,4,5,6,7],v=[4,1,2,3,2,1,2,3],U=10000;
const counts={policies:0,decisions:0,strategies:0,rollPairs:0};
function check(p,r){
 let real=0,fake=0,wrong=0,hit=0,leak=0,waived=0,late=0,reviews=0;
 let fees=0,fines=0,filing=0,payout=0,leakPay=0;
 const q=[0,75,90][p.mode],t=[0,1,3][p.mode];
 for(const i of indices){
   const trueDrug=i===0||i===4;
   const red=trueDrug?p.alarm:100-p.miss;
   const overturned=trueDrug?q:100-q;
   const flag=red*100,base=(U-flag)*v[i];
   const clear=red*overturned;
   const charge=p.fine+14;
   // Compare full strategies without using the game's marginal benefit formula.
   const pay=14*U,accept=base+flag*(v[i]+charge);
   const appeal=base+clear*(v[i]*(1+t)+2-p.comp)+(flag-clear)*(v[i]*(1+t)+2+charge);
   const best=p.mode?Math.min(accept,appeal):accept;
   const files=best<pay;
   // With zero initial flags, compare the contingent response even though it has zero weight.
   const review=!!p.mode&&(red?appeal<accept:
     overturned*(2+t*v[i]-p.comp)+(100-overturned)*(2+t*v[i]+charge)<100*charge);
   const d=r.ledger[i];
   assert.equal(d.cost,best);assert.equal(d.files,files);assert.equal(d.appeal,review);
   assert.equal(d.hypothetical.reduce((a,b)=>a+b.w*b.cost,0),best);
   assert.equal(d.actual.reduce((a,b)=>a+b.w*b.cost,0),Math.min(pay,best));
   const expected=files?{clear:U-flag,reverse:review?clear:0,uphold:review?flag-clear:0,accept:review?0:flag}:{pay:U};
   let total=0;
   for(const b of d.actual){
     assert.equal(expected[b.path],b.w);total+=b.w;
     assert.equal(b.net,b.fee+b.fine+b.appeal-b.comp);
     assert.equal(b.minutes,18+Number(files)+(b.appeal?t:0));
     assert.equal(b.cost,b.net+(b.minutes-18)*v[i]);
     assert.equal(b.late,trueDrug?Math.max(0,b.minutes-(i===0?21:22)):0);
   }
   assert.equal(total,U);counts.decisions++;counts.strategies+=p.mode?3:2;
   if(!files){fees+=pay;continue}
   const denied=flag-(review?clear:0);
   fees+=denied*14;fines+=denied*p.fine;
   if(review){reviews+=flag;filing+=flag*2;payout+=clear*p.comp}
   if(trueDrug){
     real++;wrong+=denied;waived+=U-denied;
     if(i===0&&p.mode===2&&review)late+=flag;
   }else{
     fake++;hit+=denied;leak+=U-denied;
     if(review)leakPay+=clear*p.comp;
   }
 }
 const revenue=fees+fines+filing-payout;
 assert.deepEqual(r.stats,{real,fake,wrong,hit,leak,waived,late,reviews,fees,fines,filing,payout,leakPay,revenue});
 counts.policies++;
}
function expand(ranges){
 return ranges.flatMap(([l,h])=>Array.from({length:h-l+1},(_,j)=>l+j));
}
const solutions=[[],[],[]];
for(let alarm=0;alarm<=50;alarm+=5)for(let miss=0;miss<=50;miss+=5)for(let comp=0;comp<=16;comp++){
 const summaries=scan(policy(0,0,comp,alarm,miss));
 for(let mode=0;mode<3;mode++){
   const truth=[],deterrence=[],both=[];
   for(let fine=0;fine<=48;fine++){
     const p=policy(fine,mode,comp,alarm,miss),r=run(p);
     check(p,r);
     const {real,fake}=r.stats;
     if(real===2)truth.push(fine);if(fake===0)deterrence.push(fine);
     if(real===2&&!fake)both.push(fine);
     assert.deepEqual(summaries[mode].rows[fine],{fine,real,fake});
     for(const j of [0,1,2])if(achieved(j,p,r.stats)&&(!comp||mode))solutions[j].push(p);
   }
   for(const [key,list] of Object.entries({truth,deterrence,both}))assert.deepEqual(expand(summaries[mode][key]),list);
 }
}
assert.deepEqual(solutions,[[policy(4)],[policy(40,1)],[policy(6,1,2)]]);
const cases=[policy(0),policy(6),policy(36),policy(40),policy(46),policy(40,1),policy(40,2),
  policy(6,1,2),policy(6,1,3),policy(6,2,0,0,0),policy(0,1,16,50,50),policy(48,2,16,50,50)];
const examples=cases.map(p=>{
 const r=run(p);
 for(const d of r.ledger){
   const outcomes={};let sum=0;
   for(let a=0;a<100;a++)for(let b=0;b<100;b++){
     const z=inspect(p,d.i,[a,b]);counts.rollPairs++;
     outcomes[z.path]=(outcomes[z.path]||0)+1;
     sum+=z.cost;
     const med=d.i===0||d.i===4,negative=a>=(med?p.alarm:100-p.miss);
     const cleared=b<(med?[0,75,90][p.mode]:[0,25,10][p.mode]);
     const expected=!d.files?'pay':negative?'clear':!d.appeal?'accept':cleared?'reverse':'uphold';
     assert.equal(z.path,expected);
   }
   assert.deepEqual(outcomes,Object.fromEntries(d.actual.map(b=>[b.path,b.w])));
   assert.equal(sum,Math.min(d.cost,14*U));
 }
 return {p,stats:r.stats,filingCosts:r.ledger.map(d=>d.cost/U)};
});
assert.deepEqual(examples.slice(3,7).map(({stats:s})=>[s.real,s.fake,s.wrong,s.late,s.waived]),
 [[1,0,2000,0,8000],[0,0,0,0,0],[2,0,1000,0,19000],[2,0,400,2000,19600]]);
assert.equal(examples[7].stats.fake,0);assert.equal(examples[8].stats.fake,2);
assert.equal(examples[8].stats.leakPay,11250);
const intervals=scan(policy()).map(({rows,...rest})=>rest);
assert.deepEqual(intervals.map(r=>r.both),[[[4,35]],[[6,48]],[[4,48]]]);
for(const p of [policy(-1),policy(0,3),policy(1,2,17),policy(3,1,2,3,50),policy(3,2,4,5,55)])assert.throws(()=>run(p));
assert.throws(()=>inspect(policy(),0,[12,100]));
console.log(JSON.stringify({unit:U,counts,intervals,examples,solutions},null,2));
