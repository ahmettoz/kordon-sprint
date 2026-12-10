// Dedektif kiti: "yaklaş, E'ye bas" yerine gerçek bulmaca.
//  İNCELE  → kamera ipucuna yaklaşır, oyuncu çömelir, gözlem el yazısıyla ekrana düşer (not alınır)
//  ÇIKARIM → soru + notların; doğru notu daire içine al (yanlışta ceza yok, 2 yanlıştan sonra ipucu)
//  İZ SÜR  → yerdeki çamurlu izler; ok yok, izler sadece yakında görünür, kaybedersen iç ses yardım eder
// Gün akışı days.js'de; burası sadece araçlar. Kayıt: localStorage km-ded {notes, solved, trail}.
import * as THREE from '../js/three.module.min.js';
import { scene, H, hero, CTRL, TICKS, inkHull, camera, snap, heroReact } from './k.js';
import { HOOKS } from './minigames.js';
import { addEvidence } from './dava.js';
import { P as CROWD } from './crowd.js';

let A = null;
const LS = 'km-ded';
export const DED = JSON.parse(localStorage.getItem(LS) || '{}');
DED.notes = DED.notes || []; DED.solved = DED.solved || []; DED.trail = DED.trail || {};
const save = () => localStorage.setItem(LS, JSON.stringify(DED));
export const hasNote = id => DED.notes.includes(id);
export const solved = id => DED.solved.includes(id);
export const noteCount = ids => ids.filter(hasNote).length;
const busy = () => INS.on || Q.on || KIT.on || PH.on || document.body.classList.contains('sleep');
export const dedBusy = () => INS.on || Q.on || KIT.on || PH.on;

