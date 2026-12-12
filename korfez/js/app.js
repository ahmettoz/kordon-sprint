// Körfez'in Hikâyesi v2: igloo dili. Karanlık boşlukta tek kahraman: körfezden bir damla su.
// Kaydırdıkça damla ısınır, kirlenir; kamera damlanın içine girer, kristal balıklar ölür, 7 kalır.
// Üç oyun suyu temizler; finalde son balık bırakılır, kamera geri çekilir: berrak damla, içinde balıklar.
import * as THREE from '../../js/three.module.min.js';
import { mergeGeometries } from '../../js/BufferGeometryUtils.js';
import { EffectComposer } from '../../js/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../../js/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../js/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../../js/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '../../js/jsm/postprocessing/OutputPass.js';
import Lenis from './lenis.mjs';
import { sound } from './sound.js';
import { makeGate } from './gate.js';
import { createHud } from './hud.js';
import { createMap } from './map.js';

const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let phone = innerWidth < 900 || matchMedia('(pointer:coarse)').matches;

// ---------- durum ----------
const GAMES = ['pipes', 'drops', 'mud'];
const ST = { games: JSON.parse(localStorage.getItem('kd-g') || '{}'), released: 0 };
const wins = () => GAMES.filter(g => ST.games[g]).length;
function win(id) {
  if (ST.games[id]) return; ST.games[id] = 1; localStorage.setItem('kd-g', JSON.stringify(ST.games));
  const w = document.querySelector(`[data-game="${id}"] .win`);
  if (w) w.textContent = ['Su biraz açıldı.', 'Balıklar geri geliyor.', 'Damla berraklaştı.'][wins() - 1] || 'Çözüldü.';
  sound.fx('win'); document.dispatchEvent(new CustomEvent('kd-win'));
}

// ---------- 3D ----------
const R = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: !phone, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); R.setSize(innerWidth, innerHeight, false);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene();
const C = new THREE.PerspectiveCamera(phone ? 48 : 34, innerWidth / innerHeight, .05, 400);
S.fog = new THREE.FogExp2('#0f151a', .02);

// arka plan: büyük küre, dikey gradyan + yukarıdan gelen ışık (içerideyken yüzeyden süzülen ışık gibi)
const BG = { uTop: { value: new THREE.Color('#26313a') }, uBot: { value: new THREE.Color('#06080a') }, uIn: { value: 0 }, uT: { value: 0 } };
S.add(new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: BG,
  vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 uTop,uBot; uniform float uIn,uT; varying vec3 vD;
    void main(){ float y=vD.y*.5+.5; vec3 c=mix(uBot,uTop,smoothstep(.2,.85,y));
      float glow=pow(max(vD.y,0.),6.)*uIn; c+=uTop*glow*1.4;
      float a=atan(vD.x,vD.z); float rays=pow(.5+.5*sin(a*9.+uT*.07)*sin(a*5.-uT*.05),3.)*smoothstep(.0,.9,vD.y)*uIn*.35; c+=uTop*rays;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })));

