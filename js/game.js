// Kordon Sprint — İzmir Kordon yarış demosu (tarayıcı sürümü)
// Tamamen orijinal, prosedürel içerik. Harici dosya/CDN yok.
import * as THREE from './three.module.min.js';
import { mergeGeometries, mergeVertices } from './BufferGeometryUtils.js';
import { EffectComposer } from './jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './jsm/postprocessing/OutputPass.js';
import { ShaderPass } from './jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from './jsm/postprocessing/GTAOPass.js';

const CFG = Object.assign({ fullGameUrl: '', fullGameLabel: '' }, window.KORDON_CONFIG || {});
const $ = id => document.getElementById(id);
const LS = { getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// ---------- çizgi film (toon) ışık: tüm Standard/Lambert/Phong malzemelerde doğrudan ışık 3 tona yuvarlanır ----------
// (Messenger tarzı referans; ?real ile kapatılır). Malzeme nesneleri değişmez, sadece shader'a ek yapılır.
const TOON = !/[?&]real/.test(location.search);
const TOON_U = { uSunI: { value: 3 } };
function toonOBC(sh) {
  if (!TOON || sh.fragmentShader.indexOf('#include <lights_fragment_end>') < 0) return;
  sh.uniforms.uSunI = TOON_U.uSunI;
  sh.fragmentShader = 'uniform float uSunI;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  {
    float dl = dot(reflectedLight.directDiffuse, vec3(.3, .59, .11)) / max(dot(diffuseColor.rgb, vec3(.3, .59, .11)), .02) * 3.14159 / max(uSunI, .01);
    float band = .3 + smoothstep(.1, .14, dl) * .32 + smoothstep(.45, .5, dl) * .38;
    reflectedLight.directDiffuse = diffuseColor.rgb * band * uSunI / 3.14159 * .95;
    reflectedLight.directSpecular *= .35; reflectedLight.indirectSpecular *= .55;
  }`);
}
for (const C of [THREE.MeshStandardMaterial, THREE.MeshLambertMaterial, THREE.MeshPhongMaterial]) C.prototype.onBeforeCompile = function (sh) { toonOBC(sh); };

// ---------- dil ----------
const TXT = {
  tr: { kick: 'İzmir · Kordon · Ücretsiz oyun', sub: 'Kordon\'da, Alsancak sokaklarında istediğin gibi dolaş. Dubaları, dev İZMİR harflerini dağıt. Yarış istersen çarkı çevir.',
    snd: 'Ses', on: 'Açık', off: 'Kapalı', hint: 'veya Enter', iRace: 'Pist', iRaceV: 'Alsancak ⇄ Konak', iMode: 'Yarış', iModeV: 'Çark seçer', iSpins: 'Çevirme', rank: 'Sıra', nosK: 'Shift', time: 'Süre',
    start: 'Sürmeye başla', mPick: 'Müşteriyi al', mDrop: 'Götür', mWait: 'Yeni müşteri aranıyor…', mIn: 'Müşteri bindi!', mFail: 'Süre bitti, müşteri indi', mFast: 'Hız bonusu', fPick: '% siparişini al', fDrop: 'Sıcak sıcak teslim et', fGot: 'Sipariş alındı!', fHit: 'Dikkat, yemekler eziliyor', fRuin: 'Yemekler mahvoldu!', fLate: 'Yemekler soğudu, sipariş iptal', fCond: 'Sağlam', nz: 'Nazar boncuğu', nzAll: 'Hepsini buldun, maşallah!', day: 'BUGÜN', dayOk: 'GÜNLÜK HEDEF TAMAM', dayDone: 'Günlük hedef tamam!', jobs: 'İş', money: 'Para', race: 'Yarış (çark)', menuB: 'Ana menü', roamB: 'Serbest sürüşe dön', go2: 'Yarışa başla', spinK: 'Şansına ne çıkarsa', spinT: 'Bugünkü yarışın…', rRace: 'Pist', rTime: 'Saat', rLvl: 'Rakipler', rareL: '★ NADİR ★', same: 'Aynı yarışı tekrarla', quality: 'Grafik', q0: 'Düşük', q1: 'Orta', q2: 'Yüksek', lang: 'Dil', loading: 'Kordon yükleniyor…',
    keys: 'W/↑ gaz · S/↓ fren · A D/← → direksiyon · Boşluk drift · Shift nitro · H korna · C kamera · R piste dön · P duraklat', nosFull: 'NİTRO HAZIR', drift: 'DRİFT', near: 'YAKIN GEÇİŞ', air: 'UÇUŞ', td: 'TAKEDOWN!', crash: 'ÇARPIŞMA', act: 'Takedown · yakın geçiş', smash: 'Devrilen obje',
    paused: 'Duraklatıldı', resume: 'Devam', restart: 'Yeniden başla', finish: 'Yarış bitti', again: 'Yeniden çevir',
    full: 'TAM OYUN · YAKINDA', fullGo: 'TAM OYUNU GÖR', demoNote: 'Bu bir tarayıcı demosu. Tam oyun Unreal Engine 5 ile, tüm İzmir merkezinde yarışlarla geliyor.',
    you: 'Sen', top: 'Top speed', best: 'En iyi süre', newRec: 'Yeni rekor!', place: ['1.', '2.', '3.', '4.'],
    titles: ['Kordon\'un kralı.', 'Az kaldı.', 'Bir daha dene.', 'Rövanş?'], go: 'Git!', draft: 'RÜZGAR ARKASI',
    lm: { gun: 'Gündoğdu Meydanı', cum: 'Cumhuriyet Meydanı', pas: 'Pasaport İskelesi', kon: 'Konak Pier', saat: 'Saat Kulesi' }, wrong: 'TERS YÖN', kmh: 'km/s', topS: 'Maks. hız', posL: 'TUR', lapL: 'TUR', lastLap: 'SON TUR!' },
  en: { kick: 'İzmir · Kordon · Free game', sub: 'Drive anywhere along the Kordon and the Alsancak streets. Smash cones and giant İZMİR letters. Want a race? Spin the wheel.',
    snd: 'Sound', on: 'On', off: 'Off', hint: 'or Enter', iRace: 'Track', iRaceV: 'Alsancak ⇄ Konak', iMode: 'Race', iModeV: 'The wheel picks', iSpins: 'Spins', rank: 'Pos', nosK: 'Shift', time: 'Time',
    start: 'Start driving', mPick: 'Pick up customer', mDrop: 'Drop off', mWait: 'Finding a new customer…', mIn: 'Customer in!', mFail: 'Time up, customer left', mFast: 'Speed bonus', fPick: 'Pick up % order', fDrop: 'Deliver it hot', fGot: 'Order picked up!', fHit: 'Careful, the food is getting squashed', fRuin: 'The food is ruined!', fLate: 'Food went cold, order cancelled', fCond: 'Intact', nz: 'Evil eye bead', nzAll: 'You found them all!', day: 'TODAY', dayOk: 'DAILY GOAL DONE', dayDone: 'Daily goal done!', jobs: 'Jobs', money: 'Cash', race: 'Race (wheel)', menuB: 'Main menu', roamB: 'Back to free drive', go2: 'Start race', spinK: 'Luck decides', spinT: 'Your race is…', rRace: 'Track', rTime: 'Time', rLvl: 'Rivals', rareL: '★ RARE ★', same: 'Retry same race', quality: 'Graphics', q0: 'Low', q1: 'Medium', q2: 'High', lang: 'Language', loading: 'Loading Kordon…',
    keys: 'W/↑ throttle · S/↓ brake · A D/← → steer · Space drift · Shift nitro · H horn · C camera · R reset · P pause', nosFull: 'NITRO READY', drift: 'DRIFT', near: 'NEAR MISS', air: 'BIG AIR', td: 'TAKEDOWN!', crash: 'CRASH', act: 'Takedowns · near misses', smash: 'Objects smashed',
    paused: 'Paused', resume: 'Resume', restart: 'Restart', finish: 'Race finished', again: 'Spin again',
    full: 'FULL GAME · COMING SOON', fullGo: 'SEE THE FULL GAME', demoNote: 'This is a browser demo. The full game is being built in Unreal Engine 5 with races across central İzmir.',
    you: 'You', top: 'Top speed', best: 'Best time', newRec: 'New record!', place: ['1st', '2nd', '3rd', '4th'],
    titles: ['King of the Kordon.', 'So close.', 'Try again.', 'Rematch?'], go: 'Go!', draft: 'SLIPSTREAM',
    lm: { gun: 'Gündoğdu Square', cum: 'Cumhuriyet Square', pas: 'Pasaport Pier', kon: 'Konak Pier', saat: 'Clock Tower' }, wrong: 'WRONG WAY', kmh: 'km/h', topS: 'Top speed', posL: 'LAP', lapL: 'LAP', lastLap: 'FINAL LAP!' }
};
let LANG = LS.getItem('ks-lang') || ((navigator.language || 'tr').startsWith('tr') ? 'tr' : 'en');
const T = k => TXT[LANG][k];
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach(e => { const v = T(e.dataset.t); if (typeof v === 'string') e.textContent = v; });
  document.querySelectorAll('#lSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
  $('tB').textContent = LANG === 'tr' ? 'FREN' : 'BRAKE'; $('tN').textContent = 'DRIFT';
  const f = $('bFull'); f.hidden = !CFG.fullGameUrl;
  if (CFG.fullGameUrl) { f.href = CFG.fullGameUrl; f.textContent = CFG.fullGameLabel || T('fullGo'); }
  showBest(); if ($('bSnd')) $('bSnd').querySelector('em').textContent = muted ? T('off') : T('on');
}

// ---------- kalite ----------
let Q = +(LS.getItem('ks-q') ?? (isTouch ? 0 : 1));
// gerçek fotoğraf PBR dokuları (CC0: ambientCG + Poly Haven), dünya kurulmadan önce yüklenir
// Bruno tarzı: foto doku yok; temiz düz renkler (yükleme de hızlanır)
const STYLE_FLAT = false; // ahmet: düz renkler/maket kamera beğenilmedi (2026-12-06) → gerçek dokular
const FLAT = { asphalt: '#4a5064', grass: '#7cbf50', plaster: '#f4e6d2', tactile: '#ffc21f', bark: '#8a6440', concrete: '#b8ad9c', granite: '#c2b6a2', glass: '#7cc4f5' };
const IMG = {};
if (!STYLE_FLAT) await Promise.all(['asphalt', 'grass', 'plaster', 'tactile', 'bark', 'concrete', 'granite', 'glass'].flatMap(n => ['c', 'n', 'r'].map(t => new Promise(res => {
  const im = new Image(); im.onload = () => { IMG[n + '_' + t] = im; res(); }; im.onerror = () => res(); im.src = `tex/${n}_${t}${Q === 0 ? '_s' : ''}.webp`;
}))));
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !isTouch, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
function applyQuality() {
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio([isTouch ? Math.min(dpr, 1.25) : Math.min(dpr, 1) * .85, Math.min(dpr, 1.5), Math.min(dpr, 2)][Q]);
  renderer.shadowMap.enabled = Q > 0;
  sun.castShadow = Q > 0;
  const sz = [512, 2048, 4096][Q];
  const ext = [50, 70, 95][Q]; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); sun.shadow.camera.updateProjectionMatrix();
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  scene.fog.far = [1500, 2600, 3800][Q];
  scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => x.needsUpdate = true); } });
  document.querySelectorAll('#qSeg button').forEach(b => b.classList.toggle('on', +b.dataset.q === Q));
  buildPost(); resize();
}

// ---------- sahne ----------
const scene = new THREE.Scene();
const HORIZON = new THREE.Color(0xf2b58a);
scene.fog = new THREE.Fog(0xf3ad6e, 260, 2400);
const camera = new THREE.PerspectiveCamera(62, 1, .3, 7000);
const SUN_DIR = new THREE.Vector3(-0.78, 0.13, 0.5).normalize(); // güneybatı: kış gün batımı, körfezin üstünde, önümüzde

const SKY = { uT: { value: 0 }, cloud: { value: new THREE.Color(0xffd2a8) }, cloudSh: { value: new THREE.Color(0xc07a60) }, sunDir: { value: SUN_DIR }, zen: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, disc: { value: new THREE.Color() }, discSz: { value: .9965 }, stars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(5200, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY,
  vertexShader: `varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); gl_Position.z=gl_Position.w; }`,
  fragmentShader: `uniform vec3 sunDir, zen, mid, hor, glow, disc, cloud, cloudSh; uniform float discSz, stars, uT; varying vec3 vW;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  void main(){ vec3 d=normalize(vW-cameraPosition); float h=d.y; float s=max(dot(d,sunDir),0.);
    vec3 c=mix(hor,mid,smoothstep(0.,.16,h)); c=mix(c,zen,smoothstep(.16,.7,h));
    c=mix(c,glow,pow(s,5.)*.6*(1.-smoothstep(0.,.35,h)));
    c+=glow*pow(s,30.)*.5;
    c=mix(c,disc,smoothstep(discSz,discSz+.0006,s)); c+=glow*pow(s,200.)*.35;
    if(stars>0.){ vec3 q=floor(d*420.); float r=fract(sin(dot(q,vec3(12.99,78.23,37.71)))*43758.55); c+=vec3(step(.9975,r))*stars*smoothstep(.05,.3,h); }
    // bulut katmanı (gökyüzü düzlemine izdüşüm, yavaş kayar)
    if (h > .015) { vec2 cp = d.xz / (h + .06) * .55 + vec2(uT * .004, uT * .0015); float cn = fb(cp * 1.3); float cov = smoothstep(.44, .74, cn) * smoothstep(.015, .12, h);
      float lit = .55 + .45 * pow(s, 3.); vec3 cc = mix(cloudSh, cloud, lit * smoothstep(.45, .8, fb(cp * 1.3 + .08))); cc += glow * pow(s, 12.) * .5;
      c = mix(c, cc, cov * .9); }
    if(h<0.) c=mix(hor*.95,hor*.8,smoothstep(0.,-.25,h));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}));
sky.frustumCulled = false;
scene.add(sky);
const SKY_CUBE = new THREE.WebGLCubeRenderTarget(128), skyCam = new THREE.CubeCamera(1, 6000, SKY_CUBE), skyScene = new THREE.Scene();
skyScene.add(new THREE.Mesh(sky.geometry, sky.material));

const hemi = new THREE.HemisphereLight(0xe6dcd2, 0x8a7a70, 1.75); scene.add(hemi);
const fill = new THREE.DirectionalLight(0xffc89a, 1.1); fill.position.set(.6, .5, -.6); scene.add(fill); // arkadan dolgu: kameraya bakan yüzler kararmasın
const sun = new THREE.DirectionalLight(0xffb472, 2.8);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70; sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 500; sun.shadow.bias = -0.0004; sun.shadow.normalBias = .4;
scene.add(sun, sun.target);


// ---------- rastgele ----------
let seed = 35;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- güzergah (Kordon: Alsancak → Konak) ----------
// x: doğu(+)/batı(-), z: güneye doğru. Deniz her zaman batıda (sağ tarafta).
const CTRL = [[0, -120], [0, 0], [6, 180], [-14, 380], [-26, 560], [-6, 760], [30, 940], [44, 1120], [22, 1300], [-16, 1470], [-30, 1640], [-8, 1820], [40, 1960], [110, 2050], [190, 2090]];
const curve = new THREE.CatmullRomCurve3(CTRL.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
const STEP = 2;
const TOTAL = curve.getLength();
const N = Math.floor(TOTAL / STEP);
const PX = new Float32Array(N + 1), PZ = new Float32Array(N + 1), HD = new Float32Array(N + 1), CV = new Float32Array(N + 1);
curve.getSpacedPoints(N).forEach((p, i) => { PX[i] = p.x; PZ[i] = p.z; });
for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 1), b = Math.min(N, i + 1); HD[i] = Math.atan2(PX[b] - PX[a], PZ[b] - PZ[a]); }
for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 4), b = Math.min(N, i + 4); let d = HD[b] - HD[a]; d = Math.atan2(Math.sin(d), Math.cos(d)); CV[i] = d / ((b - a) * STEP); }
const S0 = 120;                       // CTRL[0] öncesi giriş
const START_S = S0 + 40, FINISH_S = TOTAL - 230; // start ve bitiş çizgisi (mesafe)
const ROAD = 8;                       // yol yarı genişliği
// ara sokak sapakları (GTA yarışları gibi): Kordon'dan içeri girip arka caddeden (BACK_D) gidip tekrar Kordon'a çıkış
const BACK_D = -45, ST_HW = 4;        // arka cadde ekseni (şehir tarafı) ve sokak yarı genişliği
const DETOURS = [[310, 690], [960, 1250]]; // [giriş s, çıkış s] — ilki gidişte, ikincisi dönüşte
const CONNS = DETOURS.flat();         // dik ara sokakların s konumları
const nearConn = (s0, s1, pad = 7) => CONNS.some(c => s1 > c - ST_HW - pad && s0 < c + ST_HW + pad);
const TURN_A = 62, TURN_K = FINISH_S - 14, RB = 9; // tur yarışı: Alsancak ve Konak dönüş göbekleri (dünya s), dönüş yarıçapı
// s mesafesinde, d yan ofsette dünya konumu. d>0 deniz tarafı (batı)
function at(s, d = 0, out = {}) {
  const f = clamp(s / STEP, 0, N - 0.001), i = Math.floor(f), t = f - i;
  const h = lerp(HD[i], HD[i] + Math.atan2(Math.sin(HD[i + 1] - HD[i]), Math.cos(HD[i + 1] - HD[i])), t);
  const x = lerp(PX[i], PX[i + 1], t), z = lerp(PZ[i], PZ[i + 1], t);
  const wx = -Math.cos(h), wz = Math.sin(h);
  out.x = x + wx * d; out.z = z + wz * d; out.h = h; out.wx = wx; out.wz = wz; return out;
}
// bir noktanın en yakın güzergah indeksi (yerel arama)
function nearest(x, z, hint) {
  let best = hint, bd = 1e9; const a = Math.max(0, hint - 40), b = Math.min(N, hint + 40);
  for (let i = a; i <= b; i++) { const dx = x - PX[i], dz = z - PZ[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } }
  return best;
}
function frame(i, x, z) { const h = HD[i], wx = -Math.cos(h), wz = Math.sin(h), tx = Math.sin(h), tz = Math.cos(h); const dx = x - PX[i], dz = z - PZ[i]; return { d: dx * wx + dz * wz, s: i * STEP + dx * tx + dz * tz }; }

// ---------- doku yardımcıları ----------
function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = [2, 8, 16][Q];
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function noise(g, w, h, n, a, cols) { for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); g.globalAlpha = a * rnd(); g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } g.globalAlpha = 1; }
const hex = c => '#' + c.toString(16).padStart(6, '0');
// fotoğraf doku: renk + normal + pürüzlülük; m = bir tekrarın metre karşılığı (şeritlerde metrik UV)
function photoTex(n, m = 3, ns = 1) {
  if (STYLE_FLAT && FLAT[n]) { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = FLAT[n]; g.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.flat = 1; return t; }
  if (!IMG[n + '_c']) return null;
  const mk = (im, srgb) => { const t = new THREE.Texture(im); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = [4, 8, 16][Q]; t.needsUpdate = true; return t; };
  const t = mk(IMG[n + '_c'], true); if (IMG[n + '_n']) t.userData.n = mk(IMG[n + '_n']); if (IMG[n + '_r']) t.userData.r = mk(IMG[n + '_r']);
  t.userData.ns = ns; t.userData.photo = 1; t.userData.m = m; return t;
}

// low-poly "faset" doku: üçgen ızgara, her üçgen hafif farklı ton
function facets(g, w, h, cell, cols, jit = .06) {
  for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) for (let k = 0; k < 2; k++) {
    const c = new THREE.Color(pick(cols)); c.offsetHSL(0, 0, (rnd() - .5) * jit);
    g.fillStyle = '#' + c.getHexString(); g.beginPath();
    if ((x / cell + y / cell) % 2) { if (k) { g.moveTo(x, y); g.lineTo(x + cell, y); g.lineTo(x, y + cell); } else { g.moveTo(x + cell, y); g.lineTo(x + cell, y + cell); g.lineTo(x, y + cell); } }
    else { if (k) { g.moveTo(x, y); g.lineTo(x + cell, y); g.lineTo(x + cell, y + cell); } else { g.moveTo(x, y); g.lineTo(x + cell, y + cell); g.lineTo(x, y + cell); } }
    g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke();
  }
}
// ---------- gerçekçi prosedürel dokular (renk + normal harita), tamamen kodla üretilir ----------
const TEXQ = [256, 512, 1024][Q];
const hash2 = (x, y, sd) => { let h = (x * 374761393 + y * 668265263 + sd * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function vnoise(x, y, per, sd) { // döşenebilir değer gürültüsü
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const P = n => ((n % per) + per) % per;
  const a = hash2(P(xi), P(yi), sd), b = hash2(P(xi + 1), P(yi), sd), c = hash2(P(xi), P(yi + 1), sd), d = hash2(P(xi + 1), P(yi + 1), sd);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, per, oct, sd) { let s = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, per * f, sd + i * 17); a *= .5; f *= 2; } return s; }
// fn(u,v) -> [r,g,b,h] (0..1). Normal harita yükseklikten (Sobel) çıkarılır.
function pbrTex(W, H, fn, nStr = 2, rep = true) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), img = g.createImageData(W, H), hgt = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = fn(x / W, y / H, x, y), i = y * W + x; img.data[i * 4] = o[0] * 255; img.data[i * 4 + 1] = o[1] * 255; img.data[i * 4 + 2] = o[2] * 255; img.data[i * 4 + 3] = 255; hgt[i] = o[3]; }
  g.putImageData(img, 0, 0);
  const nc = document.createElement('canvas'); nc.width = W; nc.height = H; const ng = nc.getContext('2d'), nimg = ng.createImageData(W, H);
  const Hh = (x, y) => hgt[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (Hh(x + 1, y) - Hh(x - 1, y)) * nStr, dy = (Hh(x, y + 1) - Hh(x, y - 1)) * nStr, l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    nimg.data[i] = (-dx / l * .5 + .5) * 255; nimg.data[i + 1] = (dy / l * .5 + .5) * 255; nimg.data[i + 2] = (1 / l * .5 + .5) * 255; nimg.data[i + 3] = 255;
  }
  ng.putImageData(nimg, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = [2, 8, 16][Q];
  const n = new THREE.CanvasTexture(nc); n.anisotropy = [2, 8, 16][Q];
  if (rep) t.wrapS = t.wrapT = n.wrapS = n.wrapT = THREE.RepeatWrapping;
  t.userData.n = n; return t;
}
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
// asfalt: ince agrega, lastik izleri, aşınmış şerit çizgileri. u: yol enine (0..1, 16 m), v: boyuna (24 m)
const roadTexP = pbrTex(TEXQ, TEXQ, (u, v, x, y) => {
  const grain = hash2(x, y, 3), n1 = fbm(u * 16, v * 24, 16, 4, 5), patch = fbm(u * 3, v * 4, 3, 3, 9);
  const st = hash2(x, y, 13), stone = st > .9 ? (st - .9) * 1.3 : 0, pit = st < .05 ? .05 : 0; // agrega taşları ve küçük boşluklar
  let c = .285 + grain * .05 + n1 * .05 - patch * .05 + stone - pit;
  // lastik izi (her şeritte iki koyu bant)
  for (const lc of [.155, .345, .655, .845]) for (const o of [-.045, .045]) c -= Math.exp(-((u - lc - o) ** 2) / .00025) * .045;
  let col = [c * .96, c * .97, c * 1.0], h = grain * .35 + n1 * .4 + stone * 3 - pit * 4;
  const wear = fbm(u * 40, v * 60, 40, 3, 21) > .38 ? 1 : .55;
  const paint = (u0, w0, dash) => { if (Math.abs(u - u0) < w0 && (!dash || (v * 4) % 1 < .45)) { col = mix3(col, [.93, .92, .88], .92 * wear); h += .25; } };
  paint(.035, .0045); paint(.965, .0045); paint(.25, .0035, true); paint(.75, .0035, true);
  return [...col, h];
}, 3);
roadTexP.userData.ns = Q === 2 ? .45 : .3;
const roadTex = photoTex('asphalt', 3.4, .9) || roadTexP;
// şerit çizgileri + lastik izleri: asfaltın üstüne ayrı saydam katman
const markTex = canvasTex(128, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (const lc of [.155, .345, .655, .845]) for (const o of [-.045, .045]) { const gr = g.createLinearGradient((lc + o - .03) * w, 0, (lc + o + .03) * w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(10,10,10,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect((lc + o - .03) * w, 0, .06 * w, h); }
  const line = (u0, ww, dash) => { for (let y = 0; y < h; y += 2) { if (dash && (y / h * 4) % 1 > .45) continue; g.fillStyle = `rgba(238,236,228,${.75 + Math.random() * .2 - (Math.random() < .08 ? .4 : 0)})`; g.fillRect((u0 - ww) * w, y, ww * 2 * w, 2); } };
  line(.035, .0055); line(.965, .0055); line(.25, .0045, true); line(.75, .0045, true);
}); markTex.colorSpace = THREE.SRGBColorSpace;
const paveTexP = pbrTex(TEXQ, TEXQ, (u, v, x, y) => { // granit plaka (Kordon taşları), 4x4 plaka
  const su = u * 4, sv = v * 4, fu = su % 1, fv = sv % 1, id = hash2(Math.floor(su), Math.floor(sv), 4);
  const grout = Math.min(fu, 1 - fu, fv, 1 - fv) < .018;
  const sp = hash2(x, y, 8), n = fbm(u * 8, v * 8, 8, 4, id * 99 | 0);
  const base = mix3(rgb(0xb4b5b3), rgb(0x96989a), id * .7 + n * .3); // açık gri granit
  const c = grout ? [.42, .4, .38] : mix3(base, sp > .5 ? [.86, .84, .8] : [.35, .33, .32], Math.abs(sp - .5) * .5);
  return [...c, grout ? 0 : .6 + n * .3 + sp * .1];
}, 4);
const grassTexP = pbrTex(TEXQ, TEXQ, (u, v, x, y) => {
  const n = fbm(u * 6, v * 6, 6, 5, 2), b = hash2(x, y, 6);
  const c = mix3(rgb(0x4f7a2a), rgb(0x86a646), n * .8 + b * .25);
  return [...mix3(c, [.35, .32, .2], Math.max(0, .35 - n) * 1.2), b * .7 + n * .3];
}, 2.5);
const stoneTex = pbrTex(TEXQ, TEXQ / 4, (u, v, x, y) => { // sahil kenarı kesme taş
  const su = u * 8 + (Math.floor(v * 2) % 2) * .5, fu = su % 1, fv = (v * 2) % 1, id = hash2(Math.floor(su), Math.floor(v * 2), 11);
  const j = Math.min(fu, 1 - fu) < .03 || Math.min(fv, 1 - fv) < .05; const n = fbm(u * 24, v * 6, 24, 4, 12);
  return [...(j ? [.38, .36, .33] : mix3(rgb(0xc8bba3), rgb(0xa8987f), id * .6 + n * .4)), j ? 0 : .5 + n * .5];
}, 3);
const curbTexP = pbrTex(128, 32, (u, v, x, y) => { const n = fbm(u * 8, v * 2, 8, 3, 7); const j = (u * 4) % 1 < .02; return [...(j ? [.5, .5, .48] : mix3([.86, .85, .82], [.74, .73, .7], n)), j ? 0 : .5 + n * .5]; }, 2);
const paveTex = photoTex('granite', 2.4, .9) || paveTexP, grassTex = photoTex('grass', 2.2, .7) || grassTexP, curbTex = photoTex('concrete', 1.6, .7) || curbTexP;
const tactTexP = photoTex('tactile', .4, 1), plasterTex = photoTex('plaster', 2, .6), barkTex = photoTex('bark', 1.2, 1), glassTex = photoTex('glass', 30, .4);
const groundTex = pbrTex(TEXQ, TEXQ, (u, v, x, y) => { const n = fbm(u * 5, v * 5, 5, 5, 31), b = hash2(x, y, 1); return [...mix3(rgb(0xb4a48d), rgb(0x8f8270), n * .8 + b * .2), n * .7 + b * .3]; }, 2);

// ---------- kara + deniz ----------
// faset deniz: kameranın etrafında dalgalanan düşük poligon ızgara + uzakta düz deniz
const seaT = { value: 0 };
const SEA_N = pbrTex(256, 256, (u, v) => { const n = fbm(u * 8, v * 8, 8, 5, 77) * .6 + fbm(u * 24, v * 24, 24, 3, 78) * .4; return [0, 0, 0, n]; }, 7).userData.n;
SEA_N.repeat.set(1, 1);
function seaMat(wave, cell) {
  const m = new THREE.MeshPhongMaterial({ color: 0x1f7f97, specular: 0xffd2a0, shininess: 120, normalMap: SEA_N, normalScale: new THREE.Vector2(.5, .5), envMap: SKY_CUBE.texture, combine: THREE.MixOperation, reflectivity: .38 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = seaT;
    sh.vertexShader = 'uniform float uT;\nvarying vec2 vSeaW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp0 = modelMatrix * vec4(position, 1.);
      float wv = sin(wp0.x*.09 + uT*1.1)*.55 + sin(wp0.z*.12 - uT*1.4)*.45 + sin((wp0.x+wp0.z)*.05 + uT*.7)*.6;
      transformed.y += wv * ${(wave * .45).toFixed(2)}; vSeaW = wp0.xz;`);
    // dünya koordinatında kayan iki katman dalgacık normali
    sh.fragmentShader = 'uniform float uT;\nvarying vec2 vSeaW;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec3 n1 = texture2D(normalMap, vSeaW * .045 + vec2(uT * .012, uT * .007)).xyz * 2. - 1.;
      vec3 n2 = texture2D(normalMap, vSeaW * .11 - vec2(uT * .009, -uT * .014)).xyz * 2. - 1.;
      vec3 mapN = normalize(vec3((n1.xy + n2.xy) * normalScale, 1.));
      normal = normalize(tbn * mapN);`);
  };
  return m;
}
const SEA_SEG = [56, 80, 110][Q], SEA_SZ = 1400, SEA_CELL = SEA_SZ / SEA_SEG;
const sea = new THREE.Mesh(new THREE.PlaneGeometry(SEA_SZ, SEA_SZ, SEA_SEG, SEA_SEG).rotateX(-Math.PI / 2), seaMat(.7, SEA_CELL));
sea.position.y = -1.55; sea.receiveShadow = true; scene.add(sea);
const seaFar = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000, 40, 40).rotateX(-Math.PI / 2), seaMat(.35, 400));
seaFar.position.y = -3.6; scene.add(seaFar);

const COAST = 30; // sahil kenarı (deniz tarafı d)
{
  const pts = [];
  const e0 = at(0, COAST), e1 = at(TOTAL, COAST);
  pts.push(new THREE.Vector2(e0.x - Math.sin(e0.h) * 900, -(e0.z - Math.cos(e0.h) * 900)));
  for (let s = 0; s <= TOTAL; s += 8) { const p = at(s, COAST); pts.push(new THREE.Vector2(p.x, -p.z)); }
  pts.push(new THREE.Vector2(e1.x + Math.sin(e1.h) * 200 - 300, -(e1.z + Math.cos(e1.h) * 200 + 900)));
  pts.push(new THREE.Vector2(5000, -4000), new THREE.Vector2(5000, 2000));
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 12, pos.getZ(i) / 12);
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: groundTex, roughness: .95 }));
  land.receiveShadow = true; scene.add(land);
}

// şerit (ribbon) üretici: d0..d1 arası, y yüksekliğinde
function ribbon(d0, d1, y, mat, vScale, s0 = 0, s1 = TOTAL, step = 4, wall = 0) {
  const pos = [], uv = [], idx = []; let k = 0; const o0 = {}, o1 = {};
  for (let s = s0; s <= s1 + .01; s += step) {
    at(s, d0, o0); at(s, d1, o1);
    const pm = mat.map && mat.map.userData && mat.map.userData.photo ? mat.map.userData.m : 0;
    pos.push(o0.x, y, o0.z, o1.x, y, o1.z); if (pm) uv.push(d0 / pm, s / pm, (wall ? d0 + wall : d1) / pm, s / pm); else uv.push(0, s / vScale, 1, s / vScale);
    if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } k++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (wall) { // dikey duvar (sahil taşı)
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (i % 2 === 1) { p.setXYZ(i, p.getX(i - 1), y - wall, p.getZ(i - 1)); }
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}
const pOff = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
ribbon(-ROAD, ROAD, .02, new THREE.MeshStandardMaterial({ map: roadTex, roughness: .85, ...pOff(2) }), 24);
ribbon(-ROAD, ROAD, .025, new THREE.MeshStandardMaterial({ map: markTex, transparent: true, depthWrite: false, roughness: .7, ...pOff(3) }), 24);
ribbon(ROAD, ROAD + .6, .14, new THREE.MeshStandardMaterial({ map: curbTex, ...pOff(3) }), 4);
ribbon(-ROAD - .6, -ROAD, .14, new THREE.MeshStandardMaterial({ map: curbTex, ...pOff(3) }), 4);
// Kordon kesiti (yoldan denize): granit kaldırım · mavi bisiklet yolu · geniş çim · granit yürüyüş yolu (sarı hissedilebilir şerit) · alçak beton kenar
const bikeTex = pbrTex(128, 256, (u, v, x, y) => { const n = fbm(u * 6, v * 12, 6, 4, 41), b = hash2(x, y, 3); const edge = u < .05 || u > .95, dash = Math.abs(u - .5) < .02 && (v * 4) % 1 < .5; return [...(edge || dash ? [.92, .92, .9] : mix3(rgb(0x4a6a92), rgb(0x56789e), n * .7 + b * .3)), .4 + n * .4 + b * .2]; }, 1.5);
const tactTex = pbrTex(64, 64, (u, v) => { const r = Math.abs(((v * 4) % 1) - .5) < .22; return [...(r ? [.95, .78, .12] : [.82, .64, .08]), r ? 1 : .2]; }, 3);
ribbon(ROAD + .6, 11.6, .12, new THREE.MeshStandardMaterial({ map: paveTex, roughness: .9, ...pOff(2) }), 5);
ribbon(11.6, 13.8, .125, new THREE.MeshStandardMaterial({ map: bikeTex, roughness: .8, ...pOff(3) }), 6);
ribbon(13.8, 24.2, .1, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1, color: TOON ? 0xd2d69a : 0xffffff, ...pOff(1) }), 10);
ribbon(24.2, COAST, .12, new THREE.MeshStandardMaterial({ map: paveTex, roughness: .9, ...pOff(2) }), 5);
ribbon(25.6, 26.0, .13, new THREE.MeshStandardMaterial({ map: tactTexP || tactTex, roughness: .6, ...pOff(4) }), 1.2);
ribbon(COAST - .5, COAST, .42, new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: .85 }), 8); // alçak beton deniz kenarı
ribbon(COAST, COAST, .12, new THREE.MeshStandardMaterial({ map: stoneTex, roughness: .9 }), 8, 0, TOTAL, 4, 1.6);
ribbon(-19, -ROAD - .6, .12, new THREE.MeshStandardMaterial({ map: paveTex, roughness: .9, ...pOff(2) }), 5);
// tramvay hattı (Kordon tramvayı) — çimli yol
ribbon(-15.5, -11.5, .13, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1, color: 0xcfe0b0, ...pOff(3) }), 10, TURN_A + 26, FINISH_S - 40);
const railM = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: .9, roughness: .3, ...pOff(4) });
{ const cuts = [TURN_A + 26, ...CONNS.flatMap(c => [c - ST_HW - 1, c + ST_HW + 1]), FINISH_S - 40]; for (let k = 0; k < cuts.length; k += 2) [-12.3, -13.7].forEach(d => ribbon(d - .06, d + .06, .2, railM, 10, cuts[k], cuts[k + 1])); }
// ara sokaklar: dik bağlantılar + arka cadde (asfalt, kaldırım)
{
  const stM = new THREE.MeshStandardMaterial({ map: roadTexP, roughness: .9, ...pOff(6) }); stM.userData.rz = 1; // normal haritası arka sokakta asfaltı karartıyordu // ana yolla aynı gri asfalt (eski foto doku arka sokakta lacivert görünüyordu)
  const cross = (c, hw, d0, d1, y, mat) => { const pos = [], uv = [], idx = []; let k = 0; const o0 = {}, o1 = {};
    for (let d = d0; d >= d1 - .01; d -= 2) { at(c - hw, d, o0); at(c + hw, d, o1); pos.push(o0.x, y, o0.z, o1.x, y, o1.z); uv.push(0, d / 3.4, 2 * hw / 3.4, d / 3.4); if (k) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } k++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.index.array.reverse(); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); };
  CONNS.forEach(c => cross(c, ST_HW, -ROAD + .5, BACK_D + ST_HW - .5, .14, stM));
  const swM = new THREE.MeshStandardMaterial({ map: paveTex, roughness: .9, ...pOff(2) });
  DETOURS.forEach(([a, b]) => { ribbon(BACK_D - ST_HW, BACK_D + ST_HW, .14, stM, 24, a - ST_HW, b + ST_HW);
    ribbon(BACK_D + ST_HW, BACK_D + ST_HW + 1.2, .18, swM, 5, a + ST_HW, b - ST_HW); ribbon(BACK_D - ST_HW - 1.4, BACK_D - ST_HW, .18, swM, 5, a - ST_HW - 1.4, b + ST_HW + 1.4); });
}
// başlangıç ve bitiş çizgileri
const checkTex = canvasTex(256, 32, (g, w, h) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } }, false);
[START_S].forEach(s => ribbon(-ROAD, ROAD, .04, new THREE.MeshStandardMaterial({ map: checkTex, ...pOff(5) }), 1e9, s, s + 3, 3));

// ---------- instanced yardımcı ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function inst(geo, mat, list, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((o, i) => {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e);
    _m.compose(_v.set(o.x, o.y || 0, o.z), _q, _s.set(o.sx ?? o.sc ?? 1, o.sy ?? o.sc ?? 1, o.sz ?? o.sc ?? 1)); im.setMatrixAt(i, _m);
    if (o.c !== undefined) im.setColorAt(i, new THREE.Color(o.c));
  });
  im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
}

