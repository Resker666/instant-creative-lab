// Fireworks over the harbour. The sky is independent of the boat.
const berry='#872f4e',silk='#d64447',sugar='#ffd07b';
function festival(w,h){
 const c=surface(w,h);useCanvas(c);randomState=4902;
 const span=leftSpan(w),mid=span/2,hz=h-69;
 stripe(0,hz+1,['#141133','#372963','#79337e','#c35885','#ff925a'],w);
 for(let i=0;i<span*.48;i++){
   const x=rnd()*span,y=rnd()*(hz-10);
   dot(x,y,pick([ivory,'#cf9bff','#9cdbff']));
   if(i%17===0){halo(x,y,8,'#ef98ff86');rect(x-1,y,3,1,ivory);rect(x,y-2,1,5,ivory)}
 }
 const moon=hz-50;
 halo(mid,moon,52,'#ffb05ba3');
 oval(mid,moon,22,22,'#ffad58');oval(mid,moon,21,21,'#ffe6a3');oval(mid,moon,19,19,'#fff0c1');
 for(const [x,y,r] of [[-9,-6,3],[-7,-9,4],[8,6,5],[11,1,2],[-3,12,2]])oval(mid+x,moon+y,r,r,'#ffd88b');
 for(let i=0;i<18;i++){
   const x=rnd()*span,y=hz-8-rnd()*29;
   rect(x,y,12+41*rnd(),1,'#e290b57a');rect(x-6,y+2,6+42*rnd(),1,'#ffbca77a');
 }
 for(const right of [false,true])placeAt(mid,hz,()=>{
   for(let j=0;j<2;j++)for(let x=16+j*12;x<mid+32;x+=17){
     const y=-7-Math.min(x*.23,31)*(.45+rnd()*.65)+j*6;
     poly([[x-27,0],[x,y],[x+33,0]],j?'#29204c':'#5b3074');
     poly([[x-24,0],[x,y],[x+4,y+12],[x,y+8]],j?'#47204c':'#8d4681');
   }
 },right);
 stripe(hz,h,['#e96570','#9a406c','#51305c','#2f244d','#171939'],w);
 for(let i=0;i<w*5;i++){
   const x=rnd()*span,z=rnd()*68;
   rect(x,hz+z,1+rnd()*10,1,Math.abs(x-mid)<z*.35+rnd()*9?pick([honey,ivory,'#fff6b888']):pick(['#ffbf9957','#d866bb9b','#4a264f91','#96b1ed84']));
 }
 for(const right of [false,true])placeAt(mid,hz,()=>{
   for(let x=33;x<mid;x+=13){
     const y=rnd()*9;
     rect(x-1,-y-3,14,10,ink);rect(x,-y-3,11,8,'#803845');
     poly([[x-2,-y-2],[x+6,-y-10],[x+13,-y-2]],ink);
     line(x-2,-y-3,x+5,-y-11,silk,2);
     rect(x+2,-y,2,3,honey);rect(x+7,-y,2,3,ivory);
     rect(x-1,6,14,2,ink);rect(x+4,8,2,rnd()*6,'#ffc86aab');
     if(x>50&&rnd()<.21)pine(x,3,1);
   }
 },right);
 return c;
}
function burst(x,y,r,s,t,color){
 const age=(t*.26+s)%1,u=Math.min(1,age/.72),radius=r*(.46+.56*Math.sin(u*1.53));
 const alpha=1-.74*Math.sin(u*1.57)**4;
 ctx.save();ctx.globalAlpha=alpha;
 halo(x,y,r,color+'55');
 for(let i=0;i<29;i++){
   const a=TAU*i/29+2.3*s,z=radius*(.81+.16*Math.cos(i*7));
   for(let j=0;j<8;j++){
     const d=z*(.47+j*.075),dx=Math.cos(a)*d,dy=Math.sin(a)*d+u*u*j*.95;
     if((i+j)%3!==0)dot(x+dx,y+dy,j===7?ivory:color,j===7?2:1);
   }
   const f=radius*.39;
   dot(x+f*Math.cos(a),y+f*Math.sin(a),honey);
 }
 oval(x,y,2,2,ivory);ctx.restore();
}
function star(x,y,r,c){
 poly(ar(10).map(i=>{
   const z=i%2?r*.48:r,a=TAU*i/10-Math.PI/2;
   return [x+Math.cos(a)*z,y+Math.sin(a)*z];
 }),c);
}
function lamp(x,y,t){
 const dy=Math.round(2*Math.sin(t+x));
 rect(x,0,1,y,brass);rect(x-1,y+8+dy,3,10,honey);
 oval(x,y+dy,10,12,ink);oval(x,y+dy,8,10,silk);oval(x,y+dy,5,10,'#ff833c');
 rect(x-2,y-8+dy,4,16,sugar);rect(x-5,y-12+dy,11,2,brass);rect(x-5,y+10+dy,11,2,brass);
 halo(x,y+dy,19,'#ff66184d');
}
// Tiny seven-segment display. Left is current score, right is the target.
function digits(x,y,value,color){
 const marks=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
 const rows=[[1,0,8,2],[9,1,2,8],[9,11,2,8],[1,18,8,2],[0,11,2,8],[0,1,2,8],[1,9,8,2]];
 const text=String(value).padStart(4,' ');
 for(let j=0;j<4;j++){
   const u=x+j*15;
   rect(u-2,y-2,15,24,'#242239');
   const pattern=text[j]==='-'?'g':text[j]===' '?'':marks[+text[j]];
   rows.forEach(([a,b,w,h],i)=>rect(u+a,y+b,w===2?3:w,h===2?3:h,pattern.includes('abcdefg'[i])?color:'#34314a'));
 }
}
const booth=surface(180,170);
function cabin(x,w,h,t,score,limit,call){
 const dest=ctx;useCanvas(booth);
 rect(0,0,180,170,ink);rect(3,0,174,170,brass);rect(5,0,170,170,berry);
 for(let j=0;j<11;j++){
   rect(8+15*j,0,12,127,'#612542');rect(9+15*j,0,2,127,'#a34650');
 }
 rect(18,11,144,103,ink);rect(20,13,140,100,'#2d2045');
 for(let j=0;j<8;j++)rect(20,14+13*j,140,2,'#65304b');
 for(const j of [24,156])lamp(j,36,t);
 keeper(90,55+Math.sin(t*2)*1.3,t);
 poly([[57,78],[88,90],[122,78],[123,86],[89,100],[57,86]],berry);
 poly([[57,76],[88,87],[122,76],[122,83],[89,96],[57,83]],silk);
 star(90,92,9,ink);star(90,92,7,honey);
 for(const j of [18,150]){
   rect(j,79,12,32,ink);
   for(let v=0;v<5;v++)rect(j+2,104-5*v,8,3,v<3+Math.sin(t*5)&&call===+(j===150)?beam[call]:'#62364d');
 }
 rect(5,111,170,59,ink);rect(7,113,166,53,'#ae4746');rect(9,115,162,49,'#f1ab5c');
 rect(11,117,158,45,ink);
 digits(20,129,score,aqua);digits(105,129,limit,honey);
 star(90,139,9,score>=limit?aqua:silk);
 for(let j=0;j<6;j++)for(const y of [120,156])rect(18+j*25,y,18,2,(j+Math.floor(t*3))%3===0?ivory:berry);
 ctx=dest;ctx.drawImage(booth,x,0,w-x,h);
}
function paint(canvas,row,t,score,limit){
 const w=canvas.width,h=canvas.height,span=leftSpan(w),d=span/10;
 if(!horizons.has(w))horizons.set(w,festival(w,h));
 if(!shoals.has(w))shoals.set(w,reeds(w,h,10));
 useCanvas(canvas);ctx.drawImage(horizons.get(w),0,0);
 burst(span*.21,h-126,43,.21,t,'#ffad44');
 burst(span*.76,h-129,46,.36,t,'#58ffda');
 burst(span*.89,h-111,24,.18,t,'#ff7eae');
 burst(span*.33,h-104,21,.42,t,'#ff8bca');
 for(let j=0;j<10;j++)rect(span/2+j*1.3*Math.sin(t*1.3+j*.7),h-67+j*4,4+j*.4,1,ivory);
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
 cabin(span,w,h,t,score,limit,row.call??row.a.ear);
}
