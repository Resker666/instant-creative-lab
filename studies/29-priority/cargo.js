// The port is a selectable manifest. Positions here are moorings, not routes.
const hulls=['#e74d39','#d88330','#269cab','#8857b7'];
const scarlet='#bc3327',brass='#dc8448',milk='#ffedc7',night='#172541';
const backdrops=new Map();
function harbour(w,h){
 const map=surface(w,h);useCanvas(map);randomState=628;
 const wide=w>500,mid=Math.round(w*.5);
 stripe(0,74,['#537fb1','#a5bade','#ffbf8a','#ffde8b'],w);
 halo(mid,40,86,'#ffe688c0');oval(mid,42,24,24,'#ffe593');oval(mid,42,22,22,'#fff4b0');
 for(let j=0;j<50;j++)rect(w*rnd(),rnd()*58,5+rnd()*48,1,pick(['#ffe59b80','#fff7cc99','#ffa88b77']));
 for(const [u,y] of [[.01,23],[.28,15],[.4,36],[.62,19],[.81,38],[.95,12]]){
   const x=u*w;
   for(let k=0;k<12;k++){
     const d=rnd()*49-21,r=1+Math.round(6*rnd());
     oval(x+d,y-r*.5,Math.round(1.7*r),r,ivory);
   }
   rect(x-39,y,78,4,'#ffc197');rect(x-22,y+4,62,1,'#fff3bc');
 }
 for(const j of [0,1]){
   let points=[[0,73]];
   for(let x=0;x<=w+20;x+=10){
     const z=Math.abs(x-mid)/mid;
     points.push([x,62+7*j-z*31+7*Math.cos(x/21+j*3)+9*rnd()]);
   }
   poly([...points,[w,74]],j?'#626e91':'#8d83a4');
 }
 stripe(70,h,['#5aabbd','#3f95ad','#216d91','#154566','#152f4f'],w);
 for(let i=0;i<1800;i++){
   const x=rnd()*w,y=72+rnd()*(h-74);
   rect(x,y,rnd()*14+1,1,pick(['#09294340','#8ff0eb44','#437daa7a','#b5eae845']));
 }
 for(let k=0;k<410;k++){
   const v=rnd(),x=mid+(rnd()-.5)*(32+v*97);
   rect(x,71+v*(h-73),1+12*rnd(),1,v<.42?'#fff094bb':'#ffaf6180');
 }
 for(const right of [0,1]){
   placeAt(right?w:0,0,()=>{
     const l=Math.round(w*(right?.34:.32));
     for(let z=0;z<2;z++)for(let x=0;x<l;x+=7){
       const y=52+z*8+rnd()*7-16*(l-x)/l;
       rect(x,y,9,70-y,z?'#555071':'#645673');
       rect(x+1,y+1,4,3,'#fac170');
     }
     for(let x=4;x<l-10;x+=20)placeAt(x,66-rnd()*3,()=>{ctx.scale(.92,.84);cottage(0,0,pick(['#cd4c3a','#f09643','#429693']))});
     rect(0,64,l+3,10,night);rect(0,65,l+2,3,'#b8583c');
     rect(0,66,l+2,1,honey);
     for(let x=2;x<l;x+=13){rect(x,69,8,4,'#966252');rect(x,75,16,1,'#da9163')}
     for(let x=9;x<l;x+=29){rect(x,61,3,8,night);dot(x,60,ivory,3)}
     const tower=l-14;
     if(!right)placeAt(tower,65,()=>{ctx.scale(.91,.91);beacon(0,0)});
     else placeAt(tower,65,()=>{mill(0,0)});
     // Two loading cranes flanking the harbour.
     const p=wide?58:27;
     rect(p-7,24,14,40,night);rect(p-4,26,8,36,'#b35f40');
     line(p,23,p+50,31,night,4);line(p,23,p+48,31,honey,2);
     line(p+1,11,p+48,31,night,1);rect(p-1,11,3,15,night);
     line(p+45,33,p+45,43,night);rect(p+42,41,7,5,night);rect(p+43,42,5,3,brass);
     rect(p-9,28,17,12,night);rect(p-7,30,13,4,honey);
     for(let u=0;u<3;u++)line(p-3,42+u*7,p+3,47+u*7,night);
     for(let z=0;z<22;z++)pine(rnd()*p,65,.5+.6*rnd());
     for(let i=0;i<65;i++)rect(rnd()*l,75+Math.pow(rnd(),2)*20,rnd()*10+1,1,pick(['#122e5477','#ef9b6499','#f7d39488']));
   },!!right);
 }
 return map;
}
function crateIcon(kind){
 // Four distinct cargo silhouettes.
 switch(kind){
 case 0:
   rect(3,-39,28,27,night);rect(5,-37,24,22,milk);
   rect(6,-36,22,2,'#ffffff');rect(6,-18,22,2,'#d89c72');
   rect(9,-29,16,6,scarlet);rect(14,-34,6,16,scarlet);
   for(const u of [5,27])rect(u,-37,2,22,brass);
   break;
 case 1:
   for(let k=0;k<3;k++){
     const x=k===2?12:4+k*16,y=k===2?-32:-21;
     rect(x-3,y-6,14,13,night);rect(x-2,y-5,12,10,'#b96539');
     oval(x+7,y,7,7,night);oval(x+7,y,5,5,'#ffbd66');
     oval(x+7,y,3,3,'#b26039');oval(x+7,y,1,1,honey);
   }
   break;
 case 2:
   rect(3,-29,33,15,night);rect(5,-27,29,12,'#479bba');
   rect(6,-26,27,2,'#b4f9ec');rect(6,-19,27,2,'#195584');
   for(const [x,y] of [[12,-28],[23,-32]]){
     poly([[x-9,y-11],[x-1,y-5],[x-2,y-14],[x-6,y-11]],night);
     oval(x+1,y-4,5,9,night);oval(x+1,y-4,4,7,'#6be6d1');
     rect(x+3,y-6,2,5,ivory);dot(x,y-2,night,2);
   }
   rect(4,-26,31,3,'#ffce72');
   break;
 case 3:
   rect(3,-37,33,23,night);rect(5,-35,29,19,ivory);
   line(5,-35,19,-23,'#a76247',2);line(19,-23,33,-35,'#a76247',2);
   line(6,-17,13,-27,brass);line(26,-27,33,-17,brass);oval(19,-24,3,3,scarlet);
   break;
 }
}
function freight(i,x,y,t,scale,selected,pass){
 const k=i%4,c=hulls[k];
 placeAt(x,y,()=>{
   ctx.scale(scale,scale);
   if(selected){halo(0,-8,57,'#ffdf7a99');oval(0,2,52,7,honey);oval(0,2,49,5,'#296382')}
   oval(0,2,44,4,'#112844');
   rect(-37,-45,11,24,night);rect(-35,-43,7,18,c);rect(-35,-38,7,4,ivory);
   rect(-39,-47,15,5,night);rect(-37,-46,11,2,c);
   for(let k=0;k<3;k++){
     const phase=(t*.55+k/3+i*.17)%1;
     oval(-31-14*phase,-49-12*phase,2+Math.floor(5*phase),2+Math.floor(3*phase),'#fff9dd83');
   }
   rect(-20,-54,2,18,night);
   poly([[-20,-55],[-4,-52],[-20,-46]],night);
   poly([[-18,-54],[-6,-52],[-18,-48]],c);
   rect(-33,-35,33,22,night);rect(-31,-33,29,19,milk);
   rect(-35,-37,37,5,night);rect(-33,-36,34,2,c);
   for(let u=-29;u<-6;u+=9){rect(u,-30,7,8,night);rect(u+1,-29,5,5,'#6ed0d2');rect(u+1,-29,5,2,ivory)}
   rect(-30,-20,27,3,brass);
   crateIcon(k);
   line(-44,-21,-44,-14,night,2);line(42,-22,42,-16,night,2);
   poly([[-49,-18],[-20,-15],[26,-15],[50,-21],[37,1],[-38,1]],night);
   poly([[-45,-15],[-23,-12],[29,-12],[46,-17],[35,-3],[-37,-3]],c);
   rect(-39,-12,77,2,ivory);
   for(let j=-3;j<=3;j++){dot(j*10,-9,night,5);dot(j*10+1,-8,honey,3)}
   if(pass){
     oval(39,-26,10,10,night);oval(39,-26,8,8,pass===1?aqua:honey);
     if(pass===1){rect(34,-27,10,3,night);rect(38,-31,3,10,night)}
     else gem(39,-26,ivory);
   }
   for(let j=0;j<5;j++)rect(-51+j*22+4*Math.sin(j+i+t*2),3+j%3*2,7+j%2*6,1,'#a5e9e3');
 },false);
}
function berth(w,h,i){
 return [(i%4+.5)*w/4,h*(i<4?.50:.83)-(w<=500?10:0)];
}
function port(canvas,chosen,pass,t){
 const {width:w,height:h}=canvas;
 if(!backdrops.has(w))backdrops.set(w,harbour(w,h));
 useCanvas(canvas);ctx.drawImage(backdrops.get(w),0,0);
 const wide=w>500;
 halo(Math.round(w*.32)-14,28,19+5*Math.cos(1.5*t),'#ffdb6da3');
 rotor(w-Math.round(w*.34)+14,41,t*.75);
 randomState=64;
 for(let j=0;j<150;j++){
   const x=rnd()*w,y=79+rnd()*(h-80);
   rect(x+3*Math.sin(t+j),y,2+4*(1+Math.sin(1.8*t+j)),1,pick(['#64cddc83','#ffec99b3','#d6ffff87']));
 }
 for(let i=0;i<7;i++){
   const x=w*(i<4?.39:.6)+11*(i%4)+6*Math.sin(t*.7+i),y=20+7*Math.cos(i*6.8);
   const d=Math.sin(i+3*t)*3;line(x-4,y-d,x,y,night);line(x,y,x+4,y-d,night);
 }
 for(const i of ships){
   const [x,y]=berth(w,h,i);
   freight(i,x,y+Math.sin(i+t*1.8),t,wide?1:.82,chosen===i,pass[i]);
 }
}
