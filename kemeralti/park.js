// Kültürpark: Alsancak'ın doğusunda fuar parkı (kapı kemeri, çınarlar, havuz, dönme dolap). Hikâye 7 bitince açılır.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, ZONES, SOLIDS, CAMBOX, TICKS, mergeStatic, inkHull, rnd } from './k.js';

export const PARK = { x0: 142, x1: 226, z0: -262, z1: -150, gateZ: -250, pond: [188, -206, 8], wheel: [208, -168] };
const PZ = [{ n: 'Kültürpark', x0: PARK.x0, x1: PARK.x1, z0: PARK.z0, z1: PARK.z1, locked: true }, { n: 'Kültürpark yolu', x0: 128, x1: PARK.x0 + 1, z0: PARK.gateZ - 4.5, z1: PARK.gateZ + 4.5, locked: true }];
ZONES.push(...PZ);

const PG = new THREE.Group(); scene.add(PG);
function bx(w, h, d, m, x, y, z, p = PG, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }
function cy(rt, rb, h, s, m, x, y, z, p = PG) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); p.add(o); return o; }
const cx = (PARK.x0 + PARK.x1) / 2, cz = (PARK.z0 + PARK.z1) / 2, W = PARK.x1 - PARK.x0, D = PARK.z1 - PARK.z0;

// zemin: çim + yollar + bağlantı sokağı
bx(W, .04, D, tm(0xa9b874), cx, .01, cz);
bx(16, .04, 9, tm(0xd8cdbb), 136, .012, PARK.gateZ);
const pathM = tm(0xe6d9c1);
bx(64, .03, 4.6, pathM, PARK.x0 + 32, .04, PARK.gateZ); // giriş aksı
bx(4.6, .03, D - 6, pathM, 168, .045, cz); // kuzey-güney aksı
bx(40, .03, 4.2, pathM, 190, .05, -168); // dönme dolaba
{ const r = new THREE.Mesh(new THREE.RingGeometry(PARK.pond[2] + .6, PARK.pond[2] + 3.6, 32).rotateX(-Math.PI / 2), pathM); r.position.set(PARK.pond[0], .055, PARK.pond[1]); PG.add(r); }
// havuz + fıskiye
{ const [px, pz, pr] = PARK.pond; const w = new THREE.Mesh(new THREE.CircleGeometry(pr, 32).rotateX(-Math.PI / 2), tm(0x8fc6d6)); w.position.set(px, .07, pz); PG.add(w);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(pr, .3, 6, 40).rotateX(Math.PI / 2), tm(0xf1e8da)); rim.position.set(px, .2, pz); PG.add(rim);
  cy(.9, 1.2, .8, 12, tm(0xf1e8da), px, .4, pz); cy(.18, .18, 1.6, 8, tm(0xf1e8da), px, 1.2, pz);
  SOLIDS.push([px, pz, pr + .4]); }
// çit (çalı) kenarları, girişte boşluk
const hedge = tm(0x7f9a5a);
bx(W, 1, .9, hedge, cx, .5, PARK.z0); bx(W, 1, .9, hedge, cx, .5, PARK.z1); bx(.9, 1, D, hedge, PARK.x1, .5, cz);
bx(.9, 1, PARK.gateZ - 5 - PARK.z0, hedge, PARK.x0, .5, (PARK.z0 + PARK.gateZ - 5) / 2); bx(.9, 1, PARK.z1 - PARK.gateZ - 5, hedge, PARK.x0, .5, (PARK.z1 + PARK.gateZ + 5) / 2);
// kapı kemeri + tabela
{ const stone = tm(0xf1e8da), z = PARK.gateZ, x = PARK.x0;
  for (const s of [-1, 1]) { bx(1.4, 6.4, 1.4, stone, x, 3.2, z + s * 4.6); bx(1.8, .4, 1.8, tm(0xd96c9a), x, 6.6, z + s * 4.6); }
  bx(1.2, 1.4, 10.6, stone, x, 5.8, z);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = '#ff5b1f'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#fff'; g.font = '600 56px Geist, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KÜLTÜRPARK', 256, 52);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5), new THREE.MeshBasicMaterial({ map: tx })); sg.position.set(x - .62, 5.8, z); sg.rotation.y = -Math.PI / 2; scene.add(sg);
  SOLIDS.push([x, z - 4.6, 1], [x, z + 4.6, 1]); }
