// Kemeraltı teslimat döngüsü: dükkândan al → müşteriye götür → ₺ kazan → kıyafet aç
import * as THREE from '../js/three.module.min.js';
import { STREETS, COURTS, streetCenter, SOLIDS, scene, camera, H, hero, SHOP_SPOTS, TICKS, walkable, tm, $, rnd, lerp, clamp, REDUCED, setOnStart } from './k.js';

const ACC = 0xff5b1f;
const LS = { tl: 'km-tl', n: 'km-n', xp: 'km-xp' };
const S = { tl: +localStorage.getItem(LS.tl) || 0, n: +localStorage.getItem(LS.n) || 0, xp: +localStorage.getItem(LS.xp) || 0, shown: 0, job: null, stage: 0, t0: 0 };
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

// ---------- seviye: çırak → kalfa → usta ----------
const NEED = lv => 20 + (lv - 1) * 15; // bir sonraki seviye için gereken xp
function lvOf(xp) { let lv = 1; while (xp >= NEED(lv)) { xp -= NEED(lv); lv++; } return { lv, cur: xp, need: NEED(lv) }; }
const TITLE = lv => lv <= 5 ? 'ÇIRAK' : lv <= 10 ? 'KALFA' : 'USTA';
const lvEl = document.createElement('div'); lvEl.id = 'lvl'; lvEl.hidden = true;
lvEl.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle id="lvRing" cx="22" cy="22" r="19" fill="none" stroke="#FF5B1F" stroke-width="4" stroke-linecap="round" transform="rotate(-90 22 22)" stroke-dasharray="119.4" stroke-dashoffset="119.4"/></svg><b id="lvN">1</b><span id="lvT">ÇIRAK</span>';
$('hud').appendChild(lvEl);
function lvHud() { const L = lvOf(S.xp); $('lvN').textContent = L.lv; $('lvT').textContent = TITLE(L.lv); $('lvRing').style.strokeDashoffset = 119.4 * (1 - L.cur / L.need); }

// ---------- konuşma balonu (tek seferde tek) ----------
const say = document.createElement('div'); say.id = 'say'; say.hidden = true; say.innerHTML = '<b id="sayN"></b><p id="sayT"></p>'; $('hud').appendChild(say);
let sayQ = [], sayCur = null, sayT0 = 0, sayK = 0;
function talk(name, lines) { sayQ = lines.map(t => [name, t]); nextLine(); } // yeni konuşma eskisini keser: tek balon
function nextLine() {
  const it = sayQ.shift(); sayCur = it || null; if (!it) { say.hidden = true; return; }
  say.hidden = false; $('sayN').textContent = it[0]; $('sayT').textContent = ''; sayT0 = performance.now(); sayK = 0;
  say.animate([{ transform: 'translateX(-50%) translateY(14px)', opacity: 0 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function sayTick() {
  if (!sayCur) return; const el = (performance.now() - sayT0) / 1000, txt = sayCur[1], k = REDUCED ? txt.length : Math.min(txt.length, Math.floor(el * 45));
  if (k !== sayK) { if (k % 3 === 0 && k < txt.length) tone(700 + rnd() * 200, 0, .03, 'triangle', .03); sayK = k; $('sayT').textContent = txt.slice(0, k); }
  if (el > txt.length / 45 + 1.6 + txt.length * .03) nextLine();
}
function skipSay() { if (sayCur && sayK < sayCur[1].length) sayT0 = performance.now() - sayCur[1].length / 45 * 1000; else nextLine(); }
addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'KeyE') && !say.hidden) skipSay(); });
say.style.pointerEvents = 'auto'; say.addEventListener('pointerdown', skipSay);

