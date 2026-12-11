// Körfez'in Hikâyesi: tek 3D dünya, kaydırma kamerayı sahneden sahneye taşır.
import Lenis from './lenis.mjs';
import { createWorld } from './world.js';
import { createSplash } from './splash.js';
import { createFilm } from './film.js';
import { sound } from './sound.js';
import { makeGate } from './gate.js';

const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 700px)').matches || matchMedia('(hover: none)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- durum ----------
const ST = { games: JSON.parse(localStorage.getItem('kz-g3d') || '{}'), released: 0 };
const GAMES = ['pipes', 'drops', 'mud'];
const wins = () => GAMES.filter(g => ST.games[g]).length;
function win(id) {
  if (ST.games[id]) return; ST.games[id] = 1; localStorage.setItem('kz-g3d', JSON.stringify(ST.games));
  const sec = document.querySelector(`[data-game="${id}"]`), w = sec && sec.querySelector('.win');
  if (w) w.textContent = ['Su biraz açıldı.', 'Balıklar geri geliyor.', 'Körfez nefes aldı.'][wins() - 1] || 'Çözüldü.';
  sound.fx('win'); document.dispatchEvent(new CustomEvent('kz-win', { detail: id }));
}

// ---------- 3D dünya ----------
const W = createWorld($('#world'), { phone });
// açılış: Saat Kulesi'nden denize dalan drone filmi (yapay zekâ ile üretilmiş, temsilî)
const FILM = createFilm(W.renderer, { phone });
const SPL = createSplash(W.renderer);
const sizeAll = () => { W.resize(); const c = $('#world'); FILM.resize(c.clientWidth, c.clientHeight); };
const FM = 1.46;   // film bu m değerinde suya değer
// m'den kaydırma konumuna (target() tek yönlü artar → ikiye bölerek ara)
function yOfM(m) { let a = 0, b = A[A.length - 1].y; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (target(c).m < m) a = c; else b = c; } return (a + b) / 2; }
// film durumu: 'top' en üstte bekliyor · 'auto' kendi oynuyor, sayfa onu izliyor · 'free' kullanıcı kaydırıyor (film kaydırmaya bağlı)
const fs = { st: RM ? 'free' : 'top', t: 0, y0: 0 };
function startFilm() {
  if (fs.st !== 'top' || !FILM.ready || document.documentElement.classList.contains('lock')) return false;
  fs.st = 'auto'; fs.t = -1; lenis && lenis.stop(); FILM.seek(0); FILM.play(); sound.fx('whoosh'); return true;
}
const kick = e => { if (fs.st === 'top' && scrollY < 40 && (e.type !== 'keydown' || /Arrow(Down|Right)|PageDown| |Space/.test(e.key || e.code))) { if (startFilm()) e.cancelable && e.preventDefault(); } };
addEventListener('wheel', e => { if (e.deltaY > 0) kick(e); }, { passive: false });
let ty0 = 0; addEventListener('touchstart', e => { ty0 = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', e => { if (ty0 - e.touches[0].clientY > 12) kick(e); }, { passive: false });
addEventListener('keydown', kick);
sizeAll(); addEventListener('resize', () => { sizeAll(); anchors(); });

// kamera durakları: her sahnenin kendi ışığı, suyu ve balık rolü
const K = {
  // m: 0 Belkahve · 0.8 İzmir üstünde uçuş · 1.31 Saat Kulesi'nin yanı · 1.5 denize giriş · 2 suyun içi
  bel:    { m: 0, p: [-20, 6, -12], l: [-12, -2, -46], tod: 0, sick: .15, red: 0, n: 0, c: [0, -9, -30], my: 0 },
  ucus:   { m: .8, p: [-20, 6, -12], l: [-12, -2, -46], tod: 0, sick: .15, red: 0, n: 0, c: [0, -9, -30], my: 0 },
  kule:   { m: 1.31, p: [-20, 4, -12], l: [-12, -3, -46], tod: .04, sick: .15, red: 0, n: 30, c: [-12, -8, -40], my: 0 },
  fall:   { m: 2, p: [-20, -3.5, -12], l: [-12, -7, -46], tod: .06, sick: .12, red: 0, n: 70, c: [-12, -8, -40], my: 0 },
  dive:   { m: 2, p: [0, -4, -6], l: [2, -7.5, -36], tod: .12, sick: .1, red: 0, n: 90, c: [2, -8, -32], my: 0 },
  warm:   { p: [7, -7, -32], l: [0, -9.5, -58], tod: .22, sick: .55, red: 0, n: 48, c: [0, -9, -56], my: 0 },
  sick:   { p: [-5, -9, -52], l: [0, -12, -80], tod: .32, sick: 1, red: .15, n: 10, c: [0, -11, -76], my: 0 },
  seven:  { p: [0, -9.5, -64], l: [0, -10, -74], tod: .42, sick: .8, red: .85, n: 6, c: [3, -12, -80], my: 1 },
  pipe:   { p: [-12, -14, -80], l: [-26, -18.5, -101], tod: .52, sick: .85, red: .2, n: 6, c: [-20, -15, -96], my: 1, game: 1 },
  drain:  { p: [14, -15, -110], l: [27, -19, -128], tod: .62, sick: .8, red: .1, n: 6, c: [20, -15, -122], my: 1, game: 1 },
  mud:    { p: [0, -11, -156], l: [0, -22, -178], tod: .72, sick: .75, red: 0, n: 6, c: [0, -16, -172], my: 1, game: 1 },
  rise:   { p: [0, 2.6, -186], l: [-10, 16, -700], tod: .97, sick: .5, red: 0, n: 6, c: [0, -6, -200], my: 0, game: 1 },
  end:    { p: [0, 4.2, -192], l: [0, 6, -700], tod: 1, sick: .5, red: 0, n: 6, c: [0, -6, -205], my: 0, game: 1 },
};
const secs = [...document.querySelectorAll('[data-k]')];
let A = [];
function anchors() { A = secs.map(s => ({ y: s.offsetTop + s.offsetHeight / 2 - innerHeight / 2, k: K[s.dataset.k] })); A[0].y = 0; }
anchors(); document.fonts && document.fonts.ready.then(anchors);

const cur = { m: 0, p: [-20, 6, -12], l: [-12, -2, -46], tod: 0, sick: .15, red: 0, n: 0, c: [0, -9, -30], my: 0 };
const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; }, { passive: true });

