// Exercise the same engine embedded in the game, with separate inventory accounting.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const m=new Function(fs.readFileSync(path.join(__dirname,'model.js'),'utf8')+
 ';return {tools,initial,advance,run,preserve,summary,know,value,randomAt,pairs,ports,ids,harbors,rescue}')();
const {tools,advance,run,preserve,summary,know,value,pairs,ports,ids}=m;
const counts={runs:0,turns:0,islandTurns:0,deliveries:0,lineageEdges:0,handovers:0};
const add=(a,b)=>a+b;
function audit(log){
 counts.runs++;
 const seed=log[0].seed;
 let total=0,ships=0,wasted=0,combined=0,forgotten=0;
 const history=new Map(),discovered=new Set();
 const tests=ports.map(()=>new Set());
 let prev=ports.map(()=>new Map());
 assert.equal(log.length,13);
 for(let day=1;day<=12;day++){
   const s=log[day],relay=day===6||day===12;
   assert.equal(s.day,day);
   counts.turns++;
   const working=prev.map(list=>new Map(list));
   const pending=new Set();
   function acquire(i,k,type,roots){
     const key=[day,i,k].join('-');
     const item=s.events.find(x=>x.id===key);
     assert(item&&!history.has(key)&&!working[i].has(k));
     assert.equal(item.type,type);assert.equal(item.i,i);assert.equal(item.day,day);assert.equal(item.k,k);
     assert.deepEqual(item.roots,roots);
     for(const id of roots){
       assert(history.get(id).day<day);counts.lineageEdges++;
     }
     pending.add(key);history.set(key,item);discovered.add(k);
     working[i].set(k,item);
   }
   for(const i of ports){
     counts.islandTurns++;
     const w=s.work[i],before=prev[i];
     const can=[6,7,8].filter(k=>!before.has(k)&&tools[k].needs.every(b=>before.has(b)));
     if(w.p===null){
       assert(can.includes(w.k));assert(!w.directed);
       assert.equal(value(seed,i,w.k),Math.max(...can.map(k=>value(seed,i,k))));
       acquire(i,w.k,'combine',tools[w.k].needs.map(j=>before.get(j).id));combined++;
     }else{
       assert(w.directed||!can.length);
       assert(!tests[i].has(w.p));
       tests[i].add(w.p);
       const k=tools.findIndex(t=>t.pair&&t.pair.join()==pairs[w.p].join());
       assert.equal(w.k,k);
       if(k>=0)acquire(i,k,'trial',[]);
     }
   }
   if(s.route){
     const {from,to,k}=s.route;
     assert(from!==to&&prev[from].has(k)&&!prev[to].has(k));
     assert.equal(s.duplicate,working[to].has(k));ships++;
     if(s.duplicate)wasted++;
     else{
       acquire(to,k,'mail',[prev[from].get(k).id]);
       assert.equal(working[to].get(k).from,from);counts.deliveries++;
     }
   }else assert(!s.duplicate);
   assert.equal(pending.size,s.events.length);
   const dropped=[];
   let gain=0;
   for(const i of ports){
     const list=[...working[i].values()];
     const order=x=>10000*value(seed,i,x.k)-100*x.day-x.k;
     list.sort((a,b)=>order(b)-order(a));
     gain+=list.map(x=>value(seed,i,x.k)).reduce(add,0);
     if(relay){
       if(s.pin?.i===i){
         const idx=list.findIndex(x=>x.k===s.pin.k);
         assert(idx>=3);list.splice(2,0,list.splice(idx,1)[0]);
       }
       dropped.push(...list.splice(3));tests[i].clear();
     }else assert(!s.pin);
     assert.deepEqual([...tests[i]],s.tried[i]);
     assert.deepEqual(s.stock[i],list);
     working[i]=new Map(list.map(x=>[x.k,x]));
   }
   if(relay)counts.handovers++;
   assert.deepEqual(s.lost,dropped);forgotten+=dropped.length;
   prev=working;total+=gain;
   assert.equal(s.gain,gain);assert.equal(s.credit,total);
 }
 const held=ids.filter(k=>prev.some(l=>l.has(k)));
 const stats={found:discovered.size,live:held.length,complex:held.filter(k=>k>=6).length,
   extinct:discovered.size-held.length,credit:total,ships,duplicates:wasted,combined,forgotten};
 assert.deepEqual(summary(log),stats);
 return stats;
}
const n=128,groups={solo:[],random:[],combine:[],retain:[],retainAndRescue:[]};
let exceptions=0;
for(let seed=901;seed<901+n;seed++){
 const logs=[0,1,2,3].map(m=>run(seed,[],m));
 logs.push(preserve(seed));
 Object.values(groups).forEach((group,j)=>{
   const log=logs[j];
   group.push(audit(log));
   assert.deepEqual(log[1],logs[0][1]);
   if(j<4)assert.deepEqual(log[2].work,logs[0][2].work);
   if(!j)assert.equal(summary(log).ships,0);
   if(j===4){
     for(const d of [6,12]){
       const s=log[d],baseline=advance(log[d-1]);
       assert.deepEqual(s.events,baseline.events);
       assert.equal(s.credit,baseline.credit);
       assert.equal(know(s).length,know(baseline).length+Number(Boolean(s.pin)));
       if(s.pin)exceptions++;
     }
   }
 });
}
const totals=Object.fromEntries(Object.entries(groups).map(([name,list])=>[name,{
 ...Object.fromEntries(Object.keys(list[0]).map(k=>[k,list.map(v=>v[k]).reduce(add,0)])),
 allNine:list.filter(v=>v.live===9).length
}]));
function paired(x,y,k){
 const delta=groups[x].map((row,i)=>row[k]-groups[y][i][k]);
 return {higher:delta.filter(v=>v>0).length,equal:delta.filter(v=>!v).length,lower:delta.filter(v=>v<0).length};
}
const sample=run(8),preserved=preserve(8);
assert.equal(sample[2].events.find(x=>x.type==='mail').k,0);
assert.deepEqual(sample[3].events.find(x=>x.k===6).roots,['2-3-0','1-3-2']);
assert(!know(sample[6]).includes(3)&&know(sample[7]).includes(3)&&!know(sample[12]).includes(3));
assert.equal(summary(preserved).live,9);
assert.throws(()=>advance(sample[0],{route:{from:0,to:1,k:1}}));
assert.throws(()=>advance(sample[0],{pin:{i:1,k:1}}));
assert.throws(()=>advance(sample[1],{guide:{i:0,p:4}}));
assert.throws(()=>advance(sample[12]));
const output={calendars:n,seeds:[901,1028],counts,exceptions,totals,
 liveCombineVsSolo:paired('combine','solo','live'),creditCombineVsSolo:paired('combine','solo','credit'),
 liveRetainVsSolo:paired('retain','solo','live'),liveRescueVsRetain:paired('retainAndRescue','retain','live'),
 creditRescueVsRetain:paired('retainAndRescue','retain','credit'),
 example8:{retain:summary(sample),retainAndRescue:summary(preserved),pins:preserved.filter(x=>x.pin).map(x=>x.pin)}};
console.log(JSON.stringify(output,null,2));
