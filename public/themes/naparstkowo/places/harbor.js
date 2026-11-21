'use strict';
// Naparstkowo: Przystań Paczek (miejsce „harbor”, git i wdrożenia). Wielki trawertynowy stolik kawowy jako hala
// wysyłek (pod blatem stosy paczek z papieru pakowego, girlanda światełek, na blacie paczki i pudła na kapelusze),
// żuraw z linijki na ołówku ze szpulką-kołowrotem, pomost z drewnianej linijki na korkach od wina, na końcu wieża
// ze szpulek z latarenką. Przy pomoście kołysze się barka z tacy z żaglem z lnianej serwetki; skrzaty noszą paczki.
(() => {
  const K = window.NapKit;
  const { C } = K;
  const WL = -8; // poziom wody pod nabrzeżem (px)
  const RULER = '#e9d6a0';
  const CORK = '#c8a77c';
  const TEAK = '#a8794e';
  const GRAD = `<defs>${K.wash('nap-harbor-w', 67, { gran: 0.22 })}</defs>`;

  function draw(x0, y0, A) {
    const k = K.kit(x0, y0, A);
    const { P, D, n1, shade, poly, seg, fR, ell, stroke } = k;
    const out = [];
    // malowany przedmiot zamiast wektora (places/kit.js, blok nap-sceneria-b); bez pliku zostaje wektor
    const spr = (id, vec, top = '') => (K.nsbSwap ? K.nsbSwap(id, A, x0, y0, vec, top) : vec + top);

    // ---------- ziemia: krawędź nabrzeża z teku, pomost z linijki na korkach, cienie ----------
    {
      let g = k.cast(0.1, 0.1, 3.8, 1.8, 40, 0.16);
      // krawędź pokładu nabrzeża schodząca do wody (od strony misy)
      for (const [a, b] of [[0, 2], [3, 5]]) {
        g += poly(fR(6, a, b, WL, 0), shade(TEAK, -0.3)) + poly(fR(6, a, b, -1.6, 0), shade(TEAK, 0.12));
        for (let z = WL + 2; z < 0; z += 2.6) g += seg(P(6, a, z), P(6, b, z), shade(TEAK, -0.45), 0.5);
        g += poly(fR(6, a, b, WL, WL + 2.4), 'rgba(70,110,104,.35)');
      }
      // korki pod pomostem (stoją w wodzie)
      for (let x = 6.35; x < 12; x += 0.9) {
        for (const y of [2.12, 2.88]) {
          g += k.cyl(x, y, 0.13, 13, CORK, WL, { lw: 0.6, top: '#b08b5f' });
          const [cx, cy] = P(x, y, WL + 6);
          g += `<circle cx="${n1(cx - 2)}" cy="${n1(cy)}" r=".6" fill="#8a6a44"/><circle cx="${n1(cx + 1.6)}" cy="${n1(cy - 3)}" r=".5" fill="#8a6a44"/>`;
        }
      }
      // pomost: drewniana linijka (kremowo-żółta), podziałka wzdłuż przedniej krawędzi, bez cyfr
      g += k.box(6, 2.02, 6, 0.96, 3, RULER, 3, { lw: 0.9, iw: 0.45, ink: C.ink });
      let tick = '';
      for (let i = 0; i <= 60; i++) {
        const x = 6.05 + i * 0.098;
        if (x > 11.95) break;
        const len = i % 10 === 0 ? 0.3 : i % 5 === 0 ? 0.2 : 0.11;
        tick += `M${k.pts([P(x, 2.96, 6)])}L${k.pts([P(x, 2.96 - len, 6)])}`;
      }
      g += `<path d="${tick}" stroke="#6b4a33" stroke-width=".55" opacity=".7"/>`;
      g += seg(P(6.05, 2.08, 6), P(11.95, 2.08, 6), 'rgba(107,74,51,.25)', 0.6);
      // cień barki na wodzie i zwój sznurka przy krawędzi nabrzeża
      g += poly([P(6.9, 4.7, WL), P(12.4, 4.5, WL), P(12.2, 5.0, WL), P(7.0, 5.2, WL)], 'rgba(60,70,90,.2)');
      g += ell(P(5.4, 2.1), 6.5, 2.8, 'none', stroke(C.twine, 1.8)) + ell(P(5.4, 2.1), 3.2, 1.4, 'none', stroke(C.twine, 1.4));
      g += k.plantShadow(0.5, 3.6, 0.8) + k.plantShadow(5.1, 4.0, 1.1);
      out.push({ ground: true, s: spr('harbor-pier', g) });
    }

    // ---------- trawertynowy stolik kawowy: hala wysyłek ----------
    {
      let s = K.DEFS + GRAD;
      const XA = 0.15;
      const XB = 3.85;
      const YA = 0.15;
      const YB = 1.85;
      const ZT = 64;
      // półmrok pod blatem i stosy paczek (dalsze najpierw)
      s += poly(k.quad(XA + 0.1, YA + 0.1, XB - XA - 0.2, YB - YA - 0.2, 0.5), 'rgba(90,68,98,.18)');
      const stack = (x, y, list) => {
        let t = '';
        let z = 0;
        for (const [w, d, h, seal] of list) { t += k.parcel(x - w / 2, y - d / 2, w, d, h, z, { seal }); z += h; }
        return t;
      };
      s += stack(0.9, 0.6, [[0.6, 0.45, 14], [0.5, 0.4, 12, C.coral], [0.4, 0.3, 10]]) + stack(2.0, 0.55, [[0.7, 0.5, 16], [0.55, 0.45, 12]]) + stack(3.1, 0.6, [[0.55, 0.45, 13, C.coral], [0.45, 0.35, 11]]);
      // tylne nogi
      s += k.cyl(XA + 0.32, YA + 0.32, 0.22, 50, C.trav, 0, { lw: 1, ink: C.ink }) + k.cyl(XB - 0.32, YA + 0.32, 0.22, 50, C.trav, 0, { lw: 1, ink: C.ink });
      s += stack(1.35, 1.35, [[0.5, 0.42, 12], [0.42, 0.36, 10, C.coral]]) + stack(2.55, 1.3, [[0.62, 0.48, 15], [0.5, 0.4, 12], [0.36, 0.3, 9, C.coral]]);
      // przednie nogi
      s += k.cyl(XA + 0.32, YB - 0.32, 0.22, 50, C.trav, 0, { lw: 1.1, ink: C.ink }) + k.cyl(XB - 0.32, YB - 0.32, 0.22, 50, C.trav, 0, { lw: 1.1, ink: C.ink });
      // gruby blat z zaokrąglonymi krawędziami (trawertyn z dziurkami)
      s += `<g filter="url(#nap-harbor-w)">${k.slab(XA - 0.05, YA - 0.05, XB - XA + 0.1, YB - YA + 0.1, 14, C.trav, ZT - 14, 0.28, { lw: 1.4, iw: 0.6, ink: C.ink })}</g>`;
      {
        const R = k.rng(23);
        for (let i = 0; i < 40; i++) s += ell(P(XA + 0.2 + R() * 3.4, YA + 0.15 + R() * 1.5, ZT), 0.5 + R() * 1.1, 0.3 + R() * 0.25, C.pit, ' opacity=".55"');
        for (let i = 0; i < 18; i++) s += ell(P(XA + 0.2 + R() * 3.4, YB + 0.05, ZT - 3 - R() * 9), 0.7 + R(), 0.4, C.pit, ' opacity=".5"');
      }
      // girlanda ciepłych światełek pod przednią krawędzią blatu
      {
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          pts.push(P(XA + 0.3 + t * (XB - XA - 0.6), YB + 0.06, ZT - 15 - Math.sin(t * Math.PI * 3) ** 2 * 6));
        }
        s += k.line(pts, '#5a4652', 0.5);
        pts.forEach((p, i) => { if (i % 2) s += `<circle cx="${n1(p[0])}" cy="${n1(p[1] + 1.6)}" r="1.5" fill="#ffe7a8" stroke="#c99a45" stroke-width=".3"/>`; });
      }
      // na blacie: pudła na kapelusze z kokardą i paczki
      const hatbox = (x, y, r, h, col, ribbon, z = ZT) => {
        let t = k.cyl(x, y, r, h, col, z, { lw: 0.8, ink: C.ink }) + k.cyl(x, y, r * 1.06, 3, shade(col, 0.06), z + h, { lw: 0.7, ink: C.ink });
        const [cx, cy] = P(x, y, z);
        t += `<path d="M${n1(cx)},${n1(cy + r * 22.6)} V${n1(cy - h + r * 22.6)}" stroke="${ribbon}" stroke-width="2.2"/>`;
        const [tx, ty] = P(x, y, z + h + 3);
        return t + `<path d="M${n1(tx)},${n1(ty)} l-5,-3 l0,4 Z M${n1(tx)},${n1(ty)} l5,-3 l0,4 Z" fill="${ribbon}"/>`;
      };
      // dwa pudła na kapelusze jedno na drugim
      s += hatbox(1.0, 0.75, 0.42, 14, C.boucle, C.coral) + hatbox(1.0, 0.75, 0.28, 9, C.blush, C.violet, ZT + 17);
      s += k.parcel(2.0, 0.5, 0.6, 0.55, 14, ZT, { seal: C.coral }) + k.parcel(2.1, 0.6, 0.4, 0.35, 10, ZT + 14) + k.parcel(2.9, 1.0, 0.55, 0.5, 12, ZT, { seal: C.rasp });
      out.push({ d: D(2.0, 1.0), s: spr('harbor-table', s) });
    }
    // ---------- żuraw: maszt z ołówka, wysięgnik z linijki, szpulka jako kołowrót ----------
    {
      const [mx, my] = [4.55, 0.5];
      let s = k.ao(mx, my, 16, 6, 0.3) + k.cyl(mx, my, 0.3, 5, C.walnut, 0, { lw: 0.9, ink: C.ink });
      // ołówek: sześciokątny trzon (ochra), koralowa gumka na górze w mosiężnej opasce
      s += k.cyl(mx, my, 0.12, 76, '#d1a031', 5, { lw: 0.9, ink: C.ink }) + k.cyl(mx, my, 0.125, 5, C.brass, 81, { lw: 0.6 }) + k.cyl(mx, my, 0.12, 6, C.rose, 86, { lw: 0.6 });
      s += seg(P(mx - 0.05, my + 0.08, 8), P(mx - 0.05, my + 0.08, 78), '#e7bd5a', 1.2);
      // szpulka-kołowrót na maszcie
      s += k.spool(mx + 0.02, my + 0.06, 1.1, C.twine, 22);
      // wysięgnik z linijki (obraca się lekko, gdy ktoś pracuje) z hakiem i paczką (hoist)
      const piv = P(mx, my, 84);
      const tip = P(5.95, 0.42, 92);
      const dx = tip[0] - piv[0];
      const dy = tip[1] - piv[1];
      const len = Math.hypot(dx, dy);
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      let jib = `<g transform="rotate(${n1(ang)})"><rect x="-6" y="-3.5" width="${n1(len + 10)}" height="7" fill="${RULER}" stroke="${C.ink}" stroke-width=".9"/>`;
      for (let x = -3; x < len + 3; x += 3.2) jib += `<path d="M${n1(x)},-3.5 v${(Math.round((x + 3) / 3.2) % 5 === 0) ? 3 : 1.6}" stroke="#6b4a33" stroke-width=".5"/>`;
      jib += '</g>';
      // malowana linijka wysięgnika i paczka (img/nsb-harbor-jib, nsb-harbor-load) w tych samych grupach turn/hoist
      const jibP = K.nsb?.('harbor-jib', K.LOCAL, 0, 0);
      if (jibP) jib = `<g transform="rotate(${n1(ang)})">${jibP}</g>`;
      const load = `<path d="M${n1(dx)},${n1(dy + 2)} V${n1(dy + 34)}" stroke="${C.twine}" stroke-width=".8"/><path d="M${n1(dx)},${n1(dy + 34)} q3,3 0,6 q-2,0 -2,-2" fill="none" stroke="${C.brass}" stroke-width="1.2"/>`
        + `<g transform="translate(${n1(dx - 9)},${n1(dy + 40)})"><path d="M0,4 L9,0 L18,4 L18,15 L9,19 L0,15 Z" fill="${C.kraft}" stroke="${C.ink}" stroke-width=".8"/><path d="M0,4 L9,8 L18,4 M9,8 V19" fill="none" stroke="${C.kraftS}" stroke-width=".7"/><path d="M4.5,2 L13.5,6 M4.5,6 V17" stroke="${C.twine}" stroke-width=".7"/><circle cx="13" cy="12" r="1.8" fill="${C.coral}"/></g>`;
      // wysięgnik z ładunkiem i lina do niego zostają wektorem nad malowanym masztem
      const loadP = K.nsb?.('harbor-load', K.LOCAL, 0, 0);
      const load2 = loadP ? load.replace(/(<g transform="translate\([^)]*\)">)[\s\S]*<\/g>$/, `$1${loadP}</g>`) : load;
      const arm = `<g transform="translate(${n1(piv[0])},${n1(piv[1])})"><g class="turn">${jib}<g class="hoist">${load2}</g></g></g>`
        + `<path d="M${n1(piv[0])},${n1(piv[1] + 62)} L${n1(piv[0] + dx * 0.55)},${n1(piv[1] + dy * 0.55)}" stroke="${C.twine}" stroke-width=".7"/>`;
      out.push({ d: D(mx, my), s: spr('harbor-crane', s, arm) });
    }
    // ---------- wieża ze szpulek z latarenką na końcu pomostu ----------
    {
      const [tx, ty] = [11.35, 2.5];
      let s = k.ao(tx, ty, 18, 7, 0.3, 6);
      s += k.spool(tx, ty, 1.9, '#a9b496', 6) + k.spool(tx, ty, 1.6, C.blush, 6 + 1.9 * 13) + k.spool(tx, ty, 1.35, C.mauve, 6 + 3.5 * 13);
      const zt = 6 + 4.85 * 13;
      s += k.cyl(tx, ty, 0.12, 3, C.brass, zt, { lw: 0.5 });
      const [lx, ly] = P(tx, ty, zt + 3);
      s += `<path d="M${n1(lx - 5)},${n1(ly)} L${n1(lx - 5)},${n1(ly - 10)} Q${n1(lx)},${n1(ly - 14)} ${n1(lx + 5)},${n1(ly - 10)} L${n1(lx + 5)},${n1(ly)} Z" fill="rgba(240,248,243,.45)" stroke="${C.line}" stroke-width=".7"/>`;
      s += `<path d="M${n1(lx - 4)},${n1(ly - 12)} Q${n1(lx)},${n1(ly - 19)} ${n1(lx + 4)},${n1(ly - 12)}" fill="none" stroke="${C.brassS}" stroke-width=".8"/>`;
      out.push({ d: D(tx, ty), s: spr('harbor-tower', s, ell([lx, ly - 7], 14, 12, 'url(#nap-kit-glow)', ' class="glow"') + A.fire([lx, ly - 2], 0.38)) });
    }

    // ---------- barka z tacy: kadłub z teku z uchwytami ze sznura, maszt z drutu do robótek, żagiel z serwetki ----------
    {
      const XS = 6.75;
      const XE = 12.55;
      const YA = 3.28;
      const YB = 4.62;
      const ZB = WL + 1;
      let b = poly(k.quad(XS + 0.05, YA + 0.05, XE - XS - 0.1, YB - YA - 0.1, ZB + 2), shade(TEAK, 0.08));
      for (let x = XS + 0.25; x < XE - 0.1; x += 0.28) b += seg(P(x, YA + 0.08, ZB + 2.2), P(x, YB - 0.08, ZB + 2.2), shade(TEAK, -0.2), 0.5);
      // burty tacy (rant)
      b += k.box(XS, YA, XE - XS, 0.08, 9, TEAK, ZB, { lw: 0.6, iw: 0.3 }) + k.box(XS, YA, 0.08, YB - YA, 9, TEAK, ZB, { lw: 0.6, iw: 0.3 });
      // ładunek: paczki na pokładzie
      b += k.parcel(XS + 0.4, YA + 0.25, 0.55, 0.5, 13, ZB + 2, { seal: C.coral }) + k.parcel(XS + 1.05, YA + 0.3, 0.45, 0.42, 10, ZB + 2) + k.parcel(XS + 0.5, YA + 0.35, 0.36, 0.3, 9, ZB + 15);
      b += k.parcel(XE - 1.3, YA + 0.3, 0.6, 0.5, 12, ZB + 2, { seal: C.rasp }) + k.parcel(XE - 0.6, YA + 0.4, 0.38, 0.4, 9, ZB + 2);
      // maszt i żagiel z lnianej serwetki z ząbkowanym brzegiem (neutralny, nie w kolorze drużyny)
      const MX = 10.6;
      const MY = 3.98;
      const top = P(MX, MY, 82);
      const base = P(MX, MY, ZB + 2);
      b += `<path d="M${n1(base[0])},${n1(base[1])} L${n1(top[0])},${n1(top[1])}" stroke="${C.walnutS}" stroke-width="2.4"/><circle cx="${n1(top[0])}" cy="${n1(top[1] - 1)}" r="2.2" fill="${C.coral}" stroke="${C.ink}" stroke-width=".5"/>`;
      const sail = [P(MX - 0.04, MY, 78), P(MX - 0.04, MY, 32), P(MX - 1.0, MY, 34), P(MX - 1.0, MY, 76)];
      let edge = `M${n1(sail[0][0])},${n1(sail[0][1])} L${n1(sail[1][0])},${n1(sail[1][1])}`;
      const zig = 12;
      for (let i = 1; i <= zig; i++) {
        const t = i / zig;
        const x = sail[1][0] + (sail[2][0] - sail[1][0]) * t;
        const y = sail[1][1] + (sail[2][1] - sail[1][1]) * t + (i % 2 ? 2.2 : 0);
        edge += ` L${n1(x)},${n1(y)}`;
      }
      edge += ` L${n1(sail[3][0])},${n1(sail[3][1])} Z`;
      b += `<path d="${edge}" fill="${C.linenL}" stroke="${C.ink}" stroke-width=".8"/>`;
      b += `<path d="M${n1(sail[0][0] - 3)},${n1(sail[0][1] + 3)} L${n1(sail[3][0] + 3)},${n1(sail[3][1] + 4)} M${n1(sail[1][0] - 3)},${n1(sail[1][1] - 4)} L${n1(sail[2][0] + 3)},${n1(sail[2][1] - 3)}" stroke="${C.linenS}" stroke-width=".6" stroke-dasharray="1.6 1.2"/>`;
      b += seg(P(MX, MY, 78), P(XE - 0.2, YA + 0.6, ZB + 10), C.twine, 0.6) + seg(P(MX, MY, 78), P(XS + 0.3, YA + 0.6, ZB + 10), C.twine, 0.6);
      // przednie burty tacy i uchwyty ze sznura na krótkich bokach
      b += k.box(XS, YB - 0.08, XE - XS, 0.08, 9, TEAK, ZB, { lw: 0.9, iw: 0.4, ink: C.ink }) + k.box(XE - 0.08, YA, 0.08, YB - YA, 9, TEAK, ZB, { lw: 0.9, iw: 0.4, ink: C.ink });
      for (let x = XS + 0.2; x < XE - 0.1; x += 0.5) b += seg(P(x, YB, ZB + 2), P(x, YB, ZB + 8), shade(TEAK, -0.35), 0.5);
      const h1 = P(XE + 0.02, (YA + YB) / 2 - 0.2, ZB + 7);
      const h2 = P(XE + 0.02, (YA + YB) / 2 + 0.2, ZB + 7);
      b += `<path d="M${n1(h1[0])},${n1(h1[1])} Q${n1((h1[0] + h2[0]) / 2 + 9)},${n1((h1[1] + h2[1]) / 2 - 2)} ${n1(h2[0])},${n1(h2[1])}" fill="none" stroke="${C.twine}" stroke-width="2"/>`;
      // malowana barka kołysze się w tej samej grupie bob (bez nowej animacji)
      const s = `<g class="bob">${K.nsb?.('harbor-barge', A, x0, y0) || b}</g>`;
      // cumy ze sznurka do pomostu (poza bob, stałe)
      const m = seg(P(XS + 0.5, YA + 0.04, ZB + 8), P(XS + 0.55, 2.96, 6), C.twine, 0.7) + seg(P(XE - 0.6, YA + 0.04, ZB + 8), P(XE - 0.7, 2.96, 6), C.twine, 0.7);
      out.push({ d: D((XS + XE) / 2, (YA + YB) / 2), s: m + s });
    }

    // ---------- przód nabrzeża: rolka papieru pakowego, szpulka sznurka i waga pocztowa, wózek i paczki ----------
    {
      // podajnik z rolką papieru pakowego (rolka wzdłuż y)
      let t = k.ao(0.5, 3.6, 18, 7, 0.3);
      for (const y of [3.18, 4.02]) t += seg(P(0.5, y), P(0.5, y, 16), C.walnut, 2) + seg(P(0.32, y), P(0.68, y), C.walnutS, 1.6);
      const a = P(0.5, 3.18, 16);
      const b = P(0.5, 4.02, 16);
      t += `<path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${C.ink}" stroke-width="14"/><path d="M${n1(a[0])},${n1(a[1])} L${n1(b[0])},${n1(b[1])}" stroke="${C.kraft}" stroke-width="12"/><path d="M${n1(a[0])},${n1(a[1] - 3)} L${n1(b[0])},${n1(b[1] - 3)}" stroke="${C.kraftL}" stroke-width="2"/>`;
      t += `<path d="M${n1(a[0] + 5)},${n1(a[1] + 4)} L${n1(b[0] + 5)},${n1(b[1] + 4)} L${n1(b[0] + 9)},${n1(b[1] + 16)} L${n1(a[0] + 9)},${n1(a[1] + 16)} Z" fill="${C.kraftL}" stroke="${C.line2}" stroke-width=".5"/>`;
      out.push({ d: D(0.5, 3.6), s: spr('harbor-roll', t) });
      let w = k.spool(1.3, 4.35, 1.3, C.twine) + k.ao(1.65, 4.6, 12, 4.5, 0.3);
      // waga pocztowa: mosiężna podstawa, tarcza bez cyfr, szalka z paczuszką
      w += k.box(1.48, 4.45, 0.36, 0.28, 5, C.brass, 0, { lw: 0.7, iw: 0.35, ink: C.ink });
      const [sx, sy] = P(1.66, 4.59, 5);
      w += `<path d="M${n1(sx)},${n1(sy)} V${n1(sy - 12)}" stroke="${C.brassS}" stroke-width="1.6"/><circle cx="${n1(sx)}" cy="${n1(sy - 8)}" r="4.2" fill="${C.paper}" stroke="${C.brassS}" stroke-width="1"/><path d="M${n1(sx)},${n1(sy - 8)} l2.4,-1.6" stroke="${C.coral}" stroke-width=".7"/>`;
      w += ell([sx, sy - 13], 6.5, 2, C.brassL, stroke(C.brassD, 0.5)) + k.parcel(1.58, 4.52, 0.18, 0.15, 5, 18);
      out.push({ d: D(1.5, 4.5), s: spr('harbor-scale', w) });
      // wózek z pudełka zapałek na guzikach i stos paczek
      let c = k.parcel(4.95, 3.15, 0.7, 0.55, 16, 0, { seal: C.coral }) + k.parcel(5.1, 3.25, 0.45, 0.4, 11, 16) + k.parcel(5.7, 3.2, 0.24, 0.3, 9, 0);
      const cx0 = 4.35;
      const cy0 = 4.05;
      c += k.box(cx0, cy0, 0.9, 0.55, 9, C.kraft, 5, { lw: 0.9, iw: 0.4, ink: C.ink, top: '#8c6a42' });
      c += poly(fR(cx0 + 0.9, cy0 + 0.05, cy0 + 0.5, 7, 12), '#8a5a3a');
      c += k.parcel(cx0 + 0.12, cy0 + 0.08, 0.38, 0.36, 9, 14, { seal: C.rasp }) + k.parcel(cx0 + 0.5, cy0 + 0.1, 0.32, 0.32, 7, 14);
      for (const [wx, wy] of [[cx0 + 0.18, cy0 + 0.55], [cx0 + 0.72, cy0 + 0.55]]) c += k.onL(wy + 0.01, wx - 0.12, 9, `<circle cx="4.5" cy="4.5" r="4.6" fill="${C.walnut}" stroke="${C.ink}" stroke-width=".6"/><circle cx="3.4" cy="3.6" r=".7" fill="${C.walnutS}"/><circle cx="5.6" cy="3.6" r=".7" fill="${C.walnutS}"/><circle cx="3.4" cy="5.6" r=".7" fill="${C.walnutS}"/><circle cx="5.6" cy="5.6" r=".7" fill="${C.walnutS}"/>`);
      c += seg(P(cx0, cy0 + 0.28, 12), P(cx0 - 0.35, cy0 + 0.28, 18), C.walnutS, 1.4);
      out.push({ d: D(4.95, 3.9), s: spr('harbor-cart', c) });
    }
    return out;
  }

  (window.Places = window.Places || {}).harbor = {
    name: 'Przystań Paczek',
    sub: 'git i wdrożenia',
    plot: [6, 5],
    ground: [{ rect: [0, 0, 6, 5], type: 'quay' }],
    block: [[0, 0, 4, 2], [4, 0, 2, 1], [4, 1, 1, 1], [10, 2, 2, 1], [0, 3, 1, 2], [1, 4, 1, 1], [4, 3, 2, 2]],
    walk: [[6, 2, 6, 1]],
    water: [[6, 3, 8, 2]],
    door: [2, 4],
    // skrzaty noszą paczki spod stolika na pomost przy barce
    spots: [
      // rola carrier (CONTRACT §4.3): postój nosiciela paczek na końcu pętli (klip postoju lalki)
      { x: 2.05, y: 2.42, face: 1, act: 'harbor', role: 'carrier', loop: [[2.05, 2.42], [7.32, 2.7]] },
      { x: 3.35, y: 2.55, face: 1, act: 'harbor', role: 'carrier', loop: [[3.35, 2.55], [7.62, 2.62]] },
      { x: 3.9, y: 2.58, face: 1, act: 'harbor', role: 'carrier', loop: [[1.6, 2.48], [7.05, 2.78]] },
    ],
    sign: [2.0, 1.05, 100],
    draw,
  };
})();
