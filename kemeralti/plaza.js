// Konak meydanı hayatı: güvercin sürüleri (yaklaşınca havalanır), simitçi, mısırcı, balonçu, çınar ağaçları
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, TICKS, SOLIDS, TOWER, rnd, pick, isTouch, inkHull, mergeStatic } from './k.js';
import { person } from './people.js';

const G = new THREE.Group(); scene.add(G);
function bx(w, h, d, m, x, y, z, p = G, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }
function cy(rt, rb, h, s, m, x, y, z, p = G) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); p.add(o); return o; }

// ---------- basit satıcı figürü ----------
const VLOOK = { // satıcılar: people.js karakterleri (gömlek rengine göre kim olduğu)
  0x7b8fa0: { name: 'Simitçi', skin: 0xd2a27a, hair: 0x2a2420, hairStyle: 'short', hat: 'flat', hatC: 0x3b3632, top: 'shirt', facial: 'stache', build: 'belly' },
  0xf2ede3: { name: 'Gezici simitçi', skin: 0xe3b48c, hair: 0x3a2c25, hairStyle: 'buzz', top: 'shirt', facial: 'stubble', eyes: 'big' },
  0x9baa6b: { name: 'Mısırcı', skin: 0xb98462, hair: 0xbdbdbd, hairStyle: 'bald', hat: 'cap', hatC: 0xe9c46a, top: 'tee', facial: 'stache', facialC: 0xbdbdbd, build: 'old', eyes: 'small' },
  0xb79ac4: { name: 'Balonçu', skin: 0xf0c9a5, hair: 0xa0522d, hairStyle: 'curly', top: 'tee', build: 'slim', eyes: 'big', shoes: 'sneaker', shoeC: 0xd96c9a },
};
function vendor(R, shirt, x, z, ry, apron = true) {
  const rig = person(Object.assign({ topC: shirt, pants: 0x3e5566 }, VLOOK[shirt] || {}, apron ? { over: 'apron', overC: 0xf7f4ee } : {}));
  const P = rig.G; P.position.set(x, 0, z); P.rotation.y = ry; R.add(P); return P;
}

// ---------- simitçi arabası: kırmızı, camlı, simit dolu ----------
const simitM = tm(0xc98a4a), simitS = tm(0xe2b56e);
{
  const R = new THREE.Group(); R.position.set(12, 0, -16); R.rotation.y = .5; G.add(R);
  bx(1.8, .9, 1, tm(0xc84a3f), 0, .95, 0, R); bx(1.9, .08, 1.1, tm(0xf2ede3), 0, 1.44, 0, R);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.7, .7, .9), new THREE.MeshToonMaterial({ color: 0xdff1f4, transparent: true, opacity: .35 })); glass.position.set(0, 1.83, 0); R.add(glass);
  bx(1.85, .08, 1, tm(0xc84a3f), 0, 2.22, 0, R);
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(.14, .06, 6, 12), i % 3 ? simitM : simitS); s.position.set(-.6 + (i % 3) * .6 + (rnd() - .5) * .1, 1.56 + Math.floor(i / 3) * .12, -.2 + (i % 2) * .3); s.rotation.x = Math.PI / 2 - .2; R.add(s); }
  for (const s of [-1, 1]) { const w = cy(.32, .32, .1, 14, tm(0x2f3b45), s * .7, .32, .55, R); w.rotation.x = Math.PI / 2; }
  bx(.08, .08, 1.2, tm(0x8a6a4f), -1.1, .9, 0, R);
  const v = vendor(R, 0x7b8fa0, 1.35, .2, -Math.PI / 2 + .3);
  // tabla üstünde simit kulesi taşıyan ikinci simitçi: tepsi başta
  SOLIDS.push([12, -16, 1.6]);
  G.userData.simitVendor = v;
}
{ // başında simit tablası olan gezici simitçi
  const R = new THREE.Group(); R.position.set(-30, 0, -12); G.add(R);
  const v = vendor(R, 0xf2ede3, 0, 0, 1.2, false);
  const tray = cy(.7, .7, .08, 18, tm(0x8a6a4f), 0, 2.03, 0, v); { const r = v.userData.rig; r.armL.rotation.set(-2.9, 0, -.5); r.armR.rotation.set(-2.9, 0, .5); r.elbowL.rotation.x = r.elbowR.rotation.x = -.5; }
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(.12, .05, 6, 12), i % 2 ? simitM : simitS); const a = i / 12 * 6.28; s.position.set(Math.cos(a) * (.4 + (i % 3) * .08), 2.11 + (i % 4) * .05, Math.sin(a) * (.4 + (i % 3) * .08)); s.rotation.x = Math.PI / 2; v.add(s); }
  SOLIDS.push([-30, -12, .8]);
}

