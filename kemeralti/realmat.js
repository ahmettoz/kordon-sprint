// Gerçekçi görünüm: çizgi film (toon) malzemeleri fiziksel tabanlı (PBR) malzemeye çevirir.
// - Her toon malzeme için tek bir MeshStandardMaterial (renk/emissive nesneleri ORTAK: oyun kodu renk değiştirince ikisi de değişir)
// - Statik yüzeylere dünya koordinatlı (triplanar) foto doku detayı: zeminde granit/beton, duvarda sıva (CC0, tex/*.webp)
// - Mürekkep konturları gizlenir
import * as THREE from '../js/three.module.min.js';
import { GFX } from './gfx.js';

const TL = new THREE.TextureLoader();
const sfx = GFX.high ? '' : '_s';
function tex(name) { const t = TL.load('../tex/' + name + sfx + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = GFX.high ? 8 : 4; t.colorSpace = THREE.NoColorSpace; return t; }
// zemin (yukarı bakan yüz) ve duvar (yan yüz) için normal + pürüzlülük dokuları
const SH = {
  tGN: { value: null }, tGR: { value: null }, tWN: { value: null }, tWR: { value: null },
  uSG: { value: 1 / 2.4 }, uSW: { value: 1 / 2.8 },
};
const DETAIL = GFX.real && !GFX.low;
const GSET = {};
if (DETAIL) { SH.tWN.value = tex('plaster_n'); SH.tWR.value = tex('plaster_r');
  for (const k of ['granite', 'asphalt', 'grass']) GSET[k] = [tex(k + '_n'), tex(k + '_r')]; }
// zemin dokusu malzemenin renginden seçilir: yeşil → çim, gri → asfalt, diğer → taş
function groundSet(c) { c.getHSL(_hsl); const { h, s, l } = _hsl;
  if (h > .15 && h < .45 && s > .18) return ['grass', 1 / 1.6];
  if (s < .12 && l > .2 && l < .62) return ['asphalt', 1 / 3.2];
  return ['granite', 1 / 2.4]; }

const TRI_V_DECL = 'varying vec3 vWP; varying vec3 vWN;\n';
const TRI_V = `
  #ifdef USE_INSTANCING
    vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
  #else
    vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);
  #endif
`;
const TRI_F_DECL = `varying vec3 vWP; varying vec3 vWN; uniform sampler2D tGN, tGR, tWN, tWR; uniform float uSG, uSW, uDS;
  vec3 triW; vec3 triN; float triR;
  void triSample() {
    vec3 n = normalize(vWN); vec3 w = pow(abs(n), vec3(4.)); w /= (w.x + w.y + w.z);
    vec2 ux = vWP.zy * uSW, uy = vWP.xz * uSG, uz = vWP.xy * uSW;
    vec3 nx = texture2D(tWN, ux).xyz * 2. - 1., ny = texture2D(tGN, uy).xyz * 2. - 1., nz = texture2D(tWN, uz).xyz * 2. - 1.;
    triR = texture2D(tWR, ux).r * w.x + texture2D(tGR, uy).r * w.y + texture2D(tWR, uz).r * w.z;
    vec3 sx = sign(n);
    nx = vec3(nx.xy * vec2(sx.x, 1.) + n.zy, abs(nx.z) * n.x);
    ny = vec3(ny.xy * vec2(sx.y, 1.) + n.xz, abs(ny.z) * n.y);
    nz = vec3(nz.xy * vec2(-sx.z, 1.) + n.xy, abs(nz.z) * n.z);
    triN = normalize(nx.zyx * w.x + ny.xzy * w.y + nz.xyz * w.z);
  }
`;
function triPatch(mat, strength) {
  const [gk, gs] = groundSet(mat.color), gt = GSET[gk];
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, SH); sh.uniforms.uDS = { value: strength }; sh.uniforms.tGN = { value: gt[0] }; sh.uniforms.tGR = { value: gt[1] }; sh.uniforms.uSG = { value: gs };
    sh.vertexShader = TRI_V_DECL + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + TRI_V);
    sh.fragmentShader = TRI_F_DECL + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n triSample(); diffuseColor.rgb *= mix(1., .72 + .56 * triR, .55 * uDS);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (.75 + .5 * triR), .04, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, normalize((viewMatrix * vec4(triN, 0.)).xyz), uDS));');
  };
  mat.customProgramCacheKey = () => 'tri' + strength;
}

