// Konak kıyısı: çizgi film deniz, rıhtım, balıkçılar, vapurlar, yelkenliler, uzak Karşıyaka kıyısı, uçan martılar
import * as THREE from '../js/three.module.min.js';
import { TOD, scene, tm, PLAZA, TICKS, VIS, SOLIDS, rnd, pick, isTouch, inkHull, SKY_U } from './k.js';
import { GFX } from './gfx.js';
import { person } from './people.js';

const X0 = PLAZA.x0 - .6; // rıhtım kenarı
const G = new THREE.Group(); scene.add(G);
function bx(w, h, d, m, x, y, z, p = G, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }
function cy(rt, rb, h, s, m, x, y, z, p = G) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); p.add(o); return o; }

// ---------- deniz: kıyıda açık turkuaz, açıkta koyu mavi; kayan dalga çizgileri + kıyı köpüğü ----------
export const seaMat = new THREE.ShaderMaterial({
  fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uX0: { value: X0 }, uWarm: { value: 0 }, uDirty: { value: .3 }, uNight: { value: 0 } }]),
  vertexShader: `varying vec3 vW; uniform float uT;
    #include <fog_pars_vertex>
    void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p,1.); w.y += sin(w.x*.08+uT*.9)*.08 + sin(w.z*.11-uT*.7)*.06; vW = w.xyz;
      vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `varying vec3 vW; uniform float uT; uniform float uX0; uniform float uWarm; uniform float uDirty; uniform float uNight;
    #include <fog_pars_fragment>
    void main(){ float d = uX0 - vW.x; // kıyıdan uzaklık
      vec3 near = vec3(.49,.80,.84), far = vec3(.27,.58,.72), deep = vec3(.22,.48,.64);
      vec3 c = mix(near, far, smoothstep(0., 40., d)); c = mix(c, deep, smoothstep(60., 220., d));
      // dalga çizgileri: çizgi film gibi kısa beyaz kıvrımlar
      vec2 q = vW.xz * vec2(.16,.07); q.x += sin(vW.z*.05 + uT*.4)*1.4; float r = fract(q.x + uT*.12 + sin(q.y*3.1)*.25);
      float cell = fract(sin(dot(floor(vec2(q.x+uT*.12, q.y*1.3)), vec2(12.9,78.2)))*43758.5);
      float line = smoothstep(.0, .03, r) * (1. - smoothstep(.05, .09, r)) * step(.45, cell);
      c = mix(c, vec3(.93,.97,.97), line * .75 * (1. - smoothstep(120., 220., d)));
      // kıyıda köpük şeridi
      float foam = 1. - smoothstep(.0, 1.6 + sin(vW.z*.7+uT*2.)*.5, d);
      c = mix(c, vec3(.97,.98,.96), foam*.85);
      // kirli körfez: bulanık zeytin-kahve su, köpük yerine sarımsı kir lekeleri
      float n = sin(vW.x*.13+uT*.15)*sin(vW.z*.09-uT*.1) + sin(vW.x*.31+vW.z*.21)*.5;
      vec3 murk = mix(vec3(.44,.47,.33), vec3(.36,.40,.30), smoothstep(10., 120., d));
      murk = mix(murk, vec3(.55,.52,.36), smoothstep(.55, .9, n) * .6);
      c = mix(c, murk + line * .05, uDirty * .9);
      c = mix(c, c * vec3(1.18, .98, .86) + vec3(.06, .02, .0), uWarm * .8); // gün batımında sıcak deniz
      c = mix(c, c * vec3(.06, .09, .2) + vec3(.0, .004, .016), uNight); // gece: koyu lacivert deniz
      gl_FragColor = vec4(c, 1.);
      #include <fog_fragment>
    }`,
});
// ---------- gerçekçi deniz (stil: gerçekçi): dalga normalleri, Fresnel gökyüzü yansıması, güneş parıltısı, derinlik rengi, kıyı köpüğü ----------
if (GFX.real) {
  const U = seaMat.uniforms; U.uSkyH = SKY_U.uH; U.uSkyT = SKY_U.uT; U.uSD = SKY_U.uSD; U.uSC = SKY_U.uSC;
  seaMat.vertexShader = `varying vec3 vW; uniform float uT;
    #include <fog_pars_vertex>
    void main(){ vec4 w = modelMatrix * vec4(position,1.);
      w.y += sin(w.x*.09+uT*.8)*.06 + sin(w.z*.13-uT*.65)*.05 + sin((w.x+w.z)*.21+uT*1.3)*.025; vW = w.xyz;
      vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  seaMat.fragmentShader = `varying vec3 vW; uniform float uT, uX0, uWarm, uDirty, uNight; uniform vec3 uSkyH, uSkyT, uSD, uSC;
    #include <fog_pars_fragment>
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
      return mix(mix(h2(i), h2(i+vec2(1,0)), u.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), u.x), u.y); }
    // yüzey yüksekliği: yönlü dalgalar + iki kat gürültü (rüzgâr kırışıkları)
    float H(vec2 p){ float t = uT;
      float h = sin(dot(p, vec2(.35,.12)) + t*1.1)*.30 + sin(dot(p, vec2(-.18,.41)) + t*.9)*.22 + sin(dot(p, vec2(.71,-.33)) + t*1.7)*.10;
      h += (vn(p*.9 + vec2(t*.35, t*.2)) - .5)*.55 + (vn(p*2.3 - vec2(t*.5, -t*.3)) - .5)*.22 + (vn(p*5.1 + vec2(t*.9, t*.6)) - .5)*.04;
      return h; }
    void main(){ float d = uX0 - vW.x; // kıyıdan uzaklık
      vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
      float e = .12, fade = 1. - smoothstep(60., 380., dist);
      vec2 p = vW.xz * .32;
      float h0 = H(p), hx = H(p + vec2(e,0.)), hz = H(p + vec2(0.,e));
      vec3 n = normalize(vec3(-(hx-h0)/e * .22 * fade, 1., -(hz-h0)/e * .22 * fade));
      float ndv = max(dot(n, V), 0.);
      float fres = .02 + .98 * pow(1. - ndv, 5.);
      vec3 R = reflect(-V, n); R.y = abs(R.y);
      vec3 sky = mix(uSkyH, uSkyT, smoothstep(0., .45, R.y));
      float sd = max(dot(R, normalize(uSD)), 0.);
      vec3 spec = uSC * (pow(sd, 1400.) * 40. + pow(sd, 120.) * .9) * (1. - uNight * .6);
      // su gövdesi: kıyıda yeşilimsi turkuaz, açıkta derin mavi
      vec3 shallow = vec3(.05,.25,.27), mid = vec3(.025,.13,.20), deep = vec3(.012,.07,.13);
      vec3 body = mix(shallow, mid, smoothstep(0., 30., d)); body = mix(body, deep, smoothstep(50., 220., d));
      body *= .55 + .45 * clamp(uSD.y * 1.6, 0., 1.);
      // kirli körfez: bulanık zeytin-kahve gövde, yağ lekeleri
      float nn = vn(vW.xz*.05 + uT*.01) * .7 + vn(vW.xz*.17) * .3;
      vec3 murk = mix(vec3(.13,.13,.06), vec3(.09,.10,.06), smoothstep(10., 120., d));
      murk = mix(murk, vec3(.20,.17,.08), smoothstep(.55, .85, nn) * .7);
      body = mix(body, murk, uDirty * .92);
      vec3 c = mix(body, sky, fres * (1. - uDirty * .35)) + min(spec * (1. - uDirty * .5) * (.25 + .75 * fade), vec3(2.5));
      // tepe köpüğü (dalga sırtında) + kıyıda kırılan köpük
      float crest = smoothstep(.62, .9, h0 * .5 + .5) * (vn(vW.xz * .8 + uT * .3)) * fade;
      float shore = 1. - smoothstep(0., 1.2 + vn(vec2(vW.z * .6, uT * .8)) * 1.4, d);
      float foam = max(crest * .35, shore * (.55 + .45 * vn(vW.xz * 3. + uT)));
      vec3 foamC = mix(vec3(.85,.88,.86), vec3(.55,.52,.38), uDirty) * (.35 + .65 * max(uSD.y, .15));
      c = mix(c, foamC, foam * (1. - uNight * .5));
      c = mix(c, c * vec3(1.15, .97, .85), uWarm * .5);
      c = mix(c, c * vec3(.35, .4, .6), uNight * .5);
      gl_FragColor = vec4(c, 1.);
      #include <fog_fragment>
    }`;
}
{ const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 1400, 70, 140).rotateX(-Math.PI / 2), seaMat); sea.position.set(X0 - 350, -.9, -250); G.add(sea); }

