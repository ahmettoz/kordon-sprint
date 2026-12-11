import { createSunset } from './sunset.js';
import Lenis from './lenis.mjs';
import { initTimeline } from './timeline.js';
import { blurNum } from './motion.js';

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

// ---------- gün batımı: kaydırdıkça güneş iner ----------
const cv = $('#sky'); const sun = createSunset(cv, 'img/kordon.webp', 'img/kordon-mask.png'); window.__sun = sun;
let shownPct = 0;
function hud(now) { // sayaç bulanıklaşarak döner
  shownPct += ((ST.pct || 0) - shownPct) * (RM ? 1 : .08);
  blurNum($('#mpct'), shownPct, x => '%' + Math.round(x));
}
if (sun) {
  sun.resize(); addEventListener('resize', () => sun.resize());
  let fr = 0, t0 = performance.now(), slowChecked = false;
  function frame(now) {
    tickers.forEach(f => f(now)); hud(now);
    if (!slowChecked) { fr++; if (now - t0 > 2500) { slowChecked = true; const fps = fr / ((now - t0) / 1000); if (fps < 40) { sun.S.scale = fps < 25 ? .55 : .75; sun.resize(); } } }
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const pT = Math.min(1, scrollY / (max - innerHeight * .4));
    sun.S.t += (pT - sun.S.t) * (RM ? 1 : .07);
    sun.S.zoom = 1 + .07 * sun.S.t;
    sun.S.fx = innerWidth < 700 ? .6 : .5;
    let cleanTarget = doneCount() / 3;
    sun.S.clean += (cleanTarget - sun.S.clean) * .02;
    sun.draw(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- hero: denizi sil ----------
  const hero = $('#hero'); let wiping = false, painted = 0, last = null;
  const doPaint = (e, r = 1) => { if (sun.paint(e.clientX, e.clientY, r)) { painted++; if (painted === 3) $('#tapHint').classList.add('gone'); if (painted % 6 === 0) { ST.wipe = Math.min(1, sun.wiped() * 2.2); meter(); } } };
  hero.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; wiping = true; last = [e.clientX, e.clientY]; doPaint(e, 1.4); });
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !wiping) { if (e.buttons === 0) doPaint(e, .6); return; }
    if (!wiping) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1], n = Math.min(8, Math.ceil(Math.hypot(dx, dy) / 18));
    for (let i = 1; i <= n; i++) doPaint({ clientX: last[0] + dx * i / n, clientY: last[1] + dy * i / n });
    last = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => hero.addEventListener(ev, () => { wiping = false; }));
} else {
  document.body.classList.add('nogl');
  const loop = now => { tickers.forEach(f => f(now)); hud(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
$('#tapHint').innerHTML = '<span class="dot"></span>' + (touch ? 'Denize dokun, kiri sil' : 'Fareyi denizde gezdir');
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

// final metni: kaç çözüm yapıldı
function finalCopy() {
  const n = doneCount(), el = $('#finalLede');
  if (n === 3) el.textContent = 'Sen üç sorunu birkaç dakikada çözdün. Gerçekte her biri yıllar, para ve kararlılık istiyor. Ama hepsi çözülebilir.';
  else el.textContent = `${n} / 3 çözüm yapıldı. Yukarı dön, kalanları çöz; körfez ancak hepsi bitince tamamen maviye döner.`;
}
finalCopy(); document.addEventListener('kz-win', finalCopy);

// paylaş
$('#share').addEventListener('click', async () => {
  const data = { title: "Körfez'in Hikâyesi", text: 'İzmir Körfezi neden kokuyor? Kaydır, oyna, körfezi maviye döndür.', url: location.href.split('?')[0].split('#')[0] };
  try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); $('#share').textContent = 'Bağlantı kopyalandı ✓'; } } catch (e) { }
});
