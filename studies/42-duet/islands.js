// The compass and the letters use separate visual vocabularies.
// Windmill and arch are not placed on the same map until the coda.
const peach='#ff956b',salt='#ffedcb',jade='#59dfcd',berry='#a73949';
function shoreSign(e,x,y,s,t){
 scaled(x,y,s,false,()=>{
   if(e){
     // Basalt arch: the opening is real sky and water.
     const rim=[[-73,1],[-65,-14],[-54,-16],[-46,-43],[-35,-60],[-18,-58],[-6,-66],[27,-65],[35,-49],[47,-48],[56,-20],[69,2],[20,0],[26,-17],[20,-37],[2,-42],[-15,-32],[-21,-10],[-16,1]];
     poly(rim,ink);
     poly([[-69,-3],[-52,-14],[-44,-41],[-34,-57],[-14,-55],[-6,-63],[25,-62],[32,-47],[45,-45],[54,-16],[60,-7],[35,-12],[24,-40],[2,-49],[-25,-39],[-31,-12]],'#305372');
     for(const [x,y,l] of [[-42,-38,20],[-30,-53,10],[-2,-60,16],[28,-43,12],[41,-31,25]]){
       poly([[x,y],[x+6,y-3],[x+8,y+l],[x+3,y+l-4]],'#1a3358');
       rect(x-2,y-2,9,2,'#669b9c');
     }
     line(-32,-58,-15,-56,'#9acfb5',2);line(-6,-64,23,-63,'#9acfb5',2);
     pine(12,-60,.6);pine(19,-60,.43);
     rect(-12,-75,7,12,ink);rect(-10,-73,3,5,peach);halo(-9,-71,15,'#ff986b98');
   }else{
     poly([[-81,2],[-64,-10],[-35,-12],[-24,-23],[28,-25],[52,-11],[68,-9],[77,2]],ink);
     poly([[-47,-10],[-24,-22],[30,-22],[45,-9],[11,-15],[-11,-8]],'#386066');
     for(let j=0;j<4;j++)pine(j*26-45,-9,j===1?.54:.8);
     poly([[-22,-18],[-12,-70],[10,-70],[20,-18]],ink);
     poly([[-18,-21],[-10,-68],[8,-68],[17,-21]],'#fbaf79');
     poly([[5,-65],[8,-65],[17,-21],[7,-21]],'#b55049');
     poly([[-18,-63],[0,-84],[17,-63]],ink);poly([[-12,-65],[0,-80],[12,-65]],berry);
     rect(-5,-35,10,16,ink);rect(-6,-51,9,10,ink);rect(-4,-49,5,6,honey);
     for(let i=0;i<4;i++){
       ctx.save();ctx.translate(0,-61);ctx.rotate(i*TAU/4+.39*t+.45);
       rect(-2,-45,4,45,ink);rect(-1,-43,2,36,'#c1815a');
       rect(1,-44,11,32,ink);rect(2,-42,8,28,cream);
       for(let j=0;j<4;j++)rect(2,-39+j*7,9,1,'#bd764e');
       ctx.restore();
     }
     oval(0,-61,6,6,ink);oval(0,-61,4,4,honey);
   }
   for(let i=-6;i<7;i++){
     const u=i*11,v=4*Math.cos(t*1.71+i);
     rect(u-4,v,9,2,jade);rect(u,v+4,8,1,'#effed4ad');rect(u+1,v+9,10,2,'#081735a0');
   }
 });
}
function lantern(x,y,t,s=1){
 scaled(x,y,s,false,()=>{
   const f=Math.cos(t*7)+Math.sin(t*12);
   oval(0,-15,9,13,ink);oval(0,-15,7,11,'#965149');oval(0,-14,5,9,ink);
   rect(-13,-14,27,31,ink);rect(-10,-12,21,25,'#c95137');rect(-8,-10,17,21,honey);
   oval(0,3,5,6,ivory);poly([[-5,4],[f,-9],[6,6]],ivory);
   for(const d of [-1,1])rect(d*10,-10,2,21,coppermine);
   rect(-16,-17,33,6,ink);rect(-13,-16,27,3,brass);
   rect(-16,14,33,6,ink);rect(-12,15,25,2,brass);
   halo(0,0,47+f*2,'#ffbc3b94');halo(0,1,23,'#fff4a497');
 });
}
function rabbit(x,y,s,t,i=0,letter=false){
 scaled(x,y+Math.round(Math.cos(t*2.4)),s,false,()=>{
   const [fur,tone,coat]=[
     ['#fff2d4','#dcaa8a','#287488'],['#dfb193','#af6c5c','#557397'],
     ['#afb6cb','#90859c','#336c70'],['#fff5da','#ebbd8b','#a24a52']
   ][i%4];
   oval(0,51,37,43,ink);oval(0,50,34,39,coat);
   for(const d of [-1,1]){
     ctx.save();ctx.translate(17*d,-17);ctx.rotate(d*(.17+.06*Math.sin(t*2.3+d)));
     oval(0,-26,12,33,ink);oval(0,-25,10,31,fur);
     oval(1,-28,6,20,'#eb887c');oval(1,-24,4,14,'#fdad8d');
     ctx.restore();
   }
   oval(0,2,40,34,ink);oval(-1,1,37,31,tone);oval(-3,0,35,29,fur);
   oval(-6,13,27,15,fur);
   for(const d of [-1,1]){
     const v=d*15-6;
     if((t+.52)%5<.22)line(v-4,2,v+4,2,ink,2);
     else{oval(v,1,4,6,ink);dot(v-3,-3,ivory,3);dot(v+1,4,aqua,2)}
     rect(v+3*d-5,9,10,3,'#fa9277');line(-7,15,-7+d*5,18,ink);line(-7+d*5,18,-7+d*9,14,ink);
   }
   poly([[-12,10],[-2,10],[-7,15]],'#a95460');
   // Little cap, ribbon and wind-blown scarf.
   poly([[-32,-22],[-22,-38],[14,-40],[29,-27],[14,-22],[-13,-21]],ink);
   poly([[-29,-24],[-20,-35],[13,-37],[25,-28],[14,-25]],coat);
   line(-29,-24,19,-28,honey,3);dot(-5,-34,cream,5);
   poly([[14,35],[41,35],[58,23+7*Math.sin(t*3)],[56,36],[63,42],[34,47]],rust);
   poly([[-33,24],[-12,30],[16,29],[33,20],[34,31],[4,40],[-26,36]],berry);
   line(-28,28,-1,34,peach,3);line(-1,34,29,25,peach,3);
   for(const d of [-1,1]){
     oval(27*d,57,14,22,ink);oval(27*d,57,11,19,coat);
     oval(20*d,59,11,10,ink);oval(20*d,58,9,8,fur);
   }
   if(letter){
     rect(-26,42,50,32,ink);rect(-24,44,46,28,ivory);
     line(-22,46,-1,61,brass,2);line(-1,61,20,46,brass,2);oval(-1,60,5,5,rust);
   }else lantern(-4,58,t,.98);
 });
}
function helm(x,y,s,t){
 scaled(x,y,s,false,()=>{
   ctx.rotate(.48*Math.sin(1.45*t));
   for(const [r,c] of [[44,ink],[41,coppermine],[39,brass],[37,'#693335'],[34,ink]]) {
     ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=3;ctx.arc(0,0,r,0,TAU);ctx.stroke();
   }
   for(let j=0;j<8;j++){
     ctx.rotate(TAU/8);
     rect(-3,-57,7,57,ink);rect(-1,-55,3,50,'#bb6440');rect(-1,-55,2,9,honey);
     dot(-1,-41,cream,3);
   }
   oval(0,0,14,14,ink);oval(0,0,11,11,brass);oval(0,0,8,8,coppermine);dot(-3,-3,honey,6);
 });
}
function cutterCat(x,y,s,t){
 scaled(x,y+Math.sin(1.7*t),s,true,()=>{
   keeper(0,0,t);
   poly([[-33,24],[4,31],[30,24],[28,33],[-1,39],[-31,34]],berry);
   poly([[14,30],[39,38],[57,30+7*Math.cos(2*t)],[52,43],[57,51],[29,44]],rust);
   dot(-2,32,honey,5);
 });
 helm(x+5*s,y+73*s,.86*s,t);
}
function railing(t,y,warm){
 const c=warm?'#98423c':'#295074';
 const v=Math.round(Math.cos(t*2.7)*2);
 for(let i=0;i<13;i++){rect(i*40,y+v,7,48,ink);rect(i*40+1,y+v,2,46,c)}
 rect(0,y-5+v,480,10,ink);rect(0,y-3+v,480,4,c);rect(0,y-3+v,480,1,warm?brass:jade);
 rect(0,y+44+v,480,90,ink);
}
function paperShip(x,y,s,t){
 scaled(x,y+3*Math.cos(t*2.7),s,false,()=>{
   ctx.rotate(.11*Math.sin(2.5*t));
   poly([[-30,-16],[0,-6],[32,-15],[19,3],[-17,3]],ink);
   poly([[-26,-13],[0,-4],[29,-12],[17,1],[-16,1]],salt);
   poly([[-14,-7],[0,-23],[13,-7],[1,-3]],brass);
   poly([[0,-23],[13,-7],[1,-3]],ivory);
   poly([[29,-12],[17,1],[-4,1]],'#dc9678');
   rect(-22,4,46,1,aqua);rect(-15,8,28,1,'#ffc686');
 });
}
