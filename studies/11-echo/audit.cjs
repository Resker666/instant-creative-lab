// Exact enumeration. Plans count sets of broadcasts, not orders or play times.
'use strict';
const {readFileSync}=require('node:fs');
const eq=require('node:assert/strict');
const src=readFileSync(__dirname+'/network.js','utf8');
const {people,all,nights,END,startGame,restore,choose,broadcast,advance,
 inspect,preview,reaction,story,result,pathsFrom,report}=new Function(src+
 '\nreturn {people,all,nights,END,startGame,restore,choose,broadcast,advance,'+
 'inspect,preview,reaction,story,result,pathsFrom,report}')();

const ferry=[3,2,1,0],short=[1,0,3,2];
for(const a of all){
 const b=ferry[a],c=short[a],d=(a+2)%4;
 eq.equal(people[a].ferry,b);
 const one=pathsFrom(a,1),two=pathsFrom(a,2);
 eq.deepEqual(one[b],[[a,b]]);
 eq.deepEqual(one[c],[[a,c]]);
 eq.deepEqual(one[d],[]);
 eq.deepEqual(two[d].slice().sort(),[[a,b,d],[a,c,d]].sort());
 eq.deepEqual(two[a],[[a]]);
 eq.deepEqual(pathsFrom(a,9),two);
}
function play(picks,plan=[],early=false){
 const state=startGame();
 picks.forEach((k,j)=>{
   eq.ok(choose(state,k));
   if(early&&plan.includes(j))eq.ok(broadcast(state,j));
 });
 eq.ok(advance(state));
 if(!early)for(const j of plan)eq.ok(broadcast(state,j));
 eq.ok(advance(state));
 eq.deepEqual(restore(JSON.parse(JSON.stringify(state))),state);
 return state;
}
function reject(){
 const fresh=startGame();
 eq.equal(restore(null),null);
 for(const patch of [{picks:[2]},{picks:[0,0,0,0,0,0,0]},{picks:['0']},{finished:true},{dawn:true},
   {picks:[0,1],air:[{id:1,tick:1}]},{picks:[0],air:[{id:0,tick:2}]},
   {picks:[0,1],air:[{id:0,tick:2},{id:0,tick:2}]},
   {picks:[0,1],air:[{id:1,tick:2},{id:0,tick:1}]}]){
   eq.equal(restore({...fresh,...patch}),null);
 }
 eq.equal(broadcast(fresh,0),false);eq.equal(advance(fresh),false);
 choose(fresh,1);choose(fresh,0);choose(fresh,1);
 const snapshot=JSON.stringify(fresh),hypothesis=preview(fresh,0);
 eq.equal(JSON.stringify(fresh),snapshot);
 eq.ok(broadcast(fresh,0));eq.deepEqual(inspect(fresh),hypothesis);
 eq.equal(broadcast(fresh,0),false);
 eq.ok(broadcast(fresh,1));eq.equal(broadcast(fresh,2),false);
 const done=play([0,0,1,0,1,1]);
 eq.equal(choose(done,1),false);eq.equal(broadcast(done,0),false);
 eq.equal(advance(done),false);eq.equal(preview(done,1),null);
}
reject();
const bin=()=>[0,0,0,0,0],plans=[[]];
for(let j=0;j<END;j++){
 plans.push([j]);
 for(let k=0;k<j;k++)plans.push([k,j]);
}
eq.equal(plans.length,22);
const counts={witnessOnly:bin(),allRoutesFull:bin(),noBroadcast:bin(),
 firstTwo:bin(),bestWithHindsight:bin(),exactlyTwo:bin(),allPlans:bin()};