// ---------- arayüz (kutu yok: lens vinyeti + el yazısı) ----------
const css = document.createElement('style'); css.textContent = `
#dedLens{position:fixed;inset:0;z-index:18;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse 46% 52% at 50% 44%,transparent 62%,rgba(8,9,14,.55) 80%,rgba(8,9,14,.86))}
body.ins #dedLens{opacity:1}
#dedNote{position:fixed;left:0;right:0;bottom:0;z-index:19;padding:0 max(7vw,24px) calc(env(safe-area-inset-bottom,0px) + 34px);text-align:center;pointer-events:none;opacity:0;transform:translateY(16px);transition:opacity .45s,transform .6s cubic-bezier(.16,1,.3,1)}
#dedNote.on{opacity:1;transform:none;pointer-events:auto;cursor:pointer}
#dedNote small{display:block;font:500 12px "Geist Mono",monospace;letter-spacing:.18em;color:#ffb38f;margin-bottom:8px;text-shadow:0 1px 8px rgba(0,0,0,.9)}
#dedNote p{margin:0 auto;max-width:760px;font:500 clamp(25px,3.4vw,36px)/1.18 Caveat,'Segoe Print',cursive;color:#fff8e6;text-shadow:0 2px 16px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.9);min-height:1.2em}
#dedNote i{display:inline-block;margin-top:12px;font:700 13px "Geist Mono",monospace;letter-spacing:.2em;color:#ff6b57;border:2.5px solid #ff6b57;border-radius:6px;padding:4px 10px;transform:rotate(-5deg) scale(1.6);opacity:0;transition:transform .35s cubic-bezier(.34,1.56,.64,1),opacity .2s}
#dedNote.st i{transform:rotate(-5deg) scale(1);opacity:1}
#dedNote em{display:block;margin-top:10px;font:500 11px "Geist Mono",monospace;letter-spacing:.14em;color:rgba(255,255,255,.55);font-style:normal}
#dedQ{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;justify-content:flex-start;align-items:center;padding:7vh max(6vw,22px) calc(env(safe-area-inset-bottom,0px) + 5vh);background:radial-gradient(90% 80% at 50% 50%,rgba(10,12,18,.8),rgba(4,5,9,.95));backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);color:#f6ecd2;text-align:center;animation:inkIn .7s cubic-bezier(.16,1,.3,1);overflow:auto}
#dedQ[hidden]{display:none}#dedQ>:first-child{margin-top:auto}#dedQ>:last-child{margin-bottom:auto}
#dedQ small{font:500 12px "Geist Mono",monospace;letter-spacing:.18em;color:#ffb38f;margin-bottom:10px}
#dedQ h2{margin:0 0 6px;font:700 clamp(34px,5.4vw,58px)/1.02 Caveat,cursive;color:#fff;max-width:820px}
#dedQ .how{font:500 13px Geist,Arial;color:rgba(246,236,210,.6);margin:0 0 18px}
#dedQ .img{width:min(500px,100%);margin:-6px 0 10px}#dedQ .img svg{width:100%;height:auto;display:block}
#dedQ .ns{display:flex;flex-direction:column;gap:4px;align-items:flex-start;width:min(600px,100%)}
#dedQ .n{position:relative;border:0;background:none;color:#f6ecd2;font:500 clamp(22px,2.7vw,29px)/1.12 Caveat,cursive;text-align:left;padding:9px 18px 9px 40px;cursor:pointer;transform:rotate(var(--r));transition:transform .35s cubic-bezier(.16,1,.3,1),color .3s,opacity .3s;-webkit-tap-highlight-color:transparent}
#dedQ .n::before{content:attr(data-k);position:absolute;left:8px;top:10px;font:500 12px "Geist Mono",monospace;color:#ffb38f;letter-spacing:.06em}
#dedQ .n:hover{color:#fff;transform:rotate(var(--r)) translateX(4px)}
#dedQ .n svg{position:absolute;inset:-4px -2px;width:calc(100% + 4px);height:calc(100% + 8px);overflow:visible;pointer-events:none}
#dedQ .n svg path{fill:none;stroke:#ff5b4a;stroke-width:3;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0;transition:stroke-dashoffset .55s cubic-bezier(.65,0,.35,1)}
#dedQ .n.ck svg .c,#dedQ .n.no svg .x{stroke-dashoffset:0;opacity:1}#dedQ .n.no svg .x{transition-delay:.1s}
#dedQ .n.no{opacity:.4;pointer-events:none}#dedQ .n.ok{color:#ffe7a3}
#dedQ .n.hint{animation:dqHint 1.4s ease-in-out infinite}
@keyframes dqHint{0%,100%{transform:rotate(var(--r))}50%{transform:rotate(var(--r)) translateX(10px);color:#ffe7a3}}
#dedQ .ans{min-height:2.3em;margin:16px 0 0;max-width:680px;font:500 clamp(22px,2.8vw,30px)/1.15 Caveat,cursive;color:#ffd27a}
#dedQ .ans.bad{color:rgba(246,236,210,.75)}
#dedQ .st{font:700 14px "Geist Mono",monospace;letter-spacing:.22em;color:#ff6b57;border:3px solid #ff6b57;border-radius:6px;padding:5px 12px;transform:rotate(-6deg) scale(1.7);opacity:0;transition:transform .35s cubic-bezier(.34,1.56,.64,1),opacity .2s;margin-top:10px}
#dedQ.win .st{opacity:1;transform:rotate(-6deg) scale(1)}
#dedQ .go{margin-top:18px;border:0;border-radius:999px;background:#ff5b1f;color:#fff;font:600 15px Geist,Arial;padding:12px 26px;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s}
#dedQ.win .go{opacity:1;pointer-events:auto}
body.ins #actBtn,body.ins #kzGoal,body.ins #crBtn,body.ins #bkBtn,body.ins #photoBtn,body.ins #punchBtn,body.dq #say{display:none!important}
@media (pointer:coarse){#dedNote{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 120px)}}`;
document.head.appendChild(css);
const lens = document.createElement('div'); lens.id = 'dedLens'; document.body.appendChild(lens);
const noteEl = document.createElement('div'); noteEl.id = 'dedNote'; noteEl.innerHTML = '<small></small><p></p><i>NOT ALINDI</i><em>DOKUN / E · DEVAM</em>'; document.body.appendChild(noteEl);
const qEl = document.createElement('div'); qEl.id = 'dedQ'; qEl.hidden = true; document.body.appendChild(qEl);

