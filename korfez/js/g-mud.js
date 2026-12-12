// Çözüm 3: Çamuru çek. Sığ kuzey körfezde dip çamurunu tara, akıntı geri gelsin.
export function mount(stage, { done, hint, win }) {
  const cs = getComputedStyle(document.documentElement);
  const INK = cs.getPropertyValue('--ink').trim(), ACC = cs.getPropertyValue('--acc').trim(), BG = cs.getPropertyValue('--bg').trim();
  stage.style.aspectRatio = '1/1';
  if (!done) stage.style.touchAction = 'none';
  const cv = document.createElement('canvas'); stage.appendChild(cv);
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Çamur tarama oyunu: parmağını çamurun üstünde gezdir');
  const x = cv.getContext('2d');
  const MS = 160, m = document.createElement('canvas'); m.width = m.height = MS; const mx = m.getContext('2d', { willReadFrequently: true });
  // çamur lekeleri (tohumlu)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  mx.fillStyle = '#000'; mx.fillRect(0, 0, MS, MS);
  for (let i = 0; i < 17; i++) { const cx = MS * (.12 + rnd() * .76), cy = MS * (.22 + rnd() * .56), r = MS * (.05 + rnd() * .07); const g = mx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.7, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); mx.fillStyle = g; mx.beginPath(); mx.arc(cx, cy, r, 0, 7); mx.fill(); }
  const total = mudSum(); let left = done ? 0 : 1, won = !!done, W = 0, H = 0, dpr = 1, boat = { x: .5, y: .85, a: 0 }, visible = false, running = false, last = 0, flowT = 0;
  if (done) { mx.fillStyle = '#000'; mx.fillRect(0, 0, MS, MS); }
  function mudSum() { const d = mx.getImageData(0, 0, MS, MS).data; let s = 0; for (let i = 0; i < d.length; i += 16) s += d[i]; return s; }
  const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); new ResizeObserver(fit).observe(stage);
  const tex = document.createElement('canvas'); tex.width = tex.height = 64; const tx = tex.getContext('2d');
  tx.fillStyle = '#6e5a2c'; tx.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { tx.fillStyle = `rgba(${40 + rnd() * 60},${30 + rnd() * 40},10,${.25 + rnd() * .4})`; tx.fillRect(rnd() * 64, rnd() * 64, 1 + rnd() * 3, 1 + rnd() * 2); }
  const mudC = document.createElement('canvas'); mudC.width = mudC.height = 320; const mudx = mudC.getContext('2d');
  const pat = mudx.createPattern(tex, 'repeat');

  let drag = false, lastP = null, n = 0;
  function suck(px, py) {
    const u = px / W * MS, v = py / H * MS, R = MS * .075;
    const g = mx.createRadialGradient(u, v, 0, u, v, R); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mx.fillStyle = g; mx.beginPath(); mx.arc(u, v, R, 0, 7); mx.fill();
    if (++n % 8 === 0) { left = mudSum() / total; upd(); }
  }
  function upd() {
    const tons = Math.round((1 - left) * 1000);
    if (!won && left < .14) { won = true; left = 0; mx.fillStyle = '#000'; mx.fillRect(0, 0, MS, MS); stage.style.touchAction = 'pan-y'; win(); }
    if (hint) { hint.classList.toggle('ok', won); hint.textContent = won ? 'Su derinleşti, akıntı geri geldi. Körfez nefes alıyor ✓' : `Çekilen çamur: ${tons.toLocaleString('tr-TR')} bin ton · hedef 1 milyon`; }
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { if (won) return; drag = true; cv.setPointerCapture(e.pointerId); lastP = pos(e); suck(...lastP); });
  cv.addEventListener('pointermove', e => {
    if (won) return; const p = pos(e); if (!drag && e.pointerType !== 'mouse') return;
    if (!drag && e.buttons === 0 && e.pointerType === 'mouse') { /* fare: basmadan da çeker */ }
    const a = lastP || p, dx = p[0] - a[0], dy = p[1] - a[1], k = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
    for (let i = 1; i <= k; i++) suck(a[0] + dx * i / k, a[1] + dy * i / k);
    if (Math.hypot(dx, dy) > .5) boat.a = Math.atan2(dy, dx);
    boat.x = p[0] / W; boat.y = p[1] / H; lastP = p;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => cv.addEventListener(ev, () => { drag = false; lastP = null; }));
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(loop); } }, { threshold: .1 }).observe(stage);
  upd();

  // dip: binlerce tortu zerresi (kutu yok). Zerre, maskede çamur varsa görünür.
  const NP = Math.round(Math.min(2600, 1400 + innerWidth)), P = Array.from({ length: NP }, () => ({ u: rnd(), v: .2 + rnd() * .78, s: .6 + rnd() * 1.4, ph: rnd() * 6.28, k: rnd() }));
  const MONO = px => `500 ${px}px Mono, ui-monospace, monospace`;
  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; flowT += dt;
    const clean = won ? Math.min(1, flowT / 1.5) : 0; if (!won) flowT = 0;
    x.clearRect(0, 0, W, H);
    // derinlik çizgileri (dip konturu)
    x.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const yy = H * (.26 + i * .085); x.strokeStyle = `rgba(233,238,240,${.05 + .03 * Math.sin(i)})`; x.beginPath(); for (let j = 0; j <= 30; j++) { const px = W * j / 30, py = yy + Math.sin(j * .5 + i * 1.7) * H * .012 + Math.sin(j * .17 + i) * H * .02; j ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    // tortu zerreleri
    const md = mx.getImageData(0, 0, MS, MS).data;
    for (const p of P) {
      const mi = (Math.min(MS - 1, p.v * MS | 0) * MS + Math.min(MS - 1, p.u * MS | 0)) * 4, mud = md[mi] / 255;
      const edge = Math.min(1, p.u * 6, (1 - p.u) * 6, (1 - p.v) * 6);
      let px = p.u * W, py = p.v * H + Math.sin(now / 900 + p.ph) * 1.5;
      if (won) { p.u = (p.u + dt * (.04 + p.k * .05) * clean) % 1; }
      const a = won ? clean * .55 * edge : (.18 + .82 * mud) * edge;
      if (a < .02) continue;
      x.fillStyle = won ? `rgba(127,231,255,${a * (.4 + .6 * p.k)})` : mud > .1 ? `rgba(${165 + p.k * 40 | 0},${128 + p.k * 30 | 0},${70 + p.k * 20 | 0},${a * .8})` : `rgba(233,238,240,${a * .5})`;
      const r = won ? p.s * .9 : p.s * (.8 + mud * .7);
      x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
    // kuzey kıyısı (Çiğli / Karşıyaka): ince parlak çizgi
    x.strokeStyle = 'rgba(127,231,255,.85)'; x.lineWidth = 1.4; x.shadowColor = 'rgba(127,231,255,.7)'; x.shadowBlur = 8;
    x.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24, yy = H * (.14 + .05 * Math.sin(t * 7.3) + .03 * Math.sin(t * 17)); i ? x.lineTo(W * t, yy) : x.moveTo(W * t, yy); } x.stroke(); x.shadowBlur = 0;
    x.fillStyle = 'rgba(233,238,240,.75)'; x.font = MONO(Math.max(9, W * .02)); x.letterSpacing = '2px'; x.textAlign = 'left'; x.fillText('ÇİĞLİ', W * .04, H * .07); x.textAlign = 'right'; x.fillText('KARŞIYAKA', W * .96, H * .07);
    // akıntı (kazanınca): ince oklar
    if (won) {
      x.strokeStyle = `rgba(127,231,255,${clean * .7})`; x.lineWidth = 1.2; x.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const yy = H * (.32 + i * .1), off = ((now / 1000 * 60 + i * 47) % (W + 120)) - 60; x.beginPath(); x.moveTo(off, yy); x.quadraticCurveTo(off + 30, yy - 6, off + 60, yy); x.lineTo(off + 53, yy - 5); x.moveTo(off + 60, yy); x.lineTo(off + 52, yy + 4); x.stroke(); }
    }
    // tarama gemisi: çizgi çizimi + emme halkası
    const bx = boat.x * W, by = boat.y * H, R = W * .075;
    if (!won) { x.strokeStyle = 'rgba(127,231,255,.5)'; x.lineWidth = 1; x.setLineDash([3, 5]); x.lineDashOffset = -now / 40; x.beginPath(); x.arc(bx, by, R * (1 + .06 * Math.sin(now / 200)), 0, 7); x.stroke(); x.setLineDash([]); }
    x.save(); x.translate(bx, by); x.rotate(boat.a);
    x.strokeStyle = '#e9eef0'; x.lineWidth = 1.4; x.fillStyle = 'rgba(7,9,11,.6)';
    x.beginPath(); x.moveTo(-24, -9); x.lineTo(16, -9); x.lineTo(27, 0); x.lineTo(16, 9); x.lineTo(-24, 9); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = ACC; x.strokeRect(-13, -5, 14, 10);
    x.restore();
    if (!won && !drag) { x.fillStyle = 'rgba(233,238,240,.85)'; x.textAlign = 'center'; x.font = MONO(Math.max(9, W * .02)); x.fillText('SÜRÜKLE', bx, by + R + 14); }
    requestAnimationFrame(loop);
  }
  // lum → alfa (siyah = saydam) küçük tuvalde
  const la = document.createElement('canvas'); la.width = la.height = MS; const lax = la.getContext('2d');
  function lumToAlpha() {
    const d = mx.getImageData(0, 0, MS, MS), o = lax.createImageData(MS, MS);
    for (let i = 0; i < d.data.length; i += 4) { o.data[i] = o.data[i + 1] = o.data[i + 2] = 255; o.data[i + 3] = d.data[i]; }
    lax.putImageData(o, 0, 0); return la;
  }
}
