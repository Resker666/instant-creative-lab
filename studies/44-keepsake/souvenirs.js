// Cut paper, the punched ticket, and a map of the two bays.
function ticket(x,y,size,angle,stamp=true){
 scaled(x,y,size,false,()=>{
   ctx.rotate(angle);
   rect(-43,-22,86,46,ink);rect(-41,-20,82,40,'#ffe6a4');
   rect(-38,-17,76,34,coppermine);rect(-37,-16,74,32,'#ffedbd');
   for(let j=-4;j<=4;j++)rect(20,4*j,1,2,coppermine);
   for(const d of [-1,1])oval(d*41,0,4,5,ink);
   poly([[-33,2],[8,2],[3,9],[-27,9]],patina);
   poly([[-26,0],[-14,-13],[-14,0]],rust);
   poly([[-12,0],[-12,-10],[1,0]],brass);
   for(let i=-33;i<7;i+=8)rect(i,11,6,1,patina);
   for(let i=-11;i<=11;i+=4)rect(25,i,8,2,brass);
   if(stamp){
     oval(9,-3,11,11,rust);oval(9,-3,9,9,'#ffe3ac');
     for(let j=0;j<4;j++){
       const a=j*TAU/4;
       line(8,-4,8+Math.sin(a)*7,-4+Math.cos(a)*7,rust,2);
     }
     oval(9,-3,4,4,rust);dot(8,-4,honey,3);
   }
 });
}
function chart(x,y,size,p){
 scaled(x,y,size,false,()=>{
   ctx.rotate(-.11);
   rect(-62,-41,124,85,ink);rect(-60,-39,120,78,cream);
   rect(-56,-35,112,70,'#78c0b3');
   for(let i=-3;i<4;i++)rect(i*16,-35,1,70,'#fffcd650');
   for(let i=-2;i<3;i++)rect(-56,i*16,112,1,'#fffcd650');
   for(const d of [-1,1])scaled(d*56,0,1,d===1,()=>{
     poly([[0,-35],[26,-35],[18,-16],[29,-11],[27,0],[12,8],[20,23],[34,35],[0,35]],'#f8c684');
     rect(10,-16,10,14,coppermine);poly([[5,-16],[15,-24],[25,-16]],rust);
   });
   for(let i=0;i<10;i++)if(i<10*p)dot(6-i*4,19-i*3+6*Math.sin(i*.57),rust,3);
   if(p>.48){
     oval(-34,-13,10,10,rust);oval(-34,-13,7,7,honey);
     line(-38,-17,-31,-10,rust,2);line(-38,-10,-31,-17,rust,2);
   }
 });
}
function garland(t){
 for(let i=-1;i<20;i++){
   const a=3.14*i/10,b=a+.314,y=11+14*Math.sin(a);
   line(i*25,y,(i+1)*25,11+14*Math.sin(b),ink,2);
   if(i%2===0)continue;
   line(i*25,y,i*25+1,y+9,ink);
   glimmer(i*25,y+14,.57,t);
 }
}
function titleText(){
 const g=ctx.createLinearGradient(0,0,573,0);
 g.addColorStop(0,'#090f29ba');g.addColorStop(.76,'#1d143351');g.addColorStop(1,'#09101e00');
 rect(0,0,960,540,g);
 rect(47,134,42,3,honey);type(104,143,'北 岬 海 峡　 /　 记 忆 篇',22,honey);
 type(40,253,'你又回来了',87,ivory,'left',true);
 type(51,310,'那张船票，你还留着吗？',29,cream,'left',true);
}
function tableau(s,p,t,half){
 if(s.kind==='title'){
   seaScene(2,t,p,264);
   cliff(73-p*12,170,.81,t);lights(t,26);
   hull(135+p*76,201,.73,true,t,.65);
   for(let j=0;j<5;j++)letterBoat(18+j*49+p*13,209+j%2*13,.63,t+j);
   railing(t,208,true);
   guest(0,306-4*p,134,1.3,t);guest(1,411-4*p,139,1.25,t);
   deck(218,t);garland(t);
   chart(271,241,.71,1);ticket(325,240,.72,.2);
   lantern(375,213,t,1.64);ticket(423,246,.8,-.15,false);
   return;
 }
 if(s.kind==='pilot'){
   if(s.n===2){
     for(let i=0;i<5;i++)deck(i*55,t);
     ticket(half?309:379,164,1.04,.52);
     chart(236,128,(half?1.62:2.18)+.09*p,ease(p));
     lantern(half?163:102,189,t,1.3);
   }else{
     seaScene(1,t,p,half?279:333);
     shoreSign(1,half?297:365,163,1.01,t);
     hull(half?195:109,183,.72,true,t,.23,true);
     fogBank(t,1.16);railing(t,219,false);
     const pulse=Math.max(0,Math.sin(TAU*3*p)),x=half?232:202;
     if(pulse>.1)poly([[x,146],[476,52],[476,161]],'#fec53f64');
     lantern(x,146,t,2.75);halo(x,146,31+96*pulse,'#ffda71fd');
   }
   return;
 }
 if(s.kind==='keepsake'){
   const has=s.known;
   const slide=ease(clamp(p*1.6)),v=half?.78:1;
   seaScene(has?2:1,t,p,half?288:325);
   if(s.n>1)shoreSign(+(s.n===3),half?321:397,164,.86,t);
   else lights(t,19);
   if(!has)fogBank(t,.6);
   if(s.loop){
     // A dial running backwards as a choice is unmade.
     scaled(half?289:334,90,half?.87:1.13,false,()=>{
       for(const [r,c] of [[37,ink],[34,brass],[31,cream],[29,patina]])oval(0,0,r,r,c);
       for(let j=0;j<12;j++)dot(24*Math.cos(j*TAU/12),24*Math.sin(j*TAU/12),ivory,2);
       for(const u of [1,4]){
         const a=-p*TAU*u-.7;
         line(-1,-1,Math.sin(a)*(12+u*2),-Math.cos(a)*(12+u*2),u===1?ivory:honey,3);
       }
     });
   }
   railing(t,193,false);
   const cx=240-(has?(half?52:82):0);
   guest(s.who,cx+7*(1-slide),s.who?119:130,(s.who?1.24:1.14)*v,t,has&&s.n===2);
   deck(197,t);
   if(has){
     const x=240+(half?43:74),y=(s.loop?182:163)+66*(1-slide);
     halo(x,y,85,'#ffda7155');
     if(s.n===1)ticket(x,y,1.44*v,-.24+.08*Math.sin(t*2));
     if(s.n===2)chart(x,y,1.16*v,slide);
     if(s.n===3){
       const pulse=.45+.08*Math.sin(t*4);
       poly([[x,y],[469,41],[477,158]],'#fec53f4a');
       lantern(x,y,t,2.23*v);halo(x,y,24+57*pulse,'#ffda71ae');
     }
   }else ticket(half?303:365,206,.6,.14,false);
   return;
 }
 if(s.kind==='gift'||s.kind==='horizon'){
   seaScene(4,t,p,half?306:370);cliff(half?164:90,161,.86,t);
   for(let j=0;j<13;j++)letterBoat(42*j+19*p,183+(j%3)*22,.63+j%3*.28,t+j);
   if(s.kind==='horizon')return;
   lights(t,28);
   const v=half?.66:1;
   deck(215,t);guest(0,240-114*v,155,v,t);guest(1,240+114*v,155,v,t);
   const lift=ease(clamp((p-.22)*1.6)),fold=ease(clamp(p*3));
   scaled(240,182-103*lift,1.15,false,()=>{
     halo(0,0,48+38*fold,'#ffaf388c');
     if(fold<1)ticket(0,0,1-fold,-.28+fold*.5);
     if(fold>.01)scaled(0,0,fold,false,()=>{
       rect(-18,-23,36,49,ink);rect(-16,-22,32,46,brass);
       rect(-13,-21,26,44,honey);rect(-10,-21,20,43,cream);
       for(let j=-18;j<=18;j+=6)rect(-16,j,32,1,'#df82577d');
       for(const d of [-1,1]){
         rect(-20,23*d-1,40,5,ink);rect(-17,23*d,34,2,rust);
       }
       poly([[-10,1],[10,1],[5,6],[-5,6]],rust);
       poly([[-9,-1],[-1,-9],[-1,-1]],rust);
       halo(0,0,40,'#fff2a77f');
       for(let j=0;j<3;j++)rect(-6+6*j,27,2,9+(j%2)*5,rust);
     });
   });
   return;
 }
 originalScene(s,p,t,half);
}
