// Two lock convoys. All vessels on a route wait for the tail of their convoy.
// A vacant route displays the time a single vessel would face and costs nothing.
const fleet=12,tides=6,ships=Array.from({length:fleet},(_,i)=>i),counts=[...ships,fleet];
const rates=[0,25,50,75,100],modes=['暂不发布','公开预报','定向分流'];
const rules=['暂不发布','公开预报','按期望分流','统一调度'];
const valid=(x,l,h)=>Number.isInteger(x)&&x>=l&&x<=h;
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const count=(xs,test)=>xs.filter(test).length;
function schedule(seed,rate){
 if(!valid(seed,1,9999)||!rates.includes(rate))throw Error('航表参数有误');
 let x=Math.imul(seed,2654435761)>>>0;
 function draw(n){
   x^=x<<13;x^=x>>>17;x^=x<<5;
   return Math.floor((x>>>0)*n/4294967296);
 }
 return Array.from({length:tides},()=>{
   const east=3+draw(7),base=[10+draw(9),10+draw(9)],gap=[1+draw(3),1+draw(3)];
   const order=ships.slice();
   for(let i=fleet-1;i>0;i--){
     const j=draw(i+1);
     [order[i],order[j]]=[order[j],order[i]];
   }
   const plan=ships.map(i=>Number(order.indexOf(i)<east));
   const accepts=ships.map(()=>draw(4)<rate/25);
   return {spec:{base,gap,east,rate,plan},accepts};
 });
}
function passage(spec,east){
 if(!valid(east,0,fleet))throw Error('船数有误');
 const n=[fleet-east,east],times=n.map((v,j)=>spec.base[j]+spec.gap[j]*Math.max(0,v-1));
 const total=sum(n.map((v,j)=>v*times[j]));
 return {east,n,times,total,fast:times[0]===times[1]?null:Number(times[1]<times[0])};
}
function broadcast(spec){
 const {fast}=passage(spec,spec.east);
 return fast===null?spec.east:fast*fleet;
}
function targetFor(spec,mode,target){
 if(!valid(mode,0,2))throw Error('发布方式有误');
 if(mode===0)return spec.east;
 if(mode===1)return broadcast(spec);
 if(!valid(target,0,fleet))throw Error('分流目标有误');
 return target;
}
function change(spec,east){
 const before=passage(spec,spec.east),after=passage(spec,east);
 const shift=east-spec.east,moved=Math.abs(shift),to=Number(shift>0);
 const gain=before.total-after.total;
 const personal=moved?before.times[1-to]-after.times[to]:0;
 const reverse=before.fast!==null&&after.fast!==null&&before.fast!==after.fast;
 return {before,after,moved,gain,personal,reverse};
}
function invites(spec,target){
 if(!valid(target,0,fleet))throw Error('分流目标有误');
 const delta=target-spec.east;
 return ships.filter(i=>spec.plan[i]!==Number(delta>0)).slice(0,Math.abs(delta));
}
// A common denominator of 4^12 makes the expected value comparisons exact.
const weight=4**fleet;
function distribution(n,rate){
 if(!valid(n,0,fleet)||!rates.includes(rate))throw Error('采纳概率有误');
 const p=rate/25;
 let row=[4**(fleet-n)];
 for(let step=0;step<n;step++){
   const next=Array(row.length+1).fill(0);
   row.forEach((v,k)=>{next[k]+=v*(4-p);next[k+1]+=v*p});
   row=next;
 }
 return row;
}
// Purely ex ante. Do not pass hidden responses to these functions.
function forecast(spec,target){
 const delta=target-spec.east,asked=invites(spec,target).length;
 const rows=distribution(asked,spec.rate).map((w,k)=>{
   const east=spec.east+Math.sign(delta)*k;
   const {after,gain,reverse,personal}=change(spec,east);
   return {w,k,east,times:after.times,gain,reverse,personal};
 });
 const expected=f=>sum(rows.map(r=>r.w*f(r)))/weight;
 return {target,asked,rows,gain:expected(r=>r.gain),moved:expected(r=>r.k),
   risk:expected(r=>Number(r.gain<0)),reverse:expected(r=>Number(r.reverse))};
}
function prefer(a,b){
 return a.gain!==b.gain?a.gain>b.gain:a.asked!==b.asked?a.asked<b.asked:a.target<b.target;
}
function best(spec){
 return counts.map(t=>forecast(spec,t)).reduce((a,b)=>prefer(a,b)?a:b);
}
function optimum(spec){
 return counts.map(t=>({target:t,asked:Math.abs(t-spec.east),gain:change(spec,t).gain}))
   .reduce((a,b)=>prefer(a,b)?a:b);
}
function settle(day,mode,target,compulsory=false){
 const {spec,accepts}=day;
 const goal=targetFor(spec,mode,target);
 const invited=invites(spec,goal);
 const actual=spec.plan.map((v,i)=>invited.includes(i)&&(compulsory||accepts[i])?1-v:v);
 const r=change(spec,sum(actual));
 const saved=actual.map((v,i)=>r.before.times[spec.plan[i]]-r.after.times[v]);
 return {...r,mode,target:goal,compulsory,invited,actual,saved};
}
function automatic(day,rule){
 if(!valid(rule,0,3))throw Error('对照规则有误');
 if(rule<2)return settle(day,rule);
 const target=(rule===2?best(day.spec):optimum(day.spec)).target;
 return settle(day,2,target,rule===3);
}
function totals(log){
 return {gain:sum(log.map(r=>r.gain)),moved:sum(log.map(r=>r.moved)),
   reverse:count(log,r=>r.reverse),worse:count(log,r=>r.gain<0),better:count(log,r=>r.gain>0),
   cost:sum(log.map(r=>r.after.total)),hurt:sum(log.map(r=>count(r.saved,x=>x<0)))};
}
// Reissue the forecast before departure. The same people listen at every step.
// Hold a tie. A repeated complete allocation terminates the deterministic process.
function repeat(day){
 let plan=day.spec.plan.slice();
 const seen=new Map(),steps=[];
 while(!seen.has(plan.join(''))){
   seen.set(plan.join(''),steps.length);
   const view=passage(day.spec,sum(plan));
   steps.push({...view,plan});
   plan=plan.map((v,i)=>day.accepts[i]&&view.fast!==null?view.fast:v);
 }
 const start=seen.get(plan.join(''));
 return {steps,start,period:steps.length-start};
}
