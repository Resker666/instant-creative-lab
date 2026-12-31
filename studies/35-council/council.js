// Four experts use the default strategies from the clockhouse. The
// committee can only see their forecasts, old verdicts and past weights.
const chairs=['全记','近五潮','衰减','重学'];
const cfg=(keep=0,share=10)=>({keep,share});
const presets=[cfg(100,0),cfg(50,0),cfg(0,0),cfg(0,10)];
const rules=['平权投票','错票减半','错票出局','保底返场'];
const validCfg=q=>q&&[q.keep,q.share].every(x=>valid(x,0,100)&&x%10===0);
const equal=()=>[.25,.25,.25,.25];
function vote(w,v,last){
 const right=w[0]*v[0]+w[1]*v[1]+w[2]*v[2]+w[3]*v[3];
 const tied=Math.abs(right-.5)<1e-12;
 return {right,tied,side:tied?last:+(right>.5)};
}
// Keep a fraction of a mistaken vote. With no surviving correct voter,
// preserve relative weights. Then share part of the pool among all seats.
function settle(w,v,y,q){
 const factor=q.keep/100,share=q.share/100;
 const raw=[0,0,0,0];
 let total=0;
 for(let i=0;i<4;i++){
   raw[i]=v[i]===y?w[i]:w[i]*factor;
   total+=raw[i];
 }
 const next=[0,0,0,0];
 for(let i=0;i<4;i++)next[i]=(1-share)*(total?raw[i]/total:w[i])+share/4;
 return {raw,total,next};
}
function advice(past,w){
 const forecasts=modes.map(i=>replay(i,defaults[i],past).next);
 const v=forecasts.map(x=>x.side);
 return {v,w,forecasts,...vote(w,v,past.at(-1)??prior.at(-1))};
}
function play(z,b,orders){
 if(!valid(z,0,3)||!validBook(b)||!Array.isArray(orders)||orders.length>16)throw Error('港口或货单有误');
 const past=[],hits=[0,0,0,0];
 let w=equal(),score=0,own=0;
 const log=orders.map((q,t)=>{
   if(!validCfg(q)||!valid(q.manual,-1,1))throw Error('投票设置有误');
   const a=advice(past,w),chosen=q.manual===-1?a.side:q.manual;
   const y=verdict(z,b,t),s=settle(w,a.v,y,q);
   past.push(y);w=s.next;
   for(const i of modes)hits[i]+=+(a.v[i]===y);
   score+=+(a.side===y);own+=+(chosen===y);
   return {...a,...s,y,chosen,score,own,hits:hits.slice(),day:t+1};
 });
 return {past,log,hits,score,own,w,next:past.length===16?null:advice(past,w)};
}
const ordersFor=(q,n=16)=>seq(n).map(()=>({...q,manual:-1}));
// Build the shared tree once. Each node contains four forecasts formed
// before its two child outcomes. Each leaf holds fixed-seat totals.
let tree;
function prepare(){
 const history=prior.slice(),hits=[0,0,0,0],nodes=[];
 function fill(index,t,states){
   if(t===16){nodes[index]={hits:hits.slice(),best:Math.max(...hits)};return}
   const last=history.at(-1),v=states.map(s=>pickSide(s,last));
   nodes[index]={last,v};
   for(const y of [0,1]){
     const next=states.map((s,i)=>advance(i,defaults[i],s,history,v[i],y));
     for(const i of modes)hits[i]+=+(v[i]===y);
     history.push(y);fill(index*2+y,t+1,next);history.pop();
     for(const i of modes)hits[i]-=+(v[i]===y);
   }
 }
 fill(1,0,modes.map(i=>seed(i,defaults[i])));
 return nodes;
}
const cache=new Map();
function expected(z,q){
 if(!valid(z,0,3)||!validCfg(q))throw Error('无效参数');
 const id=[z,q.keep,q.share].join('/');
 if(cache.has(id))return cache.get(id);
 if(!tree)tree=prepare();
 const curve=days.map(t=>({day:t+1,gain:0,split:0,tie:0,weight:[0,0,0,0]}));
 const hist=seq(33).map(()=>0),experts=[0,0,0,0];
 let avg=0,oracle=0,beat=0,same=0,lose=0;
 function walk(idx,t,w,mass,score){
   const node=tree[idx];
   if(t===16){
     const gap=score-node.best;
     hist[16+gap]+=mass;avg+=mass*score;oracle+=mass*node.best;
     if(gap>0)beat+=mass;
     else if(gap===0)same+=mass;
     else lose+=mass;
     for(let i=0;i<4;i++)experts[i]+=mass*node.hits[i];
     return;
   }
   const {v,last}=node,p=risks[z][t]/100;
   const row=curve[t],g=vote(w,v,last);
   row.gain+=mass*(g.side?1-p:p);
   if(g.tied)row.tie+=mass;
   if(v[0]!==v[1]||v[0]!==v[2]||v[0]!==v[3])row.split+=mass;
   for(let i=0;i<4;i++)row.weight[i]+=mass*w[i];
   for(let y=0;y<2;y++){
     const {next}=settle(w,v,y,q);
     walk(2*idx+y,t+1,next,mass*(y?1-p:p),score+ +(y===g.side));
   }
 }
 walk(1,0,equal(),1,0);
 const result={avg,experts,oracle,beat,same,lose,curve,dist:hist.flatMap((p,j)=>p?[{gap:j-16,p}]:[])};
 cache.set(id,result);return result;
}

