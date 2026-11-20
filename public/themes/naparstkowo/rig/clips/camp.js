'use strict';
// Naparstkowo, lalka: Drzemkownia (act-camp, spec §C.14). Skrzat śpi na plecach na złożonych kocykach miejsca, głową
// w lewo na szpulce nici, pod własnym kocykiem z dzianiny w kolorze drużyny. Naparstek zdjął i położył na boku przy
// głowie (lampka zgaszona). Klatka piersiowa i kocyk unoszą się w oddechu co 4,5 s; raz drapie się po nosie (dłoń
// wychodzi spod kocyka), potem przewraca się na bok z podciągniętymi kolanami i śpi tak dłużej, wolniej oddychając,
// a na koniec wraca na plecy. Flagi w obozie nie ma (rig.css).
//
// Układ: lalka obrócona o rot wokół korzenia. Przy rot −88 punkt (x, y) lalki leży w świecie mniej więcej
// w (root.x + y, root.y − x): stopy po prawej (stanowisko), głowa po lewej, plecy w dół. Szpulka miejsca leży w tym
// samym punkcie mapy dla obu postaci (places/camp.js: środek [−46; −7,5] px, wierzch −11,3 px), więc korzeń każdej
// postaci liczymy z k tak, żeby potylica spoczęła na szpulce (H_s [−45,5; −11,6] px). Kocyki są rekwizytami w układzie
// stóp, więc rysujemy je w „układzie ciała” (wzdłuż kręgosłupa) i przenosimy tym samym obrotem co lalkę.
(() => {
  const NR = window.NapRig;
  const D = window.NpDraw;
  if (!NR || typeof NR.clip !== 'function' || !D) return;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const DUR = 36;
  const BREATH = 4.5; // na plecach
  const BREATH_S = 5; // na boku: wolniej

  const PILLOW_X = -45.5; // potylica nad szpulką (px mapy względem stóp; szpulka: środek [−46; −7,5], kołnierze do −12,5)
  const BED_PX = -7; // plecy na wysokości bioder leżą na wierzchu złożonych kocyków (px nad stopami)
  const NAPE = [-4.1, -28.6]; // potylica w układzie lalki (pozycja stojąca, głowa prosto)
  const BACK = [-6.6, -11]; // plecy przy biodrach w układzie lalki (tył fartucha)
  // Obrót na plecach: głowa lekko w górę, tak żeby potylica legła na wierzchu szpulki (−12…−13 px). Pomocnik jest
  // niższy, a plecy i szpulka leżą w tych samych punktach mapy, więc jego ciało musi być nachylone o stopień mocniej.
  const ROT = { hero: [-87, -86.5], helper: [-86, -85.5] }; // [na plecach, na boku]
  // Korzeń: x — potylica nad szpulką, y — plecy na posłaniu (obrót wokół korzenia).
  const rootFor = (k, rot) => {
    const o = rotv(NAPE, rot);
    const b = rotv(BACK, rot);
    return [r2(PILLOW_X / k - o[0]), r2(BED_PX / k - b[1])];
  };

  // ---------- kocyk z dzianiny (rekwizyt) ----------
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const WOOL = [236, 224, 204]; // kremowa przędza przebija przez farbę: kocyk jest miękki, nie plastikowy
  const mix = (c, k) => { // k > 0 ku bieli, k < 0 ku czerni
    const v = hex(D.okColor(c)).map((x, i) => {
      const w = x * 0.86 + WOOL[i] * 0.14;
      return Math.round(k > 0 ? w + (255 - w) * k : w * (1 + k));
    });
    return `rgb(${v.join(',')})`;
  };
  // Kontury w układzie ciała: x wzdłuż kręgosłupa (0 = stopy, ujemne ku głowie), y w poprzek (+ ku plecom/posłaniu,
  // − ku górze). Na plecach: namiot nad palcami, goleni i kolanach, wypukły brzuch, wywinięty brzeg pod pachami.
  const BACK_TOP = [[2.6, 6.4], [3.0, 2.2], [2.2, -1.6], [0.6, -3.4], [-1.6, -3.4], [-4.2, -2.6], [-6.8, -3.2], [-9.4, -4.8], [-12, -6], [-14.6, -6.4], [-17, -6.4], [-18.8, -6]];
  // na boku kocyk sięga dalej ku głowie (pod brodę): przy uniesionej głowie nie ma szpary nad kołnierzem
  const SIDE_TOP = [[1.4, 6.4], [1.8, 2.6], [1.2, -1.4], [-0.6, -4.6], [-3, -7], [-5.6, -7.8], [-8, -6.8], [-10.2, -5.6], [-12.6, -6.2], [-15.2, -6.6], [-17.4, -6.6], [-19.6, -6.8], [-21.4, -6.4]];
  const smooth = (pts) => { // krzywa Catmull-Rom przez punkty
    let d = `M${pts[0].map(r2).join(',')}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1.map(r2).join(',')} ${c2.map(r2).join(',')} ${p2.map(r2).join(',')}`;
    }
    return d;
  };
  // Kocyk: góra po ciele, wywinięty brzeg przy piersi (jaśniejszy pas), dół wsunięty pod ciało na posłaniu, splot
  // w jodełkę (jaśniejszy o 22 %) w kilku rzędach wzdłuż kocyka i frędzle zwisające przy stopach.
  function blanket(top, c) {
    const [x0] = top[0];
    const xe = top[top.length - 1][0];
    const ye = top[top.length - 1][1];
    const bottom = 8.2; // brzeg wsunięty pod ciało: zakrywa podeszwy (spod kocyka nie wystaje ciemna kropka bucika)
    const body = `${smooth(top)} C${r2(xe - 0.7)},${r2(ye + 3)} ${r2(xe - 0.6)},${r2(bottom - 2)} ${r2(xe + 0.2)},${bottom} Q${r2((x0 + xe) / 2)},${bottom + 0.9} ${r2(x0)},${top[0][1]} Z`;
    // wywinięty brzeg: pas 2,2 u od końca przy piersi
    const fold = `M${r2(xe)},${r2(ye)} C${r2(xe - 0.7)},${r2(ye + 3)} ${r2(xe - 0.6)},${r2(bottom - 2)} ${r2(xe + 0.2)},${bottom} L${r2(xe + 2.4)},${bottom + 0.2} C${r2(xe + 1.7)},${r2(bottom - 2.4)} ${r2(xe + 1.9)},${r2(ye + 3.2)} ${r2(xe + 2.4)},${r2(top[top.length - 2][1] + 0.4)} Z`;
    // jodełka: rzędy daszków wzdłuż kocyka, tylko w obrębie kształtu (clip byłby kosztowny: rzędy skracamy ręcznie)
    let herr = '';
    const topAt = (x) => {
      for (let i = 0; i < top.length - 1; i++) {
        const [ax, ay] = top[i];
        const [bx, by] = top[i + 1];
        if (x <= ax && x >= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax);
      }
      return 0;
    };
    for (let x = x0 - 1.6; x > xe + 2.6; x -= 1.25) {
      const y0 = topAt(x) + 1.1;
      for (let y = y0; y < bottom - 0.9; y += 1.5) herr += `M${r2(x + 0.5)},${r2(y)} L${r2(x)},${r2(y + 0.55)} L${r2(x - 0.5)},${r2(y)} `;
    }
    let fr = '';
    for (let y = 1.2; y < bottom - 0.4; y += 0.85) fr += `M${r2(x0 + 0.1 - (y < 3 ? 0.2 : 0))},${r2(y)} l${r2(1 + (y % 2) * 0.3)},${r2(0.35 + y * 0.02)} `;
    return `${D.olP(body)}<path d="${body}" fill="${mix(c, 0.12)}" stroke="${mix(c, -0.5)}" stroke-width=".42" stroke-linejoin="round"/>`
      + `<path d="${herr}" fill="none" stroke="${mix(c, 0.22)}" stroke-width=".26" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`
      + `<path d="${body}" fill="url(#n-sh)" class="nsh" opacity=".55"/>`
      + `<path d="${D.ell([[r2(x0 - 7), 3.6, 6.5, 2.6]])}" fill="${mix(c, -0.55)}" opacity=".16"/>`
      + `<path d="${fold}" fill="${mix(c, 0.16)}" stroke="${mix(c, -0.45)}" stroke-width=".36" stroke-linejoin="round"/>`
      + `<path d="M${r2(xe + 1.2)},${r2(ye + 2.4)} L${r2(xe + 1.3)},${r2(bottom - 0.6)}" stroke="${mix(c, 0.4)}" stroke-width=".3" stroke-dasharray=".5 .4" opacity=".8"/>`
      + `<path d="${fr}" fill="none" stroke="${mix(c, -0.25)}" stroke-width=".34" stroke-linecap="round"/>`;
  }
  // Materac: pikowany lniany siennik pod leżącym (układ ciała, od pięt do szpulki pod głową), od posłania do ziemi.
  // W podglądzie i legendzie leżący nie wisi nad cieniem; na mapie przykrywa złożone kocyki miejsca w tym samym punkcie.
  function mattress(k) {
    const y0 = 6.9;
    const y1 = r2(y0 + 7 / k);
    const x0 = 3.4;
    const x1 = -27;
    const d = `M${x0},${y0} L${x1},${y0} Q${x1 - 1.2},${y0} ${x1 - 1.2},${r2(y0 + 1.2)} L${x1 - 1.2},${r2(y1 - 0.4)} L${x0 + 1.2},${r2(y1 - 0.4)} L${x0 + 1.2},${r2(y0 + 1.2)} Q${x0 + 1.2},${y0} ${x0},${y0} Z`;
    let tufts = '';
    for (let x = x0 - 2.5; x > x1; x -= 4.2) tufts += `M${r2(x)},${r2((y0 + y1) / 2 - 0.2)} l.01,.01 `;
    return `${D.olP(d)}<path d="${d}" fill="#eadcc0" stroke="#7a5a3a" stroke-width=".4" stroke-linejoin="round"/>`
      + `<path d="M${x0 + 0.6},${r2(y0 + 0.9)} L${x1 - 0.6},${r2(y0 + 0.9)}" stroke="#fbf4e4" stroke-width=".5" stroke-linecap="round"/>`
      + `<path d="M${x0 + 0.8},${r2(y1 - 1.2)} L${x1 - 0.8},${r2(y1 - 1.2)}" stroke="#a88a62" stroke-width=".28" stroke-dasharray=".7 .5"/>`
      + `<path d="${tufts}" stroke="#9c7c55" stroke-width=".7" stroke-linecap="round"/>`;
  }
  // Kocyk w układzie stóp: układ ciała przesunięty do korzenia i obrócony o rot + 90 (oś kręgosłupa poziomo).
  const placed = (svg, root, rot) => `<g transform="translate(${root[0]},${root[1]}) rotate(${r2(rot + 90)})">${svg}</g>`;

  // ---------- naparstek zdjęty na noc ----------
  // Ta sama część naparstka co na głowie (status postaci), położona na boku czubkiem od głowy; lampka zgaszona.
  function thimbleDown(k) {
    return (c) => {
      const S = window.NP_RIG_PARTS?.sets || {};
      const part = S[c.tier]?.thimble || S.base?.thimble;
      if (!part) return '';
      const cc = { ...c, side: '', key: 'thimble', bone: 'thimble' };
      const ol = typeof part.ol === 'function' ? part.ol({ ...cc, pass: 'ol' }) : part.ol;
      let fill = typeof part.svg === 'function' ? part.svg({ ...cc, pass: 'fill' }) : part.svg || '';
      fill = fill.replace(/<[^>]*class="nlamp"[^>]*\/>/g, '').replace(/class="hat"/g, 'class="nhat-off"');
      // układ szyi → naparstek: rant w ok. (−0,2; −9,1), czubek ok. 7 u wyżej; kładziemy go na boku
      const at = [r2(-58 / k), r2(-4.7 + 2.4 / k)]; // leży na podłodze (rant 4,7 u nad ziemią)
      const olS = !ol ? '' : ol.trimStart().startsWith('<') ? ol : D.olP(ol);
      return `<g transform="translate(${at[0]},${at[1]})"><ellipse cx="-3.6" cy="4.7" rx="4.6" ry="1.1" fill="rgba(58,36,30,.24)"/>`
        + `<g transform="rotate(-84) translate(0.2,9.4)">${olS}${fill}</g></g>`;
    };
  }

  function build(k, helper) {
    const [ROT_BACK, ROT_SIDE] = ROT[helper ? 'helper' : 'hero'];
    const RB = rootFor(k, ROT_BACK);
    const RS = rootFor(k, ROT_SIDE);
    const BELLY = { handN: [5.4, -15.3], handNa: -150, handF: [4.7, -14.6], handFa: -140 };
    const CHEST = { handN: [5.8, -16.8], handNa: -160, handF: [5.0, -16.2], handFa: -150 }; // pod kocykiem
    // Na plecach: nogi lekko ugięte pod kocykiem (stopy cofnięte ku posłaniu, palce opadają), cień pod ciałem.
    const LIE = {
      rot: ROT_BACK, root: RB, hip: [-0.6, -10.4], lean: 0, head: 4, hipa: 0,
      footN: [-3.0, -0.9], footNa: 22, footF: [-4.2, -0.6], footFa: 18, kneeN: 1, kneeF: 1, elbowN: -1, elbowF: -1,
      ...BELLY, cape: [-14, 0.8], shadow: [r2(RB[0] - 13), 2.1, 0.7],
    };
    // Na boku (do widza): zwinięty, kolana podciągnięte, tułów i głowa pochylone, dłonie razem pod brodą.
    const SIDE = {
      rot: ROT_SIDE, root: RS, hip: [-0.2, -10.0], lean: 10, head: 12, hipa: 8,
      footN: [-5.2, -3.6], footNa: 40, footF: [-6.2, -2.8], footFa: 36, ...CHEST,
      cape: [-10, 0.8], shadow: [r2(RS[0] - 12), 1.9, 0.7],
    };
    const keys = [];
    const K = (t, o) => keys.push({ t: r2(t), ...o });
    // Oddech: wdech podnosi klatkę (lean), głowa zostaje na szpulce (head kompensuje).
    const breaths = (t0, t1, per, lean0, head0, amp = 1.2) => {
      for (let t = t0 + per / 2; t <= t1 + 1e-6; t += per / 2) {
        const up = Math.round((t - t0) / (per / 2)) % 2 === 1;
        K(t, { lean: r2(lean0 + (up ? amp : 0)), head: r2(head0 - (up ? amp * 0.8 : 0)) });
      }
    };

    K(0, { ...LIE });
    breaths(0, 4.5, BREATH, 0, 4); // do 4,5 s
    K(5.4, { lean: 0.9, head: 3.3 });
    // 6,0–7,4: drapie się po nosie — bliższa dłoń wychodzi spod kocyka, łokieć w górę, dwa drapnięcia, powrót
    const NOSE = [6.9, -23.6];
    K(6.0, { lean: 0.6, head: 3, ...BELLY });
    K(6.35, { handN: [6.9, -19.2], handNa: -175, elbowN: 1 });
    K(6.6, { handN: NOSE, handNa: -205, head: 1.5 });
    K(6.78, { handN: [7.3, -24.1], handNa: -212 });
    K(6.94, { handN: NOSE, handNa: -202 });
    K(7.1, { handN: [7.3, -24.2], handNa: -212 });
    K(7.26, { handN: NOSE, handNa: -204, head: 2.5 });
    K(7.7, { handN: [6.6, -18.6], handNa: -170, head: 3.5 });
    K(8.3, { ...BELLY, elbowN: -1, head: 4, lean: 0 });
    breaths(8.3, 12.8, BREATH, 0, 4);
    // 14,0–16,5: przewraca się na bok — głęboki wdech, kolana idą w górę, ciało się zwija, kocyk zmienia kształt
    K(14.0, { lean: 1.4, head: 3, ease: 'in' });
    K(14.7, { lean: 4, head: 6, hipa: 3, footN: [-4.4, -1.6], footNa: 30, ...CHEST, ease: 'inout' });
    K(15.2, { rot: r2((ROT_BACK + ROT_SIDE) / 2), root: rootFor(k, (ROT_BACK + ROT_SIDE) / 2), hip: [-0.4, -10.2], lean: 7, head: 9, hipa: 5, footN: [-5, -2.8], footNa: 36, footF: [-5.4, -1.8], footFa: 30, cape: [-12, 0.8], show: ['coverS'], hide: ['cover'] });
    K(16.0, { ...SIDE, lean: 11, head: 13 });
    K(16.5, { ...SIDE });
    // 16,5–28: śpi na boku, oddech co 5 s; w środku drgnięcie stopy (śni) i wtulenie głowy w szpulkę
    breaths(16.5, 21.5, BREATH_S, 10, 12, 1);
    K(22.2, { footNa: 40, footFa: 36 });
    K(22.45, { footNa: 52 });
    K(22.65, { footNa: 38 });
    K(22.85, { footNa: 48 });
    K(23.2, { footNa: 40, lean: 10.4, head: 11.4 });
    K(24.0, { lean: 11, head: 11, ease: 'inout' });
    K(24.6, { head: 14, handNa: -172 }); // wtula policzek w szpulkę, dłoń pod kocykiem się przekręca
    K(25.4, { head: 12, handNa: CHEST.handNa, lean: 10 });
    breaths(25.4, 27.9, BREATH_S, 10, 12, 1);
    // 28,0–30,5: wraca na plecy (kocyk z powrotem płaski w połowie obrotu)
    K(28.0, { ...SIDE, ease: 'inout' });
    K(28.7, { lean: 7, head: 9, hipa: 5 });
    K(29.2, { rot: r2((ROT_BACK + ROT_SIDE) / 2), root: rootFor(k, (ROT_BACK + ROT_SIDE) / 2), hip: [-0.4, -10.2], lean: 4, head: 6, hipa: 3, footN: [-4.4, -1.6], footNa: 30, footF: [-5, -1.2], footFa: 24, cape: [-12, 0.8], show: ['cover'], hide: ['coverS'] });
    K(30.0, { ...LIE, lean: 1, head: 3.4 });
    K(30.5, { ...LIE });
    breaths(30.5, 35, BREATH, 0, 4); // 32,75 wdech, 35 wydech
    K(DUR, { ...LIE });
    keys.sort((a, b) => a.t - b.t);

    // Oddech kocyka: skala w pionie wokół dolnego brzegu (na posłaniu), w rytmie klatki; przy drapaniu brzeg opada (dłoń spod kocyka).
    const anim = (root) => {
      const out = {};
      const n = 144;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * DUR;
        const per = t >= 16.5 && t < 28 ? BREATH_S : BREATH;
        const t0 = t >= 16.5 && t < 28 ? 16.5 : t >= 30.5 ? 30.5 : t >= 8.3 && t < 16.5 ? 8.3 : 0;
        let up = Math.sin((Math.PI * (t - t0)) / per) ** 2 * 0.045;
        if (t > 6 && t < 8.3) up -= Math.sin((Math.PI * (t - 6)) / 2.3) * 0.05;
        out[`${((i / n) * 100).toFixed(3)}%`] = `translate(0px,${r2(root[1] + 7.4)}px) scaleY(${(1 + up).toFixed(4)}) translate(0px,${r2(-root[1] - 7.4)}px)`;
      }
      return out;
    };

    const props = {
      cover: { z: 'propsF', svg: (c) => placed(blanket(BACK_TOP, c.team), RB, ROT_BACK), anim: anim(RB) },
      coverS: { z: 'propsF', svg: (c) => placed(blanket(SIDE_TOP, c.team), RS, ROT_SIDE), anim: anim(RS) },
      thimble: { z: 'propsB', svg: thimbleDown(k) },
      bed: { z: 'propsB', svg: placed(mattress(k), RB, ROT_BACK) },
    };
    keys[0].show = ['cover', 'thimble', 'bed'];
    keys[0].hide = ['coverS'];
    return { keys, props };
  }

  const def = (k, helper) => ({ act: 'camp', dur: DUR, ...build(k, helper) });
  NR.clip('camp', { ...def(NR.K?.hero || 1.45, false), selector: '.w.hero.act-camp .np-rig' });
  NR.clip('camp-pom', { ...def(NR.K?.helper || 1.1, true), selector: '.w.peltast.act-camp .np-rig' });

  // Naparstek leży obok (rekwizyt), a peleryna zdjęta na noc (pod leżącym sterczała spod pleców jak płetwa; kolor
  // drużyny niesie kocyk), więc ich kości są schowane w obu przebiegach.
  const css = document.createElement('style');
  css.textContent = `${NR.SCOPE || ''} .w.act-camp .np-rig :is(.np-thimble, .np-cape, .np-capeS){display:none}`;
  document.head.append(css);
})();
