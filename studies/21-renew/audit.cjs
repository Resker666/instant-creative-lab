// node audit.cjs > checks.json
const assert=require('node:assert/strict'),eq=assert.deepStrictEqual;
const src=require('node:fs').readFileSync(__dirname+'/renew.js','utf8');
const {roster,replay,totals,solve,greedy,controls,range}=
 new Function(src+';return {roster,replay,totals,solve,greedy,controls,range}')();
let finished=0,records=0;
const four=[0,1,2,3];
const includes=(m,i)=>Math.floor(m/2**i)%2===1;
const listed=m=>four.filter(i=>includes(m,i));
const sum=a=>a.reduce((x,y)=>x+y,0);
const average=a=>+(sum(a)/a.length).toFixed(4);
const loss=(c,group)=>sum(group.map(i=>c.risk[i]));
const flat=(c,group)=>group.length?Math.floor((loss(c,group)+group.length-1)/group.length)+2:0;
function verify(c,path,mode,plan){
 let group=four.slice(),vouchers=c.budget,total=0,unused=0,profit=0,out=0,closed=0;
 eq(path.length,6);
 for(const [k,d] of path.entries()){
   records++;
   eq(d.t,k+1);
   eq(group,listed(d.previous));
   const p=group.length?flat(c,mode===1?four:group):0;
   eq(d.flat,mode===2?null:p);
   const next=[],aid=listed(plan[k]);
   let spent=0,own=0,rev=0;
   for(const i of four){
     const fee=mode===2&&group.length?c.risk[i]+2:p;
     eq(d.fees[i],fee);
     const gap=Math.max(0,fee-c.cap[i]);
     eq(gap,d.gaps[i]);
     const willing=fee>0&&(mode===3||!gap);
     eq(includes(d.willing,i),willing);
     eq(includes(d.eligible,i),gap>0);
     if(aid.includes(i)){
       assert(mode===0&&!willing&&gap>0);
       spent+=gap;
     }
     if(willing||aid.includes(i)){
       next.push(i);own+=willing?fee:c.cap[i];rev+=fee;
     }
   }
   vouchers-=spent;
   assert(vouchers>=0);
   const expected=loss(c,next),miss=loss(c,four.filter(i=>!next.includes(i)));
   eq(d.aid,plan[k]);eq(listed(d.active),next);
   eq([d.n,d.spent,d.left,d.own,d.revenue],[next.length,spent,vouchers,own,rev]);
   eq([d.expected,d.uncovered,d.margin],[expected,miss,rev-expected-2*next.length]);
   eq(d.next,!next.length?0:mode===2?null:flat(c,mode===1?four:next));
   if(!next.length&&!closed)closed=k+1;
   if(k&&mode!==2)eq(d.flat,path[k-1].next);
   group=next;total+=next.length;unused+=miss;out+=own;profit+=d.margin;
 }
 const summary={cover:total,final:group.length,spent:c.budget-vouchers,own:out,uncovered:unused,margin:profit,closed};
 eq(totals(path),summary);
 return summary;
}
// Independent exhaustive traversal of every affordable set of members each season.
// No memoization and no calls into the pricing or subsidy logic being checked.
function exhaustive(c){
 let maximum=-1,safest=-1;
 const visit=(k,group,left,n,insured)=>{
   if(k===6||!group.length){
     finished++;
     safest=Math.max(safest,insured*10000+n*100+group.length*10+left);
     maximum=Math.max(maximum,n*100+group.length*10+left);
     return;
   }
   const p=flat(c,group);
   const willing=four.filter(i=>p<=c.cap[i]),optional=four.filter(i=>p>c.cap[i]);
   function choose(j,cost,party){
     if(cost>left)return;
     if(j===optional.length)return visit(k+1,party,left-cost,n+party.length,insured+loss(c,party));
     const i=optional[j];
     choose(j+1,cost,party);
     choose(j+1,cost+p-c.cap[i],party.concat(i));
   }
   choose(0,0,willing);
 };
 visit(0,four,c.budget,0,0);
 return [maximum,safest];
}
// The ordinary score is at most 2452. Compare the independent rankings exactly.
const rank=(a,budget)=>a.cover*100+a.final*10+(budget-a.spent);
const ranks=(c,w,r)=>[rank(w,c.budget),(6*sum(c.risk)-r.uncovered)*10000+rank(r,c.budget)];
const zero=[0,0,0,0,0,0];
const names=['不发券','锁定首价','按险定价','四家必保','差额小优先','家次最多','风险最少'];
function study(c){
 const paths=controls(c);
 const results=paths.map((path,i)=>verify(c,path,i,zero));
 const naive=greedy(c),winner=solve(c),safest=solve(c,[],true);
 for(const plan of [naive,winner.plan,safest.plan]){
   const path=replay(c,plan);
   results.push(verify(c,path,0,plan));
 }
 eq(ranks(c,winner,safest),exhaustive(c));
 eq(winner.cover,results[5].cover);eq(safest.uncovered,results[6].uncovered);
 assert(rank(results[5],c.budget)>=rank(results[4],c.budget));
 assert(results[5].cover>=results[0].cover);
 const frontier=range(7).map(b=>solve({...c,budget:b}).cover);
 eq(frontier[0],results[0].cover);
 for(let k=1;k<=6;k++)assert(frontier[k]>=frontier[k-1]);
 return {c,results,naive,best:winner.plan,safest:safest.plan,frontier,prices:paths[0].map(x=>x.flat),sizes:paths[0].map(x=>x.n)};
}
const examples=[1,24].map(n=>study(roster(n)));
eq(examples[0].prices,[8,9,11,12,0,0]);eq(examples[0].sizes,[3,2,1,0,0,0]);
eq(examples[0].results.map(a=>a.cover),[6,18,18,24,21,21,21]);
eq(examples[1].results.slice(4,6).map(a=>a.cover),[12,17]);
const latePlan=[0,0,0,1,0,0],c=roster();
eq(solve(c,[0,0,0]).plan,latePlan);
const late=verify(c,replay(c,latePlan),0,latePlan);
eq([late.cover,late.final],[14,3]);
for(const p of [[16],[-1],[1],[4,4,4,4,4],[0,0,0,0,1],Array(7).fill(0)])assert.throws(()=>replay(c,p));
for(const config of [{...c,cap:[1,4,2,17]},{...c,risk:[]},{...c,budget:13}])assert.throws(()=>solve(config));
for(const config of [{...c,seed:0,cap:[1,1,1,1],budget:0},{...c,seed:0,cap:[16,16,16,16],budget:12},
                     {...c,seed:0,risk:[12,2,2,2],cap:[1,7,7,7],budget:4}]){
 const w=solve(config);eq(ranks(config,w,solve(config,[],true)),exhaustive(config));
 verify(config,replay(config,w.plan),0,w.plan);
}
const sample=range(128).map(i=>study(roster(2101+i)));
const column=(j,key)=>sample.map(r=>r.results[j][key]);
const summary=names.map((name,j)=>{
 const means=Object.fromEntries(['cover','final','spent','own','uncovered','margin'].map(k=>[k,average(column(j,k))]));
 return {name,...means,closures:column(j,'closed').filter(x=>x).length,deficits:column(j,'margin').filter(x=>x<0).length};
});
function paired(i,j,key){
 const differences=sample.map(r=>r.results[i][key]-r.results[j][key]);
 return {less:differences.filter(x=>x<0).length,equal:differences.filter(x=>!x).length,
   more:differences.filter(x=>x>0).length,mean:average(differences)};
}
const pairedOutcomes={repricedVsFrozen:paired(0,1,'cover'),bestVsNone:paired(5,0,'cover'),
 bestVsGreedy:paired(5,4,'cover'),bestVsGreedyRisk:paired(5,4,'uncovered'),
 safestVsBest:paired(6,5,'cover'),safestVsBestRisk:paired(6,5,'uncovered'),
 ratedVsFrozenRisk:paired(2,1,'uncovered')};
const frontier=range(7).map(i=>average(sample.map(x=>x.frontier[i])));
const rows=sample.map(({c,prices,sizes,results,best,safest})=>({seed:c.seed,prices,sizes,best,safest,coverage:results.map(a=>a.cover),uncovered:results.map(a=>a.uncovered)}));
console.log(JSON.stringify({sample:[2101,2228],budget:4,summary,pairedOutcomes,frontier,examples,late,
 tests:{records,exhaustiveLeaves:finished},rows},null,2));
