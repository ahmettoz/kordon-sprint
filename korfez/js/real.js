// Gerçek İzmir: Google Photorealistic 3D Tiles (Cesium ion üzerinden), Saat Kulesi'nde gün batımı → kıyı → denize dalış.
// Fotogrametri öğle ışığında çekilmiş; gün batımı rengi, pus ve deniz bizim katmanımız.
// Birim metre, (0,0,0) = Saat Kulesi, x doğu, z güney, y deniz seviyesinden yukarı.
import * as THREE from '../../js/three.module.min.js';
import { TilesRenderer, CesiumIonAuthPlugin, GLTFExtensionsPlugin, ReorientationPlugin, TilesFadePlugin, DRACOLoader } from './vendor/tiles.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const LAT = 38.418888, LON = 27.128713, GEOID = 36.5;   // EGM96 jeoit yüksekliği (yaklaşık); çalışırken denizden ölçülüp düzeltilir

export function createReal(renderer, { phone = false, token = '' } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 1, 160000);
  const sunDir = new THREE.Vector3(-.84, .085, -.53).normalize();
  const U = {
    uSun: { value: sunDir }, uSunCol: { value: new THREE.Color(1.0, .7, .44) }, uFog: { value: new THREE.Color(.92, .6, .46) },
    uHor: { value: new THREE.Color(1.0, .55, .3) }, uZen: { value: new THREE.Color(.16, .2, .44) }, uTime: { value: 0 }, uDens: { value: 1 / 9000 },
  };
  const SKY = `uniform vec3 uSun,uSunCol,uHor,uZen,uFog; uniform float uTime,uDens;
    vec3 skyc(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,vec3(.9,.5,.48),smoothstep(0.,.14,y)); c=mix(c,vec3(.52,.42,.6),smoothstep(.1,.3,y)); c=mix(c,uZen,smoothstep(.22,.75,y));
      float s=max(dot(d,uSun),0.); c+=uSunCol*(pow(s,5.)*.5+pow(s,48.)*.9)+vec3(1.,.8,.5)*smoothstep(.99955,.9998,s)*3.; c=mix(c,uHor*.8,smoothstep(0.,-.08,d.y)); return c; }
    vec3 haze(vec3 c, vec3 w){ vec3 v=w-cameraPosition; float d=length(v); vec3 r=v/max(d,.001); float s=max(dot(r,uSun),0.);
      vec3 fc=mix(uFog,uSunCol*1.1,pow(s,6.)*.7); float f=1.-exp(-d*uDens*(.5+.5*exp(-max(w.y,0.)/400.))); return mix(c,fc,clamp(f,0.,.97)); }
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`;

  // ---------- gökyüzü ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150000, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }`,
    fragmentShader: `${SKY} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyc(d);
      vec2 q=d.xz/max(d.y+.08,.02)*.6; float cl=smoothstep(.55,.85,vn(q*vec2(.6,2.2)+uTime*.004))*smoothstep(.0,.05,d.y)*(1.-smoothstep(.25,.5,d.y));
      c=mix(c,mix(vec3(.98,.58,.55),uSunCol*1.3,pow(max(dot(d,uSun),0.),3.)),cl*.55); gl_FragColor=vec4(c,1.);${OUT}}` }));
  sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);

  // ---------- deniz: fotogrametrinin düz denizinin üstüne, kameranın çevresinde halkalar ----------
  const WN = new THREE.TextureLoader().load('img/waternormals.webp'); WN.wrapS = WN.wrapT = THREE.RepeatWrapping;
  const sea = (() => {
    const R = [0]; for (let r = 20; r < 150000; r *= 1.2) R.push(r); R.push(150000);
    const S = 80, pos = [], idx = [];
    for (let i = 0; i < R.length; i++) for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2; pos.push(Math.cos(a) * R[i], 0, Math.sin(a) * R[i]); }
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uWN: { value: WN }, uY: { value: .45 } },
      vertexShader: `uniform float uY; varying vec3 vW; void main(){ vec3 w=position+vec3(cameraPosition.x,uY,cameraPosition.z); vec2 d=w.xz-cameraPosition.xz; w.y-=dot(d,d)/(2.*6371000.*1.15); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `${SKY} uniform sampler2D uWN; varying vec3 vW;
        vec3 nrm(vec2 p,float d){ float t=uTime; vec2 a=texture2D(uWN,p/34.+vec2(t*.012,t*.007)).xz, b=texture2D(uWN,p/13.-vec2(t*.009,-t*.014)).xz, c=texture2D(uWN,p/380.+vec2(t*.002,0.)).xz;
          vec2 s=(a-.5)+(b-.5)*.8+(c-.5)*1.2; s*=mix(1.,.12,smoothstep(200.,7000.,d)); return normalize(vec3(s.x,2.,s.y)); }
        void main(){ vec3 v=cameraPosition-vW; float d=length(v); v/=d; vec3 n=nrm(vW.xz,d);
          vec3 r=reflect(-v,n); r.y=abs(r.y); float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.);
          vec3 deep=vec3(.03,.12,.15)*(vec3(.5,.5,.65)+uSunCol*.3), c=mix(deep, skyc(r), clamp(fr*1.05,0.,1.));
          c+=uSunCol*vec3(1.,.85,.6)*pow(max(dot(r,uSun),0.),240.)*8.+uSunCol*pow(max(dot(r,uSun),0.),14.)*.2;
          gl_FragColor=vec4(haze(c,vW),1.);${OUT}}` }));
    m.frustumCulled = false; m.renderOrder = -1; return m;
  })();
  scene.add(sea);

  // ---------- gerçek şehir ----------
  const wrap = new THREE.Group(); wrap.rotation.y = Math.PI; scene.add(wrap);   // eklenti: x batı, z kuzey → bizim çerçeve: x doğu, z güney
  let tiles = null, failed = !token, ready = false, readyAt = 0, seaFix = 0;
  const gradeMats = new WeakSet();
  function grade(mat) {
    if (gradeMats.has(mat)) return; gradeMats.add(mat);
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;\n${SKY}`)
        .replace('#include <opaque_fragment>', `
          { vec3 c=outgoingLight; float l=dot(c,vec3(.3,.59,.11));
            c=mix(vec3(l),c,.82);                                      // öğle renklerini biraz söndür
            c*=vec3(1.1,.82,.66)*.92;                                  // altın saat tonu
            c+=uSunCol*vec3(.18,.08,.02)*smoothstep(.35,.95,l);        // açık yüzlere sıcak parlama
            outgoingLight=haze(c,vWp); }
          #include <opaque_fragment>`);
    };
    mat.needsUpdate = true;
  }
  if (token) {
    try {
      tiles = new TilesRenderer();
      tiles.registerPlugin(new CesiumIonAuthPlugin({ apiToken: token, assetId: '2275207', autoRefreshToken: true }));
      const draco = new DRACOLoader().setDecoderPath('js/vendor/draco/'); draco.setDecoderConfig({ type: 'wasm' });
      tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }));
      tiles.registerPlugin(new TilesFadePlugin());
      tiles.registerPlugin(new ReorientationPlugin({ lat: LAT * Math.PI / 180, lon: LON * Math.PI / 180, height: GEOID, recenter: true }));
      tiles.errorTarget = phone ? 14 : 8;
      tiles.lruCache.maxBytesSize = (phone ? 220 : 500) * 1024 * 1024;
      tiles.addEventListener('load-model', ({ scene: s }) => s.traverse(o => { if (o.material) [].concat(o.material).forEach(grade); }));
      tiles.addEventListener('load-error', e => { console.warn('3d tiles', e.error || e); if (!tiles.root) failed = true; });
      tiles.setCamera(camera); tiles.setResolutionFromRenderer(camera, renderer);
      wrap.add(tiles.group);
    } catch (e) { console.warn('3d tiles', e); failed = true; tiles = null; }
  }

  // ---------- kamera yolu ----------
  // m 0: kulenin doğusundan batıya bakış (arkada körfez ve batan güneş) → yükselip kulenin yanından geçiş → kıyı → denize dalış (m ≈ 1.47)
  const P = [[78, 12, 34], [52, 24, 8], [14, 30, -22], [-70, 22, -40], [-190, 11, -62], [-290, 4, -82], [-345, .2, -94], [-370, -3, -98]];
  const Lk = [[0, 15, 0], [0, 17, -6], [-40, 14, -30], [-320, 4, -95], [-700, 0, -140], [-900, -2, -170], [-1000, -6, -180], [-1000, -12, -180]];
  const MK = [0, .35, .75, 1.05, 1.3, 1.42, 1.48, 1.5];
  const PC = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'centripetal', .5);
  const LC = new THREE.CatmullRomCurve3(Lk.map(p => new THREE.Vector3(...p)), false, 'centripetal', .5);
  const segU = m => { let i = 0; while (i < MK.length - 2 && m > MK[i + 1]) i++; return (i + clamp((m - MK[i]) / (MK[i + 1] - MK[i]))) / (MK.length - 1); };
  const pp = new THREE.Vector3(), ll = new THREE.Vector3(), side = new THREE.Vector3();
  function place(m, t, px, py) {
    const u = segU(clamp(m, 0, 1.5)); PC.getPoint(u, pp); LC.getPoint(u, ll);
    // açılışta kule ekranın sağ üçte birinde (yazı solda): bakış noktasını sola kaydır
    const k0 = 1 - ss(0, .3, m), hf = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), off = Math.tan(hf) * .42 * pp.distanceTo(ll);
    side.subVectors(ll, pp).setY(0).normalize(); ll.x += side.z * off * k0; ll.z += -side.x * off * k0;
    const idle = 1 - ss(0, .1, m);
    pp.x += Math.sin(t * .21) * 1.2 * idle; pp.y += Math.sin(t * .33) * .5 * idle;
    camera.position.copy(pp); camera.position.x += px * 3 * (1 - ss(1.2, 1.4, m)); camera.position.y -= py * 1.5;
    camera.lookAt(ll.x + px * 20, ll.y - py * 10, ll.z);
    camera.near = clamp((pp.y + 2) * .2, .3, 4); camera.updateProjectionMatrix();
  }

  // denizin gerçek yüksekliğini fotogrametriden ölç (iskelenin batısı, açık su)
  const ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0);
  function measureSea() {
    if (!tiles || seaFix > 4) return;
    ray.set(new THREE.Vector3(-520, 400, -120), dn); const h = ray.intersectObject(tiles.group, true)[0];
    if (h && Math.abs(h.point.y) < 25) { wrap.position.y -= h.point.y; seaFix++; }
  }

  let frames = 0;
  function render(m, t, px = 0, py = 0) {
    U.uTime.value = t; place(m, t, px, py); sky.position.copy(camera.position);
    if (tiles) { camera.updateMatrixWorld(); tiles.setResolutionFromRenderer(camera, renderer); tiles.update(); if (++frames % 30 === 0) measureSea(); }
    renderer.setClearColor(U.uHor.value); renderer.render(scene, camera);
  }
  // açılış kadrajı yüklendi mi? (ilk ekranda boş şehir görünmesin)
  function progress() {
    if (failed || !tiles) return 1;
    if (!ready) { place(0, 0, 0, 0); camera.updateMatrixWorld(); tiles.setResolutionFromRenderer(camera, renderer); tiles.update();
      const p = tiles.loadProgress; if (tiles.root && p >= .98 && tiles.visibleTiles.size > 4) { if (!readyAt) readyAt = performance.now(); if (performance.now() - readyAt > 600) ready = true; } else readyAt = 0;
      return Math.min(.97, p || 0); }
    return 1;
  }
  function resize(w, h) { camera.aspect = w / h; camera.fov = w / h < .8 ? 62 : 48; camera.updateProjectionMatrix(); }
  return { render, resize, progress, get ok() { return !!tiles && !failed; }, get ready() { return ready; }, fail() { failed = true; }, tiles, camera };
}
