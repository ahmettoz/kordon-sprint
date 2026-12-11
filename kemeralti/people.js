// Kemeraltı karakterleri: tek ortak yapıcı. Her kişi = 1 SkinnedMesh (vertex renkli toon) + 1 mürekkep kabuğu
// (aynı iskelet) → kişi başı 2 çizim çağrısı. Yüz (göz, kaş, ağız, burun, yanak), saç/şapka, kıyafet ve eşyalar tek parça.
// Rig sözleşmesi (anim.js ile): G (ayak hizası, +z'ye bakar), body, head (boyun pivotu), armL/armR (omuz), elbowL/elbowR,
// legL/legR (kalça), kneeL/kneeR, handL/handR, face {eyeL, eyeR, browL, browR, mouth}. L = -x tarafı.
// Ağız: scale.y .35 = kapalı gülümseme (dinlenme), 1.75 = açık. Göz: scale.y → 0.1 kırpma.
import * as THREE from '../js/three.module.min.js';
import { GFX } from './gfx.js';
import { attachPSX, PSX_OK } from './psx.js';
export const HEAD_K = .76;
import { mergeGeometries } from '../js/BufferGeometryUtils.js';

// k.js kurulurken verilir (döngüsel import olmasın diye)
const ENV = { ink: null, grad: null, mat: null };
export function setPeopleEnv(ink, grad, q) { ENV.ink = ink; ENV.grad = grad; if (q) ENV.q = q; }
// çözünürlük: telefonda daha az üçgen (q < 1 → segment sayıları düşer); kahraman q:1 ile kurulur
let QS = 1; const SG = (n, m = 3) => Math.max(m, Math.round(n * QS));
// uzaktaki kişiler çizilmez (kalabalık instanced olduğu için uzakta yine insan görünür)
const ALL = []; let cullT = 0;
export function peopleCull(cam, dt, far = 100) {
  if ((cullT -= dt) > 0) return; cullT = .25; const f2 = far * far;
  for (let i = ALL.length - 1; i >= 0; i--) { const r = ALL[i]; if (r.keep) continue; const e = r.G.matrixWorld.elements, dx = e[12] - cam.x, dz = e[14] - cam.z, v = dx * dx + dz * dz < f2; if (r.mesh.visible !== v) r.mesh.visible = r.hull.visible = v; }
}
function personMat() { if (!ENV.mat) ENV.mat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: ENV.grad }); return ENV.mat; }

// ---------- paletler (Ege pastel + doğal tonlar) ----------
export const SKIN = [0xf3d5b8, 0xf0c9a5, 0xe3b48c, 0xd2a27a, 0xb98462, 0x8d5f45];
export const HAIRC = [0x2a2420, 0x3a2c25, 0x5a4a3e, 0x8a6a4f, 0x1b1d21, 0xa0522d, 0xbdbdbd, 0xe8e2d6];
const _c = new THREE.Color(), _d = new THREE.Color();
const mix = (a, b, t) => _d.setHex(a).lerp(_c.setHex(b), t).getHex();
const PI = Math.PI;

// ---------- iskelet (dinlenme pozu, gövde uzayında mutlak konumlar) ----------
const BONES = [
  ['body', -1, 0, 0, 0], ['head', 0, 0, 1.36, 0],
  ['armL', 0, -.4, 1.3, 0], ['elbowL', 2, -.4, 1.05, 0], ['armR', 0, .4, 1.3, 0], ['elbowR', 4, .4, 1.05, 0],
  ['legL', 0, -.13, .72, 0], ['kneeL', 6, -.13, .39, 0], ['legR', 0, .13, .72, 0], ['kneeR', 8, .13, .39, 0],
  ['eyeL', 1, -.112, 1.67, .265], ['eyeR', 1, .112, 1.67, .265], ['mouth', 1, 0, 1.548, .27],
  ['browL', 1, -.112, 1.775, .26], ['browR', 1, .112, 1.775, .26], ['handL', 3, -.4, .81, 0], ['handR', 5, .4, .81, 0],
];
const BI = {}; BONES.forEach((b, i) => BI[b[0]] = i);
const HC = new THREE.Vector3(0, 1.67, 0), HR = .31, HS = [1, .96, .94]; // kafa merkezi, yarıçap, ölçek

// ---------- ilkel parçalar ----------
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
function place(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  tmpE.set(rx, ry, rz); tmpQ.setFromEuler(tmpE); tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz)); geo.applyMatrix4(tmpM); return geo;
}
const sph = (r, w = 12, h = 9, ps = 0, pl = PI * 2, ts = 0, tl = PI) => new THREE.SphereGeometry(r, SG(w, 4), SG(h, 3), ps, pl, ts, tl);
const cap = (r, l, cs = 4, rs = 10) => new THREE.CapsuleGeometry(r, l, SG(cs, 2), SG(rs, 5));
const cyl = (rt, rb, h, s = 12, open = false, ts = 0, tl = PI * 2) => new THREE.CylinderGeometry(rt, rb, h, SG(s, Math.min(s, 6)), 1, open, ts, tl);
const tor = (r, t, rs = 6, ts = 16, arc = PI * 2) => new THREE.TorusGeometry(r, t, SG(rs, 3), SG(ts, Math.min(ts, 6)), arc);
const boxg = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const circ = (r, s = 12, ts = 0, tl = PI * 2) => new THREE.CircleGeometry(r, SG(s, 6), ts, tl);
// kafa yüzeyine yapışık konum (yüz parçaları için)
function onHead(x, y, lift = 0) { const ny = (y - HC.y) / HS[1], k = HR * HR - x * x - ny * ny; return Math.sqrt(Math.max(.001, k)) * HS[2] + lift; }

// liste: {geo, col (hex | fn(x,y,z)), bone, ink, tag}
function P(L, geo, col, bone, o = {}) { L.push({ geo, col, bone: BI[bone], ink: o.ink !== false, only: o.only || null, tag: o.tag || null, slot: o.slot || 0 }); return geo; }

// ---------- gövde profilleri (Lathe: [yarıçap, y]) ----------
function torsoProfile(build, top) {
  const W = { avg: 1, slim: .92, stocky: 1.12, belly: 1.08, old: 1.02, kid: 1 }[build] || 1;
  const belly = build === 'belly' ? .07 : build === 'stocky' ? .03 : 0, fem = build === 'slim';
  const p = [];
  const low = top === 'dress' ? .42 : top === 'coat' ? .5 : .6;
  p.push([0, low]);
  if (top === 'dress') p.push([.37, low + .01], [.385, low + .04], [.34, .6], [.285, .76]);
  else if (top === 'coat') p.push([.33, low + .01], [.345, low + .04], [.33, .64], [.3, .76]);
  else p.push([.25, low + .01], [.29, .65], [.3, .72], [.29, .8]);
  p.push([fem ? .255 : .285, .88], [.29 + belly, .97], [.3 + belly * .7, 1.06], [.315, 1.15], [.315, 1.22], [.3, 1.28], [.25, 1.34], [.15, 1.39], [0, 1.405]);
  return p.map(([r, y], i) => new THREE.Vector2(i === 0 || i === p.length - 1 ? 0 : r * W, y));
}

