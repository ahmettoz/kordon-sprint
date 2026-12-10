// Mahallenin insanları: yanına gidince sıcak bir laf atarlar (görev yok). Bir de peşine takılan sokak kedileri.
import * as THREE from '../js/three.module.min.js';
import { scene, camera, tm, H, TICKS, SOLIDS, mergeStatic, inkHull, rnd , CTRL } from './k.js';
import { STORY } from './story.js';
import { newAnim, newPose, stepPose, applyRig, react, talkingAt } from './anim.js';

let A = null;
const PEOPLE = [
  { ad: 'Gevrekçi Recep', x: -20, z: 10, ry: 0, sh: 0xc95b4a, hat: 0xf6efe2, l: ['Gevreeek! Taze gevrek!', 'Simit değil evlat, gevrek! İzmir\'deyiz.', 'Bir gevrek, bir çay. Gerisi boş.'] },
  { ad: 'Çaycı Murat', x: 80, z: -2.8, ry: 0, sh: 0xf6efe2, hat: 0x2a2420, l: ['Çay demlendi, otur bir bardak iç!', 'Tavşan kanı, ince belli. Başka türlüsü olmaz.', 'Acele işe şeytan karışır derler.'] },
  { ad: 'Balıkçı Necati', x: -42.6, z: -64, ry: -Math.PI / 2, sh: 0x7b8fa0, hat: 0x9baa6b, l: ['Bugün çupra vurmaz, havadan belli.', 'Oltayı atarsın, gerisi sabır.', 'Kordon\'da balık tutmak terapidir evlat.'] },
  { ad: 'Kapıcı Saniye', x: -9.6, z: -182, ry: Math.PI / 2, sh: 0xd96c9a, hat: 0xe9c46a, l: ['Asansör yine bozuk, merdiven sağlıktır!', 'Sabah ekmeği aldın mı yavrum?', 'Bu apartmanın bütün haberleri bende.'] },
  { ad: 'Martı Kaptan', x: -60, z: -199.5, ry: Math.PI, sh: 0x2f5d8a, hat: 0xf6f6f2, l: ['Vapurun düdüğünü duydun mu? Ah o ses!', 'Deniz kaçmaz evlat, sen yavaş ol.', 'Martılar benim tayfam, simidimi yerler.'] },
  { ad: 'Öğrenci Ece', x: 52.6, z: -330, ry: -Math.PI / 2, sh: 0xa8d5e2, hat: 0xff8a5b, l: ['Vize haftası ama Alsancak\'ta kahve şart.', 'Gün batımını Kordon\'da izlemeyen İzmirli değildir.', 'Boyozu yumurtasız yiyen çıkarsa haber ver!'] },
  { ad: 'Kedici Halil', x: 160, z: -200, ry: Math.PI / 2, sh: 0x9baa6b, hat: 0x6e5a4a, l: ['Bu parkın kedileri benden sorulur.', 'Cebimde mama, peşimde yirmi kedi.', 'Fuar zamanı burası bambaşka olur.'] },
];
// gövdeler tek seferde birleştirilir (az çizim çağrısı); konuşma balonları ayrı
const LG = new THREE.Group(); scene.add(LG);
const add = (geo, c, x, y, z, p, rx = 0) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); o.rotation.x = rx; p.add(o); return o; };
for (const P of PEOPLE) {
  const G = new THREE.Group(); G.position.set(P.x, 0, P.z); G.rotation.y = P.ry; LG.add(G);
  add(new THREE.CapsuleGeometry(.33, .5, 4, 10), P.sh, 0, 1.0, 0, G); add(new THREE.SphereGeometry(.29, 12, 10), 0xe3b48c, 0, 1.66, 0, G);
  add(new THREE.SphereGeometry(.3, 12, 6, 0, 6.3, 0, 1.3), P.hat, 0, 1.72, 0, G);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(.11, .45, 3, 6), 0x3e5566, s * .14, .35, 0, G); add(new THREE.CapsuleGeometry(.08, .4, 3, 6), P.sh, s * .4, 1.0, .05, G, -.2); }
  SOLIDS.push([P.x, P.z, .55]);
}
inkHull(mergeStatic(LG), .03);
const bubG = new THREE.Group(), bubM = new THREE.MeshBasicMaterial({ color: 0xffffff }), dotM = new THREE.MeshBasicMaterial({ color: 0x2a2420 });
for (const P of PEOPLE) { const b = new THREE.Group(); b.position.set(P.x, 2.45, P.z); const s = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 8).scale(1.5, 1, .5), bubM); b.add(s); for (let i = -1; i <= 1; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 4), dotM); d.position.set(i * .13, 0, .13); b.add(d); } bubG.add(b); P.b = b; P.cool = 0; P.i = Math.floor(rnd() * 3); }
scene.add(bubG);

