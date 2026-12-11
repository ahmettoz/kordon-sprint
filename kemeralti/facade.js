// Gerçekçi cephe dokuları (yalnız gerçekçi modda): sıva lekesi, kir izleri, yansıyan cam, perde, panjur,
// pürüzlülük haritası (cam parlar, sıva mat) ve gece yanan pencereler için ışık haritası.
// Yerleşim eski çizgi dokularla AYNI piksel düzenini kullanır; böylece saksı/denizlik gibi 3B detaylar hizalı kalır.
import * as THREE from '../js/three.module.min.js';
import { GFX } from './gfx.js';

const S = GFX.low ? 1 : 2; // eski 256/128'lik düzenin 2 katı çözünürlük (telefonda 1: bellek)
function lcg(seed) { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function cv(w, h) { const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; const g = c.getContext('2d'); g.scale(S, S); return [c, g]; }
function tex(c, srgb) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = GFX.low ? 2 : 8; return t; }
const hex = c => '#' + new THREE.Color(c).getHexString();
const shade = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); return '#' + o.getHexString(); };

// sıva: hafif lekeli, üstte ve altta kir
function plaster(g, w, h, wall, R) {
  g.fillStyle = hex(wall); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const r = 3 + R() * 18; g.fillStyle = R() < .5 ? 'rgba(90,70,50,.035)' : 'rgba(255,255,255,.05)'; g.beginPath(); g.ellipse(R() * w, R() * h, r, r * (.5 + R()), R() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = R() < .5 ? 'rgba(60,45,35,.07)' : 'rgba(255,255,255,.08)'; g.fillRect(R() * w, R() * h, .6 + R(), .6 + R()); }
  const top = g.createLinearGradient(0, 0, 0, h * .18); top.addColorStop(0, 'rgba(70,55,45,.18)'); top.addColorStop(1, 'rgba(70,55,45,0)'); g.fillStyle = top; g.fillRect(0, 0, w, h * .18);
}
// pencere altından sarkan yağmur kiri
function streak(g, x, y, ww, len, R) { for (let k = 0; k < 3; k++) { const sx = x + R() * ww, sw = 2 + R() * 5, gr = g.createLinearGradient(0, y, 0, y + len * (.5 + R() * .5)); gr.addColorStop(0, 'rgba(60,48,40,.22)'); gr.addColorStop(1, 'rgba(60,48,40,0)'); g.fillStyle = gr; g.fillRect(sx, y, sw, len); } }
// cam: gök yansıması + iç karanlık + perde
function glass(g, x, y, ww, hh, R, arch) {
  g.save(); g.beginPath(); g.roundRect(x, y, ww, hh, arch ? [ww / 2, ww / 2, 1, 1] : 1); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, '#8fa9bb'); gr.addColorStop(.45, '#56687a'); gr.addColorStop(1, '#262d33'); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
  const c = R(); // perde
  if (c < .55) { const side = R() < .5, pw = ww * (.35 + R() * .4); g.fillStyle = R() < .6 ? 'rgba(240,236,226,.62)' : 'rgba(214,190,160,.6)'; g.fillRect(side ? x : x + ww - pw, y, pw, hh); g.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 3; k < pw; k += 4) g.fillRect((side ? x : x + ww - pw) + k, y, 1.2, hh); }
  else if (c < .75) { const bh = hh * (.3 + R() * .5); g.fillStyle = 'rgba(225,218,205,.8)'; g.fillRect(x, y, ww, bh); g.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 2; k < bh; k += 2.5) g.fillRect(x, y + k, ww, .7); }
  g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(x + ww * .15, y); g.lineTo(x + ww * .38, y); g.lineTo(x + ww * .05, y + hh); g.lineTo(x - ww * .18, y + hh); g.fill(); // çapraz parlama
  g.restore();
}
function frame(g, x, y, ww, hh, col, arch) {
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, ww - 3, hh - 3, arch ? [ww / 2, ww / 2, 1, 1] : 1); g.stroke();
  g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + ww / 2, y + (arch ? ww * .3 : 2)); g.lineTo(x + ww / 2, y + hh - 2); g.moveTo(x + 2, y + hh * .38); g.lineTo(x + ww - 2, y + hh * .38); g.stroke();
}
function shutter(g, x, y, ww, hh, col, R) {
  g.fillStyle = col; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, ww, 1.2);
  for (let k = 3; k < hh - 1; k += 4) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 1, y + k, ww - 2, 1.4); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1, y + k + 1.4, ww - 2, .8); }
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, ww - 1, hh - 1);
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + R() * ww, y + R() * hh, 2 + R() * 3, 1 + R() * 2); } // soluk boya
}
// yükseklik → normal haritası (pencere girintisi, söve, denizlik güneşte gölge/ışık alır)
function normalTex(hc, k = 2.2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = document.createElement('canvas'); out.width = w; out.height = h;
  const og = out.getContext('2d'), id = og.createImageData(w, h), d = id.data, H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let nx = -(H(x + 1, y) - H(x - 1, y)) * k, ny = (H(x, y + 1) - H(x, y - 1)) * k, nz = 1; const l = Math.hypot(nx, ny, nz); const i = (y * w + x) * 4; d[i] = (nx / l * .5 + .5) * 255; d[i + 1] = (ny / l * .5 + .5) * 255; d[i + 2] = (nz / l * .5 + .5) * 255; d[i + 3] = 255; }
  og.putImageData(id, 0, 0); return tex(out, false);
}
const HT = { wall: '#808080', stone: '#a8a8a8', recess: '#262626', frame: '#4a4a4a', shut: '#8c8c8c', sill: '#c4c4c4', rail: '#b0b0b0' };
// pürüzlülük(G)/metal(B) ve ışık haritası çizimleri
const ORM = { wall: 'rgb(0,235,0)', glass: 'rgb(0,18,0)', frame: 'rgb(0,120,0)', shut: 'rgb(0,175,0)', iron: 'rgb(0,95,170)', stone: 'rgb(0,200,0)' };
function lit(e, x, y, ww, hh, R, arch) {
  e.save(); e.beginPath(); e.roundRect(x, y, ww, hh, arch ? [ww / 2, ww / 2, 1, 1] : 1); e.clip();
  const warm = R() < .8, gr = e.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, warm ? '#ffd9a0' : '#cfe0ff'); gr.addColorStop(1, warm ? '#b9783a' : '#7d93b8'); e.fillStyle = gr; e.fillRect(x, y, ww, hh);
  if (R() < .5) { e.fillStyle = 'rgba(0,0,0,.45)'; e.fillRect(x + ww * (.2 + R() * .4), y + hh * .45, ww * .18, hh * .55); } // içeride biri / dolap
  e.restore(); e.fillStyle = '#000'; e.fillRect(x + ww / 2 - 1.1, y, 2.2, hh); e.fillRect(x, y + hh * .38 - 1.1, ww, 2.2);
}