let example=null,firstWin=null,lower=0,higher=0,same=0,unavoidableLosses=0;
function summary(d){
 return {scores:d.scores,crew:d.crew.map(i=>people[i].name),ending:result(d.crew.length)[0]};
}
for(let mask=0;mask<2**END;mask++){
 const picks=nights.map((_,j)=>(mask>>j)&1);
 const playing=startGame();
 for(const [j,k] of picks.entries()){
   choose(playing,k);
   const a=nights[j].witness,b=ferry[a],c=short[a],d=(a+2)%4;
   const m=report(playing,j);
   eq.equal(m[a].method,'亲历');eq.equal(m[b].method,'信船原文');
   eq.equal(m[c].method,'短波摘录');eq.equal(m[d].method,'未收到');
   eq.equal(m[d].value,0);eq.equal(m[d].arrived,null);
   if(j)eq.ok(report(playing,j-1).every(r=>r.heard));
 }
 const state=play(picks),live=inspect(state),alone=inspect(state,'alone'),whole=inspect(state,'whole');
 counts.noBroadcast[live.crew.length]++;
 counts.witnessOnly[alone.crew.length]++;
 counts.allRoutesFull[whole.crew.length]++;
 for(const i of all){
   eq.equal(alone.scores[i],nights.reduce((acc,n,j)=>acc+(n.witness===i?story(state,j).full[i]:0),0));
   eq.equal(whole.scores[i],nights.reduce((acc,n,j)=>acc+story(state,j).full[i],0));
 }
 let best=-1,bestPlan,bestData;
 for(const plan of plans){
   const late=play(picks,plan),early=play(picks,plan,true);
   const d=inspect(late),e=inspect(early);
   eq.deepEqual(e.scores,d.scores);
   eq.deepEqual(e.crew,d.crew);
   const manual=[0,0,0,0];
   for(const [j,n] of nights.entries())for(const i of all){
     const full=plan.includes(j)||n.witness===i||ferry[n.witness]===i;
     const opt=story(late,j),value=(full?opt.full:opt.brief)[i];
     manual[i]+=value;
     const row=d.stories[j][i];
     eq.equal(row.complete,full);
     eq.equal(row.value,value);
     eq.equal(row.arrived,j+((i+2)%4===n.witness?2:1));
     eq.equal(e.stories[j][i].arrived,plan.includes(j)?j+1:row.arrived);
     eq.ok(reaction(late,row)?.length>2);
   }
   eq.deepEqual(d.scores,manual);
   eq.deepEqual(d.crew,all.filter(i=>manual[i]>=2));
   const n=d.crew.length;
   counts.allPlans[n]++;
   if(plan.length===2){
     counts.exactlyTwo[n]++;
     if(n<live.crew.length)lower++;else if(n>live.crew.length)higher++;else same++;
     if(plan[0]===0&&plan[1]===1)counts.firstTwo[n]++;
   }
   if(n>best){best=n;bestPlan=plan;bestData=d}
 }
 counts.bestWithHindsight[best]++;
 if(best<3)unavoidableLosses++;
 if(!example&&best===4){
   example={choices:picks.map(x=>x+1),broadcastNights:bestPlan.map(j=>j+1),
    noBroadcast:summary(live),witnessOnly:summary(alone),allRoutesFull:summary(whole),withBroadcast:summary(bestData)};
 }
 if(!firstWin&&live.crew.length>=3)firstWin=picks.map(x=>x+1);
}
eq.ok(counts.allPlans.every(x=>x>0));eq.ok(example);
eq.equal(counts.allPlans.reduce((a,b)=>a+b),1408);
eq.equal(higher+same+lower,960);
console.log(JSON.stringify({
 decisionSequences:64,broadcastSetsPerSequence:plans.length,distinctPlans:1408,
 scoreAgreement:'All plans tested with immediate and dawn broadcasts. Same final scores and crew.',
 histogramKey:'Index = number of volunteers (0 to 4). Each sequence counts once except exactlyTwo and allPlans.',
 counts,twoBroadcastsVsNone:{more:higher,equal:same,fewer:lower},unavoidableLosses,
 exampleKey:'Choices and night numbers start at 1. Ties favour the first best set in the enumeration.',
 example,firstWinWithoutBroadcast:firstWin
},null,2));
