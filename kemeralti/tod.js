// Gün döngüsü (gece dahil): saat 07:00 sabah → öğle → 19:00 gün batımı → gece → (uyuyunca) ertesi sabah.
// CLOCK.h = oyun saati (7..31). Ay, yıldızlar, saat rozeti burada.
import * as THREE from '../js/three.module.min.js';
import { TICKS, VIS, CTRL, setTOD, TOD, scene, camera, $ } from './k.js';
import { MODE } from './mode.js';

export const CLOCK = { h: +localStorage.getItem('km-hour') || 9, day: localStorage.getItem('km-day') === null ? 1 : +localStorage.getItem('km-day'), rate: 1 / 40, hold: null, sleeping: false };
// saat → (p: gün batımı sıcaklığı, n: gece)
export function look(h) {
  h = ((h % 24) + 24) % 24;
  if (h >= 9 && h < 16) return [0, 0];
  if (h >= 16 && h < 19) return [(h - 16) / 3, 0];
  if (h >= 19 && h < 21) return [1, (h - 19) / 2];
  if (h >= 21 || h < 5) return [1, 1];
  if (h >= 5 && h < 7) return [1, 1 - (h - 5) / 2];
  return [1 - (h - 7) / 2, 0]; // 7..9 sabah sıcaklığı söner
}
let nudge = 0, saveT = 0;
TICKS.push(dt => {
  if (!MODE.exp || !document.body || document.body.classList.contains('intro')) return;
  if (!CLOCK.sleeping) { let nh = CLOCK.h + dt * CLOCK.rate; if (CLOCK.hold !== null && CLOCK.h <= CLOCK.hold) nh = Math.min(nh, CLOCK.hold); CLOCK.h = nh; }
  if (CLOCK.h >= 31) { CLOCK.h -= 24; CLOCK.day++; } // uyumadan sabah olduysa da yeni gün
  let [p, n] = look(CLOCK.h);
  const want = (CTRL.sit || CTRL.cam) && n === 0 && !CLOCK.sleeping ? .85 : 0; nudge += (want - nudge) * Math.min(1, dt * .25); p = Math.max(p, nudge);
  if (Math.abs(p - TOD.p) > .002 || Math.abs(n - TOD.n) > .002) setTOD(TOD.p + (p - TOD.p) * Math.min(1, dt * (CLOCK.sleeping ? 4 : .8)), TOD.n + (n - TOD.n) * Math.min(1, dt * (CLOCK.sleeping ? 4 : .8)));
  saveT -= dt; if (saveT <= 0) { saveT = 3; localStorage.setItem('km-hour', CLOCK.h.toFixed(2)); localStorage.setItem('km-day', CLOCK.day); }
});

// ---------- gök: ay + yıldızlar (gece görünür) ----------
const moonTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(.42, 'rgba(255,248,225,1)'); r.addColorStop(.5, 'rgba(255,240,200,.35)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export const MOON = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, fog: false, depthWrite: false })); MOON.scale.setScalar(46); MOON.visible = false; scene.add(MOON);
const SN = 420, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { const a = Math.random() * Math.PI * 2, e = .15 + Math.random() * 1.2, R = 600; sp[i * 3] = Math.cos(a) * Math.cos(e) * R; sp[i * 3 + 1] = Math.sin(e) * R; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * R; }
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const starM = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const STARS = new THREE.Points(sg, starM); STARS.frustumCulled = false; scene.add(STARS);
// ay batıdan (denizin üstünden) batar: gece yarısı tepede, sabaha karşı ufukta
export function moonPos(h) { h = ((h % 24) + 24) % 24; const u = ((h - 19 + 24) % 24) / 11; const a = Math.PI * Math.min(1, Math.max(0, u)); return [Math.cos(a) * 520, Math.sin(a) * 260 + 6, -120 - Math.sin(a) * 60]; }
VIS.push(() => {
  const n = TOD.n; STARS.position.copy(camera.position); starM.opacity = Math.max(0, n * 1.1 - .15);
  const [x, y, z] = moonPos(document.body.classList.contains('intro') ? 21.2 : CLOCK.h); MOON.position.set(camera.position.x + x, y, camera.position.z + z); MOON.material.opacity = Math.min(1, n * 1.4); MOON.visible = n > .02;
});

// ---------- saat rozeti ----------
const el = document.createElement('div'); el.id = 'clk'; el.hidden = true; $('hud').appendChild(el);
const css = document.createElement('style'); css.textContent = `#clk{position:absolute;top:max(14px,env(safe-area-inset-top));right:calc(max(14px,env(safe-area-inset-right)) + 54px);height:44px;display:flex;align-items:center;gap:7px;padding:0 13px;border-radius:999px;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);color:#fff;font:500 12px "Geist Mono",monospace;letter-spacing:.06em;pointer-events:none}
#clk i{font-style:normal;font-size:14px}#clk small{color:rgba(255,255,255,.6);font:inherit}body.intro #clk,body.photo #clk,body:not(.exp) #clk{display:none}`;
document.head.appendChild(css);
let lastTxt = '';
TICKS.push(() => {
  if (!MODE.exp) return; el.hidden = false; const h = ((CLOCK.h % 24) + 24) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
  const ic = h >= 20 || h < 6 ? '🌙' : h >= 17 ? '🌇' : '☀️'; const t = `<i>${ic}</i><small>${CLOCK.day < 1 ? "İLK GECE" : CLOCK.day + ". GÜN"}</small>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  if (t !== lastTxt) { lastTxt = t; el.innerHTML = t; }
});

if (location.search.includes('dbg')) window.__tod = { set: (p, n) => setTOD(p, n), skip: u => { CLOCK.h = u <= .4 ? 12 : 12 + (u - .4) / .3 * 7; }, hour: h => { CLOCK.h = h; }, CLOCK };
