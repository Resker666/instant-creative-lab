// The event stream is the save. Route, character knowledge and every line
// in the cut can be derived again without clocks, storage or random numbers.
const format='cape-keepsake-1',sampleEvents=['W','E','W','N','W','L','L'];
const person=()=>({boarded:0,waited:0,mail:null,ferry:null,rewinds:0,notes:[]});
const names=['','栈桥','邮船','渡轮'];
const speakerFor=(r,n)=>n===2?r.path[0]:1-r.path[0];
function note(st,who,n,text){
 const actor=st.people[who];
 actor.notes.push({index:st.index,night:st.night,n,text});
}
function memoryBeat(st,n){
 const {route:r,people,undone}=st;
 const meet=n===1,mail=n===2;
 const who=meet?st.greet:speakerFor(r,n);
 const actor=people[who],recall=meet?null:actor[mail?'mail':'ferry'];
 const loop=undone[n]?.who===who;
 const hit=recall?.hit;
 let words;
 if(meet){
   if(loop)words='我明明已经上船了。怎么又回到了栈桥？';
   else if(actor.ferry)words=actor.ferry.hit?'上回你来接我，船票我还留着呢。':
     actor.ferry.streak>1?'我等了好几回。这次，能先接我吗？':'上回我在东湾等到天亮。还记得我吗？';
   else if(actor.boarded)words='又是你！上回也是你接我出海的。';
   else words='先接谁都行。别忘了去接另一个人。';
 }else if(mail){
   if(loop)words=hit?'信刚到手就不见了！快回西湾。':'雾又倒着走了。别再错过西湾的红帆。';
   else if(hit!=null)words=hit?'上回我在西湾接过这封信。跟我走。':
     recall.streak>1?'这回我在海图上圈好了西湾。':'上回东湾只有回声。我来带你去西湾。';
   else words=who?'我只听见笛声。要不要再听一次？':'我认得那面帆，可雾把它藏起来了。';
 }else{
   if(loop)words=hit?'我才踏上甲板，怎么又在渡轮上了？':'钟又倒着走了。我还在东湾，跟着灯来。';
   else if(hit!=null)words=hit?'还在老地方，东湾石拱。我给你打灯。':
     recall.streak>1?'我多点了两盏灯。这次看得见东湾吗？':'上回我等了一夜。这次，跟着灯来东湾。';
   else words=who?'能听见我吗？我只剩半格电了。':'铜灯还有一点油。我把灯芯挑高些。';
 }
 return {kind:'keepsake',n,len:48,who,loop,known:meet?!!actor.notes.length:!!recall,
         hit:meet?actor.ferry?.hit:hit,line:crew[who]+'说，'+words};
}
function canLead(st){
 const n=st.route.path.length+1;
 return (n===2||n===3)&&st.beats[n].known;
}
function voyage(events){
 if(!Array.isArray(events))throw Error('缺少靠岸记录。');
 const st={route:blank(),people:[person(),person()],night:1,index:0,
           greet:1,undone:[],beats:[],guides:[]};
 st.beats[1]=memoryBeat(st,1);
 for(const e of events){
   const r=st.route,n=r.path.length+1;
   st.index++;
   if(e==='T'){st.route=listen(r);continue}
   if(e==='N'){
     if(!r.path.length)throw Error('尚未启航，不能重开。');
     st.greet=n===4?1-r.path[0]:r.path[0];
     st.night++;st.route=blank();st.beats=[];st.guides=[];st.undone=[];
     st.beats[1]=memoryBeat(st,1);continue;
   }
   if(['R1','R2','R3'].includes(e)){
     const k=Number(e[1]);
     if(k>=n)throw Error('只能倒回已做出决定的幕次。');
     // Each witness notices their own last discarded decision once.
     const witnesses=new Set();
     for(let j=n-1;j>=k;j--){
       const who=j===1?r.path[0]:speakerFor(r,j);
       st.undone[j]={who};
       if(witnesses.has(who))continue;
       witnesses.add(who);st.people[who].rewinds++;
       note(st,who,j,'眼看着时间倒回了第 '+k+' 幕。');
     }
     st.greet=r.path[0];st.route=rewind(r,k);
     st.beats.length=k;st.guides.length=k;
     st.beats[k]=memoryBeat(st,k);continue;
   }
   if(!['W','E','L'].includes(e)||e==='L'&&!canLead(st))throw Error('记录中有未知操作，或此人还无法领航。');
   const lead=e==='L',side=lead?+(n===3):+(e==='E');
   st.route=decide(r,side);
   st.guides[n]=lead;
   st.undone[n]=null;
   if(n===1){
     st.people[side].boarded++;st.people[1-side].waited++;
     note(st,side,n,'阿橘先来'+bay[side]+'接了我。');
     note(st,1-side,n,'我拿了一张末班渡轮的票。');
   }else{
     const who=speakerFor(r,n),actor=st.people[who],key=n===2?'mail':'ferry';
     const hit=side===(n===2?worlds.mail:worlds.ferry),prev=actor[key];
     actor[key]={hit,streak:prev?.hit===hit?prev.streak+1:1};
     const result=n===2?(hit?'在西湾收到了孩子们的信。':'去了东湾，没接到邮船。'):
       (hit?'阿橘在东湾接到了我。':'我在东湾等到了天亮。');
     note(st,who,n,lead?(n===2?'我领航，收到了信。':'我打灯，把船引到了东湾。'):result);
   }
   if(n<3)st.beats[n+1]=memoryBeat(st,n+1);
 }
 return st;
}
function parseBook(raw){
 if(raw?.format!==format)throw Error('请使用《你又回来了》的记忆簿 JSON。');
 voyage(raw.events);
 return raw.events.slice();
}
const routeEvents=r=>r.path.flatMap((d,i)=>[...(i+1===r.tape?['T']:[]),d?'E':'W'])
 .concat(r.tape>r.path.length?['T']:[]);