// ---------- rıhtım: taş kenar, demir babalar, zincir ----------
const stoneM = tm(0xcfc1a8), stoneD = tm(0xa8987e), ironM = tm(0x3a3f46);
bx(1.1, 1.3, 240, stoneM, X0 + .25, -.35, 0); bx(.4, .12, 240, stoneD, X0 + .55, .32, 0);
for (let z = -110; z <= 110; z += 6) { if (Math.abs(z) < 34) cy(.18, .22, .55, 8, ironM, X0 + .4, .55, z); }
// meydanın denize açılan kısmı: kıyı boyunca kısa babalar (çarpışma sınırı walkable ile zaten var)

// ---------- uzak kıyı (Karşıyaka / Bayraklı): tepeler + küçük beyaz bloklar ----------
{
  const hillM = [tm(0x93a98f), tm(0x8aa093), tm(0xa3b394)], blockM = [tm(0xf2ede3), tm(0xe8e0d0), tm(0xdcd6cc)];
  const FX = X0 - 165;
  for (let i = 0; i < 9; i++) { const z = -320 + i * 80 + rnd() * 30, r = 40 + rnd() * 40, h = 18 + rnd() * 26; const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pick(hillM)); m.position.set(FX - 40 - rnd() * 40, h / 2 - 2, z); m.scale.z = 1.6; G.add(m); }
  const geo = new THREE.BoxGeometry(1, 1, 1), N = 70, inst = new THREE.InstancedMesh(geo, blockM[0], N), M = new THREE.Matrix4(), C = new THREE.Color();
  for (let i = 0; i < N; i++) { const z = -300 + i * 8.6 + rnd() * 4, w = 4 + rnd() * 5, h = 5 + rnd() * 9 + (Math.abs(z - 120) < 40 ? 22 * rnd() : 0); M.compose(new THREE.Vector3(FX - rnd() * 14, h / 2 - .5, z), new THREE.Quaternion(), new THREE.Vector3(w, h, 4 + rnd() * 3)); inst.setMatrixAt(i, M); inst.setColorAt(i, C.set(pick([0xf2ede3, 0xe8e0d0, 0xe9d9c9, 0xdfe3e4]))); }
  G.add(inst);
  bx(14, 1, 640, tm(0xc9c0ae), FX + 2, -.4, 0); // kıyı şeridi
}

