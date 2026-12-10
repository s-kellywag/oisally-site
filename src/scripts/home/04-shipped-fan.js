(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const scene=document.getElementById('fan'); if(!scene) return;
  const stick=scene.querySelector('.fan-stick'), head=scene.querySelector('.fan-head');
  const cards=[...scene.querySelectorAll('.fan-card')], inners=cards.map(c=>c.querySelector('.fc-inner')), n=cards.length;
  const tip=scene.querySelector('.fan-tip'), cap=scene.querySelector('.fan-cap'), labels=[...scene.querySelectorAll('.fan-labels span')];
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, lerp=(a,b,t)=>a+(b-a)*t;
  const rnd=i=>{ const x=Math.sin(i*12.9898+4.1)*43758.5453; return (x-Math.floor(x))-.5; };
  const jit=cards.map((_,i)=>rnd(i)), dep=cards.map((_,i)=>rnd(i+40));      /* stack jitter, and each card's depth in the wall */
  const GROUPS=['apple','microsoft','community'], gi=cards.map(c=>GROUPS.indexOf(c.dataset.k));
  const inG=cards.map((c,i)=>cards.slice(0,i).filter(d=>d.dataset.k===c.dataset.k).length), gN=GROUPS.map(g=>cards.filter(c=>c.dataset.k===g).length);
  /* eased state per card: everything glides, so scroll, mode switches and hover never jump */
  const st=cards.map((_,i)=>({x:0,y:-innerHeight*.6,z:0,rz:0,ry:0,sc:1,op:0}));
  const hov=cards.map(()=>0), last=cards.map(()=>'');
  let mode='impact', cur=0, prev=performance.now(), hot=-1, flowA=0, capI=-1, labelA=0, mx=0, my=0;
  addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; },{passive:true});
  function setMode(m){ if(m===mode) return;
    /* keep your place: same progress through the section after its height changes, so nothing jumps */
    const r=scene.getBoundingClientRect(), top=r.top+scrollY, p0=clamp(-r.top/(r.height-innerHeight));
    mode=m; scene.style.height=HEIGHT[m]+'vh';
    if(r.top<0 && r.bottom>innerHeight){ const nh=scene.getBoundingClientRect().height; scrollTo({top:top+p0*(nh-innerHeight), behavior:'instant'}); } stick.classList.remove('mode-employer','mode-impact','mode-flow'); stick.classList.add('mode-'+m);
    scene.querySelectorAll('.fan-modes:not(.fan-styles) button[data-m]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.m===m?'true':'false')); hideTip(); }
  scene.querySelectorAll('.fan-modes:not(.fan-styles) button[data-m]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));
  stick.classList.add('mode-impact','style-bento');
  scene.addEventListener('focusin',e=>{ if(!e.target.closest('.fan-card')||mode==='flow') return;
    const r=scene.getBoundingClientRect(), target=r.top+scrollY+.5*(r.height-innerHeight);
    if(Math.abs(scrollY-target)>innerHeight*.1) scrollTo({top:target, behavior:'smooth'}); });
  const NUM=cards.map(c=>c.querySelector('.fc-num-data').dataset), SPAN=NUM.map(d=>[+d.cs||1,+d.rs||1]);
    cards.forEach((c,i)=>{ c.querySelector('.fc-hcap b').textContent=c.dataset.t; c.querySelector('.fc-num').textContent=NUM[i].num; c.querySelector('.fc-sub').textContent=NUM[i].sub; if(SPAN[i][0]*SPAN[i][1]>=4) c.dataset.big='1'; });
  let style='bento';
  scene.querySelectorAll('.fan-styles button').forEach(b=>b.addEventListener('click',()=>{ style=b.dataset.s;
    stick.classList.remove('style-bento','style-numbers','style-photo','style-colour'); stick.classList.add('style-'+style);
    scene.querySelectorAll('.fan-styles button').forEach(x=>x.setAttribute('aria-pressed', x===b?'true':'false')); if(mode!=='impact') setMode('impact'); }));
  const HEIGHT={impact:230, flow:380};
  function hideTip(){ tip.classList.remove('on'); }
  function showTip(c){ if(mode!=='employer') return; const r=c.getBoundingClientRect();
    tip.replaceChildren(); const add=(cls,t)=>{ const e=document.createElement('p'); e.className=cls; e.textContent=t; tip.append(e); };
    add('tco',c.dataset.co); add('tt',c.dataset.t); if(mode!=='impact') add('ti',c.dataset.imp); add('tr',c.dataset.role);
    const x=Math.min(innerWidth-300, Math.max(16, r.left+r.width/2-140)); let y=r.top-tip.offsetHeight-14; if(y<16) y=r.bottom+14;
    tip.style.left=x+'px'; tip.style.top=y+'px'; tip.classList.add('on'); }
  function goTo(c){ window.__openAll?.(); document.querySelector(c.dataset.href)?.scrollIntoView({behavior:'smooth', block:'center'}); }
  function flowTarget(i){ const r=scene.getBoundingClientRect(); return r.top+scrollY+((i/(n-1))*.78+.08)*(r.height-innerHeight); }
  cards.forEach((c,i)=>{
    const on=()=>{ hot=i; c.classList.add('hot'); showTip(c); }, off=()=>{ if(hot===i) hot=-1; c.classList.remove('hot'); hideTip(); };
    c.addEventListener('pointerenter',on); c.addEventListener('pointerleave',off); c.addEventListener('focus',()=>{ if(c.matches(':focus-visible')) on(); }); c.addEventListener('blur',off);
    if(c.classList.contains('more')){ c.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); c.click(); } }); return; }   /* the ninth tile opens the full list (handled with the list) */
    const act=()=>{ if(mode==='flow' && Math.round(flowA)!==i) scrollTo({top:flowTarget(i), behavior:'smooth'}); else openSheet(i); };
    c.addEventListener('click',act); c.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); act(); } });
  });
  cap.querySelector('.fcap-go').addEventListener('click',e=>{ e.preventDefault(); openSheet(Math.round(flowA)); });
  /* Detail sheet: the card's own story, plus anything drafted on the old site (marked as draft) */
  const DETAIL=JSON.parse(document.getElementById('fan-detail').textContent);
  const sh=document.createElement('div'); sh.className='fsheet'; sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','true'); sh.setAttribute('aria-hidden','true'); sh.setAttribute('aria-labelledby','fsheet-t'); sh.inert=true;
  sh.innerHTML='<div class="fsheet-card"><button type="button" class="fsheet-x" aria-label="Close">×</button><div class="fsheet-img"></div><div class="fsheet-body"></div></div>';
  document.body.append(sh); let shFrom=null;
  const el=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
  function openSheet(i){ const c=cards[i], d=DETAIL[c.dataset.t]||{}; shFrom=c; hideTip();
    const im=sh.querySelector('.fsheet-img'); im.replaceChildren(); const src=c.querySelector('.fc-img img'); if(src){ const m=src.cloneNode(); m.removeAttribute('loading'); im.append(m); } im.append(c.querySelector('.fc-logo').cloneNode(true));
    const b=sh.querySelector('.fsheet-body'); b.replaceChildren();
    const ht=el('h3','fsheet-t',c.dataset.t); ht.id='fsheet-t'; b.append(el('p','fsheet-co',c.dataset.co), ht);
    const f=el('div','fsheet-fig'); f.append(el('b',null,NUM[i].num), el('span',null,c.dataset.imp)); b.append(f);
    b.append(el('p','fsheet-role',c.dataset.role)); if(d.desc) b.append(el('p','fsheet-desc',d.desc));
    if(d.arch){ const a=el('div','fsheet-arch'); a.append(el('h4',null,'From soundsbysal.com — draft, not yet approved')); if(d.arch.meta) a.append(el('p','meta',d.arch.meta));
      (d.arch.paras||[]).forEach(t=>a.append(el('p',null,t))); if(d.arch.list){ const u=el('ul'); d.arch.list.forEach(t=>u.append(el('li',null,t))); a.append(u); } b.append(a); }
    const go=el('button','fsheet-go','See it in the full list ↓'); go.type='button'; go.addEventListener('click',()=>{ closeSheet(); setTimeout(()=>goTo(c),300); }); b.append(go);
    sh.inert=false; sh.classList.add('on'); sh.setAttribute('aria-hidden','false'); sh.querySelector('.fsheet-x').focus({preventScroll:true}); }
  function closeSheet(){ sh.classList.remove('on'); sh.setAttribute('aria-hidden','true'); sh.inert=true; shFrom?.focus({preventScroll:true}); }
  sh.addEventListener('click',e=>{ if(e.target===sh) closeSheet(); }); sh.querySelector('.fsheet-x').addEventListener('click',closeSheet);
  addEventListener('keydown',e=>{ if(!sh.classList.contains('on')) return; if(e.key==='Escape') closeSheet();
    if(e.key==='Tab'){ const f=[...sh.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])')]; if(!f.length) return;
      const i=f.indexOf(document.activeElement); e.preventDefault(); f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus(); } });

  /* Each card drops in from above (out of the section before) at its own random moment, turning
     a little as it falls, and lands in place. No pile, so no stacked shadows. */
  const FD={dur:.53, spread:.56, fade:1, dist:1.6, h:.8};
  const exitU=cards.map((_,i)=>rnd(i+130)+.5), dropU=cards.map((_,i)=>rnd(i+90)+.5), dropX=cards.map((_,i)=>rnd(i+7)*260), dropR=cards.map((_,i)=>rnd(i+21)*38), dropT=cards.map((_,i)=>rnd(i+33)*30);
  let drop=0, exitP=0;
  let wallKey='', wallCache=[], wallH=0, wallOver=0;
  function wallLayout(H,W){
    const headB=head.offsetTop+head.offsetHeight, top0=headB+36, room=H*.95-top0;   /* the wall sits right under the heading; the two drift together */
    const key=W+'x'+H+style+headB; if(key===wallKey) return wallCache; wallKey=key;
    const roomy=style==='bento', cols=W<760?2:(roomy?4:(W<1100?4:6)), gap=W<700?10:(roomy?22:14), occ=[], pos=[];
    const span=i=> style==='bento'? [Math.min(SPAN[i][0],cols), SPAN[i][1]] : [1,1];
    const free=(r,c,cs,rs)=>{ if(c+cs>cols) return false; for(let y=r;y<r+rs;y++) for(let x=c;x<c+cs;x++) if(occ[y]&&occ[y][x]) return false; return true; };
    for(let i=0;i<n;i++){ const [cs,rs]=span(i); let placed=false;
      for(let r=0;!placed;r++) for(let c=0;c<cols&&!placed;c++) if(free(r,c,cs,rs)){ for(let y=r;y<r+rs;y++){ occ[y]=occ[y]||[]; for(let x=c;x<c+cs;x++) occ[y][x]=1; } pos.push({r,c,cs,rs}); placed=true; } }
    const R=occ.length, cw=roomy? Math.min(300,(W*.84-(cols-1)*gap)/cols) : Math.min(230,(W*.88-(cols-1)*gap)/cols), chh=roomy? (W<760 ? cw*1.02 : Math.min(cw*.62,(room-(R-1)*gap)/R)) : Math.min(cw*(style==='photo'?.8:.78), (H*.50-(R-1)*gap)/R);
    const gw=cols*cw+(cols-1)*gap, left=-gw/2, top=top0;
    wallH=R*chh+(R-1)*gap; wallOver=W<760?Math.max(0,wallH-room+28):0; wallCache=pos.map(p=>{ const w=p.cs*cw+(p.cs-1)*gap, h=p.rs*chh+(p.rs-1)*gap; return {x:left+p.c*(cw+gap)+w/2, y:top+p.r*(chh+gap)+h/2, w, h}; });
    return wallCache;
  }
  function finalPose(i,H,W){
    const drift=Math.max(0,cur-.25)*H*.12;
    const baseW=W<700?150:200;
    if(mode==='impact'){ const L=wallLayout(H,W)[i];
      const pan=drift;   /* never still while pinned: the wall drifts up with its heading, tiles at slightly different rates */
      const over=wallOver*clamp((cur-.22)/.6);   /* phone: the tall wall travels up through the pinned frame */
      return {x:L.x, y:L.y-pan-over, z:0, rz:0, ry:0, sc:1, op:1, w:L.w, h:L.h};
    }
    if(mode==='employer'){
      const cxs=[W*.25,W*.55,W*.81], g=gi[i], j=inG[i], cols=g===0?3:2, cw=Math.min(150, W*.095), ch=cw*1.02, gw=cols*cw*1.1;
      return {x:cxs[g]-W/2-gw/2+(j%cols+.5)*cw*1.1, y:H*.40+(Math.floor(j/cols)+.5)*ch*1.08, z:0, rz:0, ry:0, sc:cw/baseW, op:1};
    }
    const fa=clamp((cur-.08)/.78)*(n-1); flowA=fa; const d=i-fa, ad=Math.abs(d);
    return {x:Math.sign(d)*(ad<=1?ad*W*.2:W*.2+(ad-1)*W*.065), y:H*.47, z:-ad*150, rz:0, ry:-clamp(d,-1,1)*52, sc:ad<1?lerp(1.55,1,ad):1, op:ad>6?0:1};
  }
  function targets(H,W,settle){
    const out=[];
    for(let i=0;i<n;i++){
      const t=finalPose(i,H,W);
      const start=.02+dropU[i]*FD.spread*(1-FD.dur), f=clamp((drop-start)/FD.dur), e=1-Math.pow(1-f,3);   /* ease-out: lands softly */
      if(f<1){ t.x+=dropX[i]*(1-e); t.y-=(1-e)*H*FD.h; t.z+=(1-e)*160; t.rz+=dropR[i]*(1-e); t.ry+=dropT[i]*(1-e); t.op*=Math.pow(clamp(f/FD.fade),1.6); }   /* opacity builds gradually over the fall */
      const xs=.02+exitU[i]*FD.spread*(1-FD.dur), fx=clamp((exitP-xs)/FD.dur), ex=fx*fx*fx;   /* ease-in: lifts off gently, then falls */
      if(fx>0){ t.x-=dropX[i]*ex; t.y+=ex*H*FD.h; t.z+=ex*160; t.rz-=dropR[i]*ex; t.ry-=dropT[i]*ex; t.op*=Math.pow(clamp((1-fx)/FD.fade),1.6); }
      out.push(t);
    }
    return out;
  }
  function frame(now){
    const dt=Math.min(.1,(now-prev)/1000); prev=now;
    const r=scene.getBoundingClientRect(), H=innerHeight, W=innerWidth;
    const target=clamp(-r.top/(r.height-H)); cur+=(target-cur)*(1-Math.exp(-dt*7));
    const dropT2=clamp((H*1.0-r.top)/(H*FD.dist)); drop+=(dropT2-drop)*(1-Math.exp(-dt*7));
    const exitT2=clamp((H*1.4-r.bottom)/(H*.55));   /* the wall finishes leaving by the time the pin releases, so the screen is never left empty while the frame scrolls away (Going deeper rises into that space; see .deep) */ exitP+=(exitT2-exitP)*(1-Math.exp(-dt*7));
    if (r.bottom>-50 && r.top<H+50){
      const settle=0, T=targets(H,W,settle);
      const kp=1-Math.exp(-dt*9), kh=1-Math.exp(-dt*8);           /* follow speed for position, and for the hover lift */
      for(let i=0;i<n;i++){
        const s0=st[i], t=T[i]; for(const k in t){ if(k==='w'||k==='h') continue; s0[k]+=(t[k]-s0[k])*kp; }
        hov[i]+=((hot===i?1:0)-hov[i])*kh;
        const tf=`translate(-50%,-50%) translate3d(${s0.x.toFixed(1)}px,${s0.y.toFixed(1)}px,${s0.z.toFixed(1)}px) rotateZ(${s0.rz.toFixed(2)}deg) rotateY(${s0.ry.toFixed(2)}deg) scale(${s0.sc.toFixed(3)})`;
        if(tf!==last[i]){ cards[i].style.transform=tf; last[i]=tf; }
        const sz= t.w? (Math.round(t.w)+'|'+Math.round(t.h)) : '';
        if(cards[i].dataset.sz!==sz){ cards[i].dataset.sz=sz; if(t.w){ cards[i].style.setProperty('--cw',Math.round(t.w)+'px'); cards[i].style.setProperty('--ch',Math.round(t.h)+'px'); } else { cards[i].style.removeProperty('--cw'); cards[i].style.removeProperty('--ch'); } }
        const op=s0.op.toFixed(3); if(cards[i].style.opacity!==op) cards[i].style.opacity=op;
        const lift= mode==='impact' ? `translateY(${(-hov[i]*4).toFixed(1)}px) scale(${(1+hov[i]*.02).toFixed(3)})` : `translateZ(${(hov[i]*60).toFixed(1)}px) scale(${(1+hov[i]*.06).toFixed(3)})`; if(inners[i].style.transform!==lift) inners[i].style.transform=lift;
      }
      /* stable stacking: decided by mode and position, never by hover, so cards don't swap places while you point */
      const zs=mode==='flow'? cards.map((_,i)=>200-Math.round(Math.abs(i-flowA)*10)) : cards.map((_,i)=>mode==='impact'? 100+Math.round(dep[i]*40) : 100);
      cards.forEach((c,i)=>{ const z=String(hot===i?400:zs[i]); if(c.style.zIndex!==z) c.style.zIndex=z; });
      labelA+=((mode==='employer'?ease(clamp((drop-.55)/.4))*(1-settle):0)-labelA)*kp;
      const cxs=[W*.25,W*.55,W*.81]; labels.forEach((l,k)=>{ l.style.left=cxs[k]+'px'; l.style.top=(H*.40-36)+'px'; l.style.opacity=labelA.toFixed(3); });
      if(mode==='flow'){ const k=Math.round(flowA); if(k!==capI){ capI=k; const cc=cards[k];
        cap.querySelector('.fcap-co').textContent=cc.dataset.co; cap.querySelector('.fcap-t').textContent=cc.dataset.t; cap.querySelector('.fcap-imp').textContent=cc.dataset.imp; cap.querySelector('.fcap-role').textContent=cc.dataset.role; } }
      head.style.opacity=(1-ease(clamp((exitP-.15)/.6))).toFixed(3); head.style.transform=`translateY(${(-Math.max(0,cur-.25)*H*.12-(mode==='impact'?wallOver*clamp((cur-.22)/.6):0)).toFixed(1)}px)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
