'use strict';
// Naparstkowo: noszenie (spec §C.3). Silnik zwalnia niosącego do 0,7 tempa (KISMotion.factor.carry, także pomocnika),
// a ładunek podstawia do jedynego slotu <g class="tool np-load"> w kości cargo (przed piersią, [5,6; −3,2] od pasa):
//   paczka (Przystań Paczek: toolKey parcel) — bliższa ręka obejmuje ją od spodu przy piersi, tułów odchylony do tyłu,
//     miednica nisko, krok krótki z długim podporem; paczka spóźnia się za tułowiem i podskakuje na każdym kroku
//     (kanał cargo), a dłoń jedzie razem z nią, więc ani na chwilę nie traci kontaktu;
//     wariant v1/v3: paczka wyżej, broda na wieczku, tułów odchylony mocniej, kroczki drobniejsze;
//   guzik (Pasmanteria: toolKey button, sam znacznik np-load-button) — skrzat toczy przed sobą wielki drewniany guzik
//     jak koło: guzik stoi na ziemi, obraca się bez poślizgu, a bliższa dłoń pcha go płasko w tylną górną ćwiartkę.
// Dalsza dłoń trzyma flagę-szpilkę w chwycie G (wspólne z walk.js: window.NpLoco). Klucze liczy NapRig.gait, stopy
// przelicza NpLoco.plant (podeszwa pod kostką, ślad pod własnym biodrem), więc stopa w podporze stoi na ziemi.
(() => {
  const R = window.NapRig;
  // rekwizyt malowany jak część (NapRig.paintProp; bez malunku wektor)
  const PP = (n, svg) => (window.NapRig?.paintProp || ((m, s) => (c) => (typeof s === 'function' ? s(c) : s)))(n, svg);
  const L = window.NpLoco;
  if (!R || !R.gait || !L) return;
  const G = R.gait;
  const B = window.NP_RIG_BONES;
  const D = window.NpDraw;
  const RAD = Math.PI / 180;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const CARGO = [5.6, -3.2]; // slot ładunku względem pasa (skeleton.js, kość cargo)
  const FLAG_W = L.wristFor(L.FLAG_G, L.FLAG_A);
  const FAC = G.M.factor.carry;
  // Podwójny podpór: 1 przy obu stopach na ziemi, −1 w środku podporu (jak w KISRig.gait.keys).
  const dblAt = (ph, duty) => Math.cos(2 * G.TAU * (ph - (duty - 0.5) / 2));

  // ---------- paczka ----------
  // o: stride, k (skala postaci), gait (parametry generatora), lift (podniesienie paczki w układzie tułowia), cargoA
  // (przechył paczki), hold (punkt chwytu w układzie paczki: spód, bliżej przedniej krawędzi), handA (kąt dłoni względem
  // paczki), bounce i lag (podskok paczki i spóźnienie w cyklu), head (stały kąt głowy).
  function parcel(name, selector, o) {
    const T = G.rd(G.cycle(o.stride, FAC, o.k));
    const c = Object.assign({ steps: 32, T, stride: o.stride }, o.gait);
    const keys = L.plant(G.keys(Object.assign({}, c, {
      pose(ph, { hipX, hipY, lean }) {
        const hipa = G.rd((c.tilt || 0) * dblAt(ph, c.duty));
        const ta = hipa + lean; // kąt tułowia w świecie
        // Paczka ma bezwładność: podskakuje z tułowiem, ale spóźniona o lag cyklu i mocniej (luz w objęciu).
        const late = dblAt(ph - o.lag, c.duty);
        const cargo = [o.fwd, G.rd(o.lift + o.bounce * late), G.rd(o.cargoA + 1.2 * late)];
        // Dłoń pod spodem paczki, w układzie paczki (obrócony o tułów i przechył paczki).
        const waist = add([hipX, hipY], rotv(B.torsoAt, hipa));
        const box = add(waist, rotv(add(CARGO, [cargo[0], cargo[1]]), ta));
        const grip = add(box, rotv(o.hold, ta + cargo[2]));
        const handNa = G.rd(o.handA + ta + cargo[2]);
        return {
          cargo,
          handN: L.wristFor(grip, handNa),
          handNa,
          elbowN: -1,
          handF: FLAG_W,
          handFa: L.FLAG_A,
          // Peleryna pod ciężarem wisi spokojniej, kołysze się z krokiem.
          cape: [G.rd(2 - 1.5 * Math.cos(G.TAU * 2 * (ph - 0.12))), 1],
          ...(o.head != null ? { head: o.head } : {}),
        };
      },
    })), c, T);
    R.clip(name, { act: 'carry', selector, gait: true, dur: T, keys });
  }

  // Wspólny chód z paczką: długi podpór, nogi ugięte pod ciężarem (miednica 1,3 u niżej niż w staniu).
  const heavy = {
    duty: 0.58, heelA: 12, toeA: 55, heelEnd: 0.08, heelOff: 0.3, lift: 1.6, cx: 0, hipX: 0.3, hipY: -9.7,
    bob: 0.3, sway: 0.14, turn: 0.2, tilt: 0.7, lean: -4, nod: 0.7, head: 3, headKeep: 0.6,
  };
  const hug = { fwd: 2.9, lift: 0.9, cargoA: -2, hold: [-2.2, 4.2], handA: -88, bounce: 0.35, lag: 0.04 };
  // Wariant: paczka podniesiona pod brodę (głowa nad wieczkiem), tułów odchylony mocniej.
  const chin = { fwd: 2.3, lift: -2.0, cargoA: 3, hold: [-2.0, 4.2], handA: -84, bounce: 0.45, lag: 0.05, head: -4 };
  const heavyP = Object.assign({}, heavy, { duty: 0.5, hipY: -9.4, bob: 0.3 });

  parcel('carry', '.w.hero.act-carry .np-rig', { stride: 24, k: G.K.hero, gait: heavy, ...hug });
  parcel('carry-pom', '.w.peltast.act-carry .np-rig', { stride: 28, k: G.K.helper, gait: heavyP, ...hug });
  // Warianty z ziarna: data-v siedzi na korzeniu lalki (KISRig.render), nie na .w.
  const odd = ':is([data-v="1"], [data-v="3"])';
  parcel('carry-chin', `.w.hero.act-carry .np-rig${odd}`, { stride: 22, k: G.K.hero, gait: { ...heavy, lean: -7, nod: 0.9, bob: 0.36, duty: 0.6 }, ...chin });
  parcel('carry-chin-pom', `.w.peltast.act-carry .np-rig${odd}`, { stride: 26, k: G.K.helper, gait: { ...heavyP, lean: -7, nod: 0.9, bob: 0.36 }, ...chin });

  // ---------- guzik ----------
  // Wielki drewniany guzik toczy się przed skrzatem. Na jeden cykl kroku przypada pół obrotu (180°), a cztery dziurki
  // i krzyżyk nici są symetryczne o 180°, więc pętla się domyka: promień r = stride / π (dla stride 24: 7,64 u).
  // Tarcza (obrys, drewno, światło z prawej) stoi, obraca się tylko lico z dziurkami i nicią.
  const STRIDE_B = 24;
  const RB = G.rd(STRIDE_B / Math.PI);
  const BX = 16.4; // środek guzika przed stopami: tył tarczy 8,8 u przed stopą, dłoń sięga go prawie prostą ręką
  const PUSH = 45; // punkt pchania: 45° od wierzchołka w tył
  const buttonDisc = () => {
    const r = RB;
    return `${D.olP(D.ell([[0, 0, r]]))}<circle r="${r}" fill="#94613d" stroke="#4a2f1c" stroke-width=".55"/>`
      + `<circle r="${G.rd(r - 0.35)}"${D.OV}/>`
      + `<circle r="${G.rd(r * 0.86)}" fill="none" stroke="#b98257" stroke-width="${G.rd(r * 0.07)}"/>`
      + `<path d="M${G.rd(-r * 0.62)},${G.rd(-r * 0.62)} A${r} ${r} 0 0 1 ${G.rd(r * 0.62)},${G.rd(-r * 0.62)}" fill="none" stroke="#c99a6e" stroke-width=".5" stroke-opacity=".55"/>`;
  };
  // Lico: wgłębienie, cztery dziurki, nić na krzyż, dwa słoje drewna (wszystko symetryczne o 180°).
  const buttonFace = () => {
    const r = RB;
    const h = r * 0.2;
    const k = r * 0.11;
    const holes = [[-h, -h], [h, -h], [-h, h], [h, h]];
    return `<circle r="${G.rd(r * 0.62)}" fill="#7f5232" stroke="#5c3a22" stroke-width=".3"/>`
      + `<path d="M${G.rd(-r * 0.5)},${G.rd(-r * 0.15)} Q0,${G.rd(-r * 0.32)} ${G.rd(r * 0.5)},${G.rd(-r * 0.15)} M${G.rd(r * 0.5)},${G.rd(r * 0.15)} Q0,${G.rd(r * 0.32)} ${G.rd(-r * 0.5)},${G.rd(r * 0.15)}" fill="none" stroke="#6a4227" stroke-width=".28" stroke-opacity=".7"/>`
      + `<path d="${D.ell(holes.map(([x, y]) => [x, y, k]))}" fill="#2e1c10"/>`
      + `<path d="M${G.rd(-h)},${G.rd(-h)} L${G.rd(h)},${G.rd(h)} M${G.rd(h)},${G.rd(-h)} L${G.rd(-h)},${G.rd(h)}" stroke="#f3e6c8" stroke-width="${G.rd(k * 0.6)}" stroke-linecap="round"/>`;
  };

  function button(name, selector, k) {
    const T = G.rd(G.cycle(STRIDE_B, FAC, k));
    const c = Object.assign({ steps: 32, T, stride: STRIDE_B }, heavy, { duty: 0.55, hipY: -9.7, cx: 0, lean: 12, nod: 0.5, tilt: 0.5, head: 4, headKeep: 0.55 });
    const center = [BX, -RB];
    const nrm = [-Math.sin(PUSH * RAD), -Math.cos(PUSH * RAD)]; // normalna w punkcie pchania (w tył i w górę)
    const keys = L.plant(G.keys(Object.assign({}, c, {
      pose(ph, { lean }) {
        // Dłoń płasko na obwodzie (środek dłoni 0,75 u nad drewnem), palce wzdłuż stycznej w przód i w górę; przy
        // każdym kroku pchnięcie: dłoń dociska 0,25 u mocniej, gdy tułów pochyla się w przód.
        const press = 0.75 - 0.25 * Math.max(0, Math.cos(G.TAU * 2 * (ph - 0.08)));
        const grip = add(center, [nrm[0] * (RB + press), nrm[1] * (RB + press)]);
        const handNa = -(180 - PUSH) + 0.4 * (lean - c.lean);
        return {
          handN: L.wristFor(grip, handNa),
          handNa: G.rd(handNa),
          elbowN: -1,
          handF: FLAG_W,
          handFa: L.FLAG_A,
          cape: [G.rd(4 - 1.5 * Math.cos(G.TAU * 2 * (ph - 0.12))), 1],
        };
      },
    })), c, T);
    // Toczenie bez poślizgu: pół obrotu na cykl, liniowo (rekwizyt na zegarze klipu).
    const anim = { '0%': 'rotate(0deg)', '100%': 'rotate(180deg)' };
    R.clip(name, {
      act: 'carry',
      selector,
      gait: true,
      dur: T,
      props: {
        disc: { z: 'propsF', at: center, svg: ((p) => (c) => `<ellipse cx="0" cy="${G.rd(RB - 0.1)}" rx="${G.rd(RB * 0.9)}" ry="1.3" fill="rgba(58,36,30,.3)"/>${p(c)}`)(PP('ca-disc', buttonDisc())) },
        face: { z: 'propsF', at: center, svg: PP('ca-face', buttonFace()), anim },
      },
      keys,
    });
  }
  // :has() z dwiema klasami: swoistość wyższa niż wariantów paczki, więc z guzikiem zawsze gra toczenie.
  button('carry-button', '.w.hero.act-carry:has(.np-load .np-load-button) .np-rig', G.K.hero);
  button('carry-button-pom', '.w.peltast.act-carry:has(.np-load .np-load-button) .np-rig', G.K.helper);
})();
