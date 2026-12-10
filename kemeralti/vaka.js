// Vakalar: her günün dedektif bulmacası (dedektif.js araçlarıyla). days.js her gün önce PRE[gün]() hedefini sorar;
// null dönünce Necati'nin defter sayfası çıkar ve günün asıl işi (temizlik) başlar. Bulmacayı çözmek = kaynağı bulmak.
import * as THREE from '../js/three.module.min.js';
import { H, TICKS, tm, scene, CTRL, SOLIDS } from './k.js';
import { HOOKS } from './minigames.js';
import { hasPage, addEvidence } from './dava.js';
import { SRC, addClean } from './korfez.js';
import { CLOCK } from './tod.js';
import { clearShot, unclear, clue, ask, trail, trailGoal, trailDone, hasNote, solved, noteCount, dedBusy, testKit, DED, KIT_COL, photoEv, photoTaken } from './dedektif.js';
import { newAnim, newPose, stepPose, applyRig, react } from './anim.js';
import { P as CROWD } from './crowd.js';
import { panoGoal, setPanoApi } from './pano.js';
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
function npc(shirt, pants, hat, o = {}) {
  const G = new THREE.Group(), B = new THREE.Group(); G.add(B); scene.add(G); G.visible = false;
  const q = (g, c, x, y, z, p = B) => { const o = new THREE.Mesh(g, tm(c)); o.position.set(x, y, z); p.add(o); return o; };
  q(new THREE.CapsuleGeometry(.31, .45, 4, 8), shirt, 0, 1.05, 0); q(new THREE.SphereGeometry(.27, 12, 10), 0xd9a882, 0, 1.64, 0);
  q(new THREE.SphereGeometry(.29, 12, 6, 0, 6.3, 0, 1.3), hat, 0, 1.72, 0); if (o.brim !== false) q(new THREE.BoxGeometry(.34, .05, .2), hat, 0, 1.73, .25);
  for (const e of [-1, 1]) q(new THREE.SphereGeometry(.03, 6, 5), 0x2a2420, e * .1, 1.68, .24);
  if (o.tool !== false) { q(new THREE.BoxGeometry(.5, .5, .06), shirt, 0, .95, .27); q(new THREE.BoxGeometry(.18, .12, .05), 0xe9c46a, 0, 1.1, .31); } // tulum cebi
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .13, .72, 0); B.add(p); q(new THREE.CapsuleGeometry(.1, .5, 3, 6), pants, 0, -.36, 0, p); return p; });
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .38, 1.3, 0); B.add(p); q(new THREE.CapsuleGeometry(.08, .42, 3, 6), shirt, 0, -.3, 0, p); return p; });
  const box = o.tool !== false ? q(new THREE.BoxGeometry(.42, .26, .2), 0xc95b4a, .12, -.42, .05, arms[1]) : null; // alet çantası
  if (o.extra) o.extra(B, q, arms);
  inkHull(G, .03); return { G, B, legs, arms, box, x: 0, z: 0, h: 0, A: newAnim('adult', o.seed || 333), Q: newPose() };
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

// =====================================================================
// 4. GÜN · Esnaf Halil · "Yağ kokusu": ara sokakta incele → gevrekçiyi dinle → lokantacıyı sorgula (yalanı notla çürüt)
// Gerçek veri: 1 litre atık yağ 1 milyon litre suyu kirletir (dunya.com, Çevre Bakanlığı kampanyaları)
// =====================================================================
const D4 = ['d4-izgara', 'd4-bidon', 'd4-nuri'];
const d4on = () => CLOCK.day === 4 && met(4) && !hasPage(4);
const SED = npc(0x7a4a3a, 0x3a3f4a, 0xfbf7f0, { tool: false, brim: false, seed: 404, extra(B, q) {
  q(new THREE.BoxGeometry(.5, .66, .05), 0xfbf7f0, 0, .86, .29); // önlük
  q(new THREE.BoxGeometry(.2, .05, .06), 0x2a2420, 0, 1.57, .25).rotation.x = -.2; // pala bıyık
  for (const e of [-1, 1]) q(new THREE.BoxGeometry(.09, .022, .03), 0x2a2420, e * .1, 1.735, .25).rotation.z = e * .32; // çatık kaş
  q(new THREE.CylinderGeometry(.24, .26, .26, 12), 0xfbf7f0, 0, 1.98, -.02); } }); // aşçı şapkası
SED.x = 64.1; SED.z = -29.9; SED.h = Math.PI / 2;
const NURI = npc(0xe9e0cc, 0x5a4a3e, 0x4a4a4a, { tool: false, seed: 405, extra(B, q) {
  q(new THREE.CylinderGeometry(.46, .46, .04, 16), 0xb58a55, 0, 2.02, 0); // gevrek tablası başında
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = i ? .27 : 0; const g = q(new THREE.TorusGeometry(.11, .035, 5, 12), 0xc9843f, Math.cos(a) * r, 2.07, Math.sin(a) * r); g.rotation.x = Math.PI / 2; } } });
NURI.x = 65.7; NURI.z = -35.3; NURI.h = 1.25;
const sedAt = () => ({ x: SED.x, z: SED.z, y: 2.5 }), nuriAt = () => ({ x: NURI.x, z: NURI.z, y: 2.6 });
const labelTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f4ead0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c0392b'; g.fillRect(0, 0, 256, 18); g.fillRect(0, 110, 256, 18);
  g.fillStyle = '#7a1f16'; g.textAlign = 'center'; g.font = 'bold 54px Georgia, serif'; g.fillText('SOFRA', 128, 70); g.font = 'bold 22px Georgia, serif'; g.fillText('LOKANTASI · 18 L', 128, 99); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
