// Zaman makinesi: sabit sahne, kaydırdıkça yıl 2017 → 2026 akar. Sadece kaynağı olan anlar gösterilir.
import { blurNum } from './motion.js';
const EV = [
  { y: 2017.0, date: '2017 – 2024 ortası', text: 'Uydu ölçümlerine göre körfezin büyük kısmı kirlilik eşiğinin altındaydı.', src: 'NTV · MCBÜ ve YTÜ uydu haritası', url: 'https://www.ntv.com.tr/turkiye/izmir-korfezindeki-kirlilik-uydu-goruntulerine-yansidi,Kaar8qT-8U6Vq579g6MDow', dirt: .12, o2: .9, fish: 1486, temp: 0 },
  { y: 2023.5, date: '2023', text: 'İç körfezdeki bir izleme noktasında 19 türden 1.486 canlı sayıldı.', src: 'Ege Üniversitesi · Türkiye Gazetesi', url: 'https://www.turkiyegazetesi.com.tr/gundem/izmir-korfezi-alarm-veriyor-baliklardan-sonra-midyeler-de-olmeye-basladi-1062228', dirt: .25, o2: .78, fish: 1486, temp: 0 },
  { y: 2024.55, date: 'Yaz 2024', text: 'Deniz suyu 29 dereceye çıktı. Azot ve fosforla beslenen mikroorganizmalar patladı, ölünce oksijeni tükettiler.', src: 'İzmir Büyükşehir · Türkiye Gazetesi', url: 'https://www.turkiyegazetesi.com.tr/gundem/izmirde-balik-olumleri-cemil-tugay-1-5-yil-sure-istedi-1065168', dirt: .62, o2: .2, fish: 1486, temp: 29 },
  { y: 2024.63, date: '20 Ağustos 2024', text: 'Bayraklı Turan sahiline ölü balıklar vurdu. Koku bütün kıyıya yayıldı.', src: 'Türkiye Gazetesi', url: 'https://www.turkiyegazetesi.com.tr/gundem/izmir-korfezi-alarm-veriyor-baliklardan-sonra-midyeler-de-olmeye-basladi-1062228', dirt: .82, o2: .06, fish: 300, temp: 29, dead: 1 },
  { y: 2024.7, date: 'Eylül 2024', text: 'Aynı noktada 4 türden sadece 7 canlı kaldı. Midyelerin bir tanesi bile yaşamıyordu.', src: 'Ege Üniversitesi, Prof. Dr. Alper Doğan', url: 'https://www.turkiyegazetesi.com.tr/gundem/izmir-korfezi-alarm-veriyor-baliklardan-sonra-midyeler-de-olmeye-basladi-1062228', dirt: .9, o2: .05, fish: 7, temp: 29, dead: .6 },
  { y: 2024.74, date: 'Eylül 2024', text: 'Uydu haritası Bayraklı, Karşıyaka, Konak ve Alsancak önünü kırmızıya boyadı. Belediye "1–1,5 yıl" süre istedi.', src: 'NTV · Türkiye Gazetesi', url: 'https://www.turkiyegazetesi.com.tr/gundem/izmirde-balik-olumleri-cemil-tugay-1-5-yil-sure-istedi-1065168', dirt: .9, o2: .08, fish: 7, temp: 29, dead: .3 },
  { y: 2025.7, date: 'Eylül 2025', text: 'Koku geri döndü. Ölü balıklar yine Bayraklı, Karşıyaka ve Turan kıyısına vurdu.', src: 'NTV · DHA', url: 'https://www.ntv.com.tr/turkiye/galeri-izmir-korfezinde-endiselendiren-goruntu-balik-olumleri-basladi,DUJFwy0lWkqr18m12bVjzQ', dirt: .92, o2: .1, fish: 7, temp: 29, dead: .7 },
  { y: 2026.2, date: 'Mart 2026', text: 'Gediz Nehri\'nde alüminyum, brom, kadmiyum, demir ve çinko ölçüldü. Nehir bunları körfeze taşıyor.', src: 'Ege Üniversitesi ölçümleri · Dokuz Eylül', url: 'https://dokuzeylul.com/gediz-alarm-veriyor-sanayi-ve-tarim-atiklari-izmir-korfezini-zehirliyor', dirt: .95, o2: .1, fish: 7, temp: 29, dead: .2 },
  { y: 2026.78, date: 'Ekim 2026', text: '"Ağır metaller kritik seviyede." Sorun bitmedi.', src: 'Evrensel, 10.10.2026', url: 'https://www.evrensel.net/haber/6004281/izmir-korfezi-ve-gediz-nehrindeki-kirlilik-tehlikeli-boyutlara-ulasiyor-alg-patlamasi-riski-yuksek-agir-metaller-kritik-seviyede', dirt: 1, o2: .08, fish: 7, temp: 29, dead: .2 },
];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function initTimeline(sec, RM) {
  const $ = s => sec.querySelector(s);
  const yearEl = $('#tmYear'), ev = $('#tmEv'), dEl = ev.querySelector('.tm-date'), tEl = ev.querySelector('.tm-text'), sEl = ev.querySelector('.tm-src');
  const merc = $('#tmMerc'), tempEl = $('#tmTemp'), o2 = $('#tmO2'), cnt = $('#tmCount'), line = $('#tmLine'), hint = sec.querySelector('.tm-hint');
  const cv = $('#tmWater'), x = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); new ResizeObserver(fit).observe(cv);
  // balıklar: sabit tohumlu konum + hız
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const F = Array.from({ length: 1486 }, () => ({ x: rnd(), y: .12 + rnd() * .84, s: .4 + rnd() * .6, v: (.012 + rnd() * .03) * (rnd() < .5 ? -1 : 1), ph: rnd() * 6.28, k: rnd() }));
  // sıralama: son ölecek 7 balık en büyükler
  F.sort((a, b) => b.s - a.s);
  let p = 0, ps = 0, cur = -1, vis = false;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { rootMargin: '20% 0px' }).observe(sec);

  function show(i) {
    if (i === cur) return; const first = cur < 0; cur = i; const e = EV[i];
    const set = () => { dEl.textContent = e.date; tEl.textContent = e.text; sEl.textContent = e.src; sEl.href = e.url; };
    if (first || RM) { set(); return; }
    ev.classList.add('out');
    setTimeout(() => { set(); ev.classList.remove('out'); ev.classList.add('pre'); requestAnimationFrame(() => requestAnimationFrame(() => ev.classList.remove('pre'))); }, 260);
  }
  show(0);

  // değerleri p'den hesapla: olaylar eşit aralıklı, aralarda yumuşak geçiş
  function state(q) {
    const n = EV.length - 1, f = Math.min(n - 1e-6, Math.max(0, q * n)), i = Math.floor(f), t = ease(f - i), a = EV[i], b = EV[i + 1];
    return { i: f - i > .5 ? i + 1 : i, y: lerp(a.y, b.y, t), dirt: lerp(a.dirt, b.dirt, t), o2: lerp(a.o2, b.o2, t), fish: lerp(a.fish, b.fish, t), temp: lerp(a.temp, b.temp, t), dead: lerp(a.dead || 0, b.dead || 0, t) };
  }
  function frame(now) {
    if (!vis) return;
    const r = sec.getBoundingClientRect(), total = r.height - innerHeight;
    p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    ps += (p - ps) * (RM ? 1 : .14);
    const S = state(ps);
    show(S.i);
    blurNum(yearEl, S.y, x => String(Math.floor(x)));
    merc.setAttribute('height', (S.temp / 34 * 182).toFixed(1)); merc.setAttribute('y', (186 - S.temp / 34 * 182).toFixed(1));
    tempEl.textContent = S.temp > 28.6 ? '29°C' : '';
    o2.style.transform = `scaleX(${S.o2.toFixed(3)})`;
    blurNum(cnt, S.fish);
    line.style.transform = `scaleX(${ps.toFixed(4)})`;
    hint.style.opacity = ps < .02 ? 1 : 0;
    // su
    const t = now / 1000, d = S.dirt;
    const top = [Math.round(lerp(64, 96, d)), Math.round(lerp(150, 96, d)), Math.round(lerp(170, 52, d))], bot = [Math.round(lerp(16, 52, d)), Math.round(lerp(70, 50, d)), Math.round(lerp(96, 28, d))];
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${bot})`);
    x.clearRect(0, 0, W, H);
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 10);
    for (let i = 0; i <= 24; i++) x.lineTo(W * i / 24, 10 + Math.sin(t * 1.2 + i * .7) * 4 + Math.sin(t * .7 + i * 1.9) * 2);
    x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
    // bulanıklık lekeleri
    if (d > .3) { x.fillStyle = `rgba(150,130,70,${(d - .3) * .35})`; for (let i = 0; i < 9; i++) { const cx = ((i * 137 + t * 8) % (W + 200)) - 100, cy = 30 + (i * 53) % (H - 40); x.beginPath(); x.ellipse(cx, cy, 90, 18, 0, 0, 7); x.fill(); } }
    // balıklar
    const alive = Math.round(S.fish), fc = `rgba(${d > .5 ? '225,220,190' : '235,245,245'},.85)`;
    x.fillStyle = fc;
    for (let i = 0; i < alive && i < F.length; i++) {
      const f = F[i]; const fx = ((f.x + t * f.v) % 1 + 1) % 1 * (W + 20) - 10, fy = 14 + f.y * (H - 24) + Math.sin(t * 2 + f.ph) * 3, s = (i < 7 ? 2.2 : 1) * f.s * 4.2, dir = Math.sign(f.v);
      x.beginPath(); x.moveTo(fx + s * dir, fy); x.quadraticCurveTo(fx, fy - s * .5, fx - s * dir, fy); x.quadraticCurveTo(fx, fy + s * .5, fx + s * dir, fy); x.lineTo(fx - s * 1.6 * dir, fy - s * .45); x.lineTo(fx - s * 1.6 * dir, fy + s * .45); x.lineTo(fx - s * dir, fy); x.fill();
    }
    // ölü balıklar yüzeyde (ters, gri)
    const nd = Math.round(S.dead * 60); x.fillStyle = 'rgba(210,205,180,.9)';
    for (let i = 0; i < nd; i++) { const fx = (i * 97.3 + 13) % W, fy = 12 + Math.sin(t + i) * 2, s = 5 + (i % 3) * 2;
      x.save(); x.translate(fx, fy); x.rotate(Math.sin(i) * .3); x.beginPath(); x.ellipse(0, 0, s * 1.4, s * .4, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * 1.3, 0); x.lineTo(s * 2.1, -s * .4); x.lineTo(s * 2.1, s * .4); x.fill(); x.restore(); }
  }
  return frame;
}
