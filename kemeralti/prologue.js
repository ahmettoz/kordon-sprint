// İlk gece (prolog, CLOCK.day 0): 23:00, rıhtım. Boş tekne → farları sönük minibüsü gizlice izle (fenerin ışığına girme)
// → fotoğraf çek → flaş fark edilir, kapüşonlu kaçar → Kordon boyunca kovalamaca → yırtık defter sayfası → eve git, uyu.
// Ertesi sabah (1. gün) taze başlangıç: kuş sesleri, parlak sabah. Silah yok.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, hero, CTRL, TICKS, SOLIDS, inkHull, $ } from './k.js';
import { newAnim, newPose, stepPose, applyRig, react } from './anim.js';
import { HOOKS } from './minigames.js';
import { CLOCK } from './tod.js';
import { HOME, onNewDay } from './home.js';
import { addCar } from './cars.js';
import { addEvidence } from './dava.js';
import { MODE } from './mode.js';

const Q = location.search, SKIP = /[?&]dbg/.test(Q) && !/[?&]pro\b/.test(Q);
export const PRO = { on: false, step: 0 };
window.__proOn = () => PRO.on;
// yeni oyuncu (kayıtlı gün yok) → 0. gün gecesinden başla
if (MODE.exp && !SKIP && localStorage.getItem('km-day') === null && !localStorage.getItem('km-pro')) { CLOCK.day = 0; CLOCK.h = 23.15; }
let A = null;

// ---------- sahne: minibüs, hortum, flaşör, kasalar ----------
const VAN = { x: -28.6, z: -118 };
const van = addCar(VAN.x, VAN.z, Math.PI, { type: 'van', col: 0x3a3d44, display: true }); van.G.visible = false;
const hose = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, VAN.x - -44.8 - 1.6, 6).rotateZ(Math.PI / 2), tm(0x2b2a26)); hose.position.set((VAN.x - 44.8) / 2 - .8, .16, VAN.z + 1.6); hose.visible = false; scene.add(hose);
const haz = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa62b })); haz.position.set(VAN.x, 2.3, VAN.z + 2.4); haz.visible = false; scene.add(haz);
const CRATES = [{ x: -35.6, z: -109.4 }, { x: -41.2, z: -111.2 }];
const crateG = new THREE.Group(); scene.add(crateG); crateG.visible = false;
for (const c of CRATES) for (const [dx, dy, dz, s] of [[0, .45, 0, .9], [.75, .45, .1, .9], [.35, 1.3, .05, .8]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), tm(0x9c7a5a)); m.position.set(c.x + dx - .35, dy, c.z + dz); m.rotation.y = dx * .3; crateG.add(m); }
inkHull(crateG, .03);

// ---------- figürler: bekçi (fenerli) + kapüşonlu ----------
function figure(shirt, hood) {
  const G = new THREE.Group(), B = new THREE.Group(); G.add(B); scene.add(G); G.visible = false;
  const m = (g, c, x, y, z, p = B) => { const o = new THREE.Mesh(g, tm(c)); o.position.set(x, y, z); p.add(o); return o; };
  m(new THREE.CapsuleGeometry(.3, .45, 4, 8), shirt, 0, 1.05, 0); m(new THREE.SphereGeometry(.27, 12, 10), 0xd9b08c, 0, 1.64, 0);
  if (hood) m(new THREE.SphereGeometry(.31, 12, 8, 0, 6.3, 0, 1.9), shirt, 0, 1.66, -.03); else m(new THREE.CylinderGeometry(.3, .3, .1, 12), 0x1f2329, 0, 1.86, 0);
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .13, .72, 0); B.add(p); m(new THREE.CapsuleGeometry(.1, .5, 3, 6), 0x23272e, 0, -.36, 0, p); return p; });
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .38, 1.3, 0); B.add(p); m(new THREE.CapsuleGeometry(.08, .42, 3, 6), shirt, 0, -.3, 0, p); return p; });
  inkHull(G, .03); return { G, B, legs, arms, x: 0, z: 0, h: 0, ph: 0 };
}
// yürüyüş/koşu anim.js ile (ağırlık, diz, kol); o.post ile özel kol pozu (fener, hortum)
function stride(F, v, dt, o) { if (!F.A) { F.A = newAnim(F.hood ? 'young' : 'adult', F.hood ? 78 : 77); F.Q = newPose(); }
  const A = stepPose(F.A, F.Q, dt, performance.now() / 1000, { v, run: F.hood && v > 4 ? 1 : undefined, lookYaw: o && o.look, still: true }); if (o && o.post) o.post(A);
  applyRig(F.rig || { G: F.G, body: F.B, armL: F.arms[0], armR: F.arms[1], legL: F.legs[0], legR: F.legs[1] }, A); }
