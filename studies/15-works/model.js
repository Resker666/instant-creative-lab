// A season is resolved from the previous season's closing inventories.
// Routes and trials have separate random streams, indexed by season.
const harbors=['候潮岛','风车屿','松针岛','白帆港'],people=['潮生','小满','北辰','南星'];
const materials=['青竹','麻绳','帆布','陶罐','铜片'];
const tools=[
 {name:'鱼笼',pair:[0,1],use:'用麻绳束起竹篾，在退潮时留住小鱼。'},
 {name:'风帆',pair:[0,2],use:'在竹桅上张起帆布，让海风推着船走。'},
 {name:'滑轮',pair:[1,4],use:'铜轮带着绳索转动，站在岸上也能吊货。'},
 {name:'渗灌壶',pair:[1,3],use:'把绳子一头放进水罐，一头埋在菜根旁。'},
 {name:'集雨器',pair:[2,3],use:'把一角帆布垂进罐口，收集屋顶的雨水。'},
 {name:'盐锅',pair:[3,4],use:'陶罐盛卤水，铜片做浅锅，慢慢熬出盐花。'},
 {name:'起笼机',needs:[0,2],use:'把笼子挂到滑轮上，一个人也能把满笼鱼提上岸。'},
 {name:'风水车',needs:[1,3],use:'把船帆缩成叶片，借风力给一排灌壶添水。'},
 {name:'净水塔',needs:[4,5],use:'让盐锅的蒸汽在集水面凝成露珠，流进干净的水罐。'}
];
const pairs=materials.flatMap((_,a)=>materials.flatMap((_,b)=>b>a?[[a,b]]:[]));
const ports=[0,1,2,3],ids=tools.map((_,k)=>k),advanced=[6,7,8];
const modes=['停航','随机送图','促成合造','优先留传'];
const LIMIT=12,CAP=3;
const isSeed=n=>Number.isInteger(n)&&n>=1&&n<=9999;
const isRelay=d=>d===6||d===12;
const formula=k=>k<6?tools[k].pair.map(x=>materials[x]).join(' ＋ '):
  tools[k].needs.map(x=>tools[x].name).join(' ＋ ');
