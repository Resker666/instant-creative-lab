// Seven hand-drawn tops and seven feet. Combine motifs according to the calendar.
const signsCache=new Map();
function impression(world,g,red=false){
 const m=world.tail[g],key=g+'-'+m+'-'+red;
 if(signsCache.has(key))return signsCache.get(key);
 const a=surface(64,64),prev=ctx;useCanvas(a);
 const ink=red?'#b23724':'#272235';
 function stroke(points,weight=4){
   for(let i=1;i<points.length;i++){
     const [x,y]=points[i-1],[u,v]=points[i],steps=Math.max(1,Math.hypot(u-x,v-y));
     for(let j=0;j<=steps;j++){
       const t=j/steps,size=Math.max(1,Math.round(weight*(.82+.36*Math.sin(t*3.14))-(i===points.length-1&&t>.82?1:0)));
       rect(x+(u-x)*t-size/2,y+(v-y)*t-size/2,size,size,ink);
     }
   }
 }
 const slit=(x,y,u,v,w)=>stroke([[x,y],[u,v]],w);
 function ring(x,y,w,h){
   stroke(Array.from({length:29},(_,i)=>[x+w*Math.cos(i*Math.PI/14),y+h*Math.sin(i*Math.PI/14)]));
 }
 const spot=(x,y)=>oval(x,y,3,3,ink);
 switch(g){
 case 0:for(const x of [21,43]){
   slit(x,7,x-8,21);slit(x-4,13,x+10,13);slit(x+1,16,x+3,26);
 }break;
 case 1:ring(26,17,13,9);ring(39,17,13,9);break;
 case 2:slit(24,5,24,28);stroke([[29,7],[47,21],[29,24]]);slit(18,17,12,26);break;
 case 3:slit(23,7,41,7);stroke([[26,8],[26,14],[16,21],[18,26],[46,26],[48,21],[38,14],[38,8]],3);spot(32,21);break;
 case 4:ring(32,17,14,10);spot(32,17);slit(10,17,14,17);slit(50,17,54,17);break;
 case 5:stroke([[20,7],[31,16],[43,7],[39,21],[30,27],[21,20],[20,7]]);spot(50,19);break;
 case 6:stroke([[32,5],[37,13],[52,16],[37,20],[32,29],[27,20],[12,16],[27,13],[32,5]],3);spot(32,16);break;
 }
 switch(m){
 case 0:slit(16,35,48,35);slit(32,35,32,59);slit(22,45,42,45);slit(18,55,45,55);break;
 case 1:stroke([[13,34],[28,45],[16,56],[11,49],[25,40],[47,56],[52,49],[38,40],[21,56]],3);slit(48,34,31,45);break;
 case 2:stroke([[10,35],[15,47],[32,56],[50,47],[54,34]]);slit(32,35,32,56);slit(22,40,42,40);break;
 case 3:slit(19,34,45,34);stroke([[27,36],[25,50],[15,57]]);stroke([[37,36],[39,50],[49,57]]);break;
 case 4:stroke([[31,32],[51,45],[32,58],[13,45],[31,32]]);spot(32,45);break;
 case 5:for(const x of [17,32,47])stroke([[x+2,33],[x-2,41],[x+2,48],[x-2,57]]);break;
 case 6:stroke([[13,39],[15,55],[49,55],[51,39]]);slit(32,32,32,54);break;
 }
 ctx=prev;signsCache.set(key,a);return a;
}
const WIDTH=680,HEIGHT=172;
function goldStar(x,y,r,color){
 rect(x-r,y,2*r+1,1,color);rect(x,y-r,1,2*r+1,color);
 dot(x,y,'#ffe7a9');
}
function city(){
 randomState=834;
 stripe(0,106,['#171838','#292e63','#54447e','#b45387','#fa8668','#ffbb6d'],WIDTH);
 for(let j=0;j<275;j++){
   const x=Math.floor(rnd()*WIDTH),y=Math.floor(rnd()*77);
   if(j%11===0)goldStar(x,y,1+rnd()*1.5,'#fbc2a1');else dot(x,y,pick(['#f8d8c0','#be99ca','#8f96c8']));
 }
 halo(212,53,63,'#ffba6f87');oval(212,53,22,22,'#ffa653');oval(212,52,21,21,'#ffdf8a');oval(212,51,19,19,'#fff0b9');
 for(let i=0;i<58;i++){
   const x=i%2?145+rnd()*114:423+rnd()*138,y=47+rnd()*35;
   rect(x,y,5+rnd()*32,1,pick(['#ffb86794','#e4808555','#ffcb9088']));
 }
 for(let j=0;j<4;j++){
   let noise=0;
   for(let x=0;x<WIDTH;x++){
     noise=noise*.88+rnd()*1.9-.95;
     const top=Math.round(78+6*j+Math.sin(x*.049+j)*5+Math.cos(x*.092+j)*3.7+noise);
     rect(x,top,1,107-top,['#a15075','#713e6b','#3f365d','#2a2749'][j]);
   }
 }
 stripe(104,HEIGHT,['#b35a6d','#764577','#34365a','#143444','#0c2836'],WIDTH);
 for(let j=0;j<1140;j++)rect(rnd()*WIDTH,105+rnd()*65,1+9*rnd(),1,pick(['#3b396788','#633a6288','#ff7f6588','#66b9af66']));
 for(let j=0;j<280;j++){
   const z=rnd()*52;
   rect(210+(rnd()-.5)*(17+z*.93),104+z,2+7*rnd(),1,pick(['#ff6452','#ffac58','#ffde89']));
 }
 for(const flip of [false,true])placeAt(flip?WIDTH:0,0,()=>{
   for(let i=0;i<14;i++){
     const x=11+i*13,y=100+rnd()*9;
     for(const h of [0,12])hut(x,y-h,pick(['#aa3236','#542947','#712436']));
   }
   rect(0,105,186,6,'#1d2039');
   for(let j=0;j<21;j++)rect(2+j*9,106,5,1,'#ffc865');
 },flip);
 // Tiered roof of the little harbor shrine.
 for(let j=0;j<4;j++){
   const x=473,y=51+13*j,w=9+3*j;
   rect(x-w,y,w*2,15,'#34213d');rect(x-w+1,y+5,w*2-2,6,'#c54e33');
   for(let k=-w+3;k<w-1;k+=5)rect(x+k,y+6,2,4,'#ffdc85');
   poly([[x-w-7,y+1],[x-w+1,y+1],[x,y-7],[x+w-1,y+1],[x+w+7,y+1],[x+w+1,y+6],[x-w,y+6]],'#25203f');
   line(x-w-5,y+2,x,y-6,'#774264');line(x-w-4,y+4,x+w+3,y+4,'#ed7742');
 }
 rect(472,34,2,15,'#2d2038');goldStar(473,35,2,'#ffd46d');
 for(let j=0;j<78;j++)rect(452+rnd()*47,105+rnd()*39,1+4*rnd(),1,pick(['#f18555','#ffcd76','#fe7852']));
}
function eave(){
 rect(0,0,57,153,'#16132c');
 for(const x of [4,20,36]){
   rect(x,0,11,144,'#47223b');rect(x+1,0,3,144,'#6f2b39');
   rect(x+7,0,2,144,'#301d30');rect(x+10,0,1,144,'#a34538');
 }
 rect(54,0,5,129,'#9a4235');rect(58,0,2,138,'#ff9d56');
 for(let j=0;j<3;j++){
   const y=j*13-4,w=156-36*j;
   rect(0,y,w,14,'#1a1a33');rect(0,y+3,w-1,6,'#512438');
   for(let x=4;x<w-8;x+=15){
     rect(x,y+3,10,7,'#89313c');rect(x,y+3,10,1,'#f49254');rect(x+2,y+8,6,2,'#d04c39');
   }
   rect(0,y+10,w,1,'#b65741');rect(0,y+11,w,1,'#ee935a');
 }
 for(let x=51;x<251;x++){
   const y=Math.round(7+12*Math.sin((x-100)*.022));
   dot(x,y,'#27162f',2);dot(x,y,'#e68044');
   if(x%13===0){rect(x,y+1,1,4,'#2e2038');oval(x,y+6,2,3,'#a93534');rect(x-1,y+4,3,4,'#ff9543');dot(x,y+5,'#ffeb9b',2)}
 }
}
function lanternAt(x,y,w,t){
 rect(x-1,2,2,y,'#331c32');rect(x-1,y,2,w+13,'#f5a744');
 for(let j=-2;j<=2;j++)line(x+j,y+w+8,x+j+Math.round(2*Math.sin(t+j*.4)),y+w+17,'#df4731');
 rect(x-3,y+w+6,7,3,'#ffb844');
 halo(x,y,w*2.95,'#ff882a8f');
 for(const [r,c] of [[0,'#471d30'],[1,'#b92330'],[3,'#f34b27'],[5,'#fd8a28']])if(r<w)oval(x,y,w-r,w+5-r,c);
 if(w>7)oval(x,y,w-6,w+1,'#ffba4a');
 for(let j=-w+2;j<=w;j+=4){
   const d=Math.floor(w*Math.sqrt(1-(j/(w+4))**2));
   rect(x-d,y+j,d*2,1,'#b8322b88');
 }
 for(const z of [y-w-5,y+w+2]){rect(x-w*.6,z,1+w*1.2,4,'#301d30');rect(x-w*.5,z+1,w,1,'#f7a652')}
 if(w>9){rect(x-3,y-3,7,7,'#bc352a');goldStar(x,y,4,'#ffe78a')}
}
function desk(){
 rect(0,144,WIDTH,28,'#201a31');
 for(let j=0;j<3;j++){
   rect(0,146+9*j,WIDTH,8,'#632e34');rect(0,146+9*j,WIDTH,1,'#d87645');
   for(let k=0;k<80;k++)rect(rnd()*WIDTH,147+9*j+6*rnd(),2+24*rnd(),1,pick(['#321d31','#8c4234','#aa5039']));
 }
 for(const flip of [false,true])placeAt(flip?WIDTH:0,0,()=>{
   for(let j=0;j<3;j++){
     const x=1+j*3,y=151-j*9,w=57+Math.round(rnd()*16);
     rect(x,y,w,11,dark);rect(x,y+1,w-1,8,['#277172','#a53a2c','#244f66'][j]);
     rect(x+5,y+3,w-6,4,'#eaa760');rect(x+6,y+3,w-9,1,'#ffe3a1');
     rect(x+17,y+1,3,8,dark);
   }
   oval(206,151,22,5,'#27182c');
   rect(191,142,31,10,'#282031');rect(193,144,26,5,'#4d3b51');rect(191,141,30,3,'#bc553d');
   rect(194,137,23,5,'#221d31');rect(197,138,18,1,'#835449');
   line(215,140,233,106,dark,4);line(216,139,234,107,'#f3b656',2);
   poly([[231,109],[232,99],[240,90],[238,104],[235,110]],'#fff1c0');
   poly([[233,99],[241,89],[239,100]],'#192536');
 },flip);
}
function seascape(canvas,l,t){
 if(!rooms.has('dusk')){
   const a=surface(WIDTH,HEIGHT);useCanvas(a);city();eave();placeAt(WIDTH,0,eave,true);rooms.set('dusk',a);
 }
 const faces=[crewFace(l.from,true,t%4.2<.16,false),crewFace(l.to,true,(t+.9)%4.9<.15,l.made===l.recipe)];
 useCanvas(canvas);ctx.drawImage(rooms.get('dusk'),0,0);randomState=831;
 for(let j=0;j<120;j++){
   const x=140+rnd()*400,y=107+rnd()*38;
   if(Math.sin(t*2+j)>0)rect(x+3*Math.cos(j+t),y,rnd()*6,1,pick(['#db97a0','#ffd574','#ffa763']));
 }
 placeAt(431+Math.sin(t*.51)*10,125+Math.cos(t*2),()=>{ctx.scale(.78,.78);sailboat(0,0,'#ed5537')});
 for(let u=0;u<20;u++){
   const x=rnd()*WIDTH,y=rnd()*70;
   if(Math.cos(t*2+u)>.48)goldStar(x,y,1.4,'#fff4dd');
 }
 for(const flip of [false,true])placeAt(flip?WIDTH:0,0,()=>{
   lanternAt(26,72,17,t);lanternAt(72,40,9,t+.5);
   const a=faces[Number(flip)];ctx.save();if(flip){ctx.translate(270,0);ctx.scale(-1,1)}
   ctx.drawImage(a,80,20+Math.round(Math.sin(2*t+Number(flip))),110,136);ctx.restore();
 },flip);
 desk();
 for(let j=0;j<32;j++){
   const x=rnd()*WIDTH,y=(rnd()*150-t*5%150+150)%150;
   if((x>170&&x<510||x<65||x>615)&&Math.sin(t+j)>.2){
     halo(x,y,4,'#ffa34a80');dot(x,y,'#ffd35e',1.5);
   }
 }
}
