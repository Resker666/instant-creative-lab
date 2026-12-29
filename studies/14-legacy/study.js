// Lighthouse reading room. The people, sea, lamp and book have separate layers.
const WIDTH=680,HEIGHT=194;
const faces=new Map(),rooms=new Map();
const younger=[
 {hair:'#1f5361',gloss:'#38858a',shade:'#243046',coat:'#287b88',coatHi:'#5cc6b2',coatLo:'#1f485d',trim:'#c94c35',skin:'#ffc680'},
 {hair:'#873434',gloss:'#b25442',shade:'#4b2938',coat:'#65925d',coatHi:'#b3cf6b',coatLo:'#335352',trim:'#e98a32',skin:'#ffbb83'},
 {hair:'#44305e',gloss:'#71548b',shade:'#271f40',coat:'#90496b',coatHi:'#db6777',coatLo:'#592e56',trim:'#eaa843',skin:'#ffbb82'},
 {hair:'#b7462d',gloss:'#de6737',shade:'#642538',coat:'#415f8d',coatHi:'#6a9ecc',coatLo:'#2a3762',trim:'#df8037',skin:'#ffa274'}
];
function crewFace(i,young,blink=false,smile=false){
 const key=[i,young,blink,smile].join('/');
 if(faces.has(key))return faces.get(key);
 const a=surface(110,136),j=young?[2,3,0,1][i]:i,original=palettes[j];
 palettes[j]=young?younger[i]:{...original,hair:'#958089',gloss:'#dfc7b4',shade:'#594353'};
 portrait(a,j,blink?4.41-j*.67:1,smile?'happy':'calm');
 palettes[j]=original;
 if(!young){
   for(const x of [28,73]){
     line(x,69,x+5,70,'#b85648');line(x+1,72,x+5,73,'#d7795b');
   }
   rect(51,84,7,1,'#e0885a');
 }else if(i===0){
   // A sailor's cap with a little enamel anchor.
   poly([[13,31],[10,15],[19,7],[41,2],[76,2],[95,9],[98,20],[89,32],[69,24],[45,26],[28,32]],dark);
   poly([[14,27],[12,16],[21,9],[39,5],[73,4],[92,11],[96,18],[87,28],[71,20],[41,23],[28,29]],'#e5ac6a');
   poly([[16,23],[14,15],[32,8],[72,5],[89,11],[92,17],[61,15],[31,18]],'#fff4cd');
   poly([[15,25],[35,18],[67,15],[92,19],[89,27],[66,22],[41,24],[19,32]],'#18364b');
   line(21,28,40,22,'#6aa5a1',2);
   oval(57,16,10,10,dark);oval(57,16,8,8,'#247775');
   oval(57,11,2,2,'#ffcf63');line(57,14,57,22,'#ffdb68',2);
   line(51,17,57,22,'#ffce54',2);line(63,17,57,22,'#ffce54',2);rect(53,15,10,2,'#fff4a4');
 }else if(i===1){
   for(let k=0;k<4;k++)gem(22+k*6,26-k*3,'#fff29f');
 }else if(i===2){
   for(let k=0;k<2;k++){
     oval(40+26*k,32,12,11,dark);oval(40+26*k,32,10,9,'#a55a38');
     oval(40+26*k,32,8,7,'#42748b');line(35+26*k,32,40+26*k,27,'#b6f3df',2);
   }
 }else{
   poly([[19,30],[27,23],[54,21],[84,25],[87,35],[53,29],[19,37]],'#247486');
   gem(66,26,'#ffca56');
 }
 faces.set(key,a);return a;
}
function sea(i){
 randomState=136;
 const sky=[
 ['#292658','#644883','#ee7776','#ffb459','#ffd68c'],
 ['#284567','#41759e','#dda286','#ffc270','#fff0bb'],
 ['#111535','#293f74','#647aa1','#ff9977','#ffc877'],
 ['#182353','#713e7a','#de5268','#ff8661','#ffb95b']
 ][i];
 stripe(0,91,sky,WIDTH);
 for(let j=0;j<65;j++)dot(105+rnd()*470,rnd()*50,pick(['#ffed98','#b3cddd','#ebeafe']));
 for(const [x,y,s] of [[174,37,36],[490,52,47],[258,52,18],[360,23,12],[413,50,20]]){
   cloud(x,y,s,'#665078','#ac5a77','#ffa678');
 }
 const bx=335,by=57;
 halo(bx,by,55,'#ffae6499');oval(bx,by,19,19,'#ffba70');oval(bx,by-1,18,18,'#fff9bd');
 for(let j=0;j<66;j++)rect(95+490*rnd(),51+rnd()*28,rnd()*33,1,pick(['#ffad6155','#ffd39095']));
 for(let j=0;j<3;j++){
   let rough=0;
   for(let x=95;x<580;x++){
     rough=rough*.87+rnd()*1.5-.75;
     const top=Math.round(79+4*j+Math.sin(x*.1+j)*4+Math.cos(x*.031)*7+rough);
     rect(x,top,1,98-top,['#b44f63','#794265','#443558'][j]);
   }
 }
 stripe(91,162,['#ea8360','#a4586c','#474469','#19394d'],WIDTH);
 for(let j=0;j<1150;j++){
   const x=114+450*rnd(),y=91+65*rnd();
   rect(x,y,1+9*rnd(),1,pick(['#2d355880','#ed929375','#62aab780']));
 }
 for(let j=0;j<195;j++){
   const z=rnd()*61;
   rect(bx+(rnd()-.53)*(23+z*.81),91+z,2+rnd()*8,1,pick(['#ffbe68','#ff9670','#ffe273']));
 }
 // Island below the lighthouse.
 poly([[341,108],[370,91],[400,87],[414,90],[447,78],[491,109]],'#362849');
 for(let u=0;u<14;u++)shoreTree(418+rnd()*36,97,14+rnd()*25);
 placeAt(322,12,()=>{ctx.scale(.72,.72);tower()});
 for(const x of [363,407,428])placeAt(x,100,()=>{ctx.scale(.72,.72);hut(0,0,'#c95137')});
 for(let k=0;k<13;k++)rect(351+rnd()*86,104+rnd()*5,3+rnd()*9,1,'#503554');
}
function library(x,y,count){
 for(let j=0;j<count;j++){
   const w=5+Math.floor(7*rnd()),h=19+Math.floor(22*rnd());
   const col=pick(['#773a40','#863244','#256462','#6c484d','#35476b','#a4572c']);
   rect(x,y-h,w,h,dark);rect(x+1,y-h+1,w-2,h-1,col);
   rect(x+1,y-h+4,w-2,1,'#e89b55');rect(x+2,y-4,w-3,1,'#cd8542');
   rect(x+2,y-h+7,1,h*.54,'#ffca7355');x+=w;
 }
}
function beam(x,y,w,h){
 rect(x,y,w,h,'#201832');rect(x+2,y+2,w-4,h-4,'#713332');
 rect(x+3,y+3,w-7,h-7,'#472639');rect(x+3,y+2,w-5,1,'#b86539');
 rect(x+w-3,y+3,2,h-7,'#8e4937');
}
function room(i){
 if(rooms.has(i))return rooms.get(i);
 const a=surface(WIDTH,HEIGHT);useCanvas(a);sea(i);
 randomState=555;
 for(const flip of [false,true])placeAt(flip?680:0,0,()=>{
   rect(0,0,127,160,'#261b33');
   for(let j=0;j<4;j++){
     const y=31+j*43;
     library(-2,y,14);beam(-6,y,126,8);
   }
   beam(111,-3,17,172);
   beam(230,-2,11,163);beam(125,120,112,9);
   beam(-1,-2,257,12);
   for(let j=0;j<6;j++){
     const x=130+Math.floor(rnd()*96);
     for(let k=0;k<7;k++)oval(x+4*Math.sin(k*3),k*5+j,4,3,k%2?'#53754a':'#275048');
   }
   // Fabric curtains.
   poly([[121,0],[220,0],[203,23],[185,43],[148,65],[125,131]],'#411f3d');
   poly([[122,0],[207,0],[180,35],[146,58],[126,118]],'#722b46');
   poly([[128,0],[192,0],[156,24],[140,51],[130,87]],'#9b3447');
   line(131,86,148,56,'#fe9f4f',2);line(148,56,190,25,'#dd7743',2);
   rect(119,80,19,4,'#efa750');rect(121,84,16,3,'#c37142');
   for(let n=0;n<4;n++)line(123+n*4,90,122+n*4,140,'#aa4448',3);
 },flip);
 beam(205,-6,278,12);beam(92,145,501,16);
 for(const x of [253,444]){rect(x,0,2,16,dark);gem(x,18,'#ffd047')}
 rooms.set(i,a);return a;
}
function lantern(x,y,t){
 placeAt(x,y,()=>{
   line(0,-67,0,-24,dark,2);oval(0,-22,5,7,'#bd7042');oval(0,-22,3,5,dark);
   poly([[-19,-12],[0,-24],[19,-12],[14,-7],[12,18],[-12,18],[-14,-8]],dark);
   poly([[-15,-13],[-1,-21],[14,-13]],'#c7723d');rect(-11,-9,23,24,'#e4792f');
   rect(-7,-8,15,22,'#ffba3e');rect(-5,-7,10,20,'#fff1a3');
   rect(-15,-12,31,3,'#814335');rect(-14,15,29,4,'#6c3035');rect(-15,19,32,3,dark);
   for(const j of [-10,8])rect(j,-10,2,26,'#784035');
   halo(0,2,50+Math.sin(t*2)*3,'#ff982686');halo(0,1,28,'#ffce5581');
 });
}
function bookStack(x,y){
 for(let j=0;j<4;j++){
   const a=x+j%2*7,b=y-j*10;
   rect(a,b,65,11,dark);rect(a+2,b+1,60,8,['#8e3e42','#285254','#b46b37','#9b3835'][j]);
   rect(a+8,b+3,52,4,j%2?'#daa765':'#ffc97b');
   for(const u of [4,53,58])rect(a+u,b+1,2,8,'#c88a4d');
 }
}
function ledger(){
 oval(339,180,84,9,'#3b1b2c');
 for(let f of [false,true])placeAt(340,175,()=>{
   poly([[0,9],[71,5],[58,-18],[0,-17]],dark);
   poly([[0,6],[68,2],[56,-17],[0,-16]],'#b95333');
   poly([[0,4],[61,0],[52,-15],[0,-14]],'#e49f50');
   poly([[0,1],[16,-4],[58,-3],[49,-22],[20,-23],[0,-18]],'#ffdd86');
   poly([[1,1],[6,-3],[18,-4],[38,-6],[48,-21],[20,-22],[1,-18]],'#fff7c3');
   for(let n=0;n<4;n++)line(7,-14+3*n,24+Math.sin(n*3)*10,-17+3*n,'#b87353');
   rect(32,-17,8,6,'#d77840');rect(34,-16,4,3,'#fbb45b');
 },f);
 line(340,175,347,191,'#b42332',4);
}
function cat(x,y,t){
 placeAt(x,y,()=>{
   oval(4,15,37,7,'#331e32');oval(6,0,33,18,dark);oval(7,0,30,16,'#da6e34');
   for(let i=0;i<4;i++)rect(5+7*i,-13+i%2*3,3,9,'#8a3430');
   poly([[-31,7],[-33,-23],[-22,-17],[-9,-16],[1,-24],[2,8]],dark);
   poly([[-29,2],[-30,-20],[-22,-13],[-9,-13],[-1,-20],[0,5]],'#fc9c4f');
   oval(-15,1,17,13,'#ffb056');oval(-16,6,11,7,'#ffdfaa');
   for(const u of [-26,-11]){rect(u,0,6,2,dark);dot(u+3,2,dark)}
   rect(-18,4,4,2,'#782536');
   oval(9,12,26,6,'#f29c4a');oval(-15,11+Math.sin(t)*2,10,5,'#ffdb92');
 });
}
function drawStudy(canvas,i,t,done=false){
 const back=room(i);
 const lhs=crewFace(i,false,t%4<.14,done),rhs=crewFace(i,true,(t+.95)%4.4<.14,done);
 useCanvas(canvas);ctx.drawImage(back,0,0);
 randomState=472;
 for(let j=0;j<83;j++){
   const x=243+195*rnd(),y=110+34*rnd();
   if(Math.sin(t*2+j)>.3)rect(x+Math.sin(t+j)*3,y,2+rnd()*5,1,Math.abs(x-335)<24?'#ffebac':'#f49080');
 }
 for(let j=0;j<32;j++){
   const x=244+190*rnd(),y=12+32*rnd();
   if(Math.cos(j+t*1.7)>.66){rect(x,y-1,1,3,shine);rect(x-1,y,3,1,shine)}
 }
 sailboat(308+9*Math.sin(.29*t),128+Math.cos(2*t),'#ed4e33');
 const y=56+12*Math.sin(t*.8);
 poly([[386,56],[294,y-6],[294,y+12]],'#ffdc8626');
 halo(386,56,16,'#ffc6559a');
 lantern(84,64,t);lantern(596,64,t+.4);
 for(const [x,pic,k] of [[188,lhs,0],[492,rhs,1]]){
   const dy=Math.round(Math.sin(t*2+k)*1.2);
   oval(x,137,65,32,'#301c3188');ctx.drawImage(pic,x-55,21+dy);
 }
 rect(0,154,WIDTH,40,'#341d31');
 for(let j=0;j<4;j++){
   rect(0,156+j*10,WIDTH,9,j%2?'#91452e':'#713239');
   for(let n=0;n<160;n++)rect(rnd()*WIDTH,156+j*10+rnd()*7,6+rnd()*39,1,pick(['#5f2e3455','#c0754055']));
 }
 bookStack(14,162);bookStack(594,160);cat(555,159,t);
 ledger();halo(340,165,66,'#ffb63a48');
 placeAt(260,164,()=>{
   rect(-8,-13,16,14,dark);rect(-5,-11,10,7,'#396077');rect(-7,-15,14,3,'#ffbd56');
   line(3,-9,20,-44,'#fff0b4',2);
   for(let j=0;j<13;j++)line(9+j,-21-j*2,17+j,-25-j*2,'#ffe399',2);
 });
 for(let j=0;j<27;j++){
   const s=(j/27+t*.15)%1;
   const x=340+Math.sin(j*68+t)*(58-19*s),y=161-s*46;
   if(Math.sin(t*2+j)>.2)dot(x,y,shine);
 }
}

