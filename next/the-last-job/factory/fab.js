// The Last Job · scene 01 · the factory floor.
// Background: locked-off video of the factory waking up (no lever in it).
// Foreground: the machine base (two lighting states) and a real-time 3D lever arm.
// The lever's angle is the only control: it scrubs the factory.
import * as THREE from 'three';
import { GLTFLoader } from '/js/jsm/loaders/GLTFLoader.js';

const $ = (id) => document.getElementById(id);
const scene = $('scene'), bg = $('bg'), leverEl = $('lever'), canvas = $('gl'), shadow = $('shadow');
const statusEl = $('status'), soundBtn = $('sound'), kbd = $('kbd'), again = $('again');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rad = (d) => d * Math.PI / 180;

// ---- geometry of the plate, in source pixels (2720 x 1530) -------------------
const SRC_W = 2720, SRC_H = 1530, BASE_X = 1300, BASE_Y = 740, BASE_R = 2680;
const HUB = { x: 1800, y: 1100 };
const ARM = 660, BAR = 245;          // hub → handle axis, half handle length
const VIDEO_END = 7.45;
const DETENTS = [0, 0.2, 0.4, 0.65];
const STAGES = ['OFFLINE', 'POWER ON', 'LIGHTS ON', 'CONVEYOR RUNNING', 'ARMS ONLINE'];
const SNAP = 0.86;

const S = {
  k: 1, ox: 0, oy: 0, portrait: false, a0: rad(-36), a1: rad(38),
  theta: rad(-36), vel: 0, target: rad(-36),
  grabbed: false, grabOffset: 0, floor: 0, stage: 0, done: false, ready: false,
  vt: 0, lastSeek: -1, keyHeld: false, idle: 0, t: 0, everGrabbed: false,
};

// ---- layout -------------------------------------------------------------------
function layout() {
  const vw = innerWidth, vh = innerHeight;
  S.portrait = vw / vh < 0.8;
  const cover = Math.max(vw / SRC_W, vh / SRC_H);
  S.k = Math.min(cover, (vw - 8) / 1478, (vh - 64) / 1185);
  S.ox = vw - BASE_R * S.k; S.oy = vh - SRC_H * S.k;
  leverEl.style.transform = `translate(${S.ox + BASE_X * S.k}px,${S.oy + BASE_Y * S.k}px) scale(${S.k})`;
  const want = S.portrait ? 'media/fab-m' : 'media/fab';
  if (bg.dataset.src !== want) { bg.dataset.src = want; scene.style.backgroundImage = `url(${want}.jpg)`; loadVideo(want + '.mp4'); }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(vw, vh, false);
  cam.left = 0; cam.right = vw; cam.top = vh; cam.bottom = 0; cam.updateProjectionMatrix();
  rig.position.set(S.ox + HUB.x * S.k, vh - (S.oy + HUB.y * S.k), 0);
  rig.scale.setScalar(S.k * 100);
}
const hubScreen = () => ({ x: S.ox + HUB.x * S.k, y: S.oy + HUB.y * S.k });

// ---- video (fetched whole, so scrubbing never waits on the network) -----------
let videoToken = 0;
async function loadVideo(url) {
  const token = ++videoToken; S.ready = false; scene.classList.remove('ready');
  try {
    const res = await fetch(url); const total = +res.headers.get('content-length') || 0;
    const reader = res.body.getReader(); const parts = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      parts.push(value); got += value.length;
      if (token === videoToken && total && !S.done) statusEl.textContent = `LINE 04 · LOADING ${Math.round(got / total * 100)}%`;
    }
    if (token !== videoToken) return;
    bg.src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
  } catch (e) { if (token !== videoToken) return; bg.src = url; }
  bg.addEventListener('loadeddata', () => {
    if (token !== videoToken) return;
    S.ready = true; scene.classList.add('ready'); S.lastSeek = -1; setStatus();
  }, { once: true });
  bg.load();
}

// ---- three: the lever arm -------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const world = new THREE.Scene();
const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -4000, 4000);
const rig = new THREE.Group(); world.add(rig);       // sits on the hub, 1 unit = 100 source px
const tilt = new THREE.Group(); rig.add(tilt);       // slight turn of the swing plane toward the aisle
tilt.rotation.set(rad(4), rad(-14), 0);
const arm = new THREE.Group(); tilt.add(arm);        // rotates about the hub axis

// lighting rig: warm window light from the right, cool spill from the aisle, amber lamp below
const sun = new THREE.DirectionalLight(0xffd2a0, 0); sun.position.set(6, 5, 3); world.add(sun);
const fill = new THREE.DirectionalLight(0x8fa6c4, 0.5); fill.position.set(-5, 2, 6); world.add(fill);
const lamp = new THREE.PointLight(0xff8a2a, 0, 0, 1.6); world.add(lamp);
world.add(new THREE.AmbientLight(0x3a4452, 0.5));

