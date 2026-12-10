// Körfez: oyunun amacı. Bulanık, kokulu bir körfezle başlarsın; temizledikçe deniz maviye döner.
// Semt semt yöntem: Kordon = elle temizleme (kepçe), Alsancak = kaynak bulma, Kemeraltı = ikna.
// Gerçek veriler (2026-12-08 bakıldı):
//  - Ağu 2024 Bayraklı toplu balık ölümleri, sebep kirlilikten düşen oksijen: dailysabah.com/turkiye/turkiyes-izmir-bay-faces-mass-fish-deaths-pollution-issues/news
//  - Çiğli AAT'den 2022'den beri günde 150-200 bin m³ arıtılmamış su; dereler + yağmur suyu karışımı: haber.sol.org.tr/haber/izmir-korfezi-nasil-kurtulur-396530
//  - 2000 Büyük Kanal Projesi, koli basili ~3 milyon → 30: hurriyet.com.tr/ege/izmir-korfezinde-yuzmeye-az-kaldi-28484631
//  - Gediz Deltası dünyadaki flamingoların ~%10'u: en.wikipedia.org/wiki/Gediz_Delta
import * as THREE from '../js/three.module.min.js';
import { scene, H, TICKS, $, rnd, tm, CTRL } from './k.js';
import { HOOKS } from './minigames.js';
import { seaMat } from './seaside.js';

let A = null;
export const KZ = { clean: Math.min(1, +localStorage.getItem('km-korfez') || 0), shown: 0, facts: +localStorage.getItem('km-kzf') || 0 };
KZ.shown = KZ.clean;
export const FACTS = [
  ['Ağustos 2024', 'Bayraklı\'da kıyıya binlerce ölü balık vurdu. Sebep: kirlilik yüzünden suda oksijen bitti.'],
  ['Çiğli arıtma tesisi', '2022\'den beri günde 150-200 bin ton atık su arıtılmadan körfeze gidiyor.'],
  ['Yağmur yağınca', 'Derelerde yağmur suyu ile kanalizasyon karışıyor ve doğrudan iç körfeze akıyor.'],
  ['2000 yılı', 'Büyük Kanal Projesi açıldı; denizdeki mikrop sayısı 3 milyondan 30\'a indi. Yani olabiliyor!'],
  ['Gediz Deltası', 'Dünyadaki flamingoların yaklaşık %10\'u körfezin kuzeyinde yaşıyor. Temiz su onlar için de şart.'],
];
const save = () => { localStorage.setItem('km-korfez', KZ.clean.toFixed(3)); localStorage.setItem('km-kzf', KZ.facts); };
export function addClean(n, x, z) {
  const before = KZ.clean; KZ.clean = Math.min(1, KZ.clean + n); save();
  if (x !== undefined) cleanWave(Math.min(x, QX - 4), Math.max(-412, Math.min(-32, z)), n >= .05);
  if (A && x !== undefined) { A.float(`+${Math.round(n * 100)}% körfez`, x, 2.6, z, 'small'); const tl = n < .02 ? 5 : Math.round(n * 90) * 10; A.gain && A.gain(tl, 1, x, 1.4, z); }
  for (const m of [.25, .5, .75, 1]) if (before < m && KZ.clean >= m) dispatchEvent(new CustomEvent('km-korfez', { detail: m }));
  const step = Math.floor(KZ.clean * 10); if (A && step > Math.floor(before * 10) && KZ.facts < FACTS.length && step % 2 === 0) { const f = FACTS[KZ.facts++]; save(); setTimeout(() => A.talk(f[0], [f[1]]), 900); }
}

