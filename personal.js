'use strict';
(() => {
  const secrets = [...document.querySelectorAll('[data-cafe-secret]')];
  secrets.forEach(secret => {
    secret.addEventListener('toggle', () => {
      if (secret.open) secrets.forEach(other => { if (other !== secret) other.open = false; });
    });
    secret.addEventListener('keydown', event => {
      if (event.key === 'Escape' && secret.open) {
        secret.open = false;
        secret.querySelector('summary').focus();
        event.stopPropagation();
      }
    });
  });
})();
