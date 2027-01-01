// Mono foley only. Preview and export use the same sample clock.
const RATE=48000,SPF=RATE/FPS;
function soundtrack(film){
 const track=new Float32Array(film.frames*SPF);
 let seed=4091,wind=0,surf=0,last=0;
 function noise(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return seed/2147483648-1;
 }
 for(const s of film.shots){
   const kind=s.kind,len=(s.end-s.start)*SPF,seconds=len/RATE;
   const wheelhouse=['bridge','duty','tape'].includes(kind);
   const motor=['search','rescue','miss','title'].includes(kind);
   const horn=kind==='title'||kind==='end'||kind==='rescue'&&s.n===12;
   for(let j=0;j<len;j++){
     const i=j+s.start*SPF,t=i/RATE,u=j/RATE,r=noise();
     wind+=.028*(r-wind);surf+=.22*(r-surf);
     const env=Math.min(1,u*5,(seconds-u)*5);
     const wave=(.5+.32*Math.sin(1.57*t)+.18*Math.cos(3.75*t));
     let a=(wind*.51+surf*(.035+.165*wave*wave))*(wheelhouse?1-.74*env:1);
     if(motor){
       const phase=TAU*(83*t+.8*Math.sin(t*2));
       a+=env*(.062*Math.sin(phase)+.024*Math.sin(phase*2.04)+surf*.1)*(.69+.31*Math.sin(55*t));
     }
     if(horn){
       const v=u-.53;
       if(v>0&&v<1.61){
         const phase=TAU*(172*v-.91*v*v)+.1*wind;
         a+=Math.min(1,v*7,(1.61-v)*1.9)*(.099*Math.sin(phase)+.046*Math.sin(phase*2.02)+.025*Math.sin(phase*3.13));
       }
     }
     if(wheelhouse){
       const v=u-(kind==='tape'?.88:.14);
       if(v>0&&v<1.25)a+=.11*(surf-last*.64)*Math.min(1,100*v,15*(1.25-v))*(.71+.29*Math.sin(29*v));
       if(kind==='tape'){
         const click=Math.abs(u-.29)<.075||Math.abs(u-.77)<.075;
         const tick=click?Math.min(Math.abs(u-.29),Math.abs(u-.77)):u%.125;
         a+=env*(click?.52:.061)*Math.exp(-tick*121)*(r+.42*Math.sin(1945*tick));
       }
     }
     if(kind==='miss')a+=env*.08*surf;
     last=surf;
     track[i]=a*Math.min(1,t*2,(track.length-1-i)/RATE);
   }
 }
 return track;
}
