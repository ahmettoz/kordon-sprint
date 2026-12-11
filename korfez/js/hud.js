// igloo dilinde minik HUD: aktif sahnenin verisi ince çizgiyle sahneye bağlı, harfler karışıp çözülerek açılır.
const GLY = 'ABCDEFGHIJKLMNOPRSTUVYZ0123456789#/·';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function scramble(el, text, dur = 650) {
  if (RM) { el.textContent = text; return; }
  const t0 = performance.now(); el.dataset.t = text;
  (function step(now) {
    if (el.dataset.t !== text) return;
    const p = Math.min(1, (now - t0) / dur), n = Math.floor(p * text.length);
    let s = text.slice(0, n);
    for (let i = n; i < text.length; i++) s += text[i] === ' ' ? ' ' : GLY[(Math.random() * GLY.length) | 0];
    el.textContent = s;
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

export function createHud() {
  const hud = document.createElement('div');
  hud.id = 'hud'; hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = '<i class="hd"></i><i class="hl"></i><div class="ht"><b></b><span></span></div>';
  document.body.appendChild(hud);
  const [a, b] = hud.querySelectorAll('.ht > *');
  const secs = [...document.querySelectorAll('.sc')];
  let cur = null;
  function tick() {
    const mid = innerHeight * .5;
    let hit = null;
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { hit = s; break; } }
    const v = hit && hit.dataset.hud || '';
    if (v === cur) return;
    cur = v; hud.dataset.s = hit ? hit.id : '';
    if (!v) { hud.classList.remove('on'); return; }
    const [l1, l2 = ''] = v.split('|');
    hud.classList.remove('on'); void hud.offsetWidth; hud.classList.add('on');
    scramble(a, l1, 600); scramble(b, l2, 900);
  }
  return { tick };
}
