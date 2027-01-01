// Different shots use a common world coordinate system: west is left.
function panorama(p,t,z,sun){
 sky(z,t,52*p-26,sun,78);waves(t,34*p,169,8);
 cliff(400-36*p,171,1.01+.09*p,t);
 for(let i=0;i<3;i++)pine(461-46*p+i*13,179,1.2+i*.62);
 birds(t,201-15*p,82,.83);
 hull(70+194*p,221,1.08,true,t,1);
 waves(t,67*p,232,3);
}
function towerView(r,p,t){
 sky(r.n%2?1:2,t,57*p-28,118);
 for(let i=0;i<10;i++){
   const x=36+45*i-20*p,y=176+7*Math.sin(i*1.5),s=1.1+.22*Math.sin(i*1.5);
   oval(x,y,22,6,ink);oval(x,y-3,18,5,'#503550');
   const v=r.v[i],u=x+(v?45:-45);
   poly([[x,y-47*s],[u,y-49*s-10],[u,y-43*s]],mist[v]);
   scaled(x,y-5,s,false,()=>fullTower(0,0,v,t));
   for(let j=0;j<7;j++)rect(x-2+Math.cos(j*7+t)*4,y+9+j*4,6,1,beam[v]);
 }
 waves(t,31*p,185,7);
}
function spool(x,y,t){
 for(const [r,c] of [[26,ink],[24,'#d7e8cd'],[22,'#90abbe'],[19,coppermine],[17,'#463047']])oval(x,y,r,r,c);
 for(let i=0;i<3;i++){
   const a=t*2+i*TAU/3;
   line(x-2,y-2,x-2+18*Math.cos(a),y-2+18*Math.sin(a),ivory,5);
 }
 oval(x,y,6,6,ink);dot(x-2,y-2,brass,5);
}
function studioView(r,p,t,kind){
 const tape=kind==='tape',intro=kind==='duty',flipped=r?.ear===0;
 const focus=tape?ease(p):0,side=tape?r.call:r?.ear??1;
 const s=(tape?1.08:1)+p*(tape?.27:.13);
 water(t,flipped?-1:1,intro?0:1);
 cliff(flipped?80:400,174,.78,t,side);
 const center=flipped?314:166;
 // Push gently from the bridge window towards the deck or tape reels.
 const pivot=tape?(flipped?190:290):center;
 scaled(pivot*(1-s),-(tape?149:96)*(s-1),s,false,()=>{
   for(const x of [0,112,343,468]){
     rect(x,0,13,214,ink);rect(x+2,0,7,214,'#703948');rect(x+4,0,2,209,'#c77645');
   }
   rect(0,0,480,17,ink);rect(0,16,480,3,brass);
   for(const x of [14,409]){
     rect(x,64,58,127,ink);rect(x+3,69,52,111,'#284c61');
     for(let j=0;j<6;j++){
       rect(x+8,78+j*14,43,8,'#112940');rect(x+12,80+j*14,17,2,'#125069');
       dot(x+40,80+j*14,Math.sin(j+t*3)>0?brass:aqua,4);
     }
   }
   rect(0,174,480,96,ink);rect(0,177,480,88,'#884644');
   for(let i=0;i<4;i++)rect(0,184+i*21,480,3,'#bf7152');
   scaled(center,96+Math.sin(t*2),1.47,flipped,()=>{
     keeper(0,0,t);poly([[-35,25],[-7,32],[28,26],[23,34],[-3,39],[-27,34]],rust);
     poly([[-17,33],[-1,32],[-22,54],[-27,49]],'#ef4431');
     dot(-3,33,honey,4);
   });
   rect(0,204,480,70,ink);rect(0,206,480,26,'#945249');rect(0,206,480,3,brass);
   const x=flipped?91:231;
   rect(x,99,163,116,ink);rect(x+3,102,157,109,'#bf7154');rect(x+7,106,149,101,metallic);
   for(const u of [x+11,x+147])for(const y of [110,197])dot(u,y,cream,3);
   for(const u of [x+43,x+119])spool(u,138,t*(tape?1:.28));
   line(x+44,161,x+118,161,ink,2);
   rect(x+19,168,125,35,ink);rect(x+22,170,120,22,'#12303b');
   for(let i=0;i<57;i++){
     const a=i*.43-t*8,b=(tape?8:4)*Math.sin(a)*Math.sin(i*.11+t);
     rect(x+25+i*2,181-Math.abs(b),1,Math.abs(b)*2+1,beam[side]);
   }
   for(let j=0;j<13;j++)rect(x+25+j*9,195,7,4,j<8?beam[side]:coppermine);
   if(tape)halo(x+82,172,63,'#ffad491f');
   // Lamps on a ticket punch go dark as actual replay fees are paid.
   const left=flipped?358:26;
   for(let i=0;i<3;i++){
     rect(left+i*30,190,25,24,ink);rect(left+3+i*30,193,19,16,brass);
     rect(left+6+i*30,195,13,11,i<3-(r?.spent??0)?honey:'#63344a');
   }
   if(tape&&focus<.65){
     const u=x+51,dy=4+focus*125;
     rect(u,dy,50,28,ink);rect(u+2,dy+2,46,24,honey);
     for(let i=0;i<8;i++)rect(u+8+i*4,dy+6,2,i%2?13:9,coppermine);
   }
 });
}
function chartView(r,p,t,reveal){
 stripe(0,271,['#61333a','#3b2634','#1f1d2f']);
 for(let i=0;i<16;i++)rect(0,14*i,480,2,'#773e3a');
 scaled(240,131,1+.07*ease(p),false,()=>{
   ctx.rotate(-.035+.04*p);
   rect(-218,-110,441,227,ink);rect(-220,-114,440,225,'#eab978');
   rect(-214,-108,428,213,'#fff1c9');rect(-211,-105,422,207,'#287280');
   for(let i=-7;i<=7;i++)rect(i*28,-105,1,207,'#efffdf32');
   for(let i=-3;i<=3;i++)rect(-211,28*i,422,1,'#efffdf32');
   for(const e of sides)placeAt(e?211:-211,-105,()=>{
     const coast=[[0,0],[165,0],[152,15],[117,31],[71,29],[55,51],[61,91],[89,116],[75,139],[36,168],[12,178],[0,193]];
     for(const [n,c] of [[7,'#7bc1ac'],[4,'#16606f'],[0,'#f5d293'],[-7,'#bb994d'],[-10,'#869053']])
       poly(coast.map(([x,y])=>[x+n*(x>0),y+n*(y>0)]),c);
     for(let j=0;j<6;j++)pine(13+j*6,50+Math.sin(j)*13,.61);
     for(let i=0;i<5;i++){dot(44-i*2,82+i*4,ink,5);dot(45-i*2,83+i*4,beam[e],3)}
     scaled(80,18,.53,false,()=>fullTower(0,0,e,t));
   },!!e);
   const dir=r.go?1:-1,other=r.y?1:-1,k=ease(clamp(p*1.45));
   const path=a=>[dir*(102*a+10*Math.sin(a*5)),74-114*a];
   for(let i=0;i<=k*22;i++){
     const [x,y]=path(i/22);dot(x-1,y-1,cream,3);
   }
   const [x,y]=path(k);oval(x,y,9,9,ink);
   poly([[x+dir*8,y-8],[x+dir*4,y+6],[x-dir*7,y-2]],honey);
   if(reveal&&p>.45){
     const x=other*105,y=-41;
     halo(x,y,34,'#ffec829e');oval(x,y,11,11,ink);
     oval(x,y,8,8,'#ed5538');rect(x-1,y-5,3,10,ivory);rect(x-5,y-1,11,3,ivory);
   }
   const c=0;
   for(let i=0;i<8;i++){
     const a=i*TAU/8;
     line(c,-60,Math.cos(a)*18,-60+Math.sin(a)*18,'#ffeda7');
   }
   oval(c,-60,5,5,honey);
 });
}
function sailView(r,p,t,kind,reveal){
 const east=!!r.go,d=east?1:-1,z=kind==='miss'?3:[1,2,0,1,4,2][r.n%6];
 const running=kind==='search',drift=(p-.5)*d*90;
 sky(z,t,drift,east?349:138);waves(t,drift,167,10);
 cliff((east?80:400)-drift*.83,169,.78,t,r.go);
 const x=east?0:480;
 if(reveal&&r.hit)hull(x+d*(396-ease(p)*51),186,.73,!east,t,.15,true);
 const progress=1-(1-p)**2;
 const start=running?56:74,travel=running?190:138;
 hull(x+d*(start+progress*travel),206+4*Math.sin(t),running?1.37:1.14,east,t,1-.76*p);
 if(reveal&&r.hit){
   const u=x+d*(396-ease(p)*51);
   halo(u,134,39,'#ffdc6382');
   for(let i=0;i<3;i++)dot(u+5*Math.sin(t+i),128-i*7+Math.sin(t*3+i)*2,ivory,2);
 }
 waves(t,drift*1.5,223,4);
 if(z===3)rain(t);else birds(t,196-drift,65,.77);
}
function closing(film,t,p){
 const z={exact:4,above:0,cost:1,below:3,open:2}[film.end.mood];
 sky(z,t,p*60-30,343);
 cliff(101+p*30,177,1.16-.16*p,t);
 waves(t,11*p,168,9);
 hull(373-p*111,201,.82,false,t,.5);
 if(['exact','above'].includes(film.end.mood)){
   hull(443-p*78,198,.63,false,t,.4,true);birds(t,227,64,.8);
 }else if(z===3)rain(t);
}
function type(x,y,v,size,color=ivory,align='left',serif=false,shadow=true){
 ctx.font='bold '+size+'px '+(serif?'"Noto Serif CJK SC","Songti SC",serif':'system-ui,"Noto Sans CJK SC",sans-serif');
 ctx.textAlign=align;
 if(shadow){ctx.fillStyle='#130f25db';ctx.fillText(v,x+2,y+3)}
 ctx.fillStyle=color;ctx.fillText(v,x,y);
}
function titleCard(L){
 const g=ctx.createLinearGradient(0,0,670,0);
 g.addColorStop(0,'#0d132986');g.addColorStop(.62,'#2118357a');g.addColorStop(1,'#16173400');
 rect(0,0,960,290,g);
 for(let i=0;i<90;i++){ctx.globalAlpha=1-i/90;rect(0,290+i,960,1,g)}
 ctx.globalAlpha=1;
 rect(60,85,42,3,honey);
 type(119,95,'北 岬 海 峡    /    搜 救 手 记',22,honey);
 type(55,207,'阿橘的十二夜',85,ivory,'left',true);
 type(61,260,'三张复听券    ·    目标 '+L+' 分',26,ivory);
}
function render(canvas,film,f,captions=true,clean=false){
 f=Math.max(0,Math.min(film.frames-1,Math.floor(f)));
 const s=atFrame(film,f),r=film.record.nights[s.n-1],z=s.kind;
 const p=(f-s.start)/(s.end-s.start-1),t=f/FPS,reveal=isResult(film,s);
 useCanvas(ocean);
 if(z==='title')panorama(p,t,0,313);
 else if(z==='end')closing(film,t,p);
 else if(z==='duty'||z==='bridge'||z==='tape')studioView(r,p,t,z);
 else if(z==='signals')towerView(r,p,t);
 else if(z==='route')chartView(r,p,t,reveal);
 else if(z==='miss'&&p>.56)chartView(r,.68+(p-.56)*.65,t,true);
 else sailView(r,p,t,z,reveal);
 useCanvas(canvas);ctx.scale(canvas.width/WIDTH,canvas.height/HEIGHT);
 ctx.drawImage(ocean,0,0,WIDTH,HEIGHT);
 if(clean)return s;
 if(z==='title')titleCard(film.record.limit);
 if(z==='end'){
   const last=film.record.nights.at(-1);
   rect(0,0,960,540,'#08132a56');
   type(480,164,film.end.name,75,ivory,'center',true);
   type(480,227,`${last.n} 夜　·　找到 ${last.found} 艘　·　复听 ${last.spent} 次`,28,cream,'center');
   type(480,300,last.score+'  /  '+film.record.limit+' 分',46,honey,'center');
 }
 if(r){
   rect(31,25,138,45,'#0e162acf');rect(31,25,5,45,beam[r.go]);
   type(102,57,'第 '+digits2(r.n)+' 夜',25,cream,'center',false,false);
   if(z==='route'||z==='miss'&&p>.56){
     type(256,149,'西 湾',26,ivory,'center');type(698,149,'东 湾',26,ivory,'center');
   }
   if(reveal&&p>.46){
     const col=r.hit?aqua:'#ffb48d';
     rect(690,25,239,45,'#0e162ae8');
     type(810,57,(r.hit?'找到':'扑空')+'   /   '+r.score+' 分',24,col,'center',false,false);
   }
 }
 if(captions&&s.caption){
   const g=ctx.createLinearGradient(0,390,0,540);
   g.addColorStop(0,'#09142900');g.addColorStop(.66,'#071225da');g.addColorStop(1,'#061027fd');
   rect(0,390,960,150,g);
   type(480,501,s.caption,Math.min(34,Math.floor(888/s.caption.length)),ivory,'center',true);
 }
 // Short dip between nights. No fade on the first or final poster frame.
 if(s.index>0&&film.shots[s.index-1].n!==s.n&&f-s.start<3)rect(0,0,960,540,'rgba(9,13,32,'+(.38-(f-s.start)*.17)+')');
 return s;
}
