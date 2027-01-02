// The same decisions drive captions, the score inspector, and exported film.
const windText=r=>r.wind===H?'两湾风平':places[r.wind]+'逆风';
const callText=r=>'西湾 '+r.queue[0].length+' 袋信　·　东湾 '+r.queue[1].length+' 位旅客';
const phase=r=>({help:'相约护航',decline:'谢绝邀约',yield:'主动让航',silent:'无线电静默',
 free:r.escort?'不约而同':r.result.every(d=>d===H)?'一起补给':r.result.includes(H)?'独自出海':
 r.result[0]===r.result[1]?'同向出海':'各赴一湾'})[r.kind];
function explain(r,i){
 const a=r.ideas[i],d=r.result[i],other=captains[1-i];
 if(r.kind==='help')return r.speaker===i?'收到'+other+'的求援，改去'+places[d]+'护航。':'邀'+other+'一起，迎风去'+places[d]+'。';
 if(r.kind==='decline'){
   if(r.speaker!==i)return other+'没法同行，留港等风。';
   return d===H?'体力不够，这次不能陪船。':'这边更要紧，我得先去'+places[d]+'。';
 }
 if(r.kind==='yield'&&r.speaker===i)return '让'+other+'去'+places[a.first]+'，我'+(d===H?'在港里歇歇。':'改去'+places[d]+'。');
 if(d===H)return r.before[i].power===0?'得先靠岸补给，走不动了。':'先歇一潮，给下一趟留点力。';
 if(r.before[i].empty===d)return '上次扑空，再跑一趟'+places[d]+'。';
 if(r.before[i].past[d]<0)return ['还记得上回没等到的信。','我也曾在东湾等到天亮。'][d];
 if(lastCall(r.queue[d],r.t))return ['这袋信就快赶不上了。',i?'我听见石拱下还有人在喊。':'不能让他们再等下去了。'][d];
 if(r.flag===d)return '岸上也盼我去'+places[d]+'。';
 if(r.escort)return '逆风得两艘船，一起走。';
 if(r.kind==='silent'&&d===r.wind)return '逆风了，不知道有人同行吗？';
 return d===W?'去风车下，带回孩子们的信。':'石拱下有人在等船。';
}
function conversation(r){
 const j=r.speaker;
 if(r.kind==='help')return captains[j]+'说，改道了！我陪你去'+places[r.wind]+'。';
 if(r.kind==='decline')return captains[j]+'说，'+explain(r,j);
 if(r.kind==='yield')return captains[j]+'说，'+explain(r,j);
 if(r.kind==='silent')return '电台静默。两位船长各自拿定主意。';
 if(r.escort)return '没有人开口，两艘船都转向了'+places[r.wind]+'。';
 if(r.result.every(d=>d===H))return '两盏船灯都还在港里。先歇一潮。';
 if(r.result[0]===r.result[1])return '两艘船都去'+places[r.result[0]]+'，这次各有一份活。';
 const i=r.result[r.t%2]===H?1-r.t%2:r.t%2;
 return captains[i]+'说，'+explain(r,i);
}
function report(r){
 const [a,b]=r.done;
 const result=[a?'收回 '+a+' 袋信':'',b?'接回 '+b+' 人':''].filter(Boolean).join('，');
 const empty=r.result.find((d,i)=>d!==H&&!r.used[i]);
 const loss=[r.expired[0]?r.expired[0]+' 袋信搁浅':'',r.expired[1]?r.expired[1]+' 人等到天亮':''].filter(Boolean).join('，');
 const text=result||(empty===r.wind&&empty!==undefined?'独船过不了逆风口':'这一潮没有带回人或信');
 return text+(loss?'，'+loss+'。':empty!==undefined?'，有一艘船空返。':'。');
}
const finalLine=f=>'收回 '+f.served[0]+' 袋信，接回 '+f.served[1]+' 人，'+(total(f.lost)?total(f.lost)+' 份请求未赶上。':'全部如约抵达。');
function assemble(plan){
 const f=simulate(plan),shots=[];
 let frames=0;
 function add(kind,len,row,caption,extra={}){
   const page={kind,len,...extra};
   shots.push({index:shots.length,page,row,caption,start:frames,end:frames+len});frames+=len;
 }
 add('title',48,null,'');
 for(const row of f.rows){
   add('radio',42,row,conversation(row),{first:+plan.radio});
   add(row.result.every(d=>d===H)?'compass':'sail',60,row,report(row));
 }
 add('ending',72,null,finalLine(f));
 return {...f,frames,shots};
}
