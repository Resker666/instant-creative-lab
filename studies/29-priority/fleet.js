// Eight indivisible vessels. Deadlines belong to the harbour's service audit.
// A captain minimises time valued in shells, plus the fee owed on arrival.
const range=n=>Array.from({length:n},(_,i)=>i);
const valid=(n,l,h)=>Number.isInteger(n)&&l<=n&&n<=h;
const ships=range(8),routes=['北湾','南湾','穿湾'],permits=['无证','垫付','免单'];
const names=['青禾','松塔','银鳞','晨邮','晚星','杉木','飞鱼','暮邮'];
const cargo=['急药','木材','鲜鱼','邮件'];
const medicine=i=>i===0||i===4;
const tides=['早市急件','平价药船','逆流窄峡','渔市收摊'];
const goals=['全队最快','药船优先','准时最多','压低最长延误'];
function manifest(id=0){
 const rows=[[2,4,21],[16,1,30],[16,2,26],[3,1,27],[3,3,21],[15,1,30],[16,2,26],[4,1,29]];
 if(id===1){rows[0][1]=1;rows[4][1]=1}
 if(id===3){
   rows[2]=[2,4,21];rows[6]=[2,3,21];rows[0]=[12,2,25];rows[4]=[12,2,25];
   rows[3][2]=30;rows[7][2]=30;
 }
 return {id,h:id===2?3:1,boats:rows.map(([cash,value,due])=>({cash,value,due}))};
}
const noPass=()=>ships.map(()=>0);
const countPass=p=>p.filter(Boolean).length;
const policy=(fee=14,pass=noPass())=>({fee,pass});
const validSpec=s=>s&&valid(s.id,0,tides.length-1)&&valid(s.h,0,5)&&Array.isArray(s.boats)&&s.boats.length===8&&
 s.boats.every(b=>b&&valid(b.cash,0,16)&&valid(b.value,1,4)&&valid(b.due,16,36));
const validPolicy=p=>p&&valid(p.fee,0,16)&&Array.isArray(p.pass)&&p.pass.length===8&&
 p.pass.every(k=>valid(k,0,2))&&countPass(p.pass)<=2;
