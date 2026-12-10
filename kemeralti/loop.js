// Kemeraltı teslimat döngüsü: dükkândan al → müşteriye götür → ₺ kazan → kıyafet aç
import * as THREE from '../js/three.module.min.js';
import { initCrowd, crowdGatesChanged } from './crowd.js';
import { startAmbient } from './ambient.js';
import './seaside.js';
import './plaza.js';
import './kordon.js';
import './alsancak.js';
import './park.js';
import './backdrop.js';
import { MODE } from './mode.js';
import { initKorfez } from './korfez.js';
import { initIkna } from './ikna.js';
import { initFauna } from './fauna.js';
import { initGaleri } from './galeri.js';
import { initHome } from './home.js';
import { initDays, dayIntro } from './days.js';
import { initClubs } from './clubs.js';
import { initDava } from './dava.js';
import { initDedektif } from './dedektif.js';
import { initVaka } from './vaka.js';
import { startPrologue } from './prologue.js';
import { initExplore } from './explore.js';
import { initMoments } from './moments.js';
import './tod.js';
import './evening.js';
import './rihtim.js';
import { initLocals } from './locals.js';
import { initPhoto } from './photo.js';
import { unlockPark } from './park.js';
import './pasaport.js';
import { MINI, initMini } from './minigames.js';
import { initCars } from './cars.js';
import { initChaos } from './chaos.js';
import { STORY, TGT, initStory, giver } from './story.js';
import { unlockAlsancak } from './alsancak.js';
import { initMinimap } from './minimap.js';
import { initTaxi } from './taxi.js';
import { SPK as TALKER } from './anim.js';
import { initGarage } from './garage.js';
import { CTRL, CAMBOX, STREETS, COURTS, streetCenter, SOLIDS, scene, camera, H, hero, SHOP_SPOTS, TICKS, walkable, tm, $, rnd, pick, lerp, clamp, REDUCED, setOnStart, inkHull, setCamYaw } from './k.js';
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

const ACC = 0xff5b1f;
const LS = { tl: 'km-tl', n: 'km-n', xp: 'km-xp' };
const S = { tl: +localStorage.getItem(LS.tl) || 0, n: +localStorage.getItem(LS.n) || 0, xp: +localStorage.getItem(LS.xp) || 0, shown: 0, job: null, stage: 0, t0: 0 };
S.shown = S.tl;

// ---------- ürünler (çizilmiş ikonlar, emoji yok) ----------
const ITEMS = {
  boyoz: { ad: 'Boyoz', shop: 'BOYOZ', pay: 35, col: 0xe9c46a,
    svg: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="9" ry="6" fill="#f3d38a"/><path d="M12 14c0-2 2-2.5 3-1.5s.5 3.2-2 3.4S8.6 14 9.5 11.8 14 8.6 16.4 10" fill="none" stroke="#b9853f" stroke-width="1.6" stroke-linecap="round"/></svg>' },
  kumru: { ad: 'Kumru', shop: 'KUMRU', pay: 45, col: 0xd08a6a,
    svg: '<svg viewBox="0 0 24 24"><path d="M3 12c0-4 4-6 9-6s9 2 9 6z" fill="#e0a865"/><rect x="3" y="12" width="18" height="2.2" rx="1" fill="#d96c9a"/><rect x="3" y="14" width="18" height="1.8" rx=".9" fill="#9baa6b"/><path d="M3 16h18c0 2-3 3-9 3s-9-1-9-3z" fill="#e0a865"/></svg>' },
  paket: { ad: 'Paket', shop: null, pay: 55, col: 0xb98a5e,
    svg: '<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v9l-8 4-8-4z" fill="#d1a373"/><path d="M4 8l8 4 8-4M12 12v9" fill="none" stroke="#8a6440" stroke-width="1.4"/><path d="M8 6l8 4" stroke="#f6efe2" stroke-width="1.6"/></svg>' },
};
const PIN = '<svg viewBox="0 0 24 24"><path d="M12 22s7-7.2 7-12.2A7 7 0 0 0 5 9.8C5 14.8 12 22 12 22z" fill="#FF5B1F"/><circle cx="12" cy="9.8" r="2.6" fill="#fff"/></svg>';
const COIN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 7v10M10 10.5l5-2M10 13.5l5-2M10 17c3 0 5-1.5 5-4" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>';
$('wIc').innerHTML = COIN;

// ---------- kıyafetler (orta hedef) ----------
const CAPS = [{ at: 0, c: 0xd96c9a, ad: 'Pembe kasket' }, { at: 150, c: 0x6f9fb3, ad: 'Mavi kasket' }, { at: 400, c: 0x9baa6b, ad: 'Zeytin kasket' }, { at: 800, c: 0xe9c46a, ad: 'Altın kasket' }, { at: 1500, c: 0xf6efe2, ad: 'Beyaz kasket' }];
const nextCap = () => CAPS.find(c => c.at > S.tl);
function applyCap() { const best = CAPS.filter(c => c.at <= S.tl).pop(), sc = localStorage.getItem('km-cap'); const c = sc ? +sc : best.c; hero.body.children[2].material = tm(c); hero.body.children[3].material = tm(c); try { APRON.visible = !!localStorage.getItem('km-apron'); } catch (e) {} }
applyCap();

// ---------- ses (WebAudio, sentez) ----------
let AC = null, MASTER = null, MUTED = localStorage.getItem('km-mute') === '1';
function audio() { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); MASTER = AC.createGain(); MASTER.gain.value = MUTED ? 0 : 1; MASTER.connect(AC.destination); } catch (e) {} if (AC && AC.state === 'suspended') AC.resume(); }
const SPK = m => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/>${m ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'}</svg>`;
const muteBtn = document.createElement('button'); muteBtn.id = 'muteBtn'; muteBtn.className = 'pill'; muteBtn.hidden = true; muteBtn.setAttribute('aria-label', 'Ses'); muteBtn.innerHTML = SPK(MUTED);
function setMute(m) { MUTED = m; localStorage.setItem('km-mute', m ? '1' : '0'); muteBtn.innerHTML = SPK(m); if (MASTER) MASTER.gain.setTargetAtTime(m ? 0 : 1, AC.currentTime, .08); muteBtn.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); }
muteBtn.addEventListener('click', e => { e.stopPropagation(); audio(); setMute(!MUTED); }); addEventListener('keydown', e => { if (e.code === 'KeyM') { audio(); setMute(!MUTED); } });
function tone(f, t0, d, type = 'sine', g = .14, f2) { if (!AC) return; const o = AC.createOscillator(), v = AC.createGain(), t = AC.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v).connect(MASTER); o.start(t); o.stop(t + d + .05); }
const SFX = {
  pick() { tone(520, 0, .12, 'triangle', .16, 880); tone(990, .07, .14, 'sine', .1); },
  coin() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .07, .22, 'triangle', .12)); tone(196, 0, .25, 'sine', .12, 98); },
  tick() { tone(1400, 0, .03, 'square', .025); },
  flap(n = 3) { for (let i = 0; i < 8 + n * 2; i++) tone(140 + Math.random() * 160, i * .028 + Math.random() * .02, .045, 'triangle', .05, 90); },
  unlock() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, .35, 'triangle', .1)); },
};

// ---------- işaretçiler: yerde halka + üstte zıplayan ikon ----------
function iconTex(svg, ring) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  g.fillStyle = ring; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill();
  const im = new Image(); im.onload = () => { g.drawImage(im, 26, 26, 76, 76); t.needsUpdate = true; }; im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '));
  return t;
}
const TEX = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, iconTex(v.svg, '#FF5B1F')]));
TEX.pin = iconTex('<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#2a2420"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7z" fill="#2a2420"/></svg>', '#FF5B1F');
function marker() {
  const G = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.35, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .9, depthWrite: false }));
  ring.position.y = .05; G.add(ring);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .6, depthWrite: false })); pulse.position.y = .04; G.add(pulse);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 5, 24, 1, true), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 2.5; G.add(beam);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.boyoz, depthTest: false, transparent: true })); sp.scale.set(1.1, 1.1, 1); sp.position.y = 3; sp.renderOrder = 10; G.add(sp);
  G.visible = false; scene.add(G);
  return { G, ring, pulse, sp, beam };
}
const MK = marker();

// müşteri: küçük, el sallayan yerli figür (kendi tasarımımız)
function makePerson() {
  const G = new THREE.Group(), b = new THREE.Group(); G.add(b);
  const shirt = tm(0x6f9fb3), skin = tm(0xe8bf98);
  const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; b.add(o); return o; };
  const torso = mk(new THREE.CapsuleGeometry(.3, .45, 4, 10), shirt, 0, 1.02, 0);
  mk(new THREE.SphereGeometry(.28, 14, 10), skin, 0, 1.62, 0);
  const hair = mk(new THREE.SphereGeometry(.29, 14, 8, 0, 6.3, 0, 1.3), tm(0x3a2c25), 0, 1.66, -.02);
  for (const s of [-1, 1]) mk(new THREE.CapsuleGeometry(.1, .45, 3, 8), tm(0x4a4a55), s * .13, .38, 0);
  const armL = new THREE.Group(); armL.position.set(-.4, 1.3, 0); b.add(armL); const a1 = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .38, 3, 8), shirt); a1.position.y = -.27; armL.add(a1);
  const armR = new THREE.Group(); armR.position.set(.4, 1.3, 0); b.add(armR); const a2 = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .38, 3, 8), shirt); a2.position.y = -.27; armR.add(a2);
  inkHull(G, .032); G.visible = false; scene.add(G);
  return { G, b, armL, armR, torso, hair, shirt: [torso, a1, a2] };
}
const CUST = makePerson();
// kurye elindeki ürün
const HAND = new THREE.Mesh(new THREE.BoxGeometry(.34, .22, .3), tm(0xd1a373)); HAND.position.set(0, -.62, .14); HAND.visible = false; hero.armR.add(HAND);

// yön oku (yerde, kuryenin önünde)
const ARROW = (() => { const s = new THREE.Shape(); s.moveTo(0, .55); s.lineTo(.42, 0); s.lineTo(.17, 0); s.lineTo(.17, -.4); s.lineTo(-.17, -.4); s.lineTo(-.17, 0); s.lineTo(-.42, 0); s.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .85, depthWrite: false })); m.renderOrder = 5; scene.add(m); m.visible = false; return m; })();

