// You Write the Future — one city, four years, one choice.
// Scroll drives a timeline t in [0,3]: 0=2026, 1=2032, 2=2040, 3=2050.
const $ = (s) => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const YEARS = [2026, 2032, 2040, 2050];
import { createWorld } from './world.js';
const isPhone = matchMedia('(max-width: 759px)').matches;
const state = {
  started: false, choice: null, t: 0, tt: 0, last: -1,
  mx: 0, my: 0, smx: 0, smy: 0,
};
const ease = (x) => x * x * (3 - 2 * x);

// ---------- world ----------
const cv = $('#room');
const world = createWorld(cv, { phone: isPhone });
if (!world) document.body.classList.add('no-gl');
function resize() {
  document.documentElement.style.setProperty('--track', `${TRACK_VH}svh`);
  if (world) world.resize(innerWidth, innerHeight);
}
function render(t, now) { if (world) world.update(t, state.choice, now, state.smx, state.smy, state.started); }
async function boot() {
  $('#ldNum').textContent = '40';
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}
  if (world && world.ready) await world.ready;
  $('#ldNum').textContent = '100';
  restore(); resize();
  render(state.t, performance.now());
  requestAnimationFrame(() => document.body.classList.remove('is-loading'));
  requestAnimationFrame(loop);
}
const TRACK_VH = 100 + 3 * 320;
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
const tFromScroll = () => Math.min(3, Math.max(0, (scrollY / Math.max(1, maxScroll())) * 3));
const scrollForT = (t) => (t / 3) * maxScroll();
function goT(t, smooth = true) { scrollTo({ top: scrollForT(t), behavior: smooth && !RM ? 'smooth' : 'auto' }); }

const yearEl = $('#year');
let shownYear = 2026;
function setYear(y) {
  if (y === shownYear) return; shownYear = y;
  const s = String(y); [...yearEl.children].forEach((el, i) => { el.textContent = s[i]; });
}
function yearAt(t) { const i = Math.min(2, Math.floor(t)); return Math.round(YEARS[i] + (YEARS[i + 1] - YEARS[i]) * ease(Math.min(1, t - i))); }

const lines = [...document.querySelectorAll('.line')];
const ticks = [...document.querySelectorAll('.ticks button')];
let actShown = -1;
function ui(t) {
  setYear(yearAt(t));
  $('#prog').style.transform = `scaleX(${t / 3})`;
  const act = Math.round(t);
  const near = Math.abs(t - act) < 0.2;
  if (act !== actShown || near !== ui.near) {
    actShown = act; ui.near = near;
    lines.forEach((l) => {
      const ok = near && +l.dataset.act === act && (!l.dataset.end || l.dataset.end === state.choice);
      l.classList.toggle('on', ok && (act > 0 || state.started || true));
    });
    $('#actNum').textContent = '0' + (act + 1);
    ticks.forEach((b, i) => b.classList.toggle('on', i === act));
  }
  // year fades a little mid-transition so the world leads
  yearEl.style.opacity = (0.55 + 0.4 * (near ? 1 : 0.4)).toFixed(2);
  $('#scrollcue').style.opacity = state.started && t < 0.08 ? .7 : 0;
  $('#choiceGate').classList.toggle('on', state.started && !state.choice && t > 1.93);
  $('#final').classList.toggle('on', t > 2.93 && !!state.choice);
  document.body.classList.toggle('at-end', t > 2.93 && !!state.choice);
  audio.era(t);
}

function loop() {
  if (document.hidden) { requestAnimationFrame(loop); return; }
  let target = tFromScroll();
  if (!state.choice && target > 2) { target = 2; if (scrollY > scrollForT(2) + 2) scrollTo({ top: scrollForT(2) }); }
  state.tt = target;
  state.t += (state.tt - state.t) * (RM ? 1 : 0.12);
  if (Math.abs(state.tt - state.t) < 0.0005) state.t = state.tt;
  state.smx += (state.mx - state.smx) * 0.06; state.smy += (state.my - state.smy) * 0.06;
  const now = performance.now();
  render(state.t, now);
  const key = state.t.toFixed(4) + state.choice;
  if (key !== state.last) { ui(state.t); state.last = key; }
  sessionStorage.setItem('ywtf', JSON.stringify({ started: state.started, choice: state.choice }));
  requestAnimationFrame(loop);
}
addEventListener('resize', resize);
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; state.mx = e.clientX / innerWidth - .5; state.my = e.clientY / innerHeight - .5; });

