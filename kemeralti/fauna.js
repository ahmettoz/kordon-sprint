// Körfez temizlendikçe hayat geri döner: %25 zıplayan balıklar, %50 flamingolar, %75 yunuslar, %100 final: insanlar Kordon'dan denize atlar.
import * as THREE from '../js/three.module.min.js';
import { scene, H, TICKS, CTRL, hero, tm, mergeStatic, inkHull, rnd, $ } from './k.js';
import { HOOKS } from './minigames.js';
import { KZ } from './korfez.js';
import { person, townLook, seeded } from './people.js';

let A = null;
const QX = -44.6, WY = -.85;
const add = (geo, c, x, y, z, p, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };

// ---------- %25: zıplayan balıklar ----------
const FISHG = new THREE.CapsuleGeometry(.09, .32, 3, 8).rotateZ(Math.PI / 2), FJ = [];
for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(FISHG, tm(0xcfd8de)); m.visible = false; scene.add(m); FJ.push({ m, t: 0, wait: 1 + i * 1.7 }); }

// ---------- %50: flamingolar (kum adacığında sürü + ara ara körfezin üstünden uçan dizi) ----------
const FL = new THREE.Group(); FL.visible = false; scene.add(FL);
add(new THREE.CylinderGeometry(14, 16, .4, 24), 0xe8d8b0, -96, -.95, -436, FL); // sığ kum adacığı
function flamingo(p, x, z, ry, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); p.add(g);
  add(new THREE.SphereGeometry(.42, 10, 8).scale(1.4, .8, .8), 0xf4a3b8, 0, 1.55, 0, g);
  add(new THREE.CylinderGeometry(.06, .07, .9, 6), 0xf4a3b8, .5, 2.1, 0, g, 0, 0, -.35);
  add(new THREE.SphereGeometry(.16, 8, 6), 0xf4a3b8, .66, 2.55, 0, g); add(new THREE.ConeGeometry(.06, .26, 6), 0x2a2420, .82, 2.48, 0, g, 0, 0, -2.2);
  for (const s2 of [-.12, .12]) add(new THREE.CylinderGeometry(.025, .025, 1.3, 4), 0xe07a8f, 0, .7, s2, g);
  return g;
}
for (let i = 0; i < 16; i++) { const a = rnd() * 6.3, r = 2 + rnd() * 9; flamingo(FL, -96 + Math.cos(a) * r, -436 + Math.sin(a) * r, rnd() * 6.3, .9 + rnd() * .2); }
inkHull(mergeStatic(FL), .03);
const FLY = new THREE.Group(); FLY.visible = false; scene.add(FLY); const WINGS = [];
for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(-Math.abs(i - 3) * 2.2, 0, (i - 3) * 2.4); FLY.add(g);
  add(new THREE.SphereGeometry(.4, 8, 6).scale(1.5, .7, .7), 0xf4a3b8, 0, 0, 0, g); add(new THREE.CylinderGeometry(.05, .05, 1.2, 5), 0xf4a3b8, .9, 0, 0, g, 0, 0, Math.PI / 2);
  add(new THREE.CylinderGeometry(.03, .03, 1.2, 4), 0xe07a8f, -1, 0, 0, g, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { const w = add(new THREE.BoxGeometry(.6, .04, 1.3), 0xe8738f, 0, .05, s * .7, g); WINGS.push([w, s]); } }
let flyT = 20;

// ---------- %75: yunuslar ----------
const DOL = [];
for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.visible = false; scene.add(g);
  add(new THREE.CapsuleGeometry(.38, 1.6, 4, 10), 0x6f8fa8, 0, 0, 0, g, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(.36, 8, 6).scale(1, .75, .9), 0xdfe8ee, 0, -.12, 0, g);
  add(new THREE.ConeGeometry(.08, .42, 6).scale(1, 1, .3), 0x5c7a92, 1.25, -.05, 0, g, 0, 0, -Math.PI / 2);
  add(new THREE.ConeGeometry(.22, .5, 4).scale(.4, 1, 1), 0x5c7a92, -.1, .48, 0, g, 0, 0, -.5);
  add(new THREE.BoxGeometry(.2, .05, .9), 0x5c7a92, -1.25, 0, 0, g);
  g.scale.setScalar(1.4); inkHull(g, .03); DOL.push({ g, ph: i * 1.3, r: 16 + i * 3 }); }

