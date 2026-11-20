'use strict';
// Palestra (act-drill). Postać przy stanowisku z rolą ćwiczy obwód: długą pętlę kilku ćwiczeń z krótkimi przejściami
// (niżej, „obwody”). Przy worku (data-role="bag") boks na worku przeplata się z ćwiczeniami bez worka; samotna postać
// na stanowisku pary (spar-a, spar-b bez data-paired) nie ma worka, więc boksuje z cieniem, rzuca dyskiem i oszczepem,
// skacze. Para walczy klipami spar.js. Wariant postaci (data-v) wybiera kolejność i dobór ćwiczeń, więc sąsiedzi nie
// ruszają się równo. Stanowiska bez roli (inne motywy, stare dane) zostają przy klipach jednego ćwiczenia:
// 0 boks na worku, 1 dysk (zamach i wyrzut bez puszczania), 2 przysiady z halterami, 3 skok w dal z halterami.
// Worek wisi w stałym miejscu mapy, 25,6 px przed stopami, więc w jednostkach postaci stoi inaczej dla bohatera
// (k = 1,45) i pomocnika (k = 1,1): boks ma dwie wersje, które różnią się wysunięciem postawy i punktem trafienia.
(() => {
  const AR = window.AtRig;
  if (!AR) return;

  // Rekwizyty rysowane w układzie dłoni: początek w nadgarstku, +y wzdłuż dłoni.
  const DISC = '<g transform="translate(.3,1.1)"><ellipse rx="2.45" ry="2.45" fill="#7a5a2a" stroke="#3f2b12" stroke-width=".2"/>'
    + '<ellipse rx="2.12" ry="2.12" fill="#a07a3c"/><ellipse cx="-.32" cy="-.36" rx="1.36" ry="1.32" fill="#bb9550"/>'
    + '<ellipse cx="-.68" cy="-.77" rx=".56" ry=".45" fill="rgba(255,238,196,.5)"/></g>';
  const HALTER = '<g transform="translate(.1,.5) scale(.72)"><path d="M-3.2,-.9 Q-3.5,-1.9 -2.2,-1.8 Q-1.2,-1.7 -.9,-1 L.9,-1 Q1.2,-1.7 2.3,-1.8 Q3.6,-1.8 3.3,-.7 L3.2,.9 Q3.3,1.8 2.2,1.7 Q1.2,1.6 .9,1 L-.9,1 Q-1.2,1.6 -2.2,1.7 Q-3.4,1.7 -3.2,.8 Z" fill="#8a8173" stroke="#4e483e" stroke-width=".2"/>'
    + '<path d="M-2.8,-1.3 Q-1.8,-1.5 -1.2,-.8 M1.2,-.8 Q1.9,-1.5 2.9,-1.3" fill="none" stroke="rgba(236,228,208,.55)" stroke-width=".22"/></g>';

  const RAD = Math.PI / 180;
  const n2 = (v) => Math.round(v * 100) / 100;
  const n3 = (v) => Math.round(v * 1000) / 1000;
  // Klucz całej sylwetki: miednica, pochylenie, głowa, ramiona jako [kąt, wyprost] — nadgarstek na łuku wokół barku, kąt 0
  // to ramię zwisające, 90 poziomo w przód, wyprost to ułamek długości ręki (domyślnie 0,97). Silnik prowadzi dłoń łukiem
  // (handNp, handFp w rig.js): przy zamachu o 60–90° między kluczami cięciwa skracała rękę i łokieć migotał.
  const P = (t, hip, lean, head, aN, aF, o = {}) => ({ t, hip, lean, head, handNp: [aN[0], aN[1] ?? 0.97], handFp: [aF[0], aF[1] ?? 0.97], ...o });
  // Stopa wsparta na palcach: czubek stoi w miejscu, pięta unosi się o kąt a. Stopa jest sztywna, więc obrót wokół
  // czubka (4,7 u przed kostką), a nie wokół śródstopia, bo inaczej palce wchodzą pod ziemię.
  const TOE = 4.7;
  const palce = (x, a) => [n2(x + TOE * (1 - Math.cos(a * RAD))), n2(-TOE * Math.sin(a * RAD))];
  // Stopa w kroku: uniesiona tak, żeby czubek (palce w dół) ani pięta (palce w górę) nie schodziły pod ziemię.
  const HEEL = 2;
  const nadZiemia = (keys) => keys.map((k) => {
    const o = { ...k };
    for (const s of ['N', 'F']) {
      const f = o[`foot${s}`];
      const a = o[`foot${s}a`];
      if (!f || !a || f[1] === 0) continue;
      const need = a > 0 ? -TOE * Math.sin(a * RAD) : HEEL * Math.sin(a * RAD);
      if (f[1] > need) o[`foot${s}`] = [f[0], n2(need)];
    }
    return o;
  });

  // ---------- boks ----------
  // F (dalsza strona) jest przednią ręką i nogą, N (bliższa) tylną, mocną.
  const S = -17.6; // miednica w lekkim przysiadzie postawy
  const gd = (x, o = {}, y = S) => ({ hip: [x, y], handF: [x + 7.8, y - 11.4], handN: [x + 5, y - 10.4], ...o });

  // Krok z dostawieniem: ciężar na tył, przednia stopa idzie pierwsza, tylna dociąga, stopy nie suną po ziemi.
  const wejscie = (t, x, fF, fN, d) => [
    gd(x - 0.5, { t }, S + 0.2),
    gd(x + d * 0.3, { t: t + 0.16, footF: [fF + d * 0.55, -1.1], footFa: -8, ease: 'out' }),
    gd(x + d * 0.6, { t: t + 0.32, footF: [fF + d, 0], footFa: 0 }, S + 0.2),
    gd(x + d * 0.8, { t: t + 0.46, footN: [fN + d * 0.55, -0.9], footNa: 16 }),
    gd(x + d, { t: t + 0.62, footN: [fN + d, 0], footNa: 0 }),
  ];
  // Odskok: odepchnięcie z przedniej stopy, tylna ląduje pierwsza, przednia dochodzi.
  const odskok = (t, x, fF, fN, d) => [
    gd(x + 0.3, { t, lean: 9 }, S + 0.5),
    gd(x - d * 0.35, { t: t + 0.13, footN: [fN - d * 0.55, -1.2], footNa: 12, footF: [fF + 0.2, -0.5], footFa: 16, lean: 6, ease: 'out' }),
    gd(x - d * 0.7, { t: t + 0.26, footN: [fN - d, 0], footNa: 0 }, S + 0.3),
    gd(x - d * 0.85, { t: t + 0.38, footF: [fF - d * 0.5, -1], footFa: 6 }),
    gd(x - d, { t: t + 0.5, footF: [fF - d, 0], footFa: 0 }),
  ];
  // Prosty przednią ręką: ułamek cofnięcia, szybkie wyjście, odbicie po trafieniu, powrót tą samą linią do gardy.
  const prosty = (t, x, hit, y = S) => [
    gd(x - 0.3, { t, lean: 8, head: 5 }, y + 0.2),
    { t: t + 0.13, hip: [x + 0.8, y - 0.1], lean: 15, head: 7, handF: hit, handN: [x + 7.6, y - 10.8], ease: 'out' },
    { t: t + 0.23, hip: [x + 0.6, y], lean: 13, handF: [hit[0] - 1.2, hit[1] - 0.5] },
    gd(x, { t: t + 0.42, lean: 8, head: 5, ease: 'inout' }, y),
  ];
  // Krzyżowy tylną ręką: ciężar na tylnej nodze, biodro rusza pierwsze, tylna pięta odchodzi od ziemi i całe ciało
  // idzie za pięścią; przednia dłoń zostaje przy brodzie.
  const krzyzowy = (t, x, hit, fN, y = S) => [
    gd(x - 0.9, { t, lean: 5, head: 6 }, y + 0.5),
    { t: t + 0.1, hip: [x + 0.5, y + 0.2], lean: 10, handN: [(x + 4.6 + hit[0]) / 2 - 1, (y - 12.6 + hit[1]) / 2 - 1.4], handF: [x + 8.6, y - 11.8], footN: palce(fN, 18), footNa: 18 },
    { t: t + 0.19, hip: [x + 2.6, y - 0.1], lean: 19, head: 9, handN: hit, handF: [x + 11, y - 10.4], footN: palce(fN, 36), footNa: 36, ease: 'out' },
    { t: t + 0.31, hip: [x + 2.2, y], lean: 17, handN: [hit[0] - 1.3, hit[1] - 0.4], handF: [x + 10.6, y - 10.6] },
    { t: t + 0.46, hip: [x + 0.8, y + 0.1], lean: 11, handN: [x + 7, y - 11], handF: [x + 9, y - 11.8], footN: palce(fN, 14), footNa: 14 },
    gd(x, { t: t + 0.64, lean: 8, head: 5, footN: [fN, 0], footNa: 0, ease: 'inout' }, y),
  ];
  // Sierpowy przednią ręką: pięść wychodzi w górę i w bok, wraca łukiem z góry, a biodro i bark wchodzą w cios, więc
  // łokieć zostaje zgięty (ok. 90°) także w trafieniu.
  const sierpowy = (t, x, hit, y = S) => [
    gd(x - 0.3, { t, lean: 6, head: 5 }, y + 0.3),
    { t: t + 0.12, hip: [x + 0.5, y + 0.1], lean: 10, head: 7, handF: [x + 7.2, y - 13.4], handN: [x + 5.2, y - 10.8] },
    { t: t + 0.22, hip: [x + 1.6, y - 0.1], lean: 18, head: 8, handF: hit, handN: [x + 6.6, y - 11], ease: 'out' },
    { t: t + 0.32, hip: [x + 1.4, y], lean: 16, handF: [hit[0] - 1.1, hit[1] - 0.6] },
    gd(x, { t: t + 0.52, lean: 8, head: 5, ease: 'inout' }, y),
  ];
  // Podbródkowy tylną ręką: kolana się uginają, pięść schodzi do biodra, potem nogi i biodro wypychają ją w górę
  // z łokciem pod pięścią; tylna pięta odchodzi od ziemi jak w krzyżowym.
  const podbrodkowy = (t, x, hit, fN, y = S) => [
    gd(x - 0.4, { t, lean: 7, head: 6, handN: [x + 4.6, y - 6.8] }, y + 1.8),
    { t: t + 0.12, hip: [x + 0.4, y + 1.6], lean: 9, head: 6, handN: [x + 5.6, y - 4.6], handF: [x + 8.2, y - 9.8], footN: palce(fN, 14), footNa: 14 },
    { t: t + 0.24, hip: [x + 3.2, y - 0.4], lean: 21, head: 10, handN: hit, handF: [x + 11.2, y - 10.6], footN: palce(fN, 30), footNa: 30, ease: 'out' },
    { t: t + 0.36, hip: [x + 2.6, y - 0.2], lean: 18, handN: [hit[0] - 0.9, hit[1] + 0.5], handF: [x + 10.6, y - 10.8] },
    { t: t + 0.52, hip: [x + 0.8, y + 0.1], lean: 11, handN: [x + 6.6, y - 10.6], handF: [x + 8.8, y - 11.6], footN: palce(fN, 10), footNa: 10 },
    gd(x, { t: t + 0.7, lean: 8, head: 5, footN: [fN, 0], footNa: 0, ease: 'inout' }, y),
  ];
  // Kiwanie: kolana się uginają, głowa schodzi łukiem pod linią ciosu i wraca z drugiej strony.
  const kiwanie = (t, x, y = S) => [
    gd(x - 0.5, { t: t + 0.22, lean: 14, head: 2 }, y + 2.6),
    gd(x + 0.3, { t: t + 0.46, lean: 17, head: 6 }, y + 2.3),
    gd(x, { t: t + 0.74, lean: 8, head: 5, ease: 'inout' }, y),
  ];
  // Opuszczona garda: dwa spokojne oddechy, barki i dłonie unoszą się z klatką, stopy stoją.
  const oddech = (t, x, n = 2) => {
    const out = [{ t, hip: [x, S - 0.5], lean: 3, head: -2, handF: [x + 6.4, S - 6.8], handN: [x + 4.4, S - 7.6], ease: 'inout' }];
    for (let i = 0; i < n; i++) {
      const s = t + i * 1.3;
      out.push({ t: s + 0.6, hip: [x, S - 0.8], lean: 0, head: -4, handF: [x + 6.5, S - 7.6], handN: [x + 4.5, S - 8.4], ease: 'inout' });
      out.push({ t: s + 1.3, hip: [x, S - 0.5], lean: 4, head: 0, handF: [x + 6.3, S - 6.6], handN: [x + 4.3, S - 7.4], ease: 'inout' });
    }
    return out;
  };

  // Klipy jednego ćwiczenia tylko na stanowiskach bez roli. Bez tego warunku ich rekwizyty (display:inline z reguły
  // klipu) wisiałyby też na postaciach z rolą, bo silnik pokazuje rekwizyty każdego pasującego klipu, a nie tylko
  // zwycięskiego: haltery w dłoniach w czasie boksu w obwodzie. Postacie w parze dostają klipy spar.js.
  const BEZ_ROLI = ':not([data-role])';
  // root: wysunięcie postawy; high/low: punkty trafienia nadgarstka prostego i krzyżowego (względem root).
  function boks(root, high, low) {
    const X = 1; // miednica w postawie przy worku
    const F = 4.6; // przednia stopa przy worku
    const N = -3.4; // tylna stopa przy worku
    const d = 2.4; // długość wejścia i odskoku
    const keys = [
      gd(X - d, { t: 0, root: [root, 0], lean: 7, head: 3, footF: [F - d, 0], footN: [N - d, 0], footFa: 0, footNa: 0 }),
      ...wejscie(0.3, X - d, F - d, N - d, d),
      gd(X - 0.1, { t: 1.12, lean: 8, head: 5 }),
      ...prosty(1.28, X, high),
      ...prosty(1.78, X, [high[0] + 0.3, high[1] + 0.6]),
      ...krzyzowy(2.28, X, low, N),
      gd(X, { t: 3.08, lean: 7, head: 4 }),
      ...odskok(3.24, X, F, N, d),
      ...oddech(3.92, X - d),
      gd(X - d, { t: 6.5, lean: 7, head: 3, ease: 'inout' }),
      ...wejscie(6.62, X - d, F - d, N - d, d),
      gd(X, { t: 7.34, lean: 8, head: 5 }),
      ...prosty(7.44, X, high),
      ...krzyzowy(7.9, X, low, N),
      ...prosty(8.56, X, [high[0] + 0.3, high[1] + 0.4]),
      // unik: kolana uginają się, głowa schodzi z linii ciosu
      gd(X - 0.6, { t: 9.1, lean: 17, head: 4 }, S + 2.2),
      gd(X, { t: 9.34, lean: 8, head: 5 }),
      ...odskok(9.42, X, F, N, d),
      gd(X - d, { t: 10.6, lean: 7, head: 3, ease: 'inout' }),
    ];
    return { act: 'drill', v: 0, dur: 10.6, set: 'boxer', where: BEZ_ROLI, keys: nadZiemia(keys) };
  }
  // Worek: przód 20,3 px przed stopami, trafienie ok. 26 do 31 px nad ziemią.
  AR.clip('drill', boks(1.2, [11.2, -21.6], [11.6, -20.4]));
  AR.clip('drill-pom', { ...boks(2.8, [14.3, -27.6], [14.7, -26]), selector: `.w.peltast.act-drill${BEZ_ROLI} .rig[data-v="0"]` });

  // ---------- dysk ----------
  // Przednia noga F, tylna N, dysk w bliższej ręce: dwa wahadła rozgrzewki, zamach jak u dyskobola Myrona (tułów nisko,
  // dysk w górze za plecami, wolna dłoń przy kolanie), bieg ramienia dołem, wyrzut bez puszczania, dostawienie tylnej
  // nogi, powrót na miejsce krokami i wycieranie dysku.
  const R0 = { hip: [-0.2, -19.2], lean: 2, head: 0 };
  const DYSK = [
    P(0, R0.hip, R0.lean, R0.head, [5, 0.97], [24, 0.9], { footF: [3.2, 0], footN: [-3.6, 0], footFa: 0, footNa: 0 }),
    // dysk do piersi, wolna dłoń go podtrzymuje
    P(0.8, [0.2, -19], 5, 2, [66, 0.6], [62, 0.62]),
    // pierwsze wahadło: ramię N przechodzi w tył łukiem dołem
    P(1.2, [-0.3, -18.8], 8, 0, [22, 0.97], [66, 0.75]),
    P(1.55, [-1.2, -18.2], 16, -8, [-46, 0.97], [62, 0.92], { ease: 'out' }),
    P(1.9, [-0.5, -18.6], 9, -3, [14, 0.97], [66, 0.82]),
    P(2.25, [0.3, -19], 5, 0, [72, 0.8], [66, 0.7], { ease: 'out' }),
    // drugie, głębsze wahadło kończy się zamachem
    P(2.62, [-0.4, -18.6], 10, -3, [22, 0.97], [62, 0.8]),
    P(3, [-1.6, -16.9], 21, -13, [-46, 0.97], [36, 0.92]),
    P(3.32, [-2.5, -15.7], 30, -22, [-98, 0.97], [4, 0.97], { ease: 'out' }),
    P(3.74, [-2.6, -15.5], 31, -23, [-101, 0.97], [3, 0.97]),
    // wyrzut: biodro prowadzi, ramię zostaje w tyle, potem przechodzi dołem i wylatuje przed ciało
    P(3.96, [0.2, -16.9], 18, -10, [-62, 0.97], [34, 0.9], { footN: palce(-3.6, 16), footNa: 16 }),
    P(4.08, [2, -18], 6, -4, [-6, 0.97], [20, 0.8], { footN: palce(-3.6, 30), footNa: 30 }),
    P(4.2, [3, -19.2], -6, -4, [80, 0.98], [-14, 0.85], { footN: palce(-3.6, 44), footNa: 44, ease: 'out' }),
    P(4.44, [3.6, -19.4], -3, -2, [112, 0.98], [-20, 0.85], { footN: [0.4, -2.8], footNa: 22 }),
    P(4.66, [4.1, -19], 4, 0, [98, 0.97], [-6, 0.85], { footN: [4.6, -1], footNa: -4 }),
    P(4.84, [4.3, -18.8], 8, 0, [82, 0.97], [4, 0.85], { footN: [6.2, 0], footNa: 0 }),
    // patrzy za rzutem, opuszcza ramię
    P(5.5, [4.3, -19.2], 3, -6, [16, 0.97], [30, 0.85]),
    // cofa się na stanowisko: drobne kroki, zawsze jedna stopa w górze
    P(6.1, [4, -19.3], 3, 0, [12, 0.97], [26, 0.85]),
    P(6.45, [3.2, -19.5], 3, 0, [10, 0.97], [24, 0.85], { footF: [2.2, -1.3], footFa: 10 }),
    P(6.8, [2, -19.2], 3, 0, [8, 0.97], [24, 0.85], { footF: [0.8, 0], footFa: 0 }),
    P(7.15, [1.2, -19.5], 3, 0, [7, 0.97], [24, 0.85], { footN: [2.6, -1.4], footNa: 8 }),
    P(7.5, [0.4, -19.2], 3, 0, [6, 0.97], [24, 0.85], { footN: [-1, 0], footNa: 0 }),
    P(7.85, [0.9, -19.5], 3, 0, [6, 0.97], [24, 0.85], { footF: [2, -1.2], footFa: -6 }),
    P(8.15, [1, -19.2], 3, 0, [5, 0.97], [24, 0.85], { footF: [3.2, 0], footFa: 0 }),
    P(8.5, [0.2, -19.5], 3, 0, [5, 0.97], [24, 0.85], { footN: [-2.4, -1.2], footNa: 8 }),
    P(8.8, R0.hip, 3, 0, [60, 0.62], [58, 0.62], { footN: [-3.6, 0], footNa: 0 }),
    // przeciera dysk wolną dłonią
    P(9.15, R0.hip, 7, 9, [62, 0.62], [68, 0.72]),
    P(9.45, R0.hip, 7, 9, [62, 0.62], [52, 0.6]),
    P(9.75, R0.hip, 7, 9, [62, 0.62], [68, 0.72]),
    P(10.05, R0.hip, 7, 9, [62, 0.62], [52, 0.6]),
    P(11, R0.hip, R0.lean, R0.head, [5, 0.97], [24, 0.9]),
  ];
  AR.clip('drill-dysk', {
    act: 'drill', v: 1, dur: 11, set: 'boxer', where: BEZ_ROLI,
    props: { disc: { slot: 'toolN', svg: DISC } },
    keys: nadZiemia(DYSK),
  });

  // ---------- przysiady z halterami ----------
  // Ciężarki idą w tył, gdy kolana się zginają, i wylatują do przodu przy wstawaniu; na górze wspięcie na palce.
  const FN = -1.5; // tylna stopa
  const FF = 1.7; // przednia stopa
  const stoi = (t, x = 0, o = {}) => P(t, [x + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], o);
  const stopy = (x) => ({ footN: [x + FN, 0], footF: [x + FF, 0], footNa: 0, footFa: 0 });
  const przysiad = (t) => [
    stoi(t, 0, { footN: [FN, 0], footF: [FF, 0], footNa: 0, footFa: 0 }),
    P(t + 0.45, [-1.5, -15.6], 12, -8, [-26, 0.97], [-22, 0.97], { ease: 'in' }),
    P(t + 0.9, [-3.8, -9.8], 27, -22, [-44, 0.97], [-40, 0.97], { ease: 'out' }),
    P(t + 1.08, [-3.9, -9.6], 28, -23, [-46, 0.97], [-42, 0.97]),
    P(t + 1.45, [-1.8, -14.2], 15, -10, [24, 0.97], [28, 0.97], { ease: 'in' }),
    P(t + 1.78, [0.4, -19.7], 0, -2, [96, 0.98], [100, 0.98], { footN: palce(FN, 30), footF: palce(FF, 30), footNa: 30, footFa: 30, ease: 'out' }),
    P(t + 1.98, [0.4, -19.8], -1, -2, [100, 0.98], [104, 0.98]),
    P(t + 2.28, [0.3, -19.6], 1, 0, [56, 0.97], [60, 0.97], { footN: [FN, 0], footF: [FF, 0], footNa: 0, footFa: 0 }),
  ];
  AR.clip('drill-haltery', {
    act: 'drill', v: 2, dur: 9.6, set: 'boxer', where: BEZ_ROLI,
    props: { halN: { slot: 'toolN', svg: HALTER }, halF: { slot: 'toolF', svg: HALTER } },
    keys: nadZiemia([
      stoi(0, 0, { footN: [FN, 0], footF: [FF, 0], footNa: 0, footFa: 0 }),
      ...przysiad(0.3),
      ...przysiad(2.7),
      ...przysiad(5.1),
      // odpoczynek: opuszcza ciężarki, przestępuje z nogi na nogę, oddycha
      stoi(7.7),
      P(8.05, [0.7, -19.5], 1, 0, [6, 0.97], [12, 0.97], { footN: [FN + 0.3, -1.1], footNa: 8 }),
      P(8.3, [0.2, -19.6], 3, 0, [6, 0.97], [12, 0.97], { footN: [FN, 0], footNa: 0 }),
      P(8.6, [-0.4, -19.5], 2, 0, [6, 0.97], [12, 0.97], { footF: [FF - 0.3, -1], footFa: 6 }),
      stoi(8.85, 0, { footF: [FF, 0], footFa: 0 }),
      P(9.25, [0.2, -19.8], 0, -3, [9, 0.97], [15, 0.97]),
      stoi(9.6),
    ]),
  });

  // ---------- skok w dal z halterami ----------
  // Dwa wymachy, głęboki przysiad, wyrzut ramion i odbicie, lot ze zgiętymi kolanami, ciężarki w tył na końcu lotu,
  // lądowanie w przysiadzie, wstanie i powrót drobnymi krokami tyłem.
  const J = -7; // miejsce odbicia
  const L = 2.6; // miejsce lądowania
  const st = (t, x, o = {}) => stoi(t, x, o);
  const SKOK = [
    st(0, J, stopy(J)),
    P(0.5, [J + 0.3, -19.7], 0, -1, [92, 0.98], [96, 0.98], { ease: 'out' }),
    P(1, [J - 1.4, -15], 16, -11, [-40, 0.97], [-36, 0.97]),
    P(1.5, [J + 0.2, -19], 3, -3, [96, 0.98], [100, 0.98], { ease: 'inout' }),
    P(2.1, [J - 3.4, -11], 28, -22, [-50, 0.97], [-46, 0.97]),
    P(2.34, [J - 3.5, -10.8], 28, -22, [-52, 0.97], [-48, 0.97]),
    // odbicie: ramiona pierwsze, pięty w górę, cała postać wyprostowana w ukosie
    P(2.56, [J - 0.8, -15], 22, -14, [20, 0.97], [24, 0.97], { ease: 'in' }),
    P(2.7, [J + 2.4, -19.1], 12, -8, [104, 0.98], [108, 0.98], { footN: palce(J + FN, 42), footF: palce(J + FF, 42), footNa: 42, footFa: 42 }),
    // lot
    P(2.92, [J + 4.6, -21.6], 8, -6, [120, 0.98], [124, 0.98], { footN: [J + 3, -4.6], footF: [J + 6.4, -4.8], footNa: 22, footFa: 22, ease: 'out' }),
    P(3.12, [J + 7.2, -20.8], 12, -8, [70, 0.98], [74, 0.98], { footN: [J + 8.2, -5.2], footF: [J + 11.2, -5.4], footNa: -6, footFa: -6 }),
    P(3.28, [L - 0.6, -17.6], 16, -10, [10, 0.98], [14, 0.98], { footN: [L + FN, -1.8], footF: [L + FF, -2], footNa: -14, footFa: -14 }),
    // lądowanie: stopy stają i już nie suną, kolana przejmują ciężar
    P(3.38, [L - 1.6, -14.2], 22, -15, [34, 0.97], [38, 0.97], { ...stopy(L), ease: 'out' }),
    P(3.62, [L - 3.7, -9.8], 30, -24, [78, 0.97], [82, 0.97], { ease: 'out' }),
    P(3.95, [L - 3.6, -10], 28, -22, [74, 0.97], [78, 0.97]),
    st(4.7, L),
    // oddech i powrót tyłem drobnymi krokami
    P(5.3, [L + 0.2, -19.8], 0, -3, [9, 0.97], [15, 0.97]),
    st(5.8, L),
    ...[1, 2, 3].flatMap((i) => {
      const a = L + ((J - L) * (i - 1)) / 3;
      const b = L + ((J - L) * i) / 3;
      const t = 6 + (i - 1) * 1.1;
      return [
        P(t + 0.26, [a - 0.3, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footN: [(a + b) / 2 + FN, -1.2], footNa: 8 }),
        P(t + 0.52, [b + 0.8, -19.2], 2, 0, [6, 0.97], [12, 0.97], { footN: [b + FN, 0], footNa: 0 }),
        P(t + 0.78, [b + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footF: [(a + b) / 2 + FF, -1.1], footFa: 10 }),
        P(t + 1.04, [b + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footF: [b + FF, 0], footFa: 0 }),
      ];
    }),
    st(9.8, J),
  ];
  AR.clip('drill-skok', {
    act: 'drill', v: 3, dur: 9.8, set: 'boxer', where: BEZ_ROLI,
    props: { halN: { slot: 'toolN', svg: HALTER }, halF: { slot: 'toolF', svg: HALTER } },
    keys: nadZiemia(SKOK),
  });

  // ---------- obwody ----------
  // Obwód to lista odcinków (ćwiczeń). Odcinek to klucze w czasie własnym od 0, pierwszy klucz to jego poza wyjściowa.
  // obwod() skleja odcinki z przesunięciem czasu, a między nimi wstawia przejście (przejscie): stopy przestawiają się
  // krokami, miednica, tułów i ręce płyną od końca jednego odcinka do początku następnego. Ręce w kluczach bywają
  // w dwóch zapisach: [kąt, wyprost] wokół barku (P) albo punkt nadgarstka (boks). Silnik nie przechodzi płynnie
  // między nimi, więc w chwili zmiany zapisu wstawiamy klucz bliźniaczy w tym samym czasie (zerowy odcinek, którego
  // silnik nie próbkuje) z tą samą pozą w drugim zapisie (przelacz).
  const SK = AR.skeleton;
  if (!SK) return;
  const ARM = SK.ua + SK.fa;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const rotv = ([x, y], a) => {
    const c = Math.cos(a * RAD);
    const s = Math.sin(a * RAD);
    return [x * c - y * s, x * s + y * c];
  };
  const wrap = (a) => a - 360 * Math.round(a / 360);
  const lerp = (a, b, u) => a + (b - a) * u;
  const lerpV = (a, b, u) => a.map((v, i) => n2(lerp(v, b[i], u)));
  // Bark i nadgarstek z pozy (te same wzory co solve() w rig.js).
  const bark = (k, s) => add(add(k.hip, rotv(SK.waist, k.hipa || 0)), rotv(SK[`shoulder${s}`], (k.hipa || 0) + k.lean));
  const kart = (k, s) => {
    const p = k[`hand${s}p`];
    const sh = bark(k, s);
    if (p) return add(sh, [Math.sin(p[0] * RAD) * ARM * p[1], Math.cos(p[0] * RAD) * ARM * p[1]]);
    return k[`hand${s}`] || add(sh, [s === 'N' ? 0.9 : -0.9, ARM - 0.7]);
  };
  // Punkt nadgarstka zapisany jako [kąt, wyprost] względem barku pozy k (wyprost najwyżej 0,97, ręka nie strzela).
  const cel = (k, s, pt) => {
    const sh = bark(k, s);
    const v = [pt[0] - sh[0], pt[1] - sh[1]];
    return [n2(Math.atan2(v[0], v[1]) / RAD), n2(Math.min(0.97, Math.hypot(v[0], v[1]) / ARM))];
  };
  // Cios w powietrze: nadgarstek na wyproście e pod kątem a od barku pozy k.
  const wPowietrze = (k, s, e, a) => kart({ ...k, [`hand${s}p`]: [a, e] }, s).map(n2);

  // Pełny stan pozy: pole pominięte w kluczu przechodzi z poprzedniego (jak normalize() w rig.js).
  const POLA = ['root', 'hip', 'hipa', 'lean', 'head', 'handN', 'handF', 'handNp', 'handFp', 'footN', 'footF', 'footNa', 'footFa', 'elbowN', 'elbowF'];
  const START = { root: [0, 0], hip: [0.2, -19.6], hipa: 0, lean: 2, head: 0, handN: null, handF: null, handNp: [6, 0.97], handFp: [12, 0.97], footN: [FN, 0], footF: [FF, 0], footNa: 0, footFa: 0, elbowN: -1, elbowF: -1 };
  const dalej = (s, k) => {
    const o = { ...s };
    for (const c of POLA) if (k[c] !== undefined) o[c] = k[c];
    return o;
  };
  // Klucz z punktem nadgarstka wyłącza zapis kątowy tej ręki (inaczej silnik wziąłby kąt z poprzedniego klucza).
  const tryb = (k) => {
    const o = { ...k };
    for (const s of ['N', 'F']) if (o[`hand${s}`] !== undefined && o[`hand${s}p`] === undefined) o[`hand${s}p`] = null;
    return o;
  };
  const przesun = (keys, dx) => keys.map((k) => {
    const o = { ...k };
    for (const c of ['hip', 'handN', 'handF', 'footN', 'footF']) if (Array.isArray(k[c])) o[c] = [n2(k[c][0] + dx), k[c][1]];
    return o;
  });
  const gladko = (u) => u * u * (3 - 2 * u);

  // Przejście między pozami a i b (pełne stany). Stopa, która ma dalej niż KROK, idzie kilkoma krokami; przy ruchu
  // w tył pierwsza idzie tylna (N), w przód przednia (F). Kąty ramion a sprowadzamy do najbliższych kątom b (klucz
  // bliźniaczy na początku), żeby ręka po rzucie nie wracała pełnym obrotem.
  const KROK = 2.8;
  const T_KROK = 0.36;
  function przejscie(a0, b) {
    const keys = [];
    const a = { ...a0 };
    const re = {};
    for (const s of ['N', 'F']) {
      const pa = a[`hand${s}p`];
      const pb = b[`hand${s}p`];
      if (!pa || !pb) continue;
      const v = n2(pb[0] - wrap(pb[0] - pa[0]));
      if (Math.abs(v - pa[0]) > 1e-3) re[`hand${s}p`] = a[`hand${s}p`] = [v, pa[1]];
    }
    if (Object.keys(re).length) keys.push({ t: 0, ...re });
    const d = { N: b.footN[0] - a.footN[0], F: b.footF[0] - a.footF[0] };
    const order = d.N + d.F < 0 ? ['N', 'F'] : ['F', 'N'];
    const n = {};
    for (const s of ['N', 'F']) n[s] = Math.abs(d[s]) < 0.08 ? 0 : Math.ceil(Math.abs(d[s]) / KROK - 1e-6);
    const steps = [];
    for (let i = 0; i < Math.max(n.N, n.F); i++) for (const s of order) if (i < n[s]) steps.push([s, i]);
    const armD = Math.max(...['N', 'F'].map((s) => Math.hypot(...add(kart(b, s), kart(a, s).map((v) => -v)))));
    const moved = steps.length || armD > 0.3 || Math.hypot(b.hip[0] - a.hip[0], b.hip[1] - a.hip[1]) > 0.1
      || Math.abs(b.lean - a.lean) > 0.5 || Math.abs(b.head - a.head) > 0.5;
    if (!moved) return { keys, T: 0 };
    const T0 = 0.18;
    const T = n3(Math.max(0.5 + armD / 18 + Math.abs(b.hip[1] - a.hip[1]) / 14, T0 + steps.length * T_KROK + 0.22));
    // Poza pośrednia w chwili tau: miednica, tułów i ręce płyną gładko od a do b. W marszu (feet: stopy w tej chwili)
    // miednica idzie nad stopami, a nie gładko od a do b: przy długim przejściu gładki ruch wyprzedzał kroki o ponad
    // 1 u i noga nie sięgała ziemi.
    const offA = a.hip[0] - (a.footN[0] + a.footF[0]) / 2;
    const offB = b.hip[0] - (b.footN[0] + b.footF[0]) / 2;
    const pose = (tau, feet) => {
      const u = gladko(tau / T);
      const k = { t: n3(tau), hip: lerpV(a.hip, b.hip, u), lean: n2(lerp(a.lean, b.lean, u)), head: n2(lerp(a.head, b.head, u)), ease: 'linear' };
      if (feet) k.hip[0] = n2((feet.N + feet.F) / 2 + lerp(offA, offB, u));
      // Ręce zawsze łukiem wokół barku (kąt i wyprost): cięciwa między gardą a zwisem prostowała łokieć w połowie drogi.
      for (const s of ['N', 'F']) {
        const pa = a[`hand${s}p`] || cel(a, s, kart(a, s));
        const pb0 = b[`hand${s}p`] || cel(b, s, kart(b, s));
        const pb = [pa[0] + wrap(pb0[0] - pa[0]), pb0[1]];
        k[`hand${s}p`] = lerpV(pa, pb, u);
        if (a[`elbow${s}`] !== b[`elbow${s}`]) k[`elbow${s}`] = n2(lerp(a[`elbow${s}`], b[`elbow${s}`], u));
      }
      return k;
    };
    // bez kroków: dwie pozy pośrednie, żeby ręce szły łukiem, a nie cięciwą między a i b
    if (!steps.length) keys.push(pose(T / 3), pose((2 * T) / 3));
    const at = { N: a.footN[0], F: a.footF[0] };
    steps.forEach(([s, i], j) => {
      const t0 = T0 + j * T_KROK;
      const from = at[s];
      const to = n2(a[`foot${s}`][0] + (d[s] * (i + 1)) / n[s]);
      keys.push({ ...pose(t0 + T_KROK * 0.5, { ...at, [s]: (from + to) / 2 }), [`foot${s}`]: [n2((from + to) / 2), -1.2], [`foot${s}a`]: d[s] < 0 ? 8 : 12 });
      keys.push({ ...pose(t0 + T_KROK, { ...at, [s]: to }), [`foot${s}`]: [to, 0], [`foot${s}a`]: 0 });
      at[s] = to;
    });
    // stopa, która tylko zmienia kąt (zejście z palców), dochodzi razem z resztą
    return { keys, T };
  }

  // Zmiana zapisu ręki między kluczami: klucz bliźniaczy w tej samej chwili (opis na początku działu).
  function przelacz(keys) {
    const out = [];
    let s0 = { ...START };
    let prev = null;
    for (const k of keys) {
      const s1 = dalej(s0, k);
      if (prev) {
        const d1 = {};
        const d2 = {};
        for (const s of ['N', 'F']) {
          const p0 = s0[`hand${s}p`];
          const p1 = s1[`hand${s}p`];
          if (p0 && !p1) Object.assign(d1, { [`hand${s}p`]: null, [`hand${s}`]: kart(s0, s).map(n2) });
          if (!p0 && p1) Object.assign(d2, { [`hand${s}p`]: null, [`hand${s}`]: kart(s1, s).map(n2) });
        }
        if (Object.keys(d1).length) out.push({ t: prev.t, ease: prev.ease, ...d1 });
        if (Object.keys(d2).length) {
          const { show, hide, ...rest } = k;
          out.push({ ...rest, ...d2 });
        }
      }
      out.push(k);
      prev = k;
      s0 = s1;
    }
    return out;
  }

  // normalize() w rig.js prostuje małe zniżenia miednicy (STAND_EASE) w klipach bez selector. Prostujemy je tu sami,
  // żeby barki w kluczach bliźniaczych i przejściach liczyły się z tej samej miednicy co w silniku, a na koniec
  // podajemy wartość, którą silnik wyprostuje z powrotem do naszej (klip z selector dostaje ją wprost).
  const STAND_EASE = 1.4;
  const prostuj = (y) => {
    const d = y - SK.stand;
    return d > 0 && d < STAND_EASE ? SK.stand + (d * d) / STAND_EASE : y;
  };
  const wstecz = (y) => {
    const d = y - SK.stand;
    return d > 0 && d < STAND_EASE ? SK.stand + Math.sqrt(d * STAND_EASE) : y;
  };
  // Zasięg nóg: w szerokim rozkroku (przejście, krok w marszu, wejście do postawy) stopa leżała do 0,4 u poza zasięgiem
  // nogi z miednicą na wysokości kluczy, więc silnik odrywał ją od ziemi. Miednicę zniżamy tyle, żeby obie kostki
  // leżały ZAPAS u w zasięgu. Każdy klucz dostaje miednicę wprost: zniżenie jednego klucza nie przechodzi na następne.
  const ZAPAS = 0.1;
  function dosieg(keys) {
    const L = SK.thigh + SK.shin - ZAPAS;
    let s = { ...START };
    return keys.map((k) => {
      s = dalej(s, k);
      if (k.hipa !== undefined) s.hipa = k.hipa;
      let y = s.hip[1];
      for (const side of ['N', 'F']) {
        const j = rotv(SK[`hip${side}`], s.hipa || 0);
        const ank = add(s[`foot${side}`], rotv([0, -SK.ankle], s[`foot${side}a`] || 0));
        const dx = ank[0] - (s.hip[0] + j[0]);
        if (Math.abs(dx) >= L) continue;
        const need = ank[1] - Math.sqrt(L * L - dx * dx) - j[1];
        if (need > y) y = need;
      }
      return { ...k, hip: [s.hip[0], n3(y)] };
    });
  }

  // Sklejenie odcinków w pętlę: ostatni klucz to pełna poza pierwszego, więc pętla się domyka.
  function obwod(ctx, segs) {
    const out = [];
    let t = 0;
    let s = { ...START, root: [ctx.R, 0] };
    let first = null;
    const odcinki = []; // [początek, nazwa]: spis do podglądu i pomiarów
    const push = (keys, dt) => {
      for (const k of keys) {
        const o = tryb({ ...k, t: n3(k.t + dt) });
        if (o.hip) o.hip = [o.hip[0], prostuj(o.hip[1])];
        out.push(o);
        s = dalej(s, o);
      }
    };
    for (const seg of segs) {
      const b = dalej(s, tryb(seg[0]));
      b.hip = [b.hip[0], prostuj(b.hip[1])];
      odcinki.push([t, seg.nazwa || '?']);
      if (!first) {
        // Pierwszy klucz w zapisie kątowym: silnik przenosi pole wstecz od pierwszego klucza, w którym się pojawia,
        // więc kąt z dalszego klucza nadpisałby punkty nadgarstka wcześniejszych kluczy. Punkt nadgarstka też jest od
        // początku: przejście z punktu do pustego pola w ostatnim kluczu wywraca próbkowanie.
        first = { ...b };
        for (const h of ['N', 'F']) {
          const p = kart(first, h).map(n2);
          if (!first[`hand${h}p`]) first[`hand${h}p`] = cel(first, h, p);
          first[`hand${h}`] = p;
          // Kąt dłoni w linii przedramienia: silnik przenosi kąt dłoni wstecz od pierwszego klucza, który go ma, więc
          // bez tego zgięcie nadgarstka przy ciężarkach (handNa w skłonie, prosto) wygięłoby dłonie od początku pętli.
          // Drugi klucz go zeruje (null), bo silnik przenosi też w przód, a kąt bezwzględny w ruchu wyginałby dłoń.
          first[`hand${h}a`] = n2(przedramie(first, h));
        }
        push([{ ...first, t: 0, show: seg[0].show, hide: seg[0].hide }], 0);
        push(seg.slice(1), 0);
      } else {
        const tr = przejscie(s, b);
        push(tr.keys, t);
        t = n3(t + tr.T);
        odcinki[odcinki.length - 1][0] = t;
        push(seg, t);
      }
      t = n3(t + seg[seg.length - 1].t);
    }
    const tr = przejscie(s, first);
    push(tr.keys, t);
    t = n3(t + tr.T);
    push([{ ...first, t: 0 }], t);
    const drugi = out.find((k) => k.t > 0);
    for (const h of ['N', 'F']) if (drugi && drugi[`hand${h}a`] === undefined) drugi[`hand${h}a`] = null;
    let keys = dosieg(nadZiemia(przelacz(out)));
    if (!ctx.selector) keys = keys.map((k) => (k.hip ? { ...k, hip: [k.hip[0], n3(wstecz(k.hip[1]))] } : k));
    return { dur: t, odcinki, keys };
  }

  // ---------- odcinki ----------
  const baza = (t, x) => stoi(t, x, stopy(x));
  const nazwij = (nazwa, keys) => Object.assign(keys, { nazwa });

  // Ciężarki i dysk leżą na ławce przed postacią (z ziemi ręce lalki nie sięgają nawet w głębokim przysiadzie).
  // Podniesienie: skłon z biodrami w tył i lekko ugiętymi kolanami, ręce sięgają w przód i w dół, w chwili chwytu
  // rekwizyt z ławki znika, a ten w dłoni się pojawia; odłożenie odwrotnie. Rekwizyt na ławce stoi dokładnie tam, gdzie
  // byłby w dłoni w tej pozie (ik2 z rig.js), i dotyka blatu najniższym punktem.
  // Ławka stoi w całości przed czubkiem przedniej stopy (FF + 4,7 u przed kostką, czyli 6,4 u przed miejscem) i przed
  // kolanami w skłonie (ok. 4 u): przy niskiej ławce tuż przed stopami (dawniej 2,2 u, blat 8 u) postać w przysiadzie
  // siedziała udami na blacie, a stojąc miała nogi ławki wokół stóp. Dalej i wyżej blat sięgają ręce z samego skłonu.
  const LAWA_H = 11.2; // wysokość blatu
  const LAWA_X = 7.2; // lewa krawędź ławki przed miejscem podniesienia
  const LAWA_W = 6.2; // szerokość blatu
  const LAWA = `<rect x="0" y="${-LAWA_H}" width="${LAWA_W}" height=".95" rx=".25" fill="#93683a" stroke="#4a3018" stroke-width=".22"/>`
    + `<path d="M.5,${n2(-LAWA_H + 0.4)} H${LAWA_W - 0.5}" stroke="rgba(255,226,170,.35)" stroke-width=".25"/>`
    + `<path d="M.75,${n2(-LAWA_H + 0.95)} V0 M${LAWA_W - 0.75},${n2(-LAWA_H + 0.95)} V0" stroke="#6b4724" stroke-width=".75"/>`
    + `<path d="M.75,-3.2 H${LAWA_W - 0.75}" stroke="#5a3b1e" stroke-width=".4"/>`;
  const SCHYL = (x) => ({ hip: [x - 2.6, -16], lean: 70, head: 16 });
  const DNO = {
    disc: (palm, a) => add(palm, rotv([0.3, 1.1], a))[1] + 2.45,
    // halter: pół długości 3,3 i pół wysokości 1,7 w skali 0,72 (łuki obrysu nie dochodzą do punktów kontrolnych)
    hal: (palm, a) => add(palm, rotv([0.1, 0.5], a))[1] + Math.abs(Math.sin(a * RAD)) * 2.35 + Math.abs(Math.cos(a * RAD)) * 1.22,
  };
  // Zgięcie nadgarstka przy ciężarkach: przedramię w skłonie idzie ok. 60–70° w przód od pionu, więc dłoń zgina się
  // w górę (najwyżej o WYGIECIE), żeby halter leżał na blacie prawie płasko, a nie stał na rogu.
  const WYGIECIE = 45;
  // Kąt przedramienia w pozie k (dłoń w linii przedramienia): klucz przed skłonem dostaje go jako handNa, bo silnik
  // płynnie przechodzi tylko między kluczami, które oba mają kąt dłoni.
  const przedramie = (k, s) => AR.ik2(bark(k, s), kart(k, s), SK.ua, SK.fa, -1).th2;
  function schyl(ctx, kind, x) {
    const pose = { ...SCHYL(x) };
    const k = { hip: pose.hip, lean: pose.lean, head: pose.head };
    // ławka chowana poza blokiem (ctx.ukryj) ma osobną kopię na rodzaj rekwizytu: widać tylko tę z bieżącego bloku
    const bench = `lawa${ctx.ukryj ? kind : ''}${Math.round((x + 20) * 10)}`;
    ctx.lawa = bench;
    ctx.props[bench] ||= { z: 'propsB', at: [n2(ctx.R + x + LAWA_X), 0], svg: LAWA };
    const hands = kind === 'disc' ? { N: [x + 8.2, -14] } : { N: [x + 9.2, -14], F: [x + 10.6, -14] };
    for (const [s, T0] of Object.entries(hands)) {
      let T = T0;
      let r;
      let palm;
      let a;
      for (let i = 0; i < 8; i++) {
        r = AR.ik2(bark(pose, s), T, SK.ua, SK.fa, -1);
        a = kind === 'disc' ? r.th2 : r.th2 + Math.min(WYGIECIE, Math.max(0, -r.th2));
        palm = add(r.end, rotv(SK.palm, a));
        const low = DNO[kind === 'disc' ? 'disc' : 'hal'](palm, a) + LAWA_H;
        if (Math.abs(low) < 0.01) break;
        T = [T[0], T[1] - low - 0.02];
      }
      if (r.over > 0.05) console.warn(`[AtRig] drill ${kind}: ręka ${s} nie sięga ławki (${r.over.toFixed(2)} u)`);
      k[`hand${s}`] = T.map(n2);
      if (kind !== 'disc') k[`hand${s}a`] = n2(a);
      const name = kind === 'disc' ? 'discR' : `hal${s}R`;
      ctx.props[name] = { z: 'propsB', at: [n2(ctx.R + palm[0]), n2(palm[1])], rot: n2(a), svg: kind === 'disc' ? DISC : HALTER };
    }
    // przy dysku wolna dłoń opiera się na kolanie
    if (kind === 'disc') k.handF = [x + 3.4, -12.8];
    ctx.props[kind === 'disc' ? 'disc' : 'halN'] = { slot: 'toolN', svg: kind === 'disc' ? DISC : HALTER };
    if (kind !== 'disc') ctx.props.halF = { slot: 'toolF', svg: HALTER };
    return k;
  }
  // Dłonie w linii przedramion w pozie stojącej przed skłonem (początek zgięcia nadgarstka przy ciężarkach).
  const prosto = (kind, x) => {
    if (kind === 'disc') return {};
    const b = dalej(START, tryb(baza(0, x)));
    b.hip = [b.hip[0], prostuj(b.hip[1])];
    return { handNa: n2(przedramie(b, 'N')), handFa: n2(przedramie(b, 'F')) };
  };
  // Po wyprostowaniu dłoń znów idzie za przedramieniem: null kończy kąt bezwzględny (silnik przenosi go w przód),
  // a przejście z klucza skłonu do tego klucza prostuje nadgarstek płynnie.
  const wolno = (kind) => (kind === 'disc' ? {} : { handNa: null, handFa: null });
  const trzymane = (kind) => (kind === 'disc' ? ['disc'] : ['halN', 'halF']);
  // Przy worku ławka z rekwizytem leżałaby na drodze boksera, więc pokazuje się dopiero na początku podniesienia
  // i znika po odłożeniu (ctx.ukryj); postać stoi wtedy przy niej, a boks i chodzenie po stanowisku dzieją się bez niej.
  const naLawie = (ctx, held) => (ctx.ukryj ? [ctx.lawa, ...held.map((p) => `${p}R`)] : []);
  const podnies = (ctx, kind, x) => {
    const k = schyl(ctx, kind, x);
    const held = trzymane(kind);
    return nazwij(`podnies ${kind}`, [
      { ...baza(0, x), ...prosto(kind, x), show: naLawie(ctx, held) },
      { t: 0.6, ...k, ease: 'out' },
      { t: 0.78, ...k, show: held, hide: held.map((p) => `${p}R`) },
      { ...baza(1.5, x), ...wolno(kind), ease: 'inout' },
    ]);
  };
  const odloz = (ctx, kind, x) => {
    const k = schyl(ctx, kind, x);
    const held = trzymane(kind);
    return nazwij(`odloz ${kind}`, [
      { ...baza(0, x), ...prosto(kind, x) },
      { t: 0.65, ...k, ease: 'out' },
      { t: 0.8, ...k, hide: held, show: held.map((p) => `${p}R`) },
      { ...baza(1.5, x), ...wolno(kind), ease: 'inout', hide: naLawie(ctx, held) },
    ]);
  };

  // Krążenia ramion: ręce na zmianę zataczają pętlę przed ciałem, nie nad głową. Prosta ręka wychodzi wymachem
  // w przód do lekko ponad bark (110°), wraca zgięta blisko piersi i schodzi za biodro; potem tyle samo w drugą stronę.
  // Pięść nie staje pionowo nad głową, a łokieć zgina się najwyżej ok. 100°.
  const PETLA = [[-25, 0.95], [45, 0.97], [110, 0.9], [60, 0.64]];
  function krazenia(x, n = 2) {
    const h = 0.38;
    const y = -19.6;
    const faza = [];
    for (let i = 0; i <= 4 * n; i++) faza.push(i);
    for (let i = 4 * n - 1; i >= 0; i--) faza.push(i);
    const k = [baza(0, x), P(0.45, [x + 0.2, y], 2, 0, [-8, 0.97], [72, 0.94])];
    faza.forEach((f, i) => {
      const turn = i === 4 * n - 1 || i === 4 * n;
      k.push(P(0.85 + i * h, [x + 0.2, y - (i % 2) * 0.15], 2, 0, PETLA[f % 4], PETLA[(f + 2) % 4], { ease: turn ? 'inout' : 'linear' }));
    });
    const t = 0.85 + (faza.length - 1) * h;
    k.push(P(t + 0.45, [x + 0.2, y], 2, 0, [-8, 0.97], [72, 0.94]));
    k.push(baza(t + 0.9, x));
    return nazwij('krazenia', k);
  }

  // Skłony: wyprost z rękami wyciągniętymi w przód (lekko ponad bark, nie pionowo w górę), skłon z biodrami w tył
  // i dłońmi przy goleniach, dwa sprężynowania, powrót.
  function sklony(x, n = 2) {
    const k = [baza(0, x)];
    const gora = (t) => P(t, [x + 0.3, -19.9], -2, -4, [100, 0.97], [104, 0.97]);
    const dol = (t, lean, dy) => {
      const p = { hip: [x - 2.8, -18.4], lean };
      return P(t, p.hip, lean, 20, cel(p, 'N', [x + 2.6, -7 + dy]), cel(p, 'F', [x + 3.2, -6.8 + dy]));
    };
    let t = 0;
    for (let i = 0; i < n; i++) {
      k.push(gora(t + 0.8), dol(t + 1.75, 80, 0), dol(t + 2.1, 84, 1), dol(t + 2.45, 80, 0), dol(t + 2.8, 84, 1));
      t += 2.8;
    }
    k.push(gora(t + 0.95), baza(t + 1.8, x));
    return nazwij('sklony', k);
  }

  // Podskoki na palcach jak ze skakanką: dłonie przy biodrach kręcą niewidzialną linką.
  function podskoki(x, n = 10) {
    const y = -19.2;
    const k = [baza(0, x), P(0.5, [x + 0.2, y], 3, -2, [22, 0.6], [28, 0.6], { ...stopy(x), ease: 'in' })];
    for (let i = 0; i < n; i++) {
      const t = 0.75 + i * 0.4;
      k.push(P(t, [x + 0.2, -20.3], 2, -2, [30, 0.63], [36, 0.63], { footN: [x + FN, -0.9], footF: [x + FF, -0.9], footNa: 12, footFa: 12, ease: 'out' }));
      k.push(P(t + 0.2, [x + 0.2, y], 3, -2, [20, 0.6], [26, 0.6], { footN: palce(x + FN, 10), footF: palce(x + FF, 10), footNa: 10, footFa: 10, ease: 'in' }));
    }
    k.push(baza(0.75 + n * 0.4 + 0.35, x));
    return nazwij('podskoki', k);
  }

  // Ćwiczenia z halterami (trzymanymi od podniesienia do odłożenia).
  const przysiady = (x, n = 2) => nazwij('przysiady', przesun([stoi(0, 0, stopy(0)), ...Array.from({ length: n }, (_, i) => przysiad(0.3 + i * 2.4)).flat(), stoi(0.3 + n * 2.4, 0)], x));
  // Uginanie ramion na zmianę: łokieć zostaje przy boku, ciężarek idzie do barku (zgięcie ok. 130°).
  function uginanie(x, n = 2) {
    const y = -19.6;
    const k = [baza(0, x)];
    let t = 0;
    for (let i = 0; i < n; i++) {
      k.push(
        P(t + 0.6, [x + 0.2, y], 0, 3, [56, 0.42], [12, 0.97]),
        P(t + 1.2, [x + 0.2, y], 2, 0, [6, 0.97], [12, 0.97]),
        P(t + 1.8, [x + 0.2, y], 0, 3, [6, 0.97], [60, 0.42]),
        P(t + 2.4, [x + 0.2, y], 2, 0, [6, 0.97], [12, 0.97]),
      );
      t += 2.4;
    }
    return nazwij('uginanie', k);
  }
  // Wznosy przodem: proste ręce do poziomu, tułów lekko w tył dla równowagi.
  function wznosy(x, n = 3) {
    const k = [baza(0, x)];
    for (let i = 0; i < n; i++) {
      const t = i * 1.5;
      k.push(P(t + 0.7, [x + 0.1, -19.7], -2, -2, [88, 0.97], [92, 0.97]), P(t + 1.5, [x + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97]));
    }
    return nazwij('wznosy', k);
  }
  const skok = (x) => nazwij('skok', przesun(SKOK, x - J));
  const dysk = (x) => nazwij('dysk', przesun(DYSK, x));

  // Rzut oszczepem bez oszczepu: oszczep nad barkiem, rozbieg, ramię w tył, krok skrzyżny, wbicie przedniej nogi,
  // łokieć prowadzi nad głową, ramię wylatuje w przód i w dół, wybieg. Ręka N robi pełny obrót (0 → −360°).
  function oszczep(x) {
    const k = [
      baza(0, 0),
      // oszczep niesiony nad barkiem: dłoń na wysokości ucha za głową, a nie pięść pionowo w górze
      P(0.6, [0.2, -19.6], 2, -2, [-128, 0.52], [30, 0.9]),
      // rozbieg
      P(0.95, [1.6, -19.2], 4, -2, [-127, 0.53], [36, 0.9], { footN: [1.7, -1.4], footNa: 10 }),
      P(1.3, [3.2, -19.5], 4, -3, [-122, 0.7], [50, 0.9], { footN: [4.9, 0], footNa: 0 }),
      P(1.62, [4.8, -19.2], 0, -4, [-120, 0.92], [70, 0.9], { footF: [6.5, -1.4], footFa: 10 }),
      P(1.95, [6.4, -19.4], -6, -5, [-98, 0.97], [84, 0.92], { footF: [8.1, 0], footFa: 0 }),
      // krok skrzyżny: tylna noga mija przednią, tułów odchyla się w tył
      P(2.22, [7.8, -18.8], -10, -6, [-95, 0.97], [88, 0.92], { footN: [8.4, -1.6], footNa: 6 }),
      P(2.45, [9, -18.4], -13, -6, [-95, 0.97], [86, 0.92], { footN: [10.6, 0], footNa: 0 }),
      // wbicie przedniej nogi daleko w przód
      P(2.62, [10, -18.2], -14, -6, [-96, 0.97], [80, 0.92], { footF: [12.4, -1.2], footFa: -10 }),
      P(2.78, [10.8, -17.8], -12, -5, [-100, 0.97], [70, 0.92], { footF: [14.2, 0], footFa: 0 }),
      // rzut
      P(2.9, [11.8, -18.4], -2, -4, [-148, 0.8], [36, 0.9], { footN: palce(10.6, 20), footNa: 20 }),
      P(3.02, [12.6, -19], 10, -2, [-200, 0.7], [-6, 0.88], { footN: palce(10.6, 34), footNa: 34 }),
      P(3.14, [13.3, -19.2], 20, 0, [-248, 0.97], [-24, 0.9], { ease: 'out' }),
      P(3.32, [13.8, -19], 26, 2, [-294, 0.97], [-16, 0.9]),
      // wybieg: tylna noga wychodzi przed przednią i hamuje
      P(3.56, [14.6, -19.2], 18, 0, [-326, 0.97], [0, 0.92], { footN: [13.6, -1.6], footNa: 10 }),
      P(3.82, [15.6, -19.4], 8, -4, [-346, 0.97], [10, 0.95], { footN: [17.2, 0], footNa: 0 }),
      // patrzy za lotem
      P(4.7, [15.8, -19.6], 2, -8, [-354, 0.97], [12, 0.97]),
      P(5.3, [15.8, -19.6], 2, 0, [-354, 0.97], [12, 0.97]),
    ];
    return nazwij('oszczep', przesun(k, x));
  }

  // Boks: ciąg ruchów od tylnej postawy (X − d) i z powrotem. Ruchy: in wejście, out odskok, j prosty, c krzyżowy,
  // h sierpowy, u podbródkowy, b unik, w kiwanie, o oddech przy opuszczonej gardzie (tylko w tylnej postawie).
  // T daje punkty trafienia nadgarstka: stałe przy worku albo ciosy w powietrze z pozy ciosu (cień).
  function walka(X, ruchy, T, d = 2.4) {
    const F = X + 3.6;
    const N = X - 4.4;
    const k = [gd(X - d, { t: 0, lean: 7, head: 3, footF: [F - d, 0], footN: [N - d, 0], footFa: 0, footNa: 0 })];
    let t = 0.3;
    let j = 0;
    const RUCH = {
      in: () => [[...wejscie(t, X - d, F - d, N - d, d), gd(X - 0.1, { t: t + 0.82, lean: 8, head: 5 })], 0.98],
      out: () => [[...odskok(t, X, F, N, d), gd(X - d, { t: t + 0.7, lean: 7, head: 3 })], 0.86],
      j: () => [prosty(t, X, T.j(X, j++)), 0.5],
      c: () => [krzyzowy(t, X, T.c(X), N), 0.72],
      h: () => [sierpowy(t, X, T.h(X)), 0.62],
      u: () => [podbrodkowy(t, X, T.u(X), N), 0.78],
      b: () => [[gd(X - 0.6, { t: t + 0.1, lean: 17, head: 4 }, S + 2.2), gd(X, { t: t + 0.34, lean: 8, head: 5 })], 0.42],
      w: () => [kiwanie(t, X), 0.8],
      o: () => [[...oddech(t, X - d), gd(X - d, { t: t + 3, lean: 7, head: 3 })], 3.2],
    };
    for (const r of ruchy) {
      const [keys, dt] = RUCH[r]();
      k.push(...keys);
      t = n3(t + dt);
    }
    return nazwij(`boks ${ruchy.join(' ')}`, k);
  }
  // Ciosy w powietrze: nadgarstek prawie na pełnym wyproście w pozie trafienia z prosty/krzyzowy/sierpowy/podbrodkowy.
  const CIEN = {
    j: (X, i) => wPowietrze({ hip: [X + 0.8, S - 0.1], lean: 15 }, 'F', 0.95, i % 2 ? 98 : 94),
    c: (X) => wPowietrze({ hip: [X + 2.6, S - 0.1], lean: 19 }, 'N', 0.95, 94),
    h: (X) => wPowietrze({ hip: [X + 1.6, S - 0.1], lean: 18 }, 'F', 0.72, 104),
    u: (X) => wPowietrze({ hip: [X + 3.2, S - 0.4], lean: 21 }, 'N', 0.66, 128),
  };
  const cien = (x, ruchy) => walka(x, ruchy, CIEN);
  // Worek: punkty trafienia dla bohatera i pomocnika (prosty i krzyżowy jak w klipach drill, drill-pom).
  const WOREK = {
    hero: { R: 1.2, j: [11.2, -21.6], c: [11.6, -20.4], h: [12.3, -22.4], u: [10.8, -19.6] },
    pom: { R: 2.8, j: [14.3, -27.6], c: [14.7, -26], h: [15.3, -28.4], u: [14, -25.2] },
  };
  const naWorek = (w) => ({ j: (X, i) => (i % 2 ? [w.j[0] + 0.3, w.j[1] + 0.6] : w.j), c: () => w.c, h: () => w.h, u: () => w.u });

  const KOMBO = {
    A: ['in', 'j', 'j', 'c', 'out', 'o'],
    B: ['in', 'j', 'h', 'c', 'b', 'j', 'out'],
    C: ['in', 'c', 'w', 'h', 'j', 'c', 'out', 'in', 'j', 'j', 'h', 'out'],
    D: ['in', 'j', 'u', 'h', 'w', 'c', 'out', 'o'],
  };
  const XB = -4; // miejsce ćwiczeń bez worka przy worku: krok w tył, żeby ręce i ciężarki nie sięgały worka
  // Ławka nie może stać na drodze żadnego ruchu. Przy worku boks zajmuje całe stanowisko (od pięty tylnej nogi
  // w odskoku po przednią stopę przy worku), więc ławka stoi w miejscu postawy bokserskiej, przed workiem (podniesienie
  // w LX_WOREK, blat od 5,7 do 11,9 u; worek bohatera zaczyna się ok. 12,8 u i wisi nad blatem), i widać ją tylko
  // w bloku z rekwizytem (naLawie). Ćwiczenia z halterami są w XB: czubki palców (4,7 u przed kostką) i kolana
  // w przysiadzie zostają przed blatem. Rzut dyskiem dalej w tył (XD_WOREK), bo wykrok po wyrzucie idzie ok. 11 u w przód.
  // Na stanowisku pary ławka stoi stale przed postacią, w stronę pustego miejsca partnera (podniesienie w LX_WOLNY,
  // blat od 22,2 u). Ćwiczenia w miejscu postać robi 5 u bliżej (XW), bo kolana w przysiadzie sięgają ok. 15 u,
  // a nadgarstki z ciężarkami wyrzuconymi w przód przy lądowaniu skoku (lądowanie ok. 9,6 u) ok. 20 u; rzut dalej w tył.
  // Blok z rekwizytem: podniesienie przy ławce, ćwiczenia (odcinki gotowe, każdy w swoim miejscu), odłożenie.
  const LX_WOREK = -1.5;
  const XD_WOREK = -8.5;
  const LX_WOLNY = 15;
  const XW = LX_WOLNY - 5;
  const XD_WOLNY = 5.5;
  const haltery = (ctx, lx, ...cw) => [podnies(ctx, 'hal', lx), ...cw, odloz(ctx, 'hal', lx)];
  const rzutDyskiem = (ctx, lx, x) => [podnies(ctx, 'disc', lx), dysk(x), odloz(ctx, 'disc', lx)];

  // Obwody przy worku (bohater i pomocnik różnią się tylko worek: root i punkty trafienia).
  const LW = LX_WOREK;
  const PRZY_WORKU = [
    (c, w) => [w('A'), krazenia(XB), w('B'), ...haltery(c, LW, przysiady(XB), uginanie(XB)), w('C'), sklony(XB), w('D')],
    (c, w) => [sklony(XB), w('B'), podskoki(XB), w('C'), ...haltery(c, LW, wznosy(XB), przysiady(XB)), w('A'), krazenia(XB)],
    (c, w) => [podskoki(XB), w('C'), ...haltery(c, LW, uginanie(XB), wznosy(XB)), w('A'), sklony(XB), w('B'), w('D')],
    (c, w) => [krazenia(XB), w('D'), ...rzutDyskiem(c, LW, XD_WOREK), w('A'), podskoki(XB), w('C'), ...haltery(c, LW, przysiady(XB))],
  ];
  // Obwody bez worka (stanowisko pary bez partnera): cień, dysk, oszczep, skoki, haltery, rozgrzewka.
  const L1 = LX_WOLNY;
  const BEZ_WORKA = [
    (c, w) => [krazenia(0), w('A'), ...rzutDyskiem(c, L1, XD_WOLNY), sklony(0), w('B'), oszczep(-6)],
    (c, w) => [sklony(0), oszczep(-6), ...haltery(c, L1, przysiady(XW), skok(0)), w('C'), podskoki(0)],
    (c, w) => [w('B'), ...rzutDyskiem(c, L1, XD_WOLNY), krazenia(0), ...haltery(c, L1, uginanie(XW), wznosy(XW)), oszczep(-6), podskoki(0)],
    (c, w) => [podskoki(0), ...haltery(c, L1, skok(0), przysiady(XW)), w('D'), sklony(0), ...rzutDyskiem(c, L1, XD_WOLNY), krazenia(0)],
  ];
  const zbuduj = (plan, R, boksuj, selector = false, ukryj = false) => {
    const ctx = { R, props: {}, selector, ukryj };
    const def = obwod(ctx, plan(ctx, boksuj));
    return { act: 'drill', set: 'boxer', props: ctx.props, ...def };
  };
  // Klip bohatera tylko dla bohatera (.hero w where): silnik pokazuje rekwizyty każdego klipu, którego selektor pasuje
  // do postaci, więc z samym [data-role="bag"] pomocnik miał też ławkę i ciężarki z klipu bohatera, 1,6 u bliżej
  // (inne R), czyli ławkę na kolanach i wokół stóp.
  for (let v = 0; v < 4; v++) {
    for (const [who, sel] of [['hero', null], ['pom', `.w.peltast.act-drill[data-role="bag"] .rig[data-v="${v}"]`]]) {
      const w = WOREK[who];
      const def = zbuduj(PRZY_WORKU[v], w.R, (c) => walka(1, KOMBO[c], naWorek(w)), !!sel, true);
      AR.clip(who === 'hero' ? `drill-worek-${v}` : `drill-worek-pom-${v}`, sel ? { ...def, v, selector: sel } : { ...def, v, where: '.hero[data-role="bag"]' });
    }
    AR.clip(`drill-wolny-${v}`, { ...zbuduj(BEZ_WORKA[v], 0, (c) => cien(0, KOMBO[c])), v, where: '[data-role^="spar-"]:not([data-paired])' });
  }
})();
