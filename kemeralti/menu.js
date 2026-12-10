// Ana menü: gece Kordon görseli (ahmet'in kendi görseli) + WebGL ile canlı su, fener titremesi, sis
// Ses: tamamı WebAudio ile anlık sentez (dalga, rüzgâr, martı, uzak vapur düdüğü, Hicaz havasında sakin müzik). Dosya yok, telif yok.
const $ = id => document.getElementById(id);
const IW = 1344, IH = 756, LANT = [910, 486], LREF = [902, 708];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const menu = $('menu'), list = $('mList'), sndBtn = $('mSnd');
const hasSave = () => localStorage.getItem('km-day') !== null || !!localStorage.getItem('km-pro');
let gone = false;

// ---------------- görüntü yerleşimi (cover + odak) ----------------
let rect = [0, 0, IW, IH], par = [0, 0], parT = [0, 0];
function layout() {
  const W = innerWidth, H = innerHeight;
  let s, x, y, w, h;
  if (W / H < 1) { // dikey: görsel altta, üstte gökyüzü uzar (başlık oraya)
    s = Math.max(H * .8 / IH, W / IW) * 1.03; w = IW * s; h = IH * s;
    x = Math.min(0, Math.max(W - w, W / 2 - .7 * w)); y = H - h + 6;
  } else {
    s = Math.max(W / IW, H / IH) * 1.03; w = IW * s; h = IH * s;
    x = Math.min(0, Math.max(W - w, W / 2 - .56 * w)); y = Math.min(0, Math.max(H - h, H / 2 - .5 * h));
  }
  rect = [x, y, w, h];
  const im = $('mImg'); Object.assign(im.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
}

// ---------------- WebGL ----------------
const cv = $('mGl'); let gl, prog, U = {}, texOK = 0;
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;
uniform sampler2D T,M;uniform vec2 R;uniform vec4 B;uniform float t,fl;uniform vec2 L,LR;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  vec2 uv=(px-B.xy)/B.zw; vec2 ip=vec2(${IW}.,${IH}.);
  vec3 c;
  if(uv.y<0.){ // dikey ekranda görselin üstü: bulutları aynala, yukarı doğru koyulaş
    vec2 q=vec2(uv.x,min(-uv.y*.6,.16));c=texture2D(T,q).rgb*mix(1.,.55,smoothstep(0.,-.35,uv.y));
  } else {
    float m=texture2D(M,uv).r, d=clamp((uv.y-.51)/.49,0.,1.), k=mix(.2,1.,d);
    float w1=sin(uv.y*(1100.-600.*d)+t*1.5+sin(uv.x*28.+t*.6)*1.7);
    float w2=sin(uv.x*90.-t*1.2+uv.y*340.+sin(uv.y*60.+t)*1.3);
    vec2 off=vec2(w1*.0016,w2*.0011)*k*m;
    c=texture2D(T,uv+off).rgb;
    float lum=dot(c,vec3(.3,.59,.11));
    float sp=pow(max(0.,sin(uv.x*520.+t*2.6+w1*2.)*sin(uv.y*1300.-t*1.9)),10.)*smoothstep(.28,.7,lum)*m;
    c+=sp*vec3(1.,.82,.55)*.5;
    // uzak şehir ışıkları hafif kırpışır
    float band=smoothstep(.43,.47,uv.y)*(1.-smoothstep(.5,.53,uv.y));
    c*=1.+band*.22*sin(h(floor(uv*vec2(500.,90.)))*6.28+t*2.3)*smoothstep(.45,.85,lum);
    // fener: kendisi + denizdeki yansıması titrer
    vec2 a=uv*ip; float g=exp(-length(a-L)/70.), g2=exp(-length((a-LR)*vec2(1.,.5))/60.)*m;
    c*=1.+(fl-1.)*(1.6*g+2.2*g2); c+=vec3(1.,.62,.28)*g*.06*fl;
    // ay bulutların arkasından nefes alır
    c+=vec3(.55,.66,.9)*.05*(.5+.5*sin(t*.13))*exp(-length(a-vec2(820.,10.))/260.);
  }
  // sis: ufukta ve solda, yavaşça sürüklenir
  float mb=exp(-pow((uv.y-.52)/.1,2.))*(.55+.6*(1.-uv.x)) + .25*exp(-pow((uv.y-.7)/.18,2.))*(1.-uv.x);
  float f=fbm(vec2(uv.x*3.2-t*.018,uv.y*7.+t*.004))*fbm(vec2(uv.x*1.6+t*.011,uv.y*3.-t*.006)+3.7);
  c=mix(c,vec3(.52,.6,.72),clamp(mb*f*.55,0.,.4));
  // vinyet + film greni
  vec2 s=gl_FragCoord.xy/R-.5; c*=1.-dot(s,s)*.55;
  c+=(h(gl_FragCoord.xy+fract(t*7.)*91.)-.5)*.045;
  gl_FragColor=vec4(c,1.);
}`;
function initGL() {
  try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) {}
  if (!gl) return false;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
  try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); } catch (e) { console.warn(e); return false; }
  gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['T', 'M', 'R', 'B', 't', 'fl', 'L', 'LR'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
  gl.uniform1i(U.T, 0); gl.uniform1i(U.M, 1); gl.uniform2f(U.L, ...LANT); gl.uniform2f(U.LR, ...LREF);
  return true;
}
function tex(unit, img) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}
function resize() {
  layout(); if (!gl) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  gl.viewport(0, 0, cv.width, cv.height);
}
let fl = 1, flT = 1, t0 = performance.now();
function frame() {
  if (gone) return; requestAnimationFrame(frame);
  if (!gl || texOK < 2 || document.hidden) return;
  const t = (performance.now() - t0) / 1000 * (REDUCED ? .15 : 1), dpr = cv.width / innerWidth;
  if (Math.random() < .08) flT = .9 + Math.random() * .22; fl += (flT - fl) * .25; // fener alevi
  par[0] += (parT[0] - par[0]) * .05; par[1] += (parT[1] - par[1]) * .05;
  const [x, y, w, h] = rect;
  gl.uniform2f(U.R, cv.width, cv.height); gl.uniform4f(U.B, (x + par[0]) * dpr, (y + par[1]) * dpr, w * dpr, h * dpr);
  gl.uniform1f(U.t, t); gl.uniform1f(U.fl, REDUCED ? 1 : fl);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (!menu.classList.contains('on')) menu.classList.add('on');
}
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !REDUCED) parT = [-(e.clientX / innerWidth - .5) * 14, -(e.clientY / innerHeight - .5) * 8]; });
addEventListener('resize', resize);

const glOK = initGL();
if (!glOK) menu.classList.add('nogl');
const img = $('mImg');
const go = () => { if (glOK) { tex(0, img); texOK++; } else menu.classList.add('on'); };
img.complete && img.naturalWidth ? go() : img.addEventListener('load', go);
if (glOK) { const mk = new Image(); mk.onload = () => { tex(1, mk); texOK++; }; mk.src = 'menu/su-maske.png'; }
resize(); frame();

// ---------------- ses ----------------
let AC, OUT, MUS, AMB, NB, nextGull = 3, nextLap = 1, nextHorn = 14, nextCreak = 6, nextNote = 0, bar = 0;
let muted = localStorage.getItem('km-mute') === '1', music = localStorage.getItem('km-music') !== '0';
const SPK = m => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/>${m ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18.3 6.5a7.5 7.5 0 0 1 0 11"/>'}</svg>`;
function sndLabel() { sndBtn.innerHTML = SPK(muted || !AC) + `<span>${muted ? 'SES KAPALI' : !AC ? 'SES İÇİN DOKUN' : 'SES AÇIK'}</span>`; sndBtn.classList.toggle('wait', !AC && !muted); }
const rnd = Math.random;
function noise(sec, br) { const b = AC.createBuffer(2, AC.sampleRate * sec, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const w = rnd() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = br ? l * 3.5 : w; } } return b; }
function verb() { // kısa oda yerine geniş açık hava yankısı
  const len = AC.sampleRate * 3.2, b = AC.createBuffer(2, len, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const v = AC.createConvolver(); v.buffer = b; return v;
}
function loopNoise(dest, type, f, q, g, br) { const s = AC.createBufferSource(); s.buffer = NB[br ? 1 : 0]; s.loop = true; s.loopStart = rnd(); const fi = AC.createBiquadFilter(); fi.type = type; fi.frequency.value = f; fi.Q.value = q; const gg = AC.createGain(); gg.gain.value = g; s.connect(fi).connect(gg).connect(dest); s.start(); return { fi, gg }; }
function lfo(param, hz, depth) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(param); o.start(); }
let REV;
function startAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  OUT = AC.createGain(); OUT.gain.value = 0; OUT.connect(AC.destination);
  OUT.gain.setTargetAtTime(muted ? 0 : 1, AC.currentTime, 1.2);
  REV = verb(); const rg = AC.createGain(); rg.gain.value = .35; REV.connect(rg).connect(OUT);
  AMB = AC.createGain(); AMB.gain.value = .9; AMB.connect(OUT);
  MUS = AC.createGain(); MUS.gain.value = 0; MUS.connect(OUT); MUS.connect(REV);
  MUS.gain.setTargetAtTime(music ? .55 : 0, AC.currentTime + 1.5, 2);
  NB = [noise(6, false), noise(6, true)];
  // denizin sürekli nefesi: kahverengi gürültü, yavaş kabarıp çekilir
  const sea = loopNoise(AMB, 'lowpass', 420, .5, .5, 1); lfo(sea.gg.gain, .09, .25); lfo(sea.fi.frequency, .07, 180);
  const sea2 = loopNoise(AMB, 'bandpass', 900, .6, .05, 0); lfo(sea2.gg.gain, .13, .035);
  // rüzgâr: ıslığa yakın, frekansı gezer
  const wind = loopNoise(AMB, 'bandpass', 650, 2.2, .045, 0); lfo(wind.fi.frequency, .05, 260); lfo(wind.gg.gain, .031, .03);
  // uzak şehir uğultusu
  loopNoise(AMB, 'lowpass', 140, .7, .35, 1);
  nextNote = AC.currentTime + 2.5; tick(); sndLabel();
}
function lap(t) { // rıhtım taşına vuran küçük dalga (sağda)
  const s = AC.createBufferSource(); s.buffer = NB[0]; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(500 + rnd() * 400, t); f.frequency.exponentialRampToValueAtTime(220, t + .9); f.Q.value = 1.2;
  const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22 + rnd() * .15, t + .12); g.gain.exponentialRampToValueAtTime(.001, t + 1.1);
  const p = AC.createStereoPanner(); p.pan.value = .45 + rnd() * .4; s.connect(f).connect(g).connect(p).connect(AMB); s.start(t, rnd() * 4, 1.3);
}
function gull(t) { // uzak martı: iki üç "kiyaa"
  const p = AC.createStereoPanner(); p.pan.value = rnd() * 1.6 - .8; p.connect(AMB); p.connect(REV); const n = 1 + Math.floor(rnd() * 3), base = 1300 + rnd() * 500;
  for (let i = 0; i < n; i++) { const st = t + i * (.28 + rnd() * .1), o = AC.createOscillator(), g = AC.createGain(), bp = AC.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base, st); o.frequency.linearRampToValueAtTime(base * 1.35, st + .07); o.frequency.exponentialRampToValueAtTime(base * .7, st + .3);
    bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 3; g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(.025, st + .05); g.gain.exponentialRampToValueAtTime(.0008, st + .32);
    o.connect(bp).connect(g).connect(p); o.start(st); o.stop(st + .35); }
}
function horn(t) { // körfezin karşısından uzak vapur düdüğü
  const g = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .6); g.gain.setValueAtTime(.045, t + 2.4); g.gain.exponentialRampToValueAtTime(.0005, t + 4.2);
  [146.8, 174.6, 293.6].forEach((f, i) => { const o = AC.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 4.3); });
  lp.connect(g); g.connect(AMB); g.connect(REV);
}
function creak(t) { // teknenin halatı gıcırdar
  const o = AC.createOscillator(), g = AC.createGain(), bp = AC.createBiquadFilter(), p = AC.createStereoPanner(); p.pan.value = .1;
  o.type = 'sawtooth'; const f = 90 + rnd() * 40; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (1.4 + rnd() * .4), t + .5);
  bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.03, t + .15); g.gain.exponentialRampToValueAtTime(.0005, t + .6);
  const am = AC.createOscillator(), ag = AC.createGain(); am.frequency.value = 38; ag.gain.value = .5; am.connect(ag).connect(g.gain); am.start(t); am.stop(t + .65);
  o.connect(bp).connect(g).connect(p).connect(AMB); o.start(t); o.stop(t + .65);
}
// müzik: Re Hicaz (D Eb F# G A Bb C), yavaş pad + seyrek, ud/kanun hissinde çekilen notalar
const MID = n => 440 * Math.pow(2, (n - 69) / 12);
const HIC = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81];
const CHORDS = [[50, 57, 62, 66], [46, 53, 58, 62], [48, 55, 60, 63], [50, 57, 62, 66], [43, 50, 55, 58], [45, 52, 57, 61]];
function pad(t, notes, dur) {
  const g = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .3;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + dur * .35); g.gain.linearRampToValueAtTime(.0, t + dur + 1.5);
  notes.forEach(n => [-6, 6].forEach(dt => { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = MID(n); o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + 1.6); }));
  lp.connect(g).connect(MUS);
}
function pluck(t, n, v) {
  const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 1.2);
  o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = MID(n); o2.frequency.value = MID(n) * 1.002; const g2 = AC.createGain(); g2.gain.value = .25;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + 2.4);
  o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(MUS); o.start(t); o2.start(t); o.stop(t + 2.5); o2.stop(t + 2.5);
}
let mel = 4;
function phrase(t) { // 8 saniyelik ölçü: akor + 2-5 notalık hüzünlü cümle, bazen sessizlik
  const BAR = 8, ch = CHORDS[bar % CHORDS.length]; pad(t, ch, BAR);
  if (bar % 6 !== 5) { const k = 2 + Math.floor(rnd() * 4); let tt = t + .6 + rnd() * 1.2;
    for (let i = 0; i < k; i++) { mel = Math.max(0, Math.min(HIC.length - 1, mel + (rnd() < .6 ? -1 : 1) * (rnd() < .75 ? 1 : 2))); pluck(tt, HIC[mel], .07 + rnd() * .03);
      if (rnd() < .3) pluck(tt + .12, HIC[mel] + (rnd() < .5 ? 1 : -1), .035); tt += [.45, .7, .9, 1.4][Math.floor(rnd() * 4)]; } }
  bar++; return BAR;
}
function tick() {
  if (!AC || gone && OUT.gain.value < .001) return; setTimeout(tick, 120);
  const now = AC.currentTime; if (AC.state !== 'running') return;
  if (now > nextLap) { lap(now + .05); nextLap = now + 1.8 + rnd() * 3.5; }
  if (now > nextGull) { gull(now + .05); nextGull = now + 9 + rnd() * 16; }
  if (now > nextHorn) { horn(now + .05); nextHorn = now + 45 + rnd() * 40; }
  if (now > nextCreak) { creak(now + .05); nextCreak = now + 5 + rnd() * 7; }
  if (now > nextNote - .2) nextNote += phrase(Math.max(nextNote, now + .05));
}
function ui(kind) { // küçük arayüz sesleri: üzerine gelince tık, seçince su damlası
  if (!AC || muted) return; const t = AC.currentTime + .005, o = AC.createOscillator(), g = AC.createGain();
  if (kind === 'hover') { o.type = 'sine'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(1400, t + .05); g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.0005, t + .07); o.connect(g).connect(OUT); o.start(t); o.stop(t + .08); return; }
  o.type = 'sine'; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(320, t + .16); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0005, t + .3); o.connect(g).connect(OUT); g.connect(REV); o.start(t); o.stop(t + .32);
  if (kind === 'go') pluck(t + .05, 74, .09), pluck(t + .25, 78, .07), pluck(t + .45, 81, .08);
}
function setMuted(m) { muted = m; localStorage.setItem('km-mute', m ? '1' : '0'); if (OUT) OUT.gain.setTargetAtTime(m ? 0 : 1, AC.currentTime, .15); dispatchEvent(new CustomEvent('km-mute', { detail: m })); sndLabel(); }
function setMusic(m) { music = m; localStorage.setItem('km-music', m ? '1' : '0'); if (MUS) MUS.gain.setTargetAtTime(m ? .55 : 0, AC.currentTime, .4); dispatchEvent(new CustomEvent('km-music', { detail: m })); }
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (!gone) startAudio(); }, { capture: true }));
sndBtn.addEventListener('click', e => { e.stopPropagation(); if (!AC) { startAudio(); if (muted) setMuted(false); return; } setMuted(!muted); });
sndLabel();

