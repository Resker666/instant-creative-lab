// Original copper clockhouse above the twin locks. Static stonework is
// cached separately from the gears, bells, water and the two moving boats.
const ink='#241d39',wine='#743346',cream='#fff0be',amber='#ffbb51',patina='#208483';
const portsArt=new Map();
function spire(x,y,size){
 placeAt(x,y,()=>{
   ctx.scale(size,size);
   rect(-13,-34,27,36,ink);rect(-11,-33,23,31,'#b95d54');rect(-10,-33,11,31,'#ec9a68');
   for(const xx of [-8,1])for(const yy of [-26,-12]){
     rect(xx,yy,6,10,wine);rect(xx+1,yy+1,4,5,amber);rect(xx+1,yy+1,1,4,ivory);
   }
   rect(-15,-35,31,5,ink);rect(-14,-35,29,2,amber);
   oval(0,-37,12,13,ink);oval(0,-37,10,12,patina);oval(-4,-40,5,8,'#41b39d');
   rect(-12,-39,25,3,ink);rect(-11,-38,23,1,honey);
   poly([[-8,-46],[0,-57],[8,-46]],ink);poly([[-5,-46],[0,-54],[5,-46]],'#dd6a42');
   rect(0,-62,1,10,ink);dot(-1,-62,amber,3);
 });
}
function landscape(w,h){
 const c=surface(w,h);useCanvas(c);
 randomState=3444;
 const mid=w/2,small=w<500,hz=h-79,sun=mid+w*.158;
 stripe(0,hz+2,['#332357','#854078','#ef726b','#ffb865','#ffe8a0'],w);
 halo(sun,43,68,'#ffb873cc');oval(sun,43,28,28,'#ffbe6a');oval(sun,43,26,26,'#fff1ac');
 for(let k=0;k<120;k++)dot(w*rnd(),rnd()*35,pick(['#ffeaaf','#ecaabe','#d58db0']));
 for(let k=0;k<11;k++){
   const x=rnd()*w,y=rnd()*22;
   rect(x-1,y,3,1,ivory);rect(x,y-1,1,3,ivory);
 }
 for(let k=0;k<53;k++)rect(rnd()*w,18+55*rnd(),rnd()*38+4,1,pick(['#ffb799aa','#ffe7819e','#cf6784aa']));
 for(let n=0;n<7;n++){
   const x=rnd()*w,y=21+rnd()*34;
   for(let i=0;i<9;i++){
     const r=2+Math.floor(rnd()*7),u=x+rnd()*41;
     oval(u,y-r,r+4,r,'#ffb479');oval(u,y-r+2,r+4,r,'#d96a85');
   }
   rect(x-12,y,70,2,'#ff9876');
 }
 for(let j=0;j<3;j++)for(let x=-50;x<w+40;x+=29){
   const px=x+30*rnd(),level=hz-17-23*rnd()+8*j-17*Math.cos(2*Math.PI*x/w)**4;
   const col=['#c46680','#95557d','#594975'][j];
   poly([[x-60,hz+4],[px,level],[x+71,hz+4]],col);
   poly([[x-60,hz+4],[px,level],[px-11,level+18],[px-6,level+17],[x-34,hz+4]],['#e48478','#b8657a','#76547d'][j]);
   if(!j)poly([[px-14,level+10],[px,level],[px+11,level+10],[px+2,level+6],[px-6,level+11],[px-5,level+5]],'#ffd199');
 }
 stripe(hz,h,['#ea7883','#7a598a','#345989','#224269','#142f4d'],w);
 for(let i=0;i<4*w;i++){
   const x=rnd()*w,y=hz+78*rnd();
   rect(x,y,1+rnd()*12,1,Math.abs(x-sun)<(y-hz)*.56+10?pick(['#ffd778','#ffa467','#ff936b']):pick(['#74cce974','#35376588','#f0969c7a','#cf9bbb77']));
 }
 for(const r of [false,true])placeAt(r?w:0,hz,()=>{
   const l=w*.29;
   for(let x=0;x<l;x+=7){
     const level=-15-15*rnd()+Math.min(1,x/l)*16;
     rect(x,level,10,4-level,'#5a4062');rect(x+2,level+1,3,3,'#ffae70');
   }
   for(let x=4;x<l-3;x+=15){
     placeAt(x,-1-4*rnd(),()=>{ctx.scale(.74,.86);cottage(0,0,pick(['#348692','#c45040','#ee9652']))});
   }
   for(let x=0;x<l;x+=8)if(rnd()>.5)pine(x,4,.55+.55*rnd());
   spire(small?15:29,2,small?.88:1.13);
   spire(l-6,4,.69);
   rect(0,0,l+10,9,ink);rect(0,1,l+11,2,'#eb9053');
   for(let i=0;i<l;i+=11){rect(i,4,8,3,wine);rect(i,8,3,4,ink)}
   for(let k=0;k<l+4;k+=29){
     rect(k,-6,2,7,ink);rect(k-1,-8,4,4,amber);halo(k,-6,8,'#ffb951c7');
   }
   for(let i=0;i<95;i++)rect(l*rnd(),10+rnd()*13,rnd()*7,1,pick(['#ffb77770','#302d5166','#ff94a560']));
 },r);
 // Twin stone viaducts leave the water visible through their arches.
 const arch=small?23:33;
 for(const r of [false,true])placeAt(mid,hz,()=>{
   for(let x=26;x<mid*.55;x+=arch){
     for(let i=0;i<arch;i++){
       const depth=arch*.57*Math.sqrt(1-((i-arch/2)/(arch/2))**2);
       const y=6-depth;
       rect(x+i,-17,1,Math.max(4,19+y),ink);rect(x+i,y-3,1,3,'#e78857');
     }
     rect(x-2,-16,6,24,ink);rect(x,-13,2,20,'#b75852');
     rect(x-4,4,10,4,ink);
     for(let j=0;j<arch;j+=6)rect(x+j,-21,2,5,ink);
     rect(x,-21,arch,2,'#602d43');rect(x,-16,arch,2,amber);
   }
 },r);
 placeAt(mid,hz+22,()=>{
   oval(0,1,small?53:68,7,ink);oval(0,-1,small?49:64,6,'#9a5350');
   for(const r of [false,true])placeAt(0,0,()=>{
     const n=small?43:55;
     pine(n,-3,.96);pine(n-5,-3,1.24);
     rect(19,-28,n-18,26,ink);rect(21,-26,n-22,23,'#9e4e4d');
     for(let j=24;j<n-6;j+=9){
       rect(j,-21,6,16,ink);rect(j+1,-19,4,9,'#ffb051');
       rect(j+1,-20,4,3,'#fff389');
     }
     poly([[16,-27],[19,-49],[n+4,-26]],ink);poly([[19,-29],[20,-45],[n-2,-29]],patina);
     rect(20,-30,n-18,2,amber);
   },r);
   rect(-26,-69,53,68,ink);rect(-23,-63,47,59,'#b25141');rect(-20,-61,22,58,'#ec8856');
   for(const x of [-24,17]){
     rect(x,-52,8,49,wine);rect(x+1,-52,4,48,'#ffbe65');rect(x+1,-47,1,44,cream);
   }
   rect(-15,-45,31,43,ink);rect(-12,-43,25,39,'#4d2841');
   rect(-29,-48,59,7,ink);rect(-27,-47,55,3,'#ffad4d');
   rect(-29,-6,59,6,ink);rect(-27,-5,55,2,'#e88d4a');
   poly([[-35,-72],[-19,-87],[0,-101],[19,-87],[35,-72]],ink);
   poly([[-30,-74],[0,-97],[30,-74]],'#c9523f');
   poly([[-29,-74],[0,-97],[-6,-74]],'#ff9053');
   rect(-1,-104,3,13,ink);dot(-2,-105,amber,5);
   for(const x of [-26,26]){
     rect(x-1,-86,3,15,ink);rect(x-2,-83,5,5,honey);
   }
 });
 return c;
}
function gear(x,y,n,a,c){
 for(let i=0;i<10;i++){
   const u=a+i*TAU/10;rect(x+n*Math.cos(u)-1,y+n*Math.sin(u)-1,3,3,c);
 }
 oval(x,y,n,n,c);oval(x,y,n-2,n-2,ink);
 for(let i=0;i<4;i++){
   const u=a+i*TAU/4;line(x,y,x+(n-1)*Math.cos(u),y+(n-1)*Math.sin(u),c,2);
 }
 dot(x-1,y-1,ivory,3);
}
function dialFace(x,y,tide,t,ring){
 oval(x,y,28,28,ink);oval(x,y,26,26,'#be6440');oval(x,y,24,24,amber);oval(x,y,22,22,ink);
 oval(x,y,20,20,ring?'#ffba66':cream);oval(x,y,15,15,ring?'#ffde86':'#ffe19c');
 for(let i=0;i<16;i++){
   const a=i*TAU/16-Math.PI/2;
   line(x+16*Math.cos(a),y+16*Math.sin(a),x+19*Math.cos(a),y+19*Math.sin(a),i%4?wine:ink,2);
 }
 const ang=tide*TAU/16-Math.PI/2;
 line(x,y,x+15*Math.cos(ang),y+15*Math.sin(ang),ink,2);
 line(x,y,x-10*Math.cos(ang+1),y-10*Math.sin(ang+1),wine,2);
 oval(x,y,4,4,ink);oval(x,y,2,2,honey);
 halo(x,y,32,ring?'#ffec7799':'#ffcf682e');
 if(ring)for(const side of [-1,1])for(let j=0;j<3;j++){
   const u=x+side*(32+Math.round(2*Math.sin(6*t)));
   line(u,y-11+11*j,u+8*side,y-15+15*j,cream,2);
 }
}
function paintPort(canvas,t,elapsed,side,ring){
 const w=canvas.width,h=canvas.height,mid=w/2,hz=h-79,small=w<500;
 if(!portsArt.has(w))portsArt.set(w,landscape(w,h));
 useCanvas(canvas);ctx.drawImage(portsArt.get(w),0,0);
 randomState=20;
 for(let i=0;i<140;i++){
   const x=w*rnd(),y=hz+81*rnd();
   if(Math.abs(x-mid)>68||y>hz+30)rect(x+5*Math.cos(i+t),y,3+2*Math.sin(t*2+i),1,'#ffe5a376');
 }
 for(let k=0;k<6;k++){
   const x=w*.24+k*9+5*Math.sin(t*.6),y=18+Math.sin(k*1.2)*6,d=2*Math.sin(4*t+k);
   line(x-3,y-d,x,y,ink);line(x,y,x+3,y-d,ink);
 }
 gear(mid-5,hz-8,7,t*.5,amber);gear(mid+5,hz+2,6,-t*.6,'#ef9752');
 const px=mid+6*Math.sin(t*2.65);
 line(mid,hz-24,px,hz+10,'#ffe692',2);oval(px,hz+10,5,6,ink);oval(px,hz+10,4,5,amber);
 dialFace(mid,hz-42,elapsed,t,ring);
 for(const i of [0,1]){
   const x=w*(i?.78:.22),y=h-13+Math.sin(t*1.85+i)*1.8;
   const scale=small?.97:1.18;
   if(i===side){
     halo(x,y-27,61,'#ffe585bb');
     const b=y-(small?65:76)+2*Math.cos(3*t);
     poly([[x-11,b-6],[x+11,b-6],[x,b+7]],ink);
     poly([[x-7,b-4],[x+7,b-4],[x,b+4]],honey);
     rect(x-2,b-13,5,5,ink);dot(x-1,b-12,cream,3);
   }
   freight(i?3:1,x,y,t,scale,i===side,0);
   for(let j=0;j<8;j++)rect(x-43+j*11,y+8+2*Math.sin(j+t),6,1,'#a2edef');
 }
}
