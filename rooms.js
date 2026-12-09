'use strict';
(() => {
  const views = [...document.querySelectorAll('[data-room-view]')];
  const names = { home: 'Shayda Moezzi', research: 'Research questions', work: 'Research', news: 'News', 'art-room': 'Gallery', beyond: 'Writing', journey: 'Experience', observatory: 'Interactive studies', about: 'About Shayda' };
  const bar = document.getElementById('room-wayfinding');
  let activeId = '';
  function resolve(id) {
    const target = document.getElementById(id || 'home');
    const view = target?.closest('[data-room-view]');
    return view ? { target, view } : { target: document.getElementById('home'), view: document.getElementById('home') };
  }
  function navigate(id = 'home', { historyMode = 'push', focus = true } = {}) {
    if (window.SpatialMuseum?.active) { window.SpatialMuseum.navigate(id, { historyMode, focus }); return; }
    const { target, view } = resolve(id);
    document.dispatchEvent(new Event('museum-route-will-change'));
    const changed = activeId !== view.id;
    // Stop video/audio when leaving a room; each new view starts at its own entrance.
    if (changed) document.querySelectorAll('video,audio').forEach(media => media.pause());
    views.forEach(section => {
      const active = section === view;
      section.classList.toggle('is-active', active);
      section.hidden = !active;
    });
    activeId = view.id;
    document.body.dataset.room = activeId;
    bar.hidden = activeId === 'home';
    document.getElementById('current-room-label').textContent = names[activeId];
    document.title = activeId === 'home' ? 'Shayda Moezzi' : `${names[activeId]} · Shayda Moezzi`;
    document.querySelectorAll('.site-header nav a').forEach(link => {
      const selected = resolve(link.hash.slice(1)).view === view;
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const hash = `#${target.id}`;
    if (historyMode !== 'none' && location.hash !== hash) {
      history[historyMode === 'replace' ? 'replaceState' : 'pushState'](null, '', hash);
    }
    if (target.tagName === 'DETAILS') target.open = true;
    if (target.id === 'writing') {
      const firstEssay = target.querySelector('details');
      if (firstEssay) firstEssay.open = true;
    }
    // Also reveal any disclosures enclosing an old deep link.
    let parent = target.parentElement;
    while (parent && parent !== view) {
      if (parent.tagName === 'DETAILS') parent.open = true;
      parent = parent.parentElement;
    }
    if (focus) {
      const focusTarget = target === view ? view.querySelector('h1,h2') || view : target;
      focusTarget.setAttribute('tabindex', '-1');
      focusTarget.focus({ preventScroll: true });
    }
    if (target === view) window.scrollTo({ top: 0, behavior: 'instant' });
    else target.scrollIntoView({ block: 'start', behavior: 'instant' });
    document.dispatchEvent(new CustomEvent('museum-room-enter', { detail: { id: activeId } }));
    document.dispatchEvent(new Event('gallery-dialog-change'));
  }
  window.GalleryNavigation = { navigate, get currentRoom() { return activeId; } };
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hasAttribute('download')) return;
    const id = link.getAttribute('href').slice(1);
    if (id === 'main-content') return;
    if (!document.getElementById(id)) return;
    event.preventDefault(); navigate(id);
  });
  // Native Back/Forward and pasted fragment URLs restore the corresponding room.
  window.addEventListener('popstate', () => {
    if (location.hash === '#main-content') return;
    navigate(location.hash.slice(1), { historyMode: 'none' });
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#main-content') return;
    const { view } = resolve(location.hash.slice(1));
    if (view.id !== activeId) navigate(location.hash.slice(1), { historyMode: 'none' });
  });
  navigate(location.hash.slice(1) || 'home', { historyMode: 'none', focus: false });
})();
