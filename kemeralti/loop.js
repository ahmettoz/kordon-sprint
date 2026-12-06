// Kemeraltı teslimat döngüsü: dükkândan al → müşteriye götür → ₺ kazan → kıyafet aç
import * as THREE from '../js/three.module.min.js';
import { streetCenter, SOLIDS, scene, camera, H, hero, SHOP_SPOTS, TICKS, walkable, tm, $, rnd, lerp, clamp, REDUCED, setOnStart } from './k.js';

const ACC = 0xff5b1f;
const LS = { tl: 'km-tl', n: 'km-n', cap: 'km-cap' };
const S = { tl: +localStorage.getItem(LS.tl) || 0, n: +localStorage.getItem(LS.n) || 0, shown: 0, job: null, stage: 0, t0: 0 };
S.shown = S.tl;

// ---------- ürünler (çizilmiş ikonlar, emoji yok) ----------
const ITEMS = {
  boyoz: { ad: 'Boyoz', shop: 'BOYOZ', pay: 35, col: 0xe9c46a,
    svg: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="9" ry="6" fill="#f3d38a"/><path d="M12 14c0-2 2-2.5 3-1.5s.5 3.2-2 3.4S8.6 14 9.5 11.8 14 8.6 16.4 10" fill="none" stroke="#b9853f" stroke-width="1.6" stroke-linecap="round"/></svg>' },
  kumru: { ad: 'Kumru', shop: 'KUMRU', pay: 45, col: 0xd08a6a,
    svg: '<svg viewBox="0 0 24 24"><path d="M3 12c0-4 4-6 9-6s9 2 9 6z" fill="#e0a865"/><rect x="3" y="12" width="18" height="2.2" rx="1" fill="#d96c9a"/><rect x="3" y="14" width="18" height="1.8" rx=".9" fill="#9baa6b"/><path d="M3 16h18c0 2-3 3-9 3s-9-1-9-3z" fill="#e0a865"/></svg>' },
  paket: { ad: 'Paket', shop: null, pay: 55, col: 0xb98a5e,
    svg: '<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v9l-8 4-8-4z" fill="#d1a373"/><path d="M4 8l8 4 8-4M12 12v9" fill="none" stroke="#8a6440" stroke-width="1.4"/><path d="M8 6l8 4" stroke="#f6efe2" stroke-width="1.6"/></svg>' },
};
const PIN = '<svg viewBox="0 0 24 24"><path d="M12 22s7-7.2 7-12.2A7 7 0 0 0 5 9.8C5 14.8 12 22 12 22z" fill="#FF5B1F"/><circle cx="12" cy="9.8" r="2.6" fill="#fff"/></svg>';
const COIN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 7v10M10 10.5l5-2M10 13.5l5-2M10 17c3 0 5-1.5 5-4" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>';
$('wIc').innerHTML = COIN;

// ---------- kıyafetler (orta hedef) ----------
const CAPS = [{ at: 0, c: 0xd96c9a, ad: 'Pembe kasket' }, { at: 150, c: 0x6f9fb3, ad: 'Mavi kasket' }, { at: 400, c: 0x9baa6b, ad: 'Zeytin kasket' }, { at: 800, c: 0xe9c46a, ad: 'Altın kasket' }, { at: 1500, c: 0xf6efe2, ad: 'Beyaz kasket' }];
const nextCap = () => CAPS.find(c => c.at > S.tl);
function applyCap() { const best = CAPS.filter(c => c.at <= S.tl).pop(); hero.body.children[2].material = tm(best.c); hero.body.children[3].material = tm(best.c); }
applyCap();

// ---------- ses (WebAudio, sentez) ----------
let AC = null;
function audio() { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC && AC.state === 'suspended') AC.resume(); }
function tone(f, t0, d, type = 'sine', g = .14, f2) { if (!AC) return; const o = AC.createOscillator(), v = AC.createGain(), t = AC.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v).connect(AC.destination); o.start(t); o.stop(t + d + .05); }
const SFX = {
  pick() { tone(520, 0, .12, 'triangle', .16, 880); tone(990, .07, .14, 'sine', .1); },
  coin() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .07, .22, 'triangle', .12)); tone(196, 0, .25, 'sine', .12, 98); },
  tick() { tone(1400, 0, .03, 'square', .025); },
  unlock() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, .35, 'triangle', .1)); },
};

