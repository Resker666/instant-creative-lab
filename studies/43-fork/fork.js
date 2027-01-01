// The only authorable state is a prefix of three bearings and one tape use.
// Each new timeline is reconstructed from this small immutable history.
const FPS=12,WIDTH=960,HEIGHT=540;
const sum=values=>values.reduce((a,b)=>a+b,0);
const digits=n=>String(n).padStart(2,'0');
const clock=f=>digits(Math.floor(f/(60*FPS)))+':'+digits(Math.floor(f/FPS)%60);
const bay=['西湾','东湾'],crew=['小满','阿墨'],job=['灯匠','报务员'];
const chapters=['序幕','两座栈桥','雾中的邮船','末班渡轮','破晓'];
const worlds=Object.freeze({mail:0,ferry:1});
const endNames=['等下一潮','岸上的灯','迟到的信','满海星光'];
const endLines=[
 '阿橘留下一盏灯，等渡轮，也等那袋信。',
 '纸船赶上了潮水。另一盏灯，还在避风港。',
 '人都到齐了。我们把空白的纸折成了船。',
 '三个人，把孩子们的愿望一艘艘放进海里。'
];
const blank=()=>({path:[],tape:0});
const tag=r=>r.path.join('')+'-'+r.tape;
const complete=r=>r.path.length===3;
function cleanRoute(raw,full=false){
 if(!raw||!Array.isArray(raw.path)||raw.path.length>3||full&&!complete(raw)||
    !raw.path.every(i=>i===0||i===1)||![0,2,3].includes(raw.tape)||raw.tape>raw.path.length+(full?0:1))
    throw Error('航程记录不完整或复听时点无效。');
 return {path:raw.path.slice(),tape:raw.tape};
}
function decide(raw,side){
 const r=cleanRoute(raw);
 if(complete(r)||![0,1].includes(side))throw Error('此处无法选湾。');
 return {...r,path:[...r.path,side]};
}
function listen(raw){
 const r=cleanRoute(raw);
 if(r.tape||![1,2].includes(r.path.length))throw Error('此处无法复听。');
 return {...r,tape:r.path.length+1};
}
function rewind(raw,n){
 const r=cleanRoute(raw);
 if(![1,2,3].includes(n)||n>r.path.length+1)throw Error('尚未到达这一幕。');
 return {path:r.path.slice(0,n-1),tape:r.tape<n?r.tape:0};
}
function opposite(raw,n){
 const r=cleanRoute(raw,true);
 if(![1,2,3].includes(n))throw Error('请选择要改写的幕次。');
 r.path[n-1]^=1;
 return r;
}
function splitAt(a,b){
 for(let n=1;n<=3;n++)if(a.path[n-1]!==b.path[n-1]||(a.tape===n)!==(b.tape===n))return n;
 return 0;
}
const outcome=r=>+(r.path[1]===worlds.mail)+2*(r.path[2]===worlds.ferry);
const compass=d=>d?'东':'西';
const itinerary=r=>r.path.map((d,i)=>(r.tape===i+1?'听·':'')+(i?compass(d):crew[d])).join(' → ');
function collection(raw){
 if(raw?.format!=='cape-fork-1'||!Array.isArray(raw.routes)||raw.routes.length<1||raw.routes.length>24)
   throw Error('请选择《如果那夜》的故事集 JSON。');
 const list=raw.routes.map(r=>cleanRoute(r,true));
 if(new Set(list.map(tag)).size!==list.length)throw Error('故事集有重复的航程。');
 return list;
}
function buildScenes(raw){
 const r=cleanRoute(raw),[first,mail,ferry]=r.path,other=1-first;
 const pages=[];
 function add(kind,n,len,line,info={}){
   pages.push({kind,n,len,line,...info});
 }
 add('title',0,36,'');
 add('festival',0,45,'天亮前，北岬的孩子要把心愿放进海里。');
 add('piers',1,42,'潮水只够靠一次岸。另一人搭末班渡轮。');
 if(first===undefined)return pages;
 add('pickup',1,39,first?'阿墨带着电台，从东湾跳上船。':'小满在西湾上船，把铜灯挂上船头。',{first});
 add('radio',2,42,first?'电台里传来求救。邮船带着孩子们的信。':'灯一亮，雾里露出邮船的红帆。',{first});
 add('fog',2,44,first?'阿墨听见了东边的笛声。那是回音吗？':'小满看见风车下闪过一角红帆。',{first});
 if(r.tape===2)add('tape',2,39,'滤掉回声，邮船喊着「西湾，风车下！」',{nCall:0});
 else if(mail!==undefined)add('compass',2,39,'阿橘没动磁带，把航针拨向'+bay[mail]+'。',{go:mail});
 if(mail===undefined)return pages;
 const got=mail===worlds.mail;
 add('sail',2,35,'驶向'+bay[mail]+'，雾越来越浓。',{go:mail,first});
 add('parcel',2,44,got?'西湾的邮船靠了过来。信，一封也没湿。':'东湾只有回声。邮船在西湾等下一潮。',{got,first});
 add('ferry',3,44,crew[other]+'搭的末班渡轮，在雾里迷了航。',{other});
 const clue=got?'邮船船长说，渡轮刚从东湾石拱下经过。':
   first?'阿墨听见小满敲了两下灯罩，声音从石拱传来。':'小满看见一簇蓝光。阿墨的信号，还是星星？';
 add('signal',3,48,clue,{first,got});
 if(r.tape===3)add('tape',3,39,'磁带转完了。渡轮报出「东湾，石拱下！」',{nCall:1});
 else if(ferry!==undefined)add('compass',3,39,'阿橘转舵，向'+bay[ferry]+'发出灯号。',{go:ferry});
 if(ferry===undefined)return pages;
 const met=ferry===worlds.ferry,end=outcome(r);
 add('sail',3,35,'去'+bay[ferry]+'接'+crew[other]+'。潮水就快退了。',{go:ferry,first});
 add('reunion',3,44,met?'两盏灯在东湾交会。'+crew[other]+'赶上了！':'西湾空着。'+crew[other]+'随渡轮停在东湾避风。',{other,met});
 add('dawn',4,51,endLines[end],{first,got,met,end});
 const word=got?'愿望信抵达':'愿望信留在西湾';
 add('ending',4,55,word+'，'+(met?'三人一起看日出。':crew[other]+'在东湾等下一班船。'),{first,got,met,end});
 return pages;
}
function filmFor(raw,against=null){
 const a=cleanRoute(raw,!!against),b=against?cleanRoute(against,true):null;
 const left=buildScenes(a),right=b?buildScenes(b):null;
 let frames=0;
 const shots=left.map((page,index)=>{
   const alt=right?.[index]??null;
   if(alt&&(alt.n!==page.n||alt.len!==page.len))throw Error('时间线不一致。');
   const caption=!alt||page.line===alt.line?page.line:'甲　'+page.line+'\n乙　'+alt.line;
   const s={page,alt,n:page.n,index,start:frames,end:frames+page.len,caption};
   frames=s.end;return s;
 });
 return {a,b,shots,frames};
}
const atFrame=(f,i)=>f.shots.find(s=>i>=s.start&&i<s.end)??f.shots.at(-1);
function srt(film){
 const stamp=f=>'00:'+clock(f)+','+String(Math.round(f%FPS*1000/FPS)).padStart(3,'0');
 return film.shots.filter(s=>s.caption).map((s,i)=>[i+1,stamp(s.start)+' --> '+stamp(s.end),s.caption,''].join('\n')).join('\n');
}
const demoA={path:[0,0,1],tape:3},demoB=opposite(demoA,2);
