// İlk gece kovalamacası (gerçekçi): kapüşonlu Kordon'dan Alsancak ara sokaklarına kaçar.
// Gerçek kaçış yolu (köşelerde yavaşlar), arkasına kasa / çöp kovası / kafe sandalyesi devirir (fizik),
// yoldaki insanlar şaşırır, kenara kaçar, çarparsan sendelersin, gözden kaybedince yolu gösterirler.
// Oyuncu: nefes (stamina), ağır nefes + ayak sesi, hızlanınca geniş açı + kamera sarsıntısı, tünel görüş.
// Son: yakalarsan boğuşma (yavaş çekim), seni iter, sayfa elinde kalır; yakalayamazsan minibüse atlar, sayfa kapıdan uçar.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, SOLIDS, TICKS, heroReact, camYawNow } from './k.js';
import { newAnim, newPose, stepPose, applyRig, react } from './anim.js';
import { person, townLook, seeded } from './people.js';

const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- kaçış yolu: rıhtım → Kordon'u karşıya geç → ara sokak → Kıbrıs Şehitleri → ara sokak → arka cadde ----------
export const ROUTE = [[-36.5, -124], [-37, -143], [-31, -150], [-12, -150], [44, -150], [50, -156], [50, -244], [56, -250], [99, -250], [105, -256], [105, -280]];
const SEG = []; let LEN = 0;
for (let i = 0; i < ROUTE.length - 1; i++) { const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1], l = Math.hypot(bx - ax, bz - az); SEG.push({ ax, az, dx: (bx - ax) / l, dz: (bz - az) / l, l, s0: LEN }); LEN += l; }
function at(s) { s = clamp(s, 0, LEN - 1e-3); let g = SEG[0]; for (const q of SEG) if (s >= q.s0) g = q; const u = s - g.s0; return { x: g.ax + g.dx * u, z: g.az + g.dz * u, dx: g.dx, dz: g.dz, i: SEG.indexOf(g) }; }
function sOf(x, z) { let best = 0, bd = 1e9; for (const g of SEG) { const u = clamp((x - g.ax) * g.dx + (z - g.az) * g.dz, 0, g.l), px = g.ax + g.dx * u, pz = g.az + g.dz * u, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = g.s0 + u; } } return best; }
const GRAB_S = sOf(50, -200); // bundan sonra yakalanabilir (önce hep sıyrılır)
const VAN_AT = { x: 106.4, z: -285 }; // 'arka' kirlilik kaynağının (105,-300) önünde

