(async () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv=document.getElementById('gl'), gl=cv.getContext('webgl',{antialias:false});
  const stick=document.querySelector('.stick'), card=document.querySelector('.card'), hint=document.getElementById('hint'), scene=document.querySelector('.scene');
  const opt={tex:0, col:1, prism:1, ca:2, light:1, wwmc:0};  /* Sal's picks: Prism, Lens, Silk, Lilac, and her gradient as the light */  /* Sal's picks, 13 Oct: Prism, Lens, Silk, Lilac */

  if(!gl){ card.style.opacity='1'; card.style.clipPath='none'; return; }   /* no WebGL: the portrait simply shows (the stylesheet hides it only until this script runs) */
  try{ await document.fonts.load('300 200px "Fraunces"'); await document.fonts.load('italic 300 200px "Fraunces"'); }catch(e){}

  // Height field. One line, two words, each in its own channel so the shader can part them:
  // R = "Sally" relief, G = "Kellaway" relief, B and A = their wide blurs (for the soft shadow).
  const FW=1920, FH=810;
  function boxBlur(a,r){ let A=a.slice(), B=new Float32Array(a.length);
    for(let pass=0;pass<3;pass++){
      for(let y=0;y<FH;y++){ let s=0; const o=y*FW; for(let i=-r;i<=r;i++) s+=A[o+Math.min(FW-1,Math.max(0,i))];
        for(let x=0;x<FW;x++){ B[o+x]=s/(2*r+1); s+=A[o+Math.min(FW-1,x+r+1)]-A[o+Math.max(0,x-r)]; } }
      for(let x=0;x<FW;x++){ let s=0; for(let i=-r;i<=r;i++) s+=B[Math.min(FH-1,Math.max(0,i))*FW+x];
        for(let y=0;y<FH;y++){ A[y*FW+x]=s/(2*r+1); s+=B[Math.min(FH-1,y+r+1)*FW+x]-B[Math.max(0,y-r)*FW+x]; } } }
    return A; }
  function wordMask(drawFn){ const c=document.createElement('canvas'); c.width=FW; c.height=FH; const x=c.getContext('2d');
    x.fillStyle='#000'; x.fillRect(0,0,FW,FH); x.fillStyle='#fff'; drawFn(x); const d=x.getImageData(0,0,FW,FH).data;
    const m=new Float32Array(FW*FH); for(let i=0;i<m.length;i++) m[i]=d[i*4]/255; return m; }
  const lay={offA:.15,offB:.15};
  function buildHeight(){
    // The field (FW x FH) is stretched to fill the screen. A field pixel is (FW/FH)/asp times taller than it is wide
    // on screen, so draw letters wider by that factor to keep their true proportions.
    const asp=innerWidth/innerHeight, kx=(FW/FH)/asp;
    const probe=document.createElement('canvas').getContext('2d');
    let fs=FH*0.42; probe.font=`300 ${fs}px Fraunces`; const w1=probe.measureText('Sally').width; probe.font=`italic 300 ${fs}px Fraunces`; const w2=probe.measureText('Kellaway').width;
    const cardHalf=(card.offsetWidth||Math.min(innerWidth*.19,270))/2/innerWidth, margin=innerWidth<=600?.03:.055;   /* the card's real width: on phones the card is 40vw, not the desktop 19vw, which let it land on the letters */
    const gap=fs*0.28; const sc=Math.min(1,(FW*0.52)/((w1+gap+w2)*kx), (.5-cardHalf-margin-.12)*FW/(Math.max(w1,w2)*kx));   /* and each word must still fit on screen once parted (on phones Kellaway ran off the edge) */ /* narrow enough that both words stay whole once parted */ fs*=sc;
    const W1=w1*sc*kx, W2=w2*sc*kx, G=gap*sc*kx, left=FW/2-(W1+G+W2)/2, base=FH*0.5+fs*0.28;
    const draw=(word,italic,xLeft)=>wordMask(x=>{ x.save(); x.translate(xLeft,0); x.scale(kx,1);
      x.font=`${italic?'italic ':''}300 ${fs}px Fraunces`; x.textBaseline='alphabetic'; x.fillText(word,0,base); x.restore(); });
    const s1=draw('Sally',false,left), s2=draw('Kellaway',true,left+W1+G);
    // where each word must end: both equally far from the portrait, which sits dead centre
    lay.offA=((left+W1)/FW)-(.5-cardHalf-margin); lay.offB=(.5+cardHalf+margin)-((left+W1+G)/FW);
    const rel=(m,w)=>{ const b1=boxBlur(m,2), b2=boxBlur(m,11), b3=boxBlur(m,36); const o=new Float32Array(m.length);
      for(let i=0;i<m.length;i++) o[i]=Math.min(1,(w[0]*b1[i]+w[1]*b2[i]+w[2]*b3[i])*w[3]); return [o,b3]; };
    const [hA,bA]=rel(s1,[.42,.38,.32,1]), [hB,bB]=rel(s2,[.24,.50,.36,.9]);  /* Kellaway: softer profile, a touch lower, so it matches Sally's weight */
    const out=new Uint8Array(FW*FH*4); const q=v=>Math.min(255,Math.max(0,Math.round(v*255+(Math.random()-.5))));
    for(let i=0;i<FW*FH;i++){ out[i*4]=q(hA[i]); out[i*4+1]=q(hB[i]); out[i*4+2]=q(bA[i]); out[i*4+3]=q(bB[i]); }
    return out;
  }

  const VS='attribute vec2 a; varying vec2 v; void main(){ v=a*.5+.5; gl_Position=vec4(a,0.,1.); }';
  const FS=`precision highp float; varying vec2 v; uniform sampler2D H; uniform vec2 R, L, TX;
  uniform float RISE, PART, T, TEXM, COLM, PRISM, CAM, VEL, OFFA, OFFB, LIGHTM, NIGHT, SHIFT, RISE2, OFF2; uniform sampler2D M, H2; uniform vec3 TINT; uniform float TINTA; uniform vec3 RP[6];
  float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),u.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x), u.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.1; a*=.5; } return s; }
  vec3 sig(float t){ t=fract(t)*4.; vec3 a=vec3(.486,.227,.929), b=vec3(.925,.282,.6), c=vec3(.976,.451,.086), d=vec3(.984,.749,.141);
    vec3 k=t<1.?mix(a,b,t):(t<2.?mix(b,c,t-1.):(t<3.?mix(c,d,t-2.):mix(d,a,t-3.))); return mix(vec3(1.),k,.8); }
  vec3 spectrum(float t){ t=fract(t); vec3 c=.5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); return mix(vec3(1.),c,.85); }
  // textures: x = height, y = tone (albedo variation)
  vec2 surf(vec2 uv){
    vec2 px=uv*R;
    if(TEXM<.5){ // Silk: big soft folds of satin, slowly breathing
      float f=fbm(px/700.+T*.01); float w=sin((px.x*.55+px.y*.85)/110.+f*7.+T*.08);
      float s1=w*.5+.5; return vec2(.016*pow(s1,1.4)+.0004*n2(px/4.), .96+.06*s1); }
    if(TEXM<1.5){ // Pleats: crisp knife pleats with a gentle sway, like pleated fabric
      float t=fract((px.x+38.*sin(px.y/320.))/46.); float tri=abs(2.*t-1.);
      return vec2(.0042*tri+.0004*n2(px/4.), .98+.02*tri); }
    if(TEXM<2.5){ // Monogram: an embossed SK pattern, like a fashion house's print in white on white
      vec2 q=px/vec2(150.,110.); q.x+=mod(floor(q.y),2.)*.5;
      float m=texture2D(M,fract(vec2(q.x,-q.y))).r; return vec2(.0045*m+.0005*fbm(px/30.), .985+.02*m); }
    if(TEXM<3.5){ // Liquid: the surface ripples where your cursor has been
      float r=0.;
      for(int i=0;i<6;i++){ vec3 c=RP[i]; float age=T-c.z; if(age<0.||age>4.) continue;
        float d=length((uv-c.xy)*R); r+=sin(d*.07-age*7.)*exp(-age*1.1)*exp(-d*.0035)*smoothstep(0.,40.,age*260.-d+40.); }
      return vec2(.0045*r+.003*fbm(px/260.), 1.); }
    if(TEXM<4.5){ // Fluted
      float f=fract(px.x/36.); float rib=sqrt(max(0.,1.-pow(2.*f-1.,2.)));
      return vec2(.0028*rib+.0012*fbm(px/40.), .99+.012*rib); }
    float m=fbm(px/520.+2.*vec2(fbm(px/380.),fbm(px/380.+5.)));  // Venetian
    return vec2(.0025*fbm(px/240.)+.0004*n2(px/5.), .94+.08*m);
  }
  // the name: each word sampled at its own offset, so it parts from the middle
  vec4 word(vec2 uv){ uv.y-=SHIFT;  /* the name scrolls away with the hero */ vec4 ta=texture2D(H,vec2(uv.x+PART*OFFA,1.-uv.y)), tb=texture2D(H,vec2(uv.x-PART*OFFB,1.-uv.y)); return vec4(ta.r,tb.g,ta.b,tb.a); }
  float letters2(vec2 uv){ float v=OFF2+(1.-uv.y); if(v<0.||v>1.||RISE2<=0.) return 0.; return texture2D(H2,vec2(uv.x,v)).r*RISE2*.15; }
  float letters(vec2 uv){ vec4 w=word(uv); return max(w.x,w.y)*RISE*.17 + letters2(uv); }
  float hgt(vec2 uv){ return letters(uv) + surf(uv).x; }
  vec3 shade(vec2 uv){
    vec2 e=2./TX;
    float h=hgt(uv); float hx=hgt(uv+vec2(e.x,0.))-hgt(uv-vec2(e.x,0.)); float hy=hgt(uv+vec2(0.,e.y))-hgt(uv-vec2(0.,e.y));
    vec3 n=normalize(vec3(-hx*TX.x*.15,-hy*TX.y*.15,1.));
    vec2 asp=vec2(R.x/R.y,1.);
    vec3 P=vec3(uv*asp,h); vec3 Lp=vec3(L*asp,1.05+.55*NIGHT);   /* at night the light sits higher: broader, softer */ vec3 ld=normalize(Lp-P);
    float dif=max(dot(n,ld),0.); float rim=pow(1.-max(n.z,0.),1.5);
    vec3 fillD=normalize(vec3(-ld.xy,.8)); float fil=max(dot(n,fillD),0.);
    vec4 w=word(uv); float wide=max(w.z,w.w);
    float ao=1.-.28*clamp(wide*RISE-h*3.,0.,1.);
    float tone=surf(uv).y;
    vec3 base=(COLM<.5?vec3(.93,.925,.915):(COLM<1.5?vec3(.925,.905,.965):vec3(.93,.925,.92)))*tone;
    base=mix(base, vec3(.205,.095,.225)*(.9+.2*tone), NIGHT);       // dusk: the same silk, deep plum
    base=mix(base, base*TINT, TINTA);                                    // Things that shipped: the silk takes each employer's colour
    // soft cast shadow: march a few steps toward the light; letters that stand higher than the ray shade the surface
    vec2 sd=normalize((Lp.xy-P.xy)/asp+1e-5)*.0024; float hl=letters(uv), occ=0.;
    for(int i=1;i<=10;i++){ float fi=float(i); occ+=max(0., letters(uv+sd*fi)-hl-fi*.0024*.8)*(1.-fi*.08); }
    float shadow=1.-clamp(occ*1.6,0.,.28);
    vec3 col=base*(.70+.10*fil+.20*dif)*shadow;
    // prism: each colour channel sees the light from a slightly different place
    vec2 perp=normalize(vec2(-(Lp.y-P.y),(Lp.x-P.x))+1e-4); float disp=.035+.06*PRISM; vec3 sh3=vec3(0.);
    for(int c=0;c<3;c++){ float o=(float(c)-1.)*disp; vec3 lc=normalize(vec3(Lp.xy+perp*o,Lp.z)-P); float s=pow(max(dot(n,lc),0.),7.+26.*NIGHT);
      if(c==0) sh3.r=s; else if(c==1) sh3.g=s; else sh3.b=s; }
    float s0=pow(dif,9.+34.*NIGHT); float edge=smoothstep(.05,.45,s0)*(1.-smoothstep(.55,.95,s0));
    float rt=dot(n.xy,normalize(ld.xy+1e-4))*1.6+uv.x*.35+T*.02;
    vec3 rainbow= LIGHTM>.5 ? sig(rt*.8+L.x*.5) : spectrum(rt);
    vec3 keyC = LIGHTM>.5 ? sig(.08+L.x*mix(.62,.34,NIGHT)) : vec3(1.);       // the light takes your colour from where the cursor is
    vec3 shine=mix(vec3(s0),sh3,.75)*mix(vec3(1.),keyC*1.25,.7)*(.10+.08*PRISM)+rainbow*edge*(.085+.11*PRISM)*(LIGHTM>.5?1.6:1.);
    col+=(shine*(.35+.65*RISE)+rainbow*rim*.05*RISE*(.5+PRISM))*(1.-.82*NIGHT);
    col+=keyC*pow(dif,3.)*.05*NIGHT;      /* at night the light is a soft pool of your colour, not a shine */                                  // a soft pool of your colour where the light falls
    if(COLM>1.5){ float ft=n.x*2.2+n.y*1.6+uv.y*.6+uv.x*.3+tone*1.5; vec3 film= LIGHTM>.5 ? sig(ft*.6) : spectrum(ft); col=mix(col,col*film,.11); }
    if(LIGHTM>.5) col=mix(col, col*mix(vec3(1.),keyC,.5), pow(dif,3.)*.35);   // a soft wash of your colour where the light falls
    col*=mix(1.,ao,.6);
    return col;
  }
  void main(){
    vec2 uv=v; vec3 col;
    if(CAM<.5) col=shade(uv);
    else { // chromatic aberration: red and blue land slightly apart, more toward the edges and when you scroll fast
      vec2 d=uv-.5; float amt=(CAM<1.5?.006:.019)*(mix(1.,.58,PART)+2.5*VEL);
      col=vec3(shade(uv+d*amt).r, shade(uv).g, shade(uv-d*amt).b); }
    col*=1.-.16*pow(length((uv-.5)*vec2(1.2,1.)),2.);
    col+=(h1(uv*R+fract(T))-.5)*.012;
    gl_FragColor=vec4(col,1.);
  }`;
  const sh=(t,s)=>{const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o;};
  const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const al=gl.getAttribLocation(pr,'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
  const U={}; ['H','M','R','L','TX','RISE','PART','T','TEXM','COLM','PRISM','CAM','VEL','OFFA','OFFB','RP','LIGHTM','NIGHT','SHIFT','RISE2','OFF2','H2','TINT','TINTA'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
  const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  // monogram tile: SK in Fraunces italic, blurred into a soft emboss (128x128 so it can repeat)
  const mtex=gl.createTexture();
  function buildMono(){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
    x.fillStyle='#000'; x.fillRect(0,0,128,128); x.fillStyle='#fff'; x.textAlign='center'; x.textBaseline='middle';
    x.font='italic 300 58px Fraunces'; x.fillText('SK',64,66); x.filter='blur(2px)'; x.drawImage(c,0,0); x.filter='none';
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,mtex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT); gl.activeTexture(gl.TEXTURE0); }
  buildMono();
  // Second relief: "Project" and "Retainer" behind the two offer panels, sized to the screen so
  // letters keep their proportions. It covers one screen-height band of the page, starting half a
  // screen above the panels, and is sampled with an offset so it scrolls with the section.
  const tex2=gl.createTexture(); let band={A:0, ok:false};
  function blurWH(a,r,w,h){ let A=a.slice(), B=new Float32Array(a.length);
    for(let pass=0;pass<3;pass++){
      for(let y=0;y<h;y++){ let s=0; const o=y*w; for(let i=-r;i<=r;i++) s+=A[o+Math.min(w-1,Math.max(0,i))];
        for(let x=0;x<w;x++){ B[o+x]=s/(2*r+1); s+=A[o+Math.min(w-1,x+r+1)]-A[o+Math.max(0,x-r)]; } }
      for(let x=0;x<w;x++){ let s=0; for(let i=-r;i<=r;i++) s+=B[Math.min(h-1,Math.max(0,i))*w+x];
        for(let y=0;y<h;y++){ A[y*w+x]=s/(2*r+1); s+=B[Math.min(h-1,y+r+1)*w+x]-B[Math.max(0,y-r)*w+x]; } } }
    return A; }
  function buildOffers(){
    const cards=[...document.querySelectorAll('.offer')]; const grid=document.querySelector('.offers'); if(cards.length<2||!grid) return;
    const sc=1/1.5, w=Math.round(innerWidth*sc), h=Math.round(innerHeight*sc);
    const g=grid.getBoundingClientRect(); const gridDocTop=g.top+scrollY; band.A=gridDocTop-innerHeight*.5;
    const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
    x.fillStyle='#000'; x.fillRect(0,0,w,h); x.fillStyle='#fff'; x.textBaseline='alphabetic';
    const words=[['Project',false],['Retainer',true]];
    cards.slice(0,2).forEach((card,i)=>{ const r=card.getBoundingClientRect();
      let fs=Math.min(r.width*.27, innerHeight*.15)*sc; x.font=`${words[i][1]?'italic ':''}300 ${fs}px Fraunces`;
      const tw=x.measureText(words[i][0]).width; if(tw>r.width*sc*1.02){ fs*=r.width*sc*1.02/tw; x.font=`${words[i][1]?'italic ':''}300 ${fs}px Fraunces`; }
      const left=(r.left)*sc, base=(innerHeight*.5)*sc+fs*.10;          // baseline below the panel's top edge: the letters tuck behind the glass
      x.fillText(words[i][0], left-fs*.04, base); });
    const d=x.getImageData(0,0,w,h).data; const m=new Float32Array(w*h); for(let i=0;i<m.length;i++) m[i]=d[i*4]/255;
    const b1=blurWH(m,2,w,h), b2=blurWH(m,7,w,h), b3=blurWH(m,20,w,h); const out=new Uint8Array(w*h*4);
    for(let i=0;i<m.length;i++){ const v=Math.min(1,.3*b1[i]+.45*b2[i]+.35*b3[i]); out[i*4]=Math.min(255,Math.max(0,Math.round(v*255+(Math.random()-.5)))); out[i*4+3]=255; }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,tex2); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,out);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0); band.ok=true; }
  function upload(){ gl.bindTexture(gl.TEXTURE_2D,tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,FW,FH,0,gl.RGBA,gl.UNSIGNED_BYTE,buildHeight()); }
  function size(){ const d=Math.min(devicePixelRatio,2); cv.width=Math.round(innerWidth*d); cv.height=Math.round(innerHeight*d); gl.viewport(0,0,cv.width,cv.height); }
  size(); upload(); buildOffers(); let rt; addEventListener('resize',()=>{ size(); clearTimeout(rt); rt=setTimeout(()=>{ upload(); buildOffers(); },200); });

  const t0=performance.now();
  const aboutEl=document.querySelector('.about'), wwmEl=document.querySelector('.wwm'), shipEl=document.querySelector('.ship'), deepEl=document.querySelector('.deep'); let night=0, rise2=0;
  const TINTS={apple:[.86,.86,1.02], microsoft:[1.02,.86,.92], community:[1.03,.92,.82]};
  const landEl=document.querySelector('.ch.land'), LANDT=[1.10,.76,.66];   /* Story's last chapter: a Rio-dusk coral on the pearl */
  const WWMT=[[1.12,.66,.30],[1.05,.97,.84],[1.04,.88,.90],[.88,1.02,.94],null];   /* orange (Sal's palette), champagne, rose, mint, none */ const tint=[1,1,1]; let tintA=0;
  let mouse=null, Lc={x:.3,y:.75}, rise=reduce?1:0, part=reduce?1:0, vel=0, lastY=scrollY;
  const rp=new Float32Array(18).fill(-99); let rpi=0, lastDrop=0;
  addEventListener('pointermove',e=>{ mouse={x:e.clientX/innerWidth, y:1-e.clientY/innerHeight};
    const now=(performance.now()-t0)/1000; if(!reduce && now-lastDrop>.35){ lastDrop=now; rp[rpi*3]=mouse.x; rp[rpi*3+1]=mouse.y; rp[rpi*3+2]=now; rpi=(rpi+1)%6; } },{passive:true});
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)); const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  let lastNow=performance.now();
  function frame(now){
    const dtT=Math.min(.25,(now-lastNow)/1000); lastNow=now;
    const t=(now-t0)/1000, r=scene.getBoundingClientRect(), p=clamp(-r.top/(r.height-innerHeight));
    const ab=aboutEl.getBoundingClientRect();
    const wb=wwmEl.getBoundingClientRect(), sb=shipEl.getBoundingClientRect();
    if ((document.querySelector('.hello')||document.querySelector('.story')||deepEl||shipEl).getBoundingClientRect().bottom < 0) { requestAnimationFrame(frame); return; }   // past the last section: don't spend the GPU
    const inWwm = wb.top<innerHeight*.55 && wb.bottom>innerHeight*.45 && !(window.__era);
    const lb=landEl&&landEl.getBoundingClientRect(), inLand=lb&&lb.top<innerHeight*.6&&lb.bottom>innerHeight*.25;
    const tg = inWwm ? WWMT[opt.wwmc] : inLand ? LANDT : (sb.top<innerHeight*.6 ? (TINTS[window.__era||'']||null) : null); const ta=tg?1:0; const kt=1-Math.exp(-(dtT)*2.2); /* time-based easing: ~1 s to settle at any frame rate */ tintA+=(ta-tintA)*kt; if(tg) for(let k=0;k<3;k++) tint[k]+=(tg[k]-tint[k])*kt;
    const lastLine=aboutEl.querySelector('.about-beyond').getBoundingClientRect().bottom;
    const dawn=clamp((innerHeight*.12-lastLine)/(innerHeight*.45));   /* day returns only once About's last line has scrolled off the top */   /* wait until About's text has left before day returns */
    const nightT=clamp((innerHeight*1.05-ab.top)/(innerHeight*.85))*(1-dawn);
    night+=(nightT-night)*.08;
    window.__night=night;   /* read by 03-edu-contact: Work with me's text waits for day to return, so it is never revealed plum on dusk-brick */
    rise2+=((reduce?1:ease(clamp((dawn-.25)/.75)))-rise2)*.05;   /* the offer words rise as day returns */
    // on load the name surfaces from nothing to a faint relief over ~3s; scrolling then raises it fully
    const intro = .3*ease(clamp((t-.4)/3));
    const riseT = reduce ? 1 : intro + (1-intro)*ease(clamp(p*2.6));
    const partT = reduce ? 1 : ease(clamp((p-.18)/.5));         // then parts from the middle
    /* frame-rate independent easing: .06 per frame at 60fps, whatever the real rate; snaps to the exact target so the gap closes to a true 0 at the top */
    const fk=1-Math.pow(1-.06,Math.min(.1,dtT)*60);
    rise+=(riseT-rise)*fk; part+=(partT-part)*fk;
    if(Math.abs(riseT-rise)<.001) rise=riseT; if(Math.abs(partT-part)<.001) part=partT;
    const dv=Math.abs(scrollY-lastY); lastY=scrollY; vel+=(Math.min(1,dv/40)-vel)*.08;
    const goal = reduce ? {x:.5,y:.62} : (mouse || {x:.5+.32*Math.cos(t*.22), y:.62+.22*Math.sin(t*.22)});
    Lc.x+=(goal.x-Lc.x)*.05; Lc.y+=(goal.y-Lc.y)*.05;
    gl.uniform2f(U.R,cv.width,cv.height); gl.uniform2f(U.TX,FW,FH); gl.uniform2f(U.L,Lc.x,Lc.y);
    gl.uniform1f(U.LIGHTM,opt.light); gl.uniform1f(U.NIGHT,night); gl.uniform1f(U.RISE2,band.ok?rise2:0); gl.uniform1f(U.OFF2,(scrollY-band.A)/innerHeight); gl.uniform1i(U.H2,2); gl.uniform3f(U.TINT,tint[0],tint[1],tint[2]); gl.uniform1f(U.TINTA,tintA); gl.uniform1f(U.SHIFT,Math.max(0,innerHeight-r.bottom)/innerHeight); gl.uniform1f(U.RISE,rise*(1.-night)); gl.uniform1f(U.PART,part); gl.uniform1f(U.OFFA,lay.offA); gl.uniform1f(U.OFFB,lay.offB); gl.uniform1i(U.M,1); gl.uniform3fv(U.RP,rp); gl.uniform1f(U.T,reduce?0:t); gl.uniform1i(U.H,0);
    gl.uniform1f(U.TEXM,opt.tex); gl.uniform1f(U.COLM,opt.col); gl.uniform1f(U.PRISM,opt.prism); gl.uniform1f(U.CAM,opt.ca); gl.uniform1f(U.VEL,reduce?0:vel);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    // the portrait opens like a curtain from the middle, in step with the name parting
    const k=ease(clamp((part-.25)/.75));  /* the name parts first; the portrait opens into the space it leaves */
    card.style.opacity=clamp(k*8).toFixed(3);   /* full colour as soon as the slit opens: a faded sliver reads as a grey bar */
    card.style.clipPath=`inset(0 ${(50-50*k).toFixed(2)}% 0 ${(50-50*k).toFixed(2)}%)`;
    card.style.transform=`translate(-50%,-50%) scale(${(.92+.08*k).toFixed(3)}) rotateY(${((Lc.x-.5)*-8).toFixed(2)}deg) rotateX(${((Lc.y-.5)*6).toFixed(2)}deg)`;
    const ca = opt.ca===0 ? 0 : (opt.ca===1 ? 2 : 5)*((1-.42*part)+2*vel);
    card.style.filter = ca ? `drop-shadow(${ca.toFixed(1)}px 0 0 rgba(255,40,80,.35)) drop-shadow(${(-ca).toFixed(1)}px 0 0 rgba(40,120,255,.35))` : 'none';
    hint.style.opacity=(1-clamp(p*4)).toFixed(3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
