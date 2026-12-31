// A member's route, risk and willingness to pay never change within one experiment.
const islands=['候潮岛','风车屿','松针岛','白帆港'],keepers=['潮生','小满','北辰','南星'];
const ids=[0,1,2,3],all=15,seasons=6,admin=2;
const range=n=>Array.from({length:n},(_,i)=>i);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const has=(mask,i)=>!!(mask&(1<<i));
const members=mask=>ids.filter(i=>has(mask,i));
const count=mask=>members(mask).length;
const cost=(c,mask)=>sum(members(mask).map(i=>c.risk[i]));
const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const maskOK=n=>valid(n,0,all);
const listOK=(a,hi)=>Array.isArray(a)&&a.length===4&&a.every(v=>valid(v,1,hi));
function validate(c){
 if(!c||!valid(c.seed,0,9999)||!listOK(c.risk,12)||!listOK(c.cap,16)||!valid(c.budget,0,12))
   throw Error('四岛名册有误');
}
// Each non-demo roster draws four distinct loss bands and four independent markups.
function roster(seed=1,budget=4){
 if(!valid(seed,1,9999))throw Error('名册编号有误');
 let x=Math.imul(seed,2654435761)>>>0;
 function next(n){
   x^=x<<13;x^=x>>>17;x^=x<<5;
   return Math.floor((x>>>0)*n/4294967296);
 }
 const risk=seed===1?[4,7,1,10]:ids.map(i=>1+3*i+next(3));
 const cap=seed===1?[8,9,7,11]:risk.map(r=>Math.min(16,r+1+next(6)));
 const c={seed,budget,risk,cap};validate(c);return c;
}
function price(c,mask){
 return mask?Math.ceil(cost(c,mask)/count(mask))+admin:0;
}
function quote(c,previous,mode=0){
 const flat=price(c,mode===1?all:previous);
 const fees=ids.map(i=>!previous?0:mode===2?c.risk[i]+admin:flat);
 const gaps=fees.map((p,i)=>Math.max(0,p-c.cap[i]));
 const eligible=ids.reduce((m,i)=>m|(gaps[i]?1<<i:0),0);
 const willing=previous?(mode===3?all:all^eligible):0;
 return {previous,flat:mode===2?null:previous?flat:0,fees,gaps,eligible,willing};
}
// 0 = pooled, 1 = constant quote, 2 = audited individual risk, 3 = mandatory membership.
function issue(c,previous,remaining,aid=0,mode=0){
 const q=quote(c,previous,mode);
 if(!maskOK(aid)||(aid&~q.eligible)||(mode&&aid))throw Error('只能补给差钱的自愿投保者');
 const spent=sum(members(aid).map(i=>q.gaps[i]));
 if(spent>remaining)throw Error('保费券不足');
 const active=q.willing|aid,n=count(active);
 const revenue=sum(members(active).map(i=>q.fees[i])),expected=cost(c,active);
 const next=!active?0:mode===1?price(c,all):mode===2?null:price(c,active);
 return {...q,aid,spent,left:remaining-spent,active,n,expected,uncovered:cost(c,all)-expected,
   revenue,own:revenue-spent,margin:revenue-expected-admin*n,next};
}
function replay(c,plan,mode=0){
 validate(c);
 if(!valid(mode,0,3)||!Array.isArray(plan)||plan.length>seasons||!plan.every(maskOK))throw Error('保单有误');
 let previous=all,remaining=c.budget;
 return plan.map((aid,k)=>{
   const d=issue(c,previous,remaining,aid,mode);
   previous=d.active;remaining=d.left;
   return {t:k+1,...d};
 });
}
function totals(history){
 const add=field=>sum(history.map(d=>d[field]));
 return {cover:add('n'),final:history.at(-1)?.n??4,spent:add('spent'),own:add('own'),
   margin:add('margin'),uncovered:add('uncovered'),closed:history.find(d=>!d.n)?.t||0};
}
const none=(n=seasons)=>Array(n).fill(0);
function controls(c){
 return ids.map(mode=>replay(c,none(),mode));
}
function better(a,b,protect){
 if(protect&&b&&a.protected!==b.protected)return a.protected>b.protected;
 return !b||a.cover>b.cover||a.cover===b.cover&&
  (a.final>b.final||a.final===b.final&&a.spent<b.spent);
}
// The sufficient state is (remaining seasons, last membership, unspent vouchers).
// Search only affordable top-ups. Every larger or smaller transfer is weakly dominated.
function solve(c,prefix=[],protect=false){
 const past=replay(c,prefix),memo=new Map();
 function best(t,prev,left){
   if(!t||!prev)return {protected:0,cover:0,final:count(prev),spent:0,plan:none(t)};
   const key=[t,prev,left].join('/');
   if(memo.has(key))return memo.get(key);
   const q=quote(c,prev);
   let winner=null;
   for(let m=0;m<=all;m++){
     if(m&~q.eligible)continue;
     const used=sum(members(m).map(i=>q.gaps[i]));
     if(used>left)continue;
     const active=m|q.willing,tail=best(t-1,active,left-used);
     const a={protected:cost(c,active)+tail.protected,cover:count(active)+tail.cover,final:tail.final,spent:used+tail.spent,plan:[m,...tail.plan]};
     if(better(a,winner,protect))winner=a;
   }
   memo.set(key,winner);return winner;
 }
 const tail=best(seasons-past.length,past.at(-1)?.active??all,past.at(-1)?.left??c.budget);
 const plan=prefix.concat(tail.plan);
 return {plan,...totals(replay(c,plan))};
}
function greedy(c){
 const plan=[];
 let prev=all,left=c.budget;
 for(let t=0;t<seasons;t++){
   const q=quote(c,prev);
   const order=members(q.eligible).sort((i,j)=>q.gaps[i]-q.gaps[j]||i-j);
   let aid=0;
   for(const i of order)if(q.gaps[i]<=left){aid|=1<<i;left-=q.gaps[i]}
   prev=q.willing|aid;plan.push(aid);
 }
 return plan;
}
