// Prices are in whole units per standard parcel, one posted quote per tender.
// Tokens are indivisible and each has a persistent serial number.
const islands=['候潮岛','风车屿','松针岛','白帆港'],traders=['潮生','小满','北辰','南星'];
const goods=['鲜鱼','蜜橘','茶叶','陶罐'],currency=['白贝','铜片','稻米'],units=['枚','片','袋'];
const four=[0,1,2,3],three=[0,1,2],END=18,OPEN=4,TIDE=10,NOTES=3;
const tides=['没有贝潮','四岛均分','只到候潮岛'];
const sum=a=>a.reduce((t,x)=>t+x,0);
const validSeed=s=>Number.isInteger(s)&&s>0&&s<10000;
const validMove=m=>m===null||!!m&&four.includes(m.buyer)&&three.includes(m.unit);
const amount=(k,n)=>n+' '+units[k]+(k===1?'铜':currency[k]);
function rand(seed,d,n){
 let x=(Math.imul(seed,95119)+Math.imul(d,231779)+Math.imul(n,145753))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
function want(seed,d,i){
 return (i+1+Math.floor(rand(seed,d,i)*3))%4;
}
const copy=a=>a.map(row=>row.map(list=>list.slice()));
const balances=a=>a.map(wallet=>wallet.map(pile=>pile.length));
function starter(seed){
 if(!validSeed(seed))throw Error('无效日历');
 return four.map(i=>three.map(k=>Array.from({length:1+Math.floor(rand(seed,0,i*3+k)*6)},
   (_,n)=>k+'-'+i+'-'+(n+1))));
}
function transfer(wallet,record,from,to,k,n,kind,issued=null){
 if(n===0)return;
 if(n>wallet[from][k].length)throw Error('付款超出持有量');
 const ids=wallet[from][k].splice(0,n);
 record.push({from,to,k,kind,issued,ids});
}
// All payments in the same phase leave their owners before any are credited.
function settle(wallet,entries){
 for(const e of entries)wallet[e.to][e.k].push(...e.ids);
}
function morning(seed,history,tide,mode='market'){
 const day=history.length+1,last=history.at(-1);
 if(!three.includes(tide)||day>END)throw Error('无效交易日');
 const wallet=last?copy(last.wallet):starter(seed);
 const price=last?last.next.slice():[2,2,2];
 const issued=day===TIDE&&tide?48:0;
 for(let j=0;j<issued;j++)wallet[tide===1?j%4:0][0].push('0-4-'+(j+1));
 const loans=(last?.loans||[]).map(x=>({...x})),paid=[];
 for(const a of loans){
   if(a.closed)continue;
   const qty=Math.min(a.left,wallet[a.buyer][a.k].length);
   transfer(wallet,paid,a.buyer,a.seller,a.k,qty,'repay',a.day);
   a.left-=qty;
   if(!a.left||day===a.day+3)a.closed=day;
 }
 settle(wallet,paid);
 const cash=balances(wallet),wants=four.map(i=>want(seed,day,i));
 const prior=history.slice(-4);
 const offers=four.map(i=>{
   const scores=three.map(k=>{
     const outlets=four.filter(j=>j!==i&&prior.some(d=>d.orders.some(o=>o.seller===j&&o.k===k&&o.down>0)));
     const stock=Math.min(3,Math.floor(cash[i][k]/price[k]));
     return {k,outlets,stock,points:2*outlets.length-stock,tie:rand(seed,day,40+i*3+k)};
   });
   const top=scores.slice().sort((a,b)=>b.points-a.points||b.tie-a.tie);
   const accepts=day<OPEN||mode==='barter'?[]:mode==='shell'?[0]:top.slice(0,2).map(a=>a.k);
   return {scores,accepts};
 });
 const orders=four.map(buyer=>{
   const seller=wants[buyer],swap=wants[seller]===buyer;
   const own=loans.filter(a=>a.buyer===buyer);
   const options=three.map(k=>{
     const have=cash[buyer][k],gap=Math.max(0,price[k]-have);
     let reason='';
     if(swap)reason='已直接互换';
     else if(day<OPEN||mode==='barter')reason='只收实物';
     else if(!offers[seller].accepts.includes(k))reason='摊主不收';
     else if(gap>0){
       if(gap>2)reason='差额超过 2';
       else if(day>END-3)reason='已停赊';
       else if(own.some(a=>a.left&&a.closed))reason='有坏账';
       else if(own.some(a=>a.left))reason='旧账未清';
       else if(loans.length>=NOTES)reason='担保已用完';
     }
     return {k,have,gap,reason,rate:have/price[k],tie:rand(seed,day,60+buyer*3+k)};
   });
   const best=options.filter(x=>!x.reason&&!x.gap).sort((a,b)=>b.rate-a.rate||b.tie-a.tie)[0];
   return {buyer,seller,swap,options,auto:best?.k??null};
 });
 return {day,issued,mode,wants,price,loans,paid,wallet,cash,offers,orders};
}
function suggest(morning){
 // One guarantee per day at most. Do not borrow if a cash sale was possible.
 const candidates=morning.orders.filter(o=>o.auto===null&&!o.swap)
   .flatMap(o=>o.options.filter(a=>!a.reason&&a.gap).map(a=>({buyer:o.buyer,...a})));
 const pick=candidates.sort((a,b)=>a.gap-b.gap||b.tie-a.tie)[0];
 return pick?{buyer:pick.buyer,unit:pick.k}:null;
}
function closeMarket(start,move=null){
 if(!validMove(move))throw Error('无效指令');
 const {price,day}=start,wallet=copy(start.wallet),loans=start.loans.map(x=>({...x})),sales=[];
 let skipped='';
 const orders=start.orders.map(o=>{
   const {buyer,seller}=o;
   let k=o.auto,manual=false;
   if(move?.buyer===buyer){
     const choice=o.options[move.unit];
     if(choice.reason)skipped=choice.reason;
     else{k=move.unit;manual=true}
   }
   const debt=k===null?0:o.options[k].gap;
   const down=k===null?0:price[k]-debt;
   if(k!==null)transfer(wallet,sales,buyer,seller,k,down,'buy',day);
   if(debt)loans.push({buyer,seller,day,k,debt,left:debt,closed:null});
   return {...o,k,manual,down,debt,ok:o.swap||k!==null};
 });
 settle(wallet,sales);
 const volume=three.map(k=>orders.filter(o=>o.k===k).length);
 const short=three.map(k=>orders.some(o=>!o.swap&&start.offers[o.seller].accepts.includes(k)&&o.options[k].gap>0));
 const next=three.map(k=>volume[k]>=2?Math.min(9,price[k]+1):
   !volume[k]&&short[k]?Math.max(1,price[k]-1):price[k]);
 return {...start,wallet,orders,loans,sales,move,skipped,volume,short,next,
    success:orders.filter(o=>o.ok).length,swaps:orders.filter(o=>o.swap).length};
}
function run(seed,{tide=1,mode='market',moves=[],end=END}={}){
 if(!validSeed(seed)||!three.includes(tide)||!Number.isInteger(end)||end<0||end>END)throw Error('日历参数错误');
 const log=[];
 for(let j=0;j<end;j++){
   const start=morning(seed,log,tide,mode);
   const move=j<moves.length?moves[j]:mode==='credit'?suggest(start):null;
   log.push(closeMarket(start,move));
 }
 return log;
}
function stats(log){
 const orders=log.flatMap(l=>l.orders),loans=log.at(-1)?.loans||[];
 const flow=three.map(k=>orders.filter(o=>o.k===k).length);
 const trail=new Set(),reuse=[0,0,0];
 for(const d of log)for(const e of [...d.paid,...d.sales]){
   for(const id of e.ids){
     if(trail.has(id)&&e.kind==='buy')reuse[e.k]++;
     trail.add(id);
   }
 }
 return {success:orders.filter(o=>o.ok).length,swaps:orders.filter(o=>o.swap).length,flow,reuse,
   issued:sum(log.map(d=>d.issued)),loans:loans.length,settled:loans.filter(a=>!a.left).length,
   writtenOff:three.map(k=>sum(loans.filter(a=>a.closed&&a.k===k).map(a=>a.left))),
   outstanding:three.map(k=>sum(loans.filter(a=>!a.closed&&a.k===k).map(a=>a.left))),
   bad:loans.filter(a=>a.closed&&a.left>0).length,missed:log.filter(d=>d.skipped).length};
}
function circuit(log,id){
 const steps=[];
 for(const d of log)for(const e of [...d.paid,...d.sales]){
   if(e.ids.includes(id))steps.push({day:d.day,kind:e.kind,from:e.from,to:e.to,issued:e.issued});
 }
 return steps;
}
function comparisons(seed,moves,tide,end=END){
 return [run(seed,{tide,moves,end}),run(seed,{tide:0,end}),run(seed,{tide:1,end}),
   run(seed,{tide:2,end}),run(seed,{mode:'credit',tide,end}),
   run(seed,{mode:'barter',tide,end}),run(seed,{mode:'shell',tide,end})];
}
