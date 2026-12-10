/* Going deeper: depth and the lens. Pointer devices only; with reduced motion the frames stay flat
   and the plain screenshot shows. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const doors=[...document.querySelectorAll('.door')]; if(!doors.length) return;
  const VS='attribute vec2 a; varying vec2 v; void main(){ v=a*.5+.5; gl_Position=vec4(a,0.,1.); }';
  /* R: frame size in px. M: the lens centre in px, from the top left. S: how far the page has
     scrolled inside the frame. F: the share of the page's height the frame shows. H: lens strength. */
  const FS=`precision highp float; varying vec2 v; uniform sampler2D I; uniform vec2 R, M; uniform float S, F, H;
  vec3 img(vec2 p){ vec2 uv=clamp(p/R,0.,1.); uv.y=S*(1.-F)+uv.y*F; return texture2D(I,uv).rgb; }
  void main(){
    vec2 p=vec2(v.x,1.-v.y)*R, d=p-M; float r=min(R.x,R.y)*.30, q=dot(d,d)/(r*r);
    float fall=exp(-q*1.1)*H;
    vec2 bend=-d*fall*.16;                                   /* light bends toward the mass: the middle magnifies, gently */
    vec3 c=img(p+bend);                                      /* one image, no colour split (Sal: the doubling read as strange) */
    float ring=exp(-pow((sqrt(q)-1.15)*2.4,2.))*H;           /* just outside it, the page softens and dims slightly */
    if(ring>.02){ vec3 b=vec3(0.); for(int i=0;i<8;i++){ float an=float(i)*.785398; b+=img(p+bend+vec2(cos(an),sin(an))*1.6*ring); } c=mix(c,b/8.,ring*.45); }
    c*=1.-.05*ring; c+=.015*fall;
    gl_FragColor=vec4(c,1.);
  }`;
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const state=doors.map(door=>{
    const f=door.querySelector('.door-f'), im=f.querySelector('img');
    const o={door,f,g:f.parentElement,im,hot:0,hv:0,t:0,mx:.5,my:.5,lx:.5,ly:.5,rx:0,ry:0,lift:0,gl:null,vis:false,dirty:true};
    door.addEventListener('pointerenter',()=>{ o.hot=1; });
    door.addEventListener('pointerleave',()=>{ o.hot=0; });
    door.addEventListener('focus',()=>{ o.hot=1; }); door.addEventListener('blur',()=>{ o.hot=0; });
    door.addEventListener('pointermove',e=>{ const r=f.getBoundingClientRect(); o.mx=(e.clientX-r.left)/r.width; o.my=(e.clientY-r.top)/r.height; },{passive:true});
    return o; });
  /* the lens: one small WebGL canvas per frame, fed the same screenshot */
  if(fine) state.forEach(o=>{
    const cv=document.createElement('canvas'); cv.setAttribute('aria-hidden','true');
    const gl=cv.getContext('webgl',{antialias:false,premultipliedAlpha:false}); if(!gl) return;
    const sh=(t,src)=>{ const x=gl.createShader(t); gl.shaderSource(x,src); gl.compileShader(x); if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const al=gl.getAttribLocation(pr,'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
    const U={}; ['I','R','M','S','F','H'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
    const go=()=>{ const tx=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tx);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,o.im);
      o.gl={gl,U,cv,ar:o.im.naturalHeight/o.im.naturalWidth}; o.f.prepend(cv); o.dirty=true; requestAnimationFrame(()=>o.f.classList.add('gl')); };
    o.im.loading='eager'; (o.im.decode?o.im.decode():Promise.resolve()).then(go,()=>{});
  });
  const io=new IntersectionObserver(es=>es.forEach(e=>{ const o=state.find(s=>s.f===e.target); if(o){ o.vis=e.isIntersecting; o.dirty=true; } }),{rootMargin:'120px'});
  state.forEach(o=>io.observe(o.f));
  let prev=performance.now();
  function frame(now){
    const dt=Math.min(.1,(now-prev)/1000); prev=now; const H=innerHeight;
    for(const o of state){ if(!o.vis) continue;
      const k=1-Math.exp(-dt*5), kl=1-Math.exp(-dt*7);
      /* the page inside scrolls down over 9 s while you point, and back up when you leave */
      const t0=o.t; o.t=Math.min(1,Math.max(0,o.t+(o.hot?dt/9:-dt/2.6))); if(o.t!==t0) o.dirty=true;
      const h0=o.hv; o.hv+=(o.hot-o.hv)*k; if(Math.abs(o.hv-h0)>1e-4) o.dirty=true;
      const lx0=o.lx, ly0=o.ly; o.lx+=(o.mx-o.lx)*kl; o.ly+=(o.my-o.ly)*kl; if(Math.abs(o.lx-lx0)+Math.abs(o.ly-ly0)>1e-4) o.dirty=true;
      /* depth: lean toward the cursor, lift when pointed at, and drift against the text on scroll */
      const r=o.f.getBoundingClientRect();
      const par=Math.max(-16,Math.min(16,((r.top+r.height/2)-H/2)*-.05));
      const tx=o.hot?(o.lx-.5):0, ty=o.hot?(o.ly-.5):0;
      o.ry+=(tx*9-o.ry)*k; o.rx+=(-ty*7-o.rx)*k; o.lift+=(o.hot*36-o.lift)*k;
      o.g.style.transform=`translate3d(0,${par.toFixed(1)}px,${o.lift.toFixed(1)}px) rotateX(${o.rx.toFixed(2)}deg) rotateY(${o.ry.toFixed(2)}deg)`;
      const L=o.lift/36;
      o.g.style.boxShadow=`${(-o.ry*2.2).toFixed(1)}px ${(30+L*34+o.rx*2).toFixed(1)}px ${(60+L*50).toFixed(0)}px rgba(75,32,71,${(.12+L*.12).toFixed(3)}), ${(-o.ry*.6).toFixed(1)}px ${(8+L*8).toFixed(1)}px ${(16+L*12).toFixed(0)}px rgba(75,32,71,${(.06+L*.06).toFixed(3)}), 0 0 0 1px rgba(122,46,115,.12), inset 0 1px 0 rgba(255,255,255,.8)`;
      if(o.gl && o.dirty){ const {gl,U,cv,ar}=o.gl, d=Math.min(devicePixelRatio,2), w=Math.round(r.width*d), h=Math.round(r.height*d);
        if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; gl.viewport(0,0,w,h); }
        gl.uniform1i(U.I,0); gl.uniform2f(U.R,r.width,r.height); gl.uniform2f(U.M,o.lx*r.width,o.ly*r.height);
        gl.uniform1f(U.S,ease(o.t)); gl.uniform1f(U.F,Math.min(1,(r.height/r.width)/ar)); gl.uniform1f(U.H,o.hv);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4); o.dirty=false; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
