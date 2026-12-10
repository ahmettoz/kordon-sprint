// Vakalar: her günün dedektif bulmacası (dedektif.js araçlarıyla). days.js her gün önce PRE[gün]() hedefini sorar;
// null dönünce Necati'nin defter sayfası çıkar ve günün asıl işi (temizlik) başlar. Bulmacayı çözmek = kaynağı bulmak.
import * as THREE from '../js/three.module.min.js';
import { H, TICKS, tm, scene } from './k.js';
import { HOOKS } from './minigames.js';
import { hasPage, addEvidence } from './dava.js';
import { SRC } from './korfez.js';
import { CLOCK } from './tod.js';
import { clue, ask, trail, trailGoal, trailDone, hasNote, solved, noteCount, dedBusy, testKit, DED, KIT_COL } from './dedektif.js';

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
// otomatik soru: bütün notlar toplanınca, konuşma bitince
let qWait = 0;
TICKS.push(dt => {
  const w2 = !!A && d2work(); XM.forEach((o, i) => { o.visible = w2; });
  if (!A || dedBusy() || CLOCK.day < 1) return;
  if (CLOCK.day === 1 && met(1) && noteCount(D1) === D1.length && !solved('d1-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .6) { qWait = 0; ask(Q1); } }
  if (d2work() && sampN() === S2.length && !solved('d2-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .8) { qWait = 0; ask(Q2()); } }
});
export function initVaka(api) { A = api; }
if (/[?&]dbg/.test(location.search)) window.__vaka = { PRE, WORK, Q1, T1, S2, Q2 };
