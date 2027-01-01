'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {plan,play,auto,seeded,finish,advice,example,reverse,marathon,joint,solved,signalsList,use,terminals}=
 new Function(fs.readFileSync(__dirname+'/target.js','utf8')+
 '\nreturn {plan,play,auto,seeded,finish,advice,example,reverse,marathon,joint,solved,signalsList,use,terminals}')();
const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,v)=>s+v,0);
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
const sides=[0,1],modes=range(4),ratio=(a,b)=>Number(a)/Number(b);
// Independent exact arithmetic: denominator includes boat, weather,
// ten labelled tower draws, the initial call and the replay channel.
const denominator=2n*5n*(20n**10n)*20n*200n;
const obs=range(22).map(()=>({mass:0n,raw:[[0n,0n],[0n,0n]]}));
for(const y of sides)for(const [weather,source,correct] of [[3n,y,16n],[1n,0,19n],[1n,1,19n]]){
 for(let mask=0;mask<1024;mask++){
   let weight=weather,k=0;
   for(let j=0;j<10;j++){
     const v=(mask>>j)&1;
     weight*=v===source?correct:20n-correct;
     k+=+(v===0);
   }
   for(const ear of sides)for(const second of sides){
     const replay=(second===ear?60n:0n)+(second===y?119n:21n);
     const w=weight*(ear===y?13n:7n)*replay;
     const o=obs[2*k+ear];
     o.raw[second][y]+=w;o.mass+=w;
   }
 }
}
assert.equal(obs.reduce((s,r)=>s+r.mass,0n),denominator);
const max=(a,b)=>a>b?a:b;
obs.forEach((o,k)=>{
 const a=signalsList[k],initial=sides.map(y=>o.raw[0][y]+o.raw[1][y]);
 o.first=+(initial[1]>initial[0]);o.second=o.raw.map(([l,r])=>+(r>l));
 o.hit=[max(...initial),max(...o.raw[0])+max(...o.raw[1])];
 near(ratio(o.mass,denominator),a.weight);near(ratio(initial[0],o.mass),a.p);
 assert.equal(o.first,a.side);
 for(const s of sides){
   const row=o.raw[s],weight=row[0]+row[1];
   near(ratio(weight,o.mass),a.branches[s].chance);near(ratio(row[0],weight),a.branches[s].p);
   assert.equal(o.second[s],a.branches[s].side);
 }
 near(ratio(o.hit[0],o.mass)*100,a.now);near(ratio(o.hit[1],o.mass)*100,a.listen);
});
// State is nights played, actual net points and number of tickets spent.
// Results are unnormalized integer totals, each over D^(12-night) paths.
let states=0,decisions=0;
function solve(model,i){
 const memo=new Map(),L=model.line;
 const prefer=(a,b)=>i===3&&a.pass!==b.pass?a.pass>b.pass:
   i===1&&a.found!==b.found?a.found>b.found:a.score>b.score;
 function visit(n,score,used){
   const key=[n,score,used].join('/');
   if(memo.has(key))return memo.get(key);
   const h=(score+5*used)/100,t=12-n;
   if(!t)return {pass:BigInt(score>=L),score:BigInt(score),found:BigInt(h)};
   const result={pass:0n,score:0n,found:0n,policy:[]};
   const futures=[0,1].slice(0,used<3?2:1).map(spend=>{
     const lose=visit(n+1,score-spend*5,used+spend),win=visit(n+1,score-spend*5+100,used+spend);
     assert(!prefer(lose,win),'choosing the less likely bay could improve the objective');
     return {lose,win};
   });
   obs.forEach((o,k)=>{
     const options=futures.map(({lose,win},spend)=>{
       const right=o.hit[spend],wrong=o.mass-right;
       return {pass:win.pass*right+lose.pass*wrong,score:win.score*right+lose.score*wrong,
        found:win.found*right+lose.found*wrong};
     });
     const buy=i!==0&&options.length>1&&prefer(options[1],options[0]);
     assert.equal(use(model,i,t,h,3-used,k),buy,`line ${L}, rule ${i}, ${key}, report ${k}`);
     const pick=options[+buy];
     result.policy.push(+buy);
     result.pass+=pick.pass;result.score+=pick.score;result.found+=pick.found;
     decisions++;
   });
   const reference=model.levels[i][t][4*h+3-used],D=denominator**BigInt(t);
   for(const attr of ['pass','score','found'])near(ratio(result[attr],D),reference[attr]);
   memo.set(key,result);states++;
   return result;
 }
 visit(0,0,0);
 return visit;
}
// Compute the mass where BOTH policies clear the line, recursively
// conditioning on the common boat and second call, including unused calls.
function both(line,meanPolicy,goalPolicy){
 const seen=new Map();
 function visit(n,p,u,r,v){
   if(n===12)return BigInt(p>=line&&r>=line);
   const key=[n,p,u,r,v].join('/');
   if(seen.has(key))return seen.get(key);
   const a=meanPolicy(n,p,u).policy,b=goalPolicy(n,r,v).policy;
   const transitions=new Map();
   obs.forEach((o,k)=>{
     for(const s of sides)for(const y of sides){
       const hitA=+((a[k]?o.second[s]:o.first)===y),hitB=+((b[k]?o.second[s]:o.first)===y);
       const id=8*a[k]+4*b[k]+2*hitA+hitB;
       transitions.set(id,(transitions.get(id)||0n)+o.raw[s][y]);
     }
   });
   let total=0n;
   for(const [id,w] of transitions){
     const x=id>>3,y=(id>>2)&1;
     total+=w*visit(n+1,p-5*x+100*((id>>1)&1),u+x,r-5*y+100*(id&1),v+y);
   }
   seen.set(key,total);
   return total;
 }
 return ratio(visit(0,0,0,0,0),denominator**12n);
}
const scores=[...new Set(range(13).flatMap(h=>modes.map(u=>100*h-5*u)))].sort((x,y)=>x-y);
const unique=new Map();
for(let limit=0;limit<=1200;limit++){
 const m=plan(limit),threshold=scores.find(x=>x>=limit);
 if(unique.has(threshold))assert.equal(m.levels,unique.get(threshold).levels);
 else unique.set(threshold,m);
}
assert.deepEqual([...unique.keys()],terminals);
const curve=[];
for(const [high,model] of unique){
 const {summary}=model;
 const policies=modes.map(i=>solve(model,i));
 for(const i of modes){
   const dist=finish(model,i),s=summary[i];
   near(sum(dist.map(x=>x.p)),1);
   near(sum(dist.map(x=>x.score*x.p)),s.score);
   near(sum(dist.filter(x=>x.score>=model.line).map(x=>x.p)),s.pass);
   assert(s.pass<=summary[3].pass+1e-10&&s.found<=summary[1].found+1e-10&&s.score<=summary[2].score+1e-10);
 }
 const shared=joint(model),jointPass=both(high,policies[2],policies[3]);
 near(jointPass,shared.both);near(shared.onlyMean+shared.both,summary[2].pass);
 near(shared.onlyGoal+shared.both,summary[3].pass);near(sum(Object.values(shared)),1);
 if(curve.length)for(const i of modes)assert(curve.at(-1).stats[i].pass>=summary[i].pass-1e-12);
 curve.push({low:model.line,high,stats:summary.map(({pass,score,found})=>({pass,score,found})),shared});
}
const gap=r=>100*(r.stats[3].pass-r.stats[2].pass);
const peak=curve.reduce((a,b)=>gap(a)>gap(b)?a:b);
assert.equal(peak.low,991);assert.equal(peak.high,995);
const examples=[];
for(const [b,line,expect] of [[example,1000,[1000,995,995,1000]],[example,995,[1000,995,995,995]],
 [reverse,995,[900,995,900,995]],[marathon,1090,[900,1085,1085,1090]]]){
 const m=plan(line),orders=auto(m,b),g=play(m,b,orders);
 assert.deepEqual(g.runs.map(x=>x.score),expect);
 examples.push({line,runs:g.runs,paid:orders.flatMap(([buy],i)=>buy?[i+1]:[])});
 for(const j of range(12)){
   const prefix=orders.slice(0,j),r=play(m,b,prefix).next;
   const alt=b.map((d,n)=>d.map((v,k)=>n<j||j===n&&k>0&&k<12?v:k<12?1-v:99-v));
   assert.deepEqual(r,play(m,alt,prefix).next);
   assert(r.call===null&&!('actual' in r||'y' in r));
   for(const i of [2,3])for(const buy of sides){
     if(buy&&!r.b)continue;
     const dist=finish(m,i,r.t,r.h,r.b,r.k,!!buy),s=buy?r.opts[i].buy:r.opts[i].skip;
     near(sum(dist.filter(a=>a.score>=line).map(a=>a.p)),s.pass);
     near(sum(dist.map(a=>a.p*a.score)),s.score);
   }
 }
}
for(const [task,b,L,n] of [[0,example,995,11],[1,reverse,995,12],[2,marathon,1090,12]]){
 const m=plan(L);assert(solved(task,m,b,play(m,b,auto(m,b,3,n))));
}
for(const j of range(100))for(const i of modes){
 const m=plan(j*12),b=seeded(j+4601),g=play(m,b,auto(m,b,i));
 assert.deepEqual(g.own,g.runs[i]);assert(g.own.uses<=3);
}
for(const v of [-1,1201,12.2,'995'])assert.throws(()=>plan(v));
const m=plan(1000);
for(const bad of [[[2,1]],[[1,0],[1,0],[1,0],[1,0]]])assert.throws(()=>play(m,example,bad));
assert.throws(()=>play(m,example,[[1,0],[1,0],[1,0]],true));
console.log(JSON.stringify({settings:1201,intervals:unique.size,states,decisions,
 peak:[peak.low,peak.high,gap(peak)],examples,curve},(k,v)=>typeof v==='number'?+v.toFixed(12):v,2));
