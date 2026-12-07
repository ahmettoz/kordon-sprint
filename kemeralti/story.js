// Hikâye görevleri: elle yazılmış, karakterli. Dünyada turuncu ışık sütunu = görev veren.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, TICKS, SHOP_SPOTS, inkHull, $, rnd, pick } from './k.js';
import { CARS, addCar, curCar } from './cars.js';
import { unlockAlsancak } from './alsancak.js';
import { HOOKS } from './minigames.js';

let A = null;
export const STORY = { on: false, i: +(localStorage.getItem('km-hik') || 0) };
const ACC = 0xff5b1f;
const STAR_SVG = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#FF5B1F"/></svg>';
const TALK_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>';

// ---------- karakter + ışık sütunu ----------
function npc(shirt, hat, x, z, ry) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; scene.add(G);
  const m = (geo, c, px, py, pz) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(px, py, pz); G.add(o); return o; };
  m(new THREE.CapsuleGeometry(.34, .5, 4, 10), shirt, 0, 1.0, 0); m(new THREE.SphereGeometry(.29, 12, 10), 0xe3b48c, 0, 1.68, 0);
  if (hat) { m(new THREE.CylinderGeometry(.3, .32, .2, 12), hat, 0, 1.92, 0); m(new THREE.BoxGeometry(.5, .05, .3), hat, 0, 1.84, .25); }
  for (const s of [-1, 1]) { m(new THREE.CapsuleGeometry(.11, .45, 3, 8), 0x3e5566, s * .14, .35, 0); m(new THREE.SphereGeometry(.04, 6, 5), 0x2a2420, s * .1, 1.72, .26); }
  inkHull(G, .03); return G;
}
const beamM = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .32, depthWrite: false });
function beam(x, z) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 60, 16, 1, true), beamM); b.position.set(x, 30, z); scene.add(b); return b; }
function ringAt(x, z) { const r = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .8 })); r.position.set(x, .06, z); scene.add(r); return r; }

// ---------- görevler ----------
const SELIM = { ad: 'Selim Kaptan', x: -41, z: -56, ry: Math.PI / 2 }, DENIZ = { ad: 'Deniz', x: 50, z: -196, ry: 0 };
const M = [
  { who: SELIM, title: 'Kaptanın kasası', shirt: 0x2f5d8a, hat: 0xf6f6f2,
    intro: ['Evlat, yardım et! Taze balık kasamı çaldılar!', 'Kırmızı bir kamyonet, Kordon\'da tur atıyor. Bir araba bul, ona üç kere çarp, dursun!'],
    start: ramThief, done: ['Helal olsun evlat, kasam geri geldi!', 'Al bu senin. Alsancak\'taki yeğenim Deniz\'e de uğra, işi var.'], pay: 80, xp: 15, after: () => { localStorage.setItem('km-als', '1'); unlockAlsancak(true); A.float('ALSANCAK AÇILDI', H.x, 3, H.z, 'big'); A.unlock(); } },
  { who: DENIZ, title: 'Kahve krizi', shirt: 0xd96c9a, hat: 0,
    intro: ['Selam! Dayım seni çok övdü.', 'Kafenin kahvesi bitti, üç dükkândan paket topla. İki dakikan var, açılış saati!'],
    start: coffeeRun, done: ['Kurtardın beni! Kokuya bak, mis!', 'Yakında başka işler de var, bekle beni.'], pay: 110, xp: 20 },
];
const giver = {}; // aktif görev veren
function showGiver() {
  if (giver.G) { scene.remove(giver.G, giver.b); giver.G = null; }
  const m = M[STORY.i]; if (!m) return;
  giver.m = m; giver.G = npc(m.shirt, m.hat, m.who.x, m.who.z, m.who.ry); giver.b = beam(m.who.x, m.who.z);
}
HOOKS.push(() => { if (STORY.on || !giver.G || curCar()) return null; const m = giver.m; return Math.hypot(H.x - m.who.x, H.z - m.who.z) < 3 ? ['story', TALK_SVG, `${m.who.ad.toUpperCase()} · KONUŞ`, () => begin(m)] : null; });

