// Deterministic foley, one sample clock per camera. No music.
const RATE=48000,SPF=RATE/FPS;
function stems(film){
 const revealSample=film.reveal*SPF,count=film.frames*SPF,crew=new Float32Array(count),wait=new Float32Array(count);
 let seed=4242,wind=0,spray=0,rumble=0;
 for(const s of film.shots){
   const len=(s.end-s.start)*SPF;
   const motor=['run','helm','scope'].includes(s.crew?.kind);
   const radio=['booth','tape'].includes(s.crew?.kind);
   const paper=s.wait?.kind==='reader'||s.kind==='letter';
   const glass=s.wait?.kind==='port'||s.wait?.kind==='beacon';
   const horn=s.kind==='title'||s.kind==='meet'&&s.picked.hit;
   for(let j=0;j<len;j++){
     const i=j+s.start*SPF,t=i/RATE,u=j/RATE;
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const r=seed/2147483648-1;
     wind+=.026*(r-wind);spray+=.29*(r-spray);rumble+=.006*(r-rumble);
     const env=Math.min(1,u*6,(len-j)/RATE*6);
     const gain=Math.min(1,t*1.6,(count-1-i)/RATE);
     const wave=.51+.3*Math.sin(1.74*t)+.19*Math.sin(.91*t+.4);
     const sea=.4*wind+.52*rumble+.12*wave*wave*spray;
     let left=.75*sea,right=1.2*sea;
     const rev=TAU*(73*t+1.5*Math.sin(t*1.4));
     if(motor||s.kind==='title'||s.kind==='meet')
       left+=env*(.078*Math.sin(rev)+.031*Math.sin(2.04*rev)+.04*spray)*(.6+.38*Math.cos(t*49));
     if(radio){
       const click=u-.43;
       if(click>=0)left+=.36*r*Math.exp(-click*75);
       left+=.14*spray*env*(.55+.42*Math.sin(32*u));
       if(s.crew.kind==='tape')left+=r*.11*env*Math.exp(-(u%.16)*126);
     }
     if(glass){
       const strike=u-.59;
       if(strike>=0)right+=.083*Math.sin(strike*8301)*Math.exp(-strike*9);
     }
     if(paper)right+=.073*(r-spray)*env*Math.exp(-Math.abs(u-1.6)*7);
     if(horn&&u>.67&&u<2.2){
       const ph=TAU*(154*u-u*u);
       left+=(.105*Math.sin(ph)+.049*Math.sin(ph*2.035))*Math.min(1,6*(u-.67),2.3*(2.2-u));
     }
     if(i>=revealSample){
       const blend=Math.min(1,(i-revealSample)/RATE*2);
       const joint=(left+right)*.56;
       left+=(joint-left)*blend;right+=(joint-right)*blend;
     }
     crew[i]=left*gain;wait[i]=right*gain;
   }
 }
 return {crew,wait};
}
function soundtrack(film,sound=stems(film)){
 if(film.mode!=='pair')return sound[film.mode];
 const mix=new Float32Array(sound.crew.length);
 for(let j=0;j<mix.length;j++)mix[j]=(sound.crew[j]+sound.wait[j])*.5;
 return mix;
}
