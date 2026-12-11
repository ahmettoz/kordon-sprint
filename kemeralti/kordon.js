// Kordon: Konak'tan kuzeye deniz kenarı. Rıhtım, yürüyüş yolu, bisiklet yolu, çim + palmiyeler,
// iki yönlü cadde (park şeritleri), kaldırım ve balkonlu Kordon apartmanları. Toon stil, birleştirilmiş tek grup.
import * as THREE from '../js/three.module.min.js';
import { GFX } from './gfx.js';
import { kordonFacade, facadeMat } from './facade.js';
import { tm, PLAZA, SOLIDS, CAMBOX, palm, mergeStatic, inkHull, rnd, pick } from './k.js';

export const KORDON = { x0: PLAZA.x0 - .6, z0: -420, z1: PLAZA.z0 + 2, road: [-30, -14], laneS: -25.2, laneN: -18.8, parkW: -28.6, parkE: -15.4 };
const KG = new THREE.Group();
const Z0 = KORDON.z0, Z1 = KORDON.z1, LEN = Z1 - Z0, ZM = (Z0 + Z1) / 2, X0 = KORDON.x0;
function bx(w, h, d, m, x, y, z, p = KG, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }
function cy(rt, rb, h, s, m, x, y, z, p = KG) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); p.add(o); return o; }
function strip(x0, x1, y, m) { bx(x1 - x0, .04, LEN, m, (x0 + x1) / 2, y, ZM); }

// ---------- zemin şeritleri (batıdan doğuya) ----------
const granite = tm(0xd9d3c8), tactile = tm(0xe9c46a), bikeM = tm(0x9fc3cf), lawnM = tm(0x9baa6b), curbM = tm(0xefe8dc), asphalt = tm(0x8d9298), walkM = tm(0xe4dac8), lineW = tm(0xf6f2ea), lineY = tm(0xe9c46a);
bx(260, .04, 60, tm(0xd6c8b2), 100, -.02, Z0 - 10); // kuzey ucu dolgu
bx(300, .04, LEN, tm(0xd6c8b2), 140, -.025, ZM); // Kordon arkası (ileride Alsancak)
strip(X0, -36, .01, granite); strip(X0 + 1.1, X0 + 1.5, .03, tactile);
strip(-36, -34.4, .015, bikeM); strip(-34.4, -30, .02, lawnM);
bx(.3, .2, LEN, curbM, -30.15, .1, ZM); bx(.3, .2, LEN, curbM, -13.85, .1, ZM);
strip(-30, -14, .005, asphalt); strip(-14, -8, .02, walkM);
bx(.12, .02, LEN, lineY, -22.1, .03, ZM); bx(.12, .02, LEN, lineY, -21.9, .03, ZM);
for (let z = Z0 + 4; z < Z1 - 4; z += 7) for (const x of [-27, -17]) bx(.14, .02, 3, lineW, x, .03, z);
// bisiklet yolu çizgileri
for (let z = Z0 + 6; z < Z1 - 4; z += 5) bx(.08, .02, 2, lineW, -35.2, .03, z);
// rıhtım taşı + babalar
bx(.9, .32, LEN, tm(0xcfc1a8), X0 + .45, .14, ZM);
const ironM = tm(0x3a3f46);
for (let z = Z0 + 8; z < Z1 - 6; z += 16) { cy(.18, .22, .55, 8, ironM, X0 + .5, .4, z); SOLIDS.push([X0 + .5, z, .3]); }