// Kemeraltı binası: 256×256 düzen, 3 sütun × 2 sıra pencere (eski facadeTex ile aynı yerler)
export function kemFacade(wall, kind, seed) {
  const R = lcg(seed * 7919 + 13), W = 256, H = 256;
  const [c, g] = cv(W, H), [oc, o] = cv(W, H), [ec, e] = cv(W, H), [hc, t] = cv(W, H); t.fillStyle = HT.wall; t.fillRect(0, 0, W, H); t.fillStyle = HT.stone; t.fillRect(0, 120, W, 4);
  plaster(g, W, H, wall, R); o.fillStyle = ORM.wall; o.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 120, W, 4); g.fillStyle = 'rgba(70,55,45,.25)'; g.fillRect(0, 124, W, 3); // kat silmesi
  const sh = ['#5f8799', '#7f8f5a', '#7c5c45', '#97704c', '#62717e', '#3f5a4a'][Math.floor(R() * 6)], fr = R() < .5 ? '#efe9dc' : '#6b4a35', arch = kind === 1;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
    const x = 22 + i * 78, y = 24 + r * 128, ww = 52, hh = 78;
    // taş söve
    g.fillStyle = shade(wall, 1.06); g.beginPath(); g.roundRect(x - 5, y - 5, ww + 10, hh + 9, arch ? [31, 31, 2, 2] : 2); g.fill(); o.fillStyle = ORM.stone; o.fillRect(x - 5, y - 5, ww + 10, hh + 9);
    t.fillStyle = HT.stone; t.beginPath(); t.roundRect(x - 5, y - 5, ww + 10, hh + 9, arch ? [31, 31, 2, 2] : 2); t.fill(); t.fillStyle = HT.recess; t.beginPath(); t.roundRect(x, y, ww, hh, arch ? [26, 26, 1, 1] : 1); t.fill();
    g.fillStyle = 'rgba(40,30,25,.5)'; g.beginPath(); g.roundRect(x - 1, y - 1, ww + 2, hh + 2, arch ? [27, 27, 1, 1] : 1); g.fill(); // gömme gölgesi
    const closed = kind !== 1 && R() < .18;
    if (closed) { shutter(g, x, y, ww / 2, hh, sh, R); shutter(g, x + ww / 2, y, ww / 2, hh, sh, R); o.fillStyle = ORM.shut; o.fillRect(x, y, ww, hh); t.fillStyle = HT.frame; t.fillRect(x + 1, y + 1, ww - 2, hh - 2); }
    else {
      glass(g, x + 2, y + 2, ww - 4, hh - 4, R, arch); frame(g, x + 2, y + 2, ww - 4, hh - 4, fr, arch);
      o.fillStyle = ORM.glass; o.fillRect(x + 4, y + 4, ww - 8, hh - 8); o.strokeStyle = ORM.frame; o.lineWidth = 3; o.strokeRect(x + 3, y + 3, ww - 6, hh - 6);
      if (R() < .42) lit(e, x + 4, y + 4, ww - 8, hh - 8, R, arch);
      if (kind !== 1) { shutter(g, x - 13, y, 12, hh, sh, R); shutter(g, x + ww + 1, y, 12, hh, sh, R); o.fillStyle = ORM.shut; o.fillRect(x - 13, y, 12, hh); o.fillRect(x + ww + 1, y, 12, hh); t.fillStyle = HT.shut; t.fillRect(x - 13, y, 12, hh); t.fillRect(x + ww + 1, y, 12, hh); }
      t.strokeStyle = HT.frame; t.lineWidth = 3; t.strokeRect(x + 3.5, y + 3.5, ww - 7, hh - 7);
    }
    // denizlik + altına gölge + kir izi
    g.fillStyle = '#f1ebe0'; g.fillRect(x - 6, y + hh, ww + 12, 5); g.fillStyle = 'rgba(40,30,25,.28)'; g.fillRect(x - 6, y + hh + 5, ww + 12, 3); o.fillStyle = ORM.stone; o.fillRect(x - 6, y + hh, ww + 12, 5); t.fillStyle = HT.sill; t.fillRect(x - 6, y + hh, ww + 12, 5);
    streak(g, x, y + hh + 6, ww, 18 + R() * 26, R);
    if (kind === 2 && r === 0) { g.fillStyle = 'rgba(38,34,32,.92)'; g.fillRect(x - 6, y + hh - 26, ww + 12, 3); for (let k = 0; k < 8; k++) g.fillRect(x - 5 + k * 8.6, y + hh - 26, 1.6, 26); o.fillStyle = ORM.iron; o.fillRect(x - 6, y + hh - 26, ww + 12, 3); }
  }
  return { map: tex(c, true), orm: tex(oc, false), emi: tex(ec, true), nrm: normalTex(hc) };
}