// ---------- devrilen eşyalar (basit fizik) ----------
const PROPS = [], CL = [];
const M = { crate: tm(0x2f6fa8), crate2: tm(0x9c7a5a), bin: tm(0x3f6b47), lid: tm(0x2f4f36), chair: tm(0xb0b4ba), table: tm(0xd9d4ca), box: tm(0xb98a5e), fruit: tm(0xe0a23a) };
function prop(kind, x, z, y = 0, ry = 0) {
  let geo, mat, hy;
  if (kind === 'crate') { geo = new THREE.BoxGeometry(.62, .34, .42); mat = Math.random() < .5 ? M.crate : M.crate2; hy = .17; }
  else if (kind === 'fruit') { geo = new THREE.BoxGeometry(.55, .3, .4); mat = M.fruit; hy = .15; }
  else if (kind === 'box') { geo = new THREE.BoxGeometry(.6, .45, .5); mat = M.box; hy = .225; }
  else if (kind === 'bin') { geo = new THREE.CylinderGeometry(.34, .3, 1.05, 12); mat = M.bin; hy = .525; }
  else if (kind === 'table') { geo = new THREE.CylinderGeometry(.38, .38, .05, 14); mat = M.table; hy = .72; }
  else { geo = new THREE.BoxGeometry(.44, .82, .44); mat = M.chair; hy = .41; } // sandalye (basit gövde)
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.position.set(x, y + hy, z); m.rotation.y = ry; m.visible = false; scene.add(m);
  if (kind === 'chair') { m.geometry = chairGeo(); }
  if (kind === 'table') { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .7, 6), M.chair); leg.position.y = -.37; m.add(leg); }
  const p = { m, kind, hy, x0: x, y0: y + hy, z0: z, ry0: ry, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, wy: 0, live: false, rest: true, sol: null };
  PROPS.push(p); return p;
}
function chairGeo() { // oturak + sırt + 4 bacak (tek geometri)
  const parts = [], add = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
  add(.42, .05, .42, 0, .04, 0); add(.42, .42, .04, 0, .25, -.19); for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) add(.04, .43, .04, x, -.2, z);
  const pos = [], idx = []; let o = 0; for (const g of parts) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) pos.push(a[i]); const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + o); o += a.length / 3; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals(); return G;
}
function cluster(x, z, list) { const c = { x, z, s: sOf(x, z), props: [], done: false }; for (const [k, dx, dz, y, r] of list) c.props.push(prop(k, x + dx, z + dz, y || 0, r || 0)); CL.push(c); return c; }
// yolun kenarındaki yığınlar (yol çizgisinden ~1-1.5 m yanda: koşarken eliyle çeker)
cluster(-38.4, -133, [['crate', 0, 0], ['crate', .05, 0, .34, .1], ['crate', -.02, .02, .68, -.08], ['crate', 0, .5], ['crate', .03, .5, .34, .15]]); // balıkçı kasaları
cluster(-10, -148.4, [['bin', 0, 0], ['bin', 1.0, .1], ['box', .5, .7]]); // belediye çöp kovaları
cluster(48.4, -171, [['table', 0, 0], ['chair', -.6, 0, 0, 1.6], ['chair', .6, 0, 0, -1.6]]); // kafe masası
cluster(51.6, -197, [['fruit', 0, 0], ['fruit', 0, 0, .3, .1], ['fruit', 0, .45], ['fruit', .02, .45, .3, -.1], ['fruit', 0, .9]]); // manav kasaları
cluster(48.5, -226, [['chair', 0, 0, 0, 1.4], ['chair', 0, .6, 0, 1.7], ['table', -.1, .3]]);
cluster(101, -248.6, [['box', 0, 0], ['box', .1, 0, .45, .2], ['box', .65, .1], ['bin', 1.4, 0]]); // koliler

function knock(c, hx, hz, hh) { // kapüşonlu yığını arkasına devirir: eşyalar oyuncuya doğru savrulur
  c.done = true; const bx = -Math.sin(hh), bz = -Math.cos(hh); // geriye
  for (const p of c.props) { const sx = p.m.position.x - hx, sz = p.m.position.z - hz, sl = Math.hypot(sx, sz) || 1;
    const k = 1.6 + Math.random() * 2.2; p.vx = bx * k - sx / sl * .8 + (Math.random() - .5) * 1.2; p.vz = bz * k - sz / sl * .8 + (Math.random() - .5) * 1.2; p.vy = 1.2 + Math.random() * 2.4;
    p.wx = (Math.random() - .5) * 9; p.wz = (Math.random() - .5) * 9; p.wy = (Math.random() - .5) * 4; p.live = true; p.rest = false; }
  sfx.crash(c.props.length, c.x, c.z);
}
function propTick(dt) {
  for (const p of PROPS) { if (!p.live || p.rest) continue; const m = p.m;
    p.vy -= 18 * dt; m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt; m.rotation.x += p.wx * dt; m.rotation.z += p.wz * dt; m.rotation.y += p.wy * dt;
    const floor = p.kind === 'bin' || p.kind === 'chair' ? .3 : p.hy * .9;
    if (m.position.y < floor) { m.position.y = floor; if (p.vy < -2.5) sfx.thud(Math.min(1, -p.vy / 8), m.position.x, m.position.z); p.vy = -p.vy * .28; p.vx *= .55; p.vz *= .55; p.wx *= .5; p.wz *= .5; p.wy *= .5;
      if (p.kind === 'bin') { p.wx = 0; p.wz = 0; m.rotation.x = lerp(m.rotation.x, Math.PI / 2, .5); p.wy = (p.vx + p.vz) * .3; } // kova yan yatar, yuvarlanır
      if (Math.abs(p.vy) < .6 && Math.hypot(p.vx, p.vz) < .25) { p.rest = true; p.vy = 0;
        if (p.kind !== 'chair' && p.kind !== 'table') { const q = Math.PI / 2; m.rotation.x = Math.round(m.rotation.x / q) * q; m.rotation.z = Math.round(m.rotation.z / q) * q; m.position.y = p.kind === 'bin' ? .32 : p.hy; }
        if (!p.sol) { p.sol = [m.position.x, m.position.z, p.kind === 'bin' ? .5 : .34]; SOLIDS.push(p.sol); } } }
    if (p.sol) { p.sol[0] = m.position.x; p.sol[1] = m.position.z; }
    // uçan eşya oyuncuya çarparsa sendeler
    if (Math.hypot(p.vx, p.vz) > 1.4 && Math.hypot(m.position.x - H.x, m.position.z - H.z) < .75 && m.position.y < 1.4) { hit(.6, 'Ah!'); p.vx *= -.3; p.vz *= -.3; }
  }
}