// ---------- ipuçları ----------
const CLUES = {};
const sparkTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff6d8'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? 6 : 30; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
// def: { id, x, z, y, r, title, note, on(), build(G), ev: [k, t, d] }
export function clue(def) {
  const G = new THREE.Group(); G.position.set(def.x, 0, def.z); G.visible = false; scene.add(G);
  if (def.build) { def.build(G); inkHull(G, .018); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, opacity: 0 })); sp.position.set(def.x, (def.y ?? .3) + .55, def.z); sp.scale.setScalar(.5); scene.add(sp);
  Object.assign(def, { G, sp, r: def.r || 2.3, ph: Math.random() * 6 }); CLUES[def.id] = def; return def;
}
const clueOn = c => !!A && (!c.on || c.on());
const INS = { on: null, t: 0, typed: 0, done: false, cool: 0 };
function nearClue() { if (performance.now() < INS.cool) return null; let b = null, bd = 1e9; for (const id in CLUES) { const c = CLUES[id]; if (hasNote(id) || !clueOn(c)) continue; const d = Math.hypot(H.x - c.x, H.z - c.z); if (d < c.r && d < bd) { bd = d; b = c; } } return b; }
const MAG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>';
HOOKS.unshift(() => { if (!A || busy()) return null; const c = nearClue(); return c ? ['ins', c.icon || MAG, c.label || 'İNCELE', () => inspect(c)] : null; });
function inspect(c) {
  if (INS.on) return; Object.assign(INS, { on: c, t: 0, typed: 0, done: false });
  CTRL.lock = true; H.vx = H.vz = 0; H.v = 0;
  const dx = H.x - c.x, dz = H.z - c.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, cy = c.y ?? .3;
  // oyuncunun gözünden bak: kamera ipucuna eğilir, oyuncu gizlenir (kafası ipucunu kapatmasın)
  H.h = Math.atan2(c.x - H.x, c.z - H.z); hero.G.visible = false;
  const dist = c.camD ?? 1.45, sx = -uz * (c.side ?? .25), sz = ux * (c.side ?? .25);
  CTRL.cam = { pos: new THREE.Vector3(c.x + ux * dist + sx, cy + (c.camY ?? 1.25), c.z + uz * dist + sz), look: new THREE.Vector3(c.x, cy, c.z) };
  document.body.classList.add('ins'); noteEl.querySelector('small').textContent = (c.tag || 'İNCELEME') + ' · ' + (c.title || 'İPUCU').toLocaleUpperCase('tr');
  noteEl.querySelector('p').textContent = ''; noteEl.classList.remove('st'); noteEl.classList.add('on');
  if (A) { A.whoosh(); A.tone(330, .1, .5, 'sine', .04, 440); }
}
// yakın çekimde kalabalık kadraja girmesin: kamera ile ipucu arasındakileri geçici gizle
const segD = (px, pz, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1, k = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L)); return Math.hypot(px - ax - vx * k, pz - az - vz * k); };
export function clearShot(cp, c) { for (const p of CROWD) if (!p.off && (segD(p.x, p.z, cp.x, cp.z, c.x, c.z) < 1.4 || Math.hypot(p.x - c.x, p.z - c.z) < 2.8 || Math.hypot(p.x - cp.x, p.z - cp.z) < 2.2)) p.off = 'ded'; }
export const unclear = () => { for (const p of CROWD) if (p.off === 'ded') p.off = false; };
function finishInspect() {
  const c = INS.on; if (!c) return;
  if (!INS.done) { INS.typed = c.note.length; INS.done = true; noteEl.querySelector('p').textContent = c.note; stamp(c); return; }
  INS.on = null; INS.cool = performance.now() + 450; CTRL.cam = null; CTRL.lock = false; hero.G.visible = true; unclear(); document.body.classList.remove('ins'); noteEl.classList.remove('on', 'st');
  if (A) A.tick(); setTimeout(() => heroReact('think', { pri: 1 }), 200); dispatchEvent(new CustomEvent('km-note', { detail: c.id })); if (c.after) c.after();
}
function stamp(c) {
  if (hasNote(c.id)) return; DED.notes.push(c.id); save(); noteEl.classList.add('st');
  if (A) { A.chime(4 + Math.min(4, DED.notes.length % 5)); A.burstAt(c.x, (c.y ?? .3) + .4, c.z, 18); A.tone(160, 0, .08, 'square', .05); }
  if (c.ev) addEvidence('note-' + c.id, c.ev[0], c.ev[1], c.ev[2]);
}
noteEl.addEventListener('pointerdown', e => { e.stopPropagation(); finishInspect(); });
addEventListener('keydown', e => {
  if (INS.on && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) { e.preventDefault(); finishInspect(); }
  else if (Q.on && Q.win && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); closeQ(); }
});
TICKS.push((dt, t) => {
  if (!A) return;
  for (const id in CLUES) { const c = CLUES[id], on = clueOn(c), got = hasNote(id); c.G.visible = on; const d = Math.hypot(H.x - c.x, H.z - c.z);
    const a = on && !got && INS.on !== c ? Math.max(0, Math.min(1, (11 - d) / 4)) : 0; c.sp.visible = a > 0; if (a > 0) { c.sp.material.opacity = a * (.55 + Math.sin(t * 5 + c.ph) * .4); c.sp.material.rotation = t * .8 + c.ph; c.sp.scale.setScalar(.38 + Math.sin(t * 3 + c.ph) * .08); } }
  if (INS.on && CTRL.cam) clearShot(CTRL.cam.pos, INS.on);
  if (INS.on) { const c = INS.on; INS.t += dt;
    if (!INS.done && INS.t > .55) { const k = Math.min(c.note.length, Math.floor((INS.t - .55) * 38)); if (k !== INS.typed) { INS.typed = k; noteEl.querySelector('p').textContent = c.note.slice(0, k); if (k % 4 === 0) A.tone(1800 + Math.random() * 400, 0, .02, 'triangle', .015); }
      if (k >= c.note.length) { INS.done = true; stamp(c); } } }
});