const torch = A => { A.aRx = Math.min(A.aRx, -1.05); A.aRz = .05; A.eR = .35; }; // bekçi feneri önüne tutar
function place(F) { F.G.position.set(F.x, 0, F.z); F.G.rotation.y = F.h; }
const guard = figure(0x2f3b45, false), hood = figure(0x4a3a5a, true); hood.hood = true;
// fener: ışık konisi (zeminde) + gerçek spot ışık (yüklemede eklenir, gölge yok)
const CONE_L = 8.5, CONE_A = .5;
const coneG = new THREE.CircleGeometry(CONE_L, 18, -CONE_A, CONE_A * 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
const cone = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending })); cone.position.y = .04; cone.visible = false; scene.add(cone);
const spot = new THREE.SpotLight(0xffe2a0, 0, 14, CONE_A, .5, 1.2); scene.add(spot, spot.target);

// ---------- arayüz ----------
const css = document.createElement('style'); css.textContent = `
#proEye{position:fixed;left:50%;top:calc(max(14px,env(safe-area-inset-top)) + 58px);transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:8px;height:34px;padding:0 14px;border-radius:999px;background:rgba(20,22,28,.82);color:#fff;font:600 12px "Geist Mono",monospace;letter-spacing:.1em;overflow:hidden;pointer-events:none}
#proEye i{position:absolute;left:0;top:0;bottom:0;background:#ff3b30;opacity:.55;width:0}#proEye span{position:relative}
#proEye.warn{background:rgba(120,20,16,.9)}
#flash{position:fixed;inset:0;z-index:30;background:#fff;opacity:0;pointer-events:none;transition:opacity .5s}#flash.on{opacity:1;transition:none}
#fade{position:fixed;inset:0;z-index:29;background:#05060a;opacity:0;pointer-events:none;transition:opacity .5s}#fade.on{opacity:1}
#proCard{position:fixed;inset:0;display:grid;place-items:center;z-index:16;pointer-events:none;opacity:0;transition:opacity 1s}#proCard.on{opacity:1}
#proCard div{text-align:center;color:#fff}#proCard small{display:block;font:500 12px "Geist Mono",monospace;letter-spacing:.16em;opacity:.8;margin-bottom:12px}#proCard b{font:500 clamp(34px,7vw,72px)/1 Geist,Arial;letter-spacing:-.02em;text-shadow:0 4px 30px rgba(0,0,0,.5)}
#tornCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(1.5deg);width:min(380px,calc(100vw - 40px));z-index:22;background:#f4ead0;color:#2a2420;padding:22px 22px 18px 38px;font:500 16px/1.5 Geist,Arial;box-shadow:0 20px 60px rgba(0,0,0,.5);clip-path:polygon(0 3%,8% 0,20% 2%,33% 0,47% 3%,60% 0,74% 2%,88% 0,100% 2%,100% 100%,0 100%)}
#tornCard small{display:block;font:500 11px "Geist Mono",monospace;letter-spacing:.12em;color:#9c4a3a;margin-bottom:10px}#tornCard em{font-style:normal;background:#ffe08a}
#tornCard button{display:block;margin:14px 0 0 auto;border:0;border-radius:999px;background:#ff5b1f;color:#fff;font:600 14px Geist,Arial;padding:10px 20px;cursor:pointer}
@media (prefers-reduced-motion:reduce){#flash.on{opacity:.4}}`;
document.head.appendChild(css);
const eye = document.createElement('div'); eye.id = 'proEye'; eye.hidden = true; eye.innerHTML = '<i></i><span>GİZLİSİN</span>'; document.body.appendChild(eye);
const flash = document.createElement('div'); flash.id = 'flash'; document.body.appendChild(flash);
const fade = document.createElement('div'); fade.id = 'fade'; document.body.appendChild(fade);
const pcard = document.createElement('div'); pcard.id = 'proCard'; document.body.appendChild(pcard);
const torn = document.createElement('div'); torn.id = 'tornCard'; torn.hidden = true; document.body.appendChild(torn);
const eyeSet = (txt, k, warn) => { eye.lastChild.textContent = txt; eye.firstChild.style.width = Math.round(k * 100) + '%'; eye.classList.toggle('warn', !!warn); };
function titleCard(top, big, ms = 3200) { pcard.innerHTML = `<div><small>${top}</small><b>${big}</b></div>`; pcard.classList.add('on'); setTimeout(() => pcard.classList.remove('on'), ms); }

