// Replay the game using separate score sheets. The read side stores only
// what was seen and copied, never the other island's intended unmarked word.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'model.js'),'utf8');
const {harbor,run,erase,recipes,stats,signs,mats,ports,craft,draw,validSeed}=
 new Function(code+';return {harbor,run,erase,recipes,stats,signs,mats,ports,craft,draw,validSeed}')();
const argmax=a=>a.indexOf(Math.max(...a));
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const size=128,first=1101;
const audited={runs:0,letters:0,words:0,removals:0};
function verifyWorld(w){
 assert.deepEqual([...w.tail].sort(),signs);
 for(const i of ports)for(const m of mats){
   const b=w.base[i][m],local=w.votes[i][m];
   assert.equal(local.length,3);
   assert.equal(b[m],1+local.filter(v=>v===0).length);
   assert.equal(b[w.tail.indexOf(m)],1+local.filter(v=>v===1).length);
   assert.equal(b.reduce((a,c)=>a+c),5);
   assert.equal(b.filter(v=>v>0).length,2);
 }
 for(const g of signs)assert(w.base[0].some(row=>row[g]>0));
}
function agreement(books){
 // Count matching written forms over 2 within-bay or 4 cross-bay pairs x 5 materials.
 const counts=[0,0];
 for(const i of ports)for(const j of ports)if(i<j){
   for(const m of mats)if(argmax(books[i][m])===argmax(books[j][m]))counts[(i^j)===1?0:1]++;
 }
 return counts;
}
function check(world,log,mode){
 let right=0,hits=0,alone=0,labels=0,reversed=0,wrong=0;
 const forms={};
 const memory=[];
 assert.equal(log.length,12);audited.runs++;
 for(let d=1;d<=13;d++){
   const recent=mode==='fixed'?[]:memory.filter(e=>e.day>=d-4);
   function sheet(i,from=null){
     const a=world.base[i].map(row=>[...row]);
     for(const e of recent)if(e.to===i&&(from===null||e.from===from)){
       assert(e.day<d);
       a[e.m][e.g]+=e.sticker?4:1;
     }
     return a;
   }
   const writers=ports.map(i=>sheet(i));
   if((d-1)%4===0)forms['night'+(d-1)]=agreement(writers);
   if(d===13)break;
   const night=log[d-1],events=night.letters;
   assert.equal(night.day,d);
   assert.equal(events.length,4);
   assert.deepEqual(events.map(x=>x.from),ports);
   assert.deepEqual(events.map(x=>x.to).sort(),ports);
   let used=0,wins=0,correct=0;
   for(const l of events){
     audited.letters++;
     const {from,to,recipe}=l;
     assert.notEqual(from,to);
     if(d<=4)assert.equal(from^to,1);
     if(d>4&&d<=8)assert((from^to)>=2);
     assert.equal(recipe,Math.floor(draw(world.seed,d,80+from)*6));
     assert.deepEqual(l.want,recipes[recipe].pair);
     const reader=sheet(to,mode==='local'?from:null);
     for(const j of [0,1]){
       audited.words++;
       const m=l.want[j],g=argmax(writers[from][m]),raw=argmax(reader.map(row=>row[g]));
       const sticker=night.pick===2*from+j;
       assert.equal(l.glyphs[j],g);assert.equal(l.guessed[j],raw);
       assert.equal(l.label===j,sticker);
       assert.equal(l.read[j],sticker?m:raw);
       if(sticker)used++;
       if(l.read[j]===m)correct++;
       memory.push({day:d,from,to,m:l.read[j],g,sticker});
     }
     const made=recipes.findIndex(r=>eq(r.pair,[...l.read].sort()));
     assert.equal(l.made,made);
     if(made===recipe){
       wins++;
       if(!eq(l.read,l.want))reversed++;
     }else if(made!==-1)wrong++;
   }
   assert.equal(used,Number(night.pick>=0));assert(used<2);
   if(d>8){assert.equal(used,0);alone+=wins}
   assert.equal(night.right,wins);assert.equal(night.hits,correct);
   labels+=used;right+=wins;hits+=correct;
 }
 const sums={right,hits,alone,labels,reversed,wrong};
 assert.deepEqual(stats(log),sums);
 return {...sums,forms};
}
const groups={none:[],random:[],matched:[],correct:[],local:[],fixed:[]};
const removals={helpful:0,neutral:0,harmful:0};
for(let seed=first;seed<first+size;seed++){
 const world=harbor(seed);verifyWorld(world);
 const greedy=run(world,[],'pool','correct');
 const moves=greedy.slice(0,8).map(n=>n.pick);
 const logs={none:run(world),random:run(world,[],'pool','random'),correct:greedy,
   matched:run(world,moves.map((v,i)=>v<0?-1:Math.floor(draw(seed,i+1,123)*8))),
   local:run(world,moves,'local'),fixed:run(world,moves,'fixed')};
 for(const [mode,log] of Object.entries(logs)){
   groups[mode].push(check(world,log,mode));
   for(let d=0;d<12;d++){
     if(mode==='matched')assert.equal(log[d].pick<0,greedy[d].pick<0);
     if(['local','fixed'].includes(mode))assert.equal(log[d].pick,greedy[d].pick);
     for(const i of ports){
       const a=log[d].letters[i],b=greedy[d].letters[i];
       assert.equal(a.recipe,b.recipe);assert.equal(a.to,b.to);
     }
   }
 }
 for(let idx=0;idx<8;idx++){
   if(moves[idx]<0)continue;
   const changed=moves.slice();changed[idx]=-1;
   const alt=run(world,changed);
   assert.deepEqual(alt.slice(0,idx),greedy.slice(0,idx));
   const result=erase(world,moves,greedy,idx);
   const diff=stats(greedy).right-stats(alt).right;
   assert.equal(result.diff,diff);
   let alterations=0;
   for(const [d,x] of alt.entries())for(const i of ports){
     const a=x.letters[i],b=greedy[d].letters[i];
     if(d===idx){
       assert(eq(a.guessed,b.guessed)&&eq(a.glyphs,b.glyphs));
       if(i!==Math.floor(moves[idx]/2))assert(eq(a.read,b.read));
     }
     if(!eq(a.read,b.read)||!eq(a.glyphs,b.glyphs))alterations++;
   }
   assert.equal(alterations,result.changed.length);
   audited.removals++;removals[diff>0?'helpful':diff===0?'neutral':'harmful']++;
 }
}
function sums(rows){
 const sum=fn=>rows.map(fn).reduce((a,b)=>a+b);
 return {...Object.fromEntries(['right','hits','alone','labels','reversed','wrong'].map(k=>[k,sum(x=>x[k])])),
  writtenAgreement:Object.fromEntries(Object.keys(rows[0].forms).map(k=>[k,[0,1].map(j=>sum(x=>x.forms[k][j]))]))};
}
const totals=Object.fromEntries(Object.keys(groups).map(k=>[k,sums(groups[k])]));
function compare(a,b,field='alone'){
 const ds=groups[a].map((row,i)=>row[field]-groups[b][i][field]);
 return {higher:ds.filter(v=>v>0).length,same:ds.filter(v=>v===0).length,lower:ds.filter(v=>v<0).length};
}
const world=harbor(9),base=run(world,[],'pool','correct'),moves=base.slice(0,8).map(n=>n.pick);
const firstTag=erase(world,moves,base,0);
assert.equal(base[0].letters[0].made,0);
assert.equal(craft(base[0].letters[0].guessed),1);
assert.equal(firstTag.changed[1].day,3);
assert.equal(firstTag.diff,6);
assert.equal(firstTag.changed.length,21);
assert.equal(stats(base).right,34);
for(const v of [null,1.2,0,10000,'9'])assert(!validSeed(v));
assert.throws(()=>run(world,[8]));
console.log(JSON.stringify({seeds:[first,first+size-1],calendars:size,audited,totals,removals,
 independent:{correctVsNone:compare('correct','none'),correctVsRandom:compare('correct','random'),
    correctVsMatched:compare('correct','matched'),
    localVsPool:compare('local','correct'),poolVsFixed:compare('correct','fixed')},
 example9:{moves,stats:stats(base),withoutFirst:firstTag.other,changed:firstTag.changed.length}
},null,2));