// ---------- çıkarım: soru + notlar, doğru notu daire içine al ----------
const Q = { on: null, wrong: 0, win: false };
const CIRC = '<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path class="c" pathLength="1" d="M8 22 C 6 6, 40 2, 70 4 S 99 14, 96 24 S 60 40, 30 37 S 2 30, 10 14"/><path class="x" pathLength="1" d="M6 8 L 94 34 M 92 6 L 8 33"/></svg>';
// def: { id, who, q, how, opts: [{ id(note id), t(text), ok, r(reply) }], win: 'sonuç', hint: 'ipucu cümlesi', done() }
export function ask(def) {
  if (Q.on || solved(def.id)) return; Q.on = def; Q.wrong = 0; Q.win = false; CTRL.lock = true; H.vx = H.vz = 0; document.body.classList.add('dq'); qEl.classList.remove('win');
  const rot = [-1.2, .8, -.5, 1.1, -.9];
  qEl.innerHTML = `<small>${def.tag || 'ÇIKARIM'} · ${(def.who || 'İç ses').toLocaleUpperCase('tr')}</small><h2>${def.q}</h2><p class="how">${def.how || 'Hangi not cevaplıyor? Birini daire içine al.'}</p>${def.img ? `<div class="img">${def.img}</div>` : ''}
    <div class="ns">${def.opts.map((o, i) => `<button class="n" data-i="${i}" data-k="${def.noKey ? '' : String.fromCharCode(65 + i)}" style="--r:${rot[i % rot.length]}deg"><span>${o.t}</span>${CIRC}</button>`).join('')}</div>
    <p class="ans"></p><div class="st">${def.stamp || 'ÇÖZÜLDÜ'}</div><button class="go">Devam</button>`;
  qEl.hidden = false; qEl.querySelectorAll('.n').forEach(b => b.onclick = () => pickQ(+b.dataset.i, b));
  qEl.querySelector('.go').onclick = closeQ;
  if (A) { A.whoosh(); A.tone(196, 0, .9, 'sine', .05, 262); }
}
function pickQ(i, b) {
  const def = Q.on; if (!def || Q.win) return; const o = def.opts[i], ans = qEl.querySelector('.ans');
  b.classList.add('ck');
  if (o.ok) { Q.win = true; b.classList.add('ok'); qEl.querySelectorAll('.n').forEach(n => n.classList.remove('hint'));
    setTimeout(() => { qEl.classList.add('win'); ans.classList.remove('bad'); ans.textContent = def.win; if (A) { A.unlock(); A.chime(6); A.kick(); } }, 450);
    if (!solved(def.id)) { DED.solved.push(def.id); save(); }
    if (def.ev) addEvidence('q-' + def.id, 'ÇIKARIM', def.ev[0], def.ev[1]);
    return; }
  Q.wrong++; setTimeout(() => { b.classList.add('no'); }, 350); ans.classList.add('bad'); ans.textContent = o.r || 'Hmm... bu notla olmuyor.';
  if (A) A.tone(220, 0, .18, 'triangle', .06, 180);
  if (Q.wrong >= 2) { const k = def.opts.findIndex(x => x.ok); const nb = qEl.querySelector(`.n[data-i="${k}"]`); if (nb) nb.classList.add('hint'); if (def.hint) setTimeout(() => { if (!Q.win) ans.textContent = def.hint; }, 1600); }
}
function closeQ() { const def = Q.on; if (!def || !Q.win) return; Q.on = null; qEl.hidden = true; CTRL.lock = false; document.body.classList.remove('dq'); if (A) A.tick(); heroReact('nod', { pri: 1 }); setTimeout(() => heroReact('cheer', { pri: 1 }), 1100); if (def.done) setTimeout(def.done, 250); }

// ---------- iz sürme: çamurlu ayak izleri ----------
const footGeo = (() => { const s = new THREE.Shape(); s.absellipse(0, .07, .085, .15, 0, Math.PI * 2); const g1 = new THREE.ShapeGeometry(s, 10); const s2 = new THREE.Shape(); s2.absellipse(0, -.16, .07, .08, 0, Math.PI * 2); const g2 = new THREE.ShapeGeometry(s2, 8);
  const pos = [...g1.attributes.position.array, ...g2.attributes.position.array], idx = [...g1.index.array, ...g2.index.array.map(i => i + g1.attributes.position.count)];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.rotateX(-Math.PI / 2); return g; })();
