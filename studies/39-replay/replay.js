// One labelled night is independent of every other night. Only the
// number of western towers and the initial call enter the purchase decision.
const ar=n=>Array.from({length:n},(_,i)=>i),days=ar(12),counts=ar(11),sides=[0,1];
const sum=a=>a.reduce((s,v)=>s+v,0),valid=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const names=['西湾','东湾'],letters='ABCDEFGHIJ',rules=['直接搜','有券就听','只算今夜','统筹全程'];
const limits={tickets:[0,12,1],cost:[0,35,1],quality:[50,100,5],echo:[0,100,10]};
const defaults={tickets:3,cost:5,quality:85,echo:30};
const allowed=q=>q&&Object.entries(limits).every(([k,[a,b,u]])=>valid(q[k],a,b)&&q[k]%u===0);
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
function plan(q){
 if(!allowed(q))throw Error('参数超出范围');
 const table=counts.flatMap(k=>sides.map(ear=>signals(q,k,ear)));
 const base=sum(table.map(a=>a.weight*a.now));
 const value=ar(13).map(()=>ar(13).fill(0));
 // value[t][b] stores the optimal expected surplus over direct searches.
 // At equality, keep the ticket.
 for(let t=1;t<=12;t++)for(let b=1;b<=12;b++){
   const keep=value[t-1][b],spend=value[t-1][b-1];
   value[t][b]=sum(table.map(a=>a.weight*Math.max(keep,spend+a.net)));
 }
 return {q,table,value,base};
}
const price=(m,t,b)=>b?Math.max(0,m.value[t-1][b]-m.value[t-1][b-1]):null;
const use=(i,a,shadow)=>shadow!==null&&(i===1||i===2&&a.net>EPS||i===3&&a.net>shadow+EPS);
function average(m,i){
 let prev=ar(13).map(zero);
 for(let t=1;t<=12;t++)prev=ar(13).map(b=>{
   const shadow=price(m,t,b),r=zero();
   for(const a of m.table){
     const buy=+use(i,a,shadow),rest=prev[b-buy];
     r.found+=a.weight*(rest.found+(buy?a.listen:a.now)/100);
     r.uses+=a.weight*(rest.uses+buy);
   }
   r.score=100*r.found-m.q.cost*r.uses;
   return r;
 });
 return prev;
}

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
function view(m,d,t,b,bought=false){
 const v=d.slice(2,12),k=10-sum(v),a=m.table[2*k+d[1]],shadow=price(m,t,b);
 const call=bought?result(m.q,d):null;
 const forecast=bought?a.branches[call]:a;
 return {t,b,v,a,shadow,gap:b? a.net-shadow:null,bought,call,p:forecast.p,side:forecast.side};
}
function play(m,book,orders,pending=false){
 if(!proper(book)||!validOrders(orders)||typeof pending!=='boolean'||pending&&orders.length===12)throw Error('搜救记录有误');
 const {q}=m,log=[],runs=rules.map(zero),own=zero();
 let next=null;
 for(const j of days){
   const d=book[j],t=12-j,b=q.tickets-own.uses,open=j===orders.length;
   const [buy,chosen]=open?[+pending,null]:orders[j];
   if(buy>b)throw Error('没有复听券');
   const r=view(m,d,t,b,!!buy);
   own.uses+=buy;own.score-=buy*q.cost;
   if(open){next=r;break}
   // Only after the player searches do we settle all alternative policies.
   const y=d[0],actual=result(q,d);
   own.found+=+(chosen===y);own.score+=100*(chosen===y);
   const rows=runs.map((s,i)=>{
     const count=q.tickets-s.uses,shadow=price(m,t,count);
     const listen=use(i,r.a,shadow),go=listen?r.a.branches[actual].side:r.a.side;
     s.found+=+(go===y);s.uses+=+listen;s.score=100*s.found-s.uses*q.cost;
     return {...s,go,listen,shadow};
   });
   log.push({...r,chosen,y,actual,copied:d[12]<q.echo,rows,own:{...own}});
 }
 return {log,next,own,runs};
}
// A manual purchase is binding for this night, even if the selected
// policy would have saved. All later decisions use the player's balance.
function follow(m,book,orders,pending,i){
 const r=play(m,book,orders,pending).next;
 if(!r)return null;
 const buy=pending||use(i,r.a,r.shadow);
 const go=buy?view(m,book[orders.length],r.t,r.b,true).side:r.side;
 return [+buy,go];
}
function auto(m,book,i=3,until=12,orders=[],pending=false){
 const xs=orders.slice();
 while(xs.length<until){xs.push(follow(m,book,xs,pending,i));pending=false}
 return xs;
}
function seeded(seed){
 let x=seed;
 const b=randomBook(()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296));
 return b;
}
function story(){
 const b=seeded(3961);
 // Identical visible first and last nights, opposite hidden answers.
 b[0]=[1,1,...ar(10).fill(1),71,88];
 b[1]=[0,1,...ar(10).fill(0),70,28];
 b[11]=[0,1,...ar(10).fill(1),51,36];
 return b;
}
const example=story(),reverse=seeded(4041);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const titleOf=b=>same(b,example)?'首尾局':same(b,reverse)?'逆风局':'盲测局';
// Pair policies on identical reports, boats and potential second calls.
// State is both ticket balances plus the signed difference in rescues.
function duel(m,i,j){
 const size=13*13*25,code=(a,b,d)=>(a*13+b)*25+d+12;
 const q=m.q;
 let live=new Float64Array(size);
 live[code(q.tickets,q.tickets,0)]=1;
 for(let t=12;t>=1;t--){
   const next=new Float64Array(size);
   for(let a=0;a<=q.tickets;a++)for(let b=0;b<=q.tickets;b++){
     const start=code(a,b,-12);
     if(!live.subarray(start,start+25).some(Boolean))continue;
     const pa=price(m,t,a),pb=price(m,t,b);
     const jump=new Map();
     for(const r of m.table){
       const x=use(i,r,pa),y=use(j,r,pb);
       for(const s of r.branches){
         if(!s.chance)continue;
         const diff=(x?s.side:r.side)-(y?s.side:r.side);
         for(const east of sides){
           const delta=code(a-x,b-y,east?diff:-diff)-code(a,b,0);
           const p=r.weight*s.chance*(east?1-s.p:s.p);
           jump.set(delta,(jump.get(delta)||0)+p);
         }
       }
     }
     for(const [delta,prob] of jump)for(let k=start;k<start+25;k++)if(live[k])next[k+delta]+=live[k]*prob;
   }
   live=next;
 }
 const outcomes=new Map();
 for(let a=0;a<=q.tickets;a++)for(let b=0;b<=q.tickets;b++)for(let d=-12;d<=12;d++){
   const mass=live[code(a,b,d)],gap=100*d+q.cost*(a-b);
   if(mass)outcomes.set(gap,(outcomes.get(gap)||0)+mass);
 }
 const dist=[...outcomes].sort((a,b)=>a[0]-b[0]);
 const share=test=>sum(dist.filter(([x])=>test(x)).map(([,p])=>p));
 return {dist,win:share(x=>x>0),tie:share(x=>x===0),loss:share(x=>x<0),mean:sum(dist.map(([x,p])=>x*p))};
}
const goals=[
 ['第一张券','首尾局。电费、回声和新声准确率保持默认，开局最少有几张券，统筹才建议第一夜就听？'],
 ['三次掉头','首尾局。用三张券找回十二艘，每次按听前或听后的较优方向出航。'],
 ['逆风翻盘','逆风局。前七夜已跟随统筹。后五夜自己选，至少找回十一艘，总分超过统筹。']
];
function minimumTickets(){
 const m=plan(defaults);
 const a=view(m,example[0],12,0).a;
 return ar(13).find(b=>use(3,a,price(m,12,b)));
}
const solved=(task,q,book,g)=>task===0?same(book,example)&&q.tickets===minimumTickets()&&g.log.length===0:
 task===1?same(book,example)&&g.own.found===12&&g.own.uses===3&&g.log.every(r=>r.chosen===r.side):
 task===2&&same(book,reverse)&&g.log.length===12&&g.own.found>=11&&g.own.score>g.runs[3].score;
