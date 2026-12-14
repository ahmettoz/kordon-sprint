// The Last Job · scene 01 · the factory floor ("dark stage").
// Everything on screen is real-time 3D: one lever under one spotlight, a hall that
// exists only as lines of light. The lever's angle is the only control.
import * as THREE from 'three';
import { GLTFLoader } from '/js/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from '/js/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/js/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/js/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '/js/jsm/postprocessing/OutputPass.js';

const $ = (id) => document.getElementById(id);
const sceneEl = $('scene'), canvas = $('gl');
const statusEl = $('status'), soundBtn = $('sound'), kbd = $('kbd'), again = $('again');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rad = (d) => d * Math.PI / 180;

const DETENTS = [0, 0.2, 0.4, 0.65];
const STAGES = ['OFFLINE', 'POWER ON', 'LIGHTS ON', 'CONVEYOR RUNNING', 'ARMS ONLINE'];
const SNAP = 0.86;
const COLD = 0xcfe0ff, RED = 0xff2a1a;

const S = {
  a0: rad(-36), a1: rad(38), theta: rad(-36), vel: 0, target: rad(-36),
  grabbed: false, grabOffset: 0, floor: 0, stage: 0, done: false, ready: false,
  keyHeld: false, idle: 0, t: 0, everGrabbed: false, doneT: 0, mx: 0, my: 0, portrait: false,
  hub: { x: 0, y: 0 }, grip: { x: 0, y: 0 }, ppm: 100,
};

// ---- renderer -----------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const world = new THREE.Scene(); world.background = new THREE.Color(0x000000);
world.fog = new THREE.FogExp2(0x020304, 0.05);
const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType }));
composer.addPass(new RenderPass(world, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.7, 0.8); composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---- stage: floor, spotlight ---------------------------------------------------
const LEVER = new THREE.Vector3(1.25, 0, 0.4);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.86, metalness: 0.0, transparent: true, opacity: 0.95 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; world.add(floor);
const mirror = new THREE.Group(); mirror.scale.y = -1; world.add(mirror);   // lights seen in the floor

const spot = new THREE.SpotLight(0xfff4e6, 80, 14, 0.3, 0.75, 1.3);
spot.position.set(LEVER.x + 0.5, 5.2, LEVER.z + 0.9); spot.target.position.set(LEVER.x, 0.5, LEVER.z);
spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.radius = 5;
world.add(spot, spot.target);
const amb = new THREE.HemisphereLight(0x9fb4d8, 0x000000, 0.02); world.add(amb);
const top = new THREE.DirectionalLight(0xbfd0f0, 0); top.position.set(0, 10, -6); world.add(top);

// the beam itself: a soft additive cone
const beam = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.4, 48, 1, true), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: { uA: { value: 0.05 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vH; void main(){ vH = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform float uA; varying vec3 vN; varying vec3 vV; varying float vH; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = f * smoothstep(0.0, 0.9, vH) * (0.25 + 0.75*vH) * uA; gl_FragColor = vec4(vec3(1.0,0.96,0.9)*a, a); }',
}));
beam.position.set(LEVER.x + 0.28, 2.7, LEVER.z + 0.5); beam.rotation.z = rad(5.5); beam.rotation.x = rad(-9); world.add(beam);

// ---- materials -----------------------------------------------------------------
const fillMat = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.55, metalness: 0.55 });
const rim = new THREE.DirectionalLight(0xaec4ee, 0.55); rim.position.set(1.5, 4, -40); world.add(rim);
const rim2 = new THREE.DirectionalLight(0xaec4ee, 0.18); rim2.position.set(-8, 6, -6); world.add(rim2);
const lineMat = (o) => new THREE.LineBasicMaterial({ color: COLD, transparent: true, opacity: o, depthWrite: false });
const L = { conv: lineMat(0.03), robot: lineMat(0.03), box: lineMat(0.03), part: lineMat(0) };
const redMat = new THREE.MeshBasicMaterial({ color: RED });
const offMat = new THREE.MeshBasicMaterial({ color: 0x120303 });
const rimMat = new THREE.ShaderMaterial({
  uniforms: { uA: { value: 0.5 } }, fog: false,
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float r = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.4); gl_FragColor = vec4(vec3(0.75,0.85,1.0)*r*uA + vec3(0.006), 1.0); }',
});
const edgeCache = new Map();
function outline(mesh, mat) {
  let g = edgeCache.get(mesh.geometry); if (!g) { g = new THREE.EdgesGeometry(mesh.geometry, 40); edgeCache.set(mesh.geometry, g); }
  const l = new THREE.LineSegments(g, mat); mesh.add(l); return l;
}

