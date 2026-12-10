// Kemeraltı: ikna. Esnaf ve halk farkında olmadan körfezi kirletiyor; doğru sözle ikna edersin.
// Her ikna körfezi %5 temizler (5 kişi = %25).
import * as THREE from '../js/three.module.min.js';
import { scene, H, TICKS, SOLIDS, CTRL, tm, mergeStatic, inkHull, $ } from './k.js';
import { HOOKS } from './minigames.js';
import { addClean } from './korfez.js';

let A = null;
const IK = [
  { id: 'husnu', ad: 'Balıkçı Hüsnü', x: 128, z: 28, ry: Math.PI, sh: 0x7b8fa0, hat: 0x2a2420,
    q: 'Buzlu suyu, balık artığını ızgaraya dökerim, hep böyle yaptık.',
    o: [['Belediye görürse ceza keser.', 'Kim görecek evlat? Herkes yapıyor.'],
        ['Bu ızgara denize gidiyor. 2024\'te Bayraklı\'da balıklar oksijensizlikten öldü.', 'Balıkçıyım ben, balığa kıyar mıyım? Tamam, artıkları ayrı toplarım.', 1],
        ['Koku müşteriyi kaçırıyor.', 'Müşteri balık kokusuna gelir zaten!']] },
  { id: 'selin', ad: 'Kafeci Selin', x: 84, z: 38, ry: Math.PI / 2, sh: 0xd96c9a, hat: 0xe9c46a,
    q: 'Plastik bardak ucuz ve pratik. Rüzgâr uçuruyor ama ne yapalım.',
    o: [['Plastik bardaklar derelerden körfeze gidiyor; Kordon\'daki çöpleri ben topladım.', 'Gerçekten mi? Cam bardağa geçiyorum, Çaycı Murat yıllardır öyle yapıyor zaten.', 1],
        ['Plastik çirkin duruyor.', 'Renkli olanları aldım, gayet şık!'],
        ['Herkes bırakırsa sen de bırakırsın.', 'Önce herkes bıraksın, sonra bakarız.']] },
  { id: 'kemal', ad: 'Lokantacı Kemal', x: 100, z: 3.2, ry: Math.PI, sh: 0xf6efe2, hat: 0xc95b4a,
    q: 'Kızartma yağını lavaboya dökerim, akıp gidiyor işte.',
    o: [['Lavabo tıkanır, tesisatçı pahalı.', 'Tıkanınca bakarız, şimdilik akıyor.'],
        ['O yağ kanalizasyondan körfeze gidiyor. Atık yağı bidona koy, toplayıcıya ver; geri dönüşüme gidiyor.', 'Bidon mu? Mahallede toplama noktası varmış zaten. Tamam, söz.', 1],
        ['Yağlı yemek sağlıksız.', 'Sen benim lokantamın kızartmasını yemedin daha!']] },
  { id: 'rifat', ad: 'Atölyeci Rıfat', x: 115.6, z: -12, ry: -Math.PI / 2, sh: 0x5a5552, hat: 0x9baa6b,
    q: 'Bakırı asitle yıkayıp suyu ızgaraya veriyorum. Az bir şey.',
    o: [['Sanayi atığı kanalizasyona gidince arıtma bile zorlanıyor; Çiğli tesisi zaten yetişemiyor.', 'Bilmiyordum. Nötrleştirip ayrı bidona alırım, lisanslı firmaya veririm.', 1],
        ['Asit tehlikeli, elini yakarsın.', 'Kırk yıldır yakmadım!'],
        ['Komşular şikâyet edecek.', 'Komşular benim bakırımı alıyor.']] },
  { id: 'nermin', ad: 'Nermin Teyze', x: 68, z: -61, ry: Math.PI / 2, sh: 0xa8d5e2, hat: 0xf6efe2,
    q: 'Çöpü akşam kaldırım kenarına koyarım, sabah alırlar.',
    o: [['Akşam yağmur yağarsa poşet yırtılır, çöp dereye, oradan körfeze gider.', 'Doğru ya, geçen kış hepsi aktı gitti. Saatinde konteynere atarım.', 1],
        ['Kediler poşeti dağıtıyor.', 'Kediler de karnını doyursun yavrum.'],
        ['Kaldırım çirkin görünüyor.', 'Benim kaldırımım tertemiz!']] },
];
const done = new Set(JSON.parse(localStorage.getItem('km-ikna') || '[]'));

