// Taksi işi: sarı taksiye binince yolcu taşırsın. El sallayan yolcuyu al, hedefe götür; hızlı ve kazasız = bahşiş.
import { MODE } from './mode.js';
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, TICKS, ZONES, walkable, inkHull, $, rnd } from './k.js';
import { curCar } from './cars.js';
import { STORY, TGT } from './story.js';

let A = null;
const TAXI_SVG = '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="8" rx="2" fill="#f2c230"/><rect x="9" y="5" width="6" height="3" rx="1" fill="#2a2420"/><circle cx="7.5" cy="17.5" r="2" fill="#2a2420"/><circle cx="16.5" cy="17.5" r="2" fill="#2a2420"/></svg>';
const SPOTS = () => { const s = [[-11, -60], [-11, -120], [-11, -180], [-11, -300], [-11, -380], [-38, -90], [-38, -240], [-38, -330], [-20, 20], [10, -20], [30, 20], [-30, -10], [-50, -205]];
  if (!ZONES.find(z => z.n === 'Kıbrıs Şehitleri').locked) s.push([50, -180], [50, -280], [50, -380], [30, -250], [80, -150], [100, -345], [70, -250]); return s; };
const PASS_C = [0xd96c9a, 0x6f9fb3, 0x9baa6b, 0xe9c46a, 0xb79ac4];
function passenger(x, z) { const G = new THREE.Group(); G.position.set(x, 0, z); scene.add(G); const m = (geo, c, px, py, pz) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(px, py, pz); G.add(o); return o; };
  m(new THREE.CapsuleGeometry(.3, .45, 4, 10), PASS_C[Math.floor(rnd() * PASS_C.length)], 0, 1.0, 0); m(new THREE.SphereGeometry(.27, 12, 10), 0xe3b48c, 0, 1.6, 0); m(new THREE.SphereGeometry(.28, 12, 8, 0, 6.3, 0, 1.3), 0x3a2c25, 0, 1.64, -.02);
  for (const s of [-1, 1]) m(new THREE.CapsuleGeometry(.1, .42, 3, 8), 0x3e5566, s * .13, .38, 0);
  const arm = m(new THREE.CapsuleGeometry(.08, .38, 3, 8).translate(0, .27, 0), 0xe3b48c, .38, 1.3, 0); inkHull(G, .03); G.userData.arm = arm; return G; }
const beamM = new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: .35, depthWrite: false });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 50, 14, 1, true), beamM); beam.visible = false; scene.add(beam);
const F = { on: false, st: 0, p: null, to: null, T: 0, t: 0, fare: 0, hits: 0, n: 0 };
let saved = null;
function pickSpot(minD) { const s = SPOTS().filter(([x, z]) => Math.hypot(x - H.x, z - H.z) > minD && walkable(x, z)); return s.length ? s[Math.floor(rnd() * s.length)] : null; }
function startShift() { F.on = true; STORY.on = true; saved = { ic: $('oIc').innerHTML, tx: $('oTxt').textContent, hid: $('obj').hidden }; A.marks(false); A.float('TAKSİ İŞİ', H.x, 3, H.z, 'big'); A.chime(2); nextFare(); }
function endShift() { F.on = false; F.st = 0; STORY.on = false; TGT.on = false; beam.visible = false; if (F.p) { scene.remove(F.p); F.p = null; } A.meterHide();
  if (saved) { if (saved.hid) $('obj').hidden = true; else A.setObj(saved.ic, saved.tx); saved = null; } A.marks(true); if (F.n) A.float(`Bugün ${F.n} yolcu`, H.x, 3, H.z, 'small'); F.n = 0; }
function nextFare() { const s = pickSpot(40); if (!s) return endShift(); F.st = 1; F.p = passenger(s[0], s[1]); F.p.position.set(s[0], 0, s[1]); F.pos = s; beam.position.set(s[0], 25, s[1]); beam.visible = true; TGT.x = s[0]; TGT.z = s[1]; TGT.on = true; A.setObj(TAXI_SVG, 'El sallayan yolcuyu al'); }
addEventListener('km-ram', () => { if (F.on && F.st === 2) { F.hits++; A.float('Yavaş be usta!', H.x, 2.6, H.z, 'small'); } });
TICKS.push((dt, t) => {
  if (!A) return; const c = curCar();
  if (!F.on) { if (c && c.taxi && !STORY.on && !MODE.exp) startShift(); return; }
  if (!c || !c.taxi) return endShift();
  beamM.opacity = .28 + Math.sin(t * 4) * .08;
  if (F.st === 1) { F.p.userData.arm.rotation.z = -2.6 + Math.sin(t * 9) * .4; F.p.rotation.y = Math.atan2(H.x - F.pos[0], H.z - F.pos[1]);
    const d = Math.hypot(H.x - F.pos[0], H.z - F.pos[1]); if (d < 5.5 && H.v < 2.5) { scene.remove(F.p); F.p = null; A.pick(); A.ring();
      const to = pickSpot(90) || pickSpot(50); if (!to) return endShift(); F.to = to; F.st = 2; F.hits = 0; F.t = 0; const dist = Math.hypot(to[0] - H.x, to[1] - H.z); F.T = Math.round(dist / 8 + 14); F.fare = Math.round((12 + dist * .12) / 5) * 5;
      beam.position.set(to[0], 25, to[1]); TGT.x = to[0]; TGT.z = to[1]; A.talk('Yolcu', [rnd() < .5 ? 'Merhaba usta, acelem var!' : 'Usta beni oraya bırakır mısın?']); A.setObj(TAXI_SVG, `Yolcuyu bırak · ₺${F.fare}`); } }
  else if (F.st === 2) { F.t += dt; A.meter(`BAHŞİŞ ${Math.max(0, Math.ceil(F.T - F.t))} sn`, Math.max(0, 1 - F.t / F.T));
    const d = Math.hypot(H.x - F.to[0], H.z - F.to[1]); if (d < 6.5 && H.v < 2.5) { const tip = Math.max(0, (F.t < F.T ? 10 + Math.round((F.T - F.t) / 2) : 0) - F.hits * 5); const pay = F.fare + tip; F.n++;
      A.gain(pay, 4, H.x, 2, H.z); A.burstAt(H.x, 1.6, H.z, 30); A.coin(); A.float(tip ? `₺${F.fare} + bahşiş ₺${tip}` : `₺${F.fare}`, H.x, 2.8, H.z, 'big'); A.talk('Yolcu', [tip ? 'Uçtuk resmen, eline sağlık!' : F.hits ? 'Bir daha binmem sana!' : 'Sağ ol usta.']); A.meterHide(); F.st = 0; beam.visible = false; TGT.on = false; setTimeout(() => { if (F.on) nextFare(); }, 1800); } }
});
export function initTaxi(api) { A = api; }
