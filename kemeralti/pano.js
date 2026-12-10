// 6. gün · Öğrenci Deniz · mantar pano: kanıtları kırmızı iple sebeplerine bağla → "Peki suçlu kim?" → afişler.
// Pano dünyada duran 3D bir nesne (CanvasTexture); kamera panoya yaklaşır, dokunuşlar panonun yüzeyine ışınla düşer.
import * as THREE from '../js/three.module.min.js';
import { scene, camera, H, hero, CTRL, TICKS, tm, inkHull } from './k.js';
import { HOOKS } from './minigames.js';
import { CLOCK } from './tod.js';
import { DED, ask, solved, dedBusy, clearShot, unclear } from './dedektif.js';

let A = null;
export const setPanoApi = a => { A = a; };
const save = () => localStorage.setItem('km-ded', JSON.stringify(DED));
const met = d => { try { return !!JSON.parse(localStorage.getItem('km-d-st') || '{}').met?.[d]; } catch (_) { return false; } };
const sayOpen = () => { const s = document.getElementById('say'); return s && !s.hidden; };

// ---------- pano: Deniz'in yanında, bina cephesine dayalı ----------
const BX = -8.2, BZ = -247.4, BH = -Math.PI / 2, BW = 1.6, BHh = 2.18, BY = .45 + BHh / 2;
const W = 1100, HH = 1500;
const cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d');
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
const PG = new THREE.Group(); PG.position.set(BX, 0, BZ); PG.rotation.y = BH; PG.visible = false; scene.add(PG);
const board = new THREE.Mesh(new THREE.PlaneGeometry(BW, BHh), new THREE.MeshBasicMaterial({ map: tex })); board.position.set(0, BY, .06); PG.add(board);
{ const fr = tm(0x6b4a2e); for (const [w, h, x, y] of [[BW + .14, .08, 0, BY + BHh / 2 + .03], [BW + .14, .08, 0, BY - BHh / 2 - .03], [.08, BHh, -BW / 2 - .03, BY], [.08, BHh, BW / 2 + .03, BY]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, .1), fr); o.position.set(x, y, .05); PG.add(o); }
  for (const x of [-.6, .6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.07, BY - BHh / 2 + .1, .07), fr); l.position.set(x, (BY - BHh / 2) / 2, .02); PG.add(l); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(BW, BHh, .04), tm(0x8a6a45)); back.position.set(0, BY, .02); PG.add(back); inkHull(PG, .02); }

// ---------- içerik ----------
const CENTER = { x: 300, y: 150, w: 500, h: 165, t: 'ÖLÜ BALIKLAR', s: 'suda oksijen kalmamış' };
const CAUSE = [
  { id: 'c1', x: 34, y: 395, w: 332, h: 200, t: 'Pis su yağmur hattına karışıyor', r: -1.5 },
  { id: 'c2', x: 384, y: 395, w: 332, h: 200, t: 'Kızartma yağı ızgaradan denize', r: 1.2 },
  { id: 'c3', x: 734, y: 395, w: 332, h: 200, t: 'Arıtılamayan su Meles\'e akıyor', r: -.8 },
];
const EVID = [
  { id: 'e2', x: 34, y: 700, w: 510, h: 350, t: 'Foto: tesisatçı binanın pis suyunu yağmur ızgarasına bağlıyor', c: 'c1', ph: 'd3-tes', dd: 'pipe', r: 1 },
  { id: 'e4', x: 556, y: 700, w: 510, h: 350, t: 'Foto: plakasız kamyonet gece 2\'de Meles\'e boşaltıyor', c: 'c3', ph: 'd5-bos', dd: 'van', r: -1.2 },
  { id: 'e3', x: 34, y: 1095, w: 510, h: 350, t: 'İtiraf: lokanta, dolan yağ bidonunu ızgaraya döktü', c: 'c2', dd: 'can', r: -.6 },
  { id: 'e1', x: 556, y: 1095, w: 510, h: 350, t: 'Su numunesi: sokak ızgarasının önü en kirli yer', c: 'c1', dd: 'tube', r: .9 },
];
const PN = { open: false, sel: null, pt: null, wrong: 0, hint: null, xs: [], fin: solved('d6-q') ? 1 : 0, finT: -1, cam: null, msg: '' };
DED.pano = DED.pano || {};
const linked = () => EVID.filter(e => DED.pano[e.id] === e.c).length;
const imgs = {};
function photo(id) { const u = DED.ph && DED.ph[id]; if (!u) return null; if (!imgs[id]) { const im = new Image(); im.onload = () => { PN.dirty = true; }; im.src = u; imgs[id] = im; } return imgs[id].complete ? imgs[id] : null; }