// ---------- Rıza Abi'nin boyoz dükkânı (meydanın güneyinde) ----------
const SHOP = { x: 27, z: -29.5 }, ABI_P = { x: 27, z: -26.4 }, PICK = { x: 27, z: -24.6, name: 'RIZA USTA' };
{
  const G = new THREE.Group(); G.position.set(SHOP.x, 0, SHOP.z); scene.add(G);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const wall = tm(0xf3dad6), wood = tm(0xb98a5e), cream = tm(0xf6efe2), dk = tm(0x3b3632);
  add(new THREE.BoxGeometry(6.4, 3.4, 3.2), wall, 0, 1.7, 0);
  add(new THREE.BoxGeometry(6.8, .35, 3.6), cream, 0, 3.55, 0);
  add(new THREE.BoxGeometry(5.2, 2.2, .1), dk, 0, 1.6, 1.61);
  add(new THREE.BoxGeometry(5.6, 1, .9), wood, 0, .5, 1.95); add(new THREE.BoxGeometry(5.8, .1, 1.05), cream, 0, 1.05, 1.95);
  for (let i = 0; i < 10; i++) add(new THREE.CylinderGeometry(.17, .19, .08, 12), tm(0xe9c46a), -2.2 + (i % 5) * 1.1, 1.14, 1.75 + Math.floor(i / 5) * .38);
  // fırın ağzı (sıcak ışık)
  add(new THREE.CircleGeometry(.55, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffa25a }), 1.6, 1.3, 1.67);
  // tente
  const st = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6efe2' : '#d96c9a'; g.fillRect(i * 8, 0, 8, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; return t; })();
  const aw = add(new THREE.PlaneGeometry(6.4, 1.6).rotateX(-Math.PI / 2 + .45), tm(0xffffff, { map: st, side: THREE.DoubleSide }), 0, 3, 2.3);
  // tabela
  const sg = document.createElement('canvas'); sg.width = 512; sg.height = 96; const g = sg.getContext('2d');
  g.fillStyle = '#2f3b45'; g.beginPath(); g.roundRect(0, 0, 512, 96, 14); g.fill(); g.fillStyle = '#f6efe2'; g.font = '600 46px Geist, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RIZA USTA · BOYOZ', 256, 52);
  const sT = new THREE.CanvasTexture(sg); sT.colorSpace = THREE.SRGBColorSpace;
  add(new THREE.PlaneGeometry(5, .94), tm(0xffffff, { map: sT }), 0, 4.3, 1.5);
  for (let x = -2.6; x <= 2.6; x += .9) SOLIDS.push([SHOP.x + x, SHOP.z + .6, 1.5]);
}
// Rıza Abi: göbekli, bıyıklı, önlüklü (bizim karakterimiz)
const ABI = (() => {
  const G = new THREE.Group(), b = new THREE.Group(); G.add(b); G.position.set(ABI_P.x, 0, ABI_P.z);
  const mk = (geo, m, x, y, z, p = b) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const skin = tm(0xe3b48c), shirt = tm(0xf6efe2), apron = tm(0x9baa6b);
  mk(new THREE.SphereGeometry(.46, 16, 12).scale(1, 1.15, .95), shirt, 0, 1.05, 0);
  mk(new THREE.SphereGeometry(.4, 14, 10, 0, 6.3, 0, 2).scale(1.05, 1.1, .7), apron, 0, .98, .16);
  mk(new THREE.SphereGeometry(.31, 16, 12), skin, 0, 1.78, 0);
  mk(new THREE.CapsuleGeometry(.05, .26, 3, 8).rotateZ(Math.PI / 2), tm(0x3a2c25), 0, 1.7, .29);
  mk(new THREE.SphereGeometry(.32, 14, 8, 0, 6.3, 0, 1.1), tm(0x8a8a8a), 0, 1.84, -.03);
  for (const s of [-1, 1]) { mk(new THREE.CapsuleGeometry(.12, .4, 3, 8), tm(0x4a4a55), s * .17, .35, 0); mk(new THREE.SphereGeometry(.035, 6, 6), tm(0x2a2420), s * .11, 1.82, .28); }
  const arm = s => { const p = new THREE.Group(); p.position.set(s * .5, 1.4, 0); b.add(p); mk(new THREE.CapsuleGeometry(.1, .42, 3, 8), shirt, 0, -.3, 0, p); return p; };
  const aL = arm(-1), aR = arm(1); scene.add(G); SOLIDS.push([ABI_P.x, ABI_P.z, .5]);
  return { G, b, aL, aR };
})();
// oyuncu dükkânın önünde başlar
H.x = 27; H.z = -18.5; H.h = Math.PI; hero.G.position.set(H.x, 0, H.z); hero.G.rotation.y = H.h;

