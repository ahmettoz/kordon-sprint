// Keşif noktaları: parlayan küçük işaretler; yanına gelince İzmir'den kısa bir hikâye açılır, deftere yazılır.
import * as THREE from '../js/three.module.min.js';
import { scene, H, TICKS, TOWER, $ } from './k.js';
import { MODE, setMode } from './mode.js';

let A = null;
export const SPOTS = [
  { id: 'kule', x: TOWER.x + 5, z: TOWER.z + 5, t: 'Saat Kulesi', s: ['1901\'de yapıldı, Konak\'ın simgesi.', 'Saatleri Alman imparatoru II. Wilhelm\'in hediyesi.'] },
  { id: 'guvercin', x: 8, z: 15, t: 'Konak güvercinleri', s: ['Bir avuç yem, yüz kanat.', 'Meydanın en eski sakinleri bunlar.'] },
  { id: 'boyoz', x: 27, z: -25, t: 'Boyoz', s: ['Sefarad Yahudilerinden kalma, İzmir\'e özgü hamur işi.', 'Yanına haşlanmış yumurta ve demli çay.'] },
  { id: 'carsi', x: 62, z: -7, t: 'Kemeraltı Çarşısı', s: ['Yüzyıllardır İzmir\'in çarşısı.', 'Her sokağın kendi zanaatı var: bakırcı, terzi, baharatçı.'] },
  { id: 'kumru', x: 44, z: -6, t: 'Kumru', s: ['Susamlı yumuşak ekmek, sucuk, kaşar, domates.', 'İzmir\'in kendi sandviçi.'] },
  { id: 'kordon', x: -37, z: -120, t: 'Kordon', s: ['Akşamüstü çimlere oturulur, gün batımı izlenir.', 'İzmir\'in oturma odası.'] },
  { id: 'karsi', x: -40, z: -330, t: 'Körfezin karşısı', s: ['Karşıdaki kıyı Karşıyaka.', 'Vapurla yaklaşık 20 dakika.'] },
  { id: 'pasaport', x: -66, z: -205, t: 'Pasaport İskelesi', s: ['Eskiden yolcuların pasaport işlemleri burada yapılırdı.', 'Adı oradan kalmış.'] },
  { id: 'kibris', x: 50, z: -300, t: 'Kıbrıs Şehitleri', s: ['Alsancak\'ın en canlı yaya caddesi.', 'Akşamları kafeler dolar, sokak müzisyenleri çalar.'] },
  { id: 'park', x: 148, z: -246, t: 'Kültürpark', s: ['1936\'da fuar için kuruldu.', 'Her yaz sonu İzmir Enternasyonal Fuarı burada.'] },
  { id: 'dolap', x: 198, z: -168, t: 'Dönme dolap', s: ['Tepeden bütün körfez görünür.', 'Çocuklar en çok buna koşar.'] },
  { id: 'havuz', x: 188, z: -216, t: 'Park havuzu', s: ['Sıcak günlerde gölgeye sığınılan köşe.', 'Kuşlar da burayı sever.'] },
  { id: 'han', x: 90, z: 30, t: 'Kızlarağası Hanı', s: ['1744\'te yapılmış bir Osmanlı hanı.', 'Avlusunda bugün çay içip lokum yiyorsun.'] },
  { id: 'hisar', x: 72, z: -56, t: 'Hisar Camii', s: ['1597\'den beri Kemeraltı\'nın en büyük camisi.', 'Önündeki küçük meydanda simitçiler bekler.'] },
  { id: 'bakir', x: 118, z: -18, t: 'Bakırcılar', s: ['Tık tık tık: çekiç sesi sokağı doldurur.', 'Cezveler, sahanlar, kazanlar elde dövülür.'] },
  { id: 'havra', x: 124, z: 31, t: 'Havra Sokağı', s: ['Adını eski sinagoglardan alır.', 'Bugün balıkçı, manav ve turşucu dolu.'] },
  { id: 'anafartalar', x: 160, z: 7, t: 'Anafartalar Caddesi', s: ['Kemeraltı\'nın kıvrım kıvrım ana yolu.', 'Bir ucu Konak\'a, öbür ucu Basmane\'ye çıkar.'] },
];
const got = new Set(JSON.parse(localStorage.getItem('km-kesif') || '[]'));