// Three little landscape engravings for the tidal logbooks.
function engraving(canvas,k){
 useCanvas(canvas);randomState=29+k;
 const paper=['#8acbc4','#feb69a','#d6d570'][k];
 rect(0,0,72,52,paper);oval(50,14,8,8,'#fff1b5');
 for(let j=0;j<26;j++)rect(rnd()*71,rnd()*19,1+rnd()*16,1,'#fff0cf92');
 poly([[0,16],[15,9],[25,20],[38,15],[50,22],[72,12],[72,37],[0,34]],['#478589','#a86256','#769053'][k]);
 if(k<2){
   stripe(22,52,['#327792','#55b8b6','#a4debc'],72);
   for(let j=0;j<48;j++)rect(rnd()*72,22+rnd()*30,rnd()*11,1,pick(['#73dabc','#fff9bcaa','#327f87']));
   if(!k)sailboat(32,39,'#de4a2a');
   else{
     poly([[0,45],[72,23],[72,52],[0,52]],'#fff5ad');
     poly([[0,49],[72,28],[72,52],[0,52]],'#f6bd6c');
     for(const [x,y,s] of [[31,43,1.1],[50,35,.78],[59,46,.63]]){
       placeAt(x,y,()=>{
         ctx.scale(s,s);oval(0,1,11,3,'#bd6339');
         poly([[-12,-8],[-6,-15],[6,-15],[12,-8],[3,2],[-3,2]],'#893a45');
         poly([[-10,-8],[-6,-13],[6,-13],[10,-8],[2,0],[-2,0]],'#f58066');
         for(let j=-2;j<3;j++)line(0,0,j*4,-12+Math.abs(j)*2,'#fff0cf');
       });
     }
   }
 }else{
   rect(0,23,72,29,'#b67838');
   for(let row=0;row<6;row++){
     for(let n=0;n<12;n++){
       const x=n*6+row%2*2,y=28+row*5+Math.round(Math.sin(n*.34)*4);
       line(x,y,x-1,y-7,'#874023');oval(x,y-6,2,4,pick(['#f8ae36','#ffdc5d','#e38b2a']));dot(x,y-8,'#fff4aa',2);
     }
   }
   hut(14,24,'#bb4631');
 }
}
