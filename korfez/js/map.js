// Türkiye → İzmir: tepeden harita. Kıyılar ve şehir alanları Natural Earth (kamu malı) verisinden.
// Birim km, (0,0) = Kordon. Kaydırma m: 0 Türkiye · 1 İzmir Körfezi tepeden · 1.5 bulutların içi (sonra 3D Kordon).
import * as THREE from '../../js/three.module.min.js';

const OB = { x0: -1319.4, x1: 2168.9, z0: -1059.3, z1: 1042.6 };   // genel harita sınırı (lon 12–52, lat 29–48)
const DB = { x0: -90, x1: 90, z0: -90, z1: 90 };                     // İzmir yakın planı
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function paint(data, b, w, h, detail) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  const sx = w / (b.x1 - b.x0), sz = h / (b.z1 - b.z0), X = v => (v - b.x0) * sx, Z = v => (v - b.z0) * sz;
  const path = polys => { x.beginPath(); for (const p of polys) for (const r of p) { x.moveTo(X(r[0]), Z(r[1])); for (let i = 2; i < r.length; i += 2) x.lineTo(X(r[i]), Z(r[i + 1])); x.closePath(); } };
  // deniz: derin → kıyıda sığ, açık turkuaz hale
  x.fillStyle = '#17566a'; x.fillRect(0, 0, w, h);
  const all = data.tr.concat(data.land);
  x.save(); x.filter = `blur(${detail ? 18 : 10}px)`; path(all); x.fillStyle = '#2f8f98'; x.fill('evenodd'); x.restore();
  x.save(); x.filter = `blur(${detail ? 5 : 3}px)`; path(all); x.fillStyle = '#4fa3a4'; x.fill('evenodd'); x.restore();
  // komşu karalar: tozlu leylak · Türkiye: krem
  const cen = p => { const r = p[0]; let cx = 0, cz = 0; for (let i = 0; i < r.length; i += 2) { cx += r[i]; cz += r[i + 1]; } return Math.hypot(cx / (r.length / 2), cz / (r.length / 2)); };
  path(data.land.filter(p => cen(p) > 55)); x.fillStyle = '#7a5866'; x.fill('evenodd');
  path(data.tr.concat(data.land.filter(p => cen(p) <= 55))); x.fillStyle = '#f2e4cc'; x.fill('evenodd');
  // karada hafif doku (temsilî, rölyef değil)
  x.save(); path(all); x.clip('evenodd');
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (detail ? 2500 : 9000); i++) { const px = rnd() * w, pz = rnd() * h, r = (detail ? 6 : 6) + rnd() * (detail ? 22 : 26);
    x.fillStyle = rnd() < .5 ? 'rgba(120,70,60,.018)' : 'rgba(255,250,235,.03)'; x.beginPath(); x.ellipse(px, pz, r, r * .6, rnd() * 3, 0, 6.3); x.fill(); }
  // şehirler: sıcak ışık; İzmir pembe
  const izm = p => { const r = p[0]; let cx = 0, cz = 0; for (let i = 0; i < r.length; i += 2) { cx += r[i]; cz += r[i + 1]; } cx /= r.length / 2; cz /= r.length / 2; return Math.hypot(cx, cz) < 45; };
  x.save(); x.filter = `blur(${detail ? 3 : 1.5}px)`;
  path(data.urb.filter(p => !izm(p))); x.fillStyle = 'rgba(214,140,108,.55)'; x.fill();
  path(data.urb.filter(izm)); x.fillStyle = 'rgba(238,118,128,.42)'; x.fill();
  x.restore(); x.restore();
  // kıyı çizgisi
  path(all); x.strokeStyle = 'rgba(14,47,56,.55)'; x.lineWidth = detail ? 2.2 : 1.3; x.stroke();
  // yazılar
  const label = (t, lx, lz, km, font, col, sp) => { x.font = font.replace('%', Math.round(km * sz) + 'px'); x.fillStyle = col; x.textBaseline = 'middle';
    const ws = [...t].map(c => x.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) + sp * km * sz * (t.length - 1); let cx = X(lx) - tw / 2;
    [...t].forEach((c, i) => { x.fillText(c, cx, Z(lz)); cx += ws[i] + sp * km * sz; }); };
  if (!detail) {
    label('TÜRKİYE', 700, -40, 130, '900 % Shoulders', 'rgba(14,47,56,.16)', .28);
    label('Ege Denizi', -150, -110, 34, 'italic 400 % Serif4', 'rgba(200,236,232,.55)', .04);
    label('Akdeniz', 380, 330, 40, 'italic 400 % Serif4', 'rgba(200,236,232,.5)', .04);
    label('Karadeniz', 640, -500, 44, 'italic 400 % Serif4', 'rgba(200,236,232,.5)', .04);
  } else label('İzmir Körfezi', -22, -12, 3.2, 'italic 400 % Serif4', 'rgba(220,244,240,.75)', .03);
  return cv;
}

