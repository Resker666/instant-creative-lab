// Sunset harbour, enamel vault, weather vanes and customers. All positions are in source pixels.
const BW=720,BH=204,positions=[64,178,542,656];
const lacquer='#7b2836',brass='#df8032',gold='#ffd673',navy='#1e2040',slate='#37527a';
function mirror(fn){for(const right of [false,true])placeAt(right?BW:0,0,fn,right)}
function coast(){
 const a=surface(BW,BH);useCanvas(a);randomState=213;
 stripe(0,110,['#414e98','#b873a1','#ff9478','#ffbe65','#ffdc93'],BW);
 halo(112,60,89,'#ffb950ff');oval(112,59,26,26,'#fff7b8');
 for(let z=0;z<85;z++){
   const x=rnd()*BW,y=4+rnd()*79;
   rect(x,y,rnd()*55,1,y>39?'#ffe39388':'#ffc3a57d');
 }
 for(const [x,y,r] of [[21,40,21],[182,27,20],[254,50,19],[486,63,28],[680,32,26],[574,44,14]]){
   cloud(x,y,r,'#91508a','#e17d83','#ffba76');
 }
 for(let j=0;j<3;j++){
   let v=0;
   for(let x=0;x<BW;x++){
     v=.84*v+(rnd()-.5)*2;
     const y=65+12*j+9*Math.sin(x*.043+j*2+3)+5*Math.cos(x*.093+j*1.6)+v;
     rect(x,y,1,108-y,['#c8747b','#884771','#534475'][j]);
   }
 }
 mirror(()=>{
   for(let j=0;j<20;j++)hut(13*j,104+rnd()*4,pick(['#5e385c','#3e3659','#783354']));
   for(let j=0;j<9;j++){shoreTree(6+j*5,99,27+rnd()*24);shoreTree(186+8*j,98,20+rnd()*20)}
   for(let j=0;j<36;j++)rect(j*7,105+rnd()*3,7,3,'#432743');
 });
 placeAt(528,9,()=>{ctx.scale(.79,.79);tower()});
 stripe(108,177,['#a96483','#665e93','#296688','#26395c'],BW);
 for(let z=0;z<540;z++){
   const x=rnd()*BW,y=109+rnd()*54;
   rect(x,y,rnd()*19+1,1,pick(['#f8a2728a','#80c6c285','#ffdd926f','#47376395']));
 }
 for(let j=0;j<100;j++)rect(66+rnd()*84,109+rnd()*28,rnd()*24,1,'#ffcb6860');
 rooms.set('coast18',a);return a;
}
function lantern(x,y,t){
 placeAt(x,y,()=>{
   rect(-1,-44,3,39,navy);
   rect(-1,14,3,15,brass);rect(-2,20,5,10,'#be3842');
   oval(0,0,13,17,navy);oval(0,0,11,15,'#d33630');oval(0,-1,8,14,'#ff6724');
   oval(0,-2,5,12,'#ffac2b');rect(-3,-8,6,12,shine);
   for(const v of [-17,13]){
     rect(-7,v,15,5,navy);rect(-6,v+1,13,2,gold);
   }
   for(const v of [-11,8])rect(-9,v,19,1,'#f78729');
   halo(0,0,26+3*Math.sin(t*2),'#ffbd4459');
 });
}
function vault(){
 const a=surface(BW,BH);useCanvas(a);randomState=38;
 rect(247,12,226,179,navy);rect(250,25,220,148,lacquer);
 rect(261,34,198,131,'#542740');rect(278,44,164,118,'#2c2540');
 mirror(()=>{
   // Outer pillars and lattice windows.
   for(let j=0;j<4;j++){
     const x=252+9*j;
     rect(x,48,7,124,'#c24632');rect(x+1,51,2,116,'#e97240');
     for(let i=0;i<9;i++){
       rect(x,53+i*12,7,9,'#5f2541');rect(x+1,54+i*12,5,6,'#ff8941');
       dot(x+2,54+i*12,'#ffe380',2);
     }
   }
   for(const x of [239,285]){
     rect(x,28,20,147,navy);rect(x+2,28,16,145,'#852431');rect(x+3,36,11,128,'#be3e30');
     rect(x+4,50,3,111,'#ff7240');
     for(const y of [49,56,138,151]){
       rect(x-3,y,26,7,navy);rect(x-2,y+1,24,4,brass);rect(x,y+1,13,2,gold);
     }
   }
   // Curved teal tiles, gilded ridge and carved eaves.
   poly([[192,4],[225,17],[280,15],[310,-2],[360,-2],[360,51],[229,51],[204,37]],navy);
   for(let x=197;x<361;x++){
     const y=43-Math.round(27*Math.pow(Math.max(0,250-x)/54,2)),h=31;
     rect(x,y-h,1,h,'#164157');
     for(let j=0;j<3;j++)rect(x,y-11*j-7,1,3,'#246574');
     if((x-196)%13<4){
       line(x,y-6,x+9,y-h,'#277e81',3);line(x,y-6,x+9,y-h,'#7db59a');
     }
     rect(x,y-2,1,4,navy);rect(x,y+1,1,2,'#ffb04e');
     rect(x,y+4,1,2,lacquer);
   }
   for(let j=0;j<12;j++){
     const x=206+13*j,y=40-Math.round(27*Math.pow(Math.max(0,250-x)/54,2));
     oval(x,y,5,5,navy);oval(x,y,3,3,'#387184');dot(x-1,y-1,gold,2);
   }
   line(192,3,206,24,navy,5);line(193,2,207,23,'#eda542',3);
   gem(195,6,shine);
   for(let j=0;j<4;j++){
     rect(237+j*13,46,9,5,brass);rect(238+j*13,46,7,2,shine);
   }
 });
 // Cast brass door recessed into the front of the vault.
 for(const [r,c] of [[71,navy],[68,brass],[65,gold],[63,'#80363b'],[60,navy],[57,slate],[54,'#68939a'],[52,'#1c4962'],[45,navy],[43,'#bd6630'],[40,gold],[38,'#662f35'],[35,'#18304c'],[32,'#146362']]){
   oval(360,96,r,r,c);
 }
 for(let j=0;j<20;j++){
   const ang=TAU*j/20,x=360+49*Math.cos(ang),y=96+49*Math.sin(ang);
   oval(x,y,3,3,navy);oval(x,y-1,2,2,j%5?'#73b8ae':gold);dot(x-1,y-2,shine);
 }
 for(const x of [293,416])for(const y of [65,108]){
   rect(x,y,12,21,navy);rect(x+2,y+2,8,17,'#bb5830');rect(x+3,y+2,3,17,gold);
   rect(x+2,y+6,8,2,navy);rect(x+2,y+14,8,2,navy);
 }
 placeAt(360,95,()=>{ctx.scale(1.17,1.17);shell(0,0)});
 for(let i=-3;i<=3;i++){
   const w=68-Math.abs(i)*2;
   rect(360-w,21+i*3,w*2,4,navy);
   rect(362-w,21+i*3,w*2-4,4,brass);
   rect(365-w,21+i*3,w*2-10,4,'#a32b31');
 }
 for(const x of [310,410])gem(x,22,shine);
 rooms.set('vault',a);return a;
}
function desk(){
 const a=surface(BW,BH);useCanvas(a);randomState=97;
 rect(0,155,BW,49,navy);
 for(let i=0;i<4;i++){
   rect(0,158+10*i,BW,9,'#944533');rect(0,158+10*i,BW,2,'#e88044');
   for(let j=0;j<112;j++)rect(rnd()*BW,161+10*i+rnd()*6,10+rnd()*25,1,pick(['#e8824077','#4e243866']));
 }
 rect(0,192,BW,12,'#571f36');rect(0,196,BW,2,brass);
 mirror(()=>{
   for(let n=0;n<3;n++){
     const x=3+114*n;
     rect(x,146,10,55,navy);rect(x+2,148,6,50,'#ad5737');
     rect(x-2,148,14,5,navy);rect(x-1,148,12,2,gold);gem(x+5,155,shine);
   }
   for(let j=0;j<3;j++){
     const x=246+j*3,y=162-j*10;
     rect(x,y,52,11,navy);rect(x+2,y+2,48,7,['#952a38','#137475','#c9532f'][j]);
     rect(x+14,y+2,34,5,'#edbf7e');rect(x+13,y+2,36,2,'#fff5c8');
     rect(x+6,y+2,3,7,gold);
   }
 });
 rooms.set('counter18',a);return a;
}
function paint(canvas,d,t){
 const bg=rooms.get('coast18')||coast(),house=rooms.get('vault')||vault(),rail=rooms.get('counter18')||desk();
 const heads=people.map(i=>crewFace(i,true,(t+i*1.7)%5<.15,!d.start.deposits[i]));
 useCanvas(canvas);ctx.drawImage(bg,0,0);
 for(let i=0;i<5;i++){
   const x=493+Math.sin(t*.35+i)*25+i*9,y=20+4*i+3*Math.cos(i+t*.7),v=1+2*Math.sin(t*3+i);
   line(x-4,y-v,x,y,navy,2);line(x,y,x+4,y-v,navy,2);
 }
 sailboat(59+26*Math.sin(t*.21),124+2*Math.cos(t),'#f7412b');
 sailboat(665+23*Math.cos(t*.29),126+2*Math.sin(t*1.3),'#35677c');
 ctx.drawImage(house,0,0);
 for(const x of [217,503])lantern(x,59,t+x);
 for(let j=0;j<4;j++){
   const x=positions[j],a=d.start.calls[j],active=a.need||d.start.backlog[j];
   const w=active?94:80;
   ctx.drawImage(heads[j],x-(w-1)/2,160-w+Math.round(1.5*Math.sin(t*2+j)),w,Math.round(1.24*w));
   if(a.run||d.start.backlog[j]){
     const y=53+Math.round(2*Math.cos(t*3+j));
     oval(x,y,11,11,navy);oval(x,y,9,9,'#da362d');
     rect(x-1,y-6,3,7,shine);rect(x-1,y+3,3,3,shine);
   }
 }
 ctx.drawImage(rail,0,0);
 const n=Math.min(24,Math.ceil((d.start.ready+d.income)/3));
 for(let j=0;j<n;j++){
   const x=321+j%6*16,y=163-6*Math.floor(j/6);
   oval(x,y,8,4,navy);oval(x,y-1,7,3,'#d66320');oval(x,y-2,7,2,gold);rect(x-5,y-3,7,1,shine);
 }
 for(let j=0;j<4;j++)if(Math.sin(t*2.7+j*5)>.4)gem(321+26*j,144-4*Math.cos(j),shine);
 halo(360,96,47+4*Math.sin(t),'#ffd57728');
}

