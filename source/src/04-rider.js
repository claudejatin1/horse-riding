// ============================================================================
//  THE RIDER: one body, driven by targets (pelvis, hands, feet) so that
//  riding, walking, mounting, feeding and brushing all blend together
// ============================================================================
const RIDER_BONES = [['pelvis', null, [0, .96, 0]], ['spine', 'pelvis', [0, 1.08, -.005]], ['chest', 'spine', [0, 1.24, -.005]], ['neck', 'chest', [0, 1.46, -.01]], ['head', 'neck', [0, 1.545, .005]]];
for (const [s, x] of [['_L', 1], ['_R', -1]]) RIDER_BONES.push(['up' + s, 'chest', [.165 * x, 1.40, -.01]], ['lo' + s, 'up' + s, [.225 * x, 1.13, -.015]], ['ha' + s, 'lo' + s, [.255 * x, .89, .02]], ['th' + s, 'pelvis', [.09 * x, .92, 0]], ['sh' + s, 'th' + s, [.10 * x, .50, .012]], ['ft' + s, 'sh' + s, [.10 * x, .085, -.02]]);
class Rider {
  constructor(scene) {
    const sk = this.sk = makeSkeleton(RIDER_BONES), s = new Sculpt(), T = o => ({ side: 1, ...o }); this.b = {}; sk.bones.forEach(b => this.b[b.name] = b);
    // tags: 1 skin 2 jacket 3 breeches 4 boots 5 helmet 6 gloves 7 hair 8 shirt 9 buttons/trim
    s.ell([0, .97, -.005], [.155, .11, .115], 'pelvis', .05, { tag: 3, tau: .05 }).ell([.07, .93, -.055], [.085, .09, .08], 'pelvis', .05, T({ tag: 3, tau: .05 })).cone([0, 1.06, 0], [0, 1.22, .0], .115, .125, 'spine', .07, { tag: 2, sx: 1.12, tau: .05 })
      .ell([0, 1.30, .005], [.155, .15, .115], 'chest', .06, { tag: 2, tau: .05 }).ell([.075, 1.31, .055], [.07, .08, .06], 'chest', .05, T({ tag: 2 })).cone([.03, 1.44, -.015], [.15, 1.405, -.012], .05, .058, 'chest', .05, T({ tag: 2, tau: .04 })).cone([0, 1.42, -.01], [0, 1.475, -.005], .062, .056, 'chest', .02, { tag: 9 })
      .ell([0, 1.03, -.01], [.150, .045, .118], 'pelvis', .015, { tag: 4, tau: .05 }).cone([0, 1.45, -.005], [0, 1.56, .01], .046, .046, 'neck', .02, { tag: 1 })
      .ell([0, 1.635, .012], [.072, .10, .088], 'head', .02, { tag: 1 }).ell([0, 1.575, .045], [.048, .042, .05], 'head', .04, { tag: 1 }).cone([0, 1.645, .096], [0, 1.622, .112], .009, .013, 'head', .015, { tag: 1 }).ell([.074, 1.63, .0], [.012, .026, .018], 'head', .01, T({ tag: 1 })).ell([0, 1.594, .092], [.022, .008, .010], 'head', .008, { tag: 10 })
      .ell([.029, 1.648, .090], [.015, .012, .010], 'head', .008, T({ sub: 1 })).ell([0, 1.600, -.055], [.066, .08, .05], 'head', .02, { tag: 7 }).cone([0, 1.585, -.10], [0, 1.44, -.125], .030, .020, 'head', .03, { tag: 7 }).cone([0, 1.44, -.125], [0, 1.34, -.115], .022, .008, 'neck', .02, { tag: 7 })
      .ell([0, 1.690, -.004], [.095, .083, .116], 'head', .006, { tag: 5 }).ell([0, 1.672, .105], [.070, .010, .060], 'head', .012, { tag: 5 }).cone([.072, 1.65, .02], [.035, 1.545, .05], .006, .006, 'head', .004, T({ tag: 4 })).ell([0, 1.773, -.004], [.014, .006, .014], 'head', .004, { tag: 9 })
      .cone([.165, 1.40, -.01], [.223, 1.14, -.015], .056, .043, 'up_L', .04, T({ tag: 2, tau: .035 })).cone([.225, 1.13, -.015], [.25, .93, .013], .043, .032, 'lo_L', .02, T({ tag: 2, tau: .025 })).cone([.252, .912, .017], [.254, .895, .02], .031, .029, 'ha_L', .006, T({ tag: 6 }))
      .ell([.255, .85, .03], [.021, .045, .037], 'ha_L', .02, T({ tag: 6 })).cone([.250, .83, .045], [.236, .795, .055], .017, .013, 'ha_L', .015, T({ tag: 6 })).cone([.246, .86, .055], [.232, .825, .078], .013, .011, 'ha_L', .012, T({ tag: 6 }))
      .cone([.088, .90, 0], [.10, .53, .015], .090, .058, 'th_L', .05, T({ tag: 3, tau: .045 })).ell([.10, .51, .022], [.055, .06, .055], ['th_L', 'sh_L'], .03, T({ tag: 3, tau: .03 })).cone([.10, .465, .008], [.10, .33, -.012], .057, .060, 'sh_L', .012, T({ tag: 4 })).cone([.10, .33, -.012], [.10, .10, -.018], .060, .040, 'sh_L', .03, T({ tag: 4 }))
      .cone([.10, .062, -.03], [.103, .045, .10], .043, .036, 'ft_L', .04, T({ tag: 4, floor: .006 })).ell([.104, .04, .13], [.038, .032, .055], 'ft_L', .03, T({ tag: 4, floor: .006 })).ell([.10, .02, -.045], [.034, .022, .036], 'ft_L', .004, T({ tag: 4, floor: .0 }));
    if (!Rider.base) { s.compile(sk.idx); Rider.base = skin(s, surfaceNets(s, [-.32, -.01, -.19], [.32, 1.80, .22], .0115), sk.bones.length, 2, true); } const g = this.geo = Rider.base.clone();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    this.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), { cloud: true, vHead: 'attribute float tag; varying float vTag; attribute vec3 rest; varying vec3 vR;', vert: 'vTag=tag; vR=rest;', fHead: 'varying float vTag; varying vec3 vR;', color: 'diffuseColor.rgb*=.86+.28*texture2D(uNoise,vR.xy*9.+vR.z*5.).a;', rough: 'if(vTag>3.5&&vTag<5.5) roughnessFactor=.38;' });
    this.mesh = new THREE.SkinnedMesh(g, this.mat); this.group = new THREE.Group(); this.group.add(sk.bones[0], this.mesh); this.mesh.bind(sk.skeleton, new THREE.Matrix4()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; scene.add(this.group);
    for (const x of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0098, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe8e4de, roughness: .2 })), i = new THREE.Mesh(new THREE.SphereGeometry(.0056, 8, 8), new THREE.MeshStandardMaterial({ color: 0x24160d, roughness: .15 })); i.position.z = .0062; e.add(i); e.position.set(.029 * x, 1.648 - 1.545, .079 - .005); this.b.head.add(e); }
    this.setColors('navy'); this.t = 0; this.phase = 0; this.m = 0; this.seatY = 0; this.lean = 0; this.pos = v3(); this.yaw = 0; this.speed = 0;
    this.W = { pel: v3(), q: new THREE.Quaternion(), fL: v3(), fR: v3(), hL: v3(), hR: v3(), lean: 0 }; this.R = { pel: v3(), q: new THREE.Quaternion(), fL: v3(), fR: v3(), hL: v3(), hR: v3(), lean: 0 }; this.X = { pel: v3(), q: new THREE.Quaternion(), fL: v3(), fR: v3(), hL: v3(), hR: v3(), lean: 0 };
    // reins
    const rg = this.reinGeo = new THREE.BufferGeometry(), n = 14; this.rn = n; rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * n * 4 * 3), 3)); rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(2 * n * 4 * 3).fill(.577), 3)); const I = []; for (let k = 0; k < 2; k++) for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) { const a = (k * n + i) * 4 + j, b = (k * n + i) * 4 + (j + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); } rg.setIndex(I);
    this.reins = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x23120a, roughness: .55, side: THREE.DoubleSide })); this.reins.frustumCulled = false; this.reins.castShadow = true; scene.add(this.reins);
    // things to hold
    this.carrot = new THREE.Group(); const ca = new THREE.Mesh(new THREE.ConeGeometry(.017, .15, 8), new THREE.MeshStandardMaterial({ color: 0xe06a1c, roughness: .6 })), lf = new THREE.Mesh(new THREE.ConeGeometry(.02, .07, 5), new THREE.MeshStandardMaterial({ color: 0x4d8a2a })); ca.rotation.x = PI / 2; ca.position.z = .09; lf.rotation.x = PI / 2; lf.position.z = 0; this.carrot.add(ca, lf); this.carrot.position.set(0, -.07, .04); this.b.ha_R.add(this.carrot); this.carrot.visible = false;
    this.brush = new THREE.Group(); const bb = new THREE.Mesh(new THREE.BoxGeometry(.07, .025, .15), new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: .5 })), br = new THREE.Mesh(new THREE.BoxGeometry(.06, .025, .14), new THREE.MeshStandardMaterial({ color: 0x1d1712, roughness: 1 })); br.position.y = -.024; this.brush.add(bb, br); this.brush.position.set(0, -.10, .02); this.brush.rotation.z = 0; this.b.ha_R.add(this.brush); this.brush.visible = false;
  }
  setColors(k) {
    const J = { navy: 0x1c2742, red: 0x8e1d22, green: 0x24402c, tan: 0xa7814f, black: 0x17171a }[k] || 0x1c2742; this.jacket = k;
    const P = [0, 0xc98e6d, J, 0xd9cfba, 0x20120b, 0x16161a, 0x2a1a12, 0x3f2413, 0xeeeeee, 0xe8e2d6, 0xa8564c].map(h => col(h)), t = this.geo.attributes.tag, c = this.geo.attributes.color; for (let i = 0; i < t.count; i++) { const q = P[Math.round(t.getX(i))] || P[2]; c.setXYZ(i, q.r, q.g, q.b); } c.needsUpdate = true;
  }
  // two-bone limb in 3D with a pole direction
  limb(a, b, c, target, pole, endQ) {
    const B = this.b, A = B[a], M = B[b], E = B[c], rp = this.sk.pos, r1 = _v.set(rp[b][0] - rp[a][0], rp[b][1] - rp[a][1], rp[b][2] - rp[a][2]).clone(), r2 = v3(rp[c][0] - rp[b][0], rp[c][1] - rp[b][1], rp[c][2] - rp[b][2]), L1 = r1.length(), L2 = r2.length();
    const o = A.getWorldPosition(v3()), d = target.clone().sub(o), dist = clamp(d.length(), Math.abs(L1 - L2) + .02, L1 + L2 - .002); d.normalize();
    const pn = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), ca = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca), mid = o.clone().addScaledVector(d, ca * L1).addScaledVector(pn, sa * L1), end = o.clone().addScaledVector(d, dist);
    const rest = a[0] === 'u' ? v3(0, 0, -1) : v3(0, 0, 1), fr = (dir, p) => { const y = dir.clone().normalize(), x = v3().crossVectors(y, p).normalize(), z = v3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    const q1 = fr(mid.clone().sub(o), pn).multiply(fr(r1, rest).invert()), q2 = fr(end.clone().sub(mid), pn).multiply(fr(r2, rest).invert()), pq = A.parent.getWorldQuaternion(new THREE.Quaternion());
    A.quaternion.copy(pq.invert().multiply(q1)); M.quaternion.copy(q1.clone().invert().multiply(q2)); if (endQ) E.quaternion.copy(q2.clone().invert().multiply(endQ)); else E.quaternion.identity(); A.updateMatrixWorld(true);
  }
  ridePose(h, dt, o) { // targets while in the saddle
    const root = h.b.root, sp = Math.abs(h.speed), S = h.breed.size, L = (x, y, z, out) => out.set(x, y - 1.28, z).applyMatrix4(root.matrixWorld), trot = clamp(1 - Math.abs(h.g - 2)) * clamp(sp), two = Math.max(smooth(3.3, 4, h.g), h.air ? 1 : 0), cant = clamp(1 - Math.abs(h.g - 3));
    const post = Math.max(0, Math.sin(TAU * (h.phase - .06))) * .085 * trot, wantLean = .06 + trot * .16 + two * .72 + cant * .14 - clamp(h.brake || 0) * .25 + (h.air ? clamp(h.vy * .05, -.35, .25) : 0); this.lean = damp(this.lean, wantLean, 6, dt); this.two = damp(this.two || 0, two, 6, dt);
    L(0, 1.655 + post + this.two * .12, .055 - this.two * .10 + post * .25, o.pel); const e = h.pitch * -.55, q = o.q; q.setFromEuler(new THREE.Euler(e, h.yaw + h.yawRate * .06, h.roll * .8 + h.b.root.rotation.z * .2, 'YXZ')); o.lean = this.lean + h.pitch * .35;
    h.stirrups[0].getWorldPosition(o.fL); h.stirrups[1].getWorldPosition(o.fR); const rp = (h.reach + h.graze) * .25; L(.06, 1.80 - rp * .2, .40 + rp + this.two * .10, o.hL); L(-.06, 1.80 - rp * .2, .40 + rp + this.two * .10, o.hR); if (h.patT > 0) { h.patT -= dt; L(-.12, 1.66 + .03 * Math.sin(this.t * 9), .62 + .05 * Math.sin(this.t * 4.5), o.hR); }
  }
  standPose(dt, o) { // targets while on foot
    const sp = this.speed, run = smooth(2, 3.6, Math.abs(sp)), mv = clamp(Math.abs(sp) / .7), L = lerp(1.35, 2.5, run); this.phase = mod1(this.phase + dt * sp / L); const s = Math.sin(this.yaw), c = Math.cos(this.yaw), P = this.pos, at = (x, y, z, out) => out.set(P.x + s * z + c * x, P.y + y, P.z + c * z - s * x), duty = lerp(.6, .36, run), ph = this.phase;
    at(0, .955 - .02 * mv - .04 * run + Math.cos(ph * 2 * TAU + 1.2) * .022 * mv + Math.sin(this.t * 1.6) * .003, 0, o.pel); o.q.setFromEuler(new THREE.Euler(0, this.yaw + Math.sin(ph * TAU) * .10 * mv, 0, 'YXZ')); o.lean = .02 + .06 * mv + .16 * run;
    for (const [k, x, off] of [['fL', .095, 0], ['fR', -.095, .5]]) { const p = mod1(ph + off), hl = L * duty / 2; let z, y = 0; if (p < duty) z = lerp(hl, -hl, p / duty); else { const q = (p - duty) / (1 - duty), e = q * q * (3 - 2 * q); z = lerp(-hl, hl, e); y = Math.sin(q * PI) * lerp(.10, .26, run); } at(x, .09 + y * mv, z * mv, o[k]); o[k].pitch = p < duty ? smooth(.6, 1, p / duty) * .5 * mv : .5 * mv * (1 - (p - duty) / (1 - duty)); if (this.groundAt) o[k].y += this.groundAt(o[k].x, o[k].z) - P.y; }
    const sw = Math.sin(ph * TAU + .3) * lerp(.20, .30, run) * mv; at(.27, .90 + run * .22 + Math.abs(sw) * .1, .06 - sw + run * .14, o.hL); at(-.27, .90 + run * .22 + Math.abs(sw) * .1, .06 + sw + run * .14, o.hR);
    if (this.handT) o.hR.lerp(this.handT, this.handK || 0); if (this.handT2) o.hL.lerp(this.handT2, this.handK || 0);
  }
  update(h, dt) { // m = 0 on foot, 1 in the saddle
    this.t += dt; const m = this.m, X = this.X, W = this.W, R = this.R; if (m < 1) this.standPose(dt, W); if (m > 0) this.ridePose(h, dt, R);
    if (m <= 0 || m >= 1) { const o = m >= 1 ? R : W; for (const k of ['pel', 'fL', 'fR', 'hL', 'hR']) { X[k].copy(o[k]); X[k].pitch = o[k].pitch || 0; } X.q.copy(o.q); X.lean = o.lean; }
    else { const e = smooth(.12, .85, m), up = Math.sin(e * PI), s = Math.sin(h.yaw), c = Math.cos(h.yaw);
      X.pel.lerpVectors(W.pel, R.pel, e); X.pel.y = lerp(W.pel.y, R.pel.y, smooth(.1, .6, m)) + up * .16; X.q.slerpQuaternions(W.q, R.q, smooth(.3, .9, m)); X.lean = lerp(W.lean, R.lean, e) + up * .75;
      X.fL.lerpVectors(W.fL, R.fL, smooth(0, .22, m)); const k = smooth(.25, .95, m); X.fR.lerpVectors(W.fR, R.fR, k); const a = Math.sin(k * PI); X.fR.y += a * .95; X.fR.x -= s * a * .75; X.fR.z -= c * a * .75;
      const g = smooth(0, .15, m); X.hL.lerpVectors(W.hL, R.hL, g); X.hR.lerpVectors(W.hR, R.hR, g); X.fL.pitch = X.fR.pitch = 0; }
    this.solve(h);
    this.updateReins(h);
  }
  ride(h, dt) { this.m = 1; this.update(h, dt); }
  solve(h) {
    const X = this.X, B = this.b; this.group.position.copy(X.pel); this.group.quaternion.copy(X.q); B.pelvis.position.set(0, 0, 0); const l = X.lean; B.pelvis.rotation.set(l * .45, 0, 0); B.spine.rotation.set(l * .3, 0, 0); B.chest.rotation.set(l * .25 - .02, 0, 0); B.neck.rotation.set(-l * .35, (this.lookY || 0) * .4, 0); B.head.rotation.set(-l * .5 + (this.lookP || 0), (this.lookY || 0) * .6, 0); this.group.updateMatrixWorld(true);
    const f = v3(0, 0, 1).applyQuaternion(X.q), r = v3(1, 0, 0).applyQuaternion(X.q), m = this.m, sp = m * .55;
    for (const [s, x, F, H] of [['_L', 1, X.fL, X.hL], ['_R', -1, X.fR, X.hR]]) {
      const heel = m * -.18 + (F.pitch || 0), fq = new THREE.Quaternion().copy(X.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(heel, x * .22 * m, 0))), tgt = F.clone(); if (m > .01) { tgt.y += m * .085; tgt.addScaledVector(f, -.085 * m); }
      this.limb('th' + s, 'sh' + s, 'ft' + s, tgt, f.clone().addScaledVector(r, x * sp), fq);
      this.limb('up' + s, 'lo' + s, 'ha' + s, H, v3(0, -.55, 0).addScaledVector(f, -1).addScaledVector(r, x * .55), null);
    }
  }
  updateReins(h) {
    this.reins.visible = !h.breed.noRein && this.group.visible; const p = this.reinGeo.attributes.position, n = this.rn, held = this.m > .5, a = v3(), b = v3(), nk = v3(0, .23, .12).applyMatrix4(h.b.neck1.matrixWorld);
    for (let k = 0; k < 2; k++) { h.bit[k].getWorldPosition(a); if (held) this.b[k ? 'ha_R' : 'ha_L'].localToWorld(b.set(0, -.045, .03)); else { b.copy(nk); b.x += Math.cos(h.yaw) * (k ? -.02 : .02); } const sag = (held ? .05 : .16) * (1 - .5 * clamp(Math.abs(h.speed) / 6)), ox = (k ? -1 : 1) * (held ? .02 : .13), cx = Math.cos(h.yaw), sz = -Math.sin(h.yaw);
      for (let i = 0; i < n; i++) { const t = i / (n - 1), s4 = 4 * t * (1 - t), x = lerp(a.x, b.x, t) + ox * s4 * cx, y = lerp(a.y, b.y, t) - s4 * sag, z = lerp(a.z, b.z, t) + ox * s4 * sz, o = (k * n + i) * 4; p.setXYZ(o, x, y + .008, z); p.setXYZ(o + 1, x + cx * .003, y, z + sz * .003); p.setXYZ(o + 2, x, y - .008, z); p.setXYZ(o + 3, x - cx * .003, y, z - sz * .003); } }
    p.needsUpdate = true;
  }
}
