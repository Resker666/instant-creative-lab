// The islands and sea are cached, the windmill, pennants, boats and claims move independently.
const W=540,H=356,sites=[[111,98],[429,98],[429,277],[111,277]];
const ink='#20314a',cream='#fff1bf',gold='#ffd358';
let atlas;
function tree(x,y,s){
 rect(x-1,y-s,3,s,'#693c36');
 const pine=s>21;
 for(let k=0;k<3;k++){
   const w=(pine?8:7)-k*1.5,v=y-6-k*(s-8)*.33;
   if(pine){
     poly([[x,v-14],[x+w+1,v+2],[x-w-1,v+2]],ink);
     poly([[x,v-13],[x+w,v],[x-w,v]],'#13715f');
     poly([[x,v-13],[x,v-4],[x-w,v]],k===2?'#b2dd72':'#60b05e');
   }else{
     oval(x,v,w+1,6,ink);oval(x,v-1,w,5,'#408b39');oval(x-2,v-3,w-2,3,'#90c747');
   }
 }
}
function palace(x,y,roof,levels){
 for(let h=0;h<levels;h++){
   const r=20-h*4,v=y-15*h;
   rect(x-r,v-19,2*r+1,20,ink);rect(x-r+2,v-18,2*r-3,18,'#bb5532');
   rect(x-r+3,v-16,r+4,16,'#f99b4b');
   for(let j=-1;j<=1;j++){
     const u=x+j*(r-5);
     rect(u-3,v-11,7,11,ink);rect(u-2,v-10,5,6,'#ffdd73');rect(u-1,v-9,2,4,cream);
   }
   for(let j=0;j<3;j++){
     const a=r+6-4*j;
     rect(x-a,v-16-j*4,2*a+1,5,ink);
     rect(x-a+1,v-16-j*4,2*a-1,3,roof);rect(x-a+1,v-17-j*4,2*a-1,1,'#ffb15a');
   }
   for(const m of [-1,1])line(x+m*(r+1),v-14,x+m*(r+9),v-20,ink,2);
 }
 const peak=y-15*(levels-1)-24;
 poly([[x-10,peak],[x,peak-9],[x+10,peak]],ink);
 rect(x-1,peak-14,3,13,ink);dot(x-1,peak-15,gold,3);
}
function mill(){
 poly([[-19,0],[-11,-39],[11,-39],[20,0]],ink);
 poly([[-17,-1],[-10,-39],[8,-39],[18,-1]],'#db8747');
 poly([[-15,-1],[-9,-39],[3,-39],[7,-1]],cream);
 rect(-4,-15,9,15,ink);rect(-2,-13,5,13,'#904032');
 for(const x of [-10,7])rect(x,-24,4,6,ink);
 poly([[-19,-36],[-16,-45],[0,-59],[16,-45],[19,-36]],ink);
 poly([[-16,-38],[-13,-44],[0,-56],[13,-44],[16,-38]],'#ba302f');
 poly([[-16,-38],[-13,-44],[0,-56],[3,-38]],'#ff5633');
}
function rotor(t){
 const v=(ang,r,z)=>[r*Math.cos(ang)-z*Math.sin(ang),r*Math.sin(ang)+z*Math.cos(ang)];
 for(let j=0;j<4;j++){
   const a=t*.46+TAU*j/4+.2,p=(r,z)=>v(a,r,z);
   poly([p(4,-2),p(33,-2),p(33,9),p(8,4)],ink);
   poly([p(5,0),p(31,0),p(31,7),p(8,3)],'#fff2c2');
   for(let k=0;k<3;k++)line(...p(14+6*k,0),...p(14+6*k,4+k),'#c98b55');
   line(0,0,...p(33,-1),ink,2);
 }
 oval(0,0,5,5,ink);oval(0,-1,3,3,'#cc5928');dot(-1,-2,gold,2);
}
function island(i){
 // Reef, breakers, cliffs, sand, grass and a path through the centre.
 oval(0,9,91,33,'#0e738c');oval(0,5,89,33,'#4be4cb');
 for(let j=0;j<150;j++){
   const a=rnd()*TAU,r=77+rnd()*15;
   rect(Math.cos(a)*r,5+Math.sin(a)*r*.38,1+5*rnd(),1,pick(['#92ffdd','#efffd0','#248ca2']));
 }
 const edge=[];
 let drift=0;
 for(let x=-79;x<=79;x++){
   drift=drift*.8+(rnd()-.5)*3;
   const h=Math.sqrt(1-(x/80)**2)*26+drift,y=h+4+2*Math.sin(x*.21+i);
   edge.push([x,h,y]);
   rect(x,-h,1,y+h+6,'#153c51');
   rect(x,-h,1,y+h+4,Math.sin(x*.43)+Math.cos(x*.21)>0?'#854237':'#b45938');
   rect(x,y-3,1,4+(x%3),'#e18243');rect(x,y+6,1,1,'#ffde97');
 }
 for(const [x,h,y] of edge){
   rect(x,-h,1,y+h-3,'#ffcf76');rect(x,-h,1,y+h-7,'#ffea9a');
   if(Math.abs(x)<75)rect(x,-h,1,y+h-11,'#69a33e');
 }
 oval(0,-4,64,19,'#99c640');
 for(let j=0;j<140;j++){
   const x=rnd()*128-64,y=rnd()*26-16;
   rect(x,y,1+rnd()*5,1,pick(['#c8df57','#f6e574','#478835']));
 }
 poly([[-8,1],[5,-3],[20,18],[11,25]],'#ffcf6a');
 for(let j=0;j<12;j++)tree(-58+11*j,-6-rnd()*8,9+rnd()*18);
 for(const x of [-60,-42,31,54]){
   const roof=['#c54230','#bd4734','#653363','#116775'][i];
   hut(x,1+rnd()*6,roof);
 }
 if(i===0){placeAt(-84,-120,tower);hut(-19,9,'#c04134');tree(23,9,15)}
 if(i===1){mill();tree(-23,6,12)}
 if(i===2){for(const x of [-38,-28,32,42])tree(x,7,30+rnd()*13);palace(0,5,'#86407c',3)}
 if(i===3){palace(-4,6,'#167d85',2);hut(24,12,'#bd3626')}
 for(let j=0;j<8;j++){
   const x=-58+rnd()*107,y=8+rnd()*7;
   oval(x,y,4,3,'#37884a');oval(x-1,y-1,3,2,'#9acc42');dot(x-2,y-2,'#ffef5d');
 }
 for(let j=0;j<3;j++){
   const x=29+4*j,y=14+4*j;
   rect(x,y,15,6,ink);rect(x,y,14,4,'#cb713a');rect(x,y,14,1,'#ffcb6c');
   for(const dx of [1,12])rect(x+dx,y-2,2,6,'#703833');
 }
}
function compass(x,y){
 placeAt(x,y,()=>{
   for(const r of [44,41,32]){
     for(let j=0;j<160;j++)dot(r*Math.cos(j*TAU/160),r*Math.sin(j*TAU/160),'#91efce88');
   }
   for(let j=0;j<8;j++){
     const ang=j*TAU/8,v=(r,d)=>[r*Math.cos(ang)-d*Math.sin(ang),r*Math.sin(ang)+d*Math.cos(ang)];
     const r=j%2?25:48;
     poly([v(r,0),v(7,-7),[0,0]],'#85d5be');poly([v(r,0),v(7,7),[0,0]],'#16617b');
   }
   oval(0,0,10,10,ink);oval(0,0,8,8,'#d78039');oval(-1,-1,6,6,gold);oval(-1,-1,4,4,'#0d7285');
 });
}
function paintBase(){
 const a=surface(W,H);useCanvas(a);randomState=1590;
 stripe(0,H,['#178cb6','#15a9b1','#097a9a','#14619a','#118592'],W);
 for(let j=0;j<1750;j++){
   const x=rnd()*W,y=rnd()*H;
   rect(x,y,1+rnd()*12,1,pick(['#0f547d45','#9cf8c949','#7fe9d14c','#11477c43']));
 }
 for(const [x,y] of [[2,16],[18,169],[526,143],[525,337],[239,353],[290,7]]){
   placeAt(x,y,()=>{
     oval(0,0,32,12,'#4fe0ca98');oval(0,0,22,9,'#ffec99');oval(0,-2,18,6,'#7abc42');
     for(let j=0;j<5;j++)tree(-9+j*5,-rnd()*4,10+rnd()*9);
   });
 }
 compass(W/2,H/2);
 sites.forEach(([x,y],i)=>placeAt(x,y,()=>island(i)));
 return a;
}
// Coordinates also position the accessible HTML buttons on the map.
function lane(e,net){
 const cw=e.to===after(e.from),side=cw?e.from:e.to;
 const [x,y,vx,vy,len]=[[270,78,1,0,79],[429,176,0,1,28],[270,258,-1,0,79],[111,176,0,-1,28]][side];
 const shift=net?(cw?-1:1)*(vx?18:46):0;
 return {x:x-vy*shift,y:y+vx*shift,vx:cw?vx:-vx,vy:cw?vy:-vy,len,side,cw};
}
function shipping(e,net,paid,t){
 const {x,y,vx,vy,len}=lane(e,net);
 const missing=paid<e.due,color=missing?'#ff943d':'#ffe692';
 const pt=(r,w=0)=>[x+vx*r-vy*w,y+vy*r+vx*w];
 line(...pt(-len,-2),...pt(len,-2),'#104568',5);
 line(...pt(-len),...pt(len),color,2);
 for(let r=-len+Math.floor(t*17%12);r<len;r+=12)line(...pt(r,-1),...pt(r+4,-1),cream,2);
 for(const v of [-1,1]){
   line(...pt(len-9,v*6),...pt(len),ink,4);
   line(...pt(len-8,v*6),...pt(len),color,2);
 }

}
function paint(canvas,c,d,t){
 if(!atlas)atlas=paintBase();
 useCanvas(canvas);ctx.drawImage(atlas,0,0);
 placeAt(429,56,()=>rotor(t));
 for(let k=0;k<3;k++){
   const x=198+12*k+9*Math.sin(t*.35),y=24+4*Math.cos(k*2+t*.4),z=Math.round(3*Math.sin(k+t*3));
   line(x-4,y-z,x,y,cream);line(x,y,x+4,y-z,cream);
 }
 for(const [x,y,flip] of [[336,148,1],[230,238,-1],[504,120,-1],[196,303,1]]){
   placeAt(x+5*Math.sin(t*.65+x),y+Math.sin(t*1.4+x),()=>{
     ctx.scale(flip*.65,.65);sailboat(0,0,'#f24c37');
   });
 }
 for(const i of ids){
   const [x,y]=sites[i],b=d.banks[i];
   const fx=x+58,fy=y-55;
   rect(fx,fy,2,35,ink);
   const h=Math.round(1.8*Math.sin(t*3+i));
   poly([[fx,fy],[fx+19,fy+3+h],[fx+14,fy+9],[fx+20,fy+16+h],[fx,fy+14]],ink);
   poly([[fx+2,fy+2],[fx+16,fy+4+h],[fx+11,fy+9],[fx+16,fy+14+h],[fx+2,fy+12]],b.failed?'#ed392b':'#12ac80');
   if(b.failed){rect(fx+5,fy+5,2,5,cream);dot(fx+5,fy+11,cream,2)}else dot(fx+5,fy+6,cream,3);
   if(i===c.origin){
     placeAt(x-54,y-52+2*Math.cos(t),()=>{
       for(let j=0;j<5;j++){
         oval(j*7-14,-(j%3)*4,9,8,ink);oval(j*7-14,-(j%3)*4-2,9,7,'#585185');
         oval(j*7-14,-(j%3)*4-5,6,3,'#9897b3');
       }
       poly([[-3,2],[6,2],[1,11],[7,11],[-6,26],[-2,14],[-9,14]],ink);
       poly([[-2,3],[4,3],[-1,12],[4,12],[-4,21],[0,13],[-7,13]],gold);
     });
   }
 }
 for(const e of routes(c.net))shipping(e,c.net,flow(c.net,e.from,e.to,d.banks[e.from].bank),t);
}
