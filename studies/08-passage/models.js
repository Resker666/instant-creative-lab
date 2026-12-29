// Construct local meshes only once. X points to the bow of the mailboat.
Object.assign(palette,{enamel:'df4432',cherry:'aa2d2a',canvas:'fff0c7',birch:'edc491',rail:'ffc452',
 metal:'233d4c',window:'29536a',tint:'477886',cabin:'ffedcb',hull:'1a3547',mast:'be7642',
 steel:'87a0a8',teak:'ac693b',crate:'db924b',alpine:'1b6659',cedar:'398455',leaf:'76a84e',
 grass:'9fbc59',herb:'5c9d52',sand:'edc682',clay:'bc6551',rock:'646273',cliff:'44495b',
 slate:'81818d',chalk:'fff4d4',tile:'338da0',sea:'428b85',lime:'b5ca6a',indigo:'315068'});
let rnd=807;
const rng=()=>((rnd=(Math.imul(1664525,rnd)+1013904223)>>>0)/4294967296);
const pick=arr=>arr[Math.floor(rng()*arr.length)];
function post(x,y,z,r,h,c,n=8,top=r){profile(F([x,y,z]),[[0,r],[h,top]],c,n,false)}
function scaled(b,k){return F(b.p,mul(b.x,k),mul(b.y,k),mul(b.z,k))}
function band(points,z,f,z2,f2,m,cap=false){
 const row=(z,k)=>points.map(([x,y])=>[k*x,k*y,z]);
 const a=row(z,f),b=row(z2,f2);
 for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   quad(a[i],a[j],b[j],b[i],m);
   if(cap)tri([0,0,z2],b[i],b[j],m);
 }
}
function life(p,s,normal=Y){
 const a=unit(cross(normal,Z));
 const ptAt=i=>add(p,add(mul(a,s*cos(TAU*i/20)),mul(Z,s*sin(TAU*i/20))));
 for(let i=0;i<20;i++)rod(ptAt(i),ptAt(i+1),s*.268,i%5<2?'chalk':'enamel',7);
}
function parcel(p,scale){
 const board=[.58,.43,.36];
 box(p,mul(board,scale),'crate');
 box(p,mul([.069,.445,.375],scale),'cream');
 box(p,mul([.593,.059,.375],scale),'cream');
 box(add(p,[0,0,.193*scale]),mul([.25,.18,.021],scale),'chalk',pose(O,.2));
}
function sailor(p,coat,cap){
 const [x,y,z]=p;
 for(const d of [-1,1]){
   rod([x,y+.105*d,z],[x,y+.088*d,z+.39],.08,'ink');
   rod([x+.166,y+.212*d,z+.425],[x,y+.149*d,z+.659],.074,coat);
 }
 profile(F(p),[[.273,.214],[.445,.162],[.585,.209],[.73,.138]],coat,12);
 oval([x-.015,y,z+.893],[.191,.178,.201],'hair',10);
 oval([x+.081,y,z+.874],[.146,.154,.151],'skin',10);
 post(x,y,z+.679,.192,.097,'scarlet',12);
 profile(F([x,y,z+.955]),[[0,.205],[.066,.219],[.137,.181],[.18,.095]],cap,14);
 post(x,y,z+.949,.227,.066,cap==='wool'?'band':'honey',14);
 oval([x-.05,y,z+1.15],[.073,.07,.071],cap,8);
 for(const k of [-1,1])oval([x+.208,y+k*.074,z+.89],[.017,.014,.024],'ink',6);
}
function buildBoat(){
 group('boat');
 const body=[[-2.94,-.92],[-2.65,-1.26],[-1.9,-1.41],[.74,-1.4],[1.81,-1.18],[2.7,-.74],[3.39,0],[2.7,.74],[1.81,1.18],[.74,1.4],[-1.9,1.41],[-2.65,1.26],[-2.94,.92]];
 band(body,-.58,.81,.26,.95,'hull');
 band(body,.26,.95,.378,.966,'cream');
 band(body,.378,.966,.99,1,'enamel',true);
 band(body,.92,1.025,1.052,1.025,'hull',true);
 band(body,1.05,.953,1.068,.956,'teak',true);
 for(const d of [-1,1]){
   const pts=[[-2.61,1.16*d,1.35],[-1.95,1.32*d,1.36],[.83,1.3*d,1.36],[2.34,.837*d,1.44],[3.15,.016*d,1.59]];
   for(const q of pts)rod([q[0],q[1],1.031],q,.029,'cabin',6);
   cord(pts,.036,'chalk',6);
   for(const x of [-2.1,1.18]){
     const y=1.392*d;
     oval([x,y,.795],[.135,.14,.347],'metal',8);
     rod([x,y,.902],[x,y*.929,1.35],.024,'rope',5);
   }
   life([.292,d*1.029,1.447],.285);
 }
 // Wheelhouse with rear door, glass, roof trim and brass whistle.
 box([.346,0,1.809],[2.29,1.97,1.483],'cabin');
 for(const d of [-1,1]){
   for(let i=0;i<3;i++){
     const x=-.35+i*.679;
     box([x,.992*d,2.046],[.581,.062,.687],'metal');
     box([x,1.029*d,2.046],[.495,.025,.604],'window');
     box([x,1.046*d,2.256],[.481,.019,.09],'tint');
   }
   box([1.496,d*.446,2.011],[.057,.759,.684],'window');
   box([-.823,d*.635,2.03],[.061,.494,.704],'window');
   box([-.824,d*.633,2.296],[.079,.42,.112],'tint');
   box([.298,d*.91,2.718],[.38,.21,.081],d<0?'scarlet':'leaf');
 }
 box([-.84,0,1.722],[.115,.715,1.313],'bronze');
 box([-.907,0,1.742],[.041,.582,1.223],'teak');
 box([-.94,0,2.001],[.041,.441,.537],'window');
 rod([-.985,.12,1.586],[-.985,.25,1.586],.031,'rail');
 box([.35,0,2.547],[2.583,2.215,.118],'metal');
 box([.35,0,2.643],[2.544,2.166,.102],'enamel');
 for(let j=-3;j<4;j++)box([.35,j*.272,2.703],[2.445,.04,.044],'cherry');
 post(.95,.05,2.697,.142,1.693,'teak',10,.063);
 post(.95,.05,4.389,.098,.149,'lamp');
 rod([.95,-.796,3.814],[.95,.879,3.814],.044,'rail');
 for(const k of [-1,1])rod([.95,k*.676,3.823],[.016,k*.973,2.732],.014,'ink',5);
 post(-.39,.366,2.7,.217,.734,'metal',12);
 post(-.39,.366,3.144,.224,.134,'honey',12);
 post(-.39,.366,3.437,.26,.082,'dark',12);
 post(-.276,-.417,2.711,.262,.074,'metal');
 post(-.276,-.417,2.786,.188,.201,'lamp');
 post(-.276,-.417,2.987,.226,.057,'gold');
 // Rear postal mark, lifebuoy and mooring points.
 box([-3.027,0,.658],[.031,.83,.425],'chalk');
 cord([[-3.048,-.401,.833],[-3.048,0,.547],[-3.048,.401,.833]],.021,'enamel',5);
 life([-2.997,-.721,1.06],.262,X);
 post(-2.637,.692,1.057,.066,.39,'metal');
 parcel([-1.38,.69,1.283],1.14);parcel([-2.046,.69,1.274],1.06);parcel([-1.761,.675,1.713],.995);
 sailor([-1.63,-.506,1.071],'coat','wool');
 group('passenger');sailor([-2.511,.084,1.067],'sea','honey');
 group('pennant');
 quad([0,0,0],[0,0,.432],[-1.126,.128,.469],[-1.102,.128,-.008],'enamel');
 tri([-.31,-.009,.295],[-.826,.059,.287],[-.571,.024,.077],'cream');
 group('scarf');
 quad([0,0,0],[-.813,.159,-.122],[-.832,.159,.027],[0,0,.106],'scarlet');
 group('skiff');
 const hull=body.map(([x,y])=>[x*.709,y*.68]);
 band(hull,-.38,.82,.512,1,'sea',true);
 band(hull,.49,1,.585,1.04,'chalk',true);
 band(hull,.58,.86,.6,.86,'teak',true);
 box([-.46,0,.64],[.33,1.62,.103],'rope');
 sailor([-.39,-.014,.703],'sea','honey');
 post(.83,0,.602,.052,1.77,'wood');
 post(.83,0,2.384,.122,.198,'scarlet');
 life([-1.93,.014,.616],.253,X);
 group('ring');loop(O,.369,.097,'scarlet',X,Y,18);
}
function rock(x,y,z,r,h,col,n=7){
 const a=rng()*TAU;
 const pts=Array.from({length:n},(_,j)=>{
    const q=a+TAU*j/n,f=r*(.792+rng()*.38);return [f*cos(q),f*sin(q)];
 });
 const pt=(i,f,t)=>[x+pts[i][0]*f,y+pts[i][1]*f,z+t*h];
 for(let i=0;i<n;i++){
   const j=(i+1)%n;
   quad(pt(i,1,0),pt(j,1,0),pt(j,.69,.87),pt(i,.69,.87),col);
   tri(pt(i,.69,.87),pt(j,.69,.87),[x+.13*r,y,h+z],col);
 }
}
function tree(x,y,z,h){
 post(x,y,z,.19,h*.7,'bronze',6);
 const colors=rng()<.65?['alpine','cedar','herb']:['indigo','alpine','cedar'];
 for(let i=0;i<3;i++)post(x,y,z+h*(.175+i*.218),h*(.229-.032*i),h*(.47-.057*i),colors[i],8,.054);
}
function quay(port){
 const [x,y]=port.p,a=atan2(port.dock[1]-y,port.dock[0]-x);
 const b=pose([x,y,0],a),r=port.r;
 const end=distance(port.p,port.dock)-4.41;
 for(let j=r-1.93;j<end;j+=.487){
   box(pt(b,[j,0,.84]),[.471,2.52,.259],pick(['teak','plank','plank3']),b);
 }
 for(const s of [-1,1]){
   for(let j=0;j<3;j++){
     const p=pt(b,[end-j*2.04,1.071*s,0]);
     post(p[0],p[1],-.55,.143,2.066,'wood');
     post(p[0],p[1],1.32,.173,.162,'rope');
     if(!j){
       post(p[0],p[1],1.538,.139,.491,'lamp');
       post(p[0],p[1],2.018,.228,.186,'metal',8,.094);
     }
   }
 }
}
function makeIsland(port,i){
 group(port.id);
 const [x,y]=port.p,r=port.r;
 post(x,y,-1.23,r*.977,2.66,'rock',32,r*.864);
 post(x,y,1.37,r*.893,.312,'sand',32,r*.873);
 post(x,y,1.67,r*.875,.316,'grass',32,r*.831);
 const angle=atan2(port.dock[1]-y,port.dock[0]-x);
 for(let j=0;j<38;j++){
   const a=j*TAU/38+.029*rng();
   if(abs(wrap(a-angle))<.22)continue;
   const rad=r*(.848+.089*rng());
   rock(x+rad*cos(a),y+rad*sin(a),-.61,1.1+1.44*rng(),1.68+1.926*rng(),pick(['slate','rock','cliff']));
   if(j%3===0)rock(x+rad*1.105*cos(a),y+rad*1.105*sin(a),-.4,1,.91,'rock');
 }
 const count=i===2?32:17;
 for(let j=0;j<count;j++){
   const a=TAU*j/count,rr=r*(.514+.222*rng());
   if(abs(wrap(a-angle))<.63 || i===0&&a>4.25&&a<6.07)continue;
   tree(x+rr*cos(a),y+rr*sin(a),1.78,2.32+rng()*(i===2?6.48:3.42));
 }
 for(let j=0;j<19;j++){
   const a=j*TAU/19,rr=r*.746;
   rock(x+rr*cos(a),y+rr*sin(a),1.85,.924,.74,pick(['leaf','cedar','herb']));
 }
 quay(port);
 if(i===1){
   post(x,y,1.93,2.21,7.11,'chalk',16,1.49);
   post(x,y,8.94,2.016,2.32,'enamel',16,.12);
   post(x,y,5.13,2.5,.282,'teak',16);
   for(let n=0;n<14;n++){
     const a=TAU*n/14;
     post(x+2.32*cos(a),y+2.32*sin(a),5.29,.061,.817,'bronze');
   }
   loop([x,y,6.03],2.32,.064,'teak',X,Y,16);
   box([x,y-2.164,3.21],[.96,.135,2.41],'metal');
   group('blades');
   for(let n=0;n<4;n++){
     const b=pose(O,0,n*PI/2);
     box(pt(b,[2.833,0,0]),[5.7,.226,.194],'bronze',b);
     box(pt(b,[3.48,0,.684]),[4.21,.118,1.214],'cream',b);
     for(let i=0;i<6;i++)box(pt(b,[1.497+i*.79,-.091,.684]),[.064,.099,1.351],'teak',b);
   }
   rod([0,-.382,0],[0,.293,0],.461,'gold',12);
 }
 if(i===2){
   post(x,y,1.89,3.46,4.15,'chalk',18);
   post(x,y,5.91,3.82,.39,'metal',20);
   profile(F([x,y,6.3]),[[0,3.44],[1.17,3.21],[2.27,2.66],[3.04,1.579],[3.37,.259]],'tile',24,false);
   rod([x,y,8.02],[x+.725,y-5,11.31],.771,'metal',14);
   rod([x+.71,y-4.93,11.25],[x+.755,y-5.29,11.52],.926,'gold',14);
   for(let n=0;n<10;n++){
     const a=n*TAU/10;
     box([x+3.406*cos(a),y+3.406*sin(a),4.433],[.192,1.049,1.462],'lamp',pose(O,a));
   }
 }
 if(i===3){
   for(let j=0;j<2;j++){
     const xx=x-5+j*7;
     post(xx,y-6,1.86,.12,8.13,'teak');
     tri([xx,y-6,9.86],[xx-3.59,y-6,4.93],[xx,y-6,4.93],'cream');
     tri([xx+.2,y-6,9.54],[xx+.2,y-6,4.91],[xx+2.37,y-6,5.28],'tile');
   }
 }
}
async function loadModels(){
 const input=Uint8Array.from(atob('__PORT__'),c=>c.charCodeAt(0));
 const stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate'));
 const data=new DataView(await new Response(stream).arrayBuffer());
 let p=0;
 for(const name of ['tower','cottage']){
   group(name);
   const end=p+4+data.getUint32(p,true);p+=4;
   for(;p<end;p+=22){
     const vs=[0,6,12].map(i=>[0,2,4].map(j=>data.getInt16(p+i+j,true)/2000));
     const n=unit(cross(sub(vs[1],vs[0]),sub(vs[2],vs[0])));
     const col=[18,19,20,21].map(i=>data.getUint8(p+i)/255);
     for(const v of vs)current.idx.push(vertex(v,n,col));
   }
 }
 buildBoat();ports.forEach(makeIsland);
 group('shoals');
 for(const [x,y,r] of reefs){
   rock(x,y,-.91,r*.77,1.72+rng()*1.82,'rock');
   for(let j=0;j<7;j++){
     const a=j*TAU/7;
     rock(x+cos(a)*r*.68,y+sin(a)*r*.68,-.568,.33*r,1.08+1.23*rng(),pick(['rock','cliff','slate']));
   }
   post(x,y,1.195,.123,3.31,'metal');
   post(x,y,4.48,.37,.67,'scarlet');post(x,y,5.15,.334,.283,'lamp');
 }
 group('bird');
 for(const s of [-1,1])quad([0,0,0],[.28,0,0],[0,s*.882,.294],[-.12,s*.45,.27],'chalk');
}
