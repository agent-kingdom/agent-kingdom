'use strict';
// Naparstkowo: Fotel Klienta (miejsce „palace”). Pusty fotel-jajo z fioletowego bukle na trawertynowym podeście,
// przed nim półkoliste schodki i chodnik w pasach KIS, na którym klęczą skrzaty czekające na Twoją decyzję.
// Rysuje wspólnym zestawem miejsc window.NapKit (places/kit.js, wczytywany przed miejscami).
(() => {
  const K = window.NapKit;
  const { C } = K;
  const SHELL = '#7f549e'; // bukle fotela: fiolet KIS
  const SHELL_D = '#593c78';
  const SHELL_L = '#a07bbd';
  const INSIDE = '#a585c0';
  // prostokąt malowanego fotela względem środka stopy na podeście (px mapy): x, y, szerokość, wysokość
  const EGG_BOX = [-72.8, -179, 143.6, 176.9];
  // prostokąty malowanych drobiazgów (lampa, podnóżek, stolik z dzwonkiem, puf) względem narożnika działki; ustawia je
  // skrypt malowania z obrysu wektora
  const PROP_BOX = { lamp: [98.6, -35.5, 24.8, 101], stool: [-5.95, 78.2, 31.1, 28.4], bell: [9.98, 137.2, 21, 30.3], pouf: [-169.45, 111.7, 34.9, 28] };

  const GRAD = '<defs>'
    + K.wash('nap-palace-w', 7)
    + '<linearGradient id="nap-palace-sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1838" stop-opacity=".42"/><stop offset=".45" stop-color="#2a1838" stop-opacity=".1"/><stop offset=".8" stop-color="#fff4e8" stop-opacity=".14"/><stop offset="1" stop-color="#fff4e8" stop-opacity=".24"/></linearGradient>'
    + '<radialGradient id="nap-palace-in" cx=".6" cy=".7" r=".75"><stop offset="0" stop-color="#ffe4c4" stop-opacity=".5"/><stop offset=".45" stop-color="#f3d2c6" stop-opacity=".12"/><stop offset="1" stop-color="#4a2c52" stop-opacity=".5"/></radialGradient>'
    + '<radialGradient id="nap-palace-top" cx=".55" cy=".2" r=".55"><stop offset="0" stop-color="#fff4e8" stop-opacity=".3"/><stop offset="1" stop-color="#fff4e8" stop-opacity="0"/></radialGradient>'
    + '</defs>';

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, ell, path, stroke } = k;
    const roundGlass = (x, y) => ell([x, y], 3.2, 3.4, 'url(#nap-kit-win)', stroke(C.walnutS, 0.6));
    const pieces = [];
    // Część rysunku od pozycji i do końca: malowany duszek (img/nsa-s-<name>.webp, prostokąt PROP_BOX względem narożnika
    // działki) albo wektor w znaczniku data-nsa (z niego skrypt robi wzór do malowania).
    const [ox, oy] = P(0, 0);
    const mark = (str, i, name, under = '') => str.slice(0, i) + (K.hasSprite?.(name) ? under + K.spriteRect(name, ox + PROP_BOX[name][0], oy + PROP_BOX[name][1], PROP_BOX[name][2], PROP_BOX[name][3]) : `<g data-nsa="${name}">${str.slice(i)}</g>`);

    // ---------- ziemia: cienie i chodnik w pasy KIS, na którym klęczą proszący ----------
    let g = k.cast(0.05, 0.05, 4.95, 5.95, 22, 0.18);
    g += k.rug(5.96, 0.42, 0.98, 5.16, { c: C.paper, border: C.linenL, stripes: [C.coral, C.rasp, C.violet], along: 'y', bw: 0.08, gap: 0.035 });
    g += k.plantShadow(5.5, 0.45, 0.9) + k.plantShadow(5.5, 5.6, 0.85) + k.plantShadow(0.62, 6.5, 1.2);
    pieces.push({ ground: true, s: g });

    // ---------- podest z trawertynu, fotel-jajo, półkoliste schodki ----------
    let s = K.DEFS + GRAD;
    // dwa stopnie podestu (dolny szerszy z przodu-lewej, prawa ściana równa: przy niej schodki)
    let dais = k.slab(0, 0, 5, 6, 10, C.trav, 0, 0.45, { lw: 1.3, iw: 0.6, ink: C.ink, mat: 'trav' });
    dais += k.slab(0.32, 0.3, 4.68, 5.4, 10, C.trav, 10, 0.4, { lw: 1.1, iw: 0.6, ink: C.ink, topAmt: 0.06, mat: 'trav' });
    s += `<g filter="url(#nap-palace-w)">${dais}</g>`;
    // fugi płyt i dziurki trawertynu na wierzchu
    {
      const R = k.rng(31);
      let d = '';
      for (let gx = 1.4; gx < 4.7; gx += 1.6) d += `M${k.pts([P(gx, 0.65, 20)])}L${k.pts([P(gx, 5.35, 20)])}`;
      for (let gy = 1.3; gy < 5.6; gy += 1.1) d += `M${k.pts([P(0.65, gy, 20)])}L${k.pts([P(4.7, gy, 20)])}`;
      s += `<path d="${d}" fill="none" stroke="${C.grout}" stroke-width=".7" stroke-opacity=".75"/>`;
      for (let i = 0; i < 46; i++) {
        const p = P(0.6 + R() * 4, 0.55 + R() * 4.9, 20);
        s += ell(p, 0.5 + R() * 1.1, 0.3 + R() * 0.3, C.pit, ' opacity=".55"');
      }
      for (let i = 0; i < 26; i++) {
        const t = 0.4 + R() * 4.3;
        const zz = 2 + R() * 6;
        s += ell(P(t, 6, zz), 0.6 + R() * 0.8, 0.35, C.pit, ' opacity=".5"');
      }
    }
    // lampa podłogowa z kremowym kloszem za fotelem (tylny prawy narożnik podestu)
    const s0 = s.length;
    {
      const [lx, ly] = P(4.25, 0.78, 20);
      s += k.ao(4.25, 0.78, 12, 5, 0.3, 20) + k.cyl(4.25, 0.78, 0.2, 2.5, C.brass, 20, { lw: 0.6, mat: 'brass' });
      s += `<path d="M${n1(lx)},${n1(ly - 2)} V${n1(ly - 74)}" stroke="${C.brassS}" stroke-width="2.2"/><path d="M${n1(lx + 0.6)},${n1(ly - 3)} V${n1(ly - 73)}" stroke="${C.brassL}" stroke-width=".6"/>`;
      s += ell([lx, ly - 88], 26, 12, 'url(#nap-kit-glow)');
      s += `<path d="M${n1(lx - 9)},${n1(ly - 74)} L${n1(lx - 7)},${n1(ly - 94)} L${n1(lx + 7)},${n1(ly - 94)} L${n1(lx + 9)},${n1(ly - 74)} Z" fill="${C.linenL}" stroke="${C.ink}" stroke-width=".8"/>`;
      s += `<path d="M${n1(lx - 9)},${n1(ly - 74)} L${n1(lx - 7)},${n1(ly - 94)} L${n1(lx - 2)},${n1(ly - 94)} L${n1(lx - 3)},${n1(ly - 74)} Z" fill="rgba(90,68,98,.16)"/>`;
      s += ell([lx, ly - 74], 9, 2.6, C.bulb, stroke(C.line, 0.5)) + ell([lx, ly - 94], 7, 2, C.linen, stroke(C.line, 0.5));
    }
    s = mark(s, s0, 'lamp', k.ao(4.25, 0.78, 12, 5, 0.3, 20));
    // cień fotela na podeście (w lewo) i stopa obrotowa z mosiądzu
    const EX = 2.35;
    const EY = 2.75;
    s += ell(P(EX - 0.7, EY + 0.9, 20), 74, 26, `rgba(${K.SHADOW},.2)`) + k.ao(EX, EY, 30, 12, 0.3, 20);
    s += k.cyl(EX, EY, 0.62, 3, C.brass, 20, { lw: 0.8, mat: 'brass' }) + k.cyl(EX, EY, 0.24, 14, C.brass, 23, { side: C.brass, lw: 0.8, mat: 'brass' });

    // fotel-jajo: skorupa, nubki bukle, okrągłe okienka, drzwiczki, otwór z wnętrzem, siedzisko i poduszki
    {
      const [cx, cy] = P(EX, EY, 34);
      const X = (v) => n1(cx + v);
      const Y = (v) => n1(cy + v);
      const sx = 1.16;
      const sy = 0.97;
      const pt = (a, b) => `${X(a * sx)},${Y(b * sy)}`;
      const shell = `M${pt(-58, -6)} C${pt(-72, -70)} ${pt(-40, -168)} ${pt(4, -170)} C${pt(52, -168)} ${pt(74, -96)} ${pt(62, -24)} C${pt(54, 6)} ${pt(20, 14)} ${pt(-8, 12)} C${pt(-34, 10)} ${pt(-54, 4)} ${pt(-58, -6)} Z`;
      const open = `M${pt(-18, -18)} C${pt(-26, -70)} ${pt(-6, -140)} ${pt(22, -142)} C${pt(54, -138)} ${pt(62, -80)} ${pt(52, -30)} C${pt(44, -6)} ${pt(18, 0)} ${pt(-2, -4)} C${pt(-12, -6)} ${pt(-17, -10)} ${pt(-18, -18)} Z`;
      let e = `<defs><clipPath id="nap-palace-clip"><path d="${shell}"/></clipPath></defs>`;
      e += path(shell, SHELL) + k.matPath(shell, 'boucle') + path(shell, 'url(#nap-palace-sh)') + path(shell, 'url(#nap-palace-top)');
      // nubki bukle: jasne i ciemne kropki na skorupie (przycięte do skorupy, poza otworem)
      let nubs = '';
      for (let i = 0; i < 250; i++) {
        const a = (i * 2.399) % (Math.PI * 2);
        const r = Math.sqrt((i + 0.5) / 250);
        const x = -2 + Math.cos(a) * r * 66;
        const y = -80 + Math.sin(a) * r * 92;
        if ((x - 20) ** 2 / 41 ** 2 + (y + 72) ** 2 / 74 ** 2 < 1) continue;
        nubs += `<circle cx="${X(x * sx)}" cy="${Y(y * sy)}" r="${(0.9 + (i % 3) * 0.35).toFixed(2)}" fill="${i % 2 ? SHELL_L : SHELL_D}" opacity="${i % 2 ? 0.5 : 0.32}"/>`;
      }
      e += `<g clip-path="url(#nap-palace-clip)">${nubs}</g>`;
      // wargi otworu (jaśniejszy, gruby brzeg bukle), wnętrze z ciepłym światłem
      e += path(open, 'none', stroke('#9a75b8', 6));
      e += path(open, INSIDE) + k.matPath(open, 'boucle', 'V', ' opacity=".7"') + path(open, 'url(#nap-palace-in)');
      // siedzisko z kremowego bukle, poduszka koralowa i mała malinowa
      const seat = `M${pt(-14, -26)} C${pt(-4, -46)} ${pt(46, -48)} ${pt(54, -30)} C${pt(48, -10)} ${pt(4, -6)} ${pt(-14, -26)} Z`;
      e += path(seat, C.boucle) + k.matPath(seat, 'boucle') + path(seat, 'url(#nap-palace-sh)', ' opacity=".55"');
      for (let i = 0; i < 26; i++) {
        const t = i / 26;
        e += `<circle cx="${X((-6 + t * 54) * sx)}" cy="${Y(-30 + Math.sin(t * 9) * 4 - t * 4)}" r=".8" fill="${C.nub}" fill-opacity=".6"/>`;
      }
      e += path(seat, 'none', stroke(C.line, 0.7));
      const pillow = `M${pt(-8, -42)} C${pt(-6, -72)} ${pt(18, -74)} ${pt(23, -50)} C${pt(15, -38)} ${pt(0, -36)} ${pt(-8, -42)} Z`;
      e += path(pillow, C.coral) + k.matPath(pillow, 'linen') + path(pillow, 'url(#nap-palace-sh)', ' opacity=".5"') + path(pillow, 'none', stroke(shade(C.coral, -0.4), 0.6));
      const small = `M${pt(26, -46)} C${pt(26, -64)} ${pt(44, -66)} ${pt(46, -48)} C${pt(40, -40)} ${pt(31, -40)} ${pt(26, -46)} Z`;
      e += path(small, C.rasp) + k.matPath(small, 'linen') + path(small, 'none', stroke(shade(C.rasp, -0.4), 0.6));
      let egg = `<g filter="url(#nap-palace-w)">${e}</g>`;
      // kreska: obrys skorupy (gruby, czytelny przy całej mapie) i otworu
      egg += path(shell, 'none', stroke(C.ink, 1.5)) + path(open, 'none', stroke(C.line, 0.8));
      let w = '';
      // okrągłe okienka z ciepłym światłem po lewej (w cieniu), skrzynka z kwiatkami, drzwiczki u dołu
      w += k.roundWin([cx - 40 * sx, cy - 116 * sy], 8.5, 9.5);
      w += k.roundWin([cx - 47 * sx, cy - 66 * sy], 7, 8);
      {
        const bx = cx - 47 * sx;
        const by = cy - 54 * sy;
        w += `<path d="M${n1(bx - 10)},${n1(by)} h20 l-1.5,5 h-17 Z" fill="${C.walnut}" stroke="${C.ink}" stroke-width=".6"/>`;
        for (let i = 0; i < 7; i++) w += `<circle cx="${n1(bx - 8 + i * 2.7)}" cy="${n1(by - 1.2 - (i % 2) * 1.4)}" r="1.5" fill="${[C.blush, C.boucleL, C.leafL, C.coral][i % 4]}"/>`;
        w += `<path d="M${n1(bx + 6)},${n1(by + 5)} q2,5 -1,9" fill="none" stroke="${C.leafL}" stroke-width=".9"/>`;
      }
      {
        // drzwiczki z desek pod siedziskiem (dom skrzatów w fotelu), z mosiężną gałką i wycieraczką
        const dx = cx - 32 * sx;
        const dy = cy + 6;
        const arch = `M${n1(dx - 9)},${n1(dy)} V${n1(dy - 15)} A9,9 0 0 1 ${n1(dx + 9)},${n1(dy - 15)} V${n1(dy)} Z`;
        w += `<path d="M${n1(dx - 11.5)},${n1(dy)} V${n1(dy - 15)} A11.5,11.5 0 0 1 ${n1(dx + 11.5)},${n1(dy - 15)} V${n1(dy)} Z" fill="${C.walnutL}" stroke="${C.ink}" stroke-width=".7"/>`;
        w += path(arch, C.walnut) + `<path d="M${n1(dx - 3)},${n1(dy)} V${n1(dy - 22)} M${n1(dx + 3)},${n1(dy)} V${n1(dy - 22)}" stroke="${C.walnutS}" stroke-width=".6"/>`;
        w += `<circle cx="${n1(dx + 5.5)}" cy="${n1(dy - 10)}" r="1.2" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>` + roundGlass(dx, dy - 17);
      }
      egg += w;
      // Malowany fotel (img/nsa-s-egg.webp, ten sam obrys co wektor: prostokąt EGG_BOX względem stopy) albo wektor.
      // data-nsa: znacznik bryły fotela dla skryptu, który robi z wektora wzór do malowania.
      const [ex, ey] = P(EX, EY, 20);
      s += K.hasSprite?.('egg') ? K.spriteRect('egg', ex + EGG_BOX[0], ey + EGG_BOX[1], EGG_BOX[2], EGG_BOX[3]) : `<g data-nsa="egg">${egg}</g>`;
      // wycieraczka przed drzwiczkami
      s += k.onT(EX - 0.86, EY + 0.4, 20.4, `<rect x="0" y="0" width="16" height="9" rx="1.5" fill="${C.juteS}" stroke="${C.line}" stroke-width=".5"/><path d="M2,2.5 H14 M2,4.5 H14 M2,6.5 H14" stroke="${C.jute}" stroke-width=".7"/>`);
      // ciepła poświata w pustym fotelu: pulsuje, gdy ktoś czeka na decyzję (glow tylko przy .active)
      s += ell([cx + 20 * sx, cy - 44 * sy], 30, 26, 'url(#nap-kit-glow)', ' class="glow"');
    }
    // podnóżek z bukle przed fotelem i stos albumów z sukulentem na przednim narożniku podestu
    const s1 = s.length;
    s += k.ao(3.85, 3.55, 22, 9, 0.28, 20) + k.cyl(3.85, 3.55, 0.36, 12, C.boucle, 20, { lw: 1, ink: C.ink, mat: 'boucle' });
    {
      const [fx, fy] = P(3.85, 3.55, 32);
      for (let i = 0; i < 22; i++) s += `<circle cx="${n1(fx - 14 + (i * 7.3) % 28)}" cy="${n1(fy + 4 + ((i * 3.1) % 7))}" r=".9" fill="${C.nub}" fill-opacity=".7"/>`;
      s += ell([fx + 3, fy - 1.5], 7, 3, 'rgba(255,250,236,.5)');
    }
    s = mark(s, s1, 'stool', k.ao(3.85, 3.55, 22, 9, 0.28, 20));
    s += k.books(0.62, 4.78, 0.5, 0.36, [[C.sage, 4], [C.blush, 3.5], [C.oat, 4]], 20) + k.pot(0.88, 4.96, 'succulents', 0.55, 31.5, 8);
    // półkoliste schodki z trawertynu ku klęczącym (przed prawą ścianą podestu)
    let st = '';
    for (const [r, z, h] of [[1.0, 0, 7], [0.72, 7, 7], [0.44, 14, 6]]) st += k.prism(k.arcPlan(5.0, 3.0, r, -90, 90, 14), h, C.travL, z, { lw: 1, iw: 0.5, ink: C.ink, ao: false, mat: 'trav' });
    s += `<g filter="url(#nap-palace-w)">${st}</g>`;
    pieces.push({ d: D(2.5, 3), s });

    // ---------- stolik z mosiężnym dzwonkiem (przywołanie klientki) ----------
    {
      let t = k.table(5.42, 4.78, 0.2, 15);
      const [bx, by] = P(5.42, 4.78, 15);
      t += `<path d="M${n1(bx - 5.4)},${n1(by)} C${n1(bx - 5.4)},${n1(by - 7)} ${n1(bx + 5.4)},${n1(by - 7)} ${n1(bx + 5.4)},${n1(by)} Z" fill="url(#nap-kit-brass)" stroke="${C.brassD}" stroke-width=".6"/>`;
      t += ell([bx, by], 6.4, 1.8, C.brassS, stroke(C.brassD, 0.5)) + `<rect x="${n1(bx - 0.8)}" y="${n1(by - 9.2)}" width="1.6" height="2.6" fill="${C.brassS}"/>` + `<circle cx="${n1(bx)}" cy="${n1(by - 9.6)}" r="1.4" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>`;
      t += ell([bx + 2, by - 4.4], 1.4, 0.8, C.spec, ' opacity=".8"');
      pieces.push({ d: D(5.42, 4.78), s: mark(t, 0, 'bell', k.ao(5.42, 4.78, 0.2 * 46, 0.2 * 21, 0.28)) });
    }
    // ---------- sansewierie w kremowych donicach po bokach schodków ----------
    pieces.push({ d: D(5.5, 0.45), s: k.pot(5.5, 0.45, 'sansevieria', 1.05, 0, 3) });
    pieces.push({ d: D(5.5, 5.6), s: k.pot(5.5, 5.6, 'sansevieria', 0.95, 0, 5) });
    // ---------- przód z lewej (dąb): monstera, puf z czasopismem, sukulenty ----------
    pieces.push({ d: D(0.62, 6.5), s: k.pot(0.62, 6.5, 'monstera', 1.15, 0, 2) });
    {
      let p = k.ao(1.75, 6.5, 22, 8, 0.28) + k.cyl(1.75, 6.5, 0.34, 11, C.oat, 0, { lw: 0.9, mat: 'boucle' });
      const [cx, cy] = P(1.75, 6.5, 11);
      for (let i = 0; i < 18; i++) p += `<circle cx="${n1(cx - 14 + (i % 9) * 3.4)}" cy="${n1(cy + 3 + Math.floor(i / 9) * 3.6)}" r="1" fill="${C.nub}" fill-opacity=".7"/>`;
      p += k.onT(1.62, 6.36, 11.2, `<rect x="0" y="0" width="13" height="9" fill="${C.paper}" stroke="${C.line2}" stroke-width=".5"/><rect x="1.5" y="1.5" width="5" height="6" fill="${C.sage}"/><path d="M8,2 h4 M8,4 h4 M8,6 h3" stroke="${C.line2}" stroke-width=".4"/>`);
      pieces.push({ d: D(1.75, 6.5), s: mark(p, 0, 'pouf', k.ao(1.75, 6.5, 22, 8, 0.28)) });
    }
    pieces.push({ d: D(2.6, 6.55), s: k.pot(2.6, 6.55, 'succulents', 1, 0, 4) });
    return pieces;
  }

  (window.Places = window.Places || {}).palace = {
    name: 'Fotel Klienta',
    sub: 'czekają na Twoją decyzję',
    plot: [7, 7],
    ground: [{ rect: [5, 0, 2, 7], type: 'paved' }, { rect: [3, 6, 2, 1], type: 'paved' }, { rect: [0, 6, 3, 1], type: 'grass' }],
    block: [[0, 0, 5, 6], [5, 0, 1, 6], [0, 6, 3, 1]],
    door: [6, 6],
    // klęczący na chodniku przed schodkami, twarzą do fotela; najpierw środek, potem na boki co pole
    spots: [
      { x: 6.35, y: 3.0, face: -1, act: 'palace' },
      { x: 6.35, y: 2.0, face: -1, act: 'palace' },
      { x: 6.35, y: 4.0, face: -1, act: 'palace' },
      { x: 6.5, y: 1.12, face: -1, act: 'palace' },
      { x: 6.5, y: 4.88, face: -1, act: 'palace' },
    ],
    sign: [2.2, 3.0, 205],
    draw,
  };
})();
