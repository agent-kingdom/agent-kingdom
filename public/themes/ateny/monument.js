'use strict';
// Ateny: znak ateński (sowa z tetradrachmy, A.atOwl), kolor tuszu na tle drużyny (A.atInk), proporce i semejony
// drużyn (A.flag, A.standard) oraz pomnik Tyrannobójców na środku agory (A.monument). Wczytuje się po art.js.
// Czego ten plik nie podmienia, to zostaje z Antyku.
(() => {
  const A = window.Art;

  // ---------- znak ateński ----------
  // Sowa jak z tetradrachmy (biblia §8.6): tułów z profilu w prawo, głowa en face, bez uszu; pole −10…10.
  // ink — barwa sowy, cut — barwa tła (oczy, dziób, pióra wycięte w tle: drużyna albo płótno).
  // sprig — gałązka oliwna za grzbietem (tylko gdy sowa ma na ekranie co najmniej ok. 28 px).
  // edge — obrys sepii na jasnym tle (biblia §4.1): sowa w kolorze drużyny na lnie żagla albo na marmurze.
  //   true daje sepię '#3a2d24'; obrys idzie po samym obwodzie sylwetki (bez kreski między głową a tułowiem),
  //   a źrenice, nogi i gałązka są wtedy też w sepii, bo kremowa i żółta sowa giną na lnie.
  const SEPIA = '#3a2d24';
  const OWL_BODY = 'M-1.9,-2.2 C-3.9,-1.2 -4.6,1.6 -4.0,3.9 L-6.4,6.9 L-2.7,6.1 C-1.4,6.9 0.9,7.1 2.3,6.3 C3.9,5.3 4.5,2.7 3.9,0.4 C3.5,-1.2 2.7,-2.2 1.7,-2.6 Z';
  const OWL_HEAD = 'M-2.1,-4.3 C-2.1,-6.5 -0.6,-7.4 1.0,-7.4 C2.6,-7.4 4.1,-6.5 4.1,-4.3 C4.1,-2.6 2.8,-1.4 1.0,-1.4 C-0.8,-1.4 -2.1,-2.6 -2.1,-4.3 Z';
  function atOwl(ink, cut, { sprig = false, edge = null, w = 0.55 } = {}) {
    const E = edge === true ? SEPIA : edge;
    const dark = E || ink; // źrenice, nogi i gałązka
    return (E ? `<path d="${OWL_BODY} ${OWL_HEAD}" fill="${E}" stroke="${E}" stroke-width="${w * 2}" stroke-linejoin="round"/>` : '')
      + `<path d="${OWL_BODY}" fill="${ink}"/>`
      + `<path d="${OWL_HEAD}" fill="${ink}"/>`
      + `<circle cx="-.25" cy="-4.5" r="1.2" fill="${cut}"/><circle cx="2.25" cy="-4.5" r="1.2" fill="${cut}"/>`
      + `<circle cx="-.1" cy="-4.5" r=".5" fill="${dark}"/><circle cx="2.4" cy="-4.5" r=".5" fill="${dark}"/>`
      + `<path d="M.55,-3.3 L1.45,-3.3 L1.0,-2.3 Z" fill="${cut}"/>`
      + `<path d="M-2.9,-.2 C-2.5,2.0 -1.9,3.9 -.6,5.4" fill="none" stroke="${cut}" stroke-width=".65" stroke-linecap="round"/>`
      + `<path d="M.9,.3 q.7,.6 1.4,0 M.6,2.0 q.7,.6 1.4,0 M1.3,3.7 q.6,.5 1.2,0" fill="none" stroke="${cut}" stroke-width=".45" stroke-linecap="round" opacity=".8"/>`
      + `<path d="M.4,6.7 V7.9 M1.9,6.5 V7.7" stroke="${dark}" stroke-width=".8" stroke-linecap="round"/>`
      + (sprig
        ? `<path d="M-7.6,-1.2 L-4.9,-6.6" stroke="${dark}" stroke-width=".5"/>`
          + `<path d="M-6.9,-2.6 c-1.4,-.4 -2,-1.4 -1.9,-2.2 c1,.1 1.8,.9 1.9,2.2 Z M-5.9,-4.5 c1.3,-.6 2.3,-.4 2.6,.2 c-.8,.6 -1.9,.6 -2.6,-.2 Z M-5.5,-5.4 c-1.2,-.7 -1.6,-1.7 -1.4,-2.4 c1,.3 1.5,1.2 1.4,2.4 Z" fill="${dark}"/>`
        : '');
  }

  // Tusz znaku na tle w kolorze drużyny: ciemny na jasnym (kremowa, żółta), jasny na pozostałych.
  // Wzór jasności jak lum() w antyk/structures.js.
  const lum = (hex) => { const v = parseInt(String(hex).slice(1), 16); return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
  const atInk = (color) => (/^#[0-9a-f]{6}$/i.test(color) && lum(color) > 0.62 ? '#4a2c14' : '#f3e5c4');

  // ---------- proporce i semejony drużyn ----------
  // Sygnatury jak w Antyku (silnik ich nie woła; wołają je budowy i miejsca, także moduły Antyku, więc lambda
  // znika z nich od razu). Drzewce bez grotu, z gałką z brązu; płótno to farbowana wełna w kolorze drużyny
  // z tkaną obwódką i sową w tuszu A.atInk. Płótno ma klasę cloth (oś w miejscu zaczepienia), reszta się wypieka.
  const { iso, n1, seg, at, shade } = A;
  const team = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#9b3a26');
  const WOOD = '#6b4421';
  const WOOD_LIT = '#9a6a3c';
  // Drzewce: ciemne drewno z wąskim światłem od prawej.
  const pole = (b, t, w) => seg(b, t, WOOD, w) + seg([b[0] + w * 0.28, b[1]], [t[0] + w * 0.28, t[1]], WOOD_LIT, w * 0.3, ' opacity=".8"');
  // Gałka z brązu na szczycie drzewca (blask z prawej u góry).
  const knob = ([x, y], r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="url(#at-mon-kn)" stroke="#5c3d14" stroke-width=".35"/>`;

  // Proporzec: falujące płótno ok. 18×12 od szczytu drzewca w prawo, wolny koniec cięty prosto z frędzlami,
  // wzdłuż górnego i dolnego brzegu tkany pas, czysty kolor drużyny projektu (bez sowy na budynkach).
  function flag(gx, gy, z, color, h = 26) {
    const c = team(color);
    const ink = atInk(c);
    const base = iso(gx, gy, z);
    const top = iso(gx, gy, z + h);
    const cloth = 'M0,.3 C6,-1.7 11,3.3 18,1.3 L18,12.6 C11,14.6 6,9.6 0,11.6 Z';
    return pole(base, top, 1.5)
      + at(top, `<g class="cloth"><path d="${cloth}" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".6" stroke-linejoin="round"/>`
        + `<path d="${cloth}" fill="url(#at-mon-fdx)"/>`
        + `<path d="M.5,1.6 C6,-.4 11,4.6 17.5,2.6 M.5,10.3 C6,8.3 11,13.3 17.5,11.3" fill="none" stroke="${ink}" stroke-width=".45" opacity=".55"/>`
        + `<path d="M18,2.6 l1.5,.25 M18,5.1 l1.7,.2 M18,7.6 l1.7,.2 M18,10.1 l1.5,.25 M18,12.3 l1.3,.3" stroke="${shade(c, -0.3)}" stroke-width=".55" stroke-linecap="round"/>`
        + `</g>`)
      + knob([top[0], top[1] - 1.1], 1.55);
  }

  // Semejon: prostokątny płat ok. 20×19 na poprzeczce, z frędzlami u dołu, tkaną obwódką;
  // czysty kolor drużyny projektu (bez sowy na budynkach).
  function standard(gx, gy, z, color, h = 48) {
    const c = team(color);
    const ink = atInk(c);
    const b = iso(gx, gy, z);
    const t = iso(gx, gy, z + h);
    const cloth = 'M-10,0 L10,0 L10,18.6 Q0,19.4 -10,18.6 Z';
    let fr = '';
    for (let i = 0; i < 8; i++) {
      const x = -8.75 + i * 2.5;
      const u = (x + 10) / 20; // dolny brzeg płata: krzywa Q od (−10; 18,6) przez (0; 19,4) do (10; 18,6)
      fr += `M${n1(x)},${n1(18.4 + 1.6 * u * (1 - u))} l${i % 2 ? 0.15 : -0.1},2.2 `;
    }
    return pole(b, t, 2)
      + seg([t[0] - 11, t[1] + 2], [t[0] + 11, t[1] + 2], WOOD, 1.6)
      + at([t[0], t[1] + 2], `<g class="cloth"><path d="${fr}" stroke="${shade(c, -0.22)}" stroke-width=".75" stroke-linecap="round"/>`
        + `<path d="${cloth}" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".7" stroke-linejoin="round"/>`
        + `<path d="${cloth}" fill="url(#at-mon-fd)"/>`
        + `<path d="M-8.6,1.5 H8.6 V17.3 Q0,18 -8.6,17.3 Z" fill="none" stroke="${ink}" stroke-width=".5" opacity=".5"/>`
        + `<path d="M-7.2,-.9 v1.9 M-2.4,-.9 v1.9 M2.4,-.9 v1.9 M7.2,-.9 v1.9" stroke="${shade(c, -0.45)}" stroke-width=".9" stroke-linecap="round"/></g>`)
      + knob([t[0] - 11.4, t[1] + 2], 0.95) + knob([t[0] + 11.4, t[1] + 2], 0.95)
      + knob([t[0], t[1] - 1.6], 2.1);
  }

  // ---------- pomnik na agorze: Tyrannobójcy ----------
  // Grupa Kritiosa i Nesiotesa (477/6) w skali 2 na postumencie z pentelickiego marmuru (biblia §7). Brąz
  // przyciemniany, nie zielony; anatomia uproszczona, biodra okryte fałdą chlamydy (umowność gry). Obaj kroczą
  // w prawo w kanonie 7 głów (SPEC §2.1, jak obywatele): Harmodios z przodu z mieczem nad głową, Aristogejton
  // za nim z lewej, z chlamydą na wysuniętym przedramieniu. Wszystko jest nieruchome i wypieka się razem.

  // Gładki kształt kończyny wzdłuż łamanej pts o szerokościach ws (krzywe Catmulla-Roma, zaokrąglone końce) —
  // kopia tube() z antyk/art.js (heroStatue), bo Antyk jej nie wystawia.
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
    const f = (q) => `${n1(q[0])},${n1(q[1])}`;
    const curve = (q) => {
      let d = '';
      for (let i = 0; i < q.length - 1; i++) {
        const p0 = q[Math.max(0, i - 1)];
        const p1 = q[i];
        const p2 = q[i + 1];
        const p3 = q[Math.min(q.length - 1, i + 2)];
        d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
      }
      return d;
    };
    const cap = (p, q, w, b) => {
      const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      return ` Q${f([p[0] + ((p[0] - q[0]) / l) * w * 0.8, p[1] + ((p[1] - q[1]) / l) * w * 0.8])} ${f(b)}`;
    };
    const n = pts.length - 1;
    return `M${f(L[0])}${curve(L)}${cap(pts[n], pts[n - 1], ws[n], R[n])}${curve(R.slice().reverse())}${cap(pts[0], pts[1], ws[0], L[0])} Z`;
  }

  // Brąz posągów: V światło z prawej (wąski pas blasku przy krawędzi, jak na metalu), VD dalsze kończyny (o ton
  // ciemniej), VR wypukłości (głowa, tors), VV / VVD z góry (kończyny poziome); ostrza at-mon-bl, włosy at-mon-vh.
  // Obrys i kreski w ciemnym brązie, blask w jasnym.
  const V = 'url(#at-mon-v)';
  const VD = 'url(#at-mon-vd)';
  const VR = 'url(#at-mon-vr)';
  const VV = 'url(#at-mon-vv)';
  const VVD = 'url(#at-mon-vvd)';
  const OL = ' stroke="#1e140a" stroke-width=".3" stroke-linejoin="round"';
  const crease = (d, w = 0.28, op = 0.7) => `<path d="${d}" fill="none" stroke="#1a1108" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const lit = (d, w = 0.3, op = 0.7) => `<path d="${d}" fill="none" stroke="#e6c98e" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const shape = (d, fill = V) => `<path d="${d}" fill="${fill}"${OL}/>`;
  const limb = (pts, ws, fill = V) => shape(tube(pts, ws), fill);
  const rot = (deg, inner) => `<g transform="rotate(${deg} 0 -15.6)">${inner}</g>`; // pochylenie tułowia wokół bioder

  // Stopa płaska (kostka w ax; pięta z tyłu, palce w +x) i stopa z uniesioną piętą (odbicie: palce na ziemi w tx).
  const footFlat = (ax, fill) => shape(`M${n1(ax - 1.2)},-.1 Q${n1(ax - 1.4)},-1.2 ${n1(ax - 0.5)},-1.7 L${n1(ax + 0.7)},-1.5 Q${n1(ax + 2.3)},-.9 ${n1(ax + 3.6)},-.45 Q${n1(ax + 4.1)},-.1 ${n1(ax + 3.8)},.15 L${n1(ax - 0.8)},.15 Q${n1(ax - 1.25)},.1 ${n1(ax - 1.2)},-.1 Z`, fill);
  const footPush = (tx, fill) => shape(`M${n1(tx - 4.4)},-2.2 Q${n1(tx - 4.3)},-3 ${n1(tx - 3.4)},-2.9 L${n1(tx - 2.4)},-2.4 Q${n1(tx - 0.8)},-1.4 ${n1(tx + 0.1)},-.45 Q${n1(tx + 0.4)},.1 ${n1(tx - 0.2)},.15 L${n1(tx - 1.2)},.1 Q${n1(tx - 2.4)},-.6 ${n1(tx - 3.8)},-1.5 Q${n1(tx - 4.5)},-1.8 ${n1(tx - 4.4)},-2.2 Z`, fill);
  // Głowa z profilu (grecki profil: czoło przechodzi w nos bez wcięcia), ucho, oko inkrustowane, usta miedziane.
  const HEAD = 'M1,-30.45 C2.3,-30.45 3.1,-29.85 3.3,-28.95 L3.95,-27.75 Q3.65,-27.45 3.3,-27.45 Q3.45,-27.15 3.3,-26.85 Q3.35,-26.45 3,-26.15 Q2.4,-25.7 1.6,-25.85 Q.4,-26 -.4,-26.8 Q-1.2,-27.6 -1.15,-28.5 C-1.1,-29.7 -.2,-30.45 1,-30.45 Z';
  const face = () => '<ellipse cx="2.42" cy="-28.68" rx=".52" ry=".3" fill="#ece3cc"/><circle cx="2.68" cy="-28.68" r=".14" fill="#2a1c10"/>'
    + '<path d="M3.1,-27.04 L3.38,-27 M3.08,-26.74 L3.3,-26.7" stroke="#b5643a" stroke-width=".3" stroke-linecap="round"/>';
  // Włosy: masa bez obrysu (obrys tylko po zewnętrznym brzegu), linia włosów na czole i skroni miękką kreską.
  const hair = (outer, inner) => `<path d="${outer}${inner} Z" fill="url(#at-mon-vh)"/>`
    + `<path d="${outer}" fill="none" stroke="#1e140a" stroke-width=".3" stroke-linejoin="round"/>`
    + crease(`M${outer.split(' ').slice(-1)[0]}${inner}`, 0.24, 0.45);
  const ear = () => `<ellipse cx=".35" cy="-28.05" rx=".4" ry=".62"${OL} fill="${V}"/>` + crease('M.5,-28.4 Q.3,-28.05 .5,-27.7', 0.22);
  // Tors nagi w ujęciu ¾ (pierś z przodu po prawej, plecy z lewej); pod biodrami chowa go fałda chlamydy.
  const TORSO = 'M-.6,-26 C-1.8,-25.6 -2.6,-24.9 -2.8,-23.8 C-3,-22.2 -2.6,-20.4 -2.05,-19 C-1.85,-18.2 -2.5,-17.2 -3,-16.4 C-3.2,-15.8 -3.15,-15.2 -3,-14.8 L3.9,-14.8 C4.3,-15.7 4.45,-16.5 4.2,-17.3 C3.85,-18.1 3.75,-19 4.3,-20.2 C4.9,-21.3 5.25,-22.5 4.95,-23.5 C4.55,-24.5 3.5,-25.4 2.6,-25.9 Z';
  const torso = () => shape(TORSO, VR)
    // pierś, linia biała, mięśnie brzucha, zębate, łopatka; blask na piersi, boku i obojczyku
    + crease('M1.4,-21.4 Q3.2,-20.4 4.9,-21.5 M3,-20.6 L3.2,-15.8 M2,-19.2 Q3.1,-18.8 4.3,-19.3 M2.1,-17.4 Q3.1,-17.1 4,-17.5', 0.28, 0.65)
    + crease('M.6,-21.2 q.5,.5 .3,1.1 M.9,-19.8 q.5,.5 .3,1.1 M-1.9,-24 Q-1.2,-22.6 -1.7,-21', 0.26, 0.55)
    + lit('M4.7,-23.4 C5.1,-22.4 5,-21.6 4.7,-21 M4.2,-19.8 C4.3,-18.6 4.2,-17.6 4,-16.4', 0.3, 0.7)
    + lit('M2.4,-25.6 Q3.6,-25.1 4.3,-24.2', 0.28, 0.6);
  const neck = () => limb([[0.7, -25.4], [0.9, -26.2], [1.1, -27]], [2.5, 2.25, 2.1]);
  // Fałda chlamydy na biodrach: płaszcz owinięty wokół bioder, górny brzeg zrolowany i ukośny (wyżej przy
  // dalszym biodrze), z przodu wpuszczony za brzeg i opadający klinem między uda; zakrywa krocze i górę ud.
  const HIPS = 'M-3.2,-17.9 C-.8,-17.3 1.8,-16.8 4.1,-16.3 C4.6,-15.3 4.7,-14.4 4.5,-13.6 C4.1,-12.8 3.8,-12.1 3.3,-11.5 C2.7,-12.3 2.1,-12.7 1.4,-12.9 C0,-12.6 -2,-12.9 -3.7,-13.3 C-3.95,-14.9 -3.8,-16.6 -3.2,-17.9 Z';
  const hips = () => shape(HIPS)
    + crease('M3.4,-16.2 C2.4,-15 .6,-14.2 -1.8,-14 M2.5,-16.2 C1.3,-15.6 -.7,-15.5 -2.9,-15.7 M3.6,-15.5 C3.2,-14.3 2.9,-13.1 3.2,-12', 0.3, 0.7)
    + crease('M4.1,-14.5 C3.8,-13.6 3.7,-12.8 3.5,-12.2 M-.6,-13.2 C-1.6,-13.6 -2.6,-13.6 -3.5,-13.6', 0.26, 0.55)
    + limb([[-3.1, -17.6], [0.4, -17.05], [4, -16.25]], [0.95, 1.15, 0.95])
    + lit('M-2.6,-18 C-.2,-17.5 2,-17.1 3.8,-16.7 M4.25,-15.9 C4.55,-15 4.5,-14.2 4.25,-13.5 M2.1,-15 C1.2,-14.7 .2,-14.6 -.8,-14.6', 0.28, 0.6);
  // Krótki miecz (xiphos) z ostrzem w kształcie liścia: rękojeść w pięści h, ostrze w kierunku dir.
  function xiphos(h, dir, len = 8.8) {
    const nrm = [-dir[1], dir[0]];
    const P = (t, k = 0) => [h[0] + dir[0] * t + nrm[0] * k, h[1] + dir[1] * t + nrm[1] * k];
    const f = (q) => `${n1(q[0])},${n1(q[1])}`;
    const g0 = 1.1;
    return `<path d="M${f(P(g0, 0.5))} Q${f(P(g0 + len * 0.62, 1.25))} ${f(P(g0 + len))} Q${f(P(g0 + len * 0.62, -1.25))} ${f(P(g0, -0.5))} Z" fill="url(#at-mon-bl)"${OL}/>`
      + `<path d="M${f(P(g0 + 0.3))} L${f(P(g0 + len * 0.86))}" stroke="#2a1d0e" stroke-width=".22" opacity=".7"/>`
      + `<path d="M${f(P(g0, 1.35))} L${f(P(g0, -1.35))}" stroke="#3a2914" stroke-width=".75" stroke-linecap="round"/>`
      + `<circle cx="${n1(P(-1.3)[0])}" cy="${n1(P(-1.3)[1])}" r=".55" fill="${V}"${OL}/>`;
  }
  const fist = (x, y, fill = V, r = 1.05) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${r}" ry="${n1(r * 0.86)}" fill="${fill}"${OL}/>`;

  // Harmodios: młody, bez brody, krótkie loki; prawa noga w przód, prawa ręka nad głową z mieczem do ciosu
  // z góry (łokieć za głową, ostrze w tył), lewa wysunięta w dół.
  function harmodios() {
    const L = 5;
    let s = '<ellipse cx="-1.2" cy=".2" rx="7.8" ry="1.25" fill="rgba(18,12,6,.28)"/>';
    // dalsza noga cofnięta, pięta uniesiona; zwisający koniec chlamydy przy biodrze
    s += limb([[-0.5, -15.6], [-1.5, -12.2], [-2.9, -8.6], [-4.3, -5], [-5.5, -2]], [3.9, 3.4, 2.45, 2.75, 1.45], VD) + footPush(-2.1, VD);
    s += crease('M-2.2,-9.2 Q-3,-8.4 -3.8,-8.6', 0.26, 0.6);
    s += shape('M-2.6,-16.8 C-3.9,-15.3 -4.4,-12.6 -4.2,-9.9 L-3.6,-10.4 L-3.1,-9.7 L-2.5,-10.3 L-1.9,-9.9 C-1.9,-12.2 -2,-14.6 -1.8,-16.6 Z', VD)
      + crease('M-3.3,-14.6 C-3.6,-13 -3.6,-11.6 -3.5,-10.4 M-2.4,-14.4 C-2.5,-13 -2.5,-11.6 -2.4,-10.3', 0.26, 0.6);
    // dalsze ramię wysunięte w przód i w dół (za tułowiem)
    s += rot(L, limb([[0.6, -23.9], [2.4, -22.2], [4.2, -20.6], [5.9, -19.2], [7.4, -18.1]], [2.9, 2.6, 2, 2.05, 1.45], VD) + fist(8.1, -17.6, VD));
    // bliższa noga w przód, kolano ugięte, stopa płasko
    s += limb([[0.9, -15.6], [2.4, -12.4], [4, -8.9], [3.95, -5.4], [4.7, -1.3]], [4, 3.5, 2.5, 2.9, 1.5]) + footFlat(4.7, V);
    s += crease('M2.9,-9.6 Q3.9,-10.3 5,-9.5', 0.3, 0.7) + crease('M3.2,-12.2 Q4,-12.9 4.6,-12.2', 0.24, 0.55);
    s += lit('M5,-9.1 C5.1,-6.8 5.1,-4.6 5.2,-2.4 M4.1,-14 C4.6,-12.6 5,-11.4 5.1,-10.2', 0.32, 0.7);
    // tors, pas chlamydy na biodrach
    s += rot(L, torso());
    s += hips();
    // bliższe ramię w górę: łokieć za głową, pięść nad czołem (rysowane przed głową, żeby nie zakrywało twarzy)
    s += rot(L, limb([[1.4, -24.4], [0.4, -26.8], [-0.8, -29], [-1.8, -30.9], [-0.6, -32.6], [0.6, -34], [1.4, -34.9]], [3.1, 2.8, 2.5, 2.1, 2.05, 1.8, 1.45])
      + lit('M2.6,-24.6 C2,-26.4 1.2,-28 .4,-29.4', 0.3, 0.55));
    // szyja i głowa: krótkie loki (rzędy pierścieni), ucho, oko, usta
    let curls = '';
    for (const [x, y] of [[2.5, -29.75], [1.7, -29.95], [0.9, -29.95], [0.1, -29.7], [-0.6, -29.2], [-1.05, -28.4], [1.9, -30.6], [1, -30.75], [0.1, -30.55], [-0.7, -30.1], [-1.2, -29.4], [-1.25, -27.6]]) {
      curls += `M${n1(x + 0.3)},${n1(y)} a.3,.3 0 1 0 -.6,0 a.3,.3 0 1 0 .6,0 `;
    }
    s += rot(L, neck() + shape(HEAD, VR)
      + hair('M3.15,-29.35 C3.1,-30.55 2,-31.15 .8,-31.15 C-.7,-31.1 -1.7,-30 -1.65,-28.5 C-1.6,-27.6 -1.15,-27 -.6,-26.75', ' Q-.45,-27.5 0,-27.95 Q.35,-28.8 1.3,-29.15 Q2.3,-29.15 3.15,-29.35')
      + crease(curls, 0.22, 0.6) + lit('M2.6,-30.5 Q1.6,-31.1 .4,-31', 0.3, 0.6)
      + ear() + face()
      + crease('M1.3,-26 Q.6,-26.4 .2,-27', 0.22, 0.5));
    // pięść z mieczem nad głową, ostrze w tył
    s += rot(L, xiphos([1.7, -35.3], [-0.94, 0.34], 8.8) + fist(1.7, -35.3));
    return s;
  }

  // Aristogejton: dojrzały, z brodą; lewa noga w przód, z wysuniętego lewego przedramienia zwisa chlamys aż do
  // kolan, prawa ręka z mieczem opuszczona do tyłu.
  function aristogeiton() {
    const L = 3;
    let s = '<ellipse cx="-1.5" cy=".2" rx="7.2" ry="1.25" fill="rgba(18,12,6,.28)"/>';
    // dalsza noga w przód, stopa płasko
    s += limb([[-0.4, -15.6], [1.2, -12.3], [3, -8.9], [2.95, -5.4], [3.8, -1.3]], [4, 3.5, 2.5, 2.9, 1.5], VD) + footFlat(3.8, VD);
    s += crease('M1.9,-9.6 Q2.9,-10.3 4,-9.5', 0.28, 0.6);
    // dalsze ramię wysunięte poziomo, chlamys przewieszona przez przedramię (zawój i zwisające poły z fałdami)
    s += rot(L, limb([[0.6, -23.9], [2.9, -23.4], [5.2, -23], [7.2, -22.8], [9, -22.7]], [2.9, 2.6, 2, 1.95, 1.45], VVD)
      + `<ellipse cx="9.75" cy="-22.62" rx="1.2" ry=".72" fill="${VVD}"${OL}/>`
      + shape('M4.2,-22.4 C4,-19.2 3.8,-14.6 4.1,-9.7 L4.8,-10.3 L5.4,-9.4 L6.1,-10.1 L6.8,-9.2 L7.5,-10 L8.2,-9.1 L8.9,-9.9 L9.4,-9.3 C9.3,-13.5 8.8,-18.5 8.3,-22.5 Z')
      + crease('M5.2,-21.8 C5,-17.7 4.9,-13.7 5.2,-10.3 M6.3,-22 C6.2,-17.5 6.2,-13.5 6.4,-10 M7.4,-21.9 C7.5,-17.7 7.8,-13.5 8,-9.9', 0.28, 0.7)
      + lit('M8.3,-21.6 C8.7,-17.7 9,-13.5 9.1,-10', 0.32, 0.7) + lit('M5.8,-21.7 C5.6,-17.5 5.5,-13.7 5.7,-10.5 M6.9,-21.8 C6.9,-17.5 7,-13.5 7.2,-10.3', 0.26, 0.45)
      + limb([[4.2, -23.15], [6.1, -23.05], [8.2, -22.85]], [2.5, 2.8, 2.3], VV)
      + crease('M5,-23.8 Q5.4,-22.8 5.1,-22 M6.3,-24 Q6.7,-23 6.4,-22 M7.5,-23.8 Q7.8,-22.9 7.6,-22', 0.24, 0.6));
    // bliższa noga cofnięta, pięta uniesiona
    s += limb([[0.9, -15.6], [-0.1, -12.2], [-1.6, -8.6], [-3, -5], [-4.2, -2]], [3.9, 3.4, 2.45, 2.75, 1.45]) + footPush(-0.8, V);
    s += crease('M-.6,-9.4 Q-1.5,-8.5 -2.4,-8.8', 0.28, 0.65) + lit('M.2,-8.8 C-.6,-6.6 -1.4,-4.6 -2.4,-2.6 M2.2,-14.6 C1.6,-12.6 1,-11 .4,-9.6', 0.32, 0.65);
    // tors, pas chlamydy na biodrach
    s += rot(L, torso());
    s += hips();
    // szyja i głowa: broda, wąsy, faliste włosy
    s += rot(L, neck() + shape(HEAD, VR)
      + hair('M3.1,-29.35 C3.05,-30.6 1.9,-31.2 .7,-31.2 C-.9,-31.1 -1.9,-29.9 -1.85,-28.3 C-1.8,-27.2 -1.3,-26.5 -.7,-26.2', ' Q-.5,-27.2 0,-27.8 Q.4,-28.8 1.3,-29.1 Q2.3,-29.1 3.1,-29.35')
      + crease('M2.6,-30.2 Q1.6,-29.6 .4,-30 M2,-30.8 Q.8,-30.3 -.6,-30.4 M-.4,-29.4 Q-1,-28.6 -1.3,-27.6 M.2,-30.3 Q-.6,-29.4 -1,-28.4', 0.24, 0.7)
      + lit('M2.5,-30.6 Q1.5,-31.15 .3,-31.05', 0.3, 0.6)
      + ear()
      + shape('M0,-27.5 Q.1,-26.4 .9,-25.5 Q1.9,-24.7 3,-25.1 Q3.55,-25.6 3.45,-26.4 L3.2,-26.6 Q2.9,-26.2 2.6,-26.7 Q1.8,-26.9 1.2,-27.3 Q.6,-27.6 0,-27.5 Z')
      + crease('M.8,-26.6 Q1.1,-25.8 1.7,-25.3 M1.7,-26.8 Q2,-25.9 2.6,-25.4 M2.6,-26.5 Q2.8,-25.9 3.1,-25.5', 0.22, 0.7)
      + face()
      + crease('M2.75,-27.25 Q3.2,-27.15 3.45,-26.75', 0.34, 0.8));
    // bliższe ramię opuszczone do tyłu, miecz ostrzem w dół za udem
    s += rot(L, limb([[1.5, -24.3], [1, -21.6], [0.3, -19], [-0.6, -16.8], [-1.5, -14.8]], [3.1, 2.7, 2.05, 2, 1.45])
      + lit('M2.9,-24 C2.6,-22 2,-20 1.2,-18.4', 0.3, 0.6)
      + xiphos([-1.9, -14.2], [-0.55, 0.835], 8.6) + fist(-1.9, -14.2));
    return s;
  }

  // Perirrhanterion: marmurowa misa z wodą na smukłej nóżce, ok. 22 px (w miejscu koksowników Antyku).
  function basin(gx, gy, z) {
    const [x, y] = iso(gx, gy, z);
    return at([x, y], '<ellipse cx="-2" cy=".4" rx="6" ry="2" fill="rgba(30,30,34,.22)"/>'
      + '<path d="M-3,0 L-2.6,-1.6 L2.6,-1.6 L3,0 Q0,1.3 -3,0 Z" fill="#c4bba8" stroke="#8f877a" stroke-width=".3"/>'
      + '<path d="M-1.5,-1.5 L-1.05,-15.6 L1.05,-15.6 L1.5,-1.5 Z" fill="url(#at-mon-mb)" stroke="#9d9484" stroke-width=".3"/>'
      + '<path d="M-6.6,-18.4 Q-6.2,-14.6 0,-14.3 Q6.2,-14.6 6.6,-18.4 Z" fill="url(#at-mon-mb)" stroke="#968d7d" stroke-width=".35"/>'
      + '<ellipse cx="0" cy="-18.4" rx="6.7" ry="2.9" fill="#f1ece0" stroke="#a49a88" stroke-width=".35"/>'
      + '<ellipse cx="0" cy="-18.35" rx="5.6" ry="2.25" fill="url(#at-mon-wt)"/>'
      + '<path d="M1.4,-19.6 Q3.2,-19.4 4.2,-18.6" fill="none" stroke="#e9f2f2" stroke-width=".45" opacity=".75"/>');
  }

  function monument(x0, y0) {
    const xc = x0 + 1;
    const yc = y0 + 1;
    const HY = '#b8bcbb'; // marmur hymettyjski (stopnie)
    const PE = '#ece6d8'; // marmur pentelicki (postument)
    const pw = 1.1;
    const pd = 0.95;
    const px = xc - pw / 2;
    const py = yc - pd / 2;
    // Cienie w lewo na ziemi (warstwa ground): stopnie i wysoki postument.
    const ground = A.shadowBox(x0 + 0.08, y0 + 0.08, 1.84, 1.84, 12, 0.2) + A.shadowBox(px - 0.08, py - 0.08, pw + 0.16, pd + 0.16, 40, 0.12);
    // Dwa stopnie z hymettyjskiego.
    let s = A.boxM(x0 + 0.08, y0 + 0.08, 1.84, 1.84, 5, HY, 0, 'stone');
    s += A.boxM(x0 + 0.26, y0 + 0.26, 1.48, 1.48, 5, shade(HY, 0.06), 5, 'stone');
    // Cień postumentu na górnym stopniu.
    const k = 0.2;
    s += A.poly([iso(px - 0.08, py + pd + 0.08, 10), iso(px + pw + 0.08, py + pd + 0.08, 10), iso(px + pw + 0.08 - k, py + pd + 0.08 + k, 10), iso(px - 0.08 - k, py + pd + 0.08 + k, 10), iso(px - 0.08 - k, py - 0.08 + k, 10), iso(px - 0.08, py - 0.08, 10)], 'rgba(40,42,48,.2)');
    // Postument z pentelickiego: stopa, trzon, kyma i płyta gzymsu (wierzch na 38 px).
    s += A.box(px - 0.07, py - 0.07, pw + 0.14, pd + 0.14, 2.4, shade(PE, -0.05), 10);
    s += A.box(px, py, pw, pd, 22, PE, 12.4);
    s += A.box(px - 0.05, py - 0.05, pw + 0.1, pd + 0.1, 1.4, shade(PE, -0.07), 34.4);
    s += A.box(px - 0.1, py - 0.1, pw + 0.2, pd + 0.2, 2.2, shade(PE, 0.02), 35.8);
    // Epigram Simonidesa na przedniej (lewej) ścianie: trzy rzędy kreskowania, bez liter.
    const Y = py + pd;
    for (const [z, x2] of [[30.4, 0.9], [27.2, 0.74], [24, 0.9]]) {
      s += seg(iso(px + 0.1, Y, z), iso(px + x2, Y, z), '#6f675a', 0.8, ' stroke-dasharray="1.2 .7" opacity=".8"');
      s += seg(iso(px + 0.1, Y, z - 0.7), iso(px + x2, Y, z - 0.7), '#fbf7ee', 0.4, ' stroke-dasharray="1.2 .7" opacity=".35"');
    }
    // Perirrhanteria w narożach dolnego stopnia.
    s += basin(x0 + 0.2, y0 + 1.8, 5) + basin(x0 + 1.8, y0 + 0.2, 5);
    // Grupa z brązu w skali 2: Aristogejton za Harmodiosem, z lewej. Malowana (AT_IMG['sta-tyr']); wektor to zapas.
    const fa = iso(xc - 0.34, yc + 0.19, 38);
    const fh = iso(xc + 0.222, yc - 0.122, 38);
    const img = window.AT_IMG?.['sta-tyr'];
    if (img) s += paintedGroup(img, fa, fh);
    else {
      s += at(fa, `<g transform="scale(2)">${aristogeiton()}</g>`);
      s += at(fh, `<g transform="scale(2)">${harmodios()}</g>`);
    }
    return [{ ground: true, s: ground }, { d: x0 + y0 + 2, s }];
  }

  // Malowana grupa Tyrannobójców: obraz stoi stopami na płycie gzymsu między stopami obu postaci wektora
  // (Aristogejton z tyłu z lewej, Harmodios z przodu z prawej), głowy na wysokości wektora (miecz ok. 82 px nad płytą).
  // Pod stopami dwa miękkie cienie, jak w wektorze.
  function paintedGroup([w, h, href], fa, fh) {
    const H = 82;
    const W = (H * w) / h;
    const cx = (fa[0] + fh[0]) / 2 + 3.6;
    const by = Math.max(fa[1], fh[1]) + 1.4;
    return `<ellipse cx="${n1(fa[0] - 2.4)}" cy="${n1(fa[1] + 0.4)}" rx="14" ry="2.4" fill="rgba(18,12,6,.3)"/>`
      + `<ellipse cx="${n1(fh[0] - 2.4)}" cy="${n1(fh[1] + 0.4)}" rx="15" ry="2.4" fill="rgba(18,12,6,.3)"/>`
      + `<image href="${href}" x="${n1(cx - W / 2)}" y="${n1(by - H)}" width="${n1(W)}" height="${n1(H)}" preserveAspectRatio="none"/>`;
  }

  // Definicje (przedrostek at-mon-): fałdy płócien, gałka i brąz posągów, marmur i woda misy.
  const DEFS = ''
    + '<linearGradient id="at-mon-v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1108"/><stop offset=".32" stop-color="#382615"/><stop offset=".6" stop-color="#5c4024"/><stop offset=".8" stop-color="#8f6c3c"/><stop offset=".9" stop-color="#c9a466"/><stop offset="1" stop-color="#7a5a32"/></linearGradient>'
    + '<linearGradient id="at-mon-vd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#150e06"/><stop offset=".35" stop-color="#2c1f11"/><stop offset=".7" stop-color="#4a3420"/><stop offset=".92" stop-color="#7a5c34"/><stop offset="1" stop-color="#5e4427"/></linearGradient>'
    + '<radialGradient id="at-mon-vr" cx=".7" cy=".26" r=".92"><stop offset="0" stop-color="#dcb97c"/><stop offset=".12" stop-color="#b08a52"/><stop offset=".4" stop-color="#6a4b2b"/><stop offset=".75" stop-color="#3a2915"/><stop offset="1" stop-color="#24180c"/></radialGradient>'
    + '<linearGradient id="at-mon-vh" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#170f07"/><stop offset=".5" stop-color="#3c2b19"/><stop offset=".85" stop-color="#6e5230"/><stop offset="1" stop-color="#5a4226"/></linearGradient>'
    + '<linearGradient id="at-mon-vv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c29d62"/><stop offset=".25" stop-color="#8a673a"/><stop offset=".6" stop-color="#4f3820"/><stop offset="1" stop-color="#22170c"/></linearGradient>'
    + '<linearGradient id="at-mon-vvd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a683a"/><stop offset=".4" stop-color="#4a3420"/><stop offset="1" stop-color="#1c1309"/></linearGradient>'
    + '<linearGradient id="at-mon-bl" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#4a3418"/><stop offset=".5" stop-color="#9a7a44"/><stop offset=".85" stop-color="#d2b47a"/><stop offset="1" stop-color="#e8d3a0"/></linearGradient>'
    + '<linearGradient id="at-mon-mb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a99f8c"/><stop offset=".35" stop-color="#cdc3b0"/><stop offset=".72" stop-color="#f8f4ec"/><stop offset="1" stop-color="#ddd5c4"/></linearGradient>'
    + '<radialGradient id="at-mon-wt" cx=".6" cy=".35" r=".8"><stop offset="0" stop-color="#b9cdd0"/><stop offset=".6" stop-color="#8aa3a8"/><stop offset="1" stop-color="#5f777d"/></radialGradient>'
    // fałdy proporca (wzdłuż płótna) i semejonu (pionowe): półprzezroczyste ciemne i jasne pasy
    + '<linearGradient id="at-mon-fdx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a0d03" stop-opacity=".22"/><stop offset=".18" stop-color="#fff8e6" stop-opacity=".16"/><stop offset=".42" stop-color="#1a0d03" stop-opacity=".12"/><stop offset=".68" stop-color="#fff8e6" stop-opacity=".12"/><stop offset="1" stop-color="#1a0d03" stop-opacity=".22"/></linearGradient>'
    + '<linearGradient id="at-mon-fd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a0d03" stop-opacity=".24"/><stop offset=".22" stop-color="#fff8e6" stop-opacity=".14"/><stop offset=".44" stop-color="#1a0d03" stop-opacity=".1"/><stop offset=".7" stop-color="#fff8e6" stop-opacity=".16"/><stop offset="1" stop-color="#1a0d03" stop-opacity=".26"/></linearGradient>'
    + '<radialGradient id="at-mon-kn" cx=".64" cy=".32" r=".8"><stop offset="0" stop-color="#f3d9a0"/><stop offset=".35" stop-color="#c99a45"/><stop offset=".8" stop-color="#8a6125"/><stop offset="1" stop-color="#5a3c12"/></radialGradient>';

  Object.assign(A, { atOwl, atInk, flag, standard, monument });
  A.DEFS += DEFS;
})();