// ---------- kapalı sokaklar: yol çalışması bariyeri (seviye ile açılır) ----------
const GATES = [
  { lv: 2, st: 'Han yolu', seg: 0, at: 7, ad: 'Han yolu ve Han avlusu' },
  { lv: 3, st: 'Kuzey aralık', seg: 0, at: 6, ad: 'Kuzey aralık ve küçük meydan' },
  { lv: 4, st: 'Anafartalar', seg: 2, at: 5, ad: 'Anafartalar\'ın devamı' },
  { lv: 4, st: 'Doğu aralık', seg: 0, at: 4, ad: 'Doğu aralık' },
  { lv: 5, st: 'Bakırcılar', seg: 0, at: 5, ad: 'Bakırcılar çarşısı' },
  { lv: 5, st: 'Bakırcılar', seg: 1, at: -7, ad: 'Bakırcılar çarşısı' },
];
const AREA = { 'Anafartalar:0': 1, 'Anafartalar:1': 1, 'Anafartalar:2': 4, 'Anafartalar:3': 4, 'Anafartalar:4': 4, 'Han yolu:0': 2, 'Kuzey aralık:0': 3, 'Kuzey aralık:1': 3, 'Doğu aralık:0': 4, 'Doğu aralık:1': 4, 'Bakırcılar:0': 5, 'Bakırcılar:1': 5, 'Han avlusu': 2, 'Küçük meydan': 3 };
function areaLv(x, z) {
  if (x > -44 && x < 40 && z > -32 && z < 32) return 1;
  for (const c of COURTS) if (Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hw) return AREA[c.n] || 1;
  const c = streetCenter(x, z); return c ? (AREA[c[3] + ':' + c[4]] || 1) : 9;
}
function lockTex(lv) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1b1d21'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 48, 15, Math.PI, 0); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(42, 48, 44, 32, 6); g.fill(); g.fillStyle = '#FF5B1F'; g.font = '600 22px Geist, Arial'; g.textAlign = 'center'; g.fillText('LV ' + lv, 64, 106); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const stripe = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#f6efe2'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#d0573f'; for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, 32); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
for (const gt of GATES) {
  const s = STREETS.find(q => q.n === gt.st), [ax, az] = s.p[gt.seg], [bx, bz] = s.p[gt.seg + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  const t = gt.at < 0 ? L + gt.at : gt.at, px = ax + ux * t, pz = az + uz * t, W = s.w + 1;
  const G = new THREE.Group(); G.position.set(px, 0, pz); G.rotation.y = Math.atan2(ux, uz); scene.add(G);
  const sm = tm(0xffffff, { map: stripe.clone() }); sm.map.repeat.x = W / 1.6; sm.map.needsUpdate = true;
  for (const y of [.55, 1.05]) { const o = new THREE.Mesh(new THREE.BoxGeometry(W, .26, .08), sm); o.position.y = y; o.castShadow = true; G.add(o); }
  for (const sx of [-W / 2 + .2, W / 2 - .2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.3, .1), tm(0x3b3632)); p.position.set(sx, .65, 0); G.add(p); }
  for (const sx of [-W / 4, W / 4]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.22, .6, 12), tm(0xff7a3d)); c.position.set(sx, .3, .6); c.castShadow = true; G.add(c); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lockTex(gt.lv), transparent: true })); sp.scale.set(.9, .9, 1); sp.position.y = 2.1; G.add(sp);
  gt.G = G; gt.solids = [];
  for (let k = -W / 2; k <= W / 2 + .01; k += .5) { const c = [px + uz * k, pz - ux * k, .45]; SOLIDS.push(c); gt.solids.push(c); }
}
function openGates(lv, fx) {
  for (const gt of GATES) if (!gt.open && gt.lv <= lv) {
    gt.open = true; gt.solids.forEach(c => { const i = SOLIDS.indexOf(c); if (i >= 0) SOLIDS.splice(i, 1); });
    if (!fx) { gt.G.visible = false; continue; }
    const p = gt.G.position; burst(p.x, 1.2, p.z, 40); let t = 0;
    const iv = setInterval(() => { t += .05; gt.G.scale.y = Math.max(.01, 1 - t * 1.8); gt.G.position.y = -t * .4; if (t > .6) { gt.G.visible = false; clearInterval(iv); } }, 30);
  }
}

