// Kordon çimleri: battaniyede oturan gruplar (çay + simit); gün batımında lambalar yanar.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, TICKS, TOD, SOLIDS, mergeStatic, inkHull, rnd, pick } from './k.js';
import { KORDON, lampM } from './kordon.js';

const EG = new THREE.Group(); scene.add(EG);
const SKIN = [0xf0c9a5, 0xe3b48c, 0xc99a74, 0xa8785a], SHIRT = [0xd96c9a, 0xa8d5e2, 0xe9c46a, 0xff8a5b, 0x9baa6b, 0xf6efe2, 0x7b8fa0, 0xc95b4a], PANT = [0x3e5566, 0x5a5552, 0x8a7a66, 0x2f3b45];
const BLANKET = [0xd96c9a, 0xe9c46a, 0xa8d5e2, 0xc95b4a, 0xf6efe2];
const add = (geo, c, x, y, z, p, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); p.add(o); return o; };
const G_T = new THREE.CapsuleGeometry(.26, .32, 3, 8), G_H = new THREE.SphereGeometry(.23, 10, 8), G_L = new THREE.CapsuleGeometry(.09, .42, 3, 6), G_A = new THREE.CapsuleGeometry(.07, .34, 3, 6);
const G_GL = new THREE.CylinderGeometry(.04, .03, .1, 6), G_SIM = new THREE.TorusGeometry(.11, .045, 5, 10).rotateX(Math.PI / 2);
function sitter(p, x, z, ry) {
  const S = new THREE.Group(); S.position.set(x, 0, z); S.rotation.y = ry; p.add(S); const sh = pick(SHIRT), pa = pick(PANT);
  add(G_T, sh, 0, .5, 0, S); add(G_H, pick(SKIN), 0, 1.0, .02, S); if (rnd() < .4) add(new THREE.SphereGeometry(.24, 10, 6, 0, 6.3, 0, 1.3), pick([0x2a2420, 0x6e5a4a, 0xd96c9a]), 0, 1.06, 0, S);
  for (const s of [-1, 1]) { add(G_L, pa, s * .12, .17, .3, S, Math.PI / 2); add(G_A, sh, s * .3, .52, .12, S, -.7); }
}
for (let z = KORDON.z0 + 16.5; z < KORDON.z1 - 12; z += 26) {
  if (rnd() < .2) continue;
  const x = -32.2 + (rnd() - .5) * .6, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = (rnd() - .5) * .6; EG.add(g);
  add(new THREE.BoxGeometry(2.2, .03, 1.8), pick(BLANKET), 0, .045, 0, g);
  const n = 2 + Math.floor(rnd() * 2); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd() * .5; sitter(g, Math.sin(a) * .7, Math.cos(a) * .55, a + Math.PI); }
  for (let i = 0; i < n; i++) { const o = add(G_GL, 0xb5452a, (rnd() - .5) * .5, .11, (rnd() - .5) * .4, g); }
  add(new THREE.CylinderGeometry(.22, .22, .03, 10), 0xf6efe2, 0, .07, 0, g); add(G_SIM, 0xc98a4e, 0, .11, 0, g);
  SOLIDS.push([x, z, 1.2]);
}
inkHull(mergeStatic(EG), .025);
// lambalar: altın saatte hafif parlar
lampM.emissive = new THREE.Color(0xffc978); lampM.emissiveIntensity = 0;
TICKS.push(() => { lampM.emissiveIntensity = Math.max(0, (TOD.p - .55) / .45) * .9; });
