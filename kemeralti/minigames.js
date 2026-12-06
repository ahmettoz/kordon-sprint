// Mini oyunlar: rıhtımda balık tutma (sonra: güvercin besleme, simit satma)
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, hero, CTRL, TICKS, PLAZA, SOLIDS, $, rnd, isTouch, REDUCED } from './k.js';

export const MINI = { on: false, kind: null };
let A = null; // loop.js'ten gelen araçlar (para, ses, efekt…)

// ---------- eylem butonu: yakındaki etkinliğe göre değişir ----------
const act = document.createElement('button'); act.id = 'actBtn'; act.className = 'pill'; act.hidden = true;
let actFn = null, actKey = '';
function showAct(key, icon, label, fn) {
  actFn = fn; if (actKey === key + label) return; actKey = key + label;
  act.innerHTML = `${icon}<span>${label}</span>${isTouch ? '' : '<kbd>E</kbd>'}`; const was = act.hidden; act.hidden = false;
  if (was) act.animate([{ transform: 'translateY(24px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function hideAct() { if (act.hidden) return; act.hidden = true; actFn = null; actKey = ''; }
function press(e) { if (e) { e.preventDefault(); e.stopImmediatePropagation(); } if (!actFn) return; A.audio(); act.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); actFn(); }
act.addEventListener('pointerdown', press);
addEventListener('keydown', e => { if (e.code === 'KeyE' && actFn && !e.repeat) press(e); });

const ROD_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 20L18 4"/><path d="M18 4c2 5 2 9 1 12"/><circle cx="19" cy="18" r="2" fill="#fff"/></svg>';
const PULL_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M6 11l6-6 6 6"/></svg>';

// ---------- balık tutma ----------
const X0 = PLAZA.x0 - .6;
const FISH = [
  { ad: 'İstavrit', p: .5, tl: 8, c: 0x8fb3c4, s: .7 },
  { ad: 'Çipura', p: .26, tl: 18, c: 0xc9cfd4, s: 1 },
  { ad: 'Levrek', p: .13, tl: 30, c: 0x9aa7b0, s: 1.25 },
  { ad: 'Kalamar', p: .04, tl: 60, c: 0xe8b4b8, s: 1.1, rare: 1 },
  { ad: 'Eski terlik', p: .07, tl: 0, c: 0x6f9fb3, s: .9, junk: 1 },
];
function rollFish() { let r = rnd(); for (const f of FISH) { if ((r -= f.p) <= 0) return f; } return FISH[0]; }

// el oltası (kahramanın gövdesine bağlı) + şamandıra + misina
const ROD = new THREE.Group(); ROD.visible = false; ROD.position.set(.32, 1.05, .3); hero.body.add(ROD);
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(.018, .035, 3.2, 5).translate(0, 1.6, 0), tm(0x5a4a3e)); ROD.add(p); ROD.rotation.x = 1.0; const r = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .08, 10), tm(0x3a3f46)); r.rotation.z = Math.PI / 2; r.position.set(.06, .4, 0); ROD.add(r); }
const TIP = new THREE.Object3D(); TIP.position.set(0, 3.2, 0); ROD.add(TIP);
const BOB = new THREE.Group(); BOB.visible = false; scene.add(BOB);
{ const a = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8, 0, 6.3, 0, 1.6), tm(0xff5b1f)); a.position.y = .02; BOB.add(a); const b = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8, 0, 6.3, 1.6, 1.6), tm(0xf7f4ee)); b.position.y = .02; BOB.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .25, 4), tm(0x2a2420)); s.position.y = .2; BOB.add(s); }
const LINE_G = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
const LINE = new THREE.Line(LINE_G, new THREE.LineBasicMaterial({ color: 0x2a2420, transparent: true, opacity: .6 })); LINE.frustumCulled = false; LINE.visible = false; scene.add(LINE);
// halka dalgaları (şamandıra suya düşünce / balık vurunca)
const RINGS = [];
const ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false });
function ripple(x, z, big) { const m = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 28).rotateX(-Math.PI / 2), ringM.clone()); m.position.set(x, -.78, z); scene.add(m); RINGS.push({ m, t: 0, big }); }
// yakalanan balık modeli
function fishMesh(f) {
  const G = new THREE.Group();
  if (f.junk) { const s = new THREE.Mesh(new THREE.BoxGeometry(.28, .08, .6), tm(f.c)); G.add(s); const st = new THREE.Mesh(new THREE.TorusGeometry(.1, .03, 6, 10, Math.PI), tm(0xe9c46a)); st.rotation.x = -Math.PI / 2; st.position.set(0, .05, .05); G.add(st); }
  else if (f.ad === 'Kalamar') { const b = new THREE.Mesh(new THREE.ConeGeometry(.16, .6, 10), tm(f.c)); b.rotation.x = Math.PI; G.add(b); for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.025, .01, .4, 4), tm(0xd99aa0)); const a = i / 6 * 6.28; t.position.set(Math.cos(a) * .07, -.48, Math.sin(a) * .07); t.rotation.set(Math.sin(a) * .3, 0, Math.cos(a) * .3); G.add(t); } }
  else { const b = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8).scale(.45, .75, 1.4), tm(f.c)); G.add(b); const tail = new THREE.Mesh(new THREE.ConeGeometry(.16, .26, 4).rotateX(-Math.PI / 2), tm(f.c)); tail.scale.x = .25; tail.position.z = -.36; G.add(tail); const e = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), tm(0x2a2420)); e.position.set(.07, .05, .2); G.add(e); const e2 = e.clone(); e2.position.x = -.07; G.add(e2); }
  G.scale.setScalar(f.s * 1.4); scene.add(G); return G;
}

