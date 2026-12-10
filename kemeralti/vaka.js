// Vakalar: her günün dedektif bulmacası (dedektif.js araçlarıyla). days.js her gün önce PRE[gün]() hedefini sorar;
// null dönünce Necati'nin defter sayfası çıkar ve günün asıl işi (temizlik) başlar. Bulmacayı çözmek = kaynağı bulmak.
import * as THREE from '../js/three.module.min.js';
import { H, TICKS, tm } from './k.js';
import { CLOCK } from './tod.js';
import { clue, ask, trail, trailGoal, trailDone, hasNote, solved, noteCount, dedBusy } from './dedektif.js';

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
  if (!A || dedBusy() || CLOCK.day < 1) return;
  if (CLOCK.day === 1 && met(1) && noteCount(D1) === D1.length && !solved('d1-q')) { if (sayOpen()) { qWait = 0; return; } qWait += dt; if (qWait > .6) { qWait = 0; ask(Q1); } }
});
export function initVaka(api) { A = api; }
if (/[?&]dbg/.test(location.search)) window.__vaka = { PRE, Q1, T1 };