// ---------- ses: gerilim nabzı, uzak siren ----------
let pulseT = 0, sirenT = 8;
function sfxTick(dt) {
  if (!A) return; const fast = PRO.step === 4; pulseT -= dt;
  if (pulseT <= 0 && PRO.step >= 1 && PRO.step <= 4) { pulseT = fast ? .34 : .9; A.tone(55, 0, .22, 'sine', fast ? .16 : .1, 40); if (fast) A.tone(110, .17, .1, 'triangle', .04); }
  sirenT -= dt; if (sirenT <= 0 && PRO.step <= 4) { sirenT = 22 + Math.random() * 10; for (let i = 0; i < 4; i++) { A.tone(620, i * .9, .45, 'sine', .018, 820); A.tone(820, i * .9 + .45, .45, 'sine', .018, 620); } }
}

// ---------- adımlar ----------
// 0 tekneye bak · 1 minibüse sız · 2 (yakalandı, geri) · 3 flaş sahnesi · 4 kovalamaca · 5 sayfa · 6 eve git · 7 bitti
const BOAT = { x: -43.4, z: -72 }, PHOTO = { x: -35.8, z: -107.2 }, CHECK = { x: -40.2, z: -93, h: Math.PI };
const PATH = [[-39.5, -128], [-40, -170], [-37.5, -212], [-40, -258], [-39, -300], [-34, -343], [-20, -345.5], [4, -345.5], [34, -345.5]];
let seen = 0, patrol = 0, patrolDir = 1, pause = 0, run = { i: 0, far: 0, caught: false, dist: 0 }, vanFlee = false;
window.__proGoal = () => {
  if (!PRO.on) return null;
  switch (PRO.step) {
    case 0: return { x: BOAT.x, z: BOAT.z, txt: 'Necati Amca\'nın teknesine bak', k: 'pro' };
    case 1: return { x: PHOTO.x, z: PHOTO.z, txt: 'Kasaların arkasına sız, minibüsü fotoğrafla', k: 'pro' };
    case 4: return { x: hood.x, z: hood.z, txt: 'Kapüşonluyu yakala!', k: 'pro' };
    case 5: return { x: run.px, z: run.pz, txt: 'Düşürdüğü kâğıdı al', k: 'pro' };
    case 6: return { x: HOME.sx, z: HOME.z, txt: 'Eve dön, kapıda E\'yi basılı tutup uyu', k: 'home' };
    default: return null;
  }
};
function inCone(px, pz) { // bekçinin fener konisinde mi? kasa arkasındaysa görmez
  const dx = px - guard.x, dz = pz - guard.z, d = Math.hypot(dx, dz); if (d > CONE_L) return false;
  const fx = Math.sin(guard.h), fz = Math.cos(guard.h); if ((dx * fx + dz * fz) / d < Math.cos(CONE_A)) return false;
  for (const c of CRATES) { const cx = c.x - guard.x, cz = c.z - guard.z, t = Math.max(0, Math.min(1, (cx * dx + cz * dz) / (d * d))); if (Math.hypot(cx - dx * t, cz - dz * t) < 1.05 && t < .97) return false; }
  return true;
}
function setupStealth() {
  van.G.visible = hose.visible = haz.visible = crateG.visible = true; guard.G.visible = hood.G.visible = cone.visible = true;
  guard.x = -39.2; guard.z = -124; guard.h = Math.PI; patrol = 0; patrolDir = 1; pause = 0; seen = 0;
  hood.x = VAN.x - 2.6; hood.z = VAN.z + 1.8; hood.h = -Math.PI / 2; place(hood); place(guard);
  for (const c of CRATES) SOLIDS.push([c.x, c.z, 1]);
}
function caught() {
  if (guard.A) react(guard.A, 'point', { pri: 3, yaw: 0 }); PRO.step = 2; A.talk('Bekçi', ['Hey! Kim var orada?!'], { x: guard.x, z: guard.z, y: 2.3 }); A.tone(180, 0, .4, 'sawtooth', .08, 90); fade.classList.add('on'); CTRL.lock = true;
  setTimeout(() => { H.x = CHECK.x; H.z = CHECK.z; H.h = CHECK.h; H.vx = H.vz = 0; guard.x = -39.2; guard.z = -126; guard.h = Math.PI; patrol = 0; patrolDir = 1; pause = 1.5; seen = 0;
    fade.classList.remove('on'); CTRL.lock = false; PRO.step = 1; A.talk('İç ses', ['Az kalsın... Fenerin ışığına girme. Kasaların arkasından git, o arkasını dönünce ilerle.']); }, 1300);
}
function snapPhoto() {
  if (PRO.step !== 1) return; PRO.step = 3; if (hood.A) react(hood.A, 'surprise', { pri: 3 }); if (guard.A) react(guard.A, 'surprise', { pri: 3 }); flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 60);
  A.tone(2400, 0, .05, 'square', .06); A.tone(900, .05, .12, 'triangle', .05);
  addEvidence('pro-van', 'FOTO', 'Gece minibüsü', 'Plakasız minibüs, hortumla denize bir şey boşaltıyor. Saat 23:40.');
  setTimeout(() => { A.talk('Kapüşonlu', ['Flaş! Biri bizi çekiyor!', 'Kaç! Kaç!'], () => hood.G.visible ? { x: hood.x, z: hood.z, y: 2.3 } : null); hood.h = Math.atan2(H.x - hood.x, H.z - hood.z); A.kick(); }, 700);
  setTimeout(() => { vanFlee = true; hose.visible = false; cone.visible = false; spot.intensity = 0; guard.G.visible = false; A.tone(90, 0, 1.4, 'sawtooth', .06, 170);
    PRO.step = 4; run = { i: 0, far: 0, caught: false, dist: 0 }; titleCard('KOVALAMACA', 'Yakala onu!', 1800); }, 1900);
}
function dropPage(px, pz) {
  PRO.step = 5; run.px = px; run.pz = pz; paper.position.set(px, .25, pz); paper.visible = true; A.burstAt(px, .6, pz, 18);
}
function takePage() {
  PRO.step = 6.5; paper.visible = false; A.pick(); CTRL.lock = true;
  torn.innerHTML = `<small>NECATİ'NİN DEFTERİ · YIRTIK SAYFA</small><div>Her gece <em>02:00</em>. Plakasız minibüs. Hortum Kordon'dan denize.<br>Sabah balıklar yine ölü. Kimse bakmıyor, herkes biliyor.<br><br>Rıza'ya söyleme, onu karıştırmasınlar. Ben izlerini sürüyorum.<br>— N.</div><button>Dosyaya ekle</button>`;
  torn.hidden = false; torn.querySelector('button').onclick = () => { torn.hidden = true; CTRL.lock = false; PRO.step = 6;
    addEvidence('pro-page', 'SAYFA', 'Yırtık sayfa', 'Necati Amca kaybolmadı: saklanıp izliyor. Her gece 02:00\'de döküm var.');
    A.talk('İç ses', ['Necati Amca bir şeyin peşinde... Ama bu gecelik yeter.', 'Eve gidip uyuyayım. Sabah Rıza Abi\'ye sorarım.']); localStorage.setItem('km-pro', '1'); };
}
const paper = new THREE.Mesh(new THREE.PlaneGeometry(.5, .36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff4d0 })); paper.visible = false; scene.add(paper);
const paperGlow = new THREE.Mesh(new THREE.RingGeometry(.5, .9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .5, depthWrite: false })); paper.add(paperGlow); paperGlow.position.y = -.2;
const CAM_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const PG_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h5"/></svg>';
HOOKS.unshift(() => {
  if (!PRO.on) return null;
  if (PRO.step === 1 && Math.hypot(H.x - PHOTO.x, H.z - PHOTO.z) < 2.6) return ['proPhoto', CAM_SVG, 'FOTOĞRAF ÇEK', snapPhoto];
  if (PRO.step === 5 && Math.hypot(H.x - run.px, H.z - run.pz) < 2.4) return ['proPage', PG_SVG, 'KÂĞIDI AL', takePage];
  return null;
});

