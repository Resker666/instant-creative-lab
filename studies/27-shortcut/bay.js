// The islands, beacon, sails and wake are painted on a low-resolution sea chart.
const seaInk='#15213b',ivory='#fff0c5',honey='#ffc851',aqua='#53ead1',coral='#ff8960';
const fabric=['#54e6de','#ffa06e','#ffda53'];
const charts=new Map();
function shore(x,y,w,h){
 // Uneven terraces with a light surf line and a shaded retaining wall.
 const rim=Array.from({length:36},(_,i)=>.91+.17*rnd());
 function tier(scale,dy,c){
   poly(rim.map((r,i)=>[x+Math.cos(i*TAU/36)*w*r*scale,y+dy+Math.sin(i*TAU/36)*h*r*scale]),c);
 }
 for(const [f,v,c] of [[1.42,6,'#196885'],[1.32,6,'#258e9a'],[1.23,6,'#49b8b1'],
   [1.13,6,'#b2ead3'],[1.08,6,seaInk],[1.06,4,'#514159'],[1.04,1,'#9a605b'],
   [1,-2,'#e19760'],[.96,-4,'#ffdf8e'],[.88,-6,'#aab54c'],[.80,-7,'#509756']])tier(f,v,c);
 for(let i=0;i<w;i++){
   const k=rnd()*TAU,r=.62*Math.sqrt(rnd());
   rect(x+r*w*Math.cos(k),y-7+r*h*Math.sin(k),1+rnd()*5,1,pick(['#80c563','#236457','#f5eb88']));
 }
 for(let i=0;i<18;i++){
   const k=rnd()*TAU;
   rect(x+1.23*w*Math.cos(k),y+6+1.25*h*Math.sin(k),2+rnd()*6,1,ivory);
 }
}
function pine(x,y,s=1){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   rect(-1,-11,3,12,'#552f3e');
   oval(0,-1,5,2,'#306454');
   for(let j=0;j<3;j++){
     const w=8-j*1.6,b=-4-j*6;
     poly([[-w,b],[0,b-14],[w,b]],seaInk);
     poly([[-w+2,b-1],[0,b-12],[w-2,b-1]],j===2?'#289276':'#21655b');
     poly([[-w+2,b-1],[0,b-12],[0,b-4]],j===2?'#a0dc67':'#57bd69');
   }
 });
}
function cottage(x,y,c=coral){
 placeAt(x,y,()=>{
   rect(-9,-13,20,14,seaInk);rect(-8,-11,18,10,'#d38d61');rect(-8,-11,10,10,ivory);
   rect(-6,-7,4,7,'#754454');rect(4,-8,4,5,seaInk);rect(5,-7,2,3,honey);
   rect(5,-21,3,9,seaInk);
   poly([[-13,-10],[-5,-21],[6,-21],[14,-9]],seaInk);
   poly([[-11,-11],[-5,-20],[5,-20],[11,-11]],c);
   line(-5,-19,4,-19,ivory);
   rect(-11,-12,22,2,'#b34131');
 });
}
function jetty(x,y,flip){
 placeAt(x,y,()=>{
   rect(-17,-6,38,15,seaInk);
   for(let i=-4;i<=4;i++){
     rect(i*4,-5,4,12,'#8d5442');rect(i*4,-5,3,11,'#d48b5c');
     rect(i*4,-5,3,3,'#ffce7f');
   }
   for(const dx of [-14,-3,8,18])for(const dy of [-7,6]){
     rect(dx-2,dy-2,5,7,seaInk);rect(dx-1,dy-1,3,4,'#905642');rect(dx-1,dy-2,3,2,ivory);
   }
 },flip);
}
function beacon(x,y){
 placeAt(x,y,()=>{
   oval(0,0,15,4,'#1e4a4b');
   poly([[-11,0],[-6,-35],[7,-35],[12,0]],seaInk);
   for(let i=0;i<33;i++){
     const w=9-Math.floor(i/8);
     rect(-w,-i-1,w*2+1,1,Math.floor(i/8)%2?'#e14a33':ivory);
     rect(w-4,-i-1,5,1,Math.floor(i/8)%2?'#942e3c':'#ae8992');
   }
   for(let i=0;i<3;i++)rect(-2,-i*12-6,3,5,seaInk);
   rect(-10,-37,21,4,seaInk);rect(-7,-47,15,11,seaInk);
   rect(-5,-45,11,8,honey);rect(-2,-45,5,8,'#fff9c3');
   poly([[-10,-46],[0,-56],[11,-46]],seaInk);poly([[-7,-47],[0,-54],[8,-47]],'#fc6640');
   dot(0,-57,honey,2);
 });
}
function mill(x,y){
 placeAt(x,y,()=>{
   poly([[-13,0],[-8,-25],[8,-25],[14,0]],seaInk);
   poly([[-11,-2],[-7,-24],[7,-24],[12,-2]],ivory);
   poly([[6,-24],[11,-2],[4,-2]],'#ce8261');
   rect(-3,-10,6,10,'#744451');
   poly([[-14,-23],[0,-38],[15,-23]],seaInk);poly([[-11,-25],[0,-36],[12,-25]],'#da5631');
 });
}
function rotor(x,y,t){
 for(let j=0;j<4;j++){
   const u=t*.42+j*TAU/4,c=Math.cos(u),s=Math.sin(u);
   const point=(r,m)=>[x+c*r-s*m,y+s*r+c*m];
   line(x,y,...point(22,0),seaInk,2);
   poly([point(6,0),point(23,0),point(23,7),point(6,4)],seaInk);
   poly([point(7,1),point(22,1),point(22,6),point(7,3)],ivory);
   line(...point(19,1),...point(19,5),'#ee7040',2);
 }
 oval(x,y,4,4,seaInk);oval(x,y,2,2,honey);
}
function chartPoints(w,h){
 return [[.115*w,.5*h],[w/2,.26*h],[w/2,.735*h],[w*.885,.5*h]].map(a=>a.map(Math.round));
}
function seaChart(w,h){
 const map=surface(w,h);useCanvas(map);randomState=451;
 stripe(0,h,['#113452','#185877','#207595','#195470','#102f51'],w);
 for(let i=0;i<42;i++){
   const x=rnd()*w,y=rnd()*h;
   halo(x,y,24+75*rnd(),pick(['#43f0be38','#092b5736','#308ba452']));
 }
 for(let i=0;i<3400;i++){
   const x=rnd()*w,y=rnd()*h,n=1+13*rnd();
   const col=pick(['#69ebe022','#051d3a30','#95fffa19','#0a355144']);
   rect(x,y,n,1,col);if(i%5===0)rect(x-4,y+1,n/2,1,col);
 }
 const [, [nx,ny],[sx,sy]]=chartPoints(w,h);
 for(const right of [false,true]){
   const d=right?-1:1,x=right?w:0;
   for(const bottom of [false,true]){
     const y=bottom?h:0;
     shore(x+d*13,y,56,25);
     for(let i=0;i<7;i++)pine(x+d*(i*8+3),y+10-i*2,.6+.6*rnd());
     if(bottom)pine(x+d*26,y-7,1.15);
   }
   const cx=x+d*(w*.038),cy=h/2;
   shore(cx,cy,w*.068,34);
   for(let i=0;i<7;i++)pine(cx+d*(4*i-16),cy-17+3*Math.cos(i),.7+.5*rnd());
   jetty(x+d*(w*.115-19),cy,right);
   cottage(cx-6,cy-7,right?'#52c4be':'#f79236');cottage(cx+8,cy+3);
   pine(cx-d*14,cy+13,.8);
   shore(x+d*.16*w,right?35:h-25,18,8);
   pine(x+d*.16*w,right?33:h-28,.59);
 }
 const wide=w>500;
 for(const [x,y,d] of [[nx,ny-13,-1],[sx,sy+28,1]]){
   shore(x,y,wide?49:34,16);
   for(let j=0;j<5;j++)pine(x+d*(j*5+(wide?15:5)),y-3+j%2*5,.65+j%3*.2);
   if(wide)cottage(x-28*d,y-3,d<0?'#e06936':'#49afb8');
 }
 placeAt(nx,ny-14,()=>{if(wide)ctx.scale(.79,.79);beacon(0,0)});
 mill(sx-(wide?11:9),sy+28);
 for(let j=0;j<9;j++){
   const x=(j%2?.63:.37)*w+20*rnd()-10,y=h*.5+17*Math.cos(j);
   oval(x,y,6,3,'#83dace');oval(x,y-1,5,3,seaInk);
   oval(x,y-2,4,2,'#6e6c76');rect(x-3,y-4,4,1,'#fbcd8d');
 }
 return map;
}

