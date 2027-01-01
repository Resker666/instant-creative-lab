// Two letters share a clock. Before the coda, neither narrator receives
// the other side's data. Even shot boundaries are independent of outcomes.
const versions={crew:'出航篇',pair:'双屏合映',wait:'等灯篇'};
const marks=['风车','石拱'],bay=i=>names[i],direction=i=>i?'东':'西';
const crewView=r=>({n:r.n,k:r.k,v:r.v.slice(),ear:r.ear,call:r.call,go:r.go,spent:r.spent});
const waitView=r=>({n:r.n,y:r.y});
const notes=[
 ['风车转了一夜。','石拱下的浪，响了一夜。'],
 ['风车停了。我添了些灯油。','石拱挡住了半个月亮。'],
 ['风车的影子，落在我的帆上。','石拱底下，有谁在回答我？'],
 ['在风车旁，我把灯举高。','在石拱旁，我把灯举高。'],
 ['风车比我先听见了风。','潮水正在漫过石拱。'],
 ['数到风车转了第四十圈。','石拱里又传来一声回响。'],
 ['又到了风车亮灯的时候。','石拱上的星星，一颗一颗亮了。'],
 ['风车叶扫过了北极星。','我把船锚放在石拱旁。'],
 ['风车下的水，像一面镜子。','石拱边，信纸浸湿了。'],
 ['风车的轴，吱呀响着。','石拱下，海鸟都安静了。'],
 ['风车后面，天有些白了。','破晓前的石拱，只剩一道影子。'],
 ['最后一盏灯，留给风车。','最后一盏灯，留给石拱。']
];
const responses=['我的位置，写在信的背面。','我等过许多这样的夜。','把这张纸折成船吧。','愿风把灯送得远一点。','灯芯只剩半截了。','我们约好，见面就挥手。','你也看见我的灯了吗？','等一束从海上来的光。','信能送到，就好了。','别让火苗灭了。','灯油还够用一阵。','天亮时，请拆开这些信。'];
function bearing(a){
 const dest=bay(a.go);
 if(a.call!==null){
   const signal=(a.call===a.ear?'仍报':'改报')+direction(a.call);
   return '复听'+signal+'。'+(a.go!==a.call?'仍去':'去')+dest+'。';
 }
 if(a.go!==a.ear)return '听见了'+direction(a.ear)+'边，却驶向'+dest+'。';
 return ['我们驶向','我们赶往','船头转向','这一夜去'][a.n%4]+dest+'。';
}
function reports(a){
 const lights=a.k===0||a.k===10?'十塔报'+(a.k?'西':'东'):'西 '+a.k+' 灯，东 '+(10-a.k)+' 灯';
 return lights+'。阿橘报'+direction(a.ear)+'。';
}
function pairScene(r,extended){
 const a=crewView(r),b=waitView(r);
 const first={
   crew:{subject:a,kind:a.n%2?'towers':'booth',line:reports(a)},
   wait:{subject:b,kind:'shore',line:notes[b.n-1][b.y]}
 };
 const second={
   crew:{subject:a,kind:a.call!==null?'tape':['run','helm','run','scope'][a.n%4],line:bearing(a)},
   wait:{subject:b,kind:['reader','beacon','bottle','port'][b.n%4],line:extended?responses[b.n-1]:notes[b.n-1][b.y]}
 };
 return extended?[first,second]:[second];
}
function edit(record,pin=1,mode='pair'){
 const nights=record.nights,last=nights.at(-1),picked=nights[pin-1];
 if(!picked||!Object.hasOwn(versions,mode))throw Error('无效的视角或夜次');
 const shots=[];
 let frames=0;
 const add=(kind,len,scene={},n=0)=>{
   const s={kind,start:frames,end:frames+len,index:shots.length,n,...scene};
   if(s.crew)s.caption=mode==='pair'?'出航　'+s.crew.line+'\n等灯　'+s.wait.line:s[mode].line;
   shots.push(s);frames+=len;
 };
 add('title',36,{caption:''});
 add('oath',48,{
   crew:{kind:'booth',line:'每夜只搜一湾。听清了再走。'},
   wait:{kind:'reader',line:'每夜一艘船，留下一封信。'}
 });
 for(const r of nights){
   const long=[pin,7,9,last.n].includes(r.n);
   for(const scene of pairScene(r,long))add('cross',36,scene,r.n);
 }
 const reveal=frames;
 add('key',48,{caption:'风车在西湾。石拱在东湾。',picked});
 add('meet',60,{caption:'第 '+pin+' 夜，救援艇去了'+bay(picked.go)+'，船在'+bay(picked.y)+'。',picked});
 const reply=picked.hit?'那晚，你的灯和我的灯照在了一起。':'那晚你没看见我的灯。今天，信到了。';
 add('letter',48,{picked,caption:reply});
 add('ledger',72,{caption:'把 '+last.n+' 封信，和出航簿一一对上。'});
 const finished=last.n===12,passed=last.score>=record.limit;
 const end=!finished?'来信未完':last.found===12?'每盏灯都有回音':last.found===0?'未寄出的回信':passed?'天亮，归港':'灯火留到明天';
 const cost=last.spent*5;
 const line=!finished?'只拆到第 '+last.n+' 封。下一夜，等你写完。':
  '找到 '+last.found+' 艘，扣去 '+cost+' 分电费。'+(passed?(last.score===record.limit?'刚好达标。':'越过目标 '+(last.score-record.limit)+' 分。'):'距目标还差 '+(record.limit-last.score)+' 分。');
 add('end',54,{caption:line});
 return {mode,record,pin,shots,frames,reveal,end};
}
const atFrame=(film,f)=>film.shots.find(s=>f>=s.start&&f<s.end)??film.shots.at(-1);
function srt(film){
 const stamp=f=>'00:'+clock(f)+','+String(Math.round(f%FPS*1000/FPS)).padStart(3,'0');
 return film.shots.filter(s=>s.caption).map((s,i)=>[i+1,stamp(s.start)+' --> '+stamp(s.end),
   (s.n?'第 '+digits2(s.n)+' 夜　':'')+s.caption,''].join('\n')).join('\n');
}