// ---------- müşteriler (tekrar eden tipler) ----------
const PEOPLE = [{ ad: 'Nuri Amca', c: 0x6f9fb3, hair: 0xcfcfcf }, { ad: 'Leyla Abla', c: 0xd96c9a, hair: 0x3a2c25 }, { ad: 'Kemal Dayı', c: 0x9baa6b, hair: 0x5a4a3e }, { ad: 'Sevgi Teyze', c: 0xe9c46a, hair: 0xbdbdbd }, { ad: 'Selim', c: 0xa8d5e2, hair: 0x2a2420 }, { ad: 'Ayşe Hanım', c: 0xd08a6a, hair: 0x6b3e2e }];
const THANKS = ['Eline sağlık evlat!', 'Mis gibi, sıcacık!', 'Rıza\'ya selam söyle!', 'Aferin, tez geldin!', 'Oh, tam vaktinde!'];

// ---------- işler ----------
const FIRST_DROP = { x: 5, z: -13, name: 'SAAT KULESİ' };
function plazaSpots() { return [[-14, -18], [-18, 8], [12, 20], [-6, 22], [-34, -8], [-34, 10], [16, -22]].map(([x, z]) => ({ x, z, name: 'MEYDAN' })); }
function pickDrop(lv) {
  const pool = [...SHOP_SPOTS.filter(s => !s.court && walkable(s.x, s.z, .2)), ...plazaSpots()].map(mid).filter(s => areaLv(s.x, s.z) <= lv);
  const c = pool.map(s => ({ s, d: Math.hypot(s.x - PICK.x, s.z - PICK.z) })).filter(o => o.d > 18 && o.d < 70 + lv * 15);
  // yeni açılan bölgeye öncelik
  const fresh = c.filter(o => areaLv(o.s.x, o.s.z) === lv && lv > 1);
  const arr = fresh.length && rnd() < .6 ? fresh : c;
  return arr.length ? arr[Math.floor(rnd() * arr.length)].s : FIRST_DROP;
}
function mid(p) { const c = streetCenter(p.x, p.z); if (c && c[2] < 5 && !walkable(p.x, p.z, 1.6)) { const k = Math.max(0, (c[2] - .6) / c[2]); return { ...p, x: lerp(p.x, c[0], k), z: lerp(p.z, c[1], k) }; } return p; }
function newJob() {
  const lv = lvOf(S.xp).lv;
  const item = S.n === 0 || lv < 2 ? 'boyoz' : ['boyoz', 'kumru', 'boyoz', 'paket'][S.n % 4];
  const who = PEOPLE[S.n % PEOPLE.length];
  return { item, who, to: S.n === 0 ? FIRST_DROP : pickDrop(lv) };
}
function target() { return S.stage === 0 ? PICK : S.job.to; }
let pendingLines = null;
function begin() {
  S.job = newJob(); S.stage = 0;
  MK.sp.material.map = TEX[S.job.item]; MK.G.visible = true; MK.G.position.set(PICK.x, 0, PICK.z);
  CUST.G.visible = false;
  setObj('<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#2a2420"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7z" fill="#2a2420"/></svg>', 'Rıza Abi\'ye git');
}
function picked() {
  const it = ITEMS[S.job.item], w = S.job.who; S.stage = 1; S.t0 = performance.now(); SFX.pick(); burst(H.x, 1.2, H.z, 18);
  HAND.material = tm(it.col); HAND.visible = true; abiWave = 1.2;
  const to = S.job.to; MK.G.position.set(to.x, 0, to.z); MK.sp.material.map = TEX.pin;
  CUST.G.position.set(to.x, 0, to.z); CUST.G.visible = true; CUST.shirt.forEach(m => m.material = tm(w.c)); CUST.hair.material = tm(w.hair);
  const lines = pendingLines || [];
  pendingLines = null;
  if (S.n === 0) lines.push(`Al bakalım, ilk boyozun! ${w.ad} Saat Kulesi'nin dibinde bekliyor.`, 'Soğutmadan götür, hadi!');
  else lines.push(pickLine(it, w));
  talk('Rıza Abi', lines);
  setObj(PIN, `${it.ad}: ${w.ad}`);
}
function pickLine(it, w) { const o = [`${it.ad} hazır. ${w.ad} bekliyor, koş!`, `Şunu ${w.ad}'ya götür evlat.`, `${w.ad} yine ${it.ad.toLowerCase()} istemiş, hadi bakalım.`, `Sıcak sıcak, ${w.ad}'ya. Yolda yeme ha!`]; return o[S.n % o.length]; }
function delivered() {
  const it = ITEMS[S.job.item], secs = (performance.now() - S.t0) / 1000, d0 = Math.hypot(S.job.to.x - PICK.x, S.job.to.z - PICK.z);
  const fast = secs < d0 / 3.2 + 6, tip = fast ? Math.round(it.pay * .4 / 5) * 5 : 0, gain = it.pay + tip;
  const L0 = lvOf(S.xp), before = S.tl; S.tl += gain; S.n++; S.xp += 10 + (fast ? 5 : 0);
  localStorage.setItem(LS.tl, S.tl); localStorage.setItem(LS.n, S.n); localStorage.setItem(LS.xp, S.xp);
  HAND.visible = false; MK.G.visible = false; SFX.coin(); burst(S.job.to.x, 1.6, S.job.to.z); fovKick = 1;
  floatText(`+₺${gain}`, S.job.to.x, 2.4, S.job.to.z, 'big'); if (tip) setTimeout(() => floatText(`hızlı bahşiş +₺${tip}`, S.job.to.x, 2.2, S.job.to.z, 'small'), 350);
  coinsToWallet(S.job.to.x, 1.8, S.job.to.z); cheer = 1.4; talk(S.job.who.ad, [THANKS[S.n % THANKS.length]]);
  const L1 = lvOf(S.xp); lvHud(); lvEl.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.16,1,.3,1)' });
  let wait = 1800;
  if (L1.lv > L0.lv) { wait = 3600; setTimeout(() => levelUp(L1.lv), 1200); }
  const un = CAPS.find(c => c.at > before && c.at <= S.tl);
  if (un) { wait += 1600; setTimeout(() => { applyCap(); SFX.unlock(); burst(H.x, 2, H.z, 50); setObj('<svg viewBox="0 0 24 24"><path d="M3 15c0-5 4-8 9-8s9 3 9 8z" fill="#2a2420"/><rect x="2" y="15" width="20" height="3" rx="1.5" fill="#2a2420"/></svg>', `Yeni: ${un.ad}`); }, wait - 1600); }
  walletSub();
  setTimeout(() => { if (S.stage === 2) begin(); }, wait);
  S.stage = 2;
}
function levelUp(lv) {
  SFX.unlock(); burst(H.x, 2.2, H.z, 80); fovKick = 1;
  const el = document.createElement('div'); el.className = 'lvup'; el.innerHTML = `<small>SEVİYE ATLADIN</small><b>${lv}</b><span>${TITLE(lv)}</span>`; document.body.appendChild(el);
  el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }], { duration: 2400, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => el.remove();
  const g = GATES.filter(q => q.lv === lv);
  if (g.length) { openGates(lv, true); pendingLines = [`Aferin evlat, seviye ${lv}! ${g[0].ad} artık açık, oraya da iş var.`]; }
  else pendingLines = [`Seviye ${lv}! Az kaldı, yakında tezgâhı sana emanet edeceğim.`];
  if (lv === 2) pendingLines.push('Bundan sonra kumru ve paket işleri de gelecek.');
}
let cheer = 0, abiWave = 0;