// ---------------- menü listesi (kutusuz, düz yazı) ----------------
let view = 'main', sel = 0;
const VIEWS = {
  main: () => [
    { t: 'Başla', f: () => hasSave() ? show('yeni', 1) : play() },
    { t: 'Devam', off: !hasSave(), f: play },
    { t: 'Ayarlar', f: () => show('ayar') }],
  ayar: () => [
    { t: 'Ses', v: muted ? 'Kapalı' : 'Açık', f: () => { setMuted(!muted); render(); } },
    { t: 'Müzik', v: music ? 'Açık' : 'Kapalı', f: () => { setMusic(!music); render(); } },
    { t: 'Geri', f: () => show('main', 2) }],
  yeni: () => [
    { t: 'Evet, baştan başla', f: reset },
    { t: 'Vazgeç', f: () => show('main', 0) }]
};
const HEAD = { ayar: 'Ayarlar', yeni: 'Kayıtlı oyunun silinecek' };
let items = [];
function render() {
  items = VIEWS[view]();
  list.innerHTML = (HEAD[view] ? `<small>${HEAD[view]}</small>` : '') + items.map((it, i) => `<button class="mI${i === sel ? ' sel' : ''}" data-i="${i}"${it.off ? ' disabled' : ''}>${it.t}${it.v ? `<b>${it.v}</b>` : ''}</button>`).join('');
}
function setSel(i, sound) { if (i === sel || items[i].off) return; sel = i; list.querySelectorAll('.mI').forEach((b, j) => b.classList.toggle('sel', j === sel)); if (sound) ui('hover'); }
function show(v, s = 0) { list.classList.add('swap'); setTimeout(() => { view = v; sel = s; render(); list.classList.remove('swap'); }, 200); }
list.addEventListener('pointerover', e => { const b = e.target.closest('.mI'); if (b && !b.disabled) setSel(+b.dataset.i, true); });
list.addEventListener('click', e => { const b = e.target.closest('.mI'); if (!b || b.disabled) return; sel = +b.dataset.i; act(); });
function act() { const it = items[sel]; if (!it || it.off) return; ui(it.t === 'Başla' && !hasSave() || it.t === 'Devam' ? 'go' : 'click'); it.f(); }
addEventListener('keydown', e => {
  if (gone) return; const step = d => { let i = sel; for (let k = 0; k < items.length; k++) { i = (i + d + items.length) % items.length; if (!items[i].off) break; } setSel(i, true); };
  if (['ArrowDown', 'KeyS'].includes(e.code)) { e.preventDefault(); step(1); }
  else if (['ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); step(-1); }
  else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); act(); }
  else if (e.code === 'Escape' && view !== 'main') show('main', view === 'ayar' ? 2 : 0);
});
sel = hasSave() ? 1 : 0; render();

