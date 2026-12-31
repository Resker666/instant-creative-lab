// One inspection per tide. The two ledgers share a selection slip and
// independent per-ship examination and appeal slips on each tide.
const tides=12,seq=n=>Array.from({length:n},(_,i)=>i),days=seq(tides);
const modes=['长期留签','三潮到期','查清摘签'];
const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const policy=(focus=90,mode=0,review=false,fix=0,other=false,alarm=20)=>({focus,mode,review,fix,other,alarm});
const validPolicy=p=>p&&valid(p.focus,50,100)&&p.focus%5===0&&valid(p.mode,0,2)&&
 typeof p.review==='boolean'&&valid(p.fix,0,tides)&&typeof p.other==='boolean'&&valid(p.alarm,0,40)&&p.alarm%5===0;
const validBook=b=>Array.isArray(b)&&b.length===tides&&b.every(row=>Array.isArray(row)&&
 row.length===5&&row.every(n=>valid(n,0,99)));
const captain=(p,i)=>i===0?'青禾':p.other?'松塔':'晚星';
const fraud=(p,i)=>i===1&&p.other;
const initialRate=(p,i)=>fraud(p,i)?75:p.alarm;
const overturn=(p,i)=>fraud(p,i)?10:90;
const finalRate=(p,i)=>initialRate(p,i)*(p.review?100-overturn(p,i):100)/10000;
const example=[
 [68,65,56,35,25],[28,78,83,67,47],[72,7,48,29,56],[62,26,65,93,18],
 [4,58,39,19,67],[57,61,33,76,34],[95,43,81,52,91],[22,65,8,40,87],
 [84,12,47,96,28],[37,53,23,15,7],[55,42,90,66,51],[75,71,31,9,64]
];
const drawBook=()=>days.map(()=>seq(5).map(()=>Math.floor(Math.random()*100)));
// A negative value denotes the original erroneous entry. A newer entry
// supersedes it for targeting. The original cannot outlast a later entry.
function opening(p,marks,day){
 return marks[0]<0&&p.fix===day?[0,marks[1]]:marks;
}
function chance(p,marks){
 return !!marks[0]===!!marks[1]?50:marks[0]?p.focus:100-p.focus;
}
function update(p,marks,index,penalty){
 const after=marks.map(x=>p.mode===1?(Math.sign(x)*Math.max(0,Math.abs(x)-1)||0):x);
 if(penalty)after[index]=p.mode===1?3:1;
 else if(p.mode===2)after[index]=0;
 return after;
}
const startMarks=(p,marked)=>[marked?(p.mode===1?-3:-1):0,0];
function simulate(p,book,marked){
 if(!validPolicy(p)||!validBook(book))throw Error('无效的规则或签册');
 let marks=startMarks(p,marked);
 const totals={checks:0,errors:0,wrong:0,found:0,missed:0,reviews:0};
 const log=days.map(j=>{
   const day=j+1,slips=book[j],before=opening(p,marks,day),prob=chance(p,before);
   const i=slips[0]<prob?0:1,lie=fraud(p,i),flag=slips[1+i]<initialRate(p,i);
   const appeal=flag&&p.review,reversed=appeal&&slips[3+i]<overturn(p,i);
   const penalty=flag&&!reversed;
   marks=update(p,before,i,penalty);
   totals.checks+=+(i===0);totals.errors+=+(penalty&&i===0);
   totals.wrong+=+(penalty&&!lie);totals.reviews+=+appeal;
   totals.found+=+(penalty&&lie);totals.missed+=+(p.other&&!(penalty&&lie));
   return {day,before,prob,i,flag,appeal,reversed,penalty,after:marks,totals:{...totals}};
 });
 return {log,totals};
}
function replay(p,book){
 return {marked:simulate(p,book,true),clean:simulate(p,book,false)};
}
// The shared draw partitions [0,100) into at most three selection intervals.
// A shared ship also shares its result. Different ships have independent results.
function branches(p,x,y){
 const cuts=[0,x,y,100].sort((a,b)=>a-b),out=[];
 for(let k=0;k<3;k++){
   const roll=cuts[k],weight=(cuts[k+1]-roll)/100;
   if(!weight)continue;
   const i=roll<x?0:1,j=roll<y?0:1;
   const a=finalRate(p,i),b=finalRate(p,j);
   for(const s of [false,true])for(const t of [false,true]){
     if(i===j&&s!==t)continue;
     const w=weight*(s?a:1-a)*(i===j?1:t?b:1-b);
     if(w)out.push({i,j,s,t,w});
   }
 }
 return out;
}
function metrics(p,checks){
 checks=Math.min(tides,Math.max(0,checks));
 const other=tides-checks,errors=checks*finalRate(p,0);
 const found=p.other?other*finalRate(p,1):0;
 return {checks,errors,wrong:errors+(p.other?0:other*finalRate(p,1)),found,
   missed:p.other?tides-found:0,reviews:p.review?(checks*p.alarm+other*initialRate(p,1))/100:0};
}
function expected(p){
 if(!validPolicy(p))throw Error('无效的规则');
 let frontier=[{a:startMarks(p,true),b:startMarks(p,false),gap:0,w:1}];
 const curve=[],cache=new Map();
 let checksA=0,checksB=0;
 for(const j of days){
   const next=new Map(),day=j+1;
   let aRate=0,bRate=0;
   for(const u of frontier){
     const a=opening(p,u.a,day),b=opening(p,u.b,day);
     const x=chance(p,a),y=chance(p,b),key=x*101+y;
     aRate+=u.w*x/100;bRate+=u.w*y/100;
     if(!cache.has(key))cache.set(key,branches(p,x,y));
     for(const v of cache.get(key)){
       const aa=update(p,a,v.i,v.s),bb=update(p,b,v.j,v.t);
       const gap=u.gap+v.j-v.i,idx=[...aa,...bb,gap].join(',');
       if(!next.has(idx))next.set(idx,{a:aa,b:bb,gap,w:0});
       next.get(idx).w+=u.w*v.w;
     }
   }
   checksA+=aRate;checksB+=bRate;
   frontier=[...next.values()];
   curve.push({day,aRate,bRate,gap:checksA-checksB});
 }
 const dist=seq(2*tides+1).map(i=>({gap:i-tides,w:0}));
 for(const u of frontier)dist[u.gap+tides].w+=u.w;
 return {marked:metrics(p,checksA),clean:metrics(p,checksB),gap:checksA-checksB,
   more:dist.reduce((s,x)=>s+(x.gap>0?x.w:0),0),curve,dist:dist.filter(x=>x.w>0)};
}

const tasks=[
 {title:'迟来的更正',start:policy(),text:'长期留签，不复核新罚，红签优先率 90%。让青禾平均多查不超过 2 次，最迟哪潮开查前必须更正旧案？',
   win:(p,e)=>p.mode===0&&!p.review&&p.focus===90&&p.fix===3&&e.gap<=2},
 {title:'旧卷封存',start:policy(),text:'旧案暂不能更正，红签优先率 90%。让青禾平均多查少于 0.5 次，有旧案时平均新增误罚少于 0.2 次。',
   win:(p,e)=>!p.fix&&p.focus===90&&e.gap<.5&&e.marked.errors<.2},
 {title:'谁漏过了关',start:policy(90,0,false,0,true),text:'松塔每潮冒报。不更正、不复核。平均查获至少 5.5 次，青禾平均多查不超过 0.8 次。查获按有旧案一侧算。',
   win:(p,e)=>!p.fix&&!p.review&&e.marked.found>=5.5&&e.gap<=.8}
];
function meets(id,p,e){
 return valid(id,0,2)&&p.alarm===20&&p.other===tasks[id].start.other&&tasks[id].win(p,e);
}
