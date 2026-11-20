'use strict';
// Krajobraz wokół miasta, wspólny dla wszystkich stylów: linia brzegu (także poza mapą) i rodzaj terenu poza mapą.
// Silnik (core/app.js) bierze stąd morze i brzeg dla siatki mapy: przystanie i rejs łodzi potrzebują morza na wschodzie
// (x ≳ 42). Tło za tylnymi krawędziami mapy (Landscape.mountains: góry, wielkie meble…) dokłada motyw
// w themes/<klucz>/landscape.js; tu domyślnie puste.
window.Landscape = (() => {
  const ss = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // Gładki garb o zwartym nośniku: 1 w środku c, 0 dalej niż r.
  const bump = (y, c, r) => {
    const t = (y - c) / r;
    return t > -1 && t < 1 ? (1 - t * t) * (1 - t * t) : 0;
  };
  // Morze na wschodzie (duże x). Przy porcie i przystani łodzi (y 1..31) brzeg stoi tam, gdzie zawsze (drobna fala);
  // dalej dostaje duże formy: na południu zalesiony cypel, za nim zatoka; na północy, pod górami, zatoka i przylądek.
  // Na mapie (y < 50) brzeg nie schodzi poniżej x = 38.5 (obozowisko i działki budów zostają na lądzie).
  const coastX = (y) => {
    let x = 41.6 + 0.7 * Math.sin(y * 0.33) + 0.35 * Math.sin(y * 1.1 + 1);
    const free = 1 - ss(-4, 0.5, y) * (1 - ss(31, 36, y)); // 0 w pasie portu, 1 daleko od niego
    if (free > 0) x += free * (1.6 * Math.sin(y * 0.13 + 2.1) + 0.8 * Math.sin(y * 0.29 + 0.4));
    // cypel (z małym ostrogiem od północy i zatoczką od południa), zatoka za nim, zatoka i przylądek na północy
    x += 4.6 * bump(y, 40.5, 8.5) + 1.3 * bump(y, 35.4, 2.6) - 1.5 * bump(y, 45.4, 2.4) + 0.5 * free * Math.sin(y * 1.7) * bump(y, 41, 5);
    return x - 6.5 * bump(y, 57.5, 9.5) - 4.5 * bump(y, -9, 8) + 5.5 * bump(y, -25, 9.5);
  };
  const seaAt = (x, y) => x > coastX(y);
  // Poza mapą: wybrzeże biegnie dalej, za tylnymi krawędziami podgórza, przed przednimi łąki.
  const outside = (x, y) => (seaAt(x, y) ? 'sea' : seaAt(x + 1.4, y) ? 'sand' : x < 0 || y < 0 ? 'outRock' : 'grass');

  // Tło za tylnymi krawędziami: napis SVG do warstwy terenu, ({ A, iso, hash, vnoise, isLand }) → svg.
  const mountains = () => '';

  return { coastX, seaAt, outside, mountains };
})();