TICKS.push((dt, t) => {
  if (!PRO.on) return; sfxTick(dt);
  haz.material.color.setHex(Math.sin(t * 9) > 0 ? 0xffa62b : 0x3a2a10);
  if (PRO.step === 0 && Math.hypot(H.x - BOAT.x, H.z - BOAT.z) < 5) {
    PRO.step = 1; setupStealth(); A.talk('İç ses', ['Necati Amca\'nın teknesi... bomboş. Ağları bile yerinde.', 'Şşş... İleride farları sönük bir minibüs var. Bir de fenerli biri.', 'Görünmeden yaklaş. Fenerin ışığına girme.']); A.tone(196, 0, 1.2, 'sine', .06, 147);
  }
  if (PRO.step === 1 || PRO.step === 2) {
    // bekçi devriyesi: z -126 ↔ -113, uçlarda durup etrafa bakar
    if (pause > 0) { pause -= dt; guard.h += Math.sin(t * 1.6) * dt * .9; stride(guard, 0, dt, { look: Math.sin(t * 1.3) * .8, post: torch }); }
    else { guard.z += patrolDir * -1 * 1.35 * dt * -1; patrol += dt; const tgtH = patrolDir > 0 ? 0 : Math.PI; guard.h += (tgtH - guard.h) * Math.min(1, dt * 4); stride(guard, 1.35, dt, { post: torch });
      if (patrolDir > 0 && guard.z > -113) { patrolDir = -1; pause = 2.2; } else if (patrolDir < 0 && guard.z < -127) { patrolDir = 1; pause = 2.6; } }
    place(guard); stride(hood, 0, dt, { post: A => { A.aLx = -.75 + Math.sin(t * 2) * .1; A.eL = .7; A.aLz = .1; A.hx += .25; } }); // hortumu tutar, yere bakar
    cone.position.set(guard.x, .04, guard.z); cone.rotation.y = guard.h; spot.position.set(guard.x + Math.sin(guard.h) * .4, 1.4, guard.z + Math.cos(guard.h) * .4); spot.target.position.set(guard.x + Math.sin(guard.h) * 6, 0, guard.z + Math.cos(guard.h) * 6); spot.intensity = 30;
    const near = Math.hypot(H.x - VAN.x, H.z - VAN.z) < 30; eye.hidden = !near || PRO.step !== 1;
    if (PRO.step === 1) { const vis = inCone(H.x, H.z); seen = Math.max(0, Math.min(1, seen + (vis ? dt * 1.6 : -dt * .8))); eyeSet(vis ? 'DİKKAT!' : seen > .05 ? 'ŞÜPHELENİYOR' : 'GİZLİSİN', seen, vis); if (seen >= 1) { eye.hidden = true; caught(); } }
  }
  if (PRO.step === 3) { eye.hidden = true; }
  if (vanFlee && van.G.visible) { van.z -= dt * 13; van.G.position.z = van.z; haz.position.z = van.z + 2.4; if (van.z < -300) van.G.visible = haz.visible = false; }
  if (PRO.step === 4) { // kovalamaca: lastik bant hız (her zaman yakalanabilir), uzak kalırsan yine de bir şey düşürür
    const [tx, tz] = PATH[run.i], dx = tx - hood.x, dz = tz - hood.z, dl = Math.hypot(dx, dz), pd = Math.hypot(H.x - hood.x, H.z - hood.z);
    const v = pd < 6 ? 6.25 : pd > 18 ? 4.3 : 5.7; const s = Math.min(dl, v * dt); hood.x += dx / dl * s; hood.z += dz / dl * s; run.dist += s; hood.h = Math.atan2(dx, dz); if (hood.A && !hood.A.react && Math.random() < dt * .35) react(hood.A, 'lookback', { dur: 1.1 }); stride(hood, v, dt); place(hood); // arada omzunun üstünden geriye bakar
    if (dl < .6 && run.i < PATH.length - 1) run.i++;
    eye.hidden = false; eyeSet(`ŞÜPHELİ · ${Math.round(pd)} M`, Math.max(0, 1 - pd / 30), pd < 8);
    if (pd > 45) run.far += dt; else run.far = 0;
    if ((pd < 2.3 && run.dist > 90) || run.far > 6 || (run.i === PATH.length - 1 && dl < .6)) {
      eye.hidden = true; const got = pd < 2.3; A.kick(); A.tone(140, 0, .3, 'triangle', .1, 60);
      A.talk('Kapüşonlu', got ? ['Bırak beni! Ben sadece şoförüm, tesis dolu diyorlar!'] : ['...'], () => hood.G.visible ? { x: hood.x, z: hood.z, y: 2.3 } : null); dropPage(hood.x, hood.z);
      setTimeout(() => { hood.G.visible = false; A.whoosh(); if (!got) A.talk('İç ses', ['Kaçtı... ama bir şey düşürdü.']); }, got ? 1600 : 300);
    }
  }
  if (PRO.step === 5) { paper.rotation.y = t; paperGlow.material.opacity = .35 + Math.sin(t * 5) * .2; }
});

