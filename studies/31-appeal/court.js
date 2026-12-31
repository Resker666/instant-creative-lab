// All probabilities use counts out of 10,000 equally likely pairs of rolls.
const unit=10000,toll=14,trip=18,appealFee=2;
const seq=n=>Array.from({length:n},(_,i)=>i);
const valid=(n,l,h)=>Number.isInteger(n)&&l<=n&&n<=h;
const ships=seq(8),medicine=i=>i===0||i===4;
const names=['青禾','松塔','银鳞','晨邮','晚星','杉木','飞鱼','暮邮'];
const goods=['急药','木材','鲜鱼','邮件'];
const values=[4,1,2,3,2,1,2,3],due=[21,null,null,null,22,null,null,null];
const modes=[
 {name:'不受理',time:0,accuracy:0},
 {name:'快速复检',time:1,accuracy:75},
 {name:'专家复检',time:3,accuracy:90}
];
const paths={pay:'直接缴费',clear:'初检放行',accept:'接受处罚',reverse:'撤销处罚',uphold:'维持处罚'};
const policy=(fine=6,mode=0,comp=0,alarm=20,miss=25)=>({fine,mode,comp,alarm,miss});
const validPolicy=p=>p&&valid(p.fine,0,48)&&valid(p.mode,0,2)&&valid(p.comp,0,16)&&
 [p.alarm,p.miss].every(x=>valid(x,0,50)&&x%5===0);
const change=(p,mode)=>({...p,mode});
function decision(p,i){
 const type=modes[p.mode],v=values[i],drug=medicine(i);
 const flag=drug?p.alarm:100-p.miss;
 const reverse=p.mode?(drug?type.accuracy:100-type.accuracy):0;
 const charge=toll+p.fine;
 const effort=appealFee+v*type.time;
 // After a flag the captain knows the cargo, but has not seen the second roll.
 const benefit=reverse*(charge+p.comp)-100*effort;
 const appeal=p.mode!==0&&benefit>0;
 const risk=100*charge-(appeal?benefit:0);
 const cost=v*unit+flag*risk;
 return {i,v,drug,flag,reverse,charge,effort,benefit,appeal,cost,files:cost<toll*unit};
}
function receipt(p,d,path){
 const filing=path!=='pay',review=path==='reverse'||path==='uphold';
 const penalty=path==='accept'||path==='uphold',rescued=path==='reverse';
 const minutes=trip+Number(filing)+(review?modes[p.mode].time:0);
 const fee=penalty||!filing?toll:0,fine=penalty?p.fine:0;
 const appeal=review?appealFee:0,comp=rescued?p.comp:0;
 const net=fee+fine+appeal-comp,cost=net+(minutes-trip)*d.v;
 return {path,minutes,fee,fine,appeal,comp,net,cost,penalty,
   late:d.drug?Math.max(0,minutes-due[d.i]):0};
}
function branches(p,d){
 const rows=[];
 const add=(path,w)=>{if(w)rows.push({w,...receipt(p,d,path)})};
 add('clear',(100-d.flag)*100);
 if(d.appeal){
   add('reverse',d.flag*d.reverse);
   add('uphold',d.flag*(100-d.reverse));
 }else add('accept',d.flag*100);
 return rows;
}
function inspect(p,i,rolls){
 if(!validPolicy(p)||!valid(i,0,7)||!Array.isArray(rolls)||rolls.length!==2||!rolls.every(k=>valid(k,0,99)))
   throw Error('签号或查验令有误');
 const d=decision(p,i);
 const path=!d.files?'pay':rolls[0]>=d.flag?'clear':!d.appeal?'accept':rolls[1]<d.reverse?'reverse':'uphold';
 return receipt(p,d,path);
}
function settle(p,i){
 const d=decision(p,i),hypothetical=branches(p,d);
 const actual=d.files?hypothetical:[{w:unit,...receipt(p,d,'pay')}];
 return {...d,hypothetical,actual};
}
function run(p){
 if(!validPolicy(p))throw Error('无效的查验令');
 const ledger=ships.map(i=>settle(p,i));
 const stats={real:0,fake:0,wrong:0,hit:0,leak:0,waived:0,late:0,reviews:0,
   fees:0,fines:0,filing:0,payout:0,leakPay:0,revenue:0};
 for(const d of ledger){
   if(d.files)stats[d.drug?'real':'fake']++;
   for(const b of d.actual){
     const w=b.w;
     if(b.penalty)stats[d.drug?'wrong':'hit']+=w;
     else if(d.files)stats[d.drug?'waived':'leak']+=w;
     if(b.late)stats.late+=w;
     if(b.appeal)stats.reviews+=w;
     stats.fees+=w*b.fee;stats.fines+=w*b.fine;stats.filing+=w*b.appeal;
     stats.payout+=w*b.comp;stats.revenue+=w*b.net;
     if(!d.drug)stats.leakPay+=w*b.comp;
   }
 }
 return {p,ledger,stats};
}
// Contiguous integer ranges, including valid singleton and empty results.
function intervals(flags){
 const groups=[];
 flags.forEach((ok,i)=>{
   if(ok){if(i&&flags[i-1])groups[groups.length-1][1]=i;else groups.push([i,i])}
 });
 return groups;
}
function scan(p){
 return modes.map((_,mode)=>{
   const rows=seq(49).map(fine=>{
     const v=ships.map(i=>decision({...p,mode,fine},i).files);
     const real=+v[0]+Number(v[4]),fake=v.filter(Boolean).length-real;
     return {fine,real,fake};
   });
   return {mode,truth:intervals(rows.map(r=>r.real===2)),deterrence:intervals(rows.map(r=>!r.fake)),
     both:intervals(rows.map(r=>!r.fake&&r.real===2)),rows};
 });
}
const challenges=[
 {title:'第一道门',desc:'不受理申诉。两艘药船都申请，普通船都缴费。找出最低加罚额。',
   start:policy(0),win:(p,s)=>!p.mode&&s.real===2&&!s.fake&&p.fine===4},
 {title:'迟到的清白',desc:'加罚固定 40 贝，暂不赔偿。让两艘药船都申请，没人冒报，药船不迟到，每百航误罚不超过 10 艘次。',
   start:policy(40),win:(p,s)=>p.fine===40&&!p.comp&&s.real===2&&!s.fake&&!s.late&&s.wrong<=1000},
 {title:'赔偿的边界',desc:'加罚固定 6 贝，用快速复检。让两艘药船都申请且无人冒报，给出最高的整数赔偿。',
   start:policy(6,1,10),win:(p,s)=>p.fine===6&&p.mode===1&&s.real===2&&!s.fake&&p.comp===2}
];
function achieved(id,p,s){
 return valid(id,0,2)&&p.alarm===20&&p.miss===25&&challenges[id].win(p,s);
}