// buz / cam malzemesi: kendi ışıklandırması (kırılma taklidi + kenar parlaması + buzlanma), örnekleme destekli
function ice(o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? true,
    uniforms: { uDeep: { value: new THREE.Color(o.deep || '#0d1a24') }, uTint: { value: new THREE.Color(o.tint || '#cfeaff') }, uRim: { value: o.rim ?? 1.5 }, uFacet: { value: o.facet ? 1 : 0 }, uFrost: { value: o.frost ?? .3 }, uA: { value: o.alpha ?? .9 }, uGlow: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vL;
      void main(){ mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
          m=m*instanceMatrix;
        #endif
        vec4 w=m*vec4(position,1.); vP=w.xyz; vL=position; vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uDeep,uTint; uniform float uRim,uFacet,uFrost,uA,uGlow; varying vec3 vN; varying vec3 vP; varying vec3 vL;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){
        vec3 N=normalize(vN); if(uFacet>.5) N=normalize(cross(dFdx(vP),dFdy(vP))); if(!gl_FrontFacing) N=-N;
        vec3 V=normalize(cameraPosition-vP); float ndv=clamp(dot(N,V),0.,1.); float fr=pow(1.-ndv,2.6);
        vec3 L=normalize(vec3(.4,.9,.5)); vec3 H=normalize(L+V);
        float sp=pow(max(dot(N,H),0.),90.)*2.2+pow(max(dot(N,normalize(vec3(-.7,.3,.6)+V)),0.),40.)*.6;
        vec3 Rr=refract(-V,N,.75); float inner=smoothstep(-.6,1.,Rr.y)*.55+n3(vL*1.7+Rr*2.)*.35;
        float fro=n3(vP*6.)*.6+n3(vP*17.)*.4;
        vec3 col=mix(uDeep,uTint*.55,inner)+uTint*fr*uRim+vec3(1.)*sp+uTint*fro*uFrost*(.25+fr);
        if(uFacet>.5) col+=uTint*h(floor(N*7.))*.12;
        col+=uTint*uGlow;
        gl_FragColor=vec4(col,uA*mix(.55,1.,fr+inner*.4));
        #include <colorspace_fragment>
      }` });
}

// damla: alt küre + yukarı sivrilen uç
const DC = new THREE.Vector3(0, 1.4, 0);
const dropG = new THREE.SphereGeometry(2.6, phone ? 64 : 96, phone ? 40 : 64);
{ const p = dropG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? 1 + Math.pow(y / 2.6, 3) * .55 : 1; p.setY(i, y * k); const s = 1 - Math.max(0, y / 2.6) * .45; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } dropG.computeVertexNormals(); }
const dropM = ice({ tint: '#cfeee8', deep: '#0b1814', rim: 1.6, frost: .15, alpha: .85, depthWrite: false });
const drop = new THREE.Mesh(dropG, dropM); drop.position.copy(DC); drop.renderOrder = 3; S.add(drop);
// içi görünsün diye arka yüz de (daha soluk)
const dropBackM = ice({ tint: '#cfeee8', deep: '#0b1814', rim: .8, frost: .1, alpha: .35, side: THREE.BackSide, depthWrite: false });
const dropBack = new THREE.Mesh(dropG, dropBackM); dropBack.position.copy(DC); dropBack.renderOrder = 1; S.add(dropBack);

// iç dünya: damlanın içi. Dışarıdan bakınca küçülüp damlaya sığar, içeri girince büyür.
const IN = new THREE.Group(); IN.position.copy(DC); S.add(IN);
const WR = 20;   // iç dünyanın yarıçapı
// bulut / plankton zerreleri
function cloud(n, rad, size) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = Math.cbrt(Math.random()) * rad, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1); p[i * 3] = u * Math.sin(b) * Math.cos(a); p[i * 3 + 1] = u * Math.cos(b) * .8; p[i * 3 + 2] = u * Math.sin(b) * Math.sin(a); r[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCol: { value: new THREE.Color('#bfe9ff') }, uA: { value: .6 }, uT: { value: 0 }, uS: { value: size }, uPx: { value: R.getPixelRatio() * innerHeight / 900 }, uFrac: { value: 1 }, uSc: { value: 1 } },
    vertexShader: `attribute float aR; uniform float uT,uS,uPx,uFrac,uSc; varying float vA;
      void main(){ vec3 p=position+vec3(sin(uT*.2+aR*30.)*.6,sin(uT*.13+aR*17.)*.5,cos(uT*.17+aR*21.)*.6);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uS*uPx*uSc*(.5+aR)*30./max(-mv.z,.1);
        vA=step(aR,uFrac)*smoothstep(.0,2.5,-mv.z); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uA; varying float vA; void main(){ vec2 c=gl_PointCoord-.5; float d=1.-smoothstep(.15,.5,length(c)); gl_FragColor=vec4(uCol*uA*vA*d,1.); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}
const murk = cloud(phone ? 2200 : 4200, WR * .95, .9); IN.add(murk);
const sparks = cloud(phone ? 500 : 900, WR, .45); sparks.material.uniforms.uCol.value.set('#ffffff'); IN.add(sparks);

// kristal balık geometrisi (yüzlü)
function fishGeo(seg = 9, len = 5.2) {
  const prof = []; for (let i = 0; i <= 14; i++) { const u = i / 14, r = Math.sin(Math.PI * Math.pow(u, .8)) * (1 - .35 * u) * 1.05; prof.push(new THREE.Vector2(Math.max(r, .02), (u - .5) * len)); }
  const body = new THREE.LatheGeometry(prof, seg); body.rotateZ(Math.PI / 2); body.scale(1, .82, .48);
  const sh = (pts, d = .05) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  const parts = [body, sh([[-2.4, 0], [-3.6, 1.3], [-3.2, 0], [-3.6, -1.3]]), sh([[-.2, .8], [.8, .82], [-.8, 1.7]]), sh([[0, -.7], [-.9, -1.3], [-.6, -.7]])]
    .map(g => { g = g.toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; });
  return mergeGeometries(parts);
}
// sürü: 1.486 canlıyı temsil eden balıklar (telefon daha az)
const NF = phone ? 160 : 300;
const schoolM = ice({ facet: true, tint: '#bff3ff', rim: 1.7, frost: .2, alpha: .85 });
const school = new THREE.InstancedMesh(fishGeo(7), schoolM, NF); school.frustumCulled = false; IN.add(school);
const FS = Array.from({ length: NF }, (_, i) => ({ r: 3.5 + Math.random() * 6.5, y: (Math.random() - .5) * 7, w: (.18 + Math.random() * .14) * (Math.random() < .5 ? 1 : -1), ph: Math.random() * 6.283, s: .1 + Math.random() * .08, k: (i * 7919 % NF) / NF, sink: 0 }));
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

// kahraman balık: senin balığın
const hero = new THREE.Group(); S.add(hero);
const heroM = ice({ facet: true, tint: '#bff3ff', rim: 1.8, frost: .25, alpha: .92 });
const heroMesh = new THREE.Mesh(fishGeo(9), heroM); hero.add(heroMesh);
const eye = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), new THREE.MeshBasicMaterial({ color: '#05080a' })); eye.position.set(1.7, .2, .3); heroMesh.add(eye);
const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.615, 160), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .3, side: 2, depthWrite: false })); ring.rotation.x = Math.PI / 2.15; hero.add(ring);
const ring2 = new THREE.Mesh(new THREE.RingGeometry(4.6, 4.606, 160, 1, 0, 4.2), new THREE.MeshBasicMaterial({ color: '#7fe7ff', transparent: true, opacity: .6, side: 2, depthWrite: false })); ring2.rotation.x = Math.PI / 2.15; hero.add(ring2);