// ---------- saç ve şapkalar ----------
function hairParts(L, s) {
  const hc = s.hair, st = s.hairStyle, x0 = HC.x, y0 = HC.y, z0 = HC.z;
  const cap0 = (r, tl, rx = 0, col = hc, tag = 'hair') => P(L, place(sph(r, 20, 10, 0, PI * 2, 0, tl), x0, y0, z0, rx, 0, 0, HS[0], HS[1], HS[2]), col, 'head', { tag });
  const back = (r, tl, col = hc) => P(L, place(sph(r, 18, 10, PI, PI, 0, tl), x0, y0, z0, 0, 0, 0, HS[0], HS[1], HS[2]), col, 'head', { tag: 'hair' });
  if (s.hat && s.hat !== 'scarf' && s.hat !== 'hood') { // şapka altı: sadece ense + favoriler
    if (st !== 'bald') P(L, place(sph(HR + .014, 18, 8, PI, PI, 1.0, 1.0), x0, y0, z0, 0, 0, 0, HS[0], HS[1], HS[2]), hc, 'head', { tag: 'hair' });
    for (const e of [-1, 1]) P(L, place(sph(.06, 8, 6), e * .275, y0 - .01, .1, 0, 0, 0, .45, 1.2, .7), hc, 'head', { tag: 'hair', ink: false }); // favori (çizgisiz: kulaklık gibi durmasın)
    if (st === 'pony' || st === 'long') { P(L, place(sph(.1, 10, 8), 0, y0 + .02, -.33), hc, 'head', { tag: 'hair' }); P(L, place(cap(.085, .28), 0, y0 - .18, -.38, .25), hc, 'head', { tag: 'hair' }); }
    return;
  }
  if (st === 'short' || st === 'side' || st === 'pony' || st === 'bun' || st === 'long') {
    cap0(HR + .018, 1.12, -.2); back(HR + .014, 2.0);
    // kâkül / yan ayırma
    if (st === 'side') P(L, place(sph(.17, 12, 8), .06, y0 + .2, .19, .3, 0, -.35, 1.45, .42, .75), hc, 'head', { tag: 'hair' });
    else P(L, place(sph(.16, 12, 8), 0, y0 + .2, .2, .35, 0, 0, 1.5, .4, .7), hc, 'head', { tag: 'hair' });
    for (const e of [-1, 1]) P(L, place(sph(.06, 8, 6), e * .275, y0 + .02, .1, 0, 0, 0, .45, 1.2, .7), hc, 'head', { tag: 'hair', ink: false }); // favori
  }
  if (st === 'long') { P(L, place(sph(.3, 14, 10, PI, PI, 0, PI), 0, y0 - .2, -.04, 0, 0, 0, 1.08, 1.25, .75), hc, 'head', { tag: 'hair' }); for (const e of [-1, 1]) P(L, place(cap(.085, .32), e * .27, y0 - .2, .06), hc, 'head', { tag: 'hair' }); }
  if (st === 'pony') { P(L, place(sph(.1, 10, 8), 0, y0 + .06, -.33), hc, 'head', { tag: 'hair' }); P(L, place(cap(.085, .28), 0, y0 - .14, -.38, .25), hc, 'head', { tag: 'hair' }); }
  if (st === 'bun') P(L, place(sph(.135, 12, 9), 0, y0 + .26, -.14), hc, 'head', { tag: 'hair' });
  if (st === 'curly') { cap0(HR + .01, 1.25, -.15); back(HR + .01, 1.9); for (let k = 0; k < 13; k++) { const a = k / 13 * PI * 2, rr = k % 2 ? .2 : .14; P(L, place(sph(.1, 8, 6), Math.cos(a) * rr * 1.2, y0 + .24 + (k % 3) * .02, Math.sin(a) * rr - .02), hc, 'head', { tag: 'hair' }); } }
  if (st === 'bald') { P(L, place(sph(HR + .016, 18, 6, PI * .5 + 1.15, PI * 2 - 2.3, 1.42, .62), x0, y0, z0, 0, 0, 0, HS[0], HS[1], HS[2]), hc, 'head', { tag: 'hair' }); } // kulak hizası + ense (yüzün önüne gelmez)
  if (st === 'buzz') { cap0(HR + .008, 1.15, -.1); back(HR + .008, 1.9); }
}
function hatParts(L, s) {
  const h = s.hat, c = s.hatC, c2 = s.hatC2 || 0x2a2420, y0 = HC.y;
  if (!h) return;
  const shell = (r, tl, rx, col = c, tag = 'hat') => P(L, place(sph(r, 20, 10, 0, PI * 2, 0, tl), 0, y0, 0, rx, 0, 0, HS[0], HS[1], HS[2]), col, 'head', { tag });
  if (h === 'cap') { shell(HR + .03, 1.3, -.12); P(L, place(cyl(.2, .2, .03, 16, false, -PI / 2, PI), 0, y0 + .16, .25, .28, 0, 0, 1, 1, 1.25), c, 'head', { tag: 'hat' }); P(L, place(sph(.035, 6, 5), 0, y0 + .32, -.01), c2, 'head', { tag: 'hat2' }); }
  if (h === 'flat') { P(L, place(cyl(.31, .34, .1, 20), 0, y0 + .24, .03, .18, 0, 0, 1, 1, 1.05), c, 'head', { tag: 'hat' }); shell(HR + .02, .95, -.05); P(L, place(cyl(.2, .2, .025, 14, false, -PI / 2, PI), 0, y0 + .19, .29, .25), c, 'head', { tag: 'hat' }); }
  if (h === 'beanie') { shell(HR + .035, 1.4, -.05); P(L, place(tor(.315, .05, 6, 22), 0, y0 + .08, -.01, PI / 2 - .08, 0, 0, 1, .96, 1), c2, 'head', { tag: 'hat2' }); P(L, place(sph(.06, 8, 6), 0, y0 + .33, -.02), c, 'head', { tag: 'hat' }); }
  if (h === 'captain') { P(L, place(cyl(.36, .3, .16, 20), 0, y0 + .29, 0, .05), c, 'head', { tag: 'hat' }); P(L, place(cyl(.305, .305, .05, 20), 0, y0 + .2, 0, .05), c2, 'head', { tag: 'hat2' }); P(L, place(cyl(.2, .2, .025, 14, false, -PI / 2, PI), 0, y0 + .17, .27, .3), 0x1b1d21, 'head', { tag: 'hat2' }); P(L, place(sph(.045, 8, 6), 0, y0 + .25, .33, 0, 0, 0, 1, 1, .4), 0xe9c46a, 'head', { tag: 'badge', ink: false }); }
  if (h === 'guard') { P(L, place(cyl(.34, .3, .14, 20), 0, y0 + .27, .02, .1), c, 'head', { tag: 'hat' }); P(L, place(cyl(.16, .16, .025, 14, false, -PI / 2, PI), 0, y0 + .17, .27, .3), 0x1b1d21, 'head', { tag: 'hat2' }); P(L, place(sph(.05, 8, 6), 0, y0 + .28, .34, .1, 0, 0, 1, 1.2, .4), 0xe9c46a, 'head', { tag: 'badge', ink: false }); }
  if (h === 'hard') { shell(HR + .045, 1.45, -.06); P(L, place(cyl(.37, .37, .022, 20), 0, y0 + .14, .03, -.06, 0, 0, 1, 1, 1.08), c, 'head', { tag: 'hat' }); P(L, place(boxg(.07, .05, .5), 0, y0 + .33, 0, -.06), c, 'head', { tag: 'hat' }); }
  if (h === 'bucket') { shell(HR + .03, 1.2, -.05); P(L, place(cyl(.3, .42, .07, 20, true), 0, y0 + .12, 0, -.05), c, 'head', { tag: 'hat' }); }
  if (h === 'scarf' || h === 'hood') { // başörtüsü / kapüşon: yüz açık kalır
    const r = HR + (h === 'hood' ? .06 : .03), op = h === 'hood' ? 1.05 : .95;
    P(L, place(sph(r, 20, 12, PI / 2 + op, PI * 2 - op * 2, 0, 2.35), 0, y0, h === 'hood' ? -.02 : 0, h === 'hood' ? -.12 : 0, 0, 0, HS[0], HS[1] * 1.02, HS[2]), c, 'head', { tag: 'hat' });
    P(L, place(sph(r, 20, 8, 0, PI * 2, 0, .9), 0, y0, h === 'hood' ? -.02 : 0, h === 'hood' ? -.12 : 0, 0, 0, HS[0], HS[1] * 1.02, HS[2]), c, 'head', { tag: 'hat' });
    P(L, place(cyl(.2, .27, .2, 16), 0, 1.36, -.01), c, 'head', { tag: 'hat' }); // boyun örtüsü
    if (h === 'hood') for (const e of [-1, 1]) P(L, place(cyl(.008, .008, .26, 4), e * .08, 1.2, .29, .1), 0xe8e2d6, 'body', { tag: 'hat2', ink: false });
  }
}

