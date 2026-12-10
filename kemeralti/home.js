// Evin: Kordon'da körfeze bakan apartman. Kapıda E'yi basılı tut → uyku sineması (ay Karşıyaka üstünden batar, güneş doğar) → yeni gün.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, hero, CTRL, TICKS, $, inkHull, SOLIDS, setCamYaw } from './k.js';
import { HOOKS } from './minigames.js';
import { CLOCK } from './tod.js';
import { inCar } from './cars.js';

let A = null;
export const HOME = { x: -7.95, z: -64, sx: -9.6 }; // kapı + önünde durma noktası
const onDay = [];
export function onNewDay(f) { onDay.push(f); }

// --- kapı, tabela, saksılar, balkon ışığı ---
{
  const G = new THREE.Group(); G.position.set(HOME.x, 0, HOME.z); G.rotation.y = -Math.PI / 2; scene.add(G);
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; };
  add(new THREE.BoxGeometry(2.2, 2.9, .25), tm(0xf4ece0), 0, 1.45, -.05); // kapı çerçevesi
  add(new THREE.BoxGeometry(1.4, 2.3, .2), tm(0x6f9fb3), 0, 1.15, .05); // mavi kapı
  add(new THREE.SphereGeometry(.06, 8, 6), tm(0xe9c46a), .5, 1.1, .2);
  add(new THREE.BoxGeometry(2.6, .14, 1), tm(0xd9cbb5), 0, .07, .45); // eşik
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.26, .2, .5, 10), tm(0xd08a6a), s * 1.5, .25, .5); add(new THREE.SphereGeometry(.4, 8, 6), tm(0xd96c9a), s * 1.5, .75, .5); }
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = '#FF5B1F'; g.beginPath(); g.roundRect(0, 0, 256, 96, 46); g.fill(); g.fillStyle = '#fff'; g.font = '600 46px Geist, Arial'; g.textAlign = 'center'; g.fillText('EVİN', 128, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .5), new THREE.MeshBasicMaterial({ map: t, transparent: true })); sg.position.set(0, 3.15, .1); G.add(sg);
  const lamp = add(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), 0, 2.75, .25);
  inkHull(G, .03);
}

// --- basılı tutma halkası ---
const css = document.createElement('style'); css.textContent = `#hold{position:fixed;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;z-index:15;pointer-events:none}#hold circle{transition:none}
#sleepFx{position:fixed;inset:0;z-index:14;pointer-events:none;opacity:0;transition:opacity 1.2s}#sleepFx:before,#sleepFx:after{content:'';position:absolute;left:0;right:0;height:11vh;background:#0d0f12}#sleepFx:before{top:0}#sleepFx:after{bottom:0}
#sleepFx.on{opacity:1}body.sleep #hud>*:not(#sleepFx){opacity:0!important;pointer-events:none!important;transition:opacity .6s}
#dayCard{position:fixed;inset:0;display:grid;place-items:center;z-index:16;pointer-events:none;opacity:0;transition:opacity .9s}#dayCard.on{opacity:1}
#dayCard b{font:500 clamp(42px,9vw,96px)/1 Geist,Arial;letter-spacing:-.03em;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.35)}#dayCard small{display:block;text-align:center;font:500 13px "Geist Mono",monospace;letter-spacing:.14em;color:#fff;margin-top:12px;opacity:.85}`;
document.head.appendChild(css);
const ring = document.createElement('div'); ring.id = 'hold'; ring.hidden = true; ring.innerHTML = '<svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="rgba(27,29,33,.6)" stroke="rgba(255,255,255,.2)" stroke-width="6"/><circle id="holdC" cx="42" cy="42" r="36" fill="none" stroke="#FF5B1F" stroke-width="6" stroke-linecap="round" stroke-dasharray="226" stroke-dashoffset="226" transform="rotate(-90 42 42)"/><text x="42" y="50" text-anchor="middle" font-size="24">🌙</text></svg>';
document.body.appendChild(ring);
const fx = document.createElement('div'); fx.id = 'sleepFx'; document.body.appendChild(fx);
const card = document.createElement('div'); card.id = 'dayCard'; document.body.appendChild(card);
const HOLD = { on: false, t: 0 }, SL = { on: false, t: 0, h0: 0, h1: 0 };
const BED_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/></svg>';
const hourNow = () => ((CLOCK.h % 24) + 24) % 24;
function canSleep() { const h = hourNow(); return h >= 18 || h < 6 || CLOCK.dayDone; }
function startHold() {
  if (!canSleep()) { A.talk('Rıza Abi', ['Daha gün bitmedi evlat! İşimiz var, akşam gelir yatarsın.']); return; }
  HOLD.on = true; HOLD.t = 0; ring.hidden = false;
}
function cancelHold() { if (!HOLD.on) return; HOLD.on = false; ring.hidden = true; }
addEventListener('keyup', e => { if (e.code === 'KeyE') cancelHold(); });
addEventListener('pointerup', cancelHold); addEventListener('pointercancel', cancelHold);
HOOKS.unshift(() => (A && !SL.on && !inCar() && Math.hypot(H.x - HOME.sx, H.z - HOME.z) < 2.6 ? ['ev', BED_SVG, canSleep() ? 'UYU · BASILI TUT' : 'EVİN', startHold] : null));

