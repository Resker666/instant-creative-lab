// Foley is generated per shot. A decision can append audio without changing
// the sample clock or the tail of any preceding shot.
const RATE=48000,SPF=RATE/FPS;
function soundCue(s){
 const pcm=new Float32Array(s.page.len*SPF),kinds=[s.page.kind,s.alt?.kind];
 const motor=kinds.includes('sail')||kinds.includes('title');
 const horn=kinds.includes('festival')||kinds.includes('reunion')&&(s.page.met||s.alt?.met);
 const tape=kinds.includes('tape'),rainy=kinds.includes('fog')||kinds.includes('ferry');
 const click=kinds.includes('compass'),parcel=kinds.includes('parcel')&&(s.page.got||s.alt?.got);
 const electrical=kinds.includes('radio')&&!!(s.page.first||s.alt?.first);
 let seed=s.start+43,wind=0,foam=0;
 for(let i=0;i<pcm.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;
   const t=i/RATE,world=(i+s.start*SPF)/RATE,motion=.6+.39*Math.cos(world*1.7);
   wind+=.028*(noise-wind);foam+=.35*(noise-foam);
   let sample=wind*.49+foam*(.065+.1*motion*motion);
   if(motor){
     const a=TAU*(71*t+2.3*Math.sin(t));
     sample+=(.054*Math.sin(a)+.032*Math.sin(2.06*a)+.08*foam)*(.73+.26*Math.sin(t*41));
   }
   if(horn&&t>.42&&t<1.95){
     const a=TAU*(145*t-t*t);
     sample+=(.091*Math.sin(a)+.049*Math.sin(2.04*a))*Math.min(1,(t-.42)*7,(1.95-t)*2.1);
   }
   if(tape||electrical){
     sample+=.18*foam*(.51+.38*Math.sin(23*t));
     if(tape)sample+=noise*.077*Math.exp(-140*(t%.15));
   }
   if(rainy)sample+=.06*noise;
   if(parcel)sample+=noise*.14*Math.exp(-6*Math.abs(t-1.33));
   if(click||tape){
     const d=t-(click?1.83:.48);
     if(d>=0)sample+=(.33*noise+.17*Math.sin(d*1454))*Math.exp(-d*87);
   }
   pcm[i]=sample*Math.min(1,t*19,(pcm.length-1-i)/RATE*(s.page.kind==='ending'?1:18));
 }
 return pcm;
}
function soundtrack(film){
 const pcm=new Float32Array(film.frames*SPF);
 for(const s of film.shots)pcm.set(soundCue(s),s.start*SPF);
 return pcm;
}
