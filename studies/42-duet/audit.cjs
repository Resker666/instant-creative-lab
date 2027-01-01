// Exercise all three timeline projections without a DOM.
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const parts=['const TAU=2*Math.PI;',read('../40-target/target.js'),
 read('../41-cinema/cinema.js').split('const kindTitles')[0],read('sound.js'),read('duet.js')];
new Function('assert',parts.join('\n')+'\n('+verify.toString()+')(assert)')(require('node:assert/strict'));

function verify(assert){
 const counts={games:0,reports:0,pending:0,edits:0,projections:0,malformed:0};
 const raw=(b,m,orders,pending=false)=>({version:1,limit:m.line,q,orders,pending,game:play(m,b,orders,pending)});
 const structure=f=>f.shots.map(s=>[s.start,s.end,s.kind,s.n]);
 const project=(f,key)=>f.shots.filter(s=>s.start<f.reveal).map(s=>s[key]);
 function check(record,pin){
   const all=Object.keys(versions).map(mode=>edit(record,pin,mode));
   const first=all[0],list=record.nights;
   for(const f of all){
     assert.deepEqual(structure(f),structure(first));
     assert.equal(f.shots[0].start,0);
     assert.equal(f.shots.at(-1).end,f.frames);
     assert.equal(atFrame(f,f.reveal).kind,'key');
     assert.deepEqual(f.shots.find(s=>s.kind==='meet').picked,list[pin-1]);
     assert.equal(srt(f).split(' --> ').length,f.shots.length);
     for(const s of f.shots){
       if(s.index)assert.equal(s.start,f.shots[s.index-1].end);
       assert.equal(atFrame(f,s.end-1),s);
       if(!s.crew)continue;
       if(f.mode==='crew')assert.equal(s.caption,s.crew.line);
       if(f.mode==='wait')assert.equal(s.caption,s.wait.line);
       assert.ok(!/[东西]|复听|分数/.test(s.wait.line));
       assert.ok(!/石拱|风车|会合|错过/.test(s.crew.line));
     }
     counts.edits++;
   }
   for(const r of list){
     const shots=first.shots.filter(s=>s.n===r.n);
     assert.ok(shots.length===1||shots.length===2);
     assert.equal(shots.at(-1).crew.subject.go,r.go);
     assert.ok(shots.at(-1).crew.line.includes(bay(r.go)));
     assert.equal(shots.at(-1).crew.kind==='tape',r.call!==null);
     assert.equal(shots[0].wait.subject.y,r.y);
     assert.ok(shots[0].wait.line.includes(marks[r.y]));
   }
   return first;
 }
 for(let j=0;j<100;j++){
   const book=seeded(42000+j),m=plan([0,700,995,1000,1090,1200][j%6]);
   const choices=auto(m,book,j%4);
   counts.games++;
   for(let n=1;n<=12;n++){
     const orders=choices.slice(0,n),pin=1+j%n;
     const pending=n<12&&j%2===0&&sum(orders.map(a=>a[0]))<3;
     const record=fromGame(raw(book,m,orders,pending)),f=check(record,pin);
     counts.reports++;counts.pending+=+pending;
     // Hold positions fixed and replace every decision, including ticket use.
     const alternate=orders.map(([buy,go],i)=>[+(i<3&&!buy),1-go]);
     const other=edit(fromGame(raw(book,m,alternate)),pin);
     assert.deepEqual(project(f,'wait'),project(other,'wait'));
     assert.deepEqual(structure(f),structure(other));
     // Move every vessel. Preserve all observed signals, including paid calls.
     const flipped=book.map(row=>{
       const d=row.slice();d[0]^=1;
       d[13]=row[13]<q.quality?99:0;
       return d;
     });
     const moved=edit(fromGame(raw(flipped,m,orders)),pin);
     assert.deepEqual(project(f,'crew'),project(moved,'crew'));
     assert.deepEqual(structure(f),structure(moved));
     assert.notEqual(atFrame(f,f.reveal).picked.hit,atFrame(moved,moved.reveal).picked.hit);
     counts.projections+=2;
   }
 }
 const master=edit(examples[0]),m=plan(1090),orders=auto(m,marathon,3);
 const rawSample=raw(marathon,m,orders);
 for(const corrupt of [d=>d.limit=-1,d=>d.orders.pop(),d=>d.pending=true,d=>d.game.log[1].chosen^=1,
   d=>d.game.own.score++,d=>d.game.log[6].call^=1,d=>d.game.log[3].v.pop(),d=>d.q.cost=7]){
   const sample=JSON.parse(JSON.stringify(rawSample));corrupt(sample);
   assert.throws(()=>fromGame(sample));counts.malformed++;
 }
 const original=stems(master),point=master.reveal*SPF;
 const swap=edit(fromGame(raw(marathon,m,orders.map(([,d])=>[0,1-d]))));
 const alternative=stems(swap);
 let changed=false;
 for(let i=0;i<point;i++){
   assert.equal(original.wait[i],alternative.wait[i]);
   if(original.crew[i]!==alternative.crew[i])changed=true;
 }
 assert.ok(changed);
 for(let i=point+RATE;i<original.crew.length;i++)assert.equal(original.crew[i],original.wait[i]);
 const mix=soundtrack(master,original);
 let peak=0;
 for(let i=0;i<mix.length;i++)peak=Math.max(peak,Math.abs(original.crew[i]),Math.abs(original.wait[i]));
 assert.ok(peak>0&&peak<1);
 assert.equal(mix.length,master.frames*SPF);
 const examplesInfo=examples.map(r=>{
   const film=edit(r),last=r.nights.at(-1);
   return {target:r.limit,score:last.score,found:last.found,frames:film.frames,shots:film.shots.length,
     seconds:film.frames/FPS,revealSeconds:film.reveal/FPS,misses:r.nights.filter(r=>!r.hit).map(r=>r.n)};
 });
 console.log(JSON.stringify({counts,examples:examplesInfo,audio:{rate:RATE,samples:mix.length,
   unchangedBeforeReveal:point,peak:+peak.toFixed(5)}},null,2));
}