// ---------- VFX: konfeti + uçan para ----------
const PARTS = []; const confGeo = new THREE.PlaneGeometry(.14, .09);
const CONF = [0xd96c9a, 0xa8d5e2, 0x9baa6b, 0xe9c46a, 0xff5b1f, 0xf6efe2].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
function burst(x, y, z, n = 46) {
  if (REDUCED) n = 12;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(confGeo, CONF[i % CONF.length]); m.position.set(x, y, z); const a = rnd() * 6.28, s = 2 + rnd() * 3.5; m.userData = { vx: Math.cos(a) * s, vy: 4 + rnd() * 4, vz: Math.sin(a) * s, rx: rnd() * 10, ry: rnd() * 10, life: 1.6 + rnd() }; scene.add(m); PARTS.push(m); }
}
function partsTick(dt) {
  for (let i = PARTS.length - 1; i >= 0; i--) { const m = PARTS[i], u = m.userData; u.life -= dt; if (u.steam) { m.scale.multiplyScalar(1 + dt * 1.5); m.material.opacity = .6 * u.life / .7; } else u.vy -= 9 * dt; u.vx *= .985; u.vz *= .985; if (u.vy < -1.5) u.vy = -1.5 - (u.vy + 1.5) * .5; m.position.x += u.vx * dt; m.position.y = Math.max(.03, m.position.y + u.vy * dt); m.position.z += u.vz * dt; m.rotation.x += u.rx * dt; m.rotation.y += u.ry * dt; if (u.life <= 0) { scene.remove(m); PARTS.splice(i, 1); } }
}
const v3 = new THREE.Vector3();
function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }
function floatText(txt, x, y, z, cls = '') {
  const el = document.createElement('div'); el.className = 'fx ' + cls; el.textContent = txt; document.body.appendChild(el);
  const [sx, sy] = toScreen(x, y, z); el.style.left = sx + 'px'; el.style.top = sy + 'px';
  el.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-34px) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-70px) scale(1)', opacity: 0 }], { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => el.remove();
}
function coinsToWallet(x, y, z, n = 7) {
  const [sx, sy] = toScreen(x, y, z), w = $('wIc').getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.className = 'coin'; el.innerHTML = COIN; document.body.appendChild(el);
    const ox = (rnd() - .5) * 90, oy = -30 - rnd() * 60;
    el.animate([{ transform: `translate(${sx}px,${sy}px) scale(.4)`, opacity: 0 }, { transform: `translate(${sx + ox}px,${sy + oy}px) scale(1)`, opacity: 1, offset: .3 }, { transform: `translate(${w.left + w.width / 2 - 13}px,${w.top + w.height / 2 - 13}px) scale(.7)`, opacity: 1 }],
      { duration: 900 + i * 70, easing: 'cubic-bezier(.35,0,0,1)', delay: i * 40 }).onfinish = () => { el.remove(); $('wIc').animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  }
}
let fovKick = 0;

// ---------- HUD ----------
function setObj(ic, txt) { $('oIc').innerHTML = ic; $('oTxt').textContent = txt; const o = $('obj'); o.hidden = false; o.classList.remove('pop'); void o.offsetWidth; o.classList.add('pop'); setTimeout(() => o.classList.remove('pop'), 500); }
function walletSub() { const n = nextCap(); $('wSub').textContent = n ? `${S.n} TESLİMAT · ${n.ad.toUpperCase()} ₺${n.at}` : `${S.n} TESLİMAT`; }
function money() { $('wMoney').textContent = '₺' + Math.round(S.shown); }

// ---------- seviye: çırak → kalfa → usta ----------
const NEED = lv => 20 + (lv - 1) * 15; // bir sonraki seviye için gereken xp
function lvOf(xp) { let lv = 1; while (xp >= NEED(lv)) { xp -= NEED(lv); lv++; } return { lv, cur: xp, need: NEED(lv) }; }
const TITLE = lv => lv <= 5 ? 'ÇIRAK' : lv <= 10 ? 'KALFA' : 'USTA';
const lvEl = document.createElement('div'); lvEl.id = 'lvl'; lvEl.hidden = true;
lvEl.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle id="lvRing" cx="22" cy="22" r="19" fill="none" stroke="#FF5B1F" stroke-width="4" stroke-linecap="round" transform="rotate(-90 22 22)" stroke-dasharray="119.4" stroke-dashoffset="119.4"/></svg><b id="lvN">1</b><span id="lvT">ÇIRAK</span>';
$('hud').appendChild(lvEl);
function lvHud() { const L = lvOf(S.xp); $('lvN').textContent = L.lv; $('lvT').textContent = TITLE(L.lv); $('lvRing').style.strokeDashoffset = 119.4 * (1 - L.cur / L.need); }

// ---------- konuşma balonu (tek seferde tek) ----------
const say = document.createElement('div'); say.id = 'say'; say.hidden = true; say.innerHTML = '<b id="sayN"></b><p id="sayT"></p>'; $('hud').appendChild(say);
let sayQ = [], sayCur = null, sayT0 = 0, sayK = 0;
// at: konuşanın yeri ({x,z,y?} ya da onu veren fonksiyon) → kafasının üstünde balon; yoksa / ekranda değilse sinema altyazısı
function talk(name, lines, at) { sayQ = lines.map(t => [name, t, at]); nextLine(); } // yeni konuşma eskisini keser: tek balon
const _sv = new THREE.Vector3();
function sayPlace() {
  let a = sayCur && sayCur[2]; if (typeof a === 'function') a = a(); let bub = false;
  if (a && !CTRL.cam) { _sv.set(a.x, a.y ?? 2.55, a.z); const d = _sv.distanceTo(camera.position); _sv.project(camera);
    if (d < 34 && _sv.z < 1 && Math.abs(_sv.x) < .86 && _sv.y < .82 && _sv.y > -.5) { bub = true; say.style.left = ((_sv.x + 1) / 2 * innerWidth).toFixed(1) + 'px'; say.style.top = ((1 - _sv.y) / 2 * innerHeight).toFixed(1) + 'px'; } }
  say.classList.toggle('bub', bub); say.classList.toggle('sub', !bub); if (!bub) { say.style.left = ''; say.style.top = ''; }
}
function nextLine() {
  const it = sayQ.shift(); sayCur = it || null; if (!it) { say.hidden = true; return; }
  say.hidden = false; $('sayN').textContent = it[0]; $('sayT').textContent = ''; sayT0 = performance.now(); sayK = 0;
  sayPlace(); say.animate([{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function sayTick() {
  if (!sayCur) return; sayPlace(); const el = (performance.now() - sayT0) / 1000, txt = sayCur[1], k = REDUCED ? txt.length : Math.min(txt.length, Math.floor(el * 45));
  if (k !== sayK) { if (k % 3 === 0 && k < txt.length) tone(700 + rnd() * 200, 0, .03, 'triangle', .03); sayK = k; $('sayT').textContent = txt.slice(0, k); }
  if (el > txt.length / 45 + 1.6 + txt.length * .03) nextLine();
}
function skipSay() { if (sayCur && sayK < sayCur[1].length) sayT0 = performance.now() - sayCur[1].length / 45 * 1000; else nextLine(); }
addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'KeyE') && !say.hidden) skipSay(); });
say.style.pointerEvents = 'auto'; say.addEventListener('pointerdown', skipSay);
TICKS.push(() => { if (TALKER.cur !== sayCur) { TALKER.cur = sayCur; TALKER.t0 = performance.now(); } }); // anim.js: kim konuşuyor (jest + ağız)

