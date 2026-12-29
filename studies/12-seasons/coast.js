// Illustrated map. Redraw the shoreline only when seasons or construction change.
const MW=1200,MH=860;
const centres=[[287,636],[320,226],[902,236],[885,634]];
const docks=[[509,631],[514,293],[684,310],[669,619]];
const fleet=[
 {color:'#ff8460',shade:'#d7482b'},{color:'#ffc451',shade:'#cb7719'},
 {color:'#5abfb4',shade:'#186776'},{color:'#fff8ca',shade:'#c08a55'}
];
let staticMap,staticKey='';
function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
}
function contour(x,y,w,h,count=62){
 const phase=rand()*6.28;
 return Array.from({length:count},(_,j)=>{
   const a=TAU*j/count,r=1+.047*cos(3*a+phase)+.046*sin(7*a+phase)+rand()*.058;
   return [x+cos(a)*w*r,y+sin(a)*h*r];
 });
}
function ocean(q){
 seedArt=3201;
 rect(0,0,MW,MH,grad(60,0,320,MH,'#55d5cd','#24b9c0','#1c9cbb','#1586a2'));
 for(let n=0;n<39;n++){
   const x=MW*rand(),y=MH*rand(),a=rand()*TAU;
   at(x,y,()=>{
     const shape=contour(0,0,100+rand()*230,28+rand()*65,60);
     path(shape,pick(['#1398b023','#1385b12c','#a1efc916']));
   },1,a*.03);
 }
 for(let j=0;j<1800;j++){
   const x=rand()*MW,y=rand()*MH;
   line(x,y,x+rand()*24+1,y+rand()*1.6-1,pick(['#49ecdc5a','#126d9830','#d0ffec48','#fff6d626']),rand()*2.3+.6);
 }
 for(let j=0;j<130;j++){
   const x=rand()*MW,y=rand()*MH;
   for(let i=0;i<5;i++)oval(x+i*9,y+sin(j+i*.7)*3,rand()*6,1,'#bffff355');
 }
 for(const [x,y,k] of [[-6,381,1.4],[66,431,.6],[1143,415,.88],[1202,374,.94],[633,838,1.2],[1122,102,.5],[134,35,.5],[520,89,.45],[47,731,.5],[1018,832,.34],[767,40,.39],[646,156,.26]]){
   at(x,y,()=>{
     path(contour(0,0,70,29),'#70e5c96c');
     path(contour(0,2,62,23),'#9ef6d6c0','#e7ffe3',2.2);
     path(contour(0,-2,56,20),'#f5cd83','#fff1b8',5);
     path(contour(-5,-7,45,16),'#98c254');
     for(let i=0;i<6;i++)boulder(rand()*80-40,rand()*21-12,rand()*.95+.5);
     pine(-12,-12,.93,1);pine(9,-12,.67,2);shrub(-30,1,.76);
   },k);
 }
 if(q===3)rect(0,0,MW,MH,'#c9ddff35');
}
function orchard(x,y,k,q){
 const colors=[['#ad5652','#f78583','#ffb6ab','#ffdfc8'],['#38653a','#619c3c','#9aca55','#d1e369'],
   ['#a9462a','#dd6630','#fb923a','#ffd65f'],['#548b8d','#98c7bd','#e1f4db','#fffef5']][q];
 at(x,y,()=>{
   oval(9,3,25,8,shadow);line(-2,2,1,-34,'#744530',6);
   line(0,-10,-12,-26,'#704936',3);line(1,-15,14,-27,'#5c4d32',4);
   for(const [a,b,r] of [[5,-32,22],[19,-30,10],[-11,-26,16],[-15,-40,12],[4,-49,15]]){
     oval(a,b,r,r*.94,colors[0]);
     oval(a-1,b-3,r,r*.88,colors[1]);
     oval(a-3,b-6,r*.85,r*.65,colors[2]);
     for(let j=0;j<6;j++)oval(a+(rand()-.6)*r*1.4,b-6+(rand()-.74)*r,2+rand()*2,2.7,colors[3]);
   }
 },k);
}
function field(x,y,k,q){
 at(x,y,()=>{
   path([[-49,-4],[2,-26],[55,-5],[7,22]],'#986444','#fff0b4',3);
   for(let j=0;j<7;j++)for(let i=0;i<8;i++){
     const a=-41+6.5*i+j*7.3,b=-4-i*2.8+j*3.4;
     line(a,b,a+1,b-9,'#a6712d',2.8);
     const col=q===3?'#e5f2d6':q===0?'#eec440':q===1?'#acbf2f':'#da8720';
     oval(a+1,b-7,3.6,6,col,-.3);oval(a,b-10,3,3.4,q===3?'white':'#ffe97b');
   }
   for(const [a,b] of [[-45,-3],[5,21],[52,-5]]){rect(a,b-15,4,17,'#924b23');oval(a+2,b-14,3,2,'#ffe199')}
 },k);
}
function land(p,q){
 const i=p.id,[x,y]=centres[i],side=x>600?-1:1;
 seedArt=4056+i*173;
 const points=contour(0,0,211,105);
 const ring=(a,b,dy,col,stroke,width)=>path(points.map(([u,v])=>[u*a,v*b+dy]),col,stroke,width);
 ring(1.30,1.34,6,'#64e7cc55','#73e0c965',4);
 ring(1.19,1.21,9,'#8aebcba8');
 ring(1.09,1.09,10,'#2fafac','#e3ffe4bc',4);
 ring(1.044,1.01,9,'#d4854b','#fffbd4',3);
 ring(1.035,1.01,5,'#ffda8b');ring(1.005,.99,0,'#fff1b9');
 ring(.96,.91,0,'#905740');
 for(let j=0;j<points.length/2;j++){
   const [u,v]=points[j],[a,b]=points[j+1];
   const face=[[u*.91,v*.9-18],[a*.91,b*.9-18],[a*.96,b*.91],[u*.96,v*.91]];
   path(face,pick(['#b66d42','#b87e4b','#d4945b','#e1a263','#edb86e']),'#ab663e',.8);
   if(rand()<.5)line(u*.94,v*.9-8,u*.96,v*.91-1,'#845540',1.7);
 }
 ring(.933,.906,-13,'#658735');
 const grass=[['#6eae49','#c9d957','#9ec74b'],['#65a83f','#abd451','#80b642'],['#b58f39','#f6c969','#d5b344'],['#8ab4a0','#ecf4dc','#c5dfd3']][q];
 ring(.93,.9,-20,grad(-60,-83,25,52,...grass),'#eff5a887',2);
 for(let n=0;n<180;n++){
   const a=rand()*TAU,r=Math.sqrt(rand())*.91;
   const u=cos(a)*198*r,v=sin(a)*90*r-21;
   oval(u,v,rand()*7,rand()*2,pick(['#f7ffad7d','#51853f52','#ffef9156']));
   if(rand()<.17)for(let j=0;j<3;j++)oval(u+rand()*8,v+rand()*5,1.8,1.6,pick(['#fff9dd','#ffc047','#ff8350']));
 }
 for(let j=0;j<25;j++){
   const a=j*TAU/25+.16;
   if(cos(a)*side>.63)continue;
   boulder(cos(a)*(208+rand()*25),sin(a)*106+7,.4+rand()*.86);
 }
 const dx=docks[i][0]-x,dy=docks[i][1]-y;
 for(const route of [
   [[-115,-26],[-48,-4],[5,20],[80*side,15],[137*side,dy*.58]],
   [[-28,-43],[-12,-14],[5,20],[59,40],[105,43]],
   [[-107,25],[-60,33],[5,20],[85,-20],[122,-34]]
 ]){
   path(route,null,'#b68141aa',14,false);path(route,null,'#ffe197',10,false);
 }
 bridge(122*side,dy*.49,dx,dy);box(dx-33*side,dy-8,1.15);box(dx-60*side,dy-8,.89);
 for(let j=0;j<16;j++){
   const a=PI+.26+j*2.65/16;
   const tx=170*cos(a),ty=70*sin(a)-25;
   if(i===2||j%4===0)pine(tx,ty,(i===2?1.23:.77)+rand()*.62,j%2);
   else if(j%3===0)orchard(tx,ty,.79+rand()*.44,q);
   else shrub(tx,ty,1+rand()*.5);
 }
 for(const [u,v] of [[-166,-21],[-138,10],[154,-40],[165,1],[-101,44],[3,56],[14,54],[126,29]]){
   if(side*u>120&&v<20)continue;
   shrub(u,v,1.1+rand()*.35);
 }
 if(i===0){
   cottage(-101,10,.96,true);cottage(77,-38,.87);
   at(-2,-12,lighthouse,1.02);
   orchard(-124,-14,1.02,q);
 }else if(i===1){
   field(-110,-25,.97,q);field(-65,12,.78,q);
   cottage(78,-14,1);cottage(128,-34,.69,true);
   at(4,-16,mill,1.04);
 }else if(i===2){
   cottage(-95,-8,.82);cottage(110,16,.86,true);
   at(23,-10,observatory,1.04);
   pine(-143,-20,1.23);pine(147,-17,1.48,1);
 }else{
   at(-20,-21,dockyard,1.08);orchard(140,-8,1.05,q);
 }
 for(let j=0;j<p.fields;j++)field(-91+49*j,41+15*j,.56,q);
 for(let j=0;j<p.yard;j++){
   at(41+j*34,38+j*3,()=>{
     for(let b=0;b<4;b++){
       const a=(b%2)*9,z=-Math.floor(b/2)*9;
       line(a-7,z-12,a+3,z-6,'#924d25',10);
       oval(a+4,z-5,5.2,4.8,'#ffc471');oval(a+4,z-5,2,2,'#b36630');
     }
   });
 }
 for(let j=0;j<p.houses;j++)cottage(j?109:-117,28+j*9,.68,!!j);
 for(let n=0;n<4;n++)shrub(-50+n*22,63+sin(n)*8,.65+rand()*.41);
 if(q===3)for(let j=0;j<35;j++)oval(rand()*277-138,rand()*72-30,4,1.7,'#f0ffff94');
}
function shoreline(w){
 const q=season(w.day);
 staticKey=q+'|'+w.ports.map(p=>[p.houses,p.fields,p.yard].join('')).join('.');
 staticMap=surface(MW*1.5,MH*1.5);
 c=staticMap.getContext('2d');c.scale(1.5,1.5);
 ocean(q);
 for(const p of w.ports)at(...centres[p.id],()=>land(p,q));
}
function navigation(x,y,k){
 at(x,y,()=>{
   c.strokeStyle='#064c5b';c.lineWidth=1.8;c.beginPath();c.arc(0,0,37,0,TAU);c.stroke();
   for(let j=0;j<32;j++)at(0,0,()=>line(0,-36,0,j%4?-32:-24,'#084859',1.6),1,TAU*j/32);
   for(let j=0;j<4;j++)at(0,0,()=>{
     path([[0,-48],[8,0],[0,7]],j?'#145164':'#ba4c34','#1e5261',1.6);
     path([[0,-48],[-8,0],[0,7]],'#fff7cc','#1e5261',1.6);
   },1,j*PI/2);
   oval(0,0,6,6,'#fbcd77');
   c.font="bold 20px Georgia";c.fillStyle='#17485a';c.fillText('N',-8,-53);
 },k);
}
function seabird(x,y,k,t){
 const u=sin(t)*10;
 at(x,y,()=>{
   path([[-19,u],[-9,-6+u*.7],[0,1],[9,-6+u*.7],[19,u],[10,-3+u*.75],[0,6],[-10,-3+u*.75]],'#ffffeb','#338987',.7);
 },k);
}
function routePoint(i,j,u,lane){
 const [x,y]=docks[i],[a,b]=docks[j];
 const bow=sin(PI*u);
 return [x+(a-x)*u+bow*((i+j===1?-73:i+j===5?73:0)+lane),
   y+(b-y)*u+bow*((i+j===3?(i===1||j===1?75:-76):24)+lane*.35)];
}
function routes(w,t,f){
 const tracks=[];
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
   const active=w.ships.some(s=>s.from===i&&s.to===j||s.from===j&&s.to===i);
   if(!active&&j-i===2)continue;
   c.save();c.setLineDash(active?[6,12]:[3,13]);c.lineDashOffset=-t*4;
   path(Array.from({length:41},(_,x)=>routePoint(i,j,x/40,0)),null,active?'#fff3bd':'#dafbef92',active?3:2.5,false);
   c.restore();
 }
 // A boat stands for all consignments travelling in one direction that day.
 for(const s of w.ships){
   const other=tracks.find(m=>m.from===s.from&&m.to===s.to);
   if(other){other.qty+=s.qty;other.cost+=s.cost}
   else tracks.push({...s});
 }
 const occupied=[];
 for(const [j,s] of tracks.entries()){
   const u=.10+.80*f;
   const offsets=[0,.16,-.16,.34,-.34,.52,-.52,.68,-.68];
   const options=offsets.map(d=>u+d).filter(d=>d>.08&&d<.92)
     .map(d=>routePoint(s.from,s.to,d,0));
   const [x,y]=options.find(([a,b])=>occupied.every(([X,Y])=>Math.hypot(a-X,b-Y)>63))||options[0];
   occupied.push([x,y]);
   at(x,y+sin(3*t+j)*2,()=>vessel(s.cost?s.from:3,true,Math.min(3,s.qty),docks[s.from][0]>docks[s.to][0],t,!s.cost),.74,sin(2*t+j)*.04);
 }
}
function paint(target,w,t,f){
 const key=season(w.day)+'|'+w.ports.map(p=>[p.houses,p.fields,p.yard].join('')).join('.');
 if(key!==staticKey)shoreline(w);
 c=target.getContext('2d');
 c.setTransform(target.width/MW,0,0,target.height/MH,0,0);
 c.drawImage(staticMap,0,0,MW,MH);
 seedArt=10028;
 for(let j=0;j<340;j++){
   const x=MW*rand()+8*sin(t*.7+j),y=MH*rand();
   if(centres.some(([a,b])=>((x-a)/239)**2+((y-b+22)/147)**2<1))continue;
   const g=cos(t*2.7+j*4);
   if(g>.1)line(x-10*g,y,x+10*g,y,'#f4ffe2bb',2);
   if(g>.9)line(x,y-5,x,y+4,'#fffde9',2);
 }
 for(const p of w.ports){
   const i=p.id,[x,y]=centres[i];
   if(i===1)at(x+4,y-16,()=>sails(t*.59+.68),1.04);
   for(const [j,family] of p.families.entries()){
     const u=t*.27+family.id*2.32;
     const dx=j%2?sin(u)*78+18:cos(u)*84-7;
     const dy=25+sin(u*2)*13+j%3*9;
     worker(x+dx,y+dy,1.03,family.id%3,1.7*cos(8*u),j>=p.work&&j<p.jobs);
   }
 }
 navigation(76,93,.89);
 routes(w,t,f);
 // Red flagship for scale, separate from each village's freight boats.
 at(585+14*sin(t*.12),706+4*cos(t),()=>vessel(0,false,0,false,t,true),1.04,.03*sin(t*1.5));
 for(let j=0;j<6;j++){
   const x=540+sin(.15*t+j*.21)*102+j*9,y=88+cos(.68*t+j)*27;
   seabird(x,y,.68+.16*cos(j),t*4+j);
 }
 for(let j=0;j<3;j++)seabird(83+j*32+sin(.48*t)*22,509+cos(j+t*.24)*29,.63,.4*j+3*t);
 const snowy=season(w.day)===3;
 if(w.weather===2)rect(0,0,MW,MH,'#20345646');
 if(w.weather===3)rect(0,0,MW,MH,'#ffbb5521');
 if(w.weather===1||w.weather===2||snowy)for(let i=0;i<200;i++){
   const v=snowy?44:402,x=(i*489+sin(t+i)*12-t*v*.22%MW+MW)%MW,y=(i*151+t*v)%MH;
   if(snowy)oval(x,y,2,2,'#ffffffcc');else line(x,y,x+3,y-13,'#edf7ff99',1.6);
 }
}