const lastOf=xs=>xs[xs.length-1];
function flow(s,plan){
 const counts=[0,0,0];
 for(const i of plan)counts[i]++;
 const [u,v,z]=counts,x=u+z,y=v+z;
 const times=[2*x+18,18+2*y,2*(x+y)+s.h];
 return {counts,x,y,times,total:u*times[0]+v*times[1]+z*times[2],plan};
}
const toll=(p,i,r)=>r===2&&p.pass[i]!==2?p.fee:0;
const allowed=(s,p,i,r)=>r!==2||p.pass[i]!==0||s.boats[i].cash>=p.fee;
const privateCost=(s,p,i,r,t)=>s.boats[i].value*t+toll(p,i,r);
function option(s,p,state,i,r){
 const from=state.plan[i],b=s.boats[i],plan=state.plan.slice();plan[i]=r;
 const next=flow(s,plan),minutes=next.times[r],price=toll(p,i,r);
 const gain=privateCost(s,p,i,from,state.times[from])-privateCost(s,p,i,r,minutes);
 return {from,to:r,ship:i,minutes,price,gain,can:allowed(s,p,i,r),gap:Math.max(0,price-b.cash),next};
}
// Each unit of potential is 1/12 minute, so values 1, 2, 3 and 4 are exact.
function potential(s,p,r){
 const {x,y,counts:[u,v,z]}=r;
 let units=12*(x*(x+1)+y*(y+1)+18*(u+v)+s.h*z);
 for(const i of ships)units+=12*toll(p,i,r.plan[i])/s.boats[i].value;
 return units;
}
function nextMove(s,p,state){
 let best=null;
 for(const i of ships)for(let j=0;j<3;j++){
   if(j===state.plan[i]||!allowed(s,p,i,j))continue;
   const o=option(s,p,state,i,j);
   if(o.gain>0&&(!best||o.gain>best.gain))best=o;
 }
 return best;
}
function voyage(s,p){
 if(!validSpec(s)||!validPolicy(p))throw Error('航单或通行证无效');
 let state=flow(s,ships.map(i=>+(i>=4))),move=null;
 const steps=[];
 for(;;){
   const phi=potential(s,p,state);
   steps.push({...state,move,phi});
   const best=nextMove(s,p,state);
   if(!best)break;
   const {ship,from,to,gain,next}=best;
   if(phi-potential(s,p,next)!==gain*12/s.boats[ship].value)throw Error('改道差额不符');
   move={ship,from,to,gain,change:next.total-state.total};
   state=next;
 }
 return steps;
}
function service(s,state){
 let on=0,med=0,worst=0,delay=0;
 for(const i of ships){
   const late=Math.max(0,state.times[state.plan[i]]-s.boats[i].due);
   if(!late){on++;if(medicine(i))med++}
   delay+=late;worst=Math.max(worst,late);
 }
 return {total:state.total,on,med,worst,delay};
}
function settle(s,p,state){
 let loan=0,waived=0,paid=0,blocked=0;
 const ledger=ships.map(i=>{
   const route=state.plan[i],minutes=state.times[route],b=s.boats[i];
   const late=Math.max(0,minutes-b.due),price=toll(p,i,route);
   const advance=Math.max(0,price-b.cash);
   const waive=route===2&&p.pass[i]===2?p.fee:0;
   const ask=option(s,p,state,i,2),short=!ask.can&&ask.gain>0;
   loan+=advance;waived+=waive;paid+=price;blocked+=Number(short);
   return {route,minutes,late,price,advance,waive,short,cost:privateCost(s,p,i,route,minutes)};
 });
 return {...service(s,state),loan,waived,paid,blocked,ledger};
}
function run(s,p){
 const trace=voyage(s,p),end=lastOf(trace),stats=settle(s,p,end);
 return {p,trace,end,stats};
}
// Compare policies only after their final ship has settled. Explicit tie-breaks.
function order(r,goal){
 const {total,on,med,worst,delay}=r;
 return [[total,-med,-on,worst,delay],[-med,total,-on,worst,delay],
   [-on,-med,total,worst,delay],[worst,delay,-med,-on,total]][goal];
}
function prefer(a,b,goal){
 const quality=r=>[...order(r,goal),...(r.p?[countPass(r.p.pass),r.waived,r.loan,r.p.fee]:[])];
 const x=quality(a),y=quality(b);
 for(let k=0;k<x.length;k++)if(x[k]!==y[k])return x[k]<y[k];
 return false;
}
function pickBest(rows,goal){
 return rows.reduce((a,b)=>prefer(b,a,goal)?b:a);
}
function permitsList(){
 const all=[noPass()];
 for(const i of ships)for(const k of [1,2]){
   const a=noPass();a[i]=k;all.push(a);
   for(let j=i+1;j<8;j++)for(const h of [1,2]){
     const b=a.slice();b[j]=h;all.push(b);
   }
 }
 return all;
}
function policies(s){
 const out=[];
 for(const pass of permitsList())for(let fee=0;fee<=16;fee++){
   const p=policy(fee,pass),r=lastOf(voyage(s,p));
   const {ledger,...score}=settle(s,p,r);
   out.push({p,...score});
 }
 return out;
}
// Physical lower bounds, without prices, budgets, or individual route choice.
function dispatch(s){
 return range(3**8).map(code=>{
   const plan=ships.map(i=>Math.floor(code/3**i)%3);
   return {...service(s,flow(s,plan)),plan};
 });
}
function extremes(rows){
 return {total:Math.min(...rows.map(r=>r.total)),med:Math.max(...rows.map(r=>r.med)),
   on:Math.max(...rows.map(r=>r.on)),worst:Math.min(...rows.map(r=>r.worst))};
}
function outline(rows){
 const best=goals.map((_,i)=>pickBest(rows,i));
 const levels=range(3).map(k=>{
   const subset=rows.filter(r=>r.med>=k);
   return subset.length?extremes(subset):null;
 });
 return {best,levels};
}
