// Vakalar: her günün dedektif bulmacası (dedektif.js araçlarıyla). days.js her gün önce PRE[gün]() hedefini sorar;
// null dönünce Necati'nin defter sayfası çıkar ve günün asıl işi (temizlik) başlar. Bulmacayı çözmek = kaynağı bulmak.
import * as THREE from '../js/three.module.min.js';
import { H, TICKS, tm, scene } from './k.js';
import { HOOKS } from './minigames.js';
import { hasPage, addEvidence } from './dava.js';
import { SRC } from './korfez.js';
import { CLOCK } from './tod.js';
import { clue, ask, trail, trailGoal, trailDone, hasNote, solved, noteCount, dedBusy, testKit, DED, KIT_COL, photoEv, photoTaken } from './dedektif.js';
import { newAnim, newPose, stepPose, applyRig, react } from './anim.js';
import { inkHull } from './k.js';

let A = null;
const sayOpen = () => { const s = document.getElementById('say'); return s && !s.hidden; };
const m = (geo, c, x, y, z, p, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, typeof c === 'number' ? tm(c) : c); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
const met = d => { try { return !!JSON.parse(localStorage.getItem('km-d-st') || '{}').met?.[d]; } catch (_) { return false; } };
const onDay = d => () => CLOCK.day === d && met(d);

// =====================================================================
// 1. GÜN · Rıza Abi · "Boş tekne": incele → kaçırıldı mı? → çamurlu izleri takip et
// =====================================================================
const D1 = ['d1-halat', 'd1-balik', 'd1-fener', 'd1-iz'];
const d1on = onDay(1);
clue({ id: 'd1-halat', title: 'Halat', x: -44.1, z: -76, y: .5, r: 2.4, on: d1on,
  note: 'Halat kesilmemiş. Düğüm sabırla, düzgünce çözülmüş. Bu, Necati Amca\'nın denizci düğümü.',
  build(G) { m(new THREE.TorusGeometry(.26, .05, 6, 16), 0xc9b48a, 0, .62, 0, G, Math.PI / 2); m(new THREE.TorusGeometry(.2, .05, 6, 14), 0xc9b48a, .05, .1, .3, G, Math.PI / 2);
    const end = m(new THREE.CylinderGeometry(.045, .045, 1.6, 5), 0xc9b48a, -.55, .1, .1, G, 0, 0, Math.PI / 2 - .15); end.rotation.y = .3; } });
clue({ id: 'd1-balik', title: 'Ölü balıklar', x: -42.5, z: -69.6, y: .12, on: d1on,
  note: 'Solungaçları açık, ağızları açık... Zehir değil bu. Balıklar boğulmuş: suda oksijen kalmamış.',
  ev: ['NOT', 'Ölü balıklar', 'Zehir değil, oksijensizlik. 2024 Ağustos\'ta Bayraklı\'da da aynısı olmuştu.'],
  build(G) { for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(Math.cos(i * 2.4) * .35, .07, Math.sin(i * 2.4) * .3); g.rotation.y = i * 1.3; G.add(g);
    m(new THREE.SphereGeometry(.2, 10, 6).scale(1, .45, .42), 0xb8c4c8, 0, 0, 0, g); m(new THREE.ConeGeometry(.1, .16, 4).rotateZ(Math.PI / 2), 0x9aa8ae, -.24, 0, 0, g); m(new THREE.SphereGeometry(.025, 6, 4), 0x1b1d21, .13, .03, .06, g); } } });
