// Körfez'in Hikâyesi · tek dünya: Kordon'dan körfeze bakan gün batımı sahnesi (ham WebGL, tek tam ekran shader)
// Deniz kirli (zeytin-kahve) ya da temiz (mavi) olabilir: maske dokusu (parmakla silme) + global "temiz" değeri.

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FS = `precision highp float;
uniform vec2 uRes; uniform float uT, uPitch, uClean, uYaw, uDpr; uniform sampler2D uMask;
uniform vec3 uAcc;
const float H = 2.4;           // göz yüksekliği (m): Kordon rıhtımı
const vec2 M0 = vec2(-40., 2.); const vec2 MS = vec2(80., 80.); // maske dünya aralığı (x, z)
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),u.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
vec3 sunDir(){ return normalize(vec3(-.42, .045, 1.)); }
vec3 sky(vec3 d){
  float e = max(d.y, 0.);
  vec3 top = vec3(.20,.27,.47), mid = vec3(.93,.55,.42), hor = vec3(1.,.74,.47);
  vec3 c = mix(hor, mid, smoothstep(0., .12, e)); c = mix(c, top, smoothstep(.08, .55, e));
  vec3 s = sunDir(); float sd = max(dot(d, s), 0.);
  c += vec3(1.,.62,.32) * pow(sd, 8.) * .45 + vec3(1.,.8,.55) * pow(sd, 90.) * .9;
  c = mix(c, vec3(1.,.96,.86), smoothstep(.9993, .9997, sd));      // güneş diski
  // ince bulut şeritleri
  float cl = fbm(vec2(d.x / max(d.y,.03) * .6 + uT*.004, d.y*9.));
  c = mix(c, c*vec3(1.08,.86,.86) + vec3(.06,.02,.04), smoothstep(.55,.8,cl) * smoothstep(.02,.1,e) * (1.-smoothstep(.2,.4,e)) * .6);
  return c;
}
// uzak kıyı: Karşıyaka tepeleri + sağda Bayraklı kuleleri (silüet, puslu)
vec4 shore(vec3 d){
  float a = atan(d.x, d.z);
  float hill = .010 + .016 * fbm(vec2(a*5., 1.)) + .012 * smoothstep(-.2, .9, a) * fbm(vec2(a*2.3, 4.)) ;
  hill += .02 * exp(-pow((a + .95)*2.2, 2.)); // solda Yamanlar dağı
  float tw = 0.;
  for (int i = 0; i < 9; i++) { float fi = float(i); float ax = .34 + fi*.028 + .01*h2(vec2(fi,2.)); float w = .006 + .004*h2(vec2(fi,5.));
    float hh = .025 + .05*h2(vec2(fi,9.)); tw = max(tw, step(abs(a-ax), w) * hh); }
  float top = max(hill, tw + .008);
  float inS = step(d.y, top) * step(-.002, d.y);
  vec3 col = mix(vec3(.55,.40,.47), vec3(.72,.52,.52), smoothstep(-.6, .6, a));
  col = mix(col, vec3(.40,.31,.40), step(hill, d.y) * .7);           // kuleler biraz koyu
  // gece değil ama pencerelerde altın parıltı
  float win = step(.8, h2(floor(vec2(a*900., d.y*900.)))) * step(hill, d.y) * step(d.y, tw+.008);
  col += vec3(1.,.75,.45) * win * .25;
  return vec4(col, inS);
}
float wave(vec2 p){
  return sin(p.x*.35 + uT*1.1)*.5 + sin(p.y*.52 - uT*.9 + p.x*.2)*.35 + sin((p.x-p.y)*.9 + uT*1.7)*.15 + (vn(p*.8 + uT*.25)-.5)*.6;
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5*uRes) / uRes.y;
  float cp = cos(uPitch), sp = sin(uPitch), cy = cos(uYaw), sy = sin(uYaw);
  vec3 fwd = vec3(sy*cp, sp, cy*cp), rt = normalize(vec3(cy, 0., -sy)), up = cross(fwd, rt);
  vec3 d = normalize(fwd + uv.x*rt*.95 + uv.y*up*.95);
  vec3 col;
  if (d.y > -.0015) {
    col = sky(d);
    vec4 s = shore(d); col = mix(col, s.rgb, s.a * .92);
  } else {
    float t = H / -d.y; vec3 w = vec3(0., H, 0.) + d*t; vec2 p = w.xz;
    float dist = t;
    // dalga normali
    float e = .08 + dist*.004;
    float h0 = wave(p), hx = wave(p + vec2(e,0.)), hz = wave(p + vec2(0.,e));
    float amp = .09 * (1. - smoothstep(12., 110., dist));
    vec3 n = normalize(vec3(-(hx-h0)/e*amp, 1., -(hz-h0)/e*amp));
    // temizlik: maske + global
    vec2 mu = (p - M0) / MS; float m = texture2D(uMask, clamp(mu, 0., 1.)).r;
    float far = smoothstep(120., 900., dist);
    float clean = clamp(max(m * (1. - far*.6), uClean), 0., 1.);
    // kirli suda dalga daha ağır
    n = normalize(mix(vec3(0.,1.,0.), n, mix(.55, 1., clean)));
    vec3 r = reflect(d, n); r.y = abs(r.y);
    float fr = .02 + .98 * pow(1. - max(dot(-d, n), 0.), 5.);
    vec3 refl = sky(r); vec4 sh = shore(r); refl = mix(refl, sh.rgb*.8, sh.a*.8);
    vec3 deepC = vec3(.03,.30,.45), nearC = vec3(.06,.52,.60);
    vec3 body = mix(nearC, deepC, smoothstep(4., 60., dist));
    // kirli: bulanık zeytin-kahve + köpük lekeleri + yüzen kir
    float bl = fbm(p*.09 + vec2(uT*.02, 0.)); float bl2 = fbm(p*.35 - uT*.03);
    vec3 murk = mix(vec3(.27,.26,.15), vec3(.36,.31,.17), bl);
    murk = mix(murk, vec3(.50,.45,.28), smoothstep(.62, .78, bl2) * .7 * (1.-far));
    // yüzen ince köpük/kir çizgileri (yakında)
    float streak = smoothstep(.72, .8, fbm(vec2(p.x*.25, p.y*1.6) + uT*.05)) * (1.-smoothstep(8., 50., dist));
    murk = mix(murk, vec3(.58,.54,.36), streak*.45);
    vec3 waterC = mix(murk, body, clean);
    float frK = mix(.55, .62, clean);
    col = mix(waterC, refl, fr * frK);
    // güneş yolu parıltısı
    vec3 s = sunDir(); float gl = pow(max(dot(r, s), 0.), mix(180., 420., clean));
    col += vec3(1.,.78,.5) * gl * mix(1.2, 3.2, clean);
    // sil sınırı: temizlenen kenarda ince köpük çizgisi
    float edge = smoothstep(.25, .5, m) * (1. - smoothstep(.5, .75, m));
    col = mix(col, vec3(.95,.93,.85), edge * .14 * (1.-far) * (1.-uClean));
    // ufukta pus
    col = mix(col, sky(normalize(vec3(d.x, .002, d.z))), smoothstep(250., 1400., dist));
  }
  // hafif film greni + vinyet
  float g = h2(gl_FragCoord.xy + fract(uT)*91.) - .5; col += g * .022;
  vec2 q = gl_FragCoord.xy / uRes; col *= .82 + .18 * pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y), .18);
  gl_FragColor = vec4(pow(col, vec3(.98)), 1.);
}`;