// mantar doku (bir kez)
const corkBg = (() => { const c = document.createElement('canvas'); c.width = W; c.height = HH; const x = c.getContext('2d'); x.fillStyle = '#b88c5c'; x.fillRect(0, 0, W, HH);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? 'rgba(90,58,30,.18)' : 'rgba(240,210,160,.16)'; const z = 1 + r() * 3.5; x.fillRect(r() * W, r() * HH, z, z); }
  const v = x.createRadialGradient(W / 2, HH / 2, HH * .3, W / 2, HH / 2, HH * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,5,.35)'); x.fillStyle = v; x.fillRect(0, 0, W, HH); return c; })();
const FONT = s => `500 ${s}px Caveat, 'Segoe Print', cursive`;
function wrap(t, x, y, mw, lh) { const ws = t.split(' '); let line = '', yy = y; for (const w of ws) { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > mw && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = tt; } g.fillText(line, x, yy); }
function paper(x, y, w, h, col, rot) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot * Math.PI / 180); g.shadowColor = 'rgba(30,15,0,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
function pin(x, y, c = '#d23b2e') { g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 4; g.shadowOffsetY = 3; g.fillStyle = c; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.arc(x - 4, y - 4, 4, 0, 7); g.fill(); }
function rope(x1, y1, x2, y2, k = 1) { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 18 + Math.hypot(x2 - x1, y2 - y1) * .12; const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k; const cx = x1 + (mx - x1) * k, cy = y1 + (my - y1) * k;
  g.save(); g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 4; g.strokeStyle = '#c62f26'; g.lineWidth = 6; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke(); g.restore(); }
const ePin = e => [e.x + e.w / 2, e.y + 22], cBot = c => [c.x + c.w / 2, c.y + c.h - 18], cTop = c => [c.x + c.w / 2, c.y + 20];
function doodle(k, x, y, w, h) { g.save(); g.strokeStyle = '#3b3632'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.translate(x + w / 2, y + h / 2); g.beginPath();
  if (k === 'tube') { g.rect(-22, -70, 44, 130); g.moveTo(-22, 0); g.lineTo(22, 0); g.stroke(); g.fillStyle = '#6b4a24'; g.fillRect(-20, 0, 40, 58); }
  else if (k === 'can') { g.rect(-45, -50, 90, 110); g.moveTo(-15, -50); g.lineTo(-15, -66); g.lineTo(15, -66); g.lineTo(15, -50); g.stroke(); g.fillStyle = '#c0392b'; g.fillRect(-40, -10, 80, 26); }
  else if (k === 'pipe') { g.moveTo(-70, -60); g.lineTo(-10, -60); g.lineTo(-10, 40); g.moveTo(-70, -40); g.lineTo(10, -40); g.lineTo(10, 40); g.rect(-40, 40, 80, 20); g.stroke(); }
  else { g.rect(-75, -35, 120, 60); g.rect(45, -15, 30, 40); g.moveTo(-50, 25); g.arc(-50, 32, 14, 0, 7); g.moveTo(40, 25); g.arc(40, 32, 14, 0, 7); g.stroke(); }
  g.restore(); }
