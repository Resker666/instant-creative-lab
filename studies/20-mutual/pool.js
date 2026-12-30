// Every season is a new loan book. Only the reserve and last observed payout rate carry forward.
const islands=['候潮岛','风车屿','松针岛','白帆港'],keepers=['潮生','小满','北辰','南星'];
const policies=['不投保','半额互保','全额互保','分档收费'],routes=['近湾','远海'];
const ids=[0,1,2,3],seasons=10,initial=12,deposit=12;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const span=n=>Array.from({length:n},(_,i)=>i);
const validSeed=n=>Number.isInteger(n)&&n>=1&&n<=9999;
const validPlan=a=>Array.isArray(a)&&a.length<=seasons&&a.every(p=>ids.includes(p));
const fixed=(p,n=seasons)=>Array(n).fill(p);
function draw(seed,t,k,m){
 let x=(Math.imul(seed,15485863)+Math.imul(t,231779)+Math.imul(k,145753))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return Math.floor(((x^(x>>>16))>>>0)/4294967296*m);
}
function conditions(seed,t,i){
 const risk=2+draw(seed,t,10+i,4);
 return [{risk:risk-2,gain:2,hole:2},{risk,gain:5+draw(seed,t,20+i,4),hole:8}];
}
function price(plan,far){
 return plan===0?0:plan===3&&far?3:1;
}
function quote(term,far,plan,trust){
 const {risk,gain,hole}=term,fee=price(plan,far);
 const cover=plan===0?0:plan===1?hole/2:hole;
 // Scores are in tenths of a shell, scaled by the denominator of the trust ratio.
 const margin=(10-risk)*gain-risk*2-fee*10;
 const attrition=risk*(hole*trust.due-cover*trust.paid);
 return {...term,fee,cover,margin,attrition,score:margin*trust.due-attrition};
}
function offer(seed,t,plan,trust,i){
 const options=conditions(seed,t,i).map((term,j)=>quote(term,j,plan,trust));
 const far=Number(options[1].score>options[0].score);
 return {i,options,far};
}
function opening(seed,log,plan){
 const t=log.length+1,prior=log.at(-1);
 if(!validSeed(seed)||!ids.includes(plan)||t>seasons)throw Error('无效保单');
 const reserve=prior?.end??initial,trust=prior?.nextTrust||{paid:1,due:1};
 const offers=ids.map(i=>offer(seed,t,plan,trust,i));
 return {t,plan,reserve,trust,offers};
}
// Proportional payment, then distribute indivisible leftovers by largest remainder.
// Rotate the first island in each season to resolve equal remainders.
function apportion(claims,available,t){
 const due=sum(claims);
 if(due<=available)return claims.slice();
 const paid=claims.map(x=>Math.floor(x*available/due));
 const rank=ids.map(i=>({i,remainder:claims[i]*available%due,tie:(i+1-t+12)%4}))
   .sort((a,b)=>b.remainder-a.remainder||a.tie-b.tie);
 for(let i=0,n=available-sum(paid);i<n;i++)paid[rank[i].i]++;
 return paid;
}
function settle(seed,start,locked=null){
 const {t,plan,reserve,trust,offers}=start;
 const sea=1+draw(seed,t,0,10);
 const loans=offers.map((a,i)=>{
   const far=locked?locked[i]:a.far;
   const {risk,gain,hole,fee,cover}=a.options[far];
   const hit=sea<=risk;
   return {i,far,risk,fee,hit,gross:hit?hole:0,claim:hit?cover:0,profit:(hit?-2:gain)-fee};
 });
 const fees=sum(loans.map(l=>l.fee)),available=reserve+fees;
 const claims=loans.map(l=>l.claim),due=sum(claims);
 const amounts=apportion(claims,available,t),paid=sum(amounts);
 for(const l of loans){
   l.paid=amounts[l.i];l.loss=l.gross-l.paid;
 }
 const nextTrust=due?{paid,due}:trust;
 return {...start,sea,loans,fees,available,due,paid,short:due-paid,end:available-paid,nextTrust,
   far:sum(loans.map(l=>l.far)),gross:sum(loans.map(l=>l.gross)),loss:sum(loans.map(l=>l.loss)),
   profit:sum(loans.map(l=>l.profit))};
}
function run(seed,plan,locked=null){
 if(!validSeed(seed)||!validPlan(plan))throw Error('日历或保单错误');
 if(locked&&(!Array.isArray(locked)||locked.length!==plan.length||
   locked.some(row=>!Array.isArray(row)||row.length!==4||row.some(n=>n!==0&&n!==1))))throw Error('航线记录错误');
 const log=[];
 for(const [i,p] of plan.entries()){
   const a=opening(seed,log,p);
   log.push(settle(seed,a,locked?.[i]));
 }
 return log;
}
function totals(log){
 const all=key=>sum(log.map(d=>d[key]));
 return {far:all('far'),profit:all('profit'),fees:all('fees'),gross:all('gross'),due:all('due'),
   paid:all('paid'),short:all('short'),loss:all('loss'),end:log.at(-1)?.end??initial,
   first:log.find(d=>d.short)?.t||0,misses:log.filter(d=>d.short).length};
}
const decisions=log=>log.map(d=>d.loans.map(l=>l.far));
function controls(seed,n=seasons){
 const paths=ids.map(p=>run(seed,fixed(p,n)));
 paths.push(run(seed,fixed(2,n),decisions(paths[0])));
 paths.push(run(seed,fixed(2,n),decisions(paths[3])));
 return paths;
}
