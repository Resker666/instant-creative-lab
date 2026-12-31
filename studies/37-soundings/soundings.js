// 0 west, 1 east. In clear air each tower sees the target with
// probability 0.8. In fog it instead sees an unrelated reflection.
const seq=n=>Array.from({length:n},(_,i)=>i),nights=seq(12),modes=seq(4);
const names=['西湾','东湾'],letters='ABCDEFGHIJKL';
const rules=['灯塔多数','只听潮声','假定独立','联合推断'];
const guides=['数灯塔票，多的一边优先。','只用听潮站的声音报告。','把各座灯塔当作独立证据，再计入听潮站。','综合雾况、灯塔和听潮站的报告。'];
const cfg=(n=10,f=40,h=65,g=95,shared=true)=>({n,f,h,g,shared});
const glints=[80,90,95,100],valid=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const legal=q=>q&&valid(q.n,1,12)&&valid(q.f,0,60)&&q.f%5===0&&valid(q.h,50,90)&&q.h%5===0&&
 glints.includes(q.g)&&typeof q.shared==='boolean';
const slipOK=x=>valid(x,0,99);
const proper=b=>Array.isArray(b)&&b.length===12&&b.every(s=>Array.isArray(s)&&s.length===38&&
 valid(s[0],0,1)&&s.slice(1).every(slipOK));
const randomBook=()=>nights.map(()=>[+(Math.random()<.5),...seq(37).map(()=>Math.floor(Math.random()*100))]);
const single=q=>(1-q.f/100)*.8+q.f/200;
function night(q,s){
 const y=s[0],ear=y^+(s[1]>=q.h),v=[],weather=[];
 for(let i=0;i<q.n;i++){
   const j=2+3*(q.shared?0:i),fog=s[j]<q.f,glint=+(s[j+1]>=50);
   v.push((fog?glint:y)^+(s[4+3*i]>=(fog?q.g:80)));
   weather.push(fog?glint:null);
 }
 return {v,ear,y,weather};
}
// Likelihoods for a particular ordered pattern with k western reports.
// The multiplicity of this pattern cancels when computing posteriors.
function evidence(q,k){
 const n=q.n,f=q.f/100,g=q.g/100,a=single(q);
 const mass=x=>x**k*(1-x)**(n-k);
 const fog=f*(mass(g)+mass(1-g))/2;
 const clear=[(1-f)*mass(.8),(1-f)*mass(.2)];
 const independent=[mass(a),mass(1-a)];
 const joint=q.shared?clear.map(x=>x+fog):independent;
 return {fog,clear,independent,joint};
}
function choice(p){
 const tie=Math.abs(p-.5)<1e-12;
 return {p,tie,side:tie?0:+(p<.5)};
}
function predict(q,k,ear){
 const e=evidence(q,k),h=q.h/100;
 const west=ear?1-h:h,east=1-west;
 const update=t=>west*t[0]/(west*t[0]+east*t[1]);
 const mass=(west*e.joint[0]+east*e.joint[1])/2;
 const before=e.joint[0]/(e.joint[0]+e.joint[1]);
 const result=choice(update(e.joint));
 const rows=[{side:+(k<q.n-k),tie:k===q.n-k,p:null},choice(west),choice(update(e.independent)),result];
 return {k,ear,rows,mass,before,fog:q.shared?e.fog/(2*mass):null};
}
function play(q,b,orders){
 if(!legal(q)||!proper(b)||!Array.isArray(orders)||orders.length>12||!orders.every(x=>valid(x,0,1)))throw Error('搜救参数有误');
 const log=[],scores=[0,0,0,0];
 let own=0;
 for(const t of nights){
   const {v,ear,y,weather}=night(q,b[t]);
   const a={v,...predict(q,v.filter(x=>x===0).length,ear)};
   if(t===orders.length)return {log,next:a,scores,own};
   const chosen=orders[t];
   own+=+(chosen===y);
   modes.forEach(i=>scores[i]+=+(a.rows[i].side===y));
   log.push({...a,y,weather,chosen,own,scores:scores.slice()});
 }
 return {log,next:null,scores,own};
}
const auto=(q,b,r)=>play(q,b,nights.map(()=>0)).log.map(a=>a.rows[r].side);
const cache=new Map();
function stats(q){
 if(!valid(q.n,1,24)||!legal({...q,n:1}))throw Error('无效设置');
 const key=[q.n,q.f,q.h,q.g,q.shared].join('/');
 if(cache.has(key))return cache.get(key);
 const accuracy=[0,0,0,0],loss=[0,0],strong=[0,0],wrong=[0,0];
 let total=0,differ=0,allWrong=0,unanimous=0,mult=1;
 for(let k=0;k<=q.n;k++){
   for(const ear of [0,1]){
     const {rows,mass}=predict(q,k,ear),prob=mass*mult,trueWest=rows[3].p;
     total+=prob;
     if(rows[2].side!==rows[3].side)differ+=prob;
     if(!k||k===q.n){
       unanimous+=prob;
       allWrong+=prob*(k?1-trueWest:trueWest);
     }
     rows.forEach(({p,side},i)=>{
       const ok=side?1-trueWest:trueWest;
       accuracy[i]+=prob*ok;
       if(i>=2){
         loss[i-2]+=prob*(trueWest*(1-p)**2+(1-trueWest)*p**2);
         if(Math.max(p,1-p)>=.95-1e-12){
           strong[i-2]+=prob;wrong[i-2]+=prob*(1-ok);
         }
       }
     });
   }
   mult=mult*(q.n-k)/(k+1);
 }
 const cov=q.shared?((1-q.f/100)*.8**2+q.f/200*((q.g/100)**2+(1-q.g/100)**2))-single(q)**2:0;
 const rho=cov/(single(q)*(1-single(q)));
 const x={accuracy,loss,strong,wrong,total,differ,allWrong,unanimous,rho};
 cache.set(key,x);return x;
}
const at=(q,n)=>stats({...q,n});
const lift=(q,n)=>at(q,n).accuracy[3]-at(q,n+1).accuracy[0];

// A reproducible, selected story with a matched pair on nights 1 and 12.
function fixedBook(){
 let state=38327;
 const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const b=nights.map(()=>[+(rand()<.5),...seq(37).map(()=>Math.floor(rand()*100))]);
 b[0].splice(0,4,1,19,3,11);
 b[1].splice(0,3,0,80,73);b[1][31]=95;
 return b;
}
const example=fixedBook(),isSample=b=>JSON.stringify(b)===JSON.stringify(example);
const goals=[
 ['雾从何时起','示例首夜，十塔都报西，听潮站报东。只调整共雾概率，找到使联合推断改搜东湾的最低一档。'],
 ['最后一席','每座塔和听潮站各占一席。已有几座塔时，增设听潮站首次比再建一塔多出至少 1 个百分点的准确率？只调塔数。'],
 ['再听一次','按默认设置搜完十二夜，只改一次联合推断的建议，找到至少十一艘。']
];
const steps=seq(13).map(i=>i*5);
function solved(i,q,b,r,game){
 if(!q.shared||q.g!==95||q.h!==65||!isSample(b)||r!==3)return false;
 if(i===0)return q.n===10&&q.f===steps.find(f=>predict({...q,f},10,1).rows[3].side===1);
 if(q.f!==40)return false;
 if(i===1)return q.n===seq(12).map(j=>j+1).find(n=>lift(q,n)>=.01-1e-12);
 return i===2&&q.n===10&&game.log.length===12&&game.own>=11&&game.log.filter(a=>a.chosen!==a.rows[3].side).length===1;
}