// ---- the hall ---------------------------------------------------------------------
const hall = new THREE.Group(); world.add(hall);
const robots = [], dots = [], strips = [], parts = [], sparks = [];
let leverBase = null, leverArm = null, worker = null;

function dot(parent, x, y, z, order) {
  const m = new THREE.Mesh(dotGeo, offMat); m.position.set(x, y, z); parent.add(m); dots.push({ m, order, ph: Math.random() * 6 }); return m;
}
const dotGeo = new THREE.SphereGeometry(0.045, 10, 8);

function buildHall(lib) {
  const lines = [{ x: -2.7, z0: -2, n: 11, side: -1 }, { x: 3.9, z0: -6, n: 10, side: 1 }];
  for (const ln of lines) {
    for (let i = 0; i < ln.n; i++) {
      const z = ln.z0 - i * 4;
      const c = lib.conveyor.clone(true); c.position.set(ln.x, 0, z); hall.add(c);
      c.traverse((o) => { if (o.isMesh) { o.material = fillMat; if (o.name.startsWith('conveyor_rollers')) return; outline(o, L.conv); } });
      // a robot on the outer side of the belt every module, an inner one every third
      const spots = [[ln.x + ln.side * 1.55, z + 0.6, ln.side]]; if (i % 3 === 1) spots.push([ln.x - ln.side * 1.5, z - 1.2, -ln.side]);
      for (const [rx, rz, face] of spots) {
        const r = lib.robot.clone(true); r.position.set(rx, 0, rz); r.rotation.y = face > 0 ? Math.PI / 2 : -Math.PI / 2; hall.add(r);
        const j = {}; r.traverse((o) => { if (o.isMesh) { o.material = fillMat; outline(o, L.robot); } if (o.name.startsWith('r_')) j[o.name.split('.')[0].replace(/_\d+$/, '')] = o; });
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); sp.position.set(0, 0.5, 0); sp.visible = false; (j.r_head || r).add(sp);
        robots.push({ r, j, ph: Math.random() * 6.28, sp, dist: -rz }); sparks.push(sp);
        dot(j.r_turret || r, 0.29, 0.3, 0.0, -rz);
      }
      if (i % 2 === 0) {
        const b = lib.cabinet.clone(true); b.position.set(ln.x + ln.side * 2.9, 0, z - 1.4); b.rotation.y = -ln.side * Math.PI / 2; hall.add(b);
        b.traverse((o) => { if (o.isMesh) { o.material = fillMat; outline(o, L.box); } });
        dot(b, 0.25, 1.55, -0.33, -z + 1); dot(b, 0.12, 1.55, -0.33, -z + 1.2);
      }
      const p = lib.part.clone(true); p.position.set(ln.x, 0.93, z); hall.add(p); p.traverse((o) => { if (o.isMesh) { o.material = fillMat; outline(o, L.part); } });
      p.visible = false; parts.push({ p, x: ln.x, z0: ln.z0 + 2, len: ln.n * 4, off: i * 4 });
    }
  }
  // overhead tubes, two rows over the aisle, receding
  const tubeGeo = new THREE.BoxGeometry(0.07, 0.04, 2.6), poolGeo = new THREE.PlaneGeometry(7, 7);
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(190,210,255,0.55)'); gr.addColorStop(1, 'rgba(190,210,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  for (let i = 0; i < 9; i++) for (const x of [-2.7, 3.9]) {
    const z = -3 - i * 5;
    const mat = new THREE.MeshBasicMaterial({ color: 0x05070a });
    const t = new THREE.Mesh(tubeGeo, mat); t.position.set(x, 5.6, z); hall.add(t);
    const tm = new THREE.Mesh(tubeGeo, mat); tm.position.copy(t.position); mirror.add(tm);
    const pool = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.012, z); hall.add(pool);
    strips.push({ mat, pool, order: i + (x > 0 ? 0.4 : 0), on: 0, ph: Math.random() * 10 });
  }
  // red dots also live in the floor
  for (const d of dots) { const wp = d.m.getWorldPosition(new THREE.Vector3()); const m2 = new THREE.Mesh(dotGeo, d.m.material); m2.position.copy(wp); mirror.add(m2); d.m2 = m2; }
  dots.sort((a, b) => a.order - b.order);
}

