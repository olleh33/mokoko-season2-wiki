/* 계산식 모음 (화면 없음 · node 로도 시험할 수 있음). 숫자는 모두 gamedata 에서 받고 여기에는 식만 둔다. */
(function(root){'use strict';
const C={};
/* ---- 시장 ---- 한 개 값 = 기준가 × 시세 ÷ 100 의 소수점을 버림(최소 1), 판매 보너스는 합계에 곱해 반올림 */
C.unit=(base,pct)=>Math.max(1,Math.floor(base*pct/100));
C.sale=(base,pct,n,bonus=0)=>{const p=C.unit(base,pct)*n;return bonus>0?Math.round(p*(100+bonus)/100):p;};
/* ---- 농사 ---- */
C.stars=(G,goldOpt=0)=>{const q=G.quality;return {n:q.normal/100,s:q.silver/100,g:q.gold/100,mut:goldOpt/100};};
C.farm=(G,o)=>{ // o: crop, pots, pct, yield(평균), yieldOpt, goldOpt, bonus, quality(bool), work(초), online
 const c=G.crops.find(x=>x.id===o.crop),q=C.stars(G,o.goldOpt||0),base=o.yield??(c.yMin+c.yMax)/2,per=base*(1+(o.yieldOpt||0)/100),n=per*o.pots;
 const u=C.unit(c.price,o.pct),us=C.unit(c.silver,o.pct),ug=C.unit(c.gold,o.pct);
 let avg=o.quality===false?u:q.n*u+q.s*us+q.g*ug; let rev=avg*n;
 if(o.quality!==false&&q.mut)rev+=q.mut*o.pots*(q.n/(q.n+q.s)*(ug-u)+q.s/(q.n+q.s)*(ug-us)); // 수확 1번마다 1개가 금별로
 rev=rev*(100+(o.bonus||0))/100;
 const seed=c.seed*o.pots,net=rev-seed,min=c.min+(o.work||0)/60;
 return {items:n,unit:u,avg,rev,seed,net,min,perHour:net*60/min,water:Math.ceil(c.min*60/G.water.secPer)};};
/* ---- 낚시 ---- 서버의 입질 시간(G.fishWait) 평균, 드묾·희귀 가중치에 미끼·옵션 */
C.fish=(G,o)=>{ // o: bait(id), rare(%), wait(%), extra(%), keep(%), pct, bonus, react(초)
 const b=G.baits.find(x=>x.id===o.bait),en=1+(o.rare||0)/100,up=(b&&!b.time?1+b.v/100:1)*en,top=(b&&!b.time?1+2*b.v/100:1)*en;let tot=0,sum=0;const by={};
 for(const f of G.fish){const w=f.weight<70?f.weight*top:f.weight===70?f.weight*up:f.weight;tot+=w;sum+=w*C.unit(f.price,o.pct);by[f.rarity]=(by[f.rarity]||0)+w;}
 for(const k in by)by[k]=by[k]/tot*100;
 const ev=sum/tot*(1+(o.extra||0)/100)*(100+(o.bonus||0))/100,wait=(G.fishWait[0]+G.fishWait[1])/2*(1-Math.min(60,o.wait||0)/100)*(b?1-(b.time?b.v:b.quick||0)/100:1),sec=wait+(o.react??5);
 const cost=b?b.price*(1-(o.keep||0)/100):0,n=3600/sec;return {ev,sec,catches:n,cost,net:ev-cost,perHour:(ev-cost)*n,by};};
/* ---- 요리 ---- */
C.options=(G,key)=>{ // 재료 키에 넣을 수 있는 물건과 값
 const I=C.index(G),crop=new Set(G.crops.map(c=>c.id));
 const d=G.dishes.flatMap(x=>x.need).find(n=>n.key===key);if(d&&d.any)return d.any.map(i=>{const b=i.replace('_golden_star','');return{i,name:I[b].name.replace('(동별)',i!==b?'':'(동별)')+(i!==b?' (금별)':''),price:i!==b?I[b].stars[1]:I[b].sell};});
 return crop.has(key)?[{i:key,name:I[key].name,price:I[key].sell},{i:key+'_silver_star',name:I[key].name.replace('(동별)','')+' (은별)',price:I[key].stars[0]},{i:key+'_golden_star',name:I[key].name.replace('(동별)','')+' (금별)',price:I[key].stars[1]}]:[];};
C.index=G=>G._ix||(G._ix=Object.fromEntries(G.items.map(i=>[i.id,i])));
C.dish=(G,o)=>{ // o: dish, n(인분), pct(요리 시세), ingPct(재료 시세), bonus, fast(도구 단계 단축+옵션), extra(대성공), save(절약), price(판매가 옵션), picks{key:id}, stations
 const d=G.dishes.find(x=>x.id===o.dish);let raw=0,sale=0;for(const k of d.need){const op=C.options(G,k.key),p=op.find(x=>x.i===(o.picks||{})[k.key])||op.reduce((a,b)=>a.price<=b.price?a:b);raw+=p.price*k.n;sale+=C.unit(p.price,o.ingPct??100)*k.n;}
 const val=d.plus?raw+Math.min(d.top,Math.floor(raw*d.plus/100)):raw*d.mult,base=Math.max(1,Math.round(val*(100+(o.price||0))/100)),one=C.unit(base,o.pct??100),bn=(100+(o.bonus||0))/100;
 const make=1+Math.min(G.cook.luckCap,o.extra||0)/100,keep=Math.min(G.cook.luckCap,o.save||0)/100;
 const sec=Math.max(1,Math.floor(d.sec*(100-Math.min(G.cook.fastCap,o.fast||0))/100)),st=o.stations||1;
 const rev=one*make*bn,cost=sale*bn*(1-keep),net=rev-cost;return {raw,base,one,sale,rev,cost,net,sec,perHour:net*3600/(sec+(o.hand??3))*st,total:net*(o.n||1)};};
/* ---- 서버 기록 ---- 정식 서버에서 잰 한 시간 평균 개수(sync/rates.py)에 지금 판매가를 곱함 */
C.real=(G,rows,o)=>{const I=C.index(G),b=(100+(o.bonus||0))/100,u=i=>C.unit(I[i].sell,o.pct),R={};for(const k of ['ore','log','fish']){const r=rows[k];if(!r)continue;let rev=0,cost=0,top='',best=-1;for(const [i,n] of Object.entries(r.items)){if(!I[i]||!I[i].sell)continue;rev+=u(i)*n;if(u(i)*n>best){best=u(i)*n;top=i;}}for(const [i,n] of Object.entries(r.bait||{})){const x=G.baits.find(y=>y.id===i);if(x)cost+=x.price*n;}R[k]={rev:rev*b,cost,net:rev*b-cost,n:r.n,h:r.h,top};}
 if(rows.farm){const r=rows.farm;let a=0,top='',best=-1;for(const [i,w] of Object.entries(r.mix)){if(!G.crops.some(c=>c.id===i))continue;a+=w*C.farm(G,{crop:i,pots:1,pct:o.pct}).avg;if(w>best){best=w;top=i;}}const rev=a*r.n*b;R.farm={rev,cost:r.seed,net:rev-r.seed,n:r.n,h:r.h,top};}
 if(rows.cook){const r=rows.cook,rev=r.rev*o.pct/100*b,cost=r.cost*o.pct/100;R.cook={rev,cost,net:rev-cost,n:r.n,h:r.h,top:r.top};}return R;};
/* 가진 재료로 만들 수 있는 수: 여러 요리를 고르면 재료를 나눠 쓴다. need key 별로 맞는 재료 중 싼 것부터 */
C.plan=(G,have,wants)=>{ // have {id:n}, wants [{dish,n}]
 const left={...have},out=[];
 for(const w of wants){const d=G.dishes.find(x=>x.id===w.dish);const ops=d.need.map(k=>({k,op:C.options(G,k.key).sort((a,b)=>a.price-b.price)}));
  let made=0;const used={};
  while(made<w.n){const t={};let ok=true;for(const{k,op}of ops){let need=k.n;for(const p of op){const h=(left[p.i]||0)-(t[p.i]||0);if(h<=0)continue;const u=Math.min(h,need);t[p.i]=(t[p.i]||0)+u;need-=u;if(!need)break;}if(need){ok=false;break;}}
   if(!ok)break;for(const i in t){left[i]-=t[i];used[i]=(used[i]||0)+t[i];}made++;}
  const miss=[];if(made<w.n){const rest=w.n-made,tmp={...left};for(const{k,op}of ops){let need=k.n*rest;for(const p of op){const u=Math.min(tmp[p.i]||0,need);if(u){tmp[p.i]-=u;need-=u;}}if(need>0)miss.push({name:k.name,key:k.key,n:need});}}
  out.push({dish:w.dish,want:w.n,made,used,miss});}
 return {rows:out,left};};
C.max=(G,have,dish)=>C.plan(G,have,[{dish,n:999}]).rows[0].made;
/* ---- 강화 ---- ticket: 'none' | 'normal' | 'adv' (하락이 시작되는 단계부터 매번 1장) */
C.step=(G,l,ticket)=>{const r=G.enh.rows[l],use=ticket!=='none'&&r.ticket;return {p:Math.min(100,r.rate+(use&&ticket==='adv'?G.enh.advBonus:0))/100,drop:use?0:r.drop/100,cost:{try:1,stone:r.stone,gold:r.gold,aqua:r.aqua,ticket:use?1:0}};};
C.enhance=(G,from,to,ticket='none')=>{ // 목표까지 평균: E(l) = (c + (1-p)·d·E(l-1)) / p
 const K=['try','stone','gold','aqua','ticket'],E=[],rows=[];
 for(let l=0;l<to;l++){const s=C.step(G,l,ticket),e={};for(const k of K)e[k]=(s.cost[k]+(l?(1-s.p)*s.drop*E[l-1][k]:0))/s.p;E.push(e);if(l>=from)rows.push({to:l+1,rate:s.p*100,drop:s.drop*100,once:s.cost,avg:e});}
 const sum=Object.fromEntries(K.map(k=>[k,rows.reduce((a,r)=>a+r.avg[k],0)])),once=Object.fromEntries(K.map(k=>[k,rows.reduce((a,r)=>a+r.once[k],0)]));return {rows,avg:sum,min:once};};
C.simulate=(G,from,to,ticket,n=2000,rnd=Math.random)=>{const R=[];for(let i=0;i<n;i++){let l=from,g=0,st=0,t=0,tk=0,aq=0;while(l<to&&t<200000){const s=C.step(G,l,ticket);t++;g+=s.cost.gold;st+=s.cost.stone;tk+=s.cost.ticket;aq+=s.cost.aqua;if(rnd()<s.p)l++;else if(l&&s.drop&&rnd()<s.drop)l--;}R.push({try:t,gold:g,stone:st,ticket:tk,aqua:aq});}
 const q=(k,p)=>R.map(x=>x[k]).sort((a,b)=>a-b)[Math.min(n-1,Math.floor(n*p))];const o={};for(const k of['try','gold','stone','ticket','aqua'])o[k]=[q(k,.1),q(k,.5),q(k,.9)];return o;};
/* ---- 장비 제작·승급 ---- piece: 'sword'… 또는 'armor_helmet'… */
C.recipe=(G,id)=>G.recipes.find(r=>r.id===id);
C.gear=(G,o)=>{ // o: piece, from(0=없음), to, enhFrom, enhTo, ticket
 const m={};let gold=0;const add=(k,n)=>m[k]=(m[k]||0)+n,steps=[];
 for(let t=o.from;t<o.to;t++){const r=C.recipe(G,`${o.piece}_t${t+1}`);r.mats.forEach(([k,n])=>add(k,n));gold+=r.gold;if(t>0)add('gem_amethyst',G.enh.inheritAmethyst);steps.push({tier:t+1,how:t===0?'제작':'승급',gold:r.gold,mats:r.mats});}
 const e=o.enhTo>o.enhFrom?C.enhance(G,o.enhFrom,o.enhTo,o.ticket):null;return {mats:m,gold,steps,enh:e,cap:G.cap[Math.max(1,o.to)-1]};};
C.minTier=(G,lv)=>G.cap.findIndex(c=>c>=lv)+1;
/* ---- 전투 ---- */
C.cap=(G,k,v)=>k in G.statCap?Math.min(G.statCap[k],v):v;
C.hero=(G,b)=>{ // b: w, wt, we, armor[{t,e}×4], opt{능력치 합}, trk{능력치 합}, skills{slot:idx}, boss, stun, ambush, food
 const W=G.weapons[b.w],E=G.enh,op=b.opt||{},tk=b.trk||{},s=k=>C.cap(G,k,(op[k]||0)+(tk[k]||0));
 const power=W.base[b.wt-1]*(1+E.weaponPct/100*b.we)*(1+(op.skill_dmg||0)/100);let hp=G.baseHp+(op.max_hp||0)+(tk.max_hp||0),cut=0;
 (b.armor||[]).forEach((a,i)=>{if(!a||!a.t)return;hp+=G.armor.hp[a.t-1][i]+E.armorHp*a.e;cut+=G.armor.cut[a.t-1][i]+E.armorCut*a.e;});
 const taken=Math.max(1-G.fight.maxCut,(1-Math.min(.95,cut/100))*(1-s('dmg_red')/100)*(b.w==='sword'?G.fight.swordCut:1));
 return {power,hp,cut,taken,ehp:hp/taken,dodge:s('dodge'),speed:s('speed')+(b.w==='spear'?10:0),shield:s('shield'),stat:s,b};};
C.crit=(G,h,sk,amb)=>{const b=h.b;return Math.min(G.statCap.crit,sk.crit+h.stat('crit')+(b.w==='spear'?G.fight.spearCrit:0)+(amb&&b.w==='spear'?30:0));};
C.critMul=(G,h)=>G.fight.critBase+h.stat('crit_dmg')/100+(h.b.w==='gun'?G.fight.gunCrit:0);
C.skill=(G,h,sk)=>{ // 한 번 썼을 때 한 적에게 들어가는 피해와 재사용 시간
 const b=h.b,tk=b.trk||{};let one=h.power*sk.mult;if(sk.slot==='basic')one*=1+((b.opt||{}).basic_dmg||0)/100;
 if(b.boss)one*=1+h.stat('boss_dmg')/100;if(b.stun)one*=1+h.stat('stun_dmg')/100;one*=1+(tk.skill_dmg||0)/100;if(b.markOn)one*=G.fight.mark;
 const cr=C.crit(G,h,sk,b.ambush)/100,cm=C.critMul(G,h),hits=Math.max(1,sk.hits),avg=one*(1+cr*(cm-1));
 let cd=(b.w==='staff'?Math.round(sk.cd*G.fight.staffCd):sk.cd)/20;cd*=sk.slot==='basic'?1/(1+h.stat('atk_speed')/100):sk.slot==='evade'?1-Math.min(40,h.stat('dash_cdr'))/100:1-h.stat('cdr')/100;
 return {hit:one,critHit:one*cm,crit:cr*100,cast:avg*hits,cd,dps:sk.mult?avg*hits/cd:0,hits};};
C.build=(G,b)=>{const h=C.hero(G,b),rows=[];for(const slot of['basic','n1','n2','n3','ult','evade']){const sk=G.skills.find(x=>x.w===b.w&&x.slot===slot&&x.idx===((b.skills||{})[slot]||1));if(sk)rows.push({sk,...C.skill(G,h,sk)});}
 const dps=rows.reduce((a,r)=>a+r.dps,0),burst=rows.filter(r=>r.sk.slot!=='basic').reduce((a,r)=>a+(r.sk.mult?r.cast:0),0);return {h,rows,dps,burst,noUlt:dps-(rows.find(r=>r.sk.slot==='ult')?.dps||0)};};
root.MokoCalc=C;if(typeof module!=='undefined')module.exports=C;
})(typeof window!=='undefined'?window:globalThis);