// ---------- denizde yüzen çöpler (Kordon rıhtımı boyunca) ----------
const N = 40, QX = -44.6;
const GEOS = [new THREE.CylinderGeometry(.15, .15, .7, 7).rotateZ(Math.PI / 2), new THREE.SphereGeometry(.45, 7, 5).scale(1, .3, .8), new THREE.BoxGeometry(.62, .24, .46)];
const COLS = [0x7fc6e8, 0xffffff, 0xff8a5b, 0xf2e6c8, 0xd96c9a, 0x9bd17a];
const TR = []; const got = new Set(JSON.parse(localStorage.getItem('km-cop') || '[]'));
const IMs = GEOS.map(g => { const m = new THREE.InstancedMesh(g, new THREE.MeshToonMaterial({ color: 0xffffff }), N); m.frustumCulled = false; scene.add(m); return m; });
{ const c = new THREE.Color(); for (let i = 0; i < N; i++) { const k = i % 3, cl = Math.floor(i / 5), t = { i, k, x: QX - 4.6 - rnd() * 3, z: -55 - cl * 46 + (rnd() - .5) * 5, r: rnd() * 6, alive: !got.has(i), fly: 0 };
  IMs[k].setColorAt(i, c.setHex(COLS[(i * 7) % COLS.length])); TR.push(t); } }
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0, 0, 0);
function place(t, time) {
  if ((!t.alive || KZ.shown > .985) && t.fly <= 0) { m4.compose(v.set(0, -50, 0), q, zero); IMs[t.k].setMatrixAt(t.i, m4); return; }
  let x = t.x + Math.sin(time * .3 + t.r) * .3, y = -.82 + Math.sin(time * 1.4 + t.r) * .06, z = t.z + Math.cos(time * .25 + t.r) * .3, s = 1;
  if (t.fly > 0) { const k = 1 - t.fly / .55; x += (H.x - x) * k; z += (H.z - z) * k; y += Math.sin(k * Math.PI) * 2.2 + k * 1; s = 1 - k * .8; }
  e.set(Math.sin(time + t.r) * .2, t.r + time * .1, 0); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, one.clone().multiplyScalar(s * 1.45)); IMs[t.k].setMatrixAt(t.i, m4);
}
function nearest() { let b = null, bd = 12; if (H.x > QX + 3.2 || KZ.clean >= 1 || (window.__proOn && window.__proOn())) return null; for (const t of TR) { if (!t.alive) continue; const d = Math.hypot(t.x - H.x, t.z - H.z); if (d < bd) { bd = d; b = t; } } return b; }
// çöp adaları: 8 küme (5'er parça). Tek tek değil, ağ atıp hepsini birden çek.
const CLN = 8;
// her kümenin altında yüzen bir "çöp adası": kirli köpük + yağ parlaması + küçük çöp kırıntıları (toplanınca batar)
const ISL = [];
{ const foamM = new THREE.MeshToonMaterial({ color: 0x6f6845 }), slickM = new THREE.MeshBasicMaterial({ color: 0x9c8fb8, transparent: true, opacity: .28, depthWrite: false }), bitM = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: false });
  for (let c = 0; c < CLN; c++) { const G = new THREE.Group(), cz = -55 - c * 46; G.position.set(QX - 6.1, -.86, cz); scene.add(G);
    const sh = new THREE.Shape(); for (let a = 0; a <= 24; a++) { const th = a / 24 * Math.PI * 2, r = 2.6 + Math.sin(th * 3 + c) * .5 + Math.sin(th * 7 + c * 2) * .25; const px = Math.cos(th) * r * .8, pz = Math.sin(th) * r * 1.35; a ? sh.lineTo(px, pz) : sh.moveTo(px, pz); }
    const foam = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2), foamM); foam.position.y = .05; G.add(foam); const rim = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8e2c8 })); rim.scale.set(1.12, 1, 1.1); rim.position.y = .03; G.add(rim);
    const slick = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24).rotateX(-Math.PI / 2), slickM); slick.scale.z = 1.5; slick.position.y = .005; G.add(slick);
    for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(k % 2 ? new THREE.BoxGeometry(.25, .08, .18) : new THREE.CylinderGeometry(.06, .06, .3, 5).rotateZ(Math.PI / 2), tm(COLS[(k + c) % COLS.length])); const a = rnd() * 6.28, r = rnd() * 2.2; b.position.set(Math.cos(a) * r * .8, .1, Math.sin(a) * r * 1.3); b.rotation.y = rnd() * 6; G.add(b); }
    ISL.push({ G, c, sink: 0 }); } }
