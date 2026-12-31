// Original pixel islands. The coastline and weather depend only on screen size.
const ink='#15243a',gold='#ffbd57',snow='#fffee3',cyan='#8dffe9';
const cache=new Map();
function layer(name,w,h,fn){
 if(!cache.has(name)){
   const a=surface(w,h);useCanvas(a);fn();cache.set(name,a);
 }
 return cache.get(name);
}
function coast(small){
 const w=small?360:720,h=small?324:218;
 const positions=islands.map(i=>small?[60+120*(i%3),49+104*Math.floor(i/3)]:
   i<5?[76+142*i,57]:[147+(i-5)*142,160]);
 return {w,h,positions};
}
function ocean(w,h,positions){
 randomState=7191;
 stripe(0,h,['#205c80','#2186a1','#167f99','#175c86','#12416b'],w);
 // Dappled currents, shallow sandbanks and chart grid.
 for(let i=0;i<280;i++){
   const x=Math.floor(rnd()*w),y=Math.floor(rnd()*h);
   oval(x,y,Math.floor(9+rnd()*76),Math.floor(2+rnd()*12),pick(['#164e7b20','#37b7b81e','#287e9933']));
 }
 for(let x=0;x<w;x+=24)rect(x,0,1,h,'#a4ffe61a');
 for(let y=0;y<h;y+=24)rect(0,y,w,1,'#a4ffe61a');
 for(const [x,y] of positions){
   for(const [rx,ry,c] of [[62,28,'#3cb9bd4a'],[55,23,'#3dd3bbad'],[47,19,'#56e1c4'],[40,16,'#a4ffe6']]){
     oval(x,y,rx,ry,c);
     for(let i=0;i<12;i++){
       const a=rnd()*TAU;
       oval(x+Math.round(Math.cos(a)*rx*.9),y+Math.round(Math.sin(a)*ry*.86),7,3,c);
     }
   }
 }
 for(let i=0;i<1750;i++){
   const x=rnd()*w,y=rnd()*h;
   rect(x,y,2+rnd()*9,1,pick(['#a8fffb4a','#70eed95c','#153a672f','#0b375b2e']));
 }
}
function pine(x,y,h){
 rect(x-1,y-h*.6,2,h*.6,'#502d37');
 for(let j=0;j<3;j++){
   const r=3+j*2,yy=y-h+j*h*.2;
   poly([[x-r,yy+h*.45],[x,yy],[x+r,yy+h*.45]],'#143949');
   poly([[x-r+1,yy+h*.4],[x,yy+1],[x+1,yy+h*.4]],j===0?'#79c751':'#399752');
   rect(x-2,yy+3,2,2,'#b3dc59');
 }
}
function palm(x,y,flip){
 placeAt(x,y,()=>{
   line(0,0,2,-11,ink,3);line(2,-11,-1,-19,ink,3);
   line(0,0,2,-11,'#dc8f47');line(2,-11,-1,-19,'#f2ae4e');
   for(const [dx,dy] of [[-13,1],[-8,7],[10,5],[12,-2],[5,-6],[-7,-6]]){
     const k=dx<0?-1:1;
     poly([[0,-19],[dx*.5,-25+dy*.5],[dx,-19+dy],[dx-k*6,-20+dy*.6],[1,-17]],'#135449');
     line(0,-20,dx*.6,-23+dy*.65,'#65b945',2);
     dot(dx*.55,-24+dy*.65,'#c7dc58',2);
   }
   dot(-1,-18,gold,2);
 },flip);
}
function house(x,y,w,h,color){
 placeAt(x,y,()=>{
   rect(-1,-h-1,w+2,h+1,ink);
   rect(0,-h,w-2,h-1,'#c87742');rect(0,-h,w*.66,h-1,'#ffe69b');
   rect(3,-h+3,4,5,ink);dot(4,-h+4,cyan,2);
   rect(w-7,-8,4,8,'#623542');rect(w-6,-7,2,2,gold);
   rect(w-6,-h-10,3,6,ink);rect(w-7,-h-11,5,2,'#e49858');
   poly([[-4,-h+1],[3,-h-8],[w-4,-h-8],[w+3,-h+1]],ink);
   poly([[-2,-h],[4,-h-7],[w-5,-h-7],[w,-h]],color);
   rect(4,-h-7,w-8,2,'#ffbc5d');rect(0,-h-2,w-13,1,'#ff9361');
   if(w>17)rect(9,-h+3,3,4,'#317497');
 });
}
function antenna(x,y,h,color){
 placeAt(x,y,()=>{
   rect(-10,-2,21,3,ink);
   for(const sign of [-1,1]){
     line(sign*8,-1,0,-h+6,ink,2);
     for(let j=0;j<4;j++){
       const f=j/4,u=(j+1)/4,dy=h-7;
       line(sign*8*(1-f),-1-f*dy,-sign*8*(1-u),-1-u*dy,ink);
       line(sign*8*(1-f),-1-f*dy,sign*8*(1-u),-1-u*dy,j%2?color:snow);
     }
   }
   rect(-6,-h+12,13,2,ink);rect(-4,-h+11,9,1,snow);
   rect(-1,-h,3,9,ink);rect(-1,-h+1,1,6,snow);
   dot(-2,-h-2,ink,5);dot(-1,-h-1,'#fd6442',3);
 });
}
function island(i,x,y){
 randomState=378+143*i;
 placeAt(x,y,()=>{
   const tone=['#d54e37','#e46e32','#13818a','#d4503d','#365b9e'][i%5];
   for(let j=0;j<14;j++)rect(rnd()*84-42,rnd()*10+5,4+rnd()*9,1,snow);
   oval(1,1,36,13,'#14455b');oval(-1,1,34,11,'#f5bc5e');oval(-1,-1,33,11,'#ffe198');
   for(let j=0;j<10;j++){
     const dx=rnd()*63-31;
     oval(dx,5-Math.abs(dx)*.14,5,4,'#673f40');oval(dx,3-Math.abs(dx)*.14,5,4,'#a6663b');
   }
   oval(0,-5,34,12,ink);oval(0,-6,33,12,'#33764b');oval(-1,-7,31,10,'#8dc04e');oval(-5,-9,25,6,'#ccdb59');
   for(let j=0;j<20;j++)dot(rnd()*57-29,rnd()*9-9,pick(['#427441','#fff09e','#4f9435']),2);
   if(i%2)for(let j=0;j<4;j++)pine(20+j*4,-9+j*3,16+Math.round(rnd()*13));
   else palm(24,-4,false);
   if(i%3)pine(-25,-3,21);else palm(-27,-4,true);
   const tx=i%2?-10:9;
   antenna(tx,-8,33+(i%3)*3,'#f45032');
   house(i%2?0:-20,-2,19+i%4,10+(i%2)*3,tone);
   if(i===2||i===7||i===5)house(i%2?-22:12,0,15,9,'#d54e37');
   for(const u of [-12,-6,0,6]){
     rect(u+9,6,6,3,ink);rect(u+9,6,5,2,'#c8753d');
   }
   for(const u of [-3,14]){rect(u,3,2,8,ink);dot(u,3,'#e7c388',2)}
   for(let j=0;j<4;j++){
     const dx=j%2?34+j*2:-34-j*2;
     oval(dx,6-j*3,3,2,'#455466');rect(dx-2,5-j*3,4,1,'#dfbb86');
   }
 });
}
function shoal(x,y,flip){
 placeAt(x,y,()=>{
   oval(0,1,49,16,'#55c3ae');oval(0,1,45,14,'#ffe5a4');oval(0,0,41,11,'#456847');
   for(let i=0;i<11;i++)pine(i*4-8,3,13+(i%4)*5);
   palm(13,7,false);palm(2,10,true);
 },flip);
}
function rose(x,y){
 placeAt(x,y,()=>{
   oval(0,0,23,23,'#092f54cb');oval(0,0,21,21,'#e7bc6b');oval(0,0,19,19,'#163255');
   for(let i=0;i<8;i++)placeAt(0,0,()=>{
     ctx.rotate(i*Math.PI/4);
     const n=i%2?14:24;
     poly([[0,-n],[4,-2],[-4,-2]],i?'#ffdc8c':'#ff754b');
     poly([[0,-n],[4,-2],[0,0]],i?'#7baaa1':'#da4c40');
   });
   oval(0,0,5,5,ink);dot(-2,-2,gold,5);
 });
}
function boat(x,y,flip){
 placeAt(x,y,()=>{
   rect(-13,2,32,1,'#c4ffef');rect(-7,3,17,1,'#66dfeb');
   poly([[-12,-4],[12,-4],[7,2],[-6,2]],ink);rect(-7,-3,15,2,'#df553e');
   rect(-1,-17,2,14,ink);rect(0,-17,6,2,'#ffbb44');
   poly([[-9,-5],[-2,-15],[-2,-5]],snow);poly([[1,-14],[7,-6],[1,-6]],shine);
 },flip);
}
// A spanning tree illustrates membership only. No direction of forwarding is assumed.
const wireColors=['#ffda60','#a6ffef','#ffaccd'];
function connect(group,positions,color,t){
 const pending=members(group),tree=[pending.shift()];
 while(pending.length){
   let shortest=Infinity,u,v;
   for(const a of tree)for(const b of pending){
     const [x,y]=positions[a],[xx,yy]=positions[b],d=(xx-x)**2+(yy-y)**2;
     if(d<shortest){shortest=d;u=a;v=b}
   }
   const [x,y]=positions[u],[xx,yy]=positions[v];
   const point=p=>{
     const lift=y===yy?18:0;
     const bend=x===xx?(x>180?-51:51):0;
     return [Math.round(x+(xx-x)*p+bend*Math.sin(Math.PI*p)),Math.round(y-18+(yy-y)*p-lift*Math.sin(Math.PI*p))];
   };
   for(const [w,c] of [[5,ink],[3,color]]){
     for(let i=0;i<20;i++){
       const [a,b]=point(i/20),[q,r]=point((i+1)/20),off=(w-1)/2;
       line(a-off,b-off,q-off,r-off,c,w);
     }
   }
   const [a,b]=point(.5+.43*Math.sin(t*2+u));
   oval(a,b,3,3,snow);halo(a,b,12,color+'c9');
   tree.push(v);pending.splice(pending.indexOf(v),1);
 }
}
const clusters=groups=>groups.filter(g=>sizes[g]>1).sort((a,b)=>(a&-a)-(b&-b));
function paint(canvas,groups,t){
 const small=canvas.width===360,{w,h,positions}=coast(small);
 const sea=layer('water'+w,w,h,()=>ocean(w,h,positions));
 const land=layer('land'+w,w,h,()=>{
   positions.forEach(([x,y],i)=>island(i,x,y));
   if(!small){shoal(0,h-15,false);shoal(w,14,true);rose(w-47,h-43)}
 });
 useCanvas(canvas);ctx.drawImage(sea,0,0);
 randomState=902;
 for(let i=0;i<170;i++){
   const x=rnd()*w,y=rnd()*h;
   rect(x+3*Math.cos(t+i),y,2+Math.sin(2*t+i)*2,1,'#affff4a0');
 }
 if(!small){
   boat(62+12*Math.sin(t*.43),146+Math.round(Math.sin(2*t)),false);
   boat(631+12*Math.cos(t*.28),125+Math.round(Math.cos(t*2)),true);
 }
 clusters(groups).forEach((g,i)=>connect(g,positions,wireColors[i],t));
 ctx.drawImage(land,0,0);
 positions.forEach(([x,y],i)=>{
   const on=!!packet(groups,i),u=x+(i%2?-10:9),v=y-41-(i%3)*3;
   const col=on?gold:'#ff5e39';
   halo(u,v,8+3*Math.sin(3*t+i),col+'cf');dot(u-1,v-1,on?snow:gold,3);
   if(on){
     const r=4+Math.round((t*8+i)%8);
     for(const s of [-1,1])for(let j=-4;j<=4;j++)dot(u+s*(r-Math.round(j*j/10)),v+j,'#ffe597');
   }
 });
}
