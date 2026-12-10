// Grafik ayarları: stil (gerçekçi / çizgi) + kalite (düşük / orta / yüksek).
// URL: ?stil=cizgi  ?q=low|med|high   (kalıcı: localStorage km-stil, km-q)
const qs = new URLSearchParams(location.search);
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const LS = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
let q = qs.get('q') || LS('km-q');
if (!['low', 'med', 'high'].includes(q)) q = touch ? 'low' : (navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'med';
const stil = qs.get('stil') || LS('km-stil') || 'gercek';
export const GFX = { real: stil !== 'cizgi', q, low: q === 'low', med: q === 'med', high: q === 'high', touch };
export function setGfx(k, v) { LS(k === 'q' ? 'km-q' : 'km-stil', v); location.reload(); }
