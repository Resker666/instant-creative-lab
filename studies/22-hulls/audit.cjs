// node audit.cjs > checks.json
const assert=require('node:assert/strict'),eq=assert.deepStrictEqual;
const src=require('node:fs').readFileSync(__dirname+'/auction.js','utf8');
const {config,fleet,policies,offer,settle,auto,replay,reprice,totals}=
 new Function(src+';return {config,fleet,policies,offer,settle,auto,replay,reprice,totals}')();
const seq=n=>Array.from({length:n},(_,i)=>i);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const avg=xs=>+(sum(xs)/xs.length).toFixed(4);
let checked=0,hidden=0;
function verify(c,path,adjust=-1,price=0){
 const f=fleet(c.seed),records=seq(4).map(i=>f.past.map(r=>r[i]));
 const result={sold:0,good:0,bad:0,available:0,missed:0,buyer:0,seller:0,fees:0,back:0,surplus:0};
 let last=[0,1,1,2];
 eq(path.length,6);
 for(let k=0;k<6;k++){
   const d=path[k],m=d.mode,sales=[];
   eq(d.day,k+1);
   for(let i=0;i<4;i++){
     checked++;
     const q=f.stock[k][i],v=4+q*6,limit=[2,8,13][q];
     const inspected=Math.floor(d.checked/2**i)%2;
     const sample=inspected?[q]:m===1?records[i].slice(-3):m===4?[0,1,1,2]:m===5&&k?f.stock[k-1]:last;
     const projected=sum(sample.map(g=>4+6*g+(m===2?Math.min(c.cap,12-g*6):0)));
     const bid=Math.trunc(projected/sample.length)-1;
     eq(d.suggested[i],bid);
     const p=k===adjust?price:bid;
     eq(d.bids[i],p);
     const guaranteed=m===2?Math.min(c.cap,16-v):0;
     const sold=p-guaranteed>=limit;
     const fee=inspected*c.fee,escrow=Number(sold&&m===2),back=sold?guaranteed:0;
     const seller=sold?p-limit-guaranteed:0;
     const buyer=(sold?v-p+back:0)-fee-escrow;
     eq(d.trades[i],{i,q,price:p,keep:limit,promised:guaranteed,sold,fee,escrow,back,buyer,seller});
     assert(seller>=0);
     eq(buyer+seller+fee+escrow,sold?v-limit:0);
     if(q===2)result.available++;
     if(sold){
       records[i].push(q);sales.push(q);result.sold++;
       if(q===2)result.good++;
       if(q===0)result.bad++;
       result.surplus+=v-limit;
     }else if(q===2)result.missed++;
     result.surplus-=fee+escrow;
     result.buyer+=buyer;result.seller+=seller;result.fees+=fee+escrow;result.back+=back;
   }
   if(sales.length)last=sales;
 }
 eq(result,totals(path));
 return result;
}
function study(seed){
 const c=config(seed),f=fleet(seed),paths=policies.map((_,i)=>auto(c,i));
 const results=paths.map(h=>verify(c,h));
 eq(results[3].sold,24);eq(results[3].buyer,0);
 const warranties=[4,8,12].map(cap=>{
   const alternative=config(seed,1,cap);
   return verify(alternative,auto(alternative,2));
 });
 eq(warranties[2].sold,24);
 const inspections=[1,2,3].map(fee=>{
   const alternative=config(seed,fee,8);
   const a=verify(alternative,auto(alternative,3));
   eq(a.buyer,(1-fee)*24);return a;
 });
 for(let k=0;k<6;k++){
   // Mutate every uninspected hull and every future lot. Nothing shown to buyers may change.
   const past=paths[0].slice(0,k);
   for(const m of [0,1,2])for(let mask=0;mask<16;mask++){
     const alt={past:f.past,stock:f.stock.map((row,j)=>row.map((q,i)=>
       j<k||j===k&&(mask&(1<<i))?q:(q+1)%3))};
     const known=offer(c,f,past,m,mask);
     eq(known,offer(c,alt,past,m,mask));
     known.material.forEach((x,i)=>eq(x.q,mask&(1<<i)?f.stock[k][i]:null));
     hidden++;
   }
   for(let p=0;p<=16;p++){
     const path=reprice(c,k,p);
     verify(c,path,k,p);
     eq(path.slice(0,k),past);
     if(p===paths[0][k].bids[0])eq(path,paths[0]);
   }
 }
 const mixed=[];
 for(let k=0;k<6;k++){
   const o=offer(c,f,mixed,k%3,(k+seed)%16);
   mixed.push(settle(c,f,o));
 }
 verify(c,mixed);eq(replay(c,mixed),mixed);
 return {seed,results,warranties,inspections,bids:paths[0].map(d=>d.bids[0]),
   volumes:paths[0].map(d=>totals([d]).sold)};
}
for(const invalid of [[0],[10000],[1,0],[1,2,10]])assert.throws(()=>config(...invalid));
for(const bids of [[0],[1,2,3,17],[1,2,3,-1]])assert.throws(()=>replay(config(),[{mode:0,checked:0,bids}]));
assert.throws(()=>reprice(config(),6,2));
const examples=[study(13),study(38)];
eq(examples[0].bids,[9,7,3,3,3,3]);eq(examples[0].volumes,[3,2,0,2,2,2]);
eq(examples[0].results.map(a=>a.good),[0,6,10,10,0,1]);
eq(examples[0].warranties.map(a=>a.good),[0,10,10]);
const intervention=[12,13].map(bid=>{
 const path=reprice(config(),2,bid);
 return {bid,quotes:path.map(d=>d.bids[0]),...totals(path)};
});
eq(intervention.map(a=>a.good),[0,4]);
const rows=seq(128).map(i=>study(2201+i));
function aggregate(group){
 const keys=Object.keys(group[0]);
 return Object.fromEntries(keys.map(k=>[k,avg(group.map(a=>a[k]))]));
}
const summary=policies.map((name,j)=>{
 const group=rows.map(r=>r.results[j]);
 return {name,...aggregate(group),buyerLosses:group.filter(a=>a.buyer<0).length};
});
const warranty=[4,8,12].map((cap,i)=>({cap,...aggregate(rows.map(r=>r.warranties[i]))}));
const inspection=[1,2,3].map((fee,i)=>({fee,...aggregate(rows.map(r=>r.inspections[i]))}));
function paired(i,j,key){
 const diffs=rows.map(r=>r.results[i][key]-r.results[j][key]);
 return {less:diffs.filter(n=>n<0).length,equal:diffs.filter(n=>!n).length,
   more:diffs.filter(n=>n>0).length,difference:avg(diffs)};
}
const contrasts={fullVsPooled:paired(5,0,'good'),creditVsPooled:paired(1,0,'good'),
 warrantyVsPooled:paired(2,0,'good'),creditVsPooledBuyer:paired(1,0,'buyer'),
 warrantyVsPooledBuyer:paired(2,0,'buyer'),warrantyVsPooledSurplus:paired(2,0,'surplus')};
const tests={checked,hidden,priceChanges:(rows.length+2)*6*17};
const data=rows.map(({seed,bids,volumes,results})=>({seed,bids,volumes,
 good:results.map(a=>a.good),buyer:results.map(a=>a.buyer),surplus:results.map(a=>a.surplus)}));
console.log(JSON.stringify({sample:[2201,2328],summary,contrasts,warranty,inspection,examples,intervention,tests,data},null,2));
