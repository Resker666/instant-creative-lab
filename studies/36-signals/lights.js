// A row of full observation towers and lighter copper relays on the pier.
const ink='#151933',cream='#fff0ca',brass='#f3ac4e',rust='#c34838';
const beam=['#ffc24d','#43f3e6'],mist=['#ffbd4d60','#45ffec5e'];
const bays=new Map();
function backdrop(w,h){
 const c=surface(w,h);useCanvas(c);randomState=3621;
 const horizon=h-82,mid=w/2;
 stripe(0,horizon+2,['#23285d','#534182','#b25d93','#ff8b72','#ffbe73'],w);
 for(let j=0;j<210;j++){
   const x=w*rnd(),y=horizon*rnd()*.82;
   dot(x,y,ivory);
   if(j%17===0){line(x-2,y,x+2,y,'#ffeac6b0');line(x,y-3,x,y+3,ivory);halo(x,y,7,'#ffce9180')}
 }
 halo(mid,horizon-27,59,'#ffb05fbe');
 oval(mid,horizon-27,26,26,'#ffac60');oval(mid,horizon-27,24,24,'#ffdf83');oval(mid,horizon-27,22,23,'#fff3b9');
 for(let j=0;j<23;j++){
   const x=rnd()*w,y=horizon-12-rnd()*.7*horizon;
   if(Math.abs(x-mid)<40&&y<horizon-24)continue;
   for(let d=0;d<5;d++){
     const wide=12+rnd()*65;
     rect(x-wide/2,y+d*2,wide,2,d===4?'#ffc48775':'#f5919f48');
   }
 }
 for(let j=0;j<3;j++)for(const right of [false,true])placeAt(right?w:0,horizon,()=>{
   const end=mid-(j*18+11);
   for(let x=-10;x<end;x+=14){
     const y=-6-(.18+rnd()*.78)*(1-x/end)*(horizon-18)+j*6;
     const col=['#934e80','#513c6e','#2b3154'][j];
     poly([[x-46,3],[x,y],[x+67,3]],col);
     poly([[x,y],[x+3,y+8],[x+15,y+16],[x+10,y+19],[x+60,2]],['#c66383','#944e7d','#55416d'][j]);
   }
 },right);
 stripe(horizon,h,['#dc7181','#8b578d','#50528b','#22658e','#163d66','#122b48'],w);
 for(let j=0;j<2350;j++){
   const x=w*rnd(),z=(h-horizon)*rnd(),near=Math.abs(x-mid)<z*.47+rnd()*16;
   rect(x,horizon+z,rnd()*10+1,1,near?pick(['#ffb053','#ffdc90','#ff9465','#ff7875']):pick(['#ffb4ae52','#ffe3a743','#181f4b59']));
 }
 for(const right of [false,true])placeAt(right?w:0,horizon,()=>{
   const end=.65*mid;
   for(let x=-4;x<end;x+=9){
     const y=-rnd()*7;
     rect(x,y-7,9,15,ink);rect(x,y-6,7,8,'#b35a67');
     poly([[x-2,y-6],[x+4,y-12],[x+9,y-6]],'#512b55');
     rect(x+2,y-5,2,3,ivory);rect(x+5,y-5,1,3,honey);
     rect(x,6,9,2,ink);rect(x+3,10,2,3,'#ffae69');
     if(rnd()>.76)pine(x+4,6,.8+rnd()*.7);
   }
   // Harbour walls with paired stone arches.
   for(let x=0;x<end-24;x+=12){
     rect(x,-1,12,12,'#31253f');oval(x+5,10,4,7,'#9c5675');oval(x+5,10,3,6,'#453463');
     rect(x,-2,12,2,'#f89568');rect(x+2,1,3,1,'#ae5855');
   }
 },right);
 return c;
}
function skiff(x,y,t){
 placeAt(Math.round(x),Math.round(y+Math.sin(t*2)),()=>{
   poly([[-15,0],[17,0],[10,7],[-9,7]],ink);rect(-10,2,22,2,rust);rect(-6,-3,16,4,ink);
   rect(-1,-24,2,24,ink);poly([[-2,-21],[-2,-4],[-13,-4]],ivory);
   poly([[2,-17],[11,-5],[2,-5]],'#fa7154');rect(-1,-25,9,3,rust);
   rect(-12,8,27,1,ivory);rect(-5,10,9,1,coral);halo(-1,-24,6,'#ffcf51a8');
 });
}
function fullTower(x,y,v,t){
 placeAt(x,y,()=>{
   oval(0,1,14,4,ink);
   poly([[-11,0],[-7,-40],[7,-40],[11,0]],ink);
   for(let i=0;i<37;i++){
     const ww=9-Math.floor(i/10),red=Math.floor((i+4)/10)%2;
     rect(-ww,-i,ww*2+1,1,red?'#d4493b':ivory);rect(ww-4,-i,5,1,red?'#8a3042':'#b99083');
   }
   rect(-2,-9,5,10,ink);rect(-1,-8,2,7,'#653642');
   for(let u=15;u<36;u+=12){rect(-3,-u,4,5,ink);rect(-2,-u,2,3,honey)}
   rect(-11,-39,23,5,ink);rect(-10,-38,21,1,brass);
   for(let u=-10;u<=10;u+=5)rect(u,-44,1,6,ink);
   rect(-11,-44,23,1,ink);
   rect(-8,-54,17,15,ink);rect(-6,-52,13,11,beam[v]);
   rect(-2,-51,5,9,ivory);rect(-4,-52,1,11,ink);rect(4,-52,1,11,ink);
   poly([[-11,-53],[0,-66],[11,-53]],ink);poly([[-8,-54],[0,-63],[8,-54]],rust);
   rect(-1,-71,2,9,ink);dot(-1,-72,ivory,3);
   halo(0,-47,18+Math.sin(t*3),mist[v]);
 });
}
function relay(x,y,v,t){
 placeAt(x,y,()=>{
   for(const sign of [-1,1]){
     line(sign*8,0,sign*3,-26,ink,3);line(sign*8,0,sign*3,-26,brass);
     line(sign*7,-3,-sign*5,-15,ink,2);line(sign*6,-14,-sign*3,-24,brass,2);
   }
   rect(-10,-3,22,4,ink);rect(-10,-4,22,2,'#ca6442');
   rect(-8,-27,18,4,ink);rect(-7,-26,16,2,'#f7944e');
   rect(-1,-53,3,21,ink);
   for(let i=0;i<2;i++){rect(-5,-50+i*4,11,2,ink);rect(-6,-50+i*4,3,2,honey)}
   oval(0,-33,9,10,ink);oval(0,-33,7,8,'#ca793d');oval(0,-33,6,7,beam[v]);
   rect(-2,-38,4,9,ivory);rect(-7,-40,15,2,ink);
   halo(0,-33,22+Math.sin(t*2+x),mist[v]);
 });
}
function places(w,h,q){
 const n=q.m+q.c;
 return seq(n).map(i=>({x:Math.round(w*(i+.5)/n),y:h-16,copy:i>=q.m}));
}
function pier(w,h,q,ps){
 const c=surface(w,h);useCanvas(c);randomState=861;
 for(const {x,y,copy} of ps){
   const width=Math.min(w/ps.length*.35,47);
   if(copy){
     for(let j=-1;j<=1;j++){
       rect(x+j*10-2,y-1,5,15,ink);rect(x+j*10-1,y,2,11,'#a34f41');
       rect(x+j*10-1,y+12,7,1,ivory);
     }
     rect(x-15,y-1,31,5,ink);rect(x-14,y,29,2,brass);
   }else{
     shore(x,y+4,width,10);
     if(width>21){pine(x-17,y,.8);pine(x+18,y+1,.93)}
     if(width>35){cottage(x+25,y,'#ed6548');pine(x-26,y,1.24)}
   }
 }
 return c;
}
const piers=new Map();
function paint(canvas,q,v,t){
 const w=canvas.width,h=canvas.height,mid=w/2,key=[w,q.c,q.m].join(),ps=places(w,h,q);
 if(!bays.has(w))bays.set(w,backdrop(w,h));
 if(!piers.has(key))piers.set(key,pier(w,h,q,ps));
 useCanvas(canvas);ctx.drawImage(bays.get(w),0,0);
 for(let i=0;i<5;i++){
   const x=mid+32+i*8+10*Math.sin(t*.37),y=h-131+Math.sin(i)*7;
   for(const sign of [-1,1])line(x,y,x+sign*3,y+Math.cos(t*4+i)*2,ink);
 }
 for(let i=1;i<18;i++){
   const y=h-82+i*4,x=mid+(7+i)*Math.sin(t*1.1+i*6);
   rect(x,y,5+Math.cos(t*1.7+i)*4,1,ivory);
 }
 skiff(mid+Math.sin(t*.2)*11,h-62,t);
 ctx.drawImage(piers.get(key),0,0);
 // The low copper trunk carries identical signals to the relay lamps.
 if(q.c){
   const start=ps[0].x,end=ps.at(-1).x,yy=h-33;
   rect(start,yy-1,end-start,5,ink);rect(start,yy+1,end-start,1,brass);
   for(let j=0;j<8;j++)rect(start+((t*.17+j/8)%1)*(end-start),yy,5,3,beam[v[0]]);
 }
 ps.forEach(({x,y,copy},i)=>{
   const side=v[i],dir=side?1:-1,Y=y-(copy?33:47),length=Math.min(w/ps.length*.57,62);
   poly([[x,Y+3],[x+dir*length,Y-1],[x+dir*length,Y-19],[x,Y-4]],mist[side]);
   if(copy)relay(x,y,side,t);else fullTower(x,y,side,t);
   const a=x+dir*10;
   poly([[a,Y-5],[a,Y+5],[a+dir*6,Y]],beam[side]);
 });
}
