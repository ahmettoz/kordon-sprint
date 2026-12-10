// Dava dosyası: "Kayıp Balıkçı". Körfez yüzdesi gizli; oyuncu kanıt toplar, Necati Amca'nın defter sayfalarını bulur.
// Her kanıt bir kirlilik kaynağını kapatır (temizlik gizli amaç). Sayfalar günlere bağlı, days.js sırayı yönetir.
import * as THREE from '../js/three.module.min.js';
import { scene, H, TICKS, $, CTRL, snap } from './k.js';
import { KZ } from './korfez.js';
import { onNewDay } from './home.js';
import { CLOCK } from './tod.js';
import { HOOKS } from './minigames.js';
import { SRC, clustersDone } from './korfez.js';
import { playVoice, stopVoice } from './voice.js';

let A = null;
const LS = 'km-dava';
const D = JSON.parse(localStorage.getItem(LS) || '{}'); D.pages = D.pages || []; D.ev = D.ev || [];
const save = () => localStorage.setItem(LS, JSON.stringify(D));

// Necati Amca'nın defter sayfaları (gün → yer + not + gerçek veri)
export const PAGES = {
  1: { x: -42.6, z: -72, t: 'Ağustosta Bayraklı\'da tonlarca balık öldü. Sebep: suda oksijen kalmamış. Bu sabah Kordon\'da yine aynısı. Bir şey suyu boğuyor. Kimse bakmıyorsa ben bakacağım.' },
  2: { x: -62, z: -205, t: 'Hüsnü\'yle konuştum. Suyun rengi borunun önünde değişiyor. Numune almak lazım ama beni görmesinler. Pasaport\'tan güneye doğru üç yer işaretledim.' },
  3: { x: 22, z: -147.5, t: 'Alsancak\'ta yağmur ızgaraları denize gidiyor. Bazı binalar pis suyu oraya bağlamış. Yağmur yağınca kanalizasyon da taşıyor. Fotoğraf çekmek lazım.' },
  4: { x: 48, z: -24, t: 'Çarşıda herkes atığı ızgaraya döküyor. Kimse kötü niyetli değil, sadece kimse bilmiyor nereye gittiğini. Bir konuşsalar...' },
  5: { x: -46, z: -372, t: 'Gece Meles\'in ağzına plakasız bir kamyonet geliyor. Çiğli\'deki tesis günde 150-200 bin metreküp suyu arıtamıyormuş. O su bir yere gidiyor. Bu gece göreceğim.' },
  6: { x: 150, z: -246, t: 'Elimde her şey var: fotoğraflar, numuneler, ifadeler. Tek başıma kimseyi ikna edemem. Pazar herkesi Kordon\'a çağıralım. Ben orada olacağım. — N.' },
};
// ---------- sayfa nesneleri: yerde parlayan kâğıt ----------
const paperTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#9db7c9'; g.lineWidth = 2; for (let y = 28; y < 160; y += 16) { g.beginPath(); g.moveTo(8, y); g.lineTo(120, y); g.stroke(); } g.strokeStyle = '#d98b7a'; g.beginPath(); g.moveTo(22, 0); g.lineTo(22, 160); g.stroke(); g.strokeStyle = '#3b3632'; g.lineWidth = 2.5; for (let y = 24; y < 140; y += 16) { g.beginPath(); g.moveTo(30, y); for (let x = 30; x < 110; x += 8) g.lineTo(x, y - 3 + Math.random() * 4); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const PM = {};
for (const k in PAGES) { const P = PAGES[k], G = new THREE.Group(); G.position.set(P.x, 0, P.z); G.visible = false; scene.add(G);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.55, .7), new THREE.MeshBasicMaterial({ map: paperTex, side: THREE.DoubleSide })); paper.position.y = 1; G.add(paper);
  const glow = new THREE.Mesh(new THREE.RingGeometry(.7, 1.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .7, depthWrite: false })); glow.position.y = .04; G.add(glow);
  PM[k] = { G, paper, glow }; }

// Necati'nin boş teknesi (1. gün sayfası yanında)
{ const B = new THREE.Group(); B.position.set(-47, -.78, -72); B.rotation.y = .2; scene.add(B);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(.8, .55, 3.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xf6efe2, side: THREE.DoubleSide })); hull.rotation.z = Math.PI; hull.position.y = .55; B.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.62, .12, 3.3), new THREE.MeshToonMaterial({ color: 0x3f7fb0 })); stripe.position.y = .5; B.add(stripe);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .35), new THREE.MeshToonMaterial({ color: 0x8a6a4f })); seat.position.y = .35; B.add(seat);
  TICKS.push((dt, t) => { B.position.y = -.78 + Math.sin(t * 1.3) * .05; B.rotation.z = Math.sin(t * .9) * .05; }); }