let SIGN = () => {};
// ---------- Rıza Abi'nin boyoz dükkânı (meydanın güneyinde) ----------
const SHOP = { x: 27, z: -29.5 }, ABI_P = { x: 27, z: -26.4 }, PICK = { x: 27, z: -24.6, name: 'RIZA USTA' };
{
  const G = new THREE.Group(); G.position.set(SHOP.x, 0, SHOP.z); scene.add(G);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const wall = tm(0xf3dad6), wood = tm(0xb98a5e), cream = tm(0xf6efe2), dk = tm(0x3b3632);
  add(new THREE.BoxGeometry(6.4, 3.4, 3.2), wall, 0, 1.7, 0);
  add(new THREE.BoxGeometry(6.8, .35, 3.6), cream, 0, 3.55, 0);
  add(new THREE.BoxGeometry(5.2, 2.2, .1), dk, 0, 1.6, 1.61);
  add(new THREE.BoxGeometry(5.6, 1, .9), wood, 0, .5, 1.95); add(new THREE.BoxGeometry(5.8, .1, 1.05), cream, 0, 1.05, 1.95);
  for (let i = 0; i < 10; i++) add(new THREE.CylinderGeometry(.17, .19, .08, 12), tm(0xe9c46a), -2.2 + (i % 5) * 1.1, 1.14, 1.75 + Math.floor(i / 5) * .38);
  // fırın ağzı (sıcak ışık)
  add(new THREE.CircleGeometry(.55, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffa25a }), 1.6, 1.3, 1.67);
  // tente
  const st = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6efe2' : '#d96c9a'; g.fillRect(i * 8, 0, 8, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; return t; })();
  const aw = add(new THREE.PlaneGeometry(6.4, 1.6).rotateX(-Math.PI / 2 + .45), tm(0xffffff, { map: st, side: THREE.DoubleSide }), 0, 3, 2.3);
  // tabela
  const sg = document.createElement('canvas'); sg.width = 512; sg.height = 96; const g = sg.getContext('2d');
  const sT = new THREE.CanvasTexture(sg); sT.colorSpace = THREE.SRGBColorSpace;
  SIGN = txt => { g.clearRect(0, 0, 512, 96); g.fillStyle = '#2f3b45'; g.beginPath(); g.roundRect(0, 0, 512, 96, 14); g.fill(); g.fillStyle = '#f6efe2'; g.font = `600 ${txt.length > 18 ? 38 : 46}px Geist, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 52); sT.needsUpdate = true; };
  SIGN(localStorage.getItem('km-usta') ? 'KEMERALTI BOYOZCUSU' : 'RIZA USTA · BOYOZ');
  add(new THREE.PlaneGeometry(5, .94), tm(0xffffff, { map: sT }), 0, 4.3, 1.5);
  for (let x = -2.6; x <= 2.6; x += .9) SOLIDS.push([SHOP.x + x, SHOP.z + .6, 1.5]);
  CAMBOX.push({ x: SHOP.x, z: SHOP.z + .9, ry: 0, hw: 3.4, hd: 2.3, h: 4.8 });
}
// Rıza Abi: göbekli, bıyıklı, önlüklü (bizim karakterimiz)
const ABI = (() => {
  const G = new THREE.Group(), b = new THREE.Group(); G.add(b); G.position.set(ABI_P.x, 0, ABI_P.z);
  const mk = (geo, m, x, y, z, p = b) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const skin = tm(0xe3b48c), shirt = tm(0xf6efe2), apron = tm(0x9baa6b);
  mk(new THREE.SphereGeometry(.46, 16, 12).scale(1, 1.15, .95), shirt, 0, 1.05, 0);
  mk(new THREE.SphereGeometry(.4, 14, 10, 0, 6.3, 0, 2).scale(1.05, 1.1, .7), apron, 0, .98, .16);
  mk(new THREE.SphereGeometry(.31, 16, 12), skin, 0, 1.78, 0);
  mk(new THREE.CapsuleGeometry(.05, .26, 3, 8).rotateZ(Math.PI / 2), tm(0x3a2c25), 0, 1.7, .29);
  mk(new THREE.SphereGeometry(.32, 14, 8, 0, 6.3, 0, 1.1), tm(0x8a8a8a), 0, 1.84, -.03);
  for (const s of [-1, 1]) { mk(new THREE.CapsuleGeometry(.12, .4, 3, 8), tm(0x4a4a55), s * .17, .35, 0); mk(new THREE.SphereGeometry(.035, 6, 6), tm(0x2a2420), s * .11, 1.82, .28); }
  const arm = s => { const p = new THREE.Group(); p.position.set(s * .5, 1.4, 0); b.add(p); mk(new THREE.CapsuleGeometry(.1, .42, 3, 8), shirt, 0, -.3, 0, p); return p; };
  const aL = arm(-1), aR = arm(1); inkHull(G, .035); scene.add(G); SOLIDS.push([ABI_P.x, ABI_P.z, .5]);
  return { G, b, aL, aR };
})();
// oyuncu dükkânın önünde başlar
H.x = 27; H.z = -18.5; H.h = Math.PI; hero.G.position.set(H.x, 0, H.z); hero.G.rotation.y = H.h;

// ---------- kapalı sokaklar: yol çalışması bariyeri (seviye ile açılır) ----------
const GATES = [
  { lv: 2, st: 'Han yolu', seg: 0, at: 7, ad: 'Han yolu ve Han avlusu' },
  { lv: 3, st: 'Kuzey aralık', seg: 0, at: 6, ad: 'Kuzey aralık ve küçük meydan' },
  { lv: 4, st: 'Anafartalar', seg: 2, at: 5, ad: 'Anafartalar\'ın devamı' },
  { lv: 4, st: 'Doğu aralık', seg: 0, at: 4, ad: 'Doğu aralık' },
  { lv: 5, st: 'Bakırcılar', seg: 0, at: 5, ad: 'Bakırcılar çarşısı' },
  { lv: 5, st: 'Bakırcılar', seg: 1, at: -7, ad: 'Bakırcılar çarşısı' },
];
const AREA = { 'Anafartalar:0': 1, 'Anafartalar:1': 1, 'Anafartalar:2': 4, 'Anafartalar:3': 4, 'Anafartalar:4': 4, 'Han yolu:0': 2, 'Kuzey aralık:0': 3, 'Kuzey aralık:1': 3, 'Doğu aralık:0': 4, 'Doğu aralık:1': 4, 'Bakırcılar:0': 5, 'Bakırcılar:1': 5, 'Han avlusu': 2, 'Küçük meydan': 3 };
function areaLv(x, z) {
  if (x > -44 && x < 40 && z > -32 && z < 32) return 1;
  for (const c of COURTS) if (Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hw) return AREA[c.n] || 1;
  const c = streetCenter(x, z); return c ? (AREA[c[3] + ':' + c[4]] || 1) : 9;
}
function lockTex(lv) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1b1d21'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 48, 15, Math.PI, 0); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(42, 48, 44, 32, 6); g.fill(); g.fillStyle = '#FF5B1F'; g.font = '600 22px Geist, Arial'; g.textAlign = 'center'; g.fillText('LV ' + lv, 64, 106); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const stripe = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#f6efe2'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#d0573f'; for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, 32); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
for (const gt of GATES) {
  const s = STREETS.find(q => q.n === gt.st), [ax, az] = s.p[gt.seg], [bx, bz] = s.p[gt.seg + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  const t = gt.at < 0 ? L + gt.at : gt.at, px = ax + ux * t, pz = az + uz * t, W = s.w + 1;
  const G = new THREE.Group(); G.position.set(px, 0, pz); G.rotation.y = Math.atan2(ux, uz); scene.add(G);
  const sm = tm(0xffffff, { map: stripe.clone() }); sm.map.repeat.x = W / 1.6; sm.map.needsUpdate = true;
  for (const y of [.55, 1.05]) { const o = new THREE.Mesh(new THREE.BoxGeometry(W, .26, .08), sm); o.position.y = y; o.castShadow = true; G.add(o); }
  for (const sx of [-W / 2 + .2, W / 2 - .2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.3, .1), tm(0x3b3632)); p.position.set(sx, .65, 0); G.add(p); }
  for (const sx of [-W / 4, W / 4]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.22, .6, 12), tm(0xff7a3d)); c.position.set(sx, .3, .6); c.castShadow = true; G.add(c); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex(gt.lv), transparent: true })); sp.scale.set(.9, .9, 1); sp.position.y = 2.1; G.add(sp);
  gt.G = G; gt.solids = [];
  for (let k = -W / 2; k <= W / 2 + .01; k += .5) { const c = [px + uz * k, pz - ux * k, .45]; SOLIDS.push(c); gt.solids.push(c); }
}
function openGates(lv, fx) {
  for (const gt of GATES) if (!gt.open && gt.lv <= lv) {
    gt.open = true; gt.solids.forEach(c => { const i = SOLIDS.indexOf(c); if (i >= 0) SOLIDS.splice(i, 1); });
    if (!fx) { gt.G.visible = false; continue; }
    crowdGatesChanged(); const p = gt.G.position; burst(p.x, 1.2, p.z, 40); let t = 0;
    const iv = setInterval(() => { t += .05; gt.G.scale.y = Math.max(.01, 1 - t * 1.8); gt.G.position.y = -t * .4; if (t > .6) { gt.G.visible = false; clearInterval(iv); } }, 30);
  }
}

// ---------- müşteriler (tekrar eden tipler) ----------
const PEOPLE = [{ ad: 'Nuri Amca', c: 0x6f9fb3, hair: 0xcfcfcf }, { ad: 'Leyla Abla', c: 0xd96c9a, hair: 0x3a2c25 }, { ad: 'Kemal Dayı', c: 0x9baa6b, hair: 0x5a4a3e }, { ad: 'Sevgi Teyze', c: 0xe9c46a, hair: 0xbdbdbd }, { ad: 'Selim', c: 0xa8d5e2, hair: 0x2a2420 }, { ad: 'Ayşe Hanım', c: 0xd08a6a, hair: 0x6b3e2e }];
const THANKS = ['Eline sağlık evlat!', 'Mis gibi, sıcacık!', 'Rıza\'ya selam söyle!', 'Aferin, tez geldin!', 'Oh, tam vaktinde!'];

// Türkçe ekler: ünlü uyumu (Teyze'yi, Abla'yı, Selim'i, Teyze'ye, Hanım'a)
function lastV(w) { const m = w.toLowerCase().match(/[aeıioöuü](?=[^aeıioöuü]*$)/); return m ? m[0] : 'e'; }
const endsV = w => /[aeıioöuü]$/i.test(w);
function acc(w) { const v = lastV(w), s = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[v]; return `${w}'${endsV(w) ? 'y' : ''}${s}`; }
function dat(w) { const v = lastV(w), s = 'aıou'.includes(v) ? 'a' : 'e'; return `${w}'${endsV(w) ? 'y' : ''}${s}`; }
// ---------- görev çeşitleri ----------
// normal: götür · sicak: soğumadan yetiştir · cay: dökmeden taşı · bul: müşteriyi kendin bul · malzeme: aktardan al getir
const CAY_SVG = '<svg viewBox="0 0 24 24"><path d="M8 5h8l-1.2 3.2c.9 1 1.2 2.4 1 4L15 19H9l-.8-6.8c-.2-1.6.1-3 1-4z" fill="#c0392b" opacity=".85"/><path d="M8 5h8" stroke="#2a2420" stroke-width="1.4"/><rect x="6" y="19" width="12" height="2" rx="1" fill="#b9a88f"/></svg>';
const SUSAM_SVG = '<svg viewBox="0 0 24 24"><path d="M7 7h10l2 13H5z" fill="#e5cdb4"/><path d="M7 7c1-3 9-3 10 0" fill="none" stroke="#8a6440" stroke-width="1.6"/><g fill="#8a6440"><ellipse cx="10" cy="13" rx=".8" ry="1.3"/><ellipse cx="13.5" cy="12" rx=".8" ry="1.3"/><ellipse cx="12" cy="16" rx=".8" ry="1.3"/></g></svg>';
const FIND_SVG = '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="#2a2420" stroke-width="2.4"/><path d="M15 15l5 5" stroke="#2a2420" stroke-width="2.6" stroke-linecap="round"/></svg>';
const ABI_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#2a2420"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7z" fill="#2a2420"/></svg>';
ITEMS.cay = { ad: 'Çay', pay: 50, col: 0xc0392b, svg: CAY_SVG }; ITEMS.susam = { ad: 'Susam', pay: 40, col: 0xe5cdb4, svg: SUSAM_SVG };
TEX.cay = iconTex(CAY_SVG, '#FF5B1F'); TEX.susam = iconTex(SUSAM_SVG, '#FF5B1F'); TEX.find = iconTex(FIND_SVG, '#FF5B1F');
// çay tepsisi (iki elde, gövdenin önünde)
const TRAY = new THREE.Group(); TRAY.position.set(0, 1.08, .42); TRAY.visible = false; hero.body.add(TRAY);
{ const t = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .03, 20), tm(0xb9a88f)); TRAY.add(t);
  TRAY.glasses = [-1, 0, 1].map(i => { const g = new THREE.Mesh(new THREE.CylinderGeometry(.045, .035, .13, 10), new THREE.MeshToonMaterial({ color: 0xc0392b, transparent: true, opacity: .85 })); g.position.set(i * .13, .08, i === 0 ? -.08 : .05); TRAY.add(g); return g; }); }
// HUD ölçer (sıcaklık / çay)
const meter = document.createElement('div'); meter.id = 'meter'; meter.hidden = true; meter.innerHTML = '<span id="mL"></span><i><b id="mB"></b></i>'; $('hud').appendChild(meter);
function meterSet(label, v) { meter.hidden = false; $('mL').textContent = label; $('mB').style.transform = `scaleX(${clamp(v, 0, 1)})`; meter.classList.toggle('low', v < .3); }
// geniş arama halkası (bul görevi)
const SEARCH = new THREE.Mesh(new THREE.RingGeometry(9.4, 10, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .35, depthWrite: false })); SEARCH.position.y = .06; SEARCH.visible = false; scene.add(SEARCH);

