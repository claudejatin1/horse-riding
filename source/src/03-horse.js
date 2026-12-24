// ============================================================================
//  THE HORSE: anatomy, coat, hair, tack, and foot-planted procedural gaits
// ============================================================================
const COATS = {
  bay:       { name: 'Bay',        body: 0x6b2f14, point: 0x120b08, hair: 0x0e0a08, muzzle: 0x1d120d },
  chestnut:  { name: 'Chestnut',   body: 0x8a3b17, point: 0x7a3214, hair: 0x8f4a22, muzzle: 0x5a2a18 },
  black:     { name: 'Black',      body: 0x15110f, point: 0x0b0908, hair: 0x090808, muzzle: 0x141010 },
  grey:      { name: 'Dapple grey', body: 0x9a9a9c, point: 0x4b4b50, hair: 0xb9b7b2, muzzle: 0x3b3a3d, dapple: 1 },
  white:     { name: 'White',      body: 0xd9d3c8, point: 0xcfc8bc, hair: 0xe9e4d9, muzzle: 0x8a7672 },
  palomino:  { name: 'Palomino',   body: 0xb07a40, point: 0xb58a55, hair: 0xe9dcc0, muzzle: 0x6d4a35 },
  buckskin:  { name: 'Buckskin',   body: 0xae8148, point: 0x17100c, hair: 0x100c0a, muzzle: 0x2b1d15 },
  roan:      { name: 'Blue roan',  body: 0x5b626e, point: 0x15151a, hair: 0x121216, muzzle: 0x17161a, roan: 1 },
  appaloosa: { name: 'Appaloosa',  body: 0x7c3d1e, point: 0x4a2412, hair: 0x4c2c1b, muzzle: 0x6e4c42, spots: 1 },
  paint:     { name: 'Paint',      body: 0x5a2812, point: 0x22120b, hair: 0x26150e, muzzle: 0x4a302a, paint: 1 }
};
// sizes, speeds and characters. leg/neck/girth/bone shape the sculpted body itself
const BREEDS = {
  quarter:  { name: 'Quarter Horse', text: 'Willing, balanced, quick off the mark', coat: 'palomino', size: 1.0,  bone: 1.0,  girth: 1.0,  neck: 1.0,  mane: 1.0, feather: 0, speed: 13.6, stamina: 1.0,  jump: 1.0,  sock: [.2, 0, .32, .3], blaze: .6 },
  thorough: { name: 'Thoroughbred',  text: 'The fastest over open ground',          coat: 'bay',      size: 1.05, bone: .93,  girth: .92,  neck: .92,  mane: .8,  feather: 0, speed: 16.2, stamina: .85,  jump: 1.1,  sock: [0, 0, .25, 0], blaze: .35 },
  arabian:  { name: 'Arabian',       text: 'Tireless on long desert rides',         coat: 'grey',     size: .96,  bone: .9,   girth: .93,  neck: .95,  mane: 1.15, feather: 0, speed: 14.4, stamina: 1.5,  jump: 1.0,  sock: [0, 0, 0, 0], blaze: 0, tail: .5 },
  friesian: { name: 'Friesian',      text: 'Long mane, high knees, real presence',  coat: 'black',    size: 1.04, bone: 1.1,  girth: 1.03, neck: 1.14, mane: 1.7, feather: .7, speed: 12.6, stamina: 1.1,  jump: .95, sock: [0, 0, 0, 0], blaze: 0, action: 1.35 },
  mustang:  { name: 'Mustang',       text: 'Sure-footed, tough and thrifty',        coat: 'buckskin', size: .95,  bone: 1.02, girth: 1.02, neck: 1.02, mane: 1.1, feather: 0, speed: 13.8, stamina: 1.3,  jump: 1.05, sock: [0, 0, 0, 0], blaze: .2 },
  clyde:    { name: 'Clydesdale',    text: 'A gentle giant with feathered feet',    coat: 'bay',      size: 1.14, bone: 1.28, girth: 1.1,  neck: 1.18, mane: 1.15, feather: 1, speed: 11.4, stamina: 1.25, jump: .85, sock: [.62, .6, .68, .66], blaze: 1, action: 1.2 },
  appy:     { name: 'Appaloosa',     text: 'Spotted, clever and curious',           coat: 'appaloosa', size: .99, bone: 1.0,  girth: 1.0,  neck: 1.0,  mane: .75, feather: 0, speed: 13.9, stamina: 1.15, jump: 1.0,  sock: [.2, .2, 0, 0], blaze: .3 },
  paint:    { name: 'Paint Horse',   text: 'Bold patches and a bold jump',          coat: 'paint',    size: 1.0,  bone: 1.0,  girth: 1.0,  neck: 1.0,  mane: 1.0, feather: 0, speed: 13.8, stamina: 1.0,  jump: 1.15, sock: [.4, .42, .5, .45], blaze: .9 }
};
BREEDS.deer = { name: 'Deer', hidden: 1, coat: 'deer', size: .66, bone: .72, girth: .84, neck: .70, mane: .0, feather: 0, speed: 12, stamina: 1, jump: 1, sock: [0, 0, 0, 0], blaze: 0, tail: .3 }; COATS.deer = { name: 'Deer', hidden: 1, body: 0x85552f, point: 0x5e4026, hair: 0xd8cbb4, muzzle: 0x2a1d16 };
const HORSE_BONES = [
  ['root', null, [0, 1.28, 0]], ['pelvis', 'root', [0, 1.36, -.22]], ['chest', 'root', [0, 1.36, .16]],
  ['neck1', 'chest', [0, 1.30, .56]], ['neck2', 'neck1', [0, 1.55, .82]], ['neck3', 'neck2', [0, 1.77, 1.02]], ['head', 'neck3', [0, 1.95, 1.17]], ['jaw', 'head', [0, 1.83, 1.24]],
  ['ear_L', 'head', [.045, 2.01, 1.18]], ['ear_R', 'head', [-.045, 2.01, 1.18]],
  ['tail1', 'pelvis', [0, 1.44, -.79]], ['tail2', 'tail1', [0, 1.38, -.93]], ['tail3', 'tail2', [0, 1.17, -1.0]], ['tail4', 'tail3', [0, .92, -1.02]], ['tail5', 'tail4', [0, .67, -1.0]],
  ['trunk1', 'head', [0, 1.75, 1.4]], ['trunk2', 'trunk1', [0, 1.65, 1.45]], ['trunk3', 'trunk2', [0, 1.6, 1.47]], ['trunk4', 'trunk3', [0, 1.55, 1.48]]
];
for (const [s, x] of [['_L', 1], ['_R', -1]]) HORSE_BONES.push(
  ['hum' + s, 'chest', [.155 * x, 1.14, .68]], ['fore' + s, 'hum' + s, [.155 * x, .95, .46]], ['fcan' + s, 'fore' + s, [.155 * x, .535, .50]], ['fpas' + s, 'fcan' + s, [.155 * x, .205, .492]], ['fhoof' + s, 'fpas' + s, [.155 * x, .095, .545]],
  ['fem' + s, 'pelvis', [.14 * x, 1.25, -.48]], ['tib' + s, 'fem' + s, [.15 * x, .98, -.30]], ['hcan' + s, 'tib' + s, [.15 * x, .615, -.70]], ['hpas' + s, 'hcan' + s, [.15 * x, .22, -.66]], ['hhoof' + s, 'hpas' + s, [.15 * x, .10, -.607]]);

