'use strict';
// Naparstkowo: stanie dla każdej czynności bez własnego klipu (act: '*', spec §C.1; też karta „stand” w legendzie).
// 10,4 s: ciężar przechodzi na bliższą nogę i skrzat się rozgląda, bliższa dłoń poprawia rant naparstka (stuk na 3,1 s:
// naparstek siada 0,3 u niżej i wraca), wspięcie na palce, dalsza stopa cofa się na śródstopie i staje płasko, na koniec
// spojrzenie w górę na lampkę i stopa wraca na miejsce. Dalsza dłoń cały czas na pasku. Stopy na ziemi stoją w punkcie
// (poza krokiem), a stopa na palcach opiera się śródstopiem: cel podeszwy policzony z obrotu wokół śródstopia.
// Kąty: głowa dodatnia = broda w dół (zgodnie ze wskazówkami), stopa dodatnia = palce w dół (pięta w górę).
(() => {
  const R = window.NapRig;
  if (!R) return;
  const B = window.NP_RIG_BONES;
  const RAD = Math.PI / 180;
  const rd = (v) => Math.round(v * 1000) / 1000;
  const L = B.ankle;
  // Stopa uniesiona na śródstopiu o kąt a (palce w dół), śródstopie na ziemi w x: cel podeszwy (punkt pod kostką).
  const onBall = (ballX, a) => {
    const c = Math.cos(a * RAD);
    const s = Math.sin(a * RAD);
    const ank = [ballX - B.foot.ball * c + L * s, -B.foot.ball * s - L * c];
    return [rd(ank[0] - L * s), rd(ank[1] + L * c)];
  };
  // Nadgarstek, przy którym środek dłoni (grip) trafia w punkt p przy kącie dłoni a.
  const wrist = (p, a) => {
    const [gx, gy] = B.grip;
    return [rd(p[0] - (gx * Math.cos(a * RAD) - gy * Math.sin(a * RAD))), rd(p[1] - (gx * Math.sin(a * RAD) + gy * Math.cos(a * RAD)))];
  };
  const N = [2.2, 0];
  const F = [-2.2, 0];
  const TOE = 18; // wspięcie na palce
  const TIP_N = onBall(N[0] + B.foot.ball, TOE);
  const TIP_F = onBall(F[0] + B.foot.ball, TOE);
  const BACK = 24; // dalsza stopa cofnięta na śródstopie
  const STEP_F = onBall(-0.3, BACK);
  // Poprawianie naparstka. Bliższy bark leży w ¾ tuż pod twarzą, więc ręka uniesiona prosto w górę zasłaniała twarz.
  // Dlatego łokieć idzie w przód pod brodą, przedramię staje pionowo przed nosem, a dłoń palcami w górę i w tył chwyta
  // przedni rant; naparstek przechyla się do dłoni (kanał hat), stuk na 3,1 s osadza go 0,3 u niżej i wraca.
  const RIM = [8.1, -27.4]; // punkt chwytu dłoni na przednim rancie (świat)
  const RIM_A = -196; // dłoń palcami w górę i lekko w tył
  const TIP = [0.9, 0.5, 12]; // naparstek wysunięty i przechylony przodem w dół, do dłoni (układ głowy)
  const HEAD_T = 6;
  const LEAN_T = 3;
  const hang = { handN: [4.9, -12.5], handNa: -6, elbowN: -1 };
  const belt = { handF: [3.0, -14.6], handFa: -62 };

  R.clip('idle', {
    act: '*',
    dur: 10.4,
    keys: [
      { t: 0, hip: [0.1, -10.6], hipa: 0, lean: 1, head: 0, footN: N, footF: F, footNa: 0, footFa: 0, ...hang, ...belt, cape: 0, hat: [0, 0, 0] },
      // ciężar na bliższą nogę, rozgląda się
      { t: 1.4, hip: [0.9, -10.7], hipa: -1.5, lean: 0, head: -4, cape: 1.2 },
      { t: 2.2, head: -6, handN: [5.1, -12.6], cape: 0.6 },
      // bliższa dłoń sięga do rantu naparstka
      { t: 2.6, hip: [0.8, -10.75], hipa: -1, lean: 2, head: 3, handN: [8.6, -19.8], handNa: -150, elbowN: -1, ease: 'out' },
      { t: 2.95, lean: LEAN_T, head: HEAD_T, handN: wrist(RIM, RIM_A), handNa: RIM_A, hat: TIP, ease: 'inout' },
      // stuk w rant: naparstek siada 0,3 u niżej, dłoń razem z nim
      { t: 3.1, handN: wrist([RIM[0], RIM[1] + 0.35], RIM_A + 4), handNa: RIM_A + 4, hat: [TIP[0], TIP[1] + 0.35, TIP[2] + 2], ease: 'out' },
      { t: 3.25, handN: wrist([RIM[0] - 0.1, RIM[1] - 0.1], RIM_A - 2), handNa: RIM_A - 2, hat: [TIP[0] - 0.1, TIP[1] - 0.1, TIP[2] - 1], head: HEAD_T - 1 },
      { t: 3.4, handN: wrist([RIM[0] + 0.3, RIM[1] + 0.6], RIM_A + 10), handNa: RIM_A + 10, hat: [0.3, 0.1, 3] },
      // dłoń wraca do zwisu z lekkim wahnięciem
      { t: 3.8, lean: 2, head: 3, handN: [8.2, -17.6], handNa: -80, elbowN: -1, hat: [0, 0, 0], ease: 'in' },
      { t: 4.2, hip: [0.5, -10.7], hipa: 0, lean: 1, head: 0, handN: [5.3, -12.4], handNa: -14, elbowN: -1, ease: 'out' },
      { t: 4.6, handN: [4.8, -12.5], handNa: -4 },
      // wspięcie na palce
      { t: 5.0, hip: [0.45, -10.75], lean: 1, ...hang, footN: N, footF: F, footNa: 0, footFa: 0 },
      { t: 5.4, hip: [0.5, -11.55], lean: 2, head: -3, footN: TIP_N, footF: TIP_F, footNa: TOE, footFa: TOE, handN: [5.4, -13.0], handNa: -14, cape: -1, ease: 'out' },
      { t: 5.8, hip: [0.5, -11.6], head: -4, footN: TIP_N, footF: TIP_F, footNa: TOE, footFa: TOE },
      // opadnięcie z małym ugięciem
      { t: 6.15, hip: [0.4, -10.35], lean: 1, head: 1, footN: N, footF: F, footNa: 0, footFa: 0, ...hang, cape: 1.5, ease: 'in' },
      { t: 6.4, hip: [0.35, -10.7], head: 0, cape: 0 },
      // ciężar na bliższą, dalsza stopa cofa się na śródstopie, potem staje płasko
      { t: 6.8, hip: [0.9, -10.72], hipa: -1.5 },
      { t: 7.15, footF: [-2.9, -1.1], footFa: 14, ease: 'out' },
      { t: 7.45, footF: STEP_F, footFa: BACK, ease: 'in' },
      { t: 7.8, hip: [0.6, -10.75], hipa: -1, footF: STEP_F, footFa: BACK },
      { t: 8.0, hip: [0.45, -10.7], footF: [-2.6, 0], footFa: 0 },
      // ciężar wraca, spojrzenie w górę na lampkę
      { t: 8.4, hip: [0.1, -10.65], hipa: 0, head: 0 },
      { t: 9.0, head: -9, lean: 0, cape: -0.6 },
      { t: 9.5, head: -8 },
      // stopa wraca na miejsce
      { t: 9.7, hip: [0.35, -10.68], footF: [-2.45, -0.75], footFa: 6, ease: 'out' },
      { t: 9.95, footF: F, footFa: 0, head: -3, ease: 'in' },
      { t: 10.4, hip: [0.1, -10.6], hipa: 0, lean: 1, head: 0, footN: N, footF: F, footNa: 0, footFa: 0, ...hang, ...belt, cape: 0, hat: [0, 0, 0] },
    ],
  });
})();
