// Nightly signal law and fixed random draws from study 39.
// One labelled night is independent of every other night. Only the
// number of western towers and the initial call enter the purchase decision.
const ar=n=>Array.from({length:n},(_,i)=>i),days=ar(12),counts=ar(11),sides=[0,1];
const sum=a=>a.reduce((s,v)=>s+v,0),valid=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const names=['西湾','东湾'],letters='ABCDEFGHIJ',rules=['直接搜','多救船','拼均分','冲达标'];
const bin=[1,10,45,120,210,252,210,120,45,10,1];
const lampLaw=counts.map(j=>{
 const term=x=>bin[j]*x**j*(1-x)**(10-j);
 return .6*term(.8)+.2*term(.95)+.2*term(.05);
});
const EPS=1e-10,side=p=>+(p<.5-1e-12);
function signals(q,k,ear){
 const west=lampLaw[k]*(ear?.35:.65)/2,east=lampLaw[10-k]*(ear?.65:.35)/2;
 const p=west/(west+east),x=q.echo/100,r=q.quality/100;
 // Conditional on the first call, the echo has that direction even
 // if the actual boat is on the other side.
 const branches=sides.map(call=>{
   const copy=ear===call?x:0;
   const a=p*(copy+(1-x)*(call?1-r:r)),b=(1-p)*(copy+(1-x)*(call?r:1-r));
   const chance=a+b;
   const replayChance=chance?copy/chance:null;
   return {chance,replayChance,p:chance?a/chance:null,side:chance?side(a/chance):null,win:Math.max(a,b)};
 });
 const now=100*Math.max(p,1-p),listen=100*sum(branches.map(b=>b.win));
 const gain=listen-now<EPS?0:listen-now;
 return {k,ear,weight:west+east,p,side:side(p),branches,now,listen,gain,net:gain-q.cost};
}
const zero=()=>({score:0,found:0,uses:0});
// Boat, first call, ten towers, two hidden percentiles. Fixed percentiles
// let different policies and price settings face identical opportunities.
function randomBook(rnd=Math.random){
 const ticket=()=>Math.floor(100*rnd());
 return days.map(()=>{
   const y=+(rnd()<.5),ear=y^+(rnd()>=.65),fog=rnd()<.4,glint=+(rnd()<.5);
   const v=ar(10).map(()=>(fog?glint:y)^+(rnd()>=(fog?.95:.8)));
   return [y,ear,...v,ticket(),ticket()];
 });
}
const proper=b=>Array.isArray(b)&&b.length===12&&b.every(d=>Array.isArray(d)&&d.length===14&&d.every((x,i)=>valid(x,0,i<12?1:99)));
const validOrders=xs=>Array.isArray(xs)&&xs.length<=12&&xs.every(x=>Array.isArray(x)&&x.length===2&&x.every(v=>valid(v,0,1)));
const result=(q,d)=>d[12]<q.echo?d[1]:d[0]^+(d[13]>=q.quality);
function seeded(seed){
 let x=seed;
 const b=randomBook(()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296));
 return b;
}

