// 7 günlük hikâye: her gün bir İzmirli bir semtte o günün temizlik yöntemini öğretir.
// Gündüz, günün işi bitene kadar sürer (saat 15:30'da bekler). İş bitince güneş batar, akşam/gece, evde uyu → ertesi gün.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, TICKS, inkHull, CTRL } from './k.js';
import { newAnim, newPose, stepPose, applyRig, react, talkingAt } from './anim.js';
import { HOOKS } from './minigames.js';
import { CLOCK } from './tod.js';
import { HOME, onNewDay } from './home.js';
import { addCar } from './cars.js';
import { addEvidence, hasPage, showPageFor, PAGES } from './dava.js';
import { KZ, SRC, addClean, clustersDone, clusterGoal } from './korfez.js';
import { PRE } from './vaka.js';

let A = null;
const LS = k => 'km-d-' + k;
const st = JSON.parse(localStorage.getItem(LS('st')) || '{}'); // { done: {gün: 1|2}, junk, ferry, afis: [] }
st.done = st.done || {}; st.afis = st.afis || []; st.walk = st.walk || {}; st.dance = st.dance || {}; st.met = st.met || {}; st.samp = st.samp || [];
const save = () => localStorage.setItem(LS('st'), JSON.stringify(st));
const QUAY = { x: -43, z: -190 };
const smallSrc = () => SRC.filter(s => !s.big);
const meles = () => SRC.find(s => s.big);
const ikLeft = () => (window.__ikLeft ? window.__ikLeft() : []);
const near = (list) => { let b = null, bd = 1e9; for (const o of list) { const d = Math.hypot(o.x - H.x, o.z - H.z); if (d < bd) { bd = d; b = o; } } return b; };

// afiş yerleri (6. gün)
const AFIS = [{ x: 158, z: -205 }, { x: 196, z: -236 }, { x: 62, z: -196 }, { x: -11, z: -250 }];
const afisM = AFIS.map((p, i) => {
  const G = new THREE.Group(); G.position.set(p.x, 0, p.z); G.visible = false; scene.add(G);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.6, 6), tm(0x3a3f46)); post.position.y = 1.3; G.add(post);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const g = cv.getContext('2d'); g.fillStyle = '#5cc3dc'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#fff'; g.font = '700 40px Geist, Arial'; g.textAlign = 'center';
  ['KÖRFEZ', 'İÇİN', 'KORDON\'DA', 'BULUŞALIM'].forEach((t, k) => g.fillText(t, 128, 70 + k * 52)); g.font = '500 22px Geist, Arial'; g.fillText('PAZAR · GÜN BATIMI', 128, 296);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.38), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); board.position.y = 2.1; board.visible = st.afis.includes(i); G.add(board);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9c46a, transparent: true, opacity: .8 })); ring.position.y = .05; ring.visible = !st.afis.includes(i); G.add(ring);
  inkHull(G, .02); return { G, board, ring };
});
const POSTER_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
HOOKS.unshift(() => {
  if (!A || CLOCK.day !== 6) return null;
  for (let i = 0; i < AFIS.length; i++) if (!st.afis.includes(i) && Math.hypot(H.x - AFIS[i].x, H.z - AFIS[i].z) < 2.6) return ['afis', POSTER_SVG, 'AFİŞ AS', () => {
    st.afis.push(i); save(); afisM[i].board.visible = true; afisM[i].ring.visible = false; A.pick(); A.chime(st.afis.length); A.burstAt(AFIS[i].x, 2, AFIS[i].z, 20); A.float(`Afiş ${st.afis.length}/4`, H.x, 2.6, H.z, 'small'); }];
  return null;
});
addEventListener('km-junk', () => { if (CLOCK.day === 2) { st.junk = (st.junk || 0) + 1; save(); } });
addEventListener('km-dance', () => { st.dance[CLOCK.day] = 1; save(); });
addEventListener('km-ferry', () => { if (CLOCK.day === 5) { st.ferry = 1; save(); } });