// ---------- sokak kedileri ----------
const CAT_C = [0xe39b54, 0x5a5552, 0xf6efe2, 0x2a2420];
const CATS = [[4, 20], [-30, -40], [30, -150], [176, -230], [-20, -300]].map(([x, z], i) => {
  const G = new THREE.Group(), c = CAT_C[i % 4]; G.position.set(x, 0, z); scene.add(G);
  add(new THREE.CapsuleGeometry(.14, .34, 3, 8), c, 0, .26, 0, G, Math.PI / 2); add(new THREE.SphereGeometry(.15, 10, 8), c, 0, .42, .26, G);
  for (const s of [-1, 1]) { const e = add(new THREE.ConeGeometry(.06, .12, 4), c, s * .08, .56, .26, G); }
  const tail = add(new THREE.CylinderGeometry(.03, .025, .4, 5), c, 0, .42, -.3, G, -.5);
  inkHull(G, .02); return { G, tail, x, z, hx: x, hz: z, h: rnd() * 6, st: 0, t: 0, meow: 0 };
});
function meow() { if (A) { A.tone(700, 0, .28, 'triangle', .05, 1100); A.tone(1050, .2, .3, 'triangle', .04, 600); } }
TICKS.push((dt, t) => {
  if (!A) return;
  for (const P of PEOPLE) if (P.rig) liveLocal(P, dt, t); // canlı: mesleğine göre uğraş + bakış + konuşma jesti (rig gelince)
  for (const P of PEOPLE) { P.cool -= dt; const d = Math.hypot(H.x - P.x, H.z - P.z); P.b.visible = P.cool <= 0 && d < 30; P.b.position.y = 2.45 + Math.sin(t * 2 + P.x) * .06; P.b.lookAt(camera.position);
    if (P.cool <= 0 && d < 3.2 && !STORY.on) { P.cool = 25; A.talk(P.ad, [P.l[P.i++ % P.l.length]], { x: P.x, z: P.z, y: 2.3 }); A.chime(1); } }
  for (const C of CATS) { const d = Math.hypot(H.x - C.x, H.z - C.z); C.t -= dt; C.tail.rotation.z = Math.sin(t * 3 + C.hx) * .4;
    if (C.st === 0 && d < 6) { C.st = 1; C.t = 9; meow(); }
    let tx = C.hx + Math.sin(t * .2 + C.hz) * 2, tz = C.hz + Math.cos(t * .17 + C.hx) * 2, sp = .8;
    if (C.st === 1) { if (C.t <= 0 || d > 16) { C.st = 2; C.t = 20; meow(); } else { tx = H.x - Math.sin(H.h) * 1.4; tz = H.z - Math.cos(H.h) * 1.4; sp = Math.max(1.2, H.v * 1.05); } }
    if (C.st === 2 && C.t <= 0) C.st = 0;
    const dx = tx - C.x, dz = tz - C.z, L = Math.hypot(dx, dz);
    if (L > .3) { const s = Math.min(L, sp * dt); C.x += dx / L * s; C.z += dz / L * s; C.h = Math.atan2(dx, dz); }
    C.G.position.set(C.x, Math.abs(Math.sin(t * 9)) * .03 * (L > .3 ? 1 : 0), C.z); C.G.rotation.y = C.h; }
});
// her yerlinin sürekli uğraşı: gevrekçi bağırır, çaycı tepsi taşır, kapıcı süpürür, öğrenci telefona bakar...
const ACT = { 'Gevrekçi Recep': 'call', 'Çaycı Murat': 'tray', 'Balıkçı Necati': 'fish', 'Kapıcı Saniye': 'sweep', 'Martı Kaptan': 'back', 'Öğrenci Ece': 'phone', 'Kedici Halil': 'feed' };
const OLD = { 'Balıkçı Necati': 1, 'Martı Kaptan': 1, 'Kedici Halil': 1 };
function liveLocal(P, dt, t) {
  const d = Math.hypot(H.x - P.x, H.z - P.z); if (d > 60) return; // uzaktakiler donar (ucuz)
  if (!P.A) { P.A = newAnim(OLD[P.ad] ? 'old' : P.ad === 'Öğrenci Ece' ? 'young' : 'adult', 900 + P.x * 7); P.Q = newPose(); P.wv = 0; }
  const tk = talkingAt(P.x, P.z, 1.6), near = d < 6 && !CTRL.car;
  if (near && !P.seen) { P.seen = 1; react(P.A, d < 4 ? 'wave' : 'nod'); } if (d > 12) P.seen = 0;
  const look = near ? Math.atan2(H.x - P.x, H.z - P.z) - P.ry : null;
  applyRig(P.rig, stepPose(P.A, P.Q, dt, t, { v: 0, talk: !!tk, mouth: tk === 2, act: near && !tk && P.ad === 'Öğrenci Ece' ? null : ACT[P.ad], lookYaw: look === null ? null : Math.atan2(Math.sin(look), Math.cos(look)) }));
}
export function initLocals(api) { A = api; }
if (location.search.includes('dbg')) window.__loc = { PEOPLE, CATS };
