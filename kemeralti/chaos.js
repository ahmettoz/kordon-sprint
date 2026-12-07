// Silahsız kaos: yumruk, aranma yıldızları, polis kovalamacası, yakalanma.
import { MODE } from './mode.js';
import * as THREE from '../js/three.module.min.js';
import { scene, H, hero, CTRL, TICKS, walkable, $, isTouch, rnd } from './k.js';
import { hitPeople } from './crowd.js';
import { CARS, addCar, curCar, leaveCar, removeCar, sirOff } from './cars.js';
import { KORDON } from './kordon.js';

let A = null;
export const W = { heat: 0, stars: 0, unseen: 0, busted: 0 };

// ---------- HUD: yıldızlar ----------
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.6l-5.6 3.2 1.3-6.2L3 9.3l6.3-.7z"/></svg>';
const wanted = document.createElement('div'); wanted.id = 'wanted'; wanted.innerHTML = STAR.repeat(5); wanted.hidden = true;
function starsHud() { const s = wanted.children; for (let i = 0; i < 5; i++) s[i].classList.toggle('on', i < W.stars); wanted.hidden = W.stars === 0; }
export function setStars(n) { n = Math.max(0, Math.min(5, n)); if (n === W.stars) return; const up = n > W.stars; W.stars = n; starsHud(); if (up) { wanted.animate([{ transform: 'translateX(-50%) scale(1.35)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' }); A && A.alert(); } W.unseen = 0; }
function addHeat(v) { if (MODE.exp) return; W.heat = Math.min(5.9, W.heat + v); const n = Math.floor(W.heat); if (n > W.stars) setStars(n); }

// ---------- yumruk ----------
const FIST = '<svg viewBox="0 0 24 24" width="24" height="24" fill="#fff"><path d="M7 9.5a2 2 0 0 1 4 0V9a2 2 0 0 1 4 0v.6a2 2 0 0 1 4 .4V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-6-6v-3a2 2 0 0 1 2-2.5z"/></svg>';
const pb = document.createElement('button'); pb.id = 'punchBtn'; pb.innerHTML = FIST; pb.setAttribute('aria-label', 'Yumruk'); pb.hidden = true;
let lastPunch = 0;
function punch() {
  if (CTRL.car || CTRL.lock || CTRL.bike || performance.now() - lastPunch < 380) return; lastPunch = performance.now(); A.audio();
  CTRL.punchT = .32; A.whoosh();
  setTimeout(() => { const fx = Math.sin(H.h), fz = Math.cos(H.h); dispatchEvent(new CustomEvent('km-punch', { detail: { x: H.x + fx * .95, z: H.z + fz * .95, fx, fz } })); const n = hitPeople(H.x + fx * .95, H.z + fz * .95, 1.05, fx * 5.5, fz * 5.5, 3.6, 'punch', 1);
    if (n) { A.tone(140, 0, .12, 'square', .12, 60); A.tone(2400, 0, .04, 'square', .04); A.kick(); A.burstAt(H.x + fx * 1.1, 1.4, H.z + fz * 1.1, 10); } }, 110);
}
addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat) punch(); });
pb.addEventListener('pointerdown', e => { e.preventDefault(); pb.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'cubic-bezier(.16,1,.3,1)' }); punch(); });

// devirilen her insan: "ayy!" + ısı
addEventListener('km-ko', e => { const d = e.detail; if (!A) return; A.float(d.say, d.x, 2.4, d.z, 'small'); A.tone(620 + rnd() * 300, 0, .12, 'triangle', .07, 300);
  if (d.by === 'car') { addHeat(1.05); A.tone(110, 0, .2, 'sawtooth', .1, 50); } else addHeat(.55); });

