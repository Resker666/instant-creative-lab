'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {example,labels,replay,inspect,evidence,expected,meets}=new Function(
 fs.readFileSync(__dirname+'/memory.js','utf8')+
 '\nreturn {example,labels,replay,inspect,evidence,expected,meets}')();
const range=n=>Array.from({length:n},(_,i)=>i),days=range(16),worlds=range(4);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,`${x} vs ${y}`);
const params=[[0],range(12).map(i=>i+1),range(21).map(i=>i*5),range(6).map(i=>i+1)];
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
const blank=()=>({right:0,gain:0,flip:0,ring:0});
const summaries=[],samples=[],sols=[[],[],[]];
let cases=0;
for(const [m,ks] of params.entries())for(const k of ks){
 const levels=predictions(m,k);
 const runs=worlds.map(()=>({curve:days.map(blank),dist:range(17).fill(0),any:0}));
 // Aggregate by complete 16-tide outcomes instead of recursive branching.
 for(let p=0;p<N;p++){
   let last=-1,score=0,rang=false;
   for(let t=0;t<16;t++){
     const mask=(1<<t)-1;
     const side=levels[t].pick[p&mask],hit=+(side===(p>>t&1));
     const ring=levels[t+1].alarm[p&((1<<(t+1))-1)];
     const flip=+(t>0&&last!==side);
     score+=hit;last=side;if(ring)rang=true;
     for(let z=0;z<4;z++){
       const w=weights[z][p],row=runs[z].curve[t];
       row.right+=side*w;row.gain+=hit*w;row.flip+=flip*w;row.ring+=ring*w;
     }
   }
   for(let z=0;z<4;z++){
     runs[z].dist[score]+=weights[z][p];
     if(rang)runs[z].any+=weights[z][p];
   }
 }
 for(const z of worlds){
   const e=expected(z,m,k),ref=runs[z];
   let avg=0,flips=0,rings=0,cross=null;
   for(const t of days){
     const row=ref.curve[t];
     for(const name of Object.keys(row))near(row[name],e.curve[t][name]);
     avg+=row.gain;flips+=row.flip;rings+=row.ring;
     near(avg,e.curve[t].hits);
     if(t===7)near(avg,e.early);
     if(cross===null&&probability(z,t)<.5&&row.right>.5+1e-9)cross=t+1;
   }
   ref.dist.forEach((w,i)=>near(w,e.dist[i]));
   near(ref.any,e.any);near(avg,e.total);near(e.late,avg-e.early);
   near(flips,e.flips);near(rings,e.rings);assert.equal(cross,e.cross);
   if(m===2&&k===100)assert.deepEqual(e,expected(z,0,0));
   if(m===2&&k<=50||m===1&&k===2)assert.deepEqual(e,expected(z,1,1));
   const past=labels(z,example,16);
   const x=replay(m,k,past);
   const patrol=inspect(z,example,days.map(()=>({m,k,manual:-1})));
   let bits=0,score=0;
   for(const j of days){
     assert.equal(past[j],+(example[j]>=Math.round(probability(z,j)*100)));
     const side=levels[j].pick[bits];
     assert.equal(x.log[j].side,side);assert.equal(patrol.log[j].side,side);
     const ev=evidence(m,k,past.slice(0,j));
     near(ev.reduce((a,b)=>a+b.share,0),1);
     near(ev.reduce((a,b)=>a+(b.y?0:b.share),0),x.log[j].left);
     assert.equal(x.log[j].start,levels[j].start[bits]);
     bits+=past[j]<<j;score+=+(side===past[j]);
     assert.equal(+x.log[j].ring,levels[j+1].alarm[bits]);
     assert.equal(patrol.log[j].hits,score);
   }
   summaries.push({z,m,k,exampleHits:x.hits,early:e.early,late:e.late,total:e.total,
      flips:e.flips,rings:e.rings,any:e.any,cross:e.cross});
   if(k===defaults[m])samples.push({z,m,k,observed:past,choices:x.log.map(r=>r.side),...e});
   cases++;
 }
 for(let q=0;q<3;q++)if(meets(q,m,k))sols[q].push([m,k]);
}
assert.equal(cases,160);
assert.deepEqual(sols,[[[1,3]],[[2,65]],[[3,3]]]);
const turn=days.map(()=>({m:3,k:3,manual:-1}));
const a=inspect(0,example,turn),b=inspect(2,example,turn);
assert.deepEqual(a.log.slice(0,11),b.log.slice(0,11));
assert.equal(a.hits,10);assert.equal(b.hits,8);
assert.equal(a.log[11].pred.start,16);assert.equal(a.log[11].pred.left,0);
for(let i=0;i<16;i++){
 const alt=example.map((x,j)=>j<i?x:99-x);
 assert.deepEqual(inspect(0,alt,turn.slice(0,i)).log,a.log.slice(0,i));
 assert.deepEqual(inspect(0,alt,turn).log[i].pred,a.log[i].pred);
}
assert.throws(()=>inspect(0,[0],[]));assert.throws(()=>inspect(0,example,[{m:1,k:0,manual:0}]));
assert.throws(()=>expected(0,2,84));
console.log(JSON.stringify({cases,pathsPerCase:N,weightedPaths:cases*N,example,sols,summaries,samples},
 (key,v)=>typeof v==='number'?+v.toFixed(12):v,2));
