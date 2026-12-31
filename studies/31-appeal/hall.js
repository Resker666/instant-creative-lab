// The view behind the two desks is cached. Moving details use the same pixel grid.
const plum='#221f35',cedar='#8b3d32',leaf='#247a78',gold='#f7b949',wax='#c7322b',navy='#1c3651';
const faces=new Map();
let room;
function panel(x,y,w,h){
 rect(x,y,w,h,plum);rect(x+2,y+2,w-4,h-4,'#713237');rect(x+2,y+2,w-4,2,'#b5563a');
 rect(x+4,y+6,w-8,h-9,'#532937');
}
function library(){
 const a=surface(500,218);useCanvas(a);randomState=871;
 stripe(0,115,['#16476c','#4a95af','#f4b68a','#ffde94'],500);
 halo(308,61,72,'#ffdc65d1');oval(308,62,23,23,'#ffdc80');oval(308,61,20,20,'#fff4c7');
 for(let k=0;k<42;k++)rect(95+rnd()*290,26+rnd()*60,8+42*rnd(),1,pick(['#ffde9b80','#ffce9788','#ffeeb099']));
 for(const [x,y] of [[141,60],[205,47],[323,68],[381,35]]){
   for(let j=0;j<13;j++){
     const dx=rnd()*68-34,r=Math.round(2+rnd()*6);
     oval(x+dx,y,r*2,r,'#ffe9be');rect(x+dx-2*r,y,4*r,8,'#f5ba91');
   }
   rect(x-35,y+6,75,2,'#ffe2a8');
 }
 for(let j=0;j<2;j++){
   const pts=[[80,124]];
   for(let x=80;x<=420;x+=9)pts.push([x,89+j*12+Math.sin(x/17)*8-rnd()*15]);
   poly([...pts,[420,124]],j?'#476586':'#90789c');
 }
 stripe(106,163,['#488ea1','#387695','#154c77'],500);
 for(let i=0;i<600;i++){
   const x=rnd()*300+90,y=107+55*rnd();
   rect(x,y,rnd()*9+2,1,Math.abs(x-307)<25?pick(['#ffcc63','#ffebac','#ec9554']):pick(['#9ee0d0','#246d87','#42899b']));
 }
 for(const right of [false,true])placeAt(right?500:0,0,()=>{
   rect(80,95,108,18,'#245262');
   for(let j=0;j<19;j++)pine(98+j*4,102,.47+.4*rnd());
   for(let j=0;j<4;j++)cottage(113+j*20,109,pick(['#bb4442','#d97936','#278080']));
   rect(70,108,127,6,navy);rect(70,108,127,2,gold);
   for(let j=80;j<197;j+=8)rect(j,112,3,6,plum);
   if(!right)placeAt(186,109,()=>{ctx.scale(.78,.78);beacon(0,0)});
   // Curved arch, layered bookcases and drawn-back curtains.
   for(let x=96;x<=250;x++){
     const y=96-Math.sqrt(1-((x-250)/154)**2)*84;
     rect(x,0,1,y,plum);rect(x,0,1,y-5,'#964837');rect(x,y-6,1,2,honey);rect(x,0,1,y-12,'#452535');
   }
   panel(-6,-5,118,175);
   for(let row=0;row<4;row++){
     const y=34+row*37;
     for(let x=1;x<103;){
       const w=5+Math.floor(rnd()*8),h=17+Math.floor(14*rnd());
       rect(x,y-h,w,h,plum);rect(x+1,y-h+1,w-2,h-2,pick(['#943e35','#b4573c','#42726b','#3f5268','#ce7e45']));
       rect(x+1,y-h+3,w-2,2,gold);rect(x+2,y-7,w-4,1,'#fdd9a3');
       if(rnd()<.4)rect(x+2,y-h+6,w-4,5,ivory);
       x+=w;
     }
     rect(0,y,108,8,plum);rect(0,y,108,4,cedar);rect(0,y,108,1,'#d77047');
   }
   for(const x of [1,103,133]){
     rect(x,0,11,161,plum);rect(x+2,0,6,157,cedar);rect(x+2,1,2,157,'#c16545');
   }
   poly([[105,0],[186,0],[175,24],[160,47],[131,79],[150,151],[93,151],[108,82]],plum);
   poly([[109,0],[179,0],[167,29],[151,51],[127,79],[144,148],[99,148],[111,82]],'#155467');
   poly([[115,0],[160,0],[151,32],[138,57],[120,76]],'#29878b');
   poly([[130,0],[155,0],[136,34],[122,66]],'#50a49a');
   poly([[118,83],[126,84],[133,146],[110,146]],'#238280');
   line(156,39,129,72,honey,2);line(129,72,113,73,gold,3);gem(120,76,ivory);
   line(117,79,109,112,honey,2);
 },right);
 rect(0,153,500,14,plum);rect(0,154,500,5,cedar);rect(0,154,500,1,honey);
 // Front edge of the bench.
 stripe(168,208,['#e29658','#b96039','#a14230'],500);
 for(let i=0;i<135;i++)rect(rnd()*500,168+rnd()*40,rnd()*50,1,pick(['#f19b5377','#6e2b3880']));
 rect(0,206,500,12,plum);rect(0,208,500,6,cedar);rect(0,208,500,1,gold);
 for(let i=0;i<500;i+=26)gem(i,214,gold);
 return a;
}
function person(i,t,exp){
 const blink=(t+i*.67)%4.37<.125&&t>.16,id=[i,blink,exp].join('/');
 if(!faces.has(id)){
   const a=surface(110,137);portrait(a,i,t,exp);
   if(i===2){
     poly([[16,39],[12,15],[39,8],[55,0],[71,8],[98,15],[92,39]],plum);
     poly([[19,37],[15,18],[38,11],[55,4],[70,11],[95,18],[89,37]],navy);
     rect(17,18,75,3,'#39928b');rect(19,30,71,5,plum);rect(20,31,69,2,gold);
     oval(54,22,11,11,plum);oval(54,22,9,9,gold);oval(54,22,7,7,leaf);gem(54,22,ivory);
   }
   faces.set(id,a);
 }
 return faces.get(id);
}
function lamp(x,y,t){
 placeAt(x,y,()=>{
   halo(0,0,46+2*Math.cos(t*3),'#ffb44088');
   rect(-2,-42,4,28,plum);
   poly([[-16,-14],[0,-23],[16,-14],[11,13],[0,20],[-11,13]],plum);
   poly([[-13,-12],[13,-12],[9,11],[0,15],[-9,11]],'#f46d2d');
   rect(-8,-10,17,19,gold);rect(-5,-9,11,17,ivory);
   rect(-10,-11,2,22,cedar);rect(9,-11,2,22,cedar);rect(-13,-16,26,2,honey);
   rect(-10,10,21,3,cedar);rect(-1,19,3,10,gold);gem(0,30,honey);
 });
}
function scales(tilt,t){
 placeAt(250,182,()=>{
   rect(-26,-7,52,10,plum);rect(-23,-5,46,5,'#ad572f');rect(-22,-5,44,2,honey);
   rect(-17,-13,34,7,plum);rect(-14,-11,28,4,gold);
   rect(-6,-113,12,101,plum);rect(-3,-109,6,96,'#b56535');rect(-3,-109,2,94,honey);
   for(const y of [-99,-32,-18]){rect(-9,y,18,6,plum);rect(-8,y+1,16,3,gold)}
   for(const dir of [-1,1]){
     const x=dir*58,y=-102+dir*(tilt+Math.sin(t*1.8)*1.4);
     line(-2,-104,x-2,y-2,plum,6);line(-1,-103,x-1,y-1,honey,3);
     oval(x,y,5,5,plum);oval(x,y,3,3,gold);
     for(const d of [-1,1]){line(x-1,y+3,x-1+d*21,y+52,plum,3);line(x,y+4,x+d*21,y+51,honey)}
     poly([[x-26,y+50],[x+26,y+50],[x+16,y+64],[x-16,y+64]],plum);
     poly([[x-22,y+53],[x+22,y+53],[x+14,y+61],[x-14,y+61]],'#b66232');
     rect(x-22,y+53,44,3,honey);rect(x-15,y+56,30,2,'#ed8c32');
     if(dir===-1){
       rect(x-12,y+34,24,17,plum);rect(x-10,y+36,20,13,ivory);
       rect(x-8,y+38,16,2,'#5e8194');rect(x-8,y+42,9,2,'#5e8194');oval(x+6,y+45,3,3,wax);
     }else for(let j=0;j<4;j++){
       const u=x-7+(j%2)*5,v=y+46-j*4;
       rect(u-3,v-1,20,6,plum);rect(u-1,v,16,4,'#da8627');rect(u-1,v,16,2,honey);
     }
   }
   oval(0,-103,11,11,plum);oval(0,-103,9,9,gold);oval(0,-103,7,7,leaf);gem(0,-103,ivory);
   poly([[-7,-117],[0,-134],[7,-117],[0,-109]],plum);
   gem(0,-119,honey);
 });
}
function scene(canvas,d,t){
 if(!room)room=library();
 const captain=[0,3,1,0,3,1,0,3][d.i];
 const visitor=person(captain,t,d.drug&&!d.files?'sad':'calm'),judge=person(2,t,'calm');
 useCanvas(canvas);ctx.drawImage(room,0,0);
 halo(186,76,14+Math.cos(t*1.5)*4,'#ffd685ac');
 for(let j=0;j<5;j++){
   const x=214+16*j+7*Math.sin(t*.4+j),y=31+4*Math.sin(j*1.8),a=2*Math.cos(t*3+j);
   line(x-4,y-a,x,y,navy);line(x,y,x+4,y-a,navy);
 }
 lamp(36,35,t);lamp(464,35,t+2);
 ctx.drawImage(visitor,28,34+Math.round(Math.cos(2*t)),110,137);
 ctx.drawImage(judge,359,34+Math.round(Math.sin(t*2)),110,137);
 scales(d.files?-8:8,t);
 for(const x of [28,375]){
   rect(x,174,92,25,plum);rect(x+2,176,88,21,'#ab5634');
   rect(x+4,174,84,20,plum);rect(x+6,175,80,18,'#267272');
   rect(x+9,177,74,14,navy);gem(x+46,184,gold);
 }
 rect(137,171,58,22,plum);rect(139,172,54,19,ivory);rect(143,175,43,2,'#ba8145');
 for(let j=0;j<3;j++)rect(144,180+j*4,21+j*5,1,'#99604d');
 oval(184,185,6,6,wax);gem(184,185,honey);
 rect(316,180,30,12,plum);rect(317,182,28,6,leaf);rect(318,188,26,2,gold);
 rect(325,167,12,14,plum);oval(330,165,9,10,plum);oval(330,165,7,8,'#248891');oval(328,162,3,3,aqua);
 // A cup, a stack of petitions and tiny dust motes in the window light.
 rect(283,175,19,13,plum);rect(285,176,15,10,ivory);rect(286,178,13,2,'#417190');rect(286,175,13,2,cedar);
 for(let k=0;k<12;k++){
   const y=(k*2+t*8)%25;
   rect(293+Math.sin(t+y*.29)*4,173-y,3,2,'#fff7cfa0');
 }
 for(let k=0;k<25;k++)dot(46+(k*41)%400+Math.cos(k+t)*5,22+(k*57)%130+Math.sin(k+t)*5,'#ffe2a274');
}
