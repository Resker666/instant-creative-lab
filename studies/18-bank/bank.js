// One calendar fixes every exogenous event. Moving the rumour consumes no random draws.
const names=['潮生','小满','北辰','南星'],isles=['候潮岛','风车屿','松针岛','白帆港'];
const guilds=['鱼行','果园','茶庄','陶坊'],people=[0,1,2,3],days=12,capital=6;
const timing=[0,4,5,6,7,8,9,10],choices=[0,1,2];
const terms=[null,{value:8,span:2,interest:1},{value:16,span:5,interest:3}];
const plans=['只留现贝','只贷短单','优先长单','留足二十','长单加拆借','长单加转卖'];
const lendNames=['留在柜里','两日短单','五日长单'],aidNames=['照常兑付','同业拆借','转卖借据'];
const total=a=>a.reduce((v,x)=>v+x,0);
const principal=a=>total(a.map(l=>l.value));
const seq=n=>Array.from({length:n},(_,j)=>j);
const demandBy=q=>people.map(i=>total(q.filter(x=>x.i===i).map(x=>x.amount)));
const validSeed=s=>Number.isInteger(s)&&s>=1&&s<=9999;
const validAction=a=>!!a&&choices.includes(a.lend)&&choices.includes(a.aid);
function draw(seed,n,max){
 let x=(Math.imul(seed,168071)+Math.imul(n,197711))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return Math.floor(((x^(x>>>16))>>>0)/4294967296*max);
}
function calendar(seed,rumor){
 if(!validSeed(seed)||!timing.includes(rumor))throw Error('日历无效');
 const origin=draw(seed,20,4);
 return {seed,rumor,origin,deposits:people.map(i=>14+draw(seed,i,7)),
   threshold:people.map(i=>2+draw(seed,10+i,4)),
   distance:people.map(i=>Math.min(Math.abs(i-origin),4-Math.abs(i-origin)))};
}
function startDay(cal,prev){
 const day=(prev?.day||0)+1;
 if(day>days)throw Error('已经结清');
 const deposits=prev?prev.after.slice():cal.deposits.slice();
 const outstanding=prev?.loans||[],mature=outstanding.filter(l=>l.due===day);
 const loans=outstanding.filter(l=>l.due>day);
 const opening=prev?prev.cash:total(deposits)+capital;
 const recovered=total(mature.map(l=>l.value+l.interest));
 const credit=prev?.credit||0,repay=day===days&&credit?Math.min(opening+recovered,22):0;
 const ready=opening+recovered-repay;
 const stopped=prev?.closed||0;
 const old=prev?.queue||[],backlog=demandBy(old);
 const first=draw(cal.seed,100+day,4);
 const echo=prev?.panic||0,delay=old.length?3:0;
 const calls=people.map(i=>{
   const free=deposits[i]-backlog[i];
   const distance=cal.distance[i];
   const wave=cal.rumor&&day===cal.rumor+distance?[5,3,2][distance]:0;
   const score=wave+echo+delay,target=cal.threshold[i];
   const normal=i===first?1+draw(cal.seed,200+day,3):0;
   const run=!!free&&!stopped&&day!==days&&score>=target;
   const all=run||stopped||day===days;
   const need=all?free:Math.min(free,normal);
   const reason=!deposits[i]?'已取清':!free?'等候中':stopped?'停业清退':day===days?'期末结清':run?'集中提款':need?'日常支用':'暂不取款';
   return {i,free,normal,wave,echo,delay,score,target,need,run,reason};
 });
 const fresh=seq(4).map(n=>calls[(first+n)%4]).filter(x=>x.need)
   .map(x=>({day,i:x.i,amount:x.need}));
 const queue=old.concat(fresh),ask=total(queue.map(x=>x.amount)),gap=Math.max(0,ask-ready);
 const offer=loans.slice().sort((a,b)=>b.value-a.value||b.due-a.due)[0]||null;
 const blocked=stopped?'已停业':day===days?'结清日':!gap?'现贝足够':'';
 const aidBlock=['',blocked||(credit?'已借过':''),blocked||(!offer?'没有借据':'')];
 return {day,deposits,opening,recovered,mature,loans,credit,repay,ready,stopped,
   backlog,calls,first,queue,ask,gap,offer,aidBlock,panic:countRuns(calls),
   guild:draw(cal.seed,300+day,4)};
}
const countRuns=calls=>calls.filter(x=>x.run).length;
function counter(s,aid){
 const allowed=!s.aidBlock[aid];
 const sold=aid===2&&allowed?s.offer:null,advance=aid===1&&allowed?20:0;
 const income=sold?sold.value*3/4:advance;
 const free=Math.max(0,s.ready+income-s.ask);
 const block=s.stopped?'已停业':s.day>7?'已停贷':income?'先度过今日':'';
 return {sold,advance,income,free,lendBlock:terms.map(t=>!t?'':block||(free<t.value?'现贝不足':''))};
}
function closeDay(s,intent){
 if(!validAction(intent))throw Error('指令无效');
 const {sold,advance,income,free,lendBlock}=counter(s,intent.aid);
 const aid=income?intent.aid:0,lend=lendBlock[intent.lend]?0:intent.lend;
 const skipped=[s.aidBlock[intent.aid],lendBlock[intent.lend]].filter(Boolean);
 const after=s.deposits.slice(),paid=[],queue=[];
 let cash=s.ready+income;
 for(const item of s.queue){
   const amount=Math.min(item.amount,cash);
   if(amount)paid.push({...item,amount});
   if(amount<item.amount)queue.push({...item,amount:item.amount-amount});
   after[item.i]-=amount;cash-=amount;
 }
 const issued=lend?{...terms[lend],guild:s.guild,day:s.day,due:s.day+terms[lend].span}:null;
 const loans=s.loans.filter(l=>l!==sold);
 if(issued){loans.push(issued);cash-=issued.value}
 const credit=s.credit||(advance?s.day:0),liability=credit?22-s.repay:0;
 const equity=cash+principal(loans)-total(after)-liability;
 const deferred=total(queue.map(x=>x.amount));
 // Suspension is permanent, but collections and withdrawals continue through day twelve.
 const closed=s.stopped||(deferred&&total(s.backlog)?s.day:0);
 return {day:s.day,start:s,intent:{...intent},aid,lend,skipped,income,advance,sold,
   credit,liability,paid,queue,after,issued,loans,cash,equity,deferred,closed,panic:s.panic};
}
function policy(s,p){
 const aid=p===4&&!s.aidBlock[1]?1:p===5&&!s.aidBlock[2]?2:0;
 const {free,lendBlock}=counter(s,aid);
 const list=p===0?[]:p===1?[1]:[2,1];
 const lend=list.find(k=>!lendBlock[k]&&free-terms[k].value>=(p===3?20:0))||0;
 return {lend,aid};
}
function simulate(cal,p=2,moves=[],end=days){
 if(!Number.isInteger(end)||end<0||end>days||!Number.isInteger(p)||!plans[p])throw Error('计划无效');
 const log=[];
 for(let j=0;j<end;j++){
   const s=startDay(cal,log.at(-1));
   log.push(closeDay(s,moves[j]??policy(s,p)));
 }
 return log;
}
function report(log){
 const last=log.at(-1);
 const first=log.find(d=>d.deferred);
 return {first:first?.day||0,atFirst:first?.equity??null,closed:last.closed,
   profit:last.equity-capital,equity:last.equity,
   borrowed:last.credit,unpaid:total(last.after),bankDue:last.liability,
   peak:Math.max(...log.map(d=>d.deferred)),wait:total(log.map(d=>d.deferred)),
   panic:total(log.map(d=>d.panic)),sales:log.filter(d=>d.sold).length,
   lent:principal(log.map(d=>d.issued).filter(Boolean)),
   interest:total(log.flatMap(d=>d.start.mature).map(l=>l.interest)),
   lost:total(log.filter(d=>d.sold).map(d=>d.sold.value/4)),
   skipped:log.filter(d=>d.skipped.length).length};
}

// Freeze the same portfolio at the end of day three, before the earliest possible rumour.
const fixedPortfolio=()=>seq(days).map(i=>i<3?null:{aid:0,lend:0});
