/* ==========================================================================
   CLOCK — Live Asia/Kathmandu time (visibility-paused)
   ========================================================================== */
(() => {
  'use strict';

  const clockEl = document.getElementById('ktmClock');
  if (!clockEl) return;

  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const tick = () => {
    clockEl.textContent = `KTM ${fmt.format(new Date())}`;
  };

  let timer = null;
  const start = () => {
    tick();
    if (!timer) timer = setInterval(tick, 1000);
  };
  const stop = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  start();
})();
