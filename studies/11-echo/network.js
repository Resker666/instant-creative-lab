// Clockwise around the bay. The trusted ferry carries an account in full.
// The other link carries a single headline and cannot reconstruct missing words.
const people=[
 {name:'阿沫',port:'候潮岛',role:'渔人',value:'先把海上的人接回家',ferry:3,
  yes:'我打头阵。大雾里认不出海岸，就认我船尾的黄灯。',no:'我得留下照看这边的小船。你们回来时，记得报个平安。'},
 {name:'麦穗',port:'风车屿',role:'面包师',value:'先保住大家的口粮',ferry:2,
  yes:'第一炉面包我已经装船。谁晕船，就给他掰一小块。',no:'仓里还有几家的口粮没分。我得看着他们领完。'},
 {name:'林泉',port:'松针岛',role:'观星员',value:'先查清航道和天气',ferry:1,
  yes:'星盘在我手上。等月亮偏过塔尖，我们就启航。',no:'这份航线图我还要复核。今晚我留在观星台。'},
 {name:'云锦',port:'白帆港',role:'缝帆师',value:'先守住答应过的事',ferry:0,
  yes:'我给红帆补了最后一针。上船吧，往后的风一起扛。',no:'红帆补好了，船长。这一次我还是在岸上替你守灯。'}
];
const all=[0,1,2,3],who=i=>people[i].name,port=i=>people[i].port;
const voice=(label,headline,detail,full,brief)=>({label,headline,detail,full,brief});
// The two response vectors are in people order, and are never summed together.
const nights=[
 {witness:0,title:'雾里的呼救',ask:'船长，东滩传来三声求救，灯塔的油只够再烧一夜。你打算怎么办？',
  options:[
   voice('借走灯油，驾船去救人','船长拿走了灯塔最后一罐油。','红帆号救回两名渔人。回程时塔灯熄了，进港的粮船只好在外海过夜。',[2,-1,-1,1],[-1,-1,-2,-1]),
   voice('守住灯塔，指引附近的船','听见呼救，红帆号却没出港。','塔灯指引返航的粮船救起渔人。信号传得慢，两人多泡了半个时辰的冷水。',[-1,2,2,1],[-2,0,-1,-1])
  ]},
 {witness:1,title:'最后一炉面包',ask:'今夜的面包全订出去了，可避风棚里多了十二个饿着肚子的人。要动那批货吗？',
  options:[
   voice('把订好的面包分给避风棚','船长拆了白帆港预订的货。','避风的人都吃到了热面包。约好来提货的织工们却空手回了家。',[2,2,0,-2],[0,-1,-1,-2]),
   voice('按约发货，带人去取余粮','船长照旧送走了整船面包。','织工们按时拿到口粮。你带人绕过暗礁去取余粮，天快亮时才赶回避风棚。',[0,1,-1,2],[-2,1,0,1])
  ]},
 {witness:2,title:'星图上的白斑',ask:'图上有一段水道还没测完。渔人说能抄近路，药箱却等不起一个整夜。你会怎么走？',
  options:[
   voice('请渔人领航，走旧水道','船长闯进了没画完的水道。','熟悉潮汐的渔人一路测深，药在午夜前送到了。红帆底下还是擦掉了一块漆。',[2,1,-1,1],[-1,-1,-2,-1]),
   voice('绕开浅滩，请岛医先接应','船长临时改道，药船晚到了。','岛医驾小艇来接，急用的药没耽搁。其余货物按安全航线晚了一潮。',[1,-1,2,0],[-2,-1,1,-2])
  ]},
 {witness:3,title:'一匹白帆布',ask:'给女儿做新帆的布到了。码头雨棚破了，粮袋眼看就要淋湿。船长，先顾哪一头？',
  options:[
   voice('借新帆布，先救码头的粮','船长剪开了婚船的新帆。','新娘亲手递来了剪刀。粮袋全保住了，可她的船要晚一天出发。',[1,2,0,1],[0,1,-1,-2]),
   voice('如期交帆，腾空自己的货舱','船长把新帆按时送到了。','婚船准点离港。红帆号替粮仓挡了半夜雨，耽误了答应渔人的接驳。',[-2,1,1,2],[1,0,1,2])
  ]},
 {witness:0,title:'没有署名的警报',ask:'有人用短波说北岸浮标漂了，没留下名字。港里的小船快出发了，要马上敲钟吗？',
  options:[
   voice('先敲警钟，暂时封港','船长没核对消息就封了港。','漂走的是旧浮标。船都安全，渔人和粮商却错过了清晨的集市。',[0,-2,-1,1],[1,-1,-2,0]),
   voice('让熟船慢行，亲自核对','船长听见警报仍放了船。','你一路护送，查出漂走的是旧浮标。新浮标完好，大家赶上了集市。',[1,2,2,0],[-2,0,-2,-1])
  ]},
 {witness:1,title:'约好的最后一班',ask:'风越来越大。岸上还有几户人没上船，另一头的岛民也在等你准时送粮。最后一班怎么开？',
  options:[
   voice('再等一刻，让人到齐','船长又推迟了末班船。','等船的人一家都没落下，粮食却得赶着涨潮才能卸完。',[2,0,-1,-1],[0,-2,-1,-2]),
   voice('准时离岸，请渡工去接人','船长准时开走了末班船。','粮食按时入库。渡工补跑一班，留在码头的几户人平安上岛，却多等了一夜。',[-1,1,1,2],[1,1,2,2])
  ]}
];
const LIMIT=2,THRESHOLD=2,END=nights.length;
const startGame=()=>({picks:[],air:[],dawn:false,finished:false});
const story=(s,j)=>nights[j].options[s.picks[j]];
const vote=score=>score>=THRESHOLD;
const rank=score=>vote(score)?'愿同行':score<0?'有顾虑':'观望中';
const sign=n=>n>0?'+'+n:String(n);
const chain=path=>path.map(who).join(' → ');
const neighbours=i=>[(i+1)%4,(i+3)%4];
const tickOf=s=>s.picks.length+Number(s.dawn);
function choose(s,index){
 if(s.dawn||s.finished||s.picks.length>=END||![0,1].includes(index))return false;
 s.picks.push(index);return true;
}
function broadcast(s,j){
 if(s.finished||!Number.isInteger(j)||j<0||j>=s.picks.length||s.air.length>=LIMIT||
    s.air.some(a=>a.id===j))return false;
 s.air.push({id:j,tick:tickOf(s)});return true;
}
function advance(s){
 if(s.finished||s.picks.length!==END)return false;
 if(!s.dawn)s.dawn=true;else s.finished=true;
 return true;
}
// Rebuild every message from bounded action data. No saved quotes or scores are trusted.
function restore(data){
 if(!data||!Array.isArray(data.picks)||!Array.isArray(data.air)||data.picks.length>END||
    data.air.length>LIMIT||typeof data.dawn!=='boolean'||typeof data.finished!=='boolean')return null;
 const s=startGame();
 for(const k of data.picks)if(!choose(s,k))return null;
 if(data.dawn&&!advance(s))return null;
 let prev=0;
 for(const a of data.air){
   if(!a||!Number.isInteger(a.tick)||a.tick<prev||a.tick>tickOf(s)||a.tick<=a.id||!broadcast(s,a.id))return null;
   s.air.at(-1).tick=a.tick;prev=a.tick;
 }
 if(data.finished&&(!s.dawn||!advance(s)))return null;
 return s;
}
// Synchronous forwarding. Freeze a frontier before sending. Distinct paths are kept
// for attribution, but a single event can contribute at most once to each listener.
function pathsFrom(source,waves){
 const inbox=all.map(()=>[]);
 inbox[source].push([source]);
 let front=[[source]];
 for(let round=0;round<waves;round++){
   const next=[];
   for(const path of front)for(const dest of neighbours(path.at(-1))){
     if(!path.includes(dest)&&!inbox[dest].length)next.push(path.concat(dest));
   }
   for(const path of next)inbox[path.at(-1)].push(path);
   front=next;
 }
 return inbox;
}
const carriesText=path=>path.slice(1).every((id,j)=>people[path[j]].ferry===id);
function report(s,id,mode='live'){
 const source=nights[id].witness,option=story(s,id);
 const waves=mode==='alone'?0:Math.min(2,tickOf(s)-id);
 const air=mode==='live'?s.air.find(a=>a.id===id):null;
 const paths=pathsFrom(source,waves);
 return all.map(i=>{
   const via=paths[i],seen=source===i,heard=via.length>0;
   const original=heard&&(mode==='whole'||via.some(carriesText));
   const complete=original||!!air;
   const delivered=heard||!!air;
   const method=seen?'亲历':!delivered?'未收到':air&&!original?'原文广播':
     original?'信船原文':via.length===2?'两路转述':'短波摘录';
   const value=!delivered?0:(complete?option.full[i]:option.brief[i]);
   return {id,i,source,via,seen,heard,complete,original,method,value,
    corrected:!!air&&!original,air:air?.tick??null,arrived:!delivered?null:
      Math.min(heard?id+Math.max(1,via[0].length-1):Infinity,air?.tick??Infinity)};
 });
}
function inspect(s,mode='live'){
 const stories=s.picks.map((_,j)=>report(s,j,mode));
 const scores=all.map(i=>stories.reduce((v,row)=>v+row[i].value,0));
 const crew=all.filter(i=>vote(scores[i]));
 return {stories,scores,crew};
}
function preview(s,id){
 const tmp={...s,air:s.air.slice()};
 if(!broadcast(tmp,id))return null;
 return inspect(tmp);
}
function result(count){
 return [
 ['独守灯塔','四座岛都选择留守。你收起船旗，和守塔人一起值完这场雾。'],
 ['两个人的航线','一艘小艇在雾中贴近红帆号。今夜你们只能先护送最近的一船人。'],
 ['分守两岸','两位伙伴守着南北浮标。船队分批过湾，最后一船等到了天明。'],
 ['三灯开路','三束灯光连成一条路。驶过最后一段窄湾时，岸上也亮起了回应。'],
 ['四岛同航','四面船旗一齐升起。大雾封住了地平线，船头却总能看见下一盏灯。']
 ][count];
}