clue({ id: 'd1-fener', title: 'Fener', x: -40.2, z: -73.4, y: .1, on: d1on,
  note: 'Necati Amca\'nın feneri yerde, camı kırık. Düşürmüş mü? Yoksa biri mi vurdu?',
  build(G) { const f = new THREE.Group(); f.position.y = .09; f.rotation.y = .7; G.add(f); m(new THREE.CylinderGeometry(.07, .07, .42, 10).rotateZ(Math.PI / 2), 0x2f3b45, 0, 0, 0, f); m(new THREE.CylinderGeometry(.11, .08, .14, 10).rotateZ(Math.PI / 2), 0xe9c46a, .26, 0, 0, f);
    for (let i = 0; i < 9; i++) m(new THREE.BoxGeometry(.11, .012, .07), new THREE.MeshBasicMaterial({ color: 0xeafaff }), .55 + Math.cos(i * 1.3) * .22, .012, .05 + Math.sin(i * 1.7) * .24, G, 0, i, 0); } });
clue({ id: 'd1-iz', title: 'Çizme izi', x: -41.2, z: -78.6, y: .03, on: d1on, camY: 1.5, camD: 1.1,
  note: 'Çamurlu çizme izleri. Çamur gri ve kokuyor, dere çamuru gibi. İzler güneye gidiyor.' });
const T1 = trail({ id: 'd1-iz', pts: [[-41.2, -78], [-40.6, -84], [-39.4, -88.4], [-40.2, -93], [-39.8, -98], [-38.4, -102.5], [-38.0, -105.2], [-36.6, -108], [-35.8, -110.6]],
  faint: [[24, 31]], on: () => CLOCK.day === 1 && met(1), keep: () => CLOCK.day === 1, active: () => solved('d1-q') });
const Q1 = { id: 'd1-q', who: 'İç ses', q: 'Necati Amca kaçırıldı mı, yoksa kendisi mi gitti?',
  opts: [
    { t: 'Kırık fener yerde duruyor.', r: 'Kırık fener korkutucu ama tek başına bir şey kanıtlamaz. Düşmüş de olabilir.' },
    { t: 'Halat kesilmemiş, düğümü çözülmüş.', ok: 1 },
    { t: 'Balıklar oksijensizlikten boğulmuş.', r: 'Balıklar suyun derdini anlatıyor, Necati\'nin nereye gittiğini değil.' },
    { t: 'Çamurlu çizme izleri güneye gidiyor.', r: 'İzler nereye gittiğini söylüyor. Ama kendi mi gitti, götürüldü mü?' },
  ],
  win: 'Kaçıran biri acele eder, halatı keser geçer. Bu halat sabırla çözülmüş: Necati Amca teknesini bırakıp kendi gitti!',
  hint: 'Biri seni zorla götürse halatla uğraşır mı? Acele eden biri halatı ne yapar?',
  ev: ['Necati kendi gitti', 'Halat kesilmemiş, çözülmüş. Kaçırılmadı; bir şeyin peşine düştü.'],
  done: () => A && A.talk('İç ses', ['Kendi gitmiş... O zaman bu çamurlu izler onun.', 'Ok yok, harita yok. Sadece izler. Takip edeyim.']) };
let t1said = 0;
T1.done = () => { if (t1said) return; t1said = 1; A && A.talk('İç ses', ['İzler burada bitiyor... Dün gece minibüsün durduğu yer!', 'Necati Amca da buradaymış. Yerde bir kâğıt var!']); };


// =====================================================================
// 2. GÜN · Balıkçı Hüsnü · "Suyun rengi": Necati'nin tebeşir X'lerinden numune → test kiti → haritada kaynağı bul
// =====================================================================
const S2 = [{ x: -42.7, z: -112, v: 2 }, { x: -42.7, z: -132, v: 3 }, { x: -42.7, z: -152, v: 5 }, { x: -42.7, z: -172, v: 3 }];
DED.samp = DED.samp || {}; const sampN = () => Object.keys(DED.samp).length;
const chalk = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 11; g.lineCap = 'round';
  g.beginPath(); g.moveTo(22, 26); g.lineTo(104, 100); g.moveTo(100, 22); g.lineTo(28, 106); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(30, 34); g.lineTo(96, 96); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const XM = S2.map(p => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: chalk, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); o.position.set(p.x + 1.1, .04, p.z); o.visible = false; scene.add(o); return o; });