export function createMap(renderer, { phone = false } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .5, 30000);
  const U = { uO: { value: null }, uD: { value: null }, uOB: { value: new THREE.Vector4(OB.x0, OB.z0, OB.x1, OB.z1) }, uDB: { value: new THREE.Vector4(DB.x0, DB.z0, DB.x1, DB.z1) },
    uC: { value: new THREE.Vector2() }, uHaze: { value: .0004 }, uTime: { value: 0 }, uSun: { value: new THREE.Vector3(-.85, .2, -.35).normalize() },
    uHor: { value: new THREE.Color('#ffb27e') }, uTop: { value: new THREE.Color('#34407e') }, uSunCol: { value: new THREE.Color('#ffd49a') } };
  const out = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
  // gökyüzü
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uHor,uTop,uSunCol,uSun; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=mix(uHor,uTop,smoothstep(-.05,.55,d.y));
      float s=max(dot(d,uSun),0.); c+=uSunCol*(pow(s,10.)*.35+pow(s,120.)*.8); gl_FragColor=vec4(c,1.);${out}}` }));
  sky.renderOrder = -1; scene.add(sky);
  // harita düzlemi (dünyanın eğriliğiyle hafif bükülür)
  const geo = new THREE.PlaneGeometry(9000, 9000, 160, 160); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ uniforms: U, toneMapped: false,
    vertexShader: `uniform vec2 uC; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec2 d=w.xz-uC; w.y-=dot(d,d)/12742.; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uO,uD; uniform vec4 uOB,uDB; uniform vec2 uC; uniform float uHaze,uTime; uniform vec3 uSun,uHor,uSunCol; varying vec3 vW;
      void main(){ vec2 u0=(vW.xz-uOB.xy)/(uOB.zw-uOB.xy); vec3 col=vec3(.07,.25,.3);
        if(u0.x>0.&&u0.x<1.&&u0.y>0.&&u0.y<1.) col=texture2D(uO,u0).rgb;
        vec2 u1=(vW.xz-uDB.xy)/(uDB.zw-uDB.xy); float k=smoothstep(0.,.12,min(min(u1.x,1.-u1.x),min(u1.y,1.-u1.y)));
        if(k>0.) col=mix(col,texture2D(uD,clamp(u1,0.,1.)).rgb,k);
        float sea=smoothstep(.02,.12,col.b-col.r);
        vec3 v=normalize(cameraPosition-vW); float d=length(cameraPosition-vW);
        vec2 q=vW.xz*.9; vec3 n=normalize(vec3(sin(q.x*1.7+uTime*.8)*.04+sin(q.y*2.3-uTime)*.03,1.,cos(q.y*1.9+uTime*.7)*.04));
        float sp=pow(max(dot(reflect(-v,n),uSun),0.),60.); col+=uSunCol*sp*sea*.9;
        col=mix(col,col*vec3(1.08,.98,.92)+vec3(.04,.01,0.),.6*(1.-sea));
        col=mix(col,uHor,1.-exp(-pow(d*uHaze,2.)));
        gl_FragColor=vec4(col,1.);${out}}` });
  const plane = new THREE.Mesh(geo, mat); plane.frustumCulled = false; scene.add(plane);

  // bulut geçişi (her iki sahnenin üstüne çizilir)
  const cS = new THREE.Scene(), cC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const CU = { uA: { value: 0 }, uT: { value: 0 }, uZ: { value: 0 }, uAsp: { value: 1 }, uK: { value: 0 } };
  const cloud = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: CU, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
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
        gl_FragColor=vec4(c,a*clamp(uA*1.6,0.,1.));${out}}` }));
  cS.add(cloud);

  let ready = false;
  const loaded = Promise.all([fetch('data/harita.json').then(r => r.json()), document.fonts ? Promise.all([document.fonts.load('900 40px Shoulders', 'TÜRKİYE'), document.fonts.load('italic 400 40px Serif4', 'Ege Denizi')]).catch(() => 0) : 0])
    .then(([data]) => {
      const max = Math.min(renderer.capabilities.maxTextureSize, phone ? 4096 : 8192), ow = Math.min(max, 4096), oh = Math.round(ow * (OB.z1 - OB.z0) / (OB.x1 - OB.x0));
      const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
      U.uO.value = mk(paint(data, OB, ow, oh, false)); U.uD.value = mk(paint(data, DB, phone ? 2048 : 3072, phone ? 2048 : 3072, true));
      renderer.compile(scene, camera); ready = true;
    }).catch(e => console.warn('harita', e));

  // kamera yolu: Türkiye'nin üstünden İzmir'e, sonra bulutlara dalış
  const T0 = new THREE.Vector3(), tgt = new THREE.Vector3(), V = new THREE.Vector3();
  function place(m, t, px = 0, py = 0) {
    const asp = camera.aspect, ph = asp < .8;
    const d0 = ph ? 3300 : 2100, d1 = ph ? 95 : 70, d2 = 5;
    T0.set(ph ? 360 : 380, 0, ph ? 40 : 30);
    const a = ss(0, 1, Math.min(m, 1)), d = m <= 1 ? d0 * Math.pow(d1 / d0, a) : d1 * Math.pow(d2 / d1, ss(1, 1.5, m));
    const w = clamp(1 - (d - d1) / (d0 - d1)); tgt.copy(T0).lerp(V.set(0, 0, 0), m <= 1 ? w : 1).lerp(V.set(-1.4, 0, -.6), ss(.9, 1.5, m));
    const pitch = m <= 1 ? THREE.MathUtils.lerp(ph ? 1.2 : 1.05, 1.42, a) : THREE.MathUtils.lerp(1.42, 1.56, ss(1, 1.5, m));
    const yaw = Math.sin(t * .05) * .03 + px * .08 - (1 - a) * .12;
    camera.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d * (1 - py * .05), tgt.z + Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(tgt); const vo = asp > 1 ? .22 * ss(.3, 1, m) * (1 - ss(1.05, 1.3, m)) : 0; const fw = Math.round(asp * 1000); if (vo > .001) camera.setViewOffset(fw, 1000, 0, -vo * 1000, fw, 1000); else camera.clearViewOffset(); camera.near = Math.max(.2, d * .05); camera.far = d * 12 + 3000; camera.updateProjectionMatrix();
    U.uC.value.set(tgt.x, tgt.z); U.uHaze.value = 1 / (d * (m <= 1 ? 4.2 : 5)); sky.position.copy(camera.position);
  }
  function render(m, t, px, py) { U.uTime.value = t; place(m, t, px, py); renderer.setClearColor(U.uHor.value); renderer.render(scene, camera); }
  function clouds(a, z, t, k = 0) { if (a <= .002) return; CU.uA.value = a; CU.uK.value = k; CU.uZ.value = z; CU.uT.value = t; renderer.autoClear = false; renderer.render(cS, cC); renderer.autoClear = true; }
  // İzmir iğnesinin ekran konumu
  const P = new THREE.Vector3();
  function project() { P.set(0, 0, 0).project(camera); return { x: (P.x * .5 + .5) * innerWidth, y: (-P.y * .5 + .5) * innerHeight, front: P.z < 1 }; }
  function resize(w, h) { camera.aspect = w / h; camera.fov = w / h < .8 ? 62 : 48; camera.updateProjectionMatrix(); CU.uAsp.value = w / h; }
  return { scene, camera, render, clouds, project, resize, loaded, get ready() { return ready; } };
}