function target(y) {
  let i = 0; while (i < A.length - 1 && A[i + 1].y <= y) i++;
  const a = A[i], b = A[Math.min(A.length - 1, i + 1)];
  const u = b === a ? 0 : clamp((y - a.y) / (b.y - a.y)), e = sstep(.12, .88, u);
  const ka = a.k, kb = b.k, T = {};
  for (const key of ['p', 'l', 'c']) T[key] = ka[key].map((v, j) => lerp(v, kb[key][j], e));
  for (const key of ['tod', 'sick', 'red', 'n', 'my']) T[key] = lerp(ka[key], kb[key], e);
  T.m = lerp(ka.m ?? 2, kb.m ?? 2, e);
  T.game = lerp(ka.game ? 1 : 0, kb.game ? 1 : 0, e);
  // çözümler: oyun sahnelerinden sonra su temizlenir, balıklar döner
  const g = lerp(ka.game ? 1 : 0, kb.game ? 1 : 0, e), w = wins() / 3;
  T.sick *= 1 - g * w * .95; T.red *= 1 - g * w; T.n += g * w * 80;
  T.under = a.k === K.rise || b.k === K.rise;
  return T;
}

// ---------- tek döngü ----------
const lenis = RM ? null : new Lenis({ autoRaf: false, lerp: .085, wheelMultiplier: .85 });
let shownPct = 0, t0 = performance.now(), lastY = 0, whooshed = false, relT = -1;
const endY = () => { const e = $('#s10'); return e.offsetTop + e.offsetHeight / 2 - innerHeight / 2; };
function frame(now) {
  lenis && lenis.raf(now);
  const t = (now - t0) / 1000, T = target(scrollY), k = RM ? 1 : .06;
  if (window.__kz && window.__kz.hold != null) T.m = window.__kz.hold;
  // film kendi oynarken sayfayı onunla birlikte aşağı taşı; bitince suyun altına in
  let mF = -1;
  if (fs.st === 'auto') {
    const d = FILM.dur || 8, v = FILM.video;
    if (!v.ended && v.currentTime < d - .04) mF = FM * clamp(v.currentTime / d);
    else {
      // son karede çarpma sıçraması, sonra doğrudan su yüzeyinin hemen altına geç (yukarıdaki dalışı tekrarlama)
      if (fs.t < 0) fs.t = now; const e = (now - fs.t) / 1000;
      mF = e < .32 ? lerp(FM, 1.5, e / .32) : lerp(1.72, 2.02, sstep(0, 1, (e - .32) / 1.5));
      if (e >= .32 && !fs.snap) { fs.snap = 1; const S = target(yOfM(1.72)); for (const key of ['p', 'l', 'c']) cur[key] = S[key].slice(); for (const key of ['tod', 'sick', 'red', 'n', 'my', 'game']) cur[key] = S[key]; }
      if (mF > 2) { fs.st = 'free'; fs.snap = 0; lenis && lenis.start(); }
    }
    const y = yOfM(Math.min(mF, 1.999)); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
    T.m = mF; cur.m = mF;
  } else if (fs.st === 'top' && scrollY > 40) fs.st = 'free';
  else if (fs.st === 'free') {
    if (scrollY < 4 && !RM) { fs.st = 'top'; FILM.pause(); FILM.seek(0); }
    else if (T.m < FM) { FILM.pause(); FILM.seek(FILM.dur * clamp(T.m / FM)); }
  }
  for (const key of ['p', 'l', 'c']) for (let j = 0; j < 3; j++) cur[key][j] += (T[key][j] - cur[key][j]) * k;
  for (const key of ['m', 'tod', 'sick', 'red', 'n', 'my', 'game']) cur[key] = (cur[key] ?? 0) + (T[key] - (cur[key] ?? 0)) * k;
  ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05;
  const cam = W.camera, sw = RM ? 0 : 1;
  // final: balık bırakılınca kamera yükselir, körfezin temizlenişini gösterir
  let fp = [0, 0, 0], fl = null, dawn = 0;
  if (relT >= 0) { W.st.fin = t - relT; const near = 1 - clamp(Math.abs(scrollY - endY()) / innerHeight), F = sstep(0, 1, (t - relT - 1.6) / 7) * near;
    fp = [F * 60, F * 92, F * 150]; dawn = sstep(0, 1, (t - relT - 3.2) / 9) * near; fl = [lerp(cur.l[0], 130, F), lerp(cur.l[1], -30, F), lerp(cur.l[2], -470, F)]; }
  cam.position.set(cur.p[0] + fp[0] + Math.sin(t * .31) * .35 * sw + ptr.sx * 1.5, cur.p[1] + fp[1] + Math.sin(t * .47) * .2 * sw - ptr.sy * .8, cur.p[2] + fp[2]);
  if (fl) cam.lookAt(fl[0] + ptr.sx * 6, fl[1] - ptr.sy * 3, fl[2]); else cam.lookAt(cur.l[0] + ptr.sx * 6, cur.l[1] - ptr.sy * 3, cur.l[2]);
  const s = W.st; s.tod = lerp(cur.tod, .4, dawn); s.sick = cur.sick; s.red = cur.red; s.fishN = Math.round(cur.n); s.fishC.set(...cur.c);
  s.plumeA = ST.games.pipes ? Math.max(0, s.plumeA - .01) : 1; s.plumeB = ST.games.drops ? Math.max(0, s.plumeB - .01) : 1;
  s.mud += ((ST.games.mud ? 0 : 1) - s.mud) * .02;
  // senin balığın kameranın önünde yüzer (bırakılana kadar)
  if (s.myJump < 0) { const d = W.camera.getWorldDirection(new W.camera.position.constructor()); const rt = new W.camera.position.constructor().crossVectors(d, W.camera.up).normalize(), gm = cur.game || 0; s.myP.copy(cam.position).addScaledVector(d, 7.5).addScaledVector(rt, -2.1 * gm); s.myP.y -= .9 + 2.2 * gm; s.myOn += (cur.my * (1 - gm) - s.myOn) * .08; }
  // şehir mi, 3D körfez mi? suya girerken köpük
  const onFilm = cur.m < 1.5;
  $('#attr').classList.toggle('on', onFilm && !document.documentElement.classList.contains('lock'));
  // dalış efekti: çarpma sıçraması → merceğe damlalar → dalgalı su çizgisi → kabarcıklar
  const wy = cam.position.y, fall = cur.m > 1.5 && cur.m < 1.999, m = cur.m;
  const sI = RM ? 0 : sstep(1.44, 1.46, m) * (1 - sstep(1.5, 1.6, m));
  const sL = fall && Math.abs(wy) < 2.2 ? .5 - wy * .26 : m < 1.5 && sI > .002 ? sstep(1.45, 1.5, m) * 1.25 - .12 : -1, sK = m < 1.5 ? .88 : 0;
  const sB = RM ? 0 : fall ? sstep(0, .5, -wy) * (1 - sstep(.9, 2.6, -wy)) : 0;
  const sD = RM ? 0 : sstep(1.465, 1.5, m) * (m < 1.5 || wy > .2 ? 1 : 0) * (1 - sstep(1.62, 1.75, m));
  SPL.begin(sI > .002 || sB > .002 || sD > .002 || (sL > -.06 && sL < 1.06));
  if (onFilm) FILM.render(ptr.sx, ptr.sy); else W.render(t);
  SPL.end(t, sI, sL, sB, sD, sK);
  if (cur.m > 1.46 && lastY < 1.46) sound.fx('splash');
  lastY = cur.m;
  // üst çubuk: ilerleme + temizlik
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  $('#prog').style.width = (100 * clamp(scrollY / max)).toFixed(1) + '%';
  const pct = Math.round(wins() * 30 + ST.released * 10); shownPct += (pct - shownPct) * (RM ? 1 : .08);
  $('#mpct').textContent = '%' + Math.round(shownPct);
  sound.mood(cur.tod > .85 ? 1 : 0, cur.sick);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- giriş: yükleme sayacı + kapı ----------
const intro = $('#intro'), back = document.documentElement.classList.contains('back');
if (!back) {
  document.documentElement.classList.add('lock'); lenis && lenis.stop();
  let shown = 0; const t1 = performance.now();
  const open = () => { intro.classList.add('gone'); document.documentElement.classList.remove('lock'); lenis && lenis.start(); sound.fx('whoosh'); setTimeout(() => intro.remove(), 1200); };
  const g = makeGate($('#inGate'), { ms: 900, onDone: () => setTimeout(open, 250), onProgress: p => intro.style.setProperty('--l', .5 + p * .5) });
  const load = now => {
    const vb = FILM.video.buffered, vp = FILM.dur && vb.length ? vb.end(vb.length - 1) / FILM.dur : 0;
    const k = Math.min(clamp((now - t1) / 900), (FILM.ready && vp > .98) || !FILM.ok || now - t1 > 12000 ? 1 : vp * .97); shown += (k - shown) * .2; if (k >= 1 && shown > .98) shown = 1;
    if (!intro.isConnected) return; $('#inPct').textContent = '%' + Math.round(shown * 100); intro.style.setProperty('--l', shown * .5);
    if (shown < 1) return requestAnimationFrame(load);
    intro.classList.add('ready'); document.documentElement.classList.add('city'); const b = $('#inGate'); b.hidden = false; b.focus({ preventScroll: true });
  };
  requestAnimationFrame(load);
  window.__enter = () => g.finish();
} else intro.remove();

// ---------- kaldığı yerden devam ----------
const SY = sessionStorage.getItem('kz-y');
if (SY) { history.scrollRestoration = 'manual'; requestAnimationFrame(() => { lenis ? lenis.scrollTo(+SY, { immediate: true }) : scrollTo(0, +SY); }); }
addEventListener('pagehide', () => sessionStorage.setItem('kz-y', String(Math.round(scrollY))));

// ---------- ses ----------
const snd = $('#snd');
snd.addEventListener('click', () => { sound.set(!sound.on); if (sound.on) sound.fx('tap'); });
document.addEventListener('kz-sound', e => { snd.setAttribute('aria-pressed', e.detail ? 'true' : 'false'); snd.setAttribute('aria-label', e.detail ? 'Sesi kapat' : 'Sesi aç'); });
if (sound.wanted()) addEventListener('pointerdown', () => { if (!sound.on) sound.set(true); }, { once: true, capture: true });

// ---------- yazılar kelime kelime gelir ----------
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 });
document.querySelectorAll('.rv').forEach(el => {
  let i = 0; const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; } const o = document.createElement('span'); o.className = 'w'; const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i++); o.append(s); f.append(o); }); c.replaceWith(f); }
    else if (c.nodeType === 1) { if (c.classList.contains('n') || c.tagName === 'EM') { const o = document.createElement('span'); o.className = 'w'; c.replaceWith(o); const s = document.createElement('span'); s.style.setProperty('--i', i++); s.append(c); o.append(s); } else walk(c); } });
  walk(el); io.observe(el);
});

