/* Moteur 3D maison (WebGL2, aucune dépendance) : île, mer, créature. */
const Ile = (() => {
  /* ---------- matrices (rangées par colonnes) ---------- */
  const I = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    return o;
  };
  const T = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  const S = (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1];
  const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; };
  const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; };
  const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; };
  const chain = (...m) => m.reduce((a, b) => mul(a, b));
  const app = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
  const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
  const look = (e, c, u) => { const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x); return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -dot(x,e),-dot(y,e),-dot(z,e),1]; };
  const persp = (f, a, n, r, sh) => { const t = 1/Math.tan(f/2); return [t/a,0,0,0, 0,t,0,0, 0,-sh,(r+n)/(n-r),-1, 0,0,2*r*n/(n-r),0]; };
  const ortho = (s, n, f) => [1/s,0,0,0, 0,1/s,0,0, 0,0,-2/(f-n),0, 0,0,-(f+n)/(f-n),1];
  const hex = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16)/255);
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- constructeur de formes ---------- */
  class Geo {
    constructor() { this.d = []; this.M = I(); }
    at(m, f) { const k = this.M; this.M = mul(k, m); f(this); this.M = k; }
    put(p, n, c, em, sw) { this.d.push(p[0],p[1],p[2], n[0],n[1],n[2], c[0],c[1],c[2], em, sw); }
    tri(a, b, c, col, o = {}) {
      a = app(this.M, a); b = app(this.M, b); c = app(this.M, c);
      let n = norm(cross(sub(b,a), sub(c,a))); if (n[1] < 0) n = n.map(v => -v);
      col = Array.isArray(col) ? col : hex(col); for (const p of [a,b,c]) this.put(p, n, col, o.em||0, o.sw||0);
    }
    solid(tris, local, center, col, o) {
      const M = mul(this.M, local), C = app(M, center), k = hex(col);
      for (const t of tris) {
        const p = t.map(v => app(M, v)); let n = cross(sub(p[1],p[0]), sub(p[2],p[0]));
        if (Math.hypot(...n) < 1e-9) continue; n = norm(n);
        if (dot(n, sub(p[0], C)) < 0) n = n.map(v => -v);
        for (const q of p) this.put(q, n, k, o.em||0, o.sw||0);
      }
    }
    static rot(o) { return chain(RY(o.ry||0), RX(o.rx||0), RZ(o.rz||0)); }
    box(x, y, z, w, h, d, col, o = {}) {
      const P = i => [(i&1?.5:-.5), (i&2?1:0), (i&4?.5:-.5)], F = [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]];
      this.solid(F.flatMap(f => [[P(f[0]),P(f[1]),P(f[2])],[P(f[0]),P(f[2]),P(f[3])]]), chain(T(x,y,z), Geo.rot(o), S(w,h,d)), [0,.5,0], col, o);
    }
    cyl(x, y, z, r1, r2, h, col, o = {}) {   // r1 en haut, r2 en bas ; ox recule une barre couchée pour la centrer
      const n = o.n||7, t = [];
      for (let i = 0; i < n; i++) {
        const a = i/n*6.28318, b = (i+1)/n*6.28318, A = [Math.cos(a),Math.sin(a)], B = [Math.cos(b),Math.sin(b)];
        const a0 = [A[0]*r2,0,A[1]*r2], b0 = [B[0]*r2,0,B[1]*r2], a1 = [A[0]*r1,h,A[1]*r1], b1 = [B[0]*r1,h,B[1]*r1];
        t.push([a0,b0,b1],[a0,b1,a1],[[0,0,0],a0,b0],[[0,h,0],a1,b1]);
      }
      this.solid(t, chain(T(x,y,z), Geo.rot(o), T(0,-(o.ox||0),0), S(1,1,o.sz||1)), [0,h/2,0], col, o);
    }
    ball(x, y, z, a, b, c, col, o = {}) {
      const U = o.flat ? 7 : 16, V = o.flat ? 5 : 11, L = chain(T(x,y,z), Geo.rot(o), S(a,b,c)), t = [];
      const P = (i,j) => { const u = i/U*6.28318, v = j/V*3.14159; return [Math.sin(v)*Math.cos(u), Math.cos(v), Math.sin(v)*Math.sin(u)]; };
      for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) t.push([P(i,j),P(i+1,j),P(i+1,j+1)],[P(i,j),P(i+1,j+1),P(i,j+1)]);
      if (o.flat) return this.solid(t, L, [0,0,0], col, o);
      const M = mul(this.M, L), k = hex(col), cx = [M[0],M[1],M[2]], cy = [M[4],M[5],M[6]], cz = [M[8],M[9],M[10]];
      const nx = cross(cy,cz), ny = cross(cz,cx), nz = cross(cx,cy);
      for (const f of t) for (const p of f) this.put(app(M,p), norm([0,1,2].map(i => nx[i]*p[0]+ny[i]*p[1]+nz[i]*p[2])), k, o.em||0, o.sw||0);
    }
    rock(x, y, z, a, b, c, col) { this.ball(x, y, z, a, b, c, col, { flat: 1, ry: x*7+z*3 }); }
  }

  /* ---------- shaders ---------- */
  const COMMUN = `#version 300 es
precision highp float; precision highp sampler2DShadow;
uniform vec3 uSun,uSunC,uAmb,uGnd; uniform sampler2DShadow uSh; uniform mat4 uSM; uniform float uSick,uShOn;
float shadow(vec3 p){ if(uShOn<.5) return 1.; vec4 q=uSM*vec4(p,1.); vec3 c=q.xyz*.5+.5;
 if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.)))) return 1.; float s=0.;
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++) s+=texture(uSh,vec3(c.xy+vec2(i,j)/1400.,c.z-.0022)); return s/9.; }
vec3 fin(vec3 c){ c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,1.,1.04),uSick*.62); return pow(c,vec3(1./2.2)); }
`;
  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 e;
