// Alsancak: Kordon'un arkasında ızgara sokaklar. Kıbrıs Şehitleri (yaya, kafeler, ışık zincirleri),
// ara sokaklar (Kordon'a açılır), arka cadde. Başta kilitli: hikâye görevi açar.
import * as THREE from '../js/three.module.min.js';
import { tm, ZONES, SOLIDS, building, mergeStatic, palm, rnd, pick, scene } from './k.js';
import { CROSS } from './kordon.js';

export const ALS = { z0: -412, z1: -142, kibris: 50, back: 105, x1: 132 };
const AG = new THREE.Group();
function bx(w, h, d, m, x, y, z, p = AG) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; }
function cy(rt, rb, h, s, m, x, y, z, p = AG) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); p.add(o); return o; }

// ---------- yürünebilir alanlar (kilitli başlar) ----------
const LK = [];
for (const z of CROSS) LK.push({ n: 'Alsancak', x0: -9, x1: ALS.x1, z0: z - 4.5, z1: z + 4.5, locked: true });
LK.push({ n: 'Kıbrıs Şehitleri', x0: ALS.kibris - 4, x1: ALS.kibris + 4, z0: ALS.z0, z1: ALS.z1, locked: true });
LK.push({ n: 'Arka cadde', x0: ALS.back - 5, x1: ALS.back + 5, z0: ALS.z0, z1: ALS.z1, locked: true });
ZONES.push(...LK);

// ---------- zemin ----------
const asphalt = tm(0x8d9298), cobble = tm(0xd8cdbb), walkM = tm(0xe4dac8), lineW = tm(0xf6f2ea);
for (const z of CROSS) { bx(ALS.x1 + 9, .04, 9, asphalt, (ALS.x1 - 9) / 2, .006, z); bx(ALS.x1 + 9, .04, 1.4, walkM, (ALS.x1 - 9) / 2, .02, z - 3.8); bx(ALS.x1 + 9, .04, 1.4, walkM, (ALS.x1 - 9) / 2, .02, z + 3.8); }
bx(8, .04, ALS.z1 - ALS.z0, cobble, ALS.kibris, .012, (ALS.z0 + ALS.z1) / 2);
for (let z = ALS.z0 + 2; z < ALS.z1; z += 2.4) bx(7.6, .02, .1, tm(0xc9bca6), ALS.kibris, .03, z); // taş derzleri
bx(10, .04, ALS.z1 - ALS.z0, asphalt, ALS.back, .008, (ALS.z0 + ALS.z1) / 2);
for (let z = ALS.z0 + 4; z < ALS.z1; z += 7) bx(.14, .02, 3, lineW, ALS.back, .03, z);

// ---------- bloklar: sokaklara bakan binalar ----------
const XS = [[4.5, ALS.kibris - 4], [ALS.kibris + 4, ALS.back - 5], [ALS.back + 5, ALS.x1 + 4]];
const ZS = [[ALS.z0 - 4, CROSS[2] - 4.5], [CROSS[2] + 4.5, CROSS[1] - 4.5], [CROSS[1] + 4.5, CROSS[0] - 4.5], [CROSS[0] + 4.5, ALS.z1 + 6]];
const ALS_SHOPS = [13, 1, 14, 9, 7, 13, 11, 5]; // KAHVECİ, KUMRU, LOKANTA, ŞEKERCİ, ÇAY OCAĞI…
const fillM = tm(0xe9dccb);
function row(a, b, place) { for (let u = a; u < b - 5;) { const w = Math.min(6.5 + rnd() * 3.5, b - u); if (w < 5) break; place(u + w / 2, w); u += w + .05; } }
for (const [x0, x1] of XS) for (const [z0, z1] of ZS) {
  const d = 9;
  // doğu-batı sokağa bakanlar (blok kuzey ve güney kenarı)
  if (z1 > ALS.z0 + 2 && z1 < ALS.z1) row(x0 + d, x1 - d, (u, w) => building(u, z1 - d / 2 - .2, 0, w, d, 9 + rnd() * 7, pick(ALS_SHOPS), AG));
  if (z0 > ALS.z0) row(x0 + d, x1 - d, (u, w) => building(u, z0 + d / 2 + .2, Math.PI, w, d, 9 + rnd() * 7, pick(ALS_SHOPS), AG));
  // kuzey-güney caddeye bakanlar (blok doğu ve batı kenarı)
  if (x1 < ALS.x1) row(z0 + .3, z1 - .3, (u, w) => building(x1 - d / 2 - .2, u, Math.PI / 2, w, d, 10 + rnd() * 7, pick(ALS_SHOPS), AG));
  if (x0 > 5) row(z0 + .3, z1 - .3, (u, w) => building(x0 + d / 2 + .2, u, -Math.PI / 2, w, d, 10 + rnd() * 7, pick(ALS_SHOPS), AG));
  // blok içi dolgu (boş görünmesin)
  const iw = x1 - x0 - 2 * d - .6, id = z1 - z0 - 2 * d - .6; if (iw > 2 && id > 2) bx(iw, 11, id, fillM, (x0 + x1) / 2, 5.5, (z0 + z1) / 2);
}