// ---------- yüz ----------
function faceParts(L, s) {
  const skin = s.skin, y0 = HC.y, eyeK = { big: 1.15, normal: 1, small: .82, sleepy: .9 }[s.eyes || 'normal'];
  P(L, place(sph(HR, 22, 16), HC.x, HC.y, HC.z, 0, 0, 0, HS[0], HS[1], HS[2]), skin, 'head', { tag: 'skin' });
  P(L, place(cyl(.105, .12, .16, 12), 0, 1.38, -.01), mix(skin, 0x000000, .08), 'head', { tag: 'skin' }); // boyun
  for (const e of [-1, 1]) P(L, place(sph(.072, 10, 8), e * .302, y0 - .01, -.01, 0, 0, 0, .45, 1, .75), skin, 'head', { tag: 'skin' }); // kulak
  // gözler: koyu oval + parlama
  const ek = eyeK, ec = s.eyeC || 0x2a2018;
  for (const [e, b] of [[-1, 'eyeL'], [1, 'eyeR']]) {
    const ex = e * .112, ey = 1.67, ez = onHead(ex, ey) - .012;
    if (s.eyes === 'sleepy') P(L, place(cap(.016, .07, 2, 6), ex, ey - .005, ez + .01, 0, 0, PI / 2 + e * .08), ec, b, { ink: false });
    else { P(L, place(sph(.052 * ek, 10, 8), ex, ey, ez, 0, 0, 0, .8, 1.18, .5), ec, b, { ink: false }); P(L, place(sph(.017 * ek, 6, 5), ex + .018, ey + .028 * ek, ez + .024), 0xffffff, b, { ink: false }); }
  }
  // kaşlar
  const bt = { thin: .014, thick: .024, bushy: .03 }[s.brow || 'thin'], bc = s.browC !== undefined ? s.browC : s.hair;
  for (const [e, b] of [[-1, 'browL'], [1, 'browR']]) { const bx = e * .112, by = 1.775 + (s.browY || 0); P(L, place(cap(bt, s.brow === 'bushy' ? .07 : .062, 2, 6), bx, by, onHead(bx, by) - .004, -.25, e * .2, PI / 2 + e * (s.browTilt || .08)), bc, b, { ink: false }); }
  // burun, yanaklar, ağız
  const nr = s.nose || .045; P(L, place(sph(nr, 10, 8), 0, 1.615, onHead(0, 1.615) - nr * .3, 0, 0, 0, 1, .88, .9), mix(skin, 0xc0603f, .12), 'head', { tag: 'skin', ink: false });
  if (!s.noBlush) for (const e of [-1, 1]) P(L, place(circ(.042, 12), e * .178, 1.595, onHead(e * .178, 1.595) + .004, -.1, e * .62, 0, 1, .72, 1), mix(skin, 0xff7f86, .38), 'head', { ink: false });
  const fc = s.facialC !== undefined ? s.facialC : s.hair, f = s.facial, bearded = f === 'beard' || f === 'mask';
  P(L, place(circ(.056, 12, PI, PI), 0, 1.552, onHead(0, 1.552) + (bearded ? .03 : .003), -.42, 0, 0, 1, 1, 1), 0x6b2f2a, 'mouth', { ink: false }); // dinlenmede scale.y .35 (anim.js ile aynı)
  // sakal / bıyık / maske (çene hattından aşağı; yüzü kapatmaz)
  if (f === 'beard' || f === 'mask') { const mc = f === 'mask' ? s.maskC || 0x2a2d33 : fc, t0 = f === 'mask' ? .54 : .6;
    P(L, place(sph(HR + .022, 18, 8, PI * .08, PI * .84, PI * t0, PI * (1 - t0)), 0, y0, 0, 0, 0, 0, HS[0], HS[1], HS[2] * 1.04), mc, 'head', { tag: 'beard', ink: false });
    P(L, place(sph(.14, 12, 8), 0, 1.46, .17, 0, 0, 0, 1.2, .85, .85), mc, 'head', { tag: 'beard' }); }
  if (f === 'goatee') P(L, place(sph(.06, 8, 6), 0, 1.465, onHead(0, 1.465) - .005, 0, 0, 0, 1.1, 1.25, .7), fc, 'head', { tag: 'beard' });
  if (f === 'stubble') P(L, place(sph(HR + .004, 18, 8, PI * .12, PI * .76, PI * .6, PI * .4), 0, y0, 0, 0, 0, 0, HS[0], HS[1], HS[2]), mix(s.skin, fc, .35), 'head', { ink: false });
  if (f === 'stache' || f === 'bigstache' || f === 'beard') { const k = f === 'bigstache' ? 1.3 : 1, lift = f === 'beard' ? .012 : 0; for (const e of [-1, 1]) P(L, place(sph(.052 * k, 10, 7), e * .048 * k, 1.585, onHead(e * .04, 1.585) - .006 + lift, 0, 0, e * -.25, 1.55, .62, .7), fc, 'head', { tag: 'beard' }); }
  // gözlük
  if (s.glasses) { const gc = s.glassC || 0x2a2420, z = onHead(.112, 1.67) + .025; for (const e of [-1, 1]) { P(L, place(s.glasses === 'square' ? tor(.068, .011, 4, 4) : tor(.07, .011, 5, 16), e * .112, 1.67, z, 0, 0, s.glasses === 'square' ? PI / 4 : 0), gc, 'head', { ink: false }); P(L, place(cyl(.009, .009, .1, 4), e * .186, 1.68, z - .05, PI / 2, e * -.35), gc, 'head', { ink: false }); } // kısa sap: kafanın içine girer, dışarı taşmaz
    P(L, place(cyl(.009, .009, .07, 4), 0, 1.69, z + .004, 0, 0, PI / 2), gc, 'head', { ink: false });
    if (s.glasses === 'sun') for (const e of [-1, 1]) P(L, place(circ(.066, 14), e * .112, 1.67, z + .002), 0x1b1d21, 'head', { ink: false }); }
}

