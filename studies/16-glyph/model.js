// Public pictographs. Each design has two visible motifs, and can mean more
// than one thing. There is no "correct" island-wide meaning outside a letter.
const ports=[0,1,2,3],mats=[0,1,2,3,4],signs=[0,1,2,3,4,5,6];
const harbors=['候潮岛','风车屿','松针岛','白帆港'],people=['潮生','小满','北辰','南星'];
const materials=['青竹','麻绳','帆布','陶罐','铜片'];
const recipes=[
 {name:'鱼笼',pair:[0,1]},{name:'风帆',pair:[0,2]},{name:'滑轮',pair:[1,4]},
 {name:'渗灌壶',pair:[1,3]},{name:'集雨器',pair:[2,3]},{name:'盐锅',pair:[3,4]}
];
const crowns=['竹','环','帆','瓶','日','月','星'],feet=['节','结','角','足','钱','川','山'];
const NIGHTS=12,GUIDED=8,KEEP=4,WEIGHT=4;
const validSeed=n=>Number.isInteger(n)&&n>=1&&n<=9999;
const validPick=n=>Number.isInteger(n)&&n>=-1&&n<8;
const total=xs=>xs.reduce((v,x)=>v+x,0);
const highest=xs=>xs.indexOf(Math.max(...xs));
const craft=pair=>recipes.findIndex(r=>r.pair[0]===Math.min(...pair)&&r.pair[1]===Math.max(...pair));
const eqPair=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function draw(seed,day,channel){
 let n=(Math.imul(seed,37871)+Math.imul(day,71273)+Math.imul(channel,651943))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function harbor(seed){
 if(!validSeed(seed))throw Error('日历编号应为 1 至 9999');
 // A cycle guarantees distinct motifs, with neither decorative pair on its own.
 const order=[...mats].sort((a,b)=>draw(seed,0,a)-draw(seed,0,b));
 order.splice(1,0,5);order.splice(4,0,6);
 const tail=signs.map(g=>order[(order.indexOf(g)+1)%7]);
 const names=signs.map(g=>crowns[g]+feet[tail[g]]);
 const choices=mats.map(m=>[m,tail.indexOf(m)]);
 // Each of two illustrations starts with one point. Three local workshops
 // add one point each to the depiction that first catches their eye.
 const votes=ports.map(i=>mats.map(m=>[0,1,2].map(j=>
   Number(draw(seed,i,30+m*3+j)<.5))));
 const base=ports.map(i=>mats.map(m=>signs.map(g=>{
   const slot=choices[m].indexOf(g);
   return slot<0?0:1+votes[i][m].filter(x=>x===slot).length;
 })));
 return {seed,tail,names,choices,votes,base};
}
function plan(seed,d){
 // Every island sends exactly one letter and receives exactly one.
 const swap=d<=4?1:d<=8?(d%2?2:3):[1,2,3,1][d-9];
 return ports.map(i=>({from:i,to:i^swap,recipe:Math.floor(draw(seed,d,80+i)*recipes.length)}));
}
function notes(log,i,from=-1){
 return log.slice(-KEEP).flatMap(n=>n.letters.filter(l=>l.to===i&&(from<0||l.from===from)).flatMap(l=>
   l.glyphs.map((g,j)=>({day:n.day,from:l.from,j,g,m:l.read[j],weight:l.label===j?WEIGHT:1}))));
}
function scores(world,i,entries){
 const a=world.base[i].map(row=>row.slice());
 for(const e of entries)a[e.m][e.g]+=e.weight;
 return a;
}
function draft(world,log,style='pool'){
 const day=log.length+1;
 if(day>NIGHTS)throw Error('通航已结束');
 const lines=plan(world.seed,day);
 const books=ports.map(i=>scores(world,i,style==='fixed'?[]:notes(log,i)));
 return lines.map(({from,to,recipe})=>{
   const want=recipes[recipe].pair;
   const glyphs=want.map(m=>highest(books[from][m]));
   const reader=style==='local'?scores(world,to,notes(log,to,from)):books[to];
   const guessed=glyphs.map(g=>highest(reader.map(row=>row[g])));
   return {from,to,recipe,want,glyphs,guessed};
 });
}
function deliver(letters,pick=-1){
 return letters.map(l=>{
   const label=pick>=0&&Math.floor(pick/2)===l.from?pick%2:-1;
   // An unlabeled guess remains a normal local note even when it was wrong.
   const read=l.guessed.map((m,j)=>j===label?l.want[j]:m);
   return {...l,label,read,made:craft(read),hits:read.filter((m,j)=>m===l.want[j]).length};
 });
}
function finish(letters,pick,day){
 if(!validPick(pick)||(day>GUIDED&&pick!==-1))throw Error('无效的实物签');
 const mail=deliver(letters,pick);
 return {day,pick,letters:mail,right:mail.filter(l=>l.recipe===l.made).length,
   hits:total(mail.map(l=>l.hits))};
}
function recommend(letters){
 // First maximize completed recipes, then correct one material, then prefer
 // the lowest visible slot. The other nights and their scores are never read.
 let best=-1,bump=0;
 for(let p=0;p<8;p++){
   const l=letters[Math.floor(p/2)],j=p%2;
   if(l.guessed[j]===l.want[j])continue;
   const read=l.guessed.slice();read[j]=l.want[j];
   const gain=1+2*(Number(craft(read)===l.recipe)-Number(craft(l.guessed)===l.recipe));
   if(gain>bump){best=p;bump=gain}
 }
 return best;
}
function run(world,moves=[],style='pool',policy='none',end=NIGHTS){
 const log=[];
 for(let day=1;day<=end;day++){
   const letters=draft(world,log,style);
   let pick=-1;
   if(day<=GUIDED){
     if(day<=moves.length)pick=moves[day-1];
     else if(policy==='correct')pick=recommend(letters);
     else if(policy==='random')pick=Math.floor(draw(world.seed,day,123)*8);
   }
   log.push(finish(letters,pick,day));
 }
 return log;
}
function stats(log){
 return {right:total(log.map(n=>n.right)),hits:total(log.map(n=>n.hits)),
   alone:total(log.slice(GUIDED).map(n=>n.right)),
   labels:log.filter(n=>n.pick>=0).length,
   reversed:log.flatMap(n=>n.letters).filter(l=>l.hits===0&&l.recipe===l.made).length,
   wrong:log.flatMap(n=>n.letters).filter(l=>l.made!==-1&&l.made!==l.recipe).length};
}
function alternatives(world,moves){
 const corrected=run(world,[],'pool','correct'),schedule=corrected.slice(0,GUIDED).map(n=>n.pick);
 const matched=schedule.map((v,i)=>v<0?-1:Math.floor(draw(world.seed,i+1,123)*8));
 return [run(world,moves),run(world),run(world,[],'pool','random'),run(world,matched),corrected,
   run(world,schedule,'local'),run(world,schedule,'fixed')];
}
function erase(world,moves,baseline,idx){
 const less=[...moves];less[idx]=-1;
 const other=run(world,less,'pool','none',baseline.length);
 const changed=[];
 for(let n=idx;n<baseline.length;n++)for(const i of ports){
   const a=baseline[n].letters[i],b=other[n].letters[i];
   if(!eqPair(a.glyphs,b.glyphs)||!eqPair(a.read,b.read))
     changed.push({day:n+1,from:i,actual:a,without:b});
 }
 return {diff:stats(baseline).right-stats(other).right,other:stats(other),changed};
}
