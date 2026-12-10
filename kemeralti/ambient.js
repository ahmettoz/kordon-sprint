// Çarşı sesi + hafif müzik: hepsi WebAudio ile anlık sentez (dosya yok, telif yok)
import { H, TOWER, TICKS, rnd } from './k.js';

let AC, OUT, amb, mus, noiseBuf, on = false, nextChat = 0, nextGull = 4, nextCall = 7, step = 0, nextBeat = 0;

function noise(sec) { const b = AC.createBuffer(1, AC.sampleRate * sec, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (rnd() * 2 - 1) * .03; d[i] = l * 6 + (rnd() * 2 - 1) * .02; } return b; }
function pan(p) { const s = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); if (s.pan) s.pan.value = p; return s; }

// uzak kalabalık uğultusu: kahverengi gürültü, konuşma bandında filtre, yavaşça kabarıp iner
function murmur() {
  const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .7;
  const g = AC.createGain(); g.gain.value = .55;
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .13; lg.gain.value = .18; lfo.connect(lg).connect(g.gain); lfo.start();
  src.connect(bp).connect(g).connect(amb); src.start();
}
// tek bir "konuşma hecesi": formantlı kısa ses, sağa sola dağılmış (anlamsız, uzak gevezelik)
function syllable(t, p, base) {
  const o = AC.createOscillator(), f1 = AC.createBiquadFilter(), g = AC.createGain(), s = pan(p);
  o.type = 'sawtooth'; const f = base * (.9 + rnd() * .3); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (rnd() < .5 ? 1.15 : .85), t + .14);
  f1.type = 'bandpass'; f1.frequency.setValueAtTime(500 + rnd() * 900, t); f1.Q.value = 4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .03); g.gain.exponentialRampToValueAtTime(.0005, t + .16);
  o.connect(f1).connect(g).connect(s).connect(amb); o.start(t); o.stop(t + .2);
}
function chatter(t) { const p = rnd() * 1.6 - .8, base = rnd() < .5 ? 120 : 210, n = 2 + Math.floor(rnd() * 4); for (let i = 0; i < n; i++) syllable(t + i * (.13 + rnd() * .06), p, base); }
// satıcı seslenmesi: uzun, inişli iki hece ("taaa-zeee" hissi), uzaktan
function vendorCall(t) {
  const p = rnd() * 1.4 - .7, f = 170 + rnd() * 60;
  [[0, .55, f * 1.25, f * 1.12], [.6, .9, f * 1.1, f * .86]].forEach(([d, len, a, b]) => {
    const o = AC.createOscillator(), bp = AC.createBiquadFilter(), g = AC.createGain(), s = pan(p);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t + d); o.frequency.linearRampToValueAtTime(b, t + d + len);
    bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 2.5;
    g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.045, t + d + .06); g.gain.setValueAtTime(.045, t + d + len * .7); g.gain.exponentialRampToValueAtTime(.0005, t + d + len);
    o.connect(bp).connect(g).connect(s).connect(amb); o.start(t + d); o.stop(t + d + len + .05);
  });
}
// martı: tiz, titrek, inen "kiaa" üçlüsü
function gull(t) {
  const p = rnd() * 1.6 - .8, n = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const s = t + i * (.22 + rnd() * .08), o = AC.createOscillator(), v = AC.createOscillator(), vg = AC.createGain(), g = AC.createGain(), hp = AC.createBiquadFilter(), sp = pan(p);
    o.type = 'triangle'; const f = 1500 + rnd() * 400; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * .62, s + .2);
    v.frequency.value = 38; vg.gain.value = 60; v.connect(vg).connect(o.frequency);
    hp.type = 'highpass'; hp.frequency.value = 700;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.035, s + .02); g.gain.exponentialRampToValueAtTime(.0005, s + .22);
    o.connect(hp).connect(g).connect(sp).connect(amb); o.start(s); v.start(s); o.stop(s + .25); v.stop(s + .25);
  }
}

