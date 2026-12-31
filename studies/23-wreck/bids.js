// The salvage value is common to all bidders. Estimates have independent, symmetric errors.
const ids=[0,1,2,3],rivals=[1,2,3],rounds=8,low=12,high=32,ceiling=40;
const names=['潮生','小满','北辰','南星'];
const methods=['密封一价','密封二价','公开竞价'];
const titles=['珊瑚湾','鲸落礁','银沙岬','月牙屿','海松滩','白螺沟','蓝钟峡','灯塔湾'];
const range=n=>Array.from({length:n},(_,i)=>i);
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const valid=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
function config(seed=94,spread=6){
 if(!valid(seed,1,9999)||![0,2,4,6,8].includes(spread))throw Error('海图或误差有误');
 return {seed,spread};
}
function fleet(c){
 config(c.seed,c.spread);
 let x=Math.imul(c.seed,2654435761)>>>0;
 function draw(n){
   x^=x<<13;x^=x>>>17;x^=x<<5;
   return Math.floor((x>>>0)*n/4294967296);
 }
 return range(rounds).map(k=>{
   const value=low+draw(high-low+1),first=(k+c.seed-1)%4;
   const signals=ids.map(()=>value+draw(2*c.spread+1)-c.spread);
   return {k,value,first,signals};
 });
}
const priority=(i,first)=>(i+4-first)%4;
function priceFor(mode,top,second){
 return mode===0?top:mode===1?second:Math.min(top,second+1);
}
function settle(lot,mode,bid){
 if(!valid(mode,0,2)||!valid(bid,0,ceiling))throw Error('竞价记录错误');
 const {k,value,signals,first}=lot;
 const bids=[bid,...signals.slice(1)];
 const order=ids.slice().sort((i,j)=>bids[j]-bids[i]||priority(i,first)-priority(j,first));
 const [winner,next]=order,top=bids[winner],second=bids[next];
 const price=priceFor(mode,top,second),profit=value-price;
 return {k,mode,value,signals,first,bids,winner,top,second,price,profit,mine:winner===0?profit:0};
}
function replay(c,plan){
 if(!Array.isArray(plan)||plan.length>rounds)throw Error('场次有误');
 const lots=fleet(c);
 return plan.map((r,k)=>settle(lots[k],r.mode,r.bid));
}
// At the current clock price the public sees only earlier exits, never active ceilings.
function evidence(lot,clock=0){
 if(!valid(clock,0,ceiling))throw Error('当前价格有误');
 const exits=lot.signals.map((s,i)=>i&&s<clock?s:null);
 return {clock,first:lot.first,signal:lot.signals[0],exits};
}
function advance(lot,clock,bid,single=false){
 if(!valid(clock,0,ceiling)||!valid(bid,clock+1,ceiling))throw Error('上限必须高于当前价');
 const stop=Math.min(bid,...rivals.filter(i=>lot.signals[i]>=clock).map(i=>lot.signals[i]+1));
 const info=evidence(lot,single?clock+1:stop);
 return {info,won:rivals.every(i=>info.exits[i]!==null)};
}
function totals(path){
 const wins=path.filter(d=>d.winner===0);
 return {wins:wins.length,losses:wins.filter(d=>d.profit<0).length,
   mine:sum(wins.map(d=>d.profit)),income:sum(path.map(d=>d.price)),
   profit:sum(path.map(d=>d.profit)),underwater:path.filter(d=>d.profit<0).length};
}
// Count all consistent worlds without iterating the entire three-dimensional signal cube.
// For a given rival maximum m, split by whether the player would win an m-way price tie.
function worlds(spread,info){
 const {signal,first,clock,exits}=info,groups=[];
 let total=0,worth=0;
 for(let v=Math.max(low,signal-spread);v<=Math.min(high,signal+spread);v++){
   const a=v-spread,b=v+spread;
   const bounds=rivals.map(i=>exits[i]===null?[Math.max(clock,a),b]:[Math.max(a,exits[i]),Math.min(b,exits[i])]);
   if(bounds.some(([l,h])=>l>h))continue;
   const upTo=(m,tie=false)=>bounds.reduce((acc,[l,h],j)=>{
     const excluded=tie&&priority(j+1,first)<priority(0,first);
     return acc*Math.max(0,Math.min(h,m-Number(excluded))-l+1);
   },1);
   let prev=0;
   for(let m=a;m<=b;m++){
     const all=upTo(m),tie=upTo(m,true);
     if(tie>prev)groups.push({v,m,need:m,n:tie-prev});
     if(all>tie)groups.push({v,m,need:m+1,n:all-tie});
     prev=all;
   }
   total+=prev;worth+=prev*v;
 }
 if(!total)throw Error('不存在与证据一致的船况');
 return {groups,total,worth};
}
function stats(sample,mode,bid){
 let won=0,value=0,cost=0,loss=0;
 for(const {v,m,need,n} of sample.groups)if(bid>=need){
   const price=priceFor(mode,bid,m);
   won+=n;value+=n*v;cost+=n*price;
   if(v<price)loss+=n;
 }
 return {bid,won,value,cost,loss,gain:value-cost};
}
function best(sample,mode,clock=0){
 let winner=stats(sample,mode,clock);
 for(let bid=clock+1;bid<=ceiling;bid++){
   const a=stats(sample,mode,bid);
   if(a.gain>winner.gain)winner=a;
 }
 return winner;
}
function automatic(c,mode,strategy=0,n=rounds){
 return fleet(c).slice(0,n).map(lot=>{
   const base=lot.signals[0];
   const bid=strategy===2?best(worlds(c.spread,evidence(lot)),mode).bid:Math.max(0,base-3*strategy);
   return settle(lot,mode,bid);
 });
}

// Distribution of price minus value when everyone bids their private estimate.
// At an error threshold reached by j out of n possible errors, all four may be
// below it. Second price also allows one higher bid. For a one-coin ascending
// clock that exception requires the other three to be strictly below it.
function distribution(spread){
 const n=2*spread+1,total=n**4;
 return range(3).map(mode=>{
   let previous=0,profit=0,loss=0;
   const counts=range(n).map(i=>{
     const j=i+1,extra=mode===0?0:4*(n-j)*(mode===1?j:i)**3;
     const cumulative=j**4+extra,count=cumulative-previous;
     previous=cumulative;
     profit+=(spread-i)*count;
     if(i>spread)loss+=count;
     return count;
   });
   return {total,counts,profit,loss};
 });
}
