// The stage is 480 × 270. Sky, mountains, harbour and waves move at
// different depths. Hulls pitch around their waterline, not the camera.
const ink='#121831',cream='#fff0c4',brass='#f3ac4e',honey='#ffcc60',ivory='#fff6d7';
const patina='#176664',coppermine='#95482e',rust='#c34838',aqua='#71e8d5';
const beam=[honey,'#57f3df'],mist=['#ffac4755','#45ffec4e'];
const ocean=surface(480,270),cacheArt=new Map();
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
function layer(id,w,h,draw){
 if(!cacheArt.has(id)){
   const before=ctx,c=surface(w,h);useCanvas(c);draw();ctx=before;cacheArt.set(id,c);
 }
 return cacheArt.get(id);
}
function scaled(x,y,s,flip,fn){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(flip?-s:s,s);fn();ctx.restore();
}
const skies=[
 ['#111832','#36366a','#875080','#f28471','#ffcb70','#753958','#ffad62','#582e55','#1e274b','#0d1934'],
 ['#0b1130','#182651','#273e82','#6e569b','#dd8195','#413662','#9267a5','#323e73','#10254e','#090f2d'],
 ['#09172e','#123e59','#247579','#7ccbb7','#e8d9a5','#276077','#6cbfbb','#195373','#0c314f','#081433'],
 ['#111e33','#243656','#455371','#696b91','#c5a2a2','#4e577b','#8186a8','#37486a','#1a2a4b','#11162c'],
 ['#263761','#71487f','#ce6a70','#ffb469','#ffefa2','#a95758','#ffbd60','#854761','#23466d','#172344']
];
function skyLayer(z){
 return layer('sky'+z,620,270,()=>{
   randomState=456+z*23;const c=skies[z];
   stripe(0,157,c.slice(0,5),620);
   for(let i=0;i<330;i++){
     const x=rnd()*620,y=rnd()*123;
     dot(x,y,pick(['#ffffff99','#ffeca581','#ffd6a875']));
     if(i%26===0){halo(x,y,8,'#fff3ce66');rect(x-1,y,3,1,ivory);rect(x,y-2,1,5,ivory)}
   }
   if(z===2)for(let i=0;i<620;i++){
     const y=64+19*Math.sin(i/44)+14*Math.sin(i/21),d=50+20*rnd();
     for(let j=0;j<d;j++)dot(i+j*.35,y-j,'#6dffcb'+Math.floor(155*(1-j/d)**3).toString(16).padStart(2,'0'));
   }
   for(let i=0;i<42;i++){
     const x=rnd()*620,y=17+rnd()*126,s=5+rnd()*80;
     rect(x,y,s,1,'#ffdebd55');rect(x+5,y-3,s*.68,2,'#ffd6c430');
     rect(x+8,y-4,s*.32,2,'#e97b8630');
   }
   stripe(157,270,c.slice(6),620);
   for(let i=0;i<2200;i++){
     const x=620*rnd(),y=112*rnd();
     rect(x,y+157,(1+rnd()*10)*(1+y/100),1,pick(['#090c3029','#fff4be29','#a5cdff40','#0a08311c']));
   }
 });
}
function mountains(z,depth){
 return layer('m'+z+depth,710,146,()=>{
   randomState=452+depth*87+z*34;
   for(let x=-20;x<740;x+=15+Math.floor(rnd()*20)){
     const size=16+rnd()*47,u=64+depth*6-size*(1-depth*.22);
     poly([[x-53,86],[x,u],[x+66,86]],depth?['#352142','#26244a','#103954','#2a3554','#693254'][z]:skies[z][5]);
     poly([[x-53,86],[x,u],[x-4,u+11],[x+2,u+12],[x-7,u+16],[x-9,u+25],[x-26,u+34]],depth?'#7b79bd45':'#ffe1bd45');
     if(!depth)poly([[x-15,u+15],[x,u],[x+14,u+17],[x+3,u+10],[x-1,u+15],[x-4,u+10]],'#fff5da69');
   }
   if(depth)for(let x=0;x<710;x+=11){
     const y=79-rnd()*12;
     if(rnd()<.2){pine(x,84,rnd()*.8+.43);continue}
     rect(x,y,13,85-y,ink);rect(x+1,y+1,10,83-y,pick(['#5b3145','#7c494d','#314058']));
     poly([[x-2,y],[x+6,y-6-rnd()*9],[x+13,y]],ink);
     for(let i=0;i<2;i++)rect(x+2+i*5,y+2,2,3,pick([ivory,honey,'#e37047']));
     rect(x,84,11,3,ink);
     for(let i=0;i<6;i++)rect(x+2+rnd()*5,88+i*3,1+rnd()*5,1,'#ffc75c8a');
   }
 });
}
function pine(x,y,s){
 scaled(x,y,s,false,()=>{
   rect(-1,-28,3,28,ink);
   for(let i=0;i<4;i++){
     const w=10-2*i,top=-19-6*i;
     poly([[-w,top+14],[0,top],[w,top+14]],ink);
     poly([[-w+1,top+13],[0,top+3],[-1,top+11]],'#2c4d57');
   }
 });
}
function sky(z,t,pan,sun,altitude){
 const a=Math.round(pan);
 ctx.drawImage(skyLayer(z),-70-Math.round(a*.08),0);
 const x=sun-a*.08,y=altitude??[122,55,48,66,138][z],r=[28,19,14,19,34][z];
 halo(x,y,79,z===1||z===2?'#97eaff8c':'#ffb747ba');
 oval(x,y,r+1,r+1,z===0?honey:'#fff4c4');
 oval(x,y,r,r,z===1||z===2?'#ebf9ff':ivory);
 if(z===1||z===2){
   oval(x-8,y-7,5,4,'#c7dceb');oval(x+7,y+5,3,3,'#c7dceb');
 }
 for(let i=0;i<9;i++){
   const u=(90*i+Math.floor(t*(2+i%3)))%620-100;
   rect(u,21+i*14,50+i*7,2,'#f7aeb62d');rect(u+14,20+i*14,26,1,'#ffdbb95b');
 }
 for(let i=0;i<7;i++){
   const u=(i*89+103)%480,v=(i*17+11)%86;
   if(Math.sin(i*8+t*3)>.62){rect(u-1,v,3,1,ivory);rect(u,v-2,1,5,ivory)}
 }
 for(let j=0;j<62;j++){
   const v=j*1.8,u=x+Math.sin(j*41+t*1.6)*(4+v*.56);
   rect(u-5,v+157,5+10*(1+Math.sin(4*t+j)),1,z===1||z===2?'#81ffffa6':'#ffe387b0');
 }
 for(let i=0;i<2;i++)ctx.drawImage(mountains(z,i),-110-Math.round(a*(.22+i*.32)),70);
 for(let j=0;j<7;j++)rect(x-12+Math.sin(t*1.5+j)*10,161+3*j,10+9*Math.cos(j),1,'#fff1bcbd');
}
function waves(t,pan,y0,count){
 for(let i=0;i<count;i++){
   const y=y0+13*i;
   for(let j=-2;j<17;j++){
     const x=j*34-((pan+i*33+t*(5+i))%34),v=3*Math.sin(.042*x+2*t+i*7)+y;
     line(x,v,x+14,v-2,'#08193672',2);line(x+14,v-2,x+35,v+1,'#08193672',2);
     if((j+i)%3===0){rect(x+9,v-3,11,1,'#73e7e881');dot(x+6,v-3,ivory)}
   }
 }
}
function birds(t,x,y,s=1){
 for(let i=0;i<5;i++){
   const a=x+i*13+42*Math.sin(t*.25),b=y+Math.sin(i*11+t*.8)*6+i*.65;
   for(const d of [-1,1]){
     const c=Math.sin(t*4+i)+.4;
     line(a,b,a+d*3*s,b-3*s*c,ink);line(a+d*3*s,b-3*s*c,a+d*6*s,b-2*s*c,ink);
   }
 }
}
function cliff(x,y,s,t,v=0){
 scaled(x,y,s,false,()=>{
   poly([[-87,8],[-75,-1],[-47,-9],[-33,-28],[-6,-37],[17,-31],[54,-10],[91,6]],ink);
   poly([[-64,-3],[-39,-12],[-31,-25],[2,-34],[44,-10],[24,-17],[19,-4],[0,-15],[-22,-4],[-11,-19]],'#62475e');
   for(let i=-2;i<3;i++)pine(i*18+22,-21+Math.abs(i)*6,.75+Math.abs(i)*.29);
   rect(-40,-38,72,9,ink);rect(-34,-38,63,3,'#9e5b4d');
   const a=-120+13*Math.sin(t*1.62+x*.01);
   poly([[0,-112],[-260,a-35],[-260,a+27]],v?'#57f3df28':'#ffe19436');
   rect(11,-57,35,25,ink);rect(14,-54,29,18,'#c36143');
   poly([[8,-52],[28,-71],[49,-52]],ink);poly([[13,-54],[28,-67],[43,-54]],rust);
   rect(21,-49,7,9,honey);rect(32,-49,7,9,ivory);rect(32,-69,5,9,ink);
   placeAt(-3,-39,()=>{ctx.scale(1.54,1.54);fullTower(0,0,v,t)});
   for(let i=0;i<13;i++)rect(-75+i*11,8+Math.sin(t*3+i)*3,10,1,cream);
 });
}
function water(t,side,z=1){
 sky(z,t,side*16,side>0?122:355);waves(t,side*16,169,9);
}
function wheel(x,y,r){
 oval(x,y,r+1,r+1,ink);oval(x,y,r,r,ivory);rect(x-1,y-r,3,r*2,rust);
 rect(x-r,y-1,r*2,3,rust);oval(x,y,r-3,r-3,ink);
}
// Rescue cutter and fishing boat share wave phase at their mooring.
function hull(x,y,s,east,t,speed=1,small=false){
 const phase=t*2.1+x*.009,heave=2.7*s*Math.sin(phase);
 scaled(x,y+heave,s,!east,()=>{
   for(let i=0;i<24;i++){
     const u=(t*speed*42+i*7)%90;
     rect(-42-u*speed,-2+Math.sin(i+t*4)*3,2+(90-u)*.14,1,i%3?aqua:ivory);
   }
   ctx.rotate(.029*Math.sin(phase+.95));
   const paint=small?'#18858c':'#d74936',cap=small?'#326580':'#a3333d';
   poly([[-54,-20],[25,-20],[57,-28],[46,-7],[35,0],[-41,0],[-53,-6]],ink);
   poly([[-51,-17],[28,-17],[52,-24],[43,-8],[33,-3],[-40,-3],[-50,-8]],paint);
   rect(-43,-7,81,3,cap);line(-52,-17,23,-17,ivory,2);line(23,-17,51,-24,ivory,2);
   rect(-32,-40,8,22,ink);rect(-30,-36,4,11,paint);rect(-34,-42,12,4,ink);
   rect(-23,-45,46,26,ink);rect(-21,-43,42,22,cream);rect(-18,-40,36,12,metallic);
   for(let i=-16;i<19;i+=12){
     rect(i,-39,8,9,i%5?honey:ivory);line(i,-30,i+6,-38,'#ffefbd',2);
   }
   rect(-26,-47,52,5,ink);rect(-25,-46,50,2,paint);
   for(const a of [-1,1]){
     line(a*31,-32,a*44,-32,ink,2);line(a*33,-32,a*33,-19,ink);line(a*43,-32,a*43,-21,ink);
   }
   wheel(-18,-17,7);wheel(15,-17,7);
   rect(-5,-71,3,26,ink);line(-4,-67,20,-47,ink);line(-4,-66,-25,-47,ink);
   for(let i=0;i<17;i++)rect(-6-i,-69+Math.sin(i*.43+t*5)*2,1,7,paint);
   rect(-14,-58,20,2,ink);dot(-14,-59,ivory,2);
   const glow=small?honey:aqua;
   halo(-3,-71,12,small?'#ffdd519d':'#a1f8ff98');dot(-5,-73,glow,4);
   if(!small){
     rect(21,-41,5,6,ink);dot(23,-40,ivory,4);
     const height=-34+Math.cos(t*1.67)*24;
     poly([[25,-39],[190,height-20],[190,Math.min(1,height+25)]],'#fff3b12c');
     halo(25,-39,18,'#ffdd7d8c');
     for(let j=0;j<6;j++){
       const u=(t*11+j*6)%34;
       oval(-30-u,-44-u*.9,3+Math.floor(u/6),3+Math.floor(u/8),'#dedcef37');
     }
   }
   for(let i=0;i<12;i++)dot(40+(i%5)*2,-3-Math.abs(Math.sin(i*1.4+t*3))*i*speed,cream);
   rect(-53,0,99,2,'#88ffff88');
 });
}
const metallic='#21384f';
function rain(t){
 for(let i=0;i<116;i++){
   const x=((i*179-t*91)%498+498)%498,y=(i*i*37+t*211)%310-21;
   line(x,y,x-4,y+9,'#c2dcff68');
 }
}