TICKS.push((dt, t) => { for (const I of ISL) { const alive = !!clusterInfo(I.c) && KZ.shown <= .985; if (!alive) I.sink = Math.min(1, I.sink + dt * .6); I.G.visible = I.sink < 1; if (!I.G.visible) continue; I.G.position.y = -.86 + Math.sin(t * 1.2 + I.c) * .04 - I.sink * .6; I.G.rotation.y = Math.sin(t * .2 + I.c) * .08; I.G.scale.setScalar(1 - I.sink * .5); } });
export function clusterInfo(c) { let n = 0, x = 0, z = 0; for (const t of TR) if (Math.floor(t.i / 5) === c && t.alive) { n++; x += t.x; z += t.z; } return n ? { c, n, x: x / n, z: z / n } : null; }
function nearCluster() { const t = nearest(); return t ? clusterInfo(Math.floor(t.i / 5)) : null; }
const NET_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M3 21l8-8"/><circle cx="15" cy="9" r="5.5"/><path d="M11.5 5.5l7 7M12 11l5-5"/></svg>';
const NET = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(1.1, .06, 6, 24), tm(0xe9c46a)); r.rotation.x = Math.PI / 2; NET.add(r); const m = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4ece0, transparent: true, opacity: .45, side: THREE.DoubleSide, wireframe: true })); NET.add(m); }
NET.visible = false; scene.add(NET);
const NT = { on: 0, t: 0, x0: 0, z0: 0, cl: null };
function throwNet() { const C = nearCluster(); if (!C || NT.on) return; Object.assign(NT, { on: 1, t: 0, x0: H.x, z0: H.z, cl: C }); NET.visible = true; A.whoosh(); A.tick(); }
function netTick(dt) {
  if (!NT.on) return; NT.t += dt; const C = NT.cl;
  if (NT.on === 1) { const k = Math.min(1, NT.t / .5); NET.position.set(NT.x0 + (C.x - NT.x0) * k, 1.2 + Math.sin(k * Math.PI) * 3 - k * 2, NT.z0 + (C.z - NT.z0) * k); NET.rotation.y += dt * 8; NET.scale.setScalar(.4 + k * .9);
    if (k >= 1) { NT.on = 2; NT.t = 0; A.splash && A.splash(); A.burstAt(C.x, -.6, C.z, 30); let i = 0;
      for (const t of TR) if (Math.floor(t.i / 5) === C.c && t.alive) { t.alive = false; got.add(t.i); setTimeout(() => { t.fly = .55; }, i * 90); i++; }
      localStorage.setItem('km-cop', JSON.stringify([...got])); } }
  else { const k = Math.min(1, NT.t / .9); NET.position.set(C.x + (H.x - C.x) * k, -.5 + Math.sin(k * Math.PI) * 2.5 + k * 1.5, C.z + (H.z - C.z) * k); NET.scale.setScalar(1.3 - k * .9);
    if (k >= 1) { NT.on = 0; NET.visible = false; A.plop && A.plop(); A.chime(3); A.kick(); A.burstAt(H.x, 1.4, H.z, 24); addClean(.01 * C.n, C.x, C.z); A.float(`${C.n} çöp toplandı`, H.x, 3.2, H.z, 'big'); } }
}
function scoop() { throwNet(); }
HOOKS.push(() => { if (!A || NT.on) return null; const C = nearCluster(); return C ? ['net', NET_SVG, `AĞ AT · ${C.n} ÇÖP`, throwNet] : null; });
// balık tutarken çöp çıkarsa da sayılır
addEventListener('km-junk', () => { if (A && KZ.clean < 1) addClean(.01, H.x, H.z); });
window.__kzClean = () => KZ.clean;