// ---------- her kare ----------
let lastTick = 0;
TICKS.push((dt, t) => {
  partsTick(dt);
  sayTick();
  if (Math.abs(S.shown - S.tl) > .5) { const prev = Math.round(S.shown); S.shown = lerp(S.shown, S.tl, 1 - Math.exp(-dt * 3.2)); if (Math.abs(S.shown - S.tl) < .6) S.shown = S.tl; money(); if (Math.round(S.shown) !== prev && t - lastTick > .05) { SFX.tick(); lastTick = t; } }
  fovKick = Math.max(0, fovKick - dt * 2.2); const baseF = camera.aspect < 1 ? 68 : 55; camera.fov = baseF - Math.sin(fovKick * Math.PI) * 3; camera.updateProjectionMatrix();
  // Rıza Abi: oyuncuya bakar, nefes alır, iş verirken el sallar
  { const dx = H.x - ABI_P.x, dz = H.z - ABI_P.z; ABI.G.rotation.y = lerp(ABI.G.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 4)); ABI.b.scale.y = 1 + Math.sin(t * 2) * .015; abiWave = Math.max(0, abiWave - dt); ABI.aR.rotation.z = abiWave > 0 || (S.stage === 0 && Math.hypot(dx, dz) < 14) ? 2.4 + Math.sin(t * 8) * .35 : lerp(ABI.aR.rotation.z, .1, .1); }
  if (!S.job) return;
  const pulse = (t * .9) % 1; MK.pulse.scale.setScalar(1 + pulse * .9); MK.pulse.material.opacity = .6 * (1 - pulse);
  MK.sp.position.y = 3 + Math.sin(t * 3) * .18; MK.ring.rotation.y = t * .6;
  if (CUST.G.visible) { const wave = Math.sin(t * 8); CUST.armR.rotation.z = 2.5 + wave * .35; CUST.armL.rotation.z = cheer > 0 ? -2.5 - wave * .35 : -.1; CUST.b.position.y = cheer > 0 ? Math.abs(Math.sin(t * 10)) * .35 : 0; cheer = Math.max(0, cheer - dt); const dx = H.x - CUST.G.position.x, dz = H.z - CUST.G.position.z; CUST.G.rotation.y = Math.atan2(dx, dz); }
  if (S.stage === 2) { ARROW.visible = false; return; }
  const tg = target(), dx = tg.x - H.x, dz = tg.z - H.z, d = Math.hypot(dx, dz);
  $('oMeta').textContent = Math.max(0, Math.round(d)) + ' m';
  ARROW.visible = d > 5; if (ARROW.visible) { const a = Math.atan2(dx, dz); ARROW.position.set(H.x + Math.sin(a) * 1.6, .08, H.z + Math.cos(a) * 1.6); ARROW.rotation.y = a + Math.PI; ARROW.material.opacity = .55 + Math.sin(t * 6) * .25; }
  if (d < (S.stage === 0 ? 1.8 : 2.1)) S.stage === 0 ? picked() : delivered();
});

openGates(lvOf(S.xp).lv, false);
setOnStart(() => {
  audio(); $('wallet').hidden = false; lvEl.hidden = false; money(); walletSub(); lvHud();
  setTimeout(() => { begin(); if (S.n === 0) talk('Rıza Abi', ['Hoş geldin evlat! Ben Rıza, Kemeraltı\'nın boyozcusu.', 'Bugünden itibaren benim çırağımsın. Gel bakalım tezgâha!']); else talk('Rıza Abi', ['Geldin mi evlat? Hadi iş başına!']); }, 500);
});
document.addEventListener('pointerdown', audio, { once: true });
if (/[?&]dbg/.test(location.search)) window.__L = { S, begin, target: () => S.job && target(), areaLv, GATES, lvOf };
