// ============================================================================
//  LONG REIN  -  a 3D horse riding game. Everything you see is generated here:
//  no models, textures or sounds are downloaded, only the Three.js library.
// ============================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapPi = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const mod1 = x => x - Math.floor(x);
const $ = id => document.getElementById(id);
const col = h => new THREE.Color(h);

function RNG(seed) {                       // small fast seeded generator
  let s = seed >>> 0 || 1;
  const r = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r();
  r.pick = a => a[Math.floor(r() * a.length)];
  return r;
}

// ---- value / gradient noise ------------------------------------------------
const PERM = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{ const r = RNG(1977), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = r() * TAU; GX[i] = Math.cos(a) * 1.5; GY[i] = Math.sin(a) * 1.5; } }
function noise(x, y) {                     // gradient noise, about -1..1
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = yi & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = PERM[PERM[X] + Y], b = PERM[PERM[X + 1] + Y], c = PERM[PERM[X] + Y + 1], d = PERM[PERM[X + 1] + Y + 1];
  const n0 = GX[a] * fx + GY[a] * fy, n1 = GX[b] * (fx - 1) + GY[b] * fy, n2 = GX[c] * fx + GY[c] * (fy - 1), n3 = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  return n0 + (n1 - n0) * u + (n2 - n0 + (n0 - n1 - n2 + n3) * u) * v;
}
function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s; }
function ridged(x, y, o = 5) { let s = 0, a = .5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)); n *= n * w; w = clamp(n * 1.6); s += a * n; x = x * 2.05 + 31.7; y = y * 2.05 + 11.3; a *= .5; } return s; }

