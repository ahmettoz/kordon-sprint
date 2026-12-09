// Kemeraltı kalabalığı: InstancedMesh ile ucuz, çok sayıda yürüyen insan (7 çizim çağrısı)
import * as THREE from '../js/three.module.min.js';
import { walkable, scene, H, STREETS, TOWER, tm, rnd, lerp, isTouch, TICKS, inflate, INK_M, CTRL } from './k.js';
import { CLOCK } from './tod.js';
export const CLUBS = []; // clubs.js doldurur: {x, dz, sz, x0, x1}
const hourNow = () => ((CLOCK.h % 24) + 24) % 24;
const isNight = () => { const h = hourNow(); return h >= 20.5 || h < 4; };
const isEve = () => { const h = hourNow(); return h >= 17 && h < 23.5; };

const N = isTouch ? 48 : 90;
const SHIRTS = [0x6f9fb3, 0xd96c9a, 0x9baa6b, 0xe9c46a, 0xa8d5e2, 0xd08a6a, 0xf6efe2, 0x7b8fa0, 0xc96f6f, 0x8fb39a, 0xb79ac4, 0xe8a87c];
const PANTS = [0x3e5566, 0x4a4a55, 0x5a4a3e, 0x2f3b45, 0x7a6a58, 0x3b3632];
const HAIR = [0x2a2420, 0x3a2c25, 0x5a4a3e, 0xbdbdbd, 0x8a6a4f, 0x1b1d21, 0xd9cfc0];
const SKIN = [0xf0c9a5, 0xe3b48c, 0xd2a27a, 0xb98462, 0xf3d5b8];

function part(geo, colorFrom) { const m = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: tm(0xffffff).gradientMap }), N); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(colorFrom(i))); scene.add(m); return m; }
export const P = []; // insan verisi
for (let i = 0; i < N; i++) P.push({ shirt: SHIRTS[Math.floor(rnd() * SHIRTS.length)], pants: PANTS[Math.floor(rnd() * PANTS.length)], hair: HAIR[Math.floor(rnd() * HAIR.length)], skin: SKIN[Math.floor(rnd() * SKIN.length)], s: rnd() < .12 ? .72 : .9 + rnd() * .18, ph: rnd() * 6.28 });
const torso = part(new THREE.CapsuleGeometry(.3, .45, 4, 10), i => P[i].shirt);
const head = part(new THREE.SphereGeometry(.27, 12, 10), i => P[i].skin);
const hair = part(new THREE.SphereGeometry(.28, 12, 8, 0, 6.3, 0, 1.35), i => P[i].hair);
const leg = part(new THREE.CapsuleGeometry(.1, .42, 3, 8).translate(0, -.31, 0), i => P[i % N].pants);
const legR = part(new THREE.CapsuleGeometry(.1, .42, 3, 8).translate(0, -.31, 0), i => P[i].pants);
const arm = part(new THREE.CapsuleGeometry(.08, .38, 3, 8).translate(0, -.27, 0), i => P[i].shirt);
const armR = part(new THREE.CapsuleGeometry(.08, .38, 3, 8).translate(0, -.27, 0), i => P[i].shirt);
// bazıları alışveriş poşeti taşır
// mürekkep konturları (arka yüz, dışa şişirilmiş) + gözler
function hull(src) { const m = new THREE.InstancedMesh(inflate(src.geometry, .03), INK_M, N); m.frustumCulled = false; scene.add(m); return m; }
const HULLS = [[torso, hull(torso)], [head, hull(head)], [leg, hull(leg)], [legR, hull(legR)], [arm, hull(arm)], [armR, hull(armR)]];
const eyeG = new THREE.SphereGeometry(.036, 6, 5), eyeM = new THREE.MeshBasicMaterial({ color: 0x2a2420 });
const eyeL = new THREE.InstancedMesh(eyeG, eyeM, N), eyeR = new THREE.InstancedMesh(eyeG, eyeM, N); eyeL.frustumCulled = eyeR.frustumCulled = false; scene.add(eyeL, eyeR);
const bag = part(new THREE.BoxGeometry(.24, .3, .1).translate(0, -.62, 0), () => [0xf6efe2, 0xd96c9a, 0xe9c46a][Math.floor(rnd() * 3)]);

