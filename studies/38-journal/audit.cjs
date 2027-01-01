'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {priors,families,example,rare,play,auto,solved,randomBook}=new Function(
 fs.readFileSync(__dirname+'/journal.js','utf8')+
 '\nreturn {priors,families,example,rare,play,auto,solved,randomBook}')();
const census=require('./population.json');
const list=n=>Array.from({length:n},(_,i)=>i),all=list(11),days=list(12);
const sum=a=>a.reduce((s,x)=>s+x,0);
const near=(a,b)=>assert(Math.abs(a-b)<2e-10,`${a} vs ${b}`);
const win=(a,b)=>Math.abs(a-b)<1e-12*(a+b)?.5:+(a>b);
const side=p=>+(p<.5-1e-12);
// Convolve individual observations. Fog and glint are marginalized
// either before or after combining observations, depending on the family.
function dist(p,n=10){
 let a=[1];
 for(let j=0;j<n;j++){
   const b=Array(j+2).fill(0);
   a.forEach((v,i)=>{b[i]+=v*(1-p);b[i+1]+=v*p});
   a=b;
 }
 return a;
}
function reference(shared,p,f,g){
 const states=[[1-f,p],[f/2,g],[f/2,1-g]];
 if(!shared)return dist(sum(states.map(([x,v])=>x*v)));
 const a=all.map(()=>0);
 for(const [x,v] of states)dist(v).forEach((q,j)=>a[j]+=x*q);
 return a;
}
const trueLaw=[0,1].map(z=>reference(z,.8,.4,.95));
const models=[[],[]];
for(const z of [0,1])for(const p of [.7,.8,.9])for(const f of [.2,.4,.6]){
 for(const g of z?[.85,.95,1]:[.95])models[z].push(reference(z,p,f,g));
}
assert.deepEqual(priors,[0,.01,.1,1,5,10,25,50,75,90,95,99,100]);
models.forEach((ms,z)=>ms.forEach((m,i)=>{
 near(sum(m),1);
 all.forEach(j=>near(m[j],families[z][i].prob[j]));
}));
// Full likelihood from the original reports on each prefix, no calls
// to the game's filtering or forecast functions.
function joint(history){
 return models.map(ms=>{
   const weights=ms.map(m=>history.reduce((v,j)=>v*m[j],1)/ms.length);
   const total=sum(weights);
   const count=all.map(j=>sum(ms.map((m,i)=>m[j]*weights[i])));
   return {total,count,weights:weights.map(v=>v/total)};
 });
}
function observe(pair,prior,k,ear,h){
 const fractions=pair.map(({count},z)=>{
   const mass=z?prior:100-prior;
   return [count[k]*(ear?1-h:h)*mass,count[10-k]*(ear?h:1-h)*mass];
 });
 const total=sum(fractions.flat());
 return [(fractions[0][0]+fractions[1][0])/total,sum(fractions[1])/total];
}
const blank=joint([]);
let seed=8901,checked=0;
const rnd=()=>((seed=seed*48271%2147483647)/2147483647);
const books=[example,rare,...list(24).map(i=>randomBook(i%2,rnd))];
for(const b of books)for(const prior of priors)for(const u of [1,10]){
 const orders=days.map(i=>i%2),result=play(prior,b,orders,u);
 let hits=0,history=[],pair=blank,own=0,scores=[0,0,0,0];
 days.forEach(t=>{
   const a=result.log[t],[y,ear,...v]=b[t],k=10-sum(v),h=(2*u+hits)/(3*u+t);
   const [p,mid]=observe(pair,prior,k,ear,h);
   const frozen=observe(blank,prior,k,ear,2/3)[0],single=observe(pair,0,k,ear,h)[0];
   const selected=[+(k<5),side(frozen),side(single),side(p)];
   near(a.before,prior*pair[1].total/((100-prior)*pair[0].total+prior*pair[1].total));
   near(a.h,h);near(a.mid,mid);
   assert.deepEqual(a.rows.map(r=>r.side),selected);
   [frozen,single,p].forEach((w,i)=>near(w,a.rows[i+1].p));
   own+=+(y===orders[t]);assert.equal(a.own,own);
   selected.forEach((x,i)=>scores[i]+=+(x===y));
   assert.deepEqual(a.scores,scores);
   const correct=v.filter(x=>x===y).length;
   history.push(correct);hits+=+(ear===y);
   const next=joint(history);
   for(const z of [0,1])near(a.prob[z],next[z].total/pair[z].total);
   pair=next;
   near(a.after,prior*pair[1].total/((100-prior)*pair[0].total+prior*pair[1].total));
   near(a.nextH,(2*u+hits)/(3*u+t+1));
   checked++;
 });
 for(const z of [0,1])pair[z].weights.forEach((w,i)=>near(w,result.state.r[z].weights[i]));
 assert.equal(result.next,null);
}
for(const t of days){
 const altered=example.map((a,i)=>a.map((v,j)=>(i>t||(i===t&&!j))?1-v:v));
 const orders=days.slice(0,t).fill(1);
 assert.deepEqual(play(1,example,orders),play(1,altered,orders));
 assert.equal(Object.hasOwn(play(1,example,orders).next,'y'),false);
}
assert.deepEqual(play(1,example,[0]),play(1,rare,[0]));
assert.equal(play(1,example,[0]).next.rows[3].side,1);
assert.equal(play(0,example,[0]).next.rows[3].side,0);
assert.equal(play(.01,example,[0]).next.rows[3].side,1);
assert.equal(play(1,rare,[0,1]).own,0);
assert.equal(play(1,example,[0,1]).own,1);
for(const p of priors)assert.equal(solved(0,example,p,1,play(p,example,[])),p===.1);
for(const t of list(13))assert.equal(solved(1,rare,1,1,play(1,rare,days.slice(0,t).fill(0))),t===8);
const rescue=auto(1,example,3,10);
assert.equal(rescue[5],1);rescue[5]=0;
assert(solved(2,example,1,10,play(1,example,rescue,10)));
for(const args of [[2,example,[]],[1,rare,[],2],[1,[],[]],[1,rare,[2]],[1,example,Array(13).fill(0)]]){
 assert.throws(()=>play(...args));
}
const tieBook=example.map(()=>[1,0,...all.slice(0,10).map(i=>i%2)]);
const tied=play(1,tieBook,[0]).next.rows;
assert.deepEqual(tied.map(r=>r.tie),[true,false,true,true]);
assert(tied.every(r=>r.side===0));

