// A winter sky over the listening pier. Only public signals reach the canvas.
const metal='#204a5b',frost='#a4f2e9',lilac='#bda7f6';
function aurora(w,h){
 const c=surface(w,h);useCanvas(c);randomState=853;
 const span=leftSpan(w),mid=span/2,hz=h-68;
 stripe(0,hz+1,['#081532','#213664','#42589a','#9761a9','#ff997e'],w);
 for(let i=0;i<span*.65;i++){
   const x=rnd()*span,y=rnd()*(hz-10);
   dot(x,y,pick([ivory,'#cbc4eff0',frost]));
   if(i%18===0){
     halo(x,y,8,'#7adfff86');rect(x-1,y,3,1,ivory);rect(x,y-2,1,5,ivory);
   }
 }
 for(const j of [0,1]){
   for(let x=0;x<span;x++){
     const u=x/span,r=Math.sin(u*13+j*2),y=25+j*15+15*r+Math.cos(u*28+.4)*6;
     const a=15+7*rnd()+10*Math.cos(u*9+j),z=Math.floor(3+10*Math.sin(u*12+2)**2);
     const rgb=j?'#53ffcd':'#83c0ff';
     for(let dy=0;dy<a;dy++)dot(x+dy*.25,y-dy,rgb+Math.floor(155*(1-dy/a)**2*z/13).toString(16).padStart(2,'0'));
     dot(x,y,j?'#84ffede0':'#91c1fd8f');
   }
 }
 const mx=mid+3,my=hz-59;
 halo(mx,my,43,'#7bd9ff80');oval(mx,my,18,18,'#ffdc8a');
 oval(mx,my,17,17,'#fffbdc');oval(mx+7,my-6,15,15,'#263d71');
 for(const [x,y] of [[mx+10,my-8],[mx+30,my+7]]){
   rect(x-2,y,5,1,cream);rect(x,y-3,1,7,cream);
 }
 for(let j=0;j<3;j++)for(const right of [false,true])placeAt(mid,hz,()=>{
   for(let x=12+18*j;x<mid+30;x+=21){
     const y=-6-Math.min(x*.48,51)*(.52+.55*rnd())+j*5;
     poly([[x-34,0],[x,y],[x+39,0]],['#7662a3','#3b4a83','#192e58'][j]);
     poly([[x-30,0],[x,y+2],[x+9,y+15],[x+1,y+11],[x-1,y+15],[x-3,y+10]],['#fba7bd','#a68dd3','#516297'][j]);
     if(j===2&&rnd()>.3)pine(x,2,.55+rnd()*.46);
   }
 },right);
 stripe(hz,h,['#997bb5','#2977a0','#0e4e74','#132a4a','#071f37'],w);
 for(let i=0;i<w*4;i++){
   const x=rnd()*span,y=rnd()*68;
   rect(x,hz+y,1+10*rnd(),1,Math.abs(x-mx)<y*.55+rnd()*6?pick([ivory,'#fba179',honey]):pick(['#6ef7df9b','#94b5ef67','#201d5d7d','#e2f0ff68']));
 }
 for(const right of [false,true])placeAt(mid,hz,()=>{
   for(let x=50;x<mid;x+=13){
     const y=rnd()*6;
     rect(x-1,-y-3,14,10,ink);rect(x,-y-3,11,8,'#8e4a51');
     poly([[x-2,-y-2],[x+6,-y-10],[x+13,-y-2]],ink);
     line(x-2,-y-3,x+5,-y-11,lilac,2);
     rect(x+2,-y,2,3,honey);rect(x+7,-y,2,3,ivory);
     rect(x-1,6,14,2,ink);rect(x+4,8,2,rnd()*6,'#ffc86aab');
   }
 },right);
 return c;
}
function reel(x,y,t,col){
 for(const [r,c] of [[19,ink],[17,'#91b7b9'],[15,'#e7f5dc'],[13,col],[11,'#493549']])oval(x,y,r,r,c);
 for(let i=0;i<3;i++){
   const a=t*1.7+i*TAU/3;
   line(x-1,y-1,x-1+Math.cos(a)*13,y-1+Math.sin(a)*13,'#adccc3',4);
 }
 oval(x,y,5,5,ink);oval(x,y,3,3,honey);dot(x-1,y-1,ivory,2);
}
function coupon(x,y,s,c=brass){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   for(const [a,b,d,e,f] of [[-20,-14,41,29,ink],[-18,-12,37,25,'#a9512d'],[-18,-12,37,22,c],[-16,-10,33,18,'#ffe696'],[-14,-8,29,14,c]])rect(a,b,d,e,f);
   for(const z of [-19,19])oval(z,0,4,4,ink);
   for(let j=-3;j<=3;j++){const d=[9,5,3,5][Math.abs(j)];rect(3*j-1,-d,2,2*d,'#80342c')}
 });
}
const booth=surface(180,170);
function studio(x,w,h,t,first,call){
 const dest=ctx,live=call!==null,c=live?beam[call]:beam[first];
 useCanvas(booth);
 rect(0,0,180,170,ink);rect(3,0,174,170,brass);rect(5,0,170,170,metal);
 for(let i=0;i<12;i++){
   rect(8,6+i*12,165,9,'#13293f');
   rect(8,5+i*12,165,1,'#48717b');
 }
 for(const j of [0,1]){
   const u=10+j*132;
   rect(u,9,28,82,ink);rect(u+2,11,24,78,'#89514a');
   for(let i=0;i<9;i++)rect(u+5,14+i*8,18,4,'#412c40');
   for(let i=0;i<4;i++)rect(u+7,71-i*8,6,2,beam[j]);
 }
 keeper(91,58+Math.sin(2*t)*1.4,t);
 for(const [y,col] of [[127,ink],[130,'#cf8050'],[132,'#713d42'],[164,brass],[166,ink]])rect(4,y,172,170-y,col);
 rect(10,109,160,54,ink);rect(12,111,156,49,'#728c90');rect(14,113,152,45,metal);
 for(const j of [0,1]){
   const u=34+j*112;
   reel(u,133,t*(live?1.4:.36)+j,j&&live?c:brass);
   rect(u-10,154,21,2,j?live?c:'#75919b':beam[first]);
 }
 rect(56,116,68,36,ink);rect(58,118,64,24,'#0e353f');
 for(let i=0;i<30;i++){
   const a=i*.8-t*6,b=Math.round((live?6:3)*(1+Math.sin(a*.33))*.65*Math.sin(a));
   rect(60+i*2,130-Math.abs(b),1,1+Math.abs(b)*2,c);
 }
 for(let j=0;j<8;j++)rect(60+8*j,145,6,4,j<4?beam[first]:live?c:'#7098a0');
 line(36,151,65,155,ink,2);line(65,155,115,155,ink,2);line(115,155,146,151,ink,2);
 if(live)halo(90,130,32,call?'#36ffb73c':'#ffb8223c');
 ctx=dest;ctx.drawImage(booth,x,0,w-x,h);
}
function paint(canvas,row,t){
 const w=canvas.width,h=canvas.height,span=leftSpan(w),d=span/10;
 if(!horizons.has(w))horizons.set(w,aurora(w,h));
 if(!shoals.has(w))shoals.set(w,reeds(w,h,10));
 useCanvas(canvas);ctx.drawImage(horizons.get(w),0,0);
 for(let j=0;j<10;j++)rect(span/2+j*2*Math.sin(t*1.3+j*.7),h-67+j*4,4+j*.4,1,ivory);
 for(let i=0;i<8;i++){
   const x=23+i*span/8,y=8+Math.floor(13*(1+Math.sin(i*13)));
   if(Math.sin(3*t+i)>.46){rect(x-2,y,5,1,cream);rect(x,y-2,1,5,cream)}
 }
 ctx.drawImage(shoals.get(w),0,0);
 row.v.forEach((v,i)=>{
   const x=Math.round((i+.5)*d),y=h-13,s=Math.min(1,d/32),dir=v?1:-1;
   placeAt(x,y,()=>{
     ctx.scale(s,s);
     poly([[0,-47],[dir*28,-62],[dir*28,-42]],mist[v]);
     fullTower(0,0,v,t);
     halo(0,-47,13+Math.sin(t*3+i)*3,v?'#44ffe5b9':'#ffbf57bd');
   });
 });
 studio(span,w,h,t,row.a.ear,row.call);
}