// ---------- gövde, kollar, bacaklar ----------
// profilin bir y aralığını ayrı parça yap (renk sınırları keskin olsun)
function rAt(prof, y) { for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; if (y >= a.y && y <= b.y) return a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y || 1)); } return 0; }
function slice(prof, y0, y1) { const pts = [new THREE.Vector2(rAt(prof, y0), y0)]; for (const v of prof) if (v.y > y0 + 1e-4 && v.y < y1 - 1e-4) pts.push(v.clone()); pts.push(new THREE.Vector2(rAt(prof, y1), y1)); return new THREE.LatheGeometry(pts, SG(20, 10)); }
function bodyParts(L, s) {
  const top = s.top || 'tee', tc = s.topC, tc2 = s.topC2 !== undefined ? s.topC2 : 0xf6efe2, pc = s.pants, belt = s.belt !== undefined ? s.belt : mix(pc, 0x1b1d21, .5);
  const prof = torsoProfile(s.build || 'avg', top), yb = prof[0].y, yt = prof[prof.length - 1].y, sep = top !== 'dress' && top !== 'coat';
  const lath = (y0, y1, c, tag = 'top') => P(L, place(slice(prof, y0, y1), 0, 0, 0, 0, 0, 0, 1, 1, .78), c, 'body', { tag, ink: false });
  P(L, place(new THREE.LatheGeometry(prof, SG(20, 10)), 0, 0, 0, 0, 0, 0, 1, 1, .78), 0, 'body', { only: 'ink' });
  let y = yb; if (sep) { lath(yb, .745, pc, 'legs'); lath(.745, .785, belt, 'belt'); y = .785; }
  if (s.stripes) { for (let k = 0, yy = .84; yy < 1.3; k++, yy += .075) { lath(y, yy, k % 2 ? tc2 : tc); y = yy; } }
  lath(y, yt, tc);
  // yaka / düğmeler / cep (üst tipine göre)
  if (top === 'shirt' || top === 'polo' || top === 'uniform') { for (const e of [-1, 1]) P(L, place(boxg(.15, .025, .1), e * .075, 1.37, .15, .5, e * .45, e * -.55), top === 'uniform' ? tc : tc2, 'body', { tag: 'collar' }); for (let k = 0; k < 4; k++) P(L, place(sph(.016, 5, 4), 0, 1.25 - k * .11, rAt(prof, 1.25 - k * .11) * .78 + .005), top === 'uniform' ? 0xe9c46a : mix(tc, 0x2a2420, .4), 'body', { ink: false }); }
  if (top === 'uniform') { for (const e of [-1, 1]) P(L, place(boxg(.14, .03, .12), e * .27, 1.33, 0, 0, 0, e * -.35), mix(tc, 0x000000, .3), 'body', { tag: 'top' }); P(L, place(sph(.04, 8, 6), -.13, 1.15, rAt(prof, 1.15) * .78 - .005, 0, 0, 0, 1, 1.2, .4), 0xe9c46a, 'body', { ink: false }); }
  if (top === 'hoodie') { P(L, place(boxg(.3, .14, .05), 0, .92, rAt(prof, .92) * .78 - .005), mix(tc, 0x000000, .12), 'body', { tag: 'top' }); if (s.hat !== 'hood') P(L, place(sph(.27, 14, 8, PI * 1.05, PI * .9, 0, PI * .5), 0, 1.36, -.06, -.5, 0, 0, 1.15, .8, .9), tc, 'body', { tag: 'top' }); }
  if (top === 'coat') { P(L, place(cyl(.19, .23, .16, 14, true), 0, 1.41, 0), tc, 'body', { tag: 'top' }); for (let k = 0; k < 4; k++) P(L, place(sph(.024, 6, 5), .05, 1.18 - k * .16, rAt(prof, 1.18 - k * .16) * .78 + .004), mix(tc, 0x2a2420, .55), 'body', { ink: false }); }
  if (top === 'sweater') P(L, place(tor(.14, .035, 6, 16), 0, 1.385, 0, PI / 2, 0, 0, 1, .78, 1), mix(tc, 0x000000, .12), 'body', { tag: 'top' });
  if (top === 'dress') P(L, place(tor(.25, .02, 4, 20), 0, .8, 0, PI / 2, 0, 0, 1.05, .8, 1), tc2, 'body', { tag: 'top', ink: false });
  // üstlük: önlük / yelek / fosforlu yelek / ceket
  const oc = s.overC;
  if (s.over === 'apron') { P(L, place(cyl(.335, .34, .72, 16, true, -1.05, 2.1), 0, .76, 0, 0, 0, 0, 1, 1, .8), oc || 0xf6efe2, 'body', { tag: 'over' }); P(L, place(boxg(.24, .2, .03), 0, 1.2, rAt(prof, 1.2) * .78 + .01), oc || 0xf6efe2, 'body', { tag: 'over' }); for (const e of [-1, 1]) P(L, place(cyl(.012, .012, .3, 4), e * .12, 1.36, .12, -.7, 0, e * .3), oc || 0xf6efe2, 'body', { tag: 'over', ink: false }); }
  if (s.over === 'vest' || s.over === 'hivis' || s.over === 'jacket') {
    const gap = s.over === 'jacket' ? .5 : .62, y1 = s.over === 'jacket' ? .66 : .78;
    P(L, place(cyl(.325, .3, 1.34 - y1, 18, true, gap, PI * 2 - gap * 2), 0, (1.34 + y1) / 2, 0, 0, 0, 0, 1, 1, .8), oc, 'body', { tag: 'over' });
    if (s.over === 'hivis') for (const yy of [.92, 1.12]) P(L, place(cyl(.331, .325, .045, 18, true, gap, PI * 2 - gap * 2), 0, yy, 0, 0, 0, 0, 1, 1, .8), 0xe8eef2, 'body', { tag: 'over2', ink: false });
    if (s.over === 'jacket') for (const e of [-1, 1]) P(L, place(boxg(.1, .3, .03), e * .12, 1.24, .2, -.3, e * .5, 0), oc, 'body', { tag: 'over' });
  }
  // kollar: üst kol + ön kol + el (kısa kolda kol ağzı ayrı parça → keskin sınır)
  const sleeve = s.sleeves || (top === 'tee' || top === 'polo' || top === 'dress' || top === 'tank' ? 'short' : 'long');
  const armC = s.over === 'jacket' ? oc : top === 'tank' ? s.skin : tc;
  for (const [e, a, el, hb] of [[-1, 'armL', 'elbowL', 'handL'], [1, 'armR', 'elbowR', 'handR']]) {
    const x = e * .4;
    P(L, place(cap(.088, .2), x, 1.2, 0), sleeve === 'short' ? s.skin : armC, a, { tag: sleeve === 'short' ? 'skin' : 'top' });
    if (sleeve === 'short') P(L, place(cap(.104, .07), x, 1.27, 0), armC, a, { tag: 'top' });
    P(L, place(cap(.08, .14), x, .96, 0), sleeve === 'long' ? armC : s.skin, el, { tag: sleeve === 'long' ? 'top' : 'skin' });
    if (sleeve === 'rolled') P(L, place(tor(.083, .028, 5, 12), x, 1.03, 0, PI / 2), armC, el, { tag: 'top' });
    if (top === 'coat' || s.over === 'jacket') P(L, place(tor(.082, .022, 5, 12), x, .89, 0, PI / 2), armC, el, { tag: 'top' });
    P(L, place(sph(.088, 10, 8), x, .81, .01, 0, 0, 0, .85, 1.05, .82), s.skin, hb, { tag: 'skin' });
  }
  // bacaklar
  const shoeC = s.shoeC !== undefined ? s.shoeC : 0x2a2420, legs = s.legs || (top === 'dress' ? 'bare' : 'pants');
  for (const [e, lg, kn] of [[-1, 'legL', 'kneeL'], [1, 'legR', 'kneeR']]) {
    const x = e * .13, legC = legs === 'bare' ? s.skin : pc;
    P(L, place(cap(.11, .18), x, .57, 0), legC, lg, { tag: 'legs' });
    P(L, place(cap(.1, .17), x, .26, 0), legs === 'shorts' ? s.skin : legC, kn, { tag: 'legs' });
    if (legs === 'shorts') P(L, place(cap(.115, .06), x, .42, 0), pc, kn, { tag: 'legs' });
    if (s.shoes === 'boot') P(L, place(cyl(.118, .122, .3, 12), x, .2, 0), shoeC, kn, { tag: 'shoe' });
    P(L, place(sph(.125, 12, 8), x, .075, .055, 0, 0, 0, .9, .62, 1.38), shoeC, kn, { tag: 'shoe' });
    if (s.shoes === 'sneaker') P(L, place(cyl(.115, .118, .035, 12), x, .02, .055, 0, 0, 0, .92, 1, 1.4), 0xf6efe2, kn, { tag: 'sole', ink: false });
  }
}
function onTorso(prof, y) { for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; if (y >= a.y && y <= b.y) { const t = (y - a.y) / (b.y - a.y || 1); return (a.x + (b.x - a.x) * t) * .78; } } return .25; }

