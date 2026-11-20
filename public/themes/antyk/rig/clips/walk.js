'use strict';
// Antyk: marsz. Klucze liczy wspólny generator chodu (KISRig.gait, core/rig.js) z mechaniki stopy Antyku (AkRig.foot):
// stopa na ziemi cofa się dokładnie z prędkością mapy (KISMotion.speed × 34 px/s × czynnik), więc nie ślizga się.
// Tempo gry jest szybkie jak na krótkie nogi lalki (zasięg nogi 14,9 u), więc bohater idzie lekkim biegiem (dromos,
// Spartanie „biegiem” pod Maratonem), a pomocnik biegnie jeszcze szybciej z fazą lotu.
// Bohater (hoplita): dory pochylona grotem w przód o 19°, mała amplituda wymachu (ciężka włócznia), dalsza dłoń na drzewcu
// sztandaru w GRIP_F. Pomocnik (peltast): dwa oszczepy w bliższej dłoni, ręka pracuje szeroko jak u biegacza.
// Status poor: periojk niesie pałkę na barku (łokieć zgięty, bez wymachu), helota procę na nadgarstku (wolno się
// kołysze); sztandar mają na plecach, więc dalsza ręka pracuje w biegu.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const L = R?.loco;
  if (!R?.clip || !L || !window.KISRig?.gait) return;
  // Skale postaci na mapie (art.js: figure.scale; bohater 1,45, pomocnik 1,25 — nie 1,1 jak w Atenach).
  const G = window.KISRig.gait({ bones: R.bones, foot: R.foot, scale: { hero: 1.45, helper: 1.25 } });
  const B = R.bones;
  const kinds = R.kinds || { hero: 'hero', helper: 'peltast' };
  const { rd, rad, deg, TAU } = G;
  const ROOT = '.ak-rig';
  const sel = (kind, tierSel) => `.w.${kinds[kind]}.act-walk ${ROOT}${tierSel}`;

  // Chwyt sztandaru (układ korzenia, stały: drzewce jedzie z postacią) i pochylenie drzewca szczytem w tył — z standard.js
  // (AkRig.standard), który kładzie drzewce przez ten punkt. Drzewce idzie w poprzek pięści wzdłuż +x dłoni, więc kąt
  // dłoni to −90° − pochylenie (palce w przód i lekko w górę).
  const STD = R.standard || {};
  const GRIP_F = STD.grip || { hero: [4.4, -16.4], helper: [4.2, -16.0] };
  const HFA = -90 - (STD.tilt ?? 28);

  // Bliższa ręka z kątów wymachu: ramię ua, przedramię ua + łokieć (stopnie, dodatnie = w przód). Kąt dłoni idzie za
  // przedramieniem (kąt kości ≈ −fa) z małym zgięciem nadgarstka.
  const handFrom = (sh, ua, fa) => G.hand(sh, ua, fa, B.ua, B.fa);

  // Jeden klip marszu. o: parametry generatora + arm(ph, s) → pola klucza dla rąk.
  function march(name, selector, tempo, o, props) {
    const T = G.rd(G.cycle(o.stride, o.mul, o.k));
    const keys = G.keys(Object.assign({}, o, {
      T,
      pose(ph, s) {
        const hipa = (o.tilt || 0) * s.dbl;
        const shN = L.shoulder([s.hipX, s.hipY], hipa, s.lean, 'N');
        const shF = L.shoulder([s.hipX, s.hipY], hipa, s.lean, 'F');
        // Pterygi i chiton idą za bliższym udem z lekkim opóźnieniem i rozchylają się w podwójnym podporze.
        const leg = deg(Math.atan2(s.N[0] - s.hipX, s.N[1] - s.hipY));
        return { skirt: rd(-leg * 0.16), skirtS: [rd(1.03 + 0.03 * s.dbl), 1], ...o.arm(ph, { ...s, shN, shF, hipa }) };
      },
    }));
    R.clip(name, {
      act: 'walk', selector, gait: true, dur: T, [tempo]: T, props, keys,
      contacts: [{ foot: 'grounded', speed: 'map', mul: o.mul, k: o.k, tol: 0.3 }],
    });
    return T;
  }

  // Fazy wymachu: +1 bliższa ręka w przodzie, gdy bliższa noga z tyłu; przedramię spóźnia się za ramieniem.
  const swingOf = (ph) => Math.cos(TAU * (ph - 0.53));
  const lateOf = (ph) => Math.cos(TAU * (ph - 0.6));
  // Dalsza ręka bez sztandaru (poor): wymach przeciwny do bliższej.
  function farSwing(ph, s, base, amp, elbow) {
    const ua = base - amp * swingOf(ph);
    const fa = ua + elbow + 14 * (0.5 - 0.5 * lateOf(ph));
    return { handF: handFrom(s.shF, ua, fa), handFa: rd(-fa - 6) };
  }
  const poleHand = (k) => ({ handF: L.wristFor(GRIP_F[k], HFA), handFa: HFA });

  // ---------- bohater: hoplita, dory pochylona o 19° ----------
  // Dłoń trzyma dory 14 u od stopki pod stałym kątem bezwzględnym, więc drzewce stoi pod stałym kątem 19° (−71° osi),
  // a grot jedzie przed hełmem wysoko nad głową; nadgarstek kompensuje mały wymach.
  const DORY_A = -66;
  const DORY_S = 11; // stopka nad kostką, nie plącze się między stopami
  const hero = {
    stride: 38, mul: G.M.factor.hero, k: G.K.hero, duty: 0.4,
    heelA: 12, toeA: 42, heelEnd: 0.06, heelOff: 0.24, lift: 2.8, cx: 0.3,
    hipX: 0.6, hipY: -14.85, bob: 0.3, tilt: 0.7, lean: 9, nod: -0.6, head: 2, headKeep: 0.85,
  };
  march('walk', sel('hero', ':not(.ak-t-poor)'), 'durHero', {
    ...hero,
    arm(ph, s) {
      const ua = -6 + 12 * swingOf(ph);
      const fa = ua + 72 + 8 * (0.5 + 0.5 * lateOf(ph));
      return { handN: handFrom(s.shN, ua, fa), handNa: DORY_A, ...poleHand('hero') };
    },
  }, { dory: L.onShaft('dory', DORY_A, -71, DORY_S) });

  // poor (periojk): pałka na barku — dłoń przy barku, łokieć zgięty o 120°, pałka leży na barku grubym końcem do tyłu.
  // Dalsza ręka pracuje w biegu (sztandar na plecach).
  const CLUB_A = -150;
  // Obrót rekwizytu, przy którym kierunek ku jego tip (props.js: pałka wzdłuż +y dłoni) ma w świecie kąt world (kąt osi
  // +x: −122 = w tył i w górę, głowica nad barkiem za głową) przy kącie dłoni handA.
  const clubRot = (handA, world) => {
    const t = R.props?.club?.tip || [0, 10];
    return rd(world - handA - deg(Math.atan2(t[1], t[0])));
  };
  march('walk-poor', sel('hero', '.ak-t-poor'), 'durHero', {
    ...hero,
    lean: 10,
    arm(ph, s) {
      const off = L.rotv([1.4, 1.0], s.lean + s.hipa); // dłoń przy barku, w układzie tułowia
      return {
        handN: [rd(s.shN[0] + off[0]), rd(s.shN[1] + off[1] + 0.12 * s.dbl)], handNa: rd(CLUB_A + s.lean - 9), elbowN: -1,
        ...farSwing(ph, s, -4, 26, 34),
      };
    },
  }, { club: { src: 'club', slot: 'toolN', rot: clubRot(CLUB_A + hero.lean - 9, -122) } });

  // ---------- pomocnik: peltast, dwa oszczepy ----------
  const helper = {
    stride: 42, mul: G.M.factor.helper, k: G.K.helper, duty: 0.34,
    heelA: 8, toeA: 44, heelEnd: 0.05, heelOff: 0.2, lift: 3.6, cx: 0.6,
    hipX: 0.8, hipY: -14.4, bob: -0.3, tilt: 0.6, lean: 11, nod: 0.8, head: 2, headKeep: 0.9,
  };
  // Oszczepy: chwyt 9 u od stopki, drzewca ok. 30° w przód od pionu; dłoń zgina się za przedramieniem, więc oszczepy
  // kołyszą się z ręką (lżejsze niż dory).
  const JAV_A = -62;
  march('walk-pom', sel('helper', ':not(.ak-t-poor)'), 'durHelper', {
    ...helper,
    arm(ph, s) {
      const ua = -10 + 28 * swingOf(ph);
      const fa = ua + 62 + 20 * (0.5 + 0.5 * lateOf(ph));
      return { handN: handFrom(s.shN, ua, fa), handNa: rd(JAV_A - 0.35 * (fa - 72)), ...poleHand('helper') };
    },
  }, { javelins: L.onShaft('javelins', JAV_A, -64, 9.5) });

  // poor (helota): proca owinięta wokół nadgarstka, wolna ręka w biegu. Proca wisi w dół (obrót przeciw kątowi dłoni)
  // i kołysze się wahadłem ±30° ze spóźnieniem za dłonią; czas pętli to ten sam --ak-t co kości.
  const slingArm = (ph, s) => {
    const ua = -10 + 30 * swingOf(ph);
    const fa = ua + 58 + 22 * (0.5 + 0.5 * lateOf(ph));
    return { handN: handFrom(s.shN, ua, fa), handNa: rd(-fa - 4), ...farSwing(ph, s, -10, 28, 58) };
  };
  const sling = {};
  for (let i = 0; i <= 16; i++) {
    const ph = i / 16;
    const fa = -10 + 30 * swingOf(ph) + 58 + 22 * (0.5 + 0.5 * lateOf(ph));
    sling[`${rd(ph * 100)}%`] = `translate(0px,.2px) rotate(${rd(fa + 4 + 30 * Math.sin(TAU * (ph - 0.2)))}deg)`;
  }
  R.css(`html[data-theme="antyk"] .ak-rp-walk-pom-poor-sling{transform:${sling['0%']}}`); // poza t = 0 bez ruchu
  march('walk-pom-poor', sel('helper', '.ak-t-poor'), 'durHelper', { ...helper, arm: slingArm }, { sling: { src: 'sling', slot: 'toolN', at: [0, 0.2], anim: sling } });

  R.loco.GRIP_F = GRIP_F;
  R.loco.HFA = HFA;
  R.loco.G = G;
})();
