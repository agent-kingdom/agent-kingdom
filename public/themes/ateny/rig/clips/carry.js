'use strict';
// Noszenie (.act-carry): silnik zwalnia niosącego do 0,7 tempa, więc krok jest krótszy, a podpór dłuższy; tułów pochylony
// pod ciężarem, miednica nisko, ramię unoszone przy każdym kroku. Ładunek leży na barku albo plecach i jedzie za nim:
// amfora i blok za głową, na dalszym barku, bliższa dłoń je przytrzymuje; worek na plecach trzymany za sznur nad barkiem.
(() => {
  const G = window.AtGait;
  const STRIDE = 32; // krok 16 u: przy tempie 0,7 bohater robi ok. 3,2, a pomocnik 4,2 kroku na sekundę
  const durHero = G.rd(G.cycle(STRIDE, G.M.factor.carry, G.K.hero));
  const durHelper = G.rd(G.cycle(STRIDE, G.M.factor.carry, G.K.helper));
  const T = durHero;
  // Dalsza dłoń na drzewcu: pod ciężarem tułów idzie w przód, a chwyt z marszu składał łokieć do 146°, więc dłoń trzyma
  // drzewce 0,8 u niżej (drzewce jest pionowe, dłoń zostaje na nim).
  const FLAG = G.flagWrist(-82);
  const GRIP = [FLAG[0], G.rd(FLAG[1] + 0.8)];

  const AMPHORA = `<g class="load-amfora"><path d="M.85,-5.55 Q2.8,-5.5 2.55,-3" fill="none" stroke="#8f4f2b" stroke-width=".6"/><path d="M-.85,-5.55 Q-2.8,-5.5 -2.55,-3" fill="none" stroke="#6e3a1e" stroke-width=".6"/>`
    + `<path d="M-1,-6.7 L1,-6.7 L.8,-6 L.7,-4.4 Q3.3,-3.6 3.2,-.6 Q3,3 .72,6.1 L.45,7.4 Q0,7.75 -.45,7.4 L-.72,6.1 Q-3,3 -3.2,-.6 Q-3.3,-3.6 -.7,-4.4 L-.8,-6 Z" fill="#b8693c" stroke="#5e2f14" stroke-width=".26"/>`
    + `<path d="M-.7,-4.4 Q-3.3,-3.6 -3.2,-.6 Q-3,3 -.72,6.1 L-.45,7.4 Q-1.5,2 -1.5,-1 Q-1.5,-3.4 -.7,-4.4Z" fill="#5e2f14" opacity=".38"/>`
    + `<path d="M1.3,-3.3 Q2.6,-2.3 2.4,-.3 Q2.2,1.6 1.5,2.9 Q2,.6 1.8,-1 Q1.7,-2.4 1.3,-3.3Z" fill="#eab48a" opacity=".55"/>`
    + `<path d="M-3,-1.9 Q0,-1.1 3,-1.9 M-2.9,.5 Q0,1.3 2.9,.5" fill="none" stroke="#3a1c0c" stroke-width=".22" opacity=".5"/></g>`;
  const STONE = `<g class="load-blok"><path d="M-5,-2.9 L4.9,-3.1 L5.1,2.8 L-4.9,3 Z" fill="#c9beaa" stroke="#6b6050" stroke-width=".26"/>`
    + `<path d="M-5,-2.9 L4.9,-3.1 L4.95,-2.1 L-4.95,-1.9 Z" fill="#e6dfd1" opacity=".8"/><path d="M-4.9,3 L5.1,2.8 L5.05,1.5 L-4.9,1.8 Z" fill="#6f6454" opacity=".45"/>`
    + `<path d="M-3.8,-1.2 L-2.6,1.2 M-1.6,-1.4 L-.6,.9 M.6,-1.3 L1.7,1.3 M2.8,-1.5 L3.6,.8" stroke="#8f8471" stroke-width=".2" opacity=".7"/>`
    + `<path d="M-2.8,-3 L-3,-2.4 M1.8,-3.1 L1.5,-2.2 M4.2,1 L4.9,1.2" stroke="#6b6050" stroke-width=".22" opacity=".6"/></g>`;
  const SACK = `<g class="load-worek"><path d="M-2.3,-5.7 C-4.6,-4.6 -5,0 -4.2,3.7 C-3.6,6.1 3.2,6.5 4,3.7 C4.8,.4 4,-4.3 1.9,-5.5 Q0,-6.2 -2.3,-5.7Z" fill="#b39868" stroke="#594528" stroke-width=".28"/>`
    + `<path d="M-2.3,-5.7 C-4.6,-4.6 -5,0 -4.2,3.7 C-3.6,6.1 1.6,6.4 3,5.2 C-.6,5 -3,2.6 -3,-.8 C-3,-3 -2.6,-4.8 -2.3,-5.7Z" fill="#594528" opacity=".34"/>`
    + `<path d="M.6,-4.4 Q2.8,-3 2.8,.2 M-1,-3.6 Q.2,-.4 -.4,3.4 M1.6,2 Q2.6,3 3.2,3.2" fill="none" stroke="#e0caa0" stroke-width=".26" opacity=".5"/>`
    + `<path d="M-1.2,-5.9 L-1.7,-7.3 Q0,-8 1.5,-7.2 L1,-5.8 Z" fill="#a78b5c" stroke="#594528" stroke-width=".24"/><path d="M-1.4,-6 Q0,-5.5 1.3,-6" fill="none" stroke="#3f2d17" stroke-width=".42"/></g>`;

  // Ładunek względem barku: pozycja, kąt, przysiad pod ciężarem i punkt nadgarstka (względem barku). Dłoń na samym barku
  // składała łokieć o 155-169° (przedramię na ramieniu), więc nadgarstek stoi co najmniej 4 u od barku: amforę i blok
  // bliższa dłoń podtrzymuje od spodu za plecami (łokieć w dół, elbow: 1), a sznur worka trzyma przed piersią. Kąt dłoni
  // liczymy z przedramienia (wrist: zgięcie nadgarstka), więc nadgarstek się nie łamie, a dłoń wskazuje na ładunek.
  const LOADS = {
    amfora: { svg: AMPHORA, at: [-2.6, -5], rot: 22, size: 0.8, hand: [-3.75, 2.3], elbow: 1, wrist: 15, lean: 9, hipY: -18.5, stride: STRIDE },
    blok: { svg: STONE, at: [-3, -3.9], rot: -7, size: 0.86, hand: [-4.1, 0.7], elbow: 1, wrist: 25, lean: 13, hipY: -18.1, stride: STRIDE },
    worek: { svg: SACK, at: [-4.9, 1.4], rot: 8, size: 0.92, hand: [3.0, 2.9], elbow: -1, wrist: -25, lean: 15, hipY: -18.3, stride: STRIDE },
  };
  const S = AtRig.skeleton;

  function load(name, v, L) {
    const anim = {};
    const keys = G.keys({
      T,
      stride: L.stride,
      duty: 0.64,
      heelA: 13,
      toeA: 36,
      heelOff: 0.4,
      lift: 1.3,
      cx: 0.4,
      hipX: 0.4,
      hipY: L.hipY,
      bob: 0.42,
      lean: L.lean,
      nod: 1.1,
      head: 2,
      headKeep: 0.72,
      pose(ph, { hipX, hipY, lean, dbl }) {
        const sh = G.shoulder(hipX, hipY, lean);
        const pct = `${G.rd(ph * 100)}%`;
        // Ciężar spóźnia się za barkiem o kilka setnych cyklu: osiada po kontakcie stopy i przechyla się z tułowiem.
        const a = L.rot + (lean - L.lean) * 1.4 + 0.9 * dbl;
        const y = sh[1] + L.at[1] + 0.12 * dbl;
        const tr = `translate(${G.rd(sh[0] + L.at[0])}px,${G.rd(y)}px) rotate(${G.rd(a)}deg) scale(${L.size})`;
        anim[pct] = tr;
        if (ph === 0) anim['100%'] = tr;
        // Łokieć zostaje w dole, dłoń przytrzymuje ładunek, twarz jest odsłonięta.
        const w = [G.rd(sh[0] + L.hand[0]), G.rd(sh[1] + L.hand[1] + 0.1 * dbl)];
        const arm = AtRig.ik2(sh, w, S.ua, S.fa, L.elbow);
        return {
          handN: w,
          handNa: G.rd(arm.th2 + L.wrist),
          elbowN: L.elbow,
          handF: GRIP,
          handFa: -82,
        };
      },
    });
    AtRig.clip(name, {
      act: 'carry',
      v,
      dur: T,
      durHero,
      durHelper,
      props: { load: { at: [0, 0], z: 'propsB', svg: L.svg, anim } },
      keys,
    });
  }

  load('carry', 0, LOADS.amfora);
  load('carry-stone', 1, LOADS.blok);
  load('carry-sack', 2, LOADS.worek);
  load('carry-amphora2', 3, Object.assign({}, LOADS.amfora, { rot: 30, at: [-2.9, -4.8] }));
})();
