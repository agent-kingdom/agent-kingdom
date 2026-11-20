'use strict';
// Antyk: klipy eskorty króla (rig/escort.js) — hippeis przy królu i helota przy księciu. Każdy klip ma własny selektor
// mocniejszy od tras czynności (.w.w:… .ak-royal > .ak-esc-slot.ak-esc-X > g > .ak-rig.ak-esc.ak-esc…), więc nikt ze
// straży nie łapie klipu kowala ani pisarza. Rekwizyty klipów esc-* trafiają tylko do lalek eskorty (engine: skipProps).
// Pole act klipu to tylko podpowiedź dla podglądu (dev/rig.html daje figurze klasę act-<act>); trasę wyznacza selector.
//
// Marsz (walk, carry) liczy generator chodu (KISRig.gait) z wymiarami Antyku i skalą eskorty (0,94 · 1,45 i 0,92 · 1,25),
// więc stopa na ziemi cofa się z prędkością mapy i się nie ślizga; tempo jest stałe (durHero / durHelper), a każdy
// strażnik ma własną fazę (rig/escort.js), więc nie idą w nogę z królem. W noszeniu (KISMotion.factor.carry) straż
// zwalnia do zwykłego marszu krokiem.
// Postój: drzewce (dory, sztandar A) stoi pionowo stopką w ziemi i nie rusza się — to rekwizyt w układzie postaci
// (propsB albo grupa sztandaru), a dłoń przesuwa się po nim tylko w pionie przy stałym kącie, więc chwyt zawsze trafia
// w drzewce (kontakt 0 u: nadgarstek + obrót(−86°)·chwyt = x drzewca).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const K = window.KISRig;
  if (!R?.clip || !R.bones || !K?.gait || !R.escortGeo) return;
  const B = R.bones;
  const GEO = R.escortGeo;
  const rad = Math.PI / 180;
  const rd = (v) => Math.round(v * 100) / 100;
  const G = K.gait({ bones: B, foot: R.foot, scale: { hero: 1.45, helper: 1.25 } });
  const lenU = B.ua;
  const lenF = B.fa;

  // ---------- selektory ----------
  const H = '.w.w';
  const SLOT = (s) => `.ak-royal > .ak-esc-slot.ak-esc-${s}.ak-esc-${s} > g > .ak-rig.ak-esc.ak-esc`;
  const HIP = '.ak-hippeus';
  const HEL = '.ak-helot';
  const EVEN = ':is([data-v="0"],[data-v="2"])';
  const ODD = ':is([data-v="1"],[data-v="3"])';
  const WORK = ':not(.act-walk,.act-carry,.act-sail,.act-camp,.act-palace)';

  // ---------- rekwizyty ----------
  // Dory z rejestru (props.js, ta sama co u króla): drzewce wzdłuż +x układu dłoni, grot w +x, stopka w DORY.butt.
  // Wbita w ziemię (propsB, układ postaci): obrót −90° stawia grot pionowo w górę, a przesunięcie kładzie stopkę w (x, 0).
  const DORY_BUTT = R.loco?.shaftOf ? R.loco.shaftOf('dory').butt : 29.5;
  const planted = (x) => ({ src: 'dory', z: 'propsB', rot: -90, at: [x, rd(-DORY_BUTT + 0.4)] }); // stopka 0,4 u w ziemi
  // Aspis w barwie drużyny (props.js: kit.aspisFace — lico, obręcz, kopuła, maczuga Heraklesa); bez niej własny prosty rysunek.
  const lightOf = (team) => {
    const A = window.Art?.ak7;
    return A?.lum7 ? A.lum7(team) > 0.55 : false;
  };
  const aspis = (c, sx = 1, sy = 1) => {
    const team = c?.team || '#a3241f';
    const cc = { ...c, team, light: lightOf(team), tier: 'modest' };
    if (R.kit?.aspisFace) return R.kit.aspisFace(cc, sx, sy);
    return `<ellipse rx="${rd(7.1 * sx)}" ry="${rd(7.7 * sy)}" fill="${team}" class="wrm" stroke="url(#w-rim)" stroke-width="1.6"/>`
      + `<ellipse class="wdm" rx="${rd(6.25 * sx)}" ry="${rd(6.85 * sy)}" fill="url(#w-dm)"/>`
      + (R.kit?.episema ? R.kit.episema(0, 0, sx, sy) : '');
  };
  // Aspis oparta o nogi: lico do widza, lekko skrócona (skos ciała), dolna obręcz na ziemi, góra pochylona ku postaci.
  // Cień kontaktowy pod obręczą. s: skala (helota trzyma tarczę księcia w swoich mniejszych u).
  const grounded = (cx, s = 1, tilt = -7) => (c) => {
    const ry = 8.55 * s;
    return `<g class="ak-esc-aspis"><ellipse cx="${rd(cx + 0.6)}" cy=".25" rx="${rd(5.6 * s)}" ry=".9" fill="#1e0f04" opacity=".28"/>`
      + `<g transform="translate(${rd(cx)},${rd(-ry + 0.15)}) rotate(${tilt})">${aspis(c, rd(0.8 * s), s)}</g></g>`;
  };
  // Tarcza księcia na plecach heloty: dalsza dłoń trzyma rzemień nad barkiem, tarcza wisi za plecami (slot dalszej
  // dłoni, więc rysuje się za tułowiem). Rysunek w osiach postaci (rot = −kąt dłoni).
  const STRAP_A = 150;
  const slung = (c) => '<path d="M0,0 L-3.2,3.6" stroke="#5a3418" stroke-width=".55" stroke-linecap="round" fill="none"/>'
    + `<g transform="translate(-5.6,6.2) rotate(-10)">${aspis(c, 0.78, 0.84)}</g>`;

  // Dłoń na pionowym drzewcu: kąt −86° (pięść poziomo, kostki w przód), chwyt (0; 1,1) leży 1,097 u przed nadgarstkiem.
  const POLE_A = -86;
  const gripDx = -Math.sin(POLE_A * rad) * B.grip[1]; // przesunięcie chwytu w x
  const gripDy = Math.cos(POLE_A * rad) * B.grip[1];
  const onPole = (px, y) => ({ handN: [rd(px - gripDx), rd(y - gripDy)], handNa: POLE_A });

  // ---------- marsz ----------
  // Bliższa dłoń niesie dory pochyłą o 16° w przód (kąt osi −74°) pod stałym kątem dłoni: chwyt 12 u nad stopką,
  // grot wysoko nad hełmem, stopka nad kostką. Król (walk.js) niesie ją o 19° — straż odrobinę bardziej pionowo.
  const HAND_MARCH = -68;
  const doryHand = R.loco?.onShaft ? R.loco.onShaft('dory', HAND_MARCH, -74, 12) : { src: 'dory', slot: 'toolN', rot: -6 };
  // Dalsza dłoń hippeusa A trzyma drzewce sztandaru w punkcie chwytu standard.js (jak król w walk.js).
  const SG = R.standard?.grip?.hero || [4.4, -16.4];
  const HFA = -70;
  const GRIP_F = { handF: R.loco?.wristFor ? R.loco.wristFor(SG, HFA) : SG, handFa: HFA };

  function march(name, sel, o) {
    const T = G.rd(G.cycle(o.stride, o.mul, o.k));
    const keys = G.keys({
      ...o,
      T,
      pose(ph, { hipX, hipY, lean, N, dbl }) {
        const swing = Math.cos(G.TAU * (ph - 0.53)); // +1: ręka w przodzie, gdy bliższa noga w tyle
        const late = Math.cos(G.TAU * (ph - 0.59));
        const ua = o.armBase + o.armSwing * swing;
        const fa = ua + o.elbow + o.elbowSwing * (0.5 + 0.5 * late);
        const out = { handN: G.hand(G.shoulder(hipX, hipY, lean), ua, fa, lenU, lenF), handNa: o.handNa ?? HAND_MARCH };
        if (o.far === 'std') Object.assign(out, GRIP_F);
        else if (o.far === 'strap') {
          const sh = G.shoulder(hipX, hipY, lean, 'shoulderF');
          Object.assign(out, { handF: [G.rd(sh[0] + 3.1), G.rd(sh[1] + 2.6)], handFa: STRAP_A });
        } else { // wolna ręka: wymach przeciwny do bliższej
          const uf = o.farBase - o.farSwing * swing;
          out.handF = G.hand(G.shoulder(hipX, hipY, lean, 'shoulderF'), uf, uf + o.farElbow + 8 * (0.5 - 0.5 * late), lenU, lenF);
        }
        const leg = G.deg(Math.atan2(N[0] - hipX, N[1] - hipY));
        out.skirt = G.rd(-leg * 0.16);
        out.skirtS = [G.rd(1.03 + 0.03 * dbl), 1];
        return out;
      },
    });
    const tempo = o.helper ? 'durHelper' : 'durHero';
    R.clip(name, { act: o.act, selector: sel, gait: true, dur: T, [tempo]: T, props: o.props, keys });
    return T;
  }

  const kHip = 1.45 * GEO.SCALE.hippeus;
  const kHel = 1.25 * GEO.SCALE.helot;
  const F = G.M.factor || {};
  // Hippeis: lekki bieg (dromos) jak król w marszu (spec §C.walk), ciężka dory — mały wymach bliższej ręki.
  const RUN = { stride: 38, duty: 0.4, hipX: 0.6, hipY: -14.6, bob: 0.35, heelA: 12, toeA: 42, heelEnd: 0.06, heelOff: 0.24, lift: 2.8, cx: 0.3, lean: 9, nod: -0.6, head: 2, headKeep: 0.85, tilt: 0.7, armBase: -6, armSwing: 12, elbow: 72, elbowSwing: 8, farBase: 2, farSwing: 22, farElbow: 26 };
  // Przy tragarzu: zwykły marsz krokiem (wolniej o KISMotion.factor.carry), dłuższy podpór, niższy wymach.
  const STEP = { stride: 26, duty: 0.6, hipX: 0.4, hipY: -14.95, bob: 0.3, heelA: 18, toeA: 38, heelEnd: 0.08, heelOff: 0.32, lift: 2.2, cx: 0.35, lean: 4, nod: -0.4, head: 1, headKeep: 0.9, tilt: 0.6, armBase: -4, armSwing: 8, elbow: 70, elbowSwing: 6, farBase: 2, farSwing: 16, farElbow: 22 };
  const MARCH = (act, s, who) => `${H}.act-${act} ${SLOT(s)}${who}`;
  for (const [act, base, mul] of [['walk', RUN, 1], ['carry', STEP, F.carry || 0.7]]) {
    march(`esc-${act}-a`, MARCH(act, 'a', HIP), { ...base, act, mul, k: kHip, far: 'std', props: { dory: doryHand } });
    march(`esc-${act}-b`, MARCH(act, 'b', HIP), { ...base, act, mul, k: kHip, far: 'free', props: { dory: doryHand } });
  }
  // Helota: trucht pomocnika (spec §C.walk, kolumna Helper), dalsza dłoń trzyma rzemień tarczy księcia nad barkiem.
  const TROT = { stride: 42, duty: 0.34, hipX: 0.8, hipY: -14.4, bob: -0.3, heelA: 8, toeA: 44, heelEnd: 0.05, heelOff: 0.2, lift: 3.6, cx: 0.6, lean: 11, nod: 0.8, head: 2, headKeep: 0.9, tilt: 0.6, armBase: -10, armSwing: 28, elbow: 62, elbowSwing: 20 };
  const HSTEP = { ...STEP, lean: 7, head: 2, armBase: -8, armSwing: 20, elbow: 50, elbowSwing: 14 };
  const shield = { slot: 'toolF', rot: -STRAP_A, svg: slung };
  for (const [act, base, mul] of [['walk', TROT, F.helper || 1.15], ['carry', HSTEP, (F.helper || 1.15) * (F.carry || 0.7)]]) {
    march(`esc-${act}-h`, MARCH(act, 'a', HEL), { ...base, act, mul, k: kHel, far: 'strap', helper: true, props: { aspis: shield } });
  }

  // ---------- straż przy pracy ----------
  const STAND = { hip: [-0.3, -15.5], lean: 1, head: -2, footN: [2.3, 0], footNa: 0, footF: [-2.0, 0], footFa: 0 };
  const AT_W = `${H}${WORK}`;
  const PW = GEO.POLE.work;

  // Hippeus A ze sztandarem: drzewce wbite przed nim (escort.js), bliższa dłoń na drzewcu, dalsza wsparta na biodrze.
  // Spogląda w górę na płachtę, przenosi ciężar, poprawia chwyt wyżej, patrzy na robotę króla, przestępuje.
  const AKIMBO = { handF: [-2.4, -17.2], handFa: 40 };
  R.clip('esc-guard-a', {
    act: 'forge',
    selector: `${AT_W} ${SLOT('a')}${HIP}`,
    dur: 12,
    contacts: [{ t: 0, hand: 'N', pole: PW, note: 'chwyt na drzewcu sztandaru' }],
    keys: [
      { t: 0, ...STAND, ...onPole(PW, -19.2), ...AKIMBO },
      { t: 1.8, head: -15, lean: -0.5 },
      { t: 3.4, head: -11 },
      { t: 4.4, head: -1, lean: 1.5 },
      { t: 5.2, hip: [0.4, -15.48] },
      { t: 5.6, footF: [-2.6, -1.1], footFa: 16, ease: 'out' },
      { t: 6.1, footF: [-1.3, 0], footFa: 0, ease: 'in' },
      { t: 7.0, ...onPole(PW, -21.2), head: 5, lean: 2 },
      { t: 8.6, head: 9 },
      { t: 9.8, ...onPole(PW, -19.2), hip: [-0.3, -15.5], head: -2, lean: 1 },
      { t: 10.6, footF: [-1.9, -1.0], footFa: 12, ease: 'out' },
      { t: 11.0, footF: [-2.0, 0], footFa: 0, ease: 'in' },
      { t: 12, ...STAND, ...onPole(PW, -19.2), ...AKIMBO },
    ],
  });

  // Hippeus B na posterunku (warianty parzyste): dory pionowo przy boku, aspis oparta o nogi. Rozgląda się po
  // horyzoncie, prostuje plecy, zerka na robotę, poprawia chwyt (dłoń zjeżdża i wraca po drzewcu).
  const DOWN = { handF: [-1.5, -14.9], handFa: 4 };
  const POST = { ...STAND, hip: [-0.2, -15.5], lean: 2, head: -3, footN: [2.0, 0], footF: [-2.2, 0] };
  R.clip('esc-guard-b', {
    act: 'forge',
    selector: `${AT_W} ${SLOT('b')}${HIP}${EVEN}`,
    dur: 12,
    props: {
      dory: planted(PW),
      aspis: { z: 'propsF', svg: grounded(1.2) },
    },
    contacts: [{ t: 0, hand: 'N', pole: PW, note: 'chwyt na dory' }],
    keys: [
      { t: 0, ...POST, ...onPole(PW, -18.6), ...DOWN },
      { t: 1.4, head: -10 },
      { t: 2.8, head: -1 },
      { t: 3.6, hip: [0.5, -15.48], lean: 3 },
      { t: 4.8, lean: -0.5, head: -7, ...onPole(PW, -19.6) },
      { t: 5.6, lean: 3, head: -2 },
      { t: 6.6, head: 7 },
      { t: 7.8, ...onPole(PW, -17.4), ease: 'in' },
      { t: 8.25, ...onPole(PW, -18.8), ease: 'out' },
      { t: 9.0, hip: [-0.2, -15.5], head: 0 },
      { t: 10.4, head: -4, lean: 2 },
      { t: 12, ...POST, ...onPole(PW, -18.6), ...DOWN },
    ],
  });

  // Hippeus B wsparty na dory (warianty nieparzyste): dłoń wysoko na drzewcu, ciężar na drzewcu i bliższej nodze,
  // dalsza noga założona przed bliższą. Odpoczywa, zerka przez ramię w górę, poprawia nogi (przekłada je i wraca).
  const PL = PW + 1.0;
  const LEAN = { hip: [0.5, -15.45], lean: 4.5, head: 0, footN: [2.0, 0], footNa: 0, footF: [3.6, 0], footFa: 0, kneeF: 1, ...onPole(PL, -23.2), handF: [-2.0, -16.6], handFa: 30 };
  R.clip('esc-guard-b2', {
    act: 'forge',
    selector: `${AT_W} ${SLOT('b')}${HIP}${ODD}`,
    dur: 13.2,
    props: { dory: planted(PL) },
    contacts: [{ t: 0, hand: 'N', pole: PL, note: 'chwyt na dory' }],
    keys: [
      { t: 0, ...LEAN },
      { t: 2.0, head: -6, lean: 3.5 },
      { t: 3.6, head: -12, lean: 2.5 },
      { t: 5.0, head: 2, lean: 4.5 },
      // przekłada nogi: dalsza stopa wraca za bliższą, chwila na obu, potem znów skrzyżowane
      { t: 6.0, hip: [0.1, -15.5], footF: [1.2, -1.3], footFa: 10, ease: 'out' },
      { t: 6.45, footF: [-1.8, 0], footFa: 0, ease: 'in' },
      { t: 7.4, lean: 2, head: 5, ...onPole(PL, -22.0) },
      { t: 8.8, head: 8 },
      { t: 10.0, hip: [0.4, -15.48], footF: [1.4, -1.4], footFa: 8, ease: 'out', ...onPole(PL, -23.2) },
      { t: 10.5, hip: [0.5, -15.45], footF: [3.6, 0], footFa: 0, ease: 'in', lean: 4.5 },
      { t: 11.8, head: -3 },
      { t: 13.2, ...LEAN },
    ],
  });

  // Helota przy pracy księcia: tarcza księcia oparta o nogi, obie dłonie na górnej obręczy; ociera czoło, przestępuje,
  // patrzy na pana.
  const HS = 0.92; // tarcza księcia w u heloty (wielka aspis przy małym słudze)
  const RIM = [1.6, -15.9];
  const HREST = { hip: [-0.2, -15.45], lean: 4, head: 2, footN: [1.6, 0], footNa: 0, footF: [-2.2, 0], footFa: 0, handN: RIM, handNa: -20, handF: [0.6, -15.6], handFa: -30 };
  R.clip('esc-guard-h', {
    act: 'forge',
    selector: `${AT_W} ${SLOT('a')}${HEL}`,
    dur: 10.4,
    props: { aspis: { z: 'propsF', svg: grounded(1.6, HS, -9) } },
    keys: [
      { t: 0, ...HREST },
      { t: 1.6, head: 6 },
      { t: 2.8, head: -3, lean: 2 },
      // ociera czoło przedramieniem i wraca na obręcz
      { t: 3.6, handN: [3.3, -27.6], handNa: 150, head: 4, lean: 3, ease: 'inout' },
      { t: 4.1, handN: [2.6, -28.4], handNa: 165 },
      { t: 4.6, handN: [3.3, -27.6], handNa: 150 },
      { t: 5.6, handN: RIM, handNa: -20, head: 2, lean: 4 },
      { t: 6.6, hip: [0.4, -15.45] },
      { t: 7.0, footF: [-2.8, -1.1], footFa: 18, ease: 'out' },
      { t: 7.4, footF: [-1.8, 0], footFa: 0, ease: 'in' },
      { t: 8.6, hip: [-0.2, -15.45], head: 8 },
      { t: 9.4, footF: [-2.4, -0.9], footFa: 12, ease: 'out' },
      { t: 9.8, footF: [-2.2, 0], footFa: 0, ease: 'in', head: 3 },
      { t: 10.4, ...HREST },
    ],
  });

  // ---------- Pałac: klęczą za królem ----------
  // Dalsze kolano na ziemi (palce wbite), bliższa stopa płasko; drzewce pionowo przed kolanem, dłoń na nim, głowa
  // pochylona. alert: ta sama poza, głowa podniesiona, częściej zerka na Pałac.
  const FOOT_TOE = [3.25, 1.1];
  const tuck = (kx, ky, a) => {
    const ay = -(FOOT_TOE[0] * Math.sin(a * rad) + FOOT_TOE[1] * Math.cos(a * rad));
    const ax = kx - Math.sqrt(B.shin ** 2 - (ay - ky) ** 2);
    return [[rd(ax - B.ankle * Math.sin(a * rad)), rd(ay + B.ankle * Math.cos(a * rad))], a];
  };
  const KHIP = [-0.9, -8.7];
  const [tF, tA] = tuck(KHIP[0] + B.hipF[0], KHIP[1] + B.thigh, 75);
  const KNEEL = { hip: KHIP, footN: [6.0, 0], footNa: 0, footF: tF, footFa: tA };
  const PK = GEO.POLE.kneel;
  const kneelKeys = (alert, poleHand) => {
    const hand = (y) => (poleHand ? onPole(PK, y) : {});
    const bow = alert ? { lean: 3, head: -3 } : { lean: 9, head: 17 };
    return alert ? [
      { t: 0, ...KNEEL, ...bow, ...hand(-16.4), handF: [-1.2, -9.6], handFa: 10 },
      { t: 1.8, head: -12, lean: 1 },
      { t: 3.0, head: -4, lean: 3 },
      { t: 4.4, head: 4 },
      { t: 5.6, head: -10, lean: 2, ...hand(-17.2) },
      { t: 7.2, head: -3, lean: 3, ...hand(-16.4) },
      { t: 8.0, head: 0 },
      { t: 9.6, head: -6 },
      { t: 12, ...KNEEL, ...bow, ...hand(-16.4), handF: [-1.2, -9.6], handFa: 10 },
    ] : [
      { t: 0, ...KNEEL, ...bow, ...hand(-16.4), handF: [-1.2, -9.6], handFa: 10 },
      { t: 4.0, head: 13, lean: 8 },
      { t: 6.4, head: 19, lean: 10 },
      { t: 9.6, head: 7, lean: 6, ...hand(-17.0) },
      { t: 11.6, head: 15, lean: 9, ...hand(-16.4) },
      { t: 16, ...KNEEL, ...bow, ...hand(-16.4), handF: [-1.2, -9.6], handFa: 10 },
    ];
  };
  const kneel = (name, s, who, alert, props, poleHand = true) => R.clip(name, {
    act: 'palace',
    selector: `${H}.act-palace${alert ? '.alert' : ':not(.alert)'} ${SLOT(s)}${who}`,
    dur: alert ? 12 : 16,
    props,
    keys: kneelKeys(alert, poleHand),
  });
  for (const alert of [false, true]) {
    const sfx = alert ? '-alert' : '';
    kneel(`esc-kneel-a${sfx}`, 'a', HIP, alert, undefined);
    kneel(`esc-kneel-b${sfx}`, 'b', HIP, alert, { dory: planted(PK) });
  }
  // Helota klęczy z tarczą księcia opartą o kolano, bliższa dłoń na obręczy.
  const HKNEEL = (alert) => [
    { t: 0, ...KNEEL, lean: alert ? 4 : 10, head: alert ? -2 : 16, handN: [5.6, -14.4], handNa: -30, handF: [-1.2, -9.6], handFa: 10 },
    { t: alert ? 2.4 : 5.0, head: alert ? -10 : 10 },
    { t: alert ? 5.2 : 9.0, head: alert ? 2 : 18 },
    { t: alert ? 12 : 16, ...KNEEL, lean: alert ? 4 : 10, head: alert ? -2 : 16, handN: [5.6, -14.4], handNa: -30, handF: [-1.2, -9.6], handFa: 10 },
  ];
  for (const alert of [false, true]) {
    R.clip(`esc-kneel-h${alert ? '-alert' : ''}`, {
      act: 'palace',
      selector: `${H}.act-palace${alert ? '.alert' : ':not(.alert)'} ${SLOT('a')}${HEL}`,
      dur: alert ? 12 : 16,
      props: { aspis: { z: 'propsF', svg: grounded(6.6, HS * 0.96, -4) } },
      keys: HKNEEL(alert),
    });
  }

  // ---------- obóz: warta nad śpiącym ----------
  // Hippeus A stoi na warcie z dory (sztandar w obozie schowany, standard.js), ciężar powoli z nogi na nogę (16 s),
  // rozgląda się w mrok, raz przeciąga plecy. Helota w obozie też czuwa, z tarczą księcia przy nogach.
  const WATCH = { ...STAND, hip: [-0.1, -15.5], lean: 1.5, head: -4, footN: [2.6, 0], footF: [-2.2, 0], ...onPole(PW, -19.0), handF: [-1.6, -15.0], handFa: 6 };
  R.clip('esc-watch-a', {
    act: 'camp',
    selector: `${H}.act-camp ${SLOT('a')}${HIP}`,
    dur: 16,
    props: { dory: planted(PW) },
    keys: [
      { t: 0, ...WATCH },
      { t: 2.6, head: -10 },
      { t: 4.8, hip: [0.6, -15.48], head: -2 },
      { t: 6.4, head: 6, lean: 3 },
      // przeciąga się: plecy w tył, głowa w górę, dłoń wyżej na drzewcu
      { t: 8.2, lean: -3, head: -14, ...onPole(PW, -21.4) },
      { t: 9.4, lean: 1.5, head: -4, ...onPole(PW, -19.0) },
      { t: 11.2, hip: [-0.4, -15.5], head: -8 },
      { t: 12.6, footN: [3.2, -1.1], footNa: -14, ease: 'out' },
      { t: 13.0, footN: [2.6, 0], footNa: 0, ease: 'in' },
      { t: 16, ...WATCH },
    ],
  });
  R.clip('esc-watch-h', {
    act: 'camp',
    selector: `${H}.act-camp ${SLOT('a')}${HEL}`,
    dur: 16,
    props: { aspis: { z: 'propsF', svg: grounded(1.6, HS, -9) } },
    keys: [
      { t: 0, ...HREST, head: 6 },
      { t: 4.0, head: -4, lean: 2 },
      { t: 7.0, hip: [0.4, -15.45], head: 10, lean: 5 },
      { t: 11.0, head: 1 },
      { t: 13.0, hip: [-0.2, -15.45] },
      { t: 16, ...HREST, head: 6 },
    ],
  });
})();