// ---------- yoldaki insanlar ----------
const BY = [];
function bystander(seed, x, z, h, o = {}) {
  const rig = person(townLook(seeded(seed), o.look || {})); rig.G.visible = false; scene.add(rig.G);
  const b = { rig, x, z, h, x0: x, z0: z, h0: h, A: newAnim(o.old ? 'old' : 'adult', seed), P: newPose(), s: sOf(x, z), st: 0, dodgeX: 0, dodgeZ: 0, dodge: 0, pointed: false, bumped: 0, act: o.act, sol: [x, z, .32], say: o.say };
  BY.push(b); return b;
}
bystander(311, -35.2, -139, -1.2, { act: 'phone', say: ['Hop! Ne oluyor?!'] });
bystander(312, -14, -152.6, 0, { say: ['Hırsız mı o?! Şuradan döndü!'] });
bystander(313, 46.8, -163, 1.5, { act: 'sip', say: ['Kıbrıs\'tan aşağı koştu!'] });
bystander(314, 52.6, -186, -1.5, { look: { fem: true }, say: ['Ayy! Dikkat etsene!'] });
bystander(315, 47.6, -215, 1.2, { old: true, look: { old: true }, act: 'watch', say: ['Aşağı koştu! Sonra sağa, arka caddeye!'] });
bystander(316, 60, -252.4, 0, { act: 'phone', say: ['Arka caddeye kaçtı!'] });

// ---------- ses (WebAudio sentezi; ayak sesi, nefes, çarpma, yırtılma, minibüs) ----------
let AC = null, OUT = null, NB = null, A = null;
function aud() { if (AC) return true; const c = A && A.ctx && A.ctx(); if (!c || !c[0]) return false; [AC, OUT] = c; NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true; }
function panOf(x, z) { const cy = camYawNow(), rx = Math.cos(cy), rz = -Math.sin(cy), dx = x - H.x, dz = z - H.z, d = Math.hypot(dx, dz) || 1; return clamp((dx * rx + dz * rz) / d, -1, 1) * .8; }
function chain(src, nodes) { let n = src; for (const x of nodes) { n.connect(x); n = x; } n.connect(OUT); }
function noise(t0, d, f, q, g, o = {}) { if (!aud()) return; const t = AC.currentTime + t0, s = AC.createBufferSource(); s.buffer = NB; s.playbackRate.value = o.rate || 1;
  const fl = AC.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t + d); fl.Q.value = q;
  const v = AC.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + (o.att || .006)); v.gain.exponentialRampToValueAtTime(.0005, t + d);
  const nodes = [fl, v]; if (o.pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = o.pan; nodes.push(p); }
  chain(s, nodes); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
