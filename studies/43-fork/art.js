// New cast member, props, and floating festival lights.
function transceiver(x,y,t,s=1){
 scaled(x,y,s,false,()=>{
   const blue='#53779a';
   line(13,-8,18,-39,ink,3);line(14,-8,19,-38,'#8fb9cb');dot(17,-40,cream,3);
   rect(-14,-16,10,6,ink);rect(1,-18,10,8,ink);
   rect(-19,-12,38,31,ink);rect(-16,-9,32,25,blue);rect(-13,-6,18,18,ink);
   for(let i=0;i<5;i++)rect(-10,-4+3*i,12,1,'#5f8495');
   oval(10,5,5,5,ink);oval(10,4,3,3,cream);
   if(Math.sin(t*9)>-.12){dot(8,-6,aqua,4);halo(10,-4,11,'#86fffa93')}
 });
}
function penguin(x,y,s,t){
 scaled(x,y+Math.round(Math.sin(t*2.14)),s,false,()=>{
   const down='#283859',cold='#43557a',snow='#fff6d7';
   for(const d of [-1,1]){
     oval(15*d,74,16,8,ink);oval(15*d,73,13,5,brass);
   }
   oval(0,42,38,39,ink);oval(0,42,34,36,down);oval(0,42,27,33,snow);
   for(const d of [-1,1]){
     oval(31*d,50,12,21,ink);oval(31*d,49,9,19,cold);
   }
   poly([[20,20],[55,28],[67,21+Math.cos(t*3)*7],[62,35],[69,42],[48,40],[14,33]],rust);
   oval(0,0,41,41,ink);oval(0,-1,38,37,down);oval(-4,-6,33,32,cold);
   oval(0,10,34,24,snow);
   for(const d of [-1,1]){
     oval(d*15,3,17,19,snow);rect(d*23-5,14,10,3,'#ff9876');
     if(t%4.8>4.62)rect(d*15-5,5,10,2,ink);
     else{oval(d*15,4,4,7,ink);dot(d*15-3,-1,ivory,3);dot(d*15,7,aqua,2)}
   }
   poly([[-10,13],[-2,8],[4,8],[10,13],[1,20]],coppermine);
   poly([[-10,13],[-2,8],[4,8],[10,13]],honey);
   // Aviator goggles pushed up onto the cap.
   rect(-44,-24,88,10,ink);rect(-42,-22,84,5,coppermine);
   for(const d of [-1,1]){
     const u=d*16;
     for(const [r,c] of [[16,ink],[13,brass],[10,coppermine],[9,'#13516b']])oval(u,-23,r,r,c);
     line(u-7,-23,u-1,-29,aqua,2);line(u-5,-18,u+4,-27,cream,2);
     rect(u,-16,5,1,aqua);
   }
   poly([[-34,25],[0,35],[35,23],[33,36],[4,43],[-31,39]],berry);
   line(-29,29,-5,36,peach,2);line(-5,36,29,28,peach,2);
   transceiver(0,58,t,.96);
 });
}
function guest(which,x,y,s,t,note=false){
 if(which)penguin(x,y,s,t);
 else rabbit(x,y,s,t,0,note);
}
function deck(y,t){
 rect(0,y,480,270,ink);rect(0,y+3,480,58,'#864342');
 for(let j=0;j<6;j++){
   rect(0,y+4+j*11,480,2,'#cb7851');rect(0,y+j*11,480,2,'#4d2938');
   for(let i=0;i<6;i++){
     const x=(j%2)*47+i*95;
     rect(x,y+j*11,2,11,ink);dot(x+4,y+j*11+6,brass,2);
   }
 }
}
function glimmer(x,y,s,t){
 const pulse=.93+.07*Math.sin(t*4+x*.3);
 scaled(x,y,s*pulse,false,()=>{
   halo(0,0,24,'#ffab4bb3');
   poly([[-6,-6],[-4,-10],[5,-10],[7,-6],[4,6],[-3,6]],'#c85030');
   rect(-5,-7,11,10,'#ff943c');rect(-4,-6,9,10,honey);
   rect(-2,-5,6,8,ivory);rect(-3,6,7,2,ink);dot(0,9,honey,2);
 });
}
function lights(t,num=22){
 for(let j=0;j<num;j++){
   const v=(j*119+t*(j%4+3))%225;
   const x=(j*229+v*.24+7*Math.cos(t+j)+7)%500-10;
   glimmer(x,179-v,.35+(j%6)*.1,t);
 }
}
function letterBoat(x,y,s,t,lit=true){
 paperShip(x,y,s,t);
 if(lit){
   const v=3*Math.cos(t*2.7);
   halo(x,y-10*s+v,31*s,'#ffad3e99');dot(x-2,y-20*s+v,ivory,4);
   for(let j=0;j<4;j++)rect(x-4+j*Math.sin(t*2+j),y+5+j*4,8,1,honey);
 }
}
function pennants(t){
 for(let i=0;i<2;i++)placeAt(i?480:0,0,()=>{
   for(let j=0;j<9;j++){
     const x=19*j,y=56-j*5-j*j*.48;
     line(x,y,x+20,y-6-j,ink,2);
     const col=[berry,honey,patina,'#f37c42'][j%4];
     poly([[x+1,y+1],[x+17,y-3],[x+6+4*Math.sin(t*3+j),y+16]],col);
     line(x+3,y+3,x+13,y,cream);
   }
 },!!i);
}
function tapeDeck(t,p,go){
 const wood='#814043';
 stripe(0,270,['#2e2339','#642e36','#281c30']);
 scaled(240,132,1+.1*p,false,()=>{
   for(let j=-4;j<=4;j++)rect(-260,j*32,520,4,wood);
   rect(-111,-94,222,187,ink);rect(-107,-90,214,177,'#bb673f');
   rect(-103,-87,206,170,'#ffbe72');rect(-99,-82,198,161,'#27475a');
   for(const d of [-1,1]){
     rect(d*89,-74,4,4,honey);rect(d*89,68,4,4,honey);
     const x=d*47;
     for(const [r,c] of [[41,ink],[38,'#a1b8b7'],[35,'#d8e6c9'],[31,'#553245'],[25,ink]])oval(x,-29,r,r,c);
     for(let j=0;j<3;j++){
       const a=t*4+j*TAU/3;
       line(x-3,-32,x-3+Math.cos(a)*29,-32+Math.sin(a)*29,'#d4dbb8',6);
     }
     oval(x,-29,10,10,ink);oval(x,-29,6,6,brass);
     line(x+27*d,-8,53*d,22,ink,2);
   }
   rect(-54,21,108,2,ink);
   rect(-83,27,166,34,ink);rect(-80,30,160,28,'#12303c');
   for(let j=0;j<79;j++){
     const k=1+Math.abs(Math.sin(t*11+j*.45)*Math.cos(j*.21-t*4))*12;
     rect(-78+j*2,44-k,1,k*2,beam[go]);
   }
   for(let i=0;i<9;i++)rect(-80+18*i,65,13,7,i===5?rust:cream);
   if(p>.4)halo(-34+58*p,44,35,'#f8ff9244');
 });
}
function compassFace(t,p,go){
 stripe(0,270,['#182840','#184d65','#267a82']);
 for(let i=0;i<20;i++)rect(i*26,0,1,270,'#94e3c731');
 for(let i=0;i<11;i++)rect(0,i*26,480,1,'#94e3c731');
 for(const side of [0,1])shoreSign(side,side?403:77,170,1.08,t);
 const x=240,y=130;
 for(const [r,c] of [[95,ink],[91,coppermine],[87,brass],[83,ink],[78,'#255067']])oval(x,y,r,r,c);
 for(let j=0;j<48;j++){
   const a=TAU*j/48,r=j%4?72:65;
   line(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(a)*77,y+Math.sin(a)*77,j%4?cream:honey,j%4?1:2);
 }
 scaled(x,y,1,false,()=>{
   ctx.rotate((go?1:-1)*(Math.PI/2*ease(clamp(p*1.7))+.1*Math.sin(p*16)*(1-p)));
   poly([[-11,0],[0,-67],[11,0]],'#ff8056');poly([[-11,0],[0,67],[11,0]],cream);
   poly([[-11,0],[0,-67],[0,0]],rust);poly([[-11,0],[0,67],[0,0]],'#74afaa');
   oval(0,0,11,11,ink);oval(0,0,7,7,honey);
 });
}
