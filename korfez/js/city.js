// Belkahve → Konak: gerçek arazi ve gerçek binalarla İzmir üstünden uçuş, Saat Kulesi'nin yanından denize.
// Veri: AWS Terrain Tiles (yükseklik), ESA WorldCover 2021 (arazi örtüsü, CC BY 4.0),
// Overture Maps / OpenStreetMap katkıcıları (bina izleri, ODbL). Birim metre, (0,0,0) = Saat Kulesi, z = güney.
import * as THREE from '../../js/three.module.min.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

// ortak ışık + hava perspektifi (gün batımı, güneş batı-kuzeybatıda alçakta)
const COMMON = `
uniform vec3 uSun, uSunCol, uFog, uSky; uniform float uDens, uTime;
float curv(vec3 w){ vec2 d=w.xz-cameraPosition.xz; return dot(d,d)/(2.*6371000.*1.15); }
vec3 atmo(vec3 c, vec3 w){ vec3 v=w-cameraPosition; float d=length(v); vec3 r=v/max(d,.001);
  float s=max(dot(r,uSun),0.); vec3 fc=mix(uFog, uSunCol*1.05, pow(s,5.)*.6);
  float f=1.-exp(-d*uDens*(.55+.45*exp(-max(w.y,0.)/700.)));
  return mix(c, fc, clamp(f,0.,1.)); }
vec3 lit(vec3 a, vec3 n){ float dif=max(dot(n,uSun),0.); return a*(uSunCol*dif*1.35+uSky*(.42+.3*n.y)); }
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
`;

