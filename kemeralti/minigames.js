// Mini oyunlar: rıhtımda balık tutma (sonra: güvercin besleme, simit satma)
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, hero, CTRL, TICKS, PLAZA, SOLIDS, $, rnd, isTouch, REDUCED, walkable , heroReact } from './k.js';
import { FEED, nearFlock } from './plaza.js';
import { P as CROWD } from './crowd.js';
import { carAct, inCar } from './cars.js';
import { MODE } from './mode.js';

export const MINI = { on: false, kind: null };
export const HOOKS = []; // diğer modüller (hikâye vb.) eylem ekler
let A = null, SAVED = null;
function saveObj() { if (!SAVED) SAVED = { ic: $('oIc').innerHTML, tx: $('oTxt').textContent, hid: $('obj').hidden }; }
function restoreObj() { if (!SAVED) return; if (SAVED.hid) $('obj').hidden = true; else A.setObj(SAVED.ic, SAVED.tx); SAVED = null; } // loop.js'ten gelen araçlar (para, ses, efekt…)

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
function rollFish() { const dirty = 1 - (window.__kzClean ? window.__kzClean() : 1); if (rnd() < dirty * .45) return FISH.find(f => f.junk); let r = rnd(); for (const f of FISH) { if ((r -= f.p) <= 0) return f; } return FISH[0]; }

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
function nearQuay() { if (H.x > X0 + 2.4 || H.z > 30 || H.z < -415 || (H.x < X0 - 1 && H.x > -71)) return false; for (const s of SOLIDS) if (Math.abs(s[0] - (X0 + 1.3)) < .1 && Math.hypot(s[0] - H.x, s[1] - H.z) < 1.8) return false; return true; }
function startFish() {
  saveObj();
  if (CTRL.bike) bikeOff();
  MINI.on = true; MINI.kind = 'fish'; CTRL.pose = 'fish'; CTRL.lock = true; H.vx = H.vz = 0; H.h = -Math.PI / 2; H.x = Math.min(H.x, X0 + 1.6);
  const far = innerWidth < innerHeight ? 1.8 : 1; CTRL.cam = { pos: new THREE.Vector3(H.x + 3.4 * far, 2.6 + far - 1, H.z + 4.2 * far), look: new THREE.Vector3(H.x - 5, .2, H.z - .6) };
  ROD.visible = true; F.st = 1; F.t = 0; F.bx = H.x - 6.5 - rnd() * 1.5; F.bz = H.z + (rnd() - .5) * 2;
  A.whoosh(); showAct('fish', PULL_SVG, 'ÇEK!', pull); A.setObj(ROD_SVG.replace(/#fff/g, '#2a2420'), 'Şamandırayı izle'); $('oMeta').textContent = '';
  A.meterHide();
}
function stopFish() {
  MINI.on = false; MINI.kind = null; CTRL.pose = null; CTRL.lock = false; CTRL.cam = null; ROD.visible = false; BOB.visible = false; LINE.visible = false; F.st = 0; hideAct(); restoreObj();
}
function pull() {
  if (F.st === 2) { // erken çekti
    F.st = 5; F.t = 0; A.float('Erken çektin!', BOB.position.x, .8, BOB.position.z, 'small'); A.tone(320, 0, .18, 'triangle', .08, 180);
  } else if (F.st === 3) { // tam zamanında
    F.st = 4; F.t = 0; F.fish = rollFish(); F.mesh = fishMesh(F.fish); F.mesh.position.copy(BOB.position); ripple(BOB.position.x, BOB.position.z, 1); A.burstAt(BOB.position.x, -.4, BOB.position.z, 26); A.splash(); hideAct();
  } else if (F.st === 6) { stopFish(); }
}
function landFish() {
  const f = F.fish; heroReact(f.junk ? 'shrug' : 'cheer', { pri: 2 }); ROD.visible = false; A.setObj(ROD_SVG.replace(/#fff/g, '#2a2420'), `Toplam ${F.caught + 1} balık`); F.caught++; localStorage.setItem('km-fish', F.caught);
  if (f.junk) { A.float('Eski terlik 😄', H.x, 2.6, H.z, 'big'); A.tone(220, 0, .3, 'sawtooth', .05, 110); A.talk('Balıkçı Amca', [(window.__kzClean && window.__kzClean() < 1) ? 'Denizden balıktan çok çöp çıkıyor evlat. Bunu da körfeze iyilik say!' : 'Hahaha! Terlik de balıktır, at kovaya!']); dispatchEvent(new CustomEvent('km-junk')); }
  else { A.gain(f.tl, 3, H.x, 2.2, H.z); A.float(`${f.ad} +₺${f.tl}`, H.x, 2.6, H.z, 'big'); if (f.rare) { A.unlock(); A.burstAt(H.x, 2.4, H.z, 60); A.talk('Balıkçı Amca', ['Vay! Kalamar mı çıkardın? Şanslı gündesin evlat!']); } else A.coin(); }
  A.kick();
}
TICKS.push((dt, t) => {
  if (!A) return;
  for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.t += dt; const k = r.t / (r.big ? 1.1 : .8); r.m.scale.setScalar(1 + k * (r.big ? 9 : 5)); r.m.material.opacity = .8 * (1 - k); if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); RINGS.splice(i, 1); } }
  for (let i = CRUMBS.length - 1; i >= 0; i--) { const c = CRUMBS[i]; c.life -= dt; if (c.m.position.y > .02) { c.vy -= 9.8 * dt; c.m.position.x += c.vx * dt; c.m.position.z += c.vz * dt; c.m.position.y = Math.max(.02, c.m.position.y + c.vy * dt); } if (c.life < 0 || (FEED.eat > 3 && rnd() < dt * 2)) { scene.remove(c.m); CRUMBS.splice(i, 1); } }
  // etkinlik algılama (sadece serbestken)
  if (!MINI.on) {
    const free = !CTRL.lock && A.free();
    const dCart = Math.hypot(H.x - CART.x, H.z - CART.z), dTray = Math.hypot(H.x - TRAYMAN.x, H.z - TRAYMAN.z), dStand = Math.hypot(H.x - STAND.x, H.z - STAND.z);
    if (CTRL.bike && !A.free()) bikeOff();
    const ca = (!inCar() && free && HOOKS.map(f => f()).find(Boolean)) || carAct(); if (inCar()) { ca ? showAct(...ca) : hideAct(); return; }
    if (CTRL.bike) { if (free && dStand < 4.5 && !MODE.exp) showAct('race', FLAG_SVG, RC.best ? `ÇARŞI TURU · ${RC.best} sn` : 'ÇARŞI TURU', startRace); else if (dStand < 4.5 || !free) hideAct(); else if (H.v < .5) showAct('off', BIKE_SVG, 'İN', bikeOff); else hideAct(); }
    else if (free && ca) showAct(...ca);
    else if (free && dStand < 4) showAct('bike', BIKE_SVG, 'BİSİKLETE BİN', bikeOn);
    else if (free && nearQuay()) showAct('fish', ROD_SVG, 'BALIK TUT', startFish);
    else if (free && dTray < 2.8) showAct('tray', TRAY_SVG, 'SİMİT SAT', startSell);
    else if (free && !hasSimit && dCart < 3.2) showAct('cart', SIMIT_SVG, A.money() >= 5 ? 'SİMİT AL ₺5' : 'PARA YOK', buySimit);
    else if (free && hasSimit && nearFlock(H.x, H.z) < 7) showAct('feed', SEED_SVG, 'GÜVERCİN BESLE', startFeed);
    else hideAct();
    return;
  }
  if (MYBIKE.visible) { const sp = H.v * dt / .32; MYBIKE.userData.wb.rotation.x -= sp; MYBIKE.userData.wf.rotation.x -= sp; }
  if (MINI.kind === 'race') return raceTick(dt, t);
  if (MINI.kind === 'feed') return feedTick(dt, t);
  if (MINI.kind === 'sell') return sellTick(dt, t);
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


// ---------- simit: al, güvercinlere at, ya da tablayla kalabalığa sat ----------
const CART = { x: 12, z: -16 }, TRAYMAN = { x: -30, z: -12 };
const SIMIT_SVG = '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="7.5" fill="none" stroke="#fff" stroke-width="4"/></svg>';
const SEED_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><circle cx="7" cy="15" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="16" cy="14" r="1.6"/><circle cx="10" cy="11" r="1.4"/><circle cx="18" cy="19" r="1.3"/><path d="M5 8c3-4 9-5 14-2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const TRAY_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2"><ellipse cx="12" cy="15" rx="9" ry="3"/><circle cx="8" cy="11" r="2.2"/><circle cx="14" cy="10" r="2.2"/><circle cx="11" cy="7" r="2"/></svg>';
const simitM = tm(0xc98a4a), simitS = tm(0xe2b56e), sGeo = new THREE.TorusGeometry(.12, .05, 6, 12);
const HELD = new THREE.Mesh(sGeo, simitM); HELD.position.set(0, -.08, .1); HELD.visible = false; hero.handR.add(HELD);
let hasSimit = false;
function buySimit() { if (A.money() < 5) { A.tone(260, 0, .2, 'triangle', .06, 200); return; } A.spend(5); hasSimit = true; HELD.visible = true; A.pick(); A.float('-₺5', CART.x, 2.4, CART.z, 'small'); A.talk('Simitçi', ['Buyur, taze çıktı! Güvercinlere atarsan bayram ederler.']); }
// kırıntılar
const CRUMBS = []; const crumbM = tm(0xe2b56e), crumbG = new THREE.BoxGeometry(.06, .04, .06);
function throwCrumbs() { for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(crumbG, crumbM); m.position.set(H.x, 1.3, H.z); scene.add(m); const a = rnd() * 6.28, sp = 1 + rnd() * 2.2; CRUMBS.push({ m, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: 2 + rnd() * 1.5, life: 6 }); } }
const FD = { t: 0 };
function startFeed() {
  saveObj();
  if (CTRL.bike) bikeOff();
  MINI.on = true; MINI.kind = 'feed'; CTRL.pose = 'feed'; CTRL.lock = true; H.vx = H.vz = 0; FD.t = 0; hideAct();
  const far = innerWidth < innerHeight ? 1.6 : 1; CTRL.cam = { pos: new THREE.Vector3(H.x + 3.2 * far, 1.7 * far, H.z + 3.6 * far), look: new THREE.Vector3(H.x, .5, H.z) };
  FEED.on = true; FEED.x = H.x; FEED.z = H.z; FEED.eat = 0; hasSimit = false; HELD.visible = false; throwCrumbs(); A.whoosh();
  A.setObj(SEED_SVG.replace(/#fff/g, '#2a2420'), 'Güvercinler geliyor…'); $('oMeta').textContent = '';
}
function feedTick(dt, t) {
  FD.t += dt;
  if (FD.t > 1.2 && FD.t - dt <= 1.2) A.coo();
  if (FD.t > 2.6 && FD.t - dt <= 2.6) A.coo();
  if (FD.t > 4.2) { FEED.on = false; MINI.on = false; MINI.kind = null; CTRL.pose = null; CTRL.lock = false; CTRL.cam = null; restoreObj(); A.gain(0, 3, H.x, 2, H.z); A.float('Güvercinler mutlu +3 XP', H.x, 2.6, H.z, 'big'); A.burstAt(H.x, 1.5, H.z, 30); A.unlock(); A.kick(); }
}
// tablayla satış
const TRAYG = new THREE.Group(); TRAYG.visible = false; TRAYG.position.set(0, 2.05, 0); hero.body.add(TRAYG);
{ const t = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .05, 18), tm(0x8a6a4f)); TRAYG.add(t); }
const TS = [];
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(sGeo, i % 2 ? simitM : simitS); const a = i / 10 * 6.28 * (i < 7 ? 1 : 1.4); const r = i < 7 ? .34 : .14; m.position.set(Math.cos(a) * r, .06 + (i < 7 ? 0 : .08), Math.sin(a) * r); m.rotation.x = Math.PI / 2; TRAYG.add(m); TS.push(m); }
const BUY_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#FF5B1F'; g.beginPath(); g.arc(48, 44, 40, 0, 7); g.fill(); g.beginPath(); g.moveTo(36, 78); g.lineTo(60, 78); g.lineTo(48, 94); g.fill(); g.strokeStyle = '#c98a4a'; g.lineWidth = 12; g.beginPath(); g.arc(48, 44, 20, 0, 7); g.stroke(); g.fillStyle = '#f7f4ee'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; g.fillRect(48 + Math.cos(a) * 20 - 1.5, 44 + Math.sin(a) * 20 - 1.5, 3, 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const BUYS = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: BUY_TEX, depthTest: false, transparent: true })); s.scale.set(.75, .75, 1); s.renderOrder = 9; s.visible = false; scene.add(s); BUYS.push({ s, p: null }); }
const SL = { t: 0, left: 0, sold: 0, earned: 0, combo: 0, last: -9 };
function pickBuyer(b) { const cand = CROWD.filter(p => !BUYS.some(o => o.p === p) && Math.hypot(p.x - H.x, p.z - H.z) > 6 && Math.hypot(p.x - H.x, p.z - H.z) < 45); b.p = cand.length ? cand[Math.floor(rnd() * cand.length)] : null; b.s.visible = !!b.p; }
function startSell() {
  saveObj();
  if (CTRL.bike) bikeOff();
  MINI.on = true; MINI.kind = 'sell'; Object.assign(SL, { t: 60, left: 10, sold: 0, earned: 0, combo: 0, last: -9 }); TRAYG.visible = true; TS.forEach(m => m.visible = true); hideAct();
  BUYS.forEach(pickBuyer); A.talk('Simitçi Hasan', ['Al şu tablayı! 60 saniyede satabildiğin kadar sat.', 'Turuncu işaretli müşterilere yaklaş, peş peşe satarsan kombo!']);
  A.setObj(TRAY_SVG.replace(/#fff/g, '#2a2420'), 'Simit sat: 10 kaldı'); $('oMeta').textContent = ''; A.pick();
}
function endSell() {
  MINI.on = false; MINI.kind = null; TRAYG.visible = false; BUYS.forEach(b => { b.p = null; b.s.visible = false; }); A.meterHide(); restoreObj();
  A.gain(0, SL.sold * 2, H.x, 2, H.z); A.talk('Simitçi Hasan', [SL.sold >= 10 ? `Tablanın hepsi bitti! ₺${SL.earned} kazandın, aslan parçası!` : `${SL.sold} simit, ₺${SL.earned}. Yarın daha çok satarız!`]); A.burstAt(H.x, 2, H.z, 40); A.kick();
}
function sellTick(dt, t) {
  SL.t -= dt; A.meter(`SİMİT ${SL.left}/10 · ${Math.ceil(SL.t)} sn`, SL.t / 60);
  TRAYG.rotation.y += dt * .3; TRAYG.position.y = 2.05 + Math.abs(Math.sin(t * 9)) * .03 * Math.min(1, H.v / 3);
  for (const b of BUYS) {
    if (!b.p) { if (rnd() < dt) pickBuyer(b); continue; }
    b.s.position.set(b.p.x, 2.55 * (b.p.s || 1) + .35 + Math.sin(t * 4 + b.p.x) * .08, b.p.z);
    if (Math.hypot(b.p.x - H.x, b.p.z - H.z) < 2.1) {
      SL.combo = t - SL.last < 4 ? Math.min(3, SL.combo + 1) : 1; SL.last = t; const pay = 6 * SL.combo; SL.left--; SL.sold++; SL.earned += pay; TS[SL.left].visible = false;
      b.p.wait = 1.2; A.gain(pay, 0, b.p.x, 1.8, b.p.z); A.sale(SL.combo); A.float(SL.combo > 1 ? `+₺${pay} KOMBO x${SL.combo}` : `+₺${pay}`, b.p.x, 2.6, b.p.z, SL.combo > 1 ? 'big' : 'small'); if (SL.combo === 3) { A.burstAt(H.x, 2, H.z, 24); A.kick(); }
      A.setObj(TRAY_SVG.replace(/#fff/g, '#2a2420'), `Simit sat: ${SL.left} kaldı`); $('oMeta').textContent = '';
      pickBuyer(b); if (SL.left <= 0) return endSell();
    }
  }
  if (SL.t <= 0) endSell();
}

// ---------- bisiklet: duraktan al, hızlı git; durakta "Çarşı turu" yarışı ----------
const STAND = { x: 35, z: 18 };
const BIKE_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l2 8h-6M14 5h3"/></svg>';
const FLAG_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5" fill="#fff"/></svg>';
function bikeMesh(col) {
  const B = new THREE.Group(), fm = tm(col), dk = tm(0x2f3b45), tire = tm(0x23272c);
  for (const z of [-.55, .55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.32, .05, 6, 18), tire); w.rotation.y = Math.PI / 2; w.position.set(0, .34, z); B.add(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .1, 6), dk); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); B.add(hub); B.userData[z < 0 ? 'wb' : 'wf'] = w; }
  const bar = (len, x, y, z, rx) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, len, 6), fm); m.position.set(x, y, z); m.rotation.x = rx; B.add(m); return m; };
  bar(.9, 0, .62, 0, Math.PI / 2); bar(.5, 0, .56, -.32, -.5); bar(.55, 0, .6, .45, .35); bar(.62, 0, .48, -.1, .9);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.16, .06, .28), dk); seat.position.set(0, .86, -.3); B.add(seat);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .55, 6), dk); hb.rotation.z = Math.PI / 2; hb.position.set(0, .92, .55); B.add(hb);
  const bask = new THREE.Mesh(new THREE.BoxGeometry(.34, .2, .26), tm(0xb98a5e)); bask.position.set(0, .78, .78); B.add(bask);
  return B;
}
// durak: 3 park halinde bisiklet + direk tabela
{
  const G = new THREE.Group(); G.position.set(STAND.x, 0, STAND.z); G.rotation.y = Math.PI / 2; scene.add(G);
  [0x6f9fb3, 0xd96c9a, 0x9baa6b].forEach((c, i) => { const b = bikeMesh(c); b.position.set(-1.1 + i * 1.1, 0, 0); b.rotation.y = 0; b.scale.setScalar(.95); G.add(b); });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.4, 6), tm(0x3a3f46)); post.position.set(2, 1.2, 0); G.add(post);
  const sg = document.createElement('canvas'); sg.width = 256; sg.height = 96; const g = sg.getContext('2d'); g.fillStyle = '#FF5B1F'; g.beginPath(); g.roundRect(0, 0, 256, 96, 46); g.fill(); g.fillStyle = '#fff'; g.font = '600 38px Geist, Arial'; g.textAlign = 'center'; g.fillText('BİSİKLET', 128, 62);
  const st = new THREE.CanvasTexture(sg); st.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .52), new THREE.MeshBasicMaterial({ map: st, transparent: true, side: THREE.DoubleSide })); sign.position.set(2, 2.5, 0); sign.rotation.y = Math.PI / 2; G.add(sign);
  SOLIDS.push([STAND.x, STAND.z, 1.4]);
}
const MYBIKE = bikeMesh(0xff5b1f); MYBIKE.visible = false; hero.G.add(MYBIKE);
function bikeOn() { CTRL.bike = true; MYBIKE.visible = true; A.pick(); A.whoosh(); A.float('Bisiklet!', H.x, 2.4, H.z, 'small'); A.ring(); }
function bikeOff() { CTRL.bike = false; MYBIKE.visible = false; A.pick(); }
// yarış
const RACE_PTS = [[24, 25], [-6, 26], [-35, 12], [-37, -14], [-8, -26], [16, -23], [41, -4.5], [78, -5], [42, -3.5]];
const GATES3 = RACE_PTS.map(() => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(1.9, .16, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff5b1f, transparent: true, opacity: .9 })); t.position.y = 1.9; g.add(t); const base = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5b1f, transparent: true, opacity: .45, depthWrite: false })); base.position.y = .05; g.add(base); g.visible = false; scene.add(g); return g; });
const RC = { i: 0, t: 0, el: 0, best: +localStorage.getItem('km-best') || 0 };
function startRace() {
  saveObj(); MINI.on = true; MINI.kind = 'race'; Object.assign(RC, { i: 0, t: 22, el: 0 }); hideAct(); A.marks(false);
  GATES3.forEach((g, k) => { g.position.set(RACE_PTS[k][0], 0, RACE_PTS[k][1]); const n = RACE_PTS[k + 1] || RACE_PTS[k - 1]; g.rotation.y = Math.atan2(n[0] - RACE_PTS[k][0], n[1] - RACE_PTS[k][1]); g.visible = k < 2; g.children[0].material.opacity = k === 0 ? .95 : .35; });
  A.setObj(FLAG_SVG.replace(/#fff/g, '#2a2420'), `Çarşı turu · 1/${RACE_PTS.length}`); $('oMeta').textContent = ''; A.talk('Bisikletçi Cem', ['Çarşı turu! Halkalardan geç, her halka +3 saniye. Hadi bakalım!']); A.unlock(); A.kick();
}
function endRace(won) {
  MINI.on = false; MINI.kind = null; GATES3.forEach(g => g.visible = false); A.meterHide(); restoreObj(); A.marks(true);
  if (won) { const tm2 = Math.round(RC.el * 10) / 10, rec = !RC.best || tm2 < RC.best; if (rec) { RC.best = tm2; localStorage.setItem('km-best', tm2); } const pay = 20 + Math.round(RC.t * 2);
    A.gain(pay, 8, H.x, 2, H.z); A.float(rec ? `YENİ REKOR ${tm2} sn` : `${tm2} sn`, H.x, 2.8, H.z, 'big'); setTimeout(() => A.float(`+₺${pay}`, H.x, 2.4, H.z, 'small'), 400); A.burstAt(H.x, 2.2, H.z, 70); A.unlock(); A.kick(); A.talk('Bisikletçi Cem', [rec ? `Rekor! ${tm2} saniye, çarşının en hızlısı sensin.` : `${tm2} saniye. Rekor ${RC.best} sn, bir daha dene!`]); }
  else { A.float('Süre bitti!', H.x, 2.6, H.z, 'big'); A.tone(300, 0, .4, 'sawtooth', .06, 140); A.talk('Bisikletçi Cem', ['Az kaldı! Durağa gel, bir daha deneriz.']); }
}
function raceTick(dt, t) {
  RC.t -= dt; RC.el += dt; A.meter(`SÜRE ${Math.max(0, RC.t).toFixed(1)} sn`, Math.min(1, RC.t / 22));
  const g = GATES3[RC.i]; g.children[0].rotation.z = t * 2; g.children[0].scale.setScalar(1 + Math.sin(t * 6) * .04);
  if (Math.hypot(H.x - g.position.x, H.z - g.position.z) < 2.5) {
    g.visible = false; A.chime(RC.i); A.burstAt(g.position.x, 1.9, g.position.z, 22); RC.i++;
    if (RC.i >= RACE_PTS.length) return endRace(true);
    RC.t += 3; A.float('+3 sn', H.x, 2.4, H.z, 'small');
    GATES3[RC.i].children[0].material.opacity = .95; if (GATES3[RC.i + 1]) { GATES3[RC.i + 1].visible = true; GATES3[RC.i + 1].children[0].material.opacity = .35; }
    A.setObj(FLAG_SVG.replace(/#fff/g, '#2a2420'), `Çarşı turu · ${RC.i + 1}/${RACE_PTS.length}`); $('oMeta').textContent = '';
  }
  if (RC.t <= 0) endRace(false);
}

// ---------- çağrılabilir bisiklet: B tuşu / buton → arkadan zil çalarak yuvarlanıp gelir ----------
const CALLB = bikeMesh(0xff5b1f); CALLB.visible = false; scene.add(CALLB);
const BC = { on: false, t: 0, x0: 0, z0: 0 };
const bkBtn = document.createElement('button'); bkBtn.id = 'bkBtn'; bkBtn.setAttribute('aria-label', 'Bisikleti çağır (B)'); bkBtn.innerHTML = BIKE_SVG.replace('width="22" height="22"', 'width="28" height="28"') + '<i>B</i>';
const bkCss = document.createElement('style'); bkCss.textContent = `#bkBtn{position:absolute;right:max(20px,env(safe-area-inset-right));bottom:calc(var(--safe-b) + 104px);width:60px;height:60px;border-radius:50%;border:0;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);display:grid;place-items:center;pointer-events:auto;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.18);transition:transform .3s cubic-bezier(.16,1,.3,1),background .3s}
#bkBtn i{position:absolute;right:-2px;top:-2px;font:600 10px "Geist Mono",monospace;color:#2a2420;background:#fff;border-radius:6px;padding:1px 5px;font-style:normal}
#bkBtn:active{transform:scale(.9)}#bkBtn.on{background:#FF5B1F}
body:not(.exp) #bkBtn{bottom:calc(var(--safe-b) + 246px)}
body.intro #bkBtn,body.photo #bkBtn,body.ik #bkBtn,body.shift #bkBtn{display:none}
@media (pointer:coarse){body:has(#say:not([hidden])) #bkBtn,body:has(#say:not([hidden])) #crBtn{opacity:0;pointer-events:none}#bkBtn{bottom:calc(var(--safe-b) + 176px);width:64px;height:64px}#bkBtn i{display:none}body:not(.exp) #bkBtn{bottom:calc(var(--safe-b) + 362px)}}`; document.head.appendChild(bkCss);
function callBike(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (!A || BC.on) return;
  if (CTRL.bike) { bikeOff(); return; }
  if (inCar() || MINI.on || CTRL.lock || CTRL.sit || !A.free()) { A.float('Şimdi olmaz', H.x, 2.4, H.z, 'small'); return; }
  // arkadan, yürünebilir bir noktadan gelsin
  let sx = H.x, sz = H.z;
  for (const a of [Math.PI, Math.PI * .75, Math.PI * 1.25, Math.PI / 2, -Math.PI / 2, 0]) { const x = H.x + Math.sin(H.h + a) * 7, z = H.z + Math.cos(H.h + a) * 7; if (walkable(x, z, .3)) { sx = x; sz = z; break; } }
  Object.assign(BC, { on: true, t: 0, x0: sx, z0: sz }); CALLB.visible = true; A.audio && A.audio();
  A.tone(2349, 0, .06, 'triangle', .07); A.tone(2349, .14, .06, 'triangle', .07); A.tone(1760, .28, .2, 'sine', .06); // zil zil
}
bkBtn.addEventListener('pointerdown', callBike);
addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && !document.body.classList.contains('intro')) callBike(); });
TICKS.push(dt => {
  bkBtn.classList.toggle('on', !!CTRL.bike);
  if (!BC.on) return;
  BC.t += dt; const k = Math.min(1, BC.t / .9), e = 1 - Math.pow(1 - k, 3);
  const tx = H.x - Math.sin(H.h) * .2, tz = H.z - Math.cos(H.h) * .2;
  const x = BC.x0 + (tx - BC.x0) * e, z = BC.z0 + (tz - BC.z0) * e;
  CALLB.position.set(x, 0, z); CALLB.rotation.y = Math.atan2(tx - BC.x0, tz - BC.z0); CALLB.rotation.z = Math.sin(k * Math.PI) * .12;
  const sp = dt * 18 * (1 - e); CALLB.userData.wb.rotation.x -= sp; CALLB.userData.wf.rotation.x -= sp;
  if (k >= 1 || inCar() || CTRL.lock) { BC.on = false; CALLB.visible = false; if (!inCar() && !CTRL.lock && A.free()) { bikeOn(); A.burstAt && A.burstAt(H.x, .6, H.z, 10); } }
});
window.__callBike = callBike;
export function dropBike() { if (CTRL.bike) bikeOff(); BC.on = false; CALLB.visible = false; } window.__bk = () => ({ BC, mini: MINI.on, free: A && A.free(), lock: CTRL.lock, sit: CTRL.sit, car: inCar(), bike: CTRL.bike });

if (/[?&]dbg/.test(location.search)) { window.__RC = RC; window.__F = F; window.__SL = SL; window.__BUYS = BUYS; }
export function initMini(api) { A = api; $('hud').appendChild(act); $('hud').appendChild(bkBtn); }
