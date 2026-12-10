// Dedektif kiti: "yaklaş, E'ye bas" yerine gerçek bulmaca.
//  İNCELE  → kamera ipucuna yaklaşır, oyuncu çömelir, gözlem el yazısıyla ekrana düşer (not alınır)
//  ÇIKARIM → soru + notların; doğru notu daire içine al (yanlışta ceza yok, 2 yanlıştan sonra ipucu)
//  İZ SÜR  → yerdeki çamurlu izler; ok yok, izler sadece yakında görünür, kaybedersen iç ses yardım eder
// Gün akışı days.js'de; burası sadece araçlar. Kayıt: localStorage km-ded {notes, solved, trail}.
import * as THREE from '../js/three.module.min.js';
import { scene, H, hero, CTRL, TICKS, inkHull } from './k.js';
import { HOOKS } from './minigames.js';
import { addEvidence } from './dava.js';

let A = null;
const LS = 'km-ded';
export const DED = JSON.parse(localStorage.getItem(LS) || '{}');
DED.notes = DED.notes || []; DED.solved = DED.solved || []; DED.trail = DED.trail || {};
const save = () => localStorage.setItem(LS, JSON.stringify(DED));
export const hasNote = id => DED.notes.includes(id);
export const solved = id => DED.solved.includes(id);
export const noteCount = ids => ids.filter(hasNote).length;
const busy = () => INS.on || Q.on || document.body.classList.contains('sleep');
export const dedBusy = () => INS.on || Q.on;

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
#dedQ{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:7vh max(6vw,22px) calc(env(safe-area-inset-bottom,0px) + 5vh);background:radial-gradient(90% 80% at 50% 50%,rgba(10,12,18,.8),rgba(4,5,9,.95));backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);color:#f6ecd2;text-align:center;animation:inkIn .7s cubic-bezier(.16,1,.3,1);overflow:auto}
#dedQ[hidden]{display:none}
#dedQ small{font:500 12px "Geist Mono",monospace;letter-spacing:.18em;color:#ffb38f;margin-bottom:10px}
#dedQ h2{margin:0 0 6px;font:700 clamp(34px,5.4vw,58px)/1.02 Caveat,cursive;color:#fff;max-width:820px}
#dedQ .how{font:500 13px Geist,Arial;color:rgba(246,236,210,.6);margin:0 0 18px}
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
HOOKS.unshift(() => { if (!A || busy()) return null; const c = nearClue(); return c ? ['ins', MAG, 'İNCELE', () => inspect(c)] : null; });
function inspect(c) {
  if (INS.on) return; Object.assign(INS, { on: c, t: 0, typed: 0, done: false });
  CTRL.lock = true; H.vx = H.vz = 0; H.v = 0;
  const dx = H.x - c.x, dz = H.z - c.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, cy = c.y ?? .3;
  // oyuncunun gözünden bak: kamera ipucuna eğilir, oyuncu gizlenir (kafası ipucunu kapatmasın)
  H.h = Math.atan2(c.x - H.x, c.z - H.z); hero.G.visible = false;
  const dist = c.camD ?? 1.45, sx = -uz * (c.side ?? .25), sz = ux * (c.side ?? .25);
  CTRL.cam = { pos: new THREE.Vector3(c.x + ux * dist + sx, cy + (c.camY ?? 1.25), c.z + uz * dist + sz), look: new THREE.Vector3(c.x, cy, c.z) };
  document.body.classList.add('ins'); noteEl.querySelector('small').textContent = 'İNCELEME · ' + (c.title || 'İPUCU').toLocaleUpperCase('tr');
  noteEl.querySelector('p').textContent = ''; noteEl.classList.remove('st'); noteEl.classList.add('on');
  if (A) { A.whoosh(); A.tone(330, .1, .5, 'sine', .04, 440); }
}
function finishInspect() {
  const c = INS.on; if (!c) return;
  if (!INS.done) { INS.typed = c.note.length; INS.done = true; noteEl.querySelector('p').textContent = c.note; stamp(c); return; }
  INS.on = null; INS.cool = performance.now() + 450; CTRL.cam = null; CTRL.lock = false; hero.G.visible = true; document.body.classList.remove('ins'); noteEl.classList.remove('on', 'st');
  if (A) A.tick(); dispatchEvent(new CustomEvent('km-note', { detail: c.id })); if (c.after) c.after();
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
  qEl.innerHTML = `<small>ÇIKARIM · ${(def.who || 'İç ses').toLocaleUpperCase('tr')}</small><h2>${def.q}</h2><p class="how">${def.how || 'Hangi not cevaplıyor? Birini daire içine al.'}</p>
    <div class="ns">${def.opts.map((o, i) => `<button class="n" data-i="${i}" data-k="${String.fromCharCode(65 + i)}" style="--r:${rot[i % rot.length]}deg"><span>${o.t}</span>${CIRC}</button>`).join('')}</div>
    <p class="ans"></p><div class="st">ÇÖZÜLDÜ</div><button class="go">Devam</button>`;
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
function closeQ() { const def = Q.on; if (!def || !Q.win) return; Q.on = null; qEl.hidden = true; CTRL.lock = false; document.body.classList.remove('dq'); if (A) A.tick(); if (def.done) setTimeout(def.done, 250); }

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
export function initDedektif(api) { A = api; }
if (/[?&]dbg/.test(location.search)) window.__ded = { DED, CLUES, TRAILS, inspect, ask, finishInspect, closeQ, pickQ, Q, INS };
