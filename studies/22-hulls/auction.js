// Six consecutive auctions. There is no feedback from bids to underlying quality.
const ids=[0,1,2,3],days=6,prices=[4,10,16],floors=[2,8,13],grades=['漏水','旧损','完好'];
const keepers=['潮生','小满','北辰','南星'],boats=['跃鲤号','青岚号','紫燕号','金穗号'];
const policies=['随市出价','看信誉','签保修','逐船验','锁定首价','全样本估价'];
const range=n=>Array.from({length:n},(_,i)=>i);
const sum=a=>a.reduce((x,y)=>x+y,0);
const valid=(x,l,h)=>Number.isInteger(x)&&x>=l&&x<=h;
const has=(mask,i)=>!!(mask&(1<<i));
function config(seed=13,fee=1,cap=8){
 if(!valid(seed,1,9999)||!valid(fee,1,3)||![4,8,12].includes(cap))throw Error('无效船册或费用');
 return {seed,fee,cap};
}
// Shuffle four vendor profiles. Name, sail and paint never reveal a specific hull.
function fleet(seed){
 config(seed);
 let x=Math.imul(seed,2654435761)>>>0;
 function draw(n){
   x^=x<<13;x^=x>>>17;x^=x<<5;
   return Math.floor((x>>>0)/4294967296*n);
 }
 const profiles=[[6,9],[3,8],[2,6],[1,3]];
 for(let i=3;i>0;i--){
   const j=draw(i+1);[profiles[i],profiles[j]]=[profiles[j],profiles[i]];
 }
 const lots=range(days+3).map(()=>profiles.map(([a,b])=>{
   const k=draw(10);return k<a?0:k<b?1:2;
 }));
 return {past:lots.slice(0,3),stock:lots.slice(3)};
}
const repair=(c,q)=>Math.min(c.cap,16-prices[q]);
const worth=(c,q,mode)=>prices[q]+(mode===2?repair(c,q):0);
function records(f,log,i){
 // Private history per vendor uses the three latest completed sales, never rejected bids.
 return f.past.map(row=>row[i]).concat(log.filter(d=>d.trades[i].sold).map(d=>d.trades[i].q)).slice(-3);
}
function pool(log){
 for(let k=log.length-1;k>=0;k--){
   const sold=log[k].trades.filter(a=>a.sold);
   if(sold.length)return {day:k+1,values:sold.map(a=>a.q)};
 }
 return {day:0,values:[0,1,1,2]};
}
// Presentation and quoting consume the same redacted material.
function offer(c,f,log,mode=0,checked=0){
 if(!valid(mode,0,5)||!valid(checked,0,15)||log.length>=days)throw Error('报价条件错误');
 if(mode===3)checked=15;
 const k=log.length,market=pool(mode===4?[]:log);
 const material=ids.map(i=>{
   const known=has(checked,i);
   const history=records(f,log,i);
   const sample=known?[f.stock[k][i]]:mode===1?history:mode===5&&k?f.stock[k-1]:market.values;
   const total=sum(sample.map(q=>worth(c,q,mode)));
   return {i,q:known?sample[0]:null,history,sample,total,bid:Math.floor(total/sample.length)-1};
 });
 return {day:k+1,mode,checked,market,material,bids:material.map(x=>x.bid)};
}
function settle(c,f,o,bids=o.bids){
 if(!Array.isArray(bids)||bids.length!==4||!bids.every(x=>valid(x,0,16)))throw Error('报价错误');
 const trades=ids.map(i=>{
   const q=f.stock[o.day-1][i],price=bids[i],keep=floors[q];
   const promised=o.mode===2?repair(c,q):0;
   const sold=price>=keep+promised;
   const back=sold?promised:0,fee=has(o.checked,i)?c.fee:0,escrow=Number(sold&&o.mode===2);
   const buyer=(sold?prices[q]+back-price:0)-fee-escrow;
   const seller=sold?price-back-keep:0;
   return {i,q,price,keep,promised,sold,back,fee,escrow,buyer,seller};
 });
 return {day:o.day,mode:o.mode,checked:o.checked,suggested:o.bids,bids:bids.slice(),trades};
}
function replay(c,plan){
 config(c.seed,c.fee,c.cap);
 if(!Array.isArray(plan)||plan.length>days)throw Error('天数错误');
 const f=fleet(c.seed),log=[];
 for(const p of plan){
   if(!p||!valid(p.mode,0,2)||!valid(p.checked,0,15)||!Array.isArray(p.bids))throw Error('收购记录错误');
   log.push(settle(c,f,offer(c,f,log,p.mode,p.checked),p.bids));
 }
 return log;
}
function auto(c,mode,n=days){
 if(!valid(n,0,days)||!valid(mode,0,5))throw Error('无效对照');
 const log=[],f=fleet(c.seed);
 while(log.length<n)log.push(settle(c,f,offer(c,f,log,mode)));
 return log;
}
function totals(log){
 const lots=log.flatMap(d=>d.trades),sold=lots.filter(a=>a.sold);
 const add=k=>sum(lots.map(a=>a[k]));
 const good=sold.filter(a=>a.q===2).length,bad=sold.filter(a=>a.q===0).length;
 const available=lots.filter(a=>a.q===2).length;
 const buyer=add('buyer'),seller=add('seller'),fees=add('fee')+add('escrow');
 return {sold:sold.length,good,bad,available,missed:available-good,
   buyer,seller,fees,back:add('back'),surplus:buyer+seller};
}
// Post-close experiment. Hold inventory fixed and replace a single day's pooled bid.
function reprice(c,k,p){
 if(!valid(k,0,days-1)||!valid(p,0,16))throw Error('改价条件有误');
 const f=fleet(c.seed),log=[];
 while(log.length<days){
   const o=offer(c,f,log);
   log.push(settle(c,f,o,log.length===k?ids.map(()=>p):o.bids));
 }
 return log;
}
