/* A wall of glazed star tiles. The stars and crosses are exact shapes in the shader; only the names come from a texture. */
const CELL = 340, ACROSS = 12;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 size, lamp; uniform float dpr, off, P, n, x0, y0, count, H, night, time, pull; uniform sampler2D names, state; out vec4 o;
float h1(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float box(vec2 p,float a){ vec2 d=abs(p)-a; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float star(vec2 q){ float a=P*.5/1.41421356; vec2 r=vec2(q.x+q.y,q.y-q.x)*.70710678; return min(box(q,a),box(r,a)); }
const float gr=.011;
vec2 uvOf(vec2 q,float id){ vec2 c=vec2(mod(id,12.),floor(id/12.)); return (c+clamp(q/P+.5,.004,.996))/12.; }
float lip(float e,float b){ e=clamp(e/b,0.,1.); return b*sqrt(max(0.,1.-(1.-e)*(1.-e))); }
float height(vec2 q,float id,float on){
  float d=star(q), g=P*gr, b=P*.035, h;
  if(d<-g) h=lip(-d-g,b)*.62; else if(d>g) h=lip(d-g,b*.8)*.5; else h=0.;
  float ring=abs(d+P*.066); h-=smoothstep(P*.011,0.,ring)*P*.004;
  if(id>=0.) h+=texture(names,uvOf(q,id)).g*P*.02*on;
  return h; }
float ggx(float nh,float r){ float a=r*r; a*=a; float k=nh*nh*(a-1.)+1.; return a/(3.14159*k*k); }
vec3 env(vec3 r){ /* a courtyard: open sky above, soft window on one side */
  float up=r.y*-.5+.5; vec3 day=mix(vec3(.30,.34,.42),vec3(.92,.97,1.05),smoothstep(.2,.95,up)); vec3 ngt=mix(vec3(.018,.026,.05),vec3(.07,.11,.2),smoothstep(.2,1.,up));
  vec3 c=mix(day,ngt,night); vec2 w=r.xy-vec2(-.42,-.36); float win=smoothstep(.2,.1,abs(w.x))*smoothstep(.27,.15,abs(w.y));
  return c+win*mix(vec3(1.),vec3(.18,.24,.36),night); }
void main(){
  vec2 f=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr; vec2 p=vec2(f.x,f.y+off);
  vec2 g=(p-vec2(x0,y0))/P, c=floor(g+.5), q=(g-c)*P;
  float k=-1.; if(c.x>=0.&&c.x<n&&c.y>=0.) k=c.y*n+(n-1.-c.x);
  float id=-1.,on=0.,hov=0.; if(k>=0.&&k<count){ vec4 s=texelFetch(state,ivec2(int(k),0),0); id=floor(s.r*255.+.5); on=s.g; hov=s.b; }
  float d=star(q), gw=P*gr, px=1./dpr; bool st=d<0.;
  vec2 cr=floor(g)+.5; float seed=st?h1(c+7.3):h1(cr*3.1+91.7), seed2=st?h1(c*1.7+3.1):h1(cr+17.);
  float e=max(.75,px); float hh=height(q,id,on), hx=height(q+vec2(e,0),id,on), hy=height(q+vec2(0,e),id,on);
  float wob=noise(p*.035+seed*40.)*.6+noise(p*.09)*.25; float wx=noise((p+vec2(2,0))*.035+seed*40.)*.6+noise((p+vec2(2,0))*.09)*.25, wy=noise((p+vec2(0,2))*.035+seed*40.)*.6+noise((p+vec2(0,2))*.09)*.25;
  vec3 N=normalize(vec3(-(hx-hh)/e-(wx-wob)*.28+(seed-.5)*.07,-(hy-hh)/e-(wy-wob)*.28+(seed2-.5)*.07,1.));
  vec3 V=normalize(vec3((size.x*.5-f.x)/1500.,(size.y*.5-f.y)/1500.,1.));
  /* what each piece is made of */
  vec3 navy=mix(mix(vec3(.010,.032,.135),vec3(.016,.056,.20),seed),mix(vec3(.018,.056,.19),vec3(.030,.095,.27),seed),night)*(.82+.36*noise(p*.05+seed*9.));
  vec3 other=mix(mix(vec3(.80,.83,.86),vec3(.90,.91,.90),seed),mix(vec3(.012,.085,.10),vec3(.018,.12,.135),seed),night)*(.9+.2*noise(p*.06+seed2*20.));
  float t=noise(p*.55+seed*3.)*noise(p*.13); vec3 base=st?navy:other; base*=1.-.12*smoothstep(.35,.6,t);
  float grout=1.-smoothstep(gw-px*.6,gw+px*.6,abs(d)); vec3 gc=mix(vec3(.46,.47,.48),vec3(.05,.055,.07),night)*(.7+.5*noise(p*1.3)); base=mix(base,gc,grout);
  float ink=0.; if(id>=0.){ ink=smoothstep(.22,.46,texture(names,uvOf(q,id)).r); ink*=smoothstep(0.,.35,on-noise(p*.22+c)*.6*(1.-on)); }
  float ring=st?smoothstep(P*.0075+px*.5,P*.0075-px*.5,abs(d+P*.066)):0.; float gold=max(ink,ring*(id>=0.?(.35+.65*on):.35));
  float occ=mix(.45,1.,smoothstep(0.,P*.045,abs(d)-gw*.4)); if(id>=0.) occ*=1.-.35*(1.-ink)*texture(names,uvOf(q-vec2(-1.,-1.6)*P*.006,id)).g*on;
  /* light */
  vec3 Ld=vec3(lamp-f,P*.95); float r2=dot(Ld,Ld); vec3 Lp=normalize(Ld); float reach=1./(1.+dot(Ld.xy,Ld.xy)/(P*P*mix(7.,5.2,night)));
  vec3 lc=mix(vec3(1.0,.93,.82)*.75,vec3(1.,.76,.46)*2.5,night)*reach*pull;
  vec3 Ls=normalize(vec3(-.45,-.6,.75)); vec3 sun=mix(vec3(1.,.97,.92)*1.05,vec3(.35,.45,.7)*.16,night);
  vec3 amb=mix(vec3(.62,.67,.76),vec3(.13,.17,.27),night)*occ;
  float nl=max(dot(N,Lp),0.), ns=max(dot(N,Ls),0.); vec3 hp=normalize(Lp+V), hs=normalize(Ls+V);
  vec3 dif=base*(amb+lc*nl*1.15+sun*ns*occ);
  float rough=mix(.13,.5,grout), nv=max(dot(N,V),.05); float fr=.04+.96*pow(1.-nv,5.);
  vec3 R=reflect(-V,N); vec3 glz=env(R)*fr*1.7*occ+(lc*ggx(max(dot(N,hp),0.),rough+.05)*nl*.05+sun*ggx(max(dot(N,hs),0.),rough+.04)*ns*.035); 
  vec3 col=dif+glz*(1.-grout);
  float gn=noise(p*vec2(.9,.35)+seed*12.); vec3 au=mix(mix(vec3(1.,.60,.16),vec3(1.,.70,.26),gn),mix(vec3(1.,.66,.24),vec3(1.,.78,.40),gn),night);
  vec3 gcol=au*(env(normalize(R+vec3(gn-.5)*.15))*mix(.62,1.1,night)+mix(.40,.30,night)+lc*(.42*nl+ggx(max(dot(N,hp),0.),.34)*nl*.22)+sun*(.3*ns+ggx(max(dot(N,hs),0.),.38)*ns*.12))*mix(.75,1.,occ);
  col=mix(col,gcol,clamp(gold,0.,1.));
  /* the star under the pointer is lit from behind */
  float inside=smoothstep(0.,-P*.1,d); col+=hov*(vec3(.03,.07,.24)*(.3+.7*inside)*mix(1.,.8,night)*(1.-gold)+au*gold*.75)*(st?1.:0.);
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14); col=pow(clamp(col,0.,1.),vec3(1./2.2)); col+=(h1(gl_FragCoord.xy)-.5)/255.;
  float a=smoothstep(0.,P*.22,p.y)*smoothstep(H,H-P*.22,p.y); o=vec4(col*a,a); }`;
export function makeWall(cv, wall, names, dark){
  const gl = cv.getContext('webgl2', {alpha:true, premultipliedAlpha:true, antialias:false, powerPreference:'high-performance'}); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  let pr; try{ pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); }catch(e){ console.warn(e.message); return null; }
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < CELL * ACROSS) return null;
  gl.useProgram(pr); const U = {}; for (const k of ['size','lamp','dpr','off','P','n','x0','y0','count','H','night','time','pull','names','state']) U[k] = gl.getUniformLocation(pr, k);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const tex = (u, f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f === gl.NEAREST ? f : gl.LINEAR); };
  tex(0, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, atlas(names)); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(U.names, 0);
  tex(1, gl.NEAREST); gl.uniform1i(U.state, 1);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, N = names.length, px = new Uint8Array(N * 4), glow = new Float32Array(N);
  let L = null, night = dark ? 1 : 0, nightTo = night, hot = -1, t0 = 0, last = 0, busy = false, stop = false, vis = true, ptr = null, lamp = null, pull = 0, W = 0, Hh = 0, D = 1;
  const still = /[?&]still/.test(location.search);
  function size(){ D = Math.min(window.devicePixelRatio || 1, 2); W = wall.clientWidth; Hh = Math.min(innerHeight, L.H); const w = Math.round(W * D), h = Math.round(Hh * D); cv.style.height = Hh + 'px'; if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); }
  function draw(now){
    if (!L) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const r = wall.getBoundingClientRect(), cr = cv.getBoundingClientRect(), t = (now - t0) / 1000;
    let to = ptr && ptr.until > now ? {x:ptr.x - cr.left, y:ptr.y - cr.top} : {x:W * (.5 + .34 * Math.sin(now * .00023)), y:Hh * (.42 + .24 * Math.sin(now * .00037 + 1))};
    if (!lamp) lamp = {...to}; const k = calm ? 1 : 1 - Math.exp(-dt * (ptr && ptr.until > now ? 7 : 1.6)); lamp.x += (to.x - lamp.x) * k; lamp.y += (to.y - lamp.y) * k; pull += (1 - pull) * (1 - Math.exp(-dt * 2)); if (calm) pull = 1;
    night += (nightTo - night) * (calm ? 1 : 1 - Math.exp(-dt * 6));
    const off = cr.top - r.top; L.list.forEach((id, i) => { const col = L.n - 1 - i % L.n, row = Math.floor(i / L.n), dx = (col - (L.n - 1) / 2) * L.P, dy = row * L.P - off - Hh * .25, delay = Math.hypot(dx, dy) / 620; const on = calm || L.shown ? 1 : Math.max(0, Math.min(1, (t - .25 - Math.max(0, delay)) / .9)); glow[id] += ((id === hot ? 1 : 0) - glow[id]) * (calm ? 1 : 1 - Math.exp(-dt * 11)); px[i*4] = id; px[i*4+1] = on * 255; px[i*4+2] = glow[id] * 255; px[i*4+3] = 255; });
    if (!L.shown && t > 9) L.shown = true;
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.uniform2f(U.size, W, Hh); gl.uniform2f(U.lamp, lamp.x, lamp.y); for (const [a, b] of [['dpr',D],['off',off],['P',L.P],['n',L.n],['x0',L.x0],['y0',L.y0],['count',L.list.length],['H',L.H],['night',night],['time',now/1000],['pull',pull]]) gl.uniform1f(U[a], b);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now){ if (stop || !vis || still || document.hidden){ busy = false; return; } draw(now); requestAnimationFrame(loop); }
  const wake = () => { if (!busy && !stop && vis && !still && !document.hidden){ busy = true; last = performance.now(); requestAnimationFrame(loop); } };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; wake(); }).observe(wall); document.addEventListener('visibilitychange', wake); addEventListener('resize', () => { if (L) size(); });
  const move = e => { ptr = {x:e.clientX, y:e.clientY, until:performance.now() + (e.pointerType === 'mouse' ? 6000 : 2500)}; }; addEventListener('pointermove', move, {passive:true}); addEventListener('pointerdown', move, {passive:true});
  cv.addEventListener('webglcontextlost', () => { stop = true; document.body.classList.add('nogl'); });
  return { layout(o){ const keep = L && L.shown && !o.again; L = o; L.shown = keep; if (o.again) t0 = performance.now(); size(); wake(); }, hover(i){ hot = i; }, theme(d){ nightTo = d ? 1 : 0; wake(); }, pause(p){ stop = p; wake(); },
    draw(o = {}){ if (o.lamp){ lamp = {...o.lamp}; ptr = null; } pull = 1; night = nightTo; L.shown = !o.t; if (o.t) t0 = performance.now() - o.t * 1000; if (o.hot != null) glow[o.hot] = 1, hot = o.hot; const keep = lamp && {...lamp}; size(); draw(performance.now()); if (keep && o.lamp) lamp = keep; gl.finish(); } };
}
/* every name is set inside its star: one to three lines, as large as will fit */
function atlas(names){
  const c = document.createElement('canvas'); c.width = c.height = CELL * ACROSS; const x = c.getContext('2d', {willReadFrequently:false}); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.direction = 'rtl'; x.globalCompositeOperation = 'lighter'; const F = s => `700 ${s}px Amiri, serif`, bare = s => s.replace(/[\u064B-\u0652]/g, '');
  const glue = new Set(['عبد','أبو','أبي','أبا','أم','بن','بنت','رسول','ابن','الله','عبيد']), R = CELL / 2 * .80, A = CELL / 2 / Math.SQRT2 * .80;
  const wide = y => 2 * Math.max(Math.abs(y) < A ? A : 0, R - Math.abs(y));
  names.forEach((nm, i) => {
    const u = []; for (const w of nm.split(' ')){ const p = u.length && u[u.length - 1], lw = p && bare(p.split(' ').pop()); if (p && ((glue.has(lw) && lw !== 'الله') || w === 'ﷺ')) u[u.length - 1] = p + ' ' + w; else u.push(w); }
    x.font = F(100); let best = null; const m = u.length;
    const tryIt = L => { const k = L.length, wd = L.map(l => x.measureText(l).width / 100); let s = CELL * (k === 1 ? .22 : .19); for (; s > 20; s -= 1){ const lh = s * 1.16; if (L.every((l, j) => { const y = (j - (k - 1) / 2) * lh; return wd[j] * s <= Math.min(wide(y - s * .3), wide(y + s * .38)); }) && k * lh < CELL * .64) break; } const sc = s * (1 - (k - 1) * .04); if (!best || sc > best.sc) best = {s, L, sc}; };
    tryIt([u.join(' ')]); for (let a = 1; a < m; a++){ tryIt([u.slice(0, a).join(' '), u.slice(a).join(' ')]); for (let b = a + 1; b < m; b++) tryIt([u.slice(0, a).join(' '), u.slice(a, b).join(' '), u.slice(b).join(' ')]); }
    const cx = (i % ACROSS + .5) * CELL, cy = (Math.floor(i / ACROSS) + .5) * CELL, {s, L} = best, lh = s * 1.16; x.font = F(s);
    L.forEach((l, j) => { const y = cy + (j - (L.length - 1) / 2) * lh + s * .27; x.shadowColor = 'transparent'; x.fillStyle = x.strokeStyle = '#f00'; x.lineWidth = CELL * .004; x.fillText(l, cx, y); x.fillStyle = '#0f0'; x.shadowColor = '#0f0'; x.shadowBlur = CELL * .022; x.shadowOffsetX = 9000; x.fillText(l, cx - 9000, y); x.shadowOffsetX = 0; });
  });
  return c;
}
