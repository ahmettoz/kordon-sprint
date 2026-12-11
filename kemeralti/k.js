// Kemeraltı — İzmir çarşı yürüyüş oyunu (Kordon Sprint'in kardeşi)
// Tamamen orijinal, prosedürel içerik. Görünüm: çizgi film ışığı + mürekkep kenar çizgisi + Ege Pastel palet.
import * as THREE from '../js/three.module.min.js';
import { mergeGeometries } from '../js/BufferGeometryUtils.js';
import { EffectComposer } from '../js/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../js/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from '../js/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '../js/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from '../js/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from '../js/jsm/postprocessing/GTAOPass.js';
import { GFX } from './gfx.js';
import { syncPSX } from './psx.js';
import { kemFacade, facadeMat, facadeNight } from './facade.js';
import { realify, hideInk, updateEnv, foliageSwap, frondGeo, frondMat } from './realmat.js';
import { newAnim, newPose, stepPose, applyRig, react as reactA, speakerPos, heroSpeaking, mouthOn } from './anim.js';
import { person, setPeopleEnv, peopleCull } from './people.js';
import { CAST } from './cast.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DBG = /[?&]dbg/.test(location.search);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const pick = a => a[Math.floor(rnd() * a.length)];
let seed2 = 91; const drnd = () => { seed2 = (seed2 * 16807) % 2147483647; return (seed2 - 1) / 2147483646; }; // detay için ayrı zar (dünya yerleşimini bozmaz)
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const sstep = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

// ---------- Ege Pastel palet ----------
const P = { sand: 0xeadbc8, sky: 0xa8d5e2, olive: 0x9baa6b, pink: 0xd96c9a, cream: 0xf6efe2, stone: 0xd9cbb5, stoneD: 0xb9a88f, terra: 0xd08a6a, ink: 0x2a2420, sea: 0x7cc3d3, acc: 0xff5b1f };
const WALLS = [0xeadbc8, 0xf4ece0, 0xe9d3c0, 0xeec3cf, 0xcfe3ea, 0xdfe3c2, 0xf2e6d0, 0xe5cdb4, 0xf3dad6, 0xd4e0e6, 0xe8d9c5, 0xd8dcb4];
const AWN = [[0xd96c9a, 0xf6efe2], [0x9baa6b, 0xf6efe2], [0xa8d5e2, 0xf6efe2], [0xd08a6a, 0xf6efe2], [0xe9c46a, 0xf6efe2], [0x6f9fb3, 0xf6efe2]];