// ---------- eşyalar (çanta, olta, tepsi...) ----------
function propParts(L, s) {
  const b = s.bag, bc = s.bagC || 0xb98a5e;
  if (b === 'cross') { P(L, place(boxg(.36, .3, .13), -.3, .9, .12, 0, .35, 0), bc, 'body', { tag: 'bag' }); P(L, place(boxg(.37, .08, .14), -.3, 1.02, .135, .1, .35, 0), mix(bc, 0x000000, .2), 'body', { tag: 'bag' }); P(L, place(boxg(.06, .78, .03), .02, 1.16, .245, 0, 0, -.72), mix(bc, 0x000000, .25), 'body', { tag: 'bag' }); }
  if (b === 'back') { P(L, place(boxg(.42, .48, .2), 0, 1.03, -.33, 0, 0, 0), bc, 'body', { tag: 'bag' }); P(L, place(sph(.21, 12, 6, 0, PI * 2, 0, PI / 2), 0, 1.27, -.33, 0, 0, 0, 1, .5, .48), bc, 'body', { tag: 'bag' }); P(L, place(boxg(.3, .16, .07), 0, .92, -.45), mix(bc, 0x000000, .15), 'body', { tag: 'bag' }); for (const e of [-1, 1]) P(L, place(boxg(.05, .2, .03), e * .15, 1.27, .23, -.45, 0, 0), mix(bc, 0x000000, .35), 'body', { tag: 'bag', ink: false }); }
  if (b === 'shop') { P(L, place(boxg(.24, .3, .1), .4, .55, 0), bc, 'handR', { tag: 'bag' }); P(L, place(tor(.06, .012, 4, 10, PI), .4, .7, 0), bc, 'handR', { tag: 'bag', ink: false }); }
  const p = s.prop;
  if (p === 'rod') { P(L, place(cyl(.018, .028, 2.6, 5), .4, 1.85, .45, .42), 0x5a4a3e, 'handR', { tag: 'prop' }); P(L, place(cyl(.05, .05, .07, 8), .46, .86, .06, 0, 0, PI / 2), 0x8a8f96, 'handR', { tag: 'prop' }); }
  if (p === 'tray') { P(L, place(cyl(.24, .22, .03, 16), .4, .98, .3), 0xc9ccd1, 'handR', { tag: 'prop' }); for (const [dx, dz] of [[-.08, .02], [.07, .06], [0, -.08]]) { P(L, place(cyl(.035, .028, .09, 8), .4 + dx, 1.04, .3 + dz), 0xb4512d, 'handR', { tag: 'prop', ink: false }); P(L, place(cyl(.045, .045, .012, 8), .4 + dx, .998, .3 + dz), 0xf6efe2, 'handR', { tag: 'prop', ink: false }); } P(L, place(cyl(.008, .008, .3, 4), .4, .9, .16, .8), 0xc9ccd1, 'handR', { tag: 'prop', ink: false }); }
  if (p === 'tea') { P(L, place(cyl(.032, .024, .085, 10), -.4, .86, .1), 0xb4512d, 'handL', { tag: 'prop', ink: false }); P(L, place(cyl(.05, .05, .01, 10), -.4, .815, .1), 0xf6efe2, 'handL', { tag: 'prop', ink: false }); }
  if (p === 'clip') P(L, place(boxg(.26, .34, .025), .38, .9, .17, -.6, -.2, 0), 0xb98a5e, 'handR', { tag: 'prop' });
  if (p === 'torch') { P(L, place(cyl(.035, .03, .26, 8), .4, .8, .14, PI / 2 - .25), 0x2f3b45, 'handR', { tag: 'prop' }); P(L, place(cyl(.05, .04, .06, 10), .4, .83, .28, PI / 2 - .25), 0xffe6a0, 'handR', { tag: 'lamp', ink: false }); }
  if (p === 'tespih') for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2; P(L, place(sph(.018, 5, 4), -.4 + Math.cos(a) * .045, .72 + Math.sin(a) * .07, .06), 0x7a3b2a, 'handL', { ink: false }); }
  if (p === 'paper') P(L, place(boxg(.3, .38, .02), .3, .92, .25, -.5, -.5, .1), 0xf2efe6, 'handR', { tag: 'prop' });
  if (p === 'phone') P(L, place(boxg(.08, .15, .02), .36, .84, .12, -.6, 0, 0), 0x1b1d21, 'handR', { tag: 'prop' });
}

