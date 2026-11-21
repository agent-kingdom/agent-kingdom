'use strict';
// Antyk, lalka: Obozowisko (czekają na Twoją wiadomość). Spartanin śpi na plecach na skórze przy ognisku, głową w lewo
// na zwiniętym wałku (THEME.figure.sleepHead), w samym chitonie (strój sleeper), przykryty płaszczem w barwie drużyny
// jak kocem. Hełm i tarcza (peltast: pelta i czapka) leżą przed posłaniem, licem do góry. Klatka i koc unoszą się
// w oddechu co 4,5 s; co jakiś czas drapie się po nosie, podciąga kolana pod kocem (koc wznosi się nad kolanami) i
// odwraca głowę ku ognisku. Sztandaru w obozie nie ma.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip) return;

  const DUR = 36;
  const BREATH = 4.5;
  const r2 = (v) => Math.round(v * 100) / 100;
  // Lalka obrócona o −90° wokół stóp: punkt (x, y) pozy stojącej leży w (root.x + y, root.y − x). Czaszka (1,0; −28,4)
  // trafia w (−28,5; −5,7) u bohatera; pomocnik leży 4,5 u dalej w lewo (posłanie ma stałą długość w px).
  const ROOT = { hero: [-0.1, -4.7], helper: [-4.6, -5.6] };
  // Dłoń płasko na brzuchu pod kocem (palcami ku stopom), dalsza ręka wzdłuż ciała na skórze.
  const BELLY = { handN: [2.6, -18.4], handNa: 6 };
  const SIDE = { handF: [-1.4, -14.4], handFa: 4 };
  // Na piersi (po zmianie ułożenia): dłoń niżej na mostku, palcami ku szyi.
  const CHEST = { handN: [3.4, -24.6], handNa: -164 };
  const LIE = (root) => ({
    rot: -90, root, hip: [0, -15.8], shadow: [-14, 2.1, 0.8], skirt: 0, skirtS: [0.9, 1],
    footN: [-2.6, -0.3], footNa: 14, footF: [-3.0, -0.4], footFa: 14, ...SIDE, ...BELLY, lean: 0, head: 5,
  });
  // Kolana podciągnięte: stopy 2,5 u ku biodrom, palce wyżej.
  const KNEES = { footN: [-2.4, -2.8], footNa: 26, footF: [-2.8, -2.9], footFa: 26 };
  const STRAIGHT = { footN: [-2.6, -0.3], footNa: 14, footF: [-3.0, -0.4], footFa: 14 };
  const breath = (t0, n, lean0, head0) => Array.from({ length: n * 2 }, (_, i) => ({
    t: t0 + ((i + 1) * BREATH) / 2,
    lean: lean0 + (i % 2 ? 0 : 1.1), // oddycha klatką; głowa leży na wałku, schodzi tylko odrobinę
    head: head0 - (i % 2 ? 0 : 0.9),
  }));

  function keys(root) {
    return [
      { t: 0, ...LIE(root) },
      ...breath(0, 2, 0, 5), // do 9 s
      // drapie się po nosie: dłoń wychodzi spod koca, kilka ruchów palcami i z powrotem
      { t: 9.8, handN: [4.0, -24.6], handNa: -150, head: 3 },
      { t: 10.5, handN: [2.6, -26.4], handNa: -165, head: 1 },
      { t: 10.75, handN: [2.45, -26.75], handNa: -170 },
      { t: 11.0, handN: [2.75, -26.25], handNa: -160 },
      { t: 11.25, handN: [2.45, -26.75], handNa: -170 },
      { t: 11.5, handN: [2.75, -26.25], handNa: -160 },
      { t: 11.9, handN: [4.0, -24.6], handNa: -150, head: 4 },
      { t: 13.0, ...BELLY, lean: 0, head: 5 },
      { t: 15.25, lean: 1.1, head: 4.1 },
      { t: 17.5, lean: 0, head: 5 },
      // zmienia ułożenie: głęboki wdech, podciąga kolana pod kocem, dłoń przechodzi na pierś
      { t: 18.2, lean: 2, head: 6 },
      { t: 19.6, ...KNEES, lean: 4, head: 9, ...CHEST, hipa: -3 },
      { t: 21.0, lean: 3, head: 10, hipa: -4 },
      ...breath(21, 1, 3, 10), // do 25,5 s
      { t: 27.0, ...STRAIGHT, lean: 2, head: 12, hipa: -2 },
      // prostuje nogi i odwraca głowę ku ognisku
      { t: 29.0, lean: 1, head: 13, hipa: 0 },
      { t: 30.4, ...BELLY, lean: 0, head: 8 },
      { t: 32.6, lean: 1.1, head: 6 },
      { t: 34.4, lean: 0, head: 5.4 },
      { t: DUR, ...LIE(root) },
    ];
  }

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const WOOL = [120, 96, 70]; // surowa wełna przebija przez farbę: koc nie wygląda jak plastik
  const tone = (c, k) => {
    const v = hex(c).map((x, i) => {
      const w = x * 0.8 + WOOL[i] * 0.2;
      return Math.round(k > 0 ? w + (255 - w) * k : w * (1 + k));
    });
    return `rgb(${v.join(',')})`;
  };
  const teamOf = (ctx) => (/^#[0-9a-f]{6}$/i.test(ctx?.team || '') ? ctx.team : '#a3241f');
  const isHero = (ctx) => (ctx?.kind ? ctx.kind !== 'peltast' : ctx?.hero !== false);

  // Koc (płaszcz) od piersi po stopy; górna krawędź po ciele, wywinięty brzeg przy piersi, fałdy wełny.
  // dx przesuwa koc pomocnika razem z jego ciałem (korzeń w x).
  // Malowany płaszcz z fałdami wełny (props.js, img/prop-cover i prop-knees, szara wełna barwiona drużyną) zamiast
  // wektora; bez malunku (?paint=0) wektor niżej. Tarcza na ziemi: malowane lico aspis (lambda) albo pelty.
  const PK = R.kit || {};
  const PNT = () => !!PK.painted?.();
  function cover(ctx) {
    const c = teamOf(ctx);
    const dx = isHero(ctx) ? 0 : ROOT.helper[0] - ROOT.hero[0];
    if (PNT()) return `<g transform="translate(${r2(dx)},0)">${PK.pimg('cover', [-22.4, -8.1, 27.2, 9.0], { team: c })}</g>`;
    const k = isHero(ctx) ? 0.8 : 0.76; // koc przylega do ciała (pomocnik szczuplejszy)
    const d = 'M-21.4,-.6 C-22,-3.6 -21.6,-7.6 -20.4,-9.9 C-17.4,-10.6 -14.2,-10.4 -11.6,-9.9 C-9.6,-9.6 -7.8,-9.5 -6,-9.1 C-3.8,-8.6 -2.2,-7.6 -.8,-7.2 C.6,-6.9 1.6,-6.6 2.1,-5.2 C2.6,-3.4 2.5,-1.6 2,.2 Q-9,1.4 -21.4,-.6 Z';
    return `<g transform="translate(${r2(dx)},0) scale(1,${k})">`
      + `<path d="${d}" fill="${tone(c, -0.1)}" stroke="${tone(c, -0.42)}" stroke-width=".16"/>`
      + `<path d="M-21.4,-.6 C-21.6,-2.2 -21.6,-3.4 -21.4,-4.2 C-12,-2 -3,-1.8 2.4,-3 C2.5,-1.6 2.4,-.6 2,.2 Q-9,1.4 -21.4,-.6 Z" fill="${tone(c, -0.5)}" opacity=".32"/>`
      + `<path d="M-17.6,-10.3 Q-16.4,-6 -17.4,-.2 M-12.4,-9.8 Q-11,-5.4 -12,.4 M-6.8,-8.9 Q-5.4,-4.6 -6.4,.6 M-1.6,-7.2 Q-.4,-3.6 -1.2,.6" fill="none" stroke="${tone(c, -0.42)}" stroke-width=".26" opacity=".7"/>`
      + `<path d="M-15,-10 Q-13.8,-6 -14.6,-1 M-9.2,-9.4 Q-8,-5.6 -8.8,-1.2" fill="none" stroke="${tone(c, 0.26)}" stroke-width=".3" opacity=".45"/>`
      // wywinięty brzeg przy piersi
      + `<path d="M-21.4,-.6 C-22,-3.6 -21.6,-7.6 -20.4,-9.9 L-18.5,-10.2 C-19.6,-7.6 -19.9,-3.8 -19.2,-.2 Z" fill="${tone(c, 0.12)}" stroke="${tone(c, -0.4)}" stroke-width=".14"/>`
      + `<path d="M-20.2,-9.6 C-17.2,-10.3 -14.2,-10.1 -11.6,-9.6 C-9.6,-9.3 -7.8,-9.2 -6,-8.8 C-3.8,-8.3 -2.2,-7.3 -.8,-6.9" fill="none" stroke="${tone(c, 0.32)}" stroke-width=".36" opacity=".55"/></g>`;
  }
  // Wypukłość koca nad podciągniętymi kolanami (wsuwa się spod koca, gdy kolana idą w górę).
  function tent(ctx) {
    const c = teamOf(ctx);
    const dx = isHero(ctx) ? 0 : ROOT.helper[0] - ROOT.hero[0];
    if (PNT()) return `<g transform="translate(${r2(dx)},0)">${PK.pimg('knees', [-13.6, -10.4, 11, 6.6], { team: c })}</g>`;
    return `<g transform="translate(${r2(dx)},0) scale(1,.82)"><path d="M-14.5,-8.6 C-12.4,-9.4 -10.8,-12.6 -8.6,-12.8 C-6.2,-12.9 -4.4,-10.4 -1.6,-8.2 C-1,-6.6 -2.6,-5.4 -8,-5.6 C-12,-5.8 -14.6,-6.4 -14.5,-8.6 Z" fill="${tone(c, -0.1)}"/>`
      + `<path d="M-14.4,-8.7 C-12.4,-9.4 -10.8,-12.6 -8.6,-12.8 C-6.2,-12.9 -4.4,-10.4 -1.7,-8.3" fill="none" stroke="${tone(c, -0.42)}" stroke-width=".16"/>`
      + `<path d="M-10.6,-11.8 Q-9.6,-9.4 -10.4,-7 M-6.4,-12 Q-5.6,-9.6 -6.2,-7.2" fill="none" stroke="${tone(c, -0.42)}" stroke-width=".26" opacity=".6"/>`
      + `<path d="M-12.4,-10.2 C-11,-11.8 -9.8,-12.4 -8.6,-12.5" fill="none" stroke="${tone(c, 0.3)}" stroke-width=".34" opacity=".55"/></g>`;
  }
  // Broń przy posłaniu, w barwie drużyny (śpiącego poznać po kolorze z daleka): tarcza płasko licem do góry (elipsa 2:1)
  // i hełm obok głowy (ten sam grzebień co na głowie); peltast: pelta i czapka.
  function gear(ctx) {
    const c = R.enrich ? R.enrich(ctx) : ctx;
    const A = c.ak7;
    if (!A) return '';
    const team = teamOf(ctx);
    const dark = A.shade(team, A.lum7(team) > 0.55 ? -0.62 : -0.5);
    if (isHero(ctx)) {
      // malowany hełm części helm (ten sam co na głowie), bez malunku wektor
      const helm = (R.partSvg ? R.partSvg('helm', ctx) : R.kit?.helmetGroup?.(c) || '').replace(/ak-helm/g, 'ak-helm-x');
      return '<ellipse cx="-12.2" cy="4.1" rx="7.2" ry="2.6" fill="rgba(30,18,6,.3)"/>'
        + (PNT() ? PK.pimg(c.tier === 'royal' ? 'aspisFaceR' : 'aspisFace', [-19.7, 0.05, 14.2, 7.0], { team })
          : `<ellipse cx="-12.6" cy="3.55" rx="6.7" ry="3.15" fill="${team}" stroke="#8a6128" stroke-width="1.25"/>`
          + '<ellipse cx="-12.6" cy="3.55" rx="6.05" ry="2.6" fill="none" stroke="#e0b562" stroke-width=".3" opacity=".7"/>'
          + '<path d="M-14.75,4.95 L-12.6,2.2 L-10.45,4.95" fill="none" stroke="#f3e5c4" stroke-width=".95" stroke-linejoin="round" stroke-linecap="round"/>')
        + '<ellipse cx="-26.4" cy="6.1" rx="3.4" ry=".9" fill="rgba(30,18,6,.3)"/>'
        + (c.tier === 'poor' && typeof R.props?.helmetGround?.svg === 'function'
          // periojk nie ma hełmu korynckiego: przy głowie leży jego filcowy pilos (props.js helmetGround)
          ? `<g transform="translate(-26.4,6.1) scale(1.1)">${R.props.helmetGround.svg(c)}</g>`
          : `<g transform="translate(-27.6,31.6) rotate(-4 0.6 -26)"><g transform="translate(0.9,-26.6)">${helm}</g></g>`);
    }
    // pelta płasko (półksiężyc skrócony w rzucie) i czapka obok głowy
    const cap = R.kit?.peltCap ? R.kit.peltCap(c, c.tier === 'rich' ? 'bronze' : undefined).replace(/ak-helm/g, 'ak-helm-x') : '';
    if (PNT()) {
      return '<ellipse cx="-16.6" cy="3.9" rx="5.6" ry="2" fill="rgba(30,18,6,.28)"/>' + PK.pimg('peltaFace', [-21.8, 1.9, 10, 4.6], { team })
        + (cap ? `<ellipse cx="-30.4" cy="5.2" rx="2.4" ry=".7" fill="rgba(30,18,6,.28)"/><g transform="translate(-30.4,4.4) rotate(-10)">${cap}</g>` : '');
    }
    return '<ellipse cx="-16.6" cy="3.9" rx="5.6" ry="2" fill="rgba(30,18,6,.28)"/>'
      + `<path d="M-21.6,3.1 Q-19.6,2.1 -18.1,2.5 Q-16.8,3.3 -15.5,2.5 Q-14,2.1 -12,3.1 Q-12.4,5.9 -16.8,6.2 Q-21.2,5.9 -21.6,3.1 Z" fill="${team}" stroke="#6a4420" stroke-width=".7" stroke-linejoin="round"/>`
      + `<path d="M-20.4,3.6 Q-16.8,5.6 -13.2,3.6" fill="none" stroke="${dark}" stroke-width=".3" opacity=".6"/>`
      + '<ellipse cx="-16.8" cy="4.5" rx=".9" ry=".42" fill="#b98a3c" stroke="#5e3f17" stroke-width=".12"/>'
      + (cap ? `<ellipse cx="-30.4" cy="5.2" rx="2.4" ry=".7" fill="rgba(30,18,6,.28)"/><g transform="translate(-30.4,4.4) rotate(-10)">${cap}</g>` : '');
  }
  // Oddech i kolana: koc skaluje się w pionie od ziemi w tempie klatki; wypukłość nad kolanami wsuwa się spod koca.
  const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const sm = (x) => x * x * (3 - 2 * x);
  function coverAnim() {
    const out = {};
    const n = 96;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * DUR;
      const up = Math.sin((Math.PI * t) / BREATH) ** 2 * 0.035;
      out[`${((i / n) * 100).toFixed(3)}%`] = `scaleY(${(1 + up).toFixed(4)})`;
    }
    return out;
  }
  function tentAnim() {
    const out = {};
    const n = 96;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * DUR;
      const k = sm(ramp(t, 18.2, 19.6)) * (1 - sm(ramp(t, 25.5, 27.0)));
      out[`${((i / n) * 100).toFixed(3)}%`] = `translateY(${(4.2 * (1 - k)).toFixed(3)}px)`;
    }
    return out;
  }

  const props = {
    gear: { z: 'propsF', svg: gear },
    tent: { z: 'propsF', svg: tent, anim: tentAnim() },
    cover: { z: 'propsF', svg: cover, anim: coverAnim() },
  };
  // Klawisze widoczności wypukłości: tylko gdy kolana są w górze (przy ograniczonym ruchu — schowana).
  const withTent = (k) => {
    const out = k.map((x) => ({ ...x }));
    out.find((x) => x.t === 18.2).show = ['tent'];
    out.find((x) => x.t === 29.0).hide = ['tent'];
    out[0].hide = ['tent'];
    return out;
  };
  R.clip('camp', { act: 'camp', set: 'sleeper', selector: '.w.hero.act-camp .ak-rig', dur: DUR, props, keys: withTent(keys(ROOT.hero)) });
  R.clip('camp-pom', { act: 'camp', set: 'sleeper', selector: '.w.peltast.act-camp .ak-rig', dur: DUR, props, keys: withTent(keys(ROOT.helper)) });

  // W obozie nie ma sztandaru (śpi; sztandar należy do lalki, więc chowamy go regułą czynności).
  R.css?.('html[data-theme="antyk"] .w.act-camp .ak-rig .ak-std{display:none}');
})();