const F = { st: 0, t: 0, wait: 0, win: 0, fish: null, mesh: null, bx: 0, bz: 0, tease: 0, caught: +localStorage.getItem('km-fish') || 0 };
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
function nearQuay() { if (H.x > X0 + 2.4 || Math.abs(H.z) > 30) return false; for (const s of SOLIDS) if (Math.abs(s[0] - (X0 + 1.3)) < .1 && Math.hypot(s[0] - H.x, s[1] - H.z) < 1.8) return false; return true; }
function startFish() {
  MINI.on = true; MINI.kind = 'fish'; CTRL.lock = true; H.vx = H.vz = 0; H.h = -Math.PI / 2; H.x = Math.min(H.x, X0 + 1.6);
  const far = innerWidth < innerHeight ? 1.8 : 1; CTRL.cam = { pos: new THREE.Vector3(H.x + 3.4 * far, 2.6 + far - 1, H.z + 4.2 * far), look: new THREE.Vector3(H.x - 5, .2, H.z - .6) };
  ROD.visible = true; F.st = 1; F.t = 0; F.bx = H.x - 6.5 - rnd() * 1.5; F.bz = H.z + (rnd() - .5) * 2;
  A.whoosh(); showAct('fish', PULL_SVG, 'ÇEK!', pull); A.setObj(ROD_SVG.replace(/#fff/g, '#2a2420'), 'Şamandırayı izle'); $('oMeta').textContent = '';
  A.meterHide();
}
function stopFish() {
  MINI.on = false; MINI.kind = null; CTRL.lock = false; CTRL.cam = null; ROD.visible = false; BOB.visible = false; LINE.visible = false; F.st = 0; hideAct(); A.restoreObj();
}
function pull() {
  if (F.st === 2) { // erken çekti
    F.st = 5; F.t = 0; A.float('Erken çektin!', BOB.position.x, .8, BOB.position.z, 'small'); A.tone(320, 0, .18, 'triangle', .08, 180);
  } else if (F.st === 3) { // tam zamanında
    F.st = 4; F.t = 0; F.fish = rollFish(); F.mesh = fishMesh(F.fish); F.mesh.position.copy(BOB.position); ripple(BOB.position.x, BOB.position.z, 1); A.burstAt(BOB.position.x, -.4, BOB.position.z, 26); A.splash(); hideAct();
  } else if (F.st === 6) { stopFish(); }
}
function landFish() {
  const f = F.fish; ROD.visible = false; A.setObj(ROD_SVG.replace(/#fff/g, '#2a2420'), `Toplam ${F.caught + 1} balık`); F.caught++; localStorage.setItem('km-fish', F.caught);
  if (f.junk) { A.float('Eski terlik 😄', H.x, 2.6, H.z, 'big'); A.tone(220, 0, .3, 'sawtooth', .05, 110); A.talk('Balıkçı Amca', ['Hahaha! Terlik de balıktır, at kovaya!']); }
  else { A.gain(f.tl, 3, H.x, 2.2, H.z); A.float(`${f.ad} +₺${f.tl}`, H.x, 2.6, H.z, 'big'); if (f.rare) { A.unlock(); A.burstAt(H.x, 2.4, H.z, 60); A.talk('Balıkçı Amca', ['Vay! Kalamar mı çıkardın? Şanslı gündesin evlat!']); } else A.coin(); }
  A.kick();
}
TICKS.push((dt, t) => {
  if (!A) return;
  for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.t += dt; const k = r.t / (r.big ? 1.1 : .8); r.m.scale.setScalar(1 + k * (r.big ? 9 : 5)); r.m.material.opacity = .8 * (1 - k); if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); RINGS.splice(i, 1); } }
  // etkinlik algılama (sadece serbestken)
  if (!MINI.on) {
    const free = !CTRL.lock && A.free();
    if (free && nearQuay()) showAct('fish', ROD_SVG, 'BALIK TUT', startFish); else if (actKey.startsWith('fish')) hideAct();
    return;
  }
  if (MINI.kind !== 'fish') return;
  F.t += dt; TIP.getWorldPosition(V);
  if (F.st === 1) { // atış: şamandıra kavisle suya
    const k = Math.min(1, F.t / .7); BOB.visible = true; BOB.position.set(V.x + (F.bx - V.x) * k, V.y + (-.8 - V.y) * k + Math.sin(k * Math.PI) * 2.4, V.z + (F.bz - V.z) * k);
    ROD.rotation.x = 1.0 - Math.sin(Math.min(1, F.t / .35) * Math.PI) * .7;
    if (k >= 1) { F.st = 2; F.t = 0; F.wait = 1.6 + rnd() * 3.4; F.tease = .5 + rnd() * .8; ripple(F.bx, F.bz); A.plop(); A.setObj(ROD_SVG.replace(/#fff/g, '#2a2420'), 'Batınca ÇEK!'); }
  } else if (F.st === 2) { // bekleme: küçük oynamalar (kandırmaca)
    F.tease -= dt; let dip = 0; if (F.tease < 0) { if (F.tease > -.25) dip = .05; else F.tease = .7 + rnd() * 1.2; if (F.tease < 0 && F.tease > -.03) { ripple(F.bx, F.bz); A.tick(); } }
    BOB.position.set(F.bx, -.8 + Math.sin(t * 2.2) * .03 - dip, F.bz);
    if (F.t > F.wait) { F.st = 3; F.t = 0; F.win = isTouch ? 1.05 : .9; ripple(F.bx, F.bz, 1); A.alert(); A.float('!', F.bx, .6, F.bz, 'big'); if (navigator.vibrate) navigator.vibrate(60); }
  } else if (F.st === 3) { // vurgun: şamandıra batık, kısa pencere
    BOB.position.set(F.bx + Math.sin(t * 30) * .05, -1.05, F.bz); ROD.rotation.x = .95 + Math.sin(t * 25) * .05;
    if (F.t > F.win) { F.st = 5; F.t = 0; A.float('Kaçtı…', F.bx, .8, F.bz, 'small'); A.tone(300, 0, .25, 'triangle', .07, 150); }
  } else if (F.st === 4) { // balık havada kavisle sana gelir
    const k = Math.min(1, F.t / .75), e = 1 - Math.pow(1 - k, 3); V2.set(H.x, 2.3, H.z);
    F.mesh.position.set(F.bx + (V2.x - F.bx) * e, -.6 + (V2.y + .6) * e + Math.sin(k * Math.PI) * 3, F.bz + (V2.z - F.bz) * e); F.mesh.rotation.set(t * 9, t * 4, 0);
    ROD.rotation.x = .3 + (1 - e) * .5; BOB.position.copy(F.mesh.position);
    if (k >= 1) { F.st = 6; F.t = 0; landFish(); BOB.visible = false; CTRL.cam = { pos: new THREE.Vector3(H.x - 3.2, 2.4, H.z + 2.6), look: new THREE.Vector3(H.x, 1.9, H.z) }; showAct('fish', ROD_SVG, 'TEKRAR AT', () => { F.mesh && scene.remove(F.mesh); F.mesh = null; startFish(); }); }
  } else if (F.st === 5) { // kaçırdı: şamandırayı geri sar, tekrar atma şansı
    const k = Math.min(1, F.t / .6); BOB.position.lerp(V, k * .2);
    if (k >= 1) { F.st = 6; F.t = 0; BOB.visible = false; showAct('fish', ROD_SVG, 'TEKRAR AT', startFish); }
  } else if (F.st === 6) { // balığı göster, sonra serbest bırak
    if (F.mesh) { F.mesh.position.set(H.x, 2.3 + Math.sin(t * 3) * .05, H.z); F.mesh.rotation.set(0, t * 1.5, .3); }
    if (F.t > 4.5 || A.moving()) { F.mesh && scene.remove(F.mesh); F.mesh = null; stopFish(); }
  }
  // misina: olta ucu → şamandıra (hafif sarkık)
  if (BOB.visible) { LINE.visible = true; const p = LINE_G.attributes.position; p.setXYZ(0, V.x, V.y, V.z); p.setXYZ(1, (V.x + BOB.position.x) / 2, Math.min(V.y, BOB.position.y) - .3, (V.z + BOB.position.z) / 2); p.setXYZ(2, BOB.position.x, BOB.position.y + .1, BOB.position.z); p.needsUpdate = true; } else LINE.visible = false;
});

if (/[?&]dbg/.test(location.search)) window.__F = F;
export function initMini(api) { A = api; $('hud').appendChild(act); }
