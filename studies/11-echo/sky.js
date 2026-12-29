// Pixel-art island silhouettes, port lights and animated message paths.
// The inherited raster primitives and portraits are prepended by build.py.
const spots=[[124,196],[163,112],[397,112],[436,196]];
const links=[[0,1],[1,2],[2,3],[3,0]];
const seaCache=[];
function hills(h,y,col,base){
 let a=0;
 for(let x=0;x<560;x++){
   a=a*.83+(rnd()-.5)*2;
   const z=Math.round((.65+.22*Math.sin(x*.044+y)+.13*Math.sin(x*.153+h))*h+a);
   rect(x,y-z,1,base-y+z,col);
 }
}
function windmill(){
 poly([[-14,0],[-9,-26],[9,-26],[14,0]],'#482746');
 poly([[-12,-1],[-7,-24],[8,-24],[11,-1]],'#ab5361');
 poly([[-11,-1],[-7,-24],[3,-24],[4,-1]],'#f6a477');
 poly([[-13,-24],[0,-39],[13,-24]],'#54243c');
 poly([[-11,-25],[0,-38],[5,-25]],'#de5044');
 rect(-4,-9,7,9,'#552441');rect(-2,-8,3,7,'#ffe278');
 rect(0,-44,1,8,dark);rect(1,-44,7,3,'#f3734c');
}
function blades(t){
 for(let i=0;i<4;i++){
   const a=i*TAU/4+t,u=Math.cos(a),v=Math.sin(a);
   const xy=(x,y)=>[Math.round(x*u-y*v),Math.round(x*v+y*u)];
   line(0,0,...xy(25,0),dark,2);
   poly([xy(6,-6),xy(24,-6),xy(24,0),xy(6,0)],'#ffdf90');
   for(let j=6;j<=24;j+=6)line(...xy(j,-6),...xy(j,0),'#9a5256');
 }
 oval(0,0,3,3,dark);dot(-1,-1,shine,3);
}
function observatory(){
 rect(-17,-20,34,19,'#5c4468');rect(-16,-20,22,18,'#ae6e7a');
 oval(0,-20,17,15,'#223055');oval(-2,-21,14,13,'#416192');oval(-7,-25,6,7,'#688db2');
 rect(-18,-19,37,4,'#271f40');rect(-16,-15,30,2,'#ff9c71');
 for(let j=-12;j<=12;j+=7){
   rect(j,-11,5,9,dark);rect(j+1,-10,3,6,'#ffd06d');
 }
 line(-4,-29,18,-47,'#1b2142',8);line(-4,-29,18,-47,'#975471',3);
 line(11,-48,18,-40,'#ef9255',5);line(13,-48,21,-40,'#ffd369',2);
 dot(2,-37,shine,2);
}
function shipyard(){
 rect(-22,-3,44,3,dark);rect(0,-48,2,45,dark);
 line(-26,-11,0,-47,'#924459');line(1,-47,26,-11,'#693451');
 poly([[-2,-42],[-19,-10],[-2,-12]],'#fdc894');
 poly([[4,-42],[23,-13],[4,-10]],'#ffdb99');
 poly([[4,-25],[13,-26],[17,-21],[4,-18]],'#bd6356');
 rect(-1,-49,14,4,'#e03e42');rect(8,-45,6,1,'#e03e42');
 poly([[-24,-10],[22,-10],[15,0],[-17,0]],'#532944');
 rect(-21,-9,42,2,'#e97c4e');
}
function pineGrove(x,y,h){
 shoreTree(x,y,h);
 const w=Math.floor(.18*h);
 poly([[x,y-h],[x-w,y-Math.floor(h*.65)],[x,y-Math.floor(h*.73)]],'#3d5370');
}
function portArt(i){
 const large=i===0||i===3,r=large?58:47;
 // Shallows, the rocky ridge and the quay.
 oval(0,4,r+14,10,'#2f6c8780');oval(0,5,r+4,8,'#202a50');
 for(let j=0;j<35;j++){
   const x=Math.floor(r*(2*rnd()-1));
   rect(x,8+rnd()*7,2+rnd()*12,1,pick(['#203052','#c8877594','#4c6090']));
 }
 for(let j=0;j<25;j++){
   const x=Math.floor(r*(rnd()*1.62-.81));
   if(Math.abs(x)<14)continue;
   pineGrove(x,-7,Math.floor(8+rnd()*(i===2?26:16)));
 }
 oval(0,-7,r,11,'#432546');
 for(let j=0;j<60;j++){
   const x=Math.floor(r*(1.8*rnd()-.9));
   const y=Math.round(-12+rnd()*9);
   oval(x,y,Math.floor(3+rnd()*4),4,pick(['#392947','#53405b','#34385a','#752f4c','#b34748']));
 }
 if(i===0)placeAt(-88,-137,()=>tower());
 if(i===1)placeAt(0,-10,windmill);
 if(i===2)placeAt(0,-8,observatory);
 if(i===3)placeAt(0,-9,shipyard);
 for(let j=0;j<2;j++){
   const u=j===0?-1:1;
   placeAt(u*(large?32:27),-5-j*4,()=>hut(0,0,j===0?'#d94e48':'#673451'));
   if(large)placeAt(u*46,-1,()=>hut(0,0,'#a34443'));
 }
 rect(-r,0,2*r,3,'#1d1e3a');rect(-r+2,-1,2*r-3,1,'#ff9764');
 for(let x=-r+2;x<r;x+=9){rect(x,2,2,5,dark);dot(x,-3,'#ffbd68',2)}
 for(let j=0;j<12;j++){
   const x=-r+Math.round(2*r*rnd());
   oval(x,4,Math.floor(3+rnd()*5),2,'#252038');
 }
 for(const x of [-26,27]){
   halo(x,-11,11,'#ffaa4879');
   for(let j=0;j<9;j++)rect(x-5+rnd()*9,7+rnd()*14,2+rnd()*4,1,pick(['#f49660','#da6c5c','#ffd374']));
 }
}
function baseScene(phase,stretch){
 randomState=114;
 stripe(0,81,phase===0?['#282b5a','#53508b','#995f95','#f88476','#ffbf78']:
   phase===1?['#17234b','#313974','#5e5999','#b56998','#fa926e']:['#101735','#1b2857','#363971','#64558b','#a05685'],560);
 for(let j=0;j<180;j++){
   const x=Math.round(560*rnd()),y=Math.round(rnd()*64);
   dot(x,y,pick(['#fffac8','#a288ae','#c6a6c6']));
 }
 for(let j=0;j<9;j++){
   const x=Math.round(j*67+rnd()*32),y=Math.round(22+rnd()*36);
   if(Math.abs(x-283)>46)cloud(x,y,Math.floor(8+rnd()*19),'#463558','#594372','#9a5b83');
 }
 for(let j=0;j<54;j++)rect(rnd()*560,rnd()*31+37,rnd()*37,1,pick(['#ffc18d65','#f9958e8f']));
 const moonY=51-phase*7;
 halo(280,moonY,46,'#ffbf8da9');
 oval(280,moonY,17*stretch,17,'#ffce83');oval(280,moonY-1,16*stretch,16,'#fff4b4');
 for(let j=0;j<6;j++)rect(251+rnd()*46,moonY+7+rnd()*10,rnd()*13,1,'#ffd590');
 hills(18,81,'#965172',83);hills(11,83,'#5b4068',84);
 stripe(83,240,['#965479','#524674','#28446c','#173754','#152f4d','#182642'],560);
 for(let j=0;j<3900;j++){
   const y=Math.floor(rnd()*157);
   rect(560*rnd(),83+y,1+rnd()*11,1,pick(['#30698777','#204064ac','#af778b67','#47819c65','#161f4564']));
 }
 for(let j=0;j<630;j++){
   const y=Math.floor(rnd()*148),x=280+(rnd()+rnd()-1)*(26+y*.57);
   rect(x,83+y,1+8*rnd(),1,pick(y<26?['#ffb471','#ffe2a0','#fa9a79']:['#c97871ae','#ffbd7881','#de7a7999']));
 }
 for(const edge of [false,true])placeAt(edge?560:0,0,()=>{
   for(let k=0;k<20;k++)pineGrove(Math.round(rnd()*56),89,Math.floor(rnd()*50+14));
   poly([[0,68],[29,70],[46,83],[79,90],[0,94]],'#292239');
   for(let k=0;k<40;k++)rect(rnd()*60,93+7*rnd(),11*rnd(),1,'#24284a81');
   for(let k=0;k<23;k++){
     const x=Math.floor(rnd()*52),y=Math.round(225+rnd()*17);
     oval(x,y,14,8,'#19203e');pineGrove(x,y,Math.floor(12+rnd()*36));
   }
   for(let j=0;j<9;j++){
     const x=Math.round(54+rnd()*30),y=Math.round(156+45*rnd());
     oval(x,y,6,1,'#315f7b');oval(x,y-2,4,2,'#282244');
   }
 },edge);
 for(const i of all)placeAt(...spots[i],()=>portArt(i));
 if(phase)rect(0,0,560,240,phase===2?'#0c133946':'#10173921');
}
function boatArt(t){
 placeAt(277+Math.round(Math.sin(t*.39)*6),179+Math.round(Math.sin(t*1.42)),()=>{
   oval(-2,5,34,4,'#1a2143');rect(-22,6,38,1,'#df8d70');
   poly([[-28,-8],[6,-6],[30,-11],[23,1],[-18,3]],dark);
   rect(-24,-6,46,2,'#ed6d4a');rect(-22,0,43,1,'#efad6f');
   rect(-3,-49,2,42,'#2a2136');
   poly([[-5,-43],[-25,-13],[-4,-10]],'#f4503e');
   poly([[-5,-43],[-19,-12],[-15,-12]],'#ff9e56');
   poly([[0,-46],[14,-34],[23,-13],[1,-11],[5,-22]],'#af273a');
   poly([[0,-46],[11,-32],[17,-14],[1,-11],[5,-22]],'#e84a34');
   poly([[0,-44],[9,-30],[11,-13],[5,-12],[6,-30]],'#ff8752');
   gem(10,-23,'#fff0ab');
   rect(-4,-50,3,3,'#ffdf86');
   line(-4,-47,-17,-46+Math.round(Math.sin(t*3)),'#ffcb65',2);
   for(let j=-1;j<=1;j++){dot(j*13-1,-4,shine,2);halo(j*13,-3,5,'#ffc44489')}
 });
}
function routePoint(i,j,u){
 const [x,y]=spots[i],[a,b]=spots[j],k=1-u;
 const centre=x===a?0:y===b?0:(Math.min(x,a)<200?36:-36);
 return [Math.round(x*k+a*u+Math.sin(u*Math.PI)*centre),
  Math.round(y*k+b*u+6+Math.sin(u*Math.PI)*(y===b?(y<140?-13:21):0))];
}
function route(i,j,t,bright,from,to){
 const col=bright?'#ffda71':people[i].ferry===j?'#9cf2da':'#c0a7cb';
 const n=Math.abs(spots[i][1]-spots[j][1])>1?18:48;
 for(let f=0;f<=n;f++){
   const [x,y]=routePoint(i,j,f/n);rect(x,y,bright?3:2,bright?2:1,col);
 }
 if(!bright)return;
 const z=(t*.33)%1;
 const [x,y]=routePoint(from,to,z*.84+.08);
 halo(x,y,12,'#ffae34b2');
 rect(x-6,y-4,13,9,dark);rect(x-5,y-3,11,7,'#fff2ae');
 line(x-5,y-3,x,y,'#ad4637');line(x,y,x+5,y-3,'#ad4637');
}
function drawSea(canvas,t,phase,active,air){
 const stretch=canvas.clientHeight/Math.max(1,canvas.clientWidth)*560/240;
 if(!seaCache[phase]||seaCache[phase].stretch!==stretch){
   const a=surface(560,240);useCanvas(a);baseScene(phase,stretch);a.stretch=stretch;seaCache[phase]=a;
 }
 useCanvas(canvas);ctx.drawImage(seaCache[phase],0,0);
 randomState=601;
 for(let j=0;j<150;j++){
   const x=560*rnd(),y=82+158*rnd();
   if(spots.some(([a,b])=>Math.abs(x-a)<58&&Math.abs(y-b)<33))continue;
   if(Math.sin(j*18+t*1.7)>.2)rect(x+Math.sin(t+j)*4,y,rnd()*7+1,1,Math.abs(x-280)<34?'#ffcf88':'#85b4bf');
 }
 for(let j=0;j<19;j++){
   const x=40+480*rnd(),y=60*rnd();
   if(Math.abs(x-280)>28&&Math.sin(j*3+t*2)>.61){
     rect(x-1,y,3,1,shine);rect(x,y-1,1,3,shine);
   }
 }
 for(let j=0;j<5;j++){
   const x=Math.round(216+Math.sin(t*.13+j)*17+j*7),y=Math.round(36+Math.cos(t*.21+j)*12);
   const dy=Math.round(Math.sin(t*3.7+j)*2);
   line(x-3,y+dy,x,y,'#311e42');line(x,y,x+3,y+dy,'#311e42');
 }
 const a=124,b=122,d=Math.round(12*Math.cos(t*.66));
 poly([[a,b],[247,b+d-10],[247,b+d+14]],'#ffc57335');
 halo(a,b,19,'#ffb74aa9');dot(a-1,b-1,shine,3);
 placeAt(163,78,()=>blades(t*.4+.65));
 for(const [u,v] of links){
   const link=active.find(([from,to])=>from===u&&to===v||from===v&&to===u);
   route(u,v,t,!!link,...(link||[u,v]));
 }
 boatArt(t);
 if(air){
   for(let j=0;j<3;j++){
     const radius=Math.floor(8+(j*30+t*26)%90);
     for(let f=0;f<240;f++){
       const angle=f/240*TAU;
       dot(277+Math.cos(angle)*radius*2,165+Math.sin(angle)*radius*.7,'#ffe08a99');
     }
   }
 }
}