// ---------- işaretçiler: yerde halka + üstte zıplayan ikon ----------
function iconTex(svg, ring) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  g.fillStyle = ring; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill();
  const im = new Image(); im.onload = () => { g.drawImage(im, 26, 26, 76, 76); t.needsUpdate = true; }; im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '));
  return t;
}
const TEX = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, iconTex(v.svg, '#FF5B1F')]));
TEX.pin = iconTex('<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#2a2420"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7z" fill="#2a2420"/></svg>', '#FF5B1F');
function marker() {
  const G = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.35, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .9, depthWrite: false }));
  ring.position.y = .05; G.add(ring);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .6, depthWrite: false })); pulse.position.y = .04; G.add(pulse);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 5, 24, 1, true), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 2.5; G.add(beam);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.boyoz, depthTest: false, transparent: true })); sp.scale.set(1.1, 1.1, 1); sp.position.y = 3; sp.renderOrder = 10; G.add(sp);
  G.visible = false; scene.add(G);
  return { G, ring, pulse, sp, beam };
}
const MK = marker();

// müşteri: küçük, el sallayan yerli figür (kendi tasarımımız)
function makePerson() {
  const G = new THREE.Group(), b = new THREE.Group(); G.add(b);
  const shirt = tm(0x6f9fb3), skin = tm(0xe8bf98);
  const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; b.add(o); return o; };
  const torso = mk(new THREE.CapsuleGeometry(.3, .45, 4, 10), shirt, 0, 1.02, 0);
  mk(new THREE.SphereGeometry(.28, 14, 10), skin, 0, 1.62, 0);
  const hair = mk(new THREE.SphereGeometry(.29, 14, 8, 0, 6.3, 0, 1.3), tm(0x3a2c25), 0, 1.66, -.02);
  for (const s of [-1, 1]) mk(new THREE.CapsuleGeometry(.1, .45, 3, 8), tm(0x4a4a55), s * .13, .38, 0);
  const armL = new THREE.Group(); armL.position.set(-.4, 1.3, 0); b.add(armL); const a1 = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .38, 3, 8), shirt); a1.position.y = -.27; armL.add(a1);
  const armR = new THREE.Group(); armR.position.set(.4, 1.3, 0); b.add(armR); const a2 = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .38, 3, 8), shirt); a2.position.y = -.27; armR.add(a2);
  G.visible = false; scene.add(G);
  return { G, b, armL, armR, torso, hair, shirt: [torso, a1, a2] };
}
const CUST = makePerson();
// kurye elindeki ürün
const HAND = new THREE.Mesh(new THREE.BoxGeometry(.34, .22, .3), tm(0xd1a373)); HAND.position.set(0, -.62, .14); HAND.visible = false; hero.armR.add(HAND);

// yön oku (yerde, kuryenin önünde)
const ARROW = (() => { const s = new THREE.Shape(); s.moveTo(0, .55); s.lineTo(.42, 0); s.lineTo(.17, 0); s.lineTo(.17, -.4); s.lineTo(-.17, -.4); s.lineTo(-.17, 0); s.lineTo(-.42, 0); s.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: .85, depthWrite: false })); m.renderOrder = 5; scene.add(m); m.visible = false; return m; })();