// ---------- temizlik dalgası: her iyilikte denizde mavi bir halka yayılır ----------
const WAVES = [];
const wRing = new THREE.RingGeometry(.8, 1.15, 48).rotateX(-Math.PI / 2), wDisc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
export function cleanWave(x, z, big) {
  const G = new THREE.Group(); G.position.set(x, -.74, z);
  const r = new THREE.Mesh(wRing, new THREE.MeshBasicMaterial({ color: 0xbff0f7, transparent: true, opacity: .9, depthWrite: false })); G.add(r);
  const d = new THREE.Mesh(wDisc, new THREE.MeshBasicMaterial({ color: 0x5cc3dc, transparent: true, opacity: .55, depthWrite: false })); d.position.y = -.01; G.add(d);
  scene.add(G); WAVES.push({ G, r, d, t: 0, max: big ? 26 : 13 });
}
function waveTick(dt) { for (let i = WAVES.length - 1; i >= 0; i--) { const w = WAVES[i]; w.t += dt; const k = Math.min(1, w.t / 2.6), e = 1 - Math.pow(1 - k, 3); w.G.scale.setScalar(1 + e * w.max); w.r.material.opacity = .9 * (1 - k); w.d.material.opacity = .55 * (1 - k) * (1 - k);
  if (k >= 1) { scene.remove(w.G); w.r.material.dispose(); w.d.material.dispose(); WAVES.splice(i, 1); } } }

// ---------- sıradaki iş: hep görünen hedef + yerde ok + uzaktan görünen mavi ışık ----------
const goalEl = document.createElement('div'); goalEl.id = 'kzGoal'; goalEl.hidden = true; $('hud').appendChild(goalEl);
const gcss = document.createElement('style'); gcss.textContent = `#kzGoal{position:absolute;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);max-width:min(460px,calc(100vw - 360px));background:#fbf7f0;color:#1b1d21;border-radius:999px;padding:8px 16px 8px 8px;display:flex;align-items:center;gap:10px;font:500 14px Geist,Arial;box-shadow:0 6px 0 rgba(0,0,0,.12);pointer-events:none;transition:opacity .4s}
#kzGoal i{flex:none;width:28px;height:28px;border-radius:50%;background:#5cc3dc;display:grid;place-items:center;font-style:normal}#kzGoal span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#kzGoal em{font:500 11px "Geist Mono",monospace;letter-spacing:.08em;color:#7a6f63;font-style:normal;flex:none}
#kzGoal.pop{animation:kzPop .6s cubic-bezier(.16,1,.3,1)}@keyframes kzPop{from{transform:translateX(-50%) scale(.8);opacity:0}}
body.photo #kzGoal,body.intro #kzGoal,body.ik #kzGoal,body.gal #kzGoal{display:none}
@media (max-width:760px){#kzGoal{top:calc(max(14px,env(safe-area-inset-top)) + 96px);left:max(14px,env(safe-area-inset-left));transform:none;max-width:calc(100vw - 168px);font-size:13px;padding:6px 12px 6px 6px}#kzGoal i{width:24px;height:24px}#kzGoal.pop{animation:none}#kzGoal{border-radius:18px}#kzGoal span{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25}}`;
document.head.appendChild(gcss);
const TARGET_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.4"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="#fff"/></svg>';
const GARROW = new THREE.Mesh(new THREE.ConeGeometry(.42, 1.1, 3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5cc3dc, transparent: true, opacity: .85, depthWrite: false })); GARROW.scale.y = .25; GARROW.visible = false; scene.add(GARROW);
const BEACON = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 50, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x5cc3dc, transparent: true, opacity: .3, depthWrite: false })); BEACON.visible = false; scene.add(BEACON);
export function clustersDone() { return doneClusters(); }
export function clusterGoal(txt = 'Çöp adasına ağ at') { const cls = []; for (let c = 0; c < CLN; c++) { const C = clusterInfo(c); if (C) cls.push(C); } return cls.length ? nearestOf(cls, C => ({ x: QX + 1.2, z: C.z, txt, k: 'cl' })) : null; }
function doneClusters() { let d = 0; for (let c = 0; c < CLN; c++) if (!clusterInfo(c)) d++; return d; }
function nearestOf(list, f) { let b = null, bd = 1e9; for (const o of list) { const p = f(o); const d = Math.hypot(p.x - H.x, p.z - H.z); if (d < bd) { bd = d; b = p; } } return b; }
const CLOCK_SLEEP = () => document.body.classList.contains('sleep');
export function nextGoal() {
  if (window.__dayGoal) { const g = window.__dayGoal(); if (g !== undefined) return g; }
  if (KZ.clean >= 1) return null;
  const cls = []; for (let c = 0; c < CLN; c++) { const C = clusterInfo(c); if (C) cls.push(C); }
  const clG = () => nearestOf(cls, C => ({ x: QX + 1.2, z: C.z, txt: 'Çöp adasına ağ at', k: 'cl' }));
  if (cls.length && doneClusters() < 2) return clG();
  const src = SRC.filter(s => !s.done); if (src.length) return nearestOf(src, s => ({ x: s.x, z: s.z, txt: `Kaynağı kapat: ${s.t}`, k: 'src' }));
  const ik = window.__ikLeft ? window.__ikLeft() : []; if (ik.length) return nearestOf(ik, P => ({ x: P.x, z: P.z, txt: `İkna et: ${P.ad}`, k: 'ik' }));
  return cls.length ? clG() : null;
}
let gT = 0, lastTxt = '';
function goalTick(dt, t) {
  if (!A) return; gT -= dt; const G = nextGoal();
  if (!G) { goalEl.hidden = true; GARROW.visible = BEACON.visible = false; return; }
  const d = Math.hypot(G.x - H.x, G.z - H.z);
  if (gT <= 0) { gT = .25; if (G.txt !== lastTxt) { lastTxt = G.txt; goalEl.classList.remove('pop'); void goalEl.offsetWidth; goalEl.classList.add('pop'); }
    goalEl.innerHTML = `<i>${TARGET_SVG}</i><span>${G.txt}</span><em>${G.noArrow ? '' : d < (G.area || 8) ? (G.area ? 'ARA' : 'BURADA') : Math.round(d) + ' m'}</em>`; goalEl.hidden = false; }
  const noA = G.noArrow || (G.area && d < G.area); // dedektif: iz sürerken / alanı ararken ok yok
  BEACON.visible = !noA && d > 6 && !CTRL.cam && !CLOCK_SLEEP(); BEACON.position.set(G.x, 25, G.z); BEACON.material.opacity = .22 + Math.sin(t * 3) * .08;
  GARROW.visible = !noA && d > 7 && !CTRL.lock; if (GARROW.visible) { const a = Math.atan2(G.x - H.x, G.z - H.z), r = CTRL.car ? 3.6 : 1.7; GARROW.position.set(H.x + Math.sin(a) * r, .1, H.z + Math.cos(a) * r); GARROW.rotation.y = a; GARROW.material.opacity = .6 + Math.sin(t * 6) * .25; }
}

