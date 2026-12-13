// The world: one city at night, one AI core above it. Everything is code (no images).
// update(t, choice) drives camera, light and the core through 2026 → 2050.
import * as THREE from '../js/three.module.min.js';
import { EffectComposer } from '../js/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../js/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../js/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../js/jsm/postprocessing/OutputPass.js';
import { GLTFLoader } from '../js/jsm/loaders/GLTFLoader.js';

const C = (h) => new THREE.Color(h);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

// ---- eras: 0=2026 night, 1=2032 dawn, 2=2040 haze, 3w=2050 sunrise (with), 3f=2050 overcast (for)
const ERA = [
  { top: C('#030304'), hor: C('#140c07'), fac: C('#0b0b0d'), win: C('#ffc276'), lit: 0.30, core: C('#ffb547'), coreR: 0.55, thr: 0.0, fogD: 0.018, bloom: 1.05, exp: 1.0 },
  { top: C('#06080b'), hor: C('#3b1f12'), fac: C('#0d0d10'), win: C('#ffcf8f'), lit: 0.55, core: C('#ffb547'), coreR: 2.6, thr: 0.9, fogD: 0.020, bloom: 1.0, exp: 1.05 },
  { top: C('#1c1d21'), hor: C('#5a5148'), fac: C('#18181b'), win: C('#ffe2b8'), lit: 0.65, core: C('#ffc56e'), coreR: 6.5, thr: 1.0, fogD: 0.024, bloom: 0.75, exp: 1.0 },
];
const END = {
  with: { top: C('#241a26'), hor: C('#d9784a'), fac: C('#100d12'), win: C('#ffcf8f'), lit: 0.75, core: C('#ffb547'), coreR: 1.2, thr: 0.0, fogD: 0.016, bloom: 1.1, exp: 1.05 },
  for: { top: C('#3a3e44'), hor: C('#8c9096'), fac: C('#26282c'), win: C('#eef4ff'), lit: 1.0, core: C('#f2f6ff'), coreR: 8, thr: 0.35, fogD: 0.026, bloom: 0.45, exp: 0.95 },
};
// camera keys: [pos, look]
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CAM = [
  [V(0.35, 1.3, 9.4), V(0.05, 2.15, 0)],    // 0.0  behind someone, facing a tiny light
  [V(4.5, 4.2, 14), V(0, 4.5, 0)],        // 0.5  pull back: the city wakes
  [V(1.0, 0.9, 10.2), V(0, 8.2, 0)],       // 1.0  street level, looking up past them
  [V(-22, 9, 20), V(0, 7, 0)],            // 1.5  arc around
  [V(-30, 36, 30), V(0, 5, 0)],           // 2.0  aerial, the core is huge
];
const CAM_END = {
  with: [[V(-8, 12, 30), V(0, 6, 0)], [V(0.7, 1.3, 9.6), V(-1.5, 4.0, -10)]],
  for: [[V(-14, 30, 26), V(0, 6, 0)], [V(-26, 40, 34), V(0, 8, 0)]],
};
function catmull(p0, p1, p2, p3, t, out) {
  const t2 = t * t, t3 = t2 * t;
  return out.set(0, 0, 0)
    .addScaledVector(p0, -0.5 * t3 + t2 - 0.5 * t)
    .addScaledVector(p1, 1.5 * t3 - 2.5 * t2 + 1)
    .addScaledVector(p2, -1.5 * t3 + 2 * t2 + 0.5 * t)
    .addScaledVector(p3, 0.5 * t3 - 0.5 * t2);
}