// toon → standart
const MAP = new Map(); const PAIRS = [];
const _hsl = {};
function surf(m, std) {
  const c = m.color; c.getHSL(_hsl); const l = _hsl.l, s = _hsl.s;
  let rough = .86, metal = 0;
  if (l < .2 && s < .25) { rough = .42; metal = .55; } // koyu demir/döküm
  else if (l > .85 && s < .2) rough = .78; // beyaz boya / mermer
  if (m.transparent && m.opacity < .6) { rough = .08; metal = .1; } // cam
  if (m.vertexColors) rough = .72; // insanlar: kumaş/ten
  std.roughness = rough; std.metalness = metal;
}
export function toStd(m) {
  let s = MAP.get(m); if (s) return s;
  s = new THREE.MeshStandardMaterial({
    map: m.map, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side,
    alphaTest: m.alphaTest, alphaMap: m.alphaMap, depthWrite: m.depthWrite, depthTest: m.depthTest, fog: m.fog,
    emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
  });
  s.color = m.color; s.emissive = m.emissive; // ortak renk nesneleri
  s.name = m.name; s.userData = m.userData; s.toneMapped = m.toneMapped; s.visible = m.visible;
  surf(m, s);
  if (m.onBeforeCompile && m.onBeforeCompile.toString().length > 30) { s.onBeforeCompile = m.onBeforeCompile; s.customProgramCacheKey = () => 'cb' + m.uuid; } // kalabalık örnekleme yaması
  else if (DETAIL && !m.vertexColors && !(m.transparent && m.opacity < .95)) triPatch(s, m.map ? .45 : 1);
  MAP.set(m, s); PAIRS.push([m, s]);
  return s;
}
const HIDE = new Set();
export function hideInk(...mats) { for (const m of mats) if (m) { HIDE.add(m); m.visible = false; } }
const swap = m => (m && m.isMeshToonMaterial) ? toStd(m) : m;
// sahneyi dolaş: yeni eklenen nesneleri de yakalamak için düzenli çağrılır
export function realify(root) {
  root.traverse(o => {
    if (!o.material) return;
    if (Array.isArray(o.material)) { if (o.material.some(m => m && m.isMeshToonMaterial)) o.material = o.material.map(swap); }
    else if (o.material.isMeshToonMaterial) o.material = toStd(o.material);
    else if (o.material.side === THREE.BackSide && o.material.isMeshBasicMaterial && !o.userData.keepInk) { const m = o.material; if (HIDE.has(m) || [...HIDE].some(h => h.color === m.color)) { m.visible = false; HIDE.add(m); } }
  });
  // oyun kodu toon malzemenin saydamlığını / görünürlüğünü değiştirdiyse aktar
  for (const [m, s] of PAIRS) { if (s.opacity !== m.opacity) s.opacity = m.opacity; if (s.visible !== m.visible) s.visible = m.visible; if (s.map !== m.map) { s.map = m.map; s.needsUpdate = true; } }
}

// gökyüzünden çevre ışığı (IBL): küçük bir sahnede gökyüzü + zemin, PMREM ile yansıma haritası
let pm = null; const envScene = new THREE.Scene();
const ENV_U = { uH: { value: new THREE.Color() }, uT: { value: new THREE.Color() }, uG: { value: new THREE.Color() }, uS: { value: new THREE.Vector3(0, 1, 0) }, uSC: { value: new THREE.Color() } };
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ uniforms: ENV_U, side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 uH, uT, uG, uSC; uniform vec3 uS; varying vec3 vD;
    void main(){ float y = vD.y; vec3 c = mix(uH, uT, smoothstep(0., .5, y)); c = mix(c, uG, smoothstep(.0, -.12, y));
      float sd = max(dot(normalize(vD), normalize(uS)), 0.); c += uSC * (pow(sd, 8.) * .6 + pow(sd, 400.) * 30.) * step(-.02, y);
      gl_FragColor = vec4(c, 1.); }` })));
let envRT = null;
export function updateEnv(renderer, scene, skyH, skyT, ground, sunDir, sunCol) {
  if (!pm) { pm = new THREE.PMREMGenerator(renderer); }
  ENV_U.uH.value.copy(skyH); ENV_U.uT.value.copy(skyT); ENV_U.uG.value.copy(ground); ENV_U.uS.value.copy(sunDir); ENV_U.uSC.value.copy(sunCol);
  const rt = pm.fromScene(envScene, 0, .1, 100);
  scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt;
}
