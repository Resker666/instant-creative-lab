// Pixel lantern festival. The background is cached independently of membership.
const W=720,H=172,ink='#181933',ivory='#fff4c7',sun='#ffd064',rust='#843b36';
const silks=[
 ['#84233f','#ec3533','#ff7938','#ffb947','#ffe681'],
 ['#12505b','#008580','#13c2a1','#73e5b0','#e7ffbb'],
 ['#542566','#8f46aa','#ca62c2','#ff93bb','#ffdeb1'],
 ['#8a382d','#d55b1e','#ff9c1c','#ffd143','#fff7a3']
];
function roof(x,y,w,h,pagoda=false){
 placeAt(x,y,()=>{
   rect(-w,0,w*2,h,ink);rect(-w+2,1,w*2-4,h-1,'#532d50');
   for(let j=-w+3;j<w-3;j+=5){
     rect(j,1,3,h-2,ink);
     if(rnd()<.76){
       rect(j,3,3,h-5,pick([sun,'#ed7338','#fc9e52','#fb818c']));
       rect(j,4,2,2,ivory);
     }
   }
   const cap=[[-w-5,-5],[-w,-3],[-5,-9],[0,pagoda?-15:-11],[6,-9],[w,-3],[w+5,-5],[w+2,0],[-w-2,0]];
   poly(cap,ink);
   for(let k=0;k<2;k++)placeAt(0,0,()=>{
     line(1,-10,w,-3,'#507898');line(w,-3,w+5,-5,'#85a9ba');line(0,-1,w+2,-1,'#dd6d35');
     if(pagoda){line(w+2,0,w+2,3,ink);dot(w+1,3,sun,2)}
   },!!k);
 });
}
function harbor(){
 const a=surface(W,H);useCanvas(a);randomState=139;
 stripe(0,124,['#0b173b','#31327b','#924787','#f08081','#ffbf77'],W);
 for(let j=0;j<212;j++){
   const x=rnd()*W,y=rnd()*75;
   dot(x,y,pick(['#fdfac6','#82d8ff','#f89dd2']),j%13?1:2);
 }
 for(const [x,y,w] of [[34,72,38],[174,57,22],[315,86,43],[535,66,32],[692,49,35]])
   cloud(x,y,w,'#3c366e','#774883','#ca6883');
 halo(360,62,74,'#ffd76bbf');oval(360,63,28,28,sun);oval(360,62,27,27,'#fff4ba');
 for(let i=0;i<10;i++)rect(317+rnd()*42,64+rnd()*20,19+rnd()*57,1,'#ffbe77b9');
 for(let k=0;k<3;k++){
   let f=0;
   for(let x=0;x<W;x++){
     f=f*.92+(rnd()-.5)*2;
     const y=88+k*12+8*Math.cos(x*.047+k*2)+6*Math.sin(x*.106)+f;
     rect(x,y,1,125-y,['#734283','#513877','#262354'][k]);
   }
 }
 // A moon bridge over the centre of the bay.
 for(let u=-55;u<=55;u++){
   const v=107+Math.round(13*u*u/3025);
   rect(360+u,v,1,5,ink);rect(360+u,v-4,1,2,rust);
   if(u%6===0)rect(360+u,v-6,1,6,ink);
 }
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   for(let x=4;x<315;x+=13){
     const y=97+Math.round(14*x/315+rnd()*11);
     roof(x,y,6+Math.round(rnd()*7),129-y);
   }
   for(const [x,y,n] of [[19,67,4],[180,80,3],[310,104,1]]){
     rect(x,y-30,2,36,ink);dot(x,y-30,sun,2);
     for(let i=0;i<n;i++)roof(x,y+13*i,9+4*i,15,true);
   }
   for(let x=2;x<326;x+=21)roof(x,115+Math.round(rnd()*4),11,13);
   for(let j=0;j<45;j++){
     const x=rnd()*316,y=103+rnd()*21;
     rect(x,y,3,4,'#f44e22');dot(x,y+1,sun,2);halo(x,y,8,'#ff7b268a');
   }
   rect(0,124,326,3,ink);
 },flip);
 stripe(127,H,['#4e4e8f','#243265','#10375d','#13234c'],W);
 for(let j=0;j<1700;j++){
   const x=rnd()*W,y=127+rnd()*(H-127);
   rect(x,y,1+rnd()*13,1,pick(['#13204a91','#65599a99','#6fb7cd85','#19204e99']));
 }
 for(const x of [20,173,308,359,407,536,690]){
   for(let j=0;j<84;j++){
     const h=rnd()*43;
     rect(x+(rnd()-.5)*(15+h*.68),127+h,1+rnd()*9,1,pick(x===359?['#ffc45d','#ff8d56',ivory]:['#fc706693','#f5a661b3','#ec56957d']));
   }
 }
 for(const x of [173,552,395]){
   placeAt(x,x===395?131:144,()=>{
     poly([[-21,-7],[-12,-5],[9,-5],[20,-8],[13,0],[-13,0]],ink);
     rect(-10,-10,17,6,ink);rect(-7,-8,10,3,sun);rect(-2,-8,1,3,rust);
     line(6,-13,30,4,ink);rect(11,-21,1,16,ink);oval(11,-16,3,4,'#f34c32');dot(10,-18,sun,3);
     halo(11,-16,11,'#ffb237bc');
   });
 }
 for(let x=0;x<W;x++){
   const y=4+18*Math.sin(Math.PI*x/W)+3*Math.cos(x/28);
   rect(x,y,1,3,ink);dot(x,y,'#bf744e');
   if(x%24===0){
     const v=Math.round(y);
     rect(x,v+2,1,5,ink);oval(x,v+8,2,3,'#e86733');dot(x-1,v+7,sun,2);halo(x,v+8,8,'#ffa33d99');
   }
 }
 rooms.set('harbor',a);return a;
}
function badge(i,c,cut){
 if(i===0){
   // Carp and a spray of bubbles.
   poly([[-9,-1],[-20,-11],[-18,-2],[-21,7],[-8,4]],c);
   oval(3,1,14,8,c);
   poly([[-6,-4],[-8,-13],[6,-7],[8,0]],c);
   poly([[4,7],[-4,13],[-3,5]],c);
   oval(11,-1,2,2,cut);dot(11,-2,c);
   for(let j=-4;j<=3;j+=5)line(j,-3,j-2,3,cut,2);
   oval(18,-9,2,2,c);dot(13,-15,c,3);
 }else if(i===1){
   // Four windmill blades.
   for(let k=0;k<4;k++)placeAt(0,0,()=>{
     ctx.rotate(k*Math.PI/2);
     poly([[1,-1],[8,-18],[16,-11],[11,-6]],c);
     line(4,-4,10,-11,cut);
   });
   oval(0,0,4,4,c);oval(0,0,2,2,cut);
 }else if(i===2){
   for(const [x,y,h] of [[-11,6,9],[11,7,8],[0,0,15]]){
     rect(x-1,y,3,13,c);
     for(let k=0;k<3;k++){
       const w=Math.round(h*.58)+k;
       poly([[x,y-h+k*6],[x-w,y+k*6-2],[x+w+1,y+k*6-2]],c);
     }
   }
   rect(-17,14,35,2,c);gem(12,-10,c);
 }else{
   rect(0,-17,2,26,c);poly([[-2,-15],[-17,5],[-2,3]],c);
   poly([[4,-10],[14,3],[4,4]],c);
   poly([[-21,7],[19,7],[13,13],[-14,13]],c);
   for(let x=-17;x<=17;x++)rect(x,16+Math.sin(x*.54),1,2,c);
 }
}
function lantern(i,lit,t){
 const [deep,mid,light,hot,core]=silks[i],pulse=Math.sin(t*2+i*2);
 const bright=lit?ivory:'#a5a1c4',trim=lit?sun:'#8c799a';
 if(lit)halo(0,4,79+pulse*4,hot+'a1');
 // Cord, filigree hangers and a swaying tassel.
 for(const v of [-1,1]){
   line(0,-60,20*v,-38,ink,2);line(0,-59,20*v,-37,trim);
   line(20*v,33,21*v,45,ink,2);dot(19*v-1,44,trim,4);
   for(let j=0;j<4;j++)rect(v*20+j-2,48,1,7+(j%2)*3,lit?mid:ink);
 }
 line(0,37,0,56,ink,3);oval(1,47,6,5,ink);oval(1,47,4,4,trim);dot(0,45,bright,2);
 for(let j=-5;j<=6;j++){
   const sway=Math.round(pulse*3);
   line(j*.45,52,j+sway,65+(j%3),lit?(j%2?mid:hot):'#55436c',2);
 }
 rect(-4,51,10,4,trim);
 oval(0,0,54,40,ink);oval(0,0,51,38,lit?deep:'#35335d');
 oval(0,-2,48,34,lit?mid:'#514865');
 for(let j=-3;j<=3;j++){
   const x=j*12;
   oval(x,0,12,35,lit?light:'#645777');
   oval(x+1,0,10,34,lit?mid:'#413d66');
   if(lit)oval(x,1,8,28,light);
 }
 if(lit){
   halo(0,0,51,hot+'ee');
   for(const j of [-1,1])oval(j*38,-5,3,14,hot);
 }
 for(let v=0;v<2;v++){
   const y=v?33:-42;
   rect(-26,y,52,10,ink);rect(-24,y+2,48,6,lit?rust:'#423d5e');rect(-23,y+2,46,2,trim);
   for(let j=-20;j<=20;j+=5)dot(j,y+5,trim,2);
 }
 for(const s of [-1,1]){
   for(let x=-45;x<=45;x++){
     const y=Math.round(s*(29-10*x*x/2025));
     rect(x,y,1,2,trim);
   }
   for(let x=-36;x<=36;x+=12)gem(x,s*(25-Math.round(x*x/150)),trim);
 }
 oval(0,0,27,27,ink);oval(0,0,25,25,trim);oval(0,0,23,23,lit?deep:'#353453');
 if(lit)halo(0,0,24,mid+'cf');
 badge(i,lit?core:'#9b92b3',lit?deep:'#353453');
 if(lit){gem(-33,-13,ivory);gem(33,10,ivory)}
}
function paint(canvas,mask,t){
 const bg=rooms.get('harbor')||harbor();
 useCanvas(canvas);ctx.drawImage(bg,0,0);
 randomState=713;
 for(let k=0;k<45;k++){
   const x=rnd()*W,y=rnd()*75;
   if(Math.sin(k*4+t*2)>.65)gem(x,y,k%3?ivory:'#84cbff');
 }
 for(let k=0;k<90;k++){
   const x=rnd()*W,y=rnd()*42+128;
   if(Math.sin(t*2+k)>.3)rect(x+4*Math.cos(t+k),y,rnd()*9+2,1,'#ffdda6c9');
 }
 for(let i=0;i<4;i++){
   const x=90+180*i,y=i===1||i===2?85:73;
   line(x,0,x,y-55,ink,3);line(x+1,0,x+1,y-55,sun);
   placeAt(x,y,()=>{
     ctx.rotate(.036*Math.sin(t*1.33+i*1.8));lantern(i,has(mask,i),t);
   });
   if(has(mask,i)){
     for(let k=0;k<45;k++){
       const u=x+Math.sin(k*45+t*.54)*k*.87,v=130+k;
       rect(u,v,3+7*Math.cos(t*1.4+k),1,silks[i][k%3+2]+'bb');
     }
   }
 }
}
