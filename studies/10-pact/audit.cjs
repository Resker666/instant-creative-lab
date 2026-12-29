// Game-state tests. No DOM, network or simulation of human preferences.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/story.js','utf8');
const {cast,NIGHTS,ids,fresh,decide,remember,depart,next,restore,meeting,progressOnly,closing,helperFor,item}=
 new Function(src+'\nreturn {cast,NIGHTS,ids,fresh,decide,remember,depart,next,restore,meeting,progressOnly,closing,helperFor,item}')();
const stats={pairs:{refusalVsMiss:0,keptVsLateFirst:0,keptVsLateSecond:0},
 matchedProgress:0,meetingChanged:0,controlChanged:0,unrelatedChanged:0,
 helperTrials:0,replays:0,endings:[],paths:0};
function replay(s){
 const restored=restore(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(restored,s);
 assert.deepEqual(remember(restored),remember(s));
 stats.replays++;
 return restored;
}
function day(s,pledged=[],route=pledged,declined=[]){
 for(const i of pledged)assert(decide(s,i,1));
 for(const i of declined)assert(decide(s,i,2));
 replay(s);assert(depart(s,route));assert(!depart(s,route));replay(s);
 assert(next(s));assert(!next(s));replay(s);
}
function pair(label,a,b,i,left,right){
 const m=remember(a),n=remember(b);
 assert.equal(a.days.length,b.days.length);
 assert.equal(m[i].stage,n[i].stage);
 const l=meeting(i,m[i]),r=meeting(i,n[i]);
 assert.equal(l.state,left);assert.equal(r.state,right);
 stats.pairs[label]++;stats.matchedProgress++;
 if(l.speech!==r.speech)stats.meetingChanged++;
 if(JSON.stringify(progressOnly(i,m[i]))!==JSON.stringify(progressOnly(i,n[i])))stats.controlChanged++;
 for(const j of ids)if(j!==i){
   if(JSON.stringify(m[j])!==JSON.stringify(n[j]))stats.unrelatedChanged++;
 }
}
function until(d){
 const s=fresh();while(s.days.length<d-1)day(s);return s;
}
// Read the next evening's behaviour before the 7th departure.
for(const i of ids){
 for(let d=1;d<=6;d++){
   const a=until(d),b=until(d);
   day(a,[],[],[i]);day(b,[i],[]);
   pair('refusalVsMiss',a,b,i,'supply','repair');
   const m=remember(b)[i];
   assert.equal(m.debt.day,d);
   assert(meeting(i,m).speech.includes('第 '+d+' 晚'));
   assert(meeting(i,m).speech.includes(cast[i].items[0]));
   assert(!decide(b,i,1));
 }
 for(let d=1;d<=5;d++){
   const a=until(d),b=until(d);
   day(a);day(b,[i],[]);
   day(a,[i]);day(b,[],[i]);
   pair('keptVsLateFirst',a,b,i,'personal','copy');
   assert.equal(item(remember(a)[i]),1);assert.equal(item(remember(b)[i]),2);
   assert.equal(remember(b)[i].first.promised,d);
   assert.equal(remember(b)[i].first.day,d+1);
 }
 for(let d=2;d<=5;d++){
   const a=until(d-1),b=until(d-1);
   day(a,[i]);day(b,[i]);day(a);day(b,[i],[]);
   day(a,[i]);day(b,[],[i]);
   pair('keptVsLateSecond',a,b,i,'offer','done');
   assert.equal(helperFor(remember(a)),i);assert.equal(helperFor(remember(b)),null);
   for(const j of ids)for(const k of ids){
     if(i===j||i===k||k===j)continue;
     const yes=replay(a),no=replay(b);
     day(yes,[j,k],[j,k]);
     assert.equal(remember(yes)[k].first.helper,i);
     assert.equal(remember(yes)[i].helped.to,k);
     assert.equal(helperFor(remember(yes)),null);
     assert(decide(no,j,1)&&decide(no,k,1));
     assert(!depart(no,[j,k]));stats.helperTrials++;
   }
 }
}
assert.equal(stats.matchedProgress,stats.meetingChanged);
assert.equal(stats.controlChanged,0);assert.equal(stats.unrelatedChanged,0);
const invalid=fresh();
assert(!depart(invalid,[0])&&decide(invalid,0,1)&&!decide(invalid,0,2));
assert(!depart(invalid,[0,0])&&!depart(invalid,[4]));
assert.equal(restore({...invalid,days:[{route:[1],helper:null,choices:[0,0,0,0]}]}),null);
assert.equal(restore({...invalid,days:[{route:[0],helper:3,choices:[1,0,0,0]}]}),null);
assert.equal(restore({...invalid,today:[3,0,0,0]}),null);
const perms=xs=>!xs.length?[[]]:xs.flatMap(x=>perms(xs.filter(y=>y!==x)).map(rest=>[x,...rest]));
// Exercise all 24 cast permutations for every ending.
for(const actions of [
 (a,b,c,d)=>[[a],[a],[b,c],[b],[c],[d],[d]],
 (a,b,c,d)=>[[a],[b],[c],[d]],
 a=>[[a]],()=>[],a=>[[a],['miss',a]]
]){
 const labels=new Set();
 for(const order of perms(ids)){
   const s=fresh();
   for(const act of actions(...order)){
     if(act[0]==='miss')day(s,[act[1]],[]);else day(s,act);
   }
   while(s.days.length<NIGHTS)day(s);
   assert(!depart(s,[]));labels.add(closing(remember(s))[0]);stats.paths++;
 }
 assert.equal(labels.size,1);
 stats.endings.push([...labels][0]);
}
assert.equal(new Set(stats.endings).size,5);
console.log(JSON.stringify(stats,null,2));
