// Videodaki gibi: hızlı değişen sayı bulanıklaşır, durunca netleşir.
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const st = new WeakMap();
export function blurNum(el, v, fmt = x => Math.round(x).toLocaleString('tr-TR')) {
  let s = st.get(el); if (!s) { s = { v, b: 0 }; st.set(el, s); el.classList.add('mblur'); }
  const d = Math.abs(v - s.v) / Math.max(1, Math.abs(v), Math.abs(s.v));
  s.b = RM ? 0 : Math.min(6, s.b * .8 + d * 60); s.v = v;
  const t = fmt(v); if (el.textContent !== t) el.textContent = t;
  el.style.filter = s.b > .25 ? `blur(${s.b.toFixed(2)}px)` : '';
}
