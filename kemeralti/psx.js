// Gerçekçi insanlar: CC0 dokulu insan modelleri (elbolilloduro, Mesh2Motion üzerinden, ortak 66 kemikli iskelet).
// Oyunun prosedürel animasyonu (anim.js → çizgi iskelet, artık görünmez "vekil") her karede bu modellerin kemiklerine aktarılır:
// kemik başına dünya dönüşü = vekil dönüşü × dinlenme farkı. Böylece yürüme, oturma, konuşma, sevinç… hepsi aynen çalışır.
import * as THREE from '../js/three.module.min.js';
import { GLTFLoader } from '../js/jsm/loaders/GLTFLoader.js';
import { clone as skClone } from '../js/jsm/utils/SkeletonUtils.js';
import { GFX } from './gfx.js';

const MEN = ['psx-05', 'psx-06', 'psx-10', 'psx-15', 'psx-32'], WOMEN = ['psx-female-08', 'psx-female-09'], OLD = ['psx-31-female'], POL = ['psx-18-police', 'psx-17-female-police'];
const LIB = {};
async function loadAll() {
  if (!GFX.real) return false;
  const L = new GLTFLoader(), names = [...MEN, ...WOMEN, ...OLD, ...POL];
  try {
    await Promise.all(names.map(n => L.loadAsync(new URL('./psx/' + n + '.glb', import.meta.url).href).then(g => {
      g.scene.traverse(o => { if (o.isMesh) { const m = o.material; o.material = new THREE.MeshStandardMaterial({ map: m.map, color: m.color, roughness: .82, metalness: 0 }); if (m.map) { m.map.magFilter = THREE.LinearFilter; m.map.anisotropy = 4; } o.castShadow = true; o.frustumCulled = false; } });
      LIB[n] = g.scene; })));
    return true;
  } catch (e) { console.warn('psx yüklenemedi, çizgi karakterler kullanılıyor', e); return false; }
}
export const PSX_OK = await loadAll();

let hs = 7; const hsh = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function pickModel(s) {
  const k = hsh(JSON.stringify(s));
  if (s.hat === 'guard' || /bekçi|komiser|polis/i.test(s.name || '')) return POL[k % 2 && s.build === 'slim' ? 1 : 0];
  if (s.name === 'Sen') return 'psx-06';
  if (s.hairC === 0xbdbdbd || s.hair === 0xbdbdbd || s.hair === 0xe8e2d6 || s.build === 'old') return OLD[0];
  const fem = s.build === 'slim' || s.top === 'dress' || ['long', 'bun', 'pony', 'curly'].includes(s.hairStyle);
  const A = fem ? WOMEN : MEN; return A[k % A.length];
}

