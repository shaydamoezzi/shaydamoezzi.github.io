'use strict';
(() => {
  const KEY = 'museum-evening';
  const body = document.body;
  let on = false;
  try { on = localStorage.getItem(KEY) === 'true'; } catch {}
  const buttons = [];
  document.querySelectorAll('[data-motion-toggle]').forEach(m => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.eveningToggle = '';
    m.after(b); buttons.push(b); b.addEventListener('click', () => set(!on, true));
  });
  const paintings = [...document.querySelectorAll('.spatial-painting')];
  paintings.forEach(fig => {
    const lamp = document.createElement('i'); lamp.className = 'lamp'; lamp.setAttribute('aria-hidden', 'true');
    const sheen = document.createElement('b'); sheen.className = 'sheen'; sheen.setAttribute('aria-hidden', 'true');
    const img = fig.querySelector('img');
    fig.prepend(lamp); img.after(sheen);
    const fit = () => { sheen.style.height = img.offsetHeight + 'px'; };
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(img); fit();
    fig.addEventListener('pointermove', e => {
      const r = img.getBoundingClientRect();
      fig.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      fig.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
    fig.addEventListener('pointerleave', () => { fig.style.removeProperty('--mx'); fig.style.removeProperty('--my'); });
  });
  function set(value, user) {
    on = value;
    body.classList.toggle('evening', on);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#1a1612' : '#eee9df');
    buttons.forEach(b => { b.textContent = on ? 'Daylight' : 'After hours'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Switch to daylight' : 'Switch to museum after hours and light the paintings'); });
    paintings.forEach(f => f.classList.remove('lit'));
    if (on) paintings.forEach((f, i) => setTimeout(() => { if (body.classList.contains('evening')) { f.classList.add('lit', 'is-switching'); setTimeout(() => f.classList.remove('is-switching'), 1400); } }, 700 + i * 420));
    if (user) { try { localStorage.setItem(KEY, String(on)); } catch {} }
  }
  set(on, false);
})();
