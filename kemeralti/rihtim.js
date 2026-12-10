// Rıhtım (oyun başlangıcı çevresi): çay bahçesi, bağlı renkli kayıklar, flamalar, oturan insanlar.
// Kendi zarını kullanır (dünya yerleşimindeki rnd sırasını bozmaz).
import * as THREE from '../js/three.module.min.js';
import { scene, tm, TICKS, SOLIDS, mergeStatic, inkHull } from './k.js';
import { KORDON } from './kordon.js';
import { addSeat } from './crowd.js';

let sd = 4242; const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; const pk = a => a[Math.floor(r() * a.length)];
const X0 = KORDON.x0, RG = new THREE.Group(); scene.add(RG);
const add = (geo, c, x, y, z, p = RG, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, typeof c === 'number' ? tm(c) : c); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };

// ---------- çay bahçesi: yuvarlak masa, tabure, şemsiye, çay bardakları, oturanlar ----------
const SKIN = [0xf0c9a5, 0xe3b48c, 0xc99a74, 0xa8785a], SHIRT = [0xd96c9a, 0xa8d5e2, 0xe9c46a, 0xff8a5b, 0x9baa6b, 0xf6efe2, 0x6f9fb3, 0xc95b4a], PANT = [0x3e5566, 0x5a5552, 0x8a7a66, 0x2f3b45];
const UMB = [[0xff8a5b, 0xf6efe2], [0x6f9fb3, 0xf6efe2], [0xd96c9a, 0xf6efe2], [0x9baa6b, 0xf6efe2]];
const G_T = new THREE.CapsuleGeometry(.26, .32, 3, 8), G_H = new THREE.SphereGeometry(.23, 10, 8), G_L = new THREE.CapsuleGeometry(.09, .42, 3, 6), G_A = new THREE.CapsuleGeometry(.07, .34, 3, 6);
let TAVLA = 0;
const G_GL = new THREE.CylinderGeometry(.045, .035, .12, 6), G_ST = new THREE.CylinderGeometry(.2, .18, .42, 8), G_TOP = new THREE.CylinderGeometry(.55, .55, .05, 14), G_LEG = new THREE.CylinderGeometry(.05, .07, .72, 6);
function sitter(p, x, z, ry, grp, act) { // oturanlar crowd.js'te canlı (çay yudumlar, sohbet eder, tavla oynar); renk zarı aynı sırada
  const sh = pk(SHIRT), pa = pk(PANT), sk = pk(SKIN), hair = r() < .45 ? pk([0x2a2420, 0x6e5a4a, 0xd96c9a, 0xe8e2d6]) : null;
  addSeat({ x: p.position.x + x, z: p.position.z + z, h: ry, y: .47, grp, act, cols: { shirt: sh, pants: pa, skin: sk, hair } });
}
function umbrella(p, x, z, cols) { // dilimli şemsiye (iki renk sırayla)
  add(new THREE.CylinderGeometry(.04, .04, 2.6, 6), 0x6b5a4a, x, 1.3, z, p);
  for (let i = 0; i < 8; i++) add(new THREE.ConeGeometry(1.5, .55, 8, 1, true, i / 8 * Math.PI * 2, Math.PI * 2 / 8), tm(cols[i % 2], { side: THREE.DoubleSide }), x, 2.55, z, p);
}
function table(x, z, n) {
  const g = new THREE.Group(); g.position.set(x, 0, z); RG.add(g);
  add(G_LEG, 0x4a4e55, 0, .36, 0, g); add(G_TOP, 0xf6efe2, 0, .74, 0, g);
  for (let i = 0; i < n + 1; i++) add(G_GL, 0xb5452a, Math.cos(i * 2.1) * .28, .82, Math.sin(i * 2.1) * .28, g);
  const tav = n === 2 && !TAVLA++, grp = 'rh' + x + ',' + z; // ilk iki kişilik masa tavla oynar (karşı karşıya)
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4, sx = Math.cos(a) * .95, sz = Math.sin(a) * .95; add(G_ST, pk([0xc95b4a, 0x3d7fa6, 0xc95b4a]), sx, .21, sz, g); if (tav ? i % 2 === 0 : i < n) sitter(g, sx, sz, Math.atan2(-sx, -sz), grp, tav ? 'tavla' : 'tea'); }
  if (tav) { const a = .4 + Math.PI / 2, b = add(new THREE.BoxGeometry(.56, .05, .38), 0x8a5a36, 0, .79, 0, g, 0, -a); add(new THREE.BoxGeometry(.5, .01, .32), 0xe9d2a8, 0, .82, 0, g, 0, -a);
    for (let k = 0; k < 10; k++) { const u = (k % 5 - 2) * .09, v = (k < 5 ? -1 : 1) * .1, cx = Math.cos(-a) * u + Math.sin(-a) * v, cz = -Math.sin(-a) * u + Math.cos(-a) * v; add(new THREE.CylinderGeometry(.03, .03, .02, 8), k % 3 ? 0x2a2420 : 0xf6efe2, cx, .84, cz, g); } }
  const uc = pk(UMB); if (!tav) umbrella(g, 0, 0, uc); SOLIDS.push([x, z, 1.25]); // tavla masasında şemsiye yok (tahta görünsün)
}
// iki küme: başlangıcın güneyinde ve kuzeyinde (Rıza'nın yolunu kapatmaz)
for (const [x, z, n] of [[-42.9, -44, 3], [-39.2, -41.8, 2], [-41.6, -39.4, 2], [-42, -58.2, 3], [-39.2, -61.5, 2], [-41.8, -64.4, 1]]) table(x, z, n);
// küçük çay ocağı (semaver tezgâhı) + tabela
{ const k = new THREE.Group(); k.position.set(-37.4, 0, -37.2); RG.add(k);
  add(new THREE.BoxGeometry(1.2, 1, 1.8), 0x9c7a5a, 0, .5, 0, k); add(new THREE.BoxGeometry(1.3, .08, 1.9), 0xf6efe2, 0, 1.04, 0, k);
  add(new THREE.CylinderGeometry(.18, .22, .55, 10), 0xd9c3a0, 0, 1.35, -.4, k); add(new THREE.SphereGeometry(.12, 8, 6), 0xd9c3a0, 0, 1.68, -.4, k);
  for (let i = 0; i < 5; i++) add(G_GL, 0xb5452a, 0, 1.14, .1 + i * .15, k);
  add(new THREE.CylinderGeometry(.04, .04, 2.4, 6), 0x4a4e55, .5, 1.2, .8, k); add(new THREE.CylinderGeometry(.04, .04, 2.4, 6), 0x4a4e55, .5, 1.2, -.8, k);
  const s = add(new THREE.BoxGeometry(.08, .5, 1.9), 0xff8a5b, .5, 2.35, 0, k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ff8a5b'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = 'bold 34px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('ÇAY · 10₺', 128, 45);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .45), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); sign.position.set(-.05, 2.35, 0); sign.rotation.y = -Math.PI / 2; k.add(sign);
  SOLIDS.push([-37.4, -36.8, .9], [-37.4, -37.7, .9]); }

