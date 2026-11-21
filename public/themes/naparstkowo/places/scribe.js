'use strict';
// Naparstkowo: Pisarnia (miejsce „scribe”, teksty i dokumenty). Wielka maszyna do pisania z kremowej emalii wzdłuż
// tylnej krawędzi (klawisze bez liter, wałek z czystą kartką), przed nią biurka z pudełek zapałek z otwartymi
// notesami, kubki z ołówkami, butelka atramentu, koszyk na listy i sznurek z suszącymi się kartkami.
(() => {
  const K = window.NapKit;
  const { C } = K;
  const GRAD = `<defs>${K.wash('nap-scribe-w', 29, { gran: 0.08, bloom: 0.5 })}</defs>`;
  const KEY = '#3a2e2a';
  // prostokąt malowanej maszyny względem tylnego narożnika działki (px mapy): x, y, szerokość, wysokość
  const TW_BOX = [-63.4, -79.76, 253.5, 207.46];
  // stanowiska skrybów: biurko z prawej, lekko z tyłu (skryba rysowany przed nim)
  const SPOTS = [
    // rola line: skrzat z pierwszego biurka wiesza zapisaną kartkę na sznurku z lewej (wariant klipu scribe, kanał face)
    { x: 1.05, y: 3.35, face: 1, act: 'scribe', role: 'line' },
    { x: 2.45, y: 3.1, face: 1, act: 'scribe' },
    { x: 3.85, y: 3.25, face: 1, act: 'scribe' },
    { x: 5.2, y: 3.05, face: 1, act: 'scribe' },
  ];

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, ell, stroke } = k;
    const pieces = [];

    // ---------- ziemia: chodnik w pasy pod piszącymi, cienie ----------
    let g = k.cast(0.06, 0.06, 5.88, 1.9, 40, 0.16);
    g += k.rug(0.75, 2.95, 4.95, 0.86, { c: '#d9cdb4', border: C.linen, stripes: ['#b7c2a2', '#e6d8bf', '#c98f8f', '#e6d8bf', '#b7c2a2'], along: 'x', bw: 0.07, gap: 0.04 });
    g += k.plantShadow(2.55, 5.55, 0.7) + k.plantShadow(5.0, 5.5, 1);
    pieces.push({ ground: true, s: g });

    // ---------- maszyna do pisania ----------
    // Malowana maszyna (img/nsa-s-tw.webp, zrobiona z tego wektora: prostokąt TW_BOX względem narożnika działki).
    const [ox, oy] = P(0, 0);
    const painted = K.hasSprite?.('tw') ? K.spriteRect('tw', ox + TW_BOX[0], oy + TW_BOX[1], TW_BOX[2], TW_BOX[3]) : '';
    let s = K.DEFS + GRAD;
    const X1 = 0.12;
    const X2 = 5.88;
    // przekrój korpusu w płaszczyźnie (y, z): tył, pokład wózka, klawiatura schodząca ku +y
    const prof = [[0.1, 8], [0.1, 52], [0.3, 57], [0.98, 57], [1.04, 47], [1.94, 15], [1.94, 8]];
    // side: wzór emalii na licu (T — prawie poziome, L — prawie pionowe ku +y)
    const face = (a, b, col, side = 'T') => { const q = [P(X1, a[0], a[1]), P(X2, a[0], a[1]), P(X2, b[0], b[1]), P(X1, b[0], b[1])]; return poly(q, col) + k.matPoly(q, 'enamel', side); };
    let tw = k.box(0.02, 0.04, 5.96, 1.96, 8, '#8f8576', 0, { lw: 1.2, iw: 0.5, ink: C.ink });
    // ściany przekroju widoczne od przodu i z góry
    tw += face(prof[1], prof[2], shade(C.enamel, 0.02)) + face(prof[2], prof[3], shade(C.enamel, 0.08));
    tw += face(prof[3], prof[4], shade(C.enamel, -0.12), 'L') + face(prof[4], prof[5], '#a9b39f') + face(prof[5], prof[6], shade(C.enamel, -0.22), 'L');
    // prawy bok (przekrój w x = X2)
    tw += poly(prof.map(([y, z]) => P(X2, y, z)), shade(C.enamel, -0.06)) + k.matPoly(prof.map(([y, z]) => P(X2, y, z)), 'enamel', 'R');
    tw += poly(prof.map(([y, z]) => P(X2, y, z)), 'url(#nap-kit-lit)');
    s += `<g filter="url(#nap-scribe-w)">${tw}</g>`;
    // kreska korpusu: tylna krawędź pokładu, prawy bok i załamania przekroju
    s += `<polyline points="${k.pts([P(X1, 0.1, 52), P(X1, 0.3, 57), P(X2, 0.3, 57)])}" fill="none"${stroke(C.ink, 1.3)}/>`;
    s += `<polygon points="${k.pts(prof.map(([y, z]) => P(X2, y, z)))}" fill="none"${stroke(C.ink, 1.2)}/>`;
    for (const [y, z] of [prof[3], prof[4], prof[5]]) s += `<polyline points="${k.pts([P(X1, y, z), P(X2, y, z)])}" fill="none"${stroke(C.line, 0.6)}/>`;
    // wnęka klawiatury: cztery rzędy okrągłych klawiszy bez liter (ciemne nasadki w kremowych obwódkach)
    {
      let keys = '';
      const at = (x, t) => {
        const y = 1.04 + (1.94 - 1.04) * t;
        const z = 47 + (15 - 47) * t;
        return P(x, y, z + 2.4);
      };
      [0.14, 0.36, 0.58, 0.8].forEach((t, r) => {
        for (let x = 0.55 + r * 0.12; x < 5.5; x += 0.42) {
          const p = at(x, t);
          keys += ell([p[0], p[1] + 1.4], 4.2, 2.3, '#2a201c') + ell(p, 4, 2.2, KEY, stroke(C.enamelL, 0.8)) + ell([p[0] + 0.8, p[1] - 0.5], 1.6, 0.8, 'rgba(255,248,232,.35)');
        }
      });
      const a = at(1.7, 0.97);
      const b = at(4.3, 0.97);
      keys += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="#2a201c" stroke-width="5.4" stroke-linecap="round"/><path d="M${n1(a[0])},${n1(a[1] - 0.6)} L${n1(b[0])},${n1(b[1] - 0.6)}" stroke="${C.enamelL}" stroke-width="3.4" stroke-linecap="round"/>`;
      s += keys;
    }
    // szpulki taśmy na pokładzie (koralowe pokrywki) i wałek z gałkami
    s += k.cyl(1.95, 0.72, 0.28, 3, '#3a2e2a', 57, { lw: 0.6, top: C.coral }) + k.cyl(4.05, 0.72, 0.28, 3, '#3a2e2a', 57, { lw: 0.6, top: C.coral });
    {
      const za = 66;
      const a = P(0.32, 0.5, za);
      const b = P(5.68, 0.5, za);
      s += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${C.ink}" stroke-width="15" stroke-linecap="butt"/>`;
      s += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="#2f2622" stroke-width="13" stroke-linecap="butt"/>`;
      s += `<path d="M${n1(a[0])},${n1(a[1] - 4)} L${n1(b[0])},${n1(b[1] - 4)}" stroke="#6b5d55" stroke-width="2"/>`;
      // gałki na końcach wałka (krem z mosiężnym środkiem)
      s += k.onR(5.68, 0.5 + 0.2, za + 8, `<circle cx="5.5" cy="8" r="9" fill="${C.enamel}" stroke="${C.ink}" stroke-width=".9"/><circle cx="5.5" cy="8" r="4" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".5"/>`);
      const L = P(0.2, 0.5, za);
      s += ell(L, 6, 8, C.enamelS, stroke(C.ink, 0.8));
      // dźwignia wózka z mosiądzu po lewej
      s += `<path d="M${n1(L[0] + 2)},${n1(L[1] - 3)} q-10,-6 -16,-18" fill="none" stroke="${C.brassS}" stroke-width="2.6" stroke-linecap="round"/><path d="M${n1(L[0] + 2)},${n1(L[1] - 3)} q-10,-6 -16,-18" fill="none" stroke="${C.brassL}" stroke-width=".8" stroke-linecap="round"/>`;
      // czysta kartka wychodząca z wałka, z lekko zawiniętym brzegiem (bez tekstu)
      const p1 = P(1.75, 0.42, za + 5);
      const p2 = P(4.25, 0.42, za + 5);
      const q2 = P(4.25, 0.3, za + 42);
      const q1 = P(1.75, 0.3, za + 42);
      s += `<path d="M${n1(p1[0])},${n1(p1[1])} L${n1(p2[0])},${n1(p2[1])} L${n1(q2[0])},${n1(q2[1])} C${n1(q2[0] - 2)},${n1(q2[1] - 6)} ${n1(q1[0] - 4)},${n1(q1[1] - 10)} ${n1(q1[0] - 6)},${n1(q1[1] - 4)} Z" fill="${C.paper}" stroke="${C.line}" stroke-width=".8"/>`;
      s += `<path d="M${n1(q1[0] - 6)},${n1(q1[1] - 4)} C${n1(q1[0] - 4)},${n1(q1[1] + 2)} ${n1(q1[0] + 4)},${n1(q1[1] + 2)} ${n1(q1[0] + 3)},${n1(q1[1] - 1)}" fill="${C.paperS}" stroke="${C.line}" stroke-width=".6"/>`;
      s += `<path d="M${n1(p1[0] + 6)},${n1(p1[1] - 3)} L${n1(q1[0] + 6)},${n1(q1[1] + 2)}" stroke="rgba(90,68,98,.12)" stroke-width="5"/>`;
      // listwa prowadząca kartkę
      s += `<path d="M${n1(P(1.5, 0.66, za + 6)[0])},${n1(P(1.5, 0.66, za + 6)[1])} L${n1(P(4.5, 0.66, za + 6)[0])},${n1(P(4.5, 0.66, za + 6)[1])}" stroke="${C.steelL}" stroke-width="1.6"/>`;
    }
    pieces.push({ d: D(3, 1), s: painted ? K.DEFS + GRAD + painted : s });
    // malowane drobiazgi (img/nsa-s-*.webp, z tych wektorów): prostokąt względem tylnego narożnika działki; '' bez obrazu
    const spr = (name, b, under = '') => (K.hasSprite?.(name) ? under + K.spriteRect(name, ox + b[0], oy + b[1], b[2], b[3]) : '');

    // ---------- biurka z pudełek zapałek z otwartym notesem i ołówkiem ----------
    const desk = (gx, gy, i) => {
      let t = k.ao(gx, gy, 16, 6, 0.3);
      // malowane biurko z pudełka zapałek z notesem i ołówkiem (img/nsa-s-desk.webp)
      if (K.hasSprite?.('desk')) { const [fx, fy] = P(gx, gy); return t + K.spriteRect('desk', fx - 15.5, fy - 23.5, 28.3, 30); }
      t += k.box(gx - 0.24, gy - 0.17, 0.48, 0.34, 15, C.kraft, 0, { lw: 0.9, iw: 0.4, ink: C.ink, mat: 'card' });
      // draska na boku i uchylona szufladka
      t += poly(k.fR(gx + 0.24, gy - 0.15, gy + 0.15, 4, 11), '#8a5a3a') + poly(k.fL(gy + 0.17, gx - 0.22, gx + 0.22, 1.5, 4.5), shade(C.kraft, -0.3));
      // otwarty notes: kremowe strony w linie, grzbiet, ołówek
      t += k.onT(gx - 0.2, gy - 0.13, 15.2, `<path d="M0,0 L8,-0.6 L8,10.4 L0,11 Z" fill="${C.paper}" stroke="${C.line2}" stroke-width=".45"/><path d="M8,-0.6 L16,0 L16,11 L8,10.4 Z" fill="${C.paperS}" stroke="${C.line2}" stroke-width=".45"/>`
        + [2.5, 4.5, 6.5, 8.5].map((y) => `<path d="M1,${y} H7 M9,${y} H15" stroke="#b9c6cf" stroke-width=".35"/>`).join('') + `<path d="M8,-0.6 V10.4" stroke="${C.line}" stroke-width=".5"/>`);
      const a = P(gx + 0.08, gy + 0.12, 15.6);
      t += `<path d="M${n1(a[0])},${n1(a[1])} l9,-4.5" stroke="#d1a031" stroke-width="1.6" stroke-linecap="round"/><path d="M${n1(a[0] + 9)},${n1(a[1] - 4.5)} l1.6,-.8" stroke="${C.rose}" stroke-width="1.6"/>`;
      return t + (i % 2 ? '' : k.button(P(gx - 0.12, gy + 0.08, 15.4), 1.6, C.coral));
    };
    SPOTS.forEach((sp, i) => {
      const dx = sp.x + 0.32;
      const dy = sp.y - 0.36;
      pieces.push({ d: D(dx, dy), s: desk(dx, dy, i) });
    });
    // kubki z ołówkami przy biurkach
    const cup = (gx, gy, col) => {
      const [fx, fy] = P(gx, gy);
      if (K.hasSprite?.('cup')) return k.ao(gx, gy, 9, 3.6, 0.3) + K.spriteRect('cup', fx - 8.55, fy - 33.8, 17.1, 37.5);
      let t = k.ao(gx, gy, 9, 3.6, 0.3) + k.cyl(gx, gy, 0.15, 13, col, 0, { lw: 0.8, top: '#3a2e2a', mat: 'enamel', matTop: false });
      const [cx, cy] = P(gx, gy, 13);
      for (const [dx, h, c] of [[-3, 14, '#d1a031'], [-1, 18, C.coral], [1.5, 12, C.sage], [3.2, 16, '#7f549e'], [0.4, 20, '#d1a031']]) t += `<path d="M${n1(cx + dx)},${n1(cy)} l${n1(dx * 0.25)},${-h}" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="${n1(cx + dx * 1.25)}" cy="${n1(cy - h)}" r=".8" fill="${C.rose}"/>`;
      return t;
    };
    pieces.push({ d: D(1.72, 2.62), s: cup(1.72, 2.62, C.terra) });
    pieces.push({ d: D(4.6, 2.55), s: cup(4.6, 2.55, C.brass) });

    // ---------- lewa krawędź: stos zeszytów i kopert przewiązany sznurkiem, sznurek z suszącymi się kartkami ----------
    {
      let t = k.books(0.18, 3.18, 0.62, 0.48, [[C.sage, 7], [C.paper, 4], [C.blush, 8], [C.kraft, 5], [C.slate, 7], [C.paper, 4], [C.oat, 8], [C.rose, 6]], 0, { jitter: 0.05 });
      t += seg(P(0.49, 3.66, 49), P(0.49, 3.66, 1), C.twine, 0.8) + seg(P(0.8, 3.42, 49), P(0.8, 3.42, 1), C.twine, 0.8);
      pieces.push({ d: D(0.5, 3.42), s: spr('books', [-115.05, 4.8, 42.6, 66.2]) || t });
    }
    {
      const X = 0.42;
      const ya = 4.05;
      const yb = 5.62;
      const zr = (y) => 40 - 4.5 * Math.sin((Math.PI * (y - ya)) / (yb - ya));
      const post = (y) => {
        const b = P(X, y);
        return k.ao(X, y, 6, 2.4, 0.3) + seg(b, P(X, y, 44), C.walnutS, 2.2) + seg(P(X, y - 0.06, 47), P(X, y, 42), C.walnutS, 1.3) + seg(P(X, y + 0.06, 47), P(X, y, 42), C.walnutS, 1.3);
      };
      let c = post(ya);
      const rope = [];
      for (let i = 0; i <= 14; i++) {
        const y = ya + ((yb - ya) * i) / 14;
        rope.push(P(X, y, zr(y)));
      }
      c += k.line(rope, C.twine, 0.7);
      c += post(yb);
      // kartki: każda kołysze się na swojej klamerce (sway wokół punktu zaczepienia)
      for (let i = 0; i < 5; i++) {
        const s1 = ya + 0.14 + i * 0.29;
        const s2 = s1 + 0.22;
        const zm = zr((s1 + s2) / 2);
        const pin = P(X, (s1 + s2) / 2, zm);
        const a = P(X, s1, zr(s1));
        const b = P(X, s2, zr(s2));
        const h = 14 + (i % 3) * 1.5;
        const pg = `<path d="M${n1(a[0] - pin[0])},${n1(a[1] - pin[1])} L${n1(b[0] - pin[0])},${n1(b[1] - pin[1])} L${n1(b[0] - pin[0])},${n1(b[1] - pin[1] + h)} L${n1(a[0] - pin[0])},${n1(a[1] - pin[1] + h)} Z" fill="${i % 2 ? C.paper : C.paperS}" stroke="${C.line2}" stroke-width=".45"/>`
          + `<rect x="-1" y="-2.4" width="2" height="4" fill="${C.walnutL}" stroke="${C.walnutS}" stroke-width=".3"/>`;
        c += `<g transform="translate(${n1(pin[0])},${n1(pin[1])})"><g class="sway" style="animation-delay:-${(i * 0.7).toFixed(1)}s">${pg}</g></g>`;
      }
      pieces.push({ d: D(X, 4.8), s: c });
    }
    // ---------- butelka atramentu z mosiężną nakrętką ----------
    {
      const [gx, gy] = [2.55, 5.55];
      const [cx, cy] = P(gx, gy);
      let t = k.ao(gx, gy, 18, 7, 0.3);
      const body = `M${n1(cx - 14)},${n1(cy - 2)} L${n1(cx - 14)},${n1(cy - 18)} Q${n1(cx - 14)},${n1(cy - 24)} ${n1(cx - 6)},${n1(cy - 25)} L${n1(cx + 6)},${n1(cy - 25)} Q${n1(cx + 14)},${n1(cy - 24)} ${n1(cx + 14)},${n1(cy - 18)} L${n1(cx + 14)},${n1(cy - 2)} Q${n1(cx)},${n1(cy + 5)} ${n1(cx - 14)},${n1(cy - 2)} Z`;
      t += `<path d="${body}" fill="#4a3426"/><path d="${body}" fill="url(#nap-kit-cy)"/>`;
      t += `<path d="M${n1(cx - 12)},${n1(cy - 9)} Q${n1(cx)},${n1(cy - 5)} ${n1(cx + 12)},${n1(cy - 9)} L${n1(cx + 12)},${n1(cy - 3)} Q${n1(cx)},${n1(cy + 2)} ${n1(cx - 12)},${n1(cy - 3)} Z" fill="#2a1d14" opacity=".55"/>`;
      t += `<path d="M${n1(cx + 7)},${n1(cy - 21)} Q${n1(cx + 11)},${n1(cy - 18)} ${n1(cx + 10)},${n1(cy - 6)}" fill="none" stroke="#fff6e8" stroke-width="1.4" opacity=".55"/>`;
      t += `<path d="${body}" fill="none"${stroke(C.ink, 1)}/>`;
      t += k.cyl(gx, gy, 0.12, 8, C.brass, 25, { lw: 0.6 }) + k.onL(gy + 0.1, gx - 0.12, 20, `<rect x="0" y="0" width="9" height="6" fill="${C.paper}" stroke="${C.line2}" stroke-width=".4"/>`);
      pieces.push({ d: D(gx, gy), s: spr('ink', [-109.8, 96.6, 27.5, 36], k.ao(gx, gy, 18, 7, 0.3)) || t });
    }
    // ---------- wiklinowy koszyk na listy z kopertami i mosiężnym przyciskiem do papieru ----------
    {
      let t = k.ao(5.0, 5.5, 32, 10, 0.26);
      t += k.box(4.45, 5.18, 1.1, 0.62, 8, C.jute, 0, { lw: 0.9, iw: 0.4, ink: C.ink, top: '#a88d66', mat: 'jute' });
      for (let x = 4.55; x < 5.5; x += 0.12) t += seg(P(x, 5.8, 1), P(x, 5.8, 7), C.juteS, 0.6);
      for (let i = 0; i < 4; i++) t += k.box(4.55 + i * 0.03, 5.26 - i * 0.02, 0.9, 0.46, 1.4, i % 2 ? C.paper : C.kraftL, 6 + i * 1.5, { lw: 0.4, iw: 0.25 });
      t += k.onT(4.62, 5.3, 12.2, '<path d="M0,0 L16,0 L8,7 Z" fill="none" stroke="#b9a37f" stroke-width=".5"/>');
      t += k.cyl(5.15, 5.45, 0.13, 5, C.brass, 12.2, { lw: 0.6, top: C.brassL });
      pieces.push({ d: D(5.0, 5.5), s: spr('tray', [-43.2, 145.1, 55, 36.5], k.ao(5.0, 5.5, 32, 10, 0.26)) || t });
    }
    return pieces;
  }

  (window.Places = window.Places || {}).scribe = {
    name: 'Pisarnia',
    sub: 'teksty i dokumenty',
    plot: [6, 6],
    ground: [{ rect: [0, 0, 6, 6], type: 'paved' }],
    block: [[0, 0, 6, 2], [1, 2, 2, 1], [4, 2, 2, 1], [0, 3, 1, 3], [2, 5, 1, 1], [4, 5, 2, 1]],
    door: [3, 5],
    spots: SPOTS,
    sign: [3.0, 1.24, 128],
    draw,
  };
})();