function buildWorker() {
  const g = new THREE.Group(); const cap = (r, h, x, y, z) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 4, 12), rimMat); m.position.set(x, y, z); g.add(m); return m; };
  cap(0.17, 0.42, 0, 1.2, 0); const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), rimMat); head.position.set(0, 1.66, 0); g.add(head);
  const capm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.05, 14), rimMat); capm.position.set(0, 1.74, 0); g.add(capm);
  const limb = (x, y, r, h) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 4, 10), rimMat); m.position.y = -h / 2 - r; p.add(m); g.add(p); return p; };
  g.userData = { legL: limb(-0.09, 0.92, 0.075, 0.72), legR: limb(0.09, 0.92, 0.075, 0.72), armL: limb(-0.24, 1.46, 0.055, 0.56), armR: limb(0.24, 1.46, 0.055, 0.56) };
  g.position.set(-0.3, 0, -21); g.rotation.y = Math.PI; world.add(g); return g;
}

new GLTFLoader().load('media/stage.glb', (g) => {
  const lib = {}; g.scene.updateMatrixWorld(true);
  for (const n of ['lever_base', 'robot', 'conveyor', 'cabinet', 'part']) { lib[n] = g.scene.getObjectByName(n); }
  for (const n of ['robot', 'conveyor', 'cabinet', 'part']) lib[n].position.set(0, 0, 0);
  // lever: its own lit materials, turned so the swing plane faces the lens
  leverBase = lib.lever_base; leverBase.position.copy(LEVER); world.add(leverBase);
  const iron = new THREE.MeshStandardMaterial({ color: 0x6a6d72, roughness: 0.6, metalness: 0.5 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xd9480a, roughness: 0.5, metalness: 0.0, emissive: 0x3a0e00, emissiveIntensity: 0.12 });
  leverBase.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.material = o.name.startsWith('lever_grip') ? orange : iron; if (o.name.startsWith('lever_arm')) leverArm = o; });
  buildHall(lib); worker = buildWorker();
  layout(); S.ready = true; sceneEl.classList.add('ready'); setStatus();
});

