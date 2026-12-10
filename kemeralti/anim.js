// Karakter animasyonu: rig'den bağımsız, prosedürel poz üretici.
// Her karakterin küçük bir "durum"u (S) var; stepPose(S, P, dt, t, I) o karenin eklem açılarını P'ye yazar.
// Sonra P ya bir Group rig'e (applyRig) ya da crowd.js'in InstancedMesh parçalarına uygulanır.
// Katmanlar: yürü/koş döngüsü (ağırlık, diz, kol, zıplama, ezilme), dur/kalk yay (anticipation + overshoot),
// boşta yaşam (nefes, ağırlık aktarma, etrafa bakma, göz kırpma, ara hareketler), konuşma jestleri + ağız, tek seferlik tepkiler.
const TAU = Math.PI * 2;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const sstep = (a, b, x) => { const u = sat((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const ease = (c, t, k, dt) => c + (t - c) * (1 - Math.exp(-k * dt));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
let seedN = 1;
const R = s => { s.r = (s.r * 16807) % 2147483647; return (s.r - 1) / 2147483646; };

// ---------- poz (eklem açıları) ----------
export function newPose() {
  return { y: 0, x: 0, rx: 0, ry: 0, rz: 0, sq: 1, // gövde: zıplama, yana kayma, eğilme, burulma, yalpa, ezilme
    hx: 0, hy: 0, hz: 0, // kafa
    aLx: 0, aLz: .06, aRx: 0, aRz: .06, eL: .15, eR: .15, // kollar (z: dışa açılma), dirsek bükümü
    lLx: 0, lLz: 0, lRx: 0, lRz: 0, kL: 0, kR: 0, // bacaklar, diz
    blink: 0, eye: 1, mouth: 0, brow: 0 }; // yüz
}

// ---------- stil: her karakterin yürüyüş kişiliği ----------
// kind: 'hero' | 'young' | 'adult' | 'old' | 'kid'
export function newAnim(kind = 'adult', seed) {
  const s = { r: seed || (seedN++ * 7919 + 13) };
  const st = {
    hero: { stride: .92, bounce: 1.15, arm: 1.0, lean: 1.0, hunch: 0, run0: 4.3, run1: 6.2 },
    young: { stride: .95, bounce: 1.25, arm: 1.05, lean: .8, hunch: 0, run0: 2.2, run1: 3.4 },
    adult: { stride: 1.0, bounce: .9, arm: .85, lean: .9, hunch: .02, run0: 2.2, run1: 3.4 },
    old: { stride: .8, bounce: .5, arm: .45, lean: 1.4, hunch: .12, run0: 2.0, run1: 3.2, back: 1 },
    kid: { stride: .72, bounce: 1.5, arm: 1.25, lean: .7, hunch: 0, run0: 2.0, run1: 3.0, leg: .78 },
  }[kind] || {};
  return Object.assign(s, { kind, sty: st, ph: R(s) * TAU, vs: 0, acc: 0, lv: 0,
    lean: 0, leanV: 0, sq: 1, sqV: 0, hop: 0, hopV: 0, // yaylar
    idle: 0, shift: R(s) < .5 ? -1 : 1, shiftT: 2 + R(s) * 4, shiftE: 0,
    lookY: 0, lookX: 0, lookTY: 0, lookTX: 0, lookT: 1 + R(s) * 3,
    blinkT: 1 + R(s) * 3, blinkU: -1, fidT: 5 + R(s) * 6, fid: null,
    talkW: 0, gT: 0, g: { aRx: -.5, aRz: .15, eR: 1, aLx: -.2, aLz: .1, eL: .6, hz: 0 }, gc: { aRx: 0, aRz: .06, eR: .15, aLx: 0, aLz: .06, eL: .15, hz: 0 },
    react: null, runW: 0, moveW: 0, wasMoving: false });
}

// ---------- tek seferlik tepkiler ----------
// kind: wave, surprise, point, shrug, nod, shake, cheer, think, laugh, stretch, watch, scratch, phone, tap, lookback, sip, toast
const DUR = { feed: 5, wave: 1.8, surprise: 1.0, point: 1.8, shrug: 1.3, nod: 1.1, shake: 1.2, cheer: 1.6, think: 2.6, laugh: 1.6, stretch: 2.4, watch: 1.8, scratch: 1.8, phone: 4.5, tap: 2.2, lookback: 2.0, sip: 2.2, toast: 1.4, stumble: .7 };
export function react(S, kind, o = {}) {
  if (S.react && S.react.pri > (o.pri || 0) && S.react.u < .8) return false;
  S.react = { kind, t: 0, dur: o.dur || DUR[kind] || 1.5, yaw: o.yaw || 0, pri: o.pri || 0, u: 0 }; return true;
}
const env = (u, a = .15, b = .25) => Math.min(sstep(0, a, u), 1 - sstep(1 - b, 1, u));

// I: { v (m/s), turn (rad/s), run (0..1, isteğe bağlı), mode ('walk'|'sit'|'bike'|'dance'|'stand'),
//      talk (bool: konuşuyor), mouth (bool: ağız oynasın), listen (bool), lookYaw (göreli rad ya da null), lookPitch, still (bool: idle ara hareketi yapma) }
const LG = { s: 0, v: 0, w: 0 };
export function stepPose(S, P, dt, t, I) {
  dt = Math.min(dt, .05); const st = S.sty, v = I.v || 0;
  // hız ve ivme (yumuşatılmış)
  const pv = S.vs; S.vs = ease(S.vs, v, 10, dt); const a = (S.vs - pv) / Math.max(dt, 1e-3); S.acc = ease(S.acc, a, 8, dt);
  const moveW = sstep(.12, .9, S.vs); S.moveW = moveW;
  const runT = I.run !== undefined ? I.run : sstep(st.run0, st.run1, S.vs); S.runW = ease(S.runW, runT, 6, dt); const rw = S.runW;
  // yerinde dönerken küçük adımlar (ayak yerde kaymasın)
  const tv = Math.min(1.1, Math.abs(I.turn || 0) * .32) * (1 - sat(S.vs / 1.2)), gv = S.vs + tv;
  // adım fazı: hız arttıkça adım uzar (frekans çok artmaz)
  const strideL = (1.0 + .25 * gv) * st.stride; S.ph += dt * gv / strideL * TAU; if (S.ph > TAU * 64) S.ph -= TAU * 64;
  const ph = S.ph, sn = Math.sin(ph), cs = Math.cos(ph);
  const ampW = sat(gv / 1.1);
  // ---- yürü / koş döngüsü ----
  // basış (stance) boyunca ayak yerde sabit: uyluk açısı doğrusal geriye süpürülür, salınımda yumuşak öne gelir.
  // D = basış oranı (yürüyüş > %50 çift destek, koşu < %50 uçuş). Açı, adım boyundan hesaplanır (ayak kaymaz).
  const D = .54 - .18 * rw, TD = TAU * D, LL = 1.44 * (st.leg || 1);
  const thW = Math.min(.68, Math.asin(Math.min(.95, D * strideL / LL))), thR = Math.min(.75, Math.asin(Math.min(.95, D * strideL / LL)));
  const thA = (thW * (1 - rw) + thR * rw) * ampW, sA = Math.sin(thA), armA = ((.25 + .4 * thW) + .5 * rw) * ampW * st.arm;
  const kA = (.78 + .9 * rw) * ampW, kS = (.1 + .3 * rw) * ampW, bias = (.04 + .08 * rw) * ampW;
  // sol topuk ph = π/2'de yere değer (sağ π farkla); s: ayağın önde/arkada konumu (+1 önde)
  const leg = u => { u = ((u % TAU) + TAU) % TAU; if (u < TD) { const v = u / TD; LG.s = 1 - 2 * v; LG.v = v; LG.w = -1; } else { const w = (u - TD) / (TAU - TD); LG.s = -Math.cos(Math.PI * w); LG.v = -1; LG.w = w; } return LG; };
  let L = leg(ph - Math.PI / 2); const sL = L.s, vL = L.v, wL = L.w; L = leg(ph + Math.PI / 2); const sR = L.s, vR = L.v, wR = L.w;
  const thL = Math.asin(sL * sA), thRr = Math.asin(sR * sA);
  P.lLx = -thL - bias; P.lRx = -thRr - bias;
  const knee = (v, w) => v >= 0 ? kS * Math.sin(Math.PI * Math.min(1, v / .5)) : kA * Math.pow(Math.sin(Math.PI * Math.pow(w, .8)), 1.3);
  P.kL = knee(vL, wL) + .06 * ampW; P.kR = knee(vR, wR) + .06 * ampW;
  P.lLz = P.lRz = .02;
  P.aLx = armA * sn; P.aRx = -armA * sn;
  P.aLz = .07 + .06 * rw; P.aRz = .07 + .06 * rw;
  P.eL = .22 + .25 * Math.max(0, -sn) * ampW + 1.05 * rw; P.eR = .22 + .25 * Math.max(0, sn) * ampW + 1.05 * rw;
  // kollar koşarken öne toplanır
  P.aLx -= .25 * rw; P.aRx -= .25 * rw;
  const c2 = Math.cos(2 * ph);
  // gövde yüksekliği: yürürken basan ayak yere kilitli (bacak açıldıkça gövde iner, dikken yükselir);
  // koşarken basışın ortasında en alçak, uçuşta en yüksek
  const h = (th, k) => .33 * (1 - Math.cos(th)) + .39 * (1 - Math.cos(th - k)) - .39 * (1 - Math.cos(k)) * .0;
  const hL = vL >= 0 ? h(thL + bias, P.kL) : 9, hR = vR >= 0 ? h(thRr + bias, P.kR) : 9, lock = Math.min(hL, hR) < 9 ? -Math.min(hL, hR) : 0;
  const sdL = vL >= 0 ? Math.sin(Math.PI * vL) : 0, sdR = vR >= 0 ? Math.sin(Math.PI * vR) : 0, sd = Math.max(sdL, sdR);
  const bob = (lock * .75 + .02 * sd) * (1 - rw) + ((1 - sd) * .11 - .03) * rw * ampW * st.bounce;
  const hsL = vL >= 0 && vL < .2 ? (1 - vL / .2) ** 2 : 0, hsR = vR >= 0 && vR < .2 ? (1 - vR / .2) ** 2 : 0;
  const contact = (Math.max(hsL, hsR) * (1 - rw) + sd * sd * rw) * ampW; // ayağın yere bastığı an
  P.y = bob; P.x = 0;
  P.rz = -.035 * (sdL - sdR) * ampW * (1 - .5 * rw); // ağırlık basan bacağa
  P.ry = .07 * sn * ampW * (1 - .3 * rw); // omuz-kalça karşı burulma
  // eğilme: hız + ivme, yay ile (durunca hafif geri sallanır)
  const leanT = (st.hunch + (.03 + .05 * moveW + .17 * rw) * st.lean + Math.max(-.14, Math.min(.16, S.acc * .022))) * (I.mode === 'walk' || !I.mode ? 1 : 0);
  S.leanV += ((leanT - S.lean) * 140 - S.leanV * 11) * dt; S.lean += S.leanV * dt; P.rx = S.lean;
  // ezilme: basışta ezil, harekete başlarken çök (anticipation), dururken yay
  if (!S.wasMoving && v > .6 && S.vs < .5) { S.sqV -= 1.1; S.leanV -= .9; } // kalkış: önce çökme + hafif geri
  if (S.wasMoving && v < .2 && S.vs > 1.2) { S.sqV -= .7; } // duruş: yere oturma
  S.wasMoving = v > .4;
  const sqT = 1 - contact * (.035 + .04 * rw);
  S.sqV += ((sqT - S.sq) * 260 - S.sqV * 14) * dt; S.sq += S.sqV * dt; P.sq = S.sq;
  // dönüşte içe yatma, kafa dönüşü önden götürür
  const turn = I.turn || 0;
  P.rz += Math.max(-.2, Math.min(.2, -turn * .03 * sat(S.vs / 3)));
  P.hx = -P.rx * .55 + .025 * c2 * ampW; P.hy = Math.max(-.5, Math.min(.5, turn * .11)); P.hz = -P.rz * .5;
  // ---- boşta yaşam ----
  const iw = 1 - moveW;
  S.idle = v < .2 ? S.idle + dt : 0;
  if (iw > .01) {
    const br = Math.sin(t * 2.1 + S.r % 7); // nefes
    P.sq += .014 * br * iw; P.aLz += .025 * (br + 1) * iw; P.aRz += .025 * (br + 1) * iw;
    // ağırlık aktarma: birkaç saniyede bir öteki ayağa
    S.shiftT -= dt; if (S.shiftT <= 0) { S.shift = -S.shift; S.shiftT = 3 + R(S) * 5; }
    S.shiftE = ease(S.shiftE, S.shift, 2.2, dt); const sh = S.shiftE * iw;
    P.rz += .03 * sh; P.x += .03 * sh; P.lLz += .05 * Math.max(0, sh); P.lRz += .05 * Math.max(0, -sh);
    P.kL += .16 * Math.max(0, -sh); P.kR += .16 * Math.max(0, sh); // gevşek bacak hafif bükük
    P.lLx += -.04 * Math.max(0, -sh); P.lRx += -.04 * Math.max(0, sh);
  }
  if (st.back) { P.aLx = P.aLx * .35 + .38; P.aRx = P.aRx * .35 + .38; P.eL = .3; P.eR = .3; P.aLz = P.aRz = -.04; } // yaşlı: eller arkada kenetli
  // bakış: kendi kendine etrafa bakar; dışarıdan hedef verilirse ona
  S.lookT -= dt;
  if (I.lookYaw !== null && I.lookYaw !== undefined) { S.lookTY = Math.max(-1.2, Math.min(1.2, wrapA(I.lookYaw))); S.lookTX = I.lookPitch || 0; }
  else if (S.lookT <= 0) { S.lookT = 1.5 + R(S) * 3.5; const big = R(S) < .25; S.lookTY = (R(S) - .5) * (big ? 1.8 : .9) * (iw * .8 + .2); S.lookTX = (R(S) - .4) * .25 * iw; if (big) S.blinkT = Math.min(S.blinkT, .05); }
  S.lookY = ease(S.lookY, S.lookTY, 5, dt); S.lookX = ease(S.lookX, S.lookTX, 5, dt);
  P.hy += S.lookY; P.hx += S.lookX; P.ry += S.lookY * .18 * iw; // büyük bakışta gövde de biraz döner
  // göz kırpma
  S.blinkT -= dt; if (S.blinkT <= 0 && S.blinkU < 0) { S.blinkU = 0; S.blinkT = 2 + R(S) * 3.5; if (R(S) < .15) S.blinkT = .25; }
  if (S.blinkU >= 0) { S.blinkU += dt / .14; P.blink = Math.sin(Math.min(1, S.blinkU) * Math.PI); if (S.blinkU >= 1) S.blinkU = -1; } else P.blink = 0;
  P.eye = 1; P.mouth = 0; P.brow = 0;
  // ---- boşta ara hareketler (fidget) ----
  if (!I.still && !I.talk && v < .2 && S.idle > 4 && !S.react) { S.fidT -= dt; if (S.fidT <= 0) { S.fidT = 6 + R(S) * 8; const L = S.kind === 'kid' ? ['tap', 'lookback', 'stretch', 'scratch'] : S.kind === 'old' ? ['lookback', 'scratch', 'watch', 'think'] : S.kind === 'hero' ? ['stretch', 'watch', 'lookback', 'phone', 'tap', 'scratch'] : ['watch', 'lookback', 'phone', 'tap', 'stretch', 'scratch', 'think']; react(S, L[Math.floor(R(S) * L.length)]); } }
  // ---- konuşma jestleri ----
  if (I.talk && SPK.t0 !== S.lt0) { S.lt0 = SPK.t0; const L = (SPK.cur && SPK.cur[1]) || ''; // yeni replik: cümlenin havasına göre bir vurgu
    if (/^(Eyvah|Ayy|Hoppala|Vay|Aman|Yuh|Hey)/i.test(L)) react(S, 'surprise'); else if (/\?\s*$/.test(L)) react(S, R(S) < .6 ? 'shrug' : 'think'); else if (/!\s*$/.test(L) && R(S) < .35) react(S, 'point', { yaw: (R(S) - .5) * 1.2 }); }
  S.talkW = ease(S.talkW, I.talk ? 1 : 0, 5, dt);
  if (S.talkW > .01) {
    S.gT -= dt; if (S.gT <= 0) { S.gT = .45 + R(S) * .7; const g = S.g, k = R(S);
      if (k < .35) { g.aRx = -.35 - R(S) * .7; g.aRz = .05 + R(S) * .35; g.eR = .8 + R(S) * .8; g.aLx = -.05; g.aLz = .1; g.eL = .4; } // tek el vurgu
      else if (k < .6) { g.aRx = -.4 - R(S) * .5; g.aLx = -.4 - R(S) * .5; g.aRz = g.aLz = .25 + R(S) * .3; g.eR = g.eL = .9 + R(S) * .5; } // iki el açık
      else if (k < .75) { g.aRx = -.55; g.aRz = -.15; g.eR = 1.9; g.aLx = 0; g.aLz = .08; g.eL = .3; } // el göğüste
      else if (k < .88) { g.aLx = -.35 - R(S) * .7; g.aLz = .05 + R(S) * .35; g.eL = .8 + R(S) * .8; g.aRx = -.05; g.aRz = .1; g.eR = .4; } // sol el
      else { g.aRx = -.15; g.aLx = -.15; g.aRz = g.aLz = .1; g.eR = g.eL = .35; } // dinlen
      g.hz = (R(S) - .5) * .22; }
    const g = S.g, c = S.gc, k = 9; for (const key in g) c[key] = ease(c[key], g[key], k, dt);
    const w = S.talkW * (1 - moveW * .65);
    P.aRx += (c.aRx - P.aRx) * w; P.aRz += (c.aRz - P.aRz) * w; P.eR += (c.eR - P.eR) * w;
    P.aLx += (c.aLx - P.aLx) * w; P.aLz += (c.aLz - P.aLz) * w; P.eL += (c.eL - P.eL) * w;
    P.hz += c.hz * w; P.hx += Math.sin(t * 6.5) * .045 * w * (I.mouth ? 1 : .3); P.rx += .04 * w; P.brow += .25 * w * (.5 + .5 * Math.sin(t * 2.3));
  }
  if (I.mouth) P.mouth = Math.abs(Math.sin(t * 11.3) * Math.sin(t * 6.7 + 1)) * .9 + .1;
  if (I.listen && !I.talk) { P.hx += Math.max(0, Math.sin(t * 2.2 + 1)) * .09; } // dinlerken başını sallar
  // ---- sürekli uğraş (meslek) katmanı: süpürme, tepsi, telefon, olta, yem, gitar, bağırarak satış ----
  S.actW = ease(S.actW || 0, I.act && !(S.talkW > .5) ? 1 : 0, 4, dt); if (I.act) S.act = I.act;
  if (S.actW > .01 && S.act) actPose(S.act, t + (S.r % 100) * .1, P, S.actW);
  // ---- tepki katmanı ----
  if (S.react) { const r = S.react; r.t += dt; const u = r.t / r.dur; r.u = u; if (u >= 1) S.react = null; else reactPose(r, u, t, P, env(u, r.kind === 'surprise' || r.kind === 'stumble' ? .08 : .15)); }
  return P;
}
const mix = (P, k, v, w) => { P[k] += (v - P[k]) * w; };
function actPose(k, t, P, w) {
  switch (k) {
    case 'sweep': { const s = Math.sin(t * 2.6); P.rx += .2 * w; P.ry += s * .25 * w; mix(P, 'aRx', -.75, w); mix(P, 'aRz', -.15 + s * .2, w); mix(P, 'eR', .5, w); mix(P, 'aLx', -1.0, w); mix(P, 'aLz', -.25 + s * .15, w); mix(P, 'eL', .9, w); P.hx += .25 * w; break; }
    case 'tray': mix(P, 'aRx', -.85, w); mix(P, 'aRz', .1, w); mix(P, 'eR', 1.45, w); break; // tepsi/çay taşır
    case 'phone': mix(P, 'aRx', -1.05, w); mix(P, 'aRz', -.28, w); mix(P, 'eR', 1.75, w); mix(P, 'aLx', -.95, w); mix(P, 'aLz', -.3, w); mix(P, 'eL', 1.7, w); P.hx += .4 * w; P.hy *= 1 - w * .7; if (Math.sin(t * .7) > .93) P.brow += .6 * w; break;
    case 'fish': { const j = Math.max(0, Math.sin(t * .9)) * .05; mix(P, 'aRx', -1.0 - j, w); mix(P, 'aRz', -.1, w); mix(P, 'eR', .9, w); mix(P, 'aLx', -.85, w); mix(P, 'aLz', -.2, w); mix(P, 'eL', 1.1, w); P.hx += .12 * w; break; }
    case 'feed': { const k = Math.max(0, Math.sin(t * 3.2)); P.rx += .3 * w; P.hx += .35 * w; mix(P, 'aRx', -.5 - k * .45, w); mix(P, 'aRz', .15, w); mix(P, 'eR', .4 + k * .2, w); mix(P, 'aLx', -.65, w); mix(P, 'eL', 1.4, w); break; }
    case 'guitar': { const k = Math.sin(t * 9); mix(P, 'aRx', -.75, w); mix(P, 'aRz', -.35 + k * .12, w); mix(P, 'eR', 1.55, w); mix(P, 'aLx', -.95, w); mix(P, 'aLz', .5, w); mix(P, 'eL', 1.1, w); P.hz += Math.sin(t * 1.5) * .12 * w; P.hx += .1 * w; P.y += Math.abs(Math.sin(t * 3)) * .015 * w; break; }
    case 'call': { const c = Math.max(0, Math.sin(t * .8)), k = sstep(.55, .85, c) * w; mix(P, 'aRx', -1.5, k); mix(P, 'aRz', -.35, k); mix(P, 'eR', 2.3, k); P.hx -= .25 * k; P.rx -= .08 * k; P.mouth = Math.max(P.mouth, .85 * k); P.brow += .6 * k; break; } // eli ağızda "Gevreeek!"
    case 'back': mix(P, 'aLx', .4, w); mix(P, 'aRx', .4, w); mix(P, 'aLz', -.04, w); mix(P, 'aRz', -.04, w); mix(P, 'eL', .3, w); mix(P, 'eR', .3, w); break;
  }
}
function reactPose(r, u, t, P, w) {
  switch (r.kind) {
    case 'wave': mix(P, 'aRx', -2.75, w); mix(P, 'aRz', .45 + Math.sin(t * 12) * .32, w); mix(P, 'eR', .5 + Math.sin(t * 12) * .35, w); P.hz += .12 * w; P.brow += .5 * w; P.mouth = Math.max(P.mouth, .5 * w); break;
    case 'surprise': { const j = Math.sin(Math.min(1, u * 3) * Math.PI); P.y += .12 * j; P.rx += -.22 * w; mix(P, 'aRx', -2.0, w); mix(P, 'aLx', -2.0, w); mix(P, 'aRz', .7, w); mix(P, 'aLz', .7, w); mix(P, 'eR', 1.0, w); mix(P, 'eL', 1.0, w); P.hx += -.15 * w; P.eye = 1 + .45 * w; P.brow += 1 * w; P.mouth = Math.max(P.mouth, .9 * w); P.sq += .06 * j; break; }
    case 'stumble': { P.rx += .35 * w; P.y -= .06 * w; mix(P, 'aRx', -1.2, w); mix(P, 'aLx', -1.4, w); mix(P, 'aRz', .6, w); mix(P, 'aLz', .6, w); P.eye = 1 + .3 * w; P.brow += .8 * w; break; }
    case 'point': mix(P, 'aRx', -1.55, w); mix(P, 'aRz', .12, w); mix(P, 'eR', .05, w); P.ry += r.yaw * .35 * w; P.hy += r.yaw * .5 * w; P.hx += -.05 * w; break;
    case 'shrug': { const k = Math.sin(Math.min(1, u * 2.2) * Math.PI * .5); mix(P, 'aRx', -.35, w); mix(P, 'aLx', -.35, w); mix(P, 'aRz', .35, w * k); mix(P, 'aLz', .35, w * k); mix(P, 'eR', 1.5, w); mix(P, 'eL', 1.5, w); P.hz += .18 * w; P.y += .03 * w * k; P.brow += .9 * w; break; }
    case 'nod': P.hx += Math.sin(u * TAU * 2.5) * .18 * w; break;
    case 'shake': P.hy += Math.sin(u * TAU * 3) * .3 * w; P.brow -= .5 * w; break;
    case 'cheer': { const j = Math.abs(Math.sin(u * TAU * 1.5)); mix(P, 'aRx', -2.9, w); mix(P, 'aLx', -2.9, w); mix(P, 'aRz', .35, w); mix(P, 'aLz', .35, w); mix(P, 'eR', .3, w); mix(P, 'eL', .3, w); P.y += .18 * j * w; P.sq += .08 * j * w; P.mouth = Math.max(P.mouth, .8 * w); P.brow += .7 * w; break; }
    case 'think': mix(P, 'aRx', -1.15, w); mix(P, 'aRz', -.25, w); mix(P, 'eR', 2.2, w); mix(P, 'aLx', -.6, w); mix(P, 'aLz', -.2, w); mix(P, 'eL', 1.7, w); P.hz += .12 * w; P.hx += -.12 * w; P.hy += .25 * w; P.brow -= .4 * w; break;
    case 'laugh': { const j = Math.abs(Math.sin(t * 14)); P.y += .03 * j * w; P.hx += (-.25 + .08 * j) * w; P.rx += -.08 * w; mix(P, 'aRx', -.5, w); mix(P, 'aRz', -.1, w); mix(P, 'eR', 1.6, w); P.mouth = Math.max(P.mouth, (.5 + .5 * j) * w); P.brow += .5 * w; P.eye = 1 - .5 * w; break; }
    case 'stretch': { const k = Math.sin(Math.min(1, u * 1.4) * Math.PI); mix(P, 'aRx', -2.95, w * k); mix(P, 'aLx', -2.95, w * k); mix(P, 'aRz', .25, w); mix(P, 'aLz', .25, w); mix(P, 'eR', .1, w); mix(P, 'eL', .1, w); P.rx += -.15 * w * k; P.hx += -.25 * w * k; P.sq += .05 * k * w; P.eye = 1 - .7 * w * k; P.mouth = Math.max(P.mouth, .8 * w * k); break; }
    case 'watch': mix(P, 'aLx', -1.25, w); mix(P, 'aLz', -.35, w); mix(P, 'eL', 1.5, w); P.hx += .35 * w; P.hy += .25 * w; break;
    case 'scratch': mix(P, 'aRx', -2.7, w); mix(P, 'aRz', -.05, w); mix(P, 'eR', 2.0 + Math.sin(t * 22) * .2, w); P.hz += -.15 * w; P.hx += .06 * w; P.brow -= .3 * w; break;
    case 'phone': mix(P, 'aRx', -1.05, w); mix(P, 'aRz', -.28, w); mix(P, 'eR', 1.75, w); mix(P, 'aLx', -.95, w); mix(P, 'aLz', -.3, w); mix(P, 'eL', 1.7, w); P.hx += .45 * w; P.hy *= 1 - w * .8; break;
    case 'tap': { P.lRx += -.12 * w; P.kR += (.1 + Math.max(0, Math.sin(t * 13)) * .25) * w; P.rz += .03 * w; break; }
    case 'lookback': P.hy += Math.sin(Math.min(1, u * 1.3) * Math.PI) * 1.1 * w; P.ry += Math.sin(Math.min(1, u * 1.3) * Math.PI) * .25 * w; break;
    case 'sip': { const k = Math.sin(Math.min(1, u * 1.25) * Math.PI); mix(P, 'aRx', -1.35, k * w); mix(P, 'aRz', -.28, k * w); mix(P, 'eR', 2.25, k * w); P.hx += -.12 * k * w; P.eye = 1 - .35 * k * w; break; }
    case 'feed': { const k = Math.max(0, Math.sin(t * 4.5)); P.rx += .22 * w; P.hx += .3 * w; mix(P, 'aRx', -.55 - k * .55, w); mix(P, 'aRz', .18, w); mix(P, 'eR', .45 + k * .3, w); mix(P, 'aLx', -.7, w); mix(P, 'aLz', -.15, w); mix(P, 'eL', 1.5, w); break; } // güvercine yem atar (avuçtan)
    case 'toast': mix(P, 'aRx', -2.2, w); mix(P, 'aRz', .1, w); mix(P, 'eR', .6, w); P.mouth = Math.max(P.mouth, .7 * w); P.brow += .5 * w; break;
  }
}

// ---------- Group rig'e uygula ----------
// rig: { G, body, head?, armL, armR, legL, legR, elbowL?, elbowR?, kneeL?, kneeR?, face?: {eyeL, eyeR, browL, browR, mouth}, eyes? [..], mouth? }
export function applyRig(rig, P, o = {}) {
  let r = rig._rest; if (!r) r = rig._rest = { by: rig.body.position.y, bx: rig.body.position.x, hx: rig.head ? rig.head.rotation.x : 0, aLz: rig.armL ? rig.armL.rotation.z : 0, aRz: rig.armR ? rig.armR.rotation.z : 0, bz: rig.body.position.z, hip: rig.legL ? rig.legL.position.y : .72 };
  const b = rig.body;
  // eğilme/yalpa kalçadan döner (bacaklar yere dik kalır)
  const hy = r.hip, srx = Math.sin(P.rx), srz = Math.sin(P.rz);
  b.position.set(r.bx + P.x + hy * srz, r.by + P.y + hy * (2 - Math.cos(P.rx) - Math.cos(P.rz)), r.bz - hy * srx);
  b.rotation.set(P.rx, P.ry, P.rz, 'YXZ');
  if (!o.noSquash) { const s = P.sq, w = 1 / Math.sqrt(Math.max(.5, s)); b.scale.set(w, s, w); }
  if (rig.head) rig.head.rotation.set(r.hx + P.hx, P.hy, P.hz, 'YXZ');
  if (rig.armL) { rig.armL.rotation.x = P.aLx; rig.armL.rotation.z = -P.aLz; }
  if (rig.armR) { rig.armR.rotation.x = P.aRx; rig.armR.rotation.z = P.aRz; }
  if (rig.elbowL) rig.elbowL.rotation.x = -P.eL; else if (rig.armL) rig.armL.rotation.x -= Math.min(.6, P.eL * .3); // dirseksiz rig: el yaklaşık aynı yere
  if (rig.elbowR) rig.elbowR.rotation.x = -P.eR; else if (rig.armR) rig.armR.rotation.x -= Math.min(.6, P.eR * .3);
  if (rig.legL) { rig.legL.rotation.x = P.lLx - P.rx; rig.legL.rotation.z = -P.lLz - P.rz; }
  if (rig.legR) { rig.legR.rotation.x = P.lRx - P.rx; rig.legR.rotation.z = P.lRz - P.rz; }
  if (rig.kneeL) rig.kneeL.rotation.x = P.kL; if (rig.kneeR) rig.kneeR.rotation.x = P.kR;
  const f = rig.face || rig; const eyes = f.eyes || (f.eyeL ? [f.eyeL, f.eyeR] : null);
  if (eyes) { const ey = Math.max(.08, (1 - P.blink) * P.eye); for (const e of eyes) if (e) { e.scale.y = ey; const ex = P.eye > 1 ? P.eye : 1; e.scale.x = ex; } }
  if (f.mouth) { f.mouth.scale.y = .35 + P.mouth * 1.4; f.mouth.scale.x = 1 - P.mouth * .25; }
  const brows = f.brows || (f.browL ? [f.browL, f.browR] : null);
  if (brows) { if (!f._browY) f._browY = brows.map(x => x ? x.position.y : 0); brows.forEach((x, i) => { if (!x) return; x.position.y = f._browY[i] + Math.max(-.5, Math.min(1, P.brow)) * .03; x.rotation.z = (i ? -1 : 1) * Math.max(-.5, Math.min(1, P.brow)) * -.12; }); }
}

// ---------- kim konuşuyor? (loop.js her kare SPK'yı doldurur) ----------
export const SPK = { cur: null, k: 0, t0: 0 };
const _at = { x: 0, z: 0 };
export function speakerPos() { let a = SPK.cur && SPK.cur[2]; if (typeof a === 'function') a = a(); if (!a) return null; _at.x = a.x; _at.z = a.z; return _at; }
// rig (x,z)'deki karakter şu an konuşuyor mu; ağız oynasın mı
export function talkingAt(x, z, r = 1.6) { const a = speakerPos(); if (!a) return 0; if (Math.hypot(a.x - x, a.z - z) > r) return 0; return mouthOn() ? 2 : 1; }
export function mouthOn() { if (!SPK.cur) return false; const L = SPK.cur[1].length, el = (performance.now() - SPK.t0) / 1000; return el < Math.max(L / 45, L * .062) + .2; }
export function heroSpeaking() { return !!SPK.cur && (SPK.cur[0] === 'Sen' || SPK.cur[0] === 'Ben'); }