// ---------- mısırcı: sarı tezgâh, közde mısır ----------
{
  const R = new THREE.Group(); R.position.set(-20, 0, 22); R.rotation.y = 2.6; G.add(R);
  bx(1.5, .9, .9, tm(0xe9c46a), 0, .9, 0, R); bx(1.4, .1, .8, tm(0x3a3f46), 0, 1.4, 0, R);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .32, 3, 8), tm(0xf2c94c)); c.rotation.z = Math.PI / 2; c.position.set(-.45 + i * .18, 1.5, (i % 2) * .2 - .1); R.add(c); }
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.4, .6, 10), tm(0xf2ede3)); umb.position.set(0, 3, 0); R.add(umb); cy(.04, .04, 2.2, 5, tm(0x8a6a4f), 0, 2, 0, R);
  vendor(R, 0x9baa6b, 0, -.95, 0);
  SOLIDS.push([-20, 22, 1.4]);
}

// ---------- balonçu: rengârenk balon salkımı, rüzgârda sallanır ----------
const BAL = new THREE.Group();
{
  const R = new THREE.Group(); R.position.set(18, 0, 12); G.add(R);
  vendor(R, 0xb79ac4, 0, 0, -2.2, false);
  BAL.position.set(.4, 2, 0); R.add(BAL);
  const cols = [0xd96c9a, 0xe9c46a, 0x6f9fb3, 0xff5b1f, 0x9baa6b, 0xf6efe2, 0xc96f6f, 0xa8d5e2];
  const pts = [];
  for (let i = 0; i < 11; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 10), tm(cols[i % cols.length])); b.scale.y = 1.2; const a = i * 2.4, r = .25 + (i % 3) * .3; b.position.set(Math.cos(a) * r, 2.2 + (i % 4) * .35 + rnd() * .2, Math.sin(a) * r); BAL.add(b); pts.push(new THREE.Vector3(0, 0, 0), b.position.clone().setY(b.position.y - .38)); }
  BAL.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2a2420, transparent: true, opacity: .5 })));
  SOLIDS.push([18, 12, .8]);
}

const FLOWER = new THREE.IcosahedronGeometry(.16, 0), FLOWER_M = [tm(0xd96c9a), tm(0xe9c46a), tm(0xf6efe2), tm(0xc96f6f)];
// ---------- çınar ağaçları: geniş, yuvarlak taç ----------
{
  const leaf = [tm(0x9baa6b), tm(0x8b9c5c), tm(0xa9b874)], trunk = tm(0x9c8a72), TG = new THREE.Group(); scene.add(TG);
  for (const [x, z] of [[-6, -25], [4, -25], [-24, -24], [-40, -18], [-40, 16], [-6, 25], [6, 25]]) {
    const T = new THREE.Group(); T.position.set(x, 0, z); TG.add(T); const s = .9 + rnd() * .3;
    cy(.32 * s, .45 * s, 4.5 * s, 8, trunk, 0, 2.25 * s, 0, T);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.6 + rnd() * .8) * s, 0), pick(leaf)); const a = i / 6 * 6.28; b.position.set(Math.cos(a) * 1.6 * s, (5 + rnd() * 1.4) * s, Math.sin(a) * 1.6 * s); b.rotation.set(rnd() * 3, rnd() * 3, 0); T.add(b); }
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1 * s, 0), pick(leaf)); top.position.y = 6.6 * s; T.add(top);
    // ağaç dibi: yeşil çimen + çiçekli saksı halkası
    const gr = new THREE.Mesh(new THREE.CircleGeometry(1.9, 20).rotateX(-Math.PI / 2), tm(0xa9b874)); gr.position.y = .035; T.add(gr);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, .16, 6, 24).rotateX(Math.PI / 2), tm(0xd9cbb5)); rim.position.y = .12; T.add(rim);
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28 + rnd() * .2, r = 1.2 + rnd() * .5; const f = new THREE.Mesh(FLOWER, pick(FLOWER_M)); f.position.set(Math.cos(a) * r, .18 + rnd() * .1, Math.sin(a) * r); T.add(f); }
    SOLIDS.push([x, z, 2.1]);
  }
  mergeStatic(TG); // tek çizim çağrısı/malzeme (telefon)
}