// Freeze the study-39 prices, ticket budget and weather. Only the goal
// changes. State just before observing the next reports is (t,h,b).
const q=Object.freeze({tickets:3,cost:5,quality:85,echo:30});
const signalsList=counts.flatMap(k=>sides.map(ear=>signals(q,k,ear)));
const points=(h,b)=>100*h-(3-b)*5;
const terminals=ar(13).flatMap(h=>ar(4).map(b=>points(h,b))).filter(x=>x>=0);
const cutoff=line=>terminals.find(s=>s>=line);
const mean=(a,b,p)=>a+(b-a)*p;
const pair=(a,b,p)=>({pass:mean(a.pass,b.pass,p),score:mean(a.score,b.score,p),found:mean(a.found,b.found,p)});
const empty=()=>({pass:0,score:0,found:0});
const code=(h,b)=>4*h+b;
const cache=new Map();
function better(i,skip,buy){
 if(!buy||i===0)return false;
 if(i===3&&Math.abs(buy.pass-skip.pass)>1e-13)return buy.pass>skip.pass;
 if(i===1&&Math.abs(buy.found-skip.found)>1e-12)return buy.found>skip.found;
 return buy.score>skip.score+EPS;
}
// All values include terminal score and probability of meeting the line.
// The next state depends on a hit and on the ticket debit, never on which
// bay was searched. Use the more likely bay under each possible report.
function evaluate(i,line){
 const levels=[ar(52).map(k=>{
   const found=Math.floor(k/4),score=points(found,k%4);
   return {score,found,pass:+(score>=line)};
 })];
 for(let t=1;t<=12;t++){
   const prev=levels[t-1];
   levels[t]=ar((13-t)*4).map(k=>{
     const state=empty();
     let mask=0;
     for(let j=0;j<signalsList.length;j++){
       const r=signalsList[j],skip=pair(prev[k],prev[k+4],r.now/100);
       const buy=k%4&&i?pair(prev[k-1],prev[k+3],r.listen/100):null;
       const take=better(i,skip,buy),u=take?buy:skip;
       if(take)mask|=1<<j;
       state.pass+=u.pass*r.weight;state.score+=u.score*r.weight;state.found+=u.found*r.weight;
     }
     return {...state,mask};
   });
 }
 return levels;
}
function plan(line){
 if(!valid(line,0,1200))throw Error('分数线须为 0 至 1200 的整数');
 const key=cutoff(line);
 if(!cache.has(key))cache.set(key,rules.map((_,i)=>evaluate(i,key)));
 const levels=cache.get(key);
 return {line,levels,summary:levels.map(v=>v[12][3])};
}
const use=(m,i,t,h,b,k)=>!!(m.levels[i][t][code(h,b)].mask&(1<<k));
function advice(m,i,t,h,b,k){
 const a=signalsList[k],prev=m.levels[i][t-1],idx=code(h,b);
 const skip=pair(prev[idx],prev[idx+4],a.now/100);
 const buy=b?pair(prev[idx-1],prev[idx+3],a.listen/100):null;
 return {skip,buy,take:use(m,i,t,h,b,k)};
}
// Exact mass of joint final (rescues, unspent tickets) for one policy.
// Can also start at the player's current desk and force the first action.
function finish(m,i,t=12,h=0,b=3,first=null,force=false){
 const mass=new Float64Array(52);
 mass[code(h,b)]=1;
 let live=mass;
 while(t){
   const next=new Float64Array(52);
   live.forEach((w,k)=>{
     if(!w)return;
     const mask=m.levels[i][t][k].mask;
     for(let j=0;j<signalsList.length;j++){
       if(first!==null&&j!==first)continue;
       const a=signalsList[j],listen=first===null?!!(mask&(1<<j)):force;
       const chance=(listen?a.listen:a.now)/100,p=w*(first===null?a.weight:1),at=k-(+listen);
       next[at]+=p*(1-chance);next[at+4]+=p*chance;
     }
   });
   live=next;t--;first=null;
 }
 return Array.from(live,(p,k)=>({p,score:points(Math.floor(k/4),k%4),found:Math.floor(k/4),uses:3-k%4})).filter(a=>a.p>0);
}
// Couple goal-first and mean-first runs on the very same underlying
// reports and boats. An unbought signal is never used for that decision.
function joint(m){
 let live=new Map([[3*52+3,1]]);
 for(let t=12;t>=1;t--){
   const next=new Map();
   for(const [key,w] of live){
     const x=Math.floor(key/52),y=key%52,mask=m.levels[3][t][x].mask,other=m.levels[2][t][y].mask;
     for(let k=0;k<signalsList.length;k++){
       const r=signalsList[k],a=+(!!(mask&(1<<k))),b=+(!!(other&(1<<k)));
       for(const branch of r.branches)for(const boat of sides){
         const sx=(a?branch.side:r.side)===boat,sy=(b?branch.side:r.side)===boat;
         const pos=(x-a+4*sx)*52+y-b+4*sy;
         const p=w*r.weight*branch.chance*(boat?1-branch.p:branch.p);
         next.set(pos,(next.get(pos)||0)+p);
       }
     }
   }
   live=next;
 }
 const win=k=>+(points(Math.floor(k/4),k%4)>=m.line);
 const mass=[0,0,0,0];
 for(const [k,p] of live)mass[2*win(Math.floor(k/52))+win(k%52)]+=p;
 return {neither:mass[0],onlyMean:mass[1],onlyGoal:mass[2],both:mass[3]};
}

