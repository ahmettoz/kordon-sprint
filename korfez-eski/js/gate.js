// Kapı: basılı tut, halka dolsun (< 2 sn). Fare, dokunma ve klavye (Space/Enter basılı) ile çalışır.
import { sound } from './sound.js';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function makeGate(btn, { ms = 1100, onDone, onProgress } = {}) {
  const ring = btn.querySelector('.gfill') || null;
  let t0 = 0, raf = 0, done = false, holding = false, v = 0;
  const C = 2 * Math.PI * 46;
  const set = p => { v = p; btn.style.setProperty('--p', p.toFixed(3)); if (ring) ring.style.strokeDashoffset = (C * (1 - p)).toFixed(1); onProgress && onProgress(p); };
  const finish = () => { if (done) return; done = true; holding = false; cancelAnimationFrame(raf); set(1); btn.classList.add('done'); btn.setAttribute('aria-pressed', 'true'); sound.fx('win'); onDone && onDone(); };
  const tick = now => { if (!holding) return; const p = Math.min(1, (now - t0) / ms); set(p); if (p >= 1) finish(); else raf = requestAnimationFrame(tick); };
  const down = e => { if (done) return; if (e.type === 'pointerdown') btn.setPointerCapture?.(e.pointerId); if (!sound.on && sound.wanted()) sound.set(true); holding = true; btn.classList.add('hold'); t0 = performance.now() - v * ms; sound.fx('tap'); raf = requestAnimationFrame(tick); };
  const up = () => { if (done || !holding) return; holding = false; btn.classList.remove('hold'); cancelAnimationFrame(raf);
    // bırakınca yay gibi geri dön
    const from = v, t1 = performance.now(); const back = now => { const k = Math.min(1, (now - t1) / 380), e = 1 - Math.pow(1 - k, 3); set(from * (1 - e)); if (k < 1 && !holding && !done) requestAnimationFrame(back); }; requestAnimationFrame(back); };
  btn.addEventListener('pointerdown', down); ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => btn.addEventListener(ev, up));
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(e); } });
  btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
  btn.addEventListener('contextmenu', e => e.preventDefault());
  if (RM) btn.addEventListener('click', finish);
  return { finish, get done() { return done; } };
}
export const gateHTML = (label, hint = '') => `<span class="gring" aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="gbg" cx="50" cy="50" r="46"/><circle class="gfill" cx="50" cy="50" r="46" stroke-dasharray="289" stroke-dashoffset="289"/></svg></span><span class="glab">${label}</span>${hint ? `<span class="ghint">${hint}</span>` : ''}`;
