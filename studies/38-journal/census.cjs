'use strict';
// Exact comparison under the two study-37 environments. Histograms
// combine all histories with the same numbers of correct lights.
const fs=require('node:fs');
const {priors,families,distribution}=new Function(fs.readFileSync(__dirname+'/journal.js','utf8')+
 '\nreturn {priors,families,distribution}')();
const range=n=>Array.from({length:n},(_,i)=>i);
const C=range(25).map(()=>new Float64Array(25));
C[0][0]=1;
for(let n=1;n<=24;n++)for(let j=0;j<=n;j++)C[n][j]=j?C[n-1][j-1]+C[n-1][j]:1;
const blank=()=>Array(12).fill(0);
const truth=[false,true].map(shared=>distribution(shared,.8,.4,.95).prob);
const models=families.flat().map(x=>x.prob);
const m=families[0].length,L=models.length,P=priors.length;
const population=truth.map(()=>({
 priors:priors.map(prior=>({prior,over:blank(),first:blank(),noMiss:0,oneMiss:0})),
 scores:range(6).map(blank),change:blank(),gain:blank()
}));
const unit=x=>Math.abs(x)<1e-12?.5:+(x>0);
const audible=range(12).map(t=>range(t+1).map(i=>C[t][i]*.65**i*.35**(t-i)));
const mass=range(13).map(()=>new Float64Array(L));
mass[0].fill(1);
const d=new Float64Array(11),e=new Float64Array(11),frozen=new Float64Array(11);
// Average the next decision after t nights over all acoustic histories.
// For a tie, half the targets are in the chosen western bay.
function nextNight(t,x0,x1){
 d.fill(0);e.fill(0);
 for(let i=0;i<L;i++){
   const v=models[i],p=mass[t][i],dest=i<m?d:e;
   for(let j=0;j<=10;j++)dest[j]+=p*v[j];
 }
 for(let j=0;j<=10;j++){
   e[j]=.99*d[j]/m+.01*e[j]/(L-m);
   if(!t)frozen[j]=e[j];
 }
 for(let j=0;j<=10;j++){
   const k=10-j;
   const independent=d[j]/(d[j]+d[k]),mix=e[j]/(e[j]+e[k]);
   const base=frozen[j]/(frozen[j]+frozen[k]);
   let a=0,b=0,flip=0,slow=0;
   const fixedYes=unit(base-1/3),fixedNo=unit(base-2/3);
   const stay=.65*fixedYes+.35*fixedNo;
   for(let i=0;i<=t;i++){
     const h=(2+i)/(3+t),p=audible[t][i],yes=unit(mix+h-1),no=unit(mix-h);
     a+=p*(.65*unit(independent+h-1)+.35*unit(independent-h));
     b+=p*(.65*yes+.35*no);
     const steady=(20+i)/(30+t);
     slow+=p*(.65*unit(mix+steady-1)+.35*unit(mix-steady));
     flip+=p*(.65*Math.abs(yes-fixedYes)+.35*Math.abs(no-fixedNo));
   }
   for(let z=0;z<2;z++){
     const v=truth[z],correct=v[j]/(v[j]+v[k]),r=population[z];
     const w=(z?x1:x0)*v[j];
     r.scores[0][t]+=w*unit(j-5);r.scores[1][t]+=w*stay;
     r.scores[2][t]+=w*a;r.scores[3][t]+=w*b;
     r.scores[4][t]+=w*(.65*unit(correct-.35)+.35*unit(correct-.65));
     r.scores[5][t]+=w*slow;
     r.change[t]+=w*flip;r.gain[t]+=w*(flip+b-stay)/2;
   }
 }
}
nextNight(0,1,1);
// Rank sorted outcomes by sum C(k[i]+i,i+1). Each distinct value
// can be the last report. Count paths not yet above half by prior.
let prev=new Uint32Array(P).fill(1),states=0;
const keys=new Int32Array(12),parents=new Int32Array(12),visits=new Int32Array(11);
for(let n=1;n<=12;n++){
 const live=new Uint32Array(C[n+10][10]*P);
 let sum0=0,sum1=0;
 function walk(t,min,rank,x0,x1,ways,miss,tie){
   if(t<n){
     for(let k=min;k<=10;k++){
       keys[t]=k;visits[k]++;
       for(let a=0;a<L;a++)mass[t+1][a]=mass[t][a]*models[a][k];
       walk(t+1,k,rank+C[k+t][t+1],x0*truth[0][k],x1*truth[1][k],
         ways*(t+1)/visits[k],miss+(k<5),tie+(k===5));
       visits[k]--;
     }
     return;
   }
   states++;
   const w0=ways*x0,w1=ways*x1;
   sum0+=w0;sum1+=w1;
   if(n<12)nextNight(n,w0,w1);
   let l=0,r=0;
   for(let a=0;a<m;a++)l+=mass[n][a];
   for(let a=m;a<L;a++)r+=mass[n][a];
   const bf=(r/(L-m))/(l/m);
   let idx=rank-C[keys[n-1]+n-1][n],count=0;
   for(let i=n-1;i>=0;i--){
     if(i===n-1||keys[i]!==keys[i+1])parents[count++]=idx*P;
     if(i)idx+=C[keys[i]+i-1][i]-C[keys[i-1]+i-1][i];
   }
   for(let a=0;a<P;a++){
     let paths=0;
     for(let j=0;j<count;j++)paths+=prev[parents[j]+a];
     if(priors[a]*bf<=100-priors[a]){live[rank*P+a]=paths;continue}
     for(let z=0;z<2;z++){
       const record=population[z].priors[a],first=paths*(z?x1:x0);
       record.over[n-1]+=z?w1:w0;
       record.first[n-1]+=first;
       if(!miss)record.noMiss+=first*.5**tie;
       if(miss<=1)record.oneMiss+=first*.5**tie*(miss===1?1:tie);
     }
   }
 }
 walk(0,0,0,1,1,1,0,0);
 if(Math.abs(sum0-1)>1e-9||Math.abs(sum1-1)>1e-9)throw Error('mass');
 prev=live;
}
for(const r of population)r.totals=r.scores.map(xs=>xs.reduce((s,x)=>s+x,0));
console.log(JSON.stringify({states,population},(k,v)=>typeof v==='number'?+v.toFixed(12):v,2));
