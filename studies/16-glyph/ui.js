const $=id=>document.getElementById(id),panel=$('panel'),KEY='tide-glyphs-16';
const paths={
 arrow:'M3 12h17m-6-6 6 6-6 6',undo:'M8 5l-6 6 6 6M3 11h11a7 7 0 0 1 7 7',
 note:'M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',
 book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
 tag:'M3 3h9l10 10-9 9L3 12zM7 7h1v1H7z',
 tick:'M3 12l6 6L21 5',moon:'M17 4a9 9 0 1 0 3 14A10 10 0 0 1 17 4z',
 fast:'M3 5l9 7-9 7zM12 5l9 7-9 7z'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"/></svg>`;
const btn=(id,text,cls='paper',disabled=false)=>`<button id="${id}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const stamp=k=>`<canvas class="item" width="44" height="44" data-stamp="${k}"></canvas>`;
const mark=(g,red=false)=>`<canvas width="64" height="64" data-print="${g}" data-red="${red}" aria-label="${world.names[g]}印"></canvas>`;
const thing=k=>k<0?'未成器':recipes[k].name;
const success=l=>l.made===l.recipe;
const phrase=pair=>pair.map(m=>materials[m]).join('、');
const msg=(i,j)=>people[i]+' → '+people[j];
const blank=seed=>({seed,moves:[],focus:0,pick:-1,view:-1});
function restore(x){
 if(!x||!validSeed(x.seed)||!Array.isArray(x.moves)||x.moves.length>GUIDED||
   !x.moves.every(validPick)||!validPick(x.pick)||!ports.includes(x.focus)||
   !Number.isInteger(x.view)||x.view< -1||x.view>=(x.moves.length===GUIDED?NIGHTS:x.moves.length))return null;
 const {seed,moves,focus,pick,view}=x;
 return {seed,moves,focus,pick,view};
}
let state=blank(9),world,log,night,letter,saved=false,frame=0;
try{state=restore(JSON.parse(localStorage.getItem(KEY)))||state}catch{}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(state));saved=true}catch{saved=false}
}
const finished=()=>state.moves.length===GUIDED;
const reading=()=>state.view>=0||finished();
const prior=()=>log.slice(0,night.day-1);
function paint(root){
 paintIcons(root);
 for(const canvas of root.querySelectorAll('[data-print]')){
   canvas.getContext('2d').drawImage(impression(world,+canvas.dataset.print,canvas.dataset.red==='true'),0,0);
 }
}
function wordCard(j){
 const l=letter,g=l.glyphs[j],a=l.want[j],b=l.read[j],ok=a===b,sel=l.label===j;
 const meaning=sel?'实物签':ok?'同义':'异义';
 const place=(k,m)=>`<div class="object">${stamp(m)}<span><small>${k?'读成':'原意'}</small><b>${materials[m]}</b></span></div>`;
 return `<article class="${sel?'labeled':''}">
  <div class="spread"><h2>${mark(g,true)}${world.names[g]}</h2><span class="label ${ok?'good':''}">${meaning}</span>${btn('why'+j,'查词义 ›','link')}</div>
  <div class="materials">${place(0,a)}${icon('arrow')}${place(1,b)}</div>
  ${reading()?`<div class="recap">${sel?'已贴签 · 原读作'+materials[l.guessed[j]]:'按本岛字簿读作'+materials[b]}</div>`:
   `<button class="tag" id="tag${j}" aria-pressed="${sel}">${icon(sel?'tick':'tag')}${sel?'已贴'+materials[a]+'签 · 撤回':'贴'+materials[a]+'签'}</button>`}
 </article>`;
}
function verdict(){
 const l=letter;
 const output=k=>`<span>${k<0?'<i class="broken">?</i>':stamp(k+5)}${thing(k)}</span>`;
 return `<aside>
 <div class="spread"><h2>${reading()?'试制结果':'试制预览'}</h2><b>${success(l)?'配方相符':l.made<0?'无法制成':'配方有误'}</b></div>
 <div class="result">${output(l.recipe)}${icon('arrow')}${output(l.made)}</div>
 ${reading()?btn('overview',finished()?'查看十二夜结局':'回到待寄信件','gold'):
 btn('send','投递四封信 '+icon('arrow'),'gold')}
 </aside>`;
}
function render(){
 world=harbor(state.seed);
 log=run(world,state.moves,'pool','none',finished()?NIGHTS:state.moves.length);
 night=reading()?log[state.view<0?NIGHTS-1:state.view]:finish(draft(world,log),state.pick,log.length+1);
 letter=night.letters[state.focus];
 $('meter').innerHTML=`<b>${icon('moon')}第 ${night.day} 夜 <small>/ 12</small></b><span>${Array.from({length:NIGHTS},(_,j)=>
   `<i class="${j===night.day-1?'current':j<night.day-1?'past':''} ${j>=GUIDED?'trial':''}"></i>`).join('')}</span>`;
 const {from,to,glyphs,recipe}=letter;
 $('letter').innerHTML=`<div class="scroll"><b>${thing(recipe)}配方笺</b>
  <div class="sealrow">${glyphs.map((g,j)=>`<button id="glyph${j}" aria-label="查看${world.names[g]}的词义">${mark(g)}</button>`).join('')}</div>
  <span>${world.names[glyphs[0]]}　　${world.names[glyphs[1]]}</span></div>`;
 $('from').innerHTML=`<small>寄 · ${harbors[from]}</small>${people[from]}`;
 $('to').innerHTML=`<small>收 · ${harbors[to]}</small>${people[to]}`;
 $('routes').innerHTML=night.letters.map(l=>btn('route'+l.from,
   `<i class="${success(l)?'ok':''}"></i>${people[l.from]}${icon('arrow')}${people[l.to]}<span>${l.label>=0?'已贴签':success(l)?'相符':'有误'}</span>`,l.from===from?'current':'')).join('');
 const tip=reading()?night.day>GUIDED?'独立通信 · 这四夜不能贴签':'复盘 · '+(night.pick<0?'本夜没有贴签':'实物签贴在'+people[Math.floor(night.pick/2)]+'的信上'):
   state.pick<0?'每夜只有一枚实物签，选一个字帮收信人读懂。':'实物签已贴在'+people[Math.floor(state.pick/2)]+'信中的第 '+(state.pick%2+1)+' 个字，投递前可以换位置。';
 $('board').innerHTML=`<div class="hint spread"><span>${tip}</span><b>本夜相符　${night.right} / 4</b></div>
 <div class="panes">${wordCard(0)}${wordCard(1)}${verdict()}</div>`;
 const prev=btn('previous','‹ 前一夜','ghost',night.day===1),next=btn('next','后一夜 ›','ghost',night.day===log.length);
 document.querySelector('footer').innerHTML=`<span>${log.length?'已投递 '+(4*log.length)+' 封　做对 '+stats(log).right+' 件':'通航前八夜可贴签，最后四夜独立通信。'}</span>
 <div class="row">${btn('undo',icon('undo')+(finished()?'改第八夜':'退一夜'),'ghost',!log.length)}
 ${reading()?prev+next:btn('auto',icon('fast')+'托管余下信件','ghost')}</div>`;
 for(const j of [0,1]){
   $('why'+j).onclick=$('glyph'+j).onclick=()=>explain(j);
   if(!reading())$('tag'+j).onclick=()=>{
     const p=state.focus*2+j;state.pick=state.pick===p?-1:p;
     render();$('tag'+j).focus({preventScroll:true});
   };
 }
 for(const i of ports)$('route'+i).onclick=()=>{state.focus=i;render()};
 if(reading()){
   $('overview').onclick=()=>finished()?ending():jump(-1);
   $('previous').onclick=()=>jump(night.day-2);
   $('next').onclick=()=>jump(night.day);
 }else{
   $('send').onclick=()=>post(false);
   $('auto').onclick=()=>post(true);
 }
 $('undo').onclick=()=>{
   const old=state.moves.pop();state.pick=old;state.view=-1;
   if(old>=0)state.focus=Math.floor(old/2);
   render();
 };
 paint(document.querySelector('main'));seascape($('bay'),letter,1.4);save();
}
function jump(idx){
 state.view=idx;if(panel.open)panel.close();render();window.scrollTo(0,0);
}
function post(auto){
 if(auto){
   if(state.pick>=0)state.moves.push(state.pick);
   state.moves=run(world,state.moves,'pool','correct',GUIDED).map(n=>n.pick);
 }else state.moves.push(state.pick);
 state.pick=-1;state.view=-1;render();window.scrollTo(0,0);
 if(finished())ending();
}
function show(title,html){
 $('heading').textContent=title;$('sheet').innerHTML=html;paint($('sheet'));
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;$('close').focus({preventScroll:true});
}
const table=(head,rows)=>`<table><thead><tr>${head.map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
$('close').onclick=()=>panel.close();
panel.onclick=e=>{
 if(e.target!==panel)return;
 const r=panel.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
};
const still=matchMedia('(prefers-reduced-motion: reduce)');
function animate(t){
 if(!still.matches&&!panel.open&&!document.hidden&&t-frame>65){
   frame=t;seascape($('bay'),letter,1.4+t/1000);
 }
 requestAnimationFrame(animate);
}
function explain(j){
 const l=letter,g=l.glyphs[j],a=l.want[j],b=l.guessed[j],records=prior();
 const sender=notes(records,l.from),reader=notes(records,l.to);
 const left=scores(world,l.from,sender),right=scores(world,l.to,reader);
 const writer=signs.filter(k=>left[a][k]>0),meanings=mats.filter(m=>right[m][g]>0);
 const entries=reader.filter(e=>e.g===g);
 show(world.names[g]+' · 第 '+night.day+' 夜',`
 <div class="intro">${mark(g,true)}<p>${people[l.from]}写的是<b>${materials[a]}</b>。${people[l.to]}按本岛字簿${a===b?'也':''}读成<b>${materials[b]}</b>。${l.label===j?'实物签指明了'+materials[a]+'，这次按签收下。':''}</p></div>
 <h3>${people[l.from]}为什么用这个字</h3>
 ${table(['写'+materials[a],'初始分','来信加分','总分'],writer.map(k=>{
   const p=world.base[l.from][a][k];return [world.names[k]+(g===k?' ✓':''),p,left[a][k]-p,left[a][k]];
 }))}
 <h3>${people[l.to]}原来怎么读</h3>
 ${table(['读'+world.names[g],'初始分','来信加分','总分'],meanings.map(m=>{
   const p=world.base[l.to][m][g];return [materials[m]+(m===b?' ✓':''),p,right[m][g]-p,right[m][g]];
 }))}
 <p class="note">${entries.length?entries.map(e=>`第 ${e.day} 夜从${people[e.from]}收到，记作${materials[e.m]} ＋${e.weight}`).join('。')+'。':'收信人最近四夜没有抄到这枚字印。'}写字看同一种材料里哪个字分最高，读信看同一个字哪种意思分最高。✓ 为原来的选择。</p>
 <div class="buttons">${btn('origin','这枚印怎么来的')+btn('lookup','看四岛读法')}</div>`);
 $('origin').onclick=()=>birth(g);$('lookup').onclick=()=>dictionary(g);
}
function birth(g,at=night.day-1){
 const options=mats.filter(m=>world.choices[m].includes(g));
 show(world.names[g]+' · 造字札记',`
 <div class="intro">${mark(g)}<p>上半枚取「${crowns[g]}」，下半枚取「${feet[world.tail[g]]}」。四岛都用这一套字形，最初的工匠却可能各有所指。</p></div>
 <p>一种材料能用两枚印来画，两枚各有 1 分。岛上三家工坊各投一票，每票给选中的字加 1 分。</p>
 ${options.map(m=>`<h3>${materials[m]} · 工匠最初投给了谁</h3>
  ${table(['岛屿',...world.choices[m].map(k=>world.names[k]+'得票'),'初选'],ports.map(i=>{
    const votes=world.votes[i][m];return [harbors[i],votes.filter(v=>v===0).length,votes.filter(v=>v===1).length,world.names[highest(world.base[i][m])]];
  }))}`).join('')}
 <p class="note">七种上部和七种下部按日历重新配对。前五种取材自青竹、麻绳、帆布、陶罐和铜片，另外两种作装饰。写字同分看上部顺序，读字同分按上面的材料顺序。</p>
 ${btn('lookup','查看四岛字簿')}`);
 $('lookup').onclick=()=>dictionary(g,at);
}
function dictionary(g=letter.glyphs[0],at=night.day-1){
 const slice=log.slice(0,at),books=ports.map(i=>scores(world,i,notes(slice,i)));
 const pref=(i,k)=>highest(books[i].map(a=>a[k]));
 show('四岛字簿',`<div class="spread"><h3>同一个字怎么读</h3>${btn('writes','比较写法 ›','link')}</div><div class="spread">${btn('earlier','‹ 上一夜','link',!at)}<b>${at?'第 '+at+' 夜后':'通航之前'}</b>${btn('later','下一夜 ›','link',at>=log.length)}</div>
 ${table(['字印',...harbors],signs.map(k=>[btn('entry'+k,mark(k,k===g)+world.names[k],'link glyphlink'),
   ...ports.map(i=>`<span class="${k===g?'emphasis':''}">${materials[pref(i,k)]}</span>`)]))}
 <p class="note">不贴签时各岛会把字读成什么？点字印对比初始和当前读法。</p>
 <div class="spread"><h3>${world.names[g]}的读法</h3>${btn('origin','查造字札记 ›','link')}</div>
 ${table(['岛屿','最初','现在','当前分数'],ports.map(i=>{
    const k=pref(i,g);
    return [harbors[i],materials[highest(world.base[i].map(r=>r[g]))],materials[k],books[i][k][g]];
 }))}
 <div class="buttons">${btn('cover','保存这页字帖','paper')}</div>`);
 $('earlier').onclick=()=>dictionary(g,at-1);$('later').onclick=()=>dictionary(g,at+1);
 $('writes').onclick=()=>writing(at);
 for(const k of signs)$('entry'+k).onclick=()=>dictionary(k,at);
 $('origin').onclick=()=>birth(g,at);
 $('cover').onclick=()=>poster(at);
}
function writing(at){
 const books=ports.map(i=>scores(world,i,notes(log.slice(0,at),i)));
 const letters=books.map(b=>b.map(highest));
 const match=[0,0];
 for(const a of ports)for(const b of ports)if(a<b){
   for(const m of mats)if(letters[a][m]===letters[b][m])match[(a^b)===1?0:1]++;
 }
 show('同一种材料，四岛怎么写',`
 <div class="spread">${btn('earlier','‹ 上一夜','link',!at)}<b>${at?'第 '+at+' 夜后':'通航之前'}</b>${btn('later','下一夜 ›','link',at>=log.length)}</div>
 <div class="stats"><div>同湾写法相同<b>${match[0]} / 10</b></div><div>跨湾写法相同<b>${match[1]} / 20</b></div></div>
 ${table(['材料',...harbors],mats.map(m=>[materials[m],...ports.map(i=>{
   const g=letters[i][m],changed=g!==highest(world.base[i][m]);
   return `<div class="sample">${mark(g,changed)}${world.names[g]}</div>`;
 })]))}
 <p class="note">朱印表示写法与通航前不同。候潮岛与风车屿同湾，松针岛与白帆港同湾。比较每对岛写五种材料时选择的字，同湾共十次，跨湾共二十次。</p>
 ${btn('readings','切回读法')}`);
 $('earlier').onclick=()=>writing(at-1);$('later').onclick=()=>writing(at+1);
 $('readings').onclick=()=>dictionary(letter.glyphs[0],at);
}
function journal(){
 show('通航录 · 日历 '+state.seed,`
 <div class="buttons">${finished()?btn('end','十二夜结局','gold'):''}${btn('new','重开或换日历')+btn('download','导出记录')}</div>
 <p class="note">${saved?'浏览器已保存进度。':'当前无法存档，关闭页面会丢失进度。'}点夜次回看当时的四封信，点实物签可临时拿掉这枚签做对照。</p>
 ${log.length?table(['夜次','实物签','原字读对','做对'],log.map((n,i)=>{
   const k=Math.floor(n.pick/2);
   return [btn('night'+i,'第 '+n.day+' 夜 ›','link'),n.pick>=0?btn('drop'+i,people[k]+' · '+materials[n.letters[k].want[n.pick%2]]+' ›','link'):n.day>GUIDED?'独立通信':'未贴签',n.hits+' / 8',n.right+' / 4'];
 })):`<p>还没有寄出的信。今夜${people[0]}写给${people[1]}，两地同一枚印的含义可能不同。</p>`}
 <p class="note">实物签会决定对应位置的最终读法。逐字读对数按原顺序计算。</p>`);
 for(const [i,n] of log.entries()){
   $('night'+i).onclick=()=>jump(i);
   if(n.pick!==-1)$('drop'+i).onclick=()=>effect(i);
 }
 if(finished())$('end').onclick=ending;
 $('new').onclick=()=>{
   show('重新通航',`<form id="start">
   <label>日历编号（1 至 9999）<input type="number" required min="1" max="9999" value="${state.seed}" id="seed"></label>
   <p>确认后会覆盖本局进度。用相同编号可以重现字形、投票和来信。初始日历为 9。</p>
   <div class="buttons">${btn('confirm','确认重开','gold')}<button id="cancel" type="button" class="paper">取消</button></div></form>`);
   $('cancel').onclick=journal;
   $('start').onsubmit=e=>{
     e.preventDefault();const seed=$('seed').valueAsNumber;
     if(!validSeed(seed))return;
     state=blank(seed);panel.close();render();window.scrollTo(0,0);
   };
 };
 $('download').onclick=exportData;
}
const diffText=n=>!n?'不变':n>0?'少做对 '+n+' 件':'多做对 '+(-n)+' 件';
function effect(i){
 const p=state.moves[i],l=log[i].letters[Math.floor(p/2)],j=p%2;
 const result=erase(world,state.moves,log,i);
 const other=result.other,current=stats(log);
 const short=a=>a.glyphs.map(g=>world.names[g]).join('、')+'<br>'+phrase(a.read)+' → '+thing(a.made);
 const letters=result.changed;
 show('拿掉第 '+(i+1)+' 夜的签',`
  <div class="intro">${mark(l.glyphs[j],true)}<p>${msg(l.from,l.to)}。只拿掉「${materials[l.want[j]]}」签，其余仍贴在同一夜、同一个寄件人的同一字位。</p></div>
  <div class="stats"><div>原来做对<b>${current.right} 件</b></div><div>去签后<b>${other.right} 件</b></div><div>写法或读法变化<b>${letters.length} 封</b></div></div>
  <p>拿掉实物签后，截至第 ${log.length} 夜，<b>${current.right===other.right?'做对的总数不变':diffText(current.right-other.right)}</b>。下表列出写法或最终读法有变化的信，点夜次可回看原信。</p>
  ${letters.length?table(['夜 · 寄件人','原来','去签后'],letters.map((x,n)=>[
    btn('past'+n,x.day+' · '+people[x.from],'link'),short(x.actual),short(x.without)
   ])):'<p>两条路线的写法与最终读法都相同。</p>'}
  <p class="note">表里依次是字印、最终读法和成品。这里只做对照，不会改动你的存档。</p>
  <div class="buttons">${btn('return','回到通航录')}${finished()?btn('end','十二夜结局'):''}</div>`);
 letters.forEach((x,n)=>$('past'+n).onclick=()=>{state.focus=x.from;jump(x.day-1)});
 $('return').onclick=journal;if(finished())$('end').onclick=ending;
}
const captions=['本局','不贴签','随机贴签','同夜随机','先救配方','分岛记读法','只看初始票'];
function ending(){
 const logs=alternatives(world,state.moves),numbers=logs.map(stats),z=numbers[0];
 const labels=state.moves.flatMap((p,i)=>p<0?[]:[{i,p,result:erase(world,state.moves,log,i)}]);
 show('十二夜结局 · 日历 '+state.seed,`
 <div class="stats"><div>做对工具<b>${z.right} / 48</b></div><div>逐字读对<b>${z.hits} / 96</b></div><div>独立通信做对<b>${z.alone} / 16</b></div></div>
 <p>前八夜贴了 <b>${z.labels}</b> 枚签。十二夜里，有 ${z.wrong} 封做出了别的工具，${48-z.right-z.wrong} 封的材料无法制成工具。</p>
 <div class="buttons">${btn('cover','保存字帖','gold')+btn('download','导出记录')+btn('last','回看第九夜')}</div>
 <h3>同一批信，换个办法</h3>
 ${table(['安排','签数','前八夜','独立四夜','共做对'],numbers.map((row,i)=>[captions[i],row.labels,row.right-row.alone,row.alone,row.right]))}
 <p class="note">先救配方优先修正能立刻做对工具的字。同夜随机与它在相同夜晚贴签，只改贴签位置。最后两行沿用先救配方的贴签位置，分别只参考同一寄件人的来信来读字，或读写都只看初始分。</p>
 <h3>只去掉其中一枚签</h3>
 ${labels.length?table(['夜次','寄件人','去签后','变化信件'],labels.map(({i,p,result})=>[
  btn('drop'+i,'第 '+(i+1)+' 夜 ›','link'),people[Math.floor(p/2)],diffText(result.diff),result.changed.length])):'<p>本局没有贴签。</p>'}
 <p class="note">点夜次查看具体哪些信变了。每一行都单独重跑，不能把差额相加。</p>`);
 for(const {i} of labels)$('drop'+i).onclick=()=>effect(i);
 $('last').onclick=()=>jump(8);$('cover').onclick=()=>poster(NIGHTS);$('download').onclick=exportData;
}
function download(blob,filename){
 if(!blob)return;
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download='潮纹译馆-'+state.seed+'-'+filename;
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportData(){
 const data={version:1,world,harbors,people,materials,recipes,moves:state.moves,log,stats:stats(log),
   counterfactuals:state.moves.flatMap((p,i)=>p<0?[]:[{removedNight:i+1,...erase(world,state.moves,log,i)}])};
 if(finished())data.modes=alternatives(world,state.moves).map((l,i)=>({name:captions[i],...stats(l)}));
 download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'通航录.json');
}
function poster(at){
 const card=surface(1360,1190),hero=surface(WIDTH,HEIGHT);
 const pen=card.getContext('2d');pen.imageSmoothingEnabled=false;
 const page=log.slice(0,at),books=ports.map(i=>scores(world,i,notes(page,i)));
 const sample=at?log[at-1].letters[0]:finish(draft(world,[]),-1,1).letters[0];
 seascape(hero,sample,1.4);
 const draw=(txt,x,y,size,col='#fff2c8')=>{
   pen.fillStyle=col;pen.font='bold '+size+'px system-ui,sans-serif';pen.textAlign='center';pen.fillText(txt,x,y);
 };
 const box=(x,y,w,h,col)=>{pen.fillStyle=col;pen.fillRect(x,y,w,h)};
 box(0,0,1360,1190,'#251e35');pen.drawImage(hero,0,0,1360,344);
 pen.shadowColor='#321c30';pen.shadowBlur=9;pen.shadowOffsetY=3;
 draw('潮纹译馆',680,155,46,'#ffecbc');draw('四 岛 字 帖',680,214,28);
 pen.shadowBlur=0;pen.shadowOffsetY=0;
 draw('日历 '+state.seed+'   /   '+(at?'第 '+at+' 夜后':'通航前'),236,411,28,'#ffcf7b');
 for(const i of ports)draw(harbors[i]+' · '+people[i],493+224*i,411,23);
 for(const g of signs){
   const y=444+g*94;
   box(60,y,1240,87,g%2?'#f8dfac':'#ffefca');
   pen.drawImage(impression(world,g,true),103,y+5,76,76);
   draw(world.names[g],274,y+54,29,'#903726');
   for(const i of ports){
     const k=highest(books[i].map(v=>v[g])),x=493+i*224;
     pen.drawImage(drawItem(k),x-75,y+10,64,64);
     draw(materials[k],x+35,y+52,25,'#3a2630');
   }
 }
 draw('每岛按当前字簿单独读字，不带实物签',300,1151,23);
 draw('INSTANT CREATIVE LAB   /   16',1100,1150,21,'#deb183');
 card.toBlob(blob=>download(blob,'第'+at+'夜字帖.png'));
}
$('journal').onclick=journal;$('dict').onclick=()=>dictionary(letter.glyphs[0],finished()&&state.view<0?NIGHTS:night.day-1);
$('help').onclick=()=>show('怎样当译员',`
 <p>每夜四封信，每封都写两种材料。选一封信，给一个字贴上画有原材料的实物签，再一起投递。你能看见双方的词义，岛民只看见来信和你贴的签。</p>
 <h3>先看两个字</h3>
 <p>点路线切换寄件人。红点表示按目前的读法，收信人会做错工具。点「查词义」看写法和读法的依据。签可改贴或取消，也可以不贴。两种材料前后对调仍能做对工具。</p>
 <h3>字义会改变</h3>
 <p>各岛从自己的工坊投票起步。收到信后，岛民按自己的读法抄入字簿，每字加 1 分。贴签的字按寄件人的意思记 4 分。记错也会照抄，最近四夜的记录会影响下次写信和读信。所有人先写再收，当夜不互相影响。</p>
 <h3>十二夜的航程</h3>
 <p>前四夜同湾通信，接着四夜跨湾换伙伴。最后四夜无人贴签，自动寄完。点「托管余下信件」会保留已选的签，其余优先补救一件做错的工具。若有多个等效位置，按画面从左到右选。</p>
 <p>在通航录里回看任一夜、单独撤签对照或换日历。要真正修改决定，从最新进度退回。四岛字簿可以保存不同夜次的字帖。</p>`);
render();requestAnimationFrame(animate);document.body.dataset.ready='yes';
