const $=id=>document.getElementById(id),panel=$('panel'),key='coast.bank.v1';
const btn=(id,title,cls='',off=false)=>`<button id="${id}" class="${cls}" ${off?'disabled':''}>${title}</button>`;
const on=(id,fn)=>{if($(id))$(id).onclick=()=>fn()};
const pad=n=>String(n).padStart(2,'0'),when=n=>n?'第 '+n+' 天':'无';
const signed=n=>n>0?'+'+n:String(n);
const art=seq(7).map(badge);
const table=(cols,rows,mark=-1)=>`<table><thead><tr>${cols.map(c=>'<th>'+c+'</th>').join('')}</tr></thead><tbody>${
 rows.map((r,i)=>`<tr class="${i===mark?'mark':''}">${r.map(x=>'<td>'+x+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
const figures=(labels,list,red=-1)=>`<div class="figures">${labels.map((v,i)=>`<div>${v}<b class="${i===red?'red':''}">${list[i]}</b></div>`).join('')}</div>`;
const fresh=(seed=302,rumor=5,p=2,n=5)=>({seed,rumor,p,moves:Array(n).fill(null),pending:null});
let game=fresh(),cal,log,today,done,notice='';
function restore(){
 try{
   const raw=localStorage.getItem(key);
   if(!raw)return;
   const {seed,rumor,p,moves,pending}=JSON.parse(raw);
   const accepted=x=>x===null||validAction(x);
   const clean=x=>x&&{aid:x.aid,lend:x.lend};
   if(!validSeed(seed)||!timing.includes(rumor)||!Number.isInteger(p)||!plans[p]||
       !Array.isArray(moves)||moves.length>days||!moves.every(accepted)||!accepted(pending)||
       moves.length===days&&pending)throw Error();
   game={seed,rumor,p,moves:moves.map(clean),pending:clean(pending)};
 }catch{notice='无法读取存档，已打开示例'}
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(game))}
 catch{notice='无法存档，本页仍可游玩'}
}
function modal(title,html){
 $('title').textContent=title;$('sheet').innerHTML=html;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
const closePanel=()=>panel.close();
const stateName=r=>r.unpaid||r.bankDue?'期末仍有欠款':r.closed?'停业后还清':r.first?'延期后还清':'准时兑付';
const rumorTitle=r=>r?'第 '+r+' 天传出风声':'没有传闻';
const nextReceipts=d=>total(d.loans.filter(l=>l.due===d.day+1).map(l=>l.value+l.interest));
const present=()=>done?log:[...log,today];
function refresh(){
 const focus=document.activeElement?.id;
 const {seed,rumor,p,moves,pending}=game;
 cal=calendar(seed,rumor);log=simulate(cal,p,moves,moves.length);
 done=log.length===days;
 today=done?log.at(-1):simulate(cal,p,[...moves,pending],moves.length+1).at(-1);
 const d=today,s=d.start,n=d.day;
 save();
 $('clock').innerHTML=`<b>第 <strong>${pad(n)}</strong><span> / 12</span> 天</b>
 <div>${seq(days).map(i=>`<i class="${i===n-1?'today':i<n?'passed':''} ${i+1===rumor?'wave':''}"></i>`).join('')}</div>`;
 const customers=s.calls.map(c=>{
   const ask=c.need+s.backlog[c.i];
   const info=ask?'取 '+ask:s.deposits[c.i]?'存 '+s.deposits[c.i]:'已取清';
   return btn('who'+c.i,`${names[c.i]} <b>${info}</b>`,c.run||s.backlog[c.i]?'rush':!ask?'still':'');
 });
 customers.splice(2,0,btn('vault','柜中现贝　<b>'+(s.ready+d.income)+'</b>','safe'));
 $('clients').innerHTML=customers.join('');
 people.forEach(i=>on('who'+i,()=>customer(i)));
 on('vault',()=>balance(d));
 paint($('art'),d,1.27);
 $('status').textContent=notice||`日历 ${seed}　·　${plans[p]}　·　${rumorTitle(rumor)}`;
 if(done){ending();return}
 const wave=s.calls.filter(c=>c.wave&&c.free).map(c=>names[c.i]);
 const news=s.stopped?'钱庄已停业。借据继续回款，按原顺序清退存款。':
   n===days?'最后一天。先结同业拆借，再退还全部余款。':
   wave.length?wave.join('、')+'听说「钱庄的白贝快空了」。点人名看取款缘由。':
   total(s.backlog)?'昨天有 '+total(s.backlog)+' 枚未兑付。今天再有欠付就会停业。':
   n===1?'四人存入 '+total(cal.deposits)+' 枚，东家另投 '+capital+' 枚。先付取款，再决定贷多少。':
   s.recovered?'今天收回本息 '+s.recovered+' 枚。先兑付，再考虑新借据。':
   n<=7?'今天'+guilds[s.guild]+'来借钱。留多少现贝给明天？':'发贷已经结束，等借据回款。';
 $('ticker').innerHTML=`<strong>${s.stopped?'停业清退':s.gap?'柜台告急':wave.length?'海上传闻':'码头消息'}</strong><span>${news}</span>${btn('queue','看队伍','link')}`;
 on('queue',()=>detail(d));
 let heading='',text='',cards='';
 const crisis=s.gap&&!s.stopped&&n<days;
 if(crisis){
   heading=`要取 ${s.ask} 枚，筹款前差 ${s.gap} 枚`;
   cards=options(aidNames,['按顺序付款','借 20 还 22',s.offer?'换回 '+s.offer.value*3/4+' 枚':'无借据'],s.aidBlock,d.aid,0);
   text=d.aid===0?'余款排到明天。连续两天有欠付，钱庄就停业。':
     d.aid===1?'今日到账 20 枚，清算日先还 22 枚。只能借一次。':
     `转卖${guilds[s.offer.guild]}的借据，损失本金 ${s.offer.value/4} 枚，放弃利息 ${s.offer.interest} 枚。`;
 }else if(!s.stopped&&n<=7){
   heading=guilds[s.guild]+'想借钱，贷多少？';
   cards=options(lendNames,['不发新贷','贷 8 收 9','贷 16 收 19'],counter(s,0).lendBlock,d.lend,3);
   text=`现贝 ${s.ready} 枚，今天要取 ${s.ask} 枚。`+(d.issued?'预计第 '+d.issued.due+' 天收回本息。':'余下的留给储户。');
 }else{
   heading=s.stopped?'停业清退':n===days?'最后一天 · 结清':'借据回款期';
   cards=figures(['开柜现贝','收回本息','申请提款'],[s.opening,s.recovered,s.ask]);
   text=s.repay?'先归还同业 '+s.repay+' 枚，余款再付储户。':'旧欠排在新提款之前。到期借据按约定收回。';
 }
 $('desk').innerHTML=`<article><div class="spread"><h2>${heading}</h2><div class="row">${!s.stopped&&(crisis||n<=7)?btn('paths','试算结局','link'):''}${btn('why','查账面','link')}</div></div>
 ${cards}<div class="hint">${text}</div></article>
 <aside><div class="spread"><h2>收柜预演</h2><b class="hint">净值 ${d.equity} 枚　·　${n<days?'明日回款 '+nextReceipts(d):'期末清算'}</b></div>
 ${figures(['付给储户','尚欠取款','剩余现贝'],[s.ask-d.deferred,d.deferred,d.cash],d.deferred?1:-1)}
 <div class="spread">${btn('undo','退一天','link',!moves.length)}<b class="hint ${d.deferred?'alert':''}">${d.closed?'停业清退':d.deferred?names[d.queue[0].i]+'还要等':'今天能付清'}</b>${btn('reset','按计划','link',!pending)}</div>
 <div class="actions">${btn('next',n===days?'期末清算':'确认收柜　›','primary')}${n<days?btn('fast','走完十二天'):''}</div></aside>`;
 choices.forEach(j=>on('opt'+j,()=>{game.pending=crisis?{aid:j,lend:0}:{aid:0,lend:j};refresh()}));
 on('paths',()=>forecast(crisis));on('why',()=>balance(d));on('undo',undo);on('reset',()=>{game.pending=null;refresh()});
 on('next',()=>finish(false));on('fast',()=>finish(true));
 if(focus&&$(focus))$(focus).focus({preventScroll:true});
}
function options(labels,help,blocked,selected,offset){
 return `<div class="pick">${choices.map(j=>`<button id="opt${j}" aria-pressed="${j===selected}" ${blocked[j]?'disabled':''}>
 <img alt="" src="${art[offset+j]}"><b>${labels[j]}</b><small>${blocked[j]||help[j]}</small></button>`).join('')}</div>`;
}
function finish(all){
 game.moves.push(game.pending);game.pending=null;
 if(all)while(game.moves.length<days)game.moves.push(null);
 refresh();
}
function undo(){game.pending=game.moves.pop();refresh()}
function bars(path){
 const top=Math.max(1,...path.map(d=>d.deferred));
 return `<div class="chart">${path.map(d=>`<div>${d.deferred||''}<span class="${d.deferred?'miss':''}" style="height:${6+54*d.deferred/top}px"></span><em>${d.day}</em></div>`).join('')}</div>`;
}
function ending(){
 const r=report(log);
 $('ticker').innerHTML=`<strong>清算完毕</strong><span>${r.closed?'第 '+r.closed+' 天起停业。':'全程营业。'}${r.unpaid?'储户还有 '+r.unpaid+' 枚没拿回。':'四份存款已经全额兑付。'}累计发贷 ${r.lent} 枚。</span>${btn('summary','查盈亏','link')}`;
 $('desk').innerHTML=`<article><div class="spread"><h2>${stateName(r)}</h2><b class="metric">盈亏 ${signed(r.profit)}</b></div>
 ${bars(log)}
 <div class="hint">每天收柜时尚欠的取款，最高 ${r.peak} 枚。每枚多等一天记 1，累计 ${r.wait} 枚天。</div></article>
 <aside><div class="spread"><h2>同一家钱庄，再试一次</h2>${btn('undo','退一天','link')}</div>
 <div class="hint">${r.first?'第 '+r.first+' 天首次欠付时，账面净值还有 '+r.atFirst+' 枚。':'准时付清了所有取款。'}把传闻挪一天，看看借据能不能赶上。</div>
 <div class="actions">${btn('shift','改传闻日期','primary')}${btn('retry','重回缺钱那天')}</div>
 <div class="spread">${btn('card','存清算单 PNG','link')}${btn('json','下载账本','link')}${btn('strategies','比较经营法','link')}</div></aside>`;
 on('undo',undo);on('shift',()=>compare());on('strategies',comparePlans);on('json',exportBook);
 on('summary',()=>balance(today));on('card',postcard);
 const first=log.find(d=>d.start.gap&&d.day<days);
 if(!first)$('retry').textContent='回到第一天';
 on('retry',()=>rewind(first?.day||1));
}
function rewind(n){
 game.pending=game.moves[n-1]??null;game.moves=game.moves.slice(0,n-1);
 closePanel();refresh();
}

function customer(i){
 const s=today.start,c=s.calls[i];
 const heard=cal.rumor?when(cal.rumor+cal.distance[i]):'没有传闻';
 const entries=present().filter(d=>d.start.calls[i].need||d.start.backlog[i]);
 modal(names[i]+'的存折 · '+isles[i],`<h3>第 ${s.day} 天${done?'':'预演'} · ${c.reason}</h3>
 ${figures(['最初存入','今日想取','今日拿到'],[cal.deposits[i],s.backlog[i]+c.need,demandBy(today.paid)[i]])}
 <p>${cal.rumor?heard+'听到传闻。':'本局没有传闻。'}今天的紧张程度为 ${c.wave} 分传闻、${c.echo} 分邻里消息和 ${c.delay} 分欠付，共 ${c.score} 分。</p>
 <p class="inset">${names[i]}达到 ${c.target} 分就会请求提走尚未排队的全部余额。${c.run?'今天已达到这个分数。':c.reason==='日常支用'?'今天只需取日用钱。':'已经排队的款项不会再报一遍。'}</p>
 ${table(['日','新申请','旧欠','实付','仍在等','存款余额'],entries.map(d=>[d.day,d.start.calls[i].need,d.start.backlog[i],demandBy(d.paid)[i],demandBy(d.queue)[i],d.after[i]]))}
 <p class="hint">传闻沿四岛环线一天走一站，首岛得 5 分，两侧各得 3 分，对岸得 2 分。昨天每有一人因紧张而提款，加 1 分。有欠付再加 3 分。停业清退和期末结清优先于这些规则。</p>`);
}
function accounts(){
 const d=today;
 modal('四份存折 · 第 '+d.day+' 天'+(done?'':'预演'),`
 <p>开业时四人共存入 ${total(cal.deposits)} 枚，东家出资 ${capital} 枚。每人一份活期存款，随时可取，不计息。</p>
 ${table(['储户','存入','晨间余额','今日付出','仍在等','收柜余额'],people.map(i=>[btn('account'+i,names[i],'link'),cal.deposits[i],d.start.deposits[i],demandBy(d.paid)[i],demandBy(d.queue)[i],d.after[i]]))}
 <p class="hint">点人名查每次取款。「仍在等」包含在存款余额里。取款时白贝离开钱庄，放贷时白贝换成借据。</p>`);
 people.forEach(i=>on('account'+i,()=>customer(i)));
}
function bills(){
 const l=present(),all=l.map(d=>d.issued).filter(Boolean);
 const rows=all.map(b=>{
   const sale=l.find(d=>d.sold?.day===b.day);
   const status=sale?'第 '+sale.day+' 天售得 '+sale.income:b.due<=today.day?'已到账':'等回款';
   return [b.day,guilds[b.guild],b.value,b.due,b.value+b.interest,status];
 });
 modal('借据簿 · 含第 '+today.day+' 天'+(done?'':'预演'),`
 ${all.length?table(['贷出日','借方','本金','到期日','本息','状态'],rows):'<h3>尚未放贷</h3>'}
 <p>第 1 至 7 天每天最多放一笔。短单贷 8 枚，两天后收 9 枚。长单贷 16 枚，五天后收 19 枚。商户到期都会还清。</p>
 <p>缺钱时能转卖一张未到期借据。先卖本金最大的一张，同额选最晚到期的。接手人立刻付本金的四分之三，日后由他收本息。转卖或拆借当天不发新贷。</p>
 <div class="inset">${today.credit?'第 '+today.credit+' 天向同行借入 20 枚，'+(today.liability?'待归还 '+today.liability+' 枚。':'已还清 22 枚。'):'尚未用过同业拆借。'}</div>`);
}
function balance(d){
 const s=d.start,assets=d.cash+principal(d.loans),debt=total(d.after)+d.liability;
 modal('第 '+d.day+' 天 · '+(!done&&d===today?'预演':'收柜')+'账面',`
 ${figures(['资产','负债','净值'],[assets,debt,d.equity],d.equity<0?2:-1)}
 ${table(['资产','枚','负债','枚'],[['柜中现贝',d.cash,'未提存款',total(d.after)],['未到期本金',principal(d.loans),'应还同行',d.liability]])}
 <div class="inset">现贝 ${d.cash} ＋ 借据本金 ${principal(d.loans)} − 存款 ${total(d.after)} − 同行欠款 ${d.liability} ＝ 净值 ${d.equity}</div>
 <p>开业本金 ${capital} 枚，至今盈亏 ${signed(d.equity-capital)} 枚。${d.deferred?'取款还差 '+d.deferred+' 枚。':'当天的取款都付清了。'}${d.deferred&&d.equity>0?'净值为正，借据还没到期，今天却拿不出足够的现贝。':''}</p>
 <div class="hint">已收利息 ${total(present().slice(0,d.day).flatMap(v=>v.start.mature).map(b=>b.interest))} 枚，转卖折损 ${total(present().slice(0,d.day).map(v=>v.sold?v.sold.value/4:0))} 枚，拆借费 ${d.credit?2:0} 枚。</div>
 <h3>现贝去了哪里</h3>
 <p>开柜 ${s.opening}，收回本息 ${s.recovered}，还同行 ${s.repay}，临时筹款 ${d.income}，给储户 ${s.ask-d.deferred}，贷出 ${d.issued?.value||0}，剩 ${d.cash} 枚。</p>
 <p class="hint">欠付仍计入存款。利息到手才入账，拆借费当日计入负债。转卖借据时只确认本金折损。</p>`);
}
function detail(d){
 const s=d.start,preview=!done&&d===today;
 let cash=s.ready+d.income;
 const rows=s.queue.map(q=>{
   const payout=Math.min(q.amount,cash);cash-=payout;
   return [names[q.i],q.day===s.day?s.calls[q.i].reason:'第 '+q.day+' 天旧欠',q.amount,payout,q.amount-payout];
 });
 modal('第 '+s.day+' 天 · '+(preview?'队伍预演':'兑付记录'),`
 <p>开柜 ${s.opening} 枚，到账本息 ${s.recovered} 枚。${s.repay?'先还同行 '+s.repay+' 枚。':''}${d.income?aidNames[d.aid]+'筹得 '+d.income+' 枚。':''}可付 ${s.ready+d.income} 枚，要取 ${s.ask} 枚。</p>
 ${rows.length?table(['储户','缘由','申请','实付','欠付'],rows):'<h3>今天无人排队</h3>'}
 <p class="hint">先到先付，旧欠排在新申请前。新队伍从${names[s.first]}开始，沿潮生、小满、北辰、南星依次循环。</p>
 <p>${d.issued?'贷给'+guilds[d.issued.guild]+' '+d.issued.value+' 枚，第 '+d.issued.due+' 天收回。':'没有新贷款。'}${d.closed?'第 '+d.closed+' 天收柜时已停业。':d.deferred?'如果明天还有欠付，就会停业。':''}</p>
 ${d.skipped.length?'<p>未执行的指令因'+d.skipped.join('、')+'而取消。</p>':''}
 <div class="actions">${btn('auditDay','看这天的账面','primary')}${!preview?btn('rewind','从这天重做'):''}</div>
 ${!preview?'<p class="hint">重做会舍弃当天及之后的记录。</p>':''}`);
 on('auditDay',()=>balance(d));on('rewind',()=>rewind(s.day));
}
function journal(){
 modal('钱庄账簿 · 已收柜 '+log.length+' 天',`
 <p>日历 ${cal.seed}　·　${plans[game.p]}　·　${rumorTitle(cal.rumor)}</p>
 ${log.length?table(['日期','回款','取款','未付','放贷','现贝','净值'],log.map(d=>[btn('day'+d.day,pad(d.day)+(d.deferred?' !':''),'link'),d.start.recovered,d.start.ask,d.deferred,d.issued?.value||0,d.cash,d.equity])):'<p>收柜后这里会出现记录。</p>'}
 <p class="hint">点日期看排队次序和收柜账面。! 表示有欠付。「取款」含上日未付。${notice}</p>
 <div class="actions">${btn('book','下载已收柜账本 JSON','primary')}${btn('openBills','借据簿')}</div>`);
 log.forEach(d=>on('day'+d.day,()=>detail(d)));on('book',exportBook);on('openBills',bills);
}
function outcomes(paths,labels,mark=-1){
 return table(['安排','首次欠付','停业日','峰值','枚天','盈亏'],paths.map((l,i)=>{
   const r=report(l);
   return [labels[i],r.first||'—',r.closed||'—',r.peak,r.wait,signed(r.profit)];
 }),mark);
}
const unitsNote='峰值为收柜时最多欠付的枚数。每枚等一晚记 1 枚天，最后一天仍欠的也记 1。盈亏以开业的 6 枚本金为基准。';
const instructions=()=>done?game.moves:game.moves.concat([game.pending]);
function forecast(crisis){
 const s=today.start;
 const block=crisis?s.aidBlock:counter(s,0).lendBlock;
 const ids=choices.filter(j=>!block[j]);
 const acts=ids.map(j=>crisis?{aid:j,lend:0}:{aid:0,lend:j});
 const paths=acts.map(a=>simulate(cal,game.p,[...game.moves,a]));
 const labels=ids.map(j=>btn('pick'+j,(crisis?aidNames:lendNames)[j],'link'));
 const chosen=ids.indexOf(crisis?today.aid:today.lend);
 modal('第 '+s.day+' 天 · 换个决定会怎样？',`
 <p>只换今天的决定。明天起由「${plans[game.p]}」接手，一直推演到第十二天。</p>
 ${outcomes(paths,labels,chosen)}
 <div class="hint">${unitsNote}</div>
 ${table(['今天','全程放贷','收息','转卖折损','期末欠储户'],paths.map((l,i)=>{
   const r=report(l);return [(crisis?aidNames:lendNames)[ids[i]],r.lent,r.interest,r.lost,r.unpaid];
 }),chosen)}
 <div class="inset">点第一张表中的选项带回柜台，确认收柜前还可以更改。拆借费另计 2 枚。</div>`);
 ids.forEach((j,i)=>on('pick'+j,()=>{game.pending=acts[i];closePanel();refresh()}));
}
function compare(fixed=false){
 const moves=fixed?fixedPortfolio():instructions(),p=fixed?2:game.p;
 const paths=timing.map(r=>simulate(calendar(game.seed,r),p,moves));
 const labels=timing.map(r=>btn('try'+r,r?'第 '+r+' 天':'无传闻','link'));
 modal('同一条传闻，哪天传开？',`
 <div class="row">${btn("regular","本局计划",fixed?"":"primary")}${btn("fixed","锁定前三天借据",fixed?"primary":"")}</div>
 <p>「白帆钱庄的白贝快空了。」从${isles[cal.origin]}传出，沿两侧一天走一站。初始存款、日常开支、到期条款都不变。</p>
 ${outcomes(paths,labels,timing.indexOf(game.rumor))}
 <div class="hint">${unitsNote}</div>
 <div class="inset">点日期试算。${fixed?"前三天优先长单，此后不再放贷，不筹款，不用手动指令。所有路线持有相同借据。":"沿用「"+plans[p]+"」经营，保留手动指令，执行不了就跳过。自动放贷会随现贝变化。"}</div>`);
 on('fixed',()=>compare(true));on('regular',()=>compare());
 timing.forEach((r,j)=>on('try'+r,()=>branch(r,paths[j],fixed)));
}
function branch(r,alt,fixed){
 const p=fixed?2:game.p,m=fixed?fixedPortfolio():instructions();
 const current=simulate(cal,p,m),result=report(alt);
 const missed=alt.filter(d=>d.skipped.length).map(d=>'第 '+d.day+' 天'+d.skipped.join('、'));
 modal('试算 · '+rumorTitle(r),`
 ${outcomes([current,alt],['原来','改后'],1)}
 <h3>改后 · ${stateName(result)}</h3>${bars(alt)}
 <p class="hint">柱高表示收柜时还欠储户的取款。${missed.length?'跳过手动指令，原因是'+missed.join('，')+'。':'没有跳过手动指令。'}</p>
 <p>${result.closed?'第 '+result.closed+' 天收柜时连续两天有欠付。':'钱庄经营到最后。'}${result.first?'首次欠付时净值 '+result.atFirst+' 枚。':''}期末未兑存款 ${result.unpaid} 枚。</p>
 <p class="hint">${fixed?"两行均锁定前三天借据。":""}采用会用这条十二天的记录替换当前进度，之后可从任一天重做。</p>
 <div class="actions">${btn('apply','采用这条路线','primary')}${btn('back','返回日期表')}</div>`);
 on('back',()=>compare(fixed));
 on('apply',()=>{game.p=p;game.rumor=r;game.moves=seq(days).map(i=>m[i]??null);game.pending=null;closePanel();refresh()});
}
function comparePlans(){
 const paths=plans.map((_,p)=>simulate(cal,p));
 modal('六种经营法 · '+rumorTitle(cal.rumor),`
 ${outcomes(paths,plans,game.p)}
 <p class="hint">从第一天开始，均不采用你的手动指令。青色是本局的自动计划。${unitsNote}</p>
 <h3>谁在留钱，谁在等回款</h3>
 <p>只留现贝不发贷。只贷短单最多贷 8 枚。优先长单先试贷 16 枚，不够时再试 8 枚。留足二十在此基础上要求贷完至少还有 20 枚。</p>
 <p>最后两种也优先长单。遇到缺口时，分别尝试一次性拆借或每天转卖一张借据。其他经营法都不临时筹款。</p>
 ${btn('switch','选计划重新开业','primary')}`);
 on('switch',configure);
}

function configure(){
 const select=(id,items)=>`<select id="${id}">${items.map(([v,label,on])=>`<option value="${v}" ${on?'selected':''}>${label}</option>`).join('')}</select>`;
 modal('重新开业',`<p>确定后会覆盖当前进度。日历号决定四份存款、取款顺序、紧张分数门槛和日常开支。</p>
 <label>日历号　<input type="number" id="seed" min="1" max="9999" step="1" value="${game.seed}"></label>
 <label>传闻日　${select('rumor',timing.map(v=>[v,rumorTitle(v),game.rumor===v]))}</label>
 <label>经营法　${select('plan',plans.map((label,i)=>[i,label,game.p===i]))}</label>
 <p id="warning" class="alert"></p><div class="actions">${btn('begin','从第一天开始','primary')}${btn('save','下载账本')}</div>
 <h3>三个示例</h3>
 <div class="lineup">${btn('demo','302 号 · 柜台缺钱')}${btn('sale','230 号 · 转卖借据')}${btn('windfall','1564 号 · 借后再贷')}</div>
 <p class="hint">302 号从第六天接手。230 号从第一天开始，按计划转卖借据，留意清算时还剩多少本金。1564 号刚借到钱，试试第六天要不要继续放贷。</p>`);
 const restart=x=>{game=x;closePanel();refresh()};
 on('begin',()=>{
   const seed=$('seed').valueAsNumber;
   if(!validSeed(seed)){$('warning').textContent='请输入 1 到 9999 之间的整数。';return}
   restart(fresh(seed,Number($('rumor').value),Number($('plan').value),0));
 });
 on('windfall',()=>restart(fresh(1564,7,4,5)));on('demo',()=>restart(fresh()));on('sale',()=>restart(fresh(230,4,5,0)));on('save',exportBook);
}
function download(url,file){
 const link=document.createElement('a');link.href=url;link.download=file;
 document.body.appendChild(link);link.click();link.remove();
}
function exportBook(){
 const content=JSON.stringify({version:1,cal,plan:plans[game.p],moves:game.moves,names,guilds,capital,log,
   result:done?report(log):null},null,2);
 const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));
 download(url,'bank-'+cal.seed+'.json');setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function postcard(){
 const r=report(log),image=surface(1440,1138),top=surface(BW,BH);
 const snap=log.find(d=>d.start.gap)||log[cal.rumor?cal.rumor-1:0];
 paint(top,snap,1.27);
 const c=image.getContext('2d');c.imageSmoothingEnabled=false;
 c.fillStyle='#fff0c5';c.fillRect(0,0,1440,1138);c.drawImage(top,0,0,1440,408);
 function write(txt,x,y,size,color='#382536',align='left'){
   c.font='bold '+size+'px sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(txt,x,y);
 }
 write('白帆钱庄',720,58,36,'#fff2a3','center');
 write('第 '+snap.day+' 天   ·   柜中可付 '+(snap.start.ready+snap.income)+' 枚',720,385,30,'#fff5c9','center');
 write('白帆钱庄   /   十二日清算单',56,501,48);
 write('日历 '+cal.seed+'   ·   '+rumorTitle(cal.rumor),1374,498,32,'#885041','right');
 write(stateName(r),56,586,46,'#08635b');
 write('放贷 '+r.lent+' 枚   ·   最高欠付 '+r.peak+' 枚   ·   盈亏 '+signed(r.profit)+' 枚',1374,582,35,'#08635b','right');
 const scale=205/Math.max(1,...log.flatMap(d=>[d.start.ask,d.start.ready+d.income]));
 for(const d of log){
   const x=51+112*(d.day-1),a=d.start.ready+d.income,b=d.start.ask;
   for(const [v,col,j] of [[a,'#118779',0],[b,'#bc4326',1]]){
     c.fillStyle=col;c.fillRect(x+j*44,911-v*scale,39,v*scale);
     write(v,x+19+j*44,900-v*scale,24,col,'center');
   }
   write(pad(d.day),x+41,955,26,'#714543','center');
 }
 c.fillStyle='#855638';c.fillRect(39,911,1360,3);
 write('每天可付现贝',54,663,29,'#118779');write('取款申请（含旧欠）',315,663,29,'#bc4326');
 write('首次欠付   '+when(r.first)+'　 /　 停业   '+when(r.closed)+'　 /　 期末欠储户   '+r.unpaid+' 枚',54,1052,34);
 download(image.toDataURL(),'bank-'+cal.seed+'-12.png');
}
on('help',()=>modal('经营十二天的白帆钱庄',`
 <h3>让四位储户准时拿到钱</h3>
 <p>点人名看取款缘由，点「看队伍」看谁先领钱。未兑的部分明天先付，连续两天收柜时都有欠付就停业。停业后只收回贷款、退还存款，到第十二天统一结清。</p>
 <h3>现贝和借据</h3>
 <p>开业时四人存钱，东家另投 6 枚。前七天每天可发一笔贷款。商户会准时还本付息，但没到期的借据不能直接交给储户。遇到缺口可向同行拆借一次，或把一张借据以本金的七五折卖掉。</p>
 <h3>先试一次，再改一天</h3>
 <p>示例从第六天接手。选一种处理方式，点「确认收柜」走一天，或点「走完十二天」保留今天的选择，之后按经营法自动决定。账簿里能回到过去任一天。</p>
 <p>在「改传闻日」里点「锁定前三天借据」，看看同样的贷款能否赶上提款。两种对照都先试算，点采用才会替换进度。</p>
 <p class="hint">虚构的简化模型，金额单位为白贝。可离线运行，浏览器允许时自动存档。</p>`));
on('compare',compare);on('plans',comparePlans);on('journal',journal);on('new',configure);
on('accounts',accounts);on('bills',bills);on('close',closePanel);
useCanvas($('seal'));shell(26,26);
restore();refresh();
let lastTick=0;
function animate(t){
 if(!panel.open&&t-lastTick>72){paint($('art'),today,t/1000);lastTick=t}
 requestAnimationFrame(animate);
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(animate);
document.body.dataset.ready='yes';