// ---------- vapurlar: beyaz gövde, mavi şerit, iki güverte, kırmızı bacalı ----------
export function ferry() {
  const F = new THREE.Group(); const w = tm(0xf7f4ee), b = tm(0x3d7fa6), r = tm(0xc96f6f), dk = tm(0x2f3b45);
  bx(5, 1.6, 20, w, 0, .5, 0, F); bx(5.05, .35, 20.05, b, 0, .2, 0, F); bx(5.06, .3, 20.06, dk, 0, -.25, 0, F);
  bx(4.2, 1.5, 15, w, 0, 2, 0, F); bx(4.22, .45, 15.02, dk, 0, 2.15, 0, F); // pencere bandı
  bx(3.4, 1.2, 10, w, 0, 3.3, -.5, F); bx(3.42, .35, 10.02, dk, 0, 3.4, -.5, F);
  cy(.55, .6, 2, 10, w, 0, 4.6, -1.5, F); cy(.57, .57, .5, 10, r, 0, 5.3, -1.5, F);
  bx(4.6, .15, 16, tm(0xe8e0d0), 0, 4, -.2, F);
  return F;
}
const FERRIES = [];
for (let i = 0; i < 2; i++) { const F = ferry(); G.add(F); FERRIES.push({ F, x: X0 - 50 - i * 45, z0: i ? 260 : -260, dir: i ? -1 : 1, v: 4.2 + i * .8, t: i * 40 }); }

