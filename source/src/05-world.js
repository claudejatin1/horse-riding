// ============================================================================
//  WORLD: baked height field, terrain, water, sky, grass and plants
// ============================================================================
function initSharedTextures() {
  U.uNoise.value = packTex(256, [tileNoise(256, 4, 1, 5), tileNoise(256, 12, 2, 4), cellNoise(256, 9, 3), tileNoise(256, 64, 4, 2)]);
  const n = 512, g1 = tileNoise(n, 40, 11, 3, 1, 1), g2 = tileNoise(n, 90, 12, 2), pb = cellNoise(n, 26, 13), dn = tileNoise(n, 24, 14, 4), rk = tileNoise(n, 5, 15, 6), rs = tileNoise(n, 4, 16, 4, 1, 5), sd = tileNoise(n, 3, 17, 4), fine = tileNoise(n, 128, 18, 1);
  const A = new Float32Array(n * n), B = new Float32Array(n * n), C = new Float32Array(n * n), D = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { const y = Math.floor(i / n); A[i] = clamp((g1[i] - .5) * 1.7 + (g2[i] - .5) * 1.2 + .5); B[i] = clamp((dn[i] - .5) * 1.3 + (fine[i] - .5) * .35 + pb[i] * .10 + .45); C[i] = clamp((rk[i] - .5) * 1.5 + (rs[i] - .5) * 1.4 + .5); D[i] = clamp(.5 + .28 * Math.sin(y / n * TAU * 14 + sd[i] * 13) + (fine[i] - .5) * .5); }
  U.uDetail.value = packTex(n, [A, B, C, D]);
}
const GLSL_GROUND = `uniform vec3 uG1,uG2,uDirt,uRock,uSand; vec3 grassTint(vec2 p){ float n=texture2D(uNoise,p*.0047).r,m=texture2D(uNoise,p*.029).g; return mix(uG1,uG2,smoothstep(.32,.68,n*.65+m*.35)); }`;