// ---------- güvercinler: yerde gagalar, yaklaşınca pır diye kalkar ----------
const N = isTouch ? 40 : 70;
const bodyG = new THREE.SphereGeometry(.2, 8, 6).scale(1, .85, 1.45), headG = new THREE.SphereGeometry(.11, 8, 6), wingG = new THREE.BoxGeometry(.6, .03, .22).translate(.25, 0, 0);
const mk = (g, c) => { const m = new THREE.InstancedMesh(g, tm(0xffffff), N); m.frustumCulled = false; for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(c(i))); G.add(m); return m; };
const PG = [];
const FLOCKS = [[8, 12], [-12, -8], [-34, 2], [20, -4], [-4, 16]];
for (let i = 0; i < N; i++) { const f = FLOCKS[i % FLOCKS.length]; PG.push({ f, x: f[0] + (rnd() - .5) * 6, z: f[1] + (rnd() - .5) * 6, y: 0, h: rnd() * 6.28, st: 0, vx: 0, vy: 0, vz: 0, tw: rnd() * 3, ph: rnd() * 6, c: pick([0x8d93a0, 0x9aa0ab, 0x7d8592, 0xb9bcc2, 0x6f7480]) }); }
const pBody = mk(bodyG, i => PG[i].c), pHead = mk(headG, i => PG[i].c * 0 + 0x5d6a70), wL = mk(wingG, i => PG[i].c), wR = mk(wingG, i => PG[i].c);
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
let lastHX = 0, lastHZ = 0, flapCool = 0;
export const FEED = { on: false, x: 0, z: 0, eat: 0 };
export function nearFlock(x, z) { let best = 1e9; for (const f of FLOCKS) best = Math.min(best, Math.hypot(f[0] - x, f[1] - z)); return best; }
function safe(x, z) { return Math.hypot(x - TOWER.x, z - TOWER.z) > 9 && x > -42 && x < 38 && Math.abs(z) < 29; }
TICKS.push((dt, t) => {
  const hv = Math.hypot(H.x - lastHX, H.z - lastHZ) / Math.max(dt, 1e-3); lastHX = H.x; lastHZ = H.z; flapCool -= dt;
  let scared = 0;
  for (let i = 0; i < N; i++) {
    const p = PG[i], d = Math.hypot(p.x - H.x, p.z - H.z);
    const fed = FEED.on && Math.hypot(p.f[0] - FEED.x, p.f[1] - FEED.z) < 16;
    if (fed && p.st === 0) { // yem: yanına koşup gagalar
      if (d > 2.6) { const a = Math.atan2(FEED.x - p.x, FEED.z - p.z); p.h = a; p.x += Math.sin(a) * 2.2 * dt; p.z += Math.cos(a) * 2.2 * dt; p.y = Math.abs(Math.sin(t * 12 + p.ph)) * .08; p.tw = 2; }
      else { p.y = 0; p.tw = Math.min(p.tw, .5); if (rnd() < dt * .8) p.h += (rnd() - .5) * 2; FEED.eat += dt; }
    } else if (fed && p.st !== 0) { p.st = 2; p.tx = FEED.x + (rnd() - .5) * 4; p.tz = FEED.z + (rnd() - .5) * 4; }
    if (fed && p.st === 0) {}
    else if (p.st === 0) { // yerde
      if (d < (hv > 3.5 ? 3.6 : 2.2)) { p.st = 1; const a = Math.atan2(p.x - H.x, p.z - H.z) + (rnd() - .5) * 1.2; p.vx = Math.sin(a) * (4 + rnd() * 3); p.vz = Math.cos(a) * (4 + rnd() * 3); p.vy = 5 + rnd() * 3; p.air = 3 + rnd() * 3; scared++; }
      else { p.tw -= dt; if (p.tw < 0) { p.tw = .6 + rnd() * 2.5; if (rnd() < .5) { p.h += (rnd() - .5) * 2.5; } } const step = (p.tw > 1.8 ? .5 : 0) * dt; const nx = p.x + Math.sin(p.h) * step, nz = p.z + Math.cos(p.h) * step; if (safe(nx, nz) && Math.hypot(nx - p.f[0], nz - p.f[1]) < 5) { p.x = nx; p.z = nz; } else if (Math.hypot(p.x - p.f[0], p.z - p.f[1]) > 6) { p.h = Math.atan2(p.f[0] - p.x, p.f[1] - p.z); p.x += Math.sin(p.h) * 1.2 * dt; p.z += Math.cos(p.h) * 1.2 * dt; } else p.h += 2; }
    } else if (p.st === 1) { // havada: kaç, sonra sürüye geri süzül
      p.air -= dt; if (p.air > 0) { p.vy = Math.max(p.vy - 4 * dt, .6); } else { const tx = p.f[0] + (rnd() - .5) * 6, tz = p.f[1] + (rnd() - .5) * 6; p.st = 2; p.tx = tx; p.tz = tz; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.h = Math.atan2(p.vx, p.vz);
      if (p.y > 14) p.vy = 0;
    } else { // inişe süzül
      const dx = p.tx - p.x, dz = p.tz - p.z, dd = Math.hypot(dx, dz); p.h = Math.atan2(dx, dz);
      const sp = Math.min(6, dd * 1.2 + 1); p.x += dx / (dd || 1) * sp * dt; p.z += dz / (dd || 1) * sp * dt; p.y = Math.max(0, p.y - Math.max(1.5, p.y / Math.max(dd, .5) * sp) * dt);
      if (dd < .3 && p.y < .05) { p.st = 0; p.y = 0; if (!safe(p.x, p.z) && !FEED.on) { p.x = p.f[0]; p.z = p.f[1]; } }
    }
    // çiz
    const fly = p.st > 0, peck = !fly && p.tw < .9 ? Math.max(0, Math.sin(t * 14 + p.ph)) : 0;
    E.set(fly ? -.15 : 0, p.h, 0); Q.setFromEuler(E); M.compose(V.set(p.x, p.y + .17, p.z), Q, ONE); pBody.setMatrixAt(i, M);
    M2.makeTranslation(0, .15 - peck * .16, .25 + peck * .06); pHead.setMatrixAt(i, M2.premultiply(M));
    const fl = fly ? Math.sin(t * 26 + p.ph) * .9 : .0, show = fly ? ONE : ZERO;
    for (const [w, s] of [[wL, -1], [wR, 1]]) { E.set(0, s < 0 ? Math.PI : 0, s * fl); Q.setFromEuler(E); M2.compose(V.set(s * .1, .05, 0), Q, show); w.setMatrixAt(i, M2.premultiply(M)); }
  }
  pBody.instanceMatrix.needsUpdate = pHead.instanceMatrix.needsUpdate = wL.instanceMatrix.needsUpdate = wR.instanceMatrix.needsUpdate = true;
  if (scared >= 2 && flapCool < 0) { flapCool = 1.2; dispatchEvent(new CustomEvent('km-flap', { detail: scared })); }
  BAL.rotation.z = Math.sin(t * .9) * .06; BAL.rotation.x = Math.sin(t * .7 + 1) * .05;
});
