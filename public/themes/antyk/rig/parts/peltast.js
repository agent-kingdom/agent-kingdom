'use strict';
// Antyk: części peltasta (pomocnik = subagent) w statusach modest, rich, royal — ścieżki sk7 (art.js peltast7) pocięte
// na kości. modest: eksomis drużyny spięta na lewym barku, pas, wysokie sznurowane buty, pilos albo alopekis, pelta na
// plecach, czasem płaszcz. rich (Skiritai, elitarna lekka piechota): stożkowy hełm pilos z brązu, pas z brązowymi
// guzami, okute czubki butów, pelta w obręczy z brązu. royal (książę z rodu Agiadów): wygląd lochagosa w skali pomocnika
// ze złotym obszyciem. Tułów, spódnica i naramiennik modest to anatomia base (eksomis). Poor jest w poor.js.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.part) return;
  const P = R.pivots;
  const K = R.kit;

  // Warianty peltasta z ziarna (te same bity co peltast7): czapka lisia albo pilos, płaszcz w 2/3 przypadków.
  const plooks = (c) => ({ fox: (c.mix >>> 2) & 1, cloak: (c.mix >>> 11) % 3 !== 0 });

  // ---------- tył: pelta i płaszcz ----------
  const PELTA = 'M-9.4,-23.4 Q-4.5,-18.8 .2,-23.4 Q-.3,-13 -4.6,-12.3 Q-8.9,-13 -9.4,-23.4 Z';
  // rim: 'plain' (rzemień), 'bronze' (obręcz z brązu, rich), 'gold' (królewska)
  function pelta(c, rim = 'plain') {
    const ol = c.light ? '#2a1a08' : '#4a2f14';
    let s = `<g class="ak-pelta"><path d="${PELTA}" fill="${c.team}" stroke="${ol}" stroke-width=".85" stroke-linejoin="round"/><path class="wdm" d="${PELTA}" fill="url(#w-dm)"/>`;
    if (rim === 'plain') s += '<path d="M-8.6,-22.3 Q-4.5,-18 -.6,-22.3" fill="none" stroke="#b98a3c" stroke-width=".5" opacity=".9"/>';
    else {
      const m = rim === 'gold' ? '#f0c64a' : '#c9963e';
      s += `<path d="${PELTA}" fill="none" stroke="${m}" stroke-width=".55" stroke-linejoin="round"/>`
        + `<path d="M-8.6,-22.3 Q-4.5,-18 -.6,-22.3" fill="none" stroke="${m}" stroke-width=".6"/>`
        + `<circle cx="-4.6" cy="-16.2" r=".75" fill="${m}" stroke="${rim === 'gold' ? '#6a4810' : '#4f340d'}" stroke-width=".18"/>`;
    }
    return `${s}</g>`;
  }
  const PCLOAK = 'M-1,-24.8 C-4.2,-23 -5.8,-18 -5.9,-9.4 Q-4.9,-8.9 -4,-9.3 Q-3.1,-8.8 -2.3,-9.3 C-2.6,-14 -1.8,-19.6 .3,-24.4 Z';
  // Płaszcz peltasta (gdy go ma); trim — obszycie rąbka i krawędzi.
  function pcloak(c, trim = '') {
    const A = c.ak7;
    let s = `<path d="${PCLOAK}"${A.cls7('ck7', c.D.tk)}/>`;
    s += A.line7('M-4,-19.6 C-4.8,-16 -5,-12.6 -4.8,-9.6', c.D.fold, 0.38, 0.5).replace('<path ', '<path class="ck7" ');
    if (trim) s += A.line7('M-5.8,-9.55 Q-4.9,-9.0 -4,-9.4 Q-3.1,-8.9 -2.35,-9.45 M-2.35,-9.6 C-2.65,-14 -1.85,-19.6 .25,-24.3', trim, 0.5, 0.95).replace('<path ', '<path class="ck7" ');
    return s;
  }
  // Płaszcz zależnie od statusu: modest z ziarna, rich zawsze, royal zawsze ze złotym obszyciem.
  const peltCloak = (c) => (c.tier === 'royal' ? pcloak(c, '#e2b84a') : c.tier === 'rich' || plooks(c).cloak ? pcloak(c) : '');
  R.part('peltast.modest', 'torsoB', (c) => K.at(P.waist, pelta(c) + peltCloak(c)));
  R.part('peltast.rich', 'torsoB', (c) => K.at(P.waist, pelta(c, 'bronze') + peltCloak(c)));

  // ---------- głowa: czapki ----------
  // Czapka peltasta w grupie .ak-helm.ak-cap: strój czynności z własnym nakryciem (hat) ją chowa, a rig.css nie zsuwa
  // jej na ciemię jak hełmu (reguła ak-cap w roles.js).
  const TN = (A) => A.fill7('wtn', 'w-tn', '#5c2a12', 0.35);
  // Pilos z brązu (Skiritai): stożek z małym guzem, rondo nad uchem, karkówka.
  const BPILOS = 'M-1.42,-28.35 C-1.66,-30.6 -.55,-32.95 .7,-33.45 C2.0,-32.95 3.08,-30.9 3.02,-28.85 Q2.3,-29.15 1.0,-29.1 Q-.2,-29.05 -1.42,-28.35 Z';
  function capSvg(c, kindOf) {
    const A = c.ak7;
    const L = plooks(c);
    if (kindOf === 'bronze') {
      return `<path d="${BPILOS}"${A.HELM7}/>`
        + A.line7('M-1.3,-28.7 Q.8,-29.65 2.95,-29.2', '#4f340d', 0.3, 0.9)
        + A.line7('M-.9,-29.6 Q.8,-30.35 2.6,-29.95', '#fff0c0', 0.18, 0.55)
        + '<circle cx=".72" cy="-33.5" r=".42" fill="#c9963e" stroke="#4f340d" stroke-width=".14"/>';
    }
    if (L.fox) return `<path d="${A.ALOPEKIS7}"${TN(A)}/>` + A.line7('M-1.3,-30.6 Q-1.5,-28.6 -1.35,-26.4 M.2,-31.6 Q1.2,-31.9 2.2,-31.2', '#5c2a12', 0.2, 0.6);
    return `<path d="${A.PILOS7}"${A.LEATHER7}/>` + A.line7('M-1.0,-29.35 Q.9,-30.0 2.8,-29.55', '#24150a', 0.22, 0.7);
  }
  // Czapka w układzie głowy (dla części head i dla nakryć strojów — hat — w roles.js).
  const peltCap = (c, kindOf) => K.at(P.neck, capSvg(c, kindOf));
  const capGroup = (c, kindOf) => K.at(P.neck, `<g class="ak-helm ak-cap">${capSvg(c, kindOf)}</g>`);
  R.part('peltast.modest', 'head', (c) => K.face(c, c.ak7.HAIR_SHORT7) + capGroup(c));
  R.part('peltast.rich', 'head', (c) => K.face(c, c.ak7.HAIR_SHORT7) + capGroup(c, 'bronze'));

  // ---------- nogi: wysokie buty (embades) ----------
  // But pocięty na kości: cholewa z sznurowaniem na goleni (od pół łydki do kostki), stopa w bucie na stopie. Ścieżki
  // BOOT7/LACES7 są w układzie osi nogi sk7 (kolano y 2,7, kostka 9,9); goleń lalki ma 7,4, więc y rozciągamy.
  const SY = 7.4 / 7.2;
  const toShin = ([x, y]) => [x, (y - 2.7) * SY];
  const toFoot = ([x, y]) => [x - 0.15, y - 9.9];
  const SHAFT = K.mapD('M-1.16,5.4 C-1.36,7 -1.06,8.6 -.98,9.95 L1.12,9.95 C1.06,8.2 1.32,6.8 1.28,5.3 Q.06,5.06 -1.16,5.4 Z', toShin);
  const SHAFT_LACE = K.mapD('M-.9,6.4 L1.2,6.9 M-.84,7.6 L1.12,8.1 M-.82,8.8 L1.08,9.2', toShin);
  const SHAFT_TOP = K.mapD('M-1.2,5.55 Q.06,5.2 1.3,5.45', toShin);
  // Goleń w bucie: skóra łydki, cholewa, sznurowanie, wywinięty brzeg cholewy.
  const bootShin = (c) => {
    const im = K.spr('boot', c);
    if (im) return im;
    const A = c.ak7;
    const sk = K.tube(...K.SHIN);
    return `<path d="${sk}"${K.skinFor(c).limb}/><path d="${SHAFT}"${A.LEATHER7}/>`
      + A.line7(SHAFT_LACE, '#24150a', 0.3, 0.85) + A.line7(SHAFT_TOP, '#a98152', 0.3, 0.8)
      + (c.far ? K.farShade(sk) + K.farShade(SHAFT) : '');
  };
  R.part('peltast.modest', 'shin', (c) => bootShin(c));
  // Stopa w bucie (kształt bosej stopy sk7, skóra buta) + podeszwa; tip: okucie czubka (rich: brąz, royal: złoto).
  // Ukryta bosa stopa (.ak-rs-athlete / .ak-rs-sleeper) przykrywa but w strojach atlety i śpiącego: silnik pokazuje
  // ją regułą stroju klipu (część stopy nie podlega strojom, więc wariant siedzi w samej części).
  const FOOT = (A) => K.mapD(A.FOOT7, toFoot);
  function bootFoot(c, tip = '') {
    const im = K.spr('bootfoot', c);
    // malowany but; ukryta bosa stopa atlety i śpiącego też malowana (część base 'foot')
    if (im) return im + `<g class="ak-rs ak-rs-athlete ak-rs-sleeper">${K.spr('foot', c)}</g>`;
    const A = c.ak7;
    const d = FOOT(A);
    let s = `<path d="${d}"${A.LEATHER7}/>`
      + A.line7(K.mapD('M-1,10.92 L3.2,10.92 M-.6,9.75 L.9,10.05', toFoot), '#24150a', 0.3, 0.85);
    if (tip) s += `<path d="${K.mapD('M2.2,10.25 C2.9,10.38 3.46,10.6 3.15,11 L2.05,11 Z', toFoot)}" fill="${tip}" stroke="#4f340d" stroke-width=".14"/>`;
    if (c.far) s += K.farShade(d);
    const bare = A.rotD(A.FOOT7, 0, -0.15, -9.9);
    s += `<g class="ak-rs ak-rs-athlete ak-rs-sleeper"><path d="${bare}"${K.skinFor(c).thin}/>`
      + A.line7(A.rotD(`${A.SOLE7} M.5,9.78 Q.9,10.56 1.62,10.24`, 0, -0.15, -9.9), '#3a2210', 0.34, 0.85)
      + (c.far ? K.farShade(bare) : '') + '</g>';
    return s;
  }
  R.part('peltast.modest', 'foot', (c) => bootFoot(c));
  R.part('peltast.rich', 'foot', (c) => bootFoot(c, '#c9963e'));
  R.part('peltast.royal', 'foot', (c) => bootFoot(c, '#e8bd4a'));

  // ---------- tułów rich: pas z guzami z brązu ----------
  const studs = () => [-3.1, -1.8, -.5, .8, 2.1, 3.4].map((x) => `<circle cx="${x}" cy="-17.4" r=".3" fill="#d4a454" stroke="#4f340d" stroke-width=".1"/>`).join('');
  R.part('peltast.rich', 'torso', (c) => K.baseOf('torso', c) + K.at(P.waist, studs()));

  // ---------- royal: książę ----------
  // Lochagos w skali pomocnika: hełm koryncki z poprzecznym grzebieniem i złotym obrzeżem, pancerz z brązu, chiton
  // z pterygami, nagolenniki wypolerowane, ksyfos ze złotą głowicą, pelta w złotej obręczy, płaszcz ze złotym obszyciem.
  R.part('peltast.royal', 'torsoB', (c) => K.at(P.waist, pelta(c, 'gold') + peltCloak(c)));
  R.part('peltast.royal', 'head', (c) => K.face(c, c.ak7.HAIR_SHORT7));
  // złote obrzeże hełmu tylko na wektorze (malowany hełm: K.sprHelm)
  K.helms('peltast.royal', (c) => {
    const g = K.helmetGroup(c, { transverse: true });
    return g.includes(' href=') ? g : g.replace('</g></g>', '<path d="M-1.45,-26.55 C-1.8,-28 -1.65,-29.8 -.8,-30.6 C.1,-31.4 1.8,-31.4 2.62,-30.68" fill="none" stroke="#f0c64a" stroke-width=".3" stroke-linecap="round"/></g></g>');
  });
  R.part('peltast.royal', 'torso', (c) => K.neck(c, [1.9, 1.78, 1.72]) + K.cuirass(c));
  R.part('peltast.royal', 'torsoF', (c) => K.pauldron(c));
  R.part('peltast.royal', 'skirt', (c) => K.hopSkirt(c, { sword: 'gold' }));
  R.part('peltast.royal', 'shin', (c) => K.greaveShin(c, K.BC2));

  Object.assign(K, { plooks, pelta, pcloak, peltCloak, peltCap, capGroup, capSvg, bootShin, bootFoot });
})();
