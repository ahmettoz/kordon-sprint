// Seslendirilecek replikleri toplar → kemeralti/vo/lines.json (id = metnin FNV-1a hash'i, voice.js ile aynı)
// Kullanım: node tools/vo-lines.mjs
import fs from 'fs';
const R = f => fs.readFileSync('kemeralti/' + f, 'utf8');
export const fnv = s => { let h = 0x811c9dc5; for (const c of s.normalize('NFC')) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const VOICE = {
  'Rıza Abi': 'TqNc7APmsiuh2GbDHtCn', 'Necati Amca': '0DihkedLJYKoWg7H1u4d', 'Necati (defter)': '0DihkedLJYKoWg7H1u4d',
  'Balıkçı Hüsnü': 'mF7tIc9VLrznhGooGjaT', 'Mühendis Selin': '9PGcPEh9s69tuqMoqRUn', 'Esnaf Halil': 'JAVZZYOJHsb1P8jIHzsg',
  'Vapurcu Hasan': 'KYsh8S7c7ErpEjskLHAc', 'Öğrenci Deniz': 'C8MZBDZCotBm4GnHKHTy', 'İç ses': 'wUrOaPFTi2R6OmN70H5b',
  'Bekçi': 'kKjdoARj5ZuHJ2TofcBS', 'Kapüşonlu': 'nhdKQlPtAiGaPMemdVVb', 'Komiser Nail': 'xOytnVsmOr2RlF3JmQkL',
};
// karaktere göre varsayılan ton (eleven_v4 ses etiketleri)
const TAG = { 'İç ses': '[whispers]', 'Necati (defter)': '[softly]', 'Kapüşonlu': '[nervous]', 'Bekçi': '[shouting]', 'Necati Amca': '[warmly]', 'Öğrenci Deniz': '[excited]' };
const out = [], seen = new Set();
const add = (who, text, pri = 1) => { if (!text || text === '...' || seen.has(text)) return; seen.add(text); out.push({ id: fnv(text), who, voice: VOICE[who], text, prompt: (TAG[who] ? TAG[who] + ' ' : '') + text, pri }); };
// 1) önsöz gecesi
for (const m of R('prologue.js').matchAll(/A\.talk\('([^']+)', (?:got \? )?\[((?:'(?:[^'\\]|\\.)*'(?:, )?)+)\]/g)) for (const t of eval('[' + m[2] + ']')) add(m[1], t);
add('Kapüşonlu', 'Bırak beni! Ben sadece şoförüm, tesis dolu diyorlar!');
// 2) 7 günün kişileri
const d = R('days.js'), blk = d.slice(d.indexOf('const DAYS = {'), d.indexOf('// 2. gün su numunesi')); let who;
for (const m of blk.matchAll(/who: '([^']+)'|(intro|end|nightEnd): \[((?:'(?:[^'\\]|\\.)*'(?:, )?)+)\]/g)) { if (m[1]) { who = m[1]; continue; } for (const t of eval('[' + m[3] + ']')) add(who, t); }
for (const m of d.matchAll(/A\.talk\('([^']+)', \[('(?:[^'\\]|\\.)*')\]\)/g)) add(m[1], eval(m[2]));
// 3) Necati'nin defter sayfaları
const p = R('dava.js'); for (const m of p.matchAll(/^\s+\d: \{[^}]*t: ('(?:[^'\\]|\\.)*')/gm)) add('Necati (defter)', eval(m[1]));
// 4) Rıza açılış + uyku uyarısı
const l = R('loop.js'); for (const m of l.matchAll(/talk\('Rıza Abi', \[((?:'(?:[^'\\]|\\.)*'(?:, )?)+)\]\)/g)) for (const t of eval('[' + m[1] + ']')) if (/Hoş geldin|çırağımsın/.test(t)) add('Rıza Abi', t);
add('Rıza Abi', 'Daha gün bitmedi evlat! İşimiz var, akşam gelir yatarsın.');
const miss = out.filter(o => !o.voice); if (miss.length) console.warn('sessiz karakter:', [...new Set(miss.map(o => o.who))]);
fs.writeFileSync('kemeralti/vo/lines.json', JSON.stringify(out.filter(o => o.voice), null, 1));
console.log(out.length, 'replik,', out.reduce((s, o) => s + o.prompt.length, 0), 'karakter');