uniform mat4 uVP,uM; uniform float uT; out vec3 vP,vN,vC; out float vE;
void main(){ vec4 w=uM*vec4(p,1.); float s=e.y*.12*max(w.y-.4,0.);
 w.x+=sin(uT*1.7+w.x*.8+w.z)*s; w.z+=cos(uT*1.3+w.x)*s*.6;
 vP=w.xyz; vN=mat3(uM)*n; vC=c; vE=e.x; gl_Position=uVP*w; }`;
  const FS = COMMUN + `in vec3 vP,vN,vC; in float vE; out vec4 o;
void main(){ vec3 n=normalize(vN), a=pow(vC,vec3(2.2)); float d=max(dot(n,uSun),0.)*shadow(vP);
 vec3 l=uSunC*d+mix(uGnd,uAmb,n.y*.5+.5); o=vec4(fin(mix(a*l,a*1.7,vE)),1.); }`;
  const FSW = COMMUN + `in vec3 vP,vN,vC; in float vE; out vec4 o; uniform float uR,uT; uniform vec3 uDeep,uShal;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vP.xz; float a=atan(p.y,p.x), R=uR*(1.+.05*sin(3.*a+.6)+.035*sin(5.*a+2.1))*.93, d=length(p)-R;
 float w=ns(p*1.1+uT*.25)+.5*ns(p*2.3-uT*.2);
 vec3 c=mix(uShal,uDeep,smoothstep(.0,3.6,d+w*.5));
 float b=ns(p*vec2(.55,1.5)+vec2(uT*.12,uT*.05)); c+=(uShal-uDeep)*.35*smoothstep(.72,.78,b)*smoothstep(1.,3.,d);
 float f=0.; for(int i=0;i<2;i++){ float t=fract(uT*.11+float(i)*.5), r=mix(1.35,-.05,t);
  f+=(1.-smoothstep(.0,.07+.05*w,abs(d-r+w*.16)))*smoothstep(0.,.35,t)*(1.-smoothstep(.85,1.,t)); }
 f=max(f,1.-smoothstep(.02,.16,d+w*.05-.02));
 vec3 L=uSunC*(.35+.65*shadow(vP))*uSun.y+uAmb;
 c=pow(c,vec3(2.2))*L; c=mix(c,L*.82,clamp(f,0.,1.)*.85); o=vec4(fin(c),1.); }`;
  const VSD = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 uSM,uM; void main(){ gl_Position=uSM*uM*vec4(p,1.); }`;
  const FSD = `#version 300 es
precision highp float; void main(){}`;

  const SHPX = 1400, meshes = {}, etat = { R: 4.4, stade: 0, sick: 0, dort: false, stats: {}, obj: {}, lieux: {}, feu: 0 };
  const calmer = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pet = { x: 0, z: .3, a: 0, tx: 0, tz: .3, wait: 2, saut: 0, mange: 0, blink: 3, va: false };
  let gl, cv, P1, PW, PD, shTex, shFb, cle = '', cleP = '', yaw = .35, vyaw = 0, inTop = 0, inBot = 0, W = 1, H = 1, VP = I();
  let actif = true, heure = null, pop = null, last = 0, glisse = false, cible = null;
  const t0 = performance.now();

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  function mesh(nom, g) {
    let m = meshes[nom];
    if (!m) {
      m = meshes[nom] = { v: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(m.v); gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
      [[0,3,0],[1,3,12],[2,3,24],[3,2,36]].forEach(([l,s,o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 44, o); });
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.d), gl.STATIC_DRAW); m.n = g.d.length/11;
  }

  /* ---------- terrain ---------- */
  const bord = (R, a) => R*(1+.05*Math.sin(3*a+.6)+.035*Math.sin(5*a+2.1));
  function haut(R, x, z) {
    const t = Math.hypot(x,z)/bord(R, Math.atan2(z,x));
    if (t < .73) return .5+.05*Math.sin(x*1.3)*Math.cos(z*1.1);
    if (t < .8) return .5-(t-.73)/.07*.2;
    return .3-(t-.8)*2.3;
  }
  function palmier(g, s, r) {
    let x = 0, y = 0;
    for (let i = 0; i < 6; i++) { g.cyl(x, y, 0, (.1-.008*i)*s, (.12-.008*i)*s, .36*s, i%2 ? '#a8784a' : '#94673d', { rz: -.07*i, sw: .3 }); x += Math.sin(.07*i)*.34*s; y += .34*s; }
    for (let i = 0; i < 7; i++) g.at(chain(T(x,y,0), RY(i*.898+r), RZ(-.28)), k => {
      k.ball(.42*s,.04,0, .46*s,.035,.15*s, i%2?'#4da04f':'#5fb357', { flat:1, sw:.35 });
      k.at(chain(T(.8*s,.02,0), RZ(-.55)), q => q.ball(.24*s,0,0, .3*s,.03,.11*s, '#479649', { flat:1, sw:.35 }));
    });
    for (let i = 0; i < 3; i++) g.ball(x+Math.cos(i*2.1)*.12*s, y-.1*s, Math.sin(i*2.1)*.12*s, .09*s,.09*s,.09*s, '#6e4526', { sw:.3 });
  }
  function arbre(g, s, i) {
    g.cyl(0,0,0, .07*s,.11*s,.6*s, '#7d4a2b');
    g.ball(0,.95*s,0, .52*s,.48*s,.52*s, ['#4fa355','#66b352','#3f9457'][i%3], { flat:1, sw:.22 }); g.ball(.2*s,1.32*s,.05, .32*s,.3*s,.32*s, '#7cc35c', { flat:1, sw:.22 });
  }
  function buisson(g, s) { g.ball(0,.18*s,0, .36*s,.28*s,.32*s, '#4fa355', { flat:1 }); g.ball(.28*s,.13*s,.1, .24*s,.2*s,.24*s, '#66b352', { flat:1 }); }
  // le feu grandit à chaque jour de série, vite au début puis doucement
  const taille3 = n => Math.min(1.15, Math.log(1+n)/Math.log(101)), FEU = { angle: 118, dist: .37 };
  const place = (deg, d) => { const a = deg*Math.PI/180, r = d*bord(etat.R,a), x = Math.cos(a)*r, z = Math.sin(a)*r; return [x, haut(etat.R,x,z)-.02, z]; };
  function foyer(g) {
    const k = .8+.55*taille3(etat.feu);
    g.at(S(k,k,k), h => {
      for (let i = 0; i < 9; i++) { const a = i*.698; h.rock(Math.cos(a)*.42,.06,Math.sin(a)*.42, .13,.11,.13, '#9aa5a6'); }
      for (let i = 0; i < 3; i++) h.cyl(0,.1,0, .06,.06,.7, '#5d3a26', { rz:Math.PI/2, ry:i*1.05, ox:.35 });
      for (let i = 0; i < 6; i++) h.rock(Math.cos(i*2.4)*.2,.09,Math.sin(i*2.4)*.2, .07,.05,.07, '#8a4a35');
      h.ball(0,.08,0, .17,.05,.17, '#ff6a2a', { em:.7, flat:1 });
    });
    const f = new Geo(); const langue = (x,z,r,h,c,rz=0) => f.at(chain(T(x,0,z),RZ(rz)), k => { k.cyl(0,0,0, r,r*.62,h*.28,c,{em:1,n:7}); k.cyl(0,h*.28,0, r*.55,r,h*.3,c,{em:1,n:7}); k.cyl(0,h*.58,0, 0,r*.55,h*.42,c,{em:1,n:7}); });
    langue(0,-.04,.24,1,'#ff7a1f'); langue(.17,.03,.15,.68,'#ff9430',-.16); langue(-.18,.02,.15,.6,'#f55a1c',.18); langue(.02,.17,.14,.5,'#ffd447'); langue(-.03,-.2,.14,.62,'#ff9430');
    mesh('flamme', f);
  }
  const echelle = lv => .95+Math.min(.05*(lv-1), .25);

  function batir() {
    const { R, obj } = etat, g = new Geo(), N = 64, K = [0,.12,.25,.38,.5,.62,.73,.8,.88,.96,1.05,1.2], q = rnd(77);
    const pt = (i, j) => { const a = (i%N)/N*6.28318+(j%2)*.05, r = K[j]*bord(R,a), x = Math.cos(a)*r, z = Math.sin(a)*r; return [x, haut(R,x,z), z]; };
    const herbe = [[.45,.73,.36],[.5,.77,.38],[.41,.69,.35]], sable = [[.97,.86,.62],[.95,.83,.58]], terre = [.72,.62,.36];
    for (let j = 0; j < K.length-1; j++) for (let i = 0; i < N; i++) {
      const a = pt(i,j), b = pt(i+1,j), c = pt(i+1,j+1), d = pt(i,j+1), m = pt(i+.5,j), H = Math.sin(Math.floor(m[0]*1.15+m[2]*.35)*12.9+Math.floor(m[2]*1.15-m[0]*.35)*78.2)*999, col = () => j < 6 ? herbe[Math.floor((H-Math.floor(H))*3)] : j === 6 ? terre : sable[q()*2|0];
      if (j) g.tri(a,b,c,col()); g.tri(a,c,d,col());
    }
    const poser = (deg, dist, f, s = 1, eau) => {
      const a = deg*Math.PI/180, r = dist*bord(R,a), x = Math.cos(a)*r, z = Math.sin(a)*r;
      g.at(chain(T(x, eau ? 0 : haut(R,x,z)-.02, z), RY(eau ? -a : Math.PI/2-a), S(s,s,s)), f);
    };
    // un emplacement pas encore équipé reste occupé par la nature
    OBJETS.forEach((o, i) => {
      const lv = obj[o.id]||0, k = i%5;
      if (lv) { if (!(pop && pop.id === o.id)) poser(o.angle, o.dist, h => o.dessin(h), echelle(lv), o.eau); }
      else if (!o.eau) {
        if (o.angle > 20 && o.angle < 160) { if (k%2) poser(o.angle, .62, h => buisson(h, .9)); }
        else poser(o.angle, .6, h => k === 1 ? buisson(h, 1.2) : arbre(h, .85+.12*k, i));
      }
    });
    g.at(T(...place(FEU.angle, FEU.dist)), foyer);
    for (const k in LIEUX) { const lv = etat.lieux[k]; if (lv) { const e = .82*(1+.04*Math.min(5, Math.max(0, lv-4))); g.at(chain(T(...place(LIEUX[k].angle, .4)), RY(.2), S(e,e,e)), h => LIEUX[k].dessin(h, Math.min(4, lv))); } }
    [[-30,1.05,0],[-125,1.2,1],[184,.95,2]].forEach(([a,s,r]) => poser(a, .79, h => palmier(h, s, r)));
    for (let i = 0; i < 70; i++) poser(q()*360, .2+q()*.5, h => { for (let k = -1; k < 2; k++) h.cyl(k*.05,0,0, .002,.02,.14+q()*.08, q()<.5?'#7cc35c':'#4c9a4a', { rz:-k*.3, n:3, sw:.2 }); });
    for (let i = 0; i < 12; i++) poser(q()*360, .84+q()*.1, h => h.rock(0,.02,0, .06+q()*.12,.05+q()*.07,.07+q()*.08, q()<.3?'#ff9b85':q()<.5?'#c9cfca':'#aab4b2'));
    mesh('ile', g);
    const w = new Geo(); w.tri([-90,0,-90],[90,0,-90],[90,0,90],[0,0,0]); w.tri([-90,0,-90],[90,0,90],[-90,0,90],[0,0,0]); mesh('mer', w);
    const n = new Geo(); [[0,0,0,1],[.9,-.1,.1,.7],[-.85,-.12,0,.72],[.35,.3,-.1,.62]].forEach(([x,y,z,s]) => n.ball(x,y,z, s*.85,s*.5,s*.6, '#ffffff')); mesh('nuage', n);
  }

  /* ---------- créature ---------- */
  function creer() {
    const s = etat.stade, st = etat.stats, g = new Geo(), C = '#ff8f6b', C2 = '#f3764f', V = '#ffe9cf';
    if (s === 0) {
      g.ball(0,.55,0, .42,.56,.42, '#fff3dc');
      for (let i = 0; i < 9; i++) { const a = i*2.4, y = .22+.085*i, k = Math.sqrt(Math.max(0,1-((y-.55)/.56)**2)); g.ball(Math.cos(a)*.41*k, y, Math.sin(a)*.41*k, .075,.085,.075, C); }
      return mesh('corps', g);
    }
    g.ball(0,.55,0, .5,.52,.46, C); g.ball(0,.46,.12, .37,.38,.38, V);
    const o = .13+.025*Math.min(s,5);
    for (const x of [-1,1]) {
      g.ball(x*.33,.97+o*.35,0, o,o*1.25,o*.7, C, { rz:-x*.35 }); g.ball(x*.33,.97+o*.33,.05, o*.6,o*.85,o*.55, '#ffc4ae', { rz:-x*.35 });
      g.ball(x*.33,.55,.35, .075,.045,.05, '#ff6f7d');
    }
    g.ball(0,.4,-.5, .13+.02*s,.13+.02*s,.16+.03*s, C2); g.ball(0,.535,.495, .05,.028,.02, '#6b2b26');
    // la pousse sur la tête grandit à chaque stade, puis fleurit
    const h = .1+.05*Math.min(s,6), nb = Math.min(s+1,7); g.cyl(0,1.03,0, .018,.03,h, '#4c9a4a', { sw:.2 });
    for (let i = 0; i < nb; i++) g.at(chain(T(0,1.03+h,0), RY(i/nb*6.283), RZ(.45)), k => k.ball(.15,0,0, .16+.012*s,.025,.075, i%2?'#5fb357':'#7ccf62', { sw:.2 }));
    if (s >= 4) { for (let i = 0; i < 5; i++) { const a = i*1.257; g.ball(Math.cos(a)*.08,1.08+h,Math.sin(a)*.08, .065,.04,.065, '#ff9fc0'); } g.ball(0,1.11+h,0, .05,.04,.05, '#ffd23e', { em: s>=5?1:0 }); }
    // les qualités se voient : bandeau, lunettes, foulard, fleur
    const anneau = (n, f) => { for (let i = 0; i < n; i++) f(i/n*6.283); };
    if (st.force >= 10) { anneau(26, a => g.ball(Math.cos(a)*.445,.83,Math.sin(a)*.41, .06,.05,.05, ROUGE)); g.ball(.14,.78,-.48, .06,.13,.03, ROUGE, { rz:.4 }); g.ball(-.06,.76,-.48, .05,.14,.03, ROUGE, { rz:-.2 }); }
    if (st.esprit >= 10) for (const x of [-1,1]) anneau(18, a => { const X = x*.18+Math.cos(a)*.125; g.ball(X,.67+Math.sin(a)*.125,.48-Math.abs(X)*.2, .022,.022,.022, '#2b4a9b'); });
    if (st.agilite >= 10) { anneau(26, a => g.ball(Math.cos(a)*.47,.3,.03+Math.sin(a)*.47, .075,.065,.07, '#f2b632')); g.ball(.25,.18,.45, .08,.17,.04, '#e39a1d', { rz:.25 }); }
    if (st.joie >= 10) { anneau(5, a => g.ball(.33+Math.cos(a)*.07,1.02+Math.sin(a)*.07,.17, .05,.05,.03, '#ffffff')); g.ball(.33,1.02,.2, .04,.04,.03, '#ffd23e'); }
    mesh('corps', g);
    const y1 = new Geo(), y0 = new Geo();
    for (const x of [-1,1]) { y1.ball(x*.18,.67,.4, .075,.095,.05, '#2a1c22'); y1.ball(x*.18+.022,.7,.445, .025,.03,.015, '#ffffff', { em:1 }); y0.ball(x*.18,.65,.42, .08,.016,.03, '#4a2626'); }
    mesh('yeux', y1); mesh('ferme', y0);
    const pied = new Geo(); pied.ball(0,0,.04, .14,.08,.18, C2); mesh('pied', pied);
    const f = 1+Math.min(st.force||0,40)/60, bras = new Geo(); bras.ball(0,-.13,0, .08*f,.17,.08*f, C2); mesh('bras', bras);
    const fr = new Geo(); fr.ball(0,0,0, .15,.14,.15, '#e5402f'); fr.cyl(0,.12,0, .01,.015,.1, '#5b3a26'); fr.ball(.06,.18,0, .07,.015,.035, '#5fb357'); mesh('fruit', fr);
  }

  /* ---------- lumière selon l'heure ---------- */
  const NUIT = [[.2,.27,.46],[.15,.2,.36],[.07,.09,.17],[.07,.22,.38],[.16,.45,.55],.8,.95], JOUR = [[1.25,1.13,.95],[.46,.56,.66],[.26,.26,.22],[.1,.56,.66],[.42,.85,.8]];
  const CIEL = [ // heure, soleil, ambiance, sol, mer profonde, lagon, azimut, hauteur
    [0,...NUIT],[5.5,...NUIT],[7.5,[1.1,.66,.45],[.42,.42,.56],[.26,.2,.22],[.2,.5,.62],[.52,.8,.78],-.6,.5],[10,...JOUR,-.4,.95],
    [16,...JOUR,.9,.95],[18.5,[1.2,.55,.32],[.42,.36,.5],[.26,.18,.2],[.22,.42,.56],[.7,.72,.68],1.1,.45],[21,...NUIT],[24,...NUIT]];
  function lumiere(h) {
    let i = 0; while (i < CIEL.length-2 && CIEL[i+1][0] <= h) i++;
    const a = CIEL[i], b = CIEL[i+1], k = Math.min(1,Math.max(0,(h-a[0])/(b[0]-a[0]))), m = (x,y) => Array.isArray(x) ? x.map((v,j) => v+(y[j]-v)*k) : x+(y-x)*k;
    const [, sun, amb, gnd, deep, shal, az, el] = a.map((v,j) => m(v,b[j]));
    return { sun, amb, gnd, deep, shal, dir: norm([Math.sin(az)*Math.cos(el)*1.2, Math.sin(el), Math.cos(az)*Math.cos(el)]) };
  }

  /* ---------- image ---------- */
  function dessins(t) {
    const L = [['ile', I()]], s = etat.stade, y = haut(etat.R, pet.x, pet.z), D = etat.R;
    if (pop) {
      const o = OBJETS.find(o => o.id === pop.id), a = o.angle*Math.PI/180, r = o.dist*bord(D,a), x = Math.cos(a)*r, z = Math.sin(a)*r;
      const k = Math.min(1,Math.max(0,pop.t/.7)), e = k < 1 ? 1-Math.pow(2,-9*k)*Math.cos(k*9) : 1, sc = Math.max(.01, e)*echelle(etat.obj[o.id]||1);
      L.push(['pop', chain(T(x, o.eau ? 0 : haut(D,x,z)-.02, z), RY(o.eau ? -a : Math.PI/2-a), S(sc,sc,sc))]);
    }
    if (etat.feu) { const k = taille3(etat.feu), [fx,fy,fz] = place(FEU.angle, FEU.dist), v = calmer ? 1 : 1+.09*Math.sin(t*9)+.06*Math.sin(t*14.3), l = .55+.75*k; L.push(['flamme', chain(T(fx,fy+.12,fz), RY(calmer ? 0 : t*.8), S(l,(.45+.95*k)*v,l))]); }
    const B = [1.15,1.3,1.5,1.65,1.8,1.9,2][Math.min(s,6)], saut = Math.abs(Math.sin(pet.saut*7))*Math.min(1,pet.saut)*.45;
    let base = chain(T(pet.x, y+saut, pet.z), RY(pet.a), S(B,B,B));
    if (s === 0) L.push(['corps', mul(base, RZ(Math.sin(t*2.2)*.07*(Math.sin(t*.7)>0?1:.2)+Math.sin(pet.saut*20)*.1*Math.min(1,pet.saut)))]);
    else {
      const marche = pet.va ? 1 : 0, r = 1+Math.sin(t*(etat.dort?1.2:2.4))*.022, ph = t*9, mange = pet.mange > 0;
      if (etat.dort) base = chain(base, T(0,-.1,0), S(1.06,.86,1.06));
      const corps = chain(base, T(0,.05+marche*Math.abs(Math.sin(ph))*.05,0), RZ(marche*Math.sin(ph)*.05), S(1/r,r,1/r));
      L.push(['corps', corps], [etat.dort || pet.blink < .13 ? 'ferme' : 'yeux', corps]);
      for (const x of [-1,1]) {
        L.push(['pied', chain(base, T(x*.2,.08+marche*Math.max(0,Math.sin(ph+x*1.57))*.09, .06+marche*Math.cos(ph+x*1.57)*.1))]);
        L.push(['bras', chain(corps, T(x*.45,.6,.06), RX(mange ? -1.2 : 0), RZ(x*(mange ? -.35 : pet.saut > 0 ? 2.5 : .45+marche*Math.sin(ph+x)*.3)))]);
      }
      if (mange) { const k = Math.max(.15, Math.min(1, pet.mange/2.2)); L.push(['fruit', chain(corps, T(0,.45+Math.sin(t*12)*.02,.66), S(k,k,k))]); }
    }
    L.push(['nuage', chain(RY(yaw), T(((t*.12+3)%(D*4))-D*2, 4.4, -D*.95), S(.8,.8,.8))], ['nuage', chain(RY(yaw), T(((t*.09+D*2.6)%(D*4))-D*2, 4.9, -D*1.2), S(1.05,1.05,1.05))]);
    if (etat.sick > .3) L.push(['nuage', chain(T(pet.x, y+B*1.5+1.1, pet.z), S(.55,.5,.5))]);
    return L;
  }
  function unis(p, l, vp, sm, t, ombre) {
    gl.useProgram(p.p); const u = p.u;
    gl.uniformMatrix4fv(u.uVP,false,vp); gl.uniformMatrix4fv(u.uSM,false,sm);
    gl.uniform3fv(u.uSun,l.dir); gl.uniform3fv(u.uSunC,l.sun); gl.uniform3fv(u.uAmb,l.amb); if (u.uGnd) gl.uniform3fv(u.uGnd,l.gnd);
    gl.uniform1f(u.uSick,ombre?etat.sick:0); gl.uniform1f(u.uShOn,ombre); gl.uniform1f(u.uT,t); gl.uniform1i(u.uSh,0);
    if (u.uR) { gl.uniform1f(u.uR,etat.R); gl.uniform3fv(u.uDeep,l.deep); gl.uniform3fv(u.uShal,l.shal); }
  }
  const trace = (p, L) => { for (const [n, m] of L) { const k = meshes[n]; if (!k) continue; gl.uniformMatrix4fv(p.u.uM,false,m); gl.bindVertexArray(k.v); gl.drawArrays(gl.TRIANGLES,0,k.n); } };
  function image(now) {
    const t = (now-t0)/1000, d = new Date(), l = lumiere(heure ?? d.getHours()+d.getMinutes()/60), R = etat.R;
    const sm = mul(ortho(R*1.55, 1, 60), look(l.dir.map(v => v*28), [0,0,0], [0,1,0])), L = dessins(t);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0,0,SHPX,SHPX); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(PD.p); gl.uniformMatrix4fv(PD.u.uSM,false,sm); trace(PD, L);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.viewport(0,0,cv.width,cv.height);
    const asp = W/H, f = .52, k = Math.tan(f/2), util = Math.max(.3, 1-(inTop+inBot)/H), dist = Math.max(R*1.06/(k*asp), R/(k*util)), pitch = .72;
    const dir = [Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)];
    VP = mul(persp(f, asp, 1, dist*3+60, (inBot-inTop)/H), look(dir.map(v => v*dist), [0,.5,0], [0,1,0]));
    gl.clearColor(...l.deep,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    unis(P1,l,VP,sm,t,1); trace(P1,L); unis(PW,l,VP,sm,t,1); trace(PW,[['mer',I()]]);
  }
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  function bouger(dt) {
    if (pop && (pop.t += dt) > 1.4) { pop = null; batir(); }
    pet.saut = Math.max(0, pet.saut-dt); pet.mange = Math.max(0, pet.mange-dt); pet.blink = pet.blink < 0 ? 2+Math.random()*4 : pet.blink-dt; pet.va = false;
    if (glisse) cible = null;
    if (cible !== null) { const e = cible-yaw; yaw += e*Math.min(1, calmer ? 1 : dt*2.6); if (Math.abs(e) < .01) cible = null; }
    else if (!glisse) { yaw += vyaw*dt; vyaw *= Math.pow(.04, dt); }
    if (etat.stade === 0) { pet.x = pet.z = 0; pet.a = yaw; return; }
    const versCam = () => { pet.a += angle(yaw-pet.a)*Math.min(1,dt*5); };
    if (etat.dort || pet.mange > 0 || pet.saut > 0) return versCam();
    if (pet.wait > 0) {
      if ((pet.wait -= dt) <= 0) { const a = Math.random()*6.28, r = Math.random()*.18*etat.R; pet.tx = Math.cos(a)*r; pet.tz = Math.sin(a)*r; }
      return versCam();
    }
    const dx = pet.tx-pet.x, dz = pet.tz-pet.z, D = Math.hypot(dx,dz); if (D < .06) { pet.wait = 2.5+Math.random()*5; return; }
    const v = Math.min(D, dt*(etat.sick > .5 ? .35 : .75)); pet.x += dx/D*v; pet.z += dz/D*v; pet.va = true;
    pet.a += angle(Math.atan2(dx,dz)-pet.a)*Math.min(1,dt*7);
  }
  function boucle(now) {
    requestAnimationFrame(boucle); if (!actif || document.hidden || now-last < 30) return;
    const dt = Math.min(.1,(now-last)/1000); last = now; if (calmer) vyaw = 0; bouger(dt); image(now);
  }
  function taille() { const r = cv.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; const d = Math.min(devicePixelRatio||1, 2); cv.width = W*d; cv.height = H*d; }

  return {
    init(canvas, onTap) {
      cv = canvas; gl = cv.getContext('webgl2', { antialias: true, alpha: true }); if (!gl) return false;
      P1 = prog(VS,FS); PW = prog(VS,FSW); PD = prog(VSD,FSD); gl.enable(gl.DEPTH_TEST);
      shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SHPX,SHPX);
      for (const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,a,b);
      shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shTex,0); gl.drawBuffers([gl.NONE]);
      cv.addEventListener('webglcontextlost', () => setTimeout(() => location.reload(), 400));
      let x0 = 0, dep = 0, tp = 0;
      cv.addEventListener('pointerdown', e => { glisse = true; x0 = e.clientX; dep = 0; vyaw = 0; tp = e.timeStamp; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (!glisse) return; const dx = e.clientX-x0; x0 = e.clientX; dep += Math.abs(dx); yaw -= dx*.009; vyaw = -dx*.0045/Math.max(.008,(e.timeStamp-tp)/1000); tp = e.timeStamp; });
      const fin = e => {
        if (!glisse) return; glisse = false; if (dep >= 8 || e.type !== 'pointerup') return;
        const p = this.position(), r = cv.getBoundingClientRect();
        if (Math.hypot(e.clientX-r.left-p.x, e.clientY-r.top-p.y) < 62) { pet.saut = 1; onTap && onTap(); }
      };
      cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
      new ResizeObserver(taille).observe(cv); taille(); requestAnimationFrame(boucle); return true;
    },
    maj(e, idPop) {
      if (!gl) return; Object.assign(etat, e);
      etat.R = Math.min(7, 4.5+.11*Object.keys(etat.obj).length+.12*etat.stade+.13*Object.values(etat.lieux).filter(Boolean).length);
      if (idPop) { pop = { id: idPop, t: calmer ? 1.39 : -.35 }; const g = new Geo(); OBJETS.find(o => o.id === idPop).dessin(g); mesh('pop', g); }
      const c = JSON.stringify([etat.obj, etat.R, etat.lieux, etat.feu]), p = JSON.stringify([etat.stade, etat.stats]);
      if (c !== cle || idPop) { cle = c; batir(); } if (p !== cleP) { cleP = p; creer(); }
    },
    position() { const y = haut(etat.R,pet.x,pet.z)+.75, m = VP, w = m[3]*pet.x+m[7]*y+m[11]*pet.z+m[15], q = app(m,[pet.x,y,pet.z]); return { x: (q[0]/w*.5+.5)*W, y: (.5-q[1]/w*.5)*H }; },
    cadre(a, b) { inTop = a; inBot = b; }, actif(v) { actif = v; if (v && gl) taille(); }, heure(h) { heure = h; },
    saute() { pet.saut = 1.3; }, mange() { pet.mange = 2.8; }, tour() { vyaw = 0; cible = yaw+6.2832; },
    vers(deg) { vyaw = 0; cible = yaw+angle(Math.PI/2-deg*Math.PI/180-yaw); },
    /* petite image d'un objet, pour la boutique */
    vignette(o, px = 240) {
      if (!gl) return null; const w = cv.width, h = cv.height, c = document.createElement('canvas'), g = new Geo();
      c.width = c.height = px; cv.width = cv.height = px; o.dessin(g); mesh('vign', g);
      let mx = 0, my = 0; for (let i = 0; i < g.d.length; i += 11) { mx = Math.max(mx, Math.hypot(g.d[i],g.d[i+2])); my = Math.max(my, g.d[i+1]); }
      const r = Math.max(mx, my*.62)*1.12, l = lumiere(12), D = r/Math.tan(.2); l.dir = norm([.5,.9,.7]);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.viewport(0,0,px,px); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      unis(P1,l,mul(persp(.4,1,.5,D*3,0), look([D*.45,my/2+D*.45,D*.77],[0,my/2,0],[0,1,0])),I(),0,0); trace(P1,[['vign',I()]]);
      c.getContext('2d').drawImage(cv,0,0); cv.width = w; cv.height = h; return c;
    },
  };
})();
