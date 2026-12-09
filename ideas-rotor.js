'use strict';
(() => {
  // Research ideas as a landscape: drifting islands on a contour map. No numbering, no cards. Pick a place to read it.
  const root = document.getElementById('idea-rotor');
  if (!root) return;
  const ideas = [...document.querySelectorAll('#observatory [data-idea]')].map(d => ({
    id: d.dataset.idea, title: d.querySelector('h3').textContent, body: d.querySelector('p').textContent
  }));
  if (!ideas.length) return;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  const sv = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a || {}) n.setAttribute(k, a[k]); return n; };
  const spots = [[.22, .27], [.74, .22], [.28, .72], [.76, .7]];
  const tones = ['#c97b5e', '#7f9c85', '#8b78a8', '#c7a449'];

  root.textContent = '';
  const field = el('div', 'il-field'); field.id = 'rotor-ring'; field.setAttribute('role', 'group'); field.setAttribute('aria-label', 'Research ideas. Choose a place on the map to read about it.');
  const map = sv('svg', { class: 'il-map', 'aria-hidden': 'true' });
  field.append(map);
  const islands = ideas.map((idea, i) => {
    const b = el('button', 'il-island'); b.type = 'button';
    b.style.setProperty('--x', spots[i % 4][0] * 100 + '%'); b.style.setProperty('--y', spots[i % 4][1] * 100 + '%');
    b.style.setProperty('--t', tones[i % 4]); b.style.setProperty('--d', (i * -3.1) + 's');
    b.setAttribute('aria-pressed', 'false');
    const wrap = el('span', 'il-wrap'); wrap.setAttribute('aria-hidden', 'true');
    wrap.append(el('i', 'il-halo'), el('i', 'il-halo il-halo2'), el('i', 'il-blob'), el('i', 'il-mote'), el('i', 'il-mote il-mote2'), el('i', 'il-mote il-mote3'));
    b.append(wrap, el('span', 'il-label', idea.title));
    const heat = on => () => { const g = map.querySelector(`.il-contours g[data-i="${i}"]`); if (g) g.classList.toggle('hot', on); b.classList.toggle('is-hot', on); };
    ['pointerenter', 'focus'].forEach(t => b.addEventListener(t, heat(true)));
    ['pointerleave', 'blur'].forEach(t => b.addEventListener(t, heat(false)));
    b.addEventListener('click', () => choose(i));
    field.append(b); return b;
  });
  const reader = el('div', 'il-reader'); reader.setAttribute('aria-live', 'polite');
  root.append(field, reader);
  let current = -1;
  function choose(i) {
    current = current === i ? -1 : i;
    islands.forEach((b, k) => { b.classList.toggle('is-open', k === current); b.setAttribute('aria-pressed', String(k === current)); });
    reader.textContent = '';
    reader.classList.toggle('is-empty', current < 0);
    if (current < 0) return;
    const h = el('h3', null, ideas[current].title), p = el('p', null, ideas[current].body);
    reader.append(h, p);
    reader.classList.remove('is-new'); void reader.offsetWidth; reader.classList.add('is-new');
  }
  choose(-1);
  // click anywhere else on the screen to put the reading away
  document.addEventListener('click', e => { if (current >= 0 && !e.target.closest('.il-island, .il-reader')) choose(current); });

  // contour rings around each island, drawn to the field's real size
  function ring(cx, cy, r, seed) {
    const pts = [], N = 16;
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2, w = 1 + .13 * Math.sin(a * 3 + seed) + .08 * Math.sin(a * 5 + seed * 2.3);
      pts.push([cx + Math.cos(a) * r * w * 1.15, cy + Math.sin(a) * r * w * .86]);
    }
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let k = 0; k < N; k++) {
      const p0 = pts[(k - 1 + N) % N], p1 = pts[k], p2 = pts[(k + 1) % N], p3 = pts[(k + 2) % N];
      d += `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    return d + 'Z';
  }
  function draw() {
    const w = field.clientWidth, h = field.clientHeight; if (!w || !h) return;
    map.setAttribute('viewBox', `0 0 ${w} ${h}`); map.textContent = '';
    const base = Math.min(w, h) * .1;
    const c = ideas.map((_, i) => [spots[i % 4][0] * w, spots[i % 4][1] * h]);
    const g = sv('g', { class: 'il-contours' });
    c.forEach(([x, y], i) => { const gi = sv('g', { 'data-i': i }); gi.style.setProperty('--t', tones[i % 4]); gi.style.transformOrigin = `${x}px ${y}px`; for (let k = 1; k <= 5; k++) { const p = sv('path', { d: ring(x, y, base * (.9 + k * .42), i * 1.7 + k * .4), style: `opacity:${(.55 - k * .07).toFixed(2)};--k:${k}` }); gi.append(p); } g.append(gi); });
    map.append(g);
    // a faint dotted route linking the places
    const order = [0, 1, 3, 2].filter(i => c[i]);
    let d = ''; order.forEach((i, k) => { const [x, y] = c[i]; if (!k) d = `M${x} ${y}`; else { const [px, py] = c[order[k - 1]]; d += `Q${(px + x) / 2 + (k % 2 ? 24 : -24)} ${(py + y) / 2 + 18} ${x} ${y}`; } });
    map.append(sv('path', { d, class: 'il-route' }));
    // drifting specks
    for (let k = 0; k < 18; k++) map.append(sv('circle', { cx: (k * 137.5 % 100) / 100 * w, cy: (k * 61.8 % 100) / 100 * h, r: .8 + (k % 3) * .5, class: 'il-speck' }));
  }
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(field); else addEventListener('resize', draw);
  // gentle parallax toward the pointer
  field.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = field.getBoundingClientRect();
    field.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    field.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  field.addEventListener('pointerleave', () => { field.style.setProperty('--px', 0); field.style.setProperty('--py', 0); });
})();