// ---------- yollar: meydanda serbest dolaşma, sokaklarda segment boyunca git-gel ----------
const segs = []; // {ax,az,ux,uz,L,w,t0,t1}
let GATES = [];
function buildSegs() {
  segs.length = 0;
  for (const s of STREETS) for (let i = 0; i < s.p.length - 1; i++) {
    const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], L = Math.hypot(bx - ax, bz - az);
    let t0 = .5, t1 = L - .5;
    for (const g of GATES) if (g.st === s.n && g.seg === i && !g.open) { if (g.at >= 0) t0 = Math.max(t0, g.at + 1.6); else t1 = Math.min(t1, L + g.at - 1.6); }
    if (t1 - t0 > 4) segs.push({ ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L, w: s.w, t0, t1 });
  }
  // Kordon: rıhtım yürüyüş yolu + apartman kaldırımı (uzun, ağırlığı yarıya)
  for (const [x, w] of [[-40.2, 6], [-11, 4.4]]) segs.push({ ax: x, az: -34, ux: 0, uz: -1, L: 380, w, t0: 1, t1: 378, kordon: 1 });
}
const segW = g => (g.t1 - g.t0) * (g.kordon ? (isEve() || CLOCK.day === 7 ? 2.2 : .45) : 1); // gün batımında herkes Kordon'a
function pickSeg() { let tot = 0; for (const g of segs) tot += segW(g); let r = rnd() * tot; for (const g of segs) { r -= segW(g); if (r <= 0) return g; } return segs[0]; }
function plazaPt() { for (let k = 0; k < 20; k++) { const x = -40 + rnd() * 76, z = -28 + rnd() * 56; if (Math.hypot(x - TOWER.x, z - TOWER.z) > 10 && Math.hypot(x + 26, z - 16) > 7 && !(x > 21 && x < 34 && z < -20)) return [x, z]; } return [20, 10]; }
function clearOfTower(ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((TOWER.x - ax) * dx + (TOWER.z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - TOWER.x, az + dz * t - TOWER.z) > 9.5; }
function assign(p, first) {
  p.dancing = false; if (CLUBS.length && isNight() && rnd() < .45 && clubAssign(p, first)) return;
  if (rnd() < .35 || !segs.length) { // meydan
    p.mode = 'plaza'; if (first) [p.x, p.z] = plazaPt();
    let tx, tz, k = 0; do { [tx, tz] = plazaPt(); k++; } while (k < 12 && !clearOfTower(p.x, p.z, tx, tz)); p.tx = tx; p.tz = tz;
  } else {
    p.mode = 'seg'; p.sg = pickSeg(); const g = p.sg; p.lane = (rnd() - .5) * (g.w - 1.6);
    p.t = g.t0 + rnd() * (g.t1 - g.t0); p.dir = rnd() < .5 ? 1 : -1; p.x = g.ax + g.ux * p.t - g.uz * p.lane; p.z = g.az + g.uz * p.t + g.ux * p.lane;
  }
}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3();
function setPart(mesh, i, root, px, py, pz, rx, rz = 0) { E.set(rx, 0, rz); Q.setFromEuler(E); M2.compose(V.set(px, py, pz), Q, S1.set(1, 1, 1)); M.multiplyMatrices(root, M2); mesh.setMatrixAt(i, M); }
const ROOT = new THREE.Matrix4(), RQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
let inited = false;
// gece: kulübe yürü, kapı önünde dans et, sonra dön
function clubAssign(p, first) {
  const C = CLUBS[Math.floor(rnd() * CLUBS.length)], s = rnd() < .5 ? -1 : 1;
  const sx = Math.max(C.x0, Math.min(C.x1, C.x + s * (14 + rnd() * 30))), sz = C.sz + (rnd() - .5) * 1.2;
  if (!first && Math.hypot(sx - H.x, sz - H.z) < 26) return false; // gözünün önünde belirmesin
  Object.assign(p, { mode: 'club', C, cs: first && rnd() < .5 ? 'dance' : 'go', x: sx, z: sz, sx, sz, tx: C.x + (rnd() - .5) * 8, tz: C.dz + (rnd() - .5) * 3, dT: 20 + rnd() * 40, wait: 0 });
  if (p.cs === 'dance') { p.x = p.tx; p.z = p.tz; } return true;
}
function clubTick(p, i, dt, t) {
  let moving = false;
  if (p.cs === 'dance') { p.dT -= dt; p.th = Math.atan2(p.C.x - p.x, p.C.dz - p.C.dir * 3 - p.z); if (p.dT <= 0 || !isNight()) { p.cs = 'leave'; p.tx = p.sx; p.tz = p.sz; } }
  else { const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < .4) { if (p.cs === 'go') p.cs = 'dance'; else { assign(p); if (p.mode === 'club' && p.cs === 'leave') p.cs = 'go'; return; } } else { const st = p.v * 1.1 * dt; p.x += dx / d * st; p.z += dz / d * st; p.th = Math.atan2(dx, dz); moving = true; } }
  p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 8);
  const dance = p.cs === 'dance', bt = t * Math.PI * 4 + p.ph; // 120 bpm
  p.ph += moving ? dt * p.v * 3.2 : 0;
  const sw = moving ? Math.sin(p.ph) * .6 : 0, bob = dance ? Math.abs(Math.sin(bt)) * .14 : moving ? Math.abs(Math.cos(p.ph)) * .05 : 0;
  RQ.setFromAxisAngle(UP, p.h + (dance ? Math.sin(bt * .5) * .35 : 0)); ROOT.compose(V.set(p.x, bob, p.z), RQ, S1.set(p.s, p.s, p.s)); const R = ROOT.clone();
  setPart(torso, i, R, 0, 1.0, 0, dance ? Math.sin(bt) * .08 : .06, dance ? Math.sin(bt * .5) * .12 : 0); setPart(head, i, R, 0, 1.6, 0, 0); setPart(eyeL, i, R, -.095, 1.63, .25, 0); setPart(eyeR, i, R, .095, 1.63, .25, 0); setPart(hair, i, R, 0, 1.64, -.02, 0);
  const lk = dance ? Math.max(0, Math.sin(bt)) * .35 : sw; setPart(leg, i, R, -.13, .72, 0, dance ? -lk : sw); setPart(legR, i, R, .13, .72, 0, dance ? -Math.max(0, -Math.sin(bt)) * .35 : -sw);
  if (dance) { const up = (i % 3 === 0); setPart(arm, i, R, -.38, 1.3, 0, up ? -2.7 + Math.sin(bt) * .3 : -1.2 + Math.sin(bt) * .5, -.3); setPart(armR, i, R, .38, 1.3, 0, up ? -2.7 - Math.sin(bt) * .3 : -1.2 - Math.sin(bt) * .5, .3); }
  else { setPart(arm, i, R, -.38, 1.3, 0, -sw * .8, -.08); setPart(armR, i, R, .38, 1.3, 0, sw * .8, .08); }
  M.makeScale(0, 0, 0); bag.setMatrixAt(i, M);
}
// segment sonunda bazen yeni yere/ moda geç (akşam Kordon'a, gece kulübe); oyuncunun gözü önünde ışınlanma yok
function maybeReassign(p) { if (Math.hypot(p.x - H.x, p.z - H.z) < 40 || rnd() > .35) return; const o = { mode: p.mode, sg: p.sg, lane: p.lane, t: p.t, dir: p.dir, x: p.x, z: p.z, tx: p.tx, tz: p.tz };
  for (let k = 0; k < 3; k++) { assign(p); if (Math.hypot(p.x - H.x, p.z - H.z) > 30) return; } Object.assign(p, o, { dancing: false }); if (o.mode !== 'club') { p.mode = o.mode; } }
