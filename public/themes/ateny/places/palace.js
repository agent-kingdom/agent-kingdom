'use strict';
// Ateny: Buleuterion — Nowy Buleuterion (ok. 415–406 p.n.e.) na tarasie z muru wielokątnego: hala z porosu pod
// tynkiem z fryzem doryckim (bez portyku na fasadzie — ten dostawiono ok. 300), przed jej drzwiami propylon joński
// in antis, ołtarz z hiketeriami, z lewej Tolos prytanów z dachem z dachówek w romby; u stóp schodów, na pasie
// ciemniejszych płyt, klęczą proszący z gałązką oliwną owiniętą wełną.
// Geometria (działka, pola, drzwi, stanowiska) 1:1 z modułu Antyku; rysunek na zestawie AtKit (places/kit.js).
// Bez zestawu (albo gdy rysunek się nie uda) zostaje Pałac Antyku. Biblia: .ai/ateny/BIBLIA.md §2.0–§2.1.
(() => {
  const AK = window.AtKit;
  if (!AK) return;
  const NEED = ['plot', 'wall', 'slabs', 'krepis', 'steps', 'ionic', 'anta', 'entablature', 'roof', 'door', 'win', 'altar', 'stele', 'thymiaterion', 'amphora', 'palmette', 'capDepth'];
  if (NEED.some((k) => typeof AK[k] !== 'function')) return;
  const base = window.Places && window.Places.palace; // moduł Antyku — zapas, gdyby rysunek Aten rzucił wyjątek
  const { C } = AK;

  // ---------- wymiary (px w górę, pola lokalne) ----------
  const PH = 20; // taras (mur oporowy)
  // hala Nowego Buleuterionu: x 1.6–3.8, y 1.1–4.9, oś na y = 3.0
  const HX0 = 1.6;
  const HX1 = 3.8;
  const HY0 = 1.1;
  const HY1 = 4.9;
  const HK = 3; // stopień pod ścianą (toichobat)
  const HW = 105; // ściana nad stopniem (do architrawu)
  const HEH = 18; // belkowanie doryckie hali
  const HTOP = PH + HK + HW + HEH; // 146 — okap hali
  const ZWIN = PH + 80; // parapet wysokich okien
  // propylon joński in antis przed drzwiami hali
  const PZ = PH + 9; // stylobat propylonu (3 stopnie)
  const PCH = 84; // kolumny
  const PEH = 18; // belkowanie
  const PCX = 4.25; // linia kolumn
  const PCOLS = [2.63, 3.37];
  const PR = { x0: 3.8, y0: 1.8, x1: PCX + AK.capDepth('ionic', PCH / 18), y1: 4.2 };
  // Tolos: bęben Ø 1.4 pola, środek (0.85, 5.15)
  const TCX = 0.85;
  const TCY = 5.15;
  // pas klęczących (ciemniejsze płyty pod całą linią stanowisk) i pas pentelicki w osi schodów
  const BAND = '#a69c88';
  const PENT = '#e4dccb';

  // Definicje tego miejsca (przedrostek at-pal-): bęben Tolosu (tynk na walcu: cień z lewej, blask z prawej).
  const DEFS = '<defs>'
    + '<linearGradient id="at-pal-drum" x1="0" x2="1"><stop offset="0" stop-color="#a99d86"/><stop offset=".22" stop-color="#cdc2ab"/><stop offset=".62" stop-color="#f3ecdd"/><stop offset=".86" stop-color="#e6ddcb"/><stop offset="1" stop-color="#cbc0aa"/></linearGradient>'
    + '<linearGradient id="at-pal-orth" x1="0" x2="1"><stop offset="0" stop-color="#a59a87"/><stop offset=".25" stop-color="#cfc6b4"/><stop offset=".64" stop-color="#f6f2ea"/><stop offset="1" stop-color="#d3cab8"/></linearGradient>'
    + '</defs>';

  // Tolos: bęben na stopniu z marmurowymi ortostatami i tynkiem, gzyms, drzwi od +x, stożkowy dach-parasol
  // („skias”) z dachówek w romby i gałką na szczycie. (cx, cy) — środek, z — poziom tarasu.
  function tholos(K, cx, cy, z) {
    const { n1, shade } = K;
    const U = AK.U;
    const R = 0.7;
    const rx = R * 45.25;
    const ry = rx / 2;
    const HB = 2.5; // stopień
    const HO = 11; // ortostaty
    const HD = 46; // mur bębna
    const HC = 3; // gzyms
    const CR = 0.8; // okap dachu
    const RISE = 25;
    const [x, y] = K.P(cx, cy, z);
    const ang = (deg) => (deg * Math.PI) / 180;
    const pt = (r, a, zz) => K.P(cx + r * Math.cos(a), cy + r * Math.sin(a), zz);
    const front = (a) => Math.cos(a) + Math.sin(a) > 0; // przednia połowa (ku widzowi)
    // walec: przednia połowa, od wysokości z1 do z2, promień w polach r
    const band = (r, z1, z2, fill) => {
      const ex = r * 45.25;
      const ey = ex / 2;
      return `<path d="M${n1(x - ex)},${n1(y - z2)} L${n1(x - ex)},${n1(y - z1)} A${n1(ex)},${n1(ey)} 0 0 0 ${n1(x + ex)},${n1(y - z1)} L${n1(x + ex)},${n1(y - z2)} A${n1(ex)},${n1(ey)} 0 0 1 ${n1(x - ex)},${n1(y - z2)} Z" fill="${fill}"/>`;
    };
    const arc = (r, zz) => { const ex = r * 45.25; return `M${n1(x - ex)},${n1(y - zz)} A${n1(ex)},${n1(ex / 2)} 0 0 0 ${n1(x + ex)},${n1(y - zz)}`; };
    let s = '';
    // cień kontaktowy na tarasie
    s += K.ell([x - rx * 0.3, y + ry * 0.35], rx * 1.25, ry * 1.2, `rgba(${AK.SH},.2)`);
    // stopień z marmuru hymettyjskiego
    s += K.ell([x, y], (R + 0.08) * 45.25, ((R + 0.08) * 45.25) / 2, shade(C.hym, 0.06));
    s += band(R + 0.08, 0, HB, shade(C.hym, -0.12));
    s += K.ell([x, y - HB], (R + 0.08) * 45.25, ((R + 0.08) * 45.25) / 2, shade(C.hym, 0.1));
    // ortostaty z marmuru i tynk wyżej; spoiny ortostatów co 20°
    const zb = HB;
    s += band(R, zb, zb + HO, 'url(#at-pal-orth)');
    let jn = '';
    for (let a = -40; a <= 130; a += 20) {
      const t = ang(a);
      if (!front(t)) continue;
      const p1 = pt(R, t, z + zb + 0.6);
      const p2 = pt(R, t, z + zb + HO - 0.4);
      jn += `M${n1(p1[0])},${n1(p1[1])}L${n1(p2[0])},${n1(p2[1])}`;
    }
    s += `<path d="${jn}" fill="none" stroke="rgba(70,55,35,.3)" stroke-width=".6"/>`;
    s += `<path d="${arc(R, zb + HO)}" fill="none" stroke="rgba(66,44,20,.34)" stroke-width=".8"/><path d="${arc(R, zb + HO + 0.9)}" fill="none" stroke="rgba(255,250,236,.4)" stroke-width=".6"/>`;
    s += band(R, zb + HO, zb + HD, 'url(#at-pal-drum)');
    // warstwy ciosów pod tynkiem (ledwie widoczne) i smuga sadzy pod okapem (prytanowie gotowali w Tolosie)
    let crs = '';
    for (let zz = zb + HO + 7; zz < zb + HD - 3; zz += 7) crs += arc(R, zz);
    s += `<path d="${crs}" fill="none" stroke="rgba(90,70,45,.12)" stroke-width=".6"/>`;
    s += band(R, zb + HD - 7, zb + HD, 'rgba(60,46,30,.12)');
    // drzwi od +x: ciemny otwór w ościeżu, lewe skrzydło uchylone (prytanowie czuwają dzień i noc)
    {
      const d1 = ang(-17);
      const d2 = ang(17);
      const zd = z + zb;
      const hd = 33;
      const q = (a, zz) => pt(R + 0.004, a, zz);
      const fr1 = ang(-23);
      const fr2 = ang(23);
      s += K.poly([q(fr1, zd), q(fr2, zd), q(fr2, zd + hd + 4), q(fr1, zd + hd + 4)], '#e9e1cf');
      s += K.poly([q(d1, zd), q(d2, zd), q(d2, zd + hd), q(d1, zd + hd)], '#21160c');
      s += K.poly([q(d1, zd), q(ang(-7), zd), q(ang(-7), zd + hd), q(d1, zd + hd)], 'url(#at-kit-wood)');
      s += K.poly([q(d2, zd), q(ang(11), zd), q(ang(11), zd + hd), q(d2, zd + hd)], 'rgba(120,80,40,.55)');
      s += K.poly([q(fr1 - 0.04, zd + hd + 4), q(fr2 + 0.04, zd + hd + 4), q(fr2 + 0.04, zd + hd + 6), q(fr1 - 0.04, zd + hd + 6)], '#f1ebdf');
      const th = [q(fr1, zd + 0.8), q(fr2, zd + 0.8)];
      s += `<path d="M${n1(th[0][0])},${n1(th[0][1])}L${n1(th[1][0])},${n1(th[1][1])}" stroke="#cfc6b4" stroke-width="1.2"/>`;
    }
    // gzyms bębna
    const zc = zb + HD;
    s += band(R + 0.04, zc, zc + HC, '#ece6d8') + `<path d="${arc(R + 0.04, zc)}" fill="none" stroke="rgba(60,45,25,.35)" stroke-width=".6"/>`;
    // ---- dach: stożek z klinów (cieniowanie wg normalnej), dachówki w romby, gałka ----
    const Rb = CR * U;
    const zr = z + zc + HC;
    const apex = K.P(cx, cy, zr + RISE);
    const V = [0.597, 0.597, 0.534]; // ku obserwatorowi
    const L = [0.42, -0.3, 0.86]; // ku słońcu (z prawej u góry)
    const Ln = Math.hypot(...L);
    const nrm = (a) => { const v = [Math.cos(a) * RISE, Math.sin(a) * RISE, Rb]; const l = Math.hypot(...v); return v.map((c) => c / l); };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const rim = (a) => pt(CR, a, zr);
    const N = 32;
    const gores = [];
    for (let i = 0; i < N; i++) {
      const a1 = ang((i * 360) / N);
      const a2 = ang(((i + 1) * 360) / N);
      const am = (a1 + a2) / 2;
      gores.push({ a1, a2, am, depth: Math.cos(am) + Math.sin(am) });
    }
    gores.sort((p, q) => p.depth - q.depth);
    for (const G of gores) {
      const lit = dot(nrm(G.am), L) / Ln;
      const c = shade(C.tile, Math.max(-0.42, Math.min(0.22, (lit - 0.62) * 1.25)));
      s += K.poly([apex, rim(G.a1), rim(G.a2)], c, ` stroke="${c}" stroke-width=".35"`);
    }
    // dachówki w romby: dwie rodziny spiral od okapu do szczytu (tylko część zwrócona ku widzowi)
    let tl = '';
    let tlh = '';
    const NS = 22;
    for (let k = 0; k < NS; k++) {
      for (const sgn of [-1, 1]) {
        const a0 = ang((k * 360) / NS);
        let open = false;
        for (let j = 0; j <= 10; j++) {
          const t = j / 10;
          if (t > 0.9) break;
          const a = a0 + sgn * t * 1.15;
          const vis = dot(nrm(a), V) > 0.12;
          const p = pt(CR * (1 - t), a, zr + RISE * t);
          if (vis) { tl += `${open ? 'L' : 'M'}${n1(p[0])},${n1(p[1])}`; open = true; } else open = false;
        }
      }
    }
    // rzędy dachówek (pierścienie) z jasnym brzegiem
    for (const t of [0.22, 0.44, 0.64, 0.8]) {
      let open = false;
      for (let j = -24; j <= 24; j++) {
        const a = ang(45 + j * 5.5);
        const vis = dot(nrm(a), V) > 0.12;
        const p = pt(CR * (1 - t), a, zr + RISE * t);
        if (vis) { tlh += `${open ? 'L' : 'M'}${n1(p[0])},${n1(p[1])}`; open = true; } else open = false;
      }
    }
    s += `<path d="${tl}" fill="none" stroke="rgba(70,22,8,.32)" stroke-width=".55"/>`;
    s += `<path d="${tlh}" fill="none" stroke="rgba(255,214,180,.22)" stroke-width=".7"/>`;
    // okap: przednia krawędź dachu w cieniu i jasny brzeg
    {
      let e1 = '';
      let open = false;
      for (let j = -26; j <= 26; j++) {
        const a = ang(45 + j * 5);
        const p = rim(a);
        if (Math.cos(a) + Math.sin(a) > -0.15) { e1 += `${open ? 'L' : 'M'}${n1(p[0])},${n1(p[1])}`; open = true; }
      }
      s += `<path d="${e1}" fill="none" stroke="${shade(C.tile, -0.45)}" stroke-width="1.4"/>`;
      s += `<path d="${e1}" transform="translate(0,-1)" fill="none" stroke="rgba(255,220,190,.35)" stroke-width=".6"/>`;
    }
    // gałka z terakoty na szczycie
    s += K.ell([apex[0], apex[1] + 0.6], 3, 1.3, shade(C.tile, -0.3));
    s += `<path d="M${n1(apex[0] - 2)},${n1(apex[1] + 0.4)} C${n1(apex[0] - 2.4)},${n1(apex[1] - 2.6)} ${n1(apex[0] - 0.8)},${n1(apex[1] - 4.6)} ${n1(apex[0])},${n1(apex[1] - 5.2)} C${n1(apex[0] + 0.8)},${n1(apex[1] - 4.6)} ${n1(apex[0] + 2.4)},${n1(apex[1] - 2.6)} ${n1(apex[0] + 2)},${n1(apex[1] + 0.4)} Z" fill="${C.tileL}" stroke="${shade(C.tile, -0.4)}" stroke-width=".45"/>`;
    return s;
  }

  function draw(x0, y0, A) {
    const K = AK.plot(A, x0, y0);
    const { P, poly, n1, shade } = K;
    const pieces = [];

    // ---------- ziemia: cienie, dziedziniec z płyt hymettyjskich, pas klęczących ----------
    let g = K.sh(0, 0, 4.85, 6, PH, 0.22);
    g += K.sh(HX0 + 0.1, HY0 + 0.2, HX1 - HX0 - 0.2, HY1 - HY0 - 0.2, 150, 0.15);
    g += K.sh(4.85, 0.2, 1.05, 5.6, 10, 0.16);
    g += AK.slabs(K, 4.85, 0, 2.15, 7, { c: C.hym, size: 0.5, along: 'y', vary: 0.06 });
    g += AK.slabs(K, 3, 6, 1.85, 1, { c: C.hym, size: 0.5, along: 'x', vary: 0.06 });
    // krawężnik z ciemniejszego kamienia u stóp schodów
    g += poly([P(5.86, 0.12), P(5.97, 0.12), P(5.97, 5.88), P(5.86, 5.88)], shade(C.hymS, -0.06));
    // pas klęczących: rząd większych, ciemniejszych płyt wzdłuż całej linii stanowisk (y 0.62–5.38)
    g += AK.slabs(K, 6.06, 0.62, 0.74, 4.76, { c: BAND, size: 0.37, along: 'y', vary: 0.035 });
    g += poly([P(6.06, 0.62), P(6.8, 0.62), P(6.8, 0.66), P(6.06, 0.66)], 'rgba(60,44,24,.3)');
    g += poly([P(6.78, 0.62), P(6.8, 0.62), P(6.8, 5.38), P(6.78, 5.38)], 'rgba(255,250,236,.22)');
    // pas pentelicki w osi: od pasa klęczących do stóp schodów
    g += AK.slabs(K, 5.97, 2.55, 0.09, 0.9, { c: PENT, size: 0.45, along: 'y', vary: 0.02 });
    // poświata kadzielnic na płytach
    for (const [gx, gy] of [[5.93, 0.2], [5.93, 5.8]]) {
      const [x, y] = P(gx, gy);
      g += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="20" ry="9" fill="url(#at-kit-halo)" opacity=".55"/>`;
    }
    pieces.push(K.ground(g));

    // ---------- taras, hala, stele, schody (jeden kawałek, od tyłu do przodu) ----------
    // mur oporowy z wieloboków wapienia z gzymsem z porosu; na wierzchu płyty
    let s = AK.wall(K, 0, 0, 4.85, 6, PH, 'polygonal', { coping: 3 });
    s += AK.slabs(K, 0.05, 0.05, 4.75, 5.9, { z: PH, c: '#cfc6b1', size: 0.46, along: 'x', vary: 0.05 });
    // cyprysy na zapleczu hali (prawie ich nie widać)
    for (const [gx, gy, k] of [[0.5, 0.55, 1.05], [0.95, 0.35, 0.85], [0.45, 2.1, 0.95], [0.6, 3.4, 1.1]]) {
      s += `<g transform="translate(0,${-PH})">${A.cypress(x0 + gx, y0 + gy, k)}</g>`;
    }
    // hala: stopień, ściana z porosu pod tynkiem z marmurowymi ortostatami
    s += AK.krepis(K, HX0 - 0.07, HY0 - 0.07, HX1 - HX0 + 0.14, HY1 - HY0 + 0.14, 1, HK, C.hym, { z: PH, pave: false });
    s += AK.wall(K, HX0, HY0, HX1 - HX0, HY1 - HY0, HW, 'ashlar', { z: PH + HK, plaster: true, oh: 17, ch: 8, blk: 30 });
    // pas cienia pod belkowaniem
    s += poly(K.fR(HX1 + 0.004, HY0, HY1, PH + HK + HW - 7, PH + HK + HW), 'rgba(40,28,12,.12)') + poly(K.fL(HY1 + 0.004, HX0, HX1, PH + HK + HW - 7, PH + HK + HW), 'rgba(40,28,12,.14)');
    // małe okna wysoko, z okiennicami: front (x = HX1) poza propylonem, bok (y = HY1)
    s += AK.win(K, 'R', HX1, 1.3, 1.56, ZWIN, 13, { shut: 'open' });
    s += AK.win(K, 'R', HX1, 4.44, 4.7, ZWIN, 13, { shut: 'half' });
    for (const [a, sh] of [[1.86, 'open'], [2.57, 'closed'], [3.28, 'open']]) s += AK.win(K, 'L', HY1, a, a + 0.26, ZWIN, 13, { shut: sh });
    // drzwi z brązu z guzami w osi (widać je przez propylon)
    s += AK.door(K, 'R', HX1, 2.6, 3.4, PH + HK, 64, { mat: 'bronze', consoles: true });
    // belkowanie doryckie wieńczące ściany (architraw z tenią, fryz z tryglifami, gzyms), na nim dach z dachówki
    // korynckiej i fronton ku +x (ku proszącym) z akroterionem
    const RR = { x0: HX0, y0: HY0, x1: HX1 + 0.012, y1: HY1 + 0.012 };
    s += AK.entablature(K, RR, PH + HK + HW, 'doric', { h: HEH, span: 0.34 });
    s += AK.roof(K, RR, HTOP, 'x', { ped: { akro: 0.95 } });
    // cień hali i propylonu na tarasie (w lewo od lica bocznego)
    s += poly([P(HX0 - 0.07, HY1 + 0.07, PH), P(HX1 + 0.07, HY1 + 0.07, PH), P(HX1 - 0.18, HY1 + 0.32, PH), P(HX0 - 0.32, HY1 + 0.32, PH)], 'rgba(40,28,12,.16)');
    // stele z uchwałami u szczytu policzków schodów
    s += AK.stele(K, 4.62, 0.36, 34, { z: PH, face: 'x' });
    s += AK.stele(K, 4.62, 5.64, 34, { z: PH, face: 'x', relief: true });
    // schody na całą szerokość z marmurowymi policzkami (bieg y 0.5–5.5, policzki 0.2–0.5 i 5.5–5.8)
    s += AK.steps(K, 4.85, 0.2, 1.05, 5.6, 7, PH, 'x', { cheeks: true, cw: 0.3, c: C.hym, cheekC: C.marble });
    // w osi schodów stopnie z jaśniejszego marmuru pentelickiego (droga do ołtarza)
    {
      const n = 7;
      const sw = 1.05 / n;
      let nose = '';
      for (let i = 0; i < n; i++) {
        const xa = 4.85 + i * sw;
        const xb = xa + sw;
        const hz = PH - (i * PH) / n;
        const hn = PH - ((i + 1) * PH) / n;
        s += poly(K.topQ(xa, 2.55, xb, 3.45, hz), shade(PENT, 0.04)) + poly(K.fR(xb, 2.55, 3.45, hn, hz), shade(PENT, -0.12));
        const a = P(xb, 2.55, hz);
        const b = P(xb, 3.45, hz);
        nose += `M${n1(a[0])},${n1(a[1])}L${n1(b[0])},${n1(b[1])}`;
        // spoina między płytami stopnia (na przemian przesunięta)
        const j = P(xb, 3.0 + (i % 2 ? 0.2 : -0.18), hn);
        const j2 = P(xb, 3.0 + (i % 2 ? 0.2 : -0.18), hz);
        s += `<path d="M${n1(j[0])},${n1(j[1])}L${n1(j2[0])},${n1(j2[1])}" stroke="rgba(60,45,25,.25)" stroke-width=".55"/>`;
      }
      s += `<path d="${nose}" fill="none" stroke="rgba(255,252,242,.55)" stroke-width=".6"/>`;
      // na tarasie: pas do ołtarza
      s += poly(K.topQ(4.4, 2.55, 4.85, 3.45, PH), shade(PENT, 0.02));
    }
    pieces.push(K.piece(2.5, 3, s));

    // ---------- Tolos na lewym przednim skraju tarasu ----------
    {
      let t = DEFS + tholos(K, TCX, TCY, PH);
      // gliniany dzban na wodę w cieniu przy drzwiach Tolosu
      t += AK.amphora(K, 1.62, 4.84, 0.62, 'hydria', { z: PH, c: C.clay });
      pieces.push(K.piece(TCX, TCY + 0.5, t));
    }

    // ---------- propylon joński in antis przed drzwiami hali (2 kolumny między antami, 3 stopnie) ----------
    {
      let p = AK.krepis(K, 3.8, 1.7, 0.68, 2.6, 3, 9, C.hym, { z: PH, top: C.marble, inset: 0.04 });
      p += AK.anta(K, 3.84, 1.8, 0.518, 0.2, PZ, PCH);
      for (const gy of PCOLS) p += AK.ionic(K, PCX, gy, PZ, PCH, 0, { face: 'x', gold: true });
      p += AK.anta(K, 3.84, 4.0, 0.518, 0.2, PZ, PCH);
      p += AK.entablature(K, PR, PZ + PCH, 'ionic', { h: PEH, frieze: { c: C.blue, fig: 'procession' } });
      p += AK.roof(K, PR, PZ + PCH + PEH, 'x', { ped: { akro: 0.72 } });
      pieces.push(K.piece(4.0, 3.0, p));
    }

    // ---------- ołtarz z hiketeriami w osi schodów ----------
    pieces.push(K.piece(4.63, 3.0, AK.altar(K, 4.63, 3.0, { axis: 'y', len: 0.56, dep: 0.3, z: PH, wool: 4 })));

    // ---------- kadzielnice z brązu w miejscach koksowników Antyku ----------
    for (const [gx, gy] of [[5.93, 0.2], [5.93, 5.8]]) {
      pieces.push(K.piece(gx, gy, K.box(gx - 0.17, gy - 0.17, 0.34, 0.34, 3, shade(C.hym, 0.04)) + AK.thymiaterion(K, gx, gy, { z: 3 })));
    }

    // ---------- skała wzgórza z oliwką i cyprysem na pasie trawy ----------
    pieces.push(K.piece(0.2, 6.15, A.rock(x0 + 0.25, y0 + 6.2, 1.45) + A.rock(x0 - 0.15, y0 + 5.82, 1.05) + A.bush(x0 + 0.9, y0 + 6.38, 0.85)));
    pieces.push(K.piece(1.6, 6.55, A.cypress(x0 + 1.6, y0 + 6.55, 1.12)));
    pieces.push(K.piece(2.45, 6.62, A.olive(x0 + 2.45, y0 + 6.62, 0.86)));
    return pieces;
  }

  let failed = false;
  (window.Places = window.Places || {}).palace = {
    name: 'Buleuterion',
    sub: 'czekają na Twoją decyzję',
    plot: [7, 7],
    ground: [{ rect: [5, 0, 2, 7], type: 'paved' }, { rect: [3, 6, 2, 1], type: 'paved' }, { rect: [0, 6, 3, 1], type: 'grass' }],
    block: [[0, 0, 5, 6], [5, 0, 1, 6], [0, 6, 3, 1]],
    door: [6, 6],
    // klęczący przed schodami, twarzą do Buleuterionu; najpierw środek (w osi), potem na boki co pole
    spots: [
      { x: 6.35, y: 3.0, face: -1, act: 'palace' },
      { x: 6.35, y: 2.0, face: -1, act: 'palace' },
      { x: 6.35, y: 4.0, face: -1, act: 'palace' },
      { x: 6.5, y: 1.12, face: -1, act: 'palace' },
      { x: 6.5, y: 4.88, face: -1, act: 'palace' },
    ],
    sign: [2.2, 3.0, 200],
    draw(x0, y0, A) {
      if (!failed) {
        try {
          return draw(x0, y0, A);
        } catch (e) {
          failed = true;
          console.error('[ateny] Buleuterion (places/palace.js): błąd rysunku, zostaje moduł Antyku', e);
        }
      }
      return base && typeof base.draw === 'function' ? base.draw(x0, y0, A) : [];
    },
  };
})();
