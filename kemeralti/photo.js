// Fotoğraf modu: arayüz gizlenir, kamerayı serbest çevir/yaklaştır, deklanşöre bas → PNG indir (küçük filigranlı).
import { H, CTRL, snap } from './k.js';
import { SPOTS } from './explore.js';

let A = null, on = false;
const CAM_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const css = document.createElement('style'); css.textContent = `#photoBtn{position:absolute;right:max(14px,env(safe-area-inset-right));top:calc(max(14px,env(safe-area-inset-top)) + 222px);width:44px;height:44px;border-radius:50%;border:0;background:rgba(27,29,33,.82);backdrop-filter:blur(8px);display:grid;place-items:center;cursor:pointer;z-index:9;transition:transform .35s cubic-bezier(.16,1,.3,1)}#photoBtn:active{transform:scale(.92)}
body.intro #photoBtn{display:none}
@media (pointer:coarse){#photoBtn{top:calc(max(14px,env(safe-area-inset-top)) + 292px)}}
body.photo > *:not(canvas):not(#photoBar):not(#photoVig):not(#photoFlash){visibility:hidden!important}
#photoVig{position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse at center,transparent 55%,rgba(20,16,24,.38))}body.photo #photoVig{opacity:1}
#photoFlash{position:fixed;inset:0;pointer-events:none;z-index:30;background:#fff;opacity:0;transition:opacity .5s ease-out}
#photoBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 22px);z-index:20;display:none;align-items:center;gap:14px;font:500 12px "Geist Mono",monospace;letter-spacing:.08em}body.photo #photoBar{display:flex}
#photoBar button{border:0;cursor:pointer;color:#fff;background:rgba(27,29,33,.7);backdrop-filter:blur(8px);border-radius:999px;height:44px;min-width:44px;padding:0 16px;font:inherit;transition:transform .3s cubic-bezier(.16,1,.3,1)}#photoBar button:active{transform:scale(.92)}
#photoBar #pShut{width:68px;height:68px;border-radius:50%;padding:0;background:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.45),0 8px 24px rgba(0,0,0,.25)}`;
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'photoBtn'; btn.innerHTML = CAM_SVG; btn.title = 'Fotoğraf (P)'; btn.hidden = true; document.body.appendChild(btn);
const vig = document.createElement('div'); vig.id = 'photoVig'; document.body.appendChild(vig);
const flash = document.createElement('div'); flash.id = 'photoFlash'; document.body.appendChild(flash);
const bar = document.createElement('div'); bar.id = 'photoBar'; bar.innerHTML = '<button id="pOut">−</button><button id="pShut" aria-label="Çek"></button><button id="pIn">+</button><button id="pX">KAPAT</button>'; document.body.appendChild(bar);
function toggle(v = !on) {
  if (v && (CTRL.lock || CTRL.car)) return; on = v; document.body.classList.toggle('photo', on); CTRL.lock = on; if (!on) CTRL.zoom = 1; A && A.tick();
}
function zoom(k) { CTRL.zoom = Math.max(.45, Math.min(2.4, (CTRL.zoom || 1) * k)); }
function place() { let best = null, bd = 60; for (const s of SPOTS) { const d = Math.hypot(H.x - s.x, H.z - s.z); if (d < bd) { bd = d; best = s; } } return best ? best.t : 'İzmir'; }
function shoot() {
  const url = snap(), name = place(), img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const s = Math.max(14, c.width / 70); g.font = `500 ${s}px Geist, sans-serif`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.9)'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = s / 2;
    g.fillText(`${name} · Kemeraltı · İzmir`, c.width - s, c.height - s);
    const a = document.createElement('a'); a.download = `izmir-${name.toLocaleLowerCase('tr').replace(/[^a-z0-9ğüşıöç]+/g, '-')}.png`; a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); window.__lastShot = a.download; };
  img.src = url;
  flash.style.transition = 'none'; flash.style.opacity = .85; requestAnimationFrame(() => { flash.style.transition = 'opacity .5s ease-out'; flash.style.opacity = 0; });
  if (A) { A.tone(2400, 0, .03, 'square', .05); A.tone(900, .04, .06, 'triangle', .06, 400); }
}
btn.onclick = () => toggle(true);
bar.querySelector('#pX').onclick = () => toggle(false); bar.querySelector('#pShut').onclick = shoot; bar.querySelector('#pIn').onclick = () => zoom(.8); bar.querySelector('#pOut').onclick = () => zoom(1.25);
addEventListener('keydown', e => { if (!A || document.body.classList.contains('intro')) return; if (e.code === 'KeyP') toggle(); else if (on && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); shoot(); } else if (on && e.code === 'Escape') toggle(false); });
addEventListener('wheel', e => { if (on) zoom(e.deltaY > 0 ? 1.1 : .9); }, { passive: true });
export function initPhoto(api) { A = api; btn.hidden = false; }
if (location.search.includes('dbg')) window.__photo = { toggle, shoot, isOn: () => on };
