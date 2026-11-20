'use strict';
// Naparstkowo, tło: regał z orzecha w dalszym pasie za lewą tylną krawędzią (za komodą) — półki co 260 px, wielkie
// książki bez napisów, kosze, wazony, puste ramki i zwisający pothos. Front ku mapie. Umowa wpisu: room/kit.js.
// Kompozyt ze zdjęcia ma głębokość prawdziwego regału: korpus od gx −15,6 (5 pól ≈ 29 cm; brama K3, 20.10), przód
// zostaje na −10,6; zapasowa akwarela zostaje płytka jak dawniej (alt.x0 −13,2).
NapBoard.roomAdd({
  id: 'shelf',
  band: 1,
  x0: -15.6, x1: -10.6, y0: 22, y1: 58,
  haze: 0.3, hazeTop: 0.16,
  alt: { kind: 'shelf', x0: -13.2, h: 1300, rs: 0.6, seed: 12 },
  // photo:start
  photo: { file: 'themes/naparstkowo/room/shelf.f9da6bd2.webp', rect: [-2878, -1223, 1901, 2073], v: 'f9da6bd2' },
  // photo:end
});
