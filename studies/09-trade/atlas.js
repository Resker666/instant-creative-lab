// Hand-drawn Canvas geometry. The static islands and the sea floor are cached separately.
const {sin,cos,PI}=Math,TAU=PI*2,WIDTH=1180,HEIGHT=812;
let c,seedArt=91,chartCache;
function rand(){seedArt=(Math.imul(seedArt,1664525)+1013904223)>>>0;return seedArt/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)];
function at(x,y,fn,k=1,r=0){
 c.save();c.translate(x,y);c.rotate(r);c.scale(k,k);fn();c.restore();
}
function path(points,col,stroke,width=1,closed=true){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 if(closed)c.closePath();
 if(col){c.fillStyle=col;c.fill()}
 if(stroke){c.lineJoin='round';c.lineCap='round';c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
const line=(x,y,a,b,col,w=1)=>path([[x,y],[a,b]],null,col,w,false);
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,col,r=0){
 c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=col;c.fill();
}
function grad(x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v);
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
function halo(x,y,r,a,b){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);
 oval(x,y,r,r,g);
}
const shadow='#154c514c',ink='#21434b',ivory='#fff4c9';
function boulder(x,y,k){
 at(x,y,()=>{
   oval(3,3,13,5,'#1e6b7c80');
   path([[-10,1],[-7,-7],[0,-12],[7,-8],[11,1],[4,5],[-5,4]],'#50697a');
   path([[-10,1],[-7,-7],[0,-12],[4,-8],[0,-1],[-1,3]],'#9fa393');
   path([[-7,-7],[0,-12],[7,-8],[1,-6]],'#dfc9a0');
   path([[1,-6],[7,-8],[11,1],[3,0],[-1,3]],'#6b8390');
 },k);
}
function pine(x,y,k,type=0){
 const [hi,mid,lo]=[['#8fbb55','#39835d','#17625a'],['#69a862','#256858','#174e49'],['#c5cd5c','#78aa44','#3d8151']][type];
 at(x,y,()=>{
   oval(7,1,17,5,shadow,-.1);rect(-2,-13,4,15,'#704936');
   for(let n=0;n<3;n++){
     const w=17-3.4*n,b=-9-n*11;
     path([[-w,b],[1,b-28],[w,b],[w*.6,b+1],[1,b+6],[-w*.5,b+3]],lo);
     path([[-w,b],[1,b-28],[w*.45,b-3],[0,b],[-w*.28,b+3]],mid);
     path([[-w,b],[1,b-28],[-w*.38,b-2],[-w*.49,b-4]],hi);
   }
 },k);
}
function shrub(x,y,k){
 at(x,y,()=>{
   oval(2,0,12,4,shadow);oval(2,-5,10,7,'#468047');
   for(const [a,b,r] of [[-6,-5,6],[0,-9,6],[6,-7,4]]){
     oval(a,b,r,r,'#77a83c');oval(a-2,b-2,r*.69,r*.62,'#b6d755');
   }
 },k);
}
function box(x,y,k){
 at(x,y,()=>{
   path([[-8,-9],[0,-13],[8,-10],[0,-6]],'#ffd383');
   path([[-8,-9],[0,-6],[0,3],[-8,0]],'#d9823e');
   path([[0,-6],[8,-10],[8,0],[0,3]],'#925037');
   line(-4,-10,4,-8,'#fff1c3',2);line(4,-8,4,1,'#dbae65',2);
 },k);
}
function bridge(x,y,x1,y1){
 const ang=Math.atan2(y1-y,x1-x),n=Math.ceil(Math.hypot(x1-x,y1-y)/7);
 at(x,y,()=>{
   rect(0,-12,7*n,31,'#3b606559');
   rect(0,-13,7*n,26,'#693f2c');
   for(let j=0;j<n;j++){
     rect(j*7,-12,6.32,24,pick(['#cd864c','#e59e55','#eeb266','#df9255']));
     rect(j*7,-11,1.45,23,'#ffdc8a90');
   }
 },1,ang);
 for(let i=0;i<=n;i+=4)for(const end of [-1,1]){
   const a=x+i*7*cos(ang)-end*11*sin(ang),b=y+i*7*sin(ang)+end*11*cos(ang);
   rect(a-2.5,b-7,5,12,'#82452c');oval(a,b-7,2.7,1.9,'#ffd185');
 }
}
function cottage(x,y,k,blue=false){
 at(x,y,()=>{
   const roof=blue?'#287b88':'#d4442d',lite=blue?'#76bcc0':'#ff8147';
   oval(7,3,47,13,shadow);
   path([[-34,-28],[-12,-50],[8,-27],[8,8],[-34,1]],'#fff1bf');
   path([[8,-27],[37,-37],[37,0],[8,8]],'#dba65f');
   path([[-18,-51],[16,-60],[43,-35],[6,-24]],roof);
   for(let i=0;i<7;i++)line(-12+i*5,-51-i*1.22,8+i*5,-25-i*1.42,lite,1.5);
   path([[-39,-26],[-14,-55],[13,-25],[7,-24],[-14,-47],[-34,-23]],roof);
   line(-14,-54,18,-61,lite,3);
   path([[9,-48],[9,-65],[17,-67],[17,-51]],'#a94e37');
   rect(7,-68,12,4,'#ed9e61');
   rect(-24,-20,13,24,'#49615b');rect(-22,-18,9,22,'#28747c');
   oval(-15,-6,1.3,1.3,'#ffe07c');
   for(const [a,b] of [[-4,-17],[15,-20],[26,-23]]){
     rect(a-1,b-1,9,12,'#fff0c0');rect(a,b,7,10,'#294455');
     rect(a,b+5,7,1,ivory);rect(a+3,b,1,10,ivory);
   }
   oval(-14,-32,4,4,'#933e2e');oval(-14,-32,2.7,2.7,'#244456');
   for(let i=0;i<3;i++)line(-25-i*2,4+i*2,-11-i*2,6+i*2,'#ae713e',2);
 },k);
}
function lighthouse(){
 at(-31,-12,()=>{
   oval(13,3,47,11,shadow);
   for(let j=0;j<5;j++){
     const r=28-j*2.65,z=-j*21;
     path([[-r,z],[-r+2.65,z-21],[r-2.65,z-21],[r,z]],j%2?
       grad(-r,0,r,0,'#e55539','#fa6841','#b7362a','#812627'):
       grad(-r,0,r,0,'#ffe4a6','#fff4d7','#fff0c7','#b78066'));
     oval(0,z,r,4.5,j%2?'#df4931':'#fce1ac');
   }
   oval(0,-105,26,7,ink);rect(-24,-110,48,6,ink);
   oval(0,-110,25,6,'#bc7043');
   for(let j=-3;j<4;j++)line(j*8,-110,j*8,-123,ink,1.9);
   line(-24,-123,24,-123,ink,2);
   rect(-15,-137,30,26,'#1e4656');rect(-12,-135,24,22,'#ffc453');
   for(let i of [-7,5])rect(i,-136,2.3,24,'#85462b');
   oval(0,-137,22,5,'#703634');
   path([[-22,-137],[-13,-148],[0,-155],[14,-148],[22,-137]],'#da432b');
   path([[-21,-137],[-13,-148],[0,-155],[-5,-139]],'#ff8e48');
   rect(-1,-167,2,14,ink);oval(0,-166,3.2,3.2,'#ffbb46');
   rect(-11,-21,14,23,ink);oval(-4,-21,7,6,ink);
   for(let j=0;j<2;j++){rect(-6+j*10,-49-j*40,6,12,ink);rect(-4+j*10,-47-j*40,2,7,'#609a9f')}
   line(-27,-3,27,-3,'#a27a55',3);
 },.99);
}
function mill(){
 at(-2,-8,()=>{
   oval(17,4,53,12,shadow);
   path([[-37,1],[-24,-87],[22,-89],[36,1]],grad(-36,0,36,0,'#e3b476','#fff7d7','#ffe7ac','#c68e55'));
   rect(-11,-24,17,26,'#704834');oval(-2.5,-24,8.5,6,'#704834');
   rect(-8,-25,9,27,'#985131');
   for(const x of [-20,17]){rect(x,-52,8,13,ink);rect(x+2,-50,2,6,ivory)}
   path([[-38,-79],[-18,-109],[0,-121],[16,-110],[38,-79]],'#a4322b');
   path([[-38,-79],[-18,-109],[0,-121],[-5,-80]],'#f6743a');
   line(-38,-79,38,-79,'#853526',5);line(0,-122,0,-134,ink,2);
   path([[0,-134],[21,-131],[0,-124]],'#cf3e2b');
 });
}
function sails(t){
 at(-3,-82,()=>{
   for(let j=0;j<4;j++)at(0,0,()=>{
     rect(0,-2,74,5,'#79462d');
     rect(20,-18,53,15,'#fff4cb');rect(20,-19,53,2,'#ac6033');
     for(let i=20;i<=74;i+=8.8)rect(i,-19,1.52,19,'#c4763e');
   },1,j*PI/2+t);
   oval(0,0,8,8,'#874332');oval(-1,-1,5,5,'#feb64f');
 });
}
function observatory(){
 at(-12,-9,()=>{
   oval(14,2,54,12,shadow);
   rect(-41,-54,82,54,grad(-41,0,41,0,'#eabe85','#fff2c6','#ead497','#ae8760'));
   oval(0,0,41,7,'#e6c894');
   for(let i=-2;i<3;i++){
     rect(i*15-5,-39,9,17,'#214453');rect(i*15-4,-37,5,9,'#52a1ad');
   }
   rect(-9,-15,16,20,'#543f3b');
   oval(0,-57,46,11,'#193d4c');
   c.beginPath();c.arc(0,-57,43,PI,TAU);c.fillStyle=grad(-41,0,41,0,'#9edbc6','#38a8a5','#246b81','#225170');c.fill();
   oval(0,-57,43,7,'#288088');
   path([[-18,-58],[-10,-83],[-3,-99],[8,-97],[2,-84],[-4,-58]],'#1f4b62');
   at(-7,-79,()=>{
     rect(-10,-8,68,19,'#183952');rect(-9,-6,60,7,'#355c71');
     for(const i of [1,37,53])rect(i,-10,6,23,'#f6ae43');
     rect(56,-13,13,29,'#ffce71');oval(68,1,4,14,'#9f542f');oval(69,1,3,11,'#16354b');
   },1,-.64);
 });
}
function dockyard(){
 cottage(-64,-10,.82,true);cottage(34,-17,1.11);cottage(99,6,.72,true);
 for(const [u,v,k] of [[-15,-18,1.17],[53,16,.78]]){
   at(u,v,()=>{
     path([[-42,6],[18,6],[43,0],[-14,-4]],"#af713a");
     for(let j=-2;j<=2;j++){rect(j*13,-7,4,13,"#845139");line(j*13,-5,j*13+8,5,"#ba753b",2)}
     oval(0,1,34,7,shadow);rect(-2,-106,4,109,'#793d27');
     line(-34,-20,31,-20,'#904327',4);
     path([[3,-95],[4,-23],[32,-24],[25,-51]],'#fff6d9');
     path([[-5,-90],[-6,-26],[-43,-21],[-30,-49]],'#ffefc2');
     path([[-6,-54],[-6,-46],[-31,-43],[-26,-52]],'#4196a7');
     path([[0,-106],[25,-100],[0,-93]],'#de4932');
     path([[-37,-7],[35,-10],[26,1],[-25,3]],'#764028');
   },k);
 }
}
function ground(p,i){
 const ring=Array.from({length:46},(_,j)=>{
   const a=j*TAU/46,r=.9+.13*rand()+.054*cos(a*5+i);
   return [183*r*cos(a),84*r*sin(a)];
 });
 const edge=(s,z,col,stroke,width)=>path(ring.map(([x,y])=>[x*s,y*s+z]),col,stroke,width);
 // Nested, irregular shoals, a submerged shelf, beaches and exposed cliff faces.
 edge(1.32,15,'#4ecfcf39');edge(1.17,15,'#7eefd660','#8df3dc75',2);
 edge(1.06,13,'#245c7560','#dcffea9e',3);
 edge(1.035,8,'#ce9358');edge(1.027,3,'#ffe0a1');
 edge(.978,4,'#9c6854');
 for(let j=0;j<23;j++){
   const [x,y]=ring[j],[u,v]=ring[j+1];
   path([[x*.91,y*.91-18],[u*.91,v*.91-18],[u*.98,v*.98+4],[x*.98,y*.98+4]],
      pick(['#a76748','#b57e59','#b4784c','#d19360','#c48755']));
 }
 edge(.93,-11,'#a8b742');
 edge(.935,-17,grad(-120,-30,110,60,i===2?'#619951':'#a2c54f',i===1?'#e5d85a':'#b8d651','#85b74c'));
 for(let n=0;n<124;n++){
   const a=rand()*TAU,r=Math.sqrt(rand())*.82;
   oval(cos(a)*r*172,sin(a)*r*80-14,rand()*5+1,1.3,pick(['#fff27988','#64984680','#e7f3af72']));
 }
 for(let j=0;j<19;j++){
   const a=j*TAU/19+.13;
   if(Math.abs(cos(a)*(p.dock[0]-p.x)+sin(a)*(p.dock[1]-p.y)*2)>172&&sin(a)>0)continue;
   boulder(cos(a)*(179+rand()*22),sin(a)*90+7,rand()*.98+.49);
 }
 const d=p.dock[0]>p.x?1:-1;
 const bridgeEnd=[p.dock[0]-p.x-25*d,p.dock[1]-p.y-16];
 const road=[[i===1?49:-43,-22],[2,14],[63*d,22],[105*d,32]];
 path(road,null,'#c49444aa',16,false);path(road,null,'#f6d580',13,false);
 bridge(98*d,30,...bridgeEnd);
 for(let n=0;n<(i===2?25:13);n++){
   const a=PI+.2+rand()*2.76;
   pine(129*cos(a),48*sin(a)-17,(.66+rand()*.74)*(i===2?1.26:1),i===2?n%2:n%3);
 }
 if(i===0){cottage(-102,7,.74);cottage(49,-13,.91);lighthouse()}
 if(i===1){
   for(let r=0;r<4;r++)for(let n=0;n<11;n++){
     const x=-132+n*8+r*3,y=-15+n*2+r*7;
     rect(x,y-8,2,12,'#bc772f');oval(x,y-7,2.55,6,'#ffce48',.24);oval(x,y-10,1.5,4,'#ffed92',.24);
   }
   cottage(83,-17,.85);mill();
 }
 if(i===2){cottage(-81,-14,.7);cottage(62,-13,.81,true);observatory()}
 if(i===3)dockyard();
 for(let j=0;j<12;j++){
   const a=rand()*PI,x=140*cos(a),y=59*sin(a)-14;
   if(Math.abs(x)>53&&x*d>0)continue;
   if(j%3===0)pine(x,y,.54+rand()*.35,j%2);
   else shrub(x,y,.57+rand()*.65);
 }
 for(let j=0;j<13;j++)oval(-39+j*5,49+sin(j)*3,2,2,j%2?'#fff4c6':'#f37545');
}
function cacheAtlas(){
 seedArt=91;
 chartCache=document.createElement('canvas');chartCache.width=(WIDTH+640)*2;chartCache.height=(HEIGHT+640)*2;
 c=chartCache.getContext('2d');c.scale(2,2);c.translate(320,320);
 rect(-500,-500,WIDTH+1000,HEIGHT+1000,grad(100,-60,920,860,'#2b9ebc','#38babc','#2099b4','#137296'));
 for(let i=0;i<370;i++){
   const x=rand()*(WIDTH+640)-320,y=rand()*(HEIGHT+640)-320;
   oval(x,y,rand()*124,rand()*23,pick(['#1294a51a','#98ffeb12','#3183b11c']),-.08);
 }
 for(let i=0;i<3400;i++){
   const x=rand()*(WIDTH+640)-320,y=rand()*(HEIGHT+640)-320,r=rand();
   line(x,y,x+3+11*r,y-.5,pick(['#2a749e48','#bbeada40','#a5f7f040']),1.2+r);
 }
 for(let i=0;i<22;i++){
   const x=rand()*(WIDTH+640)-320,y=rand()*(HEIGHT+640)-320;
   if(x>155&&x<1030)continue;
   oval(x,y,33,11,'#6ae0d984');oval(x,y,23,7,'#93eae183');
   boulder(x,y,1.26);boulder(x+13,y+1,.68);
 }
 for(const [i,p] of ports.entries())at(p.x,p.y,()=>ground(p,i));
}
function worker(x,y,k,j,walk,carry){
 at(x,y,()=>{
   oval(1,0,7,2.5,shadow);
   for(const s of [-1,1]){
     const a=s*(2+walk);
     line(2*s,-7,a,-1,ink,3);
     line(3*s,-13,5*s-walk,-8,'#754730',2.7);
   }
   rect(-4.5,-14,9,9,['#e74d30','#1d7385','#f09126'][j]);
   rect(-4,-13,8,2,ivory);oval(0,-18,5.2,5.7,'#723e28');
   oval(1,-17,4.5,4.5,'#ffbf76');oval(-1,-18,1,1,ink);oval(3,-18,1,1,ink);
   oval(0,-21,6.8,2,ink);oval(0,-23,5.3,3.3,['#e54b26','#178c83','#ffce49'][j]);
   if(carry)box(5,-7,.64);
 },k);
}
function town(w,i,t){
 const p=ports[i],side=i<2?1:-1,n=w.stock[i][i];
 if(i===1)sails(t*.265+.74);
 // Every crate on the quay represents two units, rounded up.
 for(let j=0;j<Math.ceil(n/2);j++){
   const col=j%3,row=Math.floor(j/3);
   box((79+col*13)*side,26+col*2.5-row*9,.86);
 }
 for(let j=0;j<3;j++){
   const task=routine(i,j,w.tick);
   if(task==='安睡')continue;
   const a=.5-.5*cos(t*.66+j*2.1+i),walk=sin(t*6+j);
   let x=lerp(-37,38,a),y=14+8*sin(a*3);
   if(task==='领用物资'){x=(j-1)*17;y=23}
   else if(task==='回家'||task==='开工准备'){x=(j-1)*35;y=8}
   else if(task==='散步'){x=lerp(-62,62,a);y=35+7*cos(6*a)}
   else if(j===1){x=side*(53+a*22);y=28}
   else if(j===2){
     x=side*(52+66*a);y=25+12*a;
     if(i===1||i===2)y+=Math.max(0,a-.69)*137;
   }
   worker(x,y,1,j,task==='领用物资'?0:walk*1.5,j===2&&n>0&&task==='运送物资');
 }
}
function position(w,k,alpha=0){
 const f=w.fleet[k],j=f.job;
 const a=ports[f.at].dock;
 const dest=j?j.loaded?j.to:j.good:f.at,b=ports[dest].dock;
 const d=lengthBetween(f.at,dest);
 const z=j&&d?clamp(j.progress+(j.wait?0:alpha)*speed(w,k)/d):0;
 // Offset the shipping lanes and berths to distinguish boats sharing the same quay.
 const s=k===0?0:k===1?-1:1;
 const x=lerp(a[0],b[0],z),y=lerp(a[1],b[1],z);
 const offset=34*sin(PI*z);
 return [x+s*17+(b[1]-a[1])*offset/(d||1),y+s*22-(b[0]-a[0])*offset/(d||1)];
}
function vessel(k,moving,loaded,flip,t,upgrade){
 const f=fleet[k];
 const light=f.color,dark=f.shade;
 c.save();c.scale(flip?-1:1,1);
 oval(3,6,42,10,'#14567066');oval(-3,13,26,4,'#13556d55');
 if(moving)for(let j=0;j<16;j++){
   const d=(j*17+t*41)%53;
   line(-19-d,6+sin(j*18)*(5+d*.18),-8-d,6+sin(j*18)*(5+d*.18),'#deffef99',2);
 }
 line(-23,13,17,13,'#9bf7ea',2);
 path([[-40,-9],[21,-8],[42,-16],[31,1],[21,9],[-27,7],[-36,2]],'#273d51');
 path([[-38,-9],[26,-10],[42,-16],[33,-3],[20,4],[-28,3]],dark);
 path([[-41,-11],[-6,-6],[42,-16],[33,-7],[-5,-2],[-39,-6]],'#fff1c0');
 path([[-41,-11],[-18,-16],[42,-16],[3,-8]],'#df9051');
 line(-5,-10,-5,-76,'#6e392a',3.2);
 line(-32,-11,-5,-70,'#904322',1.2);
 line(-5,-69,38,-15,'#753d2b',1.2);
 path([[-8,-66],[-26,-48],[-36,-24],[-9,-20]],dark);
 path([[-8,-66],[-20,-42],[-27,-25],[-10,-21]],light);
 path([[-2,-67],[19,-47],[31,-21],[-2,-20],[4,-42]],light);
 path([[-2,-67],[10,-48],[15,-20],[-2,-20],[3,-42]],'#fff1bb80');
 path([[-1,-61],[4,-42],[1,-23],[8,-23],[9,-41]],'#fff7d6');
 path([[-8,-43],[-21,-40],[-23,-35],[-8,-38]],ivory);
 path([[-5,-76],[-29,-72+sin(t*3)*3],[-6,-66]],upgrade?'#ffcb37':ivory);
 line(-36,-22,32,-19,'#844125',2);
 if(loaded)for(let j=0;j<loaded;j++)box(-21+j*14,-10,.91);
 else {rect(-29,-22,15,10,ivory);rect(-31,-23,20,3,dark);rect(-25,-18,7,4,ink)}
 oval(21,-4,3.5,3.5,ivory);oval(21,-4,1.9,1.9,dark);
 c.restore();
}
function drawRoutes(w,t,preview){
 function route(ship,color,width,highlight){
   const f=w.fleet[ship],j=highlight?preview:f.job;
   if(!j)return;
   let points=[position(w,ship)];
   for(const next of j.loaded?[j.to]:[j.good,j.to]){
     const dest=ports[next].dock;
     const last=points.at(-1);
     if(Math.hypot(last[0]-dest[0],last[1]-dest[1])<2)continue;
     const vx=dest[0]-last[0],vy=dest[1]-last[1],d=Math.hypot(vx,vy);
     for(let z=1;z<=24;z++){
       const u=z/24;
       points.push([last[0]+u*vx+sin(u*PI)*vy*30/d,last[1]+u*vy-sin(u*PI)*vx*30/d]);
     }
   }
   c.save();c.setLineDash([4,10]);c.lineDashOffset=-t*7;
   path(points,null,color,width,false);c.restore();
 }
 for(const k of [1,2,0])route(k,k?'#f6ffedc9':'#ffdc6f',k?3.1:4.8,false);
 if(preview&&!w.fleet[0].job)route(0,'#ffe173',4.8,true);
}
function sunlit(w,t){
 const h=hours(w.tick),a=clamp((h-17.5)/2.7)+clamp((7-h)/2.5);
 const dusk=clamp(1-Math.abs(h-18.4)/2);
 if(dusk>0)rect(-500,-500,WIDTH+1000,HEIGHT+1000,'rgba(252,133,60,'+dusk*.21+')');
 if(a>0){
   rect(-500,-500,WIDTH+1000,HEIGHT+1000,'rgba(10,22,73,'+a*.57+')');
   c.save();c.globalAlpha=a;
   for(const [i,p] of ports.entries()){
     for(const [x,y] of [[p.dock[0],p.dock[1]-13],[p.x+44,p.y-26],[p.x-72,p.y-22]]){
       halo(x,y,32,'#ffb322a3','#ffb32200');oval(x,y,3,4,'#ffdf76');
     }
     if(i>=w.fleet.length)continue;
     const [x,y]=position(w,i);
     halo(x,y-25,32,'#ffb32282','#ffb32200');
   }
   const x=201,y=462;
   at(x,y,()=>{
     path([[0,0],[457,-66],[470,66]],grad(0,0,465,0,'#ffe5809c','#ffdf7900'));
   },1,.53*sin(t*.6));
   halo(x,y,60,'#ffd972','#ffb95400');oval(x,y,9,9,'#fff7b5');c.restore();
 }
 if(forecast(w).name==='阵雨'){
   rect(-500,-500,WIDTH+1000,HEIGHT+1000,'#2544713d');
   for(let i=0;i<306;i++){
     const y=(i*233+t*634)%850,x=(i*439+y*.26)%1190;
     line(x,y,x+6,y+19,'#dbf8ff4f',1.35);
   }
 }
}
function ripples(t){
 for(let j=0;j<92;j++){
   const x=16+(j*319.7)%1140,y=28+(j*129.6)%750;
   if(ports.some(p=>((x-p.x)/212)**2+((y-p.y+39)/143)**2<1))continue;
   const d=sin(j*11+t*2)*5;
   line(x+d,y,x+12+d,y,'#bdfff6ad',2);line(x+10+d,y+4,x+14+d,y+4,'#a0fff7ba',1.6);
 }
 for(let i=0;i<8;i++){
   const x=558+sin(t*.13+i*.21)*178+cos(i*2)*104,y=118+cos(t*.15+i*.29)*76+i*4;
   const b=3.7*sin(t*4+i*.9);
   path([[x-9,y-3-b],[x-4,y-4],[x,y],[x+5,y-4],[x+11,y-4-b]],null,'#fbfff2',2.7,false);
 }
}
function paintMap(target,w,t,alpha,preview,projection){
 if(!chartCache)cacheAtlas();
 c=target.getContext('2d');
 const {dx,dy,sx,sy,ratio}=projection;
 c.setTransform(ratio*sx,0,0,ratio*sy,ratio*dx,ratio*dy);
 c.drawImage(chartCache,-320,-320,WIDTH+640,HEIGHT+640);
 ripples(t);
 drawRoutes(w,t,preview);
 for(const [i,p] of ports.entries())at(p.x,p.y,()=>town(w,i,t));
 for(const k of [2,1,0]){
   const [x,y]=position(w,k,alpha),ship=w.fleet[k],j=ship.job;
   const dir=j?ports[j.loaded?j.to:j.good].dock[0]<ports[ship.at].dock[0]:k===2;
   if(k===0){
     oval(x,y+6,53,16,'#ffe17649');
     c.beginPath();c.ellipse(x,y+5,52,16,0,0,TAU);c.strokeStyle='#ffe07d';c.lineWidth=2;c.stroke();
   }
   at(x,y+sin(t*2.43+k)*1.66,()=>vessel(k,j&&!j.wait,j?.loaded?j.n:0,dir,t,!k&&capacity(w,k)===3),k?.88:1.08,sin(t*1.56+k)*.036);
 }
 sunlit(w,t);
}
