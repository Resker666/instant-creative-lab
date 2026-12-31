// Independent finite audit: list every feasible sample as an eight-bit subset.
// Compare expected costs of alternative manifests from the port's actual ledgers.
const fs=require('node:fs'),assert=require('node:assert/strict');
const api=new Function(fs.readFileSync(__dirname+'/customs.js','utf8')+
 '\nreturn {policy,choice,resolve,stability,tickets,distribution,bounds,missions,schedule}')();
const {policy,choice,resolve,stability,tickets,distribution,bounds,missions,schedule}=api;
const fleet=[0,1,2,3,4,5,6,7],crew=[1,2,3,5,6,7];
const list=n=>Array.from({length:n},(_,j)=>j);
const set=x=>fleet.filter(i=>x&(1<<i));
const lists=list(64).map(m=>17|((m&7)<<1)|((m>>3)<<5));
const counts={policies:0,starts:0,comparisons:0,steps:0,draws:0,schedules:0};
const near=(x,y)=>assert(Math.abs(x-y)<1e-9);
function samples(slots){
 return lists.map(red=>{
   const n=set(red).length,k=Math.min(n,slots);
   const options=list(256).filter(x=>(red&x)===x&&set(x).length===k);
   const checks=fleet.map(i=>options.reduce((num,x)=>num+((x>>i)&1),0));
   const trials=options.map(x=>{
     const checked=set(x),caught=checked.filter(i=>i!==0&&i!==4);
     return {checked,caught,normal:(8-n)*14,back:caught.length*14};
   });
   return {n,k,duration:18+n+k,checks,trials};
 });
}
function inspect(p,samples){
 return samples.map(({n,k,duration,checks,trials},m)=>{
   const draws=tickets(p,m),seen=new Map(draws.map(d=>[d.checked.join(','),d])),dist=new Map();
   assert.equal(seen.size,trials.length);assert.equal(draws.length,trials.length);
   let revenue=0,hits=0;
   for(const t of trials){
     const h=t.caught.length,fines=h*p.fine,paid=t.normal+t.back+fines;
     assert.deepEqual(seen.get(t.checked.join(',')),{...t,fines,paid});
     if(!dist.has(h))dist.set(h,{hits:h,ways:0,total:trials.length,paid});
     dist.get(h).ways++;
     revenue+=paid;hits+=h;counts.draws++;
   }
   assert.deepEqual([...dist.values()].sort((a,b)=>a.hits-b.hits),distribution(p,m));
   const fee=crew.map(i=>lists[m]&(1<<i)?checks[i]*(14+p.fine)*840/trials.length:14*840);
   return {n,k,duration,fee,revenue:revenue/trials.length,hits:hits/trials.length};
 });
}
function verify(p,bills){
 const refs=bills.map((bill,m)=>{
   let next=null,best=-1,strict=true,dominant=true;
   for(let j=0;j<6;j++){
     const i=crew[j],time=p.mixed?[1,4,2,1,4,2][j]:1,flag=1<<j;
     const honest=bills[m&~flag],falseBill=bills[m|flag];
     const diff=(honest.duration-falseBill.duration)*time*840+honest.fee[j]-falseBill.fee[j];
     const c=choice(p,m,i),wants=diff>0||(diff===0&&p.hold&&!!(m&flag));
     assert.equal(diff,c.top*(840/c.n));assert.equal(c.n,falseBill.n);
     assert.equal(c.extra,falseBill.duration-honest.duration);assert.equal(c.sample,falseBill.k);
     assert.equal(c.isFalse,!!(m&flag));assert.equal(c.wants,wants);
     if(diff===0)strict=false;
     if(diff>=0)dominant=false;
     if(wants!==!!(m&flag)&&Math.abs(diff)>best){next=i;best=Math.abs(diff)}
     counts.comparisons++;
   }
   return {next,strict,dominant};
 });
 const ends=[];
 for(const start of list(64)){
   const r=resolve(p,start),seen=new Set();
   let m=start;
   for(const entry of r.trace){
     assert(!seen.has(m));seen.add(m);assert.equal(entry.m,m);
     const i=refs[m].next;assert.equal(entry.next?.i??null,i);
     if(i===null)break;
     m^=1<<crew.indexOf(i);counts.steps++;
   }
   const b=bills[m];
   assert.equal(r.trace.length,seen.size);assert.equal(refs[m].next,null);
   assert.equal(r.m,m);assert.equal(r.n,b.n);assert.equal(r.fakes,b.n-2);
   assert.equal(r.minutes,b.duration);assert.equal(r.draw,b.k);
   assert.equal(r.late,Math.max(0,b.duration-22));near(r.hits,b.hits);near(r.revenue,b.revenue);
   ends.push(m);counts.starts++;
 }
 const fixed=list(64).filter(m=>refs[m].next===null).map(m=>({
   m,fakes:bills[m].n-2,basin:ends.filter(x=>x===m).length,strict:refs[m].strict
 }));
 const honest=ends.filter(x=>x===0).length;
 assert.deepEqual(stability(p),{fixed,honest,clean:bills[ends[0]].n-2,crowd:bills[ends[63]].n-2});
 counts.policies++;
 return {first:ends[0]===0,clear:ends[63]===0,strict:refs.every(x=>x.dominant)};
}
const sets=[false,true].flatMap(hold=>[false,true].map(mixed=>({hold,mixed,bounds:[]})));
for(const slots of list(9)){
 const s=samples(slots);
 for(const x of sets)x.bounds.push({slots,first:null,clear:null,strict:null});
 for(const fine of list(49)){
   const bills=inspect({slots,fine},s);
   for(const x of sets){
     const result=verify(policy(slots,fine,x.hold,x.mixed),bills);
     for(const k of Object.keys(result))if(result[k])x.bounds[slots][k]??=fine;
   }
 }
}
for(const x of sets)assert.deepEqual(x.bounds,bounds(policy(2,12,x.hold,x.mixed)));
const shifts=missions.map((task,id)=>{
 const wins=[];
 for(let a=0;a<9**4;a++){
   const seats=a.toString(9).padStart(4,'0').split('').map(Number);
   const r=schedule(id,seats);
   let m=63,on=0;
   seats.forEach((k,j)=>{
     const row=resolve(policy(k,task.fines[j],task.hold,false),m);
     assert.deepEqual(r.days[j],{start:m,m:row.m,fakes:row.fakes,minutes:row.minutes,draw:row.draw,late:row.late});
     m=row.m;on+=+(row.minutes<=22);
   });
   const cost=seats.reduce((v,x)=>v+x,0);assert.equal(r.on,on);assert.equal(r.cost,cost);
   assert.equal(r.win,cost<=task.budget&&on===4);
   if(r.win)wins.push(seats);counts.schedules++;
 }
 assert.equal(wins.length,1);
 return {...task,solution:wins[0],result:schedule(id,wins[0])};
});
assert.deepEqual(shifts.map(r=>r.solution),[[4,2,2,2],[5,2,2,2],[2,3,1,2]]);
const p=policy(),sample=resolve(p,3),dist=distribution(p,63);
assert.deepEqual(dist.map(v=>v.ways),[1,12,15]);
assert.deepEqual([sample.m,sample.hits,sample.revenue,sample.late],[63,1.5,39,6]);
assert.equal(stability(p).honest,7);
assert.deepEqual(sets[0].bounds[2],{slots:2,first:6,clear:38,strict:39});
assert.equal(sets[1].bounds[2].clear,26);
assert.equal(sets[2].bounds[2].clear,39);
assert.throws(()=>resolve(policy(-1),0));assert.throws(()=>resolve(policy(),64));
assert.throws(()=>schedule(1,[0,0,0,9]));
console.log(JSON.stringify({counts,sets,examples:[0,1,3,63].map(m=>resolve(p,m)),dist,shifts},null,2));
