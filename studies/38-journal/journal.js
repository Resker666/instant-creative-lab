// The observer sees ten reports, one acoustic call and the disclosed
// positions from earlier nights. Weather, reflection and skill are hidden.
const seq=n=>Array.from({length:n},(_,i)=>i),nights=seq(12),modes=seq(4),counts=seq(11);
const names=['西湾','东湾'],letters='ABCDEFGHIJ',rules=['灯塔多数','开局判断','只学散雾','逐夜学习'];
const priors=[0,.01,.1,1,5,10,25,50,75,90,95,99,100];
const valid=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const bin=[1,10,45,120,210,252,210,120,45,10,1];
// Probability that exactly j towers point to the correct bay. The same
// coefficients apply in both directions by west/east symmetry.
function distribution(shared,p,f,g){
 const mass=(x,j)=>bin[j]*x**j*(1-x)**(10-j);
 const rate=p*(1-f)+f/2;
 const prob=counts.map(j=>shared?(1-f)*mass(p,j)+f*(mass(g,j)+mass(1-g,j))/2:mass(rate,j));
 return {p,f,g,rate,prob};
}
function hypotheses(shared){
 const models=[];
 for(const p of [.7,.8,.9])for(const f of [.2,.4,.6]){
   for(const g of shared?[.85,.95,1]:[null])models.push(distribution(shared,p,f,g));
 }
 return models;
}
const families=[hypotheses(false),hypotheses(true)];
const mix=(a,b,w)=>a*(1-w)+b*w;
function posterior(w,l,r){
 return w*r/mix(l,r,w);
}
function family(models,weights){
 const prob=counts.map(j=>sum(models.map((m,i)=>weights[i]*m.prob[j])));
 const rate=sum(models.map((m,i)=>weights[i]*m.rate));
 const f=sum(models.map((m,i)=>weights[i]*m.f));
 return {weights,prob,rate,f};
}
function state(r,prior,hits,n,bf,strength){
 const w=posterior(prior/100,1,bf);
 const h=(2*strength+hits)/(3*strength+n);
 return {r,w,n,hits,h,bf,prior,strength,rate:mix(r[0].rate,r[1].rate,w),f:r[1].f};
}
function initial(prior,strength=1){
 if(!priors.includes(prior)||![1,10].includes(strength))throw Error('先验档位有误');
 return state(families.map(ms=>family(ms,ms.map(()=>1/ms.length))),prior,0,0,1,strength);
}
function forecast(s,k,ear,weight=s.w){
 // k western lights means k correct if west and 10-k correct if east.
 const audioWest=ear?1-s.h:s.h;
 const likelihood=s.r.map(x=>[x.prob[k]*audioWest,x.prob[10-k]*(1-audioWest)]);
 const left=mix(likelihood[0][0],likelihood[1][0],weight);
 const right=mix(likelihood[0][1],likelihood[1][1],weight);
 return {p:left/(left+right),mid:posterior(weight,...likelihood.map(sum))};
}
function choice(p){
 const tie=Math.abs(p-.5)<1e-12;
 return {p,tie,side:tie?0:+(p<.5)};
}
function predict(s,v,ear,start){
 const k=v.filter(x=>x===0).length,a=forecast(s,k,ear);
 return {v,ear,k,before:s.w,mid:a.mid,h:s.h,rate:s.rate,f:s.f,rows:[
  {side:+(k<5),tie:k===5,p:null},choice(forecast(start,k,ear).p),
  choice(forecast(s,k,ear,0).p),choice(a.p)
 ]};
}
// Once the location is known, the audio likelihood is the same in
// both families. Update from the previous night exactly once.
function learn(s,j,heard){
 const prob=s.r.map(x=>x.prob[j]);
 const r=families.map((ms,z)=>family(ms,ms.map((m,i)=>s.r[z].weights[i]*m.prob[j]/prob[z])));
 return state(r,s.prior,s.hits+heard,s.n+1,s.bf*prob[1]/prob[0],s.strength);
}
const proper=b=>Array.isArray(b)&&b.length===12&&b.every(a=>Array.isArray(a)&&a.length===12&&a.every(v=>valid(v,0,1)));
function play(prior,b,orders,strength=1){
 if(!proper(b)||!Array.isArray(orders)||orders.length>12||!orders.every(x=>valid(x,0,1)))throw Error('航海记录有误');
 const start=initial(prior,strength),log=[],scores=[0,0,0,0];let s=start,own=0;
 for(const t of nights){
   const [y,ear,...v]=b[t],a=predict(s,v,ear,start);
   if(t===orders.length)return {log,scores,own,next:a,state:s};
   const j=y?10-a.k:a.k,prob=s.r.map(x=>x.prob[j]),chosen=orders[t];
   s=learn(s,j,+(ear===y));
   own+=+(chosen===y);modes.forEach(i=>scores[i]+=+(a.rows[i].side===y));
   log.push({...a,y,chosen,j,prob,after:s.w,nextRate:s.rate,nextH:s.h,nextF:s.f,own,scores:scores.slice()});
 }
 return {log,scores,own,next:null,state:s};
}
const auto=(prior,b,i,strength=1)=>play(prior,b,nights.map(()=>0),strength).log.map(a=>a.rows[i].side);
// Same physical setup as study 37. No access to these values from the learner.
function randomBook(shared,rnd=Math.random){
 return nights.map(()=>{
   const y=+(rnd()<.5),ear=y^+(rnd()>=.65);
   let fog,glint;
   const v=seq(10).map(i=>{
     if(!i||!shared){fog=rnd()<.4;glint=+(rnd()<.5)}
     return (fog?glint:y)^+(rnd()>=(fog?.95:.8));
   });
   return [y,ear,...v];
 });
}

// Deliberately paired reports. The first night and all reports on
// night two match. Only the second disclosed location differs at first.
function story(shared){
 let x=shared?3831:3877;
 const b=randomBook(shared,()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296));
 b[0]=[1,1,...seq(10).fill(0)];b[1]=[+shared,1,...seq(10).fill(0)];
 return b;
}
const example=story(true),rare=story(false);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const titleOf=b=>same(b,example)?'回声局':same(b,rare)?'巧合局':'盲测局';

const goals=[
 ['留一线可能','回声局。让首夜结算后共雾可信度超过一半。起始信任最低要选哪一档？'],
 ['识破巧合','巧合局，起始信任 1%。在共雾可信度首次回落到一半以下的那一夜停下。可撤回。'],
 ['补救一夜','回声局，起始信任 1%，听潮慢更新。第六夜接手，只改一次逐夜学习的建议，十二夜找回十艘。']
];
function solved(i,b,prior,strength,game){
 if(i===0)return same(b,example)&&prior===priors.find(p=>play(p,b,[0]).state.w>.5);
 if(prior!==1)return false;
 if(i===1)return same(b,rare)&&game.log.length===play(1,rare,nights.map(()=>0)).log.findIndex(a=>a.after<.5)+1;
 return i===2&&strength===10&&same(b,example)&&game.log.length===12&&game.own===10&&game.log.filter(a=>a.chosen!==a.rows[3].side).length===1;
}