export function initCrowd(gates) { GATES = gates; buildSegs(); P.forEach((p, i) => { p.v = 1.05 + rnd() * .5; p.h = rnd() * 6.28; p.wait = 0; p.hasBag = rnd() < .3; assign(p, true); }); inited = true; }
export function crowdGatesChanged() { buildSegs(); }
// kaos: çarpılan/yumruklanan insan komik şekilde uçar, yuvarlanır, kalkıp kaçar
const OUCH = ['Ayy!', 'Hoppala!', 'Eyvah!', 'Ay belim!', 'Deli misin?!', 'Yuh!', 'Aman!'];
function knock(p, vx, vz, vy, by) { p.ko = { t: 0, vx, vz, vy, y: .01, rx: 0, sp: (6 + rnd() * 6) * (rnd() < .5 ? -1 : 1) * Math.min(1, Math.hypot(vx, vz) / 6 + .3), land: false }; p.wait = 0;
  dispatchEvent(new CustomEvent('km-ko', { detail: { x: p.x, z: p.z, by, say: OUCH[Math.floor(rnd() * OUCH.length)] } })); }
export function hitPeople(x, z, r, vx, vz, vy, by, max = 9) { let n = 0; for (const p of P) { if (p.ko || n >= max) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < r) { const ox = (p.x - x) / (d || 1), oz = (p.z - z) / (d || 1); knock(p, vx + ox * 2, vz + oz * 2, vy, by); n++; } } return n; }
function koTick(p, dt) { const k = p.ko; k.t += dt;
  if (!k.land) { k.vy -= 20 * dt; k.y += k.vy * dt; k.rx += k.sp * dt; if (k.y <= 0) { k.y = 0; if (k.vy < -5) { k.vy = -k.vy * .32; k.sp *= .6; } else { k.land = true; k.rx0 = k.rx; k.rxT = -Math.PI / 2 + Math.PI * 2 * Math.round((k.rx + Math.PI / 2) / (Math.PI * 2)); } } }
  else { k.rx += (k.rxT - k.rx) * Math.min(1, dt * 12); k.vx *= Math.exp(-dt * 5); k.vz *= Math.exp(-dt * 5); }
  const nx = p.x + k.vx * dt, nz = p.z + k.vz * dt; if (walkable(nx, nz, .1)) { p.x = nx; p.z = nz; } else { k.vx *= -.3; k.vz *= -.3; }
  if (k.land && k.t > 2.6) { const u = Math.min(1, (k.t - 2.6) / .45); k.up = u; if (u >= 1) { p.ko = null; p.panic = 5; if (p.mode === 'seg') { const g = p.sg; p.t = Math.max(g.t0, Math.min(g.t1, (p.x - g.ax) * g.ux + (p.z - g.az) * g.uz)); p.back = 1; } else assign(p); } } }