function draw(t) {
  g.drawImage(corkBg, 0, 0);
  paper(250, 28, 600, 92, '#f6ecd2', -1.4); g.fillStyle = '#2a2420'; g.font = FONT(74); g.textAlign = 'center'; g.fillText('Körfeze ne oluyor?', 550, 96);
  paper(CENTER.x, CENTER.y, CENTER.w, CENTER.h, '#f0b9a8', .8); g.fillStyle = '#5a1a12'; g.font = FONT(66); g.fillText(CENTER.t, 550, CENTER.y + 82); g.font = FONT(44); g.fillText(CENTER.s, 550, CENTER.y + 134);
  for (const c of CAUSE) { const wob = PN.hint === c.id ? Math.sin(t * 9) * 7 : 0; paper(c.x + wob, c.y, c.w, c.h, '#fbf7ea', c.r); g.fillStyle = '#d65a4a'; g.fillRect(c.x + 18 + wob, c.y + 48, c.w - 36, 3);
    g.fillStyle = '#2a2420'; g.font = FONT(50); g.textAlign = 'center'; wrap(c.t, c.x + c.w / 2 + wob, c.y + 102, c.w - 40, 50);
    if (PN.hint === c.id) { g.strokeStyle = 'rgba(255,210,120,.9)'; g.lineWidth = 7; g.strokeRect(c.x - 6 + wob, c.y - 6, c.w + 12, c.h + 12); } }
  for (const e of EVID) { paper(e.x, e.y, e.w, e.h, '#f3ead6', e.r); const im = e.ph ? photo(e.ph) : null;
    paper(e.x + 22, e.y + 46, 205, 260, '#ffffff', -e.r * 2); if (im) { const s = Math.max(185 / im.width, 200 / im.height), sw = 185 / s, sh = 200 / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, e.x + 32, e.y + 56, 185, 200); }
    else { g.fillStyle = '#ece4d2'; g.fillRect(e.x + 32, e.y + 56, 185, 200); doodle(e.dd, e.x + 32, e.y + 56, 185, 200); }
    g.fillStyle = '#2a2420'; g.font = FONT(46); g.textAlign = 'left'; wrap(e.t, e.x + 248, e.y + 96, e.w - 270, 48);
    if (PN.sel === e) { g.strokeStyle = 'rgba(255,210,120,.95)'; g.lineWidth = 8; g.strokeRect(e.x - 6, e.y - 6, e.w + 12, e.h + 12); } }
  // ipler
  for (const e of EVID) { const c = CAUSE.find(c => c.id === DED.pano[e.id]); if (c) rope(...ePin(e), ...cBot(c)); }
  if (PN.sel && PN.pt) rope(...ePin(PN.sel), PN.pt[0], PN.pt[1]);
  if (PN.fin > 0) for (const c of CAUSE) rope(...cTop(c), 550, CENTER.y + CENTER.h - 16, Math.min(1, PN.fin * 1.4 - CAUSE.indexOf(c) * .2));
  for (const c of CAUSE) { pin(...cBot(c)); if (PN.fin > 0) pin(...cTop(c)); } for (const e of EVID) pin(...ePin(e), DED.pano[e.id] ? '#d23b2e' : '#3a6ea5'); pin(550, CENTER.y + 18); if (PN.fin > 0) pin(550, CENTER.y + CENTER.h - 16);
  for (const x of PN.xs) { const a = Math.max(0, 1 - x.t / .9); g.save(); g.globalAlpha = a; g.strokeStyle = '#d23b2e'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x.x - 50, x.y - 50); g.lineTo(x.x + 50, x.y + 50); g.moveTo(x.x + 50, x.y - 50); g.lineTo(x.x - 50, x.y + 50); g.stroke(); g.restore(); }
  tex.needsUpdate = true; PN.dirty = false;
}
document.fonts && document.fonts.load(FONT(40)).then(() => { PN.dirty = true; }).catch(() => {});