function osc(t0, d, f, g, type = 'sine', f2, pan) { if (!aud()) return; const t = AC.currentTime + t0, o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .008); v.gain.exponentialRampToValueAtTime(.0005, t + d); const nodes = [v]; if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; nodes.push(p); } chain(o, nodes); o.start(t); o.stop(t + d + .05); }
const sfx = {
  step(g, pan = 0, soft) { noise(0, .06, soft ? 700 : 1100, 1.1, g * .7, { pan }); osc(0, .07, 95, g * .55, 'sine', 48, pan); noise(.01, .05, 3400, 1.5, g * .12, { pan }); }, // taş zemin: tok + kum hışırtısı
  breath(inh, g) { noise(0, inh ? .34 : .28, inh ? 1700 : 950, inh ? 1.4 : .9, g, { att: inh ? .12 : .03, f2: inh ? 2300 : 700 }); },
  crash(n, x, z) { const pan = panOf(x, z); for (let i = 0; i < Math.min(6, n + 1); i++) { const t = i * .05 + Math.random() * .04; noise(t, .25, 520 + Math.random() * 400, .8, .22, { type: 'lowpass', pan }); osc(t, .12, 170 + Math.random() * 160, .1, 'triangle', 90, pan); } },
  thud(k, x, z) { const pan = panOf(x, z); noise(0, .16, 380, .9, .12 * k, { type: 'lowpass', pan }); osc(0, .1, 130 + Math.random() * 90, .08 * k, 'triangle', 70, pan); },
  rip() { noise(0, .42, 4200, 2.5, .2, { f2: 1600, rate: 1.3 }); noise(.05, .3, 2600, 3, .12, { f2: 900 }); },
  grunt() { osc(0, .22, 160, .07, 'sawtooth', 110); noise(0, .2, 900, 1, .06); },
  whiff() { noise(0, .22, 1200, 1.2, .12, { f2: 400 }); },
  slam(x, z) { const pan = panOf(x, z); noise(0, .3, 260, 1, .3, { type: 'lowpass', pan }); osc(0, .2, 90, .2, 'sine', 45, pan); },
  screech(x, z) { const pan = panOf(x, z); noise(0, 1.1, 2900, 9, .09, { f2: 2300, pan, att: .05 }); noise(0, 1.4, 180, .7, .25, { type: 'lowpass', pan, att: .1 }); osc(0, 1.8, 48, .12, 'sawtooth', 120, pan); },
};
let engine = null; // minibüs rölanti
function engineOn() { if (!aud() || engine) return; const o = AC.createOscillator(), f = AC.createBiquadFilter(), v = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null; o.type = 'sawtooth'; o.frequency.value = 38; f.type = 'lowpass'; f.frequency.value = 220; v.gain.value = 0; o.connect(f).connect(v); if (p) { v.connect(p); p.connect(OUT); } else v.connect(OUT); o.start(); engine = { o, f, v, p }; }
function engineTick(x, z, rev) { if (!engine) return; const d = Math.hypot(x - H.x, z - H.z), t = AC.currentTime; engine.v.gain.setTargetAtTime(clamp(.09 / (1 + d * .05), 0, .09) * (rev ? 1.6 : 1), t, .1); engine.o.frequency.setTargetAtTime(rev ? 70 + rev * 40 : 38, t, .2); if (engine.p) engine.p.pan.setTargetAtTime(panOf(x, z), t, .1); }
function engineOff() { if (!engine) return; const e = engine; engine = null; e.v.gain.setTargetAtTime(0, AC.currentTime, .5); setTimeout(() => e.o.stop(), 2500); }

// ---------- ekran: tünel görüş (nefes azalınca kararır), sarsıntı ----------
const css = document.createElement('style'); css.textContent = `#chaseV{position:fixed;inset:0;z-index:8;pointer-events:none;opacity:0;background:radial-gradient(ellipse 75% 70% at 50% 52%,transparent 45%,rgba(4,4,8,.55) 78%,rgba(2,2,4,.92) 100%);transition:opacity .25s}
#chaseV.hit{background:radial-gradient(ellipse 75% 70% at 50% 52%,transparent 40%,rgba(60,6,4,.5) 78%,rgba(30,2,2,.9) 100%)}
body.chase #hud>*:not(#stick):not(#say),body.chase #actBtn,body.chase #proEye{opacity:0!important;pointer-events:none!important;transition:opacity .6s}`;
document.head.appendChild(css);
const vig = document.createElement('div'); vig.id = 'chaseV'; document.body.appendChild(vig);

// ---------- durum ----------
const C = { on: false, s: 0, v: 0, lat: 0, latT: 0, adr: 1, stam: 1, tired: false, stumble: 0, shake: 0, fov: 0, look: 0, jukes: 0, end: null, t: 0, grab: 0, vanV: 0, stepAcc: 0, hstepAcc: 0, brT: 0, brIn: false, after: 0, wait: 0, lostT: 0, pointT: 0 };
let O = null; // prologue'dan: hood, van, haz, stride, place, onEnd
const camOff = new THREE.Vector3();
function hit(k, line) { if (C.stumble > 0) return; C.stumble = .55 * k + .2; C.shake = Math.max(C.shake, .5 + k * .5); heroReact('stumble', { pri: 3 }); vig.classList.add('hit'); setTimeout(() => vig.classList.remove('hit'), 350); sfx.grunt(); H.vx *= .3; H.vz *= .3; if (line && A) A.talk('Sen', [line]); }

