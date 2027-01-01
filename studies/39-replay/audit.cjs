'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {plan,average,price,use,duel,play,auto,example,reverse,defaults,seeded,solved}=
 new Function(fs.readFileSync(__dirname+'/replay.js','utf8')+
 '\nreturn {plan,average,price,use,duel,play,auto,example,reverse,defaults,seeded,solved}')();
const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((x,y)=>x+y,0);
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const sides=[0,1],modes=range(4),counts=range(11),balances=range(13);
// Enumerate all labelled tower reports, given weather, reflection and boat.
// The reference stores joint masses, before conditioning on any report.
const prior=range(22).map(()=>[0,0]);
for(const y of sides)for(const [prob,source,r] of [[.60,y,.80],[.20,0,.95],[.20,1,.95]]){
 for(let mask=0;mask<1024;mask++){
   let mass=.5*prob,k=0;
   for(let j=0;j<10;j++){
     const v=mask>>j&1;
     mass*=v===source?r:1-r;
     k+=+(v===0);
   }
   for(const ear of sides)prior[2*k+ear][y]+=mass*(ear===y?.65:.35);
 }
}
near(sum(prior.flat()),1);
function reference(q){
 const rho=q.echo/100,u=q.quality/100;
 return prior.map((mass,i)=>{
   const weight=sum(mass),call=[[0,0],[0,0]],go=+(mass[1]>mass[0]+1e-14);
   for(const y of sides){
     call[i%2][y]+=mass[y]*rho;
     call[y][y]+=mass[y]*(1-rho)*u;
     call[1-y][y]+=mass[y]*(1-rho)*(1-u);
   }
   const acts=call.map(v=>+(v[1]>v[0]+1e-14));
   const direct=mass[go],paid=call[0][acts[0]]+call[1][acts[1]];
   return {mass,weight,go,acts,call,direct,paid};
 });
}
// Compute the total score from scratch at every node, not just the
// incremental value. A policy table is retained for the paired evaluator.
function backward(q,rows,game){
 const choices=[],summary=[];
 for(const i of modes){
   const levels=[];
   let old=balances.map(()=>({found:0,uses:0,score:0}));
   for(let n=1;n<=12;n++){
     const day=[];
     old=balances.map(b=>{
       let found=0,uses=0,score=0;
       const policy=[];
       rows.forEach((r,k)=>{
         const skip=100*r.direct+old[b].score*r.weight;
         const spend=b?100*r.paid+(old[b-1].score-q.cost)*r.weight:0;
         let buy=false;
         if(b){
           if(i===1)buy=true;
           if(i===2)buy=100*(r.paid-r.direct)>r.weight*(q.cost+1e-9);
           if(i===3)buy=spend>skip+1e-9*r.weight;
         }
         const tail=old[b-buy];
         found+=tail.found*r.weight+(buy?r.paid:r.direct);
         uses+=r.weight*(tail.uses+Number(buy));
         score+=buy?spend:skip;
         policy.push(buy);
         if(i===3)assert.equal(buy,use(3,game.table[k],price(game,n,b)));
       });
       day.push(policy);
       near(score,found*100-uses*q.cost);
       if(i===3)near(score-n*game.base,game.value[n][b]);
       return {found,uses,score};
     });
     levels[n]=day;
   }
   const expected=average(game,i);
   for(const b of balances)for(const key of ['score','found','uses'])near(old[b][key],expected[b][key]);
   choices.push(levels);summary.push(old);
 }
 return {choices,summary};
}
// Independently fold a distribution of final point gaps backwards.
// This code never encodes hit counts or indices from the forward solver.
function paired(q,rows,decisions,opponent){
 const cache=new Map();
 const more=(m,k,p)=>m.set(k,(m.get(k)||0)+p);
 function visit(n,b1,b2){
   if(n===0)return new Map([[0,1]]);
   const key=[n,b1,b2].join('/');
   if(cache.has(key))return cache.get(key);
   const events=new Map(),out=new Map();
   rows.forEach((r,k)=>{
     const x=+decisions[3][n][b1][k],y=+decisions[opponent][n][b2][k];
     for(const report of sides)for(const truth of sides){
       const hitA=(x?r.acts[report]:r.go)===truth;
       const hitB=(y?r.acts[report]:r.go)===truth;
       const delta=100*(hitA-hitB)-q.cost*(x-y);
       more(events,[x,y,delta].join(','),r.call[report][truth]);
     }
   });
   for(const [s,p] of events){
     if(!p)continue;
     const [x,y,d]=s.split(',').map(Number);
     for(const [gap,t] of visit(n-1,b1-x,b2-y))more(out,gap+d,p*t);
   }
   cache.set(key,out);
   return out;
 }
 return visit(12,q.tickets,q.tickets);
}

