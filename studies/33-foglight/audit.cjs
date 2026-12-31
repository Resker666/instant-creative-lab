'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {rule,choose,play,autoOrders,expected,example,reveal,meets,validBook}=new Function(
 fs.readFileSync(__dirname+'/patrol.js','utf8')+
 '\nreturn {rule,choose,play,autoOrders,expected,example,reveal,meets,validBook}')();
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,`${x} versus ${y}`);
const rows=n=>Array.from({length:n},(_,i)=>i),boats=[0,1,2],tides=rows(18);
const rates=(z,day)=>z===3?[70,10,10]:z===1||z===2&&day>=10?[60,90,10]:[60,10,90];
function leading([n,m,k],[a,b,c]){
 const scores=[(2+a)/(4+n),b/(2+m),k?c/k:0];
 return scores.indexOf(Math.max(...scores));
}
// Independently enumerate every legal tuple of inspection counts and
// successes. For each tuple, look backwards at possible LAST inspections.
function predecessors(){
 const key=(n,m,a,b,c)=>((((n*20+m)*20+a)*20+b)*20+c);
 let previous=new Map();
 const edges=[],highest=[],blank=[],ticks=[0],counts=[],caught=[];
 for(let t=0;t<=18;t++){
   const layer=new Map();
   for(let n=0;n<=t;n++)for(let m=0;m<=t-n;m++){
     const k=t-n-m;
     for(let a=0;a<=n;a++)for(let b=0;b<=m;b++)for(let c=0;c<=k;c++){
       layer.set(key(n,m,a,b,c),highest.length);
       const ns=[n,m,k],cs=[a,b,c];
       counts.push(...ns);caught.push(...cs);
       highest.push(leading(ns,cs));blank.push(k===0);
       for(const i of boats){
         for(const x of [0,1]){
           if(!ns[i]||(x?!cs[i]:ns[i]===cs[i]))edges.push(-1);
           else{
             const j=previous.get(key(n-(i===0),m-(i===1),a-x*(i===0),b-x*(i===1),c-x*(i===2)));
             assert.ok(j!==undefined);
             edges.push(j);
           }
         }
       }
     }
   }
   ticks.push(highest.length);previous=layer;
 }
 assert.equal(highest.length,134596);
 return {ticks,edges:Int32Array.from(edges),highest:Uint8Array.from(highest),blank:Uint8Array.from(blank),
   counts:Uint8Array.from(counts),caught:Uint8Array.from(caught)};
}
const cert=predecessors();
function checkMeans(z,q,e){
 const {ticks,edges,highest,blank,counts,caught}=cert;
 const mass=new Float64Array(highest.length);
 mass[0]=1;
 let last=0,visits=[0,0,0],total=0;
 for(let t=1;t<=18;t++){
   const p=rates(z,t),curve=e.curve[t-1];
   let sum=0,all=0;
   const shots=[0,0,0],hits=[0,0,0],miss=[0,0,0];
   total+=(p[0]+p[1]+p[2])/100;
   for(let j=ticks[t];j<ticks[t+1];j++){
     let weight=0;
     for(let l=0;l<6;l++){
       const parent=edges[6*j+l];
       if(parent===-1||!mass[parent])continue;
       const i=l>>1;
       // There are 300 equally likely pairs of randomization and ship slips.
       const num=q.first&&blank[parent]?(i===2?300:0):q.random+(i===highest[parent]?3*(100-q.random):0);
       weight+=mass[parent]*num*(l%2?p[i]:100-p[i])/30000;
     }
     mass[j]=weight;sum+=weight;
     let allSeen=true;
     for(let i=0;i<3;i++){
       const n=counts[j*3+i];
       if(!n){miss[i]+=weight;allSeen=false}
       shots[i]+=n*weight;hits[i]+=caught[j*3+i]*weight;
     }
     if(allSeen)all+=weight;
   }
   const found=hits[0]+hits[1]+hits[2];
   near(sum,1);near(found,curve.found);near(found-last,curve.gain);
   assert.equal(t,curve.tide);
   for(const i of boats)near(shots[i]-visits[i],curve.focus[i]);
   visits=shots;last=found;
   if(t===18){
     near(e.found,found);near(e.total,total);near(e.missed,total-found);near(e.covered,all);
     for(const i of boats){near(e.visits[i],shots[i]);near(e.hits[i],hits[i]);near(e.unseen[i],miss[i])}
   }
 }
}
function replay(z,q,book){
 const x=play(z,book,autoOrders(q)),truth=reveal(z,book,x.log);
 const ns=[0,0,0],cs=[0,0,0],lost=[0,0,0];
 let score=0;
 for(const t of tides){
   const b=book[t],entry=x.log[t],next=leading(ns,cs);
   const i=q.first&&!ns[2]?2:b[3]>=q.random?next:b[4];
   const labels=rates(z,t+1).map((v,j)=>+(b[j]<v));
   assert.deepEqual(truth.truth[t],labels);
   assert.equal(i,entry.i);assert.equal(next,entry.suggestion.top);assert.equal(+entry.label,labels[i]);
   ns[i]++;cs[i]+=labels[i];score+=labels[i];
   assert.equal(entry.found,score);
   for(const j of boats)if(i!==j)lost[j]+=labels[j];
 }
 assert.deepEqual(truth.missed,lost);assert.deepEqual(ns,x.visits);assert.deepEqual(cs,truth.caught);
 assert.equal(score,x.found);assert.equal(truth.total,lost.reduce((a,b)=>a+b,score));
 return {visits:ns,found:score,missed:lost};
}
const scenarios=[];
let decisions=0,replays=0;
for(const first of [false,true])for(const j of rows(21)){
 const q=rule(j*5,first);
 for(const prior of [[[2,4],[0,2],[0,0]],[[2,5],[2,5],[3,5]],[[3,6],[2,4],[1,2]],[[3,6],[4,5],[1,5]]]){
   const expectedBoat=prior[2][1]===0?(first?2:0):prior[2][0]===3?2:prior[1][0]===4?1:0;
   for(const coin of rows(100))for(const ship of boats){
     const choice=choose(prior,q,coin,ship);
     assert.equal(choice.i,first&&!prior[2][1]?2:coin<j*5?ship:expectedBoat);
     decisions++;
   }
 }
 for(const z of rows(4)){
   const e=expected(z,q);
   checkMeans(z,q,e);
   const sample=replay(z,q,example);
   for(const v of [0,9,10,59,60,69,70,89,90,99]){
     replay(z,q,tides.map(t=>[v,v,v,(v+17*t)%100,t%3]));
   }
   replays+=11;
   if(!first&&!q.random)near(e.found,z===3?12.6:10.8);
   if(!first&&q.random===100){near(e.found,e.total/3);near(e.covered,1-3*(2/3)**18+3*(1/3)**18)}
   if(!first)near(e.unseen[2],(1-q.random/300)**18);
   scenarios.push({route:z,...q,sample,first3:e.curve[2].found,first9:e.curve[8].found,
     found:e.found,missed:e.missed,covered:e.covered,unseen:e.unseen,visits:e.visits,hits:e.hits});
 }
}
const uniform=autoOrders(rule());
assert.deepEqual(play(0,example,uniform),play(1,example,uniform));
assert.deepEqual(play(0,example,uniform),play(2,example,uniform));
const half=autoOrders(rule(30));
for(const t of tides){
 const old=play(0,example,half.slice(0,t+1));
 const edited=example.map((b,j)=>b.map((v,i)=>i<3&&(j>t||i!==old.log[j].i)?99-v:v));
 assert.deepEqual(old,play(0,edited,half.slice(0,t+1)));
}
const sols=[[],[]];
for(const q of scenarios.filter(x=>x.route===0))for(const i of [0,1])if(meets(i,0,q,null,true))sols[i].push([q.random,q.first]);
assert.deepEqual(sols,[[[30,false]],[[50,true]]]);
const manual=tides.map(t=>({...rule(),manual:t===0?0:t<9?2:1}));
const end=play(2,example,manual);
assert.ok(meets(2,2,rule(),end,true));assert.equal(end.found,18);
assert.ok(!validBook([]));assert.throws(()=>play(0,example,[{...rule(),manual:3}]));
assert.throws(()=>expected(0,rule(37)));
assert.equal(expected(0,rule(30)).curve.findIndex((x,t)=>x.found>expected(0,rule()).curve[t].found),3);
assert.equal(scenarios.length,168);
console.log(JSON.stringify({policies:scenarios.length,states:cert.highest.length,replays,decisions,
  example,solutions:sols,manual:manual.map(x=>x.manual),scenarios},(k,v)=>typeof v==='number'?+v.toFixed(12):v,2));