// ---------- yelkenliler: sallanan küçük tekneler ----------
const BOATS = [];
for (let i = 0; i < 4; i++) {
  const B = new THREE.Group(); bx(1.6, .6, 5, tm(0xf7f4ee), 0, .2, 0, B); cy(.06, .06, 6, 5, tm(0xdcd6cc), 0, 3.4, .3, B);
  const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .7, .4), new THREE.Vector3(0, 6.3, .4), new THREE.Vector3(0, .7, 2.6)]), tm(pick([0xf6efe2, 0xd96c9a, 0xf2e3c9]), { side: THREE.DoubleSide })); sail.geometry.computeVertexNormals(); B.add(sail);
  B.position.set(X0 - 40 - rnd() * 110, -.6, -120 + i * 70 + rnd() * 30); B.rotation.y = rnd() * 6.28; G.add(B); BOATS.push({ B, ph: rnd() * 6, v: .6 + rnd() * .6 });
}

// ---------- balıkçılar: rıhtım kenarında, oltası denize uzanan amcalar ----------
const FISH = [];
const SKIN = [0xe3b48c, 0xd2a27a, 0xf0c9a5], SH = [0x6f9fb3, 0x9baa6b, 0x7b8fa0, 0xc96f6f, 0xe8a87c];
const FHATS = ['bucket', 'cap', 'beanie', 'flat', 'cap', 'bucket'], FHAIR = [0x8a8a8a, 0x2a2420, 0xbdbdbd, 0x5a4a3e, 0xe8e2d6, 0x3a2c25];
let fi = 0;
function fisher(z, sit) { // people.js balıkçı: oturur ya da ayakta, iki eliyle oltayı tutar
  const R = new THREE.Group(); R.position.set(X0 + 1.3, 0, z); R.rotation.y = -Math.PI / 2; G.add(R); // denize bakar (-x)
  const sh = pick(SH), pants = pick([0x3e5566, 0x4a4a55, 0x5a4a3e]), skin = pick(SKIN), capC = pick([0xf2ede3, 0x3d4a5a, 0x9baa6b]), k = fi++;
  const rig = person({ skin, hair: FHAIR[k % 6], hairStyle: k % 3 ? 'short' : 'bald', hat: FHATS[k % 6], hatC: capC, hatC2: capC, top: k % 2 ? 'sweater' : 'shirt', topC: sh, stripes: k === 2, topC2: 0x3e5a7a, pants, shoes: 'boot', shoeC: k % 2 ? 0x2a2420 : 0xe9c46a,
    facial: ['stache', 'beard', null, 'stubble', 'stache', 'beard'][k % 6], build: k % 2 ? 'belly' : 'avg', eyes: k % 3 ? 'small' : 'sleepy', name: 'Balıkçı' }); R.add(rig.G);
  if (sit) { bx(.55, .45, .55, tm(0x5a7fa0), 0, .22, -.05, R); rig.body.position.set(0, -.25, -.05); for (const l of [rig.legL, rig.legR]) l.rotation.x = -1.45; for (const n of [rig.kneeL, rig.kneeR]) n.rotation.x = 1.4; }
  for (const [a, e, sg] of [[rig.armL, rig.elbowL, 1], [rig.armR, rig.elbowR, -1]]) { a.rotation.x = -.95; a.rotation.z = sg * .32; e.rotation.x = -.35; }
  // olta: iki elin arasında uzun ince kamış, misina suya
  const rod = new THREE.Group(); rod.position.set(.04, 1.0, .5); rig.body.add(rod);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .04, 4.6, 5).translate(0, 2.3, 0), tm(0x5a4a3e)); pole.rotation.x = .95; rod.add(pole);
  const tipL = new THREE.Vector3(0, Math.cos(.95) * 4.6, Math.sin(.95) * 4.6);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([tipL, tipL.clone().setY(-1)]), line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x2a2420, transparent: true, opacity: .55 })); rod.add(line);
  const bucket = cy(.2, .16, .35, 10, tm(0xe9c46a), .7, .18, .1, R); inkHull(rod, .03); inkHull(bucket, .03);
  SOLIDS.push([X0 + 1.3, z, .8]); FISH.push({ rod, rig, ph: rnd() * 6, bite: 4 + rnd() * 8, jerk: 0, lineGeo, tipL });
}
[-27, -19, -8, 7, 18, 26].forEach((z, i) => fisher(z + rnd() * 2, i % 2 === 0));

