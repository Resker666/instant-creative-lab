'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {policy,expected,example,replay,meets,validBook,validPolicy}=new Function(
  fs.readFileSync(__dirname+'/record.js','utf8')+
  '\nreturn {policy,expected,example,replay,meets,validBook,validPolicy}')();
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const range=n=>Array.from({length:n},(_,i)=>i);
const pairs=['marked','clean'];
const zero=()=>({checks:0,errors:0,wrong:0,found:0,missed:0,reviews:0});

// Store dated rulings for each ship. Derive its status from the last ruling
// still applicable at the opening of this tide, without a countdown.
function status(q,date,day){
 if(date==null||date===0&&q.fix&&q.fix<=day)return 0;
 const remaining=q.mode===1?date+4-day:1;
 return remaining<=0?0:date===0?-remaining:remaining;
}
function threshold(q,labels){
 const onlyA=labels[0]&&!labels[1],onlyB=labels[1]&&!labels[0];
 return onlyA?q.focus:onlyB?100-q.focus:50;
}
function byDate(q,book,old){
 const history=[old?[0]:[],[]],totals=zero();
 const flags=day=>history.map(entries=>status(q,entries.at(-1),day));
 const log=book.map(([draw,a,b,ra,rb],j)=>{
   const day=j+1,before=flags(day),prob=threshold(q,before),i=Number(draw>=prob);
   const fraud=i===1&&q.other;
   const flag=(i?b:a)<(fraud?75:q.alarm);
   const appeal=q.review&&flag,reversed=appeal&&(i?rb:ra)<(fraud?10:90);
   const penalty=flag&&!reversed;
   if(penalty)history[i].push(day);
   else if(q.mode===2)history[i]=[];
   // The next tide's scheduled correction has not happened at closing.
   const after=history.map(entries=>status({...q,fix:q.fix===day+1?0:q.fix},entries.at(-1),day+1));
   if(!i)totals.checks++;
   if(penalty&&!i)totals.errors++;
   if(penalty&&!fraud)totals.wrong++;
   if(penalty&&fraud)totals.found++;
   if(appeal)totals.reviews++;
   if(q.other)totals.missed=day-totals.found;
   return {day,before,prob,i,flag,appeal,reversed,penalty,after,totals:{...totals}};
 });
 return {log,totals};
}

// For a single ledger, propagate dated rulings and sum events on the
// individual branches (pass / reversed / upheld), including review counts.
function marginal(q,old){
 let states=[{last:[old?0:null,null],mass:1}];
 const totals=zero(),curve=[];
 for(let day=1;day<=12;day++){
   const next=new Map();
   let rate=0;
   for(const {last,mass} of states){
     const chance=threshold(q,last.map(d=>status(q,d,day)))/100;
     rate+=mass*chance;
     for(const i of [0,1]){
       const fraud=!!i&&q.other,hit=fraud?.75:q.alarm/100;
       const rev=q.review?(fraud?.1:.9):0;
       for(const [r,w] of [1-hit,hit*rev,hit*(1-rev)].entries()){
         const amount=mass*(i?1-chance:chance)*w;
         if(!amount)continue;
         if(!i)totals.checks+=amount;
         if(r===2&&!i)totals.errors+=amount;
         if(r===2&&!fraud)totals.wrong+=amount;
         if(r===2&&fraud)totals.found+=amount;
         else if(q.other)totals.missed+=amount;
         if(q.review&&r!==0)totals.reviews+=amount;
         const dates=last.slice();
         if(r===2)dates[i]=day;
         else if(q.mode===2)dates[i]=null;
         const k=dates.join(',');
         if(!next.has(k))next.set(k,{last:dates,mass:0});
         next.get(k).mass+=amount;
       }
     }
   }
   curve.push(rate);
   states=next.values();
 }
 return {totals,curve};
}

