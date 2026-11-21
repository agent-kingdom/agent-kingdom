'use strict';
// Antyk, lalka: Skarbiec. Dwa klipy czynności treasury:
//  1. Ważący (stanowisko z rolą scale, places/treasury.js): stoi cofnięty przed brązową wagą placu, dalszą dłonią trzyma
//     sakiewkę, bliższą wyjmuje z niej ołowiane odważniki i kładzie je po jednym na bliższej szalce, patrzy na belkę,
//     zdejmuje jeden z powrotem, wiesza sakiewkę u pasa, odpina woskową tabliczkę, przekazuje ją dalszej dłoni i stawia
//     paznokciem dwie kreski, odwiesza tabliczkę, odlicza z sakiewki cztery monety na dłoń (skinienie przy każdej),
//     zsypuje je z powrotem, zdejmuje z szalki drugi odważnik i ściąga rzemień. Hełm zsunięty na ciemię (rig.css).
//  2. Noszący w pętli (stanowiska bez roli): stoi w czynności tylko 1,4–1,6 s, więc klip ma sync (start od t = 0)
//     i strój porter jak w noszeniu: odstawia amforę (ładunek .tool w bliższej dłoni) przed sobą, prostuje się, chwyta
//     „następną” i zarzuca na bark.
// Dłonie, odważniki, monety, sakiewka i tabliczka liczy jedna funkcja czasu (jak ateńska Mennica), więc odważnik
// trafia dokładnie w palce i na szalkę. Szalka placu kołysze się ±1,3 px (klasa turn), stąd tolerancja 1,5 px.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip) return;

  const rad = (d) => (d * Math.PI) / 180;
  const dir = (a) => [-Math.sin(rad(a)), Math.cos(rad(a))]; // kierunek kości dłoni o kącie a (0 = w dół)
  const rnd = (v) => Math.round(v * 100) / 100;
  const mix = (a, b, f) => a + (b - a) * f;
  const clamp01 = (f) => Math.max(0, Math.min(1, f));
  const smooth = (f) => { const x = clamp01(f); return x * x * (3 - 2 * x); };
  const EASE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f };
  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const TIP = 2.1; // nadgarstek → opuszki
  const HOLD = 1.3; // nadgarstek → środek chwytu (szyjka sakiewki w pięści)
  const atTip = (w, a, r = TIP) => { const d = dir(a); return [w[0] + d[0] * r, w[1] + d[1] * r]; };
  const wristFor = (tip, a, r = TIP) => { const d = dir(a); return [rnd(tip[0] - d[0] * r), rnd(tip[1] - d[1] * r)]; };
  const rot = (p, a) => { const c = Math.cos(rad(a)); const s = Math.sin(rad(a)); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };

  // Klucze z pominiętymi polami → pełne ujęcia; poseAt(t) z łagodzeniem odcinka (pole e).
  function timeline(list) {
    const filled = [];
    list.sort((a, b) => a.t - b.t).forEach((p, i) => {
      const prev = i ? filled[i - 1] : {};
      filled.push({ ...prev, ...p, e: p.e || 's' });
    });
    return (t) => {
      let i = 0;
      while (i < filled.length - 2 && filled[i + 1].t <= t) i += 1;
      const a = filled[i];
      const b = filled[i + 1];
      const f = EASE[b.e]((t - a.t) / Math.max(1e-6, b.t - a.t));
      const out = {};
      for (const k of Object.keys(b)) {
        if (k === 't' || k === 'e') continue;
        out[k] = Array.isArray(b[k]) ? lerpV(a[k], b[k], f) : mix(a[k], b[k], f);
      }
      return out;
    };
  }

  // ---------- rysunki rekwizytów (u, rysowane w układzie postaci; bez liter i cyfr) ----------
  // Ołowiany odważnik: środek podstawy w (0,0).
  const WEIGHT_V = '<g transform="scale(2.2)"><path d="M-.62,0 L-.56,-.86 L.56,-.86 L.62,0 Z" fill="#6d6f78" stroke="#33353b" stroke-width=".1"/>'
    + '<path d="M-.56,-.86 L-.4,-1.02 L.7,-1.02 L.56,-.86 Z" fill="#9a9ca5" stroke="#33353b" stroke-width=".08"/>'
    + '<path d="M.62,0 L.76,-.16 L.7,-1.02 L.56,-.86 Z" fill="#4e5058" stroke="#33353b" stroke-width=".08"/>'
    + '<path d="M-.36,-.7 L-.34,-.18" stroke="#b9bbc3" stroke-width=".14" stroke-linecap="round"/></g>';
  // Srebrna moneta (drachma): ciemny rant, jasne lico, połysk.
  const COIN = '<g transform="scale(1.6)"><ellipse cy=".08" rx=".56" ry=".3" fill="#59626a"/><ellipse rx=".54" ry=".27" fill="#d9dee2"/><ellipse cx=".1" cy=".04" rx=".27" ry=".11" fill="#aeb6bd"/><ellipse cx="-.15" cy="-.08" rx=".2" ry=".07" fill="#fff"/></g>';
  const GLINT = '<g transform="scale(1.6)"><path d="M0,-1 L.14,-.14 L1,0 L.14,.14 L0,1 L-.14,.14 L-1,0 L-.14,-.14 Z" fill="#fff"/><circle r=".2" fill="#fff"/></g>';
  // Sakiewka ze skóry: szyjka w (0,0), worek w dół, rzemień pod frędzlami.
  const POUCH_V = '<g transform="scale(1.45)"><path d="M-.62,-.1 C-1,.5 -2.05,1.2 -2.15,2.7 C-2.2,3.9 -1.1,4.25 0,4.25 C1.1,4.25 2.2,3.9 2.15,2.7 C2.05,1.2 1,.5 .62,-.1 Z" fill="#7a5230" stroke="#35200e" stroke-width=".16"/>'
    + '<path d="M.9,.9 C1.7,1.6 1.9,3 1.3,4 L2.1,3.3 C2.3,2.1 1.8,1.2 .9,.9 Z" fill="rgba(36,20,8,.38)"/>'
    + '<path d="M-1.5,1.6 C-1.8,2.4 -1.7,3 -1.3,3.5" fill="none" stroke="rgba(255,226,186,.3)" stroke-width=".3" stroke-linecap="round"/>'
    + '<path d="M-.7,-.1 L-.95,-.95 L-.3,-.55 L0,-1.05 L.35,-.55 L.95,-.95 L.7,-.1 Z" fill="#8a6038" stroke="#35200e" stroke-width=".12"/>'
    + '<path d="M-.72,0 Q0,.32 .72,0" fill="none" stroke="#2c1a0a" stroke-width=".3"/></g>';
  const THONG = '<rect x="0" y="-.08" width="1" height=".16" fill="#3a2614"/>';
  // Woskowa tabliczka (pinaks): punkt zawieszenia w (0,0), deszczułka w dół; wosk ciemnozłoty, rama z drewna.
  const TABLET_V = '<path d="M-.2,-.05 Q0,-.5 .2,-.05" fill="none" stroke="#3a2614" stroke-width=".14"/>'
    + '<path d="M-1.35,0 L1.35,0 L1.35,2.05 L-1.35,2.05 Z" fill="#7a4e24" stroke="#3a2412" stroke-width=".12"/>'
    + '<path d="M-1.08,.26 L1.08,.26 L1.08,1.8 L-1.08,1.8 Z" fill="#b48a2e"/>'
    + '<path d="M-1.08,.26 L1.08,.26 L1.08,.5 L-1.08,.5 Z" fill="rgba(60,30,6,.3)"/>'
    + '<path d="M-.8,.8 L-.1,.8 M-.8,1.25 L.5,1.25" stroke="#6d4a14" stroke-width=".12" stroke-linecap="round"/>';
  // Malowane odważnik, sakiewka i tabliczka (props.js, img/prop-*) w ramkach rysunków wyżej; bez malunku wektor.
  const PK = R.kit || {};
  const PNT = !!PK.painted?.();
  const WEIGHT = PNT ? PK.pimg('weight', [-1.1, -2.35, 2.2, 2.4]) : WEIGHT_V;
  const COIN_P = PNT ? PK.pimg('coinS', [-0.92, -0.5, 1.84, 1.0]) : null; // drachma z ukosa (spłaszczona)
  const POUCH = PNT ? PK.pimg('pouch', [-3.35, -1.5, 6.7, 7.6]) : POUCH_V;
  const TABLET = PNT ? `<path d="M-.2,-.05 Q0,-.5 .2,-.05" fill="none" stroke="#3a2614" stroke-width=".14"/>${PK.pimg('tablet', [-1.5, -0.05, 3.0, 2.03])}` : TABLET_V;
  // Kreska rylca paznokciem na wosku (w układzie tabliczki): jasna rysa z ciemnym brzegiem.
  const MARK = (y) => `<path d="M-.1,${y} L.75,${y - 0.06}" stroke="#5a3a0c" stroke-width=".16" stroke-linecap="round"/><path d="M-.1,${y - 0.07} L.75,${y - 0.13}" stroke="#e6c46a" stroke-width=".07" stroke-linecap="round"/>`;

  // =====================================================================================================================
  // 1. WAŻĄCY (rola scale)
  // =====================================================================================================================
  const DUR = 15.6;
  const STEP = 0.1;

  function weigher(hero) {
    const k = hero ? 1.45 : 1.25;
    const ROOT = [hero ? -5.0 : -4.5, 0]; // cofnięty: bliższa szalka 14,0 / 12,4 px przed ciałem
    const px = (ahead, up) => [rnd(ahead / k - ROOT[0]), rnd(-up / k)]; // punkt placu (px) → u względem korzenia
    const PAN = px(6.76, 23.84); // środek obręczy bliższej szalki
    const SEAT = [px(6.76 - 2.6, 23.84 - 0.3), px(6.76 + 0.7, 23.84 - 0.8)]; // podstawy dwóch odważników na szalce
    const BEAM_UP = -14; // spojrzenie na belkę (oś 43,6 px nad ziemią)
    const PIN = 1.9; // palce trzymają odważnik od góry: podstawa = opuszki + PIN
    const seatTip = (i, lift = 0) => [SEAT[i][0], SEAT[i][1] - PIN - lift];

    // Stałe miejsca rąk (u względem korzenia).
    const FW = [4.0, -18.4]; // dalsza dłoń z sakiewką przed brzuchem
    const FA = -62;
    const NECK0 = atTip(FW, FA, HOLD); // szyjka sakiewki w pięści
    const MOUTH = add(NECK0, [0.15, -0.3]); // wylot sakiewki, do którego wchodzą palce
    const NREST = { handN: [2.5, -15.5], handNa: -22 };
    const BELT_P = [3.75, -16.75]; // haczyk sakiewki u pasa (z przodu)
    const BELT_T = [2.2, -16.7]; // tabliczka u pasa (przy bliższym biodrze)
    const TAB_W = [4.7, -20.9]; // dalsza dłoń trzyma tabliczkę przed piersią
    const TAB_A = -96;
    const TAB_R = -10; // obrót tabliczki w dłoni (lico ku oczom)
    const tabAt = (w, a) => atTip(w, a, HOLD);
    const TAB0 = tabAt(TAB_W, TAB_A);
    const onTab = (p) => add(TAB0, rot(p, TAB_R)); // punkt na tabliczce w dalszej dłoni
    const COIN_FW = [4.5, -20.4]; // dalsza dłoń z sakiewką nad bliższą dłonią
    const COIN_FA = -72;
    const PALM_W = [5.55, -18.3]; // bliższa dłoń wnętrzem do góry pod wylotem
    const PALM_A = -96;
    const palmAt = (w, a) => add(atTip(w, a, 1.15), [0, -0.38]);
    const REST = {
      hip: [-0.2, -15.75], lean: 3, head: BEAM_UP, footN: [2.3, 0], footF: [-1.9, 0], footFa: 0,
      handF: FW, handFa: FA, ...NREST, tilt: 0,
    };

    const P = [
      { t: 0, ...REST },
      // patrzy na belkę i oddycha; głowa schodzi na sakiewkę
      { t: 0.7, head: BEAM_UP + 2, lean: 3.6 },
      { t: 1.2, head: 8, lean: 11, hip: [0.2, -15.45] },
    ];
    // Odważnik po odważniku: palce w wylot, zanurzenie, wyjęcie, przeniesienie nad szalkę, położenie.
    const fetch = (t0, i) => {
      const tipIn = add(MOUTH, [0, 0.55]);
      P.push(
        { t: t0, handN: wristFor(MOUTH, -14), handNa: -14, head: 8, lean: 10, hip: [0.1, -15.5] },
        { t: t0 + 0.2, handN: wristFor(tipIn, -10), handNa: -10, e: 'in' },
        { t: t0 + 0.42, handN: wristFor(add(MOUTH, [0.1, -0.5]), -18), handNa: -18, lean: 7, hip: [0, -15.7], e: 'out' },
        { t: t0 + 0.72, handN: wristFor(seatTip(i, 1.1), -40), handNa: -40, head: 12, lean: 15, hip: [0.7, -15.05] },
        { t: t0 + 0.92, handN: wristFor(seatTip(i), -42), handNa: -42, lean: 17, hip: [0.8, -14.9], e: 'in' },
        { t: t0 + 1.12, handN: wristFor(seatTip(i, 0.9), -38), handNa: -38, lean: 13, hip: [0.6, -15.15], e: 'out' },
      );
    };
    fetch(1.3, 0); // odważnik 1 kładzie w 2,22
    fetch(2.3, 1); // odważnik 2 kładzie w 3,22
    const PUT = [2.22, 3.22];
    // Zawisa dłonią 2 px nad szalką i patrzy na belkę (plac kołysze belką), drobne drżenie palców.
    const hover = seatTip(1, 2 / k + 0.2);
    P.push(
      { t: 3.6, handN: wristFor(hover, -36), handNa: -36, head: BEAM_UP + 2, lean: 4, hip: [0.2, -15.7] },
      { t: 4.2, handN: wristFor(add(hover, [0.1, -0.2]), -34), handNa: -34, head: BEAM_UP },
      { t: 4.7, handN: wristFor(add(hover, [-0.05, 0.12]), -38), handNa: -38, head: BEAM_UP + 1 },
      { t: 5.1, handN: wristFor(hover, -36), handNa: -36, head: 4 },
      // poprawka: zdejmuje odważnik 2, zerka na dalszą szalkę i wrzuca go z powrotem do sakiewki
      { t: 5.45, handN: wristFor(seatTip(1), -42), handNa: -42, head: 10, lean: 15, hip: [0.7, -15.05], e: 'in' },
      { t: 5.85, handN: wristFor(seatTip(1, 1.4), -36), handNa: -36, head: 6, lean: 9, hip: [0.4, -15.4], e: 'out' },
      { t: 6.15, head: 6 },
      { t: 6.45, handN: wristFor(MOUTH, -14), handNa: -14, head: 8, lean: 5, hip: [0, -15.7] },
      { t: 6.6, handN: wristFor(add(MOUTH, [0, 0.45]), -10), handNa: -10, e: 'in' },
    );
    const BACK2 = 6.6;
    // Wiesza sakiewkę na haczyku u pasa; bliższa dłoń odpina tabliczkę od biodra i podaje ją dalszej.
    const FBELT = wristFor(BELT_P, -30, HOLD);
    P.push(
      { t: 6.85, handN: NREST.handN, handNa: NREST.handNa, handF: FBELT, handFa: -30, lean: 6, head: 12 },
      { t: 7.0 },
      { t: 7.2, handN: wristFor(add(BELT_T, [0, 0.1]), 6, 1.5), handNa: 6, handF: [3.6, -19.2], handFa: -70, head: 16 },
      { t: 7.35 },
      { t: 7.75, handN: wristFor(TAB0, -60, 1.5), handNa: -60, handF: TAB_W, handFa: TAB_A, head: 10, lean: 5, e: 'out' },
      { t: 7.9 },
    );
    const T_UNHOOK = 7.35;
    const T_GIVE = 7.9;
    // Dwie kreski paznokciem: opuszki suną po wosku od lewej do prawej (dwa ruchy), głowa nad tabliczką.
    const stroke = (t0, y) => {
      const a = onTab([-0.1, y]);
      const b = onTab([0.75, y - 0.06]);
      P.push(
        { t: t0, handN: wristFor(add(a, [0, -0.25]), -64), handNa: -64, head: 14 },
        { t: t0 + 0.12, handN: wristFor(a, -64), handNa: -64, e: 'in' },
        { t: t0 + 0.42, handN: wristFor(b, -60), handNa: -60, e: 'l' },
        { t: t0 + 0.56, handN: wristFor(add(b, [0.1, -0.35]), -58), handNa: -58, e: 'out' },
      );
    };
    stroke(8.05, 0.75);
    stroke(8.7, 1.2);
    const MK = [8.17 + 0.3, 8.82 + 0.3];
    // Bliższa dłoń odbiera tabliczkę i wiesza ją u biodra; dalsza zdejmuje sakiewkę z haczyka.
    P.push(
      { t: 9.45, handN: wristFor(TAB0, -60, 1.5), handNa: -60, head: 12 },
      { t: 9.6 },
      { t: 9.95, handN: wristFor(add(BELT_T, [0, 0.1]), 6, 1.5), handNa: 6, handF: FBELT, handFa: -30, head: 16, lean: 6 },
      { t: 10.1 },
    );
    const T_TAKE = 9.6;
    const T_HANG = 10.1;
    const T_POUCH_OFF = 10.1;
    // Odlicza cztery monety z przechylanej sakiewki na dłoń; skinienie głową przy każdej.
    const CT = [10.85, 11.35, 11.85, 12.35];
    P.push({ t: 10.55, handN: PALM_W, handNa: PALM_A, handF: COIN_FW, handFa: COIN_FA, head: 14, lean: 7, hip: [0.1, -15.6], tilt: 0, e: 's' });
    CT.forEach((tc) => {
      P.push(
        { t: tc - 0.2, tilt: 72, handF: add(COIN_FW, [0.15, 0.2]), head: 12, lean: 6 },
        { t: tc, tilt: 60, e: 'l' },
        { t: tc + 0.16, tilt: 0, handF: COIN_FW, head: 24, lean: 11, e: 'out' },
        { t: tc + 0.32, head: 14, lean: 7 },
      );
    });
    // Zsypuje monety z dłoni do sakiewki, zdejmuje z szalki odważnik 1 i wrzuca go za nimi.
    const pourW = wristFor(add(atTip(COIN_FW, COIN_FA, HOLD), [0.6, -0.5]), -140, 1.2);
    P.push(
      { t: 12.85, handN: pourW, handNa: -130, head: 16 },
      { t: 13.1, handN: pourW, handNa: -168, e: 'l' },
      { t: 13.3, handN: pourW, handNa: -150 },
      { t: 13.65, handN: wristFor(seatTip(0, 0.9), -40), handNa: -40, head: 10, lean: 15, hip: [0.7, -15.05] },
      { t: 13.82, handN: wristFor(seatTip(0), -42), handNa: -42, e: 'in' },
      { t: 14.1, handN: wristFor(seatTip(0, 1.3), -36), handNa: -36, e: 'out' },
      { t: 14.4, handN: wristFor(add(MOUTH, [0.3, -0.6]), -14), handNa: -14, handF: FW, handFa: FA, head: 8, lean: 5, hip: [0, -15.7] },
      { t: 14.52, handN: wristFor(add(MOUTH, [0, 0.4]), -10), handNa: -10, e: 'in' },
    );
    const T_COIN_IN = 13.15;
    const T_W1_UP = 13.82;
    const T_W1_IN = 14.52;
    // Ściąga rzemień dwoma szarpnięciami, puszcza i znów patrzy na belkę.
    const knot = (dx, dy) => wristFor(add(MOUTH, [dx, dy]), -70);
    P.push(
      { t: 14.7, handN: knot(0.7, -0.2), handNa: -70, head: 12 },
      { t: 14.85, handN: knot(1.6, -0.5), e: 'out' },
      { t: 14.95, handN: knot(1.0, -0.25), e: 'l' },
      { t: 15.08, handN: knot(1.8, -0.55), e: 'out' },
      { t: 15.15 },
      { t: DUR, ...REST },
    );

    const poseAt = timeline(P);
    const keys = [];
    const anim = { w0: {}, w1: {}, c0: {}, c1: {}, c2: {}, c3: {}, pouch: {}, tablet: {}, mk0: {}, mk1: {}, thong: {}, glint: {} };
    const at = {}; // pozycja z t = 0 (rekwizyt stoi tam przy ograniczonym ruchu; animacja przesuwa względem niej)
    const vis = []; // przełączenia widoczności [t, nazwa, on]
    const times = new Set(P.map((p) => rnd(p.t)));
    for (let i = 0; i <= Math.round(DUR / STEP); i++) times.add(rnd(i * STEP));
    // Odważnik i: w sakiewce (ukryty) → w palcach → na szalce → w palcach → w sakiewce.
    const W_PLAN = [
      [[1.62, 'hand'], [PUT[0], 'seat'], [T_W1_UP, 'hand'], [T_W1_IN, 'in']],
      [[2.62, 'hand'], [PUT[1], 'seat'], [5.45, 'hand'], [BACK2, 'in']],
    ];
    const wAt = (i, t, p) => {
      let st = 'in';
      for (const [tt, s] of W_PLAN[i]) if (t >= tt) st = s;
      if (st === 'hand') return add(atTip(p.handN, p.handNa), [0, PIN]);
      if (st === 'seat') return SEAT[i];
      return MOUTH;
    };
    W_PLAN.forEach((plan, i) => plan.forEach(([tt, s]) => vis.push([tt, `w${i}`, s !== 'in'])));
    // Moneta c: wypada z wylotu sakiewki na stos w dłoni, potem zsuwa się do sakiewki.
    const neckOf = (p) => atTip(p.handF, p.handFa, HOLD);
    const cAt = (c, t, p) => {
      const palm = add(palmAt(p.handN, p.handNa), [0.1 * (c % 2) - 0.05, -0.2 * c]);
      const mouth = add(neckOf(p), rot([0, 0.6], p.tilt + 0));
      const t0 = CT[c] - 0.1;
      if (t < t0) return mouth;
      if (t < CT[c] + 0.06) {
        const f = smooth((t - t0) / 0.16);
        return [mix(mouth[0], palm[0], f), mix(mouth[1], palm[1], f) - Math.sin(f * Math.PI) * 0.25];
      }
      if (t < T_COIN_IN - 0.15) return palm;
      const f = smooth((t - (T_COIN_IN - 0.15)) / 0.3);
      const m = add(neckOf(p), [0.2, -0.2]);
      return [mix(palm[0], m[0], f), mix(palm[1], m[1], f)];
    };
    CT.forEach((tc, c) => { vis.push([tc - 0.1, `c${c}`, true]); vis.push([T_COIN_IN + 0.15, `c${c}`, false]); });
    // Sakiewka: w dalszej dłoni albo na haczyku u pasa.
    const pouchAt = (t, p) => (t >= 6.85 && t < T_POUCH_OFF ? [BELT_P, 6] : [neckOf(p), p.tilt]);
    // Tabliczka: u pasa → w bliższej dłoni → w dalszej → w bliższej → u pasa.
    const tabAtT = (t, p) => {
      if (t < T_UNHOOK || t >= T_HANG) return [BELT_T, 4];
      if (t < T_GIVE) return [atTip(p.handN, p.handNa, 1.5), mix(4, TAB_R, smooth((t - T_UNHOOK) / (T_GIVE - T_UNHOOK)))];
      if (t < T_TAKE) return [tabAt(p.handF, p.handFa), TAB_R + (p.handFa - TAB_A)];
      return [atTip(p.handN, p.handNa, 1.5), mix(TAB_R, 4, smooth((t - T_TAKE) / (T_HANG - T_TAKE)))];
    };
    vis.push([MK[0], 'mk0', true], [MK[1], 'mk1', true], [0, 'mk0', false], [0, 'mk1', false]);
    vis.push([0, 'thong', false], [14.7, 'thong', true], [15.15, 'thong', false]);
    // błysk przy położeniu odważnika
    const GL = [[PUT[0], 0], [PUT[1], 1]];
    vis.push([0, 'glint', false]);
    GL.forEach(([tg]) => { vis.push([tg, 'glint', true]); vis.push([tg + 0.36, 'glint', false]); });
    for (const [tt] of vis) times.add(rnd(tt));

    const sorted = [...times].filter((t) => t >= 0 && t <= DUR).sort((a, b) => a - b);
    const tr = (name, xy, a = 0, s = 1) => {
      if (!at[name]) at[name] = [rnd(xy[0] + ROOT[0]), rnd(xy[1] + ROOT[1])];
      return `translate(${rnd(xy[0] + ROOT[0] - at[name][0])}px,${rnd(xy[1] + ROOT[1] - at[name][1])}px) rotate(${rnd(a)}deg) scale(${rnd(s)})`;
    };
    for (const t of sorted) {
      const p = poseAt(t);
      const key = {
        t, ease: 'linear', hip: p.hip.map(rnd), lean: rnd(p.lean), head: rnd(p.head),
        handN: p.handN.map(rnd), handNa: rnd(p.handNa), handF: p.handF.map(rnd), handFa: rnd(p.handFa),
        footN: p.footN, footF: p.footF, footFa: 0,
      };
      if (t === 0) key.root = ROOT;
      const on = vis.filter(([tt]) => rnd(tt) === t);
      if (on.length) {
        const sh = on.filter((x) => x[2]).map((x) => x[1]);
        const hi = on.filter((x) => !x[2]).map((x) => x[1]);
        if (sh.length) key.show = sh;
        if (hi.length) key.hide = hi;
      }
      keys.push(key);
      const pct = `${rnd((t / DUR) * 100)}%`;
      anim.w0[pct] = tr('w0', wAt(0, t, p));
      anim.w1[pct] = tr('w1', wAt(1, t, p));
      for (let c = 0; c < 4; c++) anim[`c${c}`][pct] = tr(`c${c}`, cAt(c, t, p));
      const [pp, pa] = pouchAt(t, p);
      anim.pouch[pct] = tr('pouch', pp, pa);
      const [tp, ta] = tabAtT(t, p);
      anim.tablet[pct] = tr('tablet', tp, ta);
      anim.mk0[pct] = tr('mk0', tp, ta);
      anim.mk1[pct] = tr('mk1', tp, ta);
      // rzemień od szyjki do opuszków bliższej dłoni
      const nk = neckOf(p);
      const nt = atTip(p.handN, p.handNa);
      anim.thong[pct] = tr('thong', nk, (Math.atan2(nt[1] - nk[1], nt[0] - nk[0]) * 180) / Math.PI, 1);
      anim.thong[pct] = anim.thong[pct].replace(/scale\([^)]*\)/, `scale(${rnd(Math.max(0.2, Math.hypot(nt[0] - nk[0], nt[1] - nk[1])))},1)`);
      let g = SEAT[0];
      let gs = 0;
      for (const [tg, i] of GL) {
        const f = (t - tg) / 0.36;
        if (f >= 0 && f <= 1) { g = SEAT[i]; gs = Math.sin(f * Math.PI); }
      }
      anim.glint[pct] = tr('glint', add(g, [0.7, -2.4]), 0, Math.max(0.05, gs));
    }
    keys.forEach((kk, i) => { if (i === keys.length - 1) kk.root = ROOT; });
    const prop = (svg, name) => ({ z: 'propsF', at: at[name], svg, anim: anim[name] });
    return {
      act: 'treasury',
      set: 'desk', // przy wadze bez zbroi i tarczy: chiton, status w oznakach (archive.js)
      dur: DUR,
      selector: `.w.${hero ? 'hero' : 'peltast'}.act-treasury[data-role="scale"] .ak-rig`,
      props: {
        tablet: prop(TABLET, 'tablet'),
        mk0: prop(MARK(0.75), 'mk0'),
        mk1: prop(MARK(1.2), 'mk1'),
        pouch: prop(POUCH, 'pouch'),
        thong: prop(THONG, 'thong'),
        w0: prop(WEIGHT, 'w0'),
        w1: prop(WEIGHT, 'w1'),
        c0: prop(COIN_P || COIN, 'c0'),
        c1: prop(COIN_P || COIN, 'c1'),
        c2: prop(COIN_P || COIN, 'c2'),
        c3: prop(COIN_P || COIN, 'c3'),
        glint: prop(GLINT, 'glint'),
      },
      // Metadane testów (kompilator pomija): podstawa odważnika w palcach (opuszki + PIN pod kątem handNa, TIP od
      // nadgarstka) na obręczy bliższej szalki, px przed/nad stopami.
      contacts: [
        { t: PUT[0], hand: 'N', prop: 'weight', tip: TIP, pin: PIN, target: [6.76 - 2.6, 23.84 - 0.3], k, tol: 1.5 },
        { t: PUT[1], hand: 'N', prop: 'weight', tip: TIP, pin: PIN, target: [6.76 + 0.7, 23.84 - 0.8], k, tol: 1.5 },
      ],
      keys: R.loco?.up ? R.loco.up(keys, 0.4) : keys, // miednica wyżej: proste kolana przy wadze
    };
  }
  R.clip('treasury', weigher(true));
  R.clip('treasury-pom', weigher(false));
  // Ważący nie nosi amfory: silnik wkłada ładunek czynności (toolOf treasury → amphora) do slotu .tool każdej postaci
  // w Skarbcu, więc przy wadze go chowamy (dłoń trzyma odważniki i monety z klipu).
  R.css?.('html[data-theme="antyk"] .w.act-treasury[data-role="scale"] .ak-rig .tool{display:none}');
  // Ważący stoi cofnięty o 5 u (4,5 u pomocnik), więc jego wbity sztandar idzie o tyle samo dalej w tył: drzewce ma stać
  // za płaszczem i tarczą, a nie przechodzić przez ciało (ta sama lista funkcji transform co w standard.js).
  R.css?.('html[data-theme="antyk"] .w.act-treasury[data-role="scale"] .ak-rig:not(.ak-t-poor) .ak-std .ak-sg-mast{transform:translate(-17px,.2px) rotate(0deg) translate(0px,0px) scale(1)}'
    + 'html[data-theme="antyk"] .w.act-treasury[data-role="scale"] .ak-rig:not(.ak-t-poor) .ak-std .ak-sg-p .ak-sg-mast{transform:translate(-15px,.2px) rotate(0deg) translate(0px,0px) scale(1)}'
    + 'html[data-theme="antyk"] .w.act-treasury[data-role="scale"] .ak-rig.ak-t-poor .ak-std .ak-sg-mast{transform:translate(-15.5px,.6px) rotate(-5deg) translate(0px,0px) scale(1)}'
    + 'html[data-theme="antyk"] .w.act-treasury[data-role="scale"] .ak-rig.ak-t-poor .ak-std .ak-sg-p .ak-sg-mast{transform:translate(-13.8px,.6px) rotate(-5deg) translate(0px,0px) scale(1)}');

  // =====================================================================================================================
  // 2. NOSZĄCY W PĘTLI (stanowiska bez roli): odstawia amforę i bierze następną
  // =====================================================================================================================
  // Ładunek .tool (props.js: amphora) leży w bliższej dłoni: w noszeniu amfora spoczywa na głowie, dłoń na jej wierzchu
  // (clips/carry.js, AkRig.loco.carryHand). props.js podaje podstawę (stopkę) w układzie chwytu i kąt dłoni, przy którym
  // amfora stoi pionowo (upright); z nich liczymy nadgarstek tak, żeby stopka stanęła na ziemi 9,0 px przed stopami.
  const LOOP_DUR = 3.0;
  const L = R.loco;
  const amph = R.props?.amphora;
  const rotP = ([x, y], a) => { const c = Math.cos(rad(a)); const s = Math.sin(rad(a)); return [x * c - y * s, x * s + y * c]; };
  function loopEnd(hero) {
    const k = hero ? 1.45 : 1.25;
    const kind = hero ? 'hero' : 'helper';
    const DOWN = [9.0 / k, 0]; // stopka amfory na ziemi (u od stóp)
    const BASE = Array.isArray(amph?.base) ? amph.base : [0, 9.6];
    // Kąt dłoni, przy którym oś stopka → wylew (w układzie chwytu) wskazuje pionowo w górę; liczony z punktów base
    // i mouth rysunku, a nie z gettera upright (ten podaje 40°, a amfora stoi wtedy krzywo o 40°).
    const MOUTH = Array.isArray(amph?.mouth) ? amph.mouth : [0, -1];
    const axis = Math.atan2(MOUTH[1] - BASE[1], MOUTH[0] - BASE[0]) * 180 / Math.PI;
    const UPA = rnd(((-90 - axis) % 360 + 540) % 360 - 180);
    const gripB = rotP([BASE[0], BASE[1] + 0], UPA);
    const g0 = rotP([0, 1.1], UPA);
    const SET = [rnd(DOWN[0] - g0[0] - gripB[0]), rnd(DOWN[1] - g0[1] - gripB[1])]; // nadgarstek przy postawionej amforze
    const HX = hero ? 0.3 : 0.9; // w przysiadzie miednica idzie ku amforze (pomocnik stawia ją dalej w u)
    // Poza z noszenia (bez kroku): ładunek na głowie, dalsza dłoń na drzewcu sztandaru jak w carry.js.
    const hip0 = [0.4, -15.2];
    const lean0 = 8;
    const hand0 = L?.carryHand ? L.carryHand(hip0, 0, lean0) : { handN: [3.0, -27.4], handNa: -160 };
    const far0 = L?.wristFor && L.GRIP_F ? { handF: L.wristFor(L.GRIP_F[kind], L.HFA), handFa: L.HFA } : { handF: [3.4, -18.6], handFa: -118 };
    const CARRY = { hip: hip0, lean: lean0, head: -4, ...hand0, ...far0, footN: [2.0, 0], footF: [-1.9, 0], footFa: 0 };
    delete CARRY.elbowN;
    const FAR_ON = { handF: [rnd(DOWN[0] - 1.6), -8.6], handFa: -24 }; // dalsza dłoń na brzuścu amfory
    const keys = [
      { t: 0, ...CARRY, root: [0, 0] },
      // zdejmuje amforę z głowy przed twarz i schodzi w przysiad z prostymi plecami
      { t: 0.22, hip: [0.3, -14.4], lean: 10, head: 2, handN: [5.4, -24.2], handNa: rnd((hand0.handNa + UPA) / 2 - 20) },
      { t: 0.4, hip: [0.1 + HX, -10.8], lean: 24, head: 8, handN: [SET[0] - 0.2, SET[1] - 1.2], handNa: UPA - 6, handF: [FAR_ON.handF[0], -10.4], handFa: -40 },
      { t: 0.55, hip: [HX, -9.5], lean: 29, head: 8, handN: SET, handNa: UPA, ...FAR_ON, ease: 'out' },
      // amfora stoi; dłoń zostaje na wylewie (ładunek .tool jedzie z dłonią), przenosi ciężar i zerka na stosy
      { t: 0.75, hip: [HX + 0.2, -9.5], lean: 27, head: -10, handF: [2.0, -10.6], handFa: -10 },
      { t: 0.95, hip: [HX, -9.5], lean: 29, head: 6, ...FAR_ON },
      // chwyta „następną” i zarzuca ją na głowę
      { t: 1.1, hip: [HX + 0.1, -9.6], lean: 29, head: 4, handN: [SET[0] + 0.1, SET[1] - 0.3], handNa: UPA - 2 },
      { t: 1.32, hip: [0.4, -12.8], lean: 14, head: 2, handN: [5.4, -23.6], handNa: rnd((hand0.handNa + UPA) / 2 - 20), handF: [3.6, -18.0], handFa: -60 },
      { t: 1.6, ...CARRY, ease: 'out' },
      // trzyma i oddycha, jeśli silnik zatrzyma go dłużej
      { t: 2.3, hip: [0.4, -15.1], lean: 8.6, head: -3 },
      { t: LOOP_DUR, ...CARRY },
    ];
    return {
      act: 'treasury',
      dur: LOOP_DUR,
      sync: true,
      set: 'porter',
      selector: `.w.${hero ? 'hero' : 'peltast'}.act-treasury:not([data-role]) .ak-rig`,
      contacts: [{ t: 0.55, hand: 'N', prop: 'amphora.base', target: [9.0, 0], k, tol: 1 }],
      keys,
    };
  }
  R.clip('treasury-loop', loopEnd(true));
  R.clip('treasury-loop-pom', loopEnd(false));
})();
