'use strict';
(() => {
  const cards = [...document.querySelectorAll('[data-paper]')];
  const dialog = document.getElementById('paper-dialog');
  const copy = document.getElementById('paper-dialog-copy');
  let active = 0, opener = null;
  const visibleCards = () => cards.filter(card => !card.hidden);
  function showCard(card) {
    active = cards.indexOf(card);
    // Clone only trusted local markup; no remote HTML or user content is inserted.
    copy.replaceChildren(card.querySelector('.paper-detail').cloneNode(true));
    const details = copy.querySelector('.paper-detail');
    details.classList.add('paper-detail-visible');
    document.getElementById('paper-dialog-title').textContent = (card.querySelector('.paper-plate b')||card.querySelector('.paper-card-label strong')).textContent;
    const available = visibleCards();
    document.getElementById('paper-position').textContent = `${available.indexOf(card) + 1} / ${available.length}`;
    document.getElementById('paper-previous').disabled = available.length < 2;
    document.getElementById('paper-next').disabled = available.length < 2;
    dialog.scrollTop = 0;
  }
  function openCard(card, trigger) {
    opener = trigger;
    showCard(card);
    dialog.showModal();
    document.getElementById('paper-dialog-close').focus();
    document.dispatchEvent(new Event('gallery-dialog-change'));
  }
  window.PaperCollection = { open(key, trigger) {
    const card = cards.find(item => item.dataset.paper === key);
    if (card) { if (card.hidden) document.querySelector('[data-paper-filter="all"]').click(); openCard(card, trigger); }
  } };
  function nextCard(direction) {
    const available = visibleCards();
    const i = available.indexOf(cards[active]);
    showCard(available[(i + direction + available.length) % available.length]);
  }
  cards.forEach(card => {
    const summary = card.querySelector('summary');
    summary.addEventListener('click', event => { event.preventDefault(); openCard(card, summary); });

  });
  document.querySelectorAll('[data-paper-filter]').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.paperFilter;
    cards.forEach(card => { card.hidden = filter !== 'all' && !card.querySelector('.paper-card-label').textContent.includes(filter); });
    document.querySelectorAll('[data-paper-filter]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  }));
  document.getElementById('paper-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { opener?.focus({ preventScroll: true }); document.dispatchEvent(new Event('gallery-dialog-change')); });
  document.getElementById('paper-previous').addEventListener('click', () => nextCard(-1));
  document.getElementById('paper-next').addEventListener('click', () => nextCard(1));
  document.addEventListener('museum-route-will-change', () => { opener = null; if (dialog.open) dialog.close(); });
})();
