// Five materials and nine inventions, each drawn on a transparent 44px stamp.
const stamps=new Map();
function vessel(x,y,s){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   oval(0,2,14,14,dark);rect(-9,11,18,6,dark);
   oval(0,2,12,13,'#a7442e');rect(-7,12,14,3,'#af512f');
   oval(-2,0,10,11,'#ed7738');oval(-4,-2,7,8,'#ffab4c');
   rect(-7,-3,3,5,'#ffd976');
   rect(-9,-12,18,6,dark);rect(-7,-11,14,6,'#c85930');
   oval(0,-13,10,4,dark);oval(0,-13,9,3,'#ffb659');oval(0,-13,7,2,'#642d2b');
   rect(-11,2,23,5,'#8b392f');rect(-11,3,23,3,'#186269');
   for(let j=-9;j<=10;j+=5)dot(j,3,'#74e0c3',2);
 });
}
function wicker(x,y,s){
 placeAt(x,y,()=>{
   ctx.scale(s,s);
   rect(-12,-8,25,19,dark);oval(0,9,12,5,dark);
   oval(0,8,10,4,'#bc632d');rect(-10,-7,21,17,'#a04e28');
   for(let j=-9;j<=9;j+=3)line(j,-7,j,10,'#ffa848',1);
   for(const z of [-2,3,8])for(let j=-10;j<=10;j++)dot(j,z+Math.round(2*Math.cos(j*.15)),'#ffdb79');
   oval(0,-7,12,5,dark);oval(0,-7,10,4,'#f5be56');oval(0,-7,7,3,'#8d4425');oval(0,-7,4,2,dark);
   line(-11,-7,-4,-15,dark,2);line(9,-7,-3,-15,dark,2);
 });
}
function copperWheel(x,y,r){
 for(const [a,col] of [[1,dark],[.88,'#ffc067'],[.72,'#ae502d'],[.54,'#663233'],[.4,'#ff9640'],[.21,dark]]){
   const d=Math.round(r*a);oval(x,y,d,d,col);
 }
 dot(x-2,y-3,shine,2);
}
function drawItem(id){
 if(stamps.has(id))return stamps.get(id);
 const a=surface(44,44);useCanvas(a);
 const ink='#3f2632',gold='#f7ad47',rope='#fcca5f',teal='#166c75',blue='#5fe5db';
 const bar=(x,y,u,v,col,w=2)=>{
   line(x-1,y-1,u-1,v-1,ink,w+2);line(x,y,u,v,col,w);
 };
 const shape=(points,col)=>{
   poly(points,col);points.forEach(([x,y],j)=>line(x,y,...points[(j+1)%points.length],ink));
 };
 switch(id){
 case 0:
   for(const [x,y] of [[5,26],[15,33],[8,32]]){
     const u=x+18,v=y-23;
     line(x-3,y-3,u-3,v-3,ink,8);
     line(x-2,y-2,u-2,v-2,'#417339',6);line(x-2,y-2,u-2,v-2,'#97bd39',4);
     line(x-2,y-2,u-2,v-2,'#d4e858');
     for(let j=1;j<3;j++){
       const m=x+j*6,n=y-j*8;
       line(m-3,n-3,m+3,n+2,'#29503e',2);line(m-3,n-3,m+3,n+2,'#c6de63');
     }
     oval(x,y,4,4,ink);oval(x,y,3,3,'#ffdb71');oval(x,y,2,2,'#916338');
   }
   shape([[25,21],[34,15],[42,16],[36,21]],'#559e3a');
   shape([[25,21],[32,22],[37,27],[29,26]],'#84ae36');
   break;
 case 1:
   for(let j=0;j<4;j++){
     const y=28-j*5;
     oval(21,y,16,8,ink);oval(21,y,15,7,'#bb622a');oval(20,y-1,14,6,gold);oval(21,y,9,4,'#67322a');
     for(let k=0;k<13;k++){
       const t=k*Math.PI/6.5;
       const x0=21+Math.cos(t)*12,y0=y+Math.sin(t)*5;
       line(x0-1,y0+1,x0+1,y0-1,'#fff0a2');
     }
   }
   bar(7,14,12,32,rope,3);bar(30,16,33,34,rope,3);bar(33,34,40,30,rope,2);break;
 case 2:
   shape([[3,14],[25,5],[41,19],[34,24],[32,34],[9,39]],'#a7442e');
   shape([[4,15],[26,7],[38,18],[16,28],[9,36]],'#f35c36');
   shape([[6,13],[26,5],[37,14],[16,22]],'#fff0c1');
   line(17,9,26,18,'#e2462d',4);
   shape([[14,26],[39,17],[36,29],[10,38]],'#f58349');
   line(19,30,33,24,'#ffdac0',2);
   oval(10,27,8,10,ink);oval(10,27,7,9,'#fff0c1');oval(10,27,5,7,'#e79e53');
   oval(10,27,3,5,'#fff1bd');rect(9,24,3,6,'#784132');break;
 case 3:vessel(22,22,1);break;
 case 4:
   for(const y of [12,6,0]){
     shape([[4,14+y],[28,5+y],[40,13+y],[40,18+y],[16,27+y],[4,20+y]],'#9c392d');
     shape([[4,14+y],[28,5+y],[40,13+y],[16,22+y]],'#f88943');
     line(5,14+y,28,6+y,'#ffcf79',2);line(17,22+y,39,14+y,'#ffb255');
     rect(16,23+y,3,3,'#cf5531');
   }
   gem(33,12,'#ffffbe');break;
 case 5:wicker(21,23,1.2);bar(26,9,36,18,'#ad702d');oval(35,19,4,4,dark);oval(35,18,3,3,'#ed4930');break;
 case 6:
   bar(18,5,18,35,'#985338');bar(5,35,37,35,'#de863c');
   shape([[21,8],[37,29],[21,32]],'#ff5932');
   shape([[15,13],[5,31],[15,31]],'#fff0bf');
   poly([[22,15],[27,17],[34,26],[22,25]],'#fff2c0');
   shape([[17,4],[7,7],[17,10]],'#fa472d');break;
 case 7:
   bar(10,19,10,34,rope);bar(32,16,32,32,rope);
   bar(20,26,20,38,gold,3);bar(20,37,26,34,gold,2);
   copperWheel(21,17,14);rect(8,31,7,5,dark);rect(9,32,5,3,'#f05c35');break;
 case 8:vessel(15,23,.75);bar(15,12,26,9,rope);bar(26,9,32,30,rope);
   shape([[27,33],[37,33],[34,38],[30,38]],teal);oval(32,31,2,3,blue);
   shape([[31,21],[34,13],[41,12],[39,18]],'#749f36');break;
 case 9:
   vessel(22,30,.65);bar(5,9,5,37,gold);bar(36,9,36,37,gold);
   shape([[5,12],[22,17],[37,12],[23,26],[19,26]],'#e55229');
   line(8,14,21,19,shine,2);line(21,19,34,14,shine,2);
   for(const x of [13,23,30])bar(x,5,x-2,9,blue);break;
 case 10:
   bar(8,25,4,37,'#804c34');bar(30,25,34,37,'#804c34');
   oval(21,21,16,12,ink);oval(21,20,14,10,'#b6512d');oval(21,15,19,9,ink);
   oval(21,15,17,7,'#fd9144');oval(21,15,14,5,'#94332b');oval(21,16,12,4,'#69c4c6');
   for(const x of [13,23,29])oval(x,16,3,2,'#fff5d3');
   shape([[15,39],[21,29],[28,39]],'#fb562a');rect(20,35,4,4,shine);break;
 case 11:
   bar(4,5,4,38,'#af582c',4);bar(4,6,31,6,'#cd6635',3);
   bar(7,21,20,8,gold);bar(31,9,31,24,rope);
   copperWheel(30,10,8);wicker(30,30,.72);bar(1,38,17,38,'#a7512a');break;
 case 12:
   bar(21,13,21,37,'#ae542d',4);
   for(let j=0;j<4;j++)placeAt(21,17,()=>{
     ctx.rotate(j*Math.PI/2);
     shape([[0,1],[-2,-14],[4,-14],[7,-10],[0,1]],j%2?'#f65d35':'#ffde84');
   });
   copperWheel(21,17,5);vessel(34,32,.49);bar(4,38,30,38,teal);
   break;
 case 13:
   bar(8,14,8,37,gold);bar(33,14,33,37,gold);bar(7,37,35,37,'#794732',3);
   vessel(21,28,.57);
   shape([[3,10],[21,3],[39,10],[35,14],[7,14]],'#ea562b');
   shape([[6,14],[36,14],[23,20],[19,20]],'#ffb451');
   oval(21,21,2,3,teal);rect(20,20,2,3,blue);gem(34,9,shine);
 }
 stamps.set(id,a);return a;
}
function paintIcons(root=document){
 for(const c of root.querySelectorAll('[data-stamp]')){
   const image=drawItem(Number(c.dataset.stamp));
   const pen=c.getContext('2d');pen.clearRect(0,0,44,44);pen.drawImage(image,0,0);
 }
}
