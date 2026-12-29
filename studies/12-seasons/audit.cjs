// Reconcile independent household records, trade flows and island balances.
'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(__dirname+'/world.js','utf8');
const {replay,totals,forecast,home}=new Function(source+';return {replay,totals,forecast,home}')();
const scenarios={
 market:Array(48).fill(0),aid:Array(48).fill(1),local:Array(48).fill(2),
 winter:[...Array(36).fill(0),...Array(12).fill(1)]
};
const keys=['lost','fed','moves','builds','trades','gifts','bids'];
const sum=ns=>ns.reduce((a,b)=>a+b,0);
const count=(w,kind)=>w.events.filter(e=>e.type===kind).length;
const integer=x=>Number.isInteger(x)&&x>=0;
const ledger=w=>w.ports.flatMap(p=>p.families.map(f=>({...f,port:p.id}))).sort((a,b)=>a.id-b.id);
const check=(seed,plan,h)=>{
 assert.equal(h.length,49);
 assert.deepEqual(ledger(h[0]).map(f=>f.id),Array.from({length:24},(_,i)=>i));
 let fed=0,wood=0,grain=0,lumber=0,gifts=0,trades=0,bids=0,moves=0;
 const links=Array.from({length:4},()=>Array(4).fill(0));
 for(let day=1;day<=48;day++){
   const w=h[day],prev=h[day-1],after=ledger(w),before=ledger(prev);
   assert.equal(w.day,day);assert.equal(w.weather,forecast(seed,day));
   assert.equal(w.policy,plan[day-1]);assert.equal(after.length,24);
   if(w.policy===2)assert.equal(w.ships.length,0);
   const balance=prev.ports.map(({cash,grain,wood})=>({cash,grain,wood}));
   for(const item of w.ships){
     const {from,to,k,qty,cost}=item;
     assert.notEqual(from,to);assert.ok(['grain','wood'].includes(k));
     assert.ok(integer(qty)&&qty>0&&qty<=4&&[0,1,2,3].includes(cost/qty));
     if(cost)trades++;
     else{assert.equal(w.policy,1);assert.equal(k,'grain');gifts+=qty}
     balance[from][k]-=qty;balance[to][k]+=qty;
     balance[from].cash+=cost;balance[to].cash-=cost;
     links[from][to]+=qty;
   }
   assert.deepEqual(w.links,links);
   assert.equal(w.sales,trades);assert.equal(w.gifts,gifts);
   assert.equal(w.ships.length,count(w,'gift')+count(w,'trade'));
   bids+=count(w,'bid');assert.equal(w.conflicts,bids);
   let moved=0;
   for(const [id,f] of after.entries()){
     const old=before[id];
     assert.equal(f.id,id);
     const absent=Number(f.hungry>0);
     fed+=1-absent;
     assert.equal(f.hungry,absent?old.hungry+1:0);
     const window=((old.miss<<1)+absent)&7;
     if(f.port!==old.port){
       moved++;moves++;
       assert.ok([3,5,6,7].includes(window));assert.ok(old.rest<=1);
       assert.equal(f.rest,5);assert.equal(f.miss,0);
       assert.ok(w.events.some(e=>e.type==='move'&&e.text.startsWith(home(id))&&e.i===old.port&&e.j===f.port));
     }else{
       assert.equal(f.rest,Math.max(0,old.rest-1));assert.equal(f.miss,window);
     }
   }
   assert.equal(w.moves,moves);assert.equal(count(w,'move'),moved);
   for(const p of w.ports){
     const old=prev.ports[p.id],b=balance[p.id];
     const n=old.families.length,missing=old.families.filter(f=>after[f.id].hungry).length;
     assert.equal(p.missing,missing);assert.equal(p.lost,old.lost+missing);
     assert.equal(p.jobs,Math.max(2,n-Math.floor(old.families.filter(f=>f.hungry).length/2)));
     assert.ok(integer(p.work)&&p.work<=p.jobs);
     assert.ok(p.families.length>=3&&p.families.length<=7+2*p.houses);
     const buildings=['fields','yard','houses'].map(k=>{
       assert.ok(integer(p[k])&&p[k]<=2&&p[k]>=old[k]);return p[k]-old[k];
     });
     assert.ok(sum(buildings)<=1);
     const cost=buildings[0]*7+buildings[1]*5+buildings[2]*6;
     wood+=cost;grain+=p.foodMade;lumber+=p.woodMade;
     assert.ok([p.grain,p.wood,p.cash,p.foodMade,p.woodMade].every(integer));
     assert.equal(p.grain,b.grain+p.foodMade-(n-missing));
     assert.equal(p.wood,b.wood+p.woodMade-cost);
     assert.equal(p.cash,b.cash);
   }
   assert.deepEqual(w.produced,[grain,lumber]);assert.deepEqual(w.used,[fed,wood]);
   assert.equal(sum(w.ports.map(p=>p.cash)),72);
   assert.equal(totals(w).lost+fed,day*24);
 }
};
for(const pair of [[0,[]],[10000,[]],[1,[3]],[1,['1']],[1,Array(49).fill(0)],[1,null]])
 assert.equal(replay(...pair),null);
const trials=Object.keys(scenarios),start=1201,end=1328,N=end-start+1;
const summary=Object.fromEntries(trials.map(k=>[k,Object.fromEntries(keys.map(f=>[f,0]))]));
const pairs={},examples={};
for(const k of trials.slice(1))pairs[k]={fewer:0,equal:0,more:0};
const hist=(seed,verify)=>{
 const runs={};
 for(const [key,plan] of Object.entries(scenarios)){
   const h=replay(seed,plan);runs[key]=h;
   if(verify){
     check(seed,plan,h);
     assert.deepEqual(replay(seed,plan).map(totals),h.map(totals));
     const info=totals(h[48]);
     for(const f of keys)summary[key][f]+=info[f];
     if(key!=='market'){
       const delta=info.lost-totals(runs.market[48]).lost;
       const label=delta<0?'fewer':delta>0?'more':'equal';
       pairs[key][label]++;
       if(key==='aid'&&!examples[label])examples[label]={seed,market:totals(runs.market[48]).lost,aid:info.lost};
       assert.deepEqual(h.map(w=>w.weather),runs.market.map(w=>w.weather));
     }
   }
 }
 assert.deepEqual(runs.market.slice(0,37),runs.winter.slice(0,37));
 return Object.fromEntries(trials.map(k=>[k,totals(runs[k][48])]));
};
for(let seed=start;seed<=end;seed++)hist(seed,true);
const demo=hist(190,false);
assert.equal(demo.market.lost,20);assert.equal(demo.winter.lost,0);
const report={seedRange:[start,end],calendars:N,daysPerYear:48,productionDaysVerified:N*48*4,
  households:24,mealsNeededPerPolicy:N*48*24,
  scenarios:{market:'market only',aid:'market and emergency gifts',local:'no trade or gifts, migration allowed',
    winter:'market through day 36, then market with gifts'},
  totals:summary,lostVsMarket:pairs,aidExamples:examples,illustrativeCalendar190:demo};
console.log(JSON.stringify(report,null,2));
