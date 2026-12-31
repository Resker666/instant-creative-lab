// Twilight on the strait. No hidden state or future reports reach the drawing code.
const W=720,H=202,seaY=98,ink='#161933',gold='#ffbb52',foam='#fffeda';
const westLight='#67fff1',eastLight='#ffbd55';
const sails=['#21988f','#b24d62','#d84e36','#3988b7','#7e4593','#277c70','#d4832a','#b33356','#398595'];
const layers=new Map();
function background(name,fn,w=W,h=H){
 if(!layers.has(name)){
   const a=surface(w,h);useCanvas(a);fn();layers.set(name,a);
 }
 return layers.get(name);
}
function cloud(x,y,w,h,shade,lit){
 for(let i=0;i<15;i++){
   const rx=Math.floor((.04+rnd()*.18)*w);
   const dx=(rnd()-.5)*w;
   const ry=Math.round(h*(.2+rnd()*.5)*(1-Math.abs(dx)/w));
   oval(Math.round(x+dx),Math.round(y-ry),rx,ry,lit);
   oval(Math.round(x+dx),Math.round(y-ry-1),rx,ry,shade);
 }
 rect(x-w*.53,y,w,1,lit);
}
function ridge(y,h,c,lit,step){
 let x=-30;
 while(x<W){
   const peak=y-h*(.16+rnd()*.84),w=step*(.4+rnd()*.9);
   poly([[x-w,y],[x-w*.4,peak+7],[x-w*.33,peak+8],[x,peak],[x+w*.5,peak+12],[x+w,y]],c);
   poly([[x-w*.39,peak+7],[x,peak],[x-5,peak+5],[x-3,peak+6],[x-w*.21,peak+5]],lit);
   x+=w*.88;
 }
}
function dusk(){
 randomState=449;
 stripe(0,seaY+1,['#172350','#484182','#9664a6','#d77893','#ffaf7a','#ffe694'],W);
 for(let i=0;i<240;i++){
   const x=rnd()*W,y=rnd()*72;
   if(i%21===0)gem(x,y,'#fff8e3');else dot(x,y,pick(['#ffc583','#cebcf0','#e2b4ff','#fff9dc']));
 }
 halo(363,36,55,'#ffb77169');oval(363,36,21,20,'#fff4b4');
 oval(363,36,18,18,'#fffcd7');
 for(let i=0;i<13;i++)oval(367+Math.round(rnd()*9),24+Math.round(rnd()*22),2,1,'#ffeeb3');
 for(const [x,y,w,h] of [[50,31,90,7],[650,32,105,10],[202,26,77,8],[530,21,64,6],[326,51,61,5],[411,55,67,5],[85,60,131,15],[589,64,155,18],[19,76,190,12],[706,83,202,16]]){
   cloud(x,y,w,h,y<48?'#825991':'#d37091',y<48?'#cc87ba':'#ffbf86');
 }
 for(let j=0;j<105;j++){
   rect(rnd()*W,52+rnd()*44,4+rnd()*48,1,pick(['#ffe09288','#ffba8788','#ffa08277']));
 }
 ridge(98,27,'#ae6487','#ffb77f',54);ridge(100,23,'#804c7d','#e28b9d',44);
 ridge(100,16,'#4d4679','#99639c',42);
 for(let i=0;i<105;i++)rect(rnd()*W,96-rnd()*3,1+rnd()*2,1,'#ffe9ad');
 stripe(seaY,H,['#87669e','#525692','#2b547f','#1f4069','#132c54'],W);
 for(let j=0;j<2100;j++){
   const x=rnd()*W,y=seaY+rnd()*(H-seaY);
   const col=pick(['#25296177','#549cc788','#bea1df55','#51498199']);
   rect(x,y,rnd()*13+1,1,col);
 }
 for(let j=0;j<280;j++){
   const y=rnd()*102,u=rnd()-.5;
   rect(350+u*(75+y*1.6),y+seaY,rnd()*24+2,1,pick(['#ed93a285','#ffa28770','#ffe18077']));
 }
}
function pine(x,y,h,color){
 rect(x-1,y-h,2,h,color);
 for(let j=1;j<6;j++){
   const r=h*j/24,yy=y-h+j*h/6;
   poly([[x-r,yy],[x,yy-h*.32],[x+r,yy]],color);
 }
}
function house(x,y,w,h,red){
 rect(x,y-h,w,h,ink);rect(x+2,y-h+1,w-4,h-1,'#5b4562');
 rect(x+w*.6,y-h+2,w*.4-2,h-1,'#a65359');
 rect(x+3,y-h+3,3,4,gold);rect(x+9,y-h+3,3,4,foam);
 poly([[x-3,y-h],[x+3,y-h-8],[x+w-3,y-h-8],[x+w+3,y-h]],ink);
 poly([[x,y-h-2],[x+4,y-h-7],[x+w-4,y-h-7],[x+w,y-h-2]],red);
 rect(x+w-7,y-h-12,3,7,ink);
}
function cliffs(right){
 placeAt(right?W:0,0,()=>{
   const edge=right?'#b25858':'#2a7588';
   poly([[0,85],[34,92],[62,83],[87,91],[119,91],[124,99],[145,100],[159,116],[190,125],[143,136],[0,145]],'#202044');
   for(let i=0;i<32;i++){
     const x=Math.floor(rnd()*148),y=87+Math.max(0,x-110)*.58+rnd()*7;
     const h=16+rnd()*18;
     poly([[x,y],[x+13,y-3],[x+25,y+11],[x+24,y+h*.7],[x+15,y+h],[x-6,y+h*.6]],'#353456');
     poly([[x+13,y-3],[x+25,y+11],[x+24,y+h*.6],[x+17,y+14]],'#54416b');
     rect(x+5,y-2,12,2,edge);
   }
   for(let i=0;i<25;i++){
     const x=rnd()*76;
     pine(x,95,(rnd()*.5+.45)*(68-x*.4),pick(['#29284e','#232445','#333059']));
   }
   house(44,98,26,14,edge);house(67,99,30,18,'#cf6550');house(121,107,24,14,edge);
   for(let i=0;i<28;i++){
     const x=rnd()*180,y=126+16*(1-x/185)+rnd()*11;
     oval(x,y,5+Math.round(rnd()*12),3,'#181e3a');rect(x,y+3,10+rnd()*15,1,'#768db7');
   }
   for(let j=0;j<24;j++)pine(rnd()*67,151,10+rnd()*37,ink);
 },right);
}
function tower(x,right){
 const red=right?'#d94c39':'#168087',shade=right?'#822f4d':'#17526d',light=right?eastLight:westLight;
 placeAt(x,104,()=>{
   // Tapered stone tower with a lit side facing the channel.
   poly([[-20,0],[-11,-54],[11,-54],[20,0]],ink);
   for(let y=-52;y<0;y++){
     const w=9+Math.floor((y+52)*.15),band=(y<-38||y>-26&&y<-12);
     rect(-w,y,w*2,1,band?shade:'#93789a');
     rect(-w*.4,y,w*1.4,1,band?red:'#ffcf9c');
     rect(w*.52,y,w*.48,1,band?(right?'#ff8750':'#40ceb6'):shine);
   }
   rect(-6,-14,11,14,ink);rect(-4,-12,7,11,'#803a3d');rect(-3,-11,5,5,gold);
   for(const y of [-46,-31,-22]){
     rect(2,y,5,7,ink);rect(3,y+1,3,5,gold);
   }
   rect(-21,-57,42,6,ink);rect(-19,-56,38,2,'#d07c59');
   rect(-11,-77,22,20,ink);rect(-9,-74,18,15,light);
   rect(-5,-73,10,12,foam);
   rect(-16,-79,32,4,ink);
   poly([[-15,-79],[0,-91],[16,-79]],ink);
   poly([[-10,-80],[0,-88],[11,-80]],red);
   line(1,-87,9,-80,gold);rect(-1,-95,2,7,ink);dot(-1,-96,gold,3);
   for(let j=-19;j<=19;j+=6)rect(j,-63,1,7,ink);
   rect(-20,-63,40,1,ink);rect(-23,-1,46,5,ink);rect(-25,4,50,3,'#55405f');
   halo(0,-67,35,light+'9a');
 },right);
}
function shore(){
 randomState=4331;cliffs(false);cliffs(true);
 tower(102,false);tower(618,true);
 for(const right of [false,true])placeAt(right?W:0,0,()=>{
   for(let i=0;i<55;i++){
     const x=rnd()*166,y=152+x*.25+rnd()*25;
     oval(x,y,Math.round(7+rnd()*20),Math.round(8+rnd()*19),ink);
   }
   for(let i=0;i<29;i++)pine(rnd()*143,203,19+rnd()*43,'#111931');
   for(let j=0;j<130;j++){
     const x=rnd()*155,y=191+x*.07-rnd()*15;
     rect(x,y,3,2,pick(['#f48466','#247c88','#40466d','#d0545e']));
   }
 },right);
}
function pennant(x,y,color){
 rect(x-1,y,2,17,ink);
 poly([[x+1,y],[x+25,y+1],[x+17,y+5],[x+24,y+10],[x+1,y+9]],color);
 rect(x+2,y+1,9,2,shine);
}
function flagship(k){
 const c=sails[k];
 placeAt(85,121,()=>{
   line(-51,-3,-76,-35,ink,3);line(-75,-35,-17,-105,ink);
   line(-17,-105,57,-31,ink);line(35,-88,61,-10,ink);
   rect(-19,-109,5,94,ink);rect(-17,-110,2,94,'#d67e43');
   rect(33,-88,4,69,ink);rect(34,-86,2,56,'#d67e43');
   pennant(-17,-108,'#ed5441');pennant(35,-94,c);
   poly([[-70,-39],[-24,-89],[-28,-38]],ink);
   poly([[-65,-42],[-26,-84],[-32,-42]],'#ffc67e');
   poly([[-61,-43],[-28,-80],[-40,-45]],foam);
   for(const [x,y,w,h] of [[33,-79,39,43],[-18,-92,54,27],[-17,-62,63,34]]){
     rect(x-w/2-4,y-2,w+8,4,ink);rect(x-w/2-3,y-1,w+6,1,'#eda452');
     for(let i=0;i<h;i++){
       const f=i/h,u=Math.round(x-w/2-7*Math.sin(f*3)-3*f);
       rect(u-2,y+i,w+4,1,ink);
       rect(u,y+i,w,1,'#e07949');rect(u,y+i,w-5,1,'#ffcd77');
       rect(u+1,y+i,w-12,1,i>=h-5?c:'#fff0b6');
       if(i<h-5)rect(u+2,y+i,5,1,foam);
     }
     line(x-w/2-4,y+h,x+w/2-3,y+h,ink,2);
   }
   poly([[-23,-58],[-10,-46],[-23,-34],[-36,-46]],c);gem(-23,-46,foam);
   rect(28,-30,31,17,ink);rect(31,-28,24,10,'#814352');
   for(let x=33;x<55;x+=6)rect(x,-26,4,6,gold);
   rect(25,-34,37,5,ink);rect(26,-33,35,2,c);
   poly([[-71,-28],[-36,-21],[31,-21],[68,-27],[50,-2],[29,2],[-43,2]],ink);
   poly([[-65,-24],[-41,-18],[30,-18],[62,-23],[48,-5],[29,-1],[-42,-1]],'#703242');
   poly([[-64,-24],[-34,-19],[30,-19],[60,-23],[53,-16],[-49,-12]],'#bb5340');
   line(-68,-26,-34,-20,gold,2);rect(-35,-20,68,2,gold);line(32,-20,63,-25,gold,2);
   rect(-41,-5,85,2,'#e48843');
   for(let x=-36;x<=46;x+=13){oval(x,-11,4,4,ink);dot(x-1,-12,gold,3)}
   for(const x of [-53,61]){
     rect(x-2,-38,4,19,ink);rect(x-5,-35,10,11,ink);rect(x-3,-34,6,8,gold);
     halo(x,-30,16,'#ffa339aa');rect(x-2,-33,4,6,foam);
   }
 });
}
function little(k){
 placeAt(20,28,()=>{
   rect(-2,-25,2,23,ink);rect(-1,-26,10,4,sails[k]);
   poly([[-2,-23],[-16,-9],[-3,-9]],ink);poly([[-4,-20],[-13,-10],[-4,-10]],shine);
   poly([[1,-22],[12,-21],[15,-9],[1,-7]],ink);poly([[1,-21],[11,-20],[13,-10],[1,-9]],'#ffdf96');
   rect(2,-17,9,4,sails[k]);
   poly([[-19,-8],[-8,-6],[17,-8],[12,0],[-11,0]],ink);
   rect(-11,-5,23,2,'#c65a3b');rect(-7,-5,5,2,gold);dot(11,-9,shine,2);
 });
}
function lights(t){
 for(const sign of [-1,1]){
   const x=W/2+sign*258,col=sign<0?westLight:eastLight;
   const y=75+Math.sin(.73*t+sign)*11;
   poly([[x,36],[x-sign*216,y-19],[x-sign*216,y+17],[x,39]],col+'30');
   poly([[x,37],[x-sign*194,y-10],[x-sign*194,y+9]],col+'22');
   halo(x,37,25+4*Math.sin(t*2),col+'a0');dot(x-2,35,foam,5);
 }
}
function water(t){
 randomState=196;
 for(let i=0;i<185;i++){
   const a=rnd(),x=rnd()*W,y=seaY+rnd()*100;
   rect(x+4*Math.sin(t*1.9+i),y,1+a*10,1,i%4?'#899ed9':'#f6dbbb');
 }
 for(const side of [-1,1]){
   const col=side<0?westLight:eastLight;
   for(let j=0;j<90;j++){
     const dy=rnd()*91;
     rect(360+side*(132+dy*.52)+(rnd()-.5)*(17+dy*.46)+4*Math.cos(t+j),dy+104,2+rnd()*12,1,col+'90');
   }
 }
}
function paint(canvas,actions,k,t,progress=1){
 const sky=background('sky',dusk),isles=background('isles',shore);
 const ships=actions.map((_,i)=>background('small'+i,()=>little(i),40,32));
 const arriving=progress<1;
 const large=k<size?background('big'+k,()=>flagship(k),170,128):null;
 const leaving=arriving?background('big'+(k-1),()=>flagship(k-1),170,128):null;
 useCanvas(canvas);ctx.drawImage(sky,0,0);water(t);ctx.drawImage(isles,0,0);
 lights(t);
 for(let i=0;i<4;i++){
   const x=Math.round(256+14*i+7*Math.cos(t*.54+i*.4)),y=Math.round(39+4*Math.sin(t+i));
   const wing=Math.round(3*Math.sin(t*3+i));
   line(x-4,y-wing,x,y,ink);line(x,y,x+4,y-wing,ink);
 }
 const n=[0,0];let transit;
 actions.forEach((side,i)=>{
   const rank=n[side===1?1:0]++,row=Math.floor(rank/3),col=rank%3;
   const x=360+side*(161-37*col+row*1),y=129+30*row+Math.round(Math.sin(i+t*1.6));
   if(i===k-1&&arriving){transit={side,x,y};return}
   placeAt(x,y,()=>{
     oval(0,1,18,2,'#1a2c56');rect(-18,1,28,1,side<0?westLight:eastLight);
     ctx.drawImage(ships[i],-17,-25,34,27);
   },side===1);
 });
 const middle=178+Math.round(2*Math.sin(1.6*t));
 if(large){
   placeAt(360,middle+Math.round((1-progress)*145),()=>{
     oval(0,3,65,3,'#162451');
     ctx.scale(.91,.91);ctx.drawImage(large,-85,-121);
     for(let i=0;i<9;i++)rect(-65+i*14+2*Math.cos(i+t*2),2+i%3,5+i*1.2,1,foam);
     halo(61,-30,16,'#ffb34178');halo(-53,-30,16,'#ffb34178');
   });
 }else{
   placeAt(360,middle,()=>{
     rect(-2,-39,4,40,ink);oval(0,0,16,4,ink);oval(0,-2,15,3,'#db6c3a');
     oval(0,-26,12,12,ink);oval(0,-26,10,10,gold);gem(0,-26,foam);
   });
 }
 if(transit){
   const {side,x,y}=transit,p=progress,scale=.91-.71*p;
   placeAt(360+(x-360)*p,middle+(y-middle)*p-10*Math.sin(p*Math.PI),()=>{
     ctx.scale(scale,scale);ctx.drawImage(leaving,-85,-121);
     rect(-59,1,129,2,foam);
   },side===1);
 }
}
