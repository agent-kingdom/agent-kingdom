'use strict';
// Naparstkowo: skrzaty z naparstkami — projektant (sesja Claude Code, prowadzi zespół) i pomocnik (subagent) z ich
// narzędziami, papierowe łódeczki do rejsu (A.boatBack, A.boatFront), flagi-szpilki drużyn na budowach (A.flag,
// A.standard), płomień świecy (A.fire), lampa KISera nad różowym dywanem na placu (A.monument) i definicje n-*.
// Dokłada się do rdzenia window.Art (core/art.js); A.warrior i A.TOOLS zostają puste, bo postać to wektorowa lalka
// skrzata (rig/*.js na core/rig.js), a figure.render i figure.tool (niżej) tylko ją wołają. Rysunek postaci jest
// w rig/draw.js i rig/parts/*.js; style postaci (cień, odbicie gradientów, światło przy pracy) i efekty są w figure.css.
// Postaci jest wiele i żyją w SVG: bez filtrów, gradienty tylko raz w A.DEFS, drobiazgi łączone w jedną ścieżkę.
// Wygląd: .ai/handoff/2026-10-17-style-mapy/docs/NAPARSTKOWO-BIBLE.md (rozdz. 7 plac, 10 postacie, 9.9 flagi, dodatek 12).
(() => {
  const A = window.Art;
  const { iso, at, shade } = A;
  const r2 = (v) => Math.round(v * 100) / 100;
  const xy = ([x, y]) => `${r2(x)},${r2(y)}`;
  const L = (pts) => pts.map(xy).join(' L');

  // Ząbkowany brzeg (nożyce zygzakowe): punkty od a do b co step, co drugi odsunięty o dep (znak: strona ząbków).
  function pinked(a, b, step = 1.5, dep = 0.75) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const n = Math.max(2, Math.round(len / step));
    const nx = -dy / len;
    const ny = dx / len;
    const out = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const off = i % 2 ? dep : 0;
      out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
    return out;
  }
  // Wiele kółek i elips jedną ścieżką (dołeczki naparstka, piegi, oczy, rumieńce).
  const ell = (list) => list.map(([x, y, rx, ry = rx]) => `M${r2(x - rx)},${r2(y)}a${r2(rx)},${r2(ry)} 0 1,0 ${r2(2 * rx)},0a${r2(rx)},${r2(ry)} 0 1,0 ${r2(-2 * rx)},0`).join('');

  const INK = '#4a3426'; // ciemna sepia: obrys sylwetki (zostaje czytelny także na widoku całej mapy)
  const SEP = '#6b4a33'; // sepia: kreska
  const SEP2 = '#8a6a4f'; // jasna sepia: detale
  const TEAM0 = '#7f549e';
  const OV = ' class="nsh" fill="url(#n-sh)"'; // nakładka: cień z lewej, światło z prawej (w odbiciu wersja -m, figure.css)
  const okColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : TEAM0);

  // ---------- guzik (proporzec budowy w structures.js i A.npButton) ----------
  // Krawiecka szpilka (stal: walec w gradiencie n-st, bez jasnej kreski z jednej strony) ze szklaną główką; próbka
  // tkaniny w kolorze drużyny z ząbkowanym brzegiem jest na nią nadziana: szpilka przebija płat dwa razy tuż przy
  // prostym brzegu i między wkłuciami widać ją na wierzchu. Projektant: prostokątna próbka z fastrygą i przyszytym
  // guzikiem, koralowa główka. Pomocnik: trójkątny proporczyk, mosiężna główka. Próbka w grupie cloth (powiewa wokół
  // miejsca przypięcia).
  // Przyszyty guzik w rogu płata: kremowy i wypukły (w odbiciu światło dalej pada z prawej), rant w ciemnym kolorze
  // drużyny (rim), płytkie wgłębienie i cztery drobne, blade dziurki — bez nici. Krzyżyk w kółku czytał się jak
  // „zamknij / anuluj”, dwie kreski czytałyby się jak „pauza”, a dwie dziurki na środku płata jak oczy. Z bliska to
  // guzik, z daleka jasna kropka w rogu płata, nigdy znak. button() rysuje też proporzec budowy (structures.js);
  // flaga postaci ma tańszy guzik z gradientem n-bt (wypukłość i wgłębienie w jednym wypełnieniu).
  const button = (cx, cy, r, rim = SEP2) => {
    const pos = `cx="${r2(cx)}" cy="${r2(cy)}"`;
    const h = r * 0.2;
    const k = r * 0.11;
    return `<circle ${pos} r="${r2(r * 0.88)}" fill="#f6eddc" stroke="${rim}" stroke-width="${r2(r * 0.16)}" stroke-opacity=".7"/><circle ${pos} r="${r2(r * 0.88)}"${OV}/>`
      + `<circle ${pos} r="${r2(r * 0.46)}" fill="#e3d5bb"/><path d="${ell([[cx - h, cy - h, k], [cx + h, cy - h, k], [cx - h, cy + h, k], [cx + h, cy + h, k]])}" fill="${SEP}" fill-opacity=".6"/>`;
  };

  // ---------- papierowa łódeczka (act-sail; łódki zacumowane w przystani rysuje places/boats.js tym samym kształtem) ----------
  // Tył pod postacią: zmarszczka wody, dalsza burta i środkowy szczyt łódki jako żagiel w kolorze drużyny (nakładka
  // światła n-sh, w odbiciu -m). Przód: kremowa burta z liniami zagięć. Lalka (rig/rig.js) kładzie oba w warstwach
  // back/front; mieszadełko to rekwizyt klipu sail. A.boatFront ma wiosło antyku (.oar), które rig.css chowa.
  const boatBack = (color) => {
    const c = okColor(color);
    const sail = 'M-14.6,-7 L-5.8,-27.6 L2.8,-7 Z';
    return `<g class="boatb"><ellipse class="ripple" cx="0" cy="4" rx="25" ry="5.5" fill="rgba(252,250,242,.4)"/>`
      + '<path d="M-18,-7.4 L18,-7.4 L16.2,-4.8 L-16.2,-4.8 Z" fill="#d9cfbd" stroke="#7d6c55" stroke-width=".45" stroke-linejoin="round"/>'
      + `<path d="${sail}" fill="${c}" stroke="${shade(c, -0.42)}" stroke-width=".6" stroke-linejoin="round"/>`
      + `<path d="${sail}"${OV}/><path d="M-5.8,-27.6 L-6.3,-7" stroke="${shade(c, -0.3)}" stroke-width=".42"/></g>`;
  };
  const boatFront = () => '<g class="boatf"><path d="M-21,-7 L21,-7 L14.5,5 L-14.5,5 Z" fill="#f7f2e7" stroke="#6b5a44" stroke-width=".72" stroke-linejoin="round"/>'
    + '<path d="M-21,-7 L21,-7 L19.4,-4.2 L-19.4,-4.2 Z" fill="#fffdf7"/><path d="M-14.5,5 L-7,-7 M14.5,5 L7,-7" stroke="#cfc4ae" stroke-width=".6"/><path d="M-7,-7 L0,3.4 L7,-7" fill="none" stroke="#d9cfbd" stroke-width=".55"/>'
    + '<path d="M-14.5,5 L14.5,5 L13.6,3.4 L-13.6,3.4 Z" fill="#ddd3c0"/>'
    + '<g transform="translate(5,-6)"><g class="oar"><line x1="0" y1="0" x2="-15" y2="14" stroke="#d6bb8e" stroke-width="1.5" stroke-linecap="round"/><path d="M-15,14 L-19.6,17.8 L-16.4,19.4 Z" fill="#e2cba2" stroke="#9c7a4a" stroke-width=".3"/></g></g></g>';

  // ---------- flagi-szpilki drużyn (budowy) ----------
  // Krawiecka szpilka wbita w podłoże, pod szklaną główką próbka materiału w kolorze drużyny z ząbkowanymi brzegami
  // i fastrygą. Próbka w grupie cloth (powiewa wokół miejsca przypięcia), szpilka i główka wypiekają się z budową.
  const swatch = (W, H) => `M0,0 L${W},0 L${L(pinked([W, 0], [W, H], 1.6, -0.9))} L${L(pinked([W, H], [0, H], 1.6, -0.9))} Z`;
  function flag(gx, gy, z, color, h = 26) {
    const c = okColor(color);
    const b = iso(gx, gy, z);
    const t = iso(gx, gy, z + h);
    const W = 15;
    const H = 10.6;
    const s = swatch(W, H);
    return `<path d="M${xy(b)} L${xy(t)}" stroke="#7d796f" stroke-width="1.3" stroke-linecap="round"/><path d="M${r2(b[0] + 0.35)},${r2(b[1] - 1)} L${r2(t[0] + 0.35)},${r2(t[1] + 1)}" stroke="#efece4" stroke-width=".4"/>`
      + at([t[0], t[1] + 2.6], `<g class="cloth"><path d="${s}" fill="${c}" stroke="${shade(c, -0.42)}" stroke-width=".6" stroke-linejoin="round"/><path d="${s}" fill="url(#n-fd)"/><rect x="1.5" y="1.5" width="${W - 3.6}" height="${r2(H - 3.6)}" fill="none" stroke="#f8eedb" stroke-width=".55" stroke-dasharray="1.3 1" stroke-opacity=".9"/></g>`)
      + `<circle cx="${r2(t[0])}" cy="${r2(t[1])}" r="2.3" fill="url(#n-pin)" stroke="#8c3f31" stroke-width=".45"/>`;
  }
  // Wysoka flaga-szpilka za stołem planów: szersza próbka 22×18 z fastrygą i przyszytym guzikiem.
  function standard(gx, gy, z, color, h = 48) {
    const c = okColor(color);
    const cd = shade(c, -0.42);
    const b = iso(gx, gy, z);
    const t = iso(gx, gy, z + h);
    const W = 22;
    const H = 18;
    const s = swatch(W, H);
    return `<path d="M${xy(b)} L${xy(t)}" stroke="#7d796f" stroke-width="2" stroke-linecap="round"/><path d="M${r2(b[0] + 0.5)},${r2(b[1] - 1)} L${r2(t[0] + 0.5)},${r2(t[1] + 1.5)}" stroke="#efece4" stroke-width=".55"/>`
      + at([t[0], t[1] + 3.6], `<g class="cloth"><path d="${s}" fill="${c}" stroke="${cd}" stroke-width=".7" stroke-linejoin="round"/><path d="${s}" fill="url(#n-fd)"/><rect x="2" y="2" width="${W - 5}" height="${H - 5}" fill="none" stroke="#f8eedb" stroke-width=".7" stroke-dasharray="1.6 1.2" stroke-opacity=".9"/>${button(W * 0.7, H * 0.64, 2.3, cd)}</g>`)
      + `<circle cx="${r2(t[0])}" cy="${r2(t[1])}" r="3.2" fill="url(#n-pin)" stroke="#8c3f31" stroke-width=".5"/>`;
  }

  // ---------- płomień świecy (ogień z kontraktu miejsc: klasy fl, f2, f3 migoczą w style.css) ----------
  function fire(p, k = 1) {
    return at(p, `<g transform="scale(${k})"><path class="fl" d="M-3.4,0 C-3.9,-4.2 -1.2,-7.6 0,-13.5 C1.2,-7.6 3.9,-4.2 3.4,0 Q0,1.8 -3.4,0 Z" fill="#f29a52"/>`
      + '<path class="fl f2" d="M-2.2,0 C-2.5,-3.2 -.6,-5.8 .2,-9.6 C1.1,-5.8 2.6,-3.2 2.2,0 Q0,1.2 -2.2,0 Z" fill="#ffd27a"/>'
      + '<path class="fl f3" d="M-1,0 C-1.2,-1.8 -.2,-3.2 .2,-5.2 C.8,-3.2 1.2,-1.8 1,0 Q0,.6 -1,0 Z" fill="#fff6dc"/></g>');
  }

  // ---------- Plac pod Lampą (pomnik na agorze) ----------
  // A.monument(x0, y0): środek placu w (x0 + 1, y0 + 1) (silnik woła (22.5, 22.5) i blokuje pola 22..24).
  // Kawałek ground: okrągły różowy dywan z frędzlami i wtkanym znakiem KIS (przechylony kwadrat z trzech pasów),
  // ciepła plama światła lampy i miękki cień klosza. Kawałek lampy: ciężka podstawa i słupek z orzecha w prawym
  // tylnym rogu bloku, mosiężny przegub, łuk nad środek dywanu; z końca łuku sznur z koralowym kloszem w grupie
  // sway (kołysze się wokół końca łuku, zawsze — przy placu nie ma .loc). Reszta wypieka się do bitmapy.
  // Słupek stoi w prawym tylnym rogu (24,8; 22,2), bo z rogu tylnego łuk byłby w rzucie pionową kreską za kloszem.
  // themes/naparstkowo/monument.js wczytuje się po tym pliku: jeśli przypisze własne A.monument, wygrywa.
  function monument(x0, y0) {
    const cx = x0 + 1;
    const cy = y0 + 1;
    const [Cx, Cy] = iso(cx, cy);
    const R = 2.6;
    const rx = R * 45.25;
    const ry = R * 22.63;
    const E = (k, dx = 0, dy = 0) => `M${r2(Cx + dx - rx * k)},${r2(Cy + dy)}a${r2(rx * k)},${r2(ry * k)} 0 1,0 ${r2(2 * rx * k)},0a${r2(rx * k)},${r2(ry * k)} 0 1,0 ${r2(-2 * rx * k)},0`;
    // frędzle: krótkie kreski na obwodzie, na zewnątrz
    let fr = '';
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2;
      const ex = Math.cos(a) * rx;
      const ey = Math.sin(a) * ry;
      const nl = Math.hypot(ex / rx ** 2, ey / ry ** 2) || 1;
      const nx = ex / rx ** 2 / nl;
      const ny = ey / ry ** 2 / nl;
      fr += `M${r2(Cx + ex - nx * 0.6)},${r2(Cy + ey - ny * 0.6)} l${r2(nx * 4)},${r2(ny * 4)}`;
    }
    // znak KIS wtkany w dywan: kwadrat 2,4 pola obrócony o 45° do siatki (pasy leżą poziomo na ekranie) i 8°,
    // trzy równe pasy (koral u góry, malina, fiolet), kremowe przerwy; kolory przygaszone jak w wełnie
    const th = (8 * Math.PI) / 180;
    const U = [45.25 * Math.cos(th), 22.63 * Math.sin(th)];
    const V = [-45.25 * Math.sin(th), 22.63 * Math.cos(th)];
    const P = (s, t) => [Cx + U[0] * s + V[0] * t, Cy - 6 + U[1] * s + V[1] * t];
    const a = 1.2;
    const g = 0.05;
    // pas znaku: wełna (trzy jaśniejsze nitki wątku wzdłuż pasa)
    const band = (t0, t1, c) => {
      let w = '';
      for (const f of [0.25, 0.5, 0.75]) w += `M${xy(P(-a + 0.06, t0 + (t1 - t0) * f))} L${xy(P(a - 0.06, t0 + (t1 - t0) * f))}`;
      return `<path d="M${xy(P(-a, t0))} L${xy(P(a, t0))} L${xy(P(a, t1))} L${xy(P(-a, t1))} Z" fill="${c}"/><path d="${w}" stroke="#fff6ee" stroke-width=".7" stroke-dasharray="2.2 1.4" opacity=".28"/>`;
    };
    const step = (2 * a) / 3;
    const rug = `<path d="${E(1.03, -7, 4)}" fill="rgba(90,68,98,.16)"/>`
      + `<path d="${fr}" stroke="#f3eadc" stroke-width="1.15" stroke-linecap="round"/>`
      + `<path d="${E(1)}" fill="#f1d9cf" stroke="#d7b2a4" stroke-width=".9"/>`
      + `<path d="${E(0.9)}" fill="none" stroke="#e5c3b5" stroke-width="3.6"/><path d="${E(0.9)}" fill="none" stroke="#f8e9e0" stroke-width="1.1" stroke-dasharray="1.4 2.2"/>`
      + `<path d="${E(0.97)} ${E(0.75)} ${E(0.58)} ${E(0.41)}" fill="none" stroke="#e7cabd" stroke-width="1" stroke-dasharray="1 2.4" opacity=".75"/>`
      + `<path d="${E(0.83)} ${E(0.66)} ${E(0.5)}" fill="none" stroke="#fbece4" stroke-width=".9" stroke-dasharray=".8 2.6" opacity=".8"/>`
      + `<path d="M${xy(P(-a - 0.07, -a - 0.07))} L${xy(P(a + 0.07, -a - 0.07))} L${xy(P(a + 0.07, a + 0.07))} L${xy(P(-a - 0.07, a + 0.07))} Z" fill="#f6eadb" stroke="#e2c6b8" stroke-width=".8" stroke-linejoin="round"/>`
      + band(-a, -a + step - g, '#ee8b79') + band(-a + step + g, a - step - g, '#c76aa2') + band(a - step + g, a, '#8a66a6')
      + `<ellipse cx="${r2(Cx)}" cy="${r2(Cy - 4)}" rx="78" ry="38" fill="url(#n-mon-pool)"/>`
      + `<ellipse cx="${r2(Cx - 24)}" cy="${r2(Cy + 6)}" rx="26" ry="9" fill="rgba(90,68,98,.12)"/>`
      // cień słupka i łuku: od stopy lampy w lewo (słońce z prawej), zwęża się i blednie
      + `<linearGradient id="n-mon-armsh" gradientUnits="userSpaceOnUse" x1="${r2(Cx + 82)}" y1="0" x2="${r2(Cx - 44)}" y2="0"><stop offset="0" stop-color="#5a4462" stop-opacity=".2"/><stop offset=".55" stop-color="#5a4462" stop-opacity=".1"/><stop offset="1" stop-color="#5a4462" stop-opacity="0"/></linearGradient>`
      + `<path d="M${r2(Cx + 82)},${r2(Cy - 2.6)} L${r2(Cx - 44)},${r2(Cy + 0.2)} L${r2(Cx - 44)},${r2(Cy + 1.8)} L${r2(Cx + 82)},${r2(Cy + 3.2)} Z" fill="url(#n-mon-armsh)"/>`;

    // lampa: podstawa i słupek w prawym tylnym rogu bloku, przegub, łuk nad środek dywanu
    const [Bx, By] = iso(cx + 1.3, cy - 1.3);
    const J = [Bx, By - 152];
    const T = [Cx, Cy - 163];
    const arcD = `M${xy(J)} C${r2(J[0] - 4)},${r2(J[1] - 34)} ${r2(T[0] + 36)},${r2(T[1] - 30)} ${xy(T)}`;
    let lamp = `<ellipse cx="${r2(Bx)}" cy="${r2(By)}" rx="14" ry="7" fill="#4a2f1c"/>`
      + `<path d="M${r2(Bx - 14)},${r2(By)} L${r2(Bx - 14)},${r2(By - 6)} A14,7 0 0,1 ${r2(Bx + 14)},${r2(By - 6)} L${r2(Bx + 14)},${r2(By)} A14,7 0 0,1 ${r2(Bx - 14)},${r2(By)} Z" fill="url(#n-mon-wood)" stroke="${INK}" stroke-width=".8"/>`
      + `<ellipse cx="${r2(Bx)}" cy="${r2(By - 6)}" rx="14" ry="7" fill="#8a5d3c" stroke="${INK}" stroke-width=".8"/><ellipse cx="${r2(Bx)}" cy="${r2(By - 6)}" rx="10.5" ry="5.2" fill="none" stroke="#e0b860" stroke-width="1"/>`
      + `<rect x="${r2(Bx - 2.6)}" y="${r2(J[1])}" width="5.2" height="${r2(By - 6 - J[1])}" fill="url(#n-mon-wood)" stroke="${INK}" stroke-width=".8"/>`
      + `<path d="M${r2(Bx + 1.1)},${r2(J[1] + 6)} L${r2(Bx + 1.1)},${r2(By - 10)}" stroke="#b98a62" stroke-width=".9" stroke-opacity=".7"/>`
      + `<path d="${arcD}" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="${arcD}" fill="none" stroke="#7a5235" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M${r2(J[0] - 0.8)},${r2(J[1] - 3)} C${r2(J[0] - 4.6)},${r2(J[1] - 34.6)} ${r2(T[0] + 35.4)},${r2(T[1] - 31.4)} ${r2(T[0] + 2)},${r2(T[1] - 1.6)}" fill="none" stroke="#b98a62" stroke-width="1" stroke-linecap="round" opacity=".8"/>`
      + `<circle cx="${r2(J[0])}" cy="${r2(J[1])}" r="4.4" fill="url(#n-mon-brass)" stroke="#5e3f17" stroke-width=".7"/><circle cx="${r2(J[0] + 0.6)}" cy="${r2(J[1] - 0.4)}" r="1.1" fill="#5e3f17" fill-opacity=".6"/>`
      + `<circle cx="${r2(T[0])}" cy="${r2(T[1])}" r="2.6" fill="url(#n-mon-brass)" stroke="#5e3f17" stroke-width=".6"/>`;
    // klosz na sznurze (żywy: sway): kopuła z koralowej emalii, mosiężna nasadka, ciepłe światło spod rantu
    const Lc = 22;
    const shadeSvg = `<path d="M0,0 L0,${Lc}" stroke="#3a2a22" stroke-width="1.1"/>`
      + `<ellipse cx="0" cy="${Lc + 28.5}" rx="24" ry="6" fill="url(#n-mon-bulb)"/>`
      + `<path d="M-29,${Lc + 26} C-29.4,${Lc + 9} -15,${Lc + 2.6} 0,${Lc + 2.6} C15,${Lc + 2.6} 29.4,${Lc + 9} 29,${Lc + 26} Q0,${Lc + 33.5} -29,${Lc + 26} Z" fill="url(#n-mon-shade)" stroke="#8a3a2a" stroke-width=".95" stroke-linejoin="round"/>`
      + `<path d="M-28.6,${Lc + 25} Q0,${Lc + 32} 28.6,${Lc + 25}" fill="none" stroke="#c4553f" stroke-width="1.6" stroke-opacity=".7"/>`
      + `<path d="M-25.5,${Lc + 27.4} Q0,${Lc + 33} 25.5,${Lc + 27.4} Q0,${Lc + 31.2} -25.5,${Lc + 27.4} Z" fill="#fff1d8" fill-opacity=".9"/>`
      + `<ellipse cx="9.5" cy="${Lc + 10}" rx="11" ry="4.2" fill="#ffe0d4" fill-opacity=".42" transform="rotate(20 9.5 ${Lc + 10})"/>`
      + `<path d="M12,${Lc + 6.2} C19,${Lc + 8.6} 23.6,${Lc + 14} 24.6,${Lc + 21}" fill="none" stroke="#ffd3c4" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".75"/>`
      + `<rect x="-3.4" y="${Lc - 1.4}" width="6.8" height="4.6" rx="1.2" fill="url(#n-mon-brass)" stroke="#5e3f17" stroke-width=".6"/>`;
    lamp += `<g transform="translate(${xy(T)})"><g class="sway">${shadeSvg}</g></g>`;
    return [{ ground: true, s: rug }, { d: x0 + y0 + 2, s: lamp }];
  }

  // ---------- definicje (prefiks n-; kierunkowe mają bliźniaka -m dla postaci odbitej w lewo, figure.css) ----------
  const stops = (a) => a.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op == null ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lin = (id, a, [x1, y1, x2, y2] = [0, 0, 1, 0]) => `<linearGradient id="n-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(a)}</linearGradient>`
    + `<linearGradient id="n-${id}-m" x1="${1 - x1}" y1="${y1}" x2="${1 - x2}" y2="${y2}">${stops(a)}</linearGradient>`;
  const rad = (id, a, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="n-${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(a)}</radialGradient>`;
  const N_DEFS = lin('sh', [[0, '#3a2440', 0.36], [0.34, '#3a2440', 0.12], [0.58, '#ffffff', 0], [0.86, '#fff8e8', 0.14], [1, '#fff8e8', 0.26]])
    + lin('ln', [[0, '#b8a483'], [0.3, '#d8cab0'], [0.6, '#ece2cd'], [0.88, '#f8f2e4'], [1, '#efe5d1']])
    + lin('br', [[0, '#5e3f17'], [0.18, '#8a6125'], [0.42, '#c3913e'], [0.62, '#e8c272'], [0.71, '#fbeab8'], [0.76, '#fffbe8'], [0.82, '#f3d58e'], [0.92, '#cc9a4b'], [1, '#a2732f']])
    + lin('rim', [[0, '#a87a34'], [0.3, '#d9ad5e'], [0.62, '#f2d48e'], [0.75, '#fff6dc'], [0.88, '#e9c57a'], [1, '#bb8c42']])
    // walce części obracanych i smukłych (SPEC postaci §2.7): oba brzegi ciemniejsze, jasny pas lekko z prawej —
    // lniany rękaw, lakierowany ołówek, stal szpilek; klosz lampki projektanta (koralowa emalia)
    + lin('cy', [[0, '#c2ad88'], [0.24, '#d9cbb0'], [0.6, '#f6efe1'], [0.8, '#efe6d3'], [1, '#c6b390']])
    + lin('pn', [[0, '#a8792c'], [0.3, '#d29d42'], [0.62, '#f0d391'], [0.82, '#dcae55'], [1, '#a37429']])
    + lin('st', [[0, '#5f5b54'], [0.4, '#8f8b82'], [0.68, '#f1eee6'], [0.84, '#aeaaa1'], [1, '#6a665e']])
    + lin('lp', [[0, '#c4533f'], [0.38, '#ec7a66'], [0.7, '#ffa590'], [0.84, '#ffc2b2'], [1, '#f08a74']])
    // statusy lalki (rig/parts/*.js, spec §B.1): cyna ubogiego, srebro i porcelana dostojnika, polerowany mosiądz
    // bogatego, masa perłowa guzików kamizelki
    + lin('tin', [[0, '#6f716d'], [0.3, '#8d8f8c'], [0.66, '#d8d9d3'], [0.8, '#b9bab4'], [1, '#6f716d']])
    + lin('ag', [[0, '#7c8086'], [0.28, '#b7bcc2'], [0.62, '#f4f6f8'], [0.76, '#ffffff'], [0.86, '#d3d7dc'], [1, '#8d9197']])
    + lin('br2', [[0, '#6e4a1a'], [0.18, '#9c6f2a'], [0.42, '#d6a64c'], [0.62, '#f6d98c'], [0.71, '#fff4cc'], [0.76, '#ffffff'], [0.82, '#fbe3a2'], [0.92, '#dcaa55'], [1, '#b07f35']])
    + lin('mop', [[0, '#d9d2e6'], [0.3, '#f4eef6'], [0.55, '#e3f1ee'], [0.75, '#fbf3e6'], [1, '#d6cfe0']])
    + '<linearGradient id="n-fd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1430" stop-opacity=".2"/><stop offset=".3" stop-color="#fffaeb" stop-opacity=".12"/><stop offset=".55" stop-color="#2a1430" stop-opacity=".08"/><stop offset=".8" stop-color="#fffaeb" stop-opacity=".14"/><stop offset="1" stop-color="#2a1430" stop-opacity=".22"/></linearGradient>'
    + rad('pin', [[0, '#ffe2d6'], [0.35, '#f6927f'], [1, '#c2533f']], 0.64, 0.32, 0.8) + rad('pin-m', [[0, '#ffe2d6'], [0.35, '#f6927f'], [1, '#c2533f']], 0.36, 0.32, 0.8)
    + rad('pinb', [[0, '#fff6dc'], [0.4, '#e4bd72'], [1, '#8a6125']], 0.64, 0.32, 0.8) + rad('pinb-m', [[0, '#fff6dc'], [0.4, '#e4bd72'], [1, '#8a6125']], 0.36, 0.32, 0.8)
    // guzik flagi postaci: wypukły krem, płytkie wgłębienie (ciemniejszy pierścień) i cień przy rancie
    + rad('bt', [[0, '#fffaf0'], [0.3, '#f6eddc'], [0.46, '#e2d3b8'], [0.56, '#efe3cc'], [0.86, '#ebdfc8'], [1, '#cdbb9b']], 0.6, 0.38, 0.72) + rad('bt-m', [[0, '#fffaf0'], [0.3, '#f6eddc'], [0.46, '#e2d3b8'], [0.56, '#efe3cc'], [0.86, '#ebdfc8'], [1, '#cdbb9b']], 0.4, 0.38, 0.72)
    + rad('spark', [[0, '#fffaf2', 0.95], [0.3, '#ffd2c2', 0.75], [0.62, '#f48270', 0.32], [1, '#f48270', 0]])
    + rad('lamp', [[0, '#fff3c8', 0.9], [0.45, '#ffe2a0', 0.45], [1, '#ffd88a', 0]])
    + rad('shd', [[0, '#4a3852', 0.42], [0.55, '#4a3852', 0.26], [1, '#4a3852', 0]])
    + rad('shd-a', [[0, '#e8705a', 0.82], [0.55, '#f48270', 0.55], [1, '#f48270', 0]])
    // poświata za klęczącym przy Fotelu Klienta (czeka na decyzję): ciepła biel, widoczna na chodniku w paski KIS
    + rad('halo', [[0, '#fffaf0', 0.95], [0.5, '#fff0d8', 0.62], [0.8, '#ffe2c4', 0.22], [1, '#ffe2c4', 0]])
    // para z żelazka i kłęby dymu (klasa smoke z rdzenia): ciepła biel papieru; dym świecy w Drzemkowni szarawy
    + rad('puff', [[0, '#fffaf0', 0.92], [0.42, '#f6eee0', 0.55], [0.75, '#eadfcd', 0.18], [1, '#e6dac6', 0]])
    + rad('puffc', [[0, '#efe8de', 0.8], [0.42, '#ded4c8', 0.45], [0.75, '#cfc4b8', 0.14], [1, '#cbc0b2', 0]])
    // lampa KISera
    + '<linearGradient id="n-mon-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4f3220"/><stop offset=".45" stop-color="#7a5235"/><stop offset=".78" stop-color="#9a6c47"/><stop offset="1" stop-color="#6e4a30"/></linearGradient>'
    + '<linearGradient id="n-mon-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c85a43"/><stop offset=".38" stop-color="#ec7a66"/><stop offset=".7" stop-color="#ffa08b"/><stop offset=".86" stop-color="#ffb5a3"/><stop offset="1" stop-color="#f08a74"/></linearGradient>'
    + rad('mon-brass', [[0, '#fff3c4'], [0.4, '#e4bd72'], [1, '#8a6125']], 0.62, 0.32, 0.8)
    + rad('mon-bulb', [[0, '#fff8de', 0.95], [0.5, '#ffe9b8', 0.55], [1, '#ffe9b8', 0]])
    + rad('mon-pool', [[0, '#fff0c8', 0.55], [0.5, '#ffe9b8', 0.24], [1, '#ffe9b8', 0]]);

  // npButton(cx, cy, r, rim): ten sam przyszyty guzik dla proporca budowy w structures.js (jeden rysunek, nie dwa).
  Object.assign(A, {
    flag, standard, boatBack, boatFront, fire, monument,
    npButton: button,
  });
  A.DEFS += N_DEFS;

  // Postać motywu: wektorowa lalka skrzata (rig/rig.js, window.NapRig na core/rig.js; docs/RIG.md). Silnik woła
  // render({ color, hero, toolKey, seed, vendor, model, effort, tier }) i tool(key) przy zmianie czynności (ładunek
  // w jedynym slocie <g class="tool np-load"> przed piersią). Dawnego rysunku (sprite, TOOLS) już nie ma: bez plików
  // lalki postać jest pusta (catalog.js wczytuje je zawsze razem z tym plikiem).
  const rig = () => (window.NapRig && typeof window.NapRig.render === 'function' ? window.NapRig : null);
  // Ładunki lalki wg czynności (spec C.3): przy noszeniu silnik bierze ładunek miejsca docelowego (pasmanteria: guzik
  // toczony obok, przystań: paczka); narzędzia pracy rysują klipy jako rekwizyty, więc pozostałe czynności nie niosą nic.
  const LOAD_OF = { treasury: 'button', harbor: 'parcel', forge: 'none', archive: 'none', drill: 'none', scribe: 'none', painter: 'none', site: 'none', camp: 'none', palace: 'none', sail: 'none', walk: 'none' };
  KISThemes.register('naparstkowo', {
    figure: {
      toolOf: LOAD_OF,
      tagLift: 66, // nad główką flagi-szpilki (wbita sięga ok. −61 u, rig/flag.js PLANT_PIN)
      // „zzz” nad głową śpiącego (spec C.14: kompromis dla projektanta i pomocnika, których głowy leżą w jednym punkcie)
      sleepHead: [-36, -12],
      // Na widoku całej mapy (k ≈ 0,4–0,6) skrzaty rosną do 1,5×, żeby dało się je znaleźć na jasnej podłodze;
      // od k ≈ 0,7 (przybliżenie) mają zwykły rozmiar. Przy pracy lalka wraca do zwykłej wielkości (rig.css, view.js).
      farScale: (k) => Math.min(1.5, Math.max(1, 0.68 / k)),
      tool: (key) => rig()?.tool(key) ?? '',
      render: (o = {}) => rig()?.render({ ...o, color: okColor(o.color) }) ?? '',
      legend: () => rig()?.legend?.() || null,
    },
    // Lampa na placu rzuca własne cienie na dywanie (wyżej) — bez cienia bloku pomnika z antyku na płótnie terenu.
    look: { monumentShadow: null },
  });
})();