// ---- layout -------------------------------------------------------------------
const lookAt = new THREE.Vector3();
function layout() {
  const vw = innerWidth, vh = innerHeight; S.portrait = vw / vh < 0.8;
  const dpr = Math.min(devicePixelRatio || 1, vw * vh > 1.6e6 ? 1.5 : 2);
  renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); composer.setPixelRatio(dpr); composer.setSize(vw, vh);
  cam.aspect = vw / vh;
  if (S.portrait) { cam.fov = 50; S.camBase = new THREE.Vector3(1.5, 1.0, 5.8); lookAt.set(1.35, 1.3, -6); }
  else { const narrow = clamp((1.78 - vw / vh) / 0.9, 0, 1); cam.fov = 40 + narrow * 8; S.camBase = new THREE.Vector3(-0.2 + narrow * 0.7, 0.72, 3.9 + narrow * 0.5); lookAt.set(0.55 + narrow * 0.3, 0.95, -6); }
  cam.updateProjectionMatrix(); cam.position.copy(S.camBase); cam.lookAt(lookAt);
  if (leverBase) { leverBase.rotation.y = Math.atan2(cam.position.x - LEVER.x, cam.position.z - LEVER.z); }
}
const v3 = new THREE.Vector3();
function toScreen(v) { v.project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
function trackLever() {
  if (!leverArm) return;
  S.hub = toScreen(leverArm.localToWorld(v3.set(0, 0, 0.235)));
  S.grip = toScreen(leverArm.localToWorld(v3.set(0, 1.12, 0.235)));
  S.ppm = Math.hypot(S.grip.x - S.hub.x, S.grip.y - S.hub.y) / 1.12;
}

// ---- sound (starts on the first touch) -----------------------------------------
let ac = null, hum = null, humGain = null, master = null, soundOn = false;
function audioInit() {
  if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = soundOn ? 0.9 : 0; master.connect(ac.destination);
  hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 48;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170;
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
const tink = () => noise(0.12, 5200, 9, 0.16);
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
function setStatus() { if (S.ready) statusEl.textContent = S.done ? 'RUNNING · 0 OPERATORS' : 'LINE 04 · ' + STAGES[S.stage]; }
const pointerAngle = (e) => Math.atan2(e.clientX - S.hub.x, -(e.clientY - S.hub.y));
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function overLever(e) {
  const k = S.ppm, c = Math.cos(S.theta), s = Math.sin(S.theta), pad = e.pointerType === 'mouse' ? 8 : 24;
  const bar = distSeg(e.clientX, e.clientY, S.grip.x - c * 0.24 * k, S.grip.y - s * 0.24 * k, S.grip.x + c * 0.24 * k, S.grip.y + s * 0.24 * k);
  return bar < 0.08 * k + pad || distSeg(e.clientX, e.clientY, S.hub.x, S.hub.y, S.grip.x, S.grip.y) < 0.06 * k + pad;
}
function firstTouch() { if (!S.everGrabbed) { S.everGrabbed = true; if (wantSound && !soundOn) setSound(true); } }
function grab(e) {
  if (S.done || !S.ready || !overLever(e)) return;
  e.preventDefault(); sceneEl.setPointerCapture(e.pointerId);
  S.grabbed = true; S.grabOffset = pointerAngle(e) - S.theta; S.idle = 0; firstTouch();
  sceneEl.classList.add('grabbed'); sceneEl.style.cursor = 'grabbing'; noise(0.08, 900, 2, 0.25);
}
function drag(e) {
  S.mx = e.clientX / innerWidth - 0.5; S.my = e.clientY / innerHeight - 0.5;
  if (!S.grabbed) { sceneEl.style.cursor = !S.done && S.ready && overLever(e) ? 'grab' : ''; return; }
  let a = pointerAngle(e) - S.grabOffset; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
  S.target = clamp(a, angleOf(S.floor), S.a1);
}
function release() { if (!S.grabbed) return; S.grabbed = false; sceneEl.style.cursor = ''; if (!S.done) S.target = angleOf(S.floor); }
sceneEl.addEventListener('pointerdown', grab);
sceneEl.addEventListener('pointermove', drag);
sceneEl.addEventListener('pointerup', release);
sceneEl.addEventListener('pointercancel', release);
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' && e.code !== 'ArrowRight') return;
  if (document.activeElement && document.activeElement !== kbd && document.activeElement !== document.body) return;
  e.preventDefault(); if (S.done || !S.ready) return;
  if (!S.keyHeld) { S.keyHeld = true; sceneEl.classList.add('grabbed'); firstTouch(); }
});
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowRight') { S.keyHeld = false; if (!S.done) S.target = angleOf(S.floor); } });
function complete() {
  S.done = true; S.grabbed = false; S.keyHeld = false; S.target = S.a1; S.stage = 4; S.doneT = S.t;
  clunk(); setStatus(); sceneEl.classList.add('done'); again.hidden = false; sceneEl.style.cursor = '';
}
again.addEventListener('click', () => {
  S.done = false; S.floor = 0; S.stage = 0; S.target = S.a0; sceneEl.classList.remove('done', 'grabbed'); again.hidden = true; setStatus();
  if (worker) { worker.position.set(-0.3, 0, -21); worker.visible = true; }
});