// organik yaprak kütlesi: yumuşak, gürültüyle bozulmuş küre
// yapraklı taç: içte koyu gövde küresi + dışta rastgele yönlü saydam yaprak kartları (gerçek ağaç silueti)
const LEAF_TEX = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * w * .42, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, s = 7 + Math.random() * 7, rot = Math.random() * 6.28;
    const l = 40 + Math.random() * 45 | 0; g.fillStyle = `rgb(${l - 8},${l + 40 + (Math.random() * 25 | 0)},${l - 22})`;
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, s, s * .45, 0, 0, 6.28); g.fill(); g.restore();
  }
}, false);
const LEAF_M = new THREE.MeshStandardMaterial({ map: LEAF_TEX, color: TOON ? 0xd6d89c : 0xffffff, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 });
function leafCrown(r = 1, n = 22, seed = 1) {
  const parts = []; let k = seed * 7.3;
  const core = new THREE.IcosahedronGeometry(r * .72, 1); core.deleteAttribute('normal'); core.deleteAttribute('uv');
  const cg = core.toNonIndexed(); cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cg.attributes.position.count * 2).fill(.5), 2)); cg.computeVertexNormals(); parts.push(cg);
  for (let i = 0; i < n; i++) {
    const u = Math.sin(k += 1.7) * .5 + .5, v = Math.sin(k * 1.3) * .5 + .5, th = u * 6.28, ph = Math.acos(2 * v - 1);
    const q = new THREE.PlaneGeometry(r * 1.3, r * 1.3); q.lookAt(new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th))); q.rotateZ(k);
    q.translate(Math.sin(ph) * Math.cos(th) * r * .7, Math.cos(ph) * r * .62, Math.sin(ph) * Math.sin(th) * r * .7); parts.push(q.toNonIndexed());
  }
  return mergeGeometries(parts);
}
function blob(r = 1, seedN = 1, amp = .22) {
  let g = new THREE.IcosahedronGeometry(r, 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + (Math.sin(x * 3.1 + seedN) * Math.sin(y * 2.7 + seedN * 2) * Math.sin(z * 3.3 + seedN * 3)) * amp + (Math.sin(x * 7 + y * 5) * .5) * amp * .4; p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g;
}
// ---------- sahil babaları + zincir (Kordon kenarı) ----------
{
  const B = [], C = [], SP = 3.4, DD = COAST - .55, SEG = 3;
  for (let s = 2; s < TOTAL - 2; s += SP) {
    if (s < 1250 || s > 1470) continue;                    // gerçek Kordon'da zincir yok: sadece Pasaport iskelesi çevresinde
    if (s > 1318 && s < 1402) continue;                    // Pasaport iskelesi
    const p = at(s, DD); B.push({ x: p.x, y: .12, z: p.z, ry: p.h });
    const q = at(s + SP, DD);
    for (let k = 0; k < SEG; k++) {
      const t0 = k / SEG, t1 = (k + 1) / SEG, sag = t => .78 - Math.sin(t * Math.PI) * .32;
      const x0 = lerp(p.x, q.x, t0), z0 = lerp(p.z, q.z, t0), x1 = lerp(p.x, q.x, t1), z1 = lerp(p.z, q.z, t1), y0 = sag(t0), y1 = sag(t1);
      const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
      C.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + .12, z: (z0 + z1) / 2, ry: Math.atan2(x1 - x0, z1 - z0), rx: -Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0)), sz: len });
    }
  }
  const bol = mergeGeometries([new THREE.CylinderGeometry(.15, .17, .88, 5, 1, true).translate(0, .44, 0), new THREE.ConeGeometry(.2, .26, 5).translate(0, 1.0, 0)]);
  inst(bol, new THREE.MeshStandardMaterial({ color: 0x2a2d33 }), B, false);
  inst(new THREE.BoxGeometry(.05, .05, 1).deleteAttribute('uv'), new THREE.MeshStandardMaterial({ color: 0x1d1f24 }), C, false);
}
// ---------- palmiyeler ----------
const LANDMARK_GAPS = [];
function inGap(s, side) { return LANDMARK_GAPS.some(g => s > g[0] && s < g[1] && (g[2] === 0 || g[2] === side)); }
LANDMARK_GAPS.push([S0 - 10, S0 + 90, 1]);            // Gündoğdu (deniz)
LANDMARK_GAPS.push([TURN_A - 26, TURN_A + 26, 0]);    // Alsancak dönüş göbeği
LANDMARK_GAPS.push([TURN_K - 26, TURN_K + 26, 0]);    // Konak dönüş göbeği
LANDMARK_GAPS.push([780, 900, -1]);                   // Cumhuriyet Meydanı (şehir)
LANDMARK_GAPS.push([1320, 1400, 1]);                  // Pasaport (deniz)
LANDMARK_GAPS.push([FINISH_S - 120, FINISH_S + 10, 1]); // Konak Pier
LANDMARK_GAPS.push([FINISH_S - 40, TOTAL + 10, -1]);   // Konak meydanı
CONNS.forEach(c => LANDMARK_GAPS.push([c - ST_HW - 4, c + ST_HW + 4, -1, 1])); // ara sokak ağızları
{
  // gövde: kabuklu (fotoğraf doku), hafif şişkin, tepede kuru yaprak yakası
  const trunkG = new THREE.CylinderGeometry(.2, .3, 1, 10, 12, true).translate(0, .5, 0);
  { const p = trunkG.attributes.position, uv = trunkG.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = 1 + Math.sin(y * 60) * .04 + (y > .93 ? (y - .93) * 4 : 0); p.setX(i, p.getX(i) * r); p.setZ(i, p.getZ(i) * r); uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 9); } trunkG.computeVertexNormals(); }
  // gerçekçi yaprak: kodla çizilen tüylü (pinnate) palmiye yaprağı, saydam kenarlı
  const frondTex = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const t = i / 70, y = h * (.04 + t * .94), L = w * .5 * Math.sin(Math.PI * Math.min(1, .15 + t * .95)) * (.85 + Math.random() * .2);
      for (const sd of [-1, 1]) {
        const ang = (.55 + t * .5) * sd, ex = w / 2 + Math.sin(ang) * L, ey = y + Math.cos(ang) * L * .55 + L * .25;
        const c = 45 + Math.random() * 35 | 0; g.strokeStyle = `rgb(${c + 20},${c + 70 + (Math.random() * 30 | 0)},${c})`; g.lineWidth = 3 + (1 - t) * 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + Math.sin(ang) * L * .5, y + L * .05, ex, ey); g.stroke();
      }
    }
    g.strokeStyle = '#8a8a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  }, false);
  const frond = (L, droop, lift, rot) => {
    const g = new THREE.PlaneGeometry(1.9, L, 1, 10).translate(0, -L / 2, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = -p.getY(i) / L; const z = t * L; p.setXYZ(i, x * (1 - t * .25), lift * t * 2.2 - droop * t * t * 3 - Math.abs(x) * .35, z); }
    g.rotateY(rot); g.computeVertexNormals(); return g;
  };
  const fr = [];
  for (let i = 0; i < 14; i++) fr.push(frond(4.2 + (i % 3) * .6, 1.2 + (i % 2) * .6, .6, i / 14 * Math.PI * 2 + (i % 2) * .2));
  for (let i = 0; i < 5; i++) fr.push(frond(2.6, .1, 1.3, i / 5 * Math.PI * 2 + .4));
  const crownG = mergeGeometries(fr);
  const T = [], C = [], PL = [];
  const add = (x, z, h) => { const ry = rnd() * 6.3, lean = (rnd() - .5) * .12; T.push({ x, z, sy: h, ry, rz: lean, c: pick(barkTex ? [0xc8bca8, 0xb8ac98, 0xd0c4b0] : [0x8a7a66, 0x7e6e5c, 0x948470]) }); C.push({ x: x - Math.sin(lean) * h * Math.cos(ry), y: h * Math.cos(lean), z: z + Math.sin(lean) * h * Math.sin(ry), ry, sc: .95 + rnd() * .35, c: pick([0xe8f0d8, 0xd8e8c4, 0xf0f4e0, 0xc8dcb4]) }); };
  for (let s = 0; s < TOTAL; s += 13 + rnd() * 4) {
    if (!inGap(s, 1)) { const p = at(s, 15.4 + rnd() * .8); add(p.x, p.z, 9 + rnd() * 6); }
    if (!inGap(s, 1) && rnd() < .5) { const p = at(s + 6, 20 + rnd() * 3); add(p.x, p.z, 8 + rnd() * 5); }
  }
  inst(trunkG, new THREE.MeshStandardMaterial({ color: 0xffffff, map: barkTex || null, roughness: .9 }), T);
  inst(crownG, new THREE.MeshStandardMaterial({ color: TOON ? 0xd8dc9e : 0xffffff, map: frondTex, alphaTest: .4, roughness: .75, side: THREE.DoubleSide }), C);
}
// ---------- sokak lambaları + çöp/bank ----------
{
  // Kordon'un uzun, çift kollu, soğuk beyaz LED direkleri
  const pole = mergeGeometries([new THREE.CylinderGeometry(.07, .13, 9, 8).translate(0, 4.5, 0), new THREE.CylinderGeometry(.2, .24, .6, 8).translate(0, .3, 0),
    new THREE.BoxGeometry(3.2, .08, .08).translate(0, 8.75, 0), new THREE.BoxGeometry(.5, .5, .06).rotateZ(Math.PI / 4).translate(0, 8.6, 0)].map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
  const head = mergeGeometries([-1, 1].map(k => new THREE.BoxGeometry(.85, .1, .32).translate(k * 1.65, 8.72, 0)));
  const L = [], H = [], B = [];
  for (let s = 0; s < TOTAL; s += 24) for (const sd of [1, -1]) {
    if (inGap(s, sd)) continue; const d = sd * (ROAD + 2.2); const p = at(s, d); const ry = p.h + Math.PI / 2;
    L.push({ x: p.x, z: p.z, ry }); H.push({ x: p.x, z: p.z, ry });
    if (sd > 0 && rnd() < .7) { const q = at(s + 9, 24.5); B.push({ x: q.x, y: .45, z: q.z, ry: p.h }); }
  }
  inst(pole, new THREE.MeshStandardMaterial({ color: 0x5d6268, roughness: .4, metalness: .7 }), L);
  { const lm = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, emissive: 0xe4eeff, emissiveIntensity: .55 }); lm.userData.tag = 'lamp'; inst(head, lm, H, false); }
  // şehir tarafı: saksıda yuvarlak low-poly ağaçlar
  const Tr = [], Tc = [], Tp = [];
  for (let s = 12; s < FINISH_S - 30; s += 24) { if (inGap(s, -1)) continue; const p = at(s, -ROAD - 4.6); const h = 2.2 + rnd() * .8; Tp.push({ x: p.x, z: p.z, ry: p.h }); Tr.push({ x: p.x, z: p.z, sy: h }); Tc.push({ x: p.x, y: h + 1.2, z: p.z, ry: rnd() * 6, sx: 1.5, sy: 1.9 + rnd() * .4, sz: 1.5, c: pick([0xffffff, 0xe4eed6, 0xf2f6e8]) }); }
  inst(new THREE.BoxGeometry(1.6, .5, 1.6).translate(0, .25, 0), new THREE.MeshStandardMaterial({ color: 0xcdbfae }), Tp, false);
  inst(new THREE.CylinderGeometry(.1, .14, 1, 5).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x7a5a3e }), Tr, false);
  inst(leafCrown(1, 26, 3), LEAF_M, Tc);
  inst(new THREE.BoxGeometry(.6, .45, 2), new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: .8 }), B);
}

// ---------- Kordon apartmanları ----------
const WALLS = TOON ? [0xeadbc8, 0xf4ece0, 0xe9d3c0, 0xeec3cf, 0xcfe3ea, 0xdfe3c2, 0xf2e6d0, 0xe5cdb4, 0xf7f2ea, 0xe6b7c6, 0xd4e0e6, 0xe8d9c5, 0xd8dcb4, 0xf0dcd6] // Ege Pastel: kum, açık gök, zeytin, begonvil
  : [0xf1e9d8, 0xe2b98a, 0xe3a582, 0xd9dad3, 0xb9cfd9, 0xf0d0b8, 0xc4d3b0, 0xe6cf7a, 0xd98c6a, 0xbfc6cc, 0xa9b8a0, 0xf2e2b6, 0xe8b4a8, 0xf6f3ec];
const SHOPS = [['KAFE', '#1f6f5c'], ['BOYOZ', '#b5432b'], ['ÇAY EVİ', '#7a2e2e'], ['KUMRU', '#c27b12'], ['PASTANE', '#7a4f9e'], ['BALIKÇI', '#1e5f9a'], ['ECZANE', '#c0392b'], ['BÜFE', '#2c3e50'], ['MİDYE', '#0f7a8a'], ['DONDURMA', '#d35f8d'],
  ['BAKKAL', '#2e7d32'], ['BERBER', '#263238'], ['KUAFÖR', '#ad1457'], ['SİMİTÇİ', '#a1662f'], ['LOKANTA', '#8e2b1f'], ['ÇİÇEKÇİ', '#558b2f'], ['OPTİK', '#1a237e'], ['MANAV', '#689f38'], ['KIRTASİYE', '#0277bd'], ['TERZİ', '#5d4037'], ['KASAP', '#b71c1c'], ['TEKEL', '#37474f'], ['FIRIN', '#bf6c1f'], ['KUYUMCU', '#9e7d1a']];
// apartman cephesi: her doku farklı pencere düzeni (klasik panjurlu, Fransız balkon, bant pencere, kemerli Levanten, karışık)
function facadeTex(wall, kind) {
  const lit = [], wc = new THREE.Color(wall), dk = (k) => '#' + wc.clone().offsetHSL(0, 0, -k).getHexString();
  const trim = pick(['#fbf8f0', '#f3ecdc', dk(.12), '#e6dccb']), shutter = pick(['#4f7a55', '#8a5a3a', '#e8e2d4', '#55789a', '#b0734a', '#6d7f8c', '#9b3d2e']);
  const glass = (g, x, y, w, h) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#8fa9b8'); gr.addColorStop(.5, '#3d5a6e'); gr.addColorStop(1, '#2a3944'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(x + 6, y); g.lineTo(x + w * .45, y); g.lineTo(x + 6, y + h * .6); g.fill(); };
  const shut = (g, x, y, w, h) => { g.fillStyle = shutter; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.16)'; for (let yy = y + 5; yy < y + h; yy += 9) g.fillRect(x, yy, w, 3); };
  const t = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = hex(wall); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.015 + rnd() * .03})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2 + rnd() * 5); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,20,.10)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); // yağmur lekesi
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, w, 8);
    if (kind === 0) { // klasik: n pencere, panjur
      const n = 3 + Math.floor(rnd() * 3), sp = w / n, ww = sp * (.5 + rnd() * .15);
      for (let i = 0; i < n; i++) { const x = i * sp + (sp - ww) / 2; g.fillStyle = trim; g.fillRect(x - 7, 34, ww + 14, 164); glass(g, x, 42, ww, 148); g.fillStyle = trim; g.fillRect(x + ww / 2 - 3, 42, 6, 148);
        if (rnd() < .5) { shut(g, x, 42, ww, 148 * (.3 + rnd() * .7)); } else if (rnd() < .6) lit.push([x, 42, ww, 148]); }
    } else if (kind === 1) { // Fransız balkon: boydan pencere + ferforje
      const n = 3 + Math.floor(rnd() * 2), sp = w / n, ww = sp * .46;
      for (let i = 0; i < n; i++) { const x = i * sp + (sp - ww) / 2; g.fillStyle = trim; g.fillRect(x - 9, 22, ww + 18, 226); glass(g, x, 30, ww, 210);
        if (rnd() < .45) { g.fillStyle = shutter; g.fillRect(x - 2, 30, ww / 2, 210); g.fillRect(x + ww / 2 + 2, 30, ww / 2, 210); } else lit.push([x, 30, ww, 210]);
        g.fillStyle = '#26262a'; g.fillRect(x - 12, 168, ww + 24, 5); for (let k = x - 10; k < x + ww + 10; k += 7) g.fillRect(k, 168, 2, 74); g.fillRect(x - 12, 238, ww + 24, 4);
        g.fillStyle = trim; g.fillRect(x - 14, 242, ww + 28, 8); }
    } else if (kind === 2) { // 70'ler bant pencere + renkli parapet bandı
      const band = pick(['#c45b3b', '#3f6e8a', '#5f8a5a', '#d9a441', '#8a8f96', dk(.18)]);
      g.fillStyle = band; g.fillRect(0, 170, w, 60); g.fillStyle = 'rgba(255,255,255,.12)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 170, 2, 60);
      g.fillStyle = '#c9ccd0'; g.fillRect(0, 44, w, 120); for (let x = 6; x < w; x += 85) { glass(g, x, 50, 79, 108); if (rnd() < .5) lit.push([x, 50, 79, 108]); else if (rnd() < .5) { g.fillStyle = pick(['#d9ccb0', '#cfc3a8', '#e2d9c6']); g.fillRect(x, 50, 79, 30 + rnd() * 70); } }
    } else if (kind === 3) { // kemerli Levanten (eski Alsancak evi): taş çerçeve, kemer, cumba izi
      const n = 3, sp = w / n, ww = sp * .42, stone = pick(['#d8ccb4', '#cbbd9e', '#e2d6bf']);
      g.fillStyle = stone; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillRect(0, 214, w, 14); // köşe taşları + kat silmesi
      for (let i = 0; i < n; i++) { const x = i * sp + (sp - ww) / 2, top = 70; g.fillStyle = stone; g.beginPath(); g.moveTo(x - 10, 206); g.lineTo(x - 10, top); g.arc(x + ww / 2, top, ww / 2 + 10, Math.PI, 0); g.lineTo(x + ww + 10, 206); g.fill();
        g.save(); g.beginPath(); g.moveTo(x, 200); g.lineTo(x, top); g.arc(x + ww / 2, top, ww / 2, Math.PI, 0); g.lineTo(x + ww, 200); g.clip(); glass(g, x, top - ww / 2, ww, 200 - top + ww / 2); if (rnd() < .45) shut(g, x, top - ww / 2, ww, 200 - top + ww / 2); else lit.push([x, top, ww, 130]); g.restore();
        g.fillStyle = stone; g.fillRect(x - 14, 200, ww + 28, 10); }
    } else { // karışık: balkon kapısı + çift pencere
      const sp = w / 2;
      for (let i = 0; i < 2; i++) { const x0 = i * sp; g.fillStyle = trim; g.fillRect(x0 + 24, 26, 92, 222); glass(g, x0 + 30, 32, 80, 212); lit.push([x0 + 30, 32, 80, 212]);
        g.fillStyle = trim; g.fillRect(x0 + 140, 56, 96, 128); glass(g, x0 + 146, 62, 84, 116); if (rnd() < .6) shut(g, x0 + 146, 62, 84, 116 * (.4 + rnd() * .6));
        if (rnd() < .5) { g.fillStyle = '#f4f4f2'; g.fillRect(x0 + 160, 194, 34, 26); g.fillStyle = '#9aa0a4'; g.beginPath(); g.arc(x0 + 177, 207, 8, 0, 7); g.fill(); } }
    }
  });
  t.userData.em = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); lit.forEach(([x, y, ww, hh]) => { g.fillStyle = pick(['#ffc870', '#ffd890', '#ffb860', '#fff0c0']); g.fillRect(x, y, ww, hh); }); });
  return t;
}
// zemin kat dükkânları: farklı tabela, tente, vitrin, kepenk (grafitili) karışımı
function shopTex() {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = pick(['#efe6d6', '#e4ddd2', '#d8d2c6', '#ece3cf', '#cfc8bc']); g.fillRect(0, 0, w, h);
    const n = rnd() < .4 ? 5 : 4, sw = w / n;
    for (let k = 0; k < n; k++) {
      const [name, col] = pick(SHOPS), x0 = k * sw, cx = x0 + sw / 2, style = Math.floor(rnd() * 4);
      if (style === 3) { // kapalı kepenk + grafiti
        g.fillStyle = '#9aa0a6'; g.fillRect(x0 + 10, 40, sw - 20, 208); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 44; y < 248; y += 8) g.fillRect(x0 + 10, y, sw - 20, 2);
        g.fillStyle = pick(['#e53935', '#43a047', '#1e88e5', '#fdd835', '#8e24aa']); g.font = 'italic 900 ' + Math.round(sw / 5) + 'px Arial'; g.textAlign = 'center'; g.fillText(pick(['35', 'İZMİR', 'GÖZTEPE', 'KSK', 'ALSANCAK', 'KORDON']), cx, 160);
        g.fillStyle = '#5b5f63'; g.fillRect(x0 + 10, 26, sw - 20, 16); continue;
      }
      g.fillStyle = col; const sy = style === 1 ? 14 : 10; g.fillRect(x0 + 8, sy, sw - 16, 40);
      g.fillStyle = '#fff'; g.font = (style === 2 ? 'italic ' : '') + '900 ' + Math.min(30, Math.round((sw - 30) / Math.max(4, name.length) * 1.6)) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, cx, sy + 21);
      if (style === 0) { const nn = Math.max(5, Math.round(sw / 30)); for (let i = 0; i < nn; i++) { g.fillStyle = i % 2 ? '#f5f2ea' : col; const a = x0 + 8 + i * (sw - 16) / nn, b = a + (sw - 16) / nn; g.beginPath(); g.moveTo(a, 56); g.lineTo(b, 56); g.lineTo(b + 3, 90); g.lineTo(a - 3, 90); g.fill(); } }
      else if (style === 1) { g.fillStyle = col; g.globalAlpha = .85; g.fillRect(x0 + 4, 56, sw - 8, 22); g.globalAlpha = 1; }
      // vitrin: aydınlık iç, raflar
      const vy = style === 0 ? 96 : 84; g.fillStyle = '#3b3128'; g.fillRect(x0 + 14, vy, sw - 28, 248 - vy);
      const [c0, c1] = pick([['#f6d9a0', '#b98a52'], ['#eef3f6', '#9fb0bb'], ['#3a4650', '#1c242b'], ['#f3e6d0', '#c9b493'], ['#dff0e6', '#8fb39d'], ['#f8e1d8', '#c49a8a']]); const gr = g.createLinearGradient(0, vy, 0, 248); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(x0 + 18, vy + 4, sw - 36, 240 - vy);
      g.fillStyle = 'rgba(80,50,30,.55)'; for (let y = vy + 30; y < 236; y += 34) g.fillRect(x0 + 22, y, sw - 44, 4);
      for (let i = 0; i < 14; i++) { g.fillStyle = pick(['#c0392b', '#f1c40f', '#27ae60', '#ecf0f1', '#8e44ad', '#e67e22']); g.fillRect(x0 + 24 + rnd() * (sw - 56), vy + 10 + Math.floor(rnd() * 4) * 34, 6 + rnd() * 8, 14); }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x0 + 18, 248); g.lineTo(x0 + sw * .6, vy + 4); g.lineTo(x0 + sw * .75, vy + 4); g.lineTo(x0 + 40, 248); g.fill();
      g.fillStyle = '#2e2620'; g.fillRect(cx - 2, vy, 4, 248 - vy);
    }
  });
}
const FAC_N = Q === 0 ? 8 : 16;
const facMats = Array.from({ length: FAC_N }, (_, i) => { const t = facadeTex(WALLS[i % WALLS.length], i % 5); const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: t, emissive: 0xffffff, emissiveMap: t.userData.em, emissiveIntensity: 0, roughness: .85 }); m.userData.tag = 'win'; return m; });
const shopMats = Array.from({ length: Q === 0 ? 5 : 10 }, () => { const t = shopTex(); const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: .8 }); m.userData.tag = 'win'; return m; });
const facGeos = facMats.map(() => []), shopGeos = shopMats.map(() => []);
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const rTint = (k = .1) => { const b = 1 - rnd() * k; return new THREE.Color(b * (1 - rnd() * k * .5), b * (1 - rnd() * k * .5), b * (1 - rnd() * k * .5)); };
function boxUV(w, h, d, fx, fy) { // fx: metre/tekrar yatay, fy: kat
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; if (f === 2 || f === 3) { uv.setXY(i, .5, .985); continue; }
    const span = (f < 2 ? d : w) / fx; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(span)), uv.getY(i) * fy);
  }
  return g;
}
// modern Kordon cephesi (1 kat, 3 pencere aralığı): sürgülü cam kapılar, yarı inik bej panjur (stor), klima, beton döşeme bandı
const KWALLS = STYLE_FLAT ? [0xf7f3ea, 0xf6dcc8, 0xf3efe6, 0xd8eee0, 0xf7ecc4, 0xdbe8f2, 0xf1e4d6] : [0xf5f2ea, 0xf1ebdf, 0xece6da, 0xf3efe6, 0xe9e1d2, 0xe4e6e2, 0xf0e6d6];
function kordonTex(wall) {
  const lit = [];
  const t = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = hex(wall); g.fillRect(0, 0, w, h);
    // sıva dokusu
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.02 + rnd() * .03})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4); }
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 0, w, 16); // döşeme altı gölgesi
    const n = pick([2, 3, 3, 4]), sp = w / n;
    for (let i = 0; i < n; i++) {
      const ww = sp - 28, x = i * sp + 14, top = 40, bot = 236;
      // alüminyum doğrama + cam (gökyüzü yansıması)
      g.fillStyle = '#c9ccd0'; g.fillRect(x - 5, top - 5, ww + 10, bot - top + 5);
      const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#9fb7c6'); gr.addColorStop(.45, '#46606f'); gr.addColorStop(1, '#2b3a44'); g.fillStyle = gr; g.fillRect(x, top, ww, bot - top);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x + 10, top); g.lineTo(x + 50, top); g.lineTo(x + 10, top + 90); g.fill();
      g.fillStyle = '#c9ccd0'; g.fillRect(x + ww / 2 - 3, top, 6, bot - top); g.fillRect(x, top + 120, ww, 4);
      // panjur kutusu + yarı inik bej stor (İzmir'in sıcağında hep yarı kapalı)
      g.fillStyle = '#dcd6ca'; g.fillRect(x - 5, top - 22, ww + 10, 18);
      const down = rnd() < .75 ? (rnd() * .8) * (bot - top) : 0;
      if (down > 4) { g.fillStyle = pick(['#d9ccb0', '#cfc3a8', '#e2d9c6', '#bfb7a6', '#d6d2c8']); g.fillRect(x, top, ww, down); g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = top + 4; y < top + down; y += 7) g.fillRect(x, y, ww, 1.5); }
      if (down < (bot - top) * .5 && rnd() < .6) lit.push([x, top + down, ww, bot - top - down]);
      // tente (bazı balkonlarda)
      if (rnd() < .25) { const c = pick(['#e8e2d4', '#c45b3b', '#3f7a6e', '#e0b44c']); g.fillStyle = c; g.fillRect(x - 8, 18, ww + 16, 22); g.fillStyle = 'rgba(0,0,0,.15)'; for (let k = 0; k < 8; k++) g.fillRect(x - 8 + k * (ww + 16) / 8, 18, 4, 22); }
    }
    // klima dış üniteleri
    for (let i = 0; i < n - 1; i++) if (rnd() < .55) { const x = (i + 1) * sp - 13 + rnd() * 6; g.fillStyle = '#f4f4f2'; g.fillRect(x, 186, 26, 22); g.fillStyle = '#9aa0a4'; g.beginPath(); g.arc(x + 13, 197, 7, 0, 7); g.fill(); }
  });
  t.userData.em = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); lit.forEach(([x, y, ww, hh]) => { g.fillStyle = pick(['#ffc870', '#ffd890', '#fff0c8', '#ffe0a8']); g.fillRect(x, y, ww, hh); g.fillStyle = '#000'; g.fillRect(x + ww / 2 - 3, y, 6, hh); }); });
  return t;
}
const kMats = [...KWALLS, ...(Q > 0 ? [0xe6e2da, 0xdfe3e6, 0xeee4cf, 0xe9ddd0] : [])].map(c => { const t = kordonTex(c); const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: t, emissive: 0xffffff, emissiveMap: t.userData.em, emissiveIntensity: 0, roughness: .8 }); m.userData.tag = 'win'; return m; });
const kGeos = kMats.map(() => []), kSlab = [], kGlass = [], kWhiteRail = [], kTank = [], kSolar = [], kAnt = [], kPent = [];
// Kordon apartmanı: 6-8 kat, düz çatı, kat boyu balkon döşemeleri (cam ya da beyaz korkuluk), çatıda su deposu + güneş paneli + anten
function kblock(s, dNear, w, depth, floors) {
  const side = -1, dc = side * (Math.abs(dNear) + depth / 2), p = at(s, dc);
  const ry = Math.atan2(-side * p.wx, -side * p.wz);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
  const G0 = 4.4, FH = 3.05, H = floors * FH;
  shopGeos[Math.floor(rnd() * shopGeos.length)].push(boxUV(w, G0, depth, 24, 1).translate(0, G0 / 2, 0).applyMatrix4(m));
  kGeos[Math.floor(rnd() * kGeos.length)].push(tint(boxUV(w, H, depth, 12, floors).translate(0, G0 + H / 2, 0).applyMatrix4(m), rTint(.08)));
  const glass = Q > 0 && rnd() < .55, bw = w - .2 - (rnd() < .3 ? w * .35 : 0), bx = (w - .2 - bw) / 2 * (rnd() < .5 ? 1 : -1), fz = depth / 2 + .65;
  for (let k = 0; k < floors; k++) {
    const y = G0 + k * FH;
    kSlab.push(new THREE.BoxGeometry(bw, .2, 1.3).translate(bx, y + .1, fz).applyMatrix4(m));
    if (glass) kGlass.push(new THREE.BoxGeometry(bw, .95, .03).translate(bx, y + .68, fz + .63).applyMatrix4(m));
    else kWhiteRail.push(new THREE.BoxGeometry(bw, .95, .1).translate(bx, y + .68, fz + .6).applyMatrix4(m));
    if (glass) kWhiteRail.push(new THREE.BoxGeometry(bw, .06, .08).translate(bx, y + 1.17, fz + .63).applyMatrix4(m));
  }
  const top = G0 + H;
  kSlab.push(new THREE.BoxGeometry(w + .3, .9, depth + .3).translate(0, top + .45, 0).applyMatrix4(m)); // parapet
  if (rnd() < .6) kPent.push(new THREE.BoxGeometry(w * (.35 + rnd() * .25), 2.6, depth * .45).translate((rnd() - .5) * w * .3, top + 1.3, -depth * .15).applyMatrix4(m));
  const nT = Q === 0 ? 0 : 2 + Math.floor(rnd() * 4);
  for (let i = 0; i < nT; i++) {
    const x = (rnd() - .5) * (w - 2), z = (rnd() - .5) * (depth - 2);
    kTank.push(new THREE.CylinderGeometry(.55, .55, 1.7, 10).rotateZ(Math.PI / 2).translate(x, top + 1.55, z - .6).applyMatrix4(m));
    kSolar.push(new THREE.BoxGeometry(1.8, .06, 1.1).rotateX(-.75).translate(x, top + .95, z + .4).applyMatrix4(m));
    kAnt.push(new THREE.BoxGeometry(.06, 1.1, .06).translate(x - .8, top + 1.4, z + 1.1).applyMatrix4(m));
  }
  for (let i = 0; i < 2; i++) kAnt.push(new THREE.CylinderGeometry(.03, .03, 3.2, 4).translate((rnd() - .5) * w * .8, top + 2.5, (rnd() - .5) * depth * .6).applyMatrix4(m));
}
function building(s, dNear, side, w, depth, floors, balc = false) {
  const dc = side * (Math.abs(dNear) + depth / 2), p = at(s, dc);
  const ry = Math.atan2(-side * p.wx, -side * p.wz); // ön yüz yola baksın
  const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
  const gs = boxUV(w, 4.6, depth, 24, 1).translate(0, 2.3, 0).applyMatrix4(m); shopGeos[Math.floor(rnd() * shopGeos.length)].push(gs);
  const H = floors * 3.2, fi = Math.floor(rnd() * facGeos.length), tc = rTint(.16); const gu = tint(boxUV(w, H, depth, 12, floors).translate(0, 4.6 + H / 2, 0).applyMatrix4(m), tc); facGeos[fi].push(gu);
  if (floors >= 3 && rnd() < .38) { const cw = Math.min(w * (.3 + rnd() * .2), 8), cf = floors - 1 - (rnd() < .5 ? 1 : 0), cx = (rnd() - .5) * (w - cw) * .8; // cumba (İzmir'in çıkma balkonlu evleri)
    facGeos[fi].push(tint(boxUV(cw, cf * 3.2, 1.2, 12, cf).translate(cx, 4.6 + 3.2 + cf * 1.6, depth / 2 + .6).applyMatrix4(m), tc)); roofBits.push(new THREE.BoxGeometry(cw + .3, .25, 1.5).translate(cx, 4.6 + 3.2 + cf * 3.2 + .12, depth / 2 + .6).applyMatrix4(m)); }
  // kiremit kırma çatı (İzmir apartmanı) ya da düz çatı + çatı katı
  if (rnd() < .22) { const rh = 2.4 + rnd() * 1.6; roofTiles.push(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w + .8, rh, depth + .8).translate(0, 4.6 + H + rh / 2, 0).applyMatrix4(m)); }
  else { roofBits.push(new THREE.BoxGeometry(w * .45, 2.6, depth * .5).translate((rnd() - .5) * w * .3, 4.6 + H + 1.3, 0).applyMatrix4(m)); roofBits.push(new THREE.BoxGeometry(w + .4, .5, depth + .4).translate(0, 4.6 + H + .25, 0).applyMatrix4(m)); }
  // çıkıntılı balkonlar (ön cephe)
  if (balc) for (let k = 0; k < floors; k++) { const y = 4.6 + k * 3.2 + .05; const bw = w * (.55 + rnd() * .3); const fz = depth / 2 + .55;
    balcBits.push(new THREE.BoxGeometry(bw, .18, 1.1).translate(0, y, fz).applyMatrix4(m)); railBits.push(new THREE.BoxGeometry(bw, .08, .06).translate(0, y + 1.0, fz + .52).applyMatrix4(m), new THREE.BoxGeometry(bw * .96, .9, .02).translate(0, y + .55, fz + .52).applyMatrix4(m)); }
}
const roofBits = [], roofTiles = [], balcBits = [], railBits = [];
{
  for (let s = 0; s < TOTAL + 40;) { // 1. sıra (Kordon cephesi)
    let w = 14 + rnd() * 10; const cc = CONNS.find(c => s + w > c - ST_HW - 1.2 && s < c + ST_HW + 1.2);
    if (cc !== undefined) { const room = cc - ST_HW - 1.2 - s; if (room < 7) { s = cc + ST_HW + 1.2; continue; } w = room; } // ara sokak ağzına kadar bina, boş arsa kalmasın
    if (!LANDMARK_GAPS.some(g => !g[3] && s + w / 2 > g[0] && s + w / 2 < g[1] && (g[2] === 0 || g[2] === -1))) { if (s < 260 && rnd() < .5) building(s + w / 2, 19, -1, w - .6, 16 + rnd() * 6, 2 + Math.floor(rnd() * 2), true); else kblock(s + w / 2, 19, w - .5, 16 + rnd() * 5, 5 + Math.floor(rnd() * 4)); } s += w + (rnd() < .3 ? 8 + rnd() * 5 : .4); // ara sokaklar (Alsancak başında eski Levanten evleri)
  }
  for (let s = 0; s < TOTAL;) { // 2. sıra (daha yüksek)
    const w = 18 + rnd() * 16; if (!(s > FINISH_S - 120)) building(s + w / 2, 50 + rnd() * 3, -1, w - 2, 18, 3 + Math.floor(rnd() * 5), rnd() < .4); s += w + rnd() * 6;
  }
  for (let s = 0; s < TOTAL; s += 26 + rnd() * 20) building(s, 90 + rnd() * 70, -1, 20 + rnd() * 14, 20, 4 + Math.floor(rnd() * 5));
  const add = (geos, mat) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; scene.add(m); };
  facGeos.forEach((g, i) => add(g, facMats[i])); shopGeos.forEach((g, i) => add(g, shopMats[i]));
  add(roofBits, new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: .9 }));
  add(roofTiles, new THREE.MeshStandardMaterial({ color: 0xc0502e }));
  add(balcBits, new THREE.MeshStandardMaterial({ color: 0xeee6d8 }));
  add(railBits, new THREE.MeshStandardMaterial({ color: 0x2b2b2e }));
  kGeos.forEach((g, i) => add(g, kMats[i]));
  add(kSlab, new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: .7 }));
  add(kWhiteRail, new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .6 }));
  add(kPent, new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: .9 }));
  add(kTank, new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: .35, metalness: .3 }));
  add(kSolar, new THREE.MeshStandardMaterial({ color: 0x1c2a44, roughness: .15, metalness: .6 }));
  add(kAnt, new THREE.MeshStandardMaterial({ color: 0x8a8e94, roughness: .4, metalness: .8 }));
  if (kGlass.length) { const gm = new THREE.Mesh(mergeGeometries(kGlass), new THREE.MeshStandardMaterial({ color: 0xa8d0dc, roughness: .05, metalness: .2, transparent: true, opacity: .38, depthWrite: false })); gm.userData.rz = 1; scene.add(gm); }
}
// kafe şemsiyeleri + masalar (şehir tarafı kaldırım)
{
  const U = [], P = [], Tb = [];
  for (let s = 0; s < FINISH_S - 40; s += 7 + rnd() * 10) {
    if (inGap(s, -1) || rnd() < .35) continue; const p = at(s, -17.2); const c = pick([0xf5f2e8, 0xb32f2f, 0x2f6b4f, 0xf0c040, 0x1e5f9a]);
    U.push({ x: p.x, y: 2.5, z: p.z, c }); P.push({ x: p.x, z: p.z }); Tb.push({ x: p.x, y: .75, z: p.z });
  }
  inst(new THREE.ConeGeometry(1.7, .7, 8, 1, true).translate(0, .35, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), U);
  inst(new THREE.CylinderGeometry(.04, .04, 2.9, 5).translate(0, 1.45, 0), new THREE.MeshStandardMaterial({ color: 0x444444 }), P, false);
  inst(new THREE.CylinderGeometry(.5, .5, .05, 12), new THREE.MeshStandardMaterial({ color: 0xeeeeee }), Tb, false);
}

