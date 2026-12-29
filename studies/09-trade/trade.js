// Discrete clock. One step is five island minutes. Render interpolation never feeds back.
const DAY=288, START=90, MAX_STOCK=14;
const ports=[
 {name:'候潮岛',good:'鱼干',needs:[1,2],color:'#277896',work:'晒鱼',x:232,y:597,dock:[412,649],people:['阿沫','梁叔','小舟']},
 {name:'风车屿',good:'面包',needs:[0,3],color:'#bc712e',work:'烘焙',x:267,y:229,dock:[397,344],people:['麦穗','葵姨','阿栗']},
 {name:'松针岛',good:'木材',needs:[1,3],color:'#257154',work:'伐木',x:866,y:213,dock:[768,328],people:['林泉','小杉','石叔']},
 {name:'白帆港',good:'帆布',needs:[0,2],color:'#7f639e',work:'织布',x:927,y:592,dock:[748,641],people:['云锦','海棠','青禾']}
];
const fleet=[
 {name:'红帆号',color:'#e55236',shade:'#a1302b',home:0},
 {name:'金穗号',color:'#f8af27',shade:'#b66027',home:1},
 {name:'青松号',color:'#1aa984',shade:'#10705c',home:2}
];
const hours=t=>(t%DAY)/12;
const dayNo=t=>1+Math.floor(t/DAY);
const clock=t=>[Math.floor(hours(t)),Math.floor(t%12)*5].map(n=>String(n).padStart(2,'0')).join(':');
const clamp=(n,low=0,high=1)=>Math.max(low,Math.min(high,n));
const lerp=(a,b,v)=>a+(b-a)*v;
const matrix=()=>ports.map(()=>[0,0,0,0]);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
// Exogenous demand and weather depend on date and seed, not the number of dispatches.
function roll(seed,day,key){
 let x=Math.imul((seed+79)^Math.imul(day+1,173),0x3459139)^Math.imul(key+377,0x45d9f3b);
 x=Math.imul(x^(x>>>16),0x45d9f3b);
 return (x^(x>>>16))>>>0;
}
function forecast(w,t=w.tick){
 const h=hours(t),f=roll(w.seed,dayNo(t),43);
 const start=11+f%5;
 if(h>=start&&h<start+4&&f%3!==0)return {name:'阵雨',speed:.69};
 if(h<6||h>=21)return {name:'夜航',speed:.83};
 if(h<9)return {name:'晨晴',speed:1};
 if(h>=17)return {name:'晚霞',speed:1};
 return {name:'晴朗',speed:1};
}
const shifts=[84,132,180,210],meals=[96,156,228];
function routine(i,j,t){
 const h=hours(t);
 if(h<5.5+j*.2||h>=21+j*.35)return '安睡';
 if(meals.some(m=>t%DAY>=m&&t%DAY<m+7))return '领用物资';
 if(h<7)return '开工准备';
 if(h<18)return [ports[i].work,'理货','运送物资'][j];
 if(h<20.5)return '散步';
 return '回家';
}
function world(seed=9){
 const w={seed,tick:72,stock:matrix(),people:ports.map(()=>({short:false,used:0,miss:0,made:0})),
   initial:[0,0,0,0],used:[0,0,0,0],log:[],money:0,auto:false,nearest:false,
   fleet:fleet.map(f=>({at:f.home,job:null,count:0,units:0,rest:0})),trend:[]};
 ports.forEach((p,i)=>{
   const a=w.stock[i];
   a[i]=6;
   p.needs.forEach((g,j)=>a[g]=1+roll(seed,i+1,j)%3);
   a.forEach((n,g)=>w.initial[g]+=n);
 });
 // Two coasters set sail at six. Red Sail is berthed when the player arrives.
 while(w.tick<START)step(w);
 return w;
}
function note(w,text,who=-1){
 w.log.unshift({tick:w.tick,text,who});
 w.log.length=Math.min(w.log.length,64);
}
function incoming(w,i,g){
 return sum(w.fleet.map(({job:j})=>j&&j.to===i&&j.good===g?j.n:0));
}
function free(w,g){
 return w.stock[g][g]-sum(w.fleet.map(({job:j})=>j&&j.good===g&&!j.loaded?j.n:0));
}
function capacity(w,k){return k===0&&w.fleet[0].count>=3?3:2}
function lengthBetween(i,j){
 const [x,y]=ports[i].dock,[a,b]=ports[j].dock;
 return Math.hypot(x-a,y-b);
}
function offers(w,k,preview=false){
 const list=[],ship=w.fleet[k];
 if(!preview&&(ship.job||ship.rest))return list;
 const from=ship.job?.to??ship.at;
 for(const [to,p] of ports.entries())for(const good of p.needs){
   const left=w.stock[to][good],avail=free(w,good);
   if(incoming(w,to,good)||left>2||!avail)continue;
   const n=Math.min(4-left,avail,capacity(w,k));
   const d=lengthBetween(from,good)+lengthBetween(good,to);
   const reward=n*(8+(3-left)*3+Math.round(lengthBetween(good,to)/90));
   const score=k===0&&w.nearest?-d:(4-left)*31+8*n-d*.096;
   list.push({good,to,n,reward,score,left,d});
 }
 return list.sort((a,b)=>b.score-a.score||a.to-b.to||a.good-b.good);
}
function book(w,k,q){
 const offer=offers(w,k).find(x=>x.good===q.good&&x.to===q.to);
 if(!offer||offer.n!==q.n||offer.reward!==q.reward)return false;
 const ship=w.fleet[k];
 ship.job={good:q.good,to:q.to,n:q.n,reward:q.reward,loaded:false,progress:0,wait:0};
 note(w,fleet[k].name+'接单，运'+q.n+'箱'+ports[q.good].good+'到'+ports[q.to].name,k);
 return true;
}
function speed(w,k){
 return (k===0?15.4:11.4)*forecast(w).speed;
}
function commute(w,k){
 const ship=w.fleet[k],j=ship.job;
 if(ship.rest){ship.rest--;return}
 if(!j)return;
 if(j.wait){j.wait--;return}
 const target=j.loaded?j.to:j.good,d=lengthBetween(ship.at,target);
 j.progress=Math.min(1,j.progress+(d?speed(w,k)/d:1));
 if(j.progress<1)return;
 ship.at=target;j.progress=0;
 if(!j.loaded){
   w.stock[target][target]-=j.n;j.loaded=true;j.wait=3;
   return;
 }
 w.stock[target][j.good]+=j.n;
 ship.count++;ship.units+=j.n;ship.rest=3;ship.job=null;
 if(k===0)w.money+=j.reward;
 note(w,fleet[k].name+'送达'+ports[target].name+' · '+ports[j.good].good+' × '+j.n+
   (k===0?'，收入 '+j.reward+' 枚海币':''),k);
 if(k===0&&ship.count===3)note(w,'红帆号扩舱完成，可运 3 箱货物',0);
}
function consume(w,meal){
 for(const [i,p] of ports.entries()){
   const person=w.people[i],extra=roll(w.seed,dayNo(w.tick),100+i)%6;
   p.needs.forEach((g,j)=>{
     const demand=1+Number(extra===2*meal+j);
     const take=Math.min(w.stock[i][g],demand);
     w.stock[i][g]-=take;w.used[g]+=take;person.used+=take;
     if(take<demand){
       person.short=true;person.miss+=demand-take;
       note(w,p.name+'缺'+ports[g].good+'，下一班减产',i+3);
     }
   });
 }
}
function produce(w,shift){
 ports.forEach((port,i)=>{
   const p=w.people[i];
   if(routine(i,0,w.tick)!==port.work)return;
   const n=Math.min(MAX_STOCK-w.stock[i][i],2+Number(shift===3)-Number(p.short));
   w.stock[i][i]+=n;p.made+=n;p.short=false;
 });
}
function totals(w){
 const hit=sum(w.people.map(p=>p.used)),miss=sum(w.people.map(p=>p.miss));
 return {hit,miss,demand:hit+miss,percent:hit+miss?100*hit/(hit+miss):null};
}
function step(w){
 w.tick++;
 const meal=meals.indexOf(w.tick%DAY),shift=shifts.indexOf(w.tick%DAY);
 if(shift!==-1)produce(w,shift);
 for(const i of [0,1,2])commute(w,i);
 if(meal!==-1){
   consume(w,meal);
   const {hit,demand}=totals(w);
   w.trend.push({tick:w.tick,hit,demand});
   if(w.trend.length>42)w.trend.shift();
 }
 for(const i of [1,2,0]){
   if(i===0&&!w.auto)continue;
   const q=offers(w,i)[0];
   if(q)book(w,i,q);
 }
}
function inventory(w,g){
 return sum(w.stock.map(row=>row[g]))+sum(w.fleet.map(({job:j})=>j?.loaded&&j.good===g?j.n:0));
}
function valid(w){
 if(!w||!Number.isSafeInteger(w.tick)||w.tick<START||!Number.isInteger(w.seed)||
    !Array.isArray(w.log)||!Array.isArray(w.trend)||w.fleet.length!==3||w.stock.length!==4)return false;
 const natural=v=>Number.isSafeInteger(v)&&v>=0;
 return natural(w.money)&&typeof w.nearest==='boolean'&&typeof w.auto==='boolean'&&
  w.people.length===4&&w.people.every(p=>natural(p.used)&&natural(p.made)&&natural(p.miss))&&
  w.log.length<=64&&w.log.every(e=>natural(e.tick)&&typeof e.text==='string')&&
  w.trend.length<=42&&w.trend.every(t=>natural(t.hit)&&natural(t.demand)&&t.hit<=t.demand&&t.demand>0)&&
  w.stock.every(row=>row.length===4&&row.every(n=>natural(n)&&n<=MAX_STOCK))&&
  w.fleet.every(({at,job:j,rest,count,units})=>natural(at)&&at<4&&natural(rest)&&natural(count)&&natural(units)&&
    (!j||natural(j.to)&&ports[j.to]?.needs.includes(j.good)&&natural(j.reward)&&natural(j.wait)&&natural(j.n)&&j.n>0&&j.n<=3&&Number.isFinite(j.progress)&&j.progress>=0&&j.progress<1))&&
  ports.every((_,g)=>free(w,g)>=0&&inventory(w,g)+w.used[g]===w.initial[g]+w.people[g].made);
}