const d2work = () => CLOCK.day === 2 && met(2) && hasPage(2);
const TUBE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M9 3h6M10 3v14a2 2 0 0 0 4 0V3"/><path d="M10 12h4"/></svg>';
HOOKS.unshift(() => {
  if (!A || !d2work() || dedBusy()) return null;
  for (let i = 0; i < S2.length; i++) if (DED.samp[i] === undefined && Math.hypot(H.x - S2[i].x - .9, H.z - S2[i].z) < 2.8) return ['samp', TUBE, 'NUMUNE AL', () => {
    A.splash(); testKit({ v: S2[i].v, title: `${i + 1}. TEBEŞİR İŞARETİ`, onDone: v => { DED.samp[i] = v; localStorage.setItem('km-ded', JSON.stringify(DED)); A.float(`Numune ${sampN()}/4 · ${v}/5`, H.x, 2.6, H.z, 'big'); A.burstAt(H.x, 1.2, H.z, 16);
      addEvidence('samp2-' + i, 'NUMUNE', `${i + 1}. işaret`, `Test kiti: ${v}/5.`); } }); }];
  return null;
});
const mapSvg = () => { const v = i => DED.samp[i] ?? '?', y = [222, 172, 120, 70]; // 0 = Konak tarafı (altta)
  return `<svg viewBox="0 0 520 300" font-family="Caveat,cursive"><defs><pattern id="hx" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v10" stroke="rgba(143,200,220,.35)" stroke-width="3"/></pattern></defs>
    <path d="M0 0 H150 C 158 60, 146 140, 154 200 S 150 280, 156 300 H0z" fill="url(#hx)"/><path d="M150 0 C 158 60, 146 140, 154 200 S 150 280, 156 300" fill="none" stroke="#f6ecd2" stroke-width="3"/>
    <text x="40" y="150" fill="rgba(143,200,220,.9)" font-size="30">körfez</text><text x="300" y="290" fill="rgba(246,236,210,.5)" font-size="22">Alsancak</text>
    <path d="M168 18 V285" stroke="rgba(246,236,210,.4)" stroke-width="2" stroke-dasharray="6 7"/><text x="176" y="36" fill="rgba(246,236,210,.55)" font-size="20">Kordon</text>
    <text x="40" y="292" fill="#ffb38f" font-size="20">↓ Konak</text><text x="40" y="22" fill="#ffb38f" font-size="20">↑ Pasaport</text>
    ${y.map((yy, i) => `<g><path d="M146 ${yy - 9} l18 18 M164 ${yy - 9} l-18 18" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="118" cy="${yy}" r="14" fill="${KIT_COL[(DED.samp[i] || 1) - 1]}" stroke="#f6ecd2" stroke-width="2"/><text x="96" y="${yy + 8}" text-anchor="end" fill="#fff" font-size="26">${v(i)}</text></g>`).join('')}
    <g fill="none" stroke="#ff9a76" stroke-width="3"><path d="M175 40 H330"/><path d="M175 120 H330"/><path d="M175 262 H330"/></g>
    ${[['A', 40], ['B', 120], ['C', 262]].map(([k, yy]) => `<circle cx="352" cy="${yy}" r="17" fill="none" stroke="#ff9a76" stroke-width="3"/><text x="352" y="${yy + 9}" text-anchor="middle" fill="#ffd27a" font-size="28">${k}</text>`).join('')}
    <text x="380" y="46" fill="rgba(246,236,210,.75)" font-size="21">iskele ızgarası</text><text x="380" y="126" fill="rgba(246,236,210,.75)" font-size="21">sokak ızgarası</text><text x="380" y="268" fill="rgba(246,236,210,.75)" font-size="21">çarşı kanalı</text></svg>`; };
