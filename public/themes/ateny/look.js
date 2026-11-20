'use strict';
// Ateny: wygląd planszy (look) i przyroda (nature) — tylko to, co różni się od Antyku.
// Powietrze Attyki jest jaśniejsze i bardziej srebrne niż w Lakonii (mgiełka nad terenem za tylnymi krawędziami,
// ta sama barwa co w górach z landscape.js), makia i lasy z daleka szarsze, daleki plan suchszy. Faktury zostają
// z Antyku (baza 'sparta-textures', ten sam kod pikseli), więc look.far działa tylko wtedy, gdy faktur brak —
// z fakturami silnik bierze średnie barwy faktur (core/terrain.js). Laserunku (look.tint) nie dajemy: suchość Attyki
// niosą obrazy tła (płowa trawa i terra rossa u stóp wzgórz, równiny z oliwkami), a laserunek przyciemniałby też miasto.
// Cień pomnika: Tyrannobójcy (monument.js) stoją na tych samych stopniach co posąg Antyku (1.84 × 1.84 pola od
// (22.58, 22.58)), ale grupa jest niższa (ok. 109 px wobec ok. 135), więc miękki cień leży na obrysie stopni i jest
// krótszy (h 84 zamiast 90). Stopnie i postument mają własne cienie w warstwie ground (monument.js).
// Wypiek (look.bake) zostaje z Antyku: ziarno 0.14 zamiast 0.2 nie zmieniało brązu grupy na zrzutach 1:1, a zmieniłoby
// faktury wszystkich miejsc Aten.
// Przyroda: kraj oliwek (święte oliwki moriai), sosny alepskiej i platanów nad wodą (Kimon obsadził agorę
// platanami); cyprysów mniej niż w Lakonii.
KISThemes.register('ateny', {
  look: {
    haze: [192, 203, 208],
    forest: [76, 86, 56],
    far: { grass: [152, 154, 92], dry: [186, 170, 112], rock: [176, 168, 150] },
    monumentShadow: [22.55, 22.55, 1.9, 1.9, 84, 0.25],
  },
  nature: {
    // v — losowanie pola (0–1), grove — pole gaju, has(rodzaj) — czy styl ma ten rysunek
    pickTree: (v, grove, has) => (grove ? (v > 0.86 ? 'cypress' : 'olive')
      : v > 0.84 ? 'cypress'
        : v > 0.62 && has('pine') ? 'pine'
          : v > 0.52 && has('oak') ? 'oak'
            : 'olive'),
    pickFront: (v, has) => (v > 0.86 ? 'cypress' : v > 0.66 && has('pine') ? 'pine' : 'olive'),
  },
});

// Góry na stronie podglądu przyrody (/dev/nature.html, także ?mtn=1). Ta strona wczytuje tylko grupy art, nature
// i theme, bez landscape.js Aten, więc A.mountain byłby tam górą Tajgetu z antyk/nature.js (i malowałby do bazy
// 'sparta-nature'). Gdy landscape.js Aten nie ma na liście plików strony, podstawiamy A.mountain, który przy
// pierwszym wywołaniu dociąga landscape.js, a do tego czasu oddaje puste grupy i wypełnia je górami Attyki
// (ta sama fabryka i ta sama baza 'kis-nature-ateny' co na mapie). Strony, które gór nie rysują, niczego nie wczytują.
(() => {
  const A = window.Art;
  const boot = window.KISBoot;
  const FILE = 'themes/ateny/landscape.js';
  if (!A || !boot || !Array.isArray(boot.files) || boot.files.includes(FILE) || typeof A.mountain !== 'function') return;
  const wait = [];
  let n = 0;
  let loading = false;
  const pend = (d) => {
    window.NatureMountainsPending = Math.max(0, (Number(window.NatureMountainsPending) || 0) + d);
  };
  function lazy(...args) {
    if (A.mountain !== lazy) return A.mountain(...args);
    const id = `w${n++}`;
    wait.push([id, args]);
    pend(1);
    if (!loading) {
      loading = true;
      const s = document.createElement('script');
      s.src = new URL(FILE, boot.root).href;
      s.onload = () => {
        const real = A.mountain;
        const list = wait.splice(0);
        if (real === lazy) {
          console.warn('[ateny] landscape.js bez A.mountain — podgląd bez gór');
          pend(-list.length);
          return;
        }
        // Nasze zamówienia oddajemy kolejce gór z landscape.js: ona sama ustawia NatureMountainsPending (liczbę
        // bezwzględną), więc najpierw zdejmujemy swoje, a w tym samym zadaniu zamawiamy góry i podmieniamy puste grupy.
        pend(-list.length);
        const out = list.map(([key, a]) => [key, real(...a)]);
        for (const [key, svg] of out) {
          for (const g of document.querySelectorAll(`g[data-at-wait="${key}"]`)) {
            g.innerHTML = svg;
            g.removeAttribute('data-at-wait');
          }
        }
      };
      s.onerror = () => {
        console.warn('[ateny] nie wczytano landscape.js — podgląd bez gór');
        pend(-wait.splice(0).length);
      };
      document.head.append(s);
    }
    return `<g data-at-wait="${id}"></g>`;
  }
  A.mountain = lazy;
})();