// ---------- birleştirme ----------
function bake(L, inkOnly) {
  const gs = [], ranges = [];
  let at = 0;
  for (const p of L) {
    if (inkOnly ? !p.ink : p.only === 'ink') continue;
    const g = p.geo.index ? p.geo.clone() : p.geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, pos = g.attributes.position, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const hx = typeof p.col === 'function' ? p.col(pos.getX(i), pos.getY(i), pos.getZ(i)) : p.col; _c.setHex(hx); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; si[i * 4] = p.bone; sw[i * 4] = 1; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    if (!g.index) g.setIndex([...Array(n).keys()]);
    if (p.tag && !inkOnly) ranges.push({ tag: p.tag, start: at, count: n, fixed: typeof p.col !== 'function' });
    at += n; gs.push(g);
  }
  return { geo: mergeGeometries(gs, false), ranges };
}
function inflate(geo, w) { const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); return g; }

const BSPH = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.75);
// varsayılan görünüş + verilenler
export function person(look = {}, o = {}) {
  const s = Object.assign({ skin: 0xe3b48c, hair: 0x2a2420, hairStyle: 'short', hat: null, hatC: 0xd96c9a, top: 'tee', topC: 0x6f9fb3, pants: 0x3e5566, shoes: 'shoe', build: 'avg' }, look);
  if (s.hat === 'scarf' || s.hat === 'hood' || s.hat === 'captain' || s.hat === 'guard' || s.hat === 'flat' || s.hat === 'hard' || s.hat === 'beanie' || s.hat === 'cap' || s.hat === 'bucket') { if (s.hairStyle === 'curly' || s.hairStyle === 'bun' || s.hairStyle === 'long' && (s.hat === 'scarf' || s.hat === 'hood')) s.hairStyle = s.hat === 'scarf' || s.hat === 'hood' ? 'none' : 'short'; }
  if (s.hat === 'scarf' || s.hat === 'hood') s.hairStyle = 'none';
  const L = []; QS = o.q || ENV.q || 1;
  const usePsx = GFX.real && PSX_OK && !o.toon; // gerçekçi model gelecekse çizgi gövdeyi hiç kurma (yalnız iskelet vekil)
  if (!usePsx) { faceParts(L, s); if (s.hairStyle !== 'none') hairParts(L, s); hatParts(L, s); bodyParts(L, s); propParts(L, s); }
  const { geo, ranges } = usePsx ? { geo: new THREE.BufferGeometry(), ranges: [] } : bake(L, false), inkGeo = usePsx ? new THREE.BufferGeometry() : inflate(bake(L, true).geo, o.ink || .032);
  // iskelet
  const bones = BONES.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; });
  BONES.forEach(([n, par, x, y, z], i) => { if (par < 0) bones[i].position.set(x, y, z); else { const q = BONES[par]; bones[i].position.set(x - q[2], y - q[3], z - q[4]); bones[par].add(bones[i]); } });
  const G = new THREE.Group(); G.name = s.name || 'kişi';
  const mesh = new THREE.SkinnedMesh(geo, personMat()), hull = new THREE.SkinnedMesh(inkGeo, ENV.ink);
  mesh.castShadow = true; mesh.receiveShadow = false; hull.castShadow = false; mesh.userData.ink = hull.userData.ink = 1; hull.raycast = () => {};
  G.add(bones[0], mesh, hull); G.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(bones); mesh.bind(sk); hull.bind(sk, mesh.bindMatrix);
  mesh.boundingSphere = BSPH.clone(); hull.boundingSphere = BSPH.clone();
  const B = n => bones[BI[n]];
  const rig = { G, mesh, hull, skeleton: sk, look: s, name: s.name || '', body: B('body'), head: B('head'), armL: B('armL'), armR: B('armR'), elbowL: B('elbowL'), elbowR: B('elbowR'), legL: B('legL'), legR: B('legR'), kneeL: B('kneeL'), kneeR: B('kneeR'), handL: B('handL'), handR: B('handR'), eyeL: B('eyeL'), eyeR: B('eyeR'), mouth: B('mouth'), browL: B('browL'), browR: B('browR') };
  rig.eyes = [rig.eyeL, rig.eyeR]; rig.brows = [rig.browL, rig.browR]; rig.mouth.scale.y = .35; rig.mouth.scale.x = 1; // kapalı gülümseme
  rig.face = { eyeL: rig.eyeL, eyeR: rig.eyeR, browL: rig.browL, browR: rig.browR, mouth: rig.mouth };
  // bir bölgeyi yeniden boya (ör. şapka rengi ödülü)
  rig.recolor = (tag, hex) => { const c = geo.attributes.color; if (!c) return; _c.setHex(hex); for (const r of ranges) if (r.tag === tag && r.fixed) for (let i = r.start; i < r.start + r.count; i++) c.setXYZ(i, _c.r, _c.g, _c.b); c.needsUpdate = true; };
  if (s.scale) G.scale.setScalar(s.scale);
  G.userData.rig = rig; QS = 1;
  if (GFX.real && !o.toon && !attachPSX(rig, s) && rig.head) rig.head.scale.setScalar(HEAD_K); // gerçekçi: dokulu insan modeli (olmazsa küçük kafa)
  if (!o.keep) ALL.push(rig); else rig.keep = true;
  return rig;
}

