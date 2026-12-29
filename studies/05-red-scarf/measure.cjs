// Measure the solved poses in world space, independent of the projection and the GPU.
const {sample, meshes, FPS, TOTAL, DURATION, START, END, N, THIGH, SHIN, RIBBONS, sub, norm, pt} = require('./scene.cjs');
const assert = require('node:assert/strict');
const hz = 240;
const vertexCloud = xyz => Array.from({length:xyz.length/3}, (_,i)=>xyz.slice(3*i,3*i+3));
const soles = {L:vertexCloud(meshes.LBoot.p), R:vertexCloud(meshes.RBoot.p)};
const decimal = v => Number(v.toFixed(6));

function measure(lock) {
  const contacts = [], active = {L:null, R:null};
  let limbError=0, linkError=0, low=Infinity, high=-Infinity, misses=0;
  let maxTargetError=0;
  for (let i=0; i<=DURATION*hz; i++) {
    const t = i/hz;
    const r = sample(t, lock);
    assert(r.legs.some(l=>l.stance));
    for (const leg of r.legs) {
      const {side, hip, knee, ankle, stance, target} = leg;
      limbError = Math.max(limbError, Math.abs(norm(sub(hip,knee))-THIGH),
        Math.abs(norm(sub(knee,ankle))-SHIN));
      let bottom = Infinity;
      const boot = r.bones[side+'Boot'];
      for (const p of soles[side]) bottom = Math.min(bottom,pt(boot,p)[2]);
      low = Math.min(low, bottom);
      high = Math.max(high, bottom);
      if (stance && Math.abs(bottom)>1e-7) misses++;
      if (!stance || t<START || t>END) {
        active[side] = null;
        continue;
      }
      const x = ankle[0];
      maxTargetError = Math.max(maxTargetError, Math.abs(x-target));
      if (!active[side]) {
        active[side] = {side, lo:x, hi:x, start:t};
        contacts.push(active[side]);
      }
      const c=active[side];
      c.lo=Math.min(c.lo,x);
      c.hi=Math.max(c.hi,x);
      c.end=t;
    }
    for (const wind of [0,1,1.5]) {
      const pose = wind===1?r:sample(t,lock,wind);
      pose.chains.forEach((chain,k)=>{
        for(let j=1;j<chain.length;j++){
          linkError=Math.max(linkError,Math.abs(norm(sub(chain[j],chain[j-1]))-RIBBONS[k].len));
        }
      });
    }
  }
  const ranges=contacts.map(c=>(c.hi-c.lo)*1000);
  const maxDrift = Math.max(...ranges);
  assert.equal(contacts.length,N+2);
  assert.equal(misses,0);
  assert(low>=-1e-7 && high>.1 && limbError<1e-9 && linkError<1e-9);
  if (lock) assert(maxDrift<1e-6 && maxTargetError<1e-9);
  else assert(maxDrift>10);
  return {maxStanceRangeMM:decimal(maxDrift),meanStanceRangeMM:decimal(ranges.reduce((s,n)=>s+n,0)/ranges.length),
    maxTargetOffsetMM:decimal(maxTargetError*1000),groundMisses:misses,
    minBootHeightMM:decimal(low*1000),peakBootClearanceMM:decimal(high*1000),
    maxLegLengthErrorM:limbError,maxRibbonLengthErrorM:linkError,
    stances:contacts.map((c,k)=>({foot:c.side,start:decimal(c.start),end:decimal(c.end),rangeMM:decimal(ranges[k])}))};
}
const model=Object.entries(meshes).filter(([name])=>name!=='jetty');
const results={hz,samplesPerCondition:DURATION*hz+1,FPS,TOTAL,steps:N,
  groups:model.length,triangles:model.reduce((n,[key,m])=>n+m.idx.length/3,0),
  loose:measure(false),locked:measure(true)};
console.log(JSON.stringify(results,null,2));
