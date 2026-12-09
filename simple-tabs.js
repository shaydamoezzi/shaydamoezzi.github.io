'use strict';
(() => {
  // Simple view home: Experience, Research, Talks and News as four clear tabs.
  const trail = document.querySelector('.entrance-trajectory');
  const talks = document.querySelector('details.personal-drawer');
  const news = document.querySelector('details.home-updates');
  if (!trail || !talks || !news) return;
  // Research tab: every paper, grouped by year, built from the paper cards so it never drifts out of date.
  const research = document.createElement('section'); research.className = 'home-research'; research.setAttribute('aria-label', 'Research publications');
  const rows = [...document.querySelectorAll('#work details.paper-card[data-paper]')].map(card => {
    const label = card.querySelector('.paper-card-label'), venue = label?.querySelector('strong')?.textContent.trim() || '';
    const role = label?.querySelector('span')?.textContent.trim() || '';
    const title = card.querySelector('.paper-detail h3')?.textContent.trim() || card.querySelector('.paper-plate b')?.textContent.trim() || '';
    const short = card.querySelector('.paper-plate b')?.textContent.trim() || '';
    const blurb = card.querySelector('.paper-plate span')?.textContent.trim() || '';
    const link = card.querySelector('.paper-detail a[href]');
    return { venue, role, title, short, blurb, year: (venue.match(/\d{4}/) || ['Other'])[0], href: link ? link.getAttribute('href') : '#work' };
  });
  [...new Set(rows.map(r => r.year))].sort().reverse().forEach(year => {
    const h = document.createElement('h3'); h.textContent = year; research.append(h);
    const ul = document.createElement('ul');
    rows.filter(r => r.year === year).forEach(r => {
      const li = document.createElement('li'), a = document.createElement('a'); a.href = r.href;
      if (/^https?:/.test(r.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      const t = document.createElement('strong'); t.textContent = r.short || r.title;
      const full = document.createElement('span'); full.className = 'hr-title'; full.textContent = r.blurb || r.title;
      const meta = document.createElement('small'); meta.textContent = r.venue + (r.role ? ' · ' + r.role : '');
      a.append(t, full, meta); li.append(a); ul.append(li);
    });
    research.append(ul);
  });
  const all = document.createElement('a'); all.className = 'hr-all'; all.href = '#work'; all.textContent = 'Open the full Research page \u2197\uFE0E'; research.append(all);
  news.after(research);
  const items = [['exp', 'Experience', trail], ['research', 'Research', research], ['talks', 'Talks', talks], ['news', 'News', news]];
  const bar = document.createElement('div'); bar.className = 'home-tabs'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Experience, research, talks, and news');
  talks.open = true; news.open = true;
  [talks, news].forEach(d => d.classList.add('in-tab'));
  const tabs = items.map(([key, label, panel], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'home-tab tab-' + key; b.textContent = label;
    b.setAttribute('role', 'tab'); b.id = 'home-tab-' + key;
    panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', b.id);
    b.addEventListener('click', () => show(i));
    b.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length; show(n); tabs[n].focus(); }
    });
    bar.append(b); return b;
  });
  trail.before(bar);
  function show(i) {
    items.forEach(([, , panel], n) => { panel.hidden = n !== i; });
    tabs.forEach((b, n) => { b.setAttribute('aria-selected', String(n === i)); b.tabIndex = n === i ? 0 : -1; });
  }
  const fromHash = h => (h === '#talks' ? 2 : h === '#news' ? 3 : -1);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#talks"],a[href="#news"]');
    if (a && !document.body.classList.contains('spatial-mode')) show(fromHash(a.getAttribute('href')));
  }, true);
  addEventListener('hashchange', () => { const i = fromHash(location.hash); if (i >= 0) show(i); });
  show(Math.max(0, fromHash(location.hash)));
})();
