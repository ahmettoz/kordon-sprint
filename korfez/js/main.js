import { createScrub } from './scrub.js';
import Lenis from './lenis.mjs';
import { initTimeline } from './timeline.js';
import { blurNum } from './motion.js';
import { sound } from './sound.js';
import { makeGate } from './gate.js';
import { createFish } from './fish.js';

const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;

// ---------- durum ----------
const ST = { games: JSON.parse(localStorage.getItem('kz-games') || '{}'), wipe: 0 };
const GAMES = ['pipes', 'drops', 'mud'];
const doneCount = () => GAMES.filter(g => ST.games[g]).length;
function meter() {
  const p = Math.round(100 * Math.min(1, .1 * ST.wipe + .9 * doneCount() / 3));
  $('#mfill').style.width = p + '%'; ST.pct = p;
}
export function win(id) {
  if (ST.games[id]) return; ST.games[id] = 1; localStorage.setItem('kz-games', JSON.stringify(ST.games)); meter();
  document.dispatchEvent(new CustomEvent('kz-win', { detail: id }));
}
window.__kz = { ST, win, reset() { localStorage.removeItem('kz-games'); location.reload(); } };

// ---------- akıcı kaydırma (tek döngü) ----------
const lenis = RM ? null : new Lenis({ autoRaf: false, lerp: .09, wheelMultiplier: .9 });
const tmFrame = initTimeline(document.getElementById('sorun'), RM);
const tickers = [t => lenis && lenis.raf(t), t => tmFrame(t)];