// çınarlar (yol, havuz, dolap dışında)
{ const leaf = [tm(0x9baa6b), tm(0x8b9c5c), tm(0xa9b874)], trunk = tm(0x9c8a72); let n = 0;
  for (let k = 0; k < 400 && n < 30; k++) { const x = PARK.x0 + 4 + rnd() * (W - 8), z = PARK.z0 + 4 + rnd() * (D - 8);
    if (Math.abs(z - PARK.gateZ) < 6 && x < PARK.x0 + 66) continue; if (Math.abs(x - 168) < 6) continue; if (Math.abs(z + 168) < 6 && x > 166) continue;
    if (Math.hypot(x - PARK.pond[0], z - PARK.pond[1]) < PARK.pond[2] + 7) continue; if (Math.hypot(x - PARK.wheel[0], z - PARK.wheel[1]) < 12) continue;
    if (SOLIDS.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2] + 4)) continue;
    const s = .8 + rnd() * .5; cy(.3 * s, .42 * s, 4.2 * s, 7, trunk, x, 2.1 * s, z);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.7 + rnd() * .7) * s, 0), leaf[(i + n) % 3]); const a = i / 4 * 6.28 + rnd(); b.position.set(x + Math.cos(a) * 1.3 * s, (5 + rnd()) * s, z + Math.sin(a) * 1.3 * s); PG.add(b); }
    SOLIDS.push([x, z, .7]); n++; } }
// banklar + lambalar yol boyunca
{ const wood = tm(0xb98a5e), iron = tm(0x3a3a3a), lampM = tm(0xfff3c4);
  for (let x = PARK.x0 + 8; x < PARK.x0 + 62; x += 12) for (const s of [-1, 1]) { const z = PARK.gateZ + s * 3.6; bx(1.8, .12, .5, wood, x, .5, z); bx(1.8, .5, .1, wood, x, .8, z + s * .22); cy(.07, .09, 3.6, 6, iron, x + 6, 1.8, z); const l = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), lampM); l.position.set(x + 6, 3.7, z); PG.add(l); } }
// pamuk şekerci tezgâhı
{ bx(2.2, 1, 1.2, tm(0xf6efe2), 160, .5, -244); const tp = new THREE.Mesh(new THREE.ConeGeometry(1.8, .9, 10), tm(0xd96c9a)); tp.position.set(160, 2.9, -244); PG.add(tp); cy(.06, .06, 2.4, 6, tm(0x3a3a3a), 160, 1.6, -244);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), tm([0xf4b6cf, 0xbfe3ef, 0xf6efe2][i])); c.position.set(159.4 + i * .6, 1.3, -243.6); PG.add(c); } SOLIDS.push([160, -244, 1.4]); }
inkHull(PG, .03); mergeStatic(PG);

// dönme dolap (döner, birleştirilmez)
export const WHEEL = new THREE.Group();
{ const [wx, wz] = PARK.wheel, frame = tm(0xf1e8da), R = 9; const base = new THREE.Group(); base.position.set(wx, 0, wz); scene.add(base);
  for (const s of [-1, 1]) for (const d of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.4, 11, .4), frame); leg.position.set(s * 1.6, 5, d * 3.2); leg.rotation.x = -d * .3; base.add(leg); }
  WHEEL.position.set(wx, 10.4, wz); scene.add(WHEEL); const ring = new THREE.Mesh(new THREE.TorusGeometry(R, .18, 6, 48).rotateY(Math.PI / 2), frame); WHEEL.add(ring);
  for (let i = 0; i < 12; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.12, R * 2, .12), frame); sp.rotation.x = i / 12 * Math.PI; WHEEL.add(sp); }
  const cols = [0xff8a5b, 0xd96c9a, 0xa8d5e2, 0xe9c46a, 0x9baa6b, 0xff5b1f];
  WHEEL.userData.cabs = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 1.2), tm(cols[i % 6])); c.position.set(0, Math.cos(a) * R, Math.sin(a) * R); WHEEL.add(c); WHEEL.userData.cabs.push(c); }
  inkHull(WHEEL, .04); inkHull(base, .04); SOLIDS.push([wx, wz - 3.2, 1], [wx, wz + 3.2, 1]); }
TICKS.push((dt) => { WHEEL.rotation.x += dt * .12; for (const c of WHEEL.userData.cabs) c.rotation.x = -WHEEL.rotation.x; });

// giriş bariyeri (kilitliyken)
const barG = new THREE.Group(); scene.add(barG);
{ const st = tm(0xff5b1f), pole = tm(0xf6f6f2); bx(.2, .5, 8.4, st, 131, .9, PARK.gateZ, barG); for (const dz of [-4, 0, 4]) bx(.5, 1.2, .14, pole, 131, .6, PARK.gateZ + dz, barG); }
export function unlockPark(fx) {
  for (const r of PZ) r.locked = false;
  if (!fx) { barG.visible = false; return; }
  let t = 0; const iv = setInterval(() => { t += .05; barG.position.y = -t * t * 3; if (t > 1) { clearInterval(iv); barG.visible = false; } }, 16);
}
if (+(localStorage.getItem('km-hik') || 0) >= 7) unlockPark(false);
if (location.search.includes('dbg')) window.__park = { PARK, unlockPark };
