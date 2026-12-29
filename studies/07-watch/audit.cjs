// Simulate the same route planner, collisions, interaction radii and branching rules as the page.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const api=new Function(fs.readFileSync(path.join(__dirname,'world.js'),'utf8')+
  '\nreturn {walkable,goThere,walk,nearby,restore,saved,encounter,newState,permitted,finish,nextWatch,finds,landmarks,route,clearLine};')();
let samples=0,visits=0;
function visit(s,key,fps){
 assert(api.goThere(s,key),key);
 for(let i=0;i<fps*30;i++){
   const a=s.pos;
   const done=api.walk(s,1/fps,0,0,false);
   assert(api.walkable(s.pos,s.inside)&&api.clearLine(a,s.pos,s.inside),key);samples++;
   if(done){
     assert.equal(done,key);assert(api.encounter(s,key));visits++;return;
   }
 }
 throw Error('Unreachable '+ key);
}
function permutations(list){
 return list.length?list.flatMap(id=>permutations(list.filter(x=>x!==id)).map(xs=>[id,...xs])):[[]];
}
let runs=0,branches={};
for(const fps of [15,30,60]){
 for(const order of permutations(api.finds)){
   const s=api.newState();
   visit(s,'keeper',fps);
   for(const id of order)visit(s,id,fps);
   assert.equal(s.found.length,3);
   visit(s,'door',fps);visit(s,'exit',fps);visit(s,'door',fps);visit(s,'light',fps);
   s.signal='..-';assert(api.finish(s,'reunion'));api.nextWatch(s);runs++;
   assert.equal(api.restore(api.saved(s)).seen[0],'reunion');
 }
}
for(let mask=0;mask<8;mask++){
 for(let num=0;num<8;num++){
   const s=api.newState();
   api.finds.forEach((id,i)=>{if(mask&(1<<i))visit(s,id,30)});
   visit(s,'door',30);visit(s,'light',30);
   s.signal=num.toString(2).padStart(3,'0').replaceAll('0','.').replaceAll('1','-');
   for(const id of ['dawn','home','reunion']){
     const copy=structuredClone(s),allowed=id==='dawn'||num===1&&(id==='home'||mask===7);
     assert.equal(api.finish(copy,id),allowed);
     if(allowed)branches[id]=(branches[id]||0)+1;
   }
 }
}
for(const inside of [true,false]){
 const s=api.newState();if(inside)visit(s,'door',30);
 for(let i=0;i<2400;i++){
   const dir=Math.floor(i/62)*2.394;
   api.walk(s,1/15,Math.cos(dir),Math.sin(dir),true);
   assert(api.walkable(s.pos,inside));
 }
}
assert.deepEqual(api.restore({pos:[999,10]}),api.newState());
assert(!api.finish(api.newState(),'dawn'));
console.log(JSON.stringify({routes:runs,visits,samples,manualSteps:4800,combinations:64,branches},null,2));
