// Execute the exact simulation bundled by build.py. No renderer or DOM required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const maths=read('../05-red-scarf/motion.js').split('const START=')[0];
const api=new Function(maths+read('sea.js')+'\nreturn {fresh,advance,STEP_TIME,dock,throwRing,nearby,restore,snapshot,safe,pilot,skyAt,navigatorFor,navigation,barriers};')();
const {fresh,advance,STEP_TIME,dock,throwRing,nearby,restore,snapshot,safe,pilot,skyAt,navigatorFor,navigation,barriers}=api;
const ways=xs=>xs.length?xs.flatMap(a=>ways(xs.filter(k=>a!==k)).map(t=>[a,...t])):[[]];
const round=x=>+x.toFixed(2);
function experiment(nav){
 const runs=[];
 let legs=0,ticks=0,stopped=0,timedOut=0,closest=Infinity;
 function travel(s,id){
   assert(pilot(s,id,null,nav),id);
   for(let i=0;i<60*80;i++){
     const msg=advance(s,STEP_TIME,{},nav);ticks++;
     assert(safe(s.p,2.58999)&&Number.isFinite(s.yaw));
     for(const [x,y,r] of barriers){
       const d2=(x-s.p[0])**2+(y-s.p[1])**2;
       if(d2<(r+closest)**2)closest=Math.sqrt(d2)-r;
     }
     if(msg.startsWith('arrive:')){
       assert.equal(nearby(s),id);
       assert(s.anchor&&s.speed===0);
       legs++;
       return true;
     }
     if(!s.target){stopped++;return false}
   }
   timedOut++;return false;
 }
 for(const order of ways(['mill','sails','pines']))for(const offset of [0,19,52,90,114])for(const when of [1,2,3]){
   let s=fresh();s.time=offset;
   for(let n=0;n<3;n++){
     if(!travel(s,order[n]))break;
     assert.equal(dock(s,order[n]),'mail');
     assert.equal(dock(s,order[n]),'return');
     if(n+1===when){
       if(!travel(s,'sos'))break;
       assert.equal(throwRing(s,.94),'miss');
       assert.equal(throwRing(s,.5),'saved');
       assert.equal(throwRing(s,.5),'far');
     }
     s=restore(snapshot(s));
   }
   if(s.rescued&&s.delivered.length===3&&travel(s,'home')){
     assert.equal(dock(s,'home'),'finish');assert(restore(snapshot(s)).finished);
   }
   runs.push({order:order.join(' '),offset,after:when,seconds:s.time-offset,metres:s.metres,bumps:s.bumps,finished:s.finished});
 }
 const completed=runs.filter(r=>r.finished);
 const mean=key=>round(completed.reduce((sum,r)=>sum+r[key],0)/completed.length);
 return {runs:runs.length,completed:completed.length,stopped,timedOut,legs,ticks,
   bumps:runs.reduce((sum,r)=>sum+r.bumps,0),affected:runs.filter(r=>r.bumps).length,
   minSpareMetres:+(closest-2.59).toFixed(3),meanSeconds:mean('seconds'),meanMetres:mean('metres'),
   shortest:round(Math.min(...completed.map(r=>r.seconds))),longest:round(Math.max(...completed.map(r=>r.seconds)))};
}
// Separate manual and boundary cases from the course comparison.
const s=fresh();
assert(!pilot(s,'sos')&&!pilot(s,'point',[24,1]));
assert.equal(throwRing(s,.5),'far');
assert(pilot(s,'mill'));
advance(s,STEP_TIME,{drive:1});
assert(!s.target&&s.speed>0);
s.p=[0,137.95];s.yaw=0;s.speed=8;
assert.equal(advance(s,STEP_TIME,{drive:1}),'edge');
assert(s.anchor&&s.bumps===0);
s.p=[24,-14];s.speed=0;
assert.equal(dock(s,'mill'),'');
assert.deepEqual(restore({p:['bad']}),fresh());
assert(skyAt(0).speed>skyAt(31).speed&&skyAt(65).fog>.8);
const tight={margin:3.05,radius:4.34,corner:2.71};
const comparison={
 tight:experiment(navigatorFor({...tight,correct:false})),
 tightCorrected:experiment(navigatorFor(tight)),
 wide:experiment(navigatorFor({correct:false})),
 released:experiment(navigation)
};
assert.equal(comparison.released.bumps,0);
assert.equal(comparison.released.completed,90);
assert.equal(comparison.released.legs,450);
console.log(JSON.stringify(comparison,null,2));