const links=[[0,1],[1,3],[0,2],[2,3],[1,2]];
function channel(nodes,j,f){
 const [a,b]=links[j].map(i=>nodes[i]);
 const bend=[-1,-1,1,1,0][j]*Math.sin(Math.PI*f)*16;
 return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+bend];
}
function waterway(nodes,j,lit,hot,t){
 const c=lit?honey:hot?coral:j===4?'#8599a4':aqua;
 const length=j===4?14:24;
 let prev=channel(nodes,j,0);
 for(let i=1;i<=length;i++){
   const next=channel(nodes,j,i/length);
   line(prev[0]-3,prev[1]-3,next[0]-3,next[1]-3,'#0c3352a5',7);
   prev=next;
 }
 for(let i=0;i<length;i++){
   const p=(i+t*.72%1)/length;
   line(...channel(nodes,j,p),...channel(nodes,j,Math.min(1,p+.61/length)),c,2);
 }
 const [x,y]=channel(nodes,j,.68);
 if(j===4){
   if(lit){line(x-4,y-5,x,y,honey,2);line(x,y,x+4,y-5,honey,2)}
 }else{
   line(x-5,y-4,x,y,c,2);line(x-5,y+4,x,y,c,2);
 }
}
function barrier(x,y,open){
 placeAt(x,y,()=>{
   for(const d of [-1,1]){
     const u=d*21;
     oval(u,3,10,6,'#87d5cb');oval(u,1,9,6,seaInk);
     rect(u-7,-7,15,10,seaInk);rect(u-6,-6,13,7,'#b86946');rect(u-6,-5,13,2,ivory);
     rect(u-4,-19,9,14,seaInk);rect(u-2,-16,5,7,open?aqua:coral);
     halo(u,-12,13,open?'#37f9bc99':'#fc673699');
   }
   if(!open){
     rect(-16,-7,33,11,seaInk);
     for(let i=-14;i<14;i+=7)poly([[i,-5],[i+5,-5],[i+2,2],[i-3,2]],honey);
   }
 });
}
function sail(x,y,c,active,s){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   if(active){halo(0,-4,28,'#ffcf62b0');oval(0,0,16,5,honey)}
   oval(0,1,13,3,'#133853');
   rect(-16,2,10,1,'#88cbbf');rect(-10,4,13,1,'#a4e8dc');
   poly([[-12,-5],[14,-5],[8,2],[-8,2]],seaInk);
   rect(-9,-4,19,2,c);rect(-7,-1,13,1,'#ab573c');
   rect(-2,-22,2,18,seaInk);
   poly([[-3,-20],[-13,-6],[-3,-6]],seaInk);
   poly([[-4,-16],[-11,-7],[-4,-7]],c);
   poly([[-1,-21],[-1,-6],[12,-6]],seaInk);
   poly([[0,-18],[0,-7],[10,-7]],ivory);rect(0,-10,6,2,c);
   rect(-7,-23,7,4,seaInk);rect(-6,-22,5,2,c);
   if(active)gem(6,-19,honey);
 });
}
function layoutBoats(plan,w,h){
 const nodes=chartPoints(w,h),paths=[[0,1],[2,3],[0,4,3]];
 const spots=[],shortcuts=plan.filter(v=>v===2).length;
 for(const r of ids){
   const members=range(plan.length).filter(i=>plan[i]===r);
   const n=members.length;
   const cross=r===2?Math.max(1,Math.round(n*.18)):0;
   const left=Math.ceil((n-cross)/2);
   members.forEach((i,k)=>{
     const part=k<left?0:k<left+cross?1:paths[r].length-1;
     const j=paths[r][part],m=k<left?left:j===4?cross:n-cross-left;
     const rank=k<left?k:j===4?k-left:k-left-cross;
     let f=(rank+.5)/m;
     if(j===4)f=.12+.76*f;
     else f=.035+.93*f;
     let [x,y]=channel(nodes,j,f);
     if((j===0||j===3)&&shortcuts>=(j===0?2:3)&&plan.includes(j===0?0:1)){
       y+=(r===2?1:-1)*(j===0?1:-1)*7;
     }
     spots[i]=[x,y];
   });
 }
 return spots;
}
function paint(canvas,s,state,cap,t,focus=-1,prev=null,progress=1){
 const {width:w,height:h}=canvas;
 if(!charts.has(w))charts.set(w,seaChart(w,h));
 useCanvas(canvas);ctx.drawImage(charts.get(w),0,0);
 const nodes=chartPoints(w,h),[, [nx,ny],[sx,sy]]=nodes;
 const wide=w>500;
 halo(nx,ny-(wide?46:55),20+5*Math.sin(t*2),'#ffee8780');
 rotor(sx-(wide?11:9),sy+4,t);
 randomState=771;
 for(let i=0;i<134;i++){
   const x=rnd()*w,y=rnd()*h;
   if(Math.abs(x-w/2)<58&&Math.abs(y-h/2)>h*.17||x<w*.12||x>w*.88)continue;
   rect(x+3*Math.cos(t+i),y,1+3*(1+Math.sin(1.8*t+i)),1,i%6?'#93fffd94':'#ffefb6');
 }
 for(let j=0;j<5;j++)waterway(nodes,j,j===4&&cap>0,(j===0&&state.x>s.n/2)||(j===3&&state.y>s.n/2),t);
 barrier(w/2,h*.50,cap>0);
 const spots=layoutBoats(state.plan,w,h),old=prev&&progress<1?layoutBoats(prev.plan,w,h):spots;
 const f=progress*progress*(3-2*progress);
 const order=range(s.n).filter(i=>i!==focus);if(focus>=0)order.push(focus);
 for(const i of order){
   const [x,y]=spots[i].map((v,j)=>v*f+old[i][j]*(1-f));
   sail(x,y+Math.sin(t*2+i),fabric[state.plan[i]],i===focus,(wide?1:.8)*(s.n>14?.76:1));
 }
 for(let j=0;j<6;j++){
   const x=w*(j<3?.16:.84)+12*(j%3-1)+5*Math.sin(t*.5+j),y=h*(j<3?.24:.76)+Math.sin(j*7)*7;
   const flap=3*Math.cos(t*3+j);
   line(x-4,y-flap,x,y,ivory);line(x,y,x+4,y-flap,ivory);
 }
}