// ---------- kasaba halkı: rastgele ama tutarlı görünüş ----------
const TOPS = [0x6f9fb3, 0xd96c9a, 0x9baa6b, 0xe9c46a, 0xa8d5e2, 0xd08a6a, 0xf6efe2, 0x7b8fa0, 0xc96f6f, 0x8fb39a, 0xb79ac4, 0xe8a87c];
const PANTSC = [0x3e5566, 0x4a4a55, 0x5a4a3e, 0x2f3b45, 0x7a6a58, 0x3b3632];
export function townLook(r, o = {}) { // r: 0..1 üreten fonksiyon
  const pk = a => a[Math.floor(r() * a.length)];
  const fem = o.fem !== undefined ? o.fem : r() < .5, old = o.old !== undefined ? o.old : r() < .25;
  const hair = old ? pk([0xbdbdbd, 0xe8e2d6, 0x8a8a8a]) : pk(HAIRC.slice(0, 6));
  const L = { skin: pk(SKIN), hair, topC: pk(TOPS), pants: pk(PANTSC), shoes: pk(['shoe', 'sneaker', 'shoe']), shoeC: pk([0x2a2420, 0x5a4a3e, 0x3b3632]), eyes: old ? pk(['small', 'sleepy', 'normal']) : pk(['normal', 'big', 'normal']) };
  if (fem) Object.assign(L, { build: 'slim', hairStyle: pk(['long', 'bun', 'pony', 'side', 'curly']), top: pk(['tee', 'dress', 'shirt', 'sweater', 'dress']), brow: 'thin' }, r() < .2 ? { hat: 'scarf', hatC: pk([0xd96c9a, 0xa8d5e2, 0x9baa6b, 0xe9c46a, 0xb79ac4, 0xf6efe2]) } : {});
  else Object.assign(L, { build: old ? pk(['belly', 'old', 'avg']) : pk(['avg', 'avg', 'stocky']), hairStyle: old ? pk(['bald', 'buzz', 'short']) : pk(['short', 'side', 'curly', 'buzz']), top: pk(['tee', 'shirt', 'polo', 'sweater']), brow: pk(['thin', 'thick']), facial: r() < (old ? .6 : .35) ? pk(['stache', 'beard', 'stache', 'goatee']) : null }, r() < (old ? .45 : .2) ? { hat: old ? pk(['flat', 'flat', 'bucket']) : pk(['cap', 'beanie']), hatC: pk([0x3b3632, 0x5a4a3e, 0x2f3b45, 0xd96c9a, 0x6f9fb3]) } : {});
  if (r() < (old ? .45 : .2)) L.glasses = pk(['round', 'square']);
  if (L.top === 'dress') L.topC2 = pk([0xf6efe2, 0xe9c46a, 0x2a2420]);
  if (r() < .15) L.stripes = true;
  if (L.facial) L.facialC = hair;
  return Object.assign(L, o);
}
export function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
// ---------- kalabalık kiti (crowd.js: InstancedMesh parçaları, aynı çizgide yüzlü insanlar) ----------
// Renk yuvası (aSlot): 0 = sabit vertex rengi, 1 = instanceColor, 2 = iC2 (kişi başı ikinci renk).
// Varyant (aVar): 0 = herkeste, 2^k = sadece iVar'ında k biti olanlarda (diğerlerinde köşeler tek noktaya çöker).
const SA = 0x0a0b0c, SB = 0x0d0e0f;
const HAIRS = ['short', 'buzz', 'bald', 'long', 'bun', 'pony', 'curly', 'cap', 'flat', 'scarf'], FACES = ['stache', 'beard', 'goatee', 'glasses'];
const TORSO_PARTS = ['body', 'slim', 'dress', 'collar', 'neck']; // birleştirilebilir: gömlek = body|collar, kazak = body|neck
function kitGeo(groups, shift, slotOf, ink) {
  const gs = [];
  for (const { L, bit } of groups) for (const p of L) {
    if (ink ? !p.ink : p.only === 'ink') continue;
    const g = p.geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (p.bone === BI.mouth) { g.translate(0, -1.548, 0); g.scale(1, .35, 1); g.translate(0, 1.548, 0); } // kapalı gülümseme
    g.translate(shift[0], shift[1], shift[2]);
    const n = g.attributes.position.count, sl = slotOf(p), col = new Float32Array(n * 3);
    _c.setHex(typeof p.col === 'number' ? p.col : 0x888888); for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(sl), 1)); g.setAttribute('aVar', new THREE.BufferAttribute(new Float32Array(n).fill(bit), 1));
    if (!g.index) g.setIndex([...Array(n).keys()]);
    gs.push(g);
  }
  const m = mergeGeometries(gs, false); return ink ? inflate(m, .028) : m;
}
// q: segment ölçeği, qi: kontur kabuğu (daha seyrek; kalınlık farkı örter), o.hair / o.face: hangi varyantlar (telefonda az)
export function crowdKit(q = .6, qi = q * .75, o = {}) {
  const hairs = o.hair || HAIRS, faces = o.face || FACES;
  const out = crowdKit1(q, false, hairs, faces); out.ink = crowdKit1(qi, true, hairs, faces).ink;
  const b = a => a.reduce((r, k, i) => (r[k] = 1 << i, r), {}), T = b(TORSO_PARTS);
  out.bits = { hair: b(hairs), face: b(faces), top: { tee: T.body, shirt: T.body | T.collar, sweater: T.body | T.neck, teeS: T.slim, dress: T.dress }, sleeve: { short: 1, long: 2 } };
  return out;
}
function crowdKit1(q, inkPass, hairs, faces) {
  QS = q; const out = { ink: {} }, base = { skin: SA, hair: SB, hairStyle: 'none', top: 'tee', topC: SA, pants: SB, shoes: 'shoe', shoeC: 0x2f2a26, build: 'avg', noBlush: true };
  const lk = o => Object.assign({}, base, o), parts = (fn, o) => { const L = []; fn(L, lk(o)); return L; };
  const byBone = (L, ...bs) => L.filter(p => bs.includes(p.bone));
  // kafa: yüz (gözler ayrı InstancedMesh: kırpma) + varyant olarak bıyık / sakal / keçi / gözlük
  const faceL = parts(faceParts, {}), eyes = faceL.filter(p => p.bone === BI.eyeL), face = faceL.filter(p => p.bone !== BI.eyeL && p.bone !== BI.eyeR);
  const fx = (o, k) => ({ L: parts(faceParts, o).filter(p => p.tag === 'beard' || (o.glasses && p.col === 0x2a2420 && p.bone === BI.head && !p.tag)), bit: 1 << k });
  const headG = [{ L: face, bit: 0 }].concat(faces.map((f, k) => fx(f === 'glasses' ? { glasses: 'round' } : { facial: f }, k)));
  const headSlot = p => p.tag === 'skin' || p.col === SA ? 1 : p.tag === 'beard' || p.col === SB ? 2 : 0;
  // saç + şapka: instanceColor = saç, iC2 = şapka/başörtüsü
  const hairG = hairs.map((h, k) => {
    const hat = { cap: 'cap', flat: 'flat', scarf: 'scarf', beanie: 'beanie' }[h], o = { hairStyle: hat ? (h === 'scarf' ? 'none' : 'short') : h, hat, hatC: SA + 1, hatC2: 0x2a2420 };
    const L = []; const s = lk(o); if (s.hairStyle !== 'none') hairParts(L, s); hatParts(L, s); return { L, bit: 1 << k };
  });
  const hairSlot = p => p.tag === 'hair' ? 1 : p.tag === 'hat' ? 2 : 0;
  // gövde: instanceColor = üst, iC2 = pantolon
  const body = o => byBone(parts(bodyParts, o), BI.body), extra = o => body(o).filter(p => p.geo.type !== 'LatheGeometry');
  const tb = { body: body({}), slim: body({ build: 'slim' }), dress: body({ top: 'dress', build: 'slim', topC2: 0xf6efe2 }), collar: extra({ top: 'shirt' }), neck: extra({ top: 'sweater' }) };
  const torsoG = TORSO_PARTS.map((t, k) => ({ L: tb[t], bit: 1 << k }));
  const torsoSlot = p => p.tag === 'top' || p.col === SA ? 1 : p.tag === 'legs' || p.col === SB ? 2 : 0;
  // kollar: üst kol (instanceColor = üst, iC2 = ten) / ön kol + el (instanceColor = ten, iC2 = üst)
  const armsS = parts(bodyParts, { sleeves: 'short' }), armsL = parts(bodyParts, { top: 'shirt', sleeves: 'long' });
  const upSlot = p => p.tag === 'top' ? 1 : 2, foreSlot = p => p.tag === 'skin' ? 1 : 2;
  const legL = parts(bodyParts, {});
  const mk = (key, groups, shift, slot) => { if (inkPass) out.ink[key] = kitGeo(groups, shift, slot, true); else out[key] = kitGeo(groups, shift, slot, false); };
  mk('head', headG, [0, -1.60, 0], headSlot);
  mk('hair', hairG, [0, -1.64, .02], hairSlot);
  mk('torso', torsoG, [0, -1.0, 0], torsoSlot);
  for (const [key, b, sx] of [['arm', BI.armL, .4], ['armR', BI.armR, -.4]]) mk(key, [{ L: byBone(armsS, b), bit: 1 }, { L: byBone(armsL, b), bit: 2 }], [sx, -1.3, 0], upSlot);
  for (const [key, b, h, sx] of [['fore', BI.elbowL, BI.handL, .4], ['foreR', BI.elbowR, BI.handR, -.4]]) mk(key, [{ L: byBone(armsS, b, h), bit: 1 }, { L: byBone(armsL, b, h), bit: 2 }], [sx, -1.05, 0], foreSlot);
  for (const [key, b, kn, sx] of [['leg', BI.legL, BI.kneeL, .13], ['legR', BI.legR, BI.kneeR, -.13]]) mk(key, [{ L: byBone(legL, b, kn), bit: 0 }], [sx, -.72, 0], p => p.tag === 'legs' ? 1 : 0);
  if (!inkPass) out.eye = kitGeo([{ L: eyes, bit: 0 }], [.112, -1.67, -.26], () => 0, false);
  // alışveriş poşeti (sağ omuz çerçevesinde, elin altında)
  const bagL = []; P(bagL, place(boxg(.26, .3, .11), 0, -.66, .02), SA, 'body', { tag: 'bag' }); P(bagL, place(tor(.065, .013, 4, 10, PI), 0, -.5, .02), SA, 'body', { tag: 'bag', ink: false });
  mk('bag', [{ L: bagL, bit: 0 }], [0, 0, 0], () => 1);
  QS = 1; return out;
}
// geliştirici: bölüm başına üçgen sayısı (performans ayarı için)
export function _partStats(look, q = 1) {
  QS = q; const s = Object.assign({ skin: 0xe3b48c, hair: 0x2a2420, hairStyle: 'short', top: 'tee', shoes: 'shoe', build: 'avg' }, look), out = {};
  const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  for (const [k, f] of Object.entries({ faceParts, hairParts, hatParts, bodyParts, propParts })) { const L = []; f(L, s); out[k] = { mesh: Math.round(L.filter(p => p.only !== 'ink').reduce((a, p) => a + tri(p.geo), 0)), ink: Math.round(L.filter(p => p.ink).reduce((a, p) => a + tri(p.geo), 0)), n: L.length, big: L.map(p => [Math.round(tri(p.geo)), p.tag || '', p.ink ? 'i' : '']).sort((a, b) => b[0] - a[0]).slice(0, 6) }; }
  QS = 1; return out;
}