// reflections: a tiny room made of glowing panels, standing in for the hall
function makeEnv() {
  const room = new THREE.Scene();
  const panel = (color, strength, w, h, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); room.add(m);
  };
  room.background = new THREE.Color(0x05070a);
  panel(0xffe2b8, 9, 9, 7, [10, 3, -2], [0, 0, 0]);    // tall windows, right
  panel(0xffe2b8, 5, 5, 6, [8, 4, -9], [0, 0, 0]);     // windows receding
  panel(0x6f86a6, 2.2, 14, 8, [-10, 2, 2], [0, 0, 0]); // cool aisle, left
  panel(0xffb060, 6, 2.2, 2.2, [-1, 9, -1], [0, 0, 0]); // hanging lamp
  panel(0x2a2622, 1, 30, 30, [0, -6, 0], [0, 0, 0]);   // wet floor
  panel(0x8a7a66, 2.4, 12, 6, [0, 2, 12], [0, 0, 0]);  // hall behind the viewer
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(room, 0.04).texture; pm.dispose();
  return tex;
}
world.environment = makeEnv();

let armReady = false;
new GLTFLoader().load('media/arm.glb', (g) => {
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material; m.envMapIntensity = 1;
    if (m.map) { m.map.anisotropy = 8; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; }
    if (m.name === 'paint') { m.roughness = 0.46; m.metalness = 0.2; }
    if (m.name === 'steel') { m.roughness = 0.38; m.metalness = 0.9; m.color.setRGB(1.5, 1.42, 1.3); }
    if (m.name === 'dark') { m.roughness = 0.46; m.metalness = 0.9; m.color.setRGB(1.05, 0.98, 0.9); }
  });
  arm.add(g.scene); armReady = true;
});

// ---- sound (starts on the first touch) -----------------------------------------
let ac = null, hum = null, humGain = null, master = null, soundOn = false;
function audioInit() {
  if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = soundOn ? 0.9 : 0; master.connect(ac.destination);
  hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 48;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
  humGain = ac.createGain(); humGain.gain.value = 0; hum.connect(lp).connect(humGain).connect(master); hum.start();
}
function noise(dur, freq, q, gain, type = 'bandpass') {
  if (!ac || !soundOn) return;
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain(); g.gain.value = gain; src.connect(f).connect(g).connect(master); src.start();
}
function thud(freq, dur, gain) {
  if (!ac || !soundOn) return;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime); o.frequency.exponentialRampToValueAtTime(freq * 0.4, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(master); o.start(); o.stop(ac.currentTime + dur);
}
const click = () => { noise(0.05, 2600, 3, 0.5); thud(190, 0.09, 0.35); if (navigator.vibrate) navigator.vibrate(8); };
const clunk = () => { noise(0.35, 420, 0.8, 0.9, 'lowpass'); thud(70, 0.7, 0.9); if (navigator.vibrate) navigator.vibrate([18, 40, 30]); };
function setSound(on) {
  soundOn = on; soundBtn.setAttribute('aria-pressed', on); soundBtn.textContent = on ? 'SOUND ON' : 'SOUND OFF';
  if (on) { audioInit(); ac.resume(); } if (master) master.gain.setTargetAtTime(on ? 0.9 : 0, ac.currentTime, 0.05);
  try { localStorage.setItem('wcn-sound', on ? '1' : '0'); } catch (e) {}
}
soundBtn.addEventListener('click', () => setSound(!soundOn));
let wantSound = true; try { wantSound = localStorage.getItem('wcn-sound') !== '0'; } catch (e) {}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : (soundOn && ac.resume()); });

// ---- lever logic ----------------------------------------------------------------
const progress = () => clamp((S.theta - S.a0) / (S.a1 - S.a0), 0, 1);
const angleOf = (p) => S.a0 + p * (S.a1 - S.a0);
function setStatus() {
  statusEl.textContent = !S.ready ? statusEl.textContent : S.done ? 'RUNNING · 0 OPERATORS' : 'LINE 04 · ' + STAGES[S.stage];
}
function pointerAngle(e) { const h = hubScreen(); return Math.atan2(e.clientX - h.x, -(e.clientY - h.y)); }
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function overLever(e) {
  const h = hubScreen(), s = Math.sin(S.theta), c = Math.cos(S.theta), k = S.k;
  const hx = h.x + s * ARM * k, hy = h.y - c * ARM * k;                    // handle centre
  const bar = distSeg(e.clientX, e.clientY, hx - c * BAR * k, hy - s * BAR * k, hx + c * BAR * k, hy + s * BAR * k);
  const shaft = distSeg(e.clientX, e.clientY, h.x, h.y, hx, hy);
  const pad = e.pointerType === 'mouse' ? 6 : 22;
  return bar < 80 * k + pad || shaft < 50 * k + pad;
}
function grab(e) {
  if (S.done || !S.ready || !overLever(e)) return;
  e.preventDefault(); scene.setPointerCapture(e.pointerId);
  S.grabbed = true; S.grabOffset = pointerAngle(e) - S.theta; S.idle = 0;
  if (!S.everGrabbed) { S.everGrabbed = true; if (wantSound && !soundOn) setSound(true); }
  scene.classList.add('grabbed'); scene.style.cursor = 'grabbing'; noise(0.08, 900, 2, 0.25);
}
function drag(e) {
  if (!S.grabbed) { scene.style.cursor = !S.done && S.ready && overLever(e) ? 'grab' : ''; return; }
  let a = pointerAngle(e) - S.grabOffset; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
  S.target = clamp(a, angleOf(S.floor), S.a1);
}
function release() {
  if (!S.grabbed) return; S.grabbed = false; scene.style.cursor = '';
  if (!S.done) S.target = angleOf(S.floor);      // ratchet: falls back only to the last notch
}
scene.addEventListener('pointerdown', grab);
scene.addEventListener('pointermove', drag);
scene.addEventListener('pointerup', release);
scene.addEventListener('pointercancel', release);