// ---------- Kadifekale yamacı (tepedeki renkli evler) ----------
const hillH = (x, z) => {
  const a = Math.max(0, 1 - Math.hypot((x - 760) / 520, (z - 1900) / 700)), b = Math.max(0, 1 - Math.hypot((x - 1200) / 700, (z - 900) / 900));
  return a * a * (3 - 2 * a) * 170 + b * b * (3 - 2 * b) * 110 - 2;
};
{
  const g = new THREE.PlaneGeometry(2400, 3200, 48, 64).rotateX(-Math.PI / 2).translate(1000, 0, 1300);
  const p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const h0 = hillH(p.getX(i), p.getZ(i)); const h = h0 > 4 ? h0 + (rnd() - .5) * 9 : h0; p.setY(i, h); const t = clamp(h / 150, 0, 1), j = (rnd() - .5) * .05; col.push(lerp(.78, .52, t) + j, lerp(.66, .62, t) + j, lerp(.52, .36, t) + j); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const hill = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); hill.receiveShadow = true; scene.add(hill);
  const H = []; const n = [900, 2000, 3600][Q];
  for (let i = 0; i < n * 3 && H.length < n; i++) {
    const x = 280 + rnd() * 1500, z = 300 + rnd() * 2400, h = hillH(x, z); if (h < 12) continue;
    H.push({ x, y: h + 2, z, ry: rnd() * .4, sx: 6 + rnd() * 6, sy: 4 + rnd() * 6, sz: 6 + rnd() * 5, c: pick([0xf2eee6, 0xf0e2c0, 0xe7c3a1, 0xd8e2e6, 0xf4d6c8, 0xe6e0a8, 0xcfd6c4]) });
  }
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .9 }), H, false);
  const R = H.filter(() => rnd() < .75).map(o => ({ x: o.x, y: o.y + o.sy / 2 + 1.1, z: o.z, ry: o.ry, sx: o.sx + .6, sy: 2.2, sz: o.sz + .6, c: pick([0xc0502e, 0xb5462a, 0xcc5f38]) }));
  inst(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0xffffff }), R, false);
}
// ---------- körfezin karşısı (Karşıyaka, dağlar) ----------
{
  const g = new THREE.PlaneGeometry(9000, 1600, 70, 12).rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = (z + 800) / 1600; p.setY(i, Math.max(0, (Math.sin(x * .0016) * 120 + Math.sin(x * .0041 + 1) * 70 + 260) * Math.pow(1 - e, 1.4)) - 4); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial({ color: 0xa88a72, roughness: 1 }), { userData: { far: [400, 4500, .55] } })); m.position.set(-3300, 0, -300); m.rotation.y = -1.2; scene.add(m);
  const L = []; for (let i = 0; i < 900; i++) { const t = rnd(); L.push({ x: -2700 - rnd() * 400 + t * 1400, y: 3, z: -2600 + t * 3600, sx: 8 + rnd() * 10, sy: 6 + rnd() * 24, sz: 8 + rnd() * 10, c: pick([0xf2f0ea, 0xe8e0d0, 0xd8d4cc]) }); }
  inst(new THREE.BoxGeometry(1, 1, 1), Object.assign(new THREE.MeshStandardMaterial({ roughness: 1 }), { userData: { far: [400, 4500, .5] } }), L, false);
}

// ---------- Bayraklı kuleleri (körfezin dibinde cam gökdelenler) + kuzeyde Yamanlar dağları ----------
{
  const lit = [];
  const tt = canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#7f9fb4'); gr.addColorStop(.5, '#3f5a6e'); gr.addColorStop(1, '#6a879a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(220,235,245,.55)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
    g.fillStyle = 'rgba(20,30,40,.5)'; for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 2);
    for (let i = 0; i < 260; i++) lit.push([Math.floor(rnd() * 16) * 16 + 2, Math.floor(rnd() * 42) * 12 + 2]);
  });
  const te = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe2b0'; lit.forEach(([x, y]) => g.fillRect(x, y, 14, 10)); });
  const tm = new THREE.MeshStandardMaterial({ map: tt, roughness: .12, metalness: .65, emissive: 0xffffff, emissiveMap: te, emissiveIntensity: 0 }); tm.userData.tag = 'win'; tm.userData.rz = 1; tm.userData.far = [300, 3000, .4];
  const geos = [];
  const T = [[1150, -1850, 205, 34, 0], [1225, -1790, 190, 30, .3], [1060, -1930, 140, 28, .5], [1330, -1920, 165, 26, .1], [980, -1760, 110, 30, .7], [1420, -1760, 125, 24, .4], [1280, -2050, 150, 30, .2], [900, -2020, 95, 26, .6], [1500, -1980, 100, 28, .9]];
  for (const [x, z, h, w, r] of T) {
    const cyl = rnd() < .35, g = cyl ? new THREE.CylinderGeometry(w * .5, w * .55, h, 12, 1) : new THREE.BoxGeometry(w, h, w * .8);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (cyl ? 4 : 1.5), uv.getY(i) * h / 60);
    g.rotateY(r).translate(x, h / 2, z); geos.push(g.index ? g.toNonIndexed() : g);
    const cap = new THREE.BoxGeometry(w * .5, 6, w * .4).rotateY(r).translate(x, h + 3, z); geos.push(cap.toNonIndexed());
  }
  const tw = new THREE.Mesh(mergeGeometries(geos.map(g => { if (!g.attributes.uv) return g; return g; })), tm); scene.add(tw);
  // kuzeyde (Karşıyaka arkası) sisli dağ silsilesi
  const g = new THREE.PlaneGeometry(9000, 900, 90, 8).rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = (z + 450) / 900; p.setY(i, Math.max(0, (Math.sin(x * .0013 + .5) * 140 + Math.sin(x * .0037) * 70 + Math.sin(x * .011) * 18 + 330) * Math.pow(1 - e, 1.2)) - 5); }
  g.computeVertexNormals();
  const mt = new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial({ color: 0x8f8a86, roughness: 1 }), { userData: { far: [400, 6000, .62] } })); mt.position.set(-500, 0, -5200); scene.add(mt);
  // Karşıyaka sahili: kıyı boyunca beyaz apartman şeridi
  const K = []; for (let i = 0; i < [250, 700, 1300][Q]; i++) { const t = rnd(); K.push({ x: -2600 + t * 3300 + rnd() * 60, y: 3, z: -3350 - rnd() * 260 + Math.sin(t * 5) * 80, sx: 10 + rnd() * 10, sy: 8 + rnd() * 22, sz: 10 + rnd() * 8, c: pick([0xf2f0ea, 0xe8e0d0, 0xd8d4cc, 0xefe2cc]) }); }
  inst(new THREE.BoxGeometry(1, 1, 1), Object.assign(new THREE.MeshStandardMaterial({ roughness: 1 }), { userData: { far: [400, 4500, .5] } }), K, false);
}
// güneyde (Konak/Balçova arkası) ve körfezin güneybatısında (Narlıdere, Güzelbahçe) sisli tepeler: Konak'a doğru sürerken ufukta görünür
{
  const ridge = (w, d, seg, amp, base, f1, f2, ph) => { const g = new THREE.PlaneGeometry(w, d, seg, 8).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.abs(z) / (d / 2); p.setY(i, Math.max(0, (Math.sin(x * f1 + ph) * amp + Math.sin(x * f2 + ph * 2) * amp * .45 + Math.sin(x * .013) * 14 + base) * Math.pow(1 - e, 1.3)) - 5); }
    g.computeVertexNormals(); return g; };
  const hm = (k) => Object.assign(new THREE.MeshStandardMaterial({ color: 0x7f8a78, roughness: 1 }), { userData: { far: [400, 5200, k] } });
  const a = new THREE.Mesh(ridge(7000, 1400, 80, 150, 330, .0015, .0047, .7), hm(.6)); a.position.set(-600, 0, 4600); a.rotation.y = .12; scene.add(a);
  const b = new THREE.Mesh(ridge(6000, 1200, 70, 120, 260, .0019, .0052, 2.1), hm(.66)); b.position.set(-3600, 0, 2400); b.rotation.y = -1.05; scene.add(b);
  // tepelerin eteğinde açık renkli şehir dokusu
  const C = []; for (let i = 0; i < [200, 500, 900][Q]; i++) { const t = rnd(); C.push({ x: -3200 + t * 4200 + rnd() * 80, y: 3, z: 3700 + rnd() * 380 - t * 500, sx: 10 + rnd() * 12, sy: 8 + rnd() * 24, sz: 10 + rnd() * 10, c: pick([0xf2f0ea, 0xe8e0d0, 0xd8d4cc, 0xefe2cc]) }); }
  inst(new THREE.BoxGeometry(1, 1, 1), Object.assign(new THREE.MeshStandardMaterial({ roughness: 1 }), { userData: { far: [400, 4500, .5] } }), C, false);
}
// ---------- simgeler ----------
const stoneM = new THREE.MeshStandardMaterial({ color: 0xe6d8bd, roughness: .8 });
const stoneD = new THREE.MeshStandardMaterial({ color: 0xc9b48f, roughness: .8 });
function mesh(geo, mat, x, y, z, ry = 0, parent = scene) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
function place(s, d) { const g = new THREE.Group(); const p = at(s, d); g.position.set(p.x, 0, p.z); g.rotation.y = p.h; scene.add(g); return g; }
const landmarks = [];

// Saat Kulesi (Konak) — sekizgen, 4 katlı, saatli
{
  const G = place(FINISH_S + 40, -40); landmarks.push(['saat', FINISH_S + 40]);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(70, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paveTex, roughness: .9, ...pOff(1) })); plaza.material.map = photoTex('granite') || paveTexP.clone(); plaza.material.map.repeat.set(30, 30); plaza.position.y = .012; plaza.receiveShadow = true; G.add(plaza); // yolun altında kalsın
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; mesh(new THREE.CylinderGeometry(.18, .3, 9, 7), new THREE.MeshStandardMaterial({ color: 0x8a7258 }), Math.cos(a) * 30, 4.5, Math.sin(a) * 30, 0, G); const cr = mesh(new THREE.SphereGeometry(2.6, 8, 5), new THREE.MeshStandardMaterial({ color: 0x3f7a2a }), Math.cos(a) * 30, 9.4, Math.sin(a) * 30, 0, G); cr.scale.y = .45; }
  mesh(new THREE.CylinderGeometry(9, 9.5, .6, 8), stoneD, 0, .3, 0, 0, G);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; mesh(new THREE.CylinderGeometry(1.4, 1.6, 1, 10), stoneM, Math.cos(a) * 6, 1.1, Math.sin(a) * 6, 0, G); }
  const tiers = [[3.4, 7, stoneM], [3.0, 6, stoneD], [2.6, 5, stoneM], [2.3, 4, stoneD]]; let y = .6;
  tiers.forEach(([r, h, mt], i) => {
    mesh(new THREE.CylinderGeometry(r, r + .1, h, 8), mt, 0, y + h / 2, 0, Math.PI / 8, G);
    mesh(new THREE.CylinderGeometry(r + .45, r + .45, .45, 8), stoneM, 0, y + h, 0, Math.PI / 8, G);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; mesh(new THREE.BoxGeometry(.9, h * .55, .1), new THREE.MeshStandardMaterial({ color: 0x5a4a3a }), Math.sin(a) * (r * .93), y + h * .5, Math.cos(a) * (r * .93), a, G); }
    y += h + .45;
  });
  const clock = canvasTex(128, 128, (g) => { g.fillStyle = '#f7f1e1'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.fillRect(64 + Math.sin(a) * 48 - 2, 64 - Math.cos(a) * 48 - 2, 5, 5); } g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke(); }, false);
  const cm = new THREE.MeshStandardMaterial({ map: clock, transparent: true });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const c = mesh(new THREE.CircleGeometry(1.25, 24), cm, Math.sin(a) * 2.55, y - 2.4, Math.cos(a) * 2.55, a, G); }
  mesh(new THREE.SphereGeometry(1.7, 12, 8, 0, 6.3, 0, 1.6), new THREE.MeshStandardMaterial({ color: 0x8a9aa0, metalness: .5, roughness: .4 }), 0, y, 0, 0, G);
  mesh(new THREE.ConeGeometry(.25, 3, 6), new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: .8, roughness: .3 }), 0, y + 2.6, 0, 0, G);
}
// Yalı Camii — çinili sekizgen küçük cami + minare
{
  const G = place(FINISH_S + 20, -16); landmarks.push(['cami', FINISH_S + 20]);
  const tile = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e9e3d4'; g.fillRect(0, 0, w, h); for (let y = 30; y < 110; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = pick(['#1c7fa6', '#2aa198', '#1e5f9a', '#46b5c9']); g.fillRect(x + 2, y + 2, 12, 12); } g.fillStyle = '#2c3e50'; for (let x = 20; x < w; x += 64) { g.beginPath(); g.ellipse(x + 12, 60, 10, 22, 0, 0, 7); g.fill(); } });
  tile.repeat.set(2, 1);
  mesh(new THREE.CylinderGeometry(6, 6, 7, 8), new THREE.MeshStandardMaterial({ map: tile, roughness: .6 }), 0, 3.5, 0, Math.PI / 8, G);
  mesh(new THREE.SphereGeometry(5, 16, 8, 0, 6.3, 0, 1.57), new THREE.MeshStandardMaterial({ color: 0x9aa6aa, metalness: .4, roughness: .5 }), 0, 7, 0, 0, G);
  mesh(new THREE.CylinderGeometry(.8, .9, 22, 10), stoneM, 7.5, 11, 0, 0, G);
  mesh(new THREE.CylinderGeometry(1.2, 1.2, .5, 10), stoneM, 7.5, 18, 0, 0, G);
  mesh(new THREE.ConeGeometry(.9, 4, 10), new THREE.MeshStandardMaterial({ color: 0x8a9aa0, metalness: .5 }), 7.5, 24, 0, 0, G);
}
// Konak Pier — denize uzanan uzun, kemer çatılı tarihi bina
{
  const G = place(FINISH_S - 60, 42); landmarks.push(['kon', FINISH_S - 60]);
  mesh(new THREE.BoxGeometry(26, 1, 120), stoneD, 0, -.2, 0, 0, G);
  // taş cephe + demir doğramalı kemerli büyük pencereler (19. yy gümrük binası havası)
  const archT = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ece3cf'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1);
    for (let i = 0; i < 2; i++) { const x = 20 + i * 128, ww = 88;
      g.fillStyle = '#d6c9ad'; g.fillRect(x - 8, 26, ww + 16, 96); g.beginPath(); g.arc(x + ww / 2, 30, ww / 2 + 8, Math.PI, 0); g.fill();
      const gr = g.createLinearGradient(0, 20, 0, 118); gr.addColorStop(0, '#8fb0c0'); gr.addColorStop(1, '#2f414c'); g.fillStyle = gr; g.fillRect(x, 30, ww, 88); g.beginPath(); g.arc(x + ww / 2, 30, ww / 2, Math.PI, 0); g.fill();
      g.strokeStyle = '#2c3a40'; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * ww / 4, -10); g.lineTo(x + k * ww / 4, 118); g.stroke(); } for (let y = 50; y < 118; y += 22) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + ww, y); g.stroke(); }
      g.beginPath(); g.arc(x + ww / 2, 30, ww / 2, Math.PI, 0); g.stroke(); }
    g.fillStyle = '#c9b791'; g.fillRect(0, 120, w, 8);
  }); archT.repeat.set(10, 1);
  const pierM = new THREE.MeshStandardMaterial({ map: archT, roughness: .75 }), pierE = new THREE.MeshStandardMaterial({ color: 0xece3cf, roughness: .8 });
  mesh(new THREE.BoxGeometry(22, 8, 110), [pierM, pierM, pierE, pierE, pierE, pierE], 0, 4, 0, 0, G);
  for (const z of [-55.3, 55.3]) { const pd = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, .6, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, .5, 1), pierE); pd.position.set(0, 8.6, z); G.add(pd); }
  const roof = new THREE.CylinderGeometry(11.5, 11.5, 112, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0); roof.scale(1, .35, 1);
  mesh(roof, new THREE.MeshStandardMaterial({ color: 0x6f8a8c, metalness: .5, roughness: .45 }), 0, 8, 0, 0, G);
  for (let z = -50; z <= 50; z += 10) mesh(new THREE.BoxGeometry(22.4, 4, .5), new THREE.MeshStandardMaterial({ color: 0x3e5560, metalness: .3 }), 0, 4, z, 0, G);
}
// Pasaport İskelesi — vapur iskelesi
{
  const G = place(1360, 44); landmarks.push(['pas', 1360]);
  mesh(new THREE.BoxGeometry(18, .8, 36), stoneD, 0, -.1, 0, 0, G);
  mesh(new THREE.BoxGeometry(14, 6, 14), new THREE.MeshStandardMaterial({ color: 0xf3efe5 }), 0, 3, -4, 0, G);
  mesh(new THREE.ConeGeometry(11, 3.4, 4), new THREE.MeshStandardMaterial({ color: 0xa8492f, roughness: .7 }), 0, 7.7, -4, Math.PI / 4, G);
  mesh(new THREE.BoxGeometry(3, 4, 3), new THREE.MeshStandardMaterial({ color: 0xf3efe5 }), 0, 10.5, -4, 0, G);
  const sign = canvasTex(256, 64, (g) => { g.fillStyle = '#1e4f8a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PASAPORT', 128, 34); }, false);
  mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshStandardMaterial({ map: sign }), 0, 5, -11.05, Math.PI, G);
}
// Cumhuriyet Meydanı — anıt (yüksek kaide, bronz atlı figür soyut)
{
  const G = place(840, -40); landmarks.push(['cum', 840]);
  mesh(new THREE.BoxGeometry(46, .3, 60), new THREE.MeshStandardMaterial({ map: paveTex, roughness: .9 }), 0, .15, 0, 0, G);
  mesh(new THREE.CylinderGeometry(3.6, 4.2, 2, 8), stoneM, 0, 1, 0, 0, G);
  mesh(new THREE.BoxGeometry(2.4, 13, 2.4), stoneM, 0, 8, 0, 0, G);
  const br = new THREE.MeshStandardMaterial({ color: 0x5a4630, metalness: .7, roughness: .35 });
  mesh(new THREE.BoxGeometry(1.4, 1.4, 3.6), br, 0, 15.4, 0, 0, G); mesh(new THREE.BoxGeometry(.9, 1.6, .9), br, 0, 16.6, 1.6, 0, G);
  [[-.4, 1.2], [.4, 1.2], [-.4, -1.2], [.4, -1.2]].forEach(([x, z]) => mesh(new THREE.BoxGeometry(.3, 1.6, .3), br, x, 14, z, 0, G));
  mesh(new THREE.BoxGeometry(.7, 1.6, .6), br, 0, 17, -.2, 0, G); mesh(new THREE.SphereGeometry(.3, 8, 6), br, 0, 18, -.2, 0, G);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mesh(new THREE.CylinderGeometry(.1, .1, 9, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: .6 }), Math.cos(a) * 16, 4.5, Math.sin(a) * 16, 0, G); }
}
// Gündoğdu — dev bayrak direği
const flagGeo = new THREE.PlaneGeometry(24, 16, 24, 8);
const flagBase = flagGeo.attributes.position.array.slice();
{
  const G = place(S0 + 40, 19); landmarks.push(['gun', S0 + 40]);
  mesh(new THREE.CylinderGeometry(.35, .6, 60, 10), new THREE.MeshStandardMaterial({ color: 0xdedede, metalness: .7, roughness: .3 }), 0, 30, 0, 0, G);
  const fl = canvasTex(384, 256, (g) => {
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#fff'; g.beginPath(); g.arc(136, 128, 64, 0, 7); g.fill();
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(152, 128, 51, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 32, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(222 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
  }, false);
  flagGeo.translate(12, 0, 0); flagBase.set(flagGeo.attributes.position.array);
  const f = mesh(flagGeo, new THREE.MeshStandardMaterial({ map: fl, side: THREE.DoubleSide, roughness: .8 }), 0, 51, 0, 0, G);
  f.rotation.y = Math.atan2(SUN_DIR.z, -SUN_DIR.x) - G.rotation.y + Math.PI; // rüzgar (imbat) denizden
  mesh(new THREE.CylinderGeometry(14, 14, .25, 24), new THREE.MeshStandardMaterial({ map: paveTex }), 0, .13, 0, 0, G);
}
// başlangıç kapısı
function gantry(s, label, col) {
  const G = place(s, 0);
  const pm = new THREE.MeshStandardMaterial({ color: 0x222831, metalness: .6, roughness: .4 });
  mesh(new THREE.BoxGeometry(.6, 7, .6), pm, ROAD + 1.8, 3.5, 0, 0, G); mesh(new THREE.BoxGeometry(.6, 7, .6), pm, -ROAD - 1.8, 3.5, 0, 0, G);
  const t = canvasTex(1024, 96, (g) => { g.fillStyle = col; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#fff'; g.font = 'italic 900 62px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 512, 52); }, false);
  const bm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 });
  mesh(new THREE.BoxGeometry(2 * ROAD + 4.2, 1.8, .4), [pm, pm, pm, pm, bm, bm], 0, 7.4, 0, 0, G);
  return G;
}
const startGate = gantry(START_S + 1.5, 'KORDON SPRINT', '#e85d04');
const konakGate = gantry(TURN_K - 38, 'KONAK · SAAT KULESİ', '#0b6e4f');
const konakLine = ribbon(-ROAD, ROAD, .04, new THREE.MeshStandardMaterial({ map: checkTex, ...pOff(5) }), 1e9, TURN_K - 39.5, TURN_K - 36.5, 3);

// ---------- Kordon çiminde oturan insanlar (gün batımı keyfi) + çim öbekleri ----------
if (Q > 0) {
  const P = [], Hd = [], M = [];
  const n = [0, 140, 320][Q];
  for (let i = 0; i < n * 2 && P.length < n; i++) {
    const s = 30 + rnd() * (TOTAL - 60); if (inGap(s, 1)) continue;
    const d = 16.5 + rnd() * 6.5, grp = 1 + Math.floor(rnd() * 3), face = rnd() * .8 - .4; // denize bakarak otururlar
    const blanket = rnd() < .35; if (blanket) { const p = at(s, d); M.push({ x: p.x, y: .13, z: p.z, ry: p.h + rnd(), c: pick([0xc0392b, 0x2a6f97, 0xe9c46a, 0x6d597a, 0xf1faee]) }); }
    for (let k = 0; k < grp; k++) { const p = at(s + (k - grp / 2) * .75, d + (rnd() - .5) * .4); const ry = p.h + Math.PI / 2 + face + (rnd() - .5) * .3;
      P.push({ x: p.x, y: .12, z: p.z, ry, c: pick([0xe63946, 0x2a9d8f, 0xf4a261, 0x264653, 0xffffff, 0x1d3557, 0xffd23f, 0xe5e5e5, 0x111111, 0x6c757d]) });
      Hd.push({ x: p.x - Math.sin(ry) * .05, y: .12 + .98, z: p.z - Math.cos(ry) * .05, c: pick([0xe0b896, 0xc99a74, 0xa8795a, 0xf1cfb0]) }); }
  }
  const vc = (g, k) => { g.deleteAttribute('uv'); g = g.index ? g.toNonIndexed() : g; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(k), 3)); return g; };
  const sitG = mergeGeometries([vc(new THREE.CylinderGeometry(.2, .16, .55, 6).translate(0, .55, -.05), 1), vc(new THREE.BoxGeometry(.32, .16, .55).translate(0, .14, .2), .3), vc(new THREE.BoxGeometry(.3, .4, .13).translate(0, .25, .5), .28)]);
  inst(sitG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), P);
  inst(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshStandardMaterial({ roughness: .7 }), Hd);
  inst(new THREE.BoxGeometry(1.6, .02, 1.3), new THREE.MeshStandardMaterial({ roughness: 1 }), M, false);
}
// ---------- seyirciler (sabit, el sallayan) ----------
const crowd = [];
{
  const spots = [[START_S - 20, START_S + 30], [S0 + 10, S0 + 80], [800, 880], [1330, 1400], [FINISH_S - 95, FINISH_S - 45], [420, 450], [1050, 1080], [1640, 1670]];
  spots.forEach(([a, b]) => { for (let s = a; s < b; s += 1.3 + rnd() * 1.6) for (const sd of [1, -1]) { if (rnd() < .3) continue; const p = at(s, sd * (ROAD + 2 + rnd() * 2.5)); crowd.push({ x: p.x, z: p.z, ry: p.h + (sd > 0 ? -Math.PI / 2 : Math.PI / 2), ph: rnd() * 6, sp: 4 + rnd() * 4, wave: rnd() < .55, h: .9 + rnd() * .2, shirt: pick([0xe63946, 0x2a9d8f, 0xf4a261, 0x264653, 0xffffff, 0x1d3557, 0xffd23f, 0x8e44ad, 0x111111]), skin: pick([0xe0b896, 0xc99a74, 0xa8795a, 0xf1cfb0]) }); } });
}
// seyirci: kapsül gövde + omuzlar, ayrı pantolon, oval baş + saç, iki kol (biri sallanır)
const crowdGeo = (() => {
  const t = new THREE.CapsuleGeometry(.16, .4, 4, 12).scale(1.3, 1, .75).translate(0, 1.15, 0);
  const sh = new THREE.CapsuleGeometry(.07, .34, 3, 8).rotateZ(Math.PI / 2).translate(0, 1.36, 0);
  const arm = new THREE.CapsuleGeometry(.055, .5, 3, 8).rotateZ(-.12).translate(.27, 1.05, 0);
  return mergeGeometries([t, sh, arm].map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
})();
const legGeo = mergeGeometries([-1, 1].map(k => { const g = new THREE.CapsuleGeometry(.075, .7, 3, 8).translate(k * .095, .44, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); }).concat([(() => { const g = new THREE.CapsuleGeometry(.14, .12, 3, 8).scale(1.3, 1, .8).translate(0, .86, 0); g.deleteAttribute('uv'); return g.toNonIndexed(); })()]));
const crowdBody = new THREE.InstancedMesh(crowdGeo, new THREE.MeshStandardMaterial({ roughness: .85 }), crowd.length);
const crowdLegs = new THREE.InstancedMesh(legGeo, new THREE.MeshStandardMaterial({ roughness: .9 }), crowd.length);
const crowdHead = new THREE.InstancedMesh(new THREE.SphereGeometry(.105, 14, 10).scale(1, 1.18, 1.05), new THREE.MeshStandardMaterial({ roughness: .6 }), crowd.length);
const crowdHair = new THREE.InstancedMesh(new THREE.SphereGeometry(.115, 12, 8, 0, 6.3, 0, 1.75).scale(1, 1.12, 1.08).translate(0, .02, -.01), new THREE.MeshStandardMaterial({ roughness: .7 }), crowd.length);
const crowdArm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.055, .5, 3, 8).translate(0, .3, 0), new THREE.MeshStandardMaterial({ roughness: .7 }), crowd.length);
crowd.forEach((c, i) => { crowdBody.setColorAt(i, new THREE.Color(c.shirt)); crowdLegs.setColorAt(i, new THREE.Color(pick([0x23304a, 0x2b2b2e, 0x4a4036, 0x6b6f75, 0x1d2a3a, 0xc8bfae]))); crowdHead.setColorAt(i, new THREE.Color(c.skin)); crowdHair.setColorAt(i, new THREE.Color(pick([0x1a1410, 0x2b1d14, 0x3d2a1a, 0x101010, 0x6a4a2a, 0x8a8a88]))); crowdArm.setColorAt(i, new THREE.Color(c.skin)); });
[crowdBody, crowdLegs, crowdHead, crowdHair, crowdArm].forEach(m => { m.castShadow = true; scene.add(m); });
let crowdExcite = 0;
function crowdTick(t) {
  // serbest sürüşte ve menüde yarış seyircisi, başlangıç/Konak kapıları yok (hedef görsel: sakin Kordon)
  const rc = !ROAM && state !== 'menu'; if (crowdBody.visible !== rc) { [crowdBody, crowdLegs, crowdHead, crowdHair, crowdArm, startGate, konakGate, konakLine].forEach(m => m.visible = rc); }
  if (!rc) return;
  const ex = 1 + crowdExcite * 1.5;
  crowd.forEach((c, i) => {
    const jump = c.wave ? Math.max(0, Math.sin(t * c.sp * .5 + c.ph)) * .12 * ex : 0, y0 = .12 + jump;
    _q.setFromAxisAngle(_v.set(0, 1, 0), c.ry);
    const CW = STYLE_FLAT ? 1.3 : 1, CH = STYLE_FLAT ? .78 : 1, HS = STYLE_FLAT ? 1.6 : 1, h = c.h * CH; // Bruno tarzı: tıknaz gövde, iri kafa
    _m.compose(_v.set(c.x, y0, c.z), _q, _s.set(CW, h, CW)); crowdBody.setMatrixAt(i, _m); crowdLegs.setMatrixAt(i, _m);
    _m.compose(_v.set(c.x, y0 + h * 1.62 + (HS - 1) * .14, c.z), _q, _s.set(HS, HS, HS)); crowdHead.setMatrixAt(i, _m); crowdHair.setMatrixAt(i, _m);
    const sh = h * 1.36 + y0, ox = -Math.cos(c.ry) * .27 * CW, oz = Math.sin(c.ry) * .27 * CW;
    _e.set(0, c.ry, c.wave ? -(Math.PI * .85 + Math.sin(t * c.sp + c.ph) * .45 * ex) : -.12, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_v.set(c.x + ox, sh, c.z + oz), _q, _s.set(1, c.wave ? 1 : -1, 1)); crowdArm.setMatrixAt(i, _m);
  });
  [crowdBody, crowdLegs, crowdHead, crowdHair, crowdArm].forEach(m => m.instanceMatrix.needsUpdate = true);
}

// ---------- vapurlar, yelkenliler, martılar ----------
function ferry() {
  const g = new THREE.Group();
  // yuvarlak burunlu gövde (ekstrüzyon), lacivert alt + beyaz üst, pencere bandı, iki güverte, baca
  const hull = (w, l, r) => { const sh = new THREE.Shape(), hw = w / 2, hl = l / 2; sh.moveTo(-hw, -hl + r); sh.quadraticCurveTo(-hw, -hl, -hw + r, -hl); sh.lineTo(hw - r, -hl); sh.quadraticCurveTo(hw, -hl, hw, -hl + r); sh.lineTo(hw, hl - r * 1.6); sh.quadraticCurveTo(hw, hl, 0, hl + r * .4); sh.quadraticCurveTo(-hw, hl, -hw, hl - r * 1.6); sh.closePath(); return sh; };
  const ext = (w, l, r, h) => new THREE.ExtrudeGeometry(hull(w, l, r), { depth: h, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2);
  const win = canvasTex(512, 32, (c, w, h) => { c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2a36'; for (let x = 6; x < w; x += 22) c.fillRect(x, 8, 16, 16); }, false); win.wrapS = win.wrapT = THREE.RepeatWrapping; win.repeat.set(1 / 22, 1 / 2.2);
  const wM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), nM = new THREE.MeshStandardMaterial({ color: 0x1b3e6e, roughness: .5 }), aM = new THREE.MeshStandardMaterial({ color: 0xff5b1f, roughness: .5 });
  mesh(ext(10, 38, 3, 1.8), nM, 0, -.6, 0, 0, g);
  mesh(ext(10.05, 38.05, 3, .35), aM, 0, 1.2, 0, 0, g);
  mesh(ext(10, 38, 3, 1.5), wM, 0, 1.55, 0, 0, g);
  const bandM = new THREE.MeshStandardMaterial({ map: win, roughness: .4 });
  mesh(ext(8.4, 30, 2.4, 2.2), [wM, bandM], 0, 3.05, -1, 0, g);
  mesh(ext(6.6, 16, 2, 2), [wM, bandM], 0, 5.25, -3, 0, g);
  mesh(new THREE.BoxGeometry(6.8, .25, 16.4), wM, 0, 7.3, -3, 0, g);
  mesh(new THREE.BoxGeometry(4.2, 1.6, 3.4), [wM, wM, wM, wM, bandM, bandM], 0, 8.1, 4.4, 0, g); // köprü üstü
  mesh(new THREE.CylinderGeometry(.85, 1, 3.2, 14), wM, 0, 9, -6, 0, g);
  mesh(new THREE.CylinderGeometry(.87, .87, .7, 14), nM, 0, 10.3, -6, 0, g);
  scene.add(g); return g;
}
const ferries = [ferry(), ferry(), ferry()];
const ferryPaths = [null, [-900, 1400, 1100, .007, 2], [-500, 2100, 700, .012, 4]]; // 0: kıyıya yakın, Kordon boyunca gidip gelen vapur
const boats = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group(); const p = at(rnd() * TOTAL, 70 + rnd() * 400);
  mesh(new THREE.BoxGeometry(2.2, 1, 7), new THREE.MeshStandardMaterial({ color: 0xf4f4f4 }), 0, .2, 0, 0, g);
  const sail = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1, -2.5), new THREE.Vector3(0, 1, 2), new THREE.Vector3(0, 10, 1)]); sail.computeVertexNormals();
  mesh(sail, new THREE.MeshStandardMaterial({ color: 0xfaf6ee, side: THREE.DoubleSide }), 0, 0, 0, 0, g);
  g.position.set(p.x, -1, p.z); g.rotation.y = rnd() * 6; g.userData.ph = rnd() * 6; scene.add(g); boats.push(g);
}
const gulls = [];
{
  const gg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.9, .25, 0), new THREE.Vector3(0, 0, .2), new THREE.Vector3(0, 0, -.2), new THREE.Vector3(.9, .25, 0), new THREE.Vector3(0, 0, .2), new THREE.Vector3(0, 0, -.2)]);
  gg.computeVertexNormals(); const gm = new THREE.MeshBasicMaterial({ color: 0xf8f8f8, side: THREE.DoubleSide });
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(gg, gm); m.userData = { s: rnd() * TOTAL, r: 10 + rnd() * 25, ph: rnd() * 6, sp: .3 + rnd() * .3, y: 12 + rnd() * 18 }; scene.add(m); gulls.push(m); }
}

// ---------- low-poly bulutlar ----------
const CLOUD_M = new THREE.MeshLambertMaterial({ color: 0xffd2a8, emissive: 0xff9a5a, emissiveIntensity: .35, flatShading: true, fog: false });
// ---------- Kordon tramvayı (kırmızı, gidip gelen) ----------
const tram = new THREE.Group();
{
  const red = new THREE.MeshLambertMaterial({ color: 0xc8302a, flatShading: true }), win = new THREE.MeshLambertMaterial({ color: 0x23323c, flatShading: true }), wh = new THREE.MeshLambertMaterial({ color: 0xf1ece2, flatShading: true }), dk = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
  for (const z of [-7.6, 0, 7.6]) {
    const car = new THREE.Group(); car.position.z = z; tram.add(car);
    mesh(new THREE.BoxGeometry(2.5, 1.2, 7.4), red, 0, 1.0, 0, 0, car);
    mesh(new THREE.BoxGeometry(2.52, 1.05, 7.0), win, 0, 2.15, 0, 0, car);
    mesh(new THREE.BoxGeometry(2.5, .5, 7.4), red, 0, 2.9, 0, 0, car);
    mesh(new THREE.BoxGeometry(2.3, .25, 7.2), wh, 0, 3.25, 0, 0, car);
    mesh(new THREE.BoxGeometry(2.54, .12, 7.42), wh, 0, 1.62, 0, 0, car);
  }
  for (const s of [1, -1]) { mesh(new THREE.BoxGeometry(2.3, 2.2, 1.2).translate(0, 0, 0), red, 0, 1.6, s * 11.6, 0, tram); mesh(new THREE.BoxGeometry(2.1, 1.0, .1), win, 0, 2.2, s * 12.22, 0, tram); }
  mesh(new THREE.BoxGeometry(.08, .9, .08), dk, 0, 3.8, 0, 0, tram); mesh(new THREE.BoxGeometry(1.4, .06, .3), dk, 0, 4.25, 0, 0, tram);
  scene.add(tram);
}
const TRAM = { s: 220, dir: 1, a: FINISH_S - 70, b: TURN_A + 45 };
function tramTick(dt) {
  TRAM.s += TRAM.dir * 8 * dt; if (TRAM.s > TRAM.a) TRAM.dir = -1; if (TRAM.s < TRAM.b) TRAM.dir = 1;
  const p = at(TRAM.s, -13); tram.position.set(p.x, .1, p.z); tram.rotation.y = p.h;
}

