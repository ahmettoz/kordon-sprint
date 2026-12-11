// Kemeraltı kalabalığı: InstancedMesh ile ucuz, çok sayıda yürüyen insan (7 çizim çağrısı)
import * as THREE from '../js/three.module.min.js';
import { GFX } from './gfx.js';
const HK = GFX.real ? .76 : 1; // gerçekçi oran: kafa küçük
import { walkable, scene, H, STREETS, TOWER, tm, rnd, lerp, isTouch, TICKS, inflate, INK_M, CTRL } from './k.js';
import { crowdKit } from './people.js';
import { CLOCK } from './tod.js';
import { newAnim, newPose, stepPose, react, applyRig } from './anim.js';
import { person } from './people.js';
import { PSX_OK } from './psx.js';
// gerçekçi stil: kalabalıktaki her kişi dokulu insan modeli (vekil iskelet + aktarım); instanced çizgi gövde gizlenir
const REALC = GFX.real && PSX_OK;
function realPose(i, p, A, x, y, z, h, tumble) {
  if (!p.rr) { p.rr = person({ name: '', seed: i, build: (i * 7) % 5 < 2 ? 'slim' : 'avg', hair: (i % 9) === 4 ? 0xbdbdbd : 0x2a2420 }, { q: .3 }); p.rr.G.rotation.order = 'YXZ'; scene.add(p.rr.G); }
  const G = p.rr.G; G.visible = true; G.position.set(x, y, z); G.rotation.set(tumble, h, 0); G.scale.setScalar(p.s || 1); applyRig(p.rr, A);
}
export const CLUBS = []; // clubs.js doldurur: {x, dz, sz, x0, x1}
const hourNow = () => ((CLOCK.h % 24) + 24) % 24;
const isNight = () => { const h = hourNow(); return h >= 20.5 || h < 4; };
const isEve = () => { const h = hourNow(); return h >= 17 && h < 23.5; };

const NW = isTouch ? 48 : 90, NS = isTouch ? 26 : 46, N = NW + NS; // NW yürüyen + NS oturan (çay bahçesi, piknik)
let sd2 = 777; const r2 = () => { sd2 = (sd2 * 16807) % 2147483647; return (sd2 - 1) / 2147483646; }; // oturanların zarı (dünya rnd sırasını bozmaz)
const SHIRTS = [0x6f9fb3, 0xd96c9a, 0x9baa6b, 0xe9c46a, 0xa8d5e2, 0xd08a6a, 0xf6efe2, 0x7b8fa0, 0xc96f6f, 0x8fb39a, 0xb79ac4, 0xe8a87c];
const PANTS = [0x3e5566, 0x4a4a55, 0x5a4a3e, 0x2f3b45, 0x7a6a58, 0x3b3632];
const HAIR = [0x2a2420, 0x3a2c25, 0x5a4a3e, 0xbdbdbd, 0x8a6a4f, 0x1b1d21, 0xd9cfc0];
const SKIN = [0xf0c9a5, 0xe3b48c, 0xd2a27a, 0xb98462, 0xf3d5b8];

export const P = []; // insan verisi
for (let i = 0; i < NW; i++) P.push({ shirt: SHIRTS[Math.floor(rnd() * SHIRTS.length)], pants: PANTS[Math.floor(rnd() * PANTS.length)], hair: HAIR[Math.floor(rnd() * HAIR.length)], skin: SKIN[Math.floor(rnd() * SKIN.length)], s: rnd() < .12 ? .72 : .9 + rnd() * .18, ph: rnd() * 6.28 });
for (let i = NW; i < N; i++) P.push({ shirt: SHIRTS[Math.floor(r2() * SHIRTS.length)], pants: PANTS[Math.floor(r2() * PANTS.length)], hair: HAIR[Math.floor(r2() * HAIR.length)], skin: SKIN[Math.floor(r2() * SKIN.length)], s: .9 + r2() * .14, ph: r2() * 6.28, seat: null, off: true, x: 1e5, z: 1e5 });
// ---------- görünüş: people.js kalabalık kiti → yüzlü, saçlı/şapkalı, kıyafetli insanlar (karakterlerle aynı çizgi) ----------
// Her parça tek InstancedMesh; kişiye özel varyant (saç stili, sakal, üst tipi, kol boyu) shader'da seçilir → çizim çağrısı artmaz.
let sd3 = 4242; const r3 = () => { sd3 = (sd3 * 16807) % 2147483647; return (sd3 - 1) / 2147483646; }; // görünüş zarı (dünya rnd sırasını bozmaz)
const KIT = isTouch ? crowdKit(.4, .3, { hair: ['short', 'bald', 'long', 'bun', 'curly', 'cap', 'scarf'], face: ['stache', 'beard', 'glasses'] }) : crowdKit(.45, .34); // telefonda daha az varyant + üçgen
const HB = KIT.bits.hair, FB = KIT.bits.face, TB = KIT.bits.top, SLB = KIT.bits.sleeve, HALT = { buzz: 'short', pony: 'bun', flat: 'cap' };
const HATC = [0x3b3632, 0x5a4a3e, 0x2f3b45, 0xd96c9a, 0x6f9fb3, 0xe9c46a, 0x9baa6b], SCARFC = [0xd96c9a, 0xa8d5e2, 0x9baa6b, 0xe9c46a, 0xb79ac4, 0xf6efe2];
const pk3 = a => a[Math.floor(r3() * a.length)];
P.forEach(p => { const kid = p.s < .8, old = p.hair === 0xbdbdbd || p.hair === 0xd9cfc0, fem = r3() < .5;
  let hs, top, face = 0;
  if (fem) { hs = kid ? pk3(['pony', 'bun', 'curly']) : !old && r3() < .16 ? 'scarf' : pk3(old ? ['bun', 'short', 'curly', 'scarf'] : ['long', 'bun', 'pony', 'curly', 'long']); top = kid ? pk3(['teeS', 'dress']) : pk3(old ? ['sweater', 'dress', 'teeS'] : ['dress', 'teeS', 'teeS', 'dress', 'sweater']); }
  else { hs = kid ? pk3(['short', 'curly', 'cap']) : old ? pk3(['bald', 'flat', 'buzz', 'bald', 'short']) : pk3(['short', 'buzz', 'curly', 'cap', 'short', 'cap', 'short']); top = kid ? 'tee' : pk3(old ? ['shirt', 'sweater', 'shirt', 'sweater'] : ['tee', 'shirt', 'tee', 'shirt', 'sweater']);
    if (!kid) { const f = r3(); face = f < (old ? .4 : .22) ? FB.stache : f < (old ? .55 : .34) ? FB.beard : f < (old ? .6 : .42) ? FB.goatee || FB.stache : 0; } }
  if (!kid && r3() < (old ? .35 : .12)) face |= FB.glasses;
  if (top === 'dress') p.pants = p.skin; // elbise: bacaklar çıplak
  p.look = { hair: HB[hs] || HB[HALT[hs]] || HB.short, face, top: TB[top], sleeve: top === 'shirt' || top === 'sweater' ? SLB.long : SLB.short, hatC: hs === 'scarf' ? pk3(SCARFC) : pk3(HATC) }; });
