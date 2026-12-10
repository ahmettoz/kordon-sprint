// Sakin anlar: Kordon banklarında oturup körfezi izle; Kıbrıs Şehitleri'nde sokak müzisyeni.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, TICKS, SOLIDS, inkHull, hero, $ } from './k.js';
import { DOCK, PAS } from './pasaport.js';
import { STORY } from './story.js';
import { KORDON } from './kordon.js';
import { HOOKS } from './minigames.js';
import { MODE } from './mode.js';
import { person } from './people.js';

let A = null;
// ---------- Kordon bankları ----------
const BENCHES = []; for (let z = KORDON.z0 + 20; z < KORDON.z1 - 10; z += 31) BENCHES.push(z);
const SIT_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11h14M6 11v7M18 11v7M7 11V6h10v5"/></svg>';
const SIT = { on: false, z: 0, t: 0, removed: [], nt: 0, step: 0 };
const glow = document.createElement('div'); glow.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity 2.4s cubic-bezier(.16,1,.3,1);background:radial-gradient(120% 90% at 20% 40%,rgba(255,170,90,.32),rgba(217,108,154,.14) 55%,rgba(40,30,60,.22));mix-blend-mode:soft-light';
document.body.appendChild(glow);
const stand = document.createElement('button'); stand.className = 'pill'; stand.textContent = 'Kalk'; stand.hidden = true;
stand.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 112px);z-index:12;background:rgba(27,29,33,.7);backdrop-filter:blur(8px);padding:12px 26px;font-size:15px';
document.body.appendChild(stand);
function sit(z) {
  SIT.on = true; SIT.z = z; SIT.t = 0; SIT.step = 0; H.x = -38.55; H.z = z; H.vx = H.vz = 0; H.v = 0; H.h = -Math.PI / 2;
  SIT.removed = SOLIDS.filter(s => Math.abs(s[0] + 38.3) < 1 && Math.abs(s[1] - z) < 1.4); for (const s of SIT.removed) SOLIDS.splice(SOLIDS.indexOf(s), 1);
  CTRL.lock = true; CTRL.sit = true; CTRL.cam = { pos: new THREE.Vector3(-34, 2.7, z + 4.2), look: new THREE.Vector3(-70, 3.2, z - 7) };
  glow.style.opacity = 1; stand.hidden = false; A.whoosh();
  setTimeout(() => SIT.on && A.float('Körfez…', H.x - 3, 3, H.z, 'small'), 1400);
}
function up() {
  if (!SIT.on) return; SIT.on = false; CTRL.sit = false; CTRL.lock = false; CTRL.cam = null; SOLIDS.push(...SIT.removed); SIT.removed = [];
  H.x = -37.4; glow.style.opacity = 0; stand.hidden = true; A.tick();
}
stand.onclick = up;
addEventListener('keydown', e => { if (SIT.on && SIT.t > .6 && e.code !== 'KeyM') up(); });
HOOKS.push(() => { if (!A || H.x > -36 || H.x < -41) return null; const z = BENCHES.find(b => Math.abs(b - H.z) < 1.8); return z !== undefined ? ['sit', SIT_SVG, 'OTUR', () => sit(z)] : null; });
// oturunca yumuşak pentatonik arpej (D majör pentatonik), kamera hafifçe süzülür
const PENT = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99];
function sitTick(dt) {
  SIT.t += dt; if (CTRL.cam) { CTRL.cam.pos.set(-34 + Math.sin(SIT.t * .08) * .8, 2.7 + Math.sin(SIT.t * .11) * .25, SIT.z + 4.2 - Math.min(SIT.t, 8) * .12); }
  SIT.nt -= dt; if (SIT.nt <= 0) { SIT.nt = .62; const s = SIT.step++, f = PENT[[0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 5, 7, 6, 4, 3, 2][s % 16]], fade = Math.min(1, SIT.t / 4);
    A.tone(f, 0, 1.6, 'sine', .035 * fade); if (s % 4 === 0) A.tone(f / 2, 0, 2.4, 'triangle', .03 * fade); }
}
// ---------- sokak müzisyeni (Kıbrıs Şehitleri) ----------
const MUS = { x: 47.3, z: -287, nt: 0, step: 0 };
const MG = new THREE.Group(); MG.position.set(MUS.x, 0, MUS.z); MG.rotation.y = Math.PI / 2; scene.add(MG);
{ const m = (geo, c, x, y, z, p = MG) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); p.add(o); return o; };
  m(new THREE.CylinderGeometry(.28, .28, .5, 10), 0x6e5a4a, 0, .25, 0); // tabure
  const rig = person({ name: 'Müzisyen', skin: 0xe3b48c, hair: 0x3a2c25, hairStyle: 'long', hat: 'bucket', hatC: 0x2a2420, top: 'shirt', topC: 0x9baa6b, facial: 'beard', facialC: 0x3a2c25, pants: 0x3e5566, eyes: 'sleepy', shoes: 'boot', shoeC: 0x5a3e2a }); MG.add(rig.G); MUS.rig = rig;
  rig.body.position.y = -.22; for (const l of [rig.legL, rig.legR]) l.rotation.x = -1.45; for (const n of [rig.kneeL, rig.kneeR]) n.rotation.x = 1.4;
  rig.armL.rotation.set(-1.15, 0, .55); rig.elbowL.rotation.x = -.6; rig.armR.rotation.x = -.75; rig.elbowR.rotation.x = -.5;
  const gt = new THREE.Group(); gt.position.set(.05, .8, .34); gt.rotation.z = .9; MG.add(gt); m(new THREE.CylinderGeometry(.22, .22, .1, 14).rotateX(Math.PI / 2), 0xc98a4e, 0, 0, 0, gt); m(new THREE.BoxGeometry(.06, .7, .04), 0x5a3e2a, 0, .42, 0, gt);
  MUS.arm = rig.armR;
  const cs = m(new THREE.BoxGeometry(.9, .1, .4), 0x2a2420, 0, .05, 1.1); m(new THREE.BoxGeometry(.8, .02, .32), 0xd96c9a, 0, .11, 0, cs);
  for (let i = 0; i < 5; i++) m(new THREE.CylinderGeometry(.04, .04, .01, 8), 0xe9c46a, -.3 + i * .14, .13, (i % 2) * .08 - .04, cs);
  inkHull(MG, .03); SOLIDS.push([MUS.x, MUS.z, .7]); }
