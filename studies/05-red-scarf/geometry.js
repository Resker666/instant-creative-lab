// Each mesh is built once in a local joint frame. Indexed triangles are shared by WebGL and glTF.
const palette={
 wool:'15344a',tip:'204e62',band:'24536b',hatline:'397188',dark:'142436',ink:'101c2c',
 boot:'763b2b',lace:'e69e55',leather:'a25936',seam:'d8873e',trim:'ffce77',coat:'eda034',honey:'ffbd45',
 shade:'c47527',bronze:'764029',gold:'efaf4b',rope:'cc9755',sock:'ffedd1',cream:'fff0c8',lamp:'ffdc7f',
 skin:'f4aa75',ear:'de7750',nose:'ef8f61',blush:'e78153',cheek:'a84939',hair:'3f272a',bang:'512e2b',
 red:'e63732',scarlet:'ff5336',winered:'aa2028',brick:'b03229',copper:'dc7445',glint:'fff8dd',
 wood:'885239',plank:'bd764e',plank2:'ac6548',plank3:'d18554',bolt:'574440',end:'eba56d',fog:'fff5c6'
};
const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const meshes={};
let current=null;
function group(name){current=meshes[name]={p:[],n:[],c:[],idx:[]}}
function vertex(p,n,c){const i=current.p.length/3;current.p.push(...p);current.n.push(...n);current.c.push(...c);return i}
function paint(color){return [...rgb(palette[color]||color),color==='lamp'?1:color==='glint'?.6:0]}
function tri(a,b,c,col){
 const n=unit(cross(sub(b,a),sub(c,a)));
 if(dot(n,n)<.5)return;
 const color=paint(col);
 current.idx.push(vertex(a,n,color),vertex(b,n,color),vertex(c,n,color));
}
function quad(a,b,c,d,m){tri(a,b,c,m);tri(c,d,a,m)}
function profile(frame,rows,col,n=16,soft=true){
 const color=paint(col),rings=[];
 for(let j=0;j<rows.length;j++){
   const [z,rx,ry=rx,dx=0,dy=0]=rows[j],before=rows[max(j-1,0)],after=rows[min(j+1,rows.length-1)];
   const ring=[],slope=(after[1]-before[1])/(after[0]-before[0]||.00001);
   for(let i=0;i<n;i++){
     const a=TAU*i/n;
     const v=pt(frame,[dx+rx*cos(a),dy+ry*sin(a),z]);
     const normal=unit(vec(frame,[cos(a),rx/ry*sin(a),-slope]));
     ring.push(soft?vertex(v,normal,color):v);
   }
   rings.push(ring);
 }
 const last=rows.length-1;
 for(let i=0;i<n;i++){
   let k=(i+1)%n;
   for(let j=0;j<last;j++){
     let a=rings[j][i],b=rings[j][k],c=rings[j+1][k],d=rings[j+1][i];
     if(soft)current.idx.push(a,b,c,c,d,a);else quad(a,b,c,d,col);
   }
   function pos(j,l){return soft?current.p.slice(rings[j][l]*3,rings[j][l]*3+3):rings[j][l]}
   if(i>0&&i<n-1){tri(pos(0,0),pos(0,k),pos(0,i),col);tri(pos(last,0),pos(last,i),pos(last,k),col)}
 }
}
function oval(p,s,m,n=14,frame=F()){
 const rows=[];
 for(let j=0;j<=8;j++){
   const t=-1.557+3.114*j/8;
   rows.push([s[2]*sin(t),s[0]*cos(t),s[1]*cos(t)]);
 }
 profile(F(p,frame.x,frame.y,frame.z),rows,m,n);
}
function box(p,d,m,b=F()){
 const [u,v,w]=mul(d,.5),frame=F(p,b.x,b.y,b.z);
 const pts=[-w,w].map(z=>[[-u,-v,z],[u,-v,z],[u,v,z],[-u,v,z]].map(q=>pt(frame,q)));
 for(let i=0;i<4;i++){const j=(i+1)%4;quad(pts[0][i],pts[0][j],pts[1][j],pts[1][i],m)}
 quad(...pts[1],m);quad(...pts[0].reverse(),m);
}
function rod(a,b,r,col,n=8,r2=r){
 const z=unit(sub(b,a)),ref=abs(z[1])>.96?X:Y;
 profile(segment(a,b,ref),[[0,r],[norm(sub(b,a)),r2]],col,n,true);
}
function cord(pts,r,m,n=7){for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],r,m,n)}
function loop(center,R,bar,col,u=X,v=Y,n=20){
 const pts=Array.from({length:n+1},(_,i)=>add(center,add(mul(u,R*cos(i*TAU/n)),mul(v,R*sin(i*TAU/n)))));
 cord(pts,bar,col,6);
}
function boot(){
 profile(F(),[[-.103,.122,.056,.020],[-.084,.144,.065,.034],[-.044,.147,.063,.033],[-.008,.097,.066,-.002],[.082,.083,.073,-.007],[.107,.079,.07,-.008]],'boot');
 profile(F(),[[-.106,.144,.066,.034],[-.079,.146,.066,.034]],'ink');
 profile(F(),[[-.083,.146,.067,.034],[-.071,.146,.067,.034]],'lace');
 profile(F(),[[.066,.087,.079,-.01],[.10,.088,.079,-.01]],'leather');
 for(const side of [-1,1])for(let i=0;i<3;i++){
   const z=.003+i*.026;
   rod([.026,.07*side,z-.008],[.083,.038*side,z+.008],.005,'gold',6);
 }
}
function jacket(){
 group('body');
 profile(F(),[[-.153,.203,.244,-.026],[-.128,.211,.252,-.025],[-.063,.199,.235,-.014],[.137,.153,.185],[.326,.158,.19],[.415,.139,.215],[.475,.12,.174],[.51,.094,.115]],'coat',28);
 profile(F(),[[-.151,.209,.247,-.026],[-.123,.214,.255,-.025]],'shade',24);
 profile(F(),[[.142,.155,.19],[.17,.157,.193]],'shade');
 // Placket, toggles and patch pockets.
 const seam=[[-.123,.189],[.024,.18],[.134,.161],[.244,.163],[.339,.16],[.446,.137]];
 cord(seam.map(([z,x])=>[x,0,z]),.008,'honey');
 for(let i=0;i<4;i++){
   const z=.003+i*.114,x=i?.161:.187;
   rod([x,-.037,z],[x,.037,z],.011,'bronze');
   oval([x+.008,-.022,z],[.008,.012,.012],'gold',8);
 }
 for(const s of [-1,1]){
   const a=s*1.04;
   const b=pose([.084,s*.196,.042],a,-.14);
   box(b.p,[.039,.136,.155],'shade',b);
   box(pt(b,[.014,0,.008]),[.021,.126,.147],'coat',b);
   box(pt(b,[.033,0,.061]),[.025,.14,.051],'honey',b);
   oval(pt(b,[.049,0,.052]),[.01,.011,.011],'bronze',8);
 }
 // Hood and leather rucksack with straps.
 oval([-.134,0,.411],[.124,.207,.113],'shade',18);
 oval([-.132,0,.432],[.132,.203,.093],'honey',18);
 box([-.201,0,.226],[.154,.293,.312],'bronze');
 box([-.253,0,.229],[.086,.295,.30],'leather');
 box([-.259,0,.326],[.11,.32,.128],'boot',pose(O,0,.11));
 for(const s of [-1,1]){
   box([-.302,s*.091,.227],[.029,.044,.272],'seam');
   box([-.321,s*.091,.247],[.018,.052,.046],'gold');
   cord([[-.211,s*.125,.303],[-.092,s*.143,.478],[.012,s*.151,.481],[.109,s*.147,.398],[.104,s*.154,.25],[.015,s*.187,.165],[-.164,s*.134,.147]],.021,'bronze');
   box([-.207,s*.152,.204],[.15,.04,.115],'leather');
 }
 // Red wool collar and knot.
 oval([.006,0,.523],[.172,.182,.088],'winered',20);
 oval([.029,0,.545],[.182,.185,.072],'red',20,pose(O,0,-.12));
 oval([.028,-.008,.505],[.169,.19,.054],'scarlet',20,pose(O,0,.13));
 oval([-.112,-.112,.523],[.083,.082,.075],'red',12);
}
function head(){
 group('head');
 oval([-.026,0,.196],[.191,.184,.216],'hair',24);
 oval([.037,0,.194],[.167,.161,.183],'skin',28);
 for(let i=0;i<11;i++){
   const a=1.04+i*.42;
   oval([-.024+.143*cos(a),.147*sin(a),.161+.014*cos(a*5)],[.064,.05,.125+.011*sin(a*7)],i%3?'hair':'bang',12,pose(O,a,-.19));
 }
 for(const s of [-1,1]){
   oval([.03,s*.161,.166],[.032,.025,.043],'skin',12);
   oval([.038,s*.181,.165],[.021,.011,.024],'ear',10);
   oval([.043,s*.183,.135],[.012,.01,.014],'gold',8);
   oval([.131,s*.114,.159],[.009,.034,.014],'blush',12,pose(O,s*.78));
   for(let k=0;k<3;k++){
     let a=.65+k*.087;
     oval([.041+.167*cos(a),s*.161*sin(a),.165+.004*(k%2)],[.0038,.0038,.0038],'cheek',7);
   }
   const inner=[.195,s*.046,.24],outer=[.169,s*.097,.239];
   cord([inner,[.186,s*.074,.247],outer],.006,'hair');
 }
 oval([.198,0,.173],[.025,.019,.017],'nose',10);
 cord([[.187,-.032,.133],[.192,0,.127],[.187,.032,.133]],.0037,'cheek');
 for(let i=-2;i<=2;i++){
   const y=i*.049;
   oval([.137-.009*abs(i),y,.303-.008*sin(i*4)],[.05,.057,.056+abs(i)*.013],'bang',12,pose(O,0,-.33,-.3));
 }
 // Hand-knit cap, brim, small pom and an enamel pin.
 const cap=pose([-.008,0,.26],0,.116);
 profile(cap,[[0,.209,.209],[.063,.212,.21,-.01],[.14,.182,.18,-.029],[.191,.131,.124,-.056],[.218,.066,.062,-.094],[.227,.006,.005,-.118]],'wool',24);
 profile(cap,[[-.003,.219,.21],[.011,.225,.218],[.069,.219,.214],[.083,.212,.21]],'band',32);
 profile(cap,[[.013,.225,.219],[.024,.225,.219]],'hatline',32);
 for(let i=0;i<24;i++){
   const a=TAU*i/24;
   const at=(r,z,x)=>pt(cap,[x+r*cos(a),r*sin(a),z]);
   cord([at(.21,.056,-.01),at(.181,.141,-.029),at(.13,.192,-.056),at(.062,.218,-.094)],.0033,'tip',5);
 }
 oval(pt(cap,[-.11,0,.248]),[.066,.066,.058],'tip');
 const pin=pose(pt(cap,[.135,-.179,.042]),-.92);
 box(pin.p,[.015,.092,.062],'trim',pin);
 box(pt(pin,[.011,0,0]),[.009,.045,.025],'red',pin);
 group('eyes');
 for(const s of [-1,1]){
   const b=pose([.181,s*.077,0],s*.48);
   oval(b.p,[.012,.015,.026],'ink',14,b);
   oval(pt(b,[.011,-.003,.009]),[.004,.005,.006],'glint',9,b);
 }
}
function equipment(){
 for(const part of ['R','L']){
   group(part+'Thigh');
   profile(F(),[[-.046,.053],[-.009,.076],[.1,.084],[.31,.099],[THIGH,.096]],'wool');
   group(part+'Shin');
   profile(F(),[[.024,.057],[.142,.07],[.294,.085],[SHIN,.076],[SHIN+.028,.062]],'dark');
   profile(F(),[[.088,.075],[.158,.074]],'sock');
   profile(F(),[[.156,.079],[.209,.081]],'band');
   profile(F(),[[.119,.077],[.129,.077]],'shade');
   group(part+'Boot');boot();
   group(part+'Upper');
   profile(F(),[[-.064,.036],[-.02,.073],[.135,.084],[.265,.087],[.305,.079],[.338,.052],[.349,.012]],'coat');
   group(part+'Lower');
   profile(F(),[[.014,.072],[.12,.078],[.252,.074],[.289,.054]],'coat');
   profile(F(),[[.018,.075],[.075,.079]],'shade');
   profile(F(),[[.058,.081],[.073,.08]],'honey');
   group(part+'Hand');
   oval([.019,0,-.035],[.064,.054,.083],'wool');
   oval([.065,part==='R'?.033:-.033,-.024],[.041,.024,.043],'band');
 }
 group('lantern');
 cord([[-.075,0,-.167],[-.082,0,-.064],[0,0,.015],[.082,0,-.064],[.075,0,-.167]],.008,'ink');
 profile(F(),[[-.318,.083],[-.301,.094],[-.281,.089],[-.262,.07]],'dark',10);
 profile(F(),[[-.263,.062],[-.235,.072],[-.147,.063]],'lamp',10);
 profile(F(),[[-.16,.094],[-.144,.094],[-.113,.049],[-.1,.044]],'bronze',10);
 for(let i=0;i<5;i++)rod([.079*cos(i*TAU/5),.079*sin(i*TAU/5),-.288],[.077*cos(i*TAU/5),.077*sin(i*TAU/5),-.15],.005,'ink',5);
 RIBBONS.forEach(({links,len},idx)=>{
   for(let i=0;i<links;i++){
     group('tail'+idx+'_'+i);
     let h=(idx?.088:.122)*(1-.21*i/links);
     box([len/2,0,0],[len+.019,h,.021],idx?'winered':'red');
     box([len/2,.42*h,0],[len+.018,.012,.022],idx?'red':'scarlet');
     if(i>=links-2)box([len*.62,0,0],[.012,h,.023],idx?'red':'trim');
     if(i===links-1)for(let k=-3;k<=3;k++)box([len+.024,k*h/7,0],[.055+.011*sin(k*37),.01,.014],'red');
   }
 });
}
function jetty(){
 group('jetty');
 for(let i=-25;i<14;i++){
   const x=i*.31;
   box([x,0,-.083],[.304,1.38,.166],['plank','plank2','plank3','plank2'][(i+28)%4]);
   for(const y of [-.577,.577]){
     box([x,y,.0006],[.028,.028,.002],'bolt');
   }
   for(let j=0;j<3;j++){
     const h=(sin(i*27+j*56)+1)*.15+.068;
     box([x-.096+j*.075,.414*cos(i*12+j*27),.0004],[.005,h,.001],'wood');
   }
 }
 for(let i=-4;i<=2;i++){
   const x=1.55*i;
   for(const y of [.571,-.575]){
     const z=y>0?.48:-.11;
     rod([x,y,-1.6],[x,y,z],.085,'wood',10);
     if(y>0){
       rod([x,y,z-.022],[x,y,z+.022],.09,'end',10);
       for(let k=0;k<3;k++)rod([x,y,.326+k*.034],[x,y,.35+k*.034],.09,'rope',10);
     }
   }
   if(i<2){
     const pts=Array.from({length:13},(_,j)=>[x+j*1.55/12,.571,.36-.123*sin(j*PI/12)]);
     cord(pts,.016,'rope');
   }
 }
 for(const y of [.48,-.48])box([-1.93,y,-.235],[11.68,.14,.174],'wood');
}
jacket();head();equipment();jetty();
