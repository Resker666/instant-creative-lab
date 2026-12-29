// Seeded stereo location effects. Filtered noise, water impacts, timber and metal transients.
const SR=32000;
function soundField(){
 const size=SR*LENGTH;
 const tracks=[new Float32Array(size),new Float32Array(size)];
 let seed=347126;
 function noise(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/2147483648-1;
 }
 function put(i,v,pan){
   if(i<0||i>=size)return;
   tracks[0][i]+=v*(1-pan);tracks[1][i]+=v*(1+pan);
 }
 function impact(t,power,pan,metal=false){
   const first=Math.round(t*SR);
   let grit=0;
   for(let i=0;i<SR*.32;i++){
     const u=i/SR;
     grit+=.33*(noise()-grit);
     const crack=grit*Math.exp(-u*(metal?84:34));
     const body=metal?.27*sin(TAU*814*u)*Math.exp(-56*u)+.21*sin(TAU*1325*u)*Math.exp(-31*u)
       :.59*sin(TAU*(102-54*u)*u)*Math.exp(-24*u)+.24*sin(TAU*177*u)*Math.exp(-34*u);
     put(first+i,(crack+body)*power*min(1,i/21),pan);
   }
 }
 for(let k=0;k<2;k++){
   const a=tracks[k];
   let surf=0,wind=0,air=0,shower=0;
   for(let i=0;i<size;i++){
     const t=i/SR;
     const rain=smooth(.5,6.5,t)*smooth(25.75,18,t);
     const wave=.5+.25*sin(1.383*t+.06*k)+.18*sin(2.61*t+.83)+.07*sin(4.688*t);
     const n=noise();
     surf+=.087*(n-surf);
     wind+=.018*(surf-wind);
     air+=.37*(n-air);
     shower+=.58*(noise()-shower);
     const gust=.68+.18*sin(t*1.25+.22*k)+.13*sin(t*.79);
     a[i]=(.036+.12*wave)*surf+wind*(.177+.32*gust*rain)+(.019+.024*wave)*air
           +rain*(.051*shower+.019*(n-air))*(.86+.32*gust);
   }
 }
 for(let k=0;k<2550;k++){
   const t=15+10.8*noise(),pan=noise()*.71;
   const rain=smooth(.5,6.5,t)*smooth(25.75,18,t);
   const power=.095*rain*(.5+.5*noise())**3;
   const f=680+480*noise();
   const first=Math.floor(t*SR);
   for(let i=0;i<920;i++){
     const u=i/SR;
     put(first+i,power*Math.exp(-177*u)*(.49*noise()+.51*sin(TAU*f*u*(1+18*u))),pan);
   }
 }
 for(let step=0;step<N;step++){
   const t=START+STEP*(step+.95);
   impact(t,.32+.04*noise(),-.19+.025*step);
   impact(t+.083,.084,-.15);
 }
 for(const [from,to] of intervals){
   impact(SEND+from,.157,.046,true);impact(SEND+to,.087,.046,true);
   impact(REPLY+from,.098,.27,true);
 }
 impact(15.192,.219,.16);impact(16.14,.244,.11,true);
 impact(17.49,.54,.09);impact(17.535,.369,.09,true);
 for(const ch of tracks)for(let i=0;i<size;i++){
   ch[i]=.85*Math.tanh(2.33*ch[i])*smooth(0,.55,i/SR)*smooth(LENGTH,LENGTH-1.31,i/SR);
 }
 return tracks;
}