export function createCity(renderer, { phone = false } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 2, 400000);
  const sunDir = new THREE.Vector3(-.84, .075, -.53).normalize();
  const U = {
    uSun: { value: sunDir }, uSunCol: { value: new THREE.Color(1.0, .72, .46) }, uFog: { value: new THREE.Color(.86, .56, .44) },
    uSky: { value: new THREE.Color(.42, .42, .6) }, uDens: { value: 1 / 30000 }, uTime: { value: 0 },
    uHor: { value: new THREE.Color(1.0, .52, .26) }, uZen: { value: new THREE.Color(.13, .2, .45) }, uLit: { value: .3 },
  };
  const SKY = `uniform vec3 uHor,uZen; vec3 skyc(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,vec3(.86,.46,.46),smoothstep(0.,.14,y)); c=mix(c,vec3(.5,.42,.6),smoothstep(.1,.3,y)); c=mix(c,uZen,smoothstep(.22,.75,y));
    float s=max(dot(d,uSun),0.); c+=uSunCol*(pow(s,5.)*.45+pow(s,48.)*.8)+vec3(1.,.78,.45)*smoothstep(.99955,.9998,s)*3.; c=mix(c,uHor*.8,smoothstep(0.,-.08,d.y)); return c; }`;

  // ---------- gökyüzü ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300000, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }`,
    fragmentShader: `${COMMON}${SKY} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyc(d);
      // ince gün batımı bulut şeritleri
      vec2 q=d.xz/max(d.y+.08,.02)*.6; float cl=smoothstep(.55,.85,vn(q*vec2(.6,2.2)+uTime*.004))*smoothstep(.0,.05,d.y)*(1.-smoothstep(.25,.5,d.y));
      c=mix(c,mix(vec3(.98,.58,.55),uSunCol*1.3,pow(max(dot(d,uSun),0.),3.)),cl*.55);
      gl_FragColor=vec4(c,1.);${OUT}}` }));
  sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);

  // ---------- deniz (kameranın etrafında halkalar: eğrilik doğru kalsın) ----------
  const WN = new THREE.TextureLoader().load('img/waternormals.webp'); WN.wrapS = WN.wrapT = THREE.RepeatWrapping;
  const sea = (() => {
    const R = [0]; for (let r = 30; r < 300000; r *= 1.22) R.push(r); R.push(300000);
    const S = 72, pos = [], idx = [];
    for (let i = 0; i < R.length; i++) for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2; pos.push(Math.cos(a) * R[i], 0, Math.sin(a) * R[i]); }
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uWN: { value: WN } },
      vertexShader: `${COMMON} varying vec3 vW; void main(){ vec3 w=position+vec3(cameraPosition.x,0.,cameraPosition.z); vW=w; w.y-=curv(w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `${COMMON}${SKY} uniform sampler2D uWN; varying vec3 vW;
        vec3 nrm(vec2 p,float d){ float t=uTime; vec2 a=texture2D(uWN,p/38.+vec2(t*.012,t*.007)).xz, b=texture2D(uWN,p/17.-vec2(t*.009,-t*.014)).xz, c=texture2D(uWN,p/420.+vec2(t*.002,0.)).xz;
          vec2 s=(a-.5)+(b-.5)*.8+(c-.5)*1.2; s*=mix(1.,.12,smoothstep(300.,9000.,d)); return normalize(vec3(s.x,2.2,s.y)); }
        void main(){ vec3 v=cameraPosition-vW; float d=length(v); v/=d; vec3 n=nrm(vW.xz,d);
          vec3 r=reflect(-v,n); r.y=abs(r.y); float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.);
          vec3 deep=vec3(.035,.13,.16), sk=skyc(r);
          vec3 c=mix(deep*(uSky*.9+uSunCol*.25), sk, clamp(fr*1.05,0.,1.));
          float sp=pow(max(dot(r,uSun),0.),220.); c+=uSunCol*vec3(1.,.85,.6)*sp*7.;
          c+=uSunCol*pow(max(dot(r,uSun),0.),14.)*.18;
          gl_FragColor=vec4(atmo(c,vW),1.);${OUT}}` }));
    m.frustumCulled = false; m.renderOrder = -1; return m;
  })();
  scene.add(sea);

  // ---------- ışık (elle yapılmış modeller için) ----------
  const sunL = new THREE.DirectionalLight(new THREE.Color(1, .74, .5), 2.4); sunL.position.copy(sunDir).multiplyScalar(100);
  const hemi = new THREE.HemisphereLight(new THREE.Color(.62, .6, .8), new THREE.Color(.42, .34, .28), 1.1);
  scene.add(sunL, sunL.target, hemi); scene.fog = new THREE.FogExp2(U.uFog.value.clone(), 1 / 24000);

  // ---------- veriler ----------
  let ready = false, meta = null;
  const tl = new THREE.TextureLoader();
  const tex = url => new Promise((res, rej) => tl.load(url, t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); res(t); }, undefined, rej));
  const gunzip = async r => { const b = await r.arrayBuffer(), u = new Uint8Array(b, 0, 2);       // sunucu zaten açtıysa tekrar açma
    if (u[0] !== 0x1f || u[1] !== 0x8b) return b; if (!('DecompressionStream' in window)) throw new Error('gzip yok');
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  let prog = 0; const progress = () => prog;
  const loaded = Promise.all([
    fetch('data/kent.json').then(r => r.json()),
    fetch('data/kent.bin.gz').then(gunzip).then(b => (prog += .5, b)),
    tex(phone ? 'img/kent-yakin-k.webp' : 'img/kent-yakin.webp').then(t => (prog += .3, t)),
    tex('img/kent-uzak.webp').then(t => (prog += .15, t)),
  ]).then(([m, buf, tN, tF]) => { meta = m; build(m, buf, tN, tF); renderer.compile(scene, camera); ready = true; prog = 1; })
    .catch(e => { console.warn('kent', e); prog = 1; });

  let ground = () => 0;
  const SP = new THREE.Vector3(), SD = new THREE.Vector2();
  function build(m, buf, tN, tF) {
    const arr = i => { const [o, n, t] = m.lay[i]; const C = t === 'int16' ? Int16Array : t === 'uint16' ? Uint16Array : Uint8Array; return new C(buf, o, n); };
    const hN = arr(0), hF = arr(1);
    const N = m.near, F = m.far;
    const hNear = (gx, gz) => hN[gz * N.g[0] + gx] / 10;
    ground = (x, z) => {
      const fx = clamp((x - N.x0) / (N.x1 - N.x0)) * (N.g[0] - 1), fz = clamp((z - N.z0) / (N.z1 - N.z0)) * (N.g[1] - 1);
      const i = Math.min(N.g[0] - 2, Math.floor(fx)), j = Math.min(N.g[1] - 2, Math.floor(fz)), u = fx - i, v = fz - j;
      return lerp(lerp(hNear(i, j), hNear(i + 1, j), u), lerp(hNear(i, j + 1), hNear(i + 1, j + 1), u), v);
    };
    // arazi ağları
    const terr = (G, H, tx, lowerInside, step) => {
      const gx = Math.ceil(G.g[0] / step), gz = Math.ceil(G.g[1] / step), pos = new Float32Array(gx * gz * 3), idx = [];
      for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) {
        const si = Math.min(G.g[0] - 1, i * step), sj = Math.min(G.g[1] - 1, j * step), k = (j * gx + i) * 3;
        const x = lerp(G.x0, G.x1, si / (G.g[0] - 1)), z = lerp(G.z0, G.z1, sj / (G.g[1] - 1));
        let y = H(si, sj);
        if (lowerInside) { const m2 = 400; if (x > N.x0 + m2 && x < N.x1 - m2 && z > N.z0 + m2 && z < N.z1 - m2) y -= 80; }
        pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      }
      for (let j = 0; j < gz - 1; j++) for (let i = 0; i < gx - 1; i++) { const a = j * gx + i, b = a + 1, c = a + gx, d = c + 1; idx.push(a, c, b, b, c, d); }
      // kenar eteği (çatlak görünmesin)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uT: { value: tx }, uB: { value: new THREE.Vector4(G.x0, G.z0, G.x1, G.z1) } },
        vertexShader: `${COMMON} uniform vec4 uB; varying vec3 vW,vN; varying vec2 vUv; void main(){ vec3 w=position; vW=w; vN=normal; vUv=(w.xz-uB.xy)/(uB.zw-uB.xy); w.y-=curv(w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `${COMMON} uniform sampler2D uT; varying vec3 vW,vN; varying vec2 vUv; void main(){
          vec3 a=texture2D(uT,vUv).rgb; float d=length(vW-cameraPosition);
          float k=1.-smoothstep(150.,1600.,d); a*=1.+(vn(vW.xz*.35)-.5)*.22*k+(vn(vW.xz*.05)-.5)*.12;
          // yakın plan ayrıntı: yeşilde çim, gride taş döşeme (Konak Meydanı → kıyı)
          float kn=(1.-smoothstep(40.,420.,d))*(1.-smoothstep(1200.,2200.,length(vW.xz))), gr=clamp((a.g-(a.r+a.b)*.5)*6.,0.,1.);
          vec2 tp=fract(vW.xz/vec2(1.6,.8)+vec2(step(.5,fract(vW.z/1.6))*.5,0.)); float jn=max(step(tp.x,.04),step(tp.y,.06));
          vec3 pave=mix(vec3(.78,.74,.68),vec3(.66,.62,.57),vn(vW.xz*1.7))*(1.-jn*.22);
          vec3 lawn=vec3(.33,.45,.2)*(.75+.5*vn(vW.xz*3.1))*(.85+.3*vn(vW.xz*.4));
          float grey=1.-clamp(abs(a.r-a.b)*5.,0.,1.);
          a=mix(a,mix(mix(a,pave,grey*.75),lawn,gr),kn);
          vec3 c=lit(a,normalize(vN)); gl_FragColor=vec4(atmo(c,vW),1.);${OUT}}` });
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; return mesh;
    };
    scene.add(terr(F, (i, j) => hF[j * F.g[0] + i], tF, true, 1));
    scene.add(terr(N, hNear, tN, false, phone ? 2 : 1));

    // binalar: gerçek ayak izlerinden yönlü kutular, 2 km'lik parçalar halinde
    const bx = arr(2), bz = arr(3), bhw = arr(4), bhd = arr(5), bh = arr(6), by = arr(7), ba = arr(8), bs = arr(9);
    const nb = Math.min(m.nb, phone ? 60000 : m.nb);
    const box = new THREE.BoxGeometry(2, 1, 2); box.translate(0, .5, 0);
    { const p = box.attributes.position, n = box.attributes.normal, keep = []; const ix = box.index.array;
      for (let i = 0; i < ix.length; i += 3) if (n.getY(ix[i]) > -.5) keep.push(ix[i], ix[i + 1], ix[i + 2]); box.setIndex(keep); }
    const bmat = new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: `${COMMON} attribute vec4 iP; attribute vec4 iS; varying vec3 vW,vL,vNl,vN; varying float vR,vH;
        void main(){ vec3 l=position*vec3(iS.x,iS.z,iS.y); float c=cos(iP.w),s=sin(iP.w);
          vec3 w=vec3(l.x*c-l.z*s, l.y, l.x*s+l.z*c)+iP.xyz; vL=l; vNl=normal; vN=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);
          vW=w; vR=iS.w; vH=iS.z; w.y-=curv(w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `${COMMON} uniform float uLit; varying vec3 vW,vL,vNl,vN; varying float vR,vH;
        void main(){ float st=floor(vR); float r=fract(vR); float d=length(vW-cameraPosition);
          vec3 wall=st<.5?vec3(.74,.70,.64):st<1.5?vec3(.84,.76,.64):st<2.5?vec3(.9,.88,.84):vec3(.6,.61,.6);
          wall*=.86+r*.26; wall=mix(wall,wall*vec3(1.05,.95,.9),step(.7,fract(r*7.)));
          vec3 roof=st<.5?vec3(.5,.48,.46):st<1.5?vec3(.62,.29,.2):st<2.5?vec3(.82,.8,.76):vec3(.56,.58,.59);
          vec3 col; vec3 em=vec3(0.);
          if(vNl.y>.5){ col=roof*(.85+vn(vW.xz*.7)*.3); if(st<.5||st>1.5){ float tk=step(.8,vn(vW.xz*.9+r*9.)); col=mix(col,vec3(.3,.32,.34),tk*.6); } }
          else { float u=abs(vNl.x)>.5?vL.z:vL.x; float y=vL.y; float fy=fract(y/3.), fx=fract(u/3.4);
            float k=1.-smoothstep(700.,2600.,d);
            float win=step(.3,fy)*step(fy,.78)*step(.2,fx)*step(fx,.8)*step(2.6,y)*step(y,vH-1.);
            float bal=step(fy,.09)*step(2.6,y);
            vec3 glass=vec3(.16,.18,.22);
            col=mix(wall,glass,win*k); col=mix(col,wall*.62,bal*k*.8); col=mix(col,mix(wall,glass,.3),1.-k);
            col*=mix(.55,1.,smoothstep(0.,4.,y));
            float on=step(h1(floor(vec2(u/3.4,y/3.)+r*91.)),uLit*.55)*win*k; em=vec3(1.,.72,.42)*on*.9; }
          vec3 c=lit(col,normalize(vN))+em; gl_FragColor=vec4(atmo(c,vW),1.);${OUT}}` });
    const CH = 2000, chunks = new Map();
    for (let i = 0; i < nb; i++) { const key = Math.floor(bx[i] / CH) + ',' + Math.floor(bz[i] / CH); if (!chunks.has(key)) chunks.set(key, []); chunks.get(key).push(i); }
    for (const list of chunks.values()) {
      const g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal;
      const P = new Float32Array(list.length * 4), S = new Float32Array(list.length * 4); let cx = 0, cz = 0;
      list.forEach((i, k) => {
        let h = bh[i] / 10, st = bs[i];
        if (Math.hypot(bx[i] - 112, bz[i] - 23) < 6) { st = 1; h = 19; }                 // Hükümet Konağı: kiremit çatı
        if (Math.hypot(bx[i], bz[i]) < 14) h = 0;                                         // Saat Kulesi'nin yerinde elle yapılmış model var
        P.set([bx[i], by[i] / 10 - .5, bz[i], ba[i] / 255 * Math.PI], k * 4); S.set([bhw[i] / 10, bhd[i] / 10, h + .5, st + ((i * 0.618034) % 1) * .999], k * 4); cx += bx[i]; cz += bz[i];
      });
      g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = list.length;
      cx /= list.length; cz /= list.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, ground(cx, cz) + 60, cz), CH * .75 + 260);
      scene.add(new THREE.Mesh(g, bmat));
    }

    // Belkahve heykelinin yeri: geçitten İzmir'e doğru sırtın en yüksek noktası (manzara açılsın)
    { const d = new THREE.Vector2(-m.bel.x, -m.bel.z).normalize(); let best = -1e9;
      for (let k = 180; k <= 380; k += 10) { const x = m.bel.x + d.x * k, z = m.bel.z + d.y * k, y = ground(x, z); if (y > best) { best = y; SP.set(x, y, z); } }
      SD.copy(d); }
    // ağaçlar: orman örtüsünden çam kümeleri
    const tx = arr(10), tz = arr(11), ty = arr(12), nt = phone ? Math.min(m.nt, 22000) : m.nt;
    const cone = new THREE.ConeGeometry(1, 1, 6, 1, true); cone.translate(0, .5, 0);
    const tg = new THREE.InstancedBufferGeometry(); tg.index = cone.index; tg.attributes.position = cone.attributes.position; tg.attributes.normal = cone.attributes.normal;
    const TP = new Float32Array(nt * 4); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < nt; i++) { const k = i * Math.floor(m.nt / nt); const ax = tx[k] + (rnd() - .5) * 8, az = tz[k] + (rnd() - .5) * 8, near = Math.hypot(ax - SP.x, az - SP.z) < 140; TP.set([ax, ty[k] / 10 - .6, az, near ? 0 : 5 + rnd() * 6], i * 4); }
    tg.setAttribute('iP', new THREE.InstancedBufferAttribute(TP, 4)); tg.instanceCount = nt;
    const tmat = new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: `${COMMON} attribute vec4 iP; varying vec3 vW,vN; varying float vR; void main(){ vec3 w=position*vec3(iP.w*.42,iP.w,iP.w*.42)+iP.xyz; vW=w; vN=normalize(normal+vec3(0.,.4,0.)); vR=fract(iP.x*.137+iP.z*.71); w.y-=curv(w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `${COMMON} varying vec3 vW,vN; varying float vR; void main(){ vec3 a=mix(vec3(.12,.17,.08),vec3(.2,.24,.12),vR)*(.8+vn(vW.xz*2.+vW.y)*.4); gl_FragColor=vec4(atmo(lit(a,normalize(vN)),vW),1.);${OUT}}` });
    const trees = new THREE.Mesh(tg, tmat); trees.frustumCulled = false; scene.add(trees);

    landmarks(m);
  }

  // ---------- elle yapılmış yerler: Belkahve heykeli + bayraklar, Konak Meydanı, Saat Kulesi, Konak Camii ----------
  const stone = new THREE.MeshStandardMaterial({ color: new THREE.Color('#d8b98c'), roughness: .85 });
  const stoneD = new THREE.MeshStandardMaterial({ color: new THREE.Color('#b8946a'), roughness: .9 });
  const lead = new THREE.MeshStandardMaterial({ color: new THREE.Color('#7b8a90'), roughness: .5, metalness: .4 });
  const white = new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: .6 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: .7 });
  const bronze = new THREE.MeshStandardMaterial({ color: new THREE.Color('#6a5136'), roughness: .5, metalness: .55 });
  const grass = new THREE.MeshStandardMaterial({ color: new THREE.Color('#5f7d3c'), roughness: 1 });
  const palmM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#4f6a2e'), roughness: .8, side: THREE.DoubleSide });
  const trunkM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#7a6650'), roughness: 1 });
  const tileM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#3f8f9a'), roughness: .35, metalness: .1 });
  const M = (geo, mat, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); (p || scene).add(o); return o; };

  function palm(p, x, z, h) {
    const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
    const tr = M(new THREE.CylinderGeometry(.22, .34, h, 7), trunkM, 0, h / 2, 0, g); tr.rotation.z = .04;
    const fr = new THREE.PlaneGeometry(4.2, .7, 6, 1); fr.translate(2.1, 0, 0); { const p2 = fr.attributes.position; for (let i = 0; i < p2.count; i++) { const u = p2.getX(i) / 4.2; p2.setY(i, p2.getY(i) * (1 - u * .7) - u * u * 1.6); } fr.computeVertexNormals(); }
    for (let i = 0; i < 12; i++) { const f = M(fr, palmM, 0, h, 0, g); f.rotation.set(0, i / 12 * Math.PI * 2 + (i % 2) * .2, .25 + (i % 3) * .15); }
    return g;
  }

  function landmarks(m) {
    // --- Konak Meydanı: açık taş zemin, kuleye doğru ışın çizgileri ---
    const g0 = ground(0, 0) + .12, K = new THREE.Group(); K.position.y = g0; scene.add(K);
    const plaza = M(new THREE.CircleGeometry(95, 96), new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: `${COMMON} varying vec3 vW; varying vec2 vP; void main(){ vP=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON} varying vec3 vW; varying vec2 vP; void main(){ float r=length(vP), a=atan(vP.y,vP.x);
        vec3 c=vec3(.78,.74,.67)*(.9+vn(vP*1.3)*.15);
        float ln=1.-smoothstep(.0,.06*r/40.+.02, abs(fract(a/6.2832*24.)-.5)*6.2832/24.*r); c=mix(c,vec3(.52,.5,.48),ln*step(17.,r)*.75);
        c=mix(c,vec3(.6,.58,.55),(1.-smoothstep(.0,.25,abs(r-17.)))*.8);
        float edge=smoothstep(80.,95.,r); gl_FragColor=vec4(atmo(lit(c,vec3(0,1,0)),vW),1.-edge);${OUT}}`, transparent: true, depthWrite: false }), 0, .02, 0, K);
    plaza.rotation.x = -Math.PI / 2; plaza.renderOrder = 1;
    // çim halkası (4 yoldan bölünmüş) + yuvarlak platform
    for (let q = 0; q < 4; q++) { const r = M(new THREE.RingGeometry(11.5, 16.5, 24, 1, q * Math.PI / 2 + .16, Math.PI / 2 - .32), grass, 0, .08, 0, K); r.rotation.x = -Math.PI / 2; }
    M(new THREE.CylinderGeometry(11.2, 11.6, .35, 48), stoneD, 0, .17, 0, K); M(new THREE.CylinderGeometry(10.4, 10.8, .3, 48), stone, 0, .45, 0, K);
    [[.7, 14], [2.3, 14], [3.9, 14], [5.5, 14]].forEach(([a, r]) => palm(K, Math.cos(a) * r, Math.sin(a) * r, 8 + (a * 3 % 2)));

    // Konak kıyısı boyunca palmiye sırası (kıyı çizgisi yükseklik verisinden bulunur)
    for (let z = -330; z <= 150; z += 30) { let xc = null; for (let x = -40; x > -700; x -= 4) if (ground(x, z) < .3) { xc = x; break; }
      if (xc === null) continue; for (const o of [9, 17]) { const px = xc + o + (z % 7), pz = z + o * .4; if (Math.hypot(px, pz) < 30) continue;
        const g = palm(scene, px, pz, 8 + ((z * 13 + o) % 5 + 5) % 5 * .6); g.position.y = ground(px, pz); g.rotation.y = z * .37 + o; } }

    // --- Saat Kulesi (1901, 25 m, sekizgen, dört şadırvan) ---
    const T = new THREE.Group(); T.position.y = .6; K.add(T);
    const oct = (r0, r1, h, y, mat = stone) => { const o = M(new THREE.CylinderGeometry(r1, r0, h, 8), mat, 0, y + h / 2, 0, T); o.rotation.y = Math.PI / 8; return o; };
    // zemin kat: at nalı kemerli sekizgen gövde
    oct(3.3, 3.3, 6.2, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, arch = M(new THREE.BoxGeometry(1.5, 3.4, .25), dark, Math.cos(a) * 3.12, 2.4, Math.sin(a) * 3.12, T); arch.rotation.y = -a + Math.PI / 2;
      const top = M(new THREE.CircleGeometry(.75, 16, 0, Math.PI), dark, Math.cos(a) * 3.31, 4.1, Math.sin(a) * 3.31, T); top.rotation.y = -a + Math.PI / 2;
      const col = M(new THREE.CylinderGeometry(.16, .18, 6.2, 8), stoneD, Math.cos(a - Math.PI / 8) * 3.45, 3.1, Math.sin(a - Math.PI / 8) * 3.45, T); }
    // dört şadırvan kanadı (artı biçimi)
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a) * 4.6, z = Math.sin(a) * 4.6;
      const w = M(new THREE.BoxGeometry(2.6, 2.4, 2.6), stone, x, 1.2, z, T); w.rotation.y = a;
      M(new THREE.SphereGeometry(1.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lead, x, 2.4, z, T);
      M(new THREE.CylinderGeometry(.06, .06, .7, 6), lead, x, 3.7, z, T);
      const bas = M(new THREE.CylinderGeometry(1.5, 1.4, .55, 20), stoneD, Math.cos(a) * 6.3, .27, Math.sin(a) * 6.3, T); }
    // balkon + parmaklık
    oct(4.1, 4.1, .35, 6.2, stoneD); oct(4.0, 4.0, .9, 6.55, stone);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; M(new THREE.CylinderGeometry(.07, .07, .8, 5), stoneD, Math.cos(a) * 3.9, 7.4, Math.sin(a) * 3.9, T); }
    oct(4.0, 4.0, .14, 7.8, stoneD);
    // gövde: oymalı ince sekizgen
    oct(2.35, 2.2, 8.6, 7.5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const w = M(new THREE.BoxGeometry(.42, 1.6, .1), dark, Math.cos(a) * 2.25, 11.6, Math.sin(a) * 2.25, T); w.rotation.y = -a + Math.PI / 2;
      const r = M(new THREE.BoxGeometry(.16, 8.6, .16), stoneD, Math.cos(a - Math.PI / 8) * 2.38, 11.8, Math.sin(a - Math.PI / 8) * 2.38, T); }
    for (const y of [9.2, 13.8]) oct(2.45, 2.45, .28, y, stoneD);
    // saat katı: dört kadran (K, D, G, B)
    oct(2.7, 2.7, 3.2, 16.1); oct(3.0, 3.0, .35, 19.3, stoneD);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, f = M(new THREE.CircleGeometry(.78, 28), white, Math.cos(a) * 2.62, 17.7, Math.sin(a) * 2.62, T); f.rotation.y = -a + Math.PI / 2;
      const rim = M(new THREE.TorusGeometry(.8, .07, 6, 28), stoneD, Math.cos(a) * 2.6, 17.7, Math.sin(a) * 2.6, T); rim.rotation.y = -a + Math.PI / 2;
      const hh = M(new THREE.BoxGeometry(.06, .5, .03), dark, Math.cos(a) * 2.66, 17.85, Math.sin(a) * 2.66, T); hh.rotation.y = -a + Math.PI / 2; hh.rotation.z = .5;
      const mm = M(new THREE.BoxGeometry(.05, .66, .03), dark, Math.cos(a) * 2.67, 17.6, Math.sin(a) * 2.67, T); mm.rotation.y = -a + Math.PI / 2; mm.rotation.z = -1.9; }
    // fener: 8 ince sütun, kubbe, alem
    oct(2.1, 2.1, .3, 19.65, stoneD);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; M(new THREE.CylinderGeometry(.1, .1, 2.2, 6), stone, Math.cos(a) * 1.6, 21.05, Math.sin(a) * 1.6, T); }
    M(new THREE.CylinderGeometry(.9, .9, 2.0, 12), dark, 0, 21.0, 0, T);
    oct(2.0, 2.0, .35, 22.1, stoneD);
    M(new THREE.SphereGeometry(1.35, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead, 0, 22.45, 0, T);
    M(new THREE.CylinderGeometry(.05, .09, 1.6, 6), lead, 0, 24.4, 0, T); M(new THREE.SphereGeometry(.18, 10, 8), lead, 0, 24.3, 0, T);

    // --- Konak Camii (Yalı Camii): küçük, sekizgen, çini kaplı, tek minare ---
    const Y = new THREE.Group(); Y.position.set(53, ground(53, -19) + .1, -19); scene.add(Y);
    const yo = (r, h, y, mat) => { const o = M(new THREE.CylinderGeometry(r, r, h, 8), mat, 0, y + h / 2, 0, Y); o.rotation.y = Math.PI / 8; };
    yo(5.4, 6.4, 0, tileM); yo(5.7, .4, 6.4, white); yo(4.2, 1.6, 6.8, tileM);
    M(new THREE.SphereGeometry(4.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead, 0, 8.4, 0, Y);
    M(new THREE.CylinderGeometry(.85, .95, 19, 12), white, 6.4, 9.5, -2, Y); M(new THREE.CylinderGeometry(1.25, 1.25, .5, 12), white, 6.4, 15.5, -2, Y);
    M(new THREE.ConeGeometry(.95, 4, 12), lead, 6.4, 21, -2, Y);

    // --- Belkahve: 16 m bronz heykel (1991), bayraklar ---
    const dir = SD, gx = SP.x, gz = SP.z, gB = SP.y;
    const S = new THREE.Group(); S.position.set(gx, gB, gz); S.rotation.y = Math.atan2(-dir.y, dir.x) - Math.PI / 2; scene.add(S);
    // kaide
    M(new THREE.BoxGeometry(9, 1, 9), stoneD, 0, .5, 0, S); M(new THREE.BoxGeometry(6, 5, 6), stone, 0, 3.5, 0, S); M(new THREE.BoxGeometry(6.6, .5, 6.6), stoneD, 0, 6.2, 0, S);
    // figür (geriden siluet): mareşal üniforması, uzun palto, sağ el alında İzmir'e bakıyor
    const F = new THREE.Group(); F.position.y = 6.45; S.add(F);
    // yerel eksenler: +x heykelin sağı, -z baktığı yön (İzmir), y yukarı
    const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B2 = new THREE.Vector3(...b), d = B2.clone().sub(A), L = d.length();
      const o = M(new THREE.CylinderGeometry(r1, r0, L, 10), bronze, 0, 0, 0, F); o.position.copy(A).addScaledVector(d, .5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); M(new THREE.SphereGeometry(r1 * 1.05, 10, 8), bronze, ...b, F); return o; };
    const coat = M(new THREE.LatheGeometry([[0, 0], [1.9, 0], [2.0, .5], [1.75, 3.2], [1.45, 6.0], [1.4, 7.6], [1.5, 8.6], [0, 8.6]].map(([x, y]) => new THREE.Vector2(x, y)), 22), bronze, 0, 1.4, 0, F);
    coat.scale.set(1, 1, .78);                                                                  // uzun mareşal paltosu
    M(new THREE.BoxGeometry(.7, 1.4, .9), bronze, -.62, .7, -.1, F); M(new THREE.BoxGeometry(.7, 1.4, .9), bronze, .62, .7, .05, F);   // çizmeler
    M(new THREE.CylinderGeometry(1.5, 1.4, 2.6, 18), bronze, 0, 10.6, 0, F).scale.set(1, 1, .8);   // gövde
    const sh = M(new THREE.SphereGeometry(1, 18, 12), bronze, 0, 11.9, 0, F); sh.scale.set(1.62, .72, 1.05);   // omuzlar
    M(new THREE.CylinderGeometry(.42, .52, .8, 10), bronze, 0, 12.6, 0, F);                    // boyun
    M(new THREE.SphereGeometry(.8, 16, 12), bronze, 0, 13.5, -.05, F);                          // baş
    M(new THREE.CylinderGeometry(.9, .82, .95, 18), bronze, 0, 14.35, -.02, F);                 // kalpak
    // sağ el alında, gözlerini güneşten koruyup İzmir'e bakıyor; dirsek yana açık
    limb([1.4, 12.0, 0], [2.55, 12.35, -1.1], .46, .4); limb([2.55, 12.35, -1.1], [.5, 13.75, -.95], .4, .32);
    M(new THREE.BoxGeometry(.9, .22, .55), bronze, .35, 13.85, -.9, F);                        // el siperi
    limb([-1.4, 12.0, 0], [-1.6, 9.5, .15], .46, .4); limb([-1.6, 9.5, .15], [-1.45, 7.3, -.25], .4, .32);
    // bayraklar
    const fc = document.createElement('canvas'); fc.width = 300; fc.height = 200; const x = fc.getContext('2d');
    x.fillStyle = '#e30a17'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#fff'; x.beginPath(); x.arc(108, 100, 50, 0, 7); x.fill(); x.fillStyle = '#e30a17'; x.beginPath(); x.arc(121, 100, 40, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 25, a = i / 10 * Math.PI * 2 - Math.PI / 2; x.lineTo(176 + Math.cos(a) * r * .95 + 6, 100 + Math.sin(a) * r); } x.fill();
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
    const fmat = new THREE.ShaderMaterial({ uniforms: { ...U, uF: { value: ft } }, side: THREE.DoubleSide,
      vertexShader: `${COMMON} varying vec2 vU; varying float vS; void main(){ vU=uv; vec3 p=position; float u=uv.x; float w=sin(u*7.-uTime*5.)*.45*u+sin(u*13.-uTime*7.3)*.12*u; p.z+=w; vS=cos(u*7.-uTime*5.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `${COMMON} uniform sampler2D uF; varying vec2 vU; varying float vS; void main(){ vec3 c=texture2D(uF,vU).rgb; c*=uSunCol*.9*(.75+.25*vS)+uSky*.35; gl_FragColor=vec4(c,1.);${OUT}}` });
    for (const sd of [-1, 1]) { const px = sd * 11, pz = 4;
      M(new THREE.CylinderGeometry(.09, .12, 15, 8), white, px, 7.5, pz, S);
      const fg = new THREE.PlaneGeometry(4.5, 3, 16, 1); fg.translate(2.25, 0, 0); const f = M(fg, fmat, px, 13.4, pz, S); f.rotation.y = Math.PI * .85; }
    // kameranın başlangıcı
    setStart();
  }

  // ---------- uçuş yolu ----------
  const start = new THREE.Vector3(), startL = new THREE.Vector3();
  // açılış kadrajı: Atatürk'ün arkasından, onun baktığı yöne (İzmir'e) bakıyoruz; heykel ekranın sol üçte birinde
  function setStart() {
    if (!SD.lengthSq()) return;
    const hf = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), a = Math.atan(Math.tan(hf) * .5), D = camera.aspect < .8 ? 52 : 62;
    const rx = -SD.y, rz = SD.x;                                    // bakış yönüne göre sağ
    const o = -D * Math.tan(a), cx = SP.x - SD.x * D + rx * o, cz = SP.z - SD.y * D + rz * o;   // kamera solda, heykel sağ üçte birde (yazı solda)
    start.set(cx, Math.max(ground(cx, cz) + 3, SP.y + 13.5), cz);
    startL.set(cx + SD.x * 3000, SP.y - 95, cz + SD.y * 3000);
    buildPath(SP.y);
  }
  let PC = null, LC = null;
  const MK = [0, .1, .45, .78, 1.0, 1.2, 1.31, 1.42, 1.5];          // m değerleri → yol noktası
  function buildPath(gB) {
    const g = (x, z) => ground(x, z);
    const pts = [
      start.clone(),
      new THREE.Vector3(start.x - 260, gB + 120, start.z + 70),
      new THREE.Vector3(11200, 560, -2650),
      new THREE.Vector3(5600, 400, -1350),
      new THREE.Vector3(1900, 175, -380),
      new THREE.Vector3(430, 62, -70),
      new THREE.Vector3(36, 20 + g(36, -26), -26),
      new THREE.Vector3(-115, 12, -34),
      new THREE.Vector3(-300, -1, -78),
    ];
    const looks = [
      startL.clone(),
      new THREE.Vector3(0, 120, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-400, 0, 100),
      new THREE.Vector3(0, 10, 0),
      new THREE.Vector3(0, 17, 0),
      new THREE.Vector3(-10, 17, 8),
      new THREE.Vector3(-700, -6, -110),
      new THREE.Vector3(-800, -30, -150),
    ];
    PC = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5); LC = new THREE.CatmullRomCurve3(looks, false, 'centripetal', .5);
  }
  const P = new THREE.Vector3(), L = new THREE.Vector3();
  function segU(m) { let i = 0; while (i < MK.length - 2 && m > MK[i + 1]) i++; const f = clamp((m - MK[i]) / (MK[i + 1] - MK[i])); return (i + f) / (MK.length - 1); }
  const dbg = { cam: null, SP, SD };
  function place(m, t, px, py) {
    if (!PC) return;
    if (dbg.cam) { camera.position.set(...dbg.cam[0]); camera.lookAt(...dbg.cam[1]); camera.near = 2; camera.updateProjectionMatrix(); return; }
    const u = segU(clamp(m, 0, 1.5)); PC.getPoint(u, P); LC.getPoint(u, L);
    const idle = 1 - ss(0, .12, m);
    P.x += Math.sin(t * .21) * 2.2 * idle; P.y += Math.sin(t * .33) * 1.2 * idle;
    camera.position.copy(P); camera.position.x += px * 6 * (1 - ss(1.2, 1.3, m)); camera.position.y -= py * 3;
    camera.lookAt(L.x + px * 40, L.y - py * 20, L.z);
    const alt = Math.max(2, P.y - ground(P.x, P.z));
    camera.near = clamp(alt * .25, .5, 6); camera.far = 400000; camera.updateProjectionMatrix();
    U.uLit.value = .35;
  }
  function render(m, t, px = 0, py = 0) { U.uTime.value = t; place(m, t, px, py); sky.position.copy(camera.position); renderer.setClearColor(U.uHor.value); renderer.render(scene, camera); }

  // bulut / köpük geçişi (her iki sahnenin üstüne çizilir)
  const cS = new THREE.Scene(), cC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const CU = { uA: { value: 0 }, uT: { value: 0 }, uZ: { value: 0 }, uAsp: { value: 1 }, uK: { value: 0 } };
  cS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: CU, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `uniform float uA,uT,uZ,uAsp,uK; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
      void main(){ vec2 p=(vU-.5)*vec2(uAsp,1.); float r=length(p); p/=(.6+uZ*1.6);
        float d=fb(p*2.4+vec2(uT*.03,0.))*.75+fb(p*6.+vec2(0.,uT*.05))*.25;
        float cov=uA*1.25-.25+r*.5*(1.-uA);
        float a=smoothstep(1.-cov,1.-cov+.22,d+r*.15);
        vec3 c=mix(vec3(1.,.83,.72),vec3(1.,.96,.9),smoothstep(.3,.8,d)); c=mix(c,vec3(.98,.7,.6),smoothstep(.5,0.,d)*.4); c=mix(c,mix(vec3(.55,.82,.86),vec3(.93,.99,1.),smoothstep(.35,.75,d)),uK);
        gl_FragColor=vec4(c,a*clamp(uA*1.6,0.,1.));${OUT}}` })));
  function clouds(a, z, t, k = 0) { if (a <= .002) return; CU.uA.value = a; CU.uK.value = k; CU.uZ.value = z; CU.uT.value = t; renderer.autoClear = false; renderer.render(cS, cC); renderer.autoClear = true; }
  function resize(w, h) { camera.aspect = w / h; camera.fov = w / h < .8 ? 64 : 50; camera.updateProjectionMatrix(); if (PC) setStart(); CU.uAsp.value = w / h; }
  const PR = new THREE.Vector3();
  function project(x = 0, y = 18, z = 0) { PR.set(x, y, z).project(camera); return { x: (PR.x * .5 + .5) * innerWidth, y: (-PR.y * .5 + .5) * innerHeight, front: PR.z < 1 }; }
  return { scene, camera, render, clouds, project, resize, loaded, progress, dbg, get ready() { return ready; } };
}
