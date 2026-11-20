'use strict';
// Ateny: stanie dla każdej czynności bez własnego klipu (act: '*'). Ciężar przechodzi z nogi na nogę, dalsza stopa robi
// mały krok i wraca, dłonie poprawiają pozycję, głowa rozgląda się. Stopy stoją w punkcie, poza krokiem z uniesioną piętą.
(() => {
  const R = window.AtRig;
  if (!R) return;
  const N = [1.9, 0];
  const F = [-2.1, 0];
  const armsA = { handN: [-1.2, -18.9], handF: [2.3, -19.0] };
  const armsB = { handN: [-0.5, -19.3], handF: [2.9, -18.8] };
  R.clip('idle', {
    act: '*',
    dur: 9.6,
    keys: [
      { t: 0, hip: [-0.5, -19.6], lean: 1, head: 0, footN: N, footF: F, ...armsA },
      { t: 1.8, head: -4 },
      { t: 3.0, hip: [0.5, -19.58], lean: 2, head: 2, ...armsB },
      // ciężar na bliższej nodze, więc dalsza może przestąpić
      { t: 4.0, hip: [0.7, -19.56], head: 5 },
      { t: 4.32, hip: [0.7, -19.58], footF: [-2.8, -1.7], footFa: 20, ease: 'out' },
      { t: 4.64, hip: [0.6, -19.68], footF: [-1.6, -0.6], footFa: -7 },
      { t: 4.9, hip: [0.4, -19.6], footF: [-1.5, 0], footFa: 0, ease: 'in' },
      { t: 6.4, hip: [0.1, -19.58], head: 0, ...armsA },
      { t: 7.4, hip: [-0.3, -19.6], head: -5 },
      // powrót stopy na miejsce
      { t: 7.9, hip: [-0.5, -19.68], footF: [-1.9, -1.2], footFa: 14, ease: 'out' },
      { t: 8.2, footF: [-2.1, 0], footFa: 0, ease: 'in' },
      { t: 9.6, hip: [-0.5, -19.6], lean: 1, head: 0, footN: N, footF: F, ...armsA },
    ],
  });
})();
