// Yuvarlak mini harita: oyuncunun baktığı yön yukarıda. Sokaklar bir kez çizilir, her karede döndürülerek kopyalanır.
import { H, CTRL, PLAZA, STREETS, COURTS, ZONES, TICKS, $, isTouch, camYawNow } from './k.js';
import { KORDON } from './kordon.js';
import { STORY, TGT, giver } from './story.js';
import { COPS } from './chaos.js';

const PX = 2, WX0 = -330, WX1 = 232, WZ0 = -440, WZ1 = 70; // dünya → harita (2 px / m)
const off = document.createElement('canvas'); off.width = (WX1 - WX0) * PX; off.height = (WZ1 - WZ0) * PX;
const mx = x => (x - WX0) * PX, mz = z => (z - WZ0) * PX;
function drawBase() {
  const g = off.getContext('2d'); g.fillStyle = '#d9ccb6'; g.fillRect(0, 0, off.width, off.height);
  g.fillStyle = '#8fc3d1'; g.fillRect(0, 0, mx(KORDON.x0), off.height); // deniz
  g.fillStyle = '#f4ede1';
  g.fillRect(mx(PLAZA.x0), mz(PLAZA.z0), (PLAZA.x1 - PLAZA.x0) * PX, (PLAZA.z1 - PLAZA.z0) * PX);
  for (const c of COURTS) g.fillRect(mx(c.x - c.hw), mz(c.z - c.hw), c.hw * 2 * PX, c.hw * 2 * PX);
  g.lineCap = 'round'; g.strokeStyle = '#f4ede1';
  for (const s of STREETS) { g.lineWidth = s.w * PX; g.beginPath(); s.p.forEach(([x, z], i) => i ? g.lineTo(mx(x), mz(z)) : g.moveTo(mx(x), mz(z))); g.stroke(); }
  for (const r of ZONES) { g.fillStyle = r.locked ? 'rgba(120,110,100,.25)' : '#f4ede1'; g.fillRect(mx(r.x0), mz(r.z0), (r.x1 - r.x0) * PX, (r.z1 - r.z0) * PX); }
  g.fillStyle = '#a9adb3'; g.fillRect(mx(KORDON.road[0]), mz(KORDON.z0), (KORDON.road[1] - KORDON.road[0]) * PX, (KORDON.z1 - KORDON.z0) * PX); // Kordon caddesi
  g.fillStyle = '#b5c78a'; g.fillRect(mx(-34.4), mz(KORDON.z0), 4.4 * PX, (KORDON.z1 - KORDON.z0) * PX);
}
const cv = document.createElement('canvas'); cv.id = 'minimap'; const S = isTouch ? 112 : 150; cv.width = cv.height = S * 2; cv.style.width = cv.style.height = S + 'px';
let lastLocked = -1, ready = false;
function dot(g, x, z, col, r, ring) { g.beginPath(); g.arc(x, z, r, 0, 7); g.fillStyle = col; g.fill(); if (ring) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); } }
TICKS.push((dt, t) => {
  if (!ready) return;
  const lk = ZONES.filter(r => r.locked).length; if (lk !== lastLocked) { lastLocked = lk; drawBase(); }
  const g = cv.getContext('2d'), R = S, zoom = (CTRL.car ? .55 : .85) * (isTouch ? .8 : 1); // ekran px / dünya m (×2 retina)
  const k = zoom * 2 / PX, yaw = camYawNow();
  g.save(); g.clearRect(0, 0, R * 2, R * 2); g.beginPath(); g.arc(R, R, R, 0, 7); g.clip();
  g.fillStyle = '#8fc3d1'; g.fillRect(0, 0, R * 2, R * 2);
  g.translate(R, R); g.rotate(yaw); g.scale(k, k); g.translate(-mx(H.x), -mz(H.z));
  g.drawImage(off, 0, 0);
  // işaretler (haritayla birlikte döner): dünya → harita koordinatı
  const toM = (x, z) => [mx(x), mz(z)], s = 1 / k;
  for (const c of COPS) { const [x, z] = toM(c.x, c.z); dot(g, x, z, Math.floor(t * 6) % 2 ? '#3b7bff' : '#ff3b3b', 6 * s * 2); }
  if (window.__kzSrc) for (const p of window.__kzSrc()) { const [x, z] = toM(p.x, p.z); dot(g, x, z, '#8a7a4a', 5 * s * 2, true); }
  if (window.__kesif) for (const p of window.__kesif()) { const [x, z] = toM(p.x, p.z); dot(g, x, z, '#e9c46a', 5 * s * 2, true); }
  let tg = null;
  if (STORY.on && TGT.on) tg = [TGT.x, TGT.z, '#FF5B1F'];
  else if (giver.G && giver.m) tg = [giver.m.who.x, giver.m.who.z, '#FF5B1F'];
  if (tg) { const [x, z] = toM(tg[0], tg[1]); dot(g, x, z, tg[2], 8 * s * 2, true); }
  if (!STORY.on && window.__jobPos) { const p = window.__jobPos(); if (p) { const [x, z] = toM(p.x, p.z); dot(g, x, z, '#2a2420', 7 * s * 2, true); } }
  g.restore();
  // hedef haritanın dışındaysa kenarda nokta
  const edge = (wx, wz, col) => { const dx = (wx - H.x) * zoom * 2, dz = (wz - H.z) * zoom * 2, c = Math.cos(yaw), si = Math.sin(yaw); let x = dx * c - dz * si, y = dx * si + dz * c; const L = Math.hypot(x, y); if (L < R - 14) return; x = x / L * (R - 14); y = y / L * (R - 14); dot(g, R + x, R + y, col, 9, true); };
  if (tg) edge(tg[0], tg[1], tg[2]); if (!STORY.on && window.__jobPos) { const p = window.__jobPos(); if (p) edge(p.x, p.z, '#2a2420'); }
  // oyuncu: ortada üçgen (her zaman yukarı bakar = kamera yönü), kendi yönüne göre döner
  g.save(); g.translate(R, R); g.rotate(Math.PI - H.h + yaw); g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath(); g.fillStyle = '#FF5B1F'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
  // kuzey işareti
  const na = Math.atan2(-Math.cos(yaw), Math.sin(yaw)); g.fillStyle = '#2a2420'; g.font = '600 20px Geist Mono, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', R + Math.cos(na) * (R - 16), R + Math.sin(na) * (R - 16));
});
export function initMinimap() { $('hud').appendChild(cv); drawBase(); ready = true; }