function startSleep() {
  SL.on = true; SL.t = 0; SL.h0 = CLOCK.h; SL.h1 = (CLOCK.h < 7 ? 7 : 31); // sabah 07:00'a kadar
  CTRL.lock = true; hero.G.visible = false; H.vx = H.vz = 0; document.body.classList.add('sleep'); fx.classList.add('on');
  // balkondan körfeze: karşıda Karşıyaka
  CTRL.cam = { pos: new THREE.Vector3(HOME.x - 1, 13, HOME.z + 6), look: new THREE.Vector3(-200, 10, HOME.z - 60) };
  CLOCK.sleeping = true; A.tone(392, 0, .6, 'sine', .05); A.tone(330, .5, .9, 'sine', .045); A.tone(262, 1.2, 1.4, 'sine', .04);
}
function endSleep() {
  SL.on = false; CLOCK.sleeping = false; CTRL.cam = null; CTRL.lock = false; hero.G.visible = true; H.x = HOME.sx; H.z = HOME.z; H.h = -1.24; setCamYaw(-1.4); // kordon'a dönük; kamera binanın içine girmesin
  document.body.classList.remove('sleep'); fx.classList.remove('on'); CLOCK.dayDone = false;
  card.innerHTML = `<div><b>${CLOCK.day}. Gün</b><small>GÜNAYDIN İZMİR</small></div>`; card.classList.add('on'); setTimeout(() => card.classList.remove('on'), 2600);
  A.chime(4); localStorage.setItem('km-day', CLOCK.day); localStorage.setItem('km-hour', CLOCK.h.toFixed(2));
  for (const f of onDay) f(CLOCK.day);
}
TICKS.push(dt => {
  if (!A) return;
  if (HOLD.on) { if (CTRL.input > .3 || Math.hypot(H.x - HOME.sx, H.z - HOME.z) > 3) { cancelHold(); return; } HOLD.t += dt; const k = Math.min(1, HOLD.t / 1.3); $('holdC').setAttribute('stroke-dashoffset', 226 * (1 - k)); if (k >= 1) { cancelHold(); startSleep(); } }
  if (SL.on) { SL.t += dt; const D = 11, k = Math.min(1, SL.t / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const h = SL.h0 + (SL.h1 - SL.h0) * e; if (h >= 31) { CLOCK.h = h - 24; } else CLOCK.h = h;
    if (SL.h1 === 31 && h >= 31 && !SL.rolled) { SL.rolled = true; CLOCK.day++; }
    // kamera yavaşça güneşin doğduğu yöne (sırtımız denize) değil, denize bakar; sonda hafif yükselir
    CTRL.cam.pos.set(HOME.x - 1 - k * 4, 13 + k * 3, HOME.z + 6 - k * 10);
    if (k >= 1) { SL.rolled = false; endSleep(); } }
});
if (/[?&]dbg/.test(location.search)) window.__home = { HOME, startSleep, SL, HOLD };
export function initHome(api) { A = api; }