// ---------- VFX: konfeti + uçan para ----------
const PARTS = []; const confGeo = new THREE.PlaneGeometry(.14, .09);
const CONF = [0xd96c9a, 0xa8d5e2, 0x9baa6b, 0xe9c46a, 0xff5b1f, 0xf6efe2].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
function burst(x, y, z, n = 46) {
  if (REDUCED) n = 12;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(confGeo, CONF[i % CONF.length]); m.position.set(x, y, z); const a = rnd() * 6.28, s = 2 + rnd() * 3.5; m.userData = { vx: Math.cos(a) * s, vy: 4 + rnd() * 4, vz: Math.sin(a) * s, rx: rnd() * 10, ry: rnd() * 10, life: 1.6 + rnd() }; scene.add(m); PARTS.push(m); }
}
function partsTick(dt) {
  for (let i = PARTS.length - 1; i >= 0; i--) { const m = PARTS[i], u = m.userData; u.life -= dt; u.vy -= 9 * dt; u.vx *= .985; u.vz *= .985; if (u.vy < -1.5) u.vy = -1.5 - (u.vy + 1.5) * .5; m.position.x += u.vx * dt; m.position.y = Math.max(.03, m.position.y + u.vy * dt); m.position.z += u.vz * dt; m.rotation.x += u.rx * dt; m.rotation.y += u.ry * dt; if (u.life <= 0) { scene.remove(m); PARTS.splice(i, 1); } }
}
const v3 = new THREE.Vector3();
function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }
function floatText(txt, x, y, z, cls = '') {
  const el = document.createElement('div'); el.className = 'fx ' + cls; el.textContent = txt; document.body.appendChild(el);
  const [sx, sy] = toScreen(x, y, z); el.style.left = sx + 'px'; el.style.top = sy + 'px';
  el.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-34px) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-70px) scale(1)', opacity: 0 }], { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => el.remove();
}
function coinsToWallet(x, y, z, n = 7) {
  const [sx, sy] = toScreen(x, y, z), w = $('wIc').getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div'); el.className = 'coin'; el.innerHTML = COIN; document.body.appendChild(el);
    const ox = (rnd() - .5) * 90, oy = -30 - rnd() * 60;
    el.animate([{ transform: `translate(${sx}px,${sy}px) scale(.4)`, opacity: 0 }, { transform: `translate(${sx + ox}px,${sy + oy}px) scale(1)`, opacity: 1, offset: .3 }, { transform: `translate(${w.left + w.width / 2 - 13}px,${w.top + w.height / 2 - 13}px) scale(.7)`, opacity: 1 }],
      { duration: 900 + i * 70, easing: 'cubic-bezier(.35,0,0,1)', delay: i * 40 }).onfinish = () => { el.remove(); $('wIc').animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  }
}
let fovKick = 0;

// ---------- HUD ----------
function setObj(ic, txt) { $('oIc').innerHTML = ic; $('oTxt').textContent = txt; const o = $('obj'); o.hidden = false; o.classList.remove('pop'); void o.offsetWidth; o.classList.add('pop'); setTimeout(() => o.classList.remove('pop'), 500); }
function walletSub() { const n = nextCap(); $('wSub').textContent = n ? `${S.n} TESLİMAT · ${n.ad.toUpperCase()} ₺${n.at}` : `${S.n} TESLİMAT`; }
function money() { $('wMoney').textContent = '₺' + Math.round(S.shown); }

