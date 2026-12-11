// Kask nesnesi: balıklar. Perde perde rol değiştirir:
// 1 Kanca: sürü canlı, dokununca zıplar · 2 Gerilim: sayaç düştükçe sürü erir, solar
// 3 Dönüm: tek balık kalır (senin balığın) · 4 Çözüm: her çözümde balıklar geri döner
// 5 Ödül: balığını denize bırakırsın, sürü geri gelir.
import { sound } from './sound.js';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = 26;
export function createFish(cv) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, D = 1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const F = Array.from({ length: N }, (_, i) => ({ i, x: rnd(0, 1), y: rnd(.66, .93), s: rnd(.7, 1.15), v: rnd(.012, .03) * (Math.random() < .5 ? -1 : 1), ph: rnd(0, 6.28), a: 0, jump: -1, jx: 0, jy: 0 }));
  const me = F[0]; me.s = 1.5; me.v = .02; me.y = .8;
  const S = { want: N, sick: 0, mine: 0, gone: 0, release: -1, rx: .5, ry: .5, show: 1 };
  const splashes = [];
  function resize() { D = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; }
  function fishPath(c, sz) { // sağa bakan balık
    c.beginPath(); c.moveTo(-sz, 0); c.bezierCurveTo(-sz * .5, -sz * .62, sz * .55, -sz * .55, sz, 0); c.bezierCurveTo(sz * .55, sz * .55, -sz * .5, sz * .62, -sz, 0);
    c.moveTo(-sz * .9, 0); c.lineTo(-sz * 1.55, -sz * .5); c.lineTo(-sz * 1.38, 0); c.lineTo(-sz * 1.55, sz * .5); c.closePath();
  }
  function drawFish(f, x, y, ang, alpha, col, glow) {
    const sz = 12 * f.s * Math.min(1.4, Math.max(.85, W / 520));
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); if (f.v < 0 && f.jump < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = alpha; if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 16; }
    ctx.fillStyle = col; fishPath(ctx, sz); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(14,47,56,.85)'; ctx.beginPath(); ctx.arc(sz * .52, -sz * .12, sz * .11, 0, 6.3); ctx.fill();
    ctx.restore();
  }
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const PINK = [255, 92, 138], GLOW = [255, 215, 168], SICK = [120, 128, 96];
  function jump(px) { // en yakın balık zıplar
    let best = null, bd = 1e9; F.forEach(f => { if (f.a < .5 || f.jump >= 0) return; const d = Math.abs(f.x * W - px); if (d < bd) { bd = d; best = f; } });
    if (!best) return; best.jump = 0; best.jx = best.x * W; best.jy = best.y * H; sound.fx('splash');
  }
  function release(x, y) { S.release = 0; S.rx = x; S.ry = y; }
  let last = performance.now();
  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    if (S.show < .01) return;
    const t = now / 1000;
    F.forEach(f => {
      const on = f === me ? (S.mine || S.want >= 1) : f.i < S.want;
      f.a += ((on ? 1 : 0) - f.a) * Math.min(1, dt * 2.2);
      if (f.a < .01) return;
      if (!RM) f.x += f.v * dt; if (f.x > 1.08) f.x = -.08; if (f.x < -.08) f.x = 1.08;
      let x = f.x * W, y = f.y * H + Math.sin(t * 1.3 + f.ph) * 5, ang = Math.sin(t * 2 + f.ph) * .08;
      if (f.jump >= 0) { f.jump += dt / .9; const k = f.jump; x = f.jx + (f.v > 0 ? 1 : -1) * k * 70; y = f.jy - Math.sin(Math.PI * Math.min(1, k)) * 120; ang = (k - .5) * 2.4 * (f.v > 0 ? 1 : -1);
        if (k >= 1) { f.jump = -1; splashes.push({ x, y: f.jy, k: 0 }); } }
      const isMe = f === me && S.mine > .01;
      let col = mix(mix(PINK, GLOW, f.i % 3 === 0 ? .55 : .15), SICK, S.sick);
      if (isMe) col = mix(PINK, SICK, S.sick * .4);
      drawFish(f, x, y, ang, f.a * S.show * (isMe ? 1 : .8), `rgb(${col})`, isMe || f.jump >= 0);
      if (isMe && S.mine > .01) { ctx.globalAlpha = S.mine * .5 * S.show; ctx.strokeStyle = `rgb(${GLOW})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 26 + Math.sin(t * 3) * 3, 0, 6.3); ctx.stroke(); }
    });
    // bırakma: senin balığın düğmeden denize uçar
    if (S.release >= 0) {
      S.release += dt / 1.4; const k = Math.min(1, S.release), e = 1 - Math.pow(1 - k, 2);
      const tx = W * .5, ty = H * .82, x = S.rx + (tx - S.rx) * e, y = S.ry + (ty - S.ry) * e - Math.sin(Math.PI * k) * H * .22;
      drawFish({ s: 2.2, v: 1, jump: 0 }, x, y, (k - .45) * 2.2, 1, `rgb(${PINK})`, true);
      if (k >= 1) { S.release = -1; splashes.push({ x: tx, y: ty, k: 0, big: 1 }); sound.fx('splash'); me.x = .5; me.y = .82; me.jump = -1; S.mine = 1; S.want = N; }
    }
    for (let j = splashes.length - 1; j >= 0; j--) { const s = splashes[j]; s.k += dt / (s.big ? 1.6 : .8); if (s.k >= 1) { splashes.splice(j, 1); continue; }
      ctx.globalAlpha = (1 - s.k) * .8 * S.show; ctx.strokeStyle = `rgb(${GLOW})`; ctx.lineWidth = 2; for (let r = 0; r < (s.big ? 3 : 2); r++) { ctx.beginPath(); ctx.ellipse(s.x, s.y, (12 + s.k * (s.big ? 160 : 50)) * (1 - r * .3), (4 + s.k * (s.big ? 30 : 10)) * (1 - r * .3), 0, 0, 6.3); ctx.stroke(); } }
    ctx.globalAlpha = 1;
  }
  return { S, F, resize, draw, jump, release, get N() { return N; } };
}