export function startChase(api, o) {
  A = api; O = o; Object.assign(C, { on: true, s: sOf(o.hood.x, o.hood.z), v: 3, lat: 0, latT: 0, adr: 1, stam: 1, tired: false, stumble: 0, shake: .6, fov: 0, jukes: 0, juke: 0, end: null, t: 0, grab: 0, vanV: 0, after: 0, wait: 0, lostT: 0, pointT: 0 });
  for (const c of CL) for (const p of c.props) p.m.visible = true;
  for (const b of BY) { b.rig.G.visible = true; b.x = b.x0; b.z = b.z0; b.h = b.h0; b.pointed = false; b.dodge = 0; if (!SOLIDS.includes(b.sol)) SOLIDS.push(b.sol); }
  document.body.classList.add('chase');
  CTRL.runV = runV; CTRL.accK = 5.2; CTRL.camFollow = 2.8; CTRL.zoom = .86; CTRL.camOff = camOff;
  O.van.G.visible = false; O.haz.visible = false;
}
export function setupChaseWorld(on) { for (const c of CL) for (const p of c.props) p.m.visible = on; for (const b of BY) b.rig.G.visible = on; if (!on) for (const p of PROPS) if (p.sol) { const i = SOLIDS.indexOf(p.sol); if (i >= 0) SOLIDS.splice(i, 1); p.sol = null; } if (!on) for (const b of BY) { const i = SOLIDS.indexOf(b.sol); if (i >= 0) SOLIDS.splice(i, 1); } }
function runV(run) { // oyuncunun koşu hızı: normalde tempolu koşu, Shift / tam itilmiş joystick = depar (nefes harcar)
  if (C.grab > 0) return 0;
  if (C.stumble > 0) return 1.6;
  if (C.tired) return 5.5;
  return run && C.stam > 0 ? 7.3 : 6.1;
}
function endChase() { C.on = false; CTRL.runV = null; CTRL.accK = null; CTRL.camFollow = null; CTRL.zoom = null; CTRL.timeK = null; document.body.classList.remove('chase'); }

