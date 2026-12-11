// Gün batımı videosu: kaydırdıkça kare kare oynar. Kareler sırayla değil, önce seyrek sonra sık yüklenir;
// iki komşu kare yumuşakça karıştırılır, böylece kaydırma ne kadar yavaş olsa da akıcı kalır.
export function createScrub(cv, { n = 120, src = i => `img/gb/${String(i + 1).padStart(3, '0')}.webp` } = {}) {
  const ctx = cv.getContext('2d', { alpha: false });
  const F = new Array(n).fill(null);
  const S = { f: 0, fx: .58, zoom: 1, ready: false, loaded: 0 };
  // yükleme sırası: 0, sonra 16'lık, 8'lik, 4'lük, 2'lik, 1'lik adımlar
  const order = []; const seen = new Set();
  for (const st of [n, 16, 8, 4, 2, 1]) for (let i = 0; i < n; i += st) if (!seen.has(i)) { seen.add(i); order.push(i); }
  if (!seen.has(n - 1)) order.push(n - 1);
  let q = 0, inflight = 0;
  const pump = () => { while (inflight < 6 && q < order.length) { const i = order[q++]; inflight++; const im = new Image(); im.decoding = 'async';
    im.onload = () => { (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { F[i] = im; S.loaded++; inflight--; if (i === 0) S.ready = true; pump(); }); };
    im.onerror = () => { S.loaded++; inflight--; pump(); }; im.src = src(i); } };
  pump();
  const near = (i, dir) => { for (let k = 0; k < n; k++) { const j = i + dir * k; if (j >= 0 && j < n && F[j]) return j; } return -1; };
  function resize() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); }
  function blit(im, a) {
    const W = cv.width, H = cv.height, iw = im.naturalWidth, ih = im.naturalHeight;
    const s = Math.max(W / iw, H / ih) * S.zoom, dw = iw * s, dh = ih * s;
    const dx = Math.min(0, Math.max(W - dw, W / 2 - dw * S.fx)), dy = (H - dh) / 2;
    ctx.globalAlpha = a; ctx.drawImage(im, dx, dy, dw, dh);
  }
  let lastKey = '';
  function draw() {
    if (!S.ready) return;
    const f = Math.max(0, Math.min(n - 1, S.f)), i0 = Math.floor(f);
    const a = near(i0, -1) >= 0 ? near(i0, -1) : near(i0, 1), b = near(Math.min(n - 1, i0 + 1), 1);
    const t = b > a ? Math.min(1, Math.max(0, (f - a) / (b - a))) : 0;
    const key = a + ':' + b + ':' + t.toFixed(3) + ':' + cv.width + ':' + S.zoom.toFixed(4);
    if (key === lastKey) return; lastKey = key;
    blit(F[a], 1); if (b > a && t > .002) blit(F[b], t); ctx.globalAlpha = 1;
  }
  return { S, n, resize, draw };
}
