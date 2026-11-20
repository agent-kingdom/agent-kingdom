'use strict';
// Antyk: dane legendy postaci (core/legend.js → THEME.figure.legend() → AkRig.legend()): statusy po spartańsku, wycinki
// postaci, warianty i opisy stanowisk. Kowadło, kukłę, pulpity, sztalugę, wagę, posłanie i chodnik rysują na mapie
// miejsca (places/*.js), a klipy trafiają w nie w pikselach mapy, liczonych od stóp postaci. W legendzie stawiamy za
// postacią te same rekwizyty, narysowane tymi samymi wzorami co miejsca, w tym samym punkcie (przesunięcie stanowiska
// z CONTRACT §4.2: 21,76 px przed stopami, 0,64 px w górę) i w skali 1 / 1,45 (bohater na mapie). Dzięki temu młot,
// wskaźnik, rylec, pędzel i odważnik dotykają rekwizytu w legendzie dokładnie tak jak na mapie.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną legendę
  const R = window.AkRig;
  if (!R) return;

  const K = 1.45; // skala bohatera na mapie
  const n1 = (v) => Math.round(v * 100) / 100;
  // Rekwizyt w pikselach mapy, początek w podstawie stanowiska (CONTRACT §4.2), albo (feet) w stopach postaci.
  const PX = (inner) => `<g transform="scale(${n1(1 / K * 1000) / 1000}) translate(21.76,-.64)">${inner}</g>`;
  const FEET = (inner, mirror = false) => `<g transform="scale(${mirror ? '-' : ''}${n1(1 / K * 1000) / 1000},${n1(1 / K * 1000) / 1000})">${inner}</g>`;

  const WOOD = '#8b5a2b';
  const WOOD_D = '#6b4421';
  const WAX = '#d6ad57';
  const CRIMSON = '#8f1a17';
  const GOLD = '#d9b25d';
  // Gradienty legendy (ak-lg-*): gParch i gBronze są we wspólnych defs rdzenia (core/art.js), reszta tutaj.
  const BRZ = '<linearGradient id="ak-lg-brz" x1="0" x2="1"><stop offset="0" stop-color="#5e3f17"/><stop offset=".5" stop-color="#b98a3c"/><stop offset=".78" stop-color="#ecc77d"/><stop offset="1" stop-color="#9a6a2a"/></linearGradient>';
  const HIDE = '<radialGradient id="ak-lg-hide" cx=".6" cy=".36" r=".66"><stop offset="0" stop-color="#fff2d6" stop-opacity=".24"/><stop offset=".5" stop-color="#fff2d6" stop-opacity="0"/><stop offset="1" stop-color="#2a1a08" stop-opacity=".38"/></radialGradient>';
  const ROLL = '<linearGradient id="ak-lg-roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4503f"/><stop offset=".42" stop-color="#8f2f26"/><stop offset="1" stop-color="#561510"/></linearGradient>';

  const kit = () => {
    const A = window.Art || {};
    const { iso, seg, poly, at, shadow, shade, box } = A;
    const P = (gx, gy, z = 0) => iso(gx, gy, z);
    const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
    const ell = (p, rx, ry, fill, extra = '') => `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${extra}/>`;
    const circ = (p, r, fill, extra = '') => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(r)}" fill="${fill}"${extra}/>`;
    return { A, P, seg, poly, at, shadow, shade, box, path, ell, circ };
  };

  // Kuźnia (places/forge.js, stanowisko 0): pniak, kowadło A.anvil i rozgrzane ostrze miecza na kowadle. Klip bez roli
  // (legenda) to klip ostrza. Iskry miejsca (.sparks) pomijamy: animuje je tylko aktywne miejsce na mapie.
  function forge() {
    const { A, seg, path } = kit();
    if (!A.anvil) return '';
    const anvil = A.anvil(0, 0).replace(/<g transform="translate\([^)]*\)"><g class="sparks">[\s\S]*?<\/g><\/g>/, '');
    return PX(path('M-6.5,.5Q-5,-2 -4.5,-1L4.5,-1Q5,-2 6.5,.5Z', '#5a3d22')
      + anvil
      + seg([-3, -2.5], [-2.6, -6.5], 'rgba(40,24,10,.45)', 0.6) + seg([1.5, -1.5], [1.8, -6], 'rgba(40,24,10,.45)', 0.6)
      + path('M-7,-15.3L5,-15.6L7.5,-15L5,-14.4L-7,-14.6Z', '#ff8a3a') + seg([-10, -15], [-7, -15], '#3a2a1c', 1.6)
      + '<path d="M-6,-15.15L4.6,-15.3" stroke="#ffe29a" stroke-width=".45" stroke-linecap="round"/>');
  }

  // Plac ćwiczeń (places/drill.js, stanowiska 1–2): kukła A.dummy w skali 1,35, stopa 23,68 px przed postacią.
  function drill() {
    const { A } = kit();
    if (!A.dummy) return '';
    return `<g transform="scale(${n1(1 / K * 1000) / 1000}) translate(23.68,-.32) scale(1.35)">${A.dummy(0, 0)}</g>`;
  }

  // Biblioteka (places/archive.js): pulpit z rozwiniętym zwojem; postać z data-face 1 ma pulpit odbity (f = −1).
  function archive() {
    const { shadow } = kit();
    const f = -1;
    return PX(shadow([-4, 0.5], 9, 3.2)
      + `<g transform="scale(${f},1)">`
      + `<path d="M-6,1.2 L5.4,-1 M-4.6,-1.6 L4.8,1.8" stroke="${WOOD_D}" stroke-width="2" stroke-linecap="round"/>`
      + `<path d="M-1.6,0 L-1.3,-20 L1.3,-20 L1.6,0 Z" fill="${WOOD_D}"/><path d="M0,0 L.1,-20 L1.3,-20 L1.6,0 Z" fill="#a8703a"/>`
      + `<ellipse cx="0" cy="-10" rx="2.2" ry="1" fill="${WOOD}"/><ellipse cx="0" cy="-19.6" rx="2.4" ry="1.1" fill="${WOOD}"/>`
      + `<path d="M-9.4,-28 L8.4,-21.4 L8.4,-18.6 L-9.4,-25.2 Z" fill="#5a3a1c"/><path d="M-9.4,-28 L8.4,-21.4 L7,-20.4 L-10.6,-27 Z" fill="${WOOD}"/>`
      + '<path d="M-8,-28.4 L7,-22.8 L7,-21 L-8,-26.6 Z" fill="url(#gParch)" stroke="#9a7a48" stroke-width=".45"/>'
      + '<path d="M-5.6,-26.6 L3.6,-23.2 M-5.6,-25.4 L2,-22.6 M-1.6,-25.6 L4.6,-23.3" stroke="#7a5a2c" stroke-width=".45"/>'
      + '<ellipse cx="-8.2" cy="-27.6" rx="1.5" ry="2.2" fill="#d4bb86" stroke="#7a5a2c" stroke-width=".45"/><ellipse cx="7.2" cy="-21.9" rx="1.5" ry="2.2" fill="#d4bb86" stroke="#7a5a2c" stroke-width=".45"/>'
      + '<circle cx="-8.2" cy="-30" r=".8" fill="#5a3a1c"/><circle cx="7.2" cy="-24.3" r=".8" fill="#5a3a1c"/>'
      + '</g>');
  }

  // Pisarnia (places/scribe.js, stanowisko 0 z rolą wax): skośny pulpit na czterech nogach i otwarty dyptyk woskowy.
  function scribe() {
    const { P, seg, poly, shadow, shade } = kit();
    if (!P) return '';
    const w = 0.24;
    const d = 0.16;
    let c = shadow(P(-0.08, 0.06), 12, 4.4);
    for (const [dx, dy] of [[-w, -d], [w, -d], [-w, d], [w, d]]) c += seg(P(dx * 0.85, dy * 0.85, 0), P(dx * 0.85, dy * 0.85, dy < 0 ? 24 : 19), WOOD_D, 1.5);
    c += seg(P(-w * 0.85, 0, 6), P(w * 0.85, 0, 6), WOOD_D, 1);
    c += poly([P(-w, d, 19.5), P(w, d, 19.5), P(w, d, 18), P(-w, d, 18)], shade(WOOD, -0.3));
    c += poly([P(w, -d, 25), P(w, d, 19.5), P(w, d, 18), P(w, -d, 23.5)], shade(WOOD, -0.15));
    c += poly([P(-w, -d, 25), P(w, -d, 25), P(w, d, 19.5), P(-w, d, 19.5)], WOOD);
    c += poly([P(-0.19, -0.11, 24.8), P(0, -0.11, 24.8), P(0, 0.11, 20.8), P(-0.19, 0.11, 20.8)], '#8a5a2c');
    c += poly([P(0, -0.11, 24.8), P(0.19, -0.11, 24.8), P(0.19, 0.11, 20.8), P(0, 0.11, 20.8)], '#8a5a2c');
    c += poly([P(-0.17, -0.09, 24.6), P(-0.02, -0.09, 24.6), P(-0.02, 0.09, 21.2), P(-0.17, 0.09, 21.2)], WAX);
    c += poly([P(0.02, -0.09, 24.6), P(0.17, -0.09, 24.6), P(0.17, 0.09, 21.2), P(0.02, 0.09, 21.2)], WAX);
    for (const t of [-0.04, 0.01, 0.05]) c += seg(P(-0.15, t, 22.9 - t * 18), P(-0.05, t, 22.9 - t * 18), 'rgba(70,40,10,.5)', 0.5);
    const ink = P(0.17, -0.13, 25);
    c += `<rect x="${n1(ink[0] - 1.8)}" y="${n1(ink[1] - 3.6)}" width="3.6" height="3.6" rx="1" fill="#2a2420"/>` + seg([ink[0] + 0.5, ink[1] - 3], [ink[0] + 3.5, ink[1] - 9], '#c9b58a', 0.8);
    return PX(c);
  }

  // Pracownia (places/painter.js): sztaluga z płótnem 24 × 19 px (obraz hełmu, bez napisów), paleta przy nodze.
  function painter() {
    const { seg, shadow, ell, circ } = kit();
    if (!seg) return '';
    const art = '<rect width="24" height="19" fill="#e9dcbc"/><rect x="1.5" y="1.5" width="21" height="16" fill="#1f1610"/><path d="M7,15 C5.5,6 13,3 17,7.5 C18.5,9.5 18.2,12 17.5,15 L15,15 L15,11.5 L12,11.5 L10.5,15 Z" fill="#c4703a"/><path d="M6,8.5 C7,1.8 16,1 19,6.5 C15.5,4.6 10,4.8 6,8.5 Z" fill="#a3241f"/><path d="M12.8,9.5 L15.6,9.5" stroke="#1f1610" stroke-width="1.1"/>';
    let c = shadow([0, 0], 11, 4.2);
    c += seg([0.5, -3.5], [-0.5, -41], WOOD_D, 1.5);
    c += seg([-8, 0.5], [-1.8, -43], WOOD, 1.8) + seg([8, 0.5], [1.8, -43], WOOD, 1.8);
    c += `<g transform="translate(-12,-38)">${art}<rect width="24" height="19" fill="none" stroke="#5a3b1c" stroke-width="1.2"/></g>`;
    c += `<rect x="-13" y="-19.5" width="26" height="2.6" fill="${WOOD_D}"/>`;
    c += seg([-2, -40], [2, -40], WOOD_D, 1.4);
    c += ell([10, -1], 4.5, 2.2, '#c79a62') + circ([8.5, -1.6], 0.9, '#a3241f') + circ([10.5, -2], 0.9, '#3b6f9a') + circ([12, -0.8], 0.9, '#d9a43a');
    return PX(c);
  }

  // Skarbiec (places/treasury.js, stanowisko 1 z rolą scale): waga z brązu na słupie; bliższa szalka z odważnikami
  // 6,76 px przed stopami — tam sięga ważący (klip cofa go o 5 u). Belka stoi poziomo (bez klasy turn miejsca).
  function treasury() {
    const { shadow, box } = kit();
    if (!box) return '';
    let s = shadow([-6, 1], 15, 4.5) + box(-0.17, -0.17, 0.34, 0.34, 4, '#a39478');
    s += `<rect x="-1.6" y="-45" width="3.2" height="43" fill="${WOOD_D}"/><rect x="0" y="-45" width="1.6" height="43" fill="#a8703a"/>`;
    let beam = '<path d="M-15,.8 L15,-.8" stroke="#8a6125" stroke-width="2.2" stroke-linecap="round"/><path d="M-15,.1 L15,-1.5" stroke="#ecc77d" stroke-width=".7"/>'
      + '<path d="M-2.4,.4 L0,6.4 L2.4,.2" fill="none" stroke="#8a6125" stroke-width="1"/>';
    for (const [px, py, load] of [[-15, 0.8, 'w'], [15, -0.8, 'c']]) {
      beam += `<path d="M${px},${py} L${px - 6.5},${py + 19} M${px},${py} L${px + 6.5},${py + 19} M${px},${py} L${px + 1},${py + 20}" stroke="#7a5a2a" stroke-width=".6"/>`;
      beam += `<path d="M${px - 7.6},${py + 19} Q${px},${py + 25} ${px + 7.6},${py + 19} Z" fill="url(#ak-lg-brz)" stroke="#5e3f17" stroke-width=".5"/><ellipse cx="${px}" cy="${py + 19}" rx="7.6" ry="1.9" fill="#a8792f"/>`;
      if (load === 'w') beam += `<rect x="${px - 4}" y="${py + 15}" width="3.2" height="4" fill="#6d6f78"/><rect x="${px}" y="${py + 16.4}" width="2.6" height="2.8" fill="#80838c"/><rect x="${px + 2.8}" y="${py + 17.4}" width="2" height="1.8" fill="#6d6f78"/>`;
      else beam += `<ellipse cx="${px - 2.4}" cy="${py + 18}" rx="2.6" ry="1.2" fill="#d9dde0" stroke="#8d949b" stroke-width=".4"/><ellipse cx="${px + 1.6}" cy="${py + 17.4}" rx="2.6" ry="1.2" fill="#e6e9eb" stroke="#8d949b" stroke-width=".4"/><ellipse cx="${px}" cy="${py + 16.2}" rx="2.6" ry="1.2" fill="#f0f2f3" stroke="#8d949b" stroke-width=".4"/>`;
    }
    beam += '<circle cx="0" cy="-1.5" r="2.2" fill="url(#ak-lg-brz)"/>';
    return `<defs>${BRZ}</defs>` + PX(s + `<g transform="translate(0,-43)">${beam}</g>`);
  }

  // Obozowisko (places/camp.js): owcza skóra pod leżącym i zwinięty płaszcz pod głową, w pikselach od stóp śpiącego.
  function camp() {
    const { shade } = kit();
    if (!shade) return '';
    const SHAPE = [[-1, 0], [-0.97, -0.5], [-1.07, -0.96], [-0.8, -0.84], [-0.4, -0.98], [0, -1], [0.4, -0.98], [0.8, -0.86], [1.05, -0.98], [0.97, -0.5],
      [1, 0], [0.97, 0.5], [1.06, 0.98], [0.8, 0.88], [0.4, 1], [0, 1.02], [-0.4, 1], [-0.8, 0.88], [-1.05, 0.98], [-0.97, 0.5]];
    const pt = (p) => `${n1(p[0])},${n1(p[1])}`;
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
    const fur = '#b39567';
    const [cx, cy] = [-18, 1];
    const jit = (k) => Math.sin(k * 78.233) * 0.045;
    const q = SHAPE.map(([u, v], k) => [cx + u * (27.5 + jit(k) * 18), cy + v * (7.6 + jit(k + 5) * 6)]);
    let g = `<path d="${closed(q.map(([a, b]) => [a - 1.3, b + 1.3]))}" fill="rgba(40,28,12,.2)"/>`;
    g += `<path d="${closed(q)}" fill="${fur}" stroke="${shade(fur, -0.4)}" stroke-width=".55"/><path d="${closed(q)}" fill="url(#ak-lg-hide)"/>`;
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
      const a = cx + Math.sin(k * 2.39) * 0.82 * 27.5;
      const b = cy + Math.sin(k * 4.11) * 0.62 * 7.6;
      if (k % 3 === 2) light += `M${n1(a)},${n1(b - 0.6)} q1,-1.1 2,0 `;
      else dark += `M${n1(a)},${n1(b)} q1.1,1.2 2.2,0 q.9,-1 1.8,0 `;
    }
    g += `<path d="${dark}" fill="none" stroke="${shade(fur, -0.3)}" stroke-width=".65" stroke-linecap="round"/>`;
    g += `<path d="${light}" fill="none" stroke="${shade(fur, 0.34)}" stroke-width=".6" stroke-linecap="round"/>`;
    const [rx0, ry0] = [-47.5, -5.2];
    g += `<rect x="${rx0 - 1}" y="${n1(ry0 + 1.4)}" width="15" height="6.4" rx="3.2" fill="rgba(40,20,8,.25)"/>`;
    g += `<rect x="${rx0}" y="${ry0}" width="15.5" height="6.6" rx="3.3" fill="url(#ak-lg-roll)" stroke="#45110d" stroke-width=".7"/>`;
    g += `<path d="M${rx0 + 4},${n1(ry0 + 1.3)} H${n1(rx0 + 13.4)}" stroke="rgba(255,214,190,.35)" stroke-width=".9" stroke-linecap="round"/>`;
    g += `<ellipse cx="${n1(rx0 + 2.2)}" cy="${n1(ry0 + 3.3)}" rx="1.9" ry="3.1" fill="#a63a2e" stroke="#45110d" stroke-width=".6"/>`;
    g += `<path d="M${n1(rx0 + 2.2)},${n1(ry0 + 3.3)} q.9,-.2 .7,-1.2 q-.5,-1.2 -1.4,-.3 q-.9,1.2 .1,2.5 q1.3,1 1.9,-.8" fill="none" stroke="#45110d" stroke-width=".45"/>`;
    return `<defs>${HIDE}${ROLL}</defs>` + FEET(g);
  }

  // Pałac (places/palace.js): purpurowy chodnik ze złotymi lamówkami biegnie ku schodom. Na mapie klęczący patrzy
  // w lewo (face −1), w legendzie w prawo, więc chodnik jest odbity: pałac jest przed postacią, z prawej u góry.
  function palace() {
    const { P, poly, shade } = kit();
    if (!P) return '';
    const Q = (a, b) => P(a, b);
    const g = poly([Q(-0.5, -0.45), Q(0.65, -0.45), Q(0.65, 0.45), Q(-0.5, 0.45)], shade(CRIMSON, 0.04))
      + poly([Q(-0.5, -0.38), Q(0.65, -0.38), Q(0.65, -0.34), Q(-0.5, -0.34)], GOLD)
      + poly([Q(-0.5, 0.34), Q(0.65, 0.34), Q(0.65, 0.38), Q(-0.5, 0.38)], GOLD);
    return FEET(g, true);
  }

  // Rejs: łódź zwiadowców rysuje sama postać (render z boat); pod nią tylko płat wody, żeby łódź nie wisiała w powietrzu.
  const sail = () => '<ellipse cx="0" cy="4.6" rx="31" ry="6.4" fill="#3d7a96" opacity=".32"/>'
    + '<path d="M-26,6.8 q3,-1.2 6,0 M14,7.6 q3,-1.2 6,0 M-6,9.4 q3,-1.1 6,0" fill="none" stroke="rgba(235,247,252,.55)" stroke-width=".5" stroke-linecap="round"/>';

  // Budowa, wariant 0 (rów): rozkopana ziemia tam, gdzie motyka wchodzi w grunt (12 px przed stopami). Kamienie,
  // mur, palik i sznur innych wariantów przynosi sam klip (clips/site.js).
  const site = (v) => (Number(v) === 0
    ? FEET('<ellipse cx="13" cy=".6" rx="9" ry="2.6" fill="#6e4c2a" opacity=".55"/><path d="M6,.6 Q13,-1.6 20,.6 Q13,2.2 6,.6 Z" fill="#3e2a16" opacity=".7"/>'
      + '<ellipse cx="22.5" cy="-.4" rx="3" ry="1.4" fill="#8a6440"/><ellipse cx="4.5" cy="-.2" rx="1.6" ry=".8" fill="#8a6440"/>')
    : '');

  const STAGE = { forge, drill, archive, scribe, painter, treasury, camp, palace, sail, site };

  R.legend = () => ({
    // Od najwyższego statusu. Wzorem jest model Claude, a pozostałe modele legenda bierze z modelInfo. Pomocnicy
    // (peltaści) różnią się statusem tak samo: helota, peltast, Skirita, książę.
    tiers: [
      { tier: 'royal', act: 'walk', model: 'claude-fable-5-1', look: 'król Sparty: złocony hełm z podwójnym grzebieniem, płaszcz z meandrem; prowadzi go dwóch hippeis z tarczami, a przy pracy stają obok na straży (pomocnik: książę z helotą)' },
      { tier: 'rich', act: 'stand', model: 'claude-opus-5-5', look: 'lochagos: poprzeczny grzebień dowódcy, płaszcz z brązowym obszyciem, ksyfos u boku, grot na drzewcu sztandaru (pomocnik: Skirita w brązowym pilosie)' },
      { tier: 'modest', act: 'stand', model: 'claude-sonnet-5-5', look: 'hoplita: hełm koryncki, pancerz z brązu, aspis z maczugą Heraklesa, dory (pomocnik: peltast z oszczepami)' },
      { tier: 'poor', act: 'stand', model: 'claude-haiku-5-5', look: 'periojk: bez pancerza, filcowy pilos, eksomis, boso, z maczugą; sztandar na kiju za plecami (pomocnik: helota w psiej czapce)' },
    ],
    // Wycinki [x, y, szerokość, wysokość] w jednostkach postaci (bohater; na mapie u · 1,45).
    views: {
      royal: [-34, -60, 62, 64], rich: [-20, -58, 42, 62], modest: [-20, -58, 42, 62], poor: [-20, -58, 42, 62],
      forge: [-14, -40, 36, 44], archive: [-14, -40, 36, 44], scribe: [-14, -38, 36, 42], painter: [-14, -42, 38, 46],
      drill: [-14, -40, 38, 44], treasury: [-20, -46, 52, 50], palace: [-14, -40, 36, 42], camp: [-44, -20, 64, 26],
      sail: [-30, -34, 60, 44], site0: [-14, -38, 34, 42], site1: [-14, -38, 34, 42],
      harbor: [-14, -40, 36, 44], walk: [-16, -42, 38, 46],
    },
    // Warianty ruchu na karcie (data-v): dwa z czterech przy budowie, pchnięcia dory przy kukle.
    variants: { site: [0, 1], drill: [0] },
    // Opisy tam, gdzie słowa z mapy nie mówią, co widać na postaci.
    where: {
      treasury: 'Waży na wadze w Skarbcu',
      drill: 'Pchnięcia dory w kukłę; w parze ćwiczą napór tarcz',
      site: 'Kopie rów, kładzie kamienie, mierzy sznurem, wbija pale',
      palace: 'Klęczy przed Pałacem ze skytale',
      sail: 'Wiosłuje w łodzi zwiadowców',
    },
    // Proste rekwizyty stanowisk za postacią, w punktach kontaktu klipów.
    stage: (act, v) => {
      try { return STAGE[act]?.(v) || ''; } catch (e) { console.warn('[AkRig] legenda, stanowisko', act, e); return ''; }
    },
    // Ukryte rekwizyty i stroje innych czynności legenda usuwa (core/legend.js), żeby karta nie niosła setek węzłów.
    prune: '.ak-rp, .ak-rs',
  });
})();