// Four full responses in people order. Only the shortwave neighbour and the
// opposite island can receive a clipping. Their replies use only that sentence.
const replies=[
 [
 ['我看见他们在甲板上烤火了。','我的面粉也在外海过了一夜。','回港那段没有灯，太险了。','总算把答应带回来的人带回来了。',
  '没灯了，运粮船怎么找港口？','没有塔灯，北岸三处暗礁就全靠猜了。'],
 ['在冷水里多等半个时辰，人会冻僵的。','人和粮都进了港。炉火不用停了。','让最近的船去救人，灯也没灭。','留着灯，总算没让粮船失约。',
  '我还不知道粮船到哪儿了。','海上的呼救很少有假的。']
 ],[
 ['哪能让落难的人空着肚子熬一夜？','十二个人，每人都有热的。','避风棚有吃的了，港口却得重新安排。','织工们等了三天，还是没等到。',
  '拆货是为了什么？我再等等消息。','我答应过织工，今晚一定有面包。'],
 ['有人领着去找余粮就好，还是太晚了。','两边总算都有得吃了。','为取余粮夜里绕暗礁，风险不小。','织工们收到了，一个没少。',
  '避风棚里的人怎么办？','订的那船货总算出发了。']
 ],[
 ['老渔人的竹篙比谁都熟悉那片浅滩。','药早点到，大家就能安稳吃饭了。','擦掉的漆就是警告，下回先把图补齐。','病人等的药赶上了。',
  '那段浅滩能掀翻小船。','拿别人的托付去冒险，我不放心。'],
 ['岛医接到了药，我就放心了。','剩下那些货可让大伙儿多等了一潮。','救急和避险都做到了。这条路记下来。','急用的送到了，别的约定还得往后挪。',
  '晚一潮，病人能等吗？','临时改道，怎么跟等药的人交代？']
 ],[
 ['码头工人不用顶着雨扛粮了。','明天大家的面包有着落了。','雨棚稳住了，新帆还得重做。','她自己递的剪刀。我陪她再缝一面。',
  '但愿那块布能派上用场。','风雨里拆帆，要怎么走船？'],
 ['渔人等到天黑也没等到接驳。','货舱保住了粮袋。','这场雨来得快，腾空船舱有用。','我答应她的启航日，一天都没差。',
  '帆交到了，粮袋呢？','看来这次风雨没有耽误出航。']
 ],[
 ['船都平安，鱼却没卖出去。','整整一船货，错过集市就是一天白忙。','核对新旧浮标只需一趟小艇。','说过要让大家平安回家，算是做到了。',
  '封了港，明早的集市怎么办？','连浮标是哪一座都没查过就封港？'],
 ['一路有人护送，心里踏实。','赶得上早市，大家就都能开张。','新旧浮标对上了，终于有了准信。','安全和赶集都顾到了，我再看看。',
  '我还在等赶集的消息。','连警报都不听，出事可就晚了。']
 ],[
 ['没落下一个人，这一刻值得等。','人齐了，卸粮可得抓紧了。','再迟一点就碰上涨潮。','又得让接船的人空等。',
  '船还在等，岸上是什么情况？','又改时间。码头的人该等到几时？'],
 ['那几户人多等的一夜也太长了。','粮食都进仓了，渡工也辛苦了。','在风变大前离港，稳妥。','约好的末班船，一刻也没差。',
  '准点离开，趁风小赶快回港吧。','说几点开就几点开，我认这个。']
 ]
];
function reaction(s,r){
 if(r.arrived===null)return '我这边还没听到消息。';
 const clipped=all.filter(i=>i!==r.source&&i!==people[r.source].ferry);
 const slot=r.complete?r.i:4+clipped.indexOf(r.i);
 return replies[r.id][s.picks[r.id]][slot];
}
