// One tide = new calls, private choices, optional radio exchange, one round trip.
// W and E are the two bays. H means staying at the harbor.
const W=0,E=1,H=2,CAP=3,COUNT=8;
const captains=['小满','阿墨'],places=['西湾','东湾','留港'];
const orders=['收信','接人','补给'],hulls=['萤火号','白浪号'];
const charts=[
 {name:'风过石拱',arrivals:['01','11','11','11','11','10','01','10'],wind:'-EE--E-E'},
 {name:'雾里来信',arrivals:['20','10','01','11','10','01','11','01'],wind:'W--E-W--'},
 {name:'末班渡轮',arrivals:['10','11','01','20','02','11','01','01'],wind:'E-E-W---'}
];
const clearPast=()=>[[0,0],[0,0]];
const remembered=()=>[[-1,0],[0,-1]];
const defaults=()=>({chart:0,radio:true,flags:'--------',past:clearPast()});
const direction=c=>'WE-'.indexOf(c),symbol=d=>'WE-'[d];
const rankName=d=>d===H?'留港补给':places[d]+orders[d];
const total=a=>a.reduce((x,y)=>x+y,0);
function checkPlan(plan){
 if(!plan||!Number.isInteger(plan.chart)||!charts[plan.chart]||typeof plan.radio!=='boolean'||
    typeof plan.flags!=='string'||!/^[-WE]{8}$/.test(plan.flags)||!Array.isArray(plan.past)||
    plan.past.length!==2||!plan.past.every(a=>Array.isArray(a)&&a.length===2&&a.every(x=>[-1,0,1].includes(x))))
    throw Error('请检查潮表、通信、广播和记忆格式。');
 const {chart,radio,flags,past}=plan;
 return {chart,radio,flags,past:past.map(a=>a.slice())};
}
function fromBook(data){
 const es=parseBook(data),{people}=voyage(es);
 return people.map(p=>['mail','ferry'].map(k=>p[k]?(p[k].hit?1:-1):0));
}
function archivePlan(data,base){
 if(data?.format==='cape-skippers-1')return checkPlan(data.plan);
 if(data?.format==='cape-keepsake-1')return checkPlan({...base,past:fromBook(data)});
 throw Error('请选择第 44 轮记忆簿或第 45 轮航行方案。');
}
const memoryText=a=>a.map((v,d)=>v?(v<0?['错过信','等到天亮']:['收到信','获接应'])[d]:'').filter(Boolean).join('、')||'初次出海';
const lastCall=(q,t)=>q.length&&(q[0]<t||t===COUNT-1);
function choice(i,own,port){
 const {t,queue,wind,flag}=port;
 const power=own.power;
 const options=[W,E,H].map(d=>{
   if(d===H)return {d,score:[20,8,2,0][power],parts:[['补给需要',[20,8,2,0][power]]]};
   if(!queue[d].length||!power)return {d,score:null,parts:[],blocked:!power?'没有余力':'没有请求'};
   const parts=[['有请求',4],['挂念的任务',i===d?3:0],['最后一潮',lastCall(queue[d],t)?5:0],
     ['积压',queue[d].length>1?2:0],['旧记忆',own.past[d]<0?4:own.past[d]],
     ['上潮扑空',own.empty===d?2:0],['岸上建议',flag===d?4:0],['逆风',wind===d?-1:0]].filter(x=>x[1]);
   return {d,score:total(parts.map(x=>x[1])),parts};
 });
 // Equal scores favor the captain's specialty, then the other bay, then rest.
 const order=[i,1-i,H].filter(d=>options[d].score!==null).sort((a,b)=>options[b].score-options[a].score);
 const first=order[0],safe=order.find(d=>(d!==first&&d!==wind)||d===H);
 const margin=options[first].score-options[safe].score;
 const support=5+(i===E?1:0)+(own.grateful?2:0);
 return {first,options,order,safe,margin,support};
}
function radioTalk(ideas,port,on){
 const {wind,queue,t}=port;
 const result=ideas.map(a=>a.first);
 let kind=on?'free':'silent',speaker=-1,reply=null;
 if(on){
   // Only the captain receiving the call may volunteer. The requester never
   // sees the partner's memory. A refusal sends the requester to port.
   const asking=wind===H?-1:result.indexOf(wind);
   if(asking>=0&&result[1-asking]!==wind){
     const j=1-asking,partner=ideas[j],base=partner.options[wind].score;
     const threshold=partner.options[partner.first].score;
     const accepts=base!==null&&base+partner.support>=threshold;
     reply={base,bonus:partner.support,threshold,accepts};speaker=j;
     if(accepts){result[j]=wind;kind='help'}
     else{result[asking]=H;kind='decline'}
   }else if(result[0]===result[1]&&result[0]!==H&&result[0]!==wind&&queue[result[0]].length===1){
     // Both announce the cost of giving up their first choice. Smaller
     // sacrifice yields. On a tie the two take turns.
     speaker=ideas[0].margin===ideas[1].margin?t%2:+(ideas[0].margin>ideas[1].margin);
     result[speaker]=ideas[speaker].safe;kind='yield';
   }
 }
 return {result,kind,speaker,reply};
}
function simulate(raw){
 const plan=checkPlan(raw),chart=charts[plan.chart],rows=[];
 const queue=[[],[]],people=plan.past.map(past=>({past,power:CAP,empty:H,grateful:false}));
 const calls=[0,0],served=[0,0],lost=[0,0];
 for(let t=0;t<COUNT;t++){
   const wind=direction(chart.wind[t]),flag=direction(plan.flags[t]);
   for(const d of [W,E]){
     const n=Number(chart.arrivals[t][d]);
     calls[d]+=n;
     for(let j=0;j<n;j++)queue[d].push(t);
   }
   const port={t,wind,flag,queue:queue.map(q=>q.slice())};
   const before=people.map(a=>({...a}));
   const ideas=before.map((p,i)=>choice(i,p,port));
   const talk=radioTalk(ideas,port,plan.radio),moves=talk.result;
   const done=[0,0],expired=[0,0],used=[false,false],cargo=[null,null];
   let escort=false;
   for(const d of [W,E]){
     const fleet=[t%2,1-t%2].filter(i=>moves[i]===d);
     const capacity=wind===d?Math.floor(fleet.length/2):fleet.length;
     done[d]=queue[d].splice(0,capacity).length;
     served[d]+=done[d];
     if(wind===d&&done[d])escort=true;
     // A convoy needs two engines but carries only one request.
     for(const i of fleet.slice(0,done[d]))cargo[i]=d;
     for(const i of fleet.slice(0,wind===d?done[d]*2:done[d]))used[i]=true;
     while(queue[d].length&&(queue[d][0]<t||t===COUNT-1)){queue[d].shift();expired[d]++;lost[d]++}
   }
   for(const i of [0,1]){
     const me=people[i],d=moves[i];
     me.power=d===H?Math.min(CAP,me.power+2):me.power-1;
     me.empty=!used[i]?d:H;
     if(talk.kind==='help')me.grateful=i!==talk.speaker;
   }
   rows.push({...port,before,ideas,...talk,done,expired,used,cargo,escort,
     power:people.map(p=>p.power),served:served.slice(),lost:lost.slice(),left:queue.map(q=>q.length)});
 }
 return {plan,rows,calls,served,lost,escorts:rows.filter(r=>r.escort).length};
}