class World {
  constructor(scene, quality) { this.scene = scene; this.q = quality; this.H = new Float32Array(HN * HN); this.S = new Uint8Array(HN * HN * 4); this.decks = []; this.grid = new Map(); this.group = new THREE.Group(); scene.add(this.group); }
  // --- sampling (matches the triangles exactly so hooves touch the ground)
  terrain(x, z) {
    let gx = clamp((x + WORLD / 2) / CELL, 0, HN - 1.001), gz = clamp((z + WORLD / 2) / CELL, 0, HN - 1.001); const i = Math.floor(gx), j = Math.floor(gz), o = j * HN + i, H = this.H, a = H[o], b = H[o + 1], c = H[o + HN], d = H[o + HN + 1]; gx -= i; gz -= j;
    return gx + gz < 1 ? a + (b - a) * gx + (c - a) * gz : d + (c - d) * (1 - gx) + (b - d) * (1 - gz);
  }
  deckAt(x, z) { for (const d of this.decks) { const dx = x - d.x, dz = z - d.z; if (dx * dx + dz * dz > d.len * d.len * .3 + 9) continue; const l = dx * d.s + dz * d.c, w = dx * d.c - dz * d.s; if (Math.abs(l) < d.len / 2 && Math.abs(w) < d.w / 2) { const t = l / d.len + .5; return lerp(d.y0, d.y1, t) + d.arch * 4 * t * (1 - t); } } return -99; }
  ground(x, z) { let h = this.terrain(x, z); if (this.decks.length) { const d = this.deckAt(x, z); if (d > h - .6) h = Math.max(h, d); } if (this.ice > .5 && h < -.02) h = -.02; return h; }
  splat(x, z, c) { const i = clamp(Math.round((x + WORLD / 2) / CELL), 0, HN - 1), j = clamp(Math.round((z + WORLD / 2) / CELL), 0, HN - 1); return this.S[(j * HN + i) * 4 + c] / 255; }
  slopeY(x, z) { const e = 1.5, dx = this.terrain(x + e, z) - this.terrain(x - e, z), dz = this.terrain(x, z + e) - this.terrain(x, z - e); return 2 * e / Math.sqrt(dx * dx + dz * dz + 4 * e * e); }
  surface(x, z) { // what the hooves are landing on
    const h = this.terrain(x, z); if (this.decks.length && this.deckAt(x, z) > h + .05) return 'wood'; if (h < -.04) return this.ice > .5 ? 'ice' : 'water';
    if (U.uSnow.value > .3) { const sn = clamp(U.uSnow.value * smooth(-14, 14, h - U.uSnowLine.value) * 1.2) * smooth(.3, .62, this.slopeY(x, z)); if (sn > .45) return 'snow'; }
    if (this.splat(x, z, 2) > .5 || this.slopeY(x, z) < .74) return 'stone'; if (this.splat(x, z, 1) > .5) return 'sand'; if (this.splat(x, z, 0) > .45) return 'dirt'; return 'grass';
  }
  // --- colliders
  collide(o) { const r = o.r || Math.hypot(o.hx, o.hz); for (let i = Math.floor((o.x - r) / 8); i <= Math.floor((o.x + r) / 8); i++) for (let j = Math.floor((o.z - r) / 8); j <= Math.floor((o.z + r) / 8); j++) { const k = i * 4096 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o); } return o; }
  near(x, z) { return this.grid.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || []; }

  // --- build the height field from a map definition
  bake(def) {
    this.def = def; const N = HN, H = this.H, S = this.S, half = WORLD / 2, pd = new Float32Array(N * N).fill(99), ph = new Float32Array(N * N), rd = new Float32Array(N * N).fill(99); this.decks = []; this.grid.clear();
    const base = def.height; this.base = base; const sampleLine = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => v3(p[0], 0, p[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / 1.6); return c.getSpacedPoints(n); };
    const stamp = (P, R, D, val, hv) => P.forEach((p, k) => { const i0 = Math.max(0, Math.floor((p.x - R + half) / CELL)), i1 = Math.min(N - 1, Math.ceil((p.x + R + half) / CELL)), j0 = Math.max(0, Math.floor((p.z - R + half) / CELL)), j1 = Math.min(N - 1, Math.ceil((p.z + R + half) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * CELL - half - p.x, j * CELL - half - p.z) - val, o = j * N + i; if (d < D[o]) { D[o] = d; if (hv) hv[o] = p.y; } } });
    for (const r of def.rivers || []) stamp(sampleLine(r.pts), 46, rd, r.w / 2);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - half, z = j * CELL - half, o = j * N + i; let h = base(x, z);
      for (const f of def.flats || []) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r * 1.7) h = lerp(h, f.h, smooth(f.r * 1.7, f.r, d)); }
      if (rd[o] < 45) { const w = rd[o] + noise(x * .05, z * .05) * 2.5; h = lerp(h, Math.min(h, 1.1 + .02 * w), smooth(34, 5, w)); h = lerp(h, -1.0 - .25 * noise(x * .1, z * .1), smooth(1.5, -3.2, w)); }
      for (const l of def.lakes || []) { const d = Math.hypot(x - l.x, z - l.z) + noise(x * .02, z * .02) * l.r * .3; if (d < l.r * 1.9) { h = lerp(h, Math.min(h, 1.2), smooth(l.r * 1.8, l.r * 1.08, d)); h = lerp(h, -(l.d || 4), smooth(l.r * 1.05, l.r * .72, d)); } }
      if (def.fall) { const f = def.fall, dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); if (d < 200) { const dt = (dx * f.dx + dz * f.dz) / (d || 1), w = lerp(120, 9, smooth(.1, .75, dt)), rr = f.r + noise(x * .06, z * .06) * 4 * (1 - smooth(.94, .99, dt)); const m = smooth(rr + w, rr, d); if (m > 0) h = Math.max(h, lerp(h, f.h + noise(x * .05, z * .05) * 1.5, m)); } }
      H[o] = h;
    }
    for (const p of def.paths || []) {
      const P = sampleLine(p.pts), y = P.map(q => this.terrain(q.x, q.z)); P.forEach((q, k) => { let s = 0, c = 0; for (let m = -9; m <= 9; m++) { const v = y[clamp(k + m, 0, P.length - 1)]; if (v > .3) { s += v; c++; } } q.y = c ? Math.max(s / c, .9) : 1.1; });
      let run = -1; for (let k = 0; k < P.length; k++) { const wet = y[k] < .25; if (wet && run < 0) run = k; if (!wet && run >= 0) { const a = P[Math.max(0, run - 3)], b = P[Math.min(P.length - 1, k + 2)], len = Math.hypot(b.x - a.x, b.z - a.z); if (len > 4) this.decks.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, s: (b.x - a.x) / len, c: (b.z - a.z) / len, len: len + 3, w: 4.6, y0: Math.max(a.y, 1.0) + .12, y1: Math.max(b.y, 1.0) + .12, arch: .45 }); run = -1; } }
      stamp(P, 9, pd, p.w / 2 - 1.4, ph);
    }
    for (let o = 0; o < N * N; o++) if (pd[o] < 7 && rd[o] > -.5) H[o] = lerp(H[o], ph[o] - .06, smooth(6.5, .8, pd[o]) * smooth(-.5, 2.5, rd[o]));
    this.pd = pd; this.rd = rd;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = j * N + i, x = i * CELL - half, z = j * CELL - half, h = H[o], a = H[o - (i ? 1 : 0)], b = H[o + (i < N - 1 ? 1 : 0)], c = H[o - (j ? N : 0)], d = H[o + (j < N - 1 ? N : 0)], up = 1 / Math.sqrt(1 + ((b - a) / 4) ** 2 + ((d - c) / 4) ** 2);
      const s = def.splat(x, z, h, up), path = smooth(2.4, -.4, pd[o]); let sand = s[1], veg = s[3];
      if (h < .55 && !def.sea) sand = Math.max(sand, smooth(.6, .1, h) * .9); if (h < .3) veg = 0;
      S[o * 4] = 255 * clamp(Math.max(s[0], path)); S[o * 4 + 1] = 255 * clamp(sand); S[o * 4 + 2] = 255 * clamp(s[2]); S[o * 4 + 3] = 255 * clamp(veg * (1 - path) * smooth(.66, .82, up) * (1 - sand * .9));
    }
    for (const k of ['uHeight', 'uSplat']) U[k].value?.dispose();
    const ht = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); ht.minFilter = ht.magFilter = THREE.NearestFilter; ht.needsUpdate = true; U.uHeight.value = ht;
    const st = new THREE.DataTexture(S, N, N, THREE.RGBAFormat); st.minFilter = st.magFilter = THREE.LinearFilter; st.needsUpdate = true; U.uSplat.value = st;
  }
  // --- terrain chunks with three levels of detail
  buildTerrain() {
    if (!World.tmat) {
      const mk = far => patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
        snow: true, cloud: true, snowUp: 'gUp', uniforms: { uFar: U.uFar || (U.uFar = { value: new THREE.Vector4() }), uHasSea: U.uHasSea || (U.uHasSea = { value: 0 }) },
        fHead: `uniform sampler2D uDetail; uniform sampler2D uSplat; uniform vec4 uFar; uniform float uHasSea; ${GLSL_GROUND} float gH,gUp,gRough;
          vec3 bump(vec3 n,vec3 vp,float h,float k){ vec3 sx=dFdx(vp),sy=dFdy(vp); vec3 r1=cross(sy,n),r2=cross(n,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-k*g); }`,
        color: `{ vec2 p=vW.xz; vec4 sp=${far ? 'uFar' : `texture2D(uSplat,(p+${WORLD / 2}.)/${WORLD}.)`}; float dist=length(vW-cameraPosition), nearK=smoothstep(90.,12.,dist);
          vec4 d1=texture2D(uDetail,p*.36), d2=texture2D(uDetail,p*.071+.37), d3=texture2D(uDetail,vec2(p.x+p.y,vW.y*1.4)*.045); float n2=texture2D(uNoise,p*.031).g, n3=texture2D(uNoise,p*.19).g; gUp=normalize(vWN).y;
          float gd=mix(d2.r,d1.r,.65*nearK); vec3 grass=grassTint(p)*(.45+.95*gd); vec3 dirt=uDirt*(.45+1.0*mix(d2.g,d1.g,.7*nearK)); vec3 sand=uSand*(.72+.5*mix(.5,d1.a,nearK)*(.6+.8*d2.r)); vec3 rock=uRock*(.35+1.15*mix(d3.b,texture2D(uDetail,vW.zy*.21+p.x*.1).b,.5*nearK));
          float mg=smoothstep(.12,.42,sp.a+(n3-.5)*.5+.1); vec3 c=mix(mix(dirt*.95+grass*.12,grass,.55),grass,mg); gH=gd*.5; gRough=1.;
          float md=smoothstep(.34,.62,sp.r+(n3-.5)*.55); c=mix(c,dirt,md); gH=mix(gH,d1.g*.6,md);
          float ms=smoothstep(.30,.66,sp.g+(n3-.5)*.3); c=mix(c,sand,ms); gH=mix(gH,d1.a*.35,ms);
          float mr=max(smoothstep(.80,.68,gUp+(d2.b-.5)*.16)${far ? '' : ''},smoothstep(.35,.6,sp.b+(d2.b-.5)*.4)); c=mix(c,rock,mr); gH=mix(gH,d3.b*1.6,mr);
          float shore=smoothstep(.75,.05,vW.y+(n2-.5)*.4)*step(vW.y,1.2); c*=1.-.42*shore; gRough=mix(1.,.55,shore*ms);
          c*=.86+.28*n2; diffuseColor.rgb=c; }`,
        rough: 'roughnessFactor=mix(gRough,.55,uWet*.7);', normal: 'normal=bump(normal,-vViewPosition,gH*(1.-.75*uSnow*step(uSnowLine,vW.y)),.10*smoothstep(130.,20.,length(vViewPosition)));'
      });
      World.tmat = mk(false); World.fmat = mk(true);
    }
    U.uFar.value.set(...(this.def.far || [0, 0, 0, 1])); U.uHasSea.value = this.def.sea ? 1 : 0;
    this.chunks = []; const C = 200, n = WORLD / C; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.chunks.push({ x0: i * C / CELL, z0: j * C / CELL, cx: (i + .5) * C - WORLD / 2, cz: (j + .5) * C - WORLD / 2, lod: [], cur: -1 });
    // far land beyond the riding area
    const far = this.farGeo(); this.farMesh = new THREE.Mesh(far, World.fmat); this.farMesh.frustumCulled = false; this.group.add(this.farMesh);
  }
  chunkGeo(c, step) {
    const N = 100 / step, H = this.H, w = N + 3, P = new Float32Array(w * w * 3), Q = new Float32Array(w * w * 3), I = [], half = WORLD / 2;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const ii = clamp(i - 1, 0, N), jj = clamp(j - 1, 0, N), gx = c.x0 + ii * step, gz = c.z0 + jj * step, o = gz * HN + gx, k = (j * w + i) * 3, sk = i === 0 || j === 0 || i === w - 1 || j === w - 1; P[k] = gx * CELL - half; P[k + 2] = gz * CELL - half; P[k + 1] = H[o] - (sk ? 2 + step * 1.2 : 0);
      const e = Math.max(1, step >> 1), a = H[o - (gx >= e ? e : 0)], b = H[o + (gx < HN - e ? e : 0)], d = H[o - (gz >= e ? e * HN : 0)], f = H[o + (gz < HN - e ? e * HN : 0)], nx = (a - b) / (2 * e * CELL), nz = (d - f) / (2 * e * CELL), l = Math.hypot(nx, 1, nz); Q[k] = nx / l; Q[k + 1] = 1 / l; Q[k + 2] = nz / l; }
    for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; I.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  farGeo() {
    const xs = []; for (let a = 760; a < 4300; a *= 1.13) xs.push(a); const L = [...xs.slice().reverse().map(a => -a)]; for (let a = -720; a <= 720; a += 40) L.push(a); L.push(...xs); const n = L.length, P = [], I = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = L[i], z = L[j], e = Math.max(Math.abs(x), Math.abs(z)); P.push(x, (e < 801 ? this.terrain(x, z) - 1.6 : this.base(x, z)) - (e < 801 ? 0 : .0), z); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { if (Math.max(Math.abs(L[i]), Math.abs(L[i + 1])) < 765 && Math.max(Math.abs(L[j]), Math.abs(L[j + 1])) < 765) continue; const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  updateChunks(cx, cz, all) {
    let built = 0; for (const c of this.chunks) { const d = Math.max(Math.abs(cx - c.cx), Math.abs(cz - c.cz)) - 100; let l = d < 90 ? 0 : d < 330 ? 1 : 2; if (!c.lod[l]) { if (built > 0 && !all && c.cur >= 0) continue; built++; const m = new THREE.Mesh(this.chunkGeo(c, [1, 2, 5][l]), World.tmat); m.receiveShadow = l < 2; m.matrixAutoUpdate = false; this.group.add(m); c.lod[l] = m; } if (c.cur !== l) { if (c.cur >= 0) c.lod[c.cur].visible = false; c.lod[l].visible = true; c.cur = l; } }
  }
  dispose() { this.group.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.scene.remove(this.group); this.group = new THREE.Group(); this.scene.add(this.group); this.chunks = []; this.decks = []; this.scatter = null; }
}

// ---------------------------------------------------------------------------- water
function makeWater() {
  const P = [0, 0, 0], I = [], A = 120, R = []; for (let r = 1.2; r < 4300; r *= 1.062) R.push(r + 0); R.forEach(r => { for (let a = 0; a < A; a++) P.push(Math.cos(a / A * TAU) * r, 0, Math.sin(a / A * TAU) * r); });
  for (let a = 0; a < A; a++) I.push(0, 1 + (a + 1) % A, 1 + a); for (let k = 0; k < R.length - 1; k++) for (let a = 0; a < A; a++) { const p = 1 + k * A + a, q = 1 + k * A + (a + 1) % A; I.push(p, q, p + A, q, q + A, p + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, uSea: { value: 0 }, uDeep: { value: col(0x0b3a4a) }, uShal: { value: col(0x3f8f86) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, fog: true, transparent: true, depthWrite: false,
    vertexShader: `${GLSL_COMMON}${GLSL_HEIGHT} uniform float uSea; varying vec3 vW; varying float vD; varying float vCr; #include <fog_pars_vertex>
      void main(){ vec3 w=(modelMatrix*vec4(position,1.)).xyz; float e=max(abs(w.x),abs(w.z)); float d=e<${(WORLD / 2 - 2).toFixed(1)}? -hAt(w.xz) : 8.; vD=d; vCr=0.;
        if(uSea>.5){ float t=uTime; float am=smoothstep(.2,3.,d)*smoothstep(700.,60.,length(position.xz))*(.7+uWind.z*.8); float a=sin(w.x*.11+t*.95+sin(w.z*.03)*1.5)*.34+sin(w.x*.07+w.z*.09+t*.8)*.22+sin(w.z*.21-w.x*.16+t*1.5)*.10; w.y+=a*am; vCr=a*am;
          float sw=smoothstep(3.4,1.6,d)*smoothstep(-.1,.9,d); float ph=w.x*.16+t*.75+texture2D(uNoise,w.zz*.004+.1).r*5.; w.y+=pow(max(0.,sin(ph)),5.)*.75*sw; vCr+=pow(max(0.,sin(ph)),5.)*sw; w.y+=sin(t*.55)*.07; }
        vW=w; vec4 mvPosition=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mvPosition; #include <fog_vertex> }`.replace(/(#include <\w+>)/g, '\n$1\n'),
    fragmentShader: `${GLSL_COMMON}${GLSL_SNOW} uniform vec3 uHor,uZen,uDeep,uShal; uniform float uSea; varying vec3 vW; varying float vD; varying float vCr;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); vec2 p=vW.xz; float t=uTime; vec2 wd=uWind.xy;
        vec2 a=texture2D(uNoise,p*.045+wd*t*.018).rg-.5,b=texture2D(uNoise,p*.11-wd.yx*t*.03+.4).rg-.5,c=texture2D(uNoise,p*.017+wd*t*.008).rg-.5; vec2 r=a*.5+b*.35*smoothstep(160.,10.,dist)+c*.6; float k=mix(.30,.62,uSea)*(.6+.6*uWind.z); vec3 N=normalize(vec3(r.x*k,1.,r.y*k));
        float dI=length(p-uHorse.xz); 
        float depth=max(vD+(vW.y),0.); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=abs(R.y);
        vec3 sky=mix(uHor,uZen,pow(clamp(R.y,0.,1.),.55)); vec3 body=mix(uShal,uDeep,1.-exp(-depth*.42)); float light=dot(uSunCol,vec3(.3))*max(uSunDir.y,.0)+.10; body*=light*1.1*mix(vec3(1.),uHor*1.5,.35);
        vec3 H=normalize(uSunDir+V); float sp=pow(max(dot(N,H),0.),420.)*7.+pow(max(dot(N,H),0.),60.)*.18; vec3 colr=mix(body,sky,F*.9)+uSunCol*sp*step(0.,uSunDir.y)*(1.-uCover*.7);
        float n=texture2D(uNoise,p*.09+wd*t*.02).g,n2=texture2D(uNoise,p*.35-t*.03).g; float foam=0.;
        if(uSea>.5){ float ed=smoothstep(.55,.0,depth)*smoothstep(.35,.6,n*.6+n2*.55); foam=ed+smoothstep(.45,.95,vCr)*smoothstep(3.6,.6,vD)*smoothstep(.3,.55,n2)*.9+smoothstep(.52,.9,vCr)*smoothstep(3.,5.,vD)*smoothstep(.5,.62,n2)*.55; foam+=smoothstep(1.6,.2,depth)*smoothstep(.5,.62,n)*.5; } else foam=smoothstep(.16,.0,depth)*smoothstep(.42,.6,n2)*.45;
        colr=mix(colr,vec3(.93,.96,.97)*(light*.85+.08),clamp(foam,0.,.92)); float al=clamp(smoothstep(0.,.28,depth)*.55+depth*.35,0.,.97); al=max(max(al,F),foam*.9)*smoothstep(-.02,.04,depth);
        if(uIce>.01){ float cr=texture2D(uNoise,p*.055).b, c2=texture2D(uNoise,p*.17+.2).b; float fr=texture2D(uNoise,p*.02).r; vec3 ic=mix(vec3(.38,.55,.66),vec3(.66,.79,.87),fr); ic=mix(vec3(.88,.94,.98),ic,smoothstep(.0,.06,cr)*.75+.25); ic=mix(ic,vec3(.86,.93,.97),(1.-smoothstep(.0,.05,c2))*.4); float sn=smoothstep(.46,.62,fr+(n2-.5)*.3); ic=mix(ic,vec3(.93,.95,.98),sn*.8); vec3 ir=mix(uHor,uZen,pow(clamp(V.y,0.,1.),.6)); vec3 o=ic*(light*.95+.05)+ir*(.05+.6*pow(1.-V.y,4.))*(1.-sn*.7)*.6+uSunCol*pow(max(dot(normalize(vec3(r.x*.06,1.,r.y*.06)),H),0.),300.)*2.*(1.-sn); colr=mix(colr,o,uIce); al=mix(al,smoothstep(-.02,.05,depth),uIce); }
        colr*=mix(cloudShade(p),1.,.4); gl_FragColor=vec4(colr,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const w = new THREE.Mesh(g, m); w.frustumCulled = false; w.renderOrder = 2; return w;
}
// ---------------------------------------------------------------------------- sky
function makeSky() {
  const u = { ...U, uStars: { value: 0 }, uMoon: { value: v3(0, 1, 0) }, uSunI: { value: 1 }, uFlash: { value: 0 }, uGlow: { value: col(0xffb070) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `${GLSL_COMMON} uniform vec3 uHor,uZen,uMoon,uGlow; uniform float uStars,uSunI,uFlash,uDark; varying vec3 vD;
      float cl(vec2 p){ float t=uTime; vec2 w=uWind.xy*t*.0016; float a=texture2D(uNoise,p*.055+w).r, b=texture2D(uNoise,p*.17+w*1.7+.3).r, c=texture2D(uNoise,p*.52+w*2.4).g, d=texture2D(uNoise,p*1.4+w*3.).g; return a*.52+b*.27+c*.14+d*.07; }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(y,.52)); float s=max(dot(d,uSunDir),0.);
        c+=uGlow*(pow(s,5.)*.28+pow(s,40.)*.35)*uSunI*(1.-.75*uCover*uDark); 
        if(uStars>.01&&d.y>0.){ vec2 q=d.xz/(1.+d.y)*2.2; vec4 st=texture2D(uNoise,q*3.1); vec2 g=fract(q*95.)-.5; vec2 id=floor(q*95.); float h=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5); float tw=.6+.4*sin(uTime*2.+h*90.); c+=vec3(.8,.88,1.)*step(.965,h)*smoothstep(.22*h,.0,length(g))*tw*uStars*smoothstep(0.,.2,d.y)*1.2; c+=vec3(.10,.12,.2)*smoothstep(.45,.75,texture2D(uNoise,q*.4+.2).r)*uStars*.35;
          float mo=dot(d,uMoon); c+=vec3(.95,.97,1.)*smoothstep(.99955,.99968,mo)*(.75+.5*texture2D(uNoise,d.xy*9.).r)*1.6*uStars+vec3(.3,.4,.6)*pow(max(mo,0.),300.)*.5*uStars; }
        c+=uSunCol*smoothstep(.99965,.99985,s)*6.*uSunI*(1.-uCover*.9);
        if(d.y>-.02){ vec2 p=d.xz/(d.y+.16)*2.4; float n=cl(p), th=mix(.66,.34,uCover); float k=smoothstep(th,th+.17,n); vec2 off=normalize(uSunDir.xz+.001)*.35; float n2=cl(p+off); float lit=clamp(.55+(n-n2)*3.2,0.,1.); float dens=smoothstep(th,th+.34,n);
          vec3 day=mix(uHor*.62+uZen*.12,uSunCol*.30+uHor*.62,lit); day=mix(day,uHor*.34,uDark*(.45+.55*dens)); day+=uGlow*pow(s,8.)*(1.-dens)*.8*uSunI; day+=vec3(.75,.8,1.)*uFlash*(.3+dens); c=mix(c,day,k*(.94-.2*(1.-dens))*smoothstep(-.02,.13,d.y)); }
        c=mix(c,uHor,smoothstep(.09,-.02,d.y)); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 24), m); s.frustumCulled = false; s.renderOrder = -1; return s;
}
// ---------------------------------------------------------------------------- grass and flowers
// Blades live in a wrapping field around the camera, placed entirely on the GPU.
function bladeField(count, tile, o) {
  const g = new THREE.InstancedBufferGeometry(), src = o.geo; g.setIndex(src.index); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const a = new Float32Array(count * 4), r = RNG(o.seed || 3); for (let i = 0; i < count; i++) { a[i * 4] = r(); a[i * 4 + 1] = r(); a[i * 4 + 2] = r() * TAU; a[i * 4 + 3] = r(); } g.setAttribute('ins', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = count;
  const m = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
    cloud: true, uniforms: { uCam: U.uCam || (U.uCam = { value: v3() }) },
    vHead: `attribute vec4 ins; attribute vec3 tint; varying vec3 vT; varying float vK; uniform vec3 uCam; uniform float uGrass,uFlower; ${GLSL_HEIGHT} ${GLSL_GROUND} vec3 gW; float gS;`,
    vNormal: `{ float T=${tile.toFixed(1)}; vec2 w=(ins.xy+floor(uCam.xz/T-ins.xy+.5))*T; float d=distance(w,uCam.xz); vec4 sp=splatAt(w); float up=1.; gS=smoothstep(T*.5,T*.36,d)*${o.near ? `smoothstep(${o.near.toFixed(1)},${(o.near * 1.35).toFixed(1)},d)` : '1.'};
      float cl=texture2D(uNoise,w*.021).g, cl2=texture2D(uNoise,w*.007+.4).r; ${o.flower ? `gS*=step(ins.w,uFlower*sp.a*smoothstep(.46,.66,cl*.6+cl2*.5)*1.3);` : `gS*=smoothstep(ins.w*.75,ins.w*.75+.2,sp.a)*(.65+.6*cl)*uGrass;`} if(max(abs(w.x),abs(w.y))>${WORLD / 2 - 3}.) gS=0.; gW=vec3(w.x,hAt(w),w.y); if(gW.y<.12) gS=0.; objectNormal=vec3(0.,1.,0.); }`,
    vert: `{ float c=cos(ins.z),s=sin(ins.z); float hy=position.y; vec3 q=position*(.75+.55*fract(ins.w*7.3))*gS; q.xz=mat2(c,s,-s,c)*q.xz; float bend=hy*hy*${(o.bend || 1).toFixed(2)};
      float gust=texture2D(uNoise,gW.xz*.012-uWind.xy*uTime*.05).r; vec2 sway=uWind.xy*(.10+uWind.z*(.25+1.3*gust*gust))*bend+vec2(sin(uTime*2.7+gW.x*1.3),cos(uTime*2.3+gW.z*1.1))*.05*bend*(.4+uWind.z); q.xz+=sway*gS; q.y-=dot(sway,sway)*.35*gS;
      vec2 hd=gW.xz-uHorse.xz; float hl=length(hd); float ps=smoothstep(.9,.25,hl)*step(abs(uHorse.y-gW.y),.5); q.xz+=normalize(hd+.001)*ps*bend*.5*gS; q.y*=1.-ps*.6;
      transformed=gW+q; vK=hy; ${o.flower ? `vec3 fc=ins.w<.02?vec3(1.):vec3(1.); float hh=fract(ins.w*91.7+cl0(gW.xz)); fc=hh<.28?vec3(.95,.93,.88):hh<.5?vec3(.93,.70,.09):hh<.68?vec3(.78,.10,.09):hh<.84?vec3(.42,.25,.72):vec3(.86,.38,.58); vT=mix(vec3(.16,.27,.07),fc,step(.5,tint.r));` : `vT=mix(grassTint(gW.xz)*.62,grassTint(gW.xz)*vec3(1.32,1.26,1.15)+vec3(.02,.018,.004),clamp(hy*${(o.tip || 1.8).toFixed(2)},0.,1.))*(.82+.36*fract(ins.w*31.));`}
      { float sn=clamp(uSnow*smoothstep(-14.,14.,gW.y-uSnowLine)*1.3,0.,1.); vT=mix(vT,vec3(.84,.88,.94),sn*.75); transformed.y-=sn*hy*gS*.45*${o.flower ? '1.6' : '1.'}; } }`.replace(/cl0\(gW\.xz\)/, 'texture2D(uNoise,gW.xz*.013).r*3.'),
    fHead: 'varying vec3 vT; varying float vK;', normal: 'normal=normalize(vNormal);', color: 'diffuseColor.rgb=vT*(1.-.25*uWet);', final: 'outgoingLight+=diffuseColor.rgb*uSunCol*.16*pow(max(dot(normalize(vW-cameraPosition),uSunDir),0.),3.)*clamp(vK*2.,0.,1.);'
  });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.receiveShadow = true; return me;
}
function tuftGeo(blades, h, w, spread, seed) {
  const r = RNG(seed), P = [], T = [], I = []; for (let b = 0; b < blades; b++) { const a = r() * TAU, d = Math.sqrt(r()) * spread, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * TAU, H = h * r.range(.6, 1.15), W = w * r.range(.7, 1.2), lx = Math.cos(f + 1.57) * H * r.range(.05, .45), lz = Math.sin(f + 1.57) * H * r.range(.05, .45), cx = Math.cos(f) * W, cz = Math.sin(f) * W, o = P.length / 3;
    P.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x - cx * .8 + lx * .3, H * .55, z - cz * .8 + lz * .3, x + cx * .8 + lx * .3, H * .55, z + cz * .8 + lz * .3, x + lx, H, z + lz); for (let i = 0; i < 5; i++) T.push(0, 0, 0); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); return g;
}
function flowerGeo() {
  const P = [], T = [], I = [], add = (v, t) => { P.push(...v); T.push(t, t, t); return P.length / 3 - 1; }; const r = RNG(8);
  for (let k = 0; k < 3; k++) { const x = r.range(-.22, .22), z = r.range(-.22, .22), h = r.range(.26, .46), a = add([x - .005, 0, z], 0), b = add([x + .005, 0, z], 0), c = add([x, h, z], 0); I.push(a, b, c); const m = add([x, h - .008, z], 1); let p0 = -1, first; for (let i = 0; i < 10; i++) { const q = i / 10 * TAU, R = i % 2 ? .020 : .048, v = add([x + Math.cos(q) * R, h + (i % 2 ? .002 : .02), z + Math.sin(q) * R], 1); if (p0 >= 0) I.push(m, p0, v); else first = v; p0 = v; } I.push(m, p0, first); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); return g;
}
