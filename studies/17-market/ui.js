const $=id=>document.getElementById(id),panel=$('panel'),key='bay.market.17.v1';
const button=(id,label,cls='',off=false)=>`<button id="${id}" class="${cls}" ${off?'disabled':''}>${label}</button>`;
const listen=(id,fn)=>{if($(id))$(id).onclick=fn};
const icons=Array.from({length:7},(_,j)=>item(j).toDataURL());
const icon=k=>`<img alt="" src="${icons[k]}">`;
const pad=n=>String(n).padStart(2,'0');
const table=(labels,rows,mark=-1)=>`<table><thead><tr>${labels.map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
<tbody>${rows.map((row,i)=>`<tr class="${i===mark?'mark':''}">${row.map(x=>'<td>'+x+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
const fresh=(seed=25,tide=1,n=3)=>({seed,tide,moves:Array(n).fill(null),pending:null,focus:0});
let state=fresh(),log,start,day,order,done,notice='';
function save(){
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{notice='无法存档，当前页面仍可游玩'}
}
function restore(){
 try{
   const raw=localStorage.getItem(key);
   if(raw===null)return;
   const {seed,tide,moves,pending,focus}=JSON.parse(raw);
   if(!validSeed(seed)||!three.includes(tide)||!four.includes(focus)||!Array.isArray(moves)||
      moves.length>END||!moves.every(validMove)||!validMove(pending)||moves.length===END&&pending)throw Error();
   const clean=m=>m&&{buyer:m.buyer,unit:m.unit};
   const all=moves.concat(pending?[pending]:[]).map(clean);
   if(run(seed,{tide,moves:all,end:all.length}).some(d=>d.skipped))throw Error();
   state={seed,tide,moves:moves.map(clean),pending:clean(pending),focus};
 }catch{notice='存档无法读取，已回到示例日历'}
}
function modal(title,body){
 $('title').textContent=title;
 $('sheet').innerHTML=body;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
const short=o=>o.swap?'互换':!o.ok?'没买到':(o.debt?'赊':'付')+['贝','铜','米'][o.k];
const ticket=o=>o.swap?goods[o.buyer]:!o.ok?'未成交':
 o.debt?`付 ${o.down} 赊 ${o.debt} ${units[o.k]}`:amount(o.k,o.down);
const payment=o=>o.swap?'用'+goods[o.buyer]+'直接换':!o.ok?'没买到':
 o.debt?`先付 ${amount(o.k,o.down)}，赊 ${o.debt} ${units[o.k]}`:'付 '+amount(o.k,o.down);
function explain(o){
 const i=o.buyer,j=o.seller;
 if(o.swap)return traders[j]+'也想要'+goods[i]+'，两人直接互换。';
 if(day.day<OPEN)return '前三天只换实物。'+traders[j]+'想要'+goods[day.wants[j]]+'，没有收下'+goods[i]+'。';
 if(o.manual)return payment(o)+'。'+(o.debt?'明早起扣款，给三天还清。':'已改好这笔，收市前可撤回。');
 if(state.pending)return traders[state.pending.buyer]+'已改付。再选一笔会替换刚才的安排。';
 if(!o.ok)return o.options.some(a=>!a.reason)?'现钱不够。点亮着的选项担保差额，或放弃这笔。':'手里付得起的，摊主不收。可以看看其他买家。';
 return '每天能改一笔。'+(o.options.some(a=>!a.reason&&a.gap)?'点选赊账会用掉一张担保。':'不改就由买家自己决定。');
}
function refresh(){
 const prevId=document.activeElement?.id;
 const {seed,tide,moves,pending,focus}=state;
 done=moves.length===END;
 log=run(seed,{tide,moves,end:moves.length});
 start=done?null:morning(seed,log,tide);
 day=done?log.at(-1):closeMarket(start,pending);
 order=day.orders[focus];
 save();
 const n=day.day,o=order;
 $('clock').innerHTML=`<b>第 <strong>${pad(n)}</strong><span> / 18</span> 天</b><div>${Array.from({length:END},(_,i)=>`<i class="${i===n-1?'today':i<n?'passed':''}"></i>`).join('')}</div>`;
 $('caption').innerHTML=`<span><small>买家</small>${traders[focus]}</span><span>${ticket(o)} ⇄ ${goods[o.seller]}</span><span><small>摊主</small>${traders[o.seller]}</span>`;
 $('tabs').innerHTML=day.orders.map((a,i)=>`<button id="buyer${i}" aria-pressed="${i===focus}">${icon(a.seller)}<b>${traders[i]}要${goods[a.seller]}</b><small>${a.manual?'★ ':''}${short(a)}</small></button>`).join('');
 four.forEach(i=>listen('buyer'+i,()=>{state.focus=i;refresh()}));
 scene($('scene'),o,1.5);
 $('status').textContent=notice||`日历 ${pad(seed)}　·　第 10 天${['无贝潮','各得 12 枚白贝','潮生独得 48 枚'][tide]}`;
 if(done){ending();return}
 const cards=o.options.map(({k,have,gap,reason})=>{
   const tip=reason||(gap?'有 '+have+' · 赊 '+gap+' '+units[k]:'持有 '+have+' '+units[k]);
   return `<button id="pay${k}" aria-pressed="${k===o.k}" ${reason?'disabled':''} aria-label="${amount(k,day.price[k])}，有 ${have}，${tip}">
    ${icon(4+k)}<b>${amount(k,day.price[k])}</b><small>${tip}</small></button>`;
 }).join('');
 const recent=day.issued?(tide===1?'贝潮来了！每人新得 12 枚。':'贝潮来了！潮生新得 48 枚。'):
    day.paid.length?'今早收回 '+day.paid.map(e=>amount(e.k,e.ids.length)).join('、'):
    n<OPEN?'第 4 天开放支付':'担保剩 '+(NOTES-day.loans.length)+' 张';
 const forecast=three.map(k=>`<div>${currency[k]} · ${day.volume[k]} 笔<b>${day.price[k]} ${day.next[k]===day.price[k]?'→':day.next[k]>day.price[k]?'↗':'↘'} ${day.next[k]}</b></div>`).join('');
 $('desk').innerHTML=`<article>
  <div class="spread"><h2>${traders[focus]}怎么买${goods[o.seller]}？</h2>${button('why','摊主收什么？','link')}</div>
  <div class="pay">${cards}</div>
  <div class="spread"><span class="hint ${o.debt?'alert':''}">${explain(o)}</span>${button('cancel','撤回改付','link',!pending)}</div>
 </article>
 <aside>
  <div class="spread"><h2>${n===END?'今日收市':'明日牌价'} <small>· 预计买到 ${day.success}/4</small></h2><b class="hint ${day.issued?'alert':''}">${recent}</b></div>
  <div id="sales">${n===END?three.map(k=>`<div>${currency[k]} · ${day.volume[k]} 笔<b>${amount(k,day.price[k])}</b></div>`).join(''):forecast}</div>
  <div class="spread">${button('today','预看今日流水','link')}${button('undo','退回前一天','link',!moves.length)}${button('credit','自动担保…','link',n>15)}</div>
  <div class="actions">${button('go',n===END?'收市看结局':'确认收市　›','primary')}${n<END?button('auto','走完十八天'):''}</div>
 </aside>`;
 three.forEach(k=>listen('pay'+k,()=>{state.pending={buyer:focus,unit:k};refresh()}));
 listen('why',()=>policy(day,focus));
 listen('cancel',()=>{state.pending=null;refresh()});
 listen('today',()=>details(day,true));
 listen('go',()=>advance(false));
 listen('auto',()=>advance(true));
 listen('credit',()=>{modal('为买不到的人担保',`<p>保留已改的付款。其余日子里，若有人无法用现钱买到，每天替缺口最小的一笔担保。同额时按日历抽签，整局最多开三张欠条。</p>
 <p>买家用接下来三天早市的钱还债，逾期剩下的由摊主承担。坏账会让买家失去再赊资格。</p>${button('accept','担保并走到第 18 天','primary')}`);
 listen('accept',()=>advance(true,true))});
 listen('undo',retreat);
 if(prevId&&$(prevId))$(prevId).focus({preventScroll:true});
}
function advance(all,credit=false){
 const {seed,tide,moves,pending}=state;
 if(!credit||pending)moves.push(pending);
 if(all)state.moves=run(seed,{tide,moves,mode:credit?'credit':'market'}).map(d=>d.move);
 state.pending=null;panel.close();refresh();
}
function retreat(){
 state.pending=state.moves.pop();
 state.focus=state.pending?.buyer??0;
 refresh();
}
const flowTable=(logs,labels)=>table(['路线','买到','贝','铜','米','坏账','收贝','贝价'],logs.map((l,i)=>{
 const s=stats(l);
 return [labels[i],s.success,...s.flow,s.bad,l.at(-1).offers.filter(a=>a.accepts.includes(0)).length,l.at(-1).price[0]];
}),0);
const legend='买到按人次算，互换一对算两人。贝、铜、米按计价笔数算，含赊购。坏账按张数算。收贝和贝价是最后一天愿收白贝的摊位数和挂牌数。';
function ending(){
 const example=[25,1352].includes(state.seed);
 const s=stats(log),m=Math.max(...s.flow),winners=currency.filter((_,k)=>s.flow[k]===m);
 const label=m?winners.join('、')+(winners.length>1?'并列第一':'用得最多'):'全靠互换';
 $('desk').innerHTML=`<article><div class="spread"><h2>集市落幕 · ${label}</h2><b class="metric">${s.success} / 72</b></div>
 ${table(['十八天','白贝','铜片','稻米'],[['计价笔数',...s.flow],['再次付出次数',...s.reuse],['收官牌价',...day.price]])}
 <span class="hint">另有 ${s.swaps/2} 对互换。再次付出按每个编号被转手后又用于购物的次数算。</span></article>
 <aside><div class="spread"><h2>若只改一笔呢？</h2>${button('undo','退回最后一天','link')}</div>
 <span>${s.loans} 张欠条，${s.settled} 张还清，${s.bad} 张坏账。${example?'第四天潮生买'+goods[log[3].orders[0].seller]+'，付贝与付铜的差距有多大？':'点开任何一天的流水，就能试算改付。'}</span>
 <div class="actions">${button('fork',example?'改第四天那一笔':'选一天改付','primary')}${button('result','对照七条路线')}</div>
 <div class="spread">${button('story','追一枚白贝','link')}${button('saveEnd','下载账本','link')}${button('last','看最后一天','link')}</div></aside>`;
 listen('undo',retreat);listen('result',compare);
 listen('story',()=>trace());listen('saveEnd',exportBook);listen('last',()=>details(day));
 listen('fork',()=>example?fork(3,log[3].orders[0].k===1?null:{buyer:0,unit:1}):ledger());
}
function policy(d,i){
 const o=d.orders[i],offer=d.offers[o.seller];
 const rows=offer.scores.map(x=>[currency[x.k],o.options[x.k].have,d.price[x.k],x.outlets.length,x.stock,x.points,offer.accepts.includes(x.k)?'收':'—']);
 modal(traders[o.seller]+'的收款规矩 · 第 '+d.day+' 天',`
 <p>${traders[i]}想买${goods[o.seller]}。${o.swap?'两人刚好想要对方的货，直接交换。':d.day<OPEN?'只许互换，双方没谈成。':o.auto===null?'买家自己付不起。':'买家原本会付'+amount(o.auto,d.price[o.auto])+'。'}</p>
 ${table(['钱物','买家有','牌价','别摊','库存扣分','得分','收否'],rows)}
 <p>过去四天，每有一个别的摊主在卖货时实际收到过这种钱物，就加两分。自己手里的每一份购买力扣一分，最多扣三分。</p>
 ${offer.scores.map(x=>`<div class="hint">${currency[x.k]}　${x.outlets.map(j=>traders[j]).join('、')||'没有别的摊主收过'}　·　自有 ${d.cash[o.seller][x.k]} ${units[x.k]}</div>`).join('')}
 <p>第四天起，摊主收得分最高的两种。买家优先花能买最多份货的现钱，分数或购买力相同时按日历抽签。</p>`);
}

function ledger(){
 const s=stats(log);
 modal('总账 · 已收市 '+log.length+' 天',`<p>共买到 <b>${s.success} / ${4*log.length}</b> 人次，含 ${s.swaps/2} 对直接互换。${notice}</p>
 <div class="dates">${log.map(d=>button('d'+d.day,pad(d.day)+(d.move?'★':''),d.issued?'active':'')).join('')}</div>
 <p class="hint">点日期看流水，★ 标出改过的日子。青色为贝潮日。${done?'':'今天的预演还没有入账。'}</p>
 ${table(['收市持有','白贝','铜片','稻米'],balances(log.at(-1)?.wallet||starter(state.seed)).map((b,i)=>[traders[i],...b]))}
 <div class="actions">${button('export','下载账本 JSON','primary')}${button('allNotes','查欠条')}${button('allTokens','查编号')}</div>`);
 log.forEach(d=>listen('d'+d.day,()=>details(d)));
 listen('export',exportBook);listen('allNotes',loans);listen('allTokens',()=>trace());
}
const numberOf=id=>{const [k,i,n]=id.split('-').map(Number);return currency[k]+' '+['潮','满','辰','星','海'][i]+pad(n)};
const loanState=a=>!a.closed?'还欠 '+amount(a.k,a.left):a.left?'第 '+a.closed+' 天坏账 '+amount(a.k,a.left):'第 '+a.closed+' 天还清';
function details(d,preview=false){
 const entryId=(e,id)=>(e.kind==='buy'?'id':'paid')+id;
 const ids=e=>!e?'':e.ids.map(id=>button(entryId(e,id),numberOf(id),'link')).join(' ');
 const changes=[];
 const rows=d.orders.map((o,i)=>{
   let choices='';
   if(!preview){
     for(const opt of o.options){
       if(opt.reason||o.k===opt.k)continue;
       const label='改付'+currency[opt.k]+(opt.gap?' · 赊'+opt.gap:'');
       const id='change'+i+'-'+opt.k;
       changes.push([id,{buyer:i,unit:opt.k}]);choices+=button(id,label);
     }
   }
   const e=d.sales.find(x=>x.from===i);
   return `<div class="list"><div class="spread"><b>${traders[i]} → ${traders[o.seller]} · ${goods[o.seller]}</b>${button('why'+i,'收款规则','link')}</div>
     <span>${o.manual?'★ ':''}${payment(o)}</span>
     ${!preview&&e?`<div class="lineup">${ids(e)}</div>`:''}
     ${choices?'<div class="lineup">'+choices+'</div>':''}</div>`;
 }).join('');
 const payments=d.paid.map(e=>`<p>${traders[e.from]}还给${traders[e.to]} ${amount(e.k,e.ids.length)}　${preview?'':ids(e)}</p>`).join('');
 modal('第 '+d.day+' 天 · '+(preview?'收市预演':'交易流水'),`
 <div class="spread"><b>买到 ${d.success} / 4 人次</b>${button('backLedger','返回总账','link')}</div>
 ${d.issued?'<p class="inset">贝潮带来 48 枚白贝，'+tides[state.tide]+'。</p>':''}${payments}
 <div class="hint">${preview?'收市后可以追踪钱物的去向。':'点编号追踪去向。试算改付时会替换当天原有安排。'}</div>${rows}
 ${!preview&&d.move?button('release','试算当天全部自选','link'):''}`);
 listen('backLedger',ledger);
 listen('release',()=>fork(d.day-1,null));
 four.forEach(i=>listen('why'+i,()=>policy(d,i)));
 for(const [id,m] of changes)listen(id,()=>fork(d.day-1,m));
 for(const e of [...d.paid,...d.sales])for(const id of e.ids)listen(entryId(e,id),()=>trace(id));
}
function loans(){
 const list=log.at(-1)?.loans||[];
 modal('欠条簿 · 已担保 '+list.length+' / 3',`
 ${list.length?list.map(a=>`<div class="list"><b>第 ${a.day} 天　${traders[a.buyer]}向${traders[a.seller]}赊 ${amount(a.k,a.debt)}</b>
 <p>${log.flatMap(d=>d.paid.filter(e=>e.issued===a.day).map(e=>'第 '+d.day+' 天还 '+amount(e.k,e.ids.length))).join('，')||'尚未还款'}　·　${loanState(a)}</p>
 ${button('loan'+a.day,'查这天的流水','link')}</div>`).join(''):'<h3>已结算的日子里没有欠条</h3>'}
 <p>每次最多赊两个单位。先付手上所有同种钱物，往后三天早晨有多少还多少。过期划为坏账，由摊主承担。没还清或曾有坏账的人不能再借。</p>
 <p class="hint">第 15 天后停赊。只记录已收市的日子，今日晨间的还款要在收市后入账。</p>`);
 list.forEach(a=>listen('loan'+a.day,()=>details(log[a.day-1])));
}
const seriesColors=['#b33422','#8b5805','#087365'];
function chart(lines,colors=seriesColors){
 const x=j=>35+j*32,y=v=>185-v*18;
 const guides=[1,3,5,7,9].map(v=>`<path d="M35 ${y(v)} h550" stroke="#d9b77c"/><text x="10" y="${y(v)+5}">${v}</text>`).join('');
 const ticks=[1,4,7,10,13,16,18].map(v=>`<text x="${x(v-1)}" y="202" text-anchor="middle">${v}日</text>`).join('');
 const paths=lines.map((line,i)=>{
   const pts=line.map((v,j)=>[x(j),y(v)]);
   if(!pts.length)return '';
   return `<path d="M${pts[0].join(' ')} ${pts.slice(1).map(([a,b])=>'H'+a+'V'+b).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="${3+3.5*(lines.length-i-1)}"/>
   ${pts.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="${3+1.7*(lines.length-i-1)}" fill="${colors[i]}"/>`).join('')}`;
 }).join('');
 return `<svg viewBox="0 0 610 216" role="img" aria-label="各日牌价曲线">${guides}${ticks}<path d="M323 13v164" stroke="#885942" stroke-dasharray="4 4"/>${paths}</svg>`;
}
function prices(){
 const ds=done?log:[...log,day];
 modal('牌价簿 · 一份货要付多少',`<div class="legend">${currency.map((c,k)=>`<span style="color:${seriesColors[k]}">● ${c}　${day.price[k]} ${units[k]}</span>`).join('')}</div>
 ${chart(three.map(k=>ds.map(d=>d.price[k])))}
 <div class="hint">同价时多色线重叠。虚线是第 10 天。前三天只互换，初始牌价暂不启用。</div>
 <h3>第 ${day.day} 天${done?'实绩':'预演'}</h3>
 ${table(['钱物','收的摊位','计价笔数','有人缺钱','牌价','次日'],three.map(k=>[currency[k],day.offers.filter(a=>a.accepts.includes(k)).length,day.volume[k],day.short[k]?'有':'无',day.price[k],day.day<END?day.next[k]:'—']))}
 <p>每种钱物一天成交至少两笔，次日牌价加一。零笔且有买家在愿收它的摊位前付不起，减一。其余不变。上下限为 9 和 1。</p>
 <p class="hint">赊购按整笔计价。牌价可以挂着却没人用。贝潮只改变手头的白贝数。</p>`);
}
function compare(){
 const end=log.length;
 if(!end){modal('对照','先收市一天，再对照同一份日历。');return}
 const tracks=comparisons(state.seed,state.moves,state.tide,end);
 const labels=['你的集市','无贝潮','均分白贝','潮生独得','自动担保','只换实物','只用白贝'];
 modal('同一份日历 · 前 '+end+' 天',`${flowTable(tracks,labels)}
 <div class="hint">${legend}</div>
 <h3>贝潮的去向与白贝牌价</h3>
 <div class="legend">${labels.slice(1,4).map((v,i)=>`<span style="color:${seriesColors[i]}">● ${v}</span>`).join('')}</div>
 ${chart(tracks.slice(1,4).map(l=>l.map(d=>d.price[0])))}
 <div class="hint">同价时多色线重叠。第 2 至 4 行都只用现钱，由买家自选。均分与独得都投放 48 枚。末三行沿用本局贝潮设定，全部路线保留直接互换。</div>
 <p>自动担保每天至多帮一人，优先帮没有现钱能买、差额最小的买家。只用白贝时，所有摊主从第四天起只接受白贝支付。</p>`);
}
function fork(index,move){
 const moves=state.moves.slice();moves[index]=move;
 const alt=run(state.seed,{tide:state.tide,moves,end:moves.length});
 const i=move?.buyer??log[index].move.buyer;
 const a=log[index].orders[i],b=alt[index].orders[i],s=stats(alt);
 const loan=alt.at(-1).loans.find(x=>x.day===index+1);
 const outlets=d=>d.offers.filter(a=>a.accepts.includes(0)).length;
 const lost=alt.find(d=>d.day>index+1&&!outlets(d)&&outlets(log[d.day-1]));
 const context=lost?'第 '+lost.day+' 天，原来有 '+outlets(log[lost.day-1])+' 个摊位收白贝，改后一个也没有。':
  '最后一天收白贝的摊位，原来有 '+outlets(log.at(-1))+' 个，改后有 '+outlets(alt.at(-1))+' 个。';
 const diff=alt.findIndex((d,j)=>d.price[0]!==log[j].price[0]);
 const skipped=alt.filter(d=>d.skipped).map(d=>'第 '+d.day+' 天'+d.skipped);
 modal('只改第 '+(index+1)+' 天 · '+traders[i]+'买'+goods[a.seller],`
 <div class="inset">原来${payment(a)}。改后${payment(b)}。${loan?loanState(loan)+'。':''}</div>
 ${flowTable([log,alt],['原来','改后'])}
 <div class="hint">${legend}</div>
 <p><b>${context}</b></p>
 <h3>白贝牌价${diff<0?'始终相同':'从第 '+(diff+1)+' 天开始不同'}</h3>
 <div class="legend"><span style="color:${seriesColors[0]}">● 原来</span><span style="color:${seriesColors[2]}">● 改后</span></div>
 ${chart([log,alt].map(l=>l.map(d=>d.price[0])),[seriesColors[0],seriesColors[2]])}
 <p class="hint">推算到已收市的第 ${moves.length} 天。保留之后各天的付款指令。${s.missed?'以下指令失效，改由买家自选。'+skipped.join('，'):'之后没有失效的指令。'}${state.pending?'采用会清除今天的预选。':''}</p>
 <div class="actions">${button('apply','采用改后路线','primary')}${button('leave','保留原来')}</div>`);
 listen('leave',()=>panel.close());
 listen('apply',()=>{
   state.moves=alt.map(d=>d.skipped?null:d.move);
   state.pending=null;panel.close();refresh();
 });
}

const describeStep=e=>e.kind==='buy'?'买'+goods[e.to]:'还第 '+e.issued+' 天的欠款';
function trace(chosen){
 const wallet=log.at(-1)?.wallet||starter(state.seed);
 const ids=wallet.flat(2).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 const id=chosen??(state.seed===25?'0-0-1':ids.filter(x=>x.startsWith('0-')).sort((a,b)=>circuit(log,b).length-circuit(log,a).length)[0]);
 const pos=ids.indexOf(id),chain=circuit(log,id),k=Number(id[0]);
 const owner=traders[wallet.findIndex(w=>w[k].includes(id))];
 const src=Number(id[2])===4?'第 10 天的贝潮':traders[Number(id[2])]+'的初始钱袋';
 modal('钱物去向 · '+numberOf(id),`<div class="spread"><div class="row">${icon(4+k)}<div><b>来自${src}</b><br>目前在${owner}手上</div></div>
 <select id="serial" aria-label="追踪编号">${ids.map(x=>`<option value="${x}" ${x===id?'selected':''}>${numberOf(x)}</option>`).join('')}</select></div>
 <h3>${chain.length?'转手 '+chain.length+' 次':'还没被花过'}</h3>
 ${chain.length?table(['日期','交出','收下','参与的交易'],chain.map(e=>[pad(e.day),traders[e.from],traders[e.to],describeStep(e)])):''}
 <p class="hint">只看已收市的 ${log.length} 天。每一行只追踪其中一个单位，可以和其他编号一起付出。按入袋顺序先收先付。</p>
 <div class="actions">${button('print','保存旅程图 PNG','primary')}${button('prev','上一个')}${button('next','下一个')}</div>`);
 $('serial').onchange=e=>trace(e.target.value);
 listen('prev',()=>trace(ids[(pos-1+ids.length)%ids.length]));
 listen('next',()=>trace(ids[(pos+1)%ids.length]));
 listen('print',()=>postcard(id,chain,owner));
}
function download(href,name){
 const link=document.createElement('a');
 link.href=href;link.download=name;
 document.body.appendChild(link);link.click();link.remove();
}
function exportBook(){
 const {seed,tide,moves}=state;
 const json=JSON.stringify({version:1,seed,tide,moves,traders,currency,goods,totals:stats(log),log},null,2);
 const href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
 download(href,'market-'+seed+'.json');setTimeout(()=>URL.revokeObjectURL(href),5000);
}
function postcard(id,chain,owner){
 const top=surface(W,H),first=chain.find(e=>e.kind==='buy');
 scene(top,first?log[first.day-1].orders[first.from]:order,1.5);
 const pic=surface(1360,650+chain.length*78),c=pic.getContext('2d');
 c.imageSmoothingEnabled=false;
 c.fillStyle='#ffedbd';c.fillRect(0,0,pic.width,pic.height);
 c.drawImage(top,0,0,1360,356);
 const label=(text,x,y,size,color='#3f2732')=>{
   c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(text,x,y);
 };
 c.drawImage(item(4+Number(id[0])),42,378,104,104);
 label(numberOf(id)+' 的旅程',166,449,54);
 label('白贝集市   /   日历 '+state.seed+'   ·   '+tides[state.tide],747,444,32,'#07665c');
 chain.forEach((e,j)=>{
   const y=540+j*78;
   c.fillStyle=j%2?'#ffedbd':'#ffda95';c.fillRect(46,y-48,1268,75);
   label('第 '+pad(e.day)+' 天',80,y,34,'#a74429');
   label(traders[e.from]+'   →   '+traders[e.to],368,y,38);
   label(describeStep(e),865,y,36);
 });
 label('截至第 '+log.length+' 天收市　 ·　 转手 '+chain.length+' 次　 ·　 最后由'+owner+'持有',68,pic.height-58,35,'#07665c');
 download(pic.toDataURL(),'market-'+state.seed+'-'+id+'.png');
}
function configure(){
 modal('重开集市',`<p>同一日历的初始钱袋、每日需求和抽签都相同。确定后替换当前记录，可以先下载账本。</p>
 <label>日历号　<input id="seed" type="number" min="1" max="9999" step="1" value="${state.seed}"></label>
 <label>第十天　<select id="tide">${tides.map((t,i)=>`<option value="${i}" ${i===state.tide?'selected':''}>${t}</option>`).join('')}</select></label>
 <p class="hint">两个示例从第四天开始，贝潮都由四岛均分。</p>
 <p id="warning" class="alert"></p>
 <div class="actions">${button('restart','从第一天开市','primary')}${button('sample','25 号 · 赊购')}${button('cashOnly','1352 号 · 现付')}${button('export','下载账本')}</div>`);
 listen('restart',()=>{
   const s=$('seed').valueAsNumber;
   if(!validSeed(s)){$('warning').textContent='请输入 1 至 9999 的整数。';return}
   state=fresh(s,Number($('tide').value),0);panel.close();refresh();
 });
 listen('cashOnly',()=>{state=fresh(1352);panel.close();refresh()});
 listen('sample',()=>{state=fresh();panel.close();refresh()});
 listen('export',exportBook);
}
listen('help',()=>modal('让更多人带着货回家',`
 <h3>四座岛，一天四个愿望</h3>
 <p>潮生卖鱼，小满卖橘，北辰卖茶，南星卖陶。每人每天想买一份别人的货。两人正好互相需要，就拿货直接换。前三天只许互换，示例从第四天开始。</p>
 <h3>每天可以改一笔</h3>
 <p>点选买家，再选付款方式。买家会从摊主收的两种里选自己买得起最多份的那种。有缺口也能担保赊购，整局最多三张欠条。当天卖货所得要明早才能用。</p>
 <h3>观察两条路</h3>
 <p>先点「走完十八天」，保留今天的选择，此后只用现钱。结局里点「改第四天那一笔」或从总账选一天试算。看买到的总人次、坏账和牌价怎么变。</p>
 <p>在总账点编号，看看同一枚白贝后面又买了什么。每个编号只代表一个单位，天平显示种类，数量以账本为准。</p>
 <p class="hint">本页离线运行，浏览器允许时自动保存在本机。数据为虚构规则模拟。</p>`));
listen('trace',()=>trace());listen('ledger',ledger);listen('prices',prices);
listen('loans',loans);listen('new',configure);listen('compare',compare);
listen('close',()=>panel.close());
$('logo').getContext('2d').drawImage(item(4),0,0);
restore();refresh();
let lastTick=0;
function frame(t){
 if(!panel.open&&t-lastTick>64){scene($('scene'),order,t/1000);lastTick=t}
 requestAnimationFrame(frame);
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame);
document.body.dataset.ready='yes';
