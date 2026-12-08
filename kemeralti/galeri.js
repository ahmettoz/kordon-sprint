// Oto galeri (Kordon girişi): körfez işleri + görevlerden kazandığın parayla araba al. Aldığın araba "senin araban" olur.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, TICKS, $, CTRL, walkable } from './k.js';
import { KORDON } from './kordon.js';
import { addCar, setMyCar, enterCar, inCar, MYCAR, TYPES } from './cars.js';
import { HOOKS, MINI, dropBike } from './minigames.js';

let A = null;
const X = KORDON.parkE, SIGN = { x: -11.2, z: -43 };
const SPOT = { x: KORDON.parkE, z: -56, h: Math.PI }; // alınan araba buraya gelir
const LIST = [
  ['mini', 0, 0xff8a5b, 'Şehir içi, park derdi yok'],
  ['hatch', 120, 0xa8d5e2, 'Çevik, hafif'],
  ['sedan', 200, 0x9baa6b, 'Rahat, dengeli'],
  ['pickup', 260, 0xe9c46a, 'Kasasıyla iş görür'],
  ['van', 320, 0xf2c230, 'Dolmuş: Kordon klasiği'],
  ['classic', 500, 0x3d6f9e, 'En hızlı, en havalı'],
];
const owned = new Set(JSON.parse(localStorage.getItem('km-garaj') || '["mini"]'));
const saveOwned = () => localStorage.setItem('km-garaj', JSON.stringify([...owned]));
const hex = c => '#' + c.toString(16).padStart(6, '0');

// --- vitrin: 3 araba + fiyat etiketi + tabela + bayraklar ---
function tag(text, w = 256) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#FF5B1F'; g.beginPath(); g.roundRect(4, 4, w - 8, 88, 44); g.fill(); g.fillStyle = '#fff'; g.font = '600 44px Geist, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 50);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(w / 96 * .62, .62, 1); return s;
}
const SHOW = [['hatch', -37.5], ['pickup', -43.5], ['classic', -50]].map(([type, z]) => {
  const L = LIST.find(l => l[0] === type); const c = addCar(X, z, Math.PI, { type, col: L[2], display: true });
  const t = tag('₺' + L[1]); t.position.set(X, 2.7, z); scene.add(t); c.tag = t; c.dtype = type; t.visible = !owned.has(type); return c;
});
{
  const G = new THREE.Group(); G.position.set(SIGN.x, 0, SIGN.z); scene.add(G);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 3.2, 6), tm(0x3a3f46)); post.position.y = 1.6; G.add(post);
  const s = tag('OTO GALERİ', 384); s.position.y = 3.7; s.scale.multiplyScalar(1.15); G.add(s);
  // bayrak dizisi
  const cols = [0xff5b1f, 0xf4ece0, 0xa8d5e2, 0xe9c46a], geo = new THREE.ConeGeometry(.18, .42, 3).rotateX(Math.PI);
  const ms = cols.map(c => tm(c)), N = 26;
  for (let i = 0; i < N; i++) { const z = -35 + (-52 + 35) * i / (N - 1), sag = Math.sin(i / (N - 1) * Math.PI) * .5; const f = new THREE.Mesh(geo, ms[i % 4]); f.position.set(-12.6, 3.1 - sag, z); scene.add(f); }
  for (const z of [-35, -52]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.3, 6), tm(0x3a3f46)); p.position.set(-12.6, 1.65, z); scene.add(p); }
}