// ---------- %100: Kordon'dan denize atlayanlar ----------
const SK = [0xf0c9a5, 0xe3b48c, 0xc99a74], SW = [0xd96c9a, 0x4aa8c0, 0xe9c46a, 0xff8a5b, 0x9baa6b, 0xf6efe2];
const JUMP = [];
const JR = seeded(2024);
for (let i = 0; i < 12; i++) { // mayolu İzmirliler (people.js): kollar havada, denize atlar
  const rig = person(Object.assign(townLook(JR), { top: 'tank', topC: SW[i % SW.length], legs: 'shorts', pants: SW[(i + 2) % SW.length], shoes: 'shoe', shoeC: SK[i % 3], skin: SK[i % 3], over: null, bag: null, prop: null, glasses: null }));
  rig.armL.rotation.z = -2.6; rig.armR.rotation.z = 2.6; const g = rig.G; g.visible = false; scene.add(g);
  const z = -78 - i * 11 - rnd() * 4; JUMP.push({ g, z, x0: QX + 1 + rnd() * .6, x1: QX - 3 - rnd() * 6, t: -1, d: i * .55 + rnd() * .3 }); }
const FIN = { on: false, t: 0, done: localStorage.getItem('km-final') === '1' };
function setSwimming(j, k) { const x = j.x0 + (j.x1 - j.x0) * k, y = k < 1 ? Math.sin(k * Math.PI) * 2.2 + (1 - k) * 0 + k * (WY - .9) : WY - 1.1; j.g.position.set(x, y, j.z); j.g.rotation.z = k < 1 ? k * Math.PI * .9 : 0; }
function finale() {
  if (FIN.on) return; FIN.on = true; FIN.t = 0; CTRL.lock = true; H.vx = H.vz = 0;
  CTRL.cam = { pos: new THREE.Vector3(-30, 6, -60), look: new THREE.Vector3(-46, 0, -140) };
  for (const j of JUMP) { j.g.visible = true; j.t = -j.d; j.g.position.set(j.x0, 0, j.z); j.g.rotation.z = 0; }
  document.body.classList.add('fin'); [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, i * .22, 1.4, 'sine', .06));
  A.talk('Rıza Abi', ['Bak evlat... Körfez masmavi!', 'Yıllardır hayalini kurduk: Kordon\'dan denize atlamak!']);
}
// oyuncu da atlayabilir
const SWIM = { on: false, t: 0, x: 0, z: 0 };
const DIVE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M8 13l5-8 4 3"/><circle cx="17" cy="4" r="1.6"/></svg>';
function dive() { SWIM.on = true; SWIM.t = 0; SWIM.x = H.x; SWIM.z = H.z; CTRL.lock = true; H.vx = H.vz = 0; A.whoosh();
  CTRL.cam = { pos: new THREE.Vector3(H.x + 6, 3.5, H.z + 6), look: new THREE.Vector3(H.x - 4, -.5, H.z) }; }
HOOKS.unshift(() => (A && KZ.clean >= 1 && !FIN.on && !SWIM.on && H.x < QX + 1.6 && H.z < -40 && H.z > -415 ? ['dive', DIVE, 'DENİZE ATLA', dive] : null));

addEventListener('km-korfez', e => { if (!A) return; const m = e.detail;
  if (m === .25) setTimeout(() => A.talk('Balıkçı Necati', ['Bak bak, balıklar zıplıyor! Su nefes alıyor.']), 1500);
  if (m === .5) setTimeout(() => A.talk('Martı Kaptan', ['Flamingolar geldi! Gediz\'den beri görmemiştim.', 'Kuzeydeki kum adacığına bak.']), 1500);
  if (m === .75) setTimeout(() => A.talk('Vapurcu', ['Vapurun yanında yunuslar var! Gözlerime inanamıyorum.']), 1500);
  if (m === 1) setTimeout(finale, 2500);
});

