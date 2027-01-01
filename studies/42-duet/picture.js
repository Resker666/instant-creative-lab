function paintCover(a,p,t,half){
 const d=a?1:-1,h=a?0:2,mid=half?240:a?175:305;
 sky(h,t,30*p*d,mid+66*d,a?99:65);
 waves(t,d*22*p,165,9);
 if(a)cliff(mid+84-p*14,171,.78,t,0);
 else shoreSign(1,mid-72+10*p,164,.88,t);
 hull(mid+d*(half?70:107)-d*14*p,193,.6,a,t,.6,!a);
 railing(t,198,a);
 if(a)cutterCat(mid-26+4*p,140,1.32+.07*p,t);
 else rabbit(mid+22-5*p,148,1.22+.06*p,t);
 for(let j=0;j<27;j++){
   const x=(j*193+18*t)%488,y=(288+j*53-(13*t)%286)%286;
   if(j%4===0)halo(x,y,7,a?'#ffb9479d':'#69ffd48c');
   dot(x,y,a?cream:jade,j%4===0?2:1);
 }
}
function outbound(a,p,t,kind,half){
 if(kind==='towers'){
   if(!half){towerView(a,p,t);return}
   sky(a.n%2?1:2,t,25*p,267);waves(t,30*p,161,9);
   for(let i=0;i<10;i++){
     const x=158+42*(i%5)-5*p,y=133+62*Math.floor(i/5)+Math.cos(i*5)*6,v=a.v[i];
     oval(x,y,16,5,ink);poly([[x,y-42],[x+(v?37:-37),y-50],[x+(v?37:-37),y-38]],mist[v]);
     scaled(x,y-2,.95,false,()=>fullTower(0,0,v,t));
     rect(x-8,y+9,16,1,beam[v]);
   }
   return;
 }
 if(kind==='booth'||kind==='tape'){
   if(half){
     ctx.save();ctx.translate(kind==='tape'?(a.ear? -72:72):(a?.ear?-64:64),0);
     studioView(a,p,t,kind==='booth'?(a?'bridge':'duty'):kind);ctx.restore();
   }else studioView(a,p,t,kind==='booth'?(a?'bridge':'duty'):kind);
   return;
 }
 const d=a.go?1:-1,drift=(p-.5)*d;
 sky([0,1,3,4,0,1][a.n%6],t,drift*82,240+d*61,77);
 cliff(240-85*d-drift*31,171,.79,t,a.go);waves(t,drift*54,172,8);
 if(kind==='helm'){
   railing(t,193,true);cutterCat(240-24*d+drift*24,123,1.44+.12*ease(p),t);
 }else{
   hull(240+d*(half?96:216)*(ease(p)-.49),196,kind==='scope'?.9:1.26,!!a.go,t,1);
   waves(t,drift*142,213,5);
   if(kind==='scope'){
     ctx.strokeStyle='#061628';ctx.lineWidth=160;
     ctx.beginPath();ctx.arc(240,132,182,0,TAU);ctx.stroke();
     for(let i=-4;i<=4;i++){
       rect(240+i*19,133,1,i%2?5:10,'#0e243d');
       rect(235,133+i*19,i%2?5:10,1,'#0e243d');
     }
   }
 }
 if(a.n%6===2)rain(t);
}
function waiting(b,p,t,kind,half){
 const n=b?.n??1,y=b?.y??0;
 const pan=Math.round((p-.5)*42),near=kind==='reader'||kind==='beacon',z=[2,1,3,2,1,0][n%6];
 sky(z,t,-pan,half?288:375,67);waves(t,pan,159,10);
 const u=near?(half?177:115):kind==='shore'?197:242;
 shoreSign(y,u+pan*.54,166,(near?.77:1.13)+.05*p,t);
 if(kind==='shore'){
   hull(296-35*p,201,1.02,false,t,.1,true);waves(t,pan,213,5);
 }else if(near){
   railing(t,199,false);
   rabbit(half?269+pan*.4:286+pan,134,1.11+.15*ease(p),t,n-1,kind==='reader');
 }else if(kind==='bottle'){
   for(let j=0;j<3;j++)paperShip(212+j*80-86*p,190+j%2*24,.8+j*.2,t+j*4);
 }else{
   // The brass porthole rocks with the deck.
   const x=240+4*Math.cos(t*1.7),h=124+4*Math.sin(t*1.7);
   for(const [r,w,c] of [[198,194,ink],[103,17,'#874e42'],[98,6,brass],[93,5,ink]]){
     ctx.beginPath();ctx.arc(x,h,r,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
   }
   for(let i=0;i<16;i++)dot(x+104*Math.cos(i*TAU/16),h+104*Math.sin(i*TAU/16),cream,3);
   lantern(301+4*Math.cos(t*2),178,t,1.51);paperShip(213+pan,197,1,t);
 }
 if(z===3)rain(t);
}
function exposure(s,t,p,mode){
 const half=mode==='pair';
 for(const a of [true,false]){
   if(!half&&(mode==='crew')!==a)continue;
   const side=s[a?'crew':'wait'];
   ctx.save();
   if(half){
     ctx.beginPath();ctx.rect(a?0:240,0,240,270);ctx.clip();
     ctx.translate(a?-120:120,0);
   }
   if(s.kind==='title')paintCover(a,p,t,half);
   else (a?outbound:waiting)(side.subject,p,t,side.kind,half);
   ctx.restore();
 }
 if(half){
   rect(239,0,2,270,ink);
   const m=23+Math.round(216*p);
   rect(239,m-19,2,38,cream);halo(240,m,17,'#ffe49c7e');
 }
}
function chart(s,t,p){
 const r=s.picked,travel=s.kind==='meet',q=travel?ease(Math.min(1,p*1.62)):0;
 sky(1,t,p*17,242,51);waves(t,p*18,162,9);
 for(const e of sides)shoreSign(e,e?390:90,157,.96,t);
 if(!travel){
   for(const e of sides)paperShip((e?398:82)+(e?1:-1)*p*19,193,1.2,t);
   return;
 }
 const boat=r.y?366:114;
 const sign=r.go?1:-1,cutter=240+sign*q*(r.hit?68:125);
 hull(boat,181,.67,!r.y,t,.15,true);
 hull(cutter,210,.87,!!r.go,t,1-q*.84);
 if(q>.8){
   const x=r.hit?boat:boat+16*Math.cos(t*2);
   halo(x,134,39,'#ffd25b88');
   if(r.hit)line(cutter+sign*39,197,boat-sign*29,173,ivory);
   else for(let i=0;i<4;i++)dot(x,122+i*5,ivory,2);
 }
 waves(t,p*23,221,4);
}
function delivery(r,t,p){
 sky(r.hit?0:2,t,34*p,241,72);
 waves(t,13*p,161,9);
 shoreSign(r.y,239,169,.79,t);
 const bob=2*Math.sin(2*t);
 railing(t,196,false);
 scaled(89-6*p,129+bob,1.27,true,()=>keeper(0,0,t));
 rabbit(384+7*p,139-bob,1.13,t,r.n-1,true);
 const x=346-218*ease(p);
 paperShip(x,201-19*Math.sin(Math.PI*p),1.4,t);
 halo(x,184-19*Math.sin(Math.PI*p),47,'#ffb74c96');
 for(let i=0;i<15;i++){
   const v=(i*7+t*12)%50;
   dot(x+v,194-v+7*Math.sin(v),cream,2);
 }
}
function afterword(film,t,p,z){
 const last=film.record.nights.at(-1),day=last.n===12&&last.score>=film.record.limit;
 sky(day?0:2,t,p*45-20,326,day?109:58);waves(t,12*p,161,10);
 shoreSign(0,64+p*15,166,.86,t);shoreSign(1,430-p*15,166,.89,t);
 if(z==='ledger'){rect(0,0,480,270,'#081530c7');return}
 for(let i=0;i<last.n;i++){
   const r=film.record.nights[i],x=26+37*i+9*p,y=191+(i%3)*12;
   if(r.hit)halo(x,y-9,26,'#ffda699f');
   paperShip(x,y,.54,t+i);
 }
}
function shade(y,bottom=true){
 const g=ctx.createLinearGradient(0,y,0,bottom?540:0);
 g.addColorStop(0,'#08112200');g.addColorStop(1,bottom?'#030c1efc':'#050c20bf');
 rect(0,bottom?y:0,960,bottom?540-y:y,g);
}
function letter(x,y,text,size,col=ivory,serif=true,max=896){
 type(x,y,text,Math.min(size,Math.floor(max/text.length)),col,'center',serif);
}
function subtitles(s,film,cc){
 const half=film.mode==='pair';
 if(s.kind==='title'){
   shade(311);
   const main=film.mode==='crew'?'出 航 记':film.mode==='wait'?'等 灯 人':'隔 海 的 灯';
   letter(480,445,main,84);
   letter(480,504,half?'一 本 出 航 簿　 ·　 一 叠 海 上 来 信':'隔 海 的 灯　 /　 '+versions[film.mode],24,salt,false);
   return;
 }
 if(s.crew){
   shade(116,false);
   const d=s.n?'第 '+digits2(s.n)+' 夜':'序 章';
   for(const a of [true,false]){
     if(!half&&(film.mode==='crew')!==a)continue;
     const col=a?honey:aqua,x=half?(a?240:720):480;
     letter(x,54,(a?'出 航':'等 灯')+'　 /　 '+d,24,col,false);
   }
   if(cc){
     shade(386);
     if(half){
       letter(240,489,s.crew.line,30,cream,true,441);
       letter(720,489,s.wait.line,30,'#cbfff6',true,441);
     }else letter(480,489,s.caption,37);
   }
   return;
 }
 if(s.kind==='letter'){shade(119,false);letter(480,60,'第 '+digits2(s.picked.n)+' 封 信',26,cream,false)}
 if(s.kind==='key'||s.kind==='meet'){
   shade(120,false);
   letter(480,53,s.kind==='key'?'黎 明 拆 信':'回 到 第 '+digits2(s.picked.n)+' 夜',26,cream,false);
   letter(175,127,'西 湾',33,honey);letter(785,127,'东 湾',33,aqua);
   if(s.kind==='meet')letter(480,276,s.picked.hit?'会 合':'错 过',49);
 }
 if(s.kind==='ledger'){
   letter(480,80,'灯 与 航 线',44);
   letter(480,131,'上行是救援艇的航向，下行是来信的位置',25,salt,false);
   const w=Math.min(70,836/film.record.nights.length);
   const left=480-w*(film.record.nights.length-1)/2;
   for(const r of film.record.nights){
     const x=left+(r.n-1)*w;
     rect(x-31,168,63,244,r.n===film.pin?'#ffe7b835':'#071324c9');
     letter(x,205,digits2(r.n),26,r.n===film.pin?cream:'#9baecb',false);
     letter(x,268,direction(r.go),32,honey);letter(x,324,direction(r.y),32,aqua);
     if(r.hit){oval(x,372,13,13,ivory);oval(x,372,8,8,ink)}
     else{line(x-10,362,x+10,382,peach,3);line(x+10,362,x-10,382,peach,3)}
   }
 }
 if(s.kind==='end'){
   const r=film.record.nights.at(-1);
   shade(351,false);
   letter(480,140,film.end,69);
   letter(480,207,r.n+' 夜　·　会合 '+r.found+' 次　·　复听 '+r.spent+' 次',29,cream,false);
   letter(480,280,r.score+'  /  '+film.record.limit+' 分',41,honey,false);
 }
 if(cc){shade(396);letter(480,493,s.caption,34)}
}
function render(canvas,film,f,captions=true){
 f=Math.max(0,Math.min(film.frames-1,Math.floor(f)));
 const s=atFrame(film,f),p=(f-s.start)/(s.end-s.start-1),t=f/FPS;
 useCanvas(ocean);
 if(f<film.reveal)exposure(s,t,p,film.mode);
 else if(s.kind==='letter')delivery(s.picked,t,p);
 else if(s.picked)chart(s,t,p);
 else afterword(film,t,p,s.kind);
 useCanvas(canvas);ctx.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
 ctx.drawImage(ocean,0,0,WIDTH,HEIGHT);
 subtitles(s,film,captions);
 if(s.index&&f-s.start<3)rect(0,0,960,540,'rgba(4,9,26,'+(.33-.14*(f-s.start))+')');
 return s;
}