const lookHair = i => P[i].hair === P[i].skin ? HB.bald : P[i].look.hair; // oturanlarda saç = ten → kel
// malzeme: renk yuvası (0 sabit, 1 instanceColor, 2 iC2) + varyant çökertme
const DECL = '#include <common>\nattribute float aSlot;\nattribute float aVar;\nattribute float iVar;\nattribute vec3 iC2;\n';
const COLLAPSE = 'vec3 transformed = vec3( position );\nif ( aVar > .5 && mod( floor( iVar / aVar + .01 ), 2. ) < .5 ) transformed = vec3( 0. );';
const MAT = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: tm(0xffffff).gradientMap });
MAT.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', DECL).replace('#include <begin_vertex>', COLLAPSE).replace('#include <color_vertex>', 'vColor = aSlot < .5 ? color : aSlot < 1.5 ? instanceColor : iC2;'); };
const varOnly = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aVar;\nattribute float iVar;\n').replace('#include <begin_vertex>', COLLAPSE); };
const INKC = new THREE.MeshBasicMaterial({ side: THREE.BackSide }); INKC.color = INK_M.color; INKC.onBeforeCompile = varOnly; // gece koyulaşması INK_M ile ortak
const DEPTH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); DEPTH.onBeforeCompile = varOnly;
const _pc = new THREE.Color();
// o: {c2: i → ikinci renk, v: i → varyant maskesi, fixed: renk addSeat'te değişmez, shadow: gölge verir (sadece gövde/kafa/bacak: ucuz)}
function part(key, colorFrom, o = {}) {
  const geo = KIT[key], m = new THREE.InstancedMesh(geo, MAT, N); m.castShadow = !!o.shadow; m.receiveShadow = false; m.frustumCulled = false; m.customDepthMaterial = DEPTH;
  const iv = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), ic = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); geo.setAttribute('iVar', iv); geo.setAttribute('iC2', ic);
  const set = i => { THREE.InstancedMesh.prototype.setColorAt.call(m, i, _pc.setHex(colorFrom(i))); if (o.c2) { _pc.setHex(o.c2(i)); ic.setXYZ(i, _pc.r, _pc.g, _pc.b); ic.needsUpdate = true; } if (o.v) { iv.setX(i, o.v(i)); iv.needsUpdate = true; } };
  for (let i = 0; i < N; i++) set(i);
  if (!o.fixed) m.setColorAt = i => set(i); // addSeat çağırınca renkleri P'den yeniden okur (verilen rengi değil)
  scene.add(m);
  const ink = KIT.ink[key]; if (ink) { ink.setAttribute('iVar', iv); const h = new THREE.InstancedMesh(ink, INKC, N); h.instanceMatrix = m.instanceMatrix; h.frustumCulled = false; h.userData.ink = 1; scene.add(h); } // kontur aynı matrisleri paylaşır
  return m;
}
const torso = part('torso', i => P[i].shirt, { c2: i => P[i].pants, v: i => P[i].look.top, shadow: 1 });
const head = part('head', i => P[i].skin, { c2: i => P[i].hair, v: i => P[i].look.face, shadow: 1 });
const hair = part('hair', i => P[i].hair, { c2: i => P[i].look.hatC, v: lookHair });
const leg = part('leg', i => P[i % N].pants, { shadow: 1 }), legR = part('legR', i => P[i].pants, { shadow: 1 });
const arm = part('arm', i => P[i].shirt, { c2: i => P[i].skin, v: i => P[i].look.sleeve }), armR = part('armR', i => P[i].shirt, { c2: i => P[i].skin, v: i => P[i].look.sleeve });
const fore = part('fore', i => P[i].skin, { c2: i => P[i].shirt, v: i => P[i].look.sleeve }), foreR = part('foreR', i => P[i].skin, { c2: i => P[i].shirt, v: i => P[i].look.sleeve }); // ön kol + el (anim.js dirseği büker)
const EYE = { x: .112, y: .31, z: .26 }; // boyun pivotuna göre (people.js ile aynı yüz)
const eyeM = new THREE.MeshBasicMaterial({ vertexColors: true });
const eyeL = new THREE.InstancedMesh(KIT.eye, eyeM, N), eyeR = new THREE.InstancedMesh(KIT.eye, eyeM, N); eyeL.frustumCulled = eyeR.frustumCulled = false; scene.add(eyeL, eyeR);
const bag = part('bag', i => i < NW ? [0xf6efe2, 0xd96c9a, 0xe9c46a][Math.floor(rnd() * 3)] : 0xf6efe2, { fixed: true });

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
  if (!dance) { animate(p, i, dt, t, { v: moving ? p.v * 1.1 : 0 }); return; }
  animate(p, i, dt, t, { v: 0, still: true, post: A => { const sb = Math.sin(bt), up = (i % 3 === 0);
    A.y = Math.abs(sb) * .14 - .03; A.rz = Math.sin(bt * .5) * .12; A.ry += Math.sin(bt * .5) * .35; A.rx = Math.sin(bt) * .06 + .04; A.sq = 1 - Math.abs(Math.cos(bt)) * .05; A.hx = Math.sin(bt) * .12;
    A.lLx = -Math.max(0, sb) * .35; A.lRx = -Math.max(0, -sb) * .35;
    if (up) { A.aLx = -2.7 + sb * .3; A.aRx = -2.7 - sb * .3; A.aLz = A.aRz = .3; A.eL = A.eR = .4; } else { A.aLx = -1.2 + sb * .5; A.aRx = -1.2 - sb * .5; A.aLz = A.aRz = .3; A.eL = A.eR = 1.2 + sb * .3; } } });
}
// segment sonunda bazen yeni yere/ moda geç (akşam Kordon'a, gece kulübe); oyuncunun gözü önünde ışınlanma yok
function unpair(p) { if (p.pair) { p.pair.pair = null; p.pair.lead = false; p.pair = null; p.lead = false; } }
function maybeReassign(p) { if (Math.hypot(p.x - H.x, p.z - H.z) < 40 || rnd() > .35) return; const o = { mode: p.mode, sg: p.sg, lane: p.lane, t: p.t, dir: p.dir, x: p.x, z: p.z, tx: p.tx, tz: p.tz };
  for (let k = 0; k < 3; k++) { assign(p); if (Math.hypot(p.x - H.x, p.z - H.z) > 30) { unpair(p); return; } } Object.assign(p, o, { dancing: false }); if (o.mode !== 'club') { p.mode = o.mode; } }
