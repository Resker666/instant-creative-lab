// Matched views of one bay. The tower turns its beam towards the inspected ship.
const wood='#773646',midnight='#191c39',sand='#f7a957',slate='#304069';
let bayView;
function lookout(){
 const a=surface(400,160);useCanvas(a);randomState=820;
 stripe(0,83,['#222353','#504881','#bb5991','#f98772','#ffcf89'],400);
 for(let i=0;i<145;i++)dot(400*rnd(),65*rnd(),pick(['#ffe4b9','#baa7e0','#edbe9d']));
 halo(114,46,49,'#ff9765ac');oval(114,46,19,19,'#ffc677');oval(114,45,17,17,'#ffeda5');
 for(let j=0;j<35;j++)rect(400*rnd(),27+36*rnd(),4+rnd()*50,1,pick(['#ffba7977','#ffbaa277','#e57fa966']));
 for(const [x,y] of [[4,48],[68,60],[260,36],[382,34]]){
   for(let j=0;j<10;j++){
     const dx=x+40*rnd(),r=Math.round(2+rnd()*5);
     oval(dx,y-r*.5,r*2,r,'#ffbc89');oval(dx,y-r*.5+2,r*2,r,'#db748b');
   }
   rect(x-8,y+4,57,1,'#ffcb8f');
 }
 for(let j=0;j<2;j++){
   for(let x=-10;x<430;x+=29){
     const y=Math.floor(60+Math.sin(x*.067)*9-16*rnd()+j*10);
     const peak=x+Math.floor(rnd()*18);
     poly([[peak-60,86],[peak,y],[peak+43,86]],j?'#464371':'#78507f');
     poly([[peak-60,86],[peak,y],[peak-9,y+15],[peak+4,y+22],[peak-7,85]],j?'#654972':'#965c86');
     if(!j&&y<51)poly([[peak-16,y+Math.round((86-y)*.27)],[peak,y],[peak+12,y+Math.round((86-y)*.28)],[peak+1,y+5],[peak-3,y+9],[peak-5,y+6]],'#ffc2a7');
   }
 }
 stripe(80,160,['#bc608a','#65538d','#325884','#154565','#183451'],400);
 for(let i=0;i<1100;i++){
   const y=81+78*rnd(),x=400*rnd();
   rect(x,y,1+10*rnd(),1,Math.abs(x-110)<(y-50)*.42?pick(['#ffbf73','#ed716a','#ffdd83']):pick(['#9287c45e','#dd8ead66','#162c5466','#8bd7cf66']));
 }
 for(const side of [0,1])placeAt(side*400,0,()=>{
   const len=side?101:71;
   rect(0,68,len,15,midnight);
   for(let i=0;i<32;i++)pine(rnd()*len,79,.42+1.1*rnd());
   for(let i=7;i<len;i+=17){
     placeAt(i,80,()=>{ctx.scale(.77,.77);cottage(0,0,pick(['#ad3e3d','#268485','#dc5a32']))});
     rect(i-4,74,2,4,honey);rect(i+5,74,2,2,ivory);
   }
   rect(0,80,len+8,6,midnight);rect(0,81,len+6,2,'#cf744c');
   for(let i=5;i<len+6;i+=10){rect(i,85,4,6,midnight);rect(i,86,1,3,'#d37b54')}
   for(let i=4;i<len;i+=27){
     rect(i,65,2,17,midnight);oval(i,67,4,5,midnight);oval(i,67,3,4,'#ed5832');rect(i-1,65,3,5,honey);halo(i,67,9,'#ff884f93');
   }
   for(let j=0;j<55;j++)rect(len*rnd(),87+22*rnd(),rnd()*7,1,pick(['#ffb77a75','#ff894348','#192744bd']));
 },side===1);
 // Granite island, lamp gallery, weathered copper roof.
 for(let i=0;i<130;i++)rect(200+(rnd()-.5)*48,99+58*rnd(),1+6*rnd(),1,pick(['#ffc86da3','#ff915c80','#dcec9a8c']));
 oval(200,94,48,8,midnight);oval(200,91,45,7,'#89566a');oval(200,89,41,5,sand);
 for(const x of [166,176,225,232])pine(x,89,.53);
 rect(180,55,41,36,midnight);rect(183,56,35,32,'#ac4c3f');
 rect(184,58,13,30,'#df8158');
 rect(194,71,13,19,midnight);rect(197,74,7,14,wood);
 rect(200,75,1,13,honey);
 for(const x of [184,208]){rect(x,64,9,13,midnight);rect(x+2,66,5,8,honey);rect(x+4,66,1,8,wood)}
 rect(176,57,49,6,midnight);rect(178,58,45,2,sand);
 rect(182,28,37,30,midnight);rect(185,29,31,25,'#355f75');
 for(let k=0;k<6;k++)rect(187+k*5,35,2,14,'#74cbc0');
 rect(199,4,3,24,midnight);oval(200,5,2,3,honey);
 poly([[171,31],[186,20],[199,9],[215,21],[230,31],[226,35],[175,35]],midnight);
 poly([[176,30],[192,20],[200,13],[212,23],[225,30]],'#208583');
 poly([[178,30],[200,13],[194,28]],'#66c1a0');rect(177,30,46,2,honey);
 for(const x of [178,222]){rect(x-1,47,3,12,midnight);dot(x-1,45,honey,3)}
 for(let k=0;k<4;k++){rect(192-k*3,89+3*k,17+k*6,3,midnight);rect(193-k*3,89+3*k,15+k*6,1,sand)}
 return a;
}
function riskSeal(x,y){
 placeAt(x,y,()=>{
   poly([[-7,0],[6,0],[7,16],[0,12],[-7,16]],midnight);
   poly([[-5,0],[4,0],[5,13],[0,10],[-5,13]],scarlet);
   oval(0,0,9,9,midnight);oval(0,0,7,7,honey);oval(0,0,6,6,'#b92129');
   rect(-1,-4,3,5,ivory);rect(-1,2,3,2,ivory);
 });
}
function renderBay(canvas,p,row,t){
 if(!bayView)bayView=lookout();
 useCanvas(canvas);ctx.drawImage(bayView,0,0);
 const x=row.i===0?86:314;
 for(let k=0;k<6;k++){
   const u=236+k*11+5*Math.sin(t*.6),v=18+Math.sin(k*1.1)*5,a=2*Math.sin(4*t+k);
   line(u-3,v-a,u,v,midnight);line(u,v,u+3,v-a,midnight);
 }
 randomState=51;
 for(let j=0;j<95;j++){
   const u=rnd()*398,v=86+72*rnd();
   rect(u+Math.cos(j+t)*4,v,1.7+1.5*Math.sin(t*2+j),1,'#99e3ff99');
 }
 const lamp=45,dx=Math.sin(t*.9)*3;
 poly([[200,lamp-2],[x-59+dx,143],[x+59+dx,143],[200,lamp+2]],'#ffe4783a');
 poly([[200,lamp-2],[x-39+dx,142],[x+39+dx,142],[200,lamp+2]],'#fff1a63c');
 halo(x,124,61,'#ffd76c8a');
 line(200,lamp,x-59+dx,143,'#ffffb7a8');line(200,lamp,x+59+dx,143,'#fff3a697');
 for(const i of [0,1]){
   const u=i?314:86,y=138+Math.sin(i*2+t*1.7),kind=fraud(p,i)?1:0;
   const original=hulls[0];
   if(i)hulls[0]='#258a99';
   freight(kind,u,y,t,1.08,row.i===i,0);
   hulls[0]=original;
   if(row.before[i])riskSeal(u+41,y-52);
 }
 oval(200,lamp,14,14,midnight);oval(200,lamp,12,12,honey);oval(200,lamp,10,10,wood);
 oval(200,lamp,8,8,'#ffea7e');oval(200,lamp,5,5,'#ffffe5');halo(200,lamp,23+4*Math.sin(t*2),'#ffdb5ba1');
}
