'use strict';
// Naparstkowo, lalka: Fotel Klienta (act-palace, spec §C.15). Skrzat klęczy na chodniku przed podestem i czeka na
// decyzję: unosi ku fotelowi kartę wyboru z dwiema próbkami (koral i fiolet), przypiętą krawiecką szpilką, za którą
// ją trzyma. Klęk jest prawdziwy: dalsze kolano na ziemi, goleń leży do tyłu, stopa podbiciem na ziemi; bliższa
// stopa płasko z przodu. W pętli: trzyma kartę (kołysze się), opuszcza ją do piersi, kłania się z dłonią na sercu,
// wygładza fartuch, zmienia kolano (noga idzie łukiem wokół biodra), dwa razy znów unosi kartę — raz obraca ją na
// drugą stronę (inne próbki) — i wraca na dalsze kolano. Klasa .w.alert: karta wysoko nad głową, obie ręce w górze,
// szybkie machanie z kołysaniem tułowia, na przemian koralowa i fioletowa próbka, podskoki na kolanach, spojrzenie ku widzowi.
// Stanowiska mają face −1 (silnik odbija postać), fotel jest daleko na podeście: kontaktu z miejscem nie ma.
(() => {
  const NR = window.NapRig;
  const S = window.NP_RIG_BONES;
  const D = window.NpDraw;
  const KR = window.KISRig;
  if (!NR || typeof NR.clip !== 'function' || !S || !D || !KR?.ik2) return;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const smooth = (s) => s * s * (3 - 2 * s);

  // ---------- stopa skrzata (część foot: kostka w 0,0, podeszwa 1,55 niżej) ----------
  // Punkty obrysu bucika; wysokość kostki nad ziemią przy kącie a to najniższy z nich po obrocie.
  const SHOE_PTS = [[4.6, 0.72], [3.4, 1.55], [-1.5, 1.55], [-2.05, 1], [-1.72, 0.5], [-1.05, -1.25], [1.15, -1.25]];
  const clearOf = (a) => Math.max(...SHOE_PTS.map(([x, y]) => x * Math.sin(a * RAD) + y * Math.cos(a * RAD)));
  const TUCK_A = 160; // stopa klęczącej nogi leży podbiciem na ziemi, podeszwą do góry
  // Cel stopy (podeszwa pod kostką w układzie stopy) dla kostki w (ax, −h) i kąta a.
  const soleOf = (ax, h, a) => [r2(ax - S.ankle * Math.sin(a * RAD)), r2(-h + S.ankle * Math.cos(a * RAD))];

  // ---------- klęk ----------
  const HIP = [0.2, -6.3]; // miednica w klęku (spec)
  const LIFT = 0.9; // miednica unosi się przy przekładaniu nogi (ciężar na drugie kolano)
  const RISE = [-0.3, -7.3]; // miednica tuż przed przełożeniem i tuż po nim, gdy z przodu jest bliższa stopa (ciężar w tył)
  const RISE_B = [0.6, -7.0]; // to samo, gdy z przodu jest dalsza stopa (jej biodro jest 4,2 u dalej w tył)
  const hipOf = (side) => (side === 'N' ? S.hipN : S.hipF);
  // Noga w klęku: kolano na ziemi pod biodrem, goleń do tyłu po ziemi, stopa na podbiciu.
  const tuckOf = (side, hip) => {
    const kx = hip[0] + hipOf(side)[0];
    const ky = hip[1] + S.thigh; // kolano tuż nad ziemią (−0,9)
    const h = clearOf(TUCK_A);
    const sh = Math.acos(Math.max(-1, Math.min(1, (-h - ky) / S.shin)));
    return soleOf(kx - S.shin * Math.sin(sh), h, TUCK_A);
  };
  const FRONT = { N: [7.3, 0], F: [6.0, 0] }; // stopa płasko z przodu (bliższa dalej: biodro bliższe jest o 4,2 u z przodu)
  const A = { hip: HIP, footN: FRONT.N, footNa: 0, footF: tuckOf('F', HIP), footFa: TUCK_A };
  const B = { hip: HIP, footF: FRONT.F, footFa: 0, footN: tuckOf('N', HIP), footNa: TUCK_A };
  const BOTH = { hip: HIP, footN: tuckOf('N', HIP), footNa: TUCK_A, footF: tuckOf('F', HIP), footFa: TUCK_A };

  // Przełożenie nogi między stopą płasko z przodu a klękiem (jak swing w ateny/clips/palace.js): kolano idzie łukiem
  // wokół biodra (udo od kąta przy stopie z przodu do pionu), stopa przez cały czas tuż nad ziemią i stopniowo
  // przewraca się na podbicie. back: z przodu do klęku. t(v) przelicza czas (skrót pauz w alert).
  function swing(t, side, t0, dur, back, hipFront, hipTuck, n = 7) {
    const foot = `foot${side}`;
    const hs = hipOf(side);
    const front = FRONT[side];
    const ankFront = [front[0], front[1] - S.ankle];
    const th0 = KR.ik2([hipFront[0] + hs[0], hipFront[1] + hs[1]], ankFront, S.thigh, S.shin, 1).th1;
    const out = [];
    for (let i = 0; i <= n; i++) {
      const p = back ? smooth(i / n) : 1 - smooth(i / n); // 0 = stopa z przodu, 1 = klęk
      const bump = LIFT * Math.sin(Math.PI * p);
      const hip = [r2(hipFront[0] + (hipTuck[0] - hipFront[0]) * p), r2(hipFront[1] + (hipTuck[1] - hipFront[1]) * p - bump)];
      const key = { t: t(t0 + (dur * i) / n), hip, ease: 'linear' };
      if (p <= 1e-6) Object.assign(key, { [foot]: front, [`${foot}a`]: 0 });
      else if (p >= 1 - 1e-6) Object.assign(key, { [foot]: tuckOf(side, hipTuck), [`${foot}a`]: TUCK_A });
      else {
        const th = th0 * (1 - p);
        const a = TUCK_A * p;
        const kx = hip[0] + hs[0] - S.thigh * Math.sin(th * RAD);
        const ky = hip[1] + hs[1] + S.thigh * Math.cos(th * RAD);
        const h = clearOf(a) + 0.35 * Math.sin(Math.PI * p);
        const sh = Math.acos(Math.max(-1, Math.min(1, (-h - ky) / S.shin)));
        key[foot] = soleOf(kx - S.shin * Math.sin(sh), h, a);
        key[`${foot}a`] = r2(a);
      }
      out.push(key);
    }
    return out;
  }

  // ---------- ręce ----------
  // Punkt na piersi w układzie tułowia (pas w 0,0) przeniesiony do układu korzenia przy danym lean.
  const WAIST = (hip) => [hip[0] + S.torsoAt[0], hip[1] + S.torsoAt[1]];
  const onChest = (hip, lean, p) => {
    const q = rotv(p, lean);
    const w = WAIST(hip);
    return [r2(w[0] + q[0]), r2(w[1] + q[1])];
  };
  const HEART = [2.6, -3.6]; // serce pod napierśnikiem (względem pasa)
  const BREAST = [6.2, 0.4]; // przy pasku: karta opuszczona stoi przed piersią, pochylona od twarzy
  const RAISED = (deg = 130, reach = 0.95) => ({ handNp: [deg, reach] }); // ramię uniesione ku fotelowi
  const UP = 180; // dłoń palcami w górę: karta stoi nad dłonią
  const BELT = { handF: [3.4, -10.2], handFa: -28 }; // dalsza dłoń na pasku (w klęku pas jest 4,7 u niżej)
  const heartF = (hip, lean) => ({ handF: onChest(hip, lean, HEART), handFa: r2(-150 + lean) });
  // Bliższa dłoń zawsze biegunowo wokół barku (handNp: kanał biegunowy wygrywa z handN, więc nie mieszamy ich).
  const shN = (hip, lean) => onChest(hip, lean, S.shoulderN);
  const chestN = (hip, lean) => {
    const sh = shN(hip, lean);
    const p = onChest(hip, lean, BREAST);
    const dx = p[0] - sh[0];
    const dy = p[1] - sh[1];
    return { handNp: [r2(Math.atan2(dx, dy) / RAD), r2(Math.min(0.98, Math.hypot(dx, dy) / (S.ua + S.fa)))], handNa: r2(150 + lean) };
  };

  // ---------- karta wyboru ----------
  // Układ dłoni: chwyt w 0,0, +y wzdłuż palców (przy dłoni w górę karta stoi nad dłonią). Krawiecka szpilka z koralową
  // główką przebija górny brzeg karty; dłoń trzyma ją za trzonek. Kremowy kartonik z dwiema próbkami tkaniny
  // o ząbkowanych brzegach i fastrygą. Bez liter i cyfr.
  const CW = 3.6; // pół szerokości karty
  const C0 = 3.0; // brzeg karty przy szpilce
  const C1 = 8.4; // drugi brzeg
  const pinkEdge = (x0, x1, y) => {
    let d = `M${x0},${y}`;
    const n = 6;
    for (let i = 1; i <= n; i++) d += ` L${r2(x0 + ((x1 - x0) * (i - 0.5)) / n)},${r2(y + 0.45)} L${r2(x0 + ((x1 - x0) * i) / n)},${y}`;
    return d;
  };
  const swatch = (x0, x1, col, dark, light) => {
    const y0 = C0 + 1.1;
    const y1 = C1 - 1.0;
    const d = `M${x0},${y0} L${x1},${y0} L${x1},${r2(y1 - 0.45)} ${pinkEdge(x1, x0, r2(y1 - 0.45)).replace(/^M[^L]*/, '')} Z`;
    return `<path d="${d}" fill="${col}" stroke="${dark}" stroke-width=".26" stroke-linejoin="round"/>`
      + `<path d="M${r2(x0 + 0.35)},${r2(y0 + 0.5)} L${r2(x1 - 0.35)},${r2(y0 + 0.5)}" stroke="${light}" stroke-width=".22" stroke-dasharray=".45 .35"/>`
      + `<path d="M${r2(x0 + 0.5)},${r2(y0 + 1.6)} L${r2(x1 - 0.5)},${r2(y1 - 1.2)}" stroke="${dark}" stroke-width=".18" opacity=".45"/>`;
  };
  const CARD_D = `M${-CW},${C0} L${CW},${C0} L${CW},${C1} L${-CW},${C1} Z`;
  const card = (left, right) => `<g>${D.olP(CARD_D)}`
    + `<path d="${CARD_D}" fill="#fbf5e6" stroke="#8a6a4f" stroke-width=".36" stroke-linejoin="round"/>`
    + `<path d="M${-CW + 0.3},${C1 - 0.35} L${CW - 0.3},${C1 - 0.35}" stroke="#e3d6bd" stroke-width=".3"/>`
    + swatch(-CW + 0.55, -0.3, ...left) + swatch(0.3, CW - 0.55, ...right)
    // szpilka: trzonek od chwytu przez górny brzeg karty, główka po stronie dłoni
    + '<path d="M0,-.9 L0,4.4" stroke="#8f8b82" stroke-width=".3" stroke-linecap="round"/>'
    + '<path d="M-.12,3.5 L0,4.6 L.12,3.5" fill="#6f6b63"/>'
    + `<circle cy="-1.1" r=".72" fill="url(#n-pin)" stroke="#8c3f31" stroke-width=".22"/></g>`;
  const CORAL = ['#f48270', '#a84a38', '#ffd0c4'];
  const VIOLET = ['#7f549e', '#4d3366', '#d8c4ea'];
  const SAGE = ['#a9b496', '#5f6b4d', '#e5ead9'];
  const OCHRE = ['#d7a148', '#8a6526', '#f6deb0'];
  // karty malowane jak części (NapRig.paintProp), bez malunku wektor
  const PP = NR.paintProp || ((n, svg) => svg);
  const CARD_A = PP('cardA', card(CORAL, VIOLET)); // przód
  const CARD_B = PP('cardB', card(SAGE, OCHRE)); // drugi bok karty (po obróceniu)
  const CARD_C = PP('cardC', card(CORAL, CORAL)); // alert: „ta?” — sama koralowa
  const CARD_V = PP('cardV', card(VIOLET, VIOLET)); // alert: „czy ta?” — sama fioletowa
  // Obrót karty wokół szpilki (oś pionowa): skala w poziomie 1 → 0 → −1 w czasie [t0, t0 + d] (klucze klatek anim).
  const flipAnim = (dur, flips) => {
    const out = {};
    const n = 240;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * dur;
      let s = 1;
      for (const [t0, d] of flips) if (t > t0 && t < t0 + d) s = Math.cos((Math.PI * (t - t0)) / d);
      out[`${((i / n) * 100).toFixed(3)}%`] = `scale(${Math.abs(s) < 0.04 ? 0.04 : Math.abs(s).toFixed(3)},1)`;
    }
    return out;
  };

  // ---------- zwykły klip, 32 s ----------
  function keysCalm() {
    const t = (v) => v;
    const K = [];
    const k = (tt, o) => K.push({ t: r2(tt), ...o });
    const L0 = 3;
    // 0–3: karta uniesiona ku fotelowi, lekko się kołysze w dłoni; spojrzenie w górę na fotel
    k(0, { ...A, ...RAISED(130), handNa: UP, ...BELT, lean: L0, head: -12, cape: 0, skirt: -16 });
    k(0.75, { handNa: UP + 6, lean: L0 + 0.5 });
    k(1.5, { handNa: UP - 5 });
    k(2.25, { handNa: UP + 4, lean: L0 });
    k(3.0, { handNa: UP, head: -11 });
    // 3–5: opuszcza kartę do piersi, patrzy dalej na fotel
    k(4.1, { ...RAISED(85, 0.8), handNa: UP - 10, head: -8, lean: 4 });
    k(5.0, { ...chestN(HIP, 5), lean: 5, head: -6 });
    // 6–9: pokłon z dłonią na sercu (karta przyciśnięta do piersi)
    k(6.0, { ...heartF(HIP, 6), ...chestN(HIP, 6), lean: 6, head: -2 });
    k(7.3, { ...heartF(HIP, 32), ...chestN(HIP, 32), lean: 32, head: 14, cape: 3, skirt: -12, ease: 'out' });
    k(8.0, { lean: 33, head: 16, ...heartF(HIP, 33), ...chestN(HIP, 33) });
    k(9.0, { ...heartF(HIP, 4), ...chestN(HIP, 4), lean: 4, head: -4, cape: 0, skirt: -16 });
    // 10–12: wygładza fartuch dalszą dłonią (fartuch odchyla się pod dłonią)
    k(10.0, { handF: [5.2, -9.6], handFa: -70, head: 10, lean: 9, skirt: -14 });
    k(10.6, { handF: [6.6, -8.9], handFa: -80, skirt: -21, ease: 'linear' });
    k(11.0, { handF: [5.0, -9.5], handFa: -66, skirt: -16 });
    k(11.5, { handF: [6.5, -9], handFa: -80, skirt: -20 });
    k(12.0, { ...BELT, head: -2, lean: 4, skirt: -16 });
    k(13.4, { lean: 3, head: -6 });
    // 14–17: zmienia kolano: bliższa noga schodzi do klęku, dalsza wychodzi do przodu
    k(14.0, { hip: RISE, lean: 2, ease: 'linear' });
    K.push(...swing(t, 'N', 14.0, 1.2, true, RISE, HIP).slice(1, -1));
    k(15.2, { ...BOTH, lean: 6 });
    k(15.6, { lean: 9, ease: 'linear' });
    K.push(...swing(t, 'F', 15.6, 1.2, false, RISE_B, HIP).slice(1, -1));
    k(16.8, { ...B, lean: 5, head: 2 });
    k(17.4, { lean: 4, head: -6 });
    // 18–21: znów unosi kartę, trzyma
    k(18.4, { ...RAISED(130), handNa: UP, lean: 3, head: -12 });
    k(19.2, { handNa: UP + 5 });
    k(20.0, { handNa: UP - 4 });
    k(20.8, { handNa: UP, head: -10 });
    // 21–22: obraca kartę na drugą stronę (inne próbki), patrzy na nią, potem znów na fotel
    k(21.2, { ...RAISED(118, 0.86), handNa: UP - 18, head: -2 });
    k(21.8, { handNa: UP + 14, head: -4 });
    k(22.4, { ...RAISED(132), handNa: UP, head: -13 });
    k(23.3, { handNa: UP + 5, lean: 3.5 });
    k(24.2, { handNa: UP - 4, lean: 3 });
    k(25.0, { ...RAISED(90, 0.8), handNa: UP - 8, head: -6, lean: 4 });
    // 25,5–28,4: wraca na dalsze kolano (karta przy piersi)
    k(25.5, { ...chestN(RISE_B, 2), hip: RISE_B, lean: 2, ease: 'linear' });
    K.push(...swing(t, 'F', 25.5, 1.2, true, RISE_B, HIP).slice(1, -1));
    k(26.7, { ...BOTH, ...chestN(HIP, 6), lean: 6 });
    k(27.1, { lean: 9, ease: 'linear' });
    K.push(...swing(t, 'N', 27.1, 1.2, false, RISE, HIP).slice(1, -1));
    k(28.3, { ...A, ...chestN(HIP, 5), lean: 5, head: -4 });
    // 28,5–32: patrzy na fotel, unosi kartę i wraca do pozy z t = 0
    k(29.2, { head: -10, lean: 4 });
    k(30.4, { ...RAISED(130), handNa: UP, lean: L0, head: -12 });
    k(31.2, { handNa: UP - 4 });
    k(32, { ...A, ...RAISED(130), handNa: UP, ...BELT, lean: L0, head: -12, cape: 0, skirt: -16 });
    // swing daje klucze klęku z HIP; pierwsza poza (A) i miednica przy przejściach są już ustawione
    K.sort((a, b) => a.t - b.t);
    return K;
  }

  // ---------- palace-alert, 24 s: bez zmiany kolana, co 4 s karta wyżej i machanie ----------
  function keysAlert() {
    const K = [];
    const k = (tt, o) => K.push({ t: r2(tt), ...o });
    k(0, { ...A, ...RAISED(130), handNa: UP, ...BELT, lean: 3, head: -12, cape: 0 });
    // jeden takt: karta wysoko nad głową (165°), dalsza ręka też w górze (wymachuje obiema: „tutaj!”), cztery szybkie
    // machnięcia całym przedramieniem ±32° z kołysaniem tułowia, opuszczenie. Wyraźnie inna mowa ciała niż spokojny klęk.
    const FAR_UP = { handF: [2.8, -23.4], handFa: -165 };
    const wave = (t0, head = -16) => {
      k(t0, { ...RAISED(130), handNa: UP, head: -12 });
      k(t0 + 0.3, { ...RAISED(165, 0.98), handNa: UP, head, lean: -2, ...FAR_UP, ease: 'out' });
      for (let i = 0; i < 4; i++) {
        const sgn = i % 2 ? -1 : 1;
        k(t0 + 0.48 + i * 0.2, { ...RAISED(165 - sgn * 12, 0.98), handNa: UP + sgn * 32, lean: r2(-2 + sgn * 2.5), head: head + sgn * 3, handFa: -165 + sgn * 20 });
      }
      k(t0 + 1.4, { handNa: UP, ...RAISED(160, 0.97), lean: 0, handFa: -165 });
      k(t0 + 2.0, { ...RAISED(130), handNa: UP, head: -12, lean: 3, ...BELT });
    };
    // podskok na kolanach (niecierpliwie): miednica w górę o 0,8 u na 0,2 s, stopa z przodu zostaje
    const hop = (t0) => {
      k(t0, { hip: HIP, ease: 'out' });
      k(t0 + 0.2, { hip: [HIP[0], r2(HIP[1] - 1.2)], lean: 6, ease: 'in' });
      k(t0 + 0.4, { hip: HIP, lean: 3 });
    };
    wave(0.6); // koralowa
    k(3.2, { show: ['cardV'], hide: ['cardC'], handNa: UP - 6 }); // przekłada kartę: teraz fioletowa
    hop(3.4);
    k(4.2, { handNa: UP + 4 });
    wave(4.6, -18); // fioletowa
    // spojrzenie ku widzowi: „no i jak?”
    k(7.4, { head: 8, lean: 2 });
    k(8.0, { head: 8 });
    k(8.6, { head: -12, lean: 3, show: ['cardC'], hide: ['cardV'] });
    wave(8.8); // koralowa
    hop(11.3);
    hop(11.75);
    k(12.4, { show: ['cardV'], hide: ['cardC'] });
    wave(12.8, -18); // fioletowa
    // krótki pokłon z dłonią na sercu, karta przy piersi
    k(15.4, { ...chestN(HIP, 6), ...heartF(HIP, 6), lean: 6, head: -4 });
    k(16.2, { ...chestN(HIP, 24), ...heartF(HIP, 24), lean: 24, head: 12, cape: 2, ease: 'out' });
    k(16.9, { ...chestN(HIP, 25), ...heartF(HIP, 25), lean: 25, head: 13 });
    k(17.6, { ...chestN(HIP, 4), ...BELT, lean: 4, head: -8, cape: 0 });
    k(18.0, { ...RAISED(130), handNa: UP, head: -12, lean: 3, show: ['cardC'], hide: ['cardV'] });
    wave(18.4); // koralowa
    k(21.0, { head: 8, lean: 2 }); // znowu ku widzowi
    k(21.6, { head: 8 });
    hop(21.9);
    k(23.0, { head: -12, lean: 3 });
    k(24, { ...A, ...RAISED(130), handNa: UP, ...BELT, lean: 3, head: -12, cape: 0 });
    K.sort((a, b) => a.t - b.t);
    K[0].show = ['cardC'];
    K[0].hide = ['cardV'];
    return K;
  }

  const CALM = keysCalm();
  CALM[0].show = ['card'];
  CALM[0].hide = ['cardB'];
  // obrót karty: przód → bok → tył (21,2–21,8), tył zostaje do opuszczenia; przód wraca niewidocznie przy piersi (25,5)
  const FLIP = [[21.2, 0.6]];
  CALM.push({ t: 21.5, show: ['cardB'], hide: ['card'] }, { t: 25.6, show: ['card'], hide: ['cardB'] });
  CALM.sort((a, b) => a.t - b.t);
  NR.clip('palace', {
    act: 'palace',
    selector: '.w.act-palace:not(.alert) .np-rig',
    dur: 32,
    props: {
      card: { slot: 'toolN', front: true, svg: CARD_A, anim: flipAnim(32, FLIP) },
      cardB: { slot: 'toolN', front: true, svg: CARD_B, anim: flipAnim(32, FLIP) },
    },
    keys: CALM,
  });
  NR.clip('palace-alert', {
    act: 'palace',
    selector: '.w.act-palace.alert .np-rig',
    dur: 24,
    props: {
      cardC: { slot: 'toolN', front: true, svg: CARD_C, anim: flipAnim(24, [[3.05, 0.3], [8.45, 0.3], [12.25, 0.3], [17.85, 0.3]]) },
      cardV: { slot: 'toolN', front: true, svg: CARD_V, anim: flipAnim(24, [[3.05, 0.3], [8.45, 0.3], [12.25, 0.3], [17.85, 0.3]]) },
    },
    keys: keysAlert(),
  });

  // Flaga wbita za plecami: klęczący sięga stopą (podbiciem) dalej w tył niż stojący, więc odsuwamy ją o 2,5 u (dalej zasłaniałaby sąsiada w gęstym szeregu).
  const css = document.createElement('style');
  css.textContent = `${NR.SCOPE || ''} .w.act-palace .np-banner{transform:translateX(-2.5px)}`;
  document.head.append(css);
})();
