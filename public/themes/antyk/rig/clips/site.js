'use strict';
// Antyk, lalka: Budowa (act site, strój digger). Plac budowy nie ma własnych rekwizytów pracy, więc klip niesie je sam
// (rów, mur, palisada, sznur mierniczy) w układzie postaci; ten sam klip pasuje bohaterowi i pomocnikowi. Cztery warianty
// z ziarna (data-v), każdy to inna robota spartańskiego obozu:
//   v0 — kopie rów motyką (dikella): cztery zamachy nad głową, ostrze wchodzi w ziemię, podważa skibę, grudy lecą na
//        hałdę; odkłada motykę, nabiera ziemię koszem i wysypuje ją na hałdę, ociera czoło i znowu bierze motykę;
//   v1 — stawia mur z kamieni: klepie kamień na warstwie drewnianym młotkiem, celuje okiem wzdłuż warstwy, odwraca się do
//        pryzmy, przykuca, dźwiga kamień, wraca i układa go na murze;
//   v2 — mierzy sznurem (spartion): klęczy przy palu, napina sznur z węzłami, przesuwa dłoń od węzła do węzła, przywiązuje
//        go do pala, wbija młotkiem kołek znaczący i znowu bierze sznur;
//   v3 — wbija pal palisady (charax) dwuręcznym bijakiem: pięć uderzeń, pal schodzi o 1,5 px na cios, potem kowal chwyta
//        pal, poprawia go i wyciąga wyżej (pętla).
// Rekwizyty dłoni są w układzie dłoni (początek w chwycie, +y wzdłuż palców); narzędzia dwuręczne mają drzewce wzdłuż +y
// bliższej dłoni, a dalsza dłoń trzyma to samo drzewce dalej (two()).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip || !R.bones || !window.KISRig?.ik2) return;
  const B = R.bones;
  const GR = B.grip;
  const ARM = B.ua + B.fa;

  const r2 = (v) => Math.round(v * 100) / 100;
  const RAD = Math.PI / 180;
  const rot = ([x, y], d) => [x * Math.cos(d * RAD) - y * Math.sin(d * RAD), x * Math.sin(d * RAD) + y * Math.cos(d * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const P2 = (p) => [r2(p[0]), r2(p[1])];
  const lerp = (a, b, f) => a + (b - a) * f;
  const lerp2 = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  const pick = (seed) => {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  };

  // ---------- geometria ciała ----------
  const shN = (hip, lean) => add(add(hip, B.torsoAt), rot(B.shoulderN, lean));
  const pol = (hip, lean, deg, r) => P2(add(shN(hip, lean), [r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)]));
  const polOf = (hip, lean, p) => {
    const s = shN(hip, lean);
    return [Math.atan2(p[0] - s[0], p[1] - s[1]) / RAD, Math.hypot(p[0] - s[0], p[1] - s[1])];
  };
  const wrist = (G, a) => sub(G, rot(GR, a)); // nadgarstek dla punktu chwytu G przy kącie dłoni a
  const grip = (P, a, tip) => sub(P, rot(tip, a)); // chwyt, przy którym punkt tip narzędzia wypada w P
  // Narzędzie dwuręczne: chwyt bliższej dłoni G, kąt a; dalsza dłoń na tym samym drzewcu, s dalej wzdłuż +y.
  const two = (G, a, s) => ({
    handN: P2(wrist(G, a)), handNa: r2(a),
    handF: P2(wrist(add(G, rot([0, s], a)), a)), handFa: r2(a),
  });
  const twoAt = (P, a, tip, s) => two(grip(P, a, tip), a, s);

  // ---------- cząstki: grudy, odpryski, pył (własne @keyframes rekwizytu, na zegarze klipu) ----------
  const OFF = 'translate(0px,0px) scale(0)';
  // Parabola drobiny: start w punkcie p, wzlot, opad; ev = [{ t, p, vx, vy }].
  const flyAnim = (dur, events, rnd, G = 40, ground = 0.3) => {
    const pct = (t) => `${r2((t / dur) * 100)}%`;
    const a = { '0%': OFF };
    let busy = -1;
    for (const e of events) {
      if (e.t < busy) continue;
      const vx = e.vx[0] + rnd() * (e.vx[1] - e.vx[0]);
      const vy = e.vy[0] + rnd() * (e.vy[1] - e.vy[0]);
      // czas lotu do ziemi (y = ground)
      const A = 0.5 * G;
      const life = Math.min(0.9, (-vy + Math.sqrt(vy * vy + 4 * A * (ground - e.p[1]))) / (2 * A));
      if (e.t + life + 0.25 > dur) continue;
      const spin = Math.round(200 + rnd() * 400);
      a[pct(e.t - 0.01)] = OFF;
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const tt = life * f;
        a[pct(e.t + tt)] = `translate(${r2(e.p[0] + vx * tt)}px,${r2(e.p[1] + vy * tt + A * tt * tt)}px) rotate(${Math.round(spin * tt)}deg) scale(1)`;
      }
      // grudka chwilę leży, potem znika (wsiąka w hałdę)
      a[pct(e.t + life + 0.2)] = `translate(${r2(e.p[0] + vx * life)}px,${ground}px) rotate(${Math.round(spin * life)}deg) scale(.7)`;
      a[pct(e.t + life + 0.24)] = OFF;
      busy = e.t + life + 0.25;
    }
    a['100%'] = OFF;
    return a;
  };
  const puffAnim = (dur, events, size = 1) => {
    const pct = (t) => `${r2((t / dur) * 100)}%`;
    const a = { '0%': OFF };
    for (const e of events) {
      const life = 0.6 * size;
      a[pct(e.t - 0.01)] = OFF;
      for (const [f, sc, op] of [[0, 0.3, 0.7], [0.35, 0.8, 0.5], [0.75, 1.1, 0.22], [1, 1.3, 0]]) {
        a[pct(e.t + life * f)] = `translate(${r2(e.p[0] + (e.dx || 1.6) * f)}px,${r2(e.p[1] - 1.2 * f)}px) scale(${r2(sc * size)});opacity:${op}`;
      }
      a[pct(e.t + life + 0.01)] = OFF;
    }
    a['100%'] = OFF;
    return a;
  };
  const clodSvg = (i) => {
    const w = 0.32 + (i % 3) * 0.12;
    return `<path d="M${r2(-w)},${r2(w * 0.2)} Q${r2(-w * 0.7)},${r2(-w)} ${r2(w * 0.2)},${r2(-w * 0.8)} Q${r2(w)},${r2(-w * 0.3)} ${r2(w * 0.7)},${r2(w * 0.6)} Q0,${r2(w)} ${r2(-w)},${r2(w * 0.2)} Z" fill="${i % 2 ? '#7a5634' : '#8d6a44'}" stroke="#4a3018" stroke-width=".08"/>`;
  };
  const chipSvg = (i) => {
    const w = 0.18 + (i % 3) * 0.07;
    return `<path d="M${r2(-w)},${r2(w * 0.3)} L${r2(-w * 0.2)},${r2(-w)} L${r2(w)},${r2(-w * 0.4)} L${r2(w * 0.6)},${r2(w * 0.8)} Z" fill="${i % 2 ? '#d8cdb4' : '#b9ad92'}" stroke="#6d6250" stroke-width=".05"/>`;
  };
  const dustSvg = (id, c = '#d9c8a2') => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset=".55" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`
    + `<circle r="1.6" fill="url(#${id})"/><circle cx="1" cy="-.4" r="1.1" fill="url(#${id})"/><circle cx="-.9" cy="-.25" r="1" fill="url(#${id})"/>`;

  // Drewniany młotek (v1, v2): trzonek wzdłuż dłoni, głowa w poprzek; tip = środek czoła po stronie −x.
  const MALLET_TIP = [-1.05, 5.0];
  // Malowane narzędzia (props.js, img/prop-*) w ramkach wektorowych rysunków; bez malunku (?paint=0) wektor.
  const PK = R.kit || {};
  const PNT = !!PK.painted?.();
  const malletV = '<path d="M0,-.9 L0,5.4" stroke="#6b4a2a" stroke-width=".55" stroke-linecap="round"/>'
    + '<path d="M-1.05,4.2 Q-1.15,5 -1.05,5.8 L1.05,5.8 Q1.15,5 1.05,4.2 Z" fill="#9a7244" stroke="#3e2814" stroke-width=".18" stroke-linejoin="round"/>'
    + '<path d="M-.8,4.45 L.8,4.45" stroke="#c49a66" stroke-width=".16" opacity=".8"/>'
    + '<path d="M-1,4.4 L-1,5.6" stroke="#5b3d1f" stroke-width=".14"/>';
  const malletSvg = PNT ? PK.pimg('mallet', [-0.81, -0.9, 1.9, 6.75]) : malletV;

  // =====================================================================================================================
  // v0 — rów i motyka
  // =====================================================================================================================
  function trench() {
    const DUR = 10.0;
    // Motyka: drzewce od chwytu bliższej dłoni (y −4,4 … 9,6), ostrze żelazne na końcu, skierowane w stronę −x.
    const MATTOCK_TIP = [-3.0, 9.9]; // krawędź ostrza
    const MS = -3.6; // dalsza dłoń na drzewcu (bliżej końca trzonka)
    const mattockV = '<path d="M0,-4.6 L0,9.9" stroke="#6b4a2a" stroke-width=".72" stroke-linecap="round"/>'
      + '<path d="M.18,-4.2 L.18,8.6" stroke="#8a6238" stroke-width=".18" opacity=".8"/>'
      + '<path d="M.55,9.0 L-.4,9.0 L-3.15,9.65 L-3.0,10.15 L-.4,10.35 L.55,10.35 Z" fill="#5a5c63" stroke="#232428" stroke-width=".18" stroke-linejoin="round"/>'
      + '<path d="M-2.9,9.95 L-.5,9.75" stroke="#a7aab1" stroke-width=".14"/>'
      + '<path d="M.55,9.15 L1.25,9.35 L1.25,10.0 L.55,10.25 Z" fill="#46484e" stroke="#232428" stroke-width=".14"/>';
    const mattockSvg = PNT ? PK.pimg('mattock', [-2.54, -4.6, 5.2, 15.1]) : mattockV;
    const DIG = [8.3, 0.25]; // ostrze wchodzi w ziemię 12 px przed stopami bohatera (spec), najwyżej 0,35 u w głąb
    const HEAP = [14.2, -0.2];
    // Rów: wykopany dół z ciemnym dnem, krawędzie z grudami, a za nim hałda ziemi (propsB, pod stopami).
    // malowany rów i hałda (img/prop-trench, prop-heap: grudy są w obrazie); bez malunku wektor niżej
    const groundP = () => `${PK.pimg('trench', [4.0, -1.05, 11.2, 2.85])}${PK.pimg('heap', [HEAP[0] - 3.7, -2.95, 7.4, 3.4])}`;
    const groundSvg = () => {
      if (PNT) return groundP();
      const rnd = pick(5531);
      let s = '<ellipse cx="9.6" cy=".4" rx="5.4" ry="1.25" fill="#5e4026"/>'
        + '<path d="M4.4,.35 Q9.6,-1.0 14.8,.35 Q9.6,.9 4.4,.35 Z" fill="#3b2614"/>'
        + '<path d="M4.6,.55 Q9.6,1.75 14.6,.55" fill="none" stroke="#9a7650" stroke-width=".35"/>'
        + `<path d="M${HEAP[0] - 3.4},.4 Q${HEAP[0] - 1.8},-2.3 ${HEAP[0]},-2.5 Q${HEAP[0] + 2},-2.2 ${HEAP[0] + 3.4},.4 Z" fill="#8a6640" stroke="#4e3420" stroke-width=".16"/>`
        + `<path d="M${HEAP[0] - 2.2},-1.0 Q${HEAP[0] - 0.6},-2.1 ${HEAP[0] + 0.8},-1.9" fill="none" stroke="#a98458" stroke-width=".3" stroke-linecap="round"/>`;
      for (let i = 0; i < 14; i++) {
        const x = 4.5 + rnd() * 14;
        const y = 0.1 + rnd() * 1.2;
        s += `<g transform="translate(${r2(x)},${r2(y)})">${clodSvg(i)}</g>`;
      }
      return s;
    };
    // Motyka odstawiona: ostrze wbite w dno rowu, trzonek ukośnie w górę — dłonie puszczają ją dokładnie w tym ułożeniu.
    const A_REST = -15;
    const G_REST = P2(grip([9.4, 0.7], A_REST, MATTOCK_TIP));
    const restSvg = `<g transform="translate(${G_REST[0]},${G_REST[1]}) rotate(${A_REST})">${mattockSvg}</g>`;
    // Kosz z wikliny, trzymany za kabłąk: chwyt w środku kabłąka, dno 3,2 u niżej.
    // malowany kosz z ziemią; pusty — ten sam z cieniem wnętrza zamiast ziemi; kabłąk zostaje wektorem
    const basketP = (full) => `${PK.pimg('basket', [-2.35, 1.05, 4.7, 3.84])}`
      + (full ? '' : '<ellipse cx="0" cy="1.55" rx="2.05" ry=".5" fill="#3a2612" opacity=".88"/>')
      + '<path d="M-2.2,1.35 Q0,-1.6 2.2,1.35" fill="none" stroke="#6e4f24" stroke-width=".32"/>';
    const basketSvg = (full) => (PNT ? basketP(full) : basketV(full));
    const basketV = (full) => '<g transform="scale(1,1.14)"><path d="M-2.2,1.2 Q-2.3,3.9 -1.6,4.4 L1.6,4.4 Q2.3,3.9 2.2,1.2 Z" fill="#a0783e" stroke="#4e3418" stroke-width=".16"/>'
      + '<path d="M-2.15,2.1 L2.15,2.1 M-2.1,3.0 L2.1,3.0 M-1.9,3.8 L1.9,3.8" stroke="#6e4f24" stroke-width=".14"/>'
      + '<path d="M-1.3,1.25 L-1.2,4.35 M0,1.25 L0,4.4 M1.3,1.25 L1.2,4.35" stroke="#7c5a2c" stroke-width=".1" opacity=".7"/>'
      + '<path d="M-2.2,1.2 Q0,-1.4 2.2,1.2" fill="none" stroke="#6e4f24" stroke-width=".32"/>'
      + (full ? '<path d="M-2.1,1.25 Q-1,.2 0,.45 Q1.1,.1 2.1,1.25 Z" fill="#7a5634" stroke="#4a3018" stroke-width=".12"/>' : '') + '</g>';
    const BASKET_AT = [6.2, -5.0]; // kosz stoi przy rowie (chwyt kabłąka)

    const keys = [];
    const contacts = [];
    const hits = [];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    const footN = [-3.6, 0];
    const footF = [2.9, 0];
    // Trafienie: ostrze w ziemi, plecy pochylone, miednica nisko i z tyłu.
    const A_HIT = -36;
    const hipHit = [-1.0, -13.9];
    const leanHit = 38;
    const hitP = twoAt(DIG, A_HIT, MATTOCK_TIP, MS);
    // Zamach: motyka nad głową, drzewce za plecami.
    const hipTop = [-0.5, -15.1];
    const leanTop = 6;
    const A_TOP = 158;
    // chwyt bliższej dłoni na szczycie: nadgarstek nad czołem, motyka za plecami
    const gTop = add(pol(hipTop, leanTop, 168, ARM * 0.9), rot(GR, A_TOP));
    const top = two(gTop, A_TOP, MS);
    // Przejście zamach → trafienie po łuku wokół barku: kąt nadgarstka i kąt motyki liniowo.
    const wHit = hitP.handN;
    const [aW, rW] = polOf(hipHit, leanHit, wHit);
    const arc = (f) => {
      const hip = P2(lerp2(hipTop, hipHit, f));
      const lean = r2(lerp(leanTop, leanHit, f));
      const w = pol(hip, lean, lerp(168, aW, f), lerp(ARM * 0.9, rW, f));
      const a = lerp(A_TOP, A_HIT + 360, f); // motyka przechodzi nad głową: kąt rośnie przez 180° i 270°
      return { hip, lean, ...two(add(w, rot(GR, a)), a, MS) };
    };
    // Podważenie: ostrze stoi w ziemi, trzonek idzie w dół i do siebie (obrót wokół krawędzi ostrza).
    const lever = (da) => twoAt(add(DIG, [-0.25, -0.15]), A_HIT + da, MATTOCK_TIP, MS); // trzonek w dół, do siebie
    const base = { hip: hipTop, lean: leanTop, head: 2, ...top, footN, footF, footNa: 0, footFa: 0, root: [0, 0] };
    K(0, base);
    const strike = (t0, n) => {
      // t0 → +0.7 zamach (od poprzedniego podważenia), +0.18 cios, +0.4 podważenie, +0.3 wyrwanie skiby
      K(t0 + 0.12, { ...arc(0.08), head: 6, ease: 'linear' });
      K(t0 + 0.16, { ...arc(0.45), head: 12, ease: 'linear' });
      K(t0 + 0.2, { ...arc(0.8), head: 16, ease: 'linear' });
      K(t0 + 0.24, { hip: hipHit, lean: leanHit, head: 20, ...hitP, ease: 'out' });
      contacts.push({ t: r2(t0 + 0.24), hand: 'N', prop: 'mattock', tip: MATTOCK_TIP, target: DIG });
      hits.push({ t: t0 + 0.24, p: [DIG[0] - 0.4, -0.3], n });
      K(t0 + 0.36, { hip: P2(add(hipHit, [-0.05, 0.1])), lean: leanHit + 1, ease: 'inout' });
      K(t0 + 0.68, { hip: P2(add(hipHit, [-0.4, 0.2])), lean: leanHit + 2, head: 16, ...lever(10), ease: 'inout' });
      contacts.push({ t: r2(t0 + 0.68), hand: 'N', prop: 'mattock', tip: MATTOCK_TIP, target: add(DIG, [-0.25, -0.15]) });
      // skiba odrywa się: motyka podrzuca ją w stronę hałdy
      K(t0 + 0.9, { hip: P2(add(hipHit, [-0.2, -0.2])), lean: leanHit - 4, head: 12, ...twoAt([DIG[0] + 0.6, -1.4], A_HIT - 6, MATTOCK_TIP, MS), ease: 'in' });
      hits.push({ t: t0 + 0.92, p: [DIG[0] + 0.4, -1.4], n, toss: true });
      // zamach: dłonie łukiem w górę nad głowę
      const lift = (f) => {
        const hip = P2(lerp2(hipHit, hipTop, f));
        const lean = r2(lerp(leanHit - 10, leanTop, f));
        const w = pol(hip, lean, lerp(70, 168, f), ARM * lerp(0.8, 0.9, f));
        const a = lerp(A_HIT - 6, A_TOP - 360, f); // z powrotem nad głowę
        return { hip, lean, ...two(add(w, rot(GR, a)), a, MS) };
      };
      K(t0 + 1.12, { ...lift(0.45), head: 6, ease: 'linear' });
      K(t0 + 1.35, { ...lift(0.85), head: 2, ease: 'out' });
      K(t0 + 1.5, { ...base, ease: 'in' });
    };
    strike(0, 0);
    strike(1.5, 1);
    strike(3.0, 2);
    strike(4.5, 3);
    // Wbija motykę w rów i zostawia ją, kuca przy koszu. Dalsza część idzie w tempie 0,85 (T), żeby zmieścić się w 10 s.
    const t1 = 6.0;
    const T = (x) => t1 + x * 0.85;
    const hipRest = [0.8, -13.6];
    const restK = { hip: hipRest, lean: 40, head: 14, ...two(G_REST, A_REST, MS) };
    K(T(0.45), { ...restK, ease: 'inout' });
    K(T(0.55), { hide: ['mattock'], show: ['mattockRest'] });
    // kosz: bliższa dłoń na kabłąku, dalsza oparta o kolano, a przy dźwiganiu i wysypie podpiera kosz od spodu
    const knee = { handF: [3.2, -10.6], handFa: -40 };
    const bk1 = (G, a = -96) => ({ handN: P2(wrist(G, a)), handNa: a });
    const squat = { hip: [0.4, -10.6] };
    K(T(1.0), { ...squat, hip: [1.1, -10.3], lean: 61, head: 24, ...bk1(BASKET_AT), ...knee, ease: 'inout' });
    K(T(1.1), { hide: ['basketGround'], show: ['basket'] });
    // nabiera ziemię: kosz zanurza się w rowie i wraca pełny
    K(T(1.5), { hip: [0.8, -10.4], lean: 52, head: 30, ...bk1([7.6, -5.4], -64) });
    K(T(1.8), { ...bk1([8.2, -5.6], -40), hide: ['basket'], show: ['basketFull'] });
    // wstaje z pełnym koszem przy brzuchu (obie dłonie) i wysypuje go na hałdę
    K(T(2.25), { hip: [0.6, -14.3], footN: [-3.6, 0], footNa: 0, lean: 12, head: 8, ...bk1([6.8, -14.0], -92), handF: [5.0, -14.4], handFa: -70, ease: 'inout' });
    K(T(2.55), { hip: [0.9, -14.4], lean: 34, head: 22, ...bk1([9.8, -13.4], -196), handF: [6.4, -14.6], handFa: -100 }); // kosz dnem w górę: ziemia sypie się z wylotu
    hits.push({ t: T(2.5), p: [10.2, -12.4], n: 9, pour: true });
    K(T(2.75), { ...bk1([9.9, -13.2], -214), handF: [6.5, -14.4], handFa: -104, hide: ['basketFull'], show: ['basket'] });
    // odstawia pusty kosz przy rowie
    K(T(3.15), { ...squat, hip: [1.1, -10.3], lean: 61, head: 16, ...bk1(BASKET_AT), ...knee });
    K(T(3.25), { hide: ['basket'], show: ['basketGround'] });
    // prostuje się i ociera czoło przedramieniem bliższej ręki; dalsza ręka na krzyżu
    const hipUp = [-0.3, -15.0];
    K(T(3.55), { hip: hipUp, footN: [-3.6, 0], footNa: 0, lean: 2, head: 0, handN: pol(hipUp, 2, 30, ARM * 0.92), handNa: -26, handF: [-3.0, -17.6], handFa: -24, ease: 'inout' });
    K(T(3.72), { handN: pol(hipUp, -2, 112, ARM * 0.62), handNa: -128, lean: -2, head: 10 });
    K(T(3.92), { handN: pol(hipUp, -3, 134, ARM * 0.58), handNa: -150, head: 14, lean: -3 });
    // wyciąga motykę z rowu i podnosi do zamachu
    K(T(4.25), { ...restK, ease: 'inout' });
    K(T(4.33), { hide: ['mattockRest'], show: ['mattock'] });
    K(DUR, base);

    // grudy: przy trafieniu kilka odprysków ziemi, przy podrzucie skiby większe grudy lecą na hałdę, przy wysypie kosza
    // strumień ziemi spada na hałdę
    const props = {
      ground: { at: [0, 0], z: 'propsB', svg: groundSvg() },
      mattock: { slot: 'toolN', svg: mattockSvg },
      mattockRest: { at: [0, 0], z: 'propsB', svg: restSvg },
      basketGround: { at: BASKET_AT, z: 'propsB', svg: basketSvg(false) },
      basket: { slot: 'toolN', svg: basketSvg(false) },
      basketFull: { slot: 'toolN', svg: basketSvg(true) },
    };
    const rnd = pick(7177);
    for (let i = 0; i < 6; i++) {
      const ev = hits.filter((h) => (h.toss ? i < 4 : h.pour ? true : i >= 3)).map((h) => {
        if (h.toss) return { t: h.t + i * 0.02, p: h.p, vx: [6, 10], vy: [-9, -6] };
        if (h.pour) return { t: h.t + i * 0.05, p: add(h.p, [i * 0.25, 0]), vx: [0.5, 2], vy: [0, 2] };
        return { t: h.t, p: h.p, vx: [-3, 5], vy: [-7, -4] };
      });
      props[`clod${i}`] = { at: [0, 0], z: 'propsF', svg: clodSvg(i), anim: flyAnim(DUR, ev, rnd, 40, i % 2 ? -0.6 : 0.2) };
    }
    props.dust = { at: [0, 0], z: 'propsF', svg: dustSvg('ak-st-d0', '#b89a72'), anim: puffAnim(DUR, hits.filter((h) => !h.toss && !h.pour).map((h) => ({ t: h.t, p: add(h.p, [0.5, -0.4]) }))) };
    return { name: 'site-trench', v: 0, dur: DUR, props, keys, contacts };
  }

  // =====================================================================================================================
  // v1 — mur z kamieni
  // =====================================================================================================================
  function wall() {
    const DUR = 12.0;
    const COURSE = -6.2; // wierzch warstwy, na którą idzie kamień (9 px nad ziemią u bohatera)
    const SET = [9.0, COURSE]; // środek podstawy nowego kamienia
    const PILE = [-6.6, 0];
    const PILE_TOP = [-6.4, -4.2]; // podstawa górnego kamienia pryzmy (trzy warstwy, żeby murarz sięgnął z przysiadu)
    // Malowany kamień (img/prop-stoneN) dopasowany do ramki w × h: grupa wg proporcji, odcień c wybiera kamień w grupie.
    const TONES = ['#b9ad94', '#c6bba3', '#ab9f86', '#cfc5ae', '#c2b69d', '#b2a68c', '#a99d84', '#b9ad94'];
    const stoneP = (w, h, c) => {
      const g = w / h > 1.75 ? 0 : w / h > 1.25 ? 4 : 8;
      const t = Math.max(0, TONES.indexOf(c)) % 4;
      return PK.pimg(`stone${g + t}`, [r2(-w / 2), r2(-h - 0.1), r2(w), r2(h + 0.15)]);
    };
    const stone = (w, h, c = '#b9ad94') => (PNT ? stoneP(w, h, c) : stoneV(w, h, c));
    const stoneV = (w, h, c = '#b9ad94') => `<path d="M${r2(-w / 2)},0 L${r2(-w / 2 + 0.2)},${r2(-h)} L${r2(w / 2 - 0.15)},${r2(-h - 0.1)} L${r2(w / 2)},0 Z" fill="${c}" stroke="#5e5444" stroke-width=".16" stroke-linejoin="round"/>`
      + `<path d="M${r2(-w / 2 + 0.35)},${r2(-h + 0.3)} L${r2(w / 2 - 0.4)},${r2(-h + 0.25)}" stroke="#e4dccb" stroke-width=".18" opacity=".8"/>`
      + `<path d="M${r2(w / 2 - 0.2)},${r2(-h + 0.3)} L${r2(w / 2 - 0.12)},-.1" stroke="#7b705c" stroke-width=".16" opacity=".6"/>`;
    // Mur: dwie gotowe warstwy kamieni polnych z gliną w spoinach, od 6,8 do 15 u przed stopami.
    const wallSvg = () => {
      const rnd = pick(2207);
      let s = '<ellipse cx="12.6" cy=".3" rx="7.4" ry="1.1" fill="#1e1408" opacity=".24"/>';
      const tones = ['#b9ad94', '#c6bba3', '#ab9f86', '#cfc5ae'];
      // mur rośnie schodkowo: im dalej od murarza, tym więcej warstw (widać, że to mur w budowie, a nie pryzma)
      const rows = [[0, -3.1, 6.8, 19.6], [-3.1, COURSE, 10.6, 19.4], [COURSE, -9.3, 13.8, 19.5], [-9.3, -12.3, 16.4, 19.4]];
      for (const [y0, y1, x0, x1] of rows) {
        let x = x0;
        while (x < x1 - 0.6) {
          const w = Math.min(x1 - x, 2.2 + rnd() * 1.6);
          s += `<g transform="translate(${r2(x + w / 2)},${y0})">${stone(w - 0.12, y0 - y1 - 0.1, tones[Math.floor(rnd() * 4)])}</g>`;
          x += w;
        }
      }
      // glina w spoinach i rozmaz zaprawy na wierzchu warstw
      s += `<path d="M6.8,-3.1 L19.6,-3.1 M10.6,${COURSE} L19.4,${COURSE} M13.8,-9.3 L19.5,-9.3" stroke="#8d7a5c" stroke-width=".22" opacity=".8"/>`;
      // koryto z gliną przy murze
      s += PNT ? PK.pimg('trough', [17.1, -1.75, 5.0, 2.25]) // malowane koryto z gliną
        : '<path d="M17.4,.4 L17.9,-1.4 L21.4,-1.4 L21.9,.4 Z" fill="#7a5a36" stroke="#3e2814" stroke-width=".14"/><path d="M18.0,-1.3 Q19.6,-2.0 21.3,-1.3" fill="#9c8058" stroke="#5e4630" stroke-width=".1"/>';
      return s;
    };
    // Kamień nowy: najpierw w pryzmie, potem w dłoniach, potem na murze. Pod warstwą wyżej leży na pierwszej (-3,1);
    // żeby trafić na 9 px (spec), kowal kładzie go na podkładce z płaskiego kamienia.
    const NEW = stone(3.1, 2.6, '#c2b69d');
    const pileSvg = () => {
      let s = `<ellipse cx="${PILE[0]}" cy=".3" rx="4" ry=".9" fill="#1e1408" opacity=".2"/>`;
      for (const [x, y, w, h, c] of [[-2.2, 0, 2.6, 1.9, '#b2a68c'], [0.4, 0, 2.8, 2.1, '#c6bba3'], [2.4, 0, 1.9, 1.5, '#a99d84'], [-0.9, -1.9, 2.5, 1.7, '#cfc5ae'], [1.4, -2.0, 2.3, 2.2, '#b9ad94']]) {
        s += `<g transform="translate(${r2(PILE[0] + x)},${y})">${stone(w, h, c)}</g>`;
      }
      return s;
    };
    const shimSvg = `<g transform="translate(${SET[0]},-3.1)">${stone(3.4, 3.1, '#a99d84')}</g>`;

    const keys = [];
    const contacts = [];
    const hits = [];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    const footN = [-2.6, 0];
    const footF = [3.0, 0];
    // Klepanie młotkiem: kamień na murze, murarz w wykroku, dalsza dłoń na udzie.
    const hipW = [0.6, -13.6];
    const leanW = 26;
    const TAP_A = -60;
    const tapP = (dx) => [SET[0] + dx, SET[1] - 2.6 - 0.05]; // wierzch kamienia
    const restF = { handF: [2.4, -14.4], handFa: -14 };
    const tapKeys = (P, f = 1) => {
      const hit = P2(wrist(grip(P, TAP_A, MALLET_TIP), TAP_A));
      const Sh = shN(hipW, leanW);
      const E = window.KISRig.ik2(Sh, hit, B.ua, B.fa, -1).joint;
      const w1 = add(E, rot(sub(hit, E), -40 * f * 0.55));
      const up = P2(add(Sh, rot(sub(w1, Sh), -40 * f * 0.45)));
      return { hit: { handN: hit, handNa: TAP_A }, up: { handN: up, handNa: r2(TAP_A - 50 * f) } };
    };
    const t0k = tapKeys(tapP(0));
    const base = { root: [0, 0], hip: hipW, lean: leanW, head: 18, ...t0k.up, ...restF, footN, footF, footNa: 0, footFa: 0, face: 1 };
    K(0, base);
    let t = 0;
    for (const [dx, f] of [[0, 1], [-0.6, 0.8], [0.6, 1.1]]) {
      const tk = tapKeys(tapP(dx), f);
      K(t + 0.42, { ...tk.up, ease: 'in' });
      K(t + 0.6, { ...tk.hit, head: 19, ease: 'out' });
      contacts.push({ t: r2(t + 0.6), hand: 'N', prop: 'mallet', tip: MALLET_TIP, target: tapP(dx) });
      hits.push({ t: t + 0.6, p: tapP(dx) });
      K(t + 0.72, { handN: P2(lerp2(tk.hit.handN, tk.up.handN, 0.3)), handNa: TAP_A - 14, ease: 'inout' });
      t += 0.8;
    }
    K(2.6, { ...t0k.up });
    // Celuje okiem wzdłuż warstwy: schyla się nisko nad murem, głowa przekrzywiona, młotek opuszczony.
    const hipS = [1.2, -12.4];
    K(3.1, { hip: hipS, lean: 42, head: 28, handN: pol(hipS, 42, 18, ARM * 0.9), handNa: -24, handF: [3.4, -11.6], handFa: -30 });
    K(3.7, { head: 36, lean: 45 });
    K(4.1, { head: 24, lean: 40 });
    // prostuje się i przekłada młotek do dalszej dłoni (dłonie spotykają się przed brzuchem)
    const hipU = [-0.2, -15.6];
    const fN = [-1.4, 0];
    const fF = [1.4, 0];
    const pass = { handN: [2.6, -16.2], handNa: -70, handF: [2.4, -16.4], handFa: -60 };
    K(4.5, { hip: [0.2, -15.2], lean: 6, head: 4, ...pass });
    K(4.6, { hide: ['mallet'], show: ['malletF'] });
    // stopy schodzą się drobnymi krokami (każda uniesiona), żeby obrót odbył się w miejscu
    K(4.7, { footF: [2.2, -0.9], footFa: -8 });
    K(4.8, { footF: fF, footFa: 0, ease: 'in' });
    K(4.86, { footN: [-2.0, -0.9], footNa: 16 });
    K(4.95, { hip: hipU, lean: 3, head: 2, handN: [1.8, -14.6], handNa: -10, handF: [-1.0, -14.4], handFa: 6, footN: fN, footNa: 0, ease: 'in' });
    // Obrót do pryzmy: odbicie przez face, stopy ustawione symetrycznie, więc stoją w tym samym miejscu.
    K(5.2, { face: -1, head: 0 });
    // w lustrze pryzma jest z przodu: głęboki przysiad, bliższa dłoń chwyta górny kamień
    const HOLD = [1.4, 1.4]; // podstawa kamienia względem chwytu (świat, przy dłoni −90°)
    const holdK = (base0) => ({ handN: P2(wrist(sub(base0, HOLD), -90)), handNa: -90 });
    const pileL = [-PILE_TOP[0], PILE_TOP[1]]; // podstawa górnego kamienia w układzie lustra
    const hipP = [1.0, -9.8];
    K(5.75, { hip: hipP, lean: 58, head: 24, ...holdK(pileL), handF: [3.0, -9.8], handFa: -30, ease: 'inout' });
    K(5.85, { hide: ['stonePile', 'stoneSet'], show: ['stoneHeld'] }); // murarz stoi tyłem do muru: kamień „z pętli” znika
    // wstaje z kamieniem przy piersi, obraca się z powrotem
    const hipL = [0.0, -15.4];
    K(6.5, { hip: hipL, lean: 6, head: 4, ...holdK([3.6, -14.0]), handF: [-0.6, -14.6], handFa: 4, footN: fN, footF: fF, ease: 'inout' });
    K(6.75, { hip: [-0.1, -15.6] });
    K(7.0, { face: 1 });
    // w przód do muru: wykrok, kamień nad warstwą, kładzie go na podkładce
    K(7.18, { footF: [2.2, -0.9], footFa: -8, hip: [0.3, -15.2] });
    K(7.3, { footF, footFa: 0, ease: 'in' });
    K(7.4, { footN: [-2.0, -0.9], footNa: 16 });
    K(7.55, { hip: [0.5, -14.4], lean: 16, head: 12, footN, footNa: 0, ...holdK([5.8, -11.2]), handF: [2.0, -14.6], handFa: -10, ease: 'inout' });
    const hipSet = [1.0, -11.8];
    K(8.15, { hip: hipSet, lean: 48, head: 24, ...holdK(SET), handF: [3.6, -11.0], handFa: -30 });
    contacts.push({ t: 8.15, hand: 'N', prop: 'stone', tip: [-HOLD[0], HOLD[1]], target: SET }); // tip w układzie dłoni (obrót 90°)
    K(8.25, { hide: ['stoneHeld'], show: ['stoneSet', 'stonePile'] }); // pryzma odzyskuje kamień, gdy murarz patrzy w mur
    hits.push({ t: 8.25, p: [SET[0] - 1.4, SET[1]], dust: true });
    // dosuwa kamień dłonią (dwa pchnięcia), prostuje się i przekłada młotek z powrotem
    K(8.55, { ...holdK(add(SET, [-0.25, 0])) });
    K(8.8, { ...holdK(SET) });
    K(9.4, { hip: [0.3, -14.6], lean: 12, head: 8, ...pass });
    K(9.5, { hide: ['malletF'], show: ['mallet'] });
    K(10.1, { hip: hipW, lean: leanW, head: 18, ...t0k.up, ...restF, ease: 'inout' });
    // pierwsze, osadzające stuknięcie przed pętlą
    const tk = tapKeys(tapP(-0.2), 0.7);
    K(10.7, { ...tk.up, ease: 'in' });
    K(10.9, { ...tk.hit, ease: 'out' });
    contacts.push({ t: 10.9, hand: 'N', prop: 'mallet', tip: MALLET_TIP, target: tapP(-0.2) });
    hits.push({ t: 10.9, p: tapP(-0.2) });
    K(11.2, { ...t0k.up });
    K(DUR, base);

    const props = {
      wall: { at: [0, 0], z: 'propsB', svg: wallSvg() + shimSvg },
      pile: { at: [0, 0], z: 'propsB', svg: pileSvg() },
      stonePile: { at: PILE_TOP, z: 'propsB', svg: NEW },
      stoneSet: { at: [SET[0], SET[1]], z: 'propsB', svg: NEW },
      // kamień w dłoni: obrót o 90° znosi kąt dłoni −90°, więc kamień stoi prosto, podstawą HOLD od chwytu
      stoneHeld: { slot: 'toolN', svg: `<g transform="rotate(90) translate(${HOLD[0]},${HOLD[1]})">${NEW}</g>` },
      mallet: { slot: 'toolN', svg: malletSvg },
      malletF: { slot: 'toolF', svg: malletSvg },
    };
    const rnd = pick(4513);
    for (let i = 0; i < 6; i++) {
      const ev = hits.map((h) => ({ t: h.t, p: h.p, vx: [-4, 6], vy: [-8, -4] }));
      props[`chip${i}`] = { at: [0, 0], z: 'propsF', svg: chipSvg(i), anim: flyAnim(DUR, ev, rnd, 40, i % 2 ? -3.1 : 0.2) };
    }
    props.dust = { at: [0, 0], z: 'propsF', svg: dustSvg('ak-st-d1'), anim: puffAnim(DUR, hits.filter((h, i) => h.dust || i % 2 === 0).map((h) => ({ t: h.t, p: h.p }))) };
    return { name: 'site-wall', v: 1, dur: DUR, props, keys, contacts };
  }

  // =====================================================================================================================
  // v2 — sznur mierniczy
  // =====================================================================================================================
  function rope() {
    const DUR = 12.0;
    const STAKE = [9.6, 0]; // pal mierniczy (w zasięgu klęczącego; spec: 16 px = 11 u, ale tam ręka nie sięga)
    const STOP = -6.4; // wierzch pala
    const PEG = [7.5, 0]; // kołek znaczący, wbijany młotkiem przed stopą
    const FAR = [41.4, -2.8]; // drugi koniec sznura poza postacią (60 px dalej, 4 px w górę)
    // Klęk: bliższe kolano na ziemi, dalsza stopa z przodu.
    const kneel = { hip: [0.6, -8.4], footN: [-4.9, 0], footNa: 64, footF: [3.4, 0], footFa: 0 };
    const leanK = 20;
    // Sznur w dłoni: odcinek od chwytu do FAR przy danej pozie (napięty, z węzłami co 3,2 u).
    const KNOT = 3.2;
    const ropeLine = (len, sag = 0) => {
      let s = `<path d="M0,0 Q${r2(len / 2)},${r2(sag)} ${r2(len)},0" fill="none" stroke="#b39260" stroke-width=".34" stroke-linecap="round"/>`
        + `<path d="M0,-.08 Q${r2(len / 2)},${r2(sag - 0.08)} ${r2(len)},-.08" fill="none" stroke="#dcc08c" stroke-width=".1" opacity=".8"/>`;
      for (let x = 1.2; x < len - 0.5; x += KNOT) {
        const y = sag * 4 * (x / len) * (1 - x / len) * 0.5;
        s += `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx=".28" ry=".24" fill="#8a6a3c" stroke="#5a4020" stroke-width=".07"/>`;
      }
      return s;
    };
    // Sznur trzymany w dłoni: rysowany w układzie dłoni od chwytu w stronę FAR dla pozy klucza `pose` (wrist, a).
    const ropeInHand = (w, a) => {
      const G = add(w, rot(GR, a));
      const d = sub(FAR, G);
      const len = Math.hypot(d[0], d[1]);
      const ang = Math.atan2(d[1], d[0]) / RAD - a; // kąt sznura w układzie dłoni (od osi +x)
      return `<g transform="rotate(${r2(ang)})">${ropeLine(len, 0)}</g>`;
    };
    const stakeSvg = PNT ? PK.pimg('mstake', [-0.4, STOP - 0.1, 1.2, -STOP + 0.35])
      : `<path d="M-.5,0 L-.45,${STOP + 0.6} L0,${STOP} L.45,${STOP + 0.6} L.5,0 Z" fill="#8a6238" stroke="#3e2814" stroke-width=".14"/>`
      + `<path d="M-.2,-.2 L-.18,${STOP + 0.8}" stroke="#b08454" stroke-width=".14" opacity=".8"/>`;
    const tiedSvg = () => {
      const top = [STAKE[0], STOP + 1.2];
      const d = sub(FAR, top);
      return `<g transform="translate(${top[0]},${top[1]}) rotate(${r2(Math.atan2(d[1], d[0]) / RAD)})">${ropeLine(Math.hypot(d[0], d[1]), 0.6)}</g>`
        + `<ellipse cx="${top[0]}" cy="${top[1]}" rx=".62" ry=".34" fill="#8a6a3c" stroke="#5a4020" stroke-width=".08"/>`;
    };
    // kołek od ziemi (y 0) do wierzchu −2; wbijanie skraca go skalą w pionie (anim), więc nic nie wystaje pod ziemię
    const pegSvg = PNT ? `${PK.pimg('peg', [-0.3, -2.1, 0.6, 2.45])}<ellipse cy=".1" rx=".7" ry=".2" fill="#5e4026" opacity=".5"/>` : '<path d="M-.32,.05 L-.3,-2.0 L.3,-2.0 L.32,.05 Z" fill="#a37a48" stroke="#3e2814" stroke-width=".12"/>'
      + '<ellipse cy="-2.0" rx=".34" ry=".14" fill="#c9a26e" stroke="#3e2814" stroke-width=".08"/>'
      + '<ellipse cy=".1" rx=".7" ry=".2" fill="#5e4026" opacity=".5"/>';

    const keys = [];
    const contacts = [];
    const hits = [];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    // Napina sznur: bliższa dłoń przy biodrze ciągnie, dalsza z przodu prowadzi sznur (obie dokładnie na linii sznuru).
    const A_R = -100; // kąt dłoni trzymającej sznur (pięść w poprzek sznura)
    const onRope = (w, a, s) => { // punkt chwytu dalszej dłoni s u wzdłuż sznuru od chwytu bliższej
      const G = add(w, rot(GR, a));
      const d = sub(FAR, G);
      const u = [d[0] / Math.hypot(...d), d[1] / Math.hypot(...d)];
      return add(G, [u[0] * s, u[1] * s]);
    };
    const W0 = [3.4, -13.4]; // nadgarstek bliższej dłoni w pozie z t = 0
    const pull = (dw, s, lean = leanK, a = A_R) => {
      const w = add(W0, dw);
      const GF = onRope(w, a, s);
      return { handN: P2(w), handNa: a, handF: P2(wrist(GF, a + 6)), handFa: a + 6, lean };
    };
    const base = { root: [0, 0], ...kneel, lean: leanK, head: 6, ...pull([0, 0], 5.2) };
    K(0, base);
    // dwa szarpnięcia: tułów odchyla się, dłonie idą do siebie po linii sznuru
    K(0.6, { ...pull([-0.7, 0.25], 5.2, leanK - 8), head: 2, ease: 'out' });
    K(1.2, { ...pull([0, 0], 5.2), head: 6 });
    K(1.7, { ...pull([-0.9, 0.3], 5.0, leanK - 10), head: 0, ease: 'out' });
    K(2.4, { ...pull([0, 0], 5.2), head: 8 });
    // czyta węzły: dalsza dłoń przesuwa się po sznurze od węzła do węzła, głowa idzie za nią
    let tt = 2.4;
    for (const [s, h] of [[5.9, 12], [6.7, 16], [7.4, 19]]) {
      K(tt + 0.35, { ...pull([0, 0], s, leanK + (s - 5) * 7), head: h, ease: 'inout' });
      contacts.push({ t: r2(tt + 0.35), hand: 'F', prop: 'rope', note: 'dłoń na linii sznuru' });
      K(tt + 0.75, { head: h + 3 });
      tt += 0.75;
    }
    // wraca dłonią i przywiązuje sznur do pala: bliższa dłoń kręci pętlę wokół wierzchołka
    K(5.0, { ...pull([0.4, -0.2], 5.2, leanK + 4), head: 10 });
    const top = [STAKE[0], STOP + 1.2];
    const tie = (dx, dy, a) => ({ handN: P2(wrist(add(top, [dx, dy]), a)), handNa: a });
    // dalsza dłoń wraca na kolano, bliższa owija sznur wokół wierzchołka pala (kółko dłonią)
    const knee = { handF: [3.2, -9.0], handFa: -30 };
    const LT = leanK + 22;
    K(5.5, { lean: LT, head: 18, ...tie(-0.5, -0.4, -70), ...knee });
    K(5.62, { hide: ['rope'], show: ['ropeTied'] });
    K(5.8, { ...tie(0.4, -0.8, -100) });
    K(6.05, { ...tie(0.3, 0.3, -40) });
    K(6.3, { ...tie(-0.4, -0.3, -80) });
    // bierze młotek oparty o pal (głowica na ziemi, trzonek w górę) i wbija kołek: cztery uderzenia, kołek schodzi
    const A_REST = 12;
    const MREST = [STAKE[0] - 1.6, -5.6]; // chwyt młotka w spoczynku
    const restK = { handN: P2(wrist(MREST, A_REST)), handNa: A_REST };
    K(6.7, { lean: LT, head: 16, ...restK });
    K(6.8, { hide: ['malletRest'], show: ['mallet'] });
    const PEG_TOPS = [-2.0, -1.6, -1.25, -0.95, -0.7];
    const A_P = -55;
    const pegHit = (i) => P2(wrist(grip([PEG[0], PEG_TOPS[i]], A_P, MALLET_TIP), A_P));
    const hipH = [0.9, -8.6];
    const LH = leanK + 22;
    let t = 6.8;
    for (let i = 0; i < 4; i++) {
      const lean = LH + i * 3; // kołek coraz niżej: pochyla się coraz bardziej
      const Sh = shN(hipH, lean);
      const hit = pegHit(i + 1);
      const E = window.KISRig.ik2(Sh, hit, B.ua, B.fa, -1).joint;
      const up = P2(add(E, rot(sub(hit, E), -50)));
      K(t + 0.35, { hip: hipH, lean, head: 24, handN: up, handNa: A_P - 55, ...knee, ease: 'in' });
      K(t + 0.55, { handN: hit, handNa: A_P, ease: 'out' });
      contacts.push({ t: r2(t + 0.55), hand: 'N', prop: 'mallet', tip: MALLET_TIP, target: [PEG[0], PEG_TOPS[i + 1]] });
      hits.push({ t: t + 0.55, p: [PEG[0], PEG_TOPS[i + 1]] });
      t += 0.7;
    }
    // odstawia młotek o pal, odwiązuje sznur i wraca do napinania
    K(9.9, { hip: kneel.hip, lean: LT, head: 16, ...restK });
    K(10.0, { hide: ['mallet'], show: ['malletRest'] });
    K(10.5, { lean: LT, head: 18, ...tie(0.2, -0.4, -80) });
    K(10.75, { ...tie(-0.4, -0.6, -100) });
    K(10.85, { hide: ['ropeTied'], show: ['rope'] });
    K(11.4, { ...pull([0.2, 0.1], 5.2, leanK + 2), head: 8 });
    K(DUR, base);

    // kołek schodzi skokowo przy każdym uderzeniu (własne klatki), wraca do góry przy t = 0 (świeży kołek)
    const pct = (x) => `${r2((x / DUR) * 100)}%`;
    const sc = (top) => `scale(1,${r2(top / PEG_TOPS[0])})`;
    const pegAnim = { '0%': sc(PEG_TOPS[0]) };
    hits.forEach((h, i) => {
      pegAnim[pct(h.t - 0.01)] = sc(PEG_TOPS[i]);
      pegAnim[pct(h.t + 0.02)] = sc(PEG_TOPS[i + 1]);
    });
    pegAnim[pct(10.9)] = sc(PEG_TOPS[4]);
    pegAnim[pct(11.0)] = sc(PEG_TOPS[0]);
    pegAnim['100%'] = sc(PEG_TOPS[0]);
    const props = {
      stake: { at: STAKE, z: 'propsB', svg: stakeSvg },
      ropeTied: { at: [0, 0], z: 'propsB', svg: tiedSvg() },
      rope: { slot: 'toolN', front: true, svg: ropeInHand(W0, A_R) },
      peg: { at: PEG, z: 'propsB', svg: pegSvg, anim: pegAnim },
      malletRest: { at: MREST, z: 'propsB', svg: `<g transform="rotate(${A_REST})">${malletSvg}</g>` },
      mallet: { slot: 'toolN', svg: malletSvg },
    };
    const rnd = pick(9001);
    for (let i = 0; i < 4; i++) {
      const ev = hits.map((h) => ({ t: h.t, p: [h.p[0] + 0.3, -0.2], vx: [-3, 3], vy: [-4, -2] }));
      props[`clod${i}`] = { at: [0, 0], z: 'propsF', svg: clodSvg(i + 1).replace(/0\.(3[2-9]|4\d|5\d)/g, (m) => r2(parseFloat(m) * 0.5)), anim: flyAnim(DUR, ev, rnd, 36, 0.2) };
    }
    return { name: 'site-rope', v: 2, dur: DUR, props, keys, contacts };
  }

  // =====================================================================================================================
  // v3 — palisada i bijak
  // =====================================================================================================================
  function palisade() {
    const DUR = 10.0;
    const X = 7.6; // oś pala
    const TOPS = [-12.4, -11.37, -10.33, -9.3, -8.27, -7.24]; // wierzch pala przed i po każdym z pięciu uderzeń
    // Bijak: drzewce wzdłuż dłoni (chwyt bliższej przy końcu), ciężki dębowy kloc na końcu, czoło po stronie −x.
    const MAUL_TIP = [-1.35, 7.4];
    const MS = -2.1; // dalsza dłoń bliżej końca drzewca (przy trafieniu bliżej ciała, na szczycie niżej)
    const maulV = '<path d="M0,-3.2 L0,7.4" stroke="#6b4a2a" stroke-width=".75" stroke-linecap="round"/>'
      + '<path d="M.18,-3 L.18,6.2" stroke="#8a6238" stroke-width=".18" opacity=".8"/>'
      + '<path d="M-1.35,6.3 Q-1.48,7.4 -1.35,8.5 L1.55,8.5 Q1.7,7.4 1.55,6.3 Z" fill="#8f6a3e" stroke="#3e2814" stroke-width=".2" stroke-linejoin="round"/>'
      + '<path d="M-1.1,6.55 L1.3,6.55 M-1.1,8.25 L1.3,8.25" stroke="#4e4f55" stroke-width=".26"/>'
      + '<path d="M-1.3,6.5 L-1.3,8.3" stroke="#5b3d1f" stroke-width=".18"/>';
    const maulSvg = PNT ? PK.pimg('maul', [-1.76, -3.2, 3.6, 11.75]) : maulV;
    // Pal: od ziemi (y 0) do wierzchu (TOPS[0]); wbijanie skraca go skalą w pionie wokół punktu w ziemi (anim), bo
    // przycięcie clipPath jechałoby razem z rekwizytem.
    const H0 = -TOPS[0];
    const stakeSvg = PNT ? PK.pimg('stake', [-0.95, -H0 - 0.3, 1.9, H0 + 0.35]) : `<path d="M-.75,0 L-.75,${-H0 + 0.1} Q0,${-H0 - 0.3} .75,${-H0 + 0.1} L.75,0 Z" fill="#7d5a34" stroke="#3a2614" stroke-width=".16"/>`
      + `<path d="M-.3,-.2 L-.3,${-H0 + 0.4}" stroke="#a07648" stroke-width=".2" opacity=".75"/>`
      + `<path d="M.32,-1.4 L.3,${-H0 + 2.2}" stroke="#5e4226" stroke-width=".12" opacity=".6"/>`
      + `<ellipse cy="${-H0}" rx=".75" ry=".24" fill="#b48a58" stroke="#3a2614" stroke-width=".1"/>`;
    // gotowe pale palisady za wbijanym (dalej od kopacza), związane łykiem
    const fenceSvg = () => {
      let s = '<ellipse cx="12" cy=".3" rx="6.5" ry=".9" fill="#1e1408" opacity=".22"/>';
      [[9.5, -7.4], [11.3, -7.1], [13.1, -7.5], [14.9, -7.0], [16.6, -7.3]].forEach(([x, y], i) => {
        // malowany pal ostrzem w górę (obraz pala odwrócony), bez malunku wektor
        s += PNT ? `<g transform="translate(${x},${y}) scale(1,-1)">${PK.pimg('stakeP', [-0.85, -r2(-y) - 0.1, 1.7, r2(-y) + 1.3])}</g>`
          : `<g transform="translate(${x},${y})"><path d="M-.75,0 L-.7,${r2(-y)} L.7,${r2(-y)} L.75,0 L0,-1.1 Z" fill="${i % 2 ? '#7d5a34' : '#6f4f2e'}" stroke="#3a2614" stroke-width=".16"/>`
          + `<path d="M-.3,.2 L-.3,${r2(-y - 0.2)}" stroke="#a07648" stroke-width=".2" opacity=".7"/></g>`;
      });
      s += '<path d="M8.8,-4.6 Q12.8,-4.1 17.2,-4.7" fill="none" stroke="#c2a066" stroke-width=".3"/>';
      s += '<path d="M8.8,-2.4 Q12.8,-1.9 17.2,-2.5" fill="none" stroke="#c2a066" stroke-width=".3"/>';
      return s;
    };
    const groundAt = '<ellipse cx="0" cy=".2" rx="1.6" ry=".4" fill="#5e4026" opacity=".55"/>';

    const keys = [];
    const contacts = [];
    const hits = [];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    const footN = [-3.4, 0];
    const footF = [2.6, 0];
    // Trafienie: drzewce pochylone 30° pod poziom, dłonie przed brzuchem; im niżej pal, tym głębiej kowal się schyla.
    const A_HIT = -62;
    const hipHit = (i) => [0.8, -14.6 + i * 0.5];
    const leanHit = (i) => 12 + i * 6;
    const hitAt = (i) => twoAt([X, TOPS[i + 1]], A_HIT, MAUL_TIP, MS);
    const hipTop = [-0.3, -15.0];
    const A_TOP = 172; // bijak pionowo nad głową, głowica w górze
    const W_TOP = [164, ARM * 0.8]; // nadgarstek nad czołem (kąt od zwisu, promień)
    const topKey = () => {
      const w = pol(hipTop, 2, W_TOP[0], W_TOP[1]);
      return { hip: hipTop, lean: 2, ...two(add(w, rot(GR, A_TOP)), A_TOP, MS) };
    };
    const base = { root: [0, 0], ...topKey(), head: 0, footN, footF, footNa: 0, footFa: 0 };
    K(0, base);
    const blow = (t0, i) => {
      const H = hitAt(i);
      const [aW, rW] = polOf(hipHit(i), leanHit(i), H.handN);
      const arc = (f) => {
        const hip = P2(lerp2(hipTop, hipHit(i), f));
        const lean = r2(lerp(2, leanHit(i), f));
        const w = pol(hip, lean, lerp(W_TOP[0], aW, f), lerp(W_TOP[1], rW, f));
        const a = lerp(A_TOP, A_HIT + 360, f); // głowica idzie nad głową w przód i w dół
        return { hip, lean, ...two(add(w, rot(GR, a)), a, MS) };
      };
      K(t0 + 0.08, { ...arc(0.15), head: 6, ease: 'linear' });
      K(t0 + 0.13, { ...arc(0.5), head: 12, ease: 'linear' });
      K(t0 + 0.17, { ...arc(0.82), head: 16, ease: 'linear' });
      K(t0 + 0.2, { hip: hipHit(i), lean: leanHit(i), head: 20, ...H, ease: 'out' });
      contacts.push({ t: r2(t0 + 0.2), hand: 'N', prop: 'maul', tip: MAUL_TIP, target: [X, TOPS[i + 1]] });
      hits.push({ t: t0 + 0.2, i, p: [X, TOPS[i + 1]] });
      // odbicie: głowica odskakuje z wierzchu pala
      K(t0 + 0.32, { ...twoAt([X - 0.2, TOPS[i + 1] - 1.0], A_HIT - 10, MAUL_TIP, MS), hip: P2(add(hipHit(i), [-0.1, -0.2])), lean: leanHit(i) - 2, ease: 'inout' });
      const lift = (f) => {
        const hip = P2(lerp2(hipHit(i), hipTop, f));
        const lean = r2(lerp(leanHit(i) - 2, 2, f));
        const w = pol(hip, lean, lerp(aW + 8, W_TOP[0], f), lerp(rW, W_TOP[1], f));
        const a = lerp(A_HIT - 10, A_TOP - 360, f); // z powrotem nad głowę
        return { hip, lean, ...two(add(w, rot(GR, a)), a, MS) };
      };
      K(t0 + 0.62, { ...lift(0.5), head: 8, ease: 'linear' });
      K(t0 + 0.92, { ...lift(0.88), head: 2, ease: 'out' });
      K(t0 + 1.1, { ...topKey(), head: 0, ease: 'in' });
    };
    for (let i = 0; i < 5; i++) blow(i * 1.1, i);
    // Bijak opada w bliższej dłoni (zwisa, w przysiadzie głowica oparta o ziemię), krok bliższą nogą do pala, przysiad, dalsza dłoń
    // chwyta pal, kołysze nim i wyciąga go z ziemi do pierwotnej wysokości (poprawia krzywo wbity pal), krok w tył.
    const t1 = 5.5;
    const T = (x) => r2(t1 + x);
    const shoulder = (hip, lean) => (hip[1] > -12 ? { handN: P2(wrist([4.4, -8.6], -8)), handNa: -8 } : { handN: pol(hip, lean, 12, ARM * 0.93), handNa: -6 });
    const hipS = [0.2, -15.0];
    K(T(0.4), { hip: hipS, lean: 4, head: 6, ...shoulder(hipS, 4), handF: [-0.6, -15.2], handFa: 4, ease: 'inout' });
    const fN2 = [-0.6, 0];
    K(T(0.65), { hip: [0.9, -15.4], footN: [-2.0, -1.3], footNa: 20, ...shoulder([0.9, -15.4], 6), lean: 6 });
    K(T(0.9), { hip: [1.6, -15.2], footN: fN2, footNa: 0, ...shoulder([1.6, -15.2], 8), lean: 8, ease: 'in' });
    const hipG = [2.5, -9.8];
    const LG = 52;
    const grabF = (y, dx = 0) => ({ handF: P2(wrist([X - 0.75 + dx, y + 0.6], -74)), handFa: -74 });
    K(T(1.35), { hip: hipG, lean: LG, head: 22, ...shoulder(hipG, LG), ...grabF(TOPS[5]), ease: 'inout' });
    // kołysze: wierzch pala w przód i w tył (anim obraca pal wokół punktu w ziemi), dłoń idzie z nim
    const sway = (a) => [-Math.sin(a * RAD) * TOPS[5], 0]; // przesunięcie wierzchu przy obrocie o a
    K(T(1.6), { ...grabF(TOPS[5], sway(3.2)[0]), ease: 'inout' });
    K(T(1.85), { ...grabF(TOPS[5], sway(-3.2)[0]) });
    K(T(2.05), { ...grabF(TOPS[5]) });
    // wyciąga: wstaje, dłoń z wierzchem pala jedzie w górę liniowo, razem z rekwizytem
    const hipP = [1.6, -13.4];
    K(T(2.75), { hip: hipP, lean: 26, head: 14, ...shoulder(hipP, 26), ...grabF(TOPS[0]), ease: 'linear' });
    K(T(2.95), { lean: 22, head: 10, handF: [3.2, -14.6], handFa: -20 });
    // krok w tył i bijak z barku w górę
    K(T(3.25), { hip: [0.9, -15.2], lean: 6, head: 4, ...shoulder([0.9, -15.2], 6), handF: [0.4, -15.0], handFa: 0 });
    K(T(3.5), { footN: [-2.2, -1.2], footNa: 18, hip: [0.4, -14.7] });
    K(T(3.75), { footN, footNa: 0, ease: 'in' });
    K(T(4.2), { ...topKey(), head: 1, ease: 'inout' });
    K(DUR, base);

    // Pal: schodzi skokowo przy każdym uderzeniu, kołysze się, wyciągany wraca do góry.
    const pct = (x) => `${r2((x / DUR) * 100)}%`;
    const tr = (dy, a = 0) => `rotate(${a}deg) scale(1,${r2((H0 - dy) / H0)})`; // dy > 0: wierzch niżej o dy
    const sAnim = { '0%': tr(0) };
    hits.forEach((h) => {
      sAnim[pct(h.t - 0.005)] = tr(TOPS[h.i] - TOPS[0]);
      sAnim[pct(h.t + 0.03)] = tr(TOPS[h.i + 1] - TOPS[0]);
    });
    const low = TOPS[5] - TOPS[0];
    sAnim[pct(t1 + 1.35)] = tr(low);
    sAnim[pct(t1 + 1.6)] = tr(low, 3.2);
    sAnim[pct(t1 + 1.85)] = tr(low, -3.2);
    sAnim[pct(t1 + 2.05)] = tr(low);
    sAnim[pct(t1 + 2.75)] = tr(0);
    sAnim['100%'] = tr(0);
    const props = {
      fence: { at: [0, 0], z: 'propsB', svg: fenceSvg() },
      hole: { at: [X, 0], z: 'propsB', svg: groundAt },
      stake: { at: [X, 0], z: 'propsB', svg: stakeSvg, anim: sAnim },
      maul: { slot: 'toolN', svg: maulSvg },
    };
    const rnd = pick(3343);
    for (let i = 0; i < 5; i++) {
      const ev = hits.map((h) => ({ t: h.t, p: h.p, vx: [-5, 5], vy: [-6, -3] }));
      props[`chip${i}`] = { at: [0, 0], z: 'propsF', svg: chipSvg(i).replace(/#d8cdb4|#b9ad92/, '#b48a58'), anim: flyAnim(DUR, ev, rnd, 40, 0.2) };
    }
    props.dust = { at: [0, 0], z: 'propsF', svg: dustSvg('ak-st-d3', '#b89a72'), anim: puffAnim(DUR, hits.map((h) => ({ t: h.t + 0.02, p: [X + 0.4, -0.3] })), 0.8) };
    return { name: 'site-palisade', v: 3, dur: DUR, props, keys, contacts };
  }

  for (const make of [trench, wall, rope, palisade]) {
    const { name, ...def } = make();
    R.clip(name, { act: 'site', set: 'digger', ...def });
  }
})();