// işaretler: yavaş dönen elmas + yumuşak halka
const gem = new THREE.OctahedronGeometry(.42, 0), gemM = new THREE.MeshBasicMaterial({ color: 0xffd36b }), ringM = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .5, depthWrite: false });
const ringG = new THREE.RingGeometry(.9, 1.15, 32).rotateX(-Math.PI / 2);
for (const s of SPOTS) { if (got.has(s.id)) continue; const G = new THREE.Group(); G.position.set(s.x, 0, s.z); const m = new THREE.Mesh(gem, gemM); m.position.y = 1.6; G.add(m); const r = new THREE.Mesh(ringG, ringM); r.position.y = .06; G.add(r); G.visible = false; scene.add(G); s.G = G; s.m = m; s.r = r; }
window.__kesif = () => MODE.exp && A ? SPOTS.filter(s => !got.has(s.id)) : [];

// defter düğmesi + sayfası
const css = document.createElement('style'); css.textContent = `#kesBtn{position:absolute;top:calc(max(14px,env(safe-area-inset-top)) + 62px);left:max(14px,env(safe-area-inset-left));pointer-events:auto;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);color:#fff;border:0;border-radius:999px;padding:8px 14px 8px 8px;display:flex;gap:8px;align-items:center;font:500 11px "Geist Mono",monospace;letter-spacing:.1em;cursor:pointer;transition:transform .35s cubic-bezier(.16,1,.3,1)}
#kesBtn:active{transform:scale(.95)}#kesBtn i{width:24px;height:24px;border-radius:50%;background:#ffd36b;color:#1b1d21;display:grid;place-items:center;font-style:normal}#kesBtn.pop{animation:kpop .6s cubic-bezier(.16,1,.3,1)}@keyframes kpop{40%{transform:scale(1.15)}}
#kesSh{position:absolute;top:calc(max(14px,env(safe-area-inset-top)) + 106px);left:max(14px,env(safe-area-inset-left));pointer-events:auto;width:min(300px,calc(100vw - 28px));background:#fbf7f0;color:#1b1d21;border-radius:20px;padding:12px 14px;box-shadow:0 14px 40px rgba(0,0,0,.25);font-family:Geist,sans-serif}
#kesSh .ls{max-height:min(46vh,420px);overflow:auto}#kesSh small{font:500 10px "Geist Mono",monospace;letter-spacing:.1em;color:#7a6f63}#kesSh p{padding:8px 0;border-top:1px solid #ece3d6;font-size:14px;line-height:1.3}#kesSh p:first-of-type{border-top:0}#kesSh p span{display:block;font-size:12px;color:#7a6f63;margin-top:2px}#kesSh p.no{color:#b5aa9c}
#kesSh button{margin-top:8px;width:100%;border:0;border-radius:999px;background:#1b1d21;color:#fff;font:500 13px Geist,sans-serif;padding:10px;cursor:pointer}`;
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'kesBtn'; btn.hidden = true; $('hud').appendChild(btn);
const sh = document.createElement('div'); sh.id = 'kesSh'; sh.hidden = true; $('hud').appendChild(sh);
function ui() {
  btn.innerHTML = `<i>✦</i>KEŞİF ${got.size}/${SPOTS.length}`;
  sh.innerHTML = `<small>DEFTER · İZMİR'DEN HİKÂYELER</small><div class="ls">` + SPOTS.map(s => got.has(s.id) ? `<p>${s.t}<span>${s.s[0]}</span></p>` : `<p class="no">? ? ?</p>`).join('') + `</div><button id="kesMode">${MODE.exp ? 'Oyun moduna geç' : 'Keşif moduna geç'}</button>`;
  sh.querySelector('#kesMode').onclick = () => { setMode(!MODE.exp); location.reload(); };
}
btn.onclick = () => { sh.hidden = !sh.hidden; A && A.tick(); };
TICKS.push((dt, t) => {
  if (!A) return;
  for (const s of SPOTS) { if (!s.G) continue; s.G.visible = MODE.exp && !got.has(s.id); if (!s.G.visible) continue;
    s.m.rotation.y = t * 1.2; s.m.position.y = 1.6 + Math.sin(t * 2 + s.x) * .15; const pl = (t * .6 + s.z * .1) % 1; s.r.scale.setScalar(1 + pl * .6); ringM.opacity = .45;
    if (Math.hypot(H.x - s.x, H.z - s.z) < 3.2) { got.add(s.id); localStorage.setItem('km-kesif', JSON.stringify([...got])); scene.remove(s.G); s.G = null;
      A.talk(s.t, s.s); A.chime(got.size % 7); A.burstAt(s.x, 1.6, s.z, 30); A.float(`✦ ${s.t}`, s.x, 3, s.z, 'big');
      ui(); btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
      if (got.size === SPOTS.length) setTimeout(() => A.talk('Defter', ['Bütün hikâyeleri topladın. İzmir artık senin şehrin!']), 5200); } }
});
export function initExplore(api) { A = api; ui(); btn.hidden = false; }
if (location.search.includes('dbg')) window.__exp = { SPOTS, got };
