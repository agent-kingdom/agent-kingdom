'use strict';
// Antyk: status ubogi (Haiku, *-mini…). Bohater to periojk z pospolitego ruszenia: bez zbroi, eksomis z wełny drużyny
// spłowiałej o 36 % ku niefarbowanej, pas ze sznura, filcowy pilos, boso, krótka broda, bez nagolenników, na plecach
// szorstki niefarbowany tribon (płaszcz Spartan) zamiast tarczy. Pomocnik to helota: psia czapka kynē z nausznikami,
// skórzana diphthera na postrzępionej niefarbowanej tunice, jedna łata i szarfa w barwie drużyny (tożsamość drużyny), boso.
// Ubogi pracuje we własnym stroju (rig.css), więc tu jest wszystko, co widać u niego w każdej czynności.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.part) return;
  const P = R.pivots;
  const K = R.kit;
  const SC = 'html[data-theme="antyk"]';

  // ---------- periojk (hoplite.poor) ----------
  // Tribon: krótki, szorstki płaszcz z niefarbowanej wełny, zarzucony na plecy (układ pasa).
  const TRIBON = 'M-1.1,-25 C-4.3,-23.4 -5.9,-18.6 -6.0,-11.6 L-5.4,-11.9 L-4.9,-11.3 L-4.3,-11.8 L-3.7,-11.2 L-3.1,-11.7 L-2.6,-11.5 C-2.8,-15.4 -2.0,-20 .4,-24.6 Z';
  const tribon = (c) => `<path d="${TRIBON}" fill="#857456" stroke="#3a2e1c" stroke-width=".4" stroke-linejoin="round"/>`
    + c.ak7.line7('M-4.2,-20.2 C-4.9,-17.4 -5.1,-14.6 -5.0,-12.2 M-2.9,-18.6 C-3.3,-16 -3.3,-13.8 -3.2,-12', '#4e4230', 0.32, 0.6)
    + c.ak7.line7('M-5.6,-14.5 L-4.9,-14.1 M-3.9,-16.6 L-3.3,-16.3', '#a69472', 0.25, 0.6);
  R.part('hoplite.poor', 'torsoB', (c) => K.at(P.waist, tribon(c)));
  // Tułów: eksomis spłowiała, pas ze sznura; goły bark z mięśniem naramiennym (bez naramiennika pancerza).
  R.part('hoplite.poor', 'torso', (c) => K.exoTorso(c, K.fadedWool(c), K.ropeBelt(c.ak7)));
  R.part('hoplite.poor', 'torsoF', (c) => K.deltoid(c));
  // Spódnica: dół eksomis spłowiałej z łatą na rąbku.
  R.part('hoplite.poor', 'skirt', (c) => {
    const w = K.fadedWool(c);
    return K.exoSkirt(c, w) + K.at(P.hip, `<path d="M-2.4,-12.7 L-.9,-12.9 L-.8,-11.4 L-2.3,-11.25 Z" fill="#9c8a66" stroke="${w.fold}" stroke-width=".18"/>`
      + c.ak7.line7('M-2.25,-12.55 L-2.15,-11.45 M-1.0,-12.75 L-.95,-11.55', '#4e4230', 0.1, 0.8));
  });
  // Głowa: krótkie włosy, krótka broda, filcowy pilos (czapka — .ak-helm.ak-cap).
  const FELT = ' fill="#7b6848" stroke="#2e2414" stroke-width=".38" stroke-linejoin="round"';
  const feltPilos = (c) => `<path d="${c.ak7.PILOS7}"${FELT}/>` + c.ak7.line7('M-1.0,-29.35 Q.9,-30.0 2.8,-29.55 M.1,-32.4 Q.9,-31.6 1.5,-32.3', '#a08a62', 0.22, 0.6);
  // Ubogi hoplita nie dziedziczy hełmu ze skromnego (zestawy statusów nadpisują hoplite.modest).
  R.part('hoplite.poor', 'helm', () => '<g></g>');
  R.part('hoplite.poor', 'helmUp', () => '<g></g>');
  R.part('hoplite.poor', 'head', (c) => K.face({ ...c, beard: c.ak7.BEARD_SHORT7 }, c.ak7.HAIR_SHORT7) + K.at(P.neck, `<g class="ak-helm ak-cap">${feltPilos(c)}</g>`));
  // Goła goleń (bez nagolennika), bosa stopa z base.
  R.part('hoplite.poor', 'shin', (c) => K.baseOf('shin', c));

  // ---------- helota (peltast.poor) ----------
  const UNDYED = ' fill="#a39373" stroke="#4a3c26" stroke-width=".4" stroke-linejoin="round"';
  const HIDE = ' fill="#6a4628" stroke="#2a180a" stroke-width=".42" stroke-linejoin="round"';
  // Plecy: zawiniątko z niefarbowanego płótna na rzemieniu (nie ma tarczy).
  R.part('peltast.poor', 'torsoB', (c) => K.at(P.waist, '<ellipse cx="-4.3" cy="-20.6" rx="2.1" ry="2.7"' + UNDYED + '/>'
    + c.ak7.line7('M-5.4,-22.6 Q-4.3,-23.4 -3.2,-22.6 M-5.6,-19.6 Q-4.4,-19.0 -3.0,-19.8', '#5e5038', 0.24, 0.8)));
  // Tułów: tunika niefarbowana (oba barki), na niej diphthera — kamizela ze skóry z włosiem na brzegach, rozchylona
  // z przodu; szarfa w barwie drużyny przez pierś (z bliższego barku pod dalszą pachę), pas ze sznura.
  const TUNIC = 'M-2.8,-24.8 C-1.2,-25.3 2.0,-25.4 3.5,-24.7 C4.4,-24 4.7,-22.7 4.5,-21.4 C4.3,-20.2 4,-19 4.3,-17.0 L-3.6,-17.0 C-3.9,-20 -3.8,-22.6 -2.8,-24.8 Z';
  const JERKIN = 'M-2.95,-24.95 C-1.8,-25.35 -.2,-25.35 .95,-24.9 C1.5,-23 2.2,-20.6 2.75,-17.0 L-3.7,-17.0 C-4.0,-20 -3.95,-22.7 -2.95,-24.95 Z';
  const sash = (c) => {
    const ol = c.ak7.shade(c.team, c.light ? -0.62 : -0.5);
    const d = 'M1.9,-24.9 C1.2,-22.4 -.9,-19.6 -3.7,-18.1';
    return `<path d="${d}" fill="none" stroke="${ol}" stroke-width="1.35" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c.team}" stroke-width="1.0" stroke-linecap="round"/>`;
  };
  R.part('peltast.poor', 'torso', (c) => {
    const A = c.ak7;
    return K.neck(c, [1.9, 1.78, 1.72]) + K.at(P.waist, `<path d="${TUNIC}"${UNDYED}/><path d="${JERKIN}"${HIDE}/>`
      + A.line7('M.95,-24.7 L1.25,-24.1 M1.4,-23.2 L1.75,-22.7 M1.9,-21.6 L2.25,-21.1 M2.35,-19.9 L2.7,-19.4 M2.6,-18.3 L2.95,-17.9', '#3a2410', 0.22, 0.85)
      + A.line7('M-1.8,-23.4 Q-2.2,-21 -2.0,-18.6 M-.4,-22.6 Q-.5,-20.6 -.2,-18.4', '#4a2e16', 0.24, 0.7)
      + sash(c) + K.ropeBelt(A));
  });
  // Spódnica: postrzępiona tunika do pół uda, tylny płat diphthery, koniec szarfy i łata w barwie drużyny.
  const RAG = 'M-3.7,-17.8 L4.25,-17.8 C4.6,-15.6 4.9,-13.6 5.1,-12.2 L4.3,-11.7 L3.6,-12.3 L2.7,-11.6 L1.8,-12.2 L.8,-11.5 L-.2,-12.1 L-1.2,-11.4 L-2.2,-12.0 L-3.2,-11.5 L-4.1,-12.0 C-4.2,-14 -3.9,-16 -3.7,-17.8 Z';
  const FLAP = 'M-3.75,-17.9 L-.6,-17.9 C-.8,-16 -1.4,-14.6 -2.0,-13.6 L-2.8,-14.2 L-3.6,-13.4 L-4.25,-14.0 C-4.2,-15.4 -3.9,-16.8 -3.75,-17.9 Z';
  R.part('peltast.poor', 'skirt', (c) => {
    const A = c.ak7;
    const ol = A.shade(c.team, c.light ? -0.62 : -0.5);
    return K.at(P.hip, `<path d="${RAG}"${UNDYED}/>` + A.line7('M-2.4,-16.6 L-2.7,-12.2 M.2,-16.6 L.1,-11.9 M2.6,-16.5 L2.9,-12.1', '#5e5038', 0.3, 0.55)
      + `<path d="${FLAP}"${HIDE}/>`
      + `<path d="M-3.4,-17.6 Q-4.0,-16.2 -3.8,-14.9 L-3.1,-15.1 Q-3.2,-16.2 -2.8,-17.4 Z" fill="${c.team}" stroke="${ol}" stroke-width=".22"/>`
      + `<path d="M1.2,-15.4 L2.9,-15.6 L3.0,-13.9 L1.3,-13.7 Z" fill="${c.team}" stroke="${ol}" stroke-width=".24"/>`
      + A.line7('M1.35,-15.2 L1.45,-13.95 M2.75,-15.4 L2.85,-14.1', '#f3e5c4', 0.1, 0.6));
  });
  // Głowa: krótkie włosy i broda, kynē — psia skóra na czubku z nausznikiem na ucho i karkówką (.ak-helm.ak-cap).
  const KYNE = 'M-1.2,-28.2 C-1.5,-30.2 -.6,-31.55 .9,-31.6 C2.2,-31.65 2.95,-30.7 2.85,-29.35 Q2.05,-29.6 1.6,-29.35 L1.68,-27.3 Q1.25,-26.75 .62,-27.0 L.44,-28.65 Q-.2,-28.45 -.7,-27.55 Q-1.15,-27.45 -1.2,-28.2 Z';
  const kyne = (c) => `<path d="${KYNE}" fill="#7a5634" stroke="#2a180a" stroke-width=".38" stroke-linejoin="round"/>`
    + c.ak7.line7('M-.6,-30.3 L-.3,-30.75 M.4,-30.95 L.6,-31.35 M1.4,-30.95 L1.7,-31.3 M-.9,-29.2 L-.5,-29.5 M1.0,-28.6 L1.3,-28.1', '#4a3018', 0.2, 0.85)
      + c.ak7.line7('M1.15,-27.05 L1.0,-26.1', '#2a180a', 0.16, 0.9);
  R.part('peltast.poor', 'head', (c) => K.face(c, c.ak7.HAIR_SHORT7) + K.at(P.neck, `<g class="ak-helm ak-cap">${kyne(c)}</g>`));
  // Boso: goła goleń i stopa z base (peltast modest ma buty).
  R.part('peltast.poor', 'shin', (c) => K.baseOf('shin', c));
  R.part('peltast.poor', 'foot', (c) => K.baseOf('foot', c));

  // Czapka ubogiego zostaje w czynnościach, w których stroje (hat) zdejmują nakrycie innym — ubogi pracuje we własnym
  // stroju (rig.css chowa jego stroje). Wyjątki: obóz (śpi bez czapki) i Pałac (odkryta głowa). Swoistość przez
  // :not(#…) (dwa id), bo reguły nakryć z klipów (engine.js, roleHeadCss) mają różną liczbę klas.
  R.css?.(`${SC} .w:not(.act-camp):not(.act-palace) .ak-rig.ak-t-poor .ak-cap:not(#ak-x):not(#ak-y){display:inline}`);
  Object.assign(K, { feltPilos, kyne, tribon });
})();