// --- kart ---
const SIL = {
  mini: '<rect x="24" y="22" width="72" height="16" rx="6"/><path d="M36 22l9-11h33l10 11z" opacity=".55"/>', hatch: '<rect x="14" y="22" width="92" height="16" rx="5"/><path d="M30 22l12-13h50l6 13z" opacity=".55"/>',
  sedan: '<rect x="8" y="23" width="104" height="14" rx="5"/><path d="M32 23l12-13h36l14 13z" opacity=".55"/>', pickup: '<rect x="6" y="23" width="108" height="14" rx="4"/><rect x="6" y="17" width="50" height="6" rx="1"/><path d="M60 23l6-14h30l8 14z" opacity=".55"/>',
  van: '<rect x="8" y="9" width="104" height="29" rx="6"/><rect x="14" y="13" width="86" height="9" rx="2" fill="#3e4a55"/>', classic: '<rect x="4" y="24" width="112" height="12" rx="6"/><path d="M36 24l10-12h32l10 12z" fill="#f4ece0"/><rect x="0" y="32" width="10" height="4" rx="2" fill="#dedad2"/><rect x="110" y="32" width="10" height="4" rx="2" fill="#dedad2"/>',
};
const W = { mini: [38, 82], hatch: [32, 88], sedan: [28, 92], pickup: [26, 94], van: [26, 94], classic: [26, 94] };
const svg = (t, c) => `<svg viewBox="0 0 120 48" width="96" height="40" fill="${hex(c)}">${SIL[t]}${W[t].map(x => `<circle cx="${x}" cy="38" r="7" fill="#2a2626"/><circle cx="${x}" cy="38" r="3" fill="#dedad2"/>`).join('')}</svg>`;
const css = document.createElement('style'); css.textContent = `#galSh{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--safe-b,0px) + 14px);z-index:20;width:min(440px,calc(100vw - 20px));max-height:calc(100vh - 120px);overflow:auto;background:#fbf7f0;color:#1b1d21;border-radius:24px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.25);animation:galIn .45s cubic-bezier(.16,1,.3,1)}
@keyframes galIn{from{opacity:0;transform:translate(-50%,24px)}}
#galSh header{display:grid;grid-template-columns:1fr auto;align-items:center;margin:2px 4px 10px}#galSh header b{font-size:22px;font-weight:500;letter-spacing:-.01em}
#galSh header small{grid-row:2;font:500 11px "Geist Mono",monospace;letter-spacing:.1em;color:#7a6f63}#galX{grid-row:1/3;grid-column:2;width:40px;height:40px;border-radius:50%;border:0;background:#ece3d6;font-size:22px;cursor:pointer}
#galSh .r{display:grid;grid-template-columns:96px 1fr auto;gap:10px;align-items:center;padding:8px 6px;border-top:1px solid #eee4d6}
#galSh .r b{display:block;font-size:15px;font-weight:500}#galSh .r small{display:block;font-size:12px;color:#7a6f63;margin-top:1px}
#galSh .sp{display:flex;gap:3px;margin-top:5px}#galSh .sp i{width:12px;height:4px;border-radius:2px;background:#e4d9ca}#galSh .sp i.f{background:#FF5B1F}
#galSh .r button{border:0;border-radius:999px;padding:10px 14px;font:500 12px "Geist Mono",monospace;letter-spacing:.08em;cursor:pointer;background:#1b1d21;color:#fff;transition:transform .3s cubic-bezier(.16,1,.3,1)}
#galSh .r button:active{transform:scale(.92)}#galSh .r button.own{background:#ece3d6;color:#1b1d21}#galSh .r button.cur{background:#9baa6b;color:#fff;cursor:default}#galSh .r button.no{background:#e4d9ca;color:#9a8f83}
body.gal #actBtn,body.gal #say{display:none!important}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'galSh'; el.hidden = true; document.body.appendChild(el);
let open = false, coolT = 0;
function render() {
  const m = A.money(), cur = MYCAR.type;
  el.innerHTML = `<header><b>Oto Galeri</b><small>KASAN ₺${m} · ARABAN: ${TYPES[cur].ad.toLocaleUpperCase('tr')}</small><button id="galX" aria-label="Kapat">×</button></header>` +
    LIST.map(([t, p, c, note]) => { const own = owned.has(t), stars = Math.round((TYPES[t].top - 15) / 2);
      const btn = t === cur ? '<button class="cur">SENİN</button>' : own ? `<button class="own" data-t="${t}">SEÇ</button>` : `<button class="${m >= p ? '' : 'no'}" data-t="${t}">₺${p}</button>`;
      return `<div class="r">${svg(t, own && t === cur ? MYCAR.col : c)}<div><b>${TYPES[t].ad}</b><small>${note}</small><div class="sp">${[0, 1, 2, 3, 4].map(k => `<i class="${k < stars ? 'f' : ''}"></i>`).join('')}</div></div>${btn}</div>`; }).join('');
  el.querySelector('#galX').onclick = close; el.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => choose(b.dataset.t));
}
function show() { open = true; render(); el.hidden = false; document.body.classList.add('gal'); A.tick(); }
function close() { open = false; el.hidden = true; document.body.classList.remove('gal'); coolT = 1.2; }
function choose(t) {
  const L = LIST.find(l => l[0] === t);
  if (!owned.has(t)) {
    if (A.money() < L[1]) { A.float(`₺${L[1] - A.money()} daha lazım`, H.x, 2.6, H.z, 'small'); A.alert(); render(); return; }
    A.spend(L[1]); owned.add(t); saveOwned(); A.coin(); A.unlock(); SHOW.forEach(c => { c.tag.visible = !owned.has(c.dtype); });
  }
  const col = t === MYCAR.type ? MYCAR.col : (owned.has(t) && localStorage.getItem('km-col-' + t) ? +localStorage.getItem('km-col-' + t) : L[2]);
  localStorage.setItem('km-col-' + MYCAR.type, MYCAR.col);
  const c = setMyCar(t, col, SPOT.x, SPOT.z, SPOT.h); localStorage.setItem('km-car', col);
  close(); A.burstAt(c.x, 1.4, c.z, 50); A.chime(5); A.kick(); A.float(TYPES[t].ad + '!', c.x, 2.8, c.z, 'small');
  setTimeout(() => { if (!inCar()) enterCar(c); A.talk('Galerici Ayten', ['Hayırlı olsun! Anahtar sende, Kordon senin.']); }, 500);
}
const KEY_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/></svg>';
HOOKS.unshift(() => {
  if (!A || open || coolT > 0 || inCar()) return null;
  const near = Math.hypot(H.x - SIGN.x, H.z - SIGN.z) < 3.6 || SHOW.some(c => Math.hypot(H.x - c.x, H.z - c.z) < 3.4);
  return near ? ['galeri', KEY_SVG, 'GALERİ', show] : null;
});
TICKS.push(dt => {
  if (!A) return; if (coolT > 0) coolT -= dt;
  if (open && (inCar() || Math.hypot(H.x - SIGN.x, H.z - SIGN.z) > 9)) close();
  if (!localStorage.getItem('km-galhint') && A.money() >= 120 && A.free() && !inCar()) { localStorage.setItem('km-galhint', 1); A.talk('Rıza Abi', ['Paran birikiyor! Kordon girişindeki Oto Galeri\'den araba alabilirsin.']); }
});
addEventListener('keydown', e => { if (open && e.code === 'Escape') close(); });
// ---------- arabamı çağır: G tuşu / buton → araban sürerek yanına gelir, binersin ----------
const CAR_ICON = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="7.5" cy="16.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="16.5" r="1.8" fill="#fff"/></svg>';
const crBtn = document.createElement('button'); crBtn.id = 'crBtn'; crBtn.setAttribute('aria-label', 'Arabamı getir (G)'); crBtn.innerHTML = CAR_ICON + '<i>G</i>';
const crCss = document.createElement('style'); crCss.textContent = `#crBtn{position:absolute;right:max(20px,env(safe-area-inset-right));bottom:calc(var(--safe-b) + 176px);width:60px;height:60px;border-radius:50%;border:0;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);display:grid;place-items:center;pointer-events:auto;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.18);transition:transform .3s cubic-bezier(.16,1,.3,1),background .3s}
#crBtn i{position:absolute;right:-2px;top:-2px;font:600 10px "Geist Mono",monospace;color:#2a2420;background:#fff;border-radius:6px;padding:1px 5px;font-style:normal}#crBtn:active{transform:scale(.9)}#crBtn.on{background:#FF5B1F}
body:not(.exp) #crBtn{bottom:calc(var(--safe-b) + 318px)}body.intro #crBtn,body.photo #crBtn,body.ik #crBtn,body.shift #crBtn,body.gal #crBtn,body.incar #crBtn{display:none}
@media (pointer:coarse){#crBtn{bottom:calc(var(--safe-b) + 254px);width:64px;height:64px}#crBtn i{display:none}body:not(.exp) #crBtn{bottom:calc(var(--safe-b) + 440px)}}`; document.head.appendChild(crCss);
const CC = { on: false, t: 0, dur: 1, sx: 0, sz: 0, tx: 0, tz: 0, h: 0 };
function clearRun(x0, z0, dx, dz, max) { let d = 0; for (let k = 1; k <= max; k++) { if (!walkable(x0 + dx * k, z0 + dz * k, .9)) break; d = k; } return d; }
function callCar(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (!A || CC.on || inCar()) return;
  if (MINI.on || CTRL.lock || CTRL.sit || !A.free()) { A.float('Şimdi olmaz', H.x, 2.4, H.z, 'small'); return; }
  // hedef: yanında arabanın sığacağı bir yer
  let tx = null, tz = 0;
  for (const r of [2.6, 3.4, 4.4, 5.6]) { for (let k = 0; k < 8 && tx === null; k++) { const a = H.h + Math.PI / 2 + k * Math.PI / 4, x = H.x + Math.sin(a) * r, z = H.z + Math.cos(a) * r; if (walkable(x, z, .9)) { tx = x; tz = z; } } if (tx !== null) break; }
  if (tx === null) { A.float('Araba buraya giremez', H.x, 2.4, H.z, 'small'); A.alert(); return; }
  // başlangıç: hedefe düz, açık bir yoldan gelsin (en uzun açık yön)
  let best = 0, bx = 0, bz = 0; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, dx = Math.sin(a), dz = Math.cos(a), d = clearRun(tx, tz, dx, dz, 22); if (d > best) { best = d; bx = dx; bz = dz; } }
  const c = MYCAR; dropBike(); A.audio && A.audio();
  Object.assign(CC, { on: true, t: 0, tx, tz, sx: tx + bx * best, sz: tz + bz * best, h: Math.atan2(-bx, -bz) });
  CC.dur = best < 3 ? .01 : Math.max(.8, best / 12);
  c.x = CC.sx; c.z = CC.sz; c.h = CC.h; c.v = 0; c.G.position.set(c.x, 0, c.z); c.G.rotation.y = c.h; c.G.userData.drv.visible = true;
  A.tone(392, 0, .2, 'square', .045); A.tone(494, 0, .2, 'square', .035); A.tone(392, .26, .28, 'square', .045); A.tone(494, .26, .28, 'square', .035); // düt düüt
}
crBtn.addEventListener('pointerdown', callCar);
addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !document.body.classList.contains('intro')) callCar(); });
TICKS.push(dt => {
  document.body.classList.toggle('incar', inCar()); crBtn.classList.toggle('on', CC.on);
  if (!CC.on) return;
  const c = MYCAR; CC.t += dt; const k = Math.min(1, CC.t / CC.dur), e = 1 - Math.pow(1 - k, 3);
  c.x = CC.sx + (CC.tx - CC.sx) * e; c.z = CC.sz + (CC.tz - CC.sz) * e; c.G.position.set(c.x, 0, c.z); c.G.rotation.x = k > .8 ? Math.sin((k - .8) / .2 * Math.PI) * .03 : 0;
  const wr = (1 - e) * dt * 30; for (const w of c.G.userData.wheels) w.rotation.x += wr;
  if (k >= 1) { CC.on = false; c.G.userData.drv.visible = false; c.G.rotation.x = 0; if (inCar()) return; A.burstAt(c.x, 1.2, c.z, 14);
    if (!CTRL.lock && A.free() && !MINI.on && Math.hypot(H.x - c.x, H.z - c.z) < 9) enterCar(c); else A.float('Araban geldi', c.x, 2.6, c.z, 'small'); }
});
window.__callCar = callCar; window.__cc = CC;

if (/[?&]dbg/.test(location.search)) window.__gal = { show, choose, owned, close };
export function initGaleri(api) { A = api; $('hud').appendChild(crBtn); }
