'use strict';
// Naparstkowo, lalka: Pasmanteria (act-treasury, spec §C.7). Dwa klipy:
//
// 1. Ważący przy mosiężnej wadze miejsca (stanowisko scale; też legenda i podgląd). Dalsza dłoń trzyma przed brzuchem
//    szufladkę z pudełka zapałek z guzikami, bliższa kładzie je po jednym na bliższej szalce: belka schodzi o 2° przy
//    każdym i chwilę drga, szalka się waha. Potem przelicza je palcem (cztery stuknięcia, przy każdym kiwnięcie głową),
//    patrzy w górę na oś wagi, przechyla szalkę palcem za daleki brzeg (belka −8° → −14°), guziki zsuwają się po dnie
//    i wpadają do szklanego słoja pod brzegiem (stos w słoju rośnie), belka odskakuje i uspokaja się. Strzepuje dłonie
//    o fartuch, przestępuje, sięga do kieszeni fartucha po nową garść i sypie ją do szufladki; na koniec bierze guzik
//    i trzyma go nad szalką (poza z t = 0, czytelna bez ruchu).
//    Waga stoi na mapie głębiej niż skrzat (D 8,02 < 8,09), więc belka, sznurki i daleka szalka są za postacią
//    (propsB), a przed fartuchem wisi tylko bliższa szalka z guzikami (propsF).
//    Belkę z szalkami rysuje klip sam (place: data-np-prop="scale", NapRig.takes('scale') chowa wtedy belkę miejsca),
//    w px mapy jak places/treasury.js (oś B = [21,76; −27,64] px od stóp, ramię 11, szalki 12 pod belką) i w skali 1/k,
//    więc szalka trafia w to samo miejsce u projektanta (k 1,45) i pomocnika (k 1,1). Ten sam zegar liczy dłoń, guziki,
//    belkę i szalkę, więc guzik leży dokładnie w palcach i na dnie szalki.
//
// 2. Nosiciel na końcu pętli (rola carrier, sync: true, 1,4 s postoju z loopPauseMs). Przychodzi, tocząc wielki
//    drewniany guzik (carry.js, wariant button): dotacza go, pchnięciem przewraca na płasko na wiklinową tackę (guzik
//    pada, odbija się), przysiada, chwyta brzeg i stawia guzik z powrotem na sztorc — na 1,4 s stoi w pozie startowej
//    toczenia. Dalsza dłoń cały czas trzyma flagę-szpilkę, w przysiadzie opartą grotem o podłogę. Wersja długa (legenda,
//    postać bez pętli): podchodzi do guzika, poleruje lico rękawem w kółko, odchyla się i ogląda, stuka dwa razy
//    kłykciem, wraca na miejsce.
(() => {
  const NR = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  if (!NR || typeof NR.clip !== 'function' || !B || !D) return;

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
  const EASE = { s: smooth, in: (f) => f * f * f, out: (f) => 1 - (1 - f) ** 3, l: (f) => f };
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const wristFor = (grip, a) => sub(grip, rotv(B.grip, a)); // nadgarstek, przy którym chwyt dłoni trafia w grip
  const TIP = 2.3; // od nadgarstka do opuszków mitenki
  const tipOf = (w, a) => add(w, rotv([0, TIP], a));
  const wristTip = (tip, a) => sub(tip, rotv([0, TIP], a));
  // Ujęcia: pominięte pole trzyma poprzednią wartość; poseAt wygładza między ujęciami (e: krzywa do tego ujęcia).
  function timeline(list) {
    const filled = [];
    list.sort((a, b) => a.t - b.t).forEach((p, i) => filled.push({ ...(i ? filled[i - 1] : {}), ...p, e: p.e || 's' }));
    return (t) => {
      let i = 0;
      while (i < filled.length - 2 && filled[i + 1].t <= t) i += 1;
      const a = filled[i];
      const b = filled[i + 1];
      const f = EASE[b.e]((t - a.t) / Math.max(1e-6, b.t - a.t));
      const out = {};
      for (const k of Object.keys(b)) {
        if (k === 't' || k === 'e') continue;
        out[k] = Array.isArray(b[k]) ? lerpV(a[k], b[k], f) : typeof b[k] === 'number' ? mix(a[k], b[k], f) : b[k];
      }
      return out;
    };
  }
  // Gasnące drganie po uderzeniu (stopnie).
  const ring = (t, t0, amp, per = 0.5, tau = 0.3) => {
    const s = t - t0;
    return s < 0 ? 0 : amp * Math.exp(-s / tau) * Math.sin((s * 2 * Math.PI) / per);
  };

  // ============================== 1. ważenie guzików ==============================
  const WEIGH = 12.0;
  // Waga miejsca (px mapy względem stóp).
  const PIV = [21.76, -27.64];
  const ARM = 11;
  const CORD = 12;
  const C = { brass: '#c99a45', brassS: '#8a6125', brassL: '#f0cd86', brassD: '#5e3f17', ink: '#4a3426' };
  // Guziki: kolory pasmanterii, promień 1,4 px; na szalce leżą w tych miejscach (px od środka obręczy).
  const BTN = ['#f48270', '#efe3c8', '#7f549e', '#8fae8a'];
  const SLOT = [[-2.5, -1.0], [-0.2, -1.3], [2.1, -1.0], [0.9, -2.2]];
  const btnSvg = (c, r = 1.4) => `<circle r="${r}" fill="${c}" stroke="${D.shade(c, -0.42)}" stroke-width=".3"/>`
    + `<circle r="${rd(r * 0.62)}" fill="none" stroke="${D.shade(c, -0.22)}" stroke-width=".22"/>`
    + `<path d="${D.ell([[-0.3 * r, -0.3 * r, 0.14 * r], [0.3 * r, -0.3 * r, 0.14 * r], [-0.3 * r, 0.3 * r, 0.14 * r], [0.3 * r, 0.3 * r, 0.14 * r]])}" fill="${D.shade(c, -0.5)}"/>`
    + `<circle cx="${rd(-0.42 * r)}" cy="${rd(-0.5 * r)}" r="${rd(0.2 * r)}" fill="#fff" fill-opacity=".6"/>`;
  // Belka i szalki w barwach miejsca (kit.js), bez gradientu miejsca (działa też w podglądzie lalki).
  const BEAM = `${D.olP('M-12,-.9 L12,-.9 L12,.9 L-12,.9 Z')}<path d="M-12,0 H12" stroke="${C.brassS}" stroke-width="1.8" stroke-linecap="round"/>`
    + `<path d="M-11.5,-.45 H11.5" stroke="${C.brassL}" stroke-width=".45" stroke-linecap="round"/><circle r="1.8" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".5"/>`
    + `<circle cx="-11" r=".75" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".3"/><circle cx="11" r=".75" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".3"/>`;
  const CORDS = `<path d="M0,0 L-4,${CORD} M0,0 L4,${CORD}" stroke="${C.brassS}" stroke-width=".5"/>`;
  const DISH = (load = '') => `${D.olP('M-6,0 Q0,4.5 6,0 Z')}<path d="M-6,0 Q0,4.5 6,0 Z" fill="#d6ad5c" stroke="${C.brassD}" stroke-width=".5"/>`
    + `<path d="M-4,1.2 Q0,3.2 3,1.4" fill="none" stroke="${C.brassL}" stroke-width=".4" stroke-opacity=".8"/>`
    + `<ellipse rx="6" ry="1.6" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/><ellipse cy=".15" rx="4.9" ry="1.05" fill="#b98a3c"/>${load}`;
  // Daleka szalka z dwoma guzikami jak na wadze miejsca.
  const FAR_LOAD = `<g transform="translate(-1.8,-1.2)">${btnSvg('#7f549e', 1.5)}</g><g transform="translate(1.6,-1)">${btnSvg('#c3549d', 1.45)}</g>`;
  // Słój (px): dno w (0,0), wylot 8,5 px nad podłogą; tył szkła, stos guzików (rośnie), przód szkła z blaskiem.
  const JAR_X = 16.3;
  const JAR_H = 8.5;
  const JAR_D = `M-3.3,-${JAR_H} L-3.4,-1 Q-3.4,0 -2.4,0 L2.4,0 Q3.4,0 3.4,-1 L3.3,-${JAR_H} Z`;
  const JAR_BACK = `${D.olP(JAR_D)}<ellipse cy=".2" rx="4.6" ry="1.2" fill="rgba(58,36,30,.25)"/><path d="${JAR_D}" fill="#dbe9ea" fill-opacity=".55"/>`
    + `<ellipse cy="-${JAR_H}" rx="3.3" ry=".9" fill="#c7dadb" stroke="#7f9a9c" stroke-width=".3"/>`;
  let pile = '';
  [[-2, -1.2, 0], [0.2, -1.4, 1], [2.1, -1.1, 2], [-1, -2.6, 3], [1.2, -2.8, 0], [-2.1, -3.8, 2], [0.1, -4.0, 3], [2.0, -3.7, 1]].forEach(([x, y, c]) => {
    pile += `<g transform="translate(${x},${y})">${btnSvg(BTN[c], 1.1)}</g>`;
  });
  const JAR_PILE = `<g>${pile}</g>`;
  const JAR_TOP = '<g transform="translate(-.9,-5.2)">' + btnSvg(BTN[0], 1.1) + '</g><g transform="translate(1.3,-5.4)">' + btnSvg(BTN[2], 1.1) + '</g>'
    + '<g transform="translate(.2,-6.4)">' + btnSvg(BTN[1], 1.1) + '</g><g transform="translate(-1.9,-6.1)">' + btnSvg(BTN[3], 1.1) + '</g>';
  const JAR_FRONT = `<path d="${JAR_D}" fill="none" stroke="#7f9a9c" stroke-width=".45"/><path d="M-2.4,-${JAR_H - 1} L-2.5,-1.6" stroke="#fff" stroke-width=".7" stroke-opacity=".7" stroke-linecap="round"/>`
    + `<path d="M-3.3,-${JAR_H} Q0,-${JAR_H - 1.1} 3.3,-${JAR_H}" fill="none" stroke="#7f9a9c" stroke-width=".4"/>`;
  // Szufladka z pudełka zapałek (u, poziomo; chwyt dalszej dłoni przy lewym dolnym rogu).
  const DRAWER = (k) => {
    const s = 1.45 / k;
    const d = `M-.6,${rd(-1.6 * s)} L${rd(4.4 * s)},${rd(-1.6 * s)} L${rd(4.4 * s)},${rd(0.3 * s)} L-.6,${rd(0.3 * s)} Z`;
    return `${D.olP(d)}<path d="${d}" fill="#c9a675" stroke="#6e5232" stroke-width=".28"/>`
      + `<path d="M-.6,${rd(-1.6 * s)} L${rd(4.4 * s)},${rd(-1.6 * s)} L${rd(4.4 * s)},${rd(-1.1 * s)} L-.6,${rd(-1.1 * s)} Z" fill="#e8705a" stroke="#9c4a39" stroke-width=".2"/>`
      + `<path d="M-.3,${rd(-0.6 * s)} L${rd(4.1 * s)},${rd(-0.6 * s)}" stroke="#b08a5a" stroke-width=".18"/>`;
  };

  // build(k, helper): punkty miejsca w px dzielone przez k.
  function weigh(k, helper) {
    const u = (p) => mul(p, 1 / k); // px → u
    const px = (p) => mul(p, k); // u → px
    const hipW = helper ? [0.1, -10.8] : [0.3, -9.4];
    const leanW = helper ? 8 : 20;
    const HF = helper ? [7.8, -14.6] : [7.4, -12.7]; // chwyt dalszej dłoni (szufladka przed brzuchem)
    const FA = -72;
    const s = 1.45 / k;
    const inDrawer = (i) => add(HF, [rd((0.35 + i * 1.0) * s), rd(-1.15 * s)]); // guzik i w szufladce (u)

    // Belka (stopnie, ujemne: bliższa szalka w dół) i wahanie szalki; liczone przez funkcje czasu.
    const LAY = [0.35, 1.35, 2.35, 3.35];
    const PICK = [11.3, 0.8, 1.8, 2.8];
    const TAPS = [3.8, 4.2, 4.6, 5.0];
    const PRESS = 6.62; // palec na dalekim brzegu szalki
    const TIPT = 6.92; // szalka przechylona, guziki ruszają
    const LET = 7.22; // puszcza: belka odskakuje
    function beamAt(t) {
      let th = 0;
      LAY.forEach((tl, i) => { th -= 2 * smooth((t - tl) / 0.12) * (1 - smooth((t - LET) / 0.08)); th -= ring(t, tl, 1.6); });
      TAPS.forEach((tt) => { th -= ring(t, tt, 0.5, 0.4, 0.2); });
      th -= 6 * smooth((t - PRESS) / (TIPT - PRESS)) * (1 - smooth((t - LET) / 0.06));
      // odskok po puszczeniu: +3 (7,3), −1 (7,6), 0 (7,9)
      if (t >= LET) th += 3 * Math.exp(-(t - LET) / 0.32) * Math.cos(((t - LET - 0.08) * 2 * Math.PI) / 0.62);
      return th;
    }
    function panTilt(t) {
      let ps = 22 * smooth((t - PRESS) / (TIPT - PRESS)) * (1 - smooth((t - LET) / 0.12));
      LAY.forEach((tl) => { ps += ring(t, tl, 2.4, 0.7, 0.35); });
      ps += ring(t, LET + 0.1, -5, 0.7, 0.4);
      return ps;
    }
    // Hak bliższej szalki (koniec belki) i środek obręczy (px).
    const hookAt = (t) => add(PIV, rotv([-ARM, 0], beamAt(t)));
    const rimAt = (t) => add(hookAt(t), rotv([0, CORD], panTilt(t) * 0.25));
    // Punkt na szalce (px od środka obręczy, w układzie przechylonej szalki).
    const onPan = (t, p) => add(rimAt(t), rotv(p, panTilt(t)));

    // Opuszki bliższej dłoni (u) i kąt dłoni.
    const A_LAY = -18;
    const tipSlot = (t, i) => add(u(onPan(t, SLOT[i])), [0.15, -0.5]);
    const poses = [];
    const P = (t, o) => poses.push({ t, ...o });
    const H0 = { hip: hipW, lean: leanW, head: 12, footN: [2.4, 0], footF: [-2.0, 0], footFa: 0, fa: FA, F: HF };
    // t = 0: guzik 0 w palcach nad szalką
    const hover = (i, t) => add(tipSlot(t, i), [-0.2, -1.4]);
    P(0, { ...H0, tip: hover(0, 0), a: A_LAY - 6 });
    LAY.forEach((tl, i) => {
      if (i > 0) {
        P(PICK[i] - 0.25, { tip: add(inDrawer(i), [0.2, -1.2]), a: -40, head: 18 });
        P(PICK[i], { tip: inDrawer(i), a: -30, e: 'in' });
        P(PICK[i] + 0.12, { tip: add(inDrawer(i), [0.1, -0.6]), a: -30 });
        P(tl - 0.2, { tip: hover(i, tl - 0.2), a: A_LAY - 6, head: 12 });
      }
      // kładzie guzik z ugięciem kolan i pochyleniem nad szalką (ciało idzie za dłonią, nie sama ręka)
      P(tl, { tip: tipSlot(tl, i), a: A_LAY, e: 'in', hip: add(hipW, [0.25, 0.55]), lean: leanW + 5 });
      P(tl + 0.18, { tip: add(tipSlot(tl, i), [-0.3, -1.1]), a: A_LAY - 8, e: 'out', hip: hipW, lean: leanW });
    });
    // przelicza: stuknięcie w każdy guzik, kiwnięcie głową
    TAPS.forEach((tt, i) => {
      P(tt - 0.2, { tip: add(tipSlot(tt, i), [0, -1.0]), a: -24, head: 10 });
      P(tt, { tip: tipSlot(tt, i), a: -20, head: 16, e: 'in', lean: leanW + (i % 2 ? 4 : 2), hip: add(hipW, [0.1, i % 2 ? 0.35 : 0.15]) });
    });
    // patrzy w górę na oś wagi, zadowolony
    // prostuje się i odchyla, patrzy w górę na oś wagi (miednica w górę, tułów do tyłu)
    P(5.45, { tip: add(tipSlot(5.45, 3), [-1.2, -2.6]), a: -40, head: 6, lean: leanW - 3, hip: hipW });
    P(5.85, { head: -16, lean: leanW - (helper ? 4 : 12), hip: add(hipW, [-0.4, helper ? 0.2 : -0.7]) });
    P(6.2, { head: -10, lean: leanW - (helper ? 3 : 9) });
    // przechyla szalkę palcem za daleki brzeg
    const farRim = (t) => add(u(onPan(t, [5.2, -0.5])), [0, -0.3]);
    // pomocnik (niżej, z mniejszym pochyleniem) robi krok do wagi, żeby sięgnąć dalekiego brzegu
    const STEPIN = helper ? { hip: [2.1, -10.3], lean: 24, footN: [4.6, 0] } : { lean: leanW + 4 };
    if (helper) P(6.1, { footN: [3.6, -1.0], hip: [1.2, -10.6] });
    P(6.42, { tip: add(farRim(6.42), [-0.4, -1.4]), a: -34, head: 14, ...STEPIN });
    P(PRESS, { tip: farRim(PRESS), a: -30, e: 'in' });
    P(TIPT, { tip: farRim(TIPT), a: -26 });
    P(LET, { tip: farRim(LET), a: -26 });
    P(LET + 0.2, { tip: add(farRim(LET), [-0.6, -2.0]), a: -40, head: 18, e: 'out' });
    // strzepuje dłonie o fartuch, przestępuje
    const APR = helper ? [4.0, -12.2] : [4.6, -11.2];
    P(7.75, { tip: add(APR, [0.6, -1.0]), a: 10, head: 6, lean: leanW - 6, hip: add(hipW, [0, helper ? 0.1 : -0.3]), footN: [2.4, 0] });
    P(7.95, { tip: add(APR, [0.2, 1.0]), a: 6, hip: add(hipW, [0, 0.2]), head: 2 });
    P(8.15, { tip: add(APR, [0.7, -0.8]), a: 10, hip: add(hipW, [0, helper ? 0.1 : -0.3]), head: 8 });
    P(8.35, { tip: add(APR, [0.2, 1.1]), a: 6, footF: [-2.0, 0], footFa: 0 });
    P(8.55, { footF: [-1.4, -1.0], footFa: 18, hip: add(hipW, [0.4, 0.05]) });
    P(8.8, { footF: [-2.3, 0], footFa: 0, hip: hipW });
    // kieszeń fartucha: bliższa dłoń po nową garść, szufladka zniżona, guziki do szufladki na 10,2
    const POCKET = helper ? [2.2, -10.6] : [3.2, -10.2];
    P(9.25, { tip: add(POCKET, [0.2, -1.4]), a: 4, head: 22, lean: leanW + 3, hip: add(hipW, [-0.2, 0.4]), F: add(HF, [0.2, 0.2]) });
    P(9.5, { tip: POCKET, a: 2, e: 'in' });
    P(9.7, { tip: add(POCKET, [0.1, -1.2]), a: 0 });
    P(10.05, { tip: add(inDrawer(1.5), [0, -1.3]), a: -50, head: 16 });
    P(10.25, { tip: add(inDrawer(1.5), [0.3, -1.6]), a: -70 });
    P(10.6, { F: HF, tip: add(inDrawer(1), [0.6, -2.4]), a: -45, head: 18, lean: leanW, hip: hipW });
    // bierze guzik 0 i niesie nad szalkę (pętla: poza z t = 0)
    P(PICK[0] - 0.25, { tip: add(inDrawer(0), [0.2, -1.2]), a: -40 });
    P(PICK[0], { tip: inDrawer(0), a: -30, e: 'in' });
    P(PICK[0] + 0.12, { tip: add(inDrawer(0), [0.1, -0.6]), a: -30 });
    P(WEIGH, { ...H0, tip: hover(0, 0), a: A_LAY - 6, head: 12 });
    const pose = timeline(poses);

    // Guzik i: w szufladce (schowany, rysuje go szufladka) → w palcach → na szalce → zsuwa się i wpada do słoja.
    const SLIDE0 = TIPT - 0.05;
    function btnAt(i, t, tip) {
      const lay = LAY[i];
      const pick = PICK[i] > lay ? PICK[i] - WEIGH : PICK[i];
      const fall = SLIDE0 + i * 0.05;
      const inHand = (t >= pick && t < lay) || (i === 0 && t >= PICK[0]);
      if (inHand) return [...px(add(tip, [0, -0.15])), 1, -10];
      if (t >= lay && t < fall) return [...onPan(t, SLOT[i]), 1, panTilt(t)];
      if (t >= fall && t < fall + 0.42) {
        // po dnie do wargi szalki (0,22 s), potem łukiem do wylotu słoja (0,2 s), znika na krawędzi
        const lip = onPan(fall + 0.22, [6.4, -0.8]);
        if (t < fall + 0.22) {
          const f = smooth((t - fall) / 0.22);
          const p = onPan(t, lerpV(SLOT[i], [6.4, -0.8], f));
          return [...p, 1, panTilt(t)];
        }
        const f = (t - fall - 0.22) / 0.2;
        const mouth = [JAR_X - 1.2 + i * 0.8, -JAR_H - 0.6];
        const x = mix(lip[0], mouth[0], f);
        const y = mix(lip[1], mouth[1], f * f) - 1.2 * Math.sin(f * Math.PI) * (1 - f);
        return [x, y, f > 0.85 ? 1 - (f - 0.85) / 0.15 : 1, panTilt(t) + 140 * f];
      }
      return [JAR_X, -JAR_H, 0.01, 0];
    }

    const keys = [];
    const anim = { beam: {}, cordsN: {}, dishN: {}, cordsF: {}, dishF: {}, pileTop: {}, b0: {}, b1: {}, b2: {}, b3: {} };
    const STEP = 0.05;
    const n = Math.round(WEIGH / STEP);
    for (let j = 0; j <= n; j++) {
      const t = j === n ? WEIGH : rd(j * STEP);
      const tt = t === WEIGH ? 0 : t;
      const p = pose(tt);
      const a = p.a;
      const wN = wristTip(p.tip, a);
      keys.push({
        t,
        ease: 'linear',
        hip: p.hip.map(rd),
        lean: rd(p.lean),
        head: rd(p.head),
        footN: p.footN.map(rd),
        footF: p.footF.map(rd),
        footFa: rd(p.footFa),
        handN: wN.map(rd),
        handNa: rd(a),
        handF: wristFor(p.F, p.fa).map(rd),
        handFa: rd(p.fa),
        cape: rd(-1.5 + 1.5 * Math.sin((tt / WEIGH) * 4 * Math.PI)),
      });
      const pct = `${rd((t / WEIGH) * 100)}%`;
      const th = beamAt(tt);
      const tilt = panTilt(tt);
      const hk = hookAt(tt);
      const hkF = add(PIV, rotv([ARM, 0], th));
      const rim = rimAt(tt);
      anim.beam[pct] = `translate(${PIV[0]}px,${PIV[1]}px) rotate(${rd(th)}deg)`;
      anim.cordsN[pct] = `translate(${rd(hk[0])}px,${rd(hk[1])}px) rotate(${rd(tilt * 0.25)}deg)`;
      anim.dishN[pct] = `translate(${rd(rim[0])}px,${rd(rim[1])}px) rotate(${rd(tilt)}deg)`;
      anim.cordsF[pct] = `translate(${rd(hkF[0])}px,${rd(hkF[1])}px) rotate(${rd(-tilt * 0.08)}deg)`;
      anim.dishF[pct] = `translate(${rd(hkF[0])}px,${rd(hkF[1] + CORD)}px)`;
      for (let i = 0; i < 4; i++) {
        const [x, y, sc, r] = btnAt(i, tt, p.tip);
        anim[`b${i}`][pct] = `translate(${rd(x)}px,${rd(y)}px) rotate(${rd(r)}deg) scale(${rd(Math.max(0.01, sc))})`;
      }
      // Stos w słoju: nowa warstwa po wpadnięciu guzików, potem powoli osiada (do początku pętli).
      const grow = smooth((tt - (SLIDE0 + 0.5)) / 0.15) * (1 - smooth((tt - 9) / 2.9));
      anim.pileTop[pct] = `translate(${JAR_X}px,${rd(1.6 * (1 - grow))}px) scale(1,${rd(Math.max(0.01, grow))})`;
    }
    // Guziki w szufladce: widoczne od dosypania (10,2) do wzięcia.
    const near = (tq) => keys.reduce((b, kk) => (Math.abs(kk.t - tq) < Math.abs(b.t - tq) ? kk : b), keys[0]);
    const mark = (tq, key, names) => { const kk = near(tq); kk[key] = [...(kk[key] || []), ...names]; };
    mark(0, 'show', ['d1', 'd2', 'd3']);
    mark(0, 'hide', ['d0']);
    for (let i = 1; i < 4; i++) mark(PICK[i], 'hide', [`d${i}`]);
    mark(10.25, 'show', ['d0', 'd1', 'd2', 'd3']);
    mark(PICK[0], 'hide', ['d0']);
    const sc = rd(1 / k);
    const dBtn = (i) => {
      const q = sub(inDrawer(i), HF);
      return `<g transform="rotate(${-FA}) translate(${rd(q[0])},${rd(q[1] + 0.2)}) scale(${sc})">${btnSvg(BTN[i])}</g>`;
    };
    const props = {
      drawer: { slot: 'toolF', front: true, svg: ((p) => (c) => `<g transform="rotate(${-FA})">${p(c)}</g>`)(PP('tr-drawer', DRAWER(k))) },
      d0: { slot: 'toolF', front: true, svg: dBtn(0) },
      d1: { slot: 'toolF', front: true, svg: dBtn(1) },
      d2: { slot: 'toolF', front: true, svg: dBtn(2) },
      d3: { slot: 'toolF', front: true, svg: dBtn(3) },
      jarBack: { z: 'propsF', scale: sc, svg: `<g transform="translate(${JAR_X},0)">${JAR_BACK}${JAR_PILE}</g>` },
      pileTop: { z: 'propsF', scale: sc, svg: JAR_TOP, anim: anim.pileTop },
      cordsF: { z: 'propsB', scale: sc, svg: CORDS, anim: anim.cordsF },
      dishF: { z: 'propsB', scale: sc, svg: PP('tr-dishF', DISH(FAR_LOAD)), anim: anim.dishF },
      beam: { z: 'propsB', scale: sc, svg: PP('tr-beam', BEAM), anim: anim.beam },
      cordsN: { z: 'propsB', scale: sc, svg: CORDS, anim: anim.cordsN },
      dishN: { z: 'propsF', scale: sc, svg: PP('tr-dish', DISH()), anim: anim.dishN },
      b0: { z: 'propsF', scale: sc, svg: btnSvg(BTN[0]), anim: anim.b0 },
      b1: { z: 'propsF', scale: sc, svg: btnSvg(BTN[1]), anim: anim.b1 },
      b2: { z: 'propsF', scale: sc, svg: btnSvg(BTN[2]), anim: anim.b2 },
      b3: { z: 'propsF', scale: sc, svg: btnSvg(BTN[3]), anim: anim.b3 },
      jarFront: { z: 'propsF', scale: sc, svg: `<g transform="translate(${JAR_X},0)">${JAR_FRONT}</g>` },
    };
    return { keys, props: still(props) };
  }

  // ============================== 2. nosiciel z guzikiem (rola carrier) ==============================
  const STOP = 7.6;
  // Guzik jak w carry.js (wariant button): promień stride/π, środek 16,4 u przed stopami.
  const RB = rd(24 / Math.PI);
  const BX = 16.4;
  const PUSH = 45;
  const nrm = [-Math.sin(PUSH * RAD), -Math.cos(PUSH * RAD)];
  const FLAG_G = window.NpLoco?.FLAG_G || [4.4, -13.5];
  const FLAG_A = window.NpLoco?.FLAG_A ?? -80;
  const PLANT_G = [3.1, -12.05]; // flaga oparta grotem o podłogę
  const bigDisc = () => `${D.olP(D.ell([[0, 0, RB]]))}<circle r="${RB}" fill="#94613d" stroke="#4a2f1c" stroke-width=".55"/>`
    + `<circle r="${rd(RB - 0.35)}"${D.OV}/><circle r="${rd(RB * 0.86)}" fill="none" stroke="#b98257" stroke-width="${rd(RB * 0.07)}"/>`
    + `<circle r="${rd(RB * 0.62)}" fill="#7f5232" stroke="#5c3a22" stroke-width=".3"/>`
    + `<path d="${D.ell([[-RB * 0.2, -RB * 0.2, RB * 0.11], [RB * 0.2, -RB * 0.2, RB * 0.11], [-RB * 0.2, RB * 0.2, RB * 0.11], [RB * 0.2, RB * 0.2, RB * 0.11]])}" fill="#2e1c10"/>`
    + `<path d="M${rd(-RB * 0.2)},${rd(-RB * 0.2)} L${rd(RB * 0.2)},${rd(RB * 0.2)} M${rd(RB * 0.2)},${rd(-RB * 0.2)} L${rd(-RB * 0.2)},${rd(RB * 0.2)}" stroke="#f3e6c8" stroke-width="${rd(RB * 0.066)}" stroke-linecap="round"/>`;
  // Wiklinowa tacka z kilkoma guzikami na płasko (pod guzikiem toczonym).
  const TRAY_SHD = '<ellipse cx="0" cy=".3" rx="10.4" ry="2.7" fill="rgba(58,36,30,.22)"/>';
  const TRAY = (() => {
    let s = `${D.olP('M-9.6,-1.4 L9.6,-1.4 L8.8,.6 L-8.8,.6 Z')}<path d="M-9.6,-1.4 L9.6,-1.4 L8.8,.6 L-8.8,.6 Z" fill="#c9a675" stroke="#6e5232" stroke-width=".3"/>`;
    for (let x = -8.6; x < 9; x += 1.4) s += `<path d="M${rd(x)},-1.3 L${rd(x + 0.5)},.5" stroke="#9c7a4a" stroke-width=".25"/>`;
    s += '<path d="M-9.6,-1.4 L9.6,-1.4" stroke="#e6cfa4" stroke-width=".4"/>';
    [[-6.6, '#f48270'], [6.2, '#8fae8a'], [7.6, '#efe3c8']].forEach(([x, c]) => {
      s += `<ellipse cx="${x}" cy="-1.9" rx="2.3" ry=".75" fill="${c}" stroke="${D.shade(c, -0.42)}" stroke-width=".25"/>`;
    });
    return s;
  })();

  function stop() {
    const pushAt = (s, off = 0.75) => [BX + nrm[0] * (RB + off), (-RB + nrm[1] * (RB + off)) * s];
    const rimL = (s) => [BX - RB * 0.5 - 0.3, (-RB - RB * 0.866) * s - 0.3]; // górny brzeg (przy płaskim: tylna krawędź)
    const REST = {
      hip: [0.3, -9.7], lean: 12, head: 4, footN: [2.4, 0], footF: [-2.0, 0], footFa: 0,
      g: pushAt(1), a: -(180 - PUSH), F: FLAG_G, fa: FLAG_A, s: 1, roll: 0,
    };
    const poses = [
      { t: 0, ...REST },
      { t: 0.3, roll: 14, g: pushAt(1, 0.55), hip: [0.6, -9.6], lean: 14, e: 'out' },
      // pchnięcie: guzik pada na płasko (s → 0,28), dłoń prowadzi go do połowy
      { t: 0.5, s: 0.78, g: pushAt(0.78, 0.2), a: -130, hip: [0.9, -8.6], lean: 22, head: 10, F: [3.6, -12.8], fa: -50 },
      { t: 0.72, s: 0.28, e: 'in' },
      { t: 0.8, s: 0.36, e: 'out' },
      { t: 0.88, s: 0.28, e: 'in' },
      // przysiad, chwyt brzegu, flaga oparta grotem o podłogę
      { t: 0.95, hip: [0.9, -5.8], lean: 36, head: 6, g: rimL(0.28), a: -10, F: PLANT_G, fa: -40, footN: [3.0, 0], footF: [-2.2, 0], footFa: 20 },
      { t: 1.05, s: 0.28 },
      // stawia na sztorc i wstaje
      { t: 1.32, s: 1, g: rimL(1), a: -40, hip: [0.4, -9.2], lean: 14, head: 4, F: FLAG_G, fa: FLAG_A, footFa: 0, footF: [-2.0, 0], footN: [2.4, 0] },
      { t: 1.4, ...REST, roll: 0 },
      { t: 1.6, ...REST },
      // ===== wersja długa: podchodzi, poleruje lico, ogląda, stuka, wraca =====
      { t: 1.95, footF: [0.8, -0.9], footFa: 18, hip: [2.2, -9.9], lean: 10, g: [9.6, -11.6], a: -40, F: [5.2, -14.0], fa: -60 },
      { t: 2.25, footF: [4.4, 0], footFa: 0, hip: [4.2, -9.6] },
      { t: 2.55, footN: [7.6, -1.1], hip: [5.4, -9.8] },
      { t: 2.8, footN: [7.2, 0], hip: [5.8, -8.0], lean: 22, head: 12, F: [BX - RB * 0.6, -RB - RB * 0.75], fa: -40, g: [BX - 3.0, -RB - 1.5], a: -60 },
    ];
    // polerowanie rękawem: trzy kółka na licu
    for (let i = 1; i <= 12; i++) {
      const q = (i / 12) * 3 * 2 * Math.PI;
      poses.push({ t: rd(2.8 + i * 0.15), g: [BX - 3.0 + 1.0 * Math.sin(q), -RB - 1.0 + 1.0 * (1 - Math.cos(q)) - 0.7], a: rd(-60 + 10 * Math.sin(q)), head: rd(12 + 3 * Math.sin(q)), e: 'l' });
    }
    poses.push(
      { t: 5.0, hip: [3.9, -9.4], lean: 4, head: -4, g: [8.8, -12.4], a: -20, F: [5.0, -14.2], fa: -60 },
      { t: 5.5, head: 2 },
      // dwa stuknięcia kłykciem
      { t: 5.7, g: [BX - RB * 0.707 + 0.2, -RB - RB * 0.707 - 0.2], a: -95, lean: 12, head: 8 },
      { t: 5.82, g: [BX - RB * 0.707 - 1.0, -RB - RB * 0.707 - 0.9], a: -100 },
      { t: 5.94, g: [BX - RB * 0.707 + 0.2, -RB - RB * 0.707 - 0.2], a: -95, e: 'in' },
      { t: 6.06, g: [BX - RB * 0.707 - 1.0, -RB - RB * 0.707 - 0.9], a: -100 },
      // wraca na miejsce i kładzie dłoń na guziku
      { t: 6.4, footN: [4.2, -1.1], hip: [3.2, -9.9], lean: 8, g: [9.0, -12.6], a: -60 },
      { t: 6.65, footN: [2.4, 0], hip: [1.6, -9.8], footF: [2.4, -0.9], footFa: 16 },
      { t: 6.95, footF: [-0.6, -1.2], footFa: 18, hip: [0.6, -9.9] },
      { t: 7.2, footF: [-2.0, 0], footFa: 0, F: FLAG_G, fa: FLAG_A },
      { t: STOP, ...REST },
    );
    const pose = timeline(poses);
    const keys = [];
    const aBtn = {};
    const STEP = 0.05;
    const n = Math.round(STOP / STEP);
    for (let j = 0; j <= n; j++) {
      const t = j === n ? STOP : rd(j * STEP);
      const p = pose(t === STOP ? 0 : t);
      // dłoń na guziku przewracanym i podnoszonym jedzie z jego brzegiem (ten sam s)
      keys.push({
        t,
        ease: 'linear',
        hip: p.hip.map(rd),
        lean: rd(p.lean),
        head: rd(p.head),
        footN: p.footN.map(rd),
        footF: p.footF.map(rd),
        footFa: rd(p.footFa),
        handN: wristFor(p.g, p.a).map(rd),
        handNa: rd(p.a),
        handF: wristFor(p.F, p.fa).map(rd),
        handFa: rd(p.fa),
        elbowN: -1,
        cape: rd(3 - p.lean * 0.1),
      });
      anim(aBtn, t, p);
    }
    function anim(o, t, p) {
      o[`${rd((t / STOP) * 100)}%`] = `translate(${BX}px,0px) scale(1,${rd(p.s)}) translate(0px,${-RB}px) rotate(${rd(p.roll)}deg)`;
    }
    // Przy przewracaniu dłoń pcha guzik zza brzegu (guzik przed postacią, propsF); przy polerowaniu skrzat stoi przed
    // guzikiem, więc ta sama tarcza przechodzi za postać (propsB) od 1,6 do 7,4 s.
    const near = (tq) => keys.reduce((b, kk) => (Math.abs(kk.t - tq) < Math.abs(b.t - tq) ? kk : b), keys[0]);
    near(0).show = ['button'];
    near(0).hide = ['buttonB'];
    near(1.6).show = ['buttonB'];
    near(1.6).hide = ['button'];
    near(7.4).show = ['button'];
    near(7.4).hide = ['buttonB'];
    return {
      keys,
      props: still({
        tray: { z: 'propsB', at: [BX, 0], svg: ((p) => (c) => TRAY_SHD + p(c))(PP('tr-tray', TRAY)) },
        buttonB: { z: 'propsB', svg: PP('tr-disc', bigDisc()), anim: aBtn },
        button: { z: 'propsF', svg: PP('tr-disc', bigDisc()), anim: aBtn },
      }),
    };
  }

  NR.takes?.('scale');
  const H = weigh(1.45, false);
  const Pm = weigh(1.1, true);
  NR.clip('treasury', { act: 'treasury', dur: WEIGH, keys: NR.unslide ? NR.unslide(H.keys) : H.keys, props: H.props, selector: '.w.hero.act-treasury:is(:not([data-role="carrier"]), [data-v="scale"]) .np-rig' });
  NR.clip('treasury-pom', { act: 'treasury', dur: WEIGH, keys: NR.unslide ? NR.unslide(Pm.keys) : Pm.keys, props: Pm.props, selector: '.w.peltast.act-treasury:is(:not([data-role="carrier"]), [data-v="scale"]) .np-rig' });
  const S = stop();
  NR.clip('treasury-stop', { act: 'treasury', dur: STOP, sync: true, keys: NR.unslide ? NR.unslide(S.keys) : S.keys, props: S.props, selector: '.w.act-treasury[data-role="carrier"] .np-rig' });
})();