// ---------- polis ----------
export const COPS = [];
const roadPts = () => { const z = Math.max(KORDON.z0 + 20, Math.min(KORDON.z1 - 6, H.z + (rnd() < .5 ? -1 : 1) * (70 + rnd() * 30))); return [rnd() < .5 ? KORDON.laneS : KORDON.laneN, z]; };
function spawnCop() {
  let x, z; if (H.z < -40) [x, z] = roadPts(); else { const a = rnd() * 6.28; x = H.x + Math.cos(a) * 60; z = H.z + Math.sin(a) * 60; for (let k = 0; k < 20 && !walkable(x, z, 1.2); k++) { const b = rnd() * 6.28; x = H.x + Math.cos(b) * 55; z = H.z + Math.sin(b) * 55; } if (!walkable(x, z, 1.2)) [x, z] = [-22, -40]; }
  const c = addCar(x, z, Math.atan2(H.x - x, H.z - z), { police: true }); c.vmax = 15; c.stuck = 0; COPS.push(c);
}
let siren = null;
function sirenOn() { const ctx = A && A.ctx(); if (!ctx || !ctx[0] || siren) return; const [AC, M] = ctx; const o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 760; lfo.frequency.value = 1.6; lg.gain.value = 170; lfo.connect(lg); lg.connect(o.frequency); g.gain.value = 0; o.connect(g); g.connect(M); o.start(); lfo.start(); siren = { o, lfo, g, AC }; }
function sirenOff() { if (!siren) return; const s = siren; siren = null; s.g.gain.setTargetAtTime(0, s.AC.currentTime, .1); setTimeout(() => { s.o.stop(); s.lfo.stop(); }, 500); }
function copTick(c, dt, t) {
  const dx = H.x - c.x, dz = H.z - c.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
  let dh = Math.atan2(Math.sin(want - c.h), Math.cos(want - c.h));
  const close = d < 7, vmax = (CTRL.car ? 13 + W.stars * 2.2 : 9) * (close && !CTRL.car ? .45 : 1);
  if (c.rev > 0) { c.rev -= dt; c.v += (-5 - c.v) * Math.min(1, dt * 4); dh = -dh; } else c.v += (vmax * (Math.abs(dh) > 1.2 ? .45 : 1) - c.v) * Math.min(1, dt * 1.6);
  c.h += Math.max(-2.2, Math.min(2.2, dh * 3)) * dt * Math.min(1, Math.abs(c.v) / 4) * Math.sign(c.v || 1);
  let nx = c.x + Math.sin(c.h) * c.v * dt, nz = c.z + Math.cos(c.h) * c.v * dt;
  if (!walkable(nx, nz, .9)) { if (walkable(nx, c.z, .9)) nz = c.z; else if (walkable(c.x, nz, .9)) nx = c.x; else { nx = c.x; nz = c.z; } c.stuck += dt; } else c.stuck = Math.max(0, c.stuck - dt);
  if (c.stuck > .8) { c.rev = 1; c.stuck = 0; }
  for (const o of CARS) { if (o === c) continue; const ex = nx - o.x, ez = nz - o.z, L = Math.hypot(ex, ez); if (L < 2.6 && L > 1e-4) { nx = o.x + ex / L * 2.6; nz = o.z + ez / L * 2.6; c.v *= .7; if (o === curCar()) { o.v *= .82; A.kick(); } } }
  if (!CTRL.car && d < 2.2 && d > 1e-3) { H.x = c.x + dx / d * 2.2; H.z = c.z + dz / d * 2.2; }
  c.x = nx; c.z = nz; c.G.position.set(c.x, 0, c.z); c.G.rotation.y = c.h;
  const wr = c.v * dt / .36; for (const w of c.G.userData.wheels) w.rotation.x += wr;
  const ph = Math.floor(t * 6) % 2; c.G.userData.sir[0].visible = ph === 0; c.G.userData.sir[1].visible = ph === 1;
  hitPeople(c.x, c.z, 1.5, Math.sin(c.h) * c.v * .5, Math.cos(c.h) * c.v * .5, 2.5, 'cop', 3);
  return d;
}
function bust() {
  W.busted = 1; const fine = Math.min(A.money(), Math.max(10, Math.round(A.money() * .15 / 5) * 5));
  if (curCar()) leaveCar(); CTRL.lock = true; A.tone(392, 0, .5, 'square', .06, 196);
  const cur = $('bust'); cur.querySelector('small').textContent = fine ? `CEZA ₺${fine}` : 'BU SEFERLİK UYARI';
  cur.hidden = false; cur.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
  setTimeout(() => { if (fine) A.spend(fine); for (const c of COPS) removeCar(c); COPS.length = 0; W.heat = 0; setStars(0); sirenOff();
    H.x = 6; H.z = -18; H.vx = H.vz = 0; hero.G.visible = true; CTRL.lock = false; W.busted = 0;
    cur.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).onfinish = () => { cur.hidden = true; };
    A.talk('Komiser Nail', ['Bir daha olmasın evlat, Kemeraltı huzurlu yerdir!']); }, 2400);
}
let near = 0, busting = 0;
TICKS.push((dt, t) => {
  if (!A || W.busted) return;
  pb.hidden = !isTouch || !!CTRL.car;
  if (W.stars > 0) {
    const want = Math.min(4, W.stars); while (COPS.length < want) spawnCop();
    let md = 1e9; for (const c of COPS) md = Math.min(md, copTick(c, dt, t));
    near = md;
    // görülmüyorsan yıldızlar söner
    if (md > 55) { W.unseen += dt; wanted.classList.add('blink'); if (W.unseen > 9) { W.heat = Math.max(0, W.stars - 1); setStars(W.stars - 1); while (COPS.length > Math.min(4, W.stars)) removeCar(COPS.pop()); } } else { W.unseen = 0; wanted.classList.remove('blink'); }
    // yakalanma: yayayken polis yanında ve sen yavaşsan
    if (!CTRL.car && md < 3.4 && H.v < 2.2) { busting += dt; if (busting > 1.1) { busting = 0; bust(); } } else busting = Math.max(0, busting - dt);
    if (W.stars) sirenOn(); if (siren) siren.g.gain.setTargetAtTime(Math.max(0, .05 * (1 - md / 90)), siren.AC.currentTime, .1);
  } else if (siren) sirenOff();
  W.heat = Math.max(Math.floor(W.heat), W.heat - dt * .05);
});
export function initChaos(api) { A = api; $('hud').appendChild(wanted); $('hud').appendChild(pb);
  const b = document.createElement('div'); b.id = 'bust'; b.hidden = true; b.innerHTML = '<b>YAKALANDIN</b><small></small>'; document.body.appendChild(b); }
if (location.search.includes('dbg')) window.__W = { W, setStars, addHeat, COPS, punch };
