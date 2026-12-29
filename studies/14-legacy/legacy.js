// All four villages run independent timelines on one calendar. A plan
// lists the tide assigned to wood, loose paper and a fresh start, in order.
const ports=[
 {island:'候潮岛',master:'阿沫',pupil:'潮生',last:30,
   line:'我记了三十天的潮水。只能带走两页，哪一页值得刻进木头里？'},
 {island:'风车屿',master:'麦穗',pupil:'小满',last:36,
   line:'风车年年转，麦子却不一定年年熟。留一本能改的笔记给小满吧。'},
 {island:'松针岛',master:'林泉',pupil:'北辰',last:42,
   line:'明天洋流就要转向了。看看浮标，猜猜哪条水路会变？'},
 {island:'白帆港',master:'云锦',pupil:'南星',last:48,
   line:'改道后的六天，我把新收成也写进去了。南星，你会信哪一页？'}
];
const tides=['涨潮','退潮','平潮'],jobs=['出海撒网','浅滩拾贝','山田采收'];
const short=['撒网','拾贝','采收'],roles=['木牌','活页','留白'];
const methods=['按师傅的首选照办','继承估计，边试边改','从头摸索'];
const ABC=[0,1,2],FOUR=[0,1,2,3],SHIFT=43,TERM=36;
const plans=ABC.flatMap(a=>ABC.filter(b=>a!==b).map(b=>[a,b,3-a-b]));
const sum=a=>a.reduce((x,y)=>x+y,0);
const validSeed=x=>Number.isInteger(x)&&x>=1&&x<=9999;
const validPlan=x=>Number.isInteger(x)&&x>=0&&x<plans.length;
const bestIndex=xs=>ABC.reduce((a,b)=>xs[b]>xs[a]?b:a,0);
function randAt(seed,day,channel){
 let n=(Math.imul(seed,64187)+Math.imul(day,39119)+Math.imul(channel,725149))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function tideOn(seed,d){
 // Each three-day block visits all tides once, in a shuffled order.
 return plans[Math.floor(randAt(seed,Math.floor((d-1)/3),1)*6)][(d-1)%3];
}
function changed(seed,i,t){
 return randAt(seed,i,40+t)<.48;
}
function signal(seed,i,t){
 const visible=randAt(seed,i,45+t);
 return visible<.2?0:(changed(seed,i,t)===(visible<.84)?2:1);
}
const clues=['雾中难辨','浮标平稳','浮标偏移'];
function catchOn(seed,i,d,t,k,turn){
 const peak=(t+Math.floor(3*randAt(seed,i,32+t))+Number(turn&&d>=SHIFT&&changed(seed,i,t)))%3;
 const normal=k===peak?8:k===(peak+1)%3?5:3;
 const noise=Math.floor(5*randAt(seed,d,8+i*3+k))-2;
 const sea=Math.floor(4*randAt(seed,d,4))-2;
 return Math.max(0,normal+noise+sea);
}
// Each estimate is a weighted mean with a single neutral observation.
// Learners receive this evidence, never the seed or unobserved outcomes.
const empty=()=>({mean:5.5,weight:1,count:0});
const explore=v=>2.8/Math.sqrt(v.weight);
function select(page){
 return bestIndex(page.map(v=>v.mean+explore(v)));
}
function learn(page,k,qty){
 const item=page[k];
 item.mean+=(qty-item.mean)/(item.weight+1);
 item.weight++;item.count++;
}
function founder(seed,i,turn=true){
 const book=ABC.map(()=>ABC.map(empty)),notes=[[],[],[]];
 for(let d=1;d<=ports[i].last;d++){
   const t=tideOn(seed,d),page=book[t],k=select(page);
   const qty=catchOn(seed,i,d,t,k,turn);
   learn(page,k,qty);
   notes[t].push({day:d,k,qty});
 }
 return book.map((page,t)=>({
   t,values:page,notes:notes[t],favorite:bestIndex(page.map(v=>v.count?v.mean:-Infinity)),
   signal:turn?signal(seed,i,t):1
 }));
}
function inherit(note,kind){
 if(kind===2)return ABC.map(empty);
 return note.values.map(e=>({mean:e.mean,weight:Math.min(3,e.weight),count:0}));
}
function voyage(seed,i,notes,policy,turn=true){
 const pages=notes.map((v,t)=>inherit(v,policy[t]));
 const events=[];
 let stock=0;
 for(let n=1;n<=TERM;n++){
   const d=n+ports[i].last,t=tideOn(seed,d),kind=policy[t],page=pages[t];
   const k=kind===0?notes[t].favorite:select(page);
   const prior=page[k].mean,weight=page[k].weight;
   const qty=catchOn(seed,i,d,t,k,turn),start=stock;
   const served=Math.min(6,qty+start);
   stock=Math.min(3,qty+start-served);
   if(kind!==0)learn(page,k,qty);
   events.push({day:d,t,kind,k,qty,start,served,stock,lost:6-served,discard:qty+start-served-stock,
     prior,weight,after:page[k].mean});
 }
 const results=ABC.map(t=>{
   const list=events.filter(e=>e.t===t),favorite=notes[t].favorite;
   return {t,kind:policy[t],favorite,
    final:policy[t]===0?favorite:bestIndex(pages[t].map(e=>e.mean)),
    firstOther:list.find(e=>e.k!==favorite)?.day??null,
    lost:sum(list.map(e=>e.lost)),harvest:sum(list.map(e=>e.qty)),
    changed:turn&&changed(seed,i,t)
   };
 });
 return {policy,events,results,harvest:sum(results.map(e=>e.harvest)),lost:sum(results.map(e=>e.lost))};
}
function district(seed,i,turn=true){
 const notes=founder(seed,i,turn);
 const options=plans.map(p=>voyage(seed,i,notes,ABC.map(t=>p.indexOf(t)),turn));
 const controls=ABC.map(k=>voyage(seed,i,notes,[k,k,k],turn));
 const best=options.reduce((k,v,j)=>v.lost<options[k].lost?j:k,0);
 return {i,notes,options,controls,best};
}
function experiment(seed,turn=true){
 if(!validSeed(seed))return null;
 return FOUR.map(i=>district(seed,i,turn));
}
function compareAll(world,choices){
 if(!Array.isArray(choices)||choices.length!==4||!FOUR.every(i=>validPlan(choices[i])))return null;
 const lost=sum(world.map((a,i)=>a.options[choices[i]].lost));
 const controls=ABC.map(k=>sum(world.map(a=>a.controls[k].lost)));
 let distribution=[0];
 for(const a of world)distribution=distribution.flatMap(total=>a.options.map(o=>total+o.lost));
 const better=distribution.filter(n=>n<lost).length,tied=distribution.filter(n=>n===lost).length;
 return {lost,controls,best:Math.min(...distribution),worst:Math.max(...distribution),
   rank:better+1,tied,all:distribution.length,better,mean:sum(distribution)/distribution.length};
}
