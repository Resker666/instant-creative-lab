// Independent checks for a finite two-lock model. No browser or random sampling.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'traffic.js'),'utf8');
const {passage,forecast,best,optimum,automatic,broadcast,settle,schedule,totals,repeat,rates,counts,ships}=
  new Function(src+'\nreturn {passage,forecast,best,optimum,automatic,broadcast,settle,schedule,totals,repeat,rates,counts,ships}')();
const eq=assert.equal,deep=assert.deepEqual;
function queue(s,e){
 const n=[12-e,e],times=[...s.base];
 let total=0;
 for(const side of [0,1]){
   for(let i=1;i<n[side];i++)times[side]+=s.gap[side];
   for(let i=0;i<n[side];i++)total+=times[side];
 }
 const fast=times[0]<times[1]?0:times[1]<times[0]?1:null;
 return {n,times,total,fast,east:e};
}
// Direct enumeration of the listener subsets, without the game's recurrence.
function subsets(n,p){
 const bins=Array(n+1).fill(0);
 for(let mask=0;mask<2**n;mask++){
   let w=1,k=0;
   for(let j=0;j<n;j++){
     if(mask&(1<<j)){w*=p;k++}else w*=1-p;
   }
   bins[k]+=w;
 }
 eq(bins.reduce((a,b)=>a+b),1);
 return bins;
}
function grid(rate){
 let size=0,pg=0,rev=0,worse=0,better=0,reverseAndBetter=0,bg=0,og=0,preferPublic=0;
 const bins=counts.map(n=>subsets(n,rate/100));
 for(let w=10;w<=18;w++)for(let e=10;e<=18;e++)
 for(let u=1;u<=3;u++)for(let v=1;v<=3;v++)for(let east=3;east<=9;east++){
   const s={rate,base:[w,e],gap:[u,v],east,plan:ships.map(i=>+(i<east))};
   const costs=counts.map(i=>queue(s,i)),a=costs[east];
   const target=a.fast===null?east:a.fast*12;
   eq(broadcast(s),target);
   let high=-Infinity,ask=Infinity,choice,top=-Infinity;
   for(let t=0;t<=12;t++){
     deep(passage(s,t),costs[t]);
     top=Math.max(top,a.total-costs[t].total);
     const n=Math.abs(t-east),f=forecast(s,t);
     eq(f.asked,n);eq(f.rows.length,n+1);eq(f.target,t);
     let gain=0,risk=0,flip=0;
     bins[n].forEach((p,k)=>{
       const b=costs[t<east?east-k:east+k],r=f.rows[k];
       const g=a.total-b.total,reverse=a.fast+b.fast===1&&a.fast!==null&&b.fast!==null;
       const person=k?a.times[+(t<east)]-b.times[+(t>east)]:0;
       eq(r.w/4**12,p);eq(r.k,k);eq(r.east,b.east);eq(r.gain,g);
       eq(r.reverse,reverse);eq(r.personal,person);deep(r.times,b.times);
       gain+=g*p;risk+=p*(g<0);flip+=p*reverse;
       if(t===target&&g>0){better+=p;if(reverse)reverseAndBetter+=p}
     });
     eq(f.gain,gain);eq(f.risk,risk);eq(f.reverse,flip);eq(f.moved,n*rate/100);
     if(gain>high||gain===high&&n<ask){high=gain;ask=n;choice=t}
     if(t===target){pg+=gain;rev+=flip;worse+=risk;if(gain>0)preferPublic++}
   }
   const b=best(s);
   eq(b.target,choice);eq(b.gain,high);
   eq(optimum(s).gain,top);assert.ok(top>=high&&high>=0);
   bg+=high;og+=top;size++;
 }
 eq(size,5103);
 return {rate,size,publicGain:pg/size,publicReversal:rev/size,publicSlower:worse/size,
   publicFaster:better/size,publicReversalAndFaster:reverseAndBetter/size,
   publicPositiveExpectationCases:preferPublic,guidedGain:bg/size,forcedGain:og/size};
}
function verifyLoop(day){
 const {steps,start,period}=repeat(day);
 assert.ok(period===1||period===2);eq(period,steps.length-start);
 deep(steps[0].plan,day.spec.plan);
 eq(new Set(steps.map(x=>x.plan.join(''))).size,steps.length);
 for(let j=0;j<steps.length;j++){
   const {plan,...other}=steps[j],a=queue(day.spec,plan.filter(Boolean).length);
   deep(other,a);
   deep((steps[j+1]||steps[start]).plan,plan.map((v,i)=>
     day.accepts[i]&&a.times[1-v]<a.times[v]?1-v:v));
 }
 return period;
}
function allListeners(){
 const {spec}=schedule(31,75)[0],periods=[0,0];
 for(let m=0;m<4096;m++){
   const accepts=ships.map(i=>Boolean(m&(1<<i)));
   const day={spec,accepts};
   periods[verifyLoop(day)-1]++;
   for(const t of counts){
     const r=settle(day,2,t);
     let remaining=Math.abs(t-4);
     const invited=[];
     const actual=spec.plan.map((v,i)=>{
       if(remaining&&v===+(t<4)){
         remaining--;invited.push(i);
         if(accepts[i])return 1-v;
       }
       return v;
     });
     const a=queue(spec,actual.filter(Boolean).length);
     deep(r.invited,invited);deep(r.actual,actual);deep(r.after,a);
     deep(r.saved,actual.map((v,i)=>(spec.plan[i]?20:28)-a.times[v]));
     eq(r.gain,r.saved.reduce((a,b)=>a+b,0));
     eq(r.moved,actual.filter((v,i)=>v!==spec.plan[i]).length);
   }
 }
 return {stable:periods[0],periodTwo:periods[1]};
}
function example(seed){
 const deck=schedule(seed,75),d=deck[0],c=repeat(d);
 const controls=[0,1,2,3].map(j=>totals(deck.map(x=>automatic(x,j))));
 const publicFirst=automatic(d,1),guidedFirst=automatic(d,2);
 return {seed,controls,publicFirst,guidedFirst,sequence:c.steps.map(s=>s.east),cycleStart:c.start,period:c.period};
}
const examples=[31,259].map(example);
deep(examples[0].controls.map(c=>c.gain),[0,-163,98,104]);
deep(examples[1].controls.map(c=>c.gain),[0,19,218,228]);
deep(examples.map(r=>r.sequence),[[4,10,1],[4,9]]);
eq(examples[0].publicFirst.gain,-48);eq(examples[1].publicFirst.gain,110);
for(const seed of [1,31,259,1111,9999])for(const rate of rates){
 const base=schedule(seed,0),days=schedule(seed,rate);
 deep(days,schedule(seed,rate));
 days.forEach((d,i)=>{
   deep(d.spec,{...base[i].spec,rate});
   eq(d.spec.plan.filter(Boolean).length,d.spec.east);
   verifyLoop(d);
   if(rate===0||rate===100)assert.ok(d.accepts.every(x=>x===(rate===100)));
   for(let rule=0;rule<4;rule++){
     const r=automatic(d,rule);
     eq(r.gain,r.saved.reduce((x,y)=>x+y,0));
     if(!rule||rate===0&&rule!==3)eq(r.gain,0);
     if(rule===3)eq(r.gain,optimum(d.spec).gain);
   }
 });
}
for(const fn of [()=>schedule(0,75),()=>schedule(1,90),()=>passage({},-1),
 ()=>forecast(schedule(1,25)[0].spec,13),()=>automatic({},4)])assert.throws(fn);
const gridResults=rates.map(grid);
const report={conditionsPerRate:5103,targetsChecked:5103*5*13,gridResults,
   firstTideListenerSets:allListeners(),examples};
console.log(JSON.stringify(report,null,2));