clue({ id: 'd4-izgara', title: 'Yağlı ızgara', x: 63.6, z: -23.2, y: .05, r: 2.4, on: d4on, camY: 1.1, camD: 1.1,
  note: 'Izgaranın içi kızartma yağıyla dolu, hâlâ ılık. Bu sabah dökülmüş. Üstelik bu ızgara doğruca denize akıyor!',
  ev: ['NOT', 'Ilık kızartma yağı', 'Bu sabah ızgaraya dökülmüş. 1 litre atık yağ 1 milyon litre suyu kirletir.'],
  build(G) { m(new THREE.BoxGeometry(.9, .03, .6), 0x2b2a26, 0, .015, 0, G); for (let i = 0; i < 6; i++) m(new THREE.BoxGeometry(.06, .035, .5), 0x55524a, -.36 + i * .145, .03, 0, G);
    const oil = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9a6a1c, transparent: true, opacity: .42, depthWrite: false })); oil.scale.set(.8, 1, .6); oil.position.y = .04; G.add(oil);
    for (const [r, c, x, z] of [[.22, 0xd98fb8, .3, .15], [.16, 0x8fd9c0, -.32, -.1], [.12, 0xe8d27a, .05, -.3]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + .018, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .22, depthWrite: false })); ring.position.set(x, .045, z); G.add(ring); } } });
clue({ id: 'd4-bidon', title: 'Boş bidon', x: 64.6, z: -19.3, y: .15, r: 2.3, on: d4on, camY: .9, camD: .75, side: .05,
  note: 'Boş bir yağ bidonu, 18 litrelik. Etiketinde kocaman yazıyor: SOFRA LOKANTASI.',
  ev: ['NOT', 'Boş yağ bidonu', 'Etiketinde "Sofra Lokantası" yazıyor. 18 litre.'],
  build(G) { const o = new THREE.Group(); o.rotation.y = -.5; G.add(o); const b = new THREE.Group(); b.rotation.x = -Math.PI / 2; b.position.y = .12; o.add(b); // sırtüstü yatıyor, etiket gökyüzüne bakar
    m(new THREE.BoxGeometry(.34, .44, .24), 0xeee8d6, 0, 0, 0, b); m(new THREE.CylinderGeometry(.05, .05, .06, 8), 0xc0392b, .1, .25, 0, b); m(new THREE.TorusGeometry(.07, .02, 4, 10, Math.PI), 0xeee8d6, -.06, .22, 0, b);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(.3, .16), new THREE.MeshBasicMaterial({ map: labelTex })); lb.position.set(0, 0, .122); b.add(lb);
    const lb2 = lb.clone(); lb2.position.z = -.122; lb2.rotation.y = Math.PI; b.add(lb2);
    const sp = new THREE.Mesh(new THREE.CircleGeometry(.4, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd9a531, transparent: true, opacity: .4, depthWrite: false })); sp.position.set(-.2, .01, .25); G.add(sp); } });
clue({ id: 'd4-nuri', title: 'Gevrekçi Nuri', label: 'DİNLE', tag: 'İFADE', x: NURI.x, z: NURI.z, y: 1.6, r: 2.8, on: d4on, camY: .05, camD: 2.1, side: .35,
  note: '"Sabah yedide tezgâhı açtım. Lokantanın çırağı elinde kocaman bir bidonla çıktı, ızgaraya doğru gitti."',
  ev: ['İFADE', 'Gevrekçi Nuri', 'Sabah 7\'de lokantanın çırağını elinde bidonla ızgaraya giderken görmüş.'] });
// sorgu: önce yalan söyler, her yalanı bir notla çürüt
const N_YAG = 'Izgarada ılık kızartma yağı var.', N_BID = 'Bidonun etiketinde "Sofra Lokantası" yazıyor.', N_NUR = 'Nuri: "Çırak sabah yedide elinde bidonla çıktı."';
const S4 = { st: solved('d4-s2') ? 9 : 0, w: 0, hi: 0 };
const S4a = { id: 'd4-s1', tag: 'SORGU', stamp: 'YALAN', who: 'Lokantacı Sedat', q: '"Bu sabah dükkândan kimse çıkmadı ki!"', how: 'Bu sözü hangi not çürütüyor? Daire içine al.',
  opts: [{ t: N_YAG, r: 'Sedat: "Yağ var diye ben mi döktüm? Bütün çarşı kızartma yapıyor."' }, { t: N_BID, r: 'Sedat: "Bidon dışarıda diye biri çıktı mı demek? Rüzgâr getirmiştir!"' }, { t: N_NUR, ok: true }],
  win: 'Nuri gözüyle görmüş: çırak sabah yedide elinde bidonla çıkmış. Sedat yalan söylüyor!', hint: 'Biri "çıktı" diyor... Bir tanığın sözünü ara.',
  ev: ['Sedat\'ın ilk yalanı', '"Kimse çıkmadı" dedi; Nuri çırağı elinde bidonla görmüş.'], done: () => { S4.st = 3; A.talk('Lokantacı Sedat', ['Eee... Tamam, çırak çıktı. Çöpe gitti, o kadar!', 'O bidon da bizim değil. Herkes aynı bidonu kullanır.'], sedAt); } };
