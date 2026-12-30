// Independent transaction replay and paired comparisons on held-out calendars.
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(__dirname+'/market.js','utf8');
const {run,starter,stats,circuit,END,three,four,sum,validMove}=Function(source+
  '\nreturn {run,starter,stats,circuit,END,three,four,sum,validMove}')();
const count=(a,f)=>a.filter(f).length;
const accepting=d=>count(d.offers,o=>o.accepts.includes(0));
const sets={
  barter:{mode:'barter'},shellOnly:{mode:'shell'},noTide:{tide:0},
  even:{tide:1},concentrated:{tide:2},credit:{mode:'credit',tide:1}
};
let daysChecked=0,transfers=0;
function verify(seed,log,tide=1){
 const bags=starter(seed),records=[],seen=new Set(),reuse=[0,0,0];
 const minted=new Set(bags.flat(2));
 let quote=[2,2,2];
 for(const [idx,d] of log.entries()){
   assert.equal(d.day,idx+1);
   assert.deepEqual(d.price,quote);
   assert.equal(d.issued,idx===9&&tide!==0?48:0);
   for(let i=1;i<=d.issued;i++){
     const id='0-4-'+i;
     bags[tide===2?0:(i-1)%4][0].push(id);
     minted.add(id);
   }
   // Remove an entire phase before allowing any money to be spent again.
   function phase(events){
     const sent=new Set();
     for(const e of events){
       assert.notEqual(e.from,e.to);assert.ok(e.ids.length);
       assert.deepEqual(bags[e.from][e.k].splice(0,e.ids.length),e.ids);
       for(const id of e.ids){
         assert.ok(!sent.has(id));sent.add(id);
         if(e.kind==='buy'&&seen.has(id))reuse[e.k]++;
         seen.add(id);transfers++;
       }
     }
     for(const e of events)bags[e.to][e.k].push(...e.ids);
   }
   const repayments=[];
   for(const r of records.filter(a=>!a.closed)){
     const ids=bags[r.buyer][r.k].slice(0,r.left);
     if(ids.length)repayments.push({from:r.buyer,to:r.seller,k:r.k,kind:'repay',issued:r.day,ids});
     r.left-=ids.length;
     if(!r.left||d.day-r.day===3)r.closed=d.day;
   }
   assert.deepEqual(repayments,d.paid);
   phase(d.paid);
   assert.deepEqual(d.cash,bags.map(w=>w.map(a=>a.length)));
   const volume=[0,0,0],short=[false,false,false],sales=[];
   let success=0;
   for(const i of four){
     const offer=d.offers[i],o=d.orders[i],j=d.wants[i];
     assert.equal(o.seller,j);assert.notEqual(i,j);assert.equal(o.buyer,i);
     assert.equal(o.swap,d.wants[j]===i);
     const scores=three.map(k=>{
       const outlets=new Set();
       for(const prev of log.slice(Math.max(0,idx-4),idx)){
         for(const e of prev.sales)if(e.k===k&&e.to!==i)outlets.add(e.to);
       }
       const points=2*outlets.size-Math.min(3,Math.floor(bags[i][k].length/d.price[k]));
       assert.equal(offer.scores[k].points,points);
       return points;
     });
     if(idx<3||d.mode==='barter')assert.deepEqual(offer.accepts,[]);
     else if(d.mode==='shell')assert.deepEqual(offer.accepts,[0]);
     else{
       assert.equal(new Set(offer.accepts).size,2);
       assert.equal(Math.min(...scores),scores[three.find(k=>!offer.accepts.includes(k))]);
     }
     const choices=o.swap?[]:d.offers[j].accepts;
     const liquid=choices.filter(k=>d.cash[i][k]>=quote[k]);
     if(!o.manual){
       if(liquid.length){
         assert.ok(liquid.includes(o.k));
         assert.equal(d.cash[i][o.k]/quote[o.k],Math.max(...liquid.map(k=>d.cash[i][k]/quote[k])));
       }else assert.equal(o.k,null);
     }
     assert.equal(o.ok,o.swap||o.k!==null);
     if(o.ok)success++;
     for(const k of choices)if(d.cash[i][k]<quote[k])short[k]=true;
     if(o.k===null)continue;
     const k=o.k;
     assert.ok(choices.includes(k));
     assert.equal(o.down,Math.min(d.cash[i][k],quote[k]));
     assert.equal(o.debt,quote[k]-o.down);
     if(o.down)sales.push({from:i,to:j,k,kind:'buy',issued:d.day,ids:bags[i][k].slice(0,o.down)});
     volume[k]++;
     if(o.debt){
       assert.ok(o.manual&&o.debt<=2&&records.length<3&&d.day<=15);
       assert.ok(!records.some(a=>a.buyer===i&&a.left));
       records.push({buyer:i,seller:j,day:d.day,k,debt:o.debt,left:o.debt,closed:null});
     }
   }
   assert.ok(count(d.orders,o=>o.manual)<=1);
   assert.deepEqual(sales,d.sales);phase(d.sales);
   assert.deepEqual(records,d.loans);assert.deepEqual(d.wallet,bags);
   const all=bags.flat(2);
   assert.equal(all.length,minted.size);
   assert.deepEqual(new Set(all),minted);
   assert.equal(success,d.success);assert.deepEqual(volume,d.volume);assert.deepEqual(short,d.short);
   quote=three.map(k=>Math.max(1,Math.min(9,quote[k]+(volume[k]>1?1:!volume[k]&&short[k]?-1:0))));
   assert.deepEqual(quote,d.next);
   daysChecked++;
 }
 assert.deepEqual(reuse,stats(log).reuse);
 assert.ok(records.every(r=>r.closed&&r.closed<=r.day+3));
}
const mean=(arr,f=x=>x)=>arr.length?Number((sum(arr.map(f))/arr.length).toFixed(4)):null;
const digest=l=>{
 const s=stats(l),end=l.at(-1),late=l.slice(9);
 return {success:s.success,swaps:s.swaps,flow:s.flow,reuse:s.reuse,loans:s.loans,bad:s.bad,
  lastShellQuote:end.price[0],lastShellOutlets:accepting(end),lastShellOrders:end.volume[0],
  lateShellOrders:sum(late.map(d=>d.volume[0])),lateShellValue:sum(late.map(d=>d.volume[0]*d.price[0])),
  lateNewShellsSpent:new Set(late.flatMap(d=>d.sales.flatMap(e=>e.ids.filter(id=>id.startsWith('0-4-'))))).size};
};
const paired=(a,b,metric='success')=>{
 const diffs=a.map((r,j)=>r[metric]-b[j][metric]);
 return {higher:count(diffs,x=>x>0),same:count(diffs,x=>x===0),lower:count(diffs,x=>x<0),meanDifference:mean(diffs)};
};
const round=Object.fromEntries(Object.keys(sets).map(k=>[k,[]]));
const changed=[],baseline=[],caseKeys=[],cashCases=[];
const switches={both:0,onlyEven:0,onlyNoTide:0,neither:0};
for(let seed=1301;seed<=1428;seed++){
 const runs={};
 for(const [k,opts] of Object.entries(sets)){
   const log=run(seed,opts);verify(seed,log,opts.tide);
   runs[k]=log;round[k].push(digest(log));
 }
 const {noTide,even,concentrated}=runs;
 assert.deepEqual(noTide.slice(0,9),even.slice(0,9));
 assert.deepEqual(even.slice(0,9),concentrated.slice(0,9));
 for(const l of Object.values(runs)){
   assert.deepEqual(l.map(d=>d.wants),even.map(d=>d.wants));
   assert.deepEqual(l.map(d=>d.swaps),even.map(d=>d.swaps));
 }
 const active=l=>l.slice(9).some(d=>d.volume[0]);
 switches[active(even)?active(noTide)?'both':'onlyEven':active(noTide)?'onlyNoTide':'neither']++;
 // Replicate the single change with both alternatives entirely cash-funded.
 const cashOption=(o,a)=>!a.reason&&!a.gap&&a.k!==o.k;
 const buyer=even[3].orders.find(o=>o.k!==null&&o.options.some(a=>cashOption(o,a)));
 if(buyer){
   const unit=buyer.options.find(a=>cashOption(buyer,a)).k;
   const moves=[null,null,null,{buyer:buyer.buyer,unit}];
   const alt=run(seed,{moves});verify(seed,alt);
   assert.equal(stats(alt).loans,0);assert.equal(alt[3].orders[buyer.buyer].k,unit);
   cashCases.push({seed,delta:stats(alt).flow[0]-stats(even).flow[0]});
 }
 // One alternate transaction per eligible calendar, chosen without looking at outcomes.
 const o=even[3].orders.find(r=>r.k!==null&&r.options.some(a=>!a.reason&&a.k!==r.k));
 if(o){
   const unit=o.options.find(a=>!a.reason&&a.k!==o.k).k;
   const moves=[null,null,null,{buyer:o.buyer,unit}];
   const alt=run(seed,{moves});verify(seed,alt);
   assert.deepEqual(alt.slice(0,3),even.slice(0,3));assert.ok(!alt[3].skipped);
   caseKeys.push(seed);
   baseline.push(digest(even));changed.push(digest(alt));
 }
}
const summary={};
for(const [name,rows] of Object.entries(round)){
 const v=sum(rows.map(x=>x.lateShellOrders));
 summary[name]={meanFulfilled:mean(rows,x=>x.success),meanBarterRequests:mean(rows,x=>x.swaps),
   meanOrders:three.map(k=>mean(rows,x=>x.flow[k])),meanReuse:three.map(k=>mean(rows,x=>x.reuse[k])),
   loans:sum(rows.map(x=>x.loans)),badNotes:sum(rows.map(x=>x.bad)),calendarsWithBadNote:count(rows,x=>x.bad),
   meanLastShellQuote:mean(rows,x=>x.lastShellQuote),meanLastShellOutlets:mean(rows,x=>x.lastShellOutlets),
   calendarsWithLastShellOutlet:count(rows,x=>x.lastShellOutlets),calendarsWithLastShellOrder:count(rows,x=>x.lastShellOrders),
   lateShellOrders:v,lateWeightedShellQuote:v?Number((sum(rows.map(x=>x.lateShellValue))/v).toFixed(4)):null,
   noLateShellOrders:count(rows,x=>!x.lateShellOrders),meanDistinctNewShellsSpent:mean(rows,x=>x.lateNewShellsSpent)};
}
const demo=run(25),copper=run(25,{moves:[null,null,null,{buyer:0,unit:1}]});
verify(25,demo);verify(25,copper);
assert.deepEqual(stats(demo).flow,[28,3,16]);assert.deepEqual(stats(copper).flow,[1,20,18]);
assert.equal(copper[5].loans[0].closed,6);
assert.deepEqual(circuit(demo,'0-0-1').map(e=>e.day),[4,5,11,13,16,18]);
assert.ok(copper.slice(5).every(d=>!accepting(d)));
assert.ok(!validMove({buyer:2,unit:37}));
assert.throws(()=>run(0));assert.throws(()=>run(1,{moves:[{}]}));
const {even,credit,noTide,concentrated}=round;
console.log(JSON.stringify({
 seeds:[1301,1428],calendars:even.length,days:END,media:['白贝','铜片','稻米'],lateDays:[10,18],
 summary,paired:{evenVsNone:paired(even,noTide),evenVsConcentrated:paired(even,concentrated),
  creditVsEven:paired(credit,even),evenVsNoneLastShellQuote:paired(even,noTide,'lastShellQuote')},
 anyShellOrderDays10to18:switches,
 cashOnlyAlternativeDay4:{n:cashCases.length,eligibleSeeds:cashCases.map(r=>r.seed),
  differenceAtLeastTenShellOrders:count(cashCases,r=>Math.abs(r.delta)>=10),
  maxAbsoluteDifference:Math.max(...cashCases.map(r=>Math.abs(r.delta)))},
 firstAlternativeDay4:{n:caseKeys.length,eligibleSeeds:caseKeys,fulfilled:paired(changed,baseline),
  shellOrders:paired(changed.map(r=>({x:r.flow[0]})),baseline.map(r=>({x:r.flow[0]})),'x'),
  differenceAtLeastTenShellOrders:count(changed,(r,i)=>Math.abs(r.flow[0]-baseline[i].flow[0])>=10),
  maxAbsoluteDifference:Math.max(...changed.map((r,i)=>Math.abs(r.flow[0]-baseline[i].flow[0])))},
 example25:{default:digest(demo),copper:digest(copper),firstShell:circuit(demo,'0-0-1'),note:copper.at(-1).loans[0]},
 verified:{daysChecked,transfers}
},null,2));