const TRAILS = {};
// def: { id, pts: [[x,z],...], step, faint: [[z0,z1]] bölgede izler soluk, on(), col }
export function trail(def) {
  const P = []; let carry = 0, side = 1; const step = def.step || .8;
  for (let i = 0; i < def.pts.length - 1; i++) { const [x0, z0] = def.pts[i], [x1, z1] = def.pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    for (let s = carry; s < L; s += step) { side = -side; P.push({ x: x0 + ux * s - uz * side * .13, z: z0 + uz * s + ux * side * .13, h: Math.atan2(ux, uz), seg: i }); } carry = (carry + Math.ceil((L - carry) / step) * step) - L; }
  const mat = new THREE.MeshBasicMaterial({ color: def.col || 0x3d3324, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const M = new THREE.InstancedMesh(footGeo, mat, P.length); M.frustumCulled = false; M.renderOrder = 2; scene.add(M); M.visible = false;
  Object.assign(def, { P, M, prog: DED.trail[def.id] || 0, lostT: 0, lostSaid: 0 }); TRAILS[def.id] = def; return def;
}
export const trailDone = id => (DED.trail[id] || 0) >= (TRAILS[id] ? TRAILS[id].P.length - 3 : 1e9);
// sıradaki hedef: ok yok (k:'trail'); uzun süre kaybolursan ok geri gelir
export function trailGoal(id, txt) {
  const T = TRAILS[id]; if (!T) return null; const i = Math.min(T.P.length - 1, T.prog + 5), p = T.P[i];
  return { x: p.x, z: p.z, txt: T.lost ? 'İzleri kaybettin: son izin yanına dön' : txt, k: T.lost ? 'trailLost' : 'trail', noArrow: !T.lost };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
TICKS.push((dt) => {
  if (!A) return;
  for (const id in TRAILS) { const T = TRAILS[id], on = !!(T.on ? T.on() : true) && !trailDone(id); T.M.visible = on || (T.keep && T.keep()); if (!T.M.visible) continue;
    let nearest = 1e9;
    for (let i = 0; i < T.P.length; i++) { const p = T.P[i], d = Math.hypot(H.x - p.x, H.z - p.z); if (i >= T.prog) nearest = Math.min(nearest, d);
      let a = Math.max(0, Math.min(1, (13 - d) / 4)); if (T.faint && T.faint.some(([a0, a1]) => i >= a0 && i <= a1)) a *= .45; if (i < T.prog - 6) a *= .35;
      _e.set(0, p.h, 0); _q.setFromEuler(_e); _s.setScalar(a > .02 ? .75 + a * .25 : 0); _m.compose(_v.set(p.x, .025, p.z), _q, _s); T.M.setMatrixAt(i, _m);
      if (on && d < 2.4 && i > T.prog && i <= T.prog + 14) { T.prog = i; DED.trail[id] = i; save(); if (T.lost) { T.lost = false; } } }
    T.M.instanceMatrix.needsUpdate = true;
    if (on && T.active && T.active()) { T.lostT = nearest > 16 ? T.lostT + dt : 0; if (T.lostT > 5 && !T.lost) { T.lost = true; if (!T.lostSaid++) A.talk('İç ses', ['İzleri kaybettim... Son gördüğüm ize dönüp etrafa bakayım.']); } }
    if (on && trailDone(id) && T.done) T.done();
  }
});

// ---------- su test kiti: çalkala → renk çıkar → tablodaki rengi bul ----------
export const KIT_COL = ['#bfe3e6', '#b6c79a', '#a39a5e', '#86703f', '#5b3f24'];
const KIT_TXT = ['temiz', 'hafif', 'bulanık', 'kirli', 'çok kirli'];
const kitEl = document.createElement('div'); kitEl.id = 'dedKit'; kitEl.hidden = true; document.body.appendChild(kitEl);
const kcss = document.createElement('style'); kcss.textContent = `
#dedKit{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;justify-content:flex-start;overflow:auto;align-items:center;gap:6px;padding:6vh 24px calc(env(safe-area-inset-bottom,0px) + 4vh);background:radial-gradient(90% 80% at 50% 45%,rgba(10,14,20,.78),rgba(4,5,9,.95));backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);color:#f6ecd2;text-align:center;animation:inkIn .6s cubic-bezier(.16,1,.3,1)}
#dedKit[hidden]{display:none}#dedKit>:first-child{margin-top:auto}#dedKit>:last-child{margin-bottom:auto}
#dedKit small{font:500 12px "Geist Mono",monospace;letter-spacing:.18em;color:#ffb38f}
#dedKit h2{margin:2px 0 0;font:700 clamp(30px,4.6vw,48px)/1.02 Caveat,cursive;color:#fff}
#dedKit .tube{width:120px;height:min(36vh,280px);margin:12px 0 6px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#dedKit .tube.sh{animation:kShake .42s cubic-bezier(.36,.07,.19,.97)}
@keyframes kShake{20%{transform:rotate(-16deg) translateY(-6px)}45%{transform:rotate(13deg)}70%{transform:rotate(-8deg)}100%{transform:none}}
#dedKit .tube .liq{transition:fill .5s}
#dedKit .how{font:500 clamp(22px,2.8vw,28px)/1.15 Caveat,cursive;color:#ffd27a;min-height:1.2em;margin:0}
#dedKit .sw{display:flex;gap:clamp(8px,2vw,16px);margin-top:12px;opacity:.25;pointer-events:none;transition:opacity .4s}
#dedKit.rd .sw{opacity:1;pointer-events:auto}
#dedKit .sw button{border:0;background:none;color:#f6ecd2;display:flex;flex-direction:column;align-items:center;gap:4px;font:500 20px/1 Caveat,cursive;cursor:pointer;padding:4px;-webkit-tap-highlight-color:transparent}
#dedKit .sw i{display:block;width:clamp(42px,9vw,58px);height:clamp(42px,9vw,58px);border-radius:46% 54% 50% 50%/55% 45% 55% 45%;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18);transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
#dedKit .sw button:hover i{transform:scale(1.08) rotate(-4deg)}
#dedKit .sw button.no{opacity:.3}#dedKit .sw button.hint i{animation:kHint 1.2s ease-in-out infinite}#dedKit .sw button.ok i{outline:3px solid #ff5b4a;outline-offset:4px}
@keyframes kHint{50%{transform:scale(1.18)}}
#dedKit .sw span{font:500 10px "Geist Mono",monospace;letter-spacing:.06em;color:rgba(246,236,210,.55)}`;
document.head.appendChild(kcss);
const KIT = { on: null, sh: 0, wrong: 0 };
const tubeSvg = c => `<svg class="tube" viewBox="0 0 60 200"><path d="M14 6h32" stroke="#f6ecd2" stroke-width="5" stroke-linecap="round"/><path class="liq" d="M18 46 h24 v124 a12 12 0 0 1 -24 0z" fill="${c}"/><path d="M18 46 q6 -5 12 0 t12 0" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2"/><path d="M17 8 v162 a13 13 0 0 0 26 0 V8" fill="none" stroke="#f6ecd2" stroke-width="3.5"/><path d="M23 30 v120" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/></svg>`;
// def: { v: 1..5, title, onDone(v) }
export function testKit(def) {
  if (KIT.on) return; Object.assign(KIT, { on: def, sh: 0, wrong: 0 }); CTRL.lock = true; H.vx = H.vz = 0; document.body.classList.add('dq');
  kitEl.classList.remove('rd');
  kitEl.innerHTML = `<small>TEST KİTİ · ${def.title || 'NUMUNE'}</small><h2>Tüpü çalkala</h2>${tubeSvg('#e8eef0')}<p class="how">Tüpe 3 kez dokun (ya da E)</p><div class="sw">${KIT_COL.map((c, i) => `<button data-v="${i + 1}"><i style="background:${c}"></i>${i + 1}<span>${KIT_TXT[i]}</span></button>`).join('')}</div>`;
  kitEl.hidden = false; kitEl.querySelector('.tube').onclick = shake;
  kitEl.querySelectorAll('.sw button').forEach(b => b.onclick = () => pickKit(+b.dataset.v, b));
  if (A) { A.splash && A.splash(); }
}
function shake() {
  if (!KIT.on || KIT.sh >= 3) return; KIT.sh++; const t = kitEl.querySelector('.tube'); t.classList.remove('sh'); void t.getBoundingClientRect(); t.classList.add('sh');
  const k = KIT.sh / 3, from = [232, 238, 240], to = KIT_COL[KIT.on.v - 1].match(/\w\w/g).map(h => parseInt(h, 16)), c = from.map((f, i) => Math.round(f + (to[i] - f) * k));
  t.querySelector('.liq').setAttribute('fill', `rgb(${c})`); if (A) A.tone(500 + KIT.sh * 140, 0, .12, 'triangle', .06, 300);
  if (KIT.sh >= 3) { kitEl.classList.add('rd'); kitEl.querySelector('h2').textContent = 'Hangi renge benziyor?'; kitEl.querySelector('.how').textContent = 'Tüpün rengini tablodakiyle eşleştir'; if (A) A.chime(2); }
}
function pickKit(v, b) {
  const def = KIT.on; if (!def || KIT.sh < 3) return; const how = kitEl.querySelector('.how');
  if (v === def.v) { b.classList.add('ok'); how.textContent = `${v}/5 · ${KIT_TXT[v - 1]}. Deftere yazdım.`; if (A) { A.chime(5); A.unlock(); }
    setTimeout(() => { kitEl.hidden = true; KIT.on = null; CTRL.lock = false; document.body.classList.remove('dq'); def.onDone && def.onDone(v); }, 1300); return; }
  KIT.wrong++; b.classList.add('no'); how.textContent = v < def.v ? 'Tüp bundan daha koyu. Tekrar bak.' : 'Tüp bundan daha açık. Tekrar bak.'; if (A) A.tone(220, 0, .18, 'triangle', .06, 180);
  if (KIT.wrong >= 2) kitEl.querySelector(`.sw button[data-v="${def.v}"]`).classList.add('hint');
}
addEventListener('keydown', e => { if (KIT.on && (e.code === 'KeyE' || e.code === 'Space')) { e.preventDefault(); shake(); } });

// ---------- foto kanıt: vizör; el titrer, hedef ortadaki kareye girince deklanşöre bas ----------
const camEl = document.createElement('div'); camEl.id = 'dedCam'; camEl.hidden = true; document.body.appendChild(camEl);
const ccss = document.createElement('style'); ccss.textContent = `
#dedCam{position:fixed;inset:0;z-index:38;pointer-events:none;color:#fff;font:500 12px "Geist Mono",monospace;letter-spacing:.14em}
#dedCam[hidden]{display:none}
#dedCam .vig{position:absolute;inset:0;background:radial-gradient(ellipse 70% 70% at 50% 50%,transparent 60%,rgba(0,0,0,.55))}
#dedCam .c{position:absolute;width:34px;height:34px;border:3px solid rgba(255,255,255,.9)}
#dedCam .c1{left:5vw;top:7vh;border-right:0;border-bottom:0}#dedCam .c2{right:5vw;top:7vh;border-left:0;border-bottom:0}#dedCam .c3{left:5vw;bottom:7vh;border-right:0;border-top:0}#dedCam .c4{right:5vw;bottom:7vh;border-left:0;border-top:0}
#dedCam .box{position:absolute;left:50%;top:50%;width:var(--bw);height:var(--bh);transform:translate(-50%,-50%);border:2.5px solid rgba(255,255,255,.75);border-radius:6px;transition:border-color .15s,box-shadow .15s}
#dedCam.in .box{border-color:#7dff9a;box-shadow:0 0 0 2px rgba(125,255,154,.35),inset 0 0 24px rgba(125,255,154,.25)}
#dedCam .dot{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid #ffd27a;box-shadow:0 0 10px rgba(255,210,122,.8)}
#dedCam .top{position:absolute;top:calc(env(safe-area-inset-top,0px) + 7vh + 6px);left:0;right:0;text-align:center}#dedCam .top b{color:#ff4d3d}
#dedCam .msg{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 7vh + 104px);text-align:center;font:500 clamp(22px,2.8vw,30px)/1.15 Caveat,cursive;letter-spacing:0;text-shadow:0 2px 12px rgba(0,0,0,.8)}
#dedCam .sh{pointer-events:auto;position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 7vh + 14px);transform:translateX(-50%);width:74px;height:74px;border-radius:50%;border:0;background:#fff;box-shadow:0 0 0 5px rgba(255,255,255,.4),0 8px 24px rgba(0,0,0,.3);cursor:pointer;transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
#dedCam .sh:active{transform:translateX(-50%) scale(.9)}
#dedCam .pol{position:absolute;left:50%;top:44%;width:min(300px,62vw);padding:10px 10px 34px;background:#fbf7ee;transform:translate(-50%,-50%) rotate(-4deg);box-shadow:0 18px 50px rgba(0,0,0,.5);animation:polIn .6s cubic-bezier(.16,1,.3,1)}
#dedCam .pol img{width:100%;display:block;aspect-ratio:4/3;object-fit:cover}#dedCam .pol span{position:absolute;left:0;right:0;bottom:6px;text-align:center;color:#2b2622;font:600 22px Caveat,cursive;letter-spacing:0}
@keyframes polIn{from{opacity:0;transform:translate(-50%,-30%) rotate(-14deg) scale(.7)}}
body.dcam #actBtn,body.dcam #kzGoal,body.dcam #say,body.dcam #crBtn,body.dcam #bkBtn,body.dcam #photoBtn,body.dcam #punchBtn,body.dcam #davaBtn{display:none!important}
body.dcam #hud,body.dcam #minimap,body.dcam #takEye,body.ins #hud,body.ins #minimap{visibility:hidden!important}`;
document.head.appendChild(ccss);
const PH = { on: null, t: 0, miss: 0, amp: 1, inside: false, done: false };
const _p = new THREE.Vector3();
DED.ph = DED.ph || {};
// def: { id, x, y, z, title, amp (sallanma m), onDone(url) }
export function photoEv(def) {
  if (PH.on) return; Object.assign(PH, { on: def, t: 0, miss: 0, amp: def.amp || .9, inside: false, done: false }); CTRL.lock = true; H.vx = H.vz = 0; hero.G.visible = false; document.body.classList.add('dcam');
  const dx = def.x - H.x, dz = def.z - H.z, d = Math.hypot(dx, dz) || 1, back = Math.max(0, 5.5 - d);
  CTRL.cam = { pos: new THREE.Vector3(H.x - dx / d * back, 1.65, H.z - dz / d * back), look: new THREE.Vector3(def.x, def.y || .4, def.z) };
  camEl.innerHTML = `<div class="vig"></div><i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i><div class="box"></div><div class="dot"></div><div class="top"><b>●</b> FOTO KANIT · ${(def.title || '').toLocaleUpperCase('tr')}</div><div class="msg">Sarı noktayı karenin içine al ve çek</div><button class="sh" aria-label="Çek"></button>`;
  const bw = Math.min(innerWidth, innerHeight) * .26; camEl.style.setProperty('--bw', bw + 'px'); camEl.style.setProperty('--bh', bw * .8 + 'px');
  camEl.hidden = false; camEl.querySelector('.sh').onclick = shoot; if (A) A.tone(1200, 0, .05, 'square', .03);
}
function shoot() {
  const def = PH.on; if (!def || PH.done) return; const fl = document.getElementById('photoFlash');
  if (fl) { fl.style.transition = 'none'; fl.style.opacity = .85; requestAnimationFrame(() => { fl.style.transition = 'opacity .5s ease-out'; fl.style.opacity = 0; }); }
  if (A) { A.tone(2400, 0, .03, 'square', .05); A.tone(900, .04, .06, 'triangle', .06, 400); }
  const msg = camEl.querySelector('.msg');
  if (!PH.inside) { PH.miss++; PH.amp *= .62; msg.textContent = PH.miss >= 2 ? 'Nefesini tut... nokta karede kalınca çek.' : 'Bulanık çıktı! Hedef karenin dışındaydı. Tekrar dene.'; if (A) A.tone(200, .08, .2, 'triangle', .05, 150); return; }
  PH.done = true; const url = snap();
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); const sw = im.width * .62, sh = sw * .75; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, 0, 320, 240); const small = c.toDataURL('image/jpeg', .7);
    DED.ph[def.id] = small; try { save(); } catch (_) { delete DED.ph[def.id]; }
    camEl.querySelector('.box').remove(); camEl.querySelector('.dot').remove(); camEl.querySelector('.sh').remove(); msg.textContent = '';
    camEl.insertAdjacentHTML('beforeend', `<div class="pol"><img src="${small}" alt=""><span>${def.title}</span></div>`);
    if (A) { A.chime(6); A.unlock(); }
    setTimeout(() => { camEl.hidden = true; PH.on = null; CTRL.cam = null; CTRL.lock = false; hero.G.visible = true; document.body.classList.remove('dcam'); heroReact('cheer', { pri: 1 }); def.onDone && def.onDone(small); }, 1700); };
  im.src = url;
}
export const photoTaken = id => !!(DED.ph && DED.ph[id]) || DED.notes.includes('ph-' + id);
TICKS.push((dt, t) => {
  if (!PH.on || PH.done) return; const def = PH.on; PH.t += dt; const a = PH.amp;
  CTRL.cam.look.set(def.x + Math.sin(t * 1.3) * a + Math.sin(t * 3.1) * a * .25, (def.y || .4) + Math.sin(t * 1.9 + 1) * a * .55, def.z + Math.cos(t * 1.1) * a);
  _p.set(def.x, def.y || .4, def.z).project(camera); const sx = (_p.x + 1) / 2 * innerWidth, sy = (1 - _p.y) / 2 * innerHeight;
  const dot = camEl.querySelector('.dot'); if (dot) { dot.style.left = sx + 'px'; dot.style.top = sy + 'px'; }
  const bw = Math.min(innerWidth, innerHeight) * .26, in_ = Math.abs(sx - innerWidth / 2) < bw / 2 && Math.abs(sy - innerHeight / 2) < bw * .4 && _p.z < 1;
  if (in_ !== PH.inside) { PH.inside = in_; camEl.classList.toggle('in', in_); if (in_ && A) A.tone(1500, 0, .03, 'sine', .02); }
});
addEventListener('keydown', e => { if (PH.on && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); shoot(); } });

export function initDedektif(api) { A = api; }
if (/[?&]dbg/.test(location.search)) window.__ded = { DED, CLUES, TRAILS, inspect, ask, finishInspect, closeQ, pickQ, Q, INS, KIT, testKit, PH, photoEv, shoot };
