// Körfez 3D dünyası: Kordon'dan bakılan gün batımı, su yüzeyi, suyun altı, balıklar.
// Tek sahne, tek kamera. main.js kaydırmaya göre kamerayı ve durumu (st) sürer.
import * as THREE from '../../js/three.module.min.js';
import { mergeGeometries } from '../../js/BufferGeometryUtils.js';

const C = h => new THREE.Color(h);
const lerpC = (a, b, t) => a.clone().lerp(b, t);
// gün saati paleti: 0 altın · .5 pembe alacakaranlık · 1 gece
const PAL = {
  top: [C('#2f3a78'), C('#2a1838'), C('#03061a')],
  hor: [C('#ff9a55'), C('#e0566a'), C('#0d1a3a')],
  sun: [C('#ffd08a'), C('#ff7a55'), C('#000000')],
};
const pal = (k, t) => t < .5 ? lerpC(PAL[k][0], PAL[k][1], t * 2) : lerpC(PAL[k][1], PAL[k][2], t * 2 - 1);
// su gövdesi rengi
const WATER = { clean: C('#0f6f80'), sick: C('#55602a'), red: C('#5c2a2c'), night: C('#0b2c44') };

// küçük değer gürültüsü
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(xi, yi), hash(xi + 1, yi), u), THREE.MathUtils.lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); }
const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .2;