// ---------- renderer, sahne, ışık ----------
const canvas = $('c'); document.body.classList.toggle('real', GFX.real);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? (GFX.low ? 1.1 : 1.25) : GFX.low ? 1.25 : 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe0ea);
scene.fog = new THREE.Fog(0xd4e7ee, 120, 430);
const camera = new THREE.PerspectiveCamera(55, 1, .3, 900);
// gökyüzü kubbesi: ufukta arka plan rengi, tepede daha koyu mavi (düz bej gökyüzü yerine)
const SKY_U = { uH: { value: new THREE.Color() }, uT: { value: new THREE.Color() }, uSD: { value: new THREE.Vector3(0, 1, 0) }, uSC: { value: new THREE.Color() }, uR: { value: GFX.real ? 1 : 0 } };
const SKY = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 12), new THREE.ShaderMaterial({ uniforms: SKY_U, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 uH, uT, uSD, uSC; uniform float uR; varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float k = smoothstep(-.02, .45, d.y); vec3 c = mix(uH, uT, k);
      if (uR > 0.) { float sd = max(dot(d, normalize(uSD)), 0.);
        c = mix(c, uH * 1.04, (1. - smoothstep(0., .14, d.y)) * .45); // ufuk pusu
        c += uSC * (pow(sd, 5.) * .16 + pow(sd, 48.) * .35 + smoothstep(.99965, .9999, sd) * 14.) * smoothstep(-.03, .02, d.y); }
      gl_FragColor = vec4(c, 1.); }` }));
SKY.renderOrder = -1; SKY.frustumCulled = false; scene.add(SKY);
const _skyTop = new THREE.Color();
const _inkD = new THREE.Color(0x2a2420), _inkN = new THREE.Color(0x06070c);
const TLIGHT = new THREE.PointLight(0xffc06a, 0, 34, 1.4); TLIGHT.position.set(0, 4, 4); scene.add(TLIGHT); // gece kule aydınlatması
let envK = '', envT = 0;
function skyTick() { if (GFX.real) facadeNight(TOD.n, TOD.p); if (typeof INK_M !== 'undefined') INK_M.color.copy(_inkD).lerp(_inkN, TOD.n); TLIGHT.intensity = TOD.n * 60; SKY.position.copy(camera.position); SKY_U.uH.value.copy(scene.background); _skyTop.setHex(0x4f86c6).lerp(new THREE.Color(0x4a6aa6), Math.min(1, TOD.p * 1.2)).lerp(new THREE.Color(0x0b1026), TOD.n); SKY_U.uT.value.copy(_skyTop);
  if (GFX.real) { SKY_U.uSD.value.set(TOD.sx, TOD.sy, 30).normalize(); SKY_U.uSC.value.copy(sun.color).multiplyScalar(Math.min(1, sun.intensity / 2.6));
    const k = (TOD.p * 40 | 0) + ':' + (TOD.n * 40 | 0), now = performance.now();
    if (k !== envK && now - envT > 1500) { envK = k; envT = now; updateEnv(renderer, scene, SKY_U.uH.value, SKY_U.uT.value, _envG.copy(hemi.groundColor).multiplyScalar(.55), SKY_U.uSD.value, SKY_U.uSC.value); scene.environmentIntensity = .9 * (1 - TOD.n * .6); } } }
const _envG = new THREE.Color();
const hemi = new THREE.HemisphereLight(0xf4f1ea, 0xb8a98f, 1.4); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(-40, 70, 30); sun.castShadow = true;
{ const sm = GFX.low ? 1024 : GFX.high ? 3072 : 2048; sun.shadow.mapSize.set(sm, sm); } Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);
// günün saati: 0 = öğle, 1 = gün batımı (gece yok). Işık, gök, sis ve renk sıcaklığı birlikte kayar.
const TOD = { p: 0, n: 0, sx: -40, sy: 70 }, _ca = new THREE.Color(), _cb = new THREE.Color();
const TC = { sun: [0xfff1dc, 0xffbd80], sky: [0xa9d6ea, 0xf2cdb5], fog: [0xd4e7ee, 0xf3dccb], hs: [0xf4f1ea, 0xffe2c8], hg: [0xb8a98f, 0x9c8aa6] };
const lc = (o, k, p) => o.setHex(TC[k][0]).lerp(_cb.setHex(TC[k][1]), p);
// gece: n 0..1 (gün batımı renklerinden ay ışığına)
const NC = { sun: 0x8fa6d8, sky: 0x1b2540, fog: 0x253150, hs: 0x7d8cc0, hg: 0x2c2b3d };
function setTOD(p, n = TOD.n) { p = Math.max(0, Math.min(1, p)); n = Math.max(0, Math.min(1, n)); TOD.p = p; TOD.n = n; const e = p * p * (3 - 2 * p), m = n * n * (3 - 2 * n);
  lc(sun.color, 'sun', e); sun.intensity = (2.6 - e * .8) * (1 - m * .82); TOD.sx = -40 - e * 60 + m * 70; TOD.sy = 70 - e * 44 + m * 30;
  lc(scene.background, 'sky', e); lc(scene.fog.color, 'fog', e); lc(hemi.color, 'hs', e); lc(hemi.groundColor, 'hg', e); hemi.intensity = (1.4 - e * .3) * (1 - m * .6) * (GFX.real ? .42 : 1);
  if (m > 0) for (const [o, k] of [[sun.color, 'sun'], [scene.background, 'sky'], [scene.fog.color, 'fog'], [hemi.color, 'hs'], [hemi.groundColor, 'hg']]) o.lerp(_ca.setHex(NC[k]), m);
  renderer.toneMappingExposure = (GFX.real ? 1.0 : 1.05) + m * .15;
  if (INK) { INK.uniforms.uWarm.value = e * (1 - m); INK.uniforms.uN.value = m; } }
let INK = null;

// ---------- toon malzemeler (3 ton) ----------
const GRAD = (() => { const d = new Uint8Array([120, 120, 120, 255, 192, 192, 192, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const MATS = new Map();
function tm(color, o = {}) { const k = color + JSON.stringify(Object.keys(o)) + (o.map ? o.map.uuid : ''); if (!o.map && !o.side && MATS.has(k)) return MATS.get(k); const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...o }); if (!o.map && !o.side) MATS.set(k, m); return m; }
function canvasTex(w, h, draw, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const hex = c => '#' + new THREE.Color(c).getHexString();

// elle boyanmış gibi dokular
const cobbleTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9cbb5'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const ox = (y % 2) * 16; g.fillStyle = pick(['#e3d6c1', '#d4c4ab', '#ddd0ba', '#cfbfa6']); g.beginPath(); g.roundRect(x * 32 + ox + 2, y * 32 + 2, 28, 28, 7); g.fill(); }
  g.strokeStyle = 'rgba(90,70,50,.18)'; g.lineWidth = 2; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const ox = (y % 2) * 16; g.beginPath(); g.roundRect(x * 32 + ox + 2, y * 32 + 2, 28, 28, 7); g.stroke(); }
});
cobbleTex.repeat.set(1, 1);
const plazaTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#efe5d4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(160,140,110,.10)' : 'rgba(255,255,255,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  g.strokeStyle = '#a7b3b8'; g.lineWidth = 4.5; g.lineCap = 'round'; // Konak usulü dalgalı mozaik, bizim yorumumuz
  for (let y = 16; y < h; y += 64) { g.beginPath(); for (let x = -10; x <= w + 10; x += 4) g.lineTo(x, y + Math.sin(x / w * Math.PI * 4) * 12); g.stroke(); }
});
function facadeTex(wall, kind) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = hex(wall); g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(80,60,40,.12)'; g.fillRect(0, 122, w, 5);
    const sh = pick(['#6f9fb3', '#9baa6b', '#d96c9a', '#b98a5e', '#7b8fa0']);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
      const x = 22 + i * 78, y = 24 + r * 128, ww = 52, hh = 78;
      if (kind === 1) { g.fillStyle = 'rgba(70,50,40,.15)'; g.beginPath(); g.roundRect(x - 4, y - 4, ww + 8, hh + 8, [30, 30, 4, 4]); g.fill(); }
      g.fillStyle = '#3b4650'; g.beginPath(); g.roundRect(x, y, ww, hh, kind === 1 ? [26, 26, 2, 2] : 3); g.fill();
      g.fillStyle = 'rgba(200,230,240,.35)'; g.fillRect(x + 6, y + 8, 10, hh - 16);
      if (kind !== 1) { g.fillStyle = sh; g.fillRect(x - 12, y, 11, hh); g.fillRect(x + ww + 1, y, 11, hh); g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 4; k < hh; k += 8) { g.fillRect(x - 12, y + k, 11, 2); g.fillRect(x + ww + 1, y + k, 11, 2); } }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 4, y + hh, ww + 8, 5);
      if (kind === 2 && r === 0) { g.fillStyle = 'rgba(60,50,45,.85)'; g.fillRect(x - 6, y + hh - 26, ww + 12, 4); for (let k = 0; k < 7; k++) g.fillRect(x - 4 + k * 10, y + hh - 26, 2, 24); }
    }
  });
}
const FACADES = WALLS.map((c, i) => { const t = facadeTex(c, i % 3); return GFX.real ? facadeMat(tm, kemFacade(c, i % 3, i + 1)) : tm(0xffffff, { map: t }); }); // gerçekçi: lekeli sıva, yansıyan cam, gece ışığı
// dükkân tabelaları tek atlas
const SHOPS = ['BOYOZ', 'KUMRU', 'GEVREK', 'BAKIRCI', 'BAHARAT', 'KUMAŞ', 'TERZİ', 'ÇAY OCAĞI', 'KUYUMCU', 'ŞEKERCİ', 'TESBİH', 'OYUNCAK', 'AKTAR', 'KAHVECİ', 'LOKANTA', 'ZÜCCACİYE'];
const signAtlas = canvasTex(512, 512, (g, w, h) => {
  SHOPS.forEach((n, i) => { const y = i * 32; g.fillStyle = pick(['#2f3b45', '#4a3a33', '#355546', '#5a2f40']); g.fillRect(0, y, w, 32); g.fillStyle = '#f6efe2'; g.font = '600 20px Geist, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, y + 17); g.fillStyle = '#e9c46a'; g.fillRect(8, y + 4, 3, 24); g.fillRect(w - 11, y + 4, 3, 24); });
}, false);
const signM = tm(0xffffff, { map: signAtlas });
function signGeo(w, h, i) { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / SHOPS.length); return g; }

// ---------- statik dünya: hepsi STAT grubuna, sonda malzemeye göre birleştirilir ----------
const STAT = new THREE.Group(); scene.add(STAT);
function box(w, h, d, mat, x, y, z, ry = 0, parent = STAT) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; }
function cyl(rt, rb, h, seg, mat, x, y, z, parent = STAT) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); parent.add(m); return m; }
function addMesh(geo, mat, x, y, z, ry = 0, parent = STAT) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; }

// ---------- yürünebilir alanlar ----------
// meydan (Konak), sokaklar (çizgi + genişlik), avlular
const PLAZA = { x0: -44, x1: 40, z0: -32, z1: 32 };
const STREETS = [
  { n: 'Anafartalar', w: 6.5, p: [[38, -4], [62, -7], [88, -3], [112, 4], [140, 2], [166, 8]] },
  { n: 'Kuzey aralık', w: 4.6, p: [[62, -7], [64, -30], [72, -52]] },
  { n: 'Han yolu', w: 5, p: [[88, -3], [90, 22]] },
  { n: 'Doğu aralık', w: 4.4, p: [[101, 33], [124, 31], [140, 2]] },
  { n: 'Bakırcılar', w: 4.4, p: [[112, 4], [118, -24], [72, -52]] },
];
const COURTS = [{ n: 'Han avlusu', x: 90, z: 33, hw: 11 }, { n: 'Küçük meydan', x: 72, z: -58, hw: 8 }];
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
// büyük bölgeler (Kordon, ileride Alsancak): dikdörtgen yürünebilir/sürülebilir alanlar
const ZONES = [{ n: 'Kordon', x0: PLAZA.x0, x1: -8, z0: -420, z1: PLAZA.z0 + 2 }];
function walkable(x, z, m = .35) {
  for (const r of ZONES) if (!r.locked && x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m) return true;
  if (x > PLAZA.x0 + m && x < PLAZA.x1 + 2 && z > PLAZA.z0 + m && z < PLAZA.z1 - m) return true;
  for (const c of COURTS) if (Math.abs(x - c.x) < c.hw - m && Math.abs(z - c.z) < c.hw - m) return true;
  for (const s of STREETS) for (let i = 0; i < s.p.length - 1; i++) if (segDist(x, z, ...s.p[i], ...s.p[i + 1]) < s.w / 2 - m) return true;
  return false;
}
function streetCenter(x, z) { let best = null, bd = 1e9; for (const s of STREETS) for (let i = 0; i < s.p.length - 1; i++) { const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = [px, pz, d, s.n, i]; } } return best; }
const SOLIDS = [];
const CAMBOX = []; // kamera engelleri: bina + tente kutuları {x,z,ry,hw,hd,h}
function rayBoxes(ox, oy, oz, tx, ty, tz) { let best = 1; const dx = tx - ox, dy = ty - oy, dz = tz - oz; for (const b of CAMBOX) { const qx = ox - b.x, qz = oz - b.z; if (qx * qx + qz * qz > 1600) continue; const c = Math.cos(b.ry), s = Math.sin(b.ry); const lx = qx * c - qz * s, lz = qx * s + qz * c, ldx = dx * c - dz * s, ldz = dx * s + dz * c; let t0 = 0, t1 = best; for (const [o, d, lo, hi] of [[lx, ldx, -b.hw, b.hw], [lz, ldz, -b.hd, b.hd], [oy, dy, 0, b.h]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; } let a = (lo - o) / d, e = (hi - o) / d; if (a > e) [a, e] = [e, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, e); if (t0 > t1) break; } if (t0 <= t1 && t0 > 0 && t0 < best) best = t0; } return best; } // daire engeller (kule, ağaç, tezgâh): [x, z, r]

// ---------- zemin ----------
{
  const cm = tm(0xffffff, { map: cobbleTex });
  // sokak şeritleri: segment başına kutu, uçlar yuvarlak disk
  for (const s of STREETS) for (let i = 0; i < s.p.length - 1; i++) {
    const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], L = Math.hypot(bx - ax, bz - az), g = new THREE.PlaneGeometry(s.w + .6, L).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (s.w + .6) / 4, uv.getY(k) * L / 4);
    addMesh(g, cm, (ax + bx) / 2, .02, (az + bz) / 2, Math.atan2(bx - ax, bz - az)).receiveShadow = true;
    const d = new THREE.CircleGeometry((s.w + .6) / 2, 20).rotateX(-Math.PI / 2); addMesh(d, cm, bx, .021, bz);
  }
  for (const c of COURTS) { const g = new THREE.PlaneGeometry(c.hw * 2, c.hw * 2).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * c.hw / 2, uv.getY(k) * c.hw / 2); addMesh(g, cm, c.x, .022, c.z); }
  // meydan
  const pw = PLAZA.x1 - PLAZA.x0 + 6, pd = PLAZA.z1 - PLAZA.z0, g = new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2);
  plazaTex.repeat.set(pw / 6, pd / 6); addMesh(g, tm(0xffffff, { map: plazaTex }), (PLAZA.x0 + PLAZA.x1 + 6) / 2, .01, 0);
  // geniş zemin (binaların altı)
  addMesh(new THREE.PlaneGeometry(560, 600).rotateX(-Math.PI / 2), tm(0xd6c8b2), PLAZA.x0 - 1 + 280, -.02, 0); // denize taşmasın
  // deniz (Konak kıyısı, batıda)
  // deniz + rıhtım: seaside.js
}

// ---------- Saat Kulesi (Konak): sekizgen, 4 kat, saatli; çevresinde 4 çeşme ----------
const TOWER = { x: 0, z: 0 };
{
  const G = new THREE.Group(); G.position.set(TOWER.x, 0, TOWER.z); STAT.add(G);
  const sM = tm(0xefe2c8), sD = tm(0xd9c3a0), dk = tm(0x6b5a4a);
  cyl(9, 9.6, .5, 8, sD, 0, .25, 0, G); cyl(7.4, 7.8, .5, 8, sM, 0, .7, 0, G);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; cyl(1.3, 1.5, .9, 10, sM, Math.cos(a) * 5.4, 1.2, Math.sin(a) * 5.4, G); cyl(.25, .3, 1.4, 8, sD, Math.cos(a) * 5.4, 2, Math.sin(a) * 5.4, G); }
  const tiers = [[2.6, 6.5, sM], [2.3, 5.5, sD], [2, 4.5, sM], [1.75, 3.5, sD]]; let y = .95;
  tiers.forEach(([r, h, m]) => {
    const t = cyl(r, r + .08, h, 8, m, 0, y + h / 2, 0, G); t.rotation.y = Math.PI / 8;
    const c = cyl(r + .35, r + .35, .35, 8, sM, 0, y + h, 0, G); c.rotation.y = Math.PI / 8;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const b = box(.55, h * .55, .08, dk, Math.sin(a) * r * .93, y + h * .5, Math.cos(a) * r * .93, a, G); }
    y += h + .35;
  });
  const face = canvasTex(128, 128, (g) => { g.fillStyle = '#f7f1e1'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#2a2420'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#2a2420'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.fillRect(64 + Math.sin(a) * 46 - 3, 64 - Math.cos(a) * 46 - 3, 6, 6); } g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(90, 72); g.stroke(); }, false);
  const fm = tm(0xffffff, { map: face, transparent: true });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; addMesh(new THREE.CircleGeometry(1, 24), fm, Math.sin(a) * 1.98, y - 1.9, Math.cos(a) * 1.98, a, G); }
  const dome = addMesh(new THREE.SphereGeometry(1.4, 12, 8, 0, 6.3, 0, 1.6), tm(0x8fa7ad), 0, y, 0, 0, G);
  addMesh(new THREE.ConeGeometry(.2, 2.4, 6), tm(0xe9c46a), 0, y + 2.1, 0, 0, G);
  TOWER.h = y + 3; SOLIDS.push([TOWER.x, TOWER.z, 8.2]);
}
// ---------- Yalı Camii: küçük sekizgen, çini bant, kubbe, minare ----------
{
  const G = new THREE.Group(); G.position.set(-26, 0, 16); STAT.add(G);
  const tile = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = pick(['#4f9fbf', '#6fb3c8', '#3d7fa6', '#8cc7c9']); g.fillRect(x + 2, 18, 12, 12); g.fillRect(x + 2, 34, 12, 12); } });
  tile.repeat.set(3, 1);
  const body = cyl(5, 5, 6.5, 8, tm(0xffffff, { map: tile }), 0, 3.25, 0, G); body.rotation.y = Math.PI / 8;
  addMesh(new THREE.SphereGeometry(4.6, 16, 8, 0, 6.3, 0, 1.57), tm(0x9fb4b8), 0, 6.5, 0, 0, G);
  cyl(.7, .8, 20, 10, tm(0xefe2c8), 6.5, 10, 0, G); cyl(1.1, 1.1, .45, 10, tm(0xefe2c8), 6.5, 16.5, 0, G);
  addMesh(new THREE.ConeGeometry(.8, 3.4, 10), tm(0x9fb4b8), 6.5, 21.7, 0, 0, G);
  SOLIDS.push([-26, 16, 5.6], [-19.5, 16, 1.1]);
}
// meydan süsleri: palmiyeler, banklar, lambalar
const leafM = tm(0x9baa6b, { side: THREE.DoubleSide }), trunkM = tm(0x9c7a5a);
function palm(x, z, h = 7, parent = STAT) {
  const G = new THREE.Group(); G.position.set(x, 0, z); parent.add(G);
  const tr = cyl(.22, .32, h, 7, trunkM, 0, h / 2, 0, G); tr.rotation.z = (rnd() - .5) * .1;
  for (let i = 0; i < (GFX.real ? 13 : 9); i++) { const a = i / (GFX.real ? 13 : 9) * Math.PI * 2; const f = GFX.real ? new THREE.Mesh(frondGeo(), frondMat(leafM)) : new THREE.Mesh(new THREE.ConeGeometry(.5, 3.6, 4, 1).rotateX(Math.PI / 2).translate(0, 0, 1.7).scale(1, .25, 1), leafM); f.position.set(0, h, 0); f.rotation.set(-.35 - rnd() * .3, a, 0, 'YXZ'); G.add(f); }
  SOLIDS.push([x, z, .5]);
}
for (const [x, z] of [[-38, -26], [-38, 26], [-30, -26], [-30, 26], [22, -26], [22, 26], [32, -26], [32, 26], [-12, -24], [-12, 24]]) palm(x, z, 6.5 + rnd() * 2);
{ const bm = tm(0x8a6a4f), lm = tm(0x3a3f46);
  for (const [x, z, r] of [[-16, -12, 0], [-16, 12, Math.PI], [14, -14, 0], [14, 14, Math.PI]]) { box(2.4, .12, .6, bm, x, .55, z, r); box(2.4, .5, .1, bm, x, .85, z + (r ? -.28 : .28), r); box(.1, .5, .5, lm, x - 1.1, .28, z, r); box(.1, .5, .5, lm, x + 1.1, .28, z, r); SOLIDS.push([x, z, 1.1]); }
  for (const [x, z] of [[-8, -20], [-8, 20], [10, -20], [10, 20], [28, -12], [28, 12]]) { cyl(.08, .1, 4.2, 6, lm, x, 2.1, z); addMesh(new THREE.SphereGeometry(.32, 10, 8), tm(0xfff3d0, { emissive: 0xffe2a0, emissiveIntensity: .25 }), x, 4.3, z); SOLIDS.push([x, z, .25]); }
}

// ---------- çarşı binaları: sokak kenarlarına, yürünebilir alana taşmadan ----------
const roofM = tm(0xd08a6a), parM = tm(0xefe6d6), darkM = tm(0x3b3632), shopIn = tm(0x4a3f38), poleM = tm(0x5a4a3e);
const AW_M = AWN.map(([a, b]) => tm(0xffffff, { map: canvasTex(64, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = hex(i % 2 ? b : a); g.fillRect(i * 8, 0, 8, h); } }), side: THREE.DoubleSide }));
const GOODS = [0xe9c46a, 0xd96c9a, 0xd08a6a, 0x9baa6b, 0xc0392b, 0xf2e6d0, 0x6f9fb3];
const SHOP_SPOTS = [];
const BG_PINK = tm(0xd96c9a), BG_LEAF = tm(0x7f9a5a), BG_GEO = [new THREE.IcosahedronGeometry(.42, 0), new THREE.IcosahedronGeometry(.32, 0), new THREE.IcosahedronGeometry(.26, 0)]; // dükkân kapıları: teslimat/alış noktaları için
// dükkânın önüne taşan mallar: dükkân türüne göre (Kemeraltı hissi)
const SPICE = [0xc0392b, 0xe9a23b, 0x8a4a2a, 0x7f9a5a, 0xd9762b, 0xf2d16b], COPPER = tm(0xc8743a), COPPER2 = tm(0xa85a2a), WOOD = tm(0xb98a5e), WOOD2 = tm(0x8a6a4f), NAZAR = [tm(0x2f6fb3), tm(0xf7f4ee), tm(0x7fb3d9)];
const CLOTH_D = [0xd96c9a, 0x6f9fb3, 0xe9c46a, 0x9baa6b].map(c => new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, side: THREE.DoubleSide }));
const G_SPH = new THREE.SphereGeometry(.16, 8, 6), G_DISC = new THREE.CylinderGeometry(.11, .11, .04, 10).rotateX(Math.PI / 2), G_SACK = new THREE.CylinderGeometry(.27, .32, .5, 10), G_MOUND = new THREE.ConeGeometry(.27, .26, 10), G_SHIRT = new THREE.BoxGeometry(.46, .62, .06);
function nazarString(G, x, fz, n) { for (let q = 0; q < n; q++) { const d = addMesh(G_DISC, NAZAR[q % 3], x, 2.25 - q * .26, fz + 1.05, 0, G); d.scale.setScalar(q % 3 === 0 ? 1 : .7); } }
function crates(G, w, fz) { for (let k = -1; k <= 1; k += 2) { if (rnd() < .25) continue; const cx = k * w * .25; box(1.1, .5, .6, WOOD, cx, .25, fz + .55, 0, G); const gc = tm(pick(GOODS)); for (let q = 0; q < 6; q++) addMesh(G_SPH, gc, cx - .38 + (q % 4) * .25, .6 + Math.floor(q / 4) * .12, fz + .55 + (q % 2) * .14 - .07, 0, G); } }
function goods(G, kind, w, fz) {
  if (kind === 'BAHARAT' || kind === 'AKTAR') { const n = Math.max(3, Math.floor(w / .75)); for (let q = 0; q < n; q++) { const x = -w * .4 + q * (w * .8 / (n - 1)); addMesh(G_SACK, tm(0xd8c3a0), x, .25, fz + .6 + (q % 2) * .18, 0, G); addMesh(G_MOUND, tm(SPICE[q % SPICE.length]), x, .62, fz + .6 + (q % 2) * .18, 0, G); } for (let q = 0; q < 4; q++) addMesh(new THREE.BoxGeometry(.18, .5, .18), tm(pick(SPICE)), -w * .38 + q * .3, 2.15, fz + .9, 0, G); }
  else if (kind === 'BAKIRCI' || kind === 'ZÜCCACİYE') { box(w * .7, .08, .8, WOOD2, 0, .8, fz + .6, 0, G); for (const sx of [-1, 1]) box(.08, .8, .08, WOOD2, sx * w * .33, .4, fz + .6, 0, G); for (let q = 0; q < 6; q++) { const x = -w * .3 + q * w * .12; if (q % 2) addMesh(new THREE.CylinderGeometry(.2, .16, .32, 12), COPPER, x, 1, fz + .6, 0, G); else addMesh(new THREE.SphereGeometry(.2, 10, 8, 0, 6.3, 0, 1.9), COPPER2, x, 1.02, fz + .6, 0, G); } for (let q = 0; q < 4; q++) { const x = -w * .3 + q * w * .2; addMesh(new THREE.CylinderGeometry(.16, .12, .24, 10), q % 2 ? COPPER : COPPER2, x, 2.05, fz + 1, 0, G); } for (let q = 0; q < 3; q++) addMesh(new THREE.CylinderGeometry(.3, .3, .05, 14).rotateX(Math.PI / 2), COPPER, -w * .42 + q * .1, 1.2 + q * .1, fz + .12, 0, G); }
  else if (kind === 'KUMAŞ' || kind === 'TERZİ') { const L = Math.min(w * .7, 3); for (const sx of [-1, 1]) box(.06, 1.9, .06, darkM, sx * L / 2, .95, fz + .75, 0, G); box(L, .05, .05, darkM, 0, 1.88, fz + .75, 0, G); const n = Math.floor(L / .42); for (let q = 0; q < n; q++) { const sh = addMesh(G_SHIRT, tm(pick([0xd96c9a, 0x6f9fb3, 0xe9c46a, 0x9baa6b, 0xf6efe2, 0xc96f6f, 0xb79ac4])), -L / 2 + .25 + q * (L - .5) / Math.max(1, n - 1), 1.5, fz + .75, Math.PI / 2 * .15, G); } for (let q = 0; q < 3; q++) addMesh(new THREE.PlaneGeometry(.6, 1.7), pick(CLOTH_D), -w * .35 + q * .5, 1.4, fz + .12, 0, G); }
  else if (kind === 'TESBİH' || kind === 'KUYUMCU' || kind === 'OYUNCAK') { for (let q = 0; q < 5; q++) nazarString(G, -w * .36 + q * w * .18, fz, 4 + (q % 3)); box(w * .6, .7, .5, tm(0xe9e1d2), 0, .35, fz + .5, 0, G); for (let q = 0; q < 8; q++) addMesh(G_SPH, kind === 'OYUNCAK' ? tm(pick(GOODS)) : NAZAR[q % 3], -w * .25 + q * w * .07, .78, fz + .5, 0, G); }
  else { crates(G, w, fz); if (rnd() < .4) for (let q = 0; q < 2; q++) nazarString(G, (q ? 1 : -1) * w * .4, fz, 5); if ((kind === 'ÇAY OCAĞI' || kind === 'KAHVECİ' || kind === 'LOKANTA') && w > 5) { for (let q = 0; q < 3; q++) box(.34, .42, .34, WOOD2, -w * .2 + q * .6, .21, fz + 1.05, 0, G); } }
}
// cephe detayı: korniş, kat silmesi, cumba, saksılar, klima, çatı antenleri
const SILL_M = tm(0xf6efe4), POT_M = tm(0xc06a45), AC_M = tm(0xeeeeea), ANT_M = tm(0x6b625a), CUMBA_W = WALLS.map(c => tm(c)), GLASS_M = tm(0x46525c), SHUT_M = [0x6f9fb3, 0x9baa6b, 0xb98a5e, 0x7b8fa0].map(c => tm(c));
const G_POT = new THREE.CylinderGeometry(.16, .12, .26, 7), G_LEAFS = new THREE.IcosahedronGeometry(.2, 0), G_DISH = new THREE.SphereGeometry(.42, 10, 6, 0, Math.PI * 2, 0, 1.1);
function facadeDetail(G, w, d, h, fz, fi) {
  // korniş (çatı altı silme) + kat silmesi
  box(w + .34, .3, d + .34, parM, 0, h - .15, 0, 0, G); box(w + .5, .1, d + .5, SILL_M, 0, h - .32, 0, 0, G);
  box(w + .12, .16, .16, parM, 0, 3.72, fz + .06, 0, G);
  const sill = h * .6, cols = [-.31, -.01, .3]; let cumba = false;
  // cumba: üst katta çıkma (Kemeraltı / Kemeraltı-Ege evleri)
  if (h > 8.5 && w > 6.6 && drnd() < .4) { cumba = true; const cw = w * .44, cy = sill + 1.1, c = CUMBA_W[fi];
    box(cw, 2.6, 1.05, c, 0, cy, fz + .52, 0, G); box(cw + .3, .16, 1.35, parM, 0, cy + 1.38, fz + .6, 0, G); box(cw + .1, .2, 1.15, parM, 0, cy - 1.38, fz + .55, 0, G);
    for (let k = -1; k <= 1; k++) { box(cw * .26, 1.45, .06, GLASS_M, k * cw * .31, cy + .15, fz + 1.06, 0, G); box(cw * .3, .08, .14, SILL_M, k * cw * .31, cy - .62, fz + 1.08, 0, G); }
    for (const sx of [-1, 1]) { const br = box(.14, .9, .14, parM, sx * cw * .4, cy - 1.75, fz + .3, 0, G); br.rotation.x = -.6; } }
  // pencere önü saksılar + açık kepenk kanadı
  for (const u of cols) { if (cumba && Math.abs(u) < .1) continue; const px = u * w;
    if (drnd() < .45) { for (let q = 0; q < 3; q++) { const xx = px - .3 + q * .3; addMesh(G_POT, POT_M, xx, sill + .14, fz + .14, 0, G); addMesh(G_LEAFS, q === 1 && drnd() < .5 ? BG_PINK : BG_LEAF, xx, sill + .38, fz + .14, drnd() * 3, G); } }
    else if (drnd() < .3) box(.9, .55, .45, AC_M, px + (drnd() < .5 ? -.55 : .55), sill - .55, fz + .24, 0, G); }
  // yan duvarda sarkık kepenk kanadı (rastgele)
  if (drnd() < .35) { const sx = cols[Math.floor(drnd() * 3)] * w + .62; const s = box(.42, 1.9, .06, SHUT_M[Math.floor(drnd() * 4)], sx, sill + 1.05, fz + .32, 0, G); s.rotation.y = -1.1; }
  // çatı: anten / çanak
  if (drnd() < .45) { const ax = (drnd() - .5) * w * .6, az = (drnd() - .5) * d * .5; cyl(.04, .04, 2.2, 5, ANT_M, ax, h + 1.1, az, G); box(1.1, .05, .05, ANT_M, ax, h + 1.8, az, 0, G); box(.8, .05, .05, ANT_M, ax, h + 1.45, az, 0, G); }
  if (drnd() < .3) { const dsh = addMesh(G_DISH, AC_M, (drnd() - .5) * w * .5, h + .7, fz - .6, 0, G); dsh.rotation.x = 1.9; }
}
function building(x, z, ry, w, d, h, shopI, parent = STAT) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; parent.add(G);
  const fi = Math.floor(rnd() * FACADES.length), fm = FACADES[fi]; const b = box(w, h, d, [fm, fm, parM, parM, fm, fm], 0, h / 2, 0, 0, G);
  // çatı: kiremit (eğimli) ya da düz + korkuluk
  if (rnd() < .55) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.01, Math.hypot(w, d) / 2 * 1.02, 1.8, 4, 1).rotateY(Math.PI / 4).scale(w / Math.hypot(w, d) * 1.42, 1, d / Math.hypot(w, d) * 1.42), roofM); r.position.y = h + .9; G.add(r); }
  else { box(w + .2, .5, d + .2, parM, 0, h + .25, 0, 0, G); if (rnd() < .5) cyl(.45, .45, .9, 10, tm(0xf2f2ee), w * .2, h + .95, 0, G); }
  // ön yüz (+z yerel = sokağa bakar): dükkân boşluğu, tabela, tente, mallar
  const fz = d / 2;
  box(w * .82, 2.6, .1, shopIn, 0, 1.3, fz + .02, 0, G);
  box(w * .86, .18, .14, parM, 0, 2.7, fz + .05, 0, G);
  const si = shopI ?? Math.floor(rnd() * SHOPS.length);
  addMesh(signGeo(Math.min(w * .78, 4.6), .58, si), signM, 0, 3.15, fz + .08, 0, G);
  const aw = AW_M[Math.floor(rnd() * AW_M.length)], awG = new THREE.PlaneGeometry(w * .9, 1.25).rotateX(-Math.PI / 2 + .45);
  addMesh(awG, aw, 0, 2.66, fz + .57, 0, G);
  addMesh(new THREE.PlaneGeometry(w * .9, .28), aw, 0, 2.27, fz + 1.12, 0, G);
  // mallar: kasalar + renkli toplar (meyve/baharat)
  goods(G, SHOPS[si], w, fz);
  // begonvil: duvardan sarkan pembe çiçek kümesi (Ege sokağı)
  if (rnd() < .38) { const side = rnd() < .5 ? -1 : 1, bx = side * (w / 2 - .5), top = Math.min(h - .4, 6.5);
    for (let q = 0; q < 9; q++) { const yy = top - rnd() * (top - 2.9), xx = bx + (rnd() - .5) * 1.4 - side * rnd() * .6; addMesh(BG_GEO[q % 3], q % 4 === 0 ? BG_LEAF : BG_PINK, xx, yy, fz + .2 + rnd() * .25, rnd() * 3, G); }
    addMesh(BG_GEO[0], BG_PINK, bx - side * .9, top + .1, fz + .2, 0, G); }
  // asılı kumaş/halı
  if (rnd() < .35) addMesh(new THREE.PlaneGeometry(.7, 1.6), tm(pick([0xd96c9a, 0x6f9fb3, 0xe9c46a, 0x9baa6b]), { side: THREE.DoubleSide }), w * .38, 1.4, fz + .3, 0, G);
  // üst kat balkon ya da cumba
  if (h > 7 && rnd() < .5) { box(w * .5, .14, .9, parM, 0, 4.6, fz + .45, 0, G); box(w * .5, .7, .05, darkM, 0, 5, fz + .88, 0, G); }
  facadeDetail(G, w, d, h, fz, fi);
  CAMBOX.push({ x: x + Math.sin(ry) * .65, z: z + Math.cos(ry) * .65, ry, hw: w / 2 + .1, hd: d / 2 + .7, h: h + 1.2 });
  G.updateMatrixWorld(true); const door = new THREE.Vector3(0, 0, fz + 1.6).applyMatrix4(G.matrixWorld);
  SHOP_SPOTS.push({ x: door.x, z: door.z, name: SHOPS[si], si, ry });
  return G;
}
function footprintFree(x, z, ry, w, d) { const c = Math.cos(ry), s = Math.sin(ry); for (const [u, v] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, 0], [0, d / 2], [-w / 2, 0], [w / 2, 0]]) { const px = x + u * c + v * s, pz = z - u * s + v * c; if (walkable(px, pz, -.15)) return false; } return true; }
const BUILT = [];
function overlaps(x, z, r) { return BUILT.some(([bx, bz, br]) => Math.hypot(bx - x, bz - z) < (br + r) * .82); }
function lineStreet(s) {
  for (let i = 0; i < s.p.length - 1; i++) {
    const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (const side of [1, -1]) {
      let t = 2;
      while (t < L - 2) {
        const w = 4.5 + rnd() * 3.2, d = 7 + rnd() * 3, h = 5.6 + rnd() * 5.5, off = s.w / 2 + .45 + d / 2;
        const cx = ax + ux * (t + w / 2) + (-uz) * side * off, cz = az + uz * (t + w / 2) + ux * side * off;
        const nx = uz * side, nz = -ux * side; // sokağa doğru normal (binadan sokağa)
        const rot = Math.atan2(nx, nz);
        if (footprintFree(cx, cz, rot, w, d) && !overlaps(cx, cz, Math.max(w, d) / 2)) { building(cx, cz, rot, w, d, h); BUILT.push([cx, cz, Math.max(w, d) / 2]); }
        t += w + .05;
      }
    }
  }
}
// meydanı çerçeveleyen binalar (kuzey, güney, doğu; batı deniz)
function plazaRow(x0, x1, z, rot) { for (let x = x0; x < x1;) { const w = 6 + rnd() * 4, d = 9, h = 8 + rnd() * 6, cx = x + w / 2, cz = z + (rot === 0 ? -d / 2 : d / 2); if (footprintFree(cx, cz, rot, w, d)) { building(cx, cz, rot, w, d, h); BUILT.push([cx, cz, w / 2]); } x += w + .1; } }
plazaRow(-36, 44, PLAZA.z0 - .4, 0);
plazaRow(-36, 44, PLAZA.z1 + .4, Math.PI);
STREETS.forEach(lineStreet);
// doğu kenarı (sokak ağzı hariç)
for (let z = PLAZA.z0 + 1; z < PLAZA.z1 - 1;) { const w = 6 + rnd() * 3, d = 9, h = 8 + rnd() * 5, cx = PLAZA.x1 + 2 + d / 2, cz = z + w / 2; if (footprintFree(cx, cz, -Math.PI / 2, w, d) && !overlaps(cx, cz, w / 2)) { building(cx, cz, -Math.PI / 2, w, d, h); BUILT.push([cx, cz, w / 2]); } z += w + .1; }
// avlu: han (kemerli revak, ortada şadırvan, kafe masaları)
{
  const c = COURTS[0], G = new THREE.Group(); G.position.set(c.x, 0, c.z); STAT.add(G);
  const am = tm(0xe9d3c0), arcM = tm(0xd08a6a);
  for (const [sx, sz, rot] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) {
    const H = new THREE.Group(); H.position.set(sx * (c.hw + 3), 0, sz * (c.hw + 3)); H.rotation.y = rot; G.add(H);
    box(c.hw * 2 + 6, 8, 6, am, 0, 4, 0, 0, H); box(c.hw * 2 + 6.4, .5, 6.4, parM, 0, 8.25, 0, 0, H);
    for (let k = -3; k <= 3; k++) { if (sz === 1 && sx === 0 && Math.abs(k) < 1) continue; addMesh(new THREE.CircleGeometry(1.1, 16, 0, Math.PI), darkM, k * 3, 2.4, 3.02, 0, H); box(2.2, 2.4, .05, darkM, k * 3, 1.2, 3.02, 0, H); addMesh(new THREE.TorusGeometry(1.15, .12, 6, 16, Math.PI), arcM, k * 3, 2.4, 3.06, 0, H); }
  }
  cyl(1.8, 2, .7, 12, tm(P.stone), 0, .35, 0, G); cyl(.25, .3, 1.6, 8, tm(P.stone), 0, 1.1, 0, G); addMesh(new THREE.SphereGeometry(.5, 10, 6, 0, 6.3, 0, 1.6), tm(0x9fb4b8), 0, 1.9, 0, 0, G);
  SOLIDS.push([c.x, c.z, 2.1]);
  for (const [x, z] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) { cyl(.5, .5, .06, 12, tm(0xf6efe2), x, .75, z, G); cyl(.05, .08, .74, 6, darkM, x, .37, z, G); for (const a of [0, Math.PI]) box(.38, .45, .38, tm(0xb98a5e), x + Math.cos(a) * .8, .22, z, 0, G); SOLIDS.push([c.x + x, c.z + z, .95]); }
  // han kapısı (Han yolu tarafı, kuzeyden giriş)
  SHOP_SPOTS.push({ x: c.x - 4, z: c.z - 6, name: 'HAN KAHVESİ', si: 13, court: 1 });
}
// küçük meydan: çevresi binalar
{ const c = COURTS[1]; for (const [sx, sz, rot] of [[0, -1, 0], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) { const cx = c.x + sx * (c.hw + 4.6), cz = c.z + sz * (c.hw + 4.6); if (footprintFree(cx, cz, rot, c.hw * 2, 9)) building(cx, cz, rot, c.hw * 2, 9, 9 + rnd() * 3); } cyl(.4, .5, 6, 8, trunkM, c.x + 3, 3, c.z); addMesh(new THREE.SphereGeometry(3, 10, 8), tm(0x9baa6b), c.x + 3, 6.5, c.z); SOLIDS.push([c.x + 3, c.z, .6]); }
// sokak üstü gölgelikler ve bayrak dizileri (çarşı havası)
{
  const cloth = [0xd96c9a, 0xa8d5e2, 0xe9c46a, 0x9baa6b, 0xf6efe2].map(c => tm(c, { side: THREE.DoubleSide }));
  for (const s of STREETS) for (let i = 0; i < s.p.length - 1; i++) {
    const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], L = Math.hypot(bx - ax, bz - az), r = Math.atan2(bx - ax, bz - az);
    for (let t = 4, j = 0; t < L - 2; t += 3.4, j++) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; if (Math.hypot(x - TOWER.x, z - TOWER.z) < 20) continue;
      const g = new THREE.PlaneGeometry(s.w + 1.6, 2.4).rotateX(-Math.PI / 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, -Math.cos(p.getX(k) / (s.w + 1.2) * Math.PI) * .35);
      g.computeVertexNormals(); addMesh(g, cloth[j % cloth.length], x, 5.2 + (j % 2) * .35, z, r); }
  }
}
// birleştir: malzemeye göre tek mesh (çizim çağrısı az → telefonda akıcı)
function mergeStatic(root = STAT) {
  if (GFX.real) root.traverse(foliageSwap);
  root.updateMatrixWorld(true); const by = new Map();
  root.traverse(o => { if (!o.isMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.length > 1) { // grup başına malzeme (bina cepheleri)
      o.geometry.groups.forEach(gr => { const m = mats[gr.materialIndex]; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); const st = gr.start, ct = gr.count; const pos = g.attributes.position.array.slice(st * 3, (st + ct) * 3), nor = g.attributes.normal.array.slice(st * 3, (st + ct) * 3), uv = g.attributes.uv.array.slice(st * 2, (st + ct) * 2);
        const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); ng.applyMatrix4(o.matrixWorld); (by.get(m) || by.set(m, []).get(m)).push(ng); });
      return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(o.matrixWorld); (by.get(mats[0]) || by.set(mats[0], []).get(mats[0])).push(g); });
  scene.remove(root); const out = new THREE.Group(); scene.add(out);
  for (const [m, gs] of by) { const g = mergeGeometries(gs); const mesh = new THREE.Mesh(g, m); mesh.castShadow = !m.transparent; mesh.receiveShadow = true; out.add(mesh); }
  return out;
}
const WORLD = mergeStatic();

// ---------- karakter: bize ait sevimli kurye (şapka, çanta) ----------
// mürekkep kontur: arka yüzü dışa itilmiş koyu kopya (karakterlerde kalın Messenger çizgisi)
const INK_M = new THREE.MeshBasicMaterial({ color: 0x2a2420, side: THREE.BackSide });
if (GFX.real) hideInk(INK_M); // gerçekçi görünümde kontur yok
function inflate(geo, w) { const g = geo.clone(); if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); return g; }
function inkHull(root, w = .03) { const list = []; root.traverse(o => { if (o.isMesh && !o.userData.ink && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.normal && !(o.material && o.material.transparent)) list.push(o); }); for (const o of list) { const h = new THREE.Mesh(inflate(o.geometry, w), INK_M); h.userData.ink = 1; h.raycast = () => {}; o.add(h); } return root; }
function makeHero() { // people.js: tek parça iskeletli karakter (yüz, saç, şapka, çanta); rig sözleşmesi anim ile ortak
  setPeopleEnv(INK_M, GRAD, isTouch ? .62 : .8);
  const r = person(CAST.hero, { ink: .035, q: 1, keep: true });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(.45, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .18, depthWrite: false })); blob.position.y = .03; r.G.add(blob);
  scene.add(r.G);
  return r;
}
const hero = makeHero(); inkHull(hero.G, .035);
const H = { x: 30, z: 6, h: -Math.PI / 2, v: 0, vx: 0, vz: 0, ph: 0 };
hero.G.position.set(H.x, 0, H.z);

// ---------- girdi ----------
const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; }); addEventListener('keyup', e => keys[e.code] = false);
const joy = { on: false, id: -1, sx: 0, sy: 0, x: 0, y: 0 }, drag = { on: false, id: -1, lx: 0 };
let camYaw = Math.PI / 2 + Math.PI, camYawT = null, camPitch = innerWidth < innerHeight ? .2 : .32; // telefonda alçak kamera: daha çok deniz/ufuk
canvas.addEventListener('pointerdown', e => {
  if (document.body.classList.contains('intro')) return;
  if (isTouch && e.clientX < innerWidth * .5 && !joy.on) { joy.on = true; joy.id = e.pointerId; joy.sx = e.clientX; joy.sy = e.clientY; joy.x = joy.y = 0; const st = $('stick'); st.style.left = e.clientX + 'px'; st.style.top = e.clientY + 'px'; st.style.bottom = 'auto'; st.style.transform = 'translate(-50%,-50%)'; st.classList.add('on'); }
  else { drag.on = true; drag.id = e.pointerId; drag.lx = e.clientX; drag.ly = e.clientY; }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (joy.on && e.pointerId === joy.id) { const dx = e.clientX - joy.sx, dy = e.clientY - joy.sy, L = Math.hypot(dx, dy), R = 60, k = L > R ? R / L : 1; joy.x = dx * k / R; joy.y = dy * k / R; $('stick').firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
  else if (drag.on && e.pointerId === drag.id) { camYaw -= (e.clientX - drag.lx) * .006; camPitch = clamp(camPitch + (e.clientY - drag.ly) * .003, .12, .9); drag.lx = e.clientX; drag.ly = e.clientY; lastDrag = performance.now(); }
});
let lastDrag = 0;
const endP = e => { if (joy.on && e.pointerId === joy.id) { joy.on = false; joy.x = joy.y = 0; $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; } if (drag.on && e.pointerId === drag.id) drag.on = false; };
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', endP);

// ---------- hareket + çarpışma ----------
function collide(nx, nz) {
  for (const [sx, sz, r] of SOLIDS) { const dx = nx - sx, dz = nz - sz, L = Math.hypot(dx, dz), R = r + .35; if (L < R && L > 1e-4) { nx = sx + dx / L * R; nz = sz + dz / L * R; } }
  return [nx, nz];
}
const CTRL = { lock: false, cam: null }; // sahne modları (tezgâh vb.) için
function heroTick(dt, t) {
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  if (joy.on) { ix = joy.x; iy = -joy.y; }
  CTRL.input = Math.hypot(ix, iy); if (CTRL.lock) { ix = iy = 0; }
  if (CTRL.car) { hero.G.visible = false; CTRL.car.drive(dt, ix, iy, keys); return; }
  let mag = Math.min(1, Math.hypot(ix, iy)), run = keys.ShiftLeft || keys.ShiftRight || (joy.on && mag > .92);
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = -fz, rz = fx; // kameranın baktığı yön
  let mx = (fx * iy + rx * ix), mz = (fz * iy + rz * ix); const ml = Math.hypot(mx, mz); if (ml > 1e-3) { mx /= ml; mz /= ml; }
  if (DBG && CTRL.bot && !CTRL.lock) { const b = CTRL.bot(); if (b) { [mx, mz, run] = b; mag = 1; } } // test botu (dünya yönü)
  const vmax = (CTRL.bike ? 9.6 : CTRL.runV ? CTRL.runV(run, mag) : run ? 6.6 : 3.9) * mag; // CTRL.runV: kovalamaca (nefes, sendeleme)
  const tvx = mx * vmax, tvz = mz * vmax, a = 1 - Math.exp(-dt * (mag > .05 ? CTRL.accK || 9 : CTRL.accK ? 3 : 12)); // accK: koşarken ağırlık/ivme
  H.vx = lerp(H.vx, tvx, a); H.vz = lerp(H.vz, tvz, a); H.v = Math.hypot(H.vx, H.vz);
  let nx = H.x + H.vx * dt, nz = H.z + H.vz * dt;
  if (!walkable(nx, nz)) { if (walkable(nx, H.z)) nz = H.z; else if (walkable(H.x, nz)) nx = H.x; else { nx = H.x; nz = H.z; } }
  [nx, nz] = collide(nx, nz); if (walkable(nx, nz)) { H.x = nx; H.z = nz; }
  if (H.v > .3) { const th = Math.atan2(H.vx, H.vz), dh = wrapA(th - H.h) * (1 - Math.exp(-dt * (CTRL.bike ? 7 : 12))); H.h += dh; H.turn = dh / Math.max(dt, 1e-3); } else H.turn = 0;
  // animasyon: anim.js poz üretici (ağırlıklı yürüyüş, boşta yaşam, konuşma, tepkiler) + özel modlar
  H.ph += dt * H.v * 2.6; heroAnim(dt, t);
  // küçük ışınlanmalar (banka oturma/kalkma, arabadan inme, ani yön atama) görüntüde yumuşak kayar
  if (VO.px !== null) { const jx = H.x - VO.px, jz = H.z - VO.pz, j = Math.hypot(jx, jz);
    if (j > Math.max(.35, H.v * dt * 1.6 + .15) && j < 3.5 && !CTRL.car) { VO.x -= jx; VO.z -= jz; } else if (j >= 3.5) VO.x = VO.z = VO.h = 0;
    const jh = wrapA(H.h - VO.ph); if (Math.abs(jh) > .9 && H.v < .3) VO.h -= jh; }
  VO.px = H.x; VO.pz = H.z; VO.ph = H.h; const kd = Math.exp(-dt * 7); VO.x *= kd; VO.z *= kd; VO.h *= kd;
  hero.G.position.set(H.x + VO.x, 0, H.z + VO.z); hero.G.rotation.y = H.h + VO.h;
}
const VO = { x: 0, z: 0, h: 0, px: null, pz: 0, ph: 0 };
// ---------- kahraman animasyonu ----------
const HA = newAnim('hero', 4242), HP = newPose();
function heroAnim(dt, t) {
  const spk = speakerPos(), me = heroSpeaking(); let lookYaw = null;
  if (spk && !me && !CTRL.car) { const d = Math.hypot(spk.x - H.x, spk.z - H.z); if (d < 10 && d > .4) lookYaw = wrapA(Math.atan2(spk.x - H.x, spk.z - H.z) - H.h); }
  const busy = CTRL.lock || !!CTRL.cam || CTRL.sit || CTRL.dance || CTRL.bike || CTRL.pose;
  stepPose(HA, HP, dt, t, { v: CTRL.bike || CTRL.sit || CTRL.dance ? 0 : H.v, turn: H.turn || 0, talk: me, mouth: me && mouthOn(), listen: lookYaw !== null, lookYaw, still: busy, mode: CTRL.bike ? 'bike' : CTRL.sit ? 'sit' : 'walk' });
  const P = HP;
  if (CTRL.bike) { const pd = H.ph * .9, s = Math.sin(pd), c = Math.cos(pd); P.lLx = -1.05 + s * .45; P.lRx = -1.05 - s * .45; P.kL = 1.35 - c * .45; P.kR = 1.35 + c * .45; P.aLx = P.aRx = -1.15; P.eL = P.eR = .35; P.aLz = P.aRz = .12; P.y = .38; P.rx = .22; P.ry = 0; P.rz = Math.max(-.2, Math.min(.2, -(H.turn || 0) * .05)); P.sq = 1; P.hx = -.18; }
  if (CTRL.sit) { const br = Math.sin(t * 1.7); P.lLx = P.lRx = -1.5; P.kL = P.kR = 1.45; P.lLz = P.lRz = .06; P.aLx = P.aRx = -.55; P.eL = P.eR = .75; P.aLz = P.aRz = .1; P.y = -.2; P.rx = -.06 + br * .012; P.ry = 0; P.rz = 0; P.sq = 1 + br * .01; P.x = 0; P.hx -= .05; }
  if (CTRL.dance) { const b = t * Math.PI * 4, s = Math.sin(b); P.lLx = -Math.max(0, s) * .45; P.lRx = -Math.max(0, -s) * .45; P.kL = Math.max(0, s) * .7 + .15; P.kR = Math.max(0, -s) * .7 + .15; P.aLx = -2.6 + s * .4; P.aRx = -2.6 - s * .4; P.eL = P.eR = .5 + Math.abs(s) * .4; P.aLz = P.aRz = .3; P.y = Math.abs(s) * .16 - .05; P.rz = Math.sin(b * .5) * .15; P.rx = .05; P.ry = Math.sin(b * .25) * .3; P.sq = 1 - Math.abs(Math.cos(b)) * .06; P.hx = Math.sin(b) * .12; P.mouth = .6; }
  if (CTRL.pose === 'fish' && !HA.react) { P.aRx = -1.05; P.aRz = -.1; P.eR = .9; P.aLx = -.9; P.aLz = -.2; P.eL = 1.1; P.rx = .05; }
  // inceleme: ipucunun yanında diz çöker, öne eğilip yere bakar, bir eli yere uzanır (CTRL.poseAt = {x,z} varsa ona döner)
  if (CTRL.pose === 'inspect') { if (CTRL.poseAt) { const th = Math.atan2(CTRL.poseAt.x - H.x, CTRL.poseAt.z - H.z); H.h += wrapA(th - H.h) * Math.min(1, dt * 6); }
    HA.insp = Math.min(1, (HA.insp || 0) + dt * 3.5); } else HA.insp = Math.max(0, (HA.insp || 0) - dt * 4);
  if (HA.insp > 0) { const k = HA.insp * HA.insp * (3 - 2 * HA.insp), br = Math.sin(t * 1.8);
    P.y = lerp(P.y, -.42, k); P.rx = lerp(P.rx, .42 + br * .015, k); P.rz *= 1 - k; P.ry *= 1 - k;
    P.lLx = lerp(P.lLx, -1.45, k); P.kL = lerp(P.kL, 1.55, k); P.lRx = lerp(P.lRx, .25, k); P.kR = lerp(P.kR, 1.75, k); P.lLz = P.lRz = .06;
    if (!HA.react) { P.aRx = lerp(P.aRx, -1.05 + Math.sin(t * 2.3) * .06, k); P.eR = lerp(P.eR, .35, k); P.aRz = lerp(P.aRz, .05, k); P.aLx = lerp(P.aLx, -.85, k); P.eL = lerp(P.eL, 1.3, k); P.aLz = lerp(P.aLz, -.1, k); }
    P.hx = lerp(P.hx, .38, k); P.hy *= 1 - k * .7; P.hz = lerp(P.hz, .1 * Math.sin(t * .9), k); }
  if (CTRL.pose === 'feed' && !HA.react) { const k = Math.max(0, Math.sin(t * 5)); P.aRx = -.9 - k * .5; P.aRz = .2; P.eR = .6; P.rx = .18; P.hx += .2; }
  // yumruk: geri çekil (hazırlık) → vur (öne atıl, gövde döner) → toparlan
  if (CTRL.punchT > 0) { CTRL.punchT -= dt; const u = 1 - CTRL.punchT / .32, wind = sstep(0, .22, u) * (1 - sstep(.22, .36, u)), hit = sstep(.22, .36, u) * (1 - sstep(.6, 1, u));
    P.aRx = lerp(lerp(P.aRx, .5, wind), -1.65, hit); P.eR = lerp(lerp(P.eR, 1.7, wind), .1, hit); P.aRz = lerp(P.aRz, .1, hit);
    P.aLx = lerp(P.aLx, -1.0, Math.max(wind, hit)); P.eL = lerp(P.eL, 1.8, Math.max(wind, hit));
    P.ry += .3 * wind - .45 * hit; P.rx += .14 * hit - .05 * wind; P.sq -= .05 * wind; P.lLx += -.35 * hit; P.kR += .3 * hit; P.brow -= .6 * Math.max(wind, hit); }
  // mod geçişi (otur/kalk, bisiklete bin/in, dans, olta...): önceki pozdan yumuşak geçiş, ani zıplama yok
  const key = CTRL.bike ? 'b' : CTRL.sit ? 's' : CTRL.dance ? 'd' : CTRL.pose || '';
  if (key !== HA.key) { if (HA.key !== undefined) { HA.snap = Object.assign(HA.snap || {}, HA.last); HA.tr = 1; HA.trd = key === 's' || HA.key === 's' ? .5 : .32; } HA.key = key; }
  if (HA.tr > 0 && HA.snap) { HA.tr = Math.max(0, HA.tr - dt / HA.trd); const u = 1 - HA.tr, k = u * u * (3 - 2 * u); for (const f in P) P[f] = lerp(HA.snap[f], P[f], k); }
  HA.last = Object.assign(HA.last || {}, P);
  applyRig(hero, P);
}
// kamera: arkadan yumuşak takip, sürüklenince serbest
const camP = new THREE.Vector3(), camL = new THREE.Vector3(); let camInit = false;
function camTick(dt) {
  if (CTRL.cam) { camP.lerp(CTRL.cam.pos, 1 - Math.exp(-dt * 4)); camL.lerp(CTRL.cam.look, 1 - Math.exp(-dt * 5)); camera.position.copy(camP); camera.lookAt(camL); camYaw = Math.atan2(camP.x - CTRL.cam.look.x, camP.z - CTRL.cam.look.z); return; }
  if (H.v > .8 && performance.now() - lastDrag > (CTRL.car ? 700 : 1400)) camYaw += wrapA(H.h + Math.PI - camYaw) * (1 - Math.exp(-dt * (CTRL.car ? 3.2 : CTRL.camFollow || .9))); // yürürken yavaşça arkaya döner
  const dist = CTRL.car ? 9.5 + Math.min(3, H.v * .12) : 6.4 * (CTRL.zoom || 1), ch = Math.sin(camPitch) * dist, cr = Math.cos(camPitch) * dist;
  const tx = H.x + Math.sin(camYaw) * cr, tz = H.z + Math.cos(camYaw) * cr;
  // duvar arkasında kalmasın: yürünebilir alanda değilse yaklaş
  let k = 1; for (let i = 0; i < 6; i++) { const px = lerp(H.x, tx, k), pz = lerp(H.z, tz, k); if (walkable(px, pz, -.6) || ch * k > 9) break; k *= .78; }
  const wx = lerp(H.x, tx, k), wz = lerp(H.z, tz, k);
  const want = new THREE.Vector3(wx, 1.2 + ch * Math.max(k, .7), wz);
  if (!walkable(wx, wz, 1.5)) { want.y = Math.max(want.y, 4.4); const c = streetCenter(wx, wz); if (c && c[2] < 6) { want.x = lerp(wx, c[0], .7); want.z = lerp(wz, c[1], .7); } } // tentelerin üstünden, sokak ortasından bak
  const look = new THREE.Vector3(H.x, camera.aspect < 1 ? 1.85 : 1.35, H.z);
  if (!camInit) { camP.copy(want); camL.copy(look); camInit = true; }
  { const t = rayBoxes(look.x, look.y, look.z, want.x, want.y, want.z); if (t < 1) want.lerpVectors(look, want, Math.max(.12, t - .06));
    // çok yakına çekildiyse kamerayı açık tarafa doğru yavaşça döndür
    if (t < .6 && performance.now() - lastDrag > 600) { const tr = y => rayBoxes(look.x, look.y, look.z, H.x + Math.sin(y) * cr, want.y, H.z + Math.cos(y) * cr); const a = tr(camYaw + .6), b = tr(camYaw - .6); if (Math.max(a, b) > t + .1) camYaw += (a >= b ? 1 : -1) * dt * 3.5; } }
  camP.lerp(want, 1 - Math.exp(-dt * 8)); camL.lerp(look, 1 - Math.exp(-dt * 12));
  camera.position.copy(camP); if (CTRL.camOff) camera.position.add(CTRL.camOff); camera.lookAt(camL); // camOff: koşu sarsıntısı
  sun.position.set(H.x + TOD.sx, TOD.sy, H.z + 30); sun.target.position.set(H.x, 0, H.z);
}

// ---------- son işlem: mürekkep kenar çizgisi + yumuşak pastel ton ----------
class InkPass extends ShaderPass {
  constructor() {
    super({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, cNear: { value: .3 }, cFar: { value: 900 }, uK: { value: 1 }, uWarm: { value: 0 }, uN: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uRes; uniform float cNear, cFar, uK, uWarm, uN; varying vec2 vUv;
      float lin(vec2 uv) { float z = texture2D(tDepth, uv).x * 2. - 1.; return 2. * cNear * cFar / (cFar + cNear - z * (cFar - cNear)); }
      void main() {
        vec4 col = texture2D(tDiffuse, vUv); vec2 px = uK / uRes;
        float c = lin(vUv), l = lin(vUv - vec2(px.x, 0.)), r = lin(vUv + vec2(px.x, 0.)), d = lin(vUv - vec2(0., px.y)), u = lin(vUv + vec2(0., px.y));
        float e = (abs(l + r - 2. * c) + abs(u + d - 2. * c)) / c;
        float k = smoothstep(.014, .04, e) * (1. - smoothstep(80., 260., c));
        vec3 ink = vec3(.165, .141, .125) * (.4 + .6 * col.rgb) * (1. - uN * .85);
        // renk: gölgeler serin mor-mavi, ışık sıcak; biraz daha doygun (Messenger hissi)
        vec3 cc = col.rgb; float lum = dot(cc, vec3(.299, .587, .114));
        cc = mix(vec3(lum), cc, 1.28);
        cc *= mix(vec3(.80, .84, 1.02), vec3(1.03, 1.0, .95), smoothstep(.18, .7, lum));
        cc = mix(cc, cc * vec3(1.08, .97, .88) + vec3(.015, .0, -.005), uWarm); cc *= mix(vec3(1.), vec3(.9, .86, 1.02), uWarm * (1. - smoothstep(.15, .6, lum)) * .5);
        vec3 o = mix(cc, ink, k);
        o = mix(o, vec3(.97, .94, .89), .025); // kağıt tonu
        gl_FragColor = vec4(o, col.a);
      }` });
  }
  render(r, w, rb, dt, m) { this.uniforms.tDepth.value = rb.depthTexture; super.render(r, w, rb, dt, m); }
  setSize(w, h) { this.uniforms.uRes.value.set(w, h); this.uniforms.uK.value = Math.max(2.4, w / 520); }
}
// gerçekçi görünüm: hafif sinematik renk (kontrast, serin gölge / sıcak ışık, vinyet). Çıkış geçişinden sonra çalışır.
class GradePass extends ShaderPass {
  constructor() {
    super({ uniforms: { tDiffuse: { value: null }, uWarm: { value: 0 }, uN: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm, uN; varying vec2 vUv;
      void main() { vec4 col = texture2D(tDiffuse, vUv); vec3 c = col.rgb; float lum = dot(c, vec3(.2126, .7152, .0722));
        c = mix(vec3(lum), c, 1.08 - uN * .2);
        c = clamp((c - .5) * 1.05 + .5, 0., 1.);
        c *= mix(vec3(.95, .985, 1.04), vec3(1.03, 1.0, .96), smoothstep(.15, .8, lum));
        c = mix(c, c * vec3(1.07, .98, .9), uWarm * .5);
        float v = length((vUv - .5) * vec2(1.15, 1.)); c *= mix(1., .78, smoothstep(.35, .85, v));
        gl_FragColor = vec4(c, col.a); }` });
  }
}
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: isTouch ? 0 : GFX.high ? 4 : 2 }); rt.depthTexture = new THREE.DepthTexture(1, 1);
const composer = new EffectComposer(renderer, rt); composer.renderTarget2.depthTexture = new THREE.DepthTexture(1, 1);
composer.addPass(new RenderPass(scene, camera));
let AO = null, BLOOM = null;
if (GFX.real) {
  if (!GFX.low) { AO = new GTAOPass(scene, camera, 256, 256); AO.blendIntensity = GFX.high ? .9 : .75; AO.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.6, thickness: 1.4, scale: 1.25, samples: GFX.high ? 16 : 8 }); AO.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 }); composer.addPass(AO); }
  if (!GFX.low) { BLOOM = new UnrealBloomPass(new THREE.Vector2(256, 256), .18, .45, 1.05); composer.addPass(BLOOM); }
  composer.addPass(new OutputPass()); INK = new GradePass(); composer.addPass(INK);
} else { INK = new InkPass(); composer.addPass(INK); composer.addPass(new OutputPass()); }
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 68 : 55; camera.updateProjectionMatrix(); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); if (BLOOM) BLOOM.setSize(innerWidth / 2, innerHeight / 2); }
addEventListener('resize', resize); resize();

// ---------- giriş: intro kamerası Saat Kulesi etrafında süzülür ----------
let playing = false, introT = 0;
function start() { if (playing) return; playing = true; document.body.classList.remove('intro'); camInit = false; camYaw = H.h + Math.PI; onStart(); }
import { setMode } from './mode.js';
$('bGo').addEventListener('click', () => start()); $('bGame').addEventListener('click', () => start());
function introCam(dt) { // gece yarısı: denizden kuleye, ay ışığı
  introT += dt * (REDUCED ? 0 : .05); const tall = camera.aspect < 1, w = Math.sin(introT) * 2.5;
  if (!introCam.set) { introCam.set = 1; setTOD(1, .92); }
  if (tall) { camera.position.set(-82, 12, 2 + w); camera.lookAt(0, 9, -1); } else { camera.position.set(-78, 10 + w * .3, 6 + w); camera.lookAt(0, 8, -15); }
  sun.position.set(-160, 26, -30); sun.target.position.set(0, 0, 0); }
let onStart = () => {};

// ---------- döngü ----------
const clock = new THREE.Clock(); const TICKS = [], VIS = []; // VIS: menüde de çalışan görsel tikler
let FREEZE = false, simOff = 0; // dbg: kareyi dondurup elle adımla (pürüzsüz video kaydı için)
function update(dt, t) { if (CTRL.timeK) dt *= CTRL.timeK; /* timeK: yavaş çekim */ skyTick(); if (playing) { heroTick(dt, t); camTick(dt); TICKS.forEach(f => f(dt, t)); } else introCam(dt); VIS.forEach(f => f(dt, t)); }
VIS.push(dt => peopleCull(camera.position, dt, isTouch ? 80 : 110)); // uzak karakterleri çizme
let realN = 0; if (GFX.real) VIS.push(() => { if (realN++ % 20 === 0) realify(scene); }); // yeni eklenen nesneler de PBR'a geçsin
function loop() {
  const d = clock.getDelta();
  if (!FREEZE) { const dt = Math.min(d, .05); update(dt, clock.elapsedTime + simOff); syncPSX(); composer.render(dt); } else simOff -= d;
  requestAnimationFrame(loop);
}
function dbgStep(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) { simOff += dt; update(dt, clock.elapsedTime + simOff); } syncPSX(); composer.render(dt); }
// yükleme sayacı 0→100
{ let n = 0; const el = $('lpct'); const iv = setInterval(() => { n = Math.min(100, n + 7 + Math.floor(Math.random() * 9)); el.textContent = String(n).padStart(3, '0'); if (n >= 100) { clearInterval(iv); setTimeout(() => $('load').classList.add('out'), 200); } }, 40); }
loop();

export { ZONES, building, palm, mergeStatic, keys, inkHull, inflate, INK_M, PLAZA, STAT, P as PAL, box, cyl, addMesh, CTRL, CAMBOX, streetCenter, SOLIDS, scene, camera, H, hero, SHOP_SPOTS, TICKS, VIS, walkable, STREETS, COURTS, TOWER, tm, $, rnd, pick, lerp, clamp, isTouch, REDUCED };
if (DBG) window.__k = { freeze: v => { FREEZE = v; }, step: dbgStep, CTRL, hero, H, tp: (x, z) => { H.x = x; H.z = z; }, spots: SHOP_SPOTS, walkable, start, cam: (y, p) => { camYaw = y; if (p !== undefined) camPitch = p; lastDrag = performance.now() + 1e6; }, info: () => renderer.info.render, R: renderer, scene };
export function setOnStart(f) { onStart = f; }
export function setCamYaw(y) { camYaw = y; camInit = false; }
export function camYawNow() { return camYaw; }
export function heroReact(kind, o) { return reactA(HA, kind, o); }
// olaylara bedenle tepki: defter sayfası → sevinç, körfez temizlendi → sevinç, kovalamacada çarpışma → sendeleme
addEventListener('km-page', () => setTimeout(() => reactA(HA, 'cheer', { pri: 2 }), 300));
addEventListener('km-korfez', () => reactA(HA, 'cheer', { pri: 2 }));
addEventListener('km-dance', () => reactA(HA, 'cheer', { pri: 2 }));
export { setTOD, TOD, sun, SKY_U, renderer };
export function snap() { syncPSX(); composer.render(0); return renderer.domElement.toDataURL('image/png'); }
