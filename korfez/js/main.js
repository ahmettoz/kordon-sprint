import { createSea } from './sea.js';
import Lenis from './lenis.mjs';
import { initTimeline } from './timeline.js';

const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;

// palet önizleme (?p=2 / ?p=3): karar için
const PAL = { 2: ['#F4F7F5', '#14306B', '#FF4F8B'], 3: ['#EFE9DA', '#1F2A1E', '#14C4B8'] };
const pq = new URLSearchParams(location.search).get('p');
if (PAL[pq]) { const [b, i, a] = PAL[pq]; const r = document.documentElement.style; r.setProperty('--bg', b); r.setProperty('--ink', i); r.setProperty('--acc', a); }

// Kordon rıhtımı: babalar
{ const g = $('#bollards'); let h = '';
  for (let x = 40; x < 1440; x += 150) { const y = 214 - x * 14 / 1440; h += `<path d="M${x - 9} ${y} v-16 q0 -8 9 -8 q9 0 9 8 v16z"/>`; }
  g.innerHTML = h; $('#chain').remove(); }

// ---------- durum ----------
const ST = { games: JSON.parse(localStorage.getItem('kz-games') || '{}'), wipe: 0 };
const GAMES = ['pipes', 'drops', 'mud'];
const doneCount = () => GAMES.filter(g => ST.games[g]).length;
function meter() {
  const p = Math.round(100 * Math.min(1, .1 * ST.wipe + .9 * doneCount() / 3));
  $('#mfill').style.width = p + '%'; $('#mpct').textContent = '%' + p;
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

// ---------- deniz ----------
const cv = $('#sea'); const sea = createSea(cv); window.__sea = sea;
let cleanTarget = 0;
if (sea) {
  sea.resize(); addEventListener('resize', () => sea.resize());
  // yavaş cihaz: ilk saniyelerde kare süresi uzunsa çözünürlüğü düşür
  let fr = 0, t0 = performance.now(), slowChecked = false;
  const fg = $('#kordon'), ferry = $('#ferry');
  let ferryX = .18;
  function frame(now) {
    tickers.forEach(f => f(now));
    const t = now / 1000;
    if (!slowChecked) { fr++; if (now - t0 > 2500) { slowChecked = true; const fps = fr / ((now - t0) / 1000); if (fps < 40) { sea.S.scale = fps < 25 ? .55 : .75; sea.resize(); } } }
    // scroll → kamera
    const y = scrollY, vh = innerHeight;
    const fin = $('#final'), fr0 = fin.offsetTop, fr1 = fr0 + fin.offsetHeight;
    const down = Math.min(1, Math.max(0, y / (vh * .9)));
    const back = Math.min(1, Math.max(0, (y + vh - fr0) / (vh * .9)));
    const k = down * (1 - back);
    const pitchT = -.035 - .5 * k * k * (3 - 2 * k);
    sea.S.pitch += (pitchT - sea.S.pitch) * (RM ? 1 : .12);
    sea.S.yaw = RM ? 0 : Math.sin(t * .05) * .01;
    // temizlik: oyunlar
    cleanTarget = doneCount() / 3;
    const pastFinal = y + vh > fr0 + vh * .3;
    if (pastFinal && doneCount() === 3) cleanTarget = 1;
    sea.S.clean += (cleanTarget - sea.S.clean) * .02;
    sea.draw(t);
    // Kordon önplanı: aşağı bakınca kaybolur
    const p = sea.S.pitch, hy = vh * .5 + Math.sin(p) / (Math.cos(p) * .95) * vh;
    fg.style.transform = `translateY(${Math.max(0, (-p - .035) * vh * 1.6)}px)`;
    ferryX += RM ? 0 : .000025; if (ferryX > 1.1) ferryX = -.15;
    ferry.style.transform = `translate(${ferryX * innerWidth}px, ${hy - ferry.offsetHeight * .78}px)`;
    ferry.style.opacity = hy > -40 && hy < vh ? .85 : 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- hero: denizi sil ----------
  const hero = $('#hero'); let wiping = false, painted = 0, last = null;
  const doPaint = (e, r = 1) => { if (sea.paint(e.clientX, e.clientY, r)) { painted++; if (painted === 3) $('#tapHint').classList.add('gone'); if (painted % 6 === 0) { ST.wipe = Math.min(1, sea.cleanFraction() * 1.3); meter(); } } };
  hero.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; wiping = true; last = [e.clientX, e.clientY]; doPaint(e, 1.4); });
  hero.addEventListener('pointermove', e => {
    if (!wiping && e.pointerType !== 'mouse') return;
    if (e.pointerType === 'mouse' && !wiping) { if (e.buttons === 0) { /* fareyle hover'da da hafifçe sil */ doPaint(e, .55); } return; }
    // iki nokta arasını doldur
    const dx = e.clientX - last[0], dy = e.clientY - last[1], n = Math.min(8, Math.ceil(Math.hypot(dx, dy) / 18));
    for (let i = 1; i <= n; i++) doPaint({ clientX: last[0] + dx * i / n, clientY: last[1] + dy * i / n });
    last = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => hero.addEventListener(ev, () => { wiping = false; }));
} else {
  document.body.classList.add('nogl');
  const loop = now => { tickers.forEach(f => f(now)); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
$('#tapHint').innerHTML = '<span class="dot"></span>' + (touch ? 'Denize dokun, yana sür' : 'Fareyi denizde gezdir');
meter();

// üst çubuk: kum sayfanın üstündeyken koyu yazı
{ const top = $('#top'), sheets = [...document.querySelectorAll('.sheet, .tm')];
  const chk = () => { const y = 30; top.classList.toggle('dark', sheets.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; })); };
  addEventListener('scroll', chk, { passive: true }); chk(); }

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