// ---------- arayüz: kutusuz, panonun altında el yazısı ----------
const css = document.createElement('style'); css.textContent = `
#pano{position:fixed;inset:0;z-index:30;touch-action:none;cursor:crosshair}#pano[hidden]{display:none}
#pano p{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);margin:0 auto;max-width:760px;padding:0 24px;text-align:center;font:500 clamp(22px,3vw,30px)/1.15 Caveat,cursive;color:#fff8e6;text-shadow:0 2px 14px rgba(0,0,0,.95),0 0 3px rgba(0,0,0,.9);pointer-events:none}
#pano small{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 18px);text-align:center;font:500 12px "Geist Mono",monospace;letter-spacing:.18em;color:#ffb38f;text-shadow:0 1px 8px rgba(0,0,0,.9);pointer-events:none}
#pano button{position:absolute;right:max(16px,env(safe-area-inset-right));top:calc(env(safe-area-inset-top,0px) + 10px);border:0;background:none;color:#fff8e6;font:500 30px/1 Caveat,cursive;padding:6px 10px;cursor:pointer;text-shadow:0 2px 10px rgba(0,0,0,.9)}`;
document.head.appendChild(css);
const ov = document.createElement('div'); ov.id = 'pano'; ov.hidden = true; ov.innerHTML = '<small>MANTAR PANO · DENİZ</small><button aria-label="Bırak">bırak ✕</button><p></p>'; document.body.appendChild(ov);
const say = t => { ov.querySelector('p').textContent = t; };
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
function hitPt(e) { v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, camera); const h = ray.intersectObject(board)[0]; return h && h.uv ? [h.uv.x * W, (1 - h.uv.y) * HH] : null; }
const inR = (p, r) => p && p[0] > r.x - 10 && p[0] < r.x + r.w + 10 && p[1] > r.y - 10 && p[1] < r.y + r.h + 10;
ov.addEventListener('pointerdown', e => {
  if (e.target.tagName === 'BUTTON') return; e.preventDefault(); const p = hitPt(e); if (!p || PN.fin > 0) return; PN.pt = p; PN.dirty = true;
  const ev = EVID.find(x => inR(p, x));
  if (ev) { if (DED.pano[ev.id] === ev.c) { say('Bu kanıt zaten bağlı. Başka birini seç.'); return; } PN.sel = ev; say('Şimdi bu kanıtın gösterdiği sebebe dokun.'); if (A) A.tick(); return; }
  const c = CAUSE.find(x => inR(p, x)); if (!c) return;
  if (!PN.sel) { say('Önce aşağıdan bir kanıt seç.'); return; }
  const s = PN.sel; PN.sel = null;
  if (s.c === c.id) { DED.pano[s.id] = c.id; save(); PN.hint = null; if (A) { A.chime(3 + linked()); A.tone(160, 0, .08, 'square', .05); }
    say(linked() < EVID.length ? `İp bağlandı! ${linked()}/${EVID.length}` : 'Hepsi bağlandı... Bak, bütün ipler aynı yere çıkıyor!');
    if (linked() === EVID.length) { PN.fin = .001; PN.finT = 0; } }
  else { PN.wrong++; PN.xs.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, t: 0 }); if (A) A.tone(220, 0, .18, 'triangle', .06, 180);
    say('Deniz: "Hmm, bu kanıt o sebebi göstermiyor. Bir daha bak."'); if (PN.wrong >= 2) { PN.hint = s.c; PN.sel = s; say('Deniz: "Şu karta bak, sallanan kart..."'); } }
});
ov.addEventListener('pointermove', e => { if (!PN.sel) return; const p = hitPt(e); if (p) { PN.pt = p; PN.dirty = true; } });
ov.querySelector('button').onclick = () => closePano();
addEventListener('keydown', e => { if (PN.open && e.code === 'Escape') { e.preventDefault(); closePano(); } });

function openPano() {
  if (PN.open || dedBusy()) return; PN.open = true; PN.sel = null; PN.pt = null; PN.xs = []; CTRL.lock = true; H.vx = H.vz = 0; hero.G.visible = false;
  const n = new THREE.Vector3(Math.sin(BH), 0, Math.cos(BH)), c = new THREE.Vector3(BX, BY, BZ).addScaledVector(n, .06), tf = Math.tan(camera.fov * Math.PI / 360);
  const D = Math.max((BHh / 2) / tf, (BW / 2) / (tf * camera.aspect)) * 1.1;
  PN.cam = { pos: c.clone().addScaledVector(n, D), look: c }; CTRL.cam = PN.cam; clearShot(PN.cam.pos, { x: BX, z: BZ });
  document.body.classList.add('ins'); ov.hidden = false; say(linked() ? `${linked()}/${EVID.length} ip bağlı. Bir kanıt seç, sonra gösterdiği sebebe dokun.` : 'Bir kanıt seç, sonra gösterdiği sebebe dokun: kırmızı iple bağla.'); PN.dirty = true;
  if (A) { A.whoosh(); A.tone(330, .1, .5, 'sine', .04, 440); }
}
function closePano(keep) { if (!PN.open) return; PN.open = false; ov.hidden = true; document.body.classList.remove('ins'); if (!keep) { CTRL.cam = null; CTRL.lock = false; hero.G.visible = true; unclear(); } if (A) A.tick(); }

