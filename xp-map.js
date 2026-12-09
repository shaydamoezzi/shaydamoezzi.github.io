'use strict';
(() => {
  // Experience as one continuous line drawing, earliest to most recent, with a point for each chapter.
  const entries = [
    { id: 'northeastern', name: 'Northeastern University', short: 'Northeastern', role: 'Computer Engineering PhD candidate · Augmented Cognition Lab', when: '2024–present', tc: '2024 · NOW', note: 'Advised by Prof. Sarah Ostadabbas. PhD candidacy achieved October 2025.', link: ['Augmented Cognition Lab ↗︎', 'https://ostadabbas.sites.northeastern.edu/'], c: '#46684f' },
    { id: 'amazon', name: 'Amazon Prime Video', short: 'Amazon Prime Video', role: 'Applied Scientist Intern', when: 'Jun–Nov 2026', tc: '2026 · JUN–NOV', note: 'Text-to-video evaluation, VLMs as judges, and grounded verification of state changes.', c: '#b4543b' },
    { id: 'eth', name: 'ETH Zürich AI Institute', short: 'ETH Zürich', role: 'Research Fellow', when: 'Summer 2023', tc: '2023 · SUMMER', c: '#c7a449', ink: '#2e2616' },
    { id: 'imperial', name: 'Imperial College London', short: 'Imperial College London', role: 'Exchange Student', when: 'Winter 2023', tc: '2023 · WINTER', c: '#8b78a8' },
    { id: 'jpl', name: 'NASA Jet Propulsion Laboratory', short: 'NASA JPL', role: 'Co-Op · Mars Curiosity Rover Team', when: 'Summer & Fall 2022', tc: '2022 · SUMMER–FALL', c: '#d9a08a', ink: '#3a2118' },
    { id: 'mit', name: 'MIT', short: 'MIT', role: 'BS in Computer Science', when: '2020–2024', tc: '2020 – 2024', c: '#3f5f86' }
  ];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs || {}) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; return n; };
  // smooth line through points (Catmull-Rom to cubic Bezier)
  function curve(p) {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    return d;
  }

  function build(host) {
    host.textContent = '';
    const map = el('div', 'xp-map xc-map'); map.setAttribute('role', 'group'); map.setAttribute('aria-label', 'Experience as a line from earliest to most recent. Choose a point to read about it.');
    const head = el('div', 'xp-head'); head.append(el('h2', null, 'Experience'));
    const canvas = el('div', 'ln-canvas');
    const detail = el('div', 'xp-detail'); detail.setAttribute('aria-live', 'polite');
    const pager = el('div', 'xp-pager');
    const prev = el('button', null, '←︎ Earlier'); prev.type = 'button'; const next = el('button', null, 'Later →︎'); next.type = 'button';
    pager.append(prev, next);
    map.append(head, canvas, detail, pager); host.append(map);
    let index = 0, nodes = [], lastW = 0, opened = false;
    detail.hidden = true; pager.hidden = true;
    const reveal = () => { if (!opened) { opened = true; detail.hidden = false; pager.hidden = false; } };
    const order = entries.map((_, i) => i).reverse(); // earliest first along the line

    function draw() {
      const w = Math.max(280, Math.round(canvas.clientWidth || host.clientWidth || 600));
      lastW = w;
      const vertical = w < 460, n = entries.length;
      const h = vertical ? 56 * n + 8 : 190;
      canvas.textContent = '';
      const svg = sv('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'ln-svg', 'aria-hidden': 'false' });
      const pts = order.map((ei, k) => vertical
        ? [20, 26 + k * 56]
        : [w * (.08 + .84 * k / (n - 1)), h * (k % 2 ? .44 : .58)]);
      // fine secondary strokes for a loose, drawn feel
      const off = (dx, dy) => pts.map(p => [p[0] + dx, p[1] + dy]);
      const ghost1 = sv('path', { d: curve(off(vertical ? 9 : 0, vertical ? 0 : 5)), class: 'ln-ghost ln-g1' });
      const ghost2 = sv('path', { d: curve(off(vertical ? -7 : 0, vertical ? 0 : -5)), class: 'ln-ghost ln-g2' });
      const main = sv('path', { d: curve(pts), class: 'ln-main' });
      if (vertical) svg.append(main); else svg.append(ghost1, ghost2, main);
      // little tick marks along the line
      nodes = order.map((ei, k) => {
        const en = entries[ei], [x, y] = pts[k];
        const g = sv('g', { class: 'ln-node', tabindex: '0', role: 'button', 'aria-label': `${en.name}, ${en.when}`, 'aria-pressed': 'false' });
        g.style.setProperty('--c', en.c);
        g.append(sv('circle', { cx: x, cy: y, r: 26, class: 'ln-hit' }), sv('circle', { cx: x, cy: y, r: 11, class: 'ln-ring' }), sv('circle', { cx: x, cy: y, r: 4.5, class: 'ln-dot' }));
        const high = !vertical && y < h / 2;
        const anchor = vertical ? 'start' : 'middle';
        const lx = vertical ? 54 : x;
        const ny = vertical ? y - 1 : high ? y - 30 : y + 36;
        const t = sv('text', { x: lx, y: ny, 'text-anchor': anchor, class: 'ln-name' }, en.short);
        const t2 = sv('text', { x: lx, y: ny + 17, 'text-anchor': anchor, class: 'ln-year' }, en.tc);
        g.append(t, t2);
        const act = () => { reveal(); pick(ei, false); };
        g.addEventListener('click', act);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
        svg.append(g); return { g, ei };
      });
      canvas.append(svg);
      if (!reduced.matches) { (vertical ? [main] : [main, ghost1, ghost2]).forEach((p, i) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = `stroke-dashoffset ${1.9 + i * .3}s ease-out`; p.style.strokeDashoffset = 0; }); }
      mark();
    }
    function mark() { nodes.forEach(({ g, ei }) => { g.classList.toggle('is-picked', ei === index); g.setAttribute('aria-pressed', String(ei === index)); }); }
    function pick(i) {
      index = (i + entries.length) % entries.length;
      const en = entries[index];
      mark();
      detail.textContent = ''; detail.style.animation = 'none'; void detail.offsetWidth; detail.style.animation = '';
      detail.append(el('span', 'xp-when', en.when));
      const h = el('h3'); const a = el('a'); a.href = '#institution-' + en.id; a.textContent = en.name; a.style.font = 'inherit'; a.style.color = 'inherit'; a.style.textDecoration = 'none'; h.append(a); detail.append(h);
      detail.append(el('p', null, en.role));
      if (en.note) detail.append(el('small', null, en.note));
      if (en.link) { const l = el('a', 'xp-open', en.link[0]); l.href = en.link[1]; detail.append(l); }
    }
    prev.addEventListener('click', () => { reveal(); pick(index + 1); }); // earlier = later in the array
    next.addEventListener('click', () => { reveal(); pick(index - 1); });
    pick(0);
    draw();
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { const cw = canvas.clientWidth; if (cw > 0 && Math.abs(cw - lastW) > 2) draw(); }, 120); }).observe(canvas);
  }
  document.querySelectorAll('[data-xp-map]').forEach(host => {
    build(host);
    host.parentElement?.querySelectorAll(':scope > .career-timeline').forEach(n => { n.hidden = true; });
  });
})();