// 5. gün gecesi: Meles ağzında kaçak boşaltma yapan kamyonet (kaynak kapanınca kaçar)
const DUMP = addCar(-18.8, -392, 0, { type: 'van', col: 0x4a4e55, display: true }); DUMP.G.visible = false;
const HOSE = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 23, 6).rotateZ(Math.PI / 2), tm(0x2b2a26)); HOSE.position.set(-31, .18, -394.5); HOSE.visible = false; scene.add(HOSE);
const HAZ = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa62b })); HAZ.visible = false; scene.add(HAZ);
let flee = 0;

// ---------- günün kişisi: sabah seni bir yerde bekler, yanına gidince konuşur ----------
const HOSTS = {
  1: { x: -43.2, z: -52.5, sh: 0xf6efe2, hat: 0x2a2420, pants: 0x4a4a55, extra: 'apron' },
  2: { x: -41.2, z: -183, sh: 0x6f9fb3, hat: 0x2f3b45, pants: 0x5a4a3e, extra: 'rod' },
  3: { x: -11, z: -146, sh: 0xf6efe2, hat: 0xe9c46a, pants: 0x3e5566, extra: 'helmet' },
  4: { x: 40, z: -20, sh: 0x9baa6b, hat: 0xbdbdbd, pants: 0x5a4a3e, extra: 'apron' },
  5: { x: -52, z: -203.5, sh: 0x2f3b45, hat: 0xf6efe2, pants: 0x2f3b45, extra: 'cap' },
  6: { x: -9.5, z: -244.5, sh: 0xd96c9a, hat: 0x3a2c25, pants: 0x3e5566, extra: 'bag' },
  7: { x: -39.6, z: -112, sh: 0x8fb39a, hat: 0x2f3b45, pants: 0x3e5566, extra: 'cap' },
};
const hmk = (geo, c, x, y, z, p) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); p.add(o); return o; };
function tagTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ff5b1f'; x.beginPath(); x.arc(64, 58, 46, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 96); x.lineTo(64, 122); x.lineTo(76, 96); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 66px Geist, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 64, 62); return new THREE.CanvasTexture(c); }
const TAG_M = new THREE.SpriteMaterial({ map: tagTex(), depthWrite: false });
for (const k in HOSTS) { const P = HOSTS[k], G = new THREE.Group(); G.position.set(P.x, 0, P.z); G.visible = false; scene.add(G); P.G = G;
  P.body = hmk(new THREE.CapsuleGeometry(.34, .5, 4, 10), P.sh, 0, 1.0, 0, G); hmk(new THREE.SphereGeometry(.29, 12, 10), 0xe3b48c, 0, 1.66, 0, G);
  if (P.extra === 'helmet' || P.extra === 'cap') { hmk(new THREE.SphereGeometry(.32, 12, 6, 0, 6.3, 0, 1.4), P.hat, 0, 1.74, 0, G); hmk(new THREE.CylinderGeometry(.36, .36, .04, 14), P.hat, 0, 1.78, .06, G); }
  else hmk(new THREE.SphereGeometry(.3, 12, 6, 0, 6.3, 0, 1.3), P.hat, 0, 1.72, 0, G);
  for (const e of [-1, 1]) hmk(new THREE.SphereGeometry(.035, 6, 5), 0x2a2420, e * .1, 1.7, .26, G);
  for (const e of [-1, 1]) hmk(new THREE.CapsuleGeometry(.11, .45, 3, 6), P.pants, e * .14, .35, 0, G);
  P.arms = [-1, 1].map(e => { const a = new THREE.Group(); a.position.set(e * .4, 1.32, 0); G.add(a); hmk(new THREE.CapsuleGeometry(.08, .4, 3, 6).translate(0, -.27, 0), P.sh, 0, 0, 0, a); return a; });
  if (P.extra === 'apron') hmk(new THREE.BoxGeometry(.5, .7, .04), 0xfbf7f0, 0, .9, .33, G);
  if (P.extra === 'rod') { const r = hmk(new THREE.CylinderGeometry(.025, .025, 2.6, 5), 0x5a4a3e, -.5, 1.6, .2, G); r.rotation.x = .5; }
  if (P.extra === 'helmet') hmk(new THREE.BoxGeometry(.3, .4, .03), 0x7a6f63, -.5, .95, .25, G);
  if (P.extra === 'bag') hmk(new THREE.BoxGeometry(.45, .5, .22), 0xe9c46a, 0, 1.1, -.38, G);
  inkHull(G, .03);
  P.tag = new THREE.Sprite(TAG_M); P.tag.scale.setScalar(.9); P.tag.position.y = 2.7; G.add(P.tag); }