const HIC = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33]; // re hicaz
const MEL = [4, 3, 2, 1, 2, 3, 4, 4, 5, 4, 3, 2, 1, 0, 1, 0];
function musTick(dt, t) {
  const d = Math.hypot(H.x - MUS.x, H.z - MUS.z); MUS.arm.rotation.z = Math.sin(t * 9) * .25; MG.children[1].rotation.z = Math.sin(t * 2.2) * .05;
  if (d > 38) return; MUS.nt -= dt; if (MUS.nt > 0) return; MUS.nt = .34; const v = Math.pow(1 - d / 38, 2), s = MUS.step++;
  A.tone(HIC[MEL[s % 16]], 0, .5, 'triangle', .08 * v); if (s % 2 === 0) A.tone(HIC[0] / 2, 0, .3, 'sine', .05 * v);
  if (s % 8 === 0 && d < 14) A.float('♪', MUS.x + (Math.random() - .5), 2.4, MUS.z, 'small');
}
// bakırcılar: uzaktan gelen çekiç sesi (tık tık, ara ara durur)
const BAK = { x: 116, z: -14, nt: 0, n: 0 };
function bakTick(dt) {
  const d = Math.hypot(H.x - BAK.x, H.z - BAK.z); if (d > 30) return; BAK.nt -= dt; if (BAK.nt > 0) return;
  const v = Math.pow(1 - d / 30, 2), f = 1900 + Math.random() * 500; A.tone(f, 0, .09, 'square', .035 * v, f * .7); A.tone(f * 1.51, 0, .22, 'sine', .03 * v);
  BAK.n++; BAK.nt = BAK.n % 7 === 0 ? 1.4 + Math.random() : .26 + Math.random() * .06;
}
// çaycı: ince belli bardak şıngırtısı, ara ara
const CAY = { x: 80, z: -2.8, nt: 1 };
function cayTick(dt) {
  const d = Math.hypot(H.x - CAY.x, H.z - CAY.z); if (d > 22) return; CAY.nt -= dt; if (CAY.nt > 0) return;
  const v = Math.pow(1 - d / 22, 2), f = 2900 + Math.random() * 700; A.tone(f, 0, .35, 'sine', .03 * v); A.tone(f * 1.34, .015, .25, 'sine', .018 * v);
  if (Math.random() < .5) { A.tone(f * 1.08, .12, .3, 'sine', .022 * v); } CAY.nt = 1.6 + Math.random() * 3;
}
// ---------- vapur yolculuğu: Pasaport'tan körfeze bir tur ----------
const FERRY_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h18l-2 4H5zM6 15V10h12v5M9 10V7h4v3"/><path d="M2 21c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/></svg>';
const RIDE = { on: false, t: 0, T: 75, nt: 0, step: 0, cx: 0, cz: 0, rx: 50, rz: 42 };
const ss = u => u * u * (3 - 2 * u), DECK = new THREE.Vector3();
function horn() { A.tone(147, 0, 1.3, 'sawtooth', .05); A.tone(110, 0, 1.3, 'square', .035); A.tone(147, 1.5, .7, 'sawtooth', .045); A.tone(110, 1.5, .7, 'square', .03); }
function ride() { dispatchEvent(new CustomEvent('km-ferry'));
  RIDE.on = true; RIDE.t = 0; RIDE.step = 0; RIDE.cx = DOCK.x - RIDE.rx; RIDE.cz = DOCK.z; CTRL.lock = true;
  CTRL.cam = { pos: new THREE.Vector3(DOCK.x + 14, 9, DOCK.z + 16), look: new THREE.Vector3(DOCK.x, 2, DOCK.z) };
  glow.style.opacity = .7; stand.textContent = 'İn'; stand.hidden = false; horn(); A.float('Vapur kalkıyor!', H.x, 3, H.z, 'big');
}
function land() {
  if (!RIDE.on) return; RIDE.on = false; DOCK.F.position.set(DOCK.x, -.2, DOCK.z); DOCK.F.rotation.y = 0;
  H.x = -72; H.z = PAS.z; H.h = Math.PI / 2; hero.G.visible = true; CTRL.lock = false; CTRL.cam = null; glow.style.opacity = 0; stand.hidden = true; stand.textContent = 'Kalk'; A.tick();
}
function rideTick(dt, t) {
  RIDE.t += dt; const u = Math.min(1, RIDE.t / RIDE.T), a = Math.PI * 2 * ss(u), F = DOCK.F;
  const x = RIDE.cx + Math.cos(a) * RIDE.rx, z = RIDE.cz + Math.sin(a) * RIDE.rz, tx = -Math.sin(a) * RIDE.rx, tz = Math.cos(a) * RIDE.rz;
  F.position.x = x; F.position.z = z; const want = Math.atan2(tx, tz); F.rotation.y += Math.atan2(Math.sin(want - F.rotation.y), Math.cos(want - F.rotation.y)) * Math.min(1, dt * 2);
  const ca = F.rotation.y + 2.1 + Math.sin(RIDE.t * .07) * .7, r = 24 + Math.sin(RIDE.t * .05) * 5;
  CTRL.cam.pos.set(x + Math.sin(ca) * r, 8 + Math.sin(RIDE.t * .09) * 2, z + Math.cos(ca) * r); CTRL.cam.look.set(x + Math.sin(F.rotation.y) * 8, 2.5, z + Math.cos(F.rotation.y) * 8);
  hero.G.position.copy(DOCK.F.localToWorld(DECK.set(1.3, 4.08, 5.2))); hero.G.rotation.y = F.rotation.y + Math.PI / 2; // güvertede, denize bakıyor
  RIDE.nt -= dt; if (RIDE.nt <= 0) { RIDE.nt = .7; const s = RIDE.step++, fade = Math.min(1, RIDE.t / 5) * Math.min(1, (RIDE.T - RIDE.t) / 5); A.tone(PENT[[0, 4, 2, 5, 3, 1, 4, 7, 6, 4, 2, 3][s % 12]], 0, 1.8, 'sine', .03 * fade); if (s % 3 === 0) A.tone(PENT[0] / 2, 0, 2.6, 'triangle', .028 * fade); }
  if (Math.abs(RIDE.t - RIDE.T * .5) < dt) A.float('Körfezin ortası', x, 6, z, 'big');
  if (u >= 1) { horn(); land(); }
}
stand.addEventListener('click', () => { if (RIDE.on) land(); });
HOOKS.push(() => { if (!A || RIDE.on || STORY.on || DOCK.leave > 0) return null; return H.x < -69 && H.z < PAS.z - 2.5 && H.z > PAS.z - 6.5 ? ['ferry', FERRY_SVG, 'VAPURA BİN', ride] : null; });
TICKS.push((dt, t) => { if (!A) return; if (SIT.on) sitTick(dt); if (RIDE.on) rideTick(dt, t); musTick(dt, t); bakTick(dt); cayTick(dt); });
export function initMoments(api) { A = api; }
if (location.search.includes('dbg')) window.__mom = { SIT, BENCHES, sit, up, MUS, RIDE, ride, land };
