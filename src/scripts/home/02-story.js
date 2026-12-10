(() => {
  /* Story: each chapter's first line carries the scroll; the rest opens in place */
  /* Unfolding moves things rather than fading them: each element is measured where it is, the layout changes in one step,
     and then everything glides from its old place to its new one (FLIP). The print that is also a stop's thumbnail flies
     into that slot; only genuinely new content (the detail paragraphs, other thumbnails) fades in, once the motion settles. */
  const EASE='cubic-bezier(.5,0,.15,1)', DUR=950;
  const rotOf=el=>{ const c=getComputedStyle(el); const v=(c.rotate&&c.rotate!=='none')?c.rotate:c.getPropertyValue('--r'); return parseFloat(v)||0; };
  const geo=el=>{ const r=el.getBoundingClientRect(); return {cx:r.left+r.width/2, cy:r.top+r.height/2, w:el.offsetWidth, h:el.offsetHeight, r:rotOf(el)}; };
  const layer=document.createElement('div'); layer.className='ph-ghosts'; layer.innerHTML='<div class="stop-ph"></div>'; document.body.append(layer);
  function ghost(el,g){ const c=el.cloneNode(true); c.removeAttribute('data-par'); c.removeAttribute('tabindex'); c.className=c.className.replace(/\b(rv|in)\b/g,'');
    Object.assign(c.style,{position:'fixed',left:(g.cx-g.w/2)+'px',top:(g.cy-g.h/2)+'px',width:g.w+'px',height:g.h+'px',margin:'0',opacity:'1',transform:'none',rotate:'0deg',scale:'1',translate:'none',filter:'none',transition:'none',maxWidth:'none',flex:'none'});
    (el.closest('.stop-ph')?layer.firstChild:layer).append(c); return c; }
  /* two copies travel together from A to B, crossfading mid-flight, so the frame changes style without a pop */
  function fly(a,ga,b,gb,delay=0){ const dx=gb.cx-ga.cx, dy=gb.cy-ga.cy, s=gb.w/ga.w;
    const A=ghost(a,ga), B=ghost(b,gb), o={duration:DUR,easing:EASE,delay,fill:'both'};
    A.animate([{transform:`translate(0,0) rotate(${ga.r}deg)`},{transform:`translate(${dx}px,${dy}px) scale(${s}) rotate(${gb.r}deg)`}],o);
    A.animate([{opacity:1},{opacity:1,offset:.35},{opacity:0,offset:.7},{opacity:0}],o);
    B.animate([{transform:`translate(${-dx}px,${-dy}px) scale(${1/s}) rotate(${ga.r}deg)`},{transform:`translate(0,0) rotate(${gb.r}deg)`}],o);
    B.animate([{opacity:0},{opacity:0,offset:.35},{opacity:1,offset:.7},{opacity:1}],o);
    return [A,B]; }
  const shown=el=>el.offsetParent!==null;
  document.querySelectorAll('.hello-form').forEach(fm=>fm.addEventListener('submit',async e=>{ e.preventDefault();
    const st=fm.querySelector('.hello-status'), b=fm.querySelector('button[type=submit]'); b.disabled=true; st.textContent='Sending…';
    try{ const r=await fetch(fm.action,{method:'POST',body:new FormData(fm),headers:{Accept:'application/json'}}); if(!r.ok) throw 0;
      fm.reset(); st.textContent='Thanks, it’s on its way. I’ll get back to you soon – hang tight!'; }
    catch{ st.textContent='That didn’t send. Please email sal@oisally.com instead.'; }
    b.disabled=false; }));
  document.querySelectorAll('.ch-tog').forEach(btn=>{ const k=btn.closest('.ch').querySelector('.ch-k'); if(!k) return;
    const up=document.createElement('button'); up.type='button'; up.className='ch-fold'; up.setAttribute('aria-controls',btn.getAttribute('aria-controls'));
    up.innerHTML='Fold the chapter <i aria-hidden="true">↑</i>'; up.addEventListener('click',()=>{ btn.click(); btn.focus({preventScroll:true}); }); k.append(up); });
  document.querySelectorAll('.ch-tog').forEach(btn=>{ const ms=btn.getAttribute('aria-controls').split(' ').map(id=>document.getElementById(id));
    btn.addEventListener('click',async()=>{ const open=btn.getAttribute('aria-expanded')!=='true';
      if(btn.dataset.busy) return; btn.dataset.busy='1';
      const ch=btn.closest('.ch'), calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
      btn.setAttribute('aria-expanded',String(open)); const lab=btn.querySelector('span');
      if(calm) lab.textContent=open?'Fold the chapter':'Read the chapter';
      else { lab.animate([{opacity:1},{opacity:0,offset:.4},{opacity:0,offset:.6},{opacity:1}],{duration:560,easing:'ease-in-out'}); setTimeout(()=>lab.textContent=open?'Fold the chapter':'Read the chapter',260); }
      const apply=()=>{ ch.classList.toggle('open',open); ms.forEach(m=>{ m.classList.toggle('open',open); m.toggleAttribute('inert',!open); }); };
      if(calm){ ch.classList.add('flipping'); apply();
        requestAnimationFrame(()=>{ ch.classList.remove('flipping'); delete btn.dataset.busy; }); return; }
      const fresh=[...ch.querySelectorAll('.ch-more-in > :not(.stop-ph), .stop-ph figure')];
      const prints=[...ch.querySelectorAll('.ch-ph .pr')], thumbs=[...ch.querySelectorAll('.stop-ph figure')];
      const srcOf=f=>f.querySelector('img').getAttribute('src');
      /* closing: the new content leaves first, quickly, so the glide back has only the summary lines to move */
      if(!open){ await Promise.all(fresh.filter(f=>!thumbs.includes(f)||!prints.some(p=>srcOf(p)===srcOf(f))).map(f=>
        f.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -6px'}],{duration:260,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).finished)); }
      const movers=[...ch.querySelectorAll('.ch-k, .ch-lead, .ch-sub, .ch-stops > div, .ch-stops > div > dt, .stop-s, .ch-close, .ch-tog, .ch-strip, .ch-cta')];
      const first=new Map(movers.map(e=>[e,e.getBoundingClientRect()])), h0=ch.offsetHeight;
      const before=new Map([...prints,...thumbs].filter(shown).map(e=>[e,geo(e)]));
      ch.classList.add('flipping');
      apply();
      ch.getAnimations({subtree:true}).forEach(a=>{ if(a.effect?.target && fresh.includes(a.effect.target)) a.cancel(); });
      const h1=ch.offsetHeight, opt={duration:DUR,easing:EASE};
      const after=new Map([...prints,...thumbs].filter(shown).map(e=>[e,geo(e)]));
      const d=new Map(movers.filter(shown).map(e=>{ const a=first.get(e), b=e.getBoundingClientRect(); return [e,[a.left-b.left,a.top-b.top]]; }));
      d.forEach(([dx,dy],e)=>{ const par=movers.find(m=>m!==e&&m.contains(e)), [px,py]=par&&d.get(par)||[0,0]; dx-=px; dy-=py;
        if(Math.abs(dx)+Math.abs(dy)>.5) e.animate([{translate:`${dx}px ${dy}px`},{translate:'0 0'}],opt); });
      ch.animate([{height:h0+'px',clipPath:'inset(-400px -400px 0 -400px)'},{height:h1+'px',clipPath:'inset(-400px -400px 0 -400px)'}],opt);
      const anims=[], hide=[], ghosts=[];
      /* prints that disappear in this layout pair with the thumbnail showing the same picture */
      const pairs=prints.filter(p=>open?!shown(p):before.has(p)===false).map(p=>[p,thumbs.find(t=>srcOf(t)===srcOf(p))]);
      pairs.forEach(([p,t])=>{ if(open){ if(!before.has(p)) return;
          if(t&&after.has(t)){ ghosts.push(...fly(p,before.get(p),t,after.get(t))); hide.push(t); }
          else { const g=ghost(p,before.get(p)); ghosts.push(g); g.animate([{opacity:1,transform:`rotate(${before.get(p).r}deg)`},{opacity:0,transform:`translateY(18px) scale(.96) rotate(${before.get(p).r}deg)`}],{duration:DUR*.55,easing:EASE,fill:'both'}); } }
        else { if(!shown(p)) return;
          if(t&&before.has(t)){ ghosts.push(...fly(t,before.get(t),p,after.get(p))); hide.push(p); }
          else anims.push(p.animate([{opacity:0},{opacity:1}],{duration:DUR*.6,delay:DUR*.4,easing:'ease-out',fill:'backwards'})); } });
      hide.forEach(h=>h.style.visibility='hidden');
      if(open){ let k=0; fresh.forEach(f=>{ if(hide.includes(f)||!shown(f)) return;
        anims.push(f.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:DUR*.7,delay:DUR*.45+Math.min(40*k++,320),easing:EASE,fill:'backwards'})); }); }
      await new Promise(r=>setTimeout(r,DUR+40)); await Promise.all(anims.map(a=>a.finished.catch(()=>{})));
      hide.forEach(h=>h.style.visibility=''); ghosts.forEach(g=>g.remove());
      if(!open) fresh.forEach(f=>f.getAnimations().forEach(a=>a.cancel()));
      ch.classList.remove('flipping'); delete btn.dataset.busy; }); });

  /* every story photo lifts on hover and opens large on click (or Enter), growing out of where it sits */
  const view=document.createElement('div'); view.className='ph-view'; view.hidden=true; view.setAttribute('role','dialog'); view.setAttribute('aria-modal','true');
  view.innerHTML='<button class="ph-x" type="button" aria-label="Close photo">×</button><figure><img alt=""><figcaption></figcaption></figure>'; document.body.append(view);
  const vf=view.querySelector('figure'), vi=view.querySelector('img'), vc=view.querySelector('figcaption'), vx=view.querySelector('.ph-x');
  let from=null;
  function openView(f){ const img=f.querySelector('img'); from=f; vi.src=img.currentSrc||img.src; vi.alt=img.alt; vc.textContent=f.querySelector('figcaption')?.textContent||'';
    view.classList.toggle('scr',f.classList.contains('scr')); view.setAttribute('aria-label',vc.textContent||'Photo'); view.hidden=false; vx.focus({preventScroll:true});
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a=f.getBoundingClientRect(), b=vf.getBoundingClientRect(), s=a.width/b.width;
    vf.animate([{transform:`translate(${a.left+a.width/2-(b.left+b.width/2)}px,${a.top+a.height/2-(b.top+b.height/2)}px) scale(${s}) rotate(${rotOf(f)}deg)`},{transform:'none'}],{duration:620,easing:'cubic-bezier(.22,1,.36,1)'});
    view.animate([{backgroundColor:'rgba(43,21,48,0)',backdropFilter:'blur(0px)'},{}],{duration:500,easing:'ease-out'}); }
  async function closeView(){ if(view.hidden) return; const f=from;
    if(f&&!matchMedia('(prefers-reduced-motion: reduce)').matches){ const a=f.getBoundingClientRect(), b=vf.getBoundingClientRect(), s=a.width/b.width, onScreen=a.bottom>0&&a.top<innerHeight;
      const t=onScreen?`translate(${a.left+a.width/2-(b.left+b.width/2)}px,${a.top+a.height/2-(b.top+b.height/2)}px) scale(${s}) rotate(${rotOf(f)}deg)`:'translateY(30px) scale(.94)';
      await Promise.all([vf.animate([{transform:'none',opacity:1},{transform:t,opacity:onScreen?1:0}],{duration:480,easing:'cubic-bezier(.5,0,.2,1)',fill:'forwards'}).finished,
        view.animate([{},{backgroundColor:'rgba(43,21,48,0)',backdropFilter:'blur(0px)'}],{duration:480,easing:'ease-in',fill:'forwards'}).finished]); }
    view.hidden=true; view.getAnimations({subtree:true}).forEach(a=>a.cancel()); f?.focus({preventScroll:true}); from=null; }
  view.addEventListener('click',e=>{ if(e.target===view||e.target===vx) closeView(); });
  addEventListener('keydown',e=>{ if(view.hidden) return; if(e.key==='Escape') closeView(); if(e.key==='Tab'){ e.preventDefault(); vx.focus(); } });
  /* hover lift, decided only by where the pointer is, so a card that moves under a still pointer can't flicker */
  const LIFTS='.story figure.pr, .story figure.sp, .story .stop-ph figure';
  let lifted=null, keep=[], px=-1, py=-1;
  const boxOf=el=>{ const r=el.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom]; };
  const inside=(x,y,[l,t,r,b],m)=>x>=l-m&&x<=r+m&&y>=t-m&&y<=b+m;
  const lift=f=>{ if(lifted===f) return; if(lifted) lifted.classList.remove('lift'); lifted=f;
    if(f){ const c=f.querySelector('figcaption'); keep=[boxOf(f)].concat(c?[boxOf(c)]:[]); f.classList.add('lift'); } };
  const still=()=>{ if(!lifted) return false; const now=[boxOf(lifted)], c=lifted.querySelector('figcaption'); if(c) now.push(boxOf(c));
    return now.concat(keep).some(bx=>inside(px,py,bx,8)); };
  const judge=target=>{ if(still()) return; const f=target&&target.closest?target.closest(LIFTS):null; lift(f&&f.closest('.ch-more:not(.open)')?null:f); };
  addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse') return; px=e.clientX; py=e.clientY; judge(e.target); },{passive:true});
  addEventListener('scroll',()=>{ if(px<0) return; requestAnimationFrame(()=>judge(document.elementFromPoint(px,py))); },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{ px=py=-1; lift(null); });
  document.querySelectorAll('.ch-strip').forEach(st=>st.addEventListener('focusin',e=>{ const f=e.target.closest('figure'); if(!f) return;
    const inn=st.firstElementChild, r=f.getBoundingClientRect(), sr=st.getBoundingClientRect(), m=24;
    const cur=new DOMMatrix(getComputedStyle(inn).transform).m41; let dx=0;
    if(r.left<sr.left+m) dx=sr.left+m-r.left; else if(r.right>sr.right-m) dx=sr.right-m-r.right;
    if(dx) inn.style.transform=`translateX(${(cur+dx).toFixed(1)}px)`; }));
  document.querySelectorAll(LIFTS).forEach(f=>{
    f.tabIndex=0; f.setAttribute('role','button'); f.setAttribute('aria-label','Open photo: '+(f.querySelector('figcaption')?.textContent||f.querySelector('img').alt));
    f.addEventListener('click',()=>openView(f)); f.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openView(f); } }); });
  /* the photos drift at their own speeds, so the section always moves while you scroll */
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width:760px)').matches) return;
  const prs=[...document.querySelectorAll('.pr[data-par]')]; let tick=false;
  function drift(){ tick=false; const H=innerHeight;
    prs.forEach(p=>{ const r=p.parentElement.getBoundingClientRect(); if(r.bottom<-H||r.top>2*H) return;
      const t=(r.top+r.height/2-H/2)/H; p.style.setProperty('--py',(t*H*(+p.dataset.par)).toFixed(1)+'px'); }); }
  /* the strip slides sideways as its chapter passes, right to left */
  const strips=[...document.querySelectorAll('.ch-strip')].map(el=>({el,inn:el.firstElementChild}));
  function slide(){ const H=innerHeight; strips.forEach(({el,inn})=>{ const r=el.getBoundingClientRect(); if(r.bottom<-H||r.top>2*H) return;
    const over=Math.max(0,inn.scrollWidth-el.clientWidth+32), p=Math.min(1,Math.max(0,(H-r.top)/(H+r.height)));
    inn.style.transform=`translateX(${(-over*p+40*(1-p)).toFixed(1)}px)`; }); }
  addEventListener('scroll',()=>{ if(!tick){ tick=true; requestAnimationFrame(()=>{ drift(); slide(); }); } },{passive:true}); drift(); slide();
})();
