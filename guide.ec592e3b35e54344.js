(()=>{'use strict';
const D=window.MOKO_GUIDE,{docs,releases,groups,G,X,revision}=D,A=window.MokoApps,{esc,ic,itemLink,I}=A;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let current='',observer;
const TABS=[['홈','home','plaza'],['게임 시작','g-start','guide'],['생활·경제','g-life','seed'],['아이템 도감','items','codex'],['전투·장비','g-fight','wpn_sword'],['던전·미궁','g-dungeon','maze_ticket'],['군단장','raid','raid'],['계산기','g-calc','coins'],['패치노트','updates','chat']];
const GID={'g-start':'게임 시작','g-life':'생활·경제','g-book':'아이템 도감','g-fight':'전투·장비','g-dungeon':'던전·미궁','g-raid':'군단장','g-calc':'계산기','g-help':'도움말'};
const tabOf=d=>d.id==='home'?'home':d.id==='updates'?'updates':d.group==='아이템 도감'?'items':d.group==='군단장'?'raid':Object.keys(GID).find(k=>GID[k]===d.group);
const latest=releases[0],m=G.meta||{},stamp=latest?latest.date.replaceAll('-','.')+' 기준':'';
$$('[data-stamp]').forEach(e=>e.textContent=stamp);
$('#tabbar').innerHTML=TABS.map(([n,h,i])=>`<a href="#${h}" data-tab="${h}">${ic(i)}${n}</a>`).join('');
$('#nav').innerHTML=groups.filter(g=>g!=='홈').map(g=>`<div class="nav-group"><h2>${esc(g)}</h2>${docs.filter(d=>d.group===g).map(d=>`<a href="#${d.id}" data-doc="${d.id}">${esc(d.title)}</a>`).join('')}</div>`).join('');
$('#docCount').textContent=docs.length-1;
const closeNav=()=>{document.body.classList.remove('menu-open');$('#navToggle').setAttribute('aria-expanded','false');$('#veil').hidden=true;};
$('#navToggle').onclick=()=>{const open=document.body.classList.toggle('menu-open');$('#navToggle').setAttribute('aria-expanded',String(open));$('#veil').hidden=!open;};$('#veil').onclick=closeNav;
$('#toTop').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
$('.skip').onclick=e=>{e.preventDefault();$('#content').focus();$('#content').scrollIntoView({behavior:'instant'});};
/* 밝은 화면 / 어두운 화면 */
const setTheme=t=>{document.documentElement.dataset.theme=t;const b=$('#themeToggle');b.setAttribute('aria-pressed',String(t==='dark'));b.querySelector('span').textContent=t==='dark'?'밝은 화면':'어두운 화면';b.title=b.querySelector('span').textContent+'으로 바꾸기';};
setTheme(document.documentElement.dataset.theme||'dark');$('#themeToggle').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';setTheme(t);A.put('theme',t);};

/* 글 블록. u = 검색에서 바로 갈 수 있는 자리 번호 */
function block(b,u){
 const P=(t,i)=>` id="${u}-${i}"`;
 if(b.app)return `<div class="app" data-app="${b.app}" data-o='${esc(JSON.stringify(b))}'></div>`;
 if(b.photo)return `<figure class="gear-photo"><img src="assets/photo/${b.photo}.png?v=${revision}" alt="${esc(b.caption||'')}" loading="lazy">${b.caption?`<figcaption>${esc(b.caption)}</figcaption>`:''}</figure>`;
 if(b.iconRow)return `<div class="icon-row">${b.iconRow.map(x=>`<${I[x.icon]?`a href="#item/${x.icon}"`:'div'} class="icon-chip">${ic(x.icon)}<div><b>${esc(x.name)}</b>${x.note?`<small>${esc(x.note)}</small>`:''}</div></${I[x.icon]?'a':'div'}>`).join('')}</div>`;
 if(b.bosses)return `<div class="boss-grid">${b.bosses.map(x=>`<article class="boss-card" style="--c:${x.color}"><div class="portrait"><img src="assets/boss/${x.img}.png?v=${revision}" alt="${esc(x.name)}" loading="lazy"></div><div class="info"><div class="stage">${esc(x.stage)}</div><h3>${esc(x.name)}</h3><div class="title">[${esc(x.title)}]</div><div class="arena">${esc(x.arena)}</div><div class="hp">${esc(x.hp)}</div><div class="boss-drops">${x.drops.map(d=>`<span>${ic(d.icon)}${esc(d.name)}</span>`).join('')}</div></div></article>`).join('')}</div>`;
 if(b.augs)return `<div class="aug-grid">${b.augs.map((x,i)=>`<div class="aug-card ${x.g}"${P(x,i)}>${ic(x.icon)}<div class="grade">${{silver:'실버',gold:'골드',prism:'프리즘'}[x.g]}</div><h4>${esc(x.name)}</h4><p>${esc(x.effect)}</p></div>`).join('')}</div>`;
 if(b.text)return `<p${P(0,0)}>${esc(b.text)}</p>`;
 if(b.tip)return `<aside class="tip"${P(0,0)}>${esc(b.tip)}</aside>`;
 if(b.note)return `<aside class="note"${P(0,0)}>${esc(b.note)}</aside>`;
 if(b.steps||b.list)return `<${b.steps?'ol':'ul'} class="${b.steps?'steps':'list'}">${(b.steps||b.list).map((t,i)=>`<li${P(t,i)}>${esc(t)}</li>`).join('')}</${b.steps?'ol':'ul'}>`;
 if(b.table)return `<div class="table-wrap" tabindex="0" role="region" aria-label="가로로 스크롤할 수 있는 표"><table><thead><tr>${b.table.head.map(t=>`<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((r,i)=>`<tr${P(r,i)}>${r.map((t,k)=>`<td>${k===0&&byName[t.replace(/ \(약초\)$/,'')]?itemLink(byName[t.replace(/ \(약초\)$/,'')],1):esc(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 if(b.commands)return `<dl class="commands">${b.commands.map(([a,t],i)=>`<dt${P(a,i)}><code>${esc(a)}</code></dt><dd>${esc(t)}</dd>`).join('')}</dl>`;
 if(b.links)return `<div class="links">${b.links.map(l=>`<a href="${esc(l.url)}">${esc(l.label)}</a>`).join('')}</div>`;
 if(b.releaseHistory)return releases.map((r,i)=>`<details class="release" id="r-${r.id}" ${i===0?'open':''}><summary><time>${esc(r.date)}</time><strong>${esc(r.title)}</strong></summary><ul>${r.changes.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>${i===0?'<div class="history-label">지난 기록 · 지금 규칙은 각 문서를 보세요. 그때의 숫자는 이후에 바뀌었을 수 있어요.</div>':''}`).join('');
 return '';
}
const byName={};for(const i of G.items)if(!(i.name in byName)&&i.cat!=='블록')byName[i.name]=i.id;
const texts=b=>b.text?[b.text]:b.tip?[b.tip]:b.note?[b.note]:b.list||b.steps||(b.table?b.table.rows.map(r=>r.map((c,k)=>k?`${b.table.head[k]} ${c}`:c).join(' · ')):b.commands?b.commands.map(c=>c.join(' ')):b.augs?b.augs.map(a=>a.name+' '+a.effect):[]);

function crumbs(g,t){const k=Object.keys(GID).find(k=>GID[k]===g);return `<nav class="crumb" aria-label="현재 위치"><a href="#home">홈</a> › ${k?`<a href="#${k}">${esc(g)}</a>`:esc(g)}${t?' › '+t:''}</nav>`;}
function landing(gid){const g=GID[gid],L=docs.filter(d=>d.group===g);return `<header class="article-head"><h1>${esc(g)}</h1><p class="lead">필요한 문서를 골라요.</p></header><div class="land-grid">${L.map(d=>`<a class="land-card" href="#${d.id}"><strong>${esc(d.title)}</strong><span>${esc(d.summary)}</span></a>`).join('')}</div>`;}
function route(){
 let hash;try{hash=decodeURIComponent(location.hash.slice(1)||'home');}catch{hash='home';}
 hash=hash.replace(/^([^/~]+)~(\d+)$/,'$1/s-$2');const parts=hash.split('/'),id=parts[0],C=$('#content');closeNav();$('#searchResults').hidden=true;
 const go=()=>{const t=parts[2]?.startsWith('u-')&&document.getElementById(parts[2])||parts[1]?.startsWith('s-')&&document.getElementById(parts[1])||parts[1]?.startsWith('r-')&&document.getElementById(parts[1]);$$('.hit').forEach(e=>e.classList.remove('hit'));if(t){if(t.tagName==='DETAILS')t.open=true;t.scrollIntoView({behavior:'instant',block:parts[2]?'center':'start'});if(parts[2])t.classList.add('hit');}else window.scrollTo({top:0,behavior:'instant'});};
 let d=docs.find(d=>d.id===id),tab,title;
 if(current===id&&d&&parts[1]?.startsWith('s-')){go();return;}
 if(GID[id]){tab=id==='g-book'?'items':id==='g-raid'?'raid':id;title=GID[id];C.innerHTML=landing(id);$('#toc').innerHTML='';}
 else if(id==='item'&&I[parts[1]]){tab='items';title=I[parts[1]].name;C.innerHTML=`<nav class="crumb" aria-label="현재 위치"><a href="#home">홈</a> › <a href="#items">아이템 도감</a> › ${esc(I[parts[1]].cat)}</nav>`+A.itemPage(parts[1]);$('#toc').innerHTML='';d=null;}
 else{if(!d)d=docs[0];tab=tabOf(d);title=d.title;
  const toc=d.sections.map((s,i)=>`<a href="#${d.id}/s-${i}" data-section="s-${i}">${esc(s.title)}</a>`).join('');$('#toc').innerHTML=d.sections.length<2?'':`<div class="toc-title">이 문서의 내용</div>${toc}`;
  const L=docs.filter(x=>x.id!=='home'),k=L.indexOf(d),prev=L[k-1],next=L[k+1];
  C.innerHTML=d.id==='home'?d.sections[0].blocks.map((b,j)=>block(b,`u-0-${j}`)).join('')
  :`${crumbs(d.group)}<header class="article-head"><h1>${esc(d.title)}</h1><p class="lead">${esc(d.summary)}</p></header>${d.sections.length>1?`<details class="mobile-toc"><summary>이 문서의 내용</summary><div>${toc}</div></details>`:''}${d.sections.map((s,i)=>`<section class="section" id="s-${i}"><h2>${esc(s.title)}</h2>${s.blocks.map((b,j)=>block(b,`u-${i}-${j}`)).join('')}</section>`).join('')}<nav class="article-nav" aria-label="이전 다음 문서">${prev?`<a href="#${prev.id}"><small>이전 문서</small>← ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a href="#${next.id}"><small>다음 문서</small>${esc(next.title)} →</a>`:'<a href="#home">처음으로 →</a>'}</nav>`;}
 document.querySelector('.layout').classList.toggle('notoc',!$('#toc').innerHTML);current=id;document.title=`${title} · 모코코 마을 시즌 2 위키`;$('#content').classList.toggle('wide',!!d&&(['home','items','recipes','cosmetics','pets','board','map'].includes(d.id)||d.group==='계산기'));
 $$('[data-doc]').forEach(a=>{const on=a.dataset.doc===(d?d.id:id==='item'?'items':'');a.classList.toggle('active',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
 $$('[data-tab]').forEach(a=>{const on=a.dataset.tab===tab;a.classList.toggle('on',on);if(on&&a.closest('#tabbar'))a.closest('#tabbar').scrollLeft=a.offsetLeft-80;});
 $$('.app').forEach(e=>{const o=JSON.parse(e.dataset.o);try{A.APPS[e.dataset.app](e,o,parts.slice(1).join('/'));}catch(x){e.innerHTML='<aside class="note">이 부분을 불러오지 못했어요. 새로고침해 주세요.</aside>';console.error(e.dataset.app,x);}});
 if(observer)observer.disconnect();observer=new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach(e=>$$('#toc a').forEach(a=>a.classList.toggle('active',a.dataset.section===e.target.id))),{rootMargin:'-110px 0px -65% 0px'});$$('.section').forEach(s=>observer.observe(s));
 go();
}

/* ---------- 검색: 띄어쓰기 무시 + 비슷한 말 + 찾은 자리로 이동 ---------- */
const N=s=>String(s).toLowerCase().replace(/[\s·,.()\[\]"'`~!?:/\-_]/g,'');
const SY=X.syn.map(g=>[...new Set(g.map(N))]);let IDX;
function index(){if(IDX)return IDX;IDX=[];const add=(k,t,s,u,h,w,icn)=>IDX.push({t,s,u,n:N(t),h:N(h||''),w,k,icn});
 for(const i of G.items)add('아이템',i.name,`${i.cat}${i.sell?` · 기준가 ${i.sell}`:i.buy?` · ${i.buy.toLocaleString()}골드`:''}${i.src[0]?' · '+i.src[0].t:''}`,'item/'+i.id,i.cat+' '+i.src.map(s=>s.t).join(' ')+' '+((G.dishes.find(d=>d.id===i.id)||{need:[]}).need.map(k=>k.name+' '+(k.any||[]).map(a=>(I[a.replace(/_golden_star$/,'')]||{}).name).join(' ')).join(' ')),i.cat==='기술서'||i.cat==='블록'?-14:6,i.id);
 for(const d of docs){if(d.id!=='home')add('문서',d.title,d.summary,d.id,d.summary,10);d.sections.forEach((s,i)=>{if(d.id==='home')return;add('항목',s.title,d.title,`${d.id}/s-${i}`,'',4);s.blocks.forEach((b,j)=>texts(b).forEach((t,k)=>add('내용',t.length>74?t.slice(0,74)+'…':t,`${d.title} › ${s.title}`,`${d.id}/s-${i}/u-${i}-${j}-${b.text||b.tip||b.note?0:k}`,t,-6)));});}
 for(const s of G.skills)add('기술',s.name,`${G.weapons[s.w].name} · ${G.slotKo[s.slot]} · ${s.desc}`,`combat/s-${5+['sword','spear','staff','gun'].indexOf(s.w)}`,s.desc,2);
 for(const c of G.cosmetics)add('치장',c.name,`치장 · ${c.slot}`,'cosmetics','',-8,'cos_'+c.id);
 for(const f of X.faq)add('질문',f.q,f.a[0],'faq',f.a.join(' '),3);
 return IDX;}
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c;}return p[b.length];};
function find(q){const n=N(q);if(!n)return [];const V=new Map([[n,0]]);
 for(const g of SY)for(const a of g)if(n===a||(a.length>1&&n.includes(a)))for(const b of g)if(b!==a){const v=n===a?b:n.replace(a,b);if(!V.has(v))V.set(v,-3);}
 const words=q.toLowerCase().split(/\s+/).map(N).filter(Boolean);
 const R=index().map(e=>{let best=-99;for(const[v,p]of V){let s=e.k==='내용'?(e.h.includes(v)?14+(e.h.indexOf(v)<14?4:0):-99):e.n===v?60:e.n.startsWith(v)?38:e.n.includes(v)?26:e.h.includes(v)?10+(e.h.indexOf(v)<14?4:0):-99;if(s>-99)best=Math.max(best,s+p-Math.min(8,Math.max(0,e.n.length-v.length)*.25));}
  if(best===-99&&words.length>1){const all=e.n+e.h+N(e.s);let c=0,ex=0;for(const w of words){const st=w.length>2?w.slice(0,-1):w;if(all.includes(w)){c++;ex++;}else if(all.includes(st)||SY.some(g=>g.some(x=>x===w||(x.length>1&&w.includes(x)))&&g.some(x=>x.length>1&&all.includes(x))))c++;}if(c===words.length)best=9+ex*2+(words.some(w=>e.n.includes(w))?6:0);}
  return {e,s:best+e.w};}).filter(r=>r.s>-20).sort((a,b)=>b.s-a.s);
 if(!R.length&&n.length>1){const lim=n.length>4?2:1;for(const e of index()){if(e.k==='내용')continue;let d=9;for(let i=0;i<=Math.max(0,e.n.length-n.length+1)&&d>0;i++)d=Math.min(d,lev(n,e.n.slice(i,i+n.length)));if(d<=lim)R.push({e,s:20-d*8+e.w-e.n.length*.2});}R.sort((a,b)=>b.s-a.s);}
 const seen=new Set(),per={},out=[];for(const r of R){const u=r.e.u.split('/').slice(0,r.e.k==='아이템'?2:2).join('/');if(seen.has(u)&&r.e.k!=='치장')continue;per[r.e.k]=(per[r.e.k]||0)+1;if(per[r.e.k]>({아이템:7,내용:5,치장:3}[r.e.k]||5))continue;seen.add(u);out.push(r.e);if(out.length>=16)break;}return out;}
window.MokoFind=find;
const S=$('#search'),box=$('#searchResults');let sel=-1;
S.oninput=()=>{const q=S.value.trim();sel=-1;if(!q){box.hidden=true;return;}const r=find(q);box.innerHTML=r.map(e=>`<a href="#${esc(e.u)}">${e.icn?ic(e.icn):`<i class="kind">${e.k}</i>`}<span><strong>${esc(e.t)}</strong><small>${esc(e.s)}</small></span></a>`).join('')||'<div class="search-empty">찾은 것이 없어요. 더 짧은 말로 찾아보세요.<br>예: 송어, 토마토, 강화, 후라이팬</div>';box.hidden=false;};
S.onfocus=()=>{if(S.value.trim())S.oninput();};
S.onkeydown=e=>{const a=$$('#searchResults a');if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,Math.min(a.length-1,sel+(e.key==='ArrowDown'?1:-1)));a.forEach((x,i)=>x.classList.toggle('sel',i===sel));a[sel]?.scrollIntoView({block:'nearest'});}if(e.key==='Enter'&&!e.isComposing){(a[sel]||a[0])?.click();S.blur();}if(e.key==='Escape'){box.hidden=true;S.blur();}};
box.onclick=e=>{const a=e.target.closest('a');if(a){box.hidden=true;if(a.getAttribute('href')===decodeURIComponent(location.hash))route();}};
document.addEventListener('click',e=>{if(!e.target.closest('.search-wrap'))box.hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();S.focus();}if(e.key==='Escape'){closeNav();box.hidden=true;}});
$('#bnSearch').onclick=()=>{window.scrollTo({top:0,behavior:'instant'});S.focus();};
/* 새 판이 나오면 알려 주기만 하고, 읽던 화면은 그대로 둔다 */
let busy=false,last=0;
async function check(){if(document.hidden||busy||Date.now()-last<10000)return;busy=true;last=Date.now();try{const r=await fetch('version.json?t='+Math.floor(Date.now()/60000),{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)return;const v=await r.json();if(!/^[a-f0-9]{16}$/.test(v.revision||'')||v.revision===revision||$('#guideUpdate'))return;const n=document.createElement('aside');n.id='guideUpdate';n.className='guide-update';n.setAttribute('role','status');n.innerHTML='<span>위키가 새로 바뀌었어요.</span><button type="button">새 내용 보기</button>';n.querySelector('button').onclick=()=>location.reload();document.body.append(n);}catch{}finally{busy=false;}}
setInterval(check,60000);document.addEventListener('visibilitychange',check);window.addEventListener('hashchange',route);route();check();
})();
