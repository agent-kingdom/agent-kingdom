'use strict';
// Ateny: Palestra (testy i buildy) — piaszczysty dziedziniec z doryckimi stojami wzdłuż tylnej i lewej krawędzi
// (dachy pulpitowe z dachówki korynckiej, kosz w narożniku, w lewej stoi brama z małym frontonem), worki bokserskie
// (korykos) na szubienicach z jednym słupem, stojaki z oszczepami, dyskami i hantlami do skoków, ława ze strigilem,
// louter z dzbanem, herma Hermesa z lwią skórą Heraklesa, brązowy dyskobol na cokole, skamma do skoków, balbis.
// Geometria 1:1 z modułu Antyku (themes/antyk/places/drill.js), rysunek na zestawie Aten (window.AtKit);
// opis: .ai/ateny/BIBLIA.md §2.7. Bez zestawu (albo gdy rysunek rzuca) zostaje moduł Antyku.
(() => {
  const AK = window.AtKit;
  if (!AK || typeof AK.plot !== 'function') return;
  const { C } = AK;
  const n1 = (v) => Math.round(v * 10) / 10;

  // ---------- wysokości stoi (px) ----------
  const Z0 = 7; // wierzch stylobatu (dwa stopnie z marmuru hymettyjskiego)
  const COLH = 60; // kolumna dorycka z kapitelem
  const ZE = Z0 + COLH; // spód belkowania
  const EH = 18; // belkowanie (0.3 wysokości kolumny)
  const ZR = ZE + EH; // okap dachu pulpitowego: 85 px (kolumnada palestry 70–85, CONTRACT §4.1)
  const RISE = 11; // spadek dachu na głębokości 1.2 pola (ok. 14°)
  const ZB = ZR + RISE; // tylna krawędź dachu, przy ścianie
  const RD = 1.2; // głębokość dachu: od −0.06 do 1.14
  const zBack = (t) => ZB - ((t + 0.06) / RD) * RISE; // wysokość połaci nad odległością t od tylnej krawędzi
  // Osie kolumn: tryglify co 0.4 pola od narożnika stoi; kolumna pod co drugim (w bramie też: przejście między
  // dwiema kolumnami pod frontonem). Narożna kolumna (0.82, 0.82) jest wspólna.
  const COL_BACK = [1.325, 2.125, 2.925, 3.725, 4.525, 5.325, 6.125];
  const COL_LEFT = [1.525, 2.325, 3.125, 3.925, 4.725, 5.525];
  const GATE = [3.065, 3.985]; // otwór bramy w tylnej ścianie lewej stoi (pole drzwi [0, 3])
  const PED = [3.025, 4.025]; // fronton bramy nad przęsłem między kolumnami 3.125 i 3.925
  const PED_H = 8; // wysokość frontonu: bardziej stromy niż dach, żeby z ukosa czytał się jako brama
  // Korykosy w miejscach kukieł Antyku (lekko odsunięte, żeby środek worka był ok. 25.6 px przed stopami boksera:
  // pięść w szczycie ciosu trafia w przednią połowę worka i nie przechodzi na wylot — PROSBY A1 → A6).
  const BAGS = [[2.275, 4.29], [2.7, 2.59], [4.93, 2.26]];
  const BAG_DEF = '<defs><linearGradient id="at-drl-bag" x1="0" x2="1"><stop offset="0" stop-color="#4b2c15"/><stop offset=".34" stop-color="#76492a"/><stop offset=".7" stop-color="#a5703f"/><stop offset=".88" stop-color="#8d5c33"/><stop offset="1" stop-color="#5e3a1e"/></linearGradient>'
    + '<linearGradient id="at-drl-post" x1="0" x2="1"><stop offset="0" stop-color="#4a2e16"/><stop offset=".55" stop-color="#7d5228"/><stop offset=".8" stop-color="#9c6834"/><stop offset="1" stop-color="#5e3b1c"/></linearGradient></defs>';
  const LION = '#c49a5c';

  // Gładka kończyna wzdłuż łamanej (krzywe Catmulla-Roma, zaokrąglone końce): kopia tube() posągów, własna,
  // żeby dyskobol nie zależał od plików postaci.
  function tube(pts, ws) {
    const L = [];
    const R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      L.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      R.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    const f = (v) => Math.round(v * 100) / 100;
    const q = (p) => `${f(p[0])},${f(p[1])}`;
    const curve = (s) => {
      let d = '';
      for (let i = 0; i < s.length - 1; i++) {
        const p0 = s[Math.max(0, i - 1)];
        const p1 = s[i];
        const p2 = s[i + 1];
        const p3 = s[Math.min(s.length - 1, i + 2)];
        d += ` C${q([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${q([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${q(p2)}`;
      }
      return d;
    };
    const cap = (p, o, w, b) => {
      const l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
      return ` Q${q([p[0] + ((p[0] - o[0]) / l) * w * 0.8, p[1] + ((p[1] - o[1]) / l) * w * 0.8])} ${q(b)}`;
    };
    const n = pts.length - 1;
    return `M${q(L[0])}${curve(L)}${cap(pts[n], pts[n - 1], ws[n], R[n])}${curve(R.slice().reverse())}${cap(pts[0], pts[1], ws[0], L[0])} Z`;
  }

  // Dyskobol typu Myrona (w układzie 2D: stopy w 0,0, jednostki postaci, twarzą w lewo, ku arenie): tułów pochylony
  // i skręcony, prawa ręka z dyskiem wyrzucona w tył i w górę, lewa dłoń przy prawym kolanie, tylna noga na palcach.
  // Brąz przyciemniany (at-kit-brzD), uproszczona anatomia, biodra okryte fałdą chlamydy (rozstrzygnięcie 2).
  function discobolus() {
    const BZ = 'url(#at-kit-brzD)';
    const ED = ' stroke="#2a1c0f" stroke-width=".28" stroke-linejoin="round"';
    const HI = 'rgba(214,180,118,.55)';
    let s = '';
    // ręka z dyskiem (za tułowiem)
    s += `<path d="${tube([[0.2, -21.4], [2.6, -23.4], [4.7, -24.6], [6.8, -25.7], [8.6, -26.9]], [2.0, 1.85, 1.55, 1.4, 1.15])}" fill="${BZ}"${ED}/>`;
    s += '<ellipse cx="9.5" cy="-27.6" rx="2.55" ry="2.45" fill="url(#at-kit-brzD)" stroke="#2a1c0f" stroke-width=".3"/><ellipse cx="9.85" cy="-27.95" rx="1.5" ry="1.35" fill="none" stroke="rgba(214,180,118,.6)" stroke-width=".35"/>';
    s += '<path d="M8.1,-27.6 Q8.9,-28.5 9.6,-27.9 Q9.3,-26.9 8.4,-26.6 Z" fill="#4a3219"/>';
    // tylna noga (lewa): na palcach, kolano nisko
    s += `<path d="${tube([[0.8, -13.2], [2.9, -10.0], [4.6, -6.6], [6.2, -4.0], [7.4, -1.9]], [3.0, 2.6, 1.95, 1.5, 1.15])}" fill="${BZ}"${ED}/>`;
    s += '<path d="M7.9,-2.4 Q8.5,-1.4 7.7,-0.7 L5.4,-0.05 Q4.9,-0.3 5.3,-0.75 L6.8,-1.7 Z" fill="#5a3f22"/>';
    // tułów: pochylony do przodu, plecy od strony dysku
    // tułów: szerokie barki, wąska talia; pierś i brzuch od strony areny, łopatka i kręgosłup od strony dysku
    s += `<path d="M-6.2,-22.2 C-4.4,-23.8 -1.4,-23.9 0.5,-22.6 C1.9,-21.6 2.5,-19.8 2.3,-17.8 C2.1,-16.3 1.5,-15.2 1.7,-14.0 C1.9,-12.9 1.3,-12.0 0.3,-11.9 L-2.1,-12.2 C-2.7,-13.5 -3.4,-14.5 -4.1,-15.2 C-5.3,-16.2 -6.9,-17.4 -7.6,-18.7 C-8.1,-19.8 -7.5,-21.3 -6.2,-22.2 Z" fill="${BZ}"${ED}/>`;
    s += `<path d="M1.9,-21.0 C2.3,-19.4 2.2,-17.6 1.8,-16.2 M-1.0,-22.6 C0.2,-21.6 0.6,-20.2 0.2,-19.0 M-4.6,-18.6 C-3.8,-17.6 -3.2,-16.4 -2.8,-15.0" fill="none" stroke="${HI}" stroke-width=".35"/>`;
    s += '<path d="M-7.4,-19.4 C-6.6,-18.6 -5.4,-18.4 -4.4,-18.9 M-5.4,-18.2 C-4.6,-17.0 -3.8,-15.8 -3.0,-14.4 M0.8,-22.0 C1.6,-20.4 1.8,-18.4 1.4,-16.4 M-3.6,-21.6 C-2.6,-21.0 -1.8,-20.4 -1.4,-19.4" fill="none" stroke="rgba(30,18,8,.42)" stroke-width=".3"/>';
    // fałda chlamydy na biodrach
    s += '<path d="M2.0,-16.4 C2.8,-14.6 2.5,-12.6 1.2,-11.6 L-0.3,-10.2 C-1.0,-11.0 -2.3,-11.8 -3.4,-12.7 C-2.7,-13.8 -1.6,-14.8 -0.4,-15.3 C0.4,-15.7 1.2,-15.9 2.0,-16.4 Z" fill="#4e3820" stroke="#2a1c0f" stroke-width=".28"/>';
    s += `<path d="M1.4,-15.2 C1.0,-13.6 0.2,-12.0 -0.6,-11.0 M-0.4,-14.6 C-1.0,-13.6 -1.8,-12.8 -2.6,-12.4 M2.0,-14.2 C1.8,-13.2 1.4,-12.4 0.8,-11.8" fill="none" stroke="${HI}" stroke-width=".3"/>`;
    // przednia noga (prawa): ciężar ciała, kolano nad palcami
    s += `<path d="${tube([[-1.5, -13.0], [-3.5, -10.4], [-5.0, -7.6], [-4.2, -4.2], [-3.2, -1.2]], [3.1, 2.7, 2.05, 1.6, 1.2])}" fill="${BZ}"${ED}/>`;
    s += '<path d="M-2.4,-1.6 Q-2.2,-0.3 -2.6,0 L-6.3,0 Q-6.8,-0.2 -6.3,-0.6 L-3.8,-1.6 Z" fill="#5a3f22"/>';
    s += `<path d="M-4.4,-8.6 Q-4.0,-6.2 -3.6,-3.4" fill="none" stroke="${HI}" stroke-width=".35"/>`;
    // głowa pochylona nad przednim kolanem: włosy krótkie, kręcone
    s += `<path d="${tube([[-4.9, -22.3], [-5.9, -23.0], [-6.7, -23.5]], [2.1, 1.75, 1.6])}" fill="${BZ}"${ED}/>`;
    s += '<ellipse cx="-7.7" cy="-23.7" rx="2.05" ry="2.25" transform="rotate(-28 -7.7 -23.7)" fill="url(#at-kit-brzD)" stroke="#2a1c0f" stroke-width=".28"/>';
    // twarz z profilu ku ziemi (nos, broda), włosy w drobnych lokach przy skroni
    s += '<path d="M-9.5,-23.4 L-10.3,-22.5 L-9.6,-22.3 Q-9.5,-21.7 -9.0,-21.6 Q-8.6,-21.4 -8.3,-21.7" fill="none" stroke="#2a1c0f" stroke-width=".32" stroke-linejoin="round"/>';
    s += '<path d="M-9.0,-24.9 Q-8.0,-26.2 -6.4,-25.6 Q-5.4,-25.0 -5.7,-23.4 Q-6.5,-24.3 -7.4,-24.4 Q-8.3,-24.6 -9.0,-24.9 Z" fill="#3e2a15"/><path d="M-8.4,-25.2 q.5,-.5 1,0 M-7.2,-25.5 q.5,-.5 1,0 M-6.1,-24.8 q.5,-.4 .9,.1" fill="none" stroke="rgba(214,180,118,.45)" stroke-width=".25"/>';
    s += '<ellipse cx="-6.8" cy="-23.4" rx=".28" ry=".42" fill="none" stroke="#2a1c0f" stroke-width=".22"/>';
    // przednia ręka (lewa) przy prawym kolanie
    s += `<path d="${tube([[-5.6, -20.6], [-6.5, -18.0], [-6.6, -15.4], [-6.2, -12.6], [-5.8, -10.6]], [1.95, 1.8, 1.5, 1.35, 1.15])}" fill="${BZ}"${ED}/>`;
    s += '<path d="M-6.5,-11.0 Q-5.2,-10.8 -5.0,-9.8 Q-5.6,-9.2 -6.4,-9.6 Z" fill="#5a3f22"/>';
    s += `<path d="M-5.9,-19.2 Q-5.8,-16.6 -5.6,-13.4" fill="none" stroke="${HI}" stroke-width=".3"/>`;
    return s;
  }

  const mod = {
    name: 'Palestra',
    sub: 'testy i buildy',
    plot: [7, 6],
    ground: [
      { rect: [1, 1, 6, 5], type: 'sand' },
      { rect: [0, 0, 7, 1], type: 'paved' },
      { rect: [0, 1, 1, 5], type: 'paved' },
    ],
    block: [[0, 0, 7, 1], [0, 1, 1, 2], [0, 4, 1, 2], [1, 1, 2, 1], [3, 1, 4, 1], [1, 5, 1, 1]],
    door: [0, 3],
    spots: [
      // Para sparingowa twarzą w twarz, zajmowana najpierw: dwóch agentów na Palestrze walczy na drewniane miecze
      // (rig/clips/spar.js, para łączy się w rig.js). Samotny na stanowisku pary ćwiczy bez worka.
      { x: 4.53, y: 5.47, face: 1, act: 'drill', role: 'spar-a' },
      { x: 5.19, y: 4.81, face: -1, act: 'drill', role: 'spar-b' },
      // Stanowiska przy workach: silnik prowadzi do środka pola stanowiska, a w polu (2,2) wisi worek.
      { x: 2.34, y: 3.03, face: 1, act: 'drill', role: 'bag' },
      { x: 4.53, y: 2.66, face: 1, act: 'drill', role: 'bag' },
      { x: 1.875, y: 4.69, face: 1, act: 'drill', role: 'bag' },
    ],
    sign: [3.2, 0.5, 105],

    draw(x0, y0, A) {
      const K = AK.plot(A, x0, y0);
      const { P, poly, seg, shade } = K;
      const pt = (p) => `${n1(p[0])},${n1(p[1])}`;
      const path = (pts, close = true) => `M${pts.map(pt).join('L')}${close ? 'Z' : ''}`;
      const out = [];

      // ---------- ziemia: cienie stoi, ślady na piasku, skamma, balbis, krawężnik ----------
      {
        let g = K.sh(0, 0, 7, 1.12, 52, 0.16) + K.sh(0, 1.12, 1.12, 4.88, ZB, 0.2);
        // cień pod dachem na posadzce stoi (dach osłania podłogę i dół ściany)
        g += poly([P(0.2, 0.2, Z0), P(7, 0.2, Z0), P(7, 1.0, Z0), P(1.0, 1.0, Z0), P(1.0, 6, Z0), P(0.2, 6, Z0)], 'rgba(40,28,12,.1)');
        // wydeptany piasek pod bokserami i przed workami
        for (const [x, y] of [[2.34, 3.03], [4.53, 2.66], [1.875, 4.69], [4.86, 5.14]]) g += K.ell(P(x, y), 17, 7, 'rgba(150,118,70,.17)');
        for (const [x, y] of BAGS) g += K.ell(P(x, y), 9, 3.6, 'rgba(120,92,52,.16)');
        // skamma: skopany, spulchniony piasek do skoków (ciemniejszy, grudki), z progiem odbicia z kamienia (bater)
        const sk = [P(3.05, 3.42), P(4.3, 3.42), P(4.3, 4.55), P(3.05, 4.55)];
        g += poly(sk, 'rgba(126,92,52,.24)') + poly([P(3.12, 3.5), P(4.22, 3.5), P(4.22, 4.47), P(3.12, 4.47)], 'rgba(96,66,32,.14)');
        let clods = '';
        for (let i = 0; i < 26; i++) {
          const u = 3.15 + AK.hash(i, 1.3) * 1.05;
          const v = 3.5 + AK.hash(i, 7.1) * 0.95;
          const q = P(u, v);
          clods += `M${n1(q[0] - 1.1)},${n1(q[1])}q1.1,-1 2.2,0`;
        }
        g += `<path d="${clods}" fill="none" stroke="rgba(86,58,28,.4)" stroke-width=".7" stroke-linecap="round"/>`;
        g += poly([P(3.05, 3.42), P(4.3, 3.42), P(4.3, 3.42, 1.2), P(3.05, 3.42, 1.2)], 'rgba(90,64,30,.25)');
        g += K.box(3.1, 3.2, 1.15, 0.16, 1.4, '#cfc8b4');
        g += seg(P(3.14, 3.28, 1.4), P(4.21, 3.28, 1.4), 'rgba(90,72,46,.45)', 0.6);
        // kilof (dikella) przy skammie i para hantli (haltery) przy progu
        {
          const a = P(4.45, 3.62, 0.8);
          const b = P(4.62, 4.32, 0.8);
          g += K.ell([(a[0] + b[0]) / 2 - 2, (a[1] + b[1]) / 2 + 1], 9, 2.2, 'rgba(40,28,12,.2)');
          g += seg(a, b, '#7a5532', 1.4);
          g += `<path d="M${n1(a[0] - 3.4)},${n1(a[1] - 1.6)} Q${n1(a[0])},${n1(a[1] - 3)} ${n1(a[0] + 3.6)},${n1(a[1] - 0.4)} L${n1(a[0] + 3.2)},${n1(a[1] + 0.6)} Q${n1(a[0])},${n1(a[1] - 1.4)} ${n1(a[0] - 3.2)},${n1(a[1] - 0.4)} Z" fill="${C.iron}" stroke="#3b3d42" stroke-width=".4"/>`;
        }
        for (const [x, y] of [[2.9, 3.18], [3.0, 3.3]]) {
          const q = P(x, y, 0.6);
          g += K.ell([q[0] - 1, q[1] + 1.2], 4.4, 1.4, 'rgba(40,28,12,.18)');
          g += `<path d="M${n1(q[0] - 4)},${n1(q[1] - 0.4)} Q${n1(q[0] - 3.4)},${n1(q[1] - 3.2)} ${n1(q[0] - 1.2)},${n1(q[1] - 2.4)} L${n1(q[0] + 1.2)},${n1(q[1] - 1.6)} Q${n1(q[0] + 3.8)},${n1(q[1] - 1.6)} ${n1(q[0] + 4)},${n1(q[1] + 0.6)} Q${n1(q[0] + 2)},${n1(q[1] + 1.4)} ${n1(q[0] - 0.2)},${n1(q[1] + 0.4)} Q${n1(q[0] - 2.6)},${n1(q[1] + 1.2)} ${n1(q[0] - 4)},${n1(q[1] - 0.4)} Z" fill="#8a8173" stroke="#5e574c" stroke-width=".45"/>`;
          g += `<path d="M${n1(q[0] - 1)},${n1(q[1] - 1.9)} Q${n1(q[0])},${n1(q[1] - 2.8)} ${n1(q[0] + 1)},${n1(q[1] - 1.5)}" fill="none" stroke="#b6ad9c" stroke-width=".5"/>`;
        }
        // balbis: linia startu z kamiennych płyt z dwoma rowkami na palce
        g += poly([P(6.32, 2.2), P(6.58, 2.2), P(6.58, 5.42), P(6.32, 5.42)], '#cbc6b6') + poly([P(6.32, 2.2), P(6.58, 2.2), P(6.58, 5.42), P(6.32, 5.42)], 'rgba(255,255,255,.12)');
        g += seg(P(6.39, 2.26), P(6.39, 5.38), 'rgba(90,80,62,.5)', 0.6) + seg(P(6.5, 2.26), P(6.5, 5.38), 'rgba(90,80,62,.5)', 0.6);
        for (let y = 2.62; y < 5.4; y += 0.42) g += seg(P(6.32, y), P(6.58, y), 'rgba(90,80,62,.4)', 0.55);
        g += seg(P(6.58, 2.2), P(6.58, 5.42), 'rgba(255,252,240,.45)', 0.6);
        // dysk na piasku
        {
          const dq = P(5.72, 5.62, 0.6);
          g += K.ell([dq[0] - 1.6, dq[1] + 0.8], 5, 1.8, 'rgba(40,28,12,.22)') + K.ell(dq, 4.4, 2.1, 'url(#at-kit-brz)', ' stroke="#6b4a1c" stroke-width=".55"') + K.ell([dq[0] + 0.4, dq[1] - 0.3], 1.5, 0.7, 'rgba(255,236,190,.55)');
        }
        // niski krawężnik wzdłuż otwartych krawędzi areny (w warstwie ziemi, żeby nie przecinał nóg przechodniów)
        g += K.box(1.12, 5.9, 5.88, 0.1, 4, '#c3bfb2') + K.box(6.9, 1.12, 0.1, 4.78, 4, '#c3bfb2');
        out.push(K.ground(g));
      }

      // ---------- stoje: stylobat, ściany z przedmiotami, brama, kolumny, belkowanie, dachy ----------
      {
        const hymL = shade(C.hym, 0.06);
        let s = '';
        // stopnie i stylobat (narożnik należy do lewej stoi; tylna zaczyna się za nim)
        s += K.box(0, 0, 1.12, 6, 3.5, C.hym) + K.box(1.12, 0, 5.88, 1.12, 3.5, C.hym);
        s += K.box(0, 0, 1.0, 5.92, 3.5, hymL, 3.5) + K.box(1.0, 0, 5.92, 1.0, 3.5, hymL, 3.5);
        s += AK.slabs(K, 0.2, 0.2, 0.8, 5.72, { z: Z0, size: 0.4, joints: true, along: 'y' }) + AK.slabs(K, 1.0, 0.2, 5.92, 0.8, { z: Z0, size: 0.4, joints: true, along: 'x' });
        {
          // spoiny ciosów na podstopnicach i jasne noski stopni
          let jn = '';
          let nose = '';
          const ln = (a, b) => `M${pt(a)}L${pt(b)}`;
          for (const [z, xo, yo, xe, ye] of [[0, 1.12, 1.12, 7, 6], [3.5, 1.0, 1.0, 6.92, 5.92]]) {
            for (let t = 1.45 + z * 0.06; t < xe - 0.1; t += 0.46) jn += ln(P(t, yo, z), P(t, yo, z + 3.5));
            for (let t = 1.3 + z * 0.05; t < ye - 0.1; t += 0.46) jn += ln(P(xo, t, z), P(xo, t, z + 3.5));
            nose += ln(P(xo, ye, z + 3.5), P(xo, yo, z + 3.5)) + ln(P(xo, yo, z + 3.5), P(xe, yo, z + 3.5));
          }
          s += `<path d="${jn}" fill="none" stroke="rgba(60,48,32,.3)" stroke-width=".6"/><path d="${nose}" fill="none" stroke="rgba(255,252,240,.42)" stroke-width=".6"/>`;
        }
        // tylne ściany z cegły pod tynkiem: kamienny cokół, czerwony pas, biały tynk (widać je do ok. 43 px)
        const WH = ZB - 2 - Z0;
        const wo = { z: Z0, socle: 11, dh: 7, top: false };
        s += AK.wall(K, 0.2, 0, 6.8, 0.2, WH, 'mudbrick', { ...wo, seed: 11 });
        s += AK.wall(K, 0, 0, 0.2, GATE[0], WH, 'mudbrick', { ...wo, seed: 23 });
        s += AK.wall(K, 0, GATE[1], 0.2, 6 - GATE[1], WH, 'mudbrick', { ...wo, seed: 37 });
        // brama: próg, nadproże z belki, nad nim tynk; skrzydła drzwi otwarte płasko na ścianę
        {
          const [ga, gb] = GATE;
          s += K.box(0, ga, 0.2, gb - ga, 1.2, shade(C.hym, -0.04), Z0);
          s += K.box(0, ga, 0.2, gb - ga, WH - 46, C.plaster, Z0 + 46) + K.poly(K.fR(0.2, ga, gb, Z0 + 46, Z0 + WH), 'url(#plasterR)');
          s += K.box(-0.01, ga - 0.02, 0.23, gb - ga + 0.04, 3.4, C.woodD, Z0 + 43);
          s += seg(P(0.215, gb + 0.02, Z0 + 46.2), P(0.215, ga - 0.02, Z0 + 46.2), 'rgba(255,230,190,.3)', 0.6);
          for (const [a, b] of [[ga - 0.42, ga - 0.02], [gb + 0.02, gb + 0.42]]) {
            const W = (b - a) * AK.U;
            let lf = `<rect x="0" y="-41" width="${n1(W)}" height="41" fill="#7a4e28"/>`;
            for (const f of [0.08, 0.44, 0.7]) lf += `<rect x="${n1(W * 0.16)}" y="${n1(-41 * (1 - f))}" width="${n1(W * 0.68)}" height="${n1(41 * 0.2)}" fill="none" stroke="rgba(40,22,8,.5)" stroke-width=".5"/>`;
            lf += `<path d="M${n1(W - 0.6)},-41V0" stroke="rgba(255,226,180,.3)" stroke-width=".7"/><path d="M0.6,-41V0" stroke="rgba(30,16,6,.45)" stroke-width=".8"/>`;
            s += K.onR(0.205, b, Z0 + 1, lf);
          }
        }
        // przedmioty na kołkach między kolumnami: strigile, gąbki, aryballosy, wieńce, ręcznik (bez broni)
        {
          const peg = '<circle r=".9" fill="#5a3b1c"/><circle cx=".3" cy="-.3" r=".35" fill="#8a6038"/>';
          const strigil = (dx) => `<g transform="translate(${dx},0)"><path d="M0,0.6 V4.6 Q0,9.4 -3.2,9.8 Q-5.2,9.9 -5.8,8.6" fill="none" stroke="#a87e3e" stroke-width="1.15" stroke-linecap="round"/><path d="M0.35,1 V4.6 Q0.3,8.6 -2.6,9.2" fill="none" stroke="rgba(255,226,160,.45)" stroke-width=".4"/></g>`;
          const ary = (dx) => `<g transform="translate(${dx},0)"><path d="M0,0.4 L0,3.2" stroke="#6b4a2e" stroke-width=".5"/><circle cx="0" cy="5.6" r="2.4" fill="#b9673a" stroke="#6e3a1c" stroke-width=".35"/><rect x="-0.7" y="2.6" width="1.4" height="1.1" fill="#9a5430"/><ellipse cx="0" cy="2.6" rx="1.2" ry=".45" fill="#2e1a0c"/><path d="M-1.6,5 Q0,4.2 1.6,5" fill="none" stroke="#1e1712" stroke-width=".55"/><circle cx=".8" cy="4.8" r=".6" fill="rgba(255,240,214,.35)"/></g>`;
          const sponge = (dx) => `<g transform="translate(${dx},0)"><path d="M-2.4,2 Q-3,4.6 -1.6,6.2 Q0.4,7.4 2.2,5.8 Q3.2,3.6 2,1.8 Q0,0.8 -2.4,2 Z" fill="#c9a85a" stroke="#8f7232" stroke-width=".35"/><g fill="#8f7232"><circle cx="-0.8" cy="3.4" r=".45"/><circle cx="0.9" cy="4.6" r=".4"/><circle cx="-0.2" cy="5.4" r=".35"/><circle cx="1.4" cy="2.8" r=".3"/></g></g>`;
          const wreath = (dx) => `<g transform="translate(${dx},0)"><ellipse cx="0" cy="4.6" rx="3.6" ry="3.8" fill="none" stroke="#56703f" stroke-width="1.5"/><ellipse cx="0" cy="4.6" rx="3.6" ry="3.8" fill="none" stroke="#7d9a5a" stroke-width=".6" stroke-dasharray="1 1.2"/><path d="M-0.6,8.2 L-1.4,11.6 M0.6,8.2 L1.2,11.4" stroke="#9b3a26" stroke-width=".7"/></g>`;
          const towel = (dx) => `<g transform="translate(${dx},0)"><path d="M-3,0.6 L3,0.6 L3.4,9.6 Q0,10.6 -3.4,9.8 Z" fill="#e8dfcb" stroke="#b5aa92" stroke-width=".35"/><path d="M-3.2,8.4 L3.3,8.2" stroke="#8a6a3a" stroke-width=".55"/><path d="M-1,1 L-1.2,9.6 M1.2,1 L1.4,9.8" stroke="rgba(120,104,80,.35)" stroke-width=".4"/></g>`;
          const sets = [
            [strigil(-1.4) + ary(3.2)], [wreath(0)], [sponge(-1.8) + strigil(3)], [towel(0)], [ary(-2.6) + strigil(2.2)], [wreath(0.4)], [sponge(0) + ary(4.6)],
          ];
          // tylna ściana (lico y = 0.2): środki przęseł widziane między kolumnami (ściana leży 0.62 pola za kolumnami)
          const backBays = [1.105, 1.905, 2.705, 3.505, 4.305, 5.105, 5.85];
          backBays.forEach((x, i) => {
            const z = 40 - (i % 3) * 1.5;
            s += K.onL(0.2, x, z, `<g transform="translate(0,0)">${peg}${sets[i % sets.length][0]}</g>`);
          });
          // lewa ściana (lico x = 0.2)
          const leftBays = [[0.55, 1], [1.305, 4], [2.07, 2], [4.86, 6], [5.62, 3]];
          for (const [y, k] of leftBays) s += K.onR(0.2, y, 39.5, `${peg}${sets[k][0]}`);
        }
        // Dwa kawałki głębi: (A) lewa stoja, narożnik, ściany i kolumny tylnej stoi do x 2.4 — przed stojakiem
        // (1.85, 1.45), który stoi przed tymi kolumnami; (B) reszta tylnej stoi z belkowaniem i dachem — na głębokości
        // Antyku, żeby rzeczy z działki Mennicy za stoją nie wychodziły na jej dach.
        const XS = 2.4;
        const cols = [[0.82, 0.82], ...COL_BACK.map((x) => [x, 0.82]), ...COL_LEFT.map((y) => [0.82, y])].sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
        for (const [cx, cy] of cols) if (cy > 0.9 || cx < XS) s += AK.doric(K, cx, cy, Z0, COLH);
        let sB = '';
        for (const [cx, cy] of cols) if (cy < 0.9 && cx >= XS) sB += AK.doric(K, cx, cy, Z0, COLH);
        // ściany zamykające końce stoi (anty pod belkowaniem) i ściany szczytowe nad belkowaniem (pod połacią)
        sB += AK.wall(K, 6.82, 0.2, 0.18, 0.82, ZE - Z0, 'ashlar', { z: Z0, ortho: false, plaster: true, base: 2.5, top: false, seed: 5 });
        s += AK.wall(K, 0.2, 5.82, 0.82, 0.18, ZE - Z0, 'ashlar', { z: Z0, ortho: false, plaster: true, base: 2.5, top: false, seed: 9 });
        const endB = [P(7, 0.2, ZE), P(7, 0.55, ZE), P(7, 0.55, ZR), P(7, 1.0, ZR), P(7, 1.0, zBack(1.0)), P(7, 0.2, zBack(0.2) - 0.6)];
        const endL = [P(0.2, 6, ZE), P(0.55, 6, ZE), P(0.55, 6, ZR), P(1.0, 6, ZR), P(1.0, 6, zBack(1.0)), P(0.2, 6, zBack(0.2) - 0.6)];
        sB += poly(endB, shade(C.plaster, -0.12)) + poly(endB, 'url(#plasterR)');
        s += poly(endL, shade(C.plaster, -0.25)) + poly(endL, 'url(#plasterL)');
        // belkowanie doryckie z tryglifami (najpierw lewa stoja z narożnikiem, potem tylna — jej wierzch zakrywa styk)
        const cd = AK.capDepth('doric', COLH / 11);
        const trigL = [0.725, ...COL_LEFT, 6.325];
        const trigB = [0.525, ...COL_BACK, 6.925];
        s += AK.entablature(K, { x0: 0.55, y0: 0.55, x1: 0.82 + cd, y1: 6 }, ZE, 'doric', { cols: { y: trigL }, colH: COLH, h: EH });
        sB += AK.entablature(K, { x0: 0.55, y0: 0.55, x1: 7, y1: 0.82 + cd }, ZE, 'doric', { cols: { x: trigB }, colH: COLH, h: EH, cut: { x: [0.82 + cd, 7] } });
        // dachy pulpitowe z dachówki korynckiej, spotykają się w koszu na przekątnej narożnika
        {
          const T = C.tile;
          const hiC = 'rgba(255,205,170,.2)';
          const loC = 'rgba(60,16,4,.3)';
          const roofB = [P(-0.06, -0.06, ZB), P(7.06, -0.06, ZB), P(7.06, 1.14, ZR), P(1.14, 1.14, ZR)];
          const roofL = [P(-0.06, -0.06, ZB), P(-0.06, 6.06, ZB), P(1.14, 6.06, ZR), P(1.14, 1.14, ZR)];
          s += poly(roofL, shade(T, -0.06)) + poly(roofL, 'url(#at-kit-tileR)') + poly(roofL, 'url(#at-kit-roof)');
          sB += poly(roofB, shade(T, -0.1)) + poly(roofB, 'url(#at-kit-tileL)') + poly(roofB, 'url(#at-kit-roof)');
          // rzędy kalypterów od tylnej krawędzi do okapu (w narożniku do kosza)
          for (let t = 0.04; t < 7.02; t += 0.17) {
            const e = Math.min(1.14, t);
            if (e < 0.02) continue;
            const e2 = Math.min(1.14, t + 0.035);
            sB += seg(P(t, -0.06, ZB), P(t, e, zBack(e)), hiC, 1.3) + seg(P(t + 0.035, -0.06, ZB), P(t + 0.035, e2, zBack(e2)), loC, 0.7);
          }
          for (let t = 0.12; t < 6.04; t += 0.17) {
            if (t > PED[0] - 0.04 && t < PED[1] + 0.04) continue;
            const e = Math.min(1.14, t);
            s += seg(P(-0.06, t, ZB), P(e, t, zBack(e)), hiC, 1.2) + seg(P(-0.06, t + 0.035, ZB), P(e, t + 0.035, zBack(e)), loC, 0.6);
          }
          // krawędzie i czoła płyt dachu, kosz w narożniku
          s += seg(P(-0.06, -0.06, ZB + 0.6), P(-0.06, 6.06, ZB + 0.6), shade(T, -0.3), 2) + seg(P(1.14, 1.14, ZR), P(1.14, 6.06, ZR), shade(T, -0.3), 1);
          s += poly([P(-0.06, 6.06, ZB), P(1.14, 6.06, ZR), P(1.14, 6.06, ZR - 2.6), P(-0.06, 6.06, ZB - 2.6)], shade(T, -0.34));
          sB += seg(P(-0.06, -0.06, ZB), P(1.14, 1.14, ZR), shade(T, -0.42), 1.5);
          sB += seg(P(-0.06, -0.06, ZB + 0.6), P(7.06, -0.06, ZB + 0.6), shade(T, -0.3), 2) + seg(P(1.14, 1.14, ZR), P(7.06, 1.14, ZR), shade(T, -0.34), 1);
          sB += poly([P(7.06, -0.06, ZB), P(7.06, 1.14, ZR), P(7.06, 1.14, ZR - 2.6), P(7.06, -0.06, ZB - 2.6)], shade(T, -0.2));
          // antefiksy z palmetą wzdłuż okapów, akroterion z palmetą na narożu tylnej stoi
          for (let t = 1.32; t < 6.02; t += 0.34) if (t < PED[0] - 0.1 || t > PED[1] + 0.1) s += AK.antefix(K, P(1.14, t, ZR), 1, true);
          for (let t = 1.24; t < 7.02; t += 0.34) sB += AK.antefix(K, P(t, 1.14, ZR), 1, false);
          sB += AK.antefix(K, P(1.14, 1.14, ZR), 1, true);
          sB += AK.palmette(K, P(7.06, -0.06, ZB + 1), 0.8);
          // brama: mały dach dwuspadowy wcięty w połać, z frontonem nad przęsłem między kolumnami bramy
          {
            const [a, b] = PED;
            const m = (a + b) / 2;
            const xm = 1.14 - (PED_H / RISE) * RD; // tu kalenica daszku chowa się w połaci
            const R1 = P(1.14, m, ZR + PED_H);
            const R0 = P(xm, m, ZR + PED_H);
            for (const [e, c] of [[a, shade(T, 0.1)], [b, shade(T, -0.26)]]) {
              const tri = [P(1.14, e, ZR), R1, R0];
              s += poly(tri, c) + poly(tri, 'url(#at-kit-tileL)') + poly(tri, 'url(#at-kit-roof)');
            }
            // kalyptery daszku: od kalenicy w dół połaci do kosza, w którym daszek wchodzi w połać stoi
            for (let t = xm + 0.13; t < 1.13; t += 0.13) {
              const hw = (0.5 * (t - xm)) / (1.14 - xm);
              const zv = ZR + PED_H - (PED_H * hw) / 0.5;
              s += seg(P(t, m, ZR + PED_H), P(t, m - hw, zv), hiC, 1.1) + seg(P(t, m, ZR + PED_H), P(t, m + hw, zv), hiC, 1.1);
            }
            s += seg(R0, R1, shade(T, -0.3), 2.2) + seg(P(1.14, a, ZR), R0, shade(T, -0.42), 0.9) + seg(P(1.14, b, ZR), R0, shade(T, -0.42), 0.9);
            s += AK.pediment(K, 'x', { x0: xm, y0: a + 0.06, x1: 1.08, y1: b - 0.06 }, ZR, { rh: PED_H, fig: 'none', akro: 0.55 });
          }
        }
        out.push(K.piece(0.5, 0.5, s));
        out.push(K.piece(4.0, 0.5, sB));
      }

      // ---------- stojaki: oszczepy z pętlą (ankyle), dyski, haltery ----------
      const rack = (x, y) => {
        const a = [x - 0.42, y];
        const b = [x + 0.42, y];
        let s = K.ell(P(x - 0.1, y + 0.06), 20, 5, 'rgba(40,28,12,.22)');
        for (const [px, py] of [a, b]) s += K.box(px - 0.03, py - 0.03, 0.06, 0.06, 22, C.woodD);
        s += seg(P(a[0], a[1], 20), P(b[0], b[1], 20), '#7a5230', 2) + seg(P(a[0], a[1], 7), P(b[0], b[1], 7), '#7a5230', 1.8);
        // oszczepy oparte o górną belkę: smukłe drzewca, rzemienna pętla w środku ciężkości, mały grot
        for (let i = 0; i < 5; i++) {
          const f = 0.12 + i * 0.19;
          const bx = a[0] + (b[0] - a[0]) * f;
          const foot = P(bx + 0.02, y + 0.1);
          const tip = P(bx - 0.03, y - 0.08, 54 - (i % 2) * 3);
          s += seg(foot, tip, i % 2 ? '#9a7448' : '#8a6640', 1.05);
          const mt = [foot[0] + (tip[0] - foot[0]) * 0.42, foot[1] + (tip[1] - foot[1]) * 0.42];
          s += `<path d="M${n1(mt[0] - 0.6)},${n1(mt[1] - 1.4)} q-2.4,1.2 -1,3.2 q1.2,.6 1.6,-1.4" fill="none" stroke="#5a3a1e" stroke-width=".55"/>`;
          s += poly([[tip[0], tip[1] - 3.2], [tip[0] + 0.9, tip[1] + 0.4], [tip[0] - 0.9, tip[1] + 0.4]], '#b08a4a');
        }
        // haltery na dolnej belce (dwa ciężarki z kamienia z uchwytem)
        for (const f of [0.32, 0.5]) {
          const q = P(a[0] + (b[0] - a[0]) * f, y + 0.02, 7.6);
          s += `<path d="M${n1(q[0] - 3.2)},${n1(q[1] + 0.2)} Q${n1(q[0] - 2.8)},${n1(q[1] - 2.6)} ${n1(q[0] - 0.8)},${n1(q[1] - 2)} L${n1(q[0] + 1)},${n1(q[1] - 1.4)} Q${n1(q[0] + 3)},${n1(q[1] - 1.4)} ${n1(q[0] + 3.2)},${n1(q[1] + 0.6)} Q${n1(q[0] + 1.4)},${n1(q[1] + 1.4)} ${n1(q[0])},${n1(q[1] + 0.6)} Q${n1(q[0] - 2)},${n1(q[1] + 1.4)} ${n1(q[0] - 3.2)},${n1(q[1] + 0.2)} Z" fill="#8a8173" stroke="#5e574c" stroke-width=".4"/>`;
        }
        // dyski z brązu i kamienia oparte o stojak od przodu
        for (const [f, c] of [[0.66, 'url(#at-kit-brz)'], [0.84, '#a9a293']]) {
          const q = P(a[0] + (b[0] - a[0]) * f, y + 0.13, 5.4);
          s += K.ell([q[0] - 1.6, q[1] + 5], 5, 1.6, 'rgba(40,28,12,.2)');
          s += `<ellipse cx="${n1(q[0])}" cy="${n1(q[1])}" rx="4.6" ry="5.2" fill="${c}" stroke="${c === '#a9a293' ? '#6e695e' : '#6b4a1c'}" stroke-width=".6" transform="rotate(-8 ${n1(q[0])} ${n1(q[1])})"/>`;
          s += `<ellipse cx="${n1(q[0] + 0.6)}" cy="${n1(q[1] - 0.8)}" rx="1.8" ry="2.2" fill="none" stroke="rgba(255,240,206,.45)" stroke-width=".5"/>`;
        }
        return s;
      };
      out.push(K.piece(5.25, 1.45, rack(5.25, 1.45)));
      out.push(K.piece(1.85, 1.45, rack(1.85, 1.45)));

      // ---------- ława z marmuru pod tylną stoją: ręcznik, strigil i aryballos ----------
      {
        let s = AK.bench(K, 3.35, 1.27, 1.05, { axis: 'x', dep: 0.3, h: 10 });
        const zt = 10;
        s += poly(K.topQ(3.52, 1.31, 3.86, 1.55, zt + 0.2), '#ece3cf') + poly(K.fL(1.55, 3.52, 3.86, zt - 3, zt + 0.2), '#d6ccb4') + seg(P(3.52, 1.55, zt - 1.8), P(3.86, 1.55, zt - 1.8), '#8a6a3a', 0.6);
        const sg = P(4.1, 1.42, zt + 0.4);
        s += `<path d="M${n1(sg[0] - 4)},${n1(sg[1] + 0.6)} L${n1(sg[0] + 0.4)},${n1(sg[1] - 1)} Q${n1(sg[0] + 4)},${n1(sg[1] - 2.4)} ${n1(sg[0] + 5)},${n1(sg[1] - 0.4)}" fill="none" stroke="#a87e3e" stroke-width="1.2" stroke-linecap="round"/>`;
        {
          // aryballos z oliwą: kulisty flakonik z płaskim wylewem, na rzemieniu
          const q = P(4.2, 1.48, zt);
          s += K.ell([q[0] - 1.2, q[1] + 0.2], 3, 1, 'rgba(40,28,12,.25)');
          s += `<circle cx="${n1(q[0])}" cy="${n1(q[1] - 2.6)}" r="2.6" fill="#b9673a" stroke="#6e3a1c" stroke-width=".35"/><path d="M${n1(q[0] - 1.6)},${n1(q[1] - 3.2)} Q${n1(q[0])},${n1(q[1] - 4)} ${n1(q[0] + 1.6)},${n1(q[1] - 3.2)}" fill="none" stroke="#1e1712" stroke-width=".55"/>`;
          s += `<rect x="${n1(q[0] - 0.7)}" y="${n1(q[1] - 6.2)}" width="1.4" height="1.4" fill="#9a5430"/><ellipse cx="${n1(q[0])}" cy="${n1(q[1] - 6.2)}" rx="1.4" ry=".5" fill="#2e1a0c" stroke="#9a5430" stroke-width=".3"/><circle cx="${n1(q[0] + 0.9)}" cy="${n1(q[1] - 3.4)}" r=".7" fill="rgba(255,240,214,.35)"/>`;
          s += `<path d="M${n1(q[0] + 0.8)},${n1(q[1] - 5.6)} q2.4,.4 2.6,2.6 q-.2,1.6 -1.4,2.2" fill="none" stroke="#6b4a2e" stroke-width=".45"/>`;
        }
        // sandały pod ławą
        for (const [x, y] of [[3.7, 1.66], [3.82, 1.7]]) {
          const q = P(x, y, 0.3);
          s += `<path d="M${n1(q[0] - 3)},${n1(q[1])} Q${n1(q[0] - 3.2)},${n1(q[1] - 1.4)} ${n1(q[0] - 1)},${n1(q[1] - 1.2)} L${n1(q[0] + 2.6)},${n1(q[1] - 0.6)} Q${n1(q[0] + 3.4)},${n1(q[1] + 0.4)} ${n1(q[0] + 2.2)},${n1(q[1] + 0.8)} Z" fill="#6b4a2e" stroke="#3f2a18" stroke-width=".35"/>`;
        }
        out.push(K.piece(3.85, 1.4, s));
      }

      // ---------- louter (misa do mycia) z dzbanem przy bramie ----------
      {
        let s = AK.louter(K, 1.62, 5.46, { h: 26, r: 10 });
        s += AK.amphora(K, 1.98, 5.8, 0.95, 'hydria');
        out.push(K.piece(1.62, 5.5, s));
      }

      // ---------- herma Hermesa z lwią skórą Heraklesa (patroni palestry) i rozwidlony kij paidotriby ----------
      {
        const [hx, hy] = [1.12, 4.95];
        let s = AK.herm(K, hx, hy, 'hermes', { h: 34, wreath: true });
        // lwia skóra przewieszona przez czop ramienia od strony areny: łeb u góry, łapy zwisają
        const t = P(hx + 0.12, hy + 0.03, 27.6);
        s += `<path d="M${n1(t[0] - 1.6)},${n1(t[1] - 1.4)} Q${n1(t[0] + 1.8)},${n1(t[1] - 2.6)} ${n1(t[0] + 3)},${n1(t[1] + 0.2)} L${n1(t[0] + 3.6)},${n1(t[1] + 9)} Q${n1(t[0] + 2.4)},${n1(t[1] + 13)} ${n1(t[0] + 1.6)},${n1(t[1] + 16.4)} L${n1(t[0] + 0.6)},${n1(t[1] + 13.6)} Q${n1(t[0] - 0.4)},${n1(t[1] + 15.8)} ${n1(t[0] - 1.4)},${n1(t[1] + 17)} L${n1(t[0] - 1.6)},${n1(t[1] + 12.4)} Q${n1(t[0] - 2.6)},${n1(t[1] + 6)} ${n1(t[0] - 1.6)},${n1(t[1] - 1.4)} Z" fill="${LION}" stroke="#7a5a30" stroke-width=".45"/>`;
        s += `<path d="M${n1(t[0] - 1.6)},${n1(t[1] - 1.4)} Q${n1(t[0] - 2.6)},${n1(t[1] + 6)} ${n1(t[0] - 1.6)},${n1(t[1] + 12.4)} L${n1(t[0] - 0.4)},${n1(t[1] + 12)} Q${n1(t[0] - 1.2)},${n1(t[1] + 5)} ${n1(t[0] - 0.4)},${n1(t[1] - 1)} Z" fill="rgba(60,36,12,.3)"/>`;
        s += `<path d="M${n1(t[0] - 0.8)},${n1(t[1] + 1.6)} Q${n1(t[0] + 0.6)},${n1(t[1] + 6)} ${n1(t[0] + 0.2)},${n1(t[1] + 11)} M${n1(t[0] + 2.2)},${n1(t[1] + 2)} Q${n1(t[0] + 2.8)},${n1(t[1] + 6.4)} ${n1(t[0] + 2.4)},${n1(t[1] + 10)}" fill="none" stroke="rgba(110,76,36,.55)" stroke-width=".5"/>`;
        // grzywa i łeb lwa przewieszone przez czop, łapy z pazurami u dołu
        s += `<path d="M${n1(t[0] - 2)},${n1(t[1] - 0.6)} Q${n1(t[0] - 0.4)},${n1(t[1] - 3.6)} ${n1(t[0] + 3.2)},${n1(t[1] - 0.6)} Q${n1(t[0] + 3.6)},${n1(t[1] + 1.4)} ${n1(t[0] + 2.8)},${n1(t[1] + 2.6)} Q${n1(t[0] + 0.6)},${n1(t[1] + 0.6)} ${n1(t[0] - 2)},${n1(t[1] + 1.4)} Z" fill="#7a5226" stroke="#4e3216" stroke-width=".4"/>`;
        s += `<path d="M${n1(t[0] + 2.6)},${n1(t[1] + 0.8)} q1.4,.2 1.6,1.6 q-.6,.8 -1.6,.4 Z" fill="#b48a50" stroke="#4e3216" stroke-width=".3"/>`;
        for (const [dx, dy] of [[1.6, 16], [-1.4, 16.6]]) s += `<path d="M${n1(t[0] + dx - 1)},${n1(t[1] + dy - 1.6)} q1,-.6 2,0 l.1,1.6 q-1,.6 -2.2,0 Z" fill="#a47c44"/><path d="M${n1(t[0] + dx - 0.9)},${n1(t[1] + dy)} l.3,.9 M${n1(t[0] + dx)},${n1(t[1] + dy + 0.1)} l.1,1 M${n1(t[0] + dx + 0.9)},${n1(t[1] + dy)} l-.1,.9" fill="none" stroke="#3a2610" stroke-width=".4"/>`;
        // kij oparty o hermę: długi, z rozwidleniem u góry
        const f0 = P(hx + 0.2, hy + 0.2);
        const f1 = P(hx + 0.07, hy + 0.04, 31);
        s += seg(f0, f1, '#6e4b2a', 1.1) + seg(f1, [f1[0] - 1.6, f1[1] - 3.6], '#6e4b2a', 0.9) + seg(f1, [f1[0] + 1.4, f1[1] - 3.8], '#6e4b2a', 0.9);
        out.push(K.piece(hx, hy, s));
      }

      // ---------- brązowy dyskobol na cokole w prawym tylnym rogu ----------
      {
        const [sx, sy] = [6.35, 1.62];
        let s = K.sh(sx - 0.34, sy - 0.34, 0.68, 0.68, 70, 0.14);
        s += K.box(sx - 0.34, sy - 0.34, 0.68, 0.68, 4.5, C.hym);
        s += K.box(sx - 0.27, sy - 0.27, 0.54, 0.54, 13, C.marble, 4.5);
        s += K.poly(K.fR(sx + 0.27, sy - 0.27, sy + 0.27, 4.5, 17.5), 'url(#litR)');
        // napis na cokole jako kreskowanie (bez liter)
        let h = '';
        for (const [v, a, b] of [[-11, 3, 15], [-8.6, 3, 13], [-6.2, 4.5, 14]]) h += `M${a},${v}H${b}`;
        s += K.onL(sy + 0.27, sx - 0.27, 4.5, `<path d="${h}" stroke="rgba(70,56,36,.5)" stroke-width=".6"/>`);
        s += K.box(sx - 0.31, sy - 0.31, 0.62, 0.62, 2.6, C.marbleL, 17.5);
        const top = P(sx + 0.02, sy - 0.02, 20.1);
        // malowany dyskobol (AT_IMG['sta-disc'], twarzą w lewo jak wektor; dysk ok. 58 px nad cokołem), wektor to zapas
        const dimg = window.AT_IMG?.['sta-disc'];
        if (dimg) {
          const H = 57;
          const W = (H * dimg[0]) / dimg[1];
          s += `<ellipse cx="${n1(top[0] - 1)}" cy="${n1(top[1] + 0.3)}" rx="11" ry="2" fill="rgba(18,12,6,.3)"/>`
            + `<image href="${dimg[2]}" x="${n1(top[0] + 1 - W / 2)}" y="${n1(top[1] + 0.8 - H)}" width="${n1(W)}" height="${H}" preserveAspectRatio="none"/>`;
        } else s += K.at(top, `<g transform="scale(1.95)">${discobolus()}</g>`);
        out.push(K.piece(sx, sy, s));
      }

      // ---------- korykosy na szubienicach z jednym słupem za workiem ----------
      BAGS.forEach(([bx, by], i) => {
        const px = bx - 0.06;
        const py = by - 0.3;
        const ZH = 44; // punkt zawieszenia liny
        let s = i ? '' : BAG_DEF; // definicje raz (silnik zbiera je ze wszystkich kawałków przed wypiekiem)
        s += K.ell(P(px - 0.06, py + 0.08), 4, 1.6, 'rgba(40,28,12,.22)') + K.ell(P(bx - 0.08, by + 0.06), 6.5, 2.4, 'rgba(40,28,12,.2)');
        s += K.box(px - 0.06, py - 0.06, 0.12, 0.12, 2.6, '#a7a497');
        const q0 = P(px, py, 2.6);
        const q1 = P(px, py, 48);
        s += `<rect x="${n1(q0[0] - 1.4)}" y="${n1(q1[1])}" width="2.8" height="${n1(q0[1] - q1[1])}" fill="url(#at-drl-post)"/>`;
        s += `<path d="M${n1(q0[0] - 0.3)},${n1(q1[1] + 3)}V${n1(q0[1] - 2)}" stroke="rgba(30,16,6,.3)" stroke-width=".45"/>`;
        // ramię z zastrzałem nad worek
        const A0 = P(px, py, 46.2);
        const A1 = P(bx + 0.02, by + 0.07, 45.4);
        s += seg(A0, A1, '#6e4626', 2.2) + seg([A0[0], A0[1] - 0.8], [A1[0], A1[1] - 0.8], 'rgba(255,214,160,.25)', 0.6);
        const br = [A0[0] + (A1[0] - A0[0]) * 0.55, A0[1] + (A1[1] - A0[1]) * 0.55];
        s += seg(P(px, py, 36), br, '#6e4626', 1.3);
        s += `<circle cx="${n1(q1[0])}" cy="${n1(q1[1])}" r="1.5" fill="#5e3b1c"/>`;
        // worek z liną: żywa grupa wobble, (0,0) w punkcie zawieszenia
        const [hx, hy] = P(bx, by, ZH);
        const bag = '<path d="M0,0 V8.8" stroke="#6b5a42" stroke-width=".8"/>'
          + '<path d="M-1.3,8.4 C-2.4,10.6 -5.3,13.4 -5.3,18.8 C-5.3,23.6 -2.9,26.6 0,26.6 C2.9,26.6 5.4,23.6 5.4,18.8 C5.4,13.4 2.4,10.6 1.3,8.4 Z" fill="url(#at-drl-bag)" stroke="#3a2210" stroke-width=".45"/>'
          + '<path d="M1.6,10.6 C3.4,13.6 3.8,18.8 3,24.6" fill="none" stroke="rgba(40,22,8,.55)" stroke-width=".45" stroke-dasharray="1 .8"/>'
          + '<path d="M2.6,12.4 C4,15.2 4.3,19.6 3.7,23.4" fill="none" stroke="rgba(255,222,170,.28)" stroke-width=".7"/>'
          + '<path d="M-1.6,9.6 H1.6 M-1.9,10.6 H1.9" stroke="#4a3219" stroke-width=".7"/><circle cx="0" cy="8.2" r=".9" fill="#5a4630"/>';
        s += `<g transform="translate(${n1(hx)},${n1(hy)})"><g class="wobble">${bag}</g></g>`;
        out.push({ d: K.D(bx, by) - 0.02, s });
      });

      return out;
    },
  };

  try {
    const probe = mod.draw(28, 20, window.Art);
    if (!Array.isArray(probe) || !probe.length) throw new Error('pusty rysunek');
    (window.Places = window.Places || {}).drill = mod;
  } catch (e) {
    console.warn('[ateny] Palestra (drill.js): rysunek nie działa, zostaje moduł Antyku', e);
  }
})();