let saved = null, cur = null, step = null; export const TGT = { x: 0, z: 0, on: false };
function begin(m) {
  STORY.on = true; cur = m; saved = { ic: $('oIc').innerHTML, tx: $('oTxt').textContent, hid: $('obj').hidden }; A.marks(false);
  A.talk(m.who.ad, m.intro); A.chime(2); giver.b.visible = false; m.start();
}
function finish(ok) {
  const m = cur; step = null; TGT.on = false;
  if (ok) { A.talk(m.who.ad, m.done); A.gain(m.pay, m.xp, H.x, 2, H.z); A.float(`GÖREV TAMAM · ${m.title}`, H.x, 3, H.z, 'big'); A.burstAt(H.x, 2, H.z, 60); A.kick(); A.coin();
    STORY.i++; localStorage.setItem('km-hik', STORY.i); m.after && m.after(); setTimeout(showGiver, 2500); }
  else { A.talk(m.who.ad, ['Olmadı be evlat… Tekrar dene, buradayım.']); giver.b.visible = true; }
  A.meterHide(); STORY.on = false; cur = null;
  if (saved) { if (saved.hid) $('obj').hidden = true; else A.setObj(saved.ic, saved.tx); saved = null; } A.marks(true);
}
// -- 1: hırsız kamyoneti durdur (3 çarpma), kasayı al, kaptana getir
function ramThief() {
  const th = addCar(-18.8, -150, Math.PI, { col: 0xc95b4a, traffic: true }); th.vmax = 12.5; th.v = 10; th.thief = true;
  // döngüde oyuncudan uzak bir yere koy
  th.s = 220; const b = beam(th.x, th.z); b.scale.set(.6, 1, .6); let hits = 0, crate = null, ring = null;
  A.setObj(STAR_SVG, 'Kırmızı kamyoneti durdur · 0/3');
  const onRam = e => { if (e.detail !== th || !step) return; if (performance.now() - (th.lastHit || 0) < 700) return; th.lastHit = performance.now(); hits++; A.float(`${hits}/3`, th.x, 3, th.z, 'big'); A.alert(); A.setObj(STAR_SVG, `Kırmızı kamyoneti durdur · ${hits}/3`);
    if (hits >= 3) { th.traffic = false; th.v = 0; th.G.userData.drv.visible = false; A.talk('Hırsız', ['Tamam tamam! Al kasanı, gidiyorum!']); removeEventListener('km-ram', onRam);
      crate = new THREE.Mesh(new THREE.BoxGeometry(.9, .5, .6), tm(0x9c7a5a)); crate.position.set(th.x + 2.2, .25, th.z); scene.add(crate); inkHull(crate, .03); ring = ringAt(crate.position.x, crate.position.z); A.setObj(STAR_SVG, 'Kasayı al'); } };
  addEventListener('km-ram', onRam);
  let got = false;
  step = (dt, t) => { b.position.set(th.x, 30, th.z); b.visible = hits < 3; TGT.on = true; if (hits < 3) { TGT.x = th.x; TGT.z = th.z; } else if (!got && crate) { TGT.x = crate.position.x; TGT.z = crate.position.z; } else { TGT.x = SELIM.x; TGT.z = SELIM.z; }
    if (crate && !got) { crate.rotation.y = t; if (Math.hypot(H.x - crate.position.x, H.z - crate.position.z) < 2.6) { got = true; scene.remove(crate, ring); A.pick(); A.burstAt(H.x, 1.4, H.z, 20); A.setObj(STAR_SVG, 'Kasayı Selim Kaptan\'a götür'); giver.b.visible = true; } }
    if (got && Math.hypot(H.x - SELIM.x, H.z - SELIM.z) < 4) { scene.remove(b); th.thief = false; finish(true); } };
}
// -- 2: Alsancak'ta 3 dükkândan kahve topla, süre 120 sn
function coffeeRun() {
  const spots = SHOP_SPOTS.filter(s => s.x > 6 && s.z < -150 && s.z > -400); const pickN = []; while (pickN.length < 3 && spots.length) { const s = spots.splice(Math.floor(rnd() * spots.length), 1)[0]; if (pickN.every(o => Math.hypot(o.x - s.x, o.z - s.z) > 30)) pickN.push(s); }
  const marks = pickN.map(s => ({ s, b: beam(s.x, s.z), r: ringAt(s.x, s.z), got: false })); let T = 120, n = 0;
  A.setObj(STAR_SVG, 'Kahve topla · 0/3');
  step = (dt) => { T -= dt; TGT.on = true; { let bd = 1e9; for (const k of marks) if (!k.got) { const d = Math.hypot(H.x - k.s.x, H.z - k.s.z); if (d < bd) { bd = d; TGT.x = k.s.x; TGT.z = k.s.z; } } if (bd === 1e9) { TGT.x = DENIZ.x; TGT.z = DENIZ.z; } } A.meter(`SÜRE ${Math.ceil(T)} sn`, T / 120);
    for (const k of marks) if (!k.got && Math.hypot(H.x - k.s.x, H.z - k.s.z) < 2.8) { k.got = true; n++; scene.remove(k.b, k.r); A.pick(); A.chime(n); A.burstAt(H.x, 1.5, H.z, 18); A.float(`Kahve ${n}/3`, H.x, 2.6, H.z, 'small'); A.setObj(STAR_SVG, n < 3 ? `Kahve topla · ${n}/3` : 'Deniz\'e dön'); if (n === 3) giver.b.visible = true; }
    if (n === 3 && Math.hypot(H.x - DENIZ.x, H.z - DENIZ.z) < 4) finish(true);
    if (T <= 0) { for (const k of marks) scene.remove(k.b, k.r); finish(false); } };
}
TICKS.push((dt, t) => { if (!A) return; if (giver.G) { giver.b.material.opacity = .26 + Math.sin(t * 3) * .08; giver.G.rotation.y += Math.atan2(Math.sin(Math.atan2(H.x - giver.m.who.x, H.z - giver.m.who.z) - giver.G.rotation.y), Math.cos(Math.atan2(H.x - giver.m.who.x, H.z - giver.m.who.z) - giver.G.rotation.y)) * Math.min(1, dt * 3); } if (step) { step(dt, t); if (TGT.on) $('oMeta').textContent = Math.round(Math.hypot(H.x - TGT.x, H.z - TGT.z)) + ' m'; } });
export function initStory(api) { A = api; if (STORY.i >= 1) { localStorage.setItem('km-als', '1'); unlockAlsancak(false); } showGiver(); }
if (location.search.includes('dbg')) window.__story = { STORY, M, begin: () => begin(M[STORY.i]) };
