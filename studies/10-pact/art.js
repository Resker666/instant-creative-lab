// Small integer rasterizer for original pixel art. One grid cell is one source pixel.
let ctx,randomState=7;
const TAU=2*Math.PI,atTime=(t,n)=>Math.sin(t*n);
function rnd(){randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;return randomState/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)];
function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function dot(x,y,col,w=1){rect(x,y,w,w,col)}
function line(x,y,u,v,col,w=1){
 const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
 for(let j=0;j<=n;j++)dot(x+(u-x)*j/n,y+(v-y)*j/n,col,w);
}
function poly(pts,col){
 const ys=pts.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
 for(let y=lo;y<hi;y++){
   const xs=[];
   for(let i=0;i<pts.length;i++){
     const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length];
     if((y1>y)!==(y2>y))xs.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)));
   }
   xs.sort((a,b)=>a-b);
   for(let j=0;j<xs.length;j+=2)rect(xs[j],y,xs[j+1]-xs[j],1,col);
 }
}
function oval(x,y,rx,ry,col){
 for(let i=-ry;i<=ry;i++){
   const dx=Math.round(rx*Math.sqrt(1-(i/(ry+.35))**2));
   rect(x-dx,y+i,2*dx+1,1,col);
 }
}
function placeAt(x,y,fn,flip=false){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);fn();ctx.restore();
}
function halo(x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g);
}
function stripe(y1,y2,colors,w=500){
 const g=ctx.createLinearGradient(0,y1,0,y2);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));rect(0,y1,w,y2-y1,g);
}
function surface(w,h){
 const a=document.createElement('canvas');
 a.width=w;a.height=h;return a;
}
function useCanvas(a){
 ctx=a.getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,a.width,a.height);
}
const dark='#301f38',shine='#fff1b5';
const palettes=[
 {hair:'#6d322f',gloss:'#b65436',shade:'#442235',coat:'#ee8926',coatHi:'#ffc64b',coatLo:'#b54c28',trim:'#db3e25',skin:'#ffbb82'},
 {hair:'#a44624',gloss:'#ef913f',shade:'#652e28',coat:'#6d8883',coatHi:'#abc09a',coatLo:'#3a555d',trim:'#ac3828',skin:'#f9af70'},
 {hair:'#333450',gloss:'#5a6380',shade:'#221e38',coat:'#216379',coatHi:'#47a394',coatLo:'#193954',trim:'#e69c36',skin:'#ffbc8d'},
 {hair:'#44283d',gloss:'#865065',shade:'#281e35',coat:'#9e4061',coatHi:'#d4676c',coatLo:'#562c50',trim:'#F3B553',skin:'#db8b60'}
];
function gem(x,y,col){
 poly([[x,y-5],[x+2,y-1],[x+5,y],[x+1,y+2],[x,y+5],[x-2,y+1],[x-5,y]],dark);
 poly([[x,y-4],[x+1,y-1],[x+4,y],[x+1,y+1],[x,y+4],[x-1,y+1],[x-4,y],[x-1,y-1]],col);dot(x,y,'#ffffdc');
}
function hairLock(x,y,w,h,p){
 oval(x,y,w,h,dark);oval(x,y,w-1,h-2,p.shade);
 oval(x-1,y-1,w-2,h-3,p.hair);
 line(x-w+2,y-1,x-w+3,y-3,p.gloss,2);rect(x-w+4,y-4,3,2,p.gloss);
}
function beanie(){
 oval(55,30,34,26,dark);
 oval(54,30,32,24,'#b34b28');oval(51,28,29,22,'#f38c21');
 oval(49,25,25,19,'#ffb42c');
 poly([[20,30],[26,17],[38,9],[51,7],[38,13],[29,23],[27,31]],'#ffe170');
 for(let i=-3;i<=3;i++){
   line(52+i*5,12+Math.abs(i)*2,52+i*9,32,'#ce6621',1);
   line(52+i*5-1,12+Math.abs(i)*2,52+i*9-1,32,'#ffe277');
 }
 oval(48,6,9,6,dark);oval(48,6,7,5,'#df7629');oval(46,4,5,3,'#ffcf49');rect(43,2,5,2,shine);
 poly([[18,32],[23,27],[48,23],[72,25],[88,32],[91,47],[86,49],[65,43],[36,43],[19,50],[16,47]],dark);
 poly([[20,33],[24,29],[48,25],[71,27],[86,33],[89,46],[65,41],[35,41],[19,47]],'#e47b23');
 poly([[20,33],[24,29],[48,25],[66,27],[73,32],[73,41],[54,39],[35,40],[19,46]],'#ffbf34');
 for(let i=0;i<16;i++){
   const x=21+i*4,y=Math.round(27+.008*(x-49)**2);
   rect(x,y,2,10,i<12?'#f09a23':'#ba522c');rect(x+2,y,1,9,i<12?'#ffe164':'#ffae30');
 }
 line(23,29,46,25,shine);line(46,25,59,26,'#ffe073');
 // Little enamel fish pin.
 oval(73,35,8,5,dark);oval(73,35,6,3,'#fff4ca');dot(70,34,dark,2);
 poly([[77,35],[84,30],[84,41]],dark);poly([[78,35],[83,32],[83,39]],'#f28555');
}
function cap(i,p){
 if(!i)return beanie();
 if(i===1){
   for(let j=0;j<5;j++){
     const x=25+j*14,y=23-Math.round(9*Math.sin(j*.77));
     oval(x,y,13,11,dark);oval(x,y,11,9,'#dfaf7d');
   }
   for(let j=0;j<5;j++){
     const x=25+j*14,y=21-Math.round(9*Math.sin(j*.77));
     oval(x,y,11,8,'#ffe5ac');oval(x-2,y-2,7,5,'#fff8db');
   }
   poly([[20,24],[54,18],[85,23],[85,34],[51,29],[20,36]],dark);
   poly([[22,25],[54,20],[83,24],[83,32],[51,27],[22,34]],'#ffeabd');
   for(let j=0;j<7;j++)hairLock(26+j*9,35+Math.round(Math.cos(j)*3),8,9,p);
   hairLock(34,44,7,8,p);hairLock(73,43,8,9,p);
 }else if(i===2){
   poly([[14,44],[19,18],[24,24],[37,9],[50,11],[56,2],[73,12],[81,10],[95,40],[81,56],[76,39],[67,50],[65,33],[46,50],[51,34],[28,50]],dark);
   poly([[17,42],[21,23],[25,28],[39,12],[54,14],[57,6],[71,16],[80,13],[91,40],[82,51],[76,32],[69,45],[66,29],[50,45],[54,30],[26,48]],p.hair);
   poly([[19,37],[25,27],[41,14],[48,16],[32,28],[41,26],[29,35]],p.gloss);
   for(let j=0;j<4;j++)rect(44+5*j,19+j%2*2,3,3,p.gloss);
   gem(79,34,'#ffca5b');gem(84,26,'#fff6b5');
 }else{
   oval(75,18,16,15,dark);oval(75,18,14,12,p.hair);oval(72,14,9,7,p.gloss);
   poly([[17,39],[26,18],[45,9],[65,10],[84,22],[92,41],[76,32],[42,26]],dark);
   poly([[19,37],[28,19],[45,11],[66,12],[83,23],[90,39],[75,30],[42,24]],'#1b817e');
   line(26,25,49,13,'#8ed3ae',2);line(49,13,67,15,'#72c9a9',2);
   poly([[17,54],[19,37],[35,24],[60,20],[81,31],[86,56],[68,40],[60,34],[44,44],[29,47],[21,57]],p.shade);
   poly([[18,50],[23,36],[37,25],[57,23],[48,34],[30,43]],p.hair);
   line(28,36,46,26,p.gloss,3);line(68,30,80,42,p.gloss,2);
   for(let j=0;j<3;j++)gem(77+j*4,23+j*5,'#ffbd5f');
 }
}
function eye(x,y,i,blink,expression){
 placeAt(x,y,()=>{
   const smile=expression==='happy',sad=expression==='sad';
   line(-5,sad?-5:-7,4,sad?-9:-7,'#693033',2);
   if(blink||smile){
     line(-5,4,-2,smile?1:4,dark,2);rect(-1,smile?1:4,4,2,dark);line(2,smile?1:4,5,4,dark,2);
   }else{
     oval(0,3,5,6,ivorySkin(i));rect(-4,-2,8,11,dark);rect(-5,-1,10,7,dark);
     rect(-6,-3,11,2,dark);rect(-2,5,5,3,['#994535','#677539','#33628a','#93574b'][i]);
     dot(-3,-1,'#ffffff',3);dot(2,4,'#fffbe0',1);
   }
   rect(-7,11,12,3,i===3?'#bc5549':'#f27558');
   if(i===1)for(let a=0;a<3;a++)dot(-5+4*a,10+a%2*3,'#a74a2d');
   if(i===2){
     line(-10,-6,9,-6,dark,2);line(-10,-6,-9,7,dark,2);line(-9,7,-5,11,dark,2);
     rect(-4,11,10,2,dark);line(6,11,10,7,dark,2);rect(10,-6,2,14,dark);
     line(5,-4,8,-1,'#fff4cf');
   }
 });
}
function ivorySkin(i){return i===3?'#ffc792':'#fff0cf'}
function portrait(a,i,t=0,expression='calm'){
 useCanvas(a);const p=palettes[i],blink=(t+i*.67)%4.37<.125&&t>.16;
 randomState=27+i;
 // Hood, collar and shoulders.
 oval(54,51,39,39,dark);oval(54,52,37,36,p.shade);
 for(let j=0;j<4;j++){
   hairLock(23-(j%2)*3,49+8*j,9,13,p);hairLock(86+j%2*4,49+8*j,10,14,p);
 }
 poly([[6,136],[10,111],[17,98],[39,88],[72,88],[94,99],[102,110],[108,136]],dark);
 poly([[9,136],[13,112],[18,101],[38,91],[74,91],[93,102],[99,112],[105,136]],p.coatLo);
 poly([[10,136],[14,111],[20,101],[41,93],[74,94],[92,104],[94,136]],p.coat);
 poly([[10,136],[14,111],[20,101],[39,94],[23,108],[18,136]],p.coatHi);
 line(25,121,23,135,p.coatLo,2);line(86,119,89,135,dark,2);
 rect(53,104,4,32,dark);rect(54,108,1,28,'#ffe281');
 if(i===1){
   for(let x of [27,78])rect(x,98,7,38,'#ffe4b2');
   rect(27,114,57,22,'#fff1c5');line(27,115,83,115,'#e5ac6a',2);
   for(let x of [31,78])dot(x,113,dark,3);
 }else{
   for(let j=0;j<2;j++){dot(60,118+j*11,dark,5);dot(61,118+j*11,'#ffd574',3)}
   rect(70,119,14,3,p.coatLo);rect(71,118,12,2,p.coatHi);
 }
 // Scarf with folded tip.
 poly([[32,87],[78,86],[85,99],[68,108],[82,134],[65,137],[51,111],[28,100]],dark);
 poly([[34,87],[76,86],[82,97],[65,106],[78,131],[66,134],[53,109],[30,99]],p.trim);
 line(38,96,62,104,'#ffad5d',2);line(64,122,71,119,'#ffe98c',2);
 // Face and ears.
 for(let x of [24,84]){oval(x,64,7,8,dark);oval(x,64,5,6,'#d97853');oval(x,64,3,4,'#9e493e')}
 oval(54,60,31,31,dark);oval(54,60,29,29,'#ce6046');oval(52,60,27,27,p.skin);
 oval(49,61,22,23,i===3?'#eea36e':'#ffcb90');
 for(let j=0;j<2;j++)eye(41+26*j,57,i,blink,expression);
 if(i===2)rect(52,57,6,2,dark);
 rect(52,68,3,2,'#cd664a');dot(52,67,ivorySkin(i),2);
 const smile=expression==='happy',sad=expression==='sad';
 if(smile){oval(54,76,6,4,dark);rect(50,74,9,2,'#fff8db');rect(51,78,7,2,'#e4685b')}
 else if(sad){rect(50,76,9,2,'#743138');dot(49,77,dark,2)}
 else{rect(50,77,9,2,'#833537');dot(48,76,dark,2);dot(59,76,dark,2)}
 if(i===0||i===3){
   for(const x of [23,84]){
     for(let n=0;n<(i===0?5:2);n++)hairLock(x+n%2*3-1,75+n*8,7,7,p);
     if(i===0){rect(x-5,110,11,4,p.trim);oval(x,119,5,6,dark);oval(x,119,4,5,p.hair)}
     else {line(x,70,x,77,'#ffcf73');gem(x,80,'#65d9bb')}
   }
 }
 if(i===0){
   poly([[19,56],[20,29],[83,28],[88,59],[75,50],[66,41],[64,52],[56,45],[42,51],[43,45],[31,55],[26,73]],p.shade);
   poly([[25,53],[30,34],[65,34],[52,43],[45,47],[47,41],[34,51]],p.hair);
   rect(33,44,5,2,p.gloss);
 }
 cap(i,p);
 if(i===2)gem(36,109,'#ffe48c');
 if(i===3)for(let x=20;x<88;x+=10)gem(x,130,'#ffb564');
}
function cloud(x,y,size,shade,mid,glow){
 placeAt(x,y,()=>{
   for(let j=0;j<8;j++){
     const u=Math.floor((j-4)*size*.49),r=Math.round((.4+.4*rnd())*size),h=Math.round((.09+(.45-Math.abs(j-4)*.09)*rnd())*size);
     oval(u,-h,r,h+1,glow);oval(u,-h-2,r,h+1,mid);
     if(h>4)oval(u,-h-4,r-3,h,shade);
   }
   for(let j=0;j<12;j++)rect((rnd()-.5)*size*5,rnd()*7,size*rnd(),1,mid);
 });
}
function ridge(base,high,tone){
 let z=0;
 for(let x=0;x<500;x++){
   z=z*.91+(rnd()-.5)*2;
   const h=high*(.7+.21*Math.sin(x*.044+base)+.18*Math.sin(x*.158+high)+.08*Math.sin(x*.278));
   const top=Math.round(base-h+z);
   rect(x,top,1,139-top,tone);
 }
}
function shoreTree(x,y,h){
 const size=Math.floor(h*.22);rect(x-1,y-h,2,h,'#372638');
 for(let j=0;j<3;j++){
   const w=Math.max(2,Math.floor(size*(1-j*.22))),top=y-h+Math.floor((2-j)*h*.24);
   poly([[x,top],[x+w,top+Math.floor(h*.45)],[x-w,top+Math.floor(h*.45)]],'#253042');
   poly([[x,top],[x+w,top+Math.floor(h*.45)],[x+1,top+Math.floor(h*.37)]],'#5a3e4b');
 }
}
function hut(x,y,roof){
 placeAt(x,y,()=>{
   rect(-10,-11,21,12,'#b56d51');rect(4,-11,7,12,'#ffbb77');
   rect(-12,-12,24,3,'#45223c');rect(-9,-15,20,3,roof);
   rect(-6,-18,14,3,roof);rect(-6,-20,13,2,'#ff9e51');rect(-7,-21,3,6,dark);
   poly([[4,-10],[8,-17],[12,-10]],'#ffbb77');
   for(let u of [-7,0,7]){rect(u,-8,3,6,dark);rect(u,-7,2,3,shine)}
   rect(-10,0,22,2,dark);
 });
}
function tower(){
 placeAt(88,124,()=>{
   poly([[-12,0],[-7,-55],[7,-55],[12,0]],'#47253e');
   for(let i=0;i<5;i++){
     const y=-i*10-4,r=10-i;
     rect(-r,y-10,r*2,11,i%2?'#8b2a38':'#ce886f');
     rect(-r+5,y-10,r,11,i%2?'#cf3e2e':'#ffdaa0');
     rect(r-3,y-10,4,11,i%2?'#ff7441':'#fff5b4');
     if(i%2===0)rect(1,y-7,2,4,dark);
   }
   rect(-2,-12,5,9,dark);rect(-11,-56,23,4,dark);rect(-10,-57,21,1,'#ff9963');
   for(let i=-10;i<=10;i+=4)rect(i,-61,1,5,dark);
   rect(-10,-61,21,1,dark);rect(-6,-69,13,13,dark);
   rect(-5,-68,11,10,'#ffa33f');rect(-3,-68,7,10,'#fff79f');
   rect(-8,-70,17,2,dark);poly([[-8,-70],[0,-78],[9,-70]],'#952737');
   line(1,-77,9,-70,'#ffac65');rect(0,-81,1,5,dark);
   dot(0,-82,'#ffd778',2);
   for(const a of [-3,4])rect(a,-69,1,12,'#8e5639');
   halo(1,-63,18,'#ffb74398');
 });
}
function sky(night){
 randomState=254;
 stripe(0,139,['#383668','#85507c','#ea7273','#ff9956','#ffd06a','#ffe592']);
 const colors=['#864873','#bd556f','#ff9674'];
 cloud(35,56,57,...colors);cloud(420,62,65,...colors);
 cloud(211,17,42,...colors);
 for(let j=0;j<11;j++)cloud(Math.round(rnd()*510),Math.round(40+rnd()*42),6+Math.floor(rnd()*16),'#e47977','#f57c6a','#ffb565');
 halo(159,99,71,'#ffff7dab');
 oval(159,99,20,20,'#fffdb0');
 for(let j=0;j<44;j++){
   const x=Math.round(rnd()*510),y=Math.floor(70+rnd()*55);
   rect(x,y,rnd()*46,1+rnd(),'#ffd188b0');
 }
 ridge(132,22,'#ce686b');ridge(139,17,'#9f5265');
 stripe(137,240,['#ffb97a','#eb7670','#955571','#664568','#35325b','#272843']);
 for(let j=0;j<2300;j++){
   const x=500*rnd(),y=137+94*rnd();
   rect(x,y,1+Math.floor(rnd()*10),rnd()>.95?2:1,pick(['#ffd89554','#ffe3ae35','#713f625c','#75355369']));
 }
 for(let i=0;i<430;i++){
   const y=Math.floor(90*rnd()),x=159+(rnd()+rnd()-1)*(21+y*.63);
   rect(x,137+y,2+14*rnd(),1,y>40?'#ffa56691':'#ffed8dce');
 }
 // A headland on each side of the bay.
 for(let side of [0,1])placeAt(side?500:0,side?12:0,()=>{
   for(let j=0;j<23;j++){
     const x=Math.round(rnd()*116),y=Math.round(113+rnd()*15+x*.13);
     shoreTree(x,y,12+Math.floor((123-x)*rnd()*.42));
   }
   poly([[0,93],[25,105],[60,111],[98,118],[124,129],[133,142],[138,146],[0,146]],'#482c4a');
   for(let j=0;j<32;j++){
     const x=Math.round(rnd()*130),y=Math.round(110+x*.22+rnd()*7);
     oval(x,y,5+Math.floor(rnd()*9),5,pick(['#743845','#6b4056','#a14741','#aa4b37','#703852']));
     line(x+1,y-4,x+5,y-3,'#f58043');
   }
   if(side===0)tower();
   for(let x of (side?[33,61,82,101,123]:[34,57,112])){
     hut(x,Math.floor(128+x*.09),pick(['#bc3a36','#6a3549','#853340']));
   }
   for(let j=0;j<27;j++){
     const x=Math.floor(rnd()*135),y=145+Math.floor(rnd()*4);
     oval(x,y,Math.floor(rnd()*10)+3,Math.floor(rnd()*5)+1,'#3c2945');
   }
   rect(0,142,139,2,dark);rect(0,141,144,1,'#ffb463');
   for(let i=0;i<8;i++)rect(54+i*12,144,2,8,dark);
   for(let j=0;j<96;j++)rect(rnd()*133,148+rnd()*14,rnd()*11,1,'#4424436e');
 },!!side);
 if(night){
   rect(0,0,500,240,'#18184bc4');
   oval(159,99,18,18,'#fef1ab');oval(154,94,17,17,'#494268');
   for(let j=0;j<189;j++)dot(rnd()*500,rnd()*100,pick(['#fbe3a0','#ffe5afad','#fbd67c66']));
   for(const [x,y] of [[87,61],[111,131],[375,145],[401,143],[60,128],[419,142]]){
     halo(x,y,14,'#ff9f45ba');dot(x,y,'#ffec91',3);
   }
 }
}
function sailboat(x,y,color){
 placeAt(x,y,()=>{
   line(-19,-1,16,-1,dark,2);
   rect(-16,1,28,3,dark);rect(-12,4,20,1,dark);rect(-15,0,29,1,'#ffab58');
   rect(-3,-35,1,34,dark);
   poly([[-4,-30],[-4,-6],[-16,-4]],color);poly([[-1,-29],[15,-6],[-1,-5]],'#ffdb99');
   poly([[-1,-28],[12,-6],[7,-6]],'#ed8b5c');
   line(-3,-35,-11,-33,color,2);line(-3,-33,-8,-31,color,1);
 });
}
function lamp(x,y,k){
 placeAt(x,y,()=>{
   rect(-2,-75,4,65,dark);rect(0,-75,1,65,'#a6633c');
   halo(0,1,32,'#ff9f436f');
   rect(-8,-13,17,26,dark);rect(-10,-9,21,18,dark);
   rect(-8,-8,17,16,'#ee5d21');rect(-6,-11,13,22,'#ff9d28');
   rect(-4,-10,9,20,'#ffdf57');rect(-2,-7,6,14,'#fff6b4');
   for(let yy of [-15,11]){
     rect(-8,yy,17,5,dark);rect(-6,yy+1,13,1,'#bf6740');
   }
   for(let yy of [-6,-2,3,7])rect(-8,yy,17,1,'#f36d2c88');
   rect(-2,16,5,4,'#a33c2b');rect(-1,20,3,7,'#ef6833');
   dot(0,17,'#ffca62',2);halo(0,0,22,'#ffbb443c');
   if(k)gem(0,0,shine);
 });
}
function frameArt(t){
 randomState=247;
 for(const side of [0,1])placeAt(side?500:0,0,()=>{
   rect(0,0,13,217,'#271b33');rect(11,0,9,211,'#633244');rect(17,0,4,211,'#b75d3c');
   rect(18,0,2,211,'#ff9750');
   for(let j=0;j<29;j++)rect(rnd()*16,rnd()*220,1,2+rnd()*21,'#85423386');
   line(17,77,80,14,dark,9);line(18,82,80,20,'#713447',4);line(18,88,80,26,'#df794c',1);
   for(let j=0;j<5;j++)line(-1,92+j*3,20,87+j*3,j%2?'#7a3c34':'#c07746',3);
   for(let j=0;j<82;j++){
     const x=Math.floor(rnd()*46),y=Math.floor((side?152:126)+rnd()*89+.8*x);
     line(x,y,21,213,'#302739',2);oval(x,y,Math.floor(rnd()*5)+2,4,pick(['#213345','#274956','#4d5250','#8a6543']));
     line(x,y-3,x+3,y-2,'#dd8b49');
   }
   for(let j=0;j<40;j++){
     const x=Math.floor(rnd()*85),y=Math.floor(22+rnd()*17-.24*x);
     oval(x,y,6,5,pick(['#2d2638','#773945','#833f3d','#4c343c']));
   }
 },!!side);
 for(let i=0;i<500;i++){
   const h=Math.round(7+12*Math.pow((i-250)/250,2));
   rect(i,0,1,h,'#311e32');rect(i,h-1,1,2,'#90402e');
   rect(i,h+1,1,1,'#ffac54');
   if(i%27<12)rect(i,h+2,1,2,'#623042');
 }
 lamp(43+Math.round(Math.sin(t*.8)),67+Math.round(Math.sin(t*1.24)),false);
 lamp(452,56+Math.round(Math.cos(t*1.33)),false);
 rect(0,211,500,29,'#2c1b30');rect(0,210,500,4,'#b25938');rect(0,209,500,1,'#ffb369');
 for(let i=0;i<180;i++)rect(rnd()*500,214+rnd()*30,rnd()*29,1,pick(['#503044','#663247','#4c2b35']));
 for(let j=0;j<9;j++){
   const x=61+j*48,y=24+Math.floor(Math.sin(j*.4)*13);
   if(j)line(x-48,24+Math.floor(Math.sin((j-1)*.4)*13),x,y,'#442638');
   rect(x,y,1,4,dark);dot(x-1,y+4,'#ffce75',3);dot(x,y+4,'#fff8c9',2);halo(x,y+5,7,'#ffb84e7f');
 }
}
const backgrounds=[];
function scenery(a,t,night,count){
 const key=night?1:0;
 if(!backgrounds[key]){
   backgrounds[key]=surface(500,240);useCanvas(backgrounds[key]);sky(night);
 }
 useCanvas(a);ctx.drawImage(backgrounds[key],0,0);
 randomState=41;
 for(let j=0;j<135;j++){
   const x=Math.floor(98+257*rnd()),y=Math.floor(141+67*rnd());
   if(Math.sin(t*1.54+j*1.75)>.21)rect(x+Math.sin(t+j)*4,y,rnd()*7+1,1,night?'#ee94a973':'#fff1afca');
 }
 if(!night){
   for(let j=0;j<6;j++){
     const x=124+Math.round(Math.sin(t*.15+j)*26+j*11),y=63+j*4+Math.round(Math.cos(t*.39+j)*7),
       a=Math.round(Math.sin(t*3.7+j)*2)-1;
     line(x-3,y+a,x,y,'#633547');line(x,y,x+3,y+a-1,'#633547');
   }
 }else{
   poly([[90,60],[260,48+Math.round(Math.sin(t)*20)],[260,97+Math.round(Math.sin(t)*20)]],'#ffde7430');
   halo(88,61,24,'#ffcb5788');
 }
 sailboat(144+Math.round(Math.cos(t*.19)*11),166+Math.round(Math.sin(t*1.72)),'#c43427');
 for(let j=0;j<count*3;j++){
   const x=Math.round(60+(j*123.37)%357+Math.sin(t*.45+j)*9),
    y=Math.round(26+(j*64.3)%126+Math.cos(t*.63+j)*7);
   halo(x,y,12,'#ff9944a3');rect(x-2,y-4,6,7,'#f56c2c');rect(x-1,y-3,4,6,'#ffe582');dot(x,y,'#fff7bd',2);
 }
 frameArt(t);
}
