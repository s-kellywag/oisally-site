(() => {
  const reveal=el=>{ if(el.closest('.wwm') && (window.__night||0)>.2){ setTimeout(()=>reveal(el),120); return; } el.classList.add('in'); };   /* Work with me waits for the dusk to lift (window.__night, set by the hero script) so its plum text is never revealed on dark brick */
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ reveal(e.target); io.unobserve(e.target); } }),{rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.about .ln, .about .rv, .wwm .ln, .wwm .rv, .ship .ln, .ship .rv, .deep .ln, .deep .rv, .story .ln, .story .rv, .story .pr, .edu .ln, .edu .rv, .hello .ln, .hello .rv').forEach(el=>io.observe(el));
  // Things that shipped: cards come into colour in the reading zone and fade back after; the index and the silk follow
  const focusIO=new IntersectionObserver(es=>{ es.forEach(e=>e.target.classList.toggle('in',e.isIntersecting));
    let era=''; document.querySelectorAll('.emp').forEach(emp=>{ const first=emp.querySelector('.sc.in'); if(first&&!era) era=emp.dataset.k;
      emp.querySelectorAll('.emp-idx a').forEach(a=>a.classList.toggle('on', !!first && a.getAttribute('href')==='#'+first.id)); });
    window.__era=era; },{rootMargin:'-18% 0px -28% 0px'});
  document.querySelectorAll('.sc').forEach(c=>focusIO.observe(c));
  document.querySelectorAll('.emp-idx a').forEach(a=>a.addEventListener('click',e=>{ e.preventDefault(); document.querySelector(a.getAttribute('href'))?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth', block:'center'}); }));

  /* the full list, folded: one button opens it; the detail sheet's "full list" link opens it instantly */
  const allBtn=document.querySelector('.fan-card.more'), all=document.getElementById('emp-all');
  function setAll(open,instant){ if(!all) return; all.classList.toggle('instant',!!instant); all.classList.remove('done');
    all.classList.toggle('open',open); allBtn.setAttribute('aria-expanded',String(open));
    
    if(open) all.removeAttribute('inert'); else all.setAttribute('inert','');
    if(open&&instant) all.classList.add('done'); }
  all?.addEventListener('transitionend',e=>{ if(e.target===all&&all.classList.contains('open')) all.classList.add('done'); });
  const sm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  allBtn?.addEventListener('click',()=>{ setAll(true,false); setTimeout(()=>all.scrollIntoView({block:'start', behavior:sm()}),60); });
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) setAll(true,true);   /* no wall without motion, so the list simply shows */
  document.querySelector('.all-fold')?.addEventListener('click',()=>{ setAll(false,true); document.getElementById('shipped').scrollIntoView({block:'start', behavior:'instant'}); });
  window.__openAll=()=>setAll(true,true);
  // the offer cards lean very slightly toward the cursor: frosted glass with depth
  const offers=[...document.querySelectorAll('.offer')];
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('pointermove',e=>{
    offers.forEach(o=>{ if(!o.classList.contains('in')) return; const r=o.getBoundingClientRect(); const dx=(e.clientX-(r.left+r.width/2))/innerWidth, dy=(e.clientY-(r.top+r.height/2))/innerHeight;
      o.style.transform=`rotateY(${(dx*6).toFixed(2)}deg) rotateX(${(-dy*5).toFixed(2)}deg)`; }); },{passive:true});

})();
