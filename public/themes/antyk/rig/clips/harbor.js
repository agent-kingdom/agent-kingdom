'use strict';
// Antyk: Przystań. Tragarze krążą w pętli między magazynem a molo (stanowiska z loop) i w czynności harbor stoją tylko
// 1,4–1,6 s na końcu kursu, więc klip jest krótki (3,0 s) i zsynchronizowany (sync: zaczyna od t = 0 przy wejściu w
// czynność). Strój porter jak w noszeniu, więc między carry a harbor nic nie mignie. Ładunek z barku/głowy ląduje przed
// tragarzem i wraca na górę („następny”), wariant z ziarna (data-v) jak rysunek w slocie .tool:
//   v0 skrzynia: przysiad z prostymi plecami, stawia ją na ziemi 10 px przed stopami, puszcza, chwyta i zarzuca na głowę;
//   v1 worek: zrzuca go z barku przed siebie (skłon 30°, bez przysiadu), worek pada i przysiada, tragarz chwyta go
//      za szyjkę i zarzuca z powrotem;
//   v2 skrzynia podana w górę: wyciąga ją przed siebie na wysokość krawędzi pomostu (dłonie w 12, 19 px), odkłada,
//      poprawia i zabiera z powrotem;
//   v3 amfora: przysiad, stawia ją pionowo na stopce 9 px przed stopami, chwyta za szyjkę i kładzie z powrotem na bark.
// Ładunek w tej czynności to rekwizyt klipu (ten sam rysunek co slot .tool, props.js: crate) z własną animacją; slot .tool
// jest tu schowany. Na początku i na końcu rekwizyt stoi dokładnie tam, gdzie ładunek w dłoni z noszenia, więc zamiana
// jest niewidoczna. Bliższa dłoń trzyma ładunek w punktach zaczepienia liczonych z jego pozy (dłoń nie odrywa się od
// rysunku), dalsza zostaje na drzewcu sztandaru (sztandar wbija się dopiero po 1,8 s postoju).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const L = R?.loco;
  if (!R?.clip || !L?.carryHand) return;
  const { rotv, rd } = L;
  const kinds = R.kinds || { hero: 'hero', helper: 'peltast' };
  const DUR = 3.0;
  const STEP = 0.05;
  const GRIP = R.bones.grip || [0, 1.1];

  // Punkty ładunków w „świecie pozy noszenia” (względem chwytu GRIP0 przy kącie dłoni HAND_A, x w przód, y w dół),
  // z ułożenia ładunków w carry.js (AkRig.loco.PLACE) i rysunków props.js (układ ładunku: podstawa w (0,0), góra w −y).
  const cw = (key, p) => { const [x, y, a] = L.PLACE[key]; const v = rotv(p, a); return [x + v[0] - L.GRIP0[0], y + v[1] - L.GRIP0[1]]; };
  const LOAD = {
    // skrzynia 8 × 5,6: spód, górna tylna krawędź (dłoń z góry), przednia ściana (pchnięcie); up: kąt ładunku w noszeniu
    box: { base: cw('crate', [0, 0]), top: cw('crate', [-2.6, -5.6]), front: cw('crate', [4, -2.8]), up: L.PLACE.crate[2] },
    // worek: szyjka, obrys brzucha (najniższy punkt przy upadku)
    sack: { neck: cw('sack', [0, -6.2]), hull: [[-3.4, 0], [-4.6, -2.5], [-3.2, -5.1], [0, -5.6], [3.3, -4.9], [4.4, -2.4], [3.2, 0], [0, 0.05]].map((p) => cw('sack', p)), up: L.PLACE.sack[2] },
    // amfora: stopka, szyjka pod wylewem
    amph: { foot: cw('amphora', [0, 0]), neck: cw('amphora', [0, -8.6]), up: L.PLACE.amphora[2] },
  };
  const CARRY_A = L.HAND_A;
  L.harbor = { LOAD, CARRY_A }; // geometria ładunków dla testów (kontakt ze ziemią i dłonią)

  // Pozy kluczowe: pola ciała (hip, lean, head, footN, footF) + ładunek { g: [x, y] punkt chwytu „wirtualnej dłoni”,
  // a: jej kąt } + bliższa dłoń: 'carry' (na ładunku jak w noszeniu), { h: punkt ładunku, da: kąt dłoni względem a }
  // albo { w: nadgarstek, a: kąt } (wolna). Pominięte pole trzyma wartość z poprzedniej pozy.
  const mix = (a, b, f) => a + (b - a) * f;
  const lerpV = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const smooth = (f) => f * f * (3 - 2 * f);
  const EASE = { s: smooth, in: (f) => f * f, out: (f) => 1 - (1 - f) * (1 - f), l: (f) => f };

  // Poza dłoni w świecie dla ładunku w pozie (g, a) i zaczepienia h (świat noszenia) pod kątem względnym da.
  const onLoad = (g, a, h, da = 0) => {
    const p = rotv(h, a - CARRY_A);
    const P = [g[0] + p[0], g[1] + p[1]];
    const ha = a + da;
    const gr = rotv(GRIP, ha);
    return { w: [P[0] - gr[0], P[1] - gr[1]], a: ha };
  };
  const loadPt = (g, a, h) => { const p = rotv(h, a - CARRY_A); return [g[0] + p[0], g[1] + p[1]]; };

  function build(name, v, kind, poses, svg, contacts) {
    const k = kind === 'hero' ? 1.45 : 1.25;
    const filled = [];
    poses.forEach((p, i) => filled.push({ ...(i ? filled[i - 1] : {}), ...p, e: p.e || 's' }));
    const at = (t) => {
      let i = 0;
      while (i < filled.length - 2 && filled[i + 1].t <= t) i++;
      const A = filled[i];
      const B = filled[i + 1];
      const f = EASE[B.e]((t - A.t) / Math.max(1e-6, B.t - A.t));
      const o = {};
      for (const key of ['hip', 'footN', 'footF', 'g']) o[key] = lerpV(A[key], B[key], f);
      for (const key of ['lean', 'head', 'a', 'footNa', 'footFa']) o[key] = mix(A[key] ?? 0, B[key] ?? 0, f);
      // Stopa, która zmienia miejsce na ziemi (wykrok do krawędzi pomostu i powrót), robi krok: unosi się łukiem
      // i lekko podnosi palce, zamiast sunąć po deskach.
      for (const key of ['footN', 'footF']) {
        const a = A[key];
        const b = B[key];
        const dx = a && b && a[1] === 0 && b[1] === 0 ? Math.abs(b[0] - a[0]) : 0;
        if (dx > 0.3) {
          const arc = Math.sin(Math.PI * f);
          o[key] = [o[key][0], -Math.min(1.4, 0.4 * dx) * arc];
          o[`${key}a`] += -12 * arc;
        }
      }
      // dłoń: ten sam zaczep na obu końcach — idzie za ładunkiem; inaczej przejście między pozami świata
      const hand = (P, q) => {
        if (P.hand === 'carry') return null;
        if (P.hand.h) return onLoad(q.g, q.a, P.hand.h, P.hand.da || 0);
        return P.hand;
      };
      const same = A.hand === B.hand || (A.hand.h && B.hand.h && A.hand.h === B.hand.h && A.hand.da === B.hand.da);
      const hipa = o.lean * 0.15;
      const carryNow = (q) => {
        const c = L.carryHand(q.hip, q.lean * 0.15, q.lean * 0.85);
        return { w: c.handN, a: c.handNa };
      };
      const ofPose = (P, q) => (P.hand === 'carry' ? carryNow(q) : hand(P, q));
      let H;
      if (same) H = ofPose(B, o);
      else {
        const qa = { ...o, g: A.g, a: A.a, hip: A.hip, lean: A.lean };
        const qb = { ...o, g: B.g, a: B.a, hip: B.hip, lean: B.lean };
        const ha = ofPose(A, qa);
        const hb = ofPose(B, qb);
        H = { w: lerpV(ha.w, hb.w, f), a: mix(ha.a, hb.a, f) };
      }
      return { ...o, hipa, H };
    };
    const keys = [];
    const anim = {};
    const n = Math.round(DUR / STEP);
    const far = { handF: L.wristFor(L.GRIP_F[kind], L.HFA), handFa: L.HFA };
    for (let i = 0; i <= n; i++) {
      const t = i === n ? DUR : rd(i * STEP);
      const p = at(t);
      keys.push({
        t,
        hip: p.hip.map(rd),
        hipa: rd(p.hipa),
        lean: rd(p.lean * 0.85),
        head: rd(p.head),
        footN: p.footN.map(rd),
        footF: p.footF.map(rd),
        footNa: rd(p.footNa),
        footFa: rd(p.footFa),
        handN: p.H.w.map(rd),
        handNa: rd(p.H.a),
        elbowN: -1,
        ...far,
        ease: 'linear',
      });
      anim[`${rd((t / DUR) * 100)}%`] = `translate(${rd(p.g[0])}px,${rd(p.g[1])}px) rotate(${rd(p.a)}deg)`;
    }
    // Bez ruchu (prefers-reduced-motion) silnik nie daje rekwizytom z anim pozy t = 0, więc ładunek stoi w niej regułą
    // statyczną (animacja ją nadpisuje).
    R.css(`html[data-theme="antyk"] .ak-rp-${name}-load{transform:${anim['0%']}}`);
    R.clip(name, {
      act: 'harbor',
      v,
      selector: `.w.${kinds[kind]}.act-harbor .ak-rig[data-v="${v}"]`,
      dur: DUR,
      sync: true,
      set: 'porter',
      props: { load: { z: 'propsF', svg, anim } },
      keys,
      contacts,
      note: `przystań v${v}, ładunek jako rekwizyt z animacją; k ${k}`,
    });
    return at;
  }

  // Ładunek z props.js (crate: trzy rysunki ak-ld-crate / ak-ld-sack / ak-ld-amph); w rekwizycie wariantu zostaje tylko
  // jego rysunek (mniej węzłów w każdej postaci).
  const crateSvg = (keep) => {
    if (!R.props?.crate) return '';
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = R.loadTool('crate');
    if (!g.querySelector(`.${keep}`)) return `<g class="ak-hb-ld">${g.innerHTML}</g>`; // inny podział rysunków: cały ładunek
    for (const e of g.querySelectorAll('[class*="ak-ld-"]')) if (!e.classList.contains(keep) && !e.closest(`.${keep}`) && !e.querySelector(`.${keep}`)) e.remove();
    return `<g class="ak-hb-ld">${g.innerHTML}</g>`;
  };

  // Poza wyjściowa: stoi z ładunkiem jak w noszeniu (dłoń na ładunku), ładunek w pozie z dłoni.
  function start(kind) {
    const hip = [0.4, -15.2];
    const lean = 10;
    const c = L.carryHand(hip, lean * 0.15, lean * 0.85);
    const g = L.gripOf(c.handN, c.handNa);
    return { t: 0, hip, lean, head: -4, footN: [2.0, 0], footF: [-1.9, 0], footNa: 0, footFa: 0, g, a: c.handNa, hand: 'carry' };
  }
  const endWith = (s0, t) => ({ ...s0, t });

  // Podstawa ładunku na ziemi w (x, 0): wirtualny chwyt g dla kąta a i punktu bazy base.
  const gFor = (base, a, x, y = 0) => { const p = rotv(base, a - CARRY_A); return [x - p[0], y - p[1]]; };

  for (const kind of ['hero', 'helper']) {
    const k = kind === 'hero' ? 1.45 : 1.25;
    const s0 = start(kind);
    const sfx = kind === 'hero' ? '' : '-pom';
    const px = (v) => v / k;

    // ---------- v0: skrzynia na ziemię ----------
    {
      const aDown = CARRY_A - LOAD.box.up; // skrzynia pionowo
      const X = px(10.0);
      const gD = gFor(LOAD.box.base, aDown, X);
      const top = { h: LOAD.box.top, da: 0 - aDown - 35 }; // dłoń z góry na tylnej krawędzi, palce w dół i w przód
      const squat = { hip: [-0.3, -9.6], lean: 34, head: 14, footN: [2.7, 0], footF: [-2.4, 0] };
      build(`harbor${sfx}`, 0, kind, [
        s0,
        { t: 0.18, lean: 14, head: 4, g: [s0.g[0] + 1.6, s0.g[1] + 0.8], a: s0.a + 6, e: 'in' },
        { t: 0.55, ...squat, g: gD, a: aDown, hand: top, e: 'out' },
        // puszcza, prostuje się do połowy, rzut oka na molo
        { t: 0.8, hip: [-0.5, -12.6], lean: 18, head: -6, hand: { w: [3.6, -15.0], a: -40 } },
        { t: 0.95, ...squat, hand: top, e: 'out' },
        // „następna” skrzynia na głowę
        { t: 1.18, hip: [-0.2, -13.2], lean: 16, head: 2, g: [s0.g[0] + 2.2, s0.g[1] + 2.6], a: s0.a + 8, hand: 'carry', e: 'in' },
        { t: 1.4, ...s0, t: 1.4, e: 'out' },
        // trzyma i oddycha
        { t: 2.2, hip: [0.45, -15.1], lean: 11, head: -5 },
        endWith(s0, DUR),
      ], crateSvg('ak-ld-crate'), [{ t: 0.55, prop: 'load', point: 'base', target: [10.0, 0], k, tol: 1 }]);
    }

    // ---------- v1: worek zrzucony z głowy ----------
    {
      // worek zsuwa się z głowy w przód i ląduje na boku szyjką od tragarza: obrót o +75° od noszenia; najniższy punkt
      // obrysu dotyka ziemi w X
      const aLie = CARRY_A + 75;
      const low = LOAD.sack.hull.map((h) => rotv(h, aLie - CARRY_A)).reduce((m, p) => (p[1] > m[1] ? p : m));
      const X = px(8.0);
      // punkt, którym worek dotyka ziemi, w X
      const gLie = [X - low[0], -low[1]];
      const neck = { h: LOAD.sack.neck, da: 0 };
      const grab = { h: LOAD.sack.neck, da: -20 - aLie }; // z góry, palce w dół
      const bend = { hip: [-0.4, -14.6], lean: 30, head: 10, footN: [2.3, 0], footF: [-2.1, 0] };
      build(`harbor-sack${sfx}`, 1, kind, [
        s0,
        // zamach: worek unosi się z barku, skłon
        { t: 0.2, lean: 4, head: -2, g: [s0.g[0] + 0.4, s0.g[1] - 1.0], a: s0.a - 8, e: 'out' },
        { t: 0.38, ...bend, g: [gLie[0] - 2.5, gLie[1] - 6.0], a: aLie - 30, hand: neck, e: 'in' },
        // puszcza: worek pada i przysiada (dłoń zostaje w powietrzu)
        { t: 0.42, hand: { w: [6.0, -13.6], a: -50 } },
        { t: 0.56, g: gLie, a: aLie + 4, e: 'in' },
        { t: 0.66, g: [gLie[0], gLie[1] - 0.25], a: aLie - 2, e: 'out' },
        { t: 0.76, g: gLie, a: aLie },
        // przysiada, chwyta za szyjkę i zarzuca z powrotem
        { t: 0.98, hip: [-0.2, -9.6], lean: 36, head: 12, footN: [2.7, 0], footF: [-2.3, 0], hand: grab, e: 's' },
        { t: 1.2, hip: [0.1, -14.9], lean: 6, head: -6, g: [s0.g[0] + 0.6, s0.g[1] - 1.6], a: s0.a - 12, hand: 'carry', e: 'out' },
        { t: 1.42, ...s0, t: 1.42, e: 'in' },
        { t: 2.2, hip: [0.45, -15.12], lean: 11, head: -5 },
        endWith(s0, DUR),
      ], crateSvg('ak-ld-sack'), [{ t: 0.76, prop: 'load', point: 'hull', target: [8.0, 0], k, tol: 1 }]);
    }

    // ---------- v2: skrzynia podana na krawędź pomostu i zabrana ----------
    {
      const aUp = CARRY_A - LOAD.box.up;
      const hand = [px(12), -px(19)]; // dłoń przy przedniej ścianie skrzyni
      const front = { h: LOAD.box.front, da: -60 }; // dłoń na przedniej ścianie, palce w przód i w górę
      // skrzynia stoi na krawędzi: przednia ściana tuż za dłonią, spód na wysokości dłoni − 0,9 u
      const gEdge = (dx) => { const f = rotv(LOAD.box.front, aUp - CARRY_A); return [hand[0] + dx - f[0], hand[1] - f[1]]; };
      const reach = { hip: [2.0, -14.5], lean: 26, head: -12, footN: [4.8, 0], footF: [-1.6, 0], footNa: 0 }; // wykrok bliższą nogą
      build(`harbor-up${sfx}`, 2, kind, [
        s0,
        { t: 0.25, lean: 6, head: -10, g: [s0.g[0] + 1.2, s0.g[1] - 0.6], a: s0.a + 2, e: 'out' },
        { t: 0.6, ...reach, g: gEdge(0), a: aUp, hand: front, e: 's' },
        // dosuwa po desce
        { t: 0.78, g: gEdge(0.7), hip: [2.3, -14.5], lean: 28 },
        // puszcza, prostuje się i poprawia
        { t: 0.9, hip: [1.6, -14.8], lean: 16, head: -6, hand: { w: [6.0, -18.4], a: -70 } },
        { t: 1.05, hand: front, hip: [2.3, -14.5], lean: 28 },
        // ściąga ją z powrotem i zarzuca na głowę
        { t: 1.3, g: gEdge(-0.2), hip: [2.2, -14.5], lean: 27 },
        { t: 1.6, ...s0, t: 1.6, hand: 'carry', e: 's' },
        { t: 2.3, hip: [0.45, -15.12], lean: 11, head: -5 },
        endWith(s0, DUR),
      ], crateSvg('ak-ld-crate'), [{ t: 0.6, hand: 'N', prop: 'load', target: [12, 19], k, tol: 1 }]);
    }

    // ---------- v3: amfora postawiona na stopce ----------
    {
      const aUp = CARRY_A - LOAD.amph.up; // −280: oś pionowo, wylew w górę
      const X = px(9.0);
      const gD = gFor(LOAD.amph.foot, aUp, X);
      const neck = { h: LOAD.amph.neck, da: -aUp - 20 + 360 }; // dłoń na szyjce, palce w dół
      const squat = { hip: [-0.8, -11.2], lean: 26, head: 12, footN: [2.5, 0], footF: [-2.3, 0] };
      build(`harbor-amph${sfx}`, 3, kind, [
        s0,
        { t: 0.2, lean: 13, head: 4, g: [s0.g[0] + 1.4, s0.g[1] + 1.0], a: s0.a - 30, e: 'in' },
        { t: 0.55, ...squat, g: gD, a: aUp, hand: neck, e: 'out' },
        // amfora stoi; dłoń puszcza szyjkę, ciało przenosi ciężar
        { t: 0.75, hip: [-0.3, -12.4], lean: 18, head: -4, hand: { w: [4.6, -14.4], a: -30 } },
        { t: 0.95, ...squat, hand: neck, e: 'out' },
        { t: 1.2, hip: [0.0, -13.6], lean: 14, head: 0, g: [s0.g[0] + 1.6, s0.g[1] + 1.4], a: s0.a - 34, hand: 'carry', e: 'in' },
        { t: 1.45, ...s0, t: 1.45, e: 'out' },
        { t: 2.2, hip: [0.45, -15.1], lean: 11, head: -5 },
        endWith(s0, DUR),
      ], crateSvg('ak-ld-amph'), [{ t: 0.55, prop: 'load', point: 'foot', target: [9.0, 0], k, tol: 1 }]);
    }
  }

  // Slot .tool schowany w czynności (ładunek gra rekwizyt klipu).
  R.css('html[data-theme="antyk"] .w.act-harbor .ak-rig:not(.ak-esc) .ak-mirror .tool{display:none}');
})();