// ---------- gerçekçi görünüm: tüm malzemeler PBR (MeshStandard) + gökyüzü ortam ışığı; telefonda (Düşük) yumuşak Lambert ----------
const RZ_CACHE = new Map();
const PBR = Q > 0;
function realMat(m) {
  if (!m || m.userData?.rz || m.isShaderMaterial || m.isMeshBasicMaterial || m.isSpriteMaterial || m.isMeshPhongMaterial) return m;
  if (RZ_CACHE.has(m)) return RZ_CACHE.get(m);
  const o = { color: m.color, map: m.map, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaMap: m.alphaMap, alphaTest: m.alphaTest,
    emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, fog: m.fog };
  const nm = m.map && m.map.userData && m.map.userData.n && m.map.userData.n.isTexture ? m.map.userData.n : null;
  let n;
  const rm = m.map && m.map.userData && m.map.userData.r ? m.map.userData.r : null;
  if (PBR) { n = new THREE.MeshStandardMaterial({ ...o, roughness: rm ? 1 : (m.roughness ?? .85), metalness: m.metalness ?? 0, normalMap: nm || null, roughnessMap: rm }); if (nm) { nm.repeat.copy(m.map.repeat); n.normalScale.setScalar(m.map.userData.ns ?? .8); } if (rm) rm.repeat.copy(m.map.repeat); }
  else n = new THREE.MeshLambertMaterial(o);
  n.userData = { ...m.userData, rz: 1 }; RZ_CACHE.set(m, n); return n;
}
function realism(root = scene) { root.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(realMat) : realMat(o.material); }); }
realism();
// uzak manzara (dağlar, Karşıyaka, Bayraklı): normal sis yerine hafif hava perspektifi, böylece sisin ardında kaybolmaz
function farHaze(m, n0, n1, k) {
  m.onBeforeCompile = sh => { toonOBC(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, ${k.toFixed(2)} * smoothstep(${n0.toFixed(1)}, ${n1.toFixed(1)}, vFogDepth));
#endif`); };
  m.customProgramCacheKey = () => 'haze' + n0 + n1 + k; m.needsUpdate = true;
}
scene.traverse(o => { const f = o.isMesh && o.material?.userData?.far; if (f) farHaze(o.material, ...f); });
// ---------- TUR PİSTİ: deniz şeridinden Konak'a, göbekten dön, şehir şeridinden Alsancak'a ----------
// Dünya (yol, binalar) yukarıdaki at()/PX ile kuruldu. Yarış bundan sonra kendi kapalı eğrisini kullanır: rat(), rnear(), rframe().
const LANE = 4.25, LIM = 2.8; let LAPS = 3; // LIM: araba merkezinin şerit ortasından en fazla sapması (refüj/kaldırıma değene kadar)
const atW = at; // dünya koordinatı (simgeler, kamera, tramvay için)
const loop = [];
{
  const P = (s, d) => { const p = at(s, d); loop.push(new THREE.Vector3(p.x, 0, p.z)); };
  const bulb = (s, dir) => { const c = at(s, 0), fx = Math.sin(c.h) * dir, fz = Math.cos(c.h) * dir; for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI, sd = Math.cos(t) * RB * dir; loop.push(new THREE.Vector3(c.x + c.wx * sd + fx * Math.sin(t) * RB, 0, c.z + c.wz * sd + fz * Math.sin(t) * RB)); } };
  const [oa, ob] = DETOURS[0], [ra, rb] = DETOURS[1];
  for (let s = TURN_A + 30; s <= TURN_K - 30; s += 16) {
    if (s > oa - 30 && s < ob + 30) continue;
    if (s >= oa - 30 - 16 && s <= oa - 30) { // gidiş: sola, ara sokağa dal; arka caddeden git; sonraki sokaktan Kordon'a çık
      P(oa - 28, LANE); P(oa - 15, 1.5); P(oa - 6, -6.5); P(oa, -14); P(oa, -26); P(oa + 2, -37); P(oa + 10, BACK_D);
      for (let q = oa + 26; q <= ob - 26; q += 16) P(q, BACK_D);
      P(ob - 10, BACK_D); P(ob - 2, -37); P(ob, -26); P(ob, -14); P(ob + 6, -6.5); P(ob + 15, 1.5); P(ob + 28, LANE);
    } else P(s, LANE);
  }
  P(TURN_K - 14, 6.2); bulb(TURN_K, 1); P(TURN_K - 14, -6.2);
  for (let s = TURN_K - 30; s >= TURN_A + 30; s -= 16) {
    if (s > ra - 30 && s < rb + 30) continue;
    if (s <= rb + 30 + 16 && s >= rb + 30) { // dönüş: sağa ara sokağa, arka caddeden geri, Kordon'a çık
      P(rb + 26, -LANE); P(rb + 12, -6); P(rb + 3, -10); P(rb, -18); P(rb, -28); P(rb - 2, -37); P(rb - 10, BACK_D);
      for (let q = rb - 26; q >= ra + 26; q -= 16) P(q, BACK_D);
      P(ra + 10, BACK_D); P(ra + 2, -37); P(ra, -28); P(ra, -18); P(ra - 3, -10); P(ra - 12, -6); P(ra - 26, -LANE);
    } else P(s, -LANE);
  }
  P(TURN_A + 14, -6.2); bulb(TURN_A, -1); P(TURN_A + 14, 6.2);
}
const rcurve = new THREE.CatmullRomCurve3(loop, true, 'centripetal');
const LOOP_L = rcurve.getLength(), RN = Math.floor(LOOP_L / STEP), RSTEP = LOOP_L / RN;
const RX = new Float32Array(RN), RZ = new Float32Array(RN), RH = new Float32Array(RN), RC = new Float32Array(RN);
rcurve.getSpacedPoints(RN).slice(0, RN).forEach((p, i) => { RX[i] = p.x; RZ[i] = p.z; });
const wrapI = i => ((i % RN) + RN) % RN, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
for (let i = 0; i < RN; i++) { const a = wrapI(i - 1), b = wrapI(i + 1); RH[i] = Math.atan2(RX[b] - RX[a], RZ[b] - RZ[a]); }
for (let i = 0; i < RN; i++) RC[i] = wrapA(RH[wrapI(i + 4)] - RH[wrapI(i - 4)]) / (8 * RSTEP);
// yarış konumu: s sürekli artar (turlar boyunca), d>0 = yönün solu değil, eğrinin "deniz tarafı" (gidişte deniz, dönüşte şehir)
function rat(s, d = 0, out = {}) {
  const f = (((s / RSTEP) % RN) + RN) % RN, i = Math.floor(f), t = f - i, j = wrapI(i + 1);
  const h = RH[i] + wrapA(RH[j] - RH[i]) * t, x = lerp(RX[i], RX[j], t), z = lerp(RZ[i], RZ[j], t);
  const wx = -Math.cos(h), wz = Math.sin(h); out.x = x + wx * d; out.z = z + wz * d; out.h = h; out.wx = wx; out.wz = wz; return out;
}
function rnear(x, z, hint) { let best = hint, bd = 1e9; for (let k = -40; k <= 40; k++) { const i = wrapI(hint + k), dx = x - RX[i], dz = z - RZ[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } } return best; }
function rframe(i, x, z) { const h = RH[i], wx = -Math.cos(h), wz = Math.sin(h), tx = Math.sin(h), tz = Math.cos(h); const dx = x - RX[i], dz = z - RZ[i]; return { d: dx * wx + dz * wz, s: i * RSTEP + dx * tx + dz * tz }; }
// tüm turda en yakın nokta (oyuncu hangi şeritteyse orası: karşı şeride geçince de doğru)
function rnearG(x, z) { let best = 0, bd = 1e18; for (let i = 0; i < RN; i += 3) { const dx = x - RX[i], dz = z - RZ[i], dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } } return rnear(x, z, best); }
// dünya yolu sınırı: iki taraf kaldırım, iki uçtaki dönüş göbeklerinin adası. Refüj üstünden geçilebilir.
function nearestW(x, z, hint) { let i = nearest(x, z, hint ?? 0); const dx = x - PX[i], dz = z - PZ[i]; if (hint === undefined || dx * dx + dz * dz > 400) { let bd = 1e18; for (let k = 0; k <= N; k += 2) { const ex = x - PX[k], ez = z - PZ[k], dd = ex * ex + ez * ez; if (dd < bd) { bd = dd; i = k; } } i = nearest(x, z, i); } return i; }
const STREETS = []; // [x0,z0,x1,z1,hw] kapsül parçaları
{ const seg = (p, q) => STREETS.push([p.x, p.z, q.x, q.z, ST_HW]);
  CONNS.forEach(c => seg(at(c, -ROAD + 1), at(c, BACK_D)));
  DETOURS.forEach(([a, b]) => { for (let s = a; s < b; s += 8) seg(at(s, BACK_D), at(Math.min(b, s + 8), BACK_D)); }); }
function streetBound(x, z) { let best = null;
  for (const S of STREETS) { const ex = S[2] - S[0], ez = S[3] - S[1], L2 = ex * ex + ez * ez; let t = ((x - S[0]) * ex + (z - S[1]) * ez) / L2; t = clamp(t, 0, 1);
    const cx = S[0] + ex * t, cz = S[1] + ez * t, dx = cx - x, dz = cz - z, dist = Math.hypot(dx, dz), pen = dist - (S[4] - .95);
    if (pen <= 0) return 0; if (dist < 30 && (!best || pen < best.pen)) best = { nx: dx / dist, nz: dz / dist, pen }; }
  return best; }
function roadBound(x, z, i) {
  const SB = streetBound(x, z); if (SB === 0) return null;
  const RB0 = roadBound0(x, z, i); if (!RB0) return null;
  return SB && SB.pen < RB0.pen ? SB : RB0;
}
function roadBound0(x, z, i) {
  for (const ts of [TURN_A, TURN_K]) { const c = at(ts, 0), dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz) || 1e-3;
    const RI = RB - 4.2 + 1.0; if (r < RI) return { nx: dx / r, nz: dz / r, pen: RI - r };
    if (r < RB + 4.6 - 1.0) return null; }
  const f = frame(i, x, z), WL = ROAD - .95;
  if (Math.abs(f.d) > WL) { const sg = Math.sign(f.d), h = HD[i]; return { nx: Math.cos(h) * sg, nz: -Math.sin(h) * sg, pen: Math.abs(f.d) - WL }; }
  return null;
}
const curvAt = s => RC[wrapI(Math.round(s / RSTEP))];
// yarış başlangıç çizgisi (dünyadaki START_S, deniz şeridi) ve bitiş = 3 tur sonra aynı çizgi
const loopS = (ws, d) => { const p = at(ws, d); let b = 0, bd = 1e9; for (let i = 0; i < RN; i++) { const q = (RX[i] - p.x) ** 2 + (RZ[i] - p.z) ** 2; if (q < bd) { bd = q; b = i; } } return b * RSTEP; };
let START_R = loopS(START_S, LANE), FINISH_R = START_R + LAPS * LOOP_L;
// ---------- yarışlar, gün saatleri, zorluk (oyuncu seçmez: çark rastgele verir) ----------
const RACES = [
  { id: 'tur', w: 40, laps: 3, a: [START_S, LANE], tr: 'Kordon Turu', en: 'Kordon Loop', dtr: '3 tur · Alsancak ⇄ Konak', den: '3 laps · Alsancak ⇄ Konak' },
  { id: 'sprint', w: 32, laps: 1, a: [START_S, LANE], b: [TURN_K - 38, LANE], tr: 'Saat Kulesi Sprinti', en: 'Clock Tower Sprint', dtr: 'Alsancak → Konak', den: 'Alsancak → Konak' },
  { id: 'donus', w: 28, laps: 1, a: [TURN_K - 38, -LANE], b: [START_S, -LANE], tr: 'Konak Dönüşü', en: 'Konak Return', dtr: 'Konak → Alsancak, deniz solda', den: 'Konak → Alsancak, sea on the left' },
];
const TIMES = [
  { id: 'sunset', w: 45, tr: 'Gün batımı', en: 'Sunset', icon: '🌅' },
  { id: 'day', w: 35, tr: 'Öğle', en: 'Midday', icon: '☀️' },
];
const LEVELS = [
  { id: 'easy', w: 30, k: .955, tr: 'Kolay', en: 'Easy', icon: '🙂' },
  { id: 'norm', w: 50, k: 1, tr: 'Normal', en: 'Normal', icon: '😤' },
  { id: 'hard', w: 20, k: 1.045, tr: 'Zor', en: 'Hard', icon: '🔥', rare: true },
];
const RUN = { race: RACES[0], time: TIMES[0], lvl: LEVELS[1] };
function setRace(r) {
  RUN.race = r; LAPS = r.laps; START_R = loopS(r.a[0], r.a[1]);
  if (r.b) { FINISH_R = loopS(r.b[0], r.b[1]); while (FINISH_R <= START_R) FINISH_R += LOOP_L; } else FINISH_R = START_R + LAPS * LOOP_L;
  konakGate.visible = konakLine.visible = !!r.b;
}
const wpick = L => { let t = Math.random() * L.reduce((a, o) => a + o.w, 0); for (const o of L) { if ((t -= o.w) < 0) return o; } return L[0]; };
// gün saati: gökyüzü, ışık, sis, deniz, lambalar, pencereler
const tagged = tag => { const S = new Set(); scene.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => m && m.userData && m.userData.tag === tag && S.add(m)); }); return [...S]; };
const WIN_M = tagged('win'), LAMP_M = tagged('lamp');
const TOD = {
  sunset: { sun: [-0.78, 0.13, 0.5], zen: 0x4d8c9e, mid: 0xfabc75, hor: 0xff9e42, glow: 0xff9438, disc: 0xffd180, sz: .9965, sc: 0xffb472, si: 2.8, hs: 0xe6dcd2, hg: 0x8a7a70, hi: 1.75, fc: 0xffc89a, fi: 1.1, fog: 0xf3ad6e, sea: 0x2a9fb3, spec: 0xffb877, cl: 0xffd2a8, ce: 0xff9a5a, win: 0, lamp: .55, exp: 1, stars: 0 },
  day: { sun: [-0.45, 0.72, 0.35], zen: TOON ? 0x68acd4 : 0x3f86d6, mid: TOON ? 0xa8d5e2 : 0x9cc8ec, hor: TOON ? 0xeef0e4 : 0xd9ecf5, glow: 0xfff3d6, disc: 0xffffff, sz: .9975, sc: 0xfff4e0, si: 2.45, hs: 0xe9eef2, hg: 0x9a9384, hi: 1.9, fc: 0xffffff, fi: .7, fog: TOON ? 0xe2ebe6 : 0xc9e0ef, sea: TOON ? 0x63b6c9 : 0x1f8fb8, spec: 0xffffff, cl: 0xffffff, ce: 0x9ab8d0, win: 0, lamp: 0, exp: 1, stars: 0 },
  night: { sun: [0.35, 0.55, -0.4], zen: 0x070d24, mid: 0x14204a, hor: 0x2b3a6e, glow: 0x5a6aa8, disc: 0xf2f0ff, sz: .9988, sc: 0x9fb4ff, si: .55, hs: 0x5a6aa8, hg: 0x2a2630, hi: .95, fc: 0xffb070, fi: .35, fog: 0x1a2448, sea: 0x163a5c, spec: 0xffd090, cl: 0x2a3560, ce: 0x101830, win: 1, lamp: 2.4, exp: 1.05, stars: 1 },
};
function applyTime(tm) {
  RUN.time = tm; const c = TOD[tm.id];
  if (gradeP && STYLE_FLAT) gradeP.uniforms.uSat.value = tm.id === 'sunset' ? 1.08 : 1.24; // gün batımında fosforlu renk olmasın
  SUN_DIR.set(...c.sun).normalize();
  SKY.zen.value.set(c.zen); SKY.mid.value.set(c.mid); SKY.hor.value.set(c.hor); SKY.glow.value.set(c.glow); SKY.disc.value.set(c.disc); SKY.discSz.value = c.sz; SKY.stars.value = c.stars;
  sun.color.set(c.sc); sun.intensity = c.si; hemi.color.set(c.hs); hemi.groundColor.set(c.hg); hemi.intensity = c.hi * (PBR ? .32 : 1); scene.environmentIntensity = PBR ? .55 : 1; sun.intensity = c.si * (PBR ? 1.35 : 1); fill.intensity = c.fi * (PBR ? .5 : 1); fill.color.set(c.fc); fill.intensity = c.fi; TOON_U.uSunI.value = sun.intensity;
  scene.fog.color.set(c.fog); scene.fog.near = tm.id === 'day' ? 520 : 260; renderer.toneMappingExposure = c.exp * (PBR ? .9 : 1);
  [sea.material, seaFar.material].forEach(m => { m.color.set(c.sea); m.specular.set(c.spec).multiplyScalar(.55); });
  CLOUD_M.color.set(c.cl); CLOUD_M.emissive.set(c.ce); SKY.cloud.value.set(c.cl); SKY.cloudSh.value.set(c.ce).multiplyScalar(.8);
  WIN_M.forEach(m => m.emissiveIntensity = c.win * .9); LAMP_M.forEach(m => m.emissiveIntensity = c.lamp);
  cars.forEach(k => k.car.userData.head.visible = tm.id === 'night');
  $('c').dataset.time = tm.id; applyBloomTime(); updateSkyCube();
}
// dönüş göbekleri: asfalt daire + ortada palmiyeli ada
{
  const asph = new THREE.MeshLambertMaterial({ map: photoTex('asphalt') || roadTexP.clone(), ...pOff(3) }); asph.map.repeat.set(asph.map.userData.photo ? 7 : 3, asph.map.userData.photo ? 7 : 3); asph.map.needsUpdate = true;
  const edge = new THREE.MeshLambertMaterial({ color: 0xece8de, ...pOff(4) });
  const isl = new THREE.MeshLambertMaterial({ color: 0xd8d2c4, flatShading: true }), gr = new THREE.MeshLambertMaterial({ map: grassTex, flatShading: true });
  for (const s of [TURN_A, TURN_K]) {
    const c = at(s, 0);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(RB + 4.6, 28).rotateX(-Math.PI / 2), asph); disc.position.set(c.x, .17, c.z); disc.receiveShadow = true; scene.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(RB + 4.3, RB + 4.6, 28).rotateX(-Math.PI / 2), edge); ring.position.set(c.x, .19, c.z); scene.add(ring);
    mesh(new THREE.CylinderGeometry(RB - 4.2, RB - 4, .45, 14), isl, c.x, .22, c.z);
    mesh(new THREE.CylinderGeometry(RB - 4.5, RB - 4.5, .5, 14), gr, c.x, .25, c.z);
  }
}
// orta refüj: alçak beton + çim + bodur çalılar (pist sınırı artık görünür)
{
  const a = TURN_A + 15, b = TURN_K - 15;
  const top = new THREE.MeshLambertMaterial({ map: grassTex, color: 0xb4c4a0, ...pOff(4) });
  const side = new THREE.MeshLambertMaterial({ map: curbTex, flatShading: true });
  const segs = [a, ...CONNS.flatMap(c => [c - 16, c + 16]), b]; // ara sokak ağızlarında refüj açık
  for (let k = 0; k < segs.length; k += 2) { const a1 = segs[k], b1 = segs[k + 1];
    ribbon(-.55, .55, .2, top, 10, a1, b1, 4);
    ribbon(-.55, -.55, .2, side, 4, a1, b1, 4, .2); ribbon(.55, .55, .2, side, 4, a1, b1, 4, .2); }
  const L = []; for (let s0 = a + 4; s0 < b - 4; s0 += 7.5) { if (nearConn(s0, s0, 12)) continue; const p = at(s0, 0); L.push({ x: p.x, y: .45, z: p.z, ry: rnd() * 6, sc: .55 + rnd() * .25 }); }
  inst(leafCrown(.6, 14, 5).scale(1, .7, 1), LEAF_M, L.map(o => ({ ...o, c: pick([0xffffff, 0xe0ecd0, 0xf0f4e4]) })), true);
  // refüj uçlarında beyaz-kırmızı burun
  const nose = new THREE.MeshLambertMaterial({ color: 0xf2efe8, flatShading: true });
  for (const s0 of segs) { const p = at(s0, 0); mesh(new THREE.CylinderGeometry(.55, .55, .22, 10), nose, p.x, .11, p.z); }
}
// dönüş öncesi mavi oklar (yolda)
{
  const sh = new THREE.Shape([[-1.1, 0], [0, .8], [1.1, 0], [1.1, -.45], [0, .35], [-1.1, -.45]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).rotateY(Math.PI);
  const L = []; let last = -999;
  for (let s = 0; s < LOOP_L; s += 4) {
    const c = curvAt(s + 50);
    if (Math.abs(c) > .02 && s - last > 120) { last = s; for (let k = 0; k < 5; k++) { const p = rat(s + k * 6, 0); L.push({ x: p.x, y: .07, z: p.z, ry: p.h }); } }
  }
  inst(g, new THREE.MeshBasicMaterial({ color: 0x4fb3e8, transparent: true, opacity: .85, depthWrite: false, ...pOff(6) }), L, false);
}

realism(); // pist yapıları (refüj, göbekler) için ikinci geçiş
// ---------- arabalar (orijinal tasarım) ----------
// boya yansıması: sadece gökyüzünden küçük bir küp harita (ucuz, "vernik" parlaklığı)
const CAR_SHELLS = [], CAR_WHEEL = {};
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
function updateSkyCube() { skyCam.update(renderer, skyScene); if (PBR) { const old = envRT; envRT = pmrem.fromScene(skyScene, 0, 1, 7000); scene.environment = envRT.texture; old?.dispose(); } }
const plateTex = (txt) => canvasTex(128, 32, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#1d4fbf'; g.fillRect(0, 0, 14, 32); g.fillStyle = '#111'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 70, 17); }, false);
// Kendi tasarımımız "Körfez GT": kama burunlu, fastback, arkada tam genişlik ışık bandı. Gerçek bir modele benzemez.
// Gövde: kesit halkaları boyunca düşük poligonlu kabuk; her yüz palete göre renk alır (faset yama boya).
const CAR_RINGS_GT = [ // z, alt y, yan yarı genişlik, omuz y, üst yarı genişlik, üst y
  [-2.32, .30, .86, .74, .66, .88], [-2.0, .26, .93, .80, .74, .96], [-1.35, .24, .95, .82, .60, 1.16],
  [-.45, .24, .95, .83, .55, 1.30], [.35, .24, .95, .82, .58, 1.24], [1.05, .24, .94, .78, .74, .90],
  [1.8, .26, .9, .70, .72, .76], [2.3, .32, .8, .56, .56, .64]];
// Bruno tarzı: kısa, tombul, yüksek kabinli sevimli gövde (kendi tasarımımız)
if (STYLE_FLAT) CAR_RINGS_GT.splice(0, CAR_RINGS_GT.length,
  [-2.32, .32, .88, .86, .74, 1.0], [-2.0, .28, .97, .92, .84, 1.18], [-1.35, .27, 1.0, .95, .8, 1.55],
  [-.45, .27, 1.0, .96, .78, 1.68], [.35, .27, 1.0, .95, .74, 1.56], [1.05, .27, .99, .9, .86, 1.02],
  [1.8, .29, .95, .8, .8, .9], [2.3, .34, .84, .66, .64, .74]);
// Şehir hatchback'i (hedef görsel: turuncu gövde, beyaz tavan, dik bagaj kapağı) — kendi tasarımımız
const HATCH_RINGS = [
  [-1.96, .34, .82, .86, .72, .94], [-1.78, .3, .86, .97, .74, 1.24], [-1.25, .28, .88, 1.0, .72, 1.42],
  [-.4, .28, .88, 1.0, .71, 1.45], [.35, .28, .88, 1.0, .72, 1.4], [.95, .28, .87, .95, .82, 1.02],
  [1.55, .3, .84, .84, .78, .9], [1.97, .36, .76, .66, .6, .74]];
const SEDAN_RINGS = [
  [-2.25, .36, .8, .84, .7, .95], [-1.95, .32, .86, .92, .78, 1.06], [-1.45, .3, .88, .95, .76, 1.1], [-.75, .3, .88, .96, .7, 1.45],
  [.2, .3, .88, .96, .7, 1.45], [.85, .3, .88, .96, .74, 1.1], [1.4, .3, .88, .95, .76, 1.03], [2.12, .32, .86, .9, .74, .96], [2.25, .36, .78, .78, .66, .86]];
// Pürüzsüz gövde: kesit halkaları z boyunca Catmull-Rom ile inceltilir, her halka 16 noktalı profil.
// Dönüş: { body: indeksli pürüzsüz gövde (köşe renkli), glass: ayrı cam yüzeyleri }
function carShell(pal, opt = {}) {
  const CAR_RINGS = opt.hatch ? HATCH_RINGS : opt.sedan ? SEDAN_RINGS : CAR_RINGS_GT, HB = !!opt.hatch, SD = !!opt.sedan, cRoof = new THREE.Color(opt.roof ?? pal[0]);
  const NR = 26, HP = 9; // halka sayısı, yarım profil noktası
  const cr = (k, t) => { const A = CAR_RINGS, i = Math.min(A.length - 2, Math.floor(t)), f = t - i, p0 = A[Math.max(0, i - 1)][k], p1 = A[i][k], p2 = A[i + 1][k], p3 = A[Math.min(A.length - 1, i + 2)][k];
    return .5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f); };
  const prof = (yb, ws, ys, wt, yt) => [[0, yb - .02], [ws * .8, yb], [ws * .97, yb + (ys - yb) * .3], [ws, yb + (ys - yb) * .72], [ws * .985, ys], [ws * .9, ys + (yt - ys) * .12], [wt * 1.04 + (ws * .9 - wt * 1.04) * .15, ys + (yt - ys) * .4], [wt * .84, yt - (yt - ys) * .06], [0, yt]];
  const pos = [], col = [], idx = [], ringZ = [], c = new THREE.Color();
  const cBody = new THREE.Color(pal[0]), cLow = new THREE.Color(pal[1]), cStripe = new THREE.Color(pal[2] ?? pal[0]), cDark = new THREE.Color(0x16181c);
  for (let r = 0; r < NR; r++) {
    const t = r / (NR - 1) * (CAR_RINGS.length - 1), z = cr(0, t);
    const P = prof(cr(1, t), cr(2, t), cr(3, t), cr(4, t), cr(5, t)); ringZ.push(z);
    const full = [...P.slice(0, HP).reverse().map(([x, y]) => [-x, y]), ...P.slice(1)]; // 17 nokta, soldan sağa
    full.forEach(([x, y], j) => {
      pos.push(x, y, z);
      const pi = j <= 8 ? 8 - j : j - 8; // profil indisi: 0 alt orta … 8 tavan ortası
      if (pi <= 1) c.copy(cDark); else if (pi === 2) c.copy(cLow);
      else if (HB && opt.roof !== undefined && pi >= 6 && z > -1.86) c.copy(cRoof); else if (SD && pi === 2) c.copy(cBody); else if (!HB && pi === 8 && z > -1.6 && z < 2.2) c.copy(cStripe); else c.copy(cBody);
      col.push(c.r, c.g, c.b);
    });
  }
  const RW = 17;
  for (let r = 0; r < NR - 1; r++) for (let j = 0; j < RW - 1; j++) { const a = r * RW + j, b = a + 1, cc = a + RW, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
  // uç kapaklar (merkez noktası)
  for (const [r, flip] of [[0, true], [NR - 1, false]]) {
    let cx = 0, cy = 0; for (let j = 0; j < RW; j++) { cy += pos[(r * RW + j) * 3 + 1]; } cy /= RW;
    const ci = pos.length / 3; pos.push(cx, cy, ringZ[r] + (flip ? -.04 : .04)); c.copy(HB || SD ? cBody : cDark); col.push(c.r, c.g, c.b);
    for (let j = 0; j < RW - 1; j++) { const a = r * RW + j, b = a + 1; flip ? idx.push(ci, a, b) : idx.push(ci, b, a); }
    idx.push(...(flip ? [ci, r * RW + RW - 1, r * RW] : [ci, r * RW, r * RW + RW - 1]));
  }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); body.setIndex(idx); body.computeVertexNormals();
  // sarım kontrolü: normaller dışa bakmıyorsa çevir
  { const nrm = body.attributes.normal; let dot = 0; for (let i = 0; i < nrm.count; i += 7) dot += nrm.getX(i) * pos[i * 3] + nrm.getY(i) * (pos[i * 3 + 1] - .6); if (dot < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } body.setIndex(idx); body.computeVertexNormals(); } }
  // camlar: gövde yüzeyinin kabin bölgesindeki parçası, 8 mm dışarı itilmiş
  const gi = [], gp = [], P3 = body.attributes.position, N3 = body.attributes.normal; const map = new Map();
  const vtx = i => { if (!map.has(i)) { map.set(i, gp.length / 3); gp.push(P3.getX(i) + N3.getX(i) * .008, P3.getY(i) + N3.getY(i) * .008, P3.getZ(i) + N3.getZ(i) * .008); } return map.get(i); };
  for (let r = 0; r < NR - 1; r++) {
    const zc = (ringZ[r] + ringZ[r + 1]) / 2; if (HB ? (zc < -2.1 || zc > 1.0) : SD ? (zc < -1.42 || zc > .84) : (zc < -1.55 || zc > 1.25)) continue;
    const windscreen = HB ? (zc > .42 || zc < -1.45) : SD ? (zc > .3 || zc < -.82) : (zc > .55 || (zc < -1.0 && zc > -1.45));
    for (let j = 0; j < RW - 1; j++) {
      const band = Math.min(j <= 8 ? 8 - j : j - 8, (j + 1) <= 8 ? 7 - j : j - 7), side = band === 5 || band === 6, top = band === 7;
      const sideOk = side && (HB ? zc > -1.38 && zc < .8 && Math.abs(zc + .3) > .07 : SD ? zc > -1.3 && zc < .7 && Math.abs(zc + .2) > .07 : zc > -1.25 && zc < .85);
      const rearWin = HB && zc < -1.5 && band >= 4;
      if (!(sideOk || rearWin || (top && windscreen) || (!SD && side && zc > .55))) continue;
      const a = r * RW + j, b = a + 1, cc = a + RW, d = cc + 1; gi.push(vtx(a), vtx(cc), vtx(b), vtx(b), vtx(cc), vtx(d));
    }
  }
  const glass = new THREE.BufferGeometry(); glass.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); glass.setIndex(gi);
  if (body.index.array[1] !== idx[1]) {} glass.computeVertexNormals();
  return { body, glass };
}
const BEAM_TEX = canvasTex(64, 128, (c) => { const gr = c.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.beginPath(); c.moveTo(24, 128); c.lineTo(40, 128); c.lineTo(64, 0); c.lineTo(0, 0); c.fill(); }, false);
function makeCar(pal, opt = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  // vernikli boya (clearcoat) + koyu cam; telefonda ucuz Phong + gökyüzü yansıması
  const shellM = PBR ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: STYLE_FLAT ? .55 : .38, metalness: STYLE_FLAT ? .05 : .25, clearcoat: STYLE_FLAT ? .5 : 1, clearcoatRoughness: .2, envMapIntensity: STYLE_FLAT ? .7 : 1.2 })
    : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x8a8a8a, envMap: SKY_CUBE.texture, combine: THREE.MixOperation, reflectivity: .1 });
  const glassM = PBR ? new THREE.MeshPhysicalMaterial({ color: 0x0b1116, roughness: .06, metalness: .1, clearcoat: 1, envMapIntensity: .75 })
    : new THREE.MeshPhongMaterial({ color: 0x0f161c, shininess: 140, specular: 0xaaaaaa, envMap: SKY_CUBE.texture, combine: THREE.MixOperation, reflectivity: .22 });
  glassM.side = THREE.DoubleSide; shellM.userData.rz = glassM.userData.rz = 1; CAR_SHELLS.push(shellM);
  const sh = carShell(pal, opt); mesh(sh.body, shellM, 0, 0, 0, 0, body); mesh(sh.glass, glassM, 0, 0, 0, 0, body);
  const dark = PBR ? new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .55, metalness: .2 }) : new THREE.MeshLambertMaterial({ color: 0x17191d });
  const W = 1.86;
  const SD = !!opt.sedan, HB = !!opt.hatch || SD, WSC = HB ? 1.1 : 1, LF = SD ? 2.25 : HB ? 1.97 : 2.33, LR = SD ? 2.25 : HB ? 1.96 : 2.33;
  // yan hava girişi
  if (!HB) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.06, .2, .7), dark, s * .955, .62, -.95, 0, body);
  if (opt.spoiler) { mesh(new THREE.BoxGeometry(W - .1, .06, .36), dark, 0, 1.2, -2.08, 0, body); [-.6, .6].forEach(x => mesh(new THREE.BoxGeometry(.06, .26, .2), dark, x, 1.05, -2.02, 0, body)); }
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
  const tl = new THREE.MeshLambertMaterial({ color: 0x5a0000, emissive: 0xd8121a, emissiveIntensity: 1 });
  const tlH = new THREE.MeshStandardMaterial({ color: 0x7a0a10, emissive: 0xff2a20, emissiveIntensity: .35, roughness: .2, metalness: .1 }); tlH.userData.rz = 1;
  // ön: ince çift far şeridi, arka: tam genişlik ışık bandı
  if (HB) { // şehir arabası: köşe farlar, dik stop lambaları, tampon, tek egzoz, bagaj kapağı çizgisi
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.4, .16, .08), hl, s * .56, .7, LF - .03, 0, body).rotation.z = s * .08;
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(.24, .2, .07), tlH, s * .7, .86, -LR - .005, 0, body); mesh(new THREE.BoxGeometry(.18, .06, .075), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .15 }), s * .7, .73, -LR - .01, 0, body); }
    const bumpM = new THREE.MeshPhysicalMaterial({ color: pal[0], roughness: .4, clearcoat: 1 }); bumpM.userData.rz = 1;
    mesh(new THREE.BoxGeometry(1.68, .2, .14), bumpM, 0, .5, -LR + .02, 0, body); mesh(new THREE.BoxGeometry(1.5, .09, .15), dark, 0, .37, -LR + .02, 0, body); mesh(new THREE.BoxGeometry(1.6, .22, .12), dark, 0, .44, LF - .02, 0, body);
    mesh(new THREE.BoxGeometry(.9, .1, .07), dark, 0, .62, LF, 0, body); // ön ızgara
    mesh(new THREE.CylinderGeometry(.045, .045, .14, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: .9, roughness: .3 }), -.5, .34, -LR - .02, 0, body);
    mesh(new THREE.BoxGeometry(.12, .03, .03), dark, 0, .84, -LR - .01, 0, body); // bagaj kolu
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.22, .13, .12), new THREE.MeshPhysicalMaterial({ color: opt.roof ?? pal[0], roughness: .35, clearcoat: 1 }), s * .97, 1.05, SD ? .9 : .78, s * .25, body); // aynalar (tavan rengi)
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.04, .04, .22), dark, s * .89, .92, -.1, 0, body); // kapı kolları
  } else {
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.42, .07, .06), hl, s * .5, .62, 2.29, 0, body).rotation.z = s * .12;
  mesh(new THREE.BoxGeometry(1.5, .05, .05), tl, 0, .83, -2.33, 0, body);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.34, .1, .06), tl, s * .58, .74, -2.335, 0, body);
  mesh(new THREE.BoxGeometry(1.4, .2, .08), dark, 0, .4, -2.32, 0, body);              // difüzör
  for (let k = -2; k <= 2; k++) mesh(new THREE.BoxGeometry(.04, .14, .2), dark, k * .28, .36, -2.3, 0, body); // difüzör kanatçıkları
  for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(.62, .035, .05), dark, 0, .66 - k * .055, -2.345, 0, body); // arka ızgara
  for (const s of [-1, 1]) { const mr = mesh(new THREE.BoxGeometry(.24, .12, .14), dark, s * 1.02, .98, .95, s * .25, body); }   // aynalar
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.08, .08, .12, 6).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9a9da3 }), s * .5, .38, -2.36, 0, body);
  mesh(new THREE.BoxGeometry(1.3, .14, .08), dark, 0, .4, 2.3, 0, body);               // ön ızgara
  }
  mesh(new THREE.PlaneGeometry(.56, .14), new THREE.MeshBasicMaterial({ map: plateTex(opt.plate || '35 KS 35'), color: 0xbdbdbd }), 0, HB ? .66 : .58, -LR - .05, Math.PI, body);
  if (opt.taxi) { const tt = canvasTex(128, 32, gg => { gg.fillStyle = '#111'; gg.fillRect(0, 0, 128, 32); gg.fillStyle = '#ffd23f'; gg.font = 'bold 22px Arial'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('TAKSİ', 64, 17); }, false); mesh(new THREE.BoxGeometry(.7, .22, .3), [dark, dark, dark, dark, new THREE.MeshBasicMaterial({ map: tt }), new THREE.MeshBasicMaterial({ map: tt })], 0, SD ? 1.56 : 1.42, SD ? -.25 : -.45, 0, body); }
  // tekerler: yuvarlak omuzlu lastik, 5 kollu metal jant, fren diski ve kaliper
  if (!CAR_WHEEL.tire) {
    const pts = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; pts.push(new THREE.Vector2(.25 + Math.cos(a) * .1 + .0, Math.sin(a) * .13)); }
    CAR_WHEEL.tire = new THREE.LatheGeometry([new THREE.Vector2(.2, -.13), ...pts.map(p => new THREE.Vector2(p.x, p.y)), new THREE.Vector2(.2, .13)], 28).rotateZ(Math.PI / 2);
    const sp = []; for (let k = 0; k < 5; k++) { const g2 = new THREE.BoxGeometry(.03, .2, .055).translate(0, .1, 0).rotateX(k / 5 * Math.PI * 2); sp.push(g2); }
    CAR_WHEEL.rim = mergeGeometries([new THREE.CylinderGeometry(.215, .215, .02, 28).rotateZ(Math.PI / 2).translate(.1, 0, 0), new THREE.CylinderGeometry(.05, .05, .08, 12).rotateZ(Math.PI / 2).translate(.12, 0, 0), ...sp.map(g2 => g2.translate(.12, 0, 0))].map(g2 => { g2.deleteAttribute('uv'); return g2.index ? g2.toNonIndexed() : g2; }));
    CAR_WHEEL.ring = new THREE.TorusGeometry(.21, .018, 6, 28).rotateY(Math.PI / 2).translate(.11, 0, 0);
    CAR_WHEEL.disc = new THREE.CylinderGeometry(.17, .17, .025, 24).rotateZ(Math.PI / 2);
    CAR_WHEEL.cal = new THREE.BoxGeometry(.06, .12, .1);
  }
  const rimM = PBR ? new THREE.MeshStandardMaterial({ color: opt.rim || 0xc4c8ce, roughness: .25, metalness: .9 }) : new THREE.MeshLambertMaterial({ color: opt.rim || 0xc4c8ce });
  const tireM = PBR ? new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .85 }) : dark;
  const discM = new THREE.MeshStandardMaterial({ color: 0x77797c, roughness: .4, metalness: .8 }), calM = new THREE.MeshStandardMaterial({ color: opt.cal || 0xd42a1e, roughness: .4 });
  [rimM, tireM, discM, calM].forEach(m => m.userData.rz = 1);
  const wheels = [];
  (SD ? [[.84, 1.42], [-.84, 1.42], [.84, -1.4], [-.84, -1.4]] : HB ? [[.84, 1.28], [-.84, 1.28], [.84, -1.25], [-.84, -1.25]] : [[.86, 1.4], [-.86, 1.4], [.86, -1.4], [-.86, -1.4]]).forEach(([x, z]) => {
    const WS = STYLE_FLAT ? 1.3 : WSC;
    const piv = new THREE.Group(); piv.position.set(x * (STYLE_FLAT ? 1.04 : 1), .36 * WS, z); g.add(piv);
    const w = new THREE.Group(); piv.add(w); w.scale.setScalar(WS); const sd = Math.sign(x);
    mesh(CAR_WHEEL.tire, tireM, 0, 0, 0, 0, w);
    const rim = mesh(CAR_WHEEL.rim, rimM, 0, 0, 0, 0, w), ring = mesh(CAR_WHEEL.ring, rimM, 0, 0, 0, 0, w); if (sd < 0) { rim.scale.x = -1; ring.scale.x = -1; }
    mesh(CAR_WHEEL.disc, discM, sd * .02, 0, 0, 0, w);
    mesh(CAR_WHEEL.cal, calM, sd * .05, .1, z > 0 ? -.1 : .1, 0, piv);
    wheels.push({ piv, w, front: z > 0 });
  });
  // gölge lekesi
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .35, depthWrite: false, map: canvasTex(64, 128, (c) => { const gr = c.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, 64, 128); }, false), alphaMap: null }));
  blob.material.alphaMap = blob.material.map; blob.material.map = null; blob.position.y = .05; g.add(blob);
  g.traverse(o => { if (o.isMesh && o !== blob) o.castShadow = true; });
  // gece far ışığı: yola düşen sahte ışık havuzu (ucuz, telefon dostu)
  const head = new THREE.Mesh(new THREE.PlaneGeometry(6, 16).rotateX(-Math.PI / 2).translate(0, .08, 10.5), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, map: BEAM_TEX }));
  head.visible = false; g.add(head);
  g.userData = { wheels, body, brake: HB ? tlH : tl, bBase: HB ? .35 : 1, head, blob };
  scene.add(g); return g;
}