const FIRST_DROP = { x: 5, z: -13, name: 'SAAT KULESİ' };
function plazaSpots() { return [[-14, -18], [-18, 8], [12, 20], [-6, 22], [-34, -8], [-34, 10], [16, -22]].map(([x, z]) => ({ x, z, name: 'MEYDAN' })); }
function mid(p) { const c = streetCenter(p.x, p.z); if (c && c[2] < 5 && !walkable(p.x, p.z, 1.6)) { const k = Math.max(0, (c[2] - .6) / c[2]); return { ...p, x: lerp(p.x, c[0], k), z: lerp(p.z, c[1], k) }; } return p; }
function spots(lv) { return [...SHOP_SPOTS.filter(s => !s.court && walkable(s.x, s.z, .2)), ...plazaSpots()].map(mid).filter(s => areaLv(s.x, s.z) <= lv); }
function pickDrop(lv, min = 18, max = 70 + lv * 15) {
  const c = spots(lv).map(s => ({ s, d: Math.hypot(s.x - PICK.x, s.z - PICK.z) })).filter(o => o.d > min && o.d < max);
  const fresh = c.filter(o => areaLv(o.s.x, o.s.z) === lv && lv > 1), arr = fresh.length && rnd() < .6 ? fresh : c;
  return arr.length ? arr[Math.floor(rnd() * arr.length)].s : FIRST_DROP;
}
const ABI_LEG = { ...PICK, kind: 'abi' };
const ORDER = ['normal', 'sicak', 'cay', 'bul', 'malzeme'];
let FORCE = null;

// ---------- hikâyeler: kendi derdi olan sabit müşteriler ----------
const APRON = new THREE.Mesh(new THREE.SphereGeometry(.31, 14, 10, 0, 6.3, 0, 2).scale(1.02, 1.25, .7), tm(0x9baa6b)); APRON.position.set(0, 1.0, .1); APRON.visible = !!localStorage.getItem('km-apron'); hero.body.add(APRON);
const GLASSES = (() => { const G = new THREE.Group(); const m = tm(0x2a2420); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.09, .02, 6, 14), m); r.position.x = s * .11; G.add(r); } const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .02, .02), m); G.add(b); G.rotation.x = -Math.PI / 2; G.position.y = .78; G.scale.setScalar(1.6); G.visible = false; scene.add(G); return G; })();
const BUNDLE = { ad: 'Kumaş', pay: 0, col: 0xd96c9a }, APRON_IT = { ad: 'Önlük', pay: 0, col: 0x9baa6b };
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#FF5B1F"/></svg>';
function shopSpot(name, lv) { const s = spots(lv).filter(o => o.name === name); return s.length ? s[0] : pickDrop(lv, 15, 60); }
const NURI = { ...PEOPLE[0] }, LEYLA = { ...PEOPLE[1] }, TERZI = { ad: 'Terzi Vahap', c: 0x7b8fa0, hair: 0x2a2420 };
const BENCH = { x: -16, z: -9.6, name: 'BANK' }, HANT = { x: 84.5, z: 28.5, name: 'HAN' };
const STORIES = [
  { id: 'nuri', ad: 'Nuri Amca', lv: 2, steps: [
    () => ({ abi: ['Nuri Amca\'yı tanır mısın? Eski vapur kaptanı.', 'Her sabah Saat Kulesi\'nin yanındaki bankta oturur. Boyozunu götür.'], legs: [{ ...BENCH, who: NURI, label: 'Boyoz: Nuri Amca', end: ['Sağ ol evlat. Ben kırk yıl Karşıyaka vapurunu sürdüm, bilir misin?', 'Yarın yine gel, anlatacaklarım var.'] }], item: 'boyoz', pay: 50 }),
    () => ({ abi: ['Nuri Amca gözlüğünü kaybetmiş!', 'Dün Han avlusunda çay içiyordu, oraya bir bak.'], legs: [{ ...HANT, find: GLASSES, label: 'Gözlüğü bul', got: ['Buldum! Masanın dibine düşmüş.'] }, { ...BENCH, who: NURI, label: 'Gözlüğü Nuri Amca\'ya ver', end: ['Aaa gözlüğüm! Hiçbir şey görmüyordum valla.', 'Al şu harçlığı, Rıza\'ya da söyleme!'] }], item: 'boyoz', pay: 80 }),
    () => ({ abi: ['Nuri Amca seni soruyor, bir şey verecekmiş.'], legs: [{ ...BENCH, who: NURI, label: 'Nuri Amca\'ya git', end: ['Bu benim eski kaptan kasketim.', 'Artık senin evlat, iyi taşı!'] }], item: 'boyoz', pay: 30, cap: 0x2f3b55, capAd: 'Kaptan kasketi' }),
  ] },
  { id: 'leyla', ad: 'Leyla Abla', lv: 3, steps: [
    lv => { const k = shopSpot('KUMAŞ', lv); return { abi: ['Leyla Abla kumaşçıda, sabahtan beri bir şey yemedi.', 'Şu kumruyu ona götür.'], legs: [{ ...k, who: LEYLA, label: 'Kumru: Leyla Abla', end: ['Canım benim, ne düşüncelisin!', 'Bir ara uğra, sana bir işim var.'] }], item: 'kumru', pay: 55 }; },
    lv => { const k = shopSpot('KUMAŞ', lv), t = shopSpot('TERZİ', lv); return { abi: ['Leyla Abla seni bekliyor, terziye kumaş gidecekmiş.'], legs: [{ ...k, who: LEYLA, label: 'Leyla Abla\'ya git', give: BUNDLE, got: ['Bu top kumaşı Terzi Vahap\'a götür. Sana bir sürprizimiz var!'] }, { ...t, who: TERZI, label: 'Kumaşı terziye götür', end: ['Leyla\'nın kumaşı mı? Tamam evlat.', 'Önlüğün yarına hazır olur.'] }], item: 'kumru', pay: 60 }; },
    lv => { const t = shopSpot('TERZİ', lv); return { abi: ['Terzi Vahap çağırıyor, önlüğün hazırmış!'], legs: [{ ...t, who: TERZI, label: 'Terziye git', give: APRON_IT, got: ['Buyur, ölçüne göre diktim. Rıza\'ya göster!'] }, { ...PICK, abi: true, label: 'Önlüğü Rıza Abi\'ye göster', end: ['Ooo, bu önlük sana çok yakıştı!', 'Artık tam bir Kemeraltı esnafı oldun.'] }], item: 'kumru', pay: 40, apron: 1 }; },
  ] },
];
const SP = JSON.parse(localStorage.getItem('km-story') || '{}');
function storyJob(lv) {
  for (const st of STORIES) { const i = SP[st.id] || 0; if (i < st.steps.length && lv >= st.lv + i) { const d = st.steps[i](lv); return { mode: 'story', st, si: i, item: d.item, who: { ad: st.ad }, data: d, legs: [ABI_LEG, ...d.legs.map(o => ({ ...o, kind: 'sleg' }))] }; } }
  return null;
}
function legShow(L) {
  CUST.G.visible = false; GLASSES.visible = false; SEARCH.visible = false;
  if (L.who) showCust(L, L.who);
  if (L.find) { L.find.position.x = L.x; L.find.position.z = L.z; L.find.visible = true; MK.G.visible = false; SEARCH.visible = true; S.job.cx = L.x + 3; S.job.cz = L.z - 2; SEARCH.position.set(S.job.cx, .06, S.job.cz); }
  else { MK.G.visible = true; MK.G.position.set(L.x, 0, L.z); MK.sp.material.map = L.abi ? TEX.boyoz : TEX.pin; }
  setObj(STAR, `${S.job.st.ad} · ${L.label}`);
}
function storyArrive() {
  const j = S.job, L = leg();
  if (L.kind === 'abi') { S.leg = 1; S.t0 = performance.now(); SFX.pick(); abiWave = 1.2; talk('Rıza Abi', (pendingLines || []).concat(j.data.abi)); pendingLines = null; if (!leg().find && !leg().give) { HAND.material = tm(ITEMS[j.item].col); HAND.visible = true; } legShow(leg()); return; }
  if (S.leg < j.legs.length - 1) { // ara adım
    SFX.pick(); burst(H.x, 1.2, H.z, 22); if (L.find) L.find.visible = false;
    if (L.give) { HAND.material = tm(L.give.col); HAND.visible = true; } else if (L.find) { HAND.visible = false; }
    talk(L.who ? L.who.ad : 'Sen', L.got || []); S.leg++; legShow(leg()); return;
  }
  // son adım: ödül
  const d = j.data; SP[j.st.id] = j.si + 1; localStorage.setItem('km-story', JSON.stringify(SP));
  const gain = d.pay, L0 = lvOf(S.xp); S.tl += gain; S.n++; S.xp += 20; localStorage.setItem(LS.tl, S.tl); localStorage.setItem(LS.n, S.n); localStorage.setItem(LS.xp, S.xp);
  HAND.visible = false; MK.G.visible = false; SEARCH.visible = false; SFX.unlock(); burst(L.x, 1.8, L.z, 70); fovKick = 1; cheer = 1.6;
  floatText(`+₺${gain}`, L.x, 2.4, L.z, 'big'); setTimeout(() => floatText('hikâye +20 xp', L.x, 2.2, L.z, 'small'), 400); coinsToWallet(L.x, 1.8, L.z);
  talk(L.abi ? 'Rıza Abi' : L.who.ad, L.end);
  let wait = 3800;
  if (d.cap) { localStorage.setItem('km-cap', d.cap); setTimeout(() => { applyCap(); burst(H.x, 2, H.z, 50); setObj(STAR, `Yeni: ${d.capAd}`); }, 1500); }
  if (d.apron) { localStorage.setItem('km-apron', 1); setTimeout(() => { applyCap(); burst(H.x, 2, H.z, 50); setObj(STAR, 'Yeni: Kalfa önlüğü'); }, 1500); }
  const L1 = lvOf(S.xp); lvHud(); walletSub(); if (L1.lv > L0.lv) { wait = 5200; setTimeout(() => levelUp(L1.lv), 2600); }
  S.stage = 2; setTimeout(() => { if (S.stage === 2) begin(); }, wait);
}

