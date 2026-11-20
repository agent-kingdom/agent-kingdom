'use strict';
// Lektyka dostojnika (status royal, model fable): kline z poduszkami na dwóch drągach, baldachim na czterech słupkach,
// czterech tragarzy w liberii domu. Rysunek jest wektorowy (gradienty, słoje, fałdy), bo tkanina ma barwę drużyny
// wprost, a drągi muszą się uginać; kolejność warstw: dalsi tragarze, dalszy drąg, tył kline, sztandar, pasażer, przód
// kline, bliższy drąg, baldachim, bliżsi tragarze, a na wierzchu ekipa (niżej). Układ jak w docs/RIG.md: stopy w (0,0),
// przód w +x. Skala LIT (0,88) trzyma baldachim i sztandar pod opisem (FIG.tagLift = 58 u).
//
// Liberia: tragarze to służba dostojnika, a nie pomocnicy sesji. Pomocnik ma tunikę farbowaną w całości; tragarz nosi
// niefarbowany biały chiton (skromny strój bez barwienia), a barwę drużyny tylko w dodatkach: pilos, bandolier ze złotą
// zapinką i pas z wiszącym końcem. Biała postać z barwą na czapce czyta się na mapie od razu jako jedna drużyna.
//
// Postój (data-park na .rig-litter; ustawia go maszyna stanów na dole pliku, bo silnik rysuje postać raz):
//   bez atrybutu  marsz (act-walk, act-carry) i rejs (act-sail): lektyka na barkach.
//   hold          pierwsze WAIT − FADE_OUT s każdego postoju: lektyka zostaje na barkach, tragarze stoją pod nią, dostojnik dyktuje.
//                 Pętla noszenia (skarbiec, port) staje na 1,4 s, więc tam lektyka nie podskakuje co chwila.
//   lower         ostatnie FADE_OUT s przed WAIT: lektyka na barkach gaśnie.
//   set           w obozie lektyka stoi na nóżkach w środku, dostojnik śpi. Przy pracy lektyka stoi odstawiona o PARK
//                 (za ekipą i bliżej widza, na ścieżce; per czynność w PARKS), dwaj tragarze (c2, c3) czekają przy niej
//                 w skali 1 jak reszta ekipy, dostojnik stoi obok i wskazuje robotę, parasolnik (dawny c1) trzyma nad
//                 nim parasol, a robotnik (dawny c0) pracuje w miejscu postaci. W Buleuterionie robotnika nie ma:
//                 dostojnik klęczy sam, c0 czeka przy lektyce.
//   leave         FADE_OUT s po ruszeniu z set przy pracy: odstawiona lektyka i ekipa gasną na swoich miejscach.
//   back          potem BACK s: lektyka pojawia się na barkach w środku. Z obozu lektyka po prostu wstaje (bez leave).
// Ekipa (robotnik, dostojnik, parasolnik) jest w skali 1, poza .lit-all: robotnik dostaje klasę .rig i data-v, więc trafiają
// w niego zwykłe klipy czynności (wersja hero, warianty, role stanowisk, rekwizyty), a kontakt z kowadłem czy pulpitem jest
// taki sam jak u zwykłej postaci. Ruch tragarzy, dostojnika i parasolnika: rig/clips/litter.js.
(() => {
  const LIT = 0.88; // skala całej grupy
  const POLE = -30.6; // oś bliższego drąga w marszu (bark tragarza)
  const DROP = 14; // o tyle opada lektyka na ziemię (w marszu nóżki kończą się w y = -14)
  const FAR = [1.4, -2]; // przesunięcie dalszej strony (głębia)
  const CARRY_X = 20.5; // tragarze względem środka
  // Postój. Jednostki sprite'a przy face +1: +x to kierunek roboty (rekwizyty stanowiska są ok. 15 u przed postacią).
  // s postoju, zanim lektyka zostaje odstawiona: pierwszy postój trwa 1,6 s, pętla noszenia 1,4 s, a gaśnięcie (lower)
  // zaczyna się FADE_OUT s wcześniej, więc krótki postój nie może go dotknąć (przy 1,8 s lektyka gasła na 0,1 s w porcie)
  const WAIT = 2.2;
  const FADE_OUT = 0.3; // s gaśnięcia przy zmianie układu (lower, leave)
  const BACK = 0.45; // s pojawiania się lektyki na barkach po odjeździe (back)
  // Odstawiona lektyka stoi za ekipą i bliżej widza (y > 0): rekwizyty miejsc leżą zwykle za stanowiskiem i wzdłuż
  // niego (±x), a przed nim (ku widzowi) jest ścieżka, którą postać przyszła. Cała grupa to jeden sprite na głębokości
  // stanowiska, więc lektyka nie może wejść głębiej w miejsce, bo rekwizyty stamtąd rysowałyby się na niej.
  // PARKS: czynność[:-1 przy face -1] → { park: środek lektyki, boss: dostojnik, aide: parasolnik }; brak pola = domyślne.
  const PARK = [-40, 22]; // środek odstawionej lektyki (domyślnie)
  const BOSS = [-11, -0.6]; // dostojnik za robotnikiem, twarzą do roboty
  const BOSS_K = 1.08; // dostojnik o głowę wyższy od służby
  const AIDE = [-21.5, -1.6]; // parasolnik za dostojnikiem: dłoń z drzewcem widać zza jego pleców
  const PARKS = {
    // Palestra: skok i rzut dyskiem cofają robotnika o ok. 10 u (dysk w zamachu sięga 17 u za stopy), więc dostojnik
    // i parasolnik stoją dalej. Miejsce jest gęste (worki, louterion, kolumnada, pary sparingowe), więc lektyka stoi
    // przed ekipą, cała niżej niż jej stopy (szczyt baldachimu ok. 2 u pod nimi): nikogo z ekipy nie zasłania.
    drill: { park: [-16, 44], boss: [-25, -0.6], aide: [-35.5, -1.6] },
    // Czytelnia: z tyłu (−x) przy face 1 stoją pulpity sąsiednich stanowisk, więc lektyka wychodzi dalej na posadzkę.
    archive: { park: [-40, 32] },
    // Port: z tyłu leży sterta desek i stoi herma, z przodu wóz z amforami, więc lektyka wychodzi dalej na nabrzeże. (Na mapie postój
    // w pętli noszenia trwa krócej niż WAIT, więc odstawienie zdarza się tu tylko po zatrzymaniu pętli.)
    harbor: { park: [-40, 32] },
  };
  const C2_PARK = -60.4; // c2 staje za tylnym końcem drąga (j. lektyki; z przodu stoją dostojnik i parasolnik)
  const C3_PARK = -5; // c3 kuca pod tylną częścią drąga, między nóżką a c2
  const FLAG_PARK = -31.5; // sztandar odstawionej lektyki wbity przy tylnym końcu (z przodu stoi dostojnik z parasolem)
  const PALACE_AIDE = [-10, -1.6]; // w Buleuterionie parasolnik stoi tuż za klęczącym
  const n2 = (v) => Math.round(v * 100) / 100;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rng = (seed) => {
    let s = (seed >>> 0) || 1;
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  };

  // ---------- barwa drużyny ----------
  const hslOf = (hex) => {
    const v = parseInt(hex.slice(1), 16);
    const r = (v >> 16) / 255;
    const g = ((v >> 8) & 255) / 255;
    const b = (v & 255) / 255;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const d = mx - mn;
    const l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1) + 1e-9) : 0;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  };
  const hexOf = (h, s, l) => {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return `#${[r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`;
  };
  // Pięć tonów tkaniny: biała wełna nie ginie w bieli, czarna nie zlewa się w czerń (jak recolorPixels w art.js).
  const tones = (hex) => {
    const [h, s0, l0] = hslOf(hex);
    const L = clamp(l0, 0.2, 0.74);
    const s = l0 > 0.85 ? Math.min(s0, 0.3) : s0;
    const t = (l, k = 1) => hexOf(h, clamp(s * k), clamp(l, 0.02, 0.97));
    return { deep: t(L * 0.42, 1.05), dark: t(L * 0.68), mid: t(L), lite: t(L + (1 - L) * 0.24, 0.96), hi: t(L + (1 - L) * 0.46, 0.9) };
  };

  // ---------- pomocnicze ----------
  const stop = (o, c, a) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`;
  const lg = (id, [x1, y1, x2, y2], list) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${list.map((s) => stop(...s)).join('')}</linearGradient>`;
  const rg = (id, cx, cy, r, list) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${list.map((s) => stop(...s)).join('')}</radialGradient>`;
  const P = (d, attrs = '') => `<path d="${d}" ${attrs}/>`;
  const curve = (pts, move = true) => {
    const n = pts.length;
    let d = `${move ? 'M' : 'L'}${n2(pts[0][0])},${n2(pts[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(i + 2, n - 1)];
      d += `C${n2(p1[0] + (p2[0] - p0[0]) / 6)},${n2(p1[1] + (p2[1] - p0[1]) / 6)} ${n2(p2[0] - (p3[0] - p1[0]) / 6)},${n2(p2[1] - (p3[1] - p1[1]) / 6)} ${n2(p2[0])},${n2(p2[1])}`;
    }
    return d;
  };
  // Element toczony: profil [y, półszerokość] → gładka bryła.
  const lathe = (cx, prof) => `${curve(prof.map(([y, w]) => [cx + w, y]))}${curve(prof.map(([y, w]) => [cx - w, y]).reverse(), false)}Z`;
  // Miękka fałda: klin wypełniony gradientem w poprzek (bez filtrów, bo lektyka chodzi po mapie).
  const fold = (x0, y0, x1, y1, w0, w1, fill) => P(`M${n2(x0 - w0)},${n2(y0)} L${n2(x0 + w0)},${n2(y0)} L${n2(x1 + w1)},${n2(y1)} L${n2(x1 - w1)},${n2(y1)}Z`, `fill="url(#${fill})"`);

  const GOLD = '#d4a94c';
  const GOLD_HI = '#fff0b8';
  const GOLD_LO = '#6b4310';
  const INK = '#22130a';

  // Gradienty stałe (drewno, złoto, cienie) raz na mapę, w <defs> pierwszej lektyki.
  const COMMON = [
    lg('lt-wh', [0, 0, 0, 1], [[0, '#2a180b'], [0.16, '#70482a'], [0.34, '#a06c40'], [0.6, '#5f3c1f'], [1, '#26150a']]),
    lg('lt-wv', [0, 0, 1, 0], [[0, '#25150a'], [0.42, '#5f3c1f'], [0.74, '#a57246'], [1, '#3a2312']]),
    lg('lt-wp', [0, 0, 0, 1], [[0, '#3b2412'], [0.45, '#6a4324'], [1, '#2a180b']]),
    lg('lt-gh', [0, 0, 0, 1], [[0, '#6b4310'], [0.2, '#e8c468'], [0.42, GOLD_HI], [0.66, '#c08f2e'], [1, '#5c390c']]),
    lg('lt-gv', [0, 0, 1, 0], [[0, '#5c390c'], [0.45, '#b98a2c'], [0.76, '#ffe9a6'], [1, '#7a5316']]),
    rg('lt-gr', 0.62, 0.32, 0.72, [[0, '#fff3c4'], [0.4, '#dcb155'], [1, '#6b4310']]),
    lg('lt-fd', [0, 0, 1, 0], [[0, '#120804', 0], [0.5, '#120804', 0.42], [1, '#120804', 0]]),
    lg('lt-fl', [0, 0, 1, 0], [[0, '#fff6e0', 0], [0.5, '#fff6e0', 0.28], [1, '#fff6e0', 0]]),
    lg('lt-amb', [0, 0, 0, 1], [[0, '#140a04', 0.46], [0.5, '#140a04', 0.14], [1, '#140a04', 0]]),
    lg('lt-lin', [0, 0, 0, 1], [[0, '#f4ead2'], [0.45, '#e2d3b2'], [1, '#a8966f']]),
    rg('lt-sh', 0.5, 0.5, 0.5, [[0, '#0a0e18', 0.5], [0.55, '#0a0e18', 0.32], [1, '#0a0e18', 0]]),
  ].join('');
  const teamDefs = (id, T) => [
    rg(`${id}-dome`, 0.66, 0.2, 0.86, [[0, T.hi], [0.3, T.lite], [0.62, T.mid], [1, T.dark]]),
    lg(`${id}-val`, [0, 0, 0, 1], [[0, T.lite], [0.34, T.mid], [1, T.dark]]),
    rg(`${id}-cu`, 0.62, 0.3, 0.8, [[0, T.hi], [0.36, T.lite], [0.72, T.mid], [1, T.deep]]),
    lg(`${id}-bol`, [0, 0, 0, 1], [[0, T.dark], [0.28, T.hi], [0.56, T.mid], [1, T.deep]]),
    lg(`${id}-cur`, [0, 0, 1, 0], [[0, T.deep], [0.2, T.mid], [0.38, T.dark], [0.6, T.lite], [0.8, T.mid], [1, T.deep]]),
    lg(`${id}-cov`, [0, 0, 0, 1], [[0, T.hi], [0.3, T.lite], [0.7, T.mid], [1, T.dark]]),
    lg(`${id}-gz`, [0, 0, 0, 1], [[0, T.deep, 0.96], [0.5, T.dark, 0.8], [1, T.dark, 0.5]]),
    lg(`${id}-lvb`, [0, 0, 1, 0], [[0, T.dark], [0.45, T.lite], [1, T.deep]]), // bandolier i pas liberii
    rg(`${id}-lvc`, 0.62, 0.35, 0.8, [[0, T.hi], [0.4, T.mid], [1, T.deep]]), // pilos
  ].join('');

  // Słoje: cienkie, nierówne linie wzdłuż belki.
  function grain(x0, x1, y0, y1, n, seed, op = 0.4) {
    const r = rng(seed);
    let d = '';
    for (let i = 0; i < n; i++) {
      const y = y0 + (y1 - y0) * r();
      const a = x0 + (x1 - x0) * r() * 0.7;
      const b = Math.min(x1, a + (x1 - x0) * (0.14 + r() * 0.4));
      const w = (r() - 0.5) * 0.22;
      d += `M${n2(a)},${n2(y)}Q${n2((a + b) / 2)},${n2(y + w)} ${n2(b)},${n2(y - w * 0.4)}`;
    }
    return P(d, `fill="none" stroke="#1a0d05" stroke-width=".09" stroke-opacity="${op}"`);
  }
  function ring(cx, y, w, h = 0.5) {
    return `<rect x="${n2(cx - w)}" y="${n2(y - h / 2)}" width="${n2(w * 2)}" height="${h}" rx="${n2(h / 2)}" fill="url(#lt-gh)" stroke="${GOLD_LO}" stroke-width=".07"/>`;
  }
  // Rzeźbione zakończenie drąga: złocona szyja łabędzia (tak kończyły się oparcia kline). dir = ±1.
  function swan(x, y, dir) {
    const t = `translate(${n2(x)},${n2(y)}) scale(${dir},1)`;
    const neck = 'M0,0C1.7,0 2.8,-.6 2.8,-1.8C2.8,-2.9 1.75,-3 1.75,-3.95C1.75,-4.65 2.35,-5 3,-4.85';
    return `<g transform="${t}">`
      + P(neck, `fill="none" stroke="${GOLD_LO}" stroke-width="1.28" stroke-linecap="round"`)
      + P(neck, 'fill="none" stroke="#c08f2e" stroke-width="1.02" stroke-linecap="round"')
      + P('M.4,-.32C1.9,-.32 2.46,-.8 2.42,-1.8C2.4,-2.7 1.4,-3 1.4,-3.95C1.4,-4.5 1.8,-4.9 2.3,-5', `fill="none" stroke="${GOLD_HI}" stroke-width=".26" stroke-opacity=".85" stroke-linecap="round"`)
      + P('M1.5,-.5l.5,.75M2,-.75l.55,.65M2.5,-1.3l.6,.4M2.6,-2l.65,.1M2.25,-2.6l.55,-.3M1.8,-3.2l.6,-.2', `fill="none" stroke="${GOLD_LO}" stroke-width=".13" stroke-opacity=".75"`)
      + P('M2.5,-5.45C3.2,-5.75 3.75,-5.3 3.9,-4.92L5,-4.55L3.75,-4.38C3.2,-4.2 2.5,-4.35 2.3,-4.85Z', `fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".1"`)
      + `<circle cx="3.2" cy="-4.95" r=".13" fill="${INK}"/></g>`;
  }
  // Drąg: dwie połowy na zawiasach przy okuciach, żeby mogły się uginać (rig/clips/litter.js obraca .lit-pl i .lit-pr).
  function poleHalf(cls, y, x0, x1, dir, far, seed) {
    const a = Math.min(x0, x1);
    const b = Math.max(x0, x1);
    const th = 0.7;
    const tip = dir > 0 ? b : a;
    const body = `<rect x="${n2(a)}" y="${n2(y - th)}" width="${n2(b - a)}" height="${n2(th * 2)}" rx=".2" fill="url(#lt-wh)" stroke="${INK}" stroke-width=".08"/>`
      + grain(a, b, y - th * 0.7, y + th * 0.6, far ? 5 : 11, seed, 0.46)
      + P(`M${n2(a + 0.3)},${n2(y - th * 0.45)}H${n2(b - 0.3)}`, 'fill="none" stroke="#d3a36c" stroke-width=".1" stroke-opacity=".32"');
    return `<g class="${cls}" style="transform-origin:${n2(dir > 0 ? a : b)}px ${n2(y)}px">${body}`
      + ring(tip - dir * 0.9, y, 0.82, 0.62).replace(/width="([\d.]+)" height="([\d.]+)"/, 'width="$2" height="$1"').replace(/x="[-\d.]+" y="[-\d.]+"/, `x="${n2(tip - dir * 0.9 - 0.31)}" y="${n2(y - 0.82)}"`)
      + (far ? '' : swan(tip - dir * 0.4, y, dir))
      + '</g>';
  }
  // Skórzana pętla na drągu w miejscu noszenia i złote okucie przy ramie.
  const bracket = (x, y) => `<rect x="${n2(x - 0.55)}" y="${n2(y - 1.18)}" width="1.1" height="2.36" rx=".22" fill="url(#lt-gv)" stroke="${GOLD_LO}" stroke-width=".1"/>`
    + `<circle cx="${n2(x)}" cy="${n2(y)}" r=".26" fill="url(#lt-gr)"/>`;
  // Nóżka: toczona, z łapą lwa w złocie.
  function leg(x, top, seed) {
    const y = top;
    const prof = [[y, 1.05], [y + 1.1, 1.05], [y + 1.5, 0.52], [y + 2.5, 1.02], [y + 3.5, 0.48], [y + 4.9, 0.84], [y + 11.3, 0.4], [y + 12.1, 0.36]];
    return P(lathe(x, prof), `fill="url(#lt-wv)" stroke="${INK}" stroke-width=".09"`)
      + ring(x, y + 1.5, 0.74, 0.34) + ring(x, y + 3.5, 0.7, 0.34) + ring(x, y + 11.7, 0.6, 0.42)
      + P(`M${n2(x - 0.3)},${n2(y + 12)}V${n2(y + 5)}`, 'fill="none" stroke="#1a0d05" stroke-width=".09" stroke-opacity=".5"')
      + P(`M${n2(x - 0.62)},${n2(y + 12.1)}C${n2(x - 0.2)},${n2(y + 12.6)} ${n2(x + 0.9)},${n2(y + 12.4)} ${n2(x + 1.3)},${n2(y + 13.2)}C${n2(x + 1.6)},${n2(y + 13.7)} ${n2(x + 1.4)},${n2(y + 14)} ${n2(x + 1)},${n2(y + 14)}H${n2(x - 0.9)}C${n2(x - 1.1)},${n2(y + 13.4)} ${n2(x - 0.95)},${n2(y + 12.7)} ${n2(x - 0.62)},${n2(y + 12.1)}Z`, `fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".1"`)
      + P(`M${n2(x + 0.4)},${n2(y + 13.1)}v.9M${n2(x - 0.1)},${n2(y + 13)}v1M${n2(x - 0.55)},${n2(y + 13)}v1`, `fill="none" stroke="${GOLD_LO}" stroke-width=".12" data-s="${seed}"`);
  }
  // Słupek baldachimu.
  function post(x, y0, y1) {
    const h = y0 - y1;
    const prof = [[y0, 0.86], [y0 - 0.8, 0.86], [y0 - 1.1, 0.5], [y0 - 1.8, 0.62], [y0 - 2.4, 0.42], [y1 + h * 0.5, 0.36], [y1 + 2.4, 0.33], [y1 + 1.5, 0.56], [y1 + 1, 0.36], [y1 + 0.3, 0.62], [y1, 0.62]];
    return P(lathe(x, prof), `fill="url(#lt-wv)" stroke="${INK}" stroke-width=".08"`)
      + ring(x, y0 - 1.1, 0.62, 0.3) + ring(x, y0 - 2.4, 0.52, 0.26) + ring(x, y1 + 1.5, 0.62, 0.32)
      + P(`M${n2(x - 0.1)},${n2(y0 - 2.6)}L${n2(x - 0.08)},${n2(y1 + 2.2)}M${n2(x + 0.12)},${n2(y0 - 2.6)}L${n2(x + 0.1)},${n2(y1 + 2.2)}`, 'fill="none" stroke="#1a0d05" stroke-width=".06" stroke-opacity=".5"');
  }
  // Meander złotem na boku ramy.
  function meander(x0, x1, y, h) {
    const w = h * 1.3;
    let d = '';
    for (let x = x0; x + w <= x1 + 0.01; x += w) d += `M${n2(x)},${n2(y + h)}V${n2(y)}H${n2(x + w * 0.86)}V${n2(y + h * 0.76)}H${n2(x + w * 0.3)}V${n2(y + h * 0.36)}H${n2(x + w * 0.58)}`;
    return P(d, `fill="none" stroke="${GOLD}" stroke-width=".15" stroke-linejoin="miter"`)
      + P(`M${n2(x0)},${n2(y - 0.2)}H${n2(x1)}M${n2(x0)},${n2(y + h + 0.2)}H${n2(x1)}`, `fill="none" stroke="${GOLD_HI}" stroke-width=".1" stroke-opacity=".7"`);
  }
  function rosette(x, y, r) {
    let s = `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".08"/>`;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      s += `<ellipse cx="${n2(x + Math.cos(a) * r * 0.6)}" cy="${n2(y + Math.sin(a) * r * 0.6)}" rx="${n2(r * 0.26)}" ry="${n2(r * 0.15)}" transform="rotate(${n2((a * 180) / Math.PI)} ${n2(x + Math.cos(a) * r * 0.6)} ${n2(y + Math.sin(a) * r * 0.6)})" fill="${GOLD_LO}" fill-opacity=".62"/>`;
    }
    return `${s}<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r * 0.26)}" fill="${GOLD_HI}"/>`;
  }
  // Poduszka: wypukła, ze szwem i frędzlem na rogu.
  function pillow(cx, cy, rx, ry, rot, id, T, tassel = true) {
    const shape = `M${-rx},${n2(-ry * 0.74)}C${n2(-rx * 0.5)},${n2(-ry * 1.12)} ${n2(rx * 0.5)},${n2(-ry * 1.12)} ${rx},${n2(-ry * 0.74)}C${n2(rx * 1.14)},0 ${n2(rx * 1.14)},0 ${rx},${n2(ry * 0.74)}C${n2(rx * 0.5)},${n2(ry * 1.14)} ${n2(-rx * 0.5)},${n2(ry * 1.14)} ${-rx},${n2(ry * 0.74)}C${n2(-rx * 1.14)},0 ${n2(-rx * 1.14)},0 ${-rx},${n2(-ry * 0.74)}Z`;
    return `<g transform="translate(${cx},${cy}) rotate(${rot})">`
      + P(shape, `fill="url(#${id}-cu)" stroke="${T.deep}" stroke-width=".12"`)
      + P(`M${n2(-rx * 0.8)},${n2(-ry * 0.5)}Q0,${n2(-ry * 0.1)} ${n2(rx * 0.8)},${n2(-ry * 0.52)}M${n2(-rx * 0.84)},${n2(ry * 0.5)}Q0,${n2(ry * 0.16)} ${n2(rx * 0.82)},${n2(ry * 0.54)}`, 'fill="none" stroke="#120804" stroke-width=".22" stroke-opacity=".2" stroke-linecap="round"')
      + P(`M${n2(-rx * 0.96)},${n2(-ry * 0.68)}C${n2(-rx * 0.5)},${n2(-ry * 0.98)} ${n2(rx * 0.5)},${n2(-ry * 0.98)} ${n2(rx * 0.96)},${n2(-ry * 0.68)}`, `fill="none" stroke="${GOLD}" stroke-width=".12" stroke-dasharray=".5 .22"`)
      + (tassel ? [[-rx, -ry * 0.74], [rx, -ry * 0.74], [rx, ry * 0.74], [-rx, ry * 0.74]].map(([x, y]) => `<g transform="translate(${n2(x)},${n2(y)})">${P('M0,0L.1,.6M0,0L-.1,.62M0,0L.28,.5M0,0L-.28,.5', `fill="none" stroke="${GOLD}" stroke-width=".1"`)}<circle r=".2" fill="url(#lt-gr)"/></g>`).join('') : '')
      + '</g>';
  }

  // ---------- warstwa za pasażerem ----------
  function backLayer(id, T) {
    const [dx, dy] = FAR;
    const fy = POLE + dy;
    const eave = -56.6;
    let s = '';
    // Dalszy drąg, dalsze nóżki i słupki (w półcieniu).
    s += `<g class="lit-pole-far">${poleHalf('lit-pl', fy, -29 + dx, -9 + dx, -1, true, 31)}${poleHalf('lit-pr', fy, 9 + dx, 29 + dx, 1, true, 32)}`
      + `<rect x="${n2(-9 + dx)}" y="${n2(fy - 0.7)}" width="18" height="1.4" fill="url(#lt-wp)"/></g>`;
    s += leg(-11.5 + dx, -28.2 + dy, 1) + leg(11.5 + dx, -28.2 + dy, 2);
    s += post(-13.7 + dx, -33.2 + dy, eave + dy) + post(13.7 + dx, -33.2 + dy, eave + dy);
    // Spód baldachimu i ściana z rzadkiej wełny po dalszej stronie: tło dla pasażera, a przez fałdy prześwituje mapa.
    s += P(`M-15.6,${eave}H15.6V${n2(eave + 3.4)}H-15.6Z`, `fill="${T.deep}"`);
    s += P(`M-14.8,${n2(eave + 1)}H15.2V-34.6H-14.8Z`, `fill="url(#${id}-gz)"`);
    const rg0 = rng(23);
    for (let i = 0; i < 12; i++) {
      const x = -14 + (i / 11) * 28.4 + (rg0() - 0.5) * 0.7;
      s += fold(x, eave + 1, x + (rg0() - 0.5) * 1.1, -34.8, 0.5, 0.75, i % 2 ? 'lt-fl' : 'lt-fd');
    }
    s += P(`M-15.4,${n2(eave + 0.6)}H15.4V${n2(eave + 2.7)}Q10,${n2(eave + 3.6)} 5,${n2(eave + 2.7)}T-5,${n2(eave + 2.7)}T-15.4,${n2(eave + 2.7)}Z`, `fill="${T.dark}"`);
    // Dalsza krawędź ramy.
    s += `<rect x="${n2(-15 + dx)}" y="${n2(-33.4 + dy)}" width="30" height="3" fill="url(#lt-wp)" stroke="${INK}" stroke-width=".08"/>`;
    // Zasłona ściągnięta złotym sznurem przy tylnym słupku.
    s += `<g class="lit-curtain">`
      + P(`M-15.6,-56.4C-15.4,-50 -15,-47.5 -13.9,-45.4C-13.2,-44.2 -12.9,-44.1 -12.7,-44C-11.3,-46 -9.6,-50 -8.8,-56.4Z`, `fill="url(#${id}-cur)" stroke="${T.deep}" stroke-width=".1"`)
      + P(`M-14.1,-44.2C-14.7,-41.5 -15.2,-38.5 -15,-35.6H-11.2C-11.5,-38.6 -12.1,-41.6 -12.7,-44Z`, `fill="url(#${id}-cur)" stroke="${T.deep}" stroke-width=".1"`)
      + fold(-13.2, -44.6, -12.6, -54.6, 0.3, 1.1, 'lt-fd') + fold(-12.9, -44.6, -10.5, -54.6, 0.2, 0.9, 'lt-fl') + fold(-13.5, -43.8, -14, -35.8, 0.2, 0.7, 'lt-fd') + fold(-13.1, -43.8, -12.4, -35.8, 0.15, 0.6, 'lt-fl')
      + P('M-14.3,-44.8Q-13.4,-44.1 -12.4,-44.6M-14.3,-44.4Q-13.4,-43.7 -12.4,-44.2', `fill="none" stroke="${GOLD}" stroke-width=".22"`)
      + P('M-13.3,-44.1L-13.1,-41.8M-13.3,-44.1L-13.6,-41.7', `fill="none" stroke="${GOLD}" stroke-width=".12"`)
      + `<circle cx="-13.3" cy="-44.1" r=".3" fill="url(#lt-gr)"/></g>`;
    // Oparcie: złocony fulcrum nad wezgłowiem.
    s += P('M-14.9,-33.4C-15.3,-37 -15.6,-40 -14.4,-42.2C-13.5,-43.7 -11.9,-43.5 -11.5,-42.2C-11.2,-41.2 -12.1,-40.5 -12.8,-41C-13.2,-41.3 -13.1,-41.8 -12.8,-41.9', `fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"`);
    s += P('M-14.9,-33.4C-15.3,-37 -15.6,-40 -14.4,-42.2C-13.5,-43.7 -11.9,-43.5 -11.5,-42.2C-11.2,-41.2 -12.1,-40.5 -12.8,-41C-13.2,-41.3 -13.1,-41.8 -12.8,-41.9', 'fill="none" stroke="#8a5a30" stroke-width="1.16" stroke-linecap="round"');
    s += P('M-14.6,-33.6C-14.95,-37 -15.2,-40 -14.1,-42C-13.4,-43.2 -12.1,-43.1 -11.8,-42.3', `fill="none" stroke="${GOLD}" stroke-width=".34" stroke-linecap="round"`);
    // Materac (len) z pasem w barwie drużyny.
    s += P('M-14,-33.3C-14.4,-34.4 -14.3,-35.4 -13.2,-35.6C-6,-36.05 6,-36.05 13.2,-35.6C14.4,-35.4 14.5,-34.3 14.1,-33.3Z', `fill="url(#lt-lin)" stroke="#6b5a3c" stroke-width=".1"`);
    s += grain(-13, 13.5, -35.4, -33.6, 8, 41, 0.14);
    // Poduszki w barwie drużyny pod plecami.
    s += pillow(-11.6, -41.3, 3.1, 4.9, -14, id, T) + pillow(-8.4, -38.1, 3.5, 2.4, 10, id, T);
    s += P('M-13,-35.6C-11.6,-37.1 -8.2,-37.4 -5.6,-36.1C-8,-35.6 -11,-35.5 -13,-35.6Z', `fill="${T.deep}" fill-opacity=".34"`);
    return s;
  }

  // ---------- warstwa przed pasażerem ----------
  function frontLayer(id, T) {
    const eave = -56.6;
    let s = '';
    // Cień baldachimu na pasażerze: spina go z lektyką.
    s += `<rect x="-14.8" y="${eave}" width="30" height="15.5" fill="url(#lt-amb)" pointer-events="none"/>`;
    // Bok ramy.
    s += leg(-11.5, -28.2, 3) + leg(11.5, -28.2, 4);
    s += P('M-15.1,-33.4H15.1V-28H-15.1Z', `fill="url(#lt-wh)" stroke="${INK}" stroke-width=".1"`);
    s += grain(-15, 15, -33.2, -28.2, 22, 51, 0.42);
    s += meander(-14.4, 14.4, -32.8, 0.92);
    s += `<rect x="-15.3" y="-33.75" width="30.6" height=".5" rx=".2" fill="url(#lt-gh)" stroke="${GOLD_LO}" stroke-width=".07"/>`;
    s += `<rect x="-15.3" y="-28.25" width="30.6" height=".5" rx=".2" fill="url(#lt-gh)" stroke="${GOLD_LO}" stroke-width=".07"/>`;
    s += meander(-14.4, 14.4, -29.25, 0.62).replace(/stroke-opacity=".7"/, 'stroke-opacity=".5"');
    // Kapa w barwie drużyny przerzucona przez ramę: fałdy, złoty brzeg z frędzlami.
    const cover = 'M-10.6,-35.9C-5,-36.3 5,-36.3 10.8,-35.9C11.4,-34.6 11.5,-33.2 11.2,-31.9C9.6,-31.2 8.4,-32 6.7,-31.3C4.8,-30.6 3.4,-31.6 1.5,-31C-.4,-30.4 -2,-31.5 -3.9,-31C-5.8,-30.5 -7.2,-31.4 -8.8,-31C-10,-30.8 -10.8,-31.3 -11.2,-31.9C-11.4,-33.2 -11.2,-34.6 -10.6,-35.9Z';
    s += P(cover, `fill="url(#${id}-cov)" stroke="${T.deep}" stroke-width=".1"`);
    const rc = rng(77);
    for (let i = 0; i < 9; i++) {
      const x = -9.6 + (i / 8) * 19.6 + (rc() - 0.5) * 0.6;
      s += fold(x + (rc() - 0.5) * 0.5, -35.7, x + (rc() - 0.5) * 1.2, -31.2, 0.18, 0.7, i % 2 ? 'lt-fl' : 'lt-fd');
    }
    s += P('M-11.15,-32.25C-10.8,-31.65 -10,-31.15 -8.8,-31.35C-7.2,-31.75 -5.8,-30.85 -3.9,-31.35C-2,-31.85 -.4,-30.75 1.5,-31.35C3.4,-31.95 4.8,-30.95 6.7,-31.65C8.4,-32.35 9.6,-31.55 11.15,-32.25', `fill="none" stroke="${GOLD}" stroke-width=".34"`);
    s += P('M-11.15,-32.5C-10.8,-31.9 -10,-31.4 -8.8,-31.6C-7.2,-32 -5.8,-31.1 -3.9,-31.6C-2,-32.1 -.4,-31 1.5,-31.6C3.4,-32.2 4.8,-31.2 6.7,-31.9C8.4,-32.6 9.6,-31.8 11.15,-32.5', `fill="none" stroke="${GOLD_HI}" stroke-width=".1" stroke-opacity=".7" stroke-dasharray=".42 .22"`);
    // Narożne rozety i słupki.
    s += rosette(-14.4, -30.8, 0.72) + rosette(14.4, -30.8, 0.72);
    s += post(-13.7, -33.6, eave) + post(13.7, -33.6, eave);
    // Niskie zakończenie kline z przodu.
    s += P('M15,-33.5C15.8,-35 15.9,-36.8 14.9,-37.5C14,-38.1 13,-37.4 13.3,-36.5C13.5,-35.9 14.3,-36 14.4,-36.5', `fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"`);
    s += P('M15,-33.5C15.8,-35 15.9,-36.8 14.9,-37.5C14,-38.1 13,-37.4 13.3,-36.5C13.5,-35.9 14.3,-36 14.4,-36.5', 'fill="none" stroke="#c08f2e" stroke-width=".9" stroke-linecap="round"');
    s += P('M15.32,-33.8C15.92,-35 15.96,-36.6 15.1,-37.3', `fill="none" stroke="${GOLD_HI}" stroke-width=".2" stroke-opacity=".8" stroke-linecap="round"`);
    // Bliższy drąg z okuciami.
    s += `<g class="lit-pole-near">${poleHalf('lit-pl', POLE, -29, -9, -1, false, 61)}${poleHalf('lit-pr', POLE, 9, 29, 1, false, 62)}`
      + `<rect x="-9" y="${n2(POLE - 0.7)}" width="18" height="1.4" fill="url(#lt-wh)" stroke="${INK}" stroke-width=".08"/>`
      + grain(-9, 9, POLE - 0.5, POLE + 0.5, 6, 63, 0.46)
      + bracket(-10, POLE) + bracket(-8.6, POLE) + bracket(8.6, POLE) + bracket(10, POLE) + '</g>';
    s += canopy(id, T, eave);
    return s;
  }
  // Baldachim: kopuła z klinów tkaniny, złoty otok, lambrekin z fest i frędzlami, złote szyszki i anthemion.
  function canopy(id, T, eave) {
    const x0 = -16;
    const x1 = 16;
    const apex = -62.4;
    let s = '<g class="lit-canopy">';
    const dome = `M${x0},${eave}C-11,-59.4 -5.5,-61.8 0.4,${apex}C6,-61.8 11,-59.4 ${x1},${eave}C8,${n2(eave + 0.5)} -8,${n2(eave + 0.5)} ${x0},${eave}Z`;
    s += P(dome, `fill="url(#${id}-dome)" stroke="${T.deep}" stroke-width=".12"`);
    // Szwy klinów i miękkie fałdy zbiegające się pod szczytem.
    const r = rng(19);
    for (let i = -3; i <= 3; i++) {
      const bx = i * 4.7 + 0.2;
      const by = eave + 0.3 - Math.abs(i) * 0.04;
      s += fold(0.4 + i * 0.1, apex + 0.4, bx, by, 0.05, 0.9, 'lt-fd');
      s += fold(0.4 + i * 0.1 + 0.2, apex + 0.6, bx + 1.1 + (r() - 0.5) * 0.4, by, 0.03, 0.72, 'lt-fl');
      s += P(`M${n2(0.4 + i * 0.08)},${apex + 0.3}Q${n2(i * 3)},${n2(-60.4 + Math.abs(i) * 0.5)} ${n2(bx)},${n2(by)}`, `fill="none" stroke="${T.deep}" stroke-width=".09" stroke-opacity=".6"`);
    }
    // Lambrekin.
    const n = 5;
    const w = (x1 - x0) / n;
    const top = eave + 0.3;
    const drop = 2.9;
    let d = `M${x0},${top}H${x1}V${n2(top + 0.8)}`;
    let trim = '';
    let fr = '';
    let fr2 = '';
    const rf = rng(5);
    for (let i = n - 1; i >= 0; i--) {
      const a = x0 + (i + 1) * w;
      const b = x0 + i * w;
      const m = (a + b) / 2;
      const yEnd = top + 0.8;
      const yCtl = top + drop * 1.7;
      d += `Q${n2(m)},${n2(yCtl)} ${n2(b)},${n2(yEnd)}`;
      trim += `${trim ? 'M' : 'M'}${n2(a)},${n2(yEnd)}Q${n2(m)},${n2(yCtl)} ${n2(b)},${n2(yEnd)}`;
      for (let t = 0.04; t < 1; t += 0.052) {
        const u = 1 - t;
        const x = u * u * a + 2 * u * t * m + t * t * b;
        const y = u * u * yEnd + 2 * u * t * yCtl + t * t * yEnd;
        const l = 0.72 + rf() * 0.3;
        const c = `M${n2(x)},${n2(y)}l${n2((rf() - 0.5) * 0.12)},${n2(l)}`;
        if (rf() > 0.45) fr += c; else fr2 += c;
      }
    }
    s += P(d, `fill="url(#${id}-val)" stroke="${T.deep}" stroke-width=".1"`);
    for (let i = 0; i < n; i++) {
      const m = x0 + (i + 0.5) * w;
      for (let k = -2; k <= 2; k++) {
        const o = k * 0.9;
        const fx = m + o * 1.45;
        s += fold(m + o * 0.5, top, fx, top + drop * 0.86 - Math.abs(k) * 0.42, 0.08, 0.38, k % 2 ? 'lt-fl' : 'lt-fd');
      }
    }
    s += P(fr2, 'fill="none" stroke="#8d6420" stroke-width=".14" stroke-linecap="round"') + P(fr, `fill="none" stroke="${GOLD}" stroke-width=".14" stroke-linecap="round"`);
    s += P(trim, `fill="none" stroke="#a87c2c" stroke-width=".42"`);
    s += P(trim, `fill="none" stroke="${GOLD_HI}" stroke-width=".14" stroke-dasharray=".36 .24" stroke-opacity=".85"`);
    // Otok z rozetkami i kutasy na styku fest.
    s += `<rect x="${x0 - 0.2}" y="${eave - 0.12}" width="${x1 - x0 + 0.4}" height=".86" rx=".2" fill="url(#lt-gh)" stroke="${GOLD_LO}" stroke-width=".08"/>`;
    s += meander(x0 + 0.5, x1 - 0.5, eave + 0.1, 0.36).replace(/stroke="#d4a94c"/, `stroke="${GOLD_LO}"`).replace(/stroke-opacity=".7"/, 'stroke-opacity="0"');
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * w;
      s += `<g transform="translate(${n2(x)},${n2(top + 0.74)})">${P('M0,0L-.3,1.9M0,0L-.12,2.05M0,0L.12,2.05M0,0L.3,1.9M0,0L0,2.1', `fill="none" stroke="${GOLD}" stroke-width=".13"`)}<ellipse cy=".26" rx=".33" ry=".44" fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".06"/></g>`;
    }
    // Złocone szyszki na rogach i anthemion na szczycie.
    for (const x of [x0, x1]) {
      s += `<path d="${lathe(x, [[eave - 0.1, 0.5], [eave - 0.5, 0.3], [eave - 0.95, 0.62], [eave - 1.7, 0.42], [eave - 2.3, 0.08]])}" fill="url(#lt-gv)" stroke="${GOLD_LO}" stroke-width=".08"/>`;
      s += P(`M${n2(x - 0.5)},${n2(eave - 1)}l.9,.5M${n2(x - 0.4)},${n2(eave - 1.4)}l.8,.45M${n2(x + 0.5)},${n2(eave - 1)}l-.9,.5M${n2(x + 0.4)},${n2(eave - 1.4)}l-.8,.45`, `fill="none" stroke="${GOLD_LO}" stroke-width=".08" stroke-opacity=".7"`);
    }
    let lobes = '';
    for (const a of [-58, -36, -16, 0, 16, 36, 58]) {
      const l = 2.4 - Math.abs(a) * 0.01;
      lobes += `<path transform="rotate(${a})" d="M0,0C-.42,-${n2(l * 0.5)} -.3,-${n2(l * 0.9)} 0,-${n2(l)}C.3,-${n2(l * 0.9)} .42,-${n2(l * 0.5)} 0,0Z" fill="url(#lt-gv)" stroke="${GOLD_LO}" stroke-width=".07"/>`;
    }
    s += `<g transform="translate(0.4,${apex + 0.15})">${lobes}<ellipse cy="0.12" rx=".78" ry=".34" fill="url(#lt-gh)" stroke="${GOLD_LO}" stroke-width=".08"/></g>`;
    return `${s}</g>`;
  }

  // ---------- liberia i ekipa ----------
  // Dodatki liberii w układach kości: r-torso ma początek w stawie pasa (przód w +x, kark w (0,6, -9,17)), r-head w stawie
  // szyi. Bandolier biegnie od bliższego barku do przodu pasa, złota zapinka leży na barku, pilos przykrywa włosy.
  function livery(id, T) {
    const torso = P('M-2.5,-.6C-.6,-.2 1.2,-.3 2.75,-.8L2.85,.3C1.2,.75 -.6,.8 -2.45,.45Z', `fill="url(#${id}-lvb)" stroke="${T.deep}" stroke-width=".1"`)
      + P('M1.6,.3C1.7,1.6 1.5,2.8 1.9,3.9L2.5,3.8C2.2,2.7 2.4,1.6 2.3,.25Z', `fill="${T.dark}" stroke="${T.deep}" stroke-width=".08"`)
      + P('M-1.5,-8.5C-.9,-8.9 -.3,-8.8 .2,-8.4L2.85,-1.6C2.6,-1.2 2.2,-1 1.85,-1.05Z', `fill="url(#${id}-lvb)" stroke="${T.deep}" stroke-width=".1"`)
      + P('M-.6,-8.5L2.35,-1.4', `fill="none" stroke="${T.hi}" stroke-width=".14" stroke-opacity=".55"`)
      + `<circle cx="-.55" cy="-8.25" r=".62" fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".1"/>`;
    const head = P('M-2.75,-3.3C-2.9,-5.6 -2.1,-7.5 -.6,-7.6C.9,-7.6 1.7,-6 1.8,-4.5C.4,-4.9 -1.4,-4.6 -2.75,-3.3Z', `fill="url(#${id}-lvc)" stroke="${T.deep}" stroke-width=".12"`)
      + P('M-2.85,-3.1C-1.4,-4.6 .4,-5 1.95,-4.4L1.85,-3.9C.4,-4.4 -1.3,-4.1 -2.7,-2.6Z', `fill="${T.dark}" stroke="${T.deep}" stroke-width=".08"`)
      + `<circle cx="-.5" cy="-7.55" r=".34" fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".06"/>`;
    return { torso, head };
  }
  // Parasol (skiadeion) w barwie drużyny, w układzie dłoni parasolnika: obrót o -AIDE_HAND_A stawia drzewce pionowo
  // w świecie (klip litter-aide trzyma ten kąt dłoni przez całą pętlę), a PARASOL_TILT pochyla je w przód nad dostojnika.
  // Parasol obraca się w dłoni, nadgarstek nie.
  const AIDE_HAND_A = -80;
  const PARASOL_TILT = 16;
  function parasol(id, T) {
    let ribs = '';
    for (let i = -3; i <= 3; i++) ribs += `M0,-23.5Q${n2(i * 2.2)},-23 ${n2(i * 2.8)},-20.4`;
    let fringe = '';
    for (let x = -8.2; x <= 8.21; x += 0.55) fringe += `M${n2(x)},${n2(-20.3 + Math.abs(x) * 0.02)}l0,.75`;
    return `<g transform="translate(0,2.1) rotate(${PARASOL_TILT - AIDE_HAND_A})"><g class="lit-parasol">`
      + `<rect x="-.26" y="-22.6" width=".52" height="25.4" rx=".22" fill="url(#lt-wv)" stroke="${INK}" stroke-width=".07"/>`
      + ring(0, -0.9, 0.42, 0.34) + ring(0, 1.1, 0.42, 0.34)
      + P('M-8.6,-20.4C-6.6,-24.3 6.6,-24.3 8.6,-20.4C5,-19.7 -5,-19.7 -8.6,-20.4Z', `fill="url(#${id}-dome)" stroke="${T.deep}" stroke-width=".12"`)
      + P(ribs, `fill="none" stroke="${T.deep}" stroke-width=".1" stroke-opacity=".6"`)
      + P(fringe, `fill="none" stroke="${GOLD}" stroke-width=".13" stroke-linecap="round"`)
      + P('M-8.6,-20.4C-5,-19.7 5,-19.7 8.6,-20.4', `fill="none" stroke="#a87c2c" stroke-width=".4"`)
      + P('M-8.6,-20.4C-5,-19.7 5,-19.7 8.6,-20.4', `fill="none" stroke="${GOLD_HI}" stroke-width=".12" stroke-dasharray=".36 .24" stroke-opacity=".85"`)
      + `<ellipse cy="-23.7" rx=".55" ry=".75" fill="url(#lt-gr)" stroke="${GOLD_LO}" stroke-width=".08"/>`
      + '</g></g>';
  }

  // Style lektyki. W marszu idzie na barkach i kołysze się w rytm kroku (jedyne dopuszczone kołysanie, okres = cykl kroku
  // tragarza, --rig-t ustawia klip marszu); w hold stoi na barkach bez kołysania; w set stoi na nóżkach (opis na górze).
  // Pierścień wyboru obejmuje całą grupę. Każda reguła CSS z transform na .lit-all musi powtórzyć scale(LIT): CSS zastępuje
  // atrybut transform, a nie dokłada się do niego. Stan końcowy jest zawsze własnością statyczną; przenikanie (litIn,
  // litOut, litBack) to tylko ozdoba, więc zatrzymany podgląd (body.frozen) i ograniczony ruch niczego nie chowają.
  const GO = '.w:is(.act-walk, .act-carry)';
  const MOVE = '.w:is(.act-walk, .act-carry, .act-sail)';
  const STAY = '.w:not(.act-walk, .act-carry, .act-sail)';
  const SET = `${STAY} .rig-litter[data-park="set"]`;
  // Układ odstawionej lektyki: przy pracy (set) i przez chwilę po ruszeniu (leave, wtedy ekipa i lektyka gasną na miejscu).
  // data-at pamięta czynność postoju, bo w leave klasa .w mówi już act-walk.
  const LEAVE = '.rig-litter[data-park="leave"]';
  const PARKED = `:is(.w:not(.act-walk, .act-carry, .act-sail, .act-camp) .rig-litter[data-park="set"], ${LEAVE})`;
  const WORK = `:is(.w:not(.act-walk, .act-carry, .act-sail, .act-camp, .act-palace) .rig-litter[data-park="set"], ${LEAVE}:not([data-at="palace"]))`;
  const PAL = `:is(.w.act-palace .rig-litter[data-park="set"], ${LEAVE}[data-at="palace"])`;
  const UP = `:is(${MOVE} .rig-litter:not([data-park="leave"]), .rig-litter:not([data-park="set"], [data-park="leave"]))`; // na barkach
  const px = ([x, y]) => `${x}px,${y}px`;
  const UNLIT = n2(1 / LIT); // tragarze przy odstawionej lektyce w skali 1, jak reszta ekipy
  // Zmienne miejsca odstawienia: domyślne na .rig-litter, czynność (i face -1: odbity sprite) nadpisuje je w PARKS.
  const vars = (o) => [['lp', o.park], ['lb', o.boss], ['la', o.aide]].filter(([, v]) => v).map(([k, [x, y]]) => `--${k}-x:${x}px;--${k}-y:${y}px;`).join('');
  const parkVars = Object.entries(PARKS).map(([k, o]) => {
    const [act, f] = k.split(':');
    const sel = f === '-1' ? `:is(.w.act-${act}[transform*="scale(-"], .w.act-${act} [transform*="scale(-"]) > .rig-litter` : `.w.act-${act} .rig-litter`;
    return `${sel} { ${vars(o)} }`;
  }).join('\n');
  const css = `
.rig-litter { ${vars({ park: PARK, boss: BOSS, aide: AIDE })} }
${parkVars}
.rig-litter .lit-all { --lit-d: var(--rig-d, 0s); }
.rig-litter .lit-bearer { --rig-d: calc(var(--lit-d, 0s) - var(--rig-t, .5s) * var(--lit-ph, 0)); }
.rig-litter .lit-body { transition: transform 1.1s cubic-bezier(.45,.05,.45,1); }
:is(${SET}, ${LEAVE}) .lit-body { transform: translateY(${DROP}px); }
${PARKED} .lit-body { transition: none; }
.rig-litter .lit-sway, .rig-litter .lit-pl, .rig-litter .lit-pr { transform-box: view-box; }
.rig-litter .lit-sway { transform-origin: 0 ${POLE}px; }
.w:has(.rig-litter) .ring { rx: 33px; ry: 10px; stroke-width: 1.4; }
.w:not(.act-walk, .act-carry, .act-sail, .act-camp):has(> .rig-litter[data-park="set"]) .ring { cx: -24px; cy: 10px; rx: 48px; ry: 18px; }
.rig-litter .rp, .rig-litter .rs { display: none; }
.rig-litter .lit-sail { display: none; }
.w.act-sail .rig-litter .lit-sail { display: inline; }
.w.act-sail .rig-litter .lit-all, .w.act-sail .rig-litter .lit-crew { display: none; }
.rig-litter .lit-sg { opacity: 0; transition: opacity .9s; }
${UP} .lit-sg { opacity: 1; }
${UP} .lit-sr { opacity: 0; }
.rig-litter .lit-sr { transition: opacity .9s; }
.rig-litter .lit-crew, .rig-litter .lit-work { display: none; }
${PARKED} .lit-crew { display: inline; }
${PARKED} .lit-all { transform: translate(var(--lp-x), var(--lp-y)) scale(${LIT}); }
${PARKED} :is(.lit-c0, .lit-c1, .lit-rider) { display: none; }
${PARKED} .lit-c2 { transform: translate(${C2_PARK}px,0px) scale(${UNLIT}); }
${PARKED} .lit-c0 { transform: scale(${UNLIT}); }
${PARKED} .lit-c3 { transform: translate(${C3_PARK}px,0px) scale(${UNLIT}); }
${PARKED} .lit-flag { transform: translate(${FLAG_PARK}px,-27.2px) scale(.66); }
${PARKED} .lit-boss-at { transform: translate(var(--lb-x), var(--lb-y)) scale(${BOSS_K}); }
${PARKED} .lit-aide-at { transform: translate(var(--la-x), var(--la-y)); }
${WORK} .lit-work { display: inline; }
${PAL} .lit-c0 { display: inline; }
${PAL} .lit-boss-at { transform: scale(${BOSS_K}); }
${PAL} .lit-aide-at { transform: translate(${px(PALACE_AIDE)}); }
/* Robotnik zostaje w liberii przy każdej czynności: strój czynności (fartuch kowala, strój boksera) chowa części rb-*. */
.rig-litter .lit-work image[class^="rb-"] { display: inline !important; }
html[data-theme="ateny"] .rig-litter .lit-flag .rfl-mast { transform: none !important; transition: none !important; }
html[data-theme="ateny"] .rig-litter .lit-flag .rfl-foot { display: none; }
html[data-theme="ateny"] .rig-litter .lit-flag .rfl-butt { opacity: 1; }
body.frozen .rig-litter, body.frozen .rig-litter * { animation-play-state: paused !important; }
.w.rig-off .rig-litter g { animation-play-state: paused !important; }
@media (prefers-reduced-motion: no-preference) {
  ${GO} .rig-litter:not([data-park="leave"]) .lit-sway { animation: litSway var(--lit-t, .6s) ease-in-out var(--lit-d, 0s) infinite; }
  ${GO} .rig-litter:not([data-park="leave"]) .lit-pl { animation: litBendL var(--lit-t, .6s) ease-in-out var(--lit-d, 0s) infinite; }
  ${GO} .rig-litter:not([data-park="leave"]) .lit-pr { animation: litBendR var(--lit-t, .6s) ease-in-out var(--lit-d, 0s) infinite; }
  /* Przyjazd: lektyka na barkach gaśnie (lower), odstawiona z ekipą pojawia się obok. Odjazd odwrotnie: ekipa
     i odstawiona lektyka gasną na miejscu (leave), potem lektyka pojawia się na barkach (back). */
  body:not(.frozen) .rig-litter[data-park="lower"] .lit-all { animation: litOut ${FADE_OUT}s ease-in both; }
  body:not(.frozen) .w:not(.act-walk, .act-carry, .act-sail, .act-camp) .rig-litter[data-park="set"] :is(.lit-all, .lit-crew) { animation: litIn .5s ease-out both; }
  body:not(.frozen) ${LEAVE} :is(.lit-all, .lit-crew) { animation: litOut ${FADE_OUT}s ease-in both; }
  body:not(.frozen) ${MOVE} .rig-litter[data-park="back"] .lit-all { animation: litBack ${BACK}s ease-out both; }
}
@keyframes litSway { 0%, 100% { transform: translateY(0.14px) rotate(-0.3deg); } 50% { transform: translateY(-0.22px) rotate(0.3deg); } }
@keyframes litBendL { 0%, 100% { transform: rotate(0.42deg); } 50% { transform: rotate(-0.26deg); } }
@keyframes litBendR { 0%, 100% { transform: rotate(-0.42deg); } 50% { transform: rotate(0.26deg); } }
@keyframes litOut { to { opacity: 0; } }
@keyframes litIn { from { opacity: 0; } }
@keyframes litBack { from { opacity: 0; } }
`;
  if (typeof document !== 'undefined' && !document.getElementById('lit-css')) {
    const st = document.createElement('style');
    st.id = 'lit-css';
    st.textContent = css;
    document.head.append(st);
  }

  const art = new Map(); // kolor → warstwy rysunku (ten sam napis dla każdej lektyki w tej barwie)
  function artOf(hex) {
    if (art.has(hex)) return art.get(hex);
    const id = `lt-${hex.slice(1)}`;
    const T = tones(hex);
    const a = { id, defs: teamDefs(id, T), back: backLayer(id, T), front: frontLayer(id, T), livery: livery(id, T), parasol: parasol(id, T), T };
    art.set(hex, a);
    return a;
  }

  // Usuwa z napisu lalki grupy zaczynające się od `open` (rekwizyty i dalsze ramię dalszych tragarzy: mniej obrazów).
  function cut(svg, open, keep = '') {
    let out = svg;
    for (let at = out.indexOf(open); at >= 0; at = out.indexOf(open, at)) {
      if (keep && out.startsWith(keep, at + open.length)) {
        at += open.length;
        continue;
      }
      let depth = 0;
      const re = /<g\b|<\/g>/g;
      re.lastIndex = at;
      let m;
      while ((m = re.exec(out))) {
        depth += m[0] === '</g>' ? -1 : 1;
        if (!depth) break;
      }
      out = out.slice(0, at) + out.slice(re.lastIndex);
    }
    return out;
  }
  const NO_SETS = /<image class="rs [^>]*>/g; // stroje czynności nie dotyczą lektyki
  // Tragarze: bliżsi pełni, dalsi uproszczeni. Faza kroku: pary po przekątnej razem, z lekkim przesunięciem (ułamek cyklu).
  const BEARERS = [
    { c: 0, x: CARRY_X, y: 0, ph: 0, far: false },
    { c: 1, x: -CARRY_X, y: 0, ph: 0.07, far: false },
    { c: 2, x: 25.4, y: FAR[1], ph: 0.54, far: true },
    { c: 3, x: -15.8, y: FAR[1], ph: 0.46, far: true },
  ];
  // Niefarbowany chiton: lalkę budujemy w barwie drużyny (rekwizyty czynności jej potrzebują), a z tułowia i spódnicy
  // zdejmujemy farbowanie. Bez data-tc ani wypiek, ani scanView w rig.js nie podmienią ich później na barwione.
  const DIR = new URL('.', document.currentScript?.src || location.href).pathname; // ten sam katalog co rig.js
  const srcOf = (f) => (f.startsWith('data:') || f.startsWith('/') ? f : `${DIR}${f}`);
  const undye = (svg) => svg.replace(/<image class="rb-(torso|skirt)" data-rf="([^"]+)" data-tc="[^"]+"(?: data-dye="[^"]*")? href="[^"]*"/g,
    (_, b, f) => `<image class="rb-${b}" href="${srcOf(f)}"`);
  // Lalka w liberii: skromny strój bez barwienia, bez strojów czynności, z dodatkami w barwie drużyny.
  function dress(body, a) {
    return undye(body.replace(NO_SETS, ''))
      .replace(/(<g class="r-torso"><image[^>]*\/>)/, `$1${a.livery.torso}`)
      .replace(/(<g class="r-head"><image[^>]*\/>)/, `$1${a.livery.head}`);
  }
  function bearer(b, team, seed, a) {
    const p = window.AtRig.puppet({ tier: 'modest', team });
    if (!p) return '';
    let body = dress(cut(p.body, '<g class="slot-tool'), a);
    if (b.far) body = cut(body, '<g class="r-armF"');
    return `<g transform="translate(${b.x},${b.y})"><g class="lit-bearer lit-c${b.c}" data-v="${(seed + b.c) & 3}" style="--lit-ph:${b.ph}">${body}</g></g>`;
  }
  // Robotnik (dawny c0) przy stanowisku: zwykła lalka .rig, więc dostaje klip i rekwizyty czynności jak każda postać.
  // Nie może mieć klasy lit-bearer (dziedziczyłby fazę kroku tragarzy w --rig-d).
  function worker(team, seed, a) {
    const p = window.AtRig.puppet({ tier: 'modest', team });
    if (!p) return '';
    return `<g class="rig lit-work" data-tier="modest" data-v="${(seed >>> 0) & 3}">`
      + '<ellipse class="shadow r-shadow" cx="0" cy="0.4" rx="10.5" ry="3.6"/>'
      + `<g class="propsB">${p.propsB}</g>${dress(p.body, a)}<g class="propsF">${p.propsF}</g></g>`;
  }
  // Parasolnik (dawny c1): lalka w liberii bez narzędzi, z parasolem w bliższej dłoni.
  function aide(team, a) {
    const p = window.AtRig.puppet({ tier: 'modest', team });
    if (!p) return '';
    const body = dress(cut(p.body, '<g class="slot-tool'), a).replace('<g class="r-handN">', (m) => m + a.parasol);
    return `<ellipse class="shadow" cx="0" cy="0.4" rx="8" ry="2.9"/><g class="lit-aide">${body}</g>`;
  }
  function litter({ color, hero = true, toolKey = '', seed = 0, zzz = false, boat = true, vendor = 'claude', model = '', effort = '' }) {
    const R = window.AtRig;
    const team = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#b3261e';
    const rider = R.puppet({ tier: 'royal', team, seed });
    if (!rider) return '';
    const a = artOf(team);
    const h = Math.abs(Math.imul(seed | 0, 2654435761)) >>> 0;
    const d = -((h % 2400) / 100).toFixed(2);
    const s = (0.96 + ((h >>> 12) % 80) / 1000).toFixed(3);
    const flag = R.banner?.({ color: team, vendor, model, effort, tier: 'royal', hero }) || '';
    const near = BEARERS.filter((b) => !b.far).map((b) => bearer(b, team, seed, a)).join('');
    const far = BEARERS.filter((b) => b.far).map((b) => bearer(b, team, seed, a)).join('');
    // W łodzi lektyki nie ma: dostojnik płynie jak zamożny obywatel, a tragarze czekają na brzegu.
    const sail = boat ? `<g class="lit-sail">${R.render({ color: team, hero, toolKey, seed, boat, vendor, model, tier: 'rich' })}</g>` : '';
    // Dostojnik w lektyce i stojący obok niej to ta sama lalka (te same rekwizyty rp-litter-*), w innej grupie.
    const royal = cut(rider.body, '<g class="rp rp-', 'litter').replace(NO_SETS, '');
    // Ekipa przy pracy, w skali 1 (opis na górze): parasolnik, dostojnik, robotnik; robotnik z przodu, przy rekwizytach.
    const crew = '<g class="lit-crew">'
      + `<g class="lit-aide-at">${aide(team, a)}</g>`
      + `<g class="lit-boss-at"><ellipse class="shadow" cx="0" cy="0.4" rx="8.4" ry="3"/><g class="lit-boss">${royal}</g></g>`
      + `${worker(team, seed, a)}</g>`;
    const park = DEV ? ` data-park="${DEV_PARK}"${DEV_AT ? ` data-at="${DEV_AT}"` : ''}` : '';
    return `<g class="rig-litter" data-tier="royal" data-vendor="${vendor}" data-tool="${toolKey}"${park} style="--rig-d:${d}s;--rig-s:${s}">`
      + `<defs>${COMMON}${a.defs}</defs>`
      + crew // ekipa pod odstawioną lektyką: lektyka stoi bliżej widza, więc rysuje się na wierzchu
      + `<g class="lit-all" transform="scale(${LIT})">`
      + '<ellipse class="lit-sr" cx="1" cy="-1" rx="27" ry="5.6" fill="url(#lt-sh)"/>'
      + '<ellipse class="lit-sg" cx="0" cy="-.4" rx="33" ry="6.4" fill="url(#lt-sh)"/>'
      + `<g class="lit-bearers">${far}</g>`
      + '<g class="lit-body"><g class="lit-sway">'
      + a.back
      + `<g class="lit-flag" transform="translate(27.3,-27.2) scale(.66)">${flag}</g>`
      + `<g class="lit-rider">${royal}</g>`
      + a.front
      + '</g></g>'
      + `<g class="lit-bearers">${near}</g>`
      + `</g>${sail}`
      + `${zzz ? '<g class="zzz"><text x="-20" y="-12">z</text><text x="-14" y="-21">z</text><text x="-8" y="-31">Z</text></g>' : ''}</g>`;
  }

  // ---------- etap postoju (data-park) ----------
  // Silnik nie mówi, jak długo postać stoi, a rysuje ją raz (paintSprite), więc etap liczymy tu: obserwator klasy .w
  // reaguje w tej samej klatce na zmianę czynności i na ponowne narysowanie postaci (childList gubi atrybut), zegar
  // co 250 ms pilnuje etapów, a ich końce (hold, lower, leave, back) wyznacza setTimeout co do chwili.
  // Kolejność: hold → lower (FADE_OUT s przed WAIT) → set; po ruszeniu z set przy pracy: leave (FADE_OUT s) → back (BACK s)
  // → bez atrybutu. Z obozu lektyka wstaje sama (przejście .lit-body), bez leave. Na podglądzie (dev/) etap jest
  // w znacznikach: ?park=hold|lower|set|leave|back, a ?at=palace podaje czynność postoju dla leave.
  const IS_MAP = typeof location !== 'undefined' && !/\/dev\//.test(location.pathname);
  const DEV = !IS_MAP;
  const DEV_Q = DEV ? new URLSearchParams(location.search) : null;
  const DEV_PARK = DEV ? DEV_Q.get('park') || 'set' : '';
  const DEV_AT = DEV ? DEV_Q.get('at') || '' : '';
  const MOVING = /\bact-(walk|carry|sail)\b/;
  const ACT = /\bact-([\w-]+)/;
  const since = new WeakMap(); // .w → chwila zatrzymania
  const left = new WeakMap(); // .w → chwila ruszenia z set przy pracy
  const last = new WeakMap(); // .w → ostatni etap
  const timer = new WeakMap(); // .w → zegar końca etapu (jeden na postać)
  const RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function tick(w, now = performance.now()) {
    const el = w?.querySelector?.(':scope > .rig-litter');
    if (!el) return;
    const cls = w.getAttribute('class') || '';
    let st = '';
    let wake = 0; // ms do końca krótkiego etapu
    if (MOVING.test(cls)) {
      since.delete(w);
      if (last.get(w) === 'set' && el.getAttribute('data-at') !== 'camp' && !RM.matches) left.set(w, now);
      const dt = left.has(w) ? now - left.get(w) : Infinity;
      if (dt < FADE_OUT * 1000) [st, wake] = ['leave', FADE_OUT * 1000 - dt];
      else if (dt < (FADE_OUT + BACK) * 1000) [st, wake] = ['back', (FADE_OUT + BACK) * 1000 - dt];
      else left.delete(w);
    } else {
      left.delete(w);
      if (!since.has(w)) since.set(w, now);
      const dt = now - since.get(w);
      const at = (ACT.exec(cls) || [])[1] || '';
      if (el.getAttribute('data-at') !== at) el.setAttribute('data-at', at);
      if (RM.matches || dt >= WAIT * 1000) st = 'set';
      else if (dt >= (WAIT - FADE_OUT) * 1000) [st, wake] = ['lower', WAIT * 1000 - dt];
      else [st, wake] = ['hold', (WAIT - FADE_OUT) * 1000 - dt];
    }
    last.set(w, st);
    clearTimeout(timer.get(w));
    if (wake > 0) timer.set(w, setTimeout(() => tick(w), wake + 5));
    if ((el.getAttribute('data-park') || '') === st) return;
    if (st) el.setAttribute('data-park', st);
    else el.removeAttribute('data-park');
  }
  if (IS_MAP && typeof MutationObserver !== 'undefined') {
    const seen = new WeakSet();
    const mo = new MutationObserver((rs) => {
      const now = performance.now();
      for (const r of rs) tick(r.target, now);
    });
    setInterval(() => {
      const now = performance.now();
      for (const el of document.querySelectorAll('.w > .rig-litter')) {
        const w = el.parentNode;
        if (!seen.has(w)) {
          seen.add(w);
          mo.observe(w, { attributes: true, attributeFilter: ['class'], childList: true });
        }
        tick(w, now);
      }
    }, 250);
  }

  window.AtLitterArt = { artOf, COMMON, LIT, POLE, DROP, FAR, CARRY_X, tones, WAIT, FADE_OUT, PARK, PARKS, BOSS, BOSS_K, AIDE, AIDE_HAND_A, tick };
  if (window.AtRig) window.AtRig.litter = litter;
})();