const S4b = { id: 'd4-s2', tag: 'SORGU', stamp: 'YALAN', who: 'Lokantacı Sedat', q: '"O bidon da bizim değil!"', how: 'Bidonun kime ait olduğunu hangi not gösteriyor?',
  opts: [{ t: N_NUR, r: 'Sedat: "Nuri uzaktan ne görecek? Bidon bidondur!"' }, { t: N_BID, ok: true }, { t: N_YAG, r: 'Sedat: "Yağın üstünde kimin olduğu yazmıyor ki!"' }],
  win: 'Bidonun üstünde lokantanın adı yazıyor. İkinci yalan da çöktü!', hint: 'Bidonu incelediğinde üstünde ne yazıyordu?',
  ev: ['Sedat itiraf etti', 'Toplama bidonu dolunca çırak yağı ızgaraya dökmüş. Belediye ayda bir geliyor.'], done: () => { S4.st = 5; S4.w = 0;
    A.talk('Lokantacı Sedat', ['Tamam, tamam... Haklısın. Yağı çırak döktü, ben de göz yumdum.', 'Toplama bidonumuz dolmuştu, belediye ayda bir geliyor. Lavaboya mı dökeceğiz?', 'Necati Amca dün gece de geldi, aynısını sordu. Giderken kapının önüne bir kâğıt bıraktı.'], sedAt); } };
const SOR_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v10H9l-5 4z"/><path d="M12 8v3M12 13h.01" stroke-linecap="round"/></svg>';
HOOKS.unshift(() => {
  if (!A || dedBusy() || CLOCK.day !== 4 || !met(4) || S4.st >= 5) return null;
  if (Math.hypot(H.x - SED.x, H.z - SED.z) > 3.2) return null;
  if (noteCount(D4) < D4.length) return S4.hi ? null : ['sed0', SOR_SVG, 'KONUŞ', () => { S4.hi = 1; A.talk('Lokantacı Sedat', ['Buyur? Daha ocak yanmadı, yemek öğlen.', 'Yağ kokusu mu? Bilmem, bizden değil.'], sedAt); }];
  if (S4.st === 0 || S4.st === 3) return ['sed', SOR_SVG, 'SORGULA', () => { if (solved('d4-s1')) { S4.st = 3; A.talk('Lokantacı Sedat', ['Yine mi sen? Söyledim ya, o bidon bizim değil!'], sedAt); S4.st = 4; S4.w = 0; return; }
    S4.st = 1; S4.w = 0; A.talk('Lokantacı Sedat', ['Ne sorgusu? Ben işime bakarım.', 'Bu sabah dükkândan kimse çıkmadı ki!'], sedAt); A.tone(150, 0, .5, 'sine', .05, 110); }];
  return null;
});
TICKS.push((dt, t) => {
  const on = !!A && CLOCK.day === 4; SED.G.visible = NURI.G.visible = on; if (!on) return;
  for (const F of [SED, NURI]) { const d = Math.hypot(H.x - F.x, H.z - F.z), base = F === SED ? Math.PI / 2 : 1.25, want = d < 5 ? Math.atan2(H.x - F.x, H.z - F.z) : base;
    F.h += Math.atan2(Math.sin(want - F.h), Math.cos(want - F.h)) * Math.min(1, dt * 4); poseNpc(F, 0, dt, t); }
  // sorgu: omuz üstü yakın çekim, kalabalık kadrajdan çekilir
  const inS = S4.st >= 1 && S4.st < 9 && S4.st !== 2 && S4.st !== 4.5;
  if (inS) { if (!S4.cam) { const dx = H.x - SED.x, dz = H.z - SED.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; H.h = Math.atan2(-dx, -dz); H.vx = H.vz = 0;
      S4.cam = { pos: new THREE.Vector3(H.x + ux * 2.1 - uz * 1.45, 2.25, H.z + uz * 2.1 + ux * 1.45), look: new THREE.Vector3(SED.x + uz * .35, 1.4, SED.z - ux * .35) }; }
    CTRL.cam = S4.cam; CTRL.lock = true; clearShot(S4.cam.pos, SED); }
  else if (S4.cam) { S4.cam = null; if (!dedBusy()) { CTRL.cam = null; CTRL.lock = false; } unclear(); }
  if (dedBusy()) return;
  // konuşma bitince sıradaki sorgu sorusu
  if ((S4.st === 1 || S4.st === 3 || S4.st === 4) && !sayOpen()) { S4.w += dt; if (S4.w > .5) { S4.w = 0; if (S4.st === 1) { S4.st = 2; ask(S4a); } else { S4.st = 4.5; ask(S4b); } } }
  if (S4.st === 3 && sayOpen()) S4.st = 3.5; if (S4.st === 3.5 && !sayOpen()) S4.st = 4;
  if (S4.st === 5 && !sayOpen()) { S4.w += dt; if (S4.w > .4) { S4.st = 9; addClean(.03, SED.x, SED.z);
    A.talk('İç ses', ['1 litre atık yağ 1 milyon litre suyu kirletiyormuş... Ve bütün çarşı aynı ızgarayı kullanıyor.', 'Necati\'nin kâğıdı kapının önünde olmalı!']); } }
});
let d4i = 0;
PRE[4] = () => {
  if (!d4i && !sayOpen()) { d4i = 1; setTimeout(() => A && !hasNote('d4-izgara') && A.talk('İç ses', ['Bu ağır kızartma yağı kokusu da ne? Ara sokaktan geliyor galiba...']), 400); }
  if (noteCount(D4) < D4.length) return { x: 63.9, z: -27, txt: `Yağ kokusunu araştır · ${noteCount(D4)}/3 ipucu`, k: 'area', area: 10 };
  if (S4.st < 5) return { x: SED.x, z: SED.z, txt: 'Lokantacı Sedat\'ı sorgula', k: 'meet' };
  if (S4.st < 9) return { x: SED.x, z: SED.z, txt: 'Sedat\'ı dinle', k: 'meet', noArrow: true };
  return null;
};

