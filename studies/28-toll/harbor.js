// Night shift on the previous study's channel map.
const nightMaps=new Map(),maroon='#511e3b',plum='#291b39',wax='#fff4b2';
function lamp(x,y,r=3,hot=true){
 halo(x,y,r*4,hot?'#ff8a37cc':'#93edff99');
 oval(x,y,r+1,r+2,plum);oval(x,y,r,r+1,hot?'#ff6234':'#4ecfc4');
 oval(x,y,r-1,r,hot?'#ffbc53':'#bafcff');rect(x-1,y-r,2,2*r,wax);
 rect(x-r+1,y+r+1,2*r-1,1,honey);dot(x,y+r+2,'#ff8242',2);
}
function pearl(x,y,size=7){
 placeAt(x,y,()=>{
   ctx.scale(size/7,size/7);
   oval(0,0,7,7,plum);oval(0,0,6,6,'#e48634');oval(0,-1,6,5,'#ffdd72');
   oval(0,-1,4,4,'#b66037');oval(0,-1,3,3,'#ffce69');
   rect(-2,-6,5,1,ivory);rect(-5,-4,2,2,ivory);rect(-1,-3,2,4,wax);
 });
}
function nightChart(w,h){
 const map=seaChart(w,h);
 const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
 for(let i=0;i<d.length;i+=4){
   const [r,g,b]=[d[i],d[i+1],d[i+2]];
   if(b>r&&b>g){
     d[i]=.26*b+.22*r;d[i+1]=.48*g;d[i+2]=.76*b+14;
   }else if(g>r&&g>b){
     d[i]=.52*g+.35*r;d[i+1]=.29*g+.23*b;d[i+2]=.6*g+.3*b;
   }else{
     d[i]=.85*r+9;d[i+1]=.52*g;d[i+2]=.49*b+39;
   }
 }
 ctx.putImageData(pixels,0,0);
 const [, [nx,ny],[sx,sy]]=chartPoints(w,h),wide=w>500;
 const lightY=ny-(wide?46:55);
 for(const dx of [-1,1]){
   poly([[nx,lightY],[nx+dx*150,lightY+2],[nx+dx*135,lightY+21]],'#ffda8920');
   poly([[nx,lightY],[nx+dx*117,lightY+6],[nx+dx*119,lightY+14]],'#ffea9830');
 }
 halo(nx,lightY,23,'#ffb54fc9');rect(nx-3,lightY-2,7,5,wax);
 for(const sign of [-1,1]){
   const x=sign>0?.038*w:.962*w,y=h/2;
   for(let i=0;i<5;i++){
     const a=x+(i-2)*9*sign,b=y-22-Math.cos(i*1.6)*5;
     if(i<4)line(a,b,a+9*sign,y-22-Math.cos((i+1)*1.6)*5,plum);
     lamp(a,b+2,2,i%2===0);
   }
   lamp(x+sign*19,y+2);
   lamp(nx+sign*(wide?31:21),ny-18,2);
   lamp(sx+sign*(wide?30:22),sy+25,2);
   for(let i=0;i<3;i++)lamp(sign>0?13+i*13:w-13-i*13,h-12-i*2,2);
 }
 return map;
}
function tollHouse(w,h,t,tick){
 const x=w/2,y=h/2;
 const px=-(w>500?48:44);
 placeAt(x,y,()=>{
   oval(px,5,27,6,'#293b61');rect(px-25,0,48,5,plum);
   for(let k=0;k<12;k++)rect(px-23+k*4,-2,3,6,'#b46f4b');
   rect(px-18,-23,37,23,plum);rect(px-15,-22,31,21,maroon);
   for(let i=-1;i<2;i++){
     rect(px+i*10-3,-18,7,13,honey);
     rect(px+i*10-2,-17,5,10,wax);
     rect(px+i*10,-18,1,13,'#af5839');
   }
   const roof=(base,n)=>{
     poly([[px-n-3,base-5],[px-n+4,base-4],[px-5,base-14],[px+6,base-14],
        [px+n-4,base-4],[px+n+3,base-5],[px+n-2,base+2],[px-n+2,base+2]],plum);
     poly([[px-n,base-3],[px-n+5,base-3],[px-4,base-12],[px+4,base-12],[px+n-4,base-3],[px+n,base-3],[px+n-3,base],[px-n+2,base]],'#d24a42');
     line(px-n+2,base-1,px+n-3,base-1,honey);
     line(px-4,base-11,px+4,base-11,'#ffab56');
   };
   roof(-21,22);pearl(px,-32,8);
   for(const dx of [-20,20])lamp(px+dx,-13+Math.sin(t+dx),3);
   const side=21;
   rect(side-3,-18,7,22,plum);rect(side-1,-15,3,18,'#d47542');lamp(side,-15,4,false);
   rect(px+16,-4,10,2,honey);
   if(tick)halo(px,-11,26,'#fba63b48');
 });
}
// Each strait gets a shared list of slots, regardless of the original route.
function moorings(plan,w,h){
 const nodes=chartPoints(w,h),groups=ids.map(k=>range(plan.length).filter(i=>plan[i]===k));
 const [north,south,across]=groups,spots=[];
 const center=across.length?Math.max(1,Math.round(across.length*.2)):0;
 const west=Math.ceil((across.length-center)/2);
 const half=Math.floor(north.length/2),other=Math.ceil(south.length/2);
 const lists=[
   [...north.slice(0,half),...across.slice(0,west)],north.slice(half),
   south.slice(0,other),[...across.slice(west+center),...south.slice(other)],across.slice(west,west+center)
 ];
 lists.forEach((list,j)=>list.forEach((i,k)=>{
   const f=(k+.5)/list.length;
   const gap=j===4?.1:.045;
   spots[i]=channel(nodes,j,gap+(1-gap*2)*f);
 }));
 return spots;
}
function priceMap(canvas,s,r,tick,policy,t,prev=null,progress=1,focus=-1){
 const {width:w,height:h}=canvas;
 if(!nightMaps.has(w))nightMaps.set(w,nightChart(w,h));
 useCanvas(canvas);ctx.drawImage(nightMaps.get(w),0,0);
 const nodes=chartPoints(w,h),[, [nx,ny],[sx,sy]]=nodes;
 const wide=w>500;
 halo(nx,ny-(wide?46:55),19+6*Math.sin(t*1.6),'#ffeb988f');
 rotor(sx-(wide?11:9),sy+4,t);
 randomState=124;
 for(let i=0;i<187;i++){
   const x=rnd()*w,y=rnd()*h;
   if(Math.abs(x-w/2)<60&&Math.abs(y-h/2)>h*.17||x<w*.12||x>w*.88)continue;
   rect(x+3*Math.cos(t+i),y,1+4*(1+Math.sin(1.8*t+i)),1,i%4?'#a3a8ff6d':'#ffb97e98');
   if(i%10===0&&Math.sin(t+i)>.1)dot(x+2,y-1,ivory);
 }
 for(let j=0;j<5;j++)waterway(nodes,j,j===4,(j===0&&r.x>s.n/2)||(j===3&&r.y>s.n/2),t);
 tollHouse(w,h,t,tick);
 const spots=moorings(r.plan,w,h),old=prev&&progress<1?moorings(prev.plan,w,h):spots;
 const f=progress*progress*(3-2*progress);
 const order=range(s.n).filter(i=>i!==focus);if(focus>=0)order.push(focus);
 for(const i of order){
   const [x,y]=spots[i].map((v,j)=>v*f+old[i][j]*(1-f));
   const c=fabric[r.plan[i]],lit=i===focus;
   halo(x,y-5,17,c+'65');
   sail(x,y+Math.sin(t*2+i),c,lit,(wide?1:.8)*(s.n>12?.76:1));
 }
 if(tick&&r.counts[2]){
   // Illustrative receipts flow from shortcut users to the toll house.
   const payers=order.filter(i=>r.plan[i]===2);
   for(let j=0;j<Math.min(2,payers.length);j++){
     const phase=t*.35+j*.5,k=Math.floor(phase);
     const u=phase-k;
     const giveBack=policy>0&&u>.5;
     const payer=payers[k%payers.length],recipient=(payer+1+k%(s.n-1))%s.n;
     const pos=spots[giveBack?recipient:payer];
     const v=policy?Math.abs(1-2*u):1-u;
     const px=w/2-(wide?48:44),py=h/2-27;
     const x=px+(pos[0]-px)*v,y=py+(pos[1]-10-py)*v-23*Math.sin(v*Math.PI);
     halo(x,y,10,'#ffef8fa8');pearl(x,y,4);
   }
 }
}