const Q2 = () => ({ id: 'd2-q', noKey: 1, who: 'Balıkçı Hüsnü', q: 'Pis su denize hangi borudan karışıyor?', how: 'Numuneler haritada. Kaynağa yaklaştıkça su koyulaşır.', img: mapSvg(),
  opts: [
    { t: 'A · Pasaport\'a inen iskele ızgarası', r: 'İskeleye yakın numune 3/5, daha açık. Kir oradan gelseydi en koyu orası olurdu.' },
    { t: 'B · Kordon\'a dik inen sokak ızgarası', ok: 1 },
    { t: 'C · Konak\'a giden çarşı kanalı', r: 'Konak tarafındaki numune 2/5, en açığı o. Kaynak orada olamaz.' },
  ],
  win: 'En koyu numune (5/5) tam B\'nin karşısında, iki yanı daha açık. Kir o sokak ızgarasından denize iniyor!',
  hint: 'En koyu numune hangi borunun tam karşısında?',
  ev: ['Kaynak: sokak ızgarası', 'Numuneler 2-3-5-3: en koyusu sokak ızgarasının karşısında.'],
  done: () => A && A.talk('Balıkçı Hüsnü', ['Helal olsun evlat, gözün keskinmiş!', 'Git o ızgarayı bul. Belediyeye haber verince kapatırlar.'], hostAt2) });
const hostAt2 = () => (Math.hypot(H.x + 41.2, H.z + 183) < 14 ? { x: -41.2, z: -183, y: 2.4 } : null);
export const WORK = {
  2: () => {
    const n = sampN(); if (n < S2.length) { let b = null, bd = 1e9; S2.forEach((p, i) => { if (DED.samp[i] !== undefined) return; const d = Math.hypot(H.x - p.x, H.z - p.z); if (d < bd) { bd = d; b = p; } });
      return { x: b.x + .9, z: b.z, txt: `Tebeşir X'lerinden numune al · ${n}/4`, k: 'samp' }; }
    if (!solved('d2-q')) return { x: H.x, z: H.z, txt: 'Düşün: kir nereden geliyor?', k: 'think', noArrow: true };
    const k = SRC.find(s => s.id === 'kordon'); return k && !k.done ? { x: k.x, z: k.z, txt: 'Haritadaki sokak ızgarasını bul ve kapat', k: 'area', area: 16 } : null;
  },
};

export const PRE = {
  1: () => {
    const n = noteCount(D1); if (n < D1.length) return { x: -41.6, z: -74, txt: `Teknenin çevresini incele · ${n}/${D1.length} ipucu`, k: 'area', area: 9 };
    if (!solved('d1-q')) return { x: H.x, z: H.z, txt: 'Düşün: Necati Amca\'ya ne oldu?', k: 'think', noArrow: true };
    if (!trailDone('d1-iz')) return trailGoal('d1-iz', 'Çamurlu izleri takip et');
    return null;
  },
};

