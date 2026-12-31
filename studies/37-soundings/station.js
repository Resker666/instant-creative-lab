// The visible sea mist is decorative. Neither the actual weather nor the
// location of tonight's boat is passed into the renderer.
const horizons=new Map(),shoals=new Map(),coppermine='#95482e',patina='#176664';
const leftSpan=w=>Math.round(w*(w>500?.739:.703));
function coast(w,h){
 const canvas=surface(w,h);useCanvas(canvas);randomState=3717;
 const mid=Math.floor(leftSpan(w)/2),edge=h-80;
 stripe(0,edge+1,['#171f46','#244974','#217b8b','#60b6ae','#ffcca0'],w);
 for(let j=0;j<4;j++){
   for(let x=0;x<w;x++){
     const y=22+j*4+Math.sin(x/60+j*.6)*11+Math.cos(x/29)*6;
     const opacity=Math.round(28+20*Math.cos(x/44+j)).toString(16).padStart(2,'0');
     rect(x,y-18-rnd()*16,1,28+rnd()*5,(j<2?'#6efacf':'#a4fff7')+opacity);
   }
 }
 for(let i=0;i<w*.38;i++){
   const x=rnd()*w,y=rnd()*edge*.7;dot(x,y,ivory);
   if(i%19===0){halo(x,y,8,'#ffdb9077');line(x-2,y,x+2,y,cream);line(x,y-3,x,y+3,ivory)}
 }
 const my=edge-43;
 halo(mid,my,54,'#ffeb9996');oval(mid,my,20,20,'#ffc35b');oval(mid,my,19,19,'#fff8d0');
 for(const [x,y,r] of [[-6,9,3],[9,-6,4],[2,-11,2],[-9,4,2]])oval(mid+x,my+y,r,r,'#ffe9b7');
 for(let j=0;j<3;j++)for(const right of [false,true])placeAt(mid,edge,()=>{
   for(let x=16+17*j;x<w;x+=22){
     const y=-(8+Math.min(x/4,38)*(.35+rnd()*.65))+j*5;
     poly([[x-26,0],[x,y],[x+50,0]],['#478699','#2e5676','#223955'][j]);
     poly([[x-26,0],[x,y],[x+7,y+6],[x+1,y+5],[x+2,y+13]],['#98cac6','#6b97aa','#41708a'][j]);
   }
 },right);
 stripe(edge,h,['#3d9c9f','#266688','#254370','#192c46','#101b38'],w);
 for(let i=0;i<w*4;i++){
   const x=w*rnd(),z=80*rnd();
   rect(x,edge+z,rnd()*10+1,1,Math.abs(x-mid)<z*.5+rnd()*10?pick(['#ffbd6e','#ffe2a4','#ffeab764']):pick(['#82f6d86b','#cbdcd253','#13203d67']));
 }
 for(const right of [false,true])placeAt(mid,edge,()=>{
   for(let x=47;x<w;x+=10){
     const dy=rnd()*6;
     rect(x,dy-6,11,10,'#18253e');rect(x,dy-7,8,8,'#864555');
     poly([[x-1,dy-7],[x+4,dy-13],[x+10,dy-7]],'#332b44');
     rect(x+2,dy-5,2,3,ivory);rect(x+6,dy-5,1,4,honey);
     if(rnd()>.55)pine(x+3,dy+3,.7+rnd()*.5);
     rect(x,6,10,2,ink);rect(x+2,10,2,rnd()*6,brass);
   }
 },right);
 return canvas;
}
function reeds(w,h,n){
 const c=surface(w,h);useCanvas(c);randomState=3701+n;
 const d=leftSpan(w)/n;
 for(let i=0;i<n;i++){
   const x=d*(i+.5),size=Math.min(44,d*.34);
   if(size>13)shore(x,h-11,size,9);
   else{oval(x,h-6,Math.round(size+2),6,ink);oval(x,h-9,Math.round(size),4,'#44847d')}
   if(size>24){pine(x-18,h-15,.98);pine(x+17,h-16,.8)}
   if(size>34)cottage(x+24,h-15);
 }
 return c;
}
// Brass listening horn and a sprung signal meter.
function horn(x,y,t,side){
 placeAt(x,y,()=>{
   line(-2,-8,21,44,ink,8);line(0,-8,23,44,brass,4);
   poly([[-28,-44],[14,-5],[21,1],[15,17],[-29,16]],ink);
   poly([[-26,-39],[13,-2],[18,2],[14,13],[-25,13]],coppermine);
   poly([[-27,-34],[13,-2],[12,7],[-26,-6]],'#f29b41');
   poly([[-25,-31],[10,-2],[11,0],[-25,-18]],'#ffde77');
   for(const [r,c] of [[0,ink],[2,honey],[4,'#bc6935'],[6,'#562c35'],[8,'#261f38']])oval(-28,-13,14-r,32-r,c);
   oval(-25,-12,3,13,patina);oval(-25,-12,2,10,beam[side]);
   for(let i=0;i<3;i++){
     const u=-47-Math.floor((i*6+t*8)%18);
     line(u+3,-21-i*2,u,-13,beam[side],2);line(u,-13,u+3,-5+i*2,beam[side],2);
   }
   rect(9,-4,6,19,ink);rect(10,-3,3,17,honey);
 });
}
function dial(x,y,t,side){
 oval(x,y,22,22,ink);oval(x,y,20,20,coppermine);oval(x,y,18,18,brass);oval(x,y,16,16,cream);
 for(let j=0;j<11;j++){
   const a=Math.PI*(1+j/10);line(x+12*Math.cos(a),y+12*Math.sin(a),x+15*Math.cos(a),y+15*Math.sin(a),ink);
 }
 const a=(side?-.78:-2.36)+.09*Math.sin(7*t);
 line(x,y,x+14*Math.cos(a),y+14*Math.sin(a),rust,2);oval(x,y,3,3,ink);
 rect(x-8,y+7,16,3,patina);
}
// The orange tabby wears a waxed coat and padded receivers.
function keeper(x,y,t){
 placeAt(x,y,()=>{
   const fur='#f49a48',stripe='#b34a31';
   oval(0,48,42,43,ink);oval(0,47,39,39,brass);
   poly([[-24,21],[22,21],[8,74],[-14,74]],'#a44732');
   for(let i=0;i<2;i++){oval(0,53+11*i,3,3,ink);dot(-1,52+11*i,honey,2)}
   oval(0,0,41,39,ink);oval(0,-1,38,35,patina);
   for(const right of [false,true])placeAt(0,0,()=>{
     poly([[11,-21],[32,-43],[38,-2]],ink);
     poly([[14,-20],[30,-37],[35,-4]],fur);poly([[18,-18],[29,-31],[32,-9]],'#f06c56');
   },right);
   oval(0,1,37,31,ink);oval(0,1,35,29,fur);
   for(let i=-1;i<2;i++)poly([[i*9-3,-26+Math.abs(i)*2],[i*9+3,-26+Math.abs(i)*2],[i*7,-12-Math.abs(i)*4]],stripe);
   oval(-3,14,24,15,cream);
   for(const right of [false,true])placeAt(-2,0,()=>{
     poly([[35,2],[22,4],[34,8]],stripe);poly([[32,12],[21,12],[29,17]],stripe);
     rect(15,11,7,3,'#ff7b5f');
     if(t%4.7>4.49)rect(8,2,10,2,ink);
     else{oval(13,2,5,7,ink);rect(10,-3,4,4,ivory);dot(14,5,'#a4ebcf',2)}
     line(2,16,6,18,ink);line(6,18,10,15,ink);
     for(let i=0;i<3;i++)line(20,14+i*3,41,11+i*6,cream);
   },right);
   poly([[-7,10],[2,10],[-2,15]],ink);line(-2,14,-2,16,ink);
   line(-4,16,0,16,ink);
   for(const right of [false,true])placeAt(0,0,()=>{
     oval(37,1,10,18,ink);oval(38,0,8,15,patina);oval(40,0,6,12,brass);oval(41,0,4,10,coppermine);
     poly([[5,37],[30,24],[34,34],[10,47]],ink);poly([[9,37],[28,27],[30,34],[12,43]],honey);
     oval(29,62,12,21,ink);oval(29,62,10,19,brass);
     oval(23,71,12,9,ink);oval(23,70,10,7,cream);
     for(let i=0;i<2;i++)rect(20+5*i,70,1,6,'#bf7758');
   },right);
 });
}
const booth=surface(190,142);
function cabin(x,w,h,t,side){
 const d=w-x;
 rect(x,0,d,h,ink);rect(x+3,0,d-6,h,'#6d3737');
 for(let i=0;i<9;i++){
   const z=x+7+i*d/9;
   rect(z,0,2,h,'#442943');rect(z+2,0,1,h,'#bc7042');
 }
 rect(x+8,6,d-16,h-24,ink);rect(x+11,9,d-22,h-30,'#284557');
 for(let j=0;j<8;j++)rect(x+12,14+j*14,d-24,3,'#1c3045');
 for(const z of [x+3,w-6]){
   rect(z,0,3,h,honey);for(const y of [10,h-20]){rect(z-2,y,7,7,ink);rect(z-1,y+1,5,4,brass)}
 }
 const scale=Math.min(1.12,d/157,(h-20)/125);
 const dest=ctx;
 useCanvas(booth);
 placeAt(99,121,()=>{
   horn(-37,-58,t,side);
   keeper(22,-78+Math.round(Math.sin(t*2)),t);
   dial(-42,-8,t,side);
 });
 ctx=dest;
 ctx.drawImage(booth,Math.round(x+d*.48-99*scale),Math.round(h-21-121*scale),
   Math.round(190*scale),Math.round(142*scale));
 rect(x-3,h-18,d+3,18,ink);rect(x-2,h-16,d+2,3,honey);rect(x-1,h-12,d+1,9,coppermine);
 for(let i=0;i<29;i++){
   const v=Math.round(1+Math.abs(Math.sin(i*2.6+t*4))*Math.abs(Math.sin(i*.44+t))*5);
   rect(x+(i+1)*d/31,h-8-v/2,Math.max(1,d/46),v,beam[side]);
 }
}
function paint(canvas,q,a,t){
 const w=canvas.width,h=canvas.height,span=leftSpan(w),key=w+'-'+q.n,d=span/q.n,mid=span/2;
 if(!horizons.has(w))horizons.set(w,coast(w,h));
 if(!shoals.has(key))shoals.set(key,reeds(w,h,q.n));
 useCanvas(canvas);ctx.drawImage(horizons.get(w),0,0);
 for(let i=0;i<6;i++){
   const x=mid-64+i*8+Math.sin(t*.47)*11,y=h-136+Math.sin(i)*7;
   for(const j of [-1,1])line(x,y,x+j*3,y+Math.cos(t*4+i)*2,ink);
 }
 for(let i=0;i<15;i++)rect(mid+i*Math.sin(t*1.2+i*4),h-78+i*4,6+Math.cos(t*2+i)*4,1,ivory);
 for(let i=0;i<12;i++){
   const x=((i*83+12*t)%(span+115))-58,y=h-90+Math.sin(i*5)*19;
   oval(x,y,68,3,'#e1faff23');oval(x+8,y-5,38,3,'#ffffff1b');
 }
 ctx.drawImage(shoals.get(key),0,0);
 a.v.forEach((v,i)=>{
   const x=Math.round((i+.5)*d),y=h-13,s=Math.min(1,d/31),dir=v?1:-1;
   placeAt(x,y,()=>{
     ctx.scale(s,s);const u=dir*Math.min(d*.69/s,65);
     poly([[0,-50],[u,-66],[u,-46],[0,-43]],mist[v]);
     fullTower(0,0,v,t);
     poly([[dir*9,-52],[dir*16,-47],[dir*9,-42]],beam[v]);
     halo(0,-47,14+Math.sin(t*3+i)*3,v?'#44ffe5b9':'#ffbf57bd');
   });
 });
 cabin(span,w,h,t,a.ear);
}
