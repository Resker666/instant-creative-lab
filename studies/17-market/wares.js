// Small sprites use a 52px transparent canvas. Goods 0..3, tenders 4..6.
const sprites=new Map();
function shell(x,y){
 placeAt(x,y,()=>{
   const hull=[[-17,8],[-22,-6],[-20,-12],[-15,-15],[-10,-16],[-7,-19],[0,-21],[7,-19],[11,-16],[16,-15],[21,-11],[23,-6],[19,5],[9,16],[10,20],[-9,20],[-8,16]];
   const outline=(pts,c)=>pts.forEach(([a,b],j)=>line(a,b,...pts[(j+1)%pts.length],c,1));
   poly(hull,'#ce6242');outline(hull,'#512533');
   for(let j=0;j<8;j++){
     const a=-1.05+j*.294,xy=(r,v)=>[r*Math.sin(v),16-r*Math.cos(v)];
     const edge=xy(34-Math.abs(a)*6,a);
     const w=xy(33-Math.abs(a)*6,a+.108),e=xy(33-Math.abs(a)*6,a-.108);
     poly([[-1,17],e,edge,w,[2,17]],'#ffab78');
     poly([[0,16],e,edge,xy(31-Math.abs(a)*6,a+.059)],'#ffe6ae');
     line(-.5,14,...edge,'#fffbd8',2);
     line(0,15,...w,'#d55541');
   }
   rect(-6,16,14,3,'#f78957');rect(-4,16,9,2,'#ffecc3');
 });
}
function coin(x,y,r){
 oval(x,y+2,r,r,dark);oval(x,y+1,r-1,r,'#9f4326');oval(x,y,r,r,dark);
 oval(x,y,r-1,r-1,'#ffbd38');oval(x,y,r-3,r-3,'#b4531f');
 oval(x,y+1,r-4,r-4,'#ef8220');
 rect(x-4,y-4,9,9,'#ffce60');rect(x-3,y-3,7,7,'#652537');rect(x-2,y-2,5,4,dark);
 for(let j=0;j<8;j++){
   const a=j*TAU/8;
   rect(x+(r-5)*Math.cos(a)-1,y+(r-5)*Math.sin(a)-1,2,2,'#fff28c');
 }
 rect(x-6,y-r+1,10,1,'#fff6ae');
}
function lemon(x,y,r){
 oval(x,y,r,r,dark);oval(x,y,r-1,r-1,'#e7561c');oval(x-1,y-2,r-2,r-3,'#ff9d19');
 oval(x-3,y-3,2,1,'#ffdc4c');dot(x-5,y-4,'#fff6a3',2);
 rect(x-2,y-r+1,4,2,'#79342a');
 poly([[x-1,y-r+2],[x+1,y-r-4],[x+11,y-r-5],[x+8,y-r]],'#275231');
 poly([[x+1,y-r],[x+3,y-r-4],[x+9,y-r-4]],'#87c338');
}
function leaf(x,y,dx,dy,shade){
 const points=[[x,y],[x+dx*.4-dy*.27,y+dy*.4+dx*.27],[x+dx,y+dy],[x+dx*.58+dy*.23,y+dy*.58-dx*.23]];
 poly(points,'#1b543c');
 poly(points.slice(0,3),shade);line(x,y,x+dx*.77,y+dy*.77,'#c4d750');
}
function item(k){
 if(sprites.has(k))return sprites.get(k);
 const a=surface(52,52),prev=ctx;useCanvas(a);
 switch(k){
 case 0:
   poly([[7,7],[21,14],[16,22],[3,25],[9,16]],dark);
   poly([[8,10],[19,15],[15,20],[6,23],[11,16]],'#3691a7');
   poly([[12,19],[19,14],[27,15],[33,9],[37,10],[36,17],[44,24],[48,32],[46,40],[40,43],[29,40],[19,34],[10,23]],dark);
   poly([[14,20],[20,15],[30,18],[41,24],[46,33],[44,39],[34,41],[24,36],[15,28]],'#1e6885');
   poly([[14,20],[22,21],[37,29],[43,38],[37,41],[26,36],[19,32]],'#77ded2');
   poly([[16,25],[28,32],[43,38],[36,41],[25,36]],'#fff3c8');
   poly([[28,30],[36,25],[45,30],[46,37],[42,40],[34,38]],'#e8bd81');
   oval(39,32,3,3,dark);dot(39,30,'#fff',2);
   line(44,37,47,36,dark);line(17,18,24,21,'#baffdd',2);
   poly([[29,27],[19,28],[20,34]],'#163b69');
   for(const x of [21,25,29])dot(x,23+(x-21)*.4,'#fff8b2',2);
   break;
 case 1:lemon(24,16,10);lemon(13,31,11);lemon(34,32,12);break;
 case 2:
   leaf(25,35,16,-30,'#71b535');leaf(27,34,-19,-26,'#4fb554');leaf(26,34,1,-32,'#bada52');
   leaf(19,32,30,-14,'#53a73b');leaf(26,35,-24,-12,'#7bb03b');
   oval(26,32,20,10,dark);
   poly([[6,32],[12,46],[39,46],[47,32]],dark);
   poly([[8,32],[13,44],[38,44],[45,32]],'#a94e2a');
   for(let j=0;j<3;j++)rect(10+j*2,34+j*4,33-j*4,2,'#eca63f');
   for(let j=0;j<6;j++)line(10+j*6,32,15+j*4,45,'#ffcf72');
   oval(26,31,19,6,'#ffcc6d');oval(26,30,16,5,'#27572e');
   for(let j=0;j<10;j++)rect(13+(j*7)%25,27+j%5,5,2,j%2?'#65ab35':'#9dcc3d');
   break;
 case 3:
   oval(37,22,10,10,dark);oval(37,22,8,8,'#cd5932');oval(37,22,5,6,dark);
   oval(23,30,17,17,dark);rect(12,40,23,8,dark);
   oval(23,29,15,16,'#ae3d28');oval(20,27,12,14,'#eb713b');oval(17,24,7,9,'#ffac54');
   rect(13,43,20,2,'#cc5b2c');rect(13,10,20,9,dark);rect(15,11,16,10,'#ca562e');rect(17,13,6,7,'#ffac61');
   oval(23,10,13,5,dark);oval(23,10,12,4,'#ffb954');oval(23,9,9,2,'#642033');
   rect(8,28,31,9,'#733032');rect(8,29,31,7,'#168884');rect(8,29,31,1,'#b1f0ba');
   for(const u of [9,16,23,30]){line(u,34,u+3,31,shine);line(u+3,31,u+6,34,shine)}
   rect(13,22,3,4,'#ffedb8');break;
 case 4:shell(26,26);break;
 case 5:
   for(let j=0;j<4;j++){
     oval(33,38-6*j,14,7,dark);oval(33,37-6*j,13,6,'#c14e23');oval(33,35-6*j,13,5,'#ffaf32');
     rect(22,35-6*j,2,5,'#ffe278');rect(29,36-6*j,3,5,'#ffde5a');
   }
   coin(19,30,15);goldGlint(13,15);break;
 case 6:
   oval(26,32,18,16,dark);oval(26,31,16,15,'#ad6337');oval(23,30,13,14,'#edb04b');
   rect(13,40,26,7,'#794235');rect(14,41,23,3,'#eba146');
   rect(9,20,35,5,'#623028');oval(26,19,18,9,dark);oval(26,19,16,7,'#f3c46d');oval(26,18,14,6,'#a56230');
   oval(26,15,12,7,'#ffdb82');
   for(let j=0;j<47;j++){
     const x=13+j*11%25;
     rect(x,8+Math.abs(x-25)*.4+j*5%9,3,2,j%2?'#fffddc':'#ffd495');
   }
   rect(18,27,17,13,'#a93b2e');rect(26,28,1,11,shine);rect(20,33,13,1,shine);
   line(22,29,30,37,shine);line(22,37,30,29,shine);break;
 }
 ctx=prev;sprites.set(k,a);return a;
}
function goldGlint(x,y){
 rect(x-4,y,9,1,shine);rect(x,y-4,1,9,shine);rect(x-1,y-1,3,3,'#fff');
}
