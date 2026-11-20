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
  const SH_N = [4, -21];
  const HM = mMul(mMove(-NECK[0], -NECK[1]), D.HEAD_M); // głowa: świat → układ szyi
  const TM = mMul(mMove(-NECK[0], -NECK[1]), D.HAT_M); // naparstek
  const W = (d) => toBone(d, WAIST);
  const Hd = (d) => pathT(d, HM);
  const far = (c) => c.side === 'F';
  const skinOf = (c) => (far(c) ? shade(c.look.skin, -0.06) : c.look.skin);
  const DARK = '<path d="__D__" fill="rgba(58,36,64,.14)"/>'; // nakładka dalszej strony
  const dark = (c, d) => (far(c) ? DARK.replace('__D__', d) : '');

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
    svg: (c) => `<path class="nln" d="${TORSO}" fill="url(#n-ln)" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/><path d="${TORSO}"${OV} fill-opacity=".6"/>`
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
    svg: (c) => `<path class="nln" d="${APRON}" fill="url(#n-ln)" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/><path d="${APRON}"${OV} fill-opacity=".6"/>`
      + `<path d="${APRON_LINES}" fill="none" stroke="#b39b78" stroke-width=".38" stroke-opacity=".7" stroke-linecap="round"/>`
      + (c.hero ? POCKETS_H : POCKETS_P),
  };

  // ---------- głowa: włosy, ucho, twarz, oczy (otwarte .neye, zamknięte .nzz), grzywka ----------
  const HEAD = Hd(D.HEAD);
  const EAR = Hd(D.EAR);
  const HAIR = {};
  const hairOf = (style) => (HAIR[style] ||= (() => {
    const h = D.hairOf(style);
    return { mass: Hd(h.mass), lines: Hd(h.lines), tie: h.tie ? Hd(h.tie) : '', bangs: Hd(D.BANGS[style]) };
  })());
  const EYES = Hd(ell([[2.45, -26.3, 0.74, 0.94], [4.95, -26.2, 0.6, 0.84]]));
  const GLINT = Hd(ell([[2.46, -26.78, 0.26, 0.24], [4.96, -26.64, 0.2, 0.19]]));
  const SHUT = Hd('M1.75,-26.15 Q2.45,-25.45 3.15,-26.15 M4.4,-26.05 Q4.95,-25.5 5.5,-26.05');
  const BROWS = Hd('M1.6,-28.15 Q2.45,-28.75 3.3,-28.3 M4.3,-28.4 Q4.95,-28.75 5.6,-28.2');
  const CHEEKS = Hd(ell([[1.9, -24.6, 1.1], [5.3, -24.7, 0.75]]));
  const FRECK = Hd(ell([[1.4, -25.2, 0.14], [2, -24.9, 0.13], [2.65, -25.25, 0.12], [4.5, -25.3, 0.12], [5.1, -25.05, 0.12]]));
  const NOSE = Hd(`${ell([[5.85, -25.25, 0.8, 0.66]])} ${D.EARIN}`);
  const MOUTH = Hd('M3.25,-23.55 Q3.95,-22.95 4.65,-23.55');
  const head = {
    ol: (c) => `${HEAD} ${EAR} ${hairOf(c.look.style).mass}`,
    svg: (c) => {
      const { skin, skinD, hair, hairD, style, freckles } = c.look;
      const h = hairOf(style);
      return `<path d="${h.mass}" fill="${hair}" stroke="${hairD}" stroke-width="1" stroke-linejoin="round" paint-order="stroke"/><path d="${h.mass}"${OV}/>`
        + `<path d="${h.lines}" fill="none" stroke="${hairD}" stroke-width=".36" stroke-linecap="round" stroke-opacity=".7"/>`
        + (h.tie ? `<path d="${h.tie}" fill="none" stroke="#c3549d" stroke-width="1" stroke-linecap="round"/>` : '')
        + `<path d="${EAR}" fill="${skin}" stroke="${skinD}" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/>`
        + `<path d="${HEAD}" fill="${skin}" stroke="${skinD}" stroke-width=".9" paint-order="stroke"/><path d="${HEAD}"${OV}/>`
        + `<path class="neye" d="${EYES}" fill="#2a1a12"/><path class="neye" d="${GLINT}" fill="#fff"/>`
        + `<path class="nzz" d="${SHUT}" fill="none" stroke="#2a1a12" stroke-width=".45" stroke-linecap="round"/>`
        + `<path d="${BROWS}" fill="none" stroke="${hairD}" stroke-width=".42" stroke-linecap="round"/>`
        + `<path d="${CHEEKS}" fill="#f08a74" fill-opacity=".42"/>`
        + (freckles ? `<path d="${FRECK}" fill="#9c5636" fill-opacity=".55"/>` : '')
        + `<path d="${NOSE}" fill="${shade(skin, -0.07)}" stroke="${skinD}" stroke-width=".3"/>`
        + `<path d="${MOUTH}" fill="none" stroke="#8b3d2c" stroke-width=".42" stroke-linecap="round"/>`
        + `<path d="${h.bangs}" fill="${hair}" stroke="${hairD}" stroke-width=".34" stroke-linejoin="round"/>`;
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
  const CAPE_S = toBone(D.CAPE_S, SH_N);
  const capeS = {
    ol: CAPE_S,
    svg: (c) => `<path d="${CAPE_S}" fill="${c.team}" stroke="${c.teamD}" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/><path d="${CAPE_S}"${OV}/>`,
  };

  // ---------- slot ładunku i flaga w dłoni (treść daje rig.js: NapRig.tool, NapRig.flagHeld) ----------
  const cargo = { svg: (c) => (c.pass === 'ol' ? '' : `<g class="tool np-load">${window.NapRig?.tool?.(c.toolKey) || ''}</g>`) };
  const flagHeld = { svg: (c) => (c.pass === 'ol' ? '' : `<g class="np-flag-held">${window.NapRig?.flagHeldOf?.(c) || ''}</g>`) };

  P.sets.base = {
    ...(P.sets.base || {}),
    torso, apron, skirt: { svg: '' }, head, thimble, ua, fa, hand, thigh, shin, foot, cape, capeS, cargo, flagHeld,
  };
})();
