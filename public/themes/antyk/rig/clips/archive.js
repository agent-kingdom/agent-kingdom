'use strict';
// Antyk, lalka: Biblioteka. Spartanin czyta zwój rozpięty na pochyłym pulpicie: bliższa ręka prowadzi wskaźnik po
// wierszu (od dalszego końca ku sobie, słowo po słowie, głowa idzie za czubkiem), dalsza trzyma bliższy wałek. Po trzech
// wierszach unosi wskaźnik i dwa razy przekręca wałek (tekst się przesuwa), prostuje się, opiera pięść ze wskaźnikiem
// pod brodą i stuka, patrzy w górę i kiwa głową, cofa dalszą stopę; potem czyta od góry, wolniej, i wraca do pozy z t = 0.
// Pętla ma dwie połowy: w drugiej najpierw przewija, a kiwnięcie jest długie i wolne (zgoda z tekstem). Losowa faza
// postaci (--ak-d) rozkłada sąsiadów po pętli, więc przy pulpitach rzadko dzieje się to samo naraz.
// Pulpit stoi w standardowym przesunięciu miejsca (CONTRACT §4.2) i jest odbity razem z postacią, więc w układzie
// lalki ma ten sam kształt dla obu kierunków. Punkty liczymy w pikselach mapy i dzielimy przez skalę postaci k:
// bohater (k 1,45) i pomocnik (k 1,25) mają osobne klipy z jednej funkcji build().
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

  // ---------- wskaźnik ----------
  // Cienki pręt z ciemnego drewna z gałką; chwyt w pięści, czubek wzdłuż palców. Rekwizyt z props.js (U4), jeśli jest.
  const POINTER_SVG = '<path d="M-.1,-.9 L.5,5.6" stroke="#4a2f16" stroke-width=".36" stroke-linecap="round"/>'
    + '<path d="M-.02,-.6 L.5,5" stroke="#8a6238" stroke-width=".12" stroke-linecap="round"/>'
    + '<circle cx="-.12" cy="-1.05" r=".34" fill="#6b4421" stroke="#2e1a0c" stroke-width=".1"/>'
    + '<circle cx=".5" cy="5.6" r=".16" fill="#d9c08a"/>';
  const REG = R.props?.pointer;
  const TIP = REG?.tip || [0.5, 5.6];
  const POINTER = REG ? { src: 'pointer', slot: 'toolN' } : { slot: 'toolN', svg: POINTER_SVG };
  const G = B.grip;
  const GT = add(G, TIP); // czubek w układzie dłoni (od nadgarstka)

  // ---------- pulpit w pikselach mapy (ahead, up) ----------
  // places/archive.js lectern(): punkt (lx, ly) rysunku → (21,76 − lx, 0,64 − ly) przed stopami postaci.
  const L = (lx, ly) => [21.76 - lx, 0.64 - ly];
  // Oś arkusza (środek między krawędziami): s = 0 przy dalszym wałku, s = 1 przy bliższym. dr: przesunięcie wiersza w dół.
  const sheet = (s, dr = 0) => L(-8 + 15 * s, -27.5 + 5.6 * s + dr);
  const ROWS = [-0.55, 0.05, 0.6];
  const S0 = 0.17; // początek wiersza (tekst wyrównany do dalszego końca)
  const S1 = 0.76; // koniec wiersza
  const ROLLER = L(7.2, -22.75); // bliższy wałek, górna część (tu leżą palce dalszej dłoni)

  function build(k, T) {
    const RX = T.rx; // stałe przesunięcie korzenia ku pulpitowi
    const U = (p) => [p[0] / k - RX, -p[1] / k]; // px mapy → u lalki (względem korzenia)
    const HIP = [T.hipX, -15.68];
    const FN = [1.9 + T.step, 0];
    const FF = [-1.8, 0];
    const FFB = [-2.6, 0]; // dalsza stopa cofnięta przy namyśle

    // Ujęcia: kanały ciała (hip, lean, foot*), czubek wskaźnika (tip, w u), kąt dłoni względem przedramienia (rN),
    // chwyt dalszej dłoni (gF) i jej zgięcie (rF), punkt patrzenia (look) i ukłon (nod).
    const P = [];
    let t = 0;
    const key = (o) => P.push({ t: r2(t), ...o });
    const tipOn = (s, row, lift = 0) => add(U(sheet(s, ROWS[row])), [0, -lift / k]);
    const base = { hip: HIP, lean: T.lean, footN: FN, footF: FF, footNa: 0, footFa: 0, rN: T.rN, gF: U(ROLLER), rF: T.rF, nod: 0 };

    // Trzy wiersze: słowo po słowie (krótki przesuw, krótki postój), na końcu wiersza skok wzrokiem i czubkiem na
    // początek następnego, nad arkuszem.
    function read(rows, wordT, gapT) {
      for (const row of rows) {
        const words = 4;
        for (let w = 1; w <= words; w++) {
          const s = S0 + ((S1 - S0) * w) / words;
          t += wordT;
          key({ tip: tipOn(s, row), look: tipOn(s + 0.05, row), e: 's' });
          t += gapT;
          key({ tip: tipOn(s, row), look: tipOn(s + 0.05, row), e: 'l' });
        }
        const next = rows[rows.indexOf(row) + 1];
        const nr = next == null ? row : next;
        t += 0.12;
        key({ tip: tipOn((S0 + S1) / 2, nr, 1.4), look: tipOn(S0, nr), e: 'out' });
        t += 0.16;
        key({ tip: tipOn(S0, nr), look: tipOn(S0, nr), e: 'in' });
      }
    }
    // Przewijanie: wskaźnik uniesiony 2 px, dalsza dłoń dwa razy przekręca wałek (chwyt po łuku wałka, nadgarstek
    // −40° → +20°), biodro lekko w tył, wzrok na wałek.
    function roll() {
      t += 0.22;
      key({ tip: tipOn(S0 + 0.05, 0, 2), look: U(ROLLER), hip: [HIP[0] - 0.2, HIP[1]], e: 's' });
      for (let i = 0; i < 2; i++) {
        t += 0.24;
        key({ gF: add(U(ROLLER), [-0.35, 0.45]), rF: T.rF - 40, e: 's' });
        t += 0.24;
        key({ gF: add(U(ROLLER), [0.2, -0.35]), rF: T.rF + 20, e: 's' });
      }
      t += 0.26;
      key({ gF: U(ROLLER), rF: T.rF, tip: tipOn(S0, 0, 0.6), look: tipOn(S0, 0), hip: HIP, e: 's' });
    }
    // Namysł: prostuje się, wskaźnik pionowo przed twarzą, stuka czubkiem w brodę, patrzy w górę, kiwa głową; dalsza
    // stopa cofa się (uniesiona pięta w przejściu).
    function think(long) {
      const lean = 2;
      const hip = [HIP[0] - 0.35, HIP[1] + 0.05];
      const neck = add(add(hip, B.torsoAt), rotv(B.neck, lean));
      const fist = add(neck, T.fist); // pięść pod brodą, wskaźnik w górę i w przód przed twarzą
      const sky = add(neck, [10, -6]);
      t += 0.55;
      key({ lean, hip, tip: fist, hpN: G, aN: T.aFist, freeN: 1, look: add(neck, [9, -1]), footF: [-2.2, -0.9], footFa: 14, e: 's' });
      t += 0.25;
      key({ footF: FFB, footFa: 0, e: 's' });
      // trzy stuknięcia pięścią w brodę, wzrok ucieka w górę
      for (let i = 0; i < 3; i++) {
        t += 0.2;
        key({ tip: add(fist, [0.15, 0.45]), look: i ? sky : add(neck, [10, -3]), e: 's' });
        t += 0.2;
        key({ tip: fist, e: 'out' });
      }
      t += 0.3;
      key({ look: sky, e: 's' });
      // kiwnięcie: krótkie (zrozumiał) albo długie i wolne (zgoda)
      const n = long ? [[0.45, 14], [0.4, 1], [0.45, 12], [0.45, 0]] : [[0.3, 10], [0.3, 0]];
      for (const [d, v] of n) {
        t += d;
        key({ nod: v, e: 's' });
      }
    }
    function back() {
      t += 0.55;
      key({ lean: T.lean, hip: HIP, tip: tipOn(S0, 0, 0.8), hpN: GT, rN: T.rN, freeN: 1, look: tipOn(S0, 0), e: 's' });
      t += 0.12;
      key({ tip: tipOn(S0, 0), e: 'in' });
    }
    // Koniec: przenosi ciężar, dostawia dalszą stopę, oddech, poza z t = 0.
    function settle() {
      t += 0.3;
      key({ hip: [HIP[0] + 0.25, HIP[1] + 0.03], e: 's' });
      t += 0.25;
      key({ footF: [-2.2, -0.9], footFa: 14, e: 's' });
      t += 0.22;
      key({ footF: FF, footFa: 0, e: 's' });
      t += 0.6;
      key({ ...base, tip: tipOn(S0, 0), look: tipOn(S0 + 0.05, 0), e: 's' });
    }

    return (v) => {
      P.length = 0;
      t = 0;
      key({ ...base, tip: tipOn(S0, 0), look: tipOn(S0 + 0.05, 0) });
      const longNod = v === 2 || v === 3;
      const rollFirst = v === 1 || v === 3;
      if (rollFirst) roll();
      read([0, 1, 2], 0.27, 0.11);
      if (!rollFirst) roll();
      think(longNod);
      back();
      read([0, 1], 0.38, 0.16); // wolniej
      settle();
      return P.map((p) => ({ ...p }));
    };
  }

  const STEP = 0.05;

  // Ujęcia → klucze lalki: kanały wygładzone (smoothstep między ujęciami), dłonie przez IK z zadanym zgięciem
  // nadgarstka, głowa liczona z punktu patrzenia.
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

  // Parametry rodzaju: rx przesunięcie korzenia (u), hipX, step (bliższa stopa bliżej pulpitu), lean, zgięcia
  // nadgarstków rN/rF, broda (chin, czubek wskaźnika przy namyśle) i zgięcie dłoni wtedy (rChin).
  const KINDS = [
    { name: 'archive', sel: '.w.hero.act-archive', k: 1.45, T: { rx: 3.6, hipX: 0.25, step: 0.5, lean: 14, rN: -14, rF: 18, fist: [2.1, 2.5], aFist: 200, hpN: GT, hpF: G } },
    { name: 'archive-helper', sel: '.w.peltast.act-archive', k: 1.25, T: { rx: 4.6, hipX: 0.25, step: 0.5, lean: 10, rN: -14, rF: 18, fist: [2.1, 2.5], aFist: 200, hpN: GT, hpF: G } },
  ];
  // Jeden klip na rodzaj, dwie połowy: najpierw czytanie, potem przewinięcie; w drugiej połowie odwrotnie i z długim
  // kiwnięciem. Zamiast wariantów data-v (osobne klipy = osobne kopie wskaźnika w każdej lalce) wybór robi faza postaci.
  for (const { name, sel, k, T } of KINDS) {
    const gen = build(k, T);
    const A = gen(0);
    const half = A[A.length - 1].t;
    const Bk = gen(3).map((p) => ({ ...p, t: r2(p.t + half) }));
    const P = [...A, ...Bk.slice(1)];
    const dur = P[P.length - 1].t;
    const { keys } = compileKeys(P, k, T, dur);
    // kontakty (metadane testów): czubek wskaźnika na wierszu w postojach czytania, dalsza dłoń na wałku
    const contacts = P.filter((p) => p.tip && p.e === 'l').map((p) => ({ t: p.t, hand: 'N', prop: 'pointer', tip: TIP, k, target: [r2((p.tip[0] + T.rx) * k), r2(-p.tip[1] * k)] }));
    contacts.push({ t: 0, hand: 'F', prop: 'grip', tip: [0, 0], k, target: ROLLER.map(r2), note: 'dalsza dłoń na wałku' });
    R.clip(name, {
      act: 'archive', // dla podglądu (dev/rig.html: klasa act-…) i legendy; trasę wyznacza selector
      set: 'sleeper', // przy pulpicie bez zbroi, tarczy i płaszcza: sam chiton i goła głowa (jak Ateńczyk przy pracy)
      selector: `${sel} .ak-rig:not(.ak-esc)`,
      dur,
      props: { pointer: POINTER },
      keys,
      contacts,
    });
  }
})();
