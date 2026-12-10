// Seslendirme: replikler ElevenLabs ile önceden üretilip kemeralti/vo/<id>.mp3 olarak gelir (oyuncuya bedava, anahtar yok).
// id = metnin FNV-1a hash'i (tools/vo-lines.mjs ile aynı). Dosyası olmayan replik sessiz kalır (eski "tık" sesi çalar).
export const fnv = s => { let h = 0x811c9dc5; for (const c of s.normalize('NFC')) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
let AC = null, OUT = null, HAVE = null, cur = null, gen = 0;
const buf = new Map();
fetch(new URL('./vo/have.json', import.meta.url)).then(r => r.ok ? r.json() : []).then(l => { HAVE = new Set(l); }).catch(() => { HAVE = new Set(); });
export function initVoice(ac, master) { AC = ac; if (!AC || OUT) return; OUT = AC.createGain(); OUT.gain.value = 1.15; OUT.connect(master); }
export const hasVoice = text => !!(HAVE && HAVE.has(fnv(text)));
function load(id) {
  if (!buf.has(id)) buf.set(id, fetch(new URL(`./vo/${id}.mp3`, import.meta.url)).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))).catch(() => null));
  return buf.get(id);
}
export function preloadVoice(lines) { if (AC && HAVE) for (const t of lines) if (hasVoice(t)) load(fnv(t)); }
export function stopVoice() { gen++; if (cur) { try { cur.stop(); } catch (e) {} cur = null; } }
// çalar; ses süresini (sn) döner, ses yoksa 0. Yüklenirken beklenen süre tahmini döner.
export function playVoice(text, onLen) {
  stopVoice(); if (!AC || !OUT || !hasVoice(text)) return false;
  const my = gen; load(fnv(text)).then(b => {
    if (!b || my !== gen) return; const s = AC.createBufferSource(); s.buffer = b; s.connect(OUT); s.start(); cur = s; onLen && onLen(b.duration);
    s.onended = () => { if (cur === s) cur = null; };
  });
  return true;
}
