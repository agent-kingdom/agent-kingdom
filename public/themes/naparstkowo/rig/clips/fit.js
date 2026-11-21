'use strict';
// Naparstkowo, lalka: przymiarka w parze w Przymierzalni (act-drill, stanowiska fit-a i fit-b naprzeciw siebie, spec §C.6).
// Gdy oba stanowiska są zajęte, rdzeń (cfg.pairs w rig.js) daje obu skrzatom data-paired i startuje ich klipy (sync)
// w tej samej chwili. Jeden trzyma uniesioną lnianą próbkę między nimi, drugi wpina w nią szpilki z puszeczki: celuje,
// wpina (próbka drga), cofa się dwoma krokami i ocenia z przekrzywioną głową, wraca, wpina ostatnią w róg, który podaje
// trzymający (kiwnięcie), i pokazuje „gotowe” uniesioną dłonią. Potem przejmuje próbkę oburącz i obraca ją na drugą
// stronę (szpilki zostają po spodniej stronie), a role się zamieniają: dwie ścieżki po 10 s, fit-a zaczyna od trzymania.
// Samotny skrzat na stanowisku pary (bez data-paired) gra drill-solo (clips/drill.js).
//
// Odległość: stanowiska (4,53; 5,47) i (5,19; 4,81) różnią się o (+0,66; −0,66) pola, czyli 42,24 px w poziomie i 0
// w pionie. Każdy jest rysowany twarzą do +x we własnym układzie (fit-b ma face −1), więc środek M = [21,12; −26] px leży
// u obu w tym samym miejscu mapy, a próbka jest symetryczna (obrót przy przekazaniu jej nie zmienia). Wszystkie punkty są
// w px mapy i dzielone przez k postaci, więc para bohater + pomocnik też trafia w te same miejsca.
// Próbka nie ma barwy drużyny (barwa drużyny tylko na pelerynie, naramienniku, fladze, naparstku rich i żaglu, spec §B.1):
// przy parze z dwóch drużyn kolor zmieniałby się przy przekazaniu.
(() => {
  const NR = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  if (!NR || typeof NR.clip !== 'function' || !B || !D) return;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const add = (a, b) => [r2(a[0] + b[0]), r2(a[1] + b[1])];
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const wristFor = (T, a, loc) => {
    const q = rotv([B.grip[0] + loc[0], B.grip[1] + loc[1]], a);
    return [r2(T[0] - q[0]), r2(T[1] - q[1])];
  };
  const shAt = (hip, lean, side = 'N') => {
    const q = rotv(B[`shoulder${side}`], lean);
    return [hip[0] + B.torsoAt[0] + q[0], hip[1] + B.torsoAt[1] + q[1]];
  };

  const HALF = 10;
  const DUR = 2 * HALF;
  const M_PX = [21.12, -26];
  const CW = 9; // próbka 9 × 12 px
  const CH = 12;
  // Chwyty trzymającego (px, własny układ): bliższa dłoń w górnym rogu od swojej strony, dalsza niżej na tej samej krawędzi.
  const GRIP_N = [M_PX[0] - CW / 2 + 0.5, M_PX[1] - CH / 2 + 0.6];
  const GRIP_F = [M_PX[0] - CW / 2 + 0.6, M_PX[1] + 1.8];
  // Punkty wpięć (px, układ wpinającego: jego strona próbki), ostatni w podany róg.
  const PINS_PX = [[M_PX[0] - 2.6, M_PX[1] - 3.2], [M_PX[0] - 2.9, M_PX[1] + 0.2], [M_PX[0] - 2.4, M_PX[1] + 3.4], [M_PX[0] - 3.3, M_PX[1] - 5.0]];
  const PIN_LEN = 4.0;
  const HEADS = ['#f48270', '#c3549d', '#7f549e', '#d1a031'];

  // ---------- rysunki ----------
  // Lniana próbka (px mapy, środek w 0,0): ząbkowany dół, koralowa fastryga, drobny wzór gałązek w szałwii; bez barwy drużyny.
  const CLOTH = (() => {
    const w = CW / 2;
    const h = CH / 2;
    const d = `M${-w},${-h} L${w},${-h} L${D.L(D.pinked([w, -h], [w, h], 1.4, -0.6))} L${D.L(D.pinked([w, h], [-w, h], 1.5, -0.8))} L${D.L(D.pinked([-w, h], [-w, -h], 1.4, -0.6))} Z`;
    let sprig = '';
    for (const [x, y] of [[-2.4, -3.2], [1.8, -2.4], [-1.2, 0.6], [2.6, 1.4], [-2.6, 3.4], [0.8, 3.8]]) sprig += `M${x},${y} q.5,-.8 1.1,-.9 M${r2(x + 0.5)},${r2(y - 0.45)} q-.4,-.5 -.1,-1`;
    return `${D.olP(d)}<path d="${d}" fill="#efe3c8" stroke="#8a6a4f" stroke-width=".4" stroke-linejoin="round"/><path d="${d}" class="nsh" fill="url(#n-sh)" fill-opacity=".5"/>`
      + `<path d="${sprig}" fill="none" stroke="#8fa07a" stroke-width=".32" stroke-linecap="round"/>`
      + `<rect x="${-w + 0.8}" y="${-h + 0.8}" width="${CW - 1.6}" height="${CH - 2.2}" fill="none" stroke="#e8705a" stroke-width=".3" stroke-dasharray=".9 .7"/>`;
  })();
  // Szpilka w dłoni: główka w chwycie, ostrze w +y, grot 4 u od chwytu.
  const PIN = (c) => `<path d="M-.12,.35 L.12,.35 L.05,${PIN_LEN - 0.5} L0,${PIN_LEN} L-.05,${PIN_LEN - 0.5} Z" fill="#9a9d9f" stroke="#55585b" stroke-width=".08"/>`
    + `<circle cy=".1" r=".62" fill="${c}" stroke="${D.shade(c, -0.45)}" stroke-width=".18"/><circle cx="-.2" cy="-.1" r=".2" fill="#fff" fill-opacity=".7"/>`;
  // Szpilka wbita w próbkę (px mapy): przeszyta ściegiem — widać główkę i krótki odcinek ostrza wychodzący z tkaniny.
  const PIN_IN = (c, k) => `<g transform="scale(${r3(1 / k)})"><path d="M-2.6,0 L1.8,0" stroke="#9a9d9f" stroke-width=".32" stroke-dasharray="1.6 1.1 3"/>`
    + `<circle cx="-2.7" r=".9" fill="${c}" stroke="${D.shade(c, -0.45)}" stroke-width=".26"/><circle cx="-3" cy="-.3" r=".3" fill="#fff" fill-opacity=".7"/></g>`;
  const TIN = `<g transform="translate(.2,.4)">${D.olP('M-1.5,-1.3 L1.5,-1.3 L1.5,1.3 L-1.5,1.3 Z')}`
    + '<path d="M-1.5,-1.3 L1.5,-1.3 L1.5,1.3 L-1.5,1.3 Z" fill="#c99a45" stroke="#6b4a1e" stroke-width=".26"/><path d="M-1.5,-.95 L1.5,-.95" stroke="#f0cd86" stroke-width=".3"/>'
    + '<path d="M-.9,-1.3 L-1.1,-2.6 M-.1,-1.3 L.1,-2.8 M.7,-1.3 L.9,-2.5" stroke="#9a9d9f" stroke-width=".14"/>'
    + '<circle cx="-1.1" cy="-2.7" r=".42" fill="#f48270"/><circle cx=".1" cy="-2.9" r=".42" fill="#7f549e"/><circle cx=".9" cy="-2.6" r=".42" fill="#c3549d"/></g>';

  function tracks(k, helper) {
    const root = helper ? 6.3 : 3.8; // wysunięcie ku partnerowi: ręce sięgają próbki (pomocnik jak POM w spar Aten)
    const U = (p) => [r2(p[0] / k - root), r2(p[1] / k)]; // px → układ root
    const HIP = helper ? [0.4, -10.85] : [0.5, -10.85];
    const LEAN = 6;
    const footN = helper ? [2.8, 0] : [3.0, 0];
    const footF = helper ? [-2.3, 0] : [-2.5, 0];
    const tinAt = helper ? [5.6, -13.9] : [5.9, -14.0];
    const ANG_N = -150;
    const ANG_F = -100;
    const hold = { handN: wristFor(U(GRIP_N), ANG_N, [0, 0]), handNa: ANG_N, handF: wristFor(U(GRIP_F), ANG_F, [0, 0]), handFa: ANG_F };
    const rest = { handN: [5.6, -12.9], handNa: -20, handF: tinAt, handFa: -30 };
    const body = { hip: HIP, lean: LEAN };
    // kąt szpilki przy każdym wpięciu: skośnie w przód i w górę (próbka wisi na wysokości barku, tuż przed skrzatem),
    // niżej położone punkty bardziej poziomo
    const PAS = helper ? [-140, -128, -116, -146] : [-148, -128, -108, -150];
    const pinW = (i, back = 0) => ({ handN: wristFor(U(PINS_PX[i]), PAS[i], [0, PIN_LEN + back]), handNa: PAS[i] });
    const takeW = { handN: add(tinAt, [0.7, -3.1]), handNa: -20 };

    // Trzymający (0–10): próbka uniesiona, lekkie poprawki, odchyla się i ogląda, podaje róg (kiwnięcie), oddaje.
    const holder = [
      { t: 0, ...body, head: 10, ...hold },
      { t: 0.6, head: 14 },
      { t: 1.25, lean: LEAN + 1, head: 16 },
      { t: 1.6, lean: LEAN, head: 12 },
      { t: 2.0, handN: add(hold.handN, [0, -0.5]) }, // unosi brzeg
      { t: 2.45, handN: hold.handN, head: 14 },
      { t: 3.2, handN: add(hold.handN, [0.2, -0.6]), head: 10 },
      { t: 3.65, handN: hold.handN },
      { t: 4.2, lean: 1, head: 2, hip: add(HIP, [-0.3, -0.05]) }, // odchyla się, ogląda z daleka
      { t: 5.2, head: -4 },
      { t: 5.9, lean: LEAN, head: 12, hip: HIP },
      { t: 6.6, handN: add(hold.handN, [0.5, -0.2]), handNa: ANG_N + 10, head: 16 }, // podaje róg
      { t: 7.2, head: 24 }, // kiwnięcie
      { t: 7.5, head: 12 },
      { t: 8.3, handN: hold.handN, handNa: ANG_N, head: 10 },
      { t: 9.2, head: 14 },
      { t: 9.6, ...hold }, // partner chwyta, puszcza
      { t: 9.9, ...rest, head: 6 },
    ];
    // Wpinający (0–10): szpilka z puszeczki, trzy wpięcia, krok w tył i ocena, powrót, ostatnie wpięcie w róg, „gotowe”,
    // przejmuje próbkę oburącz.
    // Wpinający (0–10): oddał próbkę, więc odstępuje krok (SB) — z miejsca trzymającego długa szpilka wchodziłaby mu
    // w bark; szpilka z puszeczki, trzy wpięcia, jeszcze dwa kroki w tył i ocena, powrót, ostatnie wpięcie w róg,
    // „gotowe” uniesioną dłonią, podchodzi i przejmuje próbkę oburącz.
    const SB = helper ? 0.8 : 1.6;
    const BK = 2.2;
    const at = (dx) => ({
      hip: add(HIP, [dx, 0]), footN: add(footN, [dx, 0]), footF: add(footF, [dx, 0]), footNa: 0, footFa: 0,
      handF: add(tinAt, [dx, 0]), handFa: -30,
    });
    const restAt = (dx) => ({ handN: add(rest.handN, [dx, 0]), handNa: -20 });
    const takeAt = (dx) => ({ handN: add(takeW.handN, [dx, 0]), handNa: -20 });
    const sh0 = shAt(add(HIP, [-SB, 0]), LEAN);
    const arc = (deg, r) => [r2(sh0[0] + r * Math.sin(deg * RAD)), r2(sh0[1] + r * Math.cos(deg * RAD))];
    const pinner = [
      { t: 0, ...body, head: 8, ...rest, footN, footF, footNa: 0, footFa: 0, handF: tinAt },
      // krok w tył: tylna stopa, potem przednia
      { t: 0.18, hip: add(HIP, [-SB * 0.5, 0.25]), footF: add(footF, [-SB * 0.6, -0.8]), footFa: 16, handF: add(tinAt, [-SB * 0.5, 0]), handN: add(rest.handN, [-SB * 0.5, 0]) },
      { t: 0.34, footF: add(footF, [-SB, 0]), footFa: 0, footN: add(footN, [-SB * 0.6, -0.8]), footNa: -8 },
      { t: 0.5, ...at(-SB), ...restAt(-SB), head: 10 },
      { t: 0.75, ...takeAt(-SB), head: 18, lean: LEAN + 3 },
      { t: 0.85, show: ['held'], lean: LEAN },
      { t: 1.05, ...pinW(0, 1.4), head: 12 },
      { t: 1.18, ...pinW(0, 2.0) },
      { t: 1.3, ...pinW(0), ease: 'out', show: ['in0'], hide: ['held'] },
      { t: 1.6, ...takeAt(-SB), head: 16, ease: 'inout' },
      { t: 1.7, show: ['held'] },
      { t: 2.0, ...pinW(1, 1.8), head: 12 },
      { t: 2.3, ...pinW(1), ease: 'out', show: ['in1'], hide: ['held'] },
      { t: 2.65, ...takeAt(-SB), head: 16 },
      { t: 2.75, show: ['held'] },
      { t: 3.2, ...pinW(2, 1.8), head: 14 },
      { t: 3.5, ...pinW(2), ease: 'out', show: ['in2'], hide: ['held'] },
      // jeszcze dwa drobne kroki w tył (tylna stopa pierwsza), ocenia z przekrzywioną głową
      { t: 3.85, ...at(-SB), ...restAt(-SB), head: 8 },
      { t: 4.1, hip: add(HIP, [-SB - BK * 0.5, 0.2]), footF: add(footF, [-SB - BK * 0.6, -0.8]), footFa: 16, ...restAt(-SB - BK * 0.5), handF: add(tinAt, [-SB - BK * 0.5, 0]) },
      { t: 4.28, footF: add(footF, [-SB - BK, 0]), footFa: 0 },
      { t: 4.46, hip: add(HIP, [-SB - BK, 0.1]), footN: add(footN, [-SB - BK * 0.6, -0.8]), footNa: -8, lean: 1, ...restAt(-SB - BK), handF: add(tinAt, [-SB - BK, 0]) },
      { t: 4.64, footN: add(footN, [-SB - BK, 0]), footNa: 0, head: 14, lean: -2, hip: add(HIP, [-SB - BK, 0]) },
      { t: 5.0, head: -8 },
      { t: 5.45, head: 6 },
      // wraca (przednia stopa pierwsza)
      { t: 5.7, hip: add(HIP, [-SB - BK * 0.4, 0.2]), lean: LEAN - 2, footN: add(footN, [-SB - BK * 0.3, -0.8]), footNa: -10, ...restAt(-SB - BK * 0.4), handF: add(tinAt, [-SB - BK * 0.4, 0]) },
      { t: 5.88, footN: add(footN, [-SB, 0]), footNa: 0, footF: add(footF, [-SB - BK * 0.5, -0.7]), footFa: 14 },
      { t: 6.06, ...at(-SB), ...restAt(-SB), lean: LEAN, head: 10 },
      { t: 6.5, ...takeAt(-SB), head: 16 },
      { t: 6.6, show: ['held'], ease: 'in' },
      { t: 6.9, handN: arc(100, 5.6), handNa: -80, ease: 'out' }, // łukiem przed sobą, nie przez bark
      { t: 7.3, ...pinW(3, 1.8), head: 18 }, // czeka na róg, kiwa
      { t: 7.75, ...pinW(3, 2.2), head: 12 },
      { t: 8.0, ...pinW(3), ease: 'out', show: ['in3'], hide: ['held'] },
      { t: 8.35, handN: arc(150, 6.3), handNa: -178, head: 2, ease: 'out' }, // „gotowe”: dłoń w górę
      { t: 8.7, handN: arc(144, 6.1), handNa: -170 },
      // podchodzi (przednia stopa, tylna dostawia) i przejmuje próbkę oburącz
      { t: 8.9, hip: add(HIP, [-SB * 0.5, 0.25]), footN: add(footN, [-SB * 0.4, -0.8]), footNa: -10, handN: arc(110, 5.4), handNa: -120 },
      { t: 9.06, footN, footNa: 0, footF: add(footF, [-SB * 0.5, -0.7]), footFa: 14 },
      { t: 9.22, ...body, footF, footFa: 0, ...hold, head: 12 },
      { t: 9.9, ...hold, head: 10 },
    ];
    const contacts = { pins: PINS_PX.map((p) => [r2(p[0] / k), r2(p[1] / k)]), grips: [GRIP_N, GRIP_F].map((p) => [r2(p[0] / k), r2(p[1] / k)]) };
    return { holder, pinner, root, footN, footF, contacts };
  }

  // Ścieżka figury: pierwsza połowa i druga połowa przesunięta o HALF; koniec = początek.
  function clip(k, helper, holdsFirst) {
    const { holder, pinner, root, footN, footF, contacts } = tracks(k, helper);
    const a = holdsFirst ? holder : pinner;
    const b = holdsFirst ? pinner : holder;
    // Przy przejściu między połowami silnik bierze klucz z t = 10 drugiej ścieżki — pierwsza kończy się na 9,9.
    const keys = [...a.map((q) => ({ ...q })), ...b.map((q) => ({ ...q, t: r2(q.t + HALF) }))];
    keys[0] = { ...keys[0], footN, footF, footNa: 0, footFa: 0, root: [root, 0] };
    keys.push({ ...keys[0], t: DUR, root: undefined });
    delete keys[keys.length - 1].root;
    // Rekwizyty: próbka (w swojej połowie trzymania i przy przejęciu), szpilki (wpięte w połowie wpinania, schowane przy
    // obrocie próbki), szpilka w dłoni, puszeczka w dalszej dłoni.
    const hold0 = holdsFirst ? 0 : HALF;
    const pin0 = holdsFirst ? HALF : 0;
    const M = [r2(M_PX[0] / k), r2(M_PX[1] / k)];
    const sc = (x) => `scale(${r3(x / k)},${r3(1 / k)})`;
    const pc = (t) => `${r3((t / DUR) * 100)}%`;
    // Obrót przy przejęciu (skalaX 1 → 0 u oddającego, 0 → 1 u przejmującego) i drgnięcia przy wpięciach partnera.
    const anim = {};
    anim['0%'] = sc(1);
    const jolt = (t) => {
      anim[pc(t)] = `${sc(1)} skewY(0deg)`;
      anim[pc(t + 0.06)] = `${sc(1)} skewY(4deg)`;
      anim[pc(t + 0.3)] = `${sc(1)} skewY(-1.2deg)`;
      anim[pc(t + 0.5)] = `${sc(1)} skewY(0deg)`;
    };
    for (const t of [1.3, 2.3, 3.5, 8.0]) jolt(hold0 + t);
    if (hold0 === 0) {
      anim[pc(9.65)] = sc(1);
      anim[pc(9.85)] = sc(0.02);
      anim[pc(19.85)] = sc(0.02);
      anim['100%'] = sc(1);
    } else {
      anim[pc(9.85)] = sc(0.02);
      anim[pc(10.05)] = sc(1);
      anim[pc(19.65)] = sc(1);
      anim[pc(19.85)] = sc(0.02);
      anim['100%'] = sc(0.02);
    }
    const ordered = Object.fromEntries(Object.entries(anim).sort((x, y) => parseFloat(x[0]) - parseFloat(y[0])));
    keys.find((q) => q.t === 0).show = [...(keys[0].show || []), ...(hold0 === 0 ? ['cloth'] : [])];
    const setVis = (t, o) => {
      let q = keys.find((x) => Math.abs(x.t - t) < 0.001);
      if (!q) { q = { t: r2(t) }; keys.push(q); }
      for (const f of ['show', 'hide']) if (o[f]) q[f] = [...(q[f] || []), ...o[f]];
    };
    if (hold0 === 0) {
      setVis(9.85, { hide: ['cloth'] });
      setVis(19.85, { show: ['cloth'], hide: ['in0', 'in1', 'in2', 'in3'] });
    } else {
      setVis(9.85, { show: ['cloth'], hide: ['in0', 'in1', 'in2', 'in3'] });
      setVis(19.85, { hide: ['cloth'] });
    }
    keys.sort((x, y) => x.t - y.t);
    const props = {
      cloth: { z: 'propsF', at: M, anim: ordered, svg: PP('fit-cloth', CLOTH) },
      held: { slot: 'toolN', front: true, svg: PIN(HEADS[0]) },
      tin: { slot: 'toolF', front: true, svg: PP('pin-tin', TIN) },
    };
    contacts.pins.forEach((p, i) => { props[`in${i}`] = { z: 'propsF', at: p, svg: PIN_IN(HEADS[i], k) }; });
    // Pola testowe (silnik je pomija): grot szpilki w punkcie wpięcia, chwyty trzymającego na krawędzi próbki.
    const pinT = [1.3, 2.3, 3.5, 8.0];
    const checks = [
      ...pinT.map((t, i) => ({ id: `grot ${i}`, t: r2(pin0 + t), side: 'N', local: [0, PIN_LEN], at: contacts.pins[i] })),
      ...[0.5, 5.0, 9.0].flatMap((t) => [
        { id: 'chwyt N', t: r2(hold0 + t), side: 'N', local: [0, 0], at: contacts.grips[0] },
        { id: 'chwyt F', t: r2(hold0 + t), side: 'F', local: [0, 0], at: contacts.grips[1] },
      ]),
    ];
    return { act: 'drill', dur: DUR, sync: true, set: 'tape', props, keys, checks };
  }

  for (const [role, first] of [['fit-a', true], ['fit-b', false]]) {
    NR.clip(role, { ...clip(1.45, false, first), selector: `.w.hero.act-drill[data-role="${role}"][data-paired] .np-rig` });
    NR.clip(`${role}-pom`, { ...clip(1.1, true, first), selector: `.w.peltast.act-drill[data-role="${role}"][data-paired] .np-rig` });
  }
})();
