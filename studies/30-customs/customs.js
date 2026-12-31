// Two medicine shipments must file. The other six captains can revise a claim.
const seq=n=>Array.from({length:n},(_,i)=>i);
const fleet=seq(8),ordinary=[1,2,3,5,6,7],drug=i=>i===0||i===4;
const names=['青禾','松塔','银鳞','晨邮','晚星','杉木','飞鱼','暮邮'];
const goods=['急药','木材','鲜鱼','邮件'];
const toll=14,deadline=22,sailing=18,all=63;
const bit=i=>drug(i)?0:1<<ordinary.indexOf(i);
const claim=(m,i)=>drug(i)||!!(m&bit(i));
const red=m=>fleet.filter(i=>claim(m,i));
const volume=m=>red(m).length;
const valid=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const policy=(slots=2,fine=12,hold=false,mixed=false)=>({slots,fine,hold,mixed});
const goodPolicy=p=>p&&valid(p.slots,0,8)&&valid(p.fine,0,48)&&
 typeof p.hold==='boolean'&&typeof p.mixed==='boolean';
const value=(p,i)=>p.mixed?[1,1,4,2][i%4]:1;
const count=(p,n)=>Math.min(p.slots,n);
const duration=(p,n)=>sailing+n+count(p,n);
// Compare the same other seven declarations in both cases. n includes this claim.
function choice(p,m,i){
 if(drug(i))throw Error('急药必须申报');
 const n=volume(m|bit(i)),sample=count(p,n),extra=duration(p,n)-duration(p,n-1);
 const top=(toll-value(p,i)*extra)*n-sample*(toll+p.fine);
 const isFalse=claim(m,i);
 const wants=top>0||(top===0&&p.hold&&isFalse);
 return {i,n,sample,extra,top,isFalse,wants};
}
// Integer potential with each marginal gain divided by its extra time.
function potential(p,m){
 const n=volume(m);
 let v=0;
 for(let j=3;j<=n;j++){
   const extra=duration(p,j)-duration(p,j-1);
   v+=(toll*j-count(p,j)*(toll+p.fine))*(1680/(extra*j));
 }
 for(const i of ordinary)if(claim(m,i))v-=1680*value(p,i);
 return v;
}
function step(p,m){
 let best=null;
 for(const i of ordinary){
   const c=choice(p,m,i);
   if(c.isFalse===c.wants)continue;
   if(!best||Math.abs(c.top)*best.n>Math.abs(best.top)*c.n)best=c;
 }
 return best;
}
function outcome(p,m){
 const n=volume(m),draw=count(p,n),minutes=duration(p,n),fakes=n-2;
 return {m,n,fakes,draw,minutes,late:Math.max(0,minutes-deadline),hits:draw*fakes/n,
   revenue:(6-fakes)*toll+draw*fakes*(toll+p.fine)/n};
}
function resolve(p,start){
 if(!goodPolicy(p)||!valid(start,0,all))throw Error('无效的申报单');
 const trace=[];
 let m=start;
 for(;;){
   const next=step(p,m),phi=potential(p,m);
   trace.push({m,phi,next});
   if(!next)break;
   m^=bit(next.i);
   const increase=potential(p,m)-phi;
   if(increase!==Math.abs(next.top)*1680/(next.extra*next.n)||(!increase&&!next.isFalse))
     throw Error('申报收益不符');
 }
 return {...outcome(p,m),start,trace};
}
function stability(p){
 const rows=seq(64).map(m=>resolve(p,m));
 const fixed=rows.filter(r=>r.m===r.start).map(r=>({
   m:r.m,fakes:r.fakes,basin:rows.filter(x=>x.m===r.m).length,
   strict:ordinary.every(i=>choice(p,r.m,i).top!==0)
 }));
 return {fixed,honest:rows.filter(r=>!r.m).length,clean:rows[0].fakes,crowd:rows[all].fakes};
}
function bounds(p){
 return seq(9).map(slots=>{
   let first=null,clear=null,strict=null;
   for(let fine=0;fine<=48;fine++){
     const q={...p,slots,fine};
     if(first===null&&!step(q,0))first=fine;
     if(clear===null&&!resolve(q,all).m)clear=fine;
     if(strict===null&&ordinary.every(i=>choice(q,all,i).top<0))strict=fine;
   }
   return {slots,first,clear,strict};
 });
}
function combinations(list,k){
 const sets=[];
 function visit(idx,taken){
   if(taken.length===k){sets.push(taken);return}
   for(let j=idx;j<=list.length-(k-taken.length);j++)visit(j+1,[...taken,list[j]]);
 }
 visit(0,[]);return sets;
}
function tickets(p,m){
 const list=red(m),k=count(p,list.length);
 return combinations(list,k).map(checked=>{
   const caught=checked.filter(i=>!drug(i)),back=caught.length*toll,fines=caught.length*p.fine;
   const normal=(8-list.length)*toll;
   return {checked,caught,normal,back,fines,paid:normal+back+fines};
 });
}
function distribution(p,m){
 const draws=tickets(p,m);
 return seq(7).map(hits=>{
   const matches=draws.filter(d=>d.caught.length===hits);
   return {hits,ways:matches.length,total:draws.length,paid:matches[0]?.paid};
 }).filter(row=>row.ways);
}
// Booking a slot costs one staff shift even when there are fewer claims.
const missions=[
 {name:'初掌验货所',fines:[12,12,12,12],hold:false,budget:10},
 {name:'船长观望',fines:[12,12,12,12],hold:true,budget:11},
 {name:'四潮新规',fines:[38,0,25,6],hold:false,budget:8}
];
function schedule(id,slots){
 if(!valid(id,0,missions.length-1)||!Array.isArray(slots)||slots.length!==4||!slots.every(n=>valid(n,0,8)))
   throw Error('无效的值班表');
 const mission=missions[id];
 let m=all;
 const days=slots.map((k,i)=>{
   const p=policy(k,mission.fines[i],mission.hold),r=resolve(p,m);
   m=r.m;
   return {start:r.start,m,fakes:r.fakes,minutes:r.minutes,draw:r.draw,late:r.late};
 });
 const cost=slots.reduce((a,b)=>a+b,0),on=days.filter(d=>!d.late).length;
 return {days,cost,on,win:cost<=mission.budget&&on===4};
}
