// Kordon çimleri: battaniyede oturan gruplar (çay + simit); gün batımında lambalar yanar.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, TICKS, VIS, TOD, STREETS, COURTS, SOLIDS, mergeStatic, inkHull, rnd, pick } from './k.js';
import { KORDON, lampM } from './kordon.js';
import { GFX } from './gfx.js';
import { addSeat } from './crowd.js';

const EG = new THREE.Group(); scene.add(EG);
const SKIN = [0xf0c9a5, 0xe3b48c, 0xc99a74, 0xa8785a], SHIRT = [0xd96c9a, 0xa8d5e2, 0xe9c46a, 0xff8a5b, 0x9baa6b, 0xf6efe2, 0x7b8fa0, 0xc95b4a], PANT = [0x3e5566, 0x5a5552, 0x8a7a66, 0x2f3b45];
const BLANKET = [0xd96c9a, 0xe9c46a, 0xa8d5e2, 0xc95b4a, 0xf6efe2];
const add = (geo, c, x, y, z, p, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); p.add(o); return o; };
const G_T = new THREE.CapsuleGeometry(.26, .32, 3, 8), G_H = new THREE.SphereGeometry(.23, 10, 8), G_L = new THREE.CapsuleGeometry(.09, .42, 3, 6), G_A = new THREE.CapsuleGeometry(.07, .34, 3, 6);
const G_GL = new THREE.CylinderGeometry(.04, .03, .1, 6), G_SIM = new THREE.TorusGeometry(.11, .045, 5, 10).rotateX(Math.PI / 2);
function sitter(p, x, z, ry) { // battaniyede oturan: crowd.js'te canlı (sohbet, çay, gülme); rnd çağrı sırası korunur (dünya yerleşimi değişmez)
  const sh = pick(SHIRT), pa = pick(PANT), sk = pick(SKIN), hair = rnd() < .4 ? pick([0x2a2420, 0x6e5a4a, 0xd96c9a]) : null;
  const th = p.rotation.y, c = Math.cos(th), s = Math.sin(th);
  addSeat({ x: p.position.x + x * c + z * s, z: p.position.z - x * s + z * c, h: ry + th, y: .2, ground: true, grp: 'pk' + p.position.z.toFixed(1), act: 'picnic', cols: { shirt: sh, pants: pa, skin: sk, hair } }, 14);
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
VIS.push(() => { lampM.emissiveIntensity = Math.max(0, (TOD.p - .55) / .45) * .9; });

// çarşı sokaklarında karşıdan karşıya ampul dizileri: gündüz sönük, akşamüstü yanar
{
  const pts = [], wire = [];
  const hang = (ax, az, bx, bz, h = 5.1, n = 9, sag = .7) => { let px, py, pz; for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = h - Math.sin(t * Math.PI) * sag; if (i > 0) wire.push(px, py, pz, x, y, z); px = x; py = y; pz = z; if (i > 0 && i < n) pts.push([x, y - .12, z]); } };
  for (const st of STREETS) { if (!['Anafartalar', 'Han yolu', 'Bakırcılar', 'Doğu aralık'].includes(st.n)) continue;
    for (let k = 0; k < st.p.length - 1; k++) { const [ax, az] = st.p[k], [bx, bz] = st.p[k + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, hw = st.w / 2 + .4;
      for (let d = 4; d < L - 2; d += 8.5) { const cx = ax + ux * d, cz = az + uz * d, o = ((d / 8.5) % 2 ? 1 : -1) * 1.6; hang(cx - nx * hw - ux * o, cz - nz * hw - uz * o, cx + nx * hw + ux * o, cz + nz * hw + uz * o); } } }
  for (const c of COURTS) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; hang(c.x, c.z, c.x + Math.cos(a) * (c.hw - .6), c.z + Math.sin(a) * (c.hw - .6), 6.2, 7, .9); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x3a3330 })));
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xb9a98a }), BI = new THREE.InstancedMesh(new THREE.SphereGeometry(GFX.real ? .075 : .15, 8, 6), bulbM, pts.length), m4 = new THREE.Matrix4();
  pts.forEach((q, i) => BI.setMatrixAt(i, m4.makeTranslation(q[0], q[1], q[2]))); BI.frustumCulled = false; scene.add(BI);
  const OFF = new THREE.Color(0xd8cdb6), ON = new THREE.Color(0xffd27a); let last = -1;
  // yumuşak hale: aynı noktalarda additive sprite, sadece akşam görünür
  const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d'), gr = hx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,130,.9)'); gr.addColorStop(.35, 'rgba(255,190,100,.35)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 64, 64);
  const haloM = new THREE.PointsMaterial({ size: GFX.real ? .55 : 1.3, map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); const HALO = new THREE.Points(hg, haloM); HALO.frustumCulled = false; HALO.visible = false; scene.add(HALO);
  VIS.push(() => { const k = Math.round(Math.max(0, (TOD.p - .5) / .5) * 20) / 20; if (k === last) return; last = k; bulbM.color.copy(OFF).lerp(ON, k).multiplyScalar(1 + k * .35); haloM.opacity = k * (GFX.real ? .5 : .85); HALO.visible = k > 0; });
  if (location.search.includes('dbg')) window.__bulbs = pts.length;
}
