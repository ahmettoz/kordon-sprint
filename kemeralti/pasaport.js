// Pasaport iskelesi: Kordon'un ortasında denize uzanan iskele, vapur binası, yanaşmış vapur.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, ZONES, SOLIDS, CAMBOX, mergeStatic, TICKS, inkHull } from './k.js';
import { ferry } from './seaside.js';
import { KORDON } from './kordon.js';

export const PAS = { z: -205, x0: -74, w: 12 }; // iskele: x -74..X0, z ±6
const X0 = KORDON.x0, PG = new THREE.Group();
function bx(w, h, d, m, x, y, z, p = PG) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; }
function cy(rt, rb, h, s, m, x, y, z, p = PG) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); p.add(o); return o; }
for (let i = SOLIDS.length - 1; i >= 0; i--) if (Math.abs(SOLIDS[i][0] - (X0 + .5)) < .2 && Math.abs(SOLIDS[i][1] - PAS.z) < 7) SOLIDS.splice(i, 1);
ZONES.push({ n: 'Pasaport', x0: PAS.x0, x1: X0 + 1.2, z0: PAS.z - PAS.w / 2, z1: PAS.z + PAS.w / 2 });
const L = X0 - PAS.x0, cx = (X0 + PAS.x0) / 2;
const deck = tm(0xb98a5e), deckD = tm(0x9c7a5a), stone = tm(0xcfc1a8), iron = tm(0x3a3f46), white = tm(0xf6f1e8), roofM = tm(0xd08a6a), glass = tm(0x46525c), accent = tm(0x6f9fb3);
bx(L, .5, PAS.w, deck, cx, -.2, PAS.z); for (let x = PAS.x0 + 1; x < X0; x += 1.4) bx(.08, .02, PAS.w - .4, deckD, x, .06, PAS.z);
for (let x = PAS.x0 + 2; x < X0; x += 5) for (const s of [-1, 1]) cy(.3, .3, 4, 8, deckD, x, -2, PAS.z + s * (PAS.w / 2 - .4));
// korkuluk
for (const s of [-1, 1]) { bx(L, .08, .08, iron, cx, 1.05, PAS.z + s * (PAS.w / 2 - .1)); for (let x = PAS.x0 + 1; x < X0; x += 2) bx(.08, 1.05, .08, iron, x, .52, PAS.z + s * (PAS.w / 2 - .1)); }
bx(.08, 1.05, PAS.w, iron, PAS.x0 + .1, .52, PAS.z); bx(.08, .08, PAS.w, iron, PAS.x0 + .1, 1.05, PAS.z);
// iskele binası (kemerli cephe, küçük kule) — kıyı tarafında, iskele girişinin iki yanında
function hall(z) { const x = X0 - 6; bx(9, 5, 4.5, white, x, 2.5, z); bx(9.4, .5, 4.9, stone, x, 5.25, z); for (let k = -1; k <= 1; k++) { bx(1.6, 2.6, .1, glass, x + k * 2.8, 1.8, z + (z < PAS.z ? 2.27 : -2.27)); } const r = new THREE.Mesh(new THREE.CylinderGeometry(.01, 3.8, 1.6, 4).rotateY(Math.PI / 4).scale(1.7, 1, .9), roofM); r.position.set(x, 6.3, z); PG.add(r);
  CAMBOX.push({ x, z, ry: 0, hw: 4.6, hd: 2.4, h: 7 }); }
hall(PAS.z - 8.6); hall(PAS.z + 8.6);
// saat kulesi gibi küçük direk + tabela
cy(.25, .25, 7, 8, white, X0 - 1.5, 3.5, PAS.z - 6.2); bx(1.2, 1.2, 1.2, accent, X0 - 1.5, 7.4, PAS.z - 6.2);
const c = document.createElement('canvas'); c.width = 512; c.height = 96; { const g = c.getContext('2d'); g.fillStyle = '#2f5d8a'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#fff'; g.font = '600 44px Geist, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PASAPORT İSKELESİ', 256, 50); }
const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
for (const z of [PAS.z - 6.4, PAS.z + 6.4]) { cy(.08, .08, 3.4, 6, iron, X0 + .5, 1.7, z); }
{ const s = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), tm(0xffffff, { map: tx, side: THREE.DoubleSide })); s.position.set(X0 + .5, 3.6, PAS.z); s.rotation.y = Math.PI / 2; PG.add(s); }
bx(.12, .12, 12.8, iron, X0 + .5, 3.4, PAS.z);
// banklar
for (let x = PAS.x0 + 6; x < X0 - 4; x += 9) { bx(2.2, .12, .6, deckD, x, .5, PAS.z); SOLIDS.push([x - .6, PAS.z, .45], [x + .6, PAS.z, .45]); }
for (let x = PAS.x0 + 3; x < X0; x += 8) for (const s of [-1, 1]) { cy(.22, .26, .6, 8, iron, x, .3, PAS.z + s * (PAS.w / 2 - .6)); SOLIDS.push([x, PAS.z + s * (PAS.w / 2 - .6), .35]); }
mergeStatic(PG);
// yanaşmış vapur (hafif sallanır, görevde kalkar)
export const DOCK = { F: ferry(), x: PAS.x0 - 3.2, z: PAS.z - 4, leave: 0 };
DOCK.F.position.set(DOCK.x, -.2, DOCK.z); scene.add(DOCK.F); inkHull(DOCK.F, .05);
TICKS.push((dt, t) => { const F = DOCK.F; if (DOCK.leave > 0) { DOCK.leave += dt; F.position.x -= dt * Math.min(6, DOCK.leave * 1.5); F.position.z += dt * Math.min(3, DOCK.leave); if (DOCK.leave > 40) { DOCK.leave = 0; F.position.set(DOCK.x, -.2, DOCK.z); } } F.position.y = -.2 + Math.sin(t * .9) * .07; F.rotation.z = Math.sin(t * .7) * .012; });