// ---------- palmiyeler + lambalar + banklar ----------
for (let z = Z0 + 10; z < Z1 - 8; z += 13) palm(-32.2 + (rnd() - .5) * .8, z, 6.5 + rnd() * 2.5, KG);
const poleM = tm(0x4a4e55); export const lampM = tm(0xfff3d6);
function lamp(x, z, two) { cy(.08, .11, 6.4, 6, poleM, x, 3.2, z); if (two) { bx(2.4, .1, .1, poleM, x, 6.3, z); for (const s of [-1, 1]) bx(.5, .18, .3, lampM, x + s * 1.2, 6.2, z); } else { bx(.9, .08, .08, poleM, x + .4, 6.3, z); bx(.5, .18, .3, lampM, x + .8, 6.2, z); } SOLIDS.push([x, z, .25]); }
for (let z = Z0 + 14; z < Z1 - 6; z += 26) { lamp(-37, z, false); lamp(-13.2, z + 13, false); }
const woodM = tm(0x9c7a5a);
for (let z = Z0 + 20; z < Z1 - 10; z += 31) { bx(.6, .12, 2.2, woodM, -38.4, .5, z); bx(.12, .5, 2.2, woodM, -38.1, .8, z); for (const s of [-1, 1]) bx(.5, .5, .1, poleM, -38.4, .25, z + s * .9); SOLIDS.push([-38.3, z - .6, .5], [-38.3, z + .6, .5]); }

// ---------- Kordon apartmanları: beyaz/pastel, kat kat balkon, cam korkuluk, bej güneşlik ----------
const KWALL = [0xf4f1ea, 0xeee5d6, 0xe9eef0, 0xf3e3dc, 0xe6ecdf, 0xf6efe4];
function kFacade(wall) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#' + wall.toString(16).padStart(6, '0'); g.fillRect(0, 0, 128, 128);
  // 1 kat × 2 pencere (tekrar eder)
  for (let i = 0; i < 2; i++) { const x = 12 + i * 64; g.fillStyle = '#46525c'; g.fillRect(x, 24, 40, 70); g.fillStyle = 'rgba(205,230,240,.4)'; g.fillRect(x + 5, 30, 8, 58); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 3, 94, 46, 4); }
  g.fillStyle = 'rgba(80,60,40,.08)'; g.fillRect(0, 120, 128, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return tm(0xffffff, { map: t });
}
const KF = KWALL.map((c, i) => GFX.real ? facadeMat(tm, kordonFacade(c, i + 1)) : kFacade(c)), KW = KWALL.map(c => tm(c));
const slabM = tm(0xf7f4ee), railM = tm(0xbfdbe3), blindM = [tm(0xe8d6b8), tm(0xd8c3a0), tm(0xcfe3ea), tm(0xeec3cf)], shopG = tm(0x3e4a55), awnM = [tm(0xff8a5b), tm(0x9baa6b), tm(0x6f9fb3), tm(0xd96c9a), tm(0x2f3b45)];
const tankM = tm(0xeeeeea), solarM = tm(0x4a5f78);
function scaleUV(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }
function kblock(zc, w, h) {
  const d = 12, x = -8 + d / 2, G = new THREE.Group(); G.position.set(x, 0, zc); G.rotation.y = -Math.PI / 2; KG.add(G); // yerel +z = denize bakar
  const k = Math.floor(rnd() * KF.length), floors = Math.floor((h - 4) / 3), fm = KF[k], wm = KW[k];
  const geo = scaleUV(new THREE.BoxGeometry(w, h - 4, d), w / 6, floors); const m = new THREE.Mesh(geo, [fm, fm, wm, wm, fm, fm]); m.position.y = 4 + (h - 4) / 2; G.add(m);
  bx(w, 4, d - .6, wm, 0, 2, -.3, G); // zemin kat
  const fz = d / 2;
  bx(w * .92, 3, .1, shopG, 0, 1.6, fz - .25, G); // kafe camı
  const aw = pick(awnM); const a = bx(w * .94, .1, 2.2, aw, 0, 3.55, fz + .8, G); a.rotation.x = .18; bx(w * .94, .4, .06, aw, 0, 3.3, fz + 1.88, G);
  for (let f = 0; f < floors; f++) { const y = 4 + f * 3;
    if (f % 2 === 0 || h > 18) { bx(w * .9, .16, 1.4, slabM, 0, y, fz + .7, G); bx(w * .9, .85, .05, railM, 0, y + .5, fz + 1.38, G); }
    if (rnd() < .55) bx(w * .42, 1.8, .06, pick(blindM), (rnd() < .5 ? -1 : 1) * w * .22, y + 1.85, fz + .9, G); }
  bx(w + .3, .5, d + .3, slabM, 0, h + .25, 0, G); // korkuluk/korniş
  if (rnd() < .7) { cy(.6, .6, 1.2, 10, tankM, -w * .25, h + 1.1, -1, G); }
  if (rnd() < .6) { const s = bx(2.4, .08, 1.4, solarM, w * .2, h + 1, 0, G); s.rotation.x = -.5; }
  CAMBOX.push({ x, z: zc, ry: -Math.PI / 2, hw: w / 2, hd: d / 2 + 1.4, h: h + 1 });
}
// sokak araları (ileride Alsancak'a açılır)
export const CROSS = [-150, -250, -345]; // Alsancak'a açılan ara sokaklar (genişlik 9)
for (let z = Z1 - 12; z > Z0 + 12;) { const w = 14 + rnd() * 8, h = 16 + Math.floor(rnd() * 3) * 3 + (rnd() < .2 ? 6 : 0); if (z - w < Z0 + 8) break;
  const cs = CROSS.find(c => z > c - 4.5 && z - w < c + 4.5); if (cs !== undefined) { if (z - (cs + 4.6) > 6) kblock(z - (z - cs - 4.6) / 2, z - cs - 4.6, h); z = cs - 4.6; continue; }
  kblock(z - w / 2, w, h); z -= w + (rnd() < .3 ? 9 : .4); }

