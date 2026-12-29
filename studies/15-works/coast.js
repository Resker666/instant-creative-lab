// Seaside machine shop. Scenery is cached, moving parts are drawn separately.
const W=680,H=157;
const roofs=[
 ['#842e38','#cf4130','#f4562e','#ff9b48'],
 ['#493352','#773a69','#bd537b','#ff9984'],
 ['#25415a','#1e706b','#369d80','#8fce91'],
 ['#2e3956','#315886','#397eab','#7cc7cd']
];
function wheel(x,y,r,t,teeth=14){
 const point=(a,d)=>[x+Math.cos(a)*d*r,y+Math.sin(a)*d*r];
 const rim=(inner,outer,top,base,mid)=>{
   for(let j=0;j<teeth;j++){
     const a=t+j*TAU/teeth,b=a+TAU/teeth;
     poly([point(a,inner),point(b,inner),point(b,outer),point(a,outer)],base);
     line(...point(a,outer),...point(b,outer),Math.sin(a)<0?top:mid,2);
     line(...point(a,inner),...point(b,inner),mid,1);
     line(...point(a,inner),...point(a,outer),'#5d3434',1);
     dot(...point(a+.12,(inner+outer)/2),'#f8a24a',2);
   }
 };
 for(let n=0;n<2;n++){
   const u=n?0:6;
   x+=u;
   for(let j=0;j<teeth;j++){
     const a=t+j*TAU/teeth;
     line(...point(a,.04),...point(a,.89),'#482637',5);
     line(...point(a,.04),...point(a,.89),n?'#ae522b':'#78362b',3);
     line(...point(a,.28),...point(a,.78),n?'#fc9646':'#ac5633');
     const [px,py]=point(a,1.01);
     if(!n){
       rect(px-8,py-1,11,5,'#402133');rect(px-8,py-2,11,3,'#934331');
       rect(px-8,py-2,11,1,'#ef9047');
     }
   }
   rim(.78,.96,n?'#ffbc55':'#bd5831',n?'#b6582c':'#682633','#532638');
   x-=u;
 }
 for(const [d,col] of [[.32,'#392539'],[.265,'#b85d30'],[.2,'#f1a63f'],[.15,'#713738'],[.085,'#271f37']]){
   const z=Math.round(d*r);oval(x,y,z,z,col);
 }
 dot(x-2,y-2,shine,2);
}
function bush(x,y,r,lit=true){
 const shades=lit?['#154854','#177361','#439443','#89ba46','#d4db5a']:['#19364b','#23565b','#248267','#6c993c','#abc942'];
 for(let j=0;j<22;j++){
   const px=x+(rnd()-.5)*r*2,py=y-(r*.6)*(1-Math.abs(px-x)/r)+rnd()*r*.5,d=Math.round(2+r*rnd()*.41);
   oval(px,py,d,d,shades[0]);oval(px,py-2,d-1,d-1,shades[1]);
   oval(px-1,py-3,d-2,d-2,shades[2]);
   for(let u=0;u<6;u++)rect(px+(rnd()-.5)*d*2,py-d*rnd()-3,1+3*rnd(),2,pick(shades.slice(2)));
 }
}
function rock(x,y,w,h){
 const shades=['#3b3450','#584256','#836057','#af7453','#d39a61'];
 for(let j=0;j<w;j+=4){
   const high=(h-j*h/w)*(.64+.36*rnd());
   rect(x+j,y-high,7,high,shades[0]);rect(x+j,y-high,4,high*.7,pick(shades.slice(1,4)));
   rect(x+j,y-high,6,rnd()*high*.3,shades[4]);
 }
}
function shed(x,y,w,h,pal){
 // Planked siding, masonry footings, shutters and shingled gable.
 const left=x-w/2,right=x+w/2;
 rect(left-2,y,w+5,h,'#402533');rect(left,y,w,h,'#ae643d');
 for(let j=0;j<h;j+=4){
   rect(left,y+j,w,3,j%8?'#d88648':'#c67741');
   rect(left,y+j,w,1,'#ffc660');rect(left+rnd()*w*.62,y+j+1,4+rnd()*7,1,'#9b5031');
 }
 for(const u of [left,x-2,right-4]){
   rect(u,y,5,h,'#653134');rect(u,y,2,h,'#9f5030');rect(u,y,1,h,'#ffb05c');
 }
 const q=Math.round(w*.5);
 for(let j=0;j<q;j++){
   rect(x-j,y-q+j,2*j+1,1,j%5?'#ffdb8c':'#e99355');
 }
 rect(x-2,y-q,5,q,'#663137');
 for(const flip of [false,true])placeAt(x,y,()=>{
   for(let j=0;j<q+8;j++){
     rect(j,j-q,1,9,'#46263a');rect(j,j-q-4,1,8,pal[1]);
     rect(j,j-q-5,1,3,pal[3]);rect(j,j-q+4,1,2,'#914131');
     if(j%5===0)rect(j,j-q-2,1,4,pal[0]);
   }
 },flip);
 rect(left-3,y+1,w+7,4,'#713532');rect(left-3,y,w+7,1,'#f5aa55');
 const d=Math.floor(w*.12);
 oval(x,y-q*.35,d+2,d+2,'#ffba55');oval(x,y-q*.35,d,d,'#43263a');
 oval(x,y-q*.35,d-2,d-2,'#24758b');
 rect(x-1,y-q*.35-d,2,d*2,'#ffec9b');rect(x-d,y-q*.35,2*d,2,'#ffec9b');
 for(const u of [x-w*.26,x+w*.26]){
   rect(u-9,y+10,18,h-15,'#723133');rect(u-7,y+12,14,h-19,'#35273a');
   for(let j=0;j<2;j++)for(let b=0;b<2;b++){
     rect(u-6+7*j,y+13+b*8,5,6,'#f69339');rect(u-6+7*j,y+14+b*8,4,5,'#ffda70');
     dot(u-6+7*j,y+16+b*8,shine,2);
   }
   rect(u-10,y+9,20,2,'#ffe39a');rect(u-10,y+28,20,3,'#612f34');
 }
}
function tiled(x,y,w,h,pal){
 for(let j=0;j<h;j++){
   const l=Math.round(j*.89);
   rect(x-l,y+j,w+2*l,1,pal[j%6===0?0:j%6===1?3:j%6<4?2:1]);
   for(let u=x-l+(j%12<6?4:1);u<x+w+l;u+=8){
     rect(u,y+j,1,1,pal[0]);if(j%6<4)dot(u+1,y+j,pal[3]);
   }
 }
 rect(x-h+2,y+h,w+h*2-4,5,'#4c2839');rect(x-h+1,y+h,w+h*2-2,2,'#f59041');
}
function landscape(i){
 if(rooms.has(i))return rooms.get(i);
 const pic=surface(W,H);useCanvas(pic);randomState=3127;
 stripe(0,89,['#267db4','#47b7d7','#90e0df','#ffecb5'],W);
 halo(304,52,67,'#fff6bfb0');oval(304,52,18,18,'#fff7c7');
 for(const [x,y,r] of [[8,55,26],[96,41,22],[166,47,10],[209,55,14],[424,35,23],[593,48,30],[349,68,9]]){
   cloud(x,y,r,'#fffada','#ffe1ae','#f7c095');
 }
 for(let n=0;n<36;n++)rect(20+rnd()*632,29+rnd()*40,6+26*rnd(),1,'#fff3bb88');
 for(let j=0;j<3;j++){
   let noise=0;
   for(let x=0;x<W;x++){
     noise=noise*.92+(rnd()-.5)*2;
     const y=Math.round(73+j*5+Math.sin(x*.052+j)*6+Math.sin(x*.013+j)*10+noise*.8);
     if(y<89)rect(x,y,1,89-y,['#78bac3','#5c90a7','#467891'][j]);
   }
 }
 stripe(88,H,['#2d8ba9','#20adbd','#2e9db7','#206493'],W);
 for(let k=0;k<1800;k++){
   const x=rnd()*W,y=88+rnd()*73;
   rect(x,y,rnd()*12,1,pick(['#b9ffdf88','#40d7cf99','#24689977','#19558055']));
 }
 for(let k=0;k<240;k++){
   const h=rnd()*68;rect(304+(rnd()-.5)*(30+h*.87),88+h,rnd()*9,1,pick(['#ffdd84','#fff8b2','#fff6cdcc']));
 }
 rock(0,106,249,60);
 for(let j=0;j<22;j++)bush(j*10,64+j*1.18,6);
 for(const x of [81,122,150,193])hut(x,81+x*.04,'#c64834');
 placeAt(102,8,()=>{ctx.scale(.62,.62);tower()});
 for(let n=0;n<86;n++)rect(rnd()*245,105+rnd()*5,2+rnd()*8,1,'#cff5ddad');
 for(let j=0;j<12;j++)bush(687-j*18,80+j*.9,19);
 // Pier and the machine shop.
 for(let j=0;j<14;j++){
   const x=401+j*20;
   rect(x,111,7,46,'#40283a');rect(x,116,4,23,'#995236');rect(x,112,2,23,'#ec994b');
   line(x+4,140,x+23,115,'#583137',3);
 }
 for(let x=413;x<W;x++)rect(x,115,1,2+rnd()*42,'#1a3a5080');
 const p=roofs[i];
 for(let j=0;j<3;j++)rect(393,111+4*j,290,4,['#ffb45b','#9a5235','#49253a'][j]);
 rect(456,52,165,59,'#593039');
 for(let y=53;y<111;y+=4){
   rect(456,y,164,3,'#b66236');rect(456,y,164,1,'#ed9a49');
 }
 for(const x of [470,526,606]){
   rect(x,76,23,35,'#432638');rect(x+2,77,19,34,'#733339');
   for(let j=0;j<4;j++)rect(x+4+4*j,78,2,33,'#ae4a32');
   line(x+2,82,x+19,104,'#ffab5b',2);line(x+20,82,x+2,104,'#ffab5b',2);
 }
 rect(579,12,16,38,'#583243');rect(581,12,9,36,'#af5240');
 for(let k=0;k<7;k++)rect(579,13+5*k,14,1,'#ea8152');
 rect(576,10,22,6,'#462a39');rect(576,10,22,2,'#fed079');
 tiled(482,30,114,36,p);
 shed(512,66,72,45,p);
 for(const x of [441,448,545,567,618]){
   rect(x,80,4,31,'#563036');rect(x,80,1,31,'#eca84d');
 }
 for(const x of [424,474,521,556,573])bush(x,114,7);
 for(let n=0;n<4;n++){
   rect(430+n*3,100-n*2,19,11,'#603638');rect(431+n*3,100-n*2,17,9,'#c57b39');
   line(431+n*3,100-n*2,447+n*3,108-n*2,'#ffbe58',2);
 }
 for(let j=0;j<10;j++)bush(679-j*3,166-j*3,18);
 for(const flip of [true,false])placeAt(flip?W:0,0,()=>{
   line(8,-2,40,54,'#362b3a',6);line(0,15,80,5,'#443039',6);
   for(let n=0;n<9;n++)bush(n*10,31-n*4,15,false);
   for(let n=0;n<12;n++)bush(n*8,140+n*2,16,false);
   for(let n=0;n<35;n++){
     const x=3+rnd()*77;const y=122+x*.38+10*rnd();
     oval(x,y,2,2,pick(['#ed5432','#ffad37','#ffe2b0']));dot(x,y,shine);
   }
 },flip);
 rooms.set(i,pic);return pic;
}
function drawHarbor(canvas,i,t){
 const background=landscape(i);useCanvas(canvas);ctx.drawImage(background,0,0);
 for(let j=0;j<6;j++){
   const x=226+j*14+Math.round(11*Math.cos(t*.5+j)),y=29+Math.sin(j*2.4)*8;
   const a=2+Math.round(Math.sin(3*t+j)*2);
   line(x-4,y-a,x,y,'#3c455c');line(x,y,x+4,y-a,'#3c455c');
 }
 randomState=723;
 for(let j=0;j<100;j++){
   const x=110+rnd()*350,y=92+rnd()*68;
   if(Math.sin(t*3+j)>0&&!(x>395&&y<124))rect(x+4*Math.sin(t+j),y,3+rnd()*6,1,Math.abs(x-304)<30?'#fff9b8':'#96fbef');
 }
 sailboat(352+19*Math.sin(t*.25),118+Math.cos(t*2),'#ef4035');
 placeAt(264+6*Math.sin(t*.5),103+Math.cos(t*1.5),()=>{ctx.scale(.51,.51);sailboat(0,0,'#e05232')},true);
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   let y=4;
   for(let x=8;x<=240;x++){
     const v=Math.round(-10+32*Math.sin(x*.014));
     line(x-1,y,x,v,'#413349');y=v;
     if(x%16===0){
       const sway=Math.round(3*Math.sin(t*2+x*.1));
       poly([[x-6,y],[x+6,y],[x+sway+1,y+11]],'#743242');
       poly([[x-6,y],[x+5,y],[x+sway,y+9]],pick(['#ffba46','#ff6543','#fff0a1','#36c3a2']));
       dot(x-2,y+1,'#fff797',2);
     }
   }
 },flip);
 wheel(595,102,42,t*.41);
 rect(592,101,7,48,'#512939');rect(594,102,3,47,'#ce7838');
 oval(595,102,5,5,dark);oval(595,101,3,3,'#ffbb62');
 for(let j=0;j<69;j++){
   const z=(j*.18+t*1.23)%1;
   const x=566+rnd()*66;
   rect(x+z*5,146-5*Math.sin(z*Math.PI)*rnd()+rnd()*5,1+rnd()*4,1+rnd(),pick(['#7febd6','#fff9c7','#67d5de']));
 }
 for(let j=0;j<4;j++){
   const a=(t*.4+j*.25)%1;oval(587+a*16,9-a*21,2+Math.round(7*a),2+Math.round(4*a),'#ffefd38c');
 }
}