// =====================================================================
// 5. GÜN · Vapurcu Hasan · "Saat kaçta?": iskelede 3 ipucu → saat çıkarımı → gece Meles'te saklan, 02:00'yi bekle →
// boşaltmayı fotoğrafla (plakasız!) → şoförü kovala → hortumu sök (Meles kaynağı). days.js kamyoneti V5'ten okur.
// =====================================================================
export const V5 = { on: false, x: -28.6, z: -392, h: 0, hose: false, hx: -35.6, hz: -394.8, hs: 14 / 23 }; // batı park şeridi, hortum rıhtımı geçip denize
const D5 = ['d5-defter', 'd5-ferhat', 'd5-bekci'];
const d5on = () => CLOCK.day === 5 && met(5) && !hasPage(5);
const hh5 = () => ((CLOCK.h % 24) + 24) % 24, night5 = () => { const h = hh5(); return h >= 19.5 || h < 5; };
const FER = npc(0x4f6d5a, 0x3a3f4a, 0x2a2420, { tool: false, seed: 501, extra(B, q, arms) { const r = q(new THREE.CylinderGeometry(.018, .026, 2.6, 5), 0x5a4a3e, 0, .05, 1.1, arms[1]); r.rotation.x = 1.15; } });
FER.x = -60; FER.z = -200.9; FER.h = FER.h0 = 0;
const BEK = npc(0x2f3b45, 0x2f3b45, 0x1f2a36, { tool: false, seed: 502 });
BEK.x = -38.4; BEK.z = -213.4; BEK.h = BEK.h0 = -Math.PI / 2;
clue({ id: 'd5-defter', title: 'Seyir defteri', x: -48.6, z: -209.2, y: .6, r: 2.4, on: d5on, camY: .75, camD: .9,
  note: 'Hasan\'ın seyir defteri: "21:00 son sefer · Meles önü temiz." "06:30 ilk sefer · Meles önünde taze kahverengi leke!"',
  ev: ['NOT', 'Seyir defteri', 'Akşam 21:00\'de Meles önü temiz, sabah 06:30\'da taze kahverengi leke var.'],
  build(G) { m(new THREE.CylinderGeometry(.2, .25, .52, 10), 0x2b2a26, 0, .26, 0, G); const b = new THREE.Group(); b.position.y = .54; b.rotation.y = .35; G.add(b);
    m(new THREE.BoxGeometry(.44, .03, .31), 0x2f5d8a, 0, 0, 0, b); for (const x of [-.105, .105]) { m(new THREE.BoxGeometry(.2, .03, .28), 0xfbf3dc, x, .02, 0, b); for (let i = 0; i < 4; i++) m(new THREE.BoxGeometry(.15, .002, .012), 0x3b3632, x, .036, -.08 + i * .05, b); } } });
clue({ id: 'd5-ferhat', title: 'Oltacı Ferhat', label: 'DİNLE', tag: 'İFADE', x: FER.x, z: FER.z, y: 1.6, r: 2.8, on: d5on, camY: .05, camD: 2.1, side: .35,
  note: '"Her gece 12\'ye kadar burada oltadayım. Meles tarafı sessizdi: ne motor sesi ne ışık."',
  ev: ['İFADE', 'Oltacı Ferhat', 'Gece 12\'ye kadar Meles tarafında ses yokmuş.'] });
