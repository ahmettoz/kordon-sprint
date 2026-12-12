// Çözüm 1: Boruyu çevir. Fabrika atığını dereden değil arıtma tesisinden geçir.
const NS = 'http://www.w3.org/2000/svg';
const T = 90, GX = 10, GY = 96, N = 4;            // karo boyu, ızgara başlangıcı
const DIR = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
const CON = { S: [['N', 'S'], ['E', 'W']], C: [['N', 'E'], ['E', 'S'], ['S', 'W'], ['W', 'N']] };
// çözüm yolu: (0,0)S → (0,1)C → (1,1)S → (2,1)C → (2,2)C → (3,2)S → arıtma (sağ, satır 2)
const LAYOUT = [
  // [tip, başlangıç dönüşü]
  [['S', 0], ['C', 1], ['S', 0], ['C', 2]],
  [['C', 2], ['S', 0], ['C', 0], ['S', 1]],
  [['C', 3], ['S', 1], ['C', 3], ['S', 0]],
  [['S', 1], ['C', 0], ['S', 0], ['C', 1]],
];
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };

export function mount(stage, { done, hint, win }) {
  const cs = getComputedStyle(document.documentElement);
  // igloo dili: kart yok, sahnenin üstünde ince beyaz çizim + mono etiketler; akış ışık gibi
  const INK = '#f4fbff', ACC = cs.getPropertyValue('--acc').trim(), HOLE = 'rgba(6,20,28,.72)';
  const DIRT = '#d2a24c', CLEAN = '#5fe3f0', MONO = 'Mono, ui-monospace, monospace';
  const svg = el('svg', { viewBox: '0 0 480 600', role: 'img', 'aria-label': 'Boru bulmacası: fabrikadan arıtma tesisine yol yap' }, stage);
  // sahne: fabrika, dere, arıtma, deniz (çizgi çizim)
  const bg = el('g', {}, svg);
  // deniz şeridi
  el('path', { d: 'M0 520 Q60 510 120 520 T240 520 T360 520 T480 520', fill: 'none', stroke: INK, 'stroke-opacity': .5, 'stroke-width': 1.2 }, bg);
  const seaStain = el('path', { d: 'M0 520 Q60 510 120 520 T240 520 T360 520 T480 520', fill: 'none', stroke: DIRT, 'stroke-width': 3, style: `filter:drop-shadow(0 0 5px ${DIRT})`, opacity: .9 }, bg);
  el('text', { x: 240, y: 560, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 500, 'letter-spacing': 3, fill: INK, 'fill-opacity': .8, 'font-family': MONO }, bg).textContent = '[ KÖRFEZ ]';
  // fabrika (sol üst)
  const fac = el('g', { transform: `translate(${GX + 4} 6)`, fill: 'none', stroke: INK, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, bg);
  el('path', { d: 'M0 80 V40 L22 26 V40 L44 26 V40 L66 26 V80 Z' }, fac);
  el('path', { d: 'M52 26 V2 H62 V26' }, fac);
  const smoke = el('g', { opacity: .5 }, fac);
  el('circle', { cx: 60, cy: -6, r: 5 }, smoke); el('circle', { cx: 70, cy: -14, r: 7 }, smoke);
  el('text', { x: 80, y: 60, fill: INK, stroke: 'none', 'font-size': 11, 'font-weight': 500, 'letter-spacing': 2, 'font-family': MONO }, fac).textContent = 'FABRİKA · ATIK';
  // dere: soldan denize
  el('path', { d: `M${GX - 2} ${GY} V520`, stroke: DIRT, 'stroke-width': 3, 'stroke-dasharray': '2 8', 'stroke-linecap': 'round', opacity: .6 }, bg);
  // arıtma tesisi (sağ, satır 2)
  const ay = GY + 2 * T + T / 2;
  const ar = el('g', { transform: `translate(${GX + N * T + 6} ${ay - 34})`, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, bg);
  el('rect', { x: 0, y: 0, width: 58, height: 68, rx: 29 }, ar);
  el('path', { d: 'M10 34 h38 M10 46 h38 M10 22 h38', 'stroke-width': 1.5, opacity: .6 }, ar);
  const arLabel = el('text', { x: 29, y: 88, 'text-anchor': 'middle', fill: INK, stroke: 'none', 'font-size': 10, 'font-weight': 500, 'letter-spacing': 1.5, 'font-family': MONO }, ar); arLabel.textContent = 'ARITMA';
  // arıtmadan denize temiz çıkış (sağ kenar)
  const outClean = el('path', { d: `M${GX + N * T + 35} ${ay + 34} V520`, stroke: CLEAN, 'stroke-width': 8, 'stroke-linecap': 'round', fill: 'none', 'stroke-dasharray': 400, 'stroke-dashoffset': 400, style: 'transition:stroke-dashoffset 1.2s cubic-bezier(.16,1,.3,1) .5s' }, bg);
  // ızgara noktaları (kart değil: sadece ince artı işaretleri)
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) el('path', { d: `M${GX + x * T - 5} ${GY + y * T} h10 M${GX + x * T} ${GY + y * T - 5} v10`, stroke: INK, 'stroke-opacity': .35, 'stroke-width': 1 }, bg);
  // giriş borusu: fabrikadan (0,0) üstüne
  el('path', { d: `M${GX + T / 2} ${GY - 10} V${GY}`, stroke: INK, 'stroke-width': 16, 'stroke-linecap': 'butt' }, bg);

  const flowG = el('g', {}, svg);
  const tilesG = el('g', {}, svg);
  const tiles = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [type, r0] = LAYOUT[y][x];
    const cx = GX + x * T + T / 2, cy = GY + y * T + T / 2;
    const g = el('g', { class: 'tile', tabindex: 0, role: 'button', 'aria-label': `Boru ${y * N + x + 1}, çevirmek için dokun`, style: `cursor:pointer;transform-origin:${cx}px ${cy}px;transition:transform .42s cubic-bezier(.16,1,.3,1)` }, tilesG);
    el('rect', { x: cx - T / 2, y: cy - T / 2, width: T, height: T, fill: 'transparent' }, g);
    const d = type === 'S' ? `M${cx} ${cy - T / 2} V${cy + T / 2}` : `M${cx} ${cy - T / 2} V${cy - 8} Q${cx} ${cy} ${cx + 8} ${cy} H${cx + T / 2}`;
    el('path', { d, stroke: INK, 'stroke-width': 16, fill: 'none' }, g);
    el('path', { d, stroke: HOLE, 'stroke-width': 12, fill: 'none' }, g);
    // flanş
    const fl = type === 'S' ? [[cx, cy - T / 2 + 4], [cx, cy + T / 2 - 4]] : [[cx, cy - T / 2 + 4], [cx + T / 2 - 4, cy]];
    fl.forEach(([fx, fy], i) => el('rect', { x: fx - (type === 'C' && i === 1 ? 4 : 15), y: fy - (type === 'C' && i === 1 ? 15 : 4), width: type === 'C' && i === 1 ? 8 : 30, height: type === 'C' && i === 1 ? 30 : 8, fill: INK, 'fill-opacity': .9 }, g));
    const t = { x, y, type, rot: r0, turns: r0, g, cx, cy };
    g.style.transform = `rotate(${r0 * 90}deg)`;
    const turn = () => { if (solved) return; t.rot = (t.rot + 1) % 4; t.turns++; g.style.transform = `rotate(${t.turns * 90}deg)`; moves++; clearTimeout(tm); tm = setTimeout(flow, 260); };
    g.addEventListener('click', turn);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } });
    tiles.push(t);
  }
  let solved = false, moves = 0, tm;
  const at = (x, y) => tiles[y * N + x];
  const cons = t => CON[t.type][t.rot % (t.type === 'S' ? 2 : 4)];
  const edgePt = (x, y, d) => [GX + x * T + T / 2 + DIR[d][0] * T / 2, GY + y * T + T / 2 + DIR[d][1] * T / 2];

  function flow() {
    flowG.replaceChildren();
    let x = 0, y = 0, inD = 'N', pts = [[GX + T / 2, GY - 10], [GX + T / 2, GY]], seen = new Set(), res = 'leak', leak = null;
    while (true) {
      if (x < 0 || y < 0 || x >= N || y >= N) { res = (x === N && y === 2) ? 'win' : 'leak'; leak = pts[pts.length - 1]; break; }
      const k = x + ',' + y; if (seen.has(k)) break; seen.add(k);
      const t = at(x, y), c = cons(t);
      if (!c.includes(inD)) { leak = edgePt(x, y, inD); break; }
      const out = c[0] === inD ? c[1] : c[0];
      pts.push([t.cx, t.cy]); pts.push(edgePt(x, y, out));
      x += DIR[out][0]; y += DIR[out][1]; inD = OPP[out];
    }
    const col = res === 'win' ? CLEAN : DIRT;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    const len = pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
    const f = el('path', { d, stroke: col, style: `filter:drop-shadow(0 0 6px ${col})`, 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': len, 'stroke-dashoffset': len }, flowG);
    f.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 300 + len * 1.4, easing: 'cubic-bezier(.35,0,0,1)', fill: 'forwards' });
    if (res === 'leak' && leak) {
      // sızıntı: kahverengi damla + dereye akış
      const g = el('g', { opacity: 0 }, flowG);
      el('circle', { cx: leak[0], cy: leak[1], r: 12, fill: DIRT }, g);
      el('path', { d: `M${leak[0]} ${leak[1]} C${leak[0]} ${leak[1] + 40} ${GX} ${leak[1] + 20} ${GX - 2} ${Math.min(500, leak[1] + 70)}`, stroke: DIRT, 'stroke-width': 4, 'stroke-dasharray': '3 7', fill: 'none', 'stroke-linecap': 'round' }, g);
      g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 200 + len * 1.4, fill: 'forwards' });
      seaStain.setAttribute('opacity', .9);
      if (hint) { hint.classList.remove('ok'); hint.textContent = moves ? 'Atık hâlâ sızıyor. Devam et.' : 'Bir boruya dokun, döner.'; }
    }
    if (res === 'win') {
      solved = true; outClean.setAttribute('stroke-dashoffset', 0);
      seaStain.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 1600, delay: 900, fill: 'forwards', easing: 'cubic-bezier(.35,0,0,1)' });
      tilesG.querySelectorAll('.tile').forEach(g => { g.style.cursor = 'default'; g.removeAttribute('tabindex'); });
      ar.animate([{ transform: `translate(${GX + N * T + 6}px, ${ay - 34}px) scale(1)` }, { transform: `translate(${GX + N * T + 6}px, ${ay - 34}px) scale(1.08)` }, { transform: `translate(${GX + N * T + 6}px, ${ay - 34}px) scale(1)` }], { duration: 600, delay: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
      if (hint) { hint.classList.add('ok'); hint.textContent = 'Atık arıtmadan geçti. Denize temiz su gidiyor ✓'; }
      win();
    }
  }
  if (done) { // daha önce çözüldüyse çözülmüş göster
    const SOL = { '0,0': 0, '0,1': 0, '1,1': 1, '2,1': 2, '2,2': 0, '3,2': 1 };
    tiles.forEach(t => { const k = t.x + ',' + t.y; if (k in SOL) { t.rot = SOL[k]; t.turns = SOL[k]; t.g.style.transition = 'none'; t.g.style.transform = `rotate(${t.rot * 90}deg)`; } });
  }
  flow();
}
