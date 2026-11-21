'use strict';
// Obozowisko (czekają na Twoją wiadomość): namiot dowódcy z lnu i czerwieni, dwa namioty kalenicowe,
// duże ognisko z kociołkiem na trójnogu, śpiący na skórach wokół ognia, broń w kozłach przy wejściu.
// Namioty, broń w kozłach, trójnóg, drewno i skrzynia są malowane (art.js, img/blb-*.webp); bez obrazów wektor.
(() => {
  const FIRE = [3.45, 3.1];
  // Silnik kładzie każdego odpoczywającego na plecach głową w lewo (twarz 1): ciało ok. 52 px w lewo od stóp,
  // włócznia do ok. 69 px (stanowisko = stopy). Rozstawienie sprawdzone tak, żeby ciała, namioty i ognisko się nie zasłaniały.
  // Kolejność: pierwszy przychodzący kładzie się na widoku przy ogniu, dalsi wokół.
  const RESTS = [[4.02, 4.69], [4.54, 1.2], [2.34, 4.82], [5.61, 3.82], [1.77, 2.07]];
  const LINEN = '#e2d4b0';
  const CRIMSON = '#8f2f26';
  const ROPE = '#8a7650';
  const POLE = '#5a3b1c';

  (window.Places = window.Places || {}).camp = {
    name: 'Obozowisko',
    sub: 'czekają na Twoją wiadomość',
    plot: [6, 6],
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }],
    // Namioty, ognisko i rekwizyty (kozły z bronią, sznur z płaszczami, drewno, kłody) — tędy nikt nie chodzi.
    block: [[0, 0, 4, 2], [4, 0, 1, 1], [0, 2, 1, 2], [1, 3, 1, 1], [0, 4, 2, 2], [3, 3, 2, 1], [5, 5, 1, 1]],
    door: [5, 0],
    spots: RESTS.map(([x, y]) => ({ x, y, face: 1, act: 'camp' })),
    sign: [1.6, 0.6, 96],

    draw(x0, y0, A) {
      const { poly, seg, shade, n1 } = A;
      const P = (x, y, z = 0) => A.iso(x0 + x, y0 + y, z);
      const D = (x, y) => x0 + x + y0 + y;
      const pt = (p) => `${n1(p[0])},${n1(p[1])}`;
      const ell = ([x, y], rx, ry, fill, extra = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
      const scaleAt = ([x, y], k, inner) => `<g transform="translate(${n1(x)},${n1(y)}) scale(${k}) translate(${n1(-x)},${n1(-y)})">${inner}</g>`;
      // Lina odciągu z lekkim zwisem i śledź wbity w ziemię.
      const rope = (a, b, sag = 2) => {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
        return `<path d="M${pt(a)} Q${pt(m)} ${pt(b)}" fill="none" stroke="${ROPE}" stroke-width=".8"/>`;
      };
      const peg = (q) => seg([q[0] - 0.6, q[1] + 1], [q[0] + 0.6, q[1] - 3.2], '#4a3018', 1.6);
      // Wypukła otoczka punktów ekranu (cień namiotu na ziemi).
      const hull = (pts) => {
        const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        const lo = [];
        const up = [];
        for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
        for (const q of p.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
        return lo.slice(0, -1).concat(up.slice(0, -1));
      };
      // Cień namiotu: podstawa i rzut kalenicy w lewo (słońce z prawej u góry).
      const tentShadow = (x, y, w, d, h, axis, a = 0.24) => {
        const s = h / 40;
        const r = axis === 'x' ? [[x, y + d / 2], [x + w, y + d / 2]] : [[x + w / 2, y], [x + w / 2, y + d]];
        const pts = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d), ...r.map(([rx, ry]) => P(rx - s, ry + s))];
        return poly(hull(pts), `rgba(40,28,12,${a})`);
      };
      // Dolny brzeg płótna między śledziami lekko podwinięty (łuki), od a do b w płaszczyźnie z = 0.
      const hem = (a, b, n) => {
        let s = '';
        for (let k = 0; k < n; k++) {
          const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const q0 = p(k / n);
          const q1 = p((k + 1) / n);
          const m = p((k + 0.5) / n);
          s += ` Q${n1(m[0])},${n1(m[1] - 5)} ${n1(q1[0])},${n1(q1[1])}`;
          if (!k) s = `${n1(q0[0])},${n1(q0[1])}` + s;
        }
        return s;
      };

      // Malowane płótno (art.js, img/bld-canvas.webp): sam splot i szwy na barwie namiotu; side L — lico ku +y, R — ku +x.
      const cv = (d, side) => (A.akHas?.('canvas') ? `<path d="${d}" fill="url(#akcanvas${side})"/>` : '');
      const cvP = (pts, side) => cv(`M${pts.map(pt).join(' L')} Z`, side);

      // Namiot kalenicowy z kalenicą wzdłuż x; wejście w szczycie od +x (na prawo w dół ekranu).
      const tentX = ({ x, y, w, d, h, c, band }) => {
        const x1 = x + w;
        const y1 = y + d;
        const ym = y + d / 2;
        const xm = x + w / 2;
        const slope = shade(c, -0.17);
        const gable = shade(c, -0.03);
        let s = '';
        // Tylny odciąg (wystaje zza płótna).
        s += rope(P(x - 0.03, ym, h + 2), P(x - 0.5, ym)) + peg(P(x - 0.5, ym));
        // Połać od +y: kalenica lekko opada między masztami, dół podwinięty między śledziami.
        const R0 = P(x, ym, h);
        const R1 = P(x1, ym, h);
        const sagC = P(xm, ym, h - Math.min(7, 3.5 * w));
        s += `<path d="M${pt(R0)} L${hem(P(x, y1), P(x1, y1), 3)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z" fill="${slope}"/>`;
        s += cv(`M${pt(R0)} L${hem(P(x, y1), P(x1, y1), 3)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z`, 'L');
        s += `<path d="M${pt(R0)} L${hem(P(x, y1), P(x1, y1), 3)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z" fill="url(#aoV)"/>`;
        // Szwy płótna i ozdobny pas przy dole.
        for (const t of [1 / 3, 2 / 3]) s += seg(P(x + w * t, y1, 2), P(x + w * t, ym, h - 5), shade(c, -0.3), 0.7);
        const bz = (f) => [y1 - f * (d / 2), f * h];
        const [ya, za] = bz(0.16);
        const [yb, zb] = bz(0.27);
        s += poly([P(x, ya, za), P(x1, ya, za), P(x1, yb, zb), P(x, yb, zb)], band);
        // Szczyt od +x z wejściem: ciemne wnętrze, odchylona i przywiązana poła.
        s += `<path d="M${pt(P(x1, ym, h))} L${hem(P(x1, y1), P(x1, y), 2)} Z" fill="${gable}"/>` + cv(`M${pt(P(x1, ym, h))} L${hem(P(x1, y1), P(x1, y), 2)} Z`, 'R');
        s += poly([P(x1, y1 - (d / 2) * 0.16, za), P(x1, y + (d / 2) * 0.16, za), P(x1, y + (d / 2) * 0.27, zb), P(x1, y1 - (d / 2) * 0.27, zb)], shade(band, 0.06));
        s += poly([P(x1, ym, h - 8), P(x1, ym - 0.26, 0), P(x1, ym + 0.3, 0)], '#2b1c12');
        s += poly([P(x1, ym + 0.3, 0), P(x1, ym + 0.08, 0), P(x1, ym, h * 0.42)], '#3d2a1a');
        s += poly([P(x1, ym + 0.01, h - 8), P(x1, ym + 0.32, 0.5), P(x1 + 0.2, ym + 0.17, 4)], shade(c, 0.1), ` stroke="${shade(c, -0.32)}" stroke-width=".6"`);
        s += seg(P(x1 + 0.04, ym + 0.22, 8), P(x1, ym + 0.33, 10), ROPE, 0.9);
        // Grzbiet: jaśniejsza krawędź i maszt z gałką.
        s += `<path d="M${pt(R0)} Q${pt(sagC)} ${pt(R1)}" fill="none" stroke="${shade(c, 0.12)}" stroke-width="1.3"/>`;
        s += seg(P(x1 + 0.01, ym, 0), P(x1 + 0.01, ym, h + 6), POLE, 1.7) + ell(P(x1 + 0.01, ym, h + 7), 1.6, 1.6, '#c99a45');
        // Odciągi: z przodu ze szczytu, z boku od połaci do śledzi.
        s += rope(P(x1 + 0.01, ym, h + 4), P(x1 + 0.55, ym)) + peg(P(x1 + 0.55, ym));
        for (const t of [0.18, 0.82]) {
          const a = P(x + w * t, y1 - (d / 2) * 0.42, h * 0.42);
          const b = P(x + w * t - 0.05, y1 + 0.42);
          s += rope(a, b, 1.5) + peg(b);
        }
        return s;
      };

      // Namiot kalenicowy z kalenicą wzdłuż y; wejście w szczycie od +y (na lewo w dół ekranu).
      const tentY = ({ x, y, w, d, h, c, band }) => {
        const x1 = x + w;
        const y1 = y + d;
        const xm = x + w / 2;
        const ym = y + d / 2;
        const slope = shade(c, -0.06);
        const gable = shade(c, -0.22);
        let s = '';
        s += rope(P(xm, y - 0.03, h + 2), P(xm, y - 0.5)) + peg(P(xm, y - 0.5));
        const R0 = P(xm, y, h);
        const R1 = P(xm, y1, h);
        const sagC = P(xm, ym, h - Math.min(7, 3.5 * d));
        // Połać od +x (jaśniejsza, w słońcu).
        s += `<path d="M${pt(R0)} L${hem(P(x1, y), P(x1, y1), 3)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z" fill="${slope}"/>`;
        s += cv(`M${pt(R0)} L${hem(P(x1, y), P(x1, y1), 3)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z`, 'R');
        s += `<path d="M${pt(R0)} L${hem(P(x1, y), P(x1, y1), 3)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z" fill="url(#aoV)"/>`;
        for (const t of [1 / 3, 2 / 3]) s += seg(P(x1, y + d * t, 2), P(xm, y + d * t, h - 5), shade(c, -0.22), 0.7);
        const bz = (f) => [x1 - f * (w / 2), f * h];
        const [xa, za] = bz(0.16);
        const [xb, zb] = bz(0.27);
        s += poly([P(xa, y, za), P(xa, y1, za), P(xb, y1, zb), P(xb, y, zb)], band);
        // Szczyt od +y z wejściem.
        s += `<path d="M${pt(P(xm, y1, h))} L${hem(P(x, y1), P(x1, y1), 2)} Z" fill="${gable}"/>` + cv(`M${pt(P(xm, y1, h))} L${hem(P(x, y1), P(x1, y1), 2)} Z`, 'L');
        s += poly([P(x + (w / 2) * 0.16, y1, za), P(x1 - (w / 2) * 0.16, y1, za), P(x1 - (w / 2) * 0.27, y1, zb), P(x + (w / 2) * 0.27, y1, zb)], shade(band, -0.14));
        s += poly([P(xm, y1, h - 8), P(xm - 0.28, y1, 0), P(xm + 0.26, y1, 0)], '#24170e');
        s += poly([P(xm - 0.28, y1, 0), P(xm - 0.06, y1, 0), P(xm, y1, h * 0.42)], '#36251a');
        s += poly([P(xm - 0.01, y1, h - 8), P(xm - 0.3, y1, 0.5), P(xm - 0.16, y1 + 0.2, 4)], shade(c, -0.02), ` stroke="${shade(c, -0.4)}" stroke-width=".6"`);
        s += seg(P(xm - 0.22, y1 + 0.04, 8), P(xm - 0.33, y1, 10), ROPE, 0.9);
        s += `<path d="M${pt(R0)} Q${pt(sagC)} ${pt(R1)}" fill="none" stroke="${shade(c, 0.1)}" stroke-width="1.3"/>`;
        s += seg(P(xm, y1 + 0.01, 0), P(xm, y1 + 0.01, h + 6), POLE, 1.7) + ell(P(xm, y1 + 0.01, h + 7), 1.6, 1.6, '#c99a45');
        s += rope(P(xm, y1 + 0.01, h + 4), P(xm, y1 + 0.55)) + peg(P(xm, y1 + 0.55));
        for (const t of [0.18, 0.82]) {
          const a = P(x1 - (w / 2) * 0.42, y + d * t, h * 0.42);
          const b = P(x1 + 0.42, y + d * t - 0.05);
          s += rope(a, b, 1.5) + peg(b);
        }
        return s;
      };

      // Namiot dowódcy: lniane ściany w czerwone pasy, dach z czerwonego płótna z frędzlami,
      // wejście z podwiniętymi połami od +x, proporzec na maszcie.
      const pavilion = ({ x, y, w, d, hw, h }) => {
        const x1 = x + w;
        const y1 = y + d;
        const ym = y + d / 2;
        const xm = x + w / 2;
        const o = 0.1;
        const roof = CRIMSON;
        let s = '';
        // Tylne odciągi.
        s += rope(P(x - o, ym, h + 2), P(x - 0.6, ym)) + peg(P(x - 0.6, ym));
        s += rope(P(x - o, y - o, hw), P(x - 0.42, y - 0.42)) + peg(P(x - 0.42, y - 0.42));
        // Ściany: od +y (cień) i od +x (słońce), pionowe pasy.
        s += poly(A.faceL(y0 + y1, x0 + x, x0 + x1, 0, hw), shade(LINEN, -0.2)) + poly(A.faceL(y0 + y1, x0 + x, x0 + x1, 0, hw), 'url(#aoV)');
        s += poly(A.faceR(x0 + x1, y0 + y, y0 + y1, 0, hw), shade(LINEN, -0.04));
        s += cvP(A.faceL(y0 + y1, x0 + x, x0 + x1, 0, hw), 'L') + cvP(A.faceR(x0 + x1, y0 + y, y0 + y1, 0, hw), 'R');
        for (let t = 0.125; t < 1; t += 0.25) s += poly(A.faceL(y0 + y1, x0 + x + w * t - 0.05, x0 + x + w * t + 0.05, 0, hw), shade(CRIMSON, -0.12));
        for (const t of [0.12, 0.88]) s += poly(A.faceR(x0 + x1, y0 + y + d * t - 0.05, y0 + y + d * t + 0.05, 0, hw), CRIMSON);
        // Szczyt od +x nad ścianą (wcofany pod okapem) z wejściem.
        s += poly([P(x1, y, hw), P(x1, y1, hw), P(x1, ym, h)], shade(LINEN, -0.02));
        s += poly([P(x1, ym, h - 9), P(x1, ym - 0.3, 0), P(x1, ym + 0.32, 0)], '#24170e');
        s += poly([P(x1, ym + 0.32, 0), P(x1, ym + 0.1, 0), P(x1, ym, hw + 10)], '#3a281a');
        // Poły podwinięte i przewiązane po obu stronach wejścia.
        s += poly([P(x1, ym, h - 9), P(x1, ym - 0.3, 0), P(x1, ym - 0.42, 0), P(x1 + 0.03, ym - 0.12, hw + 12)], shade(LINEN, 0.08), ` stroke="${shade(LINEN, -0.35)}" stroke-width=".6"`);
        s += poly([P(x1, ym, h - 9), P(x1, ym + 0.32, 0), P(x1, ym + 0.44, 0), P(x1 + 0.03, ym + 0.14, hw + 12)], shade(LINEN, -0.06), ` stroke="${shade(LINEN, -0.35)}" stroke-width=".6"`);
        for (const k of [-1, 1]) s += seg(P(x1 + 0.02, ym + k * 0.3, 15), P(x1 + 0.02, ym + k * 0.36, 17), CRIMSON, 1.6);
        // Dach: połać od +y z opadającą kalenicą, grubość płótna na czołach, frędzle wzdłuż okapów.
        const E0 = P(x - o, y1 + o, hw - 2);
        const E1 = P(x1 + o, y1 + o, hw - 2);
        const R0 = P(x - o, ym, h);
        const R1 = P(x1 + o, ym, h);
        const sagC = P(xm, ym, h - 6);
        s += `<path d="M${pt(R0)} L${pt(E0)} L${pt(E1)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z" fill="${shade(roof, -0.14)}"/>`;
        s += cv(`M${pt(R0)} L${pt(E0)} L${pt(E1)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z`, 'L');
        s += `<path d="M${pt(R0)} L${pt(E0)} L${pt(E1)} L${pt(R1)} Q${pt(sagC)} ${pt(R0)} Z" fill="url(#roofV)"/>`;
        for (let t = 0.2; t < 1; t += 0.2) s += seg(P(x - o + (w + 2 * o) * t, y1 + o, hw - 1), P(x - o + (w + 2 * o) * t, ym, h - 6 * Math.sin(Math.PI * t)), shade(roof, -0.3), 0.7);
        s += poly([E1, R1, P(x1 + o, ym, h - 2.5), P(x1 + o, y1 + o, hw - 4.5)], shade(roof, -0.32));
        s += poly([R1, P(x1 + o, y - o, hw - 2), P(x1 + o, y - o, hw - 4.5), P(x1 + o, ym, h - 2.5)], shade(roof, -0.2));
        // Frędzle (półkola) pod okapem od +y i pod czołem dachu od +x.
        const scallops = (a, b, n, c) => {
          let r = '';
          for (let k = 0; k < n; k++) {
            const p0 = [a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)];
            const p1 = [a[0] + (b[0] - a[0]) * ((k + 1) / n), a[1] + (b[1] - a[1]) * ((k + 1) / n)];
            r += `<path d="M${pt(p0)} Q${n1((p0[0] + p1[0]) / 2)},${n1((p0[1] + p1[1]) / 2 + 6)} ${pt(p1)} Z" fill="${c}"/>`;
          }
          return r;
        };
        s += scallops(E0, E1, 9, shade(roof, -0.05));
        s += scallops(E1, P(x1 + o, ym, h - 2.5), 4, shade(roof, -0.12)) + scallops(P(x1 + o, ym, h - 2.5), P(x1 + o, y - o, hw - 4.5), 4, shade(roof, -0.02));
        s += `<path d="M${pt(R0)} Q${pt(sagC)} ${pt(R1)}" fill="none" stroke="${shade(roof, 0.12)}" stroke-width="1.4"/>`;
        // Maszt z proporcem nad wejściem.
        const top = P(x1 + o + 0.02, ym, h + 26);
        s += seg(P(x1 + o + 0.02, ym, h - 2), top, POLE, 1.8) + ell(top, 2, 2, '#c99a45');
        s += `<g transform="translate(${n1(top[0])},${n1(top[1] + 2)})"><g class="cloth"><path d="M0,0 C6,-1.5 12,2.5 22,1.5 L15,5.5 L22,10 C12,9 6,12.5 0,11 Z" fill="${CRIMSON}" stroke="${shade(CRIMSON, -0.4)}" stroke-width=".6"/><path d="M5,8.2 L8,2.8 L11,8.2" fill="none" stroke="#f3e5c4" stroke-width="1.2" stroke-linejoin="round"/></g></g>`;
        // Przednie odciągi z narożników okapu.
        for (const [a, b] of [[P(x1 + o, y1 + o, hw - 3), P(x1 + 0.5, y1 + 0.42)], [P(x1 + o, y - o, hw - 3), P(x1 + 0.55, y - 0.3)], [P(x - o, y1 + o, hw - 3), P(x - 0.38, y1 + 0.45)]]) s += rope(a, b, 1.5) + peg(b);
        return s;
      };

      // Kłoda leżąca wzdłuż osi x albo y: walec z korą i jasnym czołem od strony widza.
      const logAt = (x, y, axis, L = 0.62, r = 4.2, c = '#7a5230') => {
        const a = axis === 'x' ? [x - L / 2, y] : [x, y - L / 2];
        const b = axis === 'x' ? [x + L / 2, y] : [x, y + L / 2];
        const o = axis === 'x' ? [0, 0.07] : [0.07, 0];
        let s = A.shadow(P(x - 0.05, y + 0.05), 14, 4.5);
        s += poly([P(a[0], a[1], 2 * r), P(b[0], b[1], 2 * r), P(b[0] + o[0], b[1] + o[1], r), P(b[0], b[1], 0), P(a[0], a[1], 0), P(a[0] + o[0], a[1] + o[1], r)], c);
        s += poly([P(a[0], a[1], 2 * r), P(b[0], b[1], 2 * r), P(b[0] - o[0], b[1] - o[1], r * 1.4), P(a[0] - o[0], a[1] - o[1], r * 1.4)], shade(c, 0.12));
        s += seg(P(a[0] + o[0] * 0.5, a[1] + o[1] * 0.5, r * 0.6), P(b[0] + o[0] * 0.5, b[1] + o[1] * 0.5, r * 0.6), shade(c, -0.3), 0.8);
        const e = P(b[0], b[1], r);
        s += ell(e, 3.4, r * 1.05, '#c79a62', ` stroke="${shade(c, -0.3)}" stroke-width=".8"`) + ell(e, 1.4, r * 0.45, 'none', ' stroke="#a87a48" stroke-width=".6"');
        return s;
      };
      const out = [];

      // Namioty (lokalnie): dowódcy w tylnym rogu, czerwony przy tylnej prawej krawędzi, mały lniany w lewym rogu.
      const T1 = { x: 0.3, y: 0.25, w: 1.95, d: 1.55, hw: 16, h: 54 };
      const T3 = { x: 2.62, y: 0.25, w: 1.28, d: 1.3, h: 46, c: CRIMSON, band: LINEN };
      const T2 = { x: 0.2, y: 4.05, w: 1.0, d: 1.7, h: 38, c: LINEN, band: CRIMSON };

      // ---------- ziemia: wydeptany krąg i blask ognia, cienie, posłania ----------
      {
        const c = P(...FIRE);
        let g = '<defs><radialGradient id="campGlow"><stop offset="0" stop-color="rgba(255,190,90,.42)"/><stop offset=".55" stop-color="rgba(240,150,60,.16)"/><stop offset="1" stop-color="rgba(240,150,60,0)"/></radialGradient></defs>';
        // Udeptana ziemia wokół ognia i ścieżka od wejścia.
        g += ell([c[0] + 4, c[1] + 10], 132, 62, 'rgba(110,86,56,.2)');
        g += poly([P(5.15, 0), P(5.85, 0), P(5.7, 1.6), P(4.9, 2.6), P(4.2, 2.6), P(4.9, 1.4)], 'rgba(110,86,56,.16)');
        g += ell(c, 96, 46, 'url(#campGlow)');
        g += ell([c[0] + 4, c[1] + 2], 30, 13, 'rgba(70,60,50,.35)');
        // Cienie namiotów.
        g += tentShadow(T1.x - 0.1, T1.y - 0.1, T1.w + 0.2, T1.d + 0.2, T1.h, 'x', 0.26);
        g += tentShadow(T3.x, T3.y, T3.w, T3.d, T3.h, 'y');
        g += tentShadow(T2.x, T2.y, T2.w, T2.d, T2.h, 'x');
        // Słoma rozrzucona przy namiotach.
        for (const [x, y] of [[2.45, 1.75], [2.3, 2.0], [1.35, 3.6], [1.5, 3.85], [4.6, 1.75], [0.9, 2.2]]) {
          const q = P(x, y);
          g += seg([q[0] - 4, q[1]], [q[0] + 3, q[1] - 1.5], 'rgba(214,190,120,.7)', 0.8) + seg([q[0] - 2, q[1] + 1.5], [q[0] + 4, q[1] + 0.5], 'rgba(200,175,105,.6)', 0.8);
        }
        // Posłania: owcza skóra pod leżącym i zwinięty płaszcz pod głową. Leżący bohater (skala 1,45) zajmuje
        // od stóp (+8,5 px) do końca grzebienia (−44 px), czyli ok. 52 px; skóra ma ok. 1,05 tej długości (55 px)
        // i leży poziomo na ekranie, bo tak leży postać. Kształt skóry z czterema łapami, brzeg z kępkami runa.
        const HIDE = [[-1, 0], [-0.97, -0.5], [-1.07, -0.96], [-0.8, -0.84], [-0.4, -0.98], [0, -1], [0.4, -0.98], [0.8, -0.86], [1.05, -0.98], [0.97, -0.5],
          [1, 0], [0.97, 0.5], [1.06, 0.98], [0.8, 0.88], [0.4, 1], [0, 1.02], [-0.4, 1], [-0.8, 0.88], [-1.05, 0.98], [-0.97, 0.5]];
        const closed = (q) => {
          let d = `M${pt(q[0])}`;
          for (let k = 0; k < q.length; k++) {
            const p0 = q[(k - 1 + q.length) % q.length];
            const p1 = q[k];
            const p2 = q[(k + 1) % q.length];
            const p3 = q[(k + 2) % q.length];
            d += ` C${n1(p1[0] + (p2[0] - p0[0]) / 6)},${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)},${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${pt(p2)}`;
          }
          return `${d} Z`;
        };
        g += '<defs><radialGradient id="campHide" cx=".6" cy=".36" r=".66"><stop offset="0" stop-color="#fff2d6" stop-opacity=".24"/><stop offset=".5" stop-color="#fff2d6" stop-opacity="0"/><stop offset="1" stop-color="#2a1a08" stop-opacity=".38"/></radialGradient>'
          + '<linearGradient id="campRoll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4503f"/><stop offset=".42" stop-color="#8f2f26"/><stop offset="1" stop-color="#561510"/></linearGradient></defs>';
        RESTS.forEach(([x, y], i) => {
          const [sx, sy] = P(x, y);
          const fur = ['#b39567', '#9a7b50', '#c2a674', '#8d6d47', '#a98b5e'][i];
          const cx = sx - 18;
          const cy = sy + 1;
          const jit = (k) => Math.sin(i * 12.9898 + k * 78.233) * 0.045;
          const q = HIDE.map(([u, v], k) => [cx + u * (27.5 + jit(k) * 18), cy + v * (7.6 + jit(k + 5) * 6)]);
          // Cień tylko przy krawędzi (skóra leży płasko), lekko w lewo jak wszystkie cienie.
          g += `<path d="${closed(q.map(([a, b]) => [a - 1.3, b + 1.3]))}" fill="rgba(40,28,12,.2)"/>`;
          g += `<path d="${closed(q)}" fill="${fur}" stroke="${shade(fur, -0.4)}" stroke-width=".55"/>`;
          g += `<path d="${closed(q)}" fill="url(#campHide)"/>`;
          // Runo: kępki na brzegu i kędziory wełny (ciemne w zagłębieniach, jasne na wierzchu).
          let tuft = '';
          for (let k = 0; k < q.length; k += 2) {
            const [a, b] = q[k];
            const ox = (a - cx) / 27.5;
            const oy = (b - cy) / 7.6;
            tuft += `M${n1(a - ox * 1.2)},${n1(b - oy * 1.2)} l${n1(ox * 1.8)},${n1(oy * 1)} `;
          }
          g += `<path d="${tuft}" fill="none" stroke="${shade(fur, 0.16)}" stroke-width=".9" stroke-linecap="round"/>`;
          let dark = '';
          let light = '';
          for (let k = 0; k < 16; k++) {
            const u = Math.sin(i * 3.1 + k * 2.39) * 0.82;
            const v = Math.sin(i * 1.7 + k * 4.11) * 0.62;
            const a = cx + u * 27.5;
            const b = cy + v * 7.6;
            if (k % 3 === 2) light += `M${n1(a)},${n1(b - 0.6)} q1,-1.1 2,0 `;
            else dark += `M${n1(a)},${n1(b)} q1.1,1.2 2.2,0 q.9,-1 1.8,0 `;
          }
          g += `<path d="${dark}" fill="none" stroke="${shade(fur, -0.3)}" stroke-width=".65" stroke-linecap="round"/>`;
          g += `<path d="${light}" fill="none" stroke="${shade(fur, 0.34)}" stroke-width=".6" stroke-linecap="round"/>`;
          // Zwinięty płaszcz pod głową: walec z czołem spirali od strony końca grzebienia.
          const rx0 = sx - 47.5;
          const ry0 = sy - 5.2;
          g += `<rect x="${n1(rx0 - 1)}" y="${n1(ry0 + 1.4)}" width="15" height="6.4" rx="3.2" fill="rgba(40,20,8,.25)"/>`;
          g += `<rect x="${n1(rx0)}" y="${n1(ry0)}" width="15.5" height="6.6" rx="3.3" fill="url(#campRoll)" stroke="#45110d" stroke-width=".7"/>`;
          g += `<path d="M${n1(rx0 + 4)},${n1(ry0 + 1.3)} H${n1(rx0 + 13.4)}" stroke="rgba(255,214,190,.35)" stroke-width=".9" stroke-linecap="round"/>`;
          g += `<ellipse cx="${n1(rx0 + 2.2)}" cy="${n1(ry0 + 3.3)}" rx="1.9" ry="3.1" fill="#a63a2e" stroke="#45110d" stroke-width=".6"/>`;
          g += `<path d="M${n1(rx0 + 2.2)},${n1(ry0 + 3.3)} q.9,-.2 .7,-1.2 q-.5,-1.2 -1.4,-.3 q-.9,1.2 .1,2.5 q1.3,1 1.9,-.8" fill="none" stroke="#45110d" stroke-width=".45"/>`;
        });
        out.push({ ground: true, s: g });
      }

      // ---------- namioty ----------
      // Malowane namioty: środek podstawy duszka (cx, cy — ułamki obrazu) w środku działki namiotu, szerokość podstawy
      // na ekranie jak rzut działki. Wszystkie mają kalenicę wzdłuż x i wejście od +x (tak padło światło na obrazach),
      // także czerwony, który w wektorze stał kalenicą wzdłuż y.
      const tentImg = (k, T, cx, cy, base) => {
        const [sx, sy] = P(T.x + T.w / 2, T.y + T.d / 2);
        const w = ((T.w + T.d) * 32) / base;
        return A.blb(k, [sx, sy], (w * { pavilion: 520, tentR: 300, tentW: 300 }[k]) / { pavilion: 754, tentR: 414, tentW: 421 }[k], { ax: cx, ay: cy });
      };
      if (A.blbHas?.('pavilion') && A.blbHas('tentR') && A.blbHas('tentW')) {
        let pv = tentImg('pavilion', T1, 0.503, 0.623, 0.77);
        // proporzec na przednim maszcie (płótno faluje tylko przy pracy, jak w wektorze)
        const top = P(T1.x + T1.w + 0.12, T1.y + T1.d / 2, T1.h + 22);
        pv += seg(P(T1.x + T1.w + 0.12, T1.y + T1.d / 2, T1.h - 6), top, POLE, 1.8) + ell(top, 2, 2, '#c99a45');
        pv += `<g transform="translate(${n1(top[0])},${n1(top[1] + 2)})"><g class="cloth"><path d="M0,0 C6,-1.5 12,2.5 22,1.5 L15,5.5 L22,10 C12,9 6,12.5 0,11 Z" fill="${CRIMSON}" stroke="${shade(CRIMSON, -0.4)}" stroke-width=".6"/><path d="M5,8.2 L8,2.8 L11,8.2" fill="none" stroke="#f3e5c4" stroke-width="1.2" stroke-linejoin="round"/></g></g>`;
        out.push({ d: D(T1.x + T1.w / 2, T1.y + T1.d / 2), s: pv });
        out.push({ d: D(T3.x + T3.w / 2, T3.y + T3.d / 2), s: tentImg('tentR', T3, 0.506, 0.63, 0.82) });
        out.push({ d: D(T2.x + T2.w / 2, T2.y + T2.d / 2), s: tentImg('tentW', T2, 0.504, 0.683, 0.89) });
      } else {
        out.push({ d: D(T1.x + T1.w / 2, T1.y + T1.d / 2), s: pavilion(T1) });
        out.push({ d: D(T3.x + T3.w / 2, T3.y + T3.d / 2), s: tentY(T3) });
        out.push({ d: D(T2.x + T2.w / 2, T2.y + T2.d / 2), s: tentX(T2) });
      }
      // skrzynia dowódcy, bukłak i dzban przy namiocie (malowane; bez obrazów nic)
      if (A.blbHas?.('chest')) {
        out.push({ d: D(0.78, 2.16), s: A.blb('chest', P(0.78, 2.16), 15, { shadow: 9 }) });
        out.push({ d: D(2.42, 1.86), s: A.blb('skin', P(2.38, 1.84), 13, { shadow: 4 }) + A.blb('jug', P(2.52, 1.9), 11, { shadow: 3.5 }) });
      }

      // ---------- broń złożona w kozły przy wejściu: włócznie w stożek, tarcze oparte dookoła ----------
      if (A.blbHas?.('spears')) {
        const [wx, wy] = [4.42, 0.48];
        out.push({ d: D(wx, wy) + 0.3, s: A.blb('spears', P(wx, wy + 0.1), 50, { shadow: 13 }) });
      } else {
        const [wx, wy] = [4.42, 0.48];
        const top = P(wx, wy, 46);
        let s = A.shadow(P(wx - 0.08, wy + 0.08), 15, 5.5);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.3;
          const foot = P(wx + Math.cos(a) * 0.27, wy + Math.sin(a) * 0.27);
          const tip = [top[0] + (foot[0] - top[0]) * -0.2, top[1] + (foot[1] - top[1]) * -0.2];
          s += seg(foot, tip, i % 2 ? '#8a6640' : '#7a5532', 1.3) + poly([[tip[0], tip[1] - 4.8], [tip[0] + 1.4, tip[1] + 0.4], [tip[0] - 1.4, tip[1] + 0.4]], '#c99a45');
        }
        s += seg(P(wx - 0.09, wy, 31), P(wx + 0.09, wy, 31), POLE, 2);
        // Hełm koryncki zawieszony na stożku.
        const hm = P(wx, wy, 34);
        // Malowany hełm i tarcze (art.js); bez obrazów wektor.
        if (A.akHas?.('helmet') && A.akHas?.('shieldB')) {
          s += A.akSprite?.('helmet', [hm[0], hm[1] + 3], 12);
          for (const [dx, dy, k] of [[0.3, 0.04, 'shieldR'], [0.05, 0.32, 'shieldB'], [0.3, 0.3, 'shieldB']]) {
            const c = P(wx + dx, wy + dy, 9);
            s += A.akSprite?.(k, c, 17.5, { ay: 0.5 });
          }
          out.push({ d: D(wx, wy) + 0.3, s });
        } else {
        s += `<path d="M${n1(hm[0] - 4.5)},${n1(hm[1] + 1)} C${n1(hm[0] - 5)},${n1(hm[1] - 8)} ${n1(hm[0] + 4.5)},${n1(hm[1] - 9)} ${n1(hm[0] + 5)},${n1(hm[1] - 2)} L${n1(hm[0] + 5)},${n1(hm[1] + 2)} L${n1(hm[0] + 2)},${n1(hm[1] + 2)} L${n1(hm[0] + 2)},${n1(hm[1] - 1)} L${n1(hm[0] - 1)},${n1(hm[1] - 1)} L${n1(hm[0] - 2)},${n1(hm[1] + 2)} Z" fill="#c99a45" stroke="#8a6125" stroke-width=".6"/>`;
        s += `<path d="M${n1(hm[0] - 6)},${n1(hm[1] - 5)} C${n1(hm[0] - 3)},${n1(hm[1] - 13)} ${n1(hm[0] + 5)},${n1(hm[1] - 13)} ${n1(hm[0] + 6.5)},${n1(hm[1] - 6)}" fill="none" stroke="#8f1a17" stroke-width="2.4"/>`;
        for (const [dx, dy, l] of [[0.3, 0.04, 'ʌ'], [0.05, 0.32, ''], [0.3, 0.3, '']]) {
          const c = P(wx + dx, wy + dy, 9);
          s += `<ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="7.6" ry="8.4" fill="url(#gBronze)" stroke="#6e4a1c" stroke-width="1.1"/><ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="3.1" ry="3.5" fill="none" stroke="#e6bf6e" stroke-width=".9"/>`;
          if (l) s += `<path d="M${n1(c[0] - 2.6)},${n1(c[1] + 2.8)} L${n1(c[0])},${n1(c[1] - 3.4)} L${n1(c[0] + 2.6)},${n1(c[1] + 2.8)}" fill="none" stroke="#8f1a17" stroke-width="1.5" stroke-linejoin="round"/>`;
        }
        out.push({ d: D(wx, wy) + 0.3, s });
        }
      }

      // ---------- sznur z suszącymi się płaszczami wzdłuż lewej krawędzi (za śpiącym) ----------
      {
        const a = [0.22, 2.2];
        const b = [0.22, 3.72];
        const pa = P(a[0], a[1], 31);
        const pb = P(b[0], b[1], 31);
        let s = A.shadow(P(0.1, 3.05), 22, 5);
        s += seg(P(...a), pa, '#6b4421', 1.9) + seg(P(...b), pb, '#6b4421', 1.9);
        s += seg(pa, P(a[0] - 0.3, a[1] - 0.25), ROPE, 0.7) + seg(pb, P(b[0] - 0.3, b[1] + 0.25), ROPE, 0.7);
        const mid = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 5];
        s += `<path d="M${pt(pa)} Q${pt(mid)} ${pt(pb)}" fill="none" stroke="${ROPE}" stroke-width=".8"/>`;
        const at = (f) => [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f + Math.sin(Math.PI * f) * 5];
        for (const [f, c, w] of [[0.2, '#8f2f26', 13], [0.48, '#e2d2ab', 12], [0.76, '#9c3a2c', 14]]) {
          const [cx, cy] = at(f);
          s += `<g transform="translate(${n1(cx)},${n1(cy)})"><g class="cloth"><path d="M${-w / 2},0 L${w / 2},${-w * 0.25} L${w / 2 - 1},${w * 1.05} Q0,${w * 1.25} ${-w / 2 + 1},${w * 1.3} Z" fill="${c}" stroke="${shade(c, -0.35)}" stroke-width=".6"/><path d="M${-w / 2 + 2},${w * 0.25} L${-w / 2 + 2.5},${w * 1.05}" stroke="${shade(c, -0.25)}" stroke-width=".7"/></g></g>`;
        }
        out.push({ d: D(0.22, 3.0), s });
      }

      // ---------- stos drewna na opał (niski, między śpiącymi po lewej) ----------
      {
        const [sx, sy] = [1.42, 3.62];
        let s = A.shadow(P(sx - 0.1, sy + 0.1), 18, 6);
        if (A.blbHas?.('logs')) {
          out.push({ d: D(sx, sy), s: s + A.blb('logs', P(sx + 0.05, sy + 0.2), 22) });
        } else {
        // Polana ułożone wzdłuż y, czołami (słoje) na prawo ku światłu; dwa kołki trzymają stos.
        const rows = [[0, 4], [5, 3], [10, 2]];
        rows.forEach(([z, n], r) => {
          for (let i = 0; i < n; i++) {
            const y = sy - 0.27 + (i + r * 0.5) * 0.18;
            s += poly([P(sx - 0.32, y - 0.08, z + 5), P(sx + 0.32, y - 0.08, z + 5), P(sx + 0.32, y + 0.08, z + 5), P(sx + 0.32, y + 0.08, z), P(sx - 0.32, y + 0.08, z)], (i + r) % 2 ? '#7a5230' : '#6b4626');
            s += ell(P(sx + 0.32, y, z + 2.6), 2.7, 2.9, '#c79a62', ' stroke="#7a5230" stroke-width=".6"') + ell(P(sx + 0.32, y, z + 2.6), 1, 1.1, 'none', ' stroke="#a87a48" stroke-width=".5"');
          }
        });
        for (const y of [sy - 0.36, sy + 0.36]) s += seg(P(sx + 0.36, y), P(sx + 0.36, y, 15), POLE, 1.6);
        // Siekiera położona na stosie.
        const k = P(sx - 0.05, sy + 0.05, 15.5);
        s += seg([k[0] - 9, k[1] + 1], [k[0] + 8, k[1] - 3], '#7a5532', 1.5) + poly([[k[0] + 6, k[1] - 6], [k[0] + 11, k[1] - 5], [k[0] + 10.5, k[1]], [k[0] + 7, k[1] - 1.5]], '#45464e');
        out.push({ d: D(sx, sy), s });
        }
      }

      // ---------- beczka z wodą i chochla przy czerwonym namiocie ----------
      {
        const q = P(3.02, 1.86);
        let r = A.akSprite?.('barrel', [q[0], q[1] + 1.5], 19, { shadow: 6.5 }) || '';
        if (!r) {
        r = ell(q, 7, 3, 'rgba(30,20,8,.28)');
        r += `<path d="M${n1(q[0] - 6)},${n1(q[1])} Q${n1(q[0] - 7.4)},${n1(q[1] - 8)} ${n1(q[0] - 6)},${n1(q[1] - 16)} L${n1(q[0] + 6)},${n1(q[1] - 16)} Q${n1(q[0] + 7.4)},${n1(q[1] - 8)} ${n1(q[0] + 6)},${n1(q[1])} Z" fill="#8b5a2b"/>`;
        r += `<path d="M${n1(q[0] + 1)},${n1(q[1])} Q${n1(q[0] + 7.4)},${n1(q[1] - 8)} ${n1(q[0] + 1)},${n1(q[1] - 16)} L${n1(q[0] + 6)},${n1(q[1] - 16)} Q${n1(q[0] + 7.4)},${n1(q[1] - 8)} ${n1(q[0] + 6)},${n1(q[1])} Z" fill="#74491f"/>`;
        r += `<path d="M${n1(q[0] - 6.8)},${n1(q[1] - 4)} H${n1(q[0] + 6.8)} M${n1(q[0] - 6.8)},${n1(q[1] - 12)} H${n1(q[0] + 6.8)}" stroke="#45464e" stroke-width="1.2"/>`;
        r += ell([q[0], q[1] - 16], 6, 2.4, '#5d8a9a') + seg([q[0] + 2, q[1] - 16], [q[0] + 8, q[1] - 24], '#7a5532', 1.2);
        }
        r += A.amphora(x0 + 3.3, y0 + 1.95, 0.85, '#a9562b');
        out.push({ d: D(3.1, 1.9), s: r });
      }

      // ---------- chleb na desce i miski przy ogniu ----------
      {
        const bd = P(3.08, 3.72);
        let s = ell(bd, 8, 3.6, '#8b5a2b') + ell([bd[0] - 1.5, bd[1] - 1.6], 4.2, 2.3, '#c9a05a') + ell([bd[0] + 3.6, bd[1] - 0.6], 2.3, 1.3, '#e8d3a0');
        const bw = P(3.32, 3.92);
        s += ell(bw, 4.6, 2, '#5c4630') + ell([bw[0], bw[1] - 0.8], 3.4, 1.2, '#8a6b3c');
        out.push({ d: D(3.2, 3.8), s });
      }

      // ---------- kłody jako ławy: przy ogniu od strony wejścia i w przednim rogu ----------
      out.push({ d: D(4.66, 3.18), s: logAt(4.66, 3.18, 'y', 0.66) });
      out.push({ d: D(5.25, 5.4), s: logAt(5.25, 5.4, 'x', 0.7, 4.4, '#6e4a2a') });

      // ---------- duże ognisko z kociołkiem na trójnogu ----------
      {
        const [fx, fy] = FIRE;
        const c = P(fx, fy);
        // Dym z ogniska: ciepła szarość zamiast prawie białej (biel na czerwonym płótnie dawała różowe plamy);
        // style.css (.loc-camp .smoke) prowadzi go smukłym słupem w górę i lekko w prawo, z dala od dachu namiotu.
        // Definicja siedzi w grupie ogniska, która po wypieczeniu zostaje w DOM (ma części animowane).
        let s = '<defs><radialGradient id="campSmoke"><stop offset="0" stop-color="#a29a8e" stop-opacity=".8"/><stop offset=".4" stop-color="#999186" stop-opacity=".6"/><stop offset=".72" stop-color="#8f887d" stop-opacity=".24"/><stop offset="1" stop-color="#8a8378" stop-opacity="0"/></radialGradient></defs>';
        // g-antyk-budowle: przy malowanym trójnogu mniejszy płomień pod kociołkiem (duży zasłaniał trójnóg)
        s += scaleAt(c, A.blbHas?.('tripod') ? 1.08 : 1.55, A.campfire(x0 + fx, y0 + fy));
        // Trójnóg i kociołek nad ogniem (malowany; bez obrazu wektor).
        if (A.blbHas?.('tripod')) {
          s += A.blb('tripod', [c[0] + 1, c[1] + 5], 48);
          out.push({ d: D(fx, fy), s });
        } else {
        const apex = P(fx, fy, 44);
        for (const a of [0.6, 2.7, 4.6]) {
          const f = P(fx + Math.cos(a) * 0.42, fy + Math.sin(a) * 0.42);
          s += seg(f, apex, '#3d2a18', 1.8);
        }
        const hook = P(fx, fy, 27);
        s += seg(apex, hook, '#45464e', 1);
        s += `<path d="M${n1(hook[0] - 7)},${n1(hook[1])} Q${n1(hook[0] - 7.5)},${n1(hook[1] + 9)} ${n1(hook[0])},${n1(hook[1] + 10)} Q${n1(hook[0] + 7.5)},${n1(hook[1] + 9)} ${n1(hook[0] + 7)},${n1(hook[1])} Z" fill="#3a3a40"/>`;
        s += ell(hook, 7, 2.4, '#25252b') + ell([hook[0], hook[1] + 0.2], 5.6, 1.6, '#6b5a3a');
        s += `<path d="M${n1(hook[0] - 7)},${n1(hook[1])} Q${n1(hook[0])},${n1(hook[1] - 9)} ${n1(hook[0] + 7)},${n1(hook[1])}" fill="none" stroke="#45464e" stroke-width=".8"/>`;
        out.push({ d: D(fx, fy), s });
        }
      }

      return out;
    },
  };
})();
