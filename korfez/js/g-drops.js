// Çözüm 2: Yağmur mu, lağım mı? Damlaları doğru boruya yolla.
export function mount(stage, { done, hint, win }) {
  const cs = getComputedStyle(document.documentElement);
  const INK = cs.getPropertyValue('--ink').trim(), ACC = cs.getPropertyValue('--acc').trim(), BG = cs.getPropertyValue('--bg').trim();
  const DIRT = '#c8963c', RAIN = '#7fe7ff', SEA = '#2c5f6e';
  stage.style.aspectRatio = '4/5';
  const cv = document.createElement('canvas'); stage.appendChild(cv);
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Damla ayırma oyunu');
  const ctl = document.createElement('div'); ctl.className = 'dctl';
  ctl.innerHTML = '<button class="btn ghost" data-s="sea">← Denize</button><button class="btn" data-s="plant">Arıtmaya →</button>';
  stage.after(ctl);
  const x = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); new ResizeObserver(fit).observe(stage);

  const TOTAL = 12, NEED = 9;
  let drops = [], spawned = 0, ok = 0, bad = 0, state = done ? 'won' : 'idle', last = 0, nextAt = 0, seaDirt = done ? 0 : .6, splash = [], running = false, visible = false;
  const seq = [];
  const reset = () => { drops = []; spawned = 0; ok = 0; bad = 0; seq.length = 0; for (let i = 0; i < TOTAL; i++) seq.push(Math.random() < .5 ? 'rain' : 'sew'); seaDirt = .6; };
  reset();

  function send(side) {
    if (state === 'idle') { state = 'play'; nextAt = 0; setHint(); return; }
    if (state !== 'play') { if (state === 'lost') { reset(); state = 'play'; setHint(); } return; }
    // en alttaki yönlendirilmemiş damla
    const d = drops.filter(d => !d.side).sort((a, b) => b.y - a.y)[0]; if (!d) return;
    d.side = side; const right = (side === 'sea' && d.kind === 'rain') || (side === 'plant' && d.kind === 'sew');
    d.right = right; if (right) ok++; else bad++;
    if (navigator.vibrate && !right) navigator.vibrate(40);
    setHint();
  }
  ctl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.dataset.s); });
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); send(e.clientX - r.left < r.width / 2 ? 'sea' : 'plant'); });
  addEventListener('keydown', e => { if (!visible) return; if (e.key === 'ArrowLeft') send('sea'); if (e.key === 'ArrowRight') send('plant'); });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(loop); } }, { threshold: .1 }).observe(stage);

  function setHint() {
    if (!hint) return; hint.classList.toggle('ok', state === 'won');
    if (state === 'idle') hint.innerHTML = 'Başlamak için bir tuşa bas. Temiz yağmuru <b>denize</b>, lağımı <b>arıtmaya</b>.';
    else if (state === 'play') hint.textContent = `Doğru ${ok} · Yanlış ${bad} · Kalan ${TOTAL - ok - bad}`;
    else if (state === 'won') hint.textContent = 'Borular ayrıldı. Sağanakta bile lağım denize taşmıyor ✓';
    else hint.textContent = `${ok} / ${TOTAL} doğru. ${NEED} lazım. Bir tuşa bas, yeniden dene.`;
  }
  setHint();

  // cam damla: yağmur buz mavisi ve berrak, lağım bulanık kehribar ve tortulu
  function drop(xp, yp, r, kind, a = 1) {
    x.save(); x.globalAlpha = a; x.translate(xp, yp);
    const path = () => { x.beginPath(); x.moveTo(0, -r * 1.7); x.bezierCurveTo(r * .9, -r * .45, r, r * .05, r, r * .35); x.arc(0, r * .35, r, 0, Math.PI); x.bezierCurveTo(-r, r * .05, -r * .9, -r * .45, 0, -r * 1.7); x.closePath(); };
    const rain = kind === 'rain';
    x.shadowColor = rain ? 'rgba(127,231,255,.55)' : 'rgba(200,150,60,.35)'; x.shadowBlur = r * 1.1;
    const g = x.createRadialGradient(-r * .3, -r * .1, r * .1, 0, r * .3, r * 1.6);
    if (rain) { g.addColorStop(0, 'rgba(230,252,255,.95)'); g.addColorStop(.5, 'rgba(127,231,255,.55)'); g.addColorStop(1, 'rgba(40,120,150,.35)'); }
    else { g.addColorStop(0, 'rgba(214,170,92,.95)'); g.addColorStop(.55, 'rgba(125,96,40,.85)'); g.addColorStop(1, 'rgba(60,44,16,.8)'); }
    path(); x.fillStyle = g; x.fill(); x.shadowBlur = 0;
    x.lineWidth = 1.2; x.strokeStyle = rain ? 'rgba(220,250,255,.9)' : 'rgba(255,220,160,.55)'; x.stroke();
    if (!rain) { x.fillStyle = 'rgba(40,28,8,.8)'; [[-.3, .3, .14], [.35, .5, .1], [0, -.15, .09], [.2, .9, .12], [-.45, .75, .08], [.05, .55, .07]].forEach(([a, b, c]) => { x.beginPath(); x.arc(a * r, b * r, r * c, 0, 7); x.fill(); }); }
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(-r * .38, r * .05, r * .12, r * .3, -.35, 0, 7); x.fill();
    x.restore();
  }
  const MONO = px => `500 ${px}px Mono, ui-monospace, monospace`;
  function loop(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const top = H * .16, mid = H * .62, bot = H * .86;
    // oyun mantığı
    if (state === 'play') {
      if (spawned < TOTAL && now > nextAt) { drops.push({ kind: seq[spawned], y: top, x: W / 2, side: null, t: 0 }); spawned++; nextAt = now + Math.max(650, 1500 - spawned * 70); }
      const sp = H * (.16 + spawned * .012);
      drops.forEach(d => {
        d.t += dt;
        if (!d.side) { d.y += sp * dt; if (d.y > mid) { d.side = d.kind === 'rain' ? 'sea' : 'sea'; d.right = d.kind === 'rain'; d.auto = true; if (d.right) ok++; else bad++; setHint(); } }
        else { const tx = d.side === 'sea' ? W * .2 : W * .8; d.x += (tx - d.x) * Math.min(1, dt * 7); d.y += (bot - d.y) * Math.min(1, dt * 4.5); }
        if (d.side && Math.abs(d.y - bot) < 6 && !d.landed) {
          d.landed = true; splash.push({ x: d.x, y: bot, t: 0, c: d.kind === 'rain' ? RAIN : DIRT });
          if (d.side === 'sea') seaDirt = Math.max(0, Math.min(1, seaDirt + (d.kind === 'sew' ? .18 : -.06)));
        }
      });
      drops = drops.filter(d => !d.landed || d.t < 0);
      if (ok + bad >= TOTAL && drops.length === 0) { state = ok >= NEED ? 'won' : 'lost'; if (state === 'won') { win(); } setHint(); }
    }
    if (state === 'won') seaDirt += (0 - seaDirt) * Math.min(1, dt * 1.5);
    // çizim: ince HUD çizgileri, kutu yok
    x.clearRect(0, 0, W, H);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const LINE = 'rgba(233,238,240,.75)', FAINT = 'rgba(233,238,240,.22)';
    // bulut: ince çizgi + düşen yağmur
    const cx = W / 2, cy = H * .07;
    x.strokeStyle = LINE; x.lineWidth = 1.4;
    x.beginPath(); x.arc(cx - W * .14, cy + 10, W * .07, Math.PI * .6, Math.PI * 1.6); x.arc(cx - W * .02, cy - 4, W * .1, Math.PI * 1.1, Math.PI * 1.95); x.arc(cx + W * .13, cy + 10, W * .07, Math.PI * 1.4, Math.PI * .4); x.closePath(); x.stroke();
    x.strokeStyle = 'rgba(127,231,255,.35)'; x.lineWidth = 1;
    for (let i = 0; i < 14; i++) { const rx = cx - W * .2 + (i * 37 % 100) / 100 * W * .4, ry = (cy + 18 + ((now / 6 + i * 53) % 60)); x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 2, ry + 7); x.stroke(); }
    // ortak boru
    x.strokeStyle = LINE; x.lineWidth = 1.4; x.beginPath(); x.moveTo(W / 2 - 18, H * .12); x.lineTo(W / 2 - 18, top); x.moveTo(W / 2 + 18, H * .12); x.lineTo(W / 2 + 18, top); x.stroke();
    x.font = MONO(Math.max(9, W * .02)); x.fillStyle = 'rgba(233,238,240,.7)'; x.textAlign = 'left'; x.letterSpacing = '2px';
    x.fillText('ORTAK BORU', W / 2 + 28, top - 4); x.textAlign = 'center';
    // ayrım çatalı + karar çizgisi
    x.strokeStyle = FAINT; x.lineWidth = 1; x.setLineDash([3, 7]); x.beginPath(); x.moveTo(W / 2, mid); x.quadraticCurveTo(W * .25, mid + 10, W * .2, bot - 20); x.moveTo(W / 2, mid); x.quadraticCurveTo(W * .75, mid + 10, W * .8, bot - 20); x.stroke(); x.setLineDash([]);
    x.beginPath(); x.moveTo(W * .32, mid); x.lineTo(W * .68, mid); x.stroke();
    // sol: deniz = üç dalga çizgisi, kirlendikçe kehribara döner
    const sy = bot, sc = [127 + (200 - 127) * seaDirt, 231 + (150 - 231) * seaDirt, 255 + (60 - 255) * seaDirt].map(Math.round).join(',');
    for (let k = 0; k < 3; k++) { x.strokeStyle = `rgba(${sc},${.8 - k * .22})`; x.lineWidth = k ? 1 : 1.6; x.beginPath(); for (let i = 0; i <= 40; i++) { const px = W * .02 + W * .38 * i / 40, py = sy + k * 9 + Math.sin(now / 520 + i * .5 + k) * 2.5; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    x.fillStyle = `rgba(${sc},.9)`; x.fillText('DENİZ', W * .2, H * .97);
    // sağ: arıtma = ince hazne
    x.strokeStyle = LINE; x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(W * .66, sy - 14); x.lineTo(W * .68, H * .93); x.lineTo(W * .92, H * .93); x.lineTo(W * .94, sy - 14); x.stroke();
    x.strokeStyle = FAINT; x.lineWidth = 1; for (let i = 0; i < 3; i++) { const yy = sy + 4 + i * 8; x.beginPath(); x.moveTo(W * .7, yy); x.quadraticCurveTo(W * .8, yy - 3, W * .9, yy); x.stroke(); }
    x.fillStyle = 'rgba(233,238,240,.7)'; x.fillText('ARITMA', W * .8, H * .97);
    // sayaç: 12 küçük nokta
    for (let i = 0; i < TOTAL; i++) { const px = W / 2 + (i - (TOTAL - 1) / 2) * 11, py = H * .995 - 6; x.beginPath(); x.arc(px, py, 2.6, 0, 7); x.fillStyle = i < ok ? ACC : (i < ok + bad ? '#c8963c' : 'rgba(255,255,255,.2)'); x.fill(); }
    // damlalar
    const r = Math.max(12, W * .035);
    drops.forEach(d => drop(d.x, d.y, r, d.kind));
    splash.forEach(s => { s.t += dt; x.globalAlpha = Math.max(0, 1 - s.t * 2); x.strokeStyle = s.c; x.lineWidth = 1.2; x.beginPath(); x.ellipse(s.x, s.y, 6 + s.t * 60, 2 + s.t * 14, 0, 0, 7); x.stroke(); x.globalAlpha = 1; });
    splash = splash.filter(s => s.t < .5);
    if (state === 'idle' || state === 'lost') { drop(W / 2 - 40, H * .38, r * 1.1, 'rain', .95); drop(W / 2 + 40, H * .38, r * 1.1, 'sew', .95); x.fillStyle = 'rgba(233,238,240,.7)'; x.font = MONO(Math.max(9, W * .02)); x.fillText('YAĞMUR', W / 2 - 40, H * .38 + r * 2.6); x.fillText('LAĞIM', W / 2 + 40, H * .38 + r * 2.6); }
    if (state === 'won') { x.fillStyle = ACC; x.font = `800 ${W * .09}px Big`; x.fillText(`${ok} / ${TOTAL}`, W / 2, H * .42); }
    requestAnimationFrame(loop);
  }
}