// ---------- arayüz: dava butonu + dosya + sayfa kartı ----------
const btn = document.createElement('button'); btn.id = 'davaBtn'; btn.hidden = true; $('hud').appendChild(btn);
const sh = document.createElement('div'); sh.id = 'davaSh'; sh.hidden = true; document.body.appendChild(sh);
const card = document.createElement('div'); card.id = 'pageCard'; card.hidden = true; document.body.appendChild(card);
const FOLDER = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#1b1d21" stroke-width="2" stroke-linejoin="round"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg>';
const css = document.createElement('style'); css.textContent = `body.exp #kzBtn{display:none!important}
#davaBtn{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));pointer-events:auto;height:44px;display:flex;align-items:center;gap:9px;padding:0 15px 0 8px;border:0;border-radius:999px;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);color:#fff;font:500 12px "Geist Mono",monospace;letter-spacing:.08em;cursor:pointer}
#davaBtn i{width:28px;height:28px;border-radius:50%;background:#e9c46a;display:grid;place-items:center}#davaBtn.pop{animation:dvPop .6s cubic-bezier(.16,1,.3,1)}@keyframes dvPop{40%{transform:scale(1.15)}}
#davaSh{position:fixed;inset:auto 0 0 0;margin:0 auto;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);width:min(560px,calc(100vw - 24px));max-height:72vh;overflow:auto;z-index:21;background:#f4ead4;color:#1b1d21;border-radius:22px;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.35);font:15px/1.4 Geist,Arial;animation:dvIn .45s cubic-bezier(.16,1,.3,1)}
#davaSh h2{margin:0 0 2px;font:700 22px Geist,Arial;letter-spacing:-.01em}#davaSh .sub{font:500 11px "Geist Mono",monospace;letter-spacing:.12em;color:#7a6f63;text-transform:uppercase;margin-bottom:14px}
#davaSh h3{font:500 11px "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#7a6f63;margin:14px 0 8px}
#davaSh .ev{display:flex;gap:10px;align-items:flex-start;background:#fbf7f0;border-radius:14px;padding:10px 12px;margin-bottom:6px}#davaSh .ev b{flex:none;font:500 10px "Geist Mono",monospace;letter-spacing:.1em;background:#1b1d21;color:#fff;border-radius:999px;padding:3px 8px;margin-top:2px}
#davaSh .pg{background:#fbf3dc;border-left:3px solid #d98b7a;border-radius:6px;padding:9px 12px;margin-bottom:6px;font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive;font-size:14px}
#davaSh .none{color:#7a6f63;font-size:14px}#davaSh .cl{display:block;width:100%;margin-top:12px;border:0;border-radius:999px;background:#1b1d21;color:#fff;font:500 14px Geist,Arial;padding:12px;cursor:pointer}
#pageCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-2deg);width:min(380px,calc(100vw - 40px));z-index:22;background:#fbf3dc;background-image:repeating-linear-gradient(transparent 0 27px,#c9dbe6 27px 28px);color:#2b2622;border-radius:6px;padding:22px 22px 18px 36px;box-shadow:0 24px 60px rgba(0,0,0,.4);font:17px/28px 'Segoe Print','Bradley Hand','Comic Sans MS',cursive;animation:pgIn .6s cubic-bezier(.16,1,.3,1)}
#pageCard::before{content:'';position:absolute;left:24px;top:0;bottom:0;width:2px;background:#e0a08f}#pageCard small{display:block;font:500 11px "Geist Mono",monospace;letter-spacing:.12em;color:#9a7f63;margin-bottom:6px}
#pageCard button{display:block;margin:12px 0 0 auto;border:0;border-radius:999px;background:#ff5b1f;color:#fff;font:600 14px Geist,Arial;padding:10px 20px;cursor:pointer}
@keyframes pgIn{from{opacity:0;transform:translate(-50%,-30%) rotate(-12deg) scale(.8)}}@keyframes dvIn{from{opacity:0;transform:translateY(30px)}}
body.intro #davaBtn,body.photo #davaBtn,body.sleep #davaBtn,body.dance #davaBtn,body:not(.exp) #davaBtn{display:none}`;
document.head.appendChild(css);
function hud() { btn.hidden = !A; btn.innerHTML = `<i>${FOLDER}</i>DAVA · ${D.ev.length} KANIT`; }
function openSheet() {
  const ev = D.ev.length ? D.ev.map(e => `<div class="ev"><b>${e.k}</b><div><strong>${e.t}</strong><br>${e.d}</div></div>`).join('') : '<div class="none">Henüz kanıt yok. Necati Amca\'nın izini sür.</div>';
  const pg = D.pages.length ? D.pages.slice().sort((a, b) => a - b).map(k => `<div class="pg">${k}. sayfa · ${PAGES[k].t}</div>`).join('') : '<div class="none">Hiç sayfa bulunmadı.</div>';
  sh.innerHTML = `<h2>Kayıp Balıkçı</h2><div class="sub">Dava dosyası · Necati Amca · ${D.pages.length}/6 sayfa</div><h3>Kanıtlar</h3>${ev}<h3>Necati'nin defteri</h3>${pg}<button class="cl">Kapat</button>`;
  sh.hidden = false; sh.querySelector('.cl').onclick = () => { sh.hidden = true; };
}
btn.addEventListener('pointerdown', e => { e.stopPropagation(); A && A.audio && A.audio(); sh.hidden ? openSheet() : (sh.hidden = true); });
addEventListener('keydown', e => { if (e.code === 'Escape') { sh.hidden = true; } });
export function addEvidence(id, k, t, d) {
  if (D.ev.some(e => e.id === id)) return false; D.ev.push({ id, k, t, d }); save(); hud();
  btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
  if (A) { A.float(`KANIT: ${t}`, H.x, 2.8, H.z, 'big'); A.chime(5); } return true;
}
export const hasPage = k => D.pages.includes(+k);
export const evCount = () => D.ev.length;
function showPage(k) {
  card.innerHTML = `<small>NECATİ'NİN DEFTERİ · ${k}. SAYFA</small>${PAGES[k].t}<button>Dosyaya ekle</button>`; card.hidden = false; CTRL.lock = true; playVoice(PAGES[k].t);
  card.querySelector('button').onclick = () => { stopVoice(); card.hidden = true; CTRL.lock = false; btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); dispatchEvent(new CustomEvent('km-page', { detail: k })); };
}
function takePage(k) { if (hasPage(k)) return; D.pages.push(+k); save(); hud(); A.pick(); A.burstAt(PAGES[k].x, 1, PAGES[k].z, 24); showPage(k); }
const PAGE_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/></svg>';
let activeDay = 0; // days.js hangi sayfanın görünür olduğunu söyler
export function showPageFor(k) { activeDay = k; }
HOOKS.unshift(() => {
  if (!A || !activeDay || hasPage(activeDay) || !PAGES[activeDay]) return null; const P = PAGES[activeDay];
  return Math.hypot(H.x - P.x, H.z - P.z) < 2.6 ? ['page', PAGE_SVG, 'SAYFAYI AL', () => takePage(activeDay)] : null;
});
// kaynak kapandıkça / çöp adası toplandıkça otomatik kanıt (kanıt = temizlik)
const SRC_EV = { kordon: ['NUMUNE', 'Kordon borusu', 'Borunun önünden alınan su koyu kahverengi. Kaynak bu.'], kibris: ['FOTO', 'Kıbrıs Şehitleri ızgarası', 'Pis su yağmur ızgarasına bağlanmış.'], arka: ['FOTO', 'Arka sokak borusu', 'Bina atık suyu doğrudan denize iniyor.'], cross: ['FOTO', 'Taşan ızgara', 'Yağmurda kanalizasyon taşıyor.'], meles: ['FOTO', 'Meles ağzı, gece', 'Plakasız kamyonet tesisin arıtamadığı suyu dereye boşaltıyor.'] };
let lastCl = -1;
TICKS.push((dt, t) => {
  if (!A) return;
  for (const k in PM) { const on = +k === activeDay && !hasPage(k); PM[k].G.visible = on; if (on) { PM[k].paper.position.y = 1 + Math.sin(t * 2) * .12; PM[k].paper.rotation.y = t * 1.2; PM[k].glow.material.opacity = .45 + Math.sin(t * 4) * .25; } }
  for (const s of SRC) if (s.done && SRC_EV[s.id]) { const e = SRC_EV[s.id]; addEvidence('src-' + s.id, e[0], e[1], e[2]); }
  const c = clustersDone(); if (c !== lastCl) { if (lastCl >= 0 && c > lastCl) addEvidence('cl-' + c, 'FOTO', `Çöp adası ${c}`, 'Ölü balıklar ve çöp aynı yerde birikmiş. Su oksijensiz.'); lastCl = c; }
  if (window.__ikLeft) { const left = window.__ikLeft().length; if (left < 5) addEvidence('ik-' + (5 - left), 'İFADE', `Çarşı esnafı ${5 - left}/5`, 'Atığı ızgaraya döktüklerini kabul ettiler; bundan sonra dökmeyecekler.'); if (left < 4) for (let i = 1; i < 5 - left; i++) addEvidence('ik-' + i, 'İFADE', `Çarşı esnafı ${i}/5`, 'Atığı ızgaraya döktüklerini kabul ettiler; bundan sonra dökmeyecekler.'); }
});
// ---------- önce / sonra: 1. sayfayı alırken denizin fotoğrafı saklanır, finalde yan yana gösterilir ----------
function small(url, cb) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * im.height / im.width); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', .72)); }; im.src = url; }
addEventListener('km-page', e => { if (e.detail === 1 && !localStorage.getItem('km-before')) setTimeout(() => small(snap(), u => { try { localStorage.setItem('km-before', u); } catch (_) {} }), 300); });
const rv = document.createElement('div'); rv.id = 'reveal'; rv.hidden = true; document.body.appendChild(rv);
const css2 = document.createElement('style'); css2.textContent = `#reveal{position:fixed;inset:0;z-index:23;display:grid;place-items:center;background:rgba(15,20,28,.55);backdrop-filter:blur(4px);animation:dvIn .6s cubic-bezier(.16,1,.3,1)}
#reveal>div{width:min(640px,calc(100vw - 24px));background:#fbf7f0;color:#1b1d21;border-radius:24px;padding:20px;box-shadow:0 24px 70px rgba(0,0,0,.45);font:15px/1.45 Geist,Arial}
#reveal h2{margin:0 0 4px;font:700 26px Geist,Arial;letter-spacing:-.02em}#reveal .row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}#reveal figure{margin:0}#reveal img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:14px;display:block;background:#8a8460}
#reveal figcaption{font:500 11px "Geist Mono",monospace;letter-spacing:.12em;color:#7a6f63;margin-top:6px}#reveal p{margin:6px 0}#reveal button{display:block;width:100%;margin-top:14px;border:0;border-radius:999px;background:#ff5b1f;color:#fff;font:600 15px Geist,Arial;padding:13px;cursor:pointer}`;
document.head.appendChild(css2);
function reveal() {
  D.reveal = 1; save(); const before = localStorage.getItem('km-before') || '', fixed = SRC.filter(s => s.done).length;
  small(snap(), after => {
    rv.innerHTML = `<div><h2>Dava kapandı. Ama asıl fark ettin mi?</h2><p>Topladığın her kanıt bir kirlilik kaynağını kapattı. Necati'yi ararken körfezi temizledin.</p>
      <div class="row"><figure>${before ? `<img src="${before}" alt="1. gün körfez">` : '<img alt="" style="background:linear-gradient(180deg,#b9b48a,#7d7650)">'}<figcaption>1. GÜN · BULANIK</figcaption></figure><figure><img src="${after}" alt="Bugün körfez"><figcaption>${CLOCK.day}. GÜN · MAVİ</figcaption></figure></div>
      <p><b>${D.ev.length}</b> kanıt · <b>${fixed}</b> kaynak kapandı · <b>${D.pages.length}/6</b> defter sayfası</p>
      <p style="color:#7a6f63;font-size:13px">Gerçekte de mümkün: 2000'deki Büyük Kanal Projesi'nden sonra körfezde koli basili ~3 milyondan ~30'a indi. Kaynaklar kapanırsa körfez yine temizlenir.</p><button>Denize atla</button></div>`;
    rv.hidden = false; rv.querySelector('button').onclick = () => { rv.hidden = true; };
  });
}
// yavaş yavaş fark etme: her sabah su biraz daha açıksa biri söyler
const NOTICE = ['Su bugün daha mavi mi ne?', 'Koku azalmış sanki, değil mi?', 'Rıhtımın dibini görebiliyorum, inanır mısın?', 'Martılar geri geldi bak.', 'Bu sabah balık zıpladı, gözümle gördüm!'];
let lastSeen = KZ.clean;
onNewDay(d => { if (KZ.clean > lastSeen + .04 && d >= 2 && A) setTimeout(() => A.talk('Yoldan geçen', [NOTICE[(d - 2) % NOTICE.length]]), 1200); lastSeen = KZ.clean; });
TICKS.push(() => { if (A && !D.reveal && localStorage.getItem('km-final') === '1' && !CTRL.cam) setTimeout(() => { if (D.reveal !== 1) reveal(); }, 1800), D.reveal = .5; });
if (location.search.includes('dbg')) window.__dava = { D, PAGES, addEvidence, takePage, showPageFor, openSheet };
export function initDava(api) { A = api; hud(); lastCl = clustersDone(); }