// ---------- martılar: deniz üstünde ve kıyıda süzülen V'ler ----------
const GULLS = [];
{
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.9, .25, -.15, -.9, .25, .2, 0, 0, 0, .9, .25, .2, .9, .25, -.15], 3)); wing.computeVertexNormals();
  const gm = tm(0xffffff, { side: THREE.DoubleSide });
  for (let i = 0; i < (isTouch ? 6 : 10); i++) { const g = new THREE.Mesh(wing, gm); g.scale.setScalar(.9 + rnd() * .5); G.add(g); GULLS.push({ g, cx: X0 - 10 - rnd() * 60, cz: -60 + rnd() * 120, r: 8 + rnd() * 20, y: 6 + rnd() * 10, w: (.15 + rnd() * .2) * (rnd() < .5 ? 1 : -1), a: rnd() * 6.28 }); }
}

// bulutlar: yumuşak beyaz top kümeleri, yavaşça süzülür
const CLOUDS = []; { const cm = tm(0xffffff), cg = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 9; i++) { const C = new THREE.Group(); const n = 4 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { const b = new THREE.Mesh(cg, cm); const r = 5 + rnd() * 5; b.scale.set(r * 1.3, r * .75, r); b.position.set((k - n / 2) * 6 + rnd() * 3, rnd() * 2.5, rnd() * 4); C.add(b); }
    C.position.set(-260 + rnd() * 440, 70 + rnd() * 30, -260 + rnd() * 520); C.rotation.y = rnd() * 3; G.add(C); CLOUDS.push(C); } }
const tmpV = new THREE.Vector3();
VIS.push((dt, t) => {
  seaMat.uniforms.uT.value = t; seaMat.uniforms.uWarm.value = TOD.p * TOD.p * (3 - 2 * TOD.p) * (1 - TOD.n); seaMat.uniforms.uNight.value = TOD.n * TOD.n * (3 - 2 * TOD.n);
  for (const c of CLOUDS) { c.position.x += dt * 1.2; if (c.position.x > 220) c.position.x = -280; }
  for (const f of FERRIES) { f.t += dt; let z = f.z0 + f.dir * f.v * f.t; if (Math.abs(z) > 300) { f.t = 0; z = f.z0; } f.F.position.set(f.x, -.2 + Math.sin(t * .8 + f.x) * .08, z); f.F.rotation.y = f.dir > 0 ? 0 : Math.PI; f.F.rotation.z = Math.sin(t * .6 + f.x) * .015; }
  for (const b of BOATS) { b.B.position.y = -.55 + Math.sin(t * b.v + b.ph) * .12; b.B.rotation.z = Math.sin(t * b.v * .8 + b.ph) * .08; b.B.rotation.x = Math.sin(t * b.v * .6 + b.ph) * .04; }
  for (const f of FISH) {
    f.bite -= dt; if (f.bite < 0) { f.jerk = .7; f.bite = 5 + rnd() * 9; }
    f.jerk = Math.max(0, f.jerk - dt);
    f.rod.rotation.x = Math.sin(t * 1.1 + f.ph) * .04 - Math.sin(f.jerk * 9) * f.jerk * .25;
    const p = f.lineGeo.attributes.position; p.setXYZ(1, f.tipL.x, -2.4 + Math.sin(t * 1.3 + f.ph) * .05, f.tipL.z + .3); p.needsUpdate = true;
  }
  for (const g of GULLS) { g.a += g.w * dt; const x = g.cx + Math.cos(g.a) * g.r, z = g.cz + Math.sin(g.a) * g.r; g.g.position.set(x, g.y + Math.sin(t * .7 + g.r) * .6, z); g.g.rotation.y = -g.a + (g.w > 0 ? 0 : Math.PI); g.g.rotation.z = Math.sin(t * 7 + g.r) * .35; }
});
