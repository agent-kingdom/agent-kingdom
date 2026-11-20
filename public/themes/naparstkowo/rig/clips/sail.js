'use strict';
// Naparstkowo, lalka: rejs papierową łódeczką (act-sail, spec §C.9). Skrzat w gazetowej czapce (strój paperhat) siedzi
// w rufowej połowie łódki, kolana nad burtą, i wiosłuje drewnianym mieszadełkiem jak wiosłem kanadyjkowym, po bliższej
// stronie burty: dalsza dłoń na główce (górny chwyt), bliższa 7 u niżej na drzewcu. Trzy pociągnięcia o różnej
// długości (1,5 / 1,8 / 1,4 s): zachwyt z wychylenia, przeciąg z pleców (pióro na sztorc, piana przy drzewcu, zmarszczka
// rośnie), wyjęcie z obrotem pióra na płasko (krople z krawędzi), powrót w powietrzu nad wodą. Po trzecim wlecze
// mieszadełko za rufą jak ster i ślizga się, rozgląda się, po czym wbija pióro do kolejnego zachwytu (t = 0, poza czytelna
// także bez ruchu: pióro w wodzie, obie dłonie na drzewcu).
//
// Drzewce od bliższej dłoni w górę jest rekwizytem w dłoni (slot toolN, pod mitenką), więc pięść zawsze je obejmuje;
// dalsza dłoń ma cel na główce tego samego drzewca. Część poniżej pięści i pióro są w propsF, przed burtą przednią
// (wiosło jest po stronie widza), a ich klatki liczy ta sama geometria co klucze dłoni.
// Łódka pomocnika ma skalę 1,318 (rig.js BOAT_K), więc pomocnik siedzi głębiej w większej łódce i ma dłuższe mieszadełko;
// ręce ma te same, więc jego chwyty to chwyty projektanta przesunięte o różnicę siedzenia.
// Kołysanie łódki z wioślarzem daje rig.css (np-boat-rock).
(() => {
  const NR = window.NapRig;
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  const KR = window.KISRig;
  if (!NR || typeof NR.clip !== 'function' || !B || !D || !KR) return;

  // Bez ruchu (prefers-reduced-motion) rekwizyt nie ma klatek, więc stałby w (0,0). Dlatego rysunek dostaje na stałe
  // transformację z t = 0 (atrybut SVG), a każda klatka anim kończy się jej odwrotnością: w ruchu wynik jest ten sam.
  function still(props) {
    const fns = (tr) => [...tr.matchAll(/(\w+)\(([^)]*)\)/g)].map(([, f, a]) => [f, a.split(',').map((v) => parseFloat(v))]);
    for (const p of Object.values(props)) {
      if (!p.anim) continue;
      const t0 = p.anim['0%'] ?? Object.values(p.anim)[0];
      const list = fns(t0);
      const attr = list.map(([f, a]) => `${f}(${a.join(',')})`).join(' ');
      const inv = list.slice().reverse().map(([f, a]) => {
        if (f === 'translate') return `translate(${-a[0]}px,${-(a[1] || 0)}px)`;
        if (f === 'rotate') return `rotate(${-a[0]}deg)`;
        if (f === 'scale') return `scale(${1 / a[0]},${1 / (a[1] ?? a[0])})`;
        return '';
      }).join(' ');
      const body = p.svg;
      p.svg = typeof body === 'function' ? (c) => `<g transform="${attr}">${body(c)}</g>` : `<g transform="${attr}">${body}</g>`;
      p.anim = Object.fromEntries(Object.entries(p.anim).map(([q, v]) => [q, `${v} ${inv}`])); // nowy obiekt: klatki bywają wspólne
    }
    return props;
  }

  const RAD = Math.PI / 180;
  const rd = (v) => Math.round(v * 100) / 100;
  const mix = (a, b, f) => a + (b - a) * f;
  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const clamp01 = (f) => Math.max(0, Math.min(1, f));
  const smooth = (f) => { const x = clamp01(f); return x * x * (3 - 2 * x); };
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  // Kierunek drzewca od główki w dół: al > 0 — dolny koniec do przodu (+x), al < 0 — do tyłu.
  const dir = (al) => [Math.sin(al * RAD), Math.cos(al * RAD)];

  // ---------- mieszadełko (u projektanta; pomocnik: drzewce i pióro dłuższe) ----------
  const GAP = 7; // od główki (dalsza dłoń) do bliższej dłoni, wzdłuż drzewca
  const SW = 1.0; // szerokość drzewca
  const WOOD = '#e6cfa4';
  const WOOD_D = '#9c7a4a';
  const LASH = '#e8705a'; // koralowa nić owinięta przy piórze
  // Część w dłoni (układ chwytu: +x w górę drzewca): od pięści do główki z poprzeczką.
  const upper = () => {
    const sh = `M-1.2,${-SW / 2} L${GAP},${-SW / 2 + 0.05} L${GAP},${SW / 2 - 0.05} L-1.2,${SW / 2} Z`;
    const cap = `M${GAP - 0.25},-1.05 Q${GAP + 0.95},-1.15 ${GAP + 1.05},0 Q${GAP + 0.95},1.15 ${GAP - 0.25},1.05 Z`;
    return `${D.olP(`${sh} ${cap}`)}<path d="${sh}" fill="${WOOD}" stroke="${WOOD_D}" stroke-width=".26" stroke-linejoin="round"/>`
      + `<path d="M-1,-.12 L${GAP - 0.3},-.1" stroke="#fff6e2" stroke-width=".18" stroke-opacity=".8"/>`
      + `<path d="${cap}" fill="#d9bd8c" stroke="${WOOD_D}" stroke-width=".26" stroke-linejoin="round"/>`;
  };
  // Część poniżej pięści (układ: bliższa dłoń w 0,0, +x w dół drzewca), do nasady pióra w x = len.
  const lower = (len) => {
    const sh = `M1.15,${-SW / 2} L${rd(len)},${-SW / 2 - 0.04} L${rd(len)},${SW / 2 + 0.04} L1.15,${SW / 2} Z`;
    return `${D.olP(sh)}<path d="${sh}" fill="${WOOD}" stroke="${WOOD_D}" stroke-width=".26" stroke-linejoin="round"/>`
      + `<path d="M1.3,-.12 L${rd(len - 0.2)},-.12" stroke="#fff6e2" stroke-width=".18" stroke-opacity=".8"/>`;
  };
  // Pióro: zaokrąglona łopatka mieszadełka z nicią owiniętą przy nasadzie; nasada w 0,0, długość bl, szerokość bw.
  const blade = (bl, bw) => {
    const h = bw / 2;
    const d = `M-.3,${rd(-SW / 2)} C${rd(bl * 0.2)},${rd(-h)} ${rd(bl * 0.55)},${rd(-h)} ${rd(bl * 0.86)},${rd(-h * 0.92)} Q${rd(bl)},${rd(-h * 0.7)} ${rd(bl)},0`
      + ` Q${rd(bl)},${rd(h * 0.7)} ${rd(bl * 0.86)},${rd(h * 0.92)} C${rd(bl * 0.55)},${rd(h)} ${rd(bl * 0.2)},${rd(h)} -.3,${rd(SW / 2)} Z`;
    return `${D.olP(d)}<path d="${d}" fill="${WOOD}" stroke="${WOOD_D}" stroke-width=".28" stroke-linejoin="round"/>`
      + `<path d="M${rd(bl * 0.25)},${rd(-h * 0.45)} Q${rd(bl * 0.6)},${rd(-h * 0.6)} ${rd(bl * 0.9)},${rd(-h * 0.3)}" fill="none" stroke="#fff6e2" stroke-width=".3" stroke-opacity=".7" stroke-linecap="round"/>`
      + `<path d="M${rd(bl * 0.15)},${rd(h * 0.55)} Q${rd(bl * 0.6)},${rd(h * 0.75)} ${rd(bl * 0.92)},${rd(h * 0.3)}" fill="none" stroke="rgba(110,80,40,.35)" stroke-width=".3" stroke-linecap="round"/>`
      + `<path d="M-.2,${rd(-SW / 2 - 0.12)} L.25,${rd(SW / 2 + 0.12)} M.35,${rd(-SW / 2 - 0.14)} L.8,${rd(SW / 2 + 0.14)} M.9,${rd(-SW / 2 - 0.1)} L1.3,${rd(SW / 2 + 0.1)}" stroke="${LASH}" stroke-width=".32" stroke-linecap="round"/>`;
  };
  const FOAM = '<ellipse rx="3.4" ry=".72" fill="rgba(252,250,242,.55)"/><ellipse cx="-.6" cy=".1" rx="1.9" ry=".38" fill="#fffdf7" fill-opacity=".85"/>'
    + '<path d="M-3.2,.05 Q-2.4,-.5 -1.6,-.05 M1.2,-.05 Q2,-.55 2.8,-.05" fill="none" stroke="#fffdf7" stroke-width=".3" stroke-linecap="round"/>';
  const DROP = '<path d="M0,-.55 Q.42,.05 0,.36 Q-.42,.05 0,-.55 Z" fill="#cfe6ee" stroke="#7aa9bb" stroke-width=".14"/><circle cx="-.1" cy="-.02" r=".1" fill="#fff"/>';

  // ---------- pociągnięcie: stany wiosła w fazie u (główka F, kąt drzewca al, pochylenie, pióro f: 1 na sztorc) ----------
  // Liczby projektanta (u, stopy w 0,0); pióro sięga wody (y ≈ 2,5) w zachwycie i w przeciągu.
  const CATCH = { F: [5.6, -15.0], al: 30, lean: 24, f: 1 };
  const STROKE = [
    [0, CATCH],
    [0.1, { F: [4.6, -15.2], al: 25, lean: 22, f: 1 }], // pióro wchodzi, ciężar na drzewce
    [0.27, { F: [2.4, -14.4], al: 8, lean: 9, f: 1 }], // środek przeciągu: główka pod brodą, pióro pionowo
    [0.45, { F: [-2.4, -16.2], al: -10, lean: -5, f: 1 }], // koniec przeciągu przy biodrze
    [0.55, { F: [-2.6, -17.4], al: -16, lean: 0, f: 0.3 }], // wyjęcie: pióro na płasko
    [0.8, { F: [3.4, -16.8], al: 14, lean: 14, f: 0.3 }], // powrót w powietrzu nad wodą
  ];
  const EXIT_U = 0.55;
  const LIFT = { F: [0.4, -16.6], al: 6, lean: 6, f: 0.3 };
  // Ślizg: mieszadełko wleczone za rufą jak ster (dolny koniec do tyłu, pióro na płasko w wodzie), nie sterczy w przód.
  const REST = { F: [2.6, -15.8], al: -22, lean: 2, f: 0.3 };
  const STROKES = [1.5, 1.8, 1.4];
  const AMP = [1, 1.08, 0.94]; // pociągnięcia różnej siły, żeby pętla nie stukała jak metronom
  const GLIDE = 1.3;
  const DUR = rd(STROKES.reduce((s, v) => s + v, 0) + GLIDE);

  // Oś czasu stanów wiosła; stany między kluczami wygładzone (smooth), kąty i punkty liniowo w tym wygładzeniu.
  function timeline() {
    const T = [];
    let at = 0;
    STROKES.forEach((L, i) => {
      const last = i === STROKES.length - 1;
      for (const [u, s] of STROKE) {
        if (last && u > EXIT_U) continue;
        T.push({ t: at + u * L, ...s, lean: s.lean * (s.lean > 0 ? AMP[i] : 1), i, u });
      }
      at += L;
    });
    const tExit = at - STROKES[STROKES.length - 1] * (1 - EXIT_U);
    T.push({ t: tExit + 0.42, ...LIFT, i: 3 });
    T.push({ t: tExit + 0.72, ...REST, i: 3 });
    T.push({ t: DUR - 0.5, ...REST, i: 3 });
    T.push({ t: DUR, ...CATCH, i: 0, u: 0 });
    return T;
  }
  const TL = timeline();
  function stateAt(t) {
    let i = 0;
    while (i < TL.length - 2 && TL[i + 1].t <= t) i += 1;
    const a = TL[i];
    const b = TL[i + 1];
    const f = smooth((t - a.t) / Math.max(1e-6, b.t - a.t));
    return { F: lerpV(a.F, b.F, f), al: mix(a.al, b.al, f), lean: mix(a.lean, b.lean, f), f: mix(a.f, b.f, f) };
  }
  // Przeciąg (pióro w wodzie) i ślizg: do piany, zmarszczki i spojrzeń.
  function phaseAt(t) {
    let at = 0;
    for (let i = 0; i < STROKES.length; i++) {
      if (t < at + STROKES[i]) {
        const u = (t - at) / STROKES[i];
        if (i === STROKES.length - 1 && u > EXIT_U) return { glide: true, g: (t - (at + STROKES[i] * EXIT_U)) / (DUR - (at + STROKES[i] * EXIT_U)) };
        return { i, u };
      }
      at += STROKES[i];
    }
    return { glide: true, g: 1 };
  }

  // bk: skala łódki w jednostkach postaci (projektant 1, pomocnik 1,318).
  function build(bk) {
    const seat = [-4.0 * bk, -6.6 * bk];
    const shift = [seat[0] + 4.0, seat[1] + 6.6]; // chwyty pomocnika = chwyty projektanta + różnica siedzenia
    const water = 2.5 * bk;
    // główka → nasada pióra. Krócej niż pierwotnie (17,4): pióro ma się kończyć nad linią dna łódki, nie wystawać pod nią
    // (z boku widać tylko część nad wodą; dłuższe mieszadełko przebijało kadłub od spodu).
    const reach = bk === 1 ? 14.0 : 15.9;
    const BL = 5.0 * bk;
    const BW = 2.7 * bk;
    const feetN = [seat[0] + 7.4, seat[1] + 5.4]; // stopy na dnie za burtą, kolana w górę
    const feetF = [seat[0] + 6.3, seat[1] + 5.5];
    const hipaOf = (lean) => lean * 0.3; // siedzi: miednica idzie z plecami

    // Bark jak solve() w core/rig.js: pas = miednica + torsoAt obrócone o hipa, bark obrócony o hipa + lean.
    const shoulder = (hip, hipa, torso, side) => add(add(hip, rotv(B.torsoAt, hipa)), rotv(B[`shoulder${side}`], torso));
    const wristOf = (grip, a) => sub(grip, rotv(B.grip, a));

    const keys = [];
    const aLow = {};
    const aBlade = {};
    const aFoam = {};
    const aDrop = [{}, {}, {}];
    const STEP = 0.05;
    const n = Math.round(DUR / STEP);
    // Kropelki: spadają z końca pióra po wyjęciu (trzy, co 0,08 s), każda do wody w 0,32 s.
    const spawns = [];
    {
      let at = 0;
      STROKES.forEach((L) => { spawns.push(at + L * EXIT_U - 0.02); at += L; });
    }
    for (let k = 0; k <= n; k++) {
      const t = k === n ? DUR : rd(k * STEP);
      const s = stateAt(t === DUR ? 0 : t);
      const ph = phaseAt(t === DUR ? 0 : t);
      const lean = s.lean;
      const hipa = hipaOf(lean);
      const slide = ph.glide ? 0 : -0.3 * smooth(ph.u / 0.45) * (1 - smooth((ph.u - 0.55) / 0.4));
      const hip = [seat[0] + slide, seat[1]];
      const F = add(s.F, shift);
      const d = dir(s.al);
      const N = add(F, [d[0] * GAP, d[1] * GAP]);
      // Bliższa pięść: oś +x dłoni w górę drzewca, więc kąt dłoni −90 − al (mitenka w poprzek drzewca).
      const aN = -90 - s.al;
      const wN = wristOf(N, aN);
      // Dalsza dłoń na główce: nadgarstek prosto w linii przedramienia (trzy przybliżenia IK).
      const shF = shoulder(hip, hipa, lean, 'F');
      let aF = -60;
      for (let it = 0; it < 4; it++) aF = KR.ik2(shF, wristOf(F, aF), B.ua, B.fa, -1).th2;
      const wF = wristOf(F, aF);
      // Głowa trzyma kurs mimo pochylenia; w ślizgu rozgląda się na boki (±10°), w drugim powrocie zerka na żagiel.
      let head = -0.55 * lean + 5;
      if (ph.glide) head += 10 * Math.sin(smooth(clamp01((ph.g - 0.3) / 0.6)) * 2 * Math.PI) * -1;
      if (!ph.glide && ph.i === 1) head -= 9 * smooth(clamp01((ph.u - 0.55) / 0.12)) * smooth(clamp01((0.9 - ph.u) / 0.12));
      keys.push({
        t,
        ease: 'linear',
        hip: hip.map(rd),
        hipa: rd(hipa),
        lean: rd(lean - hipa),
        head: rd(head),
        handN: wN.map(rd),
        handNa: rd(aN),
        handF: wF.map(rd),
        handFa: rd(aF),
        footN: feetN.map(rd),
        footF: feetF.map(rd),
        footNa: -14,
        footFa: -10,
        kneeN: 1,
        kneeF: 1,
        cape: rd(-lean * 0.25),
        shadow: [rd(seat[0] + 2), 0.01, 0.01],
      });
      const pct = `${rd((t / DUR) * 100)}%`;
      const rot = rd(90 - s.al); // układ rekwizytu: +x w dół drzewca
      aLow[pct] = `translate(${rd(N[0])}px,${rd(N[1])}px) rotate(${rot}deg)`;
      aBlade[pct] = `translate(${rd(N[0])}px,${rd(N[1])}px) rotate(${rot}deg) translate(${rd(reach - GAP)}px,0px) scale(1,${rd(s.f)})`;
      // Piana tam, gdzie drzewce przecina wodę; rośnie w przeciągu (scaleX 0,9 → 1,15), znika przy wyjęciu.
      const cross = d[1] > 0.2 ? (water - F[1]) / d[1] : -1;
      const inWater = !ph.glide && cross > reach - 0.5 && cross < reach + BL ? 1 : 0;
      const pull = ph.glide ? 0 : smooth(clamp01(ph.u / 0.08)) * (1 - smooth(clamp01((ph.u - 0.44) / 0.1)));
      const fm = inWater * pull;
      const fx = cross > 0 ? F[0] + d[0] * cross : F[0];
      aFoam[pct] = `translate(${rd(fx)}px,${rd(water)}px) scale(${rd(Math.max(0.01, fm * (0.9 + 0.25 * clamp01(ph.u / 0.45))) * bk)},${rd(Math.max(0.01, fm) * bk)})`;
      for (let j = 0; j < 3; j++) {
        let p = null;
        for (const s0 of spawns) {
          const age = t - (s0 + j * 0.08);
          if (age >= 0 && age < 0.32) {
            const st = stateAt(s0 + j * 0.08);
            const tip = add(add(st.F, shift), [dir(st.al)[0] * (reach + BL * 0.92), dir(st.al)[1] * (reach + BL * 0.92)]);
            p = [tip[0] - 0.3 * j, tip[1] + 30 * age * age + 1.2 * age];
            p.push(age > 0.26 ? 1 - (age - 0.26) / 0.06 : 1);
          }
        }
        aDrop[j][pct] = p ? `translate(${rd(p[0])}px,${rd(p[1])}px) scale(${rd(Math.max(0.01, p[2]) * bk)})` : `translate(${rd(seat[0])}px,0px) scale(.01)`;
      }
    }
    const props = {
      paddle: { slot: 'toolN', svg: upper() },
      paddleLow: { z: 'propsF', svg: lower(reach - GAP + 0.3), anim: aLow },
      blade: { z: 'propsF', svg: blade(BL, BW), anim: aBlade },
      foam: { z: 'propsF', svg: FOAM, anim: aFoam },
      drop0: { z: 'propsF', svg: DROP, anim: aDrop[0] },
      drop1: { z: 'propsF', svg: DROP, anim: aDrop[1] },
      drop2: { z: 'propsF', svg: DROP, anim: aDrop[2] },
    };
    return { keys, props: still(props) };
  }

  const hero = build(1);
  const helper = build(Math.round((1.45 / 1.1) * 1000) / 1000);
  NR.clip('sail', { act: 'sail', dur: DUR, set: 'paperhat', keys: hero.keys, props: hero.props, selector: '.w.hero.act-sail .np-rig' });
  NR.clip('sail-pom', { act: 'sail', dur: DUR, set: 'paperhat', keys: helper.keys, props: helper.props, selector: '.w.peltast.act-sail .np-rig' });
})();
