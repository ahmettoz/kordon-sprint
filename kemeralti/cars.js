// Arabalar: toon arabalar, park etmiş olanlara bin (E), arcade sürüş, Kordon'da akan trafik.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, hero, CTRL, TICKS, SOLIDS, walkable, inkHull, rnd, pick, isTouch } from './k.js';
import { KORDON } from './kordon.js';
import { mergeGeometries } from '../js/BufferGeometryUtils.js';

let A = null;
export const CARS = [];
const COLS = [0xd96c9a, 0xa8d5e2, 0x9baa6b, 0xf4ece0, 0xff8a5b, 0x7b8fa0, 0xe9c46a, 0xc95b4a];
const glassM = tm(0x3e4a55), tireM = tm(0x2a2626), hubM = tm(0xdedad2), lightM = tm(0xfff3c4), tailM = tm(0xd9534f), bumpM = tm(0x5a5552), skinM = tm(0xe8c4a0);
const G_WHEEL = new THREE.CylinderGeometry(.36, .36, .28, 12).rotateZ(Math.PI / 2), G_HUB = new THREE.CylinderGeometry(.18, .18, .3, 8).rotateZ(Math.PI / 2);
function part(geo, m, x, y, z, G) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); G.add(o); return o; }
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const polB = tm(0x2f5d8a), polW = tm(0xf6f6f2), sirR = new THREE.MeshBasicMaterial({ color: 0xff3b3b }), sirB = new THREE.MeshBasicMaterial({ color: 0x3b7bff }), sirOff = tm(0x6b6f75);
// Araba = tek "boyalı" mesh (köşe renkleri) + 4 tekerlek + şoför: ~45 yerine ~8 çizim çağrısı (telefon için)
const VC = tm(0xffffff, { vertexColors: true }), _c = new THREE.Color();
function bake(list) {
  const gs = [], body = [];
  let v = 0;
  for (const [geo, col, x, y, z, isBody] of list) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.deleteAttribute('uv'); g.translate(x, y, z);
    const n = g.attributes.position.count, ca = new Float32Array(n * 3); _c.setHex(col); for (let i = 0; i < n; i++) _c.toArray(ca, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); if (isBody) body.push([v, n]); v += n; gs.push(g);
  }
  const g = mergeGeometries(gs); g.userData.body = body; return g;
}
const WHEEL_GEO = (() => { const t = G_WHEEL.clone(), h = G_HUB.clone(); return bake([[t, 0x2a2626, 0, 0, 0], [h, 0xdedad2, 0, 0, 0]]); })();
export function paintCar(c, col) {
  const m = c.G.userData.bodyMesh; if (!m || c.police) return; const a = m.geometry.attributes.color; _c.setHex(col);
  for (const [s, n] of m.geometry.userData.body) for (let i = s; i < s + n; i++) _c.toArray(a.array, i * 3);
  a.needsUpdate = true; c.col = col;
}
function carMesh(col, taxi, police) {
  const G = new THREE.Group(), bc = police ? 0xf6f6f2 : taxi ? 0xf2c230 : col, L = [];
  const P = (geo, c, x, y, z, isBody) => L.push([geo, c, x, y, z, isBody]);
  P(B(1.86, .62, 4.1), bc, 0, .7, 0, 1);
  P(B(1.66, .44, 2.1), 0x3e4a55, 0, 1.22, -.2); // cam bant
  P(B(1.7, .14, 2.26), bc, 0, 1.5, -.2, 1); // tavan
  for (const s of [-1, 1]) { P(B(.12, .46, .12), bc, s * .78, 1.22, .82, 1); P(B(.12, .46, .12), bc, s * .78, 1.22, -1.22, 1); }
  P(B(1.9, .22, .22), 0x5a5552, 0, .46, 2.08); P(B(1.9, .22, .22), 0x5a5552, 0, .46, -2.08);
  for (const s of [-1, 1]) { P(B(.42, .16, .06), 0xfff3c4, s * .6, .78, 2.06); P(B(.4, .14, .06), 0xd9534f, s * .62, .8, -2.06); }
  if (taxi) P(B(.7, .22, .3), 0x2a2420, 0, 1.68, -.2);
  if (police) { for (const s of [-1, 1]) P(B(.04, .26, 3.6), 0x2f5d8a, s * .94, .72, 0); P(B(1.88, .1, 1.2), 0x2f5d8a, 0, .98, 1.4); }
  const bm = new THREE.Mesh(bake(L), VC); G.add(bm);
  const wheels = [];
  for (const [x, z] of [[-.88, 1.3], [.88, 1.3], [-.88, -1.3], [.88, -1.3]]) { const w = new THREE.Mesh(WHEEL_GEO, VC); w.position.set(x, .36, z); w.userData.ink = 1; G.add(w); wheels.push(w); }
  if (police) G.userData.sir = [part(B(.5, .2, .32), sirR, -.3, 1.66, -.2, G), part(B(.5, .2, .32), sirB, .3, 1.66, -.2, G)];
  const drv = part(new THREE.SphereGeometry(.2, 10, 8), skinM, -.38, 1.28, -.1, G); // şoför kafası
  inkHull(G, .035);
  G.userData.wheels = wheels; G.userData.drv = drv; G.userData.bodyMesh = bm; return G;
}
export function addCar(x, z, h, o = {}) {
  const G = carMesh(o.col ?? pick(COLS), o.taxi, o.police); G.position.set(x, 0, z); G.rotation.y = h; scene.add(G);
  const c = { G, x, z, h, v: 0, steer: 0, traffic: !!o.traffic, police: !!o.police, taxi: !!o.taxi, s: 0, wait: 0, honk: 0, mine: false };
  G.userData.drv.visible = c.traffic; CARS.push(c); return c;
}

