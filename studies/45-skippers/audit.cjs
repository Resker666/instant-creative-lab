// Exhaust all broadcasts from a blank past. Separately vary the four
// signed memories, holding every broadcast at neutral.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const files=['../43-fork/fork.js','../44-keepsake/memory.js','skippers.js','log.js','../43-fork/sound.js'];
const code=['const TAU=Math.PI*2;',...files.map(read)].join('\n');
new Function('assert','read',code+'\n('+audit.toString()+')(assert,read)')(require('node:assert/strict'),read);

function audit(assert,read){
 const counts={voyages:0,tides:0,help:0,decline:0,yield:0,escort:0};
 function examine(plan){
   const f=simulate(plan),table=charts[plan.chart];
   const queues=[[],[]],powers=[3,3],sent=[0,0];
   let n=0;
   counts.voyages++;
   for(const r of f.rows){
     counts.tides++;
     const t=r.t;
     if(['help','decline','yield'].includes(r.kind))counts[r.kind]++;
     if(r.escort)counts.escort++;
     assert.equal(t,n++);
     assert.equal(r.wind,direction(table.wind[t]));
     for(const i of [0,1]){
       const d=r.result[i],a=r.ideas[i];
       assert.ok([W,E,H].includes(d));
       assert.equal(r.before[i].power,powers[i]);
       if(!powers[i])assert.equal(d,H);
       powers[i]=d===H?Math.min(3,powers[i]+2):powers[i]-1;
       assert.equal(powers[i],r.power[i]);
       assert.equal(a.options[a.first].score,Math.max(...a.options.map(o=>o.score??-1)));
       if(!plan.radio)assert.equal(a.first,d);
       if(r.cargo[i]!==null)assert.ok(d===r.cargo[i]&&r.used[i]&&d!==H);
       if(d!==H&&d===r.wind&&plan.radio)assert.equal(d,r.result[1-i]);
     }
     if(r.kind==='help'){
       assert.ok(r.escort&&r.reply.accepts);
       assert.notEqual(r.ideas[r.speaker].first,r.wind);
     }
     if(r.kind==='decline')assert.equal(r.result[1-r.speaker],H);
     if(r.kind==='yield')assert.notEqual(r.result[0],r.result[1]);
     for(const d of [W,E]){
       const pending=queues[d];
       for(let j=0;j<Number(table.arrivals[t][d]);j++)pending.push(t);
       assert.equal(pending.join(),r.queue[d].join());
       const fleet=r.result.filter(x=>x===d).length;
       const delivered=Math.min(pending.length,d===r.wind?+(fleet===2):fleet);
       pending.splice(0,delivered);sent[d]+=delivered;
       assert.equal(delivered,r.done[d]);
       assert.equal(sent[d],r.served[d]);
       assert.equal(r.cargo.filter(x=>x===d).length,delivered);
       const expired=pending.filter(k=>t===7||t-k===1).length;
       assert.equal(expired,r.expired[d]);
       pending.splice(0,expired);
       assert.equal(pending.length,r.left[d]);
     }
   }
   assert.equal(n,COUNT);
   for(const d of [W,E])assert.equal(f.served[d]+f.lost[d],f.calls[d]);
   return f;
 }
 const experiments=[];
 for(let chart=0;chart<charts.length;chart++){
   const base={...defaults(),chart};
   const study={name:charts[chart].name,better:0,same:0,worse:0,best:-1,worst:Infinity};
   for(let n=0;n<3**COUNT;n++){
     const flags=n.toString(3).padStart(COUNT,'0').replace(/[012]/g,d=>'-WE'[d]);
     const on=examine({...base,flags}),off=examine({...base,flags,radio:false});
     if(!n){
       study.calls=on.calls;
       study.unprompted=[on,off].map(f=>({radio:f.plan.radio,served:f.served,lost:f.lost,
         actions:f.rows.map(r=>r.result.map(symbol).join('')),kinds:f.rows.map(r=>r.kind)}));
     }
     const delta=total(on.served)-total(off.served);
     study[delta===0?'same':delta>0?'better':'worse']++;
     if(total(on.served)>study.best){study.best=total(on.served);study.bestFlags=flags}
     study.worst=Math.min(study.worst,total(on.served));
   }
   let changed=0;
   for(let k=0;k<81;k++){
     const v=k.toString(3).padStart(4,'0').split('').map(x=>Number(x)-1);
     const past=[v.slice(0,2),v.slice(2)];
     for(const radio of [true,false]){
       const f=examine({...base,radio,past});
       const reference=study.unprompted[+!radio].actions;
       if(f.rows.some((r,i)=>r.result.map(symbol).join('')!==reference[i]))changed++;
     }
   }
   study.changedByMemory=changed;experiments.push(study);
 }
 assert.deepEqual(experiments.map(t=>t.unprompted.map(f=>total(f.served))),[[10,7],[9,9],[9,10]]);
 const p=defaults(),f=assemble(p);
 assert.deepEqual(simulate(p),simulate(p));
 assert.deepEqual(archivePlan({format:'cape-skippers-1',plan:p},p),p);
 assert.deepEqual(archivePlan({format,events:['W','E','W']},p).past,remembered());
 assert.deepEqual(archivePlan({format,events:['W','E','W','R2','L','L']},p).past,[[1,0],[0,1]]);
 assert.deepEqual(fromBook({format,events:['E','E','W']}),[[0,-1],[-1,0]]);
 assert.throws(()=>archivePlan({format,events:['W','L']},p));
 assert.throws(()=>archivePlan({},p));
 for(const patch of [{radio:1},{chart:3},{chart:'1'},{flags:'------'},{flags:'------X-'},{past:[[0,1],[2,0]]}]){
   assert.throws(()=>simulate({...p,...patch}));
 }
 // Changing a late suggestion cannot influence any earlier shot or score.
 for(let t=0;t<COUNT;t++){
   const next=assemble({...p,flags:'-'.repeat(t)+'W'+'-'.repeat(7-t)});
   assert.deepEqual(f.shots.slice(0,1+t*2),next.shots.slice(0,1+t*2));
 }
 const second=f.rows[1],alt=simulate({...p,flags:'-W------'});
 assert.equal(second.kind,'help');
 assert.deepEqual(second.result,[E,E]);assert.deepEqual(alt.rows[1].result,[W,H]);
 assert.deepEqual(alt.served,f.served);
 const altered=simulate({...p,past:remembered()});
 assert.deepEqual(altered.rows[1].result,[W,H]);
 assert.equal(f.frames,936);assert.equal(f.shots.length,18);
 const pcm=soundtrack(f);
 assert.equal(pcm.length,SPF*f.frames);
 assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1)&&pcm.some(x=>Math.abs(x)>.08));
 assert.equal(srt(f),read('sample.srt'));
 console.log(JSON.stringify({broadcastPairsPerChart:3**COUNT,memoryConditionsPerMode:81,
   counts,experiments,sample:{frames:f.frames,shots:f.shots.length,fps:FPS,seconds:f.frames/FPS,pcmSamples:pcm.length}},null,2));
}