const Q6 = { id: 'd6-q', who: 'Öğrenci Deniz', q: 'Peki suçlu kim?', how: 'Panodaki iplere bak. Bir cevabı daire içine al.',
  opts: [{ t: 'Tesisatçı', r: 'Tesisatçı sadece iş emrini yapıyordu. Emri veren binalardı.' }, { t: 'Lokantacı Sedat', r: 'Sedat\'ın bidonu dolmuştu; belediye ayda bir geliyordu.' },
    { t: 'Kamyonet şoförü', r: 'Şoför "tesis dolu" dedi. Su bir yere gitmek zorundaydı.' }, { t: 'Tek bir suçlu yok: hepimiz biraz, bir de bozuk sistem', ok: true }],
  win: 'Kimse tek başına kötü değil. Ama her ip aynı yere, ölü balıklara çıkıyor. Herkese anlatmalıyız!', hint: 'Her ipin ucunda başka biri var...',
  ev: ['Panonun sonucu', 'Gizli borular, dökülen yağ, arıtılamayan su: tek suçlu yok, sistem bozuk. Çözüm herkesin elinde.'],
  done: () => { if (A) A.talk('Öğrenci Deniz', ['Aynen! Kimse tek başına kötü değil, ama hepimiz biraz suçluyuz.', 'Bu panonun fotoğrafını afişe basalım. Herkes görsün, pazar herkes Kordon\'a gelsin!'], () => ({ x: -9.5, z: -244.5, y: 2.4 })); } };

const PANO_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="1.5"/><path d="M7 9l5 4 5-5"/><circle cx="7" cy="9" r="1.2" fill="#fff"/><circle cx="12" cy="13" r="1.2" fill="#fff"/><circle cx="17" cy="8" r="1.2" fill="#fff"/></svg>';
const d6on = () => CLOCK.day === 6 && met(6);
HOOKS.unshift(() => (A && d6on() && !solved('d6-q') && !PN.open && !dedBusy() && PN.fin < 1 && Math.hypot(H.x - BX + 1.2, H.z - BZ) < 3.4 ? ['pano', PANO_SVG, 'PANOYA BAK', openPano] : null));
TICKS.push((dt, t) => {
  PG.visible = !!A && CLOCK.day >= 6 && CLOCK.day <= 7;
  if (!PG.visible) return;
  if (PN.finT >= 0 && PN.fin < 1) { PN.fin = Math.min(1, PN.fin + dt * .8); PN.dirty = true; if (PN.fin >= 1) { PN.finT = -1; if (A) { A.chime(7); A.kick(); A.burstAt(BX - .3, BY + .6, BZ, 30); } setTimeout(() => { closePano(true); ask(Q6); }, 1300); } }
  if (PN.xs.length) { PN.xs.forEach(x => { x.t += dt; }); PN.xs = PN.xs.filter(x => x.t < .9); PN.dirty = true; }
  if (PN.hint) PN.dirty = true;
  if (PN.dirty || (PN.open && PN.sel)) draw(t);
  if (PN.open) { CTRL.cam = PN.cam; CTRL.lock = true; }
});
// soru kapanınca kamera geri gelsin (closePano(true) kamerayı tutmuştu)
let wasQ = false; TICKS.push(() => { const q = dedBusy(); if (wasQ && !q && !PN.open && PN.cam) { if (CTRL.cam === PN.cam) { CTRL.cam = null; CTRL.lock = false; } PN.cam = null; hero.G.visible = true; unclear(); } wasQ = q; });
draw(0);

export function panoGoal() {
  if (solved('d6-q')) return null;
  if (PN.open || dedBusy()) return { x: BX, z: BZ, txt: `Panoda ipleri bağla · ${linked()}/${EVID.length}`, noArrow: true };
  return { x: BX - 1.2, z: BZ, txt: `Deniz'in panosunda kanıtları bağla · ${linked()}/${EVID.length}`, k: 'meet' };
}
if (/[?&]dbg/.test(location.search)) window.__pano = { PN, EVID, CAUSE, CENTER, openPano, closePano, Q6, BX, BZ, scr: (cx, cy) => { const p = new THREE.Vector3((cx / W - .5) * BW, BY + (.5 - cy / HH) * BHh, .07); PG.localToWorld(p); p.project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; } };
