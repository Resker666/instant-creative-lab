// A frame-accurate edit. The raw game never supplies HTML or dialogue.
const FPS=12,WIDTH=960,HEIGHT=540;
const clock=(f,exact=false)=>{
 const sec=Math.floor(f/FPS),pad=v=>String(v).padStart(2,'0');
 return pad(Math.floor(sec/60))+':'+pad(sec%60)+(exact?'.'+pad(f%FPS):'');
};
const digits2=i=>String(i).padStart(2,'0');
const bit=v=>valid(v,0,1);
function fromGame(data){
 const fail=msg=>{throw Error(msg)};
 if(data?.version!==1||!valid(data.limit,0,1200)||!validOrders(data.orders)||typeof data.pending!=='boolean'||
    !data.q||!Object.keys(q).every(k=>data.q[k]===q[k])||!Array.isArray(data.game?.log)||
    data.game.log.length!==data.orders.length)fail('请选择第 40 轮《阿橘的千分夜》导出的 JSON 战报。');
 const records=data.game.log;
 if(!records.length)fail('还没有结算的夜晚。请先完成一次搜救。');
 if(data.pending&&records.length===12)fail('末夜已经结束，不能再有待结算的电费。');
 let found=0,spent=0;
 const nights=records.map((r,j)=>{
   const [buy,go]=data.orders[j],bad=()=>fail('第 '+(j+1)+' 夜的报告、选择或得分不一致。');
   if(!r||!bit(r.y)||r.chosen!==go||r.bought!==!!buy||!Array.isArray(r.v)||r.v.length!==10||
     !r.v.every(bit)||!bit(r.a?.ear)||r.a.k!==10-sum(r.v)||r.t!==12-j||
     r.h!==found||r.b!==3-spent||r.call!==(buy?r.actual:null)||!bit(r.actual)||
     typeof r.copied!=='boolean'||r.copied&&r.actual!==r.a.ear)bad();
   spent+=buy;found+=+(go===r.y);
   const score=found*100-5*spent;
   if(spent>3||r.own?.score!==score||r.own?.found!==found||r.own?.uses!==spent)bad();
   return {n:j+1,go,y:r.y,ear:r.a.ear,k:r.a.k,v:r.v.slice(),call:r.call,
    echo:buy?r.copied:null,hit:go===r.y,score,found,spent};
 });
 const own=data.game.own;
 if(spent+(+data.pending)>3||own?.uses!==spent+(+data.pending)||own?.found!==found||
   own?.score!==100*found-5*own.uses)fail('终局统计与逐夜记录不符。');
 return {limit:data.limit,nights,pending:data.pending};
}
function demo(b,L,i){
 const model=plan(L),orders=auto(model,b,i);
 return fromGame({version:1,limit:L,orders,pending:false,q,game:play(model,b,orders)});
}
const examples=[demo(marathon,1090,3),demo(example,1000,2),demo(example,995,0)];
const kindTitles={title:'海上片头',duty:'接班',signals:'塔灯',bridge:'听潮亭',tape:'复听',route:'航海图',
 search:'巡航',rescue:'会合',miss:'空湾',end:'尾声'};
