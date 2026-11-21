'use strict';
// Antyk, lalka: Pracownia malarza. Spartanin maluje na desce sztalugi (płaszczyzna ekranu, ta sama dla obu kierunków):
// w dalszej dłoni kotyle z barwnikiem, w bliższej pędzel. Macza pędzel, kładzie cztery długie pociągnięcia na lewej
// połowie deski (pracuje nadgarstek i przedramię, łokieć się unosi), raz jeszcze macza, cofa się o pół kroku (stopy
// unoszą się po kolei), ocenia: pędzel pionowo na wyciągniętej ręce jak miarka, głowa przechyla się na boki, wraca
// do sztalugi i poprawia detal krótkimi dotknięciami; na koniec macza i wraca do pozy z t = 0. Świeże ślady farby
// (klasa paint, barwę daje style.css) pojawiają się za czubkiem i znikają przy ostatnim maczaniu, gdy patrzy w kotyle.
// Deska w pikselach mapy (places/painter.js easel(): 24 × 19 px, lewa krawędź 9,76 px przed stopami, dół 19,64 px nad
// ziemią). Bohater (k 1,45) i pomocnik (k 1,25) mają osobne klipy z jednej funkcji build().
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip || !window.KISRig) return;
  const B = R.bones;
  const ik2 = window.KISRig.ik2;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mixV = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const angOf = (v) => Math.atan2(-v[0], v[1]) / RAD; // 0° = w dół (+y), dodatni ku −x — jak kości
  const EASE = { s: (f) => f * f * (3 - 2 * f), l: (f) => f, in: (f) => f * f, out: (f) => 1 - (1 - f) * (1 - f) };
  const G = B.grip;

  // ---------- pędzel i kotyle (props.js, z zapasowym rysunkiem) ----------
  const BR = R.props?.brush;
  const BRUSH = BR ? { src: 'brush', slot: 'toolN' } : { slot: 'toolN', svg: '<path d="M0,-1 L0,6.4" stroke="#7a5230" stroke-width=".5" stroke-linecap="round"/><path class="paint" d="M-.4,6.3 Q-.6,7 0,7.6 Q.6,7 .4,6.3 Z" fill="#a3241f"/>' };
  const BTIP = BR?.tip || [0, 7.6];
  const PT = R.props?.pot;
  const POT = PT ? { src: 'pot', slot: 'toolF' } : { slot: 'toolF', svg: '<g transform="translate(.4,1.2) rotate(90)"><path d="M-1.5,0 Q-1.55,1.35 -.72,1.95 L.72,1.95 Q1.55,1.35 1.5,0 Z" fill="#b5602f"/><ellipse class="paint" cx="0" cy=".04" rx="1.12" ry=".24" fill="#a3241f"/></g>' };
  const PMOUTH = PT?.mouth || [0.4, 1.2]; // wylot kotyle w układzie dłoni (od chwytu)
  const AF = -90; // kotyle stoi prosto, gdy palce dalszej dłoni patrzą w przód

  // Ślady farby na desce (px mapy: [ahead, up] początku, końca); długie pociągnięcia s1–s4 i dotknięcia d1–d3.
  const STROKES = [
    [[12.6, 31.4], [14.0, 26.6]],
    [[14.4, 32.0], [15.8, 27.2]],
    [[16.0, 31.0], [17.4, 26.4]],
    [[12.8, 25.4], [16.2, 24.8]],
  ];
  const DABS = [[14.2, 31.6], [15.4, 30.2], [16.2, 31.8], [13.6, 28.6], [15, 28.2], [16.4, 29.4], [14.6, 27.4]];

  function build(k, T) {
    const U = (p) => [p[0] / k - T.rx, -p[1] / k]; // px mapy → u lalki względem korzenia
    const HPB = add(G, BTIP); // czubek pędzla od nadgarstka
    const HIP = [T.hipX, -15.68];
    const FN = [1.9 + T.step, 0];
    const FF = [-1.8, 0];
    const POTG = T.pot; // chwyt kotyle przy piersi (u względem korzenia)
    const POTLOW = T.potLow; // kotyle niżej, przy pasie: maczanie
    const mouthOf = (g) => add(g, rotv(PMOUTH, AF));
    const P = [];
    const marks = [];
    let t = 0;
    const key = (o) => P.push({ t: r2(t), ...o });
    const A = T.aStroke; // kąt dłoni z pędzlem przy desce: pędzel w przód i w górę
    const base = { hip: HIP, lean: T.lean, footN: FN, footF: FF, footNa: 0, footFa: 0, gF: POTG, aF: AF, nod: 0 };

    // Maczanie: kotyle schodzi do pasa, pędzel z góry do wylotu, dwa zanurzenia, otarcie o brzeg.
    function dip(back) {
      const m = mouthOf(POTLOW);
      t += 0.32;
      key({ tip: add(m, [0.1, -1.2]), aN: T.aDip, freeN: 1, gF: POTLOW, look: m, lean: T.lean + 3, e: 's' });
      t += 0.16;
      key({ tip: add(m, [0, 0.5]), e: 'in' });
      t += 0.16;
      key({ tip: add(m, [0.15, -0.5]), e: 'out' });
      t += 0.14;
      key({ tip: add(m, [-0.1, 0.45]), e: 'in' });
      t += 0.16;
      key({ tip: add(m, [0.9, -0.3]), aN: T.aDip - 12, e: 's' }); // ociera o brzeg
      if (back) {
        t += 0.34;
        key({ tip: add(U(back), [-0.8, 0.4]), aN: A, freeN: 1, gF: POTG, look: U(back), lean: T.lean, e: 's' });
      }
    }
    // Długie pociągnięcie: dojście nad początek, prowadzenie nadgarstkiem (kąt dłoni −8° → +12°), oderwanie.
    function stroke([a, z], name, da = 0) {
      t += 0.22;
      key({ tip: U(a), aN: A - 8 + da, look: U(a), c: 1, e: 's' });
      t += 0.58;
      key({ tip: U(z), aN: A + 12 + da, look: U(z), c: 1, e: 's' });
      marks.push({ t: r2(t - 0.3), show: [name] });
      t += 0.14;
      key({ tip: add(U(z), [-0.5, 0.3]), aN: A + 4 + da, e: 'out' });
    }

    key({ ...base, tip: U(STROKES[0][0]), aN: A, look: U(STROKES[0][0]) });
    dip(STROKES[0][0]);
    stroke(STROKES[0], 's1');
    stroke(STROKES[1], 's2');
    dip(STROKES[2][0]);
    stroke(STROKES[2], 's3');
    stroke(STROKES[3], 's4', 26); // niski, poziomy: pędzel płasko
    // Pół kroku w tył: ciężar na tył, dalsza stopa, potem bliższa (pięty w górę w przejściu); pędzel opada do pasa.
    const HB = [HIP[0] - T.back, HIP[1] + 0.05];
    const FNB = [FN[0] - 2.6, 0];
    const FFB = [FF[0] - 2.0, 0];
    // kotyle cofa się razem z ciałem (inaczej dalsza ręka nie sięga)
    const POTB = add(POTG, [-T.back - 0.6, 0.6]);
    t += 0.3;
    key({ hip: [HIP[0] - 0.6, HIP[1]], lean: 4, tip: [9.9, -20.9], aN: -120, freeN: 1, gF: add(POTG, [-1.0, 0.3]), look: U([21.8, 29.1]), e: 's' });
    t += 0.28;
    key({ footF: [FF[0] - 1, -1], footFa: 20, e: 's' });
    t += 0.24;
    key({ footF: FFB, footFa: 0, hip: [HIP[0] - T.back * 0.6, HIP[1] + 0.05], e: 's' });
    t += 0.28;
    key({ footN: [FN[0] - 1.3, -1.1], footNa: 20, e: 's' });
    t += 0.26;
    key({ footN: FNB, footNa: 0, hip: HB, lean: -2, gF: POTB, e: 's' });
    // Ocena: pędzel pionowo na wyciągniętej ręce (miarka) ku środkowi deski, głowa przechyla się, kiwa.
    const centre = U([21.8, 29.1]);
    const shN = add(add(HB, B.torsoAt), rotv(B.shoulderN, -2));
    const dir = sub(centre, shN);
    const len = Math.hypot(dir[0], dir[1]);
    const sight = add(shN, [(dir[0] / len) * 9.4, (dir[1] / len) * 9.4]);
    t += 0.45;
    key({ tip: sight, hpN: G, aN: 182, freeN: 1, look: centre, e: 's' });
    t += 0.4;
    key({ nod: 8, e: 's' });
    t += 0.45;
    key({ nod: -5, tip: add(sight, [0, -0.2]), e: 's' });
    t += 0.4;
    key({ nod: 4, e: 's' });
    t += 0.3;
    key({ nod: 0, e: 's' });
    // Wraca: bliższa stopa, potem dalsza.
    t += 0.35;
    key({ tip: [9.9, -20.9], hpN: HPB, aN: -120, freeN: 1, hip: [HIP[0] - T.back * 0.6, HIP[1] + 0.05], lean: 3, e: 's' });
    t += 0.26;
    key({ footN: [FN[0] - 1.3, -1.1], footNa: 20, e: 's' });
    t += 0.26;
    key({ footN: FN, footNa: 0, e: 's' });
    t += 0.26;
    key({ footF: [FF[0] - 1, -1], footFa: 20, hip: [HIP[0] + 0.2, HIP[1]], e: 's' });
    t += 0.26;
    key({ footF: FF, footFa: 0, hip: HIP, lean: T.lean, gF: POTG, e: 's' });
    // Poprawki: krótkie dotknięcia samym nadgarstkiem.
    t += 0.3;
    key({ tip: add(U(DABS[0]), [-0.5, 0.2]), aN: A + 10, freeN: 1, look: U(DABS[0]), e: 's' });
    DABS.forEach((d, i) => {
      t += 0.1;
      key({ tip: U(d), aN: A + 14, look: U(d), c: 1, e: 'out' });
      if (i % 2 === 0 && i / 2 < 3) marks.push({ t: r2(t), show: [`d${i / 2 + 1}`] });
      t += 0.12;
      key({ tip: add(U(d), [-0.45, 0.25]), aN: A + 6, e: 'in' });
    });
    // Na koniec: macza (ślady schną — znikają, gdy patrzy w kotyle) i wraca do pozy z t = 0.
    dip(null);
    marks.push({ t: r2(t - 0.3), hide: ['s1', 's2', 's3', 's4', 'd1', 'd2', 'd3'] });
    t += 0.4;
    key({ tip: add(U(STROKES[0][0]), [-0.6, 0.4]), aN: A, freeN: 1, gF: POTG, look: U(STROKES[0][0]), lean: T.lean, e: 's' });
    t += 0.25;
    key({ ...base, tip: U(STROKES[0][0]), aN: A, look: U(STROKES[0][0]), e: 's' });
    return { P, marks, dur: r2(t) };
  }

  const STEP = 0.05;

  // Ujęcia → klucze lalki (ta sama funkcja co w archive.js): kanały wygładzone, dłonie przez IK z zadanym zgięciem
  // nadgarstka albo kątem bezwzględnym, głowa z punktu patrzenia.
  function compileKeys(P, k, T, dur) {
    // Pominięte pole trzyma wartość z poprzedniego ujęcia (przejście zaczyna się dopiero od ostatniego ujęcia przed zmianą).
    const ch = {};
    const cur = {};
    for (const p of P) {
      for (const [c, v] of Object.entries(p)) {
        if (c === 't' || c === 'e' || c === 'c' || /^(free|hp)[NF]$/.test(c)) continue;
        cur[c] = v;
      }
      for (const [c, v] of Object.entries(cur)) (ch[c] ||= []).push({ t: p.t, v, e: p.e || 's' });
    }
    const seg = (c, t) => {
      const L = ch[c];
      let i = 0;
      while (i < L.length - 1 && L[i + 1].t <= t) i++;
      const a = L[i];
      const b = L[i + 1];
      return b ? { a, b, f: EASE[b.e]((t - a.t) / Math.max(1e-6, b.t - a.t)) } : { a, b: a, f: 1 };
    };
    const at = (c, t) => {
      const { a, b, f } = seg(c, t);
      return Array.isArray(a.v) ? mixV(a.v, b.v, f) : a.v + (b.v - a.v) * f;
    };
    // Nadgarstek, przy którym punkt dłoni hp (od nadgarstka) trafia w cel p, a dłoń jest zgięta o r względem
    // przedramienia (iteracja: kąt przedramienia zależy od położenia nadgarstka).
    const wristFor = (sh, p, hp, r) => {
      let a = angOf(sub(p, sh)) + r;
      let w = sub(p, rotv(hp, a));
      for (let i = 0; i < 8; i++) {
        const s = ik2(sh, w, B.ua, B.fa, -1);
        a = s.th2 + r;
        w = sub(p, rotv(hp, a));
      }
      return { w, a };
    };
    const body = (t) => {
      const hip = at('hip', t);
      const lean = at('lean', t);
      const waist = add(hip, B.torsoAt);
      return { hip, lean, waist, shN: add(waist, rotv(B.shoulderN, lean)), shF: add(waist, rotv(B.shoulderF, lean)) };
    };
    // Tor dłoni: ujęcia z celem (tip/gF), punktem dłoni hp (od nadgarstka), zgięciem względem przedramienia (r) albo
    // kątem bezwzględnym (a). Odcinek kończący się ujęciem free (przejście między różnymi chwytami, np. od wiersza do
    // brody) prowadzi nadgarstek prosto między dokładnymi pozami ujęć, zamiast punktu narzędzia: przy obrocie dłoni
    // o 150° czubek po prostej rzucałby nadgarstkiem po łuku poza zasięg.
    const track = (c, rc, ac, hc, fc, hp0, r0) => {
      const L = [];
      let cur = { r: r0, a: null, hp: hp0 };
      for (const p of P) {
        if (p[rc] != null) cur = { ...cur, r: p[rc], a: null };
        if (p[ac] != null) cur = { ...cur, a: p[ac] };
        if (p[hc]) cur = { ...cur, hp: p[hc] };
        if (p[c]) cur.v = p[c];
        if (cur.v) L.push({ t: p.t, ...cur, free: !!p[fc], e: p.e || 's' });
      }
      return L;
    };
    const exact = (q, sh) => (q.a != null ? { w: sub(q.v, rotv(q.hp, q.a)), a: q.a } : wristFor(sh, q.v, q.hp, q.r));
    const handAt = (L, t, side) => {
      let i = 0;
      while (i < L.length - 1 && L[i + 1].t <= t) i++;
      const a = L[i];
      const b = L[i + 1] || a;
      const f = b === a ? 1 : EASE[b.e]((t - a.t) / Math.max(1e-6, b.t - a.t));
      const sh = body(t)[side];
      if (b.free || (a.a == null) !== (b.a == null) || a.hp !== b.hp) {
        const A = exact(a, body(a.t)[side]);
        const Z = exact(b, body(b.t)[side]);
        return { w: mixV(A.w, Z.w, f), a: A.a + (Z.a - A.a) * f };
      }
      const v = mixV(a.v, b.v, f);
      if (a.a != null) return exact({ v, hp: a.hp, a: a.a + (b.a - a.a) * f }, sh);
      return wristFor(sh, v, a.hp, a.r + (b.r - a.r) * f);
    };
    const TN = track('tip', 'rN', 'aN', 'hpN', 'freeN', T.hpN, T.rN);
    const TF = track('gF', 'rF', 'aF', 'hpF', 'freeF', T.hpF, T.rF);
    const times = new Set();
    for (let i = 0; i * STEP <= dur + 1e-9; i++) times.add(r2(i * STEP));
    for (const p of P) times.add(p.t);
    const out = [];
    for (const t of [...times].sort((x, y) => x - y)) {
      const { hip, lean, waist } = body(t);
      const n = handAt(TN, t, 'shN');
      const f = handAt(TF, t, 'shF');
      const neck = add(waist, rotv(B.neck, lean));
      const eye = add(neck, rotv([1.5, -1.6], lean));
      const g = angOf(sub(at('look', t), eye)) + 90; // 0 = patrzy prosto, dodatni = w dół
      const head = Math.max(-22, Math.min(34, 0.78 * g - lean)) + at('nod', t);
      out.push({
        t,
        root: [T.rx, 0],
        hip: hip.map(r2),
        lean: r2(lean),
        head: r2(head),
        handN: n.w.map(r2),
        handNa: r2(n.a),
        handF: f.w.map(r2),
        handFa: r2(f.a),
        footN: at('footN', t).map(r2),
        footF: at('footF', t).map(r2),
        footNa: r2(at('footNa', t)),
        footFa: r2(at('footFa', t)),
        ease: 'linear',
      });
    }
    return { keys: out, at };
  }

  // Ślad na desce w układzie lalki (bez korzenia), na warstwie za postacią; klasa paint — barwa pigmentu z kotyle.
  const Uw = (k, p) => [r2(p[0] / k), r2(-p[1] / k)];
  function strokeSvg(k, [a, z]) {
    const A = Uw(k, a);
    const Z = Uw(k, z);
    const m = [r2((A[0] + Z[0]) / 2 + 0.25), r2((A[1] + Z[1]) / 2)];
    return `<path class="paint" d="M${A[0]},${A[1]} Q${m[0]},${m[1]} ${Z[0]},${Z[1]}" fill="none" stroke="#a3241f" stroke-width="${r2(0.5 / k)}" stroke-linecap="round" opacity=".7"/>`;
  }
  const dabSvg = (k, d) => { const c = Uw(k, d); return `<ellipse class="paint" cx="${c[0]}" cy="${c[1]}" rx="${r2(0.45 / k)}" ry="${r2(0.55 / k)}" fill="#a3241f" opacity=".8"/>`; };

  // rx: przesunięcie korzenia (deska zaczyna się blisko), aStroke: kąt dłoni przy desce, aDip: przy maczaniu,
  // pot / potLow: chwyt kotyle przed brzuchem (pod przedramieniem z pędzlem, żeby go nie zasłaniało) i przy pasie, back: o ile miednica cofa się przy ocenie.
  const KINDS = [
    { name: 'painter', sel: '.w.hero.act-painter', k: 1.45, T: { rx: -1.0, hipX: 0.2, step: 0.3, lean: 6, aStroke: -112, aDip: -44, pot: [6.6, -17.2], potLow: [5.7, -16.1], back: 2.3, hpN: add(G, BTIP), hpF: G, rN: 0, rF: 0 } },
    { name: 'painter-helper', sel: '.w.peltast.act-painter', k: 1.25, T: { rx: -0.5, hipX: 0.2, step: 0.3, lean: 4, aStroke: -118, aDip: -44, pot: [6.6, -17.2], potLow: [5.7, -16.1], back: 2.3, hpN: add(G, BTIP), hpF: G, rN: 0, rF: 0 } },
  ];
  for (const { name, sel, k, T } of KINDS) {
    const b = build(k, T);
    const { keys } = compileKeys(b.P, k, T, b.dur);
    for (const m of b.marks) {
      let best = keys[0];
      for (const q of keys) if (Math.abs(q.t - m.t) < Math.abs(best.t - m.t)) best = q;
      if (m.show) best.show = [...(best.show || []), ...m.show];
      if (m.hide) best.hide = [...(best.hide || []), ...m.hide];
    }
    const props = { brush: BRUSH, pot: POT };
    STROKES.forEach((s, i) => { props[`s${i + 1}`] = { z: 'propsB', svg: strokeSvg(k, s) }; });
    for (let i = 0; i < 3; i++) props[`d${i + 1}`] = { z: 'propsB', svg: dabSvg(k, DABS[i * 2]) };
    // kontakty (metadane testów): czubek pędzla na desce w pociągnięciach i dotknięciach
    const contacts = b.P.filter((p) => p.c).map((p) => ({ t: p.t, hand: 'N', prop: 'brush', tip: BTIP, k, target: [r2((p.tip[0] + T.rx) * k), r2(-p.tip[1] * k)] }));
    R.clip(name, { act: 'painter', set: 'desk', selector: `${sel} .ak-rig:not(.ak-esc)`, dur: b.dur, props, keys: R.loco?.up ? R.loco.up(keys, 0.35) : keys, contacts }); // up: proste kolana
  }
})();
