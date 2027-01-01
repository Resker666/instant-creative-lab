// Exhaust all legal choices, including each possible moment of tape use.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const code=['const TAU=Math.PI*2;',read('fork.js'),read('sound.js')].join('\n');
new Function('assert','read',code+'\n('+audit.toString()+')(assert,read)')(require('node:assert/strict'),read);

function audit(assert,read){
 const routes=[],counts={prefixes:0,rewinds:0,flips:0,orderedPairs:0,rejected:0};
 function visit(r){
   const pages=buildScenes(r);
   const child=d=>{
     assert.deepEqual(buildScenes(d).slice(0,pages.length),pages);
     visit(d);
   };
   if(complete(r)){
     routes.push(r);assert.throws(()=>decide(r,0));assert.throws(()=>listen(r));
     return;
   }
   counts.prefixes++;
   assert.equal(pages.at(-1).kind,r.tape===r.path.length+1?'tape':['piers','fog','signal'][r.path.length]);
   assert.ok(!pages.some(s=>s.n===4));
   for(const go of [0,1])child(decide(r,go));
   if(!r.tape&&r.path.length)child(listen(r));
   else assert.throws(()=>listen(r));
 }
 visit(blank());
 assert.equal(routes.length,24);assert.equal(new Set(routes.map(tag)).size,24);
 assert.deepEqual(collection({format:'cape-fork-1',routes}),routes);
 const endings=[0,0,0,0],timeline=f=>f.shots.map(s=>[s.n,s.start,s.end]);
 const base=filmFor(demoA);
 for(const r of routes){
   const code=tag(r),f=filmFor(r),last=f.shots.at(-1).page;
   const [first,m,d]=r.path;
   const end=+(m===0)+2*(d===1);
   endings[end]++;
   assert.equal(outcome(r),end);assert.equal(last.end,end);
   assert.equal(last.got,m===0);assert.equal(last.met,d===1);
   assert.equal(f.shots.find(s=>s.page.kind==='ferry').page.other,1-first);
   assert.equal(f.shots.filter(s=>s.page.kind==='tape').length,+!!r.tape);
   assert.deepEqual(timeline(f),timeline(base));
   for(const s of f.shots){
     assert.equal(atFrame(f,s.start),s);assert.equal(atFrame(f,s.end-1),s);
     if(s.index)assert.equal(s.start,f.shots[s.index-1].end);
     assert.ok(!/undefined|NaN|null/.test(s.caption));
   }
   for(const n of [1,2,3]){
     const back=rewind(r,n);
     assert.deepEqual(back.path,r.path.slice(0,n-1));assert.equal(back.tape,r.tape<n?r.tape:0);
     assert.equal(buildScenes(back).at(-1).kind,['piers','fog','signal'][n-1]);
     let restored=back;
     for(let j=n;j<=3;j++){
       if(j===r.tape)restored=listen(restored);
       restored=decide(restored,r.path[j-1]);
     }
     assert.deepEqual(restored,r);counts.rewinds++;
     const alt=opposite(r,n);
     assert.equal(splitAt(r,alt),n);assert.equal(alt.tape,r.tape);
     assert.deepEqual(opposite(alt,n),r);
     assert.deepEqual(rewind(alt,n),back);
     assert.equal(outcome(alt),end^([0,0,1,2][n]));
     assert.equal(tag(r),code);counts.flips++;
   }
   for(const other of routes){
     if(tag(other)===code)continue;
     const pair=filmFor(r,other);
     assert.deepEqual(timeline(pair),timeline(base));
     const diff=pair.shots.find(s=>JSON.stringify(s.page)!==JSON.stringify(s.alt));
     assert.equal(diff.n,splitAt(r,other));
     assert.equal(pair.shots.at(-1).alt.end,outcome(other));
     assert.equal(srt(pair).split(' --> ').length,pair.shots.length);
     counts.orderedPairs++;
   }
 }
 assert.deepEqual(endings,[6,6,6,6]);
 for(const routes of [[],[blank()],[{path:[0,1,2],tape:0}],[{path:[0,0,0],tape:1}],
   [{path:[0,0,0],tape:'2'}],[demoA,demoA],[null],Array(25).fill(demoA)]){
   assert.throws(()=>collection({format:'cape-fork-1',routes}));counts.rejected++;
 }
 const pair=filmFor(demoA,demoB);
 assert.equal(read('pair.srt'),srt(pair));assert.equal(read('single.srt'),srt(base));
 const a=soundtrack(base),b=soundtrack(pair);
 assert.equal(a.length,base.frames*SPF);assert.equal(a.length,b.length);
 let peak=0;
 for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));
 assert.ok(peak>0&&peak<1);
 console.log(JSON.stringify({routes:routes.length,counts,endings:endNames.map((name,i)=>({name,count:endings[i]})),
   sample:{a:tag(demoA),b:tag(demoB),shots:base.shots.length,frames:base.frames,seconds:+(base.frames/FPS).toFixed(3),
    differenceAt:pair.shots.find(s=>s.page.line!==s.alt.line).start,rate:RATE,samples:a.length,peak:+peak.toFixed(4)}},null,2));
}
