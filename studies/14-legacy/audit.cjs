// Recompute evidence and food ledgers outside the game, without a DOM.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {experiment,compareAll,plans,ports,catchOn,tideOn,changed}=new Function(
 fs.readFileSync(path.join(__dirname,'legacy.js'),'utf8')+
 ';return {experiment,compareAll,plans,ports,catchOn,tideOn,changed}')();
const sum=xs=>xs.reduce((a,b)=>a+b,0),ids=[0,1,2];
const highest=xs=>xs.indexOf(Math.max(...xs));
const near=(a,b)=>assert(Math.abs(a-b)<1e-9);
const fresh=()=>ids.map(()=>({mean:5.5,weight:1}));
const select=page=>highest(page.map(v=>v.mean+2.8/Math.sqrt(v.weight)));
function update(v,qty){
 v.mean+=(qty-v.mean)/(1+v.weight);v.weight++;
}
let days=0,masters=0,reported=0,accurate=0,changedPages=0;
function checkIsland(seed,turn,a){
 const i=a.i,last=ports[i].last;
 const record=a.notes.flatMap(n=>n.notes).map(x=>x.day).sort((x,y)=>x-y);
 assert.deepEqual(record,Array.from({length:last},(_,d)=>d+1));
 for(const n of a.notes){
   const page=fresh();
   assert.equal(n.notes.length,last/3);
   for(const e of n.notes){
     masters++;
     assert.equal(n.t,tideOn(seed,e.day));
     assert.equal(e.k,select(page));
     assert.equal(e.qty,catchOn(seed,i,e.day,n.t,e.k,turn));
     update(page[e.k],e.qty);
   }
   for(const k of ids){
     assert.equal(n.values[k].count,page[k].weight-1);
     assert.equal(n.values[k].weight,page[k].weight);
     const total=sum(n.notes.filter(x=>x.k===k).map(x=>x.qty));
     near(n.values[k].mean,(5.5+total)/page[k].weight);
   }
   assert.equal(n.favorite,highest(page.map(v=>v.weight>1?v.mean:-Infinity)));
   if(turn){
     const shifted=changed(seed,i,n.t);
     changedPages+=Number(shifted);
     if(n.signal){reported++;accurate+=Number(shifted===(n.signal===2))}
   }else assert.equal(n.signal,1);
 }
 for(const [j,run] of [...a.options,...a.controls].entries()){
   const expected=ids.map(t=>j<6?plans[j].indexOf(t):j-6);
   assert.deepEqual(run.policy,expected);
   const pages=a.notes.map((n,t)=>expected[t]===2?fresh():
     n.values.map(v=>({mean:v.mean,weight:Math.min(3,v.count+1)})));
   let stock=0;
   assert.equal(run.events.length,36);
   run.events.forEach((e,idx)=>{
     days++;
     const d=last+1+idx,t=tideOn(seed,d),kind=expected[t],page=pages[t];
     const k=kind===0?a.notes[t].favorite:select(page);
     assert.equal(e.day,d);assert.equal(e.t,t);assert.equal(e.kind,kind);
     assert.equal(e.k,k);near(e.prior,page[k].mean);assert.equal(e.weight,page[k].weight);
     const qty=catchOn(seed,i,d,t,k,turn);
     assert.equal(e.qty,qty);assert.equal(e.start,stock);
     assert.equal(e.lost,Math.max(0,6-stock-qty));assert.equal(e.served,6-e.lost);
     assert.equal(e.discard,Math.max(0,stock+qty-9));
     stock=Math.max(0,Math.min(3,stock+qty-6));assert.equal(e.stock,stock);
     if(kind!==0)update(page[k],qty);
     near(page[k].mean,e.after);
   });
   assert.equal(run.harvest,sum(run.events.map(e=>e.qty)));
   assert.equal(run.lost,sum(run.events.map(e=>e.lost)));
   for(const t of ids){
     const events=run.events.filter(e=>e.t===t),r=run.results[t];
     assert.equal(events.length,12);
     assert.equal(r.changed,turn&&changed(seed,i,t));
     assert.equal(r.lost,sum(events.map(e=>e.lost)));
     assert.equal(r.final,r.kind?highest(pages[t].map(e=>e.mean)):a.notes[t].favorite);
     assert.equal(r.firstOther,events.find(e=>e.k!==a.notes[t].favorite)?.day??null);
   }
 }
}
// Select a tablet by visible clues alone. Prefer still water, then fog.
// In the remaining pair, assign either paper or a blank to the riskier tide.
function bySignal(a,blank){
 const risk=[1,0,2],scores=a.notes.map(n=>risk[n.signal]);
 const eligible=a.options.filter((o,j)=>{
   const p=plans[j];
   return scores[p[0]]===Math.min(...scores)&&scores[p[blank?2:1]]===Math.max(...scores);
 });
 // All assignments consistent with a tied signal receive equal weight.
 return sum(eligible.map(o=>o.lost))*(6/eligible.length);
}
function sample(world){
 const stats=compareAll(world,[2,4,5,3]);
 let lower=0,tied=0,total=0,lo=Infinity,hi=-Infinity;
 const rows=world.map(a=>a.options.map(o=>o.lost));
 for(const a of rows[0])for(const b of rows[1])for(const c of rows[2])for(const d of rows[3]){
   const n=a+b+c+d;
   lower+=Number(n<stats.lost);tied+=Number(n===stats.lost);
   total+=n;lo=Math.min(lo,n);hi=Math.max(hi,n);
 }
 assert.equal(stats.all,1296);assert.equal(stats.rank,lower+1);assert.equal(stats.tied,tied);
 assert.equal(stats.best,lo);assert.equal(stats.worst,hi);near(stats.mean,total/1296);
 const [wood,paper,blank]=stats.controls;
 return {wood,paper,blank,uniform:stats.mean,signalPaper:sum(world.map(a=>bySignal(a,false)))/6,
   signalBlank:sum(world.map(a=>bySignal(a,true)))/6,oracle:lo,worst:hi};
}
function compare(samples,x,y){
 return {less:samples.filter(s=>s[x]<s[y]).length,equal:samples.filter(s=>s[x]===s[y]).length,
   more:samples.filter(s=>s[x]>s[y]).length};
}
function aggregate(samples){
 const means=Object.fromEntries(Object.keys(samples[0]).map(k=>
   [k,Number((sum(samples.map(s=>s[k]))/samples.length).toFixed(3))]));
 return {means,woodVsPaper:compare(samples,'wood','paper'),paperVsBlank:compare(samples,'paper','blank'),
   signalPaperVsUniform:compare(samples,'signalPaper','uniform'),signalBlankVsUniform:compare(samples,'signalBlank','uniform'),
   signalPaperVsSignalBlank:compare(samples,'signalPaper','signalBlank')};
}
const stable=[],shifted=[];
for(let seed=701;seed<=828;seed++){
 const calm=experiment(seed,false),turn=experiment(seed,true);
 for(const a of calm){
   const b=turn[a.i];
   checkIsland(seed,false,a);checkIsland(seed,true,b);
   a.notes.forEach((n,t)=>assert.deepEqual(n.notes.filter(e=>e.day<43),b.notes[t].notes.filter(e=>e.day<43)));
   [...a.options,...a.controls].forEach((v,j)=>{
     const u=[...b.options,...b.controls][j];
     assert.deepEqual(v.events.filter(e=>e.day<43),u.events.filter(e=>e.day<43));
   });
 }
 stable.push(sample(calm));shifted.push(sample(turn));
}
const example=experiment(52),best=example.map(a=>a.best);
assert.deepEqual(best,[3,4,0,2]);
assert.equal(compareAll(example,best).lost,13);
assert.equal(compareAll(example,[0,1,2]),null);
assert.equal(compareAll(example,[0,1,2,6]),null);
for(const value of [0,10000,1.5,'52'])assert.equal(experiment(value),null);
console.log(JSON.stringify({
 seeds:[701,828],calendars:stable.length,masters,days,changedPages,reported,accurate,
 ranked:stable.length*2*1296,stable:aggregate(stable),shifted:aggregate(shifted),
 example52:{best,shifted:compareAll(example,best),stableSameChoices:compareAll(experiment(52,false),best),
   losses:example.map(a=>a.options.map(o=>o.lost))}
},null,2));
