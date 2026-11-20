'use strict';
// Naparstkowo, tło: rejestr wielkiego pokoju za tylnymi krawędziami mapy. Składa go landscape.js (Landscape.mountains).
// Każdy kawałek pokoju (mebel, roślina) to osobny plik danych room/<id>.js z jednym wywołaniem NapBoard.roomAdd(def);
// ściany, okna i rama obrazu to warstwa w room/walls.js. W catalog.js (grupa landscape) kolejność jest stała: ten plik,
// pliki kawałków, room/walls.js, na końcu landscape.js. landscape.js czyta rejestr raz, przy wykonaniu, więc wpis
// dopisany później nie trafi na mapę (w konsoli zostaje błąd).
//
// Kawałek (def):
//   id        nazwa: [a-z][a-z0-9-]*, też w <image data-nbg="<id>"> i w kluczu pamięci; to samo id podmienia
//             wcześniejszy wpis (np. styl pochodny wymienia mebel)
//   band      pas: 0 — tuż za krawędzią mapy, 1 — dalszy; wyższy pas rysuje się wcześniej (pod bliższymi)
//   miejsce   na podłodze, w polach mapy, jak dawniej w PIECES: x0, x1, y0, y1 (prostokąt) albo gx, gy, r (środek
//             i promień); z niego kolejność rysowania: pas, potem głębokość (gx + gy środka)
//   haze, hazeTop  mgiełka pokoju: u dołu obrazu i dodatek ku górze; akwarela kładzie ją sama, kompozyt ma ją wypieczoną
//   alt       zapasowa akwarela, czyli dzisiejszy malarz NapBoard.room z landscape.js: { kind, seed, rs, …kształt }.
//             Klucze alt nadpisują miejsce i mgiełkę, więc akwarela może stać inaczej niż zdjęcie (np. płytsza komoda)
//   photo     null albo gotowy kompozyt, wypieczony zawczasu (zdjęcie, cienie na podłodze, barwy, głębia ostrości,
//             mgiełka): { file: 'themes/naparstkowo/room/<id>.<v>.webp', rect: [x, y, w, h], v: '<v>' }
//             rect — prostokąt obrazu w pikselach świata przy przybliżeniu 1 (gęstość pikseli pliku może być inna);
//             v — pierwsze 8 znaków (hex) SHA-256 pliku, to samo co w nazwie pliku.
//             Blok photo wpisuje skrypt wypieku (bake.mjs): zawsze jedna linia `photo: …,` między komentarzami
//             `// photo:start` i `// photo:end`.
//   Wymagany jest alt albo photo. Bez photo (null) kawałek jest akwarelą, jak dawniej: malowana w Workerze i trzymana
//   w pamięci. Z photo: obraz z pamięci albo z pliku; akwarela tylko na zapas, gdy pliku brak.
//
// Warstwa SVG (ściany): { id, layer: 'walls', svg(iso, K) → tekst SVG, images: [{ id, file, v }] }.
//   svg dostaje rzut silnika i ten zestaw (K = NapBoard.roomKit). Obrazy z images (okno, rama, kafel tynku; pliki jak
//   w photo, bez rect) ładują się tak samo jak kompozyty kawałków: każdy element <image data-nbg="<id obrazu>"
//   href="${K.BLANK}"> warstwy (może być kilka, także w <pattern>) dostaje gotowy obraz i opacity 1. Bez pliku obraz
//   zostaje niewidoczny, więc pod spodem zostaje rysunek SVG. Blok images wpisuje skrypt wypieku (jak photo).
//
// Działanie (landscape.js): obraz z pamięci IndexedDB 'kis-nature-naparstkowo' (KISCore.imageCache), a gdy go brak —
// pobranie pliku z tego samego serwera → Blob image/webp → pamięć → pokaz. Przy braku pliku (404, błąd) maluje się
// akwarela z alt (w Workerach, bez nich na stronie), która NIE trafia do pamięci: następne wejście znowu próbuje pliku.
// window.NatureMountainsPending liczy wszystkie obrazy tła, także obrazy ścian (na nie czekają narzędzia zrzutów).
(() => {
  const NB = (window.NapBoard ||= {});
  const f1 = (v) => Math.round(v * 10) / 10;
  // Wspólne stałe i pomocnicze dla plików pokoju i skryptów budowy (glina, wypiek).
  const K = {
    WALL: -24, // obie ściany: gx = −24 (lewa, oświetlona) i gy = −24 (prawa, z oknami)
    WALL_H: 3400, // wysokość ścian w px świata (ku górze bledną w mgiełkę, sufitu nie rysujemy)
    HAZE: [243, 233, 216], // barwa powietrza pokoju (ta sama co w malarzu akwareli)
    DIR: 'themes/naparstkowo/room/', // folder kompozytów (względem public/)
    BLANK: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', // pusty obraz do czasu wczytania
    iso: (gx, gy, h = 0) => [(gx - gy) * 32, (gx + gy) * 16 - h], // pole mapy (i wysokość w px) → piksel świata
    f1, // zaokrąglenie do 0,1 px (krótszy tekst SVG)
    pts: (list) => list.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' '), // punkty wielokąta SVG
    // Płaszczyzny ścian dla atrybutu transform w SVG: (u, v) → piksel świata, u w polach wzdłuż ściany, v — wysokość w px
    // (ku górze ekranu). Te same co MX i MY malarza: mx — ściana stałego gx = X (u = gy − y0), my — stałego gy = Y
    // (u = gx − x0). Zdjęcie frontalne w pikselach kładziemy przez dodatkowe scale/translate po prawej stronie.
    mx: (X, y0) => `matrix(-32 16 0 -1 ${f1(32 * (X - y0))} ${f1(16 * (X + y0))})`,
    my: (Y, x0) => `matrix(32 16 0 -1 ${f1(32 * (x0 - Y))} ${f1(16 * (x0 + Y))})`,
  };

  const ID = /^[a-z][a-z0-9-]{0,39}$/;
  // Plik obrazu: tylko ścieżka względna do folderu room/ stylu na tym samym serwerze, ze skrótem w nazwie.
  const FILE = /^themes\/[a-z0-9-]+\/room\/[a-z0-9-]+\.([0-9a-f]{8})\.webp$/;
  const fin = (v) => typeof v === 'number' && Number.isFinite(v);
  const fileErr = (o) => {
    const m = o && typeof o.file === 'string' && FILE.exec(o.file);
    if (!m) return 'file: oczekiwano themes/<styl>/room/<nazwa>.<8 znaków hex>.webp';
    return m[1] === o.v ? '' : 'v: inny niż skrót w nazwie pliku';
  };
  // Co jest nie tak z wpisem ('' — nic).
  function problem(d) {
    if (!d || typeof d !== 'object') return 'wpis nie jest obiektem';
    if (typeof d.id !== 'string' || !ID.test(d.id)) return 'id: [a-z][a-z0-9-]*';
    if (d.layer !== undefined) {
      if (d.layer !== 'walls') return "layer: znana jest tylko warstwa 'walls'";
      if (typeof d.svg !== 'function') return 'svg: oczekiwano funkcji (iso, K) → tekst SVG';
      if (d.images !== undefined && !Array.isArray(d.images)) return 'images: oczekiwano tablicy';
      for (const im of d.images || []) {
        if (!im || typeof im.id !== 'string' || !ID.test(im.id)) return 'images: id obrazu';
        const e = fileErr(im);
        if (e) return `images ${im.id}: ${e}`;
      }
      return '';
    }
    if (!fin(d.band)) return 'band: liczba (0 — bliski pas)';
    if (!['x0', 'x1', 'y0', 'y1'].every((k) => fin(d[k])) && !['gx', 'gy'].every((k) => fin(d[k]))) return 'miejsce: x0, x1, y0, y1 albo gx, gy';
    if (d.alt != null && (typeof d.alt !== 'object' || typeof d.alt.kind !== 'string')) return 'alt: { kind, … }';
    if (d.photo != null) {
      const e = fileErr(d.photo);
      if (e) return `photo ${e}`;
      const r = d.photo.rect;
      if (!Array.isArray(r) || r.length !== 4 || !r.every(fin) || !(r[2] > 0 && r[3] > 0)) return 'photo rect: [x, y, w, h], w i h > 0';
    }
    if (d.alt == null && d.photo == null) return 'potrzebny alt albo photo';
    return '';
  }

  const defs = new Map(); // id → wpis, w kolejności dopisania (podmiana zostaje na starym miejscu)
  let sealed = false;
  // Nowy kawałek albo warstwa; zły wpis jest pomijany (reszta pokoju działa), a powód trafia do konsoli.
  NB.roomAdd = (def) => {
    const e = problem(def);
    if (e) {
      console.error(`[naparstkowo] pokój: pominięty wpis ${(def && def.id) || '?'} — ${e}`);
      return false;
    }
    if (sealed) {
      console.error(`[naparstkowo] pokój: wpis ${def.id} po złożeniu pokoju — w catalog.js musi stać przed landscape.js`);
      return false;
    }
    defs.set(def.id, def);
    return true;
  };
  NB.roomDefs = () => [...defs.values()];
  // landscape.js: zamknięcie rejestru i wpisy do złożenia pokoju.
  NB.roomSeal = () => {
    sealed = true;
    return [...defs.values()];
  };
  NB.roomKit = K;
})();
