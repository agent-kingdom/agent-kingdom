'use strict';
// Naparstkowo: Przystań Łódeczek (miejsce „boats”, sieć i przeglądarka). Domek z wielkiej miarki krawieckiej
// (kremowa obudowa z podziałką, mosiężna nakrywka, łukowe drzwiczki i ciepłe okienka) z wiatraczkiem z orzecha
// na dachu (kręci się, gdy ktoś pracuje). Taśma miarki rozwija się po podłodze i staje się pomostem nad misą,
// na końcu mosiężny haczyk i naparstek do góry dnem jako pachołek. Przy pomoście kołyszą się papierowe łódeczki;
// z boku stół do składania łódek i sznurek z suszącymi się łódeczkami. Z pomostu wypływa się po inspiracje.
(() => {
  const K = window.NapKit;
  const { C } = K;
  const WL = -8; // poziom wody pod pomostem (px)
  const TAPE = '#efe3c0';
  const CORK = '#c8a77c';
  // Przycumowane łódeczki stoją od południa pomostu (przed nim, zawsze widoczne), dziobem ku otwartej wodzie,
  // tak samo jak łódeczki w rejsie. Wsiada się z północnej krawędzi pomostu i stamtąd wypływa.
  const BOATS = [[6.15, 4.5], [7.6, 4.5], [9.05, 4.5]];
  const PAPER = ['#f7f2e7', '#dcbf93', '#c9d3d6']; // krem, papier pakowy, blady szaroniebieski (nie kolory drużyn)
  const GRAD = `<defs>${K.wash('nap-boats-w', 71, { gran: 0.08, bloom: 0.42 })}</defs>`;

  // Papierowa łódeczka (ten sam kształt co łódka w rejsie, art bible 10.5): dalsza burta, środkowy szczyt, bliższa burta.
  const paperBoat = (sh, shade) => {
    const s = shade(sh, -0.38);
    return `<path d="M-18,-7.4 L18,-7.4 L16.2,-4.8 L-16.2,-4.8 Z" fill="${shade(sh, -0.12)}" stroke="${s}" stroke-width=".45" stroke-linejoin="round"/>`
      + `<path d="M-14.6,-7 L-5.8,-27.6 L2.8,-7 Z" fill="${shade(sh, -0.04)}" stroke="${s}" stroke-width=".6" stroke-linejoin="round"/>`
      + `<path d="M-5.8,-27.6 L-3.4,-7 L2.8,-7 Z" fill="#fff" fill-opacity=".22"/><path d="M-5.8,-27.6 L-6.3,-7" stroke="${shade(sh, -0.25)}" stroke-width=".42"/>`
      + `<path d="M-21,-7 L21,-7 L14.5,5 L-14.5,5 Z" fill="${sh}" stroke="${s}" stroke-width=".72" stroke-linejoin="round"/>`
      + `<path d="M-21,-7 L21,-7 L19.4,-4.2 L-19.4,-4.2 Z" fill="${shade(sh, 0.4)}"/><path d="M-14.5,5 L-7,-7 M14.5,5 L7,-7" stroke="${shade(sh, -0.15)}" stroke-width=".6"/>`
      + `<path d="M-7,-7 L0,3.4 L7,-7" fill="none" stroke="${shade(sh, -0.1)}" stroke-width=".55"/><path d="M-14.5,5 L14.5,5 L13.6,3.4 L-13.6,3.4 Z" fill="${shade(sh, -0.1)}"/>`;
  };

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, ell, stroke } = k;
    const out = [];
    // malowany przedmiot zamiast wektora (places/kit.js, blok nap-sceneria-b); bez pliku zostaje wektor
    const spr = (id, vec, top = '') => (K.nsbSwap ? K.nsbSwap(id, A, x0, y0, vec, top) : vec + top);

    // ---------- ziemia: taśma miarki z obudowy do brzegu, pomost z taśmy na korkach, cienie ----------
    {
      let g = k.castC(2.3, 1.0, 1.0, 70, 0.16);
      // taśma na podłodze: od szczeliny obudowy łukiem do brzegu misy (z = 0,5)
      const path = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const x = 3.05 + (5.05 - 3.05) * t;
        const y = 1.72 + (3.5 - 1.72) * (t * t * (3 - 2 * t));
        path.push([x, y]);
      }
      const half = 0.36;
      const left = [];
      const right = [];
      path.forEach(([x, y], i) => {
        const [nx0, ny0] = path[Math.min(i + 1, path.length - 1)];
        const [px0, py0] = path[Math.max(i - 1, 0)];
        let dx = nx0 - px0;
        let dy = ny0 - py0;
        const l = Math.hypot(dx, dy) || 1;
        dx /= l;
        dy /= l;
        left.push([x - dy * half, y + dx * half]);
        right.push([x + dy * half, y - dx * half]);
      });
      const band = [...left, ...[...right].reverse()];
      g += poly(band.map(([x, y]) => P(x + 0.05, y + 0.05)), `rgba(${K.SHADOW},.18)`);
      g += poly(band.map(([x, y]) => P(x, y, 0.6)), TAPE);
      let ticks = '';
      path.forEach(([x, y], i) => {
        if (i === 0) return;
        const [px0, py0] = path[i - 1];
        const steps = 5;
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          const cx = px0 + (x - px0) * t;
          const cy = py0 + (y - py0) * t;
          let dx = x - px0;
          let dy = y - py0;
          const l = Math.hypot(dx, dy) || 1;
          dx /= l;
          dy /= l;
          const len = (i * steps + s) % 10 === 0 ? 0.16 : 0.08;
          ticks += `M${k.pts([P(cx - dy * half, cy + dx * half, 0.7)])}L${k.pts([P(cx - dy * (half - len), cy + dx * (half - len), 0.7)])}`;
          ticks += `M${k.pts([P(cx + dy * half, cy - dx * half, 0.7)])}L${k.pts([P(cx + dy * (half - len), cy - dx * (half - len), 0.7)])}`;
        }
      });
      g += `<path d="${ticks}" stroke="#6b4a33" stroke-width=".5" opacity=".7"/>`;
      g += `<polyline points="${k.pts(left.map(([x, y]) => P(x, y, 0.6)))}" fill="none" stroke="#8a6a4f" stroke-width=".6" stroke-opacity=".6"/>`;
      // korki pod pomostem (w wodzie) i pomost z taśmy z podziałką na obu brzegach
      for (let x = 5.35; x < 10; x += 0.9) for (const y of [3.12, 3.88]) g += k.cyl(x, y, 0.12, 12, CORK, WL, { lw: 0.6, top: '#b08b5f' });
      g += k.box(5, 3.04, 5, 0.92, 2, TAPE, 3, { lw: 0.9, iw: 0.4, ink: C.ink });
      let jt = '';
      for (let i = 0; i <= 50; i++) {
        const x = 5.05 + i * 0.098;
        if (x > 9.97) break;
        const len = i % 10 === 0 ? 0.24 : i % 5 === 0 ? 0.16 : 0.09;
        jt += `M${k.pts([P(x, 3.94, 5)])}L${k.pts([P(x, 3.94 - len, 5)])}M${k.pts([P(x, 3.06, 5)])}L${k.pts([P(x, 3.06 + len, 5)])}`;
      }
      g += `<path d="${jt}" stroke="#6b4a33" stroke-width=".5" opacity=".7"/>`;
      // co dziesiąta kreska koralowa (bez cyfr)
      let red = '';
      for (let x = 5.05; x < 9.97; x += 0.98) red += `M${k.pts([P(x, 3.94, 5)])}L${k.pts([P(x, 3.6, 5)])}`;
      g += `<path d="${red}" stroke="#e8705a" stroke-width=".7" opacity=".7"/>`;
      // cienie łódeczek na wodzie, zwój sznurka na brzegu
      for (const [bx] of BOATS) g += ell(P(bx - 0.2, 4.72, WL), 26, 6, 'rgba(60,70,90,.16)');
      g += ell(P(4.6, 3.55), 6, 2.6, 'none', stroke(C.twine, 1.6)) + ell(P(4.6, 3.55), 3, 1.3, 'none', stroke(C.twine, 1.2));
      g += k.plantShadow(0.55, 4.55, 0.8);
      out.push({ ground: true, s: spr('boats-pier', g) });
    }

    // ---------- domek z miarki krawieckiej z wiatraczkiem ----------
    {
      let s = K.DEFS + GRAD;
      let mill = ''; // skrzydła wiatraczka (spin) zostają wektorem nad malowanym domkiem
      const [cx, cy] = [2.3, 1.0];
      const R = 1.0;
      const H = 54;
      const body = k.cyl(cx, cy, R, H, TAPE, 0, { lw: 1.4, ink: C.ink, top: '#f6eedb' });
      s += `<g filter="url(#nap-boats-w)">${body}</g>`;
      // podziałka dookoła obudowy (krótkie kreski u góry i u dołu), bez cyfr
      {
        const [ox, oy] = P(cx, cy);
        const rx = R * 45.25;
        const ry = R * 22.63;
        let tk = '';
        for (let a = 8; a < 172; a += 4.5) {
          const ang = (a * Math.PI) / 180;
          const x = ox + rx * Math.cos(ang);
          const y = oy + ry * Math.sin(ang);
          const big = Math.round(a / 4.5) % 5 === 0;
          tk += `M${n1(x)},${n1(y - H + 1)} v${big ? 7 : 3.6} M${n1(x)},${n1(y - 1)} v${big ? -6 : -3}`;
        }
        s += `<path d="${tk}" stroke="#6b4a33" stroke-width=".6" opacity=".75"/>`;
        // szczelina, z której wychodzi taśma (po prawej z przodu)
        const sa = (40 * Math.PI) / 180;
        s += `<path d="M${n1(ox + rx * Math.cos(sa) - 2)},${n1(oy + ry * Math.sin(sa) - 3)} v-10" stroke="#3a2e2a" stroke-width="3"/>`;
      }
      // łukowe drzwiczki z okienkiem i dwa ciepłe okna (ściana od +y, na lewo w dół ekranu)
      {
        const at = (deg, z) => {
          const [ox, oy] = P(cx, cy);
          const a = (deg * Math.PI) / 180;
          return [ox + R * 45.25 * Math.cos(a), oy + R * 22.63 * Math.sin(a) - z];
        };
        const [dx, dy] = at(112, 0);
        s += `<path d="M${n1(dx - 9)},${n1(dy)} V${n1(dy - 18)} A9,9 0 0 1 ${n1(dx + 9)},${n1(dy - 18)} V${n1(dy)} Z" fill="${C.walnutL}" stroke="${C.ink}" stroke-width=".8"/>`;
        s += `<path d="M${n1(dx - 7)},${n1(dy)} V${n1(dy - 18)} A7,7 0 0 1 ${n1(dx + 7)},${n1(dy - 18)} V${n1(dy)} Z" fill="${C.walnut}"/><path d="M${n1(dx - 2.3)},${n1(dy)} V${n1(dy - 24)} M${n1(dx + 2.3)},${n1(dy)} V${n1(dy - 24)}" stroke="${C.walnutS}" stroke-width=".6"/>`;
        s += ell([dx, dy - 17], 3, 3, 'url(#nap-kit-win)', stroke(C.walnutS, 0.6)) + `<circle cx="${n1(dx + 4.4)}" cy="${n1(dy - 9)}" r="1.1" fill="${C.brassL}"/>`;
        s += k.onT(cx - 0.42, cy + 1.02, 0.7, `<rect x="0" y="0" width="14" height="7" rx="1.4" fill="${C.juteS}" stroke="${C.line}" stroke-width=".45"/>`);
        for (const [deg, z] of [[150, 26], [62, 30]]) {
          const [wx, wy] = at(deg, z);
          s += `<rect x="${n1(wx - 6.5)}" y="${n1(wy - 7.5)}" width="13" height="15" rx="1.5" fill="${C.walnutL}" stroke="${C.ink}" stroke-width=".7"/><rect x="${n1(wx - 5)}" y="${n1(wy - 6)}" width="10" height="12" fill="url(#nap-kit-win)"/><path d="M${n1(wx)},${n1(wy - 6)} V${n1(wy + 6)} M${n1(wx - 5)},${n1(wy)} H${n1(wx + 5)}" stroke="${C.walnut}" stroke-width="1"/>`;
          s += `<path d="M${n1(wx - 7)},${n1(wy + 8)} h14 l-1,3 h-12 Z" fill="${C.terra}" stroke="${C.line}" stroke-width=".4"/>` + [0, 1, 2, 3].map((i) => `<circle cx="${n1(wx - 5 + i * 3.3)}" cy="${n1(wy + 7 - (i % 2))}" r="1.3" fill="${[C.leafL, C.blush, C.leaf, C.boucleL][i]}"/>`).join('');
        }
      }
      // mosiężna nakrywka z ciemnym pasem (jak obudowa miarki) i wiatraczek z orzecha
      s += k.cyl(cx, cy, 0.74, 15, C.brass, H, { lw: 1.2, ink: C.ink, bands: [[3.5, 6.5, '#5a3a24']], top: C.brassL });
      s += k.cyl(cx, cy, 0.2, 3, C.brassS, H + 15, { lw: 0.6 });
      {
        const hub = P(cx + 0.05, cy + 0.8, H + 26);
        s += seg(P(cx, cy + 0.3, H + 15), hub, C.walnutS, 3);
        // skrzydła w płaszczyźnie y = const (twarzą na lewo w dół ekranu); kręcą się, gdy ktoś pracuje
        const blade = (a) => `<g transform="rotate(${a})"><path d="M2,-1.8 L34,-1.3 L34,1.3 L2,1.8 Z" fill="${C.walnutS}"/><rect x="10" y="-8" width="23" height="6.6" fill="${C.walnut}" stroke="${C.ink}" stroke-width=".7"/>`
          + '<path d="M14,-8 V-1.4 M18,-8 V-1.4 M22,-8 V-1.4 M26,-8 V-1.4 M30,-8 V-1.4 M10,-4.7 H33" stroke="#9a6c47" stroke-width=".55"/></g>';
        // malowany wirnik (img/nsb-boats-rotor.webp) w tej samej grupie spin
        const rotor = K.nsb?.('boats-rotor', K.LOCAL, 0, 0);
        mill += `<g transform="matrix(.894,.447,0,1,${n1(hub[0])},${n1(hub[1])})"><g class="spin">${rotor || [0, 90, 180, 270].map(blade).join('')}${rotor ? '' : `<circle r="3.2" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".6"/>`}</g></g>`;
      }
      out.push({ d: D(2.3, 1.0), s: spr('boats-house', s, mill) });
    }
    // ---------- pochylnia z linijki do wody z niedokończoną łódeczką i stos papieru ----------
    {
      let t = '';
      const xa = 4.35;
      const xb = 5.75;
      const zA = 7;
      const zB = WL - 2;
      t += poly([P(xa, 0.7, zA), P(xb, 0.7, zB), P(xb, 1.42, zB), P(xa, 1.42, zA)], '#e9d6a0', stroke(C.ink, 0.8));
      t += poly([P(xa, 1.42, zA), P(xb, 1.42, zB), P(xb, 1.42, zB - 2.5), P(xa, 1.42, zA - 2.5)], shade('#e9d6a0', -0.3));
      for (let x = xa + 0.1; x < xb; x += 0.1) { const z = zA + ((x - xa) / (xb - xa)) * (zB - zA); t += seg(P(x, 1.42, z), P(x, 1.3, z), '#6b4a33', 0.5); }
      for (const x of [4.5, 5.5]) t += seg(P(x, 0.78, 0), P(x, 0.78, zA + ((x - xa) / (xb - xa)) * (zB - zA)), C.walnutS, 1.4);
      const [bx, by] = P(4.85, 1.06, 5);
      t += `<g transform="translate(${n1(bx)},${n1(by)}) scale(.75) rotate(8)">${paperBoat('#f7f2e7', shade)}</g>`;
      t += k.parcel(4.08, 0.1, 0.55, 0.45, 10, 0, { c: C.paper, twine: '#c9b592' }) + k.box(4.12, 0.14, 0.46, 0.38, 6, '#c9d3d6', 10, { lw: 0.5, iw: 0.3 });
      out.push({ d: D(4.6, 0.9), s: spr('boats-slip', t) });
    }

    // ---------- przycumowane łódeczki (silnik chowa je, gdy ktoś wypływa) ----------
    // Skala jak łódki w rejsie (skala postaci 1,45), żeby łódka nie rosła, gdy ktoś nią wypływa.
    BOATS.forEach(([bx, by], i) => {
      const [sx, sy] = P(bx, by, WL);
      const KS = 1.45;
      // malowana łódeczka (img/nsb-boats-b<n>.webp) w tej samej grupie bob, nad zmarszczką wody
      const painted = K.nsb?.(`boats-b${i + 1}`, A, x0, y0) || '';
      let s = `<g class="moored m${i}"><g class="bob"><g transform="translate(${n1(sx)},${n1(sy)}) scale(${KS})"><ellipse cx="0" cy="4" rx="25" ry="5.5" fill="rgba(252,250,242,.4)"/>${painted ? '' : paperBoat(PAPER[i], shade)}</g>${painted}</g>`;
      // cumy ze sznurka z dziobu i rufy do kołków na południowej krawędzi pomostu
      const a = [sx - 19 * KS, sy - 6.5 * KS];
      const b = P(bx - 0.35, 3.93, 5);
      const c = [sx + 19 * KS, sy - 9.5 * KS];
      const d = P(bx + 0.62, 3.93, 5);
      const curve = (p, q) => `<path d="M${k.pts([p])} Q${n1((p[0] + q[0]) / 2)},${n1((p[1] + q[1]) / 2 + 3)} ${k.pts([q])}" fill="none" stroke="${C.twine}" stroke-width=".8"/>`;
      s += curve(a, b) + curve(c, d) + '</g>';
      out.push({ d: D(bx, by), s });
    });
    // ---------- kołki do cumowania na pomoście (szpilki z główką) ----------
    for (const x of [5.8, 6.77, 7.25, 8.22, 8.7, 9.3]) {
      const q = P(x, 3.93, 5);
      out.push({ d: D(x, 3.93) - 0.05, s: ell([q[0] - 1, q[1] + 0.5], 3, 1.3, `rgba(${K.CONTACT},.3)`) + seg(q, [q[0], q[1] - 6], C.steelS, 1.2) + `<circle cx="${n1(q[0])}" cy="${n1(q[1] - 6.6)}" r="1.7" fill="${C.brass}" stroke="${C.brassD}" stroke-width=".4"/>` });
    }
    // ---------- koniec taśmy: mosiężny haczyk i naparstek do góry dnem jako pachołek ----------
    {
      const [gx, gy] = [9.66, 3.66];
      let s = poly([P(9.86, 3.06, 5), P(10.02, 3.06, 5), P(10.02, 3.94, 5), P(9.86, 3.94, 5)], C.brass, stroke(C.brassD, 0.6));
      s += poly([P(10.02, 3.06, 5), P(10.02, 3.94, 5), P(10.02, 3.94, 13), P(10.02, 3.06, 13)], shade(C.brass, -0.12), stroke(C.brassD, 0.6));
      s += k.ao(gx, gy, 14, 6, 0.3, 5);
      // naparstek do góry dnem: mosiężny ścięty stożek z dołkami i zawiniętym brzegiem
      s += k.cone(gx, gy, 0.3, 0.22, 18, C.brass, 5, { lw: 1, ink: C.ink, top: C.brassL });
      const [tx, ty] = P(gx, gy, 5);
      let dots = '';
      for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) dots += `<circle cx="${n1(tx + i * 3.2 + (r % 2) * 1.6)}" cy="${n1(ty - 5 - r * 3.4 + Math.abs(i) * 0.3)}" r=".55" fill="${C.brassD}" fill-opacity=".7"/>`;
      s += dots + ell([tx, ty - 0.5], 0.3 * 45.25 + 1, 0.3 * 22.6 + 0.6, 'none', stroke('#e4bd72', 1.6));
      s += `<path d="M${n1(tx + 6)},${n1(ty - 16)} v10" stroke="${C.spec}" stroke-width="1.2" stroke-opacity=".8"/>`;
      s += seg(P(gx - 0.1, gy + 0.2, 12), P(9.05 + 0.6, 4.5, WL + 4), C.twine, 0.7);
      out.push({ d: D(gx, gy), s: spr('boats-bollard', s) });
    }

    // ---------- stół do składania łódek: stosy papieru i łódeczki w połowie złożone ----------
    {
      let t = k.cast(0.25, 3.15, 1.5, 0.7, 18, 0.14);
      for (const [x, y] of [[0.35, 3.25], [1.65, 3.25], [0.35, 3.75], [1.65, 3.75]]) t += seg(P(x, y, 16), P(x, y), C.walnutS, 1.6);
      t += k.box(0.25, 3.15, 1.5, 0.7, 3, C.walnut, 16, { lw: 1, iw: 0.45, ink: C.ink });
      let z = 19;
      for (const c of ['#f7f2e7', '#c9d3d6', '#dcbf93', '#f7f2e7', '#c9d3d6']) { t += k.box(0.38, 3.24, 0.5, 0.42, 1.3, c, z, { lw: 0.35, iw: 0.2 }); z += 1.3; }
      const [hx, hy] = P(1.15, 3.45, 19.5);
      t += `<g transform="translate(${n1(hx)},${n1(hy)}) scale(.42)">${paperBoat('#dcbf93', shade)}</g>`;
      t += k.onT(1.35, 3.25, 19.4, '<path d="M0,0 L12,0 L12,10 L0,10 Z" fill="#c9d3d6" stroke="#9aa5a8" stroke-width=".4"/><path d="M0,0 L12,10 M12,0 L6,5" stroke="#9aa5a8" stroke-width=".4"/>');
      out.push({ d: D(1.0, 3.5), s: spr('boats-table', t) });
    }
    // ---------- sznurek z suszącymi się papierowymi łódeczkami (za stołem) ----------
    {
      const poles = [[0.3, 2.25], [1.7, 2.25]];
      let s = '';
      for (const [x, y] of poles) s += k.ao(x, y, 5, 2, 0.3) + seg(P(x, y), P(x, y, 36), C.walnutS, 2);
      const a = P(0.3, 2.25, 34);
      const b = P(1.7, 2.25, 34);
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6];
      s += `<path d="M${k.pts([a])} Q${k.pts([m])} ${k.pts([b])}" fill="none" stroke="${C.twine}" stroke-width=".7"/>`;
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.7) / 4.4;
        const p = [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1]];
        s += `<g transform="translate(${n1(p[0])},${n1(p[1])})"><g class="sway" style="animation-delay:-${(i * 0.8).toFixed(1)}s"><rect x="-1" y="-1.5" width="2" height="3.4" fill="${C.walnutL}"/><g transform="translate(0,10) scale(.34) rotate(180)">${paperBoat(PAPER[i % 3], shade)}</g></g></g>`;
      }
      out.push({ d: D(1.0, 2.25), s });
    }
    // ---------- paproć w koszyku przy drzwiach ----------
    out.push({ d: D(0.55, 4.55), s: k.pot(0.55, 4.55, 'fern', 0.8, 0, 31) });
    return out;
  }

  (window.Places = window.Places || {}).boats = {
    name: 'Przystań Łódeczek',
    sub: 'sieć i przeglądarka',
    plot: [5, 5],
    ground: [{ rect: [0, 0, 5, 5], type: 'sand' }],
    block: [[1, 0, 4, 2], [0, 2, 2, 1], [0, 3, 2, 1], [9, 3, 1, 1]],
    walk: [[5, 3, 5, 1]],
    water: [[5, 0, 7, 3], [5, 4, 6, 1]],
    door: [2, 4],
    spots: [
      { x: 5.7, y: 3.07, face: 1, act: 'harbor' },
      { x: 7.15, y: 3.07, face: 1, act: 'harbor' },
      { x: 8.6, y: 3.07, face: 1, act: 'harbor' },
    ],
    // Pętla po otwartej wodzie na północ od pomostu. Mieści się w pasie wody, którego pilnuje silnik
    // (lokalnie x 7.6–12.0, y −8…6), więc silnik jej nie ściska ani nie przesuwa. Cała leży po północnej
    // stronie pomostu, więc powrót do stanowiska nigdy go nie przecina.
    sail: [[10.6, 2.2], [11.95, 0.6], [11.95, -1.4], [10.6, -2.8], [8.6, -2.9], [7.7, -1.6], [7.8, 0.3], [9.2, 1.5]],
    sign: [2.8, 1.1, 115],
    draw,
  };
})();
