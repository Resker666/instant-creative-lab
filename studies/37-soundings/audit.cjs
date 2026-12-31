'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {cfg,example,predict,stats,night,play,auto,solved}=new Function(
 fs.readFileSync(__dirname+'/soundings.js','utf8')+
 '\nreturn {cfg,example,predict,stats,night,play,auto,solved}')();
const ar=n=>Array.from({length:n},(_,i)=>i);
const close=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} vs ${b}`);
const direction=p=>+(p<.5-1e-12);
// Convolve one observer at a time to get the distribution of the
// NUMBER of western lights. This includes multiplicities directly.
function distribution(n,p){
 let a=[1];
 for(let j=0;j<n;j++){
   const b=ar(j+2).fill(0);
   a.forEach((v,i)=>{b[i]+=v*(1-p);b[i+1]+=v*p});
   a=b;
 }
 return a;
}
function reference(q){
 const n=q.n,g=q.g/100,f=q.f/100,h=q.h/100;
 const worlds=[[1-f,.8],[f/2,g],[f/2,1-g]];
 const single=worlds.reduce((s,[p,r])=>s+p*r,0);
 const count=ar(n+1),ind=distribution(n,single),fog=count.slice().fill(0),all=fog.slice();
 worlds.forEach(([prob,r],i)=>distribution(n,r).forEach((x,k)=>{
   all[k]+=prob*x;
   if(i)fog[k]+=prob*x;
 }));
 const whenWest=q.shared?all:ind;
 const accuracy=[0,0,0,0],loss=[0,0],strong=[0,0],wrong=[0,0];
 let total=0,differ=0,unanimous=0,allWrong=0;
 const jointError=q.shared?worlds.reduce((s,[p,r])=>s+p*(1-r)**2,0):(1-single)**2;
 const rho=(jointError-(1-single)**2)/(single*(1-single));
 for(const k of count)for(const ear of [0,1]){
   const wt=ear?1-h:h,et=ear?h:1-h;
   const mass=[wt*whenWest[k]/2,et*whenWest[n-k]/2],den=mass[0]+mass[1];
   const west=mass[0]/den,naive=ind[k]*wt/(ind[k]*wt+ind[n-k]*et);
   const actions=[+(k<n-k),direction(wt),direction(naive),direction(west)];
   if(n<=12){
     const a=predict(q,k,ear);
     close(a.before,whenWest[k]/(whenWest[k]+whenWest[n-k]));
     close(a.rows[2].p,naive);close(a.rows[3].p,west);
     if(q.shared)close(a.fog,(wt*fog[k]+et*fog[n-k])/(2*den));
     else assert.equal(a.fog,null);
     for(let r=0;r<4;r++)assert.equal(a.rows[r].side,actions[r]);
   }
   for(const y of [0,1]){
     const z=mass[y];
     total+=z;
     if(k===0||k===n){
       unanimous+=z;
       if(actions[0]!==y)allWrong+=z;
     }
     if(actions[2]!==actions[3])differ+=z;
     actions.forEach((s,i)=>{
       if(s===y)accuracy[i]+=z;
       if(i>=2){
         const p=i===2?naive:west;
         loss[i-2]+=z*(p-(1-y))**2;
         if(p<=.05+1e-12||p>=.95-1e-12){
           strong[i-2]+=z;
           if(s!==y)wrong[i-2]+=z;
         }
       }
     });
   }
 }
 return {accuracy,loss,strong,wrong,total,differ,allWrong,unanimous,rho};
}
function verify(q){
 const x=stats(q),r=reference(q);
 for(const k in r){
   if(Array.isArray(r[k]))r[k].forEach((v,j)=>close(v,x[k][j]));
   else close(r[k],x[k]);
 }
 close(x.total,1);close(x.accuracy[1],q.h/100);
 assert(Math.max(...x.accuracy)<=x.accuracy[3]+1e-10);
 assert(x.loss[1]<=x.loss[0]+1e-10);
 if(!q.shared||!q.f)close(x.differ,0);
}
let settings=0;
for(let n=1;n<=24;n++)for(let f=0;f<=60;f+=5)for(let h=50;h<=90;h+=5)
 for(const g of [80,90,95,100])for(const shared of [false,true]){
   verify(cfg(n,f,h,g,shared));if(n<=12)settings++;
 }
// Explicitly enumerate reports of labelled towers, both listening calls,
// and both true locations, including their fog/clear mixture weights.
let paths=0;
for(const shared of [true,false])for(let n=1;n<=12;n++){
 const q=cfg(n,40,65,95,shared);
 const correct=[0,0,0,0];
 for(let mask=0;mask<1<<n;mask++){
   const reports=ar(n).map(i=>mask>>i&1);
   for(const y of [0,1])for(const ear of [0,1]){
     const product=(signal,p)=>reports.reduce((z,v)=>z*(signal===v?p:1-p),1);
     const likelihood=shared?.6*product(y,.8)+.2*product(0,.95)+.2*product(1,.95):product(y,.68);
     const mass=.5*likelihood*(ear===y?.65:.35),k=reports.filter(v=>!v).length;
     predict(q,k,ear).rows.forEach((r,i)=>{if(r.side===y)correct[i]+=mass});
     paths++;
   }
 }
 correct.forEach((v,i)=>close(v,stats(q).accuracy[i]));
}
const base=cfg(),choices=auto(base,example,3),a=play(base,example,choices);
assert.deepEqual(a.scores,[8,8,8,10]);
assert.deepEqual(a.log[0].v,a.log[11].v);assert.equal(a.log[0].ear,a.log[11].ear);
assert.notEqual(a.log[0].y,a.log[11].y);
assert.equal(a.log[1].k,9);assert.equal(a.log[1].ear,1);
close(a.log[0].rows[3].p,.45300051507396);close(a.log[1].rows[3].p,.6568802282787);
const solutions=[[],[],[]];
for(let f=0;f<=60;f+=5){
 const q=cfg(10,f);
 if(predict(q,10,1).rows[3].side)solutions[0].push(f);
 assert.equal(solved(0,q,example,3,a),f===30);
}
for(const t of ar(12)){
 const q=cfg(t+1);
 if(stats(q).accuracy[3]-stats(cfg(t+2)).accuracy[0]>=.01)solutions[1].push(t+1);
 assert.equal(solved(1,q,example,3,a),t===9);
 const orders=choices.slice(0,t);
 // Future slips, own choices and even a different true location behind
 // the same current reports must not be visible to the rules.
 const before=play(base,example,orders);
 const change=example.map((r,j)=>j<t?r:r.map((x,i)=>i?99-x:1-x));
 const cur=change[t],msg=before.next;
 cur[1]=msg.ear===cur[0]?0:99;cur[2]=99;
 msg.v.forEach((v,j)=>cur[4+3*j]=v===cur[0]?0:99);
 assert.deepEqual(play(base,change,orders),before);
 assert.deepEqual(play(base,example,orders.map(x=>1-x)).next,before.next);
 const alt=play(base,example,choices.map((v,j)=>j===t?1-v:v));
 if(alt.own>=11)solutions[2].push(t+1);
 assert.equal(solved(2,base,example,3,alt),alt.own>=11);
}
assert.equal(solutions[0][0],30);assert.equal(solutions[1][0],10);assert.deepEqual(solutions[2],[11,12]);
assert.throws(()=>play(cfg(13),example,[]));assert.throws(()=>play(base,[],[]));
assert.throws(()=>play(base,example,[2]));assert.throws(()=>stats(cfg(25)));
const defaults=[true,false].map(shared=>({shared,...stats({...base,shared})}));
const comparison=ar(23).map(i=>({n:i+1,moreLight:stats(cfg(i+2)).accuracy[0],ear:stats(cfg(i+1)).accuracy[3]}));
const westReports=ar(11).map(k=>predict(base,k,1));
const sensitivity=[80,90,95,100].map(g=>{
 const q=cfg(10,40,65,g);
 return {g,pWest:predict(q,10,1).rows[3].p,...stats(q)};
});
console.log(JSON.stringify({settings,extended:2*settings,paths,solutions,scores:a.scores,defaults,comparison,westReports,sensitivity},
 (k,v)=>typeof v==='number'?+v.toFixed(11):v,2));
