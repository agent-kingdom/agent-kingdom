'use strict';
// Sympozjon: śpi na plecach na ziemi, głową w lewo (FIG.sleepHead), na posłaniu i pod kocem w kolorze drużyny. Klatka
// piersiowa i koc unoszą się w oddechu co 4,5 s; co jakiś czas drapie się po nosie i zmienia ułożenie, podciągając
// kolana pod kocem. Sztandaru w obozie nie ma.
(() => {
  const R = window.AtRig;
  if (!R) return;

  const DUR = 36;
  const BREATH = 4.5;
  // Układ: lalka obrócona o −90° wokół stóp, więc punkt (x, y) lalki leży na ziemi w (7,5 + y, −4 − x).
  // Dłoń płasko na brzuchu pod kocem, palcami ku stopom. Z boku przedramię widać w rzucie, więc gdy nadgarstek leżał
  // tuż pod brzegiem koca (−22,2), przedramię stało prawie pionowo nad łokciem, a dłoń łamała się w nadgarstku o 77°
  // i sterczała nad kocem. Nadgarstek głębiej pod kocem: łokieć leży na posłaniu, ręka zgięta o ok. 40°, nadgarstek ok. 45°.
  const BELLY = { handN: [1.7, -19.8], handNa: 4 };
  // Dłoń na piersi, palcami ku szyi. Nadgarstek niżej na mostku: przy nadgarstku pod szyją (−27,2) łokieć składał się
  // o 120°, a dłoń łamała się o −56°; teraz łokieć ok. 115°, nadgarstek ok. −46°, dłoń leży na klatce.
  const CHEST = { handN: [3.0, -26.2], handNa: -162 };
  const LIE = {
    rot: -90, root: [7.5, -4], hip: [0, -19.5], shadow: [-11.5, 2.05, 0.8], skirt: 0, skirtS: [0.72, 1],
    // Nogi lekko ugięte pod kocem, dalsza ręka leży wzdłuż ciała na posłaniu, a spódnica nie wystaje znad koca. Przy
    // stopach o 0,7 u bliżej bioder kolana przebijały koc nad udami; palce opuszczone (14°), żeby nie wyszły nad namiot.
    // Bliższa stopa 0,25 u ku biodrom: silnik prostuje lekko obniżoną miednicę (STAND_EASE), więc przy (−2,4, 0) noga
    // stała wyprostowana na granicy zasięgu (o 0,05 u za daleko), a teraz ugina się odrobinę jak dalsza.
    footN: [-2.4, -0.25], footNa: 14, footF: [-2.8, -0.4], footFa: 14, handF: [0.5, -19.8], handFa: 4, ...BELLY, lean: 0, head: 5,
  };
  const breath = (t0, n, lean0, head0, more = 0) => Array.from({ length: n * 2 }, (_, i) => ({
    t: t0 + ((i + 1) * BREATH) / 2,
    lean: lean0 + (i % 2 ? 0 : 1.1 + more), // oddech to klatka piersiowa: głowa zostaje na wałku
    head: head0 - (i % 2 ? 0 : 0.9),
  }));

  const keys = [
    { t: 0, ...LIE },
    ...breath(0, 2, 0, 5), // do 9 s
    // drapie się po nosie i wraca dłonią na brzuch
    { t: 9.8, handN: [4.8, -28.6], handNa: -160, head: 3 },
    { t: 10.6, handN: [5, -31.6], handNa: -200, head: 1 },
    { t: 10.9, handN: [4.7, -32.2] },
    { t: 11.2, handN: [5.1, -31.5] },
    { t: 11.5, handN: [4.7, -32.2] },
    { t: 11.8, handN: [5.1, -31.5] },
    { t: 12.2, handN: [4.8, -28.6], handNa: -160, head: 4 },
    { t: 13.5, ...BELLY, lean: 0, head: 5 },
    ...breath(13.5, 1, 0, 5), // do 18 s
    // zmienia ułożenie: głęboki wdech, tułów i głowa skręcają się, dłoń przechodzi na pierś
    { t: 19.2, lean: 6, head: 11, ...CHEST, hipa: -3 },
    { t: 20.3, lean: 5, head: 13, hipa: -4 },
    { t: 21, lean: 4, head: 12 },
    ...breath(21, 2, 4, 12), // do 30 s
    { t: 31, lean: 5, head: 8, hipa: -2 },
    { t: 32, lean: 0, head: 5, hipa: 0, ...BELLY },
    { t: 34, lean: 1.1, head: 4.1 },
    { t: 36, ...LIE, hipa: 0 },
  ];

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const WOOL = [120, 96, 70]; // surowa wełna przebija przez farbę, więc koc nie wygląda jak plastik
  const mix = (c, k) => { // k > 0 ku bieli, k < 0 ku czerni
    const v = hex(c).map((x, i) => {
      const w = x * 0.78 + WOOL[i] * 0.22;
      return Math.round(k > 0 ? w + (255 - w) * k : w * (1 + k));
    });
    return `rgb(${v.join(',')})`;
  };

  // Posłanie: wełniany płat rozłożony na macie, koniec pod głową zwinięty w wałek.
  function bed({ team }) {
    const c = team || '#b3261e';
    return `<path d="M-32.5,-2.2 Q-33.6,.2 -32.6,2.6 Q-10,3.8 10.6,2.8 Q11.8,.2 10.4,-2.2 Q-11,-3.4 -32.5,-2.2 Z" fill="${mix(c, -0.28)}"/>`
      + `<path d="M-32,-2 Q-32.8,-.2 -32,1.7 Q-10,2.7 10.2,1.9 Q11,.1 10,-2 Q-11,-3 -32,-2 Z" fill="${mix(c, 0)}"/>`
      + `<path d="M-30,1.1 Q-12,1.9 8.6,1.2 M-30,-.6 Q-10,-.1 9,-.7" fill="none" stroke="${mix(c, -0.3)}" stroke-width=".28" opacity=".6"/>`
      + `<ellipse cx="-29.5" cy="-1.2" rx="5.4" ry="2.5" fill="${mix(c, -0.14)}" stroke="${mix(c, -0.32)}" stroke-width=".14"/>`
      + `<path d="M-33.6,-1.6 Q-29.5,-3.2 -25.4,-1.8" fill="none" stroke="${mix(c, 0.22)}" stroke-width=".35" opacity=".7"/>`;
  }
  // Koc od pasa po stopy; górna krawędź idzie po ciele, przy palcach niski namiot, przy piersi wywinięty brzeg.
  function cover({ team }) {
    const c = team || '#b3261e';
    const d = 'M-17,1.2 C-17.8,-1.8 -17.6,-5 -16.4,-6.7 C-13.4,-7.2 -10,-6.7 -7.2,-6.2 C-5.4,-6 -3.4,-6.35 -1.6,-5.9 C.2,-5.4 1.4,-4.9 3,-4.9 C4.8,-5 5.8,-6 7.2,-6.2 C8.8,-6.3 10,-5.2 10.4,-3.8 C10.9,-1.8 10.8,0 10.3,1.7 Q-3,3 -17,1.2 Z';
    return `<path d="${d}" fill="${mix(c, -0.12)}" stroke="${mix(c, -0.36)}" stroke-width=".14"/>`
      + `<path d="M-17,1.2 C-17.2,-.6 -17.3,-2 -17.1,-3 C-8,-1 2,-1 10.8,-2.2 C10.9,-.6 10.7,.6 10.3,1.7 Q-3,3 -17,1.2 Z" fill="${mix(c, -0.5)}" opacity=".32"/>`
      + `<path d="M-15.2,-6.6 Q-14,-3 -15,1.2 M-9.6,-6 Q-8.2,-2.6 -9.2,1.7 M-3.4,-4.6 Q-2.2,-1.8 -3,2 M2.6,-4.4 Q3.8,-1.8 3,2 M7.4,-6 Q8.6,-3 7.8,1.8" fill="none" stroke="${mix(c, -0.42)}" stroke-width=".26" opacity=".7"/>`
      + `<path d="M-14,-5.9 Q-13,-2.8 -13.6,.4 M-6.4,-4.4 Q-5.4,-2 -6,1 M.2,-3.6 Q1,-1.6 .6,1.2" fill="none" stroke="${mix(c, 0.24)}" stroke-width=".3" opacity=".45"/>`
      + `<path d="M-17,1.2 C-17.8,-1.8 -17.6,-5 -16.4,-6.7 L-14.4,-6.8 C-15.6,-4.8 -15.8,-1.6 -15,1.4 Z" fill="${mix(c, 0.12)}" stroke="${mix(c, -0.34)}" stroke-width=".13"/>`
      + `<path d="M-16.4,-6.4 C-12.8,-6.8 -9.4,-6.2 -7,-5.75 C-5,-5.5 -3.4,-5.8 -1.6,-5.4 C.2,-4.95 1.4,-4.45 3,-4.45" fill="none" stroke="${mix(c, 0.3)}" stroke-width=".36" opacity=".6"/>`;
  }
  // Oddech i kolana podciągnięte pod kocem: koc skaluje się w pionie od ziemi, w tempie klatki piersiowej.
  function coverAnim() {
    const out = {};
    const n = 72;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * DUR;
      const up = Math.sin((Math.PI * t) / BREATH) ** 2 * 0.03;
      const s = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
      const k = s(18.4, 20.6) * (1 - s(30, 32.4));
      out[`${((i / n) * 100).toFixed(3)}%`] = `scaleY(${(1 + up + k * 0.1).toFixed(4)})`;
    }
    return out;
  }

  R.clip('camp', {
    act: 'camp',
    dur: DUR,
    props: { bed: { z: 'propsB', svg: bed }, cover: { z: 'propsF', svg: cover, anim: coverAnim() } },
    keys,
  });

  // W obozie nie ma sztandaru: flaga należy do lalki, więc chowamy ją regułą czynności.
  const css = document.createElement('style');
  css.textContent = '.w.act-camp .rig-banner{display:none}';
  document.head.append(css);
})();
