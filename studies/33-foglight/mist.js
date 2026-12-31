// The shore is cached. The moving radar, bioluminescent wake and pennant
// depend on time and the public recommendation only, never the hidden cargo.
const harbors=new Map(),ink='#11223a',gold='#ffd363',glow='#63fff3';
function shoreView(w,h){
 const a=surface(w,h);useCanvas(a);randomState=729;
 const narrow=w<500,mid=w/2,hz=h-78;
 stripe(0,hz+2,['#171944','#303075','#6555a0','#d077aa','#ffa674'],w);
 for(let j=0;j<220;j++){
   const x=rnd()*w,y=rnd()*(hz-20);
   dot(x,y,pick(['#dddafa','#d997fd','#fff7c4']),rnd()<.95?1:2);
 }
 for(const x of [w*.26,w*.65,w*.88]){
   const y=rnd()*21+7;
   rect(x-2,y,5,1,ivory);rect(x,y-2,1,5,ivory);halo(x,y,7,'#fffade60');
 }
 // Folds of light behind the islands.
 for(let layer=0;layer<2;layer++){
   for(let x=0;x<w;x++){
     const phase=x*5.7/w+layer*1.2;
     const y=21+10*Math.sin(phase*1.65)+7*Math.cos(phase*3)+6*layer;
     const l=23+9*Math.sin(phase*4)+rnd()*9;
     const tint=layer?'#87ffce':'#56cfff';
     const g=ctx.createLinearGradient(x,y-l,x,y+4);
     g.addColorStop(0,tint+'00');g.addColorStop(.82,tint+(layer?'55':'70'));g.addColorStop(.94,tint+'95');g.addColorStop(1,tint+'00');
     rect(x,y-l,1,l+5,g);
   }
 }
 const moonX=mid+.04*w;
 halo(moonX,33,52,'#ffe6acb3');oval(moonX,32,18,18,'#ffce7b');oval(moonX,31,16,16,'#fff4c2');
 for(let k=0;k<11;k++)oval(moonX+18*rnd()-10,33+16*rnd()-9,1+Math.floor(3*rnd()),1,'#ffd38182');
 for(let i=0;i<48;i++)rect(w*rnd(),32+35*rnd(),rnd()*38+4,1,pick(['#ff997878','#ffe78373','#ffa8de70']));
 for(let row=0;row<2;row++){
   for(let x=-5;x<w+48;x+=28){
     const y=hz-5-(14+20*rnd())*(.5+.5*Math.abs(x-mid)/mid)+row*10;
     const p=x+5+12*rnd();
     poly([[x-32,hz+5],[p,y],[x+55,hz+5]],row?'#404782':'#8163a2');
     poly([[x-32,hz+5],[p,y],[x+2,y+11],[x+6,y+13],[x-13,hz+5]],row?'#635496':'#aa699e');
     if(!row&&y<=hz-19)poly([[p-9,y+6],[p,y],[p+8,y+6],[p,y+4],[p-4,y+6],[p-3,y+4]],'#ffb5ae');
   }
 }
 stripe(hz,h,['#bb7db2','#39689b','#174e77','#0b3655','#0b2942'],w);
 for(let i=0;i<w*4;i++){
   const x=w*rnd(),y=hz+77*rnd();
   const c=Math.abs(x-moonX)<(y-hz)*.65+6?pick(['#f78c87','#ffda8c','#fca575']):pick(['#94d4df55','#143d6d77','#c38ec980','#9dcdeb5e']);
   rect(x,y,2+rnd()*11,1,c);
 }
 for(const right of [0,1])placeAt(right?w:0,hz,()=>{
   const length=Math.round(w*(right?.34:.39));
   for(let k=0;k<length;k+=4){
     const depth=3+rnd()*13;
     rect(k,-depth,7,depth+2,'#333459');
     if(rnd()>.4)rect(k+1,1-depth,2,2,honey);
   }
   for(let k=0;k<length;k+=13)pine(k,1,.4+.56*rnd());
   for(let k=6;k<length-6;k+=19)placeAt(k,1+rnd()*4,()=>{
     ctx.scale(.79,.85);cottage(0,0,pick(['#ff7360','#56cbbc','#ffb139']));
     rect(-7,-10,4,4,'#ffd55b');halo(-6,-8,8,'#ff9d4999');
   });
   rect(0,2,length,6,ink);rect(0,2,length,2,'#e89869');
   for(let j=6;j<length;j+=10){
     rect(j,5,4,6,ink);rect(j,5,2,5,'#cd674a');
     for(let z=0;z<6;z++)rect(j+(rnd()-.5)*9,10+rnd()*20,rnd()*5,1,'#ffab6766');
   }
   for(let k=9;k<length;k+=28){
     rect(k,-4,2,7,ink);dot(k-1,-5,ivory,3);halo(k,-5,11,'#ff9b5a9a');
   }
 },!!right);
 const tx=narrow?22:40;
 placeAt(tx,hz+13,()=>{
   oval(0,0,32,6,ink);oval(0,-2,31,4,'#a36061');oval(0,-4,27,4,'#27615c');
   for(const x of [-20,22])pine(x,-3,.66);
   poly([[-16,-3],[-10,-49],[10,-49],[17,-3]],ink);
   poly([[-13,-5],[-8,-46],[8,-46],[14,-5]],ivory);
   for(const y of [-38,-21]){
     const d=y===-38?9:11;
     rect(-d,y,d*2+1,8,'#dc5044');rect(-d,y,6,8,'#902e4b');
   }
   rect(-3,-15,7,11,ink);rect(-1,-13,4,8,'#81435a');rect(-2,-29,5,7,ink);rect(-1,-28,3,4,honey);
   rect(-14,-49,29,5,ink);rect(-13,-49,26,2,honey);rect(-11,-64,23,16,ink);
   rect(-9,-63,19,12,'#d68243');rect(-6,-63,13,12,'#fffbb6');
   poly([[-16,-63],[0,-77],[16,-63]],ink);poly([[-11,-65],[0,-74],[11,-65]],'#e15848');rect(-1,-80,3,7,ink);
   dot(-1,-81,honey,3);
 });
 placeAt(w-tx,hz+7,()=>{
   rect(-11,-29,25,26,ink);rect(-8,-26,19,22,'#31767d');
   rect(-17,-21,33,10,ink);rect(-15,-19,29,6,'#93e1ce');
   for(let i=-12;i<=10;i+=6)rect(i,-19,3,6,ink);
   rect(-3,-45,6,17,ink);
   line(-15,-28,-7,-36,ink,2);line(11,-28,6,-36,ink,2);
   oval(0,-53,22,22,ink);oval(0,-53,20,20,'#64d2ae');oval(0,-53,18,18,'#135154');
   oval(0,-53,12,12,'#32847a');oval(0,-53,11,11,'#12424e');
   rect(-18,-53,36,1,'#57bba6');rect(0,-71,1,36,'#57bba6');
 });
 return a;
}
function harbor(canvas,choice,t){
 const {width:w,height:h}=canvas,small=w<500,key=w+'/'+h,hz=h-78;
 if(!harbors.has(key))harbors.set(key,shoreView(w,h));
 useCanvas(canvas);ctx.drawImage(harbors.get(key),0,0);
 const x0=small?22:40,rad=w-x0,ry=hz-46;
 const angle=t*1.45;
 for(let k=0;k<18;k++){
   const a=angle-k*.065;
   line(rad,ry,rad+17*Math.cos(a),ry+17*Math.sin(a),k?'#78fab73b':'#cdffd7');
 }
 for(const [u,v] of [[-9,-2],[8,-6],[4,10]]){dot(rad+u,ry+v,glow,2);halo(rad+u,ry+v,4,'#a8ffbecc')}
 randomState=68;
 for(let j=0;j<112;j++)rect(rnd()*w+Math.sin(t+j)*6,hz+77*rnd(),3+2*Math.sin(t*3+j),1,'#c6e4ff88');
 for(let k=0;k<5;k++){
   const u=w*.34+12*k+3*Math.sin(t),v=15+Math.sin(k*1.2)*5,a=2*Math.sin(t*4+k);
   line(u-3,v-a,u,v,ink);line(u,v,u+3,v-a,ink);
 }
 const loc=i=>w*(i+.5)/3,beam=choice===-1?w*.53:loc(choice),y=h-10;
 poly([[x0,hz-46],[beam-56,y],[beam+56,y],[x0,hz-42]],'#ffe67e48');
 poly([[x0,hz-46],[beam-23,y],[beam+23,y],[x0,hz-44]],'#fff4a736');
 halo(x0,hz-44,29+3*Math.sin(t*2),'#ffef86ed');
 for(const i of fleet){
   const x=loc(i),dy=Math.sin(1.8*t+i)*1.7;
   const scale=small?.89:1.1;
   if(i===choice){
     halo(x,y-22,56,'#ffe2728f');
     const u=y-(small?60:72)+Math.sin(t*3)*2;
     poly([[x-11,u-4],[x+11,u-4],[x,u+8]],ink);
     poly([[x-8,u-2],[x+8,u-2],[x,u+6]],gold);
   }
   freight(i+1,x,y+dy,t,scale,choice===i,0);
   for(let j=0;j<4;j++)rect(x-27+17*j,y+7+2*Math.sin(t+j),9,1,'#61e8ff');
 }
}
