'use strict';
// Naparstkowo, tło: wielki kosz z wikliny w tylnym rogu mapy — kłębki wełny (owies, przygaszony fiolet, szałwia, róż),
// dwa druty z orzecha i luźna nitka przez brzeg aż na podłogę. Niski: na widoku całej mapy widać go tuż nad tylnym
// rogiem. Umowa wpisu: room/kit.js.
NapBoard.roomAdd({
  id: 'yarn',
  band: 0,
  gx: -3.5, gy: -3.5, r: 2.4,
  haze: 0.08, hazeTop: 0.06,
  alt: { kind: 'yarnBasket', h: 118, rs: 0.8, seed: 19 },
  // photo:start
  photo: { file: 'themes/naparstkowo/room/yarn.1c5d8482.webp', rect: [-503, -553, 720, 558], v: '1c5d8482' },
  // photo:end
});
