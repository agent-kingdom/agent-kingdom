'use strict';
// Naparstkowo: części statusu poor (Haiku, mini, lite; NP_RIG_PARTS.sets.poor; spec §B.1). Brakujący klucz bierze base.
//   naparstek  cynowo-stalowy (n-tin), wgnieciony z lewej u góry, kopułka niższa o 0,6, bez radełkowania na kopułce,
//              matowy rant; projektant: ogarek świeczki w kapslu (płomyk zapala się przy pracy, .nlamp), pomocnik: zgięta szpilka
//   fartuch    szary len, łata w kratkę na lewej połowie napierśnika, cerowanie krzyżykami, postrzępiony rąbek (nitki
//              co 0,8 u zamiast fastrygi); projektant dwie kieszenie z ogryzkiem ołówka, pomocnik jedna pusta
//   pas        sznurek (dwie skręcone linie, supeł z końcami); szyja bez szalika i kołnierzyka
//   stopy      wełniane skarpety bez bucików (śliwkowe, ściągacz, cera na pięcie); łatka na łokciu bliższego rękawa
// Ten plik zakłada też NP_RIG_PARTS.kit: wspólną geometrię statusów i strojów (rich.js, royal.js, sets.js jej używają).
(() => {
  const D = window.NpDraw;
  if (!D) return;
  const { pathT, toBone, mMul, mMove, ell, r2, xy, L, OV, INK, SEP2, olX, shade } = D;
  const P = (window.NP_RIG_PARTS ||= { sets: {}, props: {} });
  P.sets ||= {};

  // ================= wspólna geometria (kit) =================
  const WAIST = [0.3, -15];
  const NECK = [1.2, -21.5];
  const TM = mMul(mMove(-NECK[0], -NECK[1]), D.HAT_M); // naparstek: współrzędne rysunku naparstka → układ szyi
  const W = (d) => toBone(d, WAIST); // świat (poza stojąca) → układ pasa (tułów, fartuch)
  const T = (d) => pathT(d, TM);
  const far = (c) => c.side === 'F';
  const skinOf = (c) => (far(c) ? shade(c.look.skin, -0.06) : c.look.skin);
  // część statusu ctx.tier (z bazą jako zapasem): stroje czynności rysują ją i dokładają swoją nakładkę
  const tierPart = (c, key) => {
    const s = P.sets[c.tier === 'modest' ? 'base' : c.tier] || {};
    return s[key + (c.side || '')] || s[key] || P.sets.base[key + (c.side || '')] || P.sets.base[key];
  };
  const svgOf = (part, c) => (!part ? '' : typeof part.svg === 'function' ? part.svg(c) || '' : part.svg || '');
  const olOf = (part, c) => (!part ? '' : typeof part.ol === 'function' ? part.ol(c) || '' : part.ol || '');
  // Szal z centymetra krawieckiego owinięty dwa razy wokół szyi, długie końce do kolan z mosiężnymi okuciami
  // (rich: koralowe kreski, royal: złote). Bez cyfr. Zwraca { ol, svg } w układzie pasa.
  const band = (pts, w) => {
    const l = [];
    const r = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / n) * (w / 2);
      const ny = ((b[0] - a[0]) / n) * (w / 2);
      l.push([p[0] + nx, p[1] + ny]);
      r.push([p[0] - nx, p[1] - ny]);
    });
    return `M${L(l)} L${L(r.reverse())} Z`;
  };
  const ticksOn = (pts, w, every = 0.62) => {
    let d = '';
    let k = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(len / every));
      const nx = -(b[1] - a[1]) / len;
      const ny = (b[0] - a[0]) / len;
      for (let j = 0; j < n; j++, k++) {
        const t = j / n;
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t;
        const big = k % 5 === 0 ? 0.62 : 0.34;
        d += `M${r2(x + (nx * w) / 2)},${r2(y + (ny * w) / 2)} l${r2(-nx * w * big)},${r2(-ny * w * big)}`;
      }
    }
    return d;
  };
  // Górna część (owinięcie i końce do paska) siedzi na tułowiu, dolna (od paska do kolan, z okuciami) na fartuchu, więc
  // końce wiszą razem z fartuchem, a nie sterczą z pochylonego tułowia. Zwraca { ol, svg, low: { ol, svg } }.
  function tapeScarf(hero, tick = '#e8705a', ferrule = '#c99a45') {
    const wrapA = [[-3.1, -22.6], [-1.2, -21.5], [1.3, -21.2], [3.6, -21.7], [5.2, -22.7]];
    const wrapB = [[-3.3, -23.6], [-1.2, -22.7], [1.3, -22.4], [3.6, -22.8], [5.3, -23.7]];
    const lo = hero ? -7 : -8.6; // końce do kolan (pomocnik krótszy)
    const upL = [[-2.4, -22.2], [-3.1, -18], [-3.4, -14.2]];
    const upR = [[3.9, -21.9], [4.6, -17.6], [4.85, -14.2]];
    const lowL = [[-3.42, -15.2], [-3.6, -12.4], [-3.85, lo + 0.6]];
    const lowR = [[4.87, -15.2], [5.05, -12], [5.25, lo]];
    const w = 1.2;
    const paint = (list, extra = '') => {
      const shapes = list.map((p) => W(band(p, w)));
      const tk = list.map((p) => W(ticksOn(p, w))).join(' ');
      return {
        ol: shapes.join(' '),
        svg: shapes.map((d) => `<path d="${d}" fill="#f7eed6" stroke="#9c7f58" stroke-width=".34" stroke-linejoin="round"/>`).join('')
          + `<path d="${tk}" stroke="${tick}" stroke-width=".3"/>${extra}`,
      };
    };
    const ferr = [lowL, lowR].map((p) => {
      const [x, y] = p[p.length - 1];
      return W(`M${r2(x - 0.85)},${r2(y - 0.2)} h1.7 v1.15 h-1.7 Z`);
    }).join(' ');
    const up = paint([upL, upR, wrapB, wrapA], `<path d="${W(band([[-3.2, -22.9], [-1.2, -21.9], [1.3, -21.6], [3.6, -22.1], [5.2, -23.1]], 0.3))}" fill="#3a2440" fill-opacity=".14"/>`);
    const low = paint([lowL, lowR], `<path d="${ferr}" fill="${ferrule}" stroke="#6e4a1a" stroke-width=".26"/>`);
    low.ol += ` ${ferr}`;
    return { ...up, low };
  }
  // Mały punkt w polu (płaska figura) — cerowanie krzyżykiem.
  const cross = (x, y, s = 0.42) => `M${r2(x - s)},${r2(y - s)} L${r2(x + s)},${r2(y + s)} M${r2(x + s)},${r2(y - s)} L${r2(x - s)},${r2(y + s)}`;
  // Cera tkana: krótkie nitki w kratkę (czyta się jako łatanie, nie jako znak).
  const darn = (x, y, s = 0.55) => {
    let d = '';
    for (const k of [-1, 0, 1]) d += `M${r2(x - s)},${r2(y + k * s * 0.55)} h${r2(2 * s)} M${r2(x + k * s * 0.55)},${r2(y - s)} v${r2(2 * s)}`;
    return d;
  };
  const kit = { WAIST, NECK, TM, W, T, far, skinOf, tierPart, svgOf, olOf, band, ticksOn, tapeScarf, cross, darn };
  P.kit = kit;

  // ================= poor =================
  const TORSO = W(D.torsoD);
  const APRON = W(D.apronD);
  const GREY = '<path d="__D__" fill="#6f6a62" fill-opacity=".2"/>'; // szary len: n-ln przygaszony o ok. 8 %
  const grey = (d) => GREY.replace('__D__', d);

  // napierśnik: szwy, łata w kratkę z lewej (z fastrygą dookoła), cera krzyżykami, sznurek zamiast paska
  const TORSO_LINES = W('M-1.7,-22.4 C-2.05,-20.3 -2.3,-18.2 -2.5,-16 M3.5,-22.4 C3.8,-20.3 4,-18.2 4.15,-16');
  const PATCH = W('M-4.1,-21.6 L-.9,-21.9 L-.7,-18.1 L-4.3,-17.9 Z');
  let check = '';
  for (const x of [-3.3, -2.5, -1.7]) check += `M${x},-21.8 L${r2(x + 0.06)},-18`;
  for (const y of [-21, -20.1, -19.2]) check += `M-4.2,${y} L-.8,${r2(y - 0.05)}`;
  const CHECK = W(check);
  const PATCH_ST = W('M-3.8,-21.25 L-1.2,-21.5 M-1.15,-21.2 L-1,-18.5 M-1.3,-18.35 L-3.9,-18.25');
  const DARN_T = W(`${cross(2.6, -19.6, 0.36)} ${cross(3.3, -19.1, 0.36)} ${cross(2.9, -18.5, 0.36)}`);
  // sznurek: dwie skręcone linie i supeł z dwoma końcami
  let twist = '';
  for (let x = -5.2; x < 5.9; x += 0.7) twist += `M${r2(x)},-15.35 Q${r2(x + 0.35)},-14.65 ${r2(x + 0.7)},-15.25 `;
  const CORD = W('M-5.25,-15.05 Q.4,-14.8 6.1,-15.05');
  const CORD2 = W(twist);
  const KNOT = W(`${ell([[1.4, -15, 0.62, 0.5]])} M1.2,-14.6 Q.9,-13.6 1.2,-12.6 M1.7,-14.6 Q2.2,-13.7 2.1,-12.9`);
  const torso = {
    ol: TORSO,
    svg: (c) => `<path class="nln" d="${TORSO}" fill="url(#n-ln)" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/>${grey(TORSO)}<path d="${TORSO}"${OV} fill-opacity=".6"/>`
      + `<path d="${TORSO_LINES}" fill="none" stroke="#a29a88" stroke-width=".38" stroke-opacity=".7" stroke-linecap="round"/>`
      + `<path d="${PATCH}" fill="#efe3c6" stroke="${SEP2}" stroke-width=".3"/><path d="${CHECK}" stroke="${c.hero ? '#b75a49' : '#7d6aa0'}" stroke-width=".32" stroke-opacity=".75"/>`
      + `<path d="${PATCH_ST}" fill="none" stroke="#5c4a39" stroke-width=".22" stroke-dasharray=".5 .35"/>`
      + `<path d="${DARN_T}" stroke="#7d6a55" stroke-width=".26" stroke-linecap="round"/>`
      + `<path d="${CORD}" fill="none" stroke="#7d6648" stroke-width=".95" stroke-linecap="round"/><path d="${CORD2}" fill="none" stroke="#c9b28a" stroke-width=".32"/>`
      + `<path d="${KNOT}" fill="#b39b78" stroke="#6e5a40" stroke-width=".3" stroke-linecap="round"/>`
      + `<path d="${W(pathT('M-2.7,-22.95 Q1.3,-19.5 5.15,-22.7 Q1.3,-21.15 -2.7,-22.95 Z', D.HEAD_M))}" fill="#3a2440" fill-opacity=".17"/>`,
  };

  // dół fartucha: szary len, fałdy, postrzępiony rąbek (nitki co 0,8 u), cerowanie, kieszenie
  const q = (u) => [(1 - u) ** 2 * -5.6 + 2 * (1 - u) * u * 0.4 + u * u * 6.45, (1 - u) ** 2 * -9.95 + 2 * (1 - u) * u * -9.25 + u * u * -9.95];
  let fray = '';
  for (let t = 0.03, i = 0; t < 0.98; t += 0.8 / 12.4, i++) {
    const [x, y] = q(t);
    fray += `M${r2(x)},${r2(y + 0.45)} l${r2(((i % 3) - 1) * 0.18)},${r2(0.55 + (i % 2) * 0.35)}`;
  }
  const FRAY = W(fray);
  const APRON_LINES = W('M-2.5,-14.1 C-2.9,-12.6 -3.25,-11.2 -3.55,-9.8 M3,-14 C3.4,-12.6 3.75,-11.2 4.1,-9.8 M.5,-13.9 C.46,-12.5 .45,-11 .45,-9.5');
  const DARN_A = W(`${cross(-4.3, -10.7, 0.3)} ${cross(-3.6, -11.1, 0.3)} ${cross(-2.9, -10.75, 0.3)} ${darn(5.0, -10.6, 0.5)}`);
  const pocket = (x, y, w, h) => `M${x},${y} L${r2(x + w)},${y} L${r2(x + w - 0.2)},${r2(y + h)} Q${r2(x + w / 2)},${r2(y + h + 0.5)} ${r2(x + 0.2)},${r2(y + h)} Z`;
  const POCKETS_H = `<path d="${W(`${pocket(-4.9, -13.9, 3.4, 2.8)} ${pocket(1.4, -13.7, 3.6, 3)}`)}" fill="#e2d7c0" stroke="#7d6a55" stroke-width=".35"/>`
    + `<path d="${W('M2.45,-13.7 L2.6,-14.9 L3.1,-14.9 L3.15,-13.7 Z')}" fill="#d7a148" stroke="#8a6526" stroke-width=".2"/>`
    + `<path d="${W('M-4.6,-13.8 l3,.05 M1.7,-13.6 l3.1,.05')}" stroke="#7d6a55" stroke-width=".22" stroke-dasharray=".45 .35"/>`;
  const POCKETS_P = `<path d="${W(pocket(-4.8, -13.6, 3.2, 2.7))}" fill="#e2d7c0" stroke="#7d6a55" stroke-width=".35"/>`
    + `<path d="${W(darn(-3.1, -12.2, 0.5))}" stroke="#7d6a55" stroke-width=".22"/>`;
  const apron = {
    ol: APRON,
    svg: (c) => `<path class="nln" d="${APRON}" fill="url(#n-ln)" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/>${grey(APRON)}<path d="${APRON}"${OV} fill-opacity=".6"/>`
      + `<path d="${APRON_LINES}" fill="none" stroke="#a29a88" stroke-width=".38" stroke-opacity=".7" stroke-linecap="round"/>`
      + `<path d="${FRAY}" fill="none" stroke="#b9ad96" stroke-width=".3" stroke-linecap="round"/>`
      + `<path d="${DARN_A}" stroke="#7d6a55" stroke-width=".26" stroke-linecap="round"/>`
      + (c.hero ? POCKETS_H : POCKETS_P),
  };

  // naparstek z cyny: niższa kopułka, wgniecenie, rzadkie radełko tylko na boku, matowy rant
  const TIN = { body: 'url(#n-tin)', cls: 'ntin', rim: '#9c9d97', rimCls: '', stroke: '#33342f', pit: '#3f403b', knurl: false };
  const pits = (cx, rimY, w, h) => {
    const out = [];
    for (let j = 0; j < 4; j++) {
      const hj = 1.7 + j * 1.15;
      if (hj > h - 1.6) break;
      const Rj = (w / 2) * (1 - 0.26 * (hj / h)) - 0.6;
      for (let k = -3; k <= 3; k++) {
        const phi = ((k + (j % 2 ? 0.5 : 0)) * 24 * Math.PI) / 180;
        if (Math.abs(phi) > 1.2) continue;
        const cc = Math.cos(phi);
        out.push([cx + Rj * Math.sin(phi), rimY - hj + 1.3 * (1 - 0.3 * hj / h) * cc * 0.85, 0.3 * (0.4 + 0.6 * cc), 0.26]);
      }
    }
    return out;
  };
  const TH_H = D.thimble(1, -30.6, 9.6, 6.4, TM, pits(1, -30.6, 9.6, 6.4), [], TIN);
  const TH_P = D.thimble(1, -30.6, 9, 5.8, TM, pits(1, -30.6, 9, 5.8), [], TIN);
  // wgniecenie: sierp cienia z lewej u góry i jasna krawędź pod nim
  const dent = (top) => `<path d="${T(`M-2.4,${r2(top + 1.1)} Q-1.2,${r2(top + 0.4)} -.2,${r2(top + 1.5)} Q-1.3,${r2(top + 1.05)} -2.4,${r2(top + 1.1)} Z`)}" fill="#3f403b" fill-opacity=".55"/>`
    + `<path d="${T(`M-2.2,${r2(top + 1.45)} Q-1.2,${r2(top + 1.2)} -.4,${r2(top + 1.85)}`)}" fill="none" stroke="#eeeee8" stroke-width=".3" stroke-opacity=".8" stroke-linecap="round"/>`;
  // ogarek w kapslu (projektant): pognieciony kapsel z ząbkami, wosk z zaciekami, knot; płomyk i poświata przy pracy
  const topH = -30.6 - 6.4;
  const capX = 1;
  let crimp = '';
  for (let i = 0; i <= 10; i++) crimp += `${i ? ' L' : 'M'}${r2(capX - 2.3 + i * 0.46)},${r2(topH - 0.25 - (i % 2) * 0.45)}`;
  const CAP = `${crimp} L${r2(capX + 2.1)},${r2(topH + 0.45)} Q${capX},${r2(topH + 0.85)} ${r2(capX - 2.1)},${r2(topH + 0.45)} Z`;
  const WAX = `M${r2(capX - 0.85)},${r2(topH - 0.4)} L${r2(capX - 0.8)},${r2(topH - 2.5)} Q${r2(capX)},${r2(topH - 2.85)} ${r2(capX + 0.8)},${r2(topH - 2.5)} L${r2(capX + 0.85)},${r2(topH - 0.4)} Z`;
  const DRIP = `M${r2(capX - 0.8)},${r2(topH - 2.4)} q-.25,.9 0,1.5 q.25,-.6 .3,-1.4 Z M${r2(capX + 0.5)},${r2(topH - 2.55)} q.35,.6 .2,1.1 q-.3,-.35 -.35,-1 Z`;
  const FLAME = `M${capX},${r2(topH - 5.2)} Q${r2(capX + 0.85)},${r2(topH - 3.6)} ${capX},${r2(topH - 2.95)} Q${r2(capX - 0.85)},${r2(topH - 3.6)} ${capX},${r2(topH - 5.2)} Z`;
  const CANDLE = `<path d="${T(CAP)}" fill="#b0503a" stroke="#5e2a1e" stroke-width=".32" stroke-linejoin="round"/>`
    + `<path d="${T(WAX)}" fill="#f3e6c8" stroke="#8a6a4f" stroke-width=".3"/><path d="${T(DRIP)}" fill="#fbf3df"/>`
    + `<path d="${T(`M${capX},${r2(topH - 2.7)} l.1,-.5`)}" stroke="#2a1a12" stroke-width=".26" stroke-linecap="round"/>`
    + `<path class="nlamp" d="${T(ell([[capX, topH - 4, 3.6, 3.2]]))}" fill="url(#n-lamp)"/>`
    + `<path class="nlamp" d="${T(FLAME)}" fill="#ffc861" stroke="#e8705a" stroke-width=".22"/>`;
  const CANDLE_OL = T(`${CAP} ${WAX}`);
  // zgięta szpilka (pomocnik): trzon z załamaniem, główka nisko przy boku
  const [bx, by] = D.mPt(TM, [-5.5, -37.7]);
  const BENT = `<circle class="nlamp" cx="${r2(bx)}" cy="${r2(by)}" r="2.8" fill="url(#n-lamp)"/>`
    + `<path d="${T('M-2.1,-34.6 L-3.3,-37 L-5.3,-37.6')}" fill="none" stroke="#8f8b82" stroke-width=".52" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle class="npinb" cx="${r2(bx)}" cy="${r2(by)}" r=".85" fill="url(#n-pinb)" stroke="#6b4a1e" stroke-width=".26"/>`;
  const thimble = {
    ol: (c) => (c.hero ? `${TH_H.ol} ${CANDLE_OL}` : TH_P.ol),
    svg: (c) => `<g class="hat">${c.hero ? TH_H.fill + dent(topH) + CANDLE : TH_P.fill + dent(-30.6 - 5.8) + BENT}</g>`,
  };

  // bliższy rękaw z łatką na łokciu
  const ELBOW = 'M-1.35,3.05 Q0,2.7 1.4,3.05 L1.45,4.05 Q0,4.3 -1.4,4.05 Z';
  const ua = {
    ol: D.SLEEVE,
    svg: (c) => svgOf(P.sets.base.ua, c) + (far(c) ? '' : `<path d="${ELBOW}" fill="#cbbfa6" stroke="#7d6a55" stroke-width=".26" stroke-dasharray=".45 .3"/>`),
  };

  // wełniane skarpety bez bucików: zaokrąglony palec, ściągacz, cera na pięcie
  const SOCK = 'M-1.15,-1.6 Q-1.3,-.2 -1.7,.55 Q-2.05,1.3 -1.35,1.55 L3.1,1.55 Q4.35,1.5 4.3,.75 Q4.2,.05 3.05,-.3 Q1.9,-.6 1.15,-1.6 Z';
  const RIB = 'M-1.12,-1.25 L1.25,-1.25 M-.6,-1.6 L-.6,-.8 M-.05,-1.6 L-.05,-.8 M.5,-1.6 L.5,-.8';
  const HEEL = darn(-.95, .65, 0.6);
  const SOCKC = ['#6b4a72', '#594063'];
  const foot = {
    ol: SOCK,
    svg: (c) => (far(c) ? '' : olX(SOCK))
      + `<path d="${SOCK}" fill="${SOCKC[far(c) ? 1 : 0]}" stroke="#2e2232" stroke-width=".8" stroke-linejoin="round" paint-order="stroke"/>`
      + `<path d="${RIB}" stroke="#8f6f96" stroke-width=".26"/><path d="${HEEL}" stroke="#b79ab8" stroke-width=".28" stroke-linecap="round"/>`
      + `<path d="M3.6,.1 Q4.1,.6 3.9,1.2" fill="none" stroke="#8f6f96" stroke-width=".24"/>`,
  };

  P.sets.poor = { ...(P.sets.poor || {}), torso, apron, thimble, ua, foot };
})();
