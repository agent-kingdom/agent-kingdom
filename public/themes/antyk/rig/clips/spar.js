'use strict';
// Antyk, plac ćwiczeń: sparing w pełnym uzbrojeniu (act-drill, stanowiska spar-a i spar-b z places/drill.js). Gdy oba
// stanowiska są zajęte, core/rig.js daje obu postaciom data-paired i startuje klipy (sync) w tej samej chwili; samotny
// na stanowisku pary ćwiczy lekkoatletykę (drill.js).
//
// Odległość: stanowiska (4,53; 5,47) i (5,19; 4,81) dzieli 42,24 px w poziomie mapy, więc hoplitów (k 1,45) DIST = 29,13 u.
// Każdy jest rysowany twarzą do +x (spar-b odbija face −1), więc partner stoi w +DIST, a punkt x jednego to DIST − x
// u drugiego. Peltast (k 1,25) stoi 33,79 u od partnera: jego klip przesuwa całą lalkę (root) o POM = 2,33 u, więc
// jego tarcza i grot trafiają w tę samą płaszczyznę styku na mapie (21,12 px przed każdym = 14,57 u hoplity).
//
// Choreografia: dwie ścieżki po 10 s, napastnik (atak) i obrońca (obrona), ze wspólnymi chwilami trafień:
//   0–2 garda, napastnik podchodzi krokiem; 2–3,4 pchnięcie z góry w górę tarczy obrońcy (obrońca wychodzi tarczą
//   naprzeciw, uniesioną o 10°) — trafienie 3,40; 3,4–4,5 obrońca odpycha tarczą, napastnik się cofa; 4,5–5,9 niskie
//   pchnięcie w dół tarczy, obrońca opuszcza tarczę i cofa tylną nogę — trafienie 5,90; 5,9–7,1 obaj wchodzą dwoma
//   krokami; 7,1–9,1 othismos: tarcze obręcz w obręcz w płaszczyźnie styku, obaj pochyleni, tylne nogi zaparte,
//   dwa razy napór i ustąpienie (miednica ±1,2 u), dory uniesione nad tarczami; 9,1–10 rozejście dwoma krokami w tył.
// spar-a: atak, potem obrona; spar-b: obrona, potem atak (trafienia 13,40 i 15,90, napór 17,1–19,1), więc oba klipy
// (20 s) dopełniają się w każdej chwili.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const T = R?.drillKit;
  if (!R?.clip || !T) return;
  const { n2, n3, add, sub, rotv, palce, build, animOf, clean, shieldOf, contactsOf, DORY, JAV } = T;

  const DIST = 29.13;
  const POM = 2.33; // (42,24 / 1,25 − DIST) / 2
  const M = 14.57; // płaszczyzna styku tarcz (21,12 px przed stopami hoplity)
  const HALF = 10;

  // Rodzaj: tarcza (do styku), dory albo oszczep.
  const kindOf = (hero) => ({ hero, k: hero ? 1.45 : 1.25, el: { N: -1, F: -1 }, N: { g: 9.5, g0: 9.5 }, F: {}, shield: shieldOf(hero) });

  // Punkt na licu tarczy (układ jej właściciela): środek c, pochylenie s, przesunięcie wzdłuż osi tarczy dy (− w górę).
  const lico = (K, c, s, dy) => add(c, rotv([K.shield.RX * 0.92, dy], s));
  // Punkt partnera w moim układzie.
  const mirror = ([x, y]) => [n2(DIST - x), y];

  // Postawa i garda w miejscu x (jak w drill.js: dory poziomo na wysokości piersi, tarcza przed piersią).
  const FF = 3.1;
  const FN = -3.0;
  const guard = (x, o = {}) => ({
    hip: [x + 0.1, -15.05], lean: 7, head: -6, fN: [x + FN, 0], fF: [x + FF, 0], aN: 0, aF: 0,
    N: { tip: [x + 14.5, -22.6], b: -6 }, F: { c: [x + 5.0, -21.4], s: -3 }, ...o,
  });
  const G = (t, x, o = {}) => ({ t, ...guard(x), ...o });

  // Tarcze obrońcy w chwilach trafień (jego układ) — z nich liczymy cel grotu napastnika.
  const DEF_HI = { c: [8.4, -23.4], s: -10 }; // tarcza uniesiona naprzeciw pchnięcia
  const DEF_LO = { c: [6.6, -19.0], s: 6 }; // tarcza opuszczona, obrońca cofnięty
  const hitHi = (K) => mirror(lico(K, DEF_HI.c, DEF_HI.s, -4.2));
  const hitLo = (K) => mirror(lico(K, DEF_LO.c, DEF_LO.s, 3.6));
  const pressC = (K, s = -4) => [n2(M - K.shield.RX * Math.cos(s * Math.PI / 180) - K.shield.C[0] * 0), -21.2];

  // Wspólne dla obu ścieżek: wejście dwoma krokami (6,0–7,1), othismos (7,1–9,1), rozejście (9,1–10).
  // Start: miednica x0, stopy fF0, fN0. Zwarcie: postawa XS (przednia stopa XS + FF, tylna zaparta XS + FN − 1,2).
  const XS = 4.3;
  function zwarcie(K, x0, fF0, fN0, phase) {
    const keys = [];
    const fF1 = XS + FF;
    const fN1 = XS + FN;
    const dF = (fF1 - fF0) / 2;
    const dN = (fN1 - fN0) / 2;
    const hx = (u) => n2(x0 + (XS + 0.1 - x0) * u);
    const step = (side, t, from, d, u) => {
      const foot = side === 'F' ? 'fF' : 'fN';
      const ang = side === 'F' ? 'aF' : 'aN';
      keys.push({ t: n3(t - 0.13), hip: [hx(u - 0.12), -14.95], [foot]: [n2(from + d * 0.55), -1.1], [ang]: side === 'F' ? -8 : 10 });
      keys.push({ t, hip: [hx(u), -15.0], [foot]: [n2(from + d), 0], [ang]: 0, F: { c: [n2(hx(u) + 5.6), -21.4], s: -4 } });
    };
    step('F', 6.3, fF0, dF, 0.25);
    keys[0] = { ...keys[0], lean: 10, head: -10, N: { tip: [x0 + 12.4, -27.2], b: 4 }, F: { c: [x0 + 6.6, -21.6], s: -4 } };
    step('N', 6.56, fN0, dN, 0.5);
    step('F', 6.82, fF0 + dF, dF, 0.75);
    step('N', 7.08, fN0 + dN, dN, 1);
    // othismos: tarcza w płaszczyźnie styku, dory nad tarczami, tylna noga zaparta (o 1,2 u dalej, pięta w górę)
    const c = pressC(K);
    const spear = (dx) => ({ tip: [XS + 15.0 + dx, -30.2], b: 4 });
    const fNb = fN1 - 1.2;
    keys.push({ t: 7.22, hip: [XS - 0.1, -14.6], lean: 14, head: -12, fN: [n2(fN1 - 0.6), -1.0], aN: 12, N: spear(0), F: { c: add(c, [-0.6, 0]), s: -4 } });
    // p: +1 napór, −1 ustąpienie; partner ma odwrotną fazę
    for (const [t, p0] of [[7.4, 0], [7.85, 1], [8.3, -1], [8.75, 1], [9.1, 0]]) {
      const p = p0 * phase;
      const aN = n2(14 + 8 * Math.max(0, p));
      keys.push({ t, hip: [n2(XS - 0.2 + 1.2 * p), n3(-14.4 + 0.3 * Math.abs(p))], lean: 18 + 4 * p, head: -14 - 3 * p, fN: palce(fNb, aN), aN, N: spear(p * 0.6), F: { c, s: -4 }, hit: { F: 1 } });
    }
    // rozejście: dwa kroki w tył do postawy w 0 (tylna stopa pierwsza)
    const bN = (fNb - FN) / 2;
    const bF = (fF1 - FF) / 2;
    const back = (side, t, from, d, u) => {
      const foot = side === 'F' ? 'fF' : 'fN';
      const ang = side === 'F' ? 'aF' : 'aN';
      const hxb = n2(XS + 0.1 - (XS) * u);
      keys.push({ t: n3(t - 0.1), hip: [n2(hxb + 0.3), -14.95], [foot]: [n2(from - d * 0.5), -1.0], [ang]: 8 });
      keys.push({ t, hip: [hxb, -15.0], [foot]: [n2(from - d), 0], [ang]: 0 });
    };
    back('N', 9.32, fNb, bN, 0.25);
    keys[keys.length - 2] = { ...keys[keys.length - 2], lean: 9, head: -8, N: { tip: [XS + 12.0, -24.6], b: -4 }, F: { c: [XS + 5.4, -21.4], s: -3 } };
    back('F', 9.52, fF1, bF, 0.5);
    back('N', 9.72, fNb - bN, bN, 0.75);
    back('F', 9.9, fF1 - bF, bF, 1);
    return keys;
  }

  // Napastnik.
  function atak(K) {
    const keys = [
      G(0, 0),
      G(0.7, 0, { hip: [0.0, -15.2], lean: 6, head: -4 }),
      G(1.1, 0, { head: -8 }),
      // krok: przednia stopa pierwsza, tylna dostawia (+1,6 u)
      { t: 1.32, hip: [0.7, -14.95], fF: [FF + 0.9, -1.1], aF: -8, N: { tip: [15.2, -22.6], b: -6 }, ease: 'out' },
      { t: 1.5, hip: [1.2, -15.0], fF: [FF + 1.6, 0], aF: 0, N: { tip: [15.8, -22.6], b: -6 } },
      { t: 1.7, hip: [1.5, -14.95], fN: [FN + 0.9, -1.0], aN: 10 },
      { t: 1.88, hip: [1.7, -15.05], fN: [FN + 1.6, 0], aN: 0, N: { tip: [16.1, -22.6], b: -6 }, F: { c: [6.6, -21.4], s: -3 } },
      // zamach: dory w górę nad bark, grot celuje w górę tarczy
      { t: 2.5, hip: [1.3, -14.9], lean: 4, head: -8, N: { tip: [13.0, -30.4], b: 14 }, F: { c: [6.4, -22.0], s: -4 }, ease: 'inout' },
      { t: 3.1, hip: [1.1, -14.85], lean: 3, N: { tip: [12.4, -31.0], b: 16 } },
      // pchnięcie z góry: wykrok, biodro w przód, tylna pięta w górę — grot w górze tarczy obrońcy
      { t: 3.4, hip: [3.4, -14.3], lean: 15, head: -12, fN: palce(FN + 1.6, 22), aN: 22, N: { tip: hitHi(K), b: 12 }, F: { c: [8.2, -20.6], s: -8 }, ease: 'in', hit: { N: hitHi(K) } },
      { t: 3.52, hip: [3.3, -14.3], N: { tip: add(hitHi(K), [-0.6, -0.3]), b: 10 }, ease: 'out' },
      // odepchnięty: cofa się, zasłania tarczą
      { t: 3.9, hip: [1.6, -14.8], lean: 4, head: -6, fN: [FN + 1.6, 0], aN: 0, N: { tip: [15.0, -23.4], b: -8 }, F: { c: [6.4, -22.4], s: -6 } },
      G(4.5, 1.6, { hip: [1.7, -15.0] }),
      // niskie pchnięcie: grot w dół tarczy obrońcy
      { t: 5.05, hip: [1.2, -14.6], lean: 6, head: -10, N: { tip: [14.2, -19.0], b: 6 }, F: { c: [6.4, -21.6], s: -5 } },
      { t: 5.6, hip: [1.3, -14.5], lean: 8, N: { tip: [14.4, -18.6], b: 8 } },
      { t: 5.9, hip: [3.6, -14.0], lean: 18, head: -14, fN: palce(FN + 1.6, 24), aN: 24, N: { tip: hitLo(K), b: 10 }, F: { c: [8.6, -20.4], s: -8 }, ease: 'in', hit: { N: hitLo(K) } },
      { t: 6.02, hip: [3.5, -14.05], N: { tip: add(hitLo(K), [-0.5, 0]), b: 9 }, ease: 'out' },
    ];
    // zwarcie z postawy po wykroku: stopy w FF + 1,6 i FN + 1,6 (pięta wraca na ziemię w pierwszym kroku)
    return [...keys, { t: 6.1, hip: [2.8, -14.6], lean: 12, fN: [FN + 1.6, 0], aN: 0, N: { tip: [16.4, -24.0], b: -4 } }, ...zwarcie(K, 2.4, FF + 1.6, FN + 1.6, 1), ...koniec()];
  }
  // Obrońca.
  function obrona(K) {
    const keys = [
      G(0, 0),
      G(0.7, 0, { hip: [0.0, -15.2], lean: 6, head: -4 }),
      G(1.5, 0, { hip: [-0.2, -15.1], lean: 5, head: -7 }),
      // wychodzi tarczą naprzeciw: krok przednią stopą, tarcza w górę o 10°
      { t: 2.3, hip: [0.6, -14.95], fF: [FF + 0.9, -1.1], aF: -8, N: { tip: [13.4, -27.0], b: -14 }, F: { c: [6.6, -22.6], s: -6 }, ease: 'out' },
      { t: 2.55, hip: [1.4, -14.9], fF: [FF + 1.6, 0], aF: 0 },
      { t: 3.1, hip: [1.6, -14.7], lean: 10, head: -12, N: { tip: [13.6, -28.4], b: -18 }, F: { c: add(DEF_HI.c, [-0.6, 0.4]), s: DEF_HI.s + 2 } },
      { t: 3.4, hip: [1.7, -14.6], lean: 12, head: -14, F: DEF_HI },
      // ugięcie pod ciosem i odepchnięcie tarczą
      { t: 3.52, hip: [1.3, -14.4], lean: 9, F: { c: add(DEF_HI.c, [-0.7, 0.2]), s: -8 }, ease: 'out' },
      { t: 3.78, hip: [2.6, -14.4], lean: 18, head: -14, fN: palce(FN, 18), aN: 18, N: { tip: [16.8, -27.6], b: -14 }, F: { c: [10.2, -22.0], s: -6 }, ease: 'in' },
      { t: 4.0, hip: [2.0, -14.7], lean: 10, fN: [FN, 0], aN: 0, N: { tip: [16.2, -26.6], b: -12 }, F: { c: [8.0, -21.6], s: -4 }, ease: 'out' },
      // powrót przedniej stopy
      { t: 4.28, hip: [1.0, -14.95], fF: [FF + 0.8, -1.0], aF: 8, N: { tip: [14.0, -24.0], b: -8 } },
      { t: 4.5, hip: [0.2, -15.05], fF: [FF, 0], aF: 0, lean: 7, head: -6 },
      // niskie pchnięcie: tarcza w dół, tylna noga cofa się o 1,8 u
      { t: 5.15, hip: [-0.3, -14.9], fN: [FN - 0.9, -1.0], aN: 10, F: { c: [6.0, -20.0], s: 2 }, ease: 'out' },
      { t: 5.4, hip: [-0.8, -14.8], fN: [FN - 1.8, 0], aN: 0, lean: 9, head: -10, N: { tip: [14.0, -24.6], b: -12 } },
      { t: 5.9, hip: [-0.9, -14.4], lean: 12, head: -14, F: DEF_LO, ease: 'inout' },
      { t: 6.02, hip: [-1.1, -14.35], lean: 10, F: { c: add(DEF_LO.c, [-0.5, 0.2]), s: DEF_LO.s + 2 }, ease: 'out' },
    ];
    // wejście do zwarcia z postawy cofniętej (tylna stopa w FN − 1,8)
    return [...keys, ...zwarcie(K, -0.9, FF, FN - 1.8, -1), ...koniec()];
  }
  // Ostatni klucz ścieżki: garda w x = 0 w chwili 10 (tak samo zaczyna się druga połowa).
  const koniec = () => [G(HALF, 0)];

  const shift = (list, dt) => list.map((k) => ({ ...k, t: n3(k.t + dt) }));
  // Pierwsza połowa jednej ścieżki i druga drugiej; wspólny klucz gardy w połowie raz, koniec = początek.
  const sklej = (a, b) => [...a.slice(0, -1), ...shift(b, HALF)];

  function para(name, role, hero) {
    const K = kindOf(hero);
    const A = role === 'spar-a' ? sklej(atak(K), obrona(K)) : sklej(obrona(K), atak(K));
    // trafienia tarczy w zwarciu: przód obręczy w płaszczyźnie styku (x = M), wysokość dowolna w obrębie tarczy
    const spec = A.map((k) => (k.hit?.F ? { ...k, hit: { F: [M, n2(k.F.c[1] + K.shield.RX * Math.sin((k.F.s * Math.PI) / 180))] } } : k));
    const root = hero ? 0 : POM;
    if (root) spec[0] = { ...spec[0], root: [root, 0] };
    const { keys, rots, probes } = build(spec, K, { selector: !hero });
    // Sondy zasięgu (ręka prawie prosta albo złożona przy barku) to wskazówki dla autora klipu: tylko na stronach dev/,
    // na mapie konsola zostaje czysta (prawdziwe przekroczenia zgłasza kompilator rdzenia).
    if (probes.length && /\/dev\//.test(location.pathname || '')) console.warn(`[AkRig] ${name}: ${probes.slice(0, 4).join('; ')}`);
    const contacts = contactsOf(spec, K, root).map((c) => (c.hand === 'F' ? { ...c, axis: 'x', tol: 0.3 } : c));
    const dur = 2 * HALF;
    const props = {
      [hero ? 'dory' : 'jav']: { slot: 'toolN', svg: hero ? DORY : JAV, ...animOf(rots, 'N', dur, true) },
      tarcza: { slot: 'toolF', svg: K.shield.svg, ...animOf(rots, 'F', dur, false) },
    };
    const def = { act: 'drill', dur, sync: true, set: 'panoply', props, keys: clean(keys), contacts };
    if (hero) def.where = `.hero[data-role="${role}"][data-paired]`;
    else def.selector = `.w.peltast.act-drill[data-role="${role}"][data-paired] .ak-rig[data-v]`;
    R.clip(name, def);
  }
  para('spar-a', 'spar-a', true);
  para('spar-b', 'spar-b', true);
  para('spar-a-pom', 'spar-a', false);
  para('spar-b-pom', 'spar-b', false);
})();