export function createWorld(canvas, { phone = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(phone ? 62 : 46, 1, 0.1, 400);
  const fog = { color: new THREE.Color(), density: 0.02 };
  const U = { uTime: { value: 0 }, uFogColor: { value: fog.color }, uFogD: { value: 0.02 } };

  // ---------------- sky ----------------
  const skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uTop,uHor; uniform float uSun; varying vec3 vD;
      void main(){ float y = vD.y; vec3 c = mix(uHor, uTop, smoothstep(-0.02, 0.45, y));
        c = mix(c, uHor*0.6, smoothstep(0.0,-0.3,y));
        vec3 sd = normalize(vec3(-0.35,0.06,-1.)); float s = max(dot(vD, sd), 0.);
        c += uSun * (pow(s, 180.)*vec3(1.6,1.1,.6) + pow(s, 8.)*vec3(.5,.25,.1));
        gl_FragColor = vec4(c,1.); }`,
  }));
  scene.add(sky);

  // ---------------- city (modelled in Blender: city.glb) ----------------
  const bMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({
      uFac: { value: new THREE.Color() }, uWin: { value: new THREE.Color() }, uLit: { value: 0 }, uWave: { value: 0 },
      uWarm: { value: 0 }, uUni: { value: 0 }, uHor: skyU.uHor,
    }, U),
    vertexShader: `attribute vec4 color; varying vec3 vW; varying vec3 vN; varying float vS; varying float vDist; varying float vH; varying float vK; varying float vDepth;
      void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
        vS = color.r; vDist = length(w.xz); vH = color.b*40.; vK = color.a; vec4 mv = viewMatrix*w; vDepth = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uFac,uWin,uFogColor,uHor; uniform float uLit,uWave,uTime,uFogD,uWarm,uUni;
      varying vec3 vW; varying vec3 vN; varying float vS; varying float vDist; varying float vH; varying float vK; varying float vDepth;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){
        vec3 n = normalize(vN); vec3 col = uFac;
        float up = step(0.5, n.y);
        float side = 1. - up;
        float g = clamp(vW.y / max(vH,1.), 0., 1.);
        col *= 0.45 + 0.9*g;
        // sky light on the walls, stronger on walls that face the horizon glow
        col += uHor * 0.11 * side * (0.25 + 0.75*g) * (0.55 + 0.45*abs(n.z));
        float u = abs(n.x) > 0.5 ? vW.z : vW.x;
        vec2 cell = vec2(floor(u*2.8), floor(vW.y*2.3));
        vec2 f = vec2(fract(u*2.8), fract(vW.y*2.3));
        vec2 fw = fwidth(vec2(u*2.8, vW.y*2.3)) * 1.2;
        vec2 wx = smoothstep(.2-fw, .2+fw, f) * (1. - smoothstep(vec2(.8,.74)-fw, vec2(.8,.74)+fw, f));
        float winSharp = wx.x * smoothstep(.26-fw.y, .26+fw.y, f.y);
        float far = smoothstep(0.25, 0.6, max(fw.x, fw.y));       // too small to draw: use the average
        float win = mix(winSharp, 0.22, far) * side * step(0.4, vW.y) * (1.-vK);
        float r = h21(cell + vS*91.7);
        float wave = smoothstep(uWave, uWave-6., vDist);
        float on = step(r, mix(uLit, 1., uUni)) * wave;
        float flick = 0.8 + 0.2*sin(uTime*0.7 + r*40.);
        vec3 wc = uWin * (0.35 + 0.65*r*r) * mix(flick, 1., uUni);
        vec3 tint = mix(vec3(1.), mix(vec3(1.,.55,.4), vec3(.75,1.,.9), step(.5, fract(r*7.))), uWarm * step(.55, fract(r*13.)));
        col += win * on * wc * tint * mix(0.85, 0.6, uUni);
        col += win * (1.-on) * uHor * 0.05;
        float front = exp(-pow((vDist - uWave)*0.5, 2.)) * step(0.01, uWave) * step(uWave, 70.);
        col += front * vec3(1.,.62,.25) * 0.6 * side;
        col = mix(col, uFac*1.3 + uHor*0.12, up);
        float fogF = 1. - exp(-pow(uFogD*vDepth, 2.));
        col = mix(col, uFogColor, clamp(fogF,0.,1.));
        gl_FragColor = vec4(col,1.);
      }`,
  });
  // the one human: always seen from behind, a dark silhouette with a rim of the core's light
  const figU = Object.assign({ uRim: { value: new THREE.Color() }, uFac: bMat.uniforms.uFac }, U);
  const figMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    uniforms: figU,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vDepth; void main(){ vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); vec4 mv = viewMatrix*w; vDepth = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uRim,uFac,uFogColor; uniform float uFogD; varying vec3 vN; varying vec3 vV; varying float vDepth;
      void main(){ float fr = pow(1. - max(dot(normalize(vN), vV), 0.), 3.); vec3 L = normalize(vec3(0., 9., -5.6)); float k = max(dot(normalize(vN), L), 0.);
        vec3 col = uFac*0.12 + uRim * (pow(fr,1.6)*0.45 + k*0.04);
        float fogF = 1. - exp(-pow(uFogD*vDepth, 2.)); col = mix(col, uFogColor, clamp(fogF,0.,1.)*0.6);
        gl_FragColor = vec4(col,1.); }`,
  });
  let roofs = [];
  const ready = (async () => {
    const sfx = phone ? '-m' : '';
    const [gltf, rj] = await Promise.all([
      new GLTFLoader().loadAsync(`city${sfx}.glb`),
      fetch(`city${sfx}-roofs.json`).then((r) => r.json()),
    ]);
    roofs = rj;
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.material = o.name.startsWith('city') || o.geometry.getAttribute('color') ? bMat : figMat;
    });
    scene.add(gltf.scene);
    buildCoreAndThreads();
  })();
  // ---------------- ground ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShaderMaterial({
    uniforms: Object.assign({ uWave: bMat.uniforms.uWave, uFac: bMat.uniforms.uFac, uGrid: { value: 0 } }, U),
    vertexShader: `varying vec3 vW; varying float vDepth; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix*w; vDepth = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uFac,uFogColor; uniform float uWave,uFogD,uGrid,uTime; varying vec3 vW; varying float vDepth;
      void main(){ float d = length(vW.xz); vec3 col = uFac*0.55;
        vec2 g = abs(fract(vW.xz/2.15 - .5) - .5) * 2.15; float line = 1. - smoothstep(0., .04, min(g.x,g.y));
        col += line * vec3(1.,.7,.4) * 0.05 * uGrid * smoothstep(60., 0., d);
        float ring = exp(-pow((d - uWave)*0.9, 2.)) * step(0.01,uWave) * step(uWave, 70.);
        col += ring * vec3(1.,.6,.25) * 2.2;
        col += vec3(1.,.66,.3) * 0.35 * exp(-d*0.35) * uGrid;   // pool of light under the core
        float fogF = 1. - exp(-pow(uFogD*vDepth, 2.)); col = mix(col, uFogColor, clamp(fogF,0.,1.));
        gl_FragColor = vec4(col,1.); }`,
  }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  let core, heart, halo, threads, coreU, thrU;
  function buildCoreAndThreads() {
  // ---------------- the AI core: a breathing sphere of light ----------------
  const PN = phone ? 2600 : 5200;
  const dir = new Float32Array(PN * 3), tgt = new Float32Array(PN * 3), pr = new Float32Array(PN);
  const lit = roofs.filter((r) => r[3] < 40);
  for (let i = 0; i < PN; i++) {
    const y = 1 - (i / (PN - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
    dir[i * 3] = Math.cos(th) * rr; dir[i * 3 + 1] = y; dir[i * 3 + 2] = Math.sin(th) * rr;
    pr[i] = rnd();
    const R = lit[Math.floor(rnd() * lit.length)];        // "with": each spark settles near a home
    tgt[i * 3] = R[0] + (rnd() - .5) * 2.4; tgt[i * 3 + 1] = R[1] + 0.4 + rnd() * 2.2; tgt[i * 3 + 2] = R[2] + (rnd() - .5) * 2.4;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(dir, 3));
  pg.setAttribute('aTgt', new THREE.BufferAttribute(tgt, 3));
  pg.setAttribute('aR', new THREE.BufferAttribute(pr, 1));
  coreU = Object.assign({ uR: { value: 1 }, uCol: { value: new THREE.Color() }, uScat: { value: 0 }, uOrder: { value: 0 }, uSize: { value: phone ? 2.6 : 3.2 }, uPix: { value: 1 }, uY: { value: 9 } }, U);
  core = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: coreU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aTgt; attribute float aR; uniform float uR,uTime,uScat,uOrder,uSize,uPix,uY; varying float vA;
      void main(){
        float br = sin(uTime*0.9 + aR*6.283)*0.5+0.5;
        float wob = (1.-uOrder) * (0.10*sin(uTime*0.6 + aR*20. + position.y*3.) + 0.06*br);
        vec3 p = position * uR * (1. + wob) + vec3(0., uY, 0.);
        float k = smoothstep(aR*0.6, aR*0.6+0.4, uScat);
        vec3 drift = vec3(sin(uTime*0.5+aR*30.), sin(uTime*0.7+aR*17.)*0.6, cos(uTime*0.4+aR*23.))*0.35;
        p = mix(p, aTgt + drift, k);
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_PointSize = uSize * uPix * (0.6 + 0.8*aR) * (18. / -mv.z) * mix(1., 0.8, uOrder);
        vA = mix(0.35 + 0.65*br, 1., uOrder) * (1. - 0.25*k);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ vec2 c = gl_PointCoord-.5; float d = length(c); float a = smoothstep(.5,.0,d); gl_FragColor = vec4(uCol * a * vA, 1.); }`,
  }));
  core.frustumCulled = false; scene.add(core);
  heart = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true }));
  scene.add(heart);
  // a round halo so the glow reads as a soft sphere of light, not a square bloom
  const hc = document.createElement('canvas'); hc.width = hc.height = 128;
  const hx = hc.getContext('2d'); const gr = hx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.45)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  hx.fillStyle = gr; hx.fillRect(0, 0, 128, 128);
  halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  scene.add(halo);

  // ---------------- threads: light running from the core to the city ----------------
  const TN = phone ? 140 : 260, SEG = 28;
  const tp = new Float32Array(TN * SEG * 2 * 3), tt = new Float32Array(TN * SEG * 2), ts = new Float32Array(TN * SEG * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), tmp = new THREE.Vector3();
  const bez = (t, o) => o.set(0, 0, 0).addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(b, t * t);
  let o = 0;
  for (let i = 0; i < TN; i++) {
    const R = roofs[Math.floor(rnd() * roofs.length)];
    a.set(0, 9, 0); b.set(R[0], R[1], R[2]);
    c.set(R[0] * 0.35, 9 + 6 + rnd() * 8, R[2] * 0.35);
    const sd = rnd();
    for (let s = 0; s < SEG; s++) {
      for (const e of [s, s + 1]) {
        const t = e / SEG; bez(t, tmp);
        tp[o * 3] = tmp.x; tp[o * 3 + 1] = tmp.y; tp[o * 3 + 2] = tmp.z; tt[o] = t; ts[o] = sd; o++;
      }
    }
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  tg.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
  tg.setAttribute('aS', new THREE.BufferAttribute(ts, 1));
  thrU = Object.assign({ uOp: { value: 0 }, uCol: coreU.uCol, uOrder: coreU.uOrder }, U);
  threads = new THREE.LineSegments(tg, new THREE.ShaderMaterial({
    uniforms: thrU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aT; attribute float aS; varying float vT; varying float vS; void main(){ vT = aT; vS = aS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uOp,uTime,uOrder; uniform vec3 uCol; varying float vT; varying float vS;
      void main(){ float head = fract(vS*3.1 - uTime*mix(0.22, 0.6, uOrder));
        float p = exp(-pow((vT - head)*mix(14., 3., uOrder), 2.));
        float a = uOp * (0.06 + 0.9*p) * smoothstep(1., .85, vT) * (0.5 + 0.5*step(vS, mix(.55, 1., uOrder)));
        gl_FragColor = vec4(uCol * a, 1.); }`,
  }));
  threads.frustumCulled = false; scene.add(threads);

  }
  // ---------------- post ----------------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.32, 0.5);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize(w, h) {
    renderer.setSize(w, h, false); composer.setSize(w, h);
    const pr = renderer.getPixelRatio();
    bloom.resolution.set(w * pr * 0.5, h * pr * 0.5);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 64 : 46;
    // wide screens: the copy sits on the left, so frame the world a little to the right
    if (w / h > 1.2) camera.setViewOffset(w, h, -w * 0.11, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if (coreU) coreU.uPix.value = pr * (h / 900);
  }

  // ---------------- per-frame ----------------
  const P = { top: new THREE.Color(), hor: new THREE.Color(), fac: new THREE.Color(), win: new THREE.Color(), core: new THREE.Color() };
  const ec = new THREE.Color();
  function mixEra(A, B, k) {
    for (const key of ['top', 'hor', 'fac', 'win', 'core']) P[key].copy(A[key]).lerp(B[key], k);
    for (const key of ['lit', 'coreR', 'thr', 'fogD', 'bloom', 'exp']) P[key] = lerp(A[key], B[key], k);
  }
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(), lp = new THREE.Vector3(), ll = new THREE.Vector3();
  let wave = 0, burstAt = -1;

  function camAt(t, choice) {
    const keys = CAM.slice();
    if (choice) keys.push(...CAM_END[choice]);
    // key i sits at t = i*0.5
    const pts = keys.map((k) => k[0]), lks = keys.map((k) => k[1]);
    const maxI = pts.length - 1;
    const x = Math.min(t * 2, maxI);
    const i = Math.min(maxI - 1, Math.floor(x)), f = smooth(x - i);
    const g = (arr, j) => arr[Math.max(0, Math.min(maxI, j))];
    catmull(g(pts, i - 1), g(pts, i), g(pts, i + 1), g(pts, i + 2), f, camP);
    catmull(g(lks, i - 1), g(lks, i), g(lks, i + 1), g(lks, i + 2), f, camL);
  }

  function update(t, choice, now, mx, my, started) {
    const time = now / 1000; U.uTime.value = time;
    // era mix
    if (t <= 2) { const i = Math.min(1, Math.floor(t)); mixEra(ERA[i], ERA[i + 1], smooth(t - i)); }
    else mixEra(ERA[2], END[choice || 'with'], smooth(t - 2));
    // before the hold: a single light in the dark
    const pre = started ? 0 : 1;
    skyU.uTop.value.copy(P.top); skyU.uHor.value.copy(P.hor).multiplyScalar(1 - pre * 0.85);
    skyU.uSun.value = choice === 'with' ? smooth((t - 2.2) / 0.8) : 0;
    fog.color.copy(P.hor).multiplyScalar(1 - pre * 0.85); U.uFogD.value = P.fogD;
    bMat.uniforms.uFac.value.copy(P.fac); bMat.uniforms.uWin.value.copy(P.win);
    bMat.uniforms.uLit.value = P.lit;
    bMat.uniforms.uWarm.value = choice === 'with' ? smooth((t - 2) / 1) : 0;
    bMat.uniforms.uUni.value = choice === 'for' ? smooth((t - 2.1) / 0.8) : 0;
    ground.material.uniforms.uGrid.value = started ? 1 : 0;

    // the wave of light that spreads when you begin
    if (started && burstAt < 0) burstAt = time;
    wave = burstAt < 0 ? 0 : Math.min(120, Math.pow(time - burstAt, 1.35) * 16);
    bMat.uniforms.uWave.value = wave;

    if (!core) return;
    figU.uRim.value.copy(P.core).multiplyScalar(started ? 1.2 : 0.8);
    // core
    const scat = choice === 'with' ? smooth((t - 2.15) / 0.75) : 0;
    const order = choice === 'for' ? smooth((t - 2.1) / 0.8) : 0;
    const birth = started ? 1 : 0.55 + 0.08 * Math.sin(time * 1.6);
    coreU.uR.value = P.coreR * birth; coreU.uScat.value = scat; coreU.uOrder.value = order;
    coreU.uY.value = lerp(lerp(2.7, 9, smooth(t / 1.0)), 16, order);
    coreU.uCol.value.copy(P.core);
    heart.position.set(0, coreU.uY.value, 0);
    const hs = (0.22 + P.coreR * 0.16) * (1 - scat) * (started ? 1 : 0.9 + 0.1 * Math.sin(time * 1.6));
    heart.scale.setScalar(Math.max(0.001, hs * (1 - order * 0.6)));
    heart.material.color.copy(P.core).multiplyScalar(started ? 1.4 : 0.75);
    halo.position.copy(heart.position); halo.scale.setScalar(Math.max(0.001, hs * (started ? 9 : 14)));
    halo.material.color.copy(P.core).multiplyScalar(0.55 * (1 - order * 0.8));
    heart.material.opacity = 1 - order * 0.7;
    threads.position.y = coreU.uY.value - 9;
    thrU.uOp.value = P.thr * (started ? 1 : 0) * smooth((t - 0.45) / 0.4);

    // camera + gentle parallax
    camAt(t, choice);
    if (!started) { camP.copy(CAM[0][0]); camL.copy(CAM[0][1]); }
    lp.copy(camP); ll.copy(camL);
    const par = 0.9 + camP.distanceTo(camL) * 0.03;
    lp.x += mx * par; lp.y -= my * par * 0.6;
    camera.position.copy(lp); camera.lookAt(ll);

    bloom.strength = P.bloom * (started ? 1 : 0.45);
    renderer.toneMappingExposure = P.exp;
    composer.render();
  }

  return { resize, update, renderer, ready };
}
