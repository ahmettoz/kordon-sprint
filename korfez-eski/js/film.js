// Açılış filmi: Saat Kulesi'nden denize uçan drone görüntüsü (yapay zekâ ile üretilmiş, temsilî).
// Kaydırmaya bağlı: kare dizisi (webp) önce seyrek, sonra tam yüklenir; kaydırınca kare değişir.
// WebGL içinde tam ekran çizilir; böylece dalış efekti (splash.js) görüntünün üstüne de uygulanır.
import * as THREE from '../../js/three.module.min.js';

export const FRAMES = 217;   // 0–153 açılış uçuşu, 154–216 balıklama dalış klibi (ikisi de yapay zekâ ile üretildi, temsilî)
export const OPEN = 154;
export function createFilm(renderer, { phone = false } = {}) {
  const dir = phone ? 'fr/k/' : 'fr/d/', N = FRAMES;
  const imgs = new Array(N).fill(null);
  let loaded = 0, firstOk = false, failed = false, want = 0, shown = -1;
  const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  // yükleme sırası: 0, sonra kaba (her 16.) → ince; aynı anda en fazla 6 istek
  const order = [], seen = new Set();
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  let qi = 0, active = 0;
  const pump = () => {
    while (active < 6 && qi < order.length) {
      const i = order[qi++]; active++;
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { imgs[i] = im; loaded++; if (i === 0) firstOk = true; active--; pump(); }); };
      im.onerror = () => { if (i === 0) failed = true; loaded++; active--; pump(); };
      im.src = dir + String(i).padStart(3, '0') + '.webp';
    }
  };
  pump();

  const U = { uTex: { value: tex }, uScale: { value: new THREE.Vector2(1, 1) }, uShift: { value: new THREE.Vector2(0, 0) }, uDive: { value: 0 }, uA: { value: 1 } };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, transparent: true,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D uTex; uniform vec2 uScale,uShift; uniform float uDive,uA; varying vec2 vU;
      // balıklama: kamera burnunu suya çevirir (ufuk yukarı kaçar), hızlanır (yakınlaşma + hız bulanıklığı), hafif yatar
      void main(){ vec2 c=vU-.5; float d=uDive*uDive; float r=d*.12; c=mat2(cos(r),-sin(r),sin(r),cos(r))*c;
        vec2 u=c/(1.+d*1.6)*uScale+.5+uShift; u.y-=d*.42*uScale.y;
        vec4 col=vec4(0.); for(int i=0;i<8;i++){ float k=float(i)/7.; col+=texture2D(uTex,mix(u,vec2(.5,.5-d*.42*uScale.y),k*d*.22)); }
        gl_FragColor=vec4(col.rgb/8.,uA);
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
  // p: 0..1 film ilerlemesi
  function dive(v) { U.uDive.value = v; }
  function seek(p) { want = Math.round(Math.min(Math.max(p, 0), 1) * (N - 1)); }
  function seekI(i) { want = Math.round(Math.min(Math.max(i, 0), N - 1)); }
  function nearest(i) { if (imgs[i]) return i; for (let d = 1; d < N; d++) { if (i - d >= 0 && imgs[i - d]) return i - d; if (i + d < N && imgs[i + d]) return i + d; } return -1; }
  function render(px = 0, py = 0, a = 1) {
    U.uA.value = a;
    const i = nearest(want);
    if (i >= 0 && i !== shown) { tex.image = imgs[i]; tex.needsUpdate = true; shown = i; }
    if (i >= 0) fit(imgs[i].naturalWidth, imgs[i].naturalHeight, px, py);
    renderer.render(scene, cam);
  }
  return {
    render, resize, seek, seekI, dive, N,
    get ok() { return !failed; }, get ready() { return firstOk; },
    get progress() { return loaded / N; },
  };
}