clue({ id: 'd5-bekci', title: 'Gece bekçisi', label: 'DİNLE', tag: 'İFADE', x: BEK.x, z: BEK.z, y: 1.6, r: 2.8, on: d5on, camY: .05, camD: 2.1, side: -.35,
  note: '"Saat başı tur atarım. Saat 2 turunda Meles\'ten bir motor sesi geldi. 3 turunda ses yoktu, ama koku vardı."',
  ev: ['İFADE', 'Gece bekçisi', 'Saat 2 turunda Meles tarafından motor sesi duymuş.'] });
const Q5 = { id: 'd5-q', who: 'İç ses', q: 'Kamyonet Meles\'e saat kaçta geliyor?', how: 'Notları birleştir, doğru saati daire içine al.',
  opts: [{ t: 'Akşam 21:00', r: 'Seyir defteri: 21:00 seferinde Meles önü temizmiş.' }, { t: 'Gece 00:00', r: 'Ferhat 12\'ye kadar oradaymış, ne ses ne ışık.' },
    { t: 'Gece 02:00', ok: true }, { t: 'Sabah 06:30', r: '06:30\'da leke zaten tazeymiş. Kamyonet ondan önce gelmiş.' }],
  win: '21:00\'de temiz, 12\'ye kadar sessiz, 2\'de motor sesi... Kamyonet gece 2\'de geliyor!', hint: 'Bekçi hangi turunda motor sesi duymuş?',
  ev: ['Kamyonetin saati', 'Akşam temiz, gece yarısı sessiz, 02:00\'de motor sesi: boşaltma gece 2\'de.'],
  done: () => A.talk('İç ses', ['Gece 2\'de Meles ağzında olmalıyım. Kasaların arkasına saklanıp bekleyeceğim.']) };
PRE[5] = () => {
  if (noteCount(D5) < D5.length) return { x: -50, z: -206, txt: `İskelede Necati'nin izini sür · ${noteCount(D5)}/3 ipucu`, k: 'area', area: 14 };
  if (!solved('d5-q')) return { x: H.x, z: H.z, txt: 'Düşün...', noArrow: true };
  return null;
};
// --- gece: saklan, bekle, fotoğrafla, kovala ---
const HIDE = { x: -36, z: -371.9 };
const CR5 = [[-36, -374.4, 1.3, 2], [-39.4, -383.6, 1, 1], [-33.6, -385.8, 1, 1], [-37.4, -388.8, 1, 1], [-41.2, -376.8, 1.05, 0]]; // balıkçı kasaları + çöp konteyneri (rıhtımda)
{ const g = new THREE.Group(); scene.add(g);
  for (const [x, z, r, k] of CR5) { if (!k) { m(new THREE.BoxGeometry(1.7, 1.15, 1.05), 0x3d6b4f, x, .58, z, g); m(new THREE.BoxGeometry(1.76, .08, 1.12), 0x2f5540, x, 1.19, z - .02, g, .12); }
    else if (k === 2) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) m(new THREE.BoxGeometry(.86, .8, .86), j ? 0x8a6a45 : 0x9c7a50, x - .45 + i * .9, .4 + j * .8, z + (j ? .05 : 0), g, 0, (i + j) * .2); }
    else { for (let i = 0; i < 2; i++) m(new THREE.BoxGeometry(.86, .8, .86), i ? 0x8a6a45 : 0x9c7a50, x - .45 + i * .9, .4, z, g, 0, i * .25); m(new THREE.BoxGeometry(.7, .32, .5), 0x5f8fae, x - .3, .96, z + .1, g, 0, .4); } // tek kat kasa + balık kasası: üstünden bakılır
    SOLIDS.push([x, z, r * .85]); }
  inkHull(g, .02); }