let parameterSets=0,pairedChecks=0;
const trials=[defaults,{quality:85,echo:100,cost:5},{quality:50,echo:0,cost:0},
 {quality:100,echo:0,cost:0},{quality:100,echo:80,cost:3},{quality:75,echo:10,cost:7},
 {quality:95,echo:40,cost:14},{quality:65,echo:60,cost:35}];
for(let quality=50;quality<=100;quality+=5)for(let echo=0;echo<=100;echo+=10)for(let cost=0;cost<=35;cost++){
 const q={tickets:3,quality,echo,cost},m=plan(q),rows=reference(q);
 rows.forEach((r,k)=>{
   const a=m.table[k];
   near(a.weight,r.weight);near(a.p,r.mass[0]/r.weight);assert.equal(a.side,r.go);
   near(a.now,100*r.direct/r.weight);near(a.listen,100*r.paid/r.weight);
   near(a.net,100*(r.paid-r.direct)/r.weight-cost);
   if(echo===100||quality===50)near(a.gain,0);
   if(!echo)near(a.gain,Math.max(0,quality-a.now));
   for(const c of sides){
     const b=a.branches[c],mass=sum(r.call[c]);
     near(b.chance,mass/r.weight);
     if(mass){near(b.p,r.call[c][0]/mass);near(b.replayChance,c===k%2?r.weight*echo/100/mass:0);assert.equal(b.side,r.acts[c])}
     else assert.equal(b.p,null);
   }
 });
 const {choices,summary}=backward(q,rows,m);
 for(const b of balances){
   const s=summary[3][b].score;
   for(const i of modes)assert(s+1e-8>=summary[i][b].score);
   if(b)assert(s+1e-8>=summary[3][b-1].score);
   if(b>1)assert(s+summary[3][b-2].score<=2*summary[3][b-1].score+1e-8);
 }
 if(trials.some(x=>x.quality===quality&&x.echo===echo&&x.cost===cost)){
   for(const tickets of balances)for(const other of [0,1,2]){
     const config={...q,tickets},independent=paired(config,rows,choices,other);
     const d=duel(plan(config),3,other);
     near(d.mean,summary[3][tickets].score-summary[other][tickets].score);
     near(d.win+d.tie+d.loss,1);
     near(d.win,sum([...independent].map(([x,p])=>x>0?p:0)));
     for(const [x,p] of d.dist){near(p,independent.get(x)||0);independent.delete(x)}
     for(const p of independent.values())near(p,0);
     pairedChecks++;
   }
 }
 parameterSets+=13;
}
const m=plan(defaults);
const compare=b=>{
 const g=play(m,b,auto(m,b));
 assert.deepEqual(g.own,g.runs[3]);
 return {scores:g.runs,listen:g.log.flatMap((r,i)=>r.bought?[i+1]:[])};
};
const examples=[example,reverse].map(compare);
assert.deepEqual(examples[0].listen,[2,7,12]);
assert.deepEqual(examples.map(g=>g.scores.map(a=>a.found)),[[9,9,10,12],[11,11,10,9]]);
assert.equal(balances.find(b=>use(3,m.table[1],price(m,12,b))),4);
assert(solved(0,{...defaults,tickets:4},example,play(m,example,[])));
assert(solved(1,defaults,example,play(m,example,auto(m,example))));
assert(solved(2,defaults,reverse,play(m,reverse,auto(m,reverse,0,12,auto(m,reverse,3,7)))));
for(const i of range(12)){
 const history=auto(m,example,0,i);
 const altered=example.map((d,j)=>d.map((v,k)=>{
   if(i>j||i===j&&k>0&&k<12)return v;
   return k<12?1-v:99-v;
 }));
 const g=play(m,example,history);
 assert.deepEqual(g,play(m,altered,history));
 assert.equal(g.next.call,null);
 assert(!('actual' in g.next||'copied' in g.next||'y' in g.next));
}
for(const b of range(100).map(i=>seeded(8201+i)))for(const i of modes){
 const g=play(m,b,auto(m,b,i));
 assert.deepEqual(g.own,g.runs[i]);
 assert(g.own.uses<=3);
}
for(const bad of [{tickets:13},{cost:36},{quality:65.5},{echo:-1}])assert.throws(()=>plan({...defaults,...bad}));
for(const bad of [[],[[1,8]],[[1,0],[1,0],[1,0],[1,0]]]){
 assert.throws(()=>play(m,bad.length?example:[],bad));
}
assert.throws(()=>play(m,example,[[1,0],[1,0],[1,0]],true));
const data={
 parameterSets,pairedChecks,examples,settings:defaults,averages:modes.map(i=>average(m,i)[3]),
 first:m.table[1],second:m.table[21],ticketPrice:price(m,12,3),
 supply:average(m,3),always:average(m,1)[12],duels:[0,1,2].map(i=>duel(m,3,i))
};
console.log(JSON.stringify(data,(k,v)=>typeof v==='number'?+v.toFixed(12):v,2));
