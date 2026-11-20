'use strict';
// Naparstkowo: chód skrzata (spec §C.2). Klucze liczy generator NapRig.gait (KISRig.gait ze stopą skrzata): stopa na
// ziemi cofa się ze stałą prędkością mapy, więc się nie ślizga. Nogi skrzata mają tylko 11 u, a silnik gna 105,4 px/s,
// dlatego ślizgowi zapobiega długi krok z fazą lotu, a nie częste dreptanie:
//   projektant (.hero) maszeruje sprężyście: krótki podpór, długi lot, tułów w przód, bliższa ręka zamaszyście;
//   pomocnik (.peltast) podskakuje susami: podpór 30% cyklu, miednica nisko na ziemi i wysoko w locie, łokieć zgięty.
// Dalsza dłoń trzyma flagę-szpilkę w chwycie G (spec §D). Peleryna łopocze za miednicą z opóźnieniem 0,1 cyklu,
// a w ruchu odchyla się do tyłu. Tempo pętli rig.css mnoży przez --np-fb (gait: true), więc przy powiększeniu postaci
// na oddalonej mapie stopa dalej stoi w miejscu.
(() => {
  const R = window.NapRig;
  if (!R || !R.gait) return;
  const G = R.gait;
  const B = window.NP_RIG_BONES;

  // Wspólne dla chodu i noszenia (carry.js czyta window.NpLoco; manifest wczytuje walk przed carry).
  // Nadgarstek, przy którym punkt chwytu dłoni (kąt a) trafia w punkt p (układ stóp).
  const wristFor = (p, a) => {
    const [gx, gy] = B.grip;
    const c = Math.cos(G.rad(a));
    const s = Math.sin(G.rad(a));
    return [G.rd(p[0] - (gx * c - gy * s)), G.rd(p[1] - (gx * s + gy * c))];
  };
  // Chwyt flagi G = [4,4; −13,5] (spec §D): grot 1,5 u nad ziemią, ręka prawie prosta, przedramię w przód.
  const FLAG_G = [4.4, -13.5];
  const FLAG_A = -80;
  // Stopy kluczy liczone wprost z mechaniki stopy (G.foot): punkt podeszwy pod kostką to kostka + L·(sin a, cos a)
  // (a > 0: palce w górę). Pomocnik sole() w KISRig.gait.keys odejmuje L·sin a, przez co kostka w przetoczeniu stała
  // 2·L·sin a za daleko w tył i pięta oraz śródstopie ślizgały się w przód (do 2,4 u przy palcach 50°). Do tego
  // skrzat stoi w ¾: stawy biodrowe są 4,2 u od siebie (B.hipN, B.hipF), więc każda stopa idzie pod swoim biodrem;
  // stałe przesunięcie śladu w x nie zmienia prędkości stopy na ziemi. Czasy kluczy bez zaokrąglenia do 1 ms (gait.keys
  // zaokrągla t, a przy 32 kluczach na 0,44 s to ±3% prędkości stopy między kluczami): t = i/n · T dokładnie.
  function plant(keys, c, T) {
    const n = keys.length - 1;
    const L = G.FOOT.ankle;
    const sole = ([x, y, a], dx) => [G.rd(x + L * Math.sin(G.rad(a)) + dx), G.rd(y + L * Math.cos(G.rad(a)))];
    keys.forEach((k, i) => {
      const ph = (i % n) / n;
      if (T) k.t = (i / n) * T;
      const N = G.foot(ph, c);
      const F = G.foot((ph + 0.5) % 1, c);
      k.footN = sole(N, B.hipN[0]);
      k.footNa = G.rd(-N[2]);
      k.footF = sole(F, B.hipF[0]);
      k.footFa = G.rd(-F[2]);
    });
    return keys;
  }
  window.NpLoco = { wristFor, plant, FLAG_G, FLAG_A };

  function march(name, selector, tempo, o) {
    const T = G.rd(G.cycle(o.stride, o.mul, o.k));
    const grip = o.flagG || FLAG_G;
    const handF = wristFor(grip, FLAG_A);
    const c = Object.assign({ steps: 32 }, o);
    const keys = plant(G.keys(Object.assign({}, c, {
      T,
      pose(ph, { hipX, hipY, lean, dbl }) {
        const swing = Math.cos(G.TAU * (ph - 0.53)); // +1: ręka w przodzie, gdy bliższa noga w tyle
        const late = Math.cos(G.TAU * (ph - 0.6)); // przedramię spóźnia się za ramieniem
        const ua = o.armBase + o.armSwing * swing;
        const fa = ua + o.elbow + o.elbowSwing * (0.5 + 0.5 * late);
        const sh = G.shoulder(hipX, hipY, lean);
        const handN = G.hand(sh, ua, fa, B.ua, B.fa);
        // Dłoń: lekko zgięty nadgarstek, wiedzie za przedramieniem (kąt bezwzględny = przedramię + zgięcie).
        const handNa = G.rd(-(fa + o.wrist * (0.5 + 0.5 * late)));
        // Peleryna: wleczona do tyłu (trail) i łopocząca z opóźnieniem 0,1 cyklu; w locie lekko się wydłuża.
        const cape = [G.rd(o.trail - o.flap * Math.cos(G.TAU * 2 * (ph - 0.1))), G.rd(1 + 0.02 * dbl)];
        // Dalsza ręka z flagą: chwyt stały, a miednica pływa, więc dłoń trzyma szpilkę w tym samym punkcie.
        return { handN, handNa, handF, handFa: FLAG_A, cape };
      },
    })), c, T);
    R.clip(name, { act: 'walk', selector, gait: true, dur: T, [tempo]: T, keys });
  }

  // Projektant: krok 19 u (cykl 38 u), 3,8 kroku/s; podpór 38% cyklu, w locie miednica wyżej.
  march('walk', '.w.hero.act-walk .np-rig', 'durHero', {
    stride: 38,
    mul: G.M.factor.hero,
    k: G.K.hero,
    duty: 0.3,
    heelA: 12,
    toeA: 50,
    heelEnd: 0.06,
    heelOff: 0.16,
    lift: 2.4,
    cx: 0.5,
    hipX: 0.5,
    hipY: -10.2,
    bob: -0.3,
    sway: 0.12,
    turn: 0.2,
    tilt: 0.6,
    lean: 7,
    nod: 0.6,
    head: 2,
    headKeep: 0.8,
    armBase: -4,
    armSwing: 34,
    elbow: 22,
    elbowSwing: 18,
    wrist: 14,
    trail: 7,
    flap: 3,
  });

  // Pomocnik: susy, krok 24 u (cykl 48 u), 4,6 kroku/s; podpór 30% cyklu, długi lot, ląduje prawie płasko.
  march('walk-pom', '.w.peltast.act-walk .np-rig', 'durHelper', {
    stride: 48,
    mul: G.M.factor.helper,
    k: G.K.helper,
    duty: 0.22,
    heelA: 6,
    toeA: 52,
    heelEnd: 0.04,
    heelOff: 0.11,
    lift: 3.6,
    cx: 0.75,
    hipX: 0.6,
    hipY: -9.9,
    bob: -0.55,
    sway: 0.1,
    turn: 0.2,
    tilt: 0.5,
    lean: 10,
    nod: 1.0,
    head: 2,
    headKeep: 0.85,
    armBase: -6,
    armSwing: 30,
    elbow: 70,
    elbowSwing: 12,
    wrist: 10,
    trail: 10,
    flap: 4,
  });
})();
