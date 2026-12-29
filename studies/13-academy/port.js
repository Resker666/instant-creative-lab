// Hand-placed scenery, drawn directly into an integer pixel grid.
const W=480,H=272;
const skyCache=new Map();
function pines(x,y,h){
 rect(x-1,y-h,2,h,'#392f3c');
 for(let n=0;n<4;n++){
   const z=y-h+n*.18*h,a=Math.round(h*(.115+.024*n));
   poly([[x,z],[x+a,z+h*.34],[x-1,z+h*.30],[x-a,z+h*.35]],'#144654');
   poly([[x,z],[x,z+h*.27],[x-a,z+h*.35]],'#23735c');
   line(x,z,x-a,z+h*.34,'#8fae62');
 }
}
function headland(x,y,rx,ry){
 const height=[];let rock;
 for(let j=-rx;j<rx;j++){
   const h=Math.max(0,(1-(j/rx)**2)*(.83+.09*Math.sin(j*.29)+.07*Math.cos(j*.13)));
   const k=Math.round(h*ry);
   height.push(k);
   if(!rock||rnd()<.11)rock=pick(['#476677','#507185','#3c5f79','#668084']);
   rect(x+j,y-k,1,k,rock);
   if(k>8)rect(x+j,y-k+8+rnd()*8,1,k*.32,'#aabb9644');
   rect(x+j,y-k,1,Math.min(k,6+7*rnd()),'#466f5a');
   rect(x+j,y-k-2,1,3,pick(['#819952','#aabd58','#e0d06e']));
   if(j%4===0)rect(x+j,y,3,2,'#b39468');
 }
 for(let j=0;j<rx*.37;j++){
   const k=Math.floor(rnd()*rx*1.9);
   pines(x+k-rx,y-height[k]+2,5+Math.floor(rnd()*15));
 }
}
function blossom(x,y,r,late){
 const col=late?['#773c47','#b94733','#fc7d35','#ffad45','#ffdc7d']:
  ['#92475f','#c8566e','#f88588','#ffad99','#ffd9b1'];
 for(let j=0;j<33;j++){
   const a=rnd()*TAU,b=Math.sqrt(rnd())*r,u=x+Math.cos(a)*b,v=y+Math.sin(a)*b*.66,w=(.13+rnd()*.24)*r;
   oval(u,v,w,w*.78,col[0]);oval(u+1,v-2,w*.96,w*.72,col[1]);
   oval(u+2,v-4,w*.9,w*.69,col[2]);oval(u+4,v-6,w*.72,w*.52,col[3]);
   for(let n=0;n<8;n++)rect(u+(rnd()-.2)*w,v-rnd()*w,w*rnd()*.42,2,pick(col.slice(2)));
 }
}
function rippleRidge(y,amplitude,tone){
 let z=0;
 for(let x=0;x<W;x++){
   z=z*.86+(rnd()-.5)*1.5;
   const h=Math.round((.55+.27*Math.cos(.038*x+y)+.14*Math.cos(.091*x+y)+.09*Math.cos(.22*x))*amplitude+z);
   rect(x,y-h,1,h+4,tone);
 }
}
function windhouse(){
 poly([[59,122],[66,68],[90,68],[100,122]],'#4f3144');
 poly([[61,120],[68,70],[89,70],[98,120]],'#b8734d');
 poly([[72,120],[73,72],[89,72],[97,120]],'#ffcd82');
 poly([[83,120],[82,72],[89,72],[96,120]],'#ffecac');
 poly([[59,73],[77,45],[99,73]],'#572e42');
 poly([[63,71],[78,46],[96,71]],'#c84631');
 poly([[79,46],[96,71],[84,71]],'#ffa040');
 rect(74,105,8,16,dark);rect(86,90,5,8,dark);
}
function lensHouse(){
 rect(48,87,61,32,dark);rect(50,88,57,28,'#d88852');
 rect(78,89,29,27,'#ffda8b');
 for(let j=0;j<5;j++)rect(54+j*10,95,5,13,dark);
 oval(78,88,33,6,dark);
 for(let k=0;k<29;k++){
   const r=Math.sqrt(29*29-k*k);
   rect(78-r,86-k,2*r,1,'#203f58');
   rect(74-r*.52,86-k,r*1.42,1,'#277787');
   rect(78+r*.31,86-k,r*.52,1,'#64a99b');
 }
 line(82,76,124,47,dark,12);line(84,76,124,48,'#3e657a',7);
 line(116,44,125,56,'#f69b43',4);line(93,63,100,73,'#ffd478',3);
}
function shoreVillage(i){
 headland(72,140,113,29);
 for(let j=0;j<12;j++)pines(8+rnd()*48,121,16+rnd()*34);
 for(let j=0;j<6;j++)if(j<2||j>3)hut(24+j*22,126+Math.sin(j)*3,j%2?'#237f85':'#b8352c');
 if(i===0)tower();
 if(i===1)windhouse();
 if(i===2)lensHouse();
 if(i===3){
   for(let j=0;j<3;j++){
     placeAt(51+j*33,119+j*3,()=>{
       line(0,0,0,-60,dark,2);
       poly([[2,-54],[23,-8],[2,-9]],'#ffda80');
       poly([[-2,-53],[-26,-12],[-3,-8]],'#fff4c7');
       line(-2,-60,-16,-59,'#e8522c',3);line(-20,-19,-3,-18,'#327c8b',3);
     });
   }
 }
 hut(119,130,'#a83131');hut(151,128,'#ca4c32');
 for(let j=0;j<14;j++)rect(32+rnd()*124,137+rnd()*3,5+rnd()*9,1,'#f3cb86');
}
function harbour(i,tide,late){
 randomState=1239+i*47;
 const y=late?83:77;
 stripe(0,131,late?['#285783','#997499','#ff9570','#ffce78','#ffe39a']:
  ['#2a78b3','#57b7d7','#89dcdf','#ffeeae','#ffd488'],W);
 const colors=late?['#ffe4a4','#fb9b6e','#c56869']:['#fff7c7','#fbd79e','#adb6bd'];
 cloud(63,58,33,...colors);cloud(421,61,48,...colors);cloud(206,43,14,...colors);
 cloud(156,86,29,...colors);cloud(367,99,17,...colors);
 for(let j=0;j<42;j++)rect(rnd()*W,65+rnd()*49,8+rnd()*62,1,pick(['#ffeed886','#ffefad6e','#fffbdf5c']));
 halo(288,y,72,'#fff8acdb');oval(288,y,23,23,'#ffdf86');oval(288,y,21,21,'#fffadc');
 rippleRidge(125,31,late?'#b67076':'#8cb8b2');rippleRidge(129,20,late?'#79597b':'#4f8c9b');
 stripe(128,H,late?['#ae7583','#5c7392','#2d657f','#16546b']:
   ['#45a4b1','#188bad','#1bafbe','#259999','#125867'],W);
 for(let n=0;n<2050;n++){
   const u=rnd()*W,v=128+rnd()*122;
   rect(u,v,rnd()*20+1,1,pick(['#16456c46','#77f7e854','#16477566','#75ecd052']));
 }
 for(let j=0;j<605;j++){
   const v=rnd()*105;
   rect(288+(rnd()+rnd()-1)*(26+.55*v),128+v,2+rnd()*13,1,
     pick(v<18?['#fffbd1','#ffe9a3','#ffb764']:['#f8faac96','#f5bb7077','#fffbc477']));
 }
 headland(473,141,118,47);
 for(let n=0;n<13;n++)pines(435+rnd()*59,110,21+rnd()*59);
 shoreVillage(i);
 for(let n=0;n<58;n++){
   const left=rnd()<.63;
   rect(left?rnd()*171:370+rnd()*106,140+rnd()*8,4+rnd()*16,1,pick(['#f2e197','#f6ffdc','#378488']));
 }
 // Beach and the tide line.
 const retreat=[17,0,8][tide];
 for(let u=0;u<350;u++){
   const b=177+u*.31+Math.sin(u*.044)*8+retreat;
   rect(u,b,1,101,'#fff4be');rect(u,b+3,1,101,'#efa961');rect(u,b+7,1,101,'#ffd384');
   if(rnd()<.45)dot(u,b+8+rnd()*9,'#df9856',2);
 }
 for(let j=0;j<9;j++){
   const a=rnd()*140,b=196+retreat+a*.28+rnd()*8;
   oval(a,b,6,2,'#d89753');rect(a,b-2,4,2,'#fff1ad');
 }
}
function pier(){
 for(const x of [179,222,274,331,372,425]){
   rect(x-4,215,10,59,dark);rect(x-2,216,6,56,'#7a4337');rect(x-1,216,2,56,'#bf7351');
 }
 rect(142,219,338,11,dark);rect(143,220,337,4,'#a95337');rect(151,221,329,1,'#f3a15b');
 rect(142,208,338,12,'#482a35');
 for(let j=0;j<24;j++){
   const x=143+j*15;
   rect(x,209,14,10,pick(['#de8049','#f2924d','#d07440']));line(x,209,x+13,209,'#ffd07e');
   rect(x+2,212,7,1,'#ac5639');rect(x+6,215,7,1,'#ffb969');dot(x+2,217,dark);
 }
 for(const x of [148,210,331,412]){
   rect(x-6,197,12,32,dark);rect(x-4,198,8,30,'#894334');rect(x-2,199,3,29,'#bf7040');
   oval(x,197,6,3,dark);oval(x,196,5,2,'#ec9c51');rect(x-6,203,12,2,'#ffe6a0');
 }
}
function bank(left,late){
 for(let u=0;u<130;u++){
   const x=left?u:W-1-u;
   const y=left?154+u*.95:152+.92*u;
   const v=y+Math.cos(u*.13)*6+Math.sin(u*.08)*8;
   rect(x,v,1,H,'#243d44');rect(x,v-4,1,4+rnd()*10,'#427245');
   rect(x,v-6,1,5,pick(['#b1bc43','#7ca742','#b3d055']));
   if(rnd()<.45)rect(x,v-7-rnd()*6,1,6,'#8fa532');
 }
 for(let j=0;j<25;j++){
   const u=rnd()*138,x=left?u:W-1-u,v=176+u*.85+rnd()*42;
   oval(x,v,9+rnd()*16,8+rnd()*11,'#123940');
   oval(x+2,v-4,9,8,'#215b44');
   for(let n=0;n<22;n++){
     const a=x+(rnd()-.5)*24,b=v-12+rnd()*13;
     rect(a,b,3,2,pick(['#78a638','#8cac39','#34643b','#358148']));
     if(n%4===0)rect(a,b-2,2,3,pick(['#fff8ae','#ff974d','#ffc353','#ff7d62']));
   }
 }
}
function canopy(late){
 poly([[0,200],[16,184],[20,119],[45,68],[86,39],[136,21],[84,30],[50,48],[65,14],[41,32],[27,68],[17,82],[0,31]],'#35253a');
 line(19,154,17,104,'#733e3a',4);line(18,105,45,61,'#985240',4);
 line(43,60,92,31,'#ac694b',2);line(40,61,50,30,'#b26542',2);
 for(const [x,y,r] of [[14,43,42],[4,3,56],[57,17,39],[107,8,37],[152,3,25],[4,83,24],[475,25,45],[437,4,31]])blossom(x,y,r,late);
}
function sceneryLayer(i,tide,late){
 const key=[i,tide,late].join('.');
 if(!skyCache.has(key)){
   const back=surface(W,H);useCanvas(back);harbour(i,tide,late);
   const front=surface(W,H);useCanvas(front);pier();canopy(late);bank(true,late);bank(false,late);
   skyCache.set(key,[back,front]);
 }
 return skyCache.get(key);
}
const faces=[];
function face(i){
 if(!faces[i]){
   const a=surface(110,136);portrait(a,i,1);faces[i]=a;
 }
 return faces[i];
}
function observer(a,i,t){
 const color=palettes[i];
 oval(227,214,23,3,'#73333399');
 const head=face(i);useMain(a);
 const dy=Math.round(Math.sin(t*2.7));
 placeAt(226,213,()=>{
   for(const x of [-8,3]){
     rect(x,-16,7,18,dark);rect(x+1,-15,5,11,'#34516a');
     rect(x+1,-3,5,3,'#b96833');rect(x,-1,8,2,'#402237');
   }
   rect(-12,-26,25,16,dark);rect(-10,-20,21,8,color.coat);
   ctx.drawImage(head,0,0,110,130,-21,-60+dy,43,50);
   poly([[-16,-25],[0,-21],[16,-26],[16,-12],[0,-8],[-16,-12]],dark);
   poly([[-14,-24],[-1,-20],[-1,-10],[-14,-14]],'#fff1bb');
   poly([[1,-20],[14,-24],[14,-14],[1,-10]],'#ffc676');
   line(-12,-20,-5,-18,'#b37b53');line(3,-17,12,-20,'#9e7048');
   rect(-17,-19,5,6,dark);rect(12,-19,6,6,dark);
   rect(-16,-19,4,4,'#ffba73');rect(13,-19,4,4,'#ffba73');
 });
}
function useMain(a){ctx=a.getContext('2d');ctx.imageSmoothingEnabled=false}
function cargo(action){
 placeAt(273,211,()=>{
   for(let j=0;j<4;j++){
     const x=-17+j*9;
     if(action===0){
       oval(x,-13-j%2*3,6,8,dark);oval(x,-14-j%2*3,5,6,'#8bc9c4');
       line(x,-9,x-3,-17,'#3b77a6',2);rect(x+1,-18-j%2*3,2,2,dark);
     }else if(action===1){
       oval(x,-15,7,7,dark);oval(x,-15,6,6,'#ffa585');
       line(x,-11,x+3,-19,'#ffdc9d',2);line(x-2,-11,x-4,-18,'#fff5cf');
     }else{
       for(let k=0;k<3;k++)line(x,-8,x+4-k*4,-24-k*3,'#ffe348',3);
       line(x,-12,x+3,-28,'#ae6c2a',1);
     }
   }
   rect(-23,-14,45,16,dark);rect(-21,-12,41,12,'#bb6438');
   for(let j=0;j<3;j++)rect(-21,-12+4*j,40,2,'#f4ad52');
   for(let v of [-18,12]){rect(v,-13,4,14,'#733736');rect(v,-12,2,12,'#ffe9ac')}
 });
}
function renderPort(canvas,i,r,t){
 const late=r.day>=SHIFT,[bg,fg]=sceneryLayer(i,r.tide,late);
 useCanvas(canvas);ctx.drawImage(bg,0,0);
 randomState=237;
 for(let j=0;j<180;j++){
   const x=21+436*rnd(),y=132+82*rnd();
   if(y<149&&(x<185||x>350)||x<160&&y>176+x*.3)continue;
   const g=Math.sin(t*2.1+j);
   if(g>0)rect(x+5*Math.sin(t+j),y,g*11+1,1,Math.abs(x-288)<48?'#ffefb0':'#90ece3b2');
   if(g>.98&&j%2)rect(x+4+5*Math.sin(t+j),y-2,1,5,shine);
 }
 for(let j=0;j<6;j++){
   const x=161+Math.sin(.21*t+j*.27)*40+j*9,y=68+14*Math.cos(.71*t+j*1.4);
   const a=1+3*Math.sin(4*t+j);
   line(x-4,y+a,x-2,y-2,'#283450');line(x-2,y-2,x,y,'#283450');line(x,y,x+2,y-2,'#283450');line(x+2,y-2,x+4,y+a,'#283450');
 }
 if(i===1)for(let j=0;j<4;j++){
   const ang=t*.4+j*Math.PI/2;
   line(78,69,78+36*Math.cos(ang),69+36*Math.sin(ang),'#623640',3);
   line(78+13*Math.cos(ang),69+13*Math.sin(ang),78+35*Math.cos(ang),69+35*Math.sin(ang),'#ffe7b3',5);
   oval(78,69,4,4,dark);
 }
 if(i===0)halo(89,61,17+6*Math.sin(2*t),'#ff9b4780');
 const x=353+Math.sin(t*.23)*30,y=173+Math.round(Math.sin(t*2)*2);
 for(let k=0;k<10;k++)rect(x-16+Math.sin(k+t)*6,y+8+k*2,29-k*2,1,'#ad554956');
 placeAt(x,y,()=>{ctx.scale(1.4,1.4);sailboat(0,0,'#ee4426')});
 sailboat(152+12*Math.sin(t*.2),158+Math.cos(t*1.8),'#ffa82c');
 ctx.drawImage(fg,0,0);
 observer(canvas,i,t);cargo(r.action);
 for(let n=0;n<19;n++){
   const f=(t*13+n*33)%H,u=n*67%W+Math.sin(t+n)*16+f*.42;
   rect(u,f,3,1,late?'#ffae39':'#ffb29d');dot(u+1,f+1,'#fff1c1');
 }
}
