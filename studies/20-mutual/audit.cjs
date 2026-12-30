// node audit.cjs > checks.json
const assert=require('node:assert/strict');
const raw=require('node:fs').readFileSync(__dirname+'/pool.js','utf8');
const {run,totals,controls,opening,apportion,decisions,fixed,policies,span,sum}=
 new Function(raw+';return {run,totals,controls,opening,apportion,decisions,fixed,policies,span,sum}')();
const eq=assert.deepEqual;
let books=0,ties=0,rationed=0;
function check(path,calendar,plan,lock=null){
 let fund=12,trust={paid:1,due:1};
 eq(path.length,plan.length);
 for(const [k,x] of path.entries()){
   const p=plan[k];
   eq([x.t,x.sea,x.plan,x.reserve,x.trust],[k+1,calendar[k].sea,p,fund,trust]);
   assert(x.sea>=1&&x.sea<=10&&Number.isInteger(x.sea));
   let fees=0,profit=0,gross=0,far=0;
   const claims=[];
   eq(x.loans.length,4);
   for(const [i,l] of x.loans.entries()){
     books++;
     const terms=x.offers[i].options;
     eq(terms[0].gain,2);
     assert(terms[1].gain>=5&&terms[1].gain<=8);
     eq(terms[1].risk-terms[0].risk,2);
     assert(terms[0].risk>=0&&terms[1].risk<=5);
     const premiums=p===0?[0,0]:p===3?[1,3]:[1,1];
     const covered=[[0,0],[1,4],[2,8],[2,8]][p];
     // Evaluate expected scores by enumerating ten equiprobable outcomes.
     const scores=terms.map(({risk,gain},j)=>{
       eq([risk,gain],[calendar[k].offers[i].options[j].risk,calendar[k].offers[i].options[j].gain]);
       let score=0;
       for(let roll=1;roll<=10;roll++){
         const bad=roll<=risk;
         score+=trust.due*((bad?-2:gain)-premiums[j]);
         if(bad)score+=covered[j]*trust.paid-(j?8:2)*trust.due;
       }
       return score;
     });
     eq(scores,terms.map(t=>t.score));
     if(scores[0]===scores[1])ties++;
     const pick=Number(scores[1]>scores[0]);
     eq(x.offers[i].far,pick);
     const j=lock?lock[k][i]:pick,bad=x.sea<=terms[j].risk;
     const recovery=bad?(j?2:8):12;
     const hole=Math.max(0,12-recovery-2);
     const claim=bad?covered[j]:0;
     const net=(bad?-2:terms[j].gain)-premiums[j];
     eq([l.i,l.far,l.hit,l.risk,l.fee,l.claim,l.gross,l.loss,l.profit],
       [i,j,bad,terms[j].risk,premiums[j],claim,hole,hole-l.paid,net]);
     assert(l.paid>=0&&l.paid<=claim);
     fees+=premiums[j];gross+=hole;profit+=net;far+=j;claims.push(claim);
   }
   const due=sum(claims),paid=Math.min(due,fund+fees);
   if(paid<due)rationed++;
   const order=span(4).map(i=>(i+k)%4);
   const base=claims.map(c=>due?Math.floor(c*paid/due):0);
   const rem=claims.map((c,i)=>c*paid-due*base[i]);
   for(let n=paid-sum(base);n>0;n--){
     const winner=order.find(i=>rem[i]===Math.max(...rem));
     base[winner]++;rem[winner]=-1;
   }
   eq(x.loans.map(l=>l.paid),base);
   fund+=fees-paid;
   if(due)trust={paid,due};
   eq([x.fees,x.available,x.due,x.paid,x.short,x.end,x.nextTrust,x.far,x.gross,x.loss,x.profit],
     [fees,fund+paid,due,paid,due-paid,fund,trust,far,gross,gross-paid,profit]);
 }
 const a=totals(path);
 eq(a.end,12+a.fees-a.paid);
 eq(a.loss,a.gross-a.paid);
 eq(a.short,a.due-a.paid);
 return a;
}
function batch(seed){
 const routes=controls(seed),weather=routes[0];
 const scenarios=routes.map((path,i)=>{
   const src=i<4?null:routes[i===4?0:3];
   if(src)eq(decisions(path),decisions(src));
   return check(path,weather,fixed(i<4?i:2),src?decisions(src):null);
 });
 const edits=span(10).map(k=>{
   const plan=fixed(2);plan[k]=3;
   const path=run(seed,plan);
   eq(path.slice(0,k),routes[2].slice(0,k));
   return check(path,weather,plan);
 });
 return {seed,scenarios,edits};
}
for(let i=0;i<10;i++){
 const start=opening(5,run(5,fixed(2,i)),2);
 assert(!('sea' in start||'loans' in start));
 const a=controls(5,i);
 eq(a,controls(5).map(path=>path.slice(0,i)));
 eq(apportion([8,8,8,8],1,i+1),span(4).map(j=>Number(i%4===j)));
}
for(const args of [[5,[4]],[0,[]],[10000,[]],[5,fixed(1,11)],[5,[2],[[1,2,1,1]]]])
 assert.throws(()=>run(...args));
const examples=[batch(5),batch(89)];
eq(examples[0].scenarios.map(a=>a.loss),[16,24,36,0,0,0]);
eq(examples[0].edits[2].loss,24);
const sample=span(128).map(i=>batch(i+1901));
const series=i=>sample.map(b=>b.scenarios[i]);
const avg=xs=>Number((sum(xs)/xs.length).toFixed(3));
function summary(group){
 const metrics=['far','profit','fees','gross','due','paid','short','loss','end','misses'];
 return {mean:Object.fromEntries(metrics.map(k=>[k,avg(group.map(a=>a[k]))])),
   anyMiss:group.filter(a=>a.misses).length,zeroLoss:group.filter(a=>!a.loss).length};
}
function paired(a,b,key='loss'){
 const delta=a.map((v,i)=>v[key]-b[i][key]);
 return {less:delta.filter(n=>n<0).length,equal:delta.filter(n=>!n).length,
   more:delta.filter(n=>n>0).length,meanDifference:avg(delta)};
}
const names=[...policies,'全额锁定不保航线','全额锁定分档航线'];
const differences={fullVsNone:paired(series(2),series(0)),fullVsNoneFar:paired(series(2),series(0),'far'),
 fixedVsNone:paired(series(4),series(0)),fullVsFixed:paired(series(2),series(4)),
 tierVsFull:paired(series(3),series(2)),tierRoutesVsFull:paired(series(5),series(2)),
 tierVsTierRoutes:paired(series(3),series(5)),halfVsFull:paired(series(1),series(2))};
const intervention=paired(sample.flatMap(b=>b.edits),sample.flatMap(b=>Array(10).fill(b.scenarios[2])));
assert(rationed>0&&ties>0);
console.log(JSON.stringify({sample:{start:1901,end:2028,count:128,seasons:10},names,
 results:names.map((name,i)=>({name,...summary(series(i))})),differences,intervention,
 auditIncludingExamples:{books,ties,rationed},examples,
 rows:sample.map(({seed,scenarios,edits})=>({seed,loss:scenarios.map(a=>a.loss),far:scenarios.map(a=>a.far),
   tierForOneSeasonLoss:edits.map(a=>a.loss)}))},null,2));
