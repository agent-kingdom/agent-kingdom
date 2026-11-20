'use strict';
// Ateny: Sympozjon (czekają na Twoją wiadomość) — dziedziniec domu ateńskiego nad ranem po uczcie: dom z cegły
// suszonej pod tynkiem z czerwonym cokołem i pastas na drewnianych słupach (otwarte drzwi andronu, w półmroku kline),
// brama ulicy z hermą i ołtarzem Zeusa Herkejosa, eschara z żarem i dymem, krater z brązu na trójnogu, stojak do
// kottabosu, kyliksy i wieńce z mirtu na ziemi, śpiący na niskich posłaniach (mata, wełniany koc, poduszka), sznur
// z suszącymi się szatami, amfory wina i pitos, studnia z marmurową cembrowiną, stolik, oliwka w donicy.
// Geometria 1:1 z modułu Antyku (themes/antyk/places/camp.js), rysunek na zestawie Aten (window.AtKit);
// opis: .ai/ateny/BIBLIA.md §2.8. Bez zestawu (albo gdy rysunek rzuca) zostaje moduł Antyku.
(() => {
  const AK = window.AtKit;
  if (!AK || typeof AK.plot !== 'function') return;
  const { C } = AK;
  const n1 = (v) => Math.round(v * 10) / 10;

  const FIRE = [3.45, 3.1];
  // Silnik kładzie każdego odpoczywającego na plecach głową w lewo (twarz 1): ciało od ok. 39 px w lewo od stóp
  // do 9 px w prawo (architekt), od 31 do 6 px (rzemieślnik); stanowisko = stopy. Posłania leżą poziomo na ekranie,
  // od −44 do +12 px wokół stanowiska, poduszka pod obiema głowami (PROSBY A1 → A6). Rozstawienie jak w Antyku.
  const RESTS = [[4.02, 4.69], [4.54, 1.2], [2.34, 4.82], [5.61, 3.82], [1.77, 2.07]];
  // Koce z wełny w ciemnych barwach naturalnych (nie kremowe: na nich zniknąłby śpiący kremowej drużyny),
  // z pasem barwionym marzanną albo urzetem; poduszki lniane i wełniane.
  const BLANKET = ['#8f7f66', '#86663a', '#7a6a58', '#94805e', '#6e6252'];
  const STRIPE = ['#8f3a2a', '#3e5a7a', '#8f3a2a', '#5a4a6a', '#3e5a7a'];
  const PILLOW = ['#b9a47c', '#a8916c', '#c4b088', '#9a8466', '#b29c76'];
  // Dom: ściany i pastas (ganek) w bloku [0,0,4,2]; cały ganek z okapem do y 1.85, przed posłaniem przy (1.77, 2.07).
  const Z_EAVE = 46; // okap ganku (słupy wyższe niż człowiek)
  const RISE = 14; // spadek dachu pulpitowego (ok. 12°) od tylnej ściany do okapu ganku; kalenica 60 px (≤ 62)
  const H_FRONT = 51; // ściana frontowa pod dachem (y 1.2)
  const SMOKE = '<defs><radialGradient id="campSmoke"><stop offset="0" stop-color="#a29a8e" stop-opacity=".8"/><stop offset=".4" stop-color="#999186" stop-opacity=".6"/><stop offset=".72" stop-color="#8f887d" stop-opacity=".24"/><stop offset="1" stop-color="#8a8378" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="at-cmp-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset=".5" stop-color="#f08a2e" stop-opacity=".45"/><stop offset="1" stop-color="#b8441a" stop-opacity="0"/></radialGradient></defs>';
  const GROUND_DEF = '<defs><radialGradient id="at-cmp-warm"><stop offset="0" stop-color="rgba(255,190,96,.34)"/><stop offset=".55" stop-color="rgba(238,150,64,.12)"/><stop offset="1" stop-color="rgba(238,150,64,0)"/></radialGradient>'
    + '<linearGradient id="at-cmp-mat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cbb47c"/><stop offset="1" stop-color="#a68e5a"/></linearGradient>'
    + '<linearGradient id="at-cmp-fold" x1="0" x2="1"><stop offset="0" stop-color="#1a0d04" stop-opacity=".22"/><stop offset=".18" stop-color="#fff6e0" stop-opacity=".1"/><stop offset=".34" stop-color="#1a0d04" stop-opacity=".12"/><stop offset=".55" stop-color="#fff6e0" stop-opacity=".12"/><stop offset=".72" stop-color="#1a0d04" stop-opacity=".1"/><stop offset=".88" stop-color="#fff6e0" stop-opacity=".14"/><stop offset="1" stop-color="#1a0d04" stop-opacity=".18"/></linearGradient></defs>';

  const mod = {
    name: 'Sympozjon',
    sub: 'czekają na Twoją wiadomość',
    plot: [6, 6],
    ground: [{ rect: [0, 0, 6, 6], type: 'dirt' }],
    // Dom z gankiem, wejście z hermą i ołtarzem, sznur z szatami, amfory, studnia ze stolikiem, palenisko z kraterem,
    // oliwka w donicy — tędy nikt nie chodzi.
    block: [[0, 0, 4, 2], [4, 0, 1, 1], [0, 2, 1, 2], [1, 3, 1, 1], [0, 4, 2, 2], [3, 3, 2, 1], [5, 5, 1, 1]],
    door: [5, 0],
    spots: RESTS.map(([x, y]) => ({ x, y, face: 1, act: 'camp' })),
    sign: [1.6, 0.6, 100],

    draw(x0, y0, A) {
      const K = AK.plot(A, x0, y0);
      const { P, poly, seg, shade } = K;
      const out = [];
      const kylix = (p, k = 0.9, tilt = 0) => K.at(p, `<g transform="rotate(${tilt}) scale(${k})">${AK.vaseSVG('kylix')}</g>`);
      const wreath = ([x, y], r = 3.4) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(r)}" ry="${n1(r * 0.42)}" fill="none" stroke="#3f5a33" stroke-width="1.3"/><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(r)}" ry="${n1(r * 0.42)}" fill="none" stroke="#6f8f52" stroke-width=".55" stroke-dasharray=".9 1.1"/><g fill="#efe9d8"><circle cx="${n1(x - r * 0.6)}" cy="${n1(y + 0.6)}" r=".45"/><circle cx="${n1(x + r * 0.7)}" cy="${n1(y - 0.3)}" r=".4"/></g>`;

      // ---------- ziemia: udeptany dziedziniec, ciepło żaru, cienie, posłania, drobiazgi po uczcie ----------
      {
        const c = P(...FIRE);
        let g = GROUND_DEF;
        g += K.ell([c[0] + 6, c[1] + 12], 128, 60, 'rgba(110,86,56,.16)');
        g += poly([P(5.15, 0), P(5.85, 0), P(5.6, 1.4), P(4.95, 2.5), P(4.25, 2.6), P(4.85, 1.3)], 'rgba(110,86,56,.14)');
        g += K.ell(c, 92, 44, 'url(#at-cmp-warm)');
        g += K.ell([c[0] + 2, c[1] + 2], 26, 11, 'rgba(70,60,50,.3)');
        // cień domu i ganku (słońce z prawej u góry), cienie słupów, ściany wejścia i sznura
        g += K.sh(0.04, 0.02, 3.87, 1.84, 52, 0.22) + K.sh(3.85, 0.04, 1.15, 0.16, 36, 0.18);
        g += K.sh(0.12, 2.15, 0.2, 1.62, 30, 0.12);
        // posłania (stibades): mata z sitowia 3 px, wełniany koc z pasem, poduszka pod głową po lewej
        RESTS.forEach(([x, y], i) => {
          const [sx, sy] = P(x, y);
          const L = sx - 44;
          const R = sx + 12;
          const T = sy - 9; // wierzch maty (z 3)
          const B = sy + 4;
          g += `<path d="M${n1(L - 1.2)},${n1(B + 1.4)} H${n1(R - 0.4)} L${n1(R - 1.6)},${n1(B + 4.4)} H${n1(L - 2.6)} Z" fill="rgba(40,28,12,.22)"/>`;
          // mata: przód (grubość) i wierzch z plecionką wzdłuż i obszyciem
          g += `<rect x="${n1(L)}" y="${n1(B)}" width="${n1(R - L)}" height="3" fill="#a68e5a"/><path d="M${n1(L)},${n1(B + 1.5)} H${n1(R)}" stroke="rgba(70,52,24,.35)" stroke-width=".5" stroke-dasharray="1.6 1"/>`;
          g += `<rect x="${n1(L)}" y="${n1(T)}" width="${n1(R - L)}" height="${n1(B - T)}" fill="url(#at-cmp-mat)"/>`;
          let weave = '';
          for (let v = T + 1.6; v < B - 0.6; v += 1.6) weave += `M${n1(L + 0.8)},${n1(v)}H${n1(R - 0.8)}`;
          g += `<path d="${weave}" stroke="rgba(120,96,48,.35)" stroke-width=".45"/><rect x="${n1(L + 0.3)}" y="${n1(T + 0.3)}" width="${n1(R - L - 0.6)}" height="${n1(B - T - 0.6)}" fill="none" stroke="#8a723e" stroke-width=".7"/>`;
          // koc: wełna w ciemnej barwie naturalnej, zwis na przód maty, pas przy nogach, fałdy
          const bl = BLANKET[i];
          const bL = L + 13;
          const bR = R - 1.5;
          const bT = T + 1.2;
          const bB = B + 0.4;
          g += `<path d="M${n1(bL)},${n1(bT + 0.6)} Q${n1((bL + bR) / 2)},${n1(bT - 0.8)} ${n1(bR)},${n1(bT)} L${n1(bR + 0.6)},${n1(bB + 2.2)} Q${n1((bL + bR) / 2 + 6)},${n1(bB + 3.4)} ${n1(bL + 4)},${n1(bB + 2.6)} Q${n1(bL + 0.6)},${n1(bB + 1.4)} ${n1(bL)},${n1(bT + 0.6)} Z" fill="${bl}" stroke="${shade(bl, -0.38)}" stroke-width=".5"/>`;
          g += `<path d="M${n1(bL)},${n1(bT + 0.6)} Q${n1((bL + bR) / 2)},${n1(bT - 0.8)} ${n1(bR)},${n1(bT)} L${n1(bR + 0.6)},${n1(bB + 2.2)} Q${n1((bL + bR) / 2 + 6)},${n1(bB + 3.4)} ${n1(bL + 4)},${n1(bB + 2.6)} Q${n1(bL + 0.6)},${n1(bB + 1.4)} ${n1(bL)},${n1(bT + 0.6)} Z" fill="url(#at-cmp-fold)"/>`;
          g += `<path d="M${n1(bR - 9)},${n1(bT - 0.2)} L${n1(bR - 8.6)},${n1(bB + 2.9)} M${n1(bR - 6.6)},${n1(bT - 0.1)} L${n1(bR - 6.2)},${n1(bB + 2.7)}" stroke="${STRIPE[i]}" stroke-width="1.3" opacity=".85"/>`;
          g += `<path d="M${n1(bL + 6)},${n1(bB + 2.4)} Q${n1(bL + 12)},${n1(bB - 1)} ${n1(bL + 18)},${n1(bB + 2.6)} M${n1(bL + 22)},${n1(bB + 2.8)} Q${n1(bL + 26)},${n1(bB)} ${n1(bL + 31)},${n1(bB + 3)}" fill="none" stroke="${shade(bl, -0.32)}" stroke-width=".55"/>`;
          g += `<path d="M${n1(bL + 2)},${n1(bT + 2.2)} Q${n1(bL + 14)},${n1(bT + 0.6)} ${n1(bR - 3)},${n1(bT + 1.6)}" fill="none" stroke="${shade(bl, 0.22)}" stroke-width=".6" opacity=".7"/>`;
          // poduszka (wałek) pod głową: przód i wierzch, pas tkany
          const pl = PILLOW[i];
          const pL = L + 2;
          const pR = L + 22;
          g += `<path d="M${n1(pL + 1.6)},${n1(T + 0.6)} H${n1(pR - 1.6)} Q${n1(pR + 0.4)},${n1(T + 0.8)} ${n1(pR + 0.2)},${n1(T + 4)} L${n1(pR)},${n1(B - 0.6)} Q${n1(pR - 0.4)},${n1(B + 1.6)} ${n1(pR - 2.6)},${n1(B + 1.4)} H${n1(pL + 2.4)} Q${n1(pL - 0.4)},${n1(B + 1.4)} ${n1(pL)},${n1(B - 1)} L${n1(pL - 0.2)},${n1(T + 3.4)} Q${n1(pL)},${n1(T + 0.6)} ${n1(pL + 1.6)},${n1(T + 0.6)} Z" fill="${pl}" stroke="${shade(pl, -0.42)}" stroke-width=".5"/>`;
          g += `<path d="M${n1(pL + 1)},${n1(B - 1.2)} H${n1(pR - 1)}" stroke="${shade(pl, -0.25)}" stroke-width="1.6" opacity=".55"/><path d="M${n1(pL + 2)},${n1(T + 2)} Q${n1((pL + pR) / 2)},${n1(T + 1)} ${n1(pR - 2)},${n1(T + 2.2)}" fill="none" stroke="rgba(255,250,236,.45)" stroke-width=".8"/>`;
          g += `<path d="M${n1(pL + 5)},${n1(T + 0.8)} V${n1(B + 1.2)} M${n1(pL + 6.4)},${n1(T + 0.8)} V${n1(B + 1.3)}" stroke="${STRIPE[(i + 2) % 5]}" stroke-width=".7" opacity=".7"/>`;
        });
        // po uczcie: kyliksy (jeden przewrócony), wieńce z mirtu, lira z żółwiej skorupy przy posłaniu
        g += kylix(P(3.95, 3.72, 0.4), 0.9) + kylix(P(4.48, 3.62, 0.4), 0.85, 18) + kylix(P(2.86, 4.22, 0.4), 0.9, -6);
        g += wreath(P(3.16, 3.86, 0.4)) + wreath(P(5.0, 4.32, 0.4), 3) + wreath(P(2.62, 2.42, 0.4), 3.2);
        {
          const q = P(2.92, 2.3, 0.6);
          g += K.ell([q[0] - 1, q[1] + 1.2], 8, 2, 'rgba(40,28,12,.2)');
          g += `<ellipse cx="${n1(q[0] + 3.4)}" cy="${n1(q[1])}" rx="3.6" ry="2" fill="#6e5236" stroke="#3f2a18" stroke-width=".4"/><path d="M${n1(q[0] + 1.2)},${n1(q[1] - 1)} Q${n1(q[0] + 3.4)},${n1(q[1] - 2.4)} ${n1(q[0] + 5.8)},${n1(q[1] - 1.2)}" fill="none" stroke="#9c7a52" stroke-width=".5"/>`;
          g += `<path d="M${n1(q[0] + 0.4)},${n1(q[1] - 0.6)} Q${n1(q[0] - 3.4)},${n1(q[1] - 2.6)} ${n1(q[0] - 6.4)},${n1(q[1] - 1)} M${n1(q[0] + 0.6)},${n1(q[1] + 0.8)} Q${n1(q[0] - 3)},${n1(q[1] + 1.4)} ${n1(q[0] - 6)},${n1(q[1] + 1.8)}" fill="none" stroke="#7a5532" stroke-width=".9"/>`;
          g += `<path d="M${n1(q[0] - 6.4)},${n1(q[1] - 1)} L${n1(q[0] - 6)},${n1(q[1] + 1.8)}" stroke="#7a5532" stroke-width="1"/><path d="M${n1(q[0] + 2)},${n1(q[1] - 0.6)} L${n1(q[0] - 6.2)},${n1(q[1] + 0.4)} M${n1(q[0] + 2.2)},${n1(q[1] + 0.2)} L${n1(q[0] - 6.1)},${n1(q[1] + 1.1)}" stroke="rgba(236,226,200,.7)" stroke-width=".25"/>`;
        }
        // sandały przy progu andronu
        for (const [x, y] of [[2.3, 1.32], [2.42, 1.36]]) {
          const q = P(x, y, 0.2);
          g += `<path d="M${n1(q[0] - 2.8)},${n1(q[1])} Q${n1(q[0] - 3)},${n1(q[1] - 1.3)} ${n1(q[0] - 1)},${n1(q[1] - 1.1)} L${n1(q[0] + 2.4)},${n1(q[1] - 0.5)} Q${n1(q[0] + 3.2)},${n1(q[1] + 0.4)} ${n1(q[0] + 2)},${n1(q[1] + 0.8)} Z" fill="#6b4a2e" stroke="#3f2a18" stroke-width=".35"/>`;
        }
        out.push(K.ground(g));
      }

      // ---------- dom: ściany z cegły suszonej pod tynkiem, pastas na słupach, dach pulpitowy z dachówki ----------
      {
        let s = '';
        const X1 = 3.85;
        const YF = 1.2; // lico ściany frontowej (pod gankiem)
        const R = { x0: 0.1, y0: 0.08, x1: X1, y1: 1.79 }; // okap ganku na y 1.85 (z wysunięciem 0.06)
        const zRoof = (y) => Z_EAVE + RISE * (1 - (y - 0.02) / 1.83);
        // podłoga ganku: ubita glina na niskim progu z kamienia
        s += K.box(0.1, YF, X1 - 0.1, 0.58, 2, '#b3a68a');
        s += AK.wall(K, 0.1, 0.08, X1 - 0.1, YF - 0.08, H_FRONT, 'mudbrick', { socle: 11, dh: 7, top: false, seed: 41 });
        // ściana szczytowa nad ścianą boczną (pod połacią)
        s += poly([P(X1, 0.08, H_FRONT), P(X1, YF, H_FRONT), P(X1, 0.08, zRoof(0.08) - 0.4)], shade(C.plaster, -0.09)) + poly([P(X1, 0.08, H_FRONT), P(X1, YF, H_FRONT), P(X1, 0.08, zRoof(0.08) - 0.4)], 'url(#plasterR)');
        // pod okapem ganku na licu frontowym cień
        s += poly(K.fL(YF + 0.002, 0.1, X1, H_FRONT - 9, H_FRONT), 'rgba(40,28,12,.16)');
        // okna z okiennicami, wysoko w ścianie; na ścianie bocznej małe okno
        s += AK.win(K, 'L', YF, 0.42, 0.68, 23, 9, { shut: 'half', frame: '#cbc2b1' }) + AK.win(K, 'L', YF, 3.18, 3.42, 23, 9, { shut: 'open', frame: '#cbc2b1' });
        s += AK.win(K, 'R', X1, 0.38, 0.62, 25, 8, { shut: 'closed' });
        // drzwi do andronu otwarte: w półmroku kline z poduchami i malowany pas na ścianie
        {
          const a = 2.28; // w przęśle między słupami 2.52 i 3.62 (na ekranie słup nie zasłania otworu)
          const b = 2.84;
          const h = 31;
          s += AK.door(K, 'L', YF, a, b, 2, h, { open: 1, frame: C.woodD });
          const W = (b - a) * AK.U;
          const fw = Math.min(3.4, Math.max(1.3, W * 0.13));
          const ti = W * 0.05;
          const top = -(h - fw * 0.9);
          let inner = `<path d="M${n1(fw + ti * 0.4)},${n1(top * 0.62)} H${n1(W - fw - ti * 0.4)} V${n1(top * 0.5)} H${n1(fw + ti * 0.3)} Z" fill="#5e2a1a" opacity=".75"/>`;
          inner += `<path d="M${n1(fw + 0.6)},${n1(top * 0.5)} H${n1(W - fw - 0.6)} V-0.2 H${n1(fw + 0.6)} Z" fill="#2c2016" opacity=".55"/>`;
          // kline: nogi toczone, materac w paski, poducha przy oparciu (wnętrze w półmroku)
          inner += `<path d="M${n1(fw + 0.4)},-9.6 H${n1(W - fw - 0.4)} V-7.8 H${n1(fw + 0.4)} Z" fill="#6a4a2c"/><path d="M${n1(fw + 0.4)},-11.6 H${n1(W - fw - 0.4)} V-9.6 H${n1(fw + 0.4)} Z" fill="#8a7a62"/>`;
          inner += `<path d="M${n1(fw + 0.4)},-10.6 H${n1(W - fw - 0.4)}" stroke="#7a3424" stroke-width=".6"/><path d="M${n1(fw + 2)},-7.8 V-1 M${n1(W - fw - 2)},-7.8 V-1" stroke="#4a3220" stroke-width="1.2"/>`;
          inner += `<ellipse cx="${n1(fw + 4)}" cy="-12.6" rx="3.2" ry="1.7" fill="#9a8a6a"/><path d="M${n1(W - fw - 1.2)},-11.6 Q${n1(W - fw - 0.8)},-15.6 ${n1(W - fw - 3.4)},-15.8" fill="none" stroke="#5a3e24" stroke-width=".9"/>`;
          s += K.onL(YF + 0.003, a, 2, inner);
        }
        // kline pod gankiem (drugie łoże w cieniu ganku)
        s += AK.kline(K, 1.95, 1.48, { axis: 'x', len: 0.8, wid: 0.28, legs: 7, cloth: '#8f7f66', stripe: '#8f3a2a', pillow: '#c9b48c', head: '+' });
        // dzban w cieniu przy ścianie
        s += AK.amphora(K, 0.62, 1.42, 0.95, 'oinochoe');
        // słupy ganku z siodełkami, na drugim wieniec na kołku
        for (const x of [0.36, 1.44, 2.52, 3.62]) s += AK.post(K, x, 1.72, 0, Z_EAVE, { r: 1.7, axis: 'x' });
        {
          const q = P(1.44, 1.78, 24);
          s += `<ellipse cx="${n1(q[0] + 0.4)}" cy="${n1(q[1] + 2.4)}" rx="2.6" ry="2.8" fill="none" stroke="#4f6a3a" stroke-width="1.2"/><path d="M${n1(q[0] + 0.4)},${n1(q[1] - 0.4)} v1" stroke="#5a3b1c" stroke-width=".8"/>`;
        }
        // dach pulpitowy od tylnej ściany do okapu ganku
        s += AK.roof(K, R, Z_EAVE, 'x', { shed: true, rh: RISE, end: 'none', antefixK: 0.85 });
        // koniec dachu od prawej: czoło płyt
        s += poly([P(X1 + 0.06, 0.02, Z_EAVE + RISE), P(X1 + 0.06, 1.85, Z_EAVE), P(X1 + 0.06, 1.85, Z_EAVE - 2.2), P(X1 + 0.06, 0.02, Z_EAVE + RISE - 2.2)], shade(C.tile, -0.24));
        out.push(K.piece(2, 1, s));
      }

      // ---------- wejście z ulicy: mur dziedzińca, brama z daszkiem, herma przy drzwiach, ołtarz Zeusa Herkejosa ----------
      {
        let s = AK.wall(K, 3.85, 0.04, 1.15, 0.16, 36, 'mudbrick', { socle: 10, dado: 'ochre', dh: 6, seed: 53 });
        // ołtarz domowy (bez ognia), z gałązką oliwną
        s += AK.altar(K, 4.5, 0.42, { axis: 'x', len: 0.34, dep: 0.24, h: 11 });
        {
          const q = P(4.46, 0.42, 11.2);
          s += `<path d="M${n1(q[0] - 4)},${n1(q[1] + 0.4)} Q${n1(q[0])},${n1(q[1] - 1.6)} ${n1(q[0] + 4)},${n1(q[1])}" fill="none" stroke="#5f4a2a" stroke-width=".5"/><g fill="#6f8150"><ellipse cx="${n1(q[0] - 2.4)}" cy="${n1(q[1] - 0.6)}" rx="1.1" ry=".45"/><ellipse cx="${n1(q[0])}" cy="${n1(q[1] - 1.2)}" rx="1.1" ry=".45"/><ellipse cx="${n1(q[0] + 2.2)}" cy="${n1(q[1] - 0.6)}" rx="1.1" ry=".45"/></g>`;
        }
        // herma Hermesa przy bramie, z wieńcem, twarzą ku wchodzącym
        s += AK.herm(K, 4.86, 0.28, 'hermes', { h: 32, wreath: true });
        out.push(K.piece(4.4, 0.5, s));
      }
      {
        // brama: dwa węgary z ciosów, nadproże, daszek z dachówki nad wejściem; skrzydła otwarte na ulicę (w Atenach
        // drzwi domów otwierały się na zewnątrz), więc z dziedzińca widać tylko ich krawędzie w otworze
        let s = '';
        s += AK.anta(K, 5.0, 0.03, 0.12, 0.17, 0, 34, { c: C.poros, ch: 6, blk: 14 });
        s += AK.anta(K, 5.88, 0.03, 0.12, 0.17, 0, 34, { c: C.poros, ch: 6, blk: 14 });
        s += K.box(5.0, 0.04, 1.0, 0.15, 1.2, '#a59a84');
        s += K.box(4.98, 0.02, 1.04, 0.19, 4, C.woodD, 34);
        s += poly(K.fL(0.12, 5.13, 5.2, 1.2, 33.8), '#6a4424') + poly(K.fL(0.12, 5.8, 5.87, 1.2, 33.8), '#5a381c');
        s += AK.roof(K, { x0: 4.98, y0: 0.0, x1: 6.02, y1: 0.42 }, 38, 'x', { rh: 4.2, oh: 0.04, ped: { fig: 'none', akro: 0.4 }, antefixK: 0.7 });
        out.push(K.piece(5.5, 0.12, s));
      }

      // ---------- sznur z suszącymi się chitonami i himationami w barwach naturalnych ----------
      {
        const a = [0.22, 2.2];
        const b = [0.22, 3.72];
        const pa = P(a[0], a[1], 31);
        const pb = P(b[0], b[1], 31);
        let s = K.ell(P(0.1, 3.05), 20, 4.6, 'rgba(40,28,12,.16)');
        for (const p of [a, b]) {
          const q0 = P(p[0], p[1]);
          s += `<rect x="${n1(q0[0] - 1.1)}" y="${n1(q0[1] - 32)}" width="2.2" height="32" fill="url(#at-kit-wood)"/>`;
        }
        s += seg(pa, P(a[0] - 0.3, a[1] - 0.25), C.rope, 0.7) + seg(pb, P(b[0] - 0.3, b[1] + 0.25), C.rope, 0.7);
        const mid = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 5];
        s += `<path d="M${n1(pa[0])},${n1(pa[1])} Q${n1(mid[0])},${n1(mid[1])} ${n1(pb[0])},${n1(pb[1])}" fill="none" stroke="${C.rope}" stroke-width=".8"/>`;
        const at = (f) => [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f + Math.sin(Math.PI * f) * 5];
        for (const [f, c, w, long] of [[0.18, '#ece4d2', 12, true], [0.43, '#9a8a70', 14, false], [0.66, '#d9ccb0', 11, true], [0.86, '#b9b2a3', 9, false]]) {
          const [cx, cy] = at(f);
          const hgt = long ? w * 1.35 : w * 1.05;
          s += `<g transform="translate(${n1(cx)},${n1(cy)})"><g class="cloth"><path d="M${-w / 2},0 L${w / 2},${n1(-w * 0.25)} L${n1(w / 2 - 0.8)},${n1(hgt)} Q0,${n1(hgt * 1.12)} ${n1(-w / 2 + 0.8)},${n1(hgt * 1.08)} Z" fill="${c}" stroke="${shade(c, -0.35)}" stroke-width=".55"/>`
            + `<path d="M${n1(-w / 2 + 2)},${n1(w * 0.2)} L${n1(-w / 2 + 2.6)},${n1(hgt * 0.95)} M${n1(w * 0.1)},${n1(w * 0.05)} L${n1(w * 0.15)},${n1(hgt * 1.02)}" stroke="${shade(c, -0.22)}" stroke-width=".6"/>`
            + `<path d="M${n1(-w / 2 + 0.9)},${n1(hgt * 1.0)} L${n1(w / 2 - 0.9)},${n1(hgt * 0.92)}" stroke="${long ? '#8a6a3a' : shade(c, -0.3)}" stroke-width=".7"/></g></g>`;
        }
        out.push(K.piece(0.22, 3.0, s));
      }

      // ---------- stojak z amforami wina i pitos ----------
      {
        let s = AK.amphora(K, 1.32, 3.82, 0.95, 'pithos', { sealed: true });
        // drewniany stojak z otworami: trzy amfory wsparte szpicem w otworach, czwarta leży
        const sx0 = 1.48;
        const sy0 = 3.48;
        s += K.box(sx0 - 0.04, sy0 - 0.2, 0.08, 0.5, 1.4, C.woodD, 8) + K.box(sx0 + 0.16, sy0 - 0.2, 0.08, 0.5, 1.4, C.woodD, 8);
        for (const [dx, dy] of [[0, -0.2], [0, 0.26], [0.2, -0.2], [0.2, 0.26]]) s += K.box(sx0 + dx - 0.03, sy0 + dy - 0.03, 0.05, 0.05, 9.4, shade(C.woodD, -0.1));
        for (const [dy, t] of [[-0.12, 'chian'], [0.05, 'attic'], [0.2, 'thasian']]) s += AK.amphora(K, sx0 + 0.1, sy0 + dy, 0.82, t, { z: 2 });
        s += AK.amphora(K, 1.84, 3.62, 0.8, 'attic', { lie: 'y', sealed: true });
        out.push(K.piece(1.45, 3.6, s));
      }

      // ---------- studnia z marmurową cembrowiną, hydria, stolik z misami ----------
      {
        let s = '';
        const [wx, wy] = [0.62, 4.74];
        const [cx, cy] = P(wx, wy);
        const r = 10.6;
        const h = 12;
        s += K.ell([cx - 4, cy + 1.6], r * 1.35, r * 0.5, 'rgba(40,28,12,.24)');
        s += K.ell([cx, cy + 0.4], r + 1.6, (r + 1.6) * 0.5, C.hym);
        s += `<path d="M${n1(cx - r)},${n1(cy - h)} L${n1(cx - r)},${n1(cy)} A${n1(r)},${n1(r * 0.5)} 0 0 0 ${n1(cx + r)},${n1(cy)} L${n1(cx + r)},${n1(cy - h)} Z" fill="url(#at-kit-col)"/>`;
        s += `<path d="M${n1(cx - r)},${n1(cy - h + 3)} A${n1(r)},${n1(r * 0.5)} 0 0 0 ${n1(cx + r)},${n1(cy - h + 3)}" fill="none" stroke="rgba(95,80,55,.32)" stroke-width=".6"/>`;
        s += K.ell([cx, cy - h], r, r * 0.5, C.marbleL, ` stroke="${C.marbleD}" stroke-width=".45"`) + K.ell([cx, cy - h + 0.4], r * 0.68, r * 0.32, '#2a2622');
        s += K.ell([cx + 1, cy - h + 0.8], r * 0.4, r * 0.14, 'rgba(110,140,150,.35)');
        // wiadro z liną na krawędzi
        s += `<path d="M${n1(cx + r * 0.62)},${n1(cy - h - 0.4)} l1.2,-3.2 l2.4,0 l1,3.4 Z" fill="#7a5a36" stroke="#4a3418" stroke-width=".35"/><path d="M${n1(cx + r * 0.66)},${n1(cy - h - 3.4)} Q${n1(cx + r * 0.66 + 2)},${n1(cy - h - 6)} ${n1(cx + r * 0.66 + 4)},${n1(cy - h - 3.4)}" fill="none" stroke="${C.rope}" stroke-width=".5"/>`;
        s += AK.amphora(K, 1.08, 4.42, 0.95, 'hydria');
        s += AK.trapeza(K, 0.72, 5.5, { w: 0.4, d: 0.26, h: 9, food: true });
        out.push(K.piece(0.75, 4.9, s));
      }

      // ---------- eschara: niskie palenisko z kamieni z żarem, płomień i dym ----------
      {
        const [fx, fy] = FIRE;
        let s = SMOKE;
        s += K.box(fx - 0.27, fy - 0.22, 0.54, 0.44, 4.2, '#9a9284');
        // kamienie obrzeża
        let st = '';
        for (let i = 0; i < 9; i++) {
          const t = i / 9;
          const [u, v] = t < 0.5 ? [fx - 0.25 + t * 2 * 0.5, fy + 0.22] : [fx + 0.27, fy + 0.2 - (t - 0.5) * 2 * 0.42];
          const q = P(u, v, 4.2);
          st += `<ellipse cx="${n1(q[0])}" cy="${n1(q[1] - 0.6)}" rx="${n1(2.4 + AK.hash(i, 3) * 1.2)}" ry="1.5" fill="${['#a39b8c', '#8f877a', '#b3ab9b'][i % 3]}" stroke="#6e675c" stroke-width=".35"/>`;
        }
        s += st;
        // popiół i węgle, nadpalone polana
        s += poly(K.topQ(fx - 0.2, fy - 0.16, fx + 0.2, fy + 0.16, 4.3), '#3a3028') + poly(K.topQ(fx - 0.15, fy - 0.11, fx + 0.15, fy + 0.11, 4.4), '#5a4434');
        s += seg(P(fx - 0.16, fy + 0.06, 5.2), P(fx + 0.14, fy - 0.08, 5.6), '#2a1d14', 2) + seg(P(fx - 0.1, fy - 0.12, 5.2), P(fx + 0.12, fy + 0.1, 5.4), '#3a2818', 1.8);
        // żar, płomień i dym (ruchome — na końcu kawałka, nic ich nie przykrywa)
        const c = P(fx, fy, 4.6);
        s += `<ellipse class="glow" cx="${n1(c[0])}" cy="${n1(c[1])}" rx="11" ry="5" fill="url(#at-cmp-glow)"/>`;
        s += `<g class="glow">${[[-4, 0.6], [2.6, -0.4], [-0.6, 1.4], [4.4, 0.8], [-2.6, -0.8]].map(([dx, dy]) => `<ellipse cx="${n1(c[0] + dx)}" cy="${n1(c[1] + dy)}" rx="1.4" ry=".7" fill="#ff9a3c"/>`).join('')}</g>`;
        s += A.fire([c[0] + 0.6, c[1] + 0.4], 0.7);
        s += A.smoke([c[0] + 1.4, c[1] - 12]);
        out.push(K.piece(fx, fy, s));
      }

      // ---------- krater z brązu na trójnogu ----------
      {
        const [kx, ky] = [4.06, 3.16];
        const [x, y] = P(kx, ky);
        let s = K.ell([x - 3.4, y + 0.8], 9, 2.8, 'rgba(40,28,12,.24)');
        for (const [dx, dy] of [[-4.6, 0.6], [4.4, 0.2], [0.4, 2]]) s += `<path d="M${n1(x + dx * 0.55)},${n1(y - 10.4)} L${n1(x + dx)},${n1(y + dy)}" stroke="#6b4a1c" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="${n1(x + dx)}" cy="${n1(y + dy)}" rx=".9" ry=".5" fill="#4a3214"/>`;
        s += `<ellipse cx="${n1(x)}" cy="${n1(y - 10.4)}" rx="4.4" ry="1.6" fill="none" stroke="#8a6228" stroke-width="1.1"/>`;
        // krater kielichowy z brązu: wysoka czara na stopie, ucha przy dnie, wylew z krawędzią; wino w środku
        {
          const kr = 'M-2.4,0 L-2.2,-1 L-1.4,-1.6 C-2.4,-3.6 -3.4,-6.2 -3.8,-8.4 C-4.2,-10.6 -5.2,-12.4 -6.2,-13.4 L-6.4,-14.2 L6.4,-14.2 L6.2,-13.4 C5.2,-12.4 4.2,-10.6 3.8,-8.4 C3.4,-6.2 2.4,-3.6 1.4,-1.6 L2.2,-1 L2.4,0 Z';
          let g = '<path d="M-3.6,-4.6 C-5.8,-5.2 -6.2,-3 -3.8,-2.8 M3.6,-4.6 C5.8,-5.2 6.2,-3 3.8,-2.8" fill="none" stroke="#6b4a1c" stroke-width=".9" stroke-linecap="round"/>';
          g += `<path d="${kr}" fill="#a5803e" stroke="#5e3f17" stroke-width=".45"/><path d="${kr}" fill="url(#at-kit-vase)"/>`;
          g += '<path d="M-5.6,-12.2 Q0,-11.2 5.6,-12.2" fill="none" stroke="#6b4a1c" stroke-width=".55"/><path d="M-4.4,-9.6 Q0,-8.8 4.4,-9.6" fill="none" stroke="rgba(255,232,180,.4)" stroke-width=".45"/>';
          g += '<ellipse cx="0" cy="-14.2" rx="6.4" ry="1.9" fill="#3a1a14" stroke="#c99a45" stroke-width=".6"/><ellipse cx=".6" cy="-14.1" rx="4" ry=".9" fill="#5e2a22"/>';
          s += K.at([x, y - 10.2], g);
        }
        // chochla (kyathos) oparta o krater
        s += `<path d="M${n1(x + 4.4)},${n1(y - 25.6)} L${n1(x + 7.4)},${n1(y - 12)}" stroke="#7a5420" stroke-width=".7"/><ellipse cx="${n1(x + 7.6)}" cy="${n1(y - 11.4)}" rx="1.3" ry=".8" fill="#8a6228"/>`;
        out.push(K.piece(kx, ky, s));
      }

      // ---------- stojak do kottabosu: pręt z brązu, talerz (manes) w połowie, talerzyk (plastinx) na szczycie ----------
      {
        const [tx, ty] = [4.62, 3.12];
        const [x, y] = P(tx, ty);
        let s = K.ell([x - 2.4, y + 0.6], 6, 2, 'rgba(40,28,12,.24)');
        s += K.ell([x, y - 0.6], 3.6, 1.6, '#6b4a1c') + K.ell([x, y - 1.4], 3, 1.3, '#a5803e');
        s += `<rect x="${n1(x - 0.6)}" y="${n1(y - 37)}" width="1.2" height="${n1(35.6)}" fill="url(#at-kit-brz)"/>`;
        s += K.ell([x, y - 22], 5, 1.7, '#8a6228') + K.ell([x, y - 22.5], 4.4, 1.4, '#c99a45') + K.ell([x + 1, y - 22.8], 1.6, 0.5, 'rgba(255,236,190,.5)');
        s += `<path d="M${n1(x - 1.4)},${n1(y - 37)} L${n1(x)},${n1(y - 41)} L${n1(x + 1.4)},${n1(y - 37)} Z" fill="#7a5420"/>`;
        s += K.ell([x, y - 41.2], 2.6, 0.9, '#c99a45', ' stroke="#6b4a1c" stroke-width=".35"');
        out.push(K.piece(tx, ty, s));
      }

      // ---------- oliwka w donicy w przednim rogu ----------
      out.push(K.piece(5.5, 5.5, AK.planter(K, 5.46, 5.56, { kind: 'olive', k: 1 })));

      return out;
    },
  };

  try {
    const probe = mod.draw(28, 28, window.Art);
    if (!Array.isArray(probe) || !probe.length) throw new Error('pusty rysunek');
    (window.Places = window.Places || {}).camp = mod;
  } catch (e) {
    console.warn('[ateny] Sympozjon (camp.js): rysunek nie działa, zostaje moduł Antyku', e);
  }
})();
