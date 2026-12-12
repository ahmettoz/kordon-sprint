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
  // dip çamuru dokusu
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

  function shore(top) { // kuzey kıyısı (Çiğli/Karşıyaka) çizgi çizim
    x.beginPath();
    if (top) { x.moveTo(0, 0); x.lineTo(0, H * .14); for (let i = 0; i <= 12; i++) { const t = i / 12; x.lineTo(W * t, H * (.14 + .05 * Math.sin(t * 7.3) + .03 * Math.sin(t * 17))); } x.lineTo(W, 0); }
    x.closePath();
  }
  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; flowT += dt;
    // su
    const clean = won ? Math.min(1, flowT / 1.5) : 0; if (!won) flowT = 0;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, won ? '#4fb7c6' : '#8a8a55'); g.addColorStop(1, won ? '#1e6a80' : '#5f6a48');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // çamur: maskeyi dokuyla boya
    // maske lumu → alfa, ayrı tuvalde dokuyla doldur, sonra üstüne koy
    mudx.globalCompositeOperation = 'copy'; mudx.drawImage(lumToAlpha(), 0, 0, 320, 320);
    mudx.globalCompositeOperation = 'source-in'; mudx.fillStyle = pat; mudx.fillRect(0, 0, 320, 320);
    x.save(); x.globalAlpha = .96 * (1 - clean); x.drawImage(mudC, 0, 0, W, H); x.restore();
    // kıyı
    x.fillStyle = BG; shore(true); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = INK; x.font = `800 ${Math.max(10, W * .028)}px Shoulders`; x.textAlign = 'left'; x.fillText('ÇİĞLİ', W * .06, H * .08); x.textAlign = 'right'; x.fillText('KARŞIYAKA', W * .94, H * .08);
    // akıntı okları (kazanınca)
    if (won) {
      x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const yy = H * (.3 + i * .09), off = ((now / 1000 * 60 + i * 47) % (W + 120)) - 60;
        x.globalAlpha = clean * .9; x.beginPath(); x.moveTo(off, yy); x.quadraticCurveTo(off + 30, yy - 8, off + 60, yy); x.lineTo(off + 52, yy - 6); x.moveTo(off + 60, yy); x.lineTo(off + 51, yy + 5); x.stroke(); }
      x.globalAlpha = 1;
    }
    // tarama gemisi
    const bx = boat.x * W, by = boat.y * H;
    x.save(); x.translate(bx, by); x.rotate(boat.a);
    x.fillStyle = BG; x.strokeStyle = INK; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(-26, -11); x.lineTo(18, -11); x.lineTo(30, 0); x.lineTo(18, 11); x.lineTo(-26, 11); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = ACC; x.fillRect(-14, -6, 16, 12); x.strokeRect(-14, -6, 16, 12);
    x.restore();
    if (!won && !drag) { x.fillStyle = 'rgba(255,255,255,.9)'; x.textAlign = 'center'; x.font = `800 ${Math.max(11, W * .03)}px Shoulders`; x.fillText('SÜRÜKLE', bx, by + 34); }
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