function newJob() {
  const lv = lvOf(S.xp).lv, n = S.n;
  let mode = n < ORDER.length ? ORDER[n] : pick(['normal', 'sicak', 'sicak', 'cay', 'bul', 'malzeme', 'normal']);
  if (lv >= 6 && n % 3 === 0) mode = 'tezgah';
  if (FORCE) { mode = FORCE; FORCE = null; }
  if (mode === 'story' || (n >= 3 && n % 4 === 2 && mode !== 'tezgah')) { const sj = storyJob(lv); if (sj) return sj; if (mode === 'story') mode = 'normal'; }
  if (lv >= 11 && !U.own) mode = 'devir';
  if (mode === 'devir') return { mode, item: 'boyoz', who: { ad: 'Rıza Abi' }, legs: [ABI_LEG] };
  if (mode === 'tezgah') return { mode, item: 'boyoz', who: { ad: 'Rıza Abi' }, legs: [ABI_LEG] };
  const who = PEOPLE[n % PEOPLE.length];
  if (mode === 'malzeme') {
    const ak = spots(lv).filter(s => s.name === 'AKTAR' || s.name === 'BAHARAT'); const src = ak.length ? pick(ak) : pickDrop(lv, 15, 60);
    return { mode, item: 'susam', who: { ad: 'Rıza Abi' }, legs: [ABI_LEG, { ...src, kind: 'shop' }, { ...ABI_LEG, kind: 'abiEnd' }] };
  }
  const item = mode === 'cay' ? 'cay' : n === 0 || lv < 2 ? 'boyoz' : pick(['boyoz', 'kumru', 'paket', 'boyoz']);
  const to = n === 0 ? FIRST_DROP : mode === 'cay' ? pickDrop(lv, 18, 55) : pickDrop(lv);
  return { mode, item, who, legs: [ABI_LEG, { ...to, kind: 'cust' }] };
}
const leg = () => S.job.legs[S.leg];
function target() { return leg(); }
let pendingLines = null;
function begin() {
  S.job = newJob(); S.leg = 0; S.stage = 0;
  MK.sp.material.map = TEX[S.job.item] || TEX.boyoz; MK.G.visible = true; MK.G.position.set(PICK.x, 0, PICK.z); MK.G.scale.setScalar(1);
  CUST.G.visible = false; meter.hidden = true; SEARCH.visible = false;
  setObj(S.job.mode === 'story' ? STAR : ABI_SVG, S.job.mode === 'story' ? `${S.job.st.ad} · ${U.own ? 'Tezgâha' : 'Rıza Abi\'ye'} git` : U.own ? 'Tezgâha git' : 'Rıza Abi\'ye git');
}
function assignLines(j) {
  const w = j.who.ad, it = ITEMS[j.item], spot = j.legs[1].name;
  if (S.n === 0) return [`Al bakalım, ilk boyozun! ${w} Saat Kulesi'nin dibinde bekliyor.`, 'Soğutmadan götür, hadi!'];
  switch (j.mode) {
    case 'sicak': return [`Fırından yeni çıktı! ${w} sıcak istiyor, soğumadan yetiştir!`];
    case 'cay': return [`${w} çay söyledi. Tepsiyi al, koşma sakın, dökersin!`];
    case 'bul': return [`${w} ${it.ad.toLowerCase()} istedi ama adres vermedi.`, spot === 'MEYDAN' ? 'Meydanda bir yerlerde, bulursun.' : `${spot} dükkânının oralarda bir yerde. Gözünü dört aç!`];
    case 'malzeme': return [`Eyvah, susam bitti! ${spot === 'AKTAR' ? 'Aktardan' : spot + ' dükkânından'} bir torba alıp gel.`];
    default: return [pick([`${it.ad} hazır. ${w} bekliyor, koş!`, `Şunu ${dat(w)} götür evlat.`, `${w} yine ${it.ad.toLowerCase()} istemiş, hadi bakalım.`])];
  }
}
function showCust(p, w) { CUST.G.position.set(p.x, 0, p.z); CUST.G.visible = true; CUST.shirt.forEach(m => m.material = tm(w.c)); CUST.hair.material = tm(w.hair); }
function arrive() {
  if (S.job.mode === 'story') return storyArrive();
  const j = S.job, L = leg(), it = ITEMS[j.item];
  if (L.kind === 'abi') { // iş alındı
    if (j.mode === 'devir') { handover(); return; }
    if (j.mode === 'tezgah') { const lines = (pendingLines || []).concat(['Kalfam geldi! Ben fırına bakıyorum, tezgâh sende.', 'Müşteri ne isterse ona ver, bekletme!']); pendingLines = null; talk('Rıza Abi', lines); startShift(); return; }
    S.leg = 1; S.t0 = performance.now(); SFX.pick(); burst(H.x, 1.2, H.z, 18); abiWave = 1.2;
    const lines = (pendingLines || []).concat(assignLines(j)); pendingLines = null; talk('Rıza Abi', lines);
    const nx = leg();
    if (j.mode === 'malzeme') { MK.G.position.set(nx.x, 0, nx.z); MK.sp.material.map = TEX.susam; setObj(SUSAM_SVG, `Susam al: ${nx.name}`); return; }
    if (j.mode === 'cay') { TRAY.visible = true; TRAY.glasses.forEach(g => g.visible = true); j.glasses = 3; j.spill = 0; j.lh = H.h; }
    else { HAND.material = tm(it.col); HAND.visible = true; }
    if (j.mode === 'sicak') { const d = Math.hypot(nx.x - H.x, nx.z - H.z); j.T = d / 3.6 + 9; j.heat = 1; }
    showCust(nx, j.who);
    if (j.mode === 'bul') { MK.G.visible = false; SEARCH.visible = true; const a = rnd() * 6.28, r = 3 + rnd() * 4; j.cx = nx.x + Math.cos(a) * r; j.cz = nx.z + Math.sin(a) * r; SEARCH.position.set(j.cx, .06, j.cz); setObj(FIND_SVG, `${acc(j.who.ad)} bul`); }
    else { MK.G.position.set(nx.x, 0, nx.z); MK.sp.material.map = TEX.pin; setObj(PIN, `${it.ad}: ${j.who.ad}`); }
    return;
  }
  if (L.kind === 'shop') { // malzeme alındı, dükkâna dön
    S.leg = 2; SFX.pick(); burst(H.x, 1.2, H.z, 18); HAND.material = tm(it.col); HAND.visible = true;
    talk(L.name === 'AKTAR' ? 'Aktar' : L.name, ['Al evladım, Rıza Usta\'ya selam söyle.']);
    MK.G.position.set(PICK.x, 0, PICK.z); MK.sp.material.map = TEX.susam; setObj(ABI_SVG, 'Susamı Rıza Abi\'ye götür'); return;
  }
  finish(L);
}
function finish(L) {
  const j = S.job, it = ITEMS[j.item], secs = (performance.now() - S.t0) / 1000, d0 = Math.hypot(L.x - PICK.x, L.z - PICK.z);
  let pay = it.pay, bonus = 0, note = '';
  if (j.mode === 'sicak') { if (j.heat > .5) { bonus = 25; note = 'sıcacık bonus'; } else if (j.heat <= 0) { pay = Math.round(pay * .5 / 5) * 5; note = 'soğumuş…'; } }
  else if (j.mode === 'cay') { pay = Math.round(pay * j.glasses / 3 / 5) * 5; if (j.glasses === 3) { bonus = 20; note = 'tek damla dökmedin'; } }
  else if (j.mode === 'bul') { bonus = 15; note = 'buldun'; }
  else if (secs < d0 / 3.2 + 6) { bonus = Math.round(pay * .4 / 5) * 5; note = 'hızlı bahşiş'; }
  pay = Math.round(pay * (U.ups.firin ? 1.25 : 1));
  const gain = pay + bonus, L0 = lvOf(S.xp), before = S.tl; S.tl += gain; S.n++; S.xp += 10 + (bonus ? 5 : 0);
  localStorage.setItem(LS.tl, S.tl); localStorage.setItem(LS.n, S.n); localStorage.setItem(LS.xp, S.xp);
  HAND.visible = false; TRAY.visible = false; MK.G.visible = false; SEARCH.visible = false; meter.hidden = true; SFX.coin(); burst(L.x, 1.6, L.z); fovKick = 1;
  floatText(`+₺${gain}`, L.x, 2.4, L.z, 'big'); if (note) setTimeout(() => floatText(bonus ? `${note} +₺${bonus}` : note, L.x, 2.2, L.z, 'small'), 350);
  coinsToWallet(L.x, 1.8, L.z); cheer = 1.4;
  if (L.kind === 'abiEnd') { abiWave = 1.5; talk('Rıza Abi', ['Aferin evlat, susamsız boyoz olmaz!']); }
  else talk(j.who.ad, [j.mode === 'sicak' && j.heat <= 0 ? 'Biraz soğumuş ama olsun…' : j.mode === 'cay' && j.glasses < 3 ? 'Yarısı nerede bunun?' : j.mode === 'bul' ? 'Buldun beni ha! Aferin.' : THANKS[S.n % THANKS.length]]);
  const L1 = lvOf(S.xp); lvHud(); lvEl.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.16,1,.3,1)' });
  let wait = 1800;
  if (L1.lv > L0.lv) { wait = 3600; setTimeout(() => levelUp(L1.lv), 1200); }
  const un = CAPS.find(c => c.at > before && c.at <= S.tl);
  if (un) { wait += 1600; setTimeout(() => { applyCap(); SFX.unlock(); burst(H.x, 2, H.z, 50); setObj('<svg viewBox="0 0 24 24"><path d="M3 15c0-5 4-8 9-8s9 3 9 8z" fill="#2a2420"/><rect x="2" y="15" width="20" height="3" rx="1.5" fill="#2a2420"/></svg>', `Yeni: ${un.ad}`); }, wait - 1600); }
  walletSub(); S.stage = 2;
  setTimeout(() => { if (S.stage === 2) begin(); }, wait);
}
function failCay() {
  const j = S.job; TRAY.visible = false; CUST.G.visible = false; S.leg = 0; MK.G.visible = true; MK.G.position.set(PICK.x, 0, PICK.z); MK.sp.material.map = TEX.cay; meter.hidden = true;
  tone(300, 0, .3, 'sawtooth', .06, 150); talk('Rıza Abi', ['Eyvah, tepsi bomboş kaldı! Gel yenisini doldurayım.']); setObj(ABI_SVG, 'Yeni tepsi al');
}
function jobTick(dt, t) {
  const j = S.job; if (!j || S.stage === 2 || S.leg !== 1 || MINI.on || STORY.on) return;
  if (j.mode === 'sicak') { j.heat = Math.max(0, j.heat - dt / j.T); meterSet(j.heat > 0 ? 'SICAK' : 'SOĞUDU', j.heat); HAND.material = tm(j.heat > .5 ? 0xe9c46a : j.heat > 0 ? 0xd9c08a : 0xc9c3b0); if (j.heat > 0 && rnd() < dt * 8) steam(); }
  if (j.mode === 'cay') {
    const turn = Math.abs(wrapA(H.h - j.lh)) / Math.max(dt, .001); j.lh = H.h;
    j.spill += (H.v > 4.6 ? (H.v - 4.6) * .55 : 0) * dt + (turn > 5 && H.v > 2 ? .9 * dt : 0) - .18 * dt; j.spill = Math.max(0, j.spill);
    TRAY.rotation.z = Math.sin(t * 9) * j.spill * .25; TRAY.rotation.x = Math.sin(t * 7) * j.spill * .2;
    if (j.spill >= 1) { j.spill = 0; j.glasses--; TRAY.glasses[j.glasses].visible = false; tone(1800, 0, .08, 'triangle', .06); tone(1300, .05, .1, 'triangle', .05); floatText('Çay döküldü!', H.x, 2, H.z, 'small'); if (j.glasses <= 0) return failCay(); }
    meterSet(`ÇAY ${j.glasses}/3`, 1 - j.spill);
  }
  if (j.mode === 'bul' || (j.mode === 'story' && leg().find)) { const d = Math.hypot(j.cx - H.x, j.cz - H.z); SEARCH.material.opacity = .25 + Math.sin(t * 3) * .1; if (Math.hypot(leg().x - H.x, leg().z - H.z) < 7 && !MK.G.visible) { MK.G.visible = true; MK.G.position.set(leg().x, 0, leg().z); MK.sp.material.map = TEX.pin; SFX.pick(); floatText('İşte orada!', leg().x, 2.6, leg().z, 'small'); } }
}
const STEAM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6, depthWrite: false });
function steam() { const p = new THREE.Vector3(); HAND.getWorldPosition(p); const m = new THREE.Mesh(new THREE.SphereGeometry(.06, 6, 4), STEAM); m.position.copy(p).add(new THREE.Vector3(0, .15, 0)); m.userData = { vx: (rnd() - .5) * .3, vy: 1.4, vz: (rnd() - .5) * .3, rx: 0, ry: 0, life: .7, steam: 1 }; scene.add(m); PARTS.push(m); }
function levelUp(lv) {
  SFX.unlock(); burst(H.x, 2.2, H.z, 80); fovKick = 1;
  const el = document.createElement('div'); el.className = 'lvup'; el.innerHTML = `<small>SEVİYE ATLADIN</small><b>${lv}</b><span>${TITLE(lv)}</span>`; document.body.appendChild(el);
  el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }], { duration: 2400, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => el.remove();
  const g = GATES.filter(q => q.lv === lv);
  if (g.length) { openGates(lv, true); pendingLines = [`Aferin evlat, seviye ${lv}! ${g[0].ad} artık açık, oraya da iş var.`]; }
  else pendingLines = [`Seviye ${lv}! Az kaldı, yakında tezgâhı sana emanet edeceğim.`];
  if (lv === 2) pendingLines.push('Bundan sonra kumru ve paket işleri de gelecek.');
  if (lv === 6) pendingLines = ['Maşallah evlat, artık çırak değil KALFASIN!', 'Bundan sonra tezgâha da sen bakacaksın.'];
  if (lv >= 11 && !U.own) { pendingLines = null; FORCE = 'devir'; }
}
let cheer = 0, abiWave = 0;