// ---------- yarış durumu ----------
const RIVALS = [
  { name: 'Deniz', color: 0x2a7de1, pal: [0x2a7de1, 0x1c4f96, 0xf2f2f2], opt: { plate: '35 DZ 101' }, vmax: 54.5, acc: 15 },
  { name: 'Taksi Hüseyin', color: 0xffc61a, pal: [0xffc61a, 0x2a2a2a, 0x222222], opt: { taxi: true, plate: '35 T 3535', rim: 0x333333 }, vmax: 53, acc: 14 },
  { name: 'Ece', color: 0xf5f5f5, pal: [0xf5f5f5, 0xc22f3a, 0xe63946], opt: { spoiler: true, plate: '35 EC 2' }, vmax: 55.5, acc: 15.5 },
];
const player = { car: makeCar([0xf26a1b, 0x2a2c30, 0xffffff], { hatch: true, roof: 0xf4f4f2, plate: '35 İZMİR', rim: 0xc9ccd1, cal: 0x2a2c30 }), x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, idx: 0, s: 0, d: 0, top: 0, finished: false, ft: 0, name: 'you' };
const ais = RIVALS.map(r => ({ ...r, car: makeCar(r.pal, r.opt), s: 0, d: 0, v: 0, lane: 0, finished: false, ft: 0, h: 0, x: 0, z: 0, idx: 0 }));
const cars = [player, ...ais];
let ROAM = false; // serbest sürüş: rakip yok, süre yok, bitiş yok
let state = 'menu', raceT = 0, countT = 0, paused = false, endShown = false;

function resetRace() {
  const grid = [[START_R - 7, 1.5], [START_R - 7, -1.5], [START_R - 17, 1.5], [START_R - 17, -1.5]];
  // oyuncu en arkada başlar
  [ais[2], ais[0], ais[1], player].forEach((c, i) => { const [s, d] = grid[i]; c.s = s; c.d = d; c.lane = d; c.v = 0; c.finished = false; c.ft = 0; });
  const p = rat(player.s, player.d); player.x = p.x; player.z = p.z; player.h = p.h; player.vx = player.vz = 0; player.idx = wrapI(Math.round(player.s / RSTEP)); player.lapBase = player.s - (((player.s % LOOP_L) + LOOP_L) % LOOP_L); player.top = 0; player.steer = 0;
  ais.forEach(a => { a.vmaxR = a.vmax * RUN.lvl.k * (0.97 + Math.random() * .05); });
  raceT = 0; endShown = false; crowdExcite = 0; lastLap = 1; player.widx = 0;
  cars.forEach(c => { c.y = 0; c.vy = 0; c.air = 0; c.pitch = 0; c.wreck = 0; c.spin = 0; c.spinV = 0; });
  player.dm = 0; NOS.v = .35; NOS.on = 0; NOS.fx = 0; Object.assign(ACT, { td: 0, nm: 0, air: 0, drift: 0, smash: 0 }); $('pops').innerHTML = '';
  cars.forEach(placeCar); trafficReset(); propsReset();
}
function placeCar(c) {
  if (c !== player) { const p = rat(c.s, c.d); c.x = p.x; c.z = p.z; c.h = p.h + (c.dd || 0) + (c.spin || 0); c.idx = wrapI(Math.round(c.s / RSTEP)); }
  const y = c.y || 0; c.car.rotation.order = 'YXZ';
  c.car.position.set(c.x, y, c.z); c.car.rotation.y = c.h; c.car.rotation.x = -(c.pitch || 0);
  if (STYLE_FLAT) { const k = Math.sin(clamp((c.land || 0) / .35, 0, 1) * Math.PI), st = c.air ? clamp((c.vy || 0) * .015, -.06, .1) : 0; c.car.userData.body.scale.set(1 + k * .1 - st * .5, 1 - k * .17 + st, 1 + k * .05); } // Bruno tarzı: inişte ezilme, havada uzama
  const bl = c.car.userData.blob; if (bl) { bl.position.y = .05 - y + groundAt(c.s, c.d).h; bl.material.opacity = .35 * clamp(1 - (y - groundAt(c.s, c.d).h) / 4, .1, 1); }
}

// ---------- giriş ----------
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyR' && state === 'race') resetToTrack();
  if (e.code === 'Enter' && state === 'menu') { if (!$('spin').hidden && !$('bGo').hidden) startGame(); else if ($('spin').hidden) startRoam(); }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'race' || state === 'count') togglePause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'race' || state === 'count')) togglePause(true); });
const touch = { L: 0, R: 0, G: 0, B: 0, N: 0, O: 0 };
[['tL', 'L'], ['tR', 'R'], ['tN', 'N'], ['tB', 'B'], ['tO', 'O']].forEach(([id, k]) => {
  const b = $(id);
  const on = e => { e.preventDefault(); touch[k] = 1; b.classList.add('on'); audioInit(); };
  const off = e => { e.preventDefault(); touch[k] = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
});
function input() {
  const gas = keys.KeyW || keys.ArrowUp || (isTouch && !touch.B && state === 'race' && touchAutoGas);
  const brk = keys.KeyS || keys.ArrowDown || touch.B;
  const st = ((keys.KeyA || keys.ArrowLeft || touch.L) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight || touch.R) ? 1 : 0);
  return { gas: gas ? 1 : 0, brk: brk ? 1 : 0, st, hb: (keys.Space || touch.N) ? 1 : 0, nos: (keys.ShiftLeft || keys.ShiftRight || keys.KeyN || touch.O) ? 1 : 0, ...(window.__an || {}) };
}
const touchAutoGas = true; // telefonda gaz otomatik; FREN'e basınca yavaşlar

// ---------- fizik ----------
function resetToTrack() {
  const p = rat(player.s, clamp(player.d, -1.5, 1.5));
  player.x = p.x; player.z = p.z; player.h = p.h; player.vx = player.vz = 0; scrapeT = 0;
}
let scrapeT = 0, draftOn = false, slipAmt = 0;
// Sürüş modeli (gerçekçi / simcade): bisiklet modeli, iki aks, lastik kayma eğrisi (Pacejka benzeri),
// ağırlık transferi, arkadan itiş, tork eğrisi + 6 vites otomatik şanzıman, ABS, hafif TCS, aerodinamik sürtünme.
const NOS = { v: .35, on: 0, fx: 0 }; // nitro: drift, yakın geçiş, uçuş ve takedown ile dolar
const CAR = { m: 1380, Iz: 1750, a: 1.16, b: 1.44, hcg: .48, R: .335, muF: 1.04, muR: 1.16, B: 9.5, C: 1.55, CdA: .74, Crr: 12, down: .12,
  gears: [3.45, 2.32, 1.72, 1.33, 1.07, .87], fin: 3.7, eff: .88, idle: 900, red: 7600, rev: 3.1 };
const torqueAt = rpm => { const x = rpm / 1000; return x < 1 ? 160 : x < 4.6 ? 190 + (x - 1) * 33 : x < 6.4 ? 309 : 309 - (x - 6.4) * 70; };
const pac = (al, mu, Fz) => mu * Fz * Math.sin(CAR.C * Math.atan(CAR.B * al));
function stepPlayer(dt0, inp) {
  const P = player;
  if (P.finished) inp = { gas: 0, brk: 1, st: 0, hb: 0 };
  draftOn = false;
  for (const a of ais) { const ds = a.s - P.s; if (ds > 3 && ds < 26 && Math.abs(a.d - P.d) < 2.0) draftOn = true; }
  if (P.gear === undefined) { P.gear = 1; P.shiftT = 0; P.rpm = CAR.idle; P.r = 0; }
  // nitro
  NOS.on = inp.nos && NOS.v > .01 && !P.finished && state === 'race' ? 1 : 0;
  if (NOS.on) NOS.v = Math.max(0, NOS.v - dt0 * .27);
  NOS.fx = lerp(NOS.fx, NOS.on, 1 - Math.exp(-dt0 * 8));
  const spd0 = Math.hypot(P.vx, P.vz);
  // kolay drift: el freni ya da fren + direksiyon (hızlıyken) → kontrollü kayma
  if (!P.dm && !P.air && inp.st && spd0 > 15 && (inp.hb || inp.brk) && Math.abs(P.vf || 0) > 14 && !P.finished) { P.dm = Math.sign(inp.st); P.dT = 0; P.dPeak = 0; }
  // direksiyon: klavyede yumuşak, hızla birlikte açı azalır (Forza'daki direksiyon yardımı gibi)
  const spd = Math.hypot(P.vx, P.vz);
  const stRate = inp.st ? (Math.sign(inp.st) !== Math.sign(P.steer) ? 16 : 9) : 12; // anında tepki (klavye)
  P.steer = lerp(P.steer, inp.st, 1 - Math.exp(-dt0 * stRate));
  // direksiyon yardımı: tam kilitte bile yanal ivme ~tutuş sınırında kalsın (klavyede spin olmasın)
  const ALAT = (inp.hb ? 16 : 14), dMax = Math.min(.6, (3.2 + 4.5e-4 * spd * spd) * ALAT / Math.max(spd * spd, 1));
  const n = 4, dt = dt0 / n; const L = CAR.a + CAR.b, g = 9.81;
  let slipF = 0, slipR = 0, spin = 0;
  if (P.air) {
    // havada: lastik kuvveti yok, hafif yalpa kontrolü
    P.r = lerp(P.r, inp.st * .7, 1 - Math.exp(-dt0 * 2)); P.h += P.r * dt0;
    const V = Math.hypot(P.vx, P.vz), vd = Math.atan2(P.vx, P.vz), nv = vd + wrapA(P.h - vd) * Math.min(1, dt0 * 1.5);
    P.vx = Math.sin(nv) * V; P.vz = Math.cos(nv) * V; P.x += P.vx * dt0; P.z += P.vz * dt0; P.vf = V; P.vl = 0;
    if (NOS.on) { P.vx += Math.sin(P.h) * NOS_F / CAR.m * dt0; P.vz += Math.cos(P.h) * NOS_F / CAR.m * dt0; }
  } else if (P.dm) {
    // drift: burun hedef yalpa hızıyla döner, hız vektörü burnu gecikmeyle izler, hız korunur
    let V = spd0; const vd = Math.atan2(P.vx, P.vz);
    let sl = wrapA(P.h - vd);
    const want = inp.st ? inp.st * clamp(24 / Math.max(V, 10), .55, 1.35) : -sl * 3.2;
    P.r = lerp(P.r, want, 1 - Math.exp(-dt0 * 6)); P.h += P.r * dt0;
    sl = wrapA(P.h - vd); const maxA = .8; if (Math.abs(sl) > maxA) { P.h = vd + Math.sign(sl) * maxA; sl = Math.sign(sl) * maxA; P.r *= .5; }
    const nvd = vd + sl * (1 - Math.exp(-dt0 * (inp.st ? 2.3 : 6)));
    const ratio = CAR.gears[Math.max(0, P.gear - 1)] * CAR.fin; P.rpm = clamp(V / CAR.R * ratio * 60 / (2 * Math.PI), CAR.idle, CAR.red);
    const F = (inp.gas ? torqueAt(P.rpm) * ratio * CAR.eff / CAR.R * .9 : 0) + (NOS.on ? NOS_F : 0) - CAR.CdA * V * V - CAR.Crr * V - Math.abs(Math.sin(sl)) * 2400 - (inp.brk && !inp.hb ? 2500 : 0) - (inp.hb ? 1800 : 0);
    V = Math.max(0, V + F / CAR.m * dt0);
    P.vx = Math.sin(nvd) * V; P.vz = Math.cos(nvd) * V; P.x += P.vx * dt0; P.z += P.vz * dt0;
    P.vf = V * Math.cos(sl); P.vl = -V * Math.sin(sl); P.ax = F / CAR.m;
    P.dT += dt0; P.dPeak = Math.max(P.dPeak, Math.abs(sl)); slipR = Math.abs(sl); spin = Math.abs(sl) * 1.2;
    if (Math.abs(sl) > .12 && V > 12) { gainNos(dt0 * .2 * Math.min(1, Math.abs(sl) / .35)); ACT.drift += dt0; }
    if ((!inp.st && Math.abs(sl) < .08) || V < 9 || (inp.st && Math.sign(inp.st) !== P.dm && Math.abs(sl) < .12)) {
      if (P.dT > .8 && P.dPeak > .2) pop(T('drift'), P.dT.toFixed(1) + ' s', '');
      P.dm = 0; P.r *= .4;
      // tutuşa yumuşak geçiş: yanal hızı azalt
      const u = P.vx * Math.sin(P.h) + P.vz * Math.cos(P.h), w = (P.vx * Math.cos(P.h) - P.vz * Math.sin(P.h)) * .3;
      P.vx = Math.sin(P.h) * u + Math.cos(P.h) * w; P.vz = Math.cos(P.h) * u - Math.sin(P.h) * w;
    }
  } else
  for (let k = 0; k < n; k++) {
    const fx = Math.sin(P.h), fz = Math.cos(P.h), lx = Math.cos(P.h), lz = -Math.sin(P.h);
    let u = P.vx * fx + P.vz * fz, w = P.vx * lx + P.vz * lz, r = P.r;
    const au = Math.abs(u), v2 = u * u + w * w;
    // dikey yükler + ağırlık transferi (önceki adımdaki boyuna ivmeden)
    const down = CAR.down * v2;
    const tr = clamp(CAR.m * (P.ax || 0) * CAR.hcg / L, -3500, 3500);
    const FzF = Math.max(800, CAR.m * g * CAR.b / L + down * .45 - tr), FzR = Math.max(800, CAR.m * g * CAR.a / L + down * .55 + tr);
    // motor + şanzıman
    const rev = P.gear < 0;
    const ratio = (rev ? CAR.rev : CAR.gears[P.gear - 1]) * CAR.fin;
    P.rpm = Math.max(CAR.idle, au / CAR.R * ratio * 60 / (2 * Math.PI));
    let thr = rev ? inp.brk : inp.gas; if (P.shiftT > 0) thr = 0;
    if (P.rpm > CAR.red) thr = 0; // devir kesici
    let Fdrive = thr * torqueAt(P.rpm) * ratio * CAR.eff / CAR.R * (rev ? -1 : 1);
    if (!thr && P.gear > 0 && au > 1) Fdrive -= Math.sign(u) * Math.min(1, P.rpm / CAR.red) * 900; // motor freni
    const nosA = NOS.on && !rev ? NOS_F / CAR.m : 0; // nitro gövdeye iter, arka lastiği kaydırmaz (virajda kıç atmasın)
    // fren (ABS: aks başına tutuşu aşmaz)
    let FbF = 0, FbR = 0;
    if (inp.brk && !rev && u > .5) { FbF = Math.min(CAR.muF * FzF * .97, 9200); FbR = Math.min(CAR.muR * FzR * .97, 5200); }
    if (inp.brk && !rev && u <= .5 && u > -.5) { P.gear = -1; }
    if (rev && !inp.brk && inp.gas) P.gear = 1;
    // arka aks boyuna kuvvet: itiş - fren (hafif TCS: tutuşun %98'ini geçmez, fazlası patinaj)
    const capR = CAR.muR * FzR;
    let FxR = Fdrive - Math.sign(u) * FbR;
    if (Math.abs(FxR) > capR * .98) { spin = Math.max(spin, (Math.abs(FxR) - capR * .98) / capR); FxR = Math.sign(FxR) * capR * .98; }
    if (inp.hb && au > 1) { FxR = -Math.sign(u) * capR * .75; spin = Math.max(spin, .9); }
    const FxF = -Math.sign(u) * FbF;
    // kayma açıları
    // karşı direksiyon yardımı: arka kayarsa ön tekerler gidiş yönüne doğru döner
    const beta = Math.atan2(w, Math.max(au, 3));
    const delta = (P.steer * dMax + (inp.hb ? 0 : clamp(Math.sign(beta) * Math.max(0, Math.abs(beta) - .07) * 1.1, -.3, .3))) * (rev ? -1 : 1);
    const uu = Math.max(au, 2.5);
    const aF = Math.atan2(w + CAR.a * r, uu) - delta * Math.sign(u || 1);
    const aR = Math.atan2(w - CAR.b * r, uu);
    // sürtünme dairesi: boyuna kuvvet kullanıldıkça yanal tutuş azalır
    const remF = Math.sqrt(Math.max(.05, 1 - (FxF / (CAR.muF * FzF)) ** 2));
    let remR = Math.sqrt(Math.max(.05, 1 - (FxR / capR) ** 2)); if (inp.hb && au > 1) remR = .32;
    let FyF = -pac(aF, CAR.muF, FzF) * remF, FyR = -pac(aR, CAR.muR, FzR) * remR;
    // düşük hızda kayma açıları kararsız: sönümle
    if (au < 3) { const k2 = au / 3; FyF *= k2; FyR *= k2; }
    slipF = Math.max(slipF, Math.abs(aF)); slipR = Math.max(slipR, Math.abs(aR));
    const drag = (CAR.CdA * (draftOn ? .82 : 1)) * u * Math.abs(u) + CAR.Crr * u;
    const cd = Math.cos(delta), sd = Math.sin(delta);
    const Fx = FxR + FxF * cd - FyF * sd - drag;
    const Fy = FyR + FxF * sd + FyF * cd;
    const du = Fx / CAR.m + nosA + r * w, dw = Fy / CAR.m - r * u;
    const dr = (CAR.a * (FyF * cd + FxF * sd) - CAR.b * FyR) / CAR.Iz;
    u += du * dt; w += dw * dt; r += dr * dt;
    if (au < .3 && !thr && !inp.brk) { u *= .9; w *= .9; r *= .9; }
    if (Math.abs(u) < .4 && inp.brk && !rev) u = 0;
    P.ax = lerp(P.ax || 0, Fx / CAR.m, .25);
    if (nosA) r *= 1 - Math.min(1, 1.2 * dt) * clamp(Math.abs(beta) * 4, 0, 1); // nitroda kaymayı sönümle
    P.r = r; P.h += r * dt;
    const nfx = Math.sin(P.h), nfz = Math.cos(P.h), nlx = Math.cos(P.h), nlz = -Math.sin(P.h);
    P.vx = nfx * u + nlx * w; P.vz = nfz * u + nlz * w;
    P.x += P.vx * dt; P.z += P.vz * dt;
    P.vf = u; P.vl = w;
  }
  // otomatik vites
  if (P.shiftT > 0) P.shiftT -= dt0;
  else if (P.gear > 0) {
    const rpmIn = gg => Math.abs(P.vf) / CAR.R * CAR.gears[gg - 1] * CAR.fin * 60 / (2 * Math.PI);
    if (P.rpm > CAR.red - 350 && P.gear < 6 && (inp.gas || P.rpm > CAR.red)) { P.gear++; P.shiftT = .16; beepShift(); }
    else if (P.gear > 1 && P.rpm < (inp.brk ? 4200 : 3300) && rpmIn(P.gear - 1) < CAR.red - 700) { P.gear--; P.shiftT = .1; }
  }
  // telefon: direksiyon bırakılınca hafif yol yardımı
  if (isTouch && !inp.st && P.idx !== undefined && spd > 6) { const rel = wrapA(RH[P.idx] - P.h); if (Math.abs(rel) < .4) P.r += rel * 2.2 * dt0; }
  slipAmt = lerp(slipAmt, clamp(Math.max(slipR - .1, slipF - .16, 0) * 4 + spin * .8, 0, 1), 1 - Math.exp(-dt0 * 10));
  P.drift = clamp((slipR - .12) * 4, 0, 1);
  // pist sınırı (görünür kaldırım/refüj)
  P.idx = rnear(P.x, P.z, P.idx); const fr = rframe(P.idx, P.x, P.z);
  let ns = P.lapBase + fr.s; if (ns - P.s < -LOOP_L / 2) { P.lapBase += LOOP_L; ns += LOOP_L; } else if (ns - P.s > LOOP_L / 2) { P.lapBase -= LOOP_L; ns -= LOOP_L; }
  P.s = ns; P.d = fr.d;
  // dikey: rampalar ve uçuş
  P.gidx = rnearG(P.x, P.z); { const gf = rframe(P.gidx, P.x, P.z); P.gs = gf.s; P.gd = gf.d; }
  { const G = groundAt(P.gs, P.gd); P.y = P.y || 0; P.vy = P.vy || 0;
    if (P.air) { P.vy -= 19 * dt0; P.y += P.vy * dt0; P.airT += dt0;
      if (P.y <= G.h) { const hard = -P.vy; P.y = G.h; P.air = 0; P.pitch = 0; bump = Math.min(1, bump + clamp(hard * .06, .2, .7)); hitSnd(hard * 1.2); P.land = .35; dust(P.x, .1, P.z, 6, 1.6);
        if (P.airT > .45) { ACT.air++; gainNos(clamp(P.airT * .22, .08, .3)); pop(T('air'), P.airT.toFixed(1) + ' s', ''); }
        P.vy = 0; } }
    else { const vy = G.k * (P.vf || 0);
      if (G.h < P.y - .08 && P.vy > 2) { P.air = 1; P.airT = 0; P.vy *= 1.3; P.dm = 0; }
      else { P.y = G.h; P.vy = vy; } }
    P.pitch = P.air ? lerp(P.pitch || 0, clamp(Math.atan2(P.vy, Math.max(spd0, 5)) * .8, -.35, .35), 1 - Math.exp(-dt0 * 2.5)) : Math.atan(G.k) * Math.sign(P.vf || 1) * (G.h > 0 ? 1 : 0);
    P.land = Math.max(0, (P.land || 0) - dt0); }
  // yol sınırı (dünya): kaldırımlar ve göbek adası katı, refüj aşılabilir → karşı şeride geçilebilir
  P.widx = nearestW(P.x, P.z, P.widx);
  { const B = roadBound(P.x, P.z, P.widx);
    if (B) {
      P.x += B.nx * B.pen; P.z += B.nz * B.pen;
      const vn = P.vx * B.nx + P.vz * B.nz;
      if (vn < 0) { P.vx -= B.nx * vn * 1.3; P.vz -= B.nz * vn * 1.3; const hit = Math.abs(vn); if (hit > 3) { bump = Math.min(1, bump + hit * .05); hitSnd(hit); } P.vx *= 1 - clamp(hit * .02, 0, .3); P.vz *= 1 - clamp(hit * .02, 0, .3); P.r *= .5; }
      P.vx *= 1 - .5 * dt0; P.vz *= 1 - .5 * dt0;
      // duvar boyunca kayma: burun duvara paralel olsun
      let tx = B.nz, tz = -B.nx; if (tx * Math.sin(P.h) + tz * Math.cos(P.h) < 0) { tx = -tx; tz = -tz; }
      const dh = wrapA(Math.atan2(tx, tz) - P.h); if (Math.abs(dh) < 1.4) { P.h += dh * Math.min(1, 3 * dt0); P.r *= 1 - Math.min(1, 6 * dt0); }
      if (spd > 8) { scrapeT = .15; if (Math.random() < .6) spark(P.x - B.nx * .9, P.z - B.nz * .9); }
    }
    // refüj (orta, 20 cm): üstünden geçerken sarsıntı
    const wf = frame(P.widx, P.x, P.z), onMed = Math.abs(wf.d) < .55 + .9 && wf.s > TURN_A + 15 && wf.s < TURN_K - 15 && !nearConn(wf.s, wf.s, 12);
    if (onMed && !P.onMed && spd > 3) { bump = Math.min(1, bump + .35); hitSnd(6); P.vx *= .93; P.vz *= .93; }
    P.onMed = onMed;
  }
  P.top = Math.max(P.top, P.vf * 3.6);
  let rel = P.h - RH[P.idx]; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); P.wrong = Math.abs(rel) > 2 && spd > 4;
}
function beepShift() { if (!AC || muted) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 90; g.gain.setValueAtTime(.06, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .12); o.connect(g).connect(master); o.start(); o.stop(AC.currentTime + .12); }
function stepAI(a, dt) {
  // önündeki virajın eğriliğine göre hedef hız
  let cmax = 0; for (let j = 0; j < 80; j += 6) cmax = Math.max(cmax, Math.abs(curvAt(a.s + j)));
  let target = Math.min(a.vmaxR, Math.sqrt(11 / Math.max(cmax, 1e-4)));
  // lastik bandı (heyecan için)
  const gap = a.s - player.s;
  if (!player.finished) { if (gap > 35) target *= .93; else if (gap > 15) target *= .97; else if (gap < -40) target *= 1.06; }
  if (a.finished) target = Math.max(0, a.v - 20);
  if (state !== 'race') target = 0;
  // takedown sonrası savrulma: yavaşla, dön, sonra toparlan
  if (a.wreck > 0) { a.wreck -= dt; target = 0; a.spin = (a.spin || 0) + (a.spinV || 0) * dt; a.spinV *= 1 - 1.2 * dt; }
  else if (a.spin) { a.spin = wrapA(a.spin) * (1 - Math.min(1, 2.5 * dt)); if (Math.abs(a.spin) < .01) a.spin = 0; }
  a.v += clamp(target - a.v, a.wreck > 0 ? -16 * dt : -25 * dt, a.acc * (1 - a.v / 60) * dt);
  // şerit / sollama
  let want = a.lane;
  for (const o of [...cars, ...TRAFFIC]) { if (o === a) continue; const os = o === player ? (o.gs ?? o.s) : o.s, od = o === player ? (o.gd ?? o.d) : o.d; let ds = os - a.s; ds -= Math.round(ds / LOOP_L) * LOOP_L; if (ds > 0 && ds < (o.hl ? 30 : 18) && Math.abs(od - a.d) < 2.6) { want = od > 0 ? od - 2.4 : od + 2.4; if (ds < 6) a.v = Math.min(a.v, (o.v ?? o.vf ?? a.v) - .5); } }
  want = clamp(want, -LIM + .5, LIM - .5);
  const dd = clamp(want - a.d, -3.2 * dt, 3.2 * dt); a.d += dd; a.dd = -dd / Math.max(dt, 1e-3) / Math.max(a.v, 5) * .6;
  if (Math.abs(want - a.d) < .2 && Math.random() < .002) a.lane = clamp(a.d + (Math.random() - .5) * 3, -1.8, 1.8);
  a.s += a.v * dt;
  // rampa / uçuş (rakipler de uçar)
  const G = groundAt(a.s, a.d); a.y = a.y || 0; a.vy = a.vy || 0;
  if (a.air) { a.vy -= 19 * dt; a.y += a.vy * dt; if (a.y <= G.h) { a.y = G.h; a.air = 0; a.vy = 0; } a.pitch = lerp(a.pitch || 0, clamp(Math.atan2(a.vy, Math.max(a.v, 5)) * .8, -.35, .35), 1 - Math.exp(-dt * 2.5)); }
  else if (G.h < a.y - .08 && a.vy > 2) { a.air = 1; a.vy *= 1.3; }
  else { a.y = G.h; a.vy = G.k * a.v; a.pitch = G.h > 0 ? Math.atan(G.k) : 0; }
}
function collide() {
  const S = c => c === player ? (c.gs ?? c.s) : c.s, D = c => c === player ? (c.gd ?? c.d) : c.d;
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const A = cars[i], B = cars[j]; let ds = (S(B) - S(A)); ds -= Math.round(ds / LOOP_L) * LOOP_L; const dd = (D(B) - D(A));
    if (Math.abs(ds) < 4.4 && Math.abs(dd) < 1.95) {
      const pushD = (1.95 - Math.abs(dd)) * .5 * Math.sign(dd || 1), pushS = (4.4 - Math.abs(ds)) * .5 * Math.sign(ds || 1);
      const lat = Math.abs(dd) / 1.95 > Math.abs(ds) / 4.4;
      for (const [C, sg] of [[A, -1], [B, 1]]) {
        if (C === player) {
          const h = RH[C.gidx ?? C.idx], wx = -Math.cos(h), wz = Math.sin(h), tx = Math.sin(h), tz = Math.cos(h);
          const O = C === A ? B : A;
          if (!(O.wreck > 0) && state === 'race') { const vl = (C.vx * wx + C.vz * wz) * Math.sign(D(O) - D(C)), vf = C.vx * tx + C.vz * tz, behind = (C === A ? ds : -ds) > 0;
            if ((lat && vl > 2.2 && vf > 16) || (!lat && behind && vf - O.v > 6) || (lat && Math.abs(O.d) > LIM - .45 && vf > 16)) {
              O.wreck = 2.6; O.v *= .45; O.spinV = (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 3); ACT.td++; gainNos(.35); pop(T('td'), O.name, 'td'); bump = Math.min(1, bump + .6); hitSnd(16);
              for (let q = 0; q < 6; q++) spark(O.x, O.z);
            } }
          if (lat) { C.x += wx * pushD * sg; C.z += wz * pushD * sg; } else { C.x += tx * pushS * sg; C.z += tz * pushS * sg; const vf = C.vx * tx + C.vz * tz; const other = C === A ? B : A; if (sg < 0) { const dv = vf - (other.v ?? 0); if (dv > 0) { C.vx -= tx * dv * .6; C.vz -= tz * dv * .6; } } }
          bump = Math.min(1, bump + .4);
        } else { if (lat) C.d += pushD * sg; else { C.s += pushS * sg; if (sg < 0) C.v *= .97; } }
      }
    }
  }
}
let bump = 0;

// ---------- AKSİYON (Asphalt tarzı): nitro, kolay drift, rampalar, trafik, takedown, yazı patlamaları ----------
const NOS_F = 7200; // nitro itişi (N)
const ACT = { td: 0, nm: 0, air: 0, drift: 0, best: 0 };
function gainNos(x) { const was = NOS.v >= 1; NOS.v = clamp(NOS.v + x, 0, 1); if (!was && NOS.v >= 1) pop(T('nosFull'), '', 'nos'); }
// ekranda yazı patlaması (DRİFT, YAKIN GEÇİŞ, UÇUŞ, TAKEDOWN)
function pop(txt, sub = '', cls = '') {
  if (state !== 'race') return;
  const box = $('pops'); while (box.children.length > 2) box.firstChild.remove();
  const d = document.createElement('div'); d.className = 'pop ' + cls; d.innerHTML = `<b>${txt}</b>${sub ? `<em class="mono">${sub}</em>` : ''}`;
  box.appendChild(d); setTimeout(() => d.remove(), 1700);
  if (cls === 'td') { beep(330, .12, 'square', .2); setTimeout(() => beep(660, .2, 'square', .2), 90); } else beep(cls === 'bad' ? 160 : 990, .09, 'triangle', .12);
}
// rampalar: düz kısımlarda, yolun bir yarısını kaplayan kama rampalar (sola/sağa sırayla)
const RAMP_LEN = 12, RAMP_H = 1.75;
const RAMPS = [];
{
  const cand = []; for (let s = 0; s < LOOP_L; s += 10) { let mx = 0; for (let j = -30; j <= 90; j += 6) mx = Math.max(mx, Math.abs(curvAt(s + j))); if (mx < .0035) cand.push(s); }
  const away = s => { const ds = (q) => { let x = ((s - q) % LOOP_L + LOOP_L) % LOOP_L; return Math.min(x, LOOP_L - x); }; return ds(START_R) > 120 && RAMPS.every(r => ds(r.s) > LOOP_L / 6); };
  for (const s of cand) { if (RAMPS.length >= 4) break; if (away(s)) { const side = RAMPS.length % 2 ? -1 : 1; RAMPS.push({ s, d0: side > 0 ? .15 : -2.75, d1: side > 0 ? 2.75 : -.15 }); } }
}
function groundAt(s, d) {
  for (const R of RAMPS) { const ss = ((s - R.s) % LOOP_L + LOOP_L) % LOOP_L; if (ss < RAMP_LEN && d > R.d0 - .6 && d < R.d1 + .6) return { h: RAMP_H * ss / RAMP_LEN, k: RAMP_H / RAMP_LEN }; }
  return { h: 0, k: 0 };
}
const RAMP_TEX = canvasTex(128, 256, g => { g.fillStyle = '#16171a'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#ffc61a'; for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(64, i * 32 + 22); g.lineTo(128, i * 32); g.lineTo(128, i * 32 + 14); g.lineTo(64, i * 32 + 36); g.lineTo(0, i * 32 + 14); g.fill(); } g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 400; i++) g.fillRect(Math.random() * 128, Math.random() * 256, 2, 2); }, false);
{
  const topM = realMat(new THREE.MeshStandardMaterial({ map: RAMP_TEX, roughness: .7, metalness: .2 })), sideM = realMat(new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .6, metalness: .5 }));
  const lightM = new THREE.MeshBasicMaterial({ color: 0xff8a3d });
  for (const R of RAMPS) {
    const n = 8, P = [], UV = [], I = [], S = [], SI = [];
    for (let i = 0; i <= n; i++) {
      const s = R.s + RAMP_LEN * i / n, h = RAMP_H * i / n + .03, a = rat(s, R.d0), b = rat(s, R.d1);
      P.push(a.x, h, a.z, b.x, h, b.z); UV.push(0, 2 - i / n * 2, 1, 2 - i / n * 2);
      if (i < n) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      // yan duvarlar
      for (const [q, dd] of [[a, R.d0], [b, R.d1]]) S.push(q.x, 0, q.z, q.x, h, q.z);
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); tg.setIndex(I); tg.computeVertexNormals();
    // normaller yukarı baksın (sarım yönünden bağımsız)
    const nn = tg.attributes.normal; if (nn.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; tg.setIndex(I); tg.computeVertexNormals(); }
    const top = new THREE.Mesh(tg, topM); top.castShadow = top.receiveShadow = true; scene.add(top);
    // yan + arka yüzler
    const sp = [], si = [];
    for (let side = 0; side < 2; side++) for (let i = 0; i < n; i++) { const k0 = (i * 4 + side * 2), k1 = ((i + 1) * 4 + side * 2); si.push(k0, k1, k0 + 1, k0 + 1, k1, k1 + 1); }
    const e = S.length / 3 - 4; si.push(e, e + 2, e + 1, e + 1, e + 2, e + 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); sg.setIndex(si); sg.computeVertexNormals();
    const sm = new THREE.Mesh(sg, sideM); sm.material.side = THREE.DoubleSide; sm.castShadow = true; scene.add(sm);
    // uç ışıkları (gece de görünsün)
    for (const dd of [R.d0 + .2, R.d1 - .2, (R.d0 + R.d1) / 2]) { const q = rat(R.s + RAMP_LEN, dd); const l = new THREE.Mesh(new THREE.BoxGeometry(.25, .08, .12), lightM); l.position.set(q.x, RAMP_H + .07, q.z); l.rotation.y = q.h; scene.add(l); }
    // uyarı tabelası (rampadan önce, yol kenarında)
    const q = rat(R.s - 40, R.d0 < 0 ? -LIM - .9 : LIM + .9);
    const sgT = canvasTex(128, 128, g => { g.fillStyle = '#ffc61a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#111'; g.beginPath(); g.moveTo(14, 104); g.lineTo(114, 104); g.lineTo(114, 40); g.fill(); g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('RAMPA', 60, 32); }, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: sgT, side: THREE.DoubleSide })); sign.position.set(q.x, 1.9, q.z); sign.rotation.y = q.h + Math.PI; scene.add(sign);
    mesh(new THREE.CylinderGeometry(.04, .04, 1.4, 6), sideM, q.x, .7, q.z);
  }
}
// trafik: İzmir sokak araçları (otobüs, taksiler, dolmuş, sedanlar) yarış yönünde yavaş gider
function makeBus(mini) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const L = mini ? 5.6 : 11.8, H = mini ? 2.3 : 3.0, W = mini ? 2.0 : 2.5;
  const wm = realMat(new THREE.MeshStandardMaterial({ color: mini ? 0xf3efe6 : 0xf4f6f6, roughness: .4, metalness: .15 }));
  const st = realMat(new THREE.MeshStandardMaterial({ color: mini ? 0xe0a82e : 0x1aa59a, roughness: .45 }));
  const gl = realMat(new THREE.MeshStandardMaterial({ color: 0x10171c, roughness: .08, metalness: .3 }));
  const dk = realMat(new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: .8 }));
  mesh(new THREE.BoxGeometry(W, H - .45, L), wm, 0, .45 + (H - .45) / 2, 0, 0, body);
  mesh(new THREE.BoxGeometry(W + .02, .95, L - .9), gl, 0, H - .85, -.1, 0, body);
  mesh(new THREE.BoxGeometry(W + .03, .28, L - .2), st, 0, .95, 0, 0, body);
  mesh(new THREE.BoxGeometry(W - .1, 1.1, .05), gl, 0, H - .9, L / 2 + .01, 0, body);
  const dest = new THREE.Mesh(new THREE.PlaneGeometry(W * .7, .26), new THREE.MeshBasicMaterial({ map: canvasTex(256, 32, g2 => { g2.fillStyle = '#111'; g2.fillRect(0, 0, 256, 32); g2.fillStyle = '#ffb02e'; g2.font = 'bold 22px monospace'; g2.textAlign = 'center'; g2.fillText(mini ? 'KONAK-ALSANCAK' : '169 KONAK', 128, 24); }, false) }));
  dest.position.set(0, H - .2, L / 2 + .04); body.add(dest);
  for (const z of [L / 2 - (mini ? 1 : 2.2), -L / 2 + (mini ? 1 : 2.4)]) for (const x of [-W / 2 + .1, W / 2 - .1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .32, 16).rotateZ(Math.PI / 2), dk); w.position.set(x, .5, z); g.add(w); }
  const tl = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 1 }); tl.userData.rz = 1;
  for (const x of [-W / 2 + .25, W / 2 - .25]) mesh(new THREE.BoxGeometry(.3, .25, .05), tl, x, 1.1, -L / 2 - .02, 0, body);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { body, brake: tl, wheels: [] }; scene.add(g); return g;
}
const TRAFFIC = [
  ...[0, 1, 2].map(i => ({ car: makeCar([0xffc61a, 0x2a2a2a, 0x222222], { taxi: true, sedan: true, plate: '35 T ' + (210 + i * 37), rim: 0x9a9ea4 }), hl: 2.3, hw: .95, vmax: 17 + i })),
  { car: makeCar([0xc9ccd0, 0x4a4f55, 0xc9ccd0], { sedan: true, plate: '35 AB 482' }), hl: 2.3, hw: .95, vmax: 18 },
  { car: makeCar([0xb3202a, 0x3a1215, 0xb3202a], { hatch: true, plate: '35 KR 77' }), hl: 2.3, hw: .95, vmax: 16 },
  { car: makeBus(false), hl: 5.9, hw: 1.25, vmax: 13, heavy: 1 },
  { car: makeBus(true), hl: 2.8, hw: 1.0, vmax: 15 },
  // karşı şeritten gelenler (oyuncu karşıya geçerse kafa kafaya)
  { car: makeCar([0xffc61a, 0x2a2a2a, 0x222222], { taxi: true, sedan: true, plate: '35 T 904', rim: 0x9a9ea4 }), hl: 2.3, hw: .95, vmax: 18, opp: 1 },
  { car: makeCar([0x2b4c7e, 0x1a2333, 0x2b4c7e], { hatch: true, roof: 0x2b4c7e, plate: '35 EG 315' }), hl: 2.3, hw: .95, vmax: 17, opp: 1 },
  { car: makeBus(false), hl: 5.9, hw: 1.25, vmax: 13, heavy: 1, opp: 1 },
].filter((t, i) => (Q > 0 || i % 2 === 0 || (t.opp && !t.heavy)) || (scene.remove(t.car), false)).map(t => ({ ...t, s: 0, d: 0, v: 0, lane: 1.4, crash: 0, spin: 0, spinV: 0, side: 0, prev: 1, x: 0, z: 0, h: 0, y: 0 }));
function trafficReset() {
  TRAFFIC.forEach((t, i) => { t.s = START_R + 170 + i * 115 + Math.random() * 40; t.lane = (i % 2 ? -1.4 : 1.4); t.d = t.lane; t.v = t.vmax * (Q === 0 ? .9 : 1); t.crash = 0; t.spin = 0; t.spinV = 0; t.prev = 1; t.side = 0; if (t.opp && player.idx !== undefined) respawnTraffic(t); });
}
// oyuncunun bulunduğu yarım (gidiş +1 / dönüş -1) ve dünya ilerleme yönü
function playerSide() { const P = player; const i = nearestW(RX[P.idx], RZ[P.idx], P.widx); return Math.sign(frame(i, RX[P.idx], RZ[P.idx]).d) || 1; }
function respawnTraffic(t) {
  if (t.opp) {
    const P = player, side = playerSide(), wi = nearestW(P.x, P.z, P.widx), ws = frame(wi, P.x, P.z).s;
    for (let k = 0; k < 8; k++) {
      let s2 = ws + side * (150 + Math.random() * 250 + k * 30); s2 = clamp(s2, TURN_A + 30, TURN_K - 30);
      t.lane = Math.random() < .5 ? 1.4 : -1.4; const q = at(s2, -side * (LANE + (side > 0 ? -t.lane : t.lane) * 0)); const gi = rnearG(q.x, q.z); t.s = rframe(gi, q.x, q.z).s;
      if (!TRAFFIC.some(o => o !== t && o.opp && Math.abs(o.s - t.s) < 30) && groundAt(t.s, t.lane).h === 0 && groundAt(t.s + 20, t.lane).h === 0) break;
    }
    t.d = t.lane; t.v = t.vmax; t.crash = 0; t.spin = 0; t.spinV = 0; t.prev = 1; return;
  }
  let far = player.s + 260 + Math.random() * 260; t.s = far; t.lane = Math.random() < .5 ? 1.4 : -1.4;
  // aynı yerde rampa ya da başka araç varsa biraz ilerlet
  for (let k = 0; k < 6; k++) { if (TRAFFIC.some(o => o !== t && Math.abs(o.s - t.s) < 25) || groundAt(t.s, t.lane).h > 0 || groundAt(t.s + 20, t.lane).h > 0) t.s += 30; }
  t.d = t.lane; t.v = t.vmax; t.crash = 0; t.spin = 0; t.spinV = 0; t.prev = 1;
}
let TRAFFIC_OFF = false;
function trafficTick(dt) {
  const vis = state !== 'menu';
  for (const t of TRAFFIC) {
    if (TRAFFIC_OFF) { t.car.visible = false; t.s = 1e9; continue; }
    t.car.visible = vis; if (!vis) continue;
    if (state === 'race') {
      if (t.crash > 0) { t.crash -= dt; t.v = Math.max(0, t.v - 14 * dt); t.spin += t.spinV * dt; t.spinV *= 1 - 1.5 * dt; t.d = clamp(t.d + t.side * dt, -LIM, LIM); t.side *= 1 - 2 * dt; }
      else {
        // rampayı gördüyse şerit değiştir; önündekine yavaşla
        let want = t.lane; if (groundAt(t.s + 30, t.lane).h > 0 || groundAt(t.s + 8, t.lane).h > 0) want = -t.lane;
        let tv = t.vmax; for (const o of [...TRAFFIC, ...ais, player]) { if (o === t) continue; const os = o === player ? (o.gs ?? o.s) : o.s, od = o === player ? (o.gd ?? o.d) : o.d; let ds = os - t.s; ds -= Math.round(ds / LOOP_L) * LOOP_L; if (ds > 0 && ds < 16 && Math.abs(od - t.d) < 2) tv = Math.min(tv, (o.v ?? o.vf ?? t.v) - 1); }
        t.v += clamp(tv - t.v, -10 * dt, 3 * dt); t.d += clamp(want - t.d, -1.6 * dt, 1.6 * dt); if (Math.abs(want - t.d) < .05) t.lane = want;
        t.spin = wrapA(t.spin) * (1 - Math.min(1, 2 * dt));
      }
      t.s += t.v * dt;
      if (t.opp) { const side = playerSide(), wi = nearestW(t.x, t.z, t.wi), tw = frame(wi, t.x, t.z).s, pw = frame(player.widx ?? 0, player.x, player.z).s; t.wi = wi;
        if ((tw - pw) * side < -60 || Math.abs(tw - pw) > 700 || tw < TURN_A + 20 || tw > TURN_K - 20) respawnTraffic(t); }
      else if (t.s < player.s - 90 || t.s > player.s + 700) respawnTraffic(t);
    }
    const p = rat(t.s, t.d); t.x = p.x; t.z = p.z; t.h = p.h + t.spin;
    t.car.position.set(t.x, 0, t.z); t.car.rotation.y = t.h;
    t.car.userData.wheels.forEach(w => { w.w.rotation.x += t.v * dt / .36; });
  }
}
// oyuncu ↔ trafik: çarpışma ve yakın geçiş
function trafficHits() {
  if (TRAFFIC_OFF) return;
  const P = player, spd = Math.hypot(P.vx, P.vz);
  for (const t of TRAFFIC) {
    let ds = t.s - (P.gs ?? P.s); ds -= Math.round(ds / LOOP_L) * LOOP_L; const dd = t.d - (P.gd ?? P.d);
    const hl = t.hl + 2.25, hw = t.hw + .95;
    if (Math.abs(ds) < hl && Math.abs(dd) < hw && (P.y || 0) < 1.2) {
      const h = RH[P.gidx ?? P.idx], tx = Math.sin(h), tz = Math.cos(h), wx = -Math.cos(h), wz = Math.sin(h);
      const vf = P.vx * tx + P.vz * tz, vl = P.vx * wx + P.vz * wz, dv = vf - t.v;
      if (t.crash <= 0 && (Math.abs(dv) > 6 || Math.abs(vl) > 4)) {
        // sert çarpışma: trafik savrulur, oyuncu hız kaybeder (ağır araçta daha çok)
        const k = t.heavy ? .35 : .62; P.vx *= k; P.vz *= k; P.r *= .3; bump = 1; hitSnd(18);
        t.crash = 2.2; t.v = Math.max(t.v, vf * (t.heavy ? .3 : .75)); t.spinV = (Math.random() < .5 ? -1 : 1) * (t.heavy ? 1 : 5); t.side = Math.sign(dd || 1) * 3;
        pop(T('crash'), '', 'bad'); dust(lerp(P.x, t.x, .5), .3, lerp(P.z, t.z, .5), 7, 1.4); for (let i = 0; i < 4; i++) spark(lerp(P.x, t.x, .5), lerp(P.z, t.z, .5));
        if (t.heavy) { NOS.v = Math.max(0, NOS.v - .15); }
      } else {
        // hafif temas: ayır
        const lat = Math.abs(dd) / hw > Math.abs(ds) / hl;
        if (lat) { const push = (hw - Math.abs(dd)) * Math.sign(dd || 1); P.x -= wx * push * .7; P.z -= wz * push * .7; t.d += push * .3; }
        else if (ds > 0) { const push = hl - ds; P.x -= tx * push; P.z -= tz * push; if (dv > 0) { P.vx -= tx * dv; P.vz -= tz * dv; } }
      }
      t.prev = Math.sign(ds) || 1; t.hit = 1;
      continue;
    }
    const sg = Math.sign(ds) || 1;
    if (t.prev && sg !== t.prev && Math.abs(ds) < hl + 2) {
      if (!t.hit && Math.abs(dd) < hw + 1.15 && spd > 22 && t.crash <= 0) { ACT.nm++; gainNos(.12); pop(T('near'), '+NITRO', ''); }
      t.hit = 0;
    }
    if (Math.abs(ds) > 30) t.hit = 0;
    t.prev = sg;
  }
}

