'use strict';
// Naparstkowo: widok mapy dla lalki (spec §A.5, §C.0). Przy zdarzeniu kis-view (core/app.js po przesunięciu i zoomie):
//   --np-fb na <html>   powiększenie postaci przy oddaleniu (ten sam wzór co silnik: farScale(k) w krokach 0,02);
//                       rig.css daje nim kontrskalę przy pracy (kontakt narzędzia z miejscem) i tempo chodu (--np-tm)
//   html.np-near        k ≥ 1,2: przebieg obrysów z daleka (np-ol) jest zbędny i rig.css go chowa
// Przekazanie rekwizytu miejsca: część miejsca z data-np-prop="<rola>" dostaje klasę np-taken (rig.css: niewidoczna),
// gdy na mapie pracuje skrzat z data-role="<rola>", bo klip rysuje wtedy tę część sam i porusza nią w rytmie dłoni.
// Tylko role zgłoszone przez klip: NapRig.takes('form-a', 'form-b', …) (bez klipu część miejsca zostaje widoczna).
// Pary (fit-a, fit-b) prowadzi rdzeń (cfg.pairs w rig.js). Nic tu nie działa na stronach /dev/ ani w innym stylu.
(() => {
  const R = window.NapRig;
  if (!R || typeof document === 'undefined') return;
  const html = document.documentElement;
  const isMap = !/\/dev\//.test(location.pathname || '');
  const mine = () => html.dataset.theme === 'naparstkowo' || (html.dataset.themeBase || '').split(/\s+/).includes('naparstkowo');
  const farScale = (k) => Math.min(1.5, Math.max(1, 0.68 / k)); // jak figure.farScale w art.js
  const fbOf = (k) => Math.max(1, Math.round(farScale(k) * 50) / 50);
  R.fbOf = fbOf;
  const roles = (R.takenRoles ||= new Set());
  R.takes = (...list) => { for (const r of list) roles.add(r); };
  if (!isMap) return;

  let lastFb = 0;
  let lastNear = null;
  window.addEventListener('kis-view', ({ detail }) => {
    if (!mine() || !detail?.k) return;
    const fb = fbOf(detail.k);
    if (fb !== lastFb) {
      lastFb = fb;
      html.style.setProperty('--np-fb', String(fb));
    }
    const near = detail.k >= 1.2;
    if (near !== lastNear) {
      lastNear = near;
      html.classList.toggle('np-near', near);
    }
  });

  // ---------- przekazanie rekwizytu miejsca ----------
  function handoff() {
    if (!mine()) return;
    const busy = new Set([...document.querySelectorAll('.w[data-role]')].map((w) => w.dataset.role).filter((r) => roles.has(r)));
    for (const el of document.querySelectorAll('[data-np-prop]')) {
      const on = busy.has(el.getAttribute('data-np-prop'));
      if (el.classList.contains('np-taken') !== on) el.classList.toggle('np-taken', on);
    }
  }
  let queued = false;
  const kick = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      handoff();
    });
  };
  if (typeof MutationObserver !== 'undefined') {
    // data-role zmienia się przy dojściu na stanowisko i odejściu; nowe węzły miejsc (przerysowanie) też liczą się od nowa
    new MutationObserver(kick).observe(html, { subtree: true, attributes: true, attributeFilter: ['data-role', 'data-np-prop'] });
  }
  setInterval(kick, 4000);
})();
