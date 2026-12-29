// Low-poly landscape. Coordinates match the walkable regions in world.js.
Object.assign(palette,{grass:'92bf61',grass2:'b3ce66',grass3:'64a555',moss:'3d8855',herb:'a3ce63',shore:'659768',
 spruce:'21665b',fir:'327b56',fern:'539454',shadow:'184d49',mint:'87bf78',bark:'754328',
 sand:'e6bc82',path:'ebc997',stone:'8c9291',basalt:'414e65',slate:'536274',chalk:'fff1d0',
 beam:'73452d',timber:'a76740',amber:'f79c2d',brick2:'b94429',blossom:'fff2ca',
 teal:'178e87',cobalt:'274b64',iris:'a79ace',night:'233749',flag:'e35033',seafoam:'65c0ba'});
let seed=12567;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const choose=list=>list[Math.floor(random()*list.length)];
const cylinder=(x,y,z,r,h,m,n=10,rt=r)=>profile(F([x,y,z]),[[0,r],[h,rt]],m,n,false);
function boulder(p,r,h,m,n=7){
 const roof=[],foot=[],a=random();
 for(let i=0;i<n;i++){
   const b=a+TAU*i/n,s=r*(.8+random()*.31);
   foot.push(add(p,[cos(b)*s,sin(b)*s,0]));
   roof.push(add(p,[cos(b)*s*.68,sin(b)*s*.68,h*(.76+.25*random())]));
 }
 for(let i=0;i<n;i++){
   const j=(i+1)%n;
   quad(foot[i],foot[j],roof[j],roof[i],m);
   tri(roof[i],roof[j],add(p,[0,0,h*1.05]),m);
 }
}
function fir(x,y,h){
 cylinder(x,y,-.03,.108*h/3,h*.68,'bark',7,.059);
 const colors=random()<.56?['shadow','spruce','fir']:['spruce','fir','fern'];
 for(let i=0;i<3;i++){
   const z=h*(.185+i*.214),r=h*(.22-i*.034),pts=[];
   for(let j=0;j<11;j++){
     const a=j*TAU/11+i,s=(.79+random()*.34)*r;
     pts.push([x+s*cos(a),y+s*sin(a),z+random()*.055*h]);
   }
   for(let j=0;j<11;j++){
     tri(pts[j],pts[(j+1)%11],[x,y,z+h*(.462-.023*i)],colors[i]);
     tri(pts[(j+1)%11],pts[j],[x,y,z-.03*h],'shadow');
   }
 }
}
function scatter(){
 for(let i=0;i<560;i++){
   const a=random()*TAU,r=sqrt(random())*.98,x=12.9*r*cos(a),y=2+9.65*r*sin(a);
   if(onPath(x,y)||Math.hypot(x+4.6,y-4.42)<1.76||x>2.9&&x<7.5&&y>1.57&&y<5.28)continue;
   const bloom=random()<.24,shade=choose(['grass2','mint','moss','grass3']);
   for(let j=0;j<4;j++){
     const u=x+random()*.17,v=y+random()*.1,h=.06+random()*.19;
     tri([u-.037,v,0],[u+.037,v+.024,0],[u+.063,v+.09,h],shade);
   }
   if(bloom){
     const z=.13+random()*.14,c=choose(['blossom','blossom','gold','iris','scarlet']);
     rod([x,y,0],[x+.035,y,z],.01,'moss',3);
     for(let k=0;k<5;k++){
       const a=k*TAU/5;
       tri([x+.035,y,z],[x+.035+.07*cos(a),y+.045*sin(a),z+.044],[x+.035+.064*cos(a+1),y+.05*sin(a+1),z+.058],c);
     }
   }
 }
}
const paths=[
 [[0,-7.54],[0,-5],[.22,-3.68],[0,-2],[-1.33,-.82],[-3.4,.27],[-4.08,2.88]],
 [[0,-2],[2.66,-.84],[4.38,-.56],[5.21,.34],[5.2,1.89]],
 [[-1.33,-.82],[-4.33,-1.81],[-6.51,-1.52],[-9.44,-.76]],
 [[-.21,-1.71],[.75,.64],[.31,3.9],[.16,6.13],[.43,8.98]]
];
function onPath(x,y){
 return paths.some(path=>path.slice(1).some(([a,b],i)=>{
   const [u,v]=path[i],dx=a-u,dy=b-v,t=clip(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy));
   return Math.hypot(x-u-dx*t,y-v-dy*t)<.92;
 }));
}
function footpath(path,width){
 let prev;
 for(let i=0;i<path.length;i++){
   const [x,y]=path[i],a=path[max(i-1,0)],b=path[min(i+1,path.length-1)];
   const dir=unit([b[0]-a[0],b[1]-a[1],0]);
   const side=mul(cross(Z,dir),width*(.86+.2*random()));
   const p=[x,y,.008+random()*.001],left=add(p,side),right=sub(p,side);
   if(prev){
     quad(prev[0],prev[1],right,left,'path');
     const n=Math.floor(dist([x,y],a)/.57);
     for(let j=1;j<=n;j++){
       const q=mix([a[0],a[1],.017],[x,y,.017],j/n);
       const m=choose(['sand','path','f9d496','dcb27e']);
       box(add(q,mul(side,(random()-.5)*1.4)),[.23+random()*.26,.19+random()*.27,.022],m,pose(O,atan2(dir[1],dir[0])+random()*.43));
     }
   }
   prev=[left,right];
 }
}
function makeLand(){
 group('land');
 const edge=[];
 for(let i=0;i<80;i++){
   const a=i*TAU/80,r=1+random()*.053;
   const x=12.86*r*cos(a),y=2+9.53*r*sin(a);
   edge.push([x,y,0]);
   if(abs(x)>1.6||y>0){
     const h=random()*.64+.84;
     boulder([x,y,-.86],.46+random()*.87,h,choose(['basalt','slate','stone']));
     if(i%2===0)boulder([x*1.07,y*1.079,-.93],.45+random()*.66,.36+random()*.56,'slate');
   }
 }
 for(let i=0;i<80;i++){
   const a=edge[i],b=edge[(i+1)%80];
   tri([0,2,0],a,b,'grass');
   quad(b,a,add(a,[0,0,-1.3]),add(b,[0,0,-1.3]),'shore');
 }
 paths.forEach((p,i)=>footpath(p,i<2?.82:.56));
 scatter();trees.forEach(t=>fir(...t));
 for(let i=0;i<46;i++){
   const a=TAU*i/46,r=26+random()*28;
   if(i>28&&i<38)continue;
   const x=cos(a)*r,y=sin(a)*r;
   boulder([x,y,-1.24],2+random()*5.5,1.3+random()*3.8,choose(['slate','basalt','shore']));
 }
 group('pier');
 for(let i=0;i<16;i++){
   const y=-11.66+i*.36;
   box([0,y,-.071],[3.12,.35,.172],choose(['plank','plank2','plank3','plank3']));
   for(const s of [-1,1])box([1.14*s,y,.021],[.038,.038,.012],'bolt');
   for(let k=0;k<5;k++)box([(random()-.5)*2.5,y+(random()-.5)*.32,.016],[.1+random()*.51,.008,.004],'timber');
 }
 for(const s of [-1,1]){
   box([s*1.12,-9,-.206],[.24,5.64,.27],'beam');
   for(let i=0;i<4;i++){
     const x=1.38*s,y=-11.53+i*1.6;
     cylinder(x,y,-.97,.121,1.76,'beam');
     cylinder(x,y,.762,.13,.065,'end');
     for(let j=0;j<3;j++)cylinder(x,y,.55+j*.04,.135,.037,'rope');
     if(i<3)cord(Array.from({length:12},(_,k)=>[x,y+k*1.6/11,.604-.26*sin(k*PI/11)]),.026,'rope',6);
     if(i===3||i===0){
       cylinder(x,y,.825,.144,.09,'ink');
       cylinder(x,y,.91,.102,.264,'lamp',8);
       cylinder(x,y,1.166,.163,.103,'dark',8,.061);
       cylinder(x,y,1.264,.049,.061,'gold');
     }
   }
 }
}
function fixtures(){
 group('marks');
 // A freestanding red mailbox with postal horn and folded letter.
 const [a,b]=locationOf('post');
 box([a,b,.51],[.16,.16,1.02],'beam');
 box([a,b,1.22],[.69,.51,.63],'brick2');
 box([a,b,1.536],[.74,.55,.099],'flag');
 box([a,b-.27,1.37],[.47,.026,.067],'night');
 box([a,b-.29,1.216],[.297,.031,.153],'cream');
 cord([[a-.144,b-.308,1.286],[a,b-.308,1.205],[a+.144,b-.308,1.286]],.01,'brick');
 box([a+.357,b,1.559],[.042,.041,.51],'gold');box([a+.456,b,1.75],[.201,.044,.141],'flag');
 const [x,y]=locationOf('bell');
 for(const s of [-1,1])box([x+.62*s,y,1.047],[.16,.22,2.09],'beam');
 box([x,y,2.048],[1.68,.31,.195],'timber');
 cylinder(x,y,1.81,.052,.224,'bronze');
 profile(F([x,y,1.24]),[[0,.424],[.066,.424],[.096,.33],[.463,.223],[.56,.116],[.58,.061]],'gold',16);
 cylinder(x,y,1.28,.428,.024,'amber');
 oval([x,y,1.218],[.103,.103,.102],'bronze',9);
 rod([x,y,1.218],[x,y-.12,.62],.024,'rope');
 const [u,v]=locationOf('flag');
 box([u,v,.31],[1.24,.73,.62],'leather');
 box([u,v,.671],[1.292,.79,.145],'boot');
 for(const s of [-1,1])box([u+s*.435,v,.385],[.066,.8,.77],'gold');
 box([u,v-.404,.564],[.165,.027,.16],'gold');
 box([u,v,.767],[.59,.69,.049],'flag');
 box([u,v-.403,.487],[.59,.028,.54],'flag');
 for(const s of [-1,1])rod([u,v-.428,.44],[u+s*.206,v-.429,.6],.035,'trim',5);
 // Wooden fingerposts, lanterns, flags and a low shore fence.
 for(const [i,j] of [[-1.74,-3.54],[2.51,.79],[-6.95,-1.04],[1.54,6.4]]){
   box([i,j,.762],[.099,.129,1.522],'wood');
   for(const s of [-1,1]){
     box([i+s*.179,j,1.142+.134*s],[.86,.13,.214],s===1?'teal':'honey');
     const z=1.142+.134*s;
     tri([i+s*.6,j-.063,z+.107],[i+s*.6,j-.063,z-.107],[i+s*.77,j-.063,z],s===1?'teal':'honey');
     rod([i+s*.431,j-.075,z],[i+s*.14,j-.075,z],.014,'cream',5);
   }
 }
 for(const side of [-1,1])for(let n=0;n<6;n++){
   const x=side*(1.94+n*.856),y=-6.67+x*x*.054;
   box([x,y,.4],[.128,.128,.8],'beam');
   if(n){
     const last=x-side*.856;
     for(const z of [.311,.663])rod([last,-6.67+last*last*.054,z],[x,y,z],.047,'timber',6);
   }
 }
 for(const [x,y] of [[-3.07,2.47],[3.34,1.11],[-8.08,.42],[2.28,7.6]]){
   cylinder(x,y,0,.056,1.86,'night');
   cylinder(x,y,1.7,.158,.084,'night');
   cylinder(x,y,1.78,.122,.315,'lamp',8);
   cylinder(x,y,2.09,.208,.175,'night',8,.043);
 }
 const L=[-3.07,2.47,2.05],R=[3.34,1.11,2.05];
 const point=t=>add(mix(L,R,t),[0,0,-.35*sin(t*PI)+.87]);
 for(const p of [L,R])rod(p,add(p,[0,0,.88]),.022,'bronze');
 cord(Array.from({length:21},(_,i)=>point(i/20)),.014,'bronze',5);
 for(let i=0;i<15;i++){
   tri(point((i+.22)/15),point((i+.98)/15),add(point((i+.6)/15),[-.041,.087,-.38]),choose(['cream','scarlet','gold','teal']));
 }
}
function gallery(){
 group('room');
 cylinder(0,0,-.48,4.53,.446,'brick',48);
 cylinder(0,0,-.69,4.41,.237,'night',48);
 cylinder(0,0,-1.36,3.37,.69,'chalk',48,4.17);
 cylinder(0,0,-10.04,3.71,8.7,'chalk',48,3.24);
 cylinder(0,0,-4.15,3.55,1.59,'brick2',48,3.45);
 cylinder(0,0,-.034,4.48,.054,'beam',48);
 for(let i=-11;i<=11;i++){
   const x=.374*i,dy=Math.sqrt(4.44**2-(Math.abs(x)+.15)**2);
   box([x,0,.025],[.365,2*dy,.027],choose(['plank','plank2','timber']));
 }
 cylinder(0,0,.046,2.85,.014,'wool',48);
 cylinder(0,0,.061,2.7,.009,'teal',48);
 cylinder(0,0,.071,2.65,.009,'wool',48);
 for(let i=0;i<16;i++){
   const a=i*PI/8,point=(r,h=0)=>[r*cos(a+h),r*sin(a+h),.082];
   tri(point(i%2===0?2.48:1.7),point(.43,.34),point(.43,-.34),i%2===0?'rope':'band');
 }
 for(let i=0;i<28;i++){
   const a=TAU*i/28,b=TAU*(i+1)/28,at=(q,z)=>[4.33*cos(q),4.33*sin(q),z];
   const top=sin((a+b)*.5)>.46?4.4:1.04;
   cylinder(...at(a,0),.062,top,'night',8);
   if(i===20||i===21)continue;
   for(const z of [.31,.89,top])rod(at(a,z),at(b,z),.058,'gold',6);
   if(top>4){
     const c=pose(at((a+b)*.5,.37),(a+b)*.5);
     box(c.p,[.164,1.02,.74],'brick',c);
     box(add(c.p,[0,0,3.74]),[.19,1.024,.664],'beam',c);
     rod(at(a,2.55),at(b,2.55),.035,'ink',6);
   }
 }
 for(let i=0;i<6;i++)box([0,-3.51-i*.218,.04-i*.073],[1.32,.208,.096],'rope');
 // Beacon lens and shutter controls.
 cylinder(0,2.56,.074,1.11,.238,'night',24);
 cylinder(0,2.56,.305,.86,.56,'bronze',24);
 cylinder(0,2.56,.86,1,.157,'gold',24);
 cylinder(0,2.56,1.02,.556,2.1,'lamp',24);
 for(let i=0;i<12;i++)cylinder(0,2.56,1.136+i*.151,.639,.032,'trim',24);
 for(let i=0;i<6;i++){
    const a=i*PI/3;
    cylinder(.811*cos(a),2.56+.811*sin(a),.94,.041,2.36,'night');
 }
 cylinder(0,2.56,3.082,1.04,.16,'night',24);
 cylinder(0,2.56,3.236,.959,.621,'brick',24,.134);
 box([0,1.55,.65],[2.56,.605,1.26],'dark');
 box([0,1.55,1.21],[2.677,.68,.14],'bronze');
 for(const s of [-1,0,1]){
   cylinder(.452*s,1.488,1.272,.143,.095,'trim');
   cylinder(.452*s,1.488,1.351,.111,.056,'scarlet');
 }
 for(let i=0;i<3;i++){
   const z=.143+i*.478;
   box([-2.89,1.13,z],[1.27,.71,.091],'bronze');
   for(let j=0;j<8;j++)box([-3.397+.142*j,1.15,z+.216],[.13,.49,.27+random()*.12],choose(['flag','teal','band','honey','boot']));
 }
 box([-2.89,1.13,1.579],[1.32,.76,.109],'bronze');
 rod([-2.89,1,1.61],[-2.89,1,1.83],.073,'gold');
 oval([-2.89,1,1.992],[.267,.267,.267],'seafoam');
 loop([-2.89,1,1.99],.301,.021,'gold',X,Z);
 cylinder(3.04,1.03,.032,.367,.991,'bronze');
 cylinder(3.04,1.03,1,.72,.12,'timber');
 box([3.08,1.01,1.073],[.88,.624,.024],'cream',pose(O,.32));
 cylinder(3.27,1.36,1.09,.102,.334,'lamp');
}
function details(){
 group('pennant');
 const a=[0,0,0],b=[0,0,.68],c=[-1.21,.12,.714],d=[-1.14,.1,-.09];
 quad(a,b,c,d,'scarlet');
 for(const s of [-1,1])rod([-.584,.039,.24],[-.58+s*.298,.043,.512],.04,'trim');
 group('gull');
 for(const s of [-1,1]){
   tri([0,-.05,0],[s*.58,0,.185],[0,.16,0],'cream');
   tri([s*.58,0,.185],[s*.344,.09,.081],[s*.212,-.073,.069],'cream');
 }
 group('garland');
 for(const k of [-1,1]){
   for(const y of [-11.53,-6.73])rod([k*1.38,y,1.27],[k*1.38,y,2.056],.023,'bronze');
   const point=i=>[k*1.38,-11.53+.48*i,2.056-.502*sin(PI*i/10)];
   cord(Array.from({length:11},(_,i)=>point(i)),.013,'rope',5);
 }
 group('festival');
 profile(F(),[[0,.065],[.11,.145],[.235,.147],[.31,.068]],'lamp',10);
 cylinder(0,0,.306,.088,.041,'scarlet');
 cylinder(0,0,-.024,.085,.057,'scarlet');
 rod([0,0,-.03],[0,0,-.152],.028,'gold',6);
}
makeLand();fixtures();gallery();details();
async function readModels(){
 const bytes=Uint8Array.from(atob('__MODEL__'),c=>c.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
 const v=new DataView(await new Response(stream).arrayBuffer());
 let at=0;
 for(const key of ['tower','house','ship']){
   group(key);
   const length=v.getUint32(at,true);at+=4;
   const end=at+length;
   for(;at<end;at+=22){
     const pts=[0,6,12].map(i=>[0,2,4].map(k=>v.getInt16(at+i+k,true)/2000));
     const n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
     const color=[18,19,20,21].map(k=>v.getUint8(at+k)/255);
     for(const p of pts)current.idx.push(vertex(p,n,color));
   }
 }
}