// Recompute the player's path without changing paid calls or chosen bays.
// The scoreboard policies each start from their own history and balance.
function view(m,d,t,h,b,bought){
 const v=d.slice(2,12),k=2*(10-sum(v))+d[1],a=signalsList[k];
 const call=bought?result(q,d):null,seen=bought?a.branches[call]:a;
 const opts=rules.map((_,i)=>advice(m,i,t,h,b,k));
 return {t,h,b,k,a,v,bought,call,p:seen.p,side:seen.side,opts};
}
function play(m,book,orders,pending=false){
 if(!proper(book)||!validOrders(orders)||typeof pending!=='boolean'||pending&&orders.length===12)throw Error('搜救记录有误');
 const log=[],runs=rules.map(()=>({score:0,uses:0,found:0})),own={score:0,uses:0,found:0};
 let next=null;
 for(const j of days){
   const d=book[j],t=12-j,b=3-own.uses,open=j===orders.length;
   const [buy,chosen]=open?[+pending,null]:orders[j];
   if(buy>b)throw Error('没有复听券');
   const r=view(m,d,t,own.found,b,!!buy);
   own.uses+=buy;own.score-=buy*q.cost;
   if(open){next=r;break}
   const y=d[0],actual=result(q,d);
   own.found+=+(chosen===y);own.score+=100*(chosen===y);
   const rows=runs.map((s,i)=>{
     const listen=use(m,i,t,s.found,3-s.uses,r.k);
     const go=listen?r.a.branches[actual].side:r.a.side;
     s.found+=+(go===y);s.uses+=+listen;s.score=points(s.found,3-s.uses);
     return {...s,go,listen};
   });
   log.push({...r,chosen,y,actual,copied:d[12]<q.echo,rows,own:{...own}});
 }
 return {log,next,own,runs};
}
function auto(m,book,i=3,until=12,orders=[],pending=false){
 const xs=orders.slice();
 while(xs.length<until){
   const r=play(m,book,xs,pending).next;
   const buy=pending||r.opts[i].take;
   const go=buy?r.a.branches[result(q,book[xs.length])].side:r.a.side;
   xs.push([+buy,go]);pending=false;
 }
 return xs;
}

function finale(west){
 const b=seeded(4018);
 // Locked history: 9 hits, 0 tickets spent. Two hand-built final reports.
 b[11]=[1,1,...ar(10).map(j=>+(j>=west)),62,35];
 return b;
}
const example=finale(10),reverse=finale(9),marathon=seeded(4205);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const titleOf=b=>same(b,example)?'千分局':same(b,reverse)?'逆流局':same(b,marathon)?'两券局':'盲测局';
const goals=[
 ['一分之差','千分局。调整分数线，找出冲达标仍建议复听的最高整数分数线。'],
 ['亏分也要听','逆流局，目标 995 分。复听一次，跟随新建议出航并达标。'],
 ['留下一张','两券局，目标 1090 分。十二夜恰好花两张券，找回十一艘。']
];
function solved(task,m,b,g){
 if(task===0)return same(b,example)&&g.next?.t===1&&!g.next.bought&&m.line===points(g.next.h+1,g.next.b-1);
 if(g.log.length!==12)return false;
 if(task===1){
   const r=g.log.at(-1);
   return same(b,reverse)&&m.line===995&&r.bought&&r.side===r.chosen&&g.own.score>=995;
 }
 return task===2&&same(b,marathon)&&m.line===1090&&g.own.found===11&&g.own.uses===2;
}
