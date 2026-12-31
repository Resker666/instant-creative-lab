// Cross-check grouped inference with explicit tuples and the public price with a clock.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {config,fleet,settle,replay,advance,evidence,worlds,stats,best,automatic,totals,methods,distribution}=
 new Function(fs.readFileSync(__dirname+'/bids.js','utf8')+
 ';return {config,fleet,settle,replay,advance,evidence,worlds,stats,best,automatic,totals,methods,distribution}')();
const array=n=>Array.from({length:n},(_,i)=>i),modes=array(3);
const decimals=x=>Number(x.toFixed(6));
const sum=xs=>xs.reduce((a,b)=>a+b,0);

function clockAuction(lot,bid){
 const bids=[bid,...lot.signals.slice(1)];
 let active=array(4).map(i=>(i+lot.first)%4),price=0;
 while(active.length>1){
   const willing=active.filter(i=>bids[i]>price);
   if(!willing.length)break;
   active=willing;price++;
 }
 return {winner:active[0],price};
}
function checkLot(lot){
 const {value,signals}=lot;
 for(const b of array(41)){
   const {winner,price}=clockAuction(lot,b);
   const offers=[b,...signals.slice(1)];
   const second=Math.max(...offers.filter((x,i)=>i!==winner));
   for(const m of modes){
     const d=settle(lot,m,b);
     assert.equal(d.winner,winner);
     assert.equal(d.price,[offers[winner],second,price][m]);
     assert.equal(d.profit,value-d.price);
     assert.equal(d.mine,winner===0?d.profit:0);
   }
   let clock=0;
   while(clock<b){
     const jump=advance(lot,clock,b);
     do{
       const step=advance(lot,clock++,b,true);
       assert.equal(step.info.clock,clock);
       assert.deepEqual(step.info.exits,signals.map((x,i)=>i>0&&x<clock?x:null));
       if(step.won||step.info.exits.includes(clock-1)||clock===b){
         assert.deepEqual(jump,step);break;
       }
     }while(clock<b);
     if(jump.won){assert.equal(winner,0);assert.equal(clock,price);break}
   }
 }
}

// Literal enumeration. For every possible set of rival signals, accept only the
// tuples that would produce exactly the observed public record and private clue.
function brute(info,e){
 const {signal,first,clock,exits}=info,tuples=[];
 const rank=array(4).map(i=>(i-first+4)%4);
 for(let v=12;v<=32;v++){
   if(Math.abs(v-signal)>e)continue;
   const seen=(i,x)=>exits[i]===(x<clock?x:null);
   for(let a=v-e;a<=v+e;a++)if(seen(1,a))
   for(let b=v-e;b<=v+e;b++)if(seen(2,b))
   for(let c=v-e;c<=v+e;c++)if(seen(3,c)){
     const need=Math.max(...[a,b,c].map((x,i)=>x+Number(rank[i+1]<rank[0])));
     tuples.push({v,need,m:Math.max(a,b,c)});
   }
 }
 const sample=worlds(e,info);
 assert.equal(sample.total,tuples.length);
 assert.equal(sample.worth,sum(tuples.map(x=>x.v)));
 for(const mode of modes){
   let leader;
   for(let bid=clock;bid<=40;bid++){
     let won=0,value=0,cost=0,loss=0;
     for(const t of tuples)if(bid>=t.need){
       const price=mode===0?bid:mode===1?t.m:(bid===t.m?t.m:t.m+1);
       won++;value+=t.v;cost+=price;loss+=Number(price>t.v);
     }
     const a={bid,won,value,cost,loss,gain:value-cost};
     assert.deepEqual(stats(sample,mode,bid),a);
     if(!leader||leader.gain<a.gain)leader=a;
   }
   assert.deepEqual(best(sample,mode,clock),leader);
 }
 return sample;
}
const probes=[[94,6,0],[94,6,17],[94,6,18],[13,6,0],[13,6,25],[94,0,22],
 [2,2,0],[3,4,0],[4,8,0],[5,8,0]];
