'use strict';
// Silnik lalki ze stawami, wspólny dla stylów (dokumentacja: docs/RIG.md). Styl opisuje szkielet, części (obrazy albo
// wektor) i klipy; silnik próbkuje klipy, liczy kinematykę odwrotną i wstawia gotowe @keyframes, więc w klatce nie działa
// żaden JS. Każdy styl tworzy własną instancję z własnym przedrostkiem klas i klatek oraz własnym zakresem selektorów,
// więc dwa style na jednej stronie (Ateny wczytują pliki bazy Antyk) nigdy się nie zderzają.
//   KISRig.create(cfg)      instancja lalki stylu → { clip, compile, render, puppet, poseAt, pairs, … } (docs/RIG.md §API)
//   KISRig.gait(cfg)        generator chodu z mechaniki stopy, zgrany z prędkością silnika (window.KISMotion)
//   KISRig.motion()         stałe ruchu silnika: window.KISMotion albo wartości zapasowe
//   KISRig.active()         instancja stylu strony (cfg.theme == <html data-theme>); KISRig.byTheme(klucz)
//   KISRig.ik2, .bezier, .EASE, .easeOf, .unwrap, .simplify, .seedVars, .normalize, .sampleKeys, .solve  czyste funkcje
window.KISRig = (() => {
  // ---------- geometria ----------
  // Kąt θ: obrót CSS kości zwisającej w dół, θ > 0 zgodnie ze wskazówkami zegara (koniec kości idzie ku −x).
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const rotv = ([x, y], a) => {
    const c = Math.cos(a * RAD);
    const s = Math.sin(a * RAD);
    return [x * c - y * s, x * s + y * c];
  };
  const angleOf = ([x, y]) => Math.atan2(-x, y) / RAD;
  const n2 = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? 0 : r; };
  const n3 = (v) => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? 0 : r; };

  // IK dwóch kości: S początek łańcucha, T cel, a i b długości, bend > 0 zgina staw ku +x (kolano), bend < 0 ku −x
  // (łokieć); wartości pośrednie dają płynne przejście przy zmianie strony zgięcia. Wynik: kąty bezwzględne obu kości,
  // staw, koniec po klamrowaniu i over, czyli o ile cel leżał poza zasięgiem.
  function ik2(S, T, a, b, bend = 1) {
    const dx = T[0] - S[0];
    const dy = T[1] - S[1];
    const d = Math.hypot(dx, dy) || 1e-6;
    const lo = Math.abs(a - b) + 1e-3;
    const hi = a + b - 1e-3;
    const dc = clamp(d, lo, hi);
    const phi = Math.atan2(-dx, dy) / RAD;
    const alpha = Math.acos(clamp((a * a + dc * dc - b * b) / (2 * a * dc), -1, 1)) / RAD;
    const th1 = phi - bend * alpha;
    const joint = add(S, rotv([0, a], th1));
    const end = [S[0] + (dx * dc) / d, S[1] + (dy * dc) / d];
    const th2 = angleOf(sub(end, joint));
    return { th1, th2, joint, end, over: Math.max(0, d - hi, lo - d) };
  }

  // ---------- krzywe czasu ----------
  function bezier(x1, y1, x2, y2) {
    const c = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2;
        if (c(x1, x2, m) < x) lo = m;
        else hi = m;
      }
      return c(y1, y2, (lo + hi) / 2);
    };
  }
  const EASE = {
    linear: (x) => x,
    in: bezier(0.42, 0, 1, 1),
    out: bezier(0, 0, 0.58, 1),
    inout: bezier(0.42, 0, 0.58, 1),
  };
  function easeOf(e, name, tag = 'KISRig') {
    if (e == null) return EASE.inout;
    if (typeof e === 'function') return e;
    const word = String(e).toLowerCase().replace(/^ease[-_]?/, '').replace(/[-_]/g, ''); // 'inOut', 'ease-in-out'
    if (EASE[word]) return EASE[word];
    const m = Array.isArray(e) ? e : String(e).match(/-?\d*\.?\d+/g)?.map(Number);
    if (m?.length === 4) return bezier(...m);
    console.warn(`[${tag}] ${name}: nieznane ease „${e}”`);
    return EASE.inout;
  }

  // ---------- stałe ruchu silnika ----------
  // Jedno źródło: window.KISMotion (core/themes.js). Bez niego (test w vm, stara strona) wartości zapasowe, te same co
  // w silniku. scale (skala bohatera i pomocnika na mapie) to dane stylu (figure.scale), więc idzie z cfg, nie stąd.
  const MOTION = { speed: 3.1, factor: { hero: 1, helper: 1.15, carry: 0.7, sail: 0.75 }, dwellMs: 4000, loopPauseMs: [1400, 1600] };
  function motion() {
    const M = (typeof window !== 'undefined' && window.KISMotion) || {};
    return {
      speed: M.speed ?? MOTION.speed,
      factor: { ...MOTION.factor, ...(M.factor || {}) },
      dwellMs: M.dwellMs ?? MOTION.dwellMs,
      loopPauseMs: M.loopPauseMs || MOTION.loopPauseMs,
    };
  }

  // ---------- klucze ----------
  const STAND_EASE = 1.4; // do tylu u poniżej pełnego wyprostu miednica jest prostowana
  // handNp, handFp: dłoń jako [kąt, wyprost] wokół barku (0° — ramię zwisa, 90° — poziomo w przód; wyprost to ułamek
  // długości ręki). Przejście idzie łukiem wokół barku, a nie cięciwą jak handN, więc szybki zamach nie skraca ręki.
  const CH_VEC = ['root', 'hip', 'handN', 'handF', 'handNp', 'handFp', 'footN', 'footF'];
  // face: ±1, odbicie całej lalki w poziomie (scale(face,1) w kości root), tylko gdy klip go poda.
  const CH_NUM = ['rot', 'hipa', 'lean', 'head', 'skirt', 'handNa', 'handFa', 'handNr', 'handFr', 'footNa', 'footFa', 'elbowN', 'elbowF', 'kneeN', 'kneeF', 'face'];
  const CH_ARR = ['skirtS', 'shadow'];
  const CH_ALL = [...CH_VEC, ...CH_NUM, ...CH_ARR];
  const sameVal = (a, b) => (Array.isArray(a) ? a.every((v, i) => Math.abs(v - b[i]) < 1e-6) : a === b || Math.abs(a - b) < 1e-6);

  // Pełne pozy: pominięte pole = wartość z poprzedniego klucza; pole, które pojawia się dopiero później, obowiązuje też
  // wstecz, żeby klip nie skakał ze stanu domyślnego. Pola nigdy niepodane zostają null (dłoń zwisa, kąty idą za kością).
  // gaitActs: czynności, w których miednicę liczy mechanika stopy (bez łagodnego prostowania płytkich zniżeń); klip
  // z gait: true też. extra: nazwy dodatkowych kanałów klipu (kości stylu, cfg.extraBones[].channel): liczba albo tablica.
  // Pola klipu i klucza spoza kanałów (contacts, note, tip…) normalize pomija, więc mogą nieść metadane testów.
  function normalize(name, def, S, tag = 'KISRig', gaitActs = ['walk', 'carry'], extra = []) {
    const init = {
      root: [0, 0], rot: 0, hip: [0, S.stand + 0.5], hipa: 0, lean: 0, head: 0,
      footN: [2.2, 0], footF: [-2.2, 0], footNa: 0, footFa: 0,
      elbowN: -1, elbowF: -1, kneeN: 1, kneeF: 1, skirtS: [1, 1],
    };
    const keys = [...def.keys].sort((a, b) => a.t - b.t);
    const CH = extra.length ? [...CH_ALL, ...extra] : CH_ALL;
    const out = [];
    let prev = { ...init };
    for (const k of keys) {
      const f = { ...prev, t: k.t };
      for (const c of CH) if (k[c] !== undefined) f[c] = k[c];
      f.ease = easeOf(k.ease, name, tag);
      f.show = k.show || [];
      f.hide = k.hide || [];
      out.push(f);
      prev = f;
    }
    for (const c of CH) {
      const first = out.find((f) => f[c] != null);
      if (!first) continue;
      for (const f of out) {
        if (f === first) break;
        if (f[c] == null) f[c] = first[c];
      }
    }
    // Noga w staniu jest prawie wyprostowana, więc 0,3 u zniżenia miednicy to już 17 stopni w kolanie i postać wygląda
    // na przygarbioną. Małe zniżenia prostujemy łagodnie, głębokie przysiady zostają; chód liczy miednicę z mechaniki stopy.
    if (def.act && !gaitActs.includes(def.act) && !def.selector && !def.gait) {
      for (const f of out) {
        const d = f.hip[1] - S.stand;
        if (d > 0 && d < STAND_EASE) f.hip = [f.hip[0], S.stand + (d * d) / STAND_EASE];
      }
    }
    const a = out[0];
    if (a.t > 0) out.unshift({ ...a, t: 0 });
    const z = out[out.length - 1];
    const dur = def.dur;
    if (z.t < dur - 1e-6) out.push({ ...out[0], t: dur, show: [], hide: [] });
    else {
      if (z.t > dur + 1e-6) console.warn(`[${tag}] ${name}: ostatni klucz ${z.t}s poza dur ${dur}s`);
      const bad = CH.filter((c) => z[c] != null && out[0][c] != null && !sameVal(z[c], out[0][c]));
      if (bad.length) console.warn(`[${tag}] ${name}: ostatni klucz różni się od pierwszego (${bad.join(', ')}), pętla skoczy`);
    }
    // Dłoń między kluczami idzie za przedramieniem. Klucz podaje kąt dłoni bezwzględnie (handNa, handFa), ale przejście
    // liczymy na zgięciu nadgarstka względem przedramienia (handNr, handFr), sprowadzonym do (−180°, 180°]. Liniowe
    // przejście kąta bezwzględnego obracało dłoń wokół nadgarstka, gdy przedramię szło w drugą stronę (ręka z uda na bark
    // i z powrotem: 170° → −112° to obrót o 282°, a nie o 78°). W samych kluczach poza jest ta sama.
    const wrap = (v) => v - 360 * Math.round(v / 360);
    for (const f of out) {
      const { bones } = solve(f, S);
      f.handNr = f.handNa == null ? null : wrap(bones.handN[0]);
      f.handFr = f.handFa == null ? null : wrap(bones.handF[0]);
    }
    if (extra.length) Object.defineProperty(out, 'extra', { value: extra }); // sampleKeys interpoluje też te kanały
    return out;
  }

  function sampleKeys(K, t) {
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = K[i];
    const b = K[i + 1] || a;
    const span = b.t - a.t;
    const e = span > 0 ? a.ease(clamp((t - a.t) / span, 0, 1)) : 1;
    const p = {};
    for (const c of CH_NUM) p[c] = a[c] == null ? null : a[c] + (b[c] - a[c]) * e;
    for (const c of [...CH_VEC, ...CH_ARR]) p[c] = a[c] == null ? null : a[c].map((v, j) => v + (b[c][j] - v) * e);
    for (const c of K.extra || []) {
      const x = a[c];
      const y = b[c];
      if (x == null) p[c] = null;
      else if (Array.isArray(x)) p[c] = x.map((v, j) => v + ((y?.[j] ?? v) - v) * e);
      else p[c] = x + ((y ?? x) - x) * e;
    }
    return p;
  }

  // ---------- rozwiązanie pozy ----------
  // Wszystkie punkty w przestrzeni korzenia. Barki wynikają z miednicy, obrotu miednicy i lean; ramię dalsze rysuje się
  // przed tułowiem (w kości hip), więc jego bark jest animowaną translacją, a nie dzieckiem kości torso.
  function solve(p, S, warn) {
    const hipA = p.hipa;
    const torsoA = hipA + p.lean;
    const P = p.hip;
    const waist = add(P, rotv(S.waist, hipA));
    const shN = add(waist, rotv(S.shoulderN, torsoA));
    const shF = add(waist, rotv(S.shoulderF, torsoA));
    const neck = add(waist, rotv(S.neck, torsoA));
    const hipN = add(P, rotv(S.hipN, hipA));
    const hipF = add(P, rotv(S.hipF, hipA));
    const ankleOf = (foot, a) => add(foot, rotv([0, -S.ankle], a));
    const ankN = ankleOf(p.footN, p.footNa);
    const ankF = ankleOf(p.footF, p.footFa);
    const legN = ik2(hipN, ankN, S.thigh, S.shin, p.kneeN);
    const legF = ik2(hipF, ankF, S.thigh, S.shin, p.kneeF);
    const hang = (sh, side) => add(sh, rotv([side * 0.9, S.ua + S.fa - 0.7], 0));
    const polar = (sh, v) => v && add(sh, [Math.sin(v[0] * RAD) * (S.ua + S.fa) * v[1], Math.cos(v[0] * RAD) * (S.ua + S.fa) * v[1]]);
    const armN = ik2(shN, polar(shN, p.handNp) || p.handN || hang(shN, 1), S.ua, S.fa, p.elbowN);
    const armF = ik2(shF, polar(shF, p.handFp) || p.handF || hang(shF, -1), S.ua, S.fa, p.elbowF);
    if (warn) {
      for (const [n, r] of [['footN', legN], ['footF', legF], ['handN', armN], ['handF', armF]]) if (r.over > 0.05) warn(n, r.over);
    }
    const handNA = p.handNr != null ? armN.th2 + p.handNr : (p.handNa ?? armN.th2); // handNr, handFr: normalize()
    const handFA = p.handFr != null ? armF.th2 + p.handFr : (p.handFa ?? armF.th2);
    const skirt = p.skirt ?? (((legN.th1 + legF.th1) / 2 - hipA) * 0.55);
    const armPos = rotv(sub(shF, P), -hipA);
    const shadow = p.shadow || [p.root[0] + (p.footN[0] + p.footF[0]) * 0.5, 1 + Math.abs(p.footN[0] - p.footF[0]) * 0.022, 1];
    // Zasięg nóg dla fitHip: o ile cel stopy leżał za daleko i jaką część tej odległości daje pion (cos).
    const cosOf = (h, a) => Math.abs(a[1] - h[1]) / (Math.hypot(a[0] - h[0], a[1] - h[1]) || 1);
    return {
      reach: [[legN.over, cosOf(hipN, ankN)], [legF.over, cosOf(hipF, ankF)]],
      joints: { hip: P, waist, neck, shN, shF, hipN, hipF, kneeN: legN.joint, kneeF: legF.joint, ankN: legN.end, ankF: legF.end, elbowN: armN.joint, elbowF: armF.joint, wristN: armN.end, wristF: armF.end, handNA, handFA },
      bones: {
        root: p.face == null ? [...p.root, p.rot] : [...p.root, p.rot, p.face],
        hip: [...P, hipA],
        armF: armPos,
        uaF: [armF.th1 - hipA],
        faF: [armF.th2 - armF.th1],
        handF: [handFA - armF.th2],
        thighF: [legF.th1 - hipA],
        shinF: [legF.th2 - legF.th1],
        footF: [p.footFa - legF.th2],
        thighN: [legN.th1 - hipA],
        shinN: [legN.th2 - legN.th1],
        footN: [p.footNa - legN.th2],
        skirt: [skirt, ...p.skirtS],
        torso: [p.lean],
        head: [p.head],
        uaN: [armN.th1 - torsoA],
        faN: [armN.th2 - armN.th1],
        handN: [handNA - armN.th2],
        shadow,
      },
    };
  }

  // Stopa poza zasięgiem nogi nie dochodzi do celu, więc noga prostuje się, a stopa jedzie po ziemi (ślizg) albo wisi
  // nad nią. Zamiast tego ustępuje miednica: schodzi w dół o tyle, żeby obie stopy sięgały celu (zwykle 0,05–0,15 u,
  // kolano ledwie się ugina). Wynik: o ile zejść w tej próbce (0, gdy nogi sięgają).
  function hipDrop(p, S) {
    let drop = 0;
    for (let i = 0; i < 4; i++) {
      const q = drop ? { ...p, hip: [p.hip[0], p.hip[1] + drop] } : p;
      const { reach } = solve(q, S);
      const need = Math.max(...reach.map(([over, cos]) => (over > 0.004 ? (over + 0.004) / Math.max(0.35, cos) : 0)));
      if (!need) break;
      drop += need;
    }
    return drop;
  }

  // Zapis kości jako transform i tolerancje upraszczania na wymiar (kąty w stopniach, reszta w u). Nogi i miednica są
  // najciaśniej, bo odchyłka biodra albo kolana to ślizg stopy na ziemi; dłoń, stopa i głowa kręcą się wokół własnego stawu.
  const FMT = {
    root: (v) => `translate(${n2(v[0])}px,${n2(v[1])}px) rotate(${n2(v[2])}deg)${v.length > 3 ? ` scale(${n3(v[3])},1)` : ''}`,
    hip: (v) => `translate(${n2(v[0])}px,${n2(v[1])}px) rotate(${n2(v[2])}deg)`,
    armF: (v) => `translate(${n2(v[0])}px,${n2(v[1])}px)`,
    skirt: (v) => `rotate(${n2(v[0])}deg) scale(${n3(v[1])},${n3(v[2])})`,
    shadow: (v) => `translate(${n2(v[0])}px,0) scale(${n3(v[1])},${n3(v[2])})`,
  };
  const fmtBone = (b, v) => (FMT[b] ? FMT[b](v) : `rotate(${n2(v[0])}deg)`);
  // Gotowe zapisy dodatkowych kości stylu (cfg.extraBones[].fmt): transform, wartości spoczynkowe (kanał nieobecny),
  // tolerancje upraszczania i wymiary kątowe (unwrap). fmt może też być funkcją v → transform (wtedy rest, tol, angles
  // podaje deklaracja kości).
  const XFMT = {
    rotate: { f: (v) => `rotate(${n2(v[0])}deg)`, rest: [0], tol: [0.3], ang: [0] },
    translate: { f: (v) => `translate(${n2(v[0])}px,${n2(v[1])}px)`, rest: [0, 0], tol: [0.02, 0.02], ang: [] },
    tr: { f: (v) => `translate(${n2(v[0])}px,${n2(v[1])}px) rotate(${n2(v[2])}deg)`, rest: [0, 0, 0], tol: [0.02, 0.02, 0.3], ang: [2] },
    trs: { f: (v) => `translate(${n2(v[0])}px,${n2(v[1])}px) rotate(${n2(v[2])}deg) scale(${n3(v[3])},${n3(v[4])})`, rest: [0, 0, 0, 1, 1], tol: [0.02, 0.02, 0.3, 0.005, 0.005], ang: [2] },
    rs: { f: (v) => `rotate(${n2(v[0])}deg) scale(${n3(v[1])},${n3(v[2])})`, rest: [0, 1, 1], tol: [0.3, 0.005, 0.005], ang: [0] },
  };
  const TOL = {
    root: [0.01, 0.01, 0.2], hip: [0.01, 0.01, 0.2], armF: [0.02, 0.02],
    thighN: [0.1], thighF: [0.1], shinN: [0.1], shinF: [0.1], footN: [0.6], footF: [0.6],
    uaN: [0.3], uaF: [0.3], faN: [0.35], faF: [0.35], handN: [0.7], handF: [0.7],
    torso: [0.25], head: [0.5], skirt: [0.6, 0.01, 0.01], shadow: [0.12, 0.01, 0.01],
  };
  const ANGLES = { root: [2], hip: [2], skirt: [0] }; // które wymiary to kąty (unwrap); kości obrotowe mają wymiar 0
  const angleDims = (b) => (ANGLES[b] || (FMT[b] ? [] : [0]));

  function unwrap(V, dims) {
    for (const d of dims) for (let i = 1; i < V.length; i++) V[i][d] += 360 * Math.round((V[i - 1][d] - V[i][d]) / 360);
  }

  // Upraszczanie przebiegu (Douglas-Peucker z tolerancją na wymiar): zostają tylko klatki, bez których odchyłka przebiegu
  // liniowego przekroczyłaby tolerancję. Czasy kluczy (forced) zostają zawsze, żeby trafienia były dokładnie w kluczu.
  function simplify(T, V, tol, forced) {
    const keep = new Set([0, T.length - 1, ...forced]);
    const anchors = [...keep].sort((a, b) => a - b);
    const stack = [];
    for (let i = 1; i < anchors.length; i++) stack.push([anchors[i - 1], anchors[i]]);
    while (stack.length) {
      const [a, b] = stack.pop();
      let worst = 1;
      let at = -1;
      for (let k = a + 1; k < b; k++) {
        const u = (T[k] - T[a]) / (T[b] - T[a]);
        for (let d = 0; d < tol.length; d++) {
          const e = Math.abs(V[k][d] - (V[a][d] + (V[b][d] - V[a][d]) * u)) / tol[d];
          if (e > worst) { worst = e; at = k; }
        }
      }
      if (at >= 0) {
        keep.add(at);
        stack.push([a, at], [at, b]);
      }
    }
    return [...keep].sort((a, b) => a - b);
  }

  // Wariant, opóźnienie i tempo z ziarna: dwie postacie nie ruszają się w jednej fazie (mieszanie jak w art.js).
  function seedVars(seed) {
    let h = (seed | 0) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    const u = (h >>> 0) / 4294967296;
    const w = (Math.imul(h ^ (h >>> 15), 0x165667b1) >>> 0) / 4294967296;
    return { v: (seed >>> 0) % 4, d: -(u * 24).toFixed(2), s: (0.92 + w * 0.16).toFixed(3) };
  }

  // Kości lalki, które strój czynności (set) może podmienić; głowa i stopy zostają ze statusu.
  const SET_BONES = [
    { id: 'skirt', key: 'skirt', side: '' }, { id: 'torso', key: 'torso', side: '' },
    { id: 'uaN', key: 'ua', side: 'N' }, { id: 'faN', key: 'fa', side: 'N' }, { id: 'handN', key: 'hand', side: 'N' },
    { id: 'uaF', key: 'ua', side: 'F' }, { id: 'faF', key: 'fa', side: 'F' }, { id: 'handF', key: 'hand', side: 'F' },
    { id: 'thighN', key: 'thigh', side: 'N' }, { id: 'shinN', key: 'shin', side: 'N' },
    { id: 'thighF', key: 'thigh', side: 'F' }, { id: 'shinF', key: 'shin', side: 'F' },
  ];
  // Warstwy tułowia: torsoB (tylna kopia kości torso na początku hip: płaszcz, tarcza na plecach) i torsoF (w torso po
  // bliższej ręce: naramiennik). Obie mają klasę kości torso, więc ruszają się jak tułów; strój czynności może je podmienić.
  const LAYER_BONES = [{ id: 'torsoB', key: 'torsoB', side: '' }, { id: 'torsoF', key: 'torsoF', side: '' }];

  const hasDom = () => typeof document !== 'undefined' && typeof document.querySelector === 'function';
  const isDevPage = () => typeof location !== 'undefined' && /\/dev\//.test(location.pathname || '');

  // ---------- malowane części (tools/rig/paint) ----------
  // Klucz części: znacznik z barwą drużyny zamienioną na TEAM → 'p' + FNV-1a (hex) + 'x' + długość (base36).
  const teamRe = (team) => new RegExp(String(team).replace(/[^\w]/g, '\\$&'), 'gi');
  const paintNorm = (svg, team) => (team ? String(svg || '').replace(teamRe(team), 'TEAM') : String(svg || ''));
  function paintKey(svg, team) {
    const s = paintNorm(svg, team);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return `p${h.toString(16).padStart(8, '0')}x${s.length.toString(36)}`;
  }
  const PAINT = { collecting: false, collected: new Map() };
  // Barwa wzorcowa klucza; ctx w innej barwie drużyny: pola #rrggbb poza team (np. teamD) wypadają — część liczy je sama.
  const PAINT_TEAM = '#3366cc';
  const paintCtx = (ctx, team) => {
    const c = { ...ctx, team };
    for (const [k, v] of Object.entries(ctx)) if (k !== 'team' && typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) c[k] = undefined;
    return c;
  };
  let paintRoot = '';
  try { paintRoot = new URL('../', document.currentScript.src).href; } catch (e) { /* bez DOM: ścieżki względne */ }
  // Filtr barwienia warstwy d (szarość × barwa drużyny) w ukrytym <svg id="kis-paint-defs">.
  function paintFilter(team) {
    const id = `kpt-${team.slice(1).toLowerCase()}`;
    if (!hasDom() || !document.body || document.getElementById(id)) return id;
    let defs = document.getElementById('kis-paint-defs');
    if (!defs) {
      document.body.insertAdjacentHTML('beforeend', '<svg id="kis-paint-defs" aria-hidden="true" style="position:absolute;width:0;height:0"></svg>');
      defs = document.getElementById('kis-paint-defs');
    }
    const ch = [1, 3, 5].map((i) => n3(Math.min(1.6, (parseInt(team.slice(i, i + 2), 16) / 255) * 1.35)));
    defs.insertAdjacentHTML('beforeend', `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${ch[0]} 0 0 0 0 0 ${ch[1]} 0 0 0 0 0 ${ch[2]} 0 0 0 0 0 1 0"/></filter>`);
    return id;
  }
  const paintUrl = (f) => (/^(data:|https?:|\/)/.test(f) ? f : paintRoot + f);

  // ---------- instancja stylu ----------
  // cfg (wszystko poza bones i parts ma wartości domyślne; pełny opis: docs/RIG.md §KISRig.create):
  //   ns        przedrostek: klasa korzenia lalki, nazwy @keyframes (`${ns}-<klip>-<kość>`), zmienne --${ns}-t/-d/-s
  //   pfx       przedrostek klas kości i części: `${pfx}-<kość>`, `${pfx}p-…` rekwizyt, `${pfx}s` strój, `${pfx}b-` część
  //   scope     selektor stylu przed każdą regułą, np. 'html[data-theme="antyk"]' ('' — bez zakresu)
  //   theme     klucz stylu: instancja liczy widok i pary tylko, gdy <html data-theme> to ten styl
  //   tag       nazwa w ostrzeżeniach konsoli; styleId  id arkusza <style>; css  dodatkowy stały CSS w arkuszu
  //   baseCss   true: silnik sam dopisuje stałe reguły lalki (transform-box, ukryte rekwizyty, pauza poza ekranem…)
  //   bones()   wymiary szkieletu (docs/RIG.md §Szkielet); parts()  { sets: { base, <status>, <strój> }, props }
  //   drawPart(part, ctx)  znacznik części; domyślnie wektor: part.svg (napis albo funkcja ctx) w <g class=…>
  //   propPart(p, ctx)     rekwizyt bez svg (p.src); skipProps(clip, ctx)  pomija rekwizyty klipu w danej lalce
  //   kinds     klasy .w dla tempa: { hero: 'hero', helper: 'peltast' }; variants  liczba wariantów (4)
  //   pairs     [['spar-a', 'spar-b'], …]: role stanowisk pary (data-paired, klipy z sync)
  //   tiers     statusy pokazywane razem w podglądzie (dev/rig.html?tier=all), domyślnie poor, modest, rich
  //   onScan(g, view)      widok mapy: woła się dla każdej postaci po ustaleniu, czy jest na ekranie
  //   render: { defaults, tierOf, alt, layers, shadow, defaultColor, tool, ctx }  haki render() (docs/RIG.md §render)
  //   root      klasa korzenia lalki w selektorach klipów (domyślnie ns); rootClass  dodatkowe klasy korzenia ('rig')
  //   cls       nadpisanie przedrostków klas: { bone, prop, set, base, tier }
  //   passes    np. ['ol', 'fill']: ta sama hierarchia kości budowana raz na przebieg (<g class="<ns>-<przebieg>">)
  //   extraBones  kości stylu: [{ id, parent, before|after, at, fmt, auto(pose, joints, info), channel, part, rest, tol }]
  //   lazySets  true: grupy strojów czynności w DOM tylko, gdy klip z ich strojem pasuje do lalki (§leniwe stroje);
  //             onSetAttach(el) / onSetDetach(el)  haki stylu przy przypięciu i odpięciu grupy
  //   toolSlot  'N' albo 'F': jedno <g class="tool"> (ładunek silnika, figure.tool) w dłoni tej strony, nad dłonią
  function create(cfg = {}) {
    const ns = cfg.ns || 'rig';
    const pfx = cfg.pfx || ns;
    const root = cfg.root || ns;
    const rootClass = cfg.rootClass ? `${cfg.rootClass} ` : '';
    const passes = cfg.passes?.length ? cfg.passes : null;
    const toolSlot = cfg.toolSlot || '';
    const extraBones = () => (typeof cfg.extraBones === 'function' ? cfg.extraBones() : cfg.extraBones) || [];
    const scope = cfg.scope ? `${cfg.scope} ` : '';
    const tag = cfg.tag || 'KISRig';
    const kinds = { hero: 'hero', helper: 'peltast', ...(cfg.kinds || {}) };
    const VARIANTS = cfg.variants || 4;
    const gaitActs = cfg.gaitActs || ['walk', 'carry'];
    const parts = typeof cfg.parts === 'function' ? cfg.parts : () => cfg.parts || { sets: {} };
    const C = { bone: `${pfx}-`, prop: `${pfx}p`, set: `${pfx}s`, base: `${pfx}b`, tier: `${ns}-`, ...(cfg.cls || {}) }; // przedrostki klas
    const active = () => !cfg.theme || !hasDom() || document.documentElement?.dataset?.theme === cfg.theme;

    // ---------- części ----------
    const sideKey = (set, key, side) => set?.[key + side] || null;
    // Część zestawu dla strony N albo F: własna ua/uaN/uaF; strona dalsza bez własnej części bierze `far` (obraz z
    // przyrostkiem _far, gdy część to plik f), a część wektorowa ta sama, z side 'F' w ctx rysowania.
    function pickSide(set, key, side) {
      if (!set) return null;
      const own = sideKey(set, key, side);
      if (own) return own;
      const common = set[key] || (side === 'F' ? set[`${key}N`] : null);
      if (!common) return null;
      if (side !== 'F') return common;
      if (common.f) return { ...common, f: common.far || common.f.replace(/\.webp$/, '_far.webp'), far: undefined };
      return common.far && typeof common.far === 'object' ? common.far : common;
    }
    function partOf(setName, key, side, withBase = true) {
      const P = parts();
      return pickSide(P.sets?.[setName], key, side) || (withBase ? pickSide(P.sets?.base, key, side) : null);
    }

    let sk = null; // szkielet policzony z bones
    function skeleton() {
      if (sk) return sk;
      const b = typeof cfg.bones === 'function' ? cfg.bones() : cfg.bones;
      if (!b) return null;
      const { ankle, grip: palm } = b;
      // hipStand: miednica w pozie stojącej; torsoAt: staw pasa względem miednicy.
      sk = { ...b, ankle, palm, stand: b.hipStand[1], waist: b.torsoAt };
      return sk;
    }

    // Domyślne rysowanie części: wektor. svg to napis albo funkcja ({ team, tier, seed, side, key, bone, mirrored }).
    function vectorPart(part, ctx) {
      const body = typeof part.svg === 'function' ? part.svg(ctx) || '' : part.svg || '';
      return `<g${ctx.cls ? ` class="${ctx.cls}"` : ''}>${body}</g>`;
    }
    const drawRaw = (part, ctx) => (cfg.drawPart || vectorPart)(part, ctx);
    // Część malowana (cfg.paint → { items: { klucz: { f, x, y, w, h, d? } } }): ten sam <g> części, w środku obraz;
    // przebieg obrysu 'ol' zostaje wektorem. KISRig.collecting: zbiera znaczniki części dla tools/rig/paint/bake.cjs.
    const drawPart = (part, ctx) => {
      const s = drawRaw(part, ctx);
      if (!s || (!cfg.paint && !PAINT.collecting) || ctx?.pass === 'ol') return s;
      const team = /^#[0-9a-f]{6}$/i.test(ctx?.team || '') ? ctx.team : '';
      // Klucz z rysunku w barwie wzorcowej (odcienie liczone z barwy drużyny też są wtedy wspólne dla wszystkich drużyn).
      const redraw = (t) => drawRaw(part, paintCtx(ctx, t));
      const key = team ? paintKey(redraw(PAINT_TEAM), PAINT_TEAM) : paintKey(s, team);
      if (PAINT.collecting && !PAINT.collected.has(key)) {
        PAINT.collected.set(key, { key, svg: team ? paintNorm(redraw(PAINT_TEAM), PAINT_TEAM) : s, theme: cfg.theme || '', draw: team ? redraw : () => s });
      }
      const it = cfg.paint ? cfg.paint()?.items?.[key] : null;
      if (!it) return s;
      const open = s.startsWith('<g') ? s.slice(0, s.indexOf('>') + 1) : '<g>';
      const box = `x="${n3(it.x)}" y="${n3(it.y)}" width="${n3(it.w)}" height="${n3(it.h)}" preserveAspectRatio="none"`;
      const dye = it.d && team ? `<image href="${paintUrl(it.d)}" ${box} filter="url(#${paintFilter(team)})"/>` : '';
      return `${open}<image href="${paintUrl(it.f)}" ${box}/>${dye}</g>`;
    };

    // ---------- rekwizyty ----------
    const propCls = (clip, name) => `${C.prop}-${clip}-${name}`.replace(/[^\w-]/g, '_');
    function propBody(p, ctx) {
      if (typeof p.svg === 'function') return p.svg(ctx) || '';
      if (p.svg) return p.svg;
      if (cfg.propPart) return cfg.propPart(p, ctx) || '';
      const P = parts();
      const part = P.props?.[p.src] || P.sets?.props?.[p.src];
      return part ? drawPart(part, { ...ctx, cls: '', later: ctx?.bake }) : '';
    }
    function propTag(clip, name, p, ctx) {
      const t = [];
      if (p.at) t.push(`translate(${p.at[0]},${p.at[1]})`);
      if (p.rot) t.push(`rotate(${p.rot})`);
      if (p.scale) t.push(`scale(${p.scale})`);
      const inner = `<g class="${C.prop} ${propCls(clip, name)}">${propBody(p, ctx)}</g>`;
      return t.length ? `<g transform="${t.join(' ')}">${inner}</g>` : inner;
    }

    // ---------- rejestr i kompilacja ----------
    const clips = new Map();
    let dirty = true;
    let styleEl = null;
    const warned = new Set();
    const warnOnce = (msg) => {
      if (warned.has(msg)) return;
      warned.add(msg);
      console.warn(msg);
    };

    function clip(name, def) {
      clips.set(name, { ...def, name });
      dirty = true;
      return api;
    }

    // Selektory korzeni lalki dla klipów: klip bez v działa dla wszystkich wariantów, a czynność z klipami tylko dla części
    // wariantów rozdaje je kolejno na pozostałe, żeby żaden wariant nie spadł na idle.
    // where: dodatkowy warunek na postaci (np. '[data-role="bag"]', rola stanowiska z CONTRACT §4.3). Klipy z tym samym
    // where tworzą własną grupę wariantów, a dłuższy selektor wygrywa z grupą bez warunku.
    function routeClips() {
      const byAct = new Map();
      const routes = new Map();
      for (const c of clips.values()) {
        if (c.selector) {
          routes.set(c.name, [scope + c.selector]);
          continue;
        }
        for (const act of [].concat(c.act ?? c.name)) {
          const key = `${act}\n${c.where || ''}`;
          if (!byAct.has(key)) byAct.set(key, []);
          byAct.get(key).push(c);
        }
      }
      const put = (c, sel) => {
        if (!routes.has(c.name)) routes.set(c.name, []);
        routes.get(c.name).push(scope + sel);
      };
      for (const [key, list] of byAct) {
        const [act, where] = key.split('\n');
        if (act === '*') {
          put(list[list.length - 1], `.${root}`);
          continue;
        }
        const w = `.w.act-${act}${where}`;
        const withV = list.filter((c) => c.v != null);
        const plain = list.filter((c) => c.v == null);
        if (!withV.length) {
          put(plain[plain.length - 1], `${w} .${root}${where ? '[data-v]' : ''}`);
          continue;
        }
        const pool = [...new Set(withV.map((c) => c.v))].sort();
        for (let v = 0; v < VARIANTS; v++) {
          const own = withV.filter((c) => c.v === v).pop();
          const c = own || plain[plain.length - 1] || withV.filter((x) => x.v === pool[v % pool.length]).pop();
          put(c, `${w} .${root}[data-v="${v}"]`);
        }
      }
      return routes;
    }

    // Kość stylu: zapis (XFMT albo własna funkcja) i jej wartość w próbce. auto(pose, joints, info) liczy przebieg
    // z rozwiązanej pozy (pose ma też kanał kości); bez auto wartość to kanał klipu; bez obu kość stoi w rest.
    function xspec(e) {
      if (typeof e.fmt === 'function') return { f: e.fmt, rest: e.rest || [0], tol: e.tol || [0.3], ang: e.angles || [] };
      const B = XFMT[e.fmt || 'rotate'] || XFMT.rotate;
      return { f: B.f, rest: e.rest || B.rest, tol: e.tol || B.tol, ang: e.angles || B.ang };
    }
    function extraVal(e, sp, p, joints, bones, S, info) {
      let v = e.auto ? e.auto(p, joints, { ...info, bones, S, inHip: (pt) => rotv(sub(pt, p.hip), -p.hipa) }) : null;
      if (v == null && e.channel) v = p[e.channel];
      if (v == null) return sp.rest.slice();
      v = [].concat(v);
      return Array.from({ length: Math.max(sp.rest.length, v.length) }, (_, i) => v[i] ?? sp.rest[i] ?? 0);
    }

    function compileClip(c, selectors, S) {
      const X = extraBones();
      const XS = new Map(X.map((e) => [e.id, xspec(e)]));
      const K = normalize(c.name, c, S, tag, gaitActs, X.map((e) => e.channel).filter(Boolean));
      const dur = K[K.length - 1].t;
      const step = Math.min(1 / 30, dur / 200);
      const times = new Set();
      const n = Math.ceil(dur / step);
      for (let i = 0; i <= n; i++) times.add(Math.round(((i * dur) / n) * 1e5) / 1e5);
      for (const k of K) times.add(Math.round(k.t * 1e5) / 1e5);
      const T = [...times].sort((a, b) => a - b);
      const forced = K.map((k) => T.indexOf(Math.round(k.t * 1e5) / 1e5));
      const far = {}; // największe przekroczenie zasięgu na łańcuch: jedno ostrzeżenie na klip, nie jedno na próbkę
      const warn = (chain, over) => { far[chain] = Math.max(far[chain] || 0, over); };
      const series = {};
      // Miednica ustępuje stopom poza zasięgiem (hipDrop). Klip ze stojącą miednicą dostaje jedno, stałe obniżenie
      // (największe z próbek), żeby miednica nie zaczęła się ruszać i nie przybyło animacji.
      const samples = T.map((t) => sampleKeys(K, t));
      const drops = samples.map((p) => hipDrop(p, S));
      const still0 = samples.every((p) => Math.abs(p.hip[0] - samples[0].hip[0]) < 0.01 && Math.abs(p.hip[1] - samples[0].hip[1]) < 0.01);
      const dMax = Math.max(...drops);
      samples.forEach((p, i) => {
        const d = still0 ? dMax : drops[i];
        if (d) p.hip = [p.hip[0], p.hip[1] + d];
      });
      samples.forEach((p, i) => {
        const t = T[i];
        const { bones, joints } = solve(p, S, warn);
        for (const b in bones) (series[b] ||= []).push(bones[b].slice());
        for (const e of X) (series[e.id] ||= []).push(extraVal(e, XS.get(e.id), p, joints, bones, S, { clip: c.name, t, dur }));
      });
      for (const [chain, over] of Object.entries(far)) warnOnce(`[${tag}] ${c.name}: cel ${chain} poza zasięgiem, najwięcej o ${over.toFixed(2)} u`);
      c.solved = { K, dur, hipFix: still0 ? dMax : null };
      const id = `${ns}-${c.name}`.replace(/[^\w-]/g, '_');
      const vT = `var(--${ns}-t)`;
      let frames = '';
      let rules = '';
      let still = '';
      const all = (suffix) => selectors.map((s) => `${s} ${suffix}`).join(',');
      // sync: klip pary (sparing) — wszyscy w tej samej fazie, bez losowego przesunięcia i tempa postaci (pairs() niżej).
      const delay = c.sync ? '0s' : `var(--${ns}-d,0s)`;
      for (const b in series) {
        const V = series[b];
        const xs = XS.get(b);
        const fmt = xs ? xs.f : (v) => fmtBone(b, v);
        unwrap(V, xs ? xs.ang : angleDims(b));
        let tol = (xs ? xs.tol : TOL[b]) || [0.3];
        if (V[0].length > tol.length) tol = [...tol, ...Array(V[0].length - tol.length).fill(0.01)]; // np. root z face
        const fixed = V.every((v) => v.every((x, d) => Math.abs(x - V[0][d]) < tol[d]));
        const first = fmt(V[0]);
        if (fixed) {
          still += `${all(`.${C.bone}${b}`)}{animation:none;transform:${first}}`;
          continue;
        }
        const idx = simplify(T, V, tol, forced);
        const name = `${id}-${b}`;
        frames += `@keyframes ${name}{${idx.map((i) => `${n2((T[i] / dur) * 100)}%{transform:${fmt(V[i])}}`).join('')}}`;
        rules += `${all(`.${C.bone}${b}`)}{animation:${name} ${vT} linear ${delay} infinite}`;
        still += `${all(`.${C.bone}${b}`)}{transform:${first}}`;
      }
      // Rekwizyty: widoczne tylko w swojej czynności; show/hide skokowo (visibility ze steps), anim to własne @keyframes.
      const shown = new Map(); // nazwa → przełączenia [{ t, on }]
      for (const k of K) {
        for (const p of k.show) (shown.get(p) || shown.set(p, []).get(p)).push({ t: k.t, on: true });
        for (const p of k.hide) (shown.get(p) || shown.set(p, []).get(p)).push({ t: k.t, on: false });
      }
      for (const [pname, p] of Object.entries(c.props || {})) {
        const cls = `.${propCls(c.name, pname)}`;
        const anim = [];
        rules += `${all(cls)}{display:inline}`;
        still += `${all(cls)}{display:inline}`;
        const sw = (shown.get(pname) || []).sort((a, b) => a.t - b.t);
        if (sw.length) {
          const start = sw[0].t <= 0 ? sw[0].on : !sw[0].on;
          const stops = [[0, start], ...sw.map((x) => [(x.t / dur) * 100, x.on])];
          const nm = `${id}-v-${pname}`.replace(/[^\w-]/g, '_');
          frames += `@keyframes ${nm}{${stops.map(([q, on]) => `${n3(q)}%{visibility:${on ? 'visible' : 'hidden'}}`).join('')}100%{visibility:${sw[sw.length - 1].on ? 'visible' : 'hidden'}}}`;
          anim.push(`${nm} ${vT} steps(1,end) ${delay} infinite`);
          still += `${all(cls)}{visibility:${start ? 'visible' : 'hidden'}}`;
        }
        if (p.anim) {
          const nm = `${id}-a-${pname}`.replace(/[^\w-]/g, '_');
          frames += `@keyframes ${nm}{${Object.entries(p.anim).map(([q, tr]) => `${q}{transform:${tr}}`).join('')}}`;
          anim.push(`${nm} ${vT} linear ${delay} infinite`);
        }
        if (anim.length) rules += `${all(cls)}{animation:${anim.join(',')}}`;
      }
      // Dodatek stroju (set): części zestawu zastępują części statusu; głowa i stopy zostają ze statusu.
      let shows = null; // strój, który ten klip pokazuje (cfg.lazySets: te same selektory decydują, kiedy jest w DOM)
      if (c.set) {
        const set = parts().sets?.[c.set];
        if (set) {
          shows = c.set;
          still += `${all(`.${C.set}-${c.set}`)}{display:inline}`;
          for (const bone of [...SET_BONES, ...LAYER_BONES, ...X.map((e) => ({ id: e.id, key: e.part || e.id, side: '' }))]) {
            if (partOf(c.set, bone.key, bone.side, false)) still += `${all(`.${C.base}-${bone.id}`)}{display:none}`;
          }
        }
      }
      // sync i durHero/durHelper: stałe tempo (bez --s postaci). gait: czas mnożony przez --<ns>-tm (domyślnie 1), żeby
      // styl mógł dopasować krok do skali postaci (stopa bez poślizgu) zwykłą regułą CSS.
      const ownTempo = c.durHero || c.durHelper || c.sync;
      const sec = (d) => (c.gait ? `calc(${d}s * var(--${ns}-tm,1))` : `${d}s`);
      let tempo = `${selectors.join(',')}{--${ns}-t:${ownTempo ? sec(dur) : `calc(${dur}s / var(--${ns}-s,1)${c.gait ? ` * var(--${ns}-tm,1)` : ''})`}}`;
      const kind = (cl) => selectors.map((s) => s.replace('.w.', `.w.${cl}.`)).join(',');
      if (c.durHero) tempo += `${kind(kinds.hero)}{--${ns}-t:${sec(c.durHero)}}`;
      if (c.durHelper) tempo += `${kind(kinds.helper)}{--${ns}-t:${sec(c.durHelper)}}`;
      return { frames, rules, still, tempo, shows };
    }

    // Stałe reguły lalki (gdy styl nie ma własnego arkusza jak themes/ateny/rig/rig.css), w zakresie stylu.
    function baseCss() {
      const r = `${scope}.${root}`;
      return `${r} g{transform-box:view-box;transform-origin:0 0}`
        + `${r} .${C.prop},${r} .${C.set}{display:none}`
        + `${scope}.w[transform*="scale(-"] .${ns}-flip{transform:scaleX(-1)}`
        + `${scope}.w .${root}{will-change:contents}`
        + `${scope}.w.${ns}-off .${root} g{animation-play-state:paused!important}`;
    }

    // Liczy klipy (po wczytaniu wszystkich plików) i podmienia arkusz. Bez szkieletu nie robi nic.
    function compile() {
      const S = skeleton();
      if (!S) return false;
      dirty = false;
      const routes = routeClips();
      let frames = '';
      let rules = '';
      let still = '';
      let tempo = '';
      // Klip dla wszystkich czynności ma najniższą swoistość i idzie pierwszy: resztę nadpisują własne klipy czynności.
      const any = `${scope}.${root}`;
      const order = [...routes.keys()].sort((a, b) => (routes.get(b)[0] === any) - (routes.get(a)[0] === any));
      const shown = new Map(); // strój → selektory korzeni klipów, które go pokazują (reguła display:inline wyżej)
      for (const name of order) {
        const c = clips.get(name);
        if (!c.keys?.length || !c.dur) {
          console.warn(`[${tag}] ${name}: klip bez keys albo dur`);
          continue;
        }
        try {
          const r = compileClip(c, routes.get(name), S);
          frames += r.frames;
          rules += r.rules;
          still += r.still;
          tempo += r.tempo;
          if (r.shows) shown.set(r.shows, [...(shown.get(r.shows) || []), ...routes.get(name)]);
        } catch (e) {
          console.error(`[${tag}] ${name}: błąd kompilacji`, e);
        }
      }
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = cfg.styleId || `${ns}-clips`;
        document.head.append(styleEl);
      }
      // Poza klatkami animacji zostaje poza z t = 0: przy ograniczonym ruchu czynność jest czytelna bez ruchu.
      const fixed = `${cfg.baseCss ? baseCss() : ''}${cfg.css || ''}`;
      styleEl.textContent = `${tempo}${still}${fixed}@media (prefers-reduced-motion: no-preference){${frames}${rules}}`;
      lazyCompiled(shown);
      return true;
    }

    // Poza klipu w ułamku pętli u (0…1): stawy w u względem korzenia.
    function poseAt(name, u) {
      if (dirty) compile();
      const c = clips.get(name);
      const S = skeleton();
      if (!c?.solved || !S) return null;
      const { K, dur } = c.solved;
      const t = ((u % 1) + 1) % 1 * dur;
      const p = sampleKeys(K, t);
      const drop = c.solved.hipFix ?? hipDrop(p, S);
      if (drop) p.hip = [p.hip[0], p.hip[1] + drop];
      const { joints, bones } = solve(p, S);
      const out = { ...joints, root: p.root, rot: p.rot };
      if (p.face != null) out.face = p.face;
      const X = extraBones();
      if (X.length) { // kości stylu: wartości tak jak w @keyframes (np. [x, y, kąt, sx, sy] peleryny)
        out.extra = {};
        for (const e of X) out.extra[e.id] = extraVal(e, xspec(e), p, joints, bones, S, { clip: name, t, dur });
      }
      return out;
    }

    // ---------- leniwe stroje czynności (cfg.lazySets) ----------
    // Lalka niesie części wszystkich strojów, w które może trafić, a pokazuje je reguła klipu (`<trasa> .${C.set}-<strój>`
    // {display:inline}). Bez tego dziesiątki ukrytych <image> na postać kosztują węzły, styl i pamięć. Z cfg.lazySets
    // grupa stroju (.${C.set}, najwyższa w swojej lalce) jest w DOM tylko wtedy, gdy któraś trasa klipu z tym strojem
    // pasuje do lalki; poza tym w jej miejscu stoi pusty komentarz. Te same selektory co reguła CSS, więc obraz jest ten
    // sam. MutationObserver na dokumencie: nowe lalki (innerHTML postaci) i zmiana class albo atrybutów z tras (data-role,
    // data-paired…) na przodkach lalki. Zwrotka obserwatora idzie w mikrozadaniu po zmianie, przed liczeniem stylu
    // i malowaniem, więc strój jest na miejscu już w pierwszej klatce klipu. Przy KISRig.collecting (bake) wszystko w DOM.
    //   cfg.onSetAttach(el), cfg.onSetDetach(el)  haki stylu (np. barwienie: obrazy poza DOM nie dostają nowego href)
    const lazyOn = !!cfg.lazySets && hasDom() && typeof MutationObserver === 'function' && typeof document.createComment === 'function';
    const setCls = `.${C.set}`;
    const rootSel = `.${root}`;
    let lazyRules = null; // strój → { rootSel: trasy korzeni | null, nodeSel: selektor rodzica grupy (trasa albo jej potomek) }
    let lazyMo = null;
    let lazyAttrs = '';
    let lazyTokens = null; // klasy z tras strojów (null: trasa czyta [class…], każda zmiana klasy się liczy)
    const lazyState = new WeakMap(); // korzeń lalki → [{ el, ph, names }]
    const lazySig = new WeakMap(); // korzeń lalki → stan przodków przy ostatniej synchronizacji
    let lazyVer = 0;
    let lazyAttrList = [];
    let lazySibling = false; // trasa z + albo ~ czyta rodzeństwo: wtedy bez skrótu przez stan przodków
    // Trasa kończy się korzeniem lalki (ostatni człon selektora ma klasę korzenia): wtedy wystarczy dopasować korzeń.
    const endsAtRoot = (sel) => {
      let x = sel;
      for (let i = 0; i < 4; i++) x = x.replace(/\([^()]*\)/g, '()');
      const last = x.trim().split(/\s*[\s>+~]\s*/).pop() || '';
      return new RegExp(`\\.${root.replace(/[^\w-]/g, '\\$&')}(?![\\w-])`).test(last) && !/,/.test(x);
    };
    function lazyCompiled(shown) {
      if (!cfg.lazySets) return;
      lazyRules = new Map();
      lazyVer++;
      lazySibling = false;
      const attrs = new Set(['class']);
      lazyTokens = new Set();
      for (const [name, sels] of shown) {
        const all = sels.every(endsAtRoot);
        lazyRules.set(name, { rootSel: all ? sels.join(',') : null, nodeSel: all ? null : sels.flatMap((x) => [x, `${x} *`]).join(',') });
        for (const x of sels) for (const m of x.matchAll(/\[([\w-]+)/g)) attrs.add(m[1]);
        for (const x of sels) for (const m of x.matchAll(/\.([\w-]+)/g)) lazyTokens?.add(m[1]);
        if (sels.some((x) => /\[class\b/.test(x))) lazyTokens = null;
        if (sels.some((x) => /[+~]/.test(x.replace(/\[[^\]]*\]|\([^()]*\)/g, '')))) lazySibling = true;
      }
      lazyAttrList = [...attrs].filter((a) => a !== 'class');
      if (!lazyOn) return; // bez DOM (testy w vm): same reguły
      const want = [...attrs].sort().join(',');
      if (!lazyMo) {
        lazyMo = new MutationObserver(lazyMutations);
        lazyAttrs = '';
      }
      if (want !== lazyAttrs) {
        lazyAttrs = want;
        lazyMo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: [...attrs] });
      }
      lazySyncAll(); // nowe klipy po pierwszym rysunku: lalki już w dokumencie dostają właściwe stroje
    }
    function lazyEntries(r) {
      let list = lazyState.get(r);
      if (list) return list;
      list = [];
      const pre = `${C.set}-`;
      for (const el of r.querySelectorAll(setCls)) {
        if (el.closest(rootSel) !== r) continue; // grupa innej lalki w środku
        const up = el.parentElement?.closest(setCls);
        if (up && r.contains(up)) continue; // grupa w grupie: idzie razem z zewnętrzną
        const names = [...el.classList].filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length));
        list.push({ el, ph: null, names });
      }
      lazyState.set(r, list);
      return list;
    }
    function lazyNeeded(e, memo) {
      if (PAINT.collecting) return true;
      const p = e.el.parentNode || e.ph?.parentNode;
      if (!p || p.nodeType !== 1) return false;
      for (const n of e.names) {
        const rule = lazyRules.get(n);
        if (!rule) continue;
        if (rule.nodeSel) { if (p.matches(rule.nodeSel)) return true; continue; }
        // korzenie lalki nad grupą (zwykle jeden): czy któryś pasuje do trasy stroju
        for (let x = p.closest(rootSel); x; x = x.parentElement?.closest(rootSel)) {
          let m = memo.get(x);
          if (!m) memo.set(x, (m = new Map()));
          if (!m.has(n)) m.set(n, x.matches(rule.rootSel));
          if (m.get(n)) return true;
        }
      }
      return false;
    }
    // Wszystko, co trasy strojów mogą czytać na korzeniu i jego przodkach: znacznik, id, klasy z tras i atrybuty z tras.
    // Ten sam stan = te same stroje, więc przestawienie postaci w warstwie (sortowanie głębi co klatkę) nic nie kosztuje.
    function lazyStateOf(r) {
      let g = `${lazyVer}|${PAINT.collecting ? 1 : 0}`;
      for (let x = r; x && x.nodeType === 1; x = x.parentNode) {
        const c = x.getAttribute('class') || '';
        g += `/${x.localName}#${x.id}.${lazyTokens ? c.split(/\s+/).filter((w) => lazyTokens.has(w)).join('.') : c}`;
        for (const a of lazyAttrList) { const v = x.getAttribute(a); if (v !== null) g += `[${a}=${v}]`; }
      }
      return g;
    }
    function lazySync(r) {
      if (!lazyRules || !r.isConnected) return;
      const sig = lazySibling ? '' : lazyStateOf(r);
      if (sig && lazySig.get(r) === sig) return;
      lazySig.set(r, sig);
      const memo = new Map();
      for (const e of lazyEntries(r)) {
        const want = lazyNeeded(e, memo);
        if (want && !e.el.parentNode && e.ph?.parentNode) {
          e.ph.replaceWith(e.el);
          cfg.onSetAttach?.(e.el);
        } else if (!want && e.el.parentNode) {
          e.ph ||= document.createComment('');
          e.el.replaceWith(e.ph);
          cfg.onSetDetach?.(e.el);
        }
      }
    }
    // Kontrola (dev, pomiary): ile grup strojów w dokumencie jest w złym stanie (potrzebna, a odpięta, albo odwrotnie).
    function lazyCheck() {
      if (!lazyOn || !lazyRules || !active()) return { roots: 0, sets: 0, attached: 0, wrong: 0 };
      const o = { roots: 0, sets: 0, attached: 0, wrong: 0 };
      for (const r of document.getElementsByClassName(root)) {
        o.roots++;
        const memo = new Map();
        for (const e of lazyEntries(r)) {
          o.sets++;
          const on = !!e.el.parentNode;
          if (on) o.attached++;
          if (on !== lazyNeeded(e, memo)) o.wrong++;
        }
      }
      return o;
    }
    function lazySyncAll() {
      if (!lazyOn || !lazyRules || !active()) return;
      for (const r of [...document.getElementsByClassName(root)]) lazySync(r);
      lazyMo?.takeRecords(); // własne podmiany węzłów
    }
    function lazyMutations(recs) {
      if (!active()) return;
      if (dirty) compile(); // nowy klip: kompilacja woła lazySyncAll
      if (!lazyRules) return;
      const todo = new Set();
      const add = (n) => {
        if (n.nodeType !== 1) return;
        if (n.classList.contains(root)) todo.add(n);
        for (const r of n.getElementsByClassName(root)) todo.add(r);
      };
      // Zmiana klasy bez klasy z tras (np. ${ns}-off z widoku mapy, zaznaczenie) nie zmienia strojów: bez szukania lalek.
      const words = (v) => new Set((v || '').split(/\s+/).filter((w) => lazyTokens.has(w)));
      const classMatters = (m) => {
        if (!lazyTokens) return true;
        const a = words(m.oldValue);
        const b = words(m.target.getAttribute('class'));
        if (a.size !== b.size) return true;
        for (const w of a) if (!b.has(w)) return true;
        return false;
      };
      for (const m of recs) {
        if (m.type === 'childList') for (const n of m.addedNodes) add(n);
        else if (m.attributeName !== 'class' || classMatters(m)) add(m.target);
      }
      for (const r of todo) lazySync(r);
      lazyMo.takeRecords(); // własne podmiany węzłów (dodane grupy strojów nie mają lalek w środku)
    }

    // ---------- budowa lalki ----------
    const usedSets = () => [...new Set([...clips.values()].map((c) => c.set).filter(Boolean))].filter((s) => parts().sets?.[s]);

    // Lalka bez cienia i flagi: { tier, team, seed } → { body, propsB, propsF }. Hierarchia kości:
    // root > hip > [torsoB?, armF > uaF > faF > handF, thighF > shinF > footF, thighN > …, skirt,
    //               torso > (head, uaN > faN > handN, torsoF?)], plus kości stylu (cfg.extraBones) wpięte przy rodzicu.
    // hero, tool (znacznik ładunku do <g class="tool">), ctx (pola dokładane do ctx części i rekwizytów) są opcjonalne.
    function puppet({ tier = 'modest', team, seed = 0, mirrored = false, hero, tool = '', ctx: more } = {}) {
      if (dirty) compile();
      const S = skeleton();
      if (!S) return '';
      const sets = usedSets();
      const X = extraBones();
      const slots = { toolN: '', toolF: '', toolNf: '', toolFf: '', propsB: '', propsF: '' };
      const own = { ...(hero !== undefined ? { hero } : {}), ...(more || {}) };
      const ctx = { team, tier, seed, mirrored, bake: true, ...own };
      for (const c of clips.values()) {
        if (cfg.skipProps?.(c, ctx)) continue;
        for (const [name, p] of Object.entries(c.props || {})) {
          const where = p.slot ? `${p.slot}${p.front ? 'f' : ''}` : p.z || 'propsF';
          if (where in slots) slots[where] += propTag(c.name, name, p, ctx);
        }
      }
      const at = (x, y, body) => `<g transform="translate(${n3(x)},${n3(y)})">${body}</g>`;
      const boneG = (id, body) => `<g class="${C.bone}${id}">${body}</g>`;
      const last = passes ? passes[passes.length - 1] : undefined;

      // Jeden przebieg całej hierarchii (pass: nazwa przebiegu z cfg.passes albo undefined). Rekwizyty w dłoniach
      // i slot ładunku są tylko w ostatnim przebiegu.
      function build(pass) {
        const lastPass = pass === last;
        const pctx = (extra) => ({ team, tier, seed, mirrored, ...own, ...(passes ? { pass } : {}), ...extra });
        // Część statusu i części strojów czynności (domyślnie schowane) kości id → [pod dziećmi, nad dziećmi]; część
        // z layer: 'over' rysuje się po dzieciach kości.
        const img = (id, key, side, quiet) => {
          const part = partOf(tier, key, side);
          if (!part && !quiet) warnOnce(`[${tag}] brak części ${key}${side}`);
          let u = '';
          let o = '';
          const put = (pt, html) => { if (pt.layer === 'over') o += html; else u += html; };
          if (part) put(part, drawPart(part, pctx({ cls: `${C.base}-${id}`, bone: id, key, side, later: false })));
          for (const set of sets) {
            if (key === 'head' || key === 'foot') continue;
            const sp = partOf(set, key, side, false);
            if (sp) put(sp, drawPart(sp, pctx({ cls: `${C.set} ${C.set}-${set}`, bone: id, key, side, set, later: true })));
          }
          return [u, o];
        };
        // Kości stylu rodzica: przed (before) albo po (after) nazwanym dziecku, bez tego na końcu (pod warstwą over).
        const place = (parent, list) => {
          const ex = X.filter((e) => (e.parent || 'hip') === parent);
          const out = list.slice();
          for (const e of ex) {
            let i = out.length;
            const j = out.findIndex((x) => x[0] === (e.before || e.after));
            if (j >= 0 && (e.before || e.after)) i = e.before ? j : j + 1;
            out.splice(i, 0, [e.id, extraNode(e)]);
          }
          return out.map((x) => x[1]).join('');
        };
        const node = (id, key, side, before = [], after = [], quiet = false) => {
          const [u, o] = key ? img(id, key, side, quiet) : ['', ''];
          return boneG(id, place(id, [...before, ['part', u], ...after]) + o);
        };
        function extraNode(e) {
          const body = node(e.id, e.part || e.id, '', [], [], true);
          return e.at ? at(e.at[0], e.at[1], body) : body;
        }
        const hats = sets.map((set) => {
          const hat = parts().sets[set]?.hat;
          return hat ? drawPart(hat, pctx({ cls: `${C.set} ${C.set}-${set}`, bone: 'head', key: 'hat', side: '', set, later: true })) : '';
        }).join('');
        const palm = (side, body) => (body && lastPass ? at(S.palm[0], S.palm[1], `<g class="slot-tool${side}">${body}</g>`) : '');
        const load = (side) => (toolSlot === side && lastPass ? [['tool', at(S.palm[0], S.palm[1], `<g class="tool">${tool || ''}</g>`)]] : []);
        const hand = (side) => at(0, S.fa, node(`hand${side}`, 'hand', side, [[`tool${side}`, palm(side, slots[`tool${side}`])]],
          [[`tool${side}f`, palm(side, slots[`tool${side}f`])], ...load(side)]));
        const arm = (side) => node(`ua${side}`, 'ua', side, [], [[`fa${side}`, at(0, S.ua, node(`fa${side}`, 'fa', side, [], [[`hand${side}`, hand(side)]]))]]);
        const leg = (side, hip) => at(hip[0], hip[1], node(`thigh${side}`, 'thigh', side, [], [[`shin${side}`, at(0, S.thigh,
          node(`shin${side}`, 'shin', side, [], [[`foot${side}`, at(0, S.shin, node(`foot${side}`, 'foot', side))]]))]]));
        // Warstwy tułowia (LAYER_BONES): tylko gdy styl ma takie części.
        const layer = (key) => img(key, key, '', true).join('');
        const back = layer('torsoB');
        const front = layer('torsoF');
        const head = node('head', 'head', '', [], [['hat', hats]]);
        const torso = at(S.waist[0], S.waist[1], node('torso', 'torso', '', [], [
          ['head', at(S.neck[0], S.neck[1], head)],
          ['uaN', at(S.shoulderN[0], S.shoulderN[1], arm('N'))],
          ...(front ? [['torsoF', front]] : []),
        ]));
        // Spódnica ma staw na miednicy, więc stoi w początku kości hip.
        const hip = node('hip', null, '', [
          ...(back ? [['torsoB', at(S.waist[0], S.waist[1], boneG('torso', back))]] : []),
          ['armF', node('armF', null, '', [['uaF', arm('F')]])],
          ['thighF', leg('F', S.hipF)],
          ['thighN', leg('N', S.hipN)],
          ['skirt', node('skirt', 'skirt', '')],
          ['torso', torso],
        ]);
        return node('root', null, '', [['hip', hip]]);
      }
      const body = passes ? passes.map((pass) => `<g class="${ns}-${pass}">${build(pass)}</g>`).join('') : build(undefined);
      return { body, propsB: slots.propsB, propsF: slots.propsF };
    }

    // Znaczniki postaci na mapie: figure.render(opts) stylu (CONTRACT §3.1). Haki cfg.render:
    //   defaults   wartości domyślne opts; tierOf(o)  status (domyślnie window.modelInfo(vendor, model).tier)
    //   alt(o)     inny rysunek zamiast lalki (np. lektyka Aten) albo null; layers(o)  { back, banner, front, over }
    //   shadow     znacznik cienia (domyślnie elipsa z kością cienia); defaultColor  barwa przy złym color
    //   tool(o)    początkowa zawartość slotu ładunku (cfg.toolSlot); ctx(o)  pola dokładane do ctx części i rekwizytów
    const R = cfg.render || {};
    function render(opts = {}) {
      const o = { hero: true, toolKey: '', seed: 0, zzz: false, vendor: '', model: '', effort: '', ...(R.defaults || {}) };
      for (const [k, v] of Object.entries(opts)) if (v !== undefined) o[k] = v;
      o.team = /^#[0-9a-f]{6}$/i.test(o.color || '') ? o.color.toLowerCase() : (R.defaultColor || '#b3261e');
      o.tier = opts.tier || R.tierOf?.(o) || (typeof window !== 'undefined' && window.modelInfo?.(o.vendor, o.model)?.tier) || 'modest';
      // Tryb lekki (opts.lite): bez rysunku zastępczego stylu (lektyka, palankin) — sama lalka w częściach statusu.
      const alt = o.lite ? null : R.alt?.(o);
      if (alt != null) return alt;
      const pup = puppet({ tier: o.tier, team: o.team, seed: o.seed, mirrored: !!o.mirrored, hero: o.hero, tool: R.tool?.(o) || '', ctx: R.ctx?.(o) });
      if (!pup) return '';
      const { v, d, s } = seedVars(o.seed);
      const L = R.layers?.(o) || {};
      const shadow = R.shadow ?? `<ellipse class="shadow ${C.bone}shadow" cx="0" cy="0.4" rx="10.5" ry="3.6"/>`;
      return `<g class="${rootClass}${root} ${C.tier}${o.tier}" data-v="${v}" data-tier="${o.tier}" data-vendor="${o.vendor}" data-tool="${o.toolKey}" style="--${ns}-d:${d}s;--${ns}-s:${s}">`
        + shadow
        + `${L.back || ''}<g class="${ns}-banner">${L.banner || ''}</g><g class="propsB">${pup.propsB}</g>`
        + `${pup.body}${L.front || ''}<g class="propsF">${pup.propsF}</g>`
        + `${L.over || ''}</g>`;
    }

    // ---------- widok mapy (app.js: zdarzenie kis-view) ----------
    // Postać poza ekranem nie liczy animacji (klasa `${ns}-off` na .w). cfg.onScan(g, { k, off }) dostaje każdą postać
    // (np. wypiek ostrzejszych obrazów). Położenie na ekranie liczymy z atrybutu transform postaci (translate i scale
    // z core/app.js step) i viewBox mapy, bez odczytu układu: getBoundingClientRect i getScreenCTM co 0,7 s wymuszały
    // przeliczenie stylu i układu całego dokumentu (przy tłumie ok. 40 ms za każdym razem).
    const IS_MAP = typeof location !== 'undefined' && !isDevPage();
    const view = { k: 0, svg: null };
    const TR = /translate\(\s*([-\d.e]+)[\s,]+([-\d.e]+)\s*\)(?:\s*scale\(\s*([-\d.e]+))?/;
    function scanView() {
      // document.hidden: karta w tle, i tak nic nie widać.
      if (!view.svg?.isConnected || !active() || document.hidden) return;
      const vb = view.svg.viewBox?.baseVal;
      const k = view.k;
      if (!vb?.width || !k) return;
      const W = vb.width * k;
      const H = vb.height * k;
      for (const g of view.svg.querySelectorAll('.w')) {
        const m = TR.exec(g.getAttribute('transform') || '');
        if (!m) continue;
        const x = (+m[1] - vb.x) * k;
        const y = (+m[2] - vb.y) * k;
        const pad = 45 * Math.abs((+m[3] || 1) * k) + 40;
        const off = x < -pad || x > W + pad || y < -pad || y > H + pad;
        if (g.classList.contains(`${ns}-off`) !== off) g.classList.toggle(`${ns}-off`, off);
        cfg.onScan?.(g, { k: view.k, off });
      }
    }
    if (IS_MAP && cfg.view !== false && typeof window.addEventListener === 'function') { // bez przeglądarki (test IK) nie ma widoku
      let timer = 0;
      window.addEventListener('kis-view', ({ detail: { k, svg } }) => {
        view.k = k;
        view.svg = svg;
        clearTimeout(timer);
        timer = setTimeout(scanView, 250);
      });
      setInterval(scanView, 700);
      document.addEventListener?.('visibilitychange', () => { if (!document.hidden) scanView(); }); // powrót karty: od razu
    }

    // ---------- pary (np. sparing) ----------
    // Stanowiska z rolami jednej grupy cfg.pairs (CONTRACT §4.3): gdy przy wszystkich ktoś pracuje, postacie dostają
    // data-paired i klip pary (where z [data-paired]); samotna postać na stanowisku pary ćwiczy jak pozostali. Klipy pary
    // mają sync: bez losowego przesunięcia, a tu ich animacje startują od zera zegara strony, więc obie postacie są
    // w tej samej fazie niezależnie od chwili dojścia.
    const groups = cfg.pairs || [];
    function pairs() {
      if (!groups.length || !active()) return;
      const want = new Set();
      for (const g of groups) {
        if (g.every((role) => document.querySelector(`.w[data-role="${role}"]`))) for (const role of g) want.add(role);
      }
      const roles = groups.flat().map((r) => `.w[data-role="${r}"]`).join(', ');
      for (const el of document.querySelectorAll(`${roles}, .w[data-paired]`)) {
        const on = want.has(el.dataset.role || '');
        if (on !== el.hasAttribute('data-paired')) el.toggleAttribute('data-paired', on);
      }
      // Po przeliczeniu stylu (nowy klip po zmianie data-paired) obie postacie zaczynają od tej samej chwili.
      requestAnimationFrame(() => {
        for (const el of document.querySelectorAll('.w[data-paired]')) {
          for (const a of el.getAnimations({ subtree: true })) if (a.startTime !== 0) a.startTime = 0;
        }
      });
    }
    if (IS_MAP && groups.length && typeof MutationObserver !== 'undefined') {
      let queued = false;
      const kick = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; pairs(); });
      };
      // data-role zmienia się przy dojściu na stanowisko i odejściu z niego; zapas co 4 s na postać usuniętą bez odejścia.
      new MutationObserver(kick).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-role'] });
      setInterval(kick, 4000);
    }

    const api = {
      clip,
      compile,
      render,
      puppet,
      poseAt,
      pairs,
      partOf,
      seedVars,
      ik2,
      unwrap,
      warnOnce,
      isMap: IS_MAP,
      ns,
      root,
      rootClass: cfg.rootClass || '',
      passes: passes || [],
      kinds,
      cls: C,
      scope: cfg.scope || '',
      theme: cfg.theme || '',
      tiers: cfg.tiers || ['poor', 'modest', 'rich'],
      get parts() { return parts(); },
      get clips() { return clips; },
      get skeleton() { return skeleton(); },
      get extraBones() { return extraBones(); },
      get routes() { return routeClips(); },
      get dirty() { return dirty; },
      // cfg.lazySets: czy stroje są leniwe, selektory pokazania stroju z ostatniej kompilacji, ręczna synchronizacja
      lazySets: lazyOn,
      get setRules() { return lazyRules; },
      syncSets: lazySyncAll,
      checkSets: lazyCheck,
    };
    instances.push(api);
    return api;
  }
  const instances = [];
  // Instancja stylu strony: ta, której cfg.theme to <html data-theme> (albo podany klucz); bez takiej null.
  function byTheme(key) {
    return instances.filter((r) => r.theme && r.theme === key).pop() || null;
  }
  function active() {
    const key = hasDom() ? document.documentElement?.dataset?.theme : '';
    return key ? byTheme(key) : null;
  }

  // ---------- chód ----------
  // Generator chodu: klucze nie są rozpisane ręcznie, cykl liczy mechanika stopy (przetoczenie z pięty przez całą stopę
  // na palce, przeniesienie po łuku), bo stopa na ziemi musi cofać się w stałym tempie, a kąty stawów CSS interpoluje
  // liniowo, więc klucze są gęste i liniowe, a kształt ruchu siedzi w tych liczbach.
  // cfg: bones (wymiary szkieletu stylu), foot { heel, ball, toe } w u, scale { hero, helper } (figure.scale stylu),
  //   lateral (jednostki mapy na pole w poziomie, 34), pole [x, y] i poleTilt (punkt chwytu drzewca i jego pochylenie).
  function gait(cfg = {}) {
    const TAU = Math.PI * 2;
    const rad = (d) => (d * Math.PI) / 180;
    const deg = (r) => (r * 180) / Math.PI;
    const smooth = (s) => s * s * (3 - 2 * s);
    const lerp = (a, b, s) => a + (b - a) * s;
    const clamp01 = (s) => Math.max(0, Math.min(1, s));
    const rd = (v) => Math.round(v * 1000) / 1000;

    // Silnik: SPEED pól/s (KISMotion.speed), rzut iso 64×32, siatka ośmiokierunkowa. Pole wzdłuż osi to 32 jednostki mapy
    // w poziomie i 16 w pionie, po przekątnej 45 i 0, średnio w kierunkach z ruchem poziomym 34. Postać widać z boku, więc
    // stopa ma nadążać za ruchem poziomym: SPEED × 34 jednostek mapy na sekundę (między osią a przekątną).
    const M = motion();
    const MAP_SPEED = cfg.mapSpeed ?? M.speed * (cfg.lateral ?? 34);
    const K = { hero: 1.45, helper: 1.1, ...(cfg.scale || {}) };

    // Czas cyklu, przy którym stopa na ziemi stoi w miejscu: długość cyklu [u] × k / prędkość na mapie.
    const cycle = (stride, mul, k) => (stride * k) / (MAP_SPEED * mul);

    // Geometria stopy w u, zmierzona na części `foot`: pięta za kostką, śródstopie i czubek przed nią, kostka nad podeszwą.
    const BONES = cfg.bones || {};
    const FOOT = { heel: 1.25, ball: 2.9, toe: 1.8, ...(cfg.foot || {}), ankle: BONES.ankle ?? cfg.foot?.ankle ?? 2.25 };

    // Punkt lokalny stopy (x w przód, y w dół) obrócony o kąt a (dodatni: palce w górę).
    const pitch = (x, y, a) => {
      const c = Math.cos(rad(a));
      const s = Math.sin(rad(a));
      return [x * c + y * s, -x * s + y * c];
    };

    // Stopa w fazie ph (0 = kontakt piętą). Zwraca kostkę [x, y] i kąt stopy.
    function foot(ph, o) {
      const F = FOOT;
      const { stride: S, duty: d, heelA, toeA, cx, lift } = o;
      const x0 = cx + (d * S) / 2 - F.heel - F.ball / 2; // pięta w chwili kontaktu
      const ground = (p) => x0 - S * p; // punkt ziemi, który był pod piętą, cofa się ze stałą prędkością
      const p1 = o.heelEnd;
      const p2 = o.heelOff;
      const rolled = (p) => {
        if (p < p1) {
          const a = heelA * (1 - smooth(p / p1));
          const [hx, hy] = pitch(F.heel, -F.ankle, a);
          return [ground(p) + hx, hy, a];
        }
        if (p < p2) return [ground(p) + F.heel, -F.ankle, 0];
        const s = clamp01((p - p2) / (d - p2));
        const a = -toeA * s * s;
        const [bx, by] = pitch(-F.ball, -F.ankle, a);
        return [ground(p) + F.heel + F.ball + bx, by, a];
      };
      if (ph < d) return rolled(ph);
      // Przeniesienie: hermit w x (stopa odchodzi z prędkością ziemi i wraca do niej przed kontaktem), łuk w y.
      const s = (ph - d) / (1 - d);
      const [ax, ay, aa] = rolled(d);
      const [bx, by] = rolled(0);
      const m0 = -S * (1 - d);
      const m1 = -S * (1 - d) * 0.45;
      const s2 = s * s;
      const s3 = s2 * s;
      const x = (2 * s3 - 3 * s2 + 1) * ax + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * bx + (s3 - s2) * m1;
      const a = lerp(aa, heelA, smooth(clamp01(s * 1.08)));
      let y = lerp(ay, by, s) - lift * Math.sin(Math.PI * Math.pow(s, 0.72));
      // Palce i pięta nie wchodzą pod ziemię.
      const low = Math.max(pitch(F.ball + F.toe, 0, a)[1], pitch(-F.heel, 0, a)[1]);
      y = Math.min(y, -low - F.ankle * Math.cos(rad(a)));
      return [x, y, a];
    }

    // Cały cykl jako klucze. o: stride (długość cyklu), duty (udział podporu), hipY, bob (uniesienie miednicy w połowie
    // podporu), lean, nod, pose (funkcja dokładająca pola klucza), T (czas cyklu).
    function keys(o) {
      const n = o.steps || 16;
      const T = o.T;
      const out = [];
      const c = Object.assign({ duty: 0.6, heelA: 20, toeA: 48, heelEnd: 0.09, heelOff: 0.36, cx: 0.35, lift: 2.2, bob: 0.55, sway: 0.18, turn: 0.3 }, o);
      for (let i = 0; i <= n; i++) {
        const ph = (i % n) / n;
        const N = foot(ph, c);
        const Fp = foot((ph + 0.5) % 1, c);
        const dbl = Math.cos(2 * TAU * (ph - (c.duty - 0.5) / 2)); // 1 w podwójnym podporze, -1 w środku podporu
        const hipY = c.hipY + c.bob * dbl;
        // Miednica obraca się wokół pionu: bliższy staw biodrowy idzie w przód razem z nogą, z boku widać to jako przesuw.
        const hipX = c.hipX + c.sway * Math.sin(2 * TAU * (ph - (c.duty - 0.5) / 2)) + c.turn * Math.cos(TAU * (ph - 0.04));
        const lean = c.lean + (c.nod || 0) * dbl;
        // Cel stopy w kluczu to punkt podeszwy pod kostką, a kąt rig liczy zgodnie ze wskazówkami (dodatni: palce w dół).
        const sole = ([x, y, a]) => [rd(x - FOOT.ankle * Math.sin(rad(a))), rd(y + FOOT.ankle * Math.cos(rad(a)))];
        const key = {
          t: rd((i / n) * T),
          hip: [rd(hipX), rd(hipY)],
          hipa: rd((c.tilt || 0) * dbl),
          lean: rd(lean),
          footN: sole(N),
          footNa: rd(-N[2]),
          footF: sole(Fp),
          footFa: rd(-Fp[2]),
          ease: 'linear',
        };
        if (c.head != null) key.head = rd(c.head - lean * (c.headKeep ?? 1));
        if (c.pose) Object.assign(key, c.pose(ph, { hipX, hipY, lean, N, F: Fp, dbl }));
        out.push(key);
      }
      return out;
    }

    // Kąty wymachu ręki z barku: ramię `ua` i przedramię `fa` w stopniach (dodatni = w przód) dają punkt dłoni.
    function hand(sh, ua, fa, lenU, lenF) {
      return [
        rd(sh[0] + Math.sin(rad(ua)) * lenU + Math.sin(rad(fa)) * lenF),
        rd(sh[1] + Math.cos(rad(ua)) * lenU + Math.cos(rad(fa)) * lenF),
      ];
    }

    // Nadgarstek, przy którym chwyt dłoni (kąt a) trafia w drzewce w punkcie cfg.pole. drop przesuwa chwyt w dół po
    // drzewcu pochylonym o cfg.poleTilt stopni (niżej leży odrobinę dalej w przód).
    const POLE = cfg.pole || [6.5, -24];
    const TILT = cfg.poleTilt ?? 2.6;
    function poleWrist(a, drop = 0) {
      const [gx, gy] = BONES.grip || [0, 2.1];
      const c = Math.cos(rad(a));
      const n = Math.sin(rad(a));
      const px = POLE[0] + drop * Math.tan(rad(TILT));
      return [rd(px - (gx * c - gy * n)), rd(POLE[1] + drop - (gx * n + gy * c))];
    }

    // Bark w układzie postaci przy danej miednicy i pochyleniu tułowia (obrót wokół stawu pasa).
    function shoulder(hipX, hipY, lean, side = 'shoulderN') {
      const at = BONES.torsoAt || [0, -3.58];
      const [sx, sy] = BONES[side] || [-1.81, -6.51];
      const c = Math.cos(rad(lean));
      const n = Math.sin(rad(lean));
      return [hipX + at[0] + sx * c - sy * n, hipY + at[1] + sx * n + sy * c];
    }

    return { keys, foot, hand, shoulder, poleWrist, flagWrist: poleWrist, cycle, K, M, MAP_SPEED, FOOT, BONES, rad, deg, TAU, rd, lerp, smooth };
  }

  return { create, active, byTheme, paintKey,
    get collecting() { return PAINT.collecting; }, set collecting(v) { PAINT.collecting = !!v; }, collected: PAINT.collected,
    gait, motion, instances, rotv, ik2, bezier, EASE, easeOf, normalize, sampleKeys, solve, unwrap, simplify, seedVars, SET_BONES, n2, n3 };
})();
