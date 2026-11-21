'use strict';
// Naparstkowo: części statusu „modest” (zestaw base, dzisiejszy wygląd skrzata; spec §A.2). Każda część rysuje się
// w układzie swojej kości (staw w 0,0, kość zwisa w +y) i ma dwie wersje: ol (sam kształt do przebiegu obrysów,
// rysuje go rig.js jako OLS) i svg (wypełnienie). Projektant i pomocnik różnią się częściami (ctx.hero), a strona
// dalsza (ctx.side 'F') jest o ton ciemniejsza. Ziarno postaci daje skórę, włosy, fryzurę i piegi (ctx.look).
// Pola ctx: patrz nagłówek rig.js (HOW TO).
(() => {
  const D = window.NpDraw;
  if (!D) return;
  const { pathT, toBone, mMul, mMove, ell, r2, xy, OV, INK, SEP, SEP2, olX, shade } = D;
  const P = (window.NP_RIG_PARTS ||= { sets: {}, props: {} });
  P.sets ||= {};
  P.props ||= {};

  // Stawy w pozie stojącej (świat): z nich przenosimy dawne ścieżki do układów kości.
  const WAIST = [0.3, -15];
  const NECK = [1.2, -21.5];
  const HM = mMul(mMove(-NECK[0], -NECK[1]), D.HEAD_M); // głowa: świat → układ szyi
  const TM = mMul(mMove(-NECK[0], -NECK[1]), D.HAT_M); // naparstek
  const W = (d) => toBone(d, WAIST);
  const Hd = (d) => pathT(d, HM);
  const far = (c) => c.side === 'F';
  const skinOf = (c) => (far(c) ? shade(c.look.skin, -0.06) : c.look.skin);
  const DARK = '<path d="__D__" fill="rgba(58,36,64,.14)"/>'; // nakładka dalszej strony
  const dark = (c, d) => (far(c) ? DARK.replace('__D__', d) : '');

  // Len fartucha skrzata modest w jednym z czterech odcieni z ziarna (look.cloth): kremowy (gradient n-ln, dawny
  // znacznik bez zmian), szałwiowy, różany, szaroniebieski; tłum na mapie nie jest już rzędem identycznych fartuchów.
  // Inne statusy (i ich części zbudowane na bazie) zostają przy kremowym lnie.
  const CLOTH = [null, '#c3cca6', '#e8bfb2', '#bcc8d2'];
  const linen = (c, d) => {
    const k = c.tier === 'modest' ? (c.look.cloth || 0) % CLOTH.length : 0;
    return k ? `<path d="${d}" fill="${CLOTH[k]}"` : `<path class="nln" d="${d}" fill="url(#n-ln)"`;
  };

  // ---------- tułów: napierśnik, pasek, szalik albo kołnierzyk, cień pod brodą ----------
  const TORSO = W(D.torsoD);
  const TORSO_LINES = W(`M-1.7,-22.4 C-2.05,-20.3 -2.3,-18.2 -2.5,-16 M3.5,-22.4 C3.8,-20.3 4,-18.2 4.15,-16 ${ell([[1.15, -20.4, 0.12], [1.1, -18.2, 0.12]])}`);
  const BELT = W('M-5.25,-15.7 L6.05,-15.7 L6.15,-14.2 L-5.35,-14.2 Z');
  const BUCKLE = 'M.6,-15.9 h1.1 q.3,0 .3,.3 v1.3 q0,.3 -.3,.3 h-1.1 q-.3,0 -.3,-.3 v-1.3 q0,-.3 .3,-.3 Z';
  const CHIN = W(pathT('M-2.7,-22.95 Q1.3,-19.5 5.15,-22.7 Q1.3,-21.15 -2.7,-22.95 Z', D.HEAD_M));
  // szalik z centymetra krawieckiego (projektant): dwa kremowe końce z koralowymi kreskami, bez cyfr
  const strip = (x1, y1, x2, y2) => `M${r2(x1 - 0.95)},${y1} L${r2(x1 + 0.95)},${y1} L${r2(x2 + 0.95)},${y2} L${r2(x2 - 0.95)},${y2} Z`;
  let ticks = '';
  for (const [x1, y1, x2, y2, sd] of [[-2.4, -23.2, -3.3, -12.9, -1], [3.4, -23.2, 4.3, -13.9, 1]]) {
    for (let k = 0.06; k < 0.98; k += 0.085) {
      const big = Math.round(k / 0.085) % 4 === 0;
      const x = x1 + (x2 - x1) * k + sd * 0.95;
      ticks += `M${r2(x)},${r2(y1 + (y2 - y1) * k)} l${r2(-sd * (big ? 1.05 : 0.55))},0`;
    }
  }
  const SCARF = W(`${strip(-2.4, -23.2, -3.3, -12.9)} ${strip(3.4, -23.2, 4.3, -13.9)}`);
  const SCARF_TICKS = W(ticks);
  const COLLAR = W('M-2.8,-23.4 L-.4,-20.9 L1.1,-22.3 L2.6,-20.9 L4.9,-23.3 Q1,-24.4 -2.8,-23.4 Z');
  const torso = {
    ol: TORSO,
    svg: (c) => `${linen(c, TORSO)} stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/><path d="${TORSO}"${OV} fill-opacity=".6"/>`
      + `<path d="${TORSO_LINES}" fill="none" stroke="#b39b78" stroke-width=".38" stroke-opacity=".7" stroke-linecap="round"/>`
      + `<path d="${BELT}" fill="#7a5236" stroke="#4e321f" stroke-width=".3"/>`
      + (c.hero
        ? `<path d="${SCARF}" fill="#f7eed6" stroke="#9c7f58" stroke-width=".34" stroke-linejoin="round"/><path d="${SCARF_TICKS}" stroke="#e8705a" stroke-width=".34"/>`
          + `<path d="${W(`${BUCKLE} ${ell([[-0.2, -14.3, 0.6]])}`)}" fill="none" stroke="#e0b860" stroke-width=".45"/>`
        : `<path d="${COLLAR}" fill="#f9f4e8" stroke="${SEP}" stroke-width=".38" stroke-linejoin="round"/><path d="${W(BUCKLE)}" fill="none" stroke="#e0b860" stroke-width=".45"/>`)
      + `<path d="${CHIN}" fill="#3a2440" fill-opacity=".17"/>`,
  };

  // ---------- dół fartucha: len, fastryga przy rąbku, fałdy, kieszenie z ołówkami, wachlarz próbek ----------
  const APRON = W(D.apronD);
  let stitch = '';
  for (let t = 0.02; t < 0.97; t += 0.07) {
    const q = (u) => [(1 - u) ** 2 * -5.6 + 2 * (1 - u) * u * 0.4 + u * u * 6.45, (1 - u) ** 2 * -9.95 + 2 * (1 - u) * u * -9.25 + u * u * -9.95];
    stitch += `M${xy(q(t))} L${xy(q(t + 0.04))}`;
  }
  const APRON_LINES = W(`M-2.5,-14.1 C-2.9,-12.6 -3.25,-11.2 -3.55,-9.8 M3,-14 C3.4,-12.6 3.75,-11.2 4.1,-9.8 M.5,-13.9 C.46,-12.5 .45,-11 .45,-9.5 ${stitch}`);
  const pocket = (x, y, w, h) => `M${x},${y} L${r2(x + w)},${y} L${r2(x + w - 0.2)},${r2(y + h)} Q${r2(x + w / 2)},${r2(y + h + 0.5)} ${r2(x + 0.2)},${r2(y + h)} Z`;
  const pen = (x, y, len) => `M${r2(x - 0.31)},${r2(y)} L${r2(x - 0.16)},${r2(y - len)} L${r2(x + 0.46)},${r2(y - len)} L${r2(x + 0.31)},${r2(y)} Z`;
  const POCKETS_H = `<path d="${W(`${pocket(-4.9, -13.9, 3.6, 3)} ${pocket(1.3, -13.7, 3.9, 3.2)}`)}" fill="#f1e8d6" stroke="${SEP2}" stroke-width=".35"/>`
    + `<path d="${W(`${pen(-4, -13.9, 2)} M-.9,-13.9 l1.4,3.4 l-2.6,.5 z`)}" fill="#f17b65" stroke="#9c4a39" stroke-width=".2"/>`
    + `<path d="${W(`${pen(3.7, -13.7, 1.8)} M-.3,-13.9 l1.9,2.9 l-2.1,1.3 z`)}" fill="#c3549d" stroke="#7d2f63" stroke-width=".2"/>`
    + `<path d="${W(pen(-3.1, -13.9, 1.6))}" fill="#4a4f6a" stroke="#2c2f40" stroke-width=".2"/><path d="${W(pen(-2.2, -13.9, 2.1))}" fill="#d7a148" stroke="#8a6526" stroke-width=".2"/>`
    + `<path d="${W(`${pen(2.4, -13.7, 1.5)} M.1,-13.9 l2.6,1.7 l-1.5,2.1 z M-1.9,-13.6 L-.6,-14.8 L-.3,-13.1 Z`)}" fill="#7f549e" stroke="#4d3366" stroke-width=".2"/>`;
  const POCKETS_P = `<path d="${W(pocket(-4.8, -13.6, 3.4, 2.9))}" fill="#f1e8d6" stroke="${SEP2}" stroke-width=".35"/>`
    + `<path d="${W(pen(-3.9, -13.6, 1.8))}" fill="#d7a148" stroke="#8a6526" stroke-width=".2"/><path d="${W(pen(-2.9, -13.6, 1.5))}" fill="#f17b65" stroke="#9c4a39" stroke-width=".2"/>`;
  const apron = {
    ol: APRON,
    svg: (c) => `${linen(c, APRON)} stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/><path d="${APRON}"${OV} fill-opacity=".6"/>`
      + `<path d="${APRON_LINES}" fill="none" stroke="#b39b78" stroke-width=".38" stroke-opacity=".7" stroke-linecap="round"/>`
      + (c.hero ? POCKETS_H : POCKETS_P),
  };

  // ---------- głowa w trzech częściach tej samej kości: włosy z uchem i czaszką (head), twarz (face, kość stylu
  // face), grzywka (bangs, kość bangs nad twarzą). Rysy są osobno od fryzury, więc osiem twarzy nie mnoży się przez
  // cztery fryzury (malunek: 4 głowy, 8 twarzy, 4 grzywki); kości face i bangs nie mają kanału (0 animacji).
  const HEAD = Hd(D.HEAD);
  const EAR = Hd(D.EAR);
  const EARIN = Hd(D.EARIN);
  const HAIR = {};
  const hairOf = (style) => (HAIR[style] ||= (() => {
    const h = D.hairOf(style);
    return { mass: Hd(h.mass), lines: Hd(h.lines), tie: h.tie ? Hd(h.tie) : '', bangs: Hd(D.BANGS[style]) };
  })());
  const head = {
    ol: (c) => `${HEAD} ${EAR} ${hairOf(c.look.style).mass}`,
    svg: (c) => {
      const { skin, skinD, hair, hairD, style } = c.look;
      const h = hairOf(style);
      return `<path d="${h.mass}" fill="${hair}" stroke="${hairD}" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/><path d="${h.mass}"${OV}/>`
        + `<path d="${h.lines}" fill="none" stroke="${hairD}" stroke-width=".36" stroke-linecap="round" stroke-opacity=".7"/>`
        + (h.tie ? `<path d="${h.tie}" fill="none" stroke="#c3549d" stroke-width="1" stroke-linecap="round"/>` : '')
        + `<path d="${EAR}" fill="${skin}" stroke="${skinD}" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/>`
        + `<path d="${EARIN}" fill="${shade(skin, -0.07)}" stroke="${skinD}" stroke-width=".3"/>`
        + `<path d="${HEAD}" fill="${skin}" stroke="${skinD}" stroke-width=".9" paint-order="stroke"/><path d="${HEAD}"${OV}/>`;
    },
  };
  const bangs = { svg: (c) => `<path d="${hairOf(c.look.style).bangs}" fill="${c.look.hair}" stroke="${c.look.hairD}" stroke-width=".34" stroke-linejoin="round"/>` };

  // Twarz: czaszka w kolorze skóry (przykrywa malowaną czaszkę głowy, żeby twarz i jej tło były jednym malunkiem)
  // i rysy wariantu c.look.face (NpDraw.FACES). Oczy otwarte mają klasę neye, zamknięte nzz (sen w obozie: rig.js
  // lidsOf bierze z nich powieki).
  const P_EYES = [[2.45, -26.3, 0.74, 0.94], [4.95, -26.2, 0.6, 0.84]];
  const eyes = (k = 1, dy = 0) => Hd(ell(P_EYES.map(([x, y, rx, ry]) => [x, y + dy, rx * k, ry * k])));
  const glint = (k = 1, dy = 0) => Hd(ell([[2.46, -26.78 + dy, 0.26 * k, 0.24 * k], [4.96, -26.64 + dy, 0.2 * k, 0.19 * k]]));
  const SHUT = Hd('M1.75,-26.15 Q2.45,-25.45 3.15,-26.15 M4.4,-26.05 Q4.95,-25.5 5.5,-26.05');
  const BROWS = Hd('M1.6,-28.15 Q2.45,-28.75 3.3,-28.3 M4.3,-28.4 Q4.95,-28.75 5.6,-28.2');
  const BROWS_UP = Hd('M1.55,-28.5 Q2.45,-29.35 3.3,-28.75 M4.3,-28.85 Q4.95,-29.25 5.65,-28.6');
  const BROWS_FLAT = Hd('M1.6,-28.25 L3.3,-28.35 M4.3,-28.4 L5.6,-28.3');
  const BROWS_BUSHY = Hd('M1.2,-27.85 Q1.6,-29.05 2.5,-29.05 Q3.4,-29.1 3.75,-28.35 Q2.6,-28.6 1.2,-27.85 Z M4.05,-28.3 Q4.4,-29.1 5.1,-29.05 Q5.8,-29 6.05,-28.1 Q5.2,-28.55 4.05,-28.3 Z');
  const CHEEKS = Hd(ell([[1.9, -24.6, 1.1], [5.3, -24.7, 0.75]]));
  const CHEEKS_BIG = Hd(ell([[1.8, -24.5, 1.35, 1.05], [5.25, -24.65, 0.9, 0.75]]));
  const FRECK = Hd(ell([[1.2, -25.1, 0.15], [1.75, -24.75, 0.14], [2.3, -25.2, 0.13], [2.85, -24.85, 0.12], [4.45, -25.3, 0.12], [5.05, -25.0, 0.13], [5.55, -25.35, 0.11]]));
  const NOSE = Hd(ell([[5.85, -25.25, 0.8, 0.66]]));
  const NOSE_BIG = Hd(ell([[5.95, -25.15, 1.0, 0.82]]));
  const MOUTH = Hd('M3.25,-23.55 Q3.95,-22.95 4.65,-23.55');
  const MOUTH_S = Hd('M3.55,-23.5 Q4,-23.15 4.45,-23.5');
  const GRIN = Hd('M2.7,-23.75 Q4,-23.45 5.15,-23.85 Q4.9,-22.3 3.95,-22.25 Q2.95,-22.3 2.7,-23.75 Z');
  const TEETH = Hd('M2.95,-23.68 L3.85,-23.6 L3.8,-23.05 L3.05,-23.1 Z M4.15,-23.6 L4.95,-23.75 L4.85,-23.15 L4.2,-23.05 Z');
  const OPEN = Hd('M3,-23.7 Q4,-23.4 4.95,-23.75 Q4.75,-22.55 3.95,-22.5 Q3.15,-22.55 3,-23.7 Z');
  const TONGUE = Hd('M3.45,-22.85 Q3.95,-23.25 4.5,-22.9 Q4.1,-22.5 3.95,-22.5 Q3.7,-22.52 3.45,-22.85 Z');
  const OH = Hd(ell([[4.05, -23.35, 0.38, 0.44]]));
  const LIPS = Hd('M3.2,-23.55 Q3.6,-23.85 3.95,-23.55 Q4.3,-23.85 4.7,-23.55 Q4,-22.85 3.2,-23.55 Z');
  const HAPPY = Hd('M1.72,-26.05 Q2.45,-27.25 3.18,-26.05 Q2.45,-26.65 1.72,-26.05 Z M4.42,-25.95 Q4.95,-27.05 5.48,-25.95 Q4.95,-26.5 4.42,-25.95 Z');
  const LIDS = Hd('M1.7,-26.35 Q1.75,-27.35 2.45,-27.35 Q3.2,-27.35 3.2,-26.35 Q2.45,-26.6 1.7,-26.35 Z M4.35,-26.25 Q4.4,-27.15 4.95,-27.15 Q5.55,-27.15 5.55,-26.25 Q4.95,-26.5 4.35,-26.25 Z');
  const LID_LINE = Hd('M1.7,-26.35 Q2.45,-26.6 3.2,-26.35 M4.35,-26.25 Q4.95,-26.5 5.55,-26.25');
  const LASHES = Hd('M1.75,-26.95 l-.55,-.3 M2.05,-27.25 l-.35,-.45 M2.5,-27.35 l-.05,-.5 M4.45,-26.85 l-.45,-.3 M4.75,-27.1 l-.25,-.42 M5.15,-27.1 l.05,-.45');
  const GLASSES = Hd(`${ell([[2.45, -26.3, 1.32, 1.3], [4.95, -26.2, 1.12, 1.18]])}`);
  const GL_BRIDGE = Hd('M3.77,-26.45 Q3.8,-26.8 3.84,-26.4 M1.13,-26.5 L-1.2,-27.1');
  const MOUSTACHE = Hd('M3.1,-23.75 Q3.6,-24.85 4.75,-24.55 Q5.5,-24.6 5.95,-24.25 Q6.5,-23.65 6.3,-23.2 Q5.85,-23.85 5.1,-23.75 Q4.6,-23.45 4.2,-23.75 Q3.6,-23.35 3.1,-23.75 Z');
  const BEARD = Hd('M-.2,-24.2 Q.6,-22.9 1.8,-22.75 Q3.2,-22.6 4.5,-22.9 Q5.5,-23.2 5.75,-23.95 Q6.1,-22.6 5.3,-21.75 Q4.6,-20.6 3.1,-20.55 Q1.4,-20.6 .4,-21.6 Q-.45,-22.6 -.2,-24.2 Z');
  const BEARD_L = Hd('M1.2,-22.2 q.2,.7 .6,1.1 M2.6,-22.1 q.1,.8 .3,1.3 M3.9,-22.2 q0,.7 .1,1.2');
  const MOUTH_B = Hd('M3.5,-23.25 Q4.05,-22.85 4.6,-23.3');
  const FACES = [
    // 0 kropki: okrągłe oczy z blaskiem, łagodny uśmiech
    { eyes: 'dot', brows: BROWS, mouth: 'smile' },
    // 1 wesołek: oczy-półksiężyce, otwarty uśmiech
    { eyes: 'happy', brows: BROWS_UP, mouth: 'open' },
    // 2 okularnik: druciane okulary, proste brwi, mały uśmiech
    { eyes: 'dot', k: 0.88, brows: BROWS_FLAT, mouth: 'small', glasses: true },
    // 3 dziadek: krzaczaste brwi, większy nos, wąs
    { eyes: 'dot', k: 0.8, dy: 0.15, brows: BROWS_BUSHY, bushy: true, mouth: 'none', nose: 'big', tache: true },
    // 4 piegus: uniesione brwi, piegi, szeroki uśmiech ze szczerbą
    { eyes: 'dot', brows: BROWS_UP, mouth: 'grin', freckles: true },
    // 5 śpioch: zaspane powieki, usta w kółeczko
    { eyes: 'sleepy', brows: BROWS_FLAT, mouth: 'oh' },
    // 6 rzęsy: większe oczy z rzęsami, duże rumieńce, usta w kokardkę, piegi
    { eyes: 'dot', k: 1.1, brows: BROWS, mouth: 'lips', lashes: true, cheeks: 'big', freckles: true },
    // 7 brodacz: krótka broda-szczotka, uśmiech nad brodą
    { eyes: 'dot', k: 0.92, brows: BROWS_BUSHY, bushy: true, mouth: 'beard', beard: true },
  ];
  D.FACES = FACES;
  const face = {
    svg: (c) => {
      const { skin, skinD, hair, hairD } = c.look;
      const f = FACES[(c.look.face || 0) % FACES.length];
      const k = f.k || 1;
      const dy = f.dy || 0;
      let s = `<path d="${HEAD}" fill="${skin}" stroke="${skinD}" stroke-width=".9" paint-order="stroke"/><path d="${HEAD}"${OV}/>`;
      s += `<path d="${f.cheeks === 'big' ? CHEEKS_BIG : CHEEKS}" fill="#f08a74" fill-opacity="${f.cheeks === 'big' ? '.5' : '.42'}"/>`;
      if (f.freckles) s += `<path d="${FRECK}" fill="#9c5636" fill-opacity=".55"/>`;
      if (f.beard) s += `<path d="${BEARD}" fill="${hair}" stroke="${hairD}" stroke-width=".34" stroke-linejoin="round"/><path d="${BEARD_L}" fill="none" stroke="${hairD}" stroke-width=".3" stroke-linecap="round"/>`;
      if (f.eyes === 'happy') s += `<path class="neye" d="${HAPPY}" fill="#2a1a12"/>`;
      else if (f.eyes === 'sleepy') s += `<path class="neye" d="${eyes()}" fill="#2a1a12"/><path class="neye" d="${glint(1, 0.25)}" fill="#fff"/><path d="${LIDS}" fill="${shade(skin, -0.05)}"/><path d="${LID_LINE}" fill="none" stroke="#2a1a12" stroke-width=".32" stroke-linecap="round"/>`;
      else s += `<path class="neye" d="${eyes(k, dy)}" fill="#2a1a12"/><path class="neye" d="${glint(k, dy)}" fill="#fff"/>`;
      if (f.lashes) s += `<path d="${LASHES}" fill="none" stroke="#2a1a12" stroke-width=".26" stroke-linecap="round"/>`;
      s += `<path class="nzz" d="${SHUT}" fill="none" stroke="#2a1a12" stroke-width=".45" stroke-linecap="round"/>`;
      s += f.bushy ? `<path d="${f.brows}" fill="${hairD}" stroke="${hairD}" stroke-width=".2" stroke-linejoin="round"/>` : `<path d="${f.brows}" fill="none" stroke="${hairD}" stroke-width=".42" stroke-linecap="round"/>`;
      s += `<path d="${f.nose === 'big' ? NOSE_BIG : NOSE}" fill="${shade(skin, -0.07)}" stroke="${skinD}" stroke-width=".3"/>`;
      if (f.mouth === 'smile') s += `<path d="${MOUTH}" fill="none" stroke="#8b3d2c" stroke-width=".42" stroke-linecap="round"/>`;
      else if (f.mouth === 'small') s += `<path d="${MOUTH_S}" fill="none" stroke="#8b3d2c" stroke-width=".4" stroke-linecap="round"/>`;
      else if (f.mouth === 'open') s += `<path d="${OPEN}" fill="#7a2e22" stroke="#5e2219" stroke-width=".22" stroke-linejoin="round"/><path d="${TONGUE}" fill="#e8705a"/>`;
      else if (f.mouth === 'grin') s += `<path d="${GRIN}" fill="#7a2e22" stroke="#5e2219" stroke-width=".22" stroke-linejoin="round"/><path d="${TEETH}" fill="#fbf3e6"/>`;
      else if (f.mouth === 'oh') s += `<path d="${OH}" fill="#7a2e22" stroke="#5e2219" stroke-width=".2"/>`;
      else if (f.mouth === 'lips') s += `<path d="${LIPS}" fill="#d9604e" stroke="#9c3a2c" stroke-width=".2" stroke-linejoin="round"/>`;
      else if (f.mouth === 'beard') s += `<path d="${MOUTH_B}" fill="none" stroke="#8b3d2c" stroke-width=".4" stroke-linecap="round"/>`;
      if (f.tache) s += `<path d="${MOUSTACHE}" fill="${hair}" stroke="${hairD}" stroke-width=".3" stroke-linejoin="round"/>`;
      if (f.glasses) s += `<path d="${GLASSES}" fill="#e8f2f4" fill-opacity=".18" stroke="#8a6a3f" stroke-width=".3" fill-rule="evenodd"/><path d="${GL_BRIDGE}" fill="none" stroke="#8a6a3f" stroke-width=".3" stroke-linecap="round"/>`;
      return s;
    },
  };

  // ---------- naparstek (osobna kość: zdejmuje się, a statusy podmieniają tylko jego) ----------
  // Projektant: mosiężny naparstek z koralową lampką na ramieniu z przegubem (świeci przy pracy, .nlamp). Pomocnik:
  // naparstek z wbitą krawiecką szpilką (główka świeci przy pracy). Grupa .hat: klipy i style chowają ją razem.
  const T = (d) => pathT(d, TM);
  const TH_H = D.thimble(1, -30.6, 9.6, 7, TM, [], [[4.65, -38.25, 1.3, 0.5]]);
  const TH_P = D.thimble(1, -30.6, 9, 6.4, TM, [[-2.15, -34.95, 0.24]]);
  const LAMP = `<path class="nlamp" d="${T(ell([[4.65, -37.8, 5, 3.6]]))}" fill="url(#n-lamp)"/>`
    + `<path d="${T('M1.4,-37.9 L1.3,-40.55 L4.55,-41.5 L4.65,-40.95 M.9,-40.55 a.4,.4 0 1,0 .8,0 a.4,.4 0 1,0 -.8,0')}" fill="none" stroke="#7a5420" stroke-width=".6" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<path class="nlp" d="${T('M2.45,-38.3 Q2.55,-40.9 4.65,-40.9 Q6.75,-40.9 6.85,-38.3 Q6.3,-37.8 5.75,-38.3 Q5.2,-37.8 4.65,-38.3 Q4.1,-37.8 3.55,-38.3 Q3,-37.8 2.45,-38.3 Z')}" fill="url(#n-lp)" stroke="#8e3a2b" stroke-width=".5" stroke-linejoin="round" paint-order="stroke"/>`;
  const [px, py] = D.mPt(TM, [-5.05, -38.95]);
  const PIN = `<circle class="nlamp" cx="${r2(px)}" cy="${r2(py)}" r="${r2(3.2 * 0.92)}" fill="url(#n-lamp)"/>`
    + `<path d="${T('M-2.1,-35 L-4.8,-38.6')}" stroke="#8f8b82" stroke-width=".52" stroke-linecap="round"/>`
    + `<circle class="npin" cx="${r2(px)}" cy="${r2(py)}" r=".92" fill="url(#n-pin)" stroke="#8c3f31" stroke-width=".28"/>`;
  const thimble = {
    ol: (c) => (c.hero ? TH_H : TH_P).ol,
    svg: (c) => `<g class="hat">${c.hero ? TH_H.fill + LAMP : TH_P.fill + PIN}</g>`,
  };

  // ---------- ręce: lniany rękaw z mankietem, przedramię, mitenka ----------
  const ua = {
    ol: D.SLEEVE,
    svg: (c) => (far(c) ? '' : olX(D.SLEEVE))
      + `<path class="ncy" d="${D.SLEEVE}" fill="url(#n-cy)" stroke="${INK}" stroke-width=".9" paint-order="stroke"/>`
      + `<path d="${D.CUFF}" fill="#f6efe1" stroke="${SEP2}" stroke-width=".32"/>${dark(c, `${D.SLEEVE} ${D.CUFF}`)}`,
  };
  const fa = {
    ol: D.FOREARM,
    svg: (c) => (far(c) ? '' : olX(D.FOREARM_OL)) + `<path d="${D.FOREARM}" fill="${skinOf(c)}" stroke="${c.look.skinD}" stroke-width=".45"/>`,
  };
  const hand = {
    ol: D.HAND,
    svg: (c) => (far(c) ? '' : olX(D.HAND)) + `<path d="${D.HAND}" fill="${skinOf(c)}" stroke="${c.look.skinD}" stroke-width=".45"/>`,
  };

  // ---------- nogi: śliwkowe pończochy, filcowe buciki z kokardką ----------
  const stock = (c) => ` fill="${D.STOCK[far(c) ? 1 : 0]}" stroke="#241b28" stroke-width=".45"`;
  const thigh = {
    ol: D.THIGH,
    svg: (c) => (far(c) ? '' : olX(D.THIGH)) + `<path d="${D.THIGH}"${stock(c)}/>`,
  };
  const shin = {
    ol: D.SHIN,
    svg: (c) => (far(c) ? '' : olX(D.SHIN_OL)) + `<path d="${D.SHIN}"${stock(c)}/><path d="${D.KNEE}" fill="#5c4a39"/>`,
  };
  const foot = {
    ol: D.SHOE,
    svg: (c) => (far(c) ? '' : olX(D.SHOE))
      + `<path d="${D.SHOE}" fill="${D.FELT[far(c) ? 1 : 0]}" stroke="#3f3024" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/>`
      + `<path d="${D.SOLE} ${D.BOW}" fill="#5c4a39"/>`,
  };

  // ---------- peleryna z filcowej próbki w kolorze drużyny ----------
  const CAPE = { true: toBone(D.capeD(true), D.CAPE_AT), false: toBone(D.capeD(false), D.CAPE_AT) };
  const FOLDS = { true: toBone(D.capeFolds(true), D.CAPE_AT), false: toBone(D.capeFolds(false), D.CAPE_AT) };
  const cape = {
    ol: (c) => CAPE[!!c.hero],
    svg: (c) => `<path class="ncape" d="${CAPE[!!c.hero]}" fill="${c.team}" stroke="${c.teamD}" stroke-width="1.2" stroke-linejoin="round" paint-order="stroke"/>`
      + `<path class="nsh" d="${CAPE[!!c.hero]}" fill="url(#n-sh)"/>`
      + `<path d="${FOLDS[!!c.hero]}" fill="none" stroke="${c.teamD}" stroke-width=".42" stroke-opacity=".5" stroke-linecap="round"/>`,
  };

  // ---------- slot ładunku i flaga w dłoni (treść daje rig.js: NapRig.tool, NapRig.flagHeld) ----------
  const cargo = { svg: (c) => (c.pass === 'ol' ? '' : `<g class="tool np-load">${window.NapRig?.tool?.(c.toolKey) || ''}</g>`) };
  const flagHeld = { svg: (c) => (c.pass === 'ol' ? '' : `<g class="np-flag-held">${window.NapRig?.flagHeldOf?.(c) || ''}</g>`) };

  P.sets.base = {
    ...(P.sets.base || {}),
    torso, apron, skirt: { svg: '' }, head, face, bangs, thimble, ua, fa, hand, thigh, shin, foot, cape, cargo, flagHeld,
  };
})();