const conditional=probes.map(([seed,spread,clock])=>{
 const lot=fleet(config(seed,spread))[0],info=evidence(lot,clock);
 const sample=brute(info,spread);
 return {seed,spread,info,total:sample.total,mean:decimals(sample.worth/sample.total),
   bestBids:modes.map(m=>best(sample,m,clock).bid)};
});
const demo=config(),lot=fleet(demo)[0],sample=worlds(6,evidence(lot));
const initial=stats(sample,0,28);
assert.deepEqual([lot.value,...lot.signals],[22,28,17,16,21]);
assert.deepEqual([sample.total,initial.won,initial.loss],[24167,6083,5643]);
assert.deepEqual(conditional.slice(1,3).map(r=>r.mean),[22,22]);
const tie=fleet(config(13))[0];
assert.deepEqual(tie.signals,[27,27,27,24]);
for(const mode of modes){
 assert.equal(settle(tie,mode,27).winner,0);
 assert.equal(settle(tie,mode,27).price,27);
}
assert.throws(()=>config(0));assert.throws(()=>config(1,3));
assert.throws(()=>advance(lot,5,5));assert.throws(()=>replay(demo,[{mode:2,bid:41}]));
assert.throws(()=>replay(demo,Array(9).fill({mode:0,bid:0})));
assert.throws(()=>settle(lot,1,1.5));

// For all four unadjusted estimates, subtract the common value. Only the four
// errors matter for the winner's error and for buyer profit under each rule.
function exact(spread){
 const all=array(2*spread+1).map(x=>x-spread);
 let n=0,error=0,top=0;
 const hist=modes.map(()=>all.map(()=>0));
 const rows=modes.map(()=>({loss:0,profit:0}));
 for(const a of all)for(const b of all)for(const c of all)for(const d of all){
   const errors=[a,b,c,d].sort((x,y)=>y-x);
   n++;error+=a;top+=errors[0];
   [errors[0],errors[1],Math.min(errors[0],errors[1]+1)].forEach((extra,i)=>{
     hist[i][extra+spread]++;rows[i].profit-=extra;
     rows[i].loss+=Number(extra>0);
   });
 }
 assert.equal(error,0);
 distribution(spread).forEach(({total,counts,profit,loss},i)=>{
   assert.equal(total,n);
   assert.deepEqual(counts,hist[i]);
   assert.deepEqual({loss,profit},rows[i]);
 });
 return {spread,n,bidderBias:error/n,winnerBias:decimals(top/n),
   results:rows.map(r=>({...r,lossRate:decimals(r.loss/n),averageProfit:decimals(r.profit/n)}))};
}
const maps=array(128).map(i=>config(2301+i));
for(const c of maps){
 const lots=fleet(c);
 assert.deepEqual(lots,fleet(c));
 assert.deepEqual(lots.map(l=>l.value),fleet(config(c.seed,0)).map(l=>l.value));
 lots.forEach(checkLot);
}
const strategies=['照估价出','估价减三','按期望出'];
const study=strategies.map((strategy,j)=>({strategy,results:modes.map(m=>{
 const path=maps.flatMap(c=>{
   const path=automatic(c,m,j);
   assert.deepEqual(path,replay(c,path.map(r=>({mode:m,bid:r.bids[0]}))));
   return path;
 });
 const s=totals(path);
 assert.equal(s.income+s.profit,sum(path.map(r=>r.value)));
 return s;
})}));
console.log(JSON.stringify({
 methods,demo:{lot,initial,meanIfWon:decimals(initial.value/initial.won),
   winRate:decimals(initial.won/sample.total),loseIfWon:decimals(initial.loss/initial.won),
   expectedProfit:decimals(initial.gain/sample.total),
   prices:modes.map(m=>settle(lot,m,28).price),totals:modes.map(m=>totals(automatic(demo,m)))},
 conditional,exact:[0,2,4,6,8].map(exact),
 audit:{first:2301,last:2428,lots:maps.length*8,spread:6,settlements:maps.length*8*41*3,study}
},null,2));