export function initCrowd(gates) { GATES = gates; buildSegs(); P.forEach((p, i) => { if (i >= NW) return; p.v = 1.05 + rnd() * .5; p.h = rnd() * 6.28; p.wait = 0; p.hasBag = rnd() < .3; assign(p, true);
  const kind = p.s < .8 ? 'kid' : (p.hair === 0xbdbdbd || p.hair === 0xd9cfc0) ? 'old' : (i % 5 < 2 ? 'young' : 'adult'); if (kind === 'old') p.v *= .78; if (kind === 'kid') p.v *= 1.12;
  p.A = newAnim(kind, 1000 + i * 37); p.Q = newPose(); p.lx = p.x; p.lz = p.z; p.lh = p.h; });
  // yan yana yürüyüp sohbet eden çiftler (aynı yol, aynı hız, komşu şerit)
  for (let i = 0; i + 1 < NW; i += 2) { const p = P[i], q = P[i + 1]; if (p.mode !== 'seg' || q.mode === 'club' || r2() > .3) continue; const g = p.sg, lim = (g.w - 1.6) / 2; if (lim < .4) continue;
    Object.assign(q, { mode: 'seg', sg: g, t: p.t, dir: p.dir, v: p.v, lane: Math.max(-lim, Math.min(lim, p.lane + (p.lane > 0 ? -1 : 1))), x: p.x, z: p.z }); p.pair = q; q.pair = p; p.lead = true; }
  inited = true; }
export function crowdGatesChanged() { buildSegs(); }
// kaos: çarpılan/yumruklanan insan komik şekilde uçar, yuvarlanır, kalkıp kaçar
const OUCH = ['Ayy!', 'Hoppala!', 'Eyvah!', 'Ay belim!', 'Deli misin?!', 'Yuh!', 'Aman!'];
function knock(p, vx, vz, vy, by) { p.ko = { t: 0, vx, vz, vy, y: .01, rx: 0, sp: (6 + rnd() * 6) * (rnd() < .5 ? -1 : 1) * Math.min(1, Math.hypot(vx, vz) / 6 + .3), land: false }; p.wait = 0;
  dispatchEvent(new CustomEvent('km-ko', { detail: { x: p.x, z: p.z, by, say: OUCH[Math.floor(rnd() * OUCH.length)] } })); }
export function hitPeople(x, z, r, vx, vz, vy, by, max = 9) { let n = 0; for (const p of P) { if (p.ko || p.seat || p.off || n >= max) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < r) { const ox = (p.x - x) / (d || 1), oz = (p.z - z) / (d || 1); knock(p, vx + ox * 2, vz + oz * 2, vy, by); n++; } } return n; }
function koTick(p, dt) { const k = p.ko; k.t += dt;
  if (!k.land) { k.vy -= 20 * dt; k.y += k.vy * dt; k.rx += k.sp * dt; if (k.y <= 0) { k.y = 0; if (k.vy < -5) { k.vy = -k.vy * .32; k.sp *= .6; } else { k.land = true; k.rx0 = k.rx; k.rxT = -Math.PI / 2 + Math.PI * 2 * Math.round((k.rx + Math.PI / 2) / (Math.PI * 2)); } } }
  else { k.rx += (k.rxT - k.rx) * Math.min(1, dt * 12); k.vx *= Math.exp(-dt * 5); k.vz *= Math.exp(-dt * 5); }
  const nx = p.x + k.vx * dt, nz = p.z + k.vz * dt; if (walkable(nx, nz, .1)) { p.x = nx; p.z = nz; } else { k.vx *= -.3; k.vz *= -.3; }
  if (k.land && k.t > 2.6) { const u = Math.min(1, (k.t - 2.6) / .45); k.up = u; if (u >= 1) { p.ko = null; p.panic = 5; if (p.mode === 'seg') { const g = p.sg; p.t = Math.max(g.t0, Math.min(g.t1, (p.x - g.ax) * g.ux + (p.z - g.az) * g.uz)); p.back = 1; } else assign(p); } } }