// ---------- gate 1: hold ----------
const HOLD_MS = 1300;
const holdBtn = $('#holdBtn'), ring = $('#holdRing');
let holdStart = 0, holdRaf = 0, holdP = 0;
function holdFrame() {
  holdP = Math.min(1, (performance.now() - holdStart) / HOLD_MS);
  ring.style.strokeDashoffset = 100.53 * (1 - holdP);
  audio.riser(holdP);
  if (holdP >= 1) return begin();
  holdRaf = requestAnimationFrame(holdFrame);
}
function holdDown(e) { if (state.started) return; e && e.preventDefault(); audio.unlock(); holdStart = performance.now(); cancelAnimationFrame(holdRaf); holdRaf = requestAnimationFrame(holdFrame); }
function holdUp() {
  if (state.started) return; cancelAnimationFrame(holdRaf);
  const from = holdP, t0 = performance.now();
  (function back() { const k = Math.min(1, (performance.now() - t0) / 260); holdP = from * (1 - (1 - Math.pow(1 - k, 3))); ring.style.strokeDashoffset = 100.53 * (1 - holdP); audio.riser(holdP); if (k < 1) requestAnimationFrame(back); })();
}
holdBtn.addEventListener('pointerdown', holdDown);
addEventListener('pointerup', holdUp); addEventListener('pointercancel', holdUp);
addEventListener('keydown', (e) => { if (e.code === 'Space' && !state.started && !e.repeat) holdDown(e); });
addEventListener('keyup', (e) => { if (e.code === 'Space' && !state.started) holdUp(); });

function flare() {
  const f = $('#flare'); if (RM) return;
  f.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: .95, transform: 'scale(1)', offset: .25 }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 1600, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function begin() {
  state.started = true; cancelAnimationFrame(holdRaf);
  $('#holdGate').classList.remove('on');
  document.body.classList.remove('is-locked');
  audio.on(localStorage.getItem('ywtf-sound') !== 'off'); audio.boom();
  flare();
  setTimeout(() => goT(0.5), 650);
}

// ---------- gate 2: choice ----------
const knob = $('#knob'), slider = $('#slider');
let drag = null, val = 0;
function setVal(v) {
  val = Math.max(-1, Math.min(1, v));
  knob.style.left = `${50 + val * 50}%`; knob.setAttribute('aria-valuenow', val.toFixed(2));
  document.querySelector('.opt--for').classList.toggle('hot', val < -.25);
  document.querySelector('.opt--with').classList.toggle('hot', val > .25);
}
function choose(c) {
  if (state.choice === c) return;
  state.choice = c; state.last = -1; actShown = -1;
  setVal(c === 'with' ? 1 : -1);
  audio.chime(c); flare();
  setTimeout(() => { goT(2.5); setVal(0); }, 450);
}
knob.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.unlock(); knob.setPointerCapture(e.pointerId); drag = { x: e.clientX, v: val }; knob.style.cursor = 'grabbing'; });
knob.addEventListener('pointermove', (e) => { if (!drag) return; const r = slider.getBoundingClientRect(); setVal(drag.v + ((e.clientX - drag.x) / r.width) * 2); });
knob.addEventListener('pointerup', () => {
  if (!drag) return; drag = null; knob.style.cursor = '';
  if (val > .6) choose('with'); else if (val < -.6) choose('for');
  else { const from = val, t0 = performance.now(); (function back() { const k = Math.min(1, (performance.now() - t0) / 240); setVal(from * Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(back); })(); }
});
knob.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') choose('for'); if (e.key === 'ArrowRight') choose('with'); });
document.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => { audio.unlock(); choose(b.dataset.pick); }));