// ---------- gün batımı videosu: kaydırdıkça oynar ----------
const cv = $('#sky'); const sun = createScrub(cv); window.__sun = sun;
let shownPct = 0, pS = 0;
function hud() { // sayaç bulanıklaşarak döner
  shownPct += ((ST.pct || 0) - shownPct) * (RM ? 1 : .08);
  blurNum($('#mpct'), shownPct, x => '%' + Math.round(x));
}
sun.resize(); addEventListener('resize', () => sun.resize());
const fish = createFish($('#fish')); fish.resize(); addEventListener('resize', () => fish.resize()); window.__fish = fish;
// ---------- perdeler: her perdenin kendi tonu, sesi ve balık rolü ----------
const actEls = [...document.querySelectorAll('[data-act]')];
// [r g b, opaklık] multiply tonu: 1 altın (yok) · 2 hastalıklı yeşil · 3 koyu kırmızı · 4 lacivert (çözdükçe açılır) · 5 gece (yok)
const TONE = { 1: [255, 236, 200, .0], 2: [150, 168, 70, .5], 3: [190, 60, 70, .55], 4: [70, 105, 170, .45], 5: [255, 255, 255, 0] };
const AT = { c: [255, 255, 255], a: 0, act: 1 };
let lowPlayed = false;
function acts() {
  const mid = innerHeight * .55; let act = 1;
  for (const el of actEls) { const r = el.getBoundingClientRect(); if (r.top < mid) act = +el.dataset.act; }
  if (act !== AT.act) { AT.act = act; document.body.dataset.act = act; if (act === 3 && !lowPlayed) { lowPlayed = true; sound.fx('low'); } }
  const T = TONE[act], k = RM ? 1 : .04, wins = doneCount();
  const a = act === 4 ? T[3] * (1 - .8 * wins / 3) : T[3];
  for (let i = 0; i < 3; i++) AT.c[i] += (T[i] - AT.c[i]) * k; AT.a += (a - AT.a) * k;
  const tint = $('#tint'); tint.style.setProperty('--tc', AT.c.map(Math.round).join(' ')); tint.style.setProperty('--ta', AT.a.toFixed(3));
  sound.mood(act >= 5 ? 1 : 0, act === 2 || act === 3 ? 1 : act === 4 ? 1 - wins / 3 : 0);
  // balıklar: sayaç neyse sürü o
  const S = fish.S, N = fish.N;
  if (act === 1) { S.want = N; S.sick = 0; S.mine = 0; }
  else if (act === 2) { const c = +($('#tmCount').textContent.replace(/\D/g, '') || 1486); S.want = Math.max(1, Math.round(N * c / 1486)); S.sick = Math.min(1, (1486 - c) / 1200); S.mine = 0; }
  else if (act === 3) { S.want = 1; S.sick = .7; S.mine = 1; }
  else if (act === 4) { S.want = 1 + Math.round((N - 1) * wins / 3 * .6); S.sick = .6 * (1 - wins / 3); S.mine = 1; }
  else { if (S.release < 0 && !$('#relGate').classList.contains('done')) { S.want = 1 + Math.round((N - 1) * wins / 3 * .6); S.mine = 0; } S.sick = 0; }
  // oyun sahnesi ekrandayken balıklar çekilir
  const busy = stagesF.some(g => { const r = g.getBoundingClientRect(); return r.top < innerHeight * .8 && r.bottom > innerHeight * .2; });
  S.show += ((busy ? .15 : 1) - S.show) * .08;
}
const stagesF = [...document.querySelectorAll('.game .stage')];
// kanca: dokun, balık zıplasın
const hero = $('#hero');
hero.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; fish.jump(e.clientX); });
$('#htap').addEventListener('click', e => { if (e.detail === 0) fish.jump(innerWidth / 2); });
function frame(now) {
  tickers.forEach(f => f(now)); hud();
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const p = Math.min(1, scrollY / (max - innerHeight * .4));
  pS += (p - pS) * (RM ? 1 : .1);
  sun.S.f = pS * (sun.n - 1);
  sun.S.zoom = 1 + .05 * pS;
  sun.S.fx = innerWidth < 700 ? .6 : .5;
  sun.draw(); clockFrame(pS); acts(now); fish.draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// ---------- gün batımı saati: alttaki yay ----------
const CK = { el: $('#clock'), svg: $('#carc'), sun: $('#csun'), time: $('#ctime'), W: 0, H: 0 };
const T0 = 18 * 60 + 45, T1 = 20 * 60 + 50;
function arcPt(u) { const W = CK.W, H = CK.H, A = Math.min(110, H * .62); const x = u * W, k = 2 * u - 1; return [x, H - 18 - A * (1 - k * k)]; }
function buildClock() {
  CK.W = innerWidth; CK.H = CK.el.clientHeight; const W = CK.W, H = CK.H; let d = '', h = '';
  for (let i = 0; i <= 60; i++) { const [x, y] = arcPt(i / 60); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  h += `<path class="a" d="${d}"/>`;
  const phone = W < 700;
  for (let i = 0; i <= 50; i++) { const u = .04 + .92 * i / 50; if (Math.abs(u - .5) < (phone ? .2 : .07)) continue; const [x, y] = arcPt(u); h += `<line class="tk" x1="${x.toFixed(1)}" y1="${(y + 4).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + (i % 5 ? 9 : 14)).toFixed(1)}"/>`; }
  const labs = phone ? [[.06, '18:45'], [.27, '19:35'], [.73, '20:00'], [.94, '20:50']] : [[.06, '18:45'], [.2, '19:10'], [.36, '19:35'], [.64, '20:00'], [.8, '20:25'], [.94, '20:50']];
  labs.forEach(([u, t]) => { const [x, y] = arcPt(u); h += `<circle class="mk" cx="${x}" cy="${y}" r="5"/><text x="${x}" y="${y + 32}">${t}</text>`; });
  CK.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); CK.svg.innerHTML = h;
}
buildClock(); addEventListener('resize', buildClock);
const gameStages = [...document.querySelectorAll('.game .stage, .dctl')];
function clockFrame(p) {
  const u = .06 + .88 * p, [x, y] = arcPt(u);
  CK.sun.style.transform = `translate(${x}px,${y}px)`; const lx = Math.min(CK.W - 30, Math.max(30, x)); CK.time.style.transform = `translate(calc(${lx}px - 50%), calc(${y}px - 150%))`;
  const m = Math.round(T0 + (T1 - T0) * p); CK.time.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  CK.el.classList.toggle('mini', scrollY > innerHeight * .5);
  const hb = innerHeight - 160; CK.el.classList.toggle('off', gameStages.some(g => { const r = g.getBoundingClientRect(); return r.bottom > hb && r.top < innerHeight; }));
}
meter();

// ---------- bölümler ----------
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
document.querySelectorAll('.facts li').forEach(li => io.observe(li));
// başlıklar kelime kelime alttan gelir
document.querySelectorAll('.big, .wtext').forEach(el => {
  let i = 0; const walk = n => { [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; } const o = document.createElement('span'); o.className = 'w'; const n2 = document.createElement('span'); n2.textContent = w; n2.style.setProperty('--i', i++); o.append(n2); f.append(o); }); c.replaceWith(f); }
    else if (c.nodeType === 1 && !c.classList.contains('w')) walk(c); }); };
  walk(el); el.classList.add('rv'); io.observe(el);
});

// oyunlar: ekrana gelmeden çok önce yükle
const loaders = { pipes: () => import('./g-pipes.js'), drops: () => import('./g-drops.js'), mud: () => import('./g-mud.js') };
const gio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; gio.unobserve(e.target);
  const id = e.target.dataset.game, stage = e.target.querySelector('.stage'), hint = e.target.querySelector('.hint');
  loaders[id]().then(m => m.mount(stage, { done: !!ST.games[id], hint, win: () => win(id) }));
}), { rootMargin: '120% 0px' });
document.querySelectorAll('.game').forEach(g => gio.observe(g));

