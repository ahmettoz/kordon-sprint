// Boyahane: Konak meydanında arabanı boya (₺40), renk kaydedilir; "ilk arabamız" o renkle geri gelir.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, inkHull, $ } from './k.js';
import { CAR_HOOKS, paintCar, MYCAR, curCar } from './cars.js';

let A = null;
const PAD = { x: 6, z: -27.5 }, PRICE = 40;
const PAL = [['Mercan', 0xff8a5b], ['Begonvil', 0xd96c9a], ['Ege mavisi', 0xa8d5e2], ['Zeytin', 0x9baa6b], ['Kum', 0xeadbc8]];
const hex = c => '#' + c.toString(16).padStart(6, '0');

// zemin: çizgili boya alanı + boya kutuları
const G = new THREE.Group(); G.position.set(PAD.x, 0, PAD.z); scene.add(G);
const pad = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40).rotateX(-Math.PI / 2), tm(0xf4ece0)); pad.position.y = .02; G.add(pad);
PAL.forEach(([, c], i) => { const a0 = i / PAL.length * Math.PI * 2; const r = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.5, 12, 1, a0, Math.PI * 2 / PAL.length).rotateX(-Math.PI / 2), tm(c)); r.position.y = .03; G.add(r); });
PAL.forEach(([, c], i) => { const can = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .42, 12), tm(c)); can.position.set(-2.2 + i * 1.1, .21, -4.1); G.add(can); const lid = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .05, 12), tm(0xdedad2)); lid.position.set(0, .23, 0); can.add(lid); });
inkHull(G, .03);

// boya seçim kartı
const css = document.createElement('style'); css.textContent = `#paint{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--safe-b,0px) + 14px);z-index:20;width:min(420px,calc(100vw - 20px));background:#fbf7f0;color:#1b1d21;border-radius:24px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:Geist,sans-serif}
#paint header{display:grid;grid-template-columns:1fr auto;align-items:center;margin:2px 4px 12px}#paint header b{font-size:22px;font-weight:500;letter-spacing:-.01em}
#paint header small{grid-row:2;font:500 11px "Geist Mono",monospace;letter-spacing:.1em;color:#7a6f63}#pX{grid-row:1/3;grid-column:2;width:40px;height:40px;border-radius:50%;border:0;background:#ece3d6;font-size:22px;cursor:pointer}
#paint .sw{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}#paint .sw button{border:0;background:none;cursor:pointer;display:grid;justify-items:center;gap:6px;font:500 10px "Geist Mono",monospace;letter-spacing:.06em;color:#6b6157;padding:4px 0}
#paint .sw i{width:48px;height:48px;border-radius:50%;box-shadow:inset 0 -4px 0 rgba(0,0,0,.15);transition:transform .3s cubic-bezier(.16,1,.3,1)}#paint .sw button:active i{transform:scale(.9)}#paint .sw .on i{outline:3px solid #1b1d21;outline-offset:3px}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'paint'; el.hidden = true; document.body.appendChild(el);
let open = false, done = false;
function render(c) {
  el.innerHTML = `<header><b>Boyahane</b><small>RENK SEÇ · ₺${PRICE}</small><button id="pX" aria-label="Kapat">×</button></header><div class="sw">${PAL.map(([n, col], i) => `<button data-i="${i}" class="${c.col === col ? 'on' : ''}"><i style="background:${hex(col)}"></i>${n.toLocaleUpperCase('tr')}</button>`).join('')}</div>`;
  el.querySelector('#pX').onclick = close; el.querySelectorAll('.sw button').forEach(b => b.onclick = () => buy(+b.dataset.i));
}
function show() { const c = curCar(); if (!c) return; open = true; render(c); el.hidden = false; A.tick(); }
function close() { open = false; done = true; el.hidden = true; }
function buy(i) {
  const c = curCar(); if (!c) return close(); const col = PAL[i][1]; if (c.col === col) return;
  if (A.money() < PRICE) { A.float('Para yetmiyor', c.x, 2.6, c.z, 'small'); A.alert(); return; }
  A.spend(PRICE); paintCar(c, col); A.burstAt(c.x, 1.4, c.z, 40); A.chime(3); A.coin(); A.kick(); A.float(PAL[i][0] + '!', c.x, 2.8, c.z, 'small');
  if (c === MYCAR || c.mine) localStorage.setItem('km-car', col);
  render(c);
}
const PAINT_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="13" height="6" rx="1.5"/><path d="M17 6h3v5h-8v3"/><rect x="10.5" y="14" width="3" height="7" rx="1"/></svg>';
CAR_HOOKS.push(c => {
  const d = Math.hypot(c.x - PAD.x, c.z - PAD.z);
  if (d > 4) { done = false; if (open) close(), done = false; return null; }
  if (c.police || open || done) return null;
  return ['paint', PAINT_SVG, `ARABAYI BOYA · ₺${PRICE}`, show];
});
addEventListener('keydown', e => { if (!open) return; const n = +e.key; if (n >= 1 && n <= PAL.length) buy(n - 1); if (e.key === 'Escape') close(); });
export function initGarage(api) { A = api; }
if (location.search.includes('dbg')) window.__gar = { PAD, PAL, buy, show, close, isOpen: () => open };