// =====================================================================
// 3. GÜN · Mühendis Selin · "Gizli borular": tesisatçıyı fark ettirmeden takip et → ızgarada fotoğrafla → iş emri → 3 kaynak
// =====================================================================
const saveD = () => localStorage.setItem('km-ded', JSON.stringify(DED));
function npc(shirt, pants, hat) {
  const G = new THREE.Group(), B = new THREE.Group(); G.add(B); scene.add(G); G.visible = false;
  const q = (g, c, x, y, z, p = B) => { const o = new THREE.Mesh(g, tm(c)); o.position.set(x, y, z); p.add(o); return o; };
  q(new THREE.CapsuleGeometry(.31, .45, 4, 8), shirt, 0, 1.05, 0); q(new THREE.SphereGeometry(.27, 12, 10), 0xd9a882, 0, 1.64, 0);
  q(new THREE.SphereGeometry(.29, 12, 6, 0, 6.3, 0, 1.3), hat, 0, 1.72, 0); q(new THREE.BoxGeometry(.34, .05, .2), hat, 0, 1.73, .25);
  for (const e of [-1, 1]) q(new THREE.SphereGeometry(.03, 6, 5), 0x2a2420, e * .1, 1.68, .24);
  q(new THREE.BoxGeometry(.5, .5, .06), shirt, 0, .95, .27); q(new THREE.BoxGeometry(.18, .12, .05), 0xe9c46a, 0, 1.1, .31); // tulum cebi
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .13, .72, 0); B.add(p); q(new THREE.CapsuleGeometry(.1, .5, 3, 6), pants, 0, -.36, 0, p); return p; });
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .38, 1.3, 0); B.add(p); q(new THREE.CapsuleGeometry(.08, .42, 3, 6), shirt, 0, -.3, 0, p); return p; });
  const box = q(new THREE.BoxGeometry(.42, .26, .2), 0xc95b4a, .12, -.42, .05, arms[1]); // alet çantası
  inkHull(G, .03); return { G, B, legs, arms, box, x: 0, z: 0, h: 0, A: newAnim('adult', 333), Q: newPose() };
}
function poseNpc(F, v, dt, t, post) { const P = stepPose(F.A, F.Q, dt, t, { v, still: true }); if (post) post(P); F.rig = F.rig || { G: F.G, body: F.B, armL: F.arms[0], armR: F.arms[1], legL: F.legs[0], legR: F.legs[1] }; applyRig(F.rig, P); F.G.position.set(F.x, 0, F.z); F.G.rotation.y = F.h; }
const kneel = P => { P.rx = .5; P.y = -.32; P.lLx = -1.35; P.lRx = .25; P.aRx = -1.3; P.aRz = .1; P.eR = .4; P.aLx = -1.05; P.eL = .5; };
const PLB = npc(0x3f6fa0, 0x2f3b45, 0xe9c46a);
const TP = [[-6, -150], [8, -150.6], [21, -149.4], [34, -150.4], [46, -150.2], [50.4, -156], [50, -170], [49.3, -186], [50.6, -200], [50, -213], [49.2, -224.6]];
const LOOK = new Set([3, 6, 8]);
const GRATE = { x: 50, z: -228 };
const hose3 = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 4.2, 6).rotateZ(Math.PI / 2), tm(0x2b2a26)); hose3.position.set(52.3, .1, -227.6); hose3.visible = false; scene.add(hose3);
const TL = { st: DED.tail3 >= 3 ? DED.tail3 : 0, i: 0, seen: 0, lostT: 0, look: 0, tel: 0, wait: 0, saidLost: 0, gone: 0 };
if (TL.st >= 3) { PLB.x = TP[TP.length - 1][0]; PLB.z = TP[TP.length - 1][1]; }
const d3on = () => CLOCK.day === 3 && met(3) && !hasPage(3);
// gizlenme göstergesi (prolog ile aynı dil)
const eye3 = document.createElement('div'); eye3.id = 'takEye'; eye3.hidden = true; eye3.innerHTML = '<i></i><span>GİZLİSİN</span>'; document.body.appendChild(eye3);
{ const c = document.createElement('style'); c.textContent = `#takEye{position:fixed;left:50%;top:calc(max(14px,env(safe-area-inset-top)) + 58px);transform:translateX(-50%);z-index:9;display:flex;align-items:center;height:34px;padding:0 14px;border-radius:999px;background:rgba(20,22,28,.82);color:#fff;font:600 12px "Geist Mono",monospace;letter-spacing:.1em;overflow:hidden;pointer-events:none;transition:background .2s}
#takEye i{position:absolute;left:0;top:0;bottom:0;background:#ff3b30;opacity:.55;width:0}#takEye span{position:relative}#takEye.warn{background:rgba(150,24,18,.92);animation:tkW .5s ease-in-out infinite alternate}@keyframes tkW{to{transform:translateX(-50%) scale(1.06)}}
body.dcam #takEye,body.dq #takEye,body.ins #takEye{display:none}@media (max-width:760px){#takEye{top:calc(max(14px,env(safe-area-inset-top)) + 150px)}}`; document.head.appendChild(c); }
const eyeSet3 = (txt, k, warn) => { eye3.lastChild.textContent = txt; eye3.firstChild.style.width = Math.round(k * 100) + '%'; eye3.classList.toggle('warn', !!warn); };
const fade3 = document.createElement('div'); fade3.style.cssText = 'position:fixed;inset:0;z-index:29;background:#05060a;opacity:0;pointer-events:none;transition:opacity .5s'; document.body.appendChild(fade3);
const selinAt = () => (Math.hypot(H.x + 11, H.z + 146) < 16 ? { x: -11, z: -146, y: 2.4 } : null);
const plbAt = () => (PLB.G.visible ? { x: PLB.x, z: PLB.z, y: 2.3 } : null);
function spotted() {
  TL.st = 1.5; A.talk('Tesisatçı', ['Hey! Ne bakıyorsun? Takip mi ediyorsun beni?'], plbAt); react(PLB.A, 'shake'); A.tone(180, 0, .4, 'sawtooth', .07, 90); CTRL.lock = true;
  setTimeout(() => { fade3.style.opacity = 1; }, 900);
  setTimeout(() => { const j = Math.max(0, TL.i - 2), [bx, bz] = TP[j]; H.x = bx - (TL.i > 4 ? 0 : 3); H.z = bz + (TL.i > 4 ? 6 : 0); H.vx = H.vz = 0; TL.seen = 0; TL.look = 0; TL.tel = 0; PLB.h = Math.atan2(TP[TL.i][0] - PLB.x, TP[TL.i][1] - PLB.z);
    fade3.style.opacity = 0; CTRL.lock = false; TL.st = 2; A.talk('İç ses', ['Az kalsın... Dönüp baktığında dur, çok da yaklaşma.']); }, 1900);
}
const PH_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
HOOKS.unshift(() => {
  if (!A || dedBusy()) return null;
  if (d3on() && TL.st === 3 && Math.hypot(H.x - GRATE.x, H.z - GRATE.z) < 13) return ['ph3', PH_SVG, 'FOTOĞRAF ÇEK', () => photoEv({ id: 'd3-tes', x: GRATE.x - .4, y: .7, z: GRATE.z + 2.2, title: 'Tesisatçı ızgarada', onDone: () => {
    TL.st = 4; DED.tail3 = 4; saveD(); addEvidence('ph-d3-tes', 'FOTO', 'Tesisatçı iş başında', 'Bina atık suyunu yağmur ızgarasına bağlıyor. Yağmur hattı arıtmaya değil, denize gider.');
    setTimeout(() => { A.talk('Tesisatçı', ['Bana ne abi, iş emri böyle! Ben sadece bağlıyorum.'], plbAt); }, 300); } })];
  if (CLOCK.day === 3 && met(3) && hasPage(3)) for (const s of SRC) if (!s.done && !s.big && s.id !== 'kordon' && s.id !== 'kibris' && !photoTaken('src-' + s.id) && Math.hypot(H.x - s.x, H.z - s.z) < 11)
    return ['phs', PH_SVG, 'FOTOĞRAFLA', () => photoEv({ id: 'src-' + s.id, x: s.x, y: .2, z: s.z, title: s.t, amp: .7, onDone: () => { addEvidence('ph-src-' + s.id, 'FOTO', s.t, s.s[0]); A.talk('İç ses', ['Kanıt tamam. Şimdi belediyeye bildirip kapattırayım.']); } })];
  return null;
});
clue({ id: 'd3-is', title: 'İş emri', x: 51.6, z: -223.4, y: .05, on: () => d3on() && TL.st >= 4, camY: 1.2, camD: .9,
  note: 'İş emri: "Kıbrıs Şehitleri 12 · Arka cadde 4 · Kanal başı. Atık suyu yağmur hattına bağla." Üç adres... üç gizli boru!',
  ev: ['NOT', 'Tesisatçının iş emri', 'Üç bina pis suyunu yağmur hattına bağlatmış: Kıbrıs Şehitleri, Arka cadde, Kanal başı.'],
  build(G) { const pp = new THREE.Mesh(new THREE.PlaneGeometry(.36, .46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfbf3dc })); pp.position.y = .02; pp.rotation.y = .4; G.add(pp);
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.24, .018).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3b3632 })); l.position.set(Math.sin(.4) * (-.12 + i * .06), .025, Math.cos(.4) * (-.12 + i * .06)); l.rotation.y = .4; G.add(l); } } });
TICKS.push((dt, t) => {
  if (!A) return; const on = d3on() || (CLOCK.day === 3 && TL.st === 4 && TL.gone < 1);
  PLB.G.visible = on && TL.gone < 1; hose3.visible = CLOCK.day === 3 && TL.st >= 3 && !(SRC.find(s => s.id === 'kibris') || {}).done;
  eye3.hidden = true; if (!on) return;
  const d = Math.hypot(H.x - PLB.x, H.z - PLB.z);
  if (TL.st === 0) { PLB.x = TP[0][0]; PLB.z = TP[0][1]; PLB.h = Math.atan2(H.x - PLB.x, H.z - PLB.z) * .3 + Math.PI / 2 * .7; poseNpc(PLB, 0, dt, t);
    if (!sayOpen() && !dedBusy()) { TL.st = 1; A.talk('Mühendis Selin', ['Şşt! Şu tulumlu adamı görüyor musun? Necati\'nin defterinde yazan tesisatçı bu.', 'Arkasından git ama fark ettirme. Dönüp bakınca dur, sakın çok yaklaşma!'], selinAt); } return; }
  if (TL.st === 1) { poseNpc(PLB, 0, dt, t); if (!sayOpen()) { TL.st = 2; TL.i = 1; } return; }
  if (TL.st === 1.5) { poseNpc(PLB, 0, dt, t); return; }
  if (TL.st === 2) {
    eye3.hidden = false;
    if (TL.tel > 0) { TL.tel -= dt; poseNpc(PLB, 0, dt, t); eyeSet3('DÖNÜYOR! DUR', TL.seen, true); if (TL.tel <= 0) { TL.look = 2.6; react(PLB.A, 'lookback', { dur: 2.6 }); } return; }
    if (TL.look > 0) { TL.look -= dt; const want = Math.atan2(H.x - PLB.x, H.z - PLB.z); PLB.h += Math.atan2(Math.sin(want - PLB.h), Math.cos(want - PLB.h)) * Math.min(1, dt * 5); poseNpc(PLB, 0, dt, t);
      const risk = d < 5 ? 2.2 : d < 15 && H.v > .5 ? 1.6 : 0; TL.seen = Math.max(0, Math.min(1, TL.seen + (risk ? dt * risk : -dt * .4)));
      eyeSet3(risk ? 'GÖRÜYOR!' : 'BAKIYOR · KIPIRDAMA', TL.seen, true); if (TL.seen >= 1) { eye3.hidden = true; spotted(); } return; }
    // yürü
    const [tx, tz] = TP[TL.i], dx = tx - PLB.x, dz = tz - PLB.z, dl = Math.hypot(dx, dz);
    if (d > 30) { TL.lostT += dt; if (TL.lostT > 4 && !TL.saidLost) { TL.saidLost = 1; A.talk('İç ses', ['Nerede kaldı?! Hızlanmam lazım.']); } } else TL.lostT = 0;
    const v = d > 26 ? 0 : d < 3.2 ? .6 : 2.15; const st = Math.min(dl, v * dt); if (dl > .01) { PLB.x += dx / dl * st; PLB.z += dz / dl * st; const want = Math.atan2(dx, dz); PLB.h += Math.atan2(Math.sin(want - PLB.h), Math.cos(want - PLB.h)) * Math.min(1, dt * 6); }
    poseNpc(PLB, v, dt, t);
    if (d < 3.2) TL.seen = Math.min(1, TL.seen + dt * .5); else TL.seen = Math.max(0, TL.seen - dt * .25);
    eyeSet3(d < 3.2 ? 'ÇOK YAKINSIN' : d > 24 ? 'UZAKLAŞIYOR' : 'GİZLİSİN', TL.seen, d < 3.2); if (TL.seen >= 1) { eye3.hidden = true; spotted(); return; }
    if (dl < .4) { if (LOOK.has(TL.i)) { LOOK.delete(TL.i); TL.tel = .9; react(PLB.A, 'scratch', { dur: .9 }); A.tone(660, 0, .12, 'sine', .04); }
      if (TL.i < TP.length - 1) TL.i++; else { TL.st = 3; DED.tail3 = 3; saveD(); eye3.hidden = true; A.talk('İç ses', ['Izgaranın başında durdu... Binadan bir hortum çekiyor!', 'Şimdi! Fotoğrafını çek.']); A.chime(4); } }
    return; }
  if (TL.st === 3) { PLB.x = TP[TP.length - 1][0]; PLB.z = TP[TP.length - 1][1]; PLB.h = Math.PI; poseNpc(PLB, 0, dt, t, kneel); return; }
  if (TL.st === 4) { if (sayOpen() && TL.gone === 0) { poseNpc(PLB, 0, dt, t); return; } TL.gone += dt * .05; PLB.z -= 2.3 * dt; PLB.h = Math.PI; poseNpc(PLB, 2.3, dt, t); if (Math.hypot(H.x - PLB.x, H.z - PLB.z) > 40) TL.gone = 1; }
});
const D3 = { 2: 'Tesisatçıyı gizlice takip et', 3: 'Izgaradaki tesisatçıyı fotoğrafla' };
PRE[3] = () => {
  if (TL.st < 2) return { x: PLB.x, z: PLB.z, txt: 'Selin\'i dinle', k: 'meet', noArrow: true };
  if (TL.st < 3) return { x: PLB.x, z: PLB.z, txt: D3[2], k: 'tail', noArrow: TL.lostT < 4 };
  if (TL.st === 3) return { x: GRATE.x, z: GRATE.z, txt: D3[3], k: 'photo' };
  if (!hasNote('d3-is')) return { x: 51.6, z: -223.4, txt: 'Düşürdüğü kâğıdı incele', k: 'area', area: 10 };
  return null;
};
WORK[3] = () => { const l = SRC.filter(s => !s.big && !s.done && s.id !== 'kordon'); if (!l.length) return null; let b = null, bd = 1e9; for (const s of l) { const dd = Math.hypot(s.x - H.x, s.z - H.z); if (dd < bd) { bd = dd; b = s; } }
  const ph = b.id === 'kibris' || photoTaken('src-' + b.id); return { x: b.x, z: b.z, txt: `${ph ? 'Kapat' : 'Fotoğrafla'}: ${b.t} · ${3 - l.length}/3`, k: 'src' }; };

// otomatik soru: bütün notlar toplanınca, konuşma bitince
let qWait = 0;
TICKS.push(dt => {
  const w2 = !!A && d2work(); XM.forEach((o, i) => { o.visible = w2; });
  if (!A || dedBusy() || CLOCK.day < 1) return;
  if (CLOCK.day === 1 && met(1) && noteCount(D1) === D1.length && !solved('d1-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .6) { qWait = 0; ask(Q1); } }
  if (d2work() && sampN() === S2.length && !solved('d2-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .8) { qWait = 0; ask(Q2()); } }
});
export function initVaka(api) { A = api; }
if (/[?&]dbg/.test(location.search)) window.__vaka = { PRE, WORK, Q1, T1, S2, Q2, TL, PLB };
