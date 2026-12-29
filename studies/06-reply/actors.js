// Round five supplies the walker, her equipment and the joint-space primitives.
// Rebuild the face without its fixed mouth and brows. All expression parts move locally.
const originalCord=cord;
cord=()=>{};
head();
cord=originalCord;
group('brow');
cord([[.192,-.027,0],[.185,0,.008],[.166,.029,0]],.006,'hair');
group('lip');
const lip=[];
for(let i=-6;i<=6;i++)lip.push([.194-i*i*.00016,i*.006,i*i*.00036]);
cord(lip,.0043,'cheek',8);
group('roundMouth');oval([.196,0,0],[.004,.014,.012],'cheek',12);

// The keeper has a separate silhouette, a ribbed watch cap and a double-breasted coat.
Object.assign(palette,{pine:'13545b',sea:'268380',storm:'133b44',pearl:'ffebbf',rust:'db562b',
  rim:'ff8742',grey:'b3bab3',silver:'fff2d6',beard:'dadecb',tan:'d98c60',nose2:'db6e58'});
group('keeper');
profile(F(),[[-.17,.244,.278],[-.105,.242,.276],[.16,.209,.24],[.38,.186,.248],[.474,.156,.235],[.555,.129,.142]],'pine',24);
profile(F(),[[-.138,.245,.28],[-.105,.247,.28]],'sea',24);
for(const side of [-1,1]){
  for(const z of [.04,.157,.274,.391])oval([.214-.104*z,side*.087,z],[.015,.019,.019],'gold',10);
  cord([[.195,side*.12,.31],[.185,side*.05,.372],[.107,side*.156,.508]],.022,'storm');
  box([.14,side*.187,.023],[.091,.142,.074],'sea',pose(O,side*.86));
}
oval([-.04,0,.507],[.207,.231,.095],'storm',24);
profile(F(),[[.473,.189,.223],[.526,.199,.23],[.574,.179,.215]],'sea',24);
profile(F(),[[.543,.19,.224],[.559,.186,.222]],'pearl',24);
group('keeperHead');
oval([-.015,0,.21],[.202,.211,.225],'grey',24);
oval([.033,0,.205],[.188,.181,.19],'tan',28);
oval([.05,0,.099],[.183,.179,.133],'beard',24);
for(const s of [-1,1]){
  oval([.032,.19*s,.179],[.04,.03,.045],'tan');
  oval([.077,.172*s,.214],[.039,.026,.086],'grey',12);
  oval([.155,.114*s,.173],[.012,.034,.015],'nose2',12,pose(O,s*.78));
  oval([.216,.057*s,.158],[.033,.077,.035],'silver',14,pose(O,-s*.37,.03,-s*.21));
  for(let i=0;i<4;i++){
    const a=.1+i*.36;
    oval([.058+.117*cos(a),s*.132*sin(a),.063+.049*i/4],[.054,.046,.086],'beard',12);
  }
  cord([[.202,s*.054,.265],[.197,s*.079,.273],[.173,s*.12,.265]],.012,'beard');
}
oval([.224,0,.189],[.042,.034,.028],'nose2');
cord([[.229,-.027,.131],[.235,0,.118],[.229,.027,.131]],.005,'hair');
const hat=pose([-.019,0,.29],0,.082);
profile(hat,[[0,.222],[.115,.217],[.179,.168,.168,-.026],[.207,.092,.092,-.058],[.21,.01,.01,-.062]],'rust',28);
profile(hat,[[-.006,.234],[.012,.24],[.091,.238],[.104,.231]],'rim',40);
for(let i=0;i<56;i++){
 const a=i*TAU/56;
 rod(pt(hat,[.236*cos(a),.236*sin(a),.003]),pt(hat,[.234*cos(a),.234*sin(a),.095]),.005,'rust',6);
}
const badge=pose(pt(hat,[.238,0,.048]));
box(badge.p,[.013,.082,.069],'storm',badge);
rod(pt(badge,[.008,0,-.019]),pt(badge,[.008,0,.02]),.005,'pearl');
cord([[-.02,-.006],[0,-.021],[.02,-.006]].map(([y,z])=>pt(badge,[.008,y,z])),.004,'pearl');
group('keeperEyes');
for(const s of [-1,1]){
 const eye=pose([.196,s*.087,0],s*.45);
 oval(eye.p,[.012,.013,.022],'ink',14,eye);
 oval(pt(eye,[.011,-.003,.009]),[.003,.004,.005],'glint',8,eye);
}
group('sleeve');
profile(F(),[[-.052,.046],[0,.088],[.202,.099],[.29,.095],[.333,.054],[.345,.01]],'pine');
group('cuff');
profile(F(),[[0,.075],[.09,.092],[.245,.087],[.311,.057]],'pine');
profile(F(),[[.008,.088],[.083,.097]],'sea');
profile(F(),[[.045,.095],[.067,.097]],'pearl');
group('glove');
oval(O,[.074,.07,.082],'leather');
oval([.045,-.034,.023],[.052,.042,.041],'seam');
group('console');
box([.077,0,-.052],[.132,.39,.41],'storm');
box([.011,0,0],[.029,.366,.29],'sea');
box([.003,0,0],[.024,.32,.25],'dark');
for(const s of [-1,1]){
 rod([.079,.139*s,-1.13],[.079,.139*s,-.1],.033,'storm');
 rod([.079,.139*s,-1.14],[.079,.139*s,-1.08],.075,'bronze');
 for(const z of [-.098,.098])rod([-.013,s*.135,z],[.024,s*.135,z],.011,'gold');
}
for(let i=0;i<5;i++)box([-.01,(i-2)*.047,-.086],[.014,.021,.011],'gold');
rod([-.083,0,0],[.018,0,0],.056,'gold',20);
group('handle');
rod([0,-.058,0],[0,.058,0],.052,'bronze',18);
rod([0,0,0],[0,0,.215],.019,'trim',12);
rod([0,-.128,.207],[0,.128,.207],.043,'rust',18);
for(const s of [-1,1])rod([0,.106*s,.207],[0,.127*s,.207],.046,'trim',16);
// Continue the pier out of frame towards the mainland.
current=meshes.jetty;
for(let i=-26;i>=-91;i--){
 const x=i*.31;
 box([x,0,-.083],[.304,1.38,.166],['plank','plank2','plank3','plank2'][(i+100)%4]);
 for(const y of [-.577,.577])box([x,y,.0006],[.028,.028,.002],'bolt');
}
for(let i=-18;i<=-5;i++){
 const x=1.55*i;
 rod([x,-.575,-1.6],[x,-.575,-.11],.085,'wood',10);
 rod([x,.571,-1.6],[x,.571,.48],.085,'wood',10);
 rod([x,.571,.458],[x,.571,.502],.09,'end',10);
 for(let k=0;k<3;k++)rod([x,.571,.326+k*.034],[x,.571,.35+k*.034],.09,'rope',10);
 cord(Array.from({length:13},(_,j)=>[x+j*1.55/12,.571,.36-.123*sin(j*PI/12)]),.016,'rope');
}
for(const y of [.48,-.48])box([-17.85,y,-.235],[20.16,.14,.174],'wood');
