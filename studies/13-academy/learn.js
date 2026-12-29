// Four independent learners see the current tide and past receipts only.
const crew=[
 {name:'阿沫',port:'候潮岛',gift:0,trait:'熟悉海上的风浪'},
 {name:'麦穗',port:'风车屿',gift:2,trait:'熟悉山田的土壤'},
 {name:'林泉',port:'松针岛',gift:1,trait:'擅长找浅滩的贝床'},
 {name:'云锦',port:'白帆港',gift:0,trait:'擅长辨认鱼群'}
];
const tides=['涨潮','退潮','平潮'],skills=['出海撒网','浅滩拾贝','山田采收'];
const styles=['沿用旧法','自己摸索','交换手记','记得援手'];
const explanations=[
 '涨潮撒网，退潮拾贝，平潮采收。收成不改变下一次选择。',
 '只用自己的收成更新估计，也会试试不常做的事。',
 '再参考邻岛在相同潮位下最近一次的高产记录。',
 '同样交换手记，挑选记录时会优先考虑曾给自己送粮的伙伴。'
];
const COUNT=60,SHIFT=31,NEED=6,CAP=3,PEOPLE=[0,1,2,3],ACTIONS=[0,1,2];
const nameOf=i=>crew[i].name,placeOf=i=>crew[i].port;
const sumOf=arr=>arr.reduce((v,x)=>v+x,0);
const fmt=x=>x.toFixed(2);
const mentorScore=(note,favors)=>note.harvest+Math.min(4,favors)*.85;
function sample(seed,day,column){
 let x=(Math.imul(seed,974331)+Math.imul(day,8191)+Math.imul(column,33863))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
const tideAt=(seed,day)=>Math.floor(sample(seed,day,0)*3);
function harvestAt(seed,day,i,k){
 // Potential outcomes are fixed for every (date,island,method), even if not observed.
 const t=tideAt(seed,day),a=(t+Math.floor(sample(seed,0,30)*3)+(day>=SHIFT?1:0))%3;
 const regional=sample(seed,0,40+i)<.28?(a+1)%3:a;
 const mean=(k===regional?8:k===(regional+1)%3?5:3)+(crew[i].gift===k?1:0);
 const shared=Math.floor(sample(seed,day,1)*4)-2;
 const local=Math.floor(sample(seed,day,2+i*3+k)*5)-2;
 return Math.max(0,mean+shared+local);
}
function fresh(i){
 return {i,stock:1,lost:0,received:[0,0,0,0],
   book:ACTIONS.map(()=>ACTIONS.map(()=>({mean:5.5,count:0,last:0}))),
   notes:[null,null,null]};
}
function consult(all,i,t,mode){
 if(mode<2)return null;
 const seen=[];
 for(const j of PEOPLE){
   if(i===j)continue;
   const note=all[j].notes[t];
   if(!note)continue;
   const help=all[i].received[j];
   seen.push({...note,help,priority:mentorScore(note,mode===3?help:0)});
 }
 return seen.sort((a,b)=>b.priority-a.priority||a.i-b.i)[0]||null;
}
function decide(all,i,day,tide,mode,order=-1){
 const person=all[i],hint=consult(all,i,tide,mode);
 const ratings=person.book[tide].map((m,k)=>{
   const peer=hint?.action===k?.46*(hint.harvest-m.mean)/Math.sqrt(1+.4*m.count):0;
   const explore=(m.count?1.15/Math.sqrt(m.count):2.7)+Math.min(1.8,(day-m.last)*.065);
   const prior=crew[i].gift===k?.28:0;
   const score=m.mean+explore+prior+peer;
   return {...m,peer,explore,prior,score};
 });
 const best=key=>ACTIONS.reduce((a,b)=>key(ratings[b])>key(ratings[a])?b:a,0);
 const solo=best(r=>r.mean+r.explore+r.prior);
 const model=mode===0?tide:best(r=>r.score);
 const action=order<0?model:order;
 return {i,day,tide,mode,ratings,hint,solo,model,action,order,start:person.stock};
}
function run(seed,mode=3,orders=[]){
 if(!Number.isInteger(seed)||seed<1||seed>9999||![0,1,2,3].includes(mode)||
   !Array.isArray(orders)||orders.length>COUNT)return null;
 for(const day of orders)if(!Array.isArray(day)||day.length!==4||!PEOPLE.every(i=>[-1,0,1,2].includes(day[i])))return null;
 const all=PEOPLE.map(fresh),timeline=[];
 for(let day=1;day<=COUNT;day++){
   const tide=tideAt(seed,day);
   // Freeze all decisions before revealing anyone's harvest.
   const records=all.map((p,i)=>decide(all,i,day,tide,mode,orders[day-1]?.[i]??-1));
   for(const r of records){
     const {i,action}=r,p=all[i],m=p.book[tide][action];
     r.harvest=harvestAt(seed,day,i,action);
     p.stock+=r.harvest;
     if(mode>0){
       m.mean+=((m.count===0?.68:.38)*(r.harvest-m.mean));
       m.count++;m.last=day;
     }
     r.after=m.mean;r.attempts=m.count;
     p.notes[tide]={day,i,action,harvest:r.harvest};
     r.gave=[];r.got=[];
   }
   // All four modes use exactly the same emergency transfer rule.
   const byStock=all.slice().sort((a,b)=>a.stock-b.stock||(a.i+day)%4-(b.i+day)%4);
   for(const giver of byStock.slice().reverse()){
     let budget=Math.min(2,giver.stock-NEED-1);
     for(const target of byStock){
       const qty=Math.min(budget,NEED-target.stock);
       if(qty<=0)continue;
       budget-=qty;giver.stock-=qty;target.stock+=qty;target.received[giver.i]+=qty;
       records[giver.i].gave.push({i:target.i,qty});records[target.i].got.push({i:giver.i,qty});
     }
   }
   for(const r of records){
     const p=all[r.i];
     r.fed=Math.min(NEED,p.stock);p.stock-=r.fed;
     r.loss=NEED-r.fed;p.lost+=r.loss;r.lost=p.lost;
     r.spoiled=Math.max(0,p.stock-CAP);p.stock-=r.spoiled;
     r.stock=p.stock;r.received=p.received.slice();
     r.book=p.book.map(row=>row.map(m=>({...m})));
   }
   timeline.push({day,tide,records});
 }
 return timeline;
}
const blank=()=>Array.from({length:COUNT},()=>[-1,-1,-1,-1]);
function summary(timeline,lo=1,hi=COUNT){
 const rows=timeline.slice(lo-1,hi).flatMap(d=>d.records);
 return {
  harvest:sumOf(rows.map(r=>r.harvest)),lost:sumOf(rows.map(r=>r.loss)),
  gifts:sumOf(rows.map(r=>sumOf(r.gave.map(g=>g.qty)))),
  cited:rows.filter(r=>r.hint).length,
  switched:rows.filter(r=>r.hint&&r.model!==r.solo&&r.order<0).length,
  instructions:rows.filter(r=>r.order>=0).length
 };
}