// Independent joint check. Count all 100 selection slips, then draw one
// outcome per ship, including the unobserved result for an uninspected ship.
// A polynomial on each pair of histories tracks the distribution of the gap.
function distribution(q){
 const choices=new Map();
 function outcomes(x,y){
   const k=x+','+y;
   if(choices.has(k))return choices.get(k);
   const counts=[0,0,0,0];
   for(let slip=0;slip<100;slip++)counts[2*(slip>=x)+(slip>=y)]++;
   const a=q.alarm*(q.review?.1:1)/100,b=q.other?.75*(q.review?.9:1):a;
   const list=[];
   for(const [index,count] of counts.entries()){
     for(const A of [false,true])for(const B of [false,true]){
       const w=count/100*(A?a:1-a)*(B?b:1-b);
       if(w)list.push({i:index>>1,j:index%2,pen:[A,B],w});
     }
   }
   choices.set(k,list);
   return list;
 }
 let states=[{history:[0,null,null,null],weights:range(25).map(i=>+(i===12))}];
 for(let day=1;day<=12;day++){
   const next=new Map();
   for(const {history,weights} of states){
     const flags=history.map(x=>status(q,x,day));
     const branches=outcomes(threshold(q,flags.slice(0,2)),threshold(q,flags.slice(2)));
     for(const {i,j,pen,w} of branches){
       const h=history.slice();
       for(const idx of [i,2+j]){
         if(pen[idx%2])h[idx]=day;
         else if(q.mode===2)h[idx]=null;
       }
       // Histories with identical future targeting may share a coefficient vector.
       const key=h.map(d=>status(q,d,day+1)).join(',');
       if(!next.has(key))next.set(key,{history:h,weights:Array(25).fill(0)});
       const v=next.get(key).weights;
       for(let t=13-day;t<12+day;t++)v[t+j-i]+=w*weights[t];
     }
   }
   states=next.values();
 }
 const hist=Array(25).fill(0);
 for(const {weights} of states)weights.forEach((w,k)=>hist[k]+=w);
 return hist;
}
function auditMean(q){
 const e=expected(q),a=marginal(q,true),b=marginal(q,false);
 for(const [k,r] of [['marked',a],['clean',b]]){
   for(const name of Object.keys(r.totals))near(e[k][name],r.totals[name]);
 }
 let cumulative=0;
 assert.equal(e.curve.length,12);
 e.curve.forEach(({day,aRate,bRate,gap},j)=>{
   assert.equal(day,j+1);
   near(aRate,a.curve[j]);near(bRate,b.curve[j]);
   cumulative+=a.curve[j]-b.curve[j];near(gap,cumulative);
 });
 const hist=distribution(q);
 hist.forEach((w,j)=>near(w,e.dist.find(x=>x.gap===j-12)?.w??0));
 near(e.dist.reduce((s,x)=>s+x.w,0),1);
 near(e.gap,cumulative);
 near(e.gap,e.dist.reduce((s,x)=>s+x.w*x.gap,0));
 near(e.more,hist.slice(13).reduce((s,w)=>s+w,0));
 if(q.focus===50||q.fix===1){near(e.gap,0);near(e.more,0)}
 if(!q.other)near(e.clean.checks,6);
}
let replays=0,probabilities=0;
for(const f of range(11))for(const mode of range(3))for(const review of [false,true])
for(const fix of range(13))for(const other of [false,true])for(const alarm of range(9)){
 const q=policy(50+5*f,mode,review,fix,other,alarm*5);
 assert.ok(validPolicy(q));
 const r=replay(q,example);
 for(const side of pairs)assert.deepEqual(r[side],byDate(q,example,side==='marked'));
 replays++;
 if([50,70,90,100].includes(q.focus)&&[0,20,40].includes(q.alarm)&&[0,1,3,4,12].includes(fix)){
   auditMean(q);probabilities++;
 }
}
assert.equal(replays,15444);assert.equal(probabilities,720);
assert.ok(!validBook(example.slice(1))&&!validBook(example.map(row=>[100,...row.slice(1)])));
assert.throws(()=>expected(policy(51)));assert.throws(()=>replay(policy(),[]));
const base=policy(),correct=fix=>({...base,fix});
const edit=example.map(row=>row.slice());edit[2][1]=20;
assert.equal(replay(correct(3),example).marked.totals.checks,5);
assert.equal(replay(correct(4),example).marked.totals.checks,11);
assert.equal(replay(correct(4),edit).marked.totals.checks,6);
for(const review of [false,true]){
 const e=expected({...base,review});
 e.curve.forEach((x,i)=>near(x.aRate,.5+.4*(review?.998:.98)**i));
}
const deadlines=range(13).map(fix=>{
 const q=correct(fix),e=expected(q),r=replay(q,example);
 return {fix,checks:r.marked.totals.checks,gap:e.gap,more:e.more};
});
assert.equal(deadlines.filter(d=>d.gap<=2).at(-1).fix,3);
const solutions=[correct(3),policy(90,2,true),policy(90,2,false,0,true)];
solutions.forEach((q,i)=>assert.ok(meets(i,q,expected(q))));
const scenarios=[base,policy(50),policy(90,1),policy(90,2),policy(90,0,true),
 correct(1),correct(3),correct(4),solutions[1],policy(90,0,false,0,true),solutions[2],policy(100)].map(q=>{
 const r=replay(q,example);
 return {policy:q,example:{marked:r.marked.totals,clean:r.clean.totals},...expected(q)};
});
console.log(JSON.stringify({replays,probabilities,example,deadlines,solutions,scenarios},
 (k,v)=>typeof v==='number'?+v.toFixed(12):v,2));
