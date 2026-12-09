'use strict';
(() => {
  // Simple view home: Experience, Talks and News & updates as three clear tabs.
  const trail = document.querySelector('.entrance-trajectory');
  const talks = document.querySelector('details.personal-drawer');
  const news = document.querySelector('details.home-updates');
  if (!trail || !talks || !news) return;
  const items = [['exp', 'Experience', trail], ['talks', 'Talks', talks], ['news', 'News & updates', news]];
  const bar = document.createElement('div'); bar.className = 'home-tabs'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Experience, talks, and news');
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
  const fromHash = h => (h === '#talks' ? 1 : h === '#news' ? 2 : -1);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#talks"],a[href="#news"]');
    if (a && !document.body.classList.contains('spatial-mode')) show(fromHash(a.getAttribute('href')));
  }, true);
  addEventListener('hashchange', () => { const i = fromHash(location.hash); if (i >= 0) show(i); });
  show(Math.max(0, fromHash(location.hash)));
})();
