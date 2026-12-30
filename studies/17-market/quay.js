// Cached waterfront, striped market awnings and a moving brass balance.
const W=680,H=178;
function shrubs(x,y){
 for(let j=0;j<20;j++){
   const u=x+rnd()*23,v=y+rnd()*7;
   oval(u,v,6,5,'#18574a');oval(u-1,v-1,5,4,'#388038');oval(u-2,v-3,4,2,'#8dae36');
   rect(u-2,v-5,3,1,'#c6d960');
 }
}
function villa(x,y,w,h,roof){
 const top=y-h;
 rect(x,top,w,h,'#e79956');rect(x+8,top,w-8,h,'#ffebae');
 for(let j=0;j<4;j++){
   const pad=4-j*3;
   rect(x-pad,top-j*3,w+2*pad,3,roof);rect(x-pad,top-j*3,w+pad*2,1,'#ffac55');
 }
 for(let j=0;j<Math.floor(w/10);j++){
   rect(x+4+j*10,top+6,4,7,'#3e4151');rect(x+5+j*10,top+7,2,5,'#147784');
 }
 rect(x+w-12,top-14,5,8,'#be734a');rect(x+w-12,top-14,7,2,'#633139');
}
function coast(){
 const a=surface(W,H);useCanvas(a);randomState=942;
 stripe(0,92,['#138ac5','#41c9e0','#93eae2','#ffe3a9'],W);
 halo(416,45,50,'#fff3aa98');
 for(const [x,y,z] of [[33,44,30],[213,37,24],[270,48,11],[412,29,18],[519,39,26],[664,50,22]]){
   cloud(x,y,z,'#ffffdf','#ffe6b6','#f7c28b');
 }
 for(let n=0;n<24;n++)rect(135+rnd()*400,25+rnd()*32,5+rnd()*35,1,'#fff4ba88');
 for(let j=0;j<3;j++){
   let v=0;
   for(let x=0;x<W;x++){
     v=.85*v+(rnd()-.5)*2;
     const h=63+j*9+Math.sin(x*.046+j)*6+Math.sin(x*.092+j)*4+v;
     rect(x,h,1,92-h,['#71bec1','#548da3','#31698a'][j]);
   }
 }
 stripe(88,H,['#2b9cb5','#2bcbbd','#14849c','#174768'],W);
 for(let j=0;j<940;j++){
   const x=rnd()*W,y=88+rnd()*58;
   rect(x,y,rnd()*10,1,pick(['#01698c77','#90ffdf9a','#fff5c280']));
 }
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   poly([[69,113],[117,52],[190,68],[237,83],[268,99],[233,103]],'#684d48');
   for(let j=0;j<18;j++)rect(67+8*j,96,70+rnd()*8,3,'#ffc475');
   for(let j=0;j<6;j++)shrubs(66+25*j,68+j*2);
   for(let j=0;j<6;j++)villa(80+26*j,78+j*2,23,16+rnd()*9,'#dd4b31');
   for(let j=0;j<6;j++)villa(90+26*j,96,28,14+rnd()*12,j%2?'#1f7279':'#c43c2e');
   for(let j=0;j<8;j++)shrubs(43+25*j,94);
   for(let j=0;j<75;j++)rect(99+rnd()*152,104+5*rnd(),7*rnd(),1,'#fffbda');
 },flip);
 placeAt(187,7,()=>{ctx.scale(.68,.68);tower()});
 for(const x of [190,255,416,462,492]){
   rect(x,102,5,23,'#764633');rect(x-1,102,7,3,'#482a34');rect(x,105,2,14,'#fcac5b');
 }
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   rect(0,29,105,123,'#2c2031');
   for(let j=0;j<7;j++){
     rect(j*15,32,13,97,'#5a2e31');rect(j*15,32,3,101,'#804031');
   }
   for(const x of [0,87]){
     rect(x,0,21,145,'#321f30');rect(x+2,3,17,142,'#9c4830');rect(x+5,3,3,142,'#cd6d34');rect(x+16,5,2,125,'#572332');
     for(let j=0;j<4;j++)rect(x-1,43+3*j,23,2,'#efaa51');
   }
   for(let j=0;j<3;j++){
     const x=23+20*j;
     rect(x,20,1,50,'#d68339');
     for(let k=0;k<6;k++){
       const u=x+(k%2===0?-3:3);
       oval(u,45+6*k,4,6,'#352039');oval(u,45+6*k,3,5,j===1?'#eeae56':'#d64621');rect(u-2,44+6*k,2,2,shine);
     }
     for(let k=0;k<5;k++)line(x,48,x-10+4*k,24,'#92ab43',2);
   }
   // Striped scalloped canopy with rope seam.
   rect(0,18,202,10,'#542736');
   for(let j=0;j<8;j++){
     const x=j*26-9;
     const c=j%2?'#fff2be':flip?'#15837e':'#d93625';
     const c2=j%2?'#e8ad6e':flip?'#135957':'#982633';
     oval(x+13,24,13,12,'#572238');oval(x+13,23,12,11,c2);oval(x+13,21,12,10,c);
     poly([[x,22],[x+13,-1],[x+39,-1],[x+26,22]],c);
     line(x,22,x+13,0,c2,2);line(x+5,22,x+16,1,'#fff2aa50',3);
     rect(x,20,26,2,c2);rect(x,22,26,1,'#ffce71');
   }
   for(let j=0;j<7;j++)shrubs(12+j*10,101+j*2);
 },flip);
 // Bunting strung across the bay.
 for(let x=165;x<515;x++){
   const y=Math.round(-5+26*Math.cos((x-340)*.009));
   dot(x,y,'#553336');
   if(x%18===0){
     poly([[x-6,y+1],[x+7,y+1],[x+1,y+13]],'#593339');
     poly([[x-6,y],[x+6,y],[x,y+11]],pick(['#ff9f20','#f84a28','#ffffcd','#26a77c']));
   }
 }
 rooms.set('bay',a);return a;
}
function counter(){
 if(rooms.has('desk'))return rooms.get('desk');
 const desk=surface(W,H);useCanvas(desk);randomState=772;
 rect(0,132,W,H-132,'#452135');
 for(let j=0;j<5;j++){
   rect(0,134+j*9,W,8,'#a25332');rect(0,134+j*9,W,1,'#ffa350');
   for(let z=0;z<140;z++)rect(rnd()*W,135+j*9+rnd()*6,2+rnd()*19,1,pick(['#ffba5b66','#69302b88']));
 }
 poly([[217,136],[463,136],[489,178],[192,178]],'#a02a2b');
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   line(223,137,201,177,'#ffb346',2);line(236,137,214,177,'#ffb346');
   for(let j=0;j<6;j++)gem(228-j*4,139+7*j,'#ffc54a');
   oval(55,158,71,10,'#552438');
   rect(0,121,99,42,dark);
   for(let j=0;j<3;j++){
     rect(0,124+j*12,97,10,'#8b412c');rect(0,123+j*12,97,3,'#e78c39');
     rect(39,128+j*12,48,1,'#b65b27');
   }
   for(let j=0;j<2;j++)for(let z=0;z<4;z++){
     const k=flip?2:1;
     ctx.drawImage(item(k),-13+22*z+j*6,77+20*j+Math.cos(z)*3,40,40);
   }
   rect(0,133,98,5,'#54232d');rect(0,134,99,2,'#ffb042');
   rect(84,130,7,31,'#e17c39');rect(85,135,2,23,'#ffa444');
   if(flip){
     ctx.drawImage(item(3),52,109,66,66);ctx.drawImage(item(3),94,128,45,45);
   }else{
     for(let j=0;j<4;j++)ctx.drawImage(item(0),-14+j*27,119+j*4,55,55);
   }
 },flip);
 rooms.set('desk',desk);return desk;
}
function scaleStand(t,o){
 const tilt=Math.sin(t*1.5)*2.4+(o.ok?0:5);
 const shade='#713529',gold='#eba63c',light='#ffdd75';
 const plate=(cx,dy,k)=>{
   const y=50+dy;
   for(const side of [-1,1]){
     line(cx,y,cx+side*38,y+68,dark,2);line(cx,y+1,cx+side*38,y+68,light);
   }
   oval(cx,y+68,40,7,dark);oval(cx,y+67,39,6,'#c37a25');
   if(k===null){
     for(let j=-2;j<=2;j++)rect(cx-2,y+48+4*j,5,3,shine);
   }else{
     const pic=item(k);
     ctx.drawImage(pic,cx-24,Math.round(y+20),48,48);
   }
   poly([[cx-40,y+67],[cx+40,y+67],[cx+23,y+83],[cx-22,y+83]],dark);
   poly([[cx-37,y+68],[cx+37,y+68],[cx+21,y+81],[cx-21,y+81]],'#ad4e20');
   poly([[cx-34,y+69],[cx+34,y+69],[cx+21,y+78],[cx-21,y+78]],gold);
   rect(cx-37,y+68,74,2,light);rect(cx-21,y+78,42,2,shade);
   for(const j of [-28,26]){
     oval(cx+j,y+68,3,3,dark);dot(cx+j-1,y+67,light,2);
   }
 };
 oval(340,153,38,6,'#512238');
 rect(333,48,15,103,dark);rect(335,50,11,100,'#ac5020');rect(337,51,5,96,light);
 for(const y of [74,123,135]){
   rect(330,y,21,6,dark);rect(331,y+1,19,3,gold);rect(331,y+1,18,1,light);
 }
 for(let j=0;j<3;j++){
   const w=10+j*10,y=138+j*5;
   rect(339-w,y,3+w*2,7,dark);rect(341-w,y+1,w*2-1,4,gold);rect(341-w,y+1,w*2-1,1,light);
 }
 plate(272,tilt,o.swap?o.buyer:o.k===null?null:4+o.k);
 plate(408,-tilt,o.seller);
 line(267,46+tilt,409,46-tilt,dark,7);line(268,47+tilt,410,47-tilt,gold,4);
 line(269,47+tilt,411,47-tilt,light,1);
 for(const [x,h] of [[272,tilt],[408,-tilt]]){
   oval(x,50+h,5,5,dark);oval(x,49+h,4,4,gold);dot(x-1,47+h,shine,2);
 }
 coin(340,47,14);goldGlint(335,35);
}
function scene(canvas,order,t){
 const bg=rooms.get('bay')||coast(),desk=counter();
 const left=crewFace(order.buyer,true,t%4.4<.13,false);
 const right=crewFace(order.seller,true,(t+1)%4.6<.12,order.ok&&t%6>3.8);
 useCanvas(canvas);ctx.drawImage(bg,0,0);randomState=43;
 for(let j=0;j<130;j++){
   const x=164+rnd()*325,y=105+rnd()*26;
   if(Math.sin(t*2+j)>.2)rect(x+Math.cos(j+t)*3,y,rnd()*8,1,'#f6ffc3');
 }
 sailboat(377+12*Math.cos(t*.35),119+Math.cos(t*2),'#fc4526');
 for(let j=0;j<5;j++){
   const x=222+j*14+Math.round(4*Math.sin(t*.7)),y=29+Math.round(7*Math.cos(j*4)),a=2+Math.round(Math.sin(3*t+j)*2);
   line(x-4,y-a,x,y,'#234361');line(x,y,x+4,y-a,'#234361');
 }
 ctx.drawImage(left,101,31+Math.round(Math.sin(t*1.8)),108,134);
 ctx.drawImage(right,471,31+Math.round(Math.cos(t*1.8)),108,134);
 ctx.drawImage(desk,0,0);scaleStand(t,order);
}
