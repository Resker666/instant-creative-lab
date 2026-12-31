// Each tide has exactly one offending ship. 0 = 松塔, 1 = 暮鸥.
// A rule receives the outcomes of closed tides only, never the risk schedule.
const seq=n=>Array.from({length:n},(_,i)=>i),days=seq(16),modes=seq(4);
const ships=['松塔','暮鸥'],ports=['骤变湾','缓流岛','常风港','回潮礁'];
const titles=['全部保留','最近几潮','逐潮衰减','响钟重学'];
const prior=[0,0,1,0,0,1,0,0];
const risks=[
 days.map(j=>j<8?80:20),
 [80,80,80,80,80,75,65,55,45,35,25,20,20,20,20,20],
 days.map(()=>80),
 days.map(j=>j>=8&&j<12?20:80)
];
const values=[[0],seq(12).map(i=>i+1),seq(21).map(i=>i*5),seq(6).map(i=>i+1)];
const defaults=[0,5,75,3];
const valid=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const validRule=(m,k)=>valid(m,0,3)&&values[m].includes(k);
const validBook=b=>Array.isArray(b)&&b.length===16&&b.every(x=>valid(x,0,99));
const draw=()=>days.map(()=>Math.floor(100*Math.random()));
const verdict=(z,b,j)=>+(b[j]>=risks[z][j]);
const labels=(z,b,n)=>seq(n).map(j=>verdict(z,b,j));
// Given a tie, choose the last known offender. Fixed training data do
// not trigger alarms. An alarm keeps the entire run of missed cases.
function seed(m,k){
 const xs=m===1?prior.slice(-k):prior,d=m===2?k/100:1;
 let l=0,r=0;
 for(const y of xs){l=l*d+(1-y);r=r*d+y}
 return {l,r,streak:0,start:prior.length-xs.length};
}
const pickSide=(s,last)=>Math.abs(s.r-s.l)<1e-12?last:+(s.r>s.l);
function advance(m,k,s,history,guess,y){
 const decay=m===2?k/100:1;
 let l=s.l*decay+(1-y),r=s.r*decay+y,streak=0,start=s.start,ring=false;
 if(m===1&&history.length>=k){
   const out=history[history.length-k];
   l-=1-out;r-=out;start++;
 }
 if(m===3&&guess!==y){
   streak=history.at(-1)===y?s.streak+1:1;
   if(streak===k){
     l=k*(1-y);r=k*y;start=history.length+1-k;
     streak=0;ring=true;
   }
 }
 return {l,r,streak,start,ring};
}
function replay(m,k,past){
 if(!validRule(m,k))throw Error('记忆参数无效');
 const history=prior.slice(),log=[];
 let s=seed(m,k),hits=0,flips=0,rings=0;
 const snapshot=()=>({side:pickSide(s,history.at(-1)),left:s.l/(s.l+s.r),
   l:s.l,r:s.r,start:s.start,streak:s.streak});
 for(const y of past){
   const pred=snapshot();
   if(log.length&&log.at(-1).side!==pred.side)flips++;
   s=advance(m,k,s,history,pred.side,y);
   history.push(y);
   hits+=+(pred.side===y);rings+=+s.ring;
   log.push({...pred,y,ring:s.ring,hits});
 }
 return {m,k,log,hits,flips,rings,next:past.length<16?snapshot():null};
}
function inspect(z,b,orders){
 if(!valid(z,0,3)||!validBook(b)||!Array.isArray(orders)||orders.length>16)
   throw Error('无效的签册');
 const past=[];
 let hits=0;
 const log=orders.map(({m,k,manual},j)=>{
   if(!valid(manual,-1,1))throw Error('错误的船号');
   const pred=replay(m,k,past).next;
   const side=manual<0?pred.side:manual;
   const y=verdict(z,b,j);
   past.push(y);hits+=+(side===y);
   return {tide:j+1,pred,side,y,hits};
 });
 return {past,log,hits};
}
function evidence(m,k,past){
 const state=replay(m,k,past).next;
 const history=prior.concat(past);
 return history.map((y,j)=>{
   const age=history.length-1-j;
   const weight=j<state.start?0:m===2?(k/100)**age:1;
   return {y,age,weight,share:weight/(state.l+state.r)};
 });
}
// Traverse all 2^16 paths. A prefix contributes its probability mass to
// the current recommendation BEFORE either of the two outcomes is visited.
const cache=new Map();
function expected(z,m,k){
 if(!valid(z,0,3)||!validRule(m,k))throw Error('无效的规则或港口');
 const id=z+'/'+m+'/'+k;
 if(cache.has(id))return cache.get(id);
 const curve=days.map(j=>({tide:j+1,right:0,gain:0,ring:0,flip:0}));
 const dist=seq(17).map(()=>0),history=prior.slice();
 let any=0;
 function visit(t,s,last,score,alerted,mass){
   if(t===16){
     dist[score]+=mass;
     if(alerted)any+=mass;
     return;
   }
   const g=pickSide(s,history.at(-1)),row=curve[t],p=risks[z][t]/100;
   if(g)row.right+=mass;
   if(t&&last!==g)row.flip+=mass;
   row.gain+=mass*(g?1-p:p);
   for(let y=0;y<2;y++){
     const child=advance(m,k,s,history,g,y),w=mass*(y?1-p:p);
     if(child.ring)row.ring+=w;
     history.push(y);
     visit(t+1,child,g,score+ +(y===g),alerted||child.ring,w);
     history.pop();
   }
 }
 visit(0,seed(m,k),-1,0,false,1);
 let total=0,flips=0,rings=0;
 for(const row of curve){
   total+=row.gain;row.hits=total;flips+=row.flip;rings+=row.ring;
 }
 const first=curve.find(row=>row.tide>=9&&risks[z][row.tide-1]<50&&row.right>.5+1e-12);
 const summary={total,early:curve[7].hits,late:total-curve[7].hits,flips,rings,any,
   cross:first?.tide??null,curve,dist};
 cache.set(id,summary);
 return summary;
}

// The same three unusual slips occur in both the shift and false-alarm demos.
const example=[10,39,64,7,83,33,94,3,84,93,85,48,8,35,58,74];
const tasks=[
 {title:'几潮刚好',m:1,z:0,text:'调整窗口，让骤变湾平均查获至少 11 次。'},
 {title:'给旧案几成分量',m:2,z:0,text:'用同一衰减比例，让骤变湾平均查获至少 10.9 次，常风港至少 12 次。'},
 {title:'别让钟白响',m:3,z:2,text:'常风港十六潮内响过钟的概率低于 10%，骤变湾平均查获至少 10 次。'}
];
function meets(i,m,k){
 if(!valid(i,0,2)||tasks[i].m!==m)return false;
 const x=expected(0,m,k),stable=expected(2,m,k);
 return i===0?x.total>=11:i===1?x.total>=10.9&&stable.total>=12:stable.any<.1&&x.total>=10;
}
