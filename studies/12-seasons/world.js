// One turn is one whole day. The policy is the only player input to a turn.
const islands=[
 {name:'候潮岛',role:'渔村',food:153,timber:35,grain:12,wood:2,cash:14},
 {name:'风车屿',role:'麦田',food:192,timber:23,grain:16,wood:2,cash:12},
 {name:'松针岛',role:'林场',food:91,timber:92,grain:6,wood:6,cash:22},
 {name:'白帆港',role:'船坞',food:115,timber:66,grain:8,wood:5,cash:24}
];
const policies=['自由集市','余粮互助','各自生产'];
const rules=[
 '缺货的岛用海币竞价，出价高的先成交。',
 '照常交易。开饭前，仍有富余的岛还会无偿送粮救急。',
 '暂停粮木交易和赠粮。居民依然可以迁居。'
];
const SEASONS=['春','夏','秋','冬'],DAYS=48;
const surnames='江柳叶林陶风安梅陈何许唐夏沈周方白苏赵高宋杜陆金';
const season=d=>Math.max(0,Math.floor((d-1)/12));
const dateOf=d=>d?SEASONS[season(d)]+' '+((d-1)%12+1)+' 日':'开春前';
const sum=a=>a.reduce((x,y)=>x+y,0);
const total=(w,k)=>sum(w.ports.map(p=>p[k]));
const home=id=>surnames[id]+'家';
const place=i=>islands[i].name;
const stock=p=>p.grain/p.families.length;
const unit=k=>k==='grain'?'份粮':'根木料';
const population=p=>p.families.length;
const room=p=>7+2*p.houses;
const buildings=p=>p.houses+p.fields+p.yard;
const weatherNames=['晴朗','阵雨','风暴','干旱'];
function initial(seed){
 return {seed,day:0,ports:islands.map((cfg,i)=>({
   id:i,grain:cfg.grain,wood:cfg.wood,cash:cfg.cash,fields:0,yard:0,houses:0,
   families:Array.from({length:6},(_,j)=>({id:i*6+j,hungry:0,rest:0,miss:0})),
   lost:0,work:0,foodMade:0,woodMade:0,reason:'清点仓库，等待开春。',missing:0
 })),events:[],ships:[],weather:0,policy:0,conflicts:0,moves:0,gifts:0,sales:0,
 produced:[0,0],used:[0,0],links:[0,0,0,0].map(()=>[0,0,0,0])};
}
// Keyed by date and island. Changing trade, staffing or event order never draws
// a different weather or rounding sample from this calendar.
function roll(seed,d,channel){
 let n=(Math.imul(seed,74967)+Math.imul(d,14639)+Math.imul(channel,17881))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function forecast(seed,d){
 const v=roll(seed,d,0);
 return v<.12?2:v<.24?3:v<.50?1:0;
}
function grow(w,p){
 const n=population(p),cfg=islands[p.id],q=season(w.day);
 const sick=p.families.filter(f=>f.hungry>0).length;
 const jobs=Math.max(2,n-Math.floor(sick/2));
 const target=q===2?2.8:2.3;
 const urgent=stock(p)<1.15,full=stock(p)>target;
 const logging=urgent&&cfg.timber>=60&&p.grain>=Math.ceil(n*.6)&&jobs>=4;
 p.work=urgent?jobs-Number(logging):full?Math.ceil(jobs*.42):Math.round(jobs*.68);
 p.jobs=jobs;
 p.reason=logging?'缺粮，留一户备木谋生':urgent?'口粮紧张，全力找吃的':full?'存粮充裕，腾人手备木料':
    q===2?'为入冬多留些口粮':'分头备粮和伐木';
 const weather=[1,1.08,p.id===0?.25:.49,p.id===1?.4:.75][w.weather];
 const climate=[1,1.02,1.11,p.id===0?.8:.53][q];
 const fraction=channel=>roll(w.seed,w.day,channel+p.id);
 const foodRate=cfg.food/100+.14*p.fields;
 const cutRate=cfg.timber/100+.11*p.yard;
 p.foodMade=Math.floor(p.work*foodRate*weather*climate*(.82+.36*fraction(1))+fraction(5));
 p.woodMade=Math.floor((jobs-p.work)*cutRate*(w.weather===2?.6:1)+fraction(9));
 p.grain+=p.foodMade;p.wood+=p.woodMade;
 w.produced[0]+=p.foodMade;w.produced[1]+=p.woodMade;
}
function logEvent(w,type,i,text,j=null){
 w.events.push({type,i,j,text});
}
function transfer(w,from,to,k,qty,price){
 const cost=price*qty;
 from[k]-=qty;to[k]+=qty;
 to.cash-=cost;from.cash+=cost;
 w.ships.push({from:from.id,to:to.id,k,qty,cost});
 if(price)w.sales++;else w.gifts+=qty;
 w.links[from.id][to.id]+=qty;
 const item=qty+unit(k);
 const text=price?place(to.id)+'用 '+cost+' 海币向'+place(from.id)+'买了 '+item:
   place(from.id)+'送给'+place(to.id)+' '+item+'救急';
 logEvent(w,price?'trade':'gift',from.id,text,to.id);
}
function market(w,k){
 const grain=k==='grain',rotate=i=>(i+w.day)%4;
 const offers=[],bids=[];
 for(const p of w.ports){
   const n=population(p);
   const qty=grain?p.grain-Math.ceil(n*2.12):p.wood-(p.fields?5:7);
   const need=grain?Math.ceil(n*1.55)-p.grain:4-p.wood;
   if(qty>0)offers.push({p,qty:Math.min(4,qty)});
   if(need>0&&p.cash){
     const price=grain?(p.grain<n?3:p.grain===n?2:1):1;
     bids.push({p,need,price:Math.min(price,p.cash)});
   }
 }
 bids.sort((a,b)=>b.price-a.price||rotate(a.p.id)-rotate(b.p.id));
 offers.sort((a,b)=>b.qty-a.qty||rotate(a.p.id)-rotate(b.p.id));
 const scarce=bids.length>1&&offers.length&&sum(offers.map(o=>o.qty))<sum(bids.map(b=>Math.min(b.need,Math.floor(b.p.cash/b.price))));
 if(scarce){
   w.conflicts++;
   logEvent(w,'bid',bids[0].p.id,(grain?'口粮':'木料')+'供不应求，'+place(bids[0].p.id)+'以每单位 '+bids[0].price+' 海币优先成交');
 }
 for(const b of bids)for(const o of offers){
   const qty=Math.min(b.need,o.qty,Math.floor(b.p.cash/b.price));
   if(qty>0){transfer(w,o.p,b.p,k,qty,b.price);o.qty-=qty;b.need-=qty}
 }
}
function donate(w){
 const ports=w.ports.slice().sort((a,b)=>stock(a)-stock(b));
 for(const p of ports)for(const donor of ports.slice().reverse()){
   const qty=Math.min(population(p)-p.grain,donor.grain-Math.ceil(population(donor)*1.52),3);
   if(qty>0)transfer(w,donor,p,'grain',qty,0);
 }
}
function settle(w,p){
 const n=population(p);
 // Prioritize last night's unfed households, then alternate access by day.
 p.families.sort((a,b)=>b.hungry-a.hungry||((a.id+w.day)%24)-((b.id+w.day)%24));
 const fed=Math.min(n,p.grain);
 p.families.forEach((f,j)=>{
   f.hungry=j<fed?0:f.hungry+1;
   f.miss=((f.miss<<1)+(j>=fed?1:0))&7;
   f.rest=Math.max(0,f.rest-1);
 });
 p.grain-=fed;w.used[0]+=fed;
 p.missing=n-fed;p.lost+=p.missing;
 if(p.missing)logEvent(w,'short',p.id,place(p.id)+'有 '+p.missing+' 户没领到口粮');
 // Fund at most one project per island per day, with two levels of each.
 const safe=stock(p)>=1;
 let k='';
 if(p.fields<2&&(!safe||p.fields===0))k='fields';
 else if(p.yard<2&&p.yard<=p.houses)k='yard';
 else if(p.houses<2&&safe)k='houses';
 else if(p.fields<2)k='fields';
 const cost=k==='fields'?7:k==='houses'?6:5;
 if(k&&p.wood>=cost&&(safe||k==='fields')){
   p.wood-=cost;w.used[1]+=cost;p[k]++;
   const desc={fields:'梯田，备粮效率提高',yard:'锯木坊，伐木效率提高',houses:'民居，可多容纳两户'};
   logEvent(w,'build',p.id,place(p.id)+'用 '+cost+' 根木料建成'+desc[k]);
 }
}
function relocate(w){
 // One household at most leaves each port. New arrivals cannot move again today.
 for(const p of w.ports){
   if(population(p)<=3)continue;
   const family=p.families.find(f=>!f.rest&&[3,5,6,7].includes(f.miss));
   if(!family)continue;
   const dest=w.ports.filter(q=>q!==p&&population(q)<room(q)&&stock(q)>.75&&stock(q)>stock(p)+.6)
    .sort((a,b)=>stock(b)-stock(a)||a.id-b.id)[0];
   if(!dest)continue;
   p.families.splice(p.families.indexOf(family),1);
   family.rest=5;family.miss=0;dest.families.push(family);w.moves++;
   logEvent(w,'move',p.id,home(family.id)+'从'+place(p.id)+'迁往'+place(dest.id)+'，那里有余粮和空房',dest.id);
 }
}
function nextDay(prev,policy){
 if(prev.day>=DAYS||![0,1,2].includes(policy))throw Error('invalid turn');
 const w={...prev,day:prev.day+1,policy,ships:[],events:[],
   produced:prev.produced.slice(),used:prev.used.slice(),links:prev.links.map(row=>row.slice()),
   ports:prev.ports.map(p=>({...p,families:p.families.map(f=>({...f}))}))};
 w.weather=forecast(w.seed,w.day);
 for(const p of w.ports)grow(w,p);
 if(policy!==2){market(w,'grain');market(w,'wood')}
 if(policy===1)donate(w);
 for(const p of w.ports)settle(w,p);
 relocate(w);
 if(!w.events.length)logEvent(w,'peace',null,'四岛各自劳作，今天家家都领到了口粮');
 return w;
}
function replay(seed,decisions){
 if(!Number.isInteger(seed)||seed<1||seed>9999||!Array.isArray(decisions)||decisions.length>DAYS)return null;
 const history=[initial(seed)];
 for(const mode of decisions){
   if(![0,1,2].includes(mode))return null;
   history.push(nextDay(history.at(-1),mode));
 }
 return history;
}
function totals(w){
 return {day:w.day,fed:w.used[0],lost:total(w,'lost'),builds:sum(w.ports.map(buildings)),
  moves:w.moves,trades:w.sales,gifts:w.gifts,bids:w.conflicts,homes:w.ports.map(population)};
}
