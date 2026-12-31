// The four islanders return to a lamplit gallery looking over the bay.
const ink='#201c35',pine='#0d716b',linen='#fff1be',gold='#ffbc53',oak='#87413d';
const pane=new Map(),sprites=new Map();
const accent=['#ffb648','#68e6ce','#89b9ff','#f891ac'];
const voteColor=['#c95530','#604993'];
function gallery(w,h){
 const c=surface(w,h);useCanvas(c);randomState=350;
 const mid=w/2,small=w<500,water=h-69;
 stripe(0,water,['#403272','#9261a5','#f77878','#ffd280'],w);
 halo(mid,water-22,54,'#ffbc54bb');oval(mid,water-22,21,21,'#ffca63');oval(mid,water-22,18,18,linen);
 for(let k=0;k<160;k++)dot(w*rnd(),rnd()*(water-22),pick(['#ffca9a','#fffad8','#e895ad']));
 for(let k=0;k<32;k++){
   const x=w*rnd(),y=12+(water-18)*rnd();
   rect(x,y,6+32*rnd(),1,pick(['#ff9c8685','#ffc46c78','#ffc69970']));
 }
 for(let j=0;j<2;j++){
   for(let x=-20;x<w;x+=24){
     const px=x+26*rnd(),top=water-8-27*rnd()*Math.abs(Math.sin((px-mid)/w*6))+j*8;
     poly([[x-44,water],[px,top],[x+55,water]],j?'#393f67':'#925381');
     poly([[x-44,water],[px,top],[x+4,top+9],[x+13,top+7],[x+2,water]],j?'#695080':'#b76082');
   }
 }
 stripe(water,h,['#d06b89','#526ba1','#2a5273','#162c4a'],w);
 for(let n=0;n<1450;n++){
   const x=w*rnd(),y=water+rnd()*68;
   rect(x,y,1+rnd()*12,1,Math.abs(x-mid)<(y-water)*.75+6?pick(['#ffd277','#ff8e5b']):pick(['#96c7d956','#30316566','#deb9d052']));
 }
 for(const r of [false,true])placeAt(r?w:0,water,()=>{
   const end=mid-(small?29:46);
   for(let x=6;x<end;x+=13){
     const y=-rnd()*7;
     rect(x,y-9,11,12,'#3b3452');rect(x+1,y-8,9,8,'#af575b');
     poly([[x-2,y-9],[x+5,y-16],[x+13,y-9]],'#482d50');
     rect(x+2,y-6,2,4,linen);rect(x+7,y-6,2,4,gold);
   }
   rect(0,1,end+6,4,'#322744');rect(0,1,end+6,1,'#ffac62');
   for(let x=8;x<end;x+=20){rect(x,5,4,4,ink);rect(x,9,6,1,'#ffbf5b')}
   const u=end-2;
   poly([[u-6,1],[u-3,-19],[u+4,-19],[u+6,1]],linen);
   rect(u-4,-10,9,5,'#bc4443');rect(u-5,-24,11,7,ink);
   rect(u-3,-22,7,4,linen);poly([[u-7,-24],[u,-31],[u+7,-24]],'#662f46');
   halo(u,-21,12,'#ffcd6eee');
 },r);
 // Curved arch, brass trim, carved shutters and gilded books.
 for(let x=0;x<w;x++){
   const u=(x-mid)/mid,cap=5+Math.round(Math.pow(Math.abs(u),2)*27+4*Math.cos(u*12));
   rect(x,0,1,cap+4,ink);rect(x,0,1,cap+1,oak);rect(x,cap,1,2,'#eb9a4f');
 }
 for(const r of [false,true])placeAt(r?w:0,0,()=>{
   const shelf=small?22:48;
   rect(0,0,shelf,h,ink);
   for(let j=0;j<4;j++){
     const base=28+j*29;
     for(let x=2;x<shelf-4;x+=6){
       const z=10+Math.floor(rnd()*15);
       rect(x,base-z,5,z,pick(['#aa4e45','#548d85','#674876','#a86f42']));
       rect(x,base-z+3,5,1,'#ffca77');rect(x,base-3,5,1,'#ea9a53');
     }
     rect(0,base,shelf,5,oak);rect(0,base,shelf,1,'#fba354');
   }
   for(const x of [shelf,w*.25]){
     const ww=x===shelf?9:6;
     rect(x-ww,0,ww*2,h,ink);rect(x-ww+2,0,ww*2-4,h,oak);
     rect(x-ww+3,0,2,h,'#d57745');rect(x,0,2,h,'#54233a');
     for(const y of [0,21,water+19]){
       rect(x-ww-4,y,ww*2+8,7,ink);rect(x-ww-3,y+2,ww*2+6,3,gold);
     }
   }
   const x=shelf+8;
   poly([[x,0],[w*.3,0],[x+23,36],[x+7,79],[x,92]],'#302145');
   poly([[x,0],[w*.29,0],[x+19,34],[x,77]],'#125768');
   poly([[x+3,0],[w*.23,0],[x+16,26],[x+4,49]],'#168483');
   line(x,60,x+16,39,'#d79548',3);line(x,60,x+16,39,'#ffdf83');
   for(let j=0;j<5;j++)line(x+4,5+j*5,w*.225-j*10,1,'#0d4b5b',2);
 },r);
 return c;
}
function chamberLamp(x,y,t){
 rect(x-1,0,3,y,ink);dot(x-2,y-6,gold,5);
 poly([[x,y-3],[x-10,y+4],[x-6,y+19],[x,y+24],[x+6,y+19],[x+10,y+4]],ink);
 rect(x-7,y+4,15,3,gold);rect(x-5,y+8,11,10,'#fb763b');
 rect(x-3,y+8,7,9,'#ffda64');rect(x-1,y+9,3,7,linen);rect(x-4,y+18,9,2,gold);
 halo(x,y+13,22+2*Math.sin(t*3+x),'#ffae479e');
}
function emblem(x,y,ship){
 oval(x,y,13,13,ink);oval(x,y,11,11,gold);oval(x,y,9,9,voteColor[ship]);
 if(ship){
   rect(x-6,y-4,13,9,linen);line(x-6,y-4,x,y+1,oak);line(x,y+1,x+6,y-4,oak);dot(x-1,y,oak,3);
 }else{
   for(const [u,v] of [[0,-3],[-4,3],[4,3]]){
     oval(x+u,y+v,4,4,oak);oval(x+u,y+v,3,3,'#ffe29a');dot(x+u-1,y+v-1,'#bd6741',2);
   }
 }
}
function portraitOf(i,expression,blink){
 const key=i+expression+blink;
 if(!sprites.has(key)){
   const a=surface(110,136),context=ctx;
   portrait(a,i,blink?4.41-i*.67:0,expression);
   ctx=context;sprites.set(key,a);
 }
 return sprites.get(key);
}
function drawHall(canvas,t,row,prev){
 const w=canvas.width,h=canvas.height,small=w<500,mid=w/2,desk=h-26;
 if(!pane.has(w))pane.set(w,gallery(w,h));
 useCanvas(canvas);ctx.drawImage(pane.get(w),0,0);
 for(let i=0;i<5;i++){
   const x=mid+Math.sin(t*.71+i)*8,y=27+Math.sin(i*4)*6;
   line(x-3,y,x,y+Math.cos(t*4+i)*2,ink);line(x,y+Math.cos(t*4+i)*2,x+3,y,ink);
 }
 for(const x of [w/4,3*w/4])chamberLamp(x,small?8:17,t);
 // A miniature clipper crosses the window between the two middle seats.
 const sx=mid+Math.sin(t*.17)*14,sy=h-48;
 poly([[sx-13,sy],[sx+14,sy],[sx+10,sy+5],[sx-9,sy+5]],ink);
 rect(sx,sy-21,1,22,ink);poly([[sx-1,sy-19],[sx-1,sy-2],[sx-11,sy-2]],linen);
 poly([[sx+2,sy-14],[sx+2,sy-2],[sx+11,sy-2]],'#ffc064');
 rect(sx-10,sy+7,20,1,linen);
 const bw=small?78:98,bh=small?96:121;
 for(const i of modes){
   const x=Math.round((i+.5)*w/4);
   const exp=prev?(prev.v[i]===prev.y?'happy':'sad'):'calm';
   const a=portraitOf(i,exp,t>0&&(t+i*.53)%4.3<.135);
   ctx.drawImage(a,x-bw/2,desk-bh+9+Math.round(Math.sin(t*2+i)),bw,bh);
 }
 rect(0,desk,w,26,ink);rect(0,desk+2,w,13,'#cd7051');rect(0,desk+3,w,2,'#ffbc60');
 rect(0,desk+12,w,12,oak);rect(0,desk+14,w,2,'#dc8350');rect(0,desk+22,w,2,'#4f263e');
 for(const i of modes){
   const x=(i+.5)*w/4;
   rect(x-24,desk+2,48,9,ink);rect(x-22,desk+3,44,6,'#ffe8b3');
   rect(x-20,desk+6,40,1,'#cf9562');
   emblem(x,desk+9,row.v[i]);
   const p=x+(small?29:44);
   rect(p-5,desk-3,11,10,ink);rect(p-3,desk-1,7,5,'#2f7b89');
   poly([[p,desk],[p+3,desk-14],[p+12,desk-23],[p+8,desk-10]],linen);
   line(p,desk-1,p+9,desk-18,'#cb864e');
 }
 for(const x of [small?8:18,mid,w-(small?8:18)]){
   rect(x-9,desk+4,19,4,ink);rect(x-6,desk+3,13,3,gold);
   rect(x-3,desk-11,7,14,linen);rect(x+1,desk-9,3,12,'#ffb04e');
   oval(x,desk-15,3,5,'#ff9028');oval(x+Math.sin(t*4),desk-15,2,4,'#ffffa0');
   halo(x,desk-15,17+2*Math.sin(6*t+x),'#ffb134a6');
 }
}
