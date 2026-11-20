'use strict';
// Ateny, lalka: Brązownia. Kowal przy kowadle na pniaku: seria trzech mocnych uderzeń (wolny zamach nad bark, szybki cios,
// odbicie młota, tułów idzie za ramieniem, kolana uginają się), druga ręka trzyma szczypcami kawałek brązu i obraca go,
// potem ogląda robotę, przestępuje, ociera czoło przedramieniem, poprawia chwyt i kończy serią lekkich klepnięć.
// Kowadło rysuje miejsce (places/forge.js): 21,76 px przed stopami, wierzch roboty 15,6 px nad ziemią, liczone w pikselach
// mapy. Bohater ma skalę 1,45, a pomocnik 1,1, więc w jednostkach postaci to inny punkt i każdy dostaje własny klip.
(() => {
  if (!window.AtRig || typeof window.AtRig.clip !== 'function') return;

  const AT = [21.76, -15.6]; // punkt pracy w pikselach mapy, względem stóp
  const DUR = 11.4;
  const HAM = 7.8; // długość młota od chwytu do osi obucha
  const FACE = 1.7; // odległość płaszczyzny uderzenia od trzonka
  const TONG = 10.6; // długość szczypiec od chwytu do szczęk
  const SWING = -60; // kąt młota w chwili trafienia (0 = zwisa, -90 = poziomo do przodu)
  const LIFT = -190; // kąt młota na szczycie zamachu (-180 = trzonek pionowo w górę), obuch lekko za pionem, nad czołem
  const TOP = 124; // kąt ramienia od barku na szczycie zamachu (0 = zwisa, 180 = pięść pionowo nad głową): wysoko i w przód
  const REACH = 13.4; // odległość od r-root do punktu pracy; resztę drogi postać robi przesunięciem root

  const r2 = (v) => Math.round(v * 100) / 100;
  const add = (p, x, y) => [r2(p[0] + x), r2(p[1] + y)];
  const palm = () => window.AtRig.skeleton?.palm?.[1] ?? 1.2;
  // Punkt narzędzia (x w poprzek, y wzdłuż) obrócony o kąt dłoni.
  const onTool = (deg, x, y) => {
    const a = (deg * Math.PI) / 180;
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  };
  // Nadgarstek (cel IK), przy którym punkt narzędzia wypada dokładnie w celu.
  const wristFor = (target, deg, x, y) => {
    const q = onTool(deg, x, y + palm());
    return [r2(target[0] - q[0]), r2(target[1] - q[1])];
  };
  // Szczypce są obrócone w dłoni o tongRot (rot rekwizytu, obrót wokół środka chwytu, w build), a dłoń idzie o tyle bliżej
  // linii przedramienia: przy kącie szczypiec równym kątowi dłoni nadgarstek był zgięty o 30-70°. Szczypce w świecie bez zmian.
  const wristForRot = (target, deg, rot, y) => {
    const g = onTool(deg - rot, 0, palm());
    const q = onTool(deg, 0, y);
    return [r2(target[0] - g[0] - q[0]), r2(target[1] - g[1] - q[1])];
  };
  // Bark bliższy w układzie r-root dla miednicy hip i pochylenia lean, tak jak liczy go solve() w rig.js (hipa = 0).
  // Bez szkieletu (nie powinno się zdarzyć, parts-data.js jest przed rig.js) zostaje bark z chwili ciosu.
  const SH = [1.4, -28.3];
  const shAt = (hip, lean) => {
    const s = window.AtRig.skeleton;
    if (!s?.waist || !s?.shoulderN) return SH;
    const q = onTool(lean, s.shoulderN[0], s.shoulderN[1]);
    return [hip[0] + s.waist[0] + q[0], hip[1] + s.waist[1] + q[1]];
  };
  // Dłoń jako [kąt, promień] wokół barku (0° — w dół, 90° — w przód, jak handNp w rig.js) i z powrotem.
  const polOf = (sh, p) => [Math.atan2(p[0] - sh[0], p[1] - sh[1]), Math.hypot(p[0] - sh[0], p[1] - sh[1])];
  const polPt = (sh, a, r) => [r2(sh[0] + r * Math.sin(a)), r2(sh[1] + r * Math.cos(a))];
  // Zamach trzyma stałą odległość dłoni od barku (ZR, łokieć zgięty ok. 50°), a cios idzie łukiem wokół barku, który sam
  // jedzie z miednicą i lean: kąt i promień liniowo od szczytu do trafienia. Promień liczony od stałego barku i ucinany na
  // 10,8 skakał względem prawdziwego barku o 1 u w górę i w dół, więc łokieć pompował -39, -62, -40, -53, -31 w 0,35 s.
  const ZR = 10.4;
  const RTOP = 11; // na szczycie ramię prawie proste (łokieć ok. 35°): przy ZR przedramię stało pionowo i pięść wypadała nad głową

  // Młot: trzonek wzdłuż osi dłoni, obuch w poprzek, płaszczyzna uderzenia po stronie -x.
  const HAMMER = `<g><path d="M0,-1.1 L0,${HAM + 0.5}" stroke="#4e331c" stroke-width="1.05" stroke-linecap="round"/>`
    + `<path d="M.22,-1 L.22,${HAM}" stroke="#8b6238" stroke-width=".3" stroke-linecap="round"/>`
    + `<path d="M${-FACE},${HAM - 1.1} L${-FACE + 0.3},${HAM + 1.1} L1.1,${HAM + 0.85} L1.9,${HAM + 0.25} L1.9,${HAM - 0.25} L1.1,${HAM - 0.85} Z" fill="#54565d" stroke="#232428" stroke-width=".3" stroke-linejoin="round"/>`
    + `<path d="M${-FACE + 0.3},${HAM - 0.75} L1.1,${HAM - 0.55}" stroke="#92959d" stroke-width=".32" stroke-linecap="round"/></g>`;
  // Szczypce: dwa ramiona ze sworzniem, w szczękach kawałek rozgrzanego brązu.
  const TONGS = `<g><path d="M-.5,-1.2 L-.42,${TONG - 3.6} L.1,${TONG - 0.2} M.5,-1.2 L.42,${TONG - 3.6} L-.1,${TONG - 0.2}" fill="none" stroke="#2f3035" stroke-width=".62" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle cx="0" cy="${TONG - 3.6}" r=".42" fill="#6f727a"/>`
    + `<path d="M-1.3,${TONG - 0.5} Q0,${TONG - 1.3} 1.3,${TONG - 0.5} L1.5,${TONG + 0.7} Q0,${TONG + 1.3} -1.5,${TONG + 0.7} Z" fill="#c88a3c" stroke="#6b4216" stroke-width=".28"/>`
    + `<path d="M-.8,${TONG - 0.2} Q0,${TONG - 0.7} .8,${TONG - 0.2}" fill="none" stroke="#ffd28a" stroke-width=".3" stroke-linecap="round"/></g>`;
  // Iskry przy trafieniu: krótki rozbłysk, promienie i kilka odprysków; każde trafienie ma inny układ.
  const flash = (seed) => {
    let rays = '';
    let bits = '';
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (-170 + (i + (seed % 3) * 0.33) * (160 / (n - 1))) * (Math.PI / 180);
      const l = 1.7 + ((i * 7 + seed * 5) % 5) * 0.32;
      rays += `M${r2(Math.cos(a) * 0.5)},${r2(Math.sin(a) * 0.5)} L${r2(Math.cos(a) * l)},${r2(Math.sin(a) * l)} `;
      if (i % 2 === seed % 2) bits += `<circle cx="${r2(Math.cos(a) * (l + 0.9))}" cy="${r2(Math.sin(a) * (l + 0.9))}" r=".17" fill="#ffc861"/>`;
    }
    return `<g><ellipse rx="1.15" ry=".62" fill="#fff0b8" opacity=".9"/><path d="${rays}" fill="none" stroke="#ffb53a" stroke-width=".3" stroke-linecap="round"/>${bits}</g>`;
  };

  function build(k) {
    const T = [r2(AT[0] / k), r2(AT[1] / k)]; // punkt pracy w układzie postaci (rekwizyty poza r-root)
    const root = r2(T[0] - REACH); // postać podchodzi do kowadła; dalej wszystko jest w układzie r-root
    const work = [REACH, T[1]];
    const high = r2(Math.max(0, -T[1] - 10.76)); // o tyle wyżej wypada cel pomocnika
    const leanHit = r2(16 - high * 2); // plecy proste: pochylenie idzie z bioder i z przeniesienia ciężaru, nie z garbu
    const J = add(work, -1.1, 0.5); // szczęki szczypiec na kowadle, tuż obok miejsca uderzenia
    const tongA = r2(-36 - high * 4.7);
    const tongRot = r2(22 - high * 4); // pomocnik trzyma szczypce bardziej płasko, więc jego nadgarstek potrzebuje mniej
    const tong = (deg) => ({ handF: wristForRot(J, deg, tongRot, TONG), handFa: r2(deg - tongRot) });
    // Szeroki, stabilny rozkrok: tylna noga zapiera się, przednia przyjmuje ciężar przy ciosie.
    const footN = [-4.8, 0];
    const footF = [4.3, 0]; // dalej stopa wchodziłaby w pniak
    const hit = wristFor(work, SWING, -FACE, HAM);
    const ready = add(hit, -0.6, -3);
    const readyA = SWING - 12;
    const hipReady = [0.7, -18.5];
    const hipHit = [2.3, -17.5]; // przy ciosie miednica idzie na przednią nogę i w dół

    const base = {
      root: [root, 0],
      hip: hipReady, lean: leanHit - 6, head: 13,
      handN: ready, handNa: readyA,
      ...tong(tongA),
      footN, footF, footNa: 0, footFa: 0,
    };

    const keys = [{ t: 0, ...base }];
    const K = (t, o) => keys.push({ t: r2(t), ...o });

    // Mocne uderzenie: dłoń idzie łukiem przed twarzą w górę, a młot sterczy w przód i w górę, więc ani ramię, ani trzonek
    // nie zasłaniają twarzy na dłużej. Szczyt to ramię ok. 124° od zwisu, dłoń przed czołem, obuch nad głową: pięść
    // pionowo nad głową (177°) z przedramieniem na twarzy i młotem stojącym w pionie czytała się jak przeciąganie.
    // Zamach 0,86 s, cios 0,17 s, odbicie 0,1 s, powrót do gotowości. Między ciosami szczypce obracają robotę o kilka stopni.
    const hipTop = [0.4, -18.8];
    const hip99 = [1.6, -18.2];
    const shHit = shAt(hipHit, leanHit);
    const aTop = ((TOP - 1) * Math.PI) / 180; // dłoń na początku ciosu, tuż za szczytem zamachu
    const [aHit, rHit] = polOf(shHit, hit);
    const lerp = (a, b, f) => a + (b - a) * f;
    const lerp2 = (a, b, f) => [r2(lerp(a[0], b[0], f)), r2(lerp(a[1], b[1], f))];
    // Punkt łuku ciosu w ułamku f, gdy miednica i lean są w hip, lean (bark liczony z tej samej pozy co klucz).
    const arc = (f, hip, lean) => polPt(shAt(hip, lean), lerp(aTop, aHit, f), lerp(RTOP, rHit, f));
    const body = (f) => { // f od 0,36 (klucz 0,99) do 1 (trafienie): miednica i lean liniowo, jak klucze 'linear'
      const g = (f - 0.36) / 0.64;
      return { hip: lerp2(hip99, hipHit, g), lean: r2(lerp(12, leanHit, g)) };
    };
    const arcK = (f) => ({ ...body(f), handN: arc(f, body(f).hip, body(f).lean) });
    // Punkt w połowie łuku między dwoma kluczami zamachu (kąt i promień od barku pozy pośredniej). Klucz 'in' przed nim
    // i 'out' po nim dają ten sam przebieg prędkości co jeden 'inout', a cięciwa nie ścina łuku (łokieć -52, -62, -51).
    const midZ = (pa, pb, hip, lean) => {
      const sh = shAt(hip, lean);
      const a = polOf(sh, pa);
      const b = polOf(sh, pb);
      return polPt(sh, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    };
    const z50 = [8.2, -33.4];
    // Punkt zamachu pod kątem deg od barku pozy hip, lean (w układzie r-root), w odległości r od barku.
    const zA = (deg, hip, lean, r) => polPt(shAt(hip, lean), (deg * Math.PI) / 180, r);
    const z68 = zA(TOP - 4, [-0.4, -18.8], 3, 10.7);
    const z80 = zA(TOP - 1, [-0.4, -18.8], 3, 10.9);
    const strike = (t0, spark) => {
      K(t0 + 0.28, { hip: [0.4, -18.6], lean: 9, head: 12, handN: [8.2, -26.2], handNa: -112, ...tong(tongA + 4), ease: 'inout' });
      K(t0 + 0.5, { hip: [-0.1, -18.8], lean: 6, head: 10, handN: z50, handNa: -150, ease: 'in' });
      K(t0 + 0.59, { hip: [-0.25, -18.8], lean: 4.5, head: 8.5, handN: midZ(z50, z68, [-0.25, -18.8], 4.5), handNa: -168, ease: 'out' });
      K(t0 + 0.68, { hip: [-0.4, -18.8], lean: 3, head: 7, handN: z68, handNa: -178, ease: 'in' });
      K(t0 + 0.74, { handN: midZ(z68, z80, [-0.4, -18.8], 3), handNa: LIFT + 10, ease: 'out' });
      K(t0 + 0.8, { handN: z80, handNa: LIFT + 4, ease: 'inout' });
      K(t0 + 0.86, { handN: zA(TOP, [-0.4, -18.8], 2, RTOP), handNa: LIFT, lean: 2, ease: 'in' }); // ramię zawisa na szczycie
      K(t0 + 0.93, { hip: hipTop, lean: 7, handN: arc(0, hipTop, 7), handNa: -172, ease: 'in' });
      // Klucz w środku pierwszego odcinka: cięciwa szczyt → 0,36 ścinała łuk o 1 u i łokieć zginał się w pół drogi.
      K(t0 + 0.96, { hip: [0.8, -18.6], lean: 8.7, handN: arc(0.18, [0.8, -18.6], 8.7), handNa: -150, ease: 'linear' });
      K(t0 + 0.99, { ...arcK(0.36), head: 12, handNa: -118, ...tong(tongA), ease: 'linear' });
      K(t0 + 1.0, { ...arcK(0.52), handNa: -103, ease: 'linear' });
      K(t0 + 1.01, { ...arcK(0.68), handNa: -88, ease: 'linear' });
      K(t0 + 1.02, { ...arcK(0.84), handNa: -74, ease: 'linear' });
      K(t0 + 1.03, { hip: hipHit, lean: leanHit, head: 13, handN: hit, handNa: SWING, ease: 'linear', show: [spark] });
      K(t0 + 1.13, { hide: [spark], handN: add(hit, -0.3, -2), handNa: SWING - 15, hip: add(hipHit, -0.1, -0.4), lean: leanHit - 1.5, ease: 'out' }); // młot odskakuje
      K(t0 + 1.4, { handN: ready, handNa: readyA, hip: hipReady, lean: leanHit - 6, head: 13, ease: 'inout' });
    };
    strike(0, 'spA');
    strike(1.4, 'spB');
    strike(2.8, 'spC');

    // Ogląda: opuszcza młot przy nodze, pochyla się nad robotą, przekręca kawałek szczypcami.
    K(4.5, { hip: [0.9, -18.4], lean: leanHit - 4, head: 16, handN: [3.2, -18.4], handNa: -24 });
    K(4.95, { lean: leanHit, head: 22, ...tong(tongA + 11) });
    K(5.35, { ...tong(tongA - 11) });
    K(5.65, { ...tong(tongA), lean: leanHit - 4, head: 16 });

    // Przestępuje: ciężar na przednią nogę, tylna robi krótki krok z uniesioną piętą, ciężar wraca.
    K(6.0, { hip: [2.4, -18.2], lean: 8, head: 12 });
    K(6.25, { footN: [-3.4, -1.3], footNa: 26 });
    K(6.5, { footN: [-2.8, 0], footNa: 0 });
    K(6.8, { hip: [1.3, -18.9], lean: 5, ease: 'in' });

    // Ociera czoło wierzchem przedramienia, głowa schyla się do ręki. Dłoń idzie w linii przedramienia (zgięcie do 35°),
    // więc młot sterczy w górę nad głową, zamiast leżeć poziomo przy dłoni wygiętej o 95°.
    // Ręka idzie łukiem przed sobą, a nie cięciwą tuż przy barku: kąt od barku 16° → 123° co ok. 27°, promień maleje
    // równo (11,2 → 9,6). Dwa klucze cięciwy dawały łokieć -28, -78, -69, -83, -67 w 0,4 s.
    const wipe = (deg, r, lean) => polPt(shAt([1.3, -18.9], lean), (deg * Math.PI) / 180, r);
    K(6.9, { handN: wipe(44, 10.4, 5), handNa: -56, ease: 'linear' });
    K(7.0, { handN: wipe(71, 9.75, 5), handNa: -88, ease: 'linear' });
    K(7.1, { handN: wipe(97, 9.6, 6), handNa: -109, lean: 6, head: 16, ease: 'out' });
    K(7.2, { handN: [8.4, -34.4], handNa: -130, head: 20, lean: 7 });
    // Przy samym czole ramię najwyżej 132° od zwisu, dłoń przed czołem, a młot pochylony w przód: dłoń na [4,4; -36,4]
    // dawała 150°, a trzonek stał pionowo nad głową i przecinał jej linię.
    K(7.65, { handN: wipe(132, 8.6, 7), handNa: -142, head: 13 });
    K(7.95, { handN: [8, -33], handNa: -134, head: 14 });

    // Poprawia chwyt: młot opada, dłoń podrzuca go i łapie mocniej, stopa wraca na miejsce.
    // Opuszczanie idzie łukiem wokół barku (klucz pośredni), podrzut to głównie nadgarstek z małym ruchem dłoni, a przy
    // przeniesieniu ciężaru dłoń jedzie z barkiem. Cięciwa, podrzut o 1,4 u i dłoń stojąca przy jadącym barku dawały łokieć
    // -59, -69, -60, -75, -58, -78 w 0,8 s.
    const g15 = [9.6, -25.4];
    const g35 = [6, -20.6];
    const hipG = [1.3, -18.9];
    const p15 = polOf(shAt(hipG, 7), g15);
    const p35 = polOf(shAt(hipG, 13), g35);
    K(8.15, { handN: g15, handNa: -96, ease: 'in' });
    K(8.25, { handN: polPt(shAt(hipG, 10), (p15[0] + p35[0]) / 2, (p15[1] + p35[1]) / 2), handNa: -79, head: 16, lean: 10, ease: 'out' });
    K(8.35, { handN: g35, handNa: -62, head: 18, lean: 13 });
    K(8.55, { handN: [6.15, -21.1], handNa: -34, ease: 'out' });
    K(8.72, { handN: [5.9, -20.4], handNa: -72, ease: 'in' });
    K(8.95, { hip: [2.4, -18.2], handN: [7, -19.9] });
    K(9.15, { footN: [-3.6, -1.2], footNa: 24 });
    K(9.35, { footN, footNa: 0 });
    K(9.55, { hip: hipReady, lean: leanHit - 6, head: 13, handN: ready, handNa: readyA });

    // Lekkie klepnięcia: zamach tylko z łokcia, tułów prawie nie pracuje.
    // Dłoń na szczycie klepnięcia najwyżej 6,4 u od barku: u pomocnika cel jest wyżej, bliżej barku, i łokieć składał się
    // do 139°, na samą granicę.
    const shL = shAt(hipReady, leanHit - 8);
    const pL = polOf(shL, add(hit, -2.8, -6.6));
    const lift = polPt(shL, pL[0], Math.max(6.4, pL[1]));
    const tap = (t0, spark) => {
      K(t0 + 0.3, { handN: lift, handNa: SWING - 52, lean: leanHit - 8, ease: 'inout' });
      K(t0 + 0.42, { handN: hit, handNa: SWING, lean: leanHit - 0.5, hip: add(hipHit, -0.1, -0.1), ease: 'linear', show: [spark] });
      K(t0 + 0.52, { hide: [spark], handN: add(hit, -0.2, -1.3), handNa: SWING - 10, ease: 'out' });
      K(t0 + 0.66, { handN: ready, handNa: readyA, lean: leanHit - 6, hip: hipReady, ease: 'inout' });
    };
    tap(9.55, 'spD');
    tap(10.21, 'spE');
    K(DUR, { ...base });

    return { T, keys, tongRot };
  }

  // Jeden klip na rozmiar: cel w jednostkach postaci zależy od skali silnika.
  const def = (k) => {
    const { T, keys, tongRot } = build(k);
    const sp = (s) => ({ at: T, z: 'propsF', svg: flash(s) });
    return {
      act: 'forge',
      dur: DUR,
      set: 'smith',
      props: {
        hammer: { slot: 'toolN', svg: HAMMER },
        tongs: { slot: 'toolF', svg: TONGS, rot: tongRot },
        spA: sp(0), spB: sp(1), spC: sp(2), spD: sp(4), spE: sp(5),
      },
      keys,
    };
  };

  window.AtRig.clip('forge', { ...def(1.45), selector: '.w.act-forge.hero .rig' });
  window.AtRig.clip('forge-helper', { ...def(1.1), selector: '.w.act-forge.peltast .rig' });
})();
