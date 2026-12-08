// Sakin anlar: Kordon banklarında oturup körfezi izle; Kıbrıs Şehitleri'nde sokak müzisyeni.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, TICKS, SOLIDS, inkHull, $ } from './k.js';
import { KORDON } from './kordon.js';
import { HOOKS } from './minigames.js';
import { MODE } from './mode.js';

let A = null;
// ---------- Kordon bankları ----------
const BENCHES = []; for (let z = KORDON.z0 + 20; z < KORDON.z1 - 10; z += 31) BENCHES.push(z);
const SIT_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11h14M6 11v7M18 11v7M7 11V6h10v5"/></svg>';
const SIT = { on: false, z: 0, t: 0, removed: [], nt: 0, step: 0 };
const glow = document.createElement('div'); glow.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity 2.4s cubic-bezier(.16,1,.3,1);background:radial-gradient(120% 90% at 20% 40%,rgba(255,170,90,.32),rgba(217,108,154,.14) 55%,rgba(40,30,60,.22));mix-blend-mode:soft-light';
document.body.appendChild(glow);
const stand = document.createElement('button'); stand.className = 'pill'; stand.textContent = 'Kalk'; stand.hidden = true;
stand.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 28px);z-index:12;background:rgba(27,29,33,.7);backdrop-filter:blur(8px);padding:12px 26px;font-size:15px';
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
  m(new THREE.CapsuleGeometry(.32, .45, 4, 10), 0x9baa6b, 0, 1.05, 0); m(new THREE.SphereGeometry(.28, 12, 10), 0xe3b48c, 0, 1.66, 0);
  m(new THREE.CylinderGeometry(.33, .33, .06, 14), 0x2a2420, 0, 1.86, 0); m(new THREE.CylinderGeometry(.2, .22, .2, 12), 0x2a2420, 0, 1.96, 0); // şapka
  for (const s of [-1, 1]) { const l = m(new THREE.CapsuleGeometry(.1, .4, 3, 6), 0x3e5566, s * .14, .55, .3); l.rotation.x = -1.4; }
  const gt = new THREE.Group(); gt.position.set(.05, 1.0, .32); gt.rotation.z = .9; MG.add(gt); m(new THREE.CylinderGeometry(.22, .22, .1, 14).rotateX(Math.PI / 2), 0xc98a4e, 0, 0, 0, gt); m(new THREE.BoxGeometry(.06, .7, .04), 0x5a3e2a, 0, .42, 0, gt);
  MUS.arm = m(new THREE.CapsuleGeometry(.08, .36, 3, 6), 0x9baa6b, .26, 1.1, .2); MUS.arm.rotation.x = -.9;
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
TICKS.push((dt, t) => { if (!A) return; if (SIT.on) sitTick(dt); musTick(dt, t); });
export function initMoments(api) { A = api; }
if (location.search.includes('dbg')) window.__mom = { SIT, BENCHES, sit, up, MUS };
