'use strict';
// Naparstkowo, lalka: Szwalnia (act-forge, spec §C.4). Skrzat obija siedzisko kozła mosiężnymi pinezkami, jak tapicer:
// bierze pinezkę z poduszeczki na bliższym nadgarstku (strój glove, parts/sets.js), kładzie ją na magnetycznym czole
// młoteczka, ustawia ją lekkim stuknięciem z łokcia w rzędzie na przedniej krawędzi obicia, dobija dwoma, trzema
// mocniejszymi ciosami (iskierki mosiądzu), odkłada młoteczek na siedzisko i wygładza obicie płasko dłonią, ogląda
// robotę z odchylenia. Druga pinezka idzie krócej, potem ociera czoło przedramieniem, przestępuje i wbija trzecią.
// Na koniec wszystkie trzy zrównują się z rzędem pinezek miejsca (znikają) i pętla wraca do pozy z t = 0.
//
// Dlaczego magnes, a nie „dalsza dłoń trzyma pinezkę”: punkt W (rząd pinezek) leży na wysokości pasa, tylko 2 u przed
// fartuchem projektanta, a dalszy bark jest 3,3 u za bliższym. Młoteczek trzymany poziomo przy ciosie stawia nadgarstek
// ok. 4 u za W, więc skrzat musi cofnąć się od kozła, a wtedy dalsza dłoń nie sięga W (brakuje 3–4 u). Tapicerzy i tak
// ustawiają pinezkę magnetycznym czołem młotka, jedną ręką; dalsza ręka podaje pinezkę na czoło przed piersią.
//
// Punkty miejsca (places/forge.js) są w px mapy względem stóp; postać ma skalę k (projektant 1,45, pomocnik 1,1), więc
// w jednostkach lalki to inny punkt i każdy dostaje własny klip (build(k)). Rekwizyty w propsB/propsF leżą poza kością
// root (układ stóp), klucze dłoni są w układzie root: odejmujemy przesunięcie korzenia.
(() => {
  const NR = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  if (!NR || typeof NR.clip !== 'function' || !B || !D) return;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const add = (a, b) => [r2(a[0] + b[0]), r2(a[1] + b[1])];
  const sub = (a, b) => [r2(a[0] - b[0]), r2(a[1] - b[1])];
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const lerp = (a, b, f) => a + (b - a) * f;

  // ---------- punkty miejsca (px mapy, stopy w 0,0; spec §C.4) ----------
  const W_PX = [13.0, -17.0]; // przednia krawędź obicia, rząd pinezek (tu trafiają iskierki miejsca)
  const ROW_PX = [1.6, 0.8]; // następna pinezka w rzędzie: wzdłuż krawędzi, ku widzowi
  const SEAT_PX = [21.76, -17.1]; // środek siedziska
  
  // ---------- młoteczek tapicerski (układ dłoni: chwyt w 0,0, trzonek wzdłuż +y) ----------
  const HAM = 6.0; // od chwytu do osi obucha (dłuższy niż w spec: z daleka 5 u ginęło w dłoni)
  const FACE = 2.0; // magnetyczne czoło po stronie −x
  const HIT = -62; // kąt dłoni przy trafieniu: trzonek w przód i w dół, czoło w dół
  const F_LOC = [-FACE, HAM]; // punkt czoła w układzie młoteczka
  const HANDLE = `M-.42,-.9 L.42,-.9 L.36,${HAM - 0.55} L-.36,${HAM - 0.55} Z`;
  // obuch: walcowate czoło (−x), szyjka, rozwidlony pazur do wyciągania pinezek (+x)
  const HEAD = `M${-FACE},${HAM - 0.78} L${-FACE + 0.16},${HAM + 0.78} L-.2,${HAM + 0.62} L.5,${HAM + 0.5} L1.9,${HAM + 0.62} L2.3,${HAM + 0.2} L1.5,${HAM} L2.3,${HAM - 0.2} L1.9,${HAM - 0.62} L.5,${HAM - 0.5} L-.2,${HAM - 0.62} Z`;
  const HAMMER = `<g>${D.olP(`${HANDLE} ${HEAD}`)}`
    + `<path d="${HANDLE}" fill="#8a5a34" stroke="#4e321f" stroke-width=".28" stroke-linejoin="round"/>`
    + `<path d="M.12,-.6 L.1,${HAM - 0.8}" stroke="#b98257" stroke-width=".22" stroke-linecap="round"/>`
    + `<path d="${HEAD}" fill="#c99a45" stroke="#6b4a1e" stroke-width=".3" stroke-linejoin="round"/>`
    + `<path d="M${-FACE + 0.25},${HAM - 0.3} L1.3,${HAM - 0.22}" stroke="#f0cd86" stroke-width=".26" stroke-linecap="round"/>`
    + `<path d="M${-FACE},${HAM - 0.62} L${-FACE + 0.12},${HAM + 0.62}" stroke="#5d6066" stroke-width=".42"/>`
    + `${D.GLOW(-FACE - 0.1, HAM, 1.2)}</g>`;
  // malowany młoteczek (bez świecącego czoła .nglow, które zostaje wektorem nad malunkiem)
  const HAM_P = PP('forge-hammer', HAMMER.replace(/<circle class="nglow"[^>]*\/>/, ''));
  const HAMMER_PAINT = (c) => `<g>${HAM_P(c)}${D.GLOW(-FACE - 0.1, HAM, 1.2)}</g>`;
  // Młoteczek odłożony na siedzisko (px mapy, w rzucie: trzonek wzdłuż krawędzi kozła, ku widzowi w prawo).
  const HAMMER_DOWN_PAINT = (k) => (c) => `<g transform="scale(${r2(1.1 / k)}) rotate(-116)">${HAM_P(c)}</g>`;

  // ---------- pinezki (mosiężny łebek, krótkie ostrze) ----------
  // Pinezka w dłoni albo na magnesie: oś w +y (ostrze w dół), łebek w 0,0.
  const TACK = '<path d="M-.07,.2 L0,1.15 L.07,.2 Z" fill="#8d8f8c"/><ellipse rx=".62" ry=".3" fill="#e4bd72" stroke="#7a5420" stroke-width=".16"/>'
    + '<ellipse cx="-.16" cy="-.06" rx=".22" ry=".09" fill="#fbe6b0"/>';
  // Pinezka wbita (px mapy jak pinezki miejsca: łebek r 0,9 px): skala 1/k w układzie lalki. up: jeszcze nie dobita.
  const TACK_SET = (k, up) => `<g transform="scale(${r2(1 / k)})">`
    + (up ? '<path d="M-.1,0 L-.1,-1.1 L.1,-1.1 L.1,0 Z" fill="#8d8f8c"/>' : '')
    + `<g transform="translate(0,${up ? -1.1 : 0})"><circle r=".95" fill="#f0cd86" stroke="#8a6125" stroke-width=".32"/><circle cx="-.3" cy="-.3" r=".3" fill="#fff4cf"/></g></g>`;
  // Iskierki mosiądzu przy trafieniu: krótki błysk, promienie i odpryski; każde trafienie ma inny układ.
  const flash = (k, seed, big) => {
    const s = (big ? 1.25 : 0.9) / k;
    let rays = '';
    let bits = '';
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (-168 + (i + (seed % 3) * 0.35) * (156 / (n - 1))) * RAD;
      const l = 1.6 + ((i * 7 + seed * 5) % 5) * 0.34;
      rays += `M${r2(Math.cos(a) * 0.55)},${r2(Math.sin(a) * 0.55)} L${r2(Math.cos(a) * l)},${r2(Math.sin(a) * l)} `;
      if (i % 2 === seed % 2) bits += `<circle cx="${r2(Math.cos(a) * (l + 0.9))}" cy="${r2(Math.sin(a) * (l + 0.9))}" r=".26" fill="#ffd36b"/>`;
    }
    return `<g transform="scale(${r2(s * 1.45)})"><ellipse rx="1.2" ry=".66" fill="#fff4cf" opacity=".95"/><path d="${rays}" fill="none" stroke="#f0b43a" stroke-width=".34" stroke-linecap="round"/>${bits}</g>`;
  };

  // ---------- kinematyka pomocnicza (jak solve() w core/rig.js przy hipa = 0) ----------
  const shAt = (hip, lean, side = 'N') => {
    const q = rotv(B[`shoulder${side}`], lean);
    return [hip[0] + B.torsoAt[0] + q[0], hip[1] + B.torsoAt[1] + q[1]];
  };
  // Nadgarstek, przy którym punkt loc rekwizytu w dłoni (kąt dłoni a) wypada w celu T.
  const wristFor = (T, a, loc) => {
    const q = rotv([B.grip[0] + loc[0], B.grip[1] + loc[1]], a);
    return [r2(T[0] - q[0]), r2(T[1] - q[1])];
  };
  // Punkt na łuku wokół barku: kąt od zwisu (90 = poziomo w przód), promień w u.
  const pol = (sh, deg, r) => [r2(sh[0] + r * Math.sin(deg * RAD)), r2(sh[1] + r * Math.cos(deg * RAD))];
  const polOf = (sh, p) => [Math.atan2(p[0] - sh[0], p[1] - sh[1]) / RAD, Math.hypot(p[0] - sh[0], p[1] - sh[1])];

  function build(k, helper) {
    const W = [W_PX[0] / k, W_PX[1] / k]; // układ postaci (stopy)
    const row = (i) => [r2(W[0] + (ROW_PX[0] * i) / k), r2(W[1] + (ROW_PX[1] * i) / k)];
    const seat = [SEAT_PX[0] / k, SEAT_PX[1] / k];
    // Postawa przy ciosie: miednica nisko, tułów nad obiciem. Pomocnik ma W wyżej (pierś), więc stoi prościej.
    const LEAN = helper ? 9 : 19;
    const HIP = helper ? [0.5, -10.6] : [0.6, -10.45];
    const sh = shAt(HIP, LEAN);
    // Nadgarstek przy trafieniu leży REACH od barku: korzeń cofa się tyle, ile trzeba (ręka zgięta ok. 70° w łokciu).
    const REACH = helper ? 5.3 : 4.8;
    const w0 = wristFor(W, HIT, F_LOC);
    const dy = w0[1] - sh[1];
    const root = r2(w0[0] - sh[0] - Math.sqrt(Math.max(0, REACH * REACH - dy * dy)));
    const R = (p) => [r2(p[0] - root), r2(p[1])]; // punkt postaci → układ root
    const hitAt = (i) => wristFor(R(row(i)), HIT, F_LOC);

    const footN = helper ? [3.0, 0] : [3.2, 0];
    const footF = helper ? [-2.6, 0] : [-2.9, 0];
    const keys = [];
    const checks = []; // pola testowe: punkt rekwizytu w dłoni w chwili t ma być w at (układ postaci)
    const K = (t, o) => keys.push({ t: r2(t), ...o });

    // Zamach: łuk wokół barku od pozy trafienia (kąt aH, promień rH) w górę; light — tylko z łokcia i nadgarstka.
    const [aH, rH] = polOf(sh, hitAt(0));
    const top = (i, pow) => {
      const [a, r] = polOf(sh, hitAt(i));
      // light: z łokcia; mid i big: ręka wyciągnięta w przód i w górę, dłoń daleko przed twarzą (nie zasłania jej),
      // młoteczek sterczy obuchem do góry; big z prawie prostą ręką
      if (pow === 'light') return pol(sh, a + 30, Math.max(4.6, r * 0.88));
      return pol(shAt(HIP, topLean(pow)), pow === 'mid' ? 128 : 160, pow === 'mid' ? 7.8 : 8.4);
    };
    const topLean = (pow) => LEAN - (pow === 'light' ? 0 : pow === 'mid' ? 7 : 14); // przy zamachu tułów odchyla się za ręką
    // mid: młoteczek nad głową obuchem w górę; big: pełny zamach znad głowy, obuch za karkiem (jak w Atenach)
    const topA = (pow) => (pow === 'light' ? HIT - 48 : pow === 'mid' ? -172 : -222);
    // Punkt łuku między szczytem a trafieniem (ułamek f) wokół barku pozy z pochyleniem lean; promień najwyżej 8,4 u.
    const midArc = (i, pow, f, lean) => {
      const s = shAt(HIP, lean);
      const [a, r] = polOf(s, hitAt(i));
      const [aT, rT] = polOf(s, top(i, pow));
      return pol(s, lerp(aT, a, f), Math.min(8.4, lerp(rT, r, f)));
    };
    const body = { hip: HIP, lean: LEAN };
    const ready = { ...body, head: 14, handN: top(0, 'light'), handNa: topA('light') };

    // Pinezka z poduszeczki: bliższa dłoń z młoteczkiem przed piersią (czołem do góry), dalsza bierze pinezkę z poduszeczki
    // na bliższym nadgarstku i kładzie ją na czole. Ręce spotykają się przed piersią (spec: [6; −17,5] u projektanta).
    // Bliższa dłoń trzyma młoteczek nisko przed brzuchem, trzonek skośnie w przód i w górę, a czoło wypada przed piersią
    // w zasięgu dalszej dłoni (FACE_T, układ root): ręce spotykają się tam, nie przy twarzy.
    const LT = helper ? 15 : 12; // pochylenie przy podawaniu pinezki
    const chestA = -135;
    const FACE_T = helper ? [8.0, -15.4] : [8.3, -15.5];
    const chestW = wristFor(FACE_T, chestA, F_LOC);
    // Poduszeczka stroju glove siedzi na bliższym przedramieniu ([−0,55; 2,05] w kości faN, r 1,3, parts/sets.js):
    // liczymy ją z tej samej IK co silnik dla pozy przy piersi; dalsza dłoń sięga po pinezkę z jej wierzchu.
    const cushion = (() => {
      const KR = window.KISRig;
      const s0 = shAt(HIP, LT);
      if (!KR?.ik2) return add(chestW, [-0.5, -0.9]);
      const arm = KR.ik2(s0, chestW, B.ua, B.fa, -1);
      const c = rotv([-0.55, 2.05], arm.th2);
      return [r2(arm.joint[0] + c[0]), r2(arm.joint[1] + c[1] - 1.1)];
    })();
    const faceAt = add(chestW, rotv([B.grip[0] + F_LOC[0], B.grip[1] + F_LOC[1]], chestA)); // czoło przy piersi
    const farTake = { handF: wristFor(cushion, -20, [0, 0.2]), handFa: -20 };
    // dalsza dłoń kładzie pinezkę na czole od spodu: chwyt 0,9 u przed czołem wzdłuż jego normalnej
    const faceN = rotv([-1, 0], chestA);
    const farGive = { handF: wristFor(add(faceAt, [faceN[0] * 0.9, faceN[1] * 0.9]), -150, [0, 0]), handFa: -150 };
    const farRest = { handF: [helper ? 3.6 : 3.2, helper ? -14.4 : -14.2], handFa: -35 }; // dłoń na pasku
    const loadTack = (t0, n) => {
      K(t0, { ...body, lean: LT, head: 4, handN: chestW, handNa: chestA, ...farRest, ease: 'inout' });
      K(t0 + 0.28, { head: 10, ...farTake, show: [] });
      K(t0 + 0.36, { show: ['held'] });
      K(t0 + 0.6, { head: 6, ...farGive, ease: 'out' });
      K(t0 + 0.68, { hide: ['held'], show: ['mag'] });
      K(t0 + 0.92, { ...body, head: 14, ...farRest, handN: top(n - 1, 'light'), handNa: topA('light') });
    };
    // Jedno uderzenie: krótki zamach (już na szczycie), szybkie zejście łukiem, trafienie, odbicie, powrót na szczyt.
    const blow = (t0, i, pow, spark, show = [], hide = []) => {
      const dt = pow === 'light' ? 0.14 : 0.12;
      const dip = pow === 'big' ? 0.55 : pow === 'mid' ? 0.25 : 0;
      const leanHit = LEAN + (pow === 'big' ? 5 : 2);
      K(t0, { handN: top(i, pow), handNa: topA(pow), lean: topLean(pow), head: pow === 'big' ? 6 : 12, hip: HIP, ease: 'in' });
      K(t0 + dt * 0.5, { handN: midArc(i, pow, 0.55, r2(lerp(topLean(pow), LEAN, 0.55))), lean: r2(lerp(topLean(pow), LEAN, 0.55)), handNa: r2(lerp(topA(pow), HIT, 0.5)), ease: 'linear' });
      K(t0 + dt, { handN: hitAt(i), handNa: HIT, lean: leanHit, head: 16, hip: add(HIP, [0.15, dip]), ease: 'out', show: [spark, ...show], hide });
      K(t0 + dt + 0.1, { handN: add(hitAt(i), [-0.25, -1.1]), handNa: HIT - 14, lean: leanHit - 1, hide: [spark] });
    };
    // Seria: ustawienie pinezki (lekko), potem dobijanie.
    const series = (t0, i, pows, sp) => {
      let t = t0;
      pows.forEach((pow, j) => {
        const first = j === 0;
        const rise = first ? 0 : pow === 'big' ? 0.3 : 0.24;
        if (!first) K(t - rise * 0.35, { handN: midArc(i, pow, 0.25, r2((LEAN + topLean(pow)) / 2)), handNa: r2(lerp(topA(pow), HIT, 0.25)), lean: r2((LEAN + topLean(pow)) / 2), hip: HIP, head: 12, ease: 'out' });
        blow(t, i, pow, `${sp}0`, first ? [`up${i + 1}`] : j === 1 ? [`pin${i + 1}`] : [], first ? ['mag'] : j === 1 ? [`up${i + 1}`] : []);
        t += (pow === 'light' ? 0.14 : 0.12) + 0.1 + (pows[j + 1] ? (pows[j + 1] === 'big' ? 0.3 : 0.24) : 0);
      });
      return t;
    };

    // ---------- 0,0–3,0: pierwsza pinezka (ustawienie i trzy ciosy) ----------
    K(0, { ...ready, ...farRest, footN, footF, footNa: 0, footFa: 0, root: [root, 0] });
    loadTack(0.35, 1);
    K(1.37, { handN: top(0, 'light'), handNa: topA('light'), head: 16 }); // celuje
    let t = series(1.48, 0, ['light', 'mid', 'big'], 'sp1');

    // ---------- odkłada młoteczek na siedzisko, wygładza obicie płasko dłonią, odchyla się i ogląda ----------
    // Młoteczek ląduje w głębi siedziska, dłoń przesuwa się płasko po obiciu od W ku środkowi i z powrotem.
    // Podchodzi do kozła dwoma krokami (przednia stopa, potem tylna), bo z postawy do ciosów ręka nie sięga obicia.
    const STEP = helper ? 3.0 : 3.7; // dłuższy młoteczek: korzeń stoi dalej od kozła
    const HS = add(HIP, [STEP, 0.2]);
    const LS = LEAN + 14;
    const shStep = shAt(HS, LS);
    const reach = (p) => { // punkt na obiciu, ale w zasięgu bliższej ręki (8,3 u od barku)
      const [a, r] = polOf(shStep, p);
      return r <= 8.3 ? p : pol(shStep, a, 8.3);
    };
    const flat = -96; // dłoń płasko, palce w przód
    // Dłoń płasko na obiciu: chwyt (środek mitenki) 0,55 u nad powierzchnią siedziska.
    const seatKey = (tk, pPx, a, o) => {
      const T = [r2(pPx[0] / k), r2(pPx[1] / k - 0.55)];
      checks.push({ id: 'dłoń na obiciu', t: r2(tk), side: 'N', local: [0, 0], at: T });
      K(tk, { handN: wristFor(reach(R(T)), a, [0, 0]), handNa: a, ...o });
    };
    const putPx = [seat[0] * k - 4.6, seat[1] * k - 1.6];
    const putW = wristFor(reach(R([putPx[0] / k, putPx[1] / k])), -62, F_LOC);
    const fN2 = add(footN, [STEP, 0]);
    const fF2 = add(footF, [STEP, 0]);
    t += 0.25;
    K(t, { hip: add(HIP, [0.7, 0.3]), lean: LEAN + 4, head: 16, footN, footF, footNa: 0, footFa: 0, handN: pol(sh, 40, 6.4), handNa: -70, ease: 'inout' });
    K(t + 0.2, { hip: add(HIP, [STEP * 0.55, 0.2]), footN: add(footN, [STEP * 0.6, -0.8]), footNa: -10 }); // przednia stopa
    K(t + 0.38, { hip: add(HIP, [STEP * 0.7, 0.4]), footN: fN2, footNa: 0 });
    K(t + 0.56, { footF: add(footF, [STEP * 0.6, -0.8]), footFa: 18 }); // tylna dostawia
    K(t + 0.72, { hip: HS, lean: LS, footF: fF2, footFa: 0, handN: putW, handNa: -62 });
    K(t + 0.8, { hide: ['ham'], show: ['hamDown'] });
    seatKey(t + 0.98, W_PX, flat, { head: 22 });
    seatKey(t + 1.28, [W_PX[0] + 2.4, W_PX[1] - 0.25], flat - 4, { ease: 'linear' });
    seatKey(t + 1.55, [W_PX[0] + (helper ? 2.6 : 3.4), W_PX[1] - 0.45], flat - 7, { ease: 'out' });
    seatKey(t + 1.82, [W_PX[0] + 2.2, W_PX[1] - 0.25], flat, {});
    seatKey(t + 2.02, [W_PX[0] + 0.5, W_PX[1]], flat + 4, {});
    K(t + 2.24, { handN: putW, handNa: -62, head: 18 });
    K(t + 2.3, { hide: ['hamDown'], show: ['ham'] });
    // Cofa się (tylna stopa, potem przednia), odchyla i ogląda robotę z głową przekrzywioną.
    const HB = add(HIP, [0.2, -0.3]);
    K(t + 2.5, { hip: add(HIP, [STEP * 0.6, 0.3]), lean: 10, head: 10, footF: add(footF, [STEP * 0.4, -0.8]), footFa: 16, handN: pol(shAt(add(HIP, [STEP * 0.6, 0.3]), 10), 36, 7.2), handNa: -62 });
    K(t + 2.68, { footF, footFa: 0, hip: add(HIP, [STEP * 0.3, 0.1]) });
    K(t + 2.86, { footN: add(footN, [STEP * 0.4, -0.8]), footNa: -8, lean: 4 });
    K(t + 3.04, { hip: HB, lean: 1, head: 12, footN, footNa: 0, handN: pol(shAt(HB, 1), 30, 7.6), handNa: -52 });
    K(t + 3.3, { head: -5 });
    t += 3.5;

    // ---------- druga pinezka, krócej ----------
    loadTack(t, 2);
    t = series(t + 1.05, 1, ['light', 'big'], 'sp2');

    // ---------- ociera czoło przedramieniem, przestępuje ----------
    // Ręka idzie łukiem przed sobą (kąt od barku rośnie, promień maleje), młoteczek sterczy w górę, głowa schyla się do ręki.
    const hipW = add(HIP, [-0.2, -0.35]);
    const shW = shAt(hipW, 6);
    K(t + 0.25, { hip: hipW, lean: 6, head: 6, handN: pol(shW, 70, 7.4), handNa: -100, ease: 'inout' });
    K(t + 0.45, { handN: pol(shW, 104, 6.7), handNa: -140, head: 14, lean: 9 });
    K(t + 0.65, { handN: pol(shW, 132, 5.9), handNa: -168, head: 22, lean: 11 });
    K(t + 0.95, { handN: pol(shW, 148, 5.5), handNa: -182, head: 18, lean: 10, ease: 'linear' });
    K(t + 1.2, { handN: pol(shW, 116, 6.5), handNa: -150, head: 10, lean: 7 });
    // krok: tylna stopa z uniesioną piętą, ciężar na przednią i z powrotem
    K(t + 1.42, { hip: add(HIP, [0.7, -0.2]), lean: LEAN - 4, head: 12, handN: top(2, 'light'), handNa: topA('light') });
    K(t + 1.6, { footF: add(footF, [0.9, -0.9]), footFa: 22 });
    K(t + 1.82, { footF: add(footF, [0.3, 0]), footFa: 0, hip: HIP, lean: LEAN });
    t += 1.9;

    // ---------- trzecia pinezka; potem wszystkie trzy zrównują się z rzędem miejsca ----------
    loadTack(t, 3);
    t = series(t + 1.05, 2, ['light', 'mid', 'big'], 'sp3');
    const DUR_ = r2(t + 0.55);
    K(t + 0.15, { hide: ['pin1', 'pin2', 'pin3'] });
    K(DUR_, { ...ready, ...farRest, footN, footF, footNa: 0, footFa: 0 });
    keys.sort((a, b) => a.t - b.t);

    // Rekwizyty: młoteczek w bliższej dłoni, pinezki w dalszej i na magnesie, pinezki w rzędzie, iskierki, młoteczek na siedzisku.
    const props = {
      ham: { slot: 'toolN', svg: HAMMER_PAINT },
      hamDown: { at: [r2(putPx[0] / k), r2(putPx[1] / k)], svg: HAMMER_DOWN_PAINT(k) },
    };
    // Pinezka w dalszej dłoni i na magnesie to ta sama pinezka przy każdej z trzech serii: jeden rekwizyt (jedna
    // animacja widoczności) zamiast trzech; iskierka też jedna na pinezkę w rzędzie, błyska przy każdym ciosie.
    props.held = { slot: 'toolF', front: true, at: [0, 0.2], rot: 20, svg: TACK };
    props.mag = { slot: 'toolN', at: [r2(F_LOC[0] - 0.05), F_LOC[1]], rot: 90, svg: TACK };
    for (const n of [1, 2, 3]) {
      const p = row(n - 1);
      props[`up${n}`] = { at: p, svg: TACK_SET(k, true) };
      props[`pin${n}`] = { at: p, svg: TACK_SET(k, false) };
    }
    for (const id of keys.flatMap((q) => q.show || [])) {
      const m = /^sp(\d)0$/.exec(id);
      if (m) props[id] = { at: row(Number(m[1]) - 1), svg: flash(k, Number(m[1]) * 3 + 2, true) };
    }
    // Pola testowe (silnik je pomija): w chwili iskierki sp<n>0 czoło młoteczka (hitLocal) ma być w rowPts[n − 1].
    return { keys, props, root, checks, dur: DUR_, rowPts: [row(0), row(1), row(2)] };
  }

  const def = (k, helper) => {
    const { keys, props, rowPts, dur, checks } = build(k, helper);
    return { act: 'forge', dur, checks, set: 'glove', props, keys, rowPts, hitLocal: F_LOC };
  };
  NR.clip('forge', { ...def(1.45, false), selector: '.w.hero.act-forge .np-rig' });
  NR.clip('forge-pom', { ...def(1.1, true), selector: '.w.peltast.act-forge .np-rig' });
})();
