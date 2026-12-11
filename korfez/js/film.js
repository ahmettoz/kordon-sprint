// Açılış filmi: Saat Kulesi'nden denize dalan drone videosu (yapay zekâ ile üretilmiş, temsilî).
// Video WebGL içinde tam ekran çizilir; böylece dalış efekti (splash.js) videonun üstüne de uygulanır.
import * as THREE from '../../js/three.module.min.js';

export function createFilm(renderer, { phone = false } = {}) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.src = phone ? 'vid/acilis-k.mp4' : 'vid/acilis.mp4';
  const poster = new THREE.TextureLoader().load(phone ? 'img/acilis-k.webp' : 'img/acilis.webp', t => { pw = t.image.width; ph = t.image.height; });
  poster.colorSpace = THREE.SRGBColorSpace;
  const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace;
  let pw = 16, ph = 9, canPlay = false, failed = false, seekTo = -1;
  v.addEventListener('loadeddata', () => { canPlay = true; });
  v.addEventListener('error', () => { failed = true; });
  v.addEventListener('seeked', () => { if (seekTo >= 0) { const s = seekTo; seekTo = -1; seek(s); } });

  const U = { uTex: { value: poster }, uScale: { value: new THREE.Vector2(1, 1) }, uShift: { value: new THREE.Vector2(0, 0) } };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D uTex; uniform vec2 uScale,uShift; varying vec2 vU;
      void main(){ vec2 u=(vU-.5)*uScale+.5+uShift; gl_FragColor=texture2D(uTex,u);
      #include <colorspace_fragment>
      }` })));
  let W = 1, H = 1;
  function resize(w, h) { W = w; H = h; }
  // ekranı kaplayacak şekilde kırp (cover), fareyle hafif kayma
  function fit(iw, ih, px, py) {
    const sa = W / H, ia = iw / ih;
    if (sa > ia) U.uScale.value.set(1, ia / sa); else U.uScale.value.set(sa / ia, 1);
    const sx = 1 - U.uScale.value.x, sy = 1 - U.uScale.value.y;
    U.uShift.value.set(px * Math.min(sx, .03), -py * Math.min(sy, .03));
  }
  function seek(s) {
    if (!canPlay || !isFinite(v.duration)) return;
    s = Math.min(Math.max(s, 0), v.duration - .05);
    if (v.seeking) { seekTo = s; return; }
    if (Math.abs(v.currentTime - s) < 1 / 30) return;
    v.currentTime = s;
  }
  function render(px = 0, py = 0) {
    const live = canPlay && v.readyState >= 2 && (v.currentTime > 0 || !v.paused);
    U.uTex.value = live ? vt : poster;
    if (live) fit(v.videoWidth || 16, v.videoHeight || 9, px, py); else fit(pw, ph, px, py);
    renderer.setRenderTarget(renderer.getRenderTarget()); renderer.render(scene, cam);
  }
  return {
    video: v, render, resize, seek,
    get dur() { return isFinite(v.duration) ? v.duration : 0; },
    get ok() { return !failed; }, get ready() { return canPlay; },
    play() { return v.play().catch(() => {}); }, pause() { v.pause(); },
  };
}