// ---------- tik ----------
TICKS.push((dt, t) => {
  propTick(dt);
  if (!O) return;
  const hood = O.hood;
  for (const b of BY) if (b.rig.G.visible) byTick(b, dt, t, hood);
  // minibüs sonu
  if (C.end === 'van' || C.end === 'grab') vanTick(dt);
  if (C.after > 0) { C.after -= dt; camOff.multiplyScalar(Math.exp(-dt * 4)); breathTick(dt, Math.max(0, C.after / 9)); C.fov *= Math.exp(-dt * 2); CTRL.fovAdd = C.fov; vig.style.opacity = (Math.max(0, C.after / 9) * .5).toFixed(2); if (C.after <= 0) { CTRL.fovAdd = 0; CTRL.camOff = null; vig.style.opacity = 0; } }
  if (!C.on) return;
  C.t += dt;
  // --- oyuncu: nefes / sendeleme / kamera ---
  const sprint = H.v > 6.6;
  if (sprint) C.stam = Math.max(0, C.stam - dt / 9); else C.stam = Math.min(1, C.stam + dt * (H.v < 3 ? .35 : .2));
  if (C.stam <= 0) C.tired = true; else if (C.tired && C.stam > .35) C.tired = false;
  if (C.stumble > 0) C.stumble -= dt;
  const sp = clamp(H.v / 7.3, 0, 1);
  C.fov = lerp(C.fov, sp * 8 + (sprint ? 2 : 0), 1 - Math.exp(-dt * 3)); CTRL.fovAdd = C.fov;
  C.shake = Math.max(0, C.shake - dt * 1.6);
  const bob = sp * .06, sh = C.shake * .22 + sp * .015;
  camOff.set((Math.random() - .5) * sh + Math.sin(C.t * 5.7) * bob * .6, Math.abs(Math.sin(C.t * 11.4 * sp + .1)) * bob - bob * .5 + (Math.random() - .5) * sh, (Math.random() - .5) * sh);
  vig.style.opacity = clamp(.12 + (1 - C.stam) * .55 + (C.tired ? .15 : 0) + (C.stumble > 0 ? .3 : 0), 0, .9).toFixed(2);
  // ayak sesleri (oyuncu): adım boyu ~1.9 m koşarken
  C.stepAcc += H.v * dt; const stride = H.v > 4.5 ? 1.9 : 1.2; if (C.stepAcc > stride) { C.stepAcc -= stride; sfx.step(.16 + sp * .12, (Math.random() - .5) * .2); }
  breathTick(dt, clamp((1 - C.stam) * .8 + sp * .35, 0, 1));
  // --- kapüşonlu: yol üzerinde koşu modeli ---
  const d = Math.hypot(H.x - hood.x, H.z - hood.z), hs = sOf(H.x, H.z);
  const here = at(C.s), ahead = at(C.s + 4.5); const turn = Math.abs(wrapA(Math.atan2(ahead.dx, ahead.dz) - Math.atan2(here.dx, here.dz)));
  let vt = (C.s > GRAB_S ? 6.05 : 6.5) * (1 - Math.min(.34, turn * .3)); // son bölümde o da yoruldu
  if (d < 4.5 && C.adr > 0) { vt += 1.1; C.adr = Math.max(0, C.adr - dt * .3); } else C.adr = Math.min(1, C.adr + dt * .1);
  // gizli lastik bant: çok açılırsa yorulur (yavaşlar, durup nefeslenir), oyuncu her zaman yetişebilir
  const gap = hs < C.s ? d : -d; // oyuncu arkadaysa pozitif
  if (gap > 13) vt -= 1.1; if (gap > 20) vt -= 1.5;
  if (gap > 30) { C.wait = Math.min(C.wait + dt, 99); vt = C.wait < 5 ? 0 : 3.5; } else C.wait = 0;
  if (C.end === 'grab') vt = 7.4; // kurtuldu, minibüse koşuyor
  C.v = lerp(C.v, vt, 1 - Math.exp(-dt * (vt < C.v ? 4 : 2.2))); C.s = Math.min(LEN, C.s + C.v * dt);
  // sıyrılma (juke): yakınlaşınca yana kırar, öne atılır
  C.lat = lerp(C.lat, C.latT, 1 - Math.exp(-dt * 7)); C.latT *= Math.exp(-dt * .9);
  if (d < 1.7 && C.s < GRAB_S && C.end === null && C.juke <= 0) { C.juke = 1.4; C.jukes++; C.latT = (C.jukes % 2 ? 1 : -1) * 1.5; C.adr = 1; C.v += 1.2; sfx.whiff(); C.fov += 4; if (hood.A) react(hood.A, 'lookback', { dur: .8, pri: 2 }); }
  C.juke = (C.juke || 0) - dt;
  const p = at(C.s), nx = -p.dz, nz = p.dx; let x = p.x + nx * C.lat, z = p.z + nz * C.lat;
  for (const [sx, sz, r] of SOLIDS) { if (r > 3) continue; const dx = x - sx, dz = z - sz, L = Math.hypot(dx, dz), R = r + .3; if (L < R && L > 1e-4) { x = sx + dx / L * R; z = sz + dz / L * R; } }
  const vx = (x - hood.x) / Math.max(dt, 1e-3), vz = (z - hood.z) / Math.max(dt, 1e-3);
  hood.x = x; hood.z = z; if (Math.hypot(vx, vz) > .5) { const th = Math.atan2(vx, vz), dh = wrapA(th - hood.h); hood.h += dh * (1 - Math.exp(-dt * 10)); C.look = lerp(C.look, clamp(dh / Math.max(dt, 1e-3) * .02, -.3, .3), .2); }
  else if (C.wait > 0) hood.h += wrapA(Math.atan2(H.x - hood.x, H.z - hood.z) - hood.h) * (1 - Math.exp(-dt * 3)); // durdu: dönüp sana bakar, nefes nefese
  if (hood.A && !hood.A.react && C.v > 2 && Math.random() < dt * (d < 6 ? .6 : .25)) react(hood.A, 'lookback', { dur: 1.1 });
  O.stride(hood, C.v, dt, C.wait > 0 && C.v < .5 ? { post: P => { P.rx += .45; P.aLx = P.aRx = -.5; P.eL = P.eR = .2; P.y -= .08; } } : null); O.place(hood);
  hood.G.rotation.z = -C.look; // dönüşlerde içe yatar
  C.hstepAcc += C.v * dt; if (C.hstepAcc > 1.9) { C.hstepAcc -= 1.9; sfx.step(clamp(.22 / (1 + d * .09), 0, .2), panOf(hood.x, hood.z), true); }
  // yığınları devir
  for (const c of CL) if (!c.done && C.s > c.s - .4 && C.s < c.s + 3 && hs < c.s - 2) { knock(c, hood.x, hood.z, hood.h); if (hood.A) react(hood.A, 'point', { dur: .5, yaw: -.8, pri: 2 }); }
  // gözden kaybetme: uzaktaysa yoldaki biri yolu gösterir
  if (d > 16) C.lostT += dt; else C.lostT = 0;
  // minibüs yerine gelir
  if (C.s > sOf(80, -250) && !O.van.G.visible) { O.van.x = VAN_AT.x; O.van.z = VAN_AT.z; O.van.G.position.set(VAN_AT.x, 0, VAN_AT.z); O.van.G.rotation.y = Math.PI; O.van.G.visible = O.haz.visible = true; engineOn(); C.vanV = 0; }
  if (O.van.G.visible) { O.haz.position.set(O.van.x, 2.3, O.van.z + 2.4); engineTick(O.van.x, O.van.z, 0); }
  // yakalama (son bölüm): boğuşma, yavaş çekim, seni iter; sayfa elinde kalır
  if (C.end === null && C.s >= GRAB_S && d < 1.45 && H.v > 2.5 && C.stumble <= 0) grab();
  if (C.grab > 0) { C.grab -= dt / (CTRL.timeK || 1); if (C.grab <= 0) shove(); }
  // minibüse ulaştı
  if (C.s >= LEN - .05 && C.end !== 'vanGo') reachVan();
});
function breathTick(dt, ex) { C.brT -= dt; if (C.brT <= 0 && ex > .08) { C.brIn = !C.brIn; C.brT = (C.brIn ? .42 : .36) * (1.3 - ex * .6); sfx.breath(C.brIn, .025 + ex * .07); } }
function byTick(b, dt, t, hood) {
  const dH = Math.hypot(hood.x - b.x, hood.z - b.z), dP = Math.hypot(H.x - b.x, H.z - b.z);
  // kapüşonlu yaklaşınca: şaşırır, yoldan çekilir
  if (C.on && dH < 4.5 && b.dodge === 0) { b.dodge = .6; const p = at(b.s), nx = -p.dz, nz = p.dx, side = (b.x - p.x) * nx + (b.z - p.z) * nz >= 0 ? 1 : -1; b.dodgeX = nx * side * 1.3; b.dodgeZ = nz * side * 1.3; react(b.A, 'surprise', { pri: 3 }); }
  let v = 0; if (b.dodge > 0) { const k = Math.min(dt, b.dodge); b.x += b.dodgeX / .6 * k; b.z += b.dodgeZ / .6 * k; b.dodge -= k; v = 2.2; if (b.dodge <= 0) b.dodge = -1; }
  const watch = C.on && (dH < 18 || dP < 10) ? Math.atan2((dH < dP ? hood.x : H.x) - b.x, (dH < dP ? hood.z : H.z) - b.z) : b.h0;
  b.h += wrapA(watch - b.h) * (1 - Math.exp(-dt * 5));
  // oyuncu çarparsa: ikisi de sendeler
  b.bumped -= dt; if (C.on && dP < .95 && H.v > 3.8 && b.bumped <= 0) { b.bumped = 2; react(b.A, 'stumble', { pri: 3 }); hit(.8); if (A && b.say) A.talk('Yoldan geçen', ['Hoop! Gözün nereye bakıyor?!'], { x: b.x, z: b.z, y: 2.3 }); }
  // kapüşonlu geçti, sen gerideysen: yolu gösterir
  if (C.on && !b.pointed && dH > 7 && C.s > b.s + 6 && dP < 13 && Math.hypot(H.x - hood.x, H.z - hood.z) > 11 && C.t - C.pointT > 4) {
    b.pointed = true; C.pointT = C.t; const yaw = wrapA(Math.atan2(hood.x - b.x, hood.z - b.z) - b.h); react(b.A, 'point', { pri: 3, yaw: clamp(yaw, -1.2, 1.2), dur: 2.2 }); if (A && b.say) A.talk('Yoldan geçen', [b.say[0]], { x: b.x, z: b.z, y: 2.3 }); }
  if (!b.A.react && b.act && Math.random() < dt * .12) react(b.A, b.act);
  b.sol[0] = b.x; b.sol[1] = b.z;
  stepPose(b.A, b.P, dt, t, { v, still: v === 0 }); applyRig(b.rig, b.P); b.rig.G.position.set(b.x, 0, b.z); b.rig.G.rotation.y = b.h;
}
function grab() {
  C.end = 'grab'; C.grab = .75; CTRL.timeK = .3; CTRL.lock = true; const hood = O.hood;
  H.h = Math.atan2(hood.x - H.x, hood.z - H.z); heroReact('point', { pri: 3, yaw: 0, dur: .9 }); if (hood.A) react(hood.A, 'stumble', { pri: 3 });
  sfx.rip(); sfx.grunt(); C.shake = 1; C.fov += 6; if (A) A.talk('Kapüşonlu', ['Bırak!']);
}
function shove() {
  CTRL.timeK = null; const hood = O.hood, dx = H.x - hood.x, dz = H.z - hood.z, l = Math.hypot(dx, dz) || 1;
  H.vx = dx / l * 6; H.vz = dz / l * 6; C.stumble = 1.1; C.shake = 1.2; heroReact('stumble', { pri: 3, dur: 1 }); sfx.grunt(); sfx.thud(1, H.x, H.z); CTRL.lock = false;
  if (A) A.talk('Kapüşonlu', ['Karışma bu işe!'], () => hood.G.visible ? { x: hood.x, z: hood.z, y: 2.3 } : null);
  C.on = false; C.after = 9; endChaseKeepHood();
  O.onEnd('grab', H.x, H.z);
}
function endChaseKeepHood() { // kontrol oyuncuya döner; kapüşonlu minibüse koşmaya devam eder (vanTick)
  CTRL.runV = null; CTRL.accK = null; CTRL.camFollow = null; CTRL.zoom = null; document.body.classList.remove('chase'); }