// ---------- KALFA: tezgâh vardiyası (mini oyun) ----------
const POOL = [makePerson(), makePerson(), makePerson(), makePerson()];
const SLOTS = [[27, -24.7], [27.6, -22.9], [26.4, -21.2], [27.3, -19.5]];
const SH = { on: false, t: 0, served: 0, earned: 0, lost: 0, q: [], spawn: 0 };
const bar = document.createElement('div'); bar.id = 'tbar'; bar.hidden = true;
const TITEMS = ['boyoz', 'kumru', 'cay'];
bar.innerHTML = TITEMS.map((k, i) => `<button data-k="${k}"><span>${ITEMS[k].svg}</span><small>${i + 1}</small></button>`).join('');
document.body.appendChild(bar);
bar.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); serve(b.dataset.k, b); } });
addEventListener('keydown', e => { if (!SH.on) return; const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) serve(TITEMS[i], bar.children[i]); });
function newCust() {
  const p = POOL.find(o => !o.busy); if (!p) return; p.busy = true;
  const w = PEOPLE[Math.floor(rnd() * PEOPLE.length)], n = 1 + Math.floor(rnd() * (SH.served > 3 ? 3 : 2));
  const want = Array.from({ length: n }, () => TITEMS[Math.floor(rnd() * (SH.served > 1 ? 3 : 2))]);
  p.shirt.forEach(m => m.material = tm(w.c)); p.hair.material = tm(w.hair);
  const c = { p, w, want, got: 0, pat: 1, st: 'walk', x: 27 + (rnd() - .5) * 14, z: -11 };
  p.G.position.set(c.x, 0, c.z); p.G.visible = true;
  c.el = document.createElement('div'); c.el.className = 'order'; c.el.hidden = true; document.body.appendChild(c.el); drawOrder(c);
  SH.q.push(c);
}
function drawOrder(c) { c.el.innerHTML = `<i style="--p:${c.pat}"></i>` + c.want.map((k, i) => `<span class="${i < c.got ? 'ok' : ''}">${ITEMS[k].svg}</span>`).join(''); }
function serve(k, btn) {
  if (!SH.on) return; audio(); btn && btn.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], { duration: 250, easing: 'cubic-bezier(.16,1,.3,1)' });
  const c = SH.q[0]; if (!c || c.st !== 'wait') return;
  if (c.want[c.got] === k) {
    c.got++; tone(880 + c.got * 160, 0, .09, 'triangle', .1); drawOrder(c);
    hero.armR.rotation.x = -1.4;
    if (c.got >= c.want.length) {
      const pay = c.want.reduce((s, q) => s + Math.round(ITEMS[q].pay * .5), 0), tip = c.pat > .6 ? 10 : 0, g = pay + tip;
      SH.earned += g; SH.served++; S.tl += g; localStorage.setItem(LS.tl, S.tl); SFX.coin();
      const pp = c.p.G.position; burst(pp.x, 1.8, pp.z, 22); floatText(`+₺${g}`, pp.x, 2.3, pp.z, 'big'); coinsToWallet(pp.x, 1.8, pp.z, 4);
      leave(c, true);
    }
  } else { c.pat = Math.max(0, c.pat - .15); tone(160, 0, .18, 'square', .05); c.el.animate([{ transform: 'translate(-50%,-100%) translateX(-6px)' }, { transform: 'translate(-50%,-100%) translateX(6px)' }, { transform: 'translate(-50%,-100%)' }], { duration: 220 }); drawOrder(c); }
}
function leave(c, happy) {
  c.st = 'leave'; c.happy = happy; c.el.remove(); SH.q.splice(SH.q.indexOf(c), 1); SH.q.forEach((o, i) => o.slot = i);
  c.tx = 27 + (rnd() - .5) * 20; c.tz = -8;
  if (!happy) { SH.lost++; const pp = c.p.G.position; floatText('Bekledi, gitti…', pp.x, 2.2, pp.z, 'small'); tone(220, 0, .3, 'sawtooth', .05, 140); }
  SH.leaving = SH.leaving || []; SH.leaving.push(c);
}
function startShift() {
  Object.assign(SH, { on: true, t: 45, served: 0, earned: 0, lost: 0, q: [], spawn: .3, leaving: [] });
  document.body.classList.add('shift'); CTRL.lock = true; CTRL.cam = { pos: new THREE.Vector3(32.2, 3.6, -17.8), look: new THREE.Vector3(27.4, 1.3, -24.6) };
  H.x = 29.6; H.z = -26.1; H.vx = H.vz = 0; H.h = 0; MK.G.visible = false; ARROW.visible = false;
  bar.hidden = false; bar.animate([{ transform: 'translate(-50%,40px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
  setObj('<svg viewBox="0 0 24 24"><rect x="3" y="10" width="18" height="10" rx="2" fill="#2a2420"/><path d="M3 10l2-5h14l2 5" fill="#FF5B1F"/></svg>', 'Tezgâh vardiyası'); $('oMeta').textContent = '';
  S.stage = 3;
}
function endShift() {
  SH.on = false; bar.hidden = true; document.body.classList.remove('shift'); CTRL.lock = false; CTRL.cam = null; meter.hidden = true;
  SH.q.concat(SH.leaving || []).forEach(c => { c.p.G.visible = false; c.p.busy = false; c.el && c.el.remove(); }); SH.q = []; SH.leaving = [];
  const L0 = lvOf(S.xp); S.n++; S.xp += 6 * SH.served + 5; localStorage.setItem(LS.n, S.n); localStorage.setItem(LS.xp, S.xp); lvHud(); walletSub();
  talk('Rıza Abi', [SH.served >= 6 ? `Helal olsun! ${SH.served} müşteri, ₺${SH.earned} kasaya girdi.` : `${SH.served} müşteri, ₺${SH.earned}. Fena değil, daha hızlı olacağız!`]);
  fovKick = 1; burst(H.x, 2, H.z, 40);
  const L1 = lvOf(S.xp); let wait = 2600; if (L1.lv > L0.lv) { wait = 4200; setTimeout(() => levelUp(L1.lv), 1400); }
  S.stage = 2; setTimeout(() => { if (S.stage === 2) begin(); }, wait);
}
function shiftTick(dt, t) {
  if (!SH.on) return;
  SH.t -= dt; meterSet(`VARDİYA ${Math.max(0, Math.ceil(SH.t))}`, SH.t / 45);
  SH.spawn -= dt; if (SH.spawn <= 0 && SH.q.length < 4 && SH.t > 4) { newCust(); SH.spawn = 2.2 + rnd() * 2.5; }
  hero.armR.rotation.x = lerp(hero.armR.rotation.x, 0, 1 - Math.exp(-dt * 6)); H.h = 0;
  SH.q.forEach((c, i) => { c.slot = i; const [sx, sz] = SLOTS[i];
    const g = c.p.G, dx = sx - g.position.x, dz = sz - g.position.z, d = Math.hypot(dx, dz);
    if (d > .08) { const s = Math.min(d, dt * 2.8); g.position.x += dx / d * s; g.position.z += dz / d * s; g.rotation.y = Math.atan2(dx, dz); c.p.b.position.y = Math.abs(Math.sin(t * 9)) * .06; }
    else { c.p.b.position.y = 0; g.rotation.y = Math.PI; if (i === 0 && c.st === 'walk') { c.st = 'wait'; c.el.hidden = false; } }
    if (i === 0 && c.st === 'wait') { c.pat -= dt / (7 + c.want.length * 2.2); drawOrderP(c); if (c.pat <= 0) leave(c, false); }
    if (c.el && !c.el.hidden) { const [px, py] = toScreen(g.position.x, 2.35, g.position.z); c.el.style.left = px + 'px'; c.el.style.top = py + 'px'; } });
  (SH.leaving || []).forEach(c => { const g = c.p.G, dx = c.tx - g.position.x, dz = c.tz - g.position.z, d = Math.hypot(dx, dz); if (c.happy) c.p.armR.rotation.z = 2.5 + Math.sin(t * 8) * .3; if (d < .3) { g.visible = false; c.p.busy = false; c.p.armR.rotation.z = 0; c.done = true; } else { const s = dt * 3; g.position.x += dx / d * s; g.position.z += dz / d * s; g.rotation.y = Math.atan2(dx, dz); c.p.b.position.y = Math.abs(Math.sin(t * 9)) * .06; } });
  SH.leaving = (SH.leaving || []).filter(c => !c.done);
  if (SH.t <= 0 && !SH.q.some(c => c.st === 'wait' && c.got > 0)) endShift();
  else if (SH.t <= 0) { SH.q.filter(c => c.got === 0).forEach(c => leave(c, true)); }
}
function drawOrderP(c) { const i = c.el.firstChild; if (i) i.style.setProperty('--p', c.pat.toFixed(3)); }


// ---------- USTA: dükkân devri + büyütme ----------
const U = JSON.parse(localStorage.getItem('km-usta') || '{"own":0,"ups":{}}'); U.ups = U.ups || {};
const saveU = () => localStorage.setItem('km-usta', JSON.stringify(U));
const RETIRE = { x: 33.2, z: -24.6 };
function placeAbi() { if (U.own) { ABI.G.position.set(RETIRE.x, 0, RETIRE.z); ABI_P.x = RETIRE.x; ABI_P.z = RETIRE.z; const s = SOLIDS.find(o => o[2] === .5 && Math.abs(o[0] - 27) < .01 && Math.abs(o[1] + 26.4) < .01); if (s) { s[0] = RETIRE.x; s[1] = RETIRE.z; } } }
function handover() {
  S.stage = 3; CTRL.lock = true; MK.G.visible = false; ARROW.visible = false; $('oMeta').textContent = '';
  setObj(STAR, 'Dükkânın devri'); let a = 0; const t0 = performance.now();
  const orbit = setInterval(() => { a = (performance.now() - t0) / 1000; const r = 10, ang = -.75 + a * .12; CTRL.cam = { pos: new THREE.Vector3(SHOP.x + Math.sin(ang) * r, 4.2, SHOP.z + 4 + Math.cos(ang) * r), look: new THREE.Vector3(SHOP.x, 2.4, SHOP.z + 1.5) }; }, 30);
  talk('Rıza Abi', ['Evlat… otuz yıldır bu tezgâhtayım.', 'Sen geldin, dükkân şenlendi. Artık yoruldum.', 'Bu dükkân bundan sonra SENİN. Hakkını ver, ustam!']);
  setTimeout(() => { SIGN('KEMERALTI BOYOZCUSU'); SFX.unlock(); burst(SHOP.x, 4.3, SHOP.z + 2, 120); burst(H.x, 2, H.z, 60); fovKick = 1; }, 9000);
  setTimeout(() => { clearInterval(orbit); CTRL.cam = null; CTRL.lock = false; U.own = 1; saveU(); placeAbi(); S.n++; localStorage.setItem(LS.n, S.n);
    shopBtn.hidden = false; shopBtn.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
    talk('Rıza Abi', ['Ben şuradan seni izleyeceğim. Sağ üstteki DÜKKÂN düğmesinden dükkânı büyüt!']); S.stage = 2; setTimeout(() => { if (S.stage === 2) begin(); }, 3500); }, 12500);
}
const UPS = [
  { id: 'firin', ad: 'Taş fırın', d: 'Bütün işler %25 daha çok kazandırır.', p: 300, max: 1 },
  { id: 'kurye', ad: 'Kurye çırak', d: 'Sen yokken bile kazanır (dakikada ₺24).', p: 400, max: 3 },
  { id: 'cay', ad: 'Çay ocağı', d: 'Dükkâna çay köşesi (dakikada ₺18).', p: 350, max: 1 },
  { id: 'sube', ad: 'Saat Kulesi şubesi', d: 'İkinci dükkân: bütün kasa geliri 2 katı.', p: 1500, max: 1 },
];
const UP_IC = { firin: '<svg viewBox="0 0 24 24"><path d="M3 20V11a9 9 0 0 1 18 0v9z" fill="#b9a88f"/><path d="M7 20v-6a5 5 0 0 1 10 0v6z" fill="#2a2420"/><path d="M9 20c0-3 1.5-4 3-6 1.5 2 3 3 3 6z" fill="#FF5B1F"/></svg>', kurye: '<svg viewBox="0 0 24 24"><circle cx="12" cy="6" r="3.2" fill="#2a2420"/><path d="M6 21c0-6 2.5-9 6-9s6 3 6 9z" fill="#FF5B1F"/><rect x="13" y="13" width="7" height="6" rx="1" fill="#b98a5e"/></svg>', cay: CAY_SVG, sube: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="16" fill="#e5cdb4"/><circle cx="12" cy="7" r="2" fill="#fff" stroke="#2a2420"/><rect x="5" y="19" width="14" height="2" fill="#b9a88f"/></svg>' };
const rate = () => ((U.ups.kurye || 0) * 24 + (U.ups.cay ? 18 : 0)) * (U.ups.sube ? 2 : 1); // ₺/dk
const shopBtn = document.createElement('button'); shopBtn.id = 'shopBtn'; shopBtn.className = 'pill'; shopBtn.hidden = true; shopBtn.innerHTML = 'DÜKKÂN'; $('hud').appendChild(shopBtn); $('hud').appendChild(muteBtn);
const sheet = document.createElement('div'); sheet.id = 'sheet'; sheet.hidden = true; document.body.appendChild(sheet);
shopBtn.addEventListener('click', () => openSheet()); addEventListener('keydown', e => { if (e.code === 'KeyB' && U.own) sheet.hidden ? openSheet() : closeSheet(); if (e.code === 'Escape') closeSheet(); });
function openSheet() {
  audio(); sheet.hidden = false;
  sheet.innerHTML = `<header><b>Dükkânım</b><small>KASA GELİRİ · ₺${rate()}/DK</small><button id="shX" aria-label="Kapat">×</button></header>` + UPS.map(u => { const lv = U.ups[u.id] || 0, done = lv >= u.max, can = S.tl >= u.p;
    return `<div class="up${done ? ' done' : ''}"><span class="ic">${UP_IC[u.id]}</span><div><b>${u.ad}${u.max > 1 ? ` <i>${lv}/${u.max}</i>` : ''}</b><p>${u.d}</p></div><button data-id="${u.id}" ${done || !can ? 'disabled' : ''}>${done ? 'VAR' : '₺' + u.p}</button></div>`; }).join('');
  sheet.animate([{ transform: 'translate(-50%,30px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' });
  $('shX').onclick = closeSheet; sheet.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => buy(b.dataset.id));
}
function closeSheet() { sheet.hidden = true; }
function buy(id) {
  const u = UPS.find(o => o.id === id), lv = U.ups[id] || 0; if (lv >= u.max || S.tl < u.p) return;
  S.tl -= u.p; localStorage.setItem(LS.tl, S.tl); U.ups[id] = lv + 1; saveU(); SFX.unlock(); fovKick = 1; walletSub();
  applyUps(true); openSheet();
}
// kuryeler: çarşıda kutuyla dolaşan çıraklar
const COURIERS = []; const ROUTE = [[20, -6], [38, -4], [62, -7], [88, -3], [112, 4], [88, -3], [62, -7], [38, -4], [20, 8], [-10, 14], [-20, -14], [10, -20]];
function addCourier(fx) {
  const p = makePerson(); p.shirt.forEach(m => m.material = tm(0xff7a3d)); p.hair.material = tm(0x2a2420);
  const box = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .35), tm(0xd1a373)); box.position.set(0, 1.25, .35); p.b.add(box);
  const i = Math.floor(rnd() * ROUTE.length); p.G.position.set(ROUTE[i][0], 0, ROUTE[i][1]); p.G.visible = true; p.wi = (i + 1) % ROUTE.length; COURIERS.push(p);
  if (fx) burst(p.G.position.x, 1.5, p.G.position.z, 40);
}
let BRANCH = null;
function buildBranch() {
  const G = new THREE.Group(); G.position.set(-4, 0, -22); scene.add(G);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
  add(new THREE.BoxGeometry(2.6, 2.4, 1.8), tm(0xa8d5e2), 0, 1.2, 0); add(new THREE.BoxGeometry(3, .2, 2.2), tm(0xf6efe2), 0, 2.5, 0);
  add(new THREE.BoxGeometry(2.4, .9, .5), tm(0xb98a5e), 0, .45, 1.1); add(new THREE.ConeGeometry(.25, .5, 10), tm(0xff7a3d), 0, 2.85, 0);
  SOLIDS.push([-4, -22, 1.8]); return G;
}
function applyUps(fx) {
  while (COURIERS.length < (U.ups.kurye || 0)) addCourier(fx);
  if (U.ups.sube && !BRANCH) { BRANCH = buildBranch(); if (fx) burst(-4, 2, -22, 80); }
  if (U.ups.cay && !APPLIED_CAY) { APPLIED_CAY = 1; const s = new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, .5, 12), tm(0xc0392b)); s.position.set(SHOP.x - 3.6, .9, SHOP.z + 1.6); scene.add(s); }
}
let APPLIED_CAY = 0, incomeT = 20;
function ustaTick(dt, t) {
  for (const p of COURIERS) { const [tx, tz] = ROUTE[p.wi], g = p.G, dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz); if (d < .4) p.wi = (p.wi + 1) % ROUTE.length; else { const s = dt * 2.6; g.position.x += dx / d * s; g.position.z += dz / d * s; g.rotation.y = lerp(g.rotation.y, Math.atan2(dx, dz), .15); p.b.position.y = Math.abs(Math.sin(t * 9 + p.wi)) * .06; } }
  if (U.own && rate() > 0) { incomeT -= dt; if (incomeT <= 0) { incomeT = 20; const g = Math.round(rate() / 3); S.tl += g; localStorage.setItem(LS.tl, S.tl); const w = $('wallet').getBoundingClientRect(); const el = document.createElement('div'); el.className = 'fx small'; el.textContent = `kasa +₺${g}`; el.style.left = (w.right + 10) + 'px'; el.style.top = (w.top + 8) + 'px'; document.body.appendChild(el); el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 1800, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => el.remove(); tone(1320, 0, .12, 'triangle', .05); } }
  localStorage.setItem('km-last', Date.now());
}
function offlineIncome() {
  const last = +localStorage.getItem('km-last') || 0; if (!U.own || !last || rate() <= 0) return 0;
  const min = Math.min(120, (Date.now() - last) / 60000); if (min < 2) return 0;
  const g = Math.round(min * rate() * .5); S.tl += g; localStorage.setItem(LS.tl, S.tl); return g;
}
placeAbi(); if (U.own) applyUps(false);

