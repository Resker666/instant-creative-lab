// Pixel shipyard. A closed hull is painted without access to its condition.
const W=720,H=194,ink='#242038',gold='#ffc552',milk='#fff4c8',wood='#924132',tar='#512638';
const trim=[
 ['#941f3c','#de3731','#ff6c38','#ffa84a'],
 ['#15485c','#047877','#15b597','#68e0be'],
 ['#512d68','#793d8e','#b75ab5','#ff96b7'],
 ['#9d3b22','#de6817','#ffa222','#ffdc47']
];
function yard(){
 const a=surface(W,H);useCanvas(a);randomState=238;
 stripe(0,135,['#356ca4','#75bed4','#ffd483','#ff9766','#ff846d'],W);
 halo(490,67,84,'#ffe3a4b5');oval(490,67,33,33,'#ffdf87');oval(490,66,31,31,'#fffcde');
 for(const [x,y,w] of [[68,37,43],[166,58,25],[276,32,22],[447,82,28],[604,45,49],[709,64,22]]){
   cloud(x,y,w,'#ffffd7','#ffe3a1','#f2a379');
 }
 for(let i=0;i<54;i++)rect(rnd()*W,24+rnd()*70,8+22*rnd(),1,'#fffdb277');
 for(let k=0;k<3;k++){
   let v=0;
   for(let x=0;x<W;x++){
     v=v*.92+(rnd()-.5)*2;
     const y=80+k*15+Math.sin(.025*x+k*.7)*13+Math.cos(x*.091+k)*4+v;
     rect(x,y,1,136-y,['#dc8881','#9c7083','#595678'][k]);
   }
 }
 // Two layers of shops, a cliff and lighthouse on the far shore.
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   poly([[0,56],[51,75],[75,91],[140,95],[220,130],[218,139],[0,139]],'#343553');
   for(let i=0;i<21;i++)shoreTree(rnd()*151,110,17+rnd()*42);
   for(let i=0;i<11;i++)hut(i*16,105+Math.floor(i*2.5),pick(['#9c3342','#156867','#515177']));
   for(let j=0;j<2;j++)for(let i=0;i<10;i++)hut(5+i*18+j*7,121+j*13,pick(['#cf5127','#9e3045','#26607c']));
   rect(0,133,206,5,ink);rect(0,134,208,1,'#ffa348');
   for(let i=0;i<17;i++)rect(i*12,133,3,10,ink);
 },flip);
 placeAt(86,-8,()=>{ctx.scale(1.04,1.04);tower()});
 for(let j=0;j<4;j++)hut(508+17*j,132,'#39517a');
 stripe(137,H,['#ffd272','#5ebec6','#2277a1','#173e69'],W);
 for(let i=0;i<2100;i++){
   const x=rnd()*W,y=137+rnd()*57;
   rect(x,y,3+13*rnd(),1,pick(['#2247827a','#90f6e886','#ffeaa47c','#003d722b']));
 }
 for(let i=0;i<202;i++)rect(467+(rnd()-.3)*76,137+rnd()*52,4+12*rnd(),1,'#fff6adad');
 // A dock crane with a hanging hook.
 placeAt(594,0,()=>{
   rect(-6,59,13,82,ink);rect(-3,59,5,73,wood);rect(-3,60,2,72,gold);
   for(const s of [0,3,6])line(14,91+s,-56,43+s,s===3?'#ce7238':ink,3);
   line(7,96,-19,74,ink,3);line(0,52,-51,43,ink,2);line(-54,47,-54,83,ink,2);
   rect(-59,80,12,6,ink);rect(-57,81,8,3,wood);oval(-53,89,5,5,ink);oval(-51,87,4,4,'#f5a077');
   rect(-12,118,24,16,ink);rect(-9,119,16,9,'#cb6c34');
 });
 // Planked foreground with mooring posts and luggage.
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   for(let j=0;j<5;j++){
     const w=134+j*14,y=151+j*10;
     rect(0,y,w,10,ink);rect(0,y+1,w-3,8,wood);rect(0,y+1,w-3,2,'#ef9654');
     for(let k=0;k<13;k++)rect(rnd()*(w-25),y+4+rnd()*4,7+rnd()*14,1,'#642739');
   }
   for(const [x,y] of [[110,147],[139,168]]){
     rect(x-7,y-15,15,33,ink);rect(x-5,y-15,11,30,wood);rect(x-4,y-13,3,28,'#cd7945');
     oval(x,y-14,7,4,ink);oval(x,y-15,5,2,'#ffb35a');
     for(let j=0;j<4;j++)line(x-7,y+3*j,x+6,y+3*j+1,'#edac61',2);
   }
   for(const [x,y] of [[28,152],[62,151],[41,122],[7,167]]){
     rect(x,y,30,29,ink);rect(x+2,y+2,26,25,'#c96c36');
     rect(x+5,y+6,20,16,wood);line(x+3,y+3,x+22,y+21,'#eb9950',3);
     line(x+22,y+4,x+4,y+22,'#ed9851',3);rect(x+2,y+2,26,2,gold);
   }
 },flip);
 rooms.set('yard',a);return a;
}
function emblem(i,main,cut){
 if(i===0){
   poly([[-15,-1],[-26,-12],[-24,-2],[-27,10],[-14,4]],main);
   oval(2,0,19,11,main);
   poly([[-10,-6],[-14,-16],[6,-10],[9,-3]],main);
   poly([[0,9],[-8,17],[-6,6]],main);
   oval(12,-1,3,3,cut);dot(12,-2,main);
   for(let j=-7;j<=2;j+=5)line(j,-4,j-2,4,cut,2);
   oval(25,-10,2,2,main);dot(20,-15,main,3);
 }else if(i===1){
   for(let k=-1;k<=1;k++)for(let x=-22;x<22;x++)rect(x,9*k+3*Math.cos(.21*x),1,4,main);
 }else if(i===2){
   poly([[-24,-14],[-6,-7],[0,0],[12,-13],[24,-15],[8,1],[4,6],[12,15],[1,10],[-11,14],[-5,6]],main);
   line(-2,4,-9,1,main,3);
 }else{
   for(const s of [-1,1])for(let k=0;k<4;k++)poly([[s*2,14-7*k],[s*10,7-7*k],[s*13,1-7*k],[s*4,4-7*k]],main);
   line(0,-12,0,17,main,2);
 }
}
function mast(x,y,w,h,i,t,flag){
 const [shade,middle,light,glow]=trim[i];
 placeAt(x,y,()=>{
   rect(-4,-8,7,132-y,ink);rect(-2,-6,3,130-y,'#ba602a');dot(-3,-10,gold,5);
   for(let j=0;j<39;j++){
     const v=-6+Math.round(2*Math.sin(t*3+j*.23+i)+j*.07);
     rect(-j-5,v,1,12-Math.max(0,j-30),ink);
     if(j<37)rect(-j-5,v+2,1,8-Math.max(0,j-30),middle);
     if(j>7&&j<12)rect(-j-5,v+3,1,6,milk);
   }
   // A fully battened sail. Each edge has its own curvature in the wind.
   for(let j=0;j<=h;j++){
     const v=j/h,bend=Math.sin(Math.PI*v);
     const left=Math.round(-w*(.31+.39*v+.15*bend)+2*bend*Math.sin(t*2+i));
     const right=Math.round(w*(.16+.26*v+.08*bend));
     const len=right-left;
     const stripe=(j<5||h-j<5);
     rect(left-2,j+10,len+5,1,ink);
     if(j>1&&j<h-1){
       rect(left,j+10,len+1,1,stripe?gold:middle);
       if(!stripe){
         rect(left,j+10,5,1,glow);rect(left+6,j+10,Math.floor(len*.28),1,light);
         rect(right-7,j+10,8,1,shade);rect(-3,j+10,4,1,shade);
       }
     }
     if(!(j%Math.floor(h/5))){
       rect(left-4,j+10,len+9,2,ink);rect(left-3,j+10,len+7,1,'#cb7a46');
     }
   }
   if(flag){
     placeAt(-18,10+h*.57,()=>{
       oval(0,0,28,23,shade);oval(0,0,26,21,middle);
       emblem(i,milk,middle);
     });
   }else{
     for(let k=0;k<3;k++)gem(-18+11*k,12+h*.6+(k%2)*7,milk);
   }
 });
}
function launch(i,q,t){
 const [shade,base,light]=trim[i];
 // Rigging, main, mizzen and jib.
 line(273,44,214,129,ink,2);line(273,44,357,20,ink);
 line(357,20,499,125,ink,2);line(357,20,253,125,ink);
 mast(273,50,61,52,i,t,false);mast(357,17,102,86,i,t,true);
 poly([[408,43],[495,119],[425,113]],ink);
 poly([[412,50],[488,116],[427,111]],milk);
 poly([[419,71],[467,106],[428,103]],base);
 poly([[442,82],[482,114],[467,111]],'#ffd689');
 // Varnished cabin.
 rect(216,100,71,34,ink);rect(219,103,66,25,wood);
 rect(220,105,64,3,gold);
 for(let j=0;j<5;j++){
   rect(223+12*j,110,10,12,ink);rect(225+12*j,112,6,7,'#76d2cf');rect(226+12*j,112,2,6,milk);
 }
 poly([[201,92],[221,95],[246,86],[274,94],[299,93],[287,104],[213,104]],ink);
 poly([[207,96],[224,97],[246,89],[274,97],[293,96],[286,101],[214,101]],shade);
 rect(215,99,70,2,light);rect(214,102,72,2,gold);
 for(const x of [211,292]){
   line(x,100,x,120,ink,2);oval(x,111,6,8,ink);oval(x,111,4,6,'#ee4930');rect(x-2,107,3,7,gold);
 }
 for(let k=0;k<9;k++){
   const x=306+17*k;rect(x,116,3,13,ink);dot(x,116,gold,3);
 }
 rect(305,119,145,3,ink);rect(307,119,143,1,gold);
 line(479,129,546,95,ink,5);line(479,129,546,95,gold,2);
 line(542,99,486,152,ink,1);
 poly([[185,114],[210,119],[285,124],[430,124],[519,111],[506,144],[476,169],[433,178],[247,178],[214,166],[201,149]],ink);
 poly([[190,119],[216,123],[284,128],[428,128],[514,116],[503,142],[473,165],[431,174],[248,174],[217,163],[205,147]],wood);
 poly([[204,130],[272,134],[441,135],[505,124],[491,146],[439,160],[244,159],[216,149]],shade);
 poly([[208,134],[276,138],[438,138],[501,128],[490,142],[440,152],[245,152],[215,145]],base);
 for(const [a,b,c,e] of [[187,115,279,125],[279,125,424,125],[424,125,517,112]]){
   line(a,b,c,e,ink,5);line(a,b+1,c,e+1,gold,3);line(a,b+1,c,e+1,milk);
 }
 for(let j=0;j<10;j++){
   const x=238+j*25,y=141-Math.round(5*Math.pow((j-4)/5,2));
   oval(x,y,7,7,ink);oval(x,y,5,5,gold);oval(x,y,4,4,'#133652');dot(x-2,y-3,milk,2);
 }
 for(let j=0;j<3;j++)rect(240+j*8,159+5*j,218-12*j,2,tar);
 for(let x=244;x<465;x+=22)dot(x,155,gold,2);
 // The shipyard lifts a panel only after an inspection or a completed transaction.
 if(q!==null){
   rect(237,129,232,43,ink);rect(240,131,226,39,'#eeac5a');rect(243,134,220,33,tar);
   for(let j=0;j<4;j++)rect(245,135+j*8,216,6,'#904336');
   for(let x=249;x<=460;x+=26){
     rect(x,133,9,34,ink);rect(x+2,133,5,34,'#e0803e');rect(x+2,133,2,34,'#ffd373');
     dot(x+3,137,ink,2);dot(x+3,161,ink,2);
   }
   if(q<2){
     for(const x of [305,382]){
       poly([[x-10,139],[x+9,136],[x+13,157],[x-7,160]],ink);
       poly([[x-8,140],[x+7,138],[x+11,155],[x-6,158]],'#cf7847');
       for(const j of [-4,6]){dot(x+j-2,142,ink,2);dot(x+j,152,ink,2)}
     }
   }
   if(!q){
     poly([[339,133],[350,144],[346,148],[359,164],[335,151],[340,146]],ink);
     for(let x=244;x<=461;x++){
       const y=158+Math.round(1.8*Math.sin(x*.29+t*4));
       rect(x,y,1,167-y,'#239bd4');dot(x,y,'#adffff',2);
     }
     for(let j=0;j<7;j++){
       const x=344+Math.round(Math.sin(j*7+t)*16);
       dot(x,143+Math.round((j*6+t*17)%14),'#b5fdff',3);
     }
   }
 }
}
function paint(canvas,i,q,t){
 const layer=rooms.get('yard')||yard();
 useCanvas(canvas);ctx.drawImage(layer,0,0);randomState=68;
 for(let k=0;k<7;k++){
   const x=382+16*k+3*Math.sin(k+t),y=19+7*Math.cos(.8*k+t),a=3*Math.sin(t*2+k);
   line(x-5,y-a,x,y,ink);line(x,y,x+5,y-a,ink);
 }
 for(let j=0;j<88;j++){
   const x=158+rnd()*402,y=141+rnd()*51;
   if(Math.sin(t*2+j)>.24)rect(x+5*Math.cos(t+j),y,rnd()*14+2,1,milk);
 }
 const bob=Math.round(Math.sin(t*1.7)*2);
 placeAt(0,bob,()=>launch(i,q,t));
 for(let x=198;x<509;x++){
   const v=Math.abs(x-350)/155;
   const y=175+bob+Math.round(2*Math.sin(x*.19+t*2)-21*Math.pow(v,6));
   rect(x,y,1,184-y,'#33659b82');dot(x,y,'#beffed',2);
 }
 for(let j=0;j<140;j++)rect(177+rnd()*333+5*Math.sin(t+j),175+rnd()*17,3+rnd()*12,1,pick(['#abffeb','#ffdb8b','#287892','#3688a1']));
}
