// ============================================================================
//  CREATURES. Bodies are described as muscles (soft blended shapes), turned
//  into one smooth skin with surface nets, then bound to a skeleton.
// ============================================================================
class Sculpt {
  constructor() { this.p = []; }
  add(o) { this.p.push(o); if (o.side) { const m = { ...o, side: 0 }; for (const k of ['a', 'b', 'c']) if (o[k]) m[k] = [-o[k][0], o[k][1], o[k][2]]; if (Array.isArray(o.bone)) m.bone = o.bone.map(b => b.replace('_L', '_R')); else m.bone = o.bone.replace('_L', '_R'); this.p.push(m); } return this; }
  // capsule with two radii: a -> b
  cone(a, b, ra, rb, bone, k = .06, o = {}) { return this.add({ t: 0, a, b, ra, rb, bone, k, side: 0, ...o }); }
  // ellipsoid
  ell(c, r, bone, k = .06, o = {}) { return this.add({ t: 1, c, r, bone, k, side: 0, ...o }); }
  compile(boneIndex) {
    this.c = this.p.map(o => {
      const bones = (Array.isArray(o.bone) ? o.bone : [o.bone]).map(b => boneIndex[b]);
      const q = { t: o.t, k: o.k, sub: !!o.sub, tau: o.tau || .02, bones, tag: o.tag || 0, floor: o.floor, sx: o.sx || 1, rx: o.rx || 0, cr: Math.cos(o.rx || 0), sr: Math.sin(o.rx || 0) };
      if (o.t === 0) { q.a = o.a; q.d = [(o.b[0] - o.a[0]), o.b[1] - o.a[1], o.b[2] - o.a[2]]; q.dd = q.d[0] ** 2 + q.d[1] ** 2 + q.d[2] ** 2; q.ra = o.ra; q.rb = o.rb; }
      else { q.a = o.c; q.r = o.r; }
      return q;
    });
  }
  prim(q, x, y, z) {
    let px = (x - q.a[0]) / q.sx, py = y - q.a[1], pz = z - q.a[2], d;
    if (q.t === 0) {
      const t = clamp((px * q.d[0] + py * q.d[1] + pz * q.d[2]) / q.dd); px -= q.d[0] * t; py -= q.d[1] * t; pz -= q.d[2] * t;
      d = (Math.sqrt(px * px + py * py + pz * pz) - (q.ra + (q.rb - q.ra) * t)) * Math.min(1, q.sx);
    } else {
      if (q.rx) { const yy = py * q.cr + pz * q.sr; pz = -py * q.sr + pz * q.cr; py = yy; }
      const ax = px / q.r[0], ay = py / q.r[1], az = pz / q.r[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az);
      if (k0 < 1e-4) return -Math.min(...q.r);
      const bx = ax / q.r[0], by = ay / q.r[1], bz = az / q.r[2]; d = k0 * (k0 - 1) / Math.sqrt(bx * bx + by * by + bz * bz);
    }
    if (q.floor !== undefined) d = Math.max(d, q.floor - y);
    return d;
  }
  eval(x, y, z, list) {
    let d = 9;
    for (let i = 0; i < list.length; i++) {
      const q = list[i], e = this.prim(q, x, y, z), k = q.k;
      if (q.sub) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * .25; }
      else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; }
    }
    return d;
  }
}
// Extract a mesh from any distance function made of a Sculpt (optionally cut by "shape")
function surfaceNets(sc, min, max, h, shape) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n, B = 6;
  const F = new Float32Array(nx * ny * nz).fill(1), bx = Math.ceil(nx / B), by = Math.ceil(ny / B), bz = Math.ceil(nz / B), lists = new Array(bx * by * bz);
  const half = B * h * .5 * 1.75, all = sc.c, f = shape ? (x, y, z, l) => shape(sc.eval(x, y, z, l), x, y, z) : (x, y, z, l) => sc.eval(x, y, z, l);
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    const cx = min[0] + (i + .5) * B * h, cy = min[1] + (j + .5) * B * h, cz = min[2] + (k + .5) * B * h, l = [];
    for (const q of all) if (sc.prim(q, cx, cy, cz) < half * 1.3 + q.k + .03) l.push(q);
    if (!l.length) continue;
    const dc = f(cx, cy, cz, l); lists[(k * by + j) * bx + i] = l;
    const skip = Math.abs(dc) > half * 1.9 + .03;
    for (let z = k * B; z < Math.min(nz, (k + 1) * B); z++) for (let y = j * B; y < Math.min(ny, (j + 1) * B); y++) for (let x = i * B; x < Math.min(nx, (i + 1) * B); x++)
      F[(z * ny + y) * nx + x] = skip ? dc : f(min[0] + x * h, min[1] + y * h, min[2] + z * h, l);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], sy = nx, sz = nx * ny;
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const c = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = z * sz + y * sy + x; let m = 0;
    for (let q = 0; q < 8; q++) { c[q] = F[o + (q & 1) + (q >> 1 & 1) * sy + (q >> 2) * sz]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let X = 0, Y = 0, Z = 0, k = 0;
    for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const t = c[a] / (c[a] - c[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; k++; }
    vid[o] = P.length / 3; P.push(min[0] + (x + X / k) * h, min[1] + (y + Y / k) * h, min[2] + (z + Z / k) * h);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const o = z * sz + y * sy + x, s = F[o] < 0;
    if (s !== F[o + 1] < 0) quad(vid[o - sy - sz], vid[o - sz], vid[o], vid[o - sy], s);
    if (s !== F[o + sy] < 0) quad(vid[o - 1 - sz], vid[o - 1], vid[o], vid[o - sz], s);
    if (s !== F[o + sz] < 0) quad(vid[o - 1 - sy], vid[o - sy], vid[o], vid[o - 1], s);
  }
  const N = new Float32Array(P.length), L = [], e = .006;
  for (let i = 0; i < P.length; i += 3) {
    let x = P[i], y = P[i + 1], z = P[i + 2];
    const l = lists[(Math.min(bz - 1, Math.floor((z - min[2]) / h / B)) * by + Math.min(by - 1, Math.floor((y - min[1]) / h / B))) * bx + Math.min(bx - 1, Math.floor((x - min[0]) / h / B))] || all;
    let gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 2; it++) {
      gx = f(x + e, y, z, l) - f(x - e, y, z, l); gy = f(x, y + e, z, l) - f(x, y - e, z, l); gz = f(x, y, z + e, l) - f(x, y, z - e, l);
      const g = Math.hypot(gx, gy, gz) || 1; gx /= g; gy /= g; gz /= g;
      if (it === 0) { const d = clamp(f(x, y, z, l), -h * .6, h * .6); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = gx; N[i + 1] = gy; N[i + 2] = gz; L.push(l);
  }
  return { P: new Float32Array(P), N, I: new Uint32Array(I), L };
}
// bind a mesh to bones: every muscle pulls the skin near it, then weights are relaxed
function skin(sc, m, nb, iters = 6, tagAttr = false) {
  const nv = m.P.length / 3; let W = new Float32Array(nv * nb), T = tagAttr ? new Float32Array(nv) : null;
  for (let i = 0; i < nv; i++) {
    const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], l = m.L[i]; let mn = 9, ds = [], s = 0;
    for (const q of l) { const d = q.sub ? 9 : sc.prim(q, x, y, z); ds.push(d); if (d < mn) { mn = d; if (T) T[i] = q.tag; } }
    l.forEach((q, j) => { if (q.sub) return; const w = Math.exp(-(ds[j] - mn) / q.tau); for (const b of q.bones) { W[i * nb + b] += w / q.bones.length; } s += w; });
    for (let b = 0; b < nb; b++) W[i * nb + b] /= s;
  }
  const E = m.I;
  for (let it = 0; it < iters; it++) {
    const A = W.slice(), C = new Float32Array(nv).fill(1);
    for (let t = 0; t < E.length; t += 3) for (let k = 0; k < 3; k++) { const a = E[t + k], b = E[t + (k + 1) % 3]; C[a]++; C[b]++; for (let j = 0; j < nb; j++) { A[a * nb + j] += W[b * nb + j]; A[b * nb + j] += W[a * nb + j]; } }
    for (let i = 0; i < nv; i++) for (let j = 0; j < nb; j++) A[i * nb + j] /= C[i];
    W = A;
  }
  const SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    const best = [0, 0, 0, 0], bw = [0, 0, 0, 0];
    for (let b = 0; b < nb; b++) { const w = W[i * nb + b]; if (w > bw[3]) { let k = 3; while (k > 0 && w > bw[k - 1]) { bw[k] = bw[k - 1]; best[k] = best[k - 1]; k--; } bw[k] = w; best[k] = b; } }
    const s = bw[0] + bw[1] + bw[2] + bw[3] || 1; for (let k = 0; k < 4; k++) { SI[i * 4 + k] = best[k]; SW[i * 4 + k] = bw[k] / s; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  g.setAttribute('rest', new THREE.BufferAttribute(m.P.slice(), 3));
  if (T) g.setAttribute('tag', new THREE.BufferAttribute(T, 1));
  g.setIndex(new THREE.BufferAttribute(m.I, 1));
  return g;
}
function makeSkeleton(defs) {              // defs: [name, parent, [x,y,z]] in rest space
  const bones = [], idx = {}, pos = {};
  for (const [name, parent, p] of defs) {
    const b = new THREE.Bone(); b.name = name; idx[name] = bones.length; pos[name] = p;
    if (parent) { const q = pos[parent]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); bones[idx[parent]].add(b); } else b.position.set(...p);
    b.userData.rest = b.position.clone(); bones.push(b);
  }
  bones[0].updateMatrixWorld(true);
  return { bones, idx, pos, skeleton: new THREE.Skeleton(bones) };
}
