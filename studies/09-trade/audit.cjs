const fs=require('node:fs'),assert=require('node:assert/strict');
const api=new Function(fs.readFileSync(__dirname+'/trade.js','utf8')+
 '\nreturn {DAY,START,ports,world,forecast,valid,totals,offers,book,step,free,incoming,capacity,routine,shifts,meals};')();
const {DAY,START,ports,world,forecast,valid,totals,offers,book,step,free,incoming,capacity,routine,shifts,meals}=api;
const w=world(9);
assert(valid(w));
const order=offers(w,0)[0],before=free(w,order.good);
assert(book(w,0,order));
assert(!book(w,0,order));
const contested=world(9);
// A rival books this exact route first. A stale click cannot change stock or divert Red Sail.
for(let t=0;t<DAY;t++){
 // Stop at the first delivery before another dispatch.
 if(contested.fleet[1].rest){contested.fleet[1].rest=0;break}
 step(contested);
}
const conflict=offers(contested,0).find(q=>offers(contested,1).some(r=>r.good===q.good&&r.to===q.to));
assert(conflict&&book(contested,1,conflict));
const booked=JSON.stringify(contested);
assert(!book(contested,0,conflict));
assert.equal(JSON.stringify(contested),booked);
assert.equal(free(w,order.good),before-order.n);
assert.equal(incoming(w,order.to,order.good),order.n);
step(w);
const clone=JSON.parse(JSON.stringify(w));
for(let i=0;i<DAY*2;i++){step(w);step(clone)}
assert.equal(w.money,order.reward);
assert.deepEqual(w,clone);
for(const t of shifts)assert.equal(routine(1,0,t),'烘焙');
for(const t of meals)assert.equal(routine(2,1,t),'领用物资');
assert.equal(routine(0,2,DAY-1),'安睡');

const scenarios=48,days=14;
function freshReport(){
 return {requested:0,supplied:0,missing:0,voyages:[0,0,0],boxes:[0,0,0],perPortMiss:[0,0,0,0]};
}
function include(report,w){
 const {hit,miss,demand}=totals(w);
 assert.equal(demand,28*days);
 report.requested+=demand;report.supplied+=hit;report.missing+=miss;
 w.people.forEach((p,i)=>report.perPortMiss[i]+=p.miss);
 w.fleet.forEach((s,i)=>{report.voyages[i]+=s.count;report.boxes[i]+=s.units});
}
const passive=freshReport(),assisted=freshReport(),nearby=freshReport(),pairs=[];
for(let seed=101;seed<101+scenarios;seed++){
 const reference=world(seed),player=world(seed),short=world(seed);
 player.auto=true;short.auto=true;short.nearest=true;
 assert.equal(offers(reference,0).length,offers(player,0).length);
 for(let j=0;j<DAY*days;j++){
   for(const w of [reference,player,short]){
     step(w);
     assert(valid(w));
     // Each shipment has one buyer and cannot reserve the same goods twice.
     const active=w.fleet.map(s=>s.job).filter(Boolean);
     assert.equal(new Set(active.map(q=>q.good+'-'+q.to)).size,active.length);
     assert(w.stock.every((row,p)=>ports[p].needs.every(g=>row[g]+incoming(w,p,g)<=4)));
   }
   assert.equal(forecast(reference).name,forecast(player).name);
   assert.equal(forecast(short).name,forecast(player).name);
 }
 assert.equal(capacity(player,0),3);
 assert.equal(reference.money,0);
 assert(reference.fleet[1].count>0&&reference.fleet[2].count>0);
 include(passive,reference);include(assisted,player);include(nearby,short);
 pairs.push({seed,idleMiss:totals(reference).miss,autoMiss:totals(player).miss,shortMiss:totals(short).miss});
}
for(const a of [passive,assisted,nearby])a.fillPercent=+(a.supplied*100/a.requested).toFixed(2);
console.log(JSON.stringify({scenarios,days,steps:scenarios*days*DAY*3,passive,assisted,nearby,
 urgencyBetter:pairs.filter(p=>p.shortMiss>p.autoMiss).length,
 urgencyTied:pairs.filter(p=>p.shortMiss===p.autoMiss).length,
 improved:pairs.filter(p=>p.idleMiss>p.autoMiss).length,
 ties:pairs.filter(p=>p.idleMiss===p.autoMiss).length,pairs},null,2));
