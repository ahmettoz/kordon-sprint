// Hikâye görevleri: elle yazılmış, karakterli. Dünyada turuncu ışık sütunu = görev veren.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, CTRL, TICKS, SHOP_SPOTS, inkHull, walkable, $, rnd, pick } from './k.js';
import { CARS, addCar, curCar } from './cars.js';
import { unlockAlsancak } from './alsancak.js';
import { HOOKS } from './minigames.js';
import { PAS, DOCK } from './pasaport.js';
import { W, setStars } from './chaos.js';
import { PARK, unlockPark } from './park.js';
import { MODE } from './mode.js';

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
const NAIL = { ad: 'Komiser Nail', x: 24, z: -246.5, ry: Math.PI }, MERT = { ad: 'Mert', x: -11.5, z: -392, ry: -Math.PI / 2 };
const HASAN = { ad: 'Vapurcu Hasan', x: -53, z: PAS.z + 2.5, ry: Math.PI / 2 }, RIZA_P = { x: 27, z: -24.6 };
const SELIM2 = { ad: 'Selim Kaptan', x: -71, z: PAS.z - 2.5, ry: -Math.PI / 2 }, CEMAL = { ad: 'Kumrucu Cemal', x: 46, z: -1.5, ry: Math.PI }, NERMIN = { ad: 'Balonçu Nermin', x: 152, z: -246.5, ry: Math.PI };
const SELIM = { ad: 'Selim Kaptan', x: -41, z: -56, ry: Math.PI / 2 }, DENIZ = { ad: 'Deniz', x: 50, z: -196, ry: 0 };
const M = [
  { who: SELIM, title: 'Kaptanın kasası', shirt: 0x2f5d8a, hat: 0xf6f6f2,
    intro: ['Evlat, yardım et! Taze balık kasamı çaldılar!', 'Kırmızı bir kamyonet, Kordon\'da tur atıyor. Bir araba bul, ona üç kere çarp, dursun!'],
    start: ramThief, done: ['Helal olsun evlat, kasam geri geldi!', 'Al bu senin. Alsancak\'taki yeğenim Deniz\'e de uğra, işi var.'], pay: 80, xp: 15, after: () => { localStorage.setItem('km-als', '1'); unlockAlsancak(true); A.float('ALSANCAK AÇILDI', H.x, 3, H.z, 'big'); A.unlock(); } },
  { who: DENIZ, title: 'Kahve krizi', shirt: 0xd96c9a, hat: 0,
    intro: ['Selam! Dayım seni çok övdü.', 'Kafenin kahvesi bitti, üç dükkândan paket topla. İki dakikan var, açılış saati!'],
    start: coffeeRun, done: ['Kurtardın beni! Kokuya bak, mis!', 'Komiser Nail seni arıyormuş, ara sokakta bekliyor.'], pay: 110, xp: 20 },
  { who: NAIL, title: 'Kuyumcu hırsızı', shirt: 0x2f3b45, hat: 0x2f5d8a,
    intro: ['Bak sen, bizim yaramaz kurye! Ortalığı karıştırmayı iyi biliyorsun.', 'Bir kapkaççı kuyumcudan bilezik kaptı, şuradan kaçıyor! Yakala, bir yumrukla durdur!'],
    start: chaseThief, done: ['Aferin! Bu sefer kanunun yanındasın.', 'Kordon\'un ucunda Mert diye bir çocuk var, yarışçı. Ona dikkat et!'], pay: 130, xp: 25 },
  { who: MERT, title: 'Kordon yarışı', shirt: 0x1b1d21, hat: 0xff5b1f,
    intro: ['Kemeraltı\'nın kuryesi sen misin? Duydum seni.', 'Arabanla buraya gel, Kordon\'dan Alsancak\'a tur atacağız. 80 saniye!'],
    start: race, done: ['Vay be… Yendin beni. İzmir senin!', 'Pasaport iskelesinde Vapurcu Hasan seni arıyor.'], pay: 160, xp: 30 },
  { who: HASAN, title: 'Son vapur', shirt: 0xf6f6f2, hat: 0x2f3b45,
    intro: ['Evlat, vapur birazdan kalkıyor, yolcular aç!', 'Rıza Usta\'dan boyoz tepsisini kap, vapur kalkmadan getir. Çabuk ol!'],
    start: lastFerry, done: ['Yetiştin! Yolcular dua ediyor sana.', 'Selim Kaptan iskelenin ucunda seni bekliyor, acil dedi.'], pay: 140, xp: 25 },
  { who: SELIM2, title: 'Bayram kasası', shirt: 0x2f5d8a, hat: 0xf6f6f2,
    intro: ['Evlat, kaçakçılar bayram için aldığımız havai fişek kasasını çaldı!', 'Alsancak\'ta, arka caddenin ilerisinde yeşil kamyonette. Al kasayı, ama dikkat: polis seni hırsız sanar!', 'Polisi atlat, sonra kasayı buraya, tekneme getir.'],
    start: escapeRun, done: ['Hah! Bayram kurtuldu evlat!', 'Kemeraltı\'nda Kumrucu Cemal de yardım istiyormuş.'], pay: 180, xp: 35 },
  { who: CEMAL, title: 'Kumru seferi', shirt: 0xe9c46a, hat: 0xd96c9a,
    intro: ['Siparişler yağıyor, yetişemiyorum!', 'Beş kumru, beş adres, sırayla. Bisiklet de olur, araba da. 100 saniye, hadi!'],
    start: kumruRun, done: ['Sen var ya, İzmir\'in en hızlı kuryesisin!', 'Kültürpark açıldı! Alsancak\'ın doğusunda, Balonçu Nermin seni arıyor.'], pay: 150, xp: 30, after: () => unlockPark(true) },
  { who: NERMIN, title: 'Kaçan balonlar', shirt: 0xa8d5e2, hat: 0xff8a5b,
    intro: ['Rüzgâr bütün balonlarımı kaçırdı!', 'Parkın dört bir yanına dağıldılar. 90 saniyede 6 balonu topla, çocuklar bekliyor!'],
    start: balloonRun, done: ['Oh be! Çocuklar çok sevinecek.', 'Şimdilik bu kadar, yeni işler yakında!'], pay: 160, xp: 30 },
];
export const giver = {}; // aktif görev veren
function showGiver() {
  if (giver.G) { scene.remove(giver.G, giver.b); giver.G = null; }
  const m = M[STORY.i]; if (!m || MODE.exp) return; // tek mod: körfeze odak, kovalamaca görevleri yok
  giver.m = m; giver.G = npc(m.shirt, m.hat, m.who.x, m.who.z, m.who.ry); giver.b = beam(m.who.x, m.who.z);
}
HOOKS.push(() => { if (STORY.on || !giver.G || curCar()) return null; const m = giver.m; return Math.hypot(H.x - m.who.x, H.z - m.who.z) < 3 ? ['story', TALK_SVG, `${m.who.ad.toLocaleUpperCase('tr')} · KONUŞ`, () => begin(m)] : null; });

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
  th.s = 220; th.loop = undefined; const b = beam(th.x, th.z); b.scale.set(.6, 1, .6); let hits = 0, crate = null, ring = null;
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
// -- 3: kapkaççıyı yaya kovala, yumrukla (ya da arabayla) durdur, bileziği Nail'e getir
function chaseThief() {
  const R = { x: NAIL.x + 10, z: NAIL.z, h: Math.PI / 2, v: 0, G: npc(0x6b4f3a, 0x1b1d21, NAIL.x + 10, NAIL.z, Math.PI / 2), ko: 0, t: 0, ph: 0 }; const b = beam(R.x, R.z); b.scale.set(.5, 1, .5);
  let bag = null, ring = null, got = false; A.setObj(STAR_SVG, 'Kapkaççıyı yakala'); A.alert();
  const down = () => { if (R.ko) return; R.ko = 1; A.float('Ahh! Tamam!', R.x, 2.6, R.z, 'big'); A.kick(); A.burstAt(R.x, 1.2, R.z, 24); A.tone(140, 0, .12, 'square', .12, 60);
    bag = new THREE.Mesh(new THREE.TorusGeometry(.22, .07, 8, 16), tm(0xe9c46a)); bag.position.set(R.x + 1.2, .5, R.z); scene.add(bag); ring = ringAt(bag.position.x, bag.position.z); A.setObj(STAR_SVG, 'Bileziği al'); };
  const onPunch = e => { const d = e.detail; if (Math.hypot(d.x - R.x, d.z - R.z) < 1.4) { down(); removeEventListener('km-punch', onPunch); } };
  addEventListener('km-punch', onPunch);
  step = (dt, t) => { R.t += dt; TGT.on = true;
    if (!R.ko) { const dx = R.x - H.x, dz = R.z - H.z, d = Math.hypot(dx, dz);
      if (CTRL.car && H.v > 3 && d < 2.4) { down(); removeEventListener('km-punch', onPunch); }
      // kaç: oyuncudan uzağa, yürünebilir yönü seç
      const away = Math.atan2(dx, dz); let best = R.h, bs = -1e9;
      for (let k = -6; k <= 6; k++) { const a = away + k * .35, px = R.x + Math.sin(a) * 3, pz = R.z + Math.cos(a) * 3; if (!walkable(px, pz, .4)) continue; const sc = -Math.abs(k) * .3 - Math.abs(Math.atan2(Math.sin(a - R.h), Math.cos(a - R.h))) * .8; if (sc > bs) { bs = sc; best = a; } }
      R.h += Math.atan2(Math.sin(best - R.h), Math.cos(best - R.h)) * Math.min(1, dt * 6);
      const vmax = d > 30 ? 3 : R.t > 22 ? 4.6 : 6.1; R.v += (vmax - R.v) * Math.min(1, dt * 3);
      const nx = R.x + Math.sin(R.h) * R.v * dt, nz = R.z + Math.cos(R.h) * R.v * dt; if (walkable(nx, nz, .3)) { R.x = nx; R.z = nz; } else R.h += 1.2 * dt * 4;
      R.ph += dt * R.v * 2.6; R.G.position.set(R.x, Math.abs(Math.cos(R.ph)) * .08, R.z); R.G.rotation.set(.18, R.h, 0);
      b.position.set(R.x, 30, R.z); TGT.x = R.x; TGT.z = R.z;
      if (d > 90) { removeEventListener('km-punch', onPunch); scene.remove(R.G, b); finish(false); } }
    else { R.G.rotation.x += (-Math.PI / 2 - R.G.rotation.x) * Math.min(1, dt * 10); R.G.position.y = .3; b.visible = false;
      if (bag && !got) { bag.rotation.y = t * 3; TGT.x = bag.position.x; TGT.z = bag.position.z; if (Math.hypot(H.x - bag.position.x, H.z - bag.position.z) < 2.4) { got = true; scene.remove(bag, ring); A.pick(); A.chime(3); A.setObj(STAR_SVG, 'Bileziği Komiser Nail\'e götür'); giver.b.visible = true; } }
      if (got) { TGT.x = NAIL.x; TGT.z = NAIL.z; if (R.t > 0 && R.G.parent && Math.hypot(H.x - R.x, H.z - R.z) > 25) scene.remove(R.G); if (Math.hypot(H.x - NAIL.x, H.z - NAIL.z) < 4) { scene.remove(R.G); finish(true); } } } };
}
// -- 4: arabayla kontrol noktalı yarış (Kordon → Alsancak → Kordon), 80 sn
const RACE = [[-22, -330], [-22, -262], [10, -250], [50, -250], [105, -238], [105, -162], [60, -150], [0, -150], [-22, -120], [-22, -50]];
function race() {
  let i = -1, T = 80, cd = 0; const gm = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .75 }); const gate = new THREE.Mesh(new THREE.TorusGeometry(4.2, .3, 8, 32), gm); scene.add(gate); gate.visible = false;
  if (!CARS.some(c => !c.traffic && !c.police && Math.hypot(c.x - MERT.x, c.z - MERT.z) < 25)) addCar(-15.4, MERT.z + 9, Math.PI, { col: 0xff5b1f });
  A.setObj(STAR_SVG, 'Arabaya bin, Mert\'in yanına gel'); TGT.x = MERT.x; TGT.z = MERT.z;
  const place = () => { const [x, z] = RACE[i], [px, pz] = i ? RACE[i - 1] : [MERT.x - 6, MERT.z]; gate.position.set(x, 4.2, z); gate.rotation.y = Math.atan2(x - px, z - pz); gate.visible = true; TGT.x = x; TGT.z = z; };
  step = (dt, t) => { TGT.on = true;
    if (i < 0) { if (CTRL.car && Math.hypot(H.x - MERT.x, H.z - MERT.z) < 12) { cd += dt; if (cd === dt) { A.setObj(STAR_SVG, 'Hazır ol…'); } const k = 3 - Math.floor(cd); if (k !== step.k && k > 0) { step.k = k; A.float(String(k), H.x, 3, H.z, 'big'); A.tick(); } if (cd >= 3) { i = 0; place(); A.float('BAŞLA!', H.x, 3, H.z, 'big'); A.whoosh(); A.chime(4); A.setObj(STAR_SVG, `Kontrol noktası 1/${RACE.length}`); } } else cd = 0; return; }
    T -= dt; A.meter(`YARIŞ ${Math.ceil(T)} sn`, T / 80); gate.rotation.z = t; gm.opacity = .6 + Math.sin(t * 6) * .2;
    const [x, z] = RACE[i]; if (Math.hypot(H.x - x, H.z - z) < 6) { i++; A.chime(Math.min(7, i)); A.burstAt(x, 3, z, 26); A.kick();
      if (i >= RACE.length) { scene.remove(gate); finish(true); return; } place(); A.setObj(STAR_SVG, `Kontrol noktası ${i + 1}/${RACE.length}`); }
    if (T <= 0) { scene.remove(gate); finish(false); } };
}
// -- 5: Rıza Usta'dan boyoz al, vapur kalkmadan iskeleye yetiştir
function lastFerry() {
  let T = 80, got = false; const b = beam(RIZA_P.x, RIZA_P.z), r = ringAt(RIZA_P.x, RIZA_P.z); A.setObj(STAR_SVG, 'Rıza Usta\'dan boyozu al');
  step = (dt) => { T -= dt; TGT.on = true; A.meter(`VAPUR ${Math.ceil(T)} sn`, T / 80);
    if (!got) { TGT.x = RIZA_P.x; TGT.z = RIZA_P.z; if (Math.hypot(H.x - RIZA_P.x, H.z - RIZA_P.z) < 3.2) { got = true; scene.remove(b, r); A.pick(); A.chime(3); A.burstAt(H.x, 1.5, H.z, 20); A.talk('Rıza Abi', ['Al evlat, sıcak sıcak! Uç!']); A.setObj(STAR_SVG, 'Boyozu iskeleye yetiştir'); giver.b.visible = true; } }
    else { TGT.x = HASAN.x; TGT.z = HASAN.z; if (Math.hypot(H.x - HASAN.x, H.z - HASAN.z) < 4) { finish(true); DOCK.leave = .01; A.tone(150, 0, 1.4, 'sawtooth', .06, 140); A.tone(110, .02, 1.4, 'square', .03, 108); } }
    if (T <= 0) { if (!got) scene.remove(b, r); DOCK.leave = .01; finish(false); } };
}
// -- 6: kaçak kasayı al, 3 yıldızla polisi atlat, iskeledeki tekneye götür
const VAN = { x: 120, z: -342.6 };
function escapeRun() {
  if (!escapeRun.van) escapeRun.van = addCar(VAN.x, VAN.z, Math.PI / 2, { col: 0x6e8f4e });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(.9, .6, .7), tm(0xc95b4a)); crate.position.set(VAN.x - 1, .3, VAN.z - 3.6); scene.add(crate); inkHull(crate, .03); const r = ringAt(crate.position.x, crate.position.z), b = beam(crate.position.x, crate.position.z);
  let st = 0; A.setObj(STAR_SVG, 'Yeşil kamyonetteki kasayı al'); giver.b.visible = false;
  step = (dt, t) => { TGT.on = true;
    if (st === 0) { TGT.x = crate.position.x; TGT.z = crate.position.z; crate.rotation.y = t; if (Math.hypot(H.x - crate.position.x, H.z - crate.position.z) < 2.6) { st = 1; scene.remove(crate, r, b); A.pick(); setStars(3); A.talk('Polis', ['Dur! Kaçak kasa! Yakalayın şunu!']); A.setObj(STAR_SVG, 'Polisi atlat'); } }
    else if (st === 1) { TGT.on = false; if (W.busted) { finish(false); return; } if (W.stars === 0) { st = 2; A.chime(4); A.float('Atlattın!', H.x, 3, H.z, 'big'); A.setObj(STAR_SVG, 'Kasayı Selim Kaptan\'ın teknesine götür'); giver.b.visible = true; } }
    else { if (W.busted) { finish(false); return; } TGT.x = SELIM2.x; TGT.z = SELIM2.z; if (W.stars > 0) { st = 1; A.setObj(STAR_SVG, 'Polisi atlat'); giver.b.visible = false; return; } if (Math.hypot(H.x - SELIM2.x, H.z - SELIM2.z) < 4) finish(true); } };
}
// -- 7: Konak çevresinde sırayla 5 kumru teslimatı (100 sn)
const KUMRU = [[44, -6], [80, -4], [12, 24], [-38, -62], [-11, -118]];
function kumruRun() {
  let i = 0, T = 100; const r = ringAt(...KUMRU[0]), b = beam(...KUMRU[0]); A.setObj(STAR_SVG, 'Kumru 1/5');
  step = (dt, t) => { T -= dt; TGT.on = true; A.meter(`KUMRU ${Math.ceil(T)} sn`, T / 100); const [x, z] = KUMRU[Math.min(i, KUMRU.length - 1)]; TGT.x = x; TGT.z = z;
    if (i < KUMRU.length && Math.hypot(H.x - x, H.z - z) < 3) { i++; A.coin(); A.chime(i); A.burstAt(x, 1.6, z, 22); A.float(`Kumru ${i}/5`, x, 2.6, z, 'small');
      if (i >= KUMRU.length) { scene.remove(r, b); A.setObj(STAR_SVG, 'Cemal\'e dön'); KUMRU.done = 1; } else { r.position.set(KUMRU[i][0], .06, KUMRU[i][1]); b.position.set(KUMRU[i][0], 30, KUMRU[i][1]); A.setObj(STAR_SVG, `Kumru ${i + 1}/5`); } }
    if (i >= KUMRU.length) { TGT.x = CEMAL.x; TGT.z = CEMAL.z; giver.b.visible = true; if (Math.hypot(H.x - CEMAL.x, H.z - CEMAL.z) < 4) finish(true); }
    if (T <= 0) { scene.remove(r, b); finish(false); } };
}
// -- 8: Kültürpark'ta kaçan 6 balon (90 sn)
function balloonRun() {
  const C = [0xd96c9a, 0xff8a5b, 0xa8d5e2, 0xe9c46a, 0x9baa6b, 0xff5b1f], P = [[150, -226], [176, -192], [202, -230], [214, -196], [186, -158], [158, -172]];
  const B = P.map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); const b = new THREE.Mesh(new THREE.SphereGeometry(.55, 14, 12).scale(1, 1.2, 1), tm(C[i])); b.position.y = 2.6; g.add(b);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 2, 4), tm(0x2a2420)); st.position.y = 1.1; g.add(st); inkHull(b, .03); scene.add(g); return { g, x, z, ph: i, got: false, bm: beam(x, z) }; });
  let n = 0, T = 90; A.setObj(STAR_SVG, 'Balon topla · 0/6');
  const clean = () => B.forEach(o => scene.remove(o.g, o.bm));
  step = (dt, t) => { T -= dt; A.meter(`BALON ${Math.ceil(T)} sn`, T / 90); let bd = 1e9;
    for (const o of B) { if (o.got) continue; o.g.position.y = Math.sin(t * 1.6 + o.ph) * .25; o.g.rotation.z = Math.sin(t + o.ph) * .1; const d = Math.hypot(H.x - o.x, H.z - o.z); if (d < bd) { bd = d; TGT.x = o.x; TGT.z = o.z; }
      if (d < 2.4) { o.got = true; n++; scene.remove(o.g, o.bm); A.pick(); A.chime(n); A.burstAt(o.x, 2.4, o.z, 24); A.float(`Balon ${n}/6`, o.x, 3, o.z, 'small'); A.setObj(STAR_SVG, n < 6 ? `Balon topla · ${n}/6` : 'Nermin\'e dön'); if (n === 6) giver.b.visible = true; } }
    TGT.on = true; if (n === 6) { TGT.x = NERMIN.x; TGT.z = NERMIN.z; if (Math.hypot(H.x - NERMIN.x, H.z - NERMIN.z) < 4) { clean(); finish(true); return; } }
    if (T <= 0) { clean(); finish(false); } };
}
TICKS.push((dt, t) => { if (!A) return; if (giver.G) { giver.b.material.opacity = .26 + Math.sin(t * 3) * .08; giver.G.rotation.y += Math.atan2(Math.sin(Math.atan2(H.x - giver.m.who.x, H.z - giver.m.who.z) - giver.G.rotation.y), Math.cos(Math.atan2(H.x - giver.m.who.x, H.z - giver.m.who.z) - giver.G.rotation.y)) * Math.min(1, dt * 3); } if (step) { step(dt, t); if (TGT.on) $('oMeta').textContent = Math.round(Math.hypot(H.x - TGT.x, H.z - TGT.z)) + ' m'; } });
export function initStory(api) { A = api; if (STORY.i >= 1) { localStorage.setItem('km-als', '1'); unlockAlsancak(false); } showGiver(); }
if (location.search.includes('dbg')) window.__story = { STORY, M, begin: () => begin(M[STORY.i]), RACE };
