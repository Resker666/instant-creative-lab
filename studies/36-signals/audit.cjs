'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {cfg,example,play,decide,auto,theory,study,solved,posterior}=new Function(
 fs.readFileSync(__dirname+'/signals.js','utf8')+
 '\nreturn {cfg,example,play,decide,auto,theory,study,solved,posterior}')();
const seq=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,x)=>s+x,0);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} vs ${y}`);
const fact=n=>n>1?n*fact(n-1):1,choose=(n,k)=>fact(n)/fact(k)/fact(n-k);
const count=n=>n.toString(2).split('1').length-1;
const win=(x,y)=>x===y?.5:+(x>y);
// Enumerate each possible k-night word explicitly. Incorporate each
// word as a new box, assigning j out of n labelled sources to that box.
function history(p,k){
 const scores=seq(k+2).fill(0);
 const frequency=seq(1<<k).map(i=>{
   const hits=count(i),mass=p**hits*(1-p)**(k-hits);
   scores[hits+1]+=mass;
   return mass;
 });
 near(sum(frequency),1);
 const ways=seq(11).map(n=>seq(n+1).fill(0));ways[0][0]=1;
 for(const f of frequency)for(let n=10;n>=1;n--){
   for(let j=1;j<=n;j++){
     const coeff=choose(n,j)*f**j;
     ways[n-j].forEach((prob,i)=>ways[n][i+1]+=prob*coeff);
   }
 }
 ways.forEach(a=>near(sum(a),1));
 // Distribution of the sum of integer weights of j different sources.
 const weights=[[1]];
 for(let n=1;n<=10;n++){
   const row=seq(n*(k+1)+1).fill(0);
   weights.at(-1).forEach((mass,i)=>scores.forEach((prob,j)=>row[i+j]+=mass*prob));
   weights.push(row);
 }
 return {ways,weights,scores};
}
function reference(m,c,p,h){
 const {ways,weights,scores}=h;
 let merge=0,distinct=0,collision=0,performance=0,source=0,lamps=0,flip=0,misdirect=0;
 // Separate current correctness of A from the other m-1 sources.
 for(let n=0;n<m;n++){
   const mass=choose(m-1,n)*p**n*(1-p)**(m-1-n);
   const rest=m-1-n;
   for(const a of [0,1]){
     const branch=mass*(a?p:1-p),right=n+a,wrong=m-right;
     source+=branch*win(right,wrong);
     lamps+=branch*win(right+a*c,wrong+(1-a)*c);
     flip+=branch*Math.abs(win(right,wrong)-win(right+a*c,wrong+(1-a)*c));
     ways[right].forEach((r,i)=>ways[wrong].forEach((w,j)=>{
       const z=branch*r*w;
       merge+=z*win(i,j);distinct+=z*(i+j);
       if(i+j<m)collision+=z;
       // Enumerate both actual locations to handle a west tie-break.
       for(const east of [false,true]){
         const after=east?i>j:j>i,before=east?right>wrong:wrong>right;
         if(after!==before)misdirect+=z/2;
       }
     }));
     weights[n].forEach((x,i)=>weights[rest].forEach((y,j)=>scores.forEach((z,l)=>{
       const block=l*(1+c);
       performance+=branch*x*y*z*win(i+a*block,j+(1-a)*block);
     })));
   }
 }
 return {accuracy:[lamps,performance,merge,source],groupsMean:distinct,collision,flip,misdirect};
}
// Check every current message vector and both target locations, using
// a fixed past for each configuration to compare all four vote counts.
function ballots(q){
 let mass=0,head=0,unique=0,flips=0;
 const {m,c,k}=q,p=q.p/100;
 const past=example.slice(0,k).map(([y,...slips])=>({y,
   v:seq(m+c).map(i=>slips[i<m?i:0]<q.p?y:1-y)}));
 for(let mask=0;mask<1<<m;mask++){
   const v=seq(m+c).map(i=>mask>>(i<m?i:0)&1);
   const rows=decide(q,v,past).rows,ew=[0,0,0,0];
   for(let i=0;i<v.length;i++)if(v[i]){
     ew[0]++;ew[1]+=1+past.filter(a=>a.v[i]===a.y).length;
     if(!v.slice(0,i).some((x,j)=>x===1&&past.every(a=>a.v[i]===a.v[j])))ew[2]++;
     if(i<m)ew[3]++;
   }
   rows.forEach((r,i)=>{
     assert.equal(r.units[1],ew[i]);
     assert.equal(r.side,+(r.units[1]>r.units[0]));
   });
   const e=count(mask),w=m-e,west=p**w*(1-p)**e,east=p**e*(1-p)**w;
   near(posterior(q.p,w,e),west/(west+east));
   for(const y of [0,1]){
     const prob=.5*(y?east:west);
     mass+=prob;head+=prob*(rows[0].side===y);unique+=prob*(rows[3].side===y);
     flips+=prob*(rows[3].side!==rows[0].side);
   }
 }
 near(mass,1);
 const full=theory(q);
 near(full.accuracy[0],head);near(full.accuracy[3],unique);near(full.flip,flips);
 return 2<<m;
}
let settings=0,worlds=0;
const samples=[],configs=[];
for(const p of [60,70,80,90]){
 const h=seq(7).map(k=>history(p/100,k));
 for(let m=3;m<=10;m++)for(let c=0;c<=10-m;c++){
   const rows=[];
   for(let k=0;k<=6;k++){
     const q=cfg(m,c,p,k),a=theory(q),b=reference(m,c,p/100,h[k]);
     settings++;worlds+=ballots(q);
     a.accuracy.forEach((v,i)=>{near(v,b.accuracy[i]);assert(v<=a.accuracy[3]+1e-10)});
     for(const f of ['flip','groupsMean','collision','misdirect'])near(a[f],b[f]);
     near(a.accuracy[2],theory(cfg(m,0,p,k)).accuracy[2]);
     if(k===0)near(a.accuracy[1],a.accuracy[0]);
     if(k)assert(a.collision<=rows[k-1].collision+1e-10);
     rows.push(b);
     study(q).totals.forEach((v,i)=>near(v,sum(rows.map(r=>r.accuracy[i]))+(11-k)*b.accuracy[i]));
     if(k===4&&[3,5,10].includes(m)&&(!c||m+c===10))configs.push({m,c,p,k,...a});
   }
   if(p===70&&(m===3&&c===7||m===10))samples.push({m,c,p,history:rows,totals:study(cfg(m,c)).totals});
 }
}
const base=cfg(),turns=auto(base,example,2),run=play(base,example,turns);
assert.deepEqual(run.scores,[7,7,9,10]);
assert.deepEqual(run.log[0].v,play(cfg(10,0),example,[]).next.v);
assert.deepEqual(run.log[0].rows.map(r=>r.units),[[8,2],[8,2],[1,1],[1,2]]);
near(theory(base).accuracy[3],.784);near(theory(base).accuracy[0],.7);
near(theory(cfg(10,0)).accuracy[3],.90119134);
assert.equal(run.log[6].merged,true);
const solutions=[[],[],[]];
for(let c=0;c<=7;c++){
 const a=play(cfg(3,c),example,[]).next;
 if(a.rows[0].units[0]>a.rows[0].units[1])solutions[0].push(c);
}
for(let k=0;k<=6;k++){
 const a=play(cfg(3,7,70,k),example,turns.slice(0,6)).next;
 if(!a.merged&&a.rows[2].side===1)solutions[1].push(k);
}
assert.equal(solutions[0][0],2);assert.equal(solutions[1][0],5);
for(let t=0;t<12;t++){
 const half=turns.slice(0,t),a=play(base,example,half);
 const altered=example.map((s,j)=>j<=t?s:s.map((x,i)=>i?99-x:1-x));
 assert.deepEqual(play(base,altered,half),a);
 const inverted=example.map((s,j)=>j!==t?s:s.map((x,i)=>!i?1-x:x<70?99:0));
 assert.deepEqual(play(base,inverted,half),a);
 assert.deepEqual(play(base,example,half.map(x=>1-x)).next,a.next);
 const picks=auto(base,example,3);picks[t]=1-picks[t];
 const changed=play(base,example,picks);
 assert.deepEqual(changed.scores,run.scores);
 if(changed.own>=11)solutions[2].push(t+1);
 assert.equal(solved(2,base,example,3,changed),changed.own>=11);
}
assert.deepEqual(solutions[2],[8,9]);
assert.throws(()=>play(cfg(3,8),example,[]));assert.throws(()=>play(cfg(),[],[]));
assert.throws(()=>play(cfg(),example,[2]));assert.throws(()=>theory(cfg(),7));
console.log(JSON.stringify({settings,worlds,solutions,scores:run.scores,samples,configs},
  (k,v)=>typeof v==='number'?+v.toFixed(11):v,2));