export function createWorld(canvas, { phone = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xffb576, .0012);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 3000);
  const U = { uTime: { value: 0 }, uTop: { value: C('#4b5f99') }, uHor: { value: C('#ffb576') }, uSunCol: { value: C('#ffe2b0') }, uSunDir: { value: new THREE.Vector3(0, .1, -1).normalize() },
    uNight: { value: 0 }, uBody: { value: WATER.clean.clone() }, uFogCol: { value: C('#ffb576') }, uFogDen: { value: .0012 }, uUnder: { value: 0 } };

  // ---------- gökyüzü ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uTop,uHor,uSunCol,uSunDir; uniform float uNight,uTime; varying vec3 vD;
      float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ vec3 d=normalize(vD); float h=d.y;
        vec3 col=mix(uHor,uTop,smoothstep(-.02,.5,h));
        col=mix(col,uHor*.55,smoothstep(0.,-.2,h));
        float s=max(dot(d,uSunDir),0.);
        col+=uSunCol*(pow(s,12.)*.32+pow(s,90.)*.6);
        col+=uSunCol*smoothstep(.9993,.9996,s)*2.2;
        // yıldızlar
        vec3 q=floor(d*420.); float st=step(.9975,h3(q))*smoothstep(.02,.25,h);
        col+=vec3(st)*uNight*(.6+.4*sin(uTime*2.+h3(q+3.)*40.));
        gl_FragColor=vec4(col,1.); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
  }));
  sky.renderOrder = -1; scene.add(sky);

  // ---------- ışık ----------
  const hemi = new THREE.HemisphereLight(0xffd2b0, 0x1a3040, 1.1); scene.add(hemi);
  const sunL = new THREE.DirectionalLight(0xffd7a8, 2.2); sunL.position.set(-200, 120, -600); scene.add(sunL);

  // ---------- Karşıyaka / Yamanlar tepeleri (iki katman) ----------
  const hills = [];
  const ridge = (z, base, amp, seed, col) => {
    const sh = new THREE.Shape(); sh.moveTo(-2200, -5);
    for (let i = 0; i <= 220; i++) { const x = -2200 + i * 20; const y = base + amp * Math.pow(fbm(i * .045 + seed, seed), 1.6) + amp * .5 * Math.max(0, Math.sin(i * .02 + seed)); sh.lineTo(x, y); }
    sh.lineTo(2200, -5); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, fog: true }));
    m.position.z = z; scene.add(m); hills.push({ m, base: C(col) }); return m;
  };
  ridge(-1350, 40, 240, 7.3, '#6b4a6e'); ridge(-1050, 12, 120, 2.1, '#3e2c4a');
  // kıyı şehri ışıkları (Karşıyaka, Bayraklı): gece yanar
  const lights = (() => {
    const n = phone ? 900 : 1600, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const x = -1600 + Math.random() * 3200; p[i * 3] = x; p[i * 3 + 1] = 1 + Math.pow(Math.random(), 2.5) * (30 + 40 * fbm(x * .004, 1)); p[i * 3 + 2] = -1040 + Math.random() * 30; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffc37a, size: phone ? 2.6 : 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    scene.add(m); return m;
  })();

  // ---------- sol kıyı: Kordon binaları (Alsancak → Konak) ----------
  const town = new THREE.Group(); scene.add(town);
  {
    const geos = [], bm = new THREE.BoxGeometry(1, 1, 1); bm.translate(0, .5, 0);
    for (let i = 0; i < 70; i++) { const t = i / 70, z = 30 - t * 700, x = -70 - t * 260 + (Math.random() - .5) * 10; const g = bm.clone();
      g.scale(14 + Math.random() * 10, 10 + Math.random() * 22 * (1 - t * .5), 12 + Math.random() * 8); g.translate(x, 0, z); geos.push(g); }
    const tw = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ color: 0x5a4250 })); town.add(tw); U.town = tw;
    // palmiyeler: gövde + yaprak yıldızı (silüet)
    const pg = [];
    for (let i = 0; i < 26; i++) { const t = i / 26, z = 24 - t * 600, x = -58 - t * 240 + (Math.random() - .5) * 6, h = 9 + Math.random() * 5;
      const tr = new THREE.CylinderGeometry(.25, .4, h, 5); tr.translate(x, h / 2, z); pg.push(tr);
      for (let k = 0; k < 7; k++) { const lf = new THREE.ConeGeometry(.5, 5, 3); lf.translate(0, 2.5, 0); lf.rotateZ(1.9); lf.rotateY(k * .9); lf.translate(x, h, z); pg.push(lf); } }
    town.add(new THREE.Mesh(mergeGeometries(pg), new THREE.MeshLambertMaterial({ color: 0x2b1f2c })));
  }
  const winLights = (() => {
    const n = 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = Math.random(); p[i * 3] = -62 - t * 260 + Math.random() * 4; p[i * 3 + 1] = 2 + Math.random() * 18 * (1 - t * .5); p[i * 3 + 2] = 30 - t * 700; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd08a, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); scene.add(m); return m;
  })();

  // ---------- Kordon rıhtımı + fenerler (ön plan) ----------
  {
    const quay = new THREE.Mesh(new THREE.BoxGeometry(400, 3, 10), new THREE.MeshLambertMaterial({ color: 0x3a3040 })); quay.position.set(0, -1.2, 24); scene.add(quay);
    const lg = [], bg = [];
    for (let i = -6; i < 6; i++) { const x = i * 11 + 5.5; const p = new THREE.CylinderGeometry(.08, .12, 5.2, 6); p.translate(x, 2.6, 20.5); lg.push(p);
      const a = new THREE.BoxGeometry(.9, .06, .06); a.translate(x + .4, 5.1, 20.5); lg.push(a); const b = new THREE.SphereGeometry(.22, 8, 6); b.translate(x + .8, 4.95, 20.5); bg.push(b); }
    scene.add(new THREE.Mesh(mergeGeometries(lg), new THREE.MeshLambertMaterial({ color: 0x1c1620 })));
    const bulbs = new THREE.Mesh(mergeGeometries(bg), new THREE.MeshBasicMaterial({ color: 0xffd7a8 })); scene.add(bulbs); U.bulbs = bulbs;
  }


  // ---------- İzmir: Karşıyaka kıyısındaki bina şeridi ----------
  const shore = (() => {
    const geos = [], bm = new THREE.BoxGeometry(1, 1, 1); bm.translate(0, .5, 0);
    for (let x = -1500; x < 1500; x += 9 + Math.random() * 10) { const dense = 1 - Math.min(1, Math.abs(x + 150) / 1300); if (Math.random() > .35 + dense * .6) continue;
      const g = bm.clone(); g.scale(7 + Math.random() * 9, 5 + Math.random() * (10 + 26 * dense) + (Math.random() < .04 ? 30 : 0), 8); g.translate(x, 0, -1030 + Math.random() * 25); geos.push(g); }
    const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ color: 0xc9a58a })); scene.add(m); return m;
  })();

  // ---------- İzmir vapuru: körfezi boydan boya geçer ----------
  const ferry = (() => {
    const g = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: 0xf1ebe0 }), dark = new THREE.MeshLambertMaterial({ color: 0x23323f }),
      red = new THREE.MeshLambertMaterial({ color: 0xd2453a }), win = new THREE.MeshBasicMaterial({ color: 0x2a3440 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 2.2, 7.4), dark); hull.position.y = .2; g.add(hull);
    const band = new THREE.Mesh(new THREE.BoxGeometry(34.2, .5, 7.6), red); band.position.y = 1.4; g.add(band);
    const d1 = new THREE.Mesh(new THREE.BoxGeometry(30, 2.6, 7), white); d1.position.y = 2.9; g.add(d1);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(20, 2.2, 6.2), white); d2.position.y = 5.3; g.add(d2);
    const br = new THREE.Mesh(new THREE.BoxGeometry(6, 1.8, 5.4), white); br.position.set(4, 7.3, 0); g.add(br);
    for (const y of [2.9, 5.3]) { const w = new THREE.Mesh(new THREE.BoxGeometry(y > 4 ? 18.6 : 28.4, .7, (y > 4 ? 6.2 : 7) + .08), win); w.position.y = y + .2; g.add(w); }
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.1, 3.4, 12), white); fun.position.set(-3, 7.9, 0); g.add(fun);
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(.92, .92, .8, 12), red); fb.position.set(-3, 9, 0); g.add(fb);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 5, 5), dark); mast.position.set(9, 9, 0); g.add(mast);
    g.position.set(-60, 0, -260); g.userData = { win }; scene.add(g); return g;
  })();
  // küçük yelkenliler
  const boats = [];
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); const h = new THREE.Mesh(new THREE.BoxGeometry(5, .8, 1.6), new THREE.MeshLambertMaterial({ color: 0xf4efe6 })); b.add(h);
    const sail = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, .4, 0, 0, 7, 0, 2.4, .6, 0, 0, .4, 0, -1.6, .6, 0, 0, 5.4, 0], 3)), new THREE.MeshLambertMaterial({ color: 0xfaf4ea, side: THREE.DoubleSide }));
    b.add(sail); b.position.set(-120 + i * 95 + Math.random() * 30, 0, -180 - Math.random() * 300); b.rotation.y = Math.random() * 3; scene.add(b); boats.push(b); }

  // ---------- martılar ----------
  const gulls = (() => {
    const grp = [], mat = new THREE.MeshBasicMaterial({ color: 0x2a2030, side: THREE.DoubleSide });
    const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.25, 0, 0, .25, 1.6, 0, .05], 3));
    for (let i = 0; i < 9; i++) { const b = new THREE.Group(), l = new THREE.Mesh(wing, mat), r = new THREE.Mesh(wing, mat); r.scale.x = -1; b.add(l, r);
      b.userData = { l, r, c: new THREE.Vector3(-20 + Math.random() * 40, 16 + Math.random() * 14, -40 - Math.random() * 60), rad: 10 + Math.random() * 20, a: Math.random() * 6.3, sp: (.15 + Math.random() * .2) * (Math.random() < .5 ? -1 : 1), ph: Math.random() * 6 };
      b.scale.setScalar(.9 + Math.random() * .5); scene.add(b); grp.push(b); }
    return grp;
  })();

  // ---------- ön plan: Kordon palmiyeleri (çerçeve) ----------
  {
    const palm = (x, z, h, lean, seed) => {
      const geos = [];
      const tr = new THREE.CylinderGeometry(.22, .42, h, 7, 8); tr.translate(0, h / 2, 0);
      const p = tr.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + lean * y * y * 2.2); } geos.push(tr);
      const top = new THREE.Vector3(lean * 2.2, h, 0);
      for (let k = 0; k < 11; k++) { const len = 4.2 + Math.random() * 1.6, f = new THREE.PlaneGeometry(1, len, 1, 8); f.translate(0, len / 2, 0);
        const q = f.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getY(i) / len, w = Math.sin(Math.PI * Math.min(1, t * 1.1)) * (.75 - t * .45); q.setX(i, q.getX(i) * w); q.setZ(i, -t * t * len * .55); q.setY(i, q.getY(i) * .75); }
        f.rotateX(-1.15 + Math.random() * .3); f.rotateY(k / 11 * 6.28 + seed); f.translate(top.x, top.y, top.z); geos.push(f.toNonIndexed()); }
      const g = mergeGeometries(geos.map(x => { const y = x.index ? x.toNonIndexed() : x; y.deleteAttribute('uv'); y.deleteAttribute('normal'); return y; }));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1d1420, side: THREE.DoubleSide })); m.position.set(x, 0, z); scene.add(m); return m;
    };
    U.phonePalm = palm(-2.4, 27.5, 10.5, -.45, 3.1);
    palm(-5.2, 25, 11, -.5, 1); palm(6.4, 22, 12.5, .4, 2.3); palm(-15, 21, 10, -.2, 4); palm(16, 19.5, 11, .2, 5);
    // çimen şeridi + taş kenar
    const grassStrip = new THREE.Mesh(new THREE.BoxGeometry(400, .4, 6), new THREE.MeshLambertMaterial({ color: 0x3b4a2c })); grassStrip.position.set(0, .5, 31); scene.add(grassStrip);
  }

  // ---------- su yüzeyi (üstten ve alttan) ----------
  // su normal dokusu (three.js örneklerinden, MIT): gerçek dalga deseni
  const WN = new THREE.TextureLoader().load('img/waternormals.webp'); WN.wrapS = WN.wrapT = THREE.RepeatWrapping; WN.anisotropy = 4;
  U.uWN = { value: WN }; U.uRel = { value: new THREE.Vector4(0, -206, 0, 0) };
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200, 1, 1), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: U, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uTop,uHor,uSunCol,uSunDir,uBody,uFogCol; uniform float uTime,uNight,uFogDen,uUnder; uniform sampler2D uWN; uniform vec4 uRel; varying vec3 vW;
      vec3 nrm(vec2 p, float d){ float t=uTime;
        vec4 a=texture2D(uWN,p/23.+vec2(t*.011,t*.007)), b=texture2D(uWN,p/61.-vec2(t*.006,-t*.009)), c=texture2D(uWN,p/9.+vec2(-t*.02,t*.015)), e=texture2D(uWN,p/151.+vec2(t*.003,t*.002));
        vec3 n=(a.xyz-.5)+(b.xyz-.5)+(c.xyz-.5)*mix(1.,.2,smoothstep(20.,200.,d))+(e.xyz-.5)*.7;
        n=normalize(n.xzy*vec3(1.6,1.,1.6)); return normalize(mix(n,vec3(0.,1.,0.),smoothstep(60.,1100.,d)*.8)); }
      vec3 skyc(vec3 r){ vec3 sk=mix(uHor,uTop,smoothstep(0.,.45,r.y)); float s=max(dot(r,uSunDir),0.); return sk+uSunCol*(pow(s,12.)*.3); }
      void main(){ vec3 cp=cameraPosition; float d=length(vW-cp); vec3 v=normalize(cp-vW); vec3 col;
        vec3 n=nrm(vW.xz,d);
        if(gl_FrontFacing){
          vec3 r=reflect(-v,n); r.y=abs(r.y);
          float fr=.02+.98*pow(1.-max(dot(v,n),0.),5.);
          vec3 deep=uBody*.55, up=uBody*(1.05+.25*max(dot(n,normalize(vec3(uSunDir.x,.6,uSunDir.z))),0.));
          vec3 water=mix(deep,up,.5+.5*n.y*n.y*smoothstep(.6,1.,v.y));
          col=mix(water,skyc(r),clamp(fr*1.2,0.,1.));
          float s=max(dot(r,uSunDir),0.);
          col+=uSunCol*(pow(s,700.)*14.+pow(s,90.)*1.1+pow(s,18.)*.12)*(1.-uNight);
          // tepeden: dalga gölgeleri
          float top=smoothstep(.35,.95,v.y); col*=1.+(n.x*.8+n.z*.5)*top*.9;
          // gece kıyı ışıklarının sudaki uzun yansıması
          float strk=smoothstep(.985,1.,sin(vW.x*1.7+n.x*9.))*smoothstep(.08,0.,r.y)*smoothstep(-500.,-800.,vW.z);
          col+=vec3(1.,.75,.45)*strk*uNight*.6;
          float fo=smoothstep(14.,18.8,vW.z)*step(vW.z,19.6)*smoothstep(.0,.25,n.x+n.z+.15+.2*sin(vW.x*.8+uTime*2.1));
          col=mix(col,vec3(.86,.92,.9),fo*.7);
          // final: bırakılan balıktan yayılan temizlik dalgası
          if(uRel.w>0.){ float rd=length(vW.xz-uRel.xy), ins=smoothstep(uRel.z,uRel.z-60.,rd)*uRel.w;
            vec3 clean=mix(vec3(.01,.13,.19)+vec3(.0,.06,.07)*(1.-uNight),skyc(r)*1.05,clamp(fr*1.3,0.,1.))+vec3(.1,.6,.62)*pow(max(n.x+n.z+.5,0.),3.)*.12;
            col=mix(col,clean,ins*.85);
            float glim=step(.95,fract(sin(dot(floor(vW.xz*1.8),vec2(12.9898,78.233)))*43758.5))*smoothstep(.2,.6,n.x+n.z+.3); col+=vec3(.4,1.,.9)*glim*ins*.45*smoothstep(260.,20.,d);
            float e=exp(-pow((rd-uRel.z)/(8.+uRel.z*.05),2.))*uRel.w*smoothstep(2400.,1200.,uRel.z); col+=(vec3(1.,.36,.54)*1.6+vec3(.6))*e; }
          col=mix(col,uHor,smoothstep(300.,1500.,d));
        } else {
          // alttan: Snell penceresi + kırılan ışık ağı
          float win=smoothstep(.45,.85,-v.y);
          vec2 q=vW.xz+n.xz*3.; float a1=texture2D(uWN,q/14.+uTime*.012).x, a2=texture2D(uWN,q/11.-uTime*.01).y;
          float c=pow(1.-abs(a1-a2)*1.8,10.);
          col=mix(uBody*1.2,mix(uHor,uTop,.3)*1.15+.06,win*(.7+.3*n.y))+c*.22*(1.-uNight*.7)*(.4+.6*win);
          float f=1.-exp(-uFogDen*uFogDen*d*d); col=mix(col,uFogCol,f);
        }
        gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
  }));
  surf.rotation.x = -Math.PI / 2; scene.add(surf);

  // ---------- deniz dibi ----------
  const bed = (() => {
    const g = new THREE.PlaneGeometry(360, 420, phone ? 90 : 140, phone ? 100 : 160); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), sand = C('#b59a6c'), mud = C('#4a3d2a'), rock = C('#6a6258');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const h = fbm(x * .03, z * .03) * 5 + fbm(x * .12 + 9, z * .12) * 1.2 - (Math.abs(x) < 30 ? 2 : 0) + Math.max(0, Math.abs(x) - 60) * .08;
      p.setY(i, h); const m = fbm(x * .05 + 3, z * .05); const c = lerpC(sand, mud, THREE.MathUtils.smoothstep(m, .35, .7)).lerp(rock, Math.max(0, h - 4) * .2); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.uniforms.uWN = U.uWN; sh.uniforms.uMud = U.uMud = U.uMud || { value: 1 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime,uMud; uniform sampler2D uWN; varying vec3 vWp;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float k1=texture2D(uWN,vWp.xz/13.+uTime*.013).x, k2=texture2D(uWN,vWp.xz/10.-uTime*.011).y; float ca=pow(1.-abs(k1-k2)*1.8,10.);
          float k3=texture2D(uWN,vWp.xz/31.+uTime*.007).x; ca=max(ca,pow(1.-abs(k1-k3)*1.6,12.)*.5); ca*=smoothstep(60.,8.,length(vWp-cameraPosition));
          totalEmissiveRadiance+=vec3(.6,.85,.75)*ca*.5*(1.-uMud*.75);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.16,.09),uMud*.55);`); };
    const m = new THREE.Mesh(g, mat); m.position.set(0, -24, -150); scene.add(m); return m;
  })();
  U.uMud = U.uMud || { value: 1 };

  // deniz çayırı (posidonia): sallanan yapraklar, kirlilikte kahverengiye döner
  const grass = (() => {
    const n = phone ? 1100 : 2200, g = new THREE.PlaneGeometry(.42, 2.8, 1, 4); g.translate(0, 1.2, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: .9 });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph=float(gl_InstanceID)*1.37; float b=position.y*position.y*.12; transformed.x+=sin(uTime*1.3+ph)*b; transformed.z+=cos(uTime*1.1+ph*.7)*b*.6;`); };
    const im = new THREE.InstancedMesh(g, mat, n); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
    const bp = bed.geometry.attributes.position;
    for (let i = 0; i < n; i++) { let x, z; do { x = (Math.random() - .5) * 200; z = -40 - Math.random() * 300; } while (fbm(x * .05 + 3, (z + 150) * .05) > .5 && Math.random() < .8);
      const y = -24 + fbm(x * .03, (z + 150) * .03) * 5 + fbm(x * .12 + 9, (z + 150) * .12) * 1.2 - (Math.abs(x) < 30 ? 2 : 0) + Math.max(0, Math.abs(x) - 60) * .08;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.3); const sc = .6 + Math.random() * .9; s.set(sc, sc, sc); pos.set(x, y - .2, z); M.compose(pos, q, s); im.setMatrixAt(i, M); }
    scene.add(im); return im;
  })();

  // kirlilik kaynakları: fabrika borusu, taşan kanal ağzı, çamur yığınları
  const props = new THREE.Group(); scene.add(props);
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x5f6a70, roughness: .7, metalness: .3 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 60, 20, 1, true), pipeMat); pipe.rotation.z = Math.PI / 2; pipe.rotation.y = .5; pipe.position.set(-34, -19.5, -95); props.add(pipe);
  const outfall = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 10), new THREE.MeshStandardMaterial({ color: 0x4a4e4f, roughness: .9 })); outfall.position.set(30, -20, -128); props.add(outfall);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 3.6), new THREE.MeshBasicMaterial({ color: 0x0b0d0c })); hole.position.set(25.9, -19.6, -128); hole.rotation.y = -Math.PI / 2; props.add(hole);
  const mudPiles = new THREE.Group(); props.add(mudPiles);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 3, 12, 8), new THREE.MeshStandardMaterial({ color: 0x3a3020, roughness: 1 })); m.scale.y = .35; m.position.set((Math.random() - .5) * 40, -22.5, -175 + (Math.random() - .5) * 30); mudPiles.add(m); }

  // kirli bulut: borudan ve kanaldan çıkan koyu duman
  const plume = (() => {
    const n = 700, p = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = Math.random(); p.set([0, 0, 0], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uA: { value: 1 }, uB: { value: 1 }, uFogCol: U.uFogCol, uFogDen: U.uFogDen, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float seed; uniform float uTime,uA,uB,uPx; varying float vA; varying float vD;
        void main(){ float t=fract(seed*7.31+uTime*.06); bool pipe=seed<.5; float on=pipe?uA:uB;
          vec3 o=pipe?vec3(-12.,-19.5,-108.):vec3(25.,-19.6,-128.); vec3 dir=pipe?normalize(vec3(.9,.25,-.5)):vec3(-1.,.3,.1);
          vec3 p=o+dir*t*22.+vec3(sin(seed*91.+uTime*.5),sin(seed*53.+uTime*.4)+t*6.,cos(seed*37.+uTime*.3))*t*7.;
          vec4 mv=modelViewMatrix*vec4(p,1.); vD=-mv.z; gl_PointSize=(40.+seed*60.)*(1.+t*2.)*uPx/vD; vA=(1.-t)*smoothstep(0.,.1,t)*on; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uFogCol; uniform float uFogDen; varying float vA; varying float vD;
        void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,r)*vA*.55; vec3 c=vec3(.16,.14,.07); float f=1.-exp(-uFogDen*uFogDen*vD*vD); gl_FragColor=vec4(mix(c,uFogCol,f),a*(1.-f)); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const m = new THREE.Points(g, mat); m.frustumCulled = false; scene.add(m); return m;
  })();

  // ---------- su içindeki parçacıklar + ışık huzmeleri ----------
  const motes = (() => {
    const n = phone ? 900 : 1600, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 60;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uUnder: U.uUnder, uCol: { value: C('#d8e0b0') }, uPx: { value: renderer.getPixelRatio() } },
      vertexShader: `uniform float uTime,uPx; varying float vA;
        void main(){ vec3 p=position+vec3(sin(uTime*.2+position.y),uTime*.25,cos(uTime*.17+position.x)); p=mod(p-cameraPosition+30.,60.)-30.+cameraPosition; p.y=min(p.y,-.3);
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=2.2*uPx*(30./max(1.,-mv.z)); vA=smoothstep(30.,5.,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uUnder; varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uCol,smoothstep(.5,.1,r)*vA*uUnder*.7); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
    });
    const m = new THREE.Points(g, mat); m.frustumCulled = false; scene.add(m); return m;
  })();
  const rays = (() => {
    const grp = new THREE.Group(), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uA: { value: 0 }, uTime: U.uTime, uCol: { value: C('#bfe6d0') } },
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uA,uTime; uniform vec3 uCol; varying vec2 vU; void main(){ float a=smoothstep(0.,.5,vU.y)*smoothstep(0.,.35,vU.x)*smoothstep(1.,.65,vU.x); a*=.6+.4*sin(uTime*.7+vU.x*6.); gl_FragColor=vec4(uCol,a*uA*.12); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` });
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4 + Math.random() * 5, 34), mat); m.position.set((Math.random() - .5) * 50, -15, -20 - i * 14); m.rotation.z = .22; grp.add(m); }
    scene.add(grp); return { grp, mat };
  })();

  // ---------- balıklar (kask nesnesi) ----------
  const fishGeo = (() => {
    const body = new THREE.SphereGeometry(1, 14, 10); body.scale(1, .42, .2);
    const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([-.85, 0, 0, -1.55, .45, 0, -1.4, 0, 0, -.85, 0, 0, -1.4, 0, 0, -1.55, -.45, 0], 3)); tail.computeVertexNormals();
    const fin = new THREE.BufferGeometry(); fin.setAttribute('position', new THREE.Float32BufferAttribute([.2, .36, 0, -.45, .62, 0, -.35, .3, 0], 3)); fin.computeVertexNormals();
    const b2 = body.toNonIndexed(); b2.deleteAttribute('uv'); const g = mergeGeometries([b2, tail, fin]); g.computeVertexNormals(); return g;
  })();
  const fishMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .15, side: THREE.DoubleSide });
  fishMat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
    float ph=float(gl_InstanceID)*2.17; transformed.z+=sin(uTime*9.+ph+position.x*2.4)*.16*(1.-position.x)*.55;`)
    // gümüş pul parıltısı: kenarda ışık, sırt koyu karın açık
    .replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY=position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5); diffuseColor.rgb*=mix(1.35,.55,smoothstep(-.3,.35,vY));
      totalEmissiveRadiance+=vec3(.75,.92,.95)*rim*.55+diffuseColor.rgb*.18;`); };
  const NF = 90, fish = new THREE.InstancedMesh(fishGeo, fishMat, NF); fish.frustumCulled = false; scene.add(fish);
  const FD = Array.from({ length: NF }, (_, i) => ({ r: 2 + Math.random() * 7, a: Math.random() * 6.3, w: (.25 + Math.random() * .35) * (Math.random() < .15 ? -1 : 1), h: (Math.random() - .5) * 4, ph: Math.random() * 6.3, s: .48 + Math.random() * .3, vis: 0 }));
  const pinkA = C('#c9d6dc'), pinkB = C('#ffb3c6'), grey = C('#7c7f6a');
  for (let i = 0; i < NF; i++) fish.setColorAt(i, lerpC(pinkA, pinkB, Math.random()));
  // senin balığın: büyük, parlak
  const myMat = new THREE.MeshStandardMaterial({ color: 0xff5c8a, emissive: 0xff5c8a, emissiveIntensity: .55, roughness: .3, metalness: .2, side: THREE.DoubleSide });
  myMat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed.z+=sin(uTime*7.+position.x*2.4)*.16*(1.-position.x)*.55;`); };
  const my = new THREE.Mesh(fishGeo, myMat); my.scale.setScalar(.75); scene.add(my);
  const myGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,120,160,.9)'); g.addColorStop(1, 'rgba(255,120,160,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  myGlow.scale.setScalar(2.2); scene.add(myGlow);

  // ---------- final: körfez canlanır (zıplayan balıklar, dönen flamingolar) ----------
  const NL = phone ? 36 : 56, leap = new THREE.InstancedMesh(fishGeo, new THREE.MeshBasicMaterial({ color: 0xff7fa2, side: THREE.DoubleSide, fog: false }), NL); leap.frustumCulled = false; leap.visible = false; scene.add(leap);
  const LD = Array.from({ length: NL }, (_, i) => { const a = Math.random() * 6.283, d = 14 + Math.pow(Math.random(), .8) * 520; return { a, d, h: 2.5 + Math.random() * 3 + d * .012, per: 2.4 + Math.random() * 2.5, ph: Math.random() * 3, s: 1.1 + d * .011, dir: Math.random() * 6.283 }; });
  const flam = (() => {
    const parts = [], PK = [1, .52, .66], BK = [.08, .06, .1];
    const add = (g, w, col = PK) => { const q = g.index ? g.toNonIndexed() : g; if (q.attributes.normal) q.deleteAttribute('normal'); if (q.attributes.uv) q.deleteAttribute('uv'); const c = q.attributes.position.count;
      q.setAttribute('aWing', new THREE.Float32BufferAttribute(Array.from({ length: c }, (_, i) => w ? Math.abs(q.attributes.position.getZ(i)) / 3.8 : 0), 1));
      q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: c * 3 }, (_, i) => col[i % 3]), 3)); parts.push(q); };
    const body = new THREE.SphereGeometry(1, 10, 6); body.scale(1.2, .4, .42); add(body, 0);
    const neck = new THREE.CylinderGeometry(.06, .09, 2.4, 5); neck.rotateZ(1.45); neck.translate(-2.3, .12, 0); add(neck, 0);
    const head = new THREE.SphereGeometry(.2, 6, 4); head.translate(-3.5, .18, 0); add(head, 0);
    const beak = new THREE.ConeGeometry(.08, .45, 4); beak.rotateZ(1.9); beak.translate(-3.85, .08, 0); add(beak, 0, BK);
    const legs = new THREE.CylinderGeometry(.035, .035, 2.8, 4); legs.rotateZ(1.53); legs.translate(2.6, -.05, 0); add(legs, 0);
    const tri = (pts, col) => add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), 1, col);
    for (const sz of [1, -1]) { tri([-.5, 0, 0, .7, 0, 0, .5, 0, 2.1 * sz, -.5, 0, 0, .5, 0, 2.1 * sz, -.3, 0, 2 * sz], PK); tri([-.3, 0, 2 * sz, .5, 0, 2.1 * sz, .7, 0, 3.6 * sz, -.3, 0, 2 * sz, .7, 0, 3.6 * sz, .1, 0, 3.8 * sz], BK); }
    const g = mergeGeometries(parts), mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute float aWing;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=sin(uTime*6.5+float(gl_InstanceID)*1.7)*aWing*aWing*2.2;'); };
    const n = phone ? 26 : 40, im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; im.visible = false; scene.add(im);
    im.userData.D = Array.from({ length: n }, (_, i) => { const row = Math.floor(Math.sqrt(i * 2)), side = i % 2 ? 1 : -1; return { dx: row * 7 + Math.random() * 3, dy: Math.random() * 6 - row * .6, dz: side * row * 6 + Math.random() * 3, s: .9 + Math.random() * .3 }; });
    return im;
  })();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), E = new THREE.Euler();
  const st = { tod: 0, sick: 0, red: 0, mud: 1, plumeA: 1, plumeB: 1, fishN: 0, fishC: new THREE.Vector3(0, -10, -40), myOn: 0, myP: new THREE.Vector3(0, -9, -60), myJump: -1, fin: -1, relC: new THREE.Vector2(0, -206) };
  const tmp = new THREE.Color();

  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .8 ? 68 : 52; camera.updateProjectionMatrix(); if (U.phonePalm) U.phonePalm.visible = w / h < .8; }

  function render(t) {
    U.uTime.value = t;
    const tod = st.tod;
    U.uTop.value.copy(pal('top', tod)); U.uHor.value.copy(pal('hor', tod)); U.uSunCol.value.copy(pal('sun', tod)); U.uNight.value = THREE.MathUtils.smoothstep(tod, .55, 1);
    const el = THREE.MathUtils.lerp(.075, -.09, tod); U.uSunDir.value.set(-.14, el, -1).normalize();
    // su gövdesi: temiz → hasta → kırmızı, gece koyulaşır
    const body = WATER.clean.clone().lerp(WATER.sick, st.sick).lerp(WATER.red, st.red).lerp(WATER.night, U.uNight.value * .7);
    U.uBody.value.copy(body);
    // su altında mı?
    const y = camera.position.y, under = THREE.MathUtils.smoothstep(-y, -.2, 1.2); U.uUnder.value = under;
    const airFog = U.uHor.value.clone().lerp(U.uTop.value, .15), wFog = body.clone().multiplyScalar(.85 - .35 * U.uNight.value);
    const fogC = airFog.lerp(wFog, under); scene.fog.color.copy(fogC); U.uFogCol.value.copy(fogC);
    const den = THREE.MathUtils.lerp(.0011, .028 + st.sick * .018 + st.red * .01, under); scene.fog.density = den; U.uFogDen.value = den;
    sky.position.copy(camera.position); sky.visible = under < .99; renderer.setClearColor(fogC);
    surf.position.x = Math.round(camera.position.x / 50) * 50; surf.position.z = Math.round(camera.position.z / 50) * 50 - 600;
    // ışıklar
    hemi.color.copy(U.uSunCol.value).lerp(C('#9fb8ff'), U.uNight.value); hemi.intensity = THREE.MathUtils.lerp(1.15, .55, U.uNight.value) + under * .25;
    sunL.color.copy(U.uSunCol.value); sunL.intensity = THREE.MathUtils.lerp(2.4, 0, THREE.MathUtils.smoothstep(tod, .3, .9)) + .25;
    hills.forEach((h, i) => h.m.material.color.copy(h.base).lerp(U.uHor.value, i ? .15 : .35).lerp(C(i ? '#0a0f22' : '#141c38'), U.uNight.value * .9));
    lights.material.opacity = U.uNight.value; U.town.material.color.copy(C('#4a3048')).lerp(U.uHor.value, .28).lerp(C('#0c1024'), U.uNight.value * .85); winLights.material.opacity = U.uNight.value * .9;
    U.bulbs.material.color.setRGB(1, .84, .66).multiplyScalar(1 + U.uNight.value * 1.2);

    shore.material.color.copy(C('#d9b49a')).lerp(U.uHor.value, .45).lerp(C('#0e1430'), U.uNight.value * .9);
    ferry.position.x = -200 + ((t * 3.2 + 150) % 360); ferry.userData.win.color.copy(C('#2a3440')).lerp(C('#ffd08a'), U.uNight.value);
    ferry.position.y = Math.sin(t * .8) * .15; ferry.rotation.z = Math.sin(t * .6) * .01;
    boats.forEach((b, i) => { b.position.y = Math.sin(t * .9 + i) * .2; b.rotation.z = Math.sin(t * .7 + i * 2) * .05; });
    gulls.forEach(g => { const d = g.userData; d.a += d.sp * .016; g.position.set(d.c.x + Math.cos(d.a) * d.rad, d.c.y + Math.sin(t * .5 + d.ph) * 2, d.c.z + Math.sin(d.a) * d.rad); g.rotation.y = -d.a + (d.sp > 0 ? 0 : Math.PI); const f = Math.sin(t * 6 + d.ph) * .5; d.l.rotation.z = f; d.r.rotation.z = -f; g.visible = under < .5; });
    U.uMud.value = st.mud; plume.material.uniforms.uA.value = st.plumeA; plume.material.uniforms.uB.value = st.plumeB;
    rays.grp.visible = false;   // huzmeler artık ekran üstü efektte (splash.js)
    motes.material.uniforms.uCol.value.copy(C('#e8f0d8')).lerp(C('#a89a50'), st.sick);
    grass.material.color.copy(C('#5f9a55')).lerp(C('#6a5a2c'), Math.max(st.sick, st.red));
    // balık sürüsü
    const fc = st.fishC; let shown = 0;
    for (let i = 0; i < NF; i++) { const f = FD[i]; const want = i < st.fishN ? 1 : 0; f.vis += (want - f.vis) * .04; if (f.vis < .01) { M.makeScale(0, 0, 0); fish.setMatrixAt(i, M); continue; } shown++;
      f.a += f.w * .016; const r = f.r * (1 + .15 * Math.sin(t * .5 + f.ph));
      V.set(fc.x + Math.cos(f.a) * r, fc.y + f.h + Math.sin(t * .8 + f.ph) * .8, fc.z + Math.sin(f.a) * r);
      E.set(0, -f.a - (f.w > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(t * .8 + f.ph) * .15); Q.setFromEuler(E); S3.setScalar(f.s * f.vis); M.compose(V, Q, S3); fish.setMatrixAt(i, M);
      fish.setColorAt(i, tmp.copy(lerpC(pinkA, pinkB, (i * .37) % 1)).lerp(grey, st.sick * .8)); }
    fish.instanceMatrix.needsUpdate = true; if (fish.instanceColor) fish.instanceColor.needsUpdate = true;
    // senin balığın
    my.visible = myGlow.visible = st.myOn > .01; my.scale.setScalar(.75 * st.myOn); myGlow.material.opacity = st.myOn * .35;
    let mp = st.myP.clone().add(V.set(Math.sin(t * .7) * .8, Math.sin(t * 1.1) * .35, Math.cos(t * .5) * .5)), yaw = Math.cos(t * .7) > 0 ? 0 : Math.PI;
    if (st.myJump >= 0) { st.myJump = Math.min(1, st.myJump + .012); const k = st.myJump; mp = st.myP.clone().add(V.set(0, Math.sin(Math.PI * k) * 6, -k * 10)); yaw = -Math.PI / 2; }
    my.position.copy(mp); my.rotation.set(0, yaw, Math.sin(t * 1.1) * .1); myGlow.position.copy(mp);
    // final anı
    const F = st.fin;
    if (F >= 0) {
      const R = F < 1.2 ? 0 : 2600 * (1 - Math.exp(-(F - 1.2) * .12)); U.uRel.value.set(st.relC.x, st.relC.y, R, THREE.MathUtils.smoothstep(F, 1.05, 1.5));
      leap.visible = true;
      for (let i = 0; i < NL; i++) { const L = LD[i], t0 = 1.3 + L.d / 110; let sc = 0; V.set(0, -50, 0);
        if (F > t0) { const lt = (F - t0 + L.ph) % L.per, u = lt / 1.15; if (u < 1) { sc = L.s; const ox = st.relC.x + Math.cos(L.a) * L.d, oz = st.relC.y + Math.sin(L.a) * L.d, hx = Math.cos(L.dir), hz = Math.sin(L.dir), k = (u - .5) * 3 * L.s;
          V.set(ox + hx * k, Math.sin(Math.PI * u) * L.h - .4, oz + hz * k); E.set(0, -L.dir, Math.cos(Math.PI * u) * 1.1, 'YXZ'); Q.setFromEuler(E); } }
        S3.setScalar(sc); M.compose(V, Q, S3); leap.setMatrixAt(i, M); }
      leap.instanceMatrix.needsUpdate = true;
      const fk = (F - 2.6) / 15; flam.visible = fk > 0 && fk < 1;
      if (flam.visible) { const D = flam.userData.D, bx = 520 - fk * 1300; for (let i = 0; i < D.length; i++) { const d = D[i]; V.set(bx + d.dx * 2.2, 34 + d.dy * 1.5 + Math.sin(t * .8 + i) * .8, -290 + d.dz * 2.2); E.set(0, 0, Math.sin(t * .5 + i) * .05); Q.setFromEuler(E); S3.setScalar(d.s * 2); M.compose(V, Q, S3); flam.setMatrixAt(i, M); } flam.instanceMatrix.needsUpdate = true; }
    } else { U.uRel.value.w = 0; leap.visible = flam.visible = false; }
    renderer.render(scene, camera);
    return shown;
  }
  return { renderer, scene, camera, st, U, render, resize };
}