const host = () => HOSTS[Math.min(7, CLOCK.day)];
const hostAt = () => { const P = host(); return P && P.G.visible && Math.hypot(H.x - P.x, H.z - P.z) < 14 ? { x: P.x, z: P.z, y: 2.4 } : null; };
function meet() { const d = D(); st.met[day()] = 1; save(); CLOCK.hold = 15.5; CLOCK.rate = 1 / 40; const pre = day() === 1 && localStorage.getItem('km-pro') ? ['Dün gece seni Kordon\'da birinin peşinde koşarken görmüşler! Ne oldu?', 'Plakasız minibüs mü? Hortum mu?! Necati de hep bundan bahsederdi...'] : []; A.talk(d.who, [...pre, ...d.intro], hostAt); A.chime(3); }

// goal(): sıradaki iş ({x,z,txt}) ya da null (gündüz işi bitti). night(): gece işi (yalnızca 5. gün).
const DAYS = {
  1: { who: 'Rıza Abi', intro: ['Evlat, duydun mu? Necati Amca dün akşamdan beri yok!', 'Teknesi boş bulundu, rıhtıma da ölü balıklar vurmuş. Önce teknesine bak, sonra şu balıkları topla, belki bir şey anlarız.'],
    goal: () => clustersDone() < 2 ? clusterGoal(`Ölü balık ve çöp adasına ağ at · ${clustersDone()}/2`) : null,
    end: ['Balıklar boğulmuş gibi... Necati bir şeyin peşindeydi.', 'Akşam oluyor. Kordon\'da bir yürü, kulağını aç. Sonra evine git, uyu.'] },
  2: { who: 'Balıkçı Hüsnü', intro: ['Necati benim en eski dostumdur. Bana "suyun rengi borunun önünde değişiyor" demişti.', 'Al şu tüpleri. Rıhtımdan numune al, en kirli yeri bulalım.'],
    goal: () => { const l = SAMP.map((p, i) => ({ ...p, i })).filter(p => !st.samp.includes(p.i)); if (l.length) { const p = near(l); return { x: p.x, z: p.z, txt: `Su numunesi al · ${3 - l.length}/3` }; } const k = SRC.find(s => s.id === 'kordon'); return k && !k.done ? { x: k.x, z: k.z, txt: 'En kirli yer: boruyu kapat', k: 'src' } : null; },
    end: ['Numuneler konuşuyor: kir o borudan geliyordu.', 'Su biraz açıldı mı ne? Neyse, akşam rıhtımda çay içeriz.'] },
  3: { who: 'Mühendis Selin', intro: ['Necati Amca geçen hafta bana geldi, ızgaraları sordu.', 'Alsancak\'ta bazı binalar pis suyu yağmur ızgarasına bağlamış. Fotoğrafla, raporla, kapattıralım.'],
    goal: () => { const l = smallSrc().filter(s => !s.done && s.id !== 'kordon'); return l.length ? (s => ({ x: s.x, z: s.z, txt: `Kanıtla ve kapat: ${s.t} · ${3 - l.length}/3` }))(near(l)) : null; },
    end: ['Üç rapor da tamam! Necati haklıymış.', 'Bu akşam Alsancak\'ta kulüp açılışı var, millet orada. Belki biri bir şey görmüştür.'] },
  4: { who: 'Esnaf Halil', intro: ['Necati Amca dün gece buradaydı, kapüşonlu, kimseye görünmeden.', 'Esnafa "atıklarınız nereye gidiyor" diye soruyormuş. Kimse kötü değil ama herkes ızgaraya döküyor. Sen konuş onlarla.'],
    goal: () => { const l = ikLeft(); return l.length ? (P => ({ x: P.x, z: P.z, txt: `Sorgula: ${P.ad} · ${5 - l.length}/5` }))(near(l)) : null; },
    end: ['Herkes kabul etti. Suçlu tek kişi değilmiş, hepimizmişiz.', 'Çarşının akşamı güzeldir, biraz gez.'] },
  5: { who: 'Vapurcu Hasan', intro: ['Necati\'yi dün sabah vapurda gördüm! Meles\'in ağzına bakıp not alıyordu.', 'Pasaport\'ta vapura bin, denizden bak. Ne gördüğünü bana anlat.'],
    goal: () => !st.ferry && !(meles() || {}).done ? { x: -71, z: -209.5, txt: 'Pasaport İskelesi\'nde vapura bin' } : null,
    end: ['Gördün mü? Meles\'in ağzı kahverengi akıyor.', 'Necati\'nin notunda gece bir kamyonet geliyor yazıyor. Gece Meles ağzına git, fotoğrafla!'],
    night: () => { const m = meles(); return m && !m.done ? { x: m.x, z: m.z, txt: 'Gece: Meles ağzında kamyoneti yakala' } : null; },
    nightEnd: ['Şoför: "Abi ben sadece taşıyorum! Tesis dolu, su bir yere gitmeli, bana burayı gösterdiler."', 'Kötü adam yok... Sistem bozuk. Necati bunu herkese anlatmak istiyormuş. Git uyu, yarın büyük iş var.'] },
  6: { who: 'Öğrenci Deniz', intro: ['Selam! Necati Amca bana bir not bıraktı: "Pazar herkesi Kordon\'a çağır."', 'Dosyan hazır sayılır. Afişleri as, kalan çöp adalarını da toplayalım, yarın herkes görsün.'],
    goal: () => { const l = AFIS.map((p, i) => ({ ...p, i })).filter(p => !st.afis.includes(p.i)); if (l.length) { const p = near(l); return { x: p.x, z: p.z, txt: `Afiş as · ${4 - l.length}/4` }; } return clustersDone() < 8 ? clusterGoal(`Kalan çöp adaları · ${clustersDone()}/8`) : null; },
    end: ['Afişler her yerde! Yarın büyük gün, erken yat.'] },
  7: { who: 'Necati Amca', intro: ['Evlat! Defterimi sen mi buldun? Saklanmak zorundaydım, kimse inanmıyordu.', 'Ama bak, kanıtların her biri bir kaynağı kapatmış. Gel, kalanı herkesle birlikte bitirelim!'],
    goal: () => KZ.clean < 1 ? { x: -41.5, z: -120, txt: 'Kordon\'a gel: herkes seni bekliyor', k: 'final' } : null,
    end: ['Fark ettin mi evlat? Dava dediğin buymuş: körfezi sen temizledin.', 'Hadi, atla!'] },
};
// 2. gün su numunesi noktaları (son nokta boru önü, en kirli)
const SAMP = [{ x: -42.4, z: -120, c: 0x9a9a6a, n: 'Bulanık, hafif koku' }, { x: -42.4, z: -165, c: 0x8a7a4a, n: 'Daha koyu, köpüklü' }, { x: 17, z: -150, c: 0x5a3e22, n: 'Koyu kahverengi! Kaynak burada' }];
const TUBE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M9 3h6M10 3v14a2 2 0 0 0 4 0V3"/><path d="M10 12h4"/></svg>';
HOOKS.unshift(() => {
  if (!A || CLOCK.day !== 2 || !st.met[2] || !hasPage(2)) return null;
  for (let i = 0; i < SAMP.length; i++) if (!st.samp.includes(i) && Math.hypot(H.x - SAMP[i].x, H.z - SAMP[i].z) < 3) return ['samp', TUBE, 'NUMUNE AL', () => {
    st.samp.push(i); save(); const S = SAMP[i]; A.splash(); A.chime(st.samp.length + 1); A.burstAt(H.x, 1.2, H.z, 16); A.float(`Numune ${st.samp.length}/3: ${S.n}`, H.x, 2.8, H.z, 'big');
    addEvidence('samp-' + i, 'NUMUNE', `Su numunesi ${i + 1}`, S.n + '.'); }];
  return null;
});
const day = () => Math.min(CLOCK.day, 8);
// günün bulmacası (vaka.js): çözülene kadar defter sayfası çıkmaz
const preGoal = () => (PRE[day()] && st.met[day()] && !hasPage(day()) ? PRE[day()]() : null);
const D = () => DAYS[day()];
let evening = false;
function finishDay() { // gündüz işi bitti → güneş batmaya başlar
  if (st.done[day()]) return; st.done[day()] = D().night ? 1 : 2; save();
  CLOCK.hold = null; CLOCK.rate = 1 / 6; evening = true; A.talk(D().who, D().end, hostAt); A.unlock(); A.burstAt(H.x, 2, H.z, 40);
  if (!D().night) CLOCK.dayDone = true;
}
function finishNight() { st.done[day()] = 2; save(); CLOCK.dayDone = true; A.talk(D().who, D().nightEnd, hostAt); A.unlock(); }
window.__dayGoal = () => {
  if (CLOCK.day < 1) return window.__proGoal ? window.__proGoal() : null; // ilk gece (prologue.js)
  if (!A || day() > 7) return undefined;
  const d = D(), h = ((CLOCK.h % 24) + 24) % 24, done = st.done[day()] || 0;
  if (!done && !st.met[day()]) { const P = host(); return { x: P.x, z: P.z, txt: `${d.who} seni bekliyor`, k: 'meet' }; }
  if (!done && PAGES[day()] && !hasPage(day())) { const pg = preGoal(); if (pg) return pg; const P = PAGES[day()]; return { x: P.x, z: P.z, txt: 'Necati\'nin defter sayfasını bul', k: 'page' }; }
  if (!done) { const g = d.goal(); if (g) return g; finishDay(); }
  if (d.night && (st.done[day()] || 0) < 2) { const g = d.night(); if (!g) finishNight(); else if (h >= 20 || h < 6) return g; else return { x: g.x, z: g.z, txt: 'Hava kararınca Meles ağzına git' }; }
  if (day() === 7) return null; // final fauna.js'de
  if (!st.walk[day()] && h < 20.5 && h >= 7) { if (Math.hypot(H.x + 41.5, H.z + 100) < 10) { st.walk[day()] = 1; save(); A.float('Gün batımı ✓', H.x, 2.6, H.z, 'big'); A.chime(4); } else return { x: -41.5, z: -100, txt: 'Gün batıyor: Kordon\'da yürüyüş yap', k: 'walk' }; }
  const club = (h >= 20 && h < 23.5) && day() >= 3 && !st.dance[day()];
  if (club) { const c = day() % 2 ? { x: 25, z: -248.7 } : { x: 76, z: -251.3 }; return { x: c.x, z: c.z, txt: `Gece: Alsancak'ta ${day() % 2 ? 'Gece Mavisi\'nde' : 'Meltem\'de'} dans et`, k: 'club' }; }
  if (h < 18.5 && h >= 7) return { x: -41.5, z: -100, txt: 'Kordon\'da gün batımını bekle (bir banka otur)', k: 'walk' };
  return { x: HOME.sx, z: HOME.z, txt: 'Evine git, kapıda E\'yi basılı tutup uyu', k: 'home' };
};
// 7. gün büyük temizlik: Kordon'a gelince herkes yardım eder
TICKS.push((dt, t) => {
  if (!A) return;
  showPageFor(CLOCK.day <= 7 && st.met[CLOCK.day] && !preGoal() ? CLOCK.day : 0);
  for (const k in HOSTS) { const P = HOSTS[k], on = +k === Math.min(7, CLOCK.day) && CLOCK.day <= 7 && !(st.done[k] === 2 && +k !== 7); P.G.visible = on; if (!on) continue;
    const dx = H.x - P.x, dz = H.z - P.z, d = Math.hypot(dx, dz), met = st.met[k];
    if (d < 25) { const th = Math.atan2(dx, dz), cur = P.G.rotation.y; P.G.rotation.y = cur + Math.atan2(Math.sin(th - cur), Math.cos(th - cur)) * Math.min(1, dt * 5); }
    P.tag.visible = !met; P.tag.position.y = 2.7 + Math.sin(t * 3) * .08;
    // canlı bekleyiş (anim.js): seni görünce el sallar, konuşurken el kol + ağız, yoksa etrafa bakar, ağırlık aktarır
    if (!P.A) { P.A = newAnim(+k === 7 ? 'old' : 'adult', 300 + +k); P.Q = newPose(); P.wv = 0; }
    const tk = talkingAt(P.x, P.z, 2); P.wv -= dt; if (!met && d < 30 && d > 3.5 && P.wv <= 0) { P.wv = 2.4; react(P.A, 'wave', { dur: 2.0 }); }
    applyRig(P.rig || { G: P.G, body: P.body, armL: P.arms[0], armR: P.arms[1] }, stepPose(P.A, P.Q, dt, t, { v: 0, talk: !!tk, mouth: tk === 2, lookYaw: d < 25 ? 0 : null, still: d < 25 }));
    if (!met && d < 3.2 && !CTRL.car) meet(); }
  { const m = meles(), hh = ((CLOCK.h % 24) + 24) % 24, show = CLOCK.day === 5 && (hh >= 19.5 || hh < 5) && m && !m.done;
    if (show) { DUMP.G.visible = HOSE.visible = HAZ.visible = true; DUMP.x = -18.8; DUMP.z = -392; DUMP.G.position.set(DUMP.x, 0, DUMP.z); HAZ.position.set(DUMP.x, 2.3, DUMP.z - 1.6); HAZ.material.color.setHex(Math.sin(t * 9) > 0 ? 0xffa62b : 0x3a2a10); flee = 0; }
    else if (DUMP.G.visible && m && m.done) { if (!flee) { flee = 1; HOSE.visible = HAZ.visible = false; A.tone(90, 0, 1.2, 'sawtooth', .05, 160); } DUMP.z += dt * 14; DUMP.G.position.z = DUMP.z; if (DUMP.z > -300) DUMP.G.visible = false; }
    else if (!show && !flee) DUMP.G.visible = HOSE.visible = HAZ.visible = false; }
  if (CLOCK.rate > 1 / 40 && ((CLOCK.h % 24) >= 19.3)) CLOCK.rate = 1 / 40; // akşam olunca normal hız
  if (day() === 7 && KZ.clean < 1 && !st.big && Math.hypot(H.x - -41.5, H.z - -120) < 12) { st.big = 1; save(); A.talk('Necati Amca', ['Bak evlat, herkes geldi! Bütün İzmir burada!']); const r = 1 - KZ.clean; for (let i = 0; i < 6; i++) setTimeout(() => addClean(r / 6 + (i === 5 ? .001 : 0), -46, -100 - i * 10), 1200 + i * 900); }
});
export function dayIntro() { if (!A || day() > 7 || day() < 1) return; const d = D(); if (st.done[day()]) { A.talk(d.who, ['Bugünün işi tamam. Akşamın tadını çıkar, sonra evine git uyu.']); return; } if (st.met[day()]) { CLOCK.hold = 15.5; A.talk(d.who, ['Kaldığımız yerden devam! Yukarıdaki işi takip et.']); return; } CLOCK.hold = 15.5; CLOCK.rate = 1 / 40; }
onNewDay(() => { evening = false; setTimeout(dayIntro, 2400); });
if (location.search.includes('dbg')) window.__days = { st, DAYS, finishDay, dayIntro };
export function initDays(api) { A = api; if (CLOCK.day > 7 || CLOCK.day < 1) return; const d = st.done[day()] || 0; if (!d) { CLOCK.hold = 15.5; if (CLOCK.h > 15.5) CLOCK.h = 9; } else if (d === 2) CLOCK.dayDone = true; }
