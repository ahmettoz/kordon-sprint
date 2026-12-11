// Açılış filmi: Saat Kulesi'nden denize uçan drone görüntüsü (yapay zekâ ile üretilmiş, temsilî).
// Kaydırmaya bağlı: kare dizisi (webp) önce seyrek, sonra tam yüklenir; kaydırınca kare değişir.
// WebGL içinde tam ekran çizilir; böylece dalış efekti (splash.js) görüntünün üstüne de uygulanır.
import * as THREE from '../../js/three.module.min.js';

export const FRAMES = 387;
// klipler: açılış (YZ) · dalış (YZ, 1.6 s sonrası) · ışık huzmeleri (Pexels) · bulanık su (Pexels) · temiz deniz (Pexels)
export const SEG = [0, 154, 212, 262, 332, 387];
const OPEN = 154;
export function createFilm(renderer, { phone = false } = {}) {
  const dir = phone ? 'fr/k/' : 'fr/d/', N = FRAMES;
  const imgs = new Array(N).fill(null);
  let loaded = 0, openLoaded = 0, firstOk = false, failed = false, want = 0, shown = -1;
  const mk = () => { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const tex = mk(), tex2 = mk();
  // yükleme sırası: 0, sonra kaba (her 16.) → ince; aynı anda en fazla 6 istek
  const order = [], seen = new Set();
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  let qi = 0, active = 0;
  const pump = () => {
    while (active < 6 && qi < order.length) {
      const i = order[qi++]; active++;
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { imgs[i] = im; loaded++; if (i < OPEN) openLoaded++; if (i === 0) firstOk = true; active--; pump(); }); };
      im.onerror = () => { if (i === 0) failed = true; loaded++; active--; pump(); };
      im.src = dir + String(i).padStart(3, '0') + '.webp';
    }
  };
  pump();

  const U = { uTex: { value: tex }, uTex2: { value: tex2 }, uMix: { value: 0 }, uScale: { value: new THREE.Vector2(1, 1) }, uShift: { value: new THREE.Vector2(0, 0) } };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D uTex,uTex2; uniform float uMix; uniform vec2 uScale,uShift; varying vec2 vU;
      void main(){ vec2 u=(vU-.5)*uScale+.5+uShift; gl_FragColor=mix(texture2D(uTex,u),texture2D(uTex2,u),uMix);
      #include <colorspace_fragment>
      }` })));
  let W = 1, H = 1;
  function resize(w, h) { W = w; H = h; }
  function fit(iw, ih, px, py) {
    const sa = W / H, ia = iw / ih;
    if (sa > ia) U.uScale.value.set(1, ia / sa); else U.uScale.value.set(sa / ia, 1);
    const sx = 1 - U.uScale.value.x, sy = 1 - U.uScale.value.y;
    U.uShift.value.set(px * Math.min(sx, .03), -py * Math.min(sy, .03));
  }
  // f: kare numarası (ondalıklı; iki komşu kare yumuşakça karışır)
  function seek(f) { want = Math.min(Math.max(f, 0), N - 1); }
  const segOf = i => { let k = 0; while (SEG[k + 1] <= i) k++; return k; };
  function nearest(i) { if (imgs[i]) return i; for (let d = 1; d < N; d++) { if (i - d >= 0 && imgs[i - d]) return i - d; if (i + d < N && imgs[i + d]) return i + d; } return -1; }
  function render(px = 0, py = 0) {
    const i0 = Math.floor(want), i = nearest(i0), j = i0 + 1, fr = want - i0;
    if (i >= 0 && i !== shown) { tex.image = imgs[i]; tex.needsUpdate = true; shown = i; }
    let mix = 0;
    if (i === i0 && fr > .02 && j < N && imgs[j] && segOf(j) === segOf(i0)) { if (tex2.image !== imgs[j]) { tex2.image = imgs[j]; tex2.needsUpdate = true; } mix = fr; }
    U.uMix.value = mix;
    if (i >= 0) fit(imgs[i].naturalWidth, imgs[i].naturalHeight, px, py);
    renderer.render(scene, cam);
  }
  return {
    render, resize, seek, N,
    get ok() { return !failed; }, get ready() { return firstOk; },
    get progress() { return openLoaded / OPEN; },
  };
}