// ---------- kafe şemsiyeleri (kaldırımda) ----------
const umbM = [tm(0xf6efe4), tm(0xff8a5b), tm(0x9baa6b)];
for (let z = Z0 + 30; z < Z1 - 20; z += 37) { if (rnd() < .3) continue; const um = pick(umbM);
  for (const dz of [-2.4, 2.4]) { cy(.04, .04, 2.4, 5, poleM, -10.6, 1.2, z + dz); const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, .6, 8), um); c.position.set(-10.6, 2.5, z + dz); KG.add(c); cy(.45, .45, .06, 10, slabM, -10.6, .75, z + dz); for (const s of [-1, 1]) bx(.4, .45, .4, woodM, -10.6 + s * .8, .22, z + dz); SOLIDS.push([-10.6, z + dz, .9]); } }

// ---------- kuzey ucu: yol çalışması bariyeri (Alsancak yakında) ----------
const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128; { const g = signC.getContext('2d'); g.fillStyle = '#2f5d8a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); g.fillStyle = '#fff'; g.font = '600 46px Geist, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALSANCAK  ·  YAKINDA', 256, 66); }
const signT = new THREE.CanvasTexture(signC); signT.colorSpace = THREE.SRGBColorSpace;
{ const z = Z0 + 1.2; const stripe = document.createElement('canvas'); stripe.width = 64; stripe.height = 16; const g = stripe.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6f2ea' : '#ff5b1f'; g.fillRect(i * 8, 0, 8, 16); } const st = new THREE.CanvasTexture(stripe); st.wrapS = THREE.RepeatWrapping; st.repeat.set(6, 1); st.colorSpace = THREE.SRGBColorSpace;
  const stM = tm(0xffffff, { map: st });
  for (let x = X0 + 2; x < -9; x += 4.2) { bx(3.8, .5, .2, stM, x + 1.9, .9, z); for (const s of [0, 3.6]) bx(.14, 1.2, .5, poleM, x + s + .1, .6, z); }
  cy(.1, .1, 4.4, 6, poleM, -22, 2.2, z + .4); const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), tm(0xffffff, { map: signT })); sg.position.set(-22, 4.2, z + .52); KG.add(sg); }

mergeStatic(KG);