// ---------- flamalar: rıhtım boyunca direkler, aralarında sarkan renkli üçgenler ----------
const FL = [0xff8a5b, 0xe9c46a, 0x6f9fb3, 0xd96c9a, 0xf6efe2, 0x9baa6b, 0xc95b4a];
const flagPts = []; const poleX = X0 + .55;
for (let z = -30; z > -134; z -= 9) add(new THREE.CylinderGeometry(.05, .06, 4.9, 6), 0x4a4e55, poleX, 2.45, z);
for (let z = -30; z > -125; z -= 9) for (let i = 0; i <= 11; i++) { const k = i / 11, y = 4.8 - Math.sin(k * Math.PI) * .55; flagPts.push([poleX, y, z - k * 9, i]); }
const triG = new THREE.BufferGeometry(); triG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.17, 0, 0, .17, 0, -.36, 0], 3)); triG.computeVertexNormals();
const FLM = new THREE.InstancedMesh(triG, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flagPts.length); FLM.frustumCulled = false;
const wireP = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
flagPts.forEach(([x, y, z, i], n) => { FLM.setColorAt(n, col.setHex(FL[n % FL.length])); if (i < 11) { const nx = flagPts[n + 1]; if (nx) wireP.push(x, y, z, nx[0], nx[1], nx[2]); } });
const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wireP, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x4a4e55 })));
scene.add(FLM);
function flags(t) { flagPts.forEach(([x, y, z], n) => { e.set(0, 0, Math.sin(t * 2.2 + n * .7) * .35); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, one); FLM.setMatrixAt(n, m4); }); FLM.instanceMatrix.needsUpdate = true; }
flags(0);