// ---------- Kıbrıs Şehitleri: ışık zincirleri, kafe masaları, ağaçlar ----------
const wireM = tm(0x3b3632), bulbM = new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), tableM = tm(0xf6efe4), chairM = [tm(0x6f9fb3), tm(0xd96c9a), tm(0x9baa6b)];
const G_BULB = new THREE.SphereGeometry(.09, 6, 5);
for (let z = ALS.z0 + 8; z < ALS.z1 - 4; z += 6) { if (CROSS.some(c => Math.abs(z - c) < 6)) continue;
  const sag = (t) => 5.6 - Math.sin(t * Math.PI) * .7; bx(7.4, .03, .03, wireM, ALS.kibris, 5.3, z);
  for (let k = 0; k <= 8; k++) { const t = k / 8, b = new THREE.Mesh(G_BULB, bulbM); b.position.set(ALS.kibris - 3.7 + t * 7.4, sag(t) - .35, z); AG.add(b); } }
for (let z = ALS.z0 + 14; z < ALS.z1 - 8; z += 17) { if (CROSS.some(c => Math.abs(z - c) < 8)) continue;
  for (const s of [-1, 1]) { const x = ALS.kibris + s * 2.4; cy(.4, .4, .05, 10, tableM, x, .75, z); cy(.05, .05, .75, 5, wireM, x, .37, z); for (const dz of [-.75, .75]) bx(.42, .45, .42, pick(chairM), x, .23, z + dz); SOLIDS.push([x, z, .8]); } }
// arka cadde ağaçları
const leafM = tm(0x8fa65e), trunkM = tm(0x9c7a5a);
for (let z = ALS.z0 + 10; z < ALS.z1 - 6; z += 15) { if (CROSS.some(c => Math.abs(z - c) < 7)) continue; for (const s of [-1, 1]) { const x = ALS.back + s * 4.2; cy(.16, .2, 3, 6, trunkM, x, 1.5, z); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 0), leafM); c.position.set(x, 3.9, z); c.scale.y = .85; AG.add(c); SOLIDS.push([x, z, .45]); } }

// ---------- giriş bariyerleri (Kordon tarafında, kilitliyken) ----------
const barG = new THREE.Group(); scene.add(barG);
const stripe = document.createElement('canvas'); stripe.width = 64; stripe.height = 16; { const g = stripe.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6f2ea' : '#ff5b1f'; g.fillRect(i * 8, 0, 8, 16); } }
const stT = new THREE.CanvasTexture(stripe); stT.wrapS = THREE.RepeatWrapping; stT.repeat.set(3, 1); stT.colorSpace = THREE.SRGBColorSpace;
const stM = tm(0xffffff, { map: stT }), poleM = tm(0x4a4e55);
for (const z of CROSS) { bx(.2, .5, 8.4, stM, -6.5, .9, z, barG); for (const dz of [-4, 0, 4]) bx(.5, 1.2, .14, poleM, -6.5, .6, z + dz, barG); }
export function unlockAlsancak(fx) {
  for (const r of LK) r.locked = false;
  if (!fx) { barG.visible = false; return; }
  let t = 0; const iv = setInterval(() => { t += .05; barG.position.y = -t * t * 3; barG.rotation.z = 0; if (t > 1) { clearInterval(iv); barG.visible = false; } }, 16);
}
if (localStorage.getItem('km-als') === '1') unlockAlsancak(false);

mergeStatic(AG);
if (location.search.includes('dbg')) window.__als = unlockAlsancak;
