'use strict';
// Antyk, lalka: Kuźnia (act forge, strój smith). Kowal w wykroku przy kowadle na pniaku: młot w bliższej dłoni, szczypce
// w dalszej trzymają robotę na kowadle. Seria trzech mocnych uderzeń (wolny zamach łukiem nad bark, szybki cios, odbicie
// młota, miednica schodzi na przednią nogę), potem ogląda robotę i obraca ją szczypcami, przestępuje, ociera czoło
// przedramieniem, podrzuca młot w dłoni i kończy dwoma lekkimi klepnięciami z łokcia.
// Kowadło i robotę rysuje miejsce (places/forge.js): stanowiska 0 i 1 (rola blade) mają rozgrzany miecz albo grot,
// stanowisko 2 (rola helmet) hełm. Przy hełmie kowal klepie kopułę krótkimi uderzeniami co 0,7 s (wyklepywanie), bez
// żarzącego się kawałka w szczypcach. Punkty kontaktu są w pikselach mapy względem stóp (spec C.0), a bohater (skala 1,45)
// i pomocnik (1,25) mają przez to różne cele w u — każdy rodzaj i każda rola dostaje własny klip z jednej funkcji build.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip || !R.bones) return;
  const B = R.bones;
  const GR = B.grip;

  const DUR = 11.4;
  const r2 = (v) => Math.round(v * 100) / 100;
  const RAD = Math.PI / 180;
  const rot = ([x, y], d) => [x * Math.cos(d * RAD) - y * Math.sin(d * RAD), x * Math.sin(d * RAD) + y * Math.cos(d * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const P2 = (p) => [r2(p[0]), r2(p[1])];
  const lerp = (a, b, f) => a + (b - a) * f;
  const lerp2 = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];

  // ---------- narzędzia (układ dłoni: początek w chwycie, +y wzdłuż palców, +x w poprzek) ----------
  // Młot: trzonek wzdłuż dłoni, obuch 2,3 × 1,2 na końcu; tip = środek płaszczyzny bijącej po stronie −x (spec C.forge).
  // Jeśli props.js ma już młot z punktem tip, klip bierze rysunek i punkt z rejestru.
  const HAM_TIP = R.props?.hammer?.tip || [-1.15, 8.5];
  const HY = HAM_TIP[1];
  const HAMMER = `<g><path d="M0,-1.1 L0,${r2(HY + 0.55)}" stroke="#5a3b1c" stroke-width=".78" stroke-linecap="round"/>`
    + `<path d="M.2,-.9 L.2,${r2(HY - 0.7)}" stroke="#8a6238" stroke-width=".22" stroke-linecap="round" opacity=".8"/>`
    + `<path d="M-1.15,${r2(HY - 0.62)} Q-1.24,${HY} -1.15,${r2(HY + 0.62)} L.9,${r2(HY + 0.56)} L1.25,${r2(HY + 0.22)} L1.25,${r2(HY - 0.22)} L.9,${r2(HY - 0.56)} Z" fill="#53545c" stroke="#24252a" stroke-width=".26" stroke-linejoin="round"/>`
    + `<path d="M-.95,${r2(HY - 0.38)} L.8,${r2(HY - 0.34)}" stroke="#9a9ca4" stroke-width=".22" stroke-linecap="round"/>`
    + `<path d="M-1.12,${r2(HY - 0.5)} L-1.12,${r2(HY + 0.5)}" stroke="#c9ccd3" stroke-width=".16"/></g>`;
  const hammerProp = R.props?.hammer?.tip ? { src: 'hammer' } : { svg: HAMMER };
  // Szczypce: dwa ramiona ze sworzniem, szczęki na końcu (tip = [0, 7,3]); przy roli blade w szczękach żarzy się trzpień
  // klingi (sam miecz leży na kowadle miejsca).
  const TONG = 7.3;
  const tongsSvg = (hot) => `<g><path d="M-.42,-1.1 L-.36,${r2(TONG - 2.7)} L.12,${r2(TONG - 0.1)} M.42,-1.1 L.36,${r2(TONG - 2.7)} L-.12,${r2(TONG - 0.1)}" fill="none" stroke="#2f3035" stroke-width=".5" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle cy="${r2(TONG - 2.7)}" r=".34" fill="#6f727a" stroke="#2f3035" stroke-width=".1"/>`
    + `<path d="M-.3,-.9 L-.27,${r2(TONG - 3.2)}" stroke="#7c7f88" stroke-width=".12" opacity=".8"/>`
    + (hot ? `<path d="M-.75,${r2(TONG - 0.4)} L.75,${r2(TONG - 0.4)} L.55,${r2(TONG + 0.9)} L-.55,${r2(TONG + 0.9)} Z" fill="#ff8a3a" stroke="#a8441a" stroke-width=".16"/>`
      + `<path d="M-.4,${r2(TONG - 0.2)} L.4,${r2(TONG - 0.2)}" stroke="#ffe0a0" stroke-width=".22" stroke-linecap="round"/>` : '')
    + '</g>';
  // Malowane szczypce (props.js, img/prop-tongs) z tym samym żarzącym się trzpieniem; bez malunku wektor wyżej.
  const tongsDraw = (hot) => (c) => (R.kit?.painted?.() ? `<g>${R.kit.pimg('tongs', [-0.563, -1.1, 1.127, 8.6])}`
    + (hot ? `<path d="M-.62,${r2(TONG - 0.3)} L.62,${r2(TONG - 0.3)} L.48,${r2(TONG + 0.9)} L-.48,${r2(TONG + 0.9)} Z" fill="#ff8a3a" stroke="#a8441a" stroke-width=".14"/>`
      + `<path d="M-.34,${r2(TONG - 0.1)} L.34,${r2(TONG - 0.1)}" stroke="#ffe0a0" stroke-width=".2" stroke-linecap="round"/>` : '') + '</g>' : tongsSvg(hot));
  // Iskry przy trafieniu: rozbłysk, promienie i odpryski; każde trafienie ma inny układ (spec: #fff0b8 / #ffb53a / #ffc861).
  const flash = (seed, big = 1) => {
    let rays = '';
    let bits = '';
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (-172 + (i + (seed % 3) * 0.31) * (164 / (n - 1))) * RAD;
      const l = (1.4 + ((i * 7 + seed * 5) % 5) * 0.3) * big;
      rays += `M${r2(Math.cos(a) * 0.45)},${r2(Math.sin(a) * 0.45)} L${r2(Math.cos(a) * l)},${r2(Math.sin(a) * l)} `;
      if (i % 2 === seed % 2) bits += `<circle cx="${r2(Math.cos(a) * (l + 0.8))}" cy="${r2(Math.sin(a) * (l + 0.8))}" r=".16" fill="#ffc861"/>`;
    }
    return `<g><ellipse rx="${r2(1.05 * big)}" ry="${r2(0.55 * big)}" fill="#fff0b8" opacity=".9"/><path d="${rays.trim()}" fill="none" stroke="#ffb53a" stroke-width=".28" stroke-linecap="round"/>${bits}</g>`;
  };

  // ---------- geometria ciała ----------
  const shN = (hip, lean) => add(add(hip, B.torsoAt), rot(B.shoulderN, lean));
  // Nadgarstek, przy którym punkt tip narzędzia (układ dłoni, rekwizyt obrócony w dłoni o pr) wypada w P przy kącie dłoni a.
  const wristAt = (P, a, tip, pr = 0) => sub(sub(P, rot(GR, a)), rot(rot(tip, pr), a));
  // Dłoń jako kąt od zwisu (0° w dół, 90° w przód) i promień wokół barku pozy hip, lean — i z powrotem.
  const pol = (hip, lean, deg, r) => P2(add(shN(hip, lean), [r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)]));
  const polOf = (hip, lean, p) => {
    const s = shN(hip, lean);
    return [Math.atan2(p[0] - s[0], p[1] - s[1]) / RAD, Math.hypot(p[0] - s[0], p[1] - s[1])];
  };
  const ARM = B.ua + B.fa;

  // role: 'blade' (miecz, grot) albo 'helmet' (kopuła hełmu). Cele w pikselach mapy (ahead, up) od stóp.
  const SPEC = {
    blade: { hit: [21.0, 16.4], jaw: [18.6, 15.9], swing: -70 },
    helmet: { hit: [21.3, 21.6], jaw: [16.8, 15.2], swing: -84 }, // kopuła ma szczyt ok. 21,4 px (obrys 0,5 px)
  };

  function build(k, role, root) {
    const S = SPEC[role];
    const tgt = (px) => [r2(px[0] / k - root), r2(-px[1] / k)]; // punkt w układzie r-root
    const W = tgt(S.hit);
    const J = tgt(S.jaw);
    const high = r2(-W[1] - 11.3); // o tyle wyżej (u) wypada cel niż u bohatera przy mieczu
    // Szeroki wykrok: tylna (bliższa) noga zapiera się, przednia przyjmuje ciężar przy ciosie, palce przed pniakiem.
    const footN = [-4.1, 0];
    const footF = [3.4, 0];
    const hipReady = [0.3, -14.85];
    const hipHit = [1.5, -14.15];
    const hipTop = [-0.1, -15.0];
    const leanReady = r2(10 - high * 1.2);
    const leanHit = r2(19 - high * 2.4);
    const leanTop = 3;

    // Szczypce: szczęki w J, kąt szczypiec tw w świecie; w dłoni obrócone o TR, więc nadgarstek zgina się mniej.
    const TR = 24;
    const TW = r2(-50 - Math.max(0, -J[1] - 10.97) * 2); // pomocnik ma robotę wyżej: szczypce bardziej płasko
    const tong = (tw, j = J) => ({ handF: P2(wristAt(j, tw - TR, [0, TONG], TR)), handFa: r2(tw - TR) });

    const SW = S.swing;
    const hit = P2(wristAt(W, SW, HAM_TIP));
    // Gotowość: młot uniesiony do wysokości barku nad robotą (to też poza przy ograniczonym ruchu).
    const readyA = r2(SW - 46);
    const ready = pol(hipReady, leanReady, 74, ARM * 0.6);

    const base = {
      root: [root, 0],
      hip: hipReady, lean: leanReady, head: 10,
      handN: ready, handNa: readyA,
      ...tong(TW),
      footN, footF, footNa: 0, footFa: 0,
    };
    const keys = [{ t: 0, ...base }];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    const contacts = [];
    const touch = (t, o = {}) => contacts.push({ t: r2(t), hand: 'N', prop: 'hammer', tip: HAM_TIP, target: S.hit, k, root, ...o });
    const grip = (t) => contacts.push({ t: r2(t), hand: 'F', prop: 'tongs', tip: [0, TONG], rot: TR, target: S.jaw, k, root });

    // Łuk ciosu: kąt i promień wokół barku, który sam jedzie z miednicą i lean (cięciwa ścinałaby łuk i zginała łokieć).
    const aTop = 128;
    const rTop = ARM * 0.93;
    const [aHit, rHit] = polOf(hipHit, leanHit, hit);
    const body = (f) => ({ hip: P2(lerp2(hipTop, hipHit, f)), lean: r2(lerp(leanTop, leanHit, f)) });
    const arcK = (f) => {
      const b = body(f);
      return { ...b, handN: pol(b.hip, b.lean, lerp(aTop, aHit, f), lerp(rTop, rHit, f)), handNa: r2(lerp(-196, SW, f)) };
    };
    const [aRdy, rRdy] = polOf(hipReady, leanReady, ready);

    // Mocne uderzenie: zamach 0,86 s (dłoń łukiem przed twarzą w górę, młot nad barkiem), cios 0,17 s, odbicie 0,10 s,
    // powrót 0,27 s. Między ciosami szczypce przekręcają robotę o kilka stopni.
    const heavy = (t0, spark, turn) => {
      const mid = (f) => {
        const hip = P2(lerp2(hipReady, hipTop, f));
        const lean = r2(lerp(leanReady, leanTop, f));
        return { hip, lean, handN: pol(hip, lean, lerp(aRdy, aTop, f), lerp(rRdy, rTop, f)), handNa: r2(lerp(readyA, -196, f * f)) };
      };
      K(t0 + 0.3, { ...mid(0.35), head: 9, ...tong(TW + turn), ease: 'in' });
      K(t0 + 0.55, { ...mid(0.7), head: 6, ease: 'linear' });
      K(t0 + 0.74, { ...mid(0.92), head: 4, ease: 'out' });
      K(t0 + 0.86, { ...mid(1), head: 4, ease: 'in' }); // młot zawisa nad barkiem
      K(t0 + 0.92, { ...arcK(0.3), head: 8, ease: 'linear' });
      K(t0 + 0.97, { ...arcK(0.62), head: 11, ease: 'linear' });
      K(t0 + 1.0, { ...arcK(0.84), ease: 'linear' });
      K(t0 + 1.03, { hip: hipHit, lean: leanHit, head: 13, handN: hit, handNa: SW, ease: 'out', show: [spark] });
      touch(t0 + 1.03);
      grip(t0 + 1.03);
      // odbicie: młot odskakuje z kowadła, nadgarstek łamie się w górę
      K(t0 + 1.13, { hide: [spark], handN: P2(add(hit, [-0.2, -0.8])), handNa: SW - 8, hip: P2(add(hipHit, [-0.1, -0.3])), lean: leanHit - 1.5, ease: 'inout' });
      K(t0 + 1.4, { hip: hipReady, lean: leanReady, head: 10, handN: ready, handNa: readyA, ...tong(TW), ease: 'inout' });
    };
    // Klepnięcie: zamach tylko z przedramienia wokół nieruchomego łokcia (łokieć z pozy trafienia), tułów prawie stoi;
    // f = siła (kąt zamachu). Dłoń na szczycie nie wjeżdża w bark, a obuch idzie po łuku nad robotę.
    const tap = (t0, spark, len = 0.66, f = 1) => {
      const hipT = P2(lerp2(hipReady, hipHit, 0.6));
      const leanT = r2(leanHit - 2);
      const Sh = shN(hipT, leanT);
      const E = window.KISRig.ik2(Sh, hit, B.ua, B.fa, -1).joint;
      const sw = 48 * f;
      // 55% zamachu daje przedramię (wokół łokcia), resztę ramię (wokół barku): sam łokieć składał rękę do 160°
      const w1 = add(E, rot(sub(hit, E), -sw * 0.55));
      const lift = P2(add(Sh, rot(sub(w1, Sh), -sw * 0.45)));
      K(t0 + len * 0.45, { handN: lift, handNa: r2(SW - sw - 22 * f), lean: leanT, hip: hipT, ease: 'in' });
      K(t0 + len * 0.62, { handN: hit, handNa: SW, ease: 'out', ...(spark ? { show: [spark] } : {}) });
      touch(t0 + len * 0.62);
      K(t0 + len * 0.78, { ...(spark ? { hide: [spark] } : {}), handN: P2(add(E, rot(sub(hit, E), -8))), handNa: SW - 12, ease: 'inout' });
      K(t0 + len, { handN: ready, handNa: readyA, lean: leanReady, hip: hipReady, ease: 'inout' });
    };

    if (role === 'blade') {
      heavy(0, 'spA', 4);
      heavy(1.4, 'spB', -5);
      heavy(2.8, 'spC', 3);
    } else {
      // Wyklepywanie kopuły: sześć krótkich uderzeń co 0,7 s, iskra co drugie.
      const sp = ['spA', '', 'spB', '', 'spC', ''];
      for (let i = 0; i < 6; i++) {
        tap(i * 0.7, sp[i], 0.7, i % 2 ? 0.75 : 1.1);
        if (i === 2) K(2.1 + 0.05, { ...tong(TW + 6) });
        if (i === 4) K(2.8 + 0.05, { ...tong(TW - 4) });
      }
      K(4.2, { ...tong(TW) });
    }

    // Ogląda: opuszcza młot przy nodze, pochyla się nad robotą, obraca ją szczypcami tam i z powrotem (±11°).
    const hipLook = [0.8, -14.7];
    const lowA = -18;
    const low = (hip, lean) => pol(hip, lean, 16, ARM * 0.9);
    K(4.5, { hip: hipLook, lean: leanReady + 4, head: 19, handN: low(hipLook, leanReady + 4), handNa: lowA, ease: 'inout' });
    K(4.9, { ...tong(TW + 11), head: 21 });
    grip(4.9);
    K(5.3, { ...tong(TW - 11), head: 17, lean: leanReady + 5 });
    grip(5.3);
    K(5.7, { ...tong(TW), head: 15, lean: leanReady + 3 });

    // Przestępuje: ciężar na przednią nogę, tylna stopa podchodzi o 1,4 u (uniesiona 1,3 u, pięta w górę 26°).
    const hipStep = [1.1, -14.6];
    const hipUp = [0.9, -15.35];
    K(5.95, { hip: hipStep, lean: leanReady + 1, head: 12, handN: low(hipStep, leanReady + 1), handNa: lowA });
    K(6.2, { footN: [-3.7, -1.3], footNa: 26 });
    K(6.45, { footN: [-2.7, 0], footNa: 0, ease: 'in' });
    K(6.8, { hip: hipUp, lean: 4, head: 6, handN: low(hipUp, 4), handNa: -14 });

    // Ociera czoło wierzchem przedramienia: dłoń idzie łukiem przed sobą (16° → 132° od zwisu, promień maleje), głowa
    // schyla się do ręki, młot sterczy w górę nad głową. Szczypce zostają na robocie.
    const wipe = (deg, r, lean) => pol(hipUp, lean, deg, r);
    K(6.95, { handN: wipe(50, ARM * 0.8, 4), handNa: -58, ease: 'linear' });
    K(7.08, { handN: wipe(84, ARM * 0.72, 5), handNa: -96, ease: 'linear' });
    K(7.2, { handN: wipe(112, ARM * 0.66, 6), handNa: -124, head: 12, lean: 6, ease: 'out' });
    K(7.45, { handN: wipe(130, ARM * 0.6, 7), handNa: -146, head: 18 });
    K(7.7, { handN: wipe(136, ARM * 0.6, 7), handNa: -150, head: 11 });
    K(7.95, { handN: wipe(118, ARM * 0.66, 6), handNa: -134, head: 12 });

    // Podrzuca młot i łapie mocniej: dłoń opada łukiem, krótki rzut nadgarstkiem, ciężar wraca na tylną nogę, stopa
    // wraca na miejsce.
    const hipG = [0.9, -15.2];
    K(8.15, { hip: hipG, handN: pol(hipG, 8, 80, ARM * 0.72), handNa: -92, head: 14, lean: 8, ease: 'in' });
    K(8.35, { handN: pol(hipG, 11, 52, ARM * 0.8), handNa: -62, head: 17, lean: 11, ease: 'out' });
    K(8.55, { handN: pol(hipG, 11, 56, ARM * 0.82), handNa: -24, ease: 'out' }); // podrzut: młot staje
    K(8.72, { handN: pol(hipG, 11, 50, ARM * 0.79), handNa: -76, ease: 'in' }); // złapany mocniej
    K(8.95, { hip: hipStep, lean: 9, handN: pol(hipStep, 9, 50, ARM * 0.79) });
    K(9.15, { footN: [-3.3, -1.2], footNa: 22 });
    K(9.35, { footN, footNa: 0, ease: 'in' });
    K(9.55, { ...base, ease: 'inout' });

    // Dwa lekkie klepnięcia z łokcia (spD, spE) i powrót do pozy z t = 0.
    tap(9.55, 'spD');
    tap(10.21, 'spE');
    K(DUR, { ...base });

    return { keys, contacts };
  }

  // Jeden klip na rodzaj i rolę: cel w jednostkach postaci zależy od skali (bohater 1,45, pomocnik 1,25).
  // Przesunięcie root (REACH, spec: bohater +1,5 u, pomocnik +2,0 u). Kopuła hełmu stoi wyżej i bliżej barku, więc przy
  // hełmie kowal stoi o 1 u dalej: inaczej klepał z łokciem złożonym do 150°.
  const KINDS = [['', '.hero', 1.45, 1.5], ['-helper', '.peltast', 1.25, 2.0]];
  for (const role of ['blade', 'helmet']) {
    for (const [suf, cls, k, root0] of KINDS) {
      const root = role === 'helmet' ? root0 - 1 : root0;
      const { keys, contacts } = build(k, role, root);
      const T = [r2(SPEC[role].hit[0] / k), r2(-SPEC[role].hit[1] / k)]; // iskry w układzie postaci (poza r-root)
      const sp = (s, big) => ({ at: T, z: 'propsF', svg: flash(s, big) });
      const big = role === 'blade' ? 1 : 0.8;
      const name = `forge${role === 'helmet' ? '-helmet' : ''}${suf}`;
      R.clip(name, {
        act: 'forge', // dla podglądu i legendy; trasę wyznacza selector
        // klip miecza wyklucza hełm: inaczej jego rekwizyty (młot, szczypce, iskry) pokazywały się też przy hełmie
        selector: `.w.act-forge${cls}${role === 'helmet' ? '[data-role="helmet"]' : ':not([data-role="helmet"])'} .ak-rig`,
        dur: DUR,
        set: 'smith',
        props: {
          hammer: { slot: 'toolN', ...hammerProp },
          tongs: { slot: 'toolF', rot: 24, svg: tongsDraw(role === 'blade') },
          spA: sp(0, big), spB: sp(1, big), spC: sp(2, big), spD: sp(4, 0.75), spE: sp(5, 0.75),
        },
        contacts,
        keys,
      });
    }
  }
})();
