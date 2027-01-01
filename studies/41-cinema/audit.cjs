// Exercise the shared game and editor without a browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const js=['../40-target/target.js','cinema.js','sound.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n');
new Function('assert','const TAU=2*Math.PI;'+js+'\n('+checks.toString()+')(assert)')(assert);

function checks(assert){
 const totals={games:0,prefixes:0,pending:0,cuts:0,rejected:0},endings={};
 const raw=(book,L,orders,pending=false)=>({version:1,limit:L,q,orders,pending,game:play(plan(L),book,orders,pending)});
 function check(record,short,pin){
   const f=makeFilm(record,short,pin),rs=record.nights,last=rs.at(-1),L=record.limit;
   const included=[...new Set(f.shots.map(s=>s.n).filter(Boolean))];
   assert.equal(included.length,short?Math.min(6,last.n):last.n);
   assert.equal(included[0],1);assert.equal(included.at(-1),last.n);
   assert.ok(included.includes(f.focus));
   if(pin)assert.equal(f.focus,pin);
   assert.equal(f.shots[0].kind,'title');assert.equal(f.shots.at(-1).kind,'end');
   assert.equal(f.shots[0].start,0);assert.equal(f.shots.at(-1).end,f.frames);
   for(const [index,s] of f.shots.entries()){
     assert.equal(s.index,index);assert.ok(s.end>s.start);
     assert.equal(atFrame(f,s.start),s);assert.equal(atFrame(f,s.end-1),s);
     if(index)assert.equal(f.shots[index-1].end,s.start);
     if(s.n)assert.ok(s.n>=f.shots[index-1].n);
     assert.ok(!/undefined|null|NaN/.test(s.caption));
   }
   for(const r of rs){
     const shots=f.shots.filter(s=>s.n===r.n);
     const tape=shots.filter(s=>s.kind==='tape');
     assert.equal(tape.length,+(r.call!==null));
     if(tape.length)assert.ok(tape[0].caption.includes(bay(r.call)));
     if(!shots.length){assert.ok(short);continue}
     const end=shots.at(-1);
     assert.equal(end.kind==='miss',r.go!==r.y);
     assert.ok(end.caption.includes(bay(r.go))&&end.caption.includes(bay(r.y)));
     if(r.n===11&&end.caption.includes('还差'))assert.ok(end.caption.includes((L-r.score)+' 分'));
   }
   const desired=last.n<12?'open':last.score===L?'exact':last.score>L?'above':100*last.found>=L?'cost':'below';
   assert.equal(f.end.mood,desired);
   assert.equal(srt(f).split(' --> ').length,f.shots.length);
   totals.cuts++;
   return {frames:f.frames,shots:f.shots.length,seconds:+(f.frames/FPS).toFixed(3),included,focus:f.focus};
 }
 const fixtures=examples.map(r=>{
   const {score,found,spent}=r.nights.at(-1);
   return {goal:r.limit,score,found,spent,title:ending(r).name,full:check(r,false,0),short:check(r,true,0)};
 });
 assert.deepEqual(fixtures.map(x=>x.score),[1090,995,1000]);
 for(let j=0;j<160;j++){
   const book=seeded(1707+j),L=[0,700,995,1000,1090,1100,1200,895][j%8];
   const orders=auto(plan(L),book,j%4);
   // Force non-policy decisions too, including deliberate misses.
   for(let n=j%6;n<12;n+=6)orders[n][1]^=1;
   totals.games++;
   for(let n=1;n<=12;n++){
     const partial=orders.slice(0,n);
     const pending=n<12&&sum(partial.map(x=>x[0]))<3&&!!((j+n)%2);
     const data=raw(book,L,partial,pending),r=fromGame(data);
     totals.prefixes++;totals.pending+=+pending;
     let score=0;
     r.nights.forEach((d,i)=>{
       const [buy,go]=orders[i];
       score+=(go===book[i][0]?100:0)-buy*5;
       assert.equal(d.go,go);assert.equal(d.y,book[i][0]);assert.equal(d.score,score);
       assert.equal(d.call,buy?result(q,book[i]):null);
       assert.deepEqual(d.v,book[i].slice(2,12));
       assert.equal(d.echo,buy?book[i][12]<30:null);
     });
     assert.equal(score,data.game.own.score+(pending?5:0));
     const mood=ending(r).mood;
     endings[mood]=(endings[mood]||0)+1;
     const pin=j%n+1;
     check(r,false,0);check(r,true,0);check(r,true,pin);
   }
 }
 assert.equal(Object.keys(endings).length,5);
 const data=raw(marathon,1090,auto(plan(1090),marathon,3));
 assert.deepEqual(fromGame(data),examples[0]);
 for(const damage of [
   d=>d.orders.pop(),d=>d.version=2,d=>d.limit=1201,d=>d.limit='1000',d=>d.q.cost=9,
   d=>d.pending=true,d=>d.orders[0][1]^=1,d=>d.game.log[0].y=2,d=>d.game.log[2].v.pop(),
   d=>d.game.log[0].chosen^=1,d=>d.game.log[1].a.k++,d=>d.game.log[2].own.score++,
   d=>d.game.log[6].call^=1,d=>d.game.own.found++,d=>d.game.log[6].copied=true,
   d=>{d.orders=[];d.game.log=[]}
 ]){
   const bad=JSON.parse(JSON.stringify(data));damage(bad);
   assert.throws(()=>fromGame(bad));totals.rejected++;
 }
 const film=makeFilm(examples[0]),a=soundtrack(film),b=soundtrack(film);
 assert.deepEqual(a,b);assert.equal(a.length,film.frames*4000);
 let peak=0,energy=0;
 for(const v of a){peak=Math.max(peak,Math.abs(v));energy+=v*v}
 assert.ok(peak<1&&energy>0);
 console.log(JSON.stringify({totals,endings,fixtures,foley:{samples:a.length,rate:RATE,peak:+peak.toFixed(4),rms:+Math.sqrt(energy/a.length).toFixed(4)}},null,2));
}
