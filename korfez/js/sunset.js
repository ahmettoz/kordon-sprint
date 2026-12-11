// Kordon fotoğrafı üzerinde gün batımı: kaydırdıkça güneş Karşıyaka tepelerinin arkasına iner,
// gök pembeye sonra laciverte döner, ışıklar yanar. Su: kir (oyunlarla temizlenir) + parmakla silme.
const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
uniform sampler2D uImg,uMask,uPaint;
uniform vec2 uRes;uniform float uT,uClean,uTime,uAsp,uFx,uZoom;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec2 cover(vec2 fc){
  vec2 s=fc/uRes; s.y=1.-s.y; float ra=uRes.x/uRes.y; vec2 uv;
  if(ra<uAsp){float w=ra/uAsp; uv=vec2(uFx-w*.5+s.x*w, s.y);} else {float h=uAsp/ra; uv=vec2(s.x, .5-h*.5+s.y*h);}
  uv.x=clamp(uv.x,0.,1.);
  return (uv-vec2(uFx,.62))/uZoom+vec2(uFx,.62);
}
void main(){
  vec2 uv=cover(gl_FragCoord.xy);
  vec4 m=texture2D(uMask,uv); float sky=m.r, wat=m.g, lit=m.b;
  float t=uT;
  // su: hafif dalga kırılması
  vec2 wuv=uv+wat*vec2(sin(uv.y*420.+uTime*1.6)*.0007, sin(uv.x*90.+uTime*1.1)*.0005);
  vec3 c=texture2D(uImg,wuv).rgb;
  float L=dot(c,vec3(.299,.587,.114));
  float a=smoothstep(.05,.55,t), b=smoothstep(.5,.95,t);
  // gök gradyanı (ufuk ~ y .25)
  float gy=clamp((.27-uv.y)/.27,0.,1.);
  vec3 hz=mix(mix(vec3(1.,.78,.58),vec3(1.,.42,.48),a),vec3(.38,.22,.42),b);
  vec3 zn=mix(mix(vec3(.62,.74,.86),vec3(.48,.38,.62),a),vec3(.05,.07,.18),b);
  vec3 g=mix(hz,zn,pow(gy,.75));
  // güneş: tepelerin arkasına iner
  vec2 sp=vec2(.5,mix(.06,.27,smoothstep(.0,.62,t)));
  vec2 d=(uv-sp)*vec2(uAsp,1.); float r=length(d);
  vec3 sunC=mix(vec3(1.,.93,.75),vec3(1.,.5,.42),a);
  float disc=smoothstep(.034,.03,r), glow=exp(-r*9.)*(1.-b*.9);
  float gull=clamp(L/.8,0.,1.); // martılar karanlık kalır
  vec3 skyC=mix(c, g*mix(1.,gull,.85), a*.92+.0)+sunC*(disc*(1.-b)+glow*.55);
  // yıldızlar
  skyC+=vec3(step(.997,h21(floor(uv*vec2(900.,700.))))*b*gy*.8);
  // kara / şehir
  vec3 tint=mix(mix(vec3(1.04,.99,.92),vec3(1.02,.7,.62),a),vec3(.2,.24,.4),b);
  vec3 land=c*tint; land=mix(land,vec3(dot(land,vec3(.33))),b*.35);
  land+=sunC*glow*.25*(1.-b);
  // ışıklar
  float on=smoothstep(.6,.85,t);
  float fl=.75+.25*sin(uTime*3.+h21(floor(uv*400.))*30.);
  land+=vec3(1.,.78,.45)*lit*on*fl*1.6;
  // su: gökyüzünü yansıtır, güneş yolu, kir
  vec3 wc=c*tint;
  vec3 refl=mix(hz,zn,.35)*(.55+L*.6);
  wc=mix(wc,refl,(.25+.35*b)*a);
  float path=exp(-pow((uv.x-sp.x)*uAsp*7.,2.))*smoothstep(.25,.5,uv.y)*(1.-b);
  float glit=pow(n2(vec2(uv.x*260.,uv.y*900.-uTime*2.)),6.)*3.;
  wc+=sunC*path*glit*(.35+a*.6);
  // ışık yansıması (gece)
  wc+=vec3(1.,.75,.4)*on*pow(n2(vec2(uv.x*140.,uv.y*30.+uTime*.6)),5.)*smoothstep(.45,.27,uv.y)*.8;
  float wipe=texture2D(uPaint,uv).r;
  float dirt=(1.-uClean)*(1.-wipe)*.62;
  vec3 murk=vec3(.36,.4,.2)*(.55+L*.9)*tint;
  wc=mix(wc,murk,dirt);
  wc=mix(wc,wc*vec3(.82,1.02,1.12)+vec3(0.,.02,.04),wipe*(1.-uClean)*.6);
  vec3 col=mix(land,wc,wat);
  col=mix(col,skyC,sky);
  // vinyet + gren
  vec2 q=gl_FragCoord.xy/uRes-.5; col*=1.-dot(q,q)*(.35+.4*b);
  col+=(h21(gl_FragCoord.xy+fract(uTime))-.5)*.025;
  gl_FragColor=vec4(col,1.);
}`;

export function createSunset(cv, src, maskSrc) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uImg', 'uMask', 'uPaint', 'uRes', 'uT', 'uClean', 'uTime', 'uAsp', 'uFx', 'uZoom'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
  const tex = (unit, el) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (el) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el); return t; };
  gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uMask, 1); gl.uniform1i(U.uPaint, 2);
  // silme dokusu (görüntü uv uzayında)
  const pc = document.createElement('canvas'); pc.width = 256; pc.height = 192; const px = pc.getContext('2d');
  px.fillStyle = '#000'; px.fillRect(0, 0, 256, 192);
  const ptex = tex(2, pc); let pdirty = false;
  const S = { t: 0, clean: 0, zoom: 1, fx: .6, ready: false, scale: 1 };
  const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  let asp = 4 / 3;
  const ready = Promise.all([load(src), load(maskSrc)]).then(([img, mk]) => { asp = img.width / img.height; tex(0, img); tex(1, mk); S.ready = true; });
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2) * (innerWidth < 700 ? .8 : .7) * S.scale;
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); gl.viewport(0, 0, cv.width, cv.height);
  }
  // ekran noktası → görüntü uv (shader'daki cover ile aynı)
  function toUV(cx, cy) {
    const W = cv.clientWidth, H = cv.clientHeight, ra = W / H; let u, v; const sx = cx / W, sy = cy / H;
    if (ra < asp) { const w = ra / asp; u = S.fx - w * .5 + sx * w; v = sy; } else { const h = asp / ra; u = sx; v = .5 - h * .5 + sy * h; }
    // shader: uv.y yukarı; görüntü dokusu y aşağı (texImage2D çevrilmedi) → v zaten görüntü satırı
    u = (u - S.fx) / S.zoom + S.fx; v = (v - .62) / S.zoom + .62;
    return [u, v];
  }
  function paint(cx, cy, r = 1) {
    const [u, v] = toUV(cx, cy); if (u < 0 || u > 1 || v < .28 || v > 1) return false;
    const g = px.createRadialGradient(u * 256, v * 192, 0, u * 256, v * 192, 16 * r);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    px.fillStyle = g; px.beginPath(); px.arc(u * 256, v * 192, 16 * r, 0, 7); px.fill(); pdirty = true; return true;
  }
  function wiped() { const d = px.getImageData(0, 60, 256, 120).data; let s = 0; for (let i = 0; i < d.length; i += 16) s += d[i]; return s / (d.length / 16) / 255; }
  function draw(time) {
    if (!S.ready) return;
    if (pdirty) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pc); pdirty = false; }
    gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform1f(U.uT, S.t); gl.uniform1f(U.uClean, S.clean); gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uFx, S.fx); gl.uniform1f(U.uZoom, S.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { S, resize, draw, paint, wiped, ready };
}