// ---------- park etmiş arabalar ----------
const KZ0 = KORDON.z0 + 10, KZ1 = KORDON.z1 - 6;
export const MYCAR = addCar(6, -27.5, -Math.PI / 2, { col: +(localStorage.getItem('km-car') || 0xff8a5b) }); MYCAR.mine = true; // Konak meydanı: ilk arabamız (rengi kayıtlı)
export const CAR_HOOKS = []; // arabadayken eylem butonu (boyahane vb.)
addCar(-24, -28, Math.PI, { col: 0xa8d5e2 });
addCar(KORDON.parkE, -52, Math.PI, { taxi: true }); // Kordon girişinde taksi: taksi işi
for (let z = KZ1 - 14; z > KZ0; z -= 18 + rnd() * 30) addCar(rnd() < .5 ? KORDON.parkW : KORDON.parkE, z, rnd() < .5 ? 0 : Math.PI, { taxi: rnd() < .2 });

// ---------- trafik: Kordon'da iki şeritli döngü (uçlarda U dönüşü) ----------
function mkLoop(laneS, laneN, z0, z1) { const LL = z1 - z0, RR = (laneN - laneS) / 2, CX = (laneN + laneS) / 2; return { laneS, laneN, z0, z1, LL, RR, CX, LEN: 2 * LL + 2 * Math.PI * RR }; }
const LOOPS = [mkLoop(KORDON.laneS, KORDON.laneN, KORDON.z0 + 14, KORDON.z1 - 10), mkLoop(102.4, 107.6, -400, -152)];
function loopPos(s, L = LOOPS[0]) { // 0: güneydeki U dönüşü bitişi, kuzeye çıkış (doğu şeridi)
  const { laneS, laneN, z0: LZ0, z1: LZ1, LL, RR, CX, LEN } = L; s = ((s % LEN) + LEN) % LEN;
  if (s < LL) return [laneN, LZ1 - s, Math.PI];
  s -= LL; if (s < Math.PI * RR) { const a = s / RR; return [CX + Math.cos(a) * RR, LZ0 - Math.sin(a) * RR, Math.PI + a]; }
  s -= Math.PI * RR; if (s < LL) return [laneS, LZ0 + s, 0];
  s -= LL; const a = s / RR; return [CX - Math.cos(a) * RR, LZ1 + Math.sin(a) * RR, a];
}
const NT = isTouch ? 7 : 12;
for (let i = 0; i < NT; i++) { const c = addCar(0, 0, 0, { traffic: true, taxi: rnd() < .3 }); c.s = i / NT * LOOPS[0].LEN + rnd() * 10; c.vmax = 8 + rnd() * 3.5; c.v = c.vmax; }
const NB = isTouch ? 3 : 5; for (let i = 0; i < NB; i++) { const c = addCar(0, 0, 0, { traffic: true, taxi: rnd() < .4 }); c.loop = LOOPS[1]; c.s = i / NB * LOOPS[1].LEN; c.vmax = 6.5 + rnd() * 2; c.v = c.vmax; }