// ---------- oyunlar ----------
const loaders = { pipes: () => import('./g-pipes.js'), drops: () => import('./g-drops.js'), mud: () => import('./g-mud.js') };
const gio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; gio.unobserve(e.target);
  const id = e.target.dataset.game, stage = e.target.querySelector('.stage'), hint = e.target.querySelector('.hint');
  loaders[id]().then(m => m.mount(stage, { done: !!ST.games[id], hint, win: () => win(id) }));
}), { rootMargin: '120% 0px' });
document.querySelectorAll('.game').forEach(g => gio.observe(g));

// ---------- final: balığını bırak ----------
function relCopy() { const n = wins(); $('#relLede').textContent = n === 3 ? 'Üç sorun çözüldü. Balığını bırak.' : `${n}/3 çözüldü. Yine de balığını bırak.`; $('#nightLine').textContent = n === 3 ? 'Körfez nefes alıyor.' : 'Körfez hâlâ bekliyor.'; }
relCopy(); document.addEventListener('kz-win', relCopy);
makeGate($('#relGate'), { ms: 1300, onDone: () => {
  ST.released = 1; const s = W.st; s.myP.set(W.camera.position.x, -.8, W.camera.position.z - 14); s.relC.set(s.myP.x, s.myP.z - 10); s.myOn = 1; s.myJump = 0; sound.fx('splash'); ctaUpdate();
  relT = (performance.now() - t0) / 1000; setTimeout(() => sound.fx('epic'), 1100); document.documentElement.classList.add('fin');
  const n = wins(); $('#relBig').innerHTML = n === 3 ? 'Körfez <em>nefes aldı.</em>' : 'Bir balık <em>döndü.</em>';
  setTimeout(() => $('#relBig').classList.add('in'), 2600);
  setTimeout(() => { $('#relDone').textContent = n === 3 ? 'Senin balığın körfezde.' : `Balığın körfezde. ${3 - n} sorun hâlâ bekliyor.`; }, 3600);
} });

