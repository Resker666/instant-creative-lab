// Equal-ranking household and interbank claims, settled in indivisible shells.
const ids=[0,1,2,3],islands=['候潮岛','风车屿','松针岛','白帆港'];
const names=['潮生','小满','北辰','南星'];
const zero=()=>[0,0,0,0],sum=a=>a.reduce((s,x)=>s+x,0);
const face=12,budget=6,networks=['单向环线','双向分流'];
const before=i=>(i+3)%4,after=i=>(i+1)%4;
const validSeed=s=>Number.isInteger(s)&&s>=1&&s<=9999;
const validAid=v=>Array.isArray(v)&&v.length===4&&v.every(n=>Number.isInteger(n)&&n>=0)&&sum(v)<=budget;
function draw(seed,n,m){
 let x=(Math.imul(15485863,seed)+Math.imul(168071,n))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return Math.floor(((x^(x>>>16))>>>0)/4294967296*m);
}
function caseFile(seed,net=0,fee=6){
 if(!validSeed(seed)||![0,1].includes(net)||![0,6].includes(fee))throw Error('无效海图');
 const capital=ids.map(i=>1+draw(seed,i,5)),origin=draw(seed,7,4),shock=8+draw(seed,8,6);
 const assets=ids.map(i=>face+capital[i]-(i===origin?shock:0));
 return {seed,net,fee,origin,shock,capital,assets};
}
function routes(net){
 return ids.flatMap(from=>net?[{from,to:after(from),due:8},{from,to:before(from),due:4}]:
   [{from,to:after(from),due:12}]);
}
function flow(net,i,j,amount){
 const back=net?Math.floor((amount+1)/3):0;
 return j===after(i)?amount-back:j===before(i)?back:0;
}
function received(net,paid,i){
 return flow(net,before(i),i,paid[before(i)])+flow(net,after(i),i,paid[after(i)]);
}
// Each round revises promises simultaneously. Actual settlement occurs only at the fixed point.
function solve(c,aid=zero(),record=true){
 if(!validAid(aid))throw Error('救助总额不可超过六枚');
 const log=[],failedAt=zero();
 let paid=ids.map(()=>face);
 for(let step=1;step<=4*face+1;step++){
   const banks=ids.map(i=>{
     const incoming=received(c.net,paid,i);
     const resources=incoming+c.assets[i]+aid[i];
     const failed=resources<2*face;
     if(failed&&!failedAt[i])failedAt[i]=step;
     const cost=failed?Math.min(c.fee,resources):0;
     const payout=Math.min(2*face,resources-cost);
     return {incoming,resources,failed,cost,bank:Math.floor(payout/2),
       home:Math.ceil(payout/2),equity:resources-cost-payout};
   });
   const next=banks.map(b=>b.bank);
   if(next.some((n,i)=>n>paid[i]))throw Error('不应增加兑付承诺');
   const stable=next.every((n,i)=>n===paid[i]);
   if(record)log.push({step,prev:paid,banks,stable});
   if(stable){
     return {aid:aid.slice(),log,banks,failedAt,steps:step,spent:sum(aid),
       failures:banks.filter(b=>b.failed).length,loss:4*face-sum(banks.map(b=>b.home)),
       costs:sum(banks.map(b=>b.cost)),equity:sum(banks.map(b=>b.equity))};
   }
   paid=next;
 }
 throw Error('未收敛');
}
function allocations(){
 const all=[];
 for(let a=0;a<=budget;a++)for(let b=0;b<=budget-a;b++)
 for(let c=0;c<=budget-a-b;c++)for(let d=0;d<=budget-a-b-c;d++)all.push([a,b,c,d]);
 return all;
}
const options=allocations();
const solo=i=>ids.map(j=>i===j?budget:0);
const byLoss=(a,b)=>a.loss-b.loss||a.failures-b.failures||a.spent-b.spent;
function search(c){
 const rows=options.map(v=>solve(c,v,false));
 const protect=rows.reduce((a,b)=>byLoss(a,b)<=0?a:b);
 return {rows,protect};
}