// ---------- koku: kıyıdan yükselen yeşilimsi buğu, körfez temizlendikçe kaybolur ----------
const SN = 46, sp = new Float32Array(SN * 3), sph = [];
for (let i = 0; i < SN; i++) { sph.push(rnd() * 10); sp[i * 3] = QX - 2 - rnd() * 22; sp[i * 3 + 2] = -30 - rnd() * 390; }
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(170,180,110,.55)'); g.addColorStop(1, 'rgba(150,160,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
const smM = new THREE.PointsMaterial({ size: 5, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: .5 });
const SM = new THREE.Points(sg, smM); SM.frustumCulled = false; scene.add(SM);

// ---------- HUD: KÖRFEZ yüzdesi ----------
const btn = document.createElement('button'); btn.id = 'kzBtn'; btn.hidden = true; $('hud').appendChild(btn);
const css = document.createElement('style'); css.textContent = `#kzBtn{position:absolute;top:calc(max(14px,env(safe-area-inset-top)) + 46px);left:max(14px,env(safe-area-inset-left));pointer-events:auto;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);color:#fff;border:0;border-radius:999px;padding:8px 14px 8px 8px;display:flex;gap:8px;align-items:center;font:500 11px "Geist Mono",monospace;letter-spacing:.1em;cursor:pointer}
#kzBtn i{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;transition:background .6s}#kzBtn b{display:block;width:54px;height:5px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}#kzBtn b s{display:block;height:100%;background:#7fd0e0;transition:width .6s}
body.exp #kzBtn{top:max(14px,env(safe-area-inset-top))}body:not(.exp) #kzBtn{top:calc(max(14px,env(safe-area-inset-top)) + 106px)}body.exp #kesSh{top:calc(max(14px,env(safe-area-inset-top)) + 92px)}@media (max-width:560px){#kzBtn b{display:none}}`;
document.head.appendChild(css);
const dirtC = new THREE.Color(0x8a8a5a), cleanC = new THREE.Color(0x6cc6dc), tc = new THREE.Color();
function ui() { const p = Math.round(KZ.shown * 100); tc.copy(dirtC).lerp(cleanC, KZ.shown);
  btn.innerHTML = `<i style="background:#${tc.getHexString()}">💧</i>KÖRFEZ %${p}<b><s style="width:${p}%"></s></b>`; }
btn.onclick = () => { if (!A) return; const f = FACTS[Math.min(KZ.facts, FACTS.length) - 1] || FACTS[0];
  A.talk('Körfez', [`Körfez şu an %${Math.round(KZ.clean * 100)} temiz.`, 'Kordon\'da rıhtımdan çöpleri topla, kaynakları bul, insanları ikna et.', `${f[0]}: ${f[1]}`]); };

let last = -1;
TICKS.push((dt, t) => {
  netTick(dt); waveTick(dt); goalTick(dt, t);
  KZ.shown += (KZ.clean - KZ.shown) * Math.min(1, dt * 1.5);
  seaMat.uniforms.uDirty.value = 1 - KZ.shown;
  const p = Math.round(KZ.shown * 100); if (A && p !== last) { last = p; ui(); }
  for (const tr of TR) { if (tr.fly > 0) tr.fly -= dt; place(tr, t); } for (const m of IMs) m.instanceMatrix.needsUpdate = true;
  smM.opacity = Math.max(0, .55 - KZ.shown * .9); SM.visible = smM.opacity > .01;
  if (SM.visible) { const a = sg.attributes.position; for (let i = 0; i < SN; i++) { const y = ((t * .35 + sph[i]) % 4); a.array[i * 3 + 1] = -.6 + y; } a.needsUpdate = true; }
});
export function initKorfez(api) { A = api; btn.hidden = false; ui();
  localStorage.setItem('km-kzintro', 1); }
if (location.search.includes('dbg')) window.__kz = { KZ, addClean, TR, scoop, nearest };

// ---------- Alsancak: kirlilik kaynaklarını bul (yağmur suyu + kanalizasyon karışan ızgaralar, Meles ağzı) ----------
export const SRC = [
  { id: 'meles', x: -42.6, z: -397, t: 'Meles Çayı ağzı', big: true, s: ['Meles\'in ağzından kahverengi su akıyor.', 'Dere yatağına döşenmiş kanalizasyon hatları yağmurda taşıyor.'] },
  { id: 'kibris', x: 50, z: -228, t: 'Taşan ızgara', s: ['Yağmur ızgarası kanalizasyona bağlanmış.', 'Her yağmurda pis su doğrudan denize gidiyor.'] },
  { id: 'arka', x: 105, z: -300, t: 'Gizli boru', s: ['Bir atölyenin borusu yağmur hattına bağlı.', 'Sanayi atığı kimse görmeden körfeze akıyor.'] },
  { id: 'cross', x: 78, z: -345, t: 'Tıkalı kanal', s: ['Kanal çöple tıkanmış, pis su taşıyor.', 'Temizlenince yağmur suyu ayrı akabilir.'] },
  { id: 'kordon', x: 20, z: -150, t: 'Kordon\'a açılan boru', s: ['Bu boru arıtılmamış suyu Kordon\'a taşıyor.', 'Çiğli arıtma tesisinin yükü zaten fazla.'] },
];
const fixed = new Set(JSON.parse(localStorage.getItem('km-kzsrc') || '[]'));
const SG = new THREE.Group(); scene.add(SG);
const grateM = new THREE.MeshToonMaterial({ color: 0x3a3632 }), sludgeM = new THREE.MeshBasicMaterial({ color: 0x6b5a36, transparent: true, opacity: .85, depthWrite: false });
const coneM = new THREE.MeshToonMaterial({ color: 0xff8a3d }), stripeM = new THREE.MeshToonMaterial({ color: 0xffffff }), pipeM = new THREE.MeshToonMaterial({ color: 0x8a8f94 });
const SMK = [], srcSm = smM.clone(); srcSm.opacity = .6; srcSm.size = 3.4; // her kaynağın üstünde koku sütunu
for (const s of SRC) {
  const g = new THREE.Group(); g.position.set(s.x, 0, s.z); SG.add(g); s.g = g;
  if (s.big) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 2.4, 14, 1, true).rotateZ(Math.PI / 2), pipeM); p.material.side = THREE.DoubleSide; p.position.set(-2.9, -.55, 0); g.add(p);
    s.pl = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), sludgeM.clone()); s.pl.position.set(-9, -.78, 0); s.pl.scale.set(8, 1, 5); g.add(s.pl); }
  else { const gr = new THREE.Mesh(new THREE.BoxGeometry(1.1, .06, 1.1), grateM); gr.position.y = .03; g.add(gr);
    s.pl = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), sludgeM.clone()); s.pl.position.y = .045; s.pl.scale.set(1.5, 1, 1.2); g.add(s.pl); }
  s.fix = new THREE.Group(); s.fix.visible = false; g.add(s.fix); // tamir: turuncu dubalar
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4, c = new THREE.Mesh(new THREE.ConeGeometry(.22, .6, 10), coneM); c.position.set(Math.cos(a) * 1.3, .3, Math.sin(a) * 1.3); s.fix.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, .1, 10), stripeM); st.position.set(c.position.x, .36, c.position.z); s.fix.add(st); }
  s.done = fixed.has(s.id); if (s.done) { s.pl.visible = false; s.fix.visible = true; }
  const pts = new Float32Array(12 * 3); for (let i = 0; i < 12; i++) { pts[i * 3] = s.x + (rnd() - .5) * 1.4; pts[i * 3 + 2] = s.z + (rnd() - .5) * 1.4; }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pts, 3)); const P = new THREE.Points(bg, srcSm); P.frustumCulled = false; scene.add(P); SMK.push([s, bg, P]);
}
function nearSrc() { for (const s of SRC) if (!s.done && !(s.lock && s.lock()) && Math.hypot(s.x - H.x, s.z - H.z) < (s.big ? 6 : 3.6)) return s; return null; }
const WRENCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>';
function fixSrc() { const s = nearSrc(); if (!s) return; s.done = true; fixed.add(s.id); localStorage.setItem('km-kzsrc', JSON.stringify([...fixed]));
  s.fix.visible = true; s.fixT = 1; A.unlock ? A.unlock() : A.chime(3); A.burstAt(s.x, 1.2, s.z, 34); A.talk(s.t, [...s.s, 'Belediyeye bildirdin, ekip geldi. Kaynak kapandı!']);
  addClean(s.big ? .11 : .06, s.x, s.z); A.tick(); }
HOOKS.unshift(() => (A && nearSrc() ? ['src', WRENCH, 'KAYNAĞI KAPAT', fixSrc] : null));
window.__kzSrc = () => (A ? SRC.filter(s => !s.done) : []);
TICKS.push((dt, t) => {
  for (const [s, bg, P] of SMK) { P.visible = !s.done; if (s.done) { if (s.fixT > 0) { s.fixT -= dt; s.pl.visible = true; s.pl.material.opacity = .85 * Math.max(0, s.fixT); if (s.fixT <= 0) s.pl.visible = false; } continue; }
    const a = bg.attributes.position; for (let i = 0; i < 12; i++) a.array[i * 3 + 1] = ((t * .6 + i * .37) % 5); a.needsUpdate = true; s.pl.scale.x = (s.big ? 8 : 1.5) * (1 + Math.sin(t * 1.3 + s.x) * .06); }
});
if (location.search.includes('dbg')) window.__kzs = { SRC, fixSrc, nearSrc };
