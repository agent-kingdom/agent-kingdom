'use strict';
// Antyk, lalka: Pisarnia. Spartanin pisze przy pochyłym pulpicie. Dyptyk woskowy (rola wax): rylec z brązu ryje
// wiersze w prawym skrzydle, dalsza dłoń przytrzymuje lewe. Zwój papirusu (rola papyrus): kalamos, dalsza dłoń na lewym
// wałku, własny kałamarz na bliższym rogu pulpitu. Pisze seriami krótkich kresek (słowo), odrywa narzędzie nad odstępem,
// skacze do początku następnego wiersza; pismo rośnie za ostrzem. W środku: wosk — obraca rylec i wygładza błąd tępą
// łopatką, potem poprawia słowo; papirus — dwa razy macza pióro i ociera je o brzeg. Przerwa: prostuje się, pięść
// z narzędziem pod brodą, stuka, patrzy w górę, przestępuje dalszą stopą; trzeci wiersz; na końcu wosk — wygładza całe
// skrzydło do czysta, papirus — przewija zwój dalszą dłonią, zapisany kawałek znika w wałku. Pętla wraca do t = 0.
// Pulpit (places/scribe.js desk()) w pikselach mapy, stanowiska tylko face 1. Bohater (k 1,45) i pomocnik (k 1,25)
// mają osobne klipy z jednej funkcji build(); rola stanowiska wybiera klip (data-role, bez roli: wosk).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip || !window.KISRig) return;
  const B = R.bones;
  const ik2 = window.KISRig.ik2;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mixV = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const angOf = (v) => Math.atan2(-v[0], v[1]) / RAD; // 0° = w dół (+y), dodatni ku −x — jak kości
  const EASE = { s: (f) => f * f * (3 - 2 * f), l: (f) => f, in: (f) => f * f, out: (f) => 1 - (1 - f) * (1 - f) };
  const G = B.grip;

  // ---------- narzędzia (props.js, z zapasowym rysunkiem) ----------
  const reg = (name, svg, tip) => (R.props?.[name] ? { def: { src: name, slot: 'toolN' }, tip: R.props[name].tip || tip, flat: R.props[name].flat } : { def: { slot: 'toolN', svg }, tip });
  const STYLUS = reg('stylus', '<path d="M0,-1.9 L0,4.3" stroke="#a87a35" stroke-width=".36" stroke-linecap="round"/>', [0, 4.3]);
  const FLAT = STYLUS.flat || [0, -1.9]; // tępa łopatka rylca
  const REED = reg('reed', '<path d="M0,-2.2 L0,4.6" stroke="#cdb76c" stroke-width=".4" stroke-linecap="round"/>', [0, 4.6]);
  const INKPOT = R.props?.inkpot ? { src: 'inkpot' } : { svg: '<path d="M-.95,0 Q-1.25,-.9 -.75,-1.45 L-.62,-1.62 L.62,-1.62 L.75,-1.45 Q1.25,-.9 .95,0 Z" fill="#2a1e16"/>' };
  const MOUTH = R.props?.inkpot?.mouth || [0, -1.6];

  // ---------- pulpit w pikselach mapy (ahead, up) ----------
  // desk(): środek blatu w (+0,32; −0,36) pola od stanowiska; punkt (a, b) blatu w polach od środka, wysokość
  // h(b) = 22,85 − 18·b (blat opada ku piszącemu). iso: x = (gx − gy)·32, y = (gx + gy)·16 − h.
  const D = (a, b, lift = 0) => [(0.68 + a - b) * 32, 22.85 - 18 * b - (a + b - 0.04) * 16 + lift];
  // Wiersze (b) i ich zakres (a): wosk — puste prawe skrzydło dyptyku; papirus — między starymi wierszami lewej połowy.
  const PAGE = {
    wax: { rows: [-0.055, -0.005, 0.045], a0: 0.035, a1: 0.155, hold: [-0.16, 0.09], ink: 'rgba(70,40,10,.6)' },
    papyrus: { rows: [-0.062, -0.02, 0.022], a0: -0.07, a1: 0.09, hold: [-0.18, 0.01], ink: 'rgba(26,18,12,.62)' },
  };
    // Kałamarz stoi na blacie (h = 22,25 − 17,19·b), przy bliższej krawędzi obok lewego wałka: a −0,13, b 0,11.
  const TOP = (a, b) => [(0.68 + a - b) * 32, 22.25 - 17.19 * b - (a + b - 0.04) * 16];
  const POT_AT = TOP(-0.13, 0.11);
  // Pseudolosowe tempo kresek: wiersze nie są identyczne.
  const noise = (i) => {
    const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const WORDS = [[0, 0.3], [0.38, 0.66], [0.74, 1]]; // słowa w wierszu (ułamki długości)

  function build(k, T, role) {
    const pg = { ...PAGE[role], ...(T.page?.[role] || {}) };
    const wax = role === 'wax';
    const tool = wax ? STYLUS : REED;
    const HPT = add(G, tool.tip); // ostrze od nadgarstka
    const HPF = add(G, [-FLAT[0], -FLAT[1]]); // łopatka po obrocie rylca o 180°
    const U = (p) => [p[0] / k - T.rx, -p[1] / k]; // px mapy → u lalki względem korzenia
    const on = (row, f, lift = 0) => U(D(pg.a0 + (pg.a1 - pg.a0) * f, pg.rows[row], lift));
    const HIP = [T.hipX, -15.66];
    const FN = [1.9 + T.step, 0];
    const FF = [-1.8, 0];
    const hold = U(D(pg.hold[0], pg.hold[1]));
    const mouth = add(U(POT_AT), MOUTH);
    const P = [];
    const marks = []; // { t, show|hide: [nazwa] }
    const flips = []; // [t0, t1, z kąta, do kąta] obrotu rylca w palcach
    const rolls = []; // [t0, t1] przewijania zwoju (zapisane słowa jadą do wałka)
    let t = 0;
    const key = (o) => P.push({ t: r2(t), ...o });
    const base = { hip: HIP, lean: T.lean, footN: FN, footF: FF, footNa: 0, footFa: 0, rN: T.rN, gF: hold, rF: T.rF, nod: 0 };

    // Wiersz od ułamka f0: słowa seriami kresek (ostrze na przemian nad i pod linią), nad odstępem uniesione.
    let sd = role === 'wax' ? 3 : 30;
    function write(row, from = 0, to = 1, slow = 1) {
      for (let w = 0; w < WORDS.length; w++) {
        const [w0, w1] = WORDS[w];
        if (w1 <= from + 1e-3 || w0 >= to - 1e-3) continue;
        const a = Math.max(w0, from);
        const z = Math.min(w1, to);
        const n = 3 + Math.floor(noise(sd++) * 3);
        for (let i = 1; i <= n; i++) {
          const f = a + ((z - a) * i) / n;
          const up = i % 2 ? 1 : -1;
          t += (0.12 + noise(sd++) * 0.05) * slow;
          key({ tip: add(on(row, f), [0, -up * (0.18 + noise(sd++) * 0.12)]), look: on(row, f + 0.1), c: 1, e: 's' });
        }
        marks.push({ t: r2(t), show: [`w${row}${w}`] });
        if (z < to - 1e-3 || w < WORDS.length - 1) {
          // odstęp: ostrze w górę i nad początek następnego słowa
          const nx = WORDS[w + 1]?.[0] ?? z;
          t += 0.12 * slow;
          key({ tip: on(row, (z + nx) / 2, 1.1), e: 'out' });
          t += 0.13 * slow;
          key({ tip: on(row, Math.min(nx, to)), e: 'in' });
        }
      }
    }
    function hop(row) {
      t += 0.16;
      key({ tip: on(row, 0.5, 1.6), look: on(row, 0.1), e: 'out' });
      t += 0.2;
      key({ tip: on(row, 0), e: 'in' });
    }
    // Obrót rylca w palcach (180°): dłoń stoi, ostrze idzie łukiem nad woskiem.
    function flip(toFlat) {
      t += 0.12;
      key({ tip: add(P.filter((p) => p.tip).pop().tip, [0, -0.6]), e: 's' });
      const t0 = t;
      t += 0.34;
      flips.push([r2(t0), r2(t), toFlat]);
      key({ nod: 0, e: 's' });
    }
    // Wosk: łopatka wygładza koniec drugiego wiersza (słowo znika), rylec wraca, słowo jeszcze raz.
    function fixError() {
      flip(true);
      t += 0.24;
      key({ tip: on(1, 0.84, 0.5), hpN: HPF, rN: T.rN - 8, freeN: 1, look: on(1, 0.85), lean: T.lean + 15, hip: [HIP[0] + 0.5, HIP[1] + 0.1], e: 's' });
      for (let i = 0; i < 3; i++) {
        t += 0.17;
        key({ tip: on(1, 0.62, 0), e: 's' });
        if (i === 1) marks.push({ t: r2(t), hide: ['w12'] });
        t += 0.17;
        key({ tip: on(1, 0.84, 0), e: 's' });
      }
      t += 0.14;
      key({ tip: on(1, 0.75, 1.2), e: 'out' });
      flip(false);
      t += 0.24;
      key({ tip: on(1, WORDS[2][0]), hpN: HPT, rN: T.rN, freeN: 1, lean: T.lean, hip: HIP, e: 's' });
      write(1, WORDS[2][0], 1, 1.15);
    }
    // Papirus: dwa razy macza kalamos w kałamarzu i ociera go o brzeg.
    function dip() {
      t += 0.38;
      key({ tip: add(mouth, [0, -0.9]), rN: T.rN - 45, look: mouth, e: 's' });
      for (let i = 0; i < 2; i++) {
        t += 0.18;
        key({ tip: add(mouth, [0.05, 0.45]), e: 'in' });
        t += 0.2;
        key({ tip: add(mouth, [0, -0.7]), e: 'out' });
      }
      t += 0.16;
      key({ tip: add(mouth, [0.55, -0.15]), e: 's' }); // ociera o brzeg
      t += 0.16;
      key({ tip: add(mouth, [0.1, -1.3]), e: 's' });
      t += 0.4;
      key({ tip: on(2, 0, 0.8), rN: T.rN, look: on(2, 0.1), e: 's' });
    }
    // Przerwa: prostuje się, pięść z narzędziem pod brodą, stuka, patrzy w górę, przestępuje dalszą stopą.
    function pause() {
      const lean = 2.5;
      const hip = [HIP[0] - 0.3, HIP[1] + 0.04];
      const neck = add(add(hip, B.torsoAt), rotv(B.neck, lean));
      const fist = add(neck, T.fist);
      t += 0.55;
      key({ lean, hip, tip: fist, hpN: G, aN: T.aFist, freeN: 1, gF: add(hold, [-1.3, 0.5]), look: add(neck, [9, 1]), e: 's' });
      for (let i = 0; i < 3; i++) {
        t += 0.2;
        key({ tip: add(fist, [0.15, 0.4]), look: add(neck, [10, -3 - 2 * i]), e: 's' });
        t += 0.2;
        key({ tip: fist, e: 'out' });
      }
      // przestępuje: dalsza stopa z uniesioną piętą w tył i z powrotem, ciężar na bliższą
      t += 0.25;
      key({ hip: [HIP[0] + 0.25, HIP[1] + 0.02], look: on(1, 0.5), e: 's' });
      t += 0.22;
      key({ footF: [-2.3, -0.9], footFa: 15, e: 's' });
      t += 0.22;
      key({ footF: [-2.5, 0], footFa: 0, e: 's' });
      t += 0.3;
      key({ nod: 7, e: 's' });
      t += 0.3;
      key({ nod: 0, hip: HIP, e: 's' });
      t += 0.5;
      key({ lean: T.lean, tip: on(2, 0, 1), hpN: HPT, rN: T.rN, freeN: 1, gF: hold, look: on(2, 0.1), e: 's' });
      t += 0.14;
      key({ tip: on(2, 0), e: 'in' });
    }
    // Koniec. Wosk: łopatką wygładza całe skrzydło (wiersz po wierszu, słowa znikają), rylec wraca. Papirus: dalsza
    // dłoń dwa razy przekręca lewy wałek, zapisane słowa jadą do wałka i w nim znikają.
    function finish() {
      if (wax) {
        flip(true);
        t += 0.25;
        key({ tip: on(0, 0.8, 0.5), hpN: HPF, rN: T.rN - 8, freeN: 1, look: on(1, 0.5), lean: T.lean + 15, hip: [HIP[0] + 0.5, HIP[1] + 0.1], e: 's' });
        for (let row = 0; row < 3; row++) {
          t += 0.2;
          key({ tip: on(row, 0.8), e: 's' });
          t += 0.3;
          key({ tip: on(row, -0.02), e: 's' });
          marks.push({ t: r2(t - 0.15), hide: [`w${row}2`] }, { t: r2(t - 0.05), hide: [`w${row}1`] }, { t: r2(t), hide: [`w${row}0`] });
          if (row < 2) {
            t += 0.2;
            key({ tip: on(row + 1, 0.8), e: 's' });
          }
        }
        t += 0.16;
        key({ tip: on(2, 0.3, 1.3), e: 'out' });
        flip(false);
      } else {
        t += 0.25;
        key({ tip: on(1, 0.6, 2.2), look: hold, e: 's' });
        const t0 = t;
        for (let i = 0; i < 2; i++) {
          t += 0.26;
          key({ gF: add(hold, [-0.35, -0.4]), rF: T.rF - 35, e: 's' });
          t += 0.26;
          key({ gF: add(hold, [0.25, 0.35]), rF: T.rF + 15, e: 's' });
        }
        t += 0.2;
        key({ gF: hold, rF: T.rF, e: 's' });
        rolls.push([r2(t0), r2(t)]);
        const names = [];
        for (let row = 0; row < 3; row++) for (let w = 0; w < WORDS.length; w++) names.push(`w${row}${w}`);
        marks.push({ t: r2(t), hide: names });
      }
      t += 0.35;
      key({ tip: on(0, 0, 0.9), hpN: HPT, rN: T.rN, freeN: 1, look: on(0, 0.15), lean: T.lean, hip: [HIP[0] + 0.25, HIP[1] + 0.02], e: 's' });
      // dalsza stopa wraca na miejsce z t = 0 (uniesiona w przejściu)
      t += 0.2;
      key({ footF: [-2.1, -0.9], footFa: 15, e: 's' });
      t += 0.2;
      key({ footF: FF, footFa: 0, e: 's' });
      t += 0.3;
      key({ ...base, tip: on(0, 0), look: on(0, 0.15), e: 'in' });
    }

    key({ ...base, tip: on(0, 0), look: on(0, 0.15), hpN: HPT });
    write(0);
    hop(1);
    write(1, 0, wax ? WORDS[2][0] + 0.12 : 1);
    if (wax) fixError();
    else dip();
    pause();
    write(2, 0, 0.66);
    finish();
    return { P, marks, flips, rolls, dur: r2(t), U, on, pg, hold, mouth };
  }

  const STEP = 0.05;

  // Ujęcia → klucze lalki (ta sama funkcja co w archive.js): kanały wygładzone, dłonie przez IK z zadanym zgięciem
  // nadgarstka, głowa z punktu patrzenia.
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

  // Słowo pisma: kilka kresek (liter) wzdłuż wiersza, w układzie lalki (bez korzenia), na warstwie za postacią.
  function wordSvg(k, pg, row, w) {
    const [w0, w1] = WORDS[w];
    const Uw = (p) => [r2(p[0] / k), r2(-p[1] / k)];
    const A = Uw(D(pg.a0 + (pg.a1 - pg.a0) * w0, pg.rows[row]));
    const Z = Uw(D(pg.a0 + (pg.a1 - pg.a0) * w1, pg.rows[row]));
    const len = Math.hypot(Z[0] - A[0], Z[1] - A[1]);
    const dash = [0.32, 0.12, 0.2, 0.1, 0.42, 0.14].map((v) => r2(v * len / 1.6)).join(' ');
    return `<path d="M${A[0]},${A[1]} L${Z[0]},${Z[1]}" stroke="${pg.ink}" stroke-width="${r2(0.42 / k)}" stroke-dasharray="${dash}" fill="none"/>`;
  }

  const KINDS = [
    { name: 'scribe', sel: '.w.hero.act-scribe', k: 1.45, T: { rx: 3.2, hipX: 0.2, step: 0.4, lean: 15, rN: 8, rF: 10, fist: [2.1, 2.5], aFist: 200, hpF: G } },
    { name: 'scribe-helper', sel: '.w.peltast.act-scribe', k: 1.25, T: { rx: 3.8, hipX: 0.2, step: 0.4, lean: 12, rN: -8, rF: 10, fist: [2.1, 2.5], aFist: 200, hpF: G, page: { wax: { a0: 0.03, a1: 0.095 } } } },
  ];
  for (const { name, sel, k, T } of KINDS) {
    for (const role of ['wax', 'papyrus']) {
      const wax = role === 'wax';
      const tool = wax ? STYLUS : REED;
      const b = build(k, { ...T, hpN: add(G, tool.tip) }, role);
      const { keys } = compileKeys(b.P, k, { ...T, hpN: add(G, tool.tip) }, b.dur);
      for (const m of b.marks) {
        let best = keys[0];
        for (const q of keys) if (Math.abs(q.t - m.t) < Math.abs(best.t - m.t)) best = q;
        if (m.show) best.show = [...(best.show || []), ...m.show];
        if (m.hide) best.hide = [...(best.hide || []), ...m.hide];
      }
      const pct = (tt) => `${r2((tt / b.dur) * 100)}%`;
      const props = { tool: { ...tool.def } };
      if (wax) {
        // rylec obraca się w palcach o pół obrotu przy każdej zmianie końca
        const anim = { '0%': 'rotate(0deg)' };
        let ang = 0;
        for (const [t0, t1] of b.flips) {
          anim[pct(t0)] = `rotate(${ang}deg)`;
          ang += 180;
          anim[pct(t1)] = `rotate(${ang}deg)`;
        }
        anim['100%'] = `rotate(${ang}deg)`;
        props.tool.anim = anim;
      } else {
        props.inkpot = { ...INKPOT, z: 'propsB', at: [r2(POT_AT[0] / k), r2(-POT_AT[1] / k)] };
      }
      // zwój przewijany: słowa jadą o 0,16 pola ku lewemu wałkowi
      let slide = null;
      if (b.rolls.length) {
        const [t0, t1] = b.rolls[0];
        const v = [r2(-0.16 * 32 / k), r2(-0.16 * 16 / k)];
        slide = { '0%': 'translate(0px,0px)', [pct(t0)]: 'translate(0px,0px)', [pct(t1)]: `translate(${v[0]}px,${v[1]}px)`, [pct(Math.min(b.dur, t1 + 0.05))]: 'translate(0px,0px)', '100%': 'translate(0px,0px)' };
      }
      for (let row = 0; row < 3; row++) {
        for (let w = 0; w < WORDS.length; w++) {
          if (row === 2 && w === 2) continue; // trzeci wiersz krótszy
          props[`w${row}${w}`] = { z: 'propsB', svg: wordSvg(k, b.pg, row, w), ...(slide ? { anim: slide } : {}) };
        }
      }
      // kontakty (metadane testów): ostrze na wierszu w chwilach kresek
      const contacts = b.P.filter((p) => p.c).map((p) => ({ t: p.t, hand: 'N', prop: wax ? 'stylus' : 'reed', tip: tool.tip, k, target: [r2((p.tip[0] + T.rx) * k), r2(-p.tip[1] * k)] }));
      contacts.push({ t: 0, hand: 'F', prop: 'grip', tip: [0, 0], k, target: [r2((b.hold[0] + T.rx) * k), r2(-b.hold[1] * k)], note: 'dalsza dłoń na blacie' });
      R.clip(`${name}-${role}`, {
        act: 'scribe', // dla podglądu i legendy; trasę wyznacza selector
        set: 'desk', // pisarz bez zbroi i tarczy: chiton, status w oznakach (archive.js)
        selector: wax ? `${sel} .ak-rig:not(.ak-esc)` : `${sel}[data-role="papyrus"] .ak-rig:not(.ak-esc)`,
        dur: b.dur,
        props,
        keys: R.loco?.up ? R.loco.up(keys, 0.35) : keys, // miednica wyżej: proste kolana przy pulpicie
        contacts,
      });
    }
  }
})();
