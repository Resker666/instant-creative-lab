// Independent enumeration by adding each island to an existing or new station.
// No symmetry reduction in the reference search over paid checks.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {schedule,board,record,automatic,candidates,evidence,census,rules,totals,shapes}=
 new Function(fs.readFileSync(__dirname+'/sources.js','utf8')+
 ';return {schedule,board,record,automatic,candidates,evidence,census,rules,totals,shapes}')();

const byType=new Map();
function partition(i,blocks){
 if(i===9){
   if(blocks.some(s=>s.length%2===0))return;
   const id=blocks.map(s=>s.length).sort((a,b)=>b-a).join('+');
   if(!byType.has(id))byType.set(id,[]);
   byType.get(id).push(blocks.map(s=>s.slice()));
   return;
 }
 for(const block of blocks){
   block.push(i);partition(i+1,blocks);block.pop();
 }
 blocks.push([i]);partition(i+1,blocks);blocks.pop();
}
partition(0,[]);
const mask=xs=>xs.reduce((s,i)=>s+2**i,0);
const encode=groups=>groups.map(mask).join(',');
let groupings=0;
for(const {key,layouts} of shapes){
 assert.deepEqual(new Set(byType.get(key).map(encode)),new Set(layouts.map(gs=>gs.join(','))));
 groupings+=layouts.length;
}
assert.equal(shapes.length,byType.size);
assert.equal(groupings,1872);
let decisions=0,probes=0;
// Evaluate all directions and all admissible checks at a public history.
function search(rows,depth){
 decisions++;
 let east=0,west=0;
 for(const r of rows){east+=r.e;west+=r.w}
 const n=east+west;
 const opt={value:Math.max((east-west)*10,(west-east)*10),spent:0,wins:Math.max(east,west),target:null};
 if(!depth||rows.length===1)return opt;
 const options=[];
 for(let i=0;i<9;i++){
   const answers=new Map();
   for(const row of rows){
     const group=row.owner[i];
     if(!answers.has(group))answers.set(group,[]);
     answers.get(group).push(row);
   }
   if(answers.size<2)continue;
   probes++;
   const item={value:-n,spent:n,wins:0,target:i};
   for(const set of answers.values()){
     const next=search(set,depth-1);
     item.value+=next.value;item.spent+=next.spent;item.wins+=next.wins;
   }
   options.push(item);
 }
 // Equal-value ties go to stopping, then west checks, then smaller IDs.
 options.sort((a,b)=>Number(rows[0].reports[a.target])-Number(rows[0].reports[b.target])||a.target-b.target);
 for(const item of options)if(item.value>opt.value)Object.assign(opt,item);
 return opt;
}
function audit(rate){
 const observed=Array.from({length:512},()=>[]),p=rate/10;
 const out=rules.map(()=>({wins:0,spent:0}));
 let total=0,worlds=0;
 const profiles=[];
 for(const [key,assignments] of byType){
   let mass=0,raw=0,source=0;
   for(const stations of assignments){
     const owner=Array(9);
     for(const gs of stations)for(const i of gs)owner[i]=mask(gs);
     for(let signals=0;signals<2**stations.length;signals++){
       const dirs=stations.map((_,i)=>Boolean(signals&(1<<i)));
       const reports=Array(9);
       stations.forEach((gs,i)=>gs.forEach(j=>reports[j]=dirs[i]));
       const east=reports.reduce((s,v,i)=>s+(v?2**i:0),0);
       const row={owner,reports,groups:stations.map(mask),e:0,w:0};
       for(const truth of [false,true]){
         let weight=2520/assignments.length;
         for(let i=0;i<9;i++)weight*=i>=dirs.length?10:dirs[i]===truth?p:10-p;
         row[truth?'e':'w']=weight;
         if(reports.filter(x=>x===truth).length>=5)raw+=weight;
         if(dirs.filter(x=>x===truth).length>stations.length/2)source+=weight;
         mass+=weight;worlds++;
       }
       observed[east].push(row);
     }
   }
   assert.equal(mass,5040000000000);
   profiles.push({key,mass,raw,source});out[0].wins+=raw;out[3].wins+=source;total+=mass;
 }
 const voteTable=[];
 for(let east=0;east<512;east++){
   const rows=observed[east],a=evidence(east,rate,[]);
   // The two generators visit partitions in different orders.
   const reference=new Map(rows.map(r=>[r.groups.join(','),r]));
   assert.equal(a.rows.length,reference.size);
   for(const r of a.rows){
     const item=reference.get(r.groups.join(','));
     assert.equal(item.e,r.e);assert.equal(item.w,r.w);
   }
   const best=search(rows,2);
   for(const key of ['value','spent','wins','target'])assert.equal(a[key],best[key]);
   out[1].wins+=Math.max(a.e,a.w);
   out[2].wins+=best.wins;out[2].spent+=best.spent;
   if(((east+1)&east)===0){
     voteTable.push({east:rows[0].reports.filter(Boolean).length,possible:rows.length,
       probabilityEast:a.e/a.mass,direct:a.stop/a.mass,optimal:a.value/a.mass});
   }
 }
 const calculated=census(rate);
 for(const s of profiles)assert.deepEqual(calculated.profiles.find(r=>r.key===s.key),s);
 for(const r of out)r.value=10*(2*r.wins-total)-r.spent;
 assert.deepEqual(calculated.results,out);assert.equal(calculated.total,total);
 assert.equal(worlds,97476);
 return {rate,worlds,voteTable,outcomes:out.map((r,i)=>({rule:rules[i],accuracy:r.wins/total,
   meanCost:r.spent/total,meanScore:r.value/total})),profiles:calculated.profiles.map(r=>({
   key:r.key,placements:byType.get(r.key).length,raw:r.raw/r.mass,bySource:r.source/r.mass}))};
}
const rates=[60,70,80,90].map(audit);
const examples=[[2789,70],[4,70],[57,90]].map(([seed,rate])=>{
 const deck=schedule(seed,rate);
 assert.deepEqual(deck,schedule(seed,rate));
 const result=rules.map((_,i)=>{
   const log=deck.map(d=>automatic(d,rate,i));
   for(const [j,r] of log.entries()){
     const {truth,groups,east}=deck[j];
     assert.equal(r.score,(r.choice===truth?10:-10)-r.checks.length);
     const v=board(deck[j],rate,r.checks);
     assert.deepEqual(v,board({truth:-truth,groups,east},rate,r.checks));
     for(const other of v.rows){
       assert.deepEqual(other.groups.filter(g=>v.known.includes(g)).sort(),v.known.slice().sort());
     }
   }
   return totals(log);
 });
 const initial=board(deck[0],rate,[]),after=board(deck[0],rate,[0]);
 return {seed,rate,deck,result,eastBefore:initial.e/initial.mass,eastAfterCheckingFirst:after.e/after.mass};
});
const [a,b]=examples;
assert.equal(a.deck[0].east,72);
assert.deepEqual(board(a.deck[0],70,[]),board(b.deck[0],70,[]));
assert.equal(a.eastAfterCheckingFirst,.7);
assert.equal(a.result[2].score,35);assert.equal(b.result[0].score,60);
assert.throws(()=>schedule(0,70));assert.throws(()=>schedule(10000,70));assert.throws(()=>schedule(1,71));
assert.throws(()=>board(a.deck[0],70,[3]));assert.throws(()=>board(a.deck[0],70,[0,1]));
assert.throws(()=>record(a.deck[0],[0],0));assert.throws(()=>board(b.deck[0],70,[0,1,2]));
assert.throws(()=>candidates(72,70,[511]));
console.log(JSON.stringify({checks:{groupings,worldsPerRate:97476,decisions,probes},rates,examples},null,2));
