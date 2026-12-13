// You Write the Future — one room, four years, one choice.
// Scroll drives a timeline t in [0,3]: 0=2026, 1=2032, 2=2040, 3=2050.
const $ = (s) => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const YEARS = [2026, 2032, 2040, 2050];
const SFX = matchMedia('(max-width: 759px)').matches ? '-m' : '';
const STILLS = { y26: `img/2026${SFX}.webp`, y32: `img/2032${SFX}.webp`, y40: `img/2040${SFX}.webp`, y50w: `img/2050-with${SFX}.webp`, y50f: `img/2050-for${SFX}.webp` };
// frame sequences (filled by frames.json if present); otherwise stills crossfade
const SEGS = { s1: ['y26', 'y32'], s2: ['y32', 'y40'], s3w: ['y40', 'y50w'], s3f: ['y40', 'y50f'] };

const state = {
  started: false, choice: null, t: 0, tt: 0, last: -1,
  w: 0, h: 0, dpr: 1, mx: 0, my: 0, smx: 0, smy: 0,
};
const imgs = {};      // key -> {img, edge:[r,g,b]}

// ---------- loading ----------
const isPhone = matchMedia('(max-width: 759px)').matches;
function loadImg(src) {
  return new Promise((res) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
  });
}
const probe = document.createElement('canvas'); probe.width = probe.height = 8;
const pctx = probe.getContext('2d', { willReadFrequently: true });
function edgeOf(im) {
  pctx.clearRect(0, 0, 8, 8); pctx.drawImage(im, 0, 0, 8, 8);
  const d = pctx.getImageData(0, 0, 8, 8).data; const c = [0, 0, 0]; let n = 0;
  for (const [x, y] of [[0,0],[7,0],[0,7],[7,7],[3,0],[4,0],[0,3],[7,3]]) { const i = (y * 8 + x) * 4; c[0] += d[i]; c[1] += d[i+1]; c[2] += d[i+2]; n++; }
  return c.map((v) => v / n);
}
let loadedN = 0, totalN = 1;
function tick() { loadedN++; const p = Math.min(100, Math.round((loadedN / totalN) * 100)); $('#ldNum').textContent = p; }

async function boot() {
  const keys = Object.keys(STILLS);
  totalN = keys.length;
  // first still first: the hero must appear fast
  const first = await loadImg(STILLS.y26); if (first) imgs.y26 = { img: first, edge: edgeOf(first) }; tick();
  await Promise.all(keys.filter((k) => k !== 'y26').map(async (k) => { const im = await loadImg(STILLS[k]); if (im) imgs[k] = { img: im, edge: edgeOf(im) }; tick(); }));
  try { if (gl) initGL(); } catch (e) { console.warn(e); prog = null; }
  restore();
  resize(); requestAnimationFrame(loop);
  setTimeout(() => document.body.classList.remove('is-loading'), 250);
}

// ---------- canvas (WebGL: noise "time wave" between eras) ----------
const cv = $('#room');
const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
// orb position (0..1 of image) + color, per still: the one object that survives every era
const ORB = { y26: [0.40, 0.49, 1.0, 0.72, 0.35], y32: [0.40, 0.49, 1.0, 0.75, 0.40], y40: [0.40, 0.49, 1.0, 0.80, 0.50], y50w: [0.61, 0.40, 1.0, 0.70, 0.30], y50f: [0.365, 0.46, 0.85, 0.92, 1.0] };
let prog, tex = {}, U = {};
function resize() {
  state.dpr = Math.min(2, devicePixelRatio || 1);
  state.w = innerWidth; state.h = innerHeight;
  cv.width = Math.round(state.w * state.dpr); cv.height = Math.round(state.h * state.dpr);
  if (gl) gl.viewport(0, 0, cv.width, cv.height);
  state.last = -1;
  document.documentElement.style.setProperty('--track', `${Math.round(TRACK_VH)}svh`);
}
function initGL() {
  const vs = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}`;
  const fs = `precision mediump float;varying vec2 v;
