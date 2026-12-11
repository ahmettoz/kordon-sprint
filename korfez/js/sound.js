// Ses: dosya yok, hepsi WebAudio ile üretilir (bedava, hafif). Varsayılan KAPALI; ilk kapı/dokunuşla açılabilir.
let ctx = null, master = null, amb = null, on = false;
const LS = 'kz-sound';
export const sound = {
  get on() { return on; },
  wanted() { return localStorage.getItem(LS) === '1'; },
  init() {
    if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // dalga ambiyansı: filtreli gürültü + yavaş nefes alan LFO
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = ctx.createGain(); g.gain.value = .5;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .11; lg.gain.value = .32; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(lp); lp.connect(g); g.connect(master); src.start(); amb = { lp, g };
    document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : on && ctx.resume(); });
  },
  set(v) {
    on = v; localStorage.setItem(LS, v ? '1' : '0');
    if (v) { this.init(); if (!ctx) return; ctx.resume(); master.gain.setTargetAtTime(.55, ctx.currentTime, .4); }
    else if (ctx) master.gain.setTargetAtTime(0, ctx.currentTime, .15);
    document.dispatchEvent(new CustomEvent('kz-sound', { detail: v }));
  },
  // perde tonu: 0 altın sakin → 1 gece; gerilim perdesinde ambiyans boğuklaşır
  mood(dark, sick) { if (!amb || !on) return; amb.lp.frequency.setTargetAtTime(520 - sick * 300 + dark * 80, ctx.currentTime, .5); },
  fx(kind) {
    if (!on || !ctx) return; const t = ctx.currentTime, o = ctx.createGain(); o.connect(master);
    const tone = (f, at, dur, type = 'sine', vol = .22) => { const s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.value = f; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol, t + at + .015); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur); s.connect(g); g.connect(o); s.start(t + at); s.stop(t + at + dur + .05); return s; };
    if (kind === 'tap') tone(660, 0, .12, 'triangle', .12);
    if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .7, 'sine', .18));
    if (kind === 'splash') { const n = ctx.createBufferSource(), L = ctx.sampleRate * .5, B = ctx.createBuffer(1, L, ctx.sampleRate), D = B.getChannelData(0); for (let i = 0; i < L; i++) D[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); n.buffer = B; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(500, t + .4); n.connect(f); f.connect(o); o.gain.value = .5; n.start(t); }
    if (kind === 'whoosh') { const n = ctx.createBufferSource(), L = ctx.sampleRate * .9, B = ctx.createBuffer(1, L, ctx.sampleRate), D = B.getChannelData(0); for (let i = 0; i < L; i++) D[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / L); n.buffer = B; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2200, t + .8); n.connect(f); f.connect(o); o.gain.value = .35; n.start(t); }
    if (kind === 'low') tone(98, 0, 1.6, 'sine', .25);
    if (kind === 'epic') {
      // yavaş açılan akor + parıltı arpeji: final anı
      [130.8, 196, 261.6, 329.6, 392, 523.3].forEach((f, i) => { const s = ctx.createOscillator(), g = ctx.createGain(); s.type = i < 2 ? 'triangle' : 'sine'; s.frequency.value = f; s.detune.value = (i % 2 ? 6 : -6);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + 1.6 + i * .15); g.gain.exponentialRampToValueAtTime(.0001, t + 8); s.connect(g); g.connect(o); s.start(t); s.stop(t + 8.2); });
      [1047, 1319, 1568, 2093, 1568, 1319, 1760, 2093].forEach((f, i) => tone(f, 1.2 + i * .16, .9, 'sine', .05));
    }
  },
};