// keyboard: hold Space or → to pull, release to let it settle on the notch
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' && e.code !== 'ArrowRight') return;
  if (document.activeElement && document.activeElement !== kbd && document.activeElement !== document.body) return;
  e.preventDefault(); if (S.done || !S.ready) return;
  if (!S.keyHeld) { S.keyHeld = true; scene.classList.add('grabbed'); if (!S.everGrabbed) { S.everGrabbed = true; if (wantSound && !soundOn) setSound(true); } }
});
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowRight') { S.keyHeld = false; if (!S.done) S.target = angleOf(S.floor); } });

function complete() {
  S.done = true; S.grabbed = false; S.keyHeld = false; S.target = S.a1; S.stage = 4;
  clunk(); setStatus(); scene.classList.add('done'); again.hidden = false; scene.style.cursor = '';
  try { sessionStorage.setItem('tlj-factory', 'done'); } catch (e) {}
}
again.addEventListener('click', () => {
  S.done = false; S.floor = 0; S.stage = 0; S.target = S.a0; scene.classList.remove('done', 'grabbed'); again.hidden = true; setStatus();
});

// ---- frame loop -------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; S.t += dt;
  if (S.keyHeld && !S.done) S.target = Math.min(S.a1, S.target + (S.a1 - S.a0) * dt / 3.2);

  // idle nudge: the handle shivers so it reads as the thing to grab
  let nudge = 0;
  if (S.ready && !S.done && !S.grabbed && !S.keyHeld && !reduce) {
    S.idle += dt; const ph = (S.idle % 4.2) - 2.6;
    if (ph > 0 && ph < 0.9) nudge = Math.sin(ph / 0.9 * Math.PI * 3) * rad(1.6) * (1 - ph / 0.9);
  }

  // heavy spring toward the target
  const stiff = S.done ? 90 : S.grabbed ? 210 : 60, damp = S.done ? 11 : S.grabbed ? 26 : 13;
  S.vel += ((S.target - S.theta) * stiff - S.vel * damp) * dt; S.theta += S.vel * dt;
  if (reduce) { S.theta = S.target; S.vel = 0; }

  const p = progress();
  if (!S.done) {
    let st = 0; for (let i = 0; i < DETENTS.length; i++) if (p >= DETENTS[i] + (i ? 0.005 : 0)) st = i;
    if (DETENTS[st] > S.floor) { S.floor = DETENTS[st]; click(); }
    if (st !== S.stage) { S.stage = st; setStatus(); }
    if (p >= SNAP) complete();
  }

  // the factory follows the lever
  const lit = smooth(0.2, 0.52, p), lampOn = S.ready && p > 0.03 ? 1 : 0;
  leverEl.style.setProperty('--lit', lit.toFixed(3));
  leverEl.style.setProperty('--lamp', (lampOn * (0.82 + 0.18 * Math.sin(S.t * 31) * (p < 0.2 ? 1 : 0.15))).toFixed(3));
  sun.intensity = 0.25 + 3.4 * lit; fill.intensity = 0.55 + 0.25 * lit; lamp.intensity = lampOn * 260;
  lamp.position.set(rig.position.x + 550 * S.k, rig.position.y + 60 * S.k, 140 * S.k);
  world.environmentIntensity = 0.3 + 0.95 * lit;
  if (humGain) humGain.gain.setTargetAtTime(0.02 + 0.2 * p, ac.currentTime, 0.1);
  if (hum) hum.frequency.setTargetAtTime(44 + 22 * p, ac.currentTime, 0.2);

  if (S.ready) {
    const goal = S.done && Math.abs(S.vt - VIDEO_END) < 1.4 || S.done && S.loop
      ? (S.loop = true, 6.3 + 1.1 * Math.sin((S.t - S.loopT0) * 0.8 + Math.PI / 2))
      : (S.loop = false, S.loopT0 = S.t, p * VIDEO_END);
    S.vt += (goal - S.vt) * Math.min(1, dt * (S.loop ? 6 : 9));
    if (!bg.seeking && Math.abs(S.vt - S.lastSeek) > 0.021) { S.lastSeek = S.vt; bg.currentTime = clamp(S.vt, 0, 7.9); }
  }

  shadow.style.transform = `rotate(${S.theta + nudge}rad)`;
  if (armReady) { arm.rotation.z = -(S.theta + nudge); renderer.render(world, cam); }
  requestAnimationFrame(frame);
}

addEventListener('resize', layout);
layout();
requestAnimationFrame(frame);
window.__fab = S;
