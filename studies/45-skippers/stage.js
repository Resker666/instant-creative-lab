// Everything is drawn on an integer 480 × 270 sea. The subtitle layer
// is double resolution. The boat rocks as a unit around its waterline.
function pennon(x,y,i,t){
 const color=i?'#2bd6bc':'#ff744e',w=Math.cos(t*4)*4;
 poly([[x,y],[x+35,y+w-2],[x+27,y+8],[x+36,y+17+w],[x,y+15]],ink);
 poly([[x+1,y+2],[x+31,y+w],[x+23,y+8],[x+30,y+14+w],[x+1,y+13]],color);
 line(x+1,y+4,x+22,y+3+w*.6,cream,2);
}
function skiff(i,x,y,size,east,t,speed=0,load=null){
 const col=i?'#269797':'#dd5133',dark=i?'#145171':'#942f39',edge=i?aqua:'#ffae59';
 const wave=2.8*Math.sin(t*2.6+i*2.4);
 scaled(x,y+wave,size,east,()=>{
   for(let k=0;k<6;k++)rect(-55+k*16+Math.sin(t*3+k)*7,k%3*4+4,29,2,k%2?edge:'#ffdfb09c');
   for(let k=0;k<24*speed;k++){
     const phase=(t*1.7+k*.29)%1;
     rect(39+phase*70,2+3*Math.cos(k*3)-Math.sin(phase*Math.PI)*(k%5)*2,9-phase*7,2,k%2?aqua:cream);
   }
   ctx.rotate(.044*Math.sin(t*2.67+i*2)-speed*.047);
   // Back rim, mast, rigging and a small sail.
   rect(-51,-29,99,9,ink);rect(-47,-27,93,6,'#6d4142');
   rect(27,-128,5,114,ink);rect(28,-126,2,105,brass);
   line(29,-111,-55,-27,ink,2);line(30,-111,56,-24,ink,2);
   poly([[32,-104],[59,-38],[33,-45]],ink);
   poly([[33,-96],[56,-41],[33,-47]],cream);
   poly([[34,-69],[41,-77],[48,-61],[34,-53]],edge);
   line(4,-76,27,-100,honey,2);
   pennon(31,-126,i,t);oval(29,-128,4,4,ink);dot(28,-130,ivory,3);
   // Double reflection preserves facial orientation on the return journey.
   scaled(-7,i?-66:-62,.67,east,()=>guest(i,0,0,1,t+i,load===W));
   if(load===W){
     rect(8,-46,36,24,ink);rect(10,-44,32,20,cream);
     line(10,-42,25,-32,brass,2);line(25,-32,41,-42,brass,2);oval(25,-32,4,4,rust);
   }
   if(load===E)scaled(29,-43,.31,false,()=>rabbit(0,0,1,t,1));
   poly([[-69,-40],[-40,-30],[49,-30],[64,-36],[53,-6],[40,3],[-42,3],[-57,-7]],ink);
   poly([[-64,-35],[-41,-26],[48,-26],[59,-30],[48,-6],[37,0],[-39,0],[-54,-9]],dark);
   poly([[-63,-33],[-41,-26],[48,-26],[58,-30],[50,-14],[-39,-14],[-57,-20]],col);
   line(-62,-32,-39,-25,edge,3);rect(-38,-25,83,3,edge);line(43,-25,57,-29,edge,3);
   line(-54,-16,-37,-10,cream,3);rect(-37,-10,84,3,cream);
   for(let k=-2;k<=2;k++){
     const u=k*15;
     oval(u,-18,5,5,ink);oval(u,-18,3,3,cream);dot(u-2,-19,edge,3);
   }
   for(const [r,c] of [[12,ink],[10,salt],[7,col],[5,ink]])oval(36,-18,r,r,c);
   rect(34,-28,4,5,col);rect(34,-13,4,5,col);
   lantern(-49,-42,t,.54);
   for(let k=0;k<9;k++)rect(-56+14*k,-1+Math.cos(t*3+k)*2,11,2,k%3?ivory:edge);
 });
}
function gulls(t,p){
 for(let j=0;j<6;j++){
   const x=99+j*22+15*p+21*Math.sin(t*.44+j),y=24+18*Math.sin(j*5)+j*3;
   for(const d of [-1,1]){
     const v=5*Math.cos(t*3+j);
     line(x,y,x+d*5,y+v-3,ivory,2);line(x+d*5,y+v-3,x+d*9,y+v-1,ivory);
   }
 }
}
function openSea(t,p,end){
 sky(end?4:0,t,p*23,end?246:276,end?104:78);
 waves(t,26*p,164,9);cliff(end?395:68,161,.79,t);
 if(end)lights(t,20);
 else{
   shoreSign(1,433,155,.72,t);
   gulls(t,p);
 }
 skiff(1,end?312:403-18*p,188,.98,false,t,.48);
 skiff(0,end?143:307-19*p,246,1.22,end,t,.72);
 waves(t,p*36,250,2);
}
function radioView(r,p,t){
 const z=[0,1,1,2,3,3,2,4][r.t];
 sky(z,t,p*34,239,73);waves(t,p*12,162,9);
 if(z===1||z===2)lights(t,10);
 if(r.wind!==H)shoreSign(r.wind,r.wind===W?11:470,159,.91,t);
 railing(t,183,false);
 for(let i=0;i<2;i++){
   const s=r.speaker===i?1.36+.12*p:1.17;
   guest(i,i?374:105,i?125:134,s,t+i);
 }
 deck(190,t);
 const quiet=r.kind==='silent';
 scaled(240,163,1.33,false,()=>{
   rect(-43,-24,88,50,ink);rect(-40,-21,82,44,'#a55437');rect(-38,-18,78,39,'#e48e54');
   rect(-34,-14,50,30,ink);rect(-32,-12,46,26,'#113c4f');rect(-31,-10,44,1,'#214e5b');
   for(let j=0;j<21;j++){
     const n=quiet?0:Math.round(9*Math.sin(t*10+j*.78)*Math.cos(j*.21+4*t));
     rect(-30+j*2,1-Math.abs(n),1,1+2*Math.abs(n),quiet?rust:aqua);
   }
   for(const y of [-8,9]){
     oval(28,y,8,8,ink);oval(28,y,5,5,brass);rect(27,y-5,2,4,cream);
   }
   line(-35,-23,-48,-71,ink,3);line(-35,-25,-48,-70,cream);
   dot(-49,-72,quiet?rust:honey,5);if(!quiet)halo(-47,-70,18,'#ffb143b8');
 });
 if(!quiet){
   const n=(p*4)%1;
   for(const d of [-1,1])for(let j=0;j<3;j++){
     const x=240+d*(20+9*j+3*n);
     line(x,91,x+6*d,99,j===0?aqua:ivory,2);line(x+6*d,99,x,107,j===0?aqua:ivory,2);
   }
 }
}
function passage(r,p,t){
 const z=[0,1,1,2,3,3,2,4][r.t];
 sky(z,t,0,298,55);waves(t,p*21,165,9);
 shoreSign(W,65,159,.84,t);shoreSign(E,410,158,.99,t);cliff(239,154,.66,t);
 if(r.wind!==H){
   const u=r.wind===E?346:0;
   rect(u,0,134,199,'#21385835');
   for(let k=0;k<62;k++){
     const x=u+((k*109-t*74)%139+139)%139,y=(k*73+t*205)%202;
     line(x,y,x-4,y+9,'#c2ffff73');
   }
   for(let j=0;j<3;j++)rect(u+18+j*28-8*Math.cos(t*4),87+5*j,23,1,ivory);
 }
 const outbound=p<.5,motion=ease(clamp((outbound?p:1-p)*2.38)),lift=Math.sin(Math.PI*motion);
 for(const i of [1,0]){
   const d=r.result[i],home=i?276:201,wait=d===H;
   const lane=(r.result[1-i]===d&&!wait?(i?-1:1)*34:0),dest=d===W?81:396;
   const blocked=d===r.wind&&!r.escort;
   const x=wait?home:home+(dest+lane-home)*motion*(blocked?.62:1);
   const y=(i?183:217)+(wait?0:lift*(i?-7:3));
   const east=wait?!!i:outbound===(d===E),loaded=p>=.5&&r.cargo[i]!==null;
   skiff(i,x,y,.55,east,t,wait?0:lift,loaded?d:null);
   if(loaded&&p<.69)halo(x,y-30,30,'#ffde7d93');
 }
 for(const i of [0,1])if(r.result[i]===H&&motion>.2){
   const x=(i?276:201)-10,y=i?113:143;
   rect(x-1,y-1,25,9,ink);rect(x+24,y+1,2,4,cream);
   for(let j=0;j<3;j++)rect(x+1+j*7,y+1,6,5,j<r.before[i].power+Math.floor(p*3)?aqua:'#556075');
 }
 if(r.escort&&motion>.7){
   const x=r.wind===E?396:81;
   for(let j=-3;j<=3;j++)dot(x+6*j,175+2*Math.sin(j+t*4),honey,3);
 }
 waves(t,p*31,226,4);
}
function slate(film,end){
 if(!end){
   const g=ctx.createLinearGradient(0,0,570,0);
   g.addColorStop(0,'#0a112bc7');g.addColorStop(.76,'#20163973');g.addColorStop(1,'#11143400');
   rect(0,0,960,540,g);
   rect(49,120,45,4,honey);type(113,130,'北 岬 海 峡　 /　 第 45 夜',22,cream);
   type(40,256,'两位船长',108,ivory,'left',true);
   type(51,316,'今晚，让他们自己掌舵。',29,cream,'left',true);
   rect(52,373,4,55,honey);
   type(74,394,'西湾收信　·　东湾接人',22,ivory);
   type(74,426,'遇上逆风，两艘船才能同行。',20,cream);
 }else{
   shade(310,false);letter(480,79,'破 晓　 /　 '+charts[film.plan.chart].name,23,cream,false);
   letter(480,164,'完成 '+total(film.served)+' / '+total(film.calls)+' 份请求',60,ivory);
 }
}
function render(canvas,film,frame,cc=true){
 const s=atFrame(film,frame),t=frame/FPS,p=(frame-s.start)/(s.page.len-1);
 const k=s.page.kind,r=s.row,radio=k==='radio';
 useCanvas(ocean);
 if(!r)openSea(t,p,k==='ending');
 else if(radio)radioView(r,p,t);
 else passage(r,p,t);
 useCanvas(canvas);ctx.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
 ctx.drawImage(ocean,0,0,960,540);
 if(!r)slate(film,k==='ending');
 else{
   shade(155,false);
   rect(22,21,6,33,honey);type(43,49,'第 '+digits(r.t+1)+' 潮',25,cream);
   letter(480,50,radio?phase(r):callText(r),26,ivory,false);
   type(928,49,windText(r),24,r.wind===H?aqua:honey,'right');
   if(radio){
     for(const i of [0,1]){
       const x=i?754:206,d=r.result[i];
       rect(x-132,356,264,49,'#07162bea');rect(x-132,356,6,49,i?aqua:honey);
       letter(x,391,captains[i]+' · '+rankName(d),27,i?aqua:cream,false);
     }
   }
 }
 if(cc&&s.caption){
   shade(401);rect(0,462,960,78,'#050e2191');
   letter(480,512,s.caption,32);
 }
 if(s.index&&frame-s.start<3)rect(0,0,960,540,'rgba(3,10,25,'+(.28-.12*(frame-s.start))+')');
 return s;
}