// ---------- her kare ----------
let lastTick = 0;
TICKS.push((dt, t) => {
  partsTick(dt); sayTick();
  if (Math.abs(S.shown - S.tl) > .5) { const prev = Math.round(S.shown); S.shown = lerp(S.shown, S.tl, 1 - Math.exp(-dt * 3.2)); if (Math.abs(S.shown - S.tl) < .6) S.shown = S.tl; money(); if (Math.round(S.shown) !== prev && t - lastTick > .05) { SFX.tick(); lastTick = t; } }
  fovKick = Math.max(0, fovKick - dt * 2.2); const baseF = camera.aspect < 1 ? 68 : 55; camera.fov = baseF - Math.sin(fovKick * Math.PI) * 3; camera.updateProjectionMatrix();
  { const dx = H.x - ABI_P.x, dz = H.z - ABI_P.z; ABI.G.rotation.y = lerp(ABI.G.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 4)); ABI.b.scale.y = 1 + Math.sin(t * 2) * .015; abiWave = Math.max(0, abiWave - dt); const callMe = S.job && S.stage < 2 && (leg().kind === 'abi' || leg().kind === 'abiEnd' || leg().abi) && Math.hypot(dx, dz) < 14; ABI.aR.rotation.z = abiWave > 0 || callMe ? 2.4 + Math.sin(t * 8) * .35 : lerp(ABI.aR.rotation.z, .1, .1); }
  shiftTick(dt, t); ustaTick(dt, t);
  if (STORY.on) { const dx = TGT.x - H.x, dz = TGT.z - H.z, d = Math.hypot(dx, dz); ARROW.visible = TGT.on && d > 6; if (ARROW.visible) { const a = Math.atan2(dx, dz), r = CTRL.car ? 3.4 : 1.6; ARROW.position.set(H.x + Math.sin(a) * r, .08, H.z + Math.cos(a) * r); ARROW.rotation.y = a + Math.PI; ARROW.material.opacity = .55 + Math.sin(t * 5) * .2; } return; }
  if (MINI.on) return;
  if (!S.job || S.stage === 3) return;
  jobTick(dt, t);
  const pulse = (t * .9) % 1; MK.pulse.scale.setScalar(1 + pulse * .9); MK.pulse.material.opacity = .6 * (1 - pulse);
  MK.sp.position.y = 3 + Math.sin(t * 3) * .18; MK.ring.rotation.y = t * .6;
  if (CUST.G.visible) { const wave = Math.sin(t * 8); CUST.armR.rotation.z = 2.5 + wave * .35; CUST.armL.rotation.z = cheer > 0 ? -2.5 - wave * .35 : -.1; CUST.b.position.y = cheer > 0 ? Math.abs(Math.sin(t * 10)) * .35 : 0; cheer = Math.max(0, cheer - dt); const dx = H.x - CUST.G.position.x, dz = H.z - CUST.G.position.z; CUST.G.rotation.y = Math.atan2(dx, dz); }
  if (S.stage === 2) { ARROW.visible = false; return; }
  const L = leg(), hunting = ((S.job.mode === 'bul' && S.leg === 1) || (S.job.mode === 'story' && L.find)) && !MK.G.visible;
  const tx = hunting ? S.job.cx : L.x, tz = hunting ? S.job.cz : L.z, dx = tx - H.x, dz = tz - H.z, d = Math.hypot(dx, dz);
  $('oMeta').textContent = hunting ? (d < 10 ? 'yakında' : Math.round(d) + ' m') : Math.max(0, Math.round(d)) + ' m';
  ARROW.visible = hunting ? d > 10 : d > 5; if (ARROW.visible) { const a = Math.atan2(dx, dz); ARROW.position.set(H.x + Math.sin(a) * 1.6, .08, H.z + Math.cos(a) * 1.6); ARROW.rotation.y = a + Math.PI; ARROW.material.opacity = .55 + Math.sin(t * 6) * .25; }
  const dl = Math.hypot(L.x - H.x, L.z - H.z);
  if (dl < (L.kind === 'cust' || (L.kind === 'sleg' && L.who) ? 2.1 : 1.8)) arrive();
});


