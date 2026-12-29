// Four people from the trading islands. Each keeps a separate, ordered history.
const cast=[
 {name:'阿沫',place:'候潮岛',role:'渔人',color:'#a8442b',items:['灯油','父亲的铜灯','备用风灯'],
  first:'船长，等你半天啦！旧灯塔只剩个空油壶了。今晚能给候潮岛送一罐灯油吗？',
  why:'小时候我怕黑，爹就把铜灯挂上船头。他说，海上有一点光，人就知道家在哪边。',
  private:'爹的铜灯还在修灯铺。我想把它挂上塔顶。今晚能替我取回来吗？',
  careful:'爹的铜灯我自己取。能再帮个忙吗？今晚给我送盏备用风灯。',
  result:['油壶满了！我去点灯，你在船头看看，够不够亮？','听，铜灯一晃，连里头的小铃都醒了。','备用风灯亮了。爹的那盏，我也会带上。'],
  favor:'我的小渔船不大，替你捎一件东西倒绰绰有余。',
  after:'我把你的红围巾画在了船旗上。夜里见了旗，就知道是自己人。',sign:'愿你每次回头，都能看见岸。'},
 {name:'麦穗',place:'风车屿',role:'面包师',color:'#a15321',items:['引火柴','外婆的食谱','抄写的配方'],
  first:'面包窑凉透了，点灯的火也得从这儿借。今晚送一捆引火柴来风车屿，行吗？',
  why:'每年第一炉，外婆都要捏一只小面包船。她不在以后，我怎么也捏不出那个翘船头。',
  private:'外婆的食谱还在装订铺。我想再试试那只面包船，今晚替我带回原本吧？',
  careful:'原本我托师傅收好了。你今晚能把抄写的配方捎来吗？',
  result:['火旺起来了！看，窗边的灯也跟着亮了。','找到了！她在纸角画了捏船头的手势。','字迹有点淡，可我一眼就认出了那个船头。'],
  favor:'明早送面包的船今晚有空，我可以帮你跑一趟。',
  after:'给你留的船形面包还温着。船头那一角最脆，趁热。',sign:'下次靠岸，记得空着肚子来。'},
 {name:'林泉',place:'松针岛',role:'观星员',color:'#235b70',items:['松木灯架','手绘星图','印刷星图'],
  first:'昨晚的风折断了灯架。天黑以后，观星台的石阶就看不见了。能送个松木灯架到松针岛吗？',
  why:'山路有一百零七级台阶。小杉要上山看她第一颗彗星，我答应每十级就给她留一点光。',
  private:'我在手绘星图上标出了彗星这七晚的轨迹。只此一份，今晚能帮我从画室带回来吗？',
  careful:'手绘的那张先留在画室。劳烦你今晚取一张印刷星图来，孩子们也看得懂。',
  result:['第一级台阶看得见了。你看，灯下还有两只飞蛾。','图上的最后一颗星，刚好在你的船桅上方。','小杉用铅笔把彗星添上了。她画得比我准。'],
  favor:'观星台的小艇今晚归我调度。你的航线上，可以多一站。',
  after:'我给海图添了一颗小星。只有从你掌舵的位置，才能看到它和塔尖重合。',sign:'愿海上的星星，替你记住来路。'},
 {name:'云锦',place:'白帆港',role:'缝帆师',color:'#82466b',items:['透光帆布','新娘的绣帆','素白小帆'],
  first:'港口的大灯罩被雨打破了。船长，今晚可否给白帆港带一卷透光帆布？',
  why:'我女儿要在灯会那天出海成家。她小的时候，总把灯罩认成一面发光的船帆。',
  private:'绣坊里那面绣帆，是我给女儿的嫁礼。今晚我想托你把它送来。',
  careful:'绣帆我请女儿自己去领。你若得空，今晚替我带一面素白小帆吧。',
  result:['针脚收紧，光就透出来了。远看像不像一颗珍珠？','那一针金线是她自己缝的。她还以为我没发现。','素白也好，正好让她自己选个颜色绣上去。'],
  favor:'我让试帆的船搭你一程，再远的码头也能替你送一件。',
  after:'灯会散了，帆还在。往后你船上的破口，都交给我来补。',sign:'风有方向，牵挂也有。'}
];
const NIGHTS=7,ids=cast.map((_,i)=>i);
const person=i=>cast[i].name,place=i=>cast[i].place;
function fresh(){
 return {days:[],today:[0,0,0,0],receipt:false};
}
const night=s=>Math.min(NIGHTS,s.days.length+1);
const over=s=>s.days.length===NIGHTS;
const blank=()=>({stage:0,events:[],debt:null,last:null,first:null,helped:null,friend:false});
function item(m){
 return m.debt?.item??(m.stage===0?0:m.first.type==='late'?2:1);
}
function eventOf(m,e){
 m.events.push(e);
 if(e.type==='assist'){m.helped=e;return}
 m.last=e;
 if(e.type==='miss'){m.debt=e;return}
 if(e.type==='kept'||e.type==='late'){
   if(!m.stage)m.first=e;
   m.stage++;m.debt=null;
   if(m.stage===2)m.friend=e.type==='kept';
 }
}
// Decisions are 0 unasked, 1 promised, 2 honestly declined.
// Only completed departures create memories. A late delivery references the original debt.
function apply(mem,row,day){
 for(const i of ids){
   const m=mem[i],via=row.route.indexOf(i),choice=row.choices[i];
   if(m.stage===2||(!choice&&via<0))continue;
   const type=via>=0?(m.debt?'late':'kept'):choice===1?'miss':'decline';
   eventOf(m,{day,type,item:item(m),promised:m.debt?.day??day,helper:via===1?row.helper:null});
 }
 if(row.helper!==null)eventOf(mem[row.helper],{day,type:'assist',to:row.route[1]});
}
function remember(s){
 const mem=ids.map(blank);
 s.days.forEach((row,j)=>apply(mem,row,j+1));
 return mem;
}
function helperFor(mem){return ids.find(i=>mem[i].friend&&!mem[i].helped)??null}
function pending(s,mem=remember(s)){
 return ids.filter(i=>s.today[i]===1||mem[i].debt);
}
function decide(s,i,choice){
 if(s.receipt||over(s)||!ids.includes(i)||s.today[i]!==0||![1,2].includes(choice))return false;
 const m=remember(s)[i];
 if(m.stage===2||m.debt)return false;
 s.today[i]=choice;
 return true;
}
function depart(s,route){
 if(s.receipt||over(s)||!Array.isArray(route)||new Set(route).size!==route.length)return false;
 const mem=remember(s),eligible=pending(s,mem),friend=helperFor(mem);
 if(route.length>(friend===null?1:2)||!route.every(i=>eligible.includes(i)))return false;
 s.days.push({choices:s.today.slice(),route:route.slice(),helper:route.length===2?friend:null});
 s.today=[0,0,0,0];s.receipt=true;
 return true;
}
function next(s){
 if(!s.receipt)return false;
 s.receipt=false;return true;
}
function restore(raw){
 if(!raw||!Array.isArray(raw.days)||raw.days.length>NIGHTS||typeof raw.receipt!=='boolean')return null;
 const s=fresh();
 function choices(list){
   return Array.isArray(list)&&list.length===4&&ids.every(i=>list[i]===0||decide(s,i,list[i]));
 }
 for(const row of raw.days){
   if(!choices(row?.choices)||!depart(s,row.route)||row.helper!==s.days.at(-1).helper)return null;
   next(s);
 }
 if(!choices(raw.today)||raw.receipt&&(!s.days.length||s.today.some(Boolean)))return null;
 s.receipt=raw.receipt;
 return s;
}
function status(m){
 if(m.helped)return '曾经同行';
 if(m.friend)return '愿意相助';
 if(m.stage===2)return '重归于好';
 if(m.debt)return '等你补送';
 if(m.last?.type==='decline')return '坦诚相待';
 if(m.stage===1)return m.first.type==='late'?'再试一次':'信赖';
 return '初次来信';
}
function memoryLine(i,e){
 const p=cast[i],name=e.type==='assist'?'':p.items[e.item];
 const via=e.helper==null?'':'，由'+person(e.helper)+'捎来';
 switch(e.type){
   case 'assist':return '替你给'+person(e.to)+'送了一程';
   case 'decline':return '你婉拒了送'+name+'的请求';
   case 'miss':return '答应送'+name+'，船却没来';
   case 'late':return '补送了第 '+e.promised+' 晚欠下的'+name+via;
   case 'kept':return '如约送到'+name+via;
 }
}
function meeting(i,m){
 const p=cast[i],last=m.last;
 if(m.debt)return {state:'repair',speech:'第 '+last.day+' 晚，我在码头一直等到潮退。说好的'+p.items[last.item]+'还没到。先把那一趟补上，好吗？'};
 if(m.helped)return {state:'done',speech:'第 '+m.helped.day+' 晚，我替你去过'+place(m.helped.to)+'。'+p.after};
 if(m.friend)return {state:'offer',speech:'第 '+last.day+' 晚的'+p.items[last.item]+'我收到了。这回轮到我啦。'+p.favor};
 if(m.stage===2)return {state:'done',speech:'第 '+last.promised+' 晚没等到的'+p.items[last.item]+'，你在第 '+last.day+' 晚补上了。'+p.result[last.item]};
 const ask=m.stage?m.first.type==='late'?p.careful:p.private:
   last?.type==='decline'?'今晚还去'+p.place+'吗？我还是需要'+p.items[0]+'。':p.first;
 let opening='';
 if(last?.type==='decline')opening='第 '+last.day+' 晚你说走不开，我就没去码头等。';
 else if(m.stage===1){
   opening=m.first.type==='late'?'第 '+last.day+' 晚你补送了'+p.items[0]+'，我记得。':
     '第 '+last.day+' 晚'+(last.helper===null?'你送的':'你托'+person(last.helper)+'送的')+p.items[0]+'帮了大忙。';
 }
 return {state:m.stage?m.first.type==='late'?'copy':'personal':'supply',speech:opening+ask};
}
// Control condition: retain progress, discard autobiographical facts and help.
function progressOnly(i,m){
 const p=cast[i];
 if(!m.stage)return {state:'supply',speech:p.first};
 if(m.stage===1)return {state:'personal',speech:p.private};
 return {state:'done',speech:p.after};
}
function closing(mem){
 const lit=mem.filter(m=>m.stage>0).length,friends=mem.filter(m=>m.friend).length;
 if(friends===4)return ['四船迎灯','四处码头一起亮起灯火。海面上，有人正替你掌舵，有人在等你一起吃晚饭。'];
 if(mem.some(m=>m.debt))return ['潮声里的约定','最后一班船已经离岸，还有人在等。明年再来，记得先把那件事办完。'];
 if(lit===4)return ['灯火连成海','从灯塔望去，四座岛的光在海面接上了。你认得每一点光的来历。'];
 if(lit>0)return ['一盏也是归途','有些港口仍在夜色里。亮着灯的人家，把回程的路照得很长。'];
 return ['静静的海湾','今年没有新的灯火。船靠在月光里，你把几封来信压在航海图下。'];
}