// ---------- poz → instance matrisleri (anim.js pozu; kafa boyundan, gövde kalçadan döner) ----------
const HIP = .72, NECK = 1.36, BASE = new THREE.Matrix4(), UPM = new THREE.Matrix4(), HM = new THREE.Matrix4(), AL = new THREE.Matrix4(), AR = new THREE.Matrix4(), TH = new THREE.Matrix4().makeTranslation(0, -HIP, 0);
function put(mesh, i, par, px, py, pz, rx, ry, rz, ord, sx = 1, sy = 1, sz = 1, out = M) { E.set(rx, ry, rz, ord); Q.setFromEuler(E); M2.compose(V.set(px, py, pz), Q, S1.set(sx, sy, sz)); out.multiplyMatrices(par, M2); if (mesh) mesh.setMatrixAt(i, out); return out; }
function instPose(i, p, A, x, y, z, h, tumble = 0) {
  if (REALC) { hide(i, true); realPose(i, p, A, x, y, z, h, tumble); return; }
  const s = p.s; E.set(tumble, h, 0, 'YXZ'); Q.setFromEuler(E); BASE.compose(V.set(x, y + A.y * s, z), Q, S1.set(s, s, s));
  const sq = A.sq, w = 1 / Math.sqrt(Math.max(.6, sq)); put(null, i, BASE, A.x, HIP, 0, A.rx, A.ry, A.rz, 'YXZ', w, sq, w, UPM); UPM.multiply(TH);
  put(torso, i, UPM, 0, 1.0, 0, 0, 0, 0, 'XYZ');
  put(null, i, UPM, 0, NECK, 0, A.hx, A.hy, A.hz, 'YXZ', HK, HK, HK, HM);
  put(head, i, HM, 0, .24, 0, 0, 0, 0, 'XYZ'); put(hair, i, HM, 0, .28, -.02, 0, 0, 0, 'XYZ');
  const ey = Math.max(.1, (1 - A.blink) * A.eye), ex = Math.max(1, A.eye);
  put(eyeL, i, HM, -EYE.x, EYE.y, EYE.z, 0, 0, 0, 'XYZ', ex, ey, 1); put(eyeR, i, HM, EYE.x, EYE.y, EYE.z, 0, 0, 0, 'XYZ', ex, ey, 1);
  put(leg, i, BASE, -.13, HIP, 0, A.lLx - tumble * 0, 0, -A.lLz, 'XYZ'); put(legR, i, BASE, .13, HIP, 0, A.lRx, 0, A.lRz, 'XYZ');
  put(arm, i, UPM, -.38, 1.3, 0, A.aLx, 0, -A.aLz, 'XYZ', 1, 1, 1, AL); arm.setMatrixAt(i, AL);
  put(armR, i, UPM, .38, 1.3, 0, A.aRx, 0, A.aRz, 'XYZ', 1, 1, 1, AR); armR.setMatrixAt(i, AR);
  if (FORE) { put(FORE[0], i, AL, 0, -.24, 0, -A.eL, 0, 0, 'XYZ'); put(FORE[1], i, AR, 0, -.24, 0, -A.eR, 0, 0, 'XYZ'); }
  if (p.hasBag && !p.seat) bag.setMatrixAt(i, AR); else { M.makeScale(0, 0, 0); bag.setMatrixAt(i, M); }
}
const FORE = [fore, foreR]; // ön kol + el (dirsek bükümü)
function hide(i, keep) { if (REALC && !keep && P[i] && P[i].rr) P[i].rr.G.visible = false; M.makeScale(0, 0, 0); for (const m of [torso, head, hair, eyeL, eyeR, leg, legR, arm, armR, bag]) m.setMatrixAt(i, M); if (FORE) { FORE[0].setMatrixAt(i, M); FORE[1].setMatrixAt(i, M); } }
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const IN = { v: 0, turn: 0, run: 0, talk: false, listen: false, lookYaw: null, still: false, mode: 'walk' };
// hareketten hız/dönüş çıkar, pozu üret, uygula
function animate(p, i, dt, t, o) {
  const d = Math.hypot(p.x - p.lx, p.z - p.lz); let v = d / Math.max(dt, 1e-3); if (v > 12) v = 0; // ışınlanma
  IN.v = o && o.v !== undefined ? o.v : v; IN.turn = wrap(p.h - p.lh) / Math.max(dt, 1e-3); IN.run = p.panic > 0 ? 1 : 0;
  IN.talk = !!(o && o.talk); IN.listen = !!(o && o.listen); IN.lookYaw = o && o.look !== undefined ? o.look : null; IN.still = !!(o && o.still); IN.mode = (o && o.mode) || 'walk';
  p.lx = p.x; p.lz = p.z; p.lh = p.h;
  const A = stepPose(p.A, p.Q, dt, t, IN);
  if (p.hasBag) { A.eR = .12; A.aRx *= .5; A.aRz = Math.max(A.aRz, .1); }
  if (o && o.post) o.post(A);
  instPose(i, p, A, p.x, 0, p.z, p.h, 0);
}
// ---------- oturanlar: çay bahçesi + piknik; masada sohbet, çay yudumlama, tavla ----------
const GROUPS = {}; let nSeat = 0;
const SEAT_PARTS = () => [[torso, 'shirt'], [head, 'skin'], [hair, 'hair'], [leg, 'pants'], [legR, 'pants'], [arm, 'shirt'], [armR, 'shirt']].concat(FORE ? [[FORE[0], 'shirt'], [FORE[1], 'shirt']] : []);
// o: {x, z, h (baktığı yön), y (kalça yüksekliği), grp, act: 'tea'|'tavla'|'picnic', ground (yerde mi), cols: {shirt, pants, skin, hair|null}}
export function addSeat(o, reserve = 0) {
  if (nSeat >= NS - reserve) return false; const i = NW + nSeat++, p = P[i]; const c = o.cols || {};
  Object.assign(p, { seat: o, off: false, x: o.x, z: o.z, h: o.h, lx: o.x, lz: o.z, lh: o.h, A: newAnim(r2() < .3 ? 'old' : 'adult', 5000 + i * 13), Q: newPose(), sipT: 3 + r2() * 9, gcd: 0, hasBag: false });
  if (c.shirt !== undefined) p.shirt = c.shirt; if (c.pants !== undefined) p.pants = c.pants; if (c.skin !== undefined) p.skin = c.skin; p.hair = c.hair === undefined ? p.hair : c.hair === null ? p.skin : c.hair;
  const col = new THREE.Color(); for (const [m, k] of SEAT_PARTS()) { m.setColorAt(i, col.setHex(p[k])); if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  const g = GROUPS[o.grp] || (GROUPS[o.grp] = { m: [], spk: -1, t: 0, act: o.act, turn: 0, game: 25 + r2() * 30 }); g.m.push(p); p.G = g;
  return true;
}
function groupTick(g, dt) {
  g.t -= dt; if (g.t > 0 || !g.m.length) return;
  const prev = g.spk; g.t = 2.2 + r2() * 4; g.spk = g.m.length > 1 ? (prev + 1 + Math.floor(r2() * (g.m.length - 1))) % g.m.length : (r2() < .5 ? 0 : -1);
  if (r2() < .25) g.spk = -1; // kısa sessizlik
  if (prev >= 0) for (const q of g.m) if (q !== g.m[g.spk]) { const k = r2(); if (k < .22) react(q.A, 'laugh'); else if (k < .45) react(q.A, 'nod'); }
  if (g.act === 'tavla') { g.turn = 1 - g.turn; g.game -= 1; if (g.game <= 0) { g.game = 25 + r2() * 30; const w = g.m[Math.floor(r2() * g.m.length)]; react(w.A, 'cheer', { pri: 2 }); for (const q of g.m) if (q !== w) react(q.A, 'shake', { pri: 2 }); } }
}
// oturuş pozu (k: 1 oturuyor, 0 ayakta); kalkarken/otururken öne eğilir
function seatPose(p, A, k, talk) {
  const S = p.seat, gr = !!S.ground, L = (a, b) => a + (b - a) * k, lz = gr ? .16 : .1;
  const lx = gr ? -1.5 : -Math.acos(Math.min(.98, S.y / (HIP * p.s))) - .05; // tabureden ayak yere değsin (dizsiz bacak)
  A.lLx = L(A.lLx, lx); A.lRx = L(A.lRx, lx); A.lLz = L(A.lLz, lz); A.lRz = L(A.lRz, lz); A.kL = L(A.kL, 0); A.kR = L(A.kR, 0);
  A.y = L(A.y, 0); A.x = L(A.x, 0); A.rz *= 1 - .7 * k; A.rx = L(A.rx, A.rx * .5 + (talk ? .08 : .02)) + .42 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0);
  if (k < 1) { const u = Math.sin(Math.PI * k); A.aLx = L(A.aLx, -.35) - .3 * u; A.aRx = L(A.aRx, -.35) - .3 * u; A.eL += .4 * u; A.eR += .4 * u; } // dizlerden destek alır
}
// çay bahçesinde gelip giden insanlar: kalkar (veda), masalardan uzak bir yoldan gider, bir süre sonra döner ve oturur
function tableC(g) { if (g.cx === undefined) { const S = g.m[0].seat; g.cx = S.x + Math.sin(S.h) * .95; g.cz = S.z + Math.cos(S.h) * .95; } }
function planRoute(p) {
  const S = p.seat, g = p.G, ax = S.x - Math.sin(S.h) * .6, az = S.z - Math.cos(S.h) * .6, a0 = Math.atan2(ax - g.cx, az - g.cz);
  const others = []; for (const k in GROUPS) { const q = GROUPS[k]; if (q !== g && q.cx !== undefined) others.push(q); }
  for (let j = 0; j < 13; j++) { const a = a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * .38, ux = Math.sin(a), uz = Math.cos(a); let ok = true;
    for (let d = .6; d <= 10 && ok; d += .7) { const x = ax + ux * d, z = az + uz * d; if (!walkable(x, z, .35) || Math.hypot(x - g.cx, z - g.cz) < 1.25) ok = false; for (const q of others) if (ok && Math.hypot(x - q.cx, z - q.cz) < 1.6) ok = false; }
    if (ok) return { ax, az, xx: ax + ux * 10, zz: az + uz * 10 }; }
  return null;
}
function seatMove(p, i, dt, t) {
  const S = p.seat, R = p.route, sy = S.y - HIP * p.s, turnTo = (th, r) => { p.h += wrap(th - p.h) * Math.min(1, dt * r); };
  if (p.st === 'bye') { p.k = 1; if ((p.stT -= dt) <= 0) { p.st = 'up'; } }
  else if (p.st === 'up') { p.k = Math.max(0, p.k - dt / .75); if (p.k <= 0) { p.st = 'go'; p.x = R.ax; p.z = R.az; p.lx = p.x; p.lz = p.z; } }
  else if (p.st === 'down') { turnTo(S.h, 7); p.k = Math.min(1, p.k + dt / .75); if (p.k >= 1) { p.st = 'sit'; p.h = S.h; p.stayT = 45 + r2() * 120; p.G.m.push(p); p.G.spk = -1; react(p.A, 'nod'); } }
  else if (p.st === 'go' || p.st === 'come') {
    const tx = p.st === 'go' ? R.xx : R.ax, tz = p.st === 'go' ? R.zz : R.az, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), sp = 1.15 * Math.min(1, d / .5 + .25);
    turnTo(Math.atan2(dx, dz), 6); const st = Math.min(d, sp * dt); p.x += Math.sin(p.h) * st; p.z += Math.cos(p.h) * st;
    animate(p, i, dt, t);
    if (d < .08) { if (p.st === 'go') { p.st = 'away'; p.stT = 25 + r2() * 50; hide(i); } else { p.st = 'down'; p.k = 0; p.x = R.ax; p.z = R.az; } }
    return;
  }
  else if (p.st === 'away') { hide(i); p.stT -= dt; if (p.stT <= 0 && Math.hypot(H.x - R.xx, H.z - R.zz) > 30 && Math.hypot(H.x - S.x, H.z - S.z) > 14) { p.st = 'come'; p.x = p.lx = R.xx; p.z = p.lz = R.zz; p.h = p.lh = Math.atan2(R.ax - R.xx, R.az - R.zz); } return; }
  // kalkış / oturuş: stepPose (ayakta) + oturuş pozu k kadar; konum tabureden arka noktaya
  const A = stepPose(p.A, p.Q, dt, t, { v: 0, mode: p.k > .5 ? 'sit' : 'walk', still: true, talk: false, listen: false, lookYaw: null });
  seatPose(p, A, p.k, false);
  const k = p.k, e = k * k * (3 - 2 * k), x = R.ax + (S.x - R.ax) * e, z = R.az + (S.z - R.az) * e;
  instPose(i, p, A, x, sy * e, z, p.st === 'bye' || p.st === 'up' && k > .5 ? S.h : p.h);
  if (p.st === 'up' && k <= .5) turnTo(Math.atan2(R.xx - R.ax, R.zz - R.az), 5);
}
function leaveSeat(p) {
  const g = p.G; tableC(g); for (const k in GROUPS) if (GROUPS[k].m.length && !GROUPS[k].m[0].seat.ground) tableC(GROUPS[k]);
  const R = p.route || planRoute(p); if (!R) { p.stayT = 60 + r2() * 60; return; }
  p.route = R; g.m.splice(g.m.indexOf(p), 1); g.spk = -1; g.t = .6;
  p.st = 'bye'; p.stT = 1.1; p.k = 1; p.h = p.seat.h; react(p.A, 'wave', { dur: 1.3, pri: 1 }); const o = g.m[Math.floor(r2() * g.m.length)]; if (o) react(o.A, 'wave', { dur: 1.3 });
}
function seatTick(p, i, dt, t) {
  if (p.st && p.st !== 'sit') { seatMove(p, i, dt, t); return; }
  const S = p.seat, g = p.G, me = g.m.indexOf(p), spk = g.spk >= 0 ? g.m[g.spk] : null;
  if (S.act === 'tea' && g.m.length > 1) { if (p.stayT === undefined) p.stayT = 20 + r2() * 140; if ((p.stayT -= dt) <= 0 && spk !== p && !p.A.react) { leaveSeat(p); if (p.st === 'bye') { seatMove(p, i, dt, t); return; } } }
  let look; const hd = Math.hypot(H.x - p.x, H.z - p.z);
  if (hd < 4.5 && H.v < 3 && !CTRL.car) { look = wrap(Math.atan2(H.x - p.x, H.z - p.z) - S.h); if (p.gcd <= 0 && hd < 3.2) { p.gcd = 30 + r2() * 30; if (r2() < .35) react(p.A, 'wave'); } }
  else if (spk && spk !== p) look = wrap(Math.atan2(spk.x - p.x, spk.z - p.z) - S.h);
  else if (spk === p && g.m.length > 1) { const o = g.m[(me + 1 + Math.floor(t * .3) % (g.m.length - 1)) % g.m.length]; look = wrap(Math.atan2(o.x - p.x, o.z - p.z) - S.h); }
  if (p.gcd > 0) p.gcd -= dt;
  p.sipT -= dt; if (p.sipT <= 0 && S.act !== 'tavla') { p.sipT = 6 + r2() * 10; if (spk !== p) react(p.A, 'sip'); }
  const talk = spk === p, A = stepPose(p.A, p.Q, dt, t, { v: 0, mode: 'sit', still: true, talk, listen: !talk && !!spk, lookYaw: look === undefined ? null : Math.max(-1.1, Math.min(1.1, look)) });
  // oturma: kalça tabureye/battaniyeye, bacaklar öne
  const gr = !!S.ground; seatPose(p, A, 1, talk);
  if (gr) { A.aLx = Math.min(A.aLx, .4); A.aLz = Math.max(A.aLz, .32); } // yerde: bir el geride destek
  if (g.act === 'tavla' && (g.turn === me) && !p.A.react) { const k = Math.max(0, Math.sin(t * 2.6 + i)); A.aRx = -.8 - k * .15; A.aRz = -.12; A.eR = .5; A.hx += .32; } // pul oynatır, tahtaya bakar
  instPose(i, p, A, S.x, S.y - HIP * p.s, S.z, S.h + (talk ? Math.sin(t * .7) * .05 : 0));
}
// yürürken: duranlar bazen yanındakiyle sohbet eder, telefona/saate bakar, vitrine işaret eder
const FLOCK_AT = [[8, 12], [-12, -8], [-34, 2], [20, -4], [-4, 16]]; // plaza.js güvercin sürüleri
function startWait(p, i, w) {
  p.wait = w; if (p.ko || p.mode === 'club') return;
  if (r2() < .55) for (let j = 0; j < NW; j++) { const q = P[j]; if (q === p || q.ko || q.chat || q.mode === 'club' || q.dodge || q.panic > 0) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > .6 && d < 3.4 && (!q.wait || q.pair === p)) {
    const L = 5 + r2() * 6; p.wait = q.wait = L; p.chat = q; q.chat = p; p.chatT = q.chatT = L; p.chatS = r2() < .5 ? 0 : 1; q.chatS = 1 - p.chatS; return; } }
  if (p.mode === 'plaza') for (const f of FLOCK_AT) if (Math.hypot(f[0] - p.x, f[1] - p.z) < 6 && r2() < .6) { p.wait = Math.max(w, 4 + r2() * 3); p.look = Math.atan2(f[0] - p.x, f[1] - p.z); p.feedL = p.look; react(p.A, 'feed', { dur: p.wait }); return; } // meydanda güvercinlere yem
  const k = r2(); if (k < .3) react(p.A, 'phone', { dur: w }); else if (k < .42) react(p.A, 'watch'); else if (k < .55) react(p.A, 'point', { yaw: (r2() - .5) * 1.6 }); else if (k < .62) react(p.A, 'stretch'); else if (k < .7) react(p.A, 'think', { dur: Math.min(w, 2.6) });
}
TICKS.push((dt, t) => {
  if (!inited) return;
  for (const k in GROUPS) groupTick(GROUPS[k], dt);
  for (let i = 0; i < N; i++) {
    const p = P[i]; let moving = true;
    if (p.off) { hide(i); continue; }
    if (p.seat) { seatTick(p, i, dt, t); continue; }
    if (p.ko) { koTick(p, dt); if (p.ko) { const k = p.ko, u = k.up || 0, rx = k.rx * (1 - u), fl = k.land ? Math.sin(k.t * 3) * .15 : Math.sin(k.t * 22) * .7, A = p.Q;
      Object.assign(A, { y: 0, x: 0, rx: 0, ry: 0, rz: 0, sq: 1, hx: k.land ? -.3 : 0, hy: 0, hz: 0, aLx: -2.6 + fl, aLz: .5, aRx: -2.6 - fl, aRz: .5, eL: .3, eR: .3, lLx: .5 + fl, lLz: .3, lRx: -.4 - fl, lRz: .3, blink: k.land ? 1 : 0, eye: k.land ? 1 : 1.4 });
      instPose(i, p, A, p.x, k.y + .3 * Math.abs(Math.sin(rx)), p.z, p.h, rx); p.lx = p.x; p.lz = p.z; continue; } else react(p.A, 'shake', { pri: 1 }); }
    if (CTRL.car && H.v > 3.5) { const dx = p.x - H.x, dz = p.z - H.z; if (dx * dx + dz * dz < 3.2) { knock(p, H.vx * .75 + dx * 2, H.vz * .75 + dz * 2, 3 + H.v * .32, 'car'); continue; } }
    // --- akıl: hızlı gelen arabayı görünce kenara atla (çoğu zaman becerir) ---
    if (p.dcd > 0) p.dcd -= dt;
    if (CTRL.car && H.v > 4 && !p.dodge && !(p.dcd > 0)) { const dx = p.x - H.x, dz = p.z - H.z, d2 = dx * dx + dz * dz; if (d2 < 110 && d2 > 3.2) { const ux = H.vx / H.v, uz = H.vz / H.v, a = dx * ux + dz * uz, l = dx * uz - dz * ux; if (a > 0 && Math.abs(l) < 2.3) { p.dcd = 3; if (rnd() < .8) { const sg = l >= 0 ? 1 : -1; p.dodge = { t: .6, vx: uz * sg * 5.4, vz: -ux * sg * 5.4 }; p.panic = 2.5; react(p.A, 'surprise', { pri: 2 }); if (p.chat) { p.chat.chat = null; p.chat = null; } } } } }
    if (p.dodge) { const k = p.dodge, nx = p.x + k.vx * dt, nz = p.z + k.vz * dt; if (walkable(nx, nz, .2)) { p.x = nx; p.z = nz; } k.t -= dt; p.th = Math.atan2(k.vx, k.vz);
      if (k.t <= 0) { p.dodge = null; if (p.mode === 'seg') { const g = p.sg; p.t = Math.max(g.t0, Math.min(g.t1, (p.x - g.ax) * g.ux + (p.z - g.az) * g.uz)); p.back = 1; } }
      p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 14); const hop = Math.sin(Math.max(0, k.t) / .6 * Math.PI) * .35;
      animate(p, i, dt, t, { post: A => { A.y += hop / p.s; A.lLx = .7; A.lRx = -.5; A.rx -= .15; } }); continue; }
    // trafikte araba onlar için durduysa: yoldan çekil (oyalanma)
    if (p.carNear > 0) { p.carNear -= dt; p.wait = 0; if (p.chat) { p.chat.chat = null; p.chat = null; } if (p.mode === 'seg') { const g = p.sg, lim = (g.w - 1.6) / 2; p.lane = Math.max(-lim, Math.min(lim, p.lane + (p.lane >= 0 ? 1 : -1) * dt * 1.6)); } }
    // oyuncuyu fark et: yakından geçerken bak, bazen el salla; koşarak dibinden geçerse irkil
    if (p.gcd > 0) p.gcd -= dt; if (p.scd > 0) p.scd -= dt;
    { const gx = H.x - p.x, gz = H.z - p.z, g2 = gx * gx + gz * gz;
      if (!CTRL.car && !(p.panic > 0) && !(p.gcd > 0) && g2 < 7.5 && H.v < 2.8) { p.gcd = 22 + rnd() * 25; p.lookP = 1.9; p.wait = Math.max(p.wait, 1.6); if (rnd() < .5) react(p.A, 'wave'); }
      if (!CTRL.car && H.v > 5 && g2 < 4 && !(p.scd > 0)) { p.scd = 10; if (r2() < .45) { react(p.A, r2() < .7 ? 'surprise' : 'shrug'); p.lookP = 1.4; } } }
    const vMul = p.panic > 0 ? 2.7 : 1; if (p.panic > 0) p.panic -= dt;
    if (p.back) { const g = p.sg, bx = g.ax + g.ux * p.t - g.uz * p.lane, bz = g.az + g.uz * p.t + g.ux * p.lane, dx = bx - p.x, dz = bz - p.z, d = Math.hypot(dx, dz); if (d < .3) p.back = 0; else { const st = Math.min(d, p.v * vMul * dt); p.x += dx / d * st; p.z += dz / d * st; p.th = Math.atan2(dx, dz); p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 8);
      animate(p, i, dt, t); continue; } }
    if (p.mode === 'club') { clubTick(p, i, dt, t); continue; }
    if (p.pair && (p.pair.mode !== 'seg' || p.mode !== 'seg' || p.pair.sg !== p.sg || p.ko || p.pair.ko || p.dodge || p.pair.dodge)) unpair(p);
    if (p.pair && !p.lead) { const q = p.pair; p.t = q.t - q.dir * .05; p.dir = q.dir; p.wait = q.wait; p.v = q.v; }
    const wasWaiting = p.wait > 0;
    if (p.wait > 0 && !(p.panic > 0)) { p.wait -= dt; moving = false; if (p.wait <= 0 && p.chat) { p.chat.chat = null; p.chat = null; } }
    else if (p.mode === 'plaza') {
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
      if (d < .5) { if (rnd() < .35) startWait(p, i, 1.5 + rnd() * 3); assign(p); }
      else { p.x += dx / d * p.v * vMul * dt; p.z += dz / d * p.v * vMul * dt; p.th = Math.atan2(dx, dz); }
    } else {
      const g = p.sg; p.t += p.dir * p.v * vMul * dt;
      if (p.t > g.t1 || p.t < g.t0) { maybeReassign(p); if (p.mode !== 'seg' || p.sg !== g) continue; p.dir *= -1; p.t = Math.max(g.t0, Math.min(g.t1, p.t)); if (rnd() < .4) { startWait(p, i, 1.2 + rnd() * 3); p.look = Math.atan2(-g.uz * Math.sign(p.lane || 1), g.ux * Math.sign(p.lane || 1)); } }
      else if (rnd() < dt * .04) { startWait(p, i, 2 + rnd() * 3); p.look = Math.atan2(-g.uz * Math.sign(p.lane || 1) * -1, g.ux * Math.sign(p.lane || 1)); }
      const nx = g.ax + g.ux * p.t - g.uz * p.lane, nz = g.az + g.uz * p.t + g.ux * p.lane; p.x = nx; p.z = nz; p.th = Math.atan2(g.ux * p.dir, g.uz * p.dir);
    }
    if (!moving && p.look !== undefined && p.mode === 'seg') p.th = p.look;
    if (!moving && p.feedL !== undefined) { if (p.A.react && p.A.react.kind === 'feed') p.th = p.feedL; else p.feedL = undefined; }
    let lookYaw, talk = false, listen = false;
    if (p.pair && moving) { const q = p.pair; talk = (Math.floor((t + (p.lead ? 0 : 3.1)) / 3.1) % 2) === 0; listen = !talk; lookYaw = wrap(Math.atan2(q.x - p.x, q.z - p.z) - p.h) * .6; }
    if (p.chat && !moving) { const q = p.chat; p.th = Math.atan2(q.x - p.x, q.z - p.z); talk = (Math.floor((t + p.chatT) / 2.6) % 2) === p.chatS; listen = !talk; if (talk && r2() < dt * .25) react(q.A, r2() < .5 ? 'laugh' : 'nod'); }
    if (p.lookP > 0) { p.lookP -= dt; lookYaw = wrap(Math.atan2(H.x - p.x, H.z - p.z) - p.h); if (!moving && !p.chat) p.th = Math.atan2(H.x - p.x, H.z - p.z); }
    // önden gelen oyuncuya erkenden yol ver (çarpmadan önce)
    if (moving && !CTRL.car) { const ax = H.x - p.x, az = H.z - p.z, fx = Math.sin(p.th), fz = Math.cos(p.th), fa = ax * fx + az * fz, fl = ax * fz - az * fx; if (fa > 0 && fa < 2.6 && Math.abs(fl) < 1) { const sd = fl >= 0 ? -1 : 1; if (p.mode === 'seg') { const g = p.sg, lim = (g.w - 1.6) / 2; p.lane = Math.max(-lim, Math.min(lim, p.lane - sd * p.dir * dt * 1.4)); } else { const nx = p.x + fz * sd * dt * 1.2, nz = p.z - fx * sd * dt * 1.2; if (walkable(nx, nz)) { p.x = nx; p.z = nz; } } } }
    // oyuncuya çarpma: kenara çekil, oyuncuyu da hafif it
    const hx = p.x - H.x, hz = p.z - H.z, hd = Math.hypot(hx, hz);
    if (hd < .85 && hd > 1e-3) { const push = (.85 - hd); p.x += hx / hd * push * .6; p.z += hz / hd * push * .6; { const nx = H.x - hx / hd * push * .4, nz = H.z - hz / hd * push * .4; if (walkable(nx, nz)) { H.x = nx; H.z = nz; } } if (p.mode === 'seg') p.lane = Math.max(-(p.sg.w - 1.6) / 2, Math.min((p.sg.w - 1.6) / 2, p.lane + (p.lane >= 0 ? 1 : -1) * push)); if (push > .15 && !(p.scd > 0)) { p.scd = 4; react(p.A, 'stumble'); } }
    p.h += Math.atan2(Math.sin(p.th - p.h), Math.cos(p.th - p.h)) * Math.min(1, dt * 8);
    animate(p, i, dt, t, { v: moving ? p.v * vMul : 0, talk, listen, look: lookYaw, still: !!p.chat });
  }
  eyeL.instanceMatrix.needsUpdate = eyeR.instanceMatrix.needsUpdate = true;
  for (const m of [torso, head, hair, leg, legR, arm, armR, bag]) m.instanceMatrix.needsUpdate = true;
  if (FORE) FORE[0].instanceMatrix.needsUpdate = FORE[1].instanceMatrix.needsUpdate = true;
});
if (location.search.includes('dbg')) window.__crowd = { P, NW, GROUPS };
