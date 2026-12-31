// A bit set in the nine-island mask means an eastbound report.
// Each block contains exactly the islands relaying one independent observation.
const islands=Array.from({length:9},(_,i)=>i),ALL=511,days=6,maxChecks=2;
const rates=[60,70,80,90],reward=10,fee=1;
const rules=['按电报投票','考虑同源','按需查证','每源一票'];
const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const bit=i=>1<<i;
const members=b=>islands.filter(i=>b&bit(i));
const sizes=Array.from({length:512},(_,i)=>members(i).length);
const points=(east,i)=>east&bit(i)?1:-1;
const blocksKey=groups=>groups.map(g=>sizes[g]).sort((a,b)=>b-a).join('+');
const votes=(east,groups)=>groups.reduce((d,g)=>d+((g&east)?1:-1),0);
const majority=east=>sizes[east]>=5?1:-1;
const packet=(groups,i)=>groups.find(g=>g&bit(i));
const merge=groups=>groups.reduce((m,g)=>m|g,0);
const sourceCount=(east,groups)=>groups.filter(g=>g&east).length;

// Include the smallest free island in the next block to avoid duplicate partitions.
function catalogue(){
 const pool=new Map();
 function visit(free,groups){
   if(!free){
     const key=blocksKey(groups);
     if(!pool.has(key))pool.set(key,[]);
     pool.get(key).push(groups);return;
   }
   const first=free&-free;
   for(let g=free;g;g=(g-1)&free){
     if(g&first&&sizes[g]%2)visit(free^g,groups.concat(g));
   }
 }
 visit(ALL,[]);
 return [...pool.entries()].map(([key,layouts])=>({key,layouts}))
   .sort((a,b)=>b.layouts[0].length-a.layouts[0].length||(a.key<b.key?-1:a.key>b.key?1:0));
}
const shapes=catalogue();
// Common denominator for all placements of a fixed shape.
const common=2520;
function schedule(seed,rate){
 if(!valid(seed,1,9999)||!rates.includes(rate))throw Error('航图有误');
 let x=Math.imul(seed,2654435761)>>>0;
 function draw(n){
   x^=x<<13;x^=x>>>17;x^=x<<5;
   return Math.floor((x>>>0)/4294967296*n);
 }
 return Array.from({length:days},()=>{
   const truth=draw(2)?1:-1;
   const {layouts}=shapes[draw(shapes.length)];
   const groups=layouts[draw(layouts.length)];
   const east=groups.reduce((mask,g)=>mask|((draw(100)<rate)===(truth===1)?g:0),0);
   return {truth,east,groups};
 });
}
function inspect(day,checks){
 if(!Array.isArray(checks)||checks.length>maxChecks)throw Error('查证次数超限');
 const known=[];
 for(const i of checks){
   if(!valid(i,0,8)||packet(known,i))throw Error('无效或重复查证');
   known.push(packet(day.groups,i));
 }
 return known;
}
// Inference is a function of visible telegrams, the base accuracy and answers
// to paid checks. The true direction and undisclosed sources are not arguments.
function candidates(east,rate,known=[]){
 if(!valid(east,0,ALL)||!rates.includes(rate))throw Error('电报参数有误');
 const rows=[],p=rate/10,q=10-p;
 for(const {layouts} of shapes){
   const n=layouts[0].length,scale=common/layouts.length*10**(9-n);
   for(const groups of layouts){
     if(!known.every(g=>groups.includes(g)))continue;
     if(groups.some(g=>(g&east)&&(g&~east)))continue;
     const k=sourceCount(east,groups);
     rows.push({groups,e:scale*p**k*q**(n-k),w:scale*p**(n-k)*q**k});
   }
 }
 if(!rows.length)throw Error('这些来源与电报不相容');
 return rows;
}
function sides(rows){
 let e=0,w=0;
 for(const r of rows){e+=r.e;w+=r.w}
 return {e,w,mass:e+w,choice:e>w?1:-1};
}
// A decision tree over answers to the remaining checks. Unchecked islands
// showing the same direction are exchangeable, so one representative suffices.
function advise(rows,east,used=0,left=maxChecks){
 const {e,w,mass,choice}=sides(rows);
 const stop=reward*Math.abs(e-w);
 const out={e,w,mass,choice,stop,value:stop,wins:Math.max(e,w),spent:0,target:null,options:[]};
 if(!left||rows.length===1)return out;
 for(const side of [-1,1]){
   const i=islands.find(j=>!(used&bit(j))&&points(east,j)===side);
   if(i===undefined)continue;
   const answers=new Map();
   for(const r of rows){
     const g=packet(r.groups,i);
     if(!answers.has(g))answers.set(g,[]);
     answers.get(g).push(r);
   }
   if(answers.size===1)continue;
   let value=-fee*mass,wins=0,spent=mass,linked=0;
   for(const [g,sub] of answers){
     const a=advise(sub,east,used|g,left-1);
     value+=a.value;wins+=a.wins;spent+=a.spent;
     if(sizes[g]>1)linked+=a.mass;
   }
   const option={side,i,value,wins,spent,linked};
   out.options.push(option);
   if(value>out.value)Object.assign(out,{value,wins,spent,target:i});
 }
 return out;
}
function evidence(east,rate,known){
 const rows=candidates(east,rate,known);
 return {rows,...advise(rows,east,merge(known),maxChecks-known.length)};
}
function record(day,checks,choice){
 if(choice!==1&&choice!==-1)throw Error('航向有误');
 const known=inspect(day,checks),correct=choice===day.truth;
 return {...day,checks:checks.slice(),known,choice,correct,
   raw:majority(day.east),bySource:Math.sign(votes(day.east,day.groups)),
   score:(correct?reward:-reward)-fee*checks.length};
}
function automatic(day,rate,rule,checks=[]){
 if(!valid(rule,0,3))throw Error('规则有误');
 const steps=checks.slice();
 if(rule===0)return record(day,steps,majority(day.east));
 if(rule===3)return record(day,steps,Math.sign(votes(day.east,day.groups)));
 while(true){
   const known=inspect(day,steps),rows=candidates(day.east,rate,known);
   if(rule===1)return record(day,steps,sides(rows).choice);
   const a=advise(rows,day.east,merge(known),maxChecks-known.length);
   if(a.target===null)return record(day,steps,a.choice);
   steps.push(a.target);
 }
}
function totals(log){
 return log.reduce((s,r)=>({wins:s.wins+Number(r.correct),score:s.score+r.score,checks:s.checks+r.checks.length}),{wins:0,score:0,checks:0});
}
// Exact ex ante comparison. A fixed count of east messages stands for all
// permutations with that count. Each has the same prior probability.
function census(rate){
 const multiplicity=[1,9,36,84,126,126,84,36,9,1];
 const results=rules.map(()=>({wins:0,spent:0}));
 const profiles=shapes.map(({key})=>({key,mass:0,raw:0,source:0}));
 let total=0;
 for(const [n,copies] of multiplicity.entries()){
   const east=(1<<n)-1,{rows,w,e,wins,spent}=evidence(east,rate,[]);
   total+=(e+w)*copies;
   results[0].wins+=copies*(n>=5?e:w);
   results[1].wins+=copies*Math.max(e,w);
   results[2].wins+=copies*wins;results[2].spent+=copies*spent;
   for(const row of rows){
     const p=profiles.find(s=>s.key===blocksKey(row.groups));
     const right=votes(east,row.groups)>0?row.e:row.w;
     p.mass+=copies*(row.e+row.w);p.raw+=copies*(n>=5?row.e:row.w);
     p.source+=copies*right;results[3].wins+=copies*right;
   }
 }
 return {total,results:results.map(r=>({...r,value:reward*(2*r.wins-total)-fee*r.spent})),profiles};
}

function inferred(rows){
 return rows[0].groups.filter(g=>rows.every(row=>row.groups.includes(g)));
}
// Redact the board before drawing it. Deducible answers are never sold as new evidence.
function board(day,rate,checks){
 const known=inspect(day,checks);
 for(let i=0;i<checks.length;i++){
   const possible=candidates(day.east,rate,known.slice(0,i));
   if(packet(inferred(possible),checks[i]))throw Error('来源已确定');
 }
 const a=evidence(day.east,rate,known);
 return {east:day.east,known,certain:inferred(a.rows),...a};
}
