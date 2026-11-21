'use strict';
// Naparstkowo: palankin dostojnika na drutach do dziergania (status royal, Fable; spec §B.3). NapRig.palanquin(o) zwraca
// znacznik zamiast lalki (rig.js: render.alt). Odpowiednik lektyki Aten (ateny/rig/litter.js): ta sama maszyna stanów
// postoju na data-park, ten sam podział na grupę niesioną (.np-pal-all) i ekipę przy pracy (.np-pal-crew). Ruch ludzi
// (tragarze, dostojnik, parasolnik): rig/clips/palanquin.js. Wszystko wektorowe, bez filtrów, bez liter (poza wszywką
// flagi z rig/flag.js), barwa drużyny tylko na szalikach tragarzy, proporczyku przedniego drutu i próbce flagi
// (oraz na żakardowej pelerynie dostojnika z parts/royal.js).
//
// Układ: stopy postaci w (0,0), przód w +x, y w dół; liczby niżej w jednostkach palankinu (pal), czyli u postaci
// podzielonych przez PAL (0,88, cała grupa niesiona; trzyma parasol z serwetki pod opisem, FIG.tagLift = 60 u).
//   tragarze    lalki pomocnika (hero:false, modest) w skali BK 0,9: dwaj bliżsi i dwaj dalsi (głębia FAR), druty na
//               barkach (NEEDLE), dłonie na drucie; liberia: bez peleryny i flagi, szalik w barwie drużyny
//   druty       dwa brzozowe druty 64 u z mosiężnymi gałkami i kilkoma oczkami włóczki; na grocie bliższego proporczyk
//   poduszka    poduszka na szpilki 22×9 u (śliwkowy aksamit, złota lamówka, pikowanie, osiem szpilek z główkami)
//   dostojnik   lalka royal (części parts/royal.js) siedzi po turecku na poduszce
//   parasol     koronkowa serwetka (r 13, dwanaście ząbków, ażur przez evenodd) na wykałaczce wpiętej w poduszkę
//   flaga       NapRig.banner (royal: drut z brzozy, perła, koronka) wpięta w tylny róg poduszki jak szpilka
//
// Postój (data-park na .np-pal; ustawia go zegar na dole pliku, bo silnik rysuje postać raz):
//   bez atrybutu  marsz i noszenie (act-walk, act-carry): palankin na barkach, druty kołyszą się w rytm kroku
//   hold     pierwsze HOLD s każdego postoju: palankin zostaje na barkach (pętla noszenia stoi 1,4–1,6 s, więc nosiciel
//            nigdy go nie opuszcza), tragarze przestępują z nogi na nogę, dostojnik dyktuje z poduszki
//   lower    LOWER s: tragarze przysiadają, poduszka z drutami opada na dwie szpulki; przy pracy pod koniec gaśnie
//   out      OUT s: palankin stoi odstawiony o PARK (za ekipą), dostojnik wysiada z poduszki (klip pal-stepout)
//   set      dostojnik stoi przy robocie i kieruje ołówkiem-różdżką, parasolnik (dawny c1) trzyma nad nim serwetkę,
//            robotnik (dawny c0, zwykła lalka .np-rig) pracuje klipem czynności w miejscu postaci, c2 i c3 odpoczywają
//            przy palankinie. W obozie palankin zostaje w środku na szpulkach, dostojnik śpi na poduszce, tragarze obok.
//            Przy Fotelu Klienta robotnika nie ma: dostojnik klęczy sam w miejscu postaci.
//   leave    FADE_OUT s po ruszeniu z out/set (poza obozem): odstawiony palankin i ekipa gasną
//   back     BACK s: palankin pojawia się na barkach i druty wstają ze szpulek (przejście .np-pal-body)
// W rejsie palankinu nie ma: dostojnik wiosłuje jako zamożny (render tier rich), tragarze czekają na brzegu.
// Ograniczony ruch: od razu set (poza t = 0 klipów: różdżka wskazuje robotę, parasol nad dostojnikiem).
(() => {
  const R = window.NapRig;
  const D = window.NpDraw;
  if (!R || !D || typeof R.puppet !== 'function') return;
  const { r2, ell, olP, shade, okColor, pinked, L, spool, pencil } = D;
  const SCOPE = 'html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])';

  // ---------- wymiary (pal) ----------
  const PAL = 0.88; // skala grupy niesionej względem postaci
  const BK = 0.9; // tragarz względem palankinu (kość pomocnika w skali 0,9)
  // Oś bliższego drutu w marszu: na wysokości piersi tragarza (−16,5 pal = −18,3 u tragarza), drut niesiony jak nosze.
  // Dawniej −20,9 (bark): przy dużej głowie skrzata drut szedł przez nos i policzki, a pięść trzymała go pod brodą.
  // Cały ładunek (poduszka, siedzący, parasol, flaga) zszedł o tyle samo (LOAD_DY: przesunięcie wewnątrz np-pal-load,
  // rysunki i ich klucze malunku bez zmian), a opadanie na szpulki jest o LOAD_DY krótsze (BODY_DROP), więc odstawiony
  // palankin stoi na szpulkach tam, gdzie dawniej.
  const NEEDLE = -16.5;
  const LOAD_DY = 4.4;
  const NR = 0.62; // promień drutu
  const NX = [-34, 37]; // końce drutu (gałka z tyłu, grot z przodu); dłuższe, bo dalsi tragarze stoją dalej
  const FAR = [1.4, -3.2]; // dalsza strona (głębia): dalsi wyżej, głowy nie leżą jedna na drugiej
  const CY = -24.9; // środek poduszki
  const CRX = 11;
  const CRY = 4.4;
  const SEAT = -28.6; // wierzch poduszki pod siedzącym (lekko zapadnięty)
  const SPOOL_Y = -3.8; // szpulka leży na boku, kołnierz r 3,8
  const DROP = 12.6; // o tyle opada poduszka z dawnej wysokości (drut na barku) na szpulki
  const BODY_DROP = DROP - LOAD_DY; // o tyle opada dziś (drut na piersi)
  const RIDER_X = -2.4; // siedzący dostojnik (stopy jego układu w (RIDER_X, 0))
  const RIDER_K = 0.92; // siedzący odrobinę mniejszy, żeby spod niego było widać poduszkę (wierzch SEAT zostaje w miejscu)
  // Tragarze: bliżsi pełni, dalsi o krok w głąb. hx — chwyt bliższej dłoni na drucie (pal), ph — faza kroku.
  const BEARERS = [
    { c: 0, x: 18.5, y: 0, ph: 0, far: false },
    { c: 1, x: -21.5, y: 0, ph: 0.25, far: false },
    // dalsi odsunięci o 9 u od bliższych (było 6) i o 3,2 wyżej: z bliska nie widać dwóch twarzy jedna na drugiej
    { c: 2, x: 27.5, y: FAR[1], ph: 0.5, far: true },
    { c: 3, x: -30.5, y: FAR[1], ph: 0.75, far: true },
  ];
  // Postój: punkty w u postaci (fig) od stóp. PARK to środek odstawionego palankinu (za ekipą i odrobinę bliżej widza),
  // dostojnik stoi zawsze BOSS_OFF przed nim (klip wysiadania ma stałą drogę), parasolnik AIDE_OFF za dostojnikiem.
  // Przy Fotelu Klienta palankin staje bliżej, żeby dostojnik po wysiadce klęczał w miejscu postaci (spec mówi 34 u za
  // postacią; przy 34 u wysiadka musiałaby przejść kilka kroków, a stała droga klipu daje 19 u).
  const PARK = [-46, 6];
  // Dalej niż pierwotnie (o 10 u) i z dłuższym BOSS_OFF: dostojnik stoi 4 u dalej od robotnika, a odstawiona poduszka nie wciska
  // się już między niego a robotnika (z daleka grupa zlewała się w jedną plamę).
  const PARKS = { forge: -46, drill: -46, painter: -48, scribe: -44, archive: -46, treasury: -48, harbor: -50, site: -46, palace: -21 };
  const BOSS_OFF = [26, -3];
  const BOSS_K = 1.05; // dostojnik o włos wyższy od służby
  const AIDE_OFF = [-6.6, -2.4];
  // Odpoczywający tragarze przy odstawionym palankinie (pal, względem jego środka; w skali 1 postaci).
  // c3 przysiada za lewą szpulką (nie na niej), c2 dalej w tyle: każdy ma własne miejsce, sylwetki się nie nakładają.
  const REST = { c2: [-47, 1.4], c3: [-23.5, 0.4] };
  const UNB = r2(1 / PAL); // tragarz przy odstawionym palankinie w skali 1 postaci
  // Etapy postoju (s)
  const HOLD = 1.7;
  const LOWER = 1.2;
  const OUT = 1.6;
  const FADE_OUT = 0.3;
  const BACK = 0.45;
  const SINK = 0.9; // s opadania poduszki w etapie lower (reszta lower to gaśnięcie przy pracy)
  // Parasol: drzewce w dłoni parasolnika pod stałym kątem AIDE_A (klip pal-aide), pochylone o AIDE_TILT nad dostojnika.
  const AIDE_A = -80;
  const AIDE_TILT = 13;
  const n2 = (v) => Math.round(v * 100) / 100;

  // ---------- rysunek ----------
  const INK = '#33241a';
  const WOOD = '#e3c58f';
  const WOOD_D = '#8a6a3f';
  const PLUM = '#593c78';
  const PLUM_D = '#3a2650';
  const PLUM_L = '#7d5f9e';
  const GOLD = '#d6a64c';
  const GOLD_L = '#f6e3a8';
  const GOLD_D = '#7a5420';

  // Drut do dziergania wzdłuż x w wysokości y: gałka z tyłu (x0), grot z przodu (x1), oczka włóczki przy gałce.
  function needle(y, x0, x1, far, team, teamD, pennant) {
    const tip = x1 - 3.2;
    const body = `M${x0 + 0.6},${n2(y - NR)} L${tip},${n2(y - NR * 0.92)} Q${x1 - 0.8},${n2(y - 0.2)} ${x1},${n2(y)} Q${x1 - 0.8},${n2(y + 0.2)} ${tip},${n2(y + NR * 0.92)} L${x0 + 0.6},${n2(y + NR)} Z`;
    const knob = ell([[x0, y, 1.35]]);
    let s = olP(`${body} ${knob}`);
    s += `<path d="${body}" fill="${far ? shade(WOOD, -0.12) : WOOD}" stroke="${WOOD_D}" stroke-width=".3" stroke-linejoin="round"/>`;
    s += `<path d="M${x0 + 1.4},${n2(y - NR * 0.42)} L${tip - 0.6},${n2(y - NR * 0.38)}" stroke="#fbeccd" stroke-width=".26" stroke-opacity=".8" stroke-linecap="round"/>`;
    s += `<path d="M${x0 + 4},${n2(y + 0.18)} l3.4,-.05 M${x0 + 13},${n2(y - 0.1)} l5,.06 M${x0 + 30},${n2(y + 0.2)} l4,-.04" stroke="${WOOD_D}" stroke-width=".14" stroke-opacity=".5"/>`;
    s += `<path class="nbr" d="${knob}" fill="url(#n-br)" stroke="${GOLD_D}" stroke-width=".3"/>`;
    s += `<path d="M${x0 + 1.25},${n2(y - 1.05)} L${x0 + 1.25},${n2(y + 1.05)}" stroke="${GOLD_D}" stroke-width=".5"/>`;
    // Oczka włóczki (kremowa nić, koralowy pasek): kilka pętelek nawiniętych na drut przy gałce.
    let loops = '';
    for (let i = 0; i < 6; i++) {
      const x = x0 + 2.6 + i * 0.95;
      loops += `<ellipse cx="${n2(x)}" cy="${n2(y + 0.05)}" rx=".52" ry="1.05" fill="${i === 3 ? '#e8705a' : '#f3e6cc'}" stroke="${i === 3 ? '#9c4a39' : '#a8916a'}" stroke-width=".18"/>`;
    }
    if (!far) loops += `<path d="M${n2(x0 + 2.4)},${n2(y + 0.9)} q-1,1.6 -.4,3.2 q.5,1.2 -.6,2.1" fill="none" stroke="#f3e6cc" stroke-width=".42" stroke-linecap="round"/>`;
    s += loops;
    // Proporczyk w barwie drużyny przywiązany przy grocie bliższego drutu (płat w tył, ząbkowany brzeg).
    if (pennant) {
      const px = tip - 2.6;
      const tri = `M${px},${n2(y + 0.4)} L${px},${n2(y + 5.6)} L${L(pinked([px, y + 5.6], [px - 7.6, y + 3], 1.2, -0.55))} Z`;
      s += olP(tri);
      s += `<path d="${tri}" fill="${team}" stroke="${teamD}" stroke-width=".55" stroke-linejoin="round" paint-order="stroke"/><path d="${tri}" fill="url(#n-fd)"/>`;
      s += `<path d="M${n2(px - 0.9)},${n2(y + 1.5)} L${n2(px - 5.2)},${n2(y + 3.05)} M${n2(px - 0.9)},${n2(y + 4.5)} L${n2(px - 5.2)},${n2(y + 3.05)}" fill="none" stroke="#f8eedb" stroke-width=".3" stroke-dasharray=".8 .55" stroke-opacity=".85"/>`;
      s += `<path d="M${n2(px + 0.35)},${n2(y - 0.8)} L${n2(px + 0.35)},${n2(y + 0.9)}" stroke="#f3e6cc" stroke-width=".5" stroke-linecap="round"/>`;
    }
    return s;
  }
  // Para drutów niesionych: dalszy (z głębią FAR) i bliższy z proporczykiem.
  const needlesFar = (team, teamD) => needle(NEEDLE + FAR[1], NX[0] + FAR[0], NX[1] + FAR[0], true, team, teamD, false);
  const needlesNear = (team, teamD) => needle(NEEDLE, NX[0], NX[1], false, team, teamD, true);

  // Poduszka na szpilki: śliwkowy aksamit, cień i blask z n-sh, złota lamówka wokół, pikowanie trzema guziczkami,
  // rożki z chwostami, osiem szpilek z kolorowymi główkami na obrzeżu.
  const CUSH = `M${-CRX},${CY} C${-CRX - 0.4},${n2(CY - 3.4)} -8,${n2(CY - CRY - 0.3)} 0,${n2(CY - CRY - 0.1)} C8,${n2(CY - CRY - 0.3)} ${CRX + 0.4},${n2(CY - 3.4)} ${CRX},${CY} C${CRX + 0.5},${n2(CY + 3.4)} 8,${n2(CY + CRY + 0.2)} 0,${n2(CY + CRY)} C-8,${n2(CY + CRY + 0.2)} ${-CRX - 0.5},${n2(CY + 3.4)} ${-CRX},${CY} Z`;
  const PINS = [
    [-9.6, -27.4, -62, '#e8705a'], [-7.4, -28.8, -40, '#8f6fc0'], [-4.6, -29.3, -22, '#8fae7a'], [6.4, -29.2, 24, '#e4bd72'],
    [8.6, -28.3, 44, '#c3549d'], [10.4, -26.6, 66, '#5d8fb0'], [-10.8, -23.4, -100, '#e4bd72'], [10.9, -23.2, 98, '#e8705a'],
  ];
  function cushionBack() {
    let s = olP(CUSH);
    s += `<path d="${CUSH}" fill="${PLUM}" stroke="${PLUM_D}" stroke-width=".5" stroke-linejoin="round"/>`;
    // wierzch (rzut z góry): jaśniejszy owal aksamitu
    s += `<path d="M-9.4,${n2(CY - 2.6)} C-8,${n2(CY - CRY + 0.1)} 8,${n2(CY - CRY + 0.1)} 9.4,${n2(CY - 2.6)} C7,${n2(CY - 1.4)} -7,${n2(CY - 1.4)} -9.4,${n2(CY - 2.6)} Z" fill="${PLUM_L}" fill-opacity=".55"/>`;
    s += `<path class="nsh" d="${CUSH}" fill="url(#n-sh)"/>`;
    // pikowanie: zagłębienia z guziczkami i promieniste fałdki
    for (const x of [-5.6, 0, 5.6]) {
      const y = CY + 0.9;
      s += `<path d="M${n2(x - 1.6)},${n2(y - 1.1)} L${x},${y} L${n2(x + 1.6)},${n2(y - 1.1)} M${n2(x - 1.7)},${n2(y + 1.2)} L${x},${y} L${n2(x + 1.7)},${n2(y + 1.2)}" fill="none" stroke="${PLUM_D}" stroke-width=".3" stroke-opacity=".7" stroke-linecap="round"/>`;
      s += `<circle cx="${x}" cy="${y}" r=".55" fill="${GOLD}" stroke="${GOLD_D}" stroke-width=".18"/><circle cx="${n2(x + 0.15)}" cy="${n2(y - 0.18)}" r=".18" fill="${GOLD_L}"/>`;
    }
    // złota lamówka na szwie (sznurek skręcany: dwie linie, druga przerywana)
    const seam = `M${-CRX},${CY} C-7,${n2(CY - 1.1)} 7,${n2(CY - 1.1)} ${CRX},${CY}`;
    s += `<path d="${seam}" fill="none" stroke="${GOLD_D}" stroke-width=".9"/><path d="${seam}" fill="none" stroke="${GOLD}" stroke-width=".6"/><path d="${seam}" fill="none" stroke="${GOLD_L}" stroke-width=".26" stroke-dasharray=".5 .45"/>`;
    // chwosty na rożkach
    for (const [x, dir] of [[-CRX, -1], [CRX, 1]]) {
      s += `<path d="M${x},${CY} q${dir * 0.9},.5 ${dir * 0.8},2.4 M${x},${CY} q${dir * 0.4},.8 ${dir * 0.15},2.6 M${x},${CY} q${dir * 1.3},.3 ${dir * 1.5},2.1" fill="none" stroke="${GOLD}" stroke-width=".28" stroke-linecap="round"/>`;
      s += `<circle cx="${x}" cy="${CY}" r=".6" fill="${GOLD}" stroke="${GOLD_D}" stroke-width=".2"/>`;
    }
    // szpilki: stalowy trzonek wbity w aksamit, szklana główka z blaskiem
    for (const [x, y, a, col] of PINS) {
      const t = (a * Math.PI) / 180;
      const hx = n2(x + Math.sin(t) * 2.6);
      const hy = n2(y - Math.cos(t) * 2.6);
      s += `<path d="M${x},${y} L${hx},${hy}" stroke="#8f8b82" stroke-width=".3" stroke-linecap="round"/>`;
      s += `<circle cx="${hx}" cy="${hy}" r=".72" fill="${col}" stroke="${shade(col, -0.45)}" stroke-width=".18"/><circle cx="${n2(hx + 0.22)}" cy="${n2(hy - 0.24)}" r=".22" fill="#fff" fill-opacity=".85"/>`;
    }
    return s;
  }
  // Przedni brzeg wierzchu poduszki rysowany po siedzącym: siedzisko zapada się w aksamit.
  const LIP = `M-8.6,${n2(SEAT + 0.35)} C-5,${n2(SEAT + 1.15)} 5,${n2(SEAT + 1.15)} 8.6,${n2(SEAT + 0.35)} C8.9,${n2(SEAT + 1.05)} 8.4,${n2(SEAT + 1.6)} 7.6,${n2(SEAT + 1.75)} C3,${n2(SEAT + 2.2)} -3,${n2(SEAT + 2.2)} -7.6,${n2(SEAT + 1.75)} C-8.5,${n2(SEAT + 1.6)} -8.9,${n2(SEAT + 1.05)} -8.6,${n2(SEAT + 0.35)} Z`;
  const cushionLip = () => `<path d="${LIP}" fill="${PLUM}"/><path d="${LIP}" fill="${PLUM_L}" fill-opacity=".35"/>`
    + `<path d="M-8.6,${n2(SEAT + 0.35)} C-5,${n2(SEAT + 1.15)} 5,${n2(SEAT + 1.15)} 8.6,${n2(SEAT + 0.35)}" fill="none" stroke="${PLUM_D}" stroke-width=".35" stroke-opacity=".7"/>`;

  // Dwie szpulki leżące pod poduszką (podstawka na postoju).
  const spools = () => `<g transform="translate(-6,${SPOOL_Y})">${olP('M-4.5,-3.8 H4.5 V3.8 H-4.5 Z')}${spool('#c3549d')}</g>`
    + `<g transform="translate(6.2,${SPOOL_Y})">${olP('M-4.5,-3.8 H4.5 V3.8 H-4.5 Z')}${spool('#7f9a6e')}</g>`;

  // Koronkowa serwetka na wykałaczce. Układ drzewca: dół (wpięty koniec) w (0,0), drzewce w górę (−y) na długość len;
  // serwetka leży poziomo w świecie, gdy drzewce stoi pionowo (obrót robi miejsce użycia). r — promień serwetki.
  function parasol(len, r) {
    const ry = r * 0.3;
    const cy = -len;
    // ząbkowany brzeg: dwanaście łuków wokół elipsy
    const N = 12;
    const ept = (a, k = 1) => [Math.cos(a) * r * k, cy + Math.sin(a) * ry * k];
    let edge = '';
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2;
      const a1 = ((i + 1) / N) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const [x0, y0] = ept(a0);
      const [x1, y1] = ept(a1);
      const [xm, ym] = ept(am, 1.16);
      edge += `${i ? '' : `M${n2(x0)},${n2(y0)}`} Q${n2(xm)},${n2(ym + (Math.sin(am) > 0 ? 0.5 : 0))} ${n2(x1)},${n2(y1)}`;
    }
    edge += ' Z';
    // ażur: pierścień kółek i środkowa rozeta (evenodd: przez dziurki widać, co jest pod spodem)
    let holes = '';
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      const [x, y] = ept(a, 0.8);
      holes += ` ${ell([[x, y, r * 0.075, ry * 0.16]])}`;
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const [x, y] = ept(a, 0.42);
      holes += ` ${ell([[x, y, r * 0.05, ry * 0.11]])}`;
    }
    // kopułka: środek serwetki podniesiony nad brzegiem (miękko opada)
    const dome = `M${n2(-r * 0.98)},${n2(cy + 0.1)} C${n2(-r * 0.6)},${n2(cy - ry * 1.3)} ${n2(r * 0.6)},${n2(cy - ry * 1.3)} ${n2(r * 0.98)},${n2(cy + 0.1)}`;
    const stick = `M-.32,1.2 L-.32,${n2(cy + 0.8)} L0,${n2(cy - 0.6)} L.32,${n2(cy + 0.8)} L.32,1.2 L0,2.4 Z`;
    let s = olP(`${stick} ${edge}`);
    s += `<path d="${stick}" fill="${WOOD}" stroke="${WOOD_D}" stroke-width=".18" stroke-linejoin="round"/>`;
    s += `<path d="${edge}${holes}" fill="#fbf6ee" fill-rule="evenodd" stroke="#b9a88a" stroke-width=".22" stroke-linejoin="round"/>`;
    s += `<path d="${dome}" fill="none" stroke="#d9cbb0" stroke-width=".35"/>`;
    // nitki ażuru: promienie od środka do ząbków i drugi pierścień
    let rays = '';
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const [x, y] = ept(a, 0.96);
      rays += `M0,${n2(cy)} L${n2(x)},${n2(y)} `;
    }
    s += `<path d="${rays}" fill="none" stroke="#d9cbb0" stroke-width=".14" stroke-opacity=".9"/>`;
    s += `<ellipse cx="0" cy="${n2(cy)}" rx="${n2(r * 0.62)}" ry="${n2(ry * 0.62)}" fill="none" stroke="#c9b897" stroke-width=".18" stroke-dasharray=".5 .35"/>`;
    s += `<ellipse cx="0" cy="${n2(cy)}" rx="${n2(r * 0.16)}" ry="${n2(ry * 0.22)}" fill="#efe3c8" stroke="#b9a88a" stroke-width=".16"/>`;
    // cień spodu serwetki od strony widza (dolna połowa)
    s += `<path d="M${n2(-r)},${n2(cy)} Q0,${n2(cy + ry * 2.1)} ${n2(r)},${n2(cy)} Q0,${n2(cy + ry * 1.2)} ${n2(-r)},${n2(cy)} Z" fill="#3a2440" fill-opacity=".08"/>`;
    s += `<circle cx="0" cy="${n2(cy - 0.5)}" r=".55" fill="${GOLD}" stroke="${GOLD_D}" stroke-width=".16"/>`;
    return s;
  }

  // Szalik liberii w barwie drużyny w układzie kości torso (staw pasa w 0,0, szyja w [0,9; −6,5]): opaska wokół szyi,
  // supeł z przodu i koniec powiewający na plecach.
  function scarf(team, teamD) {
    const band = 'M-1.9,-7.4 C-.4,-6.75 1.8,-6.7 3.9,-7.25 L4.15,-5.85 C2,-5.2 -.4,-5.25 -2.1,-6.05 Z';
    const tail = 'M-1.7,-6.6 C-2.9,-5.6 -3.6,-4.2 -3.9,-2.6 L-2.75,-2.35 C-2.6,-3.7 -2.05,-4.9 -1.05,-5.95 Z';
    const knot = ell([[3.9, -6.35, 0.85, 0.75]]);
    const end = 'M3.6,-5.9 L3.15,-3.7 L4.3,-3.95 L4.55,-5.75 Z';
    return `<g class="np-pal-scarf"><path d="${tail}" fill="${teamD}" stroke="${shade(teamD, -0.3)}" stroke-width=".25" stroke-linejoin="round"/>`
      + `<path d="${band}" fill="${team}" stroke="${teamD}" stroke-width=".3" stroke-linejoin="round"/><path d="${band}" fill="url(#n-fd)"/>`
      + `<path d="${end}" fill="${team}" stroke="${teamD}" stroke-width=".28" stroke-linejoin="round"/><path d="${knot}" fill="${team}" stroke="${teamD}" stroke-width=".28"/>`
      + '<path d="M-1.4,-6.75 C.4,-6.2 2,-6.2 3.6,-6.6" fill="none" stroke="#fff8e8" stroke-width=".18" stroke-opacity=".45"/></g>';
  }

  // ---------- składanie lalek ----------
  // Wstawia html na końcu pierwszej grupy otwartej znacznikiem open po pozycji from (zrównoważone <g>…</g>).
  function closeOf(svg, at) {
    const re = /<g\b|<\/g>/g;
    re.lastIndex = at;
    let depth = 0;
    let m;
    while ((m = re.exec(svg))) {
      depth += m[0] === '</g>' ? -1 : 1;
      if (!depth) return m.index;
    }
    return -1;
  }
  function intoFill(svg, open, html, where = 'end') {
    const f = svg.indexOf('<g class="np-fill">');
    const at = svg.indexOf(open, Math.max(0, f));
    if (at < 0) return svg;
    if (where === 'start') return svg.slice(0, at + open.length) + html + svg.slice(at + open.length);
    if (where === 'before') return svg.slice(0, at) + html + svg.slice(at);
    const end = closeOf(svg, at);
    return end < 0 ? svg : svg.slice(0, end) + html + svg.slice(end);
  }
  // Slot ładunku silnika jest tylko u postaci: w palankinie nikt nie dostaje ładunku (app.js szuka pierwszego .tool).
  const noLoad = (svg) => svg.replace(/class="tool np-load"/g, 'class="np-load"');
  // npPalOnly: lalka gra tylko klipy palankinu (tragarze, parasolnik, dostojnik), więc nie niesie rekwizytów klipów
  // czynności (rig.js skipProps); robotnik gra zwykłe klipy miejsc i dostaje je wszystkie.
  const ctxOf = (team, seed, hero, palOnly = true) => ({ kind: hero ? 'hero' : 'helper', teamD: shade(team, -0.42), look: D.look(seed, hero), toolKey: '', npPalOnly: palOnly });
  // Tragarz w liberii: lalka pomocnika (modest), bez peleryny i flagi (CSS: .np-livery), szalik w barwie drużyny.
  function livery(team, seed, palOnly = true) {
    const p = R.puppet({ tier: 'modest', team, seed, hero: false, ctx: ctxOf(team, seed, false, palOnly) });
    if (!p) return null;
    const body = intoFill(noLoad(p.body), '<g class="np-rb-torso">', scarf(team, shade(team, -0.42)));
    return { ...p, body };
  }
  function bearer(b, team, seed) {
    const p = livery(team, (seed + b.c * 7919) >>> 0);
    if (!p) return '';
    return `<g class="np-pal-at np-pal-at${b.c}" transform="translate(${b.x},${b.y}) scale(${BK})">`
      + `<g class="np-pal-bear np-livery np-pal-c${b.c}" style="--pal-ph:${b.ph}">`
      + `<ellipse class="np-pal-shd" cx="0" cy=".2" rx="6.5" ry="2.3" fill="url(#n-shd)"/>${p.body}</g></g>`;
  }

  // ---------- znacznik ----------
  const ZZZ = '<g class="zzz"><text x="-23" y="-17">z</text><text x="-16" y="-25">z</text><text x="-8" y="-34">Z</text></g>';
  const pinOnly = (flag) => {
    const m = /<g transform="translate\(-8\.5,0\) rotate\(-4\)">/.exec(flag || '');
    if (!m) return '';
    const end = closeOf(flag, m.index);
    return end < 0 ? '' : flag.slice(m.index + m[0].length, end);
  };
  // Rekwizyty palankinu malowane jak części (NapRig.paintProp; bez malunku wektor): poduszka, jej przedni brzeg,
  // szpulki podstawki, oba parasole i druty na postoju (barwa drużyny przez maskę -t).
  const PP = R.paintProp || ((n, svg) => (c) => (typeof svg === 'function' ? svg(c) : svg));
  const cushionBackP = PP('palCushion', () => cushionBack());
  const cushionLipP = PP('palLip', () => cushionLip());
  const spoolsP = PP('palSpools', () => spools());
  const parP = PP('palParasol', () => parasol(33, 12.4));
  const heldP = PP('palParasolHeld', () => parasol(27, 10.6));
  // druty niesione (dalszy i bliższy z proporczykiem) też malowane; kołysanie zostaje na ich grupach np-pal-ndl
  const ndlFarP = PP('palNdlF', (c) => needlesFar(c.team, c.teamD));
  const ndlNearP = PP('palNdlN', (c) => needlesNear(c.team, c.teamD));
  const ndxP = PP('palNdx', (c) => `<g transform="translate(-8.6,${n2(CY - 15.5)}) rotate(68) scale(.42)">${needle(0, -32, 32, true, c.team, c.teamD, false)}</g>`
    + `<g transform="translate(8.2,${n2(CY - 15.5)}) rotate(112) scale(.42)">${needle(0, -32, 32, false, c.team, c.teamD, false)}</g>`);
  function palanquin(o) {
    const team = okColor(o.team || o.color);
    const teamD = shade(team, -0.42);
    const seed = (o.seed >>> 0) || 0;
    const hero = o.hero !== false;
    const rider = R.puppet({ tier: 'royal', team, seed, hero, ctx: ctxOf(team, seed, hero) });
    if (!rider) return null;
    const { d, s } = R.seedVars(seed);
    const v = seed % 4;
    // Ołówek-różdżka dostojnika w bliższej dłoni (grot w przód pięści, prostopadle do dłoni).
    const wand = `<g class="np-pal-wand" transform="translate(0,1.05) rotate(-90)">${pencil(9.2, -2.6, 1.1, '#e8705a', null, true)}`
      + `<circle class="nglow" cx="0" cy="9.2" r="1.6" fill="url(#n-spark)"/></g>`;
    const royalBody = noLoad(rider.body);
    const seated = royalBody;
    const boss = intoFill(royalBody, '<g class="np-rb-handN">', wand, 'before');
    // Flaga dostojnika wpięta w tylny róg poduszki jak szpilka (bez dziurki i cienia na podłodze).
    const flag = typeof R.banner === 'function' ? pinOnly(R.banner({ color: team, vendor: o.vendor, model: o.model, effort: o.effort, tier: 'royal', hero: true, seed })) : '';
    const flagG = flag ? `<g class="np-pal-flag" transform="translate(-10.2,${n2(SEAT + 1.6)}) rotate(-14) scale(.6)">${flag}</g>` : '';
    // Parasol wpięty w poduszkę za plecami siedzącego, pochylony nad jego głowę.
    const par = `<g class="np-pal-par" transform="translate(-8.4,${n2(SEAT + 0.8)}) rotate(11)">${parP()}</g>`;
    // Ekipa: parasolnik (c1), dostojnik, robotnik (c0).
    const aideP = livery(team, (seed + 1 * 7919) >>> 0);
    const workP = livery(team, (seed + 0 * 7919) >>> 0, false);
    const aideBody = aideP ? intoFill(aideP.body, '<g class="np-rb-handN">', `<g class="np-pal-held" transform="translate(0,1.05) rotate(${AIDE_TILT - AIDE_A})">${heldP()}</g>`, 'before') : '';
    const worker = workP ? `<g class="rig np-rig np-modest np-pal-work np-livery" data-v="${v}" data-tier="modest">`
      + `<ellipse class="shadow np-shadow" cx="0" cy="0" rx="9" ry="3.4" fill="url(#n-shd)"/><g class="propsB">${workP.propsB}</g>${workP.body}<g class="propsF">${workP.propsF}</g></g>` : '';
    const crew = '<g class="np-pal-crew">'
      + `<g class="np-pal-aideat"><ellipse cx="0" cy=".3" rx="7.5" ry="2.7" fill="url(#n-shd)"/><g class="np-pal-aide np-livery">${aideBody}</g></g>`
      + worker // dostojnik stoi odrobinę bliżej widza niż robotnik, więc rysuje się po nim
      + `<g class="np-pal-bossat"><ellipse cx="0" cy=".3" rx="8" ry="2.9" fill="url(#n-shd)"/><g class="np-pal-boss">${boss}</g></g></g>`;
    const near = BEARERS.filter((b) => !b.far).map((b) => bearer(b, team, seed)).join('');
    const far = BEARERS.filter((b) => b.far).map((b) => bearer(b, team, seed)).join('');
    // Rejs: bez palankinu, dostojnik wiosłuje jako zamożny (rig.js render z tier rich).
    const sail = o.boat ? `<g class="np-pal-sail">${R.render({ color: team, hero, toolKey: o.toolKey, seed, boat: true, vendor: o.vendor, model: o.model, effort: o.effort, tier: 'rich' })}</g>` : '';
    const park = DEV ? ` data-park="${DEV_PARK}"${DEV_AT ? ` data-at="${DEV_AT}"` : ''}` : '';
    // Druty wbite na krzyż w odstawioną poduszkę (na postoju nikt ich nie niesie).
    const ndx = `<g class="np-pal-ndx">${ndxP({ team, teamD })}</g>`;
    return `<g class="np-pal" data-tier="royal" data-v="${v}" data-vendor="${o.vendor || ''}" data-tool="${o.toolKey || ''}"${park} style="--np-d:${d}s;--np-s:${s}">`
      + crew // ekipa pod odstawionym palankinem: palankin stoi bliżej widza, więc rysuje się na wierzchu
      + `<g class="np-pal-all" transform="scale(${PAL})"><g class="np-pal-d">`
      + `<ellipse class="np-pal-sg" cx="0" cy="-.2" rx="31" ry="5.4" fill="url(#n-shd)"/>`
      + `<ellipse class="np-pal-sr" cx="0" cy="-.4" rx="15" ry="3.6" fill="url(#n-shd)"/>`
      + `<g class="np-pal-bearers">${far}</g>`
      + `<g class="np-pal-spools">${spoolsP()}</g>`
      + '<g class="np-pal-body">'
      + `<g class="np-pal-ndl np-pal-ndl-f">${ndlFarP({ team, teamD })}</g>`
      + `<g class="np-pal-load"><g transform="translate(0,${LOAD_DY})">${flagG}${par}${cushionBackP()}${ndx}`
      + `<g class="np-pal-rider" transform="translate(${RIDER_X},${n2(SEAT * (1 - RIDER_K))}) scale(${RIDER_K})">${seated}</g>${cushionLipP()}</g></g>`
      + `<g class="np-pal-ndl np-pal-ndl-n">${ndlNearP({ team, teamD })}</g>`
      + '</g>'
      + `<g class="np-pal-bearers">${near}</g>`
      + `</g></g>${sail}${o.zzz ? ZZZ : ''}</g>`;
  }

  // ---------- style ----------
  const px = ([x, y]) => `${n2(x)}px,${n2(y)}px`;
  const S = SCOPE;
  const MOVE = '.w:is(.act-walk, .act-carry, .act-sail)';
  const STAY = '.w:not(.act-walk, .act-carry, .act-sail)';
  const LEAVE = '.np-pal[data-park="leave"]';
  // Odstawiony przy pracy (out, set) albo gasnący po ruszeniu (leave): ekipa stoi, palankin na szpulkach o PARK dalej.
  const PARKED = `:is(.w:not(.act-walk, .act-carry, .act-sail, .act-camp) .np-pal:is([data-park="out"], [data-park="set"]), ${LEAVE})`;
  const WORK = `:is(.w:not(.act-walk, .act-carry, .act-sail, .act-camp, .act-palace) .np-pal:is([data-park="out"], [data-park="set"]), ${LEAVE}:not([data-at="palace"]))`;
  const PALACE = `:is(.w.act-palace .np-pal:is([data-park="out"], [data-park="set"]), ${LEAVE}[data-at="palace"])`;
  const CAMP = '.w.act-camp .np-pal[data-park="set"]';
  // Poduszka na szpulkach: w lower i potem (także w obozie i przy gaśnięciu)
  const DOWN = `:is(${STAY} .np-pal:is([data-park="lower"], [data-park="out"], [data-park="set"]), ${LEAVE})`;
  const CONTACT = '.w:is(.act-forge, .act-drill, .act-painter, .act-scribe, .act-archive, .act-treasury, .act-camp)';
  const bossAt = (p) => [p[0] + BOSS_OFF[0], p[1] + BOSS_OFF[1]];
  const vars = (p) => {
    const b = bossAt(p);
    return `--pk-x:${n2(p[0])}px;--pk-y:${n2(p[1])}px;--pb-x:${n2(b[0])}px;--pb-y:${n2(b[1])}px;--pa-x:${n2(b[0] + AIDE_OFF[0])}px;--pa-y:${n2(b[1] + AIDE_OFF[1])}px;`;
  };
  const parkVars = Object.entries(PARKS).map(([act, x]) => `${S} .w.act-${act} .np-pal, ${S} .np-pal[data-park="leave"][data-at="${act}"] { ${vars([x, PARK[1] + (act === 'palace' ? 0.5 : 0)])} }`).join('\n');
  const css = `
${S} .np-pal { ${vars(PARK)} }
${parkVars}
${S} .np-pal g { transform-box: view-box; transform-origin: 0 0; }
${S} .np-pal :is(.np-rp, .np-rs), ${S} .np-pal .np-flagH { display: none; }
/* wszywka z nazwą modelu na fladze palankinu nie jest lustrzana (rig.css robi to samo w .np-rig) */
${S} .w[data-face="-1"] .np-pal .np-noflip { transform: scaleX(-1); transform-box: fill-box; transform-origin: center; }
${S} .np-pal .np-livery :is(.np-cape, .np-capeS) { display: none; }
${S} .w:has(> .np-pal) > .ring { rx: 34px; ry: 10px; }
${S} .w:not(.act-walk, .act-carry, .act-sail, .act-camp):has(> .np-pal:is([data-park="out"], [data-park="set"])) > .ring { cx: -14px; cy: 4px; rx: 34px; ry: 13px; }
/* tempo kroku tragarzy (gait) jak u zwykłego chodu: rośnie z powiększeniem postaci na oddalonej mapie */
${S} .w:is(.act-walk, .act-carry) .np-pal { --np-tm: var(--np-fb, 1); }
/* kontrskala przy pracy (rig.css robi to samo z .np-rig): całość wraca do zwykłej wielkości wokół stóp postaci,
   a robotnik w środku nie dostaje jej drugi raz */
${S} ${CONTACT} .np-pal { transform: scale(calc(1 / var(--np-fb, 1))); }
${S} .w .np-pal .np-rig.np-pal-work { transform: none; }
${S} .np-pal .np-pal-d { --pal-d: var(--np-d, 0s); }
${S} .np-pal .np-pal-bear { --np-d: calc(var(--pal-d, 0s) - var(--np-t, .4s) * var(--pal-ph, 0)); }
${S} .np-pal .np-pal-ndl-n { transform-origin: 0 ${NEEDLE}px; }
${S} .np-pal .np-pal-ndl-f { transform-origin: ${FAR[0]}px ${NEEDLE + FAR[1]}px; }
${S} .np-pal .np-pal-load { transform-origin: 0 ${NEEDLE}px; }
/* poduszka z drutami opada na szpulki (lower), w obozie i przy pracy stoi na nich */
${S} .np-pal .np-pal-body { transition: transform ${SINK}s cubic-bezier(.42,0,.58,1); }
${S} ${DOWN} .np-pal-body { transform: translateY(${BODY_DROP}px); }
${S} .np-pal .np-pal-spools { opacity: 0; transition: opacity .35s; }
${S} ${DOWN} .np-pal-spools { opacity: 1; }
${S} .np-pal .np-pal-sr { opacity: 0; }
${S} ${DOWN} .np-pal-sr { opacity: 1; }
${S} ${DOWN} .np-pal-sg { opacity: .55; }
/* rejs: bez palankinu */
${S} .np-pal .np-pal-sail { display: none; }
${S} .w.act-sail .np-pal .np-pal-sail { display: inline; }
${S} .w.act-sail .np-pal :is(.np-pal-all, .np-pal-crew) { display: none; }
/* ekipa i odstawiony palankin */
${S} .np-pal .np-pal-crew, ${S} .np-pal .np-pal-ndx, ${S} .np-pal .np-pal-work { display: none; }
${S} ${PARKED} .np-pal-crew, ${S} ${PARKED} .np-pal-ndx { display: inline; }
${S} ${WORK} .np-pal-work { display: inline; }
${S} ${PARKED} :is(.np-pal-at0, .np-pal-at1, .np-pal-rider, .np-pal-ndl, .np-pal-par) { display: none; }
${S} ${PARKED} .np-pal-body { transition: none; }
${S} ${PARKED} .np-pal-all { transform: translate(var(--pk-x), var(--pk-y)) scale(${PAL}); }
${S} ${PARKED} .np-pal-at2 { transform: translate(${px(REST.c2)}) scale(${UNB}); }
${S} ${PARKED} .np-pal-at3 { transform: translate(${px(REST.c3)}) scale(${UNB}); }
${S} ${PARKED} .np-pal-bossat { transform: translate(var(--pb-x), var(--pb-y)) scale(${BOSS_K}); }
${S} ${PARKED} .np-pal-aideat { transform: translate(var(--pa-x), var(--pa-y)); }
${S} ${PALACE} .np-pal-bossat { transform: translate(0px, 0px) scale(${BOSS_K}); }
/* przy Fotelu Klienta dostojnik unosi kartę wyboru w tej samej dłoni: różdżka przecinałaby mu twarz, więc ją chowa */
${S} ${PALACE} .np-pal-wand { display: none; }
${S} ${PALACE} .np-pal-aideat { transform: translate(${px([AIDE_OFF[0] - 0.4, AIDE_OFF[1]])}); }
/* Wydajność: display:none w SVG nie zatrzymuje animacji CSS (Chrome liczy je dalej co klatkę), więc wszystko, co
   palankin chowa, dostaje też animation:none: liberia bez peleryny i flagi, rejs poza rejsem (cała lalka rich), ekipa
   i robotnik poza postojem, niesiony palankin przy postoju. Warunki to dopełnienia PARKED i WORK wyżej. */
${S} .np-pal :is(.np-flagH, .np-livery .np-cape, .np-livery .np-capeS):is(g, #np-off), ${S} .np-pal :is(.np-flagH, .np-livery .np-cape, .np-livery .np-capeS) :is(*, #np-off),
${S} .w:not(.act-sail) .np-pal .np-pal-sail :is(*, #np-off), ${S} .w.act-sail .np-pal :is(.np-pal-all, .np-pal-crew) :is(*, #np-off),
${S} .w:is(.act-walk, .act-carry, .act-sail, .act-camp) .np-pal:not([data-park="leave"]) .np-pal-crew :is(*, #np-off),
${S} .np-pal:not([data-park="out"], [data-park="set"], [data-park="leave"]) .np-pal-crew :is(*, #np-off),
${S} .w.act-palace .np-pal:not([data-park="leave"]) .np-pal-work :is(*, #np-off), ${S} ${LEAVE}[data-at="palace"] .np-pal-work :is(*, #np-off),
${S} ${PARKED} :is(.np-pal-at0, .np-pal-at1, .np-pal-rider, .np-pal-ndl, .np-pal-par) :is(*, #np-off) { animation: none; }
/* obóz: palankin na szpulkach w środku, dostojnik śpi na poduszce; parasol wpięty dalej, druty leżą */
${S} .np-pal .zzz { display: none; }
${S} ${CAMP} .zzz { display: inline; }
${S} body.frozen .np-pal, ${S} body.frozen .np-pal * { animation-play-state: paused !important; }
/* podgląd (dev/rig.html): klip z sync dostaje opóźnienie klatki także w lalkach palankinu (poza .np-rig) */
${S} .w.dev-sync .np-pal g { animation-delay: var(--np-d) !important; }
${S} .w.np-off .np-pal :is(g, #np-off) { animation-play-state: paused; }
@media (prefers-reduced-motion: no-preference) {
  ${S} .w:is(.act-walk, .act-carry) .np-pal:not([data-park="leave"]) .np-pal-ndl-n { animation: np-pal-ndl var(--pal-t, .4s) linear var(--pal-d, 0s) infinite; }
  ${S} .w:is(.act-walk, .act-carry) .np-pal:not([data-park="leave"]) .np-pal-ndl-f { animation: np-pal-ndl var(--pal-t, .4s) linear var(--pal-d, 0s) infinite; }
  ${S} .w:is(.act-walk, .act-carry) .np-pal:not([data-park="leave"]) .np-pal-load { animation: np-pal-load var(--pal-t, .4s) linear var(--pal-d, 0s) infinite; }
  ${S} .w .np-pal { transition: transform .35s ease; }
  /* przy pracy: opuszczony palankin gaśnie pod koniec lower, odstawiony z ekipą pojawia się obok; odjazd odwrotnie */
  ${S} body:not(.frozen) .w:not(.act-camp) .np-pal[data-park="lower"] .np-pal-all { animation: np-pal-sink ${LOWER}s linear both; }
  ${S} body:not(.frozen) ${PARKED.replace(`, ${LEAVE})`, ')')} :is(.np-pal-all, .np-pal-crew) { animation: np-pal-in .5s ease-out both; }
  ${S} body:not(.frozen) ${LEAVE} :is(.np-pal-all, .np-pal-crew) { animation: np-pal-out ${FADE_OUT}s ease-in both; }
  ${S} body:not(.frozen) ${MOVE} .np-pal[data-park="back"] .np-pal-all { animation: np-pal-in ${BACK}s ease-out both; }
}
@keyframes np-pal-sink { 0%, ${Math.round((SINK / LOWER) * 100)}% { opacity: 1; } 100% { opacity: 0; } }
@keyframes np-pal-in { from { opacity: 0; } }
@keyframes np-pal-out { to { opacity: 0; } }
`;
  if (typeof document !== 'undefined' && !document.getElementById('np-pal-css')) {
    const st = document.createElement('style');
    st.id = 'np-pal-css';
    st.textContent = css;
    document.head.append(st);
  }

  // ---------- etap postoju (data-park) ----------
  // Silnik nie mówi, jak długo postać stoi, a rysuje ją raz, więc etap liczymy tu: obserwator klasy .w reaguje w tej
  // samej klatce na zmianę czynności i na przerysowanie postaci (childList gubi atrybut), zegar co 250 ms pilnuje etapów,
  // a ich końce wyznacza setTimeout co do chwili. Na podglądzie (dev/) etap jest w znacznikach: ?park=hold|lower|out|set|
  // leave|back (domyślnie set), ?at=palace podaje czynność postoju dla leave.
  const IS_MAP = typeof location !== 'undefined' && !/\/dev\//.test(location.pathname);
  const DEV = typeof location !== 'undefined' && !IS_MAP;
  const DEV_Q = DEV ? new URLSearchParams(location.search) : null;
  const DEV_PARK = DEV ? DEV_Q.get('park') || 'set' : '';
  const DEV_AT = DEV ? DEV_Q.get('at') || '' : '';
  const MOVING = /\bact-(walk|carry|sail)\b/;
  const ACT = /\bact-([\w-]+)/;
  const since = new WeakMap();
  const left = new WeakMap();
  const last = new WeakMap();
  const timer = new WeakMap();
  const RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function tick(w, now = performance.now()) {
    const el = w?.querySelector?.(':scope > .np-pal');
    if (!el) return;
    const cls = w.getAttribute('class') || '';
    let st = '';
    let wake = 0;
    if (MOVING.test(cls)) {
      since.delete(w);
      const was = last.get(w);
      if ((was === 'set' || was === 'out') && el.getAttribute('data-at') !== 'camp' && !RM.matches) left.set(w, now);
      const dt = left.has(w) ? now - left.get(w) : Infinity;
      if (dt < FADE_OUT * 1000) [st, wake] = ['leave', FADE_OUT * 1000 - dt];
      else if (dt < (FADE_OUT + BACK) * 1000) [st, wake] = ['back', (FADE_OUT + BACK) * 1000 - dt];
      else left.delete(w);
    } else {
      left.delete(w);
      if (!since.has(w)) since.set(w, now);
      const dt = (now - since.get(w)) / 1000;
      const at = (ACT.exec(cls) || [])[1] || '';
      if (el.getAttribute('data-at') !== at) el.setAttribute('data-at', at);
      const camp = at === 'camp';
      const t1 = HOLD;
      const t2 = HOLD + LOWER;
      const t3 = t2 + (camp ? 0 : OUT);
      if (RM.matches) st = 'set';
      else if (dt < t1) [st, wake] = ['hold', t1 - dt];
      else if (dt < t2) [st, wake] = ['lower', t2 - dt];
      else if (dt < t3) [st, wake] = ['out', t3 - dt];
      else st = 'set';
      wake *= 1000;
    }
    last.set(w, st);
    clearTimeout(timer.get(w));
    if (wake > 0) timer.set(w, setTimeout(() => tick(w), wake + 5));
    if ((el.getAttribute('data-park') || '') === st) return;
    if (st) el.setAttribute('data-park', st);
    else el.removeAttribute('data-park');
  }
  if (IS_MAP && typeof MutationObserver !== 'undefined') {
    const seen = new WeakSet();
    const mo = new MutationObserver((rs) => {
      const now = performance.now();
      for (const r of rs) tick(r.target, now);
    });
    setInterval(() => {
      const now = performance.now();
      for (const el of document.querySelectorAll('.w > .np-pal')) {
        const w = el.parentNode;
        if (!seen.has(w)) {
          seen.add(w);
          mo.observe(w, { attributes: true, attributeFilter: ['class'], childList: true });
        }
        tick(w, now);
      }
    }, 250);
  }

  R.palanquin = palanquin;
  R.PAL = { PAL, BK, NEEDLE, NR, NX, FAR, CY, CRX, CRY, SEAT, SPOOL_Y, DROP, BODY_DROP, LOAD_DY, RIDER_X, RIDER_K, BEARERS, PARK, PARKS, BOSS_OFF, BOSS_K, AIDE_OFF, AIDE_A, AIDE_TILT, REST, HOLD, LOWER, OUT, SINK, FADE_OUT, BACK, tick, parasol };
})();