// ---------- FİZİK OBJELERİ (Bruno tarzı): çarpınca savrulan dubalar, kasalar, dev İZMİR harfleri ----------
const PROPS = [];
const _pq = new THREE.Quaternion(), _pw = new THREE.Quaternion(), _pv = new THREE.Vector3(), _pax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function addProp(obj, x, z, ry, he, m, opt = {}) {
  obj.position.set(x, (opt.y0 || 0) + he[1], z); obj.rotation.y = ry; obj.traverse(o => { if (o.isMesh) { o.castShadow = Q > 0; o.receiveShadow = true; } }); scene.add(obj);
  const p = { obj, he, m, ball: opt.ball, r: opt.r || Math.max(he[0], he[2]) + .15, v: new THREE.Vector3(), w: new THREE.Vector3(), awake: 0, grp: opt.grp, home: [obj.position.clone(), obj.quaternion.clone()], big: opt.big };
  PROPS.push(p); return p;
}
// duba
const CONE_G = (() => { const c = new THREE.ConeGeometry(.24, .72, 14).translate(0, .41, 0), b = new THREE.BoxGeometry(.56, .06, .56).translate(0, .03, 0), band = new THREE.CylinderGeometry(.13, .17, .14, 14).translate(0, .5, 0);
  const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) cc.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  return mergeGeometries([col(c.toNonIndexed(), 0xff5b1f), col(b.toNonIndexed(), 0xff5b1f), col(band.toNonIndexed(), 0xffffff)]).translate(0, -.39, 0); })();
const CONE_M = realMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }));
// kasa
const CRATE_TEX = canvasTex(128, 128, g => { g.fillStyle = '#c98a45'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#a86a2e'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32 + 28, 128, 4); g.strokeStyle = '#8a5522'; g.lineWidth = 10; g.strokeRect(5, 5, 118, 118); g.beginPath(); g.moveTo(8, 8); g.lineTo(120, 120); g.stroke(); }, false);
const CRATE_G = new THREE.BoxGeometry(.9, .9, .9), CRATE_M = realMat(new THREE.MeshStandardMaterial({ map: CRATE_TEX, roughness: .8 }));
// dev harfler (5x7 piksel yazı)
const FONT = { I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'], M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'] };
function letterGeo(ch, dot) { const px = .3, L = []; const rows = FONT[ch]; rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') L.push(new THREE.BoxGeometry(px, px, .45).translate((i - 2) * px, (6 - j) * px, 0)); })); if (dot) L.push(new THREE.BoxGeometry(px, px, .45).translate(0, 8 * px, 0)); const g = mergeGeometries(L); g.computeBoundingBox(); g.center(); return g; }
function buildProps() {
  // start ve dönüş öncesi: yolun üstünden geçen renkli bayrak dizileri (şenlik havası)
  { const tri = [], col = [], C = [0xff5b1f, 0xffffff, 0x1f8bff, 0xffc21f, 0xe63946, 0x2ec4b6].map(c => new THREE.Color(c));
    const lines = [START_S - 10, START_S + 18, START_S + 46, TURN_K - 60, TURN_A + 40];
    for (const s0 of lines) { const A = at(s0, -ROAD - 1.5), B = at(s0 + 3, ROAD + 1.5); const n = 26;
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(A.x, B.x, t), z = lerp(A.z, B.z, t), y = 8.6 - Math.sin(t * Math.PI) * 1.0, dx = (B.x - A.x) / n * .42, dz = (B.z - A.z) / n * .42, c = C[k % C.length];
        tri.push(x - dx, y, z - dz, x + dx, y, z + dz, x, y - .62, z); for (let q = 0; q < 3; q++) col.push(c.r, c.g, c.b); }
      for (const P of [A, B]) mesh(new THREE.CylinderGeometry(.07, .09, 8.8, 8), new THREE.MeshLambertMaterial({ color: 0xf2efe8 }), P.x, 4.4, P.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const fm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); fm.castShadow = Q > 0; scene.add(fm); }
  // rampaların iki yanına duba dizisi
  for (const R of RAMPS) for (const dd of [R.d0 - .9, R.d1 + .9]) for (let k = 0; k < 4; k++) { const p = rat(R.s - 4 + k * 4.5, dd); addProp(new THREE.Mesh(CONE_G, CONE_M), p.x, p.z, p.h, [.28, .39, .28], 4); }
  // dönüş göbeklerinin etrafında duba halkası
  for (const ts of [TURN_A, TURN_K]) { const c = at(ts, 0); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; addProp(new THREE.Mesh(CONE_G, CONE_M), c.x + Math.cos(a) * 6.1, c.z + Math.sin(a) * 6.1, a, [.28, .39, .28], 4); } }
  // kasa piramitleri (yol kenarında, istersen dal)
  const spots = []; for (let s = START_R + 260; s < START_R + LOOP_L - 100; s += 330) spots.push(s);
  spots.forEach((s, n) => { if (RAMPS.some(R => Math.abs(((s - R.s) % LOOP_L + LOOP_L) % LOOP_L) < 40)) return; for (let k = -60; k <= 60; k += 10) if (Math.abs(curvAt(s + k)) > .004) return; const d = n % 2 ? -2.9 : 2.9; const base = rat(s, d), grp = {};
    [[-1, 0], [0, 0], [1, 0], [-.5, 1], [.5, 1], [0, 2]].forEach(([i, j]) => { const x = base.x - Math.cos(base.h) * i * .95, z = base.z + Math.sin(base.h) * i * .95; addProp(new THREE.Mesh(CRATE_G, CRATE_M), x, z, base.h + (Math.random() - .5) * .1, [.45, .45, .45], 15, { y0: j * .9, grp }); }); });
  // dev plaj topları: yol kenarında, çarpınca zıplayıp yuvarlanır
  { const BT = canvasTex(256, 128, g => { const C = ['#ff5b1f', '#ffffff', '#1f8bff', '#ffc21f', '#ffffff', '#2ec4b6']; C.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 256 / 6, 0, 256 / 6 + 1, 128); }); }, false);
    const BG = new THREE.SphereGeometry(.6, 20, 14), BM = realMat(new THREE.MeshStandardMaterial({ map: BT, roughness: .35 }));
    for (let s = START_S + 140, n = 0; s < TURN_K - 80; s += 260, n++) { const p = at(s, (n % 2 ? -1 : 1) * (ROAD - 1.3)); addProp(new THREE.Mesh(BG, BM), p.x, p.z, Math.random() * 6, [.6, .6, .6], 3, { ball: 1, r: .65 }); } }
  // dev İZMİR harfleri: start düzlüğünde, deniz tarafı kaldırım kenarı
  const LM = [0xff5b1f, 0xffffff, 0x1f8bff, 0xffffff, 0xff5b1f].map(c => realMat(new THREE.MeshStandardMaterial({ color: c, roughness: .35, metalness: .05 })));
  [['I', 1], ['Z'], ['M'], ['I', 1], ['R']].forEach(([ch, dot], i) => { const g = letterGeo(ch, dot); const bb = g.boundingBox, he = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, .23];
    const p = at(START_S + 70, LANE + (i - 2) * 1.6); addProp(new THREE.Mesh(g, LM[i]), p.x, p.z, p.h + Math.PI, he, 60, { big: 1, r: .75 }); });
}
function wakeProp(p) { if (p.awake) return; p.awake = 1; p.still = 0; if (p.grp) PROPS.forEach(o => { if (o.grp === p.grp && !o.awake) { o.awake = 1; o.still = 0; o.v.set((Math.random() - .5), 0, (Math.random() - .5)); } }); }
function propsReset() { for (const p of PROPS) { p.obj.position.copy(p.home[0]); p.obj.quaternion.copy(p.home[1]); p.v.set(0, 0, 0); p.w.set(0, 0, 0); p.awake = 0; } }
function propsTick(dt) {
  if (!PROPS.length) return;
  // araçlarla temas
  for (const c of cars) { const cy = c.y || 0; for (const p of PROPS) { const o = p.obj.position, dx = o.x - c.x, dz = o.z - c.z, rr = p.r + 1.25; if (dx * dx + dz * dz > rr * rr || o.y - p.he[1] > cy + 1.3) continue;
      const dist = Math.hypot(dx, dz) || .01, nx = dx / dist, nz = dz / dist, cvx = c === player ? c.vx : Math.sin(c.h) * (c.v || 0), cvz = c === player ? c.vz : Math.cos(c.h) * (c.v || 0);
      const vn = (cvx - p.v.x) * nx + (cvz - p.v.z) * nz; o.x += nx * (rr - dist); o.z += nz * (rr - dist); if (vn <= 0) continue;
      const k = p.big ? 1.15 : 1.55; wakeProp(p); p.v.x += nx * vn * k + cvx * .25; p.v.z += nz * vn * k + cvz * .25; p.v.y = Math.min(p.v.y + (p.big ? 1.5 : 2.2) + vn * (p.big ? .14 : .3), p.big ? 7 : 11);
      p.w.set((Math.random() - .5) * vn * .9, (Math.random() - .5) * vn * .6, (Math.random() - .5) * vn * .9);
      if (c === player) { const f = 1 - clamp(p.m / CAR.m * 1.2, 0, .12); c.vx *= f; c.vz *= f; if (vn > 4) { dust(o.x, .2, o.z, p.big ? 7 : 4, p.big ? 1.6 : .9); bump = Math.min(1, bump + (p.big ? .5 : .15)); bonk(p.big ? 1 : .5); ACT.smash = (ACT.smash || 0) + 1; if (p.big) pop('İZMİR!', '+NITRO', 'td'); gainNos(p.big ? .08 : .02); } }
    } }
  // hareket
  for (const p of PROPS) { if (!p.awake) continue; const o = p.obj.position;
    p.v.y -= 19 * dt; o.addScaledVector(p.v, dt);
    // açısal hız → dönüş
    const wl = p.w.length(); if (wl > 1e-4) { _pq.setFromAxisAngle(_pv.copy(p.w).divideScalar(wl), wl * dt); p.obj.quaternion.premultiply(_pq); }
    // zemin: kutunun yukarı izdüşümü
    _pax[0].set(1, 0, 0).applyQuaternion(p.obj.quaternion); _pax[1].set(0, 1, 0).applyQuaternion(p.obj.quaternion); _pax[2].set(0, 0, 1).applyQuaternion(p.obj.quaternion);
    const hUp = Math.abs(_pax[0].y) * p.he[0] + Math.abs(_pax[1].y) * p.he[1] + Math.abs(_pax[2].y) * p.he[2];
    if (p.ball) { const hb = p.he[1]; if (o.y < hb) { o.y = hb; if (p.v.y < 0) p.v.y *= -.62; const fr = 1 - Math.min(1, .6 * dt); p.v.x *= fr; p.v.z *= fr; p.w.set(p.v.z / hb, 0, -p.v.x / hb); if (p.v.lengthSq() < .02 && Math.abs(p.v.y) < .2) { p.still = (p.still || 0) + dt; if (p.still > 1) p.awake = 0; } else p.still = 0; } }
    else if (o.y < hUp) { o.y = hUp; if (p.v.y < 0) p.v.y *= -.28; const fr = 1 - Math.min(1, 3.2 * dt); p.v.x *= fr; p.v.z *= fr;
      // en dik ekseni dünyanın yukarısına hizala (yere yatsın)
      let bi = 0, bv = 0; for (let i = 0; i < 3; i++) if (Math.abs(_pax[i].y) / p.he[i] > bv) { bv = Math.abs(_pax[i].y) / p.he[i]; bi = i; }
      const a = _pax[bi].multiplyScalar(Math.sign(_pax[bi].y) || 1); _pv.set(0, 1, 0).cross(a).multiplyScalar(-1); p.w.addScaledVector(_pv, 14 * dt); p.w.multiplyScalar(1 - Math.min(1, 4 * dt));
      if (p.v.lengthSq() < .04 && p.w.lengthSq() < .02) { p.still = (p.still || 0) + dt; if (p.still > 1) p.awake = 0; } else p.still = 0; }
    else p.w.multiplyScalar(1 - Math.min(1, .3 * dt));
    // uyanık objeler birbirine çarpar (piramit dağılır)
    for (const q of PROPS) { if (q === p) continue; const qo = q.obj.position, dx = qo.x - o.x, dy = qo.y - o.y, dz = qo.z - o.z, rr = (p.r + q.r) * .8, d2 = dx * dx + dy * dy + dz * dz; if (d2 > rr * rr) continue;
      const dd = Math.sqrt(d2) || .01, nx = dx / dd, ny = dy / dd, nz = dz / dd, rv = (p.v.x - q.v.x) * nx + (p.v.y - q.v.y) * ny + (p.v.z - q.v.z) * nz, pen = rr - dd, tm = p.m + q.m;
      o.x -= nx * pen * q.m / tm; o.y -= ny * pen * q.m / tm; o.z -= nz * pen * q.m / tm; qo.x += nx * pen * p.m / tm; qo.y += ny * pen * p.m / tm; qo.z += nz * pen * p.m / tm;
      if (rv > 0) { const j = rv * 1.3 / tm; p.v.x -= nx * j * q.m; p.v.y -= ny * j * q.m; p.v.z -= nz * j * q.m; q.v.x += nx * j * p.m; q.v.y += ny * j * p.m; q.v.z += nz * j * p.m; if (rv > 1.5) wakeProp(q); } }
  }
}
// kıvılcımlar
const sparks = []; const sparkM = new THREE.MeshBasicMaterial({ color: 0xffc04a });
const sparkG = new THREE.BoxGeometry(.06, .06, .3);
function spark(x, z) { for (let i = 0; i < 2; i++) { const m = sparks.find(s => !s.visible) || (sparks.length < 60 ? (() => { const s = new THREE.Mesh(sparkG, sparkM); scene.add(s); sparks.push(s); return s; })() : null); if (!m) return; m.visible = true; m.position.set(x + (Math.random() - .5), .5, z + (Math.random() - .5)); m.userData = { vx: (Math.random() - .5) * 8, vy: 2 + Math.random() * 4, vz: (Math.random() - .5) * 8, l: .4 }; } }
// toz bulutu (Bruno tarzı yumuşak puf)
const dusts = [], dustG = new THREE.IcosahedronGeometry(.5, 2), dustM = new THREE.MeshBasicMaterial({ color: 0xfaf4ea, transparent: true, opacity: .8, depthWrite: false });
function dust(x, y, z, n = 5, sz = 1) { for (let i = 0; i < n; i++) { const m = dusts.find(p => !p.visible) || (dusts.length < 50 ? (() => { const p = new THREE.Mesh(dustG, dustM.clone()); scene.add(p); dusts.push(p); return p; })() : null); if (!m) return; m.visible = true; m.position.set(x + (Math.random() - .5) * sz, y + Math.random() * .4, z + (Math.random() - .5) * sz); m.scale.setScalar(.3 * sz); m.userData = { vx: (Math.random() - .5) * 3, vy: 1 + Math.random() * 1.5, vz: (Math.random() - .5) * 3, l: .7 + Math.random() * .3, l0: 1, s: sz }; } }
function dustTick(dt) { for (const p of dusts) { if (!p.visible) continue; const u = p.userData; u.l -= dt; if (u.l <= 0) { p.visible = false; continue; } p.position.x += u.vx * dt; p.position.y += u.vy * dt; p.position.z += u.vz * dt; u.vx *= 1 - 2 * dt; u.vz *= 1 - 2 * dt; u.vy *= 1 - 2 * dt; const k = 1 - u.l; p.scale.setScalar((.3 + k * 1.4) * u.s); p.material.opacity = .8 * u.l; p.rotation.y += dt; } }
function sparkTick(dt) { dustTick(dt); sparks.forEach(s => { if (!s.visible) return; const u = s.userData; u.vy -= 20 * dt; s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; u.l -= dt; if (u.l <= 0 || s.position.y < 0) s.visible = false; }); }

// ---------- lastik izi, duman, NOS alevi ----------
const SKID_N = 360, skidM = new THREE.MeshBasicMaterial({ color: 0x15120f, transparent: true, opacity: .42, depthWrite: false, ...pOff(7) });
const skids = new THREE.InstancedMesh(new THREE.PlaneGeometry(.24, 1).rotateX(-Math.PI / 2), skidM, SKID_N);
skids.frustumCulled = false; skids.count = SKID_N; scene.add(skids);
{ const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SKID_N; i++) skids.setMatrixAt(i, z); }
let skidI = 0; const skidLast = [null, null];
function skidTick(on) {
  const P = player, c = Math.cos(P.h), sn = Math.sin(P.h);
  [-.82, .82].forEach((ox, k) => {
    const x = P.x + c * ox * -1 - sn * 1.4, z = P.z + sn * ox + -c * 1.4; // arka tekerler
    const L = skidLast[k];
    if (on && L) { const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d > .4) { _m.compose(_v.set((x + L.x) / 2, .06, (z + L.z) / 2), _q.setFromEuler(_e.set(0, Math.atan2(dx, dz), 0)), _s.set(1, 1, d)); skids.setMatrixAt(skidI, _m); skidI = (skidI + 1) % SKID_N; skids.instanceMatrix.needsUpdate = true; skidLast[k] = { x, z }; } }
    else skidLast[k] = on ? { x, z } : null;
  });
}
const smokeT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
const smokeM = new THREE.SpriteMaterial({ map: smokeT, color: 0xe8ddd2, transparent: true, depthWrite: false, opacity: .5 });
const puffs = [];
for (let i = 0; i < 40; i++) { const sp = new THREE.Sprite(smokeM.clone()); sp.visible = false; scene.add(sp); puffs.push(sp); }
let puffI = 0;
function puff(x, z, v) { const p = puffs[puffI = (puffI + 1) % puffs.length]; p.visible = true; p.position.set(x + (Math.random() - .5) * .6, .4, z + (Math.random() - .5) * .6); p.userData = { l: 1, vx: (Math.random() - .5) * 1.5 + v.x * .25, vz: (Math.random() - .5) * 1.5 + v.z * .25 }; p.scale.setScalar(1); }
function puffTick(dt) { puffs.forEach(p => { if (!p.visible) return; const u = p.userData; u.l -= dt * .9; if (u.l <= 0) { p.visible = false; return; } p.position.x += u.vx * dt; p.position.z += u.vz * dt; p.position.y += dt * .9; p.scale.setScalar(1 + (1 - u.l) * 4.5); p.material.opacity = u.l * .45; }); }
// NOS alevi (egzozlardan)
const flameM = new THREE.MeshBasicMaterial({ color: 0x6fc8ff, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false });
const flames = [-.5, .5].map(x => { const f = new THREE.Mesh(new THREE.ConeGeometry(.12, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), flameM); f.position.set(x, .38, -2.42); player.car.userData.body.add(f); return f; });
function carFxTick(dt, inp) {
  const P = player, on = state === 'race' && !P.air && slipAmt > .3 && Math.abs(P.vf || 0) > 6;
  skidTick(on);
  if (on && Math.random() < slipAmt * 1.2) { const c = Math.cos(P.h), sn = Math.sin(P.h); for (const ox of [-.8, .8]) puff(P.x - c * ox - sn * 1.6, P.z + sn * ox - c * 1.6, { x: P.vx, z: P.vz }); }
  puffTick(dt);
  flames.forEach(f => { f.visible = NOS.fx > .05; f.scale.set(.7 + NOS.fx * .2, .7 + NOS.fx * .2, (.35 + Math.random() * .45) * NOS.fx * 1.1); });
  // gövde: yaylı süspansiyon (öne/arkaya yatma, virajda yalpa)
  const u = P.car.userData, ax = ((P.vf || 0) - (P.pvf ?? P.vf ?? 0)) / Math.max(dt, 1e-3); P.pvf = P.vf || 0;
  const latA = (P.vf || 0) * (P.r || 0);
  const tp = clamp(-ax * .0042, -.05, .05), tr = clamp(latA * .0028, -.065, .065);
  P.sp = P.sp || { p: 0, pv: 0, r: 0, rv: 0 }; const S = P.sp;
  S.pv += ((tp - S.p) * 120 - S.pv * 14) * dt; S.p += S.pv * dt;
  S.rv += ((tr - S.r) * 110 - S.rv * 12) * dt; S.r += S.rv * dt;
  u.body.rotation.x = S.p; u.body.rotation.z = S.r;
  u.body.position.y = Math.sin(shakeT * .9) * .006 * clamp(Math.abs(P.vf || 0) / 30, 0, 1) - (P.land || 0) * .25;
}
// ---------- kamera ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let camInit = false, camYaw = 0, camRoll = 0, shakeT = 0;
let camMode = +(LS.getItem('ks-cam3') ?? 0); if (isNaN(camMode)) camMode = 0; // 3 maket (yukarıdan, varsayılan), 0 yakın takip, 1 uzak takip, 2 kaput
// korna (H): sevimli iki tonlu "dıt dıt", seyirciler coşar
function horn() { if (!AC || muted) return; const t = AC.currentTime; [0, .16].forEach((d, i) => { const g = AC.createGain(); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.13, t + d + .01); g.gain.setValueAtTime(.13, t + d + .11); g.gain.linearRampToValueAtTime(0, t + d + .14); g.connect(master); [440, 554].forEach(f => { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = f * (i ? 1 : 1.06); o.connect(g); o.start(t + d); o.stop(t + d + .15); }); }); crowdExcite = Math.min(1, crowdExcite + .6); }
addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat && state === 'race') horn(); });
addEventListener('keydown', e => { if (e.code === 'KeyC' && state === 'race') { camMode = (camMode + 1) % 4; LS.setItem('ks-cam3', camMode); camInit = false; } });
function chaseCam(dt) {
  const P = player; const v = Math.hypot(P.vx, P.vz), sp = clamp(v / 60, 0, 1.2);
  const velH = v > 3 ? Math.atan2(P.vx, P.vz) : P.h;
  if (camMode === 2) { // kaput kamerası
    const fx = Math.sin(P.h), fz = Math.cos(P.h), b = P.car.userData.body;
    camera.position.set(P.x + fx * 1.35, 1.1 + (P.y || 0) + b.rotation.x * -1.5, P.z + fz * 1.35);
    camera.lookAt(P.x + fx * 30, 1.0 + (P.y || 0) + Math.tan(P.pitch || 0) * 30, P.z + fz * 30); camera.rotateZ(b.rotation.z * .8);
    camera.fov = lerp(camera.fov, 68 + sp * 8, 1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); camInit = true; return;
  }
  if (camMode === 3) { // maket kamerası: yukarıdan çapraz, yavaş dönen, dar açı (minyatür şehir hissi)
    const want = P.h + wrapA(velH - P.h) * .6;
    if (!camInit) camYaw = want;
    camYaw += wrapA(want - camYaw) * (1 - Math.exp(-dt * 2.8));
    const back = 15 + sp * 2.5, up = 11.5 + sp * 1.5;
    const tgt = _v.set(P.x - Math.sin(camYaw) * back, up + (P.y || 0) * .6, P.z - Math.cos(camYaw) * back);
    if (!camInit) { camPos.copy(tgt); camInit = true; }
    const k = 1 - Math.exp(-dt * 6); camPos.lerp(tgt, k);
    const lk = _s.set(P.x + Math.sin(camYaw) * (4 + sp * 4), (P.y || 0) * .5, P.z + Math.cos(camYaw) * (4 + sp * 4));
    camLook.lerp(lk, 1 - Math.exp(-dt * 10));
    camera.position.copy(camPos); shakeT += dt * 40; const sh = bump * .3;
    camera.position.x += Math.sin(shakeT * 1.3) * sh; camera.position.y += Math.sin(shakeT * 1.7 + 1) * sh * .7;
    camera.lookAt(camLook);
    camera.fov = lerp(camera.fov, 40 + Math.min(sp, 1.1) * 6 + NOS.fx * 6, 1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); return;
  }
  const want = P.h + wrapA(velH - P.h) * .35;
  if (!camInit) camYaw = want;
  camYaw += wrapA(want - camYaw) * (1 - Math.exp(-dt * 4.2));
  const far = camMode === 1;
  const back = (far ? 7.4 : 5.6) + sp * .8, up = (far ? 2.5 : 1.75) + sp * .12;
  const tgt = _v.set(P.x - Math.sin(camYaw) * back, up + (P.y || 0) * .85, P.z - Math.cos(camYaw) * back);
  if (!camInit) { camPos.copy(tgt); camInit = true; }
  camPos.x = lerp(camPos.x, tgt.x, 1 - Math.exp(-dt * 11)); camPos.z = lerp(camPos.z, tgt.z, 1 - Math.exp(-dt * 11)); camPos.y = lerp(camPos.y, tgt.y, 1 - Math.exp(-dt * (P.air ? 3 : 5)));
  const la = 9 + sp * 5;
  const lk = _s.set(P.x + Math.sin(camYaw) * la, 1.15 + (P.y || 0) * .7, P.z + Math.cos(camYaw) * la);
  camLook.lerp(lk, 1 - Math.exp(-dt * 12));
  camera.position.copy(camPos);
  shakeT += dt * 40;
  const sh = bump * .22 + Math.max(0, sp - .75) * .012;
  camera.position.x += Math.sin(shakeT * 1.3) * sh; camera.position.y += Math.sin(shakeT * 1.7 + 1) * sh * .7;
  camera.lookAt(camLook);
  camRoll = lerp(camRoll, -(P.r || 0) * .02 * sp, 1 - Math.exp(-dt * 4));
  camera.rotateZ(camRoll);
  const fov = 58 + Math.min(sp, 1.1) * 12 + NOS.fx * 9; camera.fov = lerp(camera.fov, fov, 1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix();
}
let orbitA = .9, menuT = 0;
const MOUSE = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { MOUSE.x = e.clientX / innerWidth * 2 - 1; MOUSE.y = e.clientY / innerHeight * 2 - 1; });
const HERO = at(FINISH_S - 150, LANE);
function menuCam(dt) {
  menuT += dt; if (!REDUCED) orbitA += dt * .045;
  MOUSE.sx = lerp(MOUSE.sx, REDUCED ? 0 : MOUSE.x, 1 - Math.exp(-dt * 3)); MOUSE.sy = lerp(MOUSE.sy, REDUCED ? 0 : MOUSE.y, 1 - Math.exp(-dt * 3));
  const P = { x: HERO.x, z: HERO.z, h: HERO.h }, port = innerHeight > innerWidth;
  // açılışta yavaşça yaklaşan kamera (reveal): arkadan 3/4, önde gün batımı ve Konak (konsept görseldeki gibi)
  const rev = document.body.classList.contains('shown') ? clamp(menuT / 4.5, 0, 1) : 0, ease = 1 - Math.pow(1 - rev, 3);
  const fx = Math.sin(P.h), fz = Math.cos(P.h), wx = -Math.cos(P.h), wz = Math.sin(P.h); // ileri, deniz tarafı
  const sw = Math.sin(menuT * .11) * .9 + MOUSE.sx * .5, back = lerp(28, port ? 11 : 10.5, ease) + Math.sin(menuT * .07) * .6;
  const side = (port ? -.6 : -2.9) + sw;
  const cy = lerp(8, port ? 2.2 : 2.05, ease) - MOUSE.sy * .18;
  camera.position.set(P.x - fx * back + wx * side, cy, P.z - fz * back + wz * side);
  const look = port ? 10 : 22, lside = port ? 0 : -3.2;
  camera.lookAt(P.x + fx * look + wx * lside, port ? -2.6 : .55, P.z + fz * look + wz * lside);
  camera.fov = port ? 62 : 42; camera.updateProjectionMatrix();
}
let endA = 0;
function endCam(dt) {
  endA += dt * .15; const P = player;
  const sq = at(FINISH_S + 40, -40);
  camera.position.set(P.x + Math.sin(endA) * 14, 4 + Math.sin(endA * .7), P.z + Math.cos(endA) * 14);
  camera.lookAt(lerp(P.x, sq.x, .3), 4, lerp(P.z, sq.z, .3));
}