function badge(k){
 const a=surface(52,52);useCanvas(a);randomState=122;
 const pile=(x,y,n)=>{
   for(let j=0;j<n;j++){
     const v=y-4*j;oval(x,v,10,5,navy);oval(x,v-1,9,4,'#d46221');oval(x,v-2,9,3,gold);
     rect(x-5,v-4,8,2,'#fff9a9');rect(x+3,v+1,2,2,'#ffc047');
   }
 };
 const deed=(x,y,c)=>{
   rect(x,y,27,36,navy);rect(x+2,y+2,23,32,'#d59556');rect(x+4,y+2,20,30,'#fff0bb');
   rect(x-2,y-2,30,6,navy);rect(x,y,26,2,brass);rect(x+7,y,16,2,shine);
   for(let j=0;j<4;j++)rect(x+7,y+7+4*j,12-4*(j===3),2,'#995035');
   oval(x+18,y+25,6,6,navy);oval(x+18,y+25,5,5,c);dot(x+17,y+23,shine,2);
 };
 if(k===0){
   for(let j=0;j<3;j++){rect(7+5*j,33-j*10,35,12,navy);rect(9+5*j,35-j*10,31,8,j===1?'#de512e':'#138170');rect(14+5*j,35-j*10,24,6,shine)}
   pile(14,40,2);
 }else if(k===1){
   oval(25,41,23,7,navy);oval(25,40,21,5,'#4087b0');rect(9,40,32,2,'#88e9d7');
   placeAt(26,34,()=>{ctx.scale(1.16,1.05);sailboat(0,0,'#ea432e')});pile(37,41,2);
 }else if(k===2){deed(8,9,'#c42f2a');pile(37,41,4)}
 else if(k===3){pile(30,38,7);pile(15,42,4);pile(39,43,2)}
 else if(k===4){deed(13,9,'#0e8886');gem(39,10,'#fff8c0')}
 else if(k===5){deed(18,6,'#0e8886');deed(7,11,'#cf4528')}
 else shell(26,26);
 return a.toDataURL();
}