// ---------- başlangıç ve sabah ----------
let birdsUntil = 0;
TICKS.push(dt => { if (!A || performance.now() > birdsUntil || Math.random() > dt * 2.2) return; const f = 2600 + Math.random() * 1600; A.tone(f, 0, .07, 'sine', .025, f * 1.25); A.tone(f * 1.1, .09, .06, 'sine', .02, f * .9); });
onNewDay(d => {
  if (d !== 1 || !PRO.on) return; PRO.on = false; PRO.step = 7; document.body.classList.remove('pro'); CLOCK.hold = null; eye.hidden = true;
  van.G.visible = hose.visible = haz.visible = crateG.visible = guard.G.visible = hood.G.visible = cone.visible = false; spot.intensity = 0;
  birdsUntil = performance.now() + 45000; // taze sabah: kuş cıvıltısı
  setTimeout(() => { titleCard('YENİ BİR SABAH', 'Körfez seni bekliyor', 2800); A.tone(523, 0, .3, 'triangle', .07); A.tone(659, .18, .3, 'triangle', .07); A.tone(784, .36, .5, 'triangle', .07); }, 2900);
});
export function startPrologue(api) {
  A = api; if (CLOCK.day !== 0) return false;
  PRO.on = true; PRO.step = 0; document.body.classList.add('pro'); CLOCK.hold = 23.9; if (CLOCK.h < 22) CLOCK.h = 23.15;
  titleCard('23:12 · KONAK RIHTIMI', 'Kayıp Balıkçı', 3400);
  setTimeout(() => A.talk('İç ses', ['Rıza Abi aradı: "Necati Amca akşam denize çıktı, dönmedi."', 'Teknesi rıhtımın ilerisinde sürükleniyormuş. Bir bakayım.']), 2600);
  return true;
}
if (/[?&]dbg/.test(Q)) window.__pro = { PRO, guard, hood, run: () => run, snapPhoto, inCone, CLOCK };