const lit=st=>!!(st.guides[2]&&st.guides[3]);
function story(st){
 const pages=[],{beats,guides,route:r}=st;
 for(const s of buildScenes(r)){
   const {kind:k,n}=s,beat=beats[n];
   if(k==='pickup'&&beat.hit!=null&&beat.who===s.first)
     s.line=crew[s.first]+'把旧船票折好，收进了口袋。';
   if((k==='compass'||k==='sail'&&r.tape===n)&&guides[n]){
     s.kind='pilot';s.who=beat.who;
     s.line=n===2?crew[s.who]+'沿着旧海图，把船带向西湾。':crew[s.who]+'在东湾连闪三下。阿橘跟着灯走。';
   }
   if(k==='parcel'&&beat.known)
     s.line=s.got?(beat.hit?'信封上，还是那枚红色的火漆印。':'这一回，信终于到了手里。'):'东湾空荡荡的。风把海图吹皱了。';
   if(k==='reunion'&&beat.known)
     s.line=s.met?(beat.hit?'还是上次的地方。两只手又握在一起。':crew[s.other]+'笑了。这一次，你真的来了。'):
       crew[s.other]+'把船票对折，坐下来等天亮。';
   pages.push(s);
   if(['piers','fog','signal'].includes(k))pages.push(beat);
 }
 return pages;
}
// Right-hand material uses the actual log. The control gets only its final
// directions and tape timing, so the navigation outcome always matches.
function cut(st,compare=false){
 const a=st.route,b=compare?cleanRoute(a,true):null;
 const current=story(st),control=b?story(voyage(routeEvents(b))):null;
 if(lit(st)){
   current.push({kind:'gift',n:4,len:72,line:'他们把旧船票折成灯。这一盏，送给掌舵的你。'});
   if(b)control.push({kind:'horizon',n:4,len:72,line:'海面渐渐亮了起来。'});
 }
 let frames=0;
 const shots=(control||current).map((page,index)=>{
   const alt=b?current[index]:null;
   if(b&&(alt.n!==page.n||alt.len!==page.len))throw Error('镜头没有对齐。');
   const caption=!alt||page.line===alt.line?page.line:'初见　'+page.line+'\n记得　'+alt.line;
   const s={page,alt,n:page.n,index,start:frames,end:frames+page.len,caption};
   frames=s.end;return s;
 });
 return {a,b,shots,frames};
}

// Favor pauses near the middle. Never start a subtitle line with punctuation.
function captionBreak(text){
 const close='，。？！、」',mid=Math.round(text.length/2);
 let best=mid,cost=Infinity;
 for(let i=Math.max(4,text.length-14);i<=Math.min(14,text.length-4);i++){
   if(close.includes(text[i])||text[i-1]==='「')continue;
   const score=Math.abs(mid-i)+(close.includes(text[i-1])?0:12);
   if(score<cost){cost=score;best=i}
 }
 return best;
}
