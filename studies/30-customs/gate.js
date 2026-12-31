// Lantern-lit customs house. The red pennant is a declaration, not cargo.
const quays=new Map();
const ink='#201b37',tile='#285174',edge='#f5a346',paper='#ffe9a2';
function lantern(x,y,a){
 halo(x,y,15+a,'#ff833477');
 rect(x-1,y-10,2,18,ink);rect(x-1,y+5,2,6,'#e95337');
 oval(x,y,5,6,ink);oval(x,y,4,5,'#ec392d');
 rect(x-2,y-4,5,8,'#ff762d');rect(x-1,y-3,3,6,paper);
 rect(x-3,y-6,7,1,edge);rect(x-3,y+5,7,1,edge);
}
function eaves(y,w,high){
 const z=y-high;
 for(const flip of [false,true])placeAt(0,0,()=>{
   poly([[-2,z],[9,z],[w-20,y-10],[w-6,y-9],[w,y-15],[w-3,y-3],[w-18,y+3],[-2,y+2]],ink);
   poly([[-1,z+3],[7,z+3],[w-19,y-7],[w-7,y-6],[w-4,y-8],[w-8,y-5],[w-23,y-1],[-1,y-1]],tile);
   for(let j=3;j<w-10;j+=5){
     const start=j*.55,d=Math.round(z+3+(high-10)*start/(w-19));
     line(start,d,j,y-5,'#5087a2');line(j,y-4,j+1,y-4,ivory);
   }
   line(0,z,w-19,y-10,edge);line(w-19,y-10,w-8,y-10,edge);
   line(w-8,y-10,w,y-16,edge);line(w,y-16,w,y-20,paper,2);
   rect(0,y-2,w-21,2,edge);line(w-21,y-2,w-7,y-6,edge,2);
   oval(w-1,y-20,1,2,honey);
 },flip);
}
function gate(x,y,scale){
 placeAt(x,y,()=>{
   ctx.scale(scale,scale);
   rect(-95,-6,191,13,ink);rect(-91,-5,182,3,edge);
   for(let i=-86;i<=88;i+=9){rect(i,6,4,9,ink);rect(i,6,1,6,'#9b4853')}
   rect(-54,-42,108,36,'#9d3430');rect(-31,-40,62,36,ink);rect(-25,-33,50,28,'#542d43');
   for(let j=-20;j<22;j+=6){rect(j,-29,3,19,'#a24437');rect(j,-28,2,13,edge)}
   for(const sx of [-1,1])placeAt(0,0,()=>{
     for(const j of [24,48]){
       rect(j,-45,8,41,ink);rect(j+2,-43,5,39,'#ed5c2c');rect(j+2,-42,2,37,edge);
       rect(j-1,-8,11,4,ink);rect(j,-9,9,2,honey);
     }
     rect(33,-33,14,20,ink);rect(35,-31,10,14,paper);rect(39,-31,2,15,'#b3402a');rect(35,-26,10,2,'#d75227');
     rect(32,-11,16,4,'#c44326');
   },sx<0);
   rect(-34,-70,69,30,ink);rect(-31,-68,61,26,'#bb4026');
   for(let j=-26;j<=26;j+=7){rect(j,-63,4,14,honey);rect(j,-60,4,5,paper)}
   rect(-2,-104,4,27,ink);oval(0,-102,3,4,edge);oval(-1,-103,1,2,paper);
   eaves(-66,51,25);eaves(-40,79,20);
   rect(-22,-43,45,15,ink);rect(-21,-42,43,13,honey);rect(-19,-41,39,11,'#69274a');
   for(const j of [-11,0,11])gem(j,-36,paper);
   for(let i=-89;i<91;i+=9){
     if(Math.abs(i)<18)continue;
     rect(i,-16,3,11,ink);rect(i,-17,3,2,honey);rect(i,-13,2,9,'#fb6936');
   }
   for(const i of [-90,18]){rect(i,-13,73,3,ink);rect(i,-13,73,1,edge)}
   for(let j=0;j<4;j++){rect(-16-j*2,-7+3*j,33+4*j,4,ink);rect(-15-j*2,-7+3*j,31+4*j,1,'#f19b5e')}
   for(const i of [-60,60]){rect(i,-41,1,18,ink);lantern(i,-23,3)}
 },false);
}
function quay(w,h){
 const wide=w>500,mid=w/2,H=wide?115:112,mx=Math.round(w*.263);
 const canvas=surface(w,h);useCanvas(canvas);randomState=431;
 stripe(0,H,['#201b4e','#5b3873','#c75673','#fe8c59','#ffce78'],w);
 for(let i=0;i<w/3;i++)dot(w*rnd(),72*rnd(),pick(['#ffc284','#baa0cf','#ffe2c6']),rnd()<.03?2:1);
 halo(mx,52,68,'#ffb16c9c');oval(mx,52,26,26,'#ffaf67');oval(mx,51,25,25,'#ffdc79');oval(mx,49,23,23,'#fff2af');
 for(let i=0;i<40;i++){
   const x=w*rnd(),y=28+59*rnd();
   rect(x,y,10+41*rnd(),1,pick(['#ffcb8d88','#ff878766','#be639033']));
 }
 for(let j=0;j<3;j++){
   const pts=[[0,H]];
   for(let x=0;x<=w+16;x+=11)pts.push([x,78+11*j+10*Math.sin(x/28+j*3)+rnd()*9-26*Math.abs(x-mid)/mid]);
   poly([...pts,[w,H]],['#944572','#643962','#372755'][j]);
 }
 stripe(H,h,['#a34e70','#384472','#275578','#152f56','#172544'],w);
 for(let j=0;j<2500;j++)rect(w*rnd(),H+rnd()*(h-H),1+rnd()*9,1,pick(['#3520525e','#1a2d4c77','#c5719580','#93f5f556']));
 for(const x of [mx,mid-47,mid,mid+47,w*.84]){
   for(let j=0;j<145;j++){
     const h0=rnd()*(h-H)*.9;
     rect(x+(rnd()-.5)*(17+.44*h0),H+h0,1+rnd()*8,1,pick(['#fe793c9c','#ffca5cac','#ff865060','#ffb57066']));
   }
 }
 for(const right of [false,true])placeAt(right?w:0,0,()=>{
   const l=Math.round(w*(right?.30:.175));
   for(let j=0;j<60;j++)pine(rnd()*l,H-6,.57+1.4*rnd());
   for(let j=8;j<l-6;j+=20){
     cottage(j,H-4,pick(['#a63646','#c05033','#374f79']));
     rect(j-4,H-12,2,3,honey);rect(j+6,H-12,2,3,honey);
   }
   if(right)placeAt(w*.162,H-6,()=>{ctx.scale(.97,1.1);beacon(0,0)});
   rect(0,H-4,l+4,7,ink);rect(0,H-4,l+4,2,edge);
   for(let j=4;j<l;j+=9){rect(j,H+3,4,4,ink);rect(j,H+3,1,4,coral)}
   for(let j=6;j<l;j+=24){rect(j,H-22,2,22,ink);lantern(j,H-15,2)}
   for(let j=0;j<50;j++)rect(l*rnd(),H+4+rnd()*13,rnd()*12,1,pick(['#ff825860','#b22f5166','#fec77599']));
 },right);
 for(let j=0;j<(wide?4:1);j++){
   const x=mid-(wide?118:90)-j*21,y=H-3+rnd()*5;
   poly([[x-12,y-3],[x+13,y-3],[x+7,y+1],[x-9,y+1]],ink);rect(x,y-22,1,20,ink);
   poly([[x+2,y-20],[x+11,y-5],[x+2,y-5]],'#ffd596');
 }
 gate(mid,H-5,wide?1:.91);
 return canvas;
}
function pier(canvas,m,chosen,t){
 const {width:w,height:h}=canvas,wide=w>500;
 if(!quays.has(w))quays.set(w,quay(w,h));
 useCanvas(canvas);ctx.drawImage(quays.get(w),0,0);
 randomState=720;
 for(let j=0;j<140;j++){
   const x=w*rnd(),y=123+(h-123)*rnd();
   rect(x+Math.cos(t+j)*3,y,3+Math.sin(j+t)*2,1,pick(['#f8d77a8a','#ff9a6499','#9deff896']));
 }
 for(let i=0;i<9;i++){
   const x=w*(i<5?.09:.65)+14*(i%5)+5*Math.cos(i+t*.45),y=18+(i*27%42)+3*Math.sin(i+t*.7);
   halo(x,y,9,'#ffa8488b');rect(x-2,y-3,5,6,'#fc663b');rect(x-1,y-1,3,4,honey);dot(x,y,ivory);
 }
 halo(w*.838,65,16+7*Math.sin(t*1.6),'#ffe48f96');
 for(const i of fleet){
   const x=(i%(wide?8:4)+.5)*w/(wide?8:4),y=(wide?197:i<4?183:293)+Math.sin(i+t*1.6);
   freight(i,x,y,t,wide?.82:.87,i===chosen,0);
   if(claim(m,i)){
     placeAt(x+23,y-41,()=>{
       rect(-1,-10,2,29,ink);rect(0,-11,1,30,ivory);
       const d=Math.round(1.7*Math.cos(i+3*t));
       poly([[-1,-18],[18,-18+d],[16,-11+d],[18,-5+d],[-1,-5]],ink);
       poly([[1,-16],[16,-16+d],[14,-11+d],[16,-7+d],[1,-7]],'#e33329');
       rect(6,-15,3,7,ivory);rect(4,-13,7,3,ivory);
     });
   }
 }
}
