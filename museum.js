'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const rooms = ['research', 'work', 'news', 'art-room', 'beyond', 'journey', 'observatory'];
  const secretKeys = ['red', 'tea'];
  const storageKey = 'perception-gallery-visit-v1';
  const visited = new Set();
  const discovered = new Set();
  let storageAvailable = true;
  let currentRoom = '';
  const secrets = {
    red: {
      symbol: '✱︎', title: 'A room can be a color.',
      text: 'You found the star. It changes the entrance wall to a warm terracotta; tap it again to return to cream. My Matisse notes keep circling this idea: color can organize a whole space, even when perspective feels almost flat.',
      link: '#art-room', label: 'Spend a little time in the color room ↗︎',
      found: '✱︎ The star: a second color for the entrance.'
    },
    tea: {
      symbol: '⌁', title: 'A small pause for tea.',
      text: 'Before research papers, sometimes there is a teapot. I wrote about Christopher Dresser’s designs and the meeting of form, function, and everyday life. I also spent summers making coffee at Better Buzz in Encinitas. Objects—and the conversations around them—have a way of staying with me.',
      link: '#writing', label: 'Read the teapot essay ↗︎',
      found: '⌁ The teapot: design, coffee, and conversation.'
    }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (Array.isArray(saved?.rooms)) saved.rooms.filter(id => rooms.includes(id)).forEach(id => visited.add(id));
    if (Array.isArray(saved?.secrets)) saved.secrets.filter(id => secretKeys.includes(id)).forEach(id => discovered.add(id));
  } catch { storageAvailable = false; }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({ rooms: [...visited], secrets: [...discovered] })); storageAvailable = true; }
    catch { storageAvailable = false; }
  }
  const initialHints = new Map(all('[data-discovery]').map(el => [el.dataset.discovery, el.textContent]));
  function updateTicket() {
    $('visit-count').textContent = `${visited.size} / ${rooms.length} rooms`;
    $('visitor-pass').setAttribute('aria-label', `Open museum map and visitor ticket, ${visited.size} of ${rooms.length} rooms visited`);
    $('ticket-progress').textContent = visited.size === rooms.length ? 'All rooms visited.' : `${visited.size} of ${rooms.length} rooms visited.`;
    $('discovery-count').textContent = `${discovered.size} / 2`;
    all('[data-room-link]').forEach(link => {
      const seen = visited.has(link.dataset.roomLink);
      link.classList.toggle('visited', seen);
      if (link.dataset.roomLink === currentRoom) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
      const stamp = link.querySelector('.room-stamp');
      stamp.textContent = seen ? '✱︎' : '○';
      stamp.setAttribute('aria-label', seen ? 'Visited' : 'Not visited');
    });
    all('[data-discovery]').forEach(item => {
      const found = discovered.has(item.dataset.discovery);
      item.classList.toggle('found', found);
      item.textContent = found ? secrets[item.dataset.discovery].found : initialHints.get(item.dataset.discovery);
    });
    document.querySelector('.ticket-foot span').textContent = storageAvailable
      ? 'No sign-in, no tracking. Your stamps stay in this browser.'
      : 'No sign-in, no tracking. Stamps are kept for this page visit.';
  }
  function markRoom(id) {
    if (!rooms.includes(id)) return;
    currentRoom = id;
    if (!visited.has(id)) { visited.add(id); persist(); }
    updateTicket();
  }
  const returnFocus = new Map();
  document.addEventListener('museum-route-will-change', () => {
    returnFocus.clear();
    ['museum-map', 'discovery-dialog'].forEach(id => { if ($(id).open) $(id).close(); });
  });
  function openDialog(id, trigger) {
    const dialog = $(id);
    returnFocus.set(id, trigger || document.activeElement);
    dialog.showModal();
    document.dispatchEvent(new Event('gallery-dialog-change'));
  }
  ['museum-map', 'discovery-dialog'].forEach(id => {
    $(id).addEventListener('close', () => {
      document.dispatchEvent(new Event('gallery-dialog-change'));
      const trigger = returnFocus.get(id);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    });
  });
  all('[data-close-dialog]').forEach(button => button.addEventListener('click', () => $(button.dataset.closeDialog).close()));
  all('[data-open-map]').forEach(button => button.addEventListener('click', () => openDialog('museum-map', button)));
  function navigateTo(id) {
    const target = $(id);
    if (!target) return;
    // Clear the return target before closing: navigation should focus the room, not the ticket.
    ['museum-map', 'discovery-dialog'].forEach(dialogId => {
      if ($(dialogId).open) { returnFocus.delete(dialogId); $(dialogId).close(); }
    });
    if (window.GalleryNavigation) {
      window.GalleryNavigation.navigate(id);
      return;
    }
    markRoom(id);
    history.replaceState(null, '', `#${id}`);
    if (id === 'writing') {
      const essay = target.querySelector('details');
      if (essay) essay.open = true;
    }
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  all('[data-room-link]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault(); navigateTo(link.dataset.roomLink);
  }));
  $('wander-button').addEventListener('click', () => {
    const remaining = rooms.filter(id => !visited.has(id));
    const candidates = remaining.length ? remaining : rooms.filter(id => id !== currentRoom);
    navigateTo(candidates[Math.floor(Math.random() * candidates.length)]);
  });
  $('reset-visit').addEventListener('click', () => {
    visited.clear(); discovered.clear(); currentRoom = '';
    $('home').classList.remove('secret-red');
    all('[data-secret="red"]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    persist(); updateTicket();
  });
  // A stamp records an intentionally opened room, not a section passed while scrolling.
  document.addEventListener('museum-room-enter', event => {
    if (rooms.includes(event.detail.id)) markRoom(event.detail.id);
    else { currentRoom = ''; updateTicket(); }
  });
  if (window.GalleryNavigation) markRoom(window.GalleryNavigation.currentRoom);
  else markRoom(location.hash.slice(1));
  all('[data-secret="red"]').forEach(button => button.setAttribute('aria-pressed', 'false'));
  all('[data-secret]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.secret, secret = secrets[key];
    if (!secret) return;
    if (key === 'red') {
      const red = $('home').classList.toggle('secret-red');
      button.setAttribute('aria-pressed', String(red));
      // Once discovered, the star is simply a wall-color switch.
      if (discovered.has('red')) return;
    }
    discovered.add(key); persist(); updateTicket();
    $('discovery-number').textContent = '';
    $('discovery-symbol').textContent = secret.symbol;
    $('discovery-title').textContent = secret.title; $('discovery-text').textContent = secret.text;
    $('discovery-link').href = secret.link; $('discovery-link').textContent = secret.label;
    openDialog('discovery-dialog', button);
  }));
  $('discovery-link').addEventListener('click', event => {
    const href = $('discovery-link').getAttribute('href');
    if (href.startsWith('#')) { event.preventDefault(); navigateTo(href.slice(1)); }
  });
  all('a[href="#art-credits"]').forEach(link => link.addEventListener('click', () => { $('art-credits').open = true; }));
  if (location.hash === '#art-credits') $('art-credits').open = true;
  updateTicket();
})();