TICKS.push((dt, t) => {
  const c = KZ.shown;
  for (const f of FJ) { if (c < .25) { f.m.visible = false; continue; } if (f.t <= 0) { f.wait -= dt; if (f.wait < 0) { f.t = .01; f.x = QX - 3 - rnd() * 14; f.z = H.z - 20 + rnd() * 40; f.d = rnd() < .5 ? 1 : -1; } continue; }
    f.t += dt * 1.4; const k = f.t; f.m.visible = true; f.m.position.set(f.x + f.d * k * 1.2, WY + Math.sin(k * Math.PI) * 1.1, f.z); f.m.rotation.z = (k - .5) * -2 * f.d;
    if (k >= 1) { f.t = 0; f.m.visible = false; f.wait = 1.5 + rnd() * 3; } }
  FL.visible = c >= .5; FLY.visible = c >= .5 && flyT < 14;
  if (c >= .5) { flyT -= dt; if (flyT < -26) flyT = 14 + rnd() * 6; if (flyT < 14) { const k = (14 - flyT) / 40; FLY.position.set(-150 + k * 120, 22, -500 + k * 460); FLY.rotation.y = -.85; for (const [w, s] of WINGS) w.rotation.x = Math.sin(t * 5) * .5 * s; } }
  for (const d of DOL) { d.g.visible = c >= .75; if (!d.g.visible) continue; const a = t * .35 + d.ph, cx = -64, cz = H.z - 26;
    const jump = Math.max(0, Math.sin(t * 1.6 + d.ph * 2)); d.g.position.set(cx + Math.cos(a) * d.r, WY - .6 + jump * 1.6, cz + Math.sin(a) * d.r * 1.6); d.g.rotation.y = -a; d.g.rotation.z = Math.cos(t * 1.6 + d.ph * 2) * .6; }
  // final: insanlar sırayla koşup atlar, sonra suda yüzer
  const showJ = FIN.on || FIN.done;
  for (const j of JUMP) { if (!showJ) { j.g.visible = false; continue; } j.g.visible = true;
    if (FIN.on) { j.t += dt * .9; if (j.t < 0) { j.g.position.set(j.x0, 0, j.z); continue; } const k = Math.min(1, j.t); setSwimming(j, k); if (k >= 1 && !j.splash) { j.splash = 1; A.burstAt(j.x1, -.6, j.z, 22); A.splash && A.splash(); } }
    else setSwimming(j, 1);
    if (j.t >= 1 || !FIN.on) j.g.position.y = WY - 1.1 + Math.sin(t * 2 + j.z) * .08; }
  if (FIN.on) { FIN.t += dt; const k = Math.min(1, FIN.t / 9); CTRL.cam.pos.set(-30 - k * 4, 6 - k * 2, -60 - k * 90); CTRL.cam.look.set(-48, 0, -140 - k * 40);
    if (FIN.t > 11) { FIN.on = false; FIN.done = true; localStorage.setItem('km-final', '1'); CTRL.lock = false; CTRL.cam = null; document.body.classList.remove('fin');
      A.talk('Körfez', ['Körfez temiz! Artık sen de atlayabilirsin.', 'Gerçekte de mümkün: 2000\'de Büyük Kanal Projesi suyu büyük ölçüde temizlemişti. Kaynaklar kapanırsa körfez yine yüzülür.']); A.tick(); } }
  if (SWIM.on) { SWIM.t += dt; const k = Math.min(1, SWIM.t / .9), x = SWIM.x + (QX - 4 - SWIM.x) * k;
    if (SWIM.t < .9) { hero.G.position.set(x, Math.sin(k * Math.PI) * 2 + k * (WY - 1), SWIM.z); hero.G.rotation.z = k * 2.6; }
    else { if (!SWIM.sp) { SWIM.sp = 1; A.burstAt(x, -.6, SWIM.z, 30); A.splash && A.splash(); } hero.G.rotation.z = 0; hero.G.position.set(QX - 4, WY - 1.1 + Math.sin(t * 2) * .08, SWIM.z); }
    if (SWIM.t > 5) { SWIM.on = false; SWIM.sp = 0; H.x = QX + 1.4; hero.G.rotation.z = 0; CTRL.lock = false; CTRL.cam = null; A.float('Serin! 🌊', H.x, 2.6, H.z, 'big'); A.tick(); } }
});
export function initFauna(api) { A = api; if (KZ.clean >= 1 && !FIN.done) setTimeout(finale, 4000); }
if (location.search.includes('dbg')) window.__fa = { finale, dive, FIN, SWIM, DOL, FL };