// ---------- ses (WebAudio, sentez) ----------
let AC = null, master, eng, eng2, engF, engG, wind, windG, muted = LS.getItem('ks-mute') !== '0'; // ses varsayılan kapalı (Lusion kuralı); oyuncu açarsa hatırlanır
let squealG = null, nosG = null;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = muted ? 0 : .6; master.connect(AC.destination);
  engF = AC.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 900; engG = AC.createGain(); engG.gain.value = 0;
  eng = AC.createOscillator(); eng.type = 'sawtooth'; eng2 = AC.createOscillator(); eng2.type = 'square';
  const g2 = AC.createGain(); g2.gain.value = .35; eng.connect(engF); eng2.connect(g2).connect(engF); engF.connect(engG).connect(master); eng.start(); eng2.start();
  const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  wind = AC.createBufferSource(); wind.buffer = buf; wind.loop = true; const wf = AC.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 600; windG = AC.createGain(); windG.gain.value = 0;
  wind.connect(wf).connect(windG).connect(master); wind.start();
  // lastik sesi: dar bantlı gürültü, kaymayla açılır
  const sq = AC.createBufferSource(); sq.buffer = buf; sq.loop = true; sq.playbackRate.value = .9; const sf = AC.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1900; sf.Q.value = 9; squealG = AC.createGain(); squealG.gain.value = 0; sq.connect(sf).connect(squealG).connect(master); sq.start();
  const ns = AC.createBufferSource(); ns.buffer = buf; ns.loop = true; const nf = AC.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2400; nosG = AC.createGain(); nosG.gain.value = 0; ns.connect(nf).connect(nosG).connect(master); ns.start();
}
function bonk(k) { if (!AC || muted) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(320 - k * 140 + Math.random() * 60, t); o.frequency.exponentialRampToValueAtTime(110 - k * 40, t + .18); g.gain.setValueAtTime(.18 * k + .06, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(master); o.start(t); o.stop(t + .24); }
function hitSnd(v) { if (!AC || muted) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(120, AC.currentTime); o.frequency.exponentialRampToValueAtTime(40, AC.currentTime + .25); g.gain.setValueAtTime(clamp(v / 20, .05, .4), AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .3); o.connect(g).connect(master); o.start(); o.stop(AC.currentTime + .3); }
function beep(f, d = .15, type = 'square', v = .25) { if (!AC || muted) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g).connect(master); o.start(); o.stop(AC.currentTime + d); }
function audioTick(inp) {
  if (!AC) return; const t = AC.currentTime;
  const v = state === 'race' || state === 'count' || state === 'end' ? Math.abs(player.vf || 0) : 0;
  const rpm = state === 'count' ? (inp.gas ? .8 : .25) : gRpm;
  const f = 42 + rpm * 150 + NOS.fx * 12;
  eng.frequency.setTargetAtTime(f, t, .05); eng2.frequency.setTargetAtTime(f * .5, t, .05);
  engF.frequency.setTargetAtTime(500 + rpm * 1600, t, .05);
  engG.gain.setTargetAtTime(state === 'menu' ? 0 : (.09 + (inp.gas ? .09 : 0)), t, .1);
  windG.gain.setTargetAtTime(state === 'menu' ? 0 : clamp(v / 57, 0, 1) * .12 + scrapeT * .6, t, .05);
  squealG.gain.setTargetAtTime(state === 'race' ? clamp(slipAmt - .25, 0, .6) * .22 : 0, t, .05);
  nosG.gain.setTargetAtTime(state === 'race' ? NOS.fx * .07 : 0, t, .08);
}
function setMute(m) { muted = m; LS.setItem('ks-mute', m ? '1' : '0'); $('bMute').style.opacity = m ? .45 : 1; $('bSnd').querySelector('em').textContent = m ? T('off') : T('on'); if (master) master.gain.value = m ? 0 : .6; if (!m) audioInit(); }

// ---------- HUD ----------
const mini = $('mini').getContext('2d'), MW = 272, MH = 240;
let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9; for (let i = 0; i <= N; i += 5) { minX = Math.min(minX, PX[i]); maxX = Math.max(maxX, PX[i]); minZ = Math.min(minZ, PZ[i]); maxZ = Math.max(maxZ, PZ[i]); }
// harita: kuzey yukarı. Kordon uzun ve ince olduğu için yan yatırıp (doğu yukarı değil) kutuya sığdırıyoruz: z → yatay, x → dikey
const mSc = Math.min((MW - 50) / (maxZ - minZ), (MH - 50) / Math.max(1, maxX - minX)), mcx = (minX + maxX) / 2, mcz = (minZ + maxZ) / 2;
const MP = (x, z) => [MW / 2 + (z - mcz) * mSc, MH / 2 + (x - mcx) * mSc];
const miniPath = new Path2D(); for (let i = 0; i <= RN; i += 3) { const k = wrapI(i), [X, Y] = MP(RX[k], RZ[k]); i ? miniPath.lineTo(X, Y) : miniPath.moveTo(X, Y); } miniPath.closePath();
function drawMini() {
  const g = mini; g.clearRect(0, 0, MW, MH);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.stroke(miniPath);
  const dot = (s, col, r, ring) => { const p = rat(s, 0); const [X, Y] = MP(p.x, p.z); g.fillStyle = col; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); if (ring) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, r + 5, 0, 7); g.stroke(); } };
  { const p = rat(START_R, 0), [X, Y] = MP(p.x, p.z); g.fillStyle = '#fff'; g.fillRect(X - 1.5, Y - 9, 3, 18); }
  if (ROAM) { const [X, Y] = MP(RACE_PT.x, RACE_PT.z); g.fillStyle = '#fff'; g.fillRect(X - 1, Y - 9, 2, 12); g.fillRect(X + 1, Y - 9, 7, 5); }
  if (ROAM) { const tg = MIS.st === 'pick' ? MIS.from : MIS.st === 'drop' ? MIS.to : null; if (tg) { const [X, Y] = MP(tg.x, tg.z); g.fillStyle = '#FF5B1F'; g.beginPath(); g.arc(X, Y, 6, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.stroke(); } }
  if (!ROAM) ais.forEach(a => dot(a.s, hex(a.color), 5)); dot(player.s, '#FF5B1F', 7, true);
}
// analog gösterge (devir + dijital hız + vites)
const gauge = $('gauge').getContext('2d');
function gearOf(v) { const gears = [0, 14, 24, 33, 42, 51, 70]; let gi = 1; while (gi < 6 && v > gears[gi]) gi++; return [gi, clamp((v - gears[gi - 1]) / (gears[gi] - gears[gi - 1]), 0, 1)]; }
let gRpm = 0;
function drawGauge(dt) {
  const v = Math.abs(player.vf || 0), gi = player.gear === undefined ? 1 : (player.gear < 0 ? 'R' : player.gear), r = 0;
  const target = state === 'count' ? (keys.KeyW || keys.ArrowUp || touch.G ? .75 : .12) : clamp((player.rpm || 900) / 8000, .1, 1);
  gRpm = lerp(gRpm, target, 1 - Math.exp(-dt * 10));
  const g = gauge, C = 150, R = 124; g.clearRect(0, 0, 300, 300);
  const a0 = Math.PI * .75, a1 = Math.PI * 2.25, A = t => a0 + (a1 - a0) * t;
  g.fillStyle = 'rgba(16,17,22,.42)'; g.beginPath(); g.arc(C, C, R + 18, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.beginPath(); g.arc(C, C, R + 18, 0, 7); g.stroke();
  // devir yayı
  g.lineCap = 'butt'; g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 6; g.beginPath(); g.arc(C, C, R, a0, a1); g.stroke();
  const rr = clamp(gRpm, 0, 1); g.strokeStyle = rr > 7 / 8 ? '#fff' : '#FF5B1F'; g.beginPath(); g.arc(C, C, R, a0, A(rr)); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '500 17px "Geist Mono",monospace';
  for (let i = 0; i <= 32; i++) {
    const t = i / 32, a = A(t), big = i % 4 === 0, c = Math.cos(a), s = Math.sin(a);
    g.strokeStyle = t > 7 / 8 ? '#FF5B1F' : 'rgba(255,255,255,' + (big ? .9 : .45) + ')'; g.lineWidth = big ? 2 : 1;
    g.beginPath(); g.moveTo(C + c * (R - (big ? 20 : 12)), C + s * (R - (big ? 20 : 12))); g.lineTo(C + c * (R - 7), C + s * (R - 7)); g.stroke();
    if (big) { g.fillStyle = t > 7 / 8 ? '#FF5B1F' : 'rgba(255,255,255,.75)'; g.fillText(i / 4, C + c * (R - 36), C + s * (R - 36)); }
  }
  const na = A(rr); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(C + Math.cos(na) * 58, C + Math.sin(na) * 58); g.lineTo(C + Math.cos(na) * (R - 10), C + Math.sin(na) * (R - 10)); g.stroke();
  g.fillStyle = '#fff'; g.font = '600 70px Geist,system-ui,sans-serif'; g.fillText(Math.round(v * 3.6), C, C + 8);
  g.font = '500 15px "Geist Mono",monospace'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText(T('kmh').toUpperCase(), C, C + 52);
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(C, C + 98, 21, 0, 7); g.stroke();
  g.fillStyle = NOS.fx > .1 ? '#FF5B1F' : '#fff'; g.font = '600 24px Geist,system-ui,sans-serif'; g.fillText(state === 'count' ? 'N' : gi, C, C + 99);
}
const fmtT = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + s.toFixed(2).padStart(5, '0'); };
function standings() { return [...cars].sort((a, b) => (b.finished - a.finished) || (a.finished && b.finished ? a.ft - b.ft : b.s - a.s)); }
let lastLm = '', lmT = 0, lastLap = 1;
// ---------- checkpoint kapıları (GTA yarışları gibi): sıradaki ışıklı kapı + ondan sonrakinin sönük hali ----------
const CP_SP = 110;
const CPG = (() => { const mk = (op) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffb52e, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const sd of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 6, 12, 1, true), m); post.position.set(sd * 4.4, 3, 0); g.add(post); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(8.8, .35, .35), m); bar.position.y = 5.6; g.add(bar);
    const ch = new THREE.Mesh(new THREE.ConeGeometry(.9, 1.4, 3).rotateX(Math.PI / 2), m); ch.position.y = 7.2; g.add(ch); ch.userData.spin = 1;
    g.visible = false; scene.add(g); return g; };
  return [mk(.75), mk(.25)]; })();
let cpLast = -1;
function cpTick(t) {
  const on = state === 'race' && !player.finished && !ROAM; CPG.forEach(g => g.visible = on); if (!on) { cpLast = -1; return; }
  const k = Math.floor((player.s - START_R) / CP_SP) + 1;
  if (cpLast >= 0 && k > cpLast) beep(880 + (k % 4) * 110, .12, 'sine', .12);
  cpLast = k;
  CPG.forEach((g, j) => { const ss = START_R + (k + j) * CP_SP, p = rat(ss, 0); g.position.set(p.x, groundAt(ss, 0).h, p.z); g.rotation.y = p.h; g.children[3].rotation.z = t * 2; g.scale.setScalar(j ? .92 : 1 + Math.sin(t * 6) * .03); });
}

// ---------- serbest sürüş görevleri: taksi (müşteriyi al, istediği yere götür) ----------
const SPOTS = [
  { s: S0 + 52, d: ROAD - 1.4, tr: 'Gündoğdu Meydanı', en: 'Gündoğdu Square' },
  { s: 430, d: -(ROAD - 1.4), tr: 'Kordon kafeleri', en: 'Kordon cafés' },
  { s: 520, d: BACK_D + ST_HW - 1.3, tr: 'Alsancak arka cadde', en: 'Alsancak back street' },
  { s: 840, d: ROAD - 1.4, tr: 'Cumhuriyet Meydanı', en: 'Cumhuriyet Square' },
  { s: 1100, d: BACK_D + ST_HW - 1.3, tr: 'Alsancak çarşı', en: 'Alsancak bazaar' },
  { s: 1360, d: ROAD - 1.4, tr: 'Pasaport İskelesi', en: 'Pasaport Pier' },
  { s: 1560, d: -(ROAD - 1.4), tr: 'Kordon apartmanları', en: 'Kordon apartments' },
  { s: FINISH_S - 70, d: ROAD - 1.4, tr: 'Konak İskelesi', en: 'Konak Pier' },
].map(o => { const p = at(o.s, o.d); return { ...o, x: p.x, z: p.z, h: p.h }; });
const FOOD = [
  { s: 360, d: BACK_D - ST_HW + 1.3, tr: 'Alsancak Boyozcusu', en: 'Alsancak Boyoz shop', item: 'boyoz' },
  { s: 640, d: BACK_D + ST_HW - 1.3, tr: 'Kumrucu', en: 'Kumru shop', item: 'kumru' },
  { s: 1010, d: BACK_D - ST_HW + 1.3, tr: 'Gevrekçi', en: 'Gevrek bakery', item: 'gevrek' },
  { s: 1210, d: BACK_D + ST_HW - 1.3, tr: 'Boyozcu Ali Usta', en: 'Ali Usta Boyoz', item: 'boyoz' },
  { s: 900, d: -(ROAD - 1.4), tr: 'Kordon Kumrucusu', en: 'Kordon Kumru', item: 'kumru' },
].map(o => { const p = at(o.s, o.d); return { ...o, x: p.x, z: p.z, h: p.h }; });
// ---------- arka cadde detayları: Alsancak usulü sokak lambası zincirleri, saksı ağaçları, babalar ----------
{
  const nearC = s => CONNS.some(c => Math.abs(s - c) < ST_HW + 3) || FOOD.some(o => Math.abs(o.s - s) < 4);
  const Tr = [], Tc = [], Tp = [], Bo = [], Bu = [], wire = [];
  const dFar = BACK_D - ST_HW - .75, dNear = BACK_D + ST_HW + .6;
  DETOURS.forEach(([a, b]) => {
    for (let s = a + 10; s < b - 6; s += 16 + rnd() * 6) { if (nearC(s)) continue; const p = at(s, dFar), h = 2 + rnd() * .8;
      Tp.push({ x: p.x, z: p.z, ry: p.h }); Tr.push({ x: p.x, z: p.z, sy: h }); Tc.push({ x: p.x, y: h + 1.1, z: p.z, ry: rnd() * 6, sx: 1.25, sy: 1.6 + rnd() * .4, sz: 1.25, c: pick([0xffffff, 0xe4eed6, 0xd6e8c8]) }); }
    for (let s = a + 4; s < b - 2; s += 3.2) { if (nearC(s)) continue; const p = at(s, dNear); Bo.push({ x: p.x, z: p.z }); }
    if (Q > 0) for (let s = a + 6; s < b - 6; s += 13) { // zikzak lamba zinciri
      const A = at(s, BACK_D - ST_HW - .6), B = at(s + 6.5, BACK_D + ST_HW + .5), n = 12;
      for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(A.x, B.x, t), z = lerp(A.z, B.z, t), y = 6.6 - Math.sin(t * Math.PI) * .9;
        if (i) wire.push(wire.lx, wire.ly, wire.lz, x, y, z); wire.lx = x; wire.ly = y; wire.lz = z; if (i % 2 === 1) Bu.push({ x, y: y - .12, z }); }
    }
  });
  inst(new THREE.BoxGeometry(1.1, .45, 1.1).translate(0, .4, 0), new THREE.MeshStandardMaterial({ color: 0x8c8178, roughness: .9 }), Tp, false);
  inst(new THREE.CylinderGeometry(.08, .12, 1, 5).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x6d5038 }), Tr, false);
  inst(leafCrown(1, 22, 5), LEAF_M, Tc);
  inst(new THREE.CylinderGeometry(.07, .08, .9, 8).translate(0, .45 + .18, 0), new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: .6, roughness: .4 }), Bo, false);
  if (Bu.length) {
    const bm = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffc870, emissiveIntensity: 1.6 });
    inst(new THREE.SphereGeometry(.09, 8, 6), bm, Bu, false);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x2a2a2a })));
  }
}
const KAFE = [];
// ---------- hedef görsel: "Kordon Kahve" kafesi (koyu tente, tabela, teras) + şehir tarafı kaldırım babaları ----------
{
  const ink = '#1d2126', sgn = (txt, w, h, fs) => canvasTex(w, h, (c) => { c.fillStyle = ink; c.fillRect(0, 0, w, h); c.fillStyle = '#f4efe6'; c.font = `600 ${fs}px Geist, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (c.letterSpacing !== undefined) c.letterSpacing = `${fs * .18}px`; c.fillText(txt, w / 2, h / 2 + 2); c.fillStyle = '#ff5b1f'; c.fillRect(w * .5 - 18, h - 10, 36, 3); }, false);
  const awM = new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: .75 }), metal = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: .6, roughness: .4 });
  const signT = sgn('KORDON KAHVE', 1024, 128, 70), signM = new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: .12, roughness: .6 });
  const valT = sgn('KORDON KAHVE · 1952', 1024, 64, 34), valM = new THREE.MeshStandardMaterial({ map: valT, roughness: .7 });
  const potM = new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: .8 }), woodM = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: .7 });
  const Pl = [], Pc = [], Tt = [], Tl = [], Ch = [];
  for (const s0 of [START_S + 58, START_S - 44, START_S + 420]) {
    if (inGap(s0, -1) || inGap(s0 + 5, -1) || inGap(s0 - 5, -1)) continue; KAFE.push(at(s0, -19));
    const G = place(s0, -19), A0 = at(s0, -19), A1 = at(s0, -18); G.rotation.y = Math.atan2(A1.x - A0.x, A1.z - A0.z); // yerel: x = yol boyunca, +z = yola doğru
    mesh(new THREE.BoxGeometry(11, .12, 2.8).rotateX(-.12), awM, 0, 3.35, 1.4, 0, G);          // tente
    mesh(new THREE.BoxGeometry(11, .34, .05), [valM, valM, valM, valM, valM, valM], 0, 3.05, 2.82, 0, G); // tente saçağı yazısı
    mesh(new THREE.BoxGeometry(7.2, .9, .14), [metal, metal, metal, metal, signM, signM], 0, 4.05, .12, 0, G); // cephe tabelası
    for (const x of [-5.3, 5.3]) mesh(new THREE.CylinderGeometry(.04, .04, 3.1, 6), metal, x, 1.55, 2.75, 0, G);
    G.updateMatrixWorld(true); const w = v => v.applyMatrix4(G.matrixWorld);
    for (let k = 0; k < 5; k++) { const x = -4.4 + k * 2.2; const a = w(new THREE.Vector3(x, 0, 3.3)); Pl.push({ x: a.x, z: a.z, ry: G.rotation.y }); Pc.push({ x: a.x, y: .95, z: a.z, ry: rnd() * 6, sx: .75, sy: .55, sz: .75, c: pick([0xffffff, 0xe4eed6]) }); }
    for (let k = 0; k < 4; k++) { const x = -3.6 + k * 2.4, a = w(new THREE.Vector3(x, 0, 1.6)); Tt.push({ x: a.x, y: .74, z: a.z }); Tl.push({ x: a.x, z: a.z });
      for (const dx of [-.55, .55]) { const b = w(new THREE.Vector3(x + dx, 0, 1.6)); Ch.push({ x: b.x, z: b.z, ry: G.rotation.y + (dx < 0 ? Math.PI / 2 : -Math.PI / 2) }); } }
  }
  inst(new THREE.BoxGeometry(1.7, .62, .5).translate(0, .31, 0), potM, Pl, false);
  inst(leafCrown(1, 14, 4), LEAF_M, Pc, false);
  inst(new THREE.CylinderGeometry(.36, .36, .04, 14), woodM, Tt, false);
  inst(new THREE.CylinderGeometry(.03, .05, .74, 6).translate(0, .37, 0), metal, Tl, false);
  inst(mergeGeometries([new THREE.BoxGeometry(.4, .05, .4).translate(0, .45, 0), new THREE.BoxGeometry(.05, .45, .4).translate(-.18, .7, 0), new THREE.BoxGeometry(.04, .45, .04).translate(.17, .22, .17), new THREE.BoxGeometry(.04, .45, .04).translate(.17, .22, -.17), new THREE.BoxGeometry(.04, .45, .04).translate(-.17, .22, .17), new THREE.BoxGeometry(.04, .45, .04).translate(-.17, .22, -.17)].map(g => g.toNonIndexed())), metal, Ch, false);
  // şehir tarafı kaldırım kenarında koyu babalar (hedefteki gibi)
  const Bo = []; for (let s = START_S - 260; s < START_S + 700; s += 4.2) { if (inGap(s, -1) || CONNS.some(c => Math.abs(s - c) < ST_HW + 2)) continue; const p = at(s, -ROAD - 1.05); Bo.push({ x: p.x, z: p.z }); }
  inst(mergeGeometries([new THREE.CylinderGeometry(.1, .11, .85, 10).translate(0, .55, 0), new THREE.SphereGeometry(.1, 10, 6, 0, 6.3, 0, 1.6).translate(0, .97, 0)].map(g => g.toNonIndexed())), metal, Bo, false);
}
// ---------- hedef görsel: direklerde Türk bayrakları, yön tabelaları, bisiklet yolu işaretleri ----------
{
  const flagT = canvasTex(256, 512, g => { // dikey flama: kırmızı zemin, ay-yıldız
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(118, 190, 64, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(134, 190, 51, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 27, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(188 + Math.cos(a) * r, 190 + Math.sin(a) * r); } g.fill();
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 512);
  }, false);
  const P = [], F = [];
  for (let s = START_S + 40; s < FINISH_S - 60; s += 38) { if (inGap(s, -1) || nearConn(s, s, 6)) continue; const p = at(s, -ROAD - 1.1); P.push({ x: p.x, z: p.z }); F.push({ x: p.x, y: 6.1, z: p.z, ry: p.h }); }
  inst(new THREE.CylinderGeometry(.06, .08, 8.2, 8).translate(0, 4.1, 0), new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: .6, roughness: .35 }), P, false);
  inst(new THREE.PlaneGeometry(1.05, 2.1).translate(.62, 0, 0), new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide, roughness: .85 }), F, false);
  // yön tabelaları (Konak / Alsancak / Karşıyaka)
  const signT = (rows) => canvasTex(512, 384, g => {
    rows.forEach(([txt, dir], i) => { const y = i * 128; g.fillStyle = '#2f3338'; g.fillRect(0, y + 4, 512, 120); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(10, y + 14, 492, 100);
      g.fillStyle = '#fff'; g.font = '600 58px Arial'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(txt, 34, y + 66);
      g.save(); g.translate(452, y + 64); if (dir < 0) g.scale(-1, 1); g.beginPath(); g.moveTo(-30, -7); g.lineTo(6, -7); g.lineTo(6, -22); g.lineTo(32, 0); g.lineTo(6, 22); g.lineTo(6, 7); g.lineTo(-30, 7); g.closePath(); g.fill(); g.restore(); });
  }, false);
  const tA = signT([['Konak', 1], ['Alsancak', -1], ['Karşıyaka', -1]]), tB = signT([['Alsancak', 1], ['Konak', -1], ['Pasaport', -1]]);
  const pm = new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: .5, roughness: .5 });
  [[START_S + 70, tA, 0], [700, tA, 0], [1180, tA, 0], [FINISH_S - 120, tB, 1]].forEach(([s0, tex, back]) => {
    const p = at(s0, back ? ROAD + 1.3 : -ROAD - 1.3), G = new THREE.Group(); G.position.set(p.x, 0, p.z); G.rotation.y = p.h + (back ? 0 : Math.PI); scene.add(G);
    mesh(new THREE.CylinderGeometry(.08, .08, 4.6, 8), pm, 0, 2.3, 0, 0, G);
    const bm = new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }); mesh(new THREE.BoxGeometry(2.3, 1.72, .06), [pm, pm, pm, pm, bm, bm], 0, 3.45, .1, 0, G);
  });
  // bisiklet yolu işaretleri
  const bikeT = canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.arc(68, 160, 44, 0, 7); g.stroke(); g.beginPath(); g.arc(190, 160, 44, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(68, 160); g.lineTo(108, 92); g.lineTo(170, 92); g.lineTo(190, 160); g.moveTo(108, 92); g.lineTo(128, 160); g.lineTo(170, 92); g.moveTo(96, 76); g.lineTo(124, 76); g.moveTo(170, 92); g.lineTo(162, 66); g.lineTo(184, 62); g.stroke(); }, false);
  const BK = []; for (let s = 30; s < FINISH_S - 30; s += 46) { if (inGap(s, 1)) continue; const p = at(s, 12.7); BK.push({ x: p.x, y: .135, z: p.z, ry: p.h + Math.PI / 2, rx: -Math.PI / 2 }); }
  const bkM = new THREE.MeshStandardMaterial({ map: bikeT, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4 });
  const bkG = new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2); inst(bkG, bkM, BK.map(o => ({ ...o, rx: 0 })), false);
}
// dükkan tabelası: teslimat dükkanları haritada belli olsun
FOOD.forEach(o => {
  const sd = (o.d < BACK_D || (o.d > -20 && o.d < 0)) ? -1 : 1, p = at(o.s, o.d + sd * 2.6), lbl = o.item.toUpperCase(), col = { boyoz: '#c8102e', kumru: '#e07a00', gevrek: '#8a5a20' }[o.item];
  const t = canvasTex(512, 192, g => { g.fillStyle = col; g.fillRect(0, 0, 512, 192); g.fillStyle = '#fff'; g.fillRect(10, 10, 492, 4); g.fillRect(10, 178, 492, 4); g.font = '900 96px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lbl, 256, 92); g.font = '600 26px Arial'; g.fillText('İZMİR · TAZE · SICAK', 256, 158); }, false);
  const G = new THREE.Group(); G.position.set(p.x, 0, p.z); G.rotation.y = p.h; scene.add(G); // bıçak tabela: yol boyunca iki yönden okunur
  const pm = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: .5, roughness: .45 });
  mesh(new THREE.CylinderGeometry(.06, .06, 3.2, 8), pm, -1.05, 1.6, 0, 0, G); mesh(new THREE.CylinderGeometry(.06, .06, 3.2, 8), pm, 1.05, 1.6, 0, 0, G);
  const bm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35, roughness: .6 });
  mesh(new THREE.BoxGeometry(2.4, .9, .08), [pm, pm, pm, pm, bm, bm], 0, 2.85, 0, 0, G);
  mesh(new THREE.BoxGeometry(1.8, .9, .6), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: .7 }), 0, .45, sd * 0, 0, G);
});
const ITEMS = { boyoz: { i: '🥐', tr: 'boyoz', en: 'boyoz' }, kumru: { i: '🥪', tr: 'kumru', en: 'kumru' }, gevrek: { i: '🥯', tr: 'gevrek', en: 'gevrek' } };
const MIS = { job: 'taxi', cond: 100, pb: 0, n: 0, st: 'off', from: null, to: null, t: 0, tl: +(LS.getItem('ks-tl') || 0), wait: 0, done: +(LS.getItem('ks-taxi') || 0) };
const misBeam = (() => {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 40, 24, 1, true), m); b.position.y = 20; g.add(b);
  const r = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .9, depthWrite: false })); r.position.y = .22; g.add(r);
  g.visible = false; scene.add(g); return g;
})();
const misPax = (() => { // bekleyen müşteri (el sallar)
  const g = new THREE.Group(), sk = new THREE.MeshStandardMaterial({ color: 0xd9a77e, roughness: .6 });
  const body = new THREE.Mesh(crowdGeo, new THREE.MeshStandardMaterial({ color: 0x2a6f97, roughness: .8 })), legs = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: .9 }));
  const head = new THREE.Mesh(new THREE.SphereGeometry(.105, 14, 10).scale(1, 1.18, 1.05), sk); head.position.y = 1.62;
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .5, 3, 8).translate(0, .3, 0), sk.clone()); arm.material.color.set(0x2a6f97); arm.position.set(-.27, 1.36, 0);
  [body, legs, head, arm].forEach(o => { o.castShadow = true; g.add(o); }); g.userData.arm = arm; g.visible = false; scene.add(g); return g;
})();
const misArrow = (() => { const m = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.5, 4).rotateX(Math.PI / 2).scale(1, .35, 1), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .95, depthTest: false })); m.renderOrder = 9; m.visible = false; scene.add(m); return m; })();
const sName = o => o[LANG] || o.tr, rpick = a => a[Math.floor(Math.random() * a.length)];
const fmtTL = v => '₺' + Math.round(v).toLocaleString('tr-TR');
function misNew() {
  MIS.job = MIS.n++ === 0 ? 'taxi' : Math.random() < .5 ? 'taxi' : 'food'; const L = MIS.job === 'taxi' ? SPOTS : FOOD;
  const far = L.filter(o => Math.hypot(o.x - player.x, o.z - player.z) > 160);
  MIS.from = rpick(far.length ? far : L);
  if (MIS.n === 1) { const dd = o => Math.hypot(o.x - player.x, o.z - player.z); MIS.from = L.filter(o => dd(o) > 25).sort((a, b) => dd(a) - dd(b))[0] || MIS.from; } /* ilk iş yakında: ilk ödül 30 sn içinde */
  MIS.st = 'pick'; MIS.t = 0; misPax.visible = false;
  if (MIS.job !== 'taxi') return;
  misPax.position.set(MIS.from.x, .18, MIS.from.z); misPax.rotation.y = MIS.from.h + (MIS.from.d > 0 ? -Math.PI / 2 : Math.PI / 2);
  misPax.visible = true;
}
function misTick(dt, t) {
  const on = ROAM && (state === 'race'); if (!on) { misBeam.visible = misPax.visible = misArrow.visible = false; if (!ROAM) MIS.st = 'off'; return; }
  if (MIS.st === 'off') { MIS.wait = 1.5; MIS.st = 'wait'; }
  if (MIS.st === 'wait') { MIS.wait -= dt; if (MIS.wait <= 0) misNew(); }
  const tg = MIS.st === 'pick' ? MIS.from : MIS.st === 'drop' ? MIS.to : null;
  misBeam.visible = misArrow.visible = !!tg; if (!tg) { misPax.visible = false; return; }
  const col = MIS.st === 'pick' ? (MIS.job === 'taxi' ? 0xffd23f : 0xff8c2e) : 0x3ddc84; misBeam.children.forEach(o => o.material.color.set(col)); misArrow.material.color.set(col);
  misBeam.position.set(tg.x, 0, tg.z); misBeam.children[1].scale.setScalar(1 + Math.sin(t * 4) * .06);
  if (misPax.visible) misPax.userData.arm.rotation.z = -(2.6 + Math.sin(t * 7) * .45);
  const dx = tg.x - player.x, dz = tg.z - player.z, dist = Math.hypot(dx, dz), v = Math.abs(player.vf || 0);
  misArrow.position.set(player.x, (player.y || 0) + 2.9 + Math.sin(t * 3) * .08, player.z); misArrow.rotation.set(0, Math.atan2(dx, dz), 0); misArrow.visible = dist > 12;
  if (MIS.st === 'drop') { MIS.t -= dt; if (MIS.t <= 0) { pop(T(MIS.job === 'taxi' ? 'mFail' : 'fLate'), sName(MIS.to), 'bad'); MIS.st = 'wait'; MIS.wait = 3; return; } }
  if (MIS.st === 'drop' && MIS.job === 'food' && bump > MIS.pb + .08) { MIS.cond = Math.max(0, MIS.cond - (bump - MIS.pb) * 40); if (MIS.cond <= 0) { pop(T('fRuin'), '', 'bad'); MIS.st = 'wait'; MIS.wait = 3; MIS.pb = bump; return; } pop('−' + Math.round((bump - MIS.pb) * 40) + '%', T('fHit'), 'bad'); }
  MIS.pb = bump;
  if (dist < 6.5 && v < 6) {
    if (MIS.st === 'pick') {
      misPax.visible = false; const cand = SPOTS.filter(o => o !== MIS.from && Math.abs(o.s - MIS.from.s) > 280);
      MIS.to = MIS.n === 1 ? cand.filter(o => Math.abs(o.s - MIS.from.s) > 200).sort((a, b) => Math.abs(a.s - MIS.from.s) - Math.abs(b.s - MIS.from.s))[0] || rpick(cand) : rpick(cand); const road = Math.abs(MIS.to.s - MIS.from.s) + Math.abs(MIS.to.d - MIS.from.d) * 1.5;
      MIS.t = MIS.t0 = Math.round(road / (MIS.job === 'taxi' ? 13 : 15) + 18); MIS.st = 'drop'; MIS.pay = Math.round(35 + road * .09); MIS.cond = 100;
      if (MIS.job === 'taxi') pop(T('mIn'), '→ ' + sName(MIS.to)); else pop(T('fGot'), '→ ' + sName(MIS.to)); beep(660, .12, 'sine', .15); setTimeout(() => beep(990, .16, 'sine', .15), 120);
    } else {
      const k = MIS.job === 'food' ? MIS.cond / 100 : 1, bonus = Math.round(MIS.pay * .6 * clamp(MIS.t / MIS.t0, 0, 1) * k), earnV = Math.round(MIS.pay * k) + bonus, why = MIS.job;
      MIS.done++; LS.setItem('ks-taxi', MIS.done); earn(earnV, why);
      pop('+' + fmtTL(earnV), bonus ? T('mFast') + ' +' + fmtTL(bonus) : sName(MIS.to), 'big');
      MIS.st = 'wait'; MIS.wait = 2.5;
    }
  }
}
// ---------- gizli nazar boncukları (koleksiyon, kalıcı) ----------
const NZ = (() => {
  const W = [[450, BACK_D], [310, -24], [690, -30], [1150, BACK_D + 2], [960, -18], [1250, -34], [600, 0], [FINISH_S - 40, -6], [205, 6.5], [1450, -6.5], [1700, 0], [800, -6.5]]
    .map(([s, d]) => { const p = at(s, d); return { x: p.x, y: 1.3, z: p.z }; });
  RAMPS.slice(0, 2).forEach(R => { const p = rat(R.s + RAMP_LEN + 12, (R.d0 + R.d1) / 2); W.push({ x: p.x, y: 3.2, z: p.z, air: 1 }); });
  const mats = [0x0b3d91, 0xffffff, 0x5ec8f2, 0x111111].map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: .25, metalness: .1, emissive: c, emissiveIntensity: i === 3 ? 0 : .35 }));
  const geo = [.62, .45, .31, .15].map((r, i) => new THREE.CylinderGeometry(r, r, .12 + i * .035, 32).rotateX(Math.PI / 2));
  const glow = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false });
  const got = +(LS.getItem('ks-nazar') || 0);
  return W.map((o, i) => { const g = new THREE.Group(); geo.forEach((gg, k) => g.add(new THREE.Mesh(gg, mats[k]))); const h = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), glow); g.add(h);
    g.position.set(o.x, o.y, o.z); g.visible = false; scene.add(g); return { ...o, g, got: !!(got & (1 << i)) }; });
})();
const nzCount = () => NZ.filter(o => o.got).length;
function nzTick(dt, t) {
  const on = ROAM && state === 'race';
  NZ.forEach((o, i) => {
    o.g.visible = on && !o.got; if (!o.g.visible) return;
    o.g.rotation.y = t * 1.6 + i; o.g.position.y = o.y + Math.sin(t * 2 + i) * .18;
    const py = (player.y || 0) + .6;
    if (Math.hypot(o.x - player.x, o.z - player.z, (o.y - py) * (o.air ? .7 : .4)) < 3.4) {
      o.got = true; let m = 0; NZ.forEach((q, k) => { if (q.got) m |= 1 << k; }); LS.setItem('ks-nazar', m);
      const n = nzCount(); pop(T('nz') + ' ' + n + '/' + NZ.length, n === NZ.length ? T('nzAll') : '+₺50', 'big'); earn(50, 'nz');
    }
  });
}
// ---------- yarış haritada bir başlangıç noktası: işarete gir, çark dönsün ----------
const RACE_PT = (() => { const p = at(START_S - 30, -LANE); return { x: p.x, z: p.z }; })();
const raceMark = (() => {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xff5b1f, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 40, 24, 1, true), m); b.position.y = 20; g.add(b);
  const ck = canvasTex(256, 256, c => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#111'; c.fillRect(i * 32, j * 32, 32, 32); } }, false);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ck, transparent: true, opacity: .85, depthWrite: false })); disc.position.y = .2; g.add(disc);
  const lt = canvasTex(512, 160, c => { c.fillStyle = 'rgba(255,91,31,.95)'; c.beginPath(); if (c.roundRect) c.roundRect(8, 8, 496, 144, 72); else c.rect(8, 8, 496, 144); c.fill(); c.fillStyle = '#fff'; c.font = '800 76px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🏁 ' + (LANG === 'tr' ? 'YARIŞ' : 'RACE'), 256, 84); }, false);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthWrite: false })); sp.scale.set(5.6, 1.75, 1); sp.position.y = 5.5; g.add(sp); g.userData.sp = sp;
  g.position.set(RACE_PT.x, 0, RACE_PT.z); g.visible = false; scene.add(g); return g;
})();
let raceArm = 0;
function raceMarkTick(dt, t) {
  const on = ROAM && state === 'race'; raceMark.visible = on; if (!on) { raceArm = 0; return; }
  raceMark.userData.sp.position.y = 5.5 + Math.sin(t * 2.5) * .2; raceMark.children[1].rotation.y = t * .5;
  const d = Math.hypot(RACE_PT.x - player.x, RACE_PT.z - player.z);
  if (d > 9) raceArm = 1; // önce uzaklaşmak gerek (başlarken üstünde doğmasın)
  if (raceArm && d < 4.5) { raceArm = 0; enterRace(); }
}
function enterRace() {
  ROAM = false; document.body.classList.remove('roam'); ais.forEach(a => a.car.visible = true); $('pops').innerHTML = '';
  state = 'menu'; menuT = 4; spin();
}
// HUD ikonları (tek çizgi kalınlığı, beyaz; vurgu rengi CSS'ten)
const IC = {
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="6.4" opacity=".45"/><path d="M10 7.5v9M10 11l4-1.6M10 13.6l4-1.6M10 16.5c2.6 0 4.2-1.3 4.6-3.4"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
  taxi: '<svg viewBox="0 0 24 24"><path d="M4 16.5V12l2-4.6c.3-.7 1-1.2 1.8-1.2h8.4c.8 0 1.5.5 1.8 1.2L20 12v4.5M4 16.5h16M4 12h16"/><path d="M9.5 6.2 10 4h4l.5 2.2"/><circle cx="7.6" cy="16.6" r="1.7"/><circle cx="16.4" cy="16.6" r="1.7"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8.5h14l-1.2 11H6.2z"/><path d="M8.8 8.5V7a3.2 3.2 0 0 1 6.4 0v1.5"/><path d="M9.5 13.5c1.5 1.2 3.5 1.2 5 0"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  wait: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};
const DAY_GOAL = 500, today = new Date().toISOString().slice(0, 10);
const DAY = (() => { try { const o = JSON.parse(LS.getItem('ks-day') || '{}'); return o.d === today ? o : { d: today, e: 0, g: 0 }; } catch (e) { return { d: today, e: 0, g: 0 }; } })();
let walletShown = MIS.tl, lastIc = '';
$('wCoin').innerHTML = IC.coin;
function earn(v, why) { // para kazanınca: sayaç, uçan paralar, parıltı, ses
  MIS.tl += v; LS.setItem('ks-tl', MIS.tl); DAY.e += v;
  if (!DAY.g && DAY.e >= DAY_GOAL) { DAY.g = 1; MIS.tl += 100; LS.setItem('ks-tl', MIS.tl); setTimeout(() => pop(T('dayDone'), '+₺100', 'big'), 900); }
  LS.setItem('ks-day', JSON.stringify(DAY)); rewardFx(v);
}
function rewardFx(v) {
  whoosh(); [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, .16, 'triangle', .14), 120 + i * 80));
  goldBurst(player.x, (player.y || 0) + 1.2, player.z);
  const fl = $('flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
  if (REDUCED) return;
  const box = $('coinFx'), tg = $('wCoin').getBoundingClientRect(), n = clamp(Math.round(v / 25), 6, 14);
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.innerHTML = IC.coin; box.appendChild(c);
    const x0 = innerWidth * .5 + (Math.random() - .5) * 140, y0 = innerHeight * .58 + (Math.random() - .5) * 60, mx = x0 + (Math.random() - .5) * 260, my = y0 - 90 - Math.random() * 120;
    const a = c.animate([{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1.15)`, opacity: 1, offset: .35 }, { transform: `translate(${tg.x}px,${tg.y}px) scale(.7)`, opacity: 1 }], { duration: 900 + i * 45, easing: 'cubic-bezier(.35,0,0,1)', fill: 'forwards' });
    a.onfinish = () => { c.remove(); beep(1800 + Math.random() * 400, .04, 'sine', .05); const w = $('wallet'); w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump'); };
  }
}
function whoosh() { if (!AC || muted) return; const t = AC.currentTime, len = AC.sampleRate * .45, b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
  const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = b; bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(2600, t + .4); g.gain.value = .22; src.connect(bp); bp.connect(g); g.connect(AC.destination); src.start(t); }