// ---------- sabit eylem hapı ----------
const cta = $('#cta'), ctaT = $('#ctaT'), games = [...document.querySelectorAll('.game')];
function ctaUpdate() {
  const next = games.find(g => !ST.games[g.dataset.game]);
  if (next) { cta.dataset.go = next.id; ctaT.textContent = wins() ? `Sıradaki · ${wins()}/3` : 'Körfezi temizle'; }
  else if (!ST.released) { cta.dataset.go = 's10'; ctaT.textContent = 'Balığını bırak'; }
  else { cta.dataset.go = 'sen'; ctaT.textContent = 'Paylaş'; }
  cta.href = '#' + cta.dataset.go;
}
ctaUpdate(); document.addEventListener('kz-win', ctaUpdate);
cta.addEventListener('click', e => { e.preventDefault(); sound.fx('whoosh'); const el = document.getElementById(cta.dataset.go); const y = el.getBoundingClientRect().top + scrollY + (el.classList.contains('game') ? innerHeight * .12 : 0); lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); });
const stages = [...document.querySelectorAll('.stage, .dctl, #relGate')];
setInterval(() => { const hb = innerHeight - 90; cta.classList.toggle('away', stages.some(g => { const r = g.getBoundingClientRect(); return r.bottom > hb && r.top < innerHeight - 30; })); }, 200);

// paylaş
$('#share').addEventListener('click', async () => {
  const data = { title: "Körfez'in Hikâyesi", text: 'İzmir Körfezi\'nde son balığı kurtar. Kaydır, dal, çöz.', url: location.href.split('?')[0].split('#')[0] };
  try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); $('#share').textContent = 'Bağlantı kopyalandı ✓'; } } catch (e) { }
});
window.__kz = { ST, W, FILM, fs, target, win, cur, snap(m) { const T = target(scrollY); for (const k in T) if (Array.isArray(T[k])) cur[k] = T[k].slice(); else cur[k] = T[k]; if (m != null) cur.m = m; }, reset() { localStorage.removeItem('kz-g3d'); sessionStorage.removeItem('kz-y'); location.reload(); } };