// ---------- sürüş ----------
let cur = null, shake = 0, eng = null;
function engineOn() { const ctx = A && A.ctx(); if (!ctx || !ctx[0] || eng) return; const [AC, M] = ctx; const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(M); o.start(); o2.start(); eng = { o, o2, g, f, AC }; }
function engineOff() { if (!eng) return; const e = eng; eng = null; e.g.gain.setTargetAtTime(0, e.AC.currentTime, .08); setTimeout(() => { e.o.stop(); e.o2.stop(); }, 400); }
function horn() { if (!A) return; A.tone(392, 0, .28, 'square', .05); A.tone(494, 0, .28, 'square', .04); }
function enter(c) {
  if (c.traffic) { c.traffic = false; c.G.userData.drv.visible = false; A.float('Hey! Arabam!', c.x, 2.6, c.z, 'small'); horn(); }
  cur = c; c.mine = true; CTRL.car = { drive }; CTRL.bike = false; hero.G.visible = false; H.h = c.h; H.vx = H.vz = 0; c.G.userData.drv.visible = true;
  A.pick(); A.whoosh(); engineOn(); A.burstAt(c.x, 1.4, c.z, 16);
}
function exit() {
  const c = cur; if (!c) return; cur = null; CTRL.car = null; engineOff(); c.G.userData.drv.visible = false; c.v = 0;
  const sx = Math.cos(c.h), sz = -Math.sin(c.h); // arabanın solu
  let px = c.x + sx * 1.9, pz = c.z + sz * 1.9; if (!walkable(px, pz)) { px = c.x - sx * 1.9; pz = c.z - sz * 1.9; } if (!walkable(px, pz)) { px = c.x; pz = c.z; }
  H.x = px; H.z = pz; H.vx = H.vz = 0; H.v = 0; hero.G.visible = true; A.pick();
}
function drive(dt, ix, iy, keys) {
  const c = cur, hb = keys.Space;
  const fwd = Math.max(0, iy), brk = Math.max(0, -iy);
  if (fwd) c.v += (c.v < 0 ? 16 : 9.5 * (1 - Math.max(0, c.v) / 24)) * fwd * dt;
  if (brk) c.v -= (c.v > .5 ? 18 : 6) * brk * dt;
  c.v = Math.max(-6, Math.min(24, c.v));
  if (!fwd && !brk) c.v *= Math.exp(-dt * .55);
  if (hb) c.v *= Math.exp(-dt * 2.2);
  const sp = Math.abs(c.v), dir = Math.sign(c.v) || 1;
  c.steer += ((-ix) - c.steer) * (1 - Math.exp(-dt * 9));
  c.h += c.steer * Math.min(1, sp / 5) * (hb ? 2.6 : 1.7) * dir * dt * (1 - Math.min(.45, sp / 60));
  let nx = c.x + Math.sin(c.h) * c.v * dt, nz = c.z + Math.cos(c.h) * c.v * dt, hit = 0;
  if (!walkable(nx, nz, .9)) { if (walkable(nx, c.z, .9)) nz = c.z; else if (walkable(c.x, nz, .9)) nx = c.x; else { nx = c.x; nz = c.z; } hit = sp; c.v *= -.25; }
  for (const [sx, sz, r] of SOLIDS) { const dx = nx - sx, dz = nz - sz, L = Math.hypot(dx, dz), R = r + 1.1; if (L < R && L > 1e-4) { nx = sx + dx / L * R; nz = sz + dz / L * R; hit = Math.max(hit, sp); c.v *= .55; } }
  for (const o of CARS) { if (o === c) continue; const dx = nx - o.x, dz = nz - o.z, L = Math.hypot(dx, dz); if (L < 2.6 && L > 1e-4) { nx = o.x + dx / L * 2.6; nz = o.z + dz / L * 2.6; hit = Math.max(hit, sp); c.v *= .45; o.wait = 2.5; o.honk = .3; if (sp > 3) dispatchEvent(new CustomEvent('km-ram', { detail: o })); if (!o.traffic) { o.v = sp * .5; o.hd = Math.atan2(dx, dz) + Math.PI; } } }
  if (hit > 4) { shake = Math.min(1, hit / 14); A.kick(); A.tone(90, 0, .18, 'sawtooth', .12, 40); A.burstAt(nx, 1, nz, 8); }
  c.x = nx; c.z = nz; c.G.position.set(c.x, 0, c.z); c.G.rotation.y = c.h; c.G.rotation.z = -c.steer * Math.min(1, sp / 12) * .05; c.G.rotation.x = -(fwd - brk) * .015;
  const wr = c.v * dt / .36; for (const w of c.G.userData.wheels) w.rotation.x += wr;
  H.x = c.x; H.z = c.z; H.h = c.h; H.v = sp; H.vx = Math.sin(c.h) * c.v; H.vz = Math.cos(c.h) * c.v; H.turn = 0;
  if (eng) { const t = eng.AC.currentTime; eng.o.frequency.setTargetAtTime(48 + sp * 5.5, t, .05); eng.o2.frequency.setTargetAtTime(24 + sp * 2.75, t, .05); eng.g.gain.setTargetAtTime(.035 + sp * .0028, t, .05); eng.f.frequency.setTargetAtTime(380 + sp * 40, t, .05); }
  if (shake > 0) { shake = Math.max(0, shake - dt * 3); }
}
export function carShake() { return shake; }