// final: balığını bırak (kapı 3)
function finalCopy() { const n = doneCount(); $('#finalLede').textContent = n === 3 ? 'Üç sorun çözüldü. Balığını denize bırak.' : `${n}/3 çözüldü. Yine de balığını bırak.`; }
finalCopy(); document.addEventListener('kz-win', finalCopy);
makeGate($('#relGate'), { ms: 1300, onDone: () => {
  ST.wipe = 1; meter(); ctaUpdate(); const r = $('#relGate').getBoundingClientRect(); fish.release(r.left + r.width / 2, r.top + r.height / 2);
  const n = doneCount();
  setTimeout(() => { $('#relDone').textContent = n === 3 ? 'Senin balığın körfezde. Sürü geri döndü.' : `Senin balığın körfezde. ${3 - n} sorun hâlâ bekliyor.`; }, 1400);
} });

// paylaş
$('#share').addEventListener('click', async () => {
  const data = { title: "Körfez'in Hikâyesi", text: 'İzmir Körfezi neden kokuyor? Kaydır, oyna, körfezi maviye döndür.', url: location.href.split('?')[0].split('#')[0] };
  try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); $('#share').textContent = 'Bağlantı kopyalandı ✓'; } } catch (e) { }
});

// ---------- giriş: kareler yüklenirken sayaç, sonra kapı (basılı tut) ----------
const intro = $('#intro'), back = document.documentElement.classList.contains('back');
if (!back) {
  document.documentElement.classList.add('lock'); lenis && lenis.stop();
  const need = 16; let shown = 0;
  const open = () => { intro.classList.add('gone'); document.documentElement.classList.remove('lock'); lenis && lenis.start(); sound.fx('whoosh'); setTimeout(() => intro.remove(), 1200); };
  const g = makeGate($('#inGate'), { ms: 900, onDone: () => setTimeout(open, 250), onProgress: p => intro.style.setProperty('--l', .5 + p * .5) });
  const load = () => {
    const k = Math.min(1, sun.S.loaded / need); shown += (k - shown) * .2; if (k >= 1 && shown > .97) shown = 1;
    $('#inPct').textContent = '%' + Math.round(shown * 100); intro.style.setProperty('--l', shown * .5);
    if (shown < 1) return requestAnimationFrame(load);
    intro.classList.add('ready'); const b = $('#inGate'); b.hidden = false; b.focus({ preventScroll: true });
  };
  requestAnimationFrame(load);
  window.__kz.enter = () => g.finish();
} else intro.remove();

// ---------- kaldığı yerden devam ----------
const SY = sessionStorage.getItem('kz-y');
if (SY) { history.scrollRestoration = 'manual'; requestAnimationFrame(() => { lenis ? lenis.scrollTo(+SY, { immediate: true }) : scrollTo(0, +SY); }); }
addEventListener('pagehide', () => sessionStorage.setItem('kz-y', String(Math.round(scrollY))));

// ---------- ses: sol üstte aç/kapa, tercih hatırlanır ----------
const snd = $('#snd');
const sndUI = v => { snd.setAttribute('aria-pressed', v ? 'true' : 'false'); snd.setAttribute('aria-label', v ? 'Sesi kapat' : 'Sesi aç'); };
snd.addEventListener('click', () => { sound.set(!sound.on); if (sound.on) sound.fx('tap'); });
document.addEventListener('kz-sound', e => sndUI(e.detail));
// önceden açtıysa ilk dokunuşta geri aç (tarayıcı kuralı: ses ancak dokunuşla başlar)
if (sound.wanted()) addEventListener('pointerdown', () => { if (!sound.on) sound.set(true); }, { once: true, capture: true });

// ---------- sabit eylem hapı: hep bir sonraki çözülmemiş soruna götürür ----------
const cta = $('#cta'), ctaT = $('#ctaT');
const games = [...document.querySelectorAll('.game')];
function ctaUpdate() {
  const next = games.find(g => !ST.games[g.dataset.game]);
  if (next) { cta.href = '#' + next.id; ctaT.textContent = doneCount() ? `Sıradaki sorun · ${doneCount()}/3` : 'Körfezi temizle'; cta.dataset.go = next.id; }
  else if (!ST.wipe) { cta.href = '#final'; ctaT.textContent = 'Balığını bırak'; cta.dataset.go = 'final'; }
  else { cta.href = '#sen'; ctaT.textContent = 'Paylaş'; cta.dataset.go = 'sen'; }
}
ctaUpdate(); document.addEventListener('kz-win', ctaUpdate);
cta.addEventListener('click', e => { e.preventDefault(); sound.fx('whoosh'); const t = document.getElementById(cta.dataset.go); const y = t.getBoundingClientRect().top + scrollY - 10; lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); });
// oyunun içindeyken hap çekilir (eylem zaten oyunun kendisi)
const stages = [...document.querySelectorAll('.game .stage, .dctl')];
setInterval(() => { const hb = innerHeight - 90; cta.classList.toggle('away', stages.some(g => { const r = g.getBoundingClientRect(); return r.bottom > hb && r.top < innerHeight - 40; })); }, 200);