function sculptHorse(b, deer) {
  const s = new Sculpt(), B = b.bone, G = b.girth, N = b.neck, L = { side: 1 }, T = o => ({ side: 1, ...o }), big = { tau: .07 };
  // --- barrel, back and quarters
  s.ell([0, 1.165, .20], [.262 * G, .345, .52], 'chest', .05, big).ell([0, 1.15, -.16], [.278 * G, .305 * G, .46], 'root', .14, big)
    .cone([0, 1.345, .30], [0, 1.375, -.42], .165, .165, 'root', .10, { sx: 1.15, tau: .07 })
    .cone([0, 1.475, .50], [0, 1.44, .10], .075, .08, 'chest', .16, big)
    .ell([0, 1.31, -.52], [.245 * G, .25, .33], 'pelvis', .10, big).ell([.115, 1.27, -.55], [.155 * G, .235, .27], 'pelvis', .08, T(big))
    .ell([0, 1.15, .60], [.20 * G, .24, .20], 'chest', .10, big).ell([.080, 1.09, .685], [.095 * G, .14, .085], 'chest', .09, T({ tau: .05 }))
    .cone([.12 * G, 1.42, .43], [.165 * G, 1.17, .665], .075, .10, ['chest', 'hum_L'], .07, T({ tau: .05 }))
    .ell([.165 * G, 1.09, .50], [.085, .16, .15], ['hum_L', 'chest'], .07, T({ tau: .05 }))
    .cone([0, 1.43, -.70], [0, 1.41, -.83], .07, .035, ['pelvis', 'tail1'], .08);
  // --- fore legs
  s.cone([.16, 1.13, .645], [.16, .96, .475], .095, .08, 'hum_L', .06, T({ tau: .04 }))
    .cone([.157, .99, .468], [.155, .585, .50], .078 * B, .044 * B, 'fore_L', .05, T({ tau: .03 })).ell([.166, .86, .495], [.058 * B, .15, .07 * B], 'fore_L', .04, L)
    .ell([.155, .54, .507], [.047 * B, .058, .05 * B], ['fore_L', 'fcan_L'], .035, T({ tau: .03 })).ell([.155, .555, .465], [.028 * B, .035, .028 * B], ['fore_L', 'fcan_L'], .03, L)
    .cone([.155, .50, .506], [.155, .24, .50], .030 * B, .030 * B, 'fcan_L', .035, L).cone([.155, .50, .473], [.155, .23, .466], .019 * B, .021 * B, 'fcan_L', .018, L)
    .ell([.155, .212, .488], [.040 * B, .042, .045 * B], ['fcan_L', 'fpas_L'], .035, L).cone([.155, .19, .497], [.155, .10, .54], .033 * B, .037 * B, 'fpas_L', .03, L)
    .cone([.155, .088, .545], [.155, .02, .572], .043 * B, .058 * B, 'fhoof_L', .010, T({ floor: .002, tag: 1, tau: .008 }));
  // --- hind legs
  s.cone([.13, 1.24, -.50], [.155, 1.0, -.355], .165, .11, 'fem_L', .12, T({ tau: .06 })).cone([.115, 1.25, -.72], [.145, .90, -.575], .105, .06, 'fem_L', .08, T({ tau: .05 }))
    .ell([.150, .995, -.315], [.070, .09, .070], ['fem_L', 'tib_L'], .06, T({ tau: .04 }))
    .cone([.155, .97, -.37], [.15, .67, -.655], .095 * B, .041 * B, 'tib_L', .06, T({ tau: .03 })).cone([.15, .70, -.742], [.15, .88, -.60], .021, .045, 'tib_L', .06, L).cone([.15, .74, -.66], [.15, .90, -.53], .030, .06, 'tib_L', .05, L)
    .ell([.15, .625, -.705], [.041 * B, .066, .05 * B], ['tib_L', 'hcan_L'], .035, L).ell([.15, .69, -.748], [.026 * B, .034, .024], ['tib_L', 'hcan_L'], .03, L)
    .cone([.15, .59, -.695], [.15, .255, -.662], .034 * B, .032 * B, 'hcan_L', .035, L).cone([.15, .59, -.73], [.15, .25, -.692], .020 * B, .022 * B, 'hcan_L', .018, L)
    .ell([.15, .226, -.668], [.041 * B, .043, .046 * B], ['hcan_L', 'hpas_L'], .035, L).cone([.15, .20, -.657], [.15, .105, -.612], .034 * B, .037 * B, 'hpas_L', .03, L)
    .cone([.15, .09, -.607], [.15, .02, -.582], .042 * B, .056 * B, 'hhoof_L', .010, T({ floor: .002, tag: 1, tau: .008 }));
  // --- neck
  s.cone([0, 1.28, .52], [0, 1.54, .81], .245 * (.5 + N * .5), .172 * N, ['neck1', 'chest'], .13, { sx: .66, tau: .09 }).cone([0, 1.54, .81], [0, 1.77, 1.02], .172 * N, .130 * N, 'neck2', .06, { sx: .62, tau: .08 })
    .cone([0, 1.77, 1.02], [0, 1.925, 1.16], .130 * N, .098, 'neck3', .06, { sx: .68, tau: .06 }).cone([0, 1.57, .60], [0, 1.80, .87], .075 * N, .06 * N, ['neck1', 'neck2'], .10, { sx: .7, tau: .08 })
    .cone([0, 1.80, .87], [0, 1.975, 1.10], .06 * N, .045, 'neck3', .08, { sx: .7, tau: .06 })
    .cone([.05, 1.33, .74], [.045, 1.72, 1.10], .055, .032, ['neck1', 'neck2'], .05, T({ tau: .08 }));
  // --- head
  s.ell([0, 1.925, 1.235], [.082, .095, .105], 'head', .05).cone([0, 1.90, 1.285], [0, 1.665, 1.525], .070, .044, 'head', .05, { sx: .86 })
    .ell([.046, 1.80, 1.252], [.036, .115, .088], ['head', 'jaw'], .045, T({ rx: -.25 })).cone([0, 1.77, 1.30], [0, 1.60, 1.475], .055, .034, 'jaw', .045, { sx: .85 })
    .ell([0, 1.625, 1.555], [.050, .056, .060], 'head', .045).ell([0, 1.585, 1.572], [.044, .032, .034], 'head', .03).ell([0, 1.555, 1.522], [.033, .024, .034], 'jaw', .016)
    .ell([.034, 1.645, 1.592], [.024, .030, .024], 'head', .02, L).ell([.052, 1.650, 1.606], [.012, .021, .012], 'head', .014, T({ sub: 1, rx: .5 }))
    .ell([.063, 1.893, 1.300], [.024, .018, .032], 'head', .03, T({ rx: .75 })).ell([.082, 1.868, 1.306], [.018, .019, .022], 'head', .012, T({ sub: 1 }))
    .cone([.047, 1.985, 1.18], [.056, 2.075, 1.195], .024, .023, 'ear_L', .02, L).cone([.056, 2.07, 1.195], [.050, 2.135, 1.205], .022, .004, 'ear_L', .02, L).cone([.056, 2.02, 1.216], [.056, 2.10, 1.222], .011, .010, 'ear_L', .012, T({ sub: 1 }));
  return s;
}
const COAT_UNI = () => ({ cBody: { value: col(0) }, cPoint: { value: col(0) }, cMuz: { value: col(0) }, uCoat: { value: new THREE.Vector4() }, uRoan: { value: 0 }, uSock: { value: new THREE.Vector4() }, uBlaze: { value: 0 }, uDirtA: { value: 0 }, uGroom: { value: .7 }, uBreath: { value: 0 }, cBelly: { value: col(0) }, cMark: { value: col(0) }, uEyeP: { value: v3() }, uNoseP: { value: v3() }, uMuzP: { value: new THREE.Vector4() }, uPat: { value: 0 }, uCatK: { value: 0 }, uHeadZ: { value: new THREE.Vector2(9, 9) } });
function coatMaterial(uni) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .52, sheen: .22, sheenRoughness: .5, sheenColor: col(0xffe8d0) });
  return patch(m, {
    uniforms: uni, cloud: true,
    vHead: 'attribute vec3 rest; varying vec3 vR; varying vec3 vRN; uniform float uBreath;',
    vert: 'vR=rest; vRN=normal; { float rb=smoothstep(.62,.1,abs(rest.z+.05))*smoothstep(.75,1.0,rest.y)*smoothstep(1.5,1.3,rest.y); transformed+=normal*rb*uBreath; }',
    fHead: `varying vec3 vR; varying vec3 vRN; uniform vec3 cBody,cPoint,cMuz; uniform vec4 uCoat,uSock; uniform float uRoan,uBlaze,uDirtA,uGroom; float gHoof,gFur;
      float nz(vec3 p,float s){ return texture2D(uNoise,p.zy*s+p.x*.31*s).r; } float n2(vec3 p,float s){ return texture2D(uNoise,p.zy*s+p.x*.5*s).g; }`,
    color: `{ vec3 r=vR; float n=nz(r,.9), nf=n2(r,3.1); float head=step(1.13,r.z)*step(1.4,r.y); float al=(1.97-r.y)*.72+(r.z-1.2)*.69;
      vec3 c=cBody*(.80+.4*n); c=mix(c,cBody*1.35,.35*smoothstep(1.12,.88,r.y)*smoothstep(.75,.3,abs(r.z))); c*=mix(1.,.72,smoothstep(1.42,1.56,r.y)*(1.-head)*.6);
      // dapples
      float dp=texture2D(uNoise,r.zy*1.9+vec2(r.x*.9,0.)).b; c=mix(c,mix(c*.72,vec3(.80,.80,.80),smoothstep(.18,.55,dp)),uCoat.x*.8*smoothstep(.55,.95,r.y));
      c=mix(c,mix(c,vec3(.52,.53,.56),step(.52,texture2D(uNoise,r.zy*7.+r.x*5.).a)),uRoan*.55*(1.-head)*smoothstep(.6,.95,r.y));
      float leg=1.-smoothstep(.42,.80,r.y+(n-.5)*.22); c=mix(c,cPoint,leg*(1.-head)); c=mix(c,cMuz,smoothstep(.36,.54,al+(n-.5)*.06)*head); c=mix(c,cPoint,head*smoothstep(2.04,2.12,r.y));
      // appaloosa blanket and spots
      float bl=smoothstep(-.12,-.34,r.z+(n-.5)*.35)*smoothstep(.85,1.1,r.y); vec3 blc=mix(vec3(.82,.77,.70),cPoint*.8,smoothstep(.50,.62,texture2D(uNoise,r.zy*1.35+r.x*.8).b)); c=mix(c,blc,bl*uCoat.y);
      // paint patches
      float pt=texture2D(uNoise,r.zy*.42+vec2(r.x*.25,.37)).r; c=mix(c,vec3(.86,.81,.74),smoothstep(.50,.525,pt+(1.-smoothstep(.5,.9,r.y))*.1)*uCoat.z*(1.-head));
      // white socks and blaze
      float sk=r.z>0.?(r.x>0.?uSock.x:uSock.y):(r.x>0.?uSock.z:uSock.w); float ws=smoothstep(.02,-.02,r.y-sk+(n-.5)*.10)*(1.-head)*step(.05,sk);
      float fr=dot(vRN.yz,vec2(.69,.72)); float bw=uBlaze*(.022+.02*smoothstep(.2,.5,al)+.018*smoothstep(.16,.10,al))+(n-.5)*.014*step(.01,uBlaze); ws=max(ws,head*smoothstep(.006,-.006,abs(r.x)-bw)*smoothstep(.2,.5,fr)*smoothstep(.09,.12,al)*step(.01,uBlaze));
      c=mix(c,vec3(.84,.80,.74),ws);
      // hooves, nostrils, eye rims
      gHoof=smoothstep(.098,.088,r.y); c=mix(c,mix(vec3(.10,.085,.07),vec3(.42,.34,.25),ws)*(.75+.5*texture2D(uNoise,vec2(r.y*3.,r.x*.6+r.z*.6)).g),gHoof);
      vec2 np=vec2(r.y-1.650,r.z-1.606); c*=mix(1.,.12,head*smoothstep(.024,.010,length(np))*step(.03,abs(r.x))); vec2 ep=vec2(r.y-1.868,r.z-1.306); c*=mix(1.,.22,head*smoothstep(.036,.018,length(ep)));
      c*=mix(1.,.35,head*smoothstep(.008,.002,abs(r.y-1.568-(1.56-r.z)*.25))*step(1.485,r.z));
      gFur=texture2D(uNoise,vec2(r.z*3.+r.x*2.,r.y*11.)).a; c*=.90+.2*gFur;
      float mud=uDirtA*(1.-smoothstep(.15,1.05,r.y+(nf-.5)*.7)); c=mix(c,vec3(.17,.115,.07),clamp(mud,0.,.85)); c=mix(c,c*.8+vec3(.05,.042,.03),uDirtA*.6);
      diffuseColor.rgb=c*(1.-.3*uWet); }`,
    rough: 'roughnessFactor=mix(mix(.68,.44,uGroom),.35,gHoof)+(gFur-.5)*.2-uWet*.15; roughnessFactor=clamp(roughnessFactor,.2,1.);'
  });
}
function hairMaterial(uni) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide, vertexColors: true });
  patch(m, { uniforms: uni, cloud: true, vHead: 'attribute vec4 sway; uniform vec3 uSway; uniform float uFlow;', normal: 'normal=normalize(vNormal);', final: 'outgoingLight+=diffuseColor.rgb*uSunCol*.10*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);' });
  const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      { float w=sway.x*sway.x; float ph=uTime*(4.+2.*sway.y)+sway.z*6.28+sway.x*2.5; transformed+=w*(uSway*(.7+.6*sway.y)+vec3(sin(ph),.35*sin(ph*1.3),cos(ph*.8))*uFlow*sway.w); }`); };
  const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + 'hair'; return m;
}
const HORSE_CACHE = {};
function horseGeometry(breedKey, res) {
  const key = breedKey + res; if (HORSE_CACHE[key]) return HORSE_CACHE[key];
  const b = BREEDS[breedKey], sk = makeSkeleton(bonesFor(b)), sc = b.P ? sculptAnimal(b) : sculptHorse(b), box = b.box || [[-.36, -.02, -.92], [.36, 2.17, 1.68]]; if (b.kind === 'zebra') { thinTail(sc, .030, .014, 5); box[0] = [-.36, -.02, -1.1]; } sc.compile(sk.idx);
  const nb = sk.bones.length, mesh = surfaceNets(sc, box[0], box[1], res), out = {};
  out.body = skin(sc, mesh, nb, res < .02 ? 6 : 3);
  const D = (x, y, z) => sc.eval(x, y, z, sc.c), grad = (x, y, z) => { const e = .01, g = v3(D(x + e, y, z) - D(x - e, y, z), D(x, y + e, z) - D(x, y - e, z), D(x, y, z + e) - D(x, y, z - e)); return g.normalize(); };
  // ---- hair ribbons
  const R = RNG(5), P = [], Nn = [], C = [], S = [], SI = [], SW = [], I = [], fine = res < .02 ? 1 : .45;
  const ribbon = (pts, w, nrm, weight, amp) => {
    const n = pts.length, base = P.length / 3, sh = R.range(.62, 1.25), rnd = R(), rnd2 = R(), tan = v3(), side = v3();
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1); tan.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); side.crossVectors(tan, nrm[i]).normalize();
      const ww = w * (t < .15 ? .55 + t * 3 : 1) * (1 - Math.pow(t, 3) * .92);
      for (const q of [-1, 1]) { P.push(pts[i].x + side.x * ww * q, pts[i].y + side.y * ww * q, pts[i].z + side.z * ww * q); const nn = v3().copy(nrm[i]).addScaledVector(side, q * .55).normalize(); Nn.push(nn.x, nn.y, nn.z); const c = sh * (.72 + .4 * t); C.push(c, c, c); S.push(t * (amp < .05 ? .15 : amp < .3 ? .4 : 1), rnd, rnd2, amp); const [a, bb, f] = weight(t, pts[i]); SI.push(a, bb, 0, 0); SW.push(1 - f, f, 0, 0); }
      if (i) { const o = base + i * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); }
    }
  };
  const ix = sk.idx, Q = b.P, nk = Q ? [[ix.chest, Q.neck1[2] - .16], [ix.neck1, Q.neck1[2] + .06], [ix.neck2, (Q.neck2[2] + Q.neck3[2]) / 2], [ix.neck3, (Q.neck3[2] + Q.head[2]) / 2 + .01], [ix.head, Q.head[2] + .03]] : [[ix.chest, .40], [ix.neck1, .62], [ix.neck2, .92], [ix.neck3, 1.08], [ix.head, 1.2]];
  const neckW = z => { for (let i = 0; i < 4; i++) if (z < nk[i + 1][1]) { const f = clamp((z - nk[i][1]) / (nk[i + 1][1] - nk[i][1])); return [nk[i][0], nk[i + 1][0], f]; } return [ix.head, ix.head, 0]; };
  const drape = (start, dir, len, seg, out, w, wt, amp, pull = .42) => {
    const pts = [start.clone()], nr = [grad(start.x, start.y, start.z)], p = start.clone(), d = dir.clone().normalize();
    for (let i = 0; i < seg; i++) { d.lerp(v3(0, -1, 0), pull).normalize(); p.addScaledVector(d, len / seg); const e = D(p.x, p.y, p.z); const g = grad(p.x, p.y, p.z); if (e < out) p.addScaledVector(g, out - e); pts.push(p.clone()); nr.push(g.clone()); }
    ribbon(pts, w, nr, wt, amp);
  };
  const line = b.maneLine || [[1.50, .40], [1.56, .56], [1.62, .66], [1.79, .86], [1.93, 1.04], [1.97, 1.15]];
  const segs = line.length - 1, up = b.maneUp || 0, maneN = Math.round((up ? 520 : 300 * Math.min(1.35, b.mane)) * fine * (up || b.mane ? 1 : 0));
  for (let i = 0; i < maneN; i++) {
    const t = i / maneN * (segs - .001), k = Math.floor(t), f = t - k; let y = lerp(line[k][0], line[k + 1][0], f), z = lerp(line[k][1], line[k + 1][1], f);
    for (let q = 0; q < 40 && D(0, y, z) < -.006; q++) { y += .0072; z -= .0052; }
    const x = R.range(-.016, .016), tt = t / segs, len = b.mane * lerp(.20, .34, Math.sin(clamp(tt * 1.1) * PI * .75)) * R.range(.75, 1.15), sd = R() < .86 ? 1 : -1, w = neckW(z);
    if (up) { drape(v3(x, y - .01, z), v3(x * 6, 1, -.75 + R.range(-.15, .15)), up * R.range(.75, 1.1), 3, .002, .010 / Math.sqrt(fine), () => w, .15, .02); continue; }
    drape(v3(x, y, z), v3(sd * 1.1, .55, R.range(-.35, .2)), len, 7, R.range(.006, .024), R.range(.008, .017) / Math.sqrt(fine), () => w, .8);
  }
  for (let i = 0; i < 46 * fine && b.mane && !up; i++) { const x = R.range(-.028, .028); drape(v3(x, 2.0 + R.range(-.01, .012), 1.20 + R.range(-.02, .02)), v3(x * 9, .2, 1), R.range(.14, .24) * Math.min(1.5, b.mane), 6, R.range(.006, .02), .008 / Math.sqrt(fine), () => [ix.head, ix.head, 0], .5, .38); }
  const tl = [[1.435, -.80], [1.38, -.93], [1.17, -1.0], [.92, -1.02], [.67, -1.0], [.30, -.96]].map(a => v3(0, a[0], a[1])), tb = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'].map(n => ix[n]);
  const tcurve = new THREE.CatmullRomCurve3(tl);
  for (let i = 0; i < 230 * fine && !b.kind; i++) {
    const cut = b.mane ? 1 : .32;
    const a = R() * TAU, rr = Math.sqrt(R()), t0 = R() * R() * .33, t1 = clamp(R.range(.72, 1.03) * (.8 + b.mane * .16), 0, 1), pts = [], nr = [], off = R() * .05;
    for (let k = 0; k <= 9; k++) { const u = lerp(t0, t1, k / 9) * cut, c = tcurve.getPoint(u), rad = (.018 + .075 * Math.sin(Math.pow(u, .7) * PI * .82)) * rr * Math.min(1.2, .75 + b.mane * .25), n = v3(Math.cos(a), .1, Math.sin(a)); c.addScaledVector(n, rad * (k ? 1 : .5)); c.x += off * u * Math.sin(a * 3); pts.push(c); nr.push(n); }
    ribbon(pts, .013 / Math.sqrt(fine), nr, (t) => { const u = lerp(t0, t1, t) * 5 * cut, k = Math.min(4, Math.floor(u)), f = u - k; return f < .5 ? [tb[Math.max(0, k - 1)], tb[k], .5 + f] : [tb[k], tb[Math.min(4, k + 1)], f - .5]; }, 1.2);
  }
  if (b.feather) for (const [can, pas, x, z] of [['fcan', 'fpas', .155, .49], ['hcan', 'hpas', .15, -.675]]) for (const sd of [1, -1]) for (let i = 0; i < 90 * b.feather * fine; i++) {
    const a = R.range(-2.6, 2.6) + PI, y = R.range(.17, .40) - Math.abs(wrapPi(a - PI)) * .035, p = v3(sd * x + Math.sin(a) * .035, y, z + Math.cos(a) * .042), w = [ix[can + (sd > 0 ? '_L' : '_R')], ix[pas + (sd > 0 ? '_L' : '_R')]];
    drape(p, v3(Math.sin(a) * .7, -.5, Math.cos(a) * .9), Math.min(y - .02, R.range(.12, .2)), 5, .012, .011, (t, q) => [w[0], w[1], smooth(.26, .17, q.y)], .22, .4); }
  if (b.kind) animalHair(b, { R, D, drape, neckW, ix, fine, ribbon });
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); h.setAttribute('sway', new THREE.Float32BufferAttribute(S, 4)); h.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); h.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); h.setIndex(I);
  // feather keeps the sock colour: mark low strands
  { const c = h.attributes.color, sw = h.attributes.position; h.userData.lowStart = b.feather ? 1 : 0; for (let i = 0; i < c.count; i++) if (sw.getY(i) < .45 && Math.abs(sw.getX(i)) > .08) c.setXYZ(i, -c.getX(i), -c.getX(i), -c.getX(i)); }
  out.hair = h;
  // ---- tack: shells that follow the body exactly
  if (res < .02) {
    const box2 = (z, y, cz, cy, hz, hy, r) => { const a = Math.abs(z - cz) - hz + r, c = Math.abs(y - cy) - hy + r; return Math.hypot(Math.max(a, 0), Math.max(c, 0)) + Math.min(Math.max(a, c), 0) - r; };
    const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
    const seat = new Sculpt(); seat.ell([0, 1.555, .07], [.125, .040, .22], 'root').cone([-.10, 1.600, -.145], [.10, 1.600, -.145], .034, .034, 'root', .07).ell([0, 1.625, -.165], [.10, .035, .03], 'root', .04).cone([-.035, 1.605, .275], [.035, 1.605, .275], .032, .032, 'root', .08).cone([0, 1.55, .27], [0, 1.52, .10], .06, .06, 'root', .08); seat.compile(ix);
    const mk = (min, max, r, shape) => { const m = surfaceNets(sc, min, max, r, shape); return skin(sc, m, nb, 3); };
    const W = b.hw || .40; out.pad = mk([-W, .92, -.36], [W, 1.62, .50], .017, (d, x, y, z) => Math.max(d - .014 - .003 * Math.sin(z * 150) * 0, box2(z, y + z * .10, .075, 1.35, .315, .29, .07)));
    out.saddle = mk([-W, .98, -.26], [W, 1.70, .42], .014, (d, x, y, z) => { const fl = Math.max(d - .034, box2(z - (1.35 - y) * .22, y, .13, 1.32, .165, .235, .11)); return smin(Math.max(fl, .06 - Math.abs(x)), smin(seat.eval(x, y, z, seat.c), Math.max(d - .036, box2(z, y, .06, 1.55, .22, .2, .06)), .02), .025); });
    out.girth = mk([-W, .70, .14], [W, 1.24, .38], .016, (d, x, y, z) => Math.max(d - .018, Math.abs(z - .255) - .045, y - 1.2));
    const al = (y, z) => (1.97 - y) * .72 + (z - 1.2) * .69, fr = (y, z) => (y - 1.97) * .69 + (z - 1.2) * .72;
    if (Q) { const e = b.bit, H0 = Q.head, ax = b.band ? v3(...b.band) : v3(0, e[1] - H0[1], e[2] - H0[2]).normalize(), r = b.kind === 'elephant' ? .30 : .17; out.bridle = b.noRein ? new THREE.BufferGeometry().copy(out.girth) : mk([-r, e[1] - r, e[2] - r], [r, e[1] + r, e[2] + r], .0095, (d, x, y, z) => Math.max(d - .008, Math.abs((y - e[1]) * ax.y + (z - e[2]) * ax.z) - .012)); }
    else out.bridle = mk([-.13, 1.50, 1.05], [.13, 2.06, 1.62], .0085, (d, x, y, z) => {
      const a = al(y, z), f = fr(y, z), ax = Math.abs(x); let b = Math.abs(a - .335) - .012;                       // noseband
      b = Math.min(b, Math.max(Math.abs(a - .085 + ax * .25) - .010, -f - .02));                                     // browband
      b = Math.min(b, Math.max(Math.abs(f + .035 - (a - .2) * .10) - .009, .025 - ax, a - .475));                       // cheek pieces
      b = Math.min(b, Math.max(Math.abs(a + f * .35 + .015) - .012, f - .03));                                        // crown + throat
      return Math.max(d - .008, b); });
  }
  HORSE_CACHE[key] = out; return out;
}

// circle-circle joint: returns the middle joint for bones L1, L2 reaching from T to E (2D: y,z)
function joint2(ty, tz, ey, ez, L1, L2, sign) {
  const dy = ey - ty, dz = ez - tz, d = clamp(Math.hypot(dy, dz), Math.abs(L1 - L2) + .002, L1 + L2 - .0005), a = Math.atan2(dz, dy) + sign * Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  return [ty + Math.cos(a) * L1, tz + Math.sin(a) * L1, a];
}
const GAITS = [ // offsets are LF RF LH RH; numbers are real gait timings
  { name: 'Standing' },
  { name: 'Walk',   v: 1.7, L: 1.72, duty: .61, off: [.25, .75, .0, .5],  lift: .10, bob: .018, nod: .055 },
  { name: 'Trot',   v: 3.9, L: 2.70, duty: .39, off: [.5, 0, .0, .5],     lift: .19, bob: .040, nod: .012 },
  { name: 'Canter', v: 6.8, L: 3.75, duty: .31, off: [.60, .30, .30, .0], lift: .24, bob: .050, nod: .070 },
  { name: 'Gallop', v: 13.5, L: 6.0, duty: .20, off: [.62, .48, .14, .0], lift: .30, bob: .055, nod: .095 }
];
const _m = new THREE.Matrix4(), _v = v3(), _w = v3(), _q = new THREE.Quaternion(), _qx = new THREE.Quaternion(), _qz = new THREE.Quaternion(), AX = v3(1, 0, 0), AY = v3(0, 1, 0), AZ = v3(0, 0, 1);

class Horse {
  constructor(opt) {
    this.opt = opt; this.group = new THREE.Group(); this.uni = COAT_UNI(); this.hairU = { uSway: { value: v3() }, uFlow: { value: .01 } };
    this.pos = this.group.position; this.yaw = 0; this.speed = 0; this.yawRate = 0; this.vy = 0; this.air = false; this.airT = 0; this.pitch = 0; this.roll = 0; this.phase = 0; this.g = 0; this.look = 0; this.lookX = 0; this.graze = 0; this.grazeT = 0; this.reach = 0; this.t = Math.random() * 50; this.bodyY = 0; this.tail = { a: .1, va: 0, s: 0, vs: 0 }; this.swish = 3; this.ear = [0, 0, 0, 0]; this.earT = 0; this.breath = 0; this.effort = 0; this.nod = 0; this.crouch = 0; this.rear = 0; this.chew = 0; this.sway = v3(); this.pvx = 0; this.detail = opt.res < .02;
    this.sk = makeSkeleton(HORSE_BONES); this.b = {}; this.sk.bones.forEach(b => this.b[b.name] = b);
    this.group.add(this.sk.bones[0]);
    this.matHair = hairMaterial(this.hairU); this.matFeather = null;
    this.parts = {};
    this.setBreed(opt.breed, opt.coat);
  }
  setBreed(breed, coat) {
    const b = this.breed = BREEDS[breed]; this.breedKey = breed; const g = horseGeometry(breed, this.opt.res), mk = b.kind ? 'matWild' : 'matDom'; this.matCoat = this[mk] ||= (b.kind ? animalMaterial : coatMaterial)(this.uni);
    { const D = bonesFor(b), at = this.sk.pos; for (const [n, , p] of D) at[n] = p; D.forEach(([n, par, p], i) => { const q = par ? at[par] : [0, 0, 0]; this.sk.bones[i].userData.rest.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }); }
    for (const k in this.parts) this.group.remove(this.parts[k]);
    this.parts = {}; const add = (k, geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.sk.skeleton, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; this.parts[k] = m; this.group.add(m); };
    // skeleton is bound in rest pose
    this.sk.bones.forEach(q => { q.position.copy(q.userData.rest); q.quaternion.identity(); }); this.group.updateMatrixWorld(true);
    const inv = this.sk.skeleton.boneInverses; this.sk.bones.forEach((q, i) => { const p = this.sk.pos[HORSE_BONES[i][0]]; inv[i].makeTranslation(-p[0], -p[1], -p[2]); }); this.legs = this.makeLegs();
    add('body', g.body, this.matCoat); add('hair', g.hair, this.matHair);
    if (this.opt.tack) { const M = Horse.tackMats(); add('pad', g.pad, M.pad); add('saddle', g.saddle, M.leather); add('girth', g.girth, M.strap); add('bridle', g.bridle, M.strap); this.addMetal(); }
    if (!this.eyes) { this.eyes = [1, -1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.0215, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x120804, roughness: .08, clearcoat: 1, clearcoatRoughness: .05 })); e.position.set(.0655 * s, 1.868 - 1.95, 1.303 - 1.17); this.b.head.add(e); return e; }); }
    { const F = b.eye ? b : HORSE_HEAD, H0 = this.sk.pos.head, C0 = this.sk.pos.chest, u = this.uni, f = b.foot || [.322, .90, .17], hg = b.kind && headgear(b); this.eyes.forEach((e, i) => { const s = i ? -1 : 1; e.position.set(F.eye[0] * s, F.eye[1] - H0[1], F.eye[2] - H0[2]); e.scale.setScalar(F.eye[3] / .0215); e.material.color.set(b.cat ? 0xb8862a : 0x120804); }); this.pupils(b.cat);
      if (this.bit) this.bit.forEach((r, i) => { const s = i ? -1 : 1; r.position.set(F.bit[0] * s, F.bit[1] - H0[1], F.bit[2] - H0[2]); r.visible = !b.noRein; }); if (this.stirrups) this.stirrups.forEach((r, i) => { r.position.set(f[0] * (i ? -1 : 1), f[1] - C0[1], f[2] - C0[2]); r.children.forEach(c => { c.visible = !b.foot || !!b.bars; }); });
      this.muzzle = v3(0, F.muz[1] - H0[1] - .02, F.muz[2] - H0[2] + (b.kind === 'elephant' ? .02 : .06)); u.uEyeP.value.set(F.eye[0], F.eye[1], F.eye[2]); u.uNoseP.value.set(F.nose[0], F.nose[1], F.nose[2]); u.uMuzP.value.set(...F.muz); u.uPat.value = b.pat ?? 0; u.uCatK.value = b.cat ? 1 : 0; this.b.head.scale.setScalar(b.headK || 1); if (b.head0) u.uHeadZ.value.set(...b.head0);
      if (this.horns) { this.b.head.remove(this.horns); this.horns = null; } if (hg) { this.horns = new THREE.Mesh(hg.geo, hg.mat); this.horns.castShadow = true; this.b.head.add(this.horns); } if (b.noRein && this.parts.bridle) this.parts.bridle.visible = false; }
    this.group.scale.setScalar(b.size); this.setCoat(coat || b.coat); if (this.legs) this.resetFeet();
  }
  pupils(on) { if (on && !this.pup) this.pup = this.eyes.map(e => { const p = new THREE.Mesh(new THREE.SphereGeometry(.0112, 10, 8), new THREE.MeshStandardMaterial({ color: 0x080504, roughness: .1 })); p.position.set(Math.sign(e.position.x) * .0062, 0, .0116); e.add(p); return p; }); this.pup?.forEach(p => { p.visible = !!on; }); }
  setCoat(k) {
    const c = COATS[k], b = this.breed, u = this.uni; this.coatKey = k; u.cBody.value.set(c.body); u.cPoint.value.set(c.point); u.cMuz.value.set(c.muzzle); u.cBelly.value.set(c.belly ?? c.body); u.cMark.value.set(c.mark ?? c.body); u.uCoat.value.set(c.dapple || 0, c.spots || 0, c.paint || 0, 0); u.uRoan.value = c.roan || 0; u.uSock.value.set(...b.sock); u.uBlaze.value = b.blaze;
    this.matHair.color.set(c.hair);
    // feather is stored as negative vertex colour so it can take its own shade
    const f = b.sock[0] > .3 ? col(0xcfc6b6) : col(c.point), h = this.matHair.color; const g = this.parts.hair.geometry; if (g.userData.lowStart) { const a = g.attributes.color, o = g.userData.orig || (g.userData.orig = a.array.slice()); for (let i = 0; i < a.count; i++) if (o[i * 3] < 0) { const s = -o[i * 3]; a.setXYZ(i, s * f.r / (h.r + .001), s * f.g / (h.g + .001), s * f.b / (h.b + .001)); } a.needsUpdate = true; }
  }
  static tackMats() {
    if (Horse._tm) return Horse._tm;
    const leather = patch(new THREE.MeshStandardMaterial({ color: 0x4a2411, roughness: .42 }), { vHead: 'attribute vec3 rest; varying vec3 vR;', vert: 'vR=rest;', fHead: 'varying vec3 vR;', color: 'diffuseColor.rgb*=.75+.5*texture2D(uNoise,vR.zy*3.+vR.x).r; diffuseColor.rgb*=mix(1.,.5,smoothstep(.006,.002,abs(length((vR.zy-vec2(.13,1.32))/vec2(.145,.215))-1.)*.15)*step(vR.y,1.5));' });
    const pad = patch(new THREE.MeshStandardMaterial({ color: 0x7c1f24, roughness: .95 }), { vHead: 'attribute vec3 rest; varying vec3 vR;', vert: 'vR=rest;', fHead: 'varying vec3 vR;', color: `{ float y=vR.y+vR.z*.10; vec2 q=abs(vec2(vR.z-.075,y-1.35))-vec2(.315,.29)+.07; float e=length(max(q,0.))+min(max(q.x,q.y),0.)-.07; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.70,.55),smoothstep(-.030,-.026,e)*smoothstep(-.008,-.012,e)); diffuseColor.rgb*=.82+.25*abs(sin(vR.z*95.+y*95.)*sin(vR.z*95.-y*95.)); }` });
    const strap = new THREE.MeshStandardMaterial({ color: 0x23120a, roughness: .5 });
    return Horse._tm = { leather, pad, strap, metal: new THREE.MeshStandardMaterial({ color: 0xc9c4b8, metalness: 1, roughness: .28, envMapIntensity: 1.5 }) };
  }
  addMetal() {
    if (this.metal) return; this.metal = true; const M = Horse._tm;
    this.bit = [1, -1].map(s => { const r = new THREE.Mesh(new THREE.TorusGeometry(.028, .0045, 8, 20), M.metal); r.rotation.y = PI / 2; r.position.set(.054 * s, 1.625 - 1.95, 1.495 - 1.17); this.b.head.add(r); return r; });
    this.stirrups = [1, -1].map(s => { const g = new THREE.Group(); const arch = new THREE.Mesh(new THREE.TorusGeometry(.058, .0065, 8, 18, PI), M.metal), foot = new THREE.Mesh(new THREE.BoxGeometry(.125, .012, .04), M.metal), lea = new THREE.Mesh(new THREE.BoxGeometry(.026, .40, .005), M.strap); foot.position.y = -.012; lea.position.y = .058 + .20; lea.rotation.y = PI / 2; g.add(arch, foot, lea); g.position.set(.322 * s, .90 - 1.36, .17 - .16); g.traverse(o => o.castShadow = true); this.b.chest.add(g); return g; });
  }
  makeLegs() {
    const P = this.sk.pos, mk = (fore, s, i) => {
      const n = (fore ? ['hum', 'fore', 'fcan', 'fpas', 'fhoof'] : ['fem', 'tib', 'hcan', 'hpas', 'hhoof']).map(k => k + s), p = n.map(k => P[k]), par = fore ? 'chest' : 'pelvis', L = [], A = [];
      for (let k = 0; k < 4; k++) { const dy = p[k + 1][1] - p[k][1], dz = p[k + 1][2] - p[k][2]; L.push(Math.hypot(dy, dz)); A.push(Math.atan2(dz, dy)); }
      const sole = [p[4][0], 0, fore ? .572 : -.582], vz = p[3][2] - sole[2], vy = p[3][1];
      return { fore, i, bones: n.map(k => this.b[k]), par: this.b[par], pr: P[par], T: p[0], L, A, sole, fv: [vy, vz], D0: Math.hypot(p[3][1] - p[0][1], p[3][2] - p[0][2]), Lv0: Math.hypot(p[3][1] - p[1][1], p[3][2] - p[1][2]), w: v3(), from: v3(), stance: true, s: 0, tuck: 0, idle: 0, pitch: 0 };
    };
    return [mk(1, '_L', 0), mk(1, '_R', 1), mk(0, '_L', 2), mk(0, '_R', 3)];
  }
  home(l, out, lead = 0) { const s = this.breed.size, z = (l.sole[2] + (l.fore ? .02 : 0)) * s + lead, x = l.sole[0] * s * (1 - .25 * smooth(4, 12, Math.abs(this.speed))), a = this.yaw; out.set(this.pos.x + Math.sin(a) * z + Math.cos(a) * x, 0, this.pos.z + Math.cos(a) * z - Math.sin(a) * x); return out; }
  resetFeet() { for (const l of this.legs) { this.home(l, l.w); l.w.y = this.groundY(l.w.x, l.w.z); l.stance = true; l.idle = 0; l.pitch = 0; } this.bodyY = this.groundY(this.pos.x, this.pos.z); }
  mouth(out) { const b = this.breed, t = b.kind === 'elephant'; return t ? out.set(0, -.26, .10).applyMatrix4(this.b.trunk4.matrixWorld) : b.kind && b.P ? out.copy(this.muzzle).applyMatrix4(this.b.head.matrixWorld) : out.set(0, -.42, .42).applyMatrix4(this.b.head.matrixWorld); } // where food goes
  groundY(x, z) { return this.opt.ground ? this.opt.ground(x, z) : 0; }
  get gait() { return this.air ? 'Jump' : Math.abs(this.speed) < .15 ? (this.graze > .5 ? 'Grazing' : 'Standing') : GAITS[clamp(Math.round(this.g), 1, 4)].name; }
  // position, yaw, speed and air state are set by the controller; this poses the body
  animate(dt) {
    const B = this.b, S = this.breed.size, sp = Math.abs(this.speed), dir = this.speed < 0 ? -1 : 1, act = this.breed.action || 1; this.t += dt; const t = this.t;
    let tg = sp < .12 ? 0 : sp < 2.5 ? 1 : sp < 5.2 ? 2 : sp < 9.2 ? 3 : 4, GK = this.breed.graze || [1.34, .40, -.52]; if (this.breed.maxG && sp < 11) tg = Math.min(tg, this.breed.maxG); this.g += clamp(tg - this.g, -dt * 3.2, dt * 3.2);
    const gi = clamp(Math.floor(this.g), 1, 4), gj = Math.min(4, gi + 1), gf = clamp(this.g - gi), A = GAITS[gi], C = GAITS[gj], mixg = k => lerp(A[k], C[k], gf);
    const moving = clamp(sp / .8), Lb = mixg('L') * S, L = Lb * Math.pow(clamp(sp / mixg('v'), .3, 1.6), .55), duty = Math.min(mixg('duty'), 1.22 * S / L), T = L / Math.max(sp, .05);
    this.phase = mod1(this.phase + dt / T * (sp > .12 && !this.air ? 1 : 0)); const ph = this.phase, w2 = TAU * ph;
    const cant = smooth(2.4, 3, this.g), trot = clamp(1 - Math.abs(this.g - 2)), walk = clamp(1 - Math.abs(this.g - 1)), gal = smooth(3.3, 4, this.g);
    // ---- height over ground from the four corners
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), gF = this.groundY(this.pos.x + s * .55 * S, this.pos.z + c * .55 * S), gH = this.groundY(this.pos.x - s * .6 * S, this.pos.z - c * .6 * S), gL = this.groundY(this.pos.x + c * .3, this.pos.z - s * .3), gR = this.groundY(this.pos.x - c * .3, this.pos.z + s * .3);
    const slope = Math.atan2(gF - gH, 1.15 * S), side = Math.atan2(gL - gR, .6);
    let pT = this.air ? clamp(this.vy * .075, -.34, .36) : slope * .92; this.pitch = damp(this.pitch, pT, this.air ? 7 : 11, dt); this.roll = damp(this.roll, side * .25 - clamp(this.yawRate * sp * .018, -.28, .28), 7, dt);
    if (!this.air) this.bodyY = damp(this.bodyY, (gF + gH) / 2, 16, dt); else this.bodyY = this.pos.y;
    this.group.rotation.set(0, this.yaw, 0);
    const lf = (this.air ? this.pos.y : this.bodyY) - this.pos.y;
    // ---- trunk
    const breathe = Math.sin(this.breath); this.breath += dt * lerp(1.7, 9, this.effort); this.uni.uBreath.value = breathe * lerp(.0045, .011, this.effort);
    let bob = 0, rock = 0, flex = 0; const bobA = mixg('bob') * moving * (this.air ? 0 : 1);
    bob += (walk * -Math.cos(2 * w2 - .6) + trot * -Math.cos(2 * (w2 - TAU * .195)) * 1 + cant * Math.cos(w2 + .3)) * bobA; rock = -cant * Math.cos(w2 - .75) * lerp(.075, .085, gal) * (this.air ? 0 : 1); flex = cant * Math.sin(w2 - .55) * lerp(.10, .24, gal) * (this.air ? 0 : 1);
    const low = -.012 * moving - .035 * cant - .05 * gal; this.crouch = damp(this.crouch, 0, 7, dt); this.rear = damp(this.rear, 0, 1.6, dt);
    const R = B.root; R.position.y = 1.28 + lf / S + bob + low - this.crouch * .13; R.position.x = Math.sin(w2) * .012 * walk * moving; R.position.z = 0;
    const p0 = -this.pitch + rock - this.rear * .5; R.rotation.set(p0, 0, this.roll + Math.sin(w2) * .018 * walk * moving, 'YXZ'); R.position.y += Math.sin(this.rear * .5) * .42;
    B.pelvis.rotation.set(-flex * .75 - (this.air ? .16 * clamp(-this.vy * .3 + .4) : 0), -this.yawRate * .05 * moving, Math.sin(w2 + .4) * .045 * walk * moving); B.chest.rotation.set(flex * .22, this.yawRate * .05 * moving, 0);
    // ---- neck and head
    this.graze = damp(this.graze, this.grazeT, 2.2, dt); const G = this.graze, nodA = mixg('nod') * moving * (this.breed.nodK || 1), nod = (walk * Math.cos(2 * w2 + .4) + trot * Math.cos(2 * w2) + cant * Math.cos(w2 - .35)) * nodA * (this.air ? .2 : 1);
    this.look = damp(this.look, clamp(this.yawRate * .28 + (this.lookT || 0), -1.1, 1.1), 4, dt); this.reach = damp(this.reach, this.reachT || 0, 3.5, dt);
    const idle = (1 - moving) * (1 - G), n1 = nod + .05 * moving + .10 * cant + .22 * gal + Math.sin(t * .5) * .03 * idle + (this.air ? .12 + .1 * clamp(-this.vy * .2, -1, 1) : 0) + this.reach * .55 - this.rear * .1 - this.crouch * .12, lk = this.look + Math.sin(t * .23) * Math.sin(t * .11 + 1) * .30 * idle;
    B.neck1.rotation.set(n1 + G * GK[0], lk * .30, 0, 'YXZ'); B.neck2.rotation.set(n1 * .35 + G * .40 + .02 * breathe * idle + (GK[1] - .40) * G, lk * .30, 0, 'YXZ'); B.neck3.rotation.set(-nod * .3 + G * .06, lk * .26, 0, 'YXZ');
    B.head.rotation.set((this.breed.headP || 0) * (1 - G) - n1 * .85 - rock * .8 + this.pitch * .35 + gal * -.12 + G * GK[2] + Math.sin(t * .7) * .035 * idle + this.reach * -.15 + this.rear * .3, lk * .16, lk * .12, 'YXZ');
    this.chew = damp(this.chew, (this.chewT || 0) + (G > .9 ? 1 : 0), 5, dt); B.jaw.rotation.set(this.chew * (.05 + .05 * Math.sin(t * 9)) + (this.neighT > 0 ? .22 : 0), 0, this.chew * .05 * Math.sin(t * 4.5)); if (this.neighT > 0) this.neighT -= dt;
    this.earT -= dt; if (this.earT < 0) { this.earT = .6 + Math.random() * 3; this.ear[2] = Math.random() * 1.1 - .3; this.ear[3] = Math.random() * 1.1 - .3; }
    for (const [i, e, q] of [[0, B.ear_L, 1], [1, B.ear_R, -1]]) { this.ear[i] = damp(this.ear[i], lerp(this.ear[i + 2], -.1, gal), 9, dt); if (this.breed.ears) e.rotation.set(0, -q * (.28 + .22 * Math.sin(t * 1.7 + i * .4) + .15 * this.ear[i] + .5 * clamp(this.neighT || 0)), 0); else e.rotation.set(-gal * .55 * (this.breed.kind ? .4 : 1), q * this.ear[i] * (this.breed.cat ? .3 : .8), -q * .08); }
    if (this.breed.ears) { const up = this.trunkUp = damp(this.trunkUp || 0, this.neighT > 0 ? 1 : 0, 4, dt), re = this.reach, w = moving * .10; for (let i = 0; i < 4; i++) { const q = i + 1; B['trunk' + q].rotation.set(Math.sin(t * .9 - i * .7) * (.05 + .02 * i) + Math.sin(w2 - i * .5) * w + (this.pitch - rock) * (i ? 0 : .8) + G * [.1, .2, -.5, -1.0][i] - up * [1.0, .55, .5, .45][i] - re * [.7, .5, .3, .2][i], 0, Math.sin(t * .63 - i * .8) * (.05 + .025 * i) - this.look * .25); } }
    // ---- tail: a damped spring that follows speed, turns and swishes
    const TL = this.tail; this.swish -= dt; if (this.swish < 0) { this.swish = 1.8 + Math.random() * 6; TL.vs += (Math.random() < .5 ? -1 : 1) * (5 - 3 * gal); }
    const at = .04 + clamp(sp / 14) * .95 + (this.breed.tail || 0) * clamp(sp / 4) * .6 + this.pitch * .5; TL.va += ((at - TL.a) * 50 - TL.va * 7 - (bob - (this.pb || 0)) / Math.max(dt, .004) * 1.6) * dt; TL.a += TL.va * dt; TL.vs += ((-this.yawRate * .25 * moving - TL.s) * 34 - TL.vs * 4.2) * dt; TL.s += TL.vs * dt; this.pb = bob;
    TL.a = clamp(TL.a, -.2, 1.7); TL.s = clamp(TL.s, -1, 1);
    const ta = [.62, .30, .05, -.12, -.2]; for (let i = 0; i < 5; i++) { const b = B['tail' + (i + 1)]; b.rotation.set(TL.a * ta[i] + Math.sin(t * 7 - i * .9) * .05 * clamp(sp / 8), 0, TL.s * (.28 + i * .05) + Math.sin(t * 1.3 - i * .7) * .025 + Math.sin(t * 5 - i) * .03 * clamp(sp / 8)); }
    const wd = U.uWind.value, wl = (wd.x * c - wd.y * s) * wd.z, wz = (wd.x * s + wd.y * c) * wd.z; this.sway.x = damp(this.sway.x, wl * .05 - this.yawRate * .03, 5, dt); this.sway.y = damp(this.sway.y, clamp(sp * .009 - (this.air ? this.vy * .02 : 0), -.1, .16) + bob * -1.2, 9, dt); this.sway.z = damp(this.sway.z, wz * .05 - sp * .012, 5, dt); this.hairU.uSway.value.copy(this.sway); this.hairU.uFlow.value = .006 + .012 * wd.z + sp * .0022;
    // ---- legs
    this.group.updateMatrixWorld(true); const stl = duty * L * dir, sv = sp > .12;
    for (const l of this.legs) {
      let tk = 0, off = A.off[l.i] + wrapPi((C.off[l.i] - A.off[l.i]) * TAU) / TAU * gf, th = 0, load = 0, y;
      if (this.air) { // folded over the fence; fore legs unfold first for landing
        const up = this.vy > -.6 ? 1 : clamp(1 + (this.vy + .6) * .45), k = l.fore ? up : clamp(this.airT * 2.6 - .35) * (this.vy > -3.6 ? 1 : .6); l.tuck = damp(l.tuck, k, 11, dt); l.stance = false; l.s = .8; l.idle = 0; l.air = true;
        this.home(l, _w, l.fore ? lerp(.55, .02, l.tuck) * S : lerp(-.75, -.12, l.tuck) * S); _w.y = this.pos.y + lerp(l.fore ? .02 : .06, l.fore ? .60 : .46, l.tuck) * S; l.w.lerp(_w, 1 - Math.exp(-26 * dt)); th = lerp(l.fore ? -.1 : .7, l.fore ? 1.75 : 1.25, l.tuck); l.from.copy(l.w);
      } else if (sv) {
        if (l.air) { l.air = false; l.tuck = 0; l.from.copy(l.w); }
        const p = mod1(ph - off);
        if (p < duty) {
          const q = p / duty; if (!l.stance) { l.stance = true; l.w.y = this.groundY(l.w.x, l.w.z); if (this.onStep) this.onStep(l, sp); }
          load = Math.sin(q * PI) * (.10 + .20 * clamp(sp / 9)); th = smooth(.72, 1, q) * (.55 + .35 * clamp(sp / 8)) * (dir > 0 ? 1 : .2) - (1 - smooth(0, .15, q)) * .12 * moving;
          this.home(l, _w); const far = Math.hypot(l.w.x - _w.x, l.w.z - _w.z), lim = .72 * S; if (far > lim) { const f = lim / far; l.w.x = _w.x + (l.w.x - _w.x) * f; l.w.z = _w.z + (l.w.z - _w.z) * f; } l.w.y = this.groundY(l.w.x, l.w.z);
        } else {
          const q = (p - duty) / (1 - duty); if (l.stance) { l.stance = false; l.from.copy(l.w); }
          const rem = (1 - q) * (1 - duty) * T, yw = this.yaw; this.yaw += this.yawRate * rem; this.home(l, _w, stl * .5 + (l.fore ? .05 : .03) * cant); this.yaw = yw; const mv = this.speed * rem, my = this.yaw + this.yawRate * rem * .5; _w.x += Math.sin(my) * mv; _w.z += Math.cos(my) * mv; _w.y = this.groundY(_w.x, _w.z);
          const e = q < .5 ? 2 * q * q * .96 + q * .04 : 1 - (1 - q) * (1 - q) * 2 * .96 - (1 - q) * .04, h = mixg('lift') * act * S * (l.fore ? 1 : .82) * Math.pow(Math.sin(Math.pow(q, l.fore ? .8 : .85) * PI), .9) * clamp(sp / 1.2, .45, 1);
          l.w.lerpVectors(l.from, _w, e); l.w.y += h; const base = this.groundY(l.w.x, l.w.z); l.w.y = Math.max(l.w.y, base + h * .4);
          th = (Math.sin(Math.pow(q, .62) * PI) * (l.fore ? 1.35 : .95) * clamp(.55 + sp / 14) * act + (1 - q) * .55 - smooth(.7, 1, q) * .12) * (dir > 0 ? 1 : .5);
        }
        l.idle = 0;
      } else { // standing: step back under the body when needed, one diagonal at a time
        if (l.air) { l.air = false; l.tuck = 0; l.idle = .5; }
        this.home(l, _w); _w.y = this.groundY(_w.x, _w.z); const d = Math.hypot(l.w.x - _w.x, l.w.z - _w.z);
        if (!l.stance && !l.idle) l.idle = .35; if (l.stance && !l.idle && d > .15 && !this.legs.some(o => o.idle > 0 && o.i !== 3 - l.i)) { l.idle = .001; l.from.copy(l.w); l.stance = false; }
        if (l.idle) { l.idle = Math.min(1, l.idle + dt * 2.8); const q = l.idle, e = q * q * (3 - 2 * q); l.w.lerpVectors(l.from, _w, e); l.w.y += Math.sin(q * PI) * .07; th = Math.sin(q * PI) * .5; if (q >= 1) { l.idle = 0; l.stance = true; l.w.y = _w.y; if (this.onStep) this.onStep(l, .6); } }
        else { l.w.y = this.groundY(l.w.x, l.w.z); if (l.i === 3 - (Math.floor(t / 14) % 2) && G < .1 && (t % 14) > 5) th = .5 * smooth(5, 6, t % 14) * smooth(14, 13, t % 14); }
      }
      if (this.pawT > 0 && l.i === 0 && !sv) { this.pawT -= dt; const q = mod1(this.pawT * 1.1); l.w.y += Math.sin(q * PI) * .22; _v.set(s, 0, c); this.home(l, l.w, Math.cos(q * TAU) * .16); l.w.y = this.groundY(l.w.x, l.w.z) + Math.max(0, Math.sin(q * TAU)) * .2; th = .5; }
      l.pitch = damp(l.pitch, th, 30, dt); this.solveLeg(l, l.pitch, load, slope);
    }
  }
  solveLeg(l, th, load, slope) {
    const S = this.breed.size; _m.copy(l.par.matrixWorld).invert(); _v.copy(l.w).applyMatrix4(_m); // target in the parent bone frame
    const q = l.par.getWorldQuaternion(_q); _w.set(0, 1, 0).applyQuaternion(q.invert()); const up = Math.atan2(_w.z, _w.y), sl = up - (this.air ? 0 : slope), a = sl + th; // world up seen from the bone
    const heel = this.air ? 0 : Math.max(0, Math.sin(Math.min(th, 1.2))) * .062, ca = Math.cos(a), sa = Math.sin(a), Tx = l.T[0] - l.pr[0]; let Ty = l.T[1] - l.pr[1], Tz = l.T[2] - l.pr[2];
    let fy = _v.y + l.fv[0] * ca - l.fv[1] * sa + heel - load * .06, fz = _v.z + l.fv[0] * sa + l.fv[1] * ca + load * .02;
    // the shoulder blade slides: gives the fore leg its long reach
    let sh = 0; if (l.fore) { sh = clamp((fz - (l.sole[2] + l.fv[1] - l.pr[2])) * .22, -.12, .10); Tz += sh; Ty += clamp((fy - (.205 - l.pr[1])) * .18, -.04, .10); }
    const dx = _v.x - Tx, dy = Ty - fy, roll = Math.atan2(dx, dy) * (this.air ? .4 : 1), dp = Math.hypot(dx, dy); let D = Math.hypot(dp, fz - Tz);
    const k = l.fore ? 1.55 : 1.0, mx = l.L[1] + l.L[2] - .003, Lv = clamp(l.Lv0 * Math.pow(D / l.D0, k), Math.abs(l.L[1] - l.L[2]) + .05, mx), Dc = Math.min(D, l.L[0] + Lv - .004), ey = Ty - dp * Dc / D, ez = Tz + (fz - Tz) * Dc / D;
    const j1 = joint2(Ty, Tz, ey, ez, l.L[0], Lv, l.fore ? 1 : -1), j2 = joint2(j1[0], j1[1], ey, ez, l.L[1], l.L[2], l.fore ? -1 : 1), a3 = Math.atan2(ez - j2[1], ey - j2[0]);
    const d1 = wrapPi(j1[2] - l.A[0]), d2 = wrapPi(j2[2] - l.A[1]), d3 = wrapPi(a3 - l.A[2]), d4 = a - load * .55 + (this.air ? .1 * th : 0), d5 = a;
    const b = l.bones; b[0].position.set(Tx, Ty, Tz); b[0].quaternion.setFromAxisAngle(AZ, roll).multiply(_qx.setFromAxisAngle(AX, d1));
    b[1].quaternion.setFromAxisAngle(AX, d2 - d1); b[2].quaternion.setFromAxisAngle(AX, d3 - d2); b[3].quaternion.setFromAxisAngle(AX, wrapPi(d4 - d3)).premultiply(_qz.setFromAxisAngle(AZ, -roll)); b[4].quaternion.setFromAxisAngle(AX, d5 - d4);
  }
}
