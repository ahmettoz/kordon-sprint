// Çözüm 2: Yağmur mu, lağım mı? Damlaları doğru boruya yolla.
export function mount(stage, { done, hint, win }) {
  const cs = getComputedStyle(document.documentElement);
  const INK = cs.getPropertyValue('--ink').trim(), ACC = cs.getPropertyValue('--acc').trim(), BG = cs.getPropertyValue('--bg').trim();
  const DIRT = '#7d6a33', RAIN = '#5ec6e0', SEA = '#2c5f6e';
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

  function drop(xp, yp, r, kind, a = 1) {
    x.save(); x.globalAlpha = a; x.translate(xp, yp);
    x.beginPath(); x.moveTo(0, -r * 1.6); x.bezierCurveTo(r * .9, -r * .4, r, r * .1, r, r * .35); x.arc(0, r * .35, r, 0, Math.PI); x.bezierCurveTo(-r, r * .1, -r * .9, -r * .4, 0, -r * 1.6); x.closePath();
    x.fillStyle = kind === 'rain' ? RAIN : DIRT; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
    if (kind === 'sew') { x.fillStyle = '#3b2f14'; [[-.3, .3], [.35, .5], [0, -.1], [.2, .9], [-.45, .75]].forEach(([a, b]) => { x.beginPath(); x.arc(a * r, b * r, r * .13, 0, 7); x.fill(); }); }
    else { x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-r * .35, r * .1, r * .16, r * .32, -.4, 0, 7); x.fill(); }
    x.restore();
  }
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
    // çizim
    x.clearRect(0, 0, W, H);
    x.lineCap = 'round'; x.lineJoin = 'round';
    // bulut + yağmur çizgileri
    x.strokeStyle = INK; x.lineWidth = 2.5; x.fillStyle = BG;
    x.beginPath(); const cx = W / 2, cy = H * .07;
    x.arc(cx - W * .14, cy + 10, W * .07, Math.PI * .6, Math.PI * 1.6); x.arc(cx - W * .02, cy - 4, W * .1, Math.PI * 1.1, Math.PI * 1.95); x.arc(cx + W * .13, cy + 10, W * .07, Math.PI * 1.4, Math.PI * .4); x.closePath(); x.fill(); x.stroke();
    // giriş: rögar/ortak boru
    x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2 - 22, H * .12); x.lineTo(W / 2 - 22, top); x.moveTo(W / 2 + 22, H * .12); x.lineTo(W / 2 + 22, top); x.stroke();
    x.font = `800 ${Math.max(10, W * .024)}px Shoulders`; x.fillStyle = INK; x.textAlign = 'center'; x.letterSpacing = '2px';
    x.textAlign = 'left'; x.fillText('ORTAK BORU', W / 2 + 32, top - 4); x.textAlign = 'center';
    // ayrım çatalı
    x.setLineDash([4, 8]); x.globalAlpha = .45; x.beginPath(); x.moveTo(W / 2, mid); x.quadraticCurveTo(W * .25, mid + 10, W * .2, bot - 20); x.moveTo(W / 2, mid); x.quadraticCurveTo(W * .75, mid + 10, W * .8, bot - 20); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
    // karar çizgisi
    x.globalAlpha = .25; x.beginPath(); x.moveTo(W * .3, mid); x.lineTo(W * .7, mid); x.stroke(); x.globalAlpha = 1;
    // sol: deniz, sağ: arıtma
    const sy = bot;
    const sea = `rgb(${[44, 95, 110].map((c, i) => Math.round(c + ([125, 106, 51][i] - c) * seaDirt)).join(',')})`;
    x.fillStyle = sea; x.beginPath(); x.moveTo(0, sy); for (let i = 0; i <= 10; i++) x.lineTo(W * .4 * i / 10, sy + Math.sin(now / 400 + i) * 3); x.lineTo(W * .4, H); x.lineTo(0, H); x.fill();
    x.fillStyle = '#fff'; x.fillText('DENİZ', W * .2, H * .96);
    x.strokeStyle = INK; x.lineWidth = 2.5; x.fillStyle = BG;
    // arıtma: açık hazne çizimi (kutu değil): iki duvar + taban + içte durulmuş su çizgileri
    x.beginPath(); x.moveTo(W * .66, sy - 14); x.lineTo(W * .68, H * .95); x.lineTo(W * .92, H * .95); x.lineTo(W * .94, sy - 14); x.stroke();
    x.globalAlpha = .5; x.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const yy = sy + 6 + i * 9; x.beginPath(); x.moveTo(W * .7, yy); x.quadraticCurveTo(W * .8, yy - 4, W * .9, yy); x.stroke(); } x.globalAlpha = 1; x.lineWidth = 2.5;
    x.fillStyle = INK; x.fillText('ARITMA', W * .8, H * .99 - 10);
    // sayaç çizgisi: 12 nokta
    for (let i = 0; i < TOTAL; i++) { const px = W / 2 + (i - (TOTAL - 1) / 2) * 14, py = H * .985; x.beginPath(); x.arc(px, py - 6, 4, 0, 7); x.fillStyle = i < ok ? ACC : (i < ok + bad ? DIRT : 'rgba(0,0,0,.12)'); x.fill(); }
    // damlalar
    const r = Math.max(12, W * .035);
    drops.forEach(d => drop(d.x, d.y, r, d.kind));
    splash.forEach(s => { s.t += dt; x.globalAlpha = Math.max(0, 1 - s.t * 2); x.strokeStyle = s.c; x.lineWidth = 3; x.beginPath(); x.ellipse(s.x, s.y, 6 + s.t * 60, 2 + s.t * 14, 0, 0, 7); x.stroke(); x.globalAlpha = 1; });
    splash = splash.filter(s => s.t < .5);
    if (state === 'idle' || state === 'lost') { drop(W / 2 - 40, H * .38, r * 1.1, 'rain', .95); drop(W / 2 + 40, H * .38, r * 1.1, 'sew', .95); x.fillStyle = INK; x.fillText('YAĞMUR', W / 2 - 40, H * .38 + r * 2.6); x.fillText('LAĞIM', W / 2 + 40, H * .38 + r * 2.6); }
    if (state === 'won') { x.fillStyle = INK; x.font = `900 ${W * .07}px Shoulders`; x.fillText(`${ok} / ${TOTAL}`, W / 2, H * .42); }
    requestAnimationFrame(loop);
  }
}