// müzik: hicaz dizisi, yumuşak çekme tel (saz hissi) + alçak dem + hafif def
const D = 146.83, HICAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16]; // re hicaz
const MEL = [7, -1, 5, 4, 5, -1, 4, 1, 0, -1, -1, 1, 4, -1, 5, 4,
             7, -1, 8, 7, 5, -1, 4, 5, 4, -1, 1, 0, -1, -1, -1, -1,
             9, -1, 8, 7, 8, -1, 7, 5, 4, -1, 5, 4, 1, -1, 0, -1,
             4, 5, 7, -1, 5, 4, 1, -1, 0, -1, -1, -1, -1, -1, -1, -1];
function pluck(t, f, g = .07) {
  const o = AC.createOscillator(), o2 = AC.createOscillator(), lp = AC.createBiquadFilter(), v = AC.createGain();
  o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.003;
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + .5);
  const g2 = AC.createGain(); g2.gain.value = .25; o2.connect(g2).connect(lp); o.connect(lp);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .006); v.gain.exponentialRampToValueAtTime(.0005, t + .9);
  lp.connect(v).connect(mus); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1);
}
function drum(t, low) {
  const src = AC.createBufferSource(); src.buffer = noiseBuf; const f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = low ? 'lowpass' : 'bandpass'; f.frequency.value = low ? 180 : 2400; f.Q.value = 1.2;
  g.gain.setValueAtTime(low ? .5 : .16, t); g.gain.exponentialRampToValueAtTime(.0005, t + (low ? .22 : .07));
  src.connect(f).connect(g).connect(mus); src.start(t, rnd() * 2); src.stop(t + .25);
  if (low) { const o = AC.createOscillator(), og = AC.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + .15); og.gain.setValueAtTime(.12, t); og.gain.exponentialRampToValueAtTime(.0005, t + .2); o.connect(og).connect(mus); o.start(t); o.stop(t + .22); }
}
function drone() {
  [D / 2, D / 2 * 1.5].forEach((f, i) => { const o = AC.createOscillator(), lp = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 260; g.gain.value = i ? .012 : .02; o.connect(lp).connect(g).connect(mus); o.start(); });
}
const BEAT = 60 / 92 / 2; // sekizlik
function music(now) {
  while (nextBeat < now + .25) {
    const s = step % MEL.length, n = MEL[s];
    if (n >= 0) pluck(nextBeat, D * Math.pow(2, HICAZ[n] / 12), s % 4 === 0 ? .07 : .055);
    if (s % 16 === 0 || s % 16 === 6 || s % 16 === 10) drum(nextBeat, true); // düm .. düm düm
    if (s % 4 === 2 || s % 16 === 13) drum(nextBeat, false); // tek
    step++; nextBeat += BEAT;
  }
}

export function startAmbient(ctx, out) {
  if (on || !ctx) return; AC = ctx; OUT = out; on = true;
  noiseBuf = noise(4);
  amb = AC.createGain(); amb.gain.value = 0; amb.connect(OUT); amb.gain.linearRampToValueAtTime(1, AC.currentTime + 3);
  mus = AC.createGain(); mus.gain.value = 0; mus.connect(OUT); mus.gain.linearRampToValueAtTime(localStorage.getItem('km-music') === '0' ? 0 : .5, AC.currentTime + 6);
  murmur(); drone(); nextBeat = AC.currentTime + 1.5;
}
TICKS.push(() => {
  if (!on || AC.state !== 'running') return;
  const now = AC.currentTime, plaza = Math.hypot(H.x - TOWER.x, H.z - TOWER.z) < 42;
  if (now > nextChat) { chatter(now + .05); nextChat = now + .35 + rnd() * .9; }
  if (now > nextCall) { if (!plaza) vendorCall(now + .05); nextCall = now + 9 + rnd() * 12; }
  if (now > nextGull) { gull(now + .05); nextGull = now + (plaza ? 6 + rnd() * 9 : 18 + rnd() * 20); }
  music(now);
});

// menü ayarı: müzik aç/kapa (ortam sesi kalır)
export function setMusic(m) { if (mus) mus.gain.setTargetAtTime(m ? .5 : 0, AC.currentTime, .3); }
addEventListener('km-music', e => setMusic(e.detail));