// ---- frame loop -------------------------------------------------------------------
let last = performance.now(), litCount = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; S.t += dt;
  if (S.keyHeld && !S.done) S.target = Math.min(S.a1, S.target + (S.a1 - S.a0) * dt / 3.2);
  let nudge = 0;
  if (S.ready && !S.done && !S.grabbed && !S.keyHeld && !reduce) {
    S.idle += dt; const ph = (S.idle % 4.2) - 2.6;
    if (ph > 0 && ph < 0.9) nudge = Math.sin(ph / 0.9 * Math.PI * 3) * rad(1.6) * (1 - ph / 0.9);
  }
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

  if (S.ready) {
    // 0–20 %: indicator dots wake, nearest first
    const nDots = Math.round(smooth(0.02, 0.2, p) * dots.length);
    dots.forEach((d, i) => { const on = i < nDots && (p > 0.25 || Math.sin(S.t * 5 + d.ph) > -0.55); const m = on ? redMat : offMat; if (d.m.material !== m) { d.m.material = m; if (d.m2) d.m2.material = m; } });
    // 20–40 %: tubes strike on down the hall
    const want = smooth(0.2, 0.4, p) * (strips.length / 2 + 0.6); let lit = 0;
    for (const s of strips) {
      const goal = s.order < want ? 1 : 0; if (goal && s.on === 0) tink();
      s.on += (goal - s.on) * Math.min(1, dt * 7); if (s.on < 0.004) s.on = 0;
      const flick = s.on > 0.02 && s.on < 0.97 ? (Math.sin(S.t * 70 + s.ph) > 0 ? 1 : 0.25) : 1;
      const v = s.on * flick; s.mat.color.setRGB(0.02 + v * 2.2, 0.03 + v * 2.5, 0.04 + v * 3.0); s.pool.material.opacity = v * 0.5; lit += s.on;
    }
    litCount = lit / strips.length;
    amb.intensity = 0.02 + litCount * 0.9; top.intensity = litCount * 1.1; rim.intensity = 0.55 + litCount * 0.9;
    // 40–65 %: the belt moves; 65–86 %: the arms
    const conv = smooth(0.4, 0.62, p), arms = smooth(0.65, 0.86, p);
    L.conv.opacity = 0.03 + 0.06 * litCount + 0.22 * conv; L.box.opacity = 0.03 + 0.12 * litCount;
    L.robot.opacity = 0.03 + 0.07 * litCount + 0.3 * arms; L.part.opacity = conv * 0.5;
    S.belt = (S.belt || 0) + dt * conv * 1.3;
    for (const q of parts) { q.p.visible = conv > 0.01; const u = ((q.off + S.belt) % q.len + q.len) % q.len; q.p.position.z = q.z0 - q.len + u; }
    for (const r of robots) {
      const a = arms, t = S.t * 0.9 + r.ph;
      if (r.j.r_turret) r.j.r_turret.rotation.y = a * 0.7 * Math.sin(t * 0.7);
      if (r.j.r_upper) r.j.r_upper.rotation.x = 0.5 + a * 0.35 * Math.sin(t);
      if (r.j.r_fore) r.j.r_fore.rotation.x = 1.25 + a * 0.5 * Math.sin(t * 1.3 + 1);
      if (r.j.r_head) r.j.r_head.rotation.x = 0.5 + a * 0.4 * Math.sin(t * 1.7);
      r.sp.visible = a > 0.5 && Math.sin(t * 1.3 + 1) < -0.75 && Math.random() > 0.35;
    }
    // the last human in the room: stands until the line runs without them, then leaves
    if (worker) {
      const u = worker.userData; let sw = 0;
      if (S.done) { worker.position.z -= dt * 1.15; sw = Math.sin(S.t * 5.2) * 0.5; if (worker.position.z < -60) worker.visible = false; }
      u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw * 0.6; u.armR.rotation.x = sw * 0.6;
      rimMat.uniforms.uA.value = 0.22 + litCount * 0.75;
    }
    beam.material.uniforms.uA.value = 0.075 - litCount * 0.03;
    if (humGain) humGain.gain.setTargetAtTime(0.015 + 0.2 * p, ac.currentTime, 0.1);
    if (hum) hum.frequency.setTargetAtTime(44 + 22 * p, ac.currentTime, 0.2);

    // the camera breathes a little with the pointer: it is a room, not a picture
    const px = reduce || S.grabbed ? 0 : S.mx, py = reduce || S.grabbed ? 0 : S.my;
    cam.position.x += (S.camBase.x + px * 0.22 - cam.position.x) * Math.min(1, dt * 3);
    cam.position.y += (S.camBase.y - py * 0.1 - cam.position.y) * Math.min(1, dt * 3);
    cam.lookAt(lookAt);
    if (leverArm) leverArm.rotation.z = -(S.theta + nudge);
    world.updateMatrixWorld(); trackLever();
    composer.render();
  }
  requestAnimationFrame(frame);
}
addEventListener('resize', layout);
layout(); requestAnimationFrame(frame);
window.__fab = S;