// ---------- mini oyunlar için araç kutusu ----------
function gainMoney(tl, xp, x, y, z) { const L0 = lvOf(S.xp), before = S.tl; S.tl += tl; S.xp += xp; localStorage.setItem(LS.tl, S.tl); localStorage.setItem(LS.xp, S.xp); coinsToWallet(x, y, z, Math.min(9, 3 + Math.round(tl / 8))); lvHud(); walletSub(); const L1 = lvOf(S.xp); if (L1.lv > L0.lv) setTimeout(() => levelUp(L1.lv), 1400); const un = CAPS.find(c => c.at > before && c.at <= S.tl); if (un) setTimeout(() => { applyCap(); SFX.unlock(); }, 1200); }
const API = ({
  audio, tone, coin: () => SFX.coin(), tick: () => SFX.tick(), unlock: () => SFX.unlock(), talk, setObj,
  float: floatText, burstAt: burst, kick: () => { fovKick = 1; }, gain: gainMoney, meterHide: () => { meter.hidden = true; },
  whoosh: () => tone(900, 0, .25, 'sine', .06, 300), plop: () => { tone(500, 0, .09, 'sine', .12, 160); tone(1200, .04, .05, 'triangle', .04, 700); },
  splash: () => { for (let i = 0; i < 10; i++) tone(300 + Math.random() * 900, i * .02, .08, 'triangle', .045, 120); tone(180, 0, .3, 'sine', .1, 70); },
  alert: () => { tone(1320, 0, .09, 'square', .05); tone(1760, .09, .12, 'square', .05); },
  free: () => S.stage !== 3 && !SH.on, moving: () => CTRL.input > .3,
  marks: on => { if (!on) { MK.G.userData.was = MK.G.visible; MK.G.visible = false; ARROW.visible = false; } else if (MK.G.userData.was !== undefined) { MK.G.visible = MK.G.userData.was; } },
  ring: () => { tone(1568, 0, .08, 'sine', .08); tone(2093, .1, .14, 'sine', .07); },
  chime: i => { const f = 523 * Math.pow(1.122, i); tone(f, 0, .16, 'triangle', .11); tone(f * 1.5, .06, .2, 'sine', .07); },
  money: () => S.tl, spend: v => { S.tl -= v; localStorage.setItem(LS.tl, S.tl); walletSub(); }, pick: () => SFX.pick(), meter: meterSet,
  coo: () => { for (let i = 0; i < 3; i++) tone(420 - i * 40, i * .16, .14, 'sine', .07, 330 - i * 30); },
  sale: c => { const b = 660 * Math.pow(1.26, c - 1); tone(b, 0, .1, 'triangle', .1); tone(b * 1.5, .07, .16, 'triangle', .09); },
});
initMini(API); initGaleri(API); initCars({ ...API, ctx: () => [AC, MASTER] }); initChaos({ ...API, ctx: () => [AC, MASTER] }); initStory(API); initTaxi(API); initGarage(API); initMoments(API); initPhoto(API); initLocals(API); initMinimap(); window.__jobPos = () => (MK.G.visible ? MK.G.position : null);
openGates(lvOf(S.xp).lv, false); initCrowd(GATES);
setOnStart(() => {
  const off = offlineIncome(); S.shown = S.tl - off;
  audio(); startAmbient(AC, MASTER); muteBtn.hidden = false; $('wallet').hidden = false; lvEl.hidden = false; money(); walletSub(); lvHud();
  if (U.own) shopBtn.hidden = false;
  if (MODE.exp) { // keşif: iş, görev, polis baskısı yok; bütün semtler açık
    document.body.classList.add('exp'); openGates(99, false); unlockAlsancak(false); unlockPark(false); MK.G.visible = false; $('obj').hidden = true; initExplore(API); initKorfez(API); initIkna(API); initFauna(API); initHome(API); initDays(API); initClubs(API); initDava(API); initDedektif(API); initVaka(API);
    // Kordon rıhtımında başla: kirli denize bakarak (ilk "vay" burada)
    if (!localStorage.getItem('km-final')) { H.x = -41.4; H.z = -49; H.h = -Math.PI / 2 - .35; setCamYaw(H.h + Math.PI); }
    const kc = Math.round((window.__kzClean ? window.__kzClean() : 0) * 100);
    if (startPrologue(API)) { H.x = -40.2; H.h = Math.PI + .09; setCamYaw(H.h + Math.PI); return; } // ilk gece: tekneye doğru bak
    setTimeout(() => (kc >= 100 ? talk('Rıza Abi', ['Körfez pırıl pırıl evlat! Hadi bir de sen atla!']) : dayIntro()), 600); return;
  }
  setTimeout(() => { begin(); if (S.n === 0) talk('Rıza Abi', ['Hoş geldin evlat! Ben Rıza, Kemeraltı\'nın boyozcusu.', 'Bugünden itibaren benim çırağımsın. Gel bakalım tezgâha!']); else if (off) talk('Rıza Abi', [`Hoş geldin ustam! Sen yokken kuryeler ₺${off} kazandı.`]); else talk('Rıza Abi', [U.own ? 'Hoş geldin ustam, dükkân seni bekliyor!' : 'Geldin mi evlat? Hadi iş başına!']); }, 500);
});
document.addEventListener('pointerdown', audio, { once: true });
addEventListener('km-flap', e => SFX.flap(e.detail));
if (/[?&]dbg/.test(location.search)) window.__L = { S, SH, SP, U, buy, openSheet,  serve, force: m => { FORCE = m; }, begin, target: () => S.job && (S.job.mode === 'bul' && S.leg === 1 && !MK.G.visible ? { x: S.job.cx, z: S.job.cz } : leg()), areaLv, GATES, lvOf, leg: () => S.job && leg() };
