// Exercise all first voyages and all legal second voyages, including help,
// with the same pure ledger and scene builder as the viewer.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const code=['const TAU=2*Math.PI;',read('../43-fork/fork.js'),read('memory.js'),read('../43-fork/sound.js')].join('\n');
new Function('assert',code+'\n('+audit.toString()+')(assert)')(require('node:assert/strict'));

function audit(assert){
 const totals={first:0,second:0,rewinds:0,extensions:0,bonus:0,rejected:0};
 const first=[],routes=new Set(),baseEnds=[0,0,0,0],secondEnds=[0,0,0,0];
 const identical=s=>JSON.stringify(s.page)===JSON.stringify(s.alt);
 function visit(es,repeat){
   const st=voyage(es),r=st.route,pages=story(st);
   assert.deepEqual(parseBook(JSON.parse(JSON.stringify({format,events:es}))),es);
   if(complete(r)){
     const f=cut(st,true),end=outcome(r),gift=lit(st);
     assert.deepEqual(f.a,f.b);
     assert.equal(f.frames,gift?898:826);
     assert.equal(f.shots.length,gift?20:19);
     assert.deepEqual(f.shots.map(s=>s.alt),cut(st).shots.map(s=>s.page));
     assert.deepEqual(f.shots.slice(0,19).map(s=>s.page),story(voyage(routeEvents(r))));
     for(const {page,alt} of f.shots){
       for(const {line} of [page,alt]){
         if(line.length<=14)continue;
         const i=captionBreak(line);
         assert.ok(i<=14&&line.length-i<=14&&!('，。？！、」'.includes(line[i])));
       }
     }
     assert.equal(f.shots[18].alt.end,end);
     assert.equal(f.shots[18].page.end,end);
     if(!repeat){
       routes.add(tag(r));first.push(es);totals.first++;baseEnds[end]++;
       assert.ok(f.shots.every(identical));
       assert.ok(!gift);
     }else{
       totals.second++;secondEnds[end]++;
       assert.ok(f.shots.some(s=>!identical(s)));
       assert.equal(f.shots[3].alt.who,1-voyage(es.slice(0,es.indexOf('N'))).route.path[0]);
       if(gift){
         totals.bonus++;
         assert.equal(end,3);assert.equal(f.shots.at(-1).alt.kind,'gift');
       }
     }
     for(let k=1;k<=3;k++){
       const back=voyage([...es,'R'+k]);
       assert.deepEqual(back.route,{path:r.path.slice(0,k-1),tape:r.tape<k?r.tape:0});
       assert.equal(back.beats[k].loop,true);
       const owner=k===3?1-r.path[0]:r.path[0];
       assert.equal(back.beats[k].who,owner);
       assert.deepEqual(back.beats.slice(0,k),st.beats.slice(0,k));
       for(const who of [0,1]){
         const expected=+(k<3||who===owner);
         assert.equal(back.people[who].rewinds-st.people[who].rewinds,expected);
         for(const fact of ['mail','ferry'])assert.deepEqual(back.people[who][fact],st.people[who][fact]);
       }
       assert.equal(canLead(back),k>1);
       totals.rewinds++;
     }
     return;
   }
   const n=r.path.length+1;
   assert.equal(pages.at(-1).kind,r.tape===n?'tape':'keepsake');
   assert.ok(pages.every(s=>s.n<4));
   if(!repeat)assert.equal(canLead(st),false);
   if(repeat&&n>1){
     const former=voyage(es.slice(0,es.indexOf('N'))).route;
     assert.equal(canLead(st),former.path[0]===r.path[0]);
   }
   const actions=['W','E'];
   if(n>1&&!r.tape)actions.push('T');
   if(canLead(st))actions.push('L');
   for(const e of actions){
     const next=[...es,e],child=voyage(next);
     assert.deepEqual(story(child).slice(0,pages.length),pages);
     if(e==='T')assert.deepEqual(child.people,st.people);
     else if(n>1){
       const other=n===2?1-r.path[0]:r.path[0];
       assert.deepEqual(child.people[other],st.people[other]);
       if(e==='L'){
         assert.equal(child.route.tape,r.tape);
         assert.equal(child.route.path.at(-1),n===2?worlds.mail:worlds.ferry);
       }
     }
     totals.extensions++;
     visit(next,repeat);
   }
 }
 visit([],false);
 assert.equal(routes.size,24);assert.deepEqual(baseEnds,[6,6,6,6]);
 for(const es of first)visit([...es,'N'],true);
 assert.equal(totals.second,24*(9+4)*3);
 assert.equal(totals.bonus,24*3);
 for(const events of [null,{},'W',['Z'],['T'],['L'],['N'],['R1'],['W','T','T'],['E','L'],
     ['W','E','R3'],['E','W','E','W'],['W','E','N','E','L'],['W','T','R2'],['W',1],['W','W','E','T']]){
   assert.throws(()=>parseBook({format,events}));totals.rejected++;
 }
 assert.throws(()=>parseBook({format:'cape-fork-1',routes:[{path:[0,0,1],tape:0}]}));
 totals.rejected++;
 const known=voyage(['W','E','W','R2','L','L']);
 assert.equal(known.beats[3].loop,true);assert.ok(lit(known));
 assert.equal(voyage(['W','E','W','R1','E','E']).beats[3].loop,false);
 assert.equal(voyage(['W','W','E','R3']).beats[3].hit,true);
 const twice=voyage(['E','E','W','N','E','E','W','N','E','W']);
 assert.match(twice.beats[1].line,/好几回/);
 assert.match(twice.beats[2].line,/圈好/);
 assert.match(twice.beats[3].line,/多点/);
 const st=voyage(sampleEvents),f=cut(st,true),pcm=soundtrack(f);
 const diffs=f.shots.filter(s=>!identical(s)).map(s=>({shot:s.index+1,frame:s.start,kind:s.alt.kind}));
 assert.equal(diffs.length,8);assert.equal(pcm.length,SPF*f.frames);
 for(const s of f.shots){
   assert.equal(atFrame(f,s.start),s);assert.equal(atFrame(f,s.end-1),s);
   assert.ok(s.page.line.length<=26&&s.alt.line.length<=26);
 }
 assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
 assert.ok(pcm.some(x=>Math.abs(x)>.08));
 assert.match(srt(f),/00:01:14,833/);
 console.log(JSON.stringify({totals,firstEndings:baseEnds,secondEndings:secondEnds,
   sample:{events:sampleEvents,route:st.route,frames:f.frames,shots:f.shots.length,fps:FPS,pcmSamples:pcm.length,diffs}},null,2));
}