// Independent dynamic program. Hash a histogram as eleven base-16 digits.
// Store the conditional chance a random permutation has never exceeded
// half, excluding tonight. Each possible last count has weight freq/n.
const flat=models.flat(),size=priors.length,code=all.map(j=>16**j);
const rows=list(2).map(()=>priors.map(()=>({
 over:0,first:0,noMiss:0,oneMiss:0
})));
const sounds=days.map(t=>dist(.65,t));
const byModel=Array.from({length:13},()=>new Float64Array(flat.length));
byModel[0].fill(1);
const base=all.map(j=>99*blank[0].count[j]+blank[1].count[j]);
const combined=new Float64Array(11),ind=new Float64Array(11);
let states=0,decisions=0;
const results=days.map(()=>[0,1].map(()=>new Float64Array(8)));
function evaluate(t,m0,m1){
 combined.fill(0);ind.fill(0);
 for(let i=0;i<flat.length;i++){
   const p=byModel[t][i]/(i<9?9:27);
   for(let j=0;j<11;j++){
     if(i<9)ind[j]+=p*flat[i][j];
     else combined[j]+=p*flat[i][j];
   }
 }
 for(let j=0;j<11;j++)combined[j]+=99*ind[j];
 for(let j=0;j<11;j++){
   const k=10-j;
   for(let hit=0;hit<=1;hit++){
     const att=hit?.65:.35;
     const fixed=win(base[j]*(hit?2:1),base[k]*(hit?1:2));
     let full=0,partial=0,steady=0,yes=0,no=0;
     for(let successes=0;successes<=t;successes++){
       const a=2+successes,b=1+t-successes;
       const x=hit?a:b,y=hit?b:a;
       const p=sounds[t][successes],right=win(combined[j]*x,combined[k]*y);
       partial+=p*win(ind[j]*x,ind[k]*y);
       full+=p*right;
       steady+=p*win(combined[j]*(x+(hit?18:9)),combined[k]*(y+(hit?9:18)));
       yes+=p*Math.max(right-fixed,0);
       no+=p*Math.max(fixed-right,0);
       decisions++;
     }
     for(let z=0;z<=1;z++){
       const d=trueLaw[z],w=(z?m1:m0)*att*d[j],r=results[t][z];
       r[0]+=w*win(j,k);r[1]+=w*fixed;r[2]+=w*partial;r[3]+=w*full;
       r[4]+=w*win(d[j]*att,d[k]*(1-att));r[5]+=w*steady;
       r[6]+=w*yes;r[7]+=w*no;
     }
   }
 }
}
evaluate(0,1,1);
const fac=[1];
for(let t=1;t<=12;t++)fac.push(t*fac[t-1]);
let previous=new Map([[0,0]]),survival=new Float64Array(size).fill(1);
const counts=new Uint8Array(11),incoming=new Float64Array(size);
for(let n=1;n<=12;n++){
 const bound=Array.from({length:10},(_,i)=>(n+i+1)/(i+1)).reduce((x,y)=>x*y,1);
 const current=new Map(),next=new Float64Array(Math.round(bound)*size);
 for(const rs of rows)for(const r of rs)r.over=r.first=0;
 function walk(j,t,encoded,ways,w0,w1){
   if(j<11){
     for(let amount=j===10?n-t:0;amount<=n-t;amount++){
       counts[j]=amount;
       for(let a=1;a<=amount;a++){
         const depth=t+a;
         for(let i=0;i<36;i++)byModel[depth][i]=byModel[depth-1][i]*flat[i][j];
       }
       walk(j+1,t+amount,encoded+code[j]*amount,ways/fac[amount],
         w0*trueLaw[0][j]**amount,w1*trueLaw[1][j]**amount);
     }
     return;
   }
   states++;
   if(n<12)evaluate(n,w0*ways,w1*ways);
   let left=0,right=0;
   for(let i=0;i<36;i++)if(i<9)left+=byModel[n][i]/9;else right+=byModel[n][i]/27;
   const off=current.size*size;
   current.set(encoded,off);
   incoming.fill(0);
   let misses=0;
   for(let v=0;v<11;v++){
     const times=counts[v];if(!times)continue;
     if(v<5)misses+=times;
     const parent=previous.get(encoded-code[v]);
     for(let i=0;i<size;i++)incoming[i]+=survival[parent+i]*times/n;
   }
   const ties=counts[5],zero=misses?0:.5**ties,one=misses>1?0:(misses?1:ties)*.5**ties;
   for(let i=0;i<size;i++){
     if(priors[i]*right/((100-priors[i])*left+priors[i]*right)<=.5){
       next[off+i]=incoming[i];continue;
     }
     for(let z=0;z<2;z++){
       const r=rows[z][i],p=(z?w1:w0)*ways;
       r.over+=p;r.first+=p*incoming[i];
       r.noMiss+=p*incoming[i]*zero;r.oneMiss+=p*incoming[i]*one;
     }
   }
 }
 walk(0,0,0,fac[n],1,1);
 assert.equal(current.size,Math.round(bound));
 previous=current;survival=next;
 for(const z of [0,1]){
   const b=census.population[z];
   rows[z].forEach((r,i)=>{
     near(r.first,b.priors[i].first[n-1]);near(r.over,b.priors[i].over[n-1]);
     if(n===12){
       near(r.noMiss,b.priors[i].noMiss);near(r.oneMiss,b.priors[i].oneMiss);
     }
   });
   const r=results[n-1][z];
   b.scores.forEach((series,i)=>{near(series[n-1],r[i]);near(sum(series),b.totals[i])});
   near(r[6],b.gain[n-1]);near(r[6]+r[7],b.change[n-1]);

 }
}
assert.equal(census.states,states);
const samples=[example,rare].map(b=>{
 const game=play(1,b,auto(1,b,3));
 return {fast:game.scores,slow:play(1,b,auto(1,b,3,10),10).scores,
   confidence:game.log.map(a=>a.after),west:game.log.map(a=>a.rows[3].p)};
});
const stats=census.population.map(b=>({
 over:b.priors[3].over.at(-1),ever:sum(b.priors[3].first),change:sum(b.change),
 right:sum(b.gain),wrong:sum(b.change)-sum(b.gain),totals:b.totals
}));
console.log(JSON.stringify({books:books.length,checked,states,decisions,samples,stats},
 (k,v)=>typeof v==='number'?+v.toFixed(12):v,2));
