'use strict';
// Ateny, lalka: Mennica. Wagowy przy ladzie: przestępuje bliżej, schyla się do worka i dalszą dłonią wyjmuje garść monet,
// bliższą kładzie je po jednej na szalkę (belka schodzi o krok przy każdej monecie i chwilę drga), przelicza palcem,
// podsuwa sakwę pod brzeg szalki, zgarnia monety, ściąga rzemień, odkłada sakwę na ladę i przestępuje z powrotem.
// Dłonie, belka, szalki i monety liczy jedna funkcja czasu, więc moneta trafia dokładnie w palce i na szalkę.
// Lada z wagą i worek stoją przy postaci; pokazują się dopiero po dłuższym postoju, bo noszący w pętli zatrzymuje się
// tylko na 1,4 s i lada nie może mu migać (styl na końcu pliku).
(() => {
  if (!window.AtRig || typeof window.AtRig.clip !== 'function') return;

  const DUR = 13.6;
  const STEP = 0.1;

  // ---------- układ stanowiska (u, stopy w 0,0, postać patrzy w +x) ----------
  const PIV = [17, -32.2]; // oś belki
  const L = 5; // pół belki
  const CORD = 7.6; // od końca belki do szalki
  const PAN = [PIV[0] - L, PIV[1] + CORD]; // bliższa szalka przy belce w poziomie
  const SLOT = [[-1.15, -0.2], [0.05, -0.38], [1.15, -0.16], [-0.3, -0.62]]; // miejsca monet na szalce
  const POUCH_T = [10.6, -19.2]; // szyjka sakwy leżącej na ladzie
  const SACK = [7.5, 2.1]; // dno worka, bliżej widza niż stopy, żeby nie zasłaniał nóg
  const TIP = 2.4; // od nadgarstka do opuszków
  const HOLD = 1.9; // od nadgarstka do środka chwytu

  const rad = (d) => (d * Math.PI) / 180;
  const dir = (a) => [-Math.sin(rad(a)), Math.cos(rad(a))];
  const rnd = (v) => Math.round(v * 100) / 100;
  const mix = (a, b, f) => a + (b - a) * f;
  const clamp01 = (f) => Math.max(0, Math.min(1, f));
  const smooth = (f) => { const x = clamp01(f); return x * x * (3 - 2 * x); };
  const EASE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f };
  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const wristFor = (tip, a, r = TIP) => { const d = dir(a); return [rnd(tip[0] - d[0] * r), rnd(tip[1] - d[1] * r)]; };
  const atTip = (w, a, r = TIP) => { const d = dir(a); return [w[0] + d[0] * r, w[1] + d[1] * r]; };

  // Kąt belki: bez monet przeważają odważniki (bliższy koniec w górze), cztery monety wyrównują belkę.
  const TH0 = 15;
  const DROP = [5.2, 4.4, 3.4, 2]; // o ile schodzi belka po każdej monecie
  const panY = (n) => {
    let th = TH0;
    for (let i = 0; i < n; i++) th -= DROP[i];
    return PAN[1] - L * Math.sin(rad(th));
  };
  const slotAt = (i, n) => [PAN[0] + SLOT[i][0], panY(n) + SLOT[i][1]];

  // ---------- rozkład czasu ----------
  const T0 = 3.1; // pierwsza moneta
  const CYC = 0.9; // jedna moneta: bierze, przenosi, kładzie, wraca
  const tPick = (i) => T0 + i * CYC + 0.1;
  const tLay = (i) => T0 + i * CYC + 0.62;
  const tOff = (i) => 9.35 + (3 - i) * 0.11; // zgarnięcie: palce ciągną monety od dalszego brzegu ku sakwie
  const TAPS = [6.98, 7.3, 7.62, 7.94];

  const REST = {
    hip: [0.4, -19.6], lean: 5, head: 8, footN: [3.4, 0], footF: [-2.6, 0], footFa: 0,
    handN: [1.2, -19.1], handF: [3.4, -18.9], handNa: 2, handFa: -6, pg: 0, tg: 0,
  };
  const FAR_A = -68; // dalsza dłoń z garścią
  const FAR_W = [6.7, -23.1];
  const PILE = lerpV(atTip(FAR_W, FAR_A, 2), [0, -0.25], 0).map((v, i) => v + [0, -0.25][i]);
  const PICK_A = -78;
  const PICK_W = wristFor([PILE[0] - 0.1, PILE[1] - 0.2], PICK_A);
  // Dłoń kładąca monetę leży prawie w linii przedramienia, które idzie skosem w górę ku szalce (przy -62° nadgarstek
  // opadał o 65-76°). wristFor() liczy nadgarstek od opuszków, więc moneta trafia w to samo miejsce szalki.
  const LAY_A = -82;
  const hipWork = [1.05, -19.2];

  const POSES = [
    { t: 0, ...REST },
    // przestępuje bliżej: ciężar na przednią nogę, tylna z pięty na palce i dostawiona
    { t: 0.3, hip: [0.6, -19.6], lean: 6, head: 14 },
    { t: 0.58, footF: [-2.1, -1.25], footFa: 15 },
    { t: 0.86, footF: [-1.3, 0], footFa: 0, hip: [1, -19.5], e: 's' },
    // schyla się do worka: dalsza dłoń do środka, bliższa wspiera się na udzie
    { t: 1.55, hip: [0, -16.5], lean: 36, head: 14, handF: [7, -14.4], handFa: -12, handN: [4.5, -15.9], handNa: -24 },
    { t: 1.75, handF: [7.3, -14], handFa: -4 },
    { t: 1.95, handF: [6.85, -13.9], handFa: -18 },
    { t: 2.15, handF: [7.15, -14.2], handFa: -10 },
    // prostuje się z garścią i podnosi ją przed pierś
    { t: 2.9, hip: hipWork, lean: 15, head: 20, handF: FAR_W, handFa: FAR_A, handN: PICK_W, handNa: PICK_A },
  ];
  // Cztery monety po jednej. Ciało idzie lekko za ręką, głowa przenosi wzrok z garści na szalkę.
  for (let i = 0; i < 4; i++) {
    const a = T0 + i * CYC;
    const tip = slotAt(i, i);
    const w = wristFor(tip, LAY_A);
    const hover = [w[0] - 0.2, w[1] - 1.15];
    POSES.push(
      { t: a, handN: PICK_W, handNa: PICK_A, hip: hipWork, lean: 15, head: 20 },
      { t: a + 0.16, handN: [PICK_W[0], PICK_W[1] - 0.35], handNa: PICK_A + 4 },
      { t: a + 0.48, handN: hover, handNa: LAY_A, hip: [hipWork[0] + 0.25, hipWork[1] - 0.05], lean: 18, head: 13 },
      { t: a + 0.62, handN: w, handNa: LAY_A - 3, e: 'in' },
      { t: a + 0.74, handN: [w[0] - 0.25, w[1] - 1], handNa: LAY_A + 6, head: 14, e: 'out' },
    );
  }
  // Dalsza dłoń opada, ciężar wraca na obie nogi; przelicza opuszkami cztery monety, każdą przydaje skinieniem głowy.
  POSES.push(
    { t: T0 + 4 * CYC + 0.02, handF: [5.8, -20.8], handFa: -30, hip: [0.7, -19.3], lean: 16, head: 15 },
  );
  TAPS.forEach((t, i) => {
    const tip = slotAt(i, 4);
    const a = LAY_A + 8;
    const w = wristFor(tip, a);
    POSES.push(
      { t: t - 0.17, handN: [w[0], w[1] - 0.95], handNa: a + 8, head: 14 },
      { t, handN: w, handNa: a, head: 17, e: 'in' },
    );
  });
  // Dalsza dłoń sięga po sakwę i podnosi ją pod brzeg szalki.
  const POUCH_A = -52;
  const grabW = wristFor(POUCH_T, POUCH_A, HOLD);
  // Pod szalką przedramię jest prawie poziome, więc dłoń z sakwą też (przy POUCH_A nadgarstek był zgięty o 72°).
  // Sakwa wisi na punkcie chwytu i ma własny obrót, więc jej miejsce przy brzegu szalki się nie zmienia.
  const PAN_A = -98;
  const atPanW = wristFor([PAN[0] - 3, PAN[1] - 0.2], PAN_A, HOLD);
  const sweepA = wristFor([PAN[0] + 1.8, PAN[1] - 0.3], -74);
  const sweepB = wristFor([PAN[0] - 2.8, PAN[1] - 0.8], -66);
  const bellyW = [6.2, -23.2]; // sakwa przed brzuchem, wiązanie
  const neckAt = atTip(bellyW, -38, HOLD);
  const knot = (dx, dy) => wristFor([neckAt[0] + dx, neckAt[1] + dy], -50);
  POSES.push(
    { t: 8.1, handN: [TAPS.length ? sweepA[0] - 1 : 0, sweepA[1] - 1.1], handNa: -60, head: 15 },
    { t: 8.5, handF: grabW, handFa: POUCH_A, lean: 21, hip: [1.1, -19.2], head: 22 },
    { t: 8.68, pg: 1, e: 'l' },
    { t: 9.15, handF: atPanW, handFa: PAN_A, handN: sweepA, handNa: -74, lean: 17, hip: [0.9, -19.3], head: 13 },
    { t: 9.3 },
    { t: 9.95, handN: sweepB, handNa: -66, head: 15, lean: 19, e: 'in' },
    { t: 10.1, handN: [sweepB[0] - 0.3, sweepB[1] - 0.5], handNa: -72 },
    // Sakwa wraca przed brzuch; bliższa dłoń chwyta rzemień, owija szyjkę i ściąga szarpnięciem.
    { t: 10.6, handF: bellyW, handFa: -38, handN: knot(0.5, -0.4), handNa: -50, tg: 1, lean: 13, head: 24, hip: [0.7, -19.5] },
    { t: 10.8, handN: knot(1, 0.2), e: 'l' },
    { t: 11, handN: knot(-0.6, 0.35), e: 'l' },
    { t: 11.2, handN: knot(0.5, -0.5), e: 'l' },
    { t: 11.4, handN: knot(1.05, 0.15), e: 'l' },
    { t: 11.72, handN: wristFor([neckAt[0] + 3.3, neckAt[1] - 1.5], -80), handNa: -80, handF: [bellyW[0] - 0.5, bellyW[1] + 0.65], lean: 11, head: 20, e: 'out' },
    { t: 11.88, tg: 0, e: 'l' },
    // Odkłada sakwę na ladę, puszcza i opuszcza ręce.
    { t: 12.42, handF: grabW, handFa: POUCH_A, handN: [2.6, -20.4], handNa: -14, lean: 20, hip: [1.1, -19.2], head: 22 },
    { t: 12.5, pg: 0, e: 'l' },
    // Przestępuje z powrotem: ciężar do przodu, tylna noga na palce i na swoje miejsce, prostuje się.
    { t: 12.82, hip: [0.6, -19.65], lean: 7, head: 5, handF: [4.2, -19.2], handFa: -14, handN: REST.handN, handNa: REST.handNa },
    { t: 13.02, footF: [-2, -1.25], footFa: 15 },
    { t: 13.3, footF: REST.footF, footFa: 0, hip: [0.9, -19.6], head: 7, handF: REST.handF, handFa: REST.handFa },
    { t: DUR, ...REST },
  );

  // Uzupełnia pominięte pola wartością poprzedniego ujęcia.
  const filled = [];
  POSES.sort((a, b) => a.t - b.t).forEach((p, i) => {
    const prev = i ? filled[i - 1] : {};
    filled.push({ ...prev, ...p, e: p.e || 's' });
  });
  function poseAt(t) {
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
  }

  // Belka: krok przy każdej monecie, zgarnięcie cofa kroki, a każde dotknięcie szalki zostawia gasnące drganie.
  const ring = (t, t0, amp) => {
    const s = t - t0;
    return s < 0 ? 0 : amp * Math.exp(-s / 0.26) * Math.sin((s * 2 * Math.PI) / 0.62);
  };
  function beamAt(t) {
    let th = TH0;
    for (let i = 0; i < 4; i++) {
      th -= DROP[i] * smooth((t - tLay(i)) / 0.16);
      th += DROP[i] * smooth((t - tOff(i) - 0.05) / 0.2);
      th -= ring(t, tLay(i), 3.4);
      th += ring(t, tOff(i), 1.6);
    }
    TAPS.forEach((tt) => { th -= ring(t, tt, 0.9); });
    return th;
  }
  // Szalka wisi na końcu belki pionowo i po dotknięciu lekko się wahnie.
  const swing = (t) => {
    let s = 0;
    for (let i = 0; i < 4; i++) s += ring(t, tLay(i), 2.2);
    TAPS.forEach((tt) => { s += ring(t, tt, 0.7); });
    return s;
  };
  const endAt = (th, side) => [PIV[0] + side * L * Math.cos(rad(th)), PIV[1] + side * L * Math.sin(rad(th))];
  const onPan = (th, sw, [u, v]) => {
    const e = endAt(th, -1);
    const c = Math.cos(rad(sw));
    const s = Math.sin(rad(sw));
    const y = CORD + v;
    return [e[0] + u * c - y * s, e[1] + u * s + y * c];
  };

  // Moneta: w sakwie (ukryta), w garści, w palcach, na szalce, zgarnięta. Zwraca [x, y, skala, kąt].
  const COIN_F = [[-0.28, 0.06], [0.34, -0.1], [0.02, -0.34], [0.46, 0.16]];
  function coinAt(i, t, p, th, sw) {
    const nTip = atTip(p.handN, p.handNa);
    const fTip = atTip(p.handF, p.handFa, 2);
    const seat = onPan(th, sw, SLOT[i]);
    if (t < 2.5 || t >= tOff(i) + 0.42) return [fTip[0], fTip[1], 0, 0];
    if (t < tPick(i)) return [fTip[0] + COIN_F[i][0], fTip[1] + COIN_F[i][1] - 0.25, 1, -12];
    if (t < tLay(i)) return [nTip[0], nTip[1], 1, -10];
    if (t < tOff(i)) return [seat[0], seat[1], 1, 0];
    // zgarnięcie: moneta sunie ku brzegowi szalki i wpada do sakwy
    const f = smooth((t - tOff(i)) / 0.42);
    const pf = atTip(p.handF, p.handFa, HOLD);
    return [mix(seat[0], pf[0], f), mix(seat[1], pf[1], f) - Math.sin(f * Math.PI) * 0.35, f > 0.8 ? mix(1, 0.2, (f - 0.8) / 0.2) : 1, 0];
  }

  const keys = [];
  const anims = { beam: {}, panN: {}, panF: {}, pouch: {}, thong: {}, glint: {}, coin0: {}, coin1: {}, coin2: {}, coin3: {} };
  const times = new Set(POSES.map((p) => rnd(p.t)));
  const n = Math.round(DUR / STEP);
  for (let i = 0; i <= n; i++) times.add(rnd(i * STEP));
  for (const t of [...times].sort((a, b) => a - b)) {
    const p = poseAt(t);
    keys.push({
      t,
      ease: 'linear',
      hip: p.hip.map(rnd),
      lean: rnd(p.lean),
      head: rnd(p.head),
      handN: p.handN.map(rnd),
      handF: p.handF.map(rnd),
      handNa: rnd(p.handNa),
      handFa: rnd(p.handFa),
      footN: p.footN.map(rnd),
      footF: p.footF.map(rnd),
      footFa: rnd(p.footFa),
    });
    const pct = `${rnd((t / DUR) * 100)}%`;
    const th = beamAt(t);
    const sw = swing(t);
    anims.beam[pct] = `translate(${PIV[0]}px,${PIV[1]}px) rotate(${rnd(th)}deg)`;
    const eN = endAt(th, -1);
    const eF = endAt(th, 1);
    anims.panN[pct] = `translate(${rnd(eN[0])}px,${rnd(eN[1])}px) rotate(${rnd(sw)}deg)`;
    anims.panF[pct] = `translate(${rnd(eF[0])}px,${rnd(eF[1])}px) rotate(${rnd(-sw * 0.5)}deg)`;
    for (let c = 0; c < 4; c++) {
      const [x, y, s, a] = coinAt(c, t, p, th, sw);
      anims[`coin${c}`][pct] = `translate(${rnd(x)}px,${rnd(y)}px) rotate(${a}deg) scale(${rnd(s)})`;
    }
    // Sakwa: leży na ladzie albo idzie za dłonią (przełączenie pg przy nieruchomej dłoni).
    const pf = atTip(p.handF, p.handFa, HOLD);
    const po = lerpV(POUCH_T, pf, smooth(p.pg));
    anims.pouch[pct] = `translate(${rnd(po[0])}px,${rnd(po[1])}px) rotate(${rnd(mix(0, 16, smooth(p.pg)))}deg)`;
    // Rzemień: od szyjki sakwy do palców, krótszy po ściągnięciu.
    const nTip = atTip(p.handN, p.handNa);
    const dx = nTip[0] - pf[0];
    const dy = nTip[1] - pf[1];
    anims.thong[pct] = `translate(${rnd(pf[0])}px,${rnd(pf[1])}px) rotate(${rnd((Math.atan2(dy, dx) * 180) / Math.PI)}deg) scale(${rnd(p.tg > 0.5 ? Math.hypot(dx, dy) : 0)},1)`;
    // Błysk monety w chwili położenia.
    let gx = PAN[0];
    let gy = PAN[1];
    let gs = 0;
    for (let c = 0; c < 4; c++) {
      const s = (t - tLay(c)) / 0.34;
      if (s >= 0 && s <= 1) {
        const at = onPan(th, sw, SLOT[c]);
        gx = at[0] + 0.2;
        gy = at[1] - 0.25;
        gs = Math.sin(s * Math.PI);
      }
    }
    anims.glint[pct] = `translate(${rnd(gx)}px,${rnd(gy)}px) scale(${rnd(gs)})`;
  }

  // ---------- rekwizyty ----------
  const late = (s) => `<g class="tr-late">${s}</g>`;
  const pt = (p) => `${p[0]},${p[1]}`;
  // Lada w rzucie mapy (krawędzie po osiach siatki), więc pasuje do budynków w obu kierunkach patrzenia.
  const TA = [9.2, -15.2];
  const TB = [17.2, -19.2];
  const TC = [22.6, -16.5];
  const TD = [14.6, -12.5];
  const TH = 15.9; // wysokość nóg
  const TK = 0.75; // grubość blatu
  const leg = (c, tone) => `<path d="M${c[0] - 0.42},${c[1] + 0.4} L${c[0] + 0.42},${c[1] + 0.4} L${c[0] + 0.34},${c[1] + TH} L${c[0] - 0.34},${c[1] + TH} Z" fill="${tone}" stroke="#3f2812" stroke-width=".14"/>`;
  const inset = (a, b, f) => lerpV(a, b, f);
  const LA = inset(TA, TC, 0.09);
  const LB = inset(TB, TD, 0.09);
  const LC = inset(TC, TA, 0.09);
  const LD = inset(TD, TB, 0.09);
  const plank = (f) => `M${pt(inset(TA, TD, f))} L${pt(inset(TB, TC, f))}`;
  const STAND = '<ellipse cx="16.2" cy="0.3" rx="10.2" ry="3.6" fill="rgba(34,22,10,.24)"/>'
    + `<path d="M${pt([LA[0], LA[1] + TH * 0.72])} L${pt([LD[0], LD[1] + TH * 0.72])} L${pt([LC[0], LC[1] + TH * 0.72])}" fill="none" stroke="#5e3f21" stroke-width=".42"/>`
    + leg(LB, '#54381c') + leg(LA, '#7a5730') + leg(LC, '#634423') + leg(LD, '#7f5b33')
    + `<path d="M${pt(TA)} L${pt(TD)} L${TD[0]},${TD[1] + TK} L${TA[0]},${TA[1] + TK} Z" fill="#7d5931" stroke="#3f2812" stroke-width=".14"/>`
    + `<path d="M${pt(TD)} L${pt(TC)} L${TC[0]},${TC[1] + TK} L${TD[0]},${TD[1] + TK} Z" fill="#664626" stroke="#3f2812" stroke-width=".14"/>`
    + `<path d="M${pt(TA)} L${pt(TB)} L${pt(TC)} L${pt(TD)} Z" fill="#a67d4b" stroke="#4c3117" stroke-width=".16"/>`
    + `<path d="${plank(0.34)} ${plank(0.67)}" fill="none" stroke="#7d5931" stroke-width=".14"/>`
    + `<path d="M${pt(inset(TA, TD, 0.02))} L${pt(inset(TD, TC, 0.5))}" fill="none" stroke="rgba(255,236,200,.28)" stroke-width=".16"/>`
    // słupek wagi na okrągłej stopie, u góry widełki z osią belki
    + `<ellipse cx="${PIV[0]}" cy="-15.8" rx="2.1" ry=".9" fill="#7a5420"/><ellipse cx="${PIV[0]}" cy="-16.1" rx="1.9" ry=".78" fill="#b98a3c"/>`
    + `<ellipse cx="${PIV[0]}" cy="-16.5" rx=".82" ry=".34" fill="#8a6228"/>`
    + `<path d="M${PIV[0] - 0.3},-16.5 L${PIV[0] - 0.22},${PIV[1] - 0.7} L${PIV[0] + 0.22},${PIV[1] - 0.7} L${PIV[0] + 0.3},-16.5 Z" fill="#9a6d2a" stroke="#5e3f17" stroke-width=".12"/>`
    + `<path d="M${PIV[0] - 0.08},-16.5 L${PIV[0] - 0.05},${PIV[1] - 0.7}" fill="none" stroke="#ecc77d" stroke-width=".12"/>`
    + `<path d="M${PIV[0] - 0.75},${PIV[1] + 0.25} L${PIV[0] - 0.75},${PIV[1] - 0.8} Q${PIV[0]},${PIV[1] - 1.5} ${PIV[0] + 0.75},${PIV[1] - 0.8} L${PIV[0] + 0.75},${PIV[1] + 0.25}" fill="none" stroke="#7a5420" stroke-width=".32"/>`
    + `<circle cx="${PIV[0]}" cy="${PIV[1] - 1.45}" r=".38" fill="#c99a45" stroke="#5e3f17" stroke-width=".1"/>`
    // tył worka: otwór z monetami, w który wchodzi dłoń
    + `<g transform="translate(${SACK[0]},${SACK[1]}) scale(.86,1)"><ellipse cy="-13.15" rx="2.7" ry="1" fill="#2c1c0e"/><ellipse cy="-12.85" rx="2.2" ry=".7" fill="#8f979e"/>`
    + '<g fill="#d3d8dc" stroke="#646c74" stroke-width=".08"><ellipse cx="-1.1" cy="-12.95" rx=".52" ry=".28"/><ellipse cx="-.1" cy="-13.1" rx=".52" ry=".28"/><ellipse cx=".9" cy="-12.9" rx=".52" ry=".28"/><ellipse cx=".35" cy="-12.65" rx=".52" ry=".28"/><ellipse cx="-.65" cy="-12.6" rx=".52" ry=".28"/></g></g>';
  const SACK_D = 'M-3.5,-.2 C-4.5,-3.8 -4.2,-8.6 -2.75,-11.2 C-2.4,-11.9 -2.6,-12.6 -2.75,-13.2 Q0,-12.35 2.75,-13.2 C2.6,-12.6 2.4,-11.9 2.75,-11.2 C4.2,-8.6 4.5,-3.8 3.5,-.2 Q0,1.1 -3.5,-.2 Z';
  const SACK_F = `<g transform="translate(${SACK[0]},${SACK[1]}) scale(.86,1)"><ellipse cx=".3" cy=".2" rx="4.6" ry="1.5" fill="rgba(34,22,10,.26)"/>`
    + `<path d="${SACK_D}" fill="#7a5634" stroke="#3f2812" stroke-width=".16"/>`
    + '<path d="M1.6,-11.2 C3.4,-8.4 3.6,-3.8 2.9,-.1 Q3.3,-.2 3.5,-.2 C4.5,-3.8 4.2,-8.6 2.75,-11.2 Z" fill="rgba(40,22,8,.32)"/>'
    + '<path d="M-2.9,-9.8 C-3.7,-7.2 -3.7,-4 -3,-1.4" fill="none" stroke="rgba(255,226,186,.22)" stroke-width=".5" stroke-linecap="round"/>'
    + '<path d="M-1.6,-11 C-1.9,-9 -1.4,-7.2 -.4,-6 M1,-10.8 C.8,-9 1.4,-7.6 2,-6.6 M-2.2,-4.8 Q-.6,-3.6 1.4,-4.4" fill="none" stroke="#5a3d22" stroke-width=".16"/>'
    + '<path d="M-2.65,-11.25 Q0,-10.5 2.65,-11.25" fill="none" stroke="#3a2614" stroke-width=".34"/>'
    + '<path d="M-2.75,-13.2 Q0,-12.35 2.75,-13.2" fill="none" stroke="#9a744a" stroke-width=".22"/></g>';
  const BEAM = `<path d="M${-L},.16 L0,.36 L${L},.16 L${L},-.16 L0,-.36 L${-L},-.16 Z" fill="#a8792f" stroke="#5e3f17" stroke-width=".12"/>`
    + `<path d="M${-L + 0.2},-.1 L${L - 0.2},-.1" stroke="#ecc77d" stroke-width=".12"/>`
    + `<circle cx="${-L}" r=".3" fill="#c99a45" stroke="#5e3f17" stroke-width=".1"/><circle cx="${L}" r=".3" fill="#c99a45" stroke="#5e3f17" stroke-width=".1"/>`
    + '<path d="M-.42,-.1 L0,-1.3 L.42,-.1 Z" fill="#b98a3c" stroke="#5e3f17" stroke-width=".1"/><circle r=".42" fill="#d0a452" stroke="#5e3f17" stroke-width=".1"/>';
  const PAN_S = (load) => `<path d="M0,0 L-2.55,${CORD} M0,0 L2.55,${CORD} M0,0 L.2,${CORD - 0.5}" fill="none" stroke="#6e5a3a" stroke-width=".11"/>`
    + `<path d="M-2.75,${CORD} Q0,${CORD + 2.3} 2.75,${CORD} Z" fill="#8a6228" stroke="#4d3212" stroke-width=".12"/>`
    + `<path d="M-1.6,${CORD + 0.5} Q0,${CORD + 1.55} 1.2,${CORD + 0.7}" fill="none" stroke="#d9ad5e" stroke-width=".16"/>`
    + `<ellipse cy="${CORD}" rx="2.75" ry=".72" fill="#c1913f" stroke="#5e3f17" stroke-width=".12"/>`
    + `<ellipse cy="${CORD + 0.05}" rx="2.25" ry=".52" fill="#7f5a24"/>${load}`;
  // Odważniki z brązu: kwadratowe płytki z reliefem, jak na dużej wadze Mennicy.
  const WEIGHTS = `<rect x="-1.5" y="${CORD - 1.05}" width="1.5" height="1.15" fill="#b98a3c" stroke="#5e3f17" stroke-width=".1"/>`
    + `<path d="M-1.25,${CORD - 0.5} q.28,-.36 .5,0 q.2,.36 .5,0" fill="none" stroke="#5e3f17" stroke-width=".09"/>`
    + `<rect x=".1" y="${CORD - 0.7}" width="1.05" height=".85" fill="#c99a45" stroke="#5e3f17" stroke-width=".1"/>`;
  // Moneta srebrna: ciemny rant, jasny lico, biała plama połysku.
  const COIN = '<ellipse cy=".09" rx=".62" ry=".35" fill="#59626a"/><ellipse rx=".6" ry=".32" fill="#d9dee2"/><ellipse cx=".12" cy=".05" rx=".3" ry=".13" fill="#aeb6bd"/><ellipse cx="-.17" cy="-.09" rx=".24" ry=".09" fill="#fff"/>';
  const GLINT = '<path d="M0,-1 L.14,-.14 L1,0 L.14,.14 L0,1 L-.14,.14 L-1,0 L-.14,-.14 Z" fill="#fff"/><circle r=".2" fill="#fff"/>';
  // Sakwa: szyjka w 0,0, skóra ściągnięta rzemieniem, frędzle szyjki nad nim.
  const POUCH = '<path d="M-.62,-.1 C-1,.5 -2.05,1.2 -2.15,2.7 C-2.2,3.9 -1.1,4.25 0,4.25 C1.1,4.25 2.2,3.9 2.15,2.7 C2.05,1.2 1,.5 .62,-.1 Z" fill="#7a5230" stroke="#35200e" stroke-width=".14"/>'
    + '<path d="M.9,.9 C1.7,1.6 1.9,3 1.3,4 L2.1,3.3 C2.3,2.1 1.8,1.2 .9,.9 Z" fill="rgba(36,20,8,.38)"/>'
    + '<path d="M-1.5,1.6 C-1.8,2.4 -1.7,3 -1.3,3.5" fill="none" stroke="rgba(255,226,186,.3)" stroke-width=".3" stroke-linecap="round"/>'
    + '<path d="M-.7,-.1 L-.95,-.95 L-.3,-.55 L0,-1.05 L.35,-.55 L.95,-.95 L.7,-.1 Z" fill="#8a6038" stroke="#35200e" stroke-width=".12"/>'
    + '<path d="M-.72,0 Q0,.32 .72,0" fill="none" stroke="#2c1a0a" stroke-width=".3"/>';
  const THONG = '<rect x="0" y="-.085" width="1" height=".17" fill="#3a2614"/>';

  window.AtRig.clip('treasury', {
    act: 'treasury',
    dur: DUR,
    props: {
      stand: { at: [0, 0], z: 'propsB', svg: late(STAND) },
      panF: { at: [0, 0], z: 'propsB', svg: late(PAN_S(WEIGHTS)), anim: anims.panF },
      panN: { at: [0, 0], z: 'propsB', svg: late(PAN_S('')), anim: anims.panN },
      beam: { at: [0, 0], z: 'propsB', svg: late(BEAM), anim: anims.beam },
      sackF: { at: [0, 0], z: 'propsF', svg: late(SACK_F) },
      pouch: { at: [0, 0], z: 'propsF', svg: late(POUCH), anim: anims.pouch },
      thong: { at: [0, 0], z: 'propsF', svg: late(THONG), anim: anims.thong },
      coin0: { at: [0, 0], z: 'propsF', svg: late(COIN), anim: anims.coin0 },
      coin1: { at: [0, 0], z: 'propsF', svg: late(COIN), anim: anims.coin1 },
      coin2: { at: [0, 0], z: 'propsF', svg: late(COIN), anim: anims.coin2 },
      coin3: { at: [0, 0], z: 'propsF', svg: late(COIN), anim: anims.coin3 },
      glint: { at: [0, 0], z: 'propsF', svg: late(GLINT), anim: anims.glint },
    },
    keys,
  });

  // Praca rusza po chwili postoju, a lada wyłania się tuż przed nią: noszący w pętli stoi 1,4 s i przez ten czas tylko
  // odpoczywa w pozie z t = 0, bez migającej lady. Podgląd klatek (dev/rig.html) sam ustawia fazę, więc tam tego nie ma.
  if (/\/dev\/rig\.html$/.test(location.pathname) || document.getElementById('at-rig-treasury')) return;
  const css = document.createElement('style');
  css.id = 'at-rig-treasury';
  css.textContent = '@media (prefers-reduced-motion: no-preference){'
    + '.w.act-treasury .rig{--rig-d:2.2s!important}.w.act-treasury .rig[data-v="1"]{--rig-d:3.1s!important}'
    + '.w.act-treasury .rig[data-v="2"]{--rig-d:2.6s!important}.w.act-treasury .rig[data-v="3"]{--rig-d:3.6s!important}'
    + '.w.act-treasury .rig .rp{animation-fill-mode:backwards!important}'
    + '.w.act-treasury .tr-late{animation:tr-late .5s linear 1.75s backwards}'
    + '@keyframes tr-late{from{opacity:0}to{opacity:1}}}';
  document.head.append(css);
})();
