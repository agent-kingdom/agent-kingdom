'use strict';
// Naparstkowo, tło: kanapa z kremowego bukle za prawą tylną krawędzią (gy < 0) — oparcie z poduszkami, podłokietniki,
// trzy okrągłe poduszki (róż, szałwia, owies) i fioletowy koc z grubego splotu na prawym podłokietniku. Front w miękkim
// cieniu, światło okien zza oparcia. Umowa wpisu: room/kit.js.
NapBoard.roomAdd({
  id: 'sofa',
  band: 0,
  x0: 6, x1: 30, y0: -10, y1: -2,
  haze: 0.05, hazeTop: 0.1,
  alt: { kind: 'sofa', seat: 300, back: 540, arm: 420, rs: 0.8, seed: 14 },
  // photo:start
  photo: { file: 'themes/naparstkowo/room/sofa.acc593e0.webp', rect: [-303, -540, 1624, 1035], v: 'acc593e0' },
  // photo:end
});
