// Twin locks at sunrise. Buildings are cached, water, lights and vessels are live.
const H=226,ink='#171f38',cream='#fff1c2',gold='#ffc252',jade='#32dbc4',fire='#ff8544';
const paintCache=new Map();
function layer(name,w,h,draw){
 if(!paintCache.has(name)){
   const canvas=surface(w,h);useCanvas(canvas);draw();paintCache.set(name,canvas);
 }
 return paintCache.get(name);
}
function planks(x,y,w,h,c,light,shadow){
 rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,c);
 rect(x+1,y+1,w-2,2,light);rect(x+2,y+h-4,w-4,3,shadow);
}
function skyline(w){
 randomState=211;
 stripe(0,99,['#486898','#ad85a7','#f8a286','#ffd595','#fff7c9'],w);
 const x=w*.36;
 halo(x,38,57,'#ffca5090');oval(x,38,20,20,'#ffdfa0');oval(x,38,18,18,'#ffefab');
 for(let i=0;i<79;i++)rect(rnd()*w,9+rnd()*58,8+rnd()*39,1,pick(['#ffcea280','#ffffc366','#f2867870']));
 for(const [rx,y] of [[.065,32],[.27,43],[.66,17],[.87,44],[.98,27]]){
   for(let j=0;j<11;j++){
     const u=rx*w+Math.round(rnd()*96)-48,r=Math.floor(rnd()*7+1);
     oval(u,y-r,Math.round(r*2.5),r,'#f4a38c');rect(u-3*r,y-1,r*5,2,'#ffe2ad');
   }
 }
 for(const [y,c] of [[76,'#ab758a'],[82,'#755d82'],[92,'#4f527b']]){
   for(let u=0;u<=w+18;u+=17){
     const h=Math.round(7+rnd()*22);
     poly([[u-44,y],[u-9,y-h*.6],[u,y-h],[u+24,y-9],[u+51,y]],c);
     poly([[u-13,y-h*.55],[u,y-h],[u-1,y-h*.72]],'#f9c49970');
   }
 }
 for(let i=0;i<w/8;i++){
   const u=rnd()*w,y=rnd()*12+68;
   rect(u,y,8+rnd()*13,24,'#704d64');rect(u,y,10,2,'#e99962');
   rect(u+3,y+3,2,5,gold);
 }
}
function sea(w){
 randomState=731;
 stripe(85,H,['#ffdca1','#578b9b','#277988','#155879','#123452'],w);
 for(let j=0;j<3100;j++){
   const y=88+rnd()*(H-88);
   rect(rnd()*w,y,1+rnd()*12,1,pick(['#82dec629','#111d4e30','#86cef532','#509aa352']));
 }
 for(const side of [0,1]){
   const x=w*(.25+.5*side);
   for(let i=0;i<370;i++){
     const y=rnd()*123;
     rect(x+(rnd()-.51)*(65+y*.65),90+y,3+rnd()*15,1,
       pick(side?['#ffb65a72','#f8874759','#ffd38492']:['#76ffed79','#20d3d670','#aaffd080']));
   }
 }
}
function masonry(x,y,w,h){
 rect(x,y,w,h,'#553b4b');
 for(let dy=0;dy<h-3;dy+=7){
   for(let dx=0;dx<w;){
     const width=Math.min(w-dx,Math.floor(9+rnd()*15));
     rect(x+dx,y+dy,width-1,6,pick(['#9e6057','#875051','#a6685d','#73485a']));
     rect(x+dx,y+dy,width-1,1,'#cd8363');
     dx+=width;
   }
 }
 rect(x,y+h-2,w,2,'#2d283e');
}
function tunnel(x,r,side){
 placeAt(x,95,()=>{
   for(const [shrink,col] of [[0,ink],[2,'#d69061'],[6,'#ffcd7f'],[9,'#955547'],[12,'#34304a'],[17,'#222940']]){
     const a=Math.floor(r-shrink),b=Math.floor(43-shrink*.9);
     oval(0,0,a,b,col);rect(-a,0,2*a+1,13,col);
   }
   for(let i=0;i<=16;i++){
     const angle=i*Math.PI/16;
     line(Math.cos(angle)*(r-2),-Math.sin(angle)*40,Math.cos(angle)*(r-10),-Math.sin(angle)*34,'#684555',2);
   }
   for(const s of [-1,1]){
     const a=s*(r-9);
     rect(a-6,-2,13,17,ink);rect(a-4,0,9,10,'#b35840');
     rect(a-3,1,7,3,cream);rect(a-3,7,7,3,cream);
     oval(a,13,10,3,ink);
   }
   rect(-r+16,6,2*r-31,9,'#32627a');
   for(let i=0;i<24;i++)
     rect((rnd()-.53)*(2*r-42),5+rnd()*9,3+rnd()*9,1,pick(['#75d9c2','#4c8491','#1c405b','#f5d898']));
   const c=side?fire:jade;
   planks(-24,-49,48,14,side?'#b24031':'#137171',c,ink);
   for(let j=-1;j<=1;j++){
     const u=j*12;
     line(u-4,-45,u,-40,c,2);line(u,-40,u+4,-45,c,2);
   }
   for(let j=-1;j<=1;j+=2){
     const a=j*(r-23);
     rect(a-4,-10,9,16,ink);rect(a-2,-8,5,9,c);rect(a-2,-7,3,3,cream);
     halo(a,-4,14,c+'aa');
   }
 },false);
}
function roof(x,y,w,side){
 const c=side?'#b93d2e':'#176979',lit=side?'#fa7743':'#339f9e';
 poly([[x-w/2-5,y],[x-w/2+8,y-13],[x+w/2-8,y-13],[x+w/2+5,y]],ink);
 poly([[x-w/2-2,y-2],[x-w/2+8,y-12],[x+w/2-8,y-12],[x+w/2+2,y-2]],c);
 rect(x-w/2+7,y-12,w-14,3,lit);
 for(let j=0;j<3;j++)rect(x-w/2+8-j*3,y-11+j*3,w-16+6*j,1,lit);
 rect(x-w/2+7,y-12,w-14,1,'#ffbf61');
 rect(x-w/2-4,y,w+8,2,'#5e3042');
}
function signalHouse(x,y,side){
 placeAt(x,y,()=>{
   planks(-18,-23,36,32,'#da8b56','#ffdfa0','#813f3f');
   rect(-18,-18,36,12,ink);
   for(let j=-2;j<=2;j++){
     rect(-2+j*6,-17,4,9,j===2?'#538893':'#fca647');
     rect(-2+j*6,-17,4,3,shine);
   }
   rect(-6,-6,12,16,ink);rect(-4,-4,8,14,'#6f3942');
   rect(-2,-33,4,13,ink);roof(0,-20,40,side);
   rect(-23,7,46,4,ink);rect(-19,6,38,2,gold);
 });
}
function tower(w){
 placeAt(w/2,133,()=>{
   oval(0,4,45,7,'#183249');oval(0,1,44,6,ink);oval(0,-2,43,5,'#956057');
   rect(-39,-15,78,14,ink);masonry(-36,-14,72,12);
   planks(-30,-62,60,49,'#c98352','#fcc16e','#713947');
   rect(-25,-60,11,44,'#995046');rect(19,-53,8,35,'#915449');
   for(let j=-1;j<=1;j++){
     rect(j*17-4,-37,9,19,ink);rect(j*17-2,-35,5,14,'#ffad46');rect(j*17-2,-35,5,6,cream);
   }
   rect(-34,-48,68,6,ink);rect(-33,-46,66,2,gold);
   rect(-23,-90,46,43,ink);rect(-20,-89,40,39,'#d48b57');
   rect(-16,-86,32,12,'#6a4952');
   roof(0,-86,50,1);
   rect(-7,-106,14,10,ink);rect(-4,-105,8,7,gold);rect(-2,-116,3,11,ink);
   poly([[0,-117],[21,-114],[16,-110],[22,-107],[0,-109]],'#cc3726');rect(0,-116,12,2,shine);
   for(const [r,c] of [[21,ink],[19,'#c17e50'],[17,gold],[15,'#fff0bd']])oval(0,-67,r,r,c);
   for(let i=0;i<12;i++){
     const a=i*TAU/12;
     dot(13*Math.cos(a)-1,13*Math.sin(a)-68,ink,2);
   }
   line(0,-67,-7,-73,ink,2);line(0,-67,7,-75,ink,2);oval(0,-67,2,2,'#bb4130');
   rect(-38,-17,76,3,ink);
   for(let i=-3;i<=3;i++)rect(11*i,-21,2,5,ink);
   rect(-35,-22,71,2,gold);
   for(let j=-1;j<=1;j+=2){
     rect(j*34-2,-45,5,20,ink);rect(j*34-4,-48,9,11,ink);
     const c=j<0?jade:fire;rect(j*34-2,-46,5,7,c);halo(j*34,-43,12,c+'77');
   }
 });
}
function buildings(w){
 randomState=112;
 const r=w>500?101:65;
 rect(0,49,w,5,ink);
 for(let x=3;x<w;x+=11)rect(x,42,2,8,'#5c3852');
 rect(0,41,w,2,'#723942');rect(0,40,w,1,'#ffdf86');
 masonry(0,53,w,53);
 for(let i=0;i<2;i++)tunnel(w*(.25+.5*i),r,i);
 for(let i=0;i<2;i++){
   const x=i?w-23:23;
   signalHouse(x,52,i);
   rect(x-15,74,30,21,ink);rect(x-12,76,24,16,'#694255');
   for(let j=0;j<3;j++)rect(x-10+j*8,78,4,11,gold);
 }
 tower(w);
 for(const flip of [0,1])placeAt(flip?w:0,0,()=>{
   const a=w>500?53:21;
   poly([[0,100],[a,100],[a,122],[a-17,197],[0,212]],ink);
   poly([[0,100],[a-4,100],[a-4,120],[a-21,191],[0,206]],'#995041');
   for(let i=0;i<10;i++)rect(0,105+i*9,Math.max(4,a-3-i*2),4,pick(['#c7784a','#e79258','#853d43']));
   for(let i=0;i<4;i++){
     rect(a-11-i*4,109+21*i,9,9,ink);rect(a-10-i*4,110+21*i,7,4,'#ffca6e');
   }
   for(let j=0;j<23;j++){
     const x=Math.round(rnd()*(a-8)),y=188+Math.round(rnd()*39);
     oval(x,y,9,7,'#193947');oval(x-2,y-2,7,5,pick(['#408068','#216451','#345979']));
     dot(x-4,y-4,'#8eb758',3);
   }
 },flip);
}
const hulls=['#d44432','#2583a9','#349469','#e07f23','#ad4165','#367da2','#f06432','#498f71','#b34c63','#eb8832','#2d9297','#be4431'];
function tug(i){
 const c=hulls[i];
 placeAt(27,31,()=>{
   oval(0,-1,24,3,'#18354b');rect(-22,1,41,1,'#8bcac8');
   rect(-14,-26,6,14,ink);rect(-13,-24,4,7,c);rect(-13,-23,4,2,cream);
   rect(0,-28,2,13,ink);rect(2,-27,10,5,c);rect(2,-27,8,1,shine);
   rect(-9,-20,22,12,ink);rect(-7,-19,18,10,cream);
   for(let n=0;n<3;n++)rect(-6+6*n,-17,4,5,'#214861');
   rect(-11,-22,26,3,ink);rect(-10,-21,24,2,c);
   poly([[-25,-13],[-7,-10],[14,-10],[24,-12],[17,-1],[-16,-1]],ink);
   poly([[-22,-11],[-7,-8],[15,-8],[21,-10],[16,-4],[-15,-4]],c);
   line(-19,-10,-6,-8,cream);rect(-6,-8,24,1,cream);
   for(let n=-1;n<=1;n++){dot(n*9,-7,ink,4);dot(n*9+1,-7,gold,2)}
 });
}
function positions(plan,w){
 const scale=w>500?1:.76;
 return plan.map((v,i)=>{
   const list=ships.filter(j=>plan[j]===v),rank=list.indexOf(i);
   const row=Math.floor(rank/4),col=rank%4,remain=Math.min(4,list.length-4*row);
   return {x:w*(.25+.5*v)+(col-(remain-1)/2)*(w>500?61:42),y:135+row*38,scale};
 });
}
function lights(w,t){
 for(let j=0;j<2;j++){
   const col=j?fire:jade;
   const x=w*(.25+.5*j),r=w>500?78:42;
   for(const s of [-1,1])halo(x+s*r,92,16+5*Math.sin(2*t),col+'82');
   for(let i=0;i<6;i++){
     const u=x+(i-2)*9+Math.round(Math.cos(i+t)*5),v=23+Math.round(Math.sin(i)*4);
     const y=v+Math.floor(Math.sin(t*3+i)*2);
     line(u-2,y,u,v,ink);line(u,v,u+2,y,ink);
   }
 }
}
function paint(canvas,plan,previous,t,p=1,lit=[]){
 const w=canvas.width;
 const bg=layer('scene'+w,w,H,()=>{skyline(w);sea(w);buildings(w)});
 const boats=ships.map(i=>layer('tug'+i,54,34,()=>tug(i)));
 useCanvas(canvas);ctx.drawImage(bg,0,0);lights(w,t);
 randomState=911;
 for(let j=0;j<145;j++){
   const x=29+rnd()*(w-58),y=111+rnd()*113;
   if(y<143&&Math.abs(x-w/2)<45||y<196&&w>500&&(x<53||x>w-53))continue;
   rect(x+5*Math.sin(t+j),y,1+5*(1+Math.sin(t*1.5+j)),1,j%5?'#b5f8ed77':'#fff59daa');
 }
 const src=positions(previous,w),dest=positions(plan,w);
 const boatsAt=ships.map(i=>{
   const a=src[i],b=dest[i],cross=previous[i]!==plan[i];
   const f=Math.min(1,Math.max(0,(p-i*.017)/.81)),s=f*f*(3-2*f);
   const x=a.x+(b.x-a.x)*s;
   let y=a.y+(b.y-a.y)*s;
   if(cross)y+=Math.max(5,186-(a.y+b.y)/2)*Math.sin(s*Math.PI);
   return {i,x,y,s:b.scale,highlight:lit.includes(i)};
 }).sort((a,b)=>a.y-b.y);
 for(const {i,x,y,s,highlight} of boatsAt){
   placeAt(Math.round(x),Math.round(y+Math.sin(t*1.6+i)),()=>{
     ctx.scale(s,s);
     if(highlight){
       halo(0,-7,31,'#ffce4988');oval(0,0,27,5,'#ffc957');oval(0,0,24,3,'#2b4f5d');
     }
     ctx.drawImage(boats[i],-27,-31);
     for(let j=0;j<3;j++)rect(-16+13*j+2*Math.sin(i+j+t),2+j%2,6,1,'#bbeade');
     if(highlight)gem(18,-21,gold);
   },plan[i]===1);
 }
}
