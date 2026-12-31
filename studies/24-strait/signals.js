// A message is -1 for the west channel, +1 for the east channel.
const size=9,limit=2,rates=[60,70,80,90];
const vessels=['白鹭','海棠','潮生','飞燕','北辰','青禾','云雀','小满','南星'];
const policies=['顺次出航','遇锁独航','逐船通报','全员独航','先投票'];
const list=n=>Array.from({length:n},(_,i)=>i);
const count=(xs,f)=>xs.filter(f).length;
const valid=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const direction=x=>x===-1||x===1;
const eastChance=(d,p)=>1/(1+((100-p)/p)**d);
const locked=d=>Math.abs(d)>=2;

function chart(seed,rate){
 if(!valid(seed,1,9999)||!rates.includes(rate))throw Error('海图设置有误');
 let x=Math.imul(seed,2654435761)>>>0;
 function draw(){
   x^=x<<13;x^=x>>>17;x^=x<<5;
   return (x>>>0)/4294967296;
 }
 const truth=draw()<.5?-1:1;
 const reports=list(size).map(()=>draw()*100<rate?truth:-truth);
 return {seed,rate,truth,reports};
}
function decide(d,report,solo){
 // One private observation has weight one. A tie goes to the private observation.
 return solo?report:Math.sign(d+report)||report;
}
function sail(d,report,solo,share=false){
 const action=decide(d,report,solo);
 const fixed=decide(d,-1,solo)===decide(d,1,solo);
 const learned=share?report:fixed?0:action;
 return {before:d,action,solo,fixed,learned,after:d+learned};
}
// Only inspect a report after its captain sets sail. No private data in the log.
function play(reports,plan){
 if(!Array.isArray(plan)||plan.length>size)throw Error('航程长度有误');
 const log=[];
 let d=0,flags=limit;
 for(const [k,flag] of plan.entries()){
   if(!valid(flag,0,1)||flag&&(!locked(d)||!flags))throw Error('独航旗用法有误');
   if(!direction(reports[k]))throw Error('缺少报告');
   const row=sail(d,reports[k],flag===1);
   flags-=flag;d=row.after;log.push(row);
 }
 return {log,d,flags};
}
function summary(truth,reports,log){
 const correct=count(log,r=>r.action===truth);
 return {actions:log.map(r=>r.action),correct,
   ignored:count(log,r=>r.fixed),known:count(log,r=>r.learned!==0),
   conflict:count(log,(r,i)=>r.action!==reports[i])};
}
// The voting benchmark waits for all nine reports. It has no sequential public log.
function control(truth,reports,policy){
 if(!valid(policy,0,4)||reports.length!==size||!direction(truth)||!reports.every(direction))throw Error('对照参数有误');
 if(policy===4){
   const choice=Math.sign(reports.reduce((s,x)=>s+x,0));
   return {actions:Array(size).fill(choice),correct:truth===choice?size:0,ignored:null,
     known:size,conflict:count(reports,x=>x!==choice)};
 }
 let d=0,flags=limit;
 const log=reports.map(report=>{
   const solo=policy===3||policy===1&&locked(d)&&flags>0;
   if(solo)flags--;
   const r=sail(d,report,solo,policy===2);
   d=r.after;return r;
 });
 return summary(truth,reports,log);
}
const comparisons=(truth,reports)=>policies.map((_,i)=>control(truth,reports,i));
// Count all 2 x 2^9 worlds. Each sequence gets an integer probability weight.
function census(rate){
 if(!rates.includes(rate))throw Error('报告准确率有误');
 const rows=policies.map(()=>({correct:0,allWrong:0,allRight:0,majority:0,known:0}));
 let total=0,better=0,worse=0,same=0;
 for(const truth of [-1,1])for(let code=0;code<2**size;code++){
   const reports=list(size).map(k=>code>>k&1?1:-1);
   const w=reports.reduce((v,x)=>v*(x===truth?rate/10:10-rate/10),1);
   total+=w;
   const results=comparisons(truth,reports);
   const diff=results[1].correct-results[0].correct;
   if(diff>0)better+=w;else if(diff<0)worse+=w;else same+=w;
   results.forEach((r,i)=>{
     const s=rows[i];s.correct+=w*r.correct;s.known+=w*r.known;
     if(r.correct===0)s.allWrong+=w;
     if(r.correct===size)s.allRight+=w;
     if(r.correct>size/2)s.majority+=w;
   });
 }
 return {rate,total,better,worse,same,rows};
}

// Enumerate distinct orderings without changing the number of reports on either side.
function reorders(truth,reports){
 const east=count(reports,x=>x===1),hist=list(size+1).map(()=>0);
 let low,high,total=0;
 for(let mask=0;mask<2**size;mask++){
   const xs=list(size).map(i=>mask>>i&1?1:-1);
   if(count(xs,x=>x===1)!==east)continue;
   const {correct}=control(truth,xs,0);
   total++;hist[correct]++;
   if(!low||low.correct>correct)low={reports:xs,correct};
   if(!high||high.correct<correct)high={reports:xs,correct};
 }
 return {hist,total,low,high};
}