// gövdeler (birleşik) + üstte "?" baloncuğu
const IG = new THREE.Group(); scene.add(IG);
const add = (geo, c, x, y, z, p, rx = 0) => { const o = new THREE.Mesh(geo, tm(c)); o.position.set(x, y, z); o.rotation.x = rx; p.add(o); return o; };
for (const P of IK) {
  const G = new THREE.Group(); G.position.set(P.x, 0, P.z); G.rotation.y = P.ry; IG.add(G);
  add(new THREE.CapsuleGeometry(.33, .5, 4, 10), P.sh, 0, 1.0, 0, G); add(new THREE.SphereGeometry(.29, 12, 10), 0xe3b48c, 0, 1.66, 0, G);
  add(new THREE.SphereGeometry(.3, 12, 6, 0, 6.3, 0, 1.3), P.hat, 0, 1.72, 0, G);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(.11, .45, 3, 6), 0x3e5566, s * .14, .35, 0, G); add(new THREE.CapsuleGeometry(.08, .4, 3, 6), P.sh, s * .4, 1.0, .05, G, -.2); }
  SOLIDS.push([P.x, P.z, .55]);
}
inkHull(mergeStatic(IG), .03);
function tag(txt, bg) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = bg; x.beginPath(); x.arc(64, 58, 46, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 96); x.lineTo(64, 122); x.lineTo(76, 96); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 64px Geist, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 62); return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false }); }
const askM = tag('?', '#8a7a4a'), okM = tag('✓', '#4aa8c0');
for (const P of IK) { P.tag = new THREE.Sprite(done.has(P.id) ? okM : askM); P.tag.scale.setScalar(.8); P.tag.position.set(P.x, 2.6, P.z); scene.add(P.tag); }

// seçim kartı
const sh = document.createElement('div'); sh.id = 'ikSh'; sh.hidden = true; document.body.appendChild(sh);
const css = document.createElement('style'); css.textContent = `#ikSh{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 24px);width:min(560px,calc(100vw - 24px));z-index:20;background:#fbf7f0;color:#1b1d21;border-radius:22px;padding:14px 14px 12px;box-shadow:0 14px 40px rgba(0,0,0,.25);font-family:Geist,sans-serif;animation:ikIn .5s cubic-bezier(.16,1,.3,1)}
#ikSh b{display:inline-block;font:500 11px "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;background:#8a7a4a;color:#fff;border-radius:999px;padding:4px 10px;margin-bottom:6px}#ikSh p{font-size:16px;line-height:1.35;margin:0 2px 10px}
#ikSh button{display:block;width:100%;text-align:left;border:0;border-radius:14px;background:#efe6d8;color:#1b1d21;font:500 14px/1.3 Geist,sans-serif;padding:11px 14px;margin-top:6px;cursor:pointer;transition:transform .3s cubic-bezier(.16,1,.3,1)}#ikSh button:active{transform:scale(.97)}#ikSh button.x{opacity:.35;pointer-events:none;text-decoration:line-through}
#ikSh .cl{background:none;text-align:center;color:#7a6f63;font-size:13px}@keyframes ikIn{from{opacity:0;transform:translate(-50%,20px)}}body.ik #say,body.ik #actBtn{display:none!important}`;
document.head.appendChild(css);
let cur = null;
function close() { sh.hidden = true; cur = null; CTRL.lock = false; document.body.classList.remove('ik'); A.tick(); }
function render(P, line, wrong) {
  sh.innerHTML = `<b>${P.ad}</b><p>${line}</p>` + P.o.map((o, i) => `<button data-i="${i}" class="${wrong.has(i) ? 'x' : ''}">${o[0]}</button>`).join('') + '<button class="cl">Sonra konuşuruz</button>';
  sh.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => pick(P, +b.dataset.i, wrong));
  sh.querySelector('.cl').onclick = close;
}
function pick(P, i, wrong) {
  const o = P.o[i];
  if (o[2]) { done.add(P.id); localStorage.setItem('km-ikna', JSON.stringify([...done])); P.tag.material = okM; close(); A.talk(P.ad, [o[1]], { x: P.x, z: P.z, y: 2.3 }); A.chime(5); A.burstAt(P.x, 2, P.z, 30); addClean(.05, P.x, P.z); return; }
  wrong.add(i); A.tone(220, 0, .18, 'triangle', .06, 180); render(P, o[1], wrong);
}
function open(P) { cur = P; CTRL.lock = true; H.vx = H.vz = 0; document.body.classList.add('ik'); sh.hidden = false; render(P, P.q, new Set()); A.whoosh(); }
function nearP() { for (const P of IK) if (!done.has(P.id) && Math.hypot(P.x - H.x, P.z - H.z) < 2.8) return P; return null; }
const TALK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>';
HOOKS.unshift(() => { if (!A || cur) return null; const P = nearP(); return P ? ['ikna', TALK, 'KONUŞ', () => open(P)] : null; });
TICKS.push((dt, t) => { for (const P of IK) { P.tag.position.y = 2.6 + Math.sin(t * 2 + P.x) * .08; P.tag.visible = !!A && Math.hypot(P.x - H.x, P.z - H.z) < 70; } });
const prev = window.__kzSrc; window.__kzSrc = () => (prev ? prev() : []).concat(A ? IK.filter(P => !done.has(P.id)) : []);
window.__ikLeft = () => IK.filter(P => !done.has(P.id));
export function initIkna(api) { A = api; }
if (location.search.includes('dbg')) window.__ik = { IK, done, open, pick, nearP };
