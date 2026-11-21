'use strict';
// Ateny: statki — trirema ateńska z lnianym żaglem w kratę gajtaw, łodzie gońców (ta sama łódź przy pomoście i w rejsie
// z postacią) i wiosło łodzi jako narzędzie postaci. Wczytuje się po art.js i monument.js; czego ten plik nie podmienia,
// to zostaje z Antyku. Biblia stylu: .ai/ateny/BIBLIA.md §4 (statki), §9.3 (API), §9.4 (przedrostek definicji at-sh-).
//
// API dla innych plików Aten (i dla modułów Antyku, które wołają te same nazwy):
//   A.atSail(I, { xm, yc, top, bot, half, brail = 0, emblem = null, ink = '#3a2d24', yard = true, leadTo = null })
//     Lniany żagiel na rei w płaszczyźnie x = xm (od strony dziobu, czyli od +x, widać jego przód z kółkami).
//     I(gx, gy, z) to rzut na ekran: A.iso w porcie, K.I na budowie. yc ± half — szerokość wzdłuż y (w polach),
//     top — wysokość rei, bot — stopa postawionego żagla (px). brail: 0 postawiony, 0.35 dolna trzecia podciągnięta
//     w fałdy (port), 1 zwinięty pod reją. emblem: kolor sowy (kolor drużyny na budowie, sepia w porcie) albo null;
//     sowa w innym kolorze niż ink dostaje obrys w ink (sepia), żeby kremowa i żółta drużyna nie znikały na lnie.
//     yard: false — bez rei (rysuje ją wołający). leadTo: [gx, gy, z] — dokąd biegną gajtawy przez reję (rufa).
//   A.trireme(xs, xe, yc, zk, zg, p = 1, sail = null, opts = {})
//     Trirema od rufy (xs) do dziobu z taranem (xe), oś na y = yc; zk — linia wody (w porcie poziom morza) albo dno
//     kadłuba na lądzie, zg — pokład. Sygnatura jak w Antyku. Kolor `sail` ze starego wywołania (harbor.js Antyku)
//     traktujemy jak godło w sepii: port jest neutralny. Pokład kończy znacznik `<path d="M0,0" fill="#b88a55"/>`:
//     moduły Antyku wstawiają ładunek przez replace('fill="#b88a55"/>', …) i trafia on na pokład przed maszt i burtę.
//     opts:
//       emblem — kolor sowy na żaglu (bez klucza: sepia, null: bez sowy); brail (domyślnie 0.35, jak w porcie);
//       cargo  — napis SVG albo funkcja (G) => napis: ładunek na pokładzie, rysowany zaraz po pokładzie, przed masztem,
//                żaglem i bliską burtą (wysokie rzeczy stawiaj za masztem, t < 0.45); G = A.atTriremeGeo(…);
//       cargoFore — to samo, ale rysowane po żaglu (rzeczy na pokładzie przed masztem, t > 0.5);
//       oars   — 'up' (domyślnie: wiosła lekko uniesione nad wodą), 'water' (pióra w wodzie), 'none';
//       far    — true: wiosła także po dalszej burcie (domyślnie nie: w porcie dalsza burta stoi przy molo);
//       flag   — kolor drużyny: A.flag na topie masztu i na stylis (domyślnie neutralny lniany proporczyk);
//       akateion — true: mały przedni maszt ze zwiniętym żaglem (domyślnie bez: z daleka myli się z dźwigiem);
//       water  — false: bez linii wody (okręt na lądzie); sail — false: sama reja, bez płótna;
//       I      — rzut (domyślnie A.iso, współrzędne bezwzględne).
//     Etapy p (budowa, rysunek bez „duchów”): 0.15 poszycie, 0.3 pokład, 0.5 wysięgnik i zasłony, 0.6 wiosła,
//     0.7 policzki i oko, 0.72 taran, stewa i wiosła sterowe, 0.8 maszt, olinowanie i aphlaston, 0.86 żagiel, 0.93 flagi.
//   A.atTriremeGeo(xs, xe, yc, zk, zg, I = A.iso) → G: geometria kadłuba do ładunku, trapów i cum:
//     G.X(t) — x w ułamku długości t (0 rufa, 1 dziób); G.wK(t) — połowa szerokości pokładu (w środku 0.4 pola);
//     G.wO(t) — połowa szerokości z wysięgnikiem wioseł (w środku 0.5, jak obrys Antyku); G.zD(t) — wysokość pokładu;
//     G.S(t, k, z = zg) — punkt na ekranie na pokładzie (k: −1 dalsza krawędź pokładu, 1 bliższa); G.xm — maszt;
//     G.L, G.h (wysokość burty), G.sc (skala: 1 przy długości 5.8 pola).
//   A.atShipParts — części tej triremy do rysunków budowy (te same w porcie i na pochylni), każda (I, {…}) → napis SVG:
//     ram(I, { x, yc, zw, h, sc }) — taran z trzema płetwami (x — stopa dziobnicy, zw — linia wody);
//     proembolion(I, { x, yc, z, h, sc }); stem(I, { x, yc, z, h, sc }) — stewa dziobowa nad pokładem (z — pokład);
//     aphlaston(I, { x, yc, z, h, sc }) — stewa rufowa z wachlarzem listew (x — koniec rufy, z — pokład na rufie);
//     eye(I, { at, toward, k }) — oko w płaszczyźnie burty; steer(I, { top, piv, tip, sc }) — wiosło sterowe.
//     Punkty to [x, y, z] w polach i px; h — wysokość burty (px), sc — skala długości.
//   A.boatBack(color), A.boatFront(color) — łódź gońca: tył (daleka burta od środka, fala .ripple) i przednia burta
//     z pasem w kolorze `color` (drużyna w rejsie, wyblakła farba przy pomoście). Wymiary jak w Antyku: burta
//     (−20, −7)…(20, −7), dno (−10, 5.5)…(8, 5.5), fala rx 25, ry 5.5. Wiosło w A.boatFront ma postać
//     <g transform="translate(5,-6)"><g class="oar"><path …/></g></g> (bez <g> w środku), żeby wycinało je wyrażenie
//     /<g transform="translate\(5,-6\)"><g class="oar">[\s\S]*?<\/g><\/g>/ z boats.js i figure.render.
//   A.atOar(len = 1) — wiosło jako narzędzie postaci w łodzi (układ ramienia sk7: dłoń w (0, 11.2), wisi od dłoni).
//     Uchwyt jest w dłoni; przy rowArm −60…−96° drzewce przecina burtę łodzi (przy dulce w x ≈ 7), a pióro jest w wodzie
//     pod dnem. Dłoń-mitenkę dokłada figure.tool (art.js).
(() => {
  const A = window.Art;
  const { n1 } = A;
  const SEPIA = '#3a2d24';
  // Barwy (biblia §1.3): smoła kadłuba, miltos policzków, marmur oka, brąz taranu, drewno, skóra zasłon, len żagla.
  const C = {
    pitch: '#2b2622', pitchHi: '#4a423a', pitchLt: '#6d6458', pitchSh: '#1a1714',
    miltos: '#9c3a24', marble: '#efe8da', iris: '#2f4f74',
    bronze: '#c99a45', bronzeD: '#7a5420', bronzeL: '#ecc77d',
    wood: '#8b5a2b', woodD: '#6b4421', woodL: '#a87a48', oar: '#7a5a36', oarD: '#4f3a24',
    leather: '#5c4330', rope: '#4f3f2a', deck: '#977d5c',
    linen: '#ece3cc', linenSh: '#cdbf9f', seam: '#b9a986', brail: '#6b5a42', ring: '#8a7454', bolt: '#7a6448',
    ochre: '#c8963c', red: '#9b3a26', blue: '#2f4f74',
  };
  const LINEN_CUT = '#e6dcc3'; // tło wycięć sowy na płótnie (oczy, dziób, pióra)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const f3 = (v) => Math.round(v * 1000) / 1000;
  const P2 = (q) => `${n1(q[0])},${n1(q[1])}`;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const poly = (a, fill, extra = '') => `<polygon points="${a.map(P2).join(' ')}" fill="${fill}"${extra}/>`;
  const ML = (a) => `M${a.map(P2).join('L')}`;
  const path = (d, attrs) => (d ? `<path d="${d}" ${attrs}/>` : '');
  const line = (c, w, extra = '') => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}`;
  const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const isHex = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));
  // Mała elipsa jako fragment ścieżki (furty wioseł, kółka żagla): wiele naraz w jednej ścieżce.
  const ellD = (cx, cy, rx, ry, deg = 0) => {
    const a = (deg * Math.PI) / 180;
    const dx = rx * Math.cos(a);
    const dy = rx * Math.sin(a);
    return `M${n1(cx - dx)},${n1(cy - dy)}A${n1(rx)},${n1(ry)} ${n1(deg)} 1,0 ${n1(cx + dx)},${n1(cy + dy)}A${n1(rx)},${n1(ry)} ${n1(deg)} 1,0 ${n1(cx - dx)},${n1(cy - dy)}Z`;
  };
  // Pas wzdłuż łamanej na ekranie o szerokościach ws w punktach (stewy, drzewca, wiosła sterowe).
  function tube(pts, ws) {
    const L = [];
    const R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      L.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      R.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    return `M${L.map(P2).join('L')}L${R.reverse().map(P2).join('L')}Z`;
  }
  // Punkty krzywej Béziera trzeciego stopnia (na ekranie).
  const bez = (p0, p1, p2, p3, n = 8) => range(0, 1, n).map((u) => {
    const v = 1 - u;
    return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
  });

  // ---------- sowa ateńska ----------
  // Rysunek z biblii §8.6 (pole −10…10). Właściwy rysunek daje A.atOwl z monument.js; tu kopia na wypadek, gdyby go
  // jeszcze nie było (ta sama treść, te same opcje: edge — obrys sepii, w — jego grubość w jednostkach sowy).
  const OWL_BODY = 'M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z';
  const OWL_HEAD = 'M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z';
  function owlCopy(ink, cut, { edge = null, w = 0.55 } = {}) {
    const E = edge === true ? SEPIA : edge;
    const dark = E || ink;
    return (E ? `<path d="${OWL_BODY} ${OWL_HEAD}" fill="${E}" stroke="${E}" stroke-width="${w * 2}" stroke-linejoin="round"/>` : '')
      + `<path d="${OWL_BODY}" fill="${ink}"/><path d="${OWL_HEAD}" fill="${ink}"/>`
      + `<circle cx="-.25" cy="-4.5" r="1.2" fill="${cut}"/><circle cx="2.25" cy="-4.5" r="1.2" fill="${cut}"/>`
      + `<circle cx="-.1" cy="-4.5" r=".5" fill="${dark}"/><circle cx="2.4" cy="-4.5" r=".5" fill="${dark}"/>`
      + `<path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="${cut}"/>`
      + `<path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="${cut}" stroke-width=".65" stroke-linecap="round"/>`
      + `<path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="${cut}" stroke-width=".45" stroke-linecap="round" opacity=".8"/>`
      + `<path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="${dark}" stroke-width=".8" stroke-linecap="round"/>`;
  }
  const owl = (ink, cut, o) => (typeof A.atOwl === 'function' ? A.atOwl(ink, cut, o) : owlCopy(ink, cut, o));
  // Macierz rysunku na płaszczyźnie x = const (żagiel): lokalne x wzdłuż −y (w prawo ekranu), lokalne y w dół (−z).
  // Pole ma 39.2 px wysokości na jednostkę długości, więc proporcje rysunku na płótnie zostają prawdziwe.
  function planeX(I, x, y, z, k) {
    const O = I(x, y, z);
    const ex = sub(I(x, y - 1, z), O);
    const ez = sub(I(x, y, z + 1), O);
    return `matrix(${f3((ex[0] / 39.2) * k)},${f3((ex[1] / 39.2) * k)},${f3(-ez[0] * k)},${f3(-ez[1] * k)},${n1(O[0])},${n1(O[1])})`;
  }

  // ---------- żagiel ----------
  function atSail(I, { xm, yc, top, bot, half, brail = 0, emblem = null, ink = SEPIA, yard = true, leadTo = null } = {}) {
    const b = clamp(Number(brail) || 0, 0, 1);
    const H = Math.max(4, top - bot);
    const furled = b > 0.98;
    // Stopa żagla: podciągnięta gajtawami; zwinięty żagiel to wałek pod reją.
    const zf = furled ? top - clamp(H * 0.14, 2.2, 4.8) : bot + b * H;
    const S = (v, z) => I(xm, yc - v * half, z);
    // Gajtawy pionowo co ok. 0.17 pola (biblia §4.1), poziome szwy co 5.5 px.
    const n = Math.max(3, Math.round((2 * half) / 0.17));
    const vs = Array.from({ length: n }, (_, j) => -1 + ((j + 0.5) * 2) / n);
    const sag = furled ? 1.25 : b > 0.02 ? 1.6 + b * 1.5 : 0.45;
    const feet = [1, ...vs.slice().reverse(), -1];
    const footFrom = (dz, sg) => feet.slice(1).map((v, i) => ` Q${P2(S((feet[i] + v) / 2, zf + dz - 2 * sg))} ${P2(S(v, zf + dz))}`).join('');
    let s = '';
    // Gajtawy biegną przez reję do rufy (za płótnem).
    if (leadTo) {
      const T = I(leadTo[0], leadTo[1], leadTo[2]);
      s += path(vs.map((v) => `M${P2(S(v, top + 1))}L${P2(T)}`).join(''), line(C.brail, 0.3, ' opacity=".35"'));
    }
    // Płótno z liką (obszycie liną) po brzegach.
    s += `<path d="M${P2(S(-1, top))}L${P2(S(1, top))}L${P2(S(1, zf))}${footFrom(0, sag)}Z" fill="url(#at-sh-sail)" stroke="${C.bolt}" stroke-width=".55" stroke-linejoin="round"/>`;
    if (!furled) {
      // Płótno wisi w miękkich pionowych fałdach (bez wiatru w porcie): cień i blask obok siebie.
      const folds = [-0.68, -0.22, 0.24, 0.66];
      s += path(folds.map((v) => `M${P2(S(v, top - 1.4))}L${P2(S(v, zf + sag * 0.6))}`).join(''), line('rgba(118,96,62,.14)', 2.6));
      s += path(folds.map((v) => `M${P2(S(v + 0.09, top - 1.4))}L${P2(S(v + 0.09, zf + sag * 0.6))}`).join(''), line('rgba(255,252,238,.2)', 1.4));
      // Fałdy podciągniętej dolnej części (port): płótno zebrane nad stopą.
      if (b > 0.02) s += path(`M${P2(S(1, zf + 1.4))}${footFrom(1.4, sag * 0.55)}M${P2(S(1, zf + 2.9))}${footFrom(2.9, sag * 0.25)}`, line('rgba(122,100,66,.45)', 0.45));
      // Poziome szwy pasów płótna.
      const step = 5.5;
      const zs = [];
      for (let z = top - step; z > zf + 1.6; z -= step) zs.push(z);
      s += path(zs.map((z) => `M${P2(S(-1, z))}L${P2(S(1, z))}`).join(''), line(C.seam, 0.42, ' opacity=".9"'));
      // Godło: sowa (biblia §4.1) — ok. 0.45 wysokości żagla, środek nieco nad połową widocznego płótna.
      if (emblem) {
        const zc = zf + (top - zf) * 0.53;
        const oh = Math.min(0.45 * H, 0.8 * (top - zf));
        const edge = String(emblem).toLowerCase() === String(ink).toLowerCase() ? null : ink;
        s += `<g transform="${planeX(I, xm, yc, zc, oh / 15.3)}"><g transform="translate(.95,-.25)">${owl(emblem, LINEN_CUT, { edge })}</g></g>`;
      }
      // Gajtawy przez kółka na przedniej stronie płótna — krata jak na wazach.
      s += path(vs.map((v) => `M${P2(S(v, top + 0.6))}L${P2(S(v, zf))}`).join(''), line(C.brail, 0.42));
      let rings = '';
      for (const v of vs) for (const z of zs) { const q = S(v, z); rings += ellD(q[0], q[1], 0.62, 0.62); }
      s += path(rings, `fill="rgba(138,116,84,.35)" stroke="${C.ring}" stroke-width=".32"`);
    } else {
      // Zwinięty żagiel: wałek płótna pod reją, opasany gajtawami.
      const hz = top - zf;
      s += path(`M${P2(S(1, zf + hz * 0.38))}${footFrom(hz * 0.38, sag * 0.6)}M${P2(S(1, zf + hz * 0.7))}${footFrom(hz * 0.7, sag * 0.3)}`, line('rgba(110,90,58,.55)', 0.4));
      s += path(vs.map((v) => `M${P2(S(v, top + 0.5))}L${P2(S(v, zf))}`).join(''), line(C.brail, 0.4));
    }
    if (yard) s += yardSvg(S, top);
    return s;
  }

  // Reja: drzewce grubsze w środku, dwie połówki związane liną (jak na wazach), jaśniejszy wierzch od słońca.
  function yardSvg(S, top, ext = 1.1) {
    const up = [];
    const dn = [];
    for (const v of range(-ext, ext, 8)) {
      const th = 1 - (v / ext) ** 2;
      up.push(S(v, top + 0.45 + 0.85 * th));
      dn.push(S(v, top - 0.5 - 0.45 * th));
    }
    return poly([...up, ...dn.reverse()], C.woodD, ' stroke="#3f2810" stroke-width=".35" stroke-linejoin="round"')
      + path(ML(up), line('#a77a48', 0.45, ' opacity=".9"'))
      + path([-0.07, 0.07].map((v) => `M${P2(S(v, top - 1))}L${P2(S(v, top + 1.4))}`).join(''), line('#3a2614', 0.55));
  }

  // ---------- trirema ----------
  // Geometria kadłuba (biblia §4.2): t od rufy (0) do dziobu (1). Obrys zewnętrzny (wysięgnik wioseł) w środku jak
  // w Antyku (pół szerokości 0.5 pola — na tym obrysie Antyk kładzie trap, cumy i ładunek), zwężony do stewy na dziobie
  // i do rufy. Przekrój burty od góry (jak w rekonstrukcji „Olympias”): krawędź pokładu, zasłony ze skóry do wysięgnika,
  // wysięgnik wystający za burtę (wąska półka i jej lico), pod nim poszycie z dwoma rzędami furt, linia wody.
  function geo(xs, xe, yc, zk, zg, I = A.iso) {
    const L = xe - xs;
    const h = Math.max(6, zg - zk);
    const X = (t) => xs + t * L;
    const wG = (t) => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.999, t * 0.96 + 0.02)), 0.55);
    const wD = (t) => wG(t) * (1 - 0.82 * smooth(0.9, 1, t)) * (1 - 0.45 * (1 - smooth(0, 0.08, t)));
    // Wysięgnik wioseł (pareksejresja) biegnie środkiem długości; na końcach burta dochodzi do pokładu.
    const oF = (t) => smooth(0.1, 0.19, t) * (1 - smooth(0.81, 0.9, t));
    const wH = (t) => wD(t) * (1 - 0.2 * oF(t)); // burta i krawędź pokładu (wysięgnik wystaje o resztę do wD)
    const wW = (t) => wH(t) * 0.84;
    // Wznios pokładu: rufa wysoko (przechodzi w aphlaston), dziób lekko.
    const zD = (t) => zg + 0.55 * h * Math.max(0, (0.12 - t) / 0.12) ** 2 + 0.18 * h * Math.max(0, (t - 0.9) / 0.1) ** 2;
    // Rufa wisi nad wodą: najniższa linia kadłuba podnosi się przy samej rufie.
    const zLow = (t) => zk + 0.42 * h * Math.max(0, (0.06 - t) / 0.06) ** 2;
    const zS = (t) => lerp(zD(t), zg - 0.2 * h, oF(t)); // dół zasłon = wierzch wysięgnika
    const zO = (t) => lerp(zD(t), zg - 0.36 * h, oF(t)); // dół lica wysięgnika = góra poszycia pod nim
    const wAt = (t, z) => lerp(wW(t), wH(t), clamp((z - zLow(t)) / Math.max(0.1, zO(t) - zLow(t)), 0, 1));
    const S = (t, k = 0, z = zg) => I(X(t), yc + k * wH(t), z);
    const W = (t, w, z) => I(X(t), yc + w, z);
    return { L, h, sc: L / 5.8, X, wD, wH, wK: wH, wO: wD, wW, oF, zD, zLow, zS, zO, wAt, S, W, I, xs, xe, yc, zk, zg, xm: xs + 0.48 * L };
  }

  // ---------- części okrętu (te same rysunki w porcie i na budowie: A.atShipParts) ----------
  // Każda bierze rzut I i punkty świata [x, y, z] (pola i px). sc — skala długości (1 przy kadłubie 5.8 pola),
  // h — wysokość burty od linii wody (albo dna) do pokładu w px (do wielkości części liczy się najwyżej 20·sc, więc
  // wysoka burta na pochylni nie robi z nich olbrzymów); grubości kresek rosną jak √sc.
  const PARTS = {
    // Wiosło sterowe: top — górny koniec przy rumplu, piv — dulka na rufie, tip — koniec pióra.
    steer(I, { top, piv, tip, sc = 1 }) {
      const sw = Math.sqrt(sc);
      const T0 = I(...top);
      const Pv = I(...piv);
      const Tp = I(...tip);
      const bA = mix(Pv, Tp, 0.42);
      const dir = unit(sub(Tp, bA));
      const nr = [-dir[1], dir[0]];
      const bB = mix(bA, Tp, 0.32);
      const off = (q, k) => [q[0] + nr[0] * k * sw, q[1] + nr[1] * k * sw];
      return path(`M${P2(T0)}L${P2(bA)}`, line('#4f3218', 1.9 * sw))
        + poly([off(bA, 0.7), off(bB, 2.1), off(Tp, 1.5), off(Tp, -1.5), off(bB, -2.1), off(bA, -0.7)], '#5f3d1e', ' stroke="#33200f" stroke-width=".4" stroke-linejoin="round"')
        + path(`M${P2(off(bA, 0.25))}L${P2(off(Tp, 0.25))}`, line('#8a6038', 0.4, ' opacity=".7"'));
    },
    // Stewa dziobowa nad pokładem, zakończona brązową gałką: x — przód kadłuba, z — pokład przy dziobie.
    stem(I, { x, yc, z, h: h0, sc = 1 }) {
      const sw = Math.sqrt(sc);
      const h = Math.min(h0, 20 * sc);
      const q = bez(I(x + 0.005, yc, z - 1.5), I(x + 0.04 * sc, yc, z + 0.2 * h), I(x + 0.02 * sc, yc, z + 0.5 * h), I(x - 0.11 * sc, yc, z + 0.58 * h), 8);
      const knob = q[q.length - 1];
      return path(tube(q, q.map((_, i) => (2.6 - i * 0.14) * sw)), `fill="${C.pitch}" stroke="#120f0d" stroke-width=".3"`)
        + path(ML(q.slice(1, 7).map((v) => [v[0] + 0.5, v[1]])), line(C.pitchLt, 0.45, ' opacity=".8"'))
        + `<circle cx="${n1(knob[0])}" cy="${n1(knob[1])}" r="${n1(sw)}" fill="${C.bronze}" stroke="${C.bronzeD}" stroke-width=".3"/>`;
    },
    // Proembolion: mały brązowy dziób nad taranem; z — środek jego wysokości.
    proembolion(I, { x, yc, z, h: h0, sc = 1 }) {
      const h = Math.min(h0, 20 * sc);
      const xb = x - 0.03 * sc;
      const xt = x + 0.15 * sc;
      const wb = 0.035 * sc;
      const zb = z - 0.1 * h;
      const zt = z + 0.1 * h;
      const Bnt = I(xb, yc + wb, zt);
      const Tt = I(xt, yc, z + 0.036 * h);
      return poly([Bnt, Tt, I(xt, yc, z - 0.036 * h), I(xb, yc + wb, zb)], 'url(#at-sh-brz)', ' stroke="#5e3f14" stroke-width=".4" stroke-linejoin="round"')
        + poly([I(xb, yc - wb, zt), Bnt, Tt], '#b38d4a', ' stroke="#6e4c1c" stroke-width=".3" stroke-linejoin="round"');
    },
    // Taran (embolon) na linii wody: klin z brązu zwężony ku przodowi, z przodu trzy poziome płetwy jak trójząb
    // (taran z Athlit), kołnierz tam, gdzie obejmuje dziobnicę. x — stopa dziobnicy, zw — linia wody.
    ram(I, { x, yc, zw, h: h0, sc = 1 }) {
      const sw = Math.sqrt(sc);
      const h = Math.min(h0, 20 * sc);
      const xb = x - 0.05 * sc;
      const xt = x + 0.28 * sc;
      const wb = 0.06 * sc;
      const wt = 0.02 * sc;
      const zb0 = zw - 0.02 * h;
      const zb1 = zw + 0.26 * h;
      const blades = [zw + 0.18 * h, zw + 0.1 * h, zw + 0.02 * h];
      const notch = [zw + 0.14 * h, zw + 0.06 * h];
      const front = [[0, blades[0]], [-0.04, notch[0]], [0.01, blades[1]], [-0.04, notch[1]], [0, blades[2]]].map(([dx, z]) => I(xt + dx * sc, yc + wt, z));
      const Bnt = I(xb, yc + wb, zb1);
      let r = poly([Bnt, ...front, I(xb, yc + wb, zb0)], 'url(#at-sh-brz)', ' stroke="#4e3410" stroke-width=".4" stroke-linejoin="round"');
      r += poly([I(xb, yc - wb, zb1), Bnt, front[0], I(xt, yc - wt, blades[0])], '#b38d4a', ' stroke="#6e4c1c" stroke-width=".3" stroke-linejoin="round"');
      // Płetwy: poziome żebra od ostrza w tył, cień pod spodem i blask na wierzchu.
      const along = (u, z) => I(lerp(xt, xb, u), yc + lerp(wt, wb, u), z);
      r += path(blades.map((z) => `M${P2(along(0.02, z - 0.4))}L${P2(along(0.55, z - 0.4))}`).join(''), line('#4a3210', 0.7 * sw));
      r += path(blades.map((z) => `M${P2(along(0.04, z + 0.35))}L${P2(along(0.5, z + 0.35))}`).join(''), line(C.bronzeL, 0.4, ' opacity=".85"'));
      return r + path(`M${P2(along(0.9, zb0 + 0.3))}L${P2(along(0.9, zb1 - 0.3))}`, line('#4a3210', 0.8 * sw)) + path(`M${P2(along(0.86, zb0 + 0.6))}L${P2(along(0.86, zb1 - 0.6))}`, line(C.bronzeL, 0.35));
    },
    // Stewa rufowa wygięta nad pokład i aphlaston: wachlarz sześciu listew, wygiętych ku dziobowi, na zmianę w ochrze,
    // czerwieni i błękicie. x — koniec kadłuba na rufie, z — pokład na rufie.
    aphlaston(I, { x, yc, z, h: h0, sc = 1 }) {
      const sw = Math.sqrt(sc);
      const h = Math.min(h0, 20 * sc);
      const post = bez(I(x + 0.07 * sc, yc, z - 0.28 * h), I(x - 0.1 * sc, yc, z + 0.15 * h), I(x - 0.12 * sc, yc, z + 0.72 * h), I(x - 0.035 * sc, yc, z + 1.02 * h), 10);
      let r = path(tube(post, post.map((_, i) => (2.9 - i * 0.13) * sw)), `fill="${C.pitch}" stroke="#120f0d" stroke-width=".3"`);
      r += path(ML(post.slice(1, 9).map((q) => [q[0] + 0.6, q[1]])), line(C.pitchLt, 0.45, ' opacity=".8"'));
      const root = [x - 0.06 * sc, z + 0.86 * h];
      const fan = [[-24, 0.42], [-8, 0.5], [8, 0.55], [24, 0.55], [40, 0.5], [56, 0.42]];
      const cols = [C.ochre, C.red, C.blue, C.ochre, C.red, C.blue];
      const curves = fan.map(([deg, len]) => {
        const a = (deg * Math.PI) / 180;
        const l = len * h;
        const c1 = I(root[0] + (Math.sin(a - 0.2) * l * 0.55) / 39.2, yc, root[1] + Math.cos(a - 0.2) * l * 0.55);
        const P1 = I(root[0] + (Math.sin(a + 0.12) * l) / 39.2, yc, root[1] + Math.cos(a + 0.12) * l);
        return `M${P2(I(root[0], yc, root[1]))}Q${P2(c1)} ${P2(P1)}`;
      });
      r += path(curves.join(''), line('#24190f', 1.8 * sw));
      for (const col of [C.ochre, C.red, C.blue]) r += path(curves.filter((_, i) => cols[i] === col).join(''), line(col, 0.85 * sw));
      return r;
    },
    // Oko (ophthalmos): migdał z marmuru z błękitną tęczówką, w płaszczyźnie burty. at — środek, toward — punkt dalej
    // wzdłuż burty ku dziobowi (kierunek migdała), k — skala (1 przy kadłubie 5.8 pola).
    eye(I, { at, toward, k = 1 }) {
      const c = I(...at);
      const tg = unit(sub(I(...toward), c));
      return `<g transform="matrix(${f3(tg[0] * k)},${f3(tg[1] * k)},0,${f3(k)},${n1(c[0])},${n1(c[1])})"><path d="M-2.7,0 Q0,-1.75 2.7,0 Q0,1.75 -2.7,0 Z" fill="${C.marble}" stroke="${SEPIA}" stroke-width=".45"/><circle cx=".35" r=".95" fill="${C.iris}"/><circle cx=".4" r=".42" fill="#151210"/></g>`;
    },
  };

  function trireme(xs, xe, yc, zk, zg, p = 1, sail = null, opts = {}) {
    const o = opts || {};
    const G = geo(xs, xe, yc, zk, zg, o.I || A.iso);
    const { L, h, sc, X, wD, wH, wW, oF, zD, zLow, zS, zO, wAt, W, I } = G;
    const st = (t, str) => (p >= t ? str : '');
    const N = 32;
    const band = (ts, top, bot, fill, extra = '') => poly([...ts.map(top), ...ts.slice().reverse().map(bot)], fill, extra);
    const emblem = 'emblem' in o ? o.emblem : SEPIA; // stary `sail` (kolor drużyny Antyku) — w porcie zawsze sepia
    const brail = o.brail ?? 0.35;
    const oarMode = o.oars || 'up';
    const zTip = oarMode === 'water' ? zk - 2.5 : zk + 1.6;
    const sw = Math.sqrt(sc); // grubości kresek rosną wolniej niż długość
    let s = '';

    // ---------- za kadłubem: dalsze wiosło sterowe, epotis, wiosła dalszej burty ----------
    const steer = (side) => {
      const t = 0.07;
      return PARTS.steer(I, { sc, top: [X(t), G.yc + side * (wD(t) - 0.1), zD(t) + 0.3 * h], piv: [X(t), G.yc + side * (wD(t) + 0.02), zD(t) - 0.12 * h], tip: [X(t) - 0.32 * sc, G.yc + side * (wD(t) + 0.1 * sc), oarMode === 'water' ? zk - 3 : zk + 1] });
    };
    // Epotidy: belki-„uszy” po bokach dziobu, chronią wysięgnik przy taranowaniu.
    const epotis = (side) => {
      const t = 0.875;
      const z = zg - 0.06 * h;
      const a = W(t, side * wD(t) * 0.92, z);
      const b = W(t, side * (wD(t) + 0.17 * sc), z);
      let r = path(`M${P2(a)}L${P2(b)}`, `fill="none" stroke="${C.pitch}" stroke-width="${n1(2.6 * sw)}"`)
        + path(`M${P2([a[0], a[1] - 1.1 * sw])}L${P2([b[0], b[1] - 1.1 * sw])}`, line(C.pitchLt, 0.5));
      if (side > 0) r += path(ellD(b[0], b[1], 1.05 * sw, 1.35 * sw, -26.6), `fill="#8a6a46" stroke="${C.pitch}" stroke-width=".4"`);
      return r;
    };
    // Wiosła: trzy rzędy (tranici z wysięgnika, zygici i talamici z furt w burcie), 16 na burtę.
    const oarRows = [
      { ts: range(0.2, 0.775, 5), z: (t) => zS(t) + 0.3, w: (t) => wD(t) - 0.015, reach: 0.6 },
      { ts: range(0.245, 0.705, 4), z: () => zg - 0.53 * h, w: (t, z) => wAt(t, z), reach: 0.56 },
      { ts: range(0.285, 0.745, 4), z: () => zg - 0.72 * h, w: (t, z) => wAt(t, z), reach: 0.5 },
    ];
    const oars = (side) => {
      if (oarMode === 'none') return '';
      let shafts = '';
      let blades = '';
      for (const r of oarRows) {
        for (const t of r.ts) {
          const z = r.z(t);
          const w = r.w(t, z);
          const P0 = W(t, side * w, z);
          const P1 = I(X(t) - 0.13 * sc, G.yc + side * (w + r.reach * sc), zTip);
          const Pb = mix(P0, P1, 0.68);
          const d = unit(sub(P1, Pb));
          const nr = [-d[1], d[0]];
          const off = (q, k) => [q[0] + nr[0] * k * sw, q[1] + nr[1] * k * sw];
          shafts += `M${P2(P0)}L${P2(Pb)}`;
          blades += `M${P2(off(Pb, 0.42))}L${P2(off(P1, 0.95))}L${P2(mix(P1, [P1[0] + d[0], P1[1] + d[1]], 0.8))}L${P2(off(P1, -0.95))}L${P2(off(Pb, -0.42))}Z`;
        }
      }
      return path(shafts, line(C.oar, 0.95 * sw)) + path(blades, `fill="${C.oar}" stroke="${C.oarD}" stroke-width=".3" stroke-linejoin="round"`);
    };
    // Dalszy wysięgnik: wąska półka za krawędzią pokładu (widać ją tylko trochę, pokład jest wyżej).
    s += st(0.5, band(range(0.1, 0.9, 24), (t) => W(t, -wH(t), zS(t)), (t) => W(t, -wD(t), zS(t)), '#3f3127'));
    s += st(0.72, steer(-1)) + st(0.72, epotis(-1));
    if (o.far) s += st(0.9, oars(-1));

    // ---------- pokład ----------
    const tsD = range(0, 1, N);
    const deckFar = tsD.map((t) => W(t, -wH(t), zD(t)));
    const deckNear = tsD.map((t) => W(t, wH(t), zD(t)));
    let deck = poly([...deckFar, ...deckNear.slice().reverse()], C.deck, ' stroke="#4a3018" stroke-width=".5" stroke-linejoin="round"');
    // Deski wzdłuż kadłuba (szpary idą za krzywizną burt), co druga ciemniejsza, przesunięte styki.
    {
      const NB = 7;
      const at = (t, k) => W(t, k * wH(t), zD(t));
      const tl = range(0.02, 0.98, 24);
      let alt = '';
      let seam = '';
      let butt = '';
      for (let i = 0; i < NB; i++) {
        const k0 = -1 + (2 * i) / NB;
        const k1 = -1 + (2 * (i + 1)) / NB;
        if (i > 0) seam += ML(tl.map((t) => at(t, k0)));
        if (i % 2) alt += `${ML([...tl.map((t) => at(t, k0)), ...tl.slice().reverse().map((t) => at(t, k1))])}Z`;
        for (let t = 0.07 + 0.13 * ((i * 0.37) % 1); t < 0.95; t += 0.27) butt += `M${P2(at(t, k0))}L${P2(at(t, k1))}`;
      }
      deck += path(alt, 'fill="rgba(46,26,8,.1)"') + path(seam, line('rgba(60,38,18,.34)', 0.5)) + path(butt, line('rgba(60,38,18,.3)', 0.45));
    }
    // Malowane włókna desek (A.AT_TEX z art.js) na całym pokładzie, pod szparami i listwą.
    if (A.AT_TEX?.wood) deck += poly([...deckFar, ...deckNear.slice().reverse()], 'url(#at-tx-woodT)', ' opacity=".85"');
    // Dalsza krawędź pokładu z listwą.
    deck += path(ML(range(0.02, 0.98, 24).map((t) => W(t, -wH(t), zD(t)))), line('#6b4a2c', 0.7));
    // Luki w pokładzie (zejście do wioślarzy): ciemny otwór w jaśniejszej ramie.
    for (const [t0, t1] of [[0.575, 0.6], [0.295, 0.32]]) {
      const q = [W(t0, -0.16 * wH(t0), zg), W(t1, -0.16 * wH(t1), zg), W(t1, 0.16 * wH(t1), zg), W(t0, 0.16 * wH(t0), zg)];
      deck += poly(q, '#2a1d12', ' stroke="#b39470" stroke-width=".5" stroke-linejoin="round"');
    }
    // Pomost sternika na rufie (ikria), lekko podniesiony.
    {
      const ts = range(0.015, 0.12, 6);
      const top = (k) => (t) => W(t, k * wH(t) * 0.82, zD(t) + 1.4);
      deck += band(ts, top(-1), top(1), '#b39066', ' stroke="#5a3b1c" stroke-width=".4" stroke-linejoin="round"');
      deck += path(`M${P2(W(0.12, -wH(0.12) * 0.82, zD(0.12) + 1.4))}L${P2(W(0.12, wH(0.12) * 0.82, zD(0.12) + 1.4))}`, line('#5a3b1c', 0.6));
    }
    // Stopa masztu w pokładzie.
    {
      const m = I(G.xm, G.yc, zg);
      deck += `<path d="M${n1(m[0] - 3.4)},${n1(m[1])}L${n1(m[0])},${n1(m[1] - 1.7)}L${n1(m[0] + 3.4)},${n1(m[1])}L${n1(m[0])},${n1(m[1] + 1.7)}Z" fill="#7a5a3a" stroke="#4a3018" stroke-width=".4"/>`;
    }
    // Znacznik ładunku (zgodność z harbor.js Antyku): niewidoczny, wstawiony ładunek trafia tuż za nim.
    deck += '<path d="M0,0" fill="#b88a55"/>';
    if (o.cargo) deck += typeof o.cargo === 'function' ? o.cargo(G) : String(o.cargo);
    s += st(0.3, deck);

    // ---------- maszt, olinowanie, żagiel ----------
    const xm = G.xm;
    const zM = zg + 64 * sc;
    const zY = zM - 6 * sc;
    const sb = zg + 20 * sc;
    const half = (0.8 * (zY - sb)) / 39.2; // szerokość : wysokość ≈ 1.6 : 1 (biblia §4.1)
    {
      let r = '';
      // Za żaglem: achtersztag do rufy, brasy z noków rei do rufy, fał przy maszcie.
      const head = I(xm, yc, zM - 1.5);
      r += path(`M${P2(head)}L${P2(I(X(0.06), yc, zD(0.06) + 0.32 * h))}`
        + [-1, 1].map((k) => `M${P2(I(xm, yc + k * half * 1.06, zY))}L${P2(W(0.14, k * wH(0.14) * 0.9, zD(0.14) + 1))}`).join('')
        + `M${P2(I(xm, yc, zM - 0.5))}L${P2(I(xm - 0.12 * sc, yc, zg + 1))}`, line(C.rope, 0.55));
      // Maszt: drewno, cień z lewej, blask z prawej; na szczycie skrzynka bloku (karchesion).
      const mf = I(xm, yc, zg);
      const mh = I(xm, yc, zM);
      const a = 1.3 * sw;
      const bw = 0.8 * sw;
      r += poly([[mf[0] - a, mf[1]], [mh[0] - bw, mh[1]], [mh[0] + bw, mh[1]], [mf[0] + a, mf[1]]], C.woodD, ' stroke="#3f2810" stroke-width=".35"');
      r += path(`M${n1(mf[0] + a * 0.4)},${n1(mf[1] - 1)}L${n1(mh[0] + bw * 0.35)},${n1(mh[1] + 1)}`, line('#a0703f', 0.55 * sw, ' opacity=".85"'));
      r += `<rect x="${n1(mh[0] - 1.5 * sw)}" y="${n1(mh[1] - 0.6)}" width="${n1(3 * sw)}" height="${n1(3.4 * sw)}" fill="#4a2e14" stroke="#2a1a0c" stroke-width=".3"/>`;
      s += st(0.8, r);
      if (o.sail !== false) {
        s += st(0.86, atSail(I, { xm, yc, top: zY, bot: sb, half, brail, emblem, ink: SEPIA, leadTo: [X(0.1), yc, zD(0.1) + 0.2 * h] }));
      } else s += st(0.8, yardSvg((v, z) => I(xm, yc - v * half, z), zY));
      // Przed żaglem: topenanty z topu masztu na noki rei i sztag do dziobu.
      s += st(0.8, path([-1, 1].map((k) => `M${P2(I(xm, yc, zM - 0.6))}L${P2(I(xm, yc + k * half * 0.97, zY + 0.9))}`).join('')
        + `M${P2(I(xm, yc, zM - 2))}L${P2(I(X(0.985), yc, zD(1) + 0.42 * h))}`, line(C.rope, 0.55)));
    }
    if (o.cargoFore) s += st(0.3, typeof o.cargoFore === 'function' ? o.cargoFore(G) : String(o.cargoFore));

    // ---------- stylis na rufie (drzewce z proporczykiem) ----------
    {
      const t = 0.06;
      const b0 = I(X(t), yc - 0.02, zD(t) + 1.4);
      const top = I(X(t), yc - 0.02, zD(t) + 1.05 * h);
      let r = path(`M${P2(b0)}L${P2(top)}`, line('#5a3b1c', 1.1 * sw))
        + path(`M${P2(I(X(t), yc - 0.11, zD(t) + 0.86 * h))}L${P2(I(X(t), yc + 0.07, zD(t) + 0.86 * h))}`, line('#5a3b1c', 0.75 * sw));
      if (isHex(o.flag) && typeof A.flag === 'function') r += A.flag(X(t), yc - 0.02, zD(t) + 1.05 * h, o.flag, 0.01);
      else r += `<g transform="translate(${n1(top[0])},${n1(top[1] + 0.6)})"><g class="cloth"><path d="M0,0 C2.2,-.7 4.4,.9 7.2,.3 L6.6,2.2 C4.4,2.7 2.2,1.7 0,2.3 Z" fill="#e3d6b6" stroke="#9c8a62" stroke-width=".3"/><path d="M.3,1.2 C2.2,.7 4.4,1.8 6.8,1.3" fill="none" stroke="#8a6a3a" stroke-width=".4"/></g></g>`;
      s += st(0.8, r);
    }

    // ---------- mały przedni maszt (akateion) ze zwiniętym żaglem ----------
    if (o.akateion === true) {
      const t = 0.8;
      const ft = I(X(t), yc, zg);
      const hx = X(t) + 0.27 * sc;
      const hz = zg + 27 * sc;
      const hd = I(hx, yc, hz);
      let r = path(`M${P2(ft)}L${P2(hd)}`, line(C.woodD, 1.25 * sw)) + path(`M${P2(hd)}L${P2(I(X(0.99), yc, zD(1) + 0.3 * h))}`, line(C.rope, 0.45));
      r += atSail(I, { xm: hx - 0.01, yc, top: hz - 2, bot: hz - 13 * sc, half: 0.3 * sc, brail: 1 });
      s += st(0.8, r);
    }

    // ---------- bliższa burta ----------
    {
      const ts = range(0, 1, N);
      const face = (f) => (t) => { const z = lerp(zLow(t), zO(t), f); return W(t, lerp(wW(t), wH(t), f), z); };
      let r = band(ts, face(1), face(0), C.pitch);
      // włókna desek poszycia pod smołą (A.AT_TEX z art.js)
      if (A.AT_TEX?.wood) r += band(ts, face(1), face(0), 'url(#at-tx-woodX)', ' opacity=".6"');
      // Mokry, ciemniejszy pas przy wodzie; odblask słońca na smole pod wysięgnikiem.
      r += band(ts, face(0.22), face(0), C.pitchSh, ' opacity=".85"');
      r += band(ts, face(0.97), face(0.82), C.pitchHi, ' opacity=".8"');
      r += path(ML(range(0.02, 0.985, 26).map(face(0.9))), line(C.pitchLt, 0.55, ' opacity=".75"'));
      // Listwa między rzędami furt.
      const zW = zg - 0.62 * h;
      r += path(ML(range(0.14, 0.86, 18).map((t) => W(t, wAt(t, zW) + 0.003, zW))), line(C.pitchHi, 0.6));
      // Furty: zygici wyżej, talamici niżej, z rękawami ze skóry (askomata).
      const portsAt = (row) => row.ts.map((t) => { const z = row.z(t); return W(t, wAt(t, z) + 0.004, z); });
      const zyg = portsAt(oarRows[1]);
      const tha = portsAt(oarRows[2]);
      r += path(tha.map((q) => ellD(q[0], q[1], 1.6 * sw, 1.15 * sw, 26.6)).join(''), 'fill="#6b5240"');
      r += path([...zyg, ...tha].map((q) => ellD(q[0], q[1], 1.05 * sw, 0.72 * sw, 26.6)).join(''), 'fill="#0e0c0a"');
      // Linia wody.
      if (o.water !== false) r += path(ML(range(0.04, 0.99, 26).map((t) => W(t, wW(t) + 0.015, zLow(t) + 0.4))), line('rgba(226,238,240,.42)', 0.7));
      s += st(0.15, r);
    }
    // Policzki dziobu w miltosie wokół marmurowego oka, mały parasemon (sowa w ochrze) przy stewie.
    {
      const onHull = (t, z) => W(t, wAt(t, z) + 0.004, z);
      const top = range(0.862, 0.99, 10).map((t) => onHull(t, zD(t) - 0.1 * h));
      const bot = range(0.995, 0.862, 10).map((t) => onHull(t, zk + 0.34 * h + 0.42 * h * Math.pow(clamp((0.99 - t) / 0.125, 0, 1), 1.6)));
      let r = poly([...top, ...bot, onHull(0.853, zg - 0.17 * h)], C.miltos, ' stroke="#6e2616" stroke-width=".4" stroke-linejoin="round"');
      // Oko: migdał z marmuru z błękitną tęczówką, w płaszczyźnie burty.
      const te = 0.935;
      const ze = zg - 0.33 * h;
      r += PARTS.eye(I, { at: [X(te), yc + wAt(te, ze) + 0.004, ze], toward: [X(te + 0.01), yc + wAt(te + 0.01, ze) + 0.004, ze], k: sw });
      // Parasemon: płaskorzeźba sowy w ochrze (z cieniem pod spodem), sama sylwetka z oczami.
      const cp = onHull(0.972, zg - 0.2 * h);
      const tp = unit(sub(onHull(0.982, zg - 0.2 * h), onHull(0.962, zg - 0.2 * h)));
      const ko = (0.24 * h) / 15.3;
      r += `<g transform="matrix(${f3(tp[0] * ko)},${f3(tp[1] * ko)},0,${f3(ko)},${n1(cp[0])},${n1(cp[1])})"><path d="${OWL_BODY} ${OWL_HEAD}" transform="translate(.8,.9)" fill="#4a1a0e" opacity=".7"/><path d="${OWL_BODY} ${OWL_HEAD}" fill="${C.ochre}"/><path d="${ellD(-0.25, -4.5, 1.1, 1.1)}${ellD(2.25, -4.5, 1.1, 1.1)}" fill="#6e4a1c"/></g>`;
      s += st(0.7, r);
    }
    // Wysięgnik wioseł: cień na poszyciu pod nim, lico wystające za burtę i wąska półka z dulkami tranitów;
    // nad nim zasłony ze skóry (parablemata) od półki do krawędzi pokładu.
    {
      const ts = range(0.1, 0.9, 26);
      let r = band(ts, (t) => W(t, wH(t), zO(t)), (t) => W(t, wH(t), zO(t) - 0.09 * h * oF(t)), 'rgba(8,6,4,.55)');
      r += band(ts, (t) => W(t, wD(t), zS(t)), (t) => W(t, wD(t), zO(t)), '#3a2e25');
      r += path(ML(ts.map((t) => W(t, wD(t), zO(t)))), line('#1c1612', 0.45));
      r += band(ts, (t) => W(t, wH(t), zS(t)), (t) => W(t, wD(t), zS(t)), '#6b5646');
      r += path(ML(ts.map((t) => W(t, wD(t), zS(t)))), line('#9a8068', 0.5, ' opacity=".9"'));
      s += st(0.5, r);
      let q = band(ts, (t) => W(t, wH(t), zD(t)), (t) => W(t, wH(t), zS(t)), C.leather);
      q += path(range(0.13, 0.87, 21).filter((t) => oF(t) > 0.3).map((t) => `M${P2(W(t, wH(t), zD(t) - 0.2))}L${P2(W(t, wH(t), zS(t) + 0.2))}`).join(''), line('#3a2a1c', 0.4, ' opacity=".55"'));
      q += path(ML(ts.map((t) => W(t, wH(t), zD(t) - 0.45))), line('#8a6a4a', 0.45, ' stroke-dasharray="1.2 .8" opacity=".85"'));
      s += st(0.5, q);
    }
    // Listwa krawędzi pokładu od strony widza i epotis.
    s += st(0.3, path(ML(range(0.02, 0.985, 30).map((t) => W(t, wH(t), zD(t)))), line('#8d6b43', 0.85)));
    s += st(0.72, epotis(1));
    s += st(0.6, oars(1));

    // ---------- dziób: stewa, proembolion i brązowy taran z trzema płetwami ----------
    s += st(0.72, PARTS.stem(I, { x: X(1), yc, z: zD(1), h, sc }) + PARTS.proembolion(I, { x: X(1), yc, z: zg - 0.46 * h, h, sc }) + PARTS.ram(I, { x: X(1), yc, zw: zk, h, sc }));

    // ---------- rufa: stewa wygięta nad pokład i aphlaston z malowanych listew ----------
    s += st(0.8, PARTS.aphlaston(I, { x: X(0), yc, z: zD(0), h, sc }));
    s += st(0.72, steer(1));
    if (isHex(o.flag) && typeof A.flag === 'function') s += st(0.93, A.flag(xm, yc, zM, o.flag, 0.01));
    return s;
  }

  // ---------- łódź gońca (ta sama przy pomoście i w rejsie z postacią) ----------
  // Tył pod postacią: fala wokół łodzi, wnętrze dalszej burty widoczne nad bliższą (łódź widać lekko z góry) i dwie
  // ławki (rufowa i dziobowa; wioślarz siedzi na środkowej, zasłoniętej postacią).
  const boatBack = () => '<g class="boatb"><ellipse class="ripple" cx="0" cy="4" rx="25" ry="5.5" fill="rgba(235,247,252,.35)"/>'
    + '<path d="M-20.4,-7 C-14,-9.7 10,-9.9 20.2,-7 Z" fill="#3b2b1f" stroke="#6b4c30" stroke-width=".7"/>'
    + '<path d="M-13.4,-7.2 L-9.4,-7.2 L-9.8,-8.75 L-13.1,-8.75 Z M10,-7.2 L13.6,-7.2 L13.3,-8.6 L10.3,-8.6 Z" fill="#8a6a46" stroke="#4f3a24" stroke-width=".3"/></g>';
  // Przednia burta: kadłub ze smoły z odblaskiem, górny pas w kolorze, oko na dziobie, rufa wygięta jak mały aphlaston.
  const BOAT_HULL = 'M-20.6,-7 L20.4,-7 C19.8,-2.8 15.8,3.9 8.4,5.5 L-10.2,5.5 C-16.4,4.6 -19.8,.2 -20.6,-7 Z';
  const BOAT_BAND = 'M-20.6,-7 L20.4,-7 C20.25,-6.1 20,-5.1 19.62,-4.2 L-20.27,-4.2 C-20.4,-5.1 -20.52,-6.1 -20.6,-7 Z';
  const boatFront = (color) => {
    const c = isHex(color) ? color : '#7f8f8c';
    return '<g class="boatf">'
      + `<path d="${BOAT_HULL}" fill="url(#at-sh-bh)" stroke="#120f0d" stroke-width=".55" stroke-linejoin="round"/>`
      + `<path d="${BOAT_BAND}" fill="${c}" stroke="${A.shade(c, -0.45)}" stroke-width=".4"/>`
      + `<path d="M-19.9,-3.4 C-8,-3 8,-3 19.2,-3.5 M-19,-.4 C-8,.2 8,.2 17.8,-.6 M-15.6,3 C-6,3.5 5,3.5 13.5,2.9" fill="none" stroke="${C.pitchLt}" stroke-width=".45" opacity=".55"/>`
      + '<path d="M-20.6,-7 L20.4,-7 M7.2,-7.2 L7.2,-9.1" fill="none" stroke="#8d6b43" stroke-width=".8" stroke-linecap="round"/>'
      + `<path d="M20.1,-6.6 C21.2,-8.1 21.8,-9.6 21.4,-11.2 M-20.2,-6.6 C-21.9,-8.8 -23.6,-11.7 -22.9,-14.4 C-22.5,-15.7 -21.3,-16.1 -20.4,-15.4" fill="none" stroke="${C.pitch}" stroke-width="1.6" stroke-linecap="round"/>`
      + `<path d="M-22.6,-14.2 Q-22.4,-16.4 -21.6,-17.6 M-22.2,-13.8 Q-21.2,-15.6 -19.8,-16.4 M-21.9,-13.4 Q-20.6,-14.4 -19.2,-14.6" fill="none" stroke="#b08036" stroke-width=".6" stroke-linecap="round"/>`
      + `<path d="M12.6,-2.9 Q14.1,-4.05 15.6,-2.9 Q14.1,-1.8 12.6,-2.9 Z" fill="${C.marble}" stroke="${SEPIA}" stroke-width=".35"/>`
      + `<circle cx="14.3" cy="-2.9" r=".62" fill="${C.iris}" stroke="#151210" stroke-width=".25"/>`
      + `<g transform="translate(5,-6)"><g class="oar"><path d="M.5,-.5 L-14.4,13.5 L-15.5,14.6 L-.5,.5 Z M-14.4,13.5 L-18.4,16.8 L-19.6,18.9 L-17.6,18.5 L-15.5,14.6 Z" fill="${C.oar}" stroke="${C.oarD}" stroke-width=".3" stroke-linejoin="round"/></g></g>`
      + '</g>';
  };

  // Wiosło łodzi jako narzędzie postaci (układ ramienia sk7: bark w (0,0), dłoń w (0, 11.2)). Kierunek od dłoni do
  // pióra jest stały w układzie ramienia, więc wiosło zatacza łuk razem z ramieniem (rowArm −60…−96°).
  const OAR_DIR = [-0.931, -0.364];
  // len — mnożnik długości od dłoni do pióra (1: wioślarz w skali łodzi; ok. 1.2, gdy mniejsza postać siedzi w łodzi
  // powiększonej do skali 1.45, żeby pióro dalej sięgało wody).
  function atOar(len = 1) {
    const d = OAR_DIR;
    const nr = [-d[1], d[0]];
    const L = clamp(Number(len) || 1, 0.6, 1.6);
    const Q = (u, w) => { const v = u > 0 ? u * L : u; return [d[0] * v + nr[0] * w, 11.2 + d[1] * v + nr[1] * w]; };
    return `<path d="M${P2(Q(-2.6, 0.58))}L${P2(Q(21, 0.5))}L${P2(Q(23.4, 1.08))}L${P2(Q(29.3, 0.98))}Q${P2(Q(30.4, 0))} ${P2(Q(29.3, -0.98))}L${P2(Q(23.4, -1.08))}L${P2(Q(21, -0.5))}L${P2(Q(-2.6, -0.58))}Z" fill="${C.oar}" stroke="${C.oarD}" stroke-width=".3" stroke-linejoin="round"/>`
      + `<path d="M${P2(Q(-2.1, -0.2))}L${P2(Q(21, -0.18))}" fill="none" stroke="#a07a4e" stroke-width=".3" opacity=".8"/>`;
  }

  // Definicje (przedrostek at-sh-): len żagla (cień z lewej, światło z prawej), brąz taranu, smoła łodzi (pionowo,
  // więc postać odbita w lewo nie potrzebuje bliźniaka -m).
  const DEFS = '<linearGradient id="at-sh-sail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d4c7a8"/><stop offset=".32" stop-color="#e3d8be"/><stop offset=".66" stop-color="#ece3cc"/><stop offset="1" stop-color="#f4eedd"/></linearGradient>'
    + '<linearGradient id="at-sh-brz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c39a52"/><stop offset=".45" stop-color="#977030"/><stop offset="1" stop-color="#5a3d14"/></linearGradient>'
    + '<linearGradient id="at-sh-bh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a423a"/><stop offset=".22" stop-color="#36302a"/><stop offset=".5" stop-color="#2b2622"/><stop offset="1" stop-color="#161311"/></linearGradient>';

  Object.assign(A, { atSail, trireme, atTriremeGeo: geo, atShipParts: PARTS, boatBack, boatFront, atOar });
  A.DEFS += DEFS;
})();