export function createSea(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const u = { res: U('uRes'), t: U('uT'), pitch: U('uPitch'), clean: U('uClean'), yaw: U('uYaw'), mask: U('uMask'), dpr: U('uDpr') };

  // maske: dünya xz'de 256x256 (beyaz = temiz)
  const MS = 256, mc = document.createElement('canvas'); mc.width = mc.height = MS; const mx = mc.getContext('2d');
  mx.fillStyle = '#000'; mx.fillRect(0, 0, MS, MS);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let maskDirty = true;
  const M0 = [-40, 2], MW = [80, 80];

  const S = { pitch: -0.035, yaw: 0, clean: 0, t: 0, scale: 1, cleanedArea: 0 };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = (innerWidth < 760 ? .62 : .75) * S.scale; // shader pahalı: düşük çözünürlük, CSS ile büyüt (gren saklar)
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr * k)), h = Math.max(2, Math.round(canvas.clientHeight * dpr * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  }
  // ekran noktasından denizdeki dünya noktası
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect();
    const x = (cx - r.left - r.width / 2) / r.height, y = -(cy - r.top - r.height / 2) / r.height;
    const cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), cyw = Math.cos(S.yaw), syw = Math.sin(S.yaw);
    const fwd = [syw * cp, sp, cyw * cp], rt = [cyw, 0, -syw];
    const up = [fwd[1] * rt[2] - fwd[2] * rt[1], fwd[2] * rt[0] - fwd[0] * rt[2], fwd[0] * rt[1] - fwd[1] * rt[0]];
    let d = [0, 1, 2].map(i => fwd[i] + x * rt[i] * .95 + y * up[i] * .95); const l = Math.hypot(...d); d = d.map(v => v / l);
    if (d[1] > -0.002) return null;
    const t = 2.4 / -d[1]; return { x: d[0] * t, z: d[2] * t, t };
  }
  function paint(cx, cy, rad = 1) {
    const w = pick(cx, cy); if (!w) return 0;
    const u = (w.x - M0[0]) / MW[0] * MS, v = (w.z - M0[1]) / MW[1] * MS;
    const R = Math.max(8, Math.min(100, w.t * .66)) * rad;
    const g = mx.createRadialGradient(u, v, 0, u, v, R); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    mx.fillStyle = g; mx.beginPath(); mx.arc(u, v, R, 0, 7); mx.fill(); maskDirty = true; return R;
  }
  // görünen deniz bölgesinin ne kadarı temiz (kaba örnekleme)
  function cleanFraction() {
    const r = canvas.getBoundingClientRect(); let n = 0, c = 0;
    const d = mx.getImageData(0, 0, MS, MS).data;
    for (let iy = 0; iy < 9; iy++) for (let ix = 0; ix < 9; ix++) {
      const w = pick(r.left + r.width * (ix + .5) / 9, r.top + r.height * (.55 + .45 * (iy + .5) / 9)); if (!w) continue;
      const u = Math.floor((w.x - M0[0]) / MW[0] * MS), v = Math.floor((w.z - M0[1]) / MW[1] * MS);
      if (u < 0 || v < 0 || u >= MS || v >= MS) continue; n++; c += d[(v * MS + u) * 4] / 255;
    }
    return n ? c / n : 0;
  }
  function draw(t) {
    S.t = t;
    if (maskDirty) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, mc); maskDirty = false; }
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.t, t); gl.uniform1f(u.pitch, S.pitch); gl.uniform1f(u.yaw, S.yaw);
    gl.uniform1f(u.clean, S.clean); gl.uniform1i(u.mask, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // açılış: uzakta sağda temiz bir şerit (kirli / temiz ayrımı görünsün)
  function seed() {
    mx.filter = 'blur(10px)'; mx.fillStyle = '#fff';
    mx.beginPath(); mx.moveTo(MS * .6, -10); mx.lineTo(MS * 1.1, -10); mx.lineTo(MS * 1.1, MS * 1.1); mx.lineTo(MS * .5, MS * 1.1); mx.bezierCurveTo(MS * .5, MS * .5, MS * .62, MS * .25, MS * .6, -10); mx.fill();
    mx.filter = 'none'; maskDirty = true;
  }
  seed();
  return { S, resize, draw, paint, pick, cleanFraction, gl, mc };
}