// ---------- işler ----------
const START_JOB = { item: 'boyoz', from: { x: 22, z: -5, cart: true, name: 'BOYOZ ARABASI' }, to: { x: 4, z: -14 } };
// boyoz arabası meydanda (ilk ödül 30 sn içinde)
{
  const G = new THREE.Group(); G.position.set(START_JOB.from.x, 0, START_JOB.from.z - 1.6); scene.add(G);
  const wood = tm(0xb98a5e), red = tm(0xd96c9a), cream = tm(0xf6efe2), dk = tm(0x3b3632);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  add(new THREE.BoxGeometry(1.8, .7, .9), red, 0, .85, 0); add(new THREE.BoxGeometry(1.9, .08, 1), cream, 0, 1.24, 0);
  for (const s of [-1, 1]) { const w = add(new THREE.CylinderGeometry(.32, .32, .1, 14).rotateX(Math.PI / 2), dk, s * .6, .32, .5); }
  add(new THREE.BoxGeometry(1.5, .4, .7), new THREE.MeshToonMaterial({ color: 0xe8f2f2, transparent: true, opacity: .45 }), 0, 1.48, 0);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.15, .17, .07, 10), tm(0xe9c46a), -.5 + (i % 3) * .5, 1.33, -.12 + Math.floor(i / 3) * .24);
  for (const [x, z] of [[-.85, -.4], [.85, -.4], [-.85, .4], [.85, .4]]) add(new THREE.CylinderGeometry(.03, .03, 1.4, 6), wood, x, 1.9, z);
  const ca = add(new THREE.PlaneGeometry(2.1, 1.3).rotateX(-Math.PI / 2), tm(0xffffff, { side: THREE.DoubleSide, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6efe2' : '#FF5B1F'; g.fillRect(i * 8, 0, 8, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }), 0, 2.6, 0);
  SOLIDS.push([START_JOB.from.x, START_JOB.from.z - 1.6, 1.1]);
}

function pickDrop(from) {
  const c = SHOP_SPOTS.filter(s => !s.court && walkable(s.x, s.z, .2)).map(s => ({ s, d: Math.hypot(s.x - from.x, s.z - from.z) })).filter(o => o.d > 28 && o.d < 85);
  const o = c.length ? c[Math.floor(rnd() * c.length)].s : { x: 0, z: 18 };
  return mid({ x: o.x, z: o.z, name: o.name });
}
// dükkân kapısından sokak ortasına doğru çek (tente altında, duvar dibinde kalmasın)
function mid(p) { const c = streetCenter(p.x, p.z); if (c && c[2] < 5 && !walkable(p.x, p.z, 1.6)) { const k = Math.min(1, (c[2] - .6) / c[2]); return { ...p, x: lerp(p.x, c[0], Math.max(0, k)), z: lerp(p.z, c[1], Math.max(0, k)) }; } return p; }
function newJob() {
  if (S.n === 0) return { ...START_JOB };
  const kinds = ['boyoz', 'kumru', 'paket'], item = kinds[S.n % 3];
  const it = ITEMS[item];
  let src = SHOP_SPOTS.filter(s => !s.court && walkable(s.x, s.z, .2) && (!it.shop || s.name === it.shop));
  if (!src.length) src = SHOP_SPOTS.filter(s => !s.court && walkable(s.x, s.z, .2));
  src.sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z));
  const from = src[Math.min(src.length - 1, Math.floor(rnd() * Math.min(3, src.length)))];
  return { item, from: mid({ x: from.x, z: from.z, name: from.name }), to: pickDrop(from) };
}
function target() { return S.stage === 0 ? S.job.from : S.job.to; }
function begin() {
  S.job = newJob(); S.stage = 0; S.t0 = performance.now();
  const it = ITEMS[S.job.item];
  MK.sp.material.map = TEX[S.job.item]; MK.G.visible = true; MK.G.position.set(S.job.from.x, 0, S.job.from.z);
  CUST.G.visible = false;
  setObj(it.svg, `${it.ad} al`);
}
function picked() {
  const it = ITEMS[S.job.item]; S.stage = 1; SFX.pick(); burst(H.x, 1.2, H.z, 18);
  HAND.material = tm(it.col); HAND.visible = true;
  const to = S.job.to; MK.G.position.set(to.x, 0, to.z); MK.sp.material.map = TEX.pin;
  CUST.G.position.set(to.x, 0, to.z); CUST.G.visible = true;
  const sc = [0x6f9fb3, 0xd96c9a, 0x9baa6b, 0xe9c46a, 0xa8d5e2][S.n % 5]; CUST.shirt.forEach(m => m.material = tm(sc));
  CUST.G.lookAt(H.x, 0, H.z);
  setObj(PIN, `${it.ad} teslim et`);
}
function delivered() {
  const it = ITEMS[S.job.item], secs = (performance.now() - S.t0) / 1000, d0 = Math.hypot(S.job.to.x - S.job.from.x, S.job.to.z - S.job.from.z);
  const tip = secs < d0 / 3.2 + 8 ? Math.round(it.pay * .4 / 5) * 5 : 0, gain = it.pay + tip;
  const before = S.tl; S.tl += gain; S.n++; localStorage.setItem(LS.tl, S.tl); localStorage.setItem(LS.n, S.n);
  HAND.visible = false; MK.G.visible = false; SFX.coin(); burst(S.job.to.x, 1.6, S.job.to.z); fovKick = 1;
  floatText(`+₺${gain}`, S.job.to.x, 2.4, S.job.to.z, 'big'); if (tip) setTimeout(() => floatText(`hızlı bahşiş +₺${tip}`, S.job.to.x, 2.2, S.job.to.z, 'small'), 350);
  coinsToWallet(S.job.to.x, 1.8, S.job.to.z); cheer = 1.4;
  const un = CAPS.find(c => c.at > before && c.at <= S.tl);
  if (un) setTimeout(() => { applyCap(); SFX.unlock(); burst(H.x, 2, H.z, 60); setObj('<svg viewBox="0 0 24 24"><path d="M3 15c0-5 4-8 9-8s9 3 9 8z" fill="#fff"/><rect x="2" y="15" width="20" height="3" rx="1.5" fill="#fff"/></svg>', `Yeni: ${un.ad}`); }, 1300);
  walletSub();
  setTimeout(() => { if (S.job && S.stage === 2) { CUST.G.visible = false; begin(); } }, un ? 3400 : 1800);
  S.stage = 2;
}
let cheer = 0;