uniform sampler2D uA,uB;uniform float uP,uT,uPortrait,uGlow;uniform vec4 uR;uniform vec3 uEA,uEB,uOC;uniform vec2 uOP,uRes;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){
  vec2 iu=(v-uR.xy)/uR.zw;
  vec3 edge=mix(uEA,uEB,smoothstep(.1,.9,uP));
  vec3 col=edge;
  if(iu.x>=0.&&iu.x<=1.&&iu.y>=0.&&iu.y<=1.){
    vec3 a=texture2D(uA,iu).rgb, b=texture2D(uB,iu).rgb;
    // the wave starts at the orb and spreads outward, broken up by noise
    float d=distance(iu*vec2(1.78,1.),uOP*vec2(1.78,1.));
    float front=d*.55+fbm(iu*6.+uT*.03)*.34;
    float w=uP*1.25-.08;
    float m=smoothstep(front-.05,front+.05,w);
    float rim=1.-smoothstep(0.,.03,abs(w-front));
    rim*=1.-smoothstep(.25,.6,d);
    rim*=step(.002,uP)*step(uP,.998);
    col=mix(a,b,m)+vec3(1.,.72,.32)*rim*.4;
    // breathing glow around the orb
    float g=exp(-pow(d/.06,2.))*uGlow*(.75+.25*sin(uT*1.7));
    col+=uOC*g*.35;
    {float e=smoothstep(.0,.16,min(min(iu.x,1.-iu.x),min(iu.y,1.-iu.y)));col=mix(edge,col,e);}
  }
  gl_FragColor=vec4(col,1.);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const k of ['uA','uB','uP','uT','uPortrait','uGlow','uR','uEA','uEB','uOC','uOP','uRes']) U[k] = gl.getUniformLocation(prog, k);
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
}
function texOf(k) {
  if (tex[k] || !imgs[k]) return tex[k];
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imgs[k].img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return (tex[k] = t);
}
let pushF = 0;
function rect() {
  // image placement in canvas uv: fill on wide screens, room-fills-width on portrait
  const W = cv.width, H = cv.height, aspect = W / H, ia = 16 / 9;
  let w, h;
  let x, y;
  if (aspect >= 1.2) { h = 0.9; w = (h * H * ia) / W; x = (1 - w) / 2 + 0.09; y = 0.52 - h / 2; }
  else { w = aspect < .7 ? 1.9 : 1.45; h = (w * W / ia) / H; x = (1 - w) / 2; y = (innerHeight < 780 ? 0.43 : 0.47) - h / 2; }
  const z = 1 + 0.035 * Math.sin(Math.PI * pushF); // gentle push-in while time moves
  x -= (w * z - w) / 2; y -= (h * z - h) / 2; w *= z; h *= z;
  return [x + state.smx * 0.012, y + state.smy * 0.012, w, h];
}
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const ease = (x) => x * x * (3 - 2 * x);
let ctx2d = null;
function render(t, now) {
  let seg, f;
  if (t < 1) { seg = 's1'; f = t; } else if (t < 2) { seg = 's2'; f = t - 1; } else { seg = state.choice === 'for' ? 's3f' : 's3w'; f = t - 2; }
  if (!state.choice && t >= 2) { seg = 's2'; f = 1; }
  const [a, b] = SEGS[seg]; const A = imgs[a], B = imgs[b] || imgs[a]; if (!A) return;
  const k = ease(Math.min(1, Math.max(0, (f - .08) / .84)));
  pushF = (!state.choice && t >= 2) ? 0 : f;
  const edge = mix(A.edge, B.edge, k);
  if (gl && prog) {
    const W = cv.width, H = cv.height;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texOf(a));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texOf(imgs[b] ? b : a));
    gl.uniform1f(U.uP, k); gl.uniform1f(U.uT, now / 1000); gl.uniform1f(U.uPortrait, W / H < 1.2 ? 1 : 0);
    gl.uniform4f(U.uR, ...rect()); gl.uniform3f(U.uEA, ...A.edge.map((x) => x / 255)); gl.uniform3f(U.uEB, ...B.edge.map((x) => x / 255));
    const oa = ORB[a], ob = ORB[imgs[b] ? b : a]; const o = mix(oa, ob, k);
    gl.uniform2f(U.uOP, o[0], o[1]); gl.uniform3f(U.uOC, o[2], o[3], o[4]); gl.uniform1f(U.uGlow, RM ? 0 : 1); gl.uniform2f(U.uRes, W, H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } else {
    ctx2d = ctx2d || cv.getContext('2d'); if (!ctx2d) return; const W = cv.width, H = cv.height; const [rx, ry, rw, rh] = rect();
    ctx2d.globalAlpha = 1; ctx2d.fillStyle = `rgb(${edge.map(Math.round)})`; ctx2d.fillRect(0, 0, W, H);
    ctx2d.drawImage(A.img, rx * W, ry * H, rw * W, rh * H); if (k > 0) { ctx2d.globalAlpha = k; ctx2d.drawImage(B.img, rx * W, ry * H, rw * W, rh * H); }
  }
  const css = `rgb(${edge.map(Math.round)})`;
  document.body.style.backgroundColor = css;
  const lum = (0.2126 * edge[0] + 0.7152 * edge[1] + 0.0722 * edge[2]) / 255;
  const light = lum > .6;
  if (light !== render.light) {
    render.light = light;
    document.documentElement.style.setProperty('--ink', light ? '#1E2430' : '#F3EEE6');
    document.documentElement.style.setProperty('--ink-dim', light ? 'rgba(30,36,48,.66)' : 'rgba(243,238,230,.62)');
  }
}

// ---------- scroll timeline ----------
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
  // year fades a little mid-transition so the room leads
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