const pairId=(a,b)=>pairs.findIndex(p=>p[0]===Math.min(a,b)&&p[1]===Math.max(a,b));
const outcome=p=>tools.findIndex(t=>t.pair&&pairId(...t.pair)===p);
const holds=(list,k)=>list.some(x=>x.k===k);
function randomAt(seed,d,channel){
 let x=(Math.imul(seed,102917)+Math.imul(d,270371)+Math.imul(channel,97943))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
// Each craft has one strongest island. Local value is fixed for the whole run.
function value(seed,i,k){
 const home=Math.floor(4*randomAt(seed,0,10+k));
 return [4,2,1,3][(4+i-home)%4]+Number(k>=6);
}
function order(seed,i,list){
 return [...list].sort((a,b)=>value(seed,i,b.k)-value(seed,i,a.k)||a.day-b.day||a.k-b.k);
}
function initial(seed){
 return {seed,day:0,stock:ports.map(()=>[]),tried:ports.map(()=>[]),credit:0};
}
function ready(list,k){
 return !holds(list,k)&&tools[k].needs.every(base=>holds(list,base));
}
function choices(s,i){
 // Only delivered knowledge, catalogued experiments and past results are used.
 const list=s.stock[i],open=advanced.filter(k=>ready(list,k));
 const seen=list.filter(x=>x.k<6).map(x=>pairId(...tools[x.k].pair));
 const fresh=pairs.map((_,p)=>p).filter(p=>!s.tried[i].includes(p)&&!seen.includes(p));
 return {open,fresh};
}
function bestOf(list,score){
 let top=null,amount=-Infinity;
 for(const item of list){
   const x=score(item);
   if(x>amount){top=item;amount=x}
 }
 return top;
}
function local(s,i,forced=null){
 const {open,fresh}=choices(s,i);
 if(forced!==null){
   if(!fresh.includes(forced))throw Error('这组材料已试过');
   return {p:forced,k:outcome(forced),directed:true};
 }
 if(open.length){
   const k=bestOf(open,j=>value(s.seed,i,j)+randomAt(s.seed,s.day+1,300+i*10+j));
   return {p:null,k,directed:false};
 }
 const p=bestOf(fresh,j=>randomAt(s.seed,s.day+1,100+i*10+j));
 return {p,k:p===null?-1:outcome(p),directed:false};
}
function routes(s){
 const out=[];
 for(const from of ports)for(const item of s.stock[from])for(const to of ports){
   if(from!==to&&!holds(s.stock[to],item.k))out.push({from,to,k:item.k});
 }
 return out;
}
function routeScore(s,r,mode){
 const {from,to,k}=r;
 const target=s.stock[to],seed=s.seed;
 const jitter=randomAt(seed,s.day+1,500+from*100+to*10+k);
 if(mode===1)return jitter;
 // Only a potential combination is counted, not the recipient's future experiment.
 const opens=advanced.some(j=>tools[j].needs.includes(k)&&ready([...target,{k}],j));
 const fits=order(seed,to,[...target,{k,day:s.day+1}]).slice(0,CAP).some(x=>x.k===k);
 const safe=s.stock.some((list,i)=>holds(order(seed,i,list).slice(0,CAP),k));
 return mode===2?Number(opens)*2+jitter:
     Number(!safe&&fits)*8+Number(fits)*3+Number(opens)*1.5+jitter;
}
function advise(s,mode=3){
 return mode?bestOf(routes(s),r=>routeScore(s,r,mode)):null;
}
const sameRoute=(a,b)=>a===b||!!a&&!!b&&a.from===b.from&&a.to===b.to&&a.k===b.k;
function advance(s,plan={},mode=3){
 const {seed}=s,day=s.day+1;
 if(day>LIMIT)throw Error('已经结束');
 if(plan.pin&&(!isRelay(day)||!ports.includes(plan.pin.i)))throw Error('无效的交班安排');
 const guide=plan.guide??null;
 if(guide&&!ports.includes(guide.i))throw Error('无此工坊');
 const route=plan.route===undefined?advise(s,mode):plan.route;
 if(route!==null&&!routes(s).some(r=>sameRoute(route,r)))throw Error('无效的图纸航线');
 const work=ports.map(i=>local(s,i,guide?.i===i?guide.p:null));
 const tried=s.tried.map(list=>[...list]),stock=s.stock.map(list=>[...list]);
 const events=[];
 function add(i,k,type,extra){
   const item={k,i,day,type,id:day+'-'+i+'-'+k,...extra};
   stock[i].push(item);events.push(item);
 }
 work.forEach(({p,k},i)=>{
   if(p!==null)tried[i].push(p);
   if(k>=0){
     const roots=k<6?[]:tools[k].needs.map(j=>s.stock[i].find(x=>x.k===j).id);
     add(i,k,k<6?'trial':'combine',{roots});
   }
 });
 let duplicate=false;
 if(route){
   const {from,to,k}=route;
   duplicate=holds(stock[to],k);
   if(!duplicate)add(to,k,'mail',{from,roots:[s.stock[from].find(x=>x.k===k).id]});
 }
 let gain=0;
 const lost=[];
 for(const i of ports){
   stock[i]=order(seed,i,stock[i]);
   for(const x of stock[i])gain+=value(seed,i,x.k);
   if(isRelay(day)){
     if(plan.pin?.i===i){
       const j=stock[i].findIndex(x=>x.k===plan.pin.k);
       if(j<CAP)throw Error('只能指定原本未能入选的手艺');
       stock[i].splice(CAP-1,0,...stock[i].splice(j,1));
     }
     lost.push(...stock[i].splice(CAP));
     tried[i]=[];
   }
 }
 return {seed,day,stock,tried,work,events,pin:plan.pin??null,route,duplicate,lost,gain,credit:s.credit+gain};
}
function run(seed,moves=[],mode=3,until=LIMIT){
 const list=[initial(seed)];
 for(let n=0;n<until;n++)list.push(advance(list[n],moves[n],mode));
 return list;
}
const know=s=>ids.filter(k=>s.stock.some(list=>holds(list,k)));
const discoveries=log=>ids.filter(k=>log.some(s=>s.events?.some(x=>x.k===k)));
function summary(log){
 const last=log.at(-1),all=discoveries(log),live=know(last);
 return {found:all.length,live:live.length,complex:live.filter(k=>k>=6).length,
   extinct:all.length-live.length,credit:last.credit,
   ships:log.filter(s=>s.route).length,duplicates:log.filter(s=>s.duplicate).length,
   combined:log.flatMap(s=>s.events||[]).filter(x=>x.type==='combine').length,
   forgotten:log.flatMap(s=>s.lost||[]).length};
}

// One optional exception per handover. Evaluate only the just-completed season.
function rescue(s){
 if(!isRelay(s.day)||s.pin)return null;
 const live=know(s),good=s.lost.filter(x=>{
   if(live.includes(x.k))return false;
   const drop=s.stock[x.i][CAP-1].k;
   return s.stock.some((list,i)=>i!==x.i&&holds(list,drop));
 });
 const pick=bestOf(good,x=>value(s.seed,x.i,x.k)-value(s.seed,x.i,s.stock[x.i][CAP-1].k));
 return pick?{i:pick.i,k:pick.k}:null;
}
function preserve(seed,mode=3){
 const log=[initial(seed)];
 for(let d=1;d<=LIMIT;d++){
   const prev=log.at(-1),s=advance(prev,{},mode),pin=rescue(s);
   log.push(pin?advance(prev,{pin},mode):s);
 }
 return log;
}