const SOF = npc(0x4a4e55, 0x2f3b45, 0x2a2420, { tool: false, seed: 503, extra(B, q, arms) { const f = q(new THREE.CylinderGeometry(.045, .055, .26, 8), 0x2b2a26, 0, -.62, .08, arms[1]); f.rotation.x = Math.PI / 2; } });
const CONE5_L = 8.5, CONE5_A = .5;
const cone5 = new THREE.Mesh(new THREE.CircleGeometry(CONE5_L, 18, -CONE5_A, CONE5_A * 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending })); cone5.position.y = .05; cone5.visible = false; scene.add(cone5);
const spot5 = new THREE.SpotLight(0xffe2a0, 0, 14, CONE5_A, .5, 1.2); scene.add(spot5, spot5.target);
const beam5 = new THREE.Mesh(new THREE.CircleGeometry(13, 16, -.3, .6).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending })); beam5.position.y = .06; beam5.visible = false; scene.add(beam5);
const hl5 = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff4c8 })); o.visible = false; scene.add(o); return o; });
const PP5 = [[-30.4, -393.4], [-34, -393.7], [-35.3, -389.4], [-37.8, -393.9], [-41.8, -394.4]]; // şoförün devriyesi: kamyonet ↔ hortum ucu, ortada kasalara doğru bir kontrol
const PEEK5 = 2; // bu noktada durup kasalara fenerle bakar
const CH5 = [[-30.8, -390], [-31, -378], [-31.4, -362], [-32.5, -346], [-33, -330], [-32, -312], [-33, -294], [-32.5, -275], [-33, -255], [-32.5, -238]]; // kaçış yolu
const N5 = { st: DED.n5 >= 4 ? 4 : 0, t: 0, seen: 0, i: 0, dir: 1, pause: 0, trip: 0, w: 0, look: 0 };
const sofAt = () => (SOF.G.visible ? { x: SOF.x, z: SOF.z, y: 2.4 } : null);
const melesSrc = () => SRC.find(s => s.big);
{ const ms = melesSrc(); if (ms) ms.lock = () => CLOCK.day <= 5 && !(DED.n5 >= 4); } // şoför yakalanmadan hortum sökülmez
function inCone5(px, pz) {
  const dx = px - SOF.x, dz = pz - SOF.z, d = Math.hypot(dx, dz); if (d > CONE5_L) return false;
  if ((dx * Math.sin(SOF.h) + dz * Math.cos(SOF.h)) / d < Math.cos(CONE5_A)) return false;
  for (const [x, z, r] of CR5) { const cx = x - SOF.x, cz = z - SOF.z, k = Math.max(0, Math.min(1, (cx * dx + cz * dz) / (d * d))); if (Math.hypot(cx - dx * k, cz - dz * k) < r && k < .97) return false; }
  return true;
}
function wait5() { // kasaların arkasında bekle: saat 01:55'e atlar, kamyonet gelir
  CTRL.lock = true; H.vx = H.vz = 0; fade3.style.opacity = 1; A.whoosh();
  setTimeout(() => { if (hh5() < 1.9 || hh5() >= 5) CLOCK.h = 25.92; N5.st = 1; N5.t = 0; fade3.style.opacity = 0; CTRL.lock = false;
    A.talk('İç ses', ['Saat ikiye geliyor... Bir motor sesi!']); A.tone(70, 0, 3, 'sawtooth', .035, 95); }, 1500);
}
function spotted5() {
  N5.st = 2.5; A.talk('Şoför', ['Hey! Kim var orada?'], sofAt); A.tone(180, 0, .4, 'sawtooth', .07, 90); CTRL.lock = true;
  setTimeout(() => { fade3.style.opacity = 1; }, 800);
  setTimeout(() => { H.x = HIDE.x; H.z = HIDE.z + .6; H.vx = H.vz = 0; N5.seen = 0; N5.i = 0; N5.dir = 1; N5.pause = 1.5; SOF.x = PP5[0][0]; SOF.z = PP5[0][1];
    fade3.style.opacity = 0; CTRL.lock = false; N5.st = 2; A.talk('İç ses', ['Az kalsın... Kasaların arkasından yaklaş, fener dönünce ilerle.']); }, 1800);
}
HOOKS.unshift(() => {
  if (!A || dedBusy() || CLOCK.day !== 5 || !night5()) return null; const ms = melesSrc(); if (!ms || ms.done) return null;
  if (N5.st === 0 && Math.hypot(H.x - HIDE.x, H.z - HIDE.z) < 2.8) return ['hide5', '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M9 3h6"/></svg>', 'SAKLAN · BEKLE', wait5];
  if (N5.st === 2 && Math.hypot(H.x + 35.5, H.z + 394.6) < 10.6) return ['ph5', PH_SVG, 'FOTOĞRAF ÇEK', () => photoEv({ id: 'd5-bos', x: -35.5, y: .6, z: -394.6, title: 'Meles ağzına boşaltma', amp: .8, onDone: () => {
    addEvidence('ph-d5-bos', 'FOTO', 'Meles ağzına boşaltma', 'Plakasız kamyonet gece 02:00\'de hortumla Meles ağzına pis su boşaltıyor.');
    N5.st = 3; N5.i = 0; N5.w = -1.3; N5.trip = 0; SOF.h = Math.atan2(H.x - SOF.x, H.z - SOF.z); react(SOF.A, 'surprise');
    A.talk('Şoför', ['Flaş mı o?! Kim var orada?'], sofAt); setTimeout(() => A && A.talk('İç ses', ['Plakası yok... Kaçarsa kim olduğunu asla bilemem. Yakala onu!']), 1600); } })];
  return null;
});
TICKS.push((dt, t) => {
  if (!A) return; const day5 = CLOCK.day === 5, nt = night5();
  for (const F of [FER, BEK]) { F.G.visible = day5 && !nt; if (!F.G.visible) continue; const d = Math.hypot(H.x - F.x, H.z - F.z), want = d < 5 ? Math.atan2(H.x - F.x, H.z - F.z) : F.h0;
    F.h += Math.atan2(Math.sin(want - F.h), Math.cos(want - F.h)) * Math.min(1, dt * 4); poseNpc(F, 0, dt, t, F === FER ? (P => { P.aRx = -.95; P.eR = .3; }) : null); }
  const ms = melesSrc(), act = day5 && nt && ms && !ms.done;
  V5.on = act && N5.st >= 1; V5.hose = V5.on && N5.st >= 2;
  const lights = V5.on && N5.st < 4; beam5.visible = lights; hl5.forEach(o => { o.visible = lights; });
  SOF.G.visible = act && N5.st >= 2; cone5.visible = act && N5.st >= 2 && N5.st < 3; spot5.intensity = cone5.visible ? 30 : 0;
  const hold = act && N5.st >= 1 && N5.st < 4; if (hold) CLOCK.hold = 26.6; else if (CLOCK.hold === 26.6) CLOCK.hold = null; // takip sürerken gece bitmesin
  if (hold) { for (const p of CROWD) if (!p.off && Math.hypot(p.x + 34, p.z + 384) < 20) p.off = 'ded'; N5.cl = 1; } // gece 2'de rıhtım boş
  else if (N5.cl) { N5.cl = 0; if (!dedBusy()) unclear(); }
  if (!act) { if (N5.st > 0 && N5.st < 4) N5.st = 0; if (N5.cam) { N5.cam = null; CTRL.cam = null; CTRL.lock = false; } return; }
  if (lights) { const fx = Math.sin(V5.h), fz = Math.cos(V5.h), cx = V5.x + fx * 2.35, cz = V5.z + fz * 2.35; beam5.position.set(cx, .06, cz); beam5.rotation.y = V5.h; hl5.forEach((o, i) => o.position.set(cx + fz * (i ? .7 : -.7), .8, cz - fx * (i ? .7 : -.7))); }
  if (N5.st === 1) { N5.t += dt; const k = N5.t;
    // kasaların yanından gizlice bakış: kamera kamyoneti izler
    if (!N5.cam) N5.cam = { pos: new THREE.Vector3(HIDE.x - 1.7, 1.2, HIDE.z - 1.1), look: new THREE.Vector3() };
    N5.cam.look.set(V5.x, 1.1, V5.z); CTRL.cam = N5.cam; CTRL.lock = true; H.vx = H.vz = 0;
    if (k < 4) { const e = 1 - Math.pow(1 - k / 4, 2); V5.x = -25.2; V5.z = -336 - 48 * e; V5.h = Math.PI; }
    else if (k < 7) { const e = (k - 4) / 3, s = e * e * (3 - 2 * e); V5.z = -384 - 8 * s; V5.x = -25.2 - 3.4 * s + Math.sin(s * Math.PI) * 1.2; V5.h = Math.PI + Math.PI * s; }
    else { V5.x = -28.6; V5.z = -392; V5.h = 0; }
    if (k > 8) { N5.cam = null; CTRL.cam = null; CTRL.lock = false; N5.st = 2; N5.i = 0; N5.dir = 1; N5.pause = 2; SOF.x = PP5[0][0]; SOF.z = PP5[0][1]; SOF.h = Math.PI; N5.seen = 0;
      A.talk('İç ses', ['İşte geldi! Plakası yok... Boşaltırken fotoğrafını çekmeliyim.', 'Fenerin ışığına girme. Kasaların arkasından yaklaş!']); } return; }
  if (N5.st === 2 || N5.st === 2.5) { // devriye: hortum boyunca git-gel, uçlarda durup etrafa fenerle bakar
    if (N5.st === 2 && !dedBusy()) {
      if (N5.pause > 0) { N5.pause -= dt; SOF.h += Math.atan2(Math.sin(N5.look - SOF.h), Math.cos(N5.look - SOF.h)) * Math.min(1, dt * 2.2) + Math.sin(t * 1.7) * dt * .5; poseNpc(SOF, 0, dt, t, torch5); }
      else { const [tx, tz] = PP5[N5.i], dx = tx - SOF.x, dz = tz - SOF.z, d = Math.hypot(dx, dz);
        if (d < .25) { const was = N5.i; N5.i += N5.dir; if (N5.i >= PP5.length || N5.i < 0) { N5.dir *= -1; N5.i += 2 * N5.dir; N5.pause = 2.6; N5.look = (Math.random() < .65 ? 0 : SOF.h) + (Math.random() - .5) * 1.1; } else if (was === PEEK5) { N5.pause = 2.2; N5.look = (Math.random() - .5) * .9; } else if (Math.random() < .35) { N5.pause = 1.6; N5.look = (Math.random() - .5) * 1.4; } }
        else { const v = 1.05; SOF.x += dx / d * v * dt; SOF.z += dz / d * v * dt; const want = Math.atan2(dx, dz); SOF.h += Math.atan2(Math.sin(want - SOF.h), Math.cos(want - SOF.h)) * Math.min(1, dt * 5); poseNpc(SOF, v, dt, t, torch5); } }
      // koşarsan ayak sesini duyar: o yöne döner, şüphe artar
      const dh = Math.hypot(H.x - SOF.x, H.z - SOF.z), loud = H.v > 4.6 && dh < 7.5;
      if (loud) { N5.look = Math.atan2(H.x - SOF.x, H.z - SOF.z); N5.pause = Math.max(N5.pause, 1.4); if (!N5.heard) { N5.heard = 1; A.talk('İç ses', ['Koşma! Ayak sesimi duyacak.']); } }
      const vis = inCone5(H.x, H.z); N5.seen = Math.max(0, Math.min(1, N5.seen + (vis ? dt * 1.8 : loud ? dt * .55 : -dt * .6)));
      if (dh < 22) { eye3.hidden = false; eyeSet3(vis ? 'DİKKAT!' : loud ? 'SES DUYDU!' : N5.seen > .05 ? 'ŞÜPHELENİYOR' : 'GİZLİSİN', N5.seen, vis || loud); }
      if (N5.seen >= 1) { eye3.hidden = true; spotted5(); } }
    else poseNpc(SOF, 0, dt, t, torch5);
    cone5.position.set(SOF.x, .05, SOF.z); cone5.rotation.y = SOF.h; spot5.position.set(SOF.x + Math.sin(SOF.h) * .4, 1.4, SOF.z + Math.cos(SOF.h) * .4); spot5.target.position.set(SOF.x + Math.sin(SOF.h) * 6, 0, SOF.z + Math.cos(SOF.h) * 6);
    return; }
  if (N5.st === 3) { // kovalamaca: lastik bant hız, bir yerde tökezler; yakalanmak garanti
    const d = Math.hypot(H.x - SOF.x, H.z - SOF.z);
    if (d < 1.8 && N5.w >= 0) { N5.st = 4; DED.n5 = 4; saveD(); A.unlock(); A.chime(6); A.kick(); A.burstAt(SOF.x, 1.6, SOF.z, 26);
      addEvidence('d5-sofor', 'İFADE', 'Şoför yakalandı', '"Tesis dolu, su bir yere gitmeli." Çiğli arıtma tesisi günde 150-200 bin m³ suyu arıtamıyor.');
      A.talk('Şoför', ['Tamam, tamam! Durdum, durdum!', 'Ben sadece şoförüm abi. Hortum hâlâ denizde... İstersen sök.'], sofAt); react(SOF.A, 'shrug', { dur: 3 }); return; }
    if (N5.w < 0) { N5.w += dt; poseNpc(SOF, 0, dt, t); return; } // önce irkilir
    if (N5.trip > 0) { N5.trip -= dt; poseNpc(SOF, 0, dt, t, P => { P.rx = .6; P.y = -.25; P.aLx = P.aRx = -1.4; }); return; }
    const [tx, tz] = CH5[Math.min(N5.i, CH5.length - 1)], dx = tx - SOF.x, dz = tz - SOF.z, dd = Math.hypot(dx, dz);
    if (dd < .6 && N5.i < CH5.length - 1) { N5.i++; if (N5.i === 4 && !N5.trip) { N5.trip = 1.5; react(SOF.A, 'surprise'); A.tone(140, 0, .25, 'square', .05, 90); } }
    let v = d > 26 ? 0 : d > 16 ? 2.4 : d < 6 ? 5.7 : 5; if (N5.i >= CH5.length - 1 && dd < .6) v = 0; // sonda soluklanır
    if (v > 0 && dd > .01) { SOF.x += dx / dd * v * dt; SOF.z += dz / dd * v * dt; SOF.h = Math.atan2(dx, dz); }
    poseNpc(SOF, v, dt, t); return; }
  if (N5.st === 4) { const want = Math.atan2(H.x - SOF.x, H.z - SOF.z); SOF.h += Math.atan2(Math.sin(want - SOF.h), Math.cos(want - SOF.h)) * Math.min(1, dt * 3); poseNpc(SOF, 0, dt, t); }
});
const torch5 = P => { P.aRx = Math.min(P.aRx, -1.05); P.aRz = .05; P.eR = .35; };
export function NIGHT5() {
  const ms = melesSrc(); if (!ms || ms.done) return null;
  if (N5.st === 0) return { x: HIDE.x, z: HIDE.z, txt: 'Meles\'te kasaların arkasına saklan', k: 'area', area: 2.6 };
  if (N5.st === 1) return { x: V5.x, z: V5.z, txt: 'Kıpırdama... Kamyonet geliyor', noArrow: true };
  if (N5.st < 3) return { x: -35.5, z: -394.6, txt: 'Boşaltmayı fotoğrafla', k: 'photo' };
  if (N5.st === 3) return { x: SOF.x, z: SOF.z, txt: 'Şoförü yakala!', k: 'chase' };
  return { x: ms.x, z: ms.z, txt: 'Hortumu sök: Meles ağzı', k: 'src' };
}

// otomatik soru: bütün notlar toplanınca, konuşma bitince
let qWait = 0;
TICKS.push(dt => {
  const w2 = !!A && d2work(); XM.forEach((o, i) => { o.visible = w2; });
  if (!A || dedBusy() || CLOCK.day < 1) return;
  if (CLOCK.day === 1 && met(1) && noteCount(D1) === D1.length && !solved('d1-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .6) { qWait = 0; ask(Q1); } }
  if (CLOCK.day === 5 && met(5) && noteCount(D5) === D5.length && !solved('d5-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .6) { qWait = 0; ask(Q5); } }
  if (d2work() && sampN() === S2.length && !solved('d2-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .8) { qWait = 0; ask(Q2()); } }
});
PRE[6] = panoGoal;
export function initVaka(api) { A = api; setPanoApi(api); }
if (/[?&]dbg/.test(location.search)) window.__vaka = { PRE, WORK, Q1, T1, S2, Q2, TL, PLB, S4, SED, NURI, N5, V5, SOF, HIDE, Q5 };