// ---------- bağlı kayıklar: renkli gövde, şerit, iç döşeme; hafif sallanır ----------
const HULL = [[0xf6efe2, 0x3d7fa6], [0x3d7fa6, 0xf6efe2], [0xf6efe2, 0xc95b4a], [0xe9c46a, 0x3d7fa6], [0x9baa6b, 0xf6efe2], [0xf6efe2, 0xff8a5b]];
const prof = new THREE.Shape(); prof.moveTo(-1.9, .62); prof.quadraticCurveTo(0, .5, 2.15, .82); prof.lineTo(1.7, .05); prof.quadraticCurveTo(0, -.18, -1.6, .05); prof.lineTo(-1.9, .62);
const hullG = new THREE.ExtrudeGeometry(prof, { depth: 1.3, bevelEnabled: false }).translate(0, 0, -.65).rotateY(Math.PI / 2);
const BOATS = [];
for (const [z, cab] of [[-41.5, 0], [-46.5, 1], [-62.5, 0], [-67.5, 0], [-84, 1], [-90, 0]]) {
  const B = new THREE.Group(), x = X0 - 1.9 - r() * .4; B.position.set(x, -.95, z); B.rotation.y = (r() - .5) * .12; scene.add(B); const [hc, sc] = HULL[BOATS.length % HULL.length];
  const h = new THREE.Mesh(hullG, tm(hc)); B.add(h); inkHull(h, .03);
  add(new THREE.BoxGeometry(1.36, .12, 3.6), sc, 0, .55, .1, B); // şerit
  add(new THREE.BoxGeometry(1.1, .06, 3.2), 0x9c7a5a, 0, .42, 0, B); // döşeme
  add(new THREE.BoxGeometry(1.2, .1, .3), 0x9c7a5a, 0, .62, -.6, B);
  if (cab) { add(new THREE.BoxGeometry(.9, .7, 1), 0xf6efe2, 0, .8, .7, B); add(new THREE.BoxGeometry(1, .08, 1.1), sc, 0, 1.18, .7, B); add(new THREE.CylinderGeometry(.03, .03, 1.6, 5), 0x4a4e55, 0, 1.9, .7, B); }
  else { add(new THREE.TorusGeometry(.25, .06, 5, 12), 0xff8a5b, .5, .62, 1.1, B, Math.PI / 2); add(new THREE.BoxGeometry(.5, .3, .4), pk([0x3d7fa6, 0xe9c46a]), -.25, .6, -1.2, B); }
  // halat: babaya
  const rp = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x + .3, -.3, z - 1.4), new THREE.Vector3(X0 + .5, .55, z - 1.8)]); scene.add(new THREE.Line(rp, new THREE.LineBasicMaterial({ color: 0x6b5a4a })));
  BOATS.push({ B, ph: r() * 6 });
}

inkHull(mergeStatic(RG), .025);
let acc = 0;
TICKS.push((dt, t) => { for (const b of BOATS) { b.B.position.y = -.95 + Math.sin(t * 1.1 + b.ph) * .05; b.B.rotation.z = Math.sin(t * .9 + b.ph) * .035; }
  acc += dt; if (acc > 1 / 20) { acc = 0; flags(t); } });
if (location.search.includes('dbg')) window.__rihtim = { boats: BOATS.length, flags: flagPts.length };
