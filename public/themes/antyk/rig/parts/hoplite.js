'use strict';
// Antyk: części hoplity (bohater = sesja) w statusach modest, rich, royal — ścieżki i materiały sk7 (art.js hoplite7)
// pocięte na kości. modest: hełm koryncki z grzebieniem drużyny, pancerz mięśniowy z brązu w ¾, pterygi, chiton i płaszcz
// z wełny drużyny, nagolenniki, aspis z maczugą Heraklesa na plecach. rich (lochagos) i royal (król) nadpisują tylko to, co inne.
// Plik dokłada też do AkRig.kit pomocniki wspólne dla peltast.js, poor.js i roles.js (płaszcz, pancerz, nagolenniki,
// wełna spłowiała, eksomis) — wczytuje się przed nimi (catalog.js).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.part) return;
  const P = R.pivots;
  const K = R.kit;
  const r2 = (v) => Math.round(v * 100) / 100;
  const SC = 'html[data-theme="antyk"]';

  // ---------- wspólne pomocniki (AkRig.kit) ----------
  // Przeliczenie punktów ścieżki funkcją f([x, y]) → [x, y] (pary „x,y” jak w ścieżkach sk7).
  const mapD = (d, f) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => f([+x, +y]).map(r2).join(','));
  // Mieszanie barw #rrggbb (t = udział b).
  const mixHex = (a, b, t) => {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
  };
  // Wełna innej barwy niż drużyna (spłowiała u ubogich): gradient dye7 tej barwy, ale klasa ak-wm/ak-wk ze zmiennymi
  // w atrybucie style (klasy w7tm/w7tk biorą barwę drużyny z korzenia). Bliźniak -m dla postaci odbitej — rig.css niżej.
  const woolMemo = new Map();
  function wool(c, hex) {
    const key = hex.toLowerCase();
    if (woolMemo.has(key)) return woolMemo.get(key);
    const D = c.ak7.dye7(key);
    const id = key.slice(1);
    const sw = (s, cls, g) => s.replace(`class="${g}"`, `class="${cls}" style="--${cls}:url(#w7-${g.slice(2)}-${id});--${cls}-m:url(#w7-${g.slice(2)}-${id}-m)"`);
    const out = { tm: sw(D.tm, 'ak-wm', 'w7tm'), tk: sw(D.tk, 'ak-wk', 'w7tk'), tunic: sw(D.tunic, 'ak-wm', 'w7tm'), fold: D.fold };
    woolMemo.set(key, out);
    return out;
  }
  // Wełna ubogiego: barwa drużyny spłowiała o 36 % ku niefarbowanej (#b7aa8d), jak flaga ubogich w Atenach.
  const fadedWool = (c) => wool(c, mixHex(c.team, '#b7aa8d', 0.36));
  // Wełna stroju: u ubogiego spłowiała, u reszty drużyny.
  const woolOf = (c) => (c.tier === 'poor' ? fadedWool(c) : c.D);

  // Eksomis i gołe ciało (te same kształty co base.js), w bezwzględnych u pozy stojącej.
  const EXO = {
    CHEST: 'M-2.6,-24.7 C-.9,-25.3 2.1,-25.4 3.5,-24.7 C4.4,-24 4.7,-22.7 4.5,-21.4 C4.3,-20.2 4,-19 3.9,-17.0 L-3.4,-17.0 C-3.6,-19.6 -3.8,-22.2 -2.6,-24.7 Z',
    // gołe plecy i pierś aż do pasa (atleta, kowal, kopacz): łopatka z tyłu, pierś z przodu
    BARE: 'M-2.7,-24.8 C-.9,-25.4 2.1,-25.5 3.55,-24.75 C4.5,-24 4.8,-22.6 4.6,-21.3 C4.4,-20.1 4.0,-19.1 3.95,-18.2 C3.95,-17.6 4.1,-17.2 4.2,-16.6 L-3.55,-16.6 C-3.7,-17.6 -3.7,-18.6 -3.85,-19.8 C-4.0,-21.6 -3.7,-23.6 -2.7,-24.8 Z',
    BARE_LN: 'M.3,-22.0 Q2.3,-20.7 4.4,-21.6 M2.7,-20.6 L2.9,-18.1 M-2.9,-23.2 Q-2.2,-21.6 -2.9,-20.0',
    EXO_UP: 'M-2.8,-24.8 C-1.6,-25.1 -.4,-25.1 .4,-24.6 C1.4,-23.2 2.8,-21.6 4.5,-20.9 C4.2,-19.6 4.1,-18.4 4.3,-17.0 L-3.6,-17.0 C-3.9,-20 -3.8,-22.6 -2.8,-24.8 Z',
    EXO_LOW: 'M-3.7,-17.8 L4.25,-17.8 C4.7,-15.2 5.1,-12.6 5.4,-10.75 Q3.9,-10.3 2.4,-10.6 Q.8,-10.3 -.7,-10.6 Q-2.3,-10.35 -4.2,-10.7 C-4.3,-13 -3.9,-15.6 -3.7,-17.8 Z',
    EXO_UP_FOLD: 'M-1.6,-23.6 L-2.1,-18.2 M1,-21.8 L1.2,-18.2',
    EXO_LOW_FOLD: 'M-2.6,-16.6 L-3,-10.9 M-.8,-16.6 L-1,-10.7 M1,-16.6 L1.1,-10.6 M2.8,-16.5 L3.2,-10.7',
    BELT: 'M-3.75,-17.95 L4.25,-17.95 L4.4,-16.85 L-3.7,-16.85 Z',
    // chiton z rękawkami na obu barkach (śpiący): cały tułów w wełnie
    CHITON_UP: 'M-2.8,-24.9 C-1,-25.4 2.1,-25.5 3.6,-24.8 C4.5,-24.1 4.8,-22.8 4.6,-21.5 C4.4,-20.2 4.1,-19 4.2,-17.0 L-3.65,-17.0 C-3.9,-20 -3.9,-22.6 -2.8,-24.9 Z',
  };
  // Pas (rzemień) i pas ze sznura (ubodzy): w układzie bezwzględnym.
  const belt = () => `<path d="${EXO.BELT}" fill="#3a2414" stroke="#1c1008" stroke-width=".2"/>`;
  const ropeBelt = (A) => `<path d="M-3.75,-17.85 L4.25,-17.85 L4.35,-17.0 L-3.7,-17.0 Z" fill="#9a8250" stroke="#4a3a1c" stroke-width=".2"/>`
    + A.line7('M-3.2,-17.0 L-2.6,-17.85 M-2,-17.0 L-1.4,-17.85 M-.8,-17.0 L-.2,-17.85 M.4,-17.0 L1,-17.85 M1.6,-17.0 L2.2,-17.85 M2.8,-17.0 L3.4,-17.85', '#5e4a24', 0.18, 0.9)
    + A.line7('M-3.4,-17.1 Q-3.9,-15.8 -3.6,-14.6 M-3.2,-17.1 Q-3.2,-15.9 -2.8,-15.0', '#7a6438', 0.28, 0.95);
  // Mięsień naramienny gołego barku (warstwa torsoF), w układzie pasa.
  // Mięsień naramienny gołego barku: miękki, bez obrysu (twardy kontur wyglądał jak odklejony naramiennik), tylko
  // delikatny cień dolnej krawędzi.
  const deltoid = (c) => {
    if (K.spr('ua', c)) return ''; // malowane ramię ma własny mięsień naramienny
    const sk = c.ak7.cls7('pd7', K.skinFor(c).thin).replace(/ stroke(?:-[a-z]+)?="[^"]*"/g, '');
    return K.at(P.waist, `<path d="M-.3,-25.0 Q1.5,-25.75 2.85,-24.6 Q3.15,-23.55 2.6,-22.75 Q1.3,-23.35 -.2,-23.3 Z"${sk}/>`
      + '<path d="M.3,-23.35 Q1.5,-23.2 2.5,-22.85" fill="none" stroke="rgba(70,34,14,.28)" stroke-width=".22" stroke-linecap="round"/>');
  };
  // Tułów w eksomis (pierś i prawy bark gołe) z pasem — w układzie pasa; w = wełna (domyślnie drużyny).
  const exoTorso = (c, w = c.D, beltSvg) => K.neck(c, [1.9, 1.78, 1.72]) + K.at(P.waist, `<path d="${EXO.CHEST}"${K.skinFor(c).face}/><path d="${EXO.EXO_UP}"${w.tunic}/>`
    + c.ak7.line7(EXO.EXO_UP_FOLD, w.fold, 0.32, 0.5) + (beltSvg ?? belt()));
  // Dół eksomis w układzie miednicy.
  const exoSkirt = (c, w = c.D) => K.at(P.hip, `<path d="${EXO.EXO_LOW}"${w.tunic}/>` + c.ak7.line7(EXO.EXO_LOW_FOLD, w.fold, 0.32, 0.5));
  // Goła goleń i bosa stopa (zapas z base) — dla strojów i statusów, które zdejmują nagolenniki albo buty.
  const baseOf = (key, c) => R.partsRaw.get('base')?.[key]?.fn(c) || '';

  // ---------- modest ----------
  // Tylna warstwa tułowia (układ pasa): aspis na plecach (obręcz z brązu, lico drużyny, połysk kopuły, maczuga Heraklesa) i płaszcz
  // w dwóch długościach z fałdami. Rusza się z pochyleniem tułowia.
  const ASPIS_C = [-4.2, -18.3];
  function aspisBack(c, { rim = 'url(#w-rim)', ring = false, gild = false } = {}) {
    const [x, y] = ASPIS_C;
    return `<g class="ak-aspis"><ellipse cx="${x}" cy="${y}" rx="7.1" ry="7.7" fill="${c.team}" class="wrm" stroke="${rim}" stroke-width="1.7"/>`
      + `<ellipse cx="${x}" cy="${y}" rx="7.95" ry="8.55" fill="none" stroke="${c.light ? '#2a1a08' : '#3a2410'}" stroke-width=".42"/>`
      + (ring ? `<ellipse cx="${x}" cy="${y}" rx="6.55" ry="7.12" fill="none" stroke="${gild ? '#f0c64a' : '#d9b46a'}" stroke-width=".3" opacity=".9"/>` : '')
      + `<ellipse class="wdm" cx="${x}" cy="${y}" rx="6.25" ry="6.85" fill="url(#w-dm)" stroke="${c.light ? 'rgba(30,10,2,.8)' : 'rgba(40,14,4,.45)'}" stroke-width="${c.light ? 0.55 : 0.42}"/>`
      + K.episema(x, y, 0.95, 0.95, gild ? '#f6dc8a' : '#f3e5c4') + '</g>';
  }
  // Płaszcz hoplity; trim: barwa obszycia rąbka i przedniej krawędzi; meander: ciemny wzór schodkowy na obszyciu (król).
  function cloak(c, trim = '', meander = false) {
    const A = c.ak7;
    const L = K.looks(c);
    const d = A.CLOAK_H7[L.cloakLen];
    let s = `<path d="${d}"${A.cls7('ck7', c.D.tk)}/>`;
    s += A.line7(A.CLOAK_FOLD_H7[L.cloakLen], c.D.fold, 0.4, 0.5).replace('<path ', '<path class="ck7" ');
    if (trim) { // obszycie: pas wzdłuż rąbka i przedniej krawędzi
      const hemY = L.cloakLen ? -8.05 : -5.75;
      const hem = `M-6.35,${r2(hemY - 0.35)} Q-5.5,${r2(hemY + 0.25)} -4.6,${r2(hemY - 0.05)} Q-3.7,${r2(hemY + 0.5)} -2.95,${r2(hemY - 0.1)}`;
      s += A.line7(`${hem} M-2.95,${r2(hemY - 0.3)} C-3.1,-12 -2.3,-18.5 .25,-24.4`, trim, meander ? 0.75 : 0.5, 0.95).replace('<path ', '<path class="ck7" ');
      if (meander) { // meander (schodki) na złotym pasie rąbka — bez liter, sam wzór
        let m = `M-6.2,${r2(hemY - 0.35)}`;
        for (let x = -6.2, i = 0; x < -3.1; x += 0.42, i++) {
          const y = hemY - 0.15 + (i % 2 ? 0.22 : -0.22);
          m += ` L${r2(x)},${r2(y)} L${r2(x + 0.42)},${r2(y)}`;
        }
        s += A.line7(m, '#5a3c0c', 0.12, 0.9).replace('<path ', '<path class="ck7" ');
      }
    }
    return s;
  }
  // Płaszcz hoplity zależnie od statusu (rich: obszycie z brązu, royal: złoto z meandrem).
  const hopCloak = (c) => (c.tier === 'royal' ? cloak(c, '#e2b84a', true) : c.tier === 'rich' ? cloak(c, '#c9a050') : cloak(c));
  // Aspis zależnie od statusu.
  const hopAspis = (c) => (c.tier === 'royal' ? aspisBack(c, { ring: true, gild: true }) : c.tier === 'rich' ? aspisBack(c, { ring: true }) : aspisBack(c));
  R.part('hoplite.modest', 'torsoB', (c) => K.at(P.waist, aspisBack(c) + cloak(c)));

  // Tułów (układ pasa): pancerz mięśniowy w ¾ (pierś wypukła z prawej), linia białą i łuk żeber; szyja.
  const CUIRASS = 'M-2.7,-24.9 C-1,-25.4 2,-25.5 3.6,-24.9 C4.6,-24.2 5,-22.9 4.85,-21.6 C4.7,-20.3 4.2,-19.6 4.05,-19 C3.95,-18.3 4.25,-17.5 4.55,-16.85 L-3.75,-16.85 C-3.5,-17.6 -3.45,-18.4 -3.6,-19.2 C-3.9,-20.6 -3.95,-22.4 -3.6,-23.6 C-3.4,-24.3 -3.1,-24.7 -2.7,-24.9 Z';
  const MUSCLE = 'M.2,-21.7 Q2.2,-20.3 4.5,-21.5 M2.6,-20.6 L2.8,-17.6 M.9,-19.2 Q2.7,-18.6 4.1,-19.2';
  const GILD = (A) => A.fill7('ak-gild', 'ak-gild', '#5a3c0c', 0.4);
  const cuirass = (c, mat) => K.at(P.waist, `<path d="${CUIRASS}"${mat || c.ak7.BRONZE7}/>` + c.ak7.line7(MUSCLE, mat ? '#7a5418' : '#6e4c18', 0.34, 0.8));
  R.part('hoplite.modest', 'torso', (c) => K.neck(c) + cuirass(c));

  // Naramiennik pancerza nad barkiem bliższego ramienia (zakrywa staw przy każdym obrocie ramienia).
  const PAULDRON = 'M-.4,-25.3 Q1.9,-26.3 3.5,-24.3 L3.05,-22.5 Q1.6,-23.6 -.2,-23.3 Z';
  const pauldron = (c, mat) => K.at(P.waist, `<path d="${PAULDRON}"${c.ak7.cls7('pd7', mat || c.ak7.GREAVE7)}/>`);
  R.part('hoplite.modest', 'torsoF', (c) => pauldron(c));

  // Spódnica (układ miednicy): chiton do pół uda z gęstymi fałdami, pterygi (7 pasów skóry) spod pancerza.
  const CHITON = 'M-3.85,-17.3 L4.6,-17.3 C5,-15.4 5.3,-12.6 5.6,-10.75 Q4.1,-10.35 2.6,-10.6 Q1,-10.3 -.6,-10.6 Q-2.2,-10.35 -4.3,-10.7 C-4.4,-12.8 -4.25,-15.4 -3.85,-17.3 Z';
  const CHITON_FOLD = 'M-2.6,-16.6 L-3,-10.9 M-1.2,-16.6 L-1.4,-10.7 M.4,-16.6 L.4,-10.6 M2,-16.5 L2.3,-10.7 M3.6,-16.4 L4.2,-10.8';
  let PT = '';
  for (let i = 0; i < 7; i++) {
    const x0 = -3.85 + i * 1.27;
    const lean = (i - 3) * 0.1;
    PT += `M${r2(x0)},-17.4 L${r2(x0 + 1.1)},-17.4 L${r2(x0 + 1.12 + lean)},-13.9 Q${r2(x0 + 0.56 + lean)},-13.5 ${r2(x0 + lean)},-13.9 Z `;
  }
  PT = PT.trim();
  // Ksyfos w pochwie na lewym (dalszym) biodrze: rękojeść wystaje przed brzuchem, trzewik pochwy za pośladkiem. Rysowany
  // przed chitonem, więc środek chowa się pod spódnicą. gold: głowica i trzewik złote (król).
  function xiphos(c, gold = false) {
    const A = c.ak7;
    const metal = gold ? '#e8bd4a' : '#b8893c';
    const ol = gold ? '#6a4810' : '#4f340d';
    return `<g class="ak-xiphos"><path d="${A.tube([[4.2, -16.95], [-.5, -14.8], [-5.1, -12.7]], [1.05, .95, .78])}" fill="#3a2414" stroke="#160c04" stroke-width=".2"/>`
      + `<path d="M-4.6,-13.25 L-5.55,-12.85 L-5.35,-12.25 L-4.35,-12.6 Z" fill="${metal}" stroke="${ol}" stroke-width=".14"/>`
      + `<path d="M3.85,-17.75 L4.45,-16.15" stroke="${metal}" stroke-width=".42" stroke-linecap="round"/>`
      + `<path d="M4.2,-17.0 L5.45,-17.55" stroke="#2a1608" stroke-width=".55" stroke-linecap="round"/>`
      + `<circle cx="5.62" cy="-17.62" r=".36" fill="${metal}" stroke="${ol}" stroke-width=".12"/></g>`;
  }
  const hopSkirt = (c, { ptMat, sword } = {}) => {
    const A = c.ak7;
    return K.at(P.hip, (sword ? xiphos(c, sword === 'gold') : '') + `<path d="${CHITON}"${c.D.tm}/>`
      + A.line7(CHITON_FOLD, c.D.fold, 0.32, 0.5)
      + `<path d="${PT}"${ptMat || A.PTERYX7}/>`);
  };
  R.part('hoplite.modest', 'skirt', (c) => hopSkirt(c));

  // Głowa: twarz z długimi włosami i brodą. Hełm koryncki z grzebieniem to osobne części kości głowy (engine.js
  // extraBones): helm zamknięty na twarzy, helmUp zsunięty na ciemię jak na wazach (twarz widać); rig.css wybiera jeden.
  // Straż króla (lalka eskorty, c.escort) nosi przygaszony grzebień i zawsze zamknięty hełm.
  // Zsunięcie: obrót o −20° wokół tyłu czaszki (−0,6; −29,6), przesuw w górę i skala 0,85 wokół dołu policzków (pełny
  // hełm nad małą głową wyglądał jak maska).
  const helmUp = (g) => g.replace('<g class="ak-helm hm7">', '<g class="ak-helm hm7" transform="translate(0.4,-2.2) rotate(-20,-0.6,-29.6) translate(0.12,-3.95) scale(0.85)">');
  const helms = (set, fn) => {
    R.part(set, 'helm', fn);
    R.part(set, 'helmUp', (c) => (c.escort ? '<g></g>' : helmUp(fn(c))));
  };
  R.part('hoplite.modest', 'head', (c) => K.face(c, c.ak7.HAIR_LONG7));
  helms('hoplite.modest', (c) => K.helmetGroup(c, c.escort ? { dull: true } : {}));

  // Goleń z nagolennikiem z brązu (zakrywa kolano), w układzie kolana.
  const SY = 7.4 / 7.2;
  const GREAVE = [[[0.14, -0.8], [0.06, 0.3], [-0.12, 2.3], [0.04, 4.8], [0.16, 6.7]].map(([x, y]) => [x, r2(y * SY)]), [2.6, 2.62, 3, 2.2, 1.6]];
  const SHIN = [[[0.1, -0.3], [-0.12, 2.36], [0.05, 5.03], [0.15, 7.4]], [2.45, 2.7, 1.9, 1.3]];
  // Nagolennik wypolerowany (rich, royal): jaśniejszy brąz ak-bc2.
  const BC2 = ' class="ak-bc2" fill="url(#ak-bc2)" stroke="#56390f" stroke-width=".35" stroke-linejoin="round"';
  const greaveShin = (c, mat) => {
    const im = K.spr(mat ? 'greave2' : 'greave', c);
    if (im) return im;
    const A = c.ak7;
    const g = K.tube(...GREAVE);
    return `<path d="${K.tube(...SHIN)}"${K.skinFor(c).limb}/><path d="${g}"${mat || A.GREAVE7}/>`
      + A.line7('M-1.04,-.26 Q.12,-.84 1.26,-.4', '#3a2210', 0.34, 0.85)
      + (mat ? A.line7('M.55,1.2 Q.75,3.4 .5,5.6', '#fff2c8', 0.22, 0.55) : '')
      + (c.far ? K.farShade(g) : '');
  };
  R.part('hoplite.modest', 'shin', (c) => greaveShin(c));

  // ---------- rich: lochagos ----------
  // Poprzeczny grzebień dowódcy, płaszcz z obszyciem z brązu, wypolerowane nagolenniki, aspis z rytym pierścieniem,
  // ksyfos w pochwie u biodra.
  helms('hoplite.rich', (c) => K.helmetGroup(c, { transverse: true }));
  R.part('hoplite.rich', 'torsoB', (c) => K.at(P.waist, hopAspis(c) + hopCloak(c)));
  R.part('hoplite.rich', 'shin', (c) => greaveShin(c, BC2));
  R.part('hoplite.rich', 'skirt', (c) => hopSkirt(c, { sword: true }));

  // ---------- royal: król Sparty ----------
  // Złocony hełm z jednym wysokim grzebieniem (o jedną czwartą wyższy niż u innych, na złotym uchwycie), złocony pancerz
  // i naramiennik, płaszcz ze złotym obszyciem i meandrem, wypolerowane nagolenniki, ksyfos ze złotą głowicą, sygnet.
  // (Dwa jednakowe grzebienie jeden nad drugim czytały się jak zdublowana część.)
  function royalHelm(c) {
    const g = K.helmetGroup(c, { gild: true, crest: 1, tall: [1.08, 1.24] });
    if (g.includes(' href=')) return g; // malowany złoty hełm ma własny uchwyt grzebienia
    // złoty uchwyt grzebienia na kopule (pod grzebieniem i nad nim obwódka)
    return g.replace('<g class="ak-helm hm7">', '<g class="ak-helm hm7"><path d="M-1.6,-30.6 Q.4,-31.9 2.4,-31.0" fill="none" stroke="#f0c64a" stroke-width=".5" stroke-linecap="round"/>')
      .replace('</g></g>', '<path d="M-1.6,-30.62 Q.4,-31.94 2.4,-31.02" fill="none" stroke="#7a5418" stroke-width=".16"/></g></g>');
  }
  helms('hoplite.royal', royalHelm);
  R.part('hoplite.royal', 'torso', (c) => K.neck(c) + cuirass(c, GILD(c.ak7)));
  R.part('hoplite.royal', 'torsoF', (c) => pauldron(c, GILD(c.ak7)));
  R.part('hoplite.royal', 'torsoB', (c) => K.at(P.waist, hopAspis(c) + hopCloak(c)));
  R.part('hoplite.royal', 'shin', (c) => greaveShin(c, BC2));
  R.part('hoplite.royal', 'skirt', (c) => hopSkirt(c, { sword: 'gold' }));
  R.part('hoplite.royal', 'hand', (c) => K.fist(c) + (c.far ? '' : '<circle cx=".55" cy="1.05" r=".32" fill="#f0c64a" stroke="#7a5418" stroke-width=".12"/>'));

  // ---------- gradienty i reguły ----------
  // Złocenie (hełm i pancerz króla): połysk na wypukłości z prawej, jak w7-br, w odcieniach złota. Wypolerowany brąz
  // nagolenników (ak-bc2): walec jak w7-bc, jaśniejszy. Kierunkowe mają bliźniaki -m dla postaci odbitej.
  const lin = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stops}</linearGradient><linearGradient id="${id}-m" x1="1" y1="0" x2="0" y2="0">${stops}</linearGradient>`;
  R.defs?.('<radialGradient id="ak-gild" cx=".68" cy=".3" r=".8"><stop offset="0" stop-color="#fff0b0"/><stop offset=".22" stop-color="#f0c64a"/><stop offset=".5" stop-color="#c9952a"/><stop offset=".8" stop-color="#8a5f14"/><stop offset="1" stop-color="#5a3c0c"/></radialGradient>'
    + '<radialGradient id="ak-gild-m" cx=".32" cy=".3" r=".8"><stop offset="0" stop-color="#fff0b0"/><stop offset=".22" stop-color="#f0c64a"/><stop offset=".5" stop-color="#c9952a"/><stop offset=".8" stop-color="#8a5f14"/><stop offset="1" stop-color="#5a3c0c"/></radialGradient>'
    + lin('ak-bc2', '<stop offset="0" stop-color="#5e4214"/><stop offset=".26" stop-color="#a27632"/><stop offset=".56" stop-color="#f2cd80"/><stop offset=".72" stop-color="#fff0c4"/><stop offset=".84" stop-color="#cf9e50"/><stop offset="1" stop-color="#6a4a18"/>'));
  // Zmienne: zwykłe, odbite (scale(-) na .w), w rejsie odwrotnie (ciało odbite przez .ak-mirror, rig.css).
  const V = (m) => ['gild', 'bc2'].map((g) => `--ak-${g}:url(#ak-${g}${m})`).join(';');
  const W = (m) => `fill:var(--ak-wm${m})`;
  const WK = (m) => `fill:var(--ak-wk${m})`;
  R.css?.(`${SC} .w .ak-rig{${V('')}}${SC} .w[transform*="scale(-"] .ak-rig{${V('-m')}}`
    + `${SC} .w.act-sail:not([transform*="scale(-"]) .ak-rig>.ak-mirror{${V('-m')}}${SC} .w.act-sail[transform*="scale(-"] .ak-rig>.ak-mirror{${V('')}}`
    + `${SC} .w .ak-rig .ak-gild{fill:var(--ak-gild)}${SC} .w .ak-rig .ak-bc2{fill:var(--ak-bc2)}`
    + `${SC} .w .ak-rig .ak-wm{${W('')}}${SC} .w .ak-rig .ak-wk{${WK('')}}`
    + `${SC} .w[transform*="scale(-"] .ak-rig .ak-wm,${SC} .w.act-sail:not([transform*="scale(-"]) .ak-rig>.ak-mirror .ak-wm{${W('-m')}}`
    + `${SC} .w[transform*="scale(-"] .ak-rig .ak-wk,${SC} .w.act-sail:not([transform*="scale(-"]) .ak-rig>.ak-mirror .ak-wk{${WK('-m')}}`
    + `${SC} .w.act-sail[transform*="scale(-"] .ak-rig>.ak-mirror .ak-wm{${W('')}}${SC} .w.act-sail[transform*="scale(-"] .ak-rig>.ak-mirror .ak-wk{${WK('')}}`);

  Object.assign(K, {
    mapD, mixHex, wool, fadedWool, woolOf, EXO, belt, ropeBelt, deltoid, exoTorso, exoSkirt, baseOf,
    aspisBack, cloak, hopCloak, hopAspis, cuirass, CUIRASS, GILD, pauldron, hopSkirt, CHITON, CHITON_FOLD, xiphos,
    greaveShin, BC2, SHIN, royalHelm, helmUp, helms,
  });
})();
