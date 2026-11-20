'use strict';
// Naparstkowo: budowa, wariant 0 (spec §C.13): pomiar centymetrem na podłodze. Ten plik wystawia też wspólny zestaw
// window.NpSite dla czterech wariantów budowy (site-measure, site-pin, site-chalk, site-lever; manifest wczytuje je
// w tej kolejności). Rekwizyty są w klipie (bez kontaktu z miejscem), punkty w u, takie same dla projektanta i pomocnika.
//
// Jak liczymy (wzór: ateny/rig/clips/site-measure.js, wariant dźwigni): ujęcia (shots) z krzywą dojścia → próbka co
// 0,1 s → klucz z celami dłoni i stóp + przekształcenia rekwizytów z tych samych liczb. Dłoń trzyma narzędzie dokładnie,
// bo nadgarstek liczymy wstecz z punktu, w którym ma być grot (wristAt), a rekwizyty łączące dłonie (taśma) z chwytów.
//
// Zasięg skrzata jest krótki (ręka 8,75 u, bark stojąc na −21), więc do podłogi sięga tylko w klęku albo przysiadzie
// z tułowiem pochylonym o 50–60°; punkty na podłodze są tam, gdzie dłoń naprawdę sięga (spec podaje 16–20 u: dłoń
// skrzata tam nie dochodzi, więc pracę przesuwamy kroczkami albo skracamy rekwizyt).
(() => {
  const R = window.NapRig;
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  if (!R || !B || !D || typeof R.clip !== 'function') return;

  // ======================= wspólny zestaw NpSite =======================
  const r2 = (v) => Math.round(v * 100) / 100;
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const rotv = ([x, y], a) => [x * Math.cos(rad(a)) - y * Math.sin(rad(a)), x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mix = (a, b, f) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * f) : a + (b - a) * f);
  const smooth = (f) => f * f * (3 - 2 * f);
  const CURVE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f, i2: (f) => f * f, o2: (f) => 1 - (1 - f) ** 2 };
  const GRIP = B.grip;
  // Nadgarstek, przy którym punkt `off` w układzie chwytu (grot narzędzia, palce) trafia w P przy kącie dłoni a.
  const wristAt = (P, a, off = [0, 0]) => sub(P, rotv(add(GRIP, off), a));
  // Punkt `off` układu chwytu w świecie (z nadgarstka i kąta dłoni).
  const gripPt = (W, a, off = [0, 0]) => add(W, rotv(add(GRIP, off), a));
  // Cel stopy (podeszwa) z położenia kostki przy kącie stopy a (silnik: kostka = stopa + rotv([0, −ankle], a)).
  const footFor = (A, a) => sub(A, rotv([0, -B.ankle], a));
  // Klęk na dalsze kolano: kolano na ziemi (y KNEE_Y) przed stawem biodra, goleń leży w tył, stopa podbiciem na ziemi.
  const KNEE_Y = -1.0;
  const kneelF = (hip, a = 166) => {
    const h = add(hip, [B.hipF[0], B.hipF[1]]);
    const dy = KNEE_Y - h[1];
    const dx = Math.sqrt(Math.max(0, B.thigh ** 2 - dy * dy)) * 0.995;
    const knee = [h[0] + dx, KNEE_Y];
    const ank = [knee[0] - Math.sqrt(B.shin ** 2 - 0.1 ** 2) * 0.995, KNEE_Y - 0.1];
    return { footF: footFor(ank, a), footFa: a, knee };
  };
  // Lustrzanie: klęk na bliższe kolano.
  const kneelN = (hip, a = 166) => {
    const h = add(hip, [B.hipN[0], B.hipN[1]]);
    const dy = KNEE_Y - h[1];
    const dx = Math.sqrt(Math.max(0, B.thigh ** 2 - dy * dy)) * 0.995;
    const knee = [h[0] + dx, KNEE_Y];
    const ank = [knee[0] - Math.sqrt(B.shin ** 2 - 0.1 ** 2) * 0.995, KNEE_Y - 0.1];
    return { footN: footFor(ank, a), footNa: a, knee };
  };

  // Ujęcia: pole pominięte trzyma wartość poprzedniego ujęcia; e = krzywa dojścia do ujęcia.
  function timeline(shots, fields) {
    const filled = [];
    shots.forEach((sh, i) => filled.push({ ...(i ? filled[i - 1] : {}), ...sh, e: sh.e || 's' }));
    return (t) => {
      let i = 0;
      while (i < filled.length - 2 && t >= filled[i + 1].t) i++;
      const a = filled[i];
      const b = filled[i + 1];
      const f = CURVE[b.e](Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))));
      const out = {};
      for (const k of fields) if (a[k] !== undefined) out[k] = b[k] === undefined ? a[k] : mix(a[k], b[k], f);
      return out;
    };
  }

  // Rekwizyt „odcinek” (taśma, kreska): rysunek wzdłuż +x od (0,0) o długości z pierwszej klatki (props[n].len0).
  // Pierwsza klatka daje położenie stałe (at, rot), anim — przekształcenie względem niego, więc przy ograniczonym
  // ruchu rekwizyt stoi jak w t = 0. seg = { c: [x, y] początek, a: kąt w stopniach, s: długość, sy? }
  const relSeg = (s0, s) => {
    const d = rotv(sub(s.c, s0.c), -s0.a);
    return `translate(${r2(d[0])}px,${r2(d[1])}px) rotate(${r2(s.a - s0.a)}deg) scale(${Math.max(0.001, Math.round((s.s / s0.s) * 1000) / 1000)},${s.sy ?? 1})`;
  };
  const segOf = (p0, p1) => ({ c: p0, a: deg(Math.atan2(p1[1] - p0[1], p1[0] - p0[0])), s: Math.max(0.01, Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) });

  // Próbkowanie: frame(t) → { key: {…kanały}, seg: { nazwa: seg }, tr: { nazwa: transform } }; events: [{ t, show, hide }].
  // Zwraca { keys, props } — props: { nazwa: { at, rot, anim, len0 } } dla rekwizytów z seg (scal z własnym rysunkiem).
  function bake(dur, frame, events = [], step = 0.1) {
    const keys = [];
    const segs = {};
    const trs = {};
    const n = Math.round(dur / step);
    let s0 = null;
    for (let i = 0; i <= n; i++) {
      const t = r2(i * step);
      const f = frame(t);
      const pct = `${r2((t / dur) * 100)}%`;
      if (!s0) s0 = f.seg || {};
      for (const [k, s] of Object.entries(f.seg || {})) (segs[k] || (segs[k] = {}))[pct] = relSeg(s0[k], s);
      for (const [k, s] of Object.entries(f.tr || {})) (trs[k] || (trs[k] = {}))[pct] = s;
      const key = { t, ease: 'linear', ...f.key };
      const ev = events.filter((e) => Math.abs(e.t - t) < step / 2);
      for (const e of ev) {
        if (e.show) key.show = [...(key.show || []), ...e.show];
        if (e.hide) key.hide = [...(key.hide || []), ...e.hide];
      }
      for (const k of Object.keys(key)) if (Array.isArray(key[k]) && typeof key[k][0] === 'number') key[k] = key[k].map(r2);
      for (const k of Object.keys(key)) if (typeof key[k] === 'number' && k !== 't') key[k] = r2(key[k]);
      keys.push(key);
    }
    const props = {};
    for (const [k, a] of Object.entries(segs)) props[k] = { at: s0[k].c.map(r2), rot: r2(s0[k].a), anim: a, len0: s0[k].s };
    for (const [k, a] of Object.entries(trs)) props[k] = { ...(props[k] || {}), anim: a };
    return { keys: R.unslide ? R.unslide(keys) : keys, props };
  }

  // Kreda krawiecka: trójkąt (biała z niebieskawym cieniem), w układzie chwytu; grot w CHALK_TIP.
  const CHALK_TIP = [0.2, 2.15];
  const chalkSvg = () => {
    const d = 'M-1.1,.1 L1.25,-.25 L.2,2.15 Z';
    return `${D.olP(d)}<path d="${d}" fill="#f4f1ea" stroke="#8a8fa3" stroke-width=".26" stroke-linejoin="round"/><path d="M-.55,.3 L.85,.1 L.25,1.3 Z" fill="#c9d0e4" opacity=".7"/>`;
  };
  // Krzyżyk kredą na podłodze (płasko, spłaszczony w pionie jak rzut podłogi): dwie kreski, każda rośnie w swoim ruchu.
  const STROKE = 1.7;
  const strokeSvg = `<path d="M0,0 H${STROKE}" stroke="#f7f4ec" stroke-width=".42" stroke-linecap="round"/><path d="M0,.16 H${STROKE}" stroke="#b9c1d8" stroke-width=".14" stroke-linecap="round" opacity=".8"/>`;

  const STAND_Y = -10.95; // miednica stojąca (o włos pod pełnym wyprostem −11)
  // miednica w kroku: niżej, żeby noga podporowa sięgała ziemi przy rozkroku. Silnik łagodnie podnosi miednicę płycej
  // niż 1,4 u pod wyprostem (y = −11 + d²/1,4), więc −10,3 daje naprawdę ok. −10,65.
  const STEP_Y = -10.3;

  // Kroki stojącego skrzata z x0 do x1 (miednica), n kroków na zmianę, zaczyna stopa `first`. Stopa idzie łukiem
  // (ujęcie w połowie: uniesiona, miednica najwyżej), druga stoi. more(hx, f) dokłada pola (dłonie) do ujęć.
  // Rozstaw w staniu: bliższa hx + 2,1, dalsza hx − 2,0.
  function steps(t0, t1, x0, x1, n, first = 'F', more = () => ({})) {
    // n kroków na zmianę, potem druga stopa dostawia się do rozstawu (krótki krok, 0,6 czasu kroku)
    const out = [];
    const dt = (t1 - t0) / (n + 0.6);
    const back = x1 < x0;
    const off = { N: 2.1, F: -2.0 };
    const pos = { N: x0 + off.N, F: x0 + off.F };
    let side = first;
    let t = t0;
    for (let i = 1; i <= n + 1; i++) {
      const close = i === n + 1;
      const hx = x0 + ((x1 - x0) * Math.min(i, n)) / n;
      const to = hx + off[side];
      const mid = (pos[side] + to) / 2;
      const hm = (x0 + ((x1 - x0) * (Math.min(i, n) - (close ? 0 : 0.5))) / n);
      const d = close ? dt * 0.6 : dt;
      const lift = Math.min(1.7, 0.25 + Math.abs(to - pos[side]) * 0.3);
      out.push({ t: t + d / 2, [`foot${side}`]: [mid, -lift], [`foot${side}a`]: back ? 14 : -18, hip: [hm, STEP_Y], e: 'o2', ...more(hm, Math.min(1, (i - 0.5) / n)) });
      pos[side] = to;
      // po kroku miednica stoi nad środkiem rozkroku (dawniej nad celem: przy dużym kroku tylna noga nie sięgała ziemi)
      const hl = close ? hx : ((pos.N - off.N) + (pos.F - off.F)) / 2;
      out.push({ t: t + d, [`foot${side}`]: [to, 0], [`foot${side}a`]: 0, hip: [hl, close ? STAND_Y : STEP_Y + 0.2], e: 'i2', ...more(hl, Math.min(1, i / n)) });
      t += d;
      side = side === 'N' ? 'F' : 'N';
    }
    return out;
  }

  // Stopa na palcach: czubek (przegub palców, [3,1; 1,55] w układzie kostki) na ziemi w T, kąt a (palce w dół).
  // Cel stopy w silniku to podeszwa pod kostką, więc przy uniesionej pięcie liczymy go z czubka.
  const BALL = [3.1, 1.55];
  const TOE = [4.6, 1.5]; // koniec bucika: przy stromej stopie dotyka ziemi on, nie przegub palców
  const onToe = (T, a, P = BALL) => footFor(sub(T, rotv(P, a)), a);
  // Przejścia klęk ↔ stanie (dalsze kolano): wstawanie na palcach dalszej stopy, potem kolano w powietrzu ze stopą
  // zawiniętą pod pośladek (bez tego stopa obracała się palcami w dół przez podłogę).
  const rise = (hx, nearX = 6.0) => ({ hip: [hx + 0.5, -8.6], lean: 26, footN: [hx + nearX, 0], footNa: 0, footF: onToe([hx - 1.6, 0], 40, TOE), footFa: 40 });
  const tuck = (hx) => ({ hip: [hx + 0.4, -7.8], footF: onToe([hx - 1.6, -0.1], 84, TOE), footFa: 84 });
  const lift = (hx) => ({ hip: [hx + 0.3, -7.0], footF: onToe([hx - 2.2, -0.1], 118, TOE), footFa: 118 });
  const stand = (hx) => ({ hip: [hx, STAND_Y], lean: 5, footN: [hx + 2.1, 0], footNa: 0, footF: [hx - 2.0, 0], footFa: 0 });
  // Peleryna w pochyleniu: rdzeń obraca ją o 0,65·lean, przez co w głębokim skłonie zwisała przed kolanami nad
  // podłogą i zasłaniała robotę. Przy skłonie peleryna zsuwa się po plecach: kanał cape odejmuje część kąta.
  const capeFor = (lean) => -0.48 * Math.max(0, lean - 12);

  window.NpSite = {
    onToe, TOE, rise, tuck, lift, stand, capeFor,
    steps,
    r2, rad, deg, rotv, add, sub, mix, smooth, CURVE, GRIP, wristAt, gripPt, footFor, kneelF, kneelN, KNEE_Y,
    timeline, bake, relSeg, segOf, STEP_Y, chalkSvg, CHALK_TIP, strokeSvg, STROKE, STAND_Y,
  };

  // ======================= wariant 0: centymetr =======================
  // Szpilka z koralową główką tkwi w podłodze daleko przed skrzatem. Skrzat klęczy przy kasetce, taśma biegnie po
  // podłodze do szpilki (przed nim, więc całą widać). Czyta miarę, odświeża kredą krzyżyk przy taśmie, naciska
  // zatrzask: taśma zwija się do kasetki (0,35 s), koniec zsuwa się ze szpilki. Wstaje, idzie do szpilki, klęka,
  // przekłada kasetkę do dalszej dłoni, wyciąga koniec taśmy i zaczepia go o szpilkę, a potem cofa się z kasetką,
  // patrząc, jak taśma się odwija. t = 0: klęczy przy kasetce z rozciągniętą taśmą (poza czytelna bez ruchu).
  const DUR = 14;
  const P0 = 0;
  const P1 = 8;
  const HY = -5.5; // miednica w klęku
  const LEAN = 55;
  const PIN = [18.6, -0.3]; // zaczep taśmy na szpilce w podłodze
  const CASE_C = [0, 0.3]; // środek kasetki w układzie chwytu
  const caseFloor = (hx) => [hx + 9.2, -2.05]; // chwyt dłoni, gdy kasetka stoi na podłodze (środek 1,75 nad ziemią)
  const MARK = [P0 + 11.4, -0.5]; // krzyżyk kredą przy taśmie, tuż przed kasetką
  const NA = -58; // dłoń przy podłodze
  const kP0 = kneelF([P0, HY]);
  const kP1 = kneelF([P1, HY]);
  const TAPE_W = 0.75;
  const tapeSvg = (len) => {
    let s = `<path d="M0,0 H${r2(len)}" stroke="#33241a" stroke-width="${TAPE_W + 0.45}" stroke-linecap="round"/>`
      + `<path d="M0,0 H${r2(len)}" stroke="#f3e7c8" stroke-width="${TAPE_W}" stroke-linecap="round"/>`;
    for (let x = 0.55, i = 1; x < len - 0.2; x += 0.55, i++) s += `<path d="M${r2(x)},-.37 V${i % 5 ? -0.1 : 0.12}" stroke="#e8705a" stroke-width=".13"/>`;
    return s + '<path d="M-.15,-.5 h.45 v1 h-.45 Z" fill="#c99a45" stroke="#7a5420" stroke-width=".14"/>';
  };
  // Kasetka centymetra: skórzany krążek z mosiężnym zatrzaskiem, środek w CASE_C (układ chwytu).
  const caseBody = (c) => {
    const d = `M${c[0] - 1.75},${c[1]} a1.75,1.75 0 1,0 3.5,0 a1.75,1.75 0 1,0 -3.5,0 Z`;
    return `${D.olP(d)}<path d="${d}" fill="#9a5a3a" stroke="#4a2f1c" stroke-width=".3"/>`
      + `<circle cx="${c[0]}" cy="${c[1]}" r="1.15" fill="none" stroke="#e8c27a" stroke-width=".3"/><circle cx="${c[0] - 0.2}" cy="${c[1] - 0.25}" r=".4" fill="#c99a45" stroke="#7a5420" stroke-width=".12"/>`
      + `<path d="M${c[0] - 1.9},${c[1] + 0.85} h.75 v.7 h-.75 Z" fill="#c99a45" stroke="#7a5420" stroke-width=".12"/>`;
  };
  const caseSvg = () => caseBody(CASE_C);
  // wylot taśmy: przód kasetki przy ziemi (świat), liczony od środka kasetki
  const OUT = [1.6, 1.25];
  // Szpilka w podłodze: stal pod kątem, główka koralowa z blaskiem; zaczep przy ziemi w (0,0).
  const pinSvg = () => {
    const d = 'M-.25,.05 L1.55,-5.6 L2.05,-5.45 L.25,.2 Z';
    return '<ellipse cx=".2" cy=".15" rx="1.1" ry=".35" fill="rgba(58,36,30,.35)"/>'
      + `${D.olP(d)}<path d="${d}" fill="#b9bcc2" stroke="#4f4b45" stroke-width=".18"/>`
      + `${D.olP('M.6,-6.3 a1.25,1.25 0 1,0 2.5,0 a1.25,1.25 0 1,0 -2.5,0 Z')}<circle cx="1.85" cy="-6.3" r="1.25" fill="#f48270" stroke="#8c3f31" stroke-width=".3"/><circle cx="2.2" cy="-6.7" r=".38" fill="#fff4ea" opacity=".85"/>`;
  };
  // Krzyżyk na podłodze (stały ślad, kreda go odświeża) — spłaszczony jak rzut podłogi.
  const markSvg = `<path d="M-1.2,-.5 L1.2,.5 M-1.2,.5 L1.2,-.5" stroke="#b9c1d8" stroke-width=".75" stroke-linecap="round" opacity=".7"/><path d="M-1.2,-.5 L1.2,.5 M-1.2,.5 L1.2,-.5" stroke="#fbf9f3" stroke-width=".5" stroke-linecap="round"/>`;

  const kneel = (hx, k) => ({ hip: [hx, HY], lean: LEAN, footN: [hx + 6.0, 0], footNa: 0, footF: k.footF, footFa: k.footFa });
  const carry = (hx) => ({ near: [hx + 5.6, -11.2], na: -24 });
  // Kanały: near (punkt w dłoni: chwyt kasetki albo grot kredy), tip (0 = chwyt, 1 = grot kredy), na; far, fa (dalsza
  // dłoń); A (zaczep taśmy: 0 = szpilka, 1 = palce bliższej dłoni), tape (1 = rozciągnięta, 0 = zwinięta),
  // cs (kasetka: 0 = bliższa dłoń, 1 = dalsza dłoń, 2 = na podłodze).
  // dalsza dłoń: x względem miednicy (far: [dx, y]); stojąc na pasku, w klęku na bliższym udzie
  const FAR_STAND = [2.9, -14.6];
  const FAR_KNEEL = [4.4, -7.6];
  const SHOTS = [
    { t: 0, ...kneel(P0, kP0), head: -14, near: caseFloor(P0), tip: 0, na: NA, far: FAR_KNEEL, fa: -30, A: 0, tape: 1, cs: 0, cape: 0 },
    // napina taśmę: kasetka o włos w tył, wzrok na podziałkę, dwa kiwnięcia
    { t: 0.45, near: add(caseFloor(P0), [-0.35, 0]), head: -22, e: 'o2' },
    { t: 0.75, head: -12 },
    { t: 0.95, head: -20, near: caseFloor(P0) },
    // stawia kasetkę, sięga do kieszeni fartucha po kredę
    { t: 1.15, cs: 0, head: -10 },
    { t: 1.2, cs: 2 },
    { t: 1.55, near: [P0 + 4.6, -7.0], na: -20, head: 0 },
    { t: 1.6, tip: 1 },
    // odświeża krzyżyk: dwie kreski
    { t: 1.95, near: add(MARK, [-1.2, -0.5]), na: NA, head: 12 },
    { t: 2.2, near: add(MARK, [1.2, 0.5]), e: 'l' },
    { t: 2.35, near: add(MARK, [-1.2, -0.2]) },
    { t: 2.45, near: add(MARK, [-1.2, 0.5]) },
    { t: 2.7, near: add(MARK, [1.2, -0.5]), e: 'l' },
    // kreda do kieszeni, dłoń po kasetkę
    { t: 3.0, near: [P0 + 4.6, -7.0], na: -20, head: 4 },
    { t: 3.05, tip: 0 },
    { t: 3.35, near: caseFloor(P0), na: NA, head: -8 },
    { t: 3.4, cs: 0 },
    // zatrzask: taśma zwija się (0,35 s), dłoń drgnie, wzrok biegnie od szpilki do kasetki
    { t: 3.5, tape: 1, near: caseFloor(P0), head: 16 },
    { t: 3.85, tape: 0, head: -16, near: add(caseFloor(P0), [-0.3, -0.5]), e: 'o2' },
    { t: 4.05, near: caseFloor(P0), head: -10 },
    // wstaje z kasetką przy biodrze
    { t: 4.2, ...lift(P0), near: [P0 + 7.6, -6.0], na: -40 },
    { t: 4.35, ...tuck(P0) },
    { t: 4.5, ...rise(P0), ...carry(P0 + 0.5), far: FAR_STAND, head: -2 },
    { t: 4.95, ...stand(P0), ...carry(P0), head: 6 },
    // idzie do szpilki
    ...steps(5.0, 6.8, P0, P1, 4, 'F', (hx) => carry(hx)),
    // klęka przy szpilce, przekłada kasetkę do dalszej dłoni
    { t: 7.2, ...rise(P1), near: [P1 + 7.0, -8.6], na: -30, head: 6 },
    { t: 7.33, ...tuck(P1) },
    { t: 7.46, ...lift(P1) },
    { t: 7.6, ...kneel(P1, kP1), near: [P1 + 7.2, -6.6], na: -10, far: [5.9, -7.0], fa: -40, head: 10 },
    { t: 7.65, cs: 1 },
    // wyciąga koniec taśmy (zaczep w palcach) i zaczepia go o szpilkę
    { t: 7.7, A: 1, tape: 1 },
    { t: 8.15, near: add(PIN, [-0.9, -1.6]), na: NA, head: 20, e: 'o2' },
    { t: 8.35, near: add(PIN, [-0.55, -0.75]) },
    { t: 8.4, A: 0 },
    { t: 8.6, near: add(PIN, [-1.0, -2.0]), head: 12 },
    // bierze kasetkę z powrotem i wstaje
    { t: 8.95, near: [P1 + 7.2, -6.6], na: -10, far: [5.9, -7.0] },
    { t: 9.0, cs: 0 },
    { t: 9.15, ...lift(P1) },
    { t: 9.28, ...tuck(P1) },
    { t: 9.4, ...rise(P1), ...carry(P1 + 0.5), far: FAR_STAND, fa: -30, head: 2 },
    { t: 9.85, ...stand(P1), ...carry(P1), head: 14 },
    // cofa się z kasetką, taśma odwija się po podłodze; patrzy na nią
    ...steps(9.9, 11.7, P1, P0, 4, 'N', (hx, f) => ({ ...carry(hx), head: f < 0.5 ? 18 : 10 })),
    // klęka i stawia kasetkę na końcu miary
    { t: 12.1, ...rise(P0), ...carry(P0 + 0.5), head: 2 },
    { t: 12.23, ...tuck(P0) },
    { t: 12.36, ...lift(P0) },
    { t: 12.5, ...kneel(P0, kP0), near: add(caseFloor(P0), [-0.4, -1.0]), na: -40, far: FAR_KNEEL, head: -4 },
    { t: 12.8, near: caseFloor(P0), na: NA, head: -16 },
    { t: 13.3, head: -8 },
    { t: 13.6, head: -16 },
    { t: 14, ...kneel(P0, kP0), head: -14, near: caseFloor(P0), tip: 0, na: NA, far: FAR_KNEEL, fa: -30, A: 0, tape: 1, cs: 0, cape: 0 },
  ];
  const FIELDS = ['hip', 'lean', 'head', 'footN', 'footNa', 'footF', 'footFa', 'near', 'tip', 'na', 'far', 'fa', 'A', 'tape', 'cs', 'cape'];
  const at = timeline(SHOTS, FIELDS);
  const caseW = (W, a) => gripPt(W, a, CASE_C);
  const FLOOR_CASE = add(caseFloor(P0), [0, CASE_C[1]]);
  const frame = (t) => {
    const p = at(t);
    const wN = wristAt(p.near, p.na, mix([0, 0], CHALK_TIP, p.tip));
    const wF = wristAt([p.hip[0] + p.far[0], p.far[1]], p.fa);
    const cN = caseW(wN, p.na);
    const cF = caseW(wF, p.fa);
    const c = p.cs > 1.5 ? FLOOR_CASE : p.cs > 0.5 ? cF : cN;
    const B = add(c, OUT);
    const fingers = gripPt(wN, p.na, [0.3, 0.6]);
    const A0 = p.A > 0.5 ? fingers : PIN;
    const A = mix(B, A0, Math.max(0, Math.min(1, p.tape)));
    return {
      key: {
        hip: p.hip, lean: p.lean, head: p.head, footN: p.footN, footNa: p.footNa, footF: p.footF, footFa: p.footFa,
        handN: wN, handNa: p.na, handF: wF, handFa: p.fa, cape: p.cape + capeFor(p.lean),
      },
      seg: { tape: segOf(A, B) },
    };
  };
  const EVENTS = [
    { t: 0, show: ['caseN', 'chalkOff'], hide: ['caseF', 'caseFloor', 'chalk'] },
    { t: 1.2, show: ['caseFloor'], hide: ['caseN'] },
    { t: 1.6, show: ['chalk'] },
    { t: 3.0, hide: ['chalk'] },
    { t: 3.4, show: ['caseN'], hide: ['caseFloor'] },
    { t: 7.6, show: ['caseF'], hide: ['caseN'] },
    { t: 9.0, show: ['caseN'], hide: ['caseF'] },
  ];
  const { keys, props } = bake(DUR, frame, EVENTS);
  R.clip('site-measure', {
    act: 'site',
    v: 0,
    dur: DUR,
    props: {
      pin: { z: 'propsB', at: PIN, svg: pinSvg },
      mark: { z: 'propsB', at: MARK, svg: markSvg },
      tape: { z: 'propsB', svg: tapeSvg(props.tape.len0), at: props.tape.at, rot: props.tape.rot, anim: props.tape.anim },
      caseFloor: { z: 'propsB', at: FLOOR_CASE, svg: caseBody([0, 0]) },
      caseN: { slot: 'toolN', front: true, svg: caseSvg },
      caseF: { slot: 'toolF', front: true, svg: caseSvg },
      chalk: { slot: 'toolN', front: true, svg: chalkSvg },
    },
    keys,
  });
})();