// ---- tileable textures -----------------------------------------------------
function tileNoise(n, cells, seed, oct = 4, fx = 1, fy = 1) {
  const out = new Float32Array(n * n), r = RNG(seed);
  let amp = .5, tot = 0;
  for (let o = 0; o < oct; o++) {
    const cx = cells * fx << o, cy = cells * fy << o, g = new Float32Array(cx * cy);
    for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < n; y++) { const gy = y / n * cy, y0 = Math.floor(gy), ty = gy - y0, sy = ty * ty * (3 - 2 * ty), a = (y0 % cy) * cx, b = ((y0 + 1) % cy) * cx;
      for (let x = 0; x < n; x++) { const gx = x / n * cx, x0 = Math.floor(gx), tx = gx - x0, sx = tx * tx * (3 - 2 * tx), i = x0 % cx, j = (x0 + 1) % cx;
        const p = g[a + i] + (g[a + j] - g[a + i]) * sx, q = g[b + i] + (g[b + j] - g[b + i]) * sx; out[y * n + x] += amp * (p + (q - p) * sy); } }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
function cellNoise(n, cells, seed) {       // distance to cell borders: cracks, pebbles
  const r = RNG(seed), px = [], py = [], out = new Float32Array(n * n);
  for (let i = 0; i < cells * cells; i++) { px.push(r()); py.push(r()); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const gx = x / n * cells, gy = y / n * cells, x0 = Math.floor(gx), y0 = Math.floor(gy); let d1 = 9, d2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = ((y0 + j + cells) % cells) * cells + (x0 + i + cells) % cells, dx = x0 + i + px[k] - gx, dy = y0 + j + py[k] - gy, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    out[y * n + x] = clamp((Math.sqrt(d2) - Math.sqrt(d1)) * 1.6);
  }
  return out;
}
function packTex(n, chans) {
  const d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = clamp(chans[c][i]) * 255;
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
function leafTex(w, h, draw) { // cut-out texture whose hidden pixels stay light, so leaves have no dark rims
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h); const d = g.getImageData(0, 0, w, h).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 90) d[i] = d[i + 1] = d[i + 2] = 205;
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---- uniforms shared by every shader in the world --------------------------
const WORLD = 1600, CELL = 2, HN = WORLD / CELL + 1;
const U = {
  uTime: { value: 0 }, uWind: { value: v3(1, .3, .4) },              // xz direction, z = strength
  uSnow: { value: 0 }, uSnowLine: { value: -99 }, uWet: { value: 0 }, uIce: { value: 0 },
  uSunDir: { value: v3(0, 1, 0) }, uSunCol: { value: col(0xffffff) }, uHor: { value: col(0xb4cfe4) }, uZen: { value: col(0x2a66b3) }, uAmb: { value: 1 },
  uCover: { value: .4 }, uDark: { value: 0 }, uHorse: { value: v3() },
  uHeight: { value: null }, uSplat: { value: null }, uNoise: { value: null }, uDetail: { value: null },
  uG1: { value: col(0x5d7a2c) }, uG2: { value: col(0x86963f) }, uDirt: { value: col(0x7b5c3c) }, uRock: { value: col(0x77726a) }, uSand: { value: col(0xd9b982) },
  uGrass: { value: 1 }, uFlower: { value: 1 }
};
const GLSL_COMMON = /* glsl */`
uniform float uTime,uSnow,uSnowLine,uWet,uCover,uIce; uniform vec3 uWind,uSunDir,uSunCol,uHorse; uniform sampler2D uNoise;
`;
const GLSL_HEIGHT = /* glsl */`
uniform highp sampler2D uHeight; uniform sampler2D uSplat;
float hAt(vec2 p){ vec2 g=clamp((p+${(WORLD / 2).toFixed(1)})/${CELL.toFixed(1)},0.,${(HN - 1.01).toFixed(2)}); ivec2 i=ivec2(floor(g)); vec2 f=g-vec2(i);
  float a=texelFetch(uHeight,i,0).r,b=texelFetch(uHeight,i+ivec2(1,0),0).r,c=texelFetch(uHeight,i+ivec2(0,1),0).r,d=texelFetch(uHeight,i+ivec2(1,1),0).r;
  return f.x+f.y<1.? a+(b-a)*f.x+(c-a)*f.y : d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
vec4 splatAt(vec2 p){ return texture2D(uSplat,(p+${(WORLD / 2).toFixed(1)})/${WORLD.toFixed(1)}); }
`;
const GLSL_SNOW = /* glsl */`
float snowAt(vec3 p,float up){ float n=texture2D(uNoise,p.xz*.013).r; float n2=texture2D(uNoise,p.xz*.11).g;
  float line=smoothstep(-14.,14.,p.y-uSnowLine+(n-.5)*44.); return clamp(uSnow*line*1.25,0.,1.)*smoothstep(.30,.62,up+(n2-.5)*.35*(1.6-uSnow)); }
float cloudShade(vec2 p){ vec2 q=p*.0011+uWind.xy*uTime*.0022; float n=texture2D(uNoise,q).r*.65+texture2D(uNoise,q*2.7+.3).r*.35; return mix(1.,.45,smoothstep(.62-uCover*.3,.82-uCover*.25,n)*(1.-uCover*.6)); }
`;
// add wind, snow, wetness and other tricks to a standard three.js material
function patch(mat, o = {}) {
  mat.onBeforeCompile = s => {
    for (const k in U) s.uniforms[k] = U[k];
    if (o.uniforms) Object.assign(s.uniforms, o.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL_COMMON}\nvarying vec3 vW; varying vec3 vWN; ${o.vHead || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vNormal || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vert || ''}
        { vec4 q=vec4(transformed,1.); vec3 nn=objectNormal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; nn=mat3(instanceMatrix)*nn;
        #endif
        vW=(modelMatrix*q).xyz; vWN=normalize(mat3(modelMatrix)*nn); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL_COMMON}${GLSL_SNOW}\nvarying vec3 vW; varying vec3 vWN; ${o.fHead || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${o.map || ''}`)
      .replace('#include <alphatest_fragment>', `${o.alpha || ''}\n#include <alphatest_fragment>`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.color || ''}
        ${o.snow ? `{ float up=${o.snowUp || 'normalize(vWN).y'}; float sn=snowAt(vW,up)*${o.snow === true ? '1.' : o.snow}; diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*uWet),vec3(.76,.80,.86)*(.84+.22*texture2D(uNoise,vW.xz*.07).g+.10*texture2D(uNoise,vW.xz*.9).a),sn); }` : ''}
        ${o.cloud ? 'diffuseColor.rgb*=cloudShade(vW.xz);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal || ''}`)
      .replace('#include <opaque_fragment>', `${o.final || ''}\n#include <opaque_fragment>`);
    mat.userData.shader = s;
  };
  const key = JSON.stringify([o.vHead, o.vert, o.vNormal, o.fHead, o.map, o.alpha, o.color, o.snow, o.snowUp, o.cloud, o.rough, o.normal, o.final]);
  mat.customProgramCacheKey = () => key;
  return mat;
}
// hash used in shaders for per-plant variety
const GLSL_HASH = 'float hash2(vec2 p){ p=fract(p*vec2(.1031,.1097)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.3); }';