// zemin halkaları (dışarıdayken damlanın altında)
const floor = new THREE.Group(); floor.position.y = -1.3; S.add(floor);
for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(3.4 + i * 1.6, 3.41 + i * 1.6, 128), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .16 - i * .03, depthWrite: false })); r.rotation.x = -Math.PI / 2; floor.add(r); }
const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshBasicMaterial({ color: '#7fe7ff', map: glowTex, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.set(.4, .02, .3); floor.add(pool);

// son işlem: parıltı + renk sapması + vinyet + film greni
const MAP = createMap({ ice, phone });
const comp = new EffectComposer(R); const RP = new RenderPass(S, C); comp.addPass(RP);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .55, .6, .82); comp.addPass(bloom);
const fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uCA: { value: 1 }, uFl: { value: 0 }, uFlC: { value: new THREE.Color('#a9e3ee') } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uCA,uFl;uniform vec3 uFlC;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=vU-.5;float d=dot(c,c);vec2 o=c*d*.014*uCA;vec3 col=vec3(texture2D(tDiffuse,vU+o).r,texture2D(tDiffuse,vU).g,texture2D(tDiffuse,vU-o).b);
  col=mix(col,uFlC,uFl*(1.-d*.6));col*=1.-d*1.05;col+=(h(vU*900.+fract(uT))-.5)*.035;gl_FragColor=vec4(col,1.);}` });
comp.addPass(fin); comp.addPass(new OutputPass());
function size() { phone = innerWidth < 900 || matchMedia('(pointer:coarse)').matches; R.setSize(innerWidth, innerHeight, false); comp.setSize(innerWidth, innerHeight); C.aspect = innerWidth / innerHeight; C.fov = innerWidth < 600 ? 52 : innerWidth < 900 ? 44 : 34; C.updateProjectionMatrix(); for (const o of [murk, sparks]) o.material.uniforms.uPx.value = R.getPixelRatio() * innerHeight / 900; }
size(); addEventListener('resize', () => { size(); anchors(); });

// ---------- sahne durakları ----------
// cam/look: kamera; warm/sick: suyun hali; inside: damlanın içinde mi; school: sürünün oranı; hero: senin balığın; fx/fy: kadraj kayması (masaüstü/telefon)
const N7 = 7 / NF;
const K = {
  map:    { cam: [0, 1.7, 13], look: [0, 1.5, 0], warm: 0, sick: .2, inside: 0, school: .06, hero: 0, fx: -.17, fy: .14 },
  drop:   { cam: [0, 1.7, 13], look: [0, 1.5, 0], warm: .5, sick: .9, inside: 0, school: .06, hero: 0, fx: -.17, fy: .14 },
  warm:   { cam: [-3.2, 2.6, 11.5], look: [0, 1.4, 0], warm: 1, sick: .35, inside: 0, school: .06, hero: 0, fx: -.17, fy: .14 },
  sick:   { cam: [2.6, .7, 9.6], look: [0, 1.6, 0], warm: .6, sick: 1, inside: 0, school: .03, hero: 0, fx: -.17, fy: .14 },
  school: { cam: [0, 1.4, 11], look: [0, 1.6, -2], warm: .2, sick: .45, inside: 1, school: 1, hero: 0, fx: -.12, fy: .1 },
  seven:  { cam: [0, 1.4, 10.5], look: [0, 1.4, 0], warm: .3, sick: 1, inside: 1, school: N7, hero: 1, fx: -.14, fy: .12, heal: 0, hy: -.3 },
  game:   { cam: [0, 1.8, 12], look: [0, 1.4, 0], warm: .3, sick: 1, inside: 1, school: N7, hero: 0, fx: 0, fy: 0, heal: 1, dim: 1 },
  end:    { cam: [0, 1.4, 10.5], look: [0, 1.4, 0], warm: .2, sick: 1, inside: 1, school: N7, hero: .8, fx: 0, fy: 0, heal: 1, hy: -1.5 },
};
const KEYS = ['warm', 'sick', 'inside', 'school', 'hero', 'fx', 'fy', 'heal', 'hy', 'dim'];
const secs = [...document.querySelectorAll('main > .sc')];
let A = [];
let MI = [0, 1, 2, 3, 4];
function anchors() { A = secs.map(s => ({ y: s.offsetTop + s.offsetHeight / 2 - innerHeight / 2, k: K[s.dataset.k], s })); A[0].y = 0; MI = ['m1', 'm2', 'a2', 'a3', 'a1'].map(id => secs.findIndex(s => s.id === id)); }
anchors(); document.fonts && document.fonts.ready.then(anchors);
function target(y) {
  let i = 0; while (i < A.length - 1 && A[i + 1].y <= y) i++;
  const a = A[i], b = A[Math.min(A.length - 1, i + 1)], u = b === a ? 0 : clamp((y - a.y) / (b.y - a.y)), e = sstep(0, 1, u);
  const T = { cam: a.k.cam.map((v, j) => lerp(v, b.k.cam[j], e)), look: a.k.look.map((v, j) => lerp(v, b.k.look[j], e)), idx: u > .5 ? i + 1 : i };
  for (const k of KEYS) T[k] = lerp(a.k[k] ?? 0, b.k[k] ?? 0, e);
  return T;
}
const cur = target(0);

// ---------- tek döngü ----------
const lenis = RM ? null : new Lenis({ autoRaf: false, lerp: .085, wheelMultiplier: .85 });
const HUD = createHud();
const fadeEls = [...document.querySelectorAll('.sc:not(.game):not(.fin) > *')];
const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; }, { passive: true });
const col = (h) => new THREE.Color(h);
const TONE = { ice: col('#7fe7ff'), amber: col('#ffb86b'), green: col('#a8e05a') };
const TINT = { ice: col('#cfeee8'), warm: col('#ffd9b0'), sick: col('#b7c98a'), clean: col('#d8f6ff') };
const MURK = { ice: col('#bfe9ff'), warm: col('#ffb86b'), sick: col('#9cbf4a') };
const IN_CLEAN = col('#1d5a6a'), IN_WARM = col('#5a4426'), IN_SICK = col('#2f3d16'), IN_BOT = col('#020607'), inTop = new THREE.Color();
const tone = new THREE.Color(), tmp = new THREE.Color(), tint = new THREE.Color(), murkC = new THREE.Color();
const mapS = { u: 0, v: 0, fl: 0 };
let t0 = performance.now(), lastIn = 0, relT = -1, toneHex = '', shownPct = 0, lastIdx = -1;
function frame(now) {
  lenis && lenis.raf(now);
  HUD.tick();
  const t = (now - t0) / 1000, T = target(scrollY), k = RM ? 1 : .07, dt = Math.min(.1, t - (frame.lt ?? t)); frame.lt = t;
  for (const key of ['cam', 'look']) for (let j = 0; j < 3; j++) cur[key][j] += (T[key][j] - cur[key][j]) * k;
  for (const key of KEYS) cur[key] += (T[key] - cur[key]) * k;
  const c = wins() / 3;
  // final: bırakınca balık yüzüp gider, sürü döner, kamera damladan çıkar
  let rel = 0, out = 0; if (relT >= 0) { rel = t - relT; out = sstep(2.6, 7.5, rel); }
  const heal = cur.heal * c, back = relT >= 0 ? sstep(.5, 4, rel) * (.35 + .65 * c) : 0;
  const sick = cur.sick * (1 - .9 * heal) * (1 - back * .9), warm = cur.warm * (1 - heal * .6) * (1 - back);
  const inside = cur.inside * (1 - out), schoolF = Math.max(cur.school, heal * .35, back);
  const fe = sstep(0, 1, inside);

  // renkler: buz → kehribar (sıcak) → yeşil-kahve (kirli); temizlendikçe buza döner
  tone.copy(TONE.ice).lerp(TONE.amber, warm * (1 - sick * .7)).lerp(TONE.green, sick * .85);
  tint.copy(TINT.ice).lerp(TINT.warm, warm).lerp(TINT.sick, sick * .8).lerp(TINT.clean, back);
  murkC.copy(MURK.ice).lerp(MURK.warm, warm).lerp(MURK.sick, sick);
  const hx = '#' + tone.getHexString(); if (hx !== toneHex) { toneHex = hx; document.documentElement.style.setProperty('--tone', hx); }
  dropM.uniforms.uTint.value.copy(tint); dropBackM.uniforms.uTint.value.copy(tint);
  dropM.uniforms.uDeep.value.copy(tmp.copy(tint).multiplyScalar(.08));
  dropM.uniforms.uGlow.value = back * .1;
  // damla: içeri girerken büyür ve kaybolur (kamera yüzeyinden geçer)
  const ds = lerp(1, 14, Math.pow(fe, 1.6)); drop.scale.setScalar(ds); dropBack.scale.setScalar(ds);
  dropM.uniforms.uA.value = .85 * (1 - sstep(.35, .7, fe)); dropBackM.uniforms.uA.value = .35 * (1 - sstep(.2, .6, fe));
  drop.visible = dropM.uniforms.uA.value > .01; dropBack.visible = dropBackM.uniforms.uA.value > .01;
  drop.rotation.y = dropBack.rotation.y = t * .05;
  // iç dünya ölçeği: dışarıdayken damlaya sığar
  const is = lerp(.105, 1, Math.pow(fe, 1.4)); IN.scale.setScalar(is);
  const mu = murk.material.uniforms; mu.uT.value = t; mu.uCol.value.copy(murkC); mu.uA.value = lerp(.22, .9, sick) * (1 - back * .7); mu.uFrac.value = .25 + .75 * sick; mu.uSc.value = lerp(1.6, 1, fe);
  const su = sparks.material.uniforms; su.uT.value = t; su.uA.value = .35 + back * .5; su.uSc.value = lerp(1.6, 1, fe);
  // ortam: dışarıda koyu boşluk, içeride damlanın renginde su
  inTop.copy(IN_CLEAN).lerp(IN_WARM, warm * (1 - sick)).lerp(IN_SICK, sick);
  BG.uTop.value.set('#26313a').lerp(inTop, fe); BG.uBot.value.set('#06080a').lerp(IN_BOT, fe); BG.uIn.value = fe; BG.uT.value = t;
  S.fog.color.copy(BG.uTop.value).multiplyScalar(lerp(.55, .38, fe)); S.fog.density = lerp(.018, .022 + sick * .03, fe);
  floor.visible = fe < .5; floor.children.forEach(m => m.material.opacity !== undefined); pool.material.color.copy(tone); pool.material.opacity = .25 * (1 - fe);
  if (fe > .5 && lastIn <= .5) sound.fx('splash'); lastIn = fe;

  // sürü: canlı sayısı düştükçe balıklar söner ve batar
  const nVis = schoolF * NF;
  for (let i = 0; i < NF; i++) {
    const f = FS[i], alive = clamp(nVis - f.k * NF + 1);
    f.sink = alive >= 1 ? Math.max(0, f.sink - dt * 1.2) : Math.min(1, f.sink + dt * .45);
    const a = f.ph + t * f.w, sc = f.s * (alive + (1 - alive) * (1 - f.sink));
    v3.set(Math.cos(a) * f.r, f.y + Math.sin(a * 2 + f.ph) * .6 - f.sink * 6, Math.sin(a) * f.r - 2);
    const dir = new THREE.Vector3(-Math.sin(a) * Math.sign(f.w), Math.cos(a * 2 + f.ph) * .1, Math.cos(a) * Math.sign(f.w)).normalize();
    q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); if (f.sink > 0) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), f.sink * 2.6));
    m4.compose(v3, q, sc3.setScalar(Math.max(sc, 0))); school.setMatrixAt(i, m4);
  }
  school.instanceMatrix.needsUpdate = true;
  schoolM.uniforms.uTint.value.copy(tint).lerp(TINT.clean, .5); schoolM.uniforms.uGlow.value = back * .15; schoolM.uniforms.uA.value = .85 * (1 - .7 * cur.dim); mu.uA.value *= 1 - .5 * cur.dim;

  // kamera (+ hafif nefes + imleç)
  const sw = RM ? 0 : 1;
  let camT = relT >= 0 ? cur.cam.map((v, j) => lerp(v, [0, 2.2, phone ? 17.5 : 21][j], out)) : cur.cam;
  const lookT = relT >= 0 ? cur.look.map((v, j) => lerp(v, [0, phone ? -.4 : .5, 0][j], out)) : cur.look;
  if (phone && innerWidth < 600) { const far = 1 + .28 * (1 - fe); camT = camT.map((v, j) => cur.look[j] + (v - cur.look[j]) * far); }
  { const oa = (Math.sin(t * .09) * .32 + Math.sin(t * .041) * .18) * sw, dx = camT[0] - lookT[0], dz = camT[2] - lookT[2], ca = Math.cos(oa), sa = Math.sin(oa);
    C.position.set(lookT[0] + dx * ca - dz * sa + Math.sin(t * .31) * .25 * sw + ptr.sx * 1.2, camT[1] + Math.sin(t * .47) * .3 * sw - ptr.sy * .6, lookT[2] + dx * sa + dz * ca); }
  C.lookAt(lookT[0] + ptr.sx * 2, lookT[1] - ptr.sy, lookT[2]);
  ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05;
  const w = innerWidth, h = innerHeight; C.setViewOffset(w, h, phone ? 0 : cur.fx * w, phone ? cur.fy * h : 0, w, h);

  // kahraman balık: kameranın önünde; bırakınca uzaklaşır
  const hv = cur.hero * (relT >= 0 ? 1 - sstep(.3, 2.6, rel) : 1);
  hero.visible = hv > .01;
  if (hero.visible) {
    const fwd = C.getWorldDirection(new THREE.Vector3()), go = relT >= 0 ? sstep(.2, 2.6, rel) : 0;
    hero.position.copy(C.position).addScaledVector(fwd, 6.5 + go * 22); hero.position.y += Math.sin(t * .8) * .12 - .2 + cur.hy * (phone && innerWidth < 600 ? 1.15 : 1);
    hero.quaternion.copy(C.quaternion); hero.rotateY(-.5 + Math.sin(t * .4) * .25 - go * 1.2);
    const hs = (phone ? .42 : .5) * hv; hero.scale.setScalar(hs);
    heroM.uniforms.uA.value = .92 * hv; heroM.uniforms.uTint.value.copy(tint).lerp(TINT.clean, .6); ring.material.opacity = .3 * hv * (1 - go); ring2.material.opacity = .6 * hv * (1 - go); ring2.material.color.copy(tone); ring2.rotation.z = t * .1;
    heroMesh.rotation.y = Math.sin(t * 3) * .06;
  }
  bloom.strength = .55 + back * .15 + (relT >= 0 ? sstep(3, 6, rel) * .1 : 0); fin.uniforms.uT.value = t;
  // açılış haritası: tepeden körfez → Konak → damla; damlaya girerken parlama ile ana sahneye geçiş
  const ys = MI.map(i => A[i].y); let mU = 0; for (let j = 0; j < 3; j++) mU += clamp((scrollY - ys[j]) / (ys[j + 1] - ys[j]));
  const mV = clamp((scrollY - ys[3]) / ((ys[4] - ys[3]) * .78));
  const mk = RM ? 1 : 1 - Math.exp(-dt * 5);
  mapS.u = Math.abs(mU - mapS.u) > .8 ? mU : mapS.u + (mU - mapS.u) * mk; mapS.v = Math.abs(mV - mapS.v) > .35 ? mV : mapS.v + (mV - mapS.v) * mk;
  const inMap = mV < 1 && mapS.v < .995;
  if (!inMap && mapS.was) mapS.fl = Math.max(mapS.fl, .9); mapS.was = inMap;
  if (inMap) { RP.scene = MAP.S; RP.camera = MAP.C; MAP.update(mapS.u, mapS.v, t, { x: ptr.sx, y: ptr.sy }, w, h); bloom.strength = .8; }
  else { RP.scene = S; RP.camera = C; MAP.hide(); }
  const flT = inMap ? sstep(.88, .995, mapS.v) : 0; mapS.fl += (flT - mapS.fl) * (flT > mapS.fl ? .5 : 1 - Math.exp(-dt * 2.6));
  fin.uniforms.uFl.value = RM ? 0 : mapS.fl * .6;
  document.documentElement.classList.toggle('inmap', inMap);
  comp.render();

  // yazılar: alt/üst kenara yaklaşınca söner
  for (const el of fadeEls) { const r = el.getBoundingClientRect(); const cy = (r.top + r.bottom) / 2; el.style.opacity = (clamp((cy - 90) / 160) * clamp((innerHeight - cy - 40) / 200)).toFixed(3); }
  // ilerleme + temizlik
  const idx = T.idx; if (idx !== lastIdx) { lastIdx = idx; $('#pgN').textContent = String(idx + 1).padStart(2, '0'); }
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight); $('#pgB').style.width = (100 * clamp(scrollY / max)).toFixed(1) + '%';
  const pct = Math.round(wins() * 30 + ST.released * 10); shownPct += (pct - shownPct) * (RM ? 1 : .08); $('#mpct').textContent = '%' + Math.round(shownPct);
  sound.mood(0, sick);
  requestAnimationFrame(frame);
}
$('#pgT').textContent = String(secs.length).padStart(2, '0');
requestAnimationFrame(frame);

// ---------- giriş: sayaç + kapı ----------
const load = $('#load'), back = document.documentElement.classList.contains('back');
if (!back) {
  document.documentElement.classList.add('lock'); lenis && lenis.stop();
  const t1 = performance.now(); let shown = 0;
  const open = () => { load.classList.add('gone'); document.documentElement.classList.remove('lock'); lenis && lenis.start(); sound.fx('whoosh'); setTimeout(() => load.remove(), 1300); };
  const g = makeGate($('#lGate'), { ms: 900, onDone: () => setTimeout(open, 200), onProgress: p => load.style.setProperty('--l', .5 + p * .5) });
  const step = now => {
    const k = Math.min(clamp((now - t1) / 1400), MAP.st.prog); shown += (k - shown) * .18; if (k >= 1 && shown > .985) shown = 1;
    if (!load.isConnected) return; $('#lPct').textContent = String(Math.round(shown * 100)).padStart(3, '0'); load.style.setProperty('--l', shown * .5);
    if (shown < 1) return requestAnimationFrame(step);
    load.classList.add('ready'); const b = $('#lGate'); b.hidden = false; b.focus({ preventScroll: true });
  };
  requestAnimationFrame(step);
  window.__enter = () => g.finish();
} else load.remove();

// kaldığı yerden devam
const SY = sessionStorage.getItem('kd-y');
if (SY) { history.scrollRestoration = 'manual'; requestAnimationFrame(() => { lenis ? lenis.scrollTo(+SY, { immediate: true }) : scrollTo(0, +SY); }); }
addEventListener('pagehide', () => sessionStorage.setItem('kd-y', String(Math.round(scrollY))));

// ses
const snd = $('#snd');
snd.addEventListener('click', () => { sound.set(!sound.on); if (sound.on) sound.fx('tap'); });
document.addEventListener('kz-sound', e => { snd.setAttribute('aria-pressed', e.detail ? 'true' : 'false'); snd.querySelector('span').textContent = e.detail ? 'AÇIK' : 'KAPALI'; });
if (sound.wanted()) addEventListener('pointerdown', () => { if (!sound.on) sound.set(true); }, { once: true, capture: true });

// oyunlar (görününce yüklenir)
const loaders = { pipes: () => import('./g-pipes.js'), drops: () => import('./g-drops.js'), mud: () => import('./g-mud.js') };
const gio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; gio.unobserve(e.target);
  const id = e.target.dataset.game, stage = e.target.querySelector('.stage'), hint = e.target.querySelector('.hint');
  loaders[id]().then(m => m.mount(stage, { done: !!ST.games[id], hint, win: () => win(id) }));
}), { rootMargin: '120% 0px' });
document.querySelectorAll('.game').forEach(g => gio.observe(g));

// final: balığını bırak
function relCopy() { const n = wins(); $('#relLede').textContent = n === 3 ? 'Üç sorun çözüldü. Balığını bırak.' : `${n}/3 çözüldü. Yine de balığını bırak.`; }
relCopy(); document.addEventListener('kd-win', relCopy);
makeGate($('#relGate'), { ms: 1300, onDone: () => {
  ST.released = 1; relT = (performance.now() - t0) / 1000; sound.fx('splash'); setTimeout(() => sound.fx('epic'), 900); document.documentElement.classList.add('fin'); ctaUpdate();
  const n = wins(); $('#relBig').innerHTML = n === 3 ? 'Damla <em>berrak.</em>' : 'Bir balık <em>döndü.</em>';
  setTimeout(() => $('#relBig').classList.add('in'), 3200);
  setTimeout(() => { $('#relDone').textContent = n === 3 ? 'Körfez nefes alıyor. Senin balığın içinde.' : `${3 - n} sorun hâlâ bekliyor.`; }, 4200);
} });

// sabit eylem hapı
const cta = $('#cta'), ctaT = $('#ctaT'), games = [...document.querySelectorAll('.game')];
function ctaUpdate() {
  const next = games.find(g => !ST.games[g.dataset.game]);
  if (next) { cta.dataset.go = next.id; ctaT.textContent = wins() ? `SIRADAKİ · ${wins()}/3` : 'KÖRFEZİ TEMİZLE'; }
  else if (!ST.released) { cta.dataset.go = 'a9'; ctaT.textContent = 'BALIĞINI BIRAK'; }
  else { cta.dataset.go = 'sen'; ctaT.textContent = 'PAYLAŞ'; }
  cta.href = '#' + cta.dataset.go;
}
ctaUpdate(); document.addEventListener('kd-win', ctaUpdate);
cta.addEventListener('click', e => { e.preventDefault(); sound.fx('whoosh'); const el = document.getElementById(cta.dataset.go); const y = el.getBoundingClientRect().top + scrollY + (el.classList.contains('game') ? innerHeight * .1 : el.id === 'a9' ? el.offsetHeight / 2 - innerHeight / 2 : 0); lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); });
setInterval(() => { const hb = innerHeight - 90; cta.classList.toggle('away', [...document.querySelectorAll('.stage, .dctl, .hint, #relGate')].some(g => { const r = g.getBoundingClientRect(); return r.bottom > hb && r.top < innerHeight - 30; })); }, 200);

$('#share').addEventListener('click', async () => {
  const data = { title: "Körfez'in Hikâyesi", text: 'Bir damla İzmir Körfezi. Kaydır, oyna, son balığı kurtar.', url: location.href.split('?')[0].split('#')[0] };
  try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); $('#share').textContent = '[ BAĞLANTI KOPYALANDI ✓ ]'; } } catch (e) { }
});
window.__kd = { MAP, mapS, ST, cur, target, win, reset() { localStorage.removeItem('kd-g'); sessionStorage.removeItem('kd-y'); location.reload(); }, rel() { $('#relGate').dispatchEvent(new Event('click')); } };