// ---------- final + nav ----------
$('#rewrite').addEventListener('click', () => { state.choice = null; state.last = -1; actShown = -1; goT(2); });
$('#restart').addEventListener('click', () => goT(0));
ticks.forEach((b, i) => b.addEventListener('click', () => { if (!state.started) return; goT(i === 3 && !state.choice ? 2 : i); }));

// ---------- restore ----------
function restore() {
  let s = {}; try { s = JSON.parse(sessionStorage.getItem('ywtf') || '{}'); } catch (e) {}
  if (s.started) { state.started = true; state.choice = s.choice || null; }
  if (!state.started) { document.body.classList.add('is-locked'); scrollTo(0, 0); $('#holdGate').classList.add('on'); }
  state.t = state.tt = tFromScroll();
}
if ('scrollRestoration' in history) history.scrollRestoration = 'auto';

// ---------- sound (Web Audio, no files) ----------
const audio = (() => {
  let ac, master, pad, filt, rise, riseG, enabled = false, unlocked = false;
  const CH = [[110, 164.8, 220, 277.2], [130.8, 196, 246.9, 329.6], [146.8, 220, 293.7, 370], [164.8, 246.9, 329.6, 415.3]];
  const CH_FOR = [110, 116.5, 220, 233];
  const btn = $('#sound'), txt = $('#soundTxt');
  function init() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900; filt.Q.value = .4; filt.connect(master);
    pad = CH[0].map((f, i) => { const o = ac.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = (i - 1.5) * 6; const g = ac.createGain(); g.gain.value = .07; o.connect(g).connect(filt); o.start(); return o; });
    rise = ac.createOscillator(); rise.type = 'sawtooth'; rise.frequency.value = 80; riseG = ac.createGain(); riseG.gain.value = 0;
    const rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 600; rise.connect(rf).connect(riseG).connect(ac.destination); rise.start();
  }
  function set(on) {
    enabled = on; localStorage.setItem('ywtf-sound', on ? 'on' : 'off');
    btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); txt.textContent = on ? 'SOUND ON' : 'SOUND OFF';
    if (!ac) return; master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .4);
  }
  btn.addEventListener('click', () => { unlock(); set(!enabled); });
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); });
  function unlock() { init(); if (ac.state !== 'running') ac.resume(); unlocked = true; }
  let lastEra = -1;
  return {
    unlock, on: (v) => { unlock(); set(v); },
    era(t) {
      if (!ac || !enabled) return; const k = Math.round(t * 40) / 40; if (k === lastEra) return; lastEra = k;
      const i = Math.min(2, Math.floor(t)), f = ease(Math.min(1, t - i));
      const target = i === 2 && state.choice === 'for' ? CH_FOR : CH[i + 1];
      pad.forEach((o, j) => o.frequency.setTargetAtTime(CH[i][j] + (target[j] - CH[i][j]) * f, ac.currentTime, .3));
      filt.frequency.setTargetAtTime(state.choice === 'for' && t > 2 ? 500 : 700 + t * 500, ac.currentTime, .5);
    },
    riser(p) { if (!ac) return; riseG.gain.setTargetAtTime(p * .05, ac.currentTime, .03); rise.frequency.setTargetAtTime(80 + p * 420, ac.currentTime, .03); },
    boom() {
      if (!ac) return; this.riser(0);
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(220, ac.currentTime); o.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 1.2);
      g.gain.setValueAtTime(.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(enabled ? .35 : .0001, ac.currentTime + .03); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + 1.6);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 1.7);
    },
    chime(c) {
      if (!ac || !enabled) return; const base = c === 'with' ? 659.3 : 233;
      [1, 1.5, 2].forEach((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = base * m; const t0 = ac.currentTime + i * .07; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.12 / (i + 1), t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + 1.8); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 2); });
    },
  };
})();

resize();
boot();
