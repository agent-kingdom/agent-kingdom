'use strict';
// Naparstkowo: ruch palankinu dostojnika (status royal; rysunek i etapy postoju data-park: rig/palanquin.js, spec §B.3).
// Klipy mają własne selektory (docs/RIG.md §Clips, selector); `.w.w` zostaje w selektorze, bo rdzeń podstawia w nim
// klasę hero albo peltast dla osobnego tempa marszu. act w klipach służy tylko podglądowi (dev/rig.html daje figurze
// klasę act-<act>). Układy: tragarz ma stopy w (0,0) swojej grupy (w palankinie skala BK 0,9, przy odstawionym 1 postaci),
// siedzący dostojnik — w (RIDER_X, 0) palankinu, stojący dostojnik i parasolnik — w (0,0) swoich grup.
//   pal-march-<c>, pal-carry-<c>  krok tragarza c (0–3) z drutem na barku; dłonie idą za kołysaniem drutów
//   pal-hold-<c>     postój z palankinem na barkach: przestępowanie, poprawianie chwytu, rozglądanie
//   pal-lower        przysiad i opuszczenie drutów na szpulki (sync, jednorazowo w etapie lower)
//   pal-ride, pal-dictate, pal-sleep   dostojnik na poduszce: w marszu, na postoju, w obozie
//   pal-stepout      wysiadka (sync, etap out): zsuwa się na brzeg poduszki i zeskakuje przed robotę
//   pal-direct       kieruje robotą ołówkiem-różdżką, kiwa głową co 3,2 s
//   pal-aide         parasolnik trzyma serwetkę nad dostojnikiem
//   pal-squat, pal-sit           odpoczywający c2 i c3 przy odstawionym palankinie
//   pal-nap-a, pal-nap-b         tragarze śpią przy palankinie w obozie
//   pal-palace(-alert)           kopia klipu palace (klęk z kartą) dla dostojnika przy Fotelu Klienta
(() => {
  const R = window.NapRig;
  const P = R?.PAL;
  const G = R?.gait;
  const B = window.NP_RIG_BONES;
  if (!R || !P || !G || !B) return;
  const { BK, NEEDLE, FAR, BEARERS, DROP, SEAT, SINK, AIDE_A } = P;
  const rd = G.rd;
  const rad = G.rad;
  const TAU = G.TAU;
  const NL = rd(NEEDLE / BK); // oś drutu w układzie tragarza (bliższy i dalszy tak samo: dalszy stoi o FAR[1] wyżej)

  // Nadgarstek, przy którym punkt chwytu dłoni (kąt a) trafia w punkt p (jak NpLoco.wristFor w walk.js).
  const wristFor = window.NpLoco?.wristFor || ((p, a) => {
    const [gx, gy] = B.grip;
    const c = Math.cos(rad(a));
    const s = Math.sin(rad(a));
    return [rd(p[0] - (gx * c - gy * s)), rd(p[1] - (gx * s + gy * c))];
  });
  const plant = window.NpLoco?.plant || ((k) => k);

  // ---------- selektory ----------
  const SCOPE_W = '.w.w';
  const GO = (act) => `${SCOPE_W}.act-${act} .np-pal:not([data-park="leave"])`;
  const STAY = `${SCOPE_W}:not(.act-walk,.act-carry,.act-sail)`;
  const LEAVE = `${SCOPE_W} .np-pal[data-park="leave"]`;
  const PARKED = `:is(${SCOPE_W}:not(.act-walk,.act-carry,.act-sail,.act-camp) .np-pal:is([data-park="out"],[data-park="set"]), ${LEAVE})`;
  const WORK = `:is(${SCOPE_W}:not(.act-walk,.act-carry,.act-sail,.act-camp,.act-palace) .np-pal[data-park="set"], ${LEAVE}:not([data-at="palace"]))`;
  const OUT = `${SCOPE_W}:not(.act-walk,.act-carry,.act-sail,.act-camp) .np-pal[data-park="out"]`;
  const CAMP = `${SCOPE_W}.act-camp .np-pal[data-park="set"]`;

  // ---------- tragarze: chwyt drutu ----------
  // Bliższa dłoń obejmuje drut przed barkiem, dalsza tuż za nią. Kąty dłoni: palce w górę i do przodu, pięść wokół drutu.
  const XN = 7.3;
  const XF = 5.6;
  const AN = -150;
  const AF = -162;
  const GRIP_Y = 0.25; // chwyt odrobinę pod osią drutu: pięść od spodu
  // Kołysanie drutów w marszu (rig/palanquin.js obraca je wokół środka): dwa wahnięcia na cykl kroku, ±1,2°.
  const SWAY = 1.2;
  const BOB = 0.4; // poduszka podskakuje z opóźnieniem 0,06 cyklu
  const theta = (phi) => SWAY * Math.sin(TAU * 2 * phi);
  const bob = (phi) => BOB * Math.sin(TAU * 2 * (phi - 0.06));
  // Punkt drutu nad dłonią tragarza b w ułamku Φ cyklu palankinu (dłoń w układzie tragarza).
  const onNeedle = (b, xL, phi = null) => {
    const ox = b.far ? FAR[0] : 0;
    const xp = b.x + xL * BK - ox; // odległość chwytu od osi obrotu drutu (pal)
    const dy = phi == null ? 0 : xp * Math.sin(rad(theta(phi)));
    return [xL, rd(NL + GRIP_Y + dy / BK)];
  };
  const grips = (b, phi = null, dN = [0, 0], dF = [0, 0]) => {
    const n = onNeedle(b, XN, phi);
    const f = onNeedle(b, XF, phi);
    return {
      handN: wristFor([n[0] + dN[0], n[1] + dN[1]], AN), handNa: AN,
      handF: wristFor([f[0] + dF[0], f[1] + dF[1]], AF), handFa: AF,
    };
  };

  // ---------- marsz i noszenie ----------
  // Tragarz truchta z ciężarem: krótki lot, kolana ugięte, tułów w przód, głowa trzyma poziom. Długość kroku dobrana
  // tak, żeby przy skali tragarza (k postaci × PAL × BK) stopa na ziemi stała w miejscu: T = stride·k / (prędkość·factor).
  const kOf = (k) => k * P.PAL * BK;
  const GAIT = {
    duty: 0.28, heelA: 8, toeA: 38, heelEnd: 0.05, heelOff: 0.13, lift: 2.0, cx: 0.45,
    hipX: 0.6, hipY: -9.85, bob: -0.3, sway: 0.1, turn: 0.15, tilt: 0.4, lean: 6, nod: 0.5, head: -1, headKeep: 0.85,
  };
  const STRIDE = { walk: 36, carry: 27 };
  const FAC = { walk: [G.M.factor.hero, G.M.factor.helper], carry: [G.M.factor.carry, G.M.factor.carry] };
  const TEMPO = {};
  for (const act of ['walk', 'carry']) {
    const stride = STRIDE[act];
    const durHero = rd(G.cycle(stride, FAC[act][0], kOf(G.K.hero)));
    const durHelper = rd(G.cycle(stride, FAC[act][1], kOf(G.K.helper)));
    TEMPO[act] = [durHero, durHelper];
    for (const b of BEARERS) {
      const c = {
        ...GAIT,
        stride,
        T: durHero,
        steps: 24,
        pose(ph) {
          return grips(b, ph - b.ph);
        },
      };
      // Dalsi tragarze idą o włos innym krokiem (mniejsze uniesienie), żeby czwórka nie wyglądała jak kopia.
      if (b.far) Object.assign(c, { lift: 1.8, nod: 0.35, head: 1 });
      const keys = plant(G.keys(c), c);
      R.clip(`pal-${act}-${b.c}`, { act, selector: `${GO(act)} .np-pal-c${b.c}`, gait: true, dur: durHero, durHero, durHelper, keys });
    }
  }
  // Kołysanie drutów i poduszki w tempie kroku (animacje w rig/palanquin.js: np-pal-ndl, np-pal-load).
  const frames = (f) => Array.from({ length: 17 }, (_, i) => `${rd((i / 16) * 100)}%{transform:${f(i / 16)}}`).join('');
  const tempo = document.createElement('style');
  tempo.id = 'np-pal-tempo';
  const S = R.SCOPE;
  tempo.textContent = `${S} .w.hero.act-walk .np-pal{--pal-t:calc(${TEMPO.walk[0]}s * var(--np-tm,1))}`
    + `${S} .w.peltast.act-walk .np-pal{--pal-t:calc(${TEMPO.walk[1]}s * var(--np-tm,1))}`
    + `${S} .w.hero.act-carry .np-pal{--pal-t:calc(${TEMPO.carry[0]}s * var(--np-tm,1))}`
    + `${S} .w.peltast.act-carry .np-pal{--pal-t:calc(${TEMPO.carry[1]}s * var(--np-tm,1))}`
    + `@keyframes np-pal-ndl{${frames((u) => `rotate(${rd(theta(u))}deg)`)}}`
    + `@keyframes np-pal-load{${frames((u) => `translateY(${rd(bob(u))}px) rotate(${rd(theta(u) * 0.6)}deg)`)}}`;
  document.head.append(tempo);

  // ---------- postój z palankinem na barkach (hold) ----------
  // Stoją na lekko ugiętych nogach, ciężar przechodzi z nogi na nogę; bliższa dłoń na chwilę puszcza drut i poprawia
  // chwyt (przy dalszej dłoni drut leży na barku), a głowa zerka na dostojnika i przed siebie. Każdy tragarz ma swoją
  // fazę (--pal-ph), więc czwórka nie rusza się równo.
  const HOLD_T = 4.8;
  for (const b of BEARERS) {
    const base = { hip: [0.4, -10.5], lean: 5, head: -2, footN: [3.1, 0], footF: [-2.2, 0], footNa: 0, footFa: 0, ...grips(b) };
    const front = b.x > 0;
    const look = front ? -14 : 9; // przedni zerka za siebie na dostojnika, tylny przed siebie
    R.clip(`pal-hold-${b.c}`, {
      act: 'forge',
      selector: `${STAY} .np-pal[data-park="hold"] .np-pal-c${b.c}`,
      dur: HOLD_T,
      keys: [
        { t: 0, ...base },
        { t: 0.8, hip: [0.9, -10.45], head: 1 },
        { t: 1.5, hip: [0.9, -10.45], head: look },
        { t: 2.1, ...grips(b, null, [0.6, -1.4]), handNa: AN + 25, ease: 'out' },
        { t: 2.5, ...grips(b), head: look * 0.5, ease: 'in' },
        { t: 3.2, hip: [-0.1, -10.5], head: -3 },
        { t: 3.7, footN: [3.1, -0.8], footNa: 12, ease: 'out' },
        { t: 4.05, footN: [3.5, 0], footNa: 0, ease: 'in' },
        { t: HOLD_T, ...base },
      ],
    });
  }

  // ---------- opuszczenie na szpulki (lower) ----------
  // Przysiad w SINK s razem z drutem (rig/palanquin.js: przejście .np-pal-body o DROP, ta sama krzywa inout), potem
  // tragarz zostaje w przysiadzie; druga połowa pętli wraca do startu tylko po to, żeby pętla się domykała (etap trwa
  // krócej). W obozie z przysiadu przechodzą w drzemkę (pal-nap-*).
  const DL = rd(DROP / BK);
  for (const b of BEARERS) {
    const up = { hip: [0.4, -10.5], lean: 5, head: -2, footN: [3.1, 0], footF: [-2.2, 0], footNa: 0, footFa: 0, ...grips(b) };
    const down = { hip: [-1.2, -6.1], lean: 24, head: -14, ...grips(b, null, [0, DL], [0, DL]) };
    R.clip(`pal-lower-${b.c}`, {
      act: 'forge',
      selector: `${STAY} .np-pal[data-park="lower"] .np-pal-c${b.c}`,
      sync: true,
      dur: 2.4,
      keys: [
        { t: 0, ...up },
        { t: SINK, ...down },
        { t: 1.5, ...down, hip: [-1.2, -6.2] },
        { t: 2.4, ...up },
      ],
    });
  }

  // ---------- dostojnik na poduszce ----------
  // Siedzi po turecku: miednica na wierzchu poduszki, kolana w przód, stopy podwinięte. Bliższa dłoń trzyma
  // ołówek-różdżkę (rig/palanquin.js: tylko u stojącego; siedzący gestykuluje gołą dłonią), dalsza leży na kolanie.
  const sit = (y) => ({ hip: [-0.6, rd(y - 1.35)], hipa: 0, lean: -3, head: 2, footN: [4.4, rd(y + 0.35)], footNa: -8, footF: [3.2, rd(y + 0.1)], footFa: -14, kneeN: 1, kneeF: 1, cape: -4 });
  const SIT = sit(SEAT);
  const lap = { handN: [6.0, rd(SEAT - 4.4)], handNa: -40, handF: [4.4, rd(SEAT - 4.8)], handFa: -30 };
  R.clip('pal-ride', {
    act: 'walk',
    selector: `${SCOPE_W}:is(.act-walk,.act-carry) .np-pal-rider`,
    dur: 12,
    keys: [
      { t: 0, ...SIT, ...lap },
      { t: 1.4, head: -6 }, // patrzy przed siebie, na drogę
      { t: 2.6, head: -4, lean: 0 },
      // „naprzód!”: wyciągnięta ręka wskazuje drogę, dwa akcenty dłonią
      { t: 3.4, handN: [9.6, rd(SEAT - 9.6)], handNa: -128, lean: 4, head: -8 },
      { t: 3.75, handN: [10.1, rd(SEAT - 8.7)], handNa: -118, ease: 'in' },
      { t: 4.05, handN: [9.6, rd(SEAT - 9.8)], handNa: -130, ease: 'out' },
      { t: 4.35, handN: [10.1, rd(SEAT - 8.8)], handNa: -118, ease: 'in' },
      { t: 4.7, handN: [9.6, rd(SEAT - 9.6)], handNa: -128, ease: 'out' },
      { t: 5.6, ...lap, lean: -3, head: 2 },
      // obraca się do tragarzy z tyłu: zerk przez ramię, dalsza dłoń na poduszce
      { t: 6.8, head: 22, lean: -9, handF: [-2.2, rd(SEAT - 3.4)], handFa: 10 },
      { t: 7.9, head: 24 },
      { t: 8.6, head: 2, lean: -3, ...lap },
      // wygładza fałdę peleryny na kolanie
      { t: 9.6, handN: [6.8, rd(SEAT - 4.4)], handNa: -70, head: 12 },
      { t: 10.2, handN: [8.0, rd(SEAT - 4.8)], handNa: -78 },
      { t: 10.8, handN: [6.8, rd(SEAT - 4.4)], handNa: -70 },
      { t: 12, ...SIT, ...lap },
    ],
  });
  R.clip('pal-dictate', {
    act: 'forge',
    selector: `${STAY} .np-pal .np-pal-rider`,
    dur: 9.6,
    keys: [
      { t: 0, ...SIT, ...lap, lean: 2, head: 6 },
      // wskazuje robotę przed palankinem i stuka w powietrze
      { t: 0.9, handN: [9.8, rd(SEAT - 6.6)], handNa: -96, lean: 6, head: 12 },
      { t: 1.3, handN: [10.1, rd(SEAT - 5.8)], handNa: -88, ease: 'in' },
      { t: 1.6, handN: [9.8, rd(SEAT - 6.8)], handNa: -98, ease: 'out' },
      { t: 1.9, handN: [10.1, rd(SEAT - 5.9)], handNa: -88, ease: 'in' },
      { t: 2.3, handN: [9.8, rd(SEAT - 6.6)], handNa: -96, ease: 'out' },
      { t: 3.3, ...lap, lean: 0, head: 4 },
      // kiwa głową z namysłem, dalsza dłoń podpiera brodę
      { t: 4.2, handF: [6.2, rd(SEAT - 11.4)], handFa: -168, head: 10 },
      { t: 4.8, head: 16 },
      { t: 5.3, head: 8 },
      { t: 5.8, head: 15 },
      { t: 6.6, ...lap, head: 4 },
      // otwarta dłoń: „tak, właśnie tak”
      { t: 7.4, handN: [8.4, rd(SEAT - 7.4)], handNa: -150, lean: 3, head: 0 },
      { t: 8.2, handN: [8.8, rd(SEAT - 7.8)], handNa: -158 },
      { t: 9.6, ...SIT, ...lap, lean: 2, head: 6 },
    ],
  });
  // Obóz: śpi na poduszce, przygarbiony, broda na piersi, oddech unosi ramiona.
  R.clip('pal-sleep', {
    act: 'camp',
    selector: `${CAMP} .np-pal-rider`,
    dur: 7.2,
    keys: [
      { t: 0, ...SIT, lean: 18, head: 26, handN: [5.4, rd(SEAT - 3.4)], handNa: -20, handF: [4.4, rd(SEAT - 3.7)], handFa: -10, cape: 4 },
      { t: 3.0, hip: [-0.6, rd(SEAT - 1.5)], lean: 15, head: 22, ease: 'inout' },
      { t: 7.2, hip: [-0.6, rd(SEAT - 1.35)], lean: 18, head: 26 },
    ],
  });

  // ---------- wysiadka (out) i kierowanie (set) ----------
  // Stojący dostojnik: grupa w BOSS = PARK + BOSS_OFF, skala BOSS_K. Siedzisko odstawionej poduszki w jego układzie:
  // środek wierzchu poduszki po opadnięciu (PARK + PAL·[RIDER_X, SEAT + DROP]) minus jego stopy, przez BOSS_K.
  const K = P.BOSS_K;
  const seatX = rd((P.PAL * P.RIDER_X - P.BOSS_OFF[0]) / K);
  const seatY = rd((P.PAL * (SEAT + DROP) - P.BOSS_OFF[1]) / K);
  const edgeX = rd((P.PAL * (P.CRX - 2.2) - P.BOSS_OFF[0]) / K);
  // Stoi, różdżka wskazuje robotę przed sobą w dół (kąt dłoni dodatni: różdżka w przód i w dół), dalsza dłoń za plecami.
  const STAND = { root: [0, 0], hip: [0.3, -10.75], hipa: 0, lean: 2, head: 4, footN: [1.8, 0], footF: [-1.9, 0], footNa: 0, footFa: 0, kneeN: 1, kneeF: 1, cape: 0 };
  const BEHIND = { handF: [-2.6, -13.4], handFa: 40 };
  const POINT = { handN: [8.4, -17.6], handNa: 18 };
  const POINT_B = { handN: [8.1, -16.6], handNa: 32 }; // akcent: różdżka dźga w dół
  const seatPose = { ...sit(0), root: [seatX, seatY], ...lap };
  seatPose.handN = [6.0, -4.4];
  seatPose.handF = [4.4, -4.8];
  R.clip('pal-stepout', {
    act: 'forge',
    selector: `${OUT} .np-pal-boss`,
    sync: true,
    dur: 3.2,
    keys: [
      { t: 0, ...seatPose },
      // przesuwa się na przedni brzeg poduszki, nogi spuszcza w dół
      { t: 0.42, root: [edgeX, seatY], hip: [-0.4, -1.4], lean: 2, footN: [3.2, 6.4], footNa: 30, footF: [2.0, 6.6], footFa: 28, kneeN: 1, kneeF: 1, handN: [3.4, -3.0], handNa: -10, handF: [2.4, -2.9], handFa: -5, head: 10 },
      // odpycha się dłońmi od poduszki
      { t: 0.6, root: [rd(edgeX + 1.6), rd(seatY - 0.8)], hip: [0.2, -2.6], lean: 10, footN: [3.6, 6.2], footF: [2.6, 6.4], handN: [1.2, -4.0], handNa: 10, handF: [0.4, -3.8], handFa: 10, head: 4 },
      // zeskok: ląduje w przysiadzie przed robotą, ręce w bok dla równowagi
      { t: 0.86, root: [0, 0], hip: [-0.2, -7.2], lean: 18, head: -6, footN: [2.0, 0], footNa: 0, footF: [-1.8, 0], footFa: 0, handN: [7.0, -15.6], handNa: -40, handF: [-4.6, -14.2], handFa: 30, cape: 10, ease: 'out' },
      // prostuje się, poprawia pelerynę, wskazuje
      { t: 1.15, hip: [0.2, -10.2], lean: 6, head: 0, cape: -3 },
      { t: 1.6, ...STAND, ...BEHIND, ...POINT },
      { t: 3.1, ...STAND, ...BEHIND, ...POINT },
      { t: 3.2, ...seatPose },
    ],
  });
  // Kierowanie: cztery takty po 3,2 s, w każdym skinienie głową. Wskazuje różdżką i dźga akcentami, stuka nią w dłoń,
  // wspiera się pod bok i spogląda w górę na serwetkę, unosi różdżkę „jeszcze raz, wyżej”.
  const nod = (t, base = 4) => [{ t, head: base + 9, ease: 'out' }, { t: rd(t + 0.35), head: base, ease: 'inout' }];
  R.clip('pal-direct', {
    act: 'forge',
    selector: `${WORK} .np-pal-boss`,
    dur: 12.8,
    keys: [
      { t: 0, ...STAND, ...BEHIND, ...POINT },
      { t: 0.7, ...POINT_B, ease: 'in' },
      { t: 0.95, ...POINT, ease: 'out' },
      { t: 1.25, ...POINT_B, ease: 'in' },
      { t: 1.5, ...POINT, ease: 'out' },
      ...nod(2.4),
      // stuka różdżką w dalszą dłoń przed brzuchem
      { t: 3.4, handN: [5.4, -16.6], handNa: 60, handF: [4.4, -14.6], handFa: -60, lean: 3, head: 2 },
      { t: 3.75, handN: [5.4, -15.9], handNa: 74, ease: 'in' },
      { t: 4.0, handN: [5.4, -16.8], handNa: 58, ease: 'out' },
      { t: 4.3, handN: [5.4, -15.9], handNa: 74, ease: 'in' },
      { t: 4.55, handN: [5.4, -16.8], handNa: 58, ease: 'out' },
      ...nod(5.6, 2),
      // pod bokiem: dalsza dłoń na biodrze, bliższa z różdżką opuszczona, zerka w górę na serwetkę
      { t: 6.6, handN: [4.4, -12.2], handNa: 40, handF: [1.0, -14.2], handFa: 150, lean: -2, head: -14, hip: [0.1, -10.8] },
      { t: 7.6, head: -16 },
      { t: 8.2, head: 2 },
      ...nod(8.8, 2),
      // unosi różdżkę wysoko w przód i kreśli nią mały łuk
      { t: 9.9, handN: [7.4, -26.4], handNa: -52, ...BEHIND, lean: 4, head: -6, hip: [0.4, -10.8] },
      { t: 10.4, handN: [8.4, -24.2], handNa: -30 },
      { t: 10.9, handN: [7.6, -26.2], handNa: -50 },
      ...nod(12.0, 4),
      { t: 12.8, ...STAND, ...BEHIND, ...POINT },
    ],
  });

  // Parasolnik: bliższa dłoń trzyma drzewce przed piersią w stałym kącie (rig/palanquin.js obraca serwetkę o −AIDE_A,
  // więc drzewce stoi pionowo); co jakiś czas podnosi parasol odrobinę wyżej, przekłada ciężar, ociera czoło dalszą dłonią.
  const HOLD_P = { handN: [6.2, -19.8], handNa: AIDE_A };
  const aideBase = { hip: [0.3, -10.75], lean: 1, head: 0, footN: [1.9, 0], footF: [-1.7, 0], footNa: 0, footFa: 0, ...HOLD_P, handF: [0.8, -12.3], handFa: -6, cape: 0 };
  R.clip('pal-aide', {
    act: 'forge',
    selector: `${PARKED} .np-pal-aide`,
    dur: 10.4,
    keys: [
      { t: 0, ...aideBase },
      { t: 1.6, head: -8, lean: 0 },
      { t: 2.6, hip: [0.7, -10.7], head: -5 },
      // dostojnik się przesunął: parasol wędruje odrobinę w przód i w górę
      { t: 3.6, handN: [6.9, -20.9], handNa: AIDE_A, head: -12, lean: 3 },
      { t: 4.8, handN: [6.9, -20.9], head: -10 },
      { t: 5.6, ...HOLD_P, head: -2, lean: 1 },
      // ociera czoło dalszą dłonią
      { t: 6.6, handF: [5.0, -27.2], handFa: -160, head: 6, hip: [0.2, -10.75] },
      { t: 7.0, handF: [3.6, -27.8], handFa: -172, head: 8 },
      { t: 7.4, handF: [5.0, -27.2], handFa: -160, head: 6 },
      { t: 8.4, handF: [0.8, -12.3], handFa: -6, head: 0 },
      { t: 9.4, footF: [-1.7, -0.7], footFa: 14, ease: 'out' },
      { t: 9.8, footF: [-1.7, 0], footFa: 0, ease: 'in' },
      { t: 10.4, ...aideBase },
    ],
  });

  // ---------- odpoczywający przy odstawionym palankinie ----------
  // c2 kuca za poduszką: przedramiona na kolanach, oddech, rozciera bark po noszeniu, podpiera brodę.
  const squat = { hip: [-1.6, -5.1], lean: 26, head: -6, footN: [2.6, 0], footF: [0.6, 0], footNa: 0, footFa: 0, handN: [5.2, -7.0], handNa: -100, handF: [5.3, -7.3], handFa: -94, cape: 0 };
  R.clip('pal-squat', {
    act: 'forge',
    selector: `${PARKED} .np-pal-c2`,
    dur: 11,
    keys: [
      { t: 0, ...squat },
      { t: 2.4, hip: [-1.6, -5.35], lean: 24, head: -12 },
      { t: 4.4, ...squat },
      // rozciera kark po noszeniu: dłoń przez przód nad bark i na kark
      { t: 4.95, handN: [7.0, -13.6], handNa: 150, lean: 24 },
      { t: 5.4, handN: [5.4, -18.0], handNa: 175, lean: 20, head: 12 },
      { t: 5.75, handN: [3.4, -18.2], handNa: 185 },
      { t: 6.1, handN: [4.6, -18.4], handNa: 178 },
      { t: 6.45, handN: [3.4, -18.2], handNa: 185, head: 16 },
      { t: 6.9, handN: [7.0, -13.6], handNa: 150, head: 4 },
      { t: 7.5, handN: [5.2, -7.0], handNa: -100, lean: 26, head: -6 },
      // broda na pięści
      { t: 8.4, handN: [5.6, -11.6], handNa: 175, lean: 30, head: -18 },
      { t: 9.8, handN: [5.6, -11.8], handNa: 176, head: -16 },
      { t: 11, ...squat },
    ],
  });
  // c3 siedzi na podłodze plecami o tylny bok poduszki, twarzą do kucającego c2 (face −1): nogi w przód, dłonie na udach,
  // wachluje się dłonią, podciąga nogę, przeciąga się.
  const sitG = { face: -1, hip: [0.2, -1.7], hipa: 0, lean: -8, head: 10, footN: [9.4, 0], footNa: -55, footF: [8.0, 0], footFa: -48, kneeN: 1, kneeF: 1, handN: [4.8, -4.6], handNa: -60, handF: [3.6, -4.4], handFa: -50, cape: 0 };
  R.clip('pal-sit', {
    act: 'forge',
    selector: `${PARKED} .np-pal-c3`,
    dur: 12,
    keys: [
      { t: 0, ...sitG },
      { t: 1.8, head: 2 },
      { t: 3, head: 14, lean: -10 },
      // wachluje się
      { t: 4.2, handN: [5.2, -11.2], handNa: -150, lean: -8, head: 4 },
      { t: 4.45, handN: [5.6, -10.2], handNa: -120, ease: 'linear' },
      { t: 4.7, handN: [5.2, -11.2], handNa: -150, ease: 'linear' },
      { t: 4.95, handN: [5.6, -10.2], handNa: -120, ease: 'linear' },
      { t: 5.2, handN: [5.2, -11.2], handNa: -150, ease: 'linear' },
      { t: 5.45, handN: [5.6, -10.2], handNa: -120, ease: 'linear' },
      { t: 5.7, handN: [5.2, -11.2], handNa: -150 },
      { t: 6.8, handN: [4.8, -4.6], handNa: -60, lean: -8, head: 10 },
      // podciąga dalszą nogę i przeciąga się
      { t: 8.2, footF: [5.4, 0], footFa: -10, head: -6, lean: -12 },
      { t: 9.8, footF: [5.4, 0], head: -8 },
      { t: 11, footF: [8.0, 0], footFa: -48, head: 10, lean: -8 },
      { t: 12, ...sitG },
    ],
  });

  // ---------- obóz: tragarze drzemią przy palankinie ----------
  // a: siedzi z kolanami pod brodą, ręce na kolanach, naparstek zsunięty na oczy; b: siedzi oparty na rękach z tyłu,
  // głowa odchylona. Faza z --pal-ph, oddech wolny.
  const napA = { hip: [-0.4, -1.8], lean: 34, head: 20, footN: [4.6, 0], footNa: 0, footF: [3.6, 0], footFa: 0, kneeN: 1, kneeF: 1, handN: [8.2, -4.9], handNa: -120, handF: [7.6, -5.1], handFa: -110, hat: [0.6, 1.4, 14], cape: 0 };
  const napB = { hip: [0.2, -1.7], lean: -12, head: -26, footN: [8.6, 0], footNa: -40, footF: [6.4, 0], footFa: -20, kneeN: 1, kneeF: 1, handN: [4.4, -4.3], handNa: -40, handF: [3.4, -4.1], handFa: -30, cape: 0 };
  R.clip('pal-nap-a', {
    act: 'camp',
    selector: `${CAMP} :is(.np-pal-c0,.np-pal-c3)`,
    dur: 6.4,
    keys: [
      { t: 0, ...napA },
      { t: 2.8, hip: [-0.4, -1.95], lean: 31, head: 17 },
      { t: 6.4, ...napA },
    ],
  });
  R.clip('pal-nap-b', {
    act: 'camp',
    selector: `${CAMP} :is(.np-pal-c1,.np-pal-c2)`,
    dur: 7.0,
    keys: [
      { t: 0, ...napB },
      { t: 3.1, hip: [0.2, -1.9], lean: -10, head: -22 },
      { t: 7.0, ...napB },
    ],
  });

  // ---------- Fotel Klienta ----------
  // Dostojnik klęczy sam w miejscu postaci: te same klucze i rekwizyty co klip palace (kopie po wczytaniu palace.js,
  // który manifest stawia przed tym plikiem). Bez klipu palace klęczy prosto z różdżką przy piersi.
  const PAL_SEL = `:is(${SCOPE_W}.act-palace .np-pal[data-park="set"], ${LEAVE}[data-at="palace"]) .np-pal-boss`;
  const pal = R.clips.get('palace');
  if (pal?.keys?.length) R.clip('pal-palace', { act: 'palace', dur: pal.dur, keys: pal.keys, props: pal.props, selector: PAL_SEL });
  else {
    const kneel = { root: [0, 0], hip: [-0.6, -6.6], lean: 6, head: -4, footN: [3.4, 0], footNa: 0, footF: [-4.6, -0.1], footFa: 70, kneeN: 1, kneeF: 1, handN: [5.2, -16.4], handNa: -60, handF: [4.4, -15.2], handFa: -70, cape: 6 };
    R.clip('pal-palace', {
      act: 'palace',
      selector: PAL_SEL,
      dur: 8,
      keys: [{ t: 0, ...kneel }, { t: 3, head: 4, lean: 8 }, { t: 5, head: -6 }, { t: 8, ...kneel }],
    });
  }
  const palA = R.clips.get('palace-alert');
  if (palA?.keys?.length) R.clip('pal-palace-alert', { act: 'palace', dur: palA.dur, keys: palA.keys, props: palA.props, selector: PAL_SEL.replace('.act-palace', '.act-palace.alert') });
})();