// ---------- her kare ----------
let lastTick = 0;
TICKS.push((dt, t) => {
  partsTick(dt);
  if (Math.abs(S.shown - S.tl) > .5) { const prev = Math.round(S.shown); S.shown = lerp(S.shown, S.tl, 1 - Math.exp(-dt * 3.2)); if (Math.abs(S.shown - S.tl) < .6) S.shown = S.tl; money(); if (Math.round(S.shown) !== prev && t - lastTick > .05) { SFX.tick(); lastTick = t; } }
  fovKick = Math.max(0, fovKick - dt * 2.2); const baseF = camera.aspect < 1 ? 68 : 55; camera.fov = baseF - Math.sin(fovKick * Math.PI) * 3; camera.updateProjectionMatrix();
  if (!S.job) return;
  // işaretçi animasyonu
  const pulse = (t * .9) % 1; MK.pulse.scale.setScalar(1 + pulse * .9); MK.pulse.material.opacity = .6 * (1 - pulse);
  MK.sp.position.y = 3 + Math.sin(t * 3) * .18; MK.ring.rotation.y = t * .6;
  // müşteri el sallar, teslimde zıplar
  if (CUST.G.visible) { const wave = Math.sin(t * 8); CUST.armR.rotation.z = 2.5 + wave * .35; CUST.armL.rotation.z = cheer > 0 ? -2.5 - wave * .35 : -.1; CUST.b.position.y = cheer > 0 ? Math.abs(Math.sin(t * 10)) * .35 : 0; cheer = Math.max(0, cheer - dt); const dx = H.x - CUST.G.position.x, dz = H.z - CUST.G.position.z; CUST.G.rotation.y = Math.atan2(dx, dz); }
  if (S.stage === 2) { ARROW.visible = false; return; }
  const tg = target(), dx = tg.x - H.x, dz = tg.z - H.z, d = Math.hypot(dx, dz);
  $('oMeta').textContent = Math.max(0, Math.round(d)) + ' m';
  // yön oku
  ARROW.visible = d > 5; if (ARROW.visible) { const a = Math.atan2(dx, dz); ARROW.position.set(H.x + Math.sin(a) * 1.6, .08, H.z + Math.cos(a) * 1.6); ARROW.rotation.y = a + Math.PI; ARROW.material.opacity = .55 + Math.sin(t * 6) * .25; }
  if (d < (S.stage === 0 ? 1.7 : 2.1)) S.stage === 0 ? picked() : delivered();
});

setOnStart(() => {
  audio(); $('wallet').hidden = false; money(); walletSub();
  setTimeout(begin, 500);
});
document.addEventListener('pointerdown', audio, { once: true });
if (/[?&]dbg/.test(location.search)) window.__L = { S, begin, target: () => S.job && target() };
