// First light in the observatory. The report strip contains only public
// information. The pilot's journal fills up one row at a time.
const timber='#76394a',wine='#442840';
function dawn(w,h){
 const c=surface(w,h);useCanvas(c);randomState=385;
 const span=leftSpan(w),mid=span/2,hz=h-71;
 stripe(0,hz+2,['#332657','#82447e','#d76675','#ff9665','#ffe8a1'],w);
 for(let j=0;j<150;j++){
   const x=rnd()*span,y=rnd()*hz*.7;
   dot(x,y,ivory);
   if(j%14===0){halo(x,y,8,'#fff6d093');rect(x-2,y,5,1,ivory);rect(x,y-3,1,7,ivory)}
 }
 halo(mid,hz-25,53,'#ffa24fdf');
 for(const [r,col] of [[26,'#ffa64c'],[24,'#ffda76'],[22,'#fffac9']])oval(mid,hz-25,r,r,col);
 for(let j=0;j<40;j++){
   const x=rnd()*span,y=9+rnd()*(hz-17);
   if(Math.abs(x-mid)<44&&y<hz-19)continue;
   const s=8+35*rnd();
   rect(x-s/2,y,s,2,'#ffbc9157');rect(x-s/2+3,y+2,s+9,1,'#ffe0af87');
   rect(x-s/2+6,y-3,s/2,3,'#f6959570');
 }
 for(let j=0;j<3;j++)for(const right of [false,true])placeAt(mid,hz,()=>{
   for(let x=24+j*20;x<mid+18;x+=18){
     const y=-7-(.5+rnd()*.6)*Math.min(x*.28,48)+7*j;
     poly([[x-35,1],[x,y],[x+40,1]],['#a3577d','#66426a','#362a52'][j]);
     poly([[x-29,0],[x,y],[x-3,y+12],[x+5,y+14],[x-11,y+18]],['#e98280','#ad526b','#6f3d60'][j]);
   }
 },right);
 stripe(hz,h,['#ffa669','#d96269','#794575','#403463','#222846'],w);
 for(let i=0;i<w*4;i++){
   const x=span*rnd(),z=rnd()*72;
   rect(x,hz+z,1+10*rnd(),1,Math.abs(x-mid)<10+rnd()*z*.7?pick([ivory,honey,'#ff9866']):pick(['#ffcca665','#242e5956','#ffe19340']));
 }
 for(const right of [false,true])placeAt(mid,hz,()=>{
   for(let x=40;x<=mid;x+=11){
     const y=rnd()*6;
     rect(x,-y-6,10,13,ink);rect(x+1,-y-6,8,11,'#a04b49');rect(x+2,-y-4,3,5,honey);
     poly([[x-2,-y-6],[x+4,-y-14],[x+12,-y-6]],wine);
     if(rnd()>.69)pine(x+6,3,rnd()*.5+.63);
     rect(x,4,11,3,wine);rect(x+5,9,3,rnd()*6,'#fbb656');
   }
 },right);
 for(let x=0;x<span;x++){
   const u=(x-mid)/mid,y=Math.round(3+22*u**6);
   rect(x,0,1,y+4,ink);rect(x,0,1,y+1,timber);rect(x,y,1,2,brass);
 }
 for(const right of [false,true])placeAt(right?span:0,0,()=>{
   poly([[0,0],[span*.18,0],[26,34],[10,55],[7,100],[0,101]],ink);
   poly([[0,0],[span*.16,0],[22,34],[5,56],[3,90],[0,91]],'#a73650');
   poly([[0,0],[span*.1,0],[16,29],[4,46]],'#e4504a');
   line(0,54,15,41,honey,3);
   for(let j=0;j<5;j++)dot(12-2*j,49+3*j,brass,2);
 },right);
 return c;
}
function openBook(x,y,s,t,n){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   rect(-44,0,89,20,ink);rect(-42,3,85,15,'#ad5443');
   for(const r of [false,true])placeAt(0,0,()=>{
     for(let j=0;j<3;j++)poly([[0,4-j*2],[35,-2-j*2],[42,15-j*2],[0,18-j*2]],['#bc783b','#ffd280',cream][j]);
     for(let i=0;i<4;i++)line(5,2+3*i,30+i,3*i-2,'#c69163');
     for(let i=0;i<6;i++)if(n>i+(r?6:0))dot(6+i*4,6-i*.5,r?'#0c766a':wine,3);
   },r);
   const tx=-17+Math.sin(t*2)*3;
   line(tx-10,-25,tx,6,ink,5);line(tx-9,-24,tx,4,brass,3);rect(tx-11,-27,6,5,rust);
 });
}
const studio=surface(178,160);
function desk(w,h,t,n,ear){
 const d=w-leftSpan(w),dest=ctx;
 useCanvas(studio);
 rect(0,0,178,160,ink);rect(3,0,172,160,timber);rect(5,0,168,160,brass);
 rect(8,0,162,158,wine);rect(10,2,158,156,'#693748');
 randomState=348;
 for(let j=0;j<4;j++){
   for(let i=0;i<26;i++){
     const x=11+i*6,y=31+32*j,z=11+Math.floor(18*rnd());
     rect(x,y-z,5,z,pick(['#a04f40','#385575','#1a6971','#b87946','#a64a5a']));
     rect(x+1,y-z+2,3,1,brass);rect(x,y-4,5,1,honey);
   }
   rect(9,32+j*32,160,5,ink);rect(10,32+j*32,158,2,brass);
 }
 keeper(99,62+Math.round(Math.sin(t*2)),t);
 rect(0,130,178,30,ink);rect(2,132,174,15,'#b55c41');rect(2,147,174,3,brass);rect(2,151,174,6,timber);
 for(let i=0;i<20;i++)rect(6+rnd()*146,133+rnd()*13,3+rnd()*18,1,'#f18a52');
 openBook(98,130,1,t,n);
 // Green glass reading lamp, looped receiver wire and call indicator.
 for(let i=0;i<3;i++)oval(34,138-i*3,16-i*4,4,[ink,coppermine,honey][i]);
 rect(30,82,8,51,ink);rect(32,82,4,51,brass);rect(32,99,2,29,cream);
 oval(34,89,24,8,ink);oval(34,88,21,6,honey);oval(34,89,13,4,cream);
 poly([[10,87],[19,69],[47,69],[58,87]],ink);poly([[14,85],[21,71],[45,71],[54,85]],patina);
 rect(16,82,36,2,aqua);rect(22,73,12,3,'#66c898');oval(34,68,6,3,honey);
 halo(34,95,31+Math.sin(t*3)*2,'#ffb951a5');
 line(142,62,155,99,ink,3);line(155,99,152,120,ink,3);
 rect(144,116,23,25,ink);rect(146,118,19,20,brass);oval(155,128,8,8,wine);
 oval(155,128,6,6,beam[ear]);halo(155,128,17,mist[ear]);dot(153,125,cream,3);
 ctx=dest;
 ctx.drawImage(studio,w-d,0,d,h);
}
function paint(canvas,row,t,n){
 const w=canvas.width,h=canvas.height,span=leftSpan(w),d=span/10,mid=span/2;
 if(!horizons.has(w))horizons.set(w,dawn(w,h));
 if(!shoals.has(w))shoals.set(w,reeds(w,h,10));
 useCanvas(canvas);ctx.drawImage(horizons.get(w),0,0);
 for(let i=0;i<7;i++){
   const x=mid-65+i*8+Math.sin(t*.38)*13,y=h-123+Math.sin(i)*7;
   for(const j of [-1,1])line(x,y,x+j*3,y+Math.cos(t*4+i)*2,ink);
 }
 for(let j=0;j<12;j++)rect(mid+j*Math.sin(t*1.3+j*3),h-70+j*4,4+j*.4,1,ivory);
 for(let i=0;i<9;i++)oval((i*82+9*t)%(span+110)-52,h-79+Math.sin(i)*13,60,3,'#ffdab634');
 ctx.drawImage(shoals.get(w),0,0);
 row.v.forEach((v,i)=>{
   const x=Math.round((i+.5)*d),y=h-13,s=Math.min(1,d/32),dir=v?1:-1;
   placeAt(x,y,()=>{
     ctx.scale(s,s);
     poly([[0,-47],[dir*31,-65],[dir*31,-43]],mist[v]);
     fullTower(0,0,v,t);
     halo(0,-47,14+Math.sin(t*3+i)*3,v?'#44ffe5b9':'#ffbf57bd');
   });
 });
 desk(w,h,t,n,row.ear);
}