// alt yazı daktilo
{ const el = $('mSub'), tx = el.dataset.t; if (REDUCED) el.textContent = tx; else { let i = 0; setTimeout(function k() { el.textContent = tx.slice(0, ++i); if (i < tx.length) setTimeout(k, tx[i - 1] === '.' ? 300 : 32); }, 1800); } }

function reset() { Object.keys(localStorage).filter(k => k.startsWith('km-') && k !== 'km-mute' && k !== 'km-music').forEach(k => localStorage.removeItem(k)); sessionStorage.setItem('km-go', '1'); location.reload(); }
if (sessionStorage.getItem('km-go')) { sessionStorage.removeItem('km-go'); sel = 0; render(); setTimeout(play, 600); }
function play() {
  if (gone) return;
  const ready = $('load').classList.contains('out');
  if (!ready) { const b = list.querySelector('.sel'); if (b && !b.dataset.w) { b.dataset.w = 1; b.insertAdjacentHTML('beforeend', '<b>yükleniyor…</b>'); } return setTimeout(play, 150); }
  gone = true; menu.classList.add('gone');
  if (AC) { OUT.gain.setTargetAtTime(0, AC.currentTime, .5); setTimeout(() => AC.close && AC.close(), 3500); }
  $('bGo').click();
  setTimeout(() => { menu.remove(); if (gl) { const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); } }, 1300);
}