const islanders=['阿沫','麦穗','林泉','云锦'];
const example=[10,39,64,83,35,55,94,86,34,58,73,49,85,18,45,74];
const alternate=example.map((x,t)=>t===14?95:x);
const sameBook=(a,b)=>a.every((x,i)=>x===b[i]);
const sameCfg=(a,b)=>a.keep===b.keep&&a.share===b.share;
const tasks=[
 {title:'最后一席',text:'回潮礁示例局，错票保留 0%。让合议比最强个人多查获两次，均分比例最高能调到多少？'},
 {title:'两港兼顾',text:'不均分。骤变湾平均至少查获 10.46 次，常风港至少 12.57 次。找到最低的错票保留率。'},
 {title:'改投一票',text:'回潮礁示例局，保底返场。查完十六潮，只改投一次，让自己比本局最强个人多查获至少三次。'}
];
// The first two challenges score an entire rule on the ten-point grid.
const grid=seq(11).map(i=>10*i);
let highestShare,lowestKeep;
function meets(i,z,b,q,round){
 if(i===0){
   if(z!==3||!sameBook(b,example)||q.keep!==0)return false;
   highestShare??=grid.findLast(share=>{
     const a=play(3,example,ordersFor(cfg(0,share)));
     return a.score>=Math.max(...a.hits)+2;
   });
   return q.share===highestShare;
 }
 if(i===1){
   if(q.share!==0)return false;
   lowestKeep??=grid.find(keep=>expected(0,cfg(keep,0)).avg>=10.46&&expected(2,cfg(keep,0)).avg>=12.57);
   return q.keep===lowestKeep;
 }
 return i===2&&z===3&&sameBook(b,example)&&sameCfg(q,presets[3])&&round.log.length===16&&
   round.log.filter(r=>r.chosen!==r.side).length===1&&round.own>=Math.max(...round.hits)+3;
}

// Compare both policies on each *same* complete sequence. Marginal
// averages or the separate gap histograms cannot answer this question.
let pairs;
function paired(){
 if(pairs)return pairs;
 if(!tree)tree=prepare();
 pairs=modes.map(()=>({more:0,equal:0,less:0,gain:0}));
 function walk(idx,t,out,back,diff,mass){
   if(t===16){
     const key=diff>0?'more':diff<0?'less':'equal';
     for(const z of modes){
       pairs[z][key]+=mass[z];pairs[z].gain+=mass[z]*diff;
     }
     return;
   }
   const {v,last}=tree[idx],a=vote(out,v,last).side,b=vote(back,v,last).side;
   for(const y of [0,1]){
     const next=modes.map(z=>mass[z]*(y?100-risks[z][t]:risks[z][t])/100);
     walk(2*idx+y,t+1,settle(out,v,y,presets[2]).next,settle(back,v,y,presets[3]).next,
       diff+(b===y)-(a===y),next);
   }
 }
 walk(1,0,equal(),equal(),0,[1,1,1,1]);
 return pairs;
}