TICKS.push((dt, t) => {
  if (!inited) return;
  for (let i = 0; i < N; i++) {
    const p = P[i]; let moving = true;
    if (p.ko) { koTick(p, dt); if (p.ko) { const k = p.ko, u = k.up || 0, rx = k.rx * (1 - u); E.set(rx, p.h, 0, 'YXZ'); RQ.setFromEuler(E); ROOT.compose(V.set(p.x, k.y + .3 * Math.abs(Math.sin(rx)), p.z), RQ, S1.set(p.s, p.s, p.s)); const R = ROOT.clone(), fl = k.land ? Math.sin(k.t * 3) * .15 : Math.sin(k.t * 22) * .7;
      setPart(torso, i, R, 0, 1.0, 0, 0); setPart(head, i, R, 0, 1.6, 0, 0); setPart(eyeL, i, R, -.095, 1.63, .25, 0); setPart(eyeR, i, R, .095, 1.63, .25, 0); setPart(hair, i, R, 0, 1.64, -.02, 0);
      setPart(leg, i, R, -.13, .72, 0, .5 + fl, -.3); setPart(legR, i, R, .13, .72, 0, -.4 - fl, .3); setPart(arm, i, R, -.38, 1.3, 0, -2.6 + fl, -.5); setPart(armR, i, R, .38, 1.3, 0, -2.6 - fl, .5);
      M.makeScale(0, 0, 0); bag.setMatrixAt(i, M); continue; } }
    if (CTRL.car && H.v > 3.5) { const dx = p.x - H.x, dz = p.z - H.z; if (dx * dx + dz * dz < 3.2) { knock(p, H.vx * .75 + dx * 2, H.vz * .75 + dz * 2, 3 + H.v * .32, 'car'); continue; } }
    // --- akıl: hızlı gelen arabayı görünce kenara atla (çoğu zaman becerir) ---
    if (p.dcd > 0) p.dcd -= dt;
    if (CTRL.car && H.v > 4 && !p.dodge && !(p.dcd > 0)) { const dx = p.x - H.x, dz = p.z - H.z, d2 = dx * dx + dz * dz; if (d2 < 110 && d2 > 3.2) { const ux = H.vx / H.v, uz = H.vz / H.v, a = dx * ux + dz * uz, l = dx * uz - dz * ux; if (a > 0 && Math.abs(l) < 2.3) { p.dcd = 3; if (rnd() < .8) { const sg = l >= 0 ? 1 : -1; p.dodge = { t: .6, vx: uz * sg * 5.4, vz: -ux * sg * 5.4 }; p.panic = 2.5; } } } }
    if (p.dodge) { const k = p.dodge, nx = p.x + k.vx * dt, nz = p.z + k.vz * dt; if (walkable(nx, nz, .2)) { p.x = nx; p.z = nz; } k.t -= dt; p.th = Math.atan2(k.vx, k.vz);
      if (k.t <= 0) { p.dodge = null; if (p.mode === 'seg') { const g = p.sg; p.t = Math.max(g.t0, Math.min(g.t1, (p.x - g.ax) * g.ux + (p.z - g.az) * g.uz)); p.back = 1; } }
      p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 14); const hop = Math.sin(Math.max(0, k.t) / .6 * Math.PI) * .35; RQ.setFromAxisAngle(UP, p.h); ROOT.compose(V.set(p.x, hop, p.z), RQ, S1.set(p.s, p.s, p.s)); const R = ROOT.clone();
      setPart(torso, i, R, 0, 1.0, 0, -.15); setPart(head, i, R, 0, 1.6, 0, 0); setPart(eyeL, i, R, -.095, 1.63, .25, 0); setPart(eyeR, i, R, .095, 1.63, .25, 0); setPart(hair, i, R, 0, 1.64, -.02, 0); setPart(leg, i, R, -.13, .72, 0, .7); setPart(legR, i, R, .13, .72, 0, -.5); setPart(arm, i, R, -.38, 1.3, 0, -2.7, -.4); setPart(armR, i, R, .38, 1.3, 0, -2.7, .4); M.makeScale(0, 0, 0); bag.setMatrixAt(i, M); continue; }
    // trafikte araba onlar için durduysa: yoldan çekil (oyalanma)
    if (p.carNear > 0) { p.carNear -= dt; p.wait = 0; if (p.mode === 'seg') { const g = p.sg, lim = (g.w - 1.6) / 2; p.lane = Math.max(-lim, Math.min(lim, p.lane + (p.lane >= 0 ? 1 : -1) * dt * 1.6)); } }
    // oyuncuyu fark et: yakından geçerken bak, bazen el salla
    if (p.gcd > 0) p.gcd -= dt;
    if (!CTRL.car && !(p.panic > 0) && !(p.gcd > 0)) { const gx = H.x - p.x, gz = H.z - p.z; if (gx * gx + gz * gz < 7.5 && H.v < 2.8) { p.gcd = 22 + rnd() * 25; p.lookP = 1.9; p.wait = Math.max(p.wait, 1.6); if (rnd() < .5) p.wave = 1.6; } }
    const vMul = p.panic > 0 ? 2.7 : 1; if (p.panic > 0) p.panic -= dt;
    if (p.back) { const g = p.sg, bx = g.ax + g.ux * p.t - g.uz * p.lane, bz = g.az + g.uz * p.t + g.ux * p.lane, dx = bx - p.x, dz = bz - p.z, d = Math.hypot(dx, dz); if (d < .3) p.back = 0; else { const st = Math.min(d, p.v * vMul * dt); p.x += dx / d * st; p.z += dz / d * st; p.th = Math.atan2(dx, dz); p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 8); p.ph += dt * p.v * vMul * 2.9; const sw = Math.sin(p.ph) * .6; RQ.setFromAxisAngle(UP, p.h); ROOT.compose(V.set(p.x, Math.abs(Math.cos(p.ph)) * .05, p.z), RQ, S1.set(p.s, p.s, p.s)); const R = ROOT.clone();
      setPart(torso, i, R, 0, 1.0, 0, .06); setPart(head, i, R, 0, 1.6, 0, 0); setPart(eyeL, i, R, -.095, 1.63, .25, 0); setPart(eyeR, i, R, .095, 1.63, .25, 0); setPart(hair, i, R, 0, 1.64, -.02, 0); setPart(leg, i, R, -.13, .72, 0, sw); setPart(legR, i, R, .13, .72, 0, -sw); setPart(arm, i, R, -.38, 1.3, 0, -sw * .8 - (vMul > 1 ? 1.2 : 0), -.08); setPart(armR, i, R, .38, 1.3, 0, sw * .8 - (vMul > 1 ? 1.2 : 0), .08); M.makeScale(0, 0, 0); bag.setMatrixAt(i, M); continue; } }
    if (p.mode === 'club') { clubTick(p, i, dt, t); continue; }
    if (p.wait > 0 && !(p.panic > 0)) { p.wait -= dt; moving = false; }
    else if (p.mode === 'plaza') {
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
      if (d < .5) { if (rnd() < .35) p.wait = 1.5 + rnd() * 3; assign(p); }
      else { p.x += dx / d * p.v * vMul * dt; p.z += dz / d * p.v * vMul * dt; p.th = Math.atan2(dx, dz); }
    } else {
      const g = p.sg; p.t += p.dir * p.v * vMul * dt;
      if (p.t > g.t1 || p.t < g.t0) { maybeReassign(p); if (p.mode !== 'seg' || p.sg !== g) continue; p.dir *= -1; p.t = Math.max(g.t0, Math.min(g.t1, p.t)); if (rnd() < .4) { p.wait = 1.2 + rnd() * 3; p.look = Math.atan2(-g.uz * Math.sign(p.lane || 1), g.ux * Math.sign(p.lane || 1)); } }
      else if (rnd() < dt * .04) { p.wait = 2 + rnd() * 3; p.look = Math.atan2(-g.uz * Math.sign(p.lane || 1) * -1, g.ux * Math.sign(p.lane || 1)) ; }
      const nx = g.ax + g.ux * p.t - g.uz * p.lane, nz = g.az + g.uz * p.t + g.ux * p.lane; p.x = nx; p.z = nz; p.th = Math.atan2(g.ux * p.dir, g.uz * p.dir);
    }
    if (!moving && p.look !== undefined && p.mode === 'seg') p.th = p.look;
    if (p.lookP > 0) { p.lookP -= dt; if (!moving) p.th = Math.atan2(H.x - p.x, H.z - p.z); }
    // önden gelen oyuncuya erkenden yol ver (çarpmadan önce)
    if (moving && !CTRL.car) { const ax = H.x - p.x, az = H.z - p.z, fx = Math.sin(p.th), fz = Math.cos(p.th), fa = ax * fx + az * fz, fl = ax * fz - az * fx; if (fa > 0 && fa < 2.6 && Math.abs(fl) < 1) { const sd = fl >= 0 ? -1 : 1; if (p.mode === 'seg') { const g = p.sg, lim = (g.w - 1.6) / 2; p.lane = Math.max(-lim, Math.min(lim, p.lane - sd * p.dir * dt * 1.4)); } else { const nx = p.x + fz * sd * dt * 1.2, nz = p.z - fx * sd * dt * 1.2; if (walkable(nx, nz)) { p.x = nx; p.z = nz; } } } }
    // oyuncuya çarpma: kenara çekil, oyuncuyu da hafif it
    const hx = p.x - H.x, hz = p.z - H.z, hd = Math.hypot(hx, hz);
    if (hd < .85 && hd > 1e-3) { const push = (.85 - hd); p.x += hx / hd * push * .6; p.z += hz / hd * push * .6; { const nx = H.x - hx / hd * push * .4, nz = H.z - hz / hd * push * .4; if (walkable(nx, nz)) { H.x = nx; H.z = nz; } } if (p.mode === 'seg') p.lane = Math.max(-(p.sg.w - 1.6) / 2, Math.min((p.sg.w - 1.6) / 2, p.lane + (p.lane >= 0 ? 1 : -1) * push)); }
    p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 8);
    p.ph += dt * (moving ? p.v * vMul * 2.9 : 0);
    const sw = moving ? Math.sin(p.ph) * .6 : 0, bob = moving ? Math.abs(Math.cos(p.ph)) * .05 : Math.sin(t * 1.6 + i) * .006;
    RQ.setFromAxisAngle(UP, p.h); ROOT.compose(V.set(p.x, bob, p.z), RQ, S1.set(p.s, p.s, p.s));
    const R = ROOT.clone();
    setPart(torso, i, R, 0, 1.0, 0, moving ? .06 : 0); setPart(head, i, R, 0, 1.6, 0, 0); setPart(eyeL, i, R, -.095, 1.63, .25, 0); setPart(eyeR, i, R, .095, 1.63, .25, 0); setPart(hair, i, R, 0, 1.64, -.02, 0);
    setPart(leg, i, R, -.13, .72, 0, sw); setPart(legR, i, R, .13, .72, 0, -sw);
    setPart(arm, i, R, -.38, 1.3, 0, -sw * .8, -.08);
    if (p.wave > 0) { p.wave -= dt; setPart(armR, i, R, .38, 1.3, 0, -2.75, .35 + Math.sin(t * 13) * .35); } else setPart(armR, i, R, .38, 1.3, 0, sw * .8, .08);
    if (p.hasBag) setPart(bag, i, R, .4, 1.3, 0, sw * .8, .08); else { M.makeScale(0, 0, 0); bag.setMatrixAt(i, M); }
  }
  for (const [src, h] of HULLS) { for (let i = 0; i < N; i++) { src.getMatrixAt(i, M); h.setMatrixAt(i, M); } h.instanceMatrix.needsUpdate = true; }
  eyeL.instanceMatrix.needsUpdate = eyeR.instanceMatrix.needsUpdate = true;
  for (const m of [torso, head, hair, leg, legR, arm, armR, bag]) m.instanceMatrix.needsUpdate = true;
});
