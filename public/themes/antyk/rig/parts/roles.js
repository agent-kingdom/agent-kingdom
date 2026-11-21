'use strict';
// Antyk: stroje czynności (klip wybiera polem set: '<strój>'): panoply (plac ćwiczeń), smith (kuźnia), athlete (samotny
// na stanowisku pary), porter (tragarz: carry, skarbiec, przystań), rower (rejs), digger (budowa), sleeper (obóz).
// Strój podmienia tułów, spódnicę, warstwy torsoB/torsoF i kończyny, które definiuje; głowa i stopy zostają ze statusu
// — zamiast hełmu strój daje nakrycie hat (silnik chowa wtedy .ak-helm i odsłania twarz), a bose stopy atlety i śpiącego
// siedzą w części stopy butów peltasta (peltast.js, .ak-rs-athlete / .ak-rs-sleeper). Części rysują się dla obu rodzajów
// (c.kind) i każdego statusu poza ubogim (ubogi pracuje we własnym stroju, rig.css), z wyjątkiem sleeper.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.part) return;
  const P = R.pivots;
  const K = R.kit;
  const hop = (c) => c.kind !== 'peltast';
  const none = () => '<g></g>'; // część pusta: chowa część statusu (np. płaszcz i tarczę z pleców)

  // ---------- wspólne kawałki ----------
  // Goła pierś i plecy do pasa (układ pasa) z linią mięśni; oil: połysk oliwy na skórze atlety.
  const bareTorso = (c, oil = false) => K.neck(c) + K.at(P.waist, `<path d="${K.EXO.BARE}"${K.skinFor(c).face}/>`
    + c.ak7.line7(K.EXO.BARE_LN, '#6a3a1c', 0.26, 0.55)
    + (oil ? c.ak7.line7('M2.9,-24.3 Q4.4,-23.2 4.1,-21.6 M3.4,-19.6 Q3.6,-18.6 3.5,-17.6', '#fff3dc', 0.32, 0.5) : ''));
  // Goła goleń hoplity (nagolenniki zdjęte) albo but peltasta.
  const workShin = (c) => (hop(c) ? K.baseOf('shin', c) : K.bootShin(c));
  // Nakrycie robocze: hoplita filcowy pilos, peltast swoja czapka (bez .ak-helm, więc reguły hełmu jej nie ruszają).
  const workHat = (c) => (hop(c) ? K.at(P.neck, K.feltPilos(c)) : K.peltCap(c, c.tier === 'rich' ? 'bronze' : undefined));
  // Opaska (tainia) w barwie drużyny na włosach; knot: węzeł długich włosów na karku (Spartanie nosili długie włosy).
  const fillet = (c, knot) => {
    const A = c.ak7;
    const ol = A.shade(c.team, c.light ? -0.62 : -0.5);
    const d = 'M-1.12,-29.05 Q.7,-30.35 2.5,-29.85';
    return K.at(P.neck, (knot ? `<ellipse cx="-1.25" cy="-28.4" rx=".78" ry=".95" fill="${c.hair}" stroke="#140b05" stroke-width=".22"/>` : '')
      + `<path d="${d}" fill="none" stroke="${ol}" stroke-width=".72" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c.team}" stroke-width=".46" stroke-linecap="round"/>`
      + (knot ? `<path d="M-1.4,-29.0 L-1.95,-27.6 M-1.2,-28.95 L-1.55,-27.4" stroke="${c.team}" stroke-width=".3" stroke-linecap="round"/>` : ''));
  };

  // ---------- panoply: plac ćwiczeń (tarcza na ramieniu, więc z pleców znika) ----------
  R.part('role.panoply', 'torsoB', (c) => K.at(P.waist, hop(c) ? K.hopCloak(c) : K.peltCloak(c)));

  // ---------- smith: kuźnia ----------
  // Hełm i zbroja zdjęte: goła pierś, dół eksomis drużyny, skórzany fartuch na rzemieniu przez kark, skórzane mankiety.
  const APRON_UP = 'M.9,-23.3 Q2.7,-23.6 4.45,-22.7 C4.6,-20.9 4.3,-19.1 4.4,-16.6 L.3,-16.6 C.5,-19 .7,-21.3 .9,-23.3 Z';
  const APRON_LOW = 'M.1,-17.9 L4.6,-17.9 C5.0,-15.6 5.4,-12.8 5.75,-10.1 Q3.4,-9.65 .95,-9.95 C.75,-12.6 .35,-15.4 .1,-17.9 Z';
  const APRON = ' fill="#4a2a12" stroke="#1e1006" stroke-width=".38" stroke-linejoin="round"';
  R.part('role.smith', 'torso', (c) => bareTorso(c) + K.at(P.waist, `<path d="${APRON_UP}"${APRON}/>`
    + c.ak7.line7('M1.1,-23.2 Q.7,-24.6 .55,-25.3 M.4,-17.6 Q-1.6,-17.9 -3.5,-17.4', '#1e1006', 0.3, 0.95)
    + c.ak7.line7('M1.6,-22.4 Q2.8,-22.6 3.9,-22.0', '#7a4a24', 0.22, 0.7)));
  // Rąbek fartucha: rich — nabijany ćwiekami z brązu, royal — złota lamówka; modest gładki.
  const apronHem = (c) => {
    if (c.tier === 'rich') return [1.4, 2.4, 3.4, 4.4, 5.3].map((x, i) => `<circle cx="${x}" cy="${(-10.15 + i * 0.02).toFixed(2)}" r=".3" fill="#c99a45" stroke="#4f340d" stroke-width=".1"/>`).join('');
    if (c.tier === 'royal') return '<path d="M1.0,-10.05 Q3.4,-9.75 5.7,-10.2" fill="none" stroke="#e8b93a" stroke-width=".55" stroke-linecap="round"/>';
    return '';
  };
  R.part('role.smith', 'skirt', (c) => K.exoSkirt(c) + K.at(P.hip, `<path d="${APRON_LOW}"${APRON}/>`
    + c.ak7.line7('M1.9,-17.2 Q2.2,-13.6 2.4,-10.3 M3.7,-17.2 Q4.2,-13.6 4.6,-10.3', '#7a4a24', 0.22, 0.6) + apronHem(c)));
  R.part('role.smith', 'torsoB', none);
  R.part('role.smith', 'torsoF', (c) => K.deltoid(c));
  // Przedramię z mankietem z grubej skóry przy nadgarstku.
  R.part('role.smith', 'fa', (c) => K.baseOf('fa', c) + `<path d="${K.tube([[0.1, 2.75], [0.02, 4.25]], [1.92, 1.56])}" fill="#3a2010" stroke="#160c04" stroke-width=".22"/>`
    + (c.far ? '' : c.ak7.line7('M-.75,3.5 L.85,3.45', '#7a4a24', 0.16, 0.8)));
  R.part('role.smith', 'shin', workShin);
  // Status widać też przy kowadle: lochagos nosi na ramieniu obręcz z brązu, a król złotą (ubogi pracuje we własnym
  // stroju, modest bez ozdób). Wąski pas na bicepsie bez obrysu, metal z gradientu (nie płaska naklejka na malunku).
  const ARMLET = { rich: ['w7br', 'w7-br', '#f0d48a'], royal: ['ak-gild', 'ak-gild', '#fff0a8'] };
  R.part('role.smith', 'ua', (c) => {
    const m = ARMLET[c.tier];
    const arm = K.baseOf('ua', c);
    if (!m) return arm;
    // pas wygięty jak na walcu (nie kapsuła z okrągłymi końcami, która z boku czytała się jak krążek)
    const d = 'M-1.22,2.6 Q-.12,2.84 1.0,2.6 L1.0,3.08 Q-.12,3.32 -1.22,3.08 Z';
    return arm + `<path d="${d}" class="${m[0]}" fill="url(#${m[1]})"/>`
      + (c.far ? K.farShade(d) : `<path d="M-1.0,2.7 Q-.12,2.92 .85,2.7" fill="none" stroke="${m[2]}" stroke-width=".12" stroke-linecap="round" opacity=".75"/>`);
  });
  R.part('role.smith', 'hat', (c) => (hop(c) ? fillet(c, false) : workHat(c)));

  // ---------- athlete: samotny ćwiczy (lekkoatletyka) ----------
  // Rozebrany: naoliwiona skóra, perizoma w barwie drużyny, długie włosy związane opaską drużyny, boso.
  const PERIZOMA = 'M-3.6,-17.7 L4.25,-17.7 C4.45,-16.5 4.55,-15.5 4.35,-14.6 Q2.7,-14.0 1.3,-12.9 Q-1.1,-14.0 -3.8,-14.3 C-3.95,-15.4 -3.85,-16.6 -3.6,-17.7 Z';
  R.part('role.athlete', 'torso', (c) => bareTorso(c, true));
  R.part('role.athlete', 'skirt', (c) => K.at(P.hip, `<path d="${PERIZOMA}"${c.D.tm}/>`
    + c.ak7.line7('M-1.6,-17.2 Q-1.3,-15.6 -1.6,-14.1 M2.0,-17.2 Q2.2,-15.4 1.8,-13.6', c.D.fold, 0.3, 0.5)
    + c.ak7.line7('M-3.65,-17.55 L4.25,-17.55', '#3a2414', 0.32, 0.95)));
  R.part('role.athlete', 'torsoB', none);
  R.part('role.athlete', 'torsoF', (c) => K.deltoid(c));
  // Udo bez cienia spod rąbka (perizoma jest krótka) i goła goleń.
  const THIGH = [[[0, -0.9], [0.15, 2.4], [0.15, 5.2], [0.05, 7.5]], [3.4, 3.2, 2.8, 2.45]];
  R.part('role.athlete', 'thigh', (c) => K.spr('thigh', c) || K.limb(c, ...THIGH) + `<circle cx=".05" cy="7.5" r="1.2"${K.skinFor(c).limb}/>`
    + (c.far ? '<circle cx=".05" cy="7.5" r="1.2" fill="rgba(28,14,4,.24)"/>' : ''));
  R.part('role.athlete', 'shin', (c) => K.baseOf('shin', c));
  R.part('role.athlete', 'hat', (c) => fillet(c, hop(c)));

  // ---------- porter: tragarz ----------
  // Pancerz zdjęty: eksomis drużyny z pasem, filcowy pilos; tarcza (i płaszcz) zostają na plecach.
  R.part('role.porter', 'torso', (c) => K.exoTorso(c));
  R.part('role.porter', 'skirt', (c) => K.exoSkirt(c));
  R.part('role.porter', 'torsoF', (c) => K.deltoid(c));
  R.part('role.porter', 'hat', workHat);

  // ---------- rower: wioślarz ----------
  // Eksomis, pilos, bez płaszcza; aspis wisi na burcie (rekwizyt klipu sail), nagolenniki zdjęte.
  R.part('role.rower', 'torso', (c) => K.exoTorso(c));
  R.part('role.rower', 'skirt', (c) => K.exoSkirt(c));
  R.part('role.rower', 'torsoF', (c) => K.deltoid(c));
  R.part('role.rower', 'torsoB', none);
  R.part('role.rower', 'shin', workShin);
  R.part('role.rower', 'hat', workHat);

  // ---------- digger: budowa ----------
  // Eksomis zsunięta i zawiązana w pasie (goły tors), pilos, bez płaszcza i zbroi.
  const ROLL = 'M-3.75,-18.5 Q.3,-19.1 4.3,-18.3 L4.45,-16.7 Q.3,-16.2 -3.75,-16.8 Z';
  R.part('role.digger', 'torso', (c) => {
    const A = c.ak7;
    return bareTorso(c) + K.at(P.waist, `<path d="${ROLL}"${c.D.tunic}/>`
      + A.line7('M-3.2,-17.7 Q.3,-18.3 4.0,-17.5 M-1.4,-18.6 L-1.0,-16.6 M1.6,-18.7 L1.9,-16.5', c.D.fold, 0.28, 0.6)
      + `<path d="M3.2,-17.4 Q4.4,-16.6 4.6,-15.0 L3.9,-15.0 Q3.8,-16.2 3.0,-16.8 Z"${c.D.tunic}/>`);
  });
  R.part('role.digger', 'skirt', (c) => K.exoSkirt(c));
  R.part('role.digger', 'torsoF', (c) => K.deltoid(c));
  R.part('role.digger', 'torsoB', none);
  R.part('role.digger', 'shin', workShin);
  R.part('role.digger', 'hat', workHat);

  // ---------- sleeper: obóz ----------
  // Sam chiton (u ubogiego spłowiały), bez zbroi, płaszcza i tarczy (hełm i tarcza leżą obok jako rekwizyty klipu camp),
  // z gołą głową i bosymi stopami.
  // Góra chitonu nawisa nad przepaską (kolpos) ~0,6 u na spódnicę: jedna szata, bez płaskiego cięcia i szczeliny w pasie.
  const BLOUSE = 'M-2.8,-24.9 C-1,-25.4 2.1,-25.5 3.6,-24.8 C4.5,-24.1 4.8,-22.8 4.6,-21.5 C4.4,-20.2 4.1,-19 4.25,-17.2'
    + ' C4.45,-16.8 4.35,-16.45 4.0,-16.3 Q.3,-15.95 -3.45,-16.35 C-3.8,-16.6 -3.75,-16.9 -3.65,-17.2 C-3.9,-20 -3.9,-22.6 -2.8,-24.9 Z';
  R.part('role.sleeper', 'torso', (c) => {
    const w = K.woolOf(c);
    return K.neck(c) + K.at(P.waist, `<path d="${BLOUSE}"${w.tm}/>` + c.ak7.line7('M-1.6,-23.8 L-2.0,-17.4 M.8,-23.6 L1.0,-17.4 M2.9,-22.6 L3.1,-17.4', w.fold, 0.3, 0.5)
      + c.ak7.line7('M-3.6,-17.25 Q.3,-17.55 4.2,-17.2', w.fold, 0.36, 0.7)
      + c.ak7.line7('M-2.7,-16.55 Q-1.7,-16.85 -.7,-16.45 M.9,-16.4 Q2,-16.75 3.2,-16.5', w.fold, 0.26, 0.45));
  });
  R.part('role.sleeper', 'skirt', (c) => {
    const w = K.woolOf(c);
    return K.at(P.hip, `<path d="${K.CHITON}"${w.tm}/>` + c.ak7.line7(K.CHITON_FOLD, w.fold, 0.32, 0.5));
  });
  // Rękawek chitonu na barku zamiast naramiennika.
  R.part('role.sleeper', 'torsoF', (c) => K.at(P.waist, `<path d="M-.5,-25.2 Q1.7,-26.1 3.3,-24.4 L2.9,-22.7 Q1.5,-23.6 -.3,-23.3 Z"${K.woolOf(c).tm}/>`));
  R.part('role.sleeper', 'torsoB', none);
  R.part('role.sleeper', 'shin', (c) => K.baseOf('shin', c));
  R.part('role.sleeper', 'hat', none);

  // Zsunięcie hełmu na ciemię przy pulpicie, sztaludze i wadze (bez czapek .ak-cap) jest w rig.css.
})();