// ---------- trafik + itilen arabalar ----------
TICKS.push((dt) => {
  const tr = CARS.filter(c => c.traffic);
  for (const c of tr) {
    const [x, z, h] = loopPos(c.s, c.loop), fx = Math.sin(h), fz = Math.cos(h);
    let block = false;
    const ahead = (px, pz, d) => { const dx = px - x, dz = pz - z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); return a > 0 && a < d && l < 1.9; };
    if (ahead(H.x, H.z, 9)) block = true;
    for (const o of CARS) if (o !== c && ahead(o.x, o.z, 8)) block = true;
    if (c.wait > 0) { c.wait -= dt; block = true; }
    c.v += ((block ? 0 : c.vmax) - c.v) * (1 - Math.exp(-dt * (block ? 5 : 1.2)));
    if (block && ahead(H.x, H.z, 9) && !CTRL.car) { c.honkT = (c.honkT || 0) + dt; if (c.honkT > 1.6) { c.honkT = -2; horn(); } } else c.honkT = 0;
    c.s += c.v * dt; c.x = x; c.z = z; c.h = h;
    c.G.position.set(x, 0, z); c.G.rotation.y = h; const wr = c.v * dt / .36; for (const w of c.G.userData.wheels) w.rotation.x += wr;
  }
  for (const c of CARS) if (!c.traffic && !c.police && c !== cur && Math.abs(c.v) > .05) { // çarpılan park arabası kayar
    c.x += Math.sin(c.hd) * c.v * dt; c.z += Math.cos(c.hd) * c.v * dt; c.v *= Math.exp(-dt * 2.5); if (!walkable(c.x, c.z, .9)) c.v = 0; c.G.position.set(c.x, 0, c.z); }
  // yaya: arabalar içinden geçilmez
  if (!CTRL.car) for (const c of CARS) { const dx = H.x - c.x, dz = H.z - c.z, L = Math.hypot(dx, dz); if (L < 1.7 && L > 1e-4) { H.x = c.x + dx / L * 1.7; H.z = c.z + dz / L * 1.7; } }
});

// eylem butonu için: arabaya bin / in
const CAR_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="7.5" cy="16.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="16.5" r="1.8" fill="#fff"/></svg>';
export function carAct() {
  if (cur) { const h = Math.abs(cur.v) < 1.2 && CAR_HOOKS.map(f => f(cur)).find(Boolean); if (h) return h; }
  if (cur) return Math.abs(cur.v) < 2.5 ? ['carout', CAR_SVG, 'ARABADAN İN', exit] : null;
  let best = null, bd = 3.4; for (const c of CARS) { if (c.police) continue; const d = Math.hypot(H.x - c.x, H.z - c.z); if (d < bd) { bd = d; best = c; } }
  return best ? ['car', CAR_SVG, best.traffic ? 'ARABAYI AL' : 'ARABAYA BİN', () => enter(best)] : null;
}
export function inCar() { return !!cur; }
export function curCar() { return cur; }
export { exit as leaveCar, sirOff };
export function removeCar(c) { scene.remove(c.G); const i = CARS.indexOf(c); if (i >= 0) CARS.splice(i, 1); }
export function initCars(api) { A = api; }
if (location.search.includes('dbg')) window.__cars = { CARS, enter: i => enter(CARS[i]), exit, place: (x, z, h) => { if (cur) { cur.x = x; cur.z = z; cur.h = h; } } };
