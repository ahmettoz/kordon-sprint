// Keşfet modunda yavaş gün döngüsü: öğle → altın saat → gün batımı → geri (8 dk). Bankta / vapurda altın saate kayar.
import { TICKS, CTRL, setTOD, TOD } from './k.js';
import { MODE } from './mode.js';

const CYCLE = 480; let T = 0, nudge = 0, started = false;
// eğri: %45 öğle, sonra yükselir, %20 gün batımı, iner
function curve(u) { if (u < .4) return 0; if (u < .6) return (u - .4) / .2; if (u < .8) return 1; return 1 - (u - .8) / .2; }
TICKS.push(dt => {
  if (!MODE.exp || !document.body || document.body.classList.contains('intro')) return; started = true;
  T = (T + dt) % CYCLE; const base = curve(T / CYCLE);
  const want = CTRL.sit || CTRL.cam ? .85 : 0; nudge += (want - nudge) * Math.min(1, dt * .25);
  const p = Math.max(base, nudge); if (Math.abs(p - TOD.p) > .002) setTOD(TOD.p + (p - TOD.p) * Math.min(1, dt * .8));
});
if (location.search.includes('dbg')) window.__tod = { set: p => setTOD(p), skip: u => { T = u * CYCLE; } };
