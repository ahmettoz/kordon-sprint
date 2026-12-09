// Alsancak gece hayatı: 2 kulüp (neon tabela, kapı ışığı, gökyüzü ışıkları, bas sesi), kalabalık gece buraya yürür.
// Oyuncu kapıda "DANS ET" → ritim oyunu (16 vuruş, halka küçülürken tam zamanında bas).
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, TICKS, $, camera } from './k.js';
import { HOOKS } from './minigames.js';
import { CLOCK } from './tod.js';
import { CLUBS } from './crowd.js';

let A = null;
const hourNow = () => ((CLOCK.h % 24) + 24) % 24;
const night = () => { const h = hourNow(); return h >= 20 || h < 4.5; };
// fz: bina cephesi z, dir: cephenin baktığı yön (sokağa doğru)
const DEFS = [
  { ad: 'GECE MAVİSİ', x: 25, fz: -245.3, dir: -1, col: '#5cc3dc', c2: 0x5cc3dc, x0: -6, x1: 46 },
  { ad: 'MELTEM', x: 76, fz: -254.7, dir: 1, col: '#ff7eb6', c2: 0xd96c9a, x0: 54, x1: 100 },
];
function signTex(txt, col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#16141c'; g.beginPath(); g.roundRect(4, 4, 504, 120, 28); g.fill();
  g.font = '800 64px Geist, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 26; g.fillStyle = col; g.fillText(txt, 256, 68); g.shadowBlur = 8; g.fillStyle = '#fff'; g.fillText(txt, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const add = (m, o) => { m.position.set(...o); return m; };
for (const D of DEFS) {
  const G = new THREE.Group(); G.position.set(D.x, 0, D.fz); G.rotation.y = D.dir < 0 ? Math.PI : 0; scene.add(G);
  const fwd = .08; // cephenin önü (yerel +z = sokağa doğru)
  const signM = new THREE.MeshBasicMaterial({ map: signTex(D.ad, D.col), transparent: true });
  G.add(add(new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), signM), [0, 5.9, fwd + .25]));
  const doorM = new THREE.MeshBasicMaterial({ color: D.c2 });
  G.add(add(new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.7), new THREE.MeshBasicMaterial({ color: 0x0d0c12 })), [0, 1.35, fwd]));
  const frame = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 4, 4, Math.PI), doorM); frame.scale.set(1.05, 1.5, 1); frame.position.set(0, 1.25, fwd + .03); frame.rotation.z = 0; G.add(frame);
  for (const s of [-1, 1]) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(.08, 2.6, .08), doorM), [s * 1.05, 1.3, fwd + .03]); G.add(b); }
  // ip ve direkler
  const gold = tm(0xe9c46a), rope = tm(0xc95b4a);
  for (const s of [-1, 1]) { G.add(add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .95, 8), gold), [s * 1.9, .48, 1.5])); G.add(add(new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), gold), [s * 1.9, 1, 1.5])); }
  const rp = new THREE.Mesh(new THREE.TorusGeometry(1.9, .035, 4, 16, Math.PI), rope); rp.rotation.z = Math.PI; rp.scale.y = .2; rp.position.set(0, .92, 1.5); G.add(rp);
  // kapıcı
  const bouncer = new THREE.Group(); bouncer.add(add(new THREE.Mesh(new THREE.CapsuleGeometry(.36, .55, 4, 10), tm(0x1b1d21)), [0, 1.05, 0])); bouncer.add(add(new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 10), tm(0xb98462)), [0, 1.72, 0]));
  bouncer.add(add(new THREE.Mesh(new THREE.BoxGeometry(.42, .08, .12), tm(0x0d0c12)), [0, 1.75, .22])); bouncer.position.set(-1.55, 0, .7); G.add(bouncer);
  // yerde ışık havuzu + gökyüzüne iki projektör
  const pool = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: D.c2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); pool.position.set(0, .04, 3); G.add(pool);
  const beams = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.4, .12, 60, 12, 1, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: D.c2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.position.set(s * 2.4, 6, -1); G.add(b); return b; });
  const C = { ...D, G, signM, doorM, pool, beams, dz: D.fz + D.dir * 3.4, sz: D.fz + D.dir * 1.6 };
  CLUBS.push(C);
}
// ---------- bas sesi: yakındaysan duyulur ----------
let nextBeat = 0, beatN = 0;
function beatSound(v, n) {
  if (v < .01 || !A) return;
  A.tone(140, 0, .16, 'sine', .22 * v, 42); // kick
  if (n % 2) A.tone(7000, .25, .03, 'square', .012 * v); // hi-hat (arada)
  const bass = [55, 55, 65.4, 49][Math.floor(n / 4) % 4]; A.tone(bass * 2, .25, .2, 'sawtooth', .05 * v, bass * 2);
}
// ---------- dans oyunu ----------
const DN = { on: false, club: null, t0: 0, n: 0, hits: 0, perfect: 0, done: new Set() };
const BEAT = .5, TOTAL = 16;
const ui = document.createElement('div'); ui.id = 'dnc'; ui.hidden = true;
ui.innerHTML = '<div class="dnRing"><i></i><b></b></div><button id="dncBtn" class="pill">VURUŞ</button><span id="dncScore">0 / 16</span>';
$('hud').appendChild(ui);
const css = document.createElement('style'); css.textContent = `#dnc[hidden]{display:none!important}#dnc{position:absolute;right:max(24px,env(safe-area-inset-right));bottom:calc(24px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}
#dnc .dnRing{position:relative;width:120px;height:120px}#dnc .dnRing b{position:absolute;inset:34px;border-radius:50%;background:#fbf7f0;box-shadow:0 0 0 4px var(--c,#5cc3dc)}#dnc .dnRing i{position:absolute;inset:0;border-radius:50%;border:5px solid var(--c,#5cc3dc);opacity:.9}
#dnc #dncBtn{pointer-events:auto;font:700 16px Geist,Arial;letter-spacing:.06em;padding:14px 30px;border:0;border-radius:999px;background:#ff5b1f;color:#fff;box-shadow:0 6px 0 rgba(0,0,0,.2)}
#dnc #dncScore{font:500 12px "Geist Mono",monospace;letter-spacing:.1em;color:#fff;background:rgba(27,29,33,.6);padding:4px 10px;border-radius:999px}
#dnc.hit .dnRing b{animation:dnHit .25s cubic-bezier(.16,1,.3,1)}@keyframes dnHit{50%{transform:scale(1.25)}}
body.dance #actBtn,body.dance #bkBtn,body.dance #crBtn,body.dance #kzGoal{opacity:0!important;pointer-events:none!important}`;
document.head.appendChild(css);
const ringI = ui.querySelector('i'), scoreEl = ui.querySelector('#dncScore');
function startDance(C) {
  Object.assign(DN, { on: true, club: C, t0: performance.now() / 1000 + 1.2, n: 0, hits: 0, perfect: 0, judged: -1 });
  CTRL.lock = true; CTRL.dance = true; H.x = C.x + (Math.random() - .5) * 2; H.z = C.dz; H.h = C.dir > 0 ? Math.PI : 0;
  document.body.classList.add('dance'); ui.hidden = false; ui.style.setProperty('--c', C.col); scoreEl.textContent = `0 / ${TOTAL}`;
  A.talk('DJ', ['Hoş geldin! Halka küçülüp beyaz daireye değince bas.']);
}
function endDance() {
  DN.on = false; CTRL.lock = false; CTRL.dance = false; CTRL.cam = null; document.body.classList.remove('dance'); ui.hidden = true;
  const sc = DN.hits, tl = sc * 3 + DN.perfect * 2; DN.done.add(DN.club.ad + CLOCK.day);
  if (tl) A.gain(tl, 0, H.x, 2, H.z); A.burstAt(H.x, 2, H.z, 40); A.chime(5);
  A.talk(DN.club.ad, [sc >= 13 ? `Pist senin! ${sc}/${TOTAL} vuruş. İzmir geceleri böyle!` : sc >= 7 ? `Fena değil: ${sc}/${TOTAL}. Biraz daha pratik!` : `${sc}/${TOTAL}… Ritim yarın gelir, keyfine bak!`]);
  dispatchEvent(new CustomEvent('km-dance', { detail: sc }));
}
function hit() {
  if (!DN.on) return; const now = performance.now() / 1000, k = Math.round((now - DN.t0) / BEAT); if (k < 0 || k >= TOTAL || k === DN.judged) return;
  const off = Math.abs(now - (DN.t0 + k * BEAT)); DN.judged = k;
  if (off < .14) { DN.hits++; const perf = off < .07; if (perf) DN.perfect++; A.float(perf ? 'MÜKEMMEL!' : 'GÜZEL!', H.x, 2.8, H.z, perf ? 'big' : 'small'); A.chime(perf ? 4 : 2); ui.classList.remove('hit'); void ui.offsetWidth; ui.classList.add('hit'); A.burstAt(H.x, 1.6, H.z, perf ? 14 : 6); }
  else { A.float('kaçtı', H.x, 2.6, H.z, 'small'); }
  scoreEl.textContent = `${DN.hits} / ${TOTAL}`;
}
ui.querySelector('#dncBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hit(); });
addEventListener('keydown', e => { if (!DN.on || e.repeat) return; if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); hit(); } }, true);
const DISCO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M5 12h14M12 5v14M7 7l10 10M17 7L7 17"/></svg>';
HOOKS.unshift(() => {
  if (!A || DN.on || !night()) return null;
  for (const C of CLUBS) if (Math.hypot(H.x - C.x, H.z - C.dz) < 4.5) return ['dans', DISCO, DN.done.has(C.ad + CLOCK.day) ? 'TEKRAR DANS ET' : `${C.ad} · DANS ET`, () => startDance(C)];
  return null;
});
const lookV = new THREE.Vector3(), camV = new THREE.Vector3();
TICKS.push((dt, t) => {
  if (!A) return;
  const n = night(), h = hourNow(), glow = n ? 1 : Math.max(0, Math.min(1, (h - 18.5) / 1.5));
  let near = 1e9;
  for (const C of CLUBS) {
    C.signM.color.setScalar(.35 + glow * .65); C.doorM.color.set(C.c2).multiplyScalar(.4 + glow * .6 * (.75 + .25 * Math.sin(t * 12.566)));
    C.pool.material.opacity = glow * (.22 + .1 * Math.sin(t * 12.566));
    C.beams.forEach((b, i) => { b.material.opacity = glow * .09; b.rotation.z = Math.sin(t * .6 + i * 2) * .45; b.rotation.x = Math.cos(t * .45 + i) * .25; });
    near = Math.min(near, Math.hypot(H.x - C.x, H.z - C.dz));
  }
  // ritim: 120 bpm, mesafeyle azalan bas
  const now = performance.now() / 1000;
  if (now >= nextBeat) { nextBeat = (nextBeat && now - nextBeat < 1 ? nextBeat : now) + BEAT; beatN++; if (n) beatSound(DN.on ? 1 : Math.max(0, 1 - near / 34), beatN); }
  if (DN.on) {
    const C = DN.club, u = (now - DN.t0) / BEAT, k = Math.max(0, Math.ceil(u - .5)), f = k - u; // f: sıradaki vuruşa kalan (0..1)
    ringI.style.transform = `scale(${1 + Math.max(0, f) * 1.4 - .43})`; ringI.style.opacity = u < -1.5 ? 0 : .95;
    if (k >= TOTAL && u > TOTAL - .4) endDance();
    const a = Math.sin(t * .3) * 2.2; camV.set(C.x + a, 2.1, C.fz + C.dir * 7.6); lookV.set(C.x, 3.3, C.fz); CTRL.cam = { pos: camV, look: lookV };
    if (H.v > .1) H.vx = H.vz = 0;
  }
});
if (location.search.includes('dbg')) window.__clubs = { CLUBS, DN, startDance, hit, BEAT };
export function initClubs(api) { A = api; }
