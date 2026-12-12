// Denize dalış efekti: sahne bir dokuya çizilir, sonra ekran üstünde
// çarpma sıçraması, merceğe yapışan damlalar, dalgalı su çizgisi ve su altı kabarcıkları eklenir.
// Etki yokken hiç çalışmaz (sahne doğrudan ekrana çizilir).
import * as THREE from '../../js/three.module.min.js';

export function createSplash(renderer) {
  const sz = new THREE.Vector2();
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
  const U = { tS: { value: rt.texture }, uT: { value: 0 }, uI: { value: 0 }, uL: { value: -1 }, uB: { value: 0 }, uD: { value: 0 }, uK: { value: 0 }, uA: { value: 0 }, uR: { value: 1 }, uAsp: { value: 1 } };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `uniform sampler2D tS; uniform float uT,uI,uL,uB,uD,uAsp,uK,uA,uR; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      vec2 h2(vec2 p){ return vec2(h(p),h(p+17.3)); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.07+3.1; a*=.5; } return s; }
      void main(){
        vec2 uv=vU, q=vec2(uv.x*uAsp,uv.y); vec2 off=vec2(0.); float hi=0.;
        // 1) dalgalı su çizgisi: altı su altı
        float wl=uL+sin(q.x*7.+uT*2.6)*.018+sin(q.x*19.-uT*4.1)*.007+(fb(vec2(q.x*3.,uT*.6))-.5)*.03;
        float below=smoothstep(wl+.004,wl-.004,uv.y);
        off+=vec2(fb(q*5.+vec2(0.,uT*.7))-.5,fb(q*5.+9.+vec2(uT*.5,0.))-.5)*.022*below;
        // 2) merceğe yapışan damlalar (çarpmadan sonra, su çizgisinin üstünde), aşağı süzülür
        vec2 g=q*vec2(5.5,3.8)+vec2(0.,uT*.18); vec2 id=floor(g), f=fract(g)-.5; vec2 r=h2(id);
        vec2 c=(r-.5)*.5; c.y+=fract(uT*.12*(r.x+.3)+r.y)*.0; float rad=.12+.22*r.y;
        float dd=length(f-c); float drop=smoothstep(rad,rad*.7,dd)*step(1.-uD*.28,r.x)*(1.-below);
        off+=(f-c)*-.09*drop; hi+=drop*smoothstep(rad*.6,rad*.2,length(f-c-vec2(-.06,.08)))*.8;
        // 3) çarpma: su çizgisi boyunca köpüren beyaz bant + üstüne fışkıran damlacıklar
        float foam=0.; if(uI>.001){ float dy=uv.y-wl;
          float band=smoothstep(.03+.2*uI,0.,abs(dy+.015))*smoothstep(.25,.7,fb(q*vec2(7.,16.)-vec2(uT*.4,uT*2.3))+.25*uI);
          vec2 sg=q*vec2(26.,18.)-vec2(0.,uT*3.); vec2 si=floor(sg), sf=fract(sg)-.5; vec2 sr=h2(si);
          float spray=smoothstep(.22,.08,length(sf-(sr-.5)*.4))*step(.8,sr.x)*smoothstep(.0,.03,dy)*smoothstep(.35*uI+.02,.0,dy);
          foam=clamp(band+spray,0.,1.)*uI; off.y+=band*.02*uI; }
        vec3 col=texture2D(tS,uv+off).rgb;
        // 0) su altı merceği: kenarda renk kırılması, odak dışı bulanıklık, puslu köşeler
        if(uA>.001){ vec2 d=uv-.5; float r2=dot(d,d); vec2 ca=d*r2*.06*uA, p=vec2(d.y,-d.x);
          vec3 bl=(texture2D(tS,uv+off+d*.016).rgb+texture2D(tS,uv+off-d*.016).rgb+texture2D(tS,uv+off+p*.016).rgb+texture2D(tS,uv+off-p*.016).rgb)*.25;
          col=mix(col,bl,smoothstep(.03,.28,r2)*.8*uA);
          col.r=mix(col.r,texture2D(tS,uv+off+ca).r,uA); col.b=mix(col.b,texture2D(tS,uv+off-ca).b,uA);
          col=mix(col,col*vec3(.5,.72,.8)+vec3(.0,.02,.03),smoothstep(.12,.5,r2)*.6*uA);
          // derinlik tonu: yukarısı aydınlık, aşağısı koyu mavi
          col*=mix(vec3(.5,.66,.8),vec3(1.12,1.18,1.12),smoothstep(-.1,1.,uv.y))*uA+(1.-uA);
          // hacimli ışık huzmeleri: ekranın üstündeki yüzeyden yelpaze gibi inen, yavaşça kıpırdayan yumuşak ışık
          vec2 L=vec2(.5+.18*sin(uT*.05),1.35); vec2 dv=vec2((uv.x-L.x)*uAsp,uv.y-L.y); float ang=atan(dv.x,-dv.y), dl=length(dv);
          float sh=fb(vec2(ang*9.,uT*.12))*.7+fb(vec2(ang*23.+3.,uT*.2))*.5; sh=pow(clamp(sh-.25,0.,1.),2.2)*1.8;
          float fall=smoothstep(1.6,.2,dl)*smoothstep(.05,.45,dl);
          col+=vec3(.62,.86,.82)*sh*fall*.38*uR*uA;
          // yüzeye yakın parıltı
          col+=vec3(.5,.75,.75)*smoothstep(.75,1.05,uv.y)*.18*uR*uA; }
        // su altı tonu + çizgide ışıklı menisküs
        col=mix(col,col*vec3(.62,.9,.95)+vec3(.0,.025,.035),below*.55);
        float cau=fb(q*6.+vec2(uT*.3,-uT*.2)); vec3 wat=mix(vec3(.03,.2,.24),vec3(.1,.42,.45),smoothstep(.1,.9,uv.y-wl+1.))*(.8+.45*cau*cau);
        col=mix(col,wat,below*uK);
        col+=vec3(.75,.95,1.)*smoothstep(.007,.0,abs(uv.y-wl))*.35;
        // 4) kabarcıklar: dalıştan hemen sonra yukarı kaçışan
        if(uB>.001){ for(int k=0;k<3;k++){ float sc=6.+float(k)*5.; vec2 bg=q*sc+vec2(0.,uT*(1.6+float(k)*.7)); vec2 bi=floor(bg), bf=fract(bg)-.5; vec2 br=h2(bi+float(k)*31.);
            float s=.06+.16*br.x*br.x; vec2 bc=(br-.5)*.5+vec2(sin(uT*3.+br.y*9.)*.08,0.); float bd=length(bf-bc);
            float on=step(1.-uB*(.2-.05*float(k)),br.y)*smoothstep(1.,.15,abs(uv.x-.5)*2.)*smoothstep(1.05,.3,uv.y);
            float ring=smoothstep(s,s*.82,bd)-smoothstep(s*.82,s*.6,bd); float spec=smoothstep(s*.35,.0,length(bf-bc-vec2(-s*.35,s*.35)));
            col=mix(col,col*1.15+vec3(.12,.18,.2),smoothstep(s,s*.85,bd)*on*.35); col+=vec3(.8,.95,1.)*(ring*.3+spec*.55)*on; } }
        col+=vec3(1.)*hi; col=mix(col,vec3(.93,.98,1.)*1.05,foam*.85);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })));
  let on = false;
  function begin(active) {
    on = active; if (!on) return;
    renderer.getDrawingBufferSize(sz); if (rt.width !== sz.x || rt.height !== sz.y) rt.setSize(sz.x, sz.y);
    renderer.setRenderTarget(rt);
  }
  // I: çarpma, L: su çizgisi (ekran yüksekliğinde 0–1, dışarıdaysa kapalı), B: kabarcık, D: damlalar
  function end(t, I, L, B, D, K = 0, A = 0, R = 1) {
    if (!on) return; renderer.setRenderTarget(null);
    U.uT.value = t; U.uI.value = I; U.uL.value = L; U.uB.value = B; U.uD.value = D; U.uK.value = K; U.uA.value = A; U.uR.value = R; U.uAsp.value = sz.x / Math.max(1, sz.y);
    renderer.render(scene, cam);
  }
  return { begin, end };
}