const bay=v=>names[v],shortBay=v=>v?'东':'西';
const westLine=r=>r.k===0||r.k===10?'十座灯塔都指向'+bay(+(r.k===0)):'西湾亮了 '+r.k+' 盏灯，东湾亮了 '+(10-r.k)+' 盏';
const fee=r=>r.call===null?0:5;
function rankNight(r,L,last){
 const before=r.score-(r.hit?100:0)+fee(r);
 return (r.n===last?120:0)+(r.n===1?42:0)+(r.call!==null?55:0)+
   (r.call!==null&&r.call!==r.ear?20:0)+(!r.hit?26:0)+(before<L&&r.score>=L?35:0)+
   ((r.k===0||r.k===10)&&r.ear!==+(r.k===0)?13:0);
}
function ending(record){
 const r=record.nights.at(-1),L=record.limit;
 if(r.n<12)return {name:'未完的航程',line:'先把第 '+r.n+' 夜记下来。下一页，等你回来。',mood:'open'};
 if(r.score===L)return {name:'恰好抵达',line:'一分不多，一分不少。我们刚好过线。',mood:'exact'};
 if(r.score>L)return {name:'天亮以前',line:'越过目标 '+(r.score-L)+' 分。北岬的灯，可以熄了。',mood:'above'};
 if(r.score+5*r.spent>=L)return {name:'差在那张券',line:'付完 '+r.spent*5+' 分电费，还差 '+(L-r.score)+' 分。',mood:'cost'};
 return {name:'灯还亮着',line:'离目标还差 '+(L-r.score)+' 分。天亮了，我们回港。',mood:'below'};
}
function makeFilm(record,short=false,pin=0){
 const shots=[],nights=record.nights,last=nights.length,L=record.limit;
 const ranked=nights.slice().sort((a,b)=>rankNight(b,L,last)-rankNight(a,L,last)||a.n-b.n);
 const focus=pin||ranked.find(r=>r.call!==null&&r.ear!==r.call)?.n||ranked.find(r=>!r.hit)?.n||last;
 const chosen=new Set([1,last,focus,...nights.filter(r=>r.call!==null).map(r=>r.n)]);
 for(const r of ranked)if(chosen.size<6)chosen.add(r.n);
 const important=new Set([1,last,focus,...nights.filter(x=>x.call!==null).map(x=>x.n)]);
 let frames=0;
 function add(kind,duration,r,caption){
   shots.push({kind,start:frames,end:frames+duration,n:r?.n??0,caption,index:shots.length});
   frames+=duration;
 }
 add('title',42,null,'');
 add('duty',39,null,'十二夜，三张复听券。目标是 '+L+' 分。');
 for(const r of nights){
   if(short&&!chosen.has(r.n))continue;
   const n=r.n,hero=important.has(n),paid=r.call!==null;
   const c=bay(r.go),dest=bay(r.y),ear=shortBay(r.ear);
   if(hero){
     const type=paid&&r.n!==1&&n!==last?'bridge':'signals';
     const again=nights.slice(0,n-1).reverse().find(a=>a.k===r.k&&a.ear===r.ear);
     const report=again&&!again.hit&&(r.k===0||r.k===10)?'又是十塔报'+(r.k?'西':'东')+'，阿橘报'+ear+'。上回扑了空。':westLine(r)+'。阿橘报'+ear+'。';
     add(type,34,r,report);
     if(paid){
       const message=r.echo?'旧声回放，还是'+ear+'湾。':r.ear===r.call?'新声也报'+ear+'湾。':'新声改报'+bay(r.call)+'。';
       add('tape',32,r,'用掉第 '+r.spent+' 张券。'+message);
     }
     if(!short||n===focus){
       const line=r.go!==(r.call??r.ear)?'我们没跟着声音走，船头转向'+c+'。':
        r.go===r.ear&&r.k===(r.go?10:0)?'十座塔在另一头。我们还是去了'+c+'。':
        r.n===12?'最后这一程，驶向'+c+'。':
        paid&&r.call!==r.ear&&n===focus?'调转船头，去'+c+'。':
        paid&&r.call!==r.ear?'这回，跟着新声音去'+c+'。':'航向'+c+'。';
       add(n===focus?'search':'route',28,r,line);
     }
   }
   const good=[
    '在'+c+'，我们找到了第 '+r.found+' 艘船。',
    c+'传来回信。第 '+r.found+' 艘，找到了。',
    '第 '+r.found+' 艘船，在'+c+'等到了我们。',
    c+'，接到第 '+r.found+' 艘船。'
   ];
   const gap=L-r.score,remaining=12-n;
   let line=r.hit?good[(n-1)%good.length]:'我们去了'+c+'，船却在'+dest+'。';
   if(r.hit){
     if(r.n===12&&gap===0)line=c+'的灯亮了。刚好 '+r.score+' 分。';
     else if(n===11&&gap>0&&gap<=100)line=c+'找到一艘。最后一夜，还差 '+gap+' 分。';
     else if(n===11&&gap===0)line=c+'这艘船，让我们提前摸到了分数线。';
     else if(n===1)line='第一夜，'+c+'就有了回音。';
     else if(r.found===1)line='终于，在'+c+'找到了第一艘船。';
     else if(paid&&r.call!==r.ear&&r.go===r.call)line=n===focus?c+'有人回应了。还剩 '+(3-r.spent)+' 张券。':'这张券没白花。船真的在'+c+'。';
     else if(n===6)line='航程过半。算上'+c+'这艘，共 '+r.found+' 艘。';
     else if(gap===100*remaining)line=c+'接到一艘。余下的每一夜都得搜对。';
     else if(gap===100*remaining-5&&remaining>1&&r.spent<3)line=c+'又找到一艘。只够再扣 5 分。';
     else if(nights[n-2].go===r.go&&nights[n-2].hit)line='还是'+c+'。第 '+r.found+' 艘船也平安了。';
   }
   const kind=!r.hit?'miss':hero||n%3===0?'rescue':n%3===1?'route':'search';
   add(kind,(hero?36:31)+(n===focus?8:0),r,line);
 }
 const end=ending(record);
 add('end',60,null,end.line);
 return {record,short,pin,focus,shots,frames,end};
}
function atFrame(film,f){
 return film.shots.find(s=>f>=s.start&&f<s.end)??film.shots.at(-1);
}
const isResult=(film,s)=>s.n>0&&s.n!==film.shots[s.index+1]?.n;
function srt(film){
 const stamp=f=>'00:'+clock(f)+','+String(Math.round(f%FPS*1000/FPS)).padStart(3,'0');
 return film.shots.filter(s=>s.caption).map((s,j)=>[j+1,stamp(s.start)+' --> '+stamp(s.end),
    (s.n?'第 '+s.n+' 夜　':'')+s.caption,''].join('\n')).join('\n');
}