function vanTick(dt) {
  const hood = O.hood, van = O.van;
  if (C.end === 'grab' && hood.G.visible) { // boğuşmadan sonra minibüse koşar
    C.s = Math.min(LEN, C.s + 7.2 * dt); const p = at(C.s); hood.h = Math.atan2(p.dx, p.dz); hood.x = p.x; hood.z = p.z; O.stride(hood, 7.2, dt); O.place(hood);
    if (!van.G.visible) { van.x = VAN_AT.x; van.z = VAN_AT.z; van.G.position.set(van.x, 0, van.z); van.G.rotation.y = Math.PI; van.G.visible = O.haz.visible = true; engineOn(); }
    if (C.s >= LEN - .05) reachVan(); }
  if (C.end === 'vanGo' && van.G.visible) { C.vanV = Math.min(17, C.vanV + dt * 7); van.z -= C.vanV * dt; van.G.position.z = van.z; O.haz.position.set(van.x, 2.3, van.z + 2.4); engineTick(van.x, van.z, Math.min(1, C.vanV / 10));
    if (van.z < -420) { van.G.visible = O.haz.visible = false; engineOff(); } }
  if (van.G.visible && C.end !== 'vanGo') engineTick(van.x, van.z, 0);
}
function reachVan() {
  const hood = O.hood, van = O.van, was = C.end; C.end = 'vanGo';
  setTimeout(() => { hood.G.visible = false; hood.G.rotation.z = 0; sfx.slam(van.x, van.z); }, 150);
  setTimeout(() => { sfx.screech(van.x, van.z); }, 500);
  if (was !== 'grab') { C.on = false; C.after = 9; endChase(); O.onEnd('van', van.x - 1.6, van.z + 3.4); } // sayfa kapıdan uçar
}
export function chaseDone() { endChase(); engineOff(); setupChaseWorld(false); O = null; }
if (/[?&]dbg/.test(location.search)) window.__chase = { C, ROUTE, LEN, at, sOf, CL, BY, PROPS, GRAB_S };
