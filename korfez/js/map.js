// Açılış: gece İzmir Körfezi'ne tepeden bakış, zoom ile Konak'a iniş, kristal Saat Kulesi, denizden alınan damla.
// Veri: arazi yüksekliği (AWS Terrain Tiles), kıyı/kent dokusu (ESA WorldCover 2021, CC BY 4.0), bina ayak izleri (OSM/Overture, ODbL).
import * as THREE from '../../js/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function createMap({ ice, phone, ICE = '#7fe7ff' }) {
  const S = new THREE.Scene();
  S.background = new THREE.Color('#07090b');
  const C = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 5, 400000);
  const st = { prog: 0, ready: false };
  const U = { uHeat: { value: 0 }, uAlg: { value: 0 }, uEx: { value: 1.6 }, uIce: { value: new THREE.Color(ICE) }, uFogD: { value: 90000 }, uT: { value: 0 }, uCity: { value: 1 } };

  // ---------- arazi ----------
  const TERR_V = `uniform float uEx; uniform vec4 uB; varying vec3 vW; varying vec2 vUv; varying float vH;
    void main(){ vec3 w=position; vH=w.y; w.y=max(w.y,0.)*uEx; vW=w; vUv=(position.xz-uB.xy)/(uB.zw-uB.xy); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
  const TERR_F = `uniform sampler2D uTx,uTx2; uniform vec4 uB2; uniform vec2 uPx; uniform vec3 uIce; uniform float uFogD,uT,uCity,uNear,uHeat,uAlg; varying vec3 vW; varying vec2 vUv; varying float vH;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ return vn(p)*.55+vn(p*2.1+3.1)*.28+vn(p*4.3+7.7)*.17; }
    void main(){
      float dist=length(vW-cameraPosition);
      vec3 t=texture2D(uTx,vUv).rgb;
      vec2 e2=min(vUv,1.-vUv); float edge=smoothstep(0.,.06,min(e2.x,e2.y));
      if(uNear>.5){ vec2 uv2=(vW.xz-uB2.xy)/(uB2.zw-uB2.xy); vec3 t2=texture2D(uTx2,uv2).rgb; t=mix(t2,t,edge*(1.-smoothstep(7000.,16000.,dist))); }
      float hill=t.r, urb=t.g, wat=smoothstep(.2,.8,t.b);
      float coast=1.-clamp(abs(t.b-.5)/max(fwidth(t.b)*1.6,1e-4),0.,1.);
      // kara: koyu, kabartma + eş yükselti çizgileri
      vec3 land=vec3(.014,.019,.024)+vec3(.04,.052,.06)*hill*hill+vec3(.05,.04,.03)*urb*smoothstep(2500.,800.,dist)*.0;
      float ci=dist<9000.?25.:100.; float hh=vH/ci; float ln=1.-clamp(abs(fract(hh+.5)-.5)/max(fwidth(hh),1e-4),0.,1.);
      land+=uIce*.07*ln*step(4.,vH)*(1.-smoothstep(20000.,90000.,dist));
      // kent ışıkları: hücre başına bir ışık; çok uzakta ortalama parıltı
      float cs=dist<6000.?22.:60.; vec2 cc=vW.xz/cs; vec2 id=floor(cc), fc=fract(cc)-.5;
      float r=h2(id), on=step(.42,r), dot_=1.-smoothstep(.06,.2,length(fc+vec2(h2(id+3.)-.5,h2(id+7.)-.5)*.5));
      float clar=1.-smoothstep(.25,.9,fwidth(cc.x));
      float tw=.85+.15*sin(uT*2.+r*40.);
      float lights=urb*mix(.07,on*dot_*2.2*tw,clar)*uCity*smoothstep(900.,3000.,dist);
      vec3 lc=mix(vec3(1.,.62,.3),vec3(1.,.9,.75),h2(id+11.));
      land*=mix(.35,1.,smoothstep(250.,2600.,dist));
      vec3 c=land+lc*lights;
      // deniz: koyu, ince ızgara (1 km)
      vec2 g=abs(fract(vW.xz/1000.+.5)-.5)/max(fwidth(vW.xz/1000.),vec2(1e-4)); float grid=1.-clamp(min(g.x,g.y),0.,1.);
      vec3 sea=vec3(.006,.013,.02)+uIce*grid*.035*(1.-smoothstep(15000.,60000.,dist));
      // ısınma: iç körfez kehribar parlar; yosun: kıyıdan yayılan yeşil lekeler
      float inner=1.-smoothstep(4000.,32000.,length(vW.xz-vec2(-2500.,-3000.)));
      float fl=fbm(vW.xz/2600.+vec2(uT*.02,-uT*.013));
      // ısınma: sıcaklık eş çizgileri (kehribar), içeriye doğru sıklaşır
      float T=inner*.9+fl*.35; float tq=T*15.-uT*.08; float iso=1.-clamp(abs(fract(tq)-.5)/max(fwidth(tq)*1.2,1e-4),0.,1.);
      vec3 amb=vec3(1.,.5,.16);
      sea+=amb*uHeat*(.004+.014*T*T)*(1.-uAlg*.7)+amb*iso*uHeat*smoothstep(.1,.5,T)*(.35+.5*T)*(1.-uAlg*.8);
      // yosun: kıyıdan yayılan lekeler; koyu yeşil zemin + parlak benekler + kenar çizgisi
      float cn=0.; for(int i=0;i<6;i++){ float a=float(i)*1.047; cn+=texture2D(uTx,vUv+vec2(cos(a),sin(a))*uPx*14.).b; } cn=1.-cn/6.;
      float al=fbm(vW.xz/1500.+vec2(-uT*.01,uT*.008))*.75+cn*.9+inner*.15;
      float th=1.35-uAlg*1.05; float pch=smoothstep(th,th+.1,al)*uAlg;
      float rim=1.-clamp(abs(al-th)/max(fwidth(al)*1.4,1e-4),0.,1.);
      vec2 sc=vW.xz/(dist<5000.?9.:38.); vec2 sid=floor(sc); vec2 jo=vec2(h2(sid+1.7),h2(sid+5.3))-.5; float sr=.06+.12*h2(sid+9.1); float sp=step(.45,h2(sid))*(1.-smoothstep(sr*.4,sr,length(fract(sc)-.5-jo*.6)))*(1.-smoothstep(.3,1.,fwidth(sc.x)))*smoothstep(150.,700.,dist)*(.5+.5*sin(uT*1.3+h2(sid)*30.));
      vec3 gr=vec3(.55,.95,.25);
      sea=mix(sea,vec3(.008,.02,.006)+gr*.09*pow(fbm(vW.xz/500.+uT*.004)*fbm(vW.xz/120.),1.6),pch*.85)+gr*sp*pch*1.7+gr*rim*uAlg*.6*step(.001,uAlg);
      c=mix(c,sea,wat);
      c+=uIce*coast*1.6+uIce*.05*(1.-wat)*0.;
      if(uNear<.5) c=mix(vec3(.027,.035,.043),c,edge);
      c=mix(vec3(.027,.035,.043),c,exp(-dist/uFogD));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`;
  const loadTex = url => new Promise(res => new THREE.TextureLoader().load(url, t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; res(t); }, undefined, () => res(null)));
  const ground = { fn: () => 0 };

  Promise.all([
    fetch('data/harita.json').then(r => r.json()),
    fetch('data/harita.bin').then(r => r.arrayBuffer()).then(b => (st.prog += .4, b)),
    loadTex('img/gece-uzak.webp').then(t => (st.prog += .2, t)),
    loadTex('img/gece-yakin.webp').then(t => (st.prog += .2, t)),
  ]).then(([m, buf, tF, tN]) => { build(m, buf, tF, tN); st.prog = 1; st.ready = true; })
    .catch(e => { console.warn('harita', e); st.prog = 1; });

  function build(m, buf, tF, tN) {
    const arr = i => new Int16Array(buf, m.lay[i][0], m.lay[i][1]);
    const hF = arr(0), hN = arr(1), F = m.far, N = m.near;
    const hNear = (i, j) => hN[j * N.g[0] + i] / 10;
    ground.fn = (x, z) => {
      const fx = clamp((x - N.x0) / (N.x1 - N.x0)) * (N.g[0] - 1), fz = clamp((z - N.z0) / (N.z1 - N.z0)) * (N.g[1] - 1);
      const i = Math.min(N.g[0] - 2, Math.floor(fx)), j = Math.min(N.g[1] - 2, Math.floor(fz)), u = fx - i, v = fz - j;
      return Math.max(0, lerp(lerp(hNear(i, j), hNear(i + 1, j), u), lerp(hNear(i, j + 1), hNear(i + 1, j + 1), u), v));
    };
    const terr = (G, H, tx, lower, step, near) => {
      const gx = Math.ceil(G.g[0] / step), gz = Math.ceil(G.g[1] / step), pos = new Float32Array(gx * gz * 3), idx = [];
      for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) {
        const si = Math.min(G.g[0] - 1, i * step), sj = Math.min(G.g[1] - 1, j * step), k = (j * gx + i) * 3;
        const x = lerp(G.x0, G.x1, si / (G.g[0] - 1)), z = lerp(G.z0, G.z1, sj / (G.g[1] - 1));
        let y = H(si, sj); if (lower && x > N.x0 + 300 && x < N.x1 - 300 && z > N.z0 + 300 && z < N.z1 - 300) y = Math.min(y, 0) - 60;
        pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      }
      for (let j = 0; j < gz - 1; j++) for (let i = 0; i < gx - 1; i++) { const a = j * gx + i, b = a + 1, c = a + gx, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
      const mat = new THREE.ShaderMaterial({ extensions: { derivatives: true }, uniforms: { ...U, uTx: { value: tx }, uTx2: { value: tF || tx }, uB2: { value: new THREE.Vector4(F.x0, F.z0, F.x1, F.z1) }, uPx: { value: new THREE.Vector2(1 / tx.image.width, 1 / tx.image.height) }, uNear: { value: near ? 1 : 0 }, uB: { value: new THREE.Vector4(G.x0, G.z0, G.x1, G.z1) } }, vertexShader: TERR_V, fragmentShader: TERR_F });
      if (near) { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; }
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; return mesh;
    };
    if (tF) S.add(terr(F, (i, j) => hF[j * F.g[0] + i], tF, true, 1, false));
    if (tN) S.add(terr(N, hNear, tN, false, phone ? 2 : 1, true));

    // binalar: her biri çatısında küçük bir ışık noktası (yakına inince görünür)
    const nb = phone ? 50000 : m.nb, bx = arr(2), bz = arr(3), bt = arr(4);
    const p = new Float32Array(nb * 3), rr = new Float32Array(nb);
    for (let i = 0; i < nb; i++) { p[i * 3] = bx[i]; p[i * 3 + 1] = bt[i] + 1; p[i * 3 + 2] = bz[i]; rr[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rr, 1));
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uA: { value: 0 }, uPx: { value: 1 } },
      vertexShader: `uniform float uEx,uPx,uT; attribute float aR; varying float vA; varying vec3 vC;
        void main(){ vec3 w=position; w.y*=uEx; vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; float d=-mv.z;
          gl_PointSize=clamp(2600.*uPx/d,1.,5.*uPx); vA=smoothstep(9000.,2500.,d)*(.55+.45*aR)*(.85+.15*sin(uT*1.7+aR*50.));
          vC=mix(vec3(1.,.66,.34),vec3(.85,.95,1.),step(.82,aR)); }`,
      fragmentShader: `uniform float uA; varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*(1.-smoothstep(.15,.5,d))*vA*uA*1.6,1.); }` });
    bld = new THREE.Points(g, pm); bld.frustumCulled = false; S.add(bld);
    built = true; place();
  }
  let bld = null, built = false;

  // ---------- kristal Saat Kulesi (1901, 25 m, sekizgen, dört katlı; temsilî, buzdan) ----------
  const tower = new THREE.Group(); S.add(tower);
  const tM = ice({ facet: true, tint: '#d6f4ff', deep: '#0b1a22', rim: 1.9, frost: .35, alpha: .9 });
  const edgeM = new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: .55, depthWrite: false });
  const oct = (r0, r1, h, y) => { const g = new THREE.CylinderGeometry(r1, r0, h, 8, 1); g.rotateY(Math.PI / 8); g.translate(0, y + h / 2, 0); return g; };
  const add = (g, edges = true) => { const m = new THREE.Mesh(g, tM); tower.add(m); if (edges) tower.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 20), edgeM)); return m; };
  let y = 0;
  [[6.4, .45], [5.8, .45], [5.2, .45]].forEach(([r, h]) => { add(oct(r, r, h, y)); y += h; });           // basamaklar
  add(oct(3.3, 3.2, 6.6, y)); y += 6.6; add(oct(3.8, 3.8, .55, y)); y += .55;                               // 1. kat + saçak
  add(oct(2.75, 2.65, 5.2, y)); y += 5.2; add(oct(3.15, 3.15, .45, y)); y += .45;                           // 2. kat
  const clockY = y + 2.2; add(oct(2.25, 2.2, 4.4, y)); y += 4.4; add(oct(2.65, 2.65, .4, y)); y += .4;    // 3. kat (saatler)
  add(oct(1.7, 1.6, 2.6, y)); y += 2.6;                                                                    // 4. kat
  { const g = new THREE.SphereGeometry(1.75, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateY(Math.PI / 8); g.scale(1, 1.25, 1); g.translate(0, y, 0); add(g); y += 2.2; }
  { const g = new THREE.ConeGeometry(.28, 2.4, 8); g.translate(0, y + 1.2, 0); add(g, false); }
  // saat kadranları: parlayan halka + akrep/yelkovan
  const clockM = new THREE.MeshBasicMaterial({ color: '#eafcff', transparent: true, opacity: .9, side: 2, depthWrite: false });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, f = new THREE.Group(); f.position.set(Math.sin(a) * 2.24, clockY, Math.cos(a) * 2.24); f.rotation.y = a; tower.add(f);
    f.add(new THREE.Mesh(new THREE.RingGeometry(.95, 1.05, 40), clockM));
    const hh = new THREE.Mesh(new THREE.PlaneGeometry(.09, .6), clockM); hh.geometry.translate(0, .3, 0); hh.rotation.z = -1.1; f.add(hh);
    const mh = new THREE.Mesh(new THREE.PlaneGeometry(.06, .9), clockM); mh.geometry.translate(0, .45, 0); mh.rotation.z = .5; f.add(mh);
  }
  // dört yanında çeşme havuzları
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, g = oct(1.5, 1.5, .8, 0); g.translate(Math.sin(a) * 7.6, 0, Math.cos(a) * 7.6); add(g); }
  // zemin halkaları (HUD)
  const glowRing = (r, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + .12, 96), new THREE.MeshBasicMaterial({ color: ICE, transparent: true, opacity: o, side: 2, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .1; tower.add(m); return m; };
  const tRing = [glowRing(11, .45), glowRing(15, .22), glowRing(22, .12)];

  // ---------- denizden alınan damla ----------
  const DROP = new THREE.Vector3(-300, 0, -10);
  const dG = new THREE.SphereGeometry(1.4, 48, 32);
  { const p = dG.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i), k = yy > 0 ? 1 + Math.pow(yy / 1.4, 3) * .55 : 1; p.setY(i, yy * k); const s = 1 - Math.max(0, yy / 1.4) * .45; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } dG.computeVertexNormals(); }
  const dM = ice({ tint: '#cfeee8', deep: '#0b1814', rim: 1.8, frost: .15, alpha: .9, depthWrite: false });
  const drop = new THREE.Mesh(dG, dM); S.add(drop);
  const ripple = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 64), new THREE.MeshBasicMaterial({ color: ICE, transparent: true, opacity: 0, side: 2, depthWrite: false })); m.rotation.x = -Math.PI / 2; S.add(m); return m; });

  function place() {
    if (!built) return;
    const gy = ground.fn(0, 0) * U.uEx.value; tower.position.set(0, gy, 0);
    for (const l of LB) if (l.y == null) l.y = ground.fn(l.x, l.z) * U.uEx.value + (l.dy || 0);
  }

  // ---------- etiketler (gerçek koordinatlar) ----------
  const ll = (lon, lat) => [(lon - 27.128713) * 87217.956, -(lat - 38.418888) * 110574];
  const LB = [
    { t: 'İZMİR KÖRFEZİ', s: 'EGE DENİZİ', at: ll(26.86, 38.49), a: [12000, 1e9], big: 1, y: 0 },
    { t: 'KARŞIYAKA', at: ll(27.108, 38.459), a: [2500, 60000] },
    { t: 'BAYRAKLI', at: ll(27.165, 38.462), a: [2500, 45000] },
    { t: 'BORNOVA', at: ll(27.216, 38.468), a: [2500, 60000] },
    { t: 'ALSANCAK', at: ll(27.142, 38.437), a: [1200, 30000] },
    { t: 'KONAK', s: '38.42K · 27.13D', at: ll(27.1287, 38.4189), a: [1200, 1e9], key: 1, dy: 30 },
    { t: 'KADİFEKALE', at: ll(27.1398, 38.4135), a: [1500, 30000] },
    { t: 'ÇİĞLİ', at: ll(27.06, 38.49), a: [6000, 70000] },
    { t: 'GEDİZ DELTASI', at: ll(26.88, 38.57), a: [15000, 1e9] },
    { t: 'NARLIDERE', at: ll(27.0, 38.395), a: [5000, 60000] },
    { t: 'GÜZELBAHÇE', at: ll(26.89, 38.37), a: [9000, 1e9] },
    { t: 'SAAT KULESİ', s: '1901 · 25 m', at: [0, 0], a: [0, 1500], dy: 27, tower: 1 },
    { t: 'YÜZEY SUYU · 29°C', s: 'YAZ 2024', at: ll(27.06, 38.45), a: [0, 1e9], key: 1, when: (s, v) => s > 1.7 && s < 2.45 },
    { t: 'TURAN · 20.08.2024', s: 'TOPLU BALIK ÖLÜMÜ', at: ll(27.1535, 38.4655), a: [0, 1e9], key: 1, when: (s, v) => s > 2.55 && v < .15 },
  ].map(l => ({ ...l, x: l.at[0], z: l.at[1], y: l.y === 0 ? 0 : null }));
  const box = document.createElement('div'); box.id = 'mapL'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box);
  for (const l of LB) { const e = document.createElement('div'); e.className = 'ml' + (l.big ? ' big' : '') + (l.key ? ' key' : ''); e.innerHTML = `<i></i><b>${l.t}</b>${l.s ? `<span>${l.s}</span>` : ''}`; box.appendChild(e); l.el = e; l.o = 0; }

  // ---------- kamera yolu ----------
  // u: körfez → Konak (log mesafe), v: kule → damla (kamera denize iner, damla yükselir)
  const L0k = new THREE.Vector3(-11000, 0, -7000), L0 = new THREE.Vector3(-15000, 0, -6000), L1 = new THREE.Vector3(0, 14, 0);
  const tmp = new THREE.Vector3(), look = new THREE.Vector3(), pos = new THREE.Vector3();
  const dir = (az, el) => tmp.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  let alt = 1e9;

  // kamera durakları: 0 körfez, 1 Saat Kulesi, 2 ısınan körfez, 3 Turan (yosun)
  const MK = ph => [
    { L: ph ? L0k : L0, d: ph ? 56000 : 66000, el: ph ? 1.5 : 1.32, az: .18, fx: 0 },
    { L: L1, d: ph ? 95 : 78, el: .16, az: -1.25, fx: -.17 },
    { L: new THREE.Vector3(-4500, 0, -2600), d: ph ? 30000 : 17000, el: 1.0, az: .12, fx: -.12 },
    { L: new THREE.Vector3(1400, 0, -4200), d: ph ? 9000 : 6200, el: .72, az: -.3, fx: -.15 },
  ];
  let S0 = 0;
  const el0 = (A, B, e) => lerp(A.el, B.el, e) > .5 ? 1 : .5;
  function update(sIn, v, t, ptr, w, h) {
    U.uT.value = t;
    const ph = innerWidth < 600, ks = MK(ph), S = clamp(sIn, 0, 3); S0 = S;
    const i = Math.min(2, Math.floor(S)), f = S - i, A = ks[i], B = ks[i + 1], e = sstep(0, 1, f);
    const u = Math.min(1, S);
    const d = Math.exp(lerp(Math.log(A.d), Math.log(B.d), e));
    const wL = Math.abs(B.d - A.d) > 1 ? clamp(Math.abs(d - A.d) / Math.abs(B.d - A.d)) : e;
    look.lerpVectors(A.L, B.L, i === 0 ? clamp((d - B.d) / (A.d - B.d)) * -1 + 1 : wL);
    const ee = i === 0 ? sstep(.25, 1, f) : e, ea = i === 0 ? sstep(.3, 1, f) : e;
    // kamera hiç durmaz: yavaş yörünge + nefes
    const el = lerp(A.el, B.el, ee) + Math.sin(t * .13) * .04 * Math.min(1, el0(A, B, ee)), az = lerp(A.az, B.az, ea) + ptr.x * .06 * u + Math.sin(t * .07) * .22 + t * .006;
    pos.copy(look).addScaledVector(dir(az, el + ptr.y * .03 * u), d * (1 + Math.sin(t * .11) * .05));
    U.uHeat.value = sstep(1.35, 2, S); U.uAlg.value = sstep(2.25, 2.95, S);
    // v: kuleden damlaya
    const dv = sstep(0, 1, v);
    const dropY = lerp(-3, 3.2, sstep(.05, .55, v)) + Math.sin(t * 1.3) * .12 * sstep(.4, .6, v);
    drop.position.set(DROP.x, dropY, DROP.z); drop.visible = v > .02; drop.rotation.y = t * .2;
    dM.uniforms.uA.value = .9 * sstep(.02, .2, v);
    ripple.forEach((r, i) => { const k = (t * .35 + i / 3) % 1; r.position.set(DROP.x, .2, DROP.z); r.scale.setScalar(1 + k * 14 * sstep(.05, .4, v)); r.material.opacity = (1 - k) * .5 * sstep(.05, .25, v) * (1 - sstep(.7, .95, v)); });
    const dLook = tmp.set(DROP.x, dropY + .4, DROP.z);
    look.lerp(dLook, sstep(.05, .5, v));
    const pk = sstep(.1, .97, v), pTo = new THREE.Vector3(DROP.x + lerp(40, 2, pk), lerp(14, 1.7, pk), DROP.z + lerp(60, 5.6, pk));
    pos.lerp(pTo, sstep(0, .4, v));
    C.position.copy(pos); C.lookAt(look);
    alt = C.position.y;
    C.near = clamp(Math.min(d, C.position.distanceTo(look)) * .02, .3, 2000) * (v > 0 ? .3 : 1); C.far = Math.max(2e5, d * 4); C.fov = ph ? 52 : innerWidth < 900 ? 46 : 38; C.aspect = w / h; const fx = ph ? 0 : lerp(A.fx, B.fx, e) * (1 - sstep(.1, .6, v)); C.setViewOffset(w, h, fx * w, 0, w, h); C.updateProjectionMatrix();
    U.uFogD.value = clamp(d * 2.6, 6000, 140000);
    U.uEx.value = lerp(1.2, 1.8, clamp(Math.log(d / 78) / Math.log(850)));
    U.uCity.value = 1;
    if (bld) { bld.material.uniforms.uA.value = sstep(.35, .7, u); bld.material.uniforms.uPx.value = Math.min(devicePixelRatio, 2); }
    tower.visible = u > .45;
    const tk = sstep(.6, 1, u); tM.uniforms.uA.value = .9 * tk; edgeM.opacity = .55 * tk; clockM.opacity = .9 * tk;
    tRing.forEach((r, i) => { r.material.opacity = [.45, .22, .12][i] * tk * (1 - dv * .7); r.scale.setScalar(1 + ((t * .08 + i * .33) % 1) * .15); });
    tM.uniforms.uGlow.value = .08 + .05 * Math.sin(t * 1.2);
    place();
    // etiketler
    const D = C.position.distanceTo(look);
    for (const l of LB) {
      tmp.set(l.x, l.y ?? 0, l.z).project(C);
      const inV = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
      const show = inV && (l.when ? l.when(S0, v) : D >= l.a[0] && D <= l.a[1] && !(l.big && (v > 0 || ph || S0 > 1.2)) && (l.tower ? v < .4 && u > .8 && S0 < 1.25 : v < .2));
      l.o += ((show ? 1 : 0) - l.o) * .12;
      if (l.o < .01) { l.el.style.opacity = 0; continue; }
      l.el.style.opacity = l.o.toFixed(3);
      l.el.style.transform = `translate3d(${((tmp.x * .5 + .5) * w).toFixed(1)}px,${((-tmp.y * .5 + .5) * h).toFixed(1)}px,0)`;
    }
    box.style.display = '';
  }
  function hide() { box.style.display = 'none'; }
  return { S, C, st, update, hide };
}
