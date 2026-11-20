'use strict';
// Naparstkowo, tło: komoda z orzecha za lewą tylną krawędzią (gx < 0) — front ku mapie z trzema polami i mosiężnymi
// gałkami, smukłe nogi i ciemna szpara pod korpusem; na blacie wazon z pampasem, trzy albumy bez napisów i mosiężna
// lampka z kloszem. Front oświetlony. Umowa wpisu: room/kit.js.
// Kompozyt ze zdjęcia ma proporcje prawdziwej komody: korpus od gx −7 (TLO-DECYZJA §2, przeszczep 4); zapasowa
// akwarela zostaje płytka jak dawniej (alt.x0 −5,6).
NapBoard.roomAdd({
  id: 'sideboard',
  band: 0,
  x0: -7, x1: -1.8, y0: 8, y1: 30,
  haze: 0.1, hazeTop: 0.1,
  alt: { kind: 'sideboard', x0: -5.6, h: 430, rs: 0.8, seed: 16 },
  // photo:start
  photo: { file: 'themes/naparstkowo/room/sideboard.0803a718.webp', rect: [-1642, -1145, 1432, 1684], v: '0803a718' },
  // photo:end
});