const GOLD = []; // 3D altın parıltı
function goldBurst(x, y, z) {
  if (!GOLD.length) { const m = new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); for (let i = 0; i < 28; i++) { const p = new THREE.Mesh(new THREE.OctahedronGeometry(.09), m.clone()); p.visible = false; scene.add(p); GOLD.push(p); } }
  GOLD.forEach(p => { p.visible = true; p.position.set(x, y, z); const a = Math.random() * 6.28, u = 2 + Math.random() * 5; p.userData = { vx: Math.cos(a) * u, vy: 3 + Math.random() * 5, vz: Math.sin(a) * u, l: .7 + Math.random() * .5 }; });
}
function goldTick(dt) { for (const p of GOLD) { if (!p.visible) continue; const u = p.userData; u.l -= dt; if (u.l <= 0) { p.visible = false; continue; } u.vy -= 12 * dt; p.position.x += u.vx * dt; p.position.y += u.vy * dt; p.position.z += u.vz * dt; p.rotation.y += dt * 8; p.material.opacity = Math.min(1, u.l * 2); p.scale.setScalar(1 + (1 - u.l) * 1.5); } }
function misHud(dt) {
  walletShown += (MIS.tl - walletShown) * Math.min(1, dt * 5); if (Math.abs(MIS.tl - walletShown) < .6) walletShown = MIS.tl;
  $('wMoney').textContent = fmtTL(walletShown); $('wNz').innerHTML = IC.eye + nzCount() + '/' + NZ.length;
  $('wDay').textContent = DAY.g ? T('dayOk') : T('day') + ' ' + fmtTL(Math.min(DAY.e, DAY_GOAL)) + ' / ' + fmtTL(DAY_GOAL); $('wBar').firstChild.style.transform = `scaleX(${Math.min(1, DAY.e / DAY_GOAL)})`;
  const tg = MIS.st === 'pick' ? MIS.from : MIS.st === 'drop' ? MIS.to : null;
  const it = MIS.job === 'food' && MIS.from ? ITEMS[MIS.from.item] : null;
  const ic = !tg ? 'wait' : MIS.st === 'drop' ? (MIS.job === 'taxi' ? 'pin' : 'bag') : MIS.job === 'taxi' ? 'taxi' : 'bag';
  if (ic !== lastIc) { lastIc = ic; $('oIc').innerHTML = IC[ic]; const o = $('objPill'); o.classList.remove('new'); void o.offsetWidth; o.classList.add('new'); }
  $('oTxt').textContent = !tg ? T('mWait') : MIS.job === 'taxi' ? (MIS.st === 'pick' ? T('mPick') : T('mDrop')) + ' · ' + sName(tg) : (MIS.st === 'pick' ? T('fPick').replace('%', it[LANG]) : T('fDrop')) + ' · ' + sName(tg);
  const d = tg ? Math.round(Math.hypot(tg.x - player.x, tg.z - player.z)) : 0, parts = [];
  if (tg) parts.push(d + ' m'); if (MIS.st === 'drop') parts.push(Math.max(0, Math.ceil(MIS.t)) + ' s');
  if (MIS.job === 'food' && MIS.st === 'drop') parts.push(LANG === 'tr' ? '%' + Math.round(MIS.cond) : Math.round(MIS.cond) + '%');
  const om = $('oMeta'); om.textContent = parts.join('  ·  '); om.classList.toggle('low', MIS.st === 'drop' && (MIS.t < 10 || (MIS.job === 'food' && MIS.cond < 50)));
}
// ---------- serbest sürüş: yuvarlak harita (araç yönü yukarı) + rota ----------
const RM = (() => {
  const road = new Path2D(), street = new Path2D(), sea = new Path2D();
  for (let i = 0; i <= N; i += 2) i ? road.lineTo(PX[i], PZ[i]) : road.moveTo(PX[i], PZ[i]);
  DETOURS.forEach(([a, b]) => { for (let q = a - ST_HW; q <= b + ST_HW; q += 4) { const p = at(q, BACK_D); q === a - ST_HW ? street.moveTo(p.x, p.z) : street.lineTo(p.x, p.z); } });
  CONNS.forEach(c => { const p = at(c, 0), q = at(c, BACK_D); street.moveTo(p.x, p.z); street.lineTo(q.x, q.z); });
  for (let q = -400; q <= TOTAL + 400; q += 20) { const p = at(clamp(q, 0, TOTAL), 24); const e = at(clamp(q, 0, TOTAL), 0); const x = p.x + (q < 0 ? Math.sin(e.h) * q : q > TOTAL ? Math.sin(e.h) * (q - TOTAL) : 0), z = p.z + (q < 0 ? Math.cos(e.h) * q : q > TOTAL ? Math.cos(e.h) * (q - TOTAL) : 0); q === -400 ? sea.moveTo(x, z) : sea.lineTo(x, z); }
  for (let q = TOTAL + 400; q >= -400; q -= 40) { const p = at(clamp(q, 0, TOTAL), 1500); sea.lineTo(p.x, p.z); } sea.closePath();
  return { road, street, sea, cv: $('rmap'), g: $('rmap').getContext('2d') };
})();
function drawRMap() {
  const { cv, g } = RM, W = cv.width, C = W / 2, R = C - 4, k = W / 440; // ~220 m yarıçap
  const h = player.h, a = -Math.cos(h), b = -Math.sin(h), c = Math.sin(h), d = -Math.cos(h);
  const toC = (x, z) => [C + k * (a * (x - player.x) + c * (z - player.z)), C + k * (b * (x - player.x) + d * (z - player.z))];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W);
  g.save(); g.beginPath(); g.arc(C, C, R, 0, 7); g.clip();
  g.fillStyle = 'rgba(28,31,38,.86)'; g.fillRect(0, 0, W, W);
  g.setTransform(a * k, b * k, c * k, d * k, C - k * (a * player.x + c * player.z), C - k * (b * player.x + d * player.z));
  g.fillStyle = 'rgba(40,92,126,.9)'; g.fill(RM.sea);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#6b717c'; g.lineWidth = 17; g.stroke(RM.road); g.lineWidth = 9; g.stroke(RM.street);
  g.strokeStyle = '#8c929c'; g.lineWidth = 1.2; g.setLineDash([5, 6]); g.stroke(RM.road); g.setLineDash([]);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const tg = MIS.st === 'pick' ? MIS.from : MIS.st === 'drop' ? MIS.to : null;
  if (tg) {
    let [X, Y] = toC(tg.x, tg.z); const dd = Math.hypot(X - C, Y - C), lim = R - 30; if (dd > lim) { X = C + (X - C) / dd * lim; Y = C + (Y - C) / dd * lim; }
    g.strokeStyle = '#FF5B1F'; g.lineWidth = 4 * (W / 200); g.setLineDash([2, 9 * (W / 200)]); g.beginPath(); g.moveTo(C, C); g.lineTo(X, Y); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#FF5B1F'; g.beginPath(); g.arc(X, Y - 7 * k * 1.7, 7 * k * 1.7, Math.PI, 0); g.lineTo(X, Y); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y - 7 * k * 1.7, 2.6 * k * 1.7, 0, 7); g.fill();
  }
  { const [X, Y] = toC(RACE_PT.x, RACE_PT.z); if (Math.hypot(X - C, Y - C) < R - 8) { g.fillStyle = '#fff'; g.fillRect(X - 1.5, Y - 14, 3, 16); g.fillRect(X + 1.5, Y - 14, 10, 7); } }
  g.fillStyle = '#fff'; g.beginPath(); const u = W / 200; g.moveTo(C, C - 11 * u); g.lineTo(C + 8 * u, C + 9 * u); g.lineTo(C, C + 4 * u); g.lineTo(C - 8 * u, C + 9 * u); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2 * u; g.beginPath(); g.arc(C, C, R, 0, 7); g.stroke();
  const nx = c * -1, ny = d * -1, nl = Math.hypot(nx, ny) || 1; const NX = C + nx / nl * (R - 1), NY = C + ny / nl * (R - 1); // kuzey = -z
  g.fillStyle = '#0b0c10'; g.beginPath(); g.arc(NX, NY, 11 * u, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `600 ${13 * u}px Geist,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', NX, NY + .5);
  $('spd').firstChild.textContent = Math.round(Math.abs(player.vf || 0) * 3.6);
}
function hudTick(dt) {
  const st = standings(); const pos = st.indexOf(player) + 1;
  const lap = clamp(Math.floor((player.s - START_R) / LOOP_L) + 1, 1, LAPS);
  $('pos').querySelector('b').textContent = lap; $('pos').querySelector('span').textContent = '/' + LAPS; $('posN').textContent = pos + '/4';
  if (lap !== lastLap) { if (lap > 1 && state === 'race' && !ROAM) { $('place').textContent = lap === LAPS ? T('lastLap') : T('lapL') + ' ' + lap + '/' + LAPS; $('place').classList.add('on'); lmT = 2.5; beep(660, .25, 'triangle'); } lastLap = lap; }
  $('time').textContent = fmtT(raceT);
  const pr = clamp((player.s - START_R) / (FINISH_R - START_R), 0, 1); $('prog').querySelector('i').style.width = pr * 100 + '%';
  $('draft').hidden = !draftOn || state !== 'race' || player.finished || ROAM; $('draft').textContent = '» ' + T('draft') + ' «';
  if (player.wrong && !ROAM) { $('draft').hidden = false; $('draft').textContent = '⚠ ' + T('wrong'); }
  // simge yaklaşınca isim göster
  if (!player.widx) { let b = 0, bd = 1e9; for (let i = 0; i <= N; i += 2) { const d = (PX[i] - player.x) ** 2 + (PZ[i] - player.z) ** 2; if (d < bd) { bd = d; b = i; } } player.widx = b; }
  player.widx = nearest(player.x, player.z, player.widx); const ws = player.widx * STEP;
  let near = ''; for (const [k, s] of landmarks) if (Math.abs(ws - s) < 90 && TXT[LANG].lm[k]) near = k;
  if (near !== lastLm) { lastLm = near; if (near) { $('place').textContent = '📍 ' + T('lm')[near]; $('place').classList.add('on'); lmT = 3.5; } }
  lmT -= dt; if (lmT <= 0) $('place').classList.remove('on');
  if (ROAM) misHud(dt);
  if (ROAM) drawRMap(); else { drawMini(); drawGauge(dt); }
  $('nos').querySelector('i').style.width = (NOS.v * 100).toFixed(1) + '%'; $('nos').classList.toggle('full', NOS.v > .98); $('nos').classList.toggle('on', !!NOS.on);
}

// ---------- çark (slot): yarış rastgele verilir ----------
const REELS = [RACES, TIMES, LEVELS];
const label = (o, k) => `<i>${o.icon || (k === 0 ? '🏁' : '')}</i>${o[LANG]}`;
let spinning = false;
function spin() {
  if (spinning) return; spinning = true; if (!muted) audioInit();
  show('menu', 0); show('end', 0); show('hud', 0); show('touch', 0); show('top', 0); show('spin', 1); document.body.classList.add('inMenu'); if (state === 'end') { state = 'menu'; menuT = 4; }
  $('spinN').textContent = '#' + String((+LS.getItem('ks-spins') || 0) + 1).padStart(4, '0'); $('bGo').hidden = true; $('spinRes').innerHTML = '';
  const res = REELS.map(wpick);
  REELS.forEach((L, k) => {
    const el = $('s' + k), reel = el.closest('.reel'); reel.classList.remove('stop', 'rare');
    const items = []; for (let i = 0; i < 18 + k * 6; i++) items.push(L[(i + k) % L.length]); items.push(res[k]);
    el.innerHTML = items.map(o => `<div>${label(o, k)}</div>`).join('');
    el.style.transition = 'none'; el.style.transform = 'translateY(0)'; const H = el.firstChild.offsetHeight || 92;
    const dur = 1.1 + k * .7;
    el.style.transition = `transform ${dur}s cubic-bezier(.12,.6,.2,1)`; el.style.transform = `translateY(${-(items.length - 1) * H}px)`;
    let ticks = 0; const tk = setInterval(() => { if (++ticks > dur * 14) return clearInterval(tk); beep(300 + k * 120 + Math.random() * 60, .03, 'square', .06); }, 70);
    setTimeout(() => {
      clearInterval(tk); reel.classList.add('stop'); if (res[k].rare) reel.classList.add('rare');
      beep(res[k].rare ? 1320 : 880, res[k].rare ? .5 : .2, 'triangle', .25);
      if (k === 1) applyTime(res[1]); // arka plan hemen değişsin
      if (k === 2) {
        setRace(res[0]); RUN.lvl = res[2]; resetRace(); spinning = false;
        const r = res[0]; $('spinRes').innerHTML = `<b>${r[LANG]}</b> · ${r['d' + LANG]}<br>${res[1].icon} ${res[1][LANG]} · ${res[2].icon} ${res[2][LANG]}` + (res.some(o => o.rare) ? `<br><span class="rare">${T('rareL')}</span>` : '');
        $('bGo').hidden = false; showBest();
        LS.setItem('ks-spins', (+LS.getItem('ks-spins') || 0) + 1);
      }
    }, dur * 1000 + 60);
  });
}

// ---------- akış ----------
function show(id, v) { $(id).hidden = !v; }
let curtainBusy = false;
function startGame() {
  if (curtainBusy) return;
  if (REDUCED) return startGameNow();
  curtainBusy = true; const c = $('curtain'); c.className = ''; void c.offsetWidth; c.className = 'in';
  setTimeout(() => { startGameNow(); c.className = 'out'; setTimeout(() => { c.className = ''; curtainBusy = false; }, 950); }, 720);
}
function startGameNow(roam) {
  ROAM = !!roam; document.body.classList.toggle('roam', ROAM); ais.forEach(a => a.car.visible = !ROAM);
  audioInit(); resetRace(); camInit = false; document.body.classList.remove('inMenu'); slipAmt = 0; player.drift = 0; player.r = 0; player.gear = 1; player.shiftT = 0; player.rpm = 900; player.ax = 0;
  show('menu', 0); show('end', 0); show('pauseS', 0); show('spin', 0); show('hud', 1); show('top', 1); show('touch', isTouch);
  state = 'count'; countT = 3; lastBeep = 4; paused = false;
  if (ROAM) { state = 'race'; $('count').hidden = true; }
}
function startRoam() {
  if (curtainBusy) return; setRace(RACES[0]); if (RUN.time.id !== 'day') applyTime(TIMES[1]); if (!muted) audioInit();
  if (REDUCED) return startGameNow(true);
  curtainBusy = true; const c = $('curtain'); c.className = ''; void c.offsetWidth; c.className = 'in';
  setTimeout(() => { startGameNow(true); c.className = 'out'; setTimeout(() => { c.className = ''; curtainBusy = false; }, 950); }, 720);
}
function toMenu() { paused = false; if (AC) AC.resume(); ROAM = false; document.body.classList.remove('roam'); ais.forEach(a => a.car.visible = true); show('pauseS', 0); show('hud', 0); show('touch', 0); show('top', 0); show('end', 0); show('spin', 0); show('menu', 1); document.body.classList.add('inMenu'); state = 'menu'; menuT = 4; showBest(); }
let lastBeep = 4;
function countTick(dt) {
  countT -= dt; const n = Math.ceil(countT);
  if (n !== lastBeep) { lastBeep = n; if (n > 0) beep(440, .18); else beep(880, .4); }
  const c = $('count'); c.hidden = false;
  if (countT > 0) { if (c.textContent !== String(n)) { c.textContent = n; c.classList.remove('go', 'tick'); void c.offsetWidth; c.classList.add('tick'); } }
  else { c.textContent = T('go'); c.classList.add('go'); state = 'race'; setTimeout(() => { if (state !== 'count') c.hidden = true; }, 800); }
}
function finishRace() {
  if (endShown) return; endShown = true; crowdExcite = 1;
  const st = standings(); const pos = st.indexOf(player) + 1;
  const bk = 'ks-best-' + RUN.race.id, best = +LS.getItem(bk) || 0; const rec = !best || player.ft < best; if (rec) LS.setItem(bk, player.ft.toFixed(2));
  setTimeout(() => {
    state = 'end'; show('hud', 0); show('touch', 0); show('top', 0); show('end', 1);
    $('eTitle').textContent = T('titles')[pos - 1]; $('ePos').textContent = pos + (LANG === 'tr' ? '.' : ['st', 'nd', 'rd', 'th'][pos - 1]); $('eRace').textContent = RUN.race[LANG];
    const rows = st.map((c, i) => `<span class="${c === player ? 'me' : ''}">${T('place')[i]} &nbsp;${c === player ? T('you') : c.name}</span><span class="${c === player ? 'me' : ''}">${c.finished ? fmtT(c.ft) : '—'}</span>`).join('');
    $('eStats').innerHTML = rows + `<span>${T('topS')}</span><span>${Math.round(player.top)} ${T('kmh')}</span>` + `<span>${T('act')}</span><span>${ACT.td} · ${ACT.nm}</span>` + `<span>${T('smash')}</span><span>${ACT.smash || 0}</span>` + (rec ? `<span class="rec">+ ${T('newRec')}</span>` : `<span>${T('best')}</span><span>${fmtT(best)}</span>`);
    showBest();
  }, 2200);
}
function showBest() { let b = 0; RACES.forEach(r => { const v = +LS.getItem('ks-best-' + r.id) || 0; if (v && r.id === 'tur') b = v; }); $('bestM').textContent = b ? fmtT(b) : '—'; try { $('mMoney').textContent = fmtTL(MIS.tl); $('mNz').textContent = nzCount() + '/' + NZ.length; $('mJobs').textContent = MIS.done; } catch (e) { /* ilk dil kurulumunda henüz yok */ } }
function togglePause(force) {
  if (state !== 'race' && state !== 'count') return;
  paused = force === true ? true : !paused; show('pauseS', paused);
  if (AC) paused ? AC.suspend() : AC.resume();
}

// ---------- döngü ----------
const clock = new THREE.Clock();
let fpsAcc = 0, fpsN = 0, lowFpsT = 0;
function tick() {
  requestAnimationFrame(tick);
  let dt = Math.min(clock.getDelta(), .05); const t = clock.elapsedTime;
  if (paused) { render(0); return; }
  const inp = input();
  if (state === 'count') { countTick(dt); }
  if (state === 'race' || state === 'end') {
    if (state === 'race' && !player.finished) raceT += dt;
    const sub = 2; for (let k = 0; k < sub; k++) { if (state === 'race' || player.finished) stepPlayer(dt / sub, inp); if (!ROAM) ais.forEach(a => stepAI(a, dt / sub)); if (!ROAM) collide(); if (state === 'race') trafficHits(); }
    if (!ROAM) cars.forEach(c => { if (!c.finished && c.s >= FINISH_R) { c.finished = true; c.ft = raceT + (c === player ? 0 : 0); if (c === player) finishRace(); } });
  } else if (state === 'count') { ais.forEach(a => { a.v = 0; }); player.vf = 0; }
  cars.forEach(c => placeCar(c)); trafficTick(dt);
  if (state === 'menu') { player.car.position.set(HERO.x, 0, HERO.z); player.car.rotation.y = HERO.h; }
  // tekerlek & gövde animasyonu
  cars.forEach(c => {
    const v = c === player ? (player.vf || 0) : c.v, u = c.car.userData;
    u.wheels.forEach(w => { w.w.rotation.x += v * dt / .36; if (w.front) w.piv.rotation.y = (c === player ? player.steer * .45 : (c.dd || 0) * 4); });
    if (c !== player) { u.body.rotation.z = clamp((c.dd || 0) * 1.2, -.04, .04); u.body.rotation.x = 0; }
    u.brake.emissiveIntensity = (c === player && inp.brk) || (c !== player && c.finished) ? 3.5 : (u.bBase ?? 1);
  });
  bump = Math.max(0, bump - dt * 2); scrapeT = Math.max(0, scrapeT - dt);
  if (state === 'menu') menuCam(dt); else if (state === 'end') endCam(dt); else chaseCam(dt);
  // gölge kamerası oyuncuyu takip etsin
  const fp = state === 'menu' ? camera.position : _v.set(player.x, 0, player.z);
  sun.position.set(fp.x + SUN_DIR.x * 200, SUN_DIR.y * 200 + 40, fp.z + SUN_DIR.z * 200); sun.target.position.set(fp.x, 0, fp.z);
  sky.position.copy(camera.position);
  // çevre animasyonu
  seaT.value = t; SKY.uT.value = t; sea.position.x = Math.round(camera.position.x / SEA_CELL) * SEA_CELL; sea.position.z = Math.round(camera.position.z / SEA_CELL) * SEA_CELL;
  const fa = flagGeo.attributes.position; for (let i = 0; i < fa.count; i++) { const x = flagBase[i * 3]; fa.setZ(i, Math.sin(x * .28 - t * 3.2) * x * .06 + Math.sin(x * .5 - t * 5 + flagBase[i * 3 + 1] * .2) * x * .015); } fa.needsUpdate = true;
  { const L = TOTAL - 200, u = (t * 5.5) % (2 * L), s0 = 100 + (u < L ? u : 2 * L - u), q = at(s0, 150), fw = u < L ? 0 : Math.PI; ferries[0].position.set(q.x, -.4 + Math.sin(t * .7) * .08, q.z); ferries[0].rotation.y = q.h + fw; ferries[0].rotation.z = Math.sin(t * .5) * .012; }
  ferries.forEach((f, i) => { if (!i) return; const [cx, cz, r, sp, ph] = ferryPaths[i]; const a = t * sp + ph; f.position.set(cx + Math.cos(a) * r, -1, cz + Math.sin(a) * r * .5); f.rotation.y = Math.atan2(-Math.sin(a) * r, Math.cos(a) * r * .5); });
  boats.forEach(b => { b.position.y = -1 + Math.sin(t + b.userData.ph) * .15; b.rotation.z = Math.sin(t * .8 + b.userData.ph) * .05; });
  gulls.forEach(g => { const u = g.userData; const a = t * u.sp + u.ph; const p = at(u.s, 20); g.position.set(p.x + Math.cos(a) * u.r, u.y + Math.sin(a * 2) * 2, p.z + Math.sin(a) * u.r); g.rotation.y = -a; g.scale.y = .7 + Math.sin(t * 8 + u.ph) * .5; });
  crowdTick(t); cpTick(t); misTick(dt, t); nzTick(dt, t); raceMarkTick(dt, t); goldTick(dt); sparkTick(dt); if (state === 'race' || state === 'end') propsTick(Math.min(dt, 1 / 30)); tramTick(dt); carFxTick(dt, inp);
  if (state === 'race' || state === 'count') hudTick(dt);
  audioTick(inp);
  render(dt);
  // otomatik kalite düşürme (çok yavaşsa)
  fpsAcc += dt; fpsN++; if (fpsAcc > 2) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 24 && state === 'race' && Q > 0) { lowFpsT++; if (lowFpsT >= 2) { Q--; applyQuality(); lowFpsT = 0; } } else lowFpsT = 0; }
}

// ---------- son işlem: bloom + renk ayarı + hız bulanıklığı + vinyet ----------
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uSpeed: { value: 0 }, uVig: { value: .32 }, uSat: { value: TOON ? .9 : STYLE_FLAT ? 1.24 : 1.16 }, uCon: { value: TOON ? .97 : 1.12 }, uLift: { value: TOON ? .07 : 0 }, uWarm: { value: new THREE.Vector3(1.03, 1, .96) }, uT: { value: 0 }, uTaps: { value: 6 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSpeed, uVig, uSat, uCon, uT, uLift; uniform int uTaps; uniform vec3 uWarm; varying vec2 vUv;
  void main(){
    vec2 c = vUv - .5; float r = length(c * vec2(1.6, 1.));
    float bl = uSpeed * smoothstep(.25, .9, r);
    vec3 col = vec3(0.); float wsum = 0.;
    for (int i = 0; i < 8; i++) { if (i >= uTaps) break; float k = float(i) / 7.; vec2 uv = vUv - c * k * bl * .09; float w = 1. - k * .5; col += texture2D(tDiffuse, uv).rgb * w; wsum += w; }
    col /= wsum;
    // hafif renk sapması kenarlarda (hızla artar)
    float ca = (.0012 + uSpeed * .004) * r;
    col.r = mix(col.r, texture2D(tDiffuse, vUv + c * ca).r, .6); col.b = mix(col.b, texture2D(tDiffuse, vUv - c * ca).b, .6);
    float l = dot(col, vec3(.2126, .7152, .0722));
    col = mix(vec3(l), col, uSat);
    col = (col - .5) * uCon + .5;
    col *= mix(vec3(1.), uWarm, smoothstep(.35, 1., l));
    col = mix(col, vec3(.97, .93, .88), uLift); // pastel: siyahları kaldır, sıcak kağıt tonu
    col *= 1. - uVig * (1. - uLift * 4.) * smoothstep(.45, 1.15, r);
    float n = fract(sin(dot(vUv * 1000. + uT, vec2(12.9898, 78.233))) * 43758.5453);
    col += (n - .5) * .018;
    gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
  }`
};
// mürekkep kenar çizgisi: derinlik farkından (Messenger tarzı elle çizilmiş his). Uzakta incelir/kaybolur.
class InkPass extends ShaderPass {
  constructor() {
    super({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, cNear: { value: .3 }, cFar: { value: 7000 }, uInk: { value: new THREE.Color(0x2a2420) }, uK: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uRes; uniform float cNear, cFar, uK; uniform vec3 uInk; varying vec2 vUv;
      float lin(vec2 uv) { float z = texture2D(tDepth, uv).x * 2. - 1.; return 2. * cNear * cFar / (cFar + cNear - z * (cFar - cNear)); }
      void main() {
        vec4 col = texture2D(tDiffuse, vUv); vec2 px = uK / uRes;
        float c = lin(vUv), l = lin(vUv - vec2(px.x, 0.)), r = lin(vUv + vec2(px.x, 0.)), d = lin(vUv - vec2(0., px.y)), u = lin(vUv + vec2(0., px.y));
        float e = (abs(l + r - 2. * c) + abs(u + d - 2. * c)) / c;
        float k = smoothstep(.04, .09, e) * (1. - smoothstep(120., 520., c)) * .9;
        gl_FragColor = vec4(mix(col.rgb, uInk * (.35 + .65 * col.rgb), k), col.a);
      }` });
  }
  render(renderer, writeBuffer, readBuffer, dt, mask) { this.uniforms.tDepth.value = readBuffer.depthTexture; this.uniforms.cNear.value = camera.near; this.uniforms.cFar.value = camera.far; super.render(renderer, writeBuffer, readBuffer, dt, mask); }
  setSize(w, h) { this.uniforms.uRes.value.set(w, h); this.uniforms.uK.value = Math.max(1.5, w / 850); }
}
let composer = null, bloom = null, gradeP = null, inkP = null;
function buildPost() {
  if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); }
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q === 0 ? 0 : (Q === 2 ? 4 : 2) });
  if (TOON) rt.depthTexture = new THREE.DepthTexture(1, 1);
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  if (TOON) { composer.renderTarget2.depthTexture = new THREE.DepthTexture(1, 1); inkP = new InkPass(); composer.addPass(inkP); } // ayrı derinlik dokusu: aynı dokuyu okuyup yazmak geri besleme döngüsü yapıyordu
  bloom = null;
  if (Q === 2) { const ao = new GTAOPass(scene, camera, 256, 256); ao.blendIntensity = .85; ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.6, thickness: 1.5, scale: 1.25, samples: 12 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 }); composer.addPass(ao); }
  if (Q > 0) { bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .55, .85); composer.addPass(bloom); }
  composer.addPass(new OutputPass());
  gradeP = new ShaderPass(GRADE); gradeP.uniforms.uTaps.value = Q === 0 ? 3 : 6; if (STYLE_FLAT) gradeP.uniforms.uSat.value = RUN.time.id === "sunset" ? 1.08 : 1.24; composer.addPass(gradeP);
  applyBloomTime();
}
function applyBloomTime() { if (!bloom) return; const n = RUN.time.id === 'night'; bloom.strength = n ? .85 : RUN.time.id === 'day' ? .32 : .55; bloom.threshold = n ? .72 : .82; bloom.radius = n ? .7 : .55; }
let speedFx = 0;
let FERCAM = false;
function render(dt = 0) {
  if (FERCAM) { const o = FERCAM.isObject3D ? FERCAM : ferries[0], f = o.position, k = FERCAM.isObject3D ? .16 : 1; camera.position.set(f.x + 45 * k, 12 * k + (k < 1 ? 1 : 0), f.z - 30 * k); camera.lookAt(f.x, 4 * k, f.z); }
  if (!composer) { renderer.render(scene, camera); return; }
  const v = (state === 'race' || state === 'end') ? Math.hypot(player.vx, player.vz) : 0;
  speedFx = lerp(speedFx, clamp((v - 25) / 35, 0, 1) * .8 + NOS.fx * .6, 1 - Math.exp(-dt * 4));
  gradeP.uniforms.uSpeed.value = REDUCED ? 0 : speedFx; gradeP.uniforms.uT.value = (gradeP.uniforms.uT.value + 1.37) % 100;
  composer.render(dt);
}
// ---------- boyut ----------
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); } }
addEventListener('resize', resize);

// ---------- butonlar ----------
$('bStart').onclick = startRoam; $('bRoam').onclick = startRoam; $('bRoam2').onclick = () => { if (!spinning) startRoam(); }; $('bRace').onclick = spin; $('bMenu2').onclick = toMenu; $('bAgain').onclick = spin; $('bGo').onclick = startGame; $('bSame').onclick = startGame; $('bRestart2').onclick = () => { paused = false; if (AC) AC.resume(); if (ROAM) { resetToTrack(); show('pauseS', 0); } else startGame(); };
$('bResume').onclick = () => togglePause(); $('bPause').onclick = () => togglePause();
$('bHorn').onclick = () => { if (state === 'race') horn(); }; $('bCam').onclick = () => { camMode = (camMode + 1) % 4; LS.setItem('ks-cam3', camMode); camInit = false; }; $('bMute').onclick = () => setMute(!muted); $('bSnd').onclick = () => setMute(!muted);
$('bFs').onclick = () => { const d = document; if (!d.fullscreenElement) (d.documentElement.requestFullscreen?.() || d.documentElement.webkitRequestFullscreen?.()); else d.exitFullscreen?.(); };
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $('bFs').hidden = true;
document.querySelectorAll('#qSeg button').forEach(b => b.onclick = () => { const nq = +b.dataset.q; LS.setItem('ks-q', nq); if (nq !== Q) location.reload(); });
document.querySelectorAll('#lSeg button').forEach(b => b.onclick = () => { LANG = b.dataset.l; LS.setItem('ks-lang', LANG); applyLang(); });
$('bFull').addEventListener('click', e => { if (!CFG.fullGameUrl) e.preventDefault(); });

// ---------- başlat ----------
buildProps();
setMute(muted); applyLang(); setRace(RACES[0]); applyTime(TIMES[1]); resetRace(); applyQuality();
try { renderer.compile(scene, camera); } catch (e) { }
// geliştirici ekran görüntüsü yardımcısı (?dbg)
if (/[?&]dbg/.test(location.search)) window.__dbg = { pick: (x, y) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x, y), camera); return rc.intersectObjects(scene.children, true).slice(0, 4).map(h => [h.object.type, h.object.material.type || "arr", h.object.material.color && h.object.material.color.getHexString(), +h.distance.toFixed(1), +h.point.y.toFixed(2), h.object.material.map ? "map" : "-", h.face && +h.face.normal.y.toFixed(2)]); }, kafe: () => KAFE.map(p => [Math.round(p.x), Math.round(p.z)]), fer: () => ferries.map(f => [Math.round(f.position.x), Math.round(f.position.z)]), ferCam: () => { FERCAM = true; }, carCam: (i) => { FERCAM = TRAFFIC[i].car; }, cam: () => [camera.position.x, camera.position.z, camera.getWorldDirection(new THREE.Vector3()).toArray()], mis: () => ({ job: MIS.job, cond: MIS.cond, st: MIS.st, from: MIS.from && MIS.from.tr, to: MIS.to && MIS.to.tr, t: MIS.t, tl: MIS.tl }), tp: (o) => { player.x = o.x; player.z = o.z; player.vx = player.vz = 0; player.vf = 0; player.widx = 0; }, spots: () => SPOTS, food: () => FOOD, rp: RACE_PT, nz: () => NZ.map(o => [o.x, o.y, o.z, o.got]), M: MIS, ext: () => ({ g: player.gear, rpm: Math.round(player.rpm || 0), ai: ais.map(a => Math.round(a.s - START_R)) }), p: () => ({ s: +(player.s - START_R).toFixed(1), d: +player.d.toFixed(2), v: +((player.vf || 0) * 3.6).toFixed(0), vl: +(player.vl || 0).toFixed(2), drift: +(player.drift || 0).toFixed(2), r: +(player.r || 0).toFixed(2), nos: +NOS.v.toFixed(2), slip: +slipAmt.toFixed(2), st: state, wrong: player.wrong, rel: +wrapA(player.h - RH[player.idx]).toFixed(3), cv: +curvAt(player.s + 25).toFixed(4), cv2: +curvAt(player.s + 50).toFixed(4), lap: Math.floor((player.s - START_R) / LOOP_L) + 1, t: +raceT.toFixed(1) }), fps: () => renderer.info.render.frame, menu(t = 5, o) { menuT = t; if (o !== undefined) orbitA = o; }, spin() { spin(); }, end() { player.finished = true; player.ft = 83.4; ais.forEach((a, i) => { a.finished = true; a.ft = 85 + i; }); finishRace(); }, set(k, v) { ({ nos: () => NOS.v = v, q: () => { Q = v; applyQuality(); } })[k](); }, go(s, d = 0) { startGameNow(); state = 'race'; countT = 0; $('count').hidden = true; s = START_R + s; ais.forEach((c, i) => { c.s = s + [40, 65, -35][i]; c.d = [-1.5, 1.5, 1.5][i]; c.v = 40; }); const p = rat(s, d); player.s = s; player.lapBase = s - (((s % LOOP_L) + LOOP_L) % LOOP_L); player.d = d; player.x = p.x; player.z = p.z; player.h = p.h; player.idx = wrapI(Math.round(s / RSTEP)); player.vx = Math.sin(p.h) * 40; player.vz = Math.cos(p.h) * 40; player.gear = 4; player.r = 0; camPos.set(p.x - Math.sin(p.h) * 7.8, 2.1, p.z - Math.cos(p.h) * 7.8); camLook.set(p.x + Math.sin(p.h) * 7, 1.45, p.z + Math.cos(p.h) * 7); camInit = true; }, L: () => [LOOP_L, START_R], ramps: () => RAMPS.map(r => [Math.round(((r.s - START_R) % LOOP_L + LOOP_L) % LOOP_L), r.d0]), noTraffic() { TRAFFIC_OFF = true; }, cp: () => CPG.map(g => [g.visible, Math.round(g.position.x), Math.round(g.position.z), Math.round(player.x), Math.round(player.z), state]), props: () => PROPS.filter(p => p.big || p.awake).map(p => [p.big ? 'L' : 'p', p.awake, +p.obj.position.x.toFixed(1), +p.obj.position.y.toFixed(2), +p.obj.position.z.toFixed(1)]), traffic: () => TRAFFIC.map(t => [Math.round(t.x), Math.round(t.z), t.opp ? 'O' : 'n', Math.round(t.s), +t.d.toFixed(1), Math.round(Math.hypot(t.x - player.x, t.z - player.z)), t.car.visible]), raw: () => ({ wd: player.widx !== undefined ? +frame(player.widx, player.x, player.z).d.toFixed(2) : null, gs: +(player.gs || 0).toFixed(1), gd: +(player.gd || 0).toFixed(2), x: player.x, z: player.z, vx: player.vx, vz: player.vz, h: player.h, dm: player.dm, air: player.air, y: player.y, vy: player.vy, fin: player.finished, st: state }), act: () => ({ ...ACT, inAir: player.air, y: +(player.y || 0).toFixed(2), dm: player.dm, nos: NOS.v }), mode(ri, ti, li = 1) { setRace(RACES[ri]); applyTime(TIMES[ti]); RUN.lvl = LEVELS[li]; }, fps: () => renderer.info.render, tris() { const L = []; scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry; const t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); L.push([Math.round(t), o.isInstancedMesh ? 'I' + o.count : 'M', o.material.type || 'arr', o.castShadow]); }); return L.sort((a, b) => b[0] - a[0]).slice(0, 25); } };
tick();
// Lusion tarzı giriş: sayaç 100 olunca siyah perde eğik açılır, başlık kelime kelime yükselir
window.__loaded = () => { const l = $('load'); setTimeout(() => { l.classList.add('out'); document.body.classList.add('shown'); menuT = 0; setTimeout(() => l.remove(), 1200); }, 220); };
requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
// mıknatıs butonlar: imleç yaklaşınca butona doğru çekilir (yumuşak takip)
const MAG = [...document.querySelectorAll('.magnet')].map(el => ({ el, x: 0, y: 0, tx: 0, ty: 0 }));
addEventListener('pointermove', e => { if (isTouch || REDUCED) return; MAG.forEach(m => { const r = m.el.getBoundingClientRect(); if (!r.width) return; const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy; const near = Math.abs(dx) < r.width / 2 + 60 && Math.abs(dy) < r.height / 2 + 50; m.tx = near ? dx * .22 : 0; m.ty = near ? dy * .3 : 0; }); });
(function magLoop() { MAG.forEach(m => { m.x += (m.tx - m.x) * .15; m.y += (m.ty - m.y) * .15; if (Math.abs(m.x) + Math.abs(m.y) > .05 || m.el.style.transform) m.el.style.transform = `translate3d(${m.x.toFixed(2)}px,${m.y.toFixed(2)}px,0)`; }); requestAnimationFrame(magLoop); })();
