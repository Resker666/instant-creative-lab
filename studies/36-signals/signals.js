// Each night has one target and ten potential independent observations.
// Copies repeat station A verbatim. They do not replace an active source.
const seq=n=>Array.from({length:n},(_,i)=>i),nights=seq(12),modes=seq(4);
const names=['西湾','东湾'],letters='ABCDEFGHIJ';
const rules=['逐灯计票','战绩加权','合并同报','一源一票'];
const cfg=(m=3,c=7,p=70,k=4)=>({m,c,p,k});
const decks=[[3,0],[3,7],[5,5],[10,0]],tags=['三座原灯','七盏转报','各占一半','十灯独立'];
const valid=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const legal=q=>q&&valid(q.m,3,10)&&valid(q.c,0,10-q.m)&&valid(q.p,60,90)&&q.p%10===0&&valid(q.k,0,6);
const proper=b=>Array.isArray(b)&&b.length===12&&b.every(s=>Array.isArray(s)&&s.length===11&&valid(s[0],0,1)&&s.slice(1).every(x=>valid(x,0,99)));
const randomBook=()=>nights.map(()=>[+(Math.random()<.5),...seq(10).map(()=>Math.floor(Math.random()*100))]);
const origin=(q,i)=>i<q.m?i:0;
function messages(q,slip){
 return seq(q.m+q.c).map(i=>slip[0] ^ +(slip[1+origin(q,i)]>=q.p));
}
// Only visible reports and previous outcomes are passed to a voting rule.
function decide(q,v,past){
 const h=past.slice(past.length-Math.min(q.k,past.length));
 const recent=v.map((x,i)=>[...h.map(a=>a.v[i]),x].join(''));
 const hits=v.map((_,i)=>h.filter(a=>a.v[i]===a.y).length);
 const ids=v.map((_,i)=>origin(q,i));
 const rows=modes.map(r=>{
   const seen=new Set(),units=[0,0];
   const weights=v.map((x,i)=>{
     const key=r===3?ids[i]:r===2?recent[i]:i;
     const w=seen.has(key)?0:r===1?1+hits[i]:1;
     seen.add(key);units[x]+=w;return w;
   });
   return {weights,units,side:+(units[1]>units[0]),tie:units[0]===units[1]};
 });
 return {v,ids,recent,hits,rows,used:h.length,merged:rows[2].units[0]+rows[2].units[1]<q.m};
}
function play(q,book,choices){
 if(!legal(q)||!proper(book)||!Array.isArray(choices)||choices.length>12||!choices.every(x=>valid(x,0,1)))throw Error('无效的航次或灯阵');
 const log=[],scores=[0,0,0,0];
 let own=0;
 for(const t of nights){
   const a=decide(q,messages(q,book[t]),log);
   if(t===choices.length)return {log,scores,own,next:a};
   const y=book[t][0],chosen=choices[t];
   own+=+(chosen===y);
   modes.forEach(i=>scores[i]+=+(a.rows[i].side===y));
   log.push({...a,y,chosen,own,scores:scores.slice()});
 }
 return {log,scores,own,next:null};
}
const auto=(q,b,r)=>play(q,b,nights.map(()=>0)).log.map(a=>a.rows[r].side);
function posterior(p,west,east){
 return 1/(1+Math.pow((100-p)/p,west-east));
}
const binomial=(n,p)=>{
 const a=seq(n+1).fill(0);a[0]=1;
 for(let i=0;i<n;i++)for(let j=i+1;j>=0;j--)a[j]=(a[j-1]||0)*p+a[j]*(1-p);
 return a;
};
const value=diff=>diff===0?.5:+(diff>0);
// Count occupied report strings by splitting independent sources on one
// extra historical bit. Conditioning on the truth makes all bits iid.
const groupsCache=new Map();
function groups(n,k,p){
 const key=[n,k,p].join('/');
 if(groupsCache.has(key))return groupsCache.get(key);
 if(n===0)return [1];
 if(k===0)return [0,1];
 const ans=seq(n+1).fill(0);
 binomial(n,p).forEach((chance,a)=>{
   const left=groups(a,k-1,p),right=groups(n-a,k-1,p);
   left.forEach((x,i)=>right.forEach((y,j)=>ans[i+j]+=chance*x*y));
 });
 groupsCache.set(key,ans);return ans;
}
// Signed margin in favour of the correct answer. Ties go west, which
// succeeds in half the tied worlds by symmetry of the hidden location.
function performance(m,c,p,k){
 const prior=binomial(k,p);
 let dist=new Map([[0,1]]);
 for(let i=0;i<m;i++){
   const next=new Map(),copies=i===0?1+c:1;
   for(const [d,mass] of dist)prior.forEach((prob,hits)=>{
     const w=(1+hits)*copies;
     next.set(d+w,(next.get(d+w)||0)+mass*prob*p);
     next.set(d-w,(next.get(d-w)||0)+mass*prob*(1-p));
   });
   dist=next;
 }
 let win=0;
 for(const [d,mass] of dist)win+=value(d)*mass;
 return win;
}
const memo=new Map();
function theory(q,k=q.k){
 if(!legal(q)||!valid(k,0,6))throw Error('参数越界');
 const {m,c}=q,p=q.p/100,key=[m,c,q.p,k].join('/');
 if(memo.has(key))return memo.get(key);
 let misdirect=0,lamps=0,sources=0,merge=0,collision=0,flip=0,groupsMean=0;
 binomial(m-1,p).forEach((mass,j)=>{
   for(const a of [0,1]){
     const prob=mass*(a?p:1-p),s=2*(j+a)-m,l=s+(2*a-1)*c;
     lamps+=prob*value(l);sources+=prob*value(s);
     flip+=prob*Math.abs(value(l)-value(s));
   }
 });
 binomial(m,p).forEach((mass,j)=>{
   const right=groups(j,k,p),wrong=groups(m-j,k,p);
   right.forEach((a,x)=>wrong.forEach((b,y)=>{
     const prob=mass*a*b;
     merge+=prob*value(x-y);groupsMean+=prob*(x+y);
     if(x+y<m)collision+=prob;
     misdirect+=prob*Math.abs(value(2*j-m)-value(x-y));
   }));
 });
 const r={accuracy:[lamps,performance(m,c,p,k),merge,sources],collision,groupsMean,flip,misdirect};
 memo.set(key,r);return r;
}
function study(q){
 const curve=nights.map(i=>theory(q,Math.min(q.k,i)));
 return {curve,totals:modes.map(i=>curve.reduce((s,x)=>s+x.accuracy[i],0)),full:theory(q)};
}

