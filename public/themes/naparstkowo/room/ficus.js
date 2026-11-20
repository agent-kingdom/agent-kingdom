'use strict';
// Naparstkowo, tło: fikus lirolistny w koszu z juty, w dalszym pasie w tylnym rogu pokoju (zasłania styk ścian; korona
// nie może zakryć okna) — liście-skrzypce na trzech pędach. Umowa wpisu: room/kit.js.
NapBoard.roomAdd({
  id: 'ficus',
  band: 1,
  gx: -13, gy: -13, r: 3.4,
  haze: 0.3, hazeTop: 0.16,
  alt: { kind: 'plant', plant: 'ficus', pot: 'basket', potH: 260, top: 1250, spread: 360, rs: 0.6, seed: 13 },
  // photo:start
  photo: { file: 'themes/naparstkowo/room/ficus.256ddc50.webp', rect: [-1110, -1699, 1303, 1528], v: '256ddc50' },
  // photo:end
});
