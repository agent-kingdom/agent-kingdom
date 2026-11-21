'use strict';
// Ateny: wspólny zestaw architektury miejsc pracy (window.AtKit) — porządki kolumn, belkowania z polichromią,
// frontony, dachy z dachówki korynckiej, stopnie, ściany z ciosów, z cegły pod tynkiem i z wieloboków, drzwi, okna,
// ołtarze, stele, hermy, naczynia i sprzęty. Paleta i materiały: .ai/ateny/BIBLIA.md §1.3–§1.4, API: §9.3.
// Plik stoi pierwszy w grupie places (themes/catalog.js), więc przy wczytaniu miejsc zestaw już jest. Każde miejsce
// Aten sprawdza go i bez niego zostawia moduł Antyku: (() => { if (!window.AtKit) return; … })() — samo „return”
// poza funkcją to błąd składni. Przy wczytaniu ten plik nic nie rysuje i nie woła silnika: składa funkcje
// i raz dokłada swoje definicje SVG (przedrostek at-kit-) do A.DEFS. Strony bez grupy places (poses.html) zestawu
// nie mają — pomnik i postacie (grupa art) nie mogą z niego korzystać.
//
// ═══════════════════════════════════════════════ API ═══════════════════════════════════════════════
// JEDNOSTKI. x, y, gx, gy — pola siatki, lokalne dla działki: (0,0) to tylny róg, x rośnie w prawo w dół ekranu,
// y w lewo w dół. z, h — piksele w górę. r — piksele na ekranie: połowa szerokości trzonu kolumny u dołu.
// U = 35.78 px to długość pola wzdłuż osi (rysunek 2D na ścianach). Poziomy okrąg o promieniu 1 pola ma na
// ekranie 45.25 px półszerokości. Człowiek ma ok. 44 px, więc pole ≈ 1.4 m — budynki są „makietą”: kolumna
// 60–84 px, drzwi 40–64 px, kondygnacja 56–64 px (CONTRACT §4.1).
// ŚWIATŁO z prawej u góry: lico lewe (y = Y, patrzy w lewo w dół) ciemne, prawe (x = X) średnie, wierzch jasny;
// cienie padają w lewo. Każda funkcja zwraca napis SVG bez <defs> (definicje są w A.DEFS, więc działają na mapie,
// w podglądach i w wypieku). Kolejność w kawałku: od tyłu do przodu — krepis → ściany (z oknami i drzwiami) →
// kolumny posortowane po x + y → belkowanie → dach z frontonem. Długie cienie budynków (K.sh) idą do kawałka
// { ground: true }; drobne cienie kontaktowe rekwizytów funkcje kładą same (o.shadow: false je wyłącza).
// Nic z zestawu nie ma klas animacji poza: altar o.fire (glow, fl, smoke), thymiaterion (glow, smoke) i A.smoke
// nad opaion, który dokłada miejsce. Te części rysują się na końcu swojego napisu, więc nic ich nie przykrywa.
// Polichromia jest stonowana (krycie 0.6–0.9): tryglify, reguły, tenia, jajownik, listwy, tympanon; trzony
// i ściany bez farby. Żadnych liter ani cyfr: napisy to kreskowanie, rzeźby to sylwetki bez twarzy.
//
// AtKit.C — paleta biblii §1.3: marble/marbleL/marbleS/marbleD/vein (pentelicki), hym/hymS (hymettyjski), eleus,
//   poros/porosS, polyg/polygS (wieloboki, skała), plaster, dado (czerwony cokół), dadoO (ochrowy), mud/mudS,
//   tile/tileD/tileL/ridge, marbleR (dach marmurowy), blue/blueL/trig/red/ochre/gold/green/black (polichromia),
//   bronze/bronzeD/bronzeL, statue/statueL (brąz posągowy), wood/woodD, iron, leather/leatherD, linen/linenL/
//   linenS, wool/woolG/woolB, clay/glaze/miltos/slip/clayRaw (ceramika), hull…, sail…, przyroda (olive, maquis,
//   pine, fir, terra, dry, lime, limeS), sepia, ink.  AtKit.U, AtKit.SH = '40,28,12' (cienie: rgba(SH, a)).
// AtKit.DEF — { klucz: '<linearGradient id="at-kit-…">…' }; AtKit.defs(...klucze) → '<defs>…</defs>' (bez
//   kluczy: wszystkie). Klucze i id: col (at-kit-col, trzon marmurowy: cień z lewej, blask z prawej), colS (trzon
//   w cieniu ganku), poros (trzon z porosu), brz (brąz), brzD (brąz posągowy, przyciemniany), wood, roof (połać),
//   vase (brzusiec z gliny), glaze (czarny połysk), water (woda w misie), halo (poświata żaru), tileL / tileR
//   (kursy dachówki na połaciach wzdłuż x / wzdłuż y — wzór, nie gradient). Wszystkie są już
//   w A.DEFS; defs() to zapas dla kawałka, który ma być samodzielny. Własne definicje miejsca: przedrostek miejsca.
// AtKit.rise(R, axis, oh = 0.06) → wysokość szczytu dachu w px (spadek ok. 14°: 0.25 × połowa rozpiętości w px).
// AtKit.roofZ(R, axis, z, gx, gy, o) → wysokość połaci nad punktem (gx, gy) dla dachu roof(K, R, z, axis, o).
// AtKit.capDepth(kind = 'doric' | 'ionic', r) → odległość od osi kolumny do lica abakusu w polach. Lico belkowania
//   kładź dokładnie tyle przed osiami (R.y1 = oś + capDepth), inaczej architraw zasłoni echinus i kolumna
//   straci kapitel (z góry widać tylko to, co jest pod licem architrawu).
//
// K = AtKit.plot(A, x0, y0) — pomocnicze funkcje działki (A = window.Art, x0, y0 z draw miejsca):
//   K.P(x, y, z = 0) → [sx, sy]; K.D(x, y) → głębokość kawałka (x0 + x + y0 + y); K.piece(x, y, s) → { d, s };
//   K.ground(s) → { ground: true, s }; K.box(x, y, w, d, h, c, z = 0); K.boxM(x, y, w, d, h, c, z = 0,
//   mat = 'stone', top = null) — bryły rdzenia (mat 'stone' | 'plaster' | 'plank', nigdy 'brick' — cegły
//   palonej w Atenach nie ma; top 'pave' | 'plank'); K.fL(Y, x1, x2, z1, z2), K.fR(X, y1, y2, z1, z2),
//   K.topQ(x1, y1, x2, y2, z) — czworokąty do K.poly(punkty, fill, extra);
//   K.onL(Y, x, z, svg) — rysunek 2D na licu lewym y = Y: początek w (x, Y, z), u wzdłuż +x (1 = 1 px), v w dół;
//   K.onR(X, y, z, svg) — na licu prawym x = X: początek w (X, y, z), u ku mniejszym y (w prawo na ekranie);
//   K.onT(x, y, z, svg) — na płaszczyźnie poziomej z: u wzdłuż +x, v wzdłuż +y;
//   K.sh(x, y, w, d, h, a = 0.22) — cień bryły na ziemi; K.shC(x, y, rx, a = 0.24, z = 0) — cień okrągłej rzeczy;
//   K.ell([sx, sy], rx, ry, fill, extra), K.circ([sx, sy], r, fill, extra), K.path(d, fill, extra),
//   K.line([[sx, sy]…], stroke, w = 1, extra) — w pikselach ekranu; K.poly, K.seg, K.at, K.n1, K.shade, K.pts
//   (prymitywy rdzenia); K.U, K.C, K.A, K.x0, K.y0.
//
// PORZĄDKI (z — stopa kolumny, h — wysokość kolumny z kapitelem, góra kapitelu = z + h):
//   AtKit.doric(K, gx, gy, z, h, r = h / 11, o) — dorycka bez bazy (ok. 5.5 dolnej średnicy), entaza, grzbiety
//     żłobków z jasnymi krawędziami, rowek i pierścienie szyjki, echinus, kwadratowy abakus.
//     o: { fill: gradient trzonu (np. 'url(#at-kit-poros)', 'url(#at-kit-colS)'), flutes: false, abC, shadow }.
//   AtKit.ionic(K, gx, gy, z, h, r = h / 18, o) — jońska na bazie attyckiej (dwa wałki i wklęsk), ok. 9 średnic,
//     gęste żłobki, astragal, kapitel z wolutami w płaszczyźnie fasady, poduszka z pasem na boku, cienki abakus.
//     o: { face: 'y' (fasada ku +y, rząd kolumn wzdłuż x; domyślnie) | 'x' (fasada ku +x, rząd wzdłuż y),
//     gold (złocone oczy wolut), paint: false (bez jajownika), fill, shadow }.
//   AtKit.entablature(K, R, z, kind = 'doric' | 'ionic', o) — belkowanie na prostokącie R = { x0, y0, x1, y1 } od
//     wysokości z (góra kapiteli); widoczne lica: y = R.y1 i x = R.x1 (R.y1 / R.x1 = oś kolumn + capDepth).
//     Wysokość o.h (domyślnie 22 doryckie, 18 jońskie; albo 0.3 / 0.24 × o.colH); góra = z + o.h.
//     Doryckie: architraw z błękitną tenią, pod każdym tryglifem reguła z guttae; fryz z tryglifami (błękit
//     tryglifów, dwa żłobki) nad każdą kolumną środkową i nad środkiem przęsła, tryglif narożny na samym rogu;
//     metopy gładkie albo o.metopes: 'relief' (pary sylwetek); gzyms z malowaną listwą i cieniem na fryzie.
//     o.cols = { x: [osie kolumn pod licem y = R.y1], y: [osie pod licem x = R.x1] }; bez listy tryglify co
//     o.span (0.36 pola); o.per — tryglifów na przęsło (szerszy środek propylonu: 2); o.tw — szerokość tryglifu.
//     Jońskie: architraw z trzema fasciami i jajownikiem, fryz o.frieze = { c: tło (C.blue — procesja na błękicie,
//     C.eleus — ciemny wapień jak w Erechtejonie), fig: 'procession' | 'scatter' | 'none' } ALBO o.dentils: true
//     (ząbki zamiast fryzu, nigdy oba naraz). o.c — barwa marmuru. o.meander — meander na gzymsie zamiast listwy
//     (tylko duże gzymsy, gdy wysokość gzymsu ≥ 3.6 px). o.cut = { x: [a, b] } | { y: [a, b] } — rysuje
//     tylko odcinek (portyk dzielony na kawałki głębi; tryglify i naroża liczone dalej od całego R).
//   AtKit.pediment(K, side, R, z, o) — fronton nad gzymsem z: side 'x' — szczyt na licu x = R.x1 + oh (kalenica
//     wzdłuż x), 'y' — na y = R.y1 + oh. Tympanon cofnięty, błękitny (o.tymp), u góry w cieniu gzymsu; rzeźby
//     jako białe sylwetki bez twarzy: największa w środku, ku narożom siedzące i leżące (o.fig: 'group' |
//     'none' | (L, rh) → svg w układzie 2D frontonu). Gzymsy skośne, malowana listwa, sima z drobnym wzorem
//     i lwimi głowami w narożach, akroteria z palmetą (o.akro — skala, 0 bez akroteriów; o.akroC — barwa;
//     o.akroGold — złocone). o.rh, o.oh jak w roof. Zwykle nie wołasz go sam: roof(…, { ped: {…} }).
//   AtKit.pedApex(K, side, R, z, o) → { apex, left, right, rh } — punkty ekranu szczytu i naroży frontonu (pod
//     własne akroteria, np. grupy z terakoty Stoi Królewskiej: K.at(apex, AtKit.fig('walk', 11, { c: C.clay }))).
//   AtKit.roof(K, R, z, axis = 'x' | 'y', o) — dach z dachówki korynckiej na okapie z (góra belkowania albo
//     ściany). R — prostokąt okapu, o.oh — wysunięcie (0.06 pola); spadek ok. 14° (o.rh nadpisuje wysokość
//     szczytu); rzędy kalypterów co o.step (0.17 pola), gąsiory, antefiksy z palmetą (czerwień, błękit) na okapie od
//     widza (o.antefix: false, o.antefixK — skala); axis 'x' — kalenica wzdłuż x, szczyt od +x; 'y' — kalenica
//     wzdłuż y, szczyt od +y. o.ped — opcje frontonu (true albo obiekt; wtedy roof woła pediment); bez o.ped
//     szczyt gładki w barwie o.wall (domyślnie tynk); o.end: 'open' — szczyt otwarty, ciemne wnętrze (hangar
//     okrętowy), 'none' — bez trójkąta (ganek na słupach, dach przy innej bryle). o.marble — dach z płyt
//     marmurowych (Akropol), o.c — barwa
//     dachówki, o.shed: true — dach pulpitowy opadający ku +y (axis 'x') albo ku +x (axis 'y'), wysoka krawędź
//     z tyłu, o.rh — jego spadek w px (domyślnie ok. 14° na całej głębokości).
//   AtKit.opaion(K, gx, gy, z, o) — dachówka z otworem dymnym i glinianym kapturkiem (bez komina); z =
//     AtKit.roofZ(R, axis, zOkapu, gx, gy); dym dokłada miejsce: A.smoke(K.P(gx, gy, z + 5)).
//   AtKit.krepis(K, x, y, w, d, n = 3, h = 9, c = C.hym, o) — n stopni po h / n px, każdy cofnięty o o.inset (0.08)
//     ze wszystkich stron, spoiny ciosów na podstopnicach (o.blk 0.45 pola), jasne noski, spoiny płyt stylobatu
//     (o.pave: false — bez, o.size — bok płyty); o.top — barwa stylobatu (np. C.marble), o.z — wysokość stopy.
//   AtKit.steps(K, x, y, w, d, n, h, axis = 'x' | 'y', o) — bieg n stopni (razem h px) schodzących ku +x albo +y;
//     o.cheeks: true — pochyłe marmurowe policzki po bokach (o.cw szerokość 0.12, o.cheekC), o.c, o.z.
//   AtKit.slabs(K, x, y, w, d, o) — płyty posadzki: o.c (C.hym), o.size (0.5 pola), o.along 'x' | 'y', o.vary
//     (rozrzut tonów 0.07), o.z, o.joints: true — same spoiny (na gotowym wierzchu); do kawałka ground.
//   AtKit.wall(K, x, y, w, d, h, kind = 'ashlar' | 'mudbrick' | 'polygonal', o) — bryła ściany z licami:
//     'ashlar' — stopka z hymettyjskiego (o.base 3 px), ortostaty z marmuru (o.oh px, domyślnie ok. 0.24 h;
//       o.ortho: false bez nich; o.orthoC), warstwy ciosów (o.c = C.poros, o.ch 7 px na warstwę, o.blk 26 px na
//       cios), o.plaster: true — ciosy pod tynkiem (stiuk z ledwie widocznymi spoinami), o.cap — listwa (px).
//     'mudbrick' — cokół z kamienia łamanego (o.socle 12 px, o.socleC), malowany pas tynku nad cokołem (o.dado:
//       barwa | 'ochre' | false; o.dh 7 px; domyślnie czerwień C.dado), biały tynk wyżej (o.c = C.plaster),
//       o.soot — smuga sadzy pod okapem (warsztaty).
//     'polygonal' — mur z wieloboków wapienia (o.c = C.polyg) z gzymsem o.coping (3 px, o.copC = C.poros).
//     Wspólne: o.z (stopa), o.top: false — bez wierzchu | 'pave' — płyty na wierzchu, o.faces: 'L' | 'R' —
//     tylko jedno lico, o.seed. Okna, drzwi i anty kładziesz potem na tych samych licach.
//   AtKit.anta(K, x, y, w, d, z, h, o) — anta (zakończenie ściany portyku in antis): filar z ciosów na stopce,
//     kapitel anty z jajownikiem; o.c, o.baseC, o.ch, o.blk.
//   AtKit.door(K, side = 'L' | 'R', at, a, b, z, h, o) — drzwi dwuskrzydłe na licu: 'R' — lico x = at, od y = a
//     do b; 'L' — lico y = at, od x = a do b; z — próg, h — wysokość ościeża (px, drzwi 40–64). Ościeże zwężone
//     ku górze (drzwi jońskie), gzyms nadproża z cieniem, o.consoles — wsporniki (gmachy), o.mat: 'wood' |
//     'bronze' (guzy, kółko), o.open: 0…1 (lewe skrzydło uchylone, ciemne wnętrze), o.bolt — rygiel,
//     o.frame — barwa ościeża (np. C.woodD dla domów), o.taper, o.fw.
//   AtKit.win(K, side, at, a, b, z, h, o) — małe okno wysoko w ścianie z drewnianymi okiennicami: o.shut 'open'
//     (otwarte na ścianę) | 'closed' | 'half'; o.frame. Okna w Atenach są małe: 0.2–0.3 pola, 8–14 px.
//   AtKit.post(K, gx, gy, z, h, o) — drewniany słup ganku na kamiennej bazie z siodełkiem u góry (o.r px — gr.,
//     o.cap: false, o.axis 'x' | 'y' — kierunek siodełka, o.base: false). Ganek = słupy + roof(…, { shed: true }).
//
// REKWIZYTY (stoją w (gx, gy) na wysokości o.z; same rysują cień kontaktowy, o.shadow: false — bez):
//   AtKit.altar(K, gx, gy, o) — ołtarz z poduszkami wolutowymi i czerwonym pasem: o.axis 'x' | 'y' (dłuższy bok),
//     o.len 0.5, o.dep 0.32 pola, o.h 14 px, o.wool (true | liczba) — gałązki oliwne owinięte białą wełną
//     (hiketerie), o.fire — żar (glow), płomyk (fl) i dym (smoke), o.c.
//   AtKit.stele(K, gx, gy, h = 34, o) — stela na bazie z napisem jako kreskowanie: o.face 'y' | 'x' (w którą stronę
//     patrzy lico), o.w 0.2 pola, o.t 0.05, o.crown 'palmette' | 'pediment', o.relief — płaskorzeźba u góry (dwie
//     postacie bez twarzy), o.base: false, o.c.
//   AtKit.herm(K, gx, gy, kind = 'hermes' | 'herakles', o) — herma: filar z czopami ramion, brodata głowa z profilu
//     (Herakles w lwiej skórze), o.h 34 px, o.face 'x' | 'y' (w którą stronę patrzy), o.wreath — wieniec
//     z czerwoną wstęgą, o.c.
//   AtKit.amphora(K, gx, gy, k = 1, type = 'attic', o) — naczynie; k = 1: amfora transportowa ok. 22 px.
//     type: 'attic' | 'chian' (pękata szyjka, jasna glina) | 'thasian' (smukła, długa nóżka) | 'panathenaic'
//     (czarna, pole z postacią) | 'hydria' (trzy ucha) | 'krater' (czerwonofigurowy) | 'pithos' (ok. 30 px,
//     pasy plecionki) | 'oinochoe' (dzban) | 'lekythos' (o.white — biała) | 'kylix' (czara).
//     o.lie: 'x' | 'y' — amfora transportowa (attic, chian, thasian) leży szyjką ku +x albo +y; punkt (gx, gy, z)
//     to wtedy czubek nóżki. o.c — własna barwa (bez malunku), o.sealed — gliniana zatyczka z pieczęcią.
//   AtKit.vaseSVG(type, o) → samo naczynie w układzie 2D (stopa w 0,0) — do półek, rąk i stołów.
//   AtKit.louter(K, gx, gy, o) — marmurowa misa na żłobkowanej nóżce z wodą: o.h 26, o.r — promień misy (px, 10),
//     o.water: false — sucha.
//   AtKit.thymiaterion(K, gx, gy, o) — kadzielnica z brązu na trójnogu i wysokiej nóżce z węzłami, ażurowa
//     pokrywka: o.h 38, o.smoke: false — bez dymu. Żar (glow) i dym ruszają się, gdy w miejscu ktoś pracuje.
//   AtKit.kline(K, gx, gy, o) — łoże biesiadne: o.axis, o.len 0.9, o.wid 0.3, o.legs 8 px, o.head '-' | '+' (koniec
//     z oparciem), o.cloth / o.stripe / o.pillow — barwy materaca (naturalne, bez barw drużyn), o.wood.
//   AtKit.trapeza(K, gx, gy, o) — niski stół na trzech nogach: o.w 0.42, o.d 0.26, o.h 9, o.food — misa,
//     chleb, kyliks.
//   AtKit.diphros(K, gx, gy, o) — taboret na toczonych nogach z poduszką (o.cushion: barwa | false) albo
//     składany (o.fold); o.w 0.2, o.h 8.5.
//   AtKit.table(K, gx, gy, o) — stół na kozłach (archiwum, pisarnia, port, mennica): o.axis, o.len 0.5, o.dep 0.24,
//     o.h — wysokość blatu (24; przy czytaniu 28–30), o.wood. Rzeczy na blacie kładzie miejsce na z + o.h.
//   AtKit.bench(K, x, y, len, o) — marmurowa ława od punktu (x, y) wzdłuż o.axis 'x' | 'y': o.dep 0.26, o.h 9.
//   AtKit.capsa(K, gx, gy, o) — skórzany kubeł ze zwojami: o.k (skala), o.c.
//   AtKit.planter(K, gx, gy, o) — donica z terakoty z krzewem: o.kind 'laurel' | 'olive' | 'myrtle', o.k, o.pot.
//
// ORNAMENT: AtKit.palmette(K, [sx, sy], k = 1, o) — palmeta ok. 13 px (o.c, o.paint: false, o.gold);
//   AtKit.lion(K, [sx, sy], k = 1, dir = 1) — lwia głowa rzygacza; AtKit.antefix(K, [sx, sy], k, lit, marble);
//   AtKit.fig(kind, h, o) — biała sylwetka płaskorzeźby bez twarzy w układzie 2D (stopy w 0,0, twarzą w prawo):
//   'stand' | 'walk' | 'seat' | 'recline' | 'horse' | 'kore'; o.c (barwa), o.flip (twarzą w lewo), o.relief: false.
//   AtKit.flipD(d) — odbicie ścieżki (M L C Q Z) w poziomie bez odbijania gradientu; AtKit.hash(a, b) → [0, 1).
//
// PRZYKŁAD (skarbczyk in antis frontem ku +y, 6×6 jak Mennica):
//   const AK = window.AtKit; const { C } = AK;
//   function draw(x0, y0, A) {
//     const K = AK.plot(A, x0, y0);
//     const pieces = [K.ground(K.sh(1.25, 0.15, 3.5, 3.65, 125, 0.18))];
//     let s = AK.krepis(K, 1.25, 0.15, 3.5, 3.65, 3, 9, C.hym, { top: C.marble });
//     s += AK.wall(K, 1.6, 0.5, 2.8, 2.52, 66, 'ashlar', { z: 9 });            // cella z ortostatami
//     s += AK.door(K, 'L', 3.02, 2.45, 3.1, 9, 48, { mat: 'bronze', bolt: true, consoles: true });
//     s += AK.anta(K, 1.6, 3.02, 0.26, 0.43, 9, 66);                             // anta tylna (lewa)
//     for (const gx of [2.4, 3.12]) s += AK.doric(K, gx, 3.28, 9, 66);
//     s += AK.anta(K, 4.14, 3.02, 0.26, 0.43, 9, 66);                            // anta przednia (prawa)
//     const R = { x0: 1.58, y0: 0.48, x1: 4.42, y1: 3.28 + AK.capDepth('doric', 66 / 11) };
//     s += AK.entablature(K, R, 75, 'doric', { cols: { x: [1.73, 2.4, 3.12, 4.27] }, colH: 66 });
//     s += AK.roof(K, R, 75 + 19.8, 'y', { ped: {} });
//     pieces.push(K.piece(3, 1.9, s));
//     pieces.push(K.piece(4.3, 5.8, AK.table(K, 4.3, 5.8, { h: 22 })));
//     return pieces;
//   }
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
(() => {
  const ART = window.Art;
  if (!ART || typeof ART.iso !== 'function') return;
  const { n1, shade } = ART;

  const U = 35.78; // px na pole wzdłuż osi (rysunek na ścianach)
  const RHO = 45.25; // px na pole: połowa szerokości poziomego okręgu o promieniu 1 pola na ekranie
  const SH = '40,28,12'; // miękki, brązowoszary cień (jak w Antyku)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const a2 = (v) => Math.round(clamp(v, 0, 1) * 100) / 100;
  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  // Odbicie ścieżki w poziomie (tylko polecenia M L C Q Z z parami liczb): gradient trzonu zostaje z prawej.
  const flipD = (d) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, (m) => (i++ % 2 ? m : String(n1(-Number(m))))); };

  // ---------- paleta (biblia §1.3) ----------
  const C = {
    // marmur pentelicki: gmachy, kolumny, posągi (żyłki miodowe tylko przy kryciu ≤ 15%)
    marble: '#ece6d8', marbleL: '#f8f4ec', marbleS: '#cdc3b0', marbleD: '#a99f8c', vein: '#dcc7a0',
    hym: '#b8bcbb', hymS: '#8f9493', // marmur hymettyjski: stopnie, posadzki, cokoły
    eleus: '#4d4a47', // wapień eleuzyński: tło fryzu
    poros: '#cdb98f', porosS: '#a8946c', // poros pirejski: fundamenty, mury
    polyg: '#b3a990', polygS: '#8c836f', // mur wielokątny, skała Akropolu
    plaster: '#ebe2cf', dado: '#9c3f2a', dadoO: '#b8823e', // tynk wapienny, malowany cokół
    mud: '#a8875c', mudS: '#94744d', // cegła suszona (tylko w budowie)
    tile: '#b5653b', tileD: '#8c4527', tileL: '#c9794a', ridge: '#9a4f2e', marbleR: '#dcd5c6',
    // polichromia (krycie 75–90%)
    blue: '#2f4f74', blueL: '#3d628c', trig: '#26364a', red: '#9b3a26', ochre: '#c8963c', gold: '#d9b25d',
    green: '#5b7a52', black: '#2a2522',
    bronze: '#c99a45', bronzeD: '#7a5420', bronzeL: '#ecc77d', statue: '#6e4f2e', statueL: '#b8935a',
    wood: '#8b5a2b', woodD: '#6b4421', iron: '#5b5d63', leather: '#6b4a2e', leatherD: '#3f2a18',
    linen: '#ece4d2', linenL: '#f7f2e6', linenS: '#c9bfa8', wool: '#e3d6b6', woolG: '#d9d4c8', woolB: '#8f7f66',
    clay: '#c4703a', glaze: '#1e1712', miltos: '#a5482a', slip: '#e9dfc8', clayRaw: '#b99a76',
    hull: '#2b2622', hullL: '#4a423a', hullG: '#6d6458', hullS: '#1a1714', cheek: '#9c3a24',
    sail: '#ece3cc', sailS: '#cdbf9f', seam: '#b9a986', brail: '#6b5a42', ringC: '#8a7454', rope: '#7a6448',
    olive: '#7b8a5c', maquis: '#7d8560', pine: '#3f4f33', fir: '#34402f', terra: '#9a6a48', dry: '#b9a874',
    lime: '#b9b09a', limeS: '#7f786b', sepia: '#3a2d24', ink: '#4a2c14',
  };

  // ---------- definicje (przedrostek at-kit-) ----------
  const lin = (id, stops, attrs = 'x1="0" x2="1"') => `<linearGradient id="${id}" ${attrs}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
  const DEF = {
    // trzon kolumny z marmuru pentelickiego: cień po lewej, blask po prawej (jak clsPalCol Antyku, cieplej)
    col: lin('at-kit-col', [[0, '#a99f8c'], [0.27, '#cdc3b0'], [0.64, '#f8f4ec'], [0.84, '#ede7da'], [1, '#d4cab7']]),
    // trzon w cieniu głębokiego ganku
    colS: lin('at-kit-colS', [[0, '#8c8476'], [0.3, '#aba392'], [0.66, '#d6cebe'], [1, '#bab19f']]),
    // trzon z porosu
    poros: lin('at-kit-poros', [[0, '#9a8763'], [0.3, '#b9a57d'], [0.66, '#dccba4'], [1, '#c2ae87']]),
    brz: lin('at-kit-brz', [[0, '#5e3f17'], [0.5, '#b98a3c'], [0.78, '#ecc77d'], [1, '#9a6a2a']]),
    // brąz posągowy, przyciemniany (nie zielony)
    brzD: lin('at-kit-brzD', [[0, '#3a2814'], [0.45, '#6e4f2e'], [0.76, '#b8935a'], [1, '#56402a']]),
    wood: lin('at-kit-wood', [[0, '#4a2e16'], [0.5, '#7d5228'], [0.78, '#a06a36'], [1, '#6b4421']]),
    roof: lin('at-kit-roof', [[0, '#ffe2c4', 0.16], [0.55, '#ffe2c4', 0], [1, '#3a0e02', 0.22]], 'x1="0" y1="0" x2="0" y2="1"'),
    // brzusiec naczynia z gliny: ciemny lewy bok, odblask z prawej
    vase: lin('at-kit-vase', [[0, '#1e0c03', 0.45], [0.36, '#1e0c03', 0.06], [0.6, '#fff0d6', 0], [0.76, '#fff0d6', 0.26], [0.92, '#fff0d6', 0.04], [1, '#1e0c03', 0.16]]),
    // czarny połysk: wąski, jasny odblask
    glaze: lin('at-kit-glaze', [[0, '#000000', 0.3], [0.5, '#ffffff', 0], [0.72, '#ffffff', 0.3], [0.84, '#ffffff', 0.06], [1, '#000000', 0.2]]),
    water: '<radialGradient id="at-kit-water" cx=".62" cy=".36" r=".72"><stop offset="0" stop-color="#e2ebe8"/><stop offset=".45" stop-color="#9fb6b5"/><stop offset="1" stop-color="#5f7d80"/></radialGradient>',
    halo: '<radialGradient id="at-kit-halo"><stop offset="0" stop-color="#ffcf73" stop-opacity=".5"/><stop offset=".5" stop-color="#f08a2e" stop-opacity=".2"/><stop offset="1" stop-color="#f07a22" stop-opacity="0"/></radialGradient>',
    // kursy dachówki korynckiej: same linie warstw równoległe do kalenicy (cień pod zakładem, jasny brzeg płyty);
    // rzędy kalypterów rysuje roof — bez krótkich pionowych spoin rdzenia, które dawały „cegiełki”
    tileL: '<pattern id="at-kit-tileL" patternUnits="userSpaceOnUse" width="12" height="6.4" patternTransform="skewY(26.565)"><path d="M0 6.4H12" stroke="rgba(70,20,5,.3)" stroke-width=".8"/><path d="M0 1.1H12" stroke="rgba(255,226,196,.13)" stroke-width=".7"/></pattern>',
    tileR: '<pattern id="at-kit-tileR" patternUnits="userSpaceOnUse" width="12" height="6.4" patternTransform="skewY(-26.565)"><path d="M0 6.4H12" stroke="rgba(70,20,5,.3)" stroke-width=".8"/><path d="M0 1.1H12" stroke="rgba(255,226,196,.13)" stroke-width=".7"/></pattern>',
  };
  const defs = (...names) => `<defs>${(names.length ? names : Object.keys(DEF)).map((k) => DEF[k] || '').join('')}</defs>`;

  // ---------- działka: pomocnicze funkcje w lokalnych współrzędnych ----------
  function plot(A, x0, y0) {
    const P = (x, y, z = 0) => A.iso(x0 + x, y0 + y, z);
    const mat = (m, p, inner) => `<g transform="matrix(${m},${n1(p[0])},${n1(p[1])})">${inner}</g>`;
    const ell = ([x, y], rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
    return {
      A, x0, y0, U, C, n1, shade, poly: A.poly, seg: A.seg, at: A.at, pts: A.pts,
      P,
      D: (x, y) => x0 + x + y0 + y,
      box: (x, y, w, d, h, c, z = 0) => A.box(x0 + x, y0 + y, w, d, h, c, z),
      boxM: (x, y, w, d, h, c, z = 0, m = 'stone', t = null) => A.boxM(x0 + x, y0 + y, w, d, h, c, z, m, t),
      fL: (Y, x1, x2, z1, z2) => A.faceL(y0 + Y, x0 + x1, x0 + x2, z1, z2),
      fR: (X, y1, y2, z1, z2) => A.faceR(x0 + X, y0 + y1, y0 + y2, z1, z2),
      topQ: (x1, y1, x2, y2, z) => A.topQ(x0 + x1, y0 + y1, x0 + x2, y0 + y2, z),
      onR: (X, y, z, inner) => mat('.894,-.447,0,1', P(X, y, z), inner),
      onL: (Y, x, z, inner) => mat('.894,.447,0,1', P(x, Y, z), inner),
      onT: (x, y, z, inner) => mat('.894,.447,-.894,.447', P(x, y, z), inner),
      sh: (x, y, w, d, h, a = 0.22) => A.shadowBox(x0 + x, y0 + y, w, d, h, a),
      shC: (x, y, rx, a = 0.24, z = 0) => { const [sx, sy] = P(x, y, z); return ell([sx - rx * 0.4, sy + rx * 0.1], rx * 1.5, rx * 0.55, `rgba(${SH},${a})`); },
      ell,
      circ: ([x, y], r, fill, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${extra}/>`,
      path: (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`,
      line: (pts, stroke, w = 1, extra = '') => `<polyline points="${A.pts(pts)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`,
      piece: (x, y, s) => ({ d: x0 + x + y0 + y, s }),
      ground: (s) => ({ ground: true, s }),
    };
  }

  // Napis ścieżki z punktów 2D.
  const pp = (a) => a.map(([u, v]) => `${n1(u)},${n1(v)}`).join('L');
  const st = (c, w, extra = '') => ` fill="none" stroke="${c}" stroke-width="${w}"${extra}`;

  // ---------- lica ścian (rysunek 2D: u w prawo wzdłuż lica w px, v = −wysokość nad stopą strefy) ----------
  // Ciosy w warstwach (isodomos): spoiny pionowe przesunięte o pół ciosu co warstwę, jasny brzeg pod spoiną
  // wsporną (światło z góry), kilka jaśniejszych i ciemniejszych ciosów. lit: 1 — lico w słońcu, 0 — w cieniu.
  function ashFace(len, hz, seed, lit, ch = 7, blk = 26, k = 1) {
    if (len < 6 || hz < 3) return '';
    const rows = Math.max(1, Math.round(hz / ch));
    const rh = hz / rows;
    let bed = '';
    let head = '';
    let hi = '';
    let lt = '';
    let dk = '';
    for (let r = 0; r < rows; r++) {
      const v1 = -r * rh;
      const v2 = -(r + 1) * rh;
      if (r > 0) bed += `M0,${n1(v1)}H${n1(len)}`;
      if (rh > 3) hi += `M0,${n1(v2 + 0.9)}H${n1(len)}`;
      let u = (r % 2 ? -blk / 2 : 0) - hash(seed, 7.7) * blk;
      for (let i = 0; i < 90 && u < len; i++) {
        const bl = blk * (0.86 + 0.28 * hash(seed + r * 3.1, i + 0.5));
        const a = Math.max(0, u);
        const b = Math.min(len, u + bl);
        const t = hash(seed + r * 7.3, i + 11);
        if (b - a > 3) {
          const q = `M${n1(a + 0.5)},${n1(v1 - 0.4)}H${n1(b - 0.5)}V${n1(v2 + 1.3)}H${n1(a + 0.5)}Z`;
          if (t > 0.76) lt += q;
          else if (t < 0.22) dk += q;
        }
        u += bl;
        if (u > 2 && u < len - 2) head += `M${n1(u)},${n1(v1)}V${n1(v2)}`;
      }
    }
    return (lt ? `<path d="${lt}" fill="rgba(255,248,228,${a2((0.07 + lit * 0.06) * k)})"/>` : '')
      + (dk ? `<path d="${dk}" fill="rgba(70,46,20,${a2((0.06 + (1 - lit) * 0.03) * k)})"/>` : '')
      + (hi ? `<path d="${hi}"${st(`rgba(255,248,228,${a2((0.1 + lit * 0.16) * k)})`, 0.7)}/>` : '')
      + (bed ? `<path d="${bed}"${st(`rgba(66,44,20,${a2(0.3 * k)})`, 0.8)}/>` : '')
      + (head ? `<path d="${head}"${st(`rgba(66,44,20,${a2(0.26 * k)})`, 0.7)}/>` : '');
  }

  // Ortostaty: wysokie płyty z marmuru na dole ściany, spoiny co ok. 0.5–0.7 pola, fazowana górna krawędź,
  // delikatne miodowe żyłki.
  function orthoFace(len, hz, seed, lit) {
    let head = '';
    let lt = '';
    let vein = '';
    let u = -hash(seed, 3.3) * 12;
    for (let i = 0; i < 40 && u < len; i++) {
      const bl = U * (0.5 + 0.22 * hash(seed + i, 9.1));
      const a = Math.max(0, u);
      const b = Math.min(len, u + bl);
      if (b - a > 4) {
        if (hash(seed * 1.3, i) > 0.62) lt += `M${n1(a + 0.6)},-0.6H${n1(b - 0.6)}V${n1(-hz + 1.4)}H${n1(a + 0.6)}Z`;
        if (hash(seed + 5.5, i) > 0.45) {
          const va = -hz * (0.15 + 0.2 * hash(i, seed));
          vein += `M${n1(a + (b - a) * 0.15)},${n1(va)}Q${n1(a + (b - a) * 0.5)},${n1(va - hz * 0.35)} ${n1(a + (b - a) * 0.86)},${n1(-hz * (0.62 + 0.2 * hash(seed, i)))}`;
        }
      }
      u += bl;
      if (u > 2 && u < len - 2) head += `M${n1(u)},0V${n1(-hz)}`;
    }
    return (lt ? `<path d="${lt}" fill="rgba(255,250,236,${a2(0.08 + lit * 0.06)})"/>` : '')
      + (vein ? `<path d="${vein}"${st('#c8b48a', 0.5, ' opacity=".2"')}/>` : '')
      + `<path d="M0,${n1(-hz + 0.9)}H${n1(len)}"${st(`rgba(255,250,236,${a2(0.18 + lit * 0.2)})`, 0.7)}/>`
      + `<path d="M0,${n1(-hz)}H${n1(len)}"${st('rgba(66,44,20,.34)', 0.8)}/>`
      + (head ? `<path d="${head}"${st('rgba(66,44,20,.28)', 0.7)}/>` : '');
  }

  // Cokół z kamienia łamanego: nieregularne kamienie w dwóch–trzech warstwach na ciemniejszej zaprawie.
  function rubbleFace(len, hz, seed, base) {
    const rows = Math.max(1, Math.round(hz / 5.2));
    const rh = hz / rows;
    const tones = ['', '', ''];
    for (let r = 0; r < rows; r++) {
      let u = -hash(seed + r, 1.3) * 5;
      for (let i = 0; i < 90 && u < len; i++) {
        const sl = 4.6 + hash(seed + r * 3.3, i * 1.1) * 6.4;
        const a = Math.max(0.4, u + 0.45);
        const b = Math.min(len - 0.4, u + sl - 0.45);
        if (b - a > 1.6) {
          const lo = -r * rh - 0.45 - hash(i + 0.3, r + seed) * 0.5;
          const hi = -(r + 1) * rh + 0.45 + hash(r + 0.7, i + seed) * 0.5;
          const m = (lo + hi) / 2;
          const j = (q) => (hash(seed + i * 1.9 + q, r * 2.3) - 0.5) * 1.1;
          const w = b - a;
          tones[Math.floor(hash(i * 5.3 + seed, r * 1.7) * 2.999)] += `M${n1(a)},${n1(m + j(1))}L${n1(a + w * 0.3 + j(2))},${n1(lo)}L${n1(b - w * 0.25 + j(3))},${n1(lo + j(4) * 0.4)}L${n1(b)},${n1(m + j(5))}L${n1(b - w * 0.3 + j(6))},${n1(hi)}L${n1(a + w * 0.25 + j(7))},${n1(hi - j(8) * 0.4)}Z`;
        }
        u += sl;
      }
    }
    const ed = ' stroke="rgba(50,36,18,.3)" stroke-width=".45" stroke-linejoin="round"';
    return `<rect x="0" y="${n1(-hz)}" width="${n1(len)}" height="${n1(hz)}" fill="${shade(base, -0.16)}"/>`
      + `<path d="${tones[0]}" fill="${shade(base, 0.03)}"${ed}/><path d="${tones[1]}" fill="${shade(base, 0.11)}"${ed}/><path d="${tones[2]}" fill="${shade(base, -0.05)}"${ed}/>`
      + `<path d="M0,${n1(-hz + 0.5)}H${n1(len)}"${st('rgba(255,248,228,.18)', 0.6)}/>`;
  }

  // Mur z wieloboków: faliste spoiny wsporne i ukośne spoiny między nimi, jasny brzeg pod każdą spoiną.
  function polyFace(len, hz, seed, lit) {
    const rows = Math.max(1, Math.round(hz / 8.5));
    const rh = hz / rows;
    const lines = [];
    for (let r = 0; r <= rows; r++) {
      const pts = [];
      let u = 0;
      for (let i = 0; i < 80; i++) {
        const edge = r === 0 || r === rows;
        pts.push([u, -r * rh + (edge ? 0 : (hash(seed + r * 5.1, i * 1.3) - 0.5) * rh * 0.62)]);
        if (u >= len) break;
        u = Math.min(len, u + 6 + hash(seed + r * 2.7, i * 1.7) * 9);
      }
      lines.push(pts);
    }
    const vAt = (r, u) => {
      const L = lines[r];
      for (let i = 1; i < L.length; i++) {
        if (u <= L[i][0]) {
          const t = (u - L[i - 1][0]) / Math.max(0.01, L[i][0] - L[i - 1][0]);
          return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t;
        }
      }
      return L[L.length - 1][1];
    };
    let jn = '';
    let hl = '';
    let lt = '';
    let dk = '';
    for (let r = 1; r < rows; r++) {
      jn += `M${pp(lines[r])}`;
      hl += `M${pp(lines[r].map(([u, v]) => [u, v + 0.8]))}`;
    }
    for (let r = 0; r < rows; r++) {
      let u = 3 + hash(seed + r * 2.9, 1) * 12;
      let prev = 0;
      for (let i = 0; i < 40 && u < len - 2; i++) {
        const u2 = clamp(u + (hash(seed + r, i + 3) - 0.5) * 9, 1, len - 1);
        jn += `M${n1(u)},${n1(vAt(r, u))}L${n1(u2)},${n1(vAt(r + 1, u2))}`;
        const t = hash(seed + r * 4.1, i * 2.3);
        if (t > 0.72 || t < 0.2) {
          const q = `M${n1(prev + 0.8)},${n1(vAt(r, prev + 0.8) - 0.6)}L${n1(u - 0.8)},${n1(vAt(r, u - 0.8) - 0.6)}L${n1(u2 - 0.8)},${n1(vAt(r + 1, u2 - 0.8) + 0.9)}L${n1(prev + 0.8)},${n1(vAt(r + 1, prev + 0.8) + 0.9)}Z`;
          if (t > 0.72) lt += q;
          else dk += q;
        }
        prev = u2;
        u += 9 + hash(seed + r * 1.3, i + 0.7) * 12;
      }
    }
    return (lt ? `<path d="${lt}" fill="rgba(255,248,228,${a2(0.07 + lit * 0.06)})"/>` : '')
      + (dk ? `<path d="${dk}" fill="rgba(60,42,20,.08)"/>` : '')
      + `<path d="${hl}"${st(`rgba(255,248,228,${a2(0.12 + lit * 0.16)})`, 0.7)}/>`
      + `<path d="${jn}"${st('rgba(56,40,20,.42)', 0.8, ' stroke-linejoin="round"')}/>`;
  }

  // Strefy ściany od dołu: { h, c, tex, out } (out — występ lica w polach).
  function wallZones(kind, h, o) {
    const Z = [];
    if (kind === 'mudbrick') {
      const sc = Math.min(h, o.socle ?? 12);
      const dh = o.dado === false ? 0 : Math.min(h - sc, o.dh ?? 7);
      Z.push({ h: sc, c: o.socleC || C.polyg, tex: 'rubble', out: 0.025 });
      if (dh > 0) Z.push({ h: dh, c: o.dado === 'ochre' ? C.dadoO : (o.dado || C.dado), tex: 'dado' });
      if (h - sc - dh > 0) Z.push({ h: h - sc - dh, c: o.c || C.plaster, tex: 'plaster' });
    } else if (kind === 'polygonal') {
      const cp = Math.min(h * 0.4, o.coping ?? 3);
      Z.push({ h: h - cp, c: o.c || C.polyg, tex: 'poly' });
      if (cp > 0) Z.push({ h: cp, c: o.copC || C.poros, tex: 'cope', out: 0.03 });
    } else {
      const b = Math.min(h * 0.2, o.base ?? 3);
      const oh = o.ortho === false ? 0 : Math.min(h - b, o.oh ?? clamp(Math.round(h * 0.24), 8, 16));
      const cap = o.cap ?? 0;
      if (b > 0) Z.push({ h: b, c: o.baseC || C.hym, tex: 'plain', out: 0.02 });
      if (oh > 0) Z.push({ h: oh, c: o.orthoC || C.marble, tex: 'ortho' });
      const rest = h - b - oh - cap;
      if (rest > 0) Z.push({ h: rest, c: o.plaster ? (o.c || C.plaster) : (o.c || C.poros), tex: o.plaster ? 'stucco' : 'ash' });
      if (cap > 0) Z.push({ h: cap, c: o.capC || C.marble, tex: 'plain', out: 0.015 });
    }
    return Z;
  }

  // Faktura malowana dla strefy ściany: [materiał, krycie].
  const MAT_TEX = { ash: ['stone', 0.5], ortho: ['stone', 0.42], poly: ['stone', 0.8], rubble: ['stone', 0.8], plain: ['stone', 0.45], cope: ['stone', 0.6], stucco: ['plaster', 0.6], plaster: ['plaster', 0.6], dado: ['plaster', 0.5] };
  function wall(K, x, y, w, d, h, kind = 'ashlar', o = {}) {
    const z0 = o.z || 0;
    const X = x + w;
    const Y = y + d;
    const seed = o.seed ?? Math.round((K.x0 + x) * 17.3 + (K.y0 + y) * 7.9 + z0 * 0.31);
    const zones = wallZones(kind, h, o);
    const showL = o.faces !== 'R';
    const showR = o.faces !== 'L';
    let s = '';
    let z = z0;
    zones.forEach((Z, i) => {
      const e = Z.out || 0;
      const z1 = z;
      const z2 = z + Z.h;
      const xa = x - e;
      const xb = X + e;
      const ya = y - e;
      const yb = Y + e;
      const cL = shade(Z.c, -0.26);
      const cR = shade(Z.c, -0.09);
      const lenL = (xb - xa) * U;
      const lenR = (yb - ya) * U;
      const sd = seed + i * 31;
      // malowana faktura materiału pod rysunkiem lica (Art.atMatTex z art.js; marmur i tynk delikatniej)
      const mt = MAT_TEX[Z.tex] || ['stone', 0.5];
      const tex = (len, lit, base, sdd) => (ART.atMatTex ? ART.atMatTex(len, 0, Z.h, mt[0], sdd, mt[1]) : '') + texOf(len, lit, base, sdd);
      const texOf = (len, lit, base, sdd) => {
        switch (Z.tex) {
          case 'ash': return ashFace(len, Z.h, sdd, lit, o.ch ?? 7, o.blk ?? 26);
          case 'stucco': return ashFace(len, Z.h, sdd, lit, o.ch ?? 7, o.blk ?? 26, 0.32);
          case 'ortho': return orthoFace(len, Z.h, sdd, lit);
          case 'rubble': return rubbleFace(len, Z.h, sdd, base);
          case 'poly': return polyFace(len, Z.h, sdd, lit);
          case 'dado': return `<path d="M0,${n1(-Z.h + 0.5)}H${n1(len)}"${st('rgba(50,18,8,.45)', 0.8)}/><path d="M0,-0.5H${n1(len)}"${st('rgba(50,18,8,.25)', 0.6)}/>`;
          case 'plaster': {
            if (!o.soot) return '';
            // sadza osiada pod okapem nierównym, miękkim pasem (dwie warstwy o falistym dolnym brzegu)
            const band = (depth, sdd2) => {
              const pts = [[0, -Z.h], [len, -Z.h]];
              for (let u = len, i = 0; u > -0.01; u -= 5 + hash(sdd2, i) * 6, i++) pts.push([Math.max(0, u), -Z.h + depth * (0.45 + 0.9 * hash(sdd2 + i * 1.7, u))]);
              return `M${pp(pts)}Z`;
            };
            return `<path d="${band(Z.h * 0.42, sdd)}" fill="rgba(40,32,24,.09)"/><path d="${band(Z.h * 0.18, sdd + 9)}" fill="rgba(40,32,24,.11)"/>`;
          }
          default: return `<path d="M0,${n1(-Z.h + 0.5)}H${n1(len)}"${st(`rgba(255,250,236,${a2(0.2 + lit * 0.2)})`, 0.6)}/>`;
        }
      };
      if (showL) {
        s += K.poly(K.fL(yb, xa, xb, z1, z2), cL);
        if (Z.tex === 'plaster' || Z.tex === 'stucco' || Z.tex === 'dado') s += K.poly(K.fL(yb, xa, xb, z1, z2), 'url(#plasterL)');
        s += K.onL(yb, xa, z1, tex(lenL, 0, cL, sd));
      }
      if (showR) {
        s += K.poly(K.fR(xb, ya, yb, z1, z2), cR);
        if (Z.tex === 'plaster' || Z.tex === 'stucco' || Z.tex === 'dado') s += K.poly(K.fR(xb, ya, yb, z1, z2), 'url(#plasterR)');
        s += K.onR(xb, yb, z1, tex(lenR, 1, cR, sd + 17));
      }
      // wierzch strefy: występ (cokół, gzyms) zostaje widoczny jako wąski pasek; ostatnia — wierzch ściany
      if (e > 0 || i === zones.length - 1) {
        if (i < zones.length - 1 || o.top !== false) s += K.poly(K.topQ(xa, ya, xb, yb, z2), shade(Z.c, 0.1));
      }
      z = z2;
    });
    // cień kontaktowy i światło na całej wysokości (jak bryła rdzenia)
    if (h >= 8) {
      if (showL) s += K.poly(K.fL(Y, x, X, z0, z0 + h), 'url(#aoV)');
      if (showR) s += K.poly(K.fR(X, y, Y, z0, z0 + h), 'url(#aoV)') + K.poly(K.fR(X, y, Y, z0, z0 + h), 'url(#litR)');
    }
    if (o.top === 'pave') s += slabs(K, x, y, w, d, { z: z0 + h, c: shade(zones[zones.length - 1].c, 0.06), size: 0.42, joints: true });
    return s;
  }

  // ---------- płyty posadzki ----------
  function slabs(K, x, y, w, d, o = {}) {
    const z = o.z || 0;
    const c = o.c || C.hym;
    const size = o.size || 0.5;
    const along = o.along || (w >= d ? 'x' : 'y');
    const seed = o.seed ?? Math.round((K.x0 + x) * 11.1 + (K.y0 + y) * 5.3);
    const span = along === 'x' ? d : w;
    const len = along === 'x' ? w : d;
    const rows = Math.max(1, Math.round(span / size));
    const rs = span / rows;
    const vary = o.vary ?? 0.07;
    const P = (u, v) => (along === 'x' ? K.P(x + u, y + v, z) : K.P(x + v, y + u, z));
    const q = (u1, v1, u2, v2) => [P(u1, v1), P(u2, v1), P(u2, v2), P(u1, v2)];
    let fills = '';
    let jn = '';
    let hl = '';
    const M = (a) => `M${n1(a[0])},${n1(a[1])}`;
    const Lp = (a) => `L${n1(a[0])},${n1(a[1])}`;
    for (let j = 0; j < rows; j++) {
      const v1 = j * rs;
      const v2 = (j + 1) * rs;
      if (j > 0) {
        jn += M(P(0, v1)) + Lp(P(len, v1));
        // jasny brzeg płyty od słońca: przy spoinie wzdłuż x — od strony +y, wzdłuż y — od strony −x
        hl += along === 'x' ? M(P(0.02, v1 + 0.025)) + Lp(P(len, v1 + 0.025)) : M(P(0.02, v1 - 0.025)) + Lp(P(len, v1 - 0.025));
      }
      let u = 0;
      const off = ((j % 2) * 0.5 + hash(seed, j) * 0.25) * size;
      for (let i = 0; i < 120 && u < len - 0.001; i++) {
        let u2 = i === 0 ? off + size * (0.5 + 0.3 * hash(seed + j, i)) : u + size * (0.85 + 0.35 * hash(seed + j * 1.7, i));
        if (len - u2 < size * 0.35) u2 = len;
        u2 = Math.min(len, u2);
        if (!o.joints) fills += K.poly(q(u, v1, u2, v2), shade(c, (hash(seed + i * 3.1, j * 1.9) - 0.5) * 2 * vary));
        if (u2 < len) {
          jn += M(P(u2, v1)) + Lp(P(u2, v2));
          hl += along === 'x' ? M(P(u2 - 0.025, v1 + 0.02)) + Lp(P(u2 - 0.025, v2)) : M(P(u2 + 0.025, v1 + 0.02)) + Lp(P(u2 + 0.025, v2));
        }
        u = u2;
      }
    }
    // malowana faktura kamienia na całej posadzce (Art.AT_TEX z art.js), pod spoinami
    const tx = ART.AT_TEX?.stone && !o.joints ? K.poly(q(0, 0, len, span), 'url(#at-tx-stoneT)', ' opacity=".4"') : '';
    return fills + tx + (hl ? `<path d="${hl}"${st('rgba(255,250,234,.3)', 0.6)}/>` : '') + (jn ? `<path d="${jn}"${st('rgba(60,44,24,.32)', 0.75)}/>` : '');
  }

  // ---------- stopnie ----------
  function krepis(K, x, y, w, d, n = 3, h = 9, c = C.hym, o = {}) {
    const z0 = o.z || 0;
    const ins = o.inset ?? 0.08;
    const sh = h / n;
    const blk = o.blk ?? 0.45;
    const seed = Math.round((K.x0 + x) * 7 + (K.y0 + y) * 3);
    let s = '';
    for (let i = 0; i < n; i++) {
      const e = i * ins;
      const bx = x + e;
      const by = y + e;
      const bw = w - 2 * e;
      const bd = d - 2 * e;
      const zz = z0 + i * sh;
      const col = i === n - 1 && o.top ? o.top : shade(c, 0.025 * i);
      s += K.box(bx, by, bw, bd, sh, col, zz);
      let jn = '';
      const off = ((i % 2) * 0.5 + hash(seed, i) * 0.3) * blk;
      for (let t = bx + off + blk * 0.4; t < bx + bw - 0.08; t += blk * (0.85 + 0.3 * hash(seed + i, t))) {
        const a = K.P(t, by + bd, zz);
        const b = K.P(t, by + bd, zz + sh);
        jn += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
      }
      for (let t = by + off + blk * 0.4; t < by + bd - 0.08; t += blk * (0.85 + 0.3 * hash(seed + i * 2, t))) {
        const a = K.P(bx + bw, t, zz);
        const b = K.P(bx + bw, t, zz + sh);
        jn += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
      }
      const p1 = K.P(bx, by + bd, zz + sh);
      const p2 = K.P(bx + bw, by + bd, zz + sh);
      const p3 = K.P(bx + bw, by, zz + sh);
      s += `<path d="${jn}"${st('rgba(60,45,25,.3)', 0.6)}/><path d="M${n1(p1[0])},${n1(p1[1])}L${n1(p2[0])},${n1(p2[1])}L${n1(p3[0])},${n1(p3[1])}"${st('rgba(255,250,236,.42)', 0.6)}/>`;
    }
    if (o.pave !== false) {
      const e = (n - 1) * ins;
      s += slabs(K, x + e, y + e, w - 2 * e, d - 2 * e, { z: z0 + h, size: o.size ?? 0.42, joints: true });
    }
    return s;
  }

  // Bieg schodów: n stopni (razem h px) schodzących ku +x (axis 'x') albo ku +y (axis 'y'), z policzkami.
  function steps(K, x, y, w, d, n, h, axis = 'x', o = {}) {
    const z0 = o.z || 0;
    const c = o.c || C.hym;
    const cc = o.cheekC || C.marble;
    const cw = o.cheeks ? (o.cw ?? 0.12) : 0;
    const lo = 4; // wysokość dolnego końca policzka
    const cap = 3; // policzek wystaje ponad górny stopień
    let s = '';
    const cheek = (near) => {
      // policzek: pochyły blok wzdłuż biegu; widoczne: lico zewnętrzne (bliższy) albo wewnętrzne (dalszy), wierzch, czoło
      if (axis === 'x') {
        const ya = near ? y + d - cw : y;
        const yb = ya + cw;
        const F = near ? yb : yb; // lico ku +y (widoczne w obu przypadkach)
        let t = K.poly([K.P(x, ya, z0 + h + cap), K.P(x + w, ya, z0 + lo), K.P(x + w, yb, z0 + lo), K.P(x, yb, z0 + h + cap)], shade(cc, 0.08));
        t += K.poly([K.P(x, F, z0), K.P(x + w, F, z0), K.P(x + w, F, z0 + lo), K.P(x, F, z0 + h + cap)], shade(cc, -0.26));
        t += K.poly([K.P(x, F, z0), K.P(x + w, F, z0), K.P(x + w, F, z0 + lo), K.P(x, F, z0 + h + cap)], 'url(#stoneL)');
        t += K.poly(K.fR(x + w, ya, yb, z0, z0 + lo), shade(cc, -0.09));
        return t;
      }
      const xa = near ? x + w - cw : x;
      const xb = xa + cw;
      let t = K.poly([K.P(xa, y, z0 + h + cap), K.P(xb, y, z0 + h + cap), K.P(xb, y + d, z0 + lo), K.P(xa, y + d, z0 + lo)], shade(cc, 0.08));
      t += K.poly([K.P(xb, y, z0), K.P(xb, y + d, z0), K.P(xb, y + d, z0 + lo), K.P(xb, y, z0 + h + cap)], shade(cc, -0.09));
      t += K.poly([K.P(xb, y, z0), K.P(xb, y + d, z0), K.P(xb, y + d, z0 + lo), K.P(xb, y, z0 + h + cap)], 'url(#stoneR)');
      t += K.poly(K.fL(y + d, xa, xb, z0, z0 + lo), shade(cc, -0.26));
      return t;
    };
    if (cw) s += cheek(false);
    let jn = '';
    let nose = '';
    const ln = (a, b) => `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
    for (let i = 0; i < n; i++) {
      const hz = h - (i * h) / n;
      const col = shade(c, i * 0.012);
      if (axis === 'x') {
        const sx = x + (i * w) / n;
        const sw = w / n;
        s += K.box(sx, y + cw, sw, d - 2 * cw, hz, col, z0);
        nose += ln(K.P(sx + sw, y + cw, z0 + hz), K.P(sx + sw, y + d - cw, z0 + hz));
        for (let t = y + cw + 0.4 + (i % 2) * 0.22; t < y + d - cw - 0.1; t += 0.45) jn += ln(K.P(sx + sw, t, z0 + hz - h / n), K.P(sx + sw, t, z0 + hz));
      } else {
        const sy = y + (i * d) / n;
        const sd = d / n;
        s += K.box(x + cw, sy, w - 2 * cw, sd, hz, col, z0);
        nose += ln(K.P(x + cw, sy + sd, z0 + hz), K.P(x + w - cw, sy + sd, z0 + hz));
        for (let t = x + cw + 0.4 + (i % 2) * 0.22; t < x + w - cw - 0.1; t += 0.45) jn += ln(K.P(t, sy + sd, z0 + hz - h / n), K.P(t, sy + sd, z0 + hz));
      }
    }
    s += `<path d="${jn}"${st('rgba(60,45,25,.28)', 0.55)}/><path d="${nose}"${st('rgba(255,250,236,.4)', 0.6)}/>`;
    if (cw) s += cheek(true);
    return s;
  }

  // ---------- kolumny ----------
  // Pierścień na trzonie: przednia połowa elipsy (rzut poziomego okręgu).
  const arcF = (x, y, rx, ry) => `M${n1(x - rx)},${n1(y)}A${n1(rx)},${n1(ry)} 0 0 0 ${n1(x + rx)},${n1(y)}`;
  const ringArc = (x, y, r) => arcF(x, y, r, r * 0.5);

  // Głębokość kapitelu od osi kolumny do lica abakusu, w polach: tyle lico belkowania (R.y1 albo R.x1) wychodzi
  // przed oś kolumn, żeby abakus i echinus były widać pod architrawem.
  const capDepth = (kind, r) => (kind === 'ionic' ? 1.05 : 1.12) * r / RHO;

  function doric(K, gx, gy, z, h, r, o = {}) {
    r = r || h / 11;
    const [x, y] = K.P(gx, gy, z);
    const rt = r * 0.78; // górny promień trzonu
    const ra = r * 1.1; // promień górnej krawędzi echinusu
    const hab = Math.max(1.8, r * 0.32);
    const hec = Math.max(2.6, r * 0.7); // echinus wyższy niż w naturze: z góry abakus zasłania większą jego część
    const hs = h - hab - hec;
    const yt = y - hs;
    const fill = o.fill || 'url(#at-kit-col)';
    let s = o.shadow === false ? '' : K.ell([x - r * 0.45, y + r * 0.12], r * 1.55, r * 0.55, `rgba(${SH},.24)`);
    // trzon z entazą (największe wybrzuszenie ok. 0.4 wysokości), dół — przednia połowa elipsy
    s += `<path d="M${n1(x - r)},${n1(y)} Q${n1(x - r * 1.045)},${n1(y - hs * 0.42)} ${n1(x - rt)},${n1(yt)} L${n1(x + rt)},${n1(yt)} Q${n1(x + r * 1.045)},${n1(y - hs * 0.42)} ${n1(x + r)},${n1(y)} A${n1(r)},${n1(r * 0.5)} 0 0 1 ${n1(x - r)},${n1(y)} Z" fill="${fill}"/>`;
    if (o.flutes !== false) {
      // grzbiety płytkich żłobków (dwadzieścia na obwodzie; na widocznej połowie rysujemy pięć) i ich jasne krawędzie
      const F = r >= 4 ? [-0.87, -0.5, 0, 0.5, 0.87] : r >= 2.5 ? [-0.6, 0, 0.6] : [0];
      let dk = '';
      let lt = '';
      for (const f of F) {
        const q = Math.sqrt(1 - f * f);
        const b = [x + f * r, y + r * 0.5 * q - 0.3];
        const t = [x + f * rt, yt + rt * 0.5 * q + 1.6];
        dk += `M${n1(b[0])},${n1(b[1])}L${n1(t[0])},${n1(t[1])}`;
        if (f > -0.3) lt += `M${n1(b[0] + 0.45)},${n1(b[1])}L${n1(t[0] + 0.4)},${n1(t[1])}`;
      }
      s += `<path d="${dk}"${st('rgba(95,80,55,.27)', 0.5)}/>` + (lt ? `<path d="${lt}"${st('rgba(255,252,242,.34)', 0.45)}/>` : '');
    }
    // szyjka: rowek (hypotrachelion) i trzy pierścienie (annuli) pod echinusem
    s += `<path d="${ringArc(x, yt + Math.max(2.2, hec * 0.9), rt * 1.005)}"${st('rgba(95,80,55,.42)', 0.5)}/>`;
    s += `<path d="${ringArc(x, yt + 0.25, rt)}${ringArc(x, yt + 0.8, rt)}${ringArc(x, yt + 1.35, rt)}"${st('rgba(95,80,55,.42)', 0.38)}/>`;
    // echinus: pas między przednim łukiem szyjki a przednim łukiem górnej krawędzi (poduszka rozszerzona ku
    // abakusowi); u dołu w cieniu, u góry jasny brzeg
    const re = ra * 0.97;
    const ec = `M${n1(x - rt)},${n1(yt)} C${n1(x - rt - (re - rt) * 0.15)},${n1(yt - hec * 0.35)} ${n1(x - re)},${n1(yt - hec * 0.62)} ${n1(x - re)},${n1(yt - hec)} A${n1(re)},${n1(re * 0.5)} 0 0 0 ${n1(x + re)},${n1(yt - hec)} C${n1(x + re)},${n1(yt - hec * 0.62)} ${n1(x + rt + (re - rt) * 0.15)},${n1(yt - hec * 0.35)} ${n1(x + rt)},${n1(yt)} A${n1(rt)},${n1(rt * 0.5)} 0 0 1 ${n1(x - rt)},${n1(yt)} Z`;
    s += `<path d="${ec}" fill="${fill}"/><path d="${ec}" fill="rgba(70,55,35,.1)"/>`;
    s += `<path d="${ringArc(x, yt - hec * 0.94, re * 0.99)}"${st('rgba(255,252,242,.42)', 0.6)}/>`;
    s += `<path d="${ringArc(x, yt - hec * 0.18, rt * 1.04)}"${st('rgba(70,55,35,.3)', 0.5)}/>`;
    // abakus: kwadratowa płyta, bok trochę większy niż średnica echinusu; pod nim wąski cień na echinusie
    const q = 2 * capDepth('doric', r);
    const zb = z + h - hab;
    s += K.poly([K.P(gx - q / 2, gy + q / 2, zb - 0.7), K.P(gx + q / 2, gy + q / 2, zb - 0.7), K.P(gx + q / 2, gy - q / 2, zb - 0.7), K.P(gx + q / 2, gy - q / 2, zb), K.P(gx + q / 2, gy + q / 2, zb), K.P(gx - q / 2, gy + q / 2, zb)], 'rgba(60,45,25,.22)');
    s += K.box(gx - q / 2, gy - q / 2, q, q, hab, o.abC || C.marble, zb);
    return s;
  }

  // Spirala woluty (2D): środek (cx, cy), promień R, dir 1 — zwija się w prawo od góry, −1 — w lewo.
  function spiral(cx, cy, R, dir) {
    const pts = [];
    const turns = 2.4;
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const ph = t * turns * Math.PI * 2 * dir;
      const rr = R * (1 - 0.78 * t);
      pts.push([cx + rr * Math.sin(ph), cy - rr * Math.cos(ph)]);
    }
    return `M${pp(pts)}`;
  }

  // Wymiary kapitelu jońskiego (px, względem promienia trzonu r): połowa szerokości, promień i środek woluty.
  const ICAP = { W: 1.78, vr: 0.58, vy: -0.36, cT: -0.94 };
  // Kapitel joński w płaszczyźnie fasady (2D, środek w osi kolumny na górze trzonu, v w górę ujemne).
  function ionicCap(r, lit, o) {
    const W = r * ICAP.W;
    const vr = r * ICAP.vr;
    const vx = W - vr;
    const vy = r * ICAP.vy;
    const cT = r * ICAP.cT; // spód abakusu
    const c = lit ? '#f4efe4' : '#dad2c2';
    const c2 = shade(c, -0.08);
    const ln = lit ? 'rgba(96,76,50,.7)' : 'rgba(64,50,32,.7)';
    const lw = n1(Math.max(0.36, r * 0.1));
    let s = '';
    // kanał między wolutami (lekko obwisły), ciemniejszy, z obramieniem
    const cb = vy - vr * 0.62;
    s += `<path d="M${n1(-vx)},${n1(cT)} L${n1(vx)},${n1(cT)} L${n1(vx)},${n1(cb)} Q0,${n1(cb + r * 0.12)} ${n1(-vx)},${n1(cb)} Z" fill="${c2}" stroke="${ln}" stroke-width="${n1(lw * 0.8)}"/>`;
    // echinus z jajownikiem (kreski na zmianę czerwone i błękitne) między wolutami
    const eT = cb + r * 0.06;
    const eB = -r * 0.08;
    s += `<path d="M${n1(-vx * 0.86)},${n1(eT)} Q${n1(-vx * 0.86)},${n1(eB)} 0,${n1(eB)} Q${n1(vx * 0.86)},${n1(eB)} ${n1(vx * 0.86)},${n1(eT)} Z" fill="${c}" stroke="${ln}" stroke-width="${n1(lw * 0.6)}"/>`;
    if (o.paint !== false && r >= 2.4) {
      const ev = (eT + eB) / 2;
      const dash = n1(Math.max(0.6, r * 0.24));
      const dd = `M${n1(-vx * 0.72)},${n1(ev - r * 0.05)} Q0,${n1(ev + r * 0.2)} ${n1(vx * 0.72)},${n1(ev - r * 0.05)}`;
      s += `<path d="${dd}"${st(C.red, n1(Math.max(0.5, r * 0.15)), ` stroke-dasharray="${dash} ${dash}" opacity=".8"`)}/>`;
      s += `<path d="${dd}"${st(C.blue, n1(Math.max(0.5, r * 0.15)), ` stroke-dasharray="${dash} ${dash}" stroke-dashoffset="${dash}" opacity=".8"`)}/>`;
    }
    // astragal (perełki) pod echinusem
    s += `<path d="M${n1(-r * 0.8)},${n1(-r * 0.02)} H${n1(r * 0.8)}"${st(ln, n1(Math.max(0.45, r * 0.13)), ` stroke-dasharray="${n1(Math.max(0.4, r * 0.1))} ${n1(Math.max(0.5, r * 0.15))}" stroke-linecap="round"`)}/>`;
    // woluty: tarcza z ciemniejszym brzegiem, spirala, oko
    for (const dir of [-1, 1]) {
      const cx = dir * vx;
      s += `<circle cx="${n1(cx)}" cy="${n1(vy)}" r="${n1(vr)}" fill="${c}" stroke="${ln}" stroke-width="${lw}"/>`;
      s += `<circle cx="${n1(cx - vr * 0.12)}" cy="${n1(vy + vr * 0.1)}" r="${n1(vr * 0.86)}" fill="rgba(60,45,25,${lit ? 0.08 : 0.12})"/>`;
      s += `<path d="${spiral(cx, vy, vr * 0.9, dir)}"${st(ln, lw, ' stroke-linecap="round"')}/>`;
      s += `<circle cx="${n1(cx + dir * vr * 0.06)}" cy="${n1(vy + vr * 0.04)}" r="${n1(Math.max(0.45, vr * 0.2))}" fill="${o.gold ? C.gold : shade(c, -0.24)}"/>`;
    }
    return s;
  }
  // Bok kapitelu jońskiego (poduszka z pasem) w płaszczyźnie bocznej: walec o średnicy woluty, Lb — długość w px.
  function ionicSide(r, Lb, lit) {
    const vr = r * ICAP.vr;
    const vy = r * ICAP.vy;
    const c = lit ? '#efe9dd' : '#cfc7b6';
    const ln = lit ? 'rgba(96,76,50,.6)' : 'rgba(64,50,32,.6)';
    const top = vy - vr;
    const bot = vy + vr;
    const m = Lb / 2;
    return `<path d="M0,${n1(top)} Q${n1(m)},${n1(top + vr * 0.42)} ${n1(Lb)},${n1(top)} L${n1(Lb)},${n1(bot)} Q${n1(m)},${n1(bot - vr * 0.42)} 0,${n1(bot)} Z" fill="${c}" stroke="${ln}" stroke-width=".35"/>`
      + `<path d="M0,${n1(vy + vr * 0.15)} Q${n1(m)},${n1(vy + vr * 0.25)} ${n1(Lb)},${n1(vy + vr * 0.15)} L${n1(Lb)},${n1(bot)} Q${n1(m)},${n1(bot - vr * 0.42)} 0,${n1(bot)} Z" fill="rgba(60,45,25,.16)"/>`
      + `<path d="M${n1(m - 0.55)},${n1(top + vr * 0.36)}V${n1(bot - vr * 0.36)}M${n1(m + 0.55)},${n1(top + vr * 0.36)}V${n1(bot - vr * 0.36)}"${st(ln, 0.45)}/>`;
  }

  function ionic(K, gx, gy, z, h, r, o = {}) {
    r = r || h / 18;
    const face = o.face === 'x' ? 'x' : 'y';
    const [x, y] = K.P(gx, gy, z);
    const hb = Math.max(2.6, r * 0.62);
    const hc = Math.max(3.4, r * 1.12); // kapitel z abakusem
    const ys = y - hb;
    const yt = y - (h - hc);
    const rt = r * 0.86;
    const fill = o.fill || 'url(#at-kit-col)';
    let s = o.shadow === false ? '' : K.ell([x - r * 0.5, y + r * 0.12], r * 1.7, r * 0.6, `rgba(${SH},.24)`);
    // baza attycka: dolny wałek, wklęsk w cieniu, górny wałek, listwa
    s += K.ell([x, y - 0.3], r * 1.42, r * 0.7, C.marbleS);
    s += K.ell([x, y - hb * 0.3], r * 1.38, r * 0.67, fill);
    s += K.ell([x, y - hb * 0.56], r * 1.12, r * 0.55, '#b9af9c');
    s += K.ell([x, y - hb * 0.76], r * 1.2, r * 0.58, fill);
    s += K.ell([x, ys + 0.2], r * 1.03, r * 0.5, C.marbleL);
    // trzon: lekkie zwężenie, gęste żłobki z listewkami
    s += `<path d="M${n1(x - r)},${n1(ys)} L${n1(x - rt)},${n1(yt)} L${n1(x + rt)},${n1(yt)} L${n1(x + r)},${n1(ys)} A${n1(r)},${n1(r * 0.5)} 0 0 1 ${n1(x - r)},${n1(ys)} Z" fill="${fill}"/>`;
    if (o.flutes !== false) {
      const F = r >= 3.4 ? [-0.93, -0.66, -0.26, 0.26, 0.66, 0.93] : r >= 2 ? [-0.6, 0, 0.6] : [0];
      let dk = '';
      let lt = '';
      for (const f of F) {
        const q = Math.sqrt(1 - f * f);
        const b = [x + f * r, ys + r * 0.5 * q - 0.4];
        const t = [x + f * rt, yt + rt * 0.5 * q + 0.8];
        dk += `M${n1(b[0])},${n1(b[1])}L${n1(t[0])},${n1(t[1])}`;
        if (f > -0.3) lt += `M${n1(b[0] + 0.4)},${n1(b[1])}L${n1(t[0] + 0.35)},${n1(t[1])}`;
      }
      s += `<path d="${dk}"${st('rgba(95,80,55,.26)', 0.42)}/>` + (lt ? `<path d="${lt}"${st('rgba(255,252,242,.32)', 0.4)}/>` : '');
    }
    // kapitel: płaszczyzna fasady przed osią o promień trzonu; bok (poduszka) w płaszczyźnie skrajnej woluty
    const del = r / RHO;
    const dA = capDepth('ionic', r);
    const zc = z + h - hc;
    const W = r * ICAP.W;
    const abH = Math.max(0.9, r * 0.2);
    const aw = (W * 0.8) / U;
    const Lb = 2 * del * U;
    if (face === 'y') {
      s += K.onR(gx + (W * 0.96) / U, gy + del, zc, ionicSide(r, Lb, true));
      s += K.onL(gy + del, gx, zc, ionicCap(r, false, o));
      s += K.box(gx - aw, gy - dA, 2 * aw, 2 * dA, abH, C.marbleL, z + h - abH);
    } else {
      s += K.onL(gy + (W * 0.96) / U, gx - del, zc, ionicSide(r, Lb, false));
      s += K.onR(gx + del, gy, zc, ionicCap(r, true, o));
      s += K.box(gx - dA, gy - aw, 2 * dA, 2 * aw, abH, C.marbleL, z + h - abH);
    }
    return s;
  }

  // ---------- belkowanie ----------
  // Środki tryglifów wzdłuż lica od lo do hi: nad każdą kolumną środkową, nad środkiem przęsła (per na przęsło),
  // narożne na samym rogu; bez kolumn — co span.
  function triPos(cols, lo, hi, tw, per = 1, span = 0.36) {
    const t = [lo + tw / 2];
    const c = (cols || []).filter((v) => v > lo - 0.3 && v < hi + 0.3).sort((a, b) => a - b);
    if (c.length >= 2) {
      for (let i = 0; i < c.length; i++) {
        if (i > 0) for (let k = 1; k <= per; k++) t.push(c[i - 1] + ((c[i] - c[i - 1]) * k) / (per + 1));
        if (i > 0 && i < c.length - 1) t.push(c[i]);
      }
    } else {
      const n = Math.max(1, Math.round((hi - lo - tw) / span));
      for (let i = 1; i < n; i++) t.push(lo + tw / 2 + (i * (hi - lo - tw)) / n);
    }
    t.push(hi - tw / 2);
    return t;
  }
  const triWidth = (cols, lo, hi, per, span) => {
    const c = (cols || []).filter((v) => v > lo - 0.3 && v < hi + 0.3).sort((a, b) => a - b);
    const gaps = [];
    for (let i = 1; i < c.length; i++) gaps.push((c[i] - c[i - 1]) / (per + 1));
    gaps.sort((a, b) => a - b);
    const sp = gaps.length ? gaps[Math.floor(gaps.length / 2)] : span;
    return clamp(sp * 0.4, 0.06, 0.15);
  };

  // Linia malowanego ornamentu (jajownik, listwa jastrzębia): kreski na zmianę czerwone i błękitne.
  const paintLine = (d, w, dash) => `<path d="${d}"${st(C.red, w, ` stroke-dasharray="${dash} ${dash}" opacity=".78"`)}/><path d="${d}"${st(C.blue, w, ` stroke-dasharray="${dash} ${dash}" stroke-dashoffset="${dash}" opacity=".78"`)}/>`;

  function entablature(K, R, z, kind = 'doric', o = {}) {
    const ionicK = kind === 'ionic';
    const H = o.h ?? (o.colH ? o.colH * (ionicK ? 0.24 : 0.3) : (ionicK ? 18 : 22));
    const dent = ionicK && !!o.dentils;
    const ha = H * (ionicK ? (dent ? 0.46 : 0.38) : 0.42);
    const hf = H * (ionicK ? (dent ? 0.2 : 0.4) : 0.41);
    const hg = H - ha - hf;
    let xa = R.x0;
    let xb = R.x1;
    let ya = R.y0;
    let yb = R.y1;
    if (o.cut?.x) { xa = Math.max(xa, o.cut.x[0]); xb = Math.min(xb, o.cut.x[1]); }
    if (o.cut?.y) { ya = Math.max(ya, o.cut.y[0]); yb = Math.min(yb, o.cut.y[1]); }
    if (xb <= xa || yb <= ya) return '';
    const showR = xb >= R.x1 - 1e-6;
    const showL = yb >= R.y1 - 1e-6;
    const M = o.c || C.marble;
    const z2 = z + ha;
    const z3 = z2 + hf;
    const e = o.oh ?? 0.045; // wysunięcie gzymsu
    const ln = (a, b) => `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
    let s = '';
    // ---- architraw ----
    s += K.box(xa, ya, xb - xa, yb - ya, ha, M, z);
    let dark = '';
    let lite = '';
    if (ionicK) {
      // trzy fascie: każda wyższa wysunięta — cień pod nią i jasna krawędź
      for (const f of [1 / 3, 2 / 3]) {
        const zz = z + ha * f;
        if (showL) { dark += ln(K.P(xa, R.y1, zz), K.P(xb, R.y1, zz)); lite += ln(K.P(xa, R.y1, zz + 0.6), K.P(xb, R.y1, zz + 0.6)); }
        if (showR) { dark += ln(K.P(R.x1, ya, zz), K.P(R.x1, yb, zz)); lite += ln(K.P(R.x1, ya, zz + 0.6), K.P(R.x1, yb, zz + 0.6)); }
      }
      s += `<path d="${dark}"${st('rgba(90,70,40,.42)', 0.6)}/><path d="${lite}"${st('rgba(255,250,236,.36)', 0.5)}/>`;
      // jajownik na wieńczeniu architrawu
      let d = '';
      if (showL) d += ln(K.P(xa, R.y1 + 0.01, z + ha - 0.9), K.P(xb, R.y1 + 0.01, z + ha - 0.9));
      if (showR) d += ln(K.P(R.x1 + 0.01, yb, z + ha - 0.9), K.P(R.x1 + 0.01, ya, z + ha - 0.9));
      if (d) s += paintLine(d, 1, 1.1);
    } else {
      // tenia (błękit) na górze architrawu, pod tryglifami reguły z guttae
      let d = '';
      let dh = '';
      if (showL) {
        d += ln(K.P(xa, R.y1 + 0.005, z + ha - 0.75), K.P(xb, R.y1 + 0.005, z + ha - 0.75));
        dh += ln(K.P(xa, R.y1 + 0.005, z + ha - 0.1), K.P(xb, R.y1 + 0.005, z + ha - 0.1));
      }
      if (showR) {
        d += ln(K.P(R.x1 + 0.005, yb, z + ha - 0.75), K.P(R.x1 + 0.005, ya, z + ha - 0.75));
        dh += ln(K.P(R.x1 + 0.005, yb, z + ha - 0.1), K.P(R.x1 + 0.005, ya, z + ha - 0.1));
      }
      if (d) s += `<path d="${d}"${st(C.blue, 1.1, ' opacity=".8"')}/><path d="${dh}"${st('rgba(255,250,236,.4)', 0.45)}/>`;
      s += `<path d="${[showL ? ln(K.P(xa, R.y1, z + ha * 0.5), K.P(xb, R.y1, z + ha * 0.5)) : '', showR ? ln(K.P(R.x1, ya, z + ha * 0.5), K.P(R.x1, yb, z + ha * 0.5)) : ''].join('')}"${st('rgba(90,70,40,.12)', 0.5)}/>`;
    }
    // ---- fryz ----
    const per = o.per || 1;
    const span = o.span || 0.36;
    if (dent) {
      s += K.box(xa, ya, xb - xa, yb - ya, hf, shade(M, 0.02), z2);
      let d = '';
      if (showL) for (let t = xa + 0.03; t < xb - 0.02; t += 0.07) d += K.poly(K.fL(R.y1, t, Math.min(xb, t + 0.032), z2 + 0.3, z2 + hf - 0.2), 'rgba(60,46,26,.42)');
      if (showR) for (let t = ya + 0.03; t < yb - 0.02; t += 0.07) d += K.poly(K.fR(R.x1, t, Math.min(yb, t + 0.032), z2 + 0.3, z2 + hf - 0.2), 'rgba(80,62,36,.32)');
      s += d;
    } else if (ionicK) {
      const fr = o.frieze || {};
      const fc = fr.c || M;
      s += K.box(xa, ya, xb - xa, yb - ya, hf, fc, z2);
      const fig = fr.fig || (fr.c && fr.c !== M ? 'procession' : 'none');
      if (fig !== 'none' && hf >= 4) {
        const fh = hf * 0.74;
        const band = (len, lit, sd) => {
          let g = '';
          const kinds = fig === 'scatter' ? ['stand', 'seat', 'stand', 'walk'] : ['walk', 'walk', 'horse', 'walk', 'stand'];
          const col = lit ? '#efe9dd' : '#d8d0c0';
          for (let u = fh * 0.5 + hash(sd, 1) * fh * 0.3, i = 0; u < len - fh * 0.4; i++) {
            const kd = kinds[(i + Math.floor(sd)) % kinds.length];
            g += `<g transform="translate(${n1(u)},${n1(-hf * 0.12)})">${fig2(kd, fig === 'scatter' ? fh * 0.8 : fh, col, false, fh >= 6)}</g>`;
            u += fh * (kd === 'horse' ? 1.3 : 0.62) * (fig === 'scatter' ? 1.5 : 1) + hash(sd + i, 3) * fh * 0.25;
          }
          return g;
        };
        if (showL) s += K.onL(R.y1 + 0.004, xa, z2, band((xb - xa) * U, false, xa * 7));
        if (showR) s += K.onR(R.x1 + 0.004, yb, z2, band((yb - ya) * U, true, ya * 7 + 3));
      }
    } else {
      s += K.box(xa, ya, xb - xa, yb - ya, hf, shade(M, -0.02), z2);
      const cols = o.cols || {};
      const twL = o.tw ?? triWidth(cols.x, R.x0, R.x1, per, span);
      const twR = o.tw ?? triWidth(cols.y, R.y0, R.y1, per, span);
      const tL = showL ? triPos(cols.x, R.x0, R.x1, twL, per, span).filter((c) => c >= xa - 1e-6 && c <= xb + 1e-6) : [];
      const tR = showR ? triPos(cols.y, R.y0, R.y1, twR, per, span).filter((c) => c >= ya - 1e-6 && c <= yb + 1e-6) : [];
      const tri = (side, c, tw) => {
        const a = c - tw / 2;
        const b = c + tw / 2;
        const lit = side === 'R';
        const base = lit ? C.trig : shade(C.trig, -0.18);
        let g = side === 'R' ? K.poly(K.fR(R.x1 + 0.004, a, b, z2, z2 + hf), base, ' fill-opacity=".92"') : K.poly(K.fL(R.y1 + 0.004, a, b, z2, z2 + hf), base, ' fill-opacity=".92"');
        // dwa pełne żłobki (glify) i jasna krawędź od słońca
        const glyph = (f) => (side === 'R' ? ln(K.P(R.x1 + 0.006, c + f * tw, z2 + 0.8), K.P(R.x1 + 0.006, c + f * tw, z2 + hf - 1)) : ln(K.P(c + f * tw, R.y1 + 0.006, z2 + 0.8), K.P(c + f * tw, R.y1 + 0.006, z2 + hf - 1)));
        g += `<path d="${glyph(-1 / 6)}${glyph(1 / 6)}"${st(shade(C.trig, -0.45), 0.7)}/>`;
        g += `<path d="${side === 'R' ? glyph(-1 / 6 - 0.09) : glyph(1 / 6 + 0.09)}"${st('rgba(255,255,255,.14)', 0.45)}/>`;
        // reguła z guttae pod tenią (na architrawie)
        const rz = z + ha - 1.6;
        g += side === 'R' ? K.poly(K.fR(R.x1 + 0.006, a, b, rz, rz + 0.8), C.blue, ' fill-opacity=".8"') : K.poly(K.fL(R.y1 + 0.006, a, b, rz, rz + 0.8), C.blue, ' fill-opacity=".8"');
        if (tw * U > 3) {
          let gt = '';
          for (const f of [-0.33, 0, 0.33]) {
            const p = side === 'R' ? K.P(R.x1 + 0.006, c + f * tw, rz - 0.5) : K.P(c + f * tw, R.y1 + 0.006, rz - 0.5);
            gt += `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r=".42"/>`;
          }
          g += `<g fill="${lit ? '#d9d0bd' : '#b1a895'}">${gt}</g>`;
        }
        return g;
      };
      for (const c of tL) s += tri('L', c, twL);
      for (const c of tR) s += tri('R', c, twR);
      // metopy z płaskorzeźbą (opcjonalnie)
      if (o.metopes === 'relief' && hf >= 5) {
        const met = (list, side, tw) => {
          let g = '';
          const pairs = [['walk', 'walk'], ['stand', 'walk'], ['walk', 'seat'], ['kore', 'walk'], ['walk', 'stand']];
          for (let i = 0; i < list.length - 1; i++) {
            const m = (list[i] + list[i + 1]) / 2;
            const [ka, kb] = pairs[(i + Math.round(m * 7)) % pairs.length];
            const fh = hf * 0.7;
            const col = side === 'R' ? '#f1ebdf' : '#dad2c2';
            const inner = `<g transform="translate(-1.6,0)">${fig2(ka, kb === 'seat' ? fh : fh, col, false, true)}</g><g transform="translate(1.7,0)">${fig2(kb, kb === 'seat' ? fh * 1.15 : fh, col, true, true)}</g>`;
            g += side === 'R' ? K.onR(R.x1 + 0.005, m, z2 + hf * 0.12, inner) : K.onL(R.y1 + 0.005, m, z2 + hf * 0.12, inner);
          }
          return g;
        };
        s += met(tL, 'L', twL) + met(tR, 'R', twR);
      }
    }
    // cień gzymsu na górze fryzu
    if (showL) s += K.poly(K.fL(R.y1 + 0.003, xa, xb, z3 - Math.min(2, hf * 0.3), z3), `rgba(${SH},.24)`);
    if (showR) s += K.poly(K.fR(R.x1 + 0.003, ya, yb, z3 - Math.min(1.8, hf * 0.28), z3), `rgba(${SH},.2)`);
    // ---- gzyms (geison) z malowaną listwą wieńczącą ----
    const gx0 = xa - (xa <= R.x0 + 1e-6 ? e : 0);
    const gx1 = xb + (showR ? e : 0);
    const gy0 = ya - (ya <= R.y0 + 1e-6 ? e : 0);
    const gy1 = yb + (showL ? e : 0);
    s += K.box(gx0, gy0, gx1 - gx0, gy1 - gy0, hg, C.marbleL, z3);
    let d = '';
    if (showL) d += ln(K.P(gx0, gy1 + 0.004, z3 + hg - 0.7), K.P(gx1, gy1 + 0.004, z3 + hg - 0.7));
    if (showR) d += ln(K.P(gx1 + 0.004, gy1, z3 + hg - 0.7), K.P(gx1 + 0.004, gy0, z3 + hg - 0.7));
    if (o.meander && hg >= 3.6) {
      // meander (tylko na dużych gzymsach, biblia §1.4): haczyki w ciemnej farbie na jasnym gzymsie
      const band = (len) => {
        let m = '';
        for (let u = 0.8; u < len - 3; u += 3.6) m += `M${n1(u)},-0.5V-2.3H${n1(u + 2.5)}V-1.1H${n1(u + 1.3)}`;
        return `<path d="${m}"${st(C.black, 0.55, ' opacity=".55" stroke-linejoin="miter"')}/>`;
      };
      const zm = z3 + hg * 0.5 - 1.4;
      if (showL) s += K.onL(gy1 + 0.004, gx0, zm, band((gx1 - gx0) * U));
      if (showR) s += K.onR(gx1 + 0.004, gy1, zm, band((gy1 - gy0) * U));
    } else if (d && hg >= 2.4) s += paintLine(d, 0.9, 1.3);
    let dl = '';
    if (showL) dl += ln(K.P(gx0, gy1, z3 + 0.4), K.P(gx1, gy1, z3 + 0.4));
    if (showR) dl += ln(K.P(gx1, gy1, z3 + 0.4), K.P(gx1, gy0, z3 + 0.4));
    if (dl) s += `<path d="${dl}"${st('rgba(70,54,30,.35)', 0.6)}/>`;
    return s;
  }

  // ---------- sylwetki płaskorzeźb (bez twarzy) ----------
  // Ścieżki w układzie wysokości 1 (stopy w 0,0, twarzą w prawo).
  const FIG = {
    stand: { d: 'M-0.07,-0.84 C0,-0.86 0.09,-0.85 0.12,-0.8 L0.15,-0.62 C0.16,-0.42 0.17,-0.2 0.2,0 L-0.15,0 C-0.13,-0.25 -0.15,-0.5 -0.13,-0.66 Z', head: [0.02, -0.915, 0.07] },
    walk: { d: 'M-0.03,-0.84 C0.06,-0.86 0.13,-0.83 0.14,-0.76 L0.17,-0.52 L0.11,-0.46 L0.27,-0.02 L0.18,0 L0.03,-0.34 L-0.12,0 L-0.21,-0.02 L-0.09,-0.48 L-0.2,-0.42 L-0.13,-0.66 C-0.12,-0.76 -0.09,-0.83 -0.03,-0.84 Z', head: [0.05, -0.91, 0.07] },
    seat: { d: 'M-0.08,-0.6 C0,-0.62 0.08,-0.6 0.1,-0.54 L0.12,-0.34 L0.34,-0.3 L0.36,-0.02 L0.27,0 L0.25,-0.2 L-0.1,-0.18 C-0.14,-0.3 -0.14,-0.46 -0.08,-0.6 Z', head: [0.02, -0.665, 0.065] },
    recline: { d: 'M-0.05,0 C0.08,-0.12 0.28,-0.17 0.52,-0.17 C0.68,-0.17 0.76,-0.22 0.8,-0.3 L0.9,-0.33 C0.98,-0.3 1.0,-0.2 0.96,-0.1 L1.04,0 Z', head: [0.88, -0.41, 0.065] },
    horse: { d: 'M-0.5,-0.42 C-0.3,-0.5 0.2,-0.5 0.36,-0.44 L0.46,-0.62 C0.5,-0.7 0.6,-0.72 0.65,-0.66 L0.6,-0.52 L0.5,-0.4 L0.44,-0.28 L0.5,0 L0.43,0 L0.34,-0.25 L-0.3,-0.25 L-0.36,0 L-0.43,0 L-0.42,-0.3 C-0.52,-0.3 -0.6,-0.26 -0.64,-0.18 L-0.62,-0.34 Z M-0.05,-0.48 L0.06,-0.48 L0.08,-0.72 C0.06,-0.78 -0.02,-0.79 -0.05,-0.73 Z', head: [0.03, -0.84, 0.06] },
    kore: { d: 'M-0.08,-0.84 C0,-0.86 0.08,-0.86 0.11,-0.8 L0.14,-0.6 C0.15,-0.4 0.16,-0.18 0.17,0 L-0.17,0 C-0.16,-0.18 -0.15,-0.4 -0.14,-0.6 Z M-0.06,-0.99 L0.07,-0.99 L0.07,-0.95 L-0.06,-0.95 Z', head: [0, -0.91, 0.068] },
  };
  // Sylwetka w px: kind, wysokość h, barwa, odbicie (twarzą w lewo), relief (ciemny cień przesunięty w lewo w dół).
  function fig2(kind, h, col, flip = false, relief = true) {
    const F = FIG[kind] || FIG.stand;
    const sx = flip ? -h : h;
    const shape = `<path d="${F.d}"/><circle cx="${F.head[0]}" cy="${F.head[1]}" r="${F.head[2]}"/>`;
    return (relief ? `<g transform="translate(-.45,.35) scale(${n1(sx * 100) / 100},${n1(h * 100) / 100})" fill="rgba(16,24,40,.32)">${shape}</g>` : '')
      + `<g transform="scale(${n1(sx * 100) / 100},${n1(h * 100) / 100})" fill="${col}">${shape}</g>`;
  }
  const fig = (kind, h, o = {}) => fig2(kind, h, o.c || '#f1ece2', !!o.flip, o.relief !== false);

  // ---------- ornament ----------
  // Palmeta (akroterion, antefiks, wieńczenie steli): siedem listków z sercem i dwiema wolutami u nasady.
  function palmette(K, p, k = 1, o = {}) {
    const c = o.c || C.marbleL;
    const ed = shade(c, -0.42);
    const lobes = [[0, 12.6, 1.5], [-22, 11.2, 1.3], [22, 11.2, 1.3], [-46, 9.2, 1.15], [46, 9.2, 1.15], [-70, 6.8, 1], [70, 6.8, 1]];
    let d = '';
    let paint = '';
    for (const [ang, L, wl] of lobes) {
      const a = (ang * Math.PI) / 180;
      const ux = Math.sin(a);
      const uy = -Math.cos(a);
      const px = -uy;
      const py = ux;
      const hx = 0;
      const hy = -2.4;
      const tx = hx + ux * L;
      const ty = hy + uy * (L - 2.4);
      d += `M${n1(hx)},${n1(hy)}C${n1(hx + px * wl + ux * L * 0.32)},${n1(hy + py * wl + uy * L * 0.32)} ${n1(tx + px * wl * 0.7 - ux * L * 0.2)},${n1(ty + py * wl * 0.7 - uy * L * 0.2)} ${n1(tx)},${n1(ty)}C${n1(tx - px * wl * 0.7 - ux * L * 0.2)},${n1(ty - py * wl * 0.7 - uy * L * 0.2)} ${n1(hx - px * wl + ux * L * 0.32)},${n1(hy - py * wl + uy * L * 0.32)} ${n1(hx)},${n1(hy)}Z`;
      if (o.paint !== false && !o.gold) paint += `M${n1(hx + ux * 1.4)},${n1(hy + uy * 1.4)}L${n1(hx + ux * L * 0.62)},${n1(hy + uy * (L - 2.4) * 0.62)}`;
    }
    const vol = 'M-0.6,-1.6 C-2.6,-1.4 -3.8,-0.2 -3.2,1.0 C-2.8,1.8 -1.6,1.6 -1.7,0.7 M0.6,-1.6 C2.6,-1.4 3.8,-0.2 3.2,1.0 C2.8,1.8 1.6,1.6 1.7,0.7';
    const fillC = o.gold ? C.gold : c;
    let s = `<path d="${d}" fill="${fillC}" stroke="${o.gold ? '#8a6125' : ed}" stroke-width=".5" stroke-linejoin="round"/>`;
    if (paint) s += `<path d="${paint}"${st(C.red, 0.6, ' opacity=".7"')}/>`;
    s += `<path d="${vol}"${st(o.gold ? '#8a6125' : (o.paint === false ? ed : C.blue), 0.8, ' stroke-linecap="round" opacity=".85"')}/>`;
    s += `<circle cx="0" cy="-2.3" r="1.1" fill="${o.gold ? '#b98a3c' : (o.paint === false ? shade(c, -0.15) : C.red)}"/>`;
    return K.at(p, `<g transform="scale(${n1(k * 100) / 100})">${s}</g>`);
  }

  // Lwia głowa (rzygacz simy) z profilu; dir 1 — pyskiem w prawo.
  function lion(K, p, k = 1, dir = 1) {
    const s = '<path d="M-1.7,-1.5 C-1.3,-2.8 0.5,-3.1 1.6,-2.3 L2.5,-1.7 L2.3,-0.6 L1.5,-0.4 L1.7,0.4 L0.4,0.7 C-0.6,0.9 -1.6,0.3 -1.9,-0.5 Z" fill="#e7dcc6" stroke="#8f7f63" stroke-width=".4"/>'
      + '<path d="M-1.7,-1.5 C-2.8,-2.3 -3.0,-0.3 -1.9,0.5" fill="#cdbb98" stroke="#8f7f63" stroke-width=".35"/>'
      + '<circle cx="1.9" cy="-0.55" r=".45" fill="#3a2a1c"/><circle cx="0.7" cy="-1.9" r=".3" fill="#5a4630"/>';
    return K.at(p, `<g transform="scale(${n1(dir * k * 100) / 100},${n1(k * 100) / 100})">${s}</g>`);
  }

  // Antefiks (stojąca płytka zamykająca rząd dachówek krytych na okapie): wachlarz palmety z falistym brzegiem,
  // listki na zmianę czerwone i błękitne, u nasady dwie woluty. marble — z marmuru, bez farby na tle.
  const ANTEFIX = 'M-2,.5 C-2.3,-.8 -2.5,-2.2 -2.1,-3.1 C-1.9,-3.7 -1.4,-3.6 -1.3,-4.2 C-1.1,-4.9 -.5,-4.8 -.3,-5.4 C-.2,-5.8 .2,-5.8 .3,-5.4 C.5,-4.8 1.1,-4.9 1.3,-4.2 C1.4,-3.6 1.9,-3.7 2.1,-3.1 C2.5,-2.2 2.3,-.8 2,.5 Z';
  const ANTEFIX_LOBES = [[-1.55, -3], [-0.8, -4.1], [0, -4.7], [0.8, -4.1], [1.55, -3]];
  function antefix(K, p, k = 1, lit = false, marble = false) {
    const c = marble ? (lit ? '#f3eee4' : '#e0d8c8') : (lit ? '#efe6d3' : '#e0d5bf');
    let s = `<path d="${ANTEFIX}" fill="${c}" stroke="${marble ? '#9c9078' : '#8a7a60'}" stroke-width=".4" stroke-linejoin="round"/>`;
    ANTEFIX_LOBES.forEach(([lx, ly], i) => {
      s += `<path d="M${n1(lx * 0.28)},-.9 L${lx},${ly}"${st(i % 2 ? C.blue : C.red, 0.55, ' stroke-linecap="round" opacity=".72"')}/>`;
    });
    s += `<path d="M-1.5,-.2 C-1.6,-.9 -.6,-1.1 -.6,-.5 M1.5,-.2 C1.6,-.9 .6,-1.1 .6,-.5"${st(marble ? '#9c9078' : C.blue, 0.4, ' opacity=".8"')}/>`;
    return K.at(p, k === 1 ? s : `<g transform="scale(${n1(k * 100) / 100})">${s}</g>`);
  }

  // ---------- fronton ----------
  const rise = (R, axis = 'x', oh = 0.06) => 0.25 * ((axis === 'x' ? R.y1 - R.y0 : R.x1 - R.x0) / 2 + oh) * U;

  // Fronton w 2D (u od lewego naroża na ekranie, v w górę ujemne): L — szerokość, rh — wysokość szczytu.
  function pedSVG(L, rh, o, lit) {
    const k = (2 * rh) / L;
    const t = o.t ?? clamp(rh * 0.17, 1.8, 3.4); // gzyms skośny (grubość pionowa)
    const hb = o.hb ?? clamp(rh * 0.12, 1.6, 2.6); // listwa gzymsu poziomego
    const ts = clamp(rh * 0.08, 1, 1.7); // sima
    const sd = clamp(t * 0.55, 0.9, 1.8); // cień gzymsu na tympanonie
    const fr = lit ? C.marbleL : '#dcd4c3';
    const tc = o.tymp || C.blue;
    const tym = lit ? tc : shade(tc, -0.14);
    let s = `<path d="M0,0 L${n1(L / 2)},${n1(-rh)} L${n1(L)},0 Z" fill="${fr}"/>`;
    // tympanon cofnięty w ramie gzymsów, u góry w cieniu
    const u1 = (t + hb) / k;
    const ap = -rh + t * 1.15;
    s += `<path d="M${n1(u1)},${n1(-hb)} L${n1(L / 2)},${n1(ap)} L${n1(L - u1)},${n1(-hb)} Z" fill="${shade(tym, -0.3)}" fill-opacity=".92"/>`;
    const u2 = (t + sd + hb) / k;
    s += `<path d="M${n1(u2)},${n1(-hb)} L${n1(L / 2)},${n1(ap + sd)} L${n1(L - u2)},${n1(-hb)} Z" fill="${tym}" fill-opacity=".88"/>`;
    // rzeźby frontonu: białe sylwetki bez twarzy, największa w środku, ku narożom siedzące i leżące
    const fc = lit ? '#f2ede3' : '#dcd4c6';
    if (typeof o.fig === 'function') s += o.fig(L, rh);
    else if (o.fig !== 'none') {
      const avail = (u) => k * Math.min(u, L - u) - t - sd - hb;
      const hc = avail(L / 2) * 0.88;
      if (hc >= 3) {
        s += `<g transform="translate(${n1(L / 2)},${n1(-hb)})">${fig2('stand', hc, fc)}</g>`;
        const dU = Math.max(2.6, hc * 0.66);
        for (let i = 1; i < 12; i++) {
          const uL = L / 2 - dU * i;
          const hA = avail(uL);
          if (hA < 2.2) break;
          const rel = hA / (hc / 0.86);
          const kind = rel > 0.62 ? (i % 2 ? 'walk' : 'stand') : rel > 0.36 ? 'seat' : 'recline';
          const fh = kind === 'recline' ? hA * 2.1 : hA * 0.86;
          if (kind === 'recline') {
            s += `<g transform="translate(${n1(uL - fh * 0.75)},${n1(-hb)})">${fig2('recline', fh * 0.48, fc)}</g>`;
            s += `<g transform="translate(${n1(L - uL + fh * 0.75)},${n1(-hb)})">${fig2('recline', fh * 0.48, fc, true)}</g>`;
            break;
          }
          s += `<g transform="translate(${n1(uL)},${n1(-hb)})">${fig2(kind, fh, fc)}</g>`;
          s += `<g transform="translate(${n1(L - uL)},${n1(-hb)})">${fig2(kind, fh, fc, true)}</g>`;
        }
      }
    }
    // krawędzie: spód gzymsu skośnego ciemny, górna krawędź jasna
    s += `<path d="M${n1(u1)},${n1(-hb)} L${n1(L / 2)},${n1(ap)} L${n1(L - u1)},${n1(-hb)}"${st('rgba(60,45,25,.45)', 0.55)}/>`;
    s += `<path d="M${n1(0.6)},${n1(-hb)} H${n1(L - 0.6)}"${st('rgba(60,45,25,.3)', 0.5)}/>`;
    // listwa jastrzębia na gzymsie poziomym (malowana)
    if (hb >= 1.6) s += paintLine(`M${n1(1)},${n1(-hb + 0.6)}H${n1(L - 1)}`, 0.8, 1.2);
    // sima na gzymsach skośnych: jasna listwa, na niej drobny malowany wzór (lotos i palmeta w skrócie)
    const simaD = `M${n1(-0.2)},${n1(-ts * 0.5)} L${n1(L / 2)},${n1(-rh - ts * 0.5)} L${n1(L + 0.2)},${n1(-ts * 0.5)}`;
    s += `<path d="${simaD}"${st(lit ? '#f6f2ea' : '#e2dacb', ts, ' stroke-linejoin="round"')}/>`;
    const dsh = n1(Math.max(0.7, ts * 0.6));
    s += `<path d="${simaD}"${st(C.red, n1(ts * 0.34), ` stroke-dasharray="${dsh} ${n1(dsh * 2)}" opacity=".6"`)}/><path d="${simaD}"${st(C.blue, n1(ts * 0.34), ` stroke-dasharray="${dsh} ${n1(dsh * 2)}" stroke-dashoffset="${n1(dsh * 1.5)}" opacity=".6"`)}/>`;
    s += `<path d="M0,0 L${n1(L / 2)},${n1(-rh)} L${n1(L)},0"${st('rgba(70,54,30,.35)', 0.45, ' stroke-linejoin="round"')}/>`;
    return s;
  }

  function pediment(K, side, R, z, o = {}) {
    const oh = o.oh ?? 0.06;
    const rh = o.rh ?? rise(R, side, oh);
    const lit = side === 'x';
    const ts = clamp(rh * 0.08, 1, 1.7);
    let s;
    let apex;
    let c1;
    let c2;
    if (side === 'x') {
      const X = R.x1 + oh;
      const a = R.y0 - oh;
      const b = R.y1 + oh;
      s = K.onR(X, b, z, pedSVG((b - a) * U, rh, o, lit));
      apex = K.P(X, (a + b) / 2, z + rh + ts);
      c1 = K.P(X, b, z + ts * 0.6);
      c2 = K.P(X, a, z + ts * 0.6);
    } else {
      const Y = R.y1 + oh;
      const a = R.x0 - oh;
      const b = R.x1 + oh;
      s = K.onL(Y, a, z, pedSVG((b - a) * U, rh, o, lit));
      apex = K.P((a + b) / 2, Y, z + rh + ts);
      c1 = K.P(a, Y, z + ts * 0.6);
      c2 = K.P(b, Y, z + ts * 0.6);
    }
    // lwie głowy w narożach simy i akroteria z palmetą
    const lk = clamp(rh / 18, 0.6, 1.2);
    s += lion(K, [c1[0] - 0.6, c1[1] - 0.4], lk, -1) + lion(K, [c2[0] + 0.6, c2[1] - 0.4], lk, 1);
    const ak = o.akro ?? clamp(rh / 20, 0.5, 1.15);
    if (ak > 0) {
      const ao = { c: o.akroC, gold: o.akroGold, paint: o.akroPaint };
      s += palmette(K, apex, ak, ao) + palmette(K, [c1[0], c1[1] - 0.8], ak * 0.62, ao) + palmette(K, [c2[0], c2[1] - 0.8], ak * 0.62, ao);
    }
    return s;
  }

  // Punkty frontonu na ekranie (pod własne akroteria, np. grupy z terakoty): szczyt i oba naroża simy.
  function pedApex(K, side, R, z, o = {}) {
    const oh = o.oh ?? 0.06;
    const rh = o.rh ?? rise(R, side, oh);
    const ts = clamp(rh * 0.08, 1, 1.7);
    if (side === 'x') {
      const X = R.x1 + oh;
      return { apex: K.P(X, (R.y0 + R.y1) / 2, z + rh + ts), left: K.P(X, R.y1 + oh, z + ts * 0.6), right: K.P(X, R.y0 - oh, z + ts * 0.6), rh };
    }
    const Y = R.y1 + oh;
    return { apex: K.P((R.x0 + R.x1) / 2, Y, z + rh + ts), left: K.P(R.x0 - oh, Y, z + ts * 0.6), right: K.P(R.x1 + oh, Y, z + ts * 0.6), rh };
  }

  // ---------- dach z dachówki korynckiej ----------
  function roofZ(R, axis, z, gx, gy, o = {}) {
    const oh = o.oh ?? 0.06;
    if (o.shed) {
      const rh = o.rh ?? 0.25 * ((axis === 'x' ? R.y1 - R.y0 : R.x1 - R.x0) + 2 * oh) * U;
      const t = axis === 'x' ? (gy - (R.y0 - oh)) / (R.y1 - R.y0 + 2 * oh) : (gx - (R.x0 - oh)) / (R.x1 - R.x0 + 2 * oh);
      return z + rh * (1 - clamp(t, 0, 1));
    }
    const rh = o.rh ?? rise(R, axis, oh);
    const half = (axis === 'x' ? R.y1 - R.y0 : R.x1 - R.x0) / 2 + oh;
    const m = axis === 'x' ? (R.y0 + R.y1) / 2 : (R.x0 + R.x1) / 2;
    const dd = Math.abs((axis === 'x' ? gy : gx) - m);
    return z + rh * (1 - clamp(dd / half, 0, 1));
  }

  function roof(K, R, z, axis = 'x', o = {}) {
    const { P, poly, seg } = K;
    const oh = o.oh ?? 0.06;
    const marble = !!o.marble;
    const T = o.c || (marble ? C.marbleR : C.tile);
    const step = o.step ?? 0.17;
    const hiC = marble ? 'rgba(255,255,250,.32)' : 'rgba(255,205,170,.2)';
    const loC = marble ? 'rgba(80,70,52,.26)' : 'rgba(60,16,4,.3)';
    const wallC = o.wall || C.plaster;
    const xa = R.x0 - oh;
    const xb = R.x1 + oh;
    const ya = R.y0 - oh;
    const yb = R.y1 + oh;
    const ak = o.antefixK ?? 1;
    let s = '';
    const tex = marble ? '' : (axis === 'x' ? 'url(#at-kit-tileL)' : 'url(#at-kit-tileR)');
    // zakończenie dachu (trójkąt szczytu): 'wall' — ściana w barwie o.wall, 'open' — otwarty (ciemne wnętrze,
    // np. hangar okrętowy szczytem ku morzu), 'none' — nic (ganek na słupach, dach przy innej bryle)
    const endFill = (pts, onL) => {
      const end = o.ped ? 'ped' : (o.end || 'wall');
      if (end === 'none') return '';
      if (end === 'open') return poly(pts, '#2b2219', ' fill-opacity=".92"') + poly(pts, 'url(#aoV)');
      return poly(pts, shade(wallC, onL ? -0.24 : -0.12)) + (end === 'wall' ? poly(pts, onL ? 'url(#plasterL)' : 'url(#plasterR)') : '');
    };
    if (o.shed) {
      const rh = o.rh ?? 0.25 * ((axis === 'x' ? yb - ya : xb - xa)) * U;
      if (axis === 'x') {
        const q = [P(xa, ya, z + rh), P(xb, ya, z + rh), P(xb, yb, z), P(xa, yb, z)];
        s += endFill([P(xb, ya, z), P(xb, yb, z), P(xb, ya, z + rh)], false);
        s += poly(q, shade(T, -0.1)) + (tex ? poly(q, tex) : '') + poly(q, 'url(#at-kit-roof)');
        for (let t = xa + step * 0.6; t < xb - 0.04; t += step) s += seg(P(t, ya, z + rh), P(t, yb, z), hiC, 1.3) + seg(P(t + 0.035, ya, z + rh), P(t + 0.035, yb, z), loC, 0.7);
        s += seg(P(xa, ya, z + rh + 0.6), P(xb, ya, z + rh + 0.6), shade(T, -0.3), 2.2) + seg(P(xa, yb, z), P(xb, yb, z), shade(T, -0.32), 1);
        s += seg(P(xb, ya, z + rh), P(xb, yb, z), shade(T, -0.28), 1.4);
        if (o.antefix !== false) for (let t = xa + step * 0.6; t < xb - 0.04; t += step * 2) s += antefix(K, P(t, yb, z), ak, false, marble);
      } else {
        const q = [P(xa, ya, z + rh), P(xb, ya, z), P(xb, yb, z), P(xa, yb, z + rh)];
        s += poly(q, shade(T, -0.06)) + (tex ? poly(q, tex) : '') + poly(q, 'url(#at-kit-roof)');
        for (let t = ya + step * 0.6; t < yb - 0.04; t += step) s += seg(P(xa, t, z + rh), P(xb, t, z), hiC, 1.3) + seg(P(xa, t + 0.035, z + rh), P(xb, t + 0.035, z), loC, 0.7);
        s += endFill([P(xa, yb, z), P(xb, yb, z), P(xa, yb, z + rh)], true);
        s += seg(P(xa, ya, z + rh + 0.6), P(xa, yb, z + rh + 0.6), shade(T, -0.3), 2.2) + seg(P(xb, ya, z), P(xb, yb, z), shade(T, -0.32), 1);
        s += seg(P(xa, yb, z + rh), P(xb, yb, z), shade(T, -0.28), 1.4);
        if (o.antefix !== false) for (let t = ya + step * 0.6; t < yb - 0.04; t += step * 2) s += antefix(K, P(xb, t, z), ak, true, marble);
      }
      return s;
    }
    const rh = o.rh ?? rise(R, axis, oh);
    if (axis === 'x') {
      const ym = (ya + yb) / 2;
      const a = P(xa, ya, z);
      const b = P(xb, ya, z);
      const c = P(xb, yb, z);
      const e = P(xa, yb, z);
      const r1 = P(xa, ym, z + rh);
      const r2 = P(xb, ym, z + rh);
      s += poly([a, b, r2, r1], shade(T, 0.08)) + (tex ? poly([a, b, r2, r1], tex) : '') + poly([a, b, r2, r1], 'url(#at-kit-roof)');
      s += endFill([b, c, r2], false);
      s += poly([e, c, r2, r1], shade(T, -0.16)) + (tex ? poly([e, c, r2, r1], tex) : '') + poly([e, c, r2, r1], 'url(#at-kit-roof)');
      // rzędy kalypterów (dachówek krytych) od kalenicy do okapu
      for (let t = xa + step * 0.6; t < xb - 0.04; t += step) {
        s += seg(P(t, ym, z + rh), P(t, yb, z), hiC, 1.3) + seg(P(t + 0.035, ym, z + rh), P(t + 0.035, yb, z), loC, 0.7);
        s += seg(P(t, ym, z + rh), P(t, ya, z), hiC, 1.2) + seg(P(t + 0.035, ym, z + rh), P(t + 0.035, ya, z), loC, 0.6);
      }
      // gąsiory na kalenicy, okap
      s += seg(P(xa, ym, z + rh + 1), P(xb, ym, z + rh + 1), shade(T, -0.25), 3.2) + seg(P(xa, ym, z + rh + 1.8), P(xb, ym, z + rh + 1.8), shade(T, 0.14), 1.1);
      let jt = '';
      for (let t = xa + 0.12; t < xb - 0.05; t += 0.21) { const p = P(t, ym, z + rh + 1.4); jt += `M${n1(p[0])},${n1(p[1] - 1.2)}v2.2`; }
      s += `<path d="${jt}"${st(shade(T, -0.38), 0.5)}/>`;
      s += seg(e, c, shade(T, -0.32), 1);
      if (o.antefix !== false) for (let t = xa + step * 0.6; t < xb - 0.04; t += step * 2) s += antefix(K, P(t, yb, z), ak, false, marble);
      if (o.ped) s += pediment(K, 'x', R, z, { ...(o.ped === true ? {} : o.ped), oh, rh });
      else s += seg(b, r2, shade(T, -0.3), 1.6) + seg(r2, c, shade(T, -0.3), 1.6) + seg(P(xb, ya, z - 0.6), P(xb, yb, z - 0.6), 'rgba(60,40,20,.3)', 0.8);
    } else {
      const xm = (xa + xb) / 2;
      const a = P(xa, ya, z);
      const b = P(xb, ya, z);
      const c = P(xb, yb, z);
      const e = P(xa, yb, z);
      const r1 = P(xm, ya, z + rh);
      const r2 = P(xm, yb, z + rh);
      s += poly([a, e, r2, r1], shade(T, 0.06)) + (tex ? poly([a, e, r2, r1], tex) : '') + poly([a, e, r2, r1], 'url(#at-kit-roof)');
      s += poly([b, c, r2, r1], shade(T, -0.1)) + (tex ? poly([b, c, r2, r1], tex) : '') + poly([b, c, r2, r1], 'url(#at-kit-roof)');
      s += endFill([e, c, r2], true);
      for (let t = ya + step * 0.6; t < yb - 0.04; t += step) {
        s += seg(P(xm, t, z + rh), P(xb, t, z), hiC, 1.2) + seg(P(xm, t + 0.035, z + rh), P(xb, t + 0.035, z), loC, 0.7);
        s += seg(P(xm, t, z + rh), P(xa, t, z), hiC, 1.1) + seg(P(xm, t + 0.035, z + rh), P(xa, t + 0.035, z), loC, 0.6);
      }
      s += seg(P(xm, ya, z + rh + 1), P(xm, yb, z + rh + 1), shade(T, -0.25), 3) + seg(P(xm, ya, z + rh + 1.8), P(xm, yb, z + rh + 1.8), shade(T, 0.12), 1.1);
      let jt = '';
      for (let t = ya + 0.12; t < yb - 0.05; t += 0.21) { const p = P(xm, t, z + rh + 1.4); jt += `M${n1(p[0])},${n1(p[1] - 1.2)}v2.2`; }
      s += `<path d="${jt}"${st(shade(T, -0.38), 0.5)}/>`;
      s += seg(b, c, shade(T, -0.3), 1);
      if (o.antefix !== false) for (let t = ya + step * 0.6; t < yb - 0.04; t += step * 2) s += antefix(K, P(xb, t, z), ak, true, marble);
      if (o.ped) s += pediment(K, 'y', R, z, { ...(o.ped === true ? {} : o.ped), oh, rh });
      else s += seg(e, r2, shade(T, -0.3), 1.6) + seg(r2, c, shade(T, -0.3), 1.6) + seg(P(xa, yb, z - 0.6), P(xb, yb, z - 0.6), 'rgba(60,40,20,.3)', 0.8);
    }
    return s;
  }

  // Dachówka z otworem dymnym i glinianym kapturkiem (bez komina — biblia §1.2, reguła 5).
  function opaion(K, gx, gy, z, o = {}) {
    const [x, y] = K.P(gx, gy, z);
    const c = o.c || C.tile;
    return K.ell([x, y + 0.6], 4.4, 2, 'rgba(40,16,6,.3)')
      + `<path d="M${n1(x - 3.4)},${n1(y + 0.4)} L${n1(x - 2.6)},${n1(y - 3)} Q${n1(x)},${n1(y - 5.2)} ${n1(x + 2.6)},${n1(y - 3)} L${n1(x + 3.4)},${n1(y + 0.4)} Q${n1(x)},${n1(y + 1.8)} ${n1(x - 3.4)},${n1(y + 0.4)} Z" fill="${shade(c, -0.05)}" stroke="${shade(c, -0.42)}" stroke-width=".5"/>`
      + `<path d="M${n1(x - 2.2)},${n1(y - 1.2)} Q${n1(x)},${n1(y - 2.4)} ${n1(x + 2.2)},${n1(y - 1.2)} L${n1(x + 1.8)},${n1(y + 0.2)} Q${n1(x)},${n1(y + 0.9)} ${n1(x - 1.8)},${n1(y + 0.2)} Z" fill="#2a160c"/>`
      + `<path d="M${n1(x + 1.2)},${n1(y - 4.2)} Q${n1(x + 2.6)},${n1(y - 3.4)} ${n1(x + 3)},${n1(y - 1)}"${st(shade(c, 0.25), 0.6)}/>`;
  }

  // ---------- drzwi, okna, słupy ----------
  function doorSVG(W, h, o, lit) {
    const fw = o.fw ?? clamp(W * 0.13, 1.3, 3.4);
    const ti = W * (o.taper ?? 0.05);
    const frame = o.frame || (lit ? '#efe9dd' : '#d0c8b8');
    const top = -(h - fw * 0.9);
    const oL = fw;
    const oR = W - fw;
    const oLt = oL + ti;
    const oRt = oR - ti;
    let s = `<path d="M0,0 L${n1(W)},0 L${n1(W - ti * 0.6)},${n1(-h)} L${n1(ti * 0.6)},${n1(-h)} Z" fill="${frame}"/>`;
    s += `<path d="M${n1(oL - fw * 0.42)},0 L${n1(oLt - fw * 0.42)},${n1(top - fw * 0.42)} L${n1(oRt + fw * 0.42)},${n1(top - fw * 0.42)} L${n1(oR + fw * 0.42)},0"${st('rgba(90,70,40,.38)', 0.45)}/>`;
    const open = clamp(o.open || 0, 0, 1);
    const mat = o.mat || 'wood';
    const mid = W / 2;
    const leafPath = (a, at, b, bt) => `M${n1(a)},0 L${n1(b)},0 L${n1(bt)},${n1(top)} L${n1(at)},${n1(top)} Z`;
    // ciemne wnętrze
    s += `<path d="${leafPath(oL, oLt, oR, oRt)}" fill="#1e140a"/>`;
    const leafFill = mat === 'bronze' ? 'url(#at-kit-brz)' : (lit ? '#8a5a2e' : '#6f4724');
    const leafFill2 = mat === 'bronze' ? 'url(#at-kit-brz)' : (lit ? '#7a4e28' : '#62401f');
    const deco = (a, b, lo, hi) => {
      let d = '';
      const w = b - a;
      if (mat === 'bronze') {
        for (let r = 0; r < 4; r++) {
          const v = top + (top * -1) * (0.14 + r * 0.24);
          for (const f of [0.28, 0.72]) d += `<circle cx="${n1(a + w * f)}" cy="${n1(v)}" r="${n1(Math.max(0.35, w * 0.07))}" fill="#ecc77d"/>`;
        }
        d += `<circle cx="${n1(lo ? b - w * 0.18 : a + w * 0.18)}" cy="${n1(top * 0.5)}" r="${n1(Math.max(0.6, w * 0.13))}" fill="none" stroke="#5e3f17" stroke-width=".55"/>`;
      } else {
        for (const [f1, f2] of [[0.08, 0.36], [0.44, 0.62], [0.7, 0.93]]) d += `<rect x="${n1(a + w * 0.18)}" y="${n1(top * (1 - f1))}" width="${n1(w * 0.64)}" height="${n1(-top * (f2 - f1))}" fill="none" stroke="rgba(40,22,8,.45)" stroke-width=".45"/>`;
        d += `<circle cx="${n1(lo ? b - w * 0.2 : a + w * 0.2)}" cy="${n1(top * 0.5)}" r="${n1(Math.max(0.4, w * 0.08))}" fill="#3a2a1a"/>`;
      }
      return d;
    };
    const lw = (oR - oL) / 2;
    if (open < 1) {
      if (open > 0) {
        // lewe skrzydło uchylone do środka: widać jego krawędź przy zawiasie
        const ew = lw * (1 - open) * 0.5 + 0.8;
        s += `<path d="M${n1(oL)},0 L${n1(oL + ew)},-0.8 L${n1(oLt + ew)},${n1(top + 1)} L${n1(oLt)},${n1(top)} Z" fill="${leafFill2}"/>`;
      } else {
        s += `<path d="${leafPath(oL, oLt, mid - 0.2, mid - 0.2)}" fill="${leafFill2}"/>` + deco(oL, mid - 0.2, true, top);
      }
      s += `<path d="${leafPath(mid + 0.2, mid + 0.2, oR, oRt)}" fill="${leafFill}"/>` + deco(mid + 0.2, oR, false, top);
      if (!lit) s += `<path d="${leafPath(oL, oLt, oR, oRt)}" fill="rgba(20,12,4,.18)"/>`;
    }
    // gzyms nadproża z cieniem, wsporniki, próg
    s += `<rect x="${n1(-1.4)}" y="${n1(-h - 2.4)}" width="${n1(W + 2.8)}" height="2.4" fill="${shade(frame, 0.04)}"/><rect x="${n1(ti * 0.6)}" y="${n1(-h)}" width="${n1(W - ti * 1.2)}" height="1" fill="rgba(40,28,12,.25)"/>`;
    s += `<path d="M${n1(-1.4)},${n1(-h - 2.4)}H${n1(W + 1.4)}"${st('rgba(255,250,236,.4)', 0.5)}/>`;
    if (o.consoles) {
      for (const [u, f] of [[-0.9, 1], [W + 0.9, -1]]) s += `<path d="M${n1(u)},${n1(-h)} C${n1(u - f * 0.4)},${n1(-h + 2)} ${n1(u + f * 1.2)},${n1(-h + 2.6)} ${n1(u + f * 0.6)},${n1(-h + 5)}"${st(shade(frame, -0.25), 0.9, ' stroke-linecap="round"')}/>`;
    }
    if (o.bolt && open < 1) s += `<rect x="${n1(oL + lw * 0.3)}" y="${n1(top * 0.48 - 0.6)}" width="${n1(lw * 1.4)}" height="1.2" rx=".4" fill="${mat === 'bronze' ? '#7a5420' : C.iron}" stroke="rgba(30,20,10,.5)" stroke-width=".3"/>`;
    s += `<rect x="-0.8" y="-1.1" width="${n1(W + 1.6)}" height="1.1" fill="${shade(frame, 0.06)}"/>`;
    return s;
  }
  function door(K, side, at, a, b, z, h, o = {}) {
    const svg = doorSVG((b - a) * U, h, o, side === 'R');
    return side === 'R' ? K.onR(at, b, z, svg) : K.onL(at, a, z, svg);
  }

  function winSVG(W, h, o, lit) {
    const frame = o.frame || (lit ? '#e8dfce' : '#cbc2b1');
    const wood = lit ? '#8a5a2e' : '#6c4524';
    const shut = o.shut || 'open';
    const plank = (x, w) => {
      let d = '';
      for (let u = x + w / 3; u < x + w - 0.3; u += w / 3) d += `M${n1(u)},${n1(-h + 0.4)}V-0.4`;
      return `<rect x="${n1(x)}" y="${n1(-h)}" width="${n1(w)}" height="${n1(h)}" fill="${wood}"/><path d="${d}"${st('rgba(30,16,6,.45)', 0.4)}/><path d="M${n1(x)},${n1(-h * 0.25)}H${n1(x + w)}M${n1(x)},${n1(-h * 0.75)}H${n1(x + w)}"${st('rgba(30,16,6,.35)', 0.5)}/>`;
    };
    let s = `<rect x="-1" y="${n1(-h - 1)}" width="${n1(W + 2)}" height="${n1(h + 1)}" fill="${frame}"/>`;
    s += `<rect x="0" y="${n1(-h)}" width="${n1(W)}" height="${n1(h)}" fill="#2a1d12"/><rect x="0" y="${n1(-h)}" width="${n1(W)}" height="${n1(h * 0.4)}" fill="rgba(0,0,0,.25)"/>`;
    if (shut === 'closed') s += plank(0, W / 2) + plank(W / 2, W / 2);
    else if (shut === 'half') s += plank(-W / 2 - 0.6, W / 2) + plank(W / 2, W / 2);
    else s += plank(-W / 2 - 0.6, W / 2) + plank(W + 0.6, W / 2);
    s += `<rect x="-1.6" y="0" width="${n1(W + 3.2)}" height="1.3" fill="${shade(frame, 0.05)}"/><rect x="-1.2" y="${n1(-h - 2)}" width="${n1(W + 2.4)}" height="1.1" fill="${shade(frame, 0.03)}"/>`;
    return s;
  }
  function win(K, side, at, a, b, z, h, o = {}) {
    const svg = winSVG((b - a) * U, h, o, side === 'R');
    return side === 'R' ? K.onR(at, b, z, svg) : K.onL(at, a, z, svg);
  }

  function post(K, gx, gy, z, h, o = {}) {
    const r = o.r ?? 1.9;
    const bs = o.base === false ? 0 : 3;
    let s = bs ? K.box(gx - 0.075, gy - 0.075, 0.15, 0.15, bs, o.baseC || C.hym, z) : '';
    const [x, y] = K.P(gx, gy, z + bs);
    const cap = o.cap === false ? 0 : 2.4;
    const yt = y - (h - bs - cap);
    s += `<rect x="${n1(x - r)}" y="${n1(yt)}" width="${n1(2 * r)}" height="${n1(y - yt)}" fill="url(#at-kit-wood)"/>`;
    s += `<path d="M${n1(x - r * 0.3)},${n1(yt + 2)}V${n1(y - 1)}M${n1(x + r * 0.45)},${n1(yt + 4)}V${n1(y - 3)}"${st('rgba(40,22,8,.3)', 0.4)}/>`;
    if (cap) {
      const ax = o.axis === 'y';
      s += K.box(gx - (ax ? 0.05 : 0.12), gy - (ax ? 0.12 : 0.05), ax ? 0.1 : 0.24, ax ? 0.24 : 0.1, cap, C.woodD, z + h - cap);
    }
    return s;
  }

  // ---------- rekwizyty ----------
  function altar(K, gx, gy, o = {}) {
    const ax = o.axis === 'y' ? 'y' : 'x';
    const L = o.len ?? 0.5;
    const Dp = o.dep ?? 0.32;
    const w = ax === 'x' ? L : Dp;
    const d = ax === 'x' ? Dp : L;
    const h = o.h ?? 14;
    const z = o.z || 0;
    const x = gx - w / 2;
    const y = gy - d / 2;
    const M = o.c || C.marble;
    let s = o.shadow === false ? '' : K.sh(x - 0.04, y - 0.04, w + 0.08, d + 0.08, h, 0.2);
    s += K.box(x - 0.035, y - 0.035, w + 0.07, d + 0.07, 2.2, C.hym, z);
    s += K.box(x - 0.015, y - 0.015, w + 0.03, d + 0.03, 1.3, shade(M, -0.03), z + 2.2);
    s += K.box(x, y, w, d, h - 7, M, z + 3.5);
    // malowany pas pod gzymsem (czerwień stonowana)
    s += K.poly(K.fL(y + d + 0.002, x, x + w, z + h - 4.9, z + h - 4.1), C.red, ' fill-opacity=".7"') + K.poly(K.fR(x + w + 0.002, y, y + d, z + h - 4.9, z + h - 4.1), C.red, ' fill-opacity=".78"');
    s += K.box(x - 0.03, y - 0.03, w + 0.06, d + 0.06, 2.2, C.marbleL, z + h - 3.5);
    // poduszki z wolutami na krótkich końcach (wałki w poprzek dłuższej osi), spirale na widocznych czołach
    const zt = z + h - 1.3;
    const rb = o.rb ?? 1.5;
    const bol = ax === 'x' ? [x + 0.055, x + w - 0.055] : [y + 0.055, y + d - 0.055];
    for (const b of bol) {
      if (ax === 'x') {
        s += K.seg(K.P(b, y + 0.02, zt + rb), K.P(b, y + d - 0.02, zt + rb), shade(M, -0.1), 2 * rb) + K.seg(K.P(b, y + 0.02, zt + rb * 1.5), K.P(b, y + d - 0.02, zt + rb * 1.5), C.marbleL, rb * 0.7);
        s += K.onL(y + d, b, zt + rb, `<circle r="${n1(rb)}" fill="${shade(M, -0.16)}"/><path d="${spiral(0, 0, rb * 0.85, 1)}"${st('rgba(70,55,35,.6)', 0.35)}/>`);
      } else {
        s += K.seg(K.P(x + 0.02, b, zt + rb), K.P(x + w - 0.02, b, zt + rb), shade(M, -0.06), 2 * rb) + K.seg(K.P(x + 0.02, b, zt + rb * 1.5), K.P(x + w - 0.02, b, zt + rb * 1.5), C.marbleL, rb * 0.7);
        s += K.onR(x + w, b, zt + rb, `<circle r="${n1(rb)}" fill="${shade(M, -0.04)}"/><path d="${spiral(0, 0, rb * 0.85, -1)}"${st('rgba(90,70,45,.6)', 0.35)}/>`);
      }
    }
    // gałązki oliwne owinięte białą wełną (hiketerie) na blacie
    if (o.wool) {
      const n = o.wool === true ? 4 : o.wool;
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n - 0.5;
        const a = ax === 'x' ? K.P(gx - w * 0.28, gy + f * d * 0.7 - 0.03, z + h - 1.2) : K.P(gx + f * w * 0.7 - 0.03, gy - d * 0.28, z + h - 1.2);
        const b = ax === 'x' ? K.P(gx + w * 0.26, gy + f * d * 0.7 + 0.04, z + h - 1.2) : K.P(gx + f * w * 0.7 + 0.04, gy + d * 0.26, z + h - 1.2);
        s += `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}"${st('#5f4a2a', 0.6)}/>`;
        let lv = '';
        for (const t of [0.15, 0.32, 0.5, 0.68, 0.86]) {
          const px = a[0] + (b[0] - a[0]) * t;
          const py = a[1] + (b[1] - a[1]) * t;
          lv += `<ellipse cx="${n1(px + 0.4)}" cy="${n1(py - 0.6)}" rx="1.1" ry=".45" transform="rotate(-30 ${n1(px + 0.4)} ${n1(py - 0.6)})"/><ellipse cx="${n1(px - 0.3)}" cy="${n1(py + 0.5)}" rx="1" ry=".42" transform="rotate(25 ${n1(px - 0.3)} ${n1(py + 0.5)})"/>`;
        }
        s += `<g fill="${i % 2 ? '#5f7040' : '#7d8f55'}">${lv}</g>`;
        for (const t of [0.3, 0.52, 0.74]) {
          const px = a[0] + (b[0] - a[0]) * t;
          const py = a[1] + (b[1] - a[1]) * t;
          s += `<path d="M${n1(px - 0.7)},${n1(py - 0.5)}L${n1(px + 0.6)},${n1(py + 0.5)}"${st('#f4efe2', 1.3, ' stroke-linecap="round"')}/>`;
        }
      }
    }
    if (o.fire) {
      const p = K.P(gx, gy, z + h - 0.8);
      s += `<ellipse class="glow" cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${n1(Math.min(w, d) * 28)}" ry="${n1(Math.min(w, d) * 13)}" fill="url(#gGlow)"/>`;
      s += K.A.fire([p[0], p[1] + 0.2], 0.55) + K.A.smoke([p[0] + 1, p[1] - 14]);
    }
    return s;
  }

  // Kreskowanie napisu: wiersze krótkich kresek (bez liter), w układzie lica (u w prawo, v w górę ujemne).
  function hatch(W, H, seed, top = 3, bottom = 3, dv = 2.1) {
    let d = '';
    for (let v = -H + top, row = 0; v < -bottom; v += dv, row++) {
      let u = 1.1;
      let k = 0;
      const end = W - 1.1 - (row % 5 === 4 ? W * 0.35 : 0);
      while (u < end && k < 60) {
        const u2 = Math.min(end, u + 1.3 + hash(seed + row * 3.1, k) * 3.2);
        d += `M${n1(u)},${n1(v)}H${n1(u2)}`;
        u = u2 + 0.6 + hash(seed + k, row) * 0.6;
        k++;
      }
    }
    return d ? `<path d="${d}"${st('rgba(70,52,32,.5)', 0.5)}/>` : '';
  }

  // Malowany marmur (AT_IMG mb-*, jeden arkusz w rzucie mapy): obraz stoi stopą w punkcie (gx, gy, z), wysokość jak
  // wektor; cień jak w wektorze. Wariant bez obrazu (inna strona lica, własna barwa, inne zwieńczenie) zostaje wektorem.
  // flip: lustrzane odbicie względem stopy (stela licem ku x — płaska płyta, światło zniesie odbicie)
  function marbleImg(K, key, gx, gy, z, H, sh, flip = false) {
    const im = window.AT_IMG?.[key];
    if (!im) return '';
    const [x, y] = K.P(gx, gy, z);
    const W = (H * im[0]) / im[1];
    const tf = flip ? ` transform="matrix(-1,0,0,1,${n1(2 * x)},0)"` : '';
    return sh + `<image href="${im[2]}" x="${n1(x - W * (im[3] ?? 0.5))}" y="${n1(y + H * 0.04 - H)}" width="${n1(W)}" height="${n1(H)}" preserveAspectRatio="none"${tf}/>`;
  }
  function stele(K, gx, gy, h = 34, o = {}) {
    const face = o.face === 'x' ? 'x' : 'y';
    // malowana stela także licem ku x (odbicie), z frontonem i bez bazy (w kadrze nie mieszamy stylistyk)
    if (!o.c && o.relief !== false) {
      const sh = o.shadow === false ? '' : face === 'y' ? K.sh(gx - 0.1, gy - 0.04, 0.2, 0.08, h, 0.16) : K.sh(gx - 0.04, gy - 0.1, 0.08, 0.2, h, 0.16);
      const r = marbleImg(K, 'mb-stele', gx, gy, o.z || 0, h * 1.12, sh, face === 'x');
      if (r) return r;
    }
    const z = o.z || 0;
    const sw = o.w ?? 0.2;
    const sd = o.t ?? 0.05;
    const hb = o.base === false ? 0 : 4;
    const crown = o.crown || 'palmette';
    const hcr = crown === 'palmette' ? 0 : 3.6;
    const hs = h - hb - (crown === 'palmette' ? 6.5 : hcr);
    const w = face === 'y' ? sw : sd;
    const d = face === 'y' ? sd : sw;
    const x = gx - w / 2;
    const y = gy - d / 2;
    const M = o.c || C.marble;
    const seed = Math.round((K.x0 + gx) * 31 + (K.y0 + gy) * 17);
    let s = o.shadow === false ? '' : K.sh(x, y, w, d, h, 0.18);
    if (hb) s += face === 'y' ? K.box(gx - sw * 0.75, gy - 0.1, sw * 1.5, 0.2, hb, C.hym, z) : K.box(gx - 0.1, gy - sw * 0.75, 0.2, sw * 1.5, hb, C.hym, z);
    s += K.box(x, y, w, d, hs, M, z + hb);
    const W = sw * U;
    let inner = '';
    let topPad = 3;
    if (o.relief) {
      const ph = Math.min(hs * 0.3, 11);
      inner += `<rect x="0.9" y="${n1(-hs + 1.4)}" width="${n1(W - 1.8)}" height="${n1(ph)}" fill="rgba(60,48,30,.16)"/>`;
      inner += `<g transform="translate(${n1(W * 0.34)},${n1(-hs + 1.4 + ph - 0.2)})">${fig2('stand', ph * 0.86, '#f3eee4', false, true)}</g><g transform="translate(${n1(W * 0.66)},${n1(-hs + 1.4 + ph - 0.2)})">${fig2('kore', ph * 0.92, '#f3eee4', true, true)}</g>`;
      topPad = ph + 3.4;
    }
    inner += hatch(W, hs, seed, topPad, 3.2);
    s += face === 'y' ? K.onL(y + d + 0.002, x, z + hb, inner) : K.onR(x + w + 0.002, y + d, z + hb, inner);
    const zt = z + hb + hs;
    if (crown === 'palmette') s += palmette(K, K.P(gx + (face === 'x' ? w / 2 : 0), gy + (face === 'y' ? d / 2 : 0), zt), clamp(sw * 3.3, 0.42, 1.1), { paint: o.paint });
    else {
      const ped = `<path d="M-0.6,0 L${n1(W / 2)},${n1(-hcr)} L${n1(W + 0.6)},0 Z" fill="${face === 'x' ? C.marbleL : '#ddd5c4'}" stroke="rgba(90,70,45,.4)" stroke-width=".4"/>`;
      s += face === 'y' ? K.onL(y + d, x, zt, ped) : K.onR(x + w, y + d, zt, ped);
      s += palmette(K, K.P(gx, gy, zt + hcr), clamp(sw * 1.6, 0.28, 0.7), { paint: o.paint });
    }
    return s;
  }

  // Głowa hermy z profilu (twarzą w prawo, początek na górze filara): profil grecki (czoło przechodzi w nos),
  // archaizująca broda klinem, włosy z opaską i lokami nad czołem; Herakles w lwiej skórze z łapami pod brodą.
  const HERM = {
    neck: 'M-1.2,0 L-1.2,-2.4 L1.4,-2.4 L1.4,0 Z',
    beard: 'M-1.2,-4.2 C-1.6,-2.2 -0.6,0.2 1,1.4 C1.9,0 2.3,-1.8 2.2,-4 C1.6,-3.4 0,-3.4 -1.2,-4.2 Z',
    beardH: 'M-1.2,-4.2 C-1.4,-2.8 -0.4,-1.4 1,-1 C1.9,-1.6 2.3,-2.8 2.2,-4 C1.6,-3.4 0,-3.4 -1.2,-4.2 Z',
    face: 'M-2,-5.2 C-2.3,-7.6 -1.2,-9.8 0.8,-10 C2.2,-10 3,-9 3,-7.8 L3.5,-6.4 L3,-6.1 L3.1,-5.4 C2.9,-4.8 2.4,-4.4 1.8,-4.3 C0.6,-4.1 -1,-4.2 -1.6,-4.6 Z',
    hair: 'M-2.3,-5.4 C-2.9,-8.6 -1.4,-10.8 0.9,-10.9 C2.7,-10.9 3.6,-9.6 3.3,-8 C2.6,-8.8 1.6,-9.2 0.4,-9 C-0.6,-8.8 -1.3,-8 -1.5,-7 C-1.7,-6.2 -1.9,-5.6 -2.3,-5.4 Z M-2.3,-5.4 C-2.7,-4.4 -2.4,-3.2 -1.8,-2.6 L-1.2,-3.6 C-1.6,-4.2 -1.8,-4.8 -2.3,-5.4 Z',
    lion: 'M-2.6,-5 C-3.4,-9.2 -1.2,-11.6 1.4,-11.4 C3.4,-11.2 4.4,-9.8 3.8,-8 L2.8,-8.3 C1.6,-9 -0.2,-8.9 -1.2,-8 C-1.8,-7.2 -2,-6 -1.8,-4.6 Z M-2.6,-5 C-3.4,-3.2 -3,-1 -1.8,0.6 L-1.2,-2.8 Z M0.2,-11.2 L0.8,-12.2 L1.4,-11.3 Z',
    paws: 'M-1.2,-1.4 C0,-0.6 1.4,-0.6 2.4,-1.6 L2.8,-0.4 C1.6,0.6 -0.4,0.7 -1.6,-0.2 Z',
  };
  function herm(K, gx, gy, kind = 'hermes', o = {}) {
    if (kind === 'hermes' && o.wreath && !o.c) {
      const sh = o.shadow === false ? '' : K.sh(gx - 0.08, gy - 0.08, 0.16, 0.16, o.h ?? 34, 0.16);
      const r = marbleImg(K, o.face === 'x' ? 'mb-herm-x' : 'mb-herm-y', gx, gy, o.z || 0, (o.h ?? 34) * 1.05, sh);
      if (r) return r;
    }
    const z = o.z || 0;
    const H = o.h ?? 34;
    const k = H / 34;
    const hb = 4 * k;
    const ph = H - hb - 10.5 * k;
    const M = o.c || C.marble;
    let s = o.shadow === false ? '' : K.sh(gx - 0.08, gy - 0.08, 0.16, 0.16, H, 0.16);
    s += K.box(gx - 0.12, gy - 0.12, 0.24, 0.24, hb, C.hym, z);
    s += K.box(gx - 0.062, gy - 0.062, 0.124, 0.124, ph, M, z + hb);
    // czopy ramion na barkach (po obu bokach filara)
    const za = z + hb + ph - 4 * k;
    s += K.box(gx - 0.05, gy - 0.11, 0.1, 0.048, 2.4 * k, shade(M, -0.04), za) + K.box(gx - 0.11, gy - 0.05, 0.048, 0.1, 2.4 * k, shade(M, -0.02), za);
    s += K.box(gx - 0.05, gy + 0.062, 0.1, 0.048, 2.4 * k, M, za) + K.box(gx + 0.062, gy - 0.05, 0.048, 0.1, 2.4 * k, M, za);
    const flip = o.face === 'y';
    const f = (d) => (flip ? flipD(d) : d);
    const X = (v) => (flip ? -v : v);
    const [hx, hy] = K.P(gx, gy, z + hb + ph);
    const hairC = '#c6b89e';
    const ed = ' stroke="#978a70" stroke-width=".3" stroke-linejoin="round"';
    let g = `<path d="${f(HERM.neck)}" fill="url(#at-kit-col)"/>`;
    if (kind === 'herakles') g += `<path d="${f(HERM.lion)}" fill="#d6c29b" stroke="#8f7a55" stroke-width=".35" stroke-linejoin="round"/>`;
    g += `<path d="${f(kind === 'herakles' ? HERM.beardH : HERM.beard)}" fill="${hairC}"${ed}/>`;
    g += `<path d="${f(HERM.face)}" fill="url(#at-kit-col)"${ed}/>`;
    if (kind === 'herakles') {
      g += `<path d="${f('M-1.8,-7.6 C-1.2,-9.6 1.6,-10.2 3.2,-8.4 L3.6,-7.6 C2.4,-8.6 0.2,-8.8 -1.2,-7.6 Z')}" fill="#c8b38a"/>`;
      g += `<path d="${f(HERM.paws)}" fill="#ccb78e" stroke="#8f7a55" stroke-width=".3"/>`;
    } else {
      g += `<path d="${f(HERM.hair)}" fill="${hairC}"${ed}/>`;
      g += `<path d="${f('M-1.9,-7.8 C-0.8,-9 1.6,-9.4 3.2,-8.3')}"${st('#9a8b6e', 0.45)}/>`;
      g += `<g fill="#b1a385">${[[2.5, -8.6], [1.7, -9.1], [0.9, -9.25]].map(([cx, cy]) => `<circle cx="${X(cx)}" cy="${cy}" r=".42"/>`).join('')}</g>`;
    }
    g += `<ellipse cx="${X(-0.3)}" cy="-6.6" rx=".5" ry=".8" fill="none" stroke="#a89a7e" stroke-width=".3"/>`;
    g += `<path d="${f('M1.5,-7.25 Q1.95,-7.5 2.4,-7.2 Q1.95,-6.95 1.5,-7.25 Z')}" fill="#6f634e"/>`;
    if (o.wreath) g += `<path d="${f('M-2.2,-7.6 C-1.2,-9.2 1.6,-9.6 3.2,-8.5')}"${st('#56763f', 1.2, ' stroke-linecap="round"')}/><path d="${f('M-2.1,-7.3 C-2.8,-5.6 -3,-4 -2.6,-2.6 M-1.8,-7.1 C-2.1,-5.6 -1.9,-4.4 -1.5,-3.4')}"${st('#a3261e', 0.55)}/>`;
    const kh = k * 1.1;
    s += K.at([hx, hy], `<g transform="scale(${n1(kh * 100) / 100})">${g}</g>`);
    return s;
  }

  // Naczynia: profile w układzie wysokości (stopa w 0,0, wylot u góry); h — wysokość przy k = 1.
  const VASE = {
    attic: { h: 22, c: '#b9673a', d: 'M-0.8,0 L-1.1,-2.4 C-3.8,-5 -5.8,-9.4 -5.6,-12.6 C-5.4,-15.2 -3.8,-16.6 -2,-17 L-1.8,-20.2 L-2.6,-20.4 L-2.6,-21.8 L2.6,-21.8 L2.6,-20.4 L1.8,-20.2 L2,-17 C3.8,-16.6 5.4,-15.2 5.6,-12.6 C5.8,-9.4 3.8,-5 1.1,-2.4 L0.8,0 Z', handles: 'M-1.9,-19.6 C-5,-20.2 -5.9,-17.4 -4.7,-15.4 M1.9,-19.6 C5,-20.2 5.9,-17.4 4.7,-15.4', mouth: [0, -21.8, 2.6], lines: 'M-5.4,-11.6 Q0,-10.2 5.4,-11.6' },
    chian: { h: 22, c: '#d6b88f', d: 'M-0.9,0 L-1.2,-2.2 C-3.6,-4.6 -5.4,-8.6 -5.3,-11.8 C-5.2,-14.2 -3.9,-15.4 -2.5,-15.9 C-3.3,-17.3 -3.2,-19.2 -2,-20.4 L-2.2,-21.6 L2.2,-21.6 L2,-20.4 C3.2,-19.2 3.3,-17.3 2.5,-15.9 C3.9,-15.4 5.2,-14.2 5.3,-11.8 C5.4,-8.6 3.6,-4.6 1.2,-2.2 L0.9,0 Z', handles: 'M-2.4,-19.8 C-4.6,-20 -5.2,-17.6 -4.3,-15.6 M2.4,-19.8 C4.6,-20 5.2,-17.6 4.3,-15.6', mouth: [0, -21.6, 2.2], lines: 'M-3.1,-17.9 Q0,-17.2 3.1,-17.9', lineC: '#a5482a' },
    thasian: { h: 24, c: '#a65e38', d: 'M-0.5,0 L-0.7,-3.2 C-2.6,-6 -4.2,-10.4 -4.4,-14 C-4.5,-16.6 -3.4,-18 -1.8,-18.5 L-1.5,-22 L-2.3,-22.2 L-2.3,-23.6 L2.3,-23.6 L2.3,-22.2 L1.5,-22 L1.8,-18.5 C3.4,-18 4.5,-16.6 4.4,-14 C4.2,-10.4 2.6,-6 0.7,-3.2 L0.5,0 Z', handles: 'M-1.6,-21.4 C-4.2,-21.8 -4.8,-19.4 -3.8,-17.6 M1.6,-21.4 C4.2,-21.8 4.8,-19.4 3.8,-17.6', mouth: [0, -23.6, 2.3] },
    panathenaic: { h: 20, c: '#1e1712', glaze: true, d: 'M-2.6,0 L-2.4,-0.9 L-1.2,-1.6 C-1.4,-2.8 -3.4,-5 -4.8,-8.2 C-6,-11 -5.9,-13.8 -4.6,-15.4 C-3.6,-16.4 -2.2,-16.7 -1.4,-16.8 L-1.2,-18.4 L-2.2,-18.8 L-2.2,-20 L2.2,-20 L2.2,-18.8 L1.2,-18.4 L1.4,-16.8 C2.2,-16.7 3.6,-16.4 4.6,-15.4 C5.9,-13.8 6,-11 4.8,-8.2 C3.4,-5 1.4,-2.8 1.2,-1.6 L2.4,-0.9 L2.6,0 Z', handles: 'M-1.4,-18 C-4,-18.6 -5,-16.8 -4.4,-15.2 M1.4,-18 C4,-18.6 5,-16.8 4.4,-15.2', mouth: [0, -20, 2.2], panel: [-3.2, -14.6, 6.4, 7.6] },
    hydria: { h: 16, c: '#1e1712', glaze: true, d: 'M-2.6,0 L-2.4,-1 C-3.4,-2.2 -4.6,-4.8 -5,-7.6 C-5.3,-10.2 -4.6,-12 -3,-12.8 C-2,-13.2 -1.6,-13.4 -1.5,-13.8 L-1.5,-15 L-2.6,-15.2 L-2.6,-16 L2.6,-16 L2.6,-15.2 L1.5,-15 L1.5,-13.8 C1.6,-13.4 2,-13.2 3,-12.8 C4.6,-12 5.3,-10.2 5,-7.6 C4.6,-4.8 3.4,-2.2 2.4,-1 L2.6,0 Z', handles: 'M-4.8,-9.6 C-6.6,-9.8 -6.6,-8 -4.9,-7.8 M4.8,-9.6 C6.6,-9.8 6.6,-8 4.9,-7.8 M-1.8,-15 C-4.6,-15.6 -5.4,-13.6 -4,-12.4', mouth: [0, -16, 2.6], band: [-12.4, -10.2] },
    krater: { h: 14, c: '#1e1712', glaze: true, d: 'M-2.6,0 L-2.4,-1 L-1.6,-1.6 C-2.6,-3.4 -3.6,-6 -4,-8.4 C-4.4,-10.6 -5.4,-12.4 -6.4,-13.6 L-6.6,-14.2 L6.6,-14.2 L6.4,-13.6 C5.4,-12.4 4.4,-10.6 4,-8.4 C3.6,-6 2.6,-3.4 1.6,-1.6 L2.4,-1 L2.6,0 Z', handles: 'M-3.9,-7.8 C-5.8,-8.4 -6.2,-6.4 -4,-6.2 M3.9,-7.8 C5.8,-8.4 6.2,-6.4 4,-6.2', mouth: [0, -14.2, 6.6], figs: [-11.6, 6.4] },
    pithos: { h: 30, c: '#b5683d', d: 'M-6,0 L-6.4,-1.2 C-9.4,-4.4 -11,-10 -11,-15.6 C-11,-21.4 -9.4,-25.4 -6.6,-27.6 L-6,-28.2 L-6.8,-28.8 L-6.8,-30.6 L6.8,-30.6 L6.8,-28.8 L6,-28.2 L6.6,-27.6 C9.4,-25.4 11,-21.4 11,-15.6 C11,-10 9.4,-4.4 6.4,-1.2 L6,0 Z', mouth: [0, -30.6, 6.8], ropes: [-24.4, -17.4, -10.2] },
    oinochoe: { h: 10, c: '#1e1712', glaze: true, d: 'M-1.8,0 L-1.6,-0.6 C-3,-1.8 -3.6,-3.8 -3.4,-5.4 C-3.2,-6.8 -2.2,-7.6 -1.2,-7.9 L-1.1,-8.6 C-1.8,-9.2 -1.6,-10.1 -0.6,-10 C-0.2,-10.4 0.6,-10.4 1.2,-10 L1.5,-9 L1.1,-8.6 L1.2,-7.9 C2.2,-7.6 3.2,-6.8 3.4,-5.4 C3.6,-3.8 3,-1.8 1.6,-0.6 L1.8,0 Z', handles: 'M1.2,-9.6 C3.4,-10.4 4.2,-8 3,-6.4' },
    lekythos: { h: 9.4, c: '#1e1712', glaze: true, d: 'M-1.3,0 L-1.2,-0.5 L-0.6,-0.9 C-1.4,-2.2 -1.9,-4 -1.9,-5.6 L-2,-6.6 C-1.6,-7 -0.8,-7.1 -0.5,-7.2 L-0.5,-8.4 L-0.9,-8.6 L-0.9,-9.4 L0.9,-9.4 L0.9,-8.6 L0.5,-8.4 L0.5,-7.2 C0.8,-7.1 1.6,-7 2,-6.6 L1.9,-5.6 C1.9,-4 1.4,-2.2 0.6,-0.9 L1.2,-0.5 L1.3,0 Z', handles: 'M0.5,-8.2 C1.6,-8.4 1.9,-7.6 1.6,-6.9' },
    kylix: { h: 3.6, c: '#1e1712', glaze: true, d: 'M-1.6,0 L-1.4,-0.5 L-0.4,-0.8 L-0.4,-1.6 C-2.4,-1.8 -4.2,-2.6 -4.8,-3.6 L4.8,-3.6 C4.2,-2.6 2.4,-1.8 0.4,-1.6 L0.4,-0.8 L1.4,-0.5 L1.6,0 Z', handles: 'M-4.2,-3 C-5.8,-3 -6.2,-3.9 -5,-3.9 M4.2,-3 C5.8,-3 6.2,-3.9 5,-3.9', mouth: [0, -3.6, 4.8] },
  };
  // Malowane naczynia (AT_IMG va-*, jeden arkusz gpt-image-2): ta sama wysokość i stopa w 0,0 co rysunek wektorowy
  // (wysokości z getBBox wektora), środek w x = 0. Własna barwa o.c (surowa glina w pracowni, cienie naczyń) zostaje
  // wektorem; zatyczka z pieczęcią (o.sealed) idzie na obraz.
  const VASE_H = { attic: 22.7, chian: 22.4, thasian: 24.4, panathenaic: 20.8, hydria: 16.9, krater: 16.6, pithos: 33, oinochoe: 10.3, lekythos: 9.4, kylix: 5.3 };
  function paintedVase(type, o) {
    const im = window.AT_IMG?.[`va-${type}`];
    // leżąca (o.lie): stojący obraz po obrocie czytał się jak marchew — amphora() bierze va-*-lie albo wektor
    if (!im || o.c || o.lie || (type === 'lekythos' && o.white === false)) return '';
    const H = VASE_H[type] * (type === 'kylix' ? 1.25 : 1.04);
    const W = (H * im[0]) / im[1];
    let s = `<image href="${im[2]}" x="${n1(-W / 2)}" y="${n1(0.4 - H)}" width="${n1(W)}" height="${n1(H)}" preserveAspectRatio="none"/>`;
    if (o.sealed && type !== 'kylix') {
      const my = n1(0.4 - H * 0.985);
      const mr = n1(W * 0.17);
      s += `<path d="M${-mr},${my} Q0,${n1(my - mr * 1.3)} ${mr},${my} Z" fill="#cdbb98" stroke="#7d6a4c" stroke-width=".45"/><circle cx=".3" cy="${n1(my - mr * 0.45)}" r="${n1(mr * 0.42)}" fill="#a3201b"/>`;
    }
    return s;
  }
  function vaseSVG(type, o = {}) {
    const painted = paintedVase(type, o);
    if (painted) return painted;
    const V = VASE[type] || VASE.attic;
    const c = o.c || (o.white && type === 'lekythos' ? C.slip : V.c);
    const glaze = o.c ? false : V.glaze && !(o.white && type === 'lekythos');
    const ed = shade(c === C.glaze ? '#4a3a2c' : c, -0.45);
    let s = '';
    if (V.handles) s += `<path d="${V.handles}"${st(glaze ? '#2a211a' : shade(c, -0.25), type === 'pithos' ? 2 : 1.2, ' stroke-linecap="round"')}/>`;
    s += `<path d="${V.d}" fill="${c}" stroke="${ed}" stroke-width=".5"/>`;
    // malunek: panatenajska — płowe pole z czarną postacią; hydria — płowy pas; krater — płowe sylwetki
    if (V.panel) {
      const [px, py, pw, ph] = V.panel;
      s += `<path d="M${px},${py} L${px + pw},${py} L${px + pw - 0.6},${py + ph} L${px + 0.6},${py + ph} Z" fill="${C.clay}"/>`;
      s += `<g transform="translate(${n1(px + pw / 2)},${n1(py + ph - 0.5)}) scale(5.6)" fill="#1e1712"><path d="${FIG.walk.d}"/><circle cx="${FIG.walk.head[0]}" cy="${FIG.walk.head[1]}" r="${FIG.walk.head[2]}"/></g><circle cx="${n1(px + pw / 2 - 1.2)}" cy="${n1(py + ph * 0.45)}" r="1.25" fill="#1e1712"/>`;
    }
    if (V.band) s += `<path d="M-4.2,${V.band[0]} Q0,${V.band[0] + 0.7} 4.2,${V.band[0]} L4.9,${V.band[1]} Q0,${V.band[1] + 0.9} -4.9,${V.band[1]} Z" fill="${C.clay}" opacity=".9"/><path d="M-3,${n1(V.band[1] - 0.6)}l.8,-1.2 .8,1.2 M1,${n1(V.band[1] - 0.6)}l.8,-1.4 .8,1.4" fill="none" stroke="#1e1712" stroke-width=".5"/>`;
    if (V.figs) s += `<g transform="translate(-1.8,${V.figs[0] + V.figs[1]})">${fig2('stand', V.figs[1], C.clay, false, false)}</g><g transform="translate(1.8,${V.figs[0] + V.figs[1]})">${fig2('walk', V.figs[1], C.clay, true, false)}</g>`;
    if (o.white && type === 'lekythos') s += '<path d="M-2,-6.6 C-1.6,-7 -0.8,-7.1 -0.5,-7.2 L-0.5,-9.4 L0.5,-9.4 L0.5,-7.2 C0.8,-7.1 1.6,-7 2,-6.6 Z" fill="#1e1712"/><path d="M-1,-5 C-0.6,-4 -0.6,-2.6 -1,-1.6" fill="none" stroke="#6a5a48" stroke-width=".3"/>';
    if (V.ropes) for (const v of V.ropes) s += `<path d="M-10.4,${v} Q0,${v + 2.2} 10.4,${v}"${st(shade(c, -0.22), 1.6)}/><path d="M-10.2,${v - 0.5} Q0,${v + 1.7} 10.2,${v - 0.5}"${st(shade(c, 0.14), 0.6, ' stroke-dasharray=".9 .9"')}/>`;
    if (V.lines) s += `<path d="${V.lines}"${st(V.lineC || '#2a1a0c', 0.7, ' opacity=".55"')}/>`;
    s += `<path d="${V.d}" fill="url(#${glaze ? 'at-kit-glaze' : 'at-kit-vase'})"/>`;
    if (V.mouth) {
      const [mx, my, mr] = V.mouth;
      if (o.sealed && type !== 'kylix') s += `<path d="M${n1(mx - mr)},${my} Q${mx},${n1(my - mr * 1.3)} ${n1(mx + mr)},${my} Z" fill="#cdbb98" stroke="#7d6a4c" stroke-width=".45"/><circle cx="${n1(mx + 0.3)}" cy="${n1(my - mr * 0.45)}" r="${n1(mr * 0.42)}" fill="#a3201b"/>`;
      else s += `<ellipse cx="${mx}" cy="${my}" rx="${mr}" ry="${n1(mr * 0.36)}" fill="${type === 'kylix' ? '#2e241c' : '#1e100a'}" stroke="${glaze ? '#3a2e24' : shade(c, 0.12)}" stroke-width=".45"/>`;
      if (type === 'kylix') s += `<ellipse cx="0" cy="${my}" rx="1.4" ry=".5" fill="${C.clay}"/>`;
    }
    return s;
  }
  function amphora(K, gx, gy, k = 1, type = 'attic', o = {}) {
    const z = o.z || 0;
    const [x, y] = K.P(gx, gy, z);
    const kk = n1(k * 100) / 100;
    if (o.lie && (type === 'attic' || type === 'chian' || type === 'thasian')) {
      // malowana amfora leżąca (AT_IMG va-*-lie, szyjką w prawo): palec w punkcie, oś wzdłuż x albo y rzutu
      const im = !o.c && window.AT_IMG?.[`va-${type}-lie`];
      if (im) {
        const L = VASE_H[type] * 1.04 * k;
        const Hh = (L * im[1]) / im[0];
        const t = o.lie === 'y' ? 'rotate(-26.57) scale(-1,1)' : 'rotate(26.57)';
        return K.at([x, y], `<g transform="${t}"><image href="${im[2]}" x="0" y="${n1(-Hh * 0.62)}" width="${n1(L)}" height="${n1(Hh)}" preserveAspectRatio="none"/></g>`);
      }
    }
    const inner = vaseSVG(type, o);
    if (o.lie && (type === 'attic' || type === 'chian' || type === 'thasian')) {
      const t = o.lie === 'y' ? `rotate(-116.57) scale(${n1(k * 1.08 * 100) / 100},${kk})` : `rotate(116.57) scale(${n1(-k * 1.08 * 100) / 100},${kk})`;
      return K.at([x, y], `<g transform="${t}">${inner}</g>`);
    }
    const wmax = { attic: 5.8, chian: 5.4, thasian: 4.5, panathenaic: 6, hydria: 5.3, krater: 6.6, pithos: 11, oinochoe: 3.6, lekythos: 2, kylix: 4.8 }[type] || 5;
    const sh = o.shadow === false ? '' : K.ell([x - wmax * k * 0.45, y + 0.3], wmax * k * 1.05, wmax * k * 0.4, `rgba(${SH},.28)`);
    return sh + K.at([x, y], `<g transform="scale(${kk})">${inner}</g>`);
  }

  function louter(K, gx, gy, o = {}) {
    const z = o.z || 0;
    const h = o.h ?? 26;
    const R = o.r ?? 10;
    if (o.water !== false) {
      const sh = o.shadow === false ? '' : K.ell([K.P(gx, gy, z)[0] - R * 0.5, K.P(gx, gy, z)[1] + 0.4], R * 1.1, R * 0.42, `rgba(${SH},.26)`);
      const r = marbleImg(K, 'mb-louter', gx, gy, z, h * 1.18, sh);
      if (r) return r;
    }
    const [x, y] = K.P(gx, gy, z);
    let s = o.shadow === false ? '' : K.ell([x - R * 0.5, y + 0.4], R * 1.1, R * 0.42, `rgba(${SH},.26)`);
    s += K.ell([x, y - 0.6], R * 0.44, R * 0.22, C.hymS) + K.ell([x, y - 1.8], R * 0.4, R * 0.2, C.hym);
    const hs = h - 5.5;
    const ys = y - hs;
    s += `<path d="M${n1(x - R * 0.24)},${n1(y - 1.8)} Q${n1(x - R * 0.13)},${n1(y - hs * 0.55)} ${n1(x - R * 0.12)},${n1(ys)} L${n1(x + R * 0.12)},${n1(ys)} Q${n1(x + R * 0.13)},${n1(y - hs * 0.55)} ${n1(x + R * 0.24)},${n1(y - 1.8)} A${n1(R * 0.24)},${n1(R * 0.12)} 0 0 1 ${n1(x - R * 0.24)},${n1(y - 1.8)} Z" fill="url(#at-kit-col)"/>`;
    s += `<path d="M${n1(x - R * 0.08)},${n1(y - 2.4)}L${n1(x - R * 0.04)},${n1(ys + 1)}M${n1(x + R * 0.1)},${n1(y - 2.4)}L${n1(x + R * 0.06)},${n1(ys + 1)}"${st('rgba(95,80,55,.3)', 0.45)}/>`;
    s += K.ell([x, ys], R * 0.22, R * 0.1, C.marbleS);
    const yr = y - h;
    s += `<path d="M${n1(x - R)},${n1(yr)} C${n1(x - R * 0.92)},${n1(yr + 3.4)} ${n1(x - R * 0.42)},${n1(ys + 0.6)} ${n1(x)},${n1(ys + 0.5)} C${n1(x + R * 0.42)},${n1(ys + 0.6)} ${n1(x + R * 0.92)},${n1(yr + 3.4)} ${n1(x + R)},${n1(yr)} Z" fill="url(#at-kit-col)"/>`;
    s += K.ell([x, yr], R, R * 0.5, C.marbleL, ` stroke="${C.marbleD}" stroke-width=".45"`);
    if (o.water !== false) s += K.ell([x, yr + 0.25], R * 0.84, R * 0.4, 'url(#at-kit-water)') + K.ell([x + R * 0.28, yr - 0.1], R * 0.24, R * 0.06, 'rgba(255,255,255,.45)');
    else s += K.ell([x, yr + 0.25], R * 0.84, R * 0.4, C.marbleS);
    return s;
  }

  function thymiaterion(K, gx, gy, o = {}) {
    const z = o.z || 0;
    const h = o.h ?? 38;
    const [x, y] = K.P(gx, gy, z);
    let s = o.shadow === false ? '' : K.ell([x - 3, y + 0.6], 7.5, 2.6, `rgba(${SH},.26)`);
    // trójnóg z lwimi łapami
    s += `<path d="M${n1(x)},${n1(y - 4.6)}L${n1(x - 3.6)},${n1(y + 0.2)}M${n1(x)},${n1(y - 4.6)}L${n1(x + 3.4)},${n1(y + 0.4)}M${n1(x)},${n1(y - 4.6)}L${n1(x + 0.5)},${n1(y + 1.6)}"${st('#7a5420', 1.3, ' stroke-linecap="round"')}/>`;
    for (const [dx, dy] of [[-3.6, 0.2], [3.4, 0.4], [0.5, 1.6]]) s += `<ellipse cx="${n1(x + dx)}" cy="${n1(y + dy)}" rx="1" ry=".6" fill="#5e3f17"/>`;
    // trzon z węzłami
    const yc = y - h + 7.5;
    s += `<rect x="${n1(x - 0.75)}" y="${n1(yc)}" width="1.5" height="${n1(y - 4.6 - yc)}" fill="url(#at-kit-brz)"/>`;
    for (const t of [0.12, 0.52, 0.9]) {
      const yy = y - 4.6 - (y - 4.6 - yc) * t;
      s += `<ellipse cx="${n1(x)}" cy="${n1(yy)}" rx="1.6" ry=".75" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".3"/>`;
    }
    // czarka i ażurowa pokrywka z gałką
    s += `<path d="M${n1(x - 3.4)},${n1(yc - 2)} C${n1(x - 3.2)},${n1(yc + 0.6)} ${n1(x + 3.2)},${n1(yc + 0.6)} ${n1(x + 3.4)},${n1(yc - 2)} Z" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".4"/>`;
    s += `<path d="M${n1(x - 3.2)},${n1(yc - 2)} Q${n1(x - 2.2)},${n1(yc - 5.6)} ${n1(x)},${n1(yc - 6.2)} Q${n1(x + 2.2)},${n1(yc - 5.6)} ${n1(x + 3.2)},${n1(yc - 2)} Z" fill="url(#at-kit-brz)" stroke="#5e3f17" stroke-width=".4"/>`;
    s += `<circle cx="${n1(x)}" cy="${n1(yc - 6.8)}" r=".9" fill="#ecc77d" stroke="#5e3f17" stroke-width=".3"/>`;
    let holes = '';
    for (const [dx, dy] of [[-1.8, -2.8], [-0.6, -3.4], [0.7, -3.4], [1.9, -2.8], [-1.1, -4.6], [0.6, -4.8]]) holes += `<circle cx="${n1(x + dx)}" cy="${n1(yc + dy)}" r=".42"/>`;
    s += `<g fill="#3a2410">${holes}</g>`;
    // żar w otworach i dym z pokrywki (ruch tylko przy pracy)
    s += `<g class="glow" fill="#ffb347">${holes}</g>`;
    s += `<ellipse class="glow" cx="${n1(x)}" cy="${n1(yc - 3)}" rx="7" ry="4.6" fill="url(#at-kit-halo)"/>`;
    if (o.smoke !== false) s += K.A.smoke([x + 0.4, yc - 8]);
    return s;
  }

  function kline(K, gx, gy, o = {}) {
    const ax = o.axis === 'y' ? 'y' : 'x';
    const len = o.len ?? 0.9;
    const wid = o.wid ?? 0.3;
    const w = ax === 'x' ? len : wid;
    const d = ax === 'x' ? wid : len;
    const x = gx - w / 2;
    const y = gy - d / 2;
    const z = o.z || 0;
    const hl = o.legs ?? 8;
    const wood = o.wood || C.wood;
    const cloth = o.cloth || C.wool;
    const stripe = o.stripe || '#8a5a3a';
    let s = o.shadow === false ? '' : K.sh(x, y, w, d, 10, 0.2);
    const legs = [[x + 0.04, y + 0.04], [x + w - 0.04, y + 0.04], [x + 0.04, y + d - 0.04], [x + w - 0.04, y + d - 0.04]];
    for (const [lx, ly] of legs) {
      s += K.box(lx - 0.025, ly - 0.025, 0.05, 0.05, hl, shade(wood, -0.12), z);
      const p = K.P(lx, ly, z + hl * 0.45);
      s += K.ell(p, 1.5, 0.7, shade(wood, 0.06));
    }
    s += K.box(x, y, w, d, 2, wood, z + hl);
    s += K.box(x + 0.02, y + 0.02, w - 0.04, d - 0.04, 2.8, cloth, z + hl + 2);
    // pasy materaca i zwis koca na bok od widza
    const zm = z + hl + 2;
    if (ax === 'x') {
      s += K.poly(K.fL(y + d - 0.02 + 0.002, x + 0.02, x + w - 0.02, zm + 1, zm + 1.7), stripe, ' fill-opacity=".8"');
      s += K.poly([K.P(x + w * 0.35, y + d - 0.02, zm + 2.8), K.P(x + w * 0.75, y + d - 0.02, zm + 2.8), K.P(x + w * 0.78, y + d + 0.01, zm - 2.6), K.P(x + w * 0.33, y + d + 0.01, zm - 2.2)], shade(cloth, -0.32));
    } else {
      s += K.poly(K.fR(x + w - 0.02 + 0.002, y + 0.02, y + d - 0.02, zm + 1, zm + 1.7), stripe, ' fill-opacity=".85"');
      s += K.poly([K.P(x + w - 0.02, y + d * 0.35, zm + 2.8), K.P(x + w - 0.02, y + d * 0.75, zm + 2.8), K.P(x + w + 0.01, y + d * 0.78, zm - 2.6), K.P(x + w + 0.01, y + d * 0.33, zm - 2.2)], shade(cloth, -0.16));
    }
    // oparcie (fulcrum) i poduszka na wezgłowiu
    const head = o.head === '+' ? 1 : 0;
    const hx = ax === 'x' ? (head ? x + w - 0.05 : x + 0.05) : gx;
    const hy = ax === 'y' ? (head ? y + d - 0.05 : y + 0.05) : gy;
    const zt = zm + 2.8;
    const pA = ax === 'x' ? K.P(hx, y + 0.03, zt) : K.P(x + 0.03, hy, zt);
    const pB = ax === 'x' ? K.P(hx, y + d - 0.03, zt) : K.P(x + w - 0.03, hy, zt);
    s += `<path d="M${n1(pA[0])},${n1(pA[1])} Q${n1((pA[0] + pB[0]) / 2)},${n1((pA[1] + pB[1]) / 2 - 7)} ${n1(pB[0])},${n1(pB[1])}"${st(shade(wood, -0.2), 1.6, ' stroke-linecap="round"')}/>`;
    const pc = ax === 'x' ? K.P(hx + (head ? -0.12 : 0.12), gy, zt + 1.4) : K.P(gx, hy + (head ? -0.12 : 0.12), zt + 1.4);
    s += K.ell(pc, 4.6, 2.2, o.pillow || '#c9b48c', ` stroke="${shade(o.pillow || '#c9b48c', -0.35)}" stroke-width=".4"`) + K.ell([pc[0] + 0.8, pc[1] - 0.6], 2.6, 0.9, 'rgba(255,250,236,.3)');
    return s;
  }

  function trapeza(K, gx, gy, o = {}) {
    const w = o.w ?? 0.42;
    const d = o.d ?? 0.26;
    const z = o.z || 0;
    const h = o.h ?? 9;
    const x = gx - w / 2;
    const y = gy - d / 2;
    const wood = o.wood || C.wood;
    let s = o.shadow === false ? '' : K.sh(x, y, w, d, h, 0.18);
    // trzy nogi: dwie przy jednym końcu, jedna pośrodku drugiego
    for (const [lx, ly] of [[x + 0.04, y + 0.04], [x + 0.04, y + d - 0.04], [x + w - 0.05, gy]]) s += K.box(lx - 0.02, ly - 0.02, 0.04, 0.04, h - 1.6, shade(wood, -0.15), z);
    s += K.box(x, y, w, d, 1.6, wood, z + h - 1.6);
    if (o.food) {
      const zt = z + h;
      const p1 = K.P(gx - w * 0.2, gy, zt);
      s += K.ell(p1, 3.4, 1.5, '#1e1712') + K.ell([p1[0], p1[1] - 0.3], 2.6, 1, '#c97a3a') + K.ell([p1[0] - 0.8, p1[1] - 0.6], 0.9, 0.5, '#e0b060');
      const p2 = K.P(gx + w * 0.18, gy - d * 0.15, zt);
      s += K.ell(p2, 2.4, 1.3, '#c99a5a') + K.ell([p2[0] + 0.4, p2[1] - 0.5], 1.6, 0.7, '#e2bc7c');
      s += K.at(K.P(gx + w * 0.12, gy + d * 0.25, zt), `<g transform="scale(.8)">${vaseSVG('kylix')}</g>`);
    }
    return s;
  }

  function diphros(K, gx, gy, o = {}) {
    const w = o.w ?? 0.2;
    const z = o.z || 0;
    const h = o.h ?? 8.5;
    const x = gx - w / 2;
    const y = gy - w / 2;
    const wood = o.wood || C.wood;
    let s = o.shadow === false ? '' : K.sh(x, y, w, w, h, 0.16);
    if (o.fold) {
      // składany: skrzyżowane nogi po dwóch bokach, siedzisko ze skóry
      for (const yy of [y + 0.02, y + w - 0.02]) {
        s += K.seg(K.P(x + 0.02, yy, z), K.P(x + w - 0.02, yy, z + h - 1), shade(wood, -0.15), 1.1) + K.seg(K.P(x + w - 0.02, yy, z), K.P(x + 0.02, yy, z + h - 1), shade(wood, -0.05), 1.1);
      }
      s += K.poly([K.P(x, y, z + h - 0.6), K.P(x + w, y, z + h - 0.6), K.P(x + w, y + w, z + h - 0.6), K.P(x, y + w, z + h - 0.6)], o.cushion || C.leather);
      return s;
    }
    for (const [lx, ly] of [[x + 0.025, y + 0.025], [x + w - 0.025, y + 0.025], [x + 0.025, y + w - 0.025], [x + w - 0.025, y + w - 0.025]]) {
      s += K.box(lx - 0.016, ly - 0.016, 0.032, 0.032, h - 1.4, shade(wood, -0.12), z);
      s += K.ell(K.P(lx, ly, z + h * 0.5), 1, 0.5, shade(wood, 0.08));
    }
    s += K.box(x, y, w, w, 1.4, wood, z + h - 1.4);
    if (o.cushion !== false) s += K.box(x + 0.015, y + 0.015, w - 0.03, w - 0.03, 1.4, o.cushion || '#a89070', z + h);
    return s;
  }

  // Anta: zakończenie ściany portyku in antis — filar z ciosów na stopce, kapitel anty z malowanym jajownikiem.
  function anta(K, x, y, w, d, z, h, o = {}) {
    const M = o.c || C.marble;
    const hb = 2.2;
    const hc = Math.max(2.4, h * 0.05);
    const hm = h - hb - hc;
    const seed = Math.round((K.x0 + x) * 13 + (K.y0 + y) * 29);
    let s = K.box(x - 0.02, y - 0.02, w + 0.04, d + 0.04, hb, o.baseC || C.hym, z);
    s += K.box(x, y, w, d, hm, M, z + hb);
    s += K.onL(y + d, x, z + hb, ashFace(w * U, hm, seed, 0, o.ch ?? 6, o.blk ?? 16, 0.6));
    s += K.onR(x + w, y + d, z + hb, ashFace(d * U, hm, seed + 7, 1, o.ch ?? 6, o.blk ?? 16, 0.6));
    s += K.box(x - 0.025, y - 0.025, w + 0.05, d + 0.05, hc, C.marbleL, z + h - hc);
    const ln = (a, b) => `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
    const zz = z + h - hc * 0.55;
    s += paintLine(ln(K.P(x - 0.025, y + d + 0.027, zz), K.P(x + w + 0.025, y + d + 0.027, zz)) + ln(K.P(x + w + 0.027, y + d + 0.025, zz), K.P(x + w + 0.027, y - 0.025, zz)), 0.8, 1.1);
    return s;
  }

  // Stół na kozłach: blat z desek na dwóch kozłach o nogach rozstawionych w literę A (archiwum, pisarnia,
  // nadzorca w porcie, mennica). axis — wzdłuż czego biegnie blat; h — wysokość blatu (px).
  function table(K, gx, gy, o = {}) {
    const ax = o.axis === 'y' ? 'y' : 'x';
    const L = o.len ?? 0.5;
    const Dp = o.dep ?? 0.24;
    const w = ax === 'x' ? L : Dp;
    const d = ax === 'x' ? Dp : L;
    const h = o.h ?? 24;
    const z = o.z || 0;
    const x = gx - w / 2;
    const y = gy - d / 2;
    const wood = o.wood || C.wood;
    const legC = shade(wood, -0.2);
    const legC2 = shade(wood, -0.05);
    let s = o.shadow === false ? '' : K.sh(x, y, w, d, h * 0.5, 0.16);
    const zt = z + h - 1.6;
    const ends = ax === 'x' ? [x + 0.07, x + w - 0.07] : [y + 0.07, y + d - 0.07];
    for (const e of ends) {
      // dwie nogi kozła (dalsza ciemniejsza), poprzeczka
      if (ax === 'x') {
        s += K.seg(K.P(e, gy, zt), K.P(e - 0.02, y - 0.03, z), legC, 1.2) + K.seg(K.P(e, gy, zt), K.P(e - 0.02, y + d + 0.03, z), legC2, 1.2);
        s += K.seg(K.P(e, y + d * 0.12, z + h * 0.35), K.P(e, y + d * 0.88, z + h * 0.35), legC, 0.8);
      } else {
        s += K.seg(K.P(gx, e, zt), K.P(x - 0.03, e - 0.02, z), legC, 1.2) + K.seg(K.P(gx, e, zt), K.P(x + w + 0.03, e - 0.02, z), legC2, 1.2);
        s += K.seg(K.P(x + w * 0.12, e, z + h * 0.35), K.P(x + w * 0.88, e, z + h * 0.35), legC, 0.8);
      }
    }
    s += K.box(x, y, w, d, 1.6, wood, zt);
    // deski blatu
    let pl = '';
    for (const f of [1 / 3, 2 / 3]) {
      const a = ax === 'x' ? K.P(x + 0.01, y + d * f, zt + 1.6) : K.P(x + w * f, y + 0.01, zt + 1.6);
      const b = ax === 'x' ? K.P(x + w - 0.01, y + d * f, zt + 1.6) : K.P(x + w * f, y + d - 0.01, zt + 1.6);
      pl += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
    }
    return s + `<path d="${pl}"${st('rgba(40,22,8,.35)', 0.45)}/>`;
  }

  // Ława z marmuru: płyta z profilowanym brzegiem na dwóch wspornikach (wzdłuż x albo y od punktu (x, y)).
  function bench(K, x, y, len, o = {}) {
    const ax = o.axis === 'y' ? 'y' : 'x';
    const dep = o.dep ?? 0.26;
    const h = o.h ?? 9;
    const z = o.z || 0;
    const M = o.c || C.marble;
    const sup = shade(M, -0.12);
    const w = ax === 'x' ? len : dep;
    const d = ax === 'x' ? dep : len;
    let s = o.shadow === false ? '' : K.sh(x, y, w, d, h, 0.16);
    if (ax === 'x') s += K.box(x + 0.04, y + 0.02, 0.07, d - 0.04, h - 2.4, sup, z) + K.box(x + w - 0.11, y + 0.02, 0.07, d - 0.04, h - 2.4, sup, z);
    else s += K.box(x + 0.02, y + 0.04, w - 0.04, 0.07, h - 2.4, sup, z) + K.box(x + 0.02, y + d - 0.11, w - 0.04, 0.07, h - 2.4, sup, z);
    s += K.box(x, y, w, d, 2.4, M, z + h - 2.4);
    const a = K.P(x, y + d, z + h - 1.2);
    const b = K.P(x + w, y + d, z + h - 1.2);
    const c = K.P(x + w, y, z + h - 1.2);
    return s + `<path d="M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}L${n1(c[0])},${n1(c[1])}"${st('rgba(90,70,45,.35)', 0.45)}/>`;
  }

  // Kapsa: skórzany kubeł na zwoje (z wieczkiem odłożonym albo bez), zwoje wystają z wnętrza.
  function capsa(K, gx, gy, o = {}) {
    const z = o.z || 0;
    const k = o.k ?? 1;
    const [x, y] = K.P(gx, gy, z);
    const r = 4.4 * k;
    const h = 9 * k;
    const lc = o.c || '#7a4e2a';
    let s = o.shadow === false ? '' : K.ell([x - r * 0.5, y + 0.4], r * 1.4, r * 0.55, `rgba(${SH},.26)`);
    for (const [dx, a, hh] of [[-2, -14, 7], [0.4, 4, 8.5], [2.4, 16, 6.5], [-0.6, -4, 6]]) {
      s += K.at([x + dx * k, y - h + 1], `<g transform="rotate(${a}) scale(${n1(k * 100) / 100})"><rect x="-1" y="${-hh}" width="2" height="${hh}" fill="${C.linenL}" stroke="#9a7a48" stroke-width=".35"/><ellipse cx="0" cy="${-hh}" rx="1" ry=".55" fill="#d4bb86"/></g>`);
    }
    s += `<path d="M${n1(x - r)},${n1(y - h)} L${n1(x - r)},${n1(y)} A${n1(r)},${n1(r * 0.45)} 0 0 0 ${n1(x + r)},${n1(y)} L${n1(x + r)},${n1(y - h)} Z" fill="${lc}"/>`;
    s += `<path d="M${n1(x - r)},${n1(y - h)} L${n1(x - r)},${n1(y)} A${n1(r)},${n1(r * 0.45)} 0 0 0 ${n1(x + r)},${n1(y)} L${n1(x + r)},${n1(y - h)} Z" fill="url(#at-kit-vase)"/>`;
    s += `<path d="${arcF(x, y - h * 0.28, r, r * 0.45)}${arcF(x, y - h * 0.8, r, r * 0.45)}"${st('#3f2a18', 0.8)}/>`;
    s += `<path d="M${n1(x - r)},${n1(y - h)} A${n1(r)},${n1(r * 0.45)} 0 0 0 ${n1(x + r)},${n1(y - h)}"${st('#4a2e14', 0.9)}/>`;
    return s;
  }

  // Donica z terakoty z krzewem: 'laurel' (wawrzyn), 'olive' (oliwka) albo 'myrtle' (mirt).
  function planter(K, gx, gy, o = {}) {
    const z = o.z || 0;
    const k = o.k ?? 1;
    const kind = o.kind || 'laurel';
    const [x, y] = K.P(gx, gy, z);
    const pot = o.pot || C.clay;
    let s = o.shadow === false ? '' : K.ell([x - 5 * k, y + 0.8], 11 * k, 4 * k, `rgba(${SH},.24)`);
    const g = [];
    g.push(`<path d="M-6.4,-12 C-8.4,-6 -6,-1 -3.6,0 L3.6,0 C6,-1 8.4,-6 6.4,-12 Z" fill="${pot}"/>`);
    g.push('<path d="M-6.4,-12 C-8.4,-6 -6,-1 -3.6,0 L3.6,0 C6,-1 8.4,-6 6.4,-12 Z" fill="url(#at-kit-vase)"/>');
    g.push(`<rect x="-7.4" y="-13.6" width="14.8" height="2.4" rx="1" fill="${shade(pot, 0.12)}" stroke="${shade(pot, -0.35)}" stroke-width=".4"/><path d="M-6.9,-8 H6.9" stroke="${shade(pot, -0.4)}" stroke-width=".6"/>`);
    const leaf = { laurel: ['#3a5530', '#4c6b3a', '#5f8146', '#7a9b5a'], olive: ['#6b7a52', '#7f8f62', '#93a274', '#b0bd90'], myrtle: ['#2f4a2c', '#3e5e36', '#4f7442', '#68905a'] }[kind] || ['#3a5530', '#4c6b3a', '#5f8146', '#7a9b5a'];
    // malowany krzew z AT_IMG (ten sam co makia na mapie): wawrzyn — lentyszek, oliwka — srebrzysta, mirt — czystek
    const bush = window.AT_IMG?.[{ laurel: 'tr-bush1', olive: 'tr-bush4', myrtle: 'tr-bush3' }[kind] || 'tr-bush1'];
    if (bush) {
      const H = kind === 'olive' ? 23 : 21;
      const W = (H * bush[0]) / bush[1];
      g.push(`<image href="${bush[2]}" x="${n1(-W * (bush[3] ?? 0.5))}" y="${n1(-11.6 - H)}" width="${n1(W)}" height="${H}" preserveAspectRatio="none"/>`);
    } else if (kind === 'olive') {
      g.push('<path d="M0,-13 C-0.6,-17 1.2,-20 0.4,-24 M0.4,-19 C2.4,-21 3.6,-22 4.6,-25" fill="none" stroke="#6b5a40" stroke-width="1.1" stroke-linecap="round"/>');
      g.push(`<circle cx="-4.4" cy="-24" r="5.2" fill="${leaf[0]}"/><circle cx="4.6" cy="-26" r="5.4" fill="${leaf[1]}"/><circle cx="0" cy="-30" r="5.6" fill="${leaf[2]}"/><circle cx="-1.6" cy="-31.6" r="2.4" fill="${leaf[3]}" opacity=".8"/><circle cx="5.6" cy="-27.6" r="1.8" fill="${leaf[3]}" opacity=".7"/>`);
    } else {
      g.push(`<circle cx="-4" cy="-19" r="6" fill="${leaf[0]}"/><circle cx="4.2" cy="-20" r="6.2" fill="${leaf[1]}"/><circle cx="0" cy="-26" r="6.6" fill="${leaf[2]}"/><circle cx="1.8" cy="-29.4" r="3.2" fill="${leaf[3]}"/><circle cx="-2.6" cy="-22" r="2.4" fill="${leaf[3]}" opacity=".8"/>`);
      if (kind === 'myrtle') g.push('<g fill="#efe9d8"><circle cx="-3" cy="-24" r=".7"/><circle cx="3.4" cy="-23" r=".7"/><circle cx="0.6" cy="-29" r=".6"/></g>');
    }
    s += K.at([x, y], `<g transform="scale(${n1(k * 100) / 100})">${g.join('')}</g>`);
    return s;
  }

  try {
    window.AtKit = {
      C, U, SH, DEF, defs, plot, rise, roofZ, capDepth, hash, flipD,
      doric, ionic, entablature, pediment, pedApex, roof, opaion, krepis, steps, slabs, wall, anta, door, win, post,
      altar, stele, herm, amphora, louter, thymiaterion, kline, trapeza, diphros, table, bench, capsa, planter,
      palmette, lion, antefix, fig, vaseSVG,
    };
    ART.DEFS = (ART.DEFS || '') + Object.values(DEF).join('');
  } catch (e) {
    console.warn('[ateny] zestaw miejsc (kit.js) niedostępny — miejsca zostają z Antyku', e);
  }
})();
