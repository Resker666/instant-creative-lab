// A flooded treasure deck. The closed scene only receives a lot index, never the value.
const W=720,H=192,ink='#121d37',honey='#ffbc4b',sun='#fff49f',oak='#995036',wine='#632844';
const reefs=['#c44645','#178571','#913f76','#d47728'];
function rock(x,y,w,h,c){
 poly([[x-w,y],[x-w*.8,y-h*.65],[x-w*.32,y-h],[x+w*.48,y-h*.88],[x+w*.84,y-h*.56],[x+w,y]],c);
}
function coral(x,y,s,light,shade,twist=1){
 placeAt(x,y,()=>{
   ctx.scale(s*twist,s);
   for(const [ox,oy,u,v] of [[0,0,0,-18],[0,-16,-5,-24],[-5,-23,-5,-35],
    [-2,-9,9,-16],[9,-15,9,-28],[9,-17,17,-21],[17,-20,17,-28],
    [-2,-5,-15,-14],[-15,-14,-15,-21],[-15,-16,-22,-18],[-22,-18,-22,-25],[0,-16,3,-30]]){
     line(ox-2,oy,u-2,v,shade,5);line(ox-1,oy,u-1,v,light,3);
   }
 });
}
function grass(x,y,size,bright,shade){
 for(let k=0;k<6;k++){
   const h=size*(.3+.7*rnd()),lean=(rnd()-.5)*h*.82;
   for(let j=0;j<h;j++){
     const u=x+lean*j/h+Math.sin(j*.22+k)*3;
     rect(u,y-j,4-j/h*2,2,shade);rect(u,y-j,1,2,bright);
   }
 }
}
function ocean(){
 const a=surface(W,H);useCanvas(a);randomState=521;
 stripe(0,H,['#23d8dd','#1195af','#116184','#124069','#141f46'],W);
 for(let k=0;k<29;k++){
   const x=rnd()*820,v=rnd()*58+7;
   poly([[x,0],[x+v,0],[x-80+v,184],[x-120,184]],pick(['#9efaf31c','#a4f9ed11','#62eff31c']));
 }
 for(let j=0;j<900;j++){
   const x=rnd()*W,y=Math.pow(rnd(),2)*25;
   rect(x,y,2+rnd()*27,1,pick(['#ffffff72','#2588bc66','#077bab52','#a0fff864']));
 }
 for(let k=0;k<2;k++)for(let j=0;j<34;j++){
   const x=rnd()*W,h=rnd()*34+73+k*7+Math.abs(x-360)*.09;
   rock(x,200,25+rnd()*50,h,k?'#163c6570':'#10738d65');
 }
 // Ruined pillars and arch at the edge of the reef.
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   for(const [x,y] of [[21,42],[58,58],[164,93],[197,81]]){
     rect(x-9,y,18,136,'#145077');rect(x-10,y-7,21,10,'#185779');
     rect(x-12,y-7,26,3,'#287e8f');rect(x-5,y+4,3,92,'#1b6080');
     for(let j=0;j<5;j++)rect(x-8,y+8+j*19,16,1,'#153960');
   }
   poly([[0,63],[50,88],[91,113],[135,124],[189,144],[233,144],[260,179],[0,191]],'#132c54');
   for(let j=0;j<25;j++){
     const x=rnd()*211;
     rock(x,183,12+rnd()*34,90-.35*x+rnd()*24,pick(['#14416a','#184873','#163059']));
   }
   for(let j=0;j<15;j++){
     const x=rnd()*197+16,y=94+x*.36;
     coral(x,y,.45+rnd()*.74,'#226290','#123158');
   }
 },flip);
 for(let x=0;x<W;x++){
   const y=156+4*Math.sin(x/38)+Math.cos(x/19)*2;
   rect(x,y,1,H-y,'#26708a');
   rect(x,y,1,7,'#4298a0');
   rect(x,y+9+Math.cos(x/33)*5,1,35,'#1d4f73');
 }
 for(let k=0;k<1500;k++){
   const x=rnd()*W,y=155+rnd()*39;
   rect(x,y,1+rnd()*8,1,pick(['#67cfbf80','#152550a5','#078799a1','#ffda9e62']));
 }
 for(let k=0;k<200;k++)dot(rnd()*W,28+rnd()*124,'#84edff94',1);
 rooms.set('water',a);return a;
}
function foreground(){
 const a=surface(W,H);useCanvas(a);randomState=582;
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   for(let k=0;k<10;k++){
     const x=rnd()*186;
     grass(x,157+x*.16,37+rnd()*37,'#14b599','#146878');
   }
   for(let k=0;k<25;k++){
     const x=rnd()*217;
     rock(x,211,21+rnd()*45,89-.28*x+rnd()*17,pick(['#101f44','#113657','#0f2849']));
   }
   for(const [x,y,s] of [[15,125,1.1],[69,154,.9],[149,178,.72],[208,195,.56]]){
     coral(x,y,s,'#ee654f','#9d3153');coral(x+19,y+12,s*.75,'#ffb146','#aa3550',-1);
   }
   for(let k=0;k<13;k++){
     const x=rnd()*200,y=157+x*.2;
     grass(x,y,25+rnd()*23,'#32bea9','#087387');
   }
   for(let j=0;j<13;j++){
     const x=j*16,y=143+j*4;
     rock(x,207,24+rnd()*17,209-y,ink);
     for(let k=0;k<6;k++)rect(x-6+rnd()*16,y+4+rnd()*9,2+rnd()*6,2,'#1c3a55');
   }
   for(const x of [27,42,104,119,172]){
     const y=Math.round(170+x*.12);
     for(let j=0;j<3;j++){
       const h=10+rnd()*14;
       rect(x+6*j,y-h,6,h,'#68479a');rect(x+6*j,y-h,2,h,'#a866b2');
       oval(x+6*j+2,y-h,4,3,'#d982c0');oval(x+6*j+2,y-h,2,1,'#542f70');
     }
   }
 },flip);
 rooms.set('edge',a);return a;
}
function beam(x,y,u,v,w){
 line(x-w/2,y,u-w/2,v,ink,w+2);line(x-w/2+1,y+1,u-w/2+1,v+1,oak,w-1);
 line(x-w/2+1,y+1,u-w/2+1,v+1,'#d47d3b',2);
}
function wreck(k){
 const a=surface(W,H);useCanvas(a);randomState=686+k*31;
 oval(356,165,183,11,'#0a1a3bab');
 // Masts tilted in opposite directions, torn canvas and slack rigging.
 line(213,114,343,26,ink);line(337,28,513,98,ink);line(387,99,443,55,ink);
 for(let x=277;x<=418;x++){
   const f=(x-277)/141,y=42+Math.sin(Math.PI*f)*23-7*f;
   rect(x,y,1,2,'#253349');
   if(x%17===0)line(x,y,x+4,y+5,ink);
 }
 beam(325,20,372,127,8);beam(460,58,421,125,6);
 beam(270,44,407,22,5);
 const red=reefs[k%4];
 poly([[277,47],[401,27],[420,71],[401,69],[390,53],[389,75],[370,81],[364,74],[340,85],[333,59],[330,79],[311,94],[306,77],[290,89]],ink);
 poly([[281,47],[398,29],[416,68],[402,67],[388,48],[387,73],[370,79],[363,71],[341,82],[332,53],[328,78],[312,90],[305,73],[291,85]],red);
 line(282,51,399,32,'#ffb553',2);line(283,55,398,36,'#ffca75');
 poly([[281,47],[305,45],[320,81],[313,88],[305,73],[291,85]],'#39194760');
 poly([[364,38],[381,34],[387,73],[370,79]],'#29194255');
 line(337,47,362,47,'#f9d989',2);
 poly([[349,41],[356,51],[367,54],[356,58],[352,70],[346,59],[334,56],[346,51]],'#ffe3a6');
 poly([[351,48],[355,55],[351,62],[347,55]],red);
 for(let k=0;k<26;k++){
   const x=273+rnd()*136,y=44-(x-270)*.16;
   rect(x,y,2+rnd()*4,4+rnd()*13,'#185446');rect(x,y,2,6,'#68a453');
 }
 // Stern cabin, gallery windows and collapsed handrails.
 rect(199,83,88,46,ink);rect(202,84,82,31,oak);
 for(let j=0;j<5;j++){
   const x=206+15*j;
   rect(x,86,12,24,ink);rect(x+2,88,8,19,'#15435b');rect(x+3,88,3,15,'#1e7075');
   rect(x+5,87,2,21,ink);rect(x+1,96,10,2,ink);
 }
 poly([[184,70],[256,60],[294,79],[292,87],[193,85]],ink);
 poly([[189,73],[255,63],[287,79],[194,81]],'#704034');
 line(193,78,286,81,'#db9442',2);rect(189,82,105,3,'#c67a35');
 for(let j=0;j<35;j++){
   const x=192+rnd()*91;rect(x,73+rnd()*7,3+rnd()*7,2+rnd()*7,'#245440');
 }
 rect(212,61,5,15,ink);rect(212,47,3,18,ink);
 poly([[215,47],[249,50],[240,54],[257,58],[215,61]],red);
 for(let j=0;j<12;j++){
   const x=285+j*17;
   if(j===3||j===7)continue;
   beam(x,100+Math.round(10*Math.sin(j*.35)),x+4,126,3);
 }
 beam(276,98,332,106,3);beam(437,101,538,80,5);beam(466,99,563,59,4);
 line(561,62,510,122,ink,2);
 // The broken keel and gilt strakes.
 poly([[173,90],[234,104],[296,113],[412,111],[541,80],[518,117],[537,119],[501,140],[452,163],[387,175],[238,165],[210,151]],ink);
 poly([[179,96],[239,109],[299,117],[416,115],[533,86],[512,117],[528,121],[497,137],[451,158],[383,170],[242,160],[214,148]],'#703339');
 poly([[188,107],[290,128],[412,128],[517,101],[501,125],[412,150],[312,151],[207,135]],'#99572f');
 for(const [x,y,u,v] of [[178,94,294,116],[293,116,409,114],[409,114,536,84],[208,135,322,150],[414,146,515,118]]){
   line(x,y,u,v,ink,5);line(x,y+1,u,v+1,'#d18642',3);line(x,y,u,v,'#fbc057');
 }
 for(let i=0;i<10;i++){
   const x=224+i*30,y=Math.round(132-16*Math.pow((x-351)/136,2));
   oval(x,y,8,8,ink);oval(x,y,6,6,'#e8a646');oval(x,y,5,5,'#142846');dot(x-2,y-3,'#2c7493',3);
 }
 for(const [x,y] of [[255,145],[460,139],[205,114],[514,98]]){
   poly([[x,y],[x+10,y+6],[x+6,y+9],[x+19,y+14],[x+3,y+11],[x+5,y+7]],ink);
 }
 for(let i=0;i<90;i++){
   const x=188+rnd()*330,y=111+6*Math.sin(x/36)-Math.abs(x-355)*.058;
   if(i%2)rect(x,y,3,rnd()*17,'#1e6150');
 }
 for(let i=0;i<32;i++){
   const x=180+rnd()*340;
   rock(x,170,14+rnd()*15,6+rnd()*9,ink);
   grass(x,169,12+rnd()*14,'#339979','#0b575e');
 }
 coral(272,167,.91,'#e94d54','#813052');coral(451,157,.66,'#dd8278','#843359');
 rooms.set('boat'+k,a);return a;
}
function sub(x,y,t){
 placeAt(x,y,()=>{
   const wave=Math.round(5*Math.sin(5*t));
   rect(-60,-4,29,9,ink);rect(-56,-3,5,6,honey);
   for(const s of [-1,1])oval(-57,s*(6+wave),4,6+wave,'#ef7630');
   rect(-10,-31,16,19,ink);rect(-7,-28,10,8,honey);rect(-4,-37,5,10,ink);rect(-6,-38,13,6,ink);dot(4,-37,'#ec8054',4);
   oval(-6,0,39,24,ink);oval(-6,-1,36,20,'#d0652e');oval(-5,-5,34,15,honey);
   rect(-37,-2,61,5,'#f48531');rect(-25,-17,27,3,'#fff798');
   for(const x of [-29,-21,-13]){dot(x,0,ink,3);dot(x,1,honey)}
   oval(10,-1,21,21,ink);oval(10,-1,18,18,'#eba14c');oval(10,-1,15,15,ink);
   oval(10,-1,13,13,'#107087');oval(8,-4,10,9,'#3bbfc1');oval(5,-7,4,3,'#e6ffee');
   rect(-28,19,6,6,ink);rect(11,17,6,7,ink);rect(-34,24,57,4,ink);
   rect(29,4,9,10,ink);rect(34,5,5,7,sun);
   halo(38,8,21,'#fff086ae');
 });
}
function chest(value,t){
 const open=value!==null;
 placeAt(358,166,()=>{
   oval(0,0,66,7,'#09192abc');
   if(open){
     rect(-43,-71,86,44,ink);rect(-39,-68,78,39,honey);rect(-35,-64,70,35,'#682234');
     halo(0,-43,70,'#ffbf39dc');halo(0,-45,47,'#fff086cc');
     for(let i=0;i<value;i++){
       const x=(i%8)*10-36,y=-32-6*Math.floor(i/8)+Math.round(2*Math.cos(i));
       oval(x,y,6,5,'#bd5015');oval(x,y-2,6,4,honey);oval(x,y-3,5,2,sun);
     }
     for(let k=0;k<7;k++)gem(-43+k*14,-42-15*Math.sin(2*t+k*3),sun);
   }else{
     oval(0,-31,43,21,ink);oval(0,-31,39,17,'#9d4e32');
     rect(-43,-37,86,9,ink);rect(-39,-38,78,9,'#b76630');rect(-34,-44,68,6,'#d88439');
   }
   rect(-43,-31,86,32,ink);rect(-40,-28,80,25,oak);
   for(let j=0;j<3;j++)rect(-38,-25+j*8,76,2,'#65283a');
   for(const x of [-32,23]){
     rect(x-2,open?-30:-47,13,open?29:46,ink);rect(x,open?-30:-45,9,open?27:42,honey);
     for(let j=0;j<3;j++)dot(x+3,-24+9*j,oak,3);
   }
   rect(-43,-35,86,10,ink);rect(-42,-32,84,5,honey);rect(-40,-32,80,2,sun);
   rect(-11,-34,22,19,ink);rect(-8,-31,16,13,'#f9982b');rect(-7,-30,14,9,honey);
   oval(0,-26,3,3,ink);rect(-1,-26,3,7,ink);
   if(!open)gem(34,-35,Math.sin(2*t)>.4?milkColor:honey);
 });
}
const milkColor='#ffffde';
function fish(x,y,s,col,flip){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   poly([[-6,0],[-13,-5],[-12,5]],col);oval(0,0,8,4,col);
   rect(-2,-4,2,8,milkColor);dot(4,-1,ink,2);
 },flip);
}
function paint(canvas,k,value,t){
 const bg=rooms.get('water')||ocean(),ship=rooms.get('boat'+k)||wreck(k),edge=rooms.get('edge')||foreground();
 useCanvas(canvas);ctx.drawImage(bg,0,0);
 for(let j=0;j<4;j++){
   const x=356+75*j+Math.round(8*Math.cos(t*.45+j));
   poly([[x,0],[x+11,0],[x-80,117],[x-123,117]],'#d6ffff0d');
 }
 randomState=259;
 for(let j=0;j<19;j++){
   const x=456+rnd()*217+9*Math.sin(.8*t+j),y=35+rnd()*48+3*Math.cos(t+j);
   fish(x,y,.34+rnd()*.4,j%3?'#1a536e':'#f2bb67',true);
 }
 ctx.drawImage(ship,0,0);
 const x=129+Math.round(6*Math.cos(t*.57)),y=71+Math.round(3*Math.sin(t*1.2));
 poly([[x+33,y+7],[395,121],[337,173],[x+32,y+11]],'#fff69a39');
 sub(x,y,t);
 for(let j=0;j<50;j++){
   const u=(j%2?65:534)+rnd()*55+3*Math.cos(j+t),v=135-(rnd()*122+t*12)%129;
   const r=1+Math.round(rnd()*2);
   oval(u,v,r,r,'#c4ffff85');oval(u,v,r-1,r-1,'#186795');dot(u-1,v-1,milkColor);
 }
 chest(value,t);
 for(let j=0;j<7;j++)fish(590+j*14+Math.round(17*Math.cos(.55*t)),105+10*Math.cos(j*1.7)+3*Math.sin(j+t*1.6),.7+.17*(j%3),j%2?'#ff9450':'#ffd054',true);
 ctx.drawImage(edge,0,0);
}
