// 7 günlük hikâye: her gün bir İzmirli bir semtte o günün temizlik yöntemini öğretir.
// Gündüz, günün işi bitene kadar sürer (saat 15:30'da bekler). İş bitince güneş batar, akşam/gece, evde uyu → ertesi gün.
import * as THREE from '../js/three.module.min.js';
import { scene, tm, H, TICKS, inkHull } from './k.js';
import { HOOKS } from './minigames.js';
import { CLOCK } from './tod.js';
import { HOME, onNewDay } from './home.js';
import { addCar } from './cars.js';
import { KZ, SRC, addClean, clustersDone, clusterGoal } from './korfez.js';

let A = null;
const LS = k => 'km-d-' + k;
const st = JSON.parse(localStorage.getItem(LS('st')) || '{}'); // { done: {gün: 1|2}, junk, ferry, afis: [] }
st.done = st.done || {}; st.afis = st.afis || []; st.walk = st.walk || {}; st.dance = st.dance || {};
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

// goal(): sıradaki iş ({x,z,txt}) ya da null (gündüz işi bitti). night(): gece işi (yalnızca 5. gün).
const DAYS = {
  1: { who: 'Rıza Abi', intro: ['Kokuyu aldın mı evlat? Körfez yine bulanık.', 'Eskiden buradan denize atlardık. Bugün rıhtımdaki çöp adalarına ağ at!'],
    goal: () => clustersDone() < 3 ? clusterGoal(`Çöp adasına ağ at · ${clustersDone()}/3`) : null,
    end: ['Aferin evlat! Bak, su biraz açıldı.', 'Akşam oluyor. Kordon\'da bir yürü, sonra evine git, uyu.'] },
  2: { who: 'Balıkçı Amca', intro: ['Günaydın! 40 yıldır bu rıhtımda balık tutarım.', 'Eskiden çipura çıkardı, şimdi terlik çıkıyor. Oltayla denizden çöp çıkar, sonra iki ada daha topla.'],
    goal: () => (st.junk || 0) < 2 ? { x: QUAY.x, z: QUAY.z, txt: `Rıhtımda balık tut, denizden çöp çıkar · ${st.junk || 0}/2` } : clustersDone() < 5 ? clusterGoal(`Çöp adasına ağ at · ${clustersDone()}/5`) : null,
    end: ['İşte böyle! Deniz bir oltayla bile temizlenir.', 'Akşam rıhtımda çay içeriz, sonra git uyu.'] },
  3: { who: 'Mühendis Selin', intro: ['Merhaba! Ben Selin, su mühendisiyim.', 'Çöpü toplamak yetmez: pis su yağmur ızgaralarından denize akıyor. Alsancak\'taki kaynakları bul, kapat.'],
    goal: () => { const l = smallSrc().filter(s => !s.done); return l.length ? (s => ({ x: s.x, z: s.z, txt: `Kaynağı kapat: ${s.t} · ${4 - l.length}/4` }))(near(l)) : null; },
    end: ['Harika iş! Bu akşam Alsancak\'ta kulüp açılışı var, bir uğra!'] },
  4: { who: 'Esnaf Kemal', intro: ['Hoş geldin! Kemeraltı\'nda 30 yıllık esnafım.', 'Çarşıda herkes atığı ızgaraya döküyor. Benim sözüm geçmez, sen konuş onlarla.'],
    goal: () => { const l = ikLeft(); return l.length ? (P => ({ x: P.x, z: P.z, txt: `İkna et: ${P.ad} · ${5 - l.length}/5` }))(near(l)) : null; },
    end: ['Vay, herkesi ikna ettin! Çarşının akşamı bir başka güzeldir, biraz gez.'] },
  5: { who: 'Vapurcu Hasan', intro: ['Ben Hasan, 25 yıldır Karşıyaka vapurundayım.', 'Körfezi en iyi denizden görürsün. Pasaport\'ta vapura bin, bir tur at.'],
    goal: () => !st.ferry && !(meles() || {}).done ? { x: -71, z: -209.5, txt: 'Pasaport İskelesi\'nde vapura bin' } : null,
    end: ['Gördün mü? Meles\'in ağzı kahverengi akıyor.', 'Biri geceleri oraya gizlice atık döküyor. Gece Meles ağzına git, kaynağı kapat!'],
    night: () => { const m = meles(); return m && !m.done ? { x: m.x, z: m.z, txt: 'Gece: Meles ağzında kaçak boşaltmayı durdur' } : null; },
    nightEnd: ['Yakaladın! Meles artık temiz akacak.', 'Hadi git uyu, kahraman.'] },
  6: { who: 'Öğrenci Deniz', intro: ['Selam! Ben Deniz, üniversitedeyim.', 'Yarın bütün İzmir\'i Kordon\'a çağırıyoruz! Afişleri as, kalan çöp adalarını da toplayalım.'],
    goal: () => { const l = AFIS.map((p, i) => ({ ...p, i })).filter(p => !st.afis.includes(p.i)); if (l.length) { const p = near(l); return { x: p.x, z: p.z, txt: `Afiş as · ${4 - l.length}/4` }; } return clustersDone() < 8 ? clusterGoal(`Kalan çöp adaları · ${clustersDone()}/8`) : null; },
    end: ['Afişler her yerde! Yarın büyük gün, erken yat.'] },
  7: { who: 'Rıza Abi', intro: ['Bugün o gün evlat! Bütün İzmir Kordon\'da.', 'Gel, son temizliği hep birlikte yapalım.'],
    goal: () => KZ.clean < 1 ? { x: -41.5, z: -120, txt: 'Kordon\'a gel: büyük temizlik', k: 'final' } : null,
    end: ['Körfez pırıl pırıl! Hadi, atla evlat!'] },
};
const day = () => Math.min(CLOCK.day, 8);
const D = () => DAYS[day()];
let evening = false;
function finishDay() { // gündüz işi bitti → güneş batmaya başlar
  if (st.done[day()]) return; st.done[day()] = D().night ? 1 : 2; save();
  CLOCK.hold = null; CLOCK.rate = 1 / 6; evening = true; A.talk(D().who, D().end); A.unlock(); A.burstAt(H.x, 2, H.z, 40);
  if (!D().night) CLOCK.dayDone = true;
}
function finishNight() { st.done[day()] = 2; save(); CLOCK.dayDone = true; A.talk(D().who, D().nightEnd); A.unlock(); }
window.__dayGoal = () => {
  if (!A || day() > 7) return undefined;
  const d = D(), h = ((CLOCK.h % 24) + 24) % 24, done = st.done[day()] || 0;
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
  { const m = meles(), hh = ((CLOCK.h % 24) + 24) % 24, show = CLOCK.day === 5 && (hh >= 19.5 || hh < 5) && m && !m.done;
    if (show) { DUMP.G.visible = HOSE.visible = HAZ.visible = true; DUMP.x = -18.8; DUMP.z = -392; DUMP.G.position.set(DUMP.x, 0, DUMP.z); HAZ.position.set(DUMP.x, 2.3, DUMP.z - 1.6); HAZ.material.color.setHex(Math.sin(t * 9) > 0 ? 0xffa62b : 0x3a2a10); flee = 0; }
    else if (DUMP.G.visible && m && m.done) { if (!flee) { flee = 1; HOSE.visible = HAZ.visible = false; A.tone(90, 0, 1.2, 'sawtooth', .05, 160); } DUMP.z += dt * 14; DUMP.G.position.z = DUMP.z; if (DUMP.z > -300) DUMP.G.visible = false; }
    else if (!show && !flee) DUMP.G.visible = HOSE.visible = HAZ.visible = false; }
  if (CLOCK.rate > 1 / 40 && ((CLOCK.h % 24) >= 19.3)) CLOCK.rate = 1 / 40; // akşam olunca normal hız
  if (day() === 7 && KZ.clean < 1 && !st.big && Math.hypot(H.x - -41.5, H.z - -120) < 12) { st.big = 1; save(); A.talk('Rıza Abi', ['Bak evlat, herkes geldi! Hep birlikte!']); const r = 1 - KZ.clean; for (let i = 0; i < 6; i++) setTimeout(() => addClean(r / 6 + (i === 5 ? .001 : 0), -46, -100 - i * 10), 1200 + i * 900); }
});
export function dayIntro() { if (!A || day() > 7) return; const d = D(); if (st.done[day()]) { A.talk(d.who, ['Bugünün işi tamam evlat. Akşamın tadını çıkar, sonra evine git uyu.']); return; } CLOCK.hold = 15.5; CLOCK.rate = 1 / 40; A.talk(d.who, d.intro); }
onNewDay(() => { evening = false; setTimeout(dayIntro, 2400); });
if (location.search.includes('dbg')) window.__days = { st, DAYS, finishDay, dayIntro };
export function initDays(api) { A = api; if (CLOCK.day > 7) return; const d = st.done[day()] || 0; if (!d) { CLOCK.hold = 15.5; if (CLOCK.h > 15.5) CLOCK.h = 9; } else if (d === 2) CLOCK.dayDone = true; }