// Kordon apartmanı: 128×128 = 1 kat × 2 pencere (yatayda 6 m) — alüminyum doğrama, geniş cam, bazen jaluzi
export function kordonFacade(wall, seed) {
  const R = lcg(seed * 104729 + 7), W = 128, H = 128;
  const [c, g] = cv(W, H), [oc, o] = cv(W, H), [ec, e] = cv(W, H), [hc, t] = cv(W, H); t.fillStyle = HT.wall; t.fillRect(0, 0, W, H);
  plaster(g, W, H, wall, R); o.fillStyle = ORM.wall; o.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  for (let i = 0; i < 2; i++) {
    const x = 12 + i * 64, y = 24, ww = 40, hh = 70;
    g.fillStyle = 'rgba(40,32,28,.45)'; g.fillRect(x - 1, y - 1, ww + 2, hh + 2);
    glass(g, x + 1, y + 1, ww - 2, hh - 2, R, false);
    g.strokeStyle = '#d9dcdc'; g.lineWidth = 2.2; g.strokeRect(x + 1.5, y + 1.5, ww - 3, hh - 3); g.beginPath(); g.moveTo(x + ww / 2, y + 2); g.lineTo(x + ww / 2, y + hh - 2); g.stroke();
    o.fillStyle = ORM.glass; o.fillRect(x + 2, y + 2, ww - 4, hh - 4); o.strokeStyle = 'rgb(0,70,120)'; o.lineWidth = 2.2; o.strokeRect(x + 1.5, y + 1.5, ww - 3, hh - 3);
    if (R() < .45) lit(e, x + 2, y + 2, ww - 4, hh - 4, R, false);
    t.fillStyle = HT.recess; t.fillRect(x, y, ww, hh); t.strokeStyle = HT.frame; t.lineWidth = 2.2; t.strokeRect(x + 1.5, y + 1.5, ww - 3, hh - 3); t.fillStyle = HT.sill; t.fillRect(x - 3, y + hh, ww + 6, 4);
    g.fillStyle = '#f4f1ea'; g.fillRect(x - 3, y + hh, ww + 6, 4); g.fillStyle = 'rgba(40,30,25,.25)'; g.fillRect(x - 3, y + hh + 4, ww + 6, 2);
    streak(g, x, y + hh + 6, ww, 10 + R() * 14, R);
  }
  g.fillStyle = 'rgba(80,60,40,.10)'; g.fillRect(0, 120, W, 8);
  return { map: tex(c, true), orm: tex(oc, false), emi: tex(ec, true), nrm: normalTex(hc, 3) };
}

// gece yanan pencereler: tüm cephe malzemelerinin ışık rengi tek yerden sürülür
export const FAC_EMI = [];
export function facadeMat(tm, t) {
  const m = tm(0xffffff, { map: t.map }); m.emissiveMap = t.emi; m.emissive = new THREE.Color(0); m.userData.orm = t.orm; m.userData.nrm = t.nrm; FAC_EMI.push(m.emissive); return m;
}
export function facadeNight(n, p) { const k = Math.max(n * 1.35, Math.max(0, p - .85) * 3); for (const c of FAC_EMI) c.setRGB(k, k, k); }
