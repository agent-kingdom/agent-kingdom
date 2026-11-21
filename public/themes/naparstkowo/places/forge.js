'use strict';
// Naparstkowo: Szwalnia (miejsce „forge”, pisanie kodu). Wielka stara maszyna do szycia z kremowej emalii na stole
// z żeliwnymi nogami i pedałem (koło zamachowe kręci się, gdy ktoś pracuje), półka z belami tkanin, kosz z wykrojami,
// ławka ze złożonymi materiałami i deska do prasowania z parującym żelazkiem. Na dziedzińcu skrzaty nabijają
// mosiężne pinezki na obicia siedzisk na kozłach.
(() => {
  const K = window.NapKit;
  const { C } = K;
  const IRON = '#3a302b'; // żeliwo nóg stołu
  const GRAD = `<defs>${K.wash('nap-forge-w', 43, { gran: 0.1, bloom: 0.5 })}${K.wash('nap-forge-w2', 47)}</defs>`;
  // Stanowiska: każdy patrzy na swoje siedzisko na kozłach (kozioł nieco za nim, żeby skrzat był z przodu).
  const SPOTS = [
    { x: 1.3, y: 5.2, face: 1, act: 'forge', fab: '#c98f8f' },
    { x: 2.75, y: 4.35, face: 1, act: 'forge', fab: '#a9b496' },
    { x: 4.62, y: 3.0, face: -1, act: 'forge', fab: '#7f549e' },
  ];

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, ell, stroke } = k;
    const pieces = [];
    // malowany przedmiot zamiast wektora (places/kit.js, blok nap-sceneria-b); bez pliku zostaje wektor
    const spr = (id, vec, top = '') => (K.nsbSwap ? K.nsbSwap(id, A, x0, y0, vec, top) : vec + top);

    // ---------- ziemia: pleciony dywanik pod kozłami, cień stołu ----------
    {
      let g = k.cast(0.12, 0.18, 3.76, 2.66, 46, 0.16);
      const [cx, cy] = P(2.45, 4.7);
      g += ell([cx - 3, cy + 3], 76, 37, `rgba(${K.SHADOW},.16)`);
      ['#d9cbb0', '#c98f8f', '#e6d8bf', '#a9b496', '#e6d8bf', '#d9a9a0', '#ece2cf'].forEach((c, i) => {
        const r = 1 - i * 0.135;
        g += ell([cx, cy], 72 * r, 36 * r, c, stroke(shade(c, -0.18), 0.6));
      });
      g += ell([cx, cy], 6, 3, '#c98f8f');
      g += k.plantShadow(0.5, 5.5, 0.7) + k.plantShadow(5.0, 5.5, 1.1) + k.plantShadow(0.55, 3.45, 0.7);
      pieces.push({ ground: true, s: spr('forge-rug', g) });
    }

    // ---------- stół z żeliwnymi nogami i pedałem, na nim maszyna do szycia ----------
    {
      let s = K.DEFS + GRAD;
      let anim = ''; // lampka i koło zamachowe: zostają wektorem nad malowaną maszyną
      const TZ = 46;
      // ciepły półmrok pod stołem
      s += poly([P(0.2, 2.78), P(3.8, 2.78), P(3.8, 2.78, TZ - 6), P(0.2, 2.78, TZ - 6)], 'rgba(90,68,98,.12)');
      // żeliwne ramy nóg z ornamentem (ściana lewa y = 2.7 przy obu końcach) i pedał z kratki
      const frame = (x) => k.onL(2.7, x, TZ - 6, `<path d="M0,0 H22 L18,40 H4 Z" fill="none" stroke="${IRON}" stroke-width="2.4" stroke-linejoin="round"/>`
        + `<path d="M5,6 C14,8 14,18 6,20 C14,22 14,32 6,34 M17,6 C8,8 8,18 16,20 C8,22 8,32 16,34" fill="none" stroke="${IRON}" stroke-width="1.3"/>`
        + `<path d="M2,40 H20" stroke="${IRON}" stroke-width="3"/>`);
      s += frame(0.28) + frame(3.08);
      s += k.onT(0.95, 1.4, 3.5, `<rect x="0" y="0" width="56" height="26" rx="3" fill="${IRON}"/><path d="M6,5 H50 M6,10 H50 M6,15 H50 M6,20 H50 M12,3 V23 M22,3 V23 M32,3 V23 M42,3 V23" stroke="#6b5d55" stroke-width=".8"/>`);
      s += seg(P(1.6, 2.0, 4), P(1.1, 2.4, TZ - 8), IRON, 1.4);
      // blat z orzecha i szufladka z boku
      let top = k.slab(0.1, 0.16, 3.8, 2.68, 6, C.walnut, TZ - 6, 0.12, { lw: 1.3, iw: 0.5, ink: C.ink });
      top += k.box(2.9, 2.2, 0.72, 0.55, 9, C.walnutL, TZ - 15, { lw: 0.8, iw: 0.4, ink: C.ink });
      s += `<g filter="url(#nap-forge-w2)">${top}</g>`;
      s += k.onL(2.75, 3.1, TZ - 10, `<circle cx="11" cy="4" r="1.6" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>`);
      // na blacie z lewej: nożyce krawieckie i zwinięta miarka
      s += k.onT(0.28, 2.18, TZ + 0.3, `<path d="M0,6 L18,1.5 M0,3 L18,6.5" stroke="${C.steel}" stroke-width="1.6" stroke-linecap="round"/><circle cx="-1.5" cy="7.5" r="2.4" fill="none" stroke="${C.coral}" stroke-width="1.3"/><circle cx="-2" cy="1.8" r="2.4" fill="none" stroke="${C.coral}" stroke-width="1.3"/><circle cx="8" cy="4.2" r=".8" fill="${C.brass}"/>`);
      s += k.cyl(0.55, 1.15, 0.2, 5, '#efe3c0', TZ, { lw: 0.7, ink: C.ink, top: C.brass }) + seg(P(0.66, 1.3, TZ + 2), P(0.95, 1.5, TZ + 0.4), '#efe3c0', 2.2);
      // maszyna: płyta, kolumna, ramię, głowica ze stopką, koło zamachowe po prawej
      const EN = C.enamel;
      let m = k.slab(0.58, 0.92, 2.86, 1.2, 7, EN, TZ, 0.14, { lw: 1.1, iw: 0.5, ink: C.ink });
      m += k.slab(2.82, 1.14, 0.56, 0.62, 44, EN, TZ + 7, 0.14, { lw: 1.2, iw: 0.5, ink: C.ink });
      m += k.slab(0.8, 1.2, 2.58, 0.5, 18, EN, TZ + 44, 0.2, { lw: 1.3, iw: 0.5, ink: C.ink });
      m += k.slab(0.72, 1.12, 0.62, 0.66, 30, EN, TZ + 30, 0.16, { lw: 1.2, iw: 0.5, ink: C.ink });
      s += `<g filter="url(#nap-forge-w)">${m}</g>`;
      // mosiężne lamówki na krawędziach ramienia i płyty (bez napisów i znaków)
      s += seg(P(0.8, 1.7, TZ + 57), P(3.38, 1.7, TZ + 57), C.brass, 1) + seg(P(0.58, 2.12, TZ + 5), P(3.44, 2.12, TZ + 5), C.brass, 0.9);
      s += k.onL(1.7, 1.45, TZ + 56, `<path d="M0,-3 C12,-7 30,-7 44,-3" fill="none" stroke="${C.brassL}" stroke-width=".8"/>`);
      // igielnica: ciemny drążek, igła, stopka; materiał pod igłą przewieszony przez krawędź stołu
      {
        const nb = P(1.02, 1.72, TZ + 30);
        s += `<path d="M${n1(nb[0])},${n1(nb[1])} V${n1(nb[1] + 14)}" stroke="${IRON}" stroke-width="2.2"/><path d="M${n1(nb[0])},${n1(nb[1] + 14)} V${n1(nb[1] + 20)}" stroke="${C.steelL}" stroke-width=".9"/>`;
        s += `<path d="M${n1(nb[0] - 4)},${n1(nb[1] + 20.5)} h7 l1,1.6 h-9 Z" fill="${C.steel}" stroke="${C.steelS}" stroke-width=".4"/>`;
        const f0 = P(0.7, 1.95, TZ + 7.2);
        const f1 = P(1.6, 1.95, TZ + 7.2);
        s += `<path d="M${n1(f0[0])},${n1(f0[1])} L${n1(f1[0])},${n1(f1[1])} L${n1(P(1.7, 2.84, TZ)[0])},${n1(P(1.7, 2.84, TZ)[1])} L${n1(P(1.75, 2.9, TZ - 22)[0])},${n1(P(1.75, 2.9, TZ - 22)[1])} Q${n1(P(1.2, 2.95, TZ - 26)[0])},${n1(P(1.2, 2.95, TZ - 26)[1])} ${n1(P(0.7, 2.9, TZ - 20)[0])},${n1(P(0.7, 2.9, TZ - 20)[1])} L${n1(P(0.6, 2.84, TZ)[0])},${n1(P(0.6, 2.84, TZ)[1])} Z" fill="#d9a9a0" stroke="${shade('#d9a9a0', -0.4)}" stroke-width=".6"/>`;
        s += `<path d="M${n1(P(0.9, 2.86, TZ - 2)[0])},${n1(P(0.9, 2.86, TZ - 2)[1])} l1,18 M${n1(P(1.3, 2.86, TZ - 2)[0])},${n1(P(1.3, 2.86, TZ - 2)[1])} l.6,20" stroke="${shade('#d9a9a0', -0.2)}" stroke-width=".6"/>`;
        s += `<path d="M${n1(P(0.85, 2.3, TZ + 7.4)[0])},${n1(P(0.85, 2.3, TZ + 7.4)[1])} L${n1(P(1.5, 2.3, TZ + 7.4)[0])},${n1(P(1.5, 2.3, TZ + 7.4)[1])}" stroke="${C.coral}" stroke-width=".7" stroke-dasharray="1.6 1.2"/>`;
        // lampka pod ramieniem (świeci, gdy ktoś szyje)
        anim += ell([nb[0] + 3, nb[1] + 10], 16, 12, 'url(#nap-kit-glow)', ' class="glow"');
      }
      // szpulka malinowej nici na trzpieniu i nić do igły
      s += k.spool(2.45, 1.45, 1.35, C.rasp, TZ + 62);
      {
        const a = P(2.45, 1.45, TZ + 72);
        const g1 = P(1.6, 1.45, TZ + 64);
        const nb = P(1.02, 1.72, TZ + 36);
        s += `<path d="M${n1(a[0])},${n1(a[1])} Q${n1(g1[0])},${n1(g1[1] - 6)} ${n1(g1[0])},${n1(g1[1])} L${n1(nb[0] + 1)},${n1(nb[1])}" fill="none" stroke="${C.rasp}" stroke-width=".6"/>`;
      }
      // koło zamachowe na prawym boku kolumny: obręcz i szprychy (spin: kręci się, gdy ktoś pracuje)
      {
        const X = 3.4;
        const yc = 1.45;
        const zc = TZ + 34;
        const [wx, wy] = P(X, yc, zc);
        const rim = `<circle r="15" fill="none" stroke="${IRON}" stroke-width="3.4"/><circle r="15" fill="none" stroke="${C.brass}" stroke-width=".9"/><circle r="3" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".6"/>`;
        // malowane koło (img/nsb-forge-wheel.webp) kręci się całe w tej samej grupie spin
        const wheel = K.nsb?.('forge-wheel', K.LOCAL, 0, 0);
        if (wheel) anim += `<g transform="matrix(.894,-.447,0,1,${n1(wx + 1.2)},${n1(wy)})"><g class="spin">${wheel}</g></g>`;
        else anim += `<g transform="matrix(.894,-.447,0,1,${n1(wx + 1.2)},${n1(wy)})">${rim}<g class="spin">${[0, 60, 120].map((a) => `<path d="M${n1(-13 * Math.cos((a * Math.PI) / 180))},${n1(-13 * Math.sin((a * Math.PI) / 180))} L${n1(13 * Math.cos((a * Math.PI) / 180))},${n1(13 * Math.sin((a * Math.PI) / 180))}" stroke="${IRON}" stroke-width="1.6"/>`).join('')}<circle r="2.2" fill="${C.brassL}"/></g></g>`;
      }
      pieces.push({ d: D(2, 1.5), s: spr('forge-table', s, anim) });
    }

    // ---------- półka z belami tkanin (tył po prawej) i stojące bele ----------
    {
      const BOLT = ['#e6d8bf', '#a9b496', '#d9a9a0', '#d1a031', '#4a4f6a', '#efe6d6', '#8c7a9a', '#c98f8f'];
      let t = k.box(4.1, 0.12, 1.8, 0.5, 4, C.walnutS, 0, { lw: 0.8 });
      t += k.box(4.1, 0.12, 0.08, 0.5, 66, C.walnut, 0, { lw: 0.8, iw: 0.4, ink: C.ink }) + k.box(5.82, 0.12, 0.08, 0.5, 66, C.walnut, 0, { lw: 0.8, iw: 0.4, ink: C.ink });
      [4, 34].forEach((z, row) => {
        t += k.box(4.1, 0.12, 1.8, 0.5, 2.5, C.walnutL, z, { lw: 0.6, iw: 0.3 });
        for (let i = 0; i < 6; i++) t += k.cyl(4.32 + i * 0.27, 0.38, 0.12, 26, BOLT[(i + row * 3) % BOLT.length], z + 2.5, { lw: 0.6 });
      });
      t += k.box(4.06, 0.1, 1.88, 0.54, 3, C.walnutL, 66, { lw: 0.8, iw: 0.35, ink: C.ink });
      pieces.push({ d: D(5.0, 0.4), s: spr('forge-shelf', t) });
      let b = '';
      for (const [x, y, c, h] of [[5.3, 1.3, '#a9b496', 58], [5.62, 1.42, '#d9a9a0', 64], [5.42, 1.72, '#e6d8bf', 50]]) {
        b += k.ao(x, y, 9, 4, 0.3) + k.cyl(x, y, 0.13, h, c, 0, { lw: 0.8, ink: C.ink });
        const [cx, cy] = P(x, y, h);
        b += `<path d="M${n1(cx)},${n1(cy)} m-3,0 a3,1.5 0 1 0 6,0 a1.8,.9 0 1 0 -3.6,0" fill="none" stroke="${shade(c, -0.35)}" stroke-width=".5"/>`;
      }
      pieces.push({ d: D(5.45, 1.5), s: spr('forge-bolts', b) });
    }
    // ---------- kosz z papierowymi wykrojami ----------
    {
      let t = k.basket(0.55, 3.45, 0.3, 16);
      for (const [dx, h, c] of [[-6, 16, C.paper], [-1, 22, C.kraftL], [4, 18, '#c9d3d6'], [8, 14, C.paper]]) {
        const [cx, cy] = P(0.55, 3.45, 16);
        t += `<path d="M${n1(cx + dx)},${n1(cy)} l2,${-h} l3,1 l-1.5,${h} Z" fill="${c}" stroke="${C.line2}" stroke-width=".4"/>`;
      }
      t += k.onT(0.85, 3.1, 0.5, `<path d="M0,0 L16,2 L13,12 L-2,9 Z" fill="${C.paper}" stroke="${C.line2}" stroke-width=".4"/><path d="M2,4 L12,5.5 M1,7 L10,8.2" stroke="${C.coral}" stroke-width=".5" stroke-dasharray="1.4 1"/>`);
      pieces.push({ d: D(0.55, 3.45), s: spr('forge-basket', t) });
    }
    // ---------- ławka ze złożonymi materiałami (przód po prawej) ----------
    {
      let t = k.cast(4.3, 5.25, 1.45, 0.45, 12, 0.14);
      for (const [x, y] of [[4.35, 5.3], [5.65, 5.3], [4.35, 5.62], [5.65, 5.62]]) t += seg(P(x, y, 11), P(x, y), C.walnutS, 1.6);
      t += k.box(4.25, 5.22, 1.5, 0.5, 3, C.walnut, 10, { lw: 0.9, iw: 0.4, ink: C.ink });
      let z = 13;
      for (const [c, h] of [['#a9b496', 4], ['#e6d8bf', 3.5], ['#c98f8f', 4]]) { t += k.slab(4.4, 5.3, 0.5, 0.34, h, c, z, 0.06, { lw: 0.6, iw: 0.3 }); z += h; }
      z = 13;
      for (const [c, h] of [['#4a4f6a', 4], ['#d9a9a0', 4], ['#efe6d6', 3]]) { t += k.slab(5.05, 5.3, 0.55, 0.34, h, c, z, 0.06, { lw: 0.6, iw: 0.3 }); z += h; }
      pieces.push({ d: D(5.0, 5.47), s: spr('forge-bench', t) });
    }
    // ---------- deska do prasowania z kremowym żelazkiem (para, gdy ktoś pracuje) ----------
    {
      let t = k.ao(0.5, 5.5, 18, 6, 0.26);
      t += seg(P(0.25, 5.35, 18), P(0.75, 5.7), C.steelS, 1.2) + seg(P(0.75, 5.35, 18), P(0.25, 5.7), C.steelS, 1.2);
      t += k.slab(0.08, 5.22, 0.86, 0.36, 2.5, '#c9d3d6', 18, 0.15, { lw: 0.8, iw: 0.35, ink: C.ink });
      t += k.onT(0.12, 5.26, 20.6, '<path d="M2,2 H26 M2,5 H26 M2,8 H26" stroke="#e8eef0" stroke-width=".6"/>');
      const [ix, iy] = P(0.55, 5.4, 20.5);
      t += `<path d="M${n1(ix - 9)},${n1(iy)} L${n1(ix + 7)},${n1(iy)} Q${n1(ix + 10)},${n1(iy - 1)} ${n1(ix + 9)},${n1(iy - 4)} L${n1(ix - 6)},${n1(iy - 5)} Z" fill="${C.enamel}" stroke="${C.ink}" stroke-width=".8"/>`;
      t += `<path d="M${n1(ix - 4)},${n1(iy - 5)} Q${n1(ix - 2)},${n1(iy - 11)} ${n1(ix + 4)},${n1(iy - 5)}" fill="none" stroke="${C.walnut}" stroke-width="1.8"/>`;
      pieces.push({ d: D(0.5, 5.45), s: spr('forge-iron', t, `<g transform="translate(${n1(ix + 8)},${n1(iy - 7)}) scale(.42)">${A.smoke([0, 0])}</g>`) });
    }

    // ---------- kozły z obijanymi siedziskami i rządkiem mosiężnych pinezek ----------
    const trestle = (gx, gy, fab, flip) => {
      let t = k.ao(gx, gy, 16, 6, 0.3);
      // dwie nogi w kształcie A i poprzeczka
      for (const d of [-0.15, 0.15]) {
        const a = P(gx + d, gy - 0.12);
        const b = P(gx + d, gy + 0.12);
        const top = P(gx + d, gy, 10);
        t += seg(a, top, C.walnutS, 1.4) + seg(b, top, C.walnut, 1.4);
      }
      t += seg(P(gx - 0.17, gy, 10), P(gx + 0.17, gy, 10), C.walnutL, 2);
      // siedzisko: deseczka, wypchane obicie, rząd pinezek po krawędzi
      t += k.box(gx - 0.2, gy - 0.18, 0.4, 0.36, 2, C.walnutL, 10, { lw: 0.6, iw: 0.3 });
      t += k.slab(gx - 0.19, gy - 0.17, 0.38, 0.34, 4.5, fab, 12, 0.1, { lw: 0.8, iw: 0.4, ink: C.ink });
      for (let i = 0; i < 5; i++) {
        t += `<circle cx="${n1(P(gx - 0.16 + i * 0.08, gy + 0.17, 13.6)[0])}" cy="${n1(P(gx - 0.16 + i * 0.08, gy + 0.17, 13.6)[1])}" r=".9" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".3"/>`;
        t += `<circle cx="${n1(P(gx + 0.19, gy - 0.14 + i * 0.07, 13.6)[0])}" cy="${n1(P(gx + 0.19, gy - 0.14 + i * 0.07, 13.6)[1])}" r=".9" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".3"/>`;
      }
      // pudełko pinezek obok i iskierki mosiądzu w miejscu uderzeń (tylko przy pracy). Punkt uderzenia W to przednia
      // krawędź obicia, rząd pinezek: [13,0; −17,0] px od stóp skrzata dla obu stron (ten sam punkt ma młoteczek w klipie
      // forge). Dla stanowiska odbitego osie x i y zamieniają się rolami.
      t += k.box(gx + (flip ? -0.32 : 0.22), gy + 0.12, 0.12, 0.1, 3, C.card, 0, { lw: 0.4 });
      const hit = P(gx + (flip ? 0.14 : -0.13), gy + (flip ? -0.13 : 0.14), 16.5);
      return [t, k.sparks(hit, '#ffe9a8', 1)];
    };
    SPOTS.forEach((sp, i) => {
      const ax = sp.face > 0 ? sp.x + 0.32 : sp.x - 0.36;
      const ay = sp.face > 0 ? sp.y - 0.36 : sp.y + 0.32;
      pieces.push({ d: D(ax, ay), s: spr(`forge-tr${i + 1}`, ...trestle(ax, ay, sp.fab, sp.face < 0)) });
    });
    return pieces;
  }

  (window.Places = window.Places || {}).forge = {
    name: 'Szwalnia',
    sub: 'pisanie kodu',
    plot: [6, 6],
    // kolejność ma znaczenie: silnik maluje prostokąty po kolei (ostatni wygrywa), więc najpierw całe podwórze, potem posadzka
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }, { rect: [4, 1, 2, 2], type: 'paved' }],
    // stół maszyny jako cztery kolumny 1×3, nie jeden blok 4×3: silnik daje blokom od 4 pól cień budynku z wysokości
    // tabliczki (140 px, prawie 3 pola szarej plamy na lewo od stołu), a niski stół rzuca tylko cień kontaktowy
    block: [[0, 0, 1, 3], [1, 0, 1, 3], [2, 0, 1, 3], [3, 0, 1, 3], [2, 3, 2, 1], [0, 3, 2, 1], [4, 0, 2, 1], [5, 1, 1, 1], [1, 4, 1, 1], [4, 5, 2, 1], [0, 5, 1, 1]],
    door: [5, 4],
    spots: SPOTS.map(({ x, y, face, act }) => ({ x, y, face, act })),
    sign: [3.2, 0.9, 140],
    draw,
  };
})();
