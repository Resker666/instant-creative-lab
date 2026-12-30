// Four independent hulls, realigned sails, two weather layers and the shared coffer.
const W=720,H=182,navy='#24233f',cream='#fff3c3',brass='#ffb637',deep='#74313b';
const sails=[['#e53625','#922138','#ff7c39'],['#039c93','#07526c','#42e0bf'],
 ['#8851b1','#522e73','#d883d3'],['#f78916','#ac4033','#ffd348']];
function panorama(storm){
 const a=surface(W,H);useCanvas(a);randomState=512;
 stripe(0,105,storm?['#161b48','#544980','#8682a4','#ffb394']:['#533f9d','#c9699a','#ff9269','#ffd267','#fff7b0'],W);
 const colors=storm?['#25294d','#414372','#6a6693']:['#b25386','#e77389','#ffb676'];
 for(const [x,y,size] of [[31,47,35],[123,22,26],[186,53,21],[254,33,23],[452,31,19],[514,54,24],[612,25,41],[701,44,30]]){
   cloud(x,y,size,...colors);
 }
 if(!storm){
   halo(360,68,125,'#ffde5ad1');oval(360,68,48,48,'#fff29b');oval(360,66,46,46,'#fffbd9');
   for(let j=0;j<140;j++)rect(rnd()*W,rnd()*71,5+rnd()*44,1,'#ffdc9280');
 }else{
   for(let j=0;j<10;j++)cloud(80*j,23,45,...colors);
   for(const x of [144,570]){
     poly([[x,19],[x-17,46],[x-3,43],[x-15,69],[x+5,39],[x-10,42]],'#ffeaaa');
     halo(x-5,44,22,'#ffd9be75');
   }
 }
 for(let k=0;k<3;k++){
   let v=0;
   for(let x=0;x<W;x++){
     v=v*.88+(rnd()-.5)*2;
     const y=76+9*k+10*Math.sin(x*.021+k)+4*Math.cos(x*.078+k*3)+v;
     rect(x,y,1,106-y,storm?['#645786','#484877','#273961'][k]:['#e58177','#a95e80','#654474'][k]);
   }
 }
 for(const flip of [false,true])placeAt(flip?W:0,0,()=>{
   poly([[0,57],[45,73],[87,87],[152,98],[159,110],[0,111]],'#372840');
   for(let i=0;i<7;i++)hut(i*19,82+4*i,pick(['#a33441','#26757b','#cc442a']));
   for(let i=0;i<8;i++)hut(1+19*i,103,pick(['#b93c3b','#257989']));
   for(let i=0;i<18;i++)shoreTree(rnd()*111,95,17+rnd()*33);
   placeAt(-35,9,()=>{ctx.scale(.75,.75);tower()});
   for(let j=0;j<6;j++)rect(16*j,104,78,2,'#443047');
   if(!flip)for(let j=0;j<4;j++)hut(252+16*j,103,'#8a3856');
   else for(let j=0;j<4;j++)shoreTree(247+13*j,105,22+rnd()*18);
 });
 stripe(106,H,storm?['#8c8ab7','#394e83','#152b54']:['#ffc77c','#bd88a3','#406e95','#164874','#116075'],W);
 for(let j=0;j<1600;j++){
   const x=rnd()*W,y=107+rnd()*75;
   rect(x,y,2+rnd()*15,1,pick(['#251e5266','#99f7de91','#ffefba77','#3876ac72']));
 }
 if(!storm)for(let j=0;j<200;j++)rect(252+rnd()*198,108+rnd()*74,3+rnd()*16,1,'#ffe3a085');
 if(storm)rect(0,62,W,46,'#26265463');
 rooms.set('water'+storm,a);return a;
}
function skiff(i,t,hit){
 const [c,shadow,light]=sails[i];
 const bend=Math.round(Math.sin(2*t+i)*2),wave=Math.round(Math.cos(t*3+i)*2);
 // Rigging and a cream jib.
 rect(-4,-98,4,85,navy);rect(-3,-97,1,77,brass);
 for(const x of [-42,50])line(-2,-83,x,-17,navy);
 poly([[2,-76],[12,-57],[33,-27],[4,-31]],navy);
 poly([[4,-69],[11,-55],[30,-29],[5,-33]],cream);
 poly([[4,-51],[12,-51],[24,-34],[4,-39]],light);
 poly([[11,-54],[21,-36],[26,-33],[16,-46]],c);
 poly([[-4,-97],[-21,-100+wave],[-35,-95],[-26,-91],[-36,-84],[-17,-87+wave],[-4,-85]],navy);
 poly([[-5,-95],[-21,-98+wave],[-32,-95],[-23,-91],[-31,-86],[-17,-89+wave],[-5,-87]],hit?'#d82b34':c);
 rect(-17,-95+wave,4,5,cream);dot(-4,-100,goldColor,4);
 // The mainsail is built a scanline at a time.
 for(let j=0;j<=54;j++){
   const y=-84+j,w=Math.round(23+16*Math.sin(j*.046)+j*.26+bend);
   const x=-4-w;
   rect(x,y,w+3,1,navy);
   if(j<2||j>52)continue;
   rect(x+2,y,w-2,1,c);
   rect(x+3,y,5,1,light);
   rect(-10,y,6,1,shadow);
   if(j===9||j===45)rect(x+2,y,w-2,2,cream);
 }
 for(const y of [-84,-30]){rect(-50,y,51,3,navy);rect(-49,y,48,1,'#cb793a')}
 // Four hand-drawn pennant marks: star, waves, mountain, rising sun.
 if(i===0){
   poly([[-25,-70],[-22,-60],[-13,-57],[-22,-54],[-25,-44],[-28,-54],[-37,-57],[-28,-60]],cream);
 }else if(i===1){
   for(let j=0;j<2;j++)for(let x=-36;x<=-15;x++)rect(x,-62+8*j+2*Math.sin(x*.44),1,4,cream);
 }else if(i===2){
   poly([[-39,-48],[-29,-68],[-23,-57],[-19,-63],[-11,-48]],cream);
   poly([[-34,-48],[-29,-58],[-24,-48]],c);
 }else{
   oval(-25,-58,9,9,cream);rect(-38,-57,28,3,c);rect(-35,-51,21,2,cream);
 }
 // Cabin and hull.
 rect(-47,-31,22,16,navy);rect(-44,-29,17,12,'#be6136');rect(-50,-34,26,5,navy);rect(-48,-33,23,2,brass);
 for(let k=0;k<3;k++)rect(-43+5*k,-27,3,5,shine);
 line(37,-17,57,-32,navy,3);line(37,-18,57,-33,brass,1);
 poly([[-57,-23],[-25,-21],[24,-21],[54,-27],[44,-10],[31,-1],[-38,-1],[-52,-11]],navy);
 poly([[-54,-21],[-26,-18],[29,-18],[50,-24],[43,-13],[30,-4],[-38,-4],[-49,-12]],'#994034');
 rect(-45,-14,84,5,'#d5692d');rect(-39,-8,68,3,shadow);
 line(-55,-22,-20,-19,brass,2);rect(-22,-19,51,2,brass);line(28,-19,50,-24,goldColor,2);
 for(let j=0;j<6;j++){
    const x=-36+j*13;
    oval(x,-13,3,3,navy);dot(x-1,-14,cream,2);
 }
 rect(-45,-5,82,2,navy);
 if(hit){
   oval(8,-27,11,11,navy);oval(8,-28,10,10,'#e5392d');rect(7,-35,3,9,cream);dot(7,-24,cream,3);
 }
}
const goldColor='#ffdf65';
function pier(){
 const a=surface(W,H);useCanvas(a);randomState=343;
 placeAt(360,0,()=>{
   for(let j=0;j<6;j++){
     const w=68+j*9,y=126+j*10;
     rect(-w,y,w*2,10,navy);rect(1-w,y+1,w*2-2,8,'#99513b');rect(2-w,y+1,w*2-4,2,'#ef9c53');
     for(let k=0;k<12;k++)rect(-w+14+rnd()*(2*w-36),y+3+5*rnd(),12,1,'#5a2736aa');
   }
   for(const m of [-1,1])for(let k=0;k<2;k++){
     const x=m*(75+22*k),y=122+36*k;
     rect(x-6,y,13,32,navy);rect(x-4,y,9,30,'#a1452f');rect(x-4,y,2,30,brass);
     oval(x,y,6,4,navy);oval(x,y-1,5,3,'#f3ac63');
     for(let j=0;j<3;j++)rect(x-7,y+6+3*j,15,2,'#f1b05f');
     if(!k){rect(x-4,y-10,9,11,navy);rect(x-2,y-9,5,7,brass);rect(x-1,y-9,3,6,cream);halo(x,y-6,17,'#ffb83788')}
   }
   // Bronze lid, rivets and dark lining.
   oval(0,141,70,10,'#4f2534');
   poly([[-55,98],[-61,51],[-51,37],[51,37],[61,51],[55,98]],navy);
   poly([[-53,94],[-58,52],[-49,40],[49,40],[58,52],[53,94]],'#aa482a');
   poly([[-50,90],[-55,52],[-47,42],[47,42],[55,52],[50,90]],goldColor);
   poly([[-46,88],[-51,54],[-45,46],[45,46],[51,54],[46,88]],'#532333');
   rect(-44,51,89,37,'#7e293a');rect(-43,55,87,23,'#61233b');
   rect(-11,31,23,16,navy);rect(-9,33,19,11,brass);rect(-5,36,11,5,deep);
   for(const x of [-41,-22,19,38])dot(x,42,'#ae522a',3);
   for(const m of [-1,1])for(let j=0;j<4;j++)dot(m*(54-j)-1,54+j*8,'#8c3b23',3);
   rect(-56,91,112,53,navy);rect(-53,94,106,47,brass);rect(-50,97,100,40,navy);
   for(let j=0;j<4;j++){rect(-48,98+9*j,96,8,'#146067');rect(-48,98+j*9,96,2,'#3b9889')}
   for(const x of [-44,33]){
     rect(x-2,95,14,46,navy);rect(x,95,10,45,brass);rect(x,95,3,45,goldColor);
     for(let j=0;j<4;j++)dot(x+4,100+11*j,deep,3);
   }
   rect(-60,90,120,11,navy);rect(-58,92,116,6,brass);rect(-58,92,116,2,goldColor);
   for(let j=0;j<11;j++)dot(-52+10*j,94,deep,2);
   shield(0,113,2,1);
 });
 rooms.set('pier',a);return a;
}
function shield(x,y,k,size=1){
 placeAt(x,y,()=>{
   ctx.scale(size,size);
   const shape=[[-20,-15],[0,-21],[20,-15],[18,6],[12,15],[0,23],[-12,15],[-18,6]];
   const draw=(s,c)=>poly(shape.map(([x,y])=>[x*s,y*s]),c);
   draw(1,navy);draw(.91,'#aa5424');draw(.84,goldColor);draw(.73,navy);
   draw(.66,['#697080','#428486','#0d706a','#8c3940'][k]);
   if(k===0){line(-8,8,8,-8,cream,3)}
   if(k===1){poly([[0,-12],[10,-9],[9,3],[4,9],[0,12]],cream)}
   if(k===2){placeAt(0,0,()=>{ctx.scale(.46,.46);shell(0,0)})}
   if(k===3){
     for(let j=0;j<3;j++)rect(-8+j*6,2-j*5,4,5+j*5,cream);
   }
 });
}
function chest(balance,t){
 const layer=rooms.get('pier')||pier();
 ctx.drawImage(layer,0,0);
 if(!balance)return;
 const n=Math.min(balance,28);
 halo(360,79,42+Math.sin(t*2)*4,'#ffbf4494');
 for(let j=0;j<n;j++){
   const row=Math.floor(j/6),x=360+[-9,9,-26,26,-41,41][j%6],y=81-5*row-Math.floor(6-Math.abs(x-360)*.14);
   placeAt(x,y,()=>{ctx.scale(.43,.43);shell(0,0)});
 }
 for(let j=0;j<5;j++)if(Math.sin(3*t+j)>.47)gem(325+j*18,67-3*Math.sin(t+j),cream);
}
function paint(canvas,active,balance,t){
 const storm=active.some(l=>l.hit);
 const bg=rooms.get('water'+storm)||panorama(storm);
 if(!rooms.has('pier'))pier();
 useCanvas(canvas);ctx.drawImage(bg,0,0);
 randomState=624;
 for(let i=0;i<4;i++){
   const l=active[i],x=[81,215,505,639][i]+4*Math.cos(t*.47+i*2);
   const y=(l.far?138:166)+Math.round((storm?4:2)*Math.sin(t*1.8+i*2));
   oval(x,y+2,53,6,'#122c55a6');
   placeAt(x,y,()=>{
     if(l.far)ctx.scale(.90,.9);
     skiff(i,t,!!l.hit);
   },i>=2);
   for(let j=0;j<32;j++)rect(x-56+rnd()*104,y-4+rnd()*10+2*Math.sin(j+t*3),3+8*rnd(),1,pick(['#aaf8ea','#658dc2','#ffffff','#296291']));
 }
 if(storm){
   for(let j=0;j<260;j++){
     const x=(rnd()*W+W-(t*38)%W)%W,y=(rnd()*H+t*86)%H;
     line(x,y,x-3,y+6,'#d4f7ff80');
   }
 }else{
   for(let j=0;j<6;j++){
     const x=243+j*15+7*Math.cos(t*.6),y=23+9*Math.cos(j*2+t*.6),v=Math.sin(t*3+j)*2;
     line(x-4,y-v,x,y,navy);line(x,y,x+4,y-v,navy);
   }
 }
 chest(balance,t);
}