// Authored vignette. On the first night activating all ten original
// stations leaves all ten visible messages exactly as they were.
const example=[
 [1,94,12,39,84,98,88,72,79,83,96],[0,24,52,89,94,86,12,78,57,49,54],
 [1,81,60,37,3,35,63,42,17,71,79],[0,21,6,19,40,60,89,3,30,63,25],
 [0,86,67,40,67,29,21,78,72,20,94],[1,20,53,61,60,81,10,82,35,37,89],
 [1,94,18,39,47,44,21,33,12,59,79],[0,21,75,84,65,42,26,11,4,15,91],
 [1,80,66,90,4,19,47,91,62,82,9],[0,19,46,66,4,86,87,29,24,11,10],
 [1,39,35,35,99,37,58,62,55,60,69],[0,15,62,66,51,37,27,57,2,34,17]
];
const isSample=b=>JSON.stringify(b)===JSON.stringify(example);

const goals=[
 ['让少数变多数','保持三座原灯。给 A 加最少的转报灯，让第一夜西湾票数严格超过东湾。平票不算。'],
 ['两座真灯','第七夜，选「合并同报」。保留三座原灯和七盏转报灯。至少回看几夜才能分清 B 和 C，改搜东湾？'],
 ['只改一夜','三座原灯、七盏转报灯。十二夜里只改一次「一源一票」的建议，找回至少十一艘。']
];
function solved(i,q,b,r,game){
 if(!isSample(b)||q.m!==3||q.p!==70)return false;
 if(i===0){
   const count=seq(8).find(c=>{
     const [west,east]=play({...q,c},b,[]).next.rows[0].units;
     return west>east;
   });
   return q.c===count;
 }
 if(q.c!==7)return false;
 if(i===1){
   const first=seq(7).find(k=>{
     const a=play({...q,k},b,seq(6).fill(0)).next;
     return !a.merged&&a.rows[2].side===1;
   });
   return r===2&&q.k===first;
 }
 return i===2&&r===3&&game.log.length===12&&game.own>=11&&game.log.filter(x=>x.chosen!==x.rows[3].side).length===1;
}
