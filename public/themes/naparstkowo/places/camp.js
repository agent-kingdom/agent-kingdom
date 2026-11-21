'use strict';
// Naparstkowo: Drzemkownia (miejsce „camp”, czekają na Twoją wiadomość). Wielka kanapa z kremowego bukle z poduszkami
// i fioletowym pledem, przed nią miękki dywan z wełny; śpiący drzemią na złożonych kocykach ze szpulką nici pod głową
// wokół szklanej latarni ze świecą. Kosze z kocami i włóczką, stos poduszek, świece na stoliku i śpiący kot.
(() => {
  const K = window.NapKit;
  const { C } = K;
  const FIRE = [3.45, 3.1];
  // Silnik kładzie każdego odpoczywającego na plecach głową w lewo (twarz 1): ciało ok. 52 px w lewo od stóp
  // (stanowisko = stopy). Kanapa i kosze stoją tak, żeby głowy śpiących ich nie zasłaniały.
  const RESTS = [[4.02, 4.69], [4.54, 1.2], [2.34, 4.82], [5.61, 3.82], [1.77, 2.07]];
  const BLANKET = ['#8c7a9a', '#d9a9a0', '#a9b496', '#d9cbb0', '#c98f8f'];
  const THREAD = ['#7f549e', '#f48270', '#a9b496', '#7f549e', '#f48270'];
  const GRAD = `<defs>${K.wash('nap-camp-w', 37, { gran: 0.2 })}`
    + '<radialGradient id="nap-camp-glass" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffaf0" stop-opacity=".55"/><stop offset=".6" stop-color="#f6efe2" stop-opacity=".18"/><stop offset="1" stop-color="#cfe0da" stop-opacity=".35"/></radialGradient></defs>';

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, ell, stroke } = k;
    const pieces = [];
    // malowany przedmiot zamiast wektora (places/kit.js, blok nap-sceneria-b); bez pliku zostaje wektor
    const spr = (id, vec, top = '') => (K.nsbSwap ? K.nsbSwap(id, A, x0, y0, vec, top) : vec + top);
    const nubs = (pts, col = C.nub, a = 0.55) => pts.map(([x, y], i) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${i % 3 ? 0.8 : 1.1}" fill="${col}" opacity="${a}"/>`).join('');

    // ---------- ziemia: dywan z wełny, plama światła latarni, kocyki z poduszką ze szpulki ----------
    {
      let g = k.rug(1.12, 2.15, 4.75, 3.72, { c: '#ece2cf', border: '#ddd0b6', bw: 0.14, fringe: C.linenL, along: 'x' });
      // miękkie runo dywanu: drobne pętelki
      const R = k.rng(8);
      let tuft = '';
      for (let i = 0; i < 70; i++) { const p = P(1.3 + R() * 4.4, 2.3 + R() * 3.4, 1); tuft += `M${n1(p[0])},${n1(p[1])} q1,-1 2,0 `; }
      g += `<path d="${tuft}" fill="none" stroke="#d6c8ad" stroke-width=".6"/>`;
      // kocyki: 2–3 widoczne warstwy, frędzle na końcach; szpulka nici na boku jako poduszka pod głową
      RESTS.forEach(([x, y], i) => {
        const [sx, sy] = P(x, y);
        const col = BLANKET[i];
        const cx = sx - 18;
        const cy = sy + 1;
        let b = ell([cx - 1.5, cy + 2.4], 30, 8.6, `rgba(${K.SHADOW},.2)`);
        for (let l = 0; l < 3; l++) {
          const w = 28 - l * 1.2;
          const h = 7.6 - l * 0.4;
          const yy = cy - l * 2.3;
          const c = shade(col, l === 2 ? 0.08 : l === 1 ? -0.06 : -0.16);
          b += `<rect x="${n1(cx - w)}" y="${n1(yy - h)}" width="${n1(w * 2)}" height="${n1(h * 2)}" rx="${n1(h)}" fill="${c}" stroke="${shade(col, -0.42)}" stroke-width=".55"/>`;
        }
        // splot dzianiny na wierzchu i frędzle na obu końcach
        let knit = '';
        for (let t = -22; t < 22; t += 4) knit += `M${n1(cx + t)},${n1(cy - 7)} l2,2 l2,-2 `;
        b += `<path d="${knit}" fill="none" stroke="${shade(col, 0.22)}" stroke-width=".5"/>`;
        let fr = '';
        for (let t = -4; t <= 4; t += 1.6) fr += `M${n1(cx - 28)},${n1(cy - 4.6 + t)} l-3,${n1(t * 0.15)} M${n1(cx + 28)},${n1(cy - 4.6 + t)} l3,${n1(t * 0.15)} `;
        b += `<path d="${fr}" fill="none" stroke="${shade(col, -0.2)}" stroke-width=".6" stroke-linecap="round"/>`;
        // szpulka na boku: dwa kołnierze (elipsy pionowe) i nawój nici
        const px = sx - 46;
        const py = sy - 7.5;
        b += `<rect x="${n1(px - 6)}" y="${n1(py - 3.8)}" width="12" height="7.6" fill="${THREAD[i]}" stroke="${shade(THREAD[i], -0.4)}" stroke-width=".5"/>`;
        for (let t = -4; t < 5; t += 1.6) b += `<path d="M${n1(px + t)},${n1(py - 3.8)} v7.6" stroke="${shade(THREAD[i], -0.25)}" stroke-width=".35"/>`;
        b += ell([px - 6, py], 2.3, 5, C.walnutL, stroke(C.walnutS, 0.5)) + ell([px + 6, py], 2.3, 5, C.walnut, stroke(C.walnutS, 0.5)) + ell([px + 6, py], 0.8, 1.6, C.walnutS);
        g += b;
      });
      g += k.plantShadow(5.45, 5.45, 0.6);
      // malowany dywan z kocykami; plama światła latarni nad nim
      pieces.push({ ground: true, s: spr('camp-rug', g, ell(P(...FIRE), 110, 52, 'url(#nap-kit-pool)')) });
    }

    // ---------- kanapa z kremowego bukle (tył działki), przodem do dywanu ----------
    {
      let s = K.DEFS + GRAD;
      const BC = C.boucle;
      const XA = 0.15;
      const XB = 3.58;
      let sofa = k.cast(XA, 0.15, XB - XA, 1.45, 40, 0.16);
      // nóżki z orzecha i korpus
      for (const [x, y] of [[XA + 0.12, 1.5], [XB - 0.12, 1.5], [XB - 0.12, 0.25]]) sofa += seg(P(x, y, 5), P(x + 0.02, y + 0.02, 0), C.walnutS, 2.2);
      sofa += k.slab(XA, 0.15, XB - XA, 1.45, 18, BC, 4, 0.16, { lw: 1.2, iw: 0.5, ink: C.ink });
      // oparcie
      sofa += k.slab(XA, 0.15, XB - XA, 0.5, 36, BC, 22, 0.18, { lw: 1.3, iw: 0.5, ink: C.ink });
      // lewe oparcie boczne
      sofa += k.slab(XA, 0.15, 0.4, 1.45, 18, BC, 22, 0.16, { lw: 1.2, iw: 0.5, ink: C.ink });
      // poduszki oparcia (pudrowa, szałwiowa, owsiana) i siedziska
      const segs = [[0.6, 1.55], [1.55, 2.5], [2.5, 3.15]];
      const back = [C.blush, C.sage, C.oat];
      segs.forEach(([a, b], i) => { sofa += k.slab(a + 0.03, 0.6, b - a - 0.06, 0.3, 24, back[i], 28, 0.1, { lw: 0.9, iw: 0.45, ink: C.ink }); });
      segs.forEach(([a, b]) => { sofa += k.slab(a + 0.02, 0.88, b - a - 0.04, 0.68, 8, shade(BC, 0.02), 22, 0.12, { lw: 0.9, iw: 0.45, ink: C.ink }); });
      // prawe oparcie boczne
      sofa += k.slab(XB - 0.42, 0.15, 0.42, 1.45, 18, BC, 22, 0.16, { lw: 1.2, iw: 0.5, ink: C.ink });
      s += `<g filter="url(#nap-camp-w)">${sofa}</g>`;
      // nubki bukle na widocznych ścianach
      {
        const R = k.rng(14);
        const pts = [];
        for (let i = 0; i < 120; i++) {
          const x = XA + 0.1 + R() * (XB - XA - 0.2);
          const z = 6 + R() * 15;
          pts.push(P(x, 1.6, z));
        }
        for (let i = 0; i < 40; i++) pts.push(P(XB, 0.25 + R() * 1.25, 6 + R() * 32));
        for (let i = 0; i < 50; i++) pts.push(P(XA + 0.3 + R() * 3.0, 0.15 + R() * 0.12, 30 + R() * 26));
        s += nubs(pts);
      }
      // pled z grubej fioletowej dzianiny przewieszony przez lewe oparcie
      {
        const THROW = C.mauve;
        const top = [P(XA + 0.02, 0.55, 40.5), P(XA + 0.42, 0.55, 40.5), P(XA + 0.42, 1.3, 40.5), P(XA + 0.02, 1.3, 40.5)];
        s += poly(top, shade(THROW, 0.1), stroke(shade(THROW, -0.4), 0.6));
        s += `<path d="M${k.pts([P(XA + 0.42, 0.55, 40.5)])} L${k.pts([P(XA + 0.44, 1.3, 40.5)])} L${k.pts([P(XA + 0.46, 1.36, 14)])} Q${k.pts([P(XA + 0.45, 0.95, 10)])} ${k.pts([P(XA + 0.44, 0.52, 16)])} Z" fill="${THROW}" stroke="${shade(THROW, -0.4)}" stroke-width=".6"/>`;
        s += `<path d="M${k.pts([P(XA + 0.02, 1.62, 40)])} L${k.pts([P(XA + 0.42, 1.62, 40)])} L${k.pts([P(XA + 0.44, 1.64, 12)])} L${k.pts([P(XA, 1.64, 14)])} Z" fill="${shade(THROW, -0.14)}" stroke="${shade(THROW, -0.4)}" stroke-width=".6"/>`;
        let knit = '';
        for (let z = 16; z < 38; z += 4) knit += `M${k.pts([P(XA + 0.06, 1.63, z)])} L${k.pts([P(XA + 0.2, 1.63, z + 2)])} L${k.pts([P(XA + 0.36, 1.63, z)])} `;
        s += `<path d="${knit}" fill="none" stroke="${shade(THROW, 0.25)}" stroke-width=".7"/>`;
        let fr = '';
        for (let x = XA + 0.04; x < XA + 0.42; x += 0.06) fr += `M${k.pts([P(x, 1.64, 13)])} l0,3 `;
        s += `<path d="${fr}" stroke="${shade(THROW, -0.2)}" stroke-width=".6"/>`;
      }
      // śpiący kot (ogólny, łaciaty) zwinięty na siedzisku
      {
        const [cx, cy] = P(1.35, 1.2, 30);
        s += ell([cx - 1, cy + 2], 10, 3.6, 'rgba(70,50,80,.25)');
        s += `<path d="M${n1(cx - 9)},${n1(cy)} C${n1(cx - 10)},${n1(cy - 9)} ${n1(cx + 8)},${n1(cy - 10)} ${n1(cx + 9)},${n1(cy - 2)} C${n1(cx + 9)},${n1(cy + 2)} ${n1(cx - 8)},${n1(cy + 3)} ${n1(cx - 9)},${n1(cy)} Z" fill="#f4ede0" stroke="${C.line}" stroke-width=".7"/>`;
        s += `<path d="M${n1(cx - 2)},${n1(cy - 8)} C${n1(cx + 4)},${n1(cy - 9)} ${n1(cx + 8)},${n1(cy - 5)} ${n1(cx + 7)},${n1(cy - 1)} C${n1(cx + 3)},${n1(cy - 3)} ${n1(cx)},${n1(cy - 4)} ${n1(cx - 2)},${n1(cy - 8)} Z" fill="#d08a4e"/>`;
        s += `<path d="M${n1(cx - 8)},${n1(cy - 2)} C${n1(cx - 8)},${n1(cy - 6)} ${n1(cx - 5)},${n1(cy - 7)} ${n1(cx - 3)},${n1(cy - 6)} C${n1(cx - 4)},${n1(cy - 3)} ${n1(cx - 6)},${n1(cy - 1)} ${n1(cx - 8)},${n1(cy - 2)} Z" fill="#5a4a40"/>`;
        // głowa z uszami wtulona w ogon
        s += `<circle cx="${n1(cx - 6.5)}" cy="${n1(cy - 4.5)}" r="3.6" fill="#f4ede0" stroke="${C.line}" stroke-width=".6"/><path d="M${n1(cx - 9.4)},${n1(cy - 6.6)} l.8,-3 l1.9,1.9 M${n1(cx - 6)},${n1(cy - 7.9)} l1.4,-2.6 l1.1,2.6" fill="#f4ede0" stroke="${C.line}" stroke-width=".55"/>`;
        s += `<path d="M${n1(cx - 8.2)},${n1(cy - 4.4)} q.8,.6 1.6,0 M${n1(cx - 5.6)},${n1(cy - 4.6)} q.8,.6 1.6,0" fill="none" stroke="${C.ink}" stroke-width=".45"/>`;
        s += `<path d="M${n1(cx + 8)},${n1(cy - 1)} C${n1(cx + 4)},${n1(cy + 3)} ${n1(cx - 6)},${n1(cy + 2.6)} ${n1(cx - 9)},${n1(cy - 0.4)}" fill="none" stroke="#d08a4e" stroke-width="2.2" stroke-linecap="round"/>`;
      }
      pieces.push({ d: D(1.9, 0.9), s: spr('camp-sofa', s) });
    }

    // ---------- stolik ze świecami na mosiężnej tacy (płomienie fl) ----------
    {
      let t = k.table(4.5, 0.5, 0.26, 20);
      let fl = ''; // płomienie i poświata nad malowanymi świecami
      t += k.cyl(4.5, 0.5, 0.2, 1.4, C.brass, 20, { lw: 0.6, top: C.brassL });
      for (const [dx, dy, h] of [[-0.08, -0.05, 14], [0.08, -0.02, 10], [0, 0.09, 12]]) {
        t += k.cyl(4.5 + dx, 0.5 + dy, 0.055, h, C.paper, 21.4, { lw: 0.5 });
        fl += A.fire(P(4.5 + dx, 0.5 + dy, 21.4 + h), 0.42);
      }
      fl += ell(P(4.5, 0.5, 40), 22, 14, 'url(#nap-kit-glow)', ' class="glow"');
      pieces.push({ d: D(4.5, 0.5), s: spr('camp-candles', t, fl) });
    }
    // ---------- wysoki kosz z rolowanymi kocami (lewa krawędź) ----------
    {
      let t = k.basket(0.5, 3.0, 0.34, 28);
      for (const [dx, dy, c, h] of [[-0.1, -0.08, C.mauve, 12], [0.1, -0.04, C.oat, 9], [0, 0.1, C.blush, 10]]) {
        t += k.cyl(0.5 + dx, 3.0 + dy, 0.11, h, c, 26, { lw: 0.6 });
        const [cx, cy] = P(0.5 + dx, 3.0 + dy, 26 + h);
        t += `<path d="M${n1(cx)},${n1(cy)} m-2.2,0 a2.2,1.1 0 1 0 4.4,0 a1.2,.6 0 1 0 -2.4,0" fill="none" stroke="${shade(c, -0.35)}" stroke-width=".5"/>`;
      }
      pieces.push({ d: D(0.5, 3.0), s: spr('camp-blankets', t) });
    }
    // ---------- stos poduszek podłogowych ----------
    {
      let t = k.ao(1.62, 3.62, 20, 8, 0.28);
      let z = 0;
      for (const [c, h, j] of [[C.sage, 4, 0], [C.blush, 4, 0.04], [C.oat, 4, -0.03]]) {
        t += k.slab(1.32 + j, 3.32 - j, 0.6, 0.6, h, c, z, 0.14, { lw: 0.8, iw: 0.4, ink: C.ink });
        const [cx, cy] = P(1.62 + j, 3.62 - j, z + h);
        t += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="1.4" fill="${shade(c, -0.25)}"/>`;
        z += h;
      }
      pieces.push({ d: D(1.62, 3.62), s: spr('camp-cushions', t) });
    }
    // ---------- duży kosz z kłębkami włóczki i drutami ----------
    {
      let t = k.basket(0.78, 4.78, 0.46, 20);
      for (const [dx, dy, c] of [[-0.18, -0.1, C.rose], [0.12, -0.16, C.sage], [0.02, 0.06, C.mauve], [0.24, 0.1, C.oat], [-0.16, 0.16, C.blush]]) {
        const p = P(0.78 + dx, 4.78 + dy, 22);
        t += ell(p, 6.4, 5.6, c, stroke(shade(c, -0.38), 0.55)) + `<path d="M${n1(p[0] - 4)},${n1(p[1] - 2)} q4,-3 8,1 M${n1(p[0] - 4.5)},${n1(p[1] + 1)} q4,-3 9,0" fill="none" stroke="${shade(c, -0.22)}" stroke-width=".5"/>`;
      }
      const a = P(0.7, 4.7, 24);
      t += `<path d="M${n1(a[0] - 2)},${n1(a[1])} l14,-22 M${n1(a[0] + 3)},${n1(a[1])} l10,-24" stroke="${C.walnutL}" stroke-width="1.4" stroke-linecap="round"/><circle cx="${n1(a[0] + 12)}" cy="${n1(a[1] - 22)}" r="1.6" fill="${C.coral}"/><circle cx="${n1(a[0] + 13)}" cy="${n1(a[1] - 24)}" r="1.6" fill="${C.coral}"/>`;
      pieces.push({ d: D(0.78, 4.78), s: spr('camp-yarn', t) });
    }
    // ---------- szklana latarnia ze świecą (ognisko Drzemkowni) ----------
    {
      const [gx, gy] = FIRE;
      const K2 = 1.55;
      const [bx, by] = P(gx, gy);
      let t = k.ao(gx, gy, 22, 9, 0.32);
      t += k.cyl(gx, gy, 0.3, 4, C.brass, 0, { lw: 0.8 }) + k.cyl(gx, gy, 0.22, 3, C.brassL, 4, { lw: 0.6 });
      // świeca: gruby kremowy walec
      t += k.cyl(gx, gy, 0.1 * K2, 9 * K2, C.paper, 7, { lw: 0.6 });
      const wick = [bx, by - 7 - 9 * K2];
      // klosz: szkło w kształcie bańki (przezroczyste odbicia), mosiężna kopułka i kabłąk
      const gl = `M${n1(bx - 8)},${n1(by - 7)} C${n1(bx - 15)},${n1(by - 20)} ${n1(bx - 13)},${n1(by - 34)} ${n1(bx - 6)},${n1(by - 42)} L${n1(bx + 6)},${n1(by - 42)} C${n1(bx + 13)},${n1(by - 34)} ${n1(bx + 15)},${n1(by - 20)} ${n1(bx + 8)},${n1(by - 7)} Z`;
      t += `<path d="${gl}" fill="url(#nap-camp-glass)" stroke="${C.line}" stroke-width=".8"/>`;
      t += `<path d="M${n1(bx + 6)},${n1(by - 36)} C${n1(bx + 11)},${n1(by - 28)} ${n1(bx + 11)},${n1(by - 18)} ${n1(bx + 7)},${n1(by - 11)}" fill="none" stroke="#fffdf6" stroke-width="1.4" opacity=".7"/>`;
      t += `<path d="M${n1(bx - 7)},${n1(by - 42)} Q${n1(bx)},${n1(by - 50)} ${n1(bx + 7)},${n1(by - 42)} Z" fill="url(#nap-kit-brass)" stroke="${C.brassD}" stroke-width=".6"/>`;
      t += `<path d="M${n1(bx - 9)},${n1(by - 40)} Q${n1(bx)},${n1(by - 62)} ${n1(bx + 9)},${n1(by - 40)}" fill="none" stroke="${C.brassS}" stroke-width="1.2"/><circle cx="${n1(bx)}" cy="${n1(by - 50)}" r="1.4" fill="${C.brassL}"/>`;
      // płomień i ciepła poświata (glow: Drzemkownia zawsze „pracuje”, więc świeca stale migocze)
      pieces.push({ d: D(gx, gy), s: spr('camp-lantern', t, ell([wick[0], wick[1] - 4], 22, 20, 'url(#nap-kit-glow)', ' class="glow"') + A.fire(wick, 0.62)) });
    }
    // ---------- przedni narożnik: niski puf z bukle i miseczka sukulentów (nic wysokiego przed śpiącymi) ----------
    {
      let t = k.ao(5.45, 5.45, 18, 7, 0.28) + k.cyl(5.45, 5.45, 0.3, 9, C.oat, 0, { lw: 0.9, ink: C.ink });
      const [cx, cy] = P(5.45, 5.45, 9);
      for (let i = 0; i < 16; i++) t += `<circle cx="${n1(cx - 11 + ((i * 7.1) % 22))}" cy="${n1(cy + 2.5 + ((i * 3.3) % 5))}" r=".9" fill="${C.nub}" fill-opacity=".7"/>`;
      t += k.pot(5.45, 5.42, 'succulents', 0.55, 9, 15);
      pieces.push({ d: D(5.45, 5.45), s: spr('camp-pouf', t) });
    }
    return pieces;
  }

  (window.Places = window.Places || {}).camp = {
    name: 'Drzemkownia',
    sub: 'czekają na Twoją wiadomość',
    plot: [6, 6],
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }],
    // kanapa, latarnia i kosze — tędy nikt nie chodzi; rząd tuż za kanapą (y = −1, poza działką) też: oparcie
    // malowanej kanapy zakrywało tam skrzata do wysokości oczu. Rząd dalej (y = −2) leży nad oparciem, więc przejście
    // między Przymierzalnią a Drzemkownią zostaje. Dwa bloki 2×1, nie jeden 4×1: silnik daje blokom od 4 pól cień
    // budynku, a tu ma zostać tylko lekki cień kontaktowy.
    block: [[0, 0, 4, 2], [4, 0, 1, 1], [0, 2, 1, 2], [1, 3, 1, 1], [0, 4, 2, 2], [3, 3, 2, 1], [5, 5, 1, 1], [0, -1, 2, 1], [2, -1, 2, 1]],
    door: [5, 0],
    spots: RESTS.map(([x, y]) => ({ x, y, face: 1, act: 'camp' })),
    sign: [1.6, 0.6, 85],
    draw,
  };
})();
