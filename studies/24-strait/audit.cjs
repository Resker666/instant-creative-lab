// Independent checks of public information, interventions, benchmarks and order effects.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chart,play,control,census,policies,reorders,eastChance}=
 new Function(fs.readFileSync(__dirname+'/signals.js','utf8')+
 ';return {chart,play,control,census,policies,reorders,eastChance}')();
const seats=Array.from({length:9},(_,i)=>i);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const count=(xs,x)=>xs.filter(v=>v===x).length;
const inputs=Array.from({length:512},(_,i)=>i.toString(2).padStart(9,'0').split('').map(x=>x==='1'?1:-1));

function reference(truth,xs,policy){
 let flags=2,known=[],actions=[],ignored=0;
 for(const x of xs){
   const west=count(known,-1),east=count(known,1);
   const follow=Math.abs(west-east)>1;
   const blind=policy===3||policy===1&&follow&&flags>0;
   if(blind&&policy===1)flags--;
   let action=x;
   if(policy===4)action=count(xs,1)>=5?1:-1;
   else if(!blind&&follow){action=west>east?-1:1;ignored++}
   if(!follow||blind||policy===2||policy===4)known.push(x);
   actions.push(action);
 }
 return {actions,correct:count(actions,truth),known:known.length,ignored:policy===4?null:ignored,
   conflict:actions.filter((a,i)=>a!==xs[i]).length};
}

// Branch only on publicly allowed flag choices. Store all worlds that produce the
// same visible history together, including worlds where the hidden reports disagree.
const histories=new Map();
let complete=0,prefixes=0;
function branch(xs,plan=[],key=''){
 const k=plan.length,s=play(xs.slice(0,k),plan);
 if(k===9){complete++;return}
 const allow=Math.abs(s.d)>1&&sum(plan)<2;
 for(const flag of allow?[0,1]:[0]){
   const next=plan.concat(flag),result=play(xs,next),r=result.log[k];
   const prefix=key+(flag?'!':'.')+(r.action===1?'E':'W');
   const shadow=xs.map((x,i)=>i>k||i===k&&r.fixed?-x:x);
   assert.deepEqual(play(shadow,next),result);
   assert.equal(result.flags,2-sum(next));
   assert.equal(r.before,s.d);
   assert.equal(r.action,flag||Math.abs(s.d)<2?xs[k]:Math.sign(s.d));
   const h=histories.get(prefix)||{d:result.d,log:result.log,weights:Array(10).fill(0)};
   assert.deepEqual(h.log,result.log);
   h.weights[count(xs,1)]++;
   histories.set(prefix,h);
   prefixes++;branch(xs,next,prefix);
 }
}
for(const xs of inputs)branch(xs);

function check(rate){
 const p=rate/10,q=10-p,N=2*10**9;
 const east=Array.from({length:10},(_,i)=>p**i*q**(9-i)),west=east.slice().reverse();
 for(const {d,weights} of histories.values()){
   const a=sum(weights.map((n,i)=>n*east[i])),b=sum(weights.map((n,i)=>n*west[i]));
   assert.ok(Math.abs(a/(a+b)-eastChance(d,rate))<1e-12);
 }
 const result=census(rate);
 assert.equal(result.total,N);
 const rows=policies.map(()=>({correct:0,allWrong:0,allRight:0,majority:0,known:0}));
 let better=0,worse=0,same=0;
 for(const xs of inputs)for(const truth of [-1,1]){
   const hits=count(xs,truth),w=p**hits*q**(9-hits);
   const scores=policies.map((_,i)=>{
     const s=reference(truth,xs,i);
     assert.deepEqual(control(truth,xs,i),s);
     const row=rows[i];
     row.correct+=w*s.correct;row.known+=w*s.known;
     if(s.correct===0)row.allWrong+=w;
     if(s.correct===9)row.allRight+=w;
     if(s.correct>=5)row.majority+=w;
     return s.correct;
   });
   if(scores[0]===scores[1])same+=w;
   else if(scores[1]>scores[0])better+=w;
   else worse+=w;
 }
 assert.deepEqual(result,{rate,total:N,rows,better,worse,same});
 assert.equal(rows[0].allWrong,q*q*2*10**7);
 assert.equal(rows[1].allWrong,q**4*2*10**5);
 assert.equal(rows[3].correct,9*p*2*10**8);
 assert.equal(rows[4].allRight,rows[3].majority);
 return {rate,worlds:1024,weight:N,better:better/N,same:same/N,worse:worse/N,
   outcomes:rows.map(r=>Object.fromEntries(Object.entries(r).map(([key,v])=>[key,v/N])))};
}
const rates=[60,70,80,90].map(check);
for(const truth of [-1,1])for(let n=0;n<=9;n++){
 const xs=seats.map(i=>i<n?1:-1),r=reorders(truth,xs);
 const scores=inputs.filter(a=>count(a,1)===n).map(a=>reference(truth,a,0).correct);
 assert.equal(r.total,scores.length);
 assert.deepEqual(r.hist,r.hist.map((_,i)=>count(scores,i)));
 assert.equal(r.low.correct,Math.min(...scores));assert.equal(r.high.correct,Math.max(...scores));
 for(const v of [r.low,r.high]){
   assert.equal(count(v.reports,1),n);
   assert.equal(reference(truth,v.reports,0).correct,v.correct);
 }
}
const examples=[266,33].map(seed=>{
 const c=chart(seed,70),{truth,reports}=c;
 assert.deepEqual(chart(seed,70),c);
 assert.equal(chart(seed,90).truth,truth);
 return {...c,results:policies.map((_,i)=>control(truth,reports,i)),order:reorders(truth,reports)};
});
assert.deepEqual(examples[0].reports,[-1,-1,1,1,1,1,1,1,1]);
assert.deepEqual(examples[0].results.map(x=>x.correct),[0,7,6,7,9]);
assert.deepEqual(examples[1].results.map(x=>x.correct),[9,4,5,4,0]);
const all=Array(9).fill(1);
assert.throws(()=>chart(0,70));assert.throws(()=>chart(266,50));
assert.throws(()=>play(all,[0,1]));assert.throws(()=>play(all,[0,0,1,1,1]));
assert.throws(()=>play(all,[0,0,2]));assert.throws(()=>play(all,Array(10).fill(0)));
console.log(JSON.stringify({policies,checks:{complete,prefixes,visibleHistories:histories.size,
 posteriorChecks:histories.size*4,policyChecks:1024*5*4},rates,examples},null,2));
