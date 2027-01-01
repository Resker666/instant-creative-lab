function fogBank(t,strength=1){
 for(let j=0;j<20;j++){
   const x=(j*209+t*(10+j%4*5))%703-103,y=104+j*7;
   oval(x,y,70+j*3,6+j%4*5,'rgba(190,218,239,'+strength*(.036+(j%4)*.017)+')');
 }
}
function seaScene(z,t,p,sun=337){
 sky(z,t,p*46-23,sun,z===0||z===4?87:62);
 waves(t,p*49,162,9);
}
function tableau(s,p,t,half){
 const k=s.kind;
 if(k==='title'){
   seaScene(0,t,p,295);
   cliff(387-12*p,163,.97,t);
   lights(t,23);pennants(t);
   hull(128+92*p,210,.83,true,t,.58);
   for(let j=0;j<5;j++)letterBoat(3+j*66+p*23,220+j%2*19,.56+j*.12,t+j);
   railing(t,216,true);
   cutterCat(360+p*8,147,1.48+p*.11,t);
   lantern(451,196,t,1.32);
   return;
 }
 if(k==='festival'){
   seaScene(1,t,p,170);cliff(378-18*p,169,.95,t);lights(t,25);
   for(let j=0;j<9;j++)letterBoat(57*j+15*p,184+(j%3)*18,.63+j%3*.28,t+j);
   pennants(t);
   return;
 }
 if(k==='piers'){
   seaScene(2,t,p,233);
   shoreSign(0,57,164,.92,t);shoreSign(1,419,163,1,t);
   hull(210+42*ease(p),194,.77,true,t,.55);deck(210,t);
   guest(0,111-6*p,127,1.12,t);guest(1,371+6*p,125,1.12,t);
   return;
 }
 if(k==='tape'){tapeDeck(t,p,s.nCall);return}
 if(k==='compass'){compassFace(t,p,s.go);return}
 if(k==='pickup'||k==='radio'){
   seaScene(k==='pickup'?0:1,t,p,k==='pickup'?163:323);
   const d=s.first?1:-1;
   shoreSign(s.first,240+d*(half?82:146)-p*16,165,.83,t);
   railing(t,197,false);
   if(k==='pickup'){
     guest(s.first,240+42*d*(1-ease(p)),131,1.16+.19*p,t);
   }else{
     cutterCat(half?183:141,128,half?.94:1.12,t);
     guest(s.first,half?293:325,135,half?1.02:1.18,t);
     fogBank(t,.43);
   }
   return;
 }
 if(k==='signal'||k==='fog'){
   const light=k==='fog'?!s.first:s.got;
   seaScene(3,t,p,half?255:286);
   if(k==='fog'){
     shoreSign(0,half?189:98,163,.91,t);shoreSign(1,half?311:409,163,.91,t);
     if(!s.first){
       const x=(half?188:101)+p*15;
       poly([[x,161],[x+3,127],[x+19,156]],rust);
     }
   }else{
     shoreSign(1,half?306:368,170,1.14,t);
     const x=half?289:354;
     if(Math.cos(t*7)>.14){halo(x,157,26,'#59e6ffb3');dot(x-3,154,aqua,6)}
   }
   fogBank(t,1.6);railing(t,208,true);
   if(k==='signal'&&s.got){
     hull(half?207:153,202,1.09,true,t,.09,true);lantern(half?158:68,177,t,1.3);
   }else if(light){
     lantern(half?250:300,167,t,2.11);
     poly([[250,167],[15,84],[34,193]],'#ffdb7f33');
   }else if(s.first)transceiver(half?201:123,169,t,2.13);
   else cutterCat(half?187:137,144,.95,t);
   if(k==='fog')rain(t);
   return;
 }
 if(k==='ferry'){
   seaScene(1,t,p,half?303:350);fogBank(t);
   railing(t,205,false);guest(s.other,235-16*p,127,1.12+.19*p,t);
   rain(t);return;
 }
 if(k==='sail'){
   const d=s.go?1:-1;
   seaScene(s.n===2?3:2,t,p,240+69*d);
   shoreSign(s.go,240+d*(half?87:169)-d*18*p,168,.94,t);
   hull(240+((ease(p)-.53)*d*(half?109:224)),201,half?.94:1.28,!!s.go,t,1-.56*p);
   waves(t,144*p,215,4);fogBank(t,.85);if(s.n===2)rain(t);
   return;
 }
 if(k==='parcel'||k==='reunion'){
   const post=k==='parcel',hit=post?s.got:s.met,side=post?0:1,d=side?1:-1;
   seaScene(hit?2:1,t,p,240-62*d);
   shoreSign(hit?side:1-side,240+d*(hit?1:-1)*(half?56:141),161,.98,t);
   if(hit){
     hull(240+d*(half?65:122)-d*13*p,186,.77,!side,t,.1,true);
     hull(240-d*(half?80:134)+d*32*p,206,.99,!!side,t,.45);
     if(post){
       const x=240+d*47*(1-ease(p)*2),y=150-34*Math.sin(p*Math.PI);
       scaled(x,y,1,false,()=>{
         ctx.rotate(.22-.4*p);
         rect(-30,-20,60,38,ink);rect(-28,-18,56,34,cream);
         line(-28,-16,0,2,coppermine,2);line(0,2,26,-16,coppermine,2);
         oval(0,2,6,6,rust);dot(-2,0,honey,4);
       });
       halo(x,y,46,'#ffdd8094');
     }else{
       guest(s.other,240-23*ease(p),130,.97+.12*p,t);
       railing(t,211,false);
     }
   }else{
     hull(240+d*(half?64:145)*(1-p),204,1.01,!side,t,.41);
     fogBank(t,1);rain(t);
   }
   return;
 }
 if(k==='dawn'||k==='ending'){
   seaScene([1,2,0,4][s.end],t,p,241);
   cliff(half?327:409,169,.75,t);
   if(s.got)lights(t,19);
   if(k==='dawn'){
     const gap=half?71:115,scale=half?.83:1.17;
     const x=s.met?240:240+gap*.49;
     deck(211,t);
     cutterCat(x,133,scale,t);
     guest(s.first,x-gap,136,scale,t,s.got);
     if(s.met)guest(1-s.first,x+gap,136,scale,t,true);
     else lantern(x+gap*.77,179,t,1.29);
     if(s.got||s.met)for(let i=0;i<5;i++)letterBoat(120+i*61+12*p,222+(i%2)*12,.56,t+i,s.got);
   }else{
     hull(238+35*p,196,.78,true,t,.32);
     if(s.got||s.met)for(let j=0;j<11;j++){
       letterBoat(10+44*j+8*p,206+19*(j%2),.55+.25*(j%3),t+j,s.got);
     }
     if(!s.met)lantern(half?157:64,193,t,1.43);
   }
 }
}
function titleText(){
 const g=ctx.createLinearGradient(0,0,662,0);
 g.addColorStop(0,'#100f27cb');g.addColorStop(.66,'#1f142e73');g.addColorStop(1,'#18112800');
 rect(0,0,960,540,g);
 rect(64,116,51,3,honey);type(130,126,'北 岬 海 峡　 /　 交 互 电 影',23,cream);
 type(53,263,'如果那夜',114,ivory,'left',true);
 type(63,325,'一卷磁带　三次选择　四种结局',28,cream,'left',true);
}
function overlay(s,half,i){
 const off=half?480*i:0,x=half?off+240:480;
 if(s.kind==='ending'){
   if(i===0)shade(312,false);
   letter(x,118,'结 局　'+digits(s.end+1),25,honey,false);
   letter(x,221,endNames[s.end],half?61:78);
 }else if(s.kind==='piers'){
   for(let j=0;j<2;j++){
     const xx=j?739:217;
     rect(xx-127,65,254,45,'#071628ce');
     letter(xx,98,(j?'东湾':'西湾')+' · '+job[j]+crew[j],25,j?aqua:honey,false);
   }
 }else if(s.kind==='compass'){
   for(const j of [0,1]){
     const px=x+(j?1:-1)*(half?144:267),col=j===s.go?honey:cream;
     letter(px,272,bay[j],j===s.go?35:25,col);
   }
 }
}
function samePage(s){
 return !s.alt||JSON.stringify(s.page)===JSON.stringify(s.alt);
}
function render(canvas,film,f,captions=true){
 f=Math.max(0,Math.min(film.frames-1,Math.floor(f)));
 const s=atFrame(film,f),p=(f-s.start)/(s.page.len-1),t=f/FPS,half=!samePage(s);
 useCanvas(ocean);
 const pages=half?[s.page,s.alt]:[s.page];
 pages.forEach((page,i)=>{
   ctx.save();
   if(half){
     ctx.beginPath();ctx.rect(i*240,0,240,270);ctx.clip();ctx.translate(i*240-120,0);
   }
   tableau(page,p,t,half);
   ctx.restore();
 });
 useCanvas(canvas);ctx.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
 ctx.drawImage(ocean,0,0,960,540);
 if(s.page.kind==='title')titleText();
 else{
   pages.forEach((page,i)=>overlay(page,half,i));
   if(half){
     rect(478,0,4,540,'#0a1325');
     for(const j of [0,1]){
       const col=j?aqua:honey;
       rect(16+480*j,17,58,42,'#091426e9');rect(16+480*j,17,4,42,col);
       letter(46+480*j,48,j?'乙':'甲',24,col,false);
     }
   }else if(s.n&&s.n<4&&s.page.kind!=='piers'){
     rect(24,22,208,43,'#071322df');rect(24,22,5,43,honey);
     letter(127,52,digits(s.n)+'　'+chapters[s.n],23,cream,false);
   }
   if(captions&&s.caption){
     shade(390);
     if(half&&s.page.line!==s.alt.line){
       pages.forEach((page,i)=>{
         const text=page.line,x=240+480*i,c=i?'#cafff4':cream;
         if(text.length<=14)letter(x,490,text,30,c);
         else{
           const k=Math.round(text.length/2);
           let cut=k;
           for(const mark of ['。','，','！','？','、']){
             const pos=text.indexOf(mark)+1;
             if(pos>=4&&pos<=text.length-4&&pos<=14&&text.length-pos<=14){cut=pos;break}
           }
           letter(x,459,text.slice(0,cut),29,c);
           letter(x,501,text.slice(cut),29,c);
         }
       });
     }else letter(480,490,s.page.line,36);
   }
 }
 if(s.index&&f-s.start<3)rect(0,0,960,540,'rgba(3,10,25,'+(.31-.13*(f-s.start))+')');
 return s;
}