const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3();
const _q = Q(), _q2 = Q(), _v = V(), _v2 = V(), _m = new THREE.Matrix4();
// rig: people.js'in çizgi rig'i (vekil). Model G'ye eklenir, rig.mesh model olur.
export function attachPSX(rig, s) {
  if (!PSX_OK) return false;
  const src = LIB[pickModel(s)]; if (!src) return false;
  const M = skClone(src); M.scale.setScalar(1.06); // oyun dünyası ölçeği (çizgi karakterler ~2 m idi)
  const B = {}; M.traverse(o => { if (o.isBone) B[o.name] = o; });
  rig.G.add(M); M.updateMatrixWorld(true);
  // G-uzayı: modelin kök zinciri (sahne × Armature × root)
  const QA = Q(); { let o = B.root, ch = []; while (o && o !== rig.G) { ch.unshift(o); o = o.parent; } for (const c of ch) QA.multiply(c.quaternion); }
  const sideR = B.upperarm_r.getWorldPosition(_v).x < M.getWorldPosition(_v2).x; // _r -x tarafında mı
  const L = sideR ? 'r' : 'l', R = sideR ? 'l' : 'r'; // çizgi rig: L = -x
  const chain = (...n) => n.reduce((q, k) => q.multiply(B[k].quaternion), Q());
  const C_neck = chain('spine_01', 'spine_02', 'spine_03'), C_clL = chain('spine_01', 'spine_02', 'spine_03', 'clavicle_' + L), C_clR = chain('spine_01', 'spine_02', 'spine_03', 'clavicle_' + R);
  // kolları aşağı indir (T-pozdan vekilin dinlenme pozuna)
  const pelW = QA.clone().multiply(B.pelvis.quaternion);
  const down = (up, low, par, sx) => { const U = par.clone().multiply(up.quaternion); _v.copy(low.position).applyQuaternion(U).normalize(); _q.setFromUnitVectors(_v, _v2.set(sx * .12, -1, .02).normalize()); const nU = _q.multiply(U); up.quaternion.copy(par.clone().invert().multiply(nU)); return nU; };
  const uL = down(B['upperarm_' + L], B['lowerarm_' + L], pelW.clone().multiply(C_clL), -1), uR = down(B['upperarm_' + R], B['lowerarm_' + R], pelW.clone().multiply(C_clR), 1);
  down(B['lowerarm_' + L], B['hand_' + L], uL, -.4); down(B['lowerarm_' + R], B['hand_' + R], uR, .4);
  // eşleşmeler: [vekil anahtar, hedef kemik, ebeveyn fonksiyonu]
  const T = { body: B.pelvis, head: B.neck_01, armL: B['upperarm_' + L], elbowL: B['lowerarm_' + L], armR: B['upperarm_' + R], elbowR: B['lowerarm_' + R], legL: B['thigh_' + L], kneeL: B['calf_' + L], legR: B['thigh_' + R], kneeR: B['calf_' + R] };
  const proxyW = (W) => { // vekil G-uzayı dünya dönüşleri
    W.body.copy(rig.body.quaternion);
    W.head.copy(W.body).multiply(rig.head.quaternion);
    for (const sd of ['L', 'R']) { W['arm' + sd].copy(W.body).multiply(rig['arm' + sd].quaternion); W['elbow' + sd].copy(W['arm' + sd]).multiply(rig['elbow' + sd].quaternion); W['leg' + sd].copy(W.body).multiply(rig['leg' + sd].quaternion); W['knee' + sd].copy(W['leg' + sd]).multiply(rig['knee' + sd].quaternion); }
    return W; };
  const parentW = (k, TW) => k === 'body' ? QA : k === 'head' ? _q2.copy(TW.body).multiply(C_neck) : k === 'armL' ? _q2.copy(TW.body).multiply(C_clL) : k === 'armR' ? _q2.copy(TW.body).multiply(C_clR) : k === 'elbowL' ? TW.armL : k === 'elbowR' ? TW.armR : k === 'legL' || k === 'legR' ? TW.body : k === 'kneeL' ? TW.legL : TW.legR;
  const KEYS = Object.keys(T), PW = {}, TW = {}, OFF = {}; for (const k of KEYS) { PW[k] = Q(); TW[k] = Q(); }
  // dinlenme farkları (vekil şu an dinlenme pozunda olmalı)
  proxyW(PW);
  for (const k of KEYS) { TW[k].copy(parentW(k, TW)).multiply(T[k].quaternion); OFF[k] = PW[k].clone().invert().multiply(TW[k]); }
  const P0 = B.pelvis.position.clone(), b0 = rig.body.position.clone(), ks = (B.pelvis.getWorldPosition(_v).y - rig.G.getWorldPosition(_v2).y) / Math.max(.3, rig.legL.getWorldPosition(_v).y - rig.G.getWorldPosition(_v2).y);
  const invS = 1 / M.scale.x;
  rig.psx = { M, B, sync() {
    proxyW(PW);
    for (const k of KEYS) { TW[k].copy(PW[k]).multiply(OFF[k]); _q.copy(parentW(k, TW)).invert(); T[k].quaternion.copy(_q.multiply(TW[k])); }
    _v.copy(rig.body.position).sub(b0).multiplyScalar(ks * invS); B.pelvis.position.copy(P0).add(_v.applyQuaternion(_q.copy(QA).invert()));
  } };
  // çizgi gövde görünmez: vekil olarak kalır
  rig.G.remove(rig.mesh); rig.G.remove(rig.hull); rig.mesh = M; rig.hull = new THREE.Object3D(); rig.G.add(rig.hull);
  if (s.name === 'Sen') heroGear(rig, B, s);
  SYNC.add(rig);
  return true;
}
// kahraman: turuncu reflektörlü iş yeleği, şapka, sırt çantası
function heroGear(rig, B, s) {
  rig.G.updateMatrixWorld(true);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
  const vestM = std(0xff6a1a, { roughness: .6 }), refl = std(0xd8d8d0, { roughness: .25, metalness: .3, emissive: 0x222222 }), capM = std(s.hatC || 0xd96c9a), bagM = std(0x3a3f46, { roughness: .8 });
  const add = (mesh, bone, x, y, z) => { mesh.castShadow = true; rig.G.add(mesh); mesh.position.set(x, y, z); mesh.updateMatrixWorld(true); bone.attach(mesh); };
  const torso = new THREE.Group();
  const v = new THREE.Mesh(new THREE.CylinderGeometry(.205, .19, .46, 16, 1, true), vestM); v.scale.z = .78; torso.add(v);
  for (const y of [-.1, .06]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.208, .205, .035, 16, 1, true), refl); st.scale.z = .79; st.position.y = y; torso.add(st); }
  const gap = new THREE.Mesh(new THREE.BoxGeometry(.06, .46, .02), std(0xe9e4da)); gap.position.z = .158; torso.add(gap); // fermuar hattı
  const bag = new THREE.Mesh(new THREE.BoxGeometry(.3, .36, .14), bagM); bag.position.set(0, .02, -.2); torso.add(bag);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.04, .02, .3), bagM); for (const x of [-.09, .09]) { const s2 = strap.clone(); s2.position.set(x, .22, -.04); torso.add(s2); }
  add(torso, B.spine_02, 0, B.spine_02.getWorldPosition(_v).y + .08, -.01);
  const cap = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(.112, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), capM); dome.scale.z = 1.08; cap.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .012, 16, 1, false, -Math.PI / 2, Math.PI), capM); brim.scale.z = 1.4; brim.position.z = .06; cap.add(brim);
  add(cap, B.head, 0, B.head.getWorldPosition(_v).y + .1, .005);
}
const SYNC = new Set();
// her kare, çizimden hemen önce
export function syncPSX() { for (const r of SYNC) { if (!r.G.parent) { if (r._dead === undefined) r._dead = 0; if (++r._dead > 600) SYNC.delete(r); continue; } if (r.mesh.visible) r.psx.sync(); } }
