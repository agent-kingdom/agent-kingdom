'use strict';
// Antyk: noszenie (act carry, strój porter: eksomis i pilos zamiast pancerza i hełmu). Silnik zwalnia niosącego do 0,7
// tempa, więc krok jest krótszy, a podpór dłuższy; tułów pochylony pod ciężarem, miednica nisko, kolana ugięte.
// Ładunek to zawartość slotu .tool bliższej dłoni (figure.tool, props.js: amfora w Skarbcu; z Przystani skrzynia na
// głowie, worek albo amfora wg data-v). Ładunek leży na głowie, bliższa dłoń podtrzymuje jego przedni dolny róg przed
// czołem; props.js rysuje ładunek z ułożenia podanego tu (AkRig.loco.PLACE, GRIP0, HAND_A). Dłoń stoi w układzie
// tułowia (ładunek jedzie z barkiem), a jej kąt spóźnia się za krokiem o kilka setnych cyklu: ładunek osiada po kontakcie stopy. Dalsza dłoń trzyma drzewce sztandaru (GRIP_F); ubogi (sztandar
// na plecach) podtrzymuje ładunek dalszą dłonią od tyłu. AkRig.loco.carryHand daje tę pozę innym klipom (harbor.js).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const L = R?.loco;
  if (!R?.clip || !L?.G) return;
  const { G, rotv, rd } = L;
  const B = R.bones;
  const kinds = R.kinds || { hero: 'hero', helper: 'peltast' };
  const TAU = Math.PI * 2;

  // ---------- poza dłoni z ładunkiem i ułożenie ładunków (lean 0, układ postaci) ----------
  // Ładunek leży na głowie (skrzynia i worek na pilosie, amfora brzuścem na czubku szyjką w przód i w dół), twarz zostaje
  // odsłonięta. Bliższa dłoń uniesiona przed czołem podtrzymuje przedni dolny róg ładunku: chwyt GRIP0, palce w górę
  // (−170°). props.js rysuje ładunki slotu .tool z tych liczb (AkRig.loco: PLACE, GRIP0, HAND_A), harbor.js liczy z nich
  // punkty zaczepienia dłoni i podstawy przy odstawianiu.
  const HAND_A = -170;
  // Chwyt przed twarzą, nie nad nią: dłoń pod przednim rogiem ładunku, przedramię przed nosem (przy 4,3 zasłaniało twarz).
  const GRIP0 = [5.5, -30.3];
  const SH0 = L.shoulder(B.hipStand, 0, 0, 'N'); // (1,2; −24,4)
  const W0 = L.wristFor(GRIP0, HAND_A);
  const HAND_OFF = [rd(W0[0] - SH0[0]), rd(W0[1] - SH0[1])];
  // [x, y, kąt] podstawy ładunku (układ ładunku props.js: podstawa w (0,0), góra w −y) w układzie postaci.
  const PLACE = { crate: [1.3, -30.7, 0], sack: [1.2, -30.6, -8], amphora: [-3.13, -36.18, 120] };

  // Poza dłoni z ładunkiem przy danej miednicy, przechyle i pochyleniu: stała w układzie tułowia.
  function carryHand(hip, hipa, lean, lag = 0) {
    const sh = L.shoulder(hip, hipa, lean, 'N');
    const o = rotv(HAND_OFF, hipa + lean);
    return { handN: [rd(sh[0] + o[0]), rd(sh[1] + o[1])], handNa: rd(HAND_A + hipa + lean + lag), elbowN: -1 };
  }
  Object.assign(L, { HAND_A, HAND_OFF, GRIP0, PLACE, carryHand });

  // ---------- klipy ----------
  const sel = (kind, tierSel) => `.w.${kinds[kind]}.act-carry .ak-rig${tierSel}`;
  const GRIP_F = L.GRIP_F;
  const HFA = L.HFA;
  function carry(name, selector, tempo, o) {
    const T = rd(G.cycle(o.stride, G.M.factor.carry, o.k));
    const keys = G.keys({
      T, stride: o.stride, duty: o.duty, heelA: 11, toeA: 34, heelEnd: 0.08, heelOff: 0.38, lift: 1.5, cx: 0.4,
      hipX: 0.4, hipY: o.hipY, bob: o.bob, tilt: 0.6, lean: o.lean, nod: 1.0, head: o.head, headKeep: 0.6,
      pose(ph, s) {
        const hipa = 0.6 * s.dbl;
        // Ładunek osiada po kontakcie stopy: kąt dłoni spóźnia się za krokiem (dwa kontakty na cykl).
        const lag = -2.2 * Math.sin(2 * TAU * (ph - 0.12));
        const leg = G.deg(Math.atan2(s.N[0] - s.hipX, s.N[1] - s.hipY));
        const far = o.poor
          ? (() => { // dalsza dłoń pod tylnym końcem ładunku, za głową
            const sh = L.shoulder([s.hipX, s.hipY], hipa, s.lean, 'F');
            const off = rotv([-1.6, -5.4], hipa + s.lean);
            return { handF: [rd(sh[0] + off[0]), rd(sh[1] + off[1])], handFa: rd(170 + s.lean) };
          })()
          : { handF: L.wristFor(GRIP_F[o.kind], HFA), handFa: HFA };
        if (o.empty) { // bez ładunku: bliższa ręka wzdłuż boku, kołysze się przeciwnie do bliższej nogi
          const sh = L.shoulder([s.hipX, s.hipY], hipa, s.lean, 'N');
          const a = rd(leg * 0.55 + 4);
          const h = rotv([0.4, 9.5], a + hipa);
          let f2 = far;
          if (o.poor) { // ubogi bez ładunku: dalsza ręka też swobodnie, w przeciwfazie
            const shF = L.shoulder([s.hipX, s.hipY], hipa, s.lean, 'F');
            const hf = rotv([0.3, 9.5], -a + 8 + hipa);
            f2 = { handF: [rd(shF[0] + hf[0]), rd(shF[1] + hf[1])], handFa: rd(-a + 8 + hipa - 6) };
          }
          return { skirt: rd(-leg * 0.14), handN: [rd(sh[0] + h[0]), rd(sh[1] + h[1])], handNa: rd(a + hipa - 6), ...f2 };
        }
        return { skirt: rd(-leg * 0.14), ...carryHand([s.hipX, s.hipY], hipa, s.lean, lag), ...far };
      },
    });
    R.clip(name, {
      act: 'carry', selector, set: 'porter', gait: true, dur: T, [tempo]: T, keys,
      contacts: [{ foot: 'grounded', speed: 'map', mul: G.M.factor.carry, k: o.k, tol: 0.3 }],
      note: 'ładunek w slocie .tool bliższej dłoni, na barku',
    });
  }
  const hero = { kind: 'hero', k: G.K.hero, stride: 26, duty: 0.6, hipY: -14.5, bob: 0.25, lean: 10, head: -4 };
  const helper = { kind: 'helper', k: G.K.helper, stride: 28, duty: 0.56, hipY: -14.3, bob: 0.3, lean: 12, head: -4 };
  carry('carry', sel('hero', ':not(.ak-t-poor)'), 'durHero', hero);
  carry('carry-poor', sel('hero', '.ak-t-poor'), 'durHero', { ...hero, poor: true });
  carry('carry-pom', sel('helper', ':not(.ak-t-poor)'), 'durHelper', helper);
  carry('carry-pom-poor', sel('helper', '.ak-t-poor'), 'durHelper', { ...helper, poor: true });
  // Pusty slot ładunku (czynność bez ładunku z toolOf): ta sama pętla kroku noszenia, ale bliższa ręka idzie swobodnie
  // przy boku zamiast trzymać powietrze nad głową. :has() wygrywa z trasą zwykłego noszenia (wyższa specyficzność).
  const EMPTY = ':has(.tool:empty)';
  carry('carry-empty', sel('hero', `:not(.ak-t-poor)${EMPTY}`), 'durHero', { ...hero, empty: true });
  carry('carry-poor-empty', sel('hero', `.ak-t-poor${EMPTY}`), 'durHero', { ...hero, poor: true, empty: true });
  carry('carry-pom-empty', sel('helper', `:not(.ak-t-poor)${EMPTY}`), 'durHelper', { ...helper, empty: true });
  carry('carry-pom-poor-empty', sel('helper', `.ak-t-poor${EMPTY}`), 'durHelper', { ...helper, poor: true, empty: true });
  // Tragarz (strój porter: noszenie, przystań, skarbiec) nie dźwiga tarczy ani płaszcza na plecach — ładunek i eksomis
  // widać w całości; eskorta króla zostaje w pełnym rynsztunku.
  R.css?.('html[data-theme="antyk"] .w:is(.act-carry,.act-harbor,.act-treasury) .ak-rig:not(.ak-esc) :is(.ak-rb-torsoB,.ak-rb-aspisB){display:none}');
})();
