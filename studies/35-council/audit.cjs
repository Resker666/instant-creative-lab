'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {example,alternate,expected,play,ordersFor,cfg,meets,presets,paired}=new Function(
 fs.readFileSync(__dirname+'/../34-memory/memory.js','utf8').split('function inspect(')[0]+
 '\n'+fs.readFileSync(__dirname+'/council.js','utf8')+
 '\nreturn {example,alternate,expected,play,ordersFor,cfg,meets,presets,paired}')();
// Independent prefix counts and complete-path probabilities from study 34.
const range=n=>Array.from({length:n},(_,i)=>i),days=range(16),worlds=range(4);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,`${x} vs ${y}`);
const old=[0,0,1,0,0,1,0,0],defaults=[0,5,75,3];
const probability=(z,t)=>z===2?.8:z===3&&t>=12?.8:z===1?Math.min(.8,Math.max(.2,1.25-.1*t)):t<8?.8:.2;
const N=65536;
const weights=worlds.map(z=>{
 const xs=new Float64Array(N);
 let sum=0;
 for(let path=0;path<N;path++){
   let w=1;
   for(const t of days){
     const l=probability(z,t);
     w*=path>>t&1?1-l:l;
   }
   xs[path]=w;sum+=w;
 }
 near(sum,1);return xs;
});
// Recount votes directly from each observed prefix. The detector checks
// whether the last k outcomes were identical AND missed, with no carry
// across a reset. Prefix tables are indexed by low-order bits of a path.
function predictions(m,k){
 const levels=[],powers=range(24).map(i=>m===2?Math.pow(k/100,i):1);
 for(let t=0;t<=16;t++){
   const level={pick:new Uint8Array(1<<t),start:new Uint8Array(1<<t),alarm:new Uint8Array(1<<t)};
   for(let p=0;p<1<<t;p++){
     let start=m===1?Math.max(0,8+t-k):0;
     if(m===3&&t){
       start=levels[t-1].start[p%2**(t-1)];
       let fire=t>=k&&8+t-k>=start;
       const last=p>>(t-1)&1;
       for(let j=t-1;fire&&j>=t-k;j--){
         if((p>>j&1)!==last||levels[j].pick[p%2**j]===last)fire=false;
       }
       if(fire){start=8+t-k;level.alarm[p]=1}
     }
     level.start[p]=start;
     let votes=0;
     for(let i=start;i<t+8;i++){
       const y=i<8?old[i]:p>>(i-8)&1;
       votes+=(y?1:-1)*powers[t+7-i];
     }
     level.pick[p]=Math.abs(votes)<1e-12?(t?p>>(t-1)&1:0):+(votes>0);
   }
   levels.push(level);
 }
 return levels;
}
const ballots=worlds.map(i=>predictions(i,defaults[i]));
const best=new Uint8Array(N),singles=worlds.map(()=>[0,0,0,0]);
for(let p=0;p<N;p++){
 for(const i of worlds){
   let hits=0;
   for(const t of days)hits+=+(ballots[i][t].pick[p%2**t]===(p>>t&1));
   best[p]=Math.max(best[p],hits);
   for(const z of worlds)singles[z][i]+=weights[z][p]*hits;
 }
}
// Use the first t bits of each path as a key. Sum complete paths into
// prefix probabilities, then advance all committees breadth-first.
const masses=weights.map(w=>days.map(t=>{
 const a=new Float64Array(1<<t);
 for(let p=0;p<N;p++)a[p%a.length]+=w[p];
 return a;
}));
let eliminated,shared;
function reference(keep,share){
 const rows=worlds.map(()=>({dist:range(33).fill(0),curve:days.map(()=>({gain:0,split:0,tie:0,weight:[0,0,0,0]}))}));
 let seats=new Float64Array(4).fill(.25),points=new Uint8Array(1);
 const raw=new Float64Array(4);
 for(const t of days){
   const size=1<<t,next=new Float64Array(size*8),scores=new Uint8Array(size*2);
   const ballotsNow=ballots.map(x=>x[t].pick);
   for(let p=0;p<size;p++){
     let margin=0,count=0;
     for(let i=0;i<4;i++){
       const v=ballotsNow[i][p];
       count+=v;margin+=seats[4*p+i]*(v?1:-1);
     }
     const tied=Math.abs(margin)<2e-12,side=tied?(t?p>>(t-1):0):+(margin>0);
     for(let z=0;z<4;z++){
       const item=rows[z].curve[t],mass=masses[z][t][p];
       if(tied)item.tie+=mass;
       if(count>0&&count<4)item.split+=mass;
       item.gain+=mass*(side?1-probability(z,t):probability(z,t));
       for(let i=0;i<4;i++)item.weight[i]+=mass*seats[4*p+i];
     }
     for(let y=0;y<=1;y++){
       const child=p+y*size;
       scores[child]=points[p]+(side===y);
       let sum=0,unit=0;
       for(let i=0;i<4;i++){
         raw[i]=seats[4*p+i]*(ballotsNow[i][p]===y?100:keep);sum+=raw[i];
       }
       for(let i=0;i<4;i++){
         const quota=sum||1,stake=sum?raw[i]:seats[4*p+i];
         const part=((100-share)*stake+share*quota/4)/(100*quota);
         next[4*child+i]=part;unit+=part;
         if(part<share/400-1e-13||part>1+1e-13)throw Error('invalid share');
       }
       if(Math.abs(unit-1)>1e-12)throw Error('weights do not sum to 1');
     }
   }
   seats=next;points=scores;
 }
 for(let p=0;p<N;p++){
   const gap=points[p]-best[p];
   if(!share&&!keep&&gap>0)throw Error('impossible advantage');
   for(let z=0;z<4;z++)rows[z].dist[gap+16]+=weights[z][p];
 }
 if(keep===0&&share===0)eliminated=points;
 if(keep===0&&share===10)shared=points;
 return rows;
}
const results=[],samples=[],solutions=[[],[],[]];
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const levels=range(11).map(i=>i*10);
for(const keep of levels)for(const share of levels){
 const ref=reference(keep,share),q=cfg(keep,share);
 for(const z of worlds){
   const x=expected(z,q),{curve,dist}=ref[z],hist=range(33).fill(0);
   for(const r of x.dist)hist[16+r.gap]=r.p;
   for(let i=0;i<33;i++)near(hist[i],dist[i]);
   near(sum(dist),1);near(x.beat,sum(dist.slice(17)));near(x.same,dist[16]);near(x.lose,sum(dist.slice(0,16)));
   near(x.avg,sum(curve.map(a=>a.gain)));
   near(x.oracle,x.avg-sum(dist.map((p,i)=>p*(i-16))));
   for(const i of worlds)near(x.experts[i],singles[z][i]);
   for(const t of days){
     for(const field of ['split','tie','gain'])near(x.curve[t][field],curve[t][field]);
     for(const i of worlds)near(x.curve[t].weight[i],curve[t].weight[i]);
   }
   results.push({z,keep,share,avg:x.avg,beat:x.beat});
   if(presets.some(a=>a.keep===keep&&a.share===share)){
     samples.push({z,keep,share,avg:x.avg,experts:x.experts,oracle:x.oracle,beat:x.beat,same:x.same,
        lose:x.lose,split:sum(curve.map(x=>x.split)),dist:x.dist});
   }
 }
 if(!keep){
   const a=play(3,example,ordersFor(q));
   if(a.score>=Math.max(...a.hits)+2)solutions[0].push(share);
 }
 if(!share&&expected(0,q).avg>=10.46&&expected(2,q).avg>=12.57)solutions[1].push(keep);
}
const comparisons=paired();
for(const z of worlds){
 const item={more:0,equal:0,less:0,gain:0};
 for(let p=0;p<N;p++){
   const diff=shared[p]-eliminated[p];
   item[diff>0?'more':diff?'less':'equal']+=weights[z][p];
   item.gain+=diff*weights[z][p];
 }
 for(const field in item)near(item[field],comparisons[z][field]);
 near(item.gain,expected(z,cfg()).avg-expected(z,cfg(0,0)).avg);
}
const replay=(b,q)=>play(3,b,ordersFor(q));
const a=replay(example,cfg()),b=replay(alternate,cfg()),out=replay(example,cfg(0,0));
assert.deepEqual(a.log.slice(0,14),b.log.slice(0,14));
assert.deepEqual(a.log[14].v,b.log[14].v);
assert.deepEqual(a.log[14].w,b.log[14].w);
assert.deepEqual(a.hits,[8,10,10,9]);assert.deepEqual(b.hits,[7,11,11,10]);
assert.deepEqual([a.score,b.score,out.score,replay(alternate,cfg(0,0)).score],[12,10,10,11]);
assert.equal(a.log[8].tied,true);assert.equal(a.log[8].side,1);
near(a.log[13].w[0],.025);near(a.log[14].w[0],.925);
assert.equal(out.log[13].total,0);assert.deepEqual(out.log[13].next,[0,.5,.5,0]);
for(const t of days){
 const half=ordersFor(cfg(),t),other=example.map((x,j)=>j<t?x:99-x);
 assert.deepEqual(play(3,example,half),play(3,other,half));
 const orders=ordersFor(cfg());
 orders[t].manual=1-a.log[t].side;
 const changed=play(3,example,orders);
 assert.equal(changed.score,a.score);assert.deepEqual(changed.hits,a.hits);assert.deepEqual(changed.w,a.w);
 const good=changed.own>=Math.max(...a.hits)+3;
 assert.equal(meets(2,3,example,cfg(),changed),good);
 if(good)solutions[2].push(t+1);
}
assert.equal(Math.max(...solutions[0]),60);assert.equal(Math.min(...solutions[1]),40);
assert(solutions[2].includes(14));
for(const k of levels){
 assert.equal(meets(0,3,example,cfg(0,k),a),k===60);
 assert.equal(meets(1,0,example,cfg(k,0),a),k===40);
}
assert.throws(()=>expected(4,cfg()));assert.throws(()=>expected(2,cfg(2,3)));
assert.throws(()=>play(3,[-1],[]));assert.throws(()=>play(3,example,ordersFor(cfg(),17)));
assert.throws(()=>play(3,example,[{manual:3,...cfg()}]));
const bestByPort=worlds.map(z=>{
 const rs=results.filter(r=>r.z===z);
 const leaders=field=>rs.filter(r=>Math.max(...rs.map(x=>x[field]))-r[field]<1e-10);
 return {byMean:leaders('avg'),byWin:leaders('beat')};
});
console.log(JSON.stringify({paths:N,settings:results.length,solutions,comparisons,bestByPort,samples},
  (k,v)=>typeof v==='number'?+v.toFixed(11):v,2));
